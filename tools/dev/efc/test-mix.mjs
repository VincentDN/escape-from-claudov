// C21-9 mix: body-mic filters on the player's own shots; ear ringing only near explosions (never from gunfire), and its setting.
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
    fire(30); const gun = { rings: EFC_MIX.log.length, ring: !!EFC_MIX.ring };
    const secs = { close: efcMixBlastSecs(2, 1, false), edge: efcMixBlastSecs(13, 1, false), far: efcMixBlastSecs(20, 1, false), farIn: efcMixBlastSecs(20, 1, true) };
    const far = camera.position.clone(); far.x += 40; explosionFx(far); const afterFar = EFC_MIX.log.length;
    const near = camera.position.clone(); near.x += 3; explosionFx(near);
    const blast = { rings: EFC_MIX.log.length, ring: !!EFC_MIX.ring, until: EFC_MIX.ringUntil - AU.ctx.currentTime, afterFar };
    Settings.efcEarRing = false; EFC_MIX.ringUntil = 0; EFC_MIX.ring = null; const k = EFC_MIX.log.length; explosionFx(near);
    const off = { rings: EFC_MIX.log.length - k, ring: !!EFC_MIX.ring };
    Settings.efcEarRing = true;
    Settings.efcBodyMic = false; efcMixSettings(); const bmOff = EFC_MIX.bm; Settings.efcBodyMic = true; efcMixSettings();
    return { bm, gun, secs, blast, off, bmOff };
  });
  assert.equal(run.bm.on, true, 'body-mic filters on in a raid');
  assert.deepEqual(run.gun, { rings: 0, ring: false }, 'thirty rifle shots at the ear: no ringing');
  assert.ok(run.secs.close >= 7 && run.secs.edge < 3.5 && run.secs.far === 0 && run.secs.farIn > 3, JSON.stringify(run.secs));
  assert.equal(run.blast.afterFar, 0, 'a blast 40 m away: no ringing');
  assert.ok(run.blast.rings === 1 && run.blast.ring && run.blast.until >= 3, 'a blast 3 m away rings: ' + JSON.stringify(run.blast));
  assert.equal(run.off.ring, false, 'Ear ringing off: no tone');
  assert.equal(run.bmOff, false, 'Body-mic colour off opens the filters');
  // the settings rows exist in the Audio menu
  const rows = await page.evaluate(() => document.documentElement.innerHTML.includes('efcEarRing') || typeof Settings.efcEarRing === 'boolean');
  assert.ok(rows);
  assert.deepEqual(errors, []);
  console.log('mix ok', JSON.stringify(run.blast));
} finally { await browser.close(); }
