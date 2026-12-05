// C22 bodycam lens: values, the pass and zoom only in a live raid, the centre holding its scale, and a contact sheet of
// street (off and on), a room and full aim. Writes outbound/wip-images/<UTC stamp>-c22-lens.png when LENS_SHEET=1.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const pure = await page.evaluate(() => ({ full: efcLensValues(1, 0), ads: efcLensValues(1, 1), off: efcLensValues(0, 0) }));
  assert.ok(Math.abs(pure.full.k - 0.16) < 1e-9 && Math.abs(pure.ads.k - 0.048) < 1e-9 && pure.off.k === 0, JSON.stringify(pure));
  assert.ok(pure.ads.vigR < pure.full.vigR, 'the vignette tightens at full aim');
  const menu = await page.evaluate(() => { efcLensSync(); return { pass: !!(EFC_LENS.pass && EFC_LENS.pass.enabled), zoom: camera.zoom }; });
  assert.deepEqual(menu, { pass: false, zoom: 1 }, 'no lens in the menus');
  await startSolo(page);
  const shot = (o) => page.evaluate((o) => {
    Settings.efcLens = o.on; const e = PL.ent;
    if (o.pos) { e.pos.set(o.pos[0], o.pos[1], o.pos[2]); e.vel.set(0, 0, 0); }
    if (o.yaw !== undefined) PL.yaw = o.yaw;
    PL.pitch = 0.02;
    for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    VM.ads = o.ads || 0; efcLensSync();
    renderFrame(0); renderFrame(0);
    const c = renderer.domElement, g = document.createElement('canvas'); g.width = c.width; g.height = c.height;
    const x = g.getContext('2d'); x.drawImage(c, 0, 0);
    const px = (cx, cy, s) => Array.from(x.getImageData(cx - s / 2, cy - s / 2, s, s).data);
    return { url: c.toDataURL('image/png'), centre: px(c.width / 2, c.height / 2, 24), corner: px(20, 20, 24), zoom: camera.zoom, on: !!(EFC_LENS.pass && EFC_LENS.pass.enabled) };
  }, o);
  const start = await page.evaluate(() => [PL.ent.pos.x, PL.ent.pos.y, PL.ent.pos.z, PL.yaw]);
  const room = await page.evaluate(() => { // the nearest roofed spot to the spawn, from the C21-8 probe
    const p = PL.ent.pos; let best = null;
    for (let r = 2; r < 80 && !best; r += 2) for (let a = 0; a < 16 && !best; a++) {
      const x = p.x + Math.cos(a / 16 * 6.283) * r, z = p.z + Math.sin(a / 16 * 6.283) * r, y = gy0(x, z);
      if (efcSpaceAt(x, y + 1.6, z).roof !== null) best = [x, y, z];
    }
    return best;
  });
  const street = { pos: start.slice(0, 3), yaw: start[3] };
  const off = await shot({ ...street, on: false }), on = await shot({ ...street, on: true });
  const inRoom = room ? await shot({ pos: room, yaw: start[3], on: true }) : null;
  const aim = await shot({ ...street, on: true, ads: 1 });
  const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
  assert.equal(off.on, false); assert.equal(off.zoom, 1);
  assert.ok(on.on && Math.abs(on.zoom - 1 / 1.16) < 1e-6, 'lens on, world camera zoomed out by 1 + k');
  assert.ok(Math.abs(aim.zoom - 1 / 1.048) < 1e-6, 'distortion eases at full aim');
  const dc = diff(off.centre, on.centre), dk = diff(off.corner, on.corner);
  assert.ok(dc < dk, `the centre changes less than the corner (centre ${dc.toFixed(1)}, corner ${dk.toFixed(1)})`);
  if (process.env.LENS_SHEET) {
    const tiles = [['Street, lens off', off.url], ['Street, bodycam lens', on.url], ['Under a roof, bodycam lens', inRoom ? inRoom.url : on.url], ['Full aim: distortion at 30 %', aim.url]];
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
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}_${stamp.slice(9)}-c22-lens.png`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('wrote', path.relative(REPO, out));
  }
  assert.deepEqual(errors, []);
  console.log('lens ok', JSON.stringify({ centre: +dc.toFixed(1), corner: +dk.toFixed(1), room: !!room }));
} finally { await browser.close(); }
