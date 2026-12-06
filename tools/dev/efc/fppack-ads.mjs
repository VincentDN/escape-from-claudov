// Pack guns against the Riposte originals they replaced, in the real render loop at the owner's screen size (1920x1080 by default,
// FPPACK_W/H): each gun at the hip and aimed (as a right-click, PL.adsWant), with the pack on and off (Settings.efcFpPack), after its
// draw. FPPACK_SHEET=<png> writes one sheet: a row per gun, columns original hip, pack hip, original aimed, pack aimed. Audio stays off.
// Tuning: FPPACK_TUNE='{"ak47":{"hip":[...],"aim":[...]}}' merges into EFC_FPPACK.guns; FPPACK_PACK_ONLY=1 skips the originals.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { REPO } from './harness.mjs';
const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame, startSolo } = await import('./harness.mjs');
const GUNS = (process.env.FPPACK_GUNS || 'm4,ak47,g3,l96,rem870,spas12').split(',');
const W = +(process.env.FPPACK_W || 1920), H = +(process.env.FPPACK_H || 1080);
const { browser, page } = await openGame({ w: W, h: H, keepCsp: true, settings: { quality: 'medium', volume: 0, music: 0 } });
const shots = [];
try {
  await startSolo(page);
  await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; });
  await page.waitForFunction(() => Object.values(EFC_FPPACK.packs).length === 6 && Object.values(EFC_FPPACK.packs).every((p) => p.state !== 'loading'), null, { timeout: 120000 });
  if (process.env.FPPACK_TUNE) await page.evaluate((T) => { for (const id in T) Object.assign(EFC_FPPACK.guns[id], T[id]); }, JSON.parse(process.env.FPPACK_TUNE));
  const MODES = process.env.FPPACK_PACK_ONLY ? [true] : [false, true];
  for (const id of GUNS) {
    for (const pack of MODES) {
      await page.evaluate(([id, pack]) => { Settings.efcFpPack = pack; PL.adsWant = false; PL.ent.arms = makeArms([id]); vmEquip(WEAPONS[id]); }, [id, pack]);
      await page.waitForFunction((pack) => !pack || EFC_FPPACK.st.clip === 'idle', pack, { timeout: 120000 });
      await page.waitForTimeout(pack ? 1500 : 6000);
      const hip = await page.screenshot({ type: 'jpeg', quality: 80 });
      await page.evaluate(() => { PL.adsWant = true; });
      await page.waitForFunction(() => VM.ads > 0.97, null, { timeout: 120000 });
      await page.waitForTimeout(800);
      const ads = await page.screenshot({ type: 'jpeg', quality: 80 });
      shots.push([id, pack, hip, ads]);
      console.log(id, pack ? 'pack' : 'original', await page.evaluate(() => [VM.ads.toFixed(2), EFC_FPPACK.st.clip, Settings.fov].join(' ')));
    }
  }
  if (process.env.FPPACK_SHEET) {
    const urls = []; for (const id of GUNS) { const o = shots.find((s) => s[0] === id && !s[1]), p = shots.find((s) => s[0] === id && s[1]); if (o) urls.push(o[2], p[2], o[3], p[3]); else urls.push(p[2], p[3]); }
    const png = await page.evaluate(async ([urls, W, H, PO]) => {
      const cols = urls.length % 4 === 0 && !PO ? 4 : 2, tw = 640, th = Math.round(640 * H / W), c = document.createElement('canvas'); c.width = cols * tw; c.height = Math.ceil(urls.length / cols) * th; const g = c.getContext('2d');
      g.font = 'bold 22px sans-serif'; const lab = ['original, hip', 'pack, hip', 'original, aimed', 'pack, aimed'];
      for (const [i, u] of urls.entries()) { const im = new Image(); im.src = 'data:image/jpeg;base64,' + u; await im.decode(); const x = (i % cols) * tw, y = Math.floor(i / cols) * th; g.drawImage(im, x, y, tw, th); g.fillStyle = '#000a'; g.fillRect(x, y, 200, 30); g.fillStyle = '#ff0'; g.fillText(PO ? lab[1 + 2 * (i % 2)] : lab[i % cols], x + 6, y + 22); g.strokeStyle = '#0f0'; g.beginPath(); g.moveTo(x + tw / 2 - 10, y + th / 2); g.lineTo(x + tw / 2 + 10, y + th / 2); g.moveTo(x + tw / 2, y + th / 2 - 10); g.lineTo(x + tw / 2, y + th / 2 + 10); g.stroke(); g.strokeStyle = '#000'; g.strokeRect(x, y, tw, th); }
      return c.toDataURL('image/jpeg', 0.85);
    }, [urls.map((b) => b.toString('base64')), W, H, !!process.env.FPPACK_PACK_ONLY]);
    fs.writeFileSync(process.env.FPPACK_SHEET, Buffer.from(png.split(',')[1], 'base64'));
  }
} finally { await browser.close(); srv.kill(); }
