/* C4 Marksman Warden (owner, 6 Dec 2026): one Warden per raid holds a rooftop with a bolt rifle, wears the Tempest storm cloak, shows a
   scope glint (82b-efc-marksman-glint.js) and barks before he shoots, moves only across his own roof, and falls off it when killed.
   Host authority: the host (or solo) picks him, places him and decides every shot; guests see his flag and glint in his state packet (p.mks).
   Perches come from the nav grid of any map (efcMkRoofs): connected nav nodes at least EFC.cfg.mkRoofH above the terrain, open to the sky,
   away from the map edge; perches are their edge nodes with the widest view of the ground. Seams: spawnEntity (07-bots.js) -> 'mk:spawn',
   updateBot (07b-tactics.js) -> 'mk:update' (and no respawn), executioner choice (45c) skips him. He comes out of the Warden number. */
EFC.cfg.mkMinWardens = 3;   // raids with fewer Wardens get no Marksman (Khamsin fields 3)
EFC.cfg.mkRoofH = 3.5;      // m above the terrain for a nav node to count as roof (the 3 m crane platform and its railing stay out)
EFC.cfg.mkRange = 120;      // m he engages at
EFC.cfg.mkQuietRange = 0.5; // share of mkRange, and
EFC.cfg.mkQuietNotice = 2;  // times the notice time, against a human who has not fired yet this raid (owner, 7 Dec 2026)
EFC.cfg.mkFov = 1.25;       // rad, half-angle of his field of view around where he looks
EFC.cfg.mkAim = 2.0;        // s of glint before his first shot of an engagement (never less than the bark lead; 1.4 until 7 Dec 2026)
EFC.cfg.mkBolt = 2.4;       // s between shots (1.7 until 7 Dec 2026)
EFC.cfg.mkLose = 2.5;       // s out of sight before he gives up an aim
EFC.cfg.mkShots = 2;        // shots before he relocates
EFC.cfg.mkHit = [0, 0.45, 0.65]; // (7 Dec 2026, was 0.35, 0.7, 0.85: the first shot is always a warning) chance that his 1st, 2nd, 3rd+ shot of an engagement is on target (a miss passes close: near-miss cue)
EFC.cfg.mkSkin = 'tempest'; // the cloaked outfit (06gc-tenues-defi.js)
EFC.cfg.mkWeapon = 'l96';

EFC_BARKS.marksman = { lead: 0.6, cooldown: 0, priority: 4, range: 160, captions: ['Target in my sights.', 'I have you.', 'Hold still.', 'Got one in the open.'] };
const EFC_MK = { roofs: null, map: null, posts: null, log: null };

