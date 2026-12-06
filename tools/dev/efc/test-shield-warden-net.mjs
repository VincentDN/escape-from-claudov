// C4 Shield Warden online: a host and a guest. The guest sees the host's Shield Warden with his plate; a guest shot on the plate stops
// there and dents it on the host (host authority); the host's Warden charges the guest, winds up and bashes: the guest gets the
// phases, the barks, the hit, the shove and the daze on its own machine.
import assert from 'node:assert/strict';
import { openPair, createLobby, joinLobby, launch, waitInMatch, stepBoth, settle } from './net2.mjs';

const rig = await openPair({ map: 'simoun', settings: { efcWeaponCheck: false } });
const calm = `for (const b of entities) if (!b.isPlayer && !b.isRemote && b.alive && !b.efcTest) { b.pos.set(9999, 0, 9999); b.target = null; }`;
try {
  const { host, guest } = rig, pages = [host, guest];
  const code = await createLobby(host, { mode: 'raid', map: 'simoun' });
  await joinLobby(guest, code);
  await launch(host);
  await Promise.all(pages.map((page) => waitInMatch(page)));
  const step = async (s) => { await host.evaluate((c) => new Function(c)(), calm); await stepBoth(pages, s, ''); await host.evaluate((c) => new Function(c)(), calm); await settle(80); };
  await step(1);
  // the guest moves to open ground (a nav node with a level, clear 10 m lane)
  const spot = await guest.evaluate(() => {
    for (let n = 0; n < 4000; n++) {
      const id = Math.floor(Math.random() * NAV.nx.length); if (NAV.comp[id] !== NAV.mainComp) continue;
      const x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id];
      if (Math.abs(y - gy0(x, z)) > 0.3) continue;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU, dx = Math.sin(a), dz = Math.cos(a), y2 = groundHeight(x + dx * 8, z + dz * 8, y + 1, 0.3);
        if (Math.abs(y2 - y) < 0.3 && lineClear(new V3(x, y + 1.2, z), new V3(x + dx * 10, y + 1.2, z + dz * 10))) { PL.ent.pos.set(x, y, z); PL.ent.vel.set(0, 0, 0); return { x, z }; }
      }
    }
    return null;
  });
  assert.ok(spot, 'open ground for the guest');
  await step(1);
  // host: one Warden with a shield, 8 m from the guest in an open lane, facing it, held still for now
  const lane = await host.evaluate(() => {
    const T = [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot), b = entities.find((e) => !e.isPlayer && !e.isRemote && e.alive && e.squad === 'w');
    for (let k = 0; k < 32; k++) {
      const a = k / 32 * TAU, dx = Math.sin(a), dz = Math.cos(a), x = T.pos.x + dx * 8, z = T.pos.z + dz * 8, y = groundHeight(x, z, T.pos.y + 1, 0.3);
      if (Math.abs(y - T.pos.y) > 0.3 || !lineClear(new V3(T.pos.x, T.pos.y + 1.2, T.pos.z), new V3(T.pos.x + dx * 10, T.pos.y + 1.2, T.pos.z + dz * 10))) continue;
      efcCall('shield:make', b); efcShwArm(b); b.efcTest = true; b.off = false;
      b.pos.set(x, y, z); b.vel.set(0, 0, 0); b.yaw = b.lookYaw = Math.atan2(dx, dz); b.efcShw.cd = 1e9; // (no charge yet)
      T.efcGrace = { t: -999, x: T.pos.x, z: T.pos.z, shot: 0, on: false };
      window.efcShT = T;
      efcOn('tick', () => { if (b.alive && window.efcShT) { b.target = window.efcShT; b.visible = true; b.lastSeenT = MATCH.time; b.reactT = 99; } });
      return { dx, dz, name: b.name, id: netIdOf(b) };
    }
    return null;
  });
  assert.ok(lane, 'an open lane near the guest');
  await guest.evaluate(() => {
    window.efcShPh = []; window.efcShBash = 0; window.efcShBarks = [];
    efcOn('shield:bashed', () => window.efcShBash++);
    efcOn('bark', (b) => { if (b.kind.startsWith('shield_')) window.efcShBarks.push(b.kind); });
    efcOn('tick', () => { const w = entities.find((e) => e.isRemote && e.efcShwMade && e.efcShw); const ph = w && w.efcShw.ph; if (ph && window.efcShPh[window.efcShPh.length - 1] !== ph) window.efcShPh.push(ph); });
  });
  await step(1.2);
  const seen = await guest.evaluate((id) => { const w = netEntity(id); return w ? { made: !!w.efcShwMade, hp: w.efcShw && w.efcShw.hp, mesh: !!(w.model.efcShield && w.model.efcShield.visible) } : null; }, lane.id);
  assert.deepEqual(seen, { made: true, hp: 260, mesh: true }, 'the guest sees the shield');
  // the guest fires at the plate from its own spot: the bullet stops, the host's shield takes it
  const shot = await guest.evaluate(([id, dx, dz]) => {
    const w = netEntity(id), o = new V3(PL.ent.pos.x, PL.ent.pos.y + 1.2, PL.ent.pos.z), P = efcShwPlate(w.pos.x, w.pos.y, w.pos.z, w.yaw, w.crouchAmt), d = new V3(P.cx - o.x, 0, P.cz - o.z).normalize(); // at the plate's centre (it sits left of his body)
    const h = fireRay(PL.ent, o, d, WEAPONS.ak47, null, false);
    return { ent: !!h };
  }, [lane.id, lane.dx, lane.dz]);
  assert.equal(shot.ent, false, 'the shot stops on the plate');
  await step(0.6);
  const hostHp = await host.evaluate(() => { const b = entities.find((e) => e.efcTest); return { hp: b.efcShw.hp, health: b.health }; });
  assert.ok(hostHp.hp < 260 && hostHp.health === 100, 'the host dents the shield, not the Warden: ' + JSON.stringify(hostHp));
  // charge: the host lets him go
  const g0 = await guest.evaluate(() => ({ health: PL.ent.health }));
  await host.evaluate(() => { const b = entities.find((e) => e.efcTest); b.efcShw.cd = 0; });
  for (let i = 0; i < 12; i++) { await step(0.5); if (await guest.evaluate(() => window.efcShBash > 0)) break; }
  await step(0.3);
  const g1 = await guest.evaluate(() => ({ health: PL.ent.health, bash: window.efcShBash, ph: window.efcShPh, barks: window.efcShBarks }));
  console.log(JSON.stringify({ seen, hostHp, g0, g1 }));
  assert.ok(g1.ph.includes('charge') && g1.ph.includes('windup'), 'the guest sees the charge and the wind-up: ' + g1.ph.join(' '));
  assert.ok(g1.barks.includes('shield_charge') && g1.barks.includes('shield_windup'), 'and hears both warnings: ' + g1.barks.join(' '));
  assert.equal(g1.bash, 1, 'the bash lands once on the guest');
  assert.ok(g1.health < g0.health, 'and hurts it');
  assert.deepEqual(rig.errors, []);
  console.log('shield warden net ok');
} finally { await rig.close(); }
