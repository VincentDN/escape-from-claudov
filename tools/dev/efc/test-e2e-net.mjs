// Two-client raid with the real packages: shared loot, a looted body, squads. Build first (python3 build.py).
// node tools/dev/efc/test-e2e-net.mjs
import { openPair, createLobby, joinLobby, launch, waitInMatch, stepBoth, settle } from './net2.mjs';
const MAP = process.env.MAP || 'claudov', KEEP = 'PL.ent.health = 100; PL.ent.protT = 1;';
let fails = 0;
const ok = (c, name, info) => { console.log((c ? 'ok   ' : 'FAIL ') + name + (info === undefined ? '' : ' ' + JSON.stringify(info).slice(0, 400))); if (!c) fails++; };
const count = (l) => l.reduce((s, it) => s + (it.n || 1), 0);
const rig = await openPair({ map: MAP, init: 'try{localStorage.removeItem("efc_stash_v1")}catch(e){}' });
const { host, guest } = rig, both = [host, guest];
const importedBuild = await host.evaluate(() => {
  const part = efcCall('weaponmods:parts').find(item => item.part.weapons.includes('ak74m')
    && ATT[item.part.key].slot === 'optic');
  const weapon = efcItemNorm({ id: 'w_ak74m', n: 1, mods: { parts: [part.id], finish: 'stock' } });
  efcStash().loadout.slots.primary = weapon;
  efcStashSave();
  return efcCall('weaponmods:definition', weapon).key;
});
const code = await createLobby(host, { mode: 'raid', map: MAP });
await joinLobby(guest, code);
await guest.evaluate(() => netTeamSwap(NET.me)); await settle(500); // a new player joins the host's squad: move to the next one
await launch(host);
await Promise.all([waitInMatch(host), waitInMatch(guest)]);
await stepBoth(both, 2, KEEP); await settle(300); await stepBoth(both, 0.4, KEEP);
const view = () => { const w = efcCall('world:list') || []; return { n: w.length, items: w.reduce((s, c) => s + c.items.reduce((a, it) => a + (it.n || 1), 0), 0), ids: w.map((c) => c.id).sort().join(','), raid: efcCall('raid:state').state, squad: PL.ent.squad, inv: !!EFC.inv }; };
const h0 = await host.evaluate(view), g0 = await guest.evaluate(view);
ok(h0.raid === 'live' && g0.raid === 'live' && h0.inv && g0.inv, 'both players are in a live raid with a kit', { h: h0.raid, g: g0.raid });
ok(h0.n >= 8 && g0.n === h0.n && g0.ids === h0.ids && g0.items === h0.items, 'the guest sees the same containers and contents as the host', { host: [h0.n, h0.items], guest: [g0.n, g0.items] });
ok(h0.squad !== g0.squad, 'the two players are in different squads', [h0.squad, g0.squad]);
const foe = await host.evaluate(() => { const r = [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot); return r ? { allied: allied(PL.ent, r), squad: r.squad } : null; });
ok(foe && foe.allied === false, 'players of different squads are hostile', foe);
const remoteWeapon = await guest.evaluate(() => {
  const peer = [...NET.remotes.values()].find(entity => !entity.remoteBot && !entity.netBot);
  return peer?.arms && armsW(peer)?.def.key;
});
ok(remoteWeapon === importedBuild, 'the guest reconstructs the host’s imported weapon and optic', { remoteWeapon, importedBuild });

// the guest takes an item: granted once, and the host's copy of the container changes
const grids = page => page.evaluate(() => (efcCall('world:list') || [])
  .map(c => [c.id, c.rev, c.grid]).sort((a, b) => a[0].localeCompare(b[0])));
const originalGrids = await grids(host);
ok(originalGrids.length > 0 && originalGrids.every(([, rev, grid]) => Number.isSafeInteger(rev) && rev >= 0 && grid?.cols > 0) &&
  JSON.stringify(originalGrids) === JSON.stringify(await grids(guest)), 'host and guest see identical initial container grids');