/* ---------- Roofs and perches (cached per map) ---------- */
function efcMkRoofs() {
  if (typeof MAPL === 'undefined' || !NAV.count) return [];
  if (EFC_MK.map === MAPL.id && EFC_MK.roofs) return EFC_MK.roofs;
  const C = EFC.cfg, N = NAV.count, hi = new Uint8Array(N), up = new V3(), top = new V3();
  for (let i = 0; i < N; i++) {
    const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i];
    if (y - gy0(x, z) < C.mkRoofH || x < MAP.x0 + 2.5 || x > MAP.x1 - 2.5 || z < MAP.z0 + 2.5 || z > MAP.z1 - 2.5) continue;
    if (lineClear(up.set(x, y + 1.9, z), top.set(x, y + 40, z))) hi[i] = 1;
  }
  // ground samples the perches should overlook (fixed seed: same perches on every machine and run)
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), ground = [];
  for (let k = 0; k < 4000 && ground.length < 70; k++) {
    const i = Math.floor(rnd() * N); if (NAV.comp[i] !== NAV.mainComp || hi[i]) continue;
    if (NAV.ny[i] - gy0(NAV.nx[i], NAV.nz[i]) < 0.6) ground.push(new V3(NAV.nx[i], NAV.ny[i] + 1.2, NAV.nz[i]));
  }
  const comp = new Int32Array(N).fill(-1), roofs = [], eye = new V3();
  for (let s = 0; s < N; s++) {
    if (!hi[s] || comp[s] >= 0) continue;
    const nodes = [], st = [s]; comp[s] = roofs.length;
    while (st.length) {
      const n = st.pop(); nodes.push(n);
      for (let j = NAV.adjStart[n]; j < NAV.adjStart[n + 1]; j++) { const m = NAV.adj[j]; if (hi[m] && comp[m] < 0) { comp[m] = roofs.length; st.push(m); } }
    }
    const roof = { i: roofs.length, nodes, perches: [], y: 0 };
    roofs.push(roof);
    if (nodes.length < 8) continue;
    const cell = new Set(nodes.map((n) => Math.floor(NAV.nx[n]) + '|' + Math.floor(NAV.nz[n])));
    let edges = [];
    for (const n of nodes) {
      const cx = Math.floor(NAV.nx[n]), cz = Math.floor(NAV.nz[n]); let ox = 0, oz = 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cell.has((cx + dx) + '|' + (cz + dz))) { ox += dx; oz += dz; }
      if (ox || oz) edges.push({ n, ox, oz });
    }
    if (edges.length > 14) { const step = edges.length / 14; edges = Array.from({ length: 14 }, (_, k) => edges[Math.floor(k * step)]); }
    for (const e of edges) {
      const x = NAV.nx[e.n], y = NAV.ny[e.n], z = NAV.nz[e.n], len = Math.hypot(e.ox, e.oz) || 1, ox = e.ox / len, oz = e.oz / len;
      eye.set(x, y + 1.6, z);
      let view = 0;
      for (const g of ground) {
        const dx = g.x - x, dz = g.z - z, d = Math.hypot(dx, dz);
        if (d < 20 || d > C.mkRange || (dx * ox + dz * oz) / d < 0.2) continue;
        if (lineClear(eye, g)) view++;
      }
      if (view >= 4 && efcMkDropClear(x, y, z, ox, oz)) roof.perches.push({ n: e.n, x, y, z, yaw: Math.atan2(-ox, -oz), view });
    }
    roof.perches.sort((a, b) => b.view - a.view);
    roof.perches = roof.perches.filter((p, k, all) => all.slice(0, k).every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= 5)).slice(0, 4);
    roof.y = nodes.reduce((a, n) => a + NAV.ny[n] - gy0(NAV.nx[n], NAV.nz[n]), 0) / nodes.length;
    roof.score = roof.perches.length ? roof.perches[0].view + roof.perches.length * 2 + roof.y : 0;
  }
  EFC_MK.map = MAPL.id;
  return (EFC_MK.roofs = roofs.filter((r) => r.perches.length));
}
/* A perch must let his body go over: the ground drops 2 m within 3 m outward, with nothing (railing, high parapet) in the way at knee
   and hip height */
function efcMkDropClear(x, y, z, ox, oz) {
  for (let d = 0.5; d <= 3; d += 0.25) {
    const px = x + ox * d, pz = z + oz * d;
    if (groundHeight(px, pz, y + 0.6, 0.3) < y - 2) {
      const q = d + 0.4;
      return lineClear(new V3(x, y + 0.45, z), new V3(x + ox * q, y + 0.45, z + oz * q)) && lineClear(new V3(x, y + 0.95, z), new V3(x + ox * q, y + 0.95, z + oz * q));
    }
  }
  return false;
}
/* Path over the roof only (breadth-first on the roof's own nodes): [V3...] or null */
function efcMkRoofPath(roof, from, to) {
  const set = new Set(roof.nodes), prev = new Map([[from, -1]]), q = [from];
  for (let k = 0; k < q.length && !prev.has(to); k++) {
    const n = q[k];
    for (let j = NAV.adjStart[n]; j < NAV.adjStart[n + 1]; j++) { const m = NAV.adj[j]; if (set.has(m) && !prev.has(m)) { prev.set(m, n); q.push(m); } }
  }
  if (!prev.has(to)) return null;
  const out = []; for (let n = to; n >= 0; n = prev.get(n)) out.unshift(new V3(NAV.nx[n], NAV.ny[n], NAV.nz[n]));
  return out;
}
function efcMkNearestNode(roof, pos) {
  let best = roof.nodes[0], bd = Infinity;
  for (const n of roof.nodes) { const d = (NAV.nx[n] - pos.x) ** 2 + (NAV.nz[n] - pos.z) ** 2 + 4 * (NAV.ny[n] - pos.y) ** 2; if (d < bd) { bd = d; best = n; } }
  return best;
}

