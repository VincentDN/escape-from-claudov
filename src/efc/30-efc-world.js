/* WORLD: host-owned lootable containers (crates, lockers, bags, bodies, drops), their services and their replication on the core bus. */
/* Every machine holds the full replicated copy in EFC_W.map; the host's copy is the truth. The host never mutates the map directly:
   it validates, then broadcasts 'w:add' / 'w:del' / 'w:upd' / 'w:all', and its own client handler applies the change like everybody
   else's. So the three cases (offline, host, guest) run the same code, and a host that takes over mid-raid already has the state. */
const EFC_W = {
  map: new Map(), // id -> Container
  next: 1, // id counter (host)
  seed: 0, // loot seed of the current raid
  wasHost: true, // last efcIsHost() seen by the tick listener (host migration)
  kinds: ['crate', 'locker', 'bag', 'body', 'drop'],
  maxItems: 80, maxN: 100000, nameLen: 24,
};

/* ---------- Validation (everything a client sends goes through here on the host) ---------- */
function efcWorldItem(it) {
  if (!it || typeof it !== 'object' || typeof it.id !== 'string' || !it.id || it.id.length > 48) return null;
  if (!Number.isInteger(it.n) || it.n < 1 || it.n > EFC_W.maxN) return null;
  const o = { id: it.id, n: it.n };
  for (const k of ['mag', 'res']) {
    if (it[k] === undefined) continue;
    if (typeof it[k] !== 'number' || !isFinite(it[k]) || it[k] < 0 || it[k] > EFC_W.maxN) return null;
    o[k] = Math.round(it[k]);
  }
  const item = efcCall('item:def', o.id);
  if (!item || o.n > (item.stack || 1)) return null;
  if (item.kind === 'weapon') {
    const mods = efcCall('weaponmods:normalize', it, it.mods);
    if (mods) o.mods = mods;
  }
  return o;
}
/* A list of items, or null when it is not an array, too long, or holds one bad item (the whole payload is refused). */
function efcWorldItems(a) {
  if (!Array.isArray(a) || a.length > EFC_W.maxItems) return null;
  const out = [];
  for (const it of a) { const o = efcWorldItem(it); if (!o) return null; out.push(o); }
  return out;
}
function efcWorldGrid(kind, items) {
  return efcCall('grid:import', efcCall('grid:container', kind), items);
}
function efcWorldLayout(kind, raw) {
  const empty = efcCall('grid:container', kind);
  if (!raw || raw.cols !== empty.cols || raw.rows !== empty.rows ||
      !Array.isArray(raw.entries) || raw.entries.length > EFC_W.maxItems) return null;
  let grid = empty;
  for (const e of raw.entries) {
    if (!e || typeof e.rotated !== 'boolean') return null;
    const item = efcWorldItem(e.item);
    grid = item && efcCall('grid:place', grid, item, e.x, e.y, e.rotated);
    if (!grid) return null;
  }
  return grid;
}
function efcWorldSetGrid(c, grid, rev) {
  c.grid = grid;
  c.rev = rev;
  c.items = grid.entries.map(entry => entry.item);
}
function efcWorldSendGrid(c, grid) {
  efcNetToAll('w:upd', { id: c.id, grid, rev: c.rev + 1 });
}
/* A position inside the map bounds (1 m margin), or null. y must be finite and plausible. */
function efcWorldPos(p) {
  if (!p || typeof p !== 'object') return null;
  const x = p.x, y = p.y, z = p.z;
  if (![x, y, z].every((v) => typeof v === 'number' && isFinite(v))) return null;
  if (x < MAP.x0 - 1 || x > MAP.x1 + 1 || z < MAP.z0 - 1 || z > MAP.z1 + 1 || y < -60 || y > 300) return null;
  return { x, y, z };
}
function efcWorldName(s) { return typeof s === 'string' ? s.slice(0, EFC_W.nameLen) : ''; }

