// Real frames of the slow magazine check (hold R) and of a close-up reload, for a visual check. Run after python3 build.py:
//   node tools/dev/efc/magcheck-sheet.mjs <folder>   (writes NN-<label>.png)
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo } from './harness.mjs';

const dir = process.argv[2] || 'magcheck-frames';
fs.mkdirSync(dir, { recursive: true });
const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await startSolo(page);
  await page.evaluate(() => { for (const ent of entities) if (ent !== PL.ent) ent.alive = false; PL.ent.health = 100; });
  const key = (down, code) => page.evaluate(([down, code]) => document.activeElement.dispatchEvent(
    new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })), [down, code]);
  const waitFor = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 120000, polling: 50 });
  let n = 0;
  const shot = async (label) => { await page.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${label}.png`) }); };
  await shot('rest');
  await key(true, 'KeyR');
  for (const t of [0.9, 1.6, 2.3]) { await waitFor((t) => (VM.rlS || 0) >= t, t); await shot(`check-${t}s`); }
  await waitFor(() => VM.actionT > EFC_MAG_SLOW.view + 1.0); await shot('held');
  await key(false, 'KeyR');
  await waitFor(() => (VM.rlS || 0) >= 2.85); await shot('seating');
  await waitFor(() => (VM.rlS || 0) >= 3.04); await shot('slap');
  await waitFor(() => VM.action !== 'raidCheck');
  await page.evaluate(() => { curW().mag = 3; });
  await key(true, 'KeyR'); await key(false, 'KeyR');
  await waitFor(() => VM.action === 'reload' && VM.actionT > VM.actionDur * 0.4); await shot('reload-close');
  if (errors.length) console.log('page errors:', errors.slice(0, 5));
  console.log('wrote', n, 'frames to', dir);
} finally { await browser.close(); }
