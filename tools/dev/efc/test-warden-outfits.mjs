// Warden outfits test: the two new outfits build, and a raid's normal Wardens wear the four-outfit rotation (81-efc-warden-outfits.js).
// NODE_PATH=/opt/node22/lib/node_modules node tools/dev/efc/test-warden-outfits.mjs
import { openGame, startSolo, simRun } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid' } });
const fails = [], ok = (cond, msg, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) fails.push(msg); };
const built = await page.evaluate(() => ['sentry', 'harbour'].map((s) => { const hi = soldierGeometry(s, 'hi'), lo = soldierGeometry(s, 'lo'); return [s, hi.attributes.position.count, lo.attributes.position.count, !!hi.userData.efcBulk, skinId(s) === s]; }));
for (const [s, hi, lo, bulk, id] of built) ok(hi > 5000 && lo > 500 && lo < hi && bulk && id, `${s} builds (hi, lo, heavy build, valid network id)`, { hi, lo });
await startSolo(page);
await simRun(page, 3);
const r = await page.evaluate(() => entities.filter((e) => !e.isPlayer && e.squad === 'w' && !e.efcOff).map((e) => [e.name, e.skin, !!e.efcMarksman, e.model && e.model.lod && e.model.lod.skin]));
console.log(JSON.stringify(r));
const normal = r.filter((x) => !x[2] && x[1] !== 'sniper'), seen = new Set(normal.map((x) => x[1]));
ok(normal.length >= 4 && ['assault', 'sentry', 'smg', 'harbour'].every((s) => seen.has(s)), 'all four outfits in the Warden rotation', [...seen]);
ok(normal.every((x) => ['assault', 'sentry', 'smg', 'harbour'].includes(x[1])), 'normal Wardens only wear rotation outfits');
ok(r.every((x) => x[1] === x[3]), 'models show the outfit they were given');
const sc = await page.evaluate(() => entities.filter((e) => e.squad === 's').map((e) => e.skin));
ok(sc.every((s) => s === 'shotgun'), 'scavengers keep their poncho', sc);
ok(!errors.length, 'no page errors', errors.slice(0, 3));
await browser.close();
process.exit(fails.length ? 1 : 0);
