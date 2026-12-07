// Low-poly test rifles (src/efc/18d-efc-glbguns.js): every file loads and bakes, each gun lies on the range's new-guns table and not
// on the main one, never loot, can be taken, fires and reloads (the magazine refills) with no NaN; the G3's optic is split off.
// Needs python3 build.py; serves dist/ itself. node tools/dev/efc/test-glbguns.mjs [sheet.png [sides.png]]:
// contact sheet (hip and aimed per gun) and a side view of every gun with its anchors (magenta: grips, magazine, muzzle, sight line).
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
const W = 960, H = 540, [sheet, sides] = process.argv.slice(2);
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false } });
const ok = (s) => console.log('ok   ' + s);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing'
    && Object.keys(EFC_GLBGUNS).every((id) => EFC_GLBGUNS[id].deprecated || ['ready', 'failed'].includes(EFC_GLBGUN.state[id])), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.efcLens = false; for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });
  const ids = await page.evaluate(() => Object.keys(EFC_GLBGUNS).filter((id) => !EFC_GLBGUNS[id].deprecated));
  console.log(JSON.stringify(await page.evaluate(() => EFC_GLBGUN.state)), errors.join('\n'));
  const lay = await page.evaluate(() => {
    const top = EFC_RANGE.cab.h, C = EFC_TESTGUNS;
    const test = EFC_RANGE.guns.filter((g) => g.test).map((g) => {
      const b = new THREE.Box3().setFromObject(g.obj.children[0].children[0], true);
      return { wkey: g.wkey, on: b.min.y > top - 0.01 && b.min.y < top + 0.05 && b.min.x > C.x1 - 0.15 && b.max.x < C.x0 + 0.15 };
    });
    const ids = Object.keys(EFC_GLBGUNS).filter((id) => !EFC_GLBGUNS[id].deprecated);
    return { state: ids.map((id) => EFC_GLBGUN.state[id]), test, main: efcRangeWeaponKeys().filter((k) => WEAPONS[k].efcTest), loot: ids.map((id) => efcCall('item:def', 'w_' + id)?.noLoot),
      tris: Object.fromEntries(ids.map((id) => [id, EFC_GLBGUN.parts[id].body.concat(EFC_GLBGUN.parts[id].mag).reduce((a, p) => a + p.geo.attributes.position.count / 3, 0)])),
      optic: (() => { const o = efcGlbGunAttachment('g3optic'); let n = 0; o && o.traverse((m) => { if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; })() };
  });
  console.log(JSON.stringify(lay));
  assert.ok(lay.state.every((s) => s === 'ready'), 'every file baked');
  for (const id of ids) assert.ok(lay.test.find((t) => t.wkey === id && t.on), id + ' rests on the test table');
  assert.deepEqual(lay.main, [], 'the main table leaves test guns out'); assert.ok(!lay.test.find((t) => t.wkey === 'qhb'), 'the deprecated Honey Badger is gone'); assert.ok(lay.loot.every((x) => x === true), 'never loot');
  assert.ok(lay.optic > 500, 'the G3 optic is kept apart');
  ok('every low-poly rifle lies on the new-guns table, not on the main table, never loot; G3 optic split off');

  const snap = () => page.evaluate(() => { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/png'); });
  const tiles = [];
  for (const id of ids) {
    const r = await page.evaluate((id) => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      PL.ent.pos.set(0, 0, 14); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; PL.pitch = 0;
      efcRangeTake(id); tick(60);
      const w = curW(); return { held: w && w.def.id };
    }, id);
    if (sheet) tiles.push([id + ' hip', await snap()]);
    if (sheet) {
      await page.evaluate(() => { const st = { ads: true, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < 90; i++) { VM.ads = 1; updateViewmodel(1 / 60, st); } });
      tiles.push([id + ' aimed', await snap()]);
      await page.evaluate(() => { const st = { ads: false, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 }; for (let i = 0; i < 60; i++) { VM.ads = 0; updateViewmodel(1 / 60, st); } });
    }
    const r2 = await page.evaluate(() => {
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      const w = curW(); w.mag = 10; vmKick(w.def, false); tick(20); w.mag = 0; w.reserve = 120; ctlStartReload(PL.ent);
      let nan = false; for (let i = 0; i < 400 && (VM.action || PL.ent.arms.reload || w.mag < w.def.mag); i++) { tick(1); const e = VM.root.matrixWorld.elements; if (!e.every(Number.isFinite)) nan = true; }
      return { mag: w.mag, full: w.def.mag, nan };
    });
    console.log(id, JSON.stringify({ ...r, ...r2 }));
    assert.equal(r.held, id); assert.equal(r2.nan, false); assert.equal(r2.mag, r2.full, id + ' reload refills the magazine');
  }
  ok('each rifle is taken, fires and reloads');
  const sheetPng = async (tiles, cols, tw, th) => page.evaluate(async ([tiles, cols, tw, th]) => {
    const L = 22, cv = document.createElement('canvas'); cv.width = tw * cols; cv.height = (th + L) * Math.ceil(tiles.length / cols);
    const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    for (const [i, [label, url]] of tiles.entries()) {
      const im = new Image(); im.src = url; await im.decode(); const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + L);
      g.drawImage(im, x, y + L, tw, th); g.fillStyle = '#e5e9e8'; g.font = '14px system-ui, sans-serif'; g.fillText(label, x + 6, y + 16);
    }
    return cv.toDataURL('image/png');
  }, [tiles, cols, tw, th]);
  if (sheet) fs.writeFileSync(sheet, Buffer.from((await sheetPng(tiles, 4, W / 2, H / 2)).split(',')[1], 'base64'));
  if (sides) {
    const st = [];
    for (const id of ids) {
      st.push([id, await page.evaluate((id) => { // the gun from its right side with its anchors, on a 5 cm grid
        const info = buildGunModel(id), sc = new THREE.Scene(), g = info.group;
        sc.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4640, 1.1)); const sun = new THREE.DirectionalLight(0xfff4e6, 2.2); sun.position.set(2, 3, 1.2); sc.add(sun);
        sc.add(g); g.updateMatrixWorld(true);
        const dot = (p, c = 0xff00ff) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.005), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); s.position.copy(p); s.renderOrder = 9; sc.add(s); };
        for (const p of [info.gripR, info.gripL, info.magHome, info.muzzle.position, info.eject.position]) dot(p);
        const line = (a, b, c) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: c, depthTest: false })); l.renderOrder = 9; sc.add(l); };
        line(new V3(0.1, info.sightY, 0.6), new V3(0.1, info.sightY, -0.7), 0x00ffff); dot(new V3(0, info.sightY, info.adsZ), 0x00ffff);
        for (let z = -0.7; z <= 0.6; z += 0.05) line(new V3(-0.2, -0.3, z), new V3(-0.2, 0.3, z), 0x777777);
        for (let y = -0.3; y <= 0.3; y += 0.05) line(new V3(-0.2, y, -0.7), new V3(-0.2, y, 0.6), 0x777777);
        const half = 0.2, aspect = 2.6, cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.01, 10);
        cam.position.set(2, -0.03, -0.1); cam.lookAt(0, -0.03, -0.1); cam.updateMatrixWorld();
        const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1040, 400); r.setClearColor(0x8c9094, 1);
        r.toneMapping = THREE.ACESFilmicToneMapping; r.outputEncoding = THREE.sRGBEncoding; r.render(sc, cam);
        const u = r.domElement.toDataURL('image/png'); r.dispose(); return u;
      }, id)]);
    }
    fs.writeFileSync(sides, Buffer.from((await sheetPng(st, 2, 1040, 400)).split(',')[1], 'base64'));
  }
  assert.deepEqual(errors.filter((e) => !/WebGL|GPU stall/.test(e)), []);
  console.log('glbguns ok');
} finally { await browser.close(); srv.kill(); }
