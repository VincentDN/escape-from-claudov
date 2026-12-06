// Developer slow-mo (src/efc/78-efc-slowmo.js): off until the developer menu allows it, Caps Lock eases the world to 40 % speed,
// the overlay follows, new sounds start lower, and a second press brings the world back to full speed.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await startSolo(page);
  await simRun(page, 1);
  const caps = () => page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'CapsLock', bubbles: true })));
  const rate = (s) => page.evaluate((s) => { const t0 = MATCH.time; for (let i = 0; i < s * 30; i++) matchTick(1 / 30, false); return (MATCH.time - t0) / s; }, s);

  await caps();
  assert.ok(Math.abs(await rate(1) - 1) < 1e-6, 'Caps Lock does nothing before the developer menu allows it');
  await page.evaluate(() => { const i = $('efcDevSlowmo'); i.checked = true; i.dispatchEvent(new Event('change')); });
  await caps();
  await simRun(page, 0.5);
  const slow = await rate(1);
  assert.ok(Math.abs(slow - 0.4) < 1e-6, 'world runs at 40 % speed, got ' + slow);
  const view = await page.evaluate(() => {
    initAudio();
    const src = AU.ctx ? AU.ctx.createBufferSource() : null;
    if (src) { src.buffer = AU.ctx.createBuffer(1, 64, AU.ctx.sampleRate); src.connect(AU.ctx.destination); src.start(); }
    const el = $('efcSlowmo');
    return { hidden: el.hidden, opacity: +el.style.opacity, tag: el.querySelector('.t').textContent, rate: src ? src.playbackRate.value : null };
  });
  assert.equal(view.hidden, false); assert.equal(view.opacity, 1); assert.equal(view.tag, 'SLOW-MO 40%');
  if (view.rate !== null) assert.ok(Math.abs(view.rate - 0.8) < 1e-3, 'new sounds start 20 % lower, got ' + view.rate);
  await caps();
  await simRun(page, 0.5);
  assert.ok(Math.abs(await rate(1) - 1) < 1e-6, 'second press restores full speed');
  assert.equal(await page.evaluate(() => $('efcSlowmo').hidden), true);
  // the toggle survives the reload into the shooting range (owner, 6 Dec: it did not work there)
  await page.evaluate(() => { location.hash = '#range'; });
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
  assert.equal(await page.evaluate(() => EFC_SLOWMO.allowed && $('efcDevSlowmo').checked), true, 'toggle kept across the range reload');
  await caps();
  await simRun(page, 0.5);
  const range = await rate(1);
  assert.ok(Math.abs(range - 0.4) < 1e-6, 'range runs at 40 % speed, got ' + range);
  await caps();
  assert.deepEqual(errors, []);
  console.log('slow-mo: gated by the developer menu, 40 % world speed, overlay, lower new sounds, back to full speed, also on the shooting range');
} finally { await browser.close(); }
