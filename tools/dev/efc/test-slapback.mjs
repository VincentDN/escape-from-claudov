// C21-8 slapback test: taps from measured walls (pure), engine echoes gated in raid outdoors, restored after the raid or with Room acoustics off.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const pure = await page.evaluate(() => efcSlapTaps([10, 60, 3.43, 1, 60, 20, 60, 30]).map((t) => [t.i, +t.delay.toFixed(3), +t.gain.toFixed(2)]));
  assert.deepEqual(pure, [[2, 0.02, 0.45], [0, 0.058, 0.3], [5, 0.117, 0.15]]);
  const run = await page.evaluate(() => {
    initAudio();
    const out = { swapped: false };
    efcSlapApply({ roof: null, walls: [10, 60, 3.43, 1, 60, 20, 60, 30] });
    out.swapped = AU.echo === EFC_SLAP.input && EFC_SLAP.orig !== AU.echo;
    out.raid = { on: EFC_SLAP.on, taps: EFC_SLAP.walls.length };
    efcSlapApply({ roof: 2.5, walls: [3, 3, 3, 3, 3, 3, 3, 3] }); out.indoor = { on: EFC_SLAP.on, taps: EFC_SLAP.walls.length };
    Settings.efcSpaces = false; efcSlapApply({ roof: null, walls: [10, 60, 60, 60, 60, 60, 60, 60] }); out.off = { on: EFC_SLAP.on, taps: EFC_SLAP.walls.length }; Settings.efcSpaces = true;
    // a shot still reaches the echo input through the engine's own code
    sfxGun(PL.weapon ? PL.weapon.def.snd || 'ak' : 'ak', null, PL.ent);
    efcEmit('tick', 0.3); out.ticked = EFC_SLAP.log.length > 0;
    return out;
  });
  assert.deepEqual(run, { swapped: true, raid: { on: true, taps: 3 }, indoor: { on: true, taps: 0 }, off: { on: false, taps: 0 }, ticked: true });
  assert.deepEqual(errors, []);
  console.log('slapback ok', JSON.stringify(run));
} finally { await browser.close(); }
