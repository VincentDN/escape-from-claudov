// C21-7 gunfire bands: report delay up to 1.8 s in raids, and the supersonic crack timed at the bullet's closest approach.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const pure = await page.evaluate(() => {
    const m = new V3(0, 0, 0), dir = new V3(0, 0, -1);
    return {
      d15: efcGunDelay(15), d400: efcGunDelay(400), d1000: efcGunDelay(1000),
      pass: efcGunPass(m, dir, new V3(3, 0, -300), 800), away: efcGunPass(m, dir, new V3(0, 0, 50), 800),
    };
  });
  assert.ok(Math.abs(pure.d15 - 15 / 343) < 1e-9);
  assert.ok(Math.abs(pure.d400 - 400 / 343) < 1e-9, 'a 400 m shot lands 1.17 s late in a raid');
  assert.equal(pure.d1000, 1.8, 'capped at 1.8 s');
  assert.ok(Math.abs(pure.pass.r - 3) < 1e-9 && Math.abs(pure.pass.s - 300) < 1e-9);
  assert.ok(pure.pass.t < 300 / 343, 'the crack beats the report');
  assert.equal(pure.away, null, 'a bullet going away never cracks');
  const live = await page.evaluate(async () => {
    initAudio(); efcEmit('raid:begin'); await sfxLoad('realism_fire'); await sfxLoad('armes');
    const l = camera.position, bot = entities.find((e) => !e.isPlayer);
    const shoot = (kind, miss, dist) => {
      const m = new V3(l.x + dist, l.y, l.z), aim = new V3(l.x, l.y, l.z + miss).sub(m).normalize();
      bot.yaw = Math.atan2(-aim.x, -aim.z); bot.pitch = Math.asin(aim.y);
      const n = EFC_GUNFIRE.log.length; sfxGun(kind, m, bot); return EFC_GUNFIRE.log.slice(n);
    };
    return {
      rifle: shoot('ak', 0, 200), pistol: shoot('pistol', 0, 60),
      near: shoot('ak', 4, 200), far: shoot('ak', 90, 200),
      cls: gunSndOf('ak').cls, ready: sfxHas('c21_a5'),
    };
  });
  assert.ok(live.ready, 'realism_fire loads at raid start');
  assert.equal(live.cls, 'rifle');
  assert.equal(live.rifle.length, 1, 'a rifle shot aimed at the listener cracks once');
  assert.ok(live.rifle[0].crack < live.rifle[0].report, 'crack before thump: ' + JSON.stringify(live.rifle[0]));
  assert.equal(live.pistol.length, 0, 'pistols do not crack');
  assert.ok(live.near.length === 1 && live.near[0].r > 3.5, 'a bullet 4 m wide still cracks');
  assert.equal(live.far.length, 0, 'a bullet passing 90 m away does not crack');
  assert.deepEqual(errors, []);
  console.log('gunfire ok', JSON.stringify(live.rifle[0]));
} finally { await browser.close(); }