/* ---------- Host side ---------- */
/* The soldier that sent a message: offline or the host itself is PL.ent, a guest's soldier is its remote entity. */
function efcWorldActor(from) {
  if (from === efcMyId()) return PL.ent;
  return typeof NET !== 'undefined' && NET.remotes ? NET.remotes.get(from) || null : null;
}
function efcWorldNear(c, e, r) {
  if (!c || !e || !e.pos || e.alive === false) return false;
  const dx = e.pos.x - c.x, dy = e.pos.y - c.y, dz = e.pos.z - c.z;
  return dx * dx + dy * dy + dz * dz <= r * r;
}
function efcWorldReach() { return EFC.cfg.interactR + 2; }
/* Host: create a container and broadcast it. Returns its id, or null when this machine is not the host or the data is invalid. */
function efcWorldSpawn(kind, pos, items, name) {
  if (!efcIsHost() || !EFC_W.kinds.includes(kind)) return null;
  const p = efcWorldPos(pos), list = efcWorldItems(items || []);
  if (!p || !list) return null;
  const grid = efcWorldGrid(kind, list); if (!grid) return null;
  const yaw = typeof pos.yaw === 'number' && isFinite(pos.yaw) ? pos.yaw : 0;
  let id; do id = (EFC_W.next++).toString(36); while (EFC_W.map.has(id));
  const c = { id, kind, x: p.x, y: p.y, z: p.z, yaw, name: efcWorldName(name), grid, rev: 0 };
  efcNetToAll('w:add', { c });
  return id;
}
function efcWorldSnapshot() { return { list: Array.from(EFC_W.map.values()), seed: EFC_W.seed }; }
/* Host: roll the raid's containers from the map data and send the full snapshot to everybody. */
function efcWorldHostBegin() {
  const md = efcCall('map:data');
  EFC_W.next = 1;
  EFC_W.seed = typeof EFC.cfg.lootSeed === 'number' ? EFC.cfg.lootSeed >>> 0 : (Math.random() * 4294967296) >>> 0;
  const rng = efcRng(EFC_W.seed), list = [];
  for (const m of (md && md.containers) || []) {
    if (!m || !EFC_W.kinds.includes(m.kind) || typeof m.x !== 'number' || typeof m.z !== 'number') continue;
    const y = typeof m.y === 'number' && isFinite(m.y) ? groundHeight(m.x, m.z, m.y + 0.3) : groundHeight(m.x, m.z, gy0(m.x, m.z) + 0.3); // m.y: raised spots (mezzanine, upper floor)
    const p = efcWorldPos({ x: m.x, y, z: m.z }); if (!p) continue;
    const items = efcWorldItems(efcCall('loot:roll', m.table || m.kind, rng) || []) || [];
    let grid = efcCall('grid:container', m.kind);
    for (const item of items) grid = efcCall('grid:import', grid, [item]) || grid;
    list.push({ id: (EFC_W.next++).toString(36), kind: m.kind, x: p.x, y: p.y, z: p.z, yaw: +m.yaw || 0, name: '', grid, rev: 0 });
  }
  efcNetToAll('w:all', { list, seed: EFC_W.seed });
}
function efcWorldPlacementReply(from, request, ok) {
  if (Number.isSafeInteger(request)) efcNetTo(from, 'w:placementResult', { request, ok });
}

/* Host: take item idx (whose id must be `item`) from container id for the sender. Exactly one of two racing takers wins. */
efcNetOnHost('w:take', (d, from) => {
  if (!d || typeof d.id !== 'string' || !Number.isInteger(d.idx) || typeof d.item !== 'string') return;
  const c = EFC_W.map.get(d.id);
  const valid = c && d.rev === c.rev && c.items[d.idx]?.id === d.item && efcWorldNear(c, efcWorldActor(from), efcWorldReach());
  const taken = valid && efcCall('grid:take', c.grid, d.idx, d.count);
  if (!taken) { efcWorldPlacementReply(from, d.request, false); return; }
  if (c.kind === 'drop' && !taken.grid.entries.length) efcNetToAll('w:del', { id: c.id });
  else efcWorldSendGrid(c, taken.grid);
  efcNetTo(from, 'w:give', { item: taken.item, id: c.id, cell: d.cell, slot: d.slot });
  efcWorldPlacementReply(from, d.request, true);
});
/* Move or split in one host transaction. A stale preview cannot overwrite a newer layout. */
efcNetOnHost('w:place', (d, from) => {
  if (!d || typeof d.id !== 'string' || !Number.isInteger(d.idx) || typeof d.rotated !== 'boolean') return;
  const c = EFC_W.map.get(d.id);
  const valid = c && c.kind !== 'drop' && d.rev === c.rev && efcWorldNear(c, efcWorldActor(from), efcWorldReach()) && c.grid.entries[d.idx];
  if (!valid) { efcWorldPlacementReply(from, d.request, false); return; }
  let grid;
  if (d.count === undefined) grid = efcCall('grid:move', c.grid, d.idx, d.x, d.y, d.rotated);
  else if (Number.isInteger(d.count) && c.grid.entries.length < EFC_W.maxItems) {
    grid = efcCall('grid:split', c.grid, d.idx, d.count, d.x, d.y, d.rotated);
  }
  if (grid) efcWorldSendGrid(c, grid);
  efcWorldPlacementReply(from, d.request, !!grid);
});
/* Host: put an item into a container near the sender, otherwise into a new 'drop' at the given position (the sender's own position
   when the given one is invalid or out of reach). */
