// C4 Marksman Warden: one per raid on Claudov and Khamsin, on a roof, Tempest outfit, out of the Warden number; a bark and a glint at
// least 0.6 s before every engagement's first shot; relocates after two shots without leaving the roof; falls off when killed and does
// not respawn; host authority (a guest's copy only mirrors p.mks). Run: EFC_TEST_URL=http://127.0.0.1:8231/ node tools/dev/efc/test-marksman.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov', minutes: 60 } });
try {
  await startSolo(page);
  const setup = await page.evaluate(() => {
    GPUX.halt = true;
    const mk = entities.filter((e) => e.efcMarksman), m = mk[0], p = PL.ent;
    const wardens = entities.filter((e) => e.squad === 'w' && !e.efcOff && !e.off), scavs = entities.filter((e) => e.squad === 's' && !e.off);
    const out = { count: mk.length, budget: wardens.length + scavs.length, expected: efcWardenNumber(1), skin: m && m.skin, weapon: m && m.weapon.id,
      roofH: m ? m.pos.y - gy0(m.pos.x, m.pos.z) : 0, inPost: EFC.wd.posts.some((q) => q.members.includes(m)) };
    // a clear ground spot in his field of view, 35 to 80 m out
    const eye = entEye(m, new V3()), yaw0 = m.efcMk.yaw0;
    let spot = null;
    for (let i = 0; i < NAV.count && !spot; i += 2) {
      if (NAV.comp[i] !== NAV.mainComp || NAV.ny[i] - gy0(NAV.nx[i], NAV.nz[i]) > 0.5) continue;
      const dx = NAV.nx[i] - m.pos.x, dz = NAV.nz[i] - m.pos.z, d = Math.hypot(dx, dz);
      if (d < 35 || d > 80 || Math.abs(angDiff(yaw0, Math.atan2(-dx, -dz))) > 0.5) continue;
      if (lineClear(eye, new V3(NAV.nx[i], NAV.ny[i] + 1.3, NAV.nz[i]))) spot = [NAV.nx[i], NAV.ny[i], NAV.nz[i]];
    }
    out.spot = spot;
    for (const e of entities) if (e !== m && !e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    EFC.cfg.mkHit = [0, 0, 0]; // every shot a deliberate near miss: the player stays up for the whole scenario
    EFC_MK.log = []; window.mkBarks = []; window.mkTrack = { minRoofH: 99, glintSeen: 0, glintPub: 0 };
    efcOn('bark', (b) => { if (b.id === m.id) mkBarks.push({ kind: b.kind, at: b.at }); });
    p.pos.set(spot[0], spot[1], spot[2]); p.efcGrace = null;
    return out;
  });
  assert.equal(setup.count, 1, 'one Marksman on Claudov');
  assert.equal(setup.budget, setup.expected, 'he comes out of the Warden number');
  assert.equal(setup.skin, 'tempest'); assert.equal(setup.weapon, 'l96');
  assert.ok(setup.roofH >= 3.5, 'starts on a roof ' + setup.roofH);
  assert.ok(!setup.inPost, 'not a post member');
  assert.ok(setup.spot, 'found a spot in his view');

  await simRun(page, 20, `
    const m = entities.find((e) => e.efcMarksman), p = PL.ent;
    p.pos.set(${setup.spot.join(',')}); p.vel.set(0, 0, 0); p.health = 100; p.efcDowned = false;
    mkTrack.minRoofH = Math.min(mkTrack.minRoofH, m.pos.y - gy0(m.pos.x, m.pos.z));
    if (m.efcMkGlint) { mkTrack.glintSeen = Math.max(mkTrack.glintSeen, efcMkGlintLevel(m, entEye(p, new V3()))); if (efcMkPub(m) === 2) mkTrack.glintPub++; }`);
  const run = await page.evaluate(() => ({ log: EFC_MK.log, barks: mkBarks, track: mkTrack }));
  const warns = run.log.filter((r) => r.k === 'warn'), shots = run.log.filter((r) => r.k === 'shot');
  assert.ok(warns.length >= 1, 'he warned ' + JSON.stringify(run.log));
  assert.ok(shots.length >= 2, 'he fired twice ' + JSON.stringify(run.log));
  const first = shots[0];
  assert.ok(first.warnedFor >= 0.6, 'bark at least 0.6 s before the first shot: ' + first.warnedFor);
  assert.ok(run.barks.some((b) => b.kind === 'marksman' && b.at <= first.t - 0.6), 'a marksman bark 0.6 s before ' + JSON.stringify(run.barks));
  assert.ok(shots.every((s) => s.glint === 1), 'glint on at every shot');
  assert.ok(run.track.glintSeen > 0.6, 'glint strong toward his target ' + run.track.glintSeen);
  assert.ok(run.track.glintPub > 0, 'guests are told he aims (p.mks = 2)');
  assert.ok(run.log.some((r) => r.k === 'move' || r.k === 'hide'), 'relocates after two shots');
  assert.ok(run.track.minRoofH >= 2.0, 'stays on the roof ' + run.track.minRoofH);

  // host authority: a guest's copy does nothing itself; it mirrors p.mks
  const guest = await page.evaluate(() => {
    const m = entities.find((e) => e.efcMarksman), was = { online: MATCH.online, role: NET.role }, y = m.efcMk.state;
    MATCH.online = true; NET.role = 'guest';
    const r = efcCall('mk:update', m, 1 / 30, MATCH.time);
    MATCH.online = was.online; NET.role = was.role;
    const copy = { remoteBot: true }; efcMkNet(copy, 2); const a = copy.efcMarksman && copy.efcMkGlint === 1; efcMkNet(copy, undefined);
    return { r, same: m.efcMk.state === y, a, b: !copy.efcMarksman };
  });
  assert.ok(guest.r && guest.same && guest.a && guest.b, JSON.stringify(guest));

  // killed: he falls off the roof and stays dead
  for (let k = 0; k < 30 && await page.evaluate(() => entities.find((e) => e.efcMarksman).efcMk.state === 'move'); k++) await simRun(page, 1, 'PL.ent.health = 100;'); // shot at his next perch
  const death = await page.evaluate(() => {
    const m = entities.find((e) => e.efcMarksman), dir = new V3().subVectors(m.pos, PL.ent.pos).setY(0).normalize();
    window.mkRoof = m.pos.y; window.mkAt = { pos: m.pos.toArray(), state: m.efcMk.state, perch: m.efcMk.perch && [m.efcMk.perch.x, m.efcMk.perch.z], edge: efcMkEdge(m) && efcMkEdge(m).d };
    applyDamage(m, 500, PL.ent, 'test', false, dir);
    return { alive: m.alive, state: mkAt.state };
  });
  assert.notEqual(death.state, 'move', 'shot at a perch, not mid-dash');
  assert.equal(death.alive, false);
  await simRun(page, 6, `const m = entities.find((e) => e.efcMarksman); if (m.model.rag) mkTrack.low = Math.min(mkTrack.low ?? 99, ...m.model.rag.p.slice(0, 15).map((q) => q.y));`);
  const after = await page.evaluate(() => {
    const m = entities.find((e) => e.efcMarksman), R = m.model.rag;
    return { radial: !!(m.lastForce && m.lastForce.radial), low: mkTrack.low, roof: mkRoof, at: mkAt, ground: gy0(m.pos.x, m.pos.z), alive: m.alive };
  });
  assert.ok(after.radial, 'outward fall push');
  assert.ok(after.low < after.roof - 2, 'the body falls off the roof ' + JSON.stringify(after));
  await simRun(page, 40);
  assert.equal(await page.evaluate(() => entities.find((e) => e.efcMarksman).alive), false, 'no respawn');
  assert.deepEqual(errors, []);
  console.log('Marksman on Claudov passed', { setup, warns: warns.length, shots: shots.length, first, fall: after });
} finally {
  await browser.close();
}

// Khamsin: he is there too, on a roof
{
  const { browser, page, errors } = await openGame({ settings: { map: 'sable' } });
  try {
    await startSolo(page);
    const r = await page.evaluate(() => { const m = entities.find((e) => e.efcMarksman && !e.off); return m ? { h: m.pos.y - gy0(m.pos.x, m.pos.z), skin: m.skin } : null; });
    assert.ok(r && r.h >= 3.5 && r.skin === 'tempest', 'Marksman on a Khamsin roof ' + JSON.stringify(r));
    assert.deepEqual(errors, []);
    console.log('Marksman on Khamsin passed', r);
  } finally { await browser.close(); }
}