const tgt = await guest.evaluate(() => { const c = (efcCall('world:list') || []).find((x) => x.items.length && x.kind !== 'body'); PL.ent.pos.set(c.x + 0.8, c.y, c.z); PL.ent.vel.set(0, 0, 0); return { id: c.id, n: c.items.length, first: c.items[0], carried: efcCall('inv:all', EFC.inv).reduce((s, it) => s + (it.n || 1), 0) }; });
await stepBoth(both, 0.6, KEEP); await settle(200);
const placement = await guest.evaluate(id => {
  const c = efcCall('world:list').find(c => c.id === id), entry = c?.grid.entries[0];
  if (!entry) return null;
  for (let y = c.grid.rows - 1; y >= 0; y--) for (let x = c.grid.cols - 1; x >= 0; x--) {
    if (x === entry.x && y === entry.y) continue;
    if (!efcGridFits(c.grid, entry.item, x, y, entry.rotated, 0)) continue;
    efcCall('world:place', c.id, 0, x, y, entry.rotated);
    return { id, x, y, rev: c.rev + 1 };
  }
  return null;
}, tgt.id);
ok(placement, 'guest can request a legal placement in the shared container');
if (placement) {
  const seesPlacement = ({ id, x, y, rev }) => {
    const c = efcCall('world:list').find(c => c.id === id), entry = c?.grid.entries[0];
    return c?.rev === rev && entry?.x === x && entry?.y === y;
  };
  await Promise.all([host, guest].map(page => page.waitForFunction(seesPlacement, placement, { polling: 100 })));
  ok(true, 'host and guest agree on the requested placement');
}
const beforeTake = (await grids(host)).find(([id]) => id === tgt.id);
await guest.evaluate((t) => efcCall('world:take', t.id, 0), tgt);
await settle(300); await stepBoth(both, 0.6, KEEP); await settle(300); await stepBoth(both, 0.4, KEEP);
const nextHost = await grids(host), nextGuest = await grids(guest);
const current = nextHost.find(([id]) => id === tgt.id), remote = nextGuest.find(([id]) => id === tgt.id);
ok(current && beforeTake && JSON.stringify(current) === JSON.stringify(remote) && current[1] === beforeTake[1] + 1 &&
  JSON.stringify(current[2].entries) === JSON.stringify(beforeTake[2].entries.slice(1)),
  'shared grid updates retain coordinates of items left behind');
const after = async (pg, id) => pg.evaluate((id) => { const c = (efcCall('world:list') || []).find((x) => x.id === id); return { left: c ? c.items.length : -1, carried: efcCall('inv:all', EFC.inv).reduce((s, it) => s + (it.n || 1), 0) }; }, id);
const ga = await after(guest, tgt.id), ha = await after(host, tgt.id);
ok(ga.carried > tgt.carried && ga.left === tgt.n - 1, 'the guest received the item it took', { before: tgt.carried, after: ga.carried, left: ga.left });
ok(ha.left === tgt.n - 1, 'the host sees the container with one item less', ha.left);

