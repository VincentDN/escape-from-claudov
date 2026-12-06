// Weapon packs in the real render loop (no stepped ticks): page CSP kept, each gun drawn, 2 s of frames logged
// (pack shown, clip, our arms shown) and FPPACK_SHOTS=<dir> page screenshots. Needs assets/fppack/ opened and dist/ built.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { REPO } from './harness.mjs';
const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame, startSolo } = await import('./harness.mjs');
const GUNS = (process.env.FPPACK_GUNS || 'm4,ak47,g3,l96,rem870,spas12').split(','), DIR = process.env.FPPACK_SHOTS;
const { browser, page, errors } = await openGame({ w: 960, h: 540, keepCsp: true, settings: { quality: 'medium', sv: 0, mv: 0 } });
try {
  await startSolo(page);
  await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; });
  for (const id of GUNS) {
    await page.evaluate((id) => { PL.ent.arms = makeArms([id]); vmEquip(WEAPONS[id]); }, id);
    await page.waitForFunction((id) => { const P = EFC_FPPACK.packs[EFC_FPPACK.guns[id].file]; return P && P.state !== 'loading'; }, id, { timeout: 60000 });
    await page.waitForTimeout(1500);
    const log = await page.evaluate(() => new Promise((ok) => {
      const out = []; let n = 0;
      const f = () => { const P = Object.values(EFC_FPPACK.packs).find((p) => p.root && p.root.visible); out.push([EFC_FPPACK.st.on ? 1 : 0, EFC_FPPACK.st.clip, P ? 1 : 0, VM.arms.R.mesh.visible ? 1 : 0, VM.holder.visible ? 1 : 0]); if (++n < 120) requestAnimationFrame(f); else ok(out); };
      requestAnimationFrame(f);
    }));
    const counts = {}; for (const r of log) counts[r.join('|')] = (counts[r.join('|')] || 0) + 1;
    const tex = await page.evaluate((id) => { let n = 0, t = 0; EFC_FPPACK.packs[EFC_FPPACK.guns[id].file].root.traverse((o) => { if (o.isMesh) { n++; if (o.material.map && o.material.map.image) t++; } }); return [t, n]; }, id);
    console.log(id, JSON.stringify(counts), 'textured meshes', tex.join('/'));
    if (DIR) for (let k = 0; k < 3; k++) { fs.mkdirSync(DIR, { recursive: true }); await page.screenshot({ path: path.join(DIR, `${id}-${k}.png`) }); await page.waitForTimeout(120); }
  }
  // moving about, stepped at 60 Hz: walk (the opening mag check), sprint, aim, fire, reload; ticks where the view swaps between
  // the pack and our arms, or shows neither or both
  if (process.env.FPPACK_DYN) for (const id of GUNS) {
    const r = await page.evaluate((id) => {
      window.requestAnimationFrame = () => 0;
      PL.ent.arms = makeArms([id]); vmEquip(WEAPONS[id]);
      const fl = [], tick = (n, set) => { for (let i = 0; i < n; i++) { if (set) set(i); matchTick(1 / 60, false);
        const P = Object.values(EFC_FPPACK.packs).find((p) => p.root && p.root.visible && p.root.parent);
        fl.push([P && VM.holder.visible ? 1 : 0, VM.arms.R.mesh.visible && VM.holder.visible ? 1 : 0, VM.action || '-', EFC_FPPACK.st.clip || '-']); } };
      tick(60);
      KEYS.KeyW = true; tick(300); KEYS.ShiftLeft = true; tick(90); KEYS.ShiftLeft = false; KEYS.KeyW = false; tick(30);
      PL.adsWant = true; tick(60); PL.held = true; tick(40); PL.held = false; PL.adsWant = false; tick(40);
      const w = curW(); w.mag = Math.min(1, w.mag); ctlStartReload(PL.ent); tick(400);
      let swaps = 0, none = 0, both = 0; const acts = {};
      for (let i = 0; i < fl.length; i++) { const [p, o, a, c] = fl[i]; if (i && p !== fl[i - 1][0]) swaps++; if (!p && !o) none++; if (p && o) both++; const k = a + '/' + c + '/' + p + o; acts[k] = (acts[k] || 0) + 1; }
      return { n: fl.length, swaps, none, both, acts };
    }, id);
    console.log('dyn', id, JSON.stringify(r));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 5)));
} finally { await browser.close(); srv.kill(); }
