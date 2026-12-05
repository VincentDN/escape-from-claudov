// BUG-1205-1 test: an item preview card shown beside a raid panel row hides when the panel closes, even with no mouseout.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const run = await page.evaluate(() => {
    const row = document.createElement('div'); row.className = 'efc-it'; row.dataset.efcId = 'ak47';
    $('efcInv').classList.remove('hidden'); $('efcInv').appendChild(row);
    efcPvShow(row);
    const shown = EFC_PV.el.classList.contains('show');
    efcEmit('ui:panel', false, 'inv', null);
    row.remove(); $('efcInv').classList.add('hidden');
    return { shown, after: EFC_PV.el.classList.contains('show'), row: EFC_PV.row };
  });
  assert.deepEqual(run, { shown: true, after: false, row: null });
  assert.deepEqual(errors, []);
  console.log('preview close ok', JSON.stringify(run));
} finally { await browser.close(); }
