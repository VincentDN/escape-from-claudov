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
  assert.ok(r.right && r.right.whiz && r.right.side === 'r', 'close pass on the right: whiz and right edge');
  assert.ok(r.left && !r.left.whiz && r.left.side === 'l', 'wider pass on the left: edge hint, no whiz');
  assert.equal(r.far, null); assert.equal(r.own, null);
  assert.equal(r.whiz, 1); assert.equal(r.ring, 0, 'no ear ringing from gunfire');
  assert.equal(r.el, 'l on');
  assert.deepEqual(errors, []);
  console.log('hit react ok');
} finally { await browser.close(); }
