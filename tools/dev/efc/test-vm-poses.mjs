// C25-3b run (low ready) and sprint (port arms) poses: weights, snap back on fire, pistol untouched, setting off.
// POSES_SHEET=1 writes a contact sheet to outbound/wip-images/<UTC>-c25-poses.png.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const S = (o) => ({ ads: 0, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0, ...o });
    const steps = (s, secs) => { let k = 0; for (let t = 0; t < secs; t += 1 / 60) k = efcVmRunWeight(1 / 60, s, 0, 0); return +k.toFixed(2); };
    EFC_VM_RUN.t = 0; EFC_VM_RUN.k = 0;
    const early = steps(S({ speed: MOVE_SPEED }), 0.5), run = steps(S({ speed: MOVE_SPEED }), 1.2);
    const fire = steps(S({ speed: MOVE_SPEED, fire: true }), 0.15), walk = (EFC_VM_RUN.t = 0, EFC_VM_RUN.k = 0, steps(S({ speed: 2 }), 2));
    const pistol = efcVmRunPose(1 / 60, S({ speed: MOVE_SPEED }), 0, 0, 'pistol');
    Settings.efcVmPoses = false; const off = { sprint: efcVmSprintPose(), run: efcVmRunPose(1 / 60, S({ speed: MOVE_SPEED }), 0, 0, 'rifle') }; Settings.efcVmPoses = true;
    return { early, run, fire, walk, pistol, off, sprint: efcVmSprintPose()[3] };
  });
  assert.equal(r.early, 0, 'no low ready in the first 0.6 s'); assert.ok(r.run > 0.9, 'low ready after running');
  assert.ok(r.fire < 0.1, 'firing brings the gun up within 0.15 s'); assert.equal(r.walk, 0, 'walking keeps the gun up');
  assert.equal(r.pistol, null); assert.deepEqual(r.off, { sprint: null, run: null }); assert.ok(r.sprint > 0.9, 'port arms: muzzle up');
  if (process.env.POSES_SHEET) {
    const frame = (o) => page.evaluate((o) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      Settings.efcVmPoses = o.on; EFC_VM_RUN.t = 0; EFC_VM_RUN.k = 0;
      const s = { ads: 0, sprint: !!o.sprint, speed: o.speed, grounded: true, crouch: false, empty: false, lat: 0, fwd: o.speed ? 1 : 0, fire: false, wall: 0, slide: 0 };
      for (let i = 0; i < 90; i++) updateViewmodel(1 / 60, s);
      renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
      return renderer.domElement.toDataURL('image/png');
    }, o);
    const sp = await page.evaluate(() => MOVE_SPEED * 1.55);
    const tiles = [['Run, engine pose', await frame({ on: false, speed: 4.75 })], ['Run, V4R low ready', await frame({ on: true, speed: 4.75 })],
      ['Sprint, engine pose', await frame({ on: false, sprint: true, speed: sp })], ['Sprint, V4R port arms', await frame({ on: true, sprint: true, speed: sp })]];
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const L = 26, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + L) * 2;
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode();
        const x = (i % 2) * W, y = Math.floor(i / 2) * (H + L);
        g.drawImage(im, x, y + L, W, H);
        g.fillStyle = '#e5e9e8'; g.font = '15px system-ui, sans-serif'; g.fillText((i + 1) + '. ' + label, x + 8, y + 18);
      }
      return cv.toDataURL('image/png');
    }, [tiles, W, H]);
    const stamp = new Date().toISOString().replace('T', '_').replace(/:/g, '').slice(0, 17);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp}-c25-poses.png`);
    fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('sheet', out);
  }
  assert.deepEqual(errors, []);
  console.log('vm poses ok', JSON.stringify(r));
} finally { await browser.close(); }
