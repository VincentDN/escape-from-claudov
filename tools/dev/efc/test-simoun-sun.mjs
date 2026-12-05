// BUG-1205-3 test: a Simoun raid stays sunny through the engine's storm window (fog density stays at ATMO_SIMOUN's), and the
// storm cycle comes back after the raid.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const run = await page.evaluate(() => {
    const map = CURMAP.id, total = Settings.minutes * 60;
    MATCH.timeLeft = total - 150; // the middle of the first storm window (125 to 175 s)
    smStorm(0); const raid = { level: smStormLevel(0), fog: +scene.fog.density.toFixed(4) };
    efcEmit('raid:over'); const after = smStormLevel(0);
    efcEmit('raid:begin');
    const A = ATMO_SIMOUN; return { map, raid, after: after > 0.9, base: +(A.fogD * (A.fogH && A.fogH[0] > 0 ? 1.3 : 1)).toFixed(4) };
  });
  assert.equal(run.map, 'simoun');
  assert.deepEqual(run.raid, { level: 0, fog: run.base });
  assert.equal(run.after, true, 'the engine storm cycle comes back after the raid');
  assert.deepEqual(errors, []);
  console.log('simoun sun ok', JSON.stringify(run));
} finally { await browser.close(); }
