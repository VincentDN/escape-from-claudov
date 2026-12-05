// C16-12 screenshot: the downed player's view during an execution (low camera, dark edge, bleed bar, the executioner's last line).
// node tools/dev/efc/downed-shot.mjs [out.png]  (default docs/barks/execution.png). Renders two real frames: slow with software GL.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const out = path.resolve(process.argv[2] || path.join(REPO, 'docs/barks/execution.png'));
const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const ok = await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
    for (const b of entities) if (b !== bot && !b.isPlayer) b.pos.set(9999, 0, 9999);
    let spot = null;
    for (let a = 0; a < 48 && !spot; a++) {
      const yaw = a * Math.PI / 8, r = 7 + 2 * Math.floor(a / 16), x = me.pos.x - Math.sin(yaw) * r, z = me.pos.z - Math.cos(yaw) * r, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) < 0.6 && lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) spot = { x, y, z, yaw };
    }
    if (!spot) return false;
    bot.pos.set(spot.x, spot.y, spot.z); bot.vel.set(0, 0, 0);
    me.health = 100; me.protT = 0; PL.yaw = spot.yaw; PL.pitch = 0.12;
    EFC_EXEC.log = [];
    applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
    for (let i = 0; i < 30 * 12 && me.alive && !EFC_EXEC.log.some((r) => r.k === 'final'); i++) {
      matchTick(1 / 30, false);
      for (const b of entities) if (b !== bot && !b.isPlayer) b.pos.set(9999, 0, 9999);
    }
    for (let i = 0; i < 6; i++) matchTick(1 / 30, false);
    const b = bot.pos, d = new V3(b.x - me.pos.x, 0, b.z - me.pos.z); PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = 0.42;
    matchTick(1 / 30, false);
    $('msg').className = 'msg'; HUD.msgT = 0;
    renderFrame(0); renderFrame(0);
    const h = entHead(bot, new V3()).project(camera);
    return EFC_EXEC.log.map((r) => r.k).join(',') + ' head on screen ' + h.x.toFixed(2) + ',' + h.y.toFixed(2) + ' dist ' + d.length().toFixed(1);
  });
  if (!ok) throw new Error('no open spot for the Warden');
  mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, timeout: 300000 });
  console.log('downed shot', out, ok, errors.length ? errors : '');
} finally { await browser.close(); }
