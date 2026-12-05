// C21-10 wound sound: host reactions per hit (vocal, gore, silence on headshots), the per-body gap, and playback with the pack loaded.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  // pure rules
  const rules = await page.evaluate(() => {
    const one = (x) => () => x;
    return {
      head: efcWoundPick(30, 100, true, 'm', one(0.1)),
      headKill: efcWoundPick(130, 100, true, 'm', one(0.1)),
      kill: efcWoundPick(60, 40, false, 'f', one(0.1)),
      hard: efcWoundPick(55, 100, false, 'm', one(0.9)),
      light: efcWoundPick(20, 100, false, 'm', one(0.1)),
      quiet: efcWoundPick(20, 100, false, 'm', one(0.95)),
      marker: efcHitMarkerSound(),
    };
  });
  assert.equal(rules.head.vocal, null, 'headshots carry no vocal');
  assert.equal(rules.headKill.gore, 'c21_c3');
  assert.ok(['c21_b10', 'c21_b9'].includes(rules.kill.vocal) && rules.kill.fall && rules.kill.cut > 0, 'a woman dying: B10 or B9 cut short');
  assert.equal(rules.hard.vocal, 'c21_b2', 'a hard hit screams');
  assert.equal(rules.light.vocal, 'c21_b1');
  assert.equal(rules.quiet.vocal, null, 'three hits in ten stay quiet');
  assert.equal(rules.marker, false, 'no hit-marker sound in raids');
  // through applyDamage on a live bot: one reaction per hit, vocals at most once per 1.2 s per body
  const live = await page.evaluate(() => {
    EFC_WOUND.log = [];
    const bot = entities.find((e) => !e.isPlayer && e.alive);
    bot.protT = 0; bot.health = 100;
    const hit = (dmg, head) => applyDamage(bot, dmg, PL.ent, 'test', head, new V3(0, 0, -1));
    const rnd = Math.random; Math.random = () => 0.1; // a light hit is quiet three times in ten: pin the dice
    hit(55, false);
    const afterHard = EFC_WOUND.log.slice();
    bot.health = 100; hit(10, false); // within the gap: no new vocal
    const withinGap = EFC_WOUND.log.filter((r) => r.v).length;
    MATCH.time += 1.5; bot.health = 100; hit(10, true); // headshot: no vocal whatever the gap
    const headVocal = EFC_WOUND.log.filter((r) => r.v).length;
    Math.random = rnd;
    return { afterHard, withinGap, headVocal, all: EFC_WOUND.log, t: MATCH.time };
  });
  assert.equal(live.afterHard.length, 1, 'one reaction for one hit');
  assert.match(live.afterHard[0].v || '', /^c21_b(1|2|6|7|8|12)$/, 'a surviving hit gets a hit vocal (armour may lower the damage)');
  assert.equal(live.withinGap, 1, 'no second vocal within 1.2 s ' + JSON.stringify(live));
  assert.equal(live.headVocal, 1, 'headshot adds no vocal');
  // with audio running, the pack loads at raid start and a reaction plays
  const played = await page.evaluate(async () => {
    initAudio(); efcEmit('raid:begin');
    await sfxLoad('realism_body');
    const before = AU.ctx.currentTime;
    efcNetRun(EFC.netClient, 'c21w', { x: camera.position.x + 3, y: 1.4, z: camera.position.z, v: 'c21_b1', g: 'c21_c1', c: 0, d: 0.1 });
    return { ready: sfxReady('realism_body'), banks: ['c21_b1', 'c21_b13', 'c21_c6', 'c21_c7'].every(sfxHas), before };
  });
  assert.ok(played.ready && played.banks, 'realism_body loaded with the banks the module uses');
  assert.deepEqual(errors, []);
  console.log('wounds ok', JSON.stringify(live.afterHard[0]));
} finally { await browser.close(); }
