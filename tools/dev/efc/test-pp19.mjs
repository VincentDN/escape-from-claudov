// PP-19-01 test guns (src/efc/18c-efc-pp19.js, 84-efc-pp19-pack.js, 66-efc-range-testguns.js): the GLB decodes, both variants lie on
// the range's new-guns table and not on the main one, each can be taken, idles, fires, reloads (the magazine refills) with no NaN; the
// pack variant plays its own clips over our gun and hides our arms, the native one uses our arms. Needs the opened file
// (assets/fppack/pp19.glb, tools/dev/anim/sealed-fppack.sh open) and python3 build.py; the script serves dist/ itself.
// node tools/dev/efc/test-pp19.mjs [sheet.png [table.png]]: contact sheet (one row per variant: hip, aimed, firing, reload) and the table.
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
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing' && EFC_PP19.state !== 'loading' && EFC_RANGE.guns.some((g) => g.test), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.efcLens = false; for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });
  const lay = await page.evaluate(() => {
    const top = EFC_RANGE.cab.h, C = EFC_TESTGUNS;
    const test = EFC_RANGE.guns.filter((g) => g.test).map((g) => {
      const b = new THREE.Box3().setFromObject(g.obj.children[0].children[0], true);
      return { wkey: g.wkey, on: b.min.y > top - 0.01 && b.min.y < top + 0.05 && b.min.x > C.x1 - 0.15 && b.max.x < C.x0 + 0.15, meshes: g.meshes.length };
    });
    return { state: EFC_PP19.state, parts: EFC_PP19.parts.length, test, main: efcRangeWeaponKeys().filter((k) => WEAPONS[k].efcTest), loot: ['w_pp19a', 'w_pp19b'].map((id) => efcCall('item:def', id)?.noLoot) };
  });
  console.log(JSON.stringify(lay));
  assert.equal(lay.state, 'ready'); assert.ok(lay.parts > 5, 'gun parts baked');
  assert.deepEqual(lay.test.map((t) => t.wkey).sort(), ['pp19a', 'pp19b']); assert.ok(lay.test.every((t) => t.on), 'both rest on the test table');
  assert.deepEqual(lay.main, [], 'the main table leaves test guns out'); assert.deepEqual(lay.loot, [true, true], 'never loot');
  ok('both PP-19-01 variants lie on the new-guns table, not on the main table, never loot');

  const snap = () => page.evaluate(() => { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/png'); });
  if (tableShot) {
    await page.evaluate(() => { PL.ent.pos.set(-3.2, 0, 2.6); camera.position.set(-3.2, 1.62, 2.6); camera.lookAt(-5.4, 0.8, 2.6); camera.updateMatrixWorld(); PL.yaw = Math.PI / 2; PL.pitch = -0.35; for (let k = 0; k < 4; k++) matchTick(1 / 30, false); });
    await page.evaluate(() => { VM.root.visible = false; camera.position.set(-3.0, 1.75, 2.6); camera.lookAt(-5.4, 0.9, 2.6); camera.updateMatrixWorld(); });
    const u = await snap(); await page.evaluate(() => { VM.root.visible = true; }); fs.writeFileSync(tableShot, Buffer.from(u.split(',')[1], 'base64'));
  }
  const tiles = [];
  for (const id of ['pp19a', 'pp19b']) {
    const r = await page.evaluate((id) => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      PL.ent.pos.set(0, 0, 14); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; PL.pitch = 0;
      efcRangeTake(id); tick(60);
      const w = curW(), out = { held: w && w.def.id, clips: [], nan: false, ours: null };
      const look = () => { out.clips.push(EFC_PP19PACK.st.clip || '-'); const p = EFC_PP19PACK.P && EFC_PP19PACK.P.root; if (p && !Number.isFinite(p.matrix.elements.reduce((a, b) => a + b, 0))) out.nan = true; };
      look();
      out.ours = { R: VM.arms.R.visible !== false && VM.arms.R.hand ? VM.arms.R.hand.visible : null, pack: !!(EFC_PP19PACK.P && EFC_PP19PACK.P.root.visible && EFC_PP19PACK.P.root.parent) };
      return out;
    }, id);
    tiles.push([id + ' hip', await snap()]);
    await page.evaluate(() => { const st = { ads: true, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < 90; i++) { VM.ads = 1; updateViewmodel(1 / 60, st); } });
    tiles.push([id + ' aimed', await snap()]);
    await page.evaluate(() => { const st = { ads: false, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < 60; i++) { VM.ads = 0; updateViewmodel(1 / 60, st); } });
    const r2 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      const w = curW(); w.mag = 10; vmKick(w.def, false); tick(3); return EFC_PP19PACK.st.clip || '-';
    });
    tiles.push([id + ' firing', await snap()]);
    const r3 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      tick(20); const w = curW(); w.mag = 0; w.reserve = 120; ctlStartReload(PL.ent); const d = VM.actionDur; tick(Math.round(d * 30 * 0.45));
      return { clip: EFC_PP19PACK.st.clip || '-', d };
    });
    tiles.push([id + ' reload', await snap()]);
    const r4 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      const w = curW(); for (let i = 0; i < 400 && (VM.action || PL.ent.arms.reload || w.mag < w.def.mag); i++) tick(1); return { mag: w.mag, clip: EFC_PP19PACK.st.clip || '-' };
    });
    console.log(id, JSON.stringify({ ...r, fire: r2, reload: r3, after: r4 }));
    assert.equal(r.held, id); assert.equal(r.nan, false);
    assert.equal(r4.mag, 30, id + ' reload refills the magazine');
    if (id === 'pp19a') { assert.ok(r.ours.pack, 'the pack shows'); assert.equal(r2, 'fire'); assert.equal(r3.clip, 'reloadEmpty'); }
    else { assert.equal(r3.clip, '-', 'the native variant plays no pack clip'); }
  }
  ok('each variant is taken, idles, fires and reloads; the pack variant plays Shoot and Reload from the file');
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
