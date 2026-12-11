import assert from 'node:assert/strict';
import { launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 }, acceptDownloads: true });
  page.on('pageerror', error => errors.push(error.message));
  // the reload between passes used to hit the engine's "Leave site?" guard (beforeunload) and stall the run
  page.on('dialog', dialog => { errors.push('dialog ' + dialog.type()); dialog.dismiss(); });
  const base = process.env.EFC_TEST_URL;
  assert.ok(base, 'Serve dist over HTTP and set EFC_TEST_URL');
  await page.goto(base + '#bench');
  await page.getByRole('button', { name: 'Run all qualities' }).waitFor({ timeout: 120000 });
  await page.evaluate(() => {
    localStorage.removeItem('efc-bench-history');
    sessionStorage.setItem('efc_bench_route', JSON.stringify({ levels: ['low', 'medium'], rows: [] }));
    location.reload();
  });
  // first pass: finish it with a user gesture on the page, so Chrome would show a beforeunload prompt if the guard still fired
  await page.waitForFunction(() => typeof EFC_BENCH_CAPTURE !== 'undefined' && EFC_BENCH_CAPTURE.start !== null && PFR.n >= 2, null, { timeout: 180000 });
  await page.mouse.click(320, 180);
  await page.evaluate(() => { EFC_BENCH_CAPTURE.start = performance.now() - 90001; });
  await page.waitForFunction(() => typeof EFC_BENCH_BOOT !== 'undefined' && EFC_BENCH_BOOT?.rows.length === 1 && Settings.quality === 'medium', null, { timeout: 180000 });
  await page.waitForFunction(() => typeof EFC_BENCH_CAPTURE !== 'undefined' && EFC_BENCH_CAPTURE.start !== null && PFR.n >= 2, null, { timeout: 180000 });
  const points = await page.evaluate(() => ({
    start: efcBenchmarkPoint(0), end: efcBenchmarkPoint(1),
    wardens: EFC_BENCH_CAPTURE.wardens.length, scavengers: entities.filter(e => e.alive && e.squad === 's').length, map: MAPL.id,
  }));
  // Claudov's hostile budget is efcWardenNumber = 7; since A3 two of those slots are Scavengers, so the route alerts 5 Wardens
  assert.deepEqual(points, { start: [-51, 26], end: [69, 41], wardens: 5, scavengers: 2, map: 'claudov' });
  await page.evaluate(() => { EFC_BENCH_CAPTURE.start = performance.now() - 90001; });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON report' }).click({ timeout: 90000 });
  const stream = await (await download).createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const { rows } = JSON.parse(Buffer.concat(chunks).toString());
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map(r => r.quality), ['low', 'medium']);
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('efc-bench-history') || '[]'));
  assert.equal(kept.length, 1);
  assert.deepEqual(kept[0].rows.map(r => r.quality), ['low', 'medium']);
  const report = rows[0];
  assert.equal(report.seconds, 90);
  assert.equal(report.quality, 'low');
  assert.ok(report.frameMedianMs > 0 && report.frameP99Ms >= report.frameMedianMs && report.low1Fps > 0);
  assert.deepEqual(Object.keys(report.cpuStageMs), ['player', 'bots', 'props', 'logic', 'prep', 'shadow', 'render']);
  assert.deepEqual(Object.keys(report.cpuStageMs), Object.keys(report.gpuStageMs));
  assert.ok(report.drawCalls > 0 && report.triangles > 0 && report.cpuMs > 0);
  assert.ok(Object.hasOwn(report, 'heapStartBytes') && Object.hasOwn(report, 'heapEndBytes'));
  // hitches and freezes per pass
  assert.ok(report.worstFrameMs > 0 && Number.isInteger(report.hitchesOver100Ms) && Array.isArray(report.freezes) && Array.isArray(report.slowFrames));
  // a finished run ends on the results screen (Vincent 11 Dec: "no results screen or anything")
  assert.ok(await page.getByRole('heading', { name: 'Claudov performance capture' }).isVisible());
  assert.ok(await page.getByRole('cell', { name: 'Freezes' }).isVisible());
  assert.deepEqual(errors, []);
  console.log('benchmark route initialized, completed, and downloaded a report');
} finally {
  await browser.close();
}
