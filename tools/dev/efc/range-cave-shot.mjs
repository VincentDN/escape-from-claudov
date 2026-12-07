// BD-23 range hideout cave: real frames of the keyframe view (spawn, looking downrange) and the balcony view, plus a few others.
// node tools/dev/efc/range-cave-shot.mjs outdir [quality]   (after python3 build.py, served over http: EFC_TEST_URL=...)
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const out = path.resolve(process.argv[2] || 'outbound/wip-images'), quality = process.argv[3] || 'medium';
mkdirSync(out, { recursive: true });
const SHOTS = {
  spawn: { pos: [0.4, 0, 1.0], yaw: Math.PI, pitch: 0.06 }, // the keyframe: from the spawn end looking down the range (+z)
  balcony: { pos: [-11.0, 0.7, 17.4], yaw: Math.PI / 2 - 0.12, pitch: -0.22 }, // on the ledge, looking out at the snow cone (-x)
  doorway: { pos: [-4.6, 0.7, 16.1], yaw: Math.PI / 2, pitch: 0.02 }, // on the platform, looking out through the doorway
  line: { pos: [-1.5, 0, 17.5], yaw: Math.PI, pitch: 0.1 }, // behind the firing line
  tunnel: { pos: [-7.2, 0.7, 16.1], yaw: Math.PI / 2, pitch: -0.15 }, // in the doorway, looking out and down at the floor
  floor: { pos: [0, 0, 3], yaw: Math.PI, pitch: -0.35 }, // the floor ahead of the spawn
};
const { browser, page, errors } = await openGame({ init: process.env.CAVE_INIT || undefined, hash: '#range', noMap: true, w: 1600, h: 680, settings: { map: 'claudov', mode: 'raid', quality } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing' && EFC_RANGE_CAVE.group, null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => LIGHT.ready);
  console.log(JSON.stringify(await page.evaluate(() => ({ csm: !!csm, on: EFC_RANGE_CAVE.mats.rock.userData.csmOn, cast: EFC_RANGE_CAVE.group.children.filter((m) => m.castShadow).length, vol: !!WMU.tVol.value, sunI: csm && csm.lights[0].intensity }))));
  for (const [name, S] of Object.entries(SHOTS)) {
    if (process.argv[4] && !process.argv[4].split(',').includes(name)) continue;
    const info = await page.evaluate(([S, process_nosun]) => {
      const me = PL.ent;
      for (let i = 0; i < 20; i++) { me.pos.set(S.pos[0], S.pos[1], S.pos[2]); me.vel.set(0, 0, 0); PL.yaw = S.yaw; PL.pitch = S.pitch; matchTick(1 / 30, false); }
      const inside = S.pos[0] > -9; if (typeof csm !== 'undefined' && csm && process_nosun) csm.lights.forEach((l) => (l.visible = !inside));
      $('msg').className = 'msg'; HUD.msgT = 0;
      renderFrame(0); renderFrame(0);
      return { pos: me.pos.toArray().map((v) => +v.toFixed(2)), calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    }, [S, !process.env.CAVE_SUN]);
    const f = path.join(out, 'range-cave-' + name + '.png');
    await page.screenshot({ path: f, timeout: 300000 });
    console.log(name, f, JSON.stringify(info));
  }
  if (errors.length) console.log(errors.join('\n'));
} finally { await browser.close(); }
