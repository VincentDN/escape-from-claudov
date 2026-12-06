// Owner ask, 6 Dec 2026: three real frames for the review: (1) the downed view turned on its own to the executioner at his last
// line, (2) the "OPFOR got you" line after the shot, (3) the lost-contact radio tooltip. node tools/dev/efc/exec-horror-shot.mjs <dir>
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const dir = path.resolve(process.argv[2] || path.join(REPO, 'outbound/wip-images'));
mkdirSync(dir, { recursive: true });
const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const ok = await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
    const away = () => { for (const b of entities) if (b !== bot && !b.isPlayer) b.pos.set(9999, 0, 9999); };
    away();
    let spot = null;
    for (let a = 0; a < 48 && !spot; a++) {
      const yaw = a * Math.PI / 8, r = 7 + 2 * Math.floor(a / 16), x = me.pos.x - Math.sin(yaw) * r, z = me.pos.z - Math.cos(yaw) * r, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) < 0.6 && lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) spot = { x, y, z, yaw };
    }
    if (!spot) return false;
    bot.pos.set(spot.x, spot.y, spot.z); bot.vel.set(0, 0, 0);
    me.health = 100; me.protT = 0; PL.yaw = spot.yaw + Math.PI * 0.8; PL.pitch = 0; // looking away: the view turns on its own
    EFC_EXEC.log = [];
    applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
    for (let i = 0; i < 30 * 12 && me.alive && !EFC_EXEC.log.some((r) => r.k === 'final'); i++) { matchTick(1 / 30, false); away(); }
    for (let i = 0; i < 8; i++) { matchTick(1 / 30, false); away(); }
    $('msg').className = 'msg'; HUD.msgT = 0;
    renderFrame(0); renderFrame(0);
    window.__away = away; window.__bot = bot;
    return true;
  });
  if (!ok) throw new Error('no open spot for the Warden');
  await page.screenshot({ path: path.join(dir, '1-turned-to-executioner.png'), timeout: 300000 });
  await page.evaluate(() => {
    for (let i = 0; i < 30 * 4 && PL.ent.alive; i++) { matchTick(1 / 30, false); window.__away(); }
    for (let i = 0; i < 30 * 2; i++) matchTick(1 / 30, false);
    EFC_EXH.flash.getAnimations().forEach((a) => a.finish());
    EFC_EXH.el.style.transition = 'none'; EFC_EXH.el.classList.add('show');
    renderFrame(0); renderFrame(0);
  });
  await page.screenshot({ path: path.join(dir, '2-opfor-line.png'), timeout: 300000 });
  await page.evaluate(() => {
    EFC_EXH.el.classList.remove('show');
    endMatch(); toMenu('main'); Settings.mode = 'raid'; LOCK.fallback = true; startMatch({});
    for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    efcEmit('radio:lostContact', { post: 4, call: 'Echo', at: MATCH.time, pos: [0, 0, 0] });
    const r = $('efcRadio'); r.style.animation = 'none';
    renderFrame(0); renderFrame(0);
  });
  await page.screenshot({ path: path.join(dir, '3-radio-intercept.png'), timeout: 300000 });
  console.log('exec horror shots', dir, errors.length ? errors : '');
} finally { await browser.close(); }
