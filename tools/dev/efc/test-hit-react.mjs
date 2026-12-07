// C27 test (docs/plans/2026-12-06-hit-reactions.md): a non-fatal hit makes a Warden stagger along the shot (stumble steps, no shot
// while it gets its balance back, torso that leans with the hit and swings back past upright); a lethal hit does not; near-miss cues
// fire for bullets that pass close to the player's head, on the right side, with no ringing, and never for his own shots.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const out = {};
    out.sev = [efcStgSeverity(10, 'body'), efcStgSeverity(40, 'body'), efcStgSeverity(40, 'legs'), efcStgSeverity(40, 'head'), efcStgSeverity(200, 'legs')].map((v) => +v.toFixed(2));
    for (const b of entities) if (b.squad === 'w') { b.tactic = 'roam'; b.warnT = 0; b.lastSeenT = -99; b.visible = false; }
    const b = entities.find((e) => e.squad === 'w' && e.alive);
    out.found = !!b;
    // (1) non-fatal hit along +x
    b.health = 100; b.lastForce = { dir: new V3(1, 0, 0), mag: 3, lift: 0.5, part: 'body' };
    b.efcPlate = { life: b.spawnAt, hits: 0, said: true }; // no C36 plate: this measures the stagger of a flesh hit
    const p0 = b.pos.clone(), dir = new V3(1, 0, 0);
    applyDamage(b, 30, PL.ent, 'test', false, dir);
    out.stg = b.efcStg ? { k: +b.efcStg.k.toFixed(2), lock: +b.efcStg.lock.toFixed(2), dur: +b.efcStg.dur.toFixed(2) } : null;
    out.kickLeft = +(b.model.hitKick || 0).toFixed(2);
    let fired = 0, ads = 0, tiltMax = 0, tiltMin = 0, frames = 0, moved = null;
    const lock = b.efcStg.lock, t0 = b.efcStg.t0, half = b.efcStg.dur * 0.55;
    b.vel.set(0, 0, 0); // (its own wish comes back after the stagger: measured while the stumble has the controls)
    for (let i = 0; i < 45; i++) {
      matchTick(1 / 30, false);
      if (MATCH.time - t0 < lock) { if (b.input.fire || b.input.firePressed) fired++; if (b.input.ads) ads++; }
      if (moved === null && MATCH.time - t0 >= half) moved = (b.pos.x - p0.x) * dir.x + (b.pos.z - p0.z) * dir.z;
      const s = b.efcStgS; if (s) { const t = s.tx * dir.x + s.tz * dir.z; tiltMax = Math.max(tiltMax, t); tiltMin = Math.min(tiltMin, t); frames++; }
    }
    out.moved = +moved.toFixed(2);
    out.fired = fired; out.ads = ads; out.tiltMax = +tiltMax.toFixed(3); out.tiltMin = +tiltMin.toFixed(3); out.frames = frames;
    out.cleared = b.efcStg === null;
    // (2) lethal hit: no stagger, ragdoll instead
    const c = entities.find((e) => e.squad === 'w' && e.alive && e !== b);
    c.health = 20; c.efcStg = null; applyDamage(c, 80, PL.ent, 'test', false, dir);
    out.lethal = { alive: c.alive, stg: !!c.efcStg };
    // (2b) C27-2 balance arm on a hard stagger: the support hand goes out to the side
    const d2 = entities.find((e) => e.squad === 'w' && e.alive && e !== b && e !== c && !e.efcShwMade); // (the Shield Warden's left arm stays on his shield)
    d2.health = 100; d2.efcStg = null; d2.efcStgS = null; d2.efcTip = null;
    efcStgStart(d2, 0.8, 1, 0, false, MATCH.time, {});
    let armOut = 0;
    for (let i = 0; i < 12; i++) {
      matchTick(1 / 30, false);
      const J = d2.model.J, rx = Math.cos(d2.yaw), rz = -Math.sin(d2.yaw);
      armOut = Math.max(armOut, -((J[J_HAL].x - J[J_SHL].x) * rx + (J[J_HAL].z - J[J_SHL].z) * rz));
    }
    out.armOut = +armOut.toFixed(2);
    // (2c) C27-3 spasm: same seed, same jolts; a low-health body hit sets one off
    const pa = efcSpzPlan(42, 0), pb = efcSpzPlan(42, 0);
    out.spzSame = JSON.stringify(pa.j) === JSON.stringify(pb.j); out.spzN = pa.j.length;
    const rnd = Math.random; Math.random = () => 0.1;
    d2.health = 40; d2.efcTip = null; d2.efcStg = null; applyDamage(d2, 12, PL.ent, 'test', false, dir);
    Math.random = rnd;
    out.spz = !!d2.efcSpz && d2.alive;
    // (2d) C27-4 tip-over: stacked hits tip a Warden; he lies, then gets back up
    const e4 = entities.find((e) => e.squad === 'w' && e.alive && e !== b && e !== c && e !== d2) || d2;
    e4.health = 100; e4.efcStg = null; e4.efcStgS = null; e4.efcTip = null; e4.efcSpz = null;
    e4.lastForce = { dir: dir.clone(), mag: 3, lift: 0.5, part: 'legs' };
    applyDamage(e4, 60, PL.ent, 'test', false, dir);
    if (!e4.efcTip) applyDamage(e4, 40, PL.ent, 'test', false, dir);
    out.tipStart = e4.efcTip ? e4.efcTip.phase : null;
    let headMin = 9, tipFired = 0, phases = new Set();
    for (let i = 0; i < 150 && e4.alive; i++) {
      matchTick(1 / 30, false);
      if (e4.efcTip) { phases.add(e4.efcTip.phase); if (e4.input.fire || e4.input.firePressed) tipFired++; }
      headMin = Math.min(headMin, e4.model.J[J_HEAD].y - e4.pos.y);
    }
    out.tip = { alive: e4.alive, headMin: +headMin.toFixed(2), phases: [...phases].join(','), fired: tipFired, done: !e4.efcTip, headEnd: +(e4.model.J[J_HEAD].y - e4.pos.y).toFixed(2) };
    out.wall = typeof efcStgWall(e4, 1, 0) === 'number';
    // (2e) a guest plays the host's 'stg' event: same tip-over and spasm seed
    const g = entities.find((e) => e.squad === 'w' && e.alive && !e.efcTip && e !== e4) || d2;
    g.efcTip = null; g.efcSpz = null;
    const host = window.efcIsHost, ne = window.netEntity;
    window.efcIsHost = () => false; window.netEntity = (id) => (id === 'g1' ? g : null);
    try { EFC.netClient.stg({ i: 'g1', k: 1.1, x: 1, z: 0, l: 1, t: 1, s: 7 }, 'host'); } finally { window.efcIsHost = host; window.netEntity = ne; }
    out.guest = { tip: g.efcTip ? g.efcTip.phase : null, spz: g.efcSpz ? g.efcSpz.seed : null };
    // (3) near misses, camera looking down -z
    const played = [], realPlay = sfxPlay, realWhiz = sfxWhiz; let whiz = 0;
    window.sfxPlay = (id, ...a) => { played.push(id); return realPlay(id, ...a); };
    window.sfxWhiz = (...a) => { whiz++; return realWhiz(...a); };
    camera.position.set(PL.ent.pos.x, PL.ent.pos.y + 1.6, PL.ent.pos.z); camera.quaternion.identity(); camera.updateMatrixWorld();
    const cam = camera.position, z = new V3(0, 0, 1), shot = (x, who) => efcNearMiss(who, new V3(cam.x + x, cam.y, cam.z - 20), z, 40, null);
    const foe = entities.find((e) => e.squad === 'w' && e.alive && !allied(e, PL.ent));
    MATCH.time += 1; out.right = shot(1, foe);
    MATCH.time += 1; out.left = shot(-1.8, foe);
    MATCH.time += 1; out.far = shot(4, foe);
    MATCH.time += 1; out.own = shot(0.5, PL.ent);
    out.whiz = whiz; out.ring = played.filter((id) => /ring/.test(id)).length;
    out.el = document.getElementById('efcNM') ? [...document.getElementById('efcNM').classList].sort().join(' ') : null;
    window.sfxPlay = realPlay; window.sfxWhiz = realWhiz;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.deepEqual(r.sev, [0.25, 1, 1.3, 0.8, 1.3]);
  assert.ok(r.found);
  assert.ok(r.stg && r.stg.k > 0.3, 'a 30-damage body hit staggers (after armour)');
  assert.ok(r.kickLeft > 0 && r.kickLeft < 1, 'the fixed flinch keeps only part of its kick');
  assert.equal(r.fired, 0, 'no shot during the balance lock'); assert.equal(r.ads, 0);
  assert.ok(r.moved > 0.15, 'stumbles along the shot: ' + r.moved);
  assert.ok(r.tiltMax > 0.08, 'torso leans with the hit');
  assert.ok(r.tiltMin < -0.01, 'and swings back past upright');
  assert.ok(r.cleared, 'balance back after the stagger');
  assert.deepEqual(r.lethal, { alive: false, stg: false });
  assert.ok(r.armOut > 0.3, 'support arm out for balance: ' + r.armOut);
  assert.ok(r.spzSame && r.spzN >= 4, 'spasm jolts follow the seed'); assert.ok(r.spz, 'low-health body hit spasms');
  assert.equal(r.tipStart, 'fall', 'stacked hits tip him over');
  assert.ok(r.tip.alive && r.tip.headMin < 0.8, 'he goes down: head ' + r.tip.headMin);
  assert.equal(r.tip.phases, 'fall,lie,up'); assert.equal(r.tip.fired, 0);
  assert.ok(r.tip.done && r.tip.headEnd > 1.2, 'and gets back up: head ' + r.tip.headEnd);
  assert.ok(r.wall);
  assert.deepEqual(r.guest, { tip: 'fall', spz: 7 }, 'a guest replays the tip-over and the spasm seed');
  assert.ok(r.right && r.right.whiz && r.right.side === 'r', 'close pass on the right: whiz and right edge');
  assert.ok(r.left && !r.left.whiz && r.left.side === 'l', 'wider pass on the left: edge hint, no whiz');
  assert.equal(r.far, null); assert.equal(r.own, null);
  assert.equal(r.whiz, 1); assert.equal(r.ring, 0, 'no ear ringing from gunfire');
  assert.equal(r.el, 'l on');
  assert.deepEqual(errors, []);
  console.log('hit react ok');
} finally { await browser.close(); }
