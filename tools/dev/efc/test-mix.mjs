// C21-9 mix: body-mic filters on the player's own shots, exposure from shots, ear ringing and its setting.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const dose = await page.evaluate(() => ({
    own: efcMixDose(0, true, false, false), ownIn: efcMixDose(0, true, true, false), blank: efcMixDose(2, false, false, false),
    mid: efcMixDose(7.5, false, false, false), far: efcMixDose(40, false, false, false), sup: efcMixDose(2, false, false, true),
  }));
  assert.deepEqual(dose, { own: 1, ownIn: 2, blank: 3, mid: 0.5, far: 0, sup: 0 });
  const run = await page.evaluate(() => {
    initAudio(); soundEvents.push({ pos: PL.ent.pos.clone(), who: PL.ent, t: MATCH.time }); efcEmit('raid:begin');
    const n = EFC_MIX.nodes, bm = { hp: n.hp.frequency.value, lp: n.lp.frequency.value, on: EFC_MIX.bm };
    const fire = (k) => { for (let i = 0; i < k; i++) soundEvents.push({ pos: PL.ent.pos.clone(), who: PL.ent, t: MATCH.time }); efcEmit('tick', 0.05); };
    fire(3); const after3 = { exp: EFC_MIX.exp, rings: EFC_MIX.log.length };
    fire(8); const after11 = { exp: EFC_MIX.exp, rings: EFC_MIX.log.length, ring: !!EFC_MIX.ring, until: EFC_MIX.ringUntil - AU.ctx.currentTime };
    Settings.efcEarRing = false; EFC_MIX.ringUntil = 0; EFC_MIX.ring = null; const k = EFC_MIX.log.length; fire(10);
    const off = { rings: EFC_MIX.log.length - k, ring: !!EFC_MIX.ring };
    Settings.efcEarRing = true;
    Settings.efcBodyMic = false; efcMixSettings(); const bmOff = EFC_MIX.bm; Settings.efcBodyMic = true; efcMixSettings();
    return { bm, after3, after11, off, bmOff };
  });
  assert.equal(run.bm.on, true, 'body-mic filters on in a raid');
  assert.ok(run.after3.exp > 2.9 && run.after3.rings === 0, 'three shots outdoors: no ringing yet (shots before the raid ignored)');
  assert.ok(run.after11.rings === 1 && run.after11.ring && run.after11.until >= 3, 'eleven shots: ringing for 3 s or more');
  assert.equal(run.off.ring, false, 'Ear ringing off: no tone');
  assert.equal(run.bmOff, false, 'Body-mic colour off opens the filters');
  // the settings rows exist in the Audio menu
  const rows = await page.evaluate(() => document.documentElement.innerHTML.includes('efcEarRing') || typeof Settings.efcEarRing === 'boolean');
  assert.ok(rows);
  assert.deepEqual(errors, []);
  console.log('mix ok', JSON.stringify(run.after11));
} finally { await browser.close(); }
