// PP-19-01 (src/efc/18c-efc-pp19.js): the GLB decodes into the baked gun, it lies on the range's main table and can drop as loot, it
// is taken, idles, aims, fires and reloads (the magazine refills) in our own arms. Needs the opened file
// (assets/fppack/pp19.glb, tools/dev/anim/sealed-fppack.sh open) and python3 build.py; the script serves dist/ itself.
// node tools/dev/efc/test-pp19.mjs [sheet.png [table.png]]: contact sheet (hip, aimed, firing, reload) and the gun on the main table.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { REPO } from './harness.mjs';

const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame } = await import('./harness.mjs');
const W = 960, H = 540, [sheet, tableShot] = process.argv.slice(2);
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false } });
const ok = (s) => console.log('ok   ' + s);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing' && EFC_PP19.state !== 'loading' && EFC_RANGE.guns.some((g) => g.wkey === 'pp19'), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.efcLens = false; for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });
  const lay = await page.evaluate(() => {
    const top = EFC_RANGE.cab.h, g = EFC_RANGE.guns.find((x) => x.wkey === 'pp19'), b = new THREE.Box3().setFromObject(g.obj.children[0].children[0], true);
    return { state: EFC_PP19.state, parts: EFC_PP19.parts.length, on: b.min.y > top - 0.01 && b.min.y < top + 0.05, test: !!g.test, meshes: g.meshes.length, loot: efcCall('item:def', 'w_pp19')?.noLoot, z: +((b.min.z + b.max.z) / 2).toFixed(2) };
  });
  console.log(JSON.stringify(lay));
  assert.equal(lay.state, 'ready'); assert.ok(lay.parts > 5, 'gun parts baked');
  assert.ok(lay.on && !lay.test, 'on the main table'); assert.ok(!lay.loot, 'can drop as loot');
  ok('the PP-19-01 lies on the main table and is in the loot pool');

  const snap = () => page.evaluate(() => { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/png'); });
  if (tableShot) {
    await page.evaluate((z) => { PL.ent.pos.set(3.4, 0, z); for (let k = 0; k < 4; k++) matchTick(1 / 30, false); }, lay.z);
    await page.evaluate((z) => { VM.root.visible = false; camera.position.set(3.9, 1.45, z); camera.lookAt(5.4, 0.9, z); camera.updateMatrixWorld(); }, lay.z);
    const u = await snap(); await page.evaluate(() => { VM.root.visible = true; }); fs.writeFileSync(tableShot, Buffer.from(u.split(',')[1], 'base64'));
  }
  const tiles = [];
  for (const id of ['pp19']) {
    const r = await page.evaluate((id) => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      PL.ent.pos.set(0, 0, 14); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; PL.pitch = 0;
      efcRangeTake(id); tick(60);
      const w = curW(), out = { held: w && w.def.id, clips: [], nan: false, ours: null };
      const look = () => { if (!Number.isFinite(VM.holder.position.x + VM.holder.position.y + VM.holder.position.z)) out.nan = true; };
      look();
      return out;
    }, id);
    tiles.push([id + ' hip', await snap()]);
    await page.evaluate(() => { const st = { ads: true, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < 90; i++) { VM.ads = 1; updateViewmodel(1 / 60, st); } });
    tiles.push([id + ' aimed', await snap()]);
    await page.evaluate(() => { const st = { ads: false, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < 60; i++) { VM.ads = 0; updateViewmodel(1 / 60, st); } });
    const r2 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      const w = curW(); w.mag = 10; vmKick(w.def, false); tick(3); return VM.action || '-';
    });
    tiles.push([id + ' firing', await snap()]);
    const r3 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      tick(20); const w = curW(); w.mag = 0; w.reserve = 120; ctlStartReload(PL.ent); const d = VM.actionDur; tick(Math.round(d * 30 * 0.45));
      return { clip: VM.action || '-', d };
    });
    tiles.push([id + ' reload', await snap()]);
    const r4 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      const w = curW(); for (let i = 0; i < 400 && (VM.action || PL.ent.arms.reload || w.mag < w.def.mag); i++) tick(1); return { mag: w.mag, clip: VM.action || '-' };
    });
    console.log(id, JSON.stringify({ ...r, fire: r2, reload: r3, after: r4 }));
    assert.equal(r.held, id); assert.equal(r.nan, false);
    assert.equal(r4.mag, 30, id + ' reload refills the magazine');
  }
  ok('the PP-19-01 is taken, idles, aims, fires and reloads in our own arms');
  if (sheet) {
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const tw = W / 2, th = H / 2, L = 22, cols = 4, cv = document.createElement('canvas'); cv.width = tw * cols; cv.height = (th + L) * Math.ceil(tiles.length / cols);
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode(); const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + L);
        g.drawImage(im, x, y + L, tw, th); g.fillStyle = '#e5e9e8'; g.font = '14px system-ui, sans-serif'; g.fillText(label, x + 6, y + 16);
      }
      return cv.toDataURL('image/png');
    }, [tiles, W, H]);
    fs.writeFileSync(sheet, Buffer.from(png.split(',')[1], 'base64'));
  }
  assert.deepEqual(errors.filter((e) => !/WebGL|GPU stall/.test(e)), []);
  console.log('pp19 ok');
} finally { await browser.close(); srv.kill(); }