/* ---------- Who is the Marksman (end of efcWardenAssign: the posts are fresh) ---------- */
function efcMkClear(b) {
  if (!b.efcMarksman) return;
  b.efcMarksman = false; b.efcMk = null; b.efcMkGlint = 0;
  if (b.efcMkWas) { b.weapon = b.efcMkWas; b.efcMkWas = null; if (b.model && b.model.gunKey !== b.weapon.key) setSoldierGun(b.model, b.weapon.key); }
}
efcOn('scav:assign', () => {
  const W = EFC.wd;
  if (!efcRaidMode() || W.posts === EFC_MK.posts) return; // a host migration hands over a Scavenger only: the Marksman stays
  EFC_MK.posts = W.posts;
  for (const b of efcWardenBots()) efcMkClear(b);
  if (!efcIsHost() || (W.n || 0) < EFC.cfg.mkMinWardens || !W.posts.length) return;
  const roofs = efcMkRoofs(); if (!roofs.length) return;
  const post = W.posts.filter((p) => p.members.length).sort((a, b) => (a.elite - b.elite) || (b.members.length - a.members.length))[0];
  if (!post) return;
  const b = post.members.pop(); post.n--;
  b.efcPost = -1; b.efcElite = false; b.efcMarksman = true; b.name = 'Marksman ' + b.name.replace(/^Warden /, '');
  b.efcMk = { roof: null, perch: null, state: 'scan', target: null, seenFor: 0, seenAt: -99, readyAt: 0, shots: 0, shots0: 0, move: false, hideT: 0, next: 0, bark: null };
});

/* spawnEntity seam: his perch (a start that obeys the Warden start rules when one does), rifle and outfit */
efcProvide('mk:spawn', (b) => {
  if (!b.efcMarksman) return undefined;
  const roofs = efcMkRoofs(); if (!roofs.length) { efcMkClear(b); return undefined; }
  const ok = (p) => typeof efcStartOk !== 'function' || efcStartOk(p.x, p.y, p.z);
  const good = roofs.filter((r) => r.perches.some(ok)).sort((a, c) => c.score - a.score);
  const pool = (good.length ? good : roofs).slice(0, 3), roof = pool[Math.floor(Math.random() * pool.length)];
  const perch = roof.perches.find(ok) || roof.perches[0];
  const M = b.efcMk; M.roof = roof; M.perch = perch; M.state = 'scan'; M.target = null; M.shots = 0; M.move = false; M.hideT = 0; M.yaw0 = perch.yaw;
  if (!b.efcMkWas) b.efcMkWas = b.weapon;
  b.weapon = WEAPONS[EFC.cfg.mkWeapon] || b.weapon;
  if (b.model.gunKey !== b.weapon.key) setSoldierGun(b.model, b.weapon.key);
  b.skin = SKINS[EFC.cfg.mkSkin] ? EFC.cfg.mkSkin : 'sniper';
  soldierLook(b.model, b.skin, skinRel(b));
  const v = new V3(perch.x, perch.y, perch.z); v.yaw = perch.yaw;
  if (EFC_MK.log) EFC_MK.log.push({ k: 'spawn', t: MATCH.time, roof: roof.i, x: perch.x, y: perch.y, z: perch.z });
  return v;
});

