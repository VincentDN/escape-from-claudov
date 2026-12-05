// C22-6 lens mask and turn blur: the pure blur vector, black corners with the mask on, a blur only while turning, settings
// off. LENS_SHEET=1 writes outbound/wip-images/<UTC>-c22-6-mask-blur.png.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  assert.equal(await page.evaluate(() => Settings.efcLensMask), true, 'mask on by default');
  const pure = await page.evaluate(() => ({ still: efcLensBlurVec(0, 0), slow: efcLensBlurVec(3, 0), fast: efcLensBlurVec(10, 0).map((v) => +v.toFixed(4)) }));
  assert.deepEqual(pure.still, [0, 0]); assert.deepEqual(pure.slow, [0, 0]); assert.deepEqual(pure.fast, [-0.0025, 0]);
  await startSolo(page);
  const shot = (o) => page.evaluate((o) => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    Settings.efcLensMask = o.mask; Settings.efcLensBlur = o.blur;
    for (let k = 0; k < 6; k++) matchTick(1 / 30, false);
    EFC_LENS.prev = { now: performance.now() / 1000 - 1 / 30, yaw: PL.yaw - (o.turn || 0) / 30, pitch: PL.pitch };
    efcLensSync();
    renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
    const c = renderer.domElement, g = document.createElement('canvas'); g.width = c.width; g.height = c.height;
    const x = g.getContext('2d'); x.drawImage(c, 0, 0);
    const corner = Array.from(x.getImageData(4, 4, 8, 8).data).filter((_, i) => i % 4 !== 3);
    return { url: c.toDataURL('image/png'), corner: corner.reduce((a, b) => a + b, 0) / corner.length, blur: EFC_LENS.blur.slice() };
  }, o);
  const plain = await shot({ mask: false, blur: true }), mask = await shot({ mask: true, blur: true });
  const turn = await shot({ mask: true, blur: true, turn: 8 }), turnOff = await shot({ mask: false, blur: false, turn: 8 });
  assert.ok(mask.corner < 8 && plain.corner > 20, `mask blackens the corners (${plain.corner.toFixed(1)} -> ${mask.corner.toFixed(1)})`);
  assert.deepEqual(plain.blur, [0, 0]); assert.ok(Math.abs(turn.blur[0]) > 0.002, 'turning blurs: ' + turn.blur);
  assert.deepEqual(turnOff.blur, [0, 0], 'blur setting off');
  await page.evaluate(() => { Settings.efcLensMask = true; Settings.efcLensBlur = true; });
  if (process.env.LENS_SHEET) {
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const L = 26, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + L) * 2;
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode();
        const x = (i % 2) * W, y = Math.floor(i / 2) * (H + L);
        g.drawImage(im, x, y + L, W, H); g.fillStyle = '#e5e9e8'; g.font = '15px system-ui, sans-serif'; g.fillText((i + 1) + '. ' + label, x + 8, y + 18);
      }
      return cv.toDataURL('image/png');
    }, [[['Lens as on beta (mask off)', plain.url], ['Lens mask on: round lens, blue rim', mask.url], ['Mask on, turning at 8 rad/s: motion blur', turn.url], ['Mask and blur off, turning', turnOff.url]], W, H]);
    const stamp = new Date().toISOString().replace('T', '_').replace(/:/g, '').slice(0, 17);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp}-c22-6-mask-blur.png`);
    fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('sheet', out);
  }
  assert.deepEqual(errors, []);
  console.log('lens mask and blur ok', JSON.stringify({ plain: plain.corner, mask: mask.corner, blur: turn.blur }));
} finally { await browser.close(); }
