// C25-4 V4R muzzle flash: smaller and two frames long in live raids, stronger viewmodel light, a world light pulse and side
// jets; the setting off and silenced guns keep the engine's flash. FLASH_SHEET=1 writes outbound/wip-images/<UTC>-c25-flash.png.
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
    const def = armsW(PL.ent).def, rnd = Math.random; Math.random = () => 0.5;
    try {
      const kick = (on) => { Settings.efcFlashV4R = on; vmKick(def, false); return { t: +VM.flashT0.toFixed(3), s: +VM.flash.scale.x.toFixed(3), l: +vmFlash.intensity.toFixed(2) }; };
      const off = kick(false), on = kick(true);
      const n0 = EFC_SHOTFX.n, lit0 = flashLights.filter((l) => l.t > 0).length;
      efcFlashWorld(camera.position.clone(), camFwd(new THREE.Vector3()), def);
      const world = { jets: EFC_SHOTFX.n - n0, lights: flashLights.filter((l) => l.t > 0).length - lit0 };
      return { off, on, world };
    } finally { Math.random = rnd; Settings.efcFlashV4R = true; }
  });
  assert.equal(r.on.t, 0.033); assert.ok(r.off.t >= 0.05);
  assert.ok(r.on.s < r.off.s * 0.7, 'smaller rosette: ' + JSON.stringify(r));
  assert.ok(r.on.l > r.off.l * 1.5, 'stronger viewmodel light');
  assert.ok(r.world.jets >= 3 && r.world.lights >= 1, 'side jets and a world light pulse: ' + JSON.stringify(r.world));
  if (process.env.FLASH_SHEET) {
    const frame = (on) => page.evaluate((on) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      Settings.efcFlashV4R = on; Settings.efcShotFx = on; const e = PL.ent; e.health = 100; armsW(e).mag = 30; e.arms.fireCd = 0;
      for (let t = 0; t < 2; t += 1 / 30) { matchTick(1 / 30, false); updateFx(1 / 30); }
      ctlShoot(e, MATCH.time); matchTick(1 / 60, false); updateFx(1 / 60);
      renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
      return renderer.domElement.toDataURL('image/png');
    }, on);
    const tiles = [['Engine flash (rosette)', await frame(false)], ['V4R flash: small core, light, side jets', await frame(true)]];
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const L = 26, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H + L;
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode();
        g.drawImage(im, i * W, L, W, H); g.fillStyle = '#e5e9e8'; g.font = '15px system-ui, sans-serif'; g.fillText((i + 1) + '. ' + label, i * W + 8, 18);
      }
      return cv.toDataURL('image/png');
    }, [tiles, W, H]);
    const stamp = new Date().toISOString().replace('T', '_').replace(/:/g, '').slice(0, 17);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp}-c25-flash.png`);
    fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('sheet', out);
  }
  assert.deepEqual(errors, []);
  console.log('flash ok', JSON.stringify(r));
} finally { await browser.close(); }