efcNetOnHost('w:put', (d, from) => {
  if (!d) return;
  const item = efcWorldItem(d.item); if (!item) return;
  const e = efcWorldActor(from), c = typeof d.id === 'string' ? EFC_W.map.get(d.id) : null;
  if (c && efcWorldNear(c, e, efcWorldReach()) && c.items.length < EFC_W.maxItems) {
    const addition = efcCall('grid:import', c.grid, [item]);
    if (addition) { efcWorldSendGrid(c, addition); return; }
  }
  let p = efcWorldPos(d);
  if (e && e.pos && (!p || !efcWorldNear(p, e, efcWorldReach()))) p = efcWorldPos(e.pos);
  if (!p) return;
  efcWorldSpawn('drop', p, [item], '');
});
efcNetOnHost('w:putAt', (d, from) => {
  if (!d || !Number.isSafeInteger(d.request)) return;
  const item = efcWorldItem(d.item), c = EFC_W.map.get(d.id), cell = d.cell;
  const fit = item && c && cell && c.rev === d.rev && c.grid.entries.length < EFC_W.maxItems &&
    efcWorldNear(c, efcWorldActor(from), efcWorldReach()) &&
    efcCall('grid:place', c.grid, item, cell.x, cell.y, cell.rotated === true);
  if (fit) efcWorldSendGrid(c, fit);
  efcWorldPlacementReply(from, d.request, !!fit);
});
efcNetOnHost('w:body', (d) => {
  if (!d) return;
  efcWorldSpawn('body', d.pos, d.items, d.name);
});
efcNetOnHost('w:hello', (d, from) => { efcNetTo(from, 'w:all', efcWorldSnapshot()); });

/* ---------- Client side (runs on every machine, the host included) ---------- */
function efcWorldClean(c) {
  if (!c || typeof c.id !== 'string' || !EFC_W.kinds.includes(c.kind)) return null;
  const p = efcWorldPos(c); if (!p) return null;
  const grid = efcWorldLayout(c.kind, c.grid);
  if (!grid || !Number.isSafeInteger(c.rev) || c.rev < 0) return null;
  const cleaned = { id: c.id, kind: c.kind, ...p, yaw: +c.yaw || 0, name: efcWorldName(c.name) };
  efcWorldSetGrid(cleaned, grid, c.rev);
  return cleaned;
}
function efcWorldClear() {
  const ids = Array.from(EFC_W.map.keys());
  EFC_W.map.clear(); efcWorldMeshClear();
  for (const id of ids) efcEmit('world:changed', id);
}
efcNetOnClient('w:all', (d) => {
  if (!d || !Array.isArray(d.list)) return;
  const old = new Set(EFC_W.map.keys());
  EFC_W.map.clear(); efcWorldMeshClear();
  if (typeof d.seed === 'number') EFC_W.seed = d.seed;
  for (const raw of d.list) { const c = efcWorldClean(raw); if (c) { EFC_W.map.set(c.id, c); efcWorldMeshSet(c); old.add(c.id); } }
  efcWorldBumpNext();
  for (const id of old) efcEmit('world:changed', id);
});
efcNetOnClient('w:add', (d) => {
  const c = efcWorldClean(d && d.c); if (!c) return;
  EFC_W.map.set(c.id, c); efcWorldMeshSet(c); efcWorldBumpNext();
  efcEmit('world:changed', c.id);
});
efcNetOnClient('w:del', (d) => {
  if (!d || !EFC_W.map.has(d.id)) return;
  EFC_W.map.delete(d.id); efcWorldMeshDel(d.id);
  efcEmit('world:changed', d.id);
});
efcNetOnClient('w:upd', (d) => {
  const c = d && EFC_W.map.get(d.id);
  if (!c || !Number.isSafeInteger(d.rev) || d.rev <= c.rev) return;
  const grid = efcWorldLayout(c.kind, d.grid); if (!grid) return;
  efcWorldSetGrid(c, grid, d.rev);
  efcWorldMeshSet(c);
  efcEmit('world:changed', c.id);
});
efcNetOnClient('w:give', (d) => {
  const it = d && efcWorldItem(d.item); if (!it) return;
  efcEmit('loot:give', it, d.id, d.cell, typeof d.slot === 'string' ? d.slot : undefined);
});
let efcWorldPlacementRequest = 0;
const EFC_WORLD_PENDING_PLACEMENTS = new Map();
efcNetOnClient('w:placementResult', d => {
  const settle = EFC_WORLD_PENDING_PLACEMENTS.get(d?.request);
  if (!settle) return;
  EFC_WORLD_PENDING_PLACEMENTS.delete(d.request);
  settle(d.ok === true);
});
function efcWorldRequestPlacement(settle) {
  if (typeof settle !== 'function') return undefined;
  const request = ++efcWorldPlacementRequest;
  EFC_WORLD_PENDING_PLACEMENTS.set(request, settle);
  return request;
}
/* Keeps the id counter above every known id, so a host that takes over never reuses one. */
function efcWorldBumpNext() {
  for (const id of EFC_W.map.keys()) { const n = parseInt(id, 36); if (isFinite(n) && n >= EFC_W.next) EFC_W.next = n + 1; }
}

