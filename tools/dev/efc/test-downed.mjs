// C16-9 and C16-11: downed state and execution, offline (solo raid). Lethal body hit downs, headshot kills, no shots while downed,
// crawl speed, further damage kills, bleed-out at 30 s, then the execution: barks in order, at least 4 s from the first bark to the
// shot, the shot kills and counts for the hostile, and each abort condition (damage, a standing human near, revive).
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, init: 'window.EFC_SIMOUN_DERIVED = true;' }); // the engine's Simoun layout, spawn in the open (82-efc-simoun-raid.js)
const restart = () => page.evaluate(() => {
  if (MATCH.state !== 'menu') { endMatch(); toMenu('main'); }
  Settings.mode = 'raid'; LOCK.fallback = true; startMatch({});
});
// Keep the hostiles out of it (graceful ignore) unless a scenario places one
const calm = `for (const b of entities) if (!b.isPlayer && b.alive && !b.efcExec && !b.efcTest) { b.pos.set(9999, 0, 9999); b.target = null; }`;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await simRun(page, 0.5);

  // 1. headshot kills at once; a lethal body hit downs
  const first = await page.evaluate(() => {
    EFC_DN.log = []; const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive);
    me.health = 100; me.protT = 0;
    applyDamage(me, 150, bot, 'test', true, new V3(0, 0, -1));
    return { alive: me.alive, downed: !!me.efcDowned };
  });
  assert.deepEqual(first, { alive: false, downed: false }, 'headshot kills');
  await restart(); await simRun(page, 0.5, calm);
  const down = await page.evaluate(() => {
    EFC_DN.log = []; const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive);
    me.health = 99; me.protT = 0;
    applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
    return { alive: me.alive, health: me.health, downed: !!me.efcDowned, by: me.efcDowned && me.efcDowned.by, bot: bot.name, ui: efcCall('downed:state') };
  });
  assert.equal(down.alive, true); assert.equal(down.health, 1); assert.equal(down.downed, true); assert.equal(down.by, down.bot);
  assert.ok(down.ui.downed && down.ui.left > 29.9, 'bleed-out timer starts at 30 s');

  // 2. no shots while downed, crawl at a fifth of walking speed, extraction refused
  const crawl = await page.evaluate((calm) => {
    const me = PL.ent, shots = me.arms.shots, mag = curW().mag, x0 = me.pos.x, z0 = me.pos.z, step = new Function(calm);
    KEYS.KeyW = true; let t = 0;
    for (let i = 0; i < 45; i++) { PL.held = true; PL.queued = true; matchTick(1 / 30, false); step(); if (i >= 15) t += 1 / 30; if (i === 14) { me.efcX = me.pos.x; me.efcZ = me.pos.z; } }
    KEYS.KeyW = false; PL.held = false;
    const v = hyp(me.pos.x - me.efcX, me.pos.z - me.efcZ) / t;
    return { shots: me.arms.shots - shots, mag: curW().mag - mag, v, walk: MOVE_SPEED * curW().def.move, eye: entEye(me, new V3()).y - me.pos.y, cam: camera.position.y - me.pos.y };
  }, calm);
  assert.equal(crawl.shots, 0, 'no shot fires while downed'); assert.equal(crawl.mag, 0);
  assert.ok(crawl.v > 0.12 * crawl.walk && crawl.v < 0.25 * crawl.walk, 'crawl about a fifth of walking speed ' + JSON.stringify(crawl));
  assert.ok(crawl.eye < 0.5, 'eye on the ground');

  // 3. bleed-out at 30 s through the normal death path
  const bled = await page.evaluate((calm) => {
    const me = PL.ent, since = me.efcDowned.since, step = new Function(calm); let diedAt = null;
    efcOn('died', (v) => { if (v === PL.ent && diedAt === null) diedAt = MATCH.time; });
    for (let i = 0; i < 31 * 30 && MATCH.state === 'playing' && me.alive; i++) { matchTick(1 / 30, false); step(); }
    return { alive: me.alive, after: diedAt - since, log: EFC_DN.log.map((r) => r.k), killer: PL.efcKiller };
  }, calm);
  assert.equal(bled.alive, false); assert.ok(Math.abs(bled.after - 30) < 0.1, 'bleeds out at 30 s: ' + bled.after);
  assert.deepEqual(bled.log, ['down', 'bled']); assert.equal(bled.killer, down.bot, 'the bleed-out counts for the one who downed');

  // 4. further damage while downed kills
  await restart(); await simRun(page, 0.5, calm);
  const again = await page.evaluate(() => {
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive); me.health = 99; me.protT = 0; // (not full health: the one-shot rule)
    applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1)); const d = !!me.efcDowned;
    applyDamage(me, 1, bot, 'test', false, new V3(0, 0, -1));
    return { d, alive: me.alive };
  });
  assert.deepEqual(again, { d: true, alive: false }, 'any hit on a downed player kills');

  // 5. execution: a Warden 10 m away in plain view walks up, taunts, draws, says the last line and fires
  await restart(); await simRun(page, 0.5, calm);
  const placed = await page.evaluate(() => {
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
    me.health = 99; me.protT = 0; me.yaw = 0;
    for (let a = 0; a < 16; a++) {
      const yaw = a * Math.PI / 8, x = me.pos.x - Math.sin(yaw) * 10, z = me.pos.z - Math.cos(yaw) * 10, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) > 0.6) continue;
      bot.pos.set(x, y, z); bot.efcTest = true; bot.vel.set(0, 0, 0);
      if (lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) { bot.efcSpot = a; break; }
    }
    if (bot.efcSpot === undefined) return null;
    window.efcBarkSeen = []; efcOn('bark', (b) => window.efcBarkSeen.push({ kind: b.kind, line: b.line, at: b.at }));
    EFC_EXEC.log = []; EFC_EXH.log = []; PL.yaw = bot.efcSpot * Math.PI / 8 + Math.PI; // looking away from him
    applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
    return { bot: bot.name, gun: bot.weapon.key, downed: !!me.efcDowned };
  });
  assert.ok(placed, 'found an open spot for the Warden'); assert.ok(placed.downed);
  const exec = await page.evaluate((calm) => {
    const step = new Function(calm), me = PL.ent; let pistol = false, aimErr = null;
    for (let i = 0; i < 20 * 30 && me.alive && MATCH.state === 'playing'; i++) {
      matchTick(1 / 30, false); step();
      const b = entities.find((e) => e.efcTest); if (b.weapon.key === 'm9') pistol = true;
      if (b.efcExec && b.efcExec.phase === 'final') { const h = entHead(b, new V3()).sub(entEye(me, new V3())); aimErr = Math.abs(angDiff(PL.yaw, Math.atan2(-h.x, -h.z))); }
    }
    const exh = { log: EFC_EXH.log.map((r) => r.k), msg: EFC_EXH.el && EFC_EXH.el.textContent, hold: EFC_RAID.overAt - MATCH.time, aimErr };
    for (let i = 0; i < 10 && MATCH.state === 'playing'; i++) { matchTick(1 / 30, false); step(); } // the job closes on the next step
    const b = entities.find((e) => e.efcTest);
    return { alive: me.alive, killer: PL.efcKiller, log: EFC_EXEC.log, barks: window.efcBarkSeen.filter((x) => /^execute_/.test(x.kind)), pistol, gunAfter: b.weapon.key, exh };
  }, calm);
  // owner, 6 Dec 2026: the view turned to him, the build-up, the shot, the line, the summary held for it (45e-efc-exec-horror.js)
  assert.deepEqual(exec.exh.log, ['start', 'final', 'shot'], 'horror sequence ' + JSON.stringify(exec.exh));
  assert.ok(exec.exh.aimErr !== null && exec.exh.aimErr < 0.2, 'the view faces the executioner ' + exec.exh.aimErr);
  assert.equal(exec.exh.msg, 'OPFOR got you... better luck next time, human');
  assert.ok(exec.exh.hold > 5.5, 'the raid summary waits for the moment ' + exec.exh.hold);
  const kinds = exec.log.map((r) => r.k);
  assert.equal(exec.alive, false, 'the shot kills ' + JSON.stringify(exec.log));
  assert.equal(exec.killer, placed.bot, 'the kill counts for the executioner');
  assert.deepEqual(kinds.filter((k) => k !== 'done'), ['taunt', 'walk', 'draw', 'final', 'shot']);
  assert.deepEqual(exec.barks.map((b) => b.kind), ['execute_taunt', 'execute_final']);
  assert.ok(exec.log.find((r) => r.k === 'shot').since >= 4, 'at least 4 s from the first bark to the shot');
  assert.ok(exec.barks[1].at <= exec.log.find((r) => r.k === 'shot').t - 1.5 + 1e-6, 'last line 1.5 s before the shot');
  assert.ok(exec.log.find((r) => r.k === 'walk').t - exec.barks[0].at >= 0.6 - 1e-6, 'taunt 0.6 s before the walk');
  assert.ok(exec.pistol, 'the pistol came out'); assert.equal(exec.gunAfter, placed.gun, 'the long gun goes back afterwards');

  // 6. aborts: hurting the executioner, a standing human near, a revive
  const aborts = [];
  for (const how of ['hurt', 'guard', 'revived']) {
    await restart(); await simRun(page, 0.5, calm);
    const r = await page.evaluate(([how, calm]) => {
      const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w'), step = new Function(calm);
      me.health = 99; me.protT = 0;
      for (let a = 0; a < 16; a++) {
        const yaw = a * Math.PI / 8, x = me.pos.x - Math.sin(yaw) * 8, z = me.pos.z - Math.cos(yaw) * 8, y = groundHeight(x, z, me.pos.y + 2);
        if (Math.abs(y - me.pos.y) > 0.6 || !lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) continue;
        bot.pos.set(x, y, z); break;
      }
      bot.efcTest = true; bot.vel.set(0, 0, 0);
      EFC_EXEC.log = [];
      applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
      for (let i = 0; i < 3; i++) { EFC_EXEC.next = 0; matchTick(1 / 30, false); step(); } // the model takes its place, then the choice
      const job = EFC_EXEC.jobs.get(me); if (!job) return { started: false, see: efcExecSees(bot, me) };
      for (let i = 0; i < 15; i++) { matchTick(1 / 30, false); step(); }
      if (how === 'hurt') applyDamage(bot, 5, me, 'test', false, new V3(0, 0, 1));
      if (how === 'revived') efcNetRun(EFC.netClient, 'dnS', { id: efcMyId(), on: 0, rv: 'test' });
      let fake = null;
      if (how === 'guard') { fake = { isRemote: true, alive: true, pos: me.pos.clone().add(new V3(5, 0, 0)), squad: me.squad }; entities.push(fake); }
      efcExecTick();
      if (fake) entities.splice(entities.indexOf(fake), 1);
      return { started: true, end: EFC_EXEC.log[EFC_EXEC.log.length - 1], left: EFC_EXEC.jobs.size, gun: bot.weapon.key, alive: me.alive, health: me.health };
    }, [how, calm]);
    aborts.push(r);
    assert.ok(r.started, how + ': executioner chosen ' + JSON.stringify(r));
    assert.equal(r.end.k, 'abort', how); assert.equal(r.end.why, how); assert.equal(r.left, 0); assert.ok(r.alive);
    if (how === 'revived') assert.equal(r.health, 25, 'revived to 25 health');
  }
  assert.deepEqual(errors, []);
  console.log('downed ok', JSON.stringify({ crawl, bled: bled.after, shot: exec.log.find((r) => r.k === 'shot').since, lines: exec.barks.map((b) => b.line) }));
} finally { await browser.close(); }
