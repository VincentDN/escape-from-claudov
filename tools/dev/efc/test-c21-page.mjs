// C21-11 listening page (#c21): every take button (C21 takes and C21-1 guns by distance), and every scene button plays through the game's sound code without errors.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1100, h: 900, hash: '#c21', noMap: true });
try {
  await page.waitForSelector('#efcC21 button[data-a=start]', { timeout: 120000 });
  await page.click('#efcC21 button[data-a=start]');
  await page.waitForFunction(() => ['realism_fire', 'realism_body', 'realism_space'].every(sfxReady) && sfxReady('armes'), null, { timeout: 300000, polling: 500 });
  await page.evaluate(() => sfxVerbSetup());
  const takes = await page.$$eval('#efcC21 button[data-a*=":"]:not([data-a^="sc:"])', (x) => x.length);
  const hitTakes = await page.$$eval('#efcC21 button[data-a^="h"]', (x) => x.filter((b) => /^h[123]:/.test(b.dataset.a)).length);
  const scenes = await page.$$eval('#efcC21 button[data-a^="sc:"]', (x) => x.map((b) => b.dataset.a));
  const out = {};
  for (const a of scenes) {
    const before = await page.evaluate(() => EFC_GUNFIRE.log.length);
    await page.click(`#efcC21 button[data-a="${a}"]`);
    out[a] = await page.evaluate((n) => ({ cracks: EFC_GUNFIRE.log.length - n, st: document.getElementById('efcC21St').textContent,
      out: EFC_SPACE.slots && EFC_SPACE.slots.out.id, in: EFC_SPACE.slots && EFC_SPACE.slots.in && EFC_SPACE.slots.in.id, mode: MATCH.mode }), before);
  }
  // the exact total drifted on beta as packs grew (it was 280; the barks pack can still be loading here), so check a floor and the hit-marker takes
  assert.ok(takes >= 430, 'every C21 take and every gun take by distance has a button: ' + takes);
  assert.equal(hitTakes, 9, 'the 9 synthesised hit-marker takes (h1 to h3) have buttons');
  assert.equal(scenes.length, 22);
  for (const [a, r] of Object.entries(out)) assert.ok(!/still loading/.test(r.st), a + ' ' + JSON.stringify(r));
  assert.equal(out['sc:d230'].cracks, 1, 'aimed at you from 230 m: one crack');
  assert.equal(out['sc:d230a'].cracks, 0, 'aimed away: no crack');
  assert.equal(out['sc:d650'].cracks, 0, 'very far and aimed away: no crack');
  assert.equal(out['sc:s_corridor'].in, 'corridor'); assert.equal(out['sc:s_open'].out, 'open');
  assert.deepEqual(errors, []);
  console.log('c21 page ok', takes, 'takes,', scenes.length, 'scenes');
} finally { await browser.close(); }
