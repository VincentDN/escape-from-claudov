// C21-9 HDR window test: levels and duck are pure; a close shot ducks the world bus, a far one does not; release; setting off.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const pure = await page.evaluate(() => ({
    own: Math.round(efcHdrDuck(efcHdrLevel(0, {}))), d30: Math.round(efcHdrDuck(efcHdrLevel(30, {}))),
    d100: Math.round(efcHdrDuck(efcHdrLevel(100, {}))), sup10: Math.round(efcHdrDuck(efcHdrLevel(10, { quiet: true }))),
  }));
  assert.deepEqual(pure, { own: 20, d30: 5, d100: 0, sup10: 0 });
  const run = await page.evaluate(() => {
    initAudio(); efcEmit('raid:begin');
    const shot = (d) => { const p = camera.position.clone(); p.x += d; soundEvents.push({ pos: p, who: null, t: MATCH.time }); efcEmit('tick', 0.016); return EFC_HDR.db; };
    const wired = !!EFC_HDR.node;
    const far = shot(150), near = shot(3);
    EFC_HDR.recent.forEach((r) => { r.t -= 1; }); efcEmit('tick', 0.016); const released = EFC_HDR.db;
    Settings.efcHdr = false; const off = shot(2); Settings.efcHdr = true;
    return { wired, far, near: Math.round(near), released, off };
  });
  assert.deepEqual(run, { wired: true, far: 0, near: 20, released: 0, off: 0 });
  assert.deepEqual(errors, []);
  console.log('HDR window ok', JSON.stringify(run));
} finally { await browser.close(); }
