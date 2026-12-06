// First-person weapon packs (src/efc/80-efc-fppack.js) in the real game loop: each pack loads, replaces our arms and gun, plays idle,
// fire, reload and empty reload (and the L96 bolt) with no NaN, and the reload still refills the magazine.
// Needs the opened packs (assets/fppack/, tools/dev/anim/sealed-fppack.sh open) and an http server: the script starts one on dist/.
// Every pack gun is also on the range table. FPPACK_SHEET=<png> writes a contact sheet: one row per gun (idle, fire, reload, empty reload, aimed). FPPACK_GUNS=m4,ak47 limits the guns.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { REPO } from './harness.mjs';

const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame, startSolo } = await import('./harness.mjs');
const W = 960, H = 540, GUNS = (process.env.FPPACK_GUNS || 'm4,ak47,g3,l96,rem870,spas12').split(',');
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium' }, keepCsp: true, init: (process.env.FPPACK_DEBUG ? 'window.FPPACK_DEBUG = 1;' : '') });
const shots = [], results = {}, WEAPONS_PUMP = new Set(['rem870', 'spas12']);
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; GPUX.halt = true; });
  const WEAPONS_AUTO = await page.evaluate((ids) => Object.fromEntries(ids.map((id) => [id, !!WEAPONS[id].auto])), GUNS);
  for (const id of GUNS) {
    await page.evaluate((id) => { PL.ent.arms = makeArms([id]); vmEquip(WEAPONS[id]); PL.ent.armsIdx = 0; for (let i = 0; i < 5; i++) matchTick(1 / 30, false); }, id);
    for (let k = 0; k < 120; k++) { // the GLB loads and decodes asynchronously
      const st = await page.evaluate((id) => { const P = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file]; return P ? P.state : 'none'; }, id);
      if (st === 'ready' || st === 'failed') break; await new Promise((r) => setTimeout(r, 250));
    }
    const r = await page.evaluate(async (id) => {
      const snap = () => { renderer.info.reset(); renderFrame(0); return renderer.domElement.toDataURL('image/png'); };
      const tick = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
      const out = { state: EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].state, frames: [], clips: [], nan: false };
      const look = () => { out.clips.push((EFC_FPPACK.st.clip || '-') + (VM.action ? '' : '') ); out.acts = (out.acts || []).concat(VM.action || '-'); const p = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].root; if (p && !Number.isFinite(p.position.x + p.scale.x)) out.nan = true; };
      tick(60); look(); out.frames.push(snap());
      { const st = { ads: true, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 };
        for (let i = 0; i < 90; i++) { VM.ads = 1; updateViewmodel(1 / 60, st); } out.ads = snap(); out.sd = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].sightDbg; out.sgt = [VM.cur.sightY, VM.cur.adsZ]; { const P = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file], m = VM.cur; if (P.sight && !WEAPONS[id].scope) { VM.holder.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(VM.holder.matrixWorld).invert(), g2h = new THREE.Matrix4().multiplyMatrices(inv, m.group.matrixWorld); const o0 = new THREE.Vector3(m.sightX || 0, m.sightY, 0).applyMatrix4(g2h), w = new THREE.Vector3(m.sightX || 0, m.sightY, -1).applyMatrix4(g2h).sub(o0).normalize(); const off = (ref) => { const d = efcFpSightVertex(ref, inv, new THREE.Vector3()).sub(o0); return d.sub(w.clone().multiplyScalar(d.dot(w))).length(); }; out.sightErr = (EFC_FPPACK.guns[id].sightRear === false ? [off(P.sight.F)] : [off(P.sight.F), off(P.sight.R)]).map((v) => +(v * 1000).toFixed(1)); } else out.sightErr = P.sight === null ? 'none' : 'scope'; } VM.ads = 0; st.ads = false; for (let i = 0; i < 60; i++) updateViewmodel(1 / 60, st); }
      const w = curW(); w.mag = 4; vmKick(WEAPONS[id], false); tick(3); look(); out.frames.push(snap()); tick(20);
      if (WEAPONS[id].pump) { vmStartAction('pump', 0.6); tick(9); out.pump = EFC_FPPACK.st.clip; tick(15); }
      w.mag = 1; w.reserve = 120; ctlStartReload(PL.ent); const d1 = VM.actionDur; tick(Math.round(d1 * 30 * 0.4)); look(); out.frames.push(snap()); tick(Math.round(d1 * 30 * 0.7)); for (let i = 0; i < 300 && (VM.action || PL.ent.arms.reload || w.mag < WEAPONS[id].mag); i++) tick(1); out.magT = w.mag;
      w.mag = 0; ctlStartReload(PL.ent); const d2 = VM.actionDur; tick(Math.round(d2 * 30 * 0.5)); look(); out.frames.push(snap()); tick(Math.round(d2 * 30 * 0.6)); for (let i = 0; i < 300 && (VM.action || PL.ent.arms.reload || w.mag < WEAPONS[id].mag); i++) tick(1); out.magE = w.mag;
      out.fit = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].fit; out.fit = out.fit && { s: +out.fit.s.toFixed(4), p: out.fit.p.toArray().map((v) => +v.toFixed(3)), pack: out.fit.packSize.map((v) => +v.toFixed(2)), ours: out.fit.ourSize.map((v) => +v.toFixed(3)), base: out.fit.base, ax: EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].axdbg, n: out.fit.n, meshes: EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].gunMeshes.map((o) => o.name) };
      if (window.FPPACK_DEBUG) { const P = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file], inv = new THREE.Matrix4().copy(P.root.matrixWorld).invert(); out.dbg = []; P.root.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3(); efcFpPackMeshBox(o, inv, b); out.dbg.push([o.name, o.visible, o.isSkinnedMesh, o.material.name, o.material.transparent, o.material.opacity, b.min.toArray().map((v) => Math.round(v)), b.max.toArray().map((v) => Math.round(v))]); } }); }
      return out;
    }, id);
    if (r.dbg) console.log(JSON.stringify(r.dbg));
    shots.push(...r.frames, r.ads); results[id] = { ...r, frames: r.frames.length };
    assert.equal(r.state, 'ready', id + ' pack loaded');
    assert.ok(r.fit && r.fit.n > 0 && r.fit.s > 0, id + ' pack fitted onto our gun (' + JSON.stringify(r.fit && [r.fit.n, r.fit.s]) + ')');
    assert.deepEqual(r.clips.slice(0, 2), ['idle', WEAPONS_AUTO[id] ? 'idle' : 'fire'], id + ' idle then fire (automatic guns: spring recoil only)');
    if (Array.isArray(r.sightErr)) assert.ok(Math.max(...r.sightErr) < 3, id + ' aimed: pack sights on our sight line, mm off ' + r.sightErr);
    assert.ok(/^(reload|shell)/.test(r.clips[2]) && /^(reloadEmpty|shell)/.test(r.clips[3]), id + ' reloads from the pack: ' + r.clips + ' actions ' + r.acts);
    assert.equal(r.nan, false); if (WEAPONS_PUMP.has(id)) assert.equal(r.pump, 'pump', id + ' pump from the pack'); assert.ok(r.magT > 1 && r.magE > 0, id + ' reload refills ' + JSON.stringify([r.magT, r.magE, r.acts, r.clips]));
  }
  const onTable = await page.evaluate(() => efcRangeWeaponKeys());
  for (const id of GUNS) assert.ok(onTable.includes(id), id + ' lies on the range table');
  if (process.env.FPPACK_SHEET) {
    const png = await page.evaluate(async ([frames, W, H]) => {
      const tw = W / 2, th = H / 2, cols = 5, cv = document.createElement('canvas'); cv.width = tw * cols; cv.height = th * Math.ceil(frames.length / cols);
      const g = cv.getContext('2d');
      for (const [i, url] of frames.entries()) { const im = new Image(); im.src = url; await im.decode(); g.drawImage(im, (i % cols) * tw, Math.floor(i / cols) * th, tw, th); }
      return cv.toDataURL('image/png');
    }, [shots, W, H]);
    fs.writeFileSync(process.env.FPPACK_SHEET, Buffer.from(png.split(',')[1], 'base64'));
  }
  assert.deepEqual(errors.filter((e) => !/WebGL|GPU stall/.test(e)), []);
  console.log('fppack ok', JSON.stringify(results));
} finally { await browser.close(); srv.kill(); }
