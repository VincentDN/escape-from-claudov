// Difficulty bench (owner, 7 Dec 2026: "the AI has gotten too tough"): an unarmoured player stands still in front of an idle regular
// Warden at D m on Claudov, in view, after the insertion grace. Per trial: detection time (the Warden's awareness reaches 1), first shot,
// first hit, downed (time-to-kill: the downed rule is the end of the fight for a solo player). Other Wardens play normally.
// Run against any build: EFC_TEST_URL=file:///path/dist/index.html. Env: DIFF (bot difficulty, default 2 = the game's default),
// DISTS (default 20,40,60), N (trials per distance, default 8), SECS (trial length, default 14), WPN (weapon key every regular Warden
// carries, default the map's random draw; set it to compare builds fairly), LOUD=1 (the player counts as having fired: no quiet phase). Also prints how many AK body hits kill each Warden outfit.
// NODE_PATH=/opt/node22/lib/node_modules node tools/dev/efc/bench-difficulty.mjs
import { openGame, startSolo, simRun } from './harness.mjs';
const LOUD = !!process.env.LOUD, WPN = process.env.WPN || '', DIFF = +(process.env.DIFF ?? 2), DISTS = (process.env.DISTS || '20,40,60').split(',').map(Number), N = +(process.env.N || 8), SECS = +(process.env.SECS || 14);
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid', difficulty: DIFF } });
await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
await startSolo(page);
await page.evaluate((LOUD) => {
  MATCH.timeLeft = 1e5;
  const me = PL.ent;
  if (EFC.inv && EFC.inv.slots) EFC.inv.slots.armor = null; // no plates, no vest
  const P = EFC.wd.posts, eye = new V3(), at = new V3(); let best = -1, bd = -1;
  for (let id = 0; id < NAV.count; id += 3) { // parking spot: far from every post, out of sight
    if (NAV.comp[id] !== NAV.mainComp) continue;
    const d = Math.min(...P.map((p) => hyp(NAV.nx[id] - p.x, NAV.nz[id] - p.z))); if (d <= bd) continue;
    eye.set(NAV.nx[id], NAV.ny[id] + 1.6, NAV.nz[id]);
    if (P.some((p) => hyp(NAV.nx[id] - p.x, NAV.nz[id] - p.z) < 120 && lineClear(eye, at.set(p.x, p.y + 1.6, p.z)))) continue;
    bd = d; best = id;
  }
  window.PARK = [NAV.nx[best], NAV.ny[best], NAV.nz[best]];
  window.HOLD = PARK;
  window.calm = () => {
    for (const b of entities) {
      if (b.isPlayer || b.squad !== 'w') continue;
      b.aw.delete(me); b.target = null; b.visible = false; b.lastSeenT = -99; b.warnT = 0; b.chaseE = null; b.contactT = -99;
      b.tactic = 'roam'; b.path = null; b.goal = null; b.efcExec = null;
    }
  };
  window.LOUD = LOUD;
  window.KEEP = () => {
    me.pos.set(...HOLD); me.vel.set(0, 0, 0); me.efcGrace = { t: -999, x: 1e9, z: 1e9, shot: LOUD ? -1e9 : 1e9, on: false };
    if (!TR) { me.health = 100; me.efcDowned = null; return; }
    const t = MATCH.time - TR.t0, W = TR.W;
    if (TR.aware < 0 && (W.aw.get(me) || 0) >= 1) TR.aware = t;
    if (TR.shot < 0 && W.arms.shots > TR.s0) TR.shot = t;
    if (TR.anyShot < 0 && entities.some((b) => b.squad === 'w' && !b.isPlayer && b.arms && b.arms.shots > (TR.s0all.get(b) || 0))) TR.anyShot = t;
    if (me.health < TR.hp) { TR.hits++; if (TR.hit < 0) TR.hit = t; TR.hp = me.health; }
    if (TR.down < 0 && (me.efcDowned || !me.alive)) { TR.down = t; TR.hitsToDown = TR.hits; }
    if (me.efcDowned || !me.alive) { me.efcDowned = null; me.alive = true; me.health = 100; TR.hp = 100; HOLD = PARK; }
  };
  window.TR = null;
  const ad0 = applyDamage; // who hits the player: the tested Warden, another Warden, the Marksman, a Shield Warden, a Scavenger
  applyDamage = function (v, dmg, a, ...r) {
    if (v === me && TR && a && dmg > 0) { const k = a === TR.W ? 'tested' : a.efcMarksman ? 'marksman' : a.efcShwMade ? 'shield' : a.squad === 's' ? 'scav' : 'other'; TR.by[k] = (TR.by[k] || 0) + 1; }
    return ad0(v, dmg, a, ...r);
  };
  window.pickSpot = (D) => {
    const ws = entities.filter((e) => e.squad === 'w' && e.alive && !e.isPlayer && !e.efcElite && !e.efcShwMade && !e.efcMarksman && !e.target && (!e.efcState || e.efcState === 'idle'));
    for (const w of ws.sort(() => Math.random() - 0.5)) {
      const ids = [];
      for (let id = 0; id < NAV.count; id++) {
        if (NAV.comp[id] !== NAV.mainComp) continue;
        const d = hyp(NAV.nx[id] - w.pos.x, NAV.nz[id] - w.pos.z); if (Math.abs(d - D) > 2.5) continue;
        const fwd = angDiff(w.lookYaw, Math.atan2(-(NAV.nx[id] - w.pos.x), -(NAV.nz[id] - w.pos.z))); if (Math.abs(fwd) > 0.5) continue;
        eye.set(NAV.nx[id], NAV.ny[id] + 1.5, NAV.nz[id]); if (!lineClear(entEye(w, at), eye)) continue;
        ids.push(id);
      }
      if (!ids.length) continue;
      const id = ids[Math.floor(Math.random() * ids.length)];
      window.HOLD = [NAV.nx[id], NAV.ny[id], NAV.nz[id]];
      me.health = 100; me.efcDowned = null;
      window.TR = { W: w, t0: MATCH.time, s0: w.arms.shots, s0all: new Map(entities.filter((b) => b.arms).map((b) => [b, b.arms.shots])),
        aware: -1, shot: -1, anyShot: -1, hit: -1, down: -1, hits: 0, hp: 100, hitsToDown: -1, d: D, by: {} };
      return true;
    }
    return false;
  };
}, LOUD);
const each = 'KEEP();';
if (WPN) await page.evaluate((k) => { const W = WEAPONS[k]; for (const b of entities) if (b.squad === 'w' && !b.isPlayer && !b.efcShwMade && !b.efcMarksman) { b.weapon = W; b.mag = W.mag; b.arms = makeArms([W.id], 60); } }, WPN);
await simRun(page, 10, each);
const out = [];
for (const D of DISTS) {
  for (let k = 0; k < N; k++) {
    await page.evaluate(() => { window.TR = null; HOLD = PARK; calm(); });
    await simRun(page, 25, each); // back to idle
    const ok = await page.evaluate((D) => pickSpot(D), D);
    if (!ok) { out.push({ d: D, none: true }); continue; }
    await simRun(page, SECS, each);
    out.push(await page.evaluate(() => { const r = { ...TR }; delete r.W; delete r.s0all; r.name = TR.W.name; return r; }));
  }
}
const med = (a) => { a = a.filter((x) => x >= 0).sort((x, y) => x - y); return a.length ? +a[Math.floor(a.length / 2)].toFixed(2) : null; };
const summary = DISTS.map((D) => {
  const R = out.filter((r) => r.d === D && !r.none);
  return { d: D, n: R.length, aware: med(R.map((r) => r.aware)), shot: med(R.map((r) => r.shot)), hit: med(R.map((r) => r.hit)),
    down: med(R.map((r) => r.down)), ttk: med(R.filter((r) => r.down >= 0 && r.hit >= 0).map((r) => r.down - r.hit)),
    downed: R.filter((r) => r.down >= 0).length, hitsToDown: med(R.map((r) => r.hitsToDown)),
    by: Object.entries(R.reduce((o, r) => { for (const k in r.by) o[k] = (o[k] || 0) + r.by[k]; return o; }, {})).map(([k, v]) => k + ' ' + v).join(', ') };
});
// player side: AK-47 body hits (20 m, no head, no limbs) to kill each regular Warden, through the real damage chain
const sponge = await page.evaluate(() => {
  const me = PL.ent, ak = WEAPONS.ak47, dmg = ak.dmg[0], res = {};
  for (const b of entities.filter((e) => e.squad === 'w' && !e.isPlayer && e.alive)) {
    const key = (b.efcElite ? 'elite ' : '') + (b.skin || '?'); if (res[key]) continue;
    let n = 0; b.spawnAt = MATCH.time + Math.random(); b.health = 100; b.efcPlate = null;
    while (b.alive && b.health > 0 && n < 40) { b.lastForce = { dir: new V3(0, 0, -1), mag: 1, lift: 0, part: 'body' }; applyDamage(b, dmg, me, ak, false, new V3(0, 0, -1)); n++; }
    res[key] = n;
  }
  return res;
});
console.log('AK-47 body hits to kill a Warden, by outfit:', JSON.stringify(sponge));
console.log(JSON.stringify({ url: process.env.EFC_TEST_URL || 'dist', diff: DIFF, trials: out }, null, 0));
console.table(summary);
if (errors.length) console.log('page errors', errors.slice(0, 5));
await browser.close();
