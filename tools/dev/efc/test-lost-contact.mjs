// Owner ask, 6 Dec 2026 (40b-efc-lost-contact.js, 50-efc-ui-radio.js): a guard post wiped while no Warden is alerted gets a radio
// call ("We lost contact with squad <callsign>! Investigate.") in radio green, and only EFC.cfg.lostLead s later (telegraphing) one or
// two Wardens of the nearest post with idle members walk out to it. No call while another Warden is still in a fight.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.mode = 'raid'; });
  await startSolo(page);
  await simRun(page, 0.5);
  const r = await page.evaluate(() => {
    EFC_DEV.aggro = true; // the Wardens ignore the player: nobody is alerted by the kills themselves
    EFC_LOST.log = []; EFC_RADIO_UI.log = [];
    const posts = efcCall('warden:posts'), p = posts.find((q) => q.members.length >= 1 && q.members.every((b) => b.alive));
    const others = posts.filter((q) => q !== p && q.members.some((b) => b.alive));
    const step = () => { matchTick(1 / 30, false); };
    // a Warden of another post still fighting: no call
    const busy = others[0].members.find((b) => b.alive); busy.tactic = 'fight';
    for (const b of p.members) applyDamage(b, 500, PL.ent, 'test', true, new V3(0, 0, -1));
    for (let i = 0; i < 8 * 30; i++) { busy.tactic = 'fight'; step(); }
    const early = EFC_LOST.log.length;
    // everyone calm: the call, then the investigation
    for (const b of entities) if (b.squad === 'w') { b.tactic = 'roam'; b.warnT = 0; b.lastSeenT = -99; b.visible = false; }
    let callT = null, sentT = null;
    for (let i = 0; i < 12 * 30; i++) {
      step();
      if (callT === null && EFC_LOST.log.some((x) => x.k === 'call')) callT = MATCH.time;
      if (sentT === null && EFC_LOST.log.some((x) => x.k === 'send')) sentT = MATCH.time;
    }
    const send = EFC_LOST.log.find((x) => x.k === 'send');
    const walkers = entities.filter((b) => b.efcPatrol && b.efcPatrol.to === p.i).map((b) => b.name);
    return { early, log: EFC_LOST.log, callT, sentT, walkers, ui: $('efcRadio') && $('efcRadio').textContent, color: $('efcRadio') && getComputedStyle($('efcRadio')).color,
      radio: EFC_RADIO_UI.log, call: efcCall('lost:call', p.i), send };
  });
  assert.equal(r.early, 0, 'no call while a Warden is still fighting');
  assert.deepEqual(r.log.filter((x) => x.k === 'call').length, 1, 'one call per wipe ' + JSON.stringify(r.log));
  assert.ok(r.sentT - r.callT >= 0.6, 'the call telegraphs the investigation by at least 0.6 s');
  assert.ok(r.walkers.length >= 1 && r.walkers.length <= 2, 'one or two Wardens walk to the wiped post ' + JSON.stringify(r));
  assert.ok(r.ui.includes(`We lost contact with squad ${r.call}! Investigate.`), r.ui);
  assert.equal(r.color, 'rgb(157, 255, 138)', 'radio green, not the white bark captions');
  assert.equal(r.radio.length, 1);
  // x4 batch: the distant intercept plays the squad's own callsign take, then order and ack; without them, the old fallback banks
  const plan = await page.evaluate(() => {
    const fake = (n) => [{ d: 1, o: 0, n }], keep = new Map(SFX.bank);
    for (const b of ['radio_call_echo', 'radio_call_alpha', 'radio_order', 'radio_ack', 'bark_x_lost', 'bark_w_search']) SFX.bank.set(b, fake(b));
    const far = efcRadioPlan({ call: 'Echo', post: 4 }), numbered = efcRadioPlan({ call: 'Alpha 2', post: 14 });
    SFX.bank.delete('radio_order');
    const back = efcRadioPlan({ call: 'Echo', post: 4 });
    SFX.bank.clear(); for (const [k, v] of keep) SFX.bank.set(k, v);
    return { far, numbered, back, gains: EFC_RADIO_GAIN };
  });
  assert.equal(plan.far.far, true);
  assert.deepEqual(plan.far.steps.map((s) => s[0]), ['radio_call_echo', 'radio_order', 'radio_ack']);
  assert.ok(plan.far.steps[0][2] >= 1, 'a dead pause of static after the call ' + JSON.stringify(plan.far));
  assert.equal(plan.numbered.steps[0][0], 'radio_call_alpha', 'Alpha 2 uses the Alpha take');
  assert.deepEqual([plan.back.far, plan.back.steps.map((s) => s[0])], [false, ['bark_x_lost', 'bark_w_search']]);
  assert.ok(plan.gains.far < 0.9 && plan.gains.fallback < 0.9, 'quieter than the 0.9 the first intercept used');
  assert.deepEqual(errors, []);
  console.log('lost contact ok', JSON.stringify({ call: r.call, after: +(r.sentT - r.callT).toFixed(2), walkers: r.walkers }));
} finally { await browser.close(); }
