// C38 (BD-27, step S1): measure every gun's iron sights from depth renders and write src/efc/18e-efc-sight-cal-data.js.
// For each gun on the range (main table and new-guns table) on irons: settle aim headless at 1920x1080 with breathing off, render the
// viewmodel's depth (arms hidden), find the rear sight (the nearest part around the screen centre): the hole of a ring aperture, or the
// shoulder line and middle of a notch; then cut the near plane just past the rear sight and find the front post tip on the gun's centre
// line (under a hood if there is one). Both points go back into the gun's frame, and the eye point and a small aim rotation are solved so
// that the rear centre and the post tip both sit on the screen centre. A second pass measures the result.
// Usage: node tools/dev/efc/sight-calibrate.mjs [ids comma-separated|all] [--dry] [--sheet]
//   --dry: measure and report, do not write the table. --sheet: contact sheet of the aimed sight picture, before and after
//   (outbound/wip-images/<UTC>-c38-sight-cal.png). Exit code 1 if a calibrated gun stays more than 1 px off.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO } from './harness.mjs';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), pos = args.filter((a) => !a.startsWith('--'));
const dry = flags.includes('--dry'), sheet = flags.includes('--sheet');
const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame } = await import('./harness.mjs');
const W = 1920, H = 1080;
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false } });
let fail = 0;
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing'
    && Object.keys(EFC_GLBGUNS).every((id) => ['ready', 'failed'].includes(EFC_GLBGUN.state[id])), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.efcLens = false; for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });
  const all = await page.evaluate(() => [...new Set(EFC_RANGE.guns.map((g) => g.wkey).filter((k) => WEAPONS[k]))]);
  const ids = !pos[0] || pos[0] === 'all' ? all : pos[0].split(',');
  await page.evaluate(() => {
    const st = { ads: true, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 };
    window.__cal = {
      settle(n = 150) { for (let i = 0; i < n; i++) { VM.ads = 1; VM.breath = 0; updateViewmodel(1 / 60, st); } },
      rt: new THREE.WebGLRenderTarget(innerWidth, innerHeight),
      dmat: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
      // view distance (m) per pixel of the viewmodel scene, 0 = nothing there; near cuts everything closer
      depth(near) {
        const W = innerWidth, H = innerHeight, cam = vmCamera, n0 = cam.near; if (near) { cam.near = near; cam.updateProjectionMatrix(); }
        setArmVisible(VM.arms.L, false); setArmVisible(VM.arms.R, false); const wv = VM.watch.visible; VM.watch.visible = false; const fv = VM.flash.visible; VM.flash.visible = false;
        const ov = vmScene.overrideMaterial, bg = vmScene.background; vmScene.overrideMaterial = this.dmat; vmScene.background = null;
        const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
        vmScene.updateMatrixWorld(true); cam.updateMatrixWorld(); renderer.info.render.frame++; /* skinned parts update their bones once per frame number */ renderer.setRenderTarget(this.rt); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(vmScene, cam);
        const buf = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(this.rt, 0, 0, W, H, buf);
        renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); vmScene.overrideMaterial = ov; vmScene.background = bg;
        setArmVisible(VM.arms.L, true); setArmVisible(VM.arms.R, true); VM.watch.visible = wv; VM.flash.visible = fv;
        const nr = cam.near, fr = cam.far, out = new Float32Array(W * H), U = [255 / 256 / 16777216, 255 / 256 / 65536, 255 / 256 / 256, 255 / 256];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // rows come bottom-up from GL: flip to screen rows
          const o = ((H - 1 - y) * W + x) * 4, d = (buf[o] * U[0] + buf[o + 1] * U[1] + buf[o + 2] * U[2] + buf[o + 3] * U[3]) / 255;
          out[y * W + x] = d > 0.99999 ? 0 : (nr * fr) / (fr - (fr - nr) * d);
        }
        if (near) { cam.near = n0; cam.updateProjectionMatrix(); }
        return out;
      },
      // pixel (screen, y down) and view distance to a point of the gun's frame
      toGun(px, py, dist) {
        const W = innerWidth, H = innerHeight, t = Math.tan(vmCamera.fov * Math.PI / 360);
        const v = new THREE.Vector3(((px + 0.5) / W * 2 - 1) * t * vmCamera.aspect * dist, (1 - (py + 0.5) / H * 2) * t * dist, -dist);
        vmCamera.updateMatrixWorld(); v.applyMatrix4(vmCamera.matrixWorld);
        VM.cur.group.updateWorldMatrix(true, false); return VM.cur.group.worldToLocal(v);
      },
      toPx(p) { VM.cur.group.updateWorldMatrix(true, false); vmCamera.updateMatrixWorld(); const v = VM.cur.group.localToWorld(p.clone()).project(vmCamera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
      measure() {
        const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2, D = this.depth(0);
        // rear sight: the nearest gun surface around the centre, at or just under the centre row (not the receiver or top cover below it)
        let zR = Infinity;
        for (const R of [60, 120, 300]) { for (let y = cy - R; y < cy + R; y++) for (let x = cx - R; x < cx + R; x++) { const d = D[y * W + x]; if (d && (x - cx) ** 2 + (y - cy) ** 2 < R * R && (y < cy + 35 || R > 60) && d < zR) zR = d; } if (zR < Infinity) break; }
        if (!(zR < Infinity)) return { err: 'nothing near the centre' };
        this.zR = zR;
        const band = 0.04, S = 240, x0 = cx - S, y0 = cy - S, n = 2 * S, sh = new Uint8Array(n * n), seen = new Uint8Array(n * n);
        let zSum = 0, zN = 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = D[(y0 + j) * W + x0 + i]; if (d && d < zR + band) { sh[j * n + i] = 1; zSum += d; zN++; } }
        // ring aperture: non-rear pixels that the window border cannot reach
        const q = []; for (let i = 0; i < n; i++) for (const [a, b] of [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) { const k = b * n + a; if (!sh[k] && !seen[k]) { seen[k] = 1; q.push(k); } }
        while (q.length) { const k = q.pop(), a = k % n, b = (k / n) | 0; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + da, B = b + db; if (A < 0 || B < 0 || A >= n || B >= n) continue; const kk = B * n + A; if (!sh[kk] && !seen[kk]) { seen[kk] = 1; q.push(kk); } } }
        let best = null;
        for (let k = 0; k < n * n; k++) if (!sh[k] && !seen[k]) { // each enclosed hole
          const comp = [k]; seen[k] = 2; let sx = 0, sy = 0, c = 0;
          while (comp.length) { const kk = comp.pop(), a = kk % n, b = (kk / n) | 0; sx += a; sy += b; c++; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + da, B = b + db; if (A < 0 || B < 0 || A >= n || B >= n) continue; const k2 = B * n + A; if (!sh[k2] && !seen[k2]) { seen[k2] = 2; comp.push(k2); } } }
          if (c < 40) continue;
          const hx = x0 + sx / c, hy = y0 + sy / c, dd = Math.hypot(hx - cx, hy - cy);
          if (!best || dd < best.dd) best = { hx, hy, dd, area: c };
        }
        let rear, kind;
        if (best) { rear = [best.hx, best.hy]; kind = 'ring'; }
        else { // notch: the dip in the rear sight's top edge, at the height of the lower shoulder
          const top = new Array(n).fill(Infinity); for (let i = 0; i < n; i++) for (let j = S - 150; j < S + 60; j++) if (sh[j * n + i]) { top[i] = j; break; }
          const cols = top.map((t, i) => (t < Infinity ? i : -1)).filter((i) => i >= 0); if (!cols.length) return { err: 'no rear sight' };
          // the block under the centre: the run of columns with rear pixels around cx
          let a = S, b = S; while (a > 0 && top[a - 1] < Infinity) a--; while (b < n - 1 && top[b + 1] < Infinity) b++;
          if (top[S] === Infinity) { const c0 = cols.reduce((p, i) => (Math.abs(i - S) < Math.abs(p - S) ? i : p), cols[0]); a = b = c0; while (a > 0 && top[a - 1] < Infinity) a--; while (b < n - 1 && top[b + 1] < Infinity) b++; }
          const w = b - a + 1, t3 = Math.max(2, Math.floor(w / 3)), l = Math.min(...top.slice(a, a + t3)), r = Math.min(...top.slice(b - t3 + 1, b + 1)), shoulder = Math.max(l, r);
          const dip = []; for (let i = a + t3; i <= b - t3; i++) if (top[i] > shoulder + 2) dip.push(i);
          if (!dip.length) return { err: 'no aperture and no notch', zR };
          rear = [x0 + (dip[0] + dip[dip.length - 1]) / 2, y0 + shoulder]; kind = 'notch';
        }
        const zRear = zN ? zSum / zN : zR;
        // front post: cut away the rear sight, then the top of the gun on its centre line (below a hood if there is one)
        const F = this.depth(zR + band), rx = Math.round(rear[0]);
        const col = (x) => { const runs = []; let s = -1; for (let y = Math.max(0, Math.round(rear[1]) - 200); y < Math.min(H, Math.round(rear[1]) + 260); y++) { const on = F[y * W + x] > 0; if (on && s < 0) s = y; if (!on && s >= 0) { runs.push([s, y]); s = -1; } } if (s >= 0) runs.push([s, H]); return runs; };
        let tipY = Infinity, xs = [];
        for (let x = rx - 12; x <= rx + 12; x++) {
          const runs = col(x); if (!runs.length) continue;
          let t = runs[0][0]; if (runs.length > 1 && runs[0][1] - runs[0][0] < 28 && runs[1][0] - runs[0][1] > 2) t = runs[1][0]; // a hood over the post
          if (t < tipY - 0.5) { tipY = t; xs = [x]; } else if (Math.abs(t - tipY) <= 1) xs.push(x);
        }
        if (!(tipY < Infinity)) return { err: 'no front post', kind, rear };
        { const runs = []; for (const x of xs.sort((a, b) => a - b)) { const r = runs[runs.length - 1]; if (r && x === r[r.length - 1] + 1) r.push(x); else runs.push([x]); } // the post, not the wings beside it
          xs = runs.reduce((p, r) => (Math.abs((r[0] + r[r.length - 1]) / 2 - rx) < Math.abs((p[0] + p[p.length - 1]) / 2 - rx) ? r : p)); }
        const tipX = (xs[0] + xs[xs.length - 1]) / 2, zs = [];
        for (const x of xs) for (let y = tipY; y < tipY + 4; y++) if (F[y * W + x] > 0) zs.push(F[y * W + x]);
        zs.sort((a, b) => a - b); const zF = zs[zs.length >> 1]; if (!zF) return { err: 'post has no depth', kind, rear };
        const edge = xs.includes(rx - 12) || xs.includes(rx + 12);
        return { kind, rear, post: [tipX, tipY], zR: zRear, zF, edge,
          rearG: this.toGun(rear[0], rear[1], zRear).toArray(), postG: this.toGun(tipX, tipY - 0.5, zF).toArray() };
      },
      solve(rear, post, eye) {
        const R = new THREE.Vector3(...rear), F = new THREE.Vector3(...post), d = F.clone().sub(R).normalize();
        const ry = Math.atan(-d.x / d.z), zz = -Math.sin(ry) * d.x + Math.cos(ry) * d.z, rx = Math.atan(d.y / zz); // Ry then Rx lay d on -z
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'XYZ')), RR = R.clone().applyQuaternion(q);
        return { x: RR.x, y: RR.y, z: RR.z + eye, rx, ry };
      },
      shot() { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/jpeg', 0.9); },
    };
  });
  const rows = [], tiles = [], table = {};
  for (const id of ids) {
    const r = await page.evaluate((id) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      PL.ent.pos.set(0, 0, 14); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; PL.pitch = 0;
      EFC_SIGHTCAL.off = true; efcRangeTake(id); for (let i = 0; i < 40; i++) matchTick(1 / 30, false);
      const def = curW().def, key = def.key;
      if (VM.models[key]) { VM.holder.remove(VM.models[key].group); delete VM.models[key]; } VM.cur = null; vmEquip(def); EFC_SIGHTCAL.off = false;
      const m = VM.cur, optic = !!def.scope || (def.att || []).some((a) => ATT[a]?.slot === 'optic') || !!m.vmFov;
      if (optic || ['rpkc', 'spear', 'spearretro'].includes(id)) return { id, key, skip: 'optic' }; // built-in red dot or holo sight
      const C = window.__cal; m.efcCal0 = { x: m.sightX || 0, y: m.sightY, z: m.adsZ }; C.settle();
      const before = C.measure();
      if (before.err) { const D = C.depth(0), W = innerWidth, H = innerHeight, c = document.createElement('canvas'); c.width = 600; c.height = 600; const g = c.getContext('2d'), im = g.createImageData(600, 600);
        for (let j = 0; j < 600; j++) for (let i = 0; i < 600; i++) { const d = D[(H / 2 - 300 + j) * W + W / 2 - 300 + i], k = (j * 600 + i) * 4; im.data[k] = d ? Math.min(255, d * 400) : 255; im.data[k + 1] = d ? (d < (C.zR || 0) + 0.04 ? 0 : 160) : 255; im.data[k + 2] = d ? 80 : 255; im.data[k + 3] = 255; }
        g.putImageData(im, 0, 0); return { id, key, err: before.err, dbg: c.toDataURL('image/png') }; }
      const eye = before.zR; // keep the current eye distance to the rear sight
      let s = C.solve(before.rearG, before.postG, eye), m1 = before;
      for (let it = 0; it < 2; it++) { // apply, settle, measure again in the new pose and refine
        m.sightX = s.x; m.sightY = s.y; m.adsZ = s.z; m.efcCal = { rx: s.rx, ry: s.ry, rear: new THREE.Vector3(...m1.rearG), post: new THREE.Vector3(...m1.postG) };
        C.settle(); m1 = C.measure(); if (m1.err) return { id, key, err: 'after: ' + m1.err };
        s = C.solve(m1.rearG, m1.postG, eye);
      }
      m.sightX = s.x; m.sightY = s.y; m.adsZ = s.z; m.efcCal = { rx: s.rx, ry: s.ry, rear: new THREE.Vector3(...m1.rearG), post: new THREE.Vector3(...m1.postG) };
      C.settle(); const after = C.measure();
      const cx = innerWidth / 2, cy = innerHeight / 2, off = (p, edge) => [p[0] + 0.5 - cx, p[1] + (edge ? 0 : 0.5) - cy].map((v) => Math.round(v * 10) / 10); // pixel centres; the post tip is a row's top edge
      const rd = (v) => Math.round(v * 1e5) / 1e5;
      return { id, key, kind: before.kind, edge: after.edge, before: { rear: off(before.rear), post: off(before.post, 1) }, after: after.err ? after.err : { rear: off(after.rear), post: off(after.post, 1) },
        cal: { x: rd(s.x), y: rd(s.y), z: rd(s.z), rx: rd(s.rx), ry: rd(s.ry), rear: m1.rearG.map(rd), post: m1.postG.map(rd) }, was: { y: m.efcCal0?.y, z: m.efcCal0?.z } };
    }, id);
    rows.push(r);
    if (r.dbg) { fs.writeFileSync(`/tmp/sightcal-${id}.png`, Buffer.from(r.dbg.split(',')[1], 'base64')); delete r.dbg; }
    if (r.skip || r.err) { console.log(`${id.padEnd(10)} ${r.skip ? 'skip (' + r.skip + ')' : 'ERROR ' + r.err}`); continue; }
    const a = r.after, bad = typeof a === 'string' || Math.hypot(...a.post) > 1 || Math.hypot(...a.rear) > 1.5;
    if (bad) fail++; else table[r.key] = r.cal;
    console.log(`${id.padEnd(10)} ${r.kind.padEnd(5)} post ${JSON.stringify(r.before.post)} -> ${JSON.stringify(a.post)}  rear ${JSON.stringify(r.before.rear)} -> ${JSON.stringify(a.rear)}${r.edge ? '  (post at band edge: check)' : ''}${bad ? '  FAIL' : ''}`);
    if (sheet) {
      const shots = await page.evaluate((key) => {
        const m = VM.cur, C = window.__cal, cal = m.efcCal, s = { x: m.sightX, y: m.sightY, z: m.adsZ };
        const crop = (url) => new Promise((res) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.drawImage(im, innerWidth / 2 - 180, innerHeight / 2 - 180, 360, 360, 0, 0, 360, 360); g.strokeStyle = '#ff2a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(170, 180); g.lineTo(190, 180); g.moveTo(180, 170); g.lineTo(180, 190); g.stroke(); res(c.toDataURL('image/jpeg', 0.9)); }; im.src = url; });
        const hide = scene.children.filter((o) => o.visible && !o.isLight); hide.forEach((o) => { o.visible = false; }); const bg = scene.background; scene.background = new THREE.Color(0xd8dadc);
        m.sightX = m.efcCal0.x; m.sightY = m.efcCal0.y; m.adsZ = m.efcCal0.z; m.efcCal = null; C.settle(); const b = C.shot();
        Object.assign(m, { sightX: s.x, sightY: s.y, adsZ: s.z, efcCal: cal }); C.settle(); const a = C.shot();
        hide.forEach((o) => { o.visible = true; }); scene.background = bg;
        return Promise.all([crop(b), crop(a)]);
      }, r.key);
      tiles.push([r.id, shots]);
    }
  }
  if (!dry) {
    const keys = Object.keys(table).sort(), f = path.join(REPO, 'src/efc/18e-efc-sight-cal-data.js');
    const head = fs.readFileSync(f, 'utf8').split('const EFC_SIGHT_CAL')[0];
    const body = keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(table[k]).replace(/"(\w+)":/g, '$1: ')},`).join('\n');
    fs.writeFileSync(f, `${head}const EFC_SIGHT_CAL = {\n${body}\n};\n`);
    console.log(`wrote ${keys.length} guns to ${path.relative(REPO, f)}`);
  }
  if (sheet && tiles.length) {
    const url = await page.evaluate(async (tiles) => {
      const cols = 4, tw = 360, th = 360, lh = 22, c = document.createElement('canvas'); c.width = cols * (tw * 2 + 12); c.height = Math.ceil(tiles.length / cols) * (th + lh + 8);
      const g = c.getContext('2d'); g.fillStyle = '#202224'; g.fillRect(0, 0, c.width, c.height); g.font = '16px monospace'; g.fillStyle = '#eee';
      const load = (u) => new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = u; });
      for (let i = 0; i < tiles.length; i++) {
        const [id, [b, a]] = tiles[i], x = (i % cols) * (tw * 2 + 12), y = Math.floor(i / cols) * (th + lh + 8);
        g.fillText(`${id}   before | after`, x + 6, y + 16); g.drawImage(await load(b), x, y + lh); g.drawImage(await load(a), x + tw, y + lh);
      }
      return c.toDataURL('image/jpeg', 0.88);
    }, tiles);
    const ts = new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
    const out = path.join(REPO, 'outbound/wip-images', `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}_${ts.slice(9)}-c38-sight-cal.jpg`);
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out);
  }
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
} finally { await browser.close(); srv.kill(); }
process.exit(fail ? 1 : 0);
