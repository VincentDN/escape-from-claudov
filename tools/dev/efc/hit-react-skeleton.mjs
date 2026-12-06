// C27: records a Warden's joints (side view, along the shot) through a stagger and a tip-over, as JSON for a stick-figure sheet.
// node tools/dev/efc/hit-react-skeleton.mjs [out.json]. Bodies do not render in the headless harness, so the joints are the check.
import { writeFileSync } from 'node:fs';
import { openGame, startSolo } from './harness.mjs';
const { browser, page } = await openGame({ w: 480, h: 270 });
await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
await startSolo(page);
const r = await page.evaluate(() => {
  for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
  const bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
  for (const b of entities) if (b.squad === 'w' && b !== bot) b.pos.set(9999, 0, 9999);
  bot.tactic = 'roam'; bot.visible = false;
  const yaw = bot.yaw, dir = new V3(Math.cos(yaw), 0, -Math.sin(yaw)); // to his right, across his facing
  const rec = (tag) => { const J = bot.model.J, o = bot.pos; return { tag, t: +MATCH.time.toFixed(2), j: J.map((p) => [+(((p.x - o.x) * dir.x + (p.z - o.z) * dir.z)).toFixed(3), +(p.y - o.y).toFixed(3)]), ox: 0 }; };
  const run = (n, keep, tag) => { const out = []; for (let i = 0; i < n; i++) { for (const b of entities) if (b.squad === 'w' && b !== bot) b.pos.set(9999, 0, 9999); matchTick(1 / 30, false); if (keep.includes(i)) out.push(rec(tag + ' +' + ((i + 1) / 30).toFixed(2) + 's')); } return out; };
  const F = [];
  run(10, [], ''); F.push(rec('before'));
  bot.health = 100; bot.lastForce = { dir: dir.clone(), mag: 3, lift: 0.5, part: 'body' }; applyDamage(bot, 70, PL.ent, 'test', false, dir);
  F.push(...run(30, [3, 8, 14, 24], 'stagger'));
  run(30, [], '');
  bot.health = 100; bot.lastForce = { dir: dir.clone(), mag: 3, lift: 0.5, part: 'legs' }; applyDamage(bot, 60, PL.ent, 'test', false, dir); if (!bot.efcTip) applyDamage(bot, 60, PL.ent, 'test', false, dir);
  F.push(...run(120, [6, 15, 30, 60, 80, 95, 119], 'tip-over'));
  return F;
});
writeFileSync(process.argv[2] || '/tmp/hr-stick.json', JSON.stringify(r));
await browser.close();