// The guest previews a destination, then the host grants a crate item at that exact carried cell.
const position = await guest.evaluate(() => ({ x: PL.ent.pos.x, y: PL.ent.pos.y, z: PL.ent.pos.z }));
const exactCrate = await host.evaluate(pos => efcCall('world:spawn', 'crate', pos, [{ id: 'loot_wrench', n: 1 }], 'Transfer fixture'), position);
await guest.waitForFunction(id => efcCall('world:list').some(c => c.id === id), exactCrate, { polling: 100 });
const landing = await guest.evaluate(id => {
  const c = efcCall('world:list').find(c => c.id === id);
  const item = c.items[0];
  for (const [area, grid] of Object.entries(efcCall('grid:loadout', EFC.inv))) {
    for (let y = grid.rows - 1; y >= 0; y--) for (let x = grid.cols - 1; x >= 0; x--) {
      const cell = { area, x, y, rotated: true };
      if (!efcCall('inv:receiveAt', EFC.inv, item, cell, true)) continue;
      efcCall('world:take', id, 0, { rev: c.rev, cell });
      return cell;
    }
  }
  return null;
}, exactCrate);
ok(landing, 'the guest can request an exact landing cell for a crate item');
if (landing) {
  await guest.waitForFunction(cell => efcCall('grid:loadout', EFC.inv)[cell.area].entries.some(e =>
    e.item.id === 'loot_wrench' && e.x === cell.x && e.y === cell.y && e.rotated), landing, { polling: 100 });
  const committed = await guest.evaluate(({ id, landing }) => new Promise(resolve => {
    const inv = EFC.inv, c = efcCall('world:list').find(c => c.id === id);
    const key = inv.bag.findIndex(item => item.id === 'loot_wrench' && item.cell?.area === landing.area
      && item.cell.x === landing.x && item.cell.y === landing.y);
    const item = efcCall('inv:sendGridItem', inv, { kind: 'bag', key, id: 'loot_wrench' });
    if (!item || !efcCall('world:putAt', id, item, { x: 3, y: 2, rotated: true }, c.rev, resolve)) resolve(false);
  }), { id: exactCrate, landing });
  ok(committed, 'the host accepts the guest’s exact deposit');
  if (committed) {
    const seesDeposit = id => efcCall('world:list').find(c => c.id === id)?.grid.entries.some(entry =>
      entry.item.id === 'loot_wrench' && entry.x === 3 && entry.y === 2 && entry.rotated);
    await Promise.all(both.map(page => page.waitForFunction(seesDeposit, exactCrate, { polling: 100 })));
    ok(true, 'host and guest agree on the deposited item’s exact coordinates and rotation');
  }
}

// the guest dies: its body, with its kit, exists on the host, and the host can loot it
const gd = await guest.evaluate(() => { const carried = efcCall('inv:all', EFC.inv).length, p = { x: PL.ent.pos.x, z: PL.ent.pos.z }; PL.ent.protT = 0; const bot = entities.find((e) => !e.isPlayer); /* the first hit downs (C16-9), the second kills */ for (let i = 0; i < 2; i++) applyDamage(PL.ent, 999, bot, 'M4A1', false, new V3(1, 0, 0)); return { carried, p, alive: PL.ent.alive }; });
const LIVE = 'if (PL.ent.alive) { PL.ent.health = 100; PL.ent.protT = 1; }'; // the host must survive to loot the body
await settle(300); await stepBoth(both, 1, LIVE); await settle(300); await stepBoth(both, 3, LIVE); await settle(300);
const hb = await host.evaluate((p) => { const b = (efcCall('world:list') || []).find((c) => c.kind === 'body' && Math.hypot(c.x - p.x, c.z - p.z) < 3); if (!b) return null; PL.ent.pos.set(b.x + 0.8, b.y, b.z); PL.ent.vel.set(0, 0, 0); return { id: b.id, items: b.items.length, name: b.name }; }, gd.p);
ok(!gd.alive && hb && hb.items === gd.carried, 'the dead guest left a body with its whole kit on the host', { hb, carried: gd.carried });
const gs = await guest.evaluate(() => ({ state: efcCall('raid:state').state, alive: PL.ent.alive }));
ok(gs.state === 'dead' && !gs.alive, 'the guest is dead for good', gs);
if (hb) {
  const hc = await host.evaluate(() => efcCall('inv:all', EFC.inv).reduce((s, it) => s + (it.n || 1), 0));
  await stepBoth(both, 0.5, KEEP);
  await host.evaluate((id) => efcCall('world:take', id, 0), hb.id);
  await settle(200); await stepBoth(both, 0.6, KEEP); await settle(200);
  const h2 = await after(host, hb.id), g2 = await guest.evaluate((id) => { const c = (efcCall('world:list') || []).find((x) => x.id === id); return c ? c.items.length : -1; }, hb.id);
  ok(h2.carried > hc && h2.left === hb.items - 1 && g2 === hb.items - 1, 'the host looted the body and both machines agree on what is left', { had: hc, now: h2.carried, left: h2.left, guestSees: g2 });
}
const errs = rig.errors || [];
if (errs.length) { console.error(errs.slice(0, 10).join('\n')); fails++; }
await rig.close();
console.log(fails ? 'test-e2e-net: ' + fails + ' failure(s)' : 'test-e2e-net ok');
process.exit(fails ? 1 : 0);