/* ---------- Host brain (updateBot seam; true: the engine's tactics are skipped) ---------- */
function efcMkThreat(b, M) {
  const eye = entEye(b, new V3()), at = new V3(), C = EFC.cfg, look = b.lookYaw;
  let best = null, bd = Infinity;
  for (const e of entities) {
    if (!efcIsHuman(e) || !e.alive || e.off || e.out || e.efcDowned || efcCall('dev:ignorePlayer', e)) continue;
    if (typeof efcWardenGrace === 'function' && efcWardenGrace(e)) continue;
    const d = e.pos.distanceTo(b.pos); if (d > C.mkRange * (e !== M.target && efcAiHumanQuiet(e) ? C.mkQuietRange : 1)) continue; // quiet phase (40-efc-wardens.js)
    const dir = Math.atan2(-(e.pos.x - b.pos.x), -(e.pos.z - b.pos.z));
    if (e !== M.target && Math.abs(angDiff(look, dir)) > C.mkFov) continue;
    if (!lineClear(eye, entChest(e, at))) continue;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
/* Seconds of continuous sight before he settles on someone: quicker up close and on a runner */
function efcMkNotice(b, e) { const d = e.pos.distanceTo(b.pos); return (0.35 + d / 90 - (e.sprinting ? 0.25 : 0)) * (efcAiHumanQuiet(e) ? EFC.cfg.mkQuietNotice : 1); }
function efcMkLog(k, b, extra) { if (EFC_MK.log) EFC_MK.log.push(Object.assign({ k, t: MATCH.time, glint: b.efcMkGlint }, extra || {})); }

/* The telegraph: a 'marksman' bark (priority 4: never dropped, on the radio bus), then at least its lead before any shot */
function efcMkWarn(b, M, now) {
  const bark = efcBark(b, 'marksman', { actionWarning: true });
  M.bark = bark ? bark.at : now;
  M.readyAt = Math.max(now + EFC.cfg.mkAim, M.bark + EFC_BARKS.marksman.lead);
  b.efcMkGlint = 1; M.state = 'aim'; M.shots0 = 0;
  efcMkLog('warn', b, { barked: !!bark, readyAt: M.readyAt });
}

function efcMkRelocate(b, M, now) {
  const roof = M.roof, cur = M.perch, others = roof ? roof.perches.filter((p) => p !== cur) : [];
  b.efcMkGlint = 0; M.target = null; M.shots = 0; M.seenFor = 0;
  if (!others.length) { M.state = 'hide'; M.hideT = now + 3.5; efcMkLog('hide', b); return; } // a single perch: duck behind the edge, come back up
  const dist = (p) => Math.hypot(p.x - cur.x, p.z - cur.z), near = others.filter((p) => dist(p) >= 5 && dist(p) <= 22); // a short dash, not a stroll
  const next = (near.length ? near : others).sort((a, c) => dist(a) - dist(c))[near.length ? Math.floor(Math.random() * near.length) : 0];
  const path = efcMkRoofPath(roof, efcMkNearestNode(roof, b.pos), next.n);
  if (!path) { M.state = 'hide'; M.hideT = now + 3.5; return; }
  M.state = 'move'; M.perch = next; b.path = path; b.pathI = 0; b.goal = path[path.length - 1].clone();
  efcCall('bark:before', b, 'fall_back', () => {}, () => true, 'mk_move');
  efcMkLog('move', b, { to: [next.x, next.z] });
}

efcProvide('mk:update', (b, dt, now) => {
  if (!b.efcMarksman || !b.efcMk || !efcRaidMode()) return false;
  if (!efcIsHost()) return true;
  const M = b.efcMk, I = b.input, C = EFC.cfg;
  if (M.target && (!M.target.alive || M.target.out || M.target.efcDowned)) { M.target = null; b.efcMkGlint = 0; if (M.state === 'aim') M.state = 'scan'; }
  if (b.lastHitT > (M.hurtAt ?? -99) && now - b.lastHitT < 0.5 && M.state !== 'move') { M.hurtAt = b.lastHitT; efcMkRelocate(b, M, now); } // hit: he leaves the spot
  // sight, four times a second
  if (now >= M.next) {
    M.next = now + 0.25;
    const t = efcMkThreat(b, M);
    if (M.state === 'scan' && t) {
      if (t === M.cand) M.seenFor += now - (M.candAt ?? now); else { M.cand = t; M.seenFor = 0; }
      M.candAt = now;
      if (M.seenFor >= efcMkNotice(b, t)) { M.target = t; M.seenAt = now; efcMkWarn(b, M, now); }
    } else if (M.state === 'scan') { M.cand = null; M.seenFor = 0; }
    if (M.state === 'aim') {
      if (t === M.target) M.seenAt = now;
      else if (now - M.seenAt > C.mkLose) { M.target = null; b.efcMkGlint = 0; M.state = 'scan'; efcMkLog('lost', b); }
    }
  }
  if (M.state === 'hide' && now >= M.hideT) M.state = 'scan';
  // look: sweep around the perch's outward yaw, or track the target
  let aim = null;
  if (M.state === 'aim' && M.target) {
    aim = entChest(M.target, new V3());
    if (M.miss) aim.add(M.miss);
    aim.sub(entEye(b, new V3()));
    b.yaw = Math.atan2(-aim.x, -aim.z); b.pitch = Math.atan2(aim.y, hyp(aim.x, aim.z));
  } else if (M.state === 'move') {
    const dir = pathDir(b);
    if (dir) { b.yaw = Math.atan2(-dir[0], -dir[1]); b.pitch = 0; }
    else { M.state = 'scan'; b.path = null; M.yaw0 = M.perch.yaw; }
  } else {
    b.yaw = (M.yaw0 ?? b.yaw) + Math.sin(now * 0.7 + b.id) * 0.8; b.pitch = -0.12;
  }
  b.lookYaw = b.yaw;
  const moving = M.state === 'move' && !!b.path;
  I.mx = 0; I.mz = moving ? 0.6 : 0; I.sprint = false; I.jump = false; I.fire = false;
  I.crouch = M.state === 'hide' || M.state === 'move';
  I.ads = M.state === 'aim';
  b.efcState = M.state === 'aim' ? 'combat' : 'idle'; b.efcPose = M.state === 'aim' ? 3 : 1;
  // the shot: only after the warning lead, with a clear line; a deliberate near miss is likelier on the first shot
  I.firePressed = false; I.reload = armsW(b).mag === 0;
  if (M.state === 'aim' && M.target && now >= M.readyAt && b.arms.fireCd <= 0 && armsW(b).mag > 0) {
    const eye = entEye(b, new V3()), chest = entChest(M.target, new V3());
    if (lineClear(eye, chest)) {
      if (M.missFor !== M.shots0) { // choose hit or miss once per shot, then aim there this frame
        M.missFor = M.shots0;
        const hit = Math.random() < C.mkHit[Math.min(M.shots0, C.mkHit.length - 1)];
        M.miss = hit ? null : new V3(rand(-1, 1), rand(0.2, 0.9), rand(-1, 1)).normalize().multiplyScalar(rand(0.7, 1.3));
        return efcMkDrive(b, dt, now); // aim settles on the new point first
      }
      I.firePressed = true;
    }
  }
  const shots = b.arms.shots;
  efcMkDrive(b, dt, now);
  if (b.arms.shots !== shots) {
    M.shots++; M.shots0++; M.miss = null; M.readyAt = now + C.mkBolt;
    efcMkLog('shot', b, { warnedFor: +(now - M.bark).toFixed(2), n: M.shots });
    if (M.shots >= C.mkShots) efcMkRelocate(b, M, now);
  }
  return true;
});
function efcMkDrive(b, dt, now) { ctlMove(b, dt); ctlWeapon(b, dt, now); animSoldier(b, dt); return true; }
efcOn('raid:begin', () => { EFC_MK.posts = null; });

/* Any bot becomes a Marksman where it stands (the range's combat room, tests): his roof is the one under him, if any; with no roof (or a
   single perch) he holds his spot and ducks after two shots instead of moving. */
efcProvide('mk:make', (b) => {
  if (!b || b.isPlayer || b.isRemote) return false;
  const roofs = efcMkRoofs(), n = navNode(b.pos.x, b.pos.y, b.pos.z);
  let roof = roofs.find((r) => r.nodes.some((k) => Math.hypot(NAV.nx[k] - b.pos.x, NAV.nz[k] - b.pos.z) < 1.2 && Math.abs(NAV.ny[k] - b.pos.y) < 1)) || null;
  const perch = { n, x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw, view: 0 };
  if (!roof) roof = { i: -1, nodes: n >= 0 ? [n] : [], perches: [perch], y: 0 };
  b.efcMarksman = true;
  b.efcMk = { roof, perch, state: 'scan', target: null, seenFor: 0, seenAt: -99, readyAt: 0, shots: 0, shots0: 0, hideT: 0, next: 0, bark: null, yaw0: b.yaw };
  if (!b.efcMkWas) b.efcMkWas = b.weapon;
  b.weapon = WEAPONS[EFC.cfg.mkWeapon] || b.weapon; b.arms = makeArms([b.weapon.id], 60);
  if (b.model.gunKey !== b.weapon.key) setSoldierGun(b.model, b.weapon.key);
  b.skin = SKINS[EFC.cfg.mkSkin] ? EFC.cfg.mkSkin : 'sniper'; soldierLook(b.model, b.skin, skinRel(b));
  return true;
});
