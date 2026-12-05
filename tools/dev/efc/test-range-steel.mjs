// C28-4 range steel: every plate is its own mesh with a collision box rounds stop on; a hit knocks it back and it settles again,
// rings, and flashes a hit marker that fades. Run after python3 build.py, over http (EFC_TEST_URL). Optional: a screenshot path.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const shot = process.argv[2];
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const r = await page.evaluate(() => {
    initAudio(); EFC_STEEL.log = [];
    const plates = EFC_STEEL.plates, P = plates[0], c = new V3(P.x, P.y + P.h / 2, P.z);
    const eye = new V3(P.x, P.y + P.h / 2, P.z - 6), dir = c.clone().sub(eye).normalize();
    const hit = rayWorld(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, 20, 1), d = hit.t, mat = hit.m;
    const hitAt = eye.clone().addScaledVector(dir, d);
    impactFx(hitAt, new V3(0, 0, -1), mat, false);
    const marks = EFC_STEEL.marks.length;
    for (let k = 0; k < 6; k++) matchTick(1 / 60, false);
    const swing = P.a;
    for (let k = 0; k < 300; k++) matchTick(1 / 60, false);
    const big = plates.find((q) => q.h > 0.8); impactFx(new V3(big.x, big.y + 0.4, big.z), new V3(0, 0, -1), 'metal', true);
    for (let k = 0; k < 6; k++) matchTick(1 / 60, false);
    const bigSwing = big.a;
    impactFx(new V3(0, 1, 30), new V3(0, 0, -1), 'concrete', false); // the far wall: nothing
    return {
      n: plates.length, meshes: plates.filter((q) => q.mesh && q.mesh.parent).length, dist: d, hitZ: hitAt.z, plateZ: P.z, m: mat,
      marks, swing, settled: P.a, marksAfter: EFC_STEEL.marks.length, bigSwing, log: EFC_STEEL.log,
    };
  });
  console.log(JSON.stringify(r));
  assert.equal(r.n, 13, 'thirteen plates'); assert.equal(r.meshes, 13, 'each one a mesh in the scene');
  assert.ok(Math.abs(r.hitZ - r.plateZ) < 0.05, 'a round stops on the plate face'); assert.equal(r.m, 'metal');
  assert.equal(r.marks, 1, 'a hit marker shows'); assert.ok(r.swing > 0.05, 'the plate swings back: ' + r.swing);
  assert.ok(Math.abs(r.settled) < 0.01, 'and settles: ' + r.settled); assert.equal(r.marksAfter, 1, 'the first marker faded, the big one shows');
  assert.ok(r.bigSwing > 0.02, 'a big plate moves too');
  assert.equal(r.log.length, 2, 'only plate hits count'); assert.ok(r.log.every((x) => x.rang), 'each hit rings');
  if (shot) {
    await page.evaluate(() => {
      const P = EFC_STEEL.plates[8]; PL.ent.pos.set(P.x - 1.5, groundHeight(P.x - 1.5, P.z - 8, 2), P.z - 8); PL.yaw = Math.PI + 0.18; PL.pitch = -0.02;
      for (const q of EFC_STEEL.plates) { impactFx(new V3(q.x, q.y + q.h * 0.6, q.z), new V3(0, 0, -1), 'metal', true); }
      for (let k = 0; k < 8; k++) matchTick(1 / 60, false);
    });
    await page.waitForTimeout(150); await page.screenshot({ path: shot });
  }
  assert.deepEqual(errors, []);
  console.log('range steel ok');
} finally {
  await browser.close();
}
