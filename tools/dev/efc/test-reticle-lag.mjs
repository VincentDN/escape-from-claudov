// C25-3d test: the reflex dot trails its housing while aiming (pure step, capped gap, settles back), only for red dot and
// holographic sights, in raids, with the setting on.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const pure = await page.evaluate(() => {
    const S = { rate: 16, max: 0.0035, sx: null, sy: null };
    const first = efcReticleLagStep(S, 0, 0, 1 / 60), jump = efcReticleLagStep(S, 0.02, 0, 1 / 60);
    let last = jump; for (let i = 0; i < 120; i++) last = efcReticleLagStep(S, 0.02, 0, 1 / 60);
    return { first, jump: [+jump[0].toFixed(4), jump[1]], settled: Math.abs(last[0]) < 1e-6 };
  });
  assert.deepEqual(pure, { first: [0, 0], jump: [-0.0035, 0], settled: true });
  await startSolo(page);
  const run = await page.evaluate(() => {
    const dt = 1 / 60, def = weaponDef('ak47', ['red']);
    vmEquip(def); VM.ads = 1;
    const dot = VM.cur.dot; if (!dot) return { dot: false };
    efcReticleLag(dt); const rest = dot.userData.efcRest.clone();
    VM.holder.position.x += 0.01; efcReticleLag(dt);
    const lagged = dot.position.distanceTo(rest) * 1000;
    for (let i = 0; i < 120; i++) efcReticleLag(dt);
    const settled = dot.position.distanceTo(rest) * 1000;
    VM.holder.position.x -= 0.01; Settings.efcReticleLag = false; efcReticleLag(dt);
    const off = dot.position.distanceTo(rest); Settings.efcReticleLag = true;
    vmEquip(WEAPONS.l96); VM.ads = 1; efcReticleLag(dt); const scope = EFC_RETICLE_LAG.dot === null;
    return { dot: true, lagged: lagged > 0.2 && lagged < 5, settled: settled < 0.01, off, scope };
  });
  assert.deepEqual(run, { dot: true, lagged: true, settled: true, off: 0, scope: true });
  assert.deepEqual(errors, []);
  console.log('reticle lag ok', JSON.stringify(run));
} finally { await browser.close(); }
