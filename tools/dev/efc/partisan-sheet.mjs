// Contact sheet of the Partisan raid rifles (BUG-1205-4 review): hip and full aim per weapon, irons and optic variants.
// Usage: EFC_TEST_URL=... node tools/dev/efc/partisan-sheet.mjs [out.png] [weapon ids comma-separated] [optic]
import fs from 'node:fs';
import { openGame, startSolo } from './harness.mjs';

const out = process.argv[2] || '/tmp/partisan-sheet.png';
const W = 400, H = 225;
const { browser, page } = await openGame({ w: W, h: H, settings: { quality: 'medium', efcLens: false } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const ids = process.argv[3] ? process.argv[3].split(',') : await page.evaluate(() => EFC_PARTISAN_PROFILES.map((p) => p[0]));
  const optic = process.argv[4] || '';
  const tiles = [];
  for (const id of ids) for (const ads of [0, 1]) {
    const url = await page.evaluate(([id, ads, optic]) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      Settings.efcLens = false;
      const def = optic ? weaponDef(id, [optic]) : WEAPONS[id];
      vmEquip(def); VM.lower = 0; VM.lowerTarget = 0;
      const s = { ads: !!ads, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 };
      VM.ads = ads;
      for (let i = 0; i < 90; i++) { VM.ads = ads; updateViewmodel(1 / 60, s); }
      renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
      return renderer.domElement.toDataURL('image/png');
    }, [id, ads, optic]);
    tiles.push([`${id}${optic ? ' +' + optic : ''} ${ads ? 'aim' : 'hip'}`, url]);
  }
  const png = await page.evaluate(async ([tiles, W, H]) => {
    const L = 20, cols = 4, rows = Math.ceil(tiles.length / cols), cv = document.createElement('canvas'); cv.width = W * cols; cv.height = (H + L) * rows;
    const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    for (const [i, [label, url]] of tiles.entries()) {
      const im = new Image(); im.src = url; await im.decode();
      const x = (i % cols) * W, y = Math.floor(i / cols) * (H + L);
      g.drawImage(im, x, y + L, W, H); g.fillStyle = '#e5e9e8'; g.font = '13px system-ui, sans-serif'; g.fillText(label, x + 6, y + 14);
    }
    return cv.toDataURL('image/png');
  }, [tiles, W, H]);
  fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
  console.log('sheet', out, tiles.length);
} finally { await browser.close(); }