/* ---------- Services ---------- */
efcProvide('world:spawn', (kind, pos, items, name) => efcWorldSpawn(kind, pos, items, name));
efcProvide('world:body', (pos, items, name) => {
  const p = pos ? { x: pos.x, y: pos.y, z: pos.z } : null;
  efcNetToHost('w:body', { pos: p, items: efcClone(items || []), name: typeof name === 'string' ? name : '' });
});
efcProvide('world:scavenge', (id, actor) => {
  const c = EFC_W.map.get(id);
  if (!efcIsHost() || !actor?.alive || actor.squad !== 's' || !c?.items.length ||
      !['crate', 'locker', 'bag'].includes(c.kind) || !efcWorldNear(c, actor, EFC.cfg.interactR)) return false;
  efcWorldSendGrid(c, efcCall('grid:take', c.grid, 0).grid);
  return true;
});
efcProvide('world:list', () => Array.from(EFC_W.map.values()));
efcProvide('world:near', (p, r) => {
  if (!p) return null;
  let best = null, bd = (r || 0) * (r || 0);
  for (const c of EFC_W.map.values()) {
    const dx = c.x - p.x, dy = c.y - (p.y || 0), dz = c.z - p.z, d = dx * dx + dy * dy + dz * dz;
    if (d <= bd) { bd = d; best = c; }
  }
  return best;
});
efcProvide('world:take', (id, idx, placement) => {
  const c = EFC_W.map.get(id), it = c && c.items[idx];
  if (!it || (placement && placement.rev !== c.rev)) return false;
  efcNetToHost('w:take', { id, idx, item: it.id, rev: c.rev, cell: placement?.cell, count: placement?.count, slot: placement?.slot,
    request: efcWorldRequestPlacement(placement?.settle) });
  return true;
});
efcProvide('world:putAt', (id, item, cell, rev, settle) => {
  const c = EFC_W.map.get(id);
  if (!c || c.rev !== rev) return false;
  const request = efcWorldRequestPlacement(settle);
  if (request === undefined) return false;
  efcNetToHost('w:putAt', { request, id, item, cell, rev });
  return true;
});
efcProvide('world:place', (id, idx, x, y, rotated, count, expectedRevision, settle) => {
  const c = EFC_W.map.get(id), entry = c?.grid.entries[idx];
  if (!entry || c.kind === 'drop' || (expectedRevision !== undefined && c.rev !== expectedRevision)) return false;
  efcNetToHost('w:place', { id, idx, x, y, rotated: rotated ?? entry.rotated, count, rev: c.rev, request: efcWorldRequestPlacement(settle) });
  return true;
});
efcProvide('world:put', (id, item) => {
  const P = PL.ent, yaw = P.yaw || 0;
  // a little in front of the feet, so the pouch is visible
  efcNetToHost('w:put', { id: id || null, item: efcClone(item), x: P.pos.x - Math.sin(yaw) * 0.6, y: P.pos.y, z: P.pos.z - Math.cos(yaw) * 0.6 });
});

/* ---------- Lifecycle ---------- */
efcOn('raid:begin', () => {
  EFC_W.wasHost = efcIsHost();
  if (EFC_W.wasHost) { efcWorldClear(); efcWorldHostBegin(); }
  else { efcWorldClear(); efcNetToHost('w:hello', {}); } // late joiners and re-joiners get the full snapshot
});
// The local player's raid ending does not clear the world (the host keeps running it for the others). A left match does.
efcOn('match:left', () => { EFC_WORLD_PENDING_PLACEMENTS.clear(); efcWorldClear(); });
/* Host migration: a guest that becomes the host carries on with its replicated copy and re-syncs everybody. */
efcOn('tick', () => {
  const h = efcIsHost();
  if (h && !EFC_W.wasHost) { efcWorldBumpNext(); efcNetToAll('w:all', efcWorldSnapshot()); }
  EFC_W.wasHost = h;
});
