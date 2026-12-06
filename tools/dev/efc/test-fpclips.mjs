// Baked AK-47 clips on our arms (src/efc/79-efc-fpclips.js): the real game loop plays the empty and the tactical reload from the
// clip, the magazine leaves and comes back, the ammo still refills, nothing breaks; with the setting off the engine reload runs.
// FPCLIP_SHEET=<png> also writes a contact sheet of the empty reload in the real loop.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame, startSolo } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium', efcFpPack: false } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    GPUX.halt = true;
    PL.ent.arms = makeArms(['ak47']); vmEquip(WEAPONS.ak47);
    for (let i = 0; i < 60; i++) matchTick(1 / 30, false);
  });
  const run = (empty, shots) => page.evaluate(async ([empty, shots]) => {
    const w = curW(), m = VM.cur; w.mag = empty ? 0 : 12; w.reserve = 120;
    for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    const home = m.magHome.clone(), L0 = VM.arms.L.hand.position.clone();
    let handled = 0, magAway = 0, handAway = 0, nan = false, frames = [];
    const orig = efcFpClipHands;
    window.efcFpClipHands = (...a) => { const r = orig(...a); if (r) handled++; return r; };
    ctlStartReload(PL.ent);
    const dur = VM.actionDur;
    for (let i = 0; i < Math.ceil(dur * 30) + 20; i++) {
      matchTick(1 / 30, false);
      magAway = Math.max(magAway, m.mag.position.distanceTo(home));
      handAway = Math.max(handAway, VM.arms.L.hand.position.distanceTo(L0));
      if (!Number.isFinite(VM.holder.position.x + VM.arms.L.hand.position.x + VM.arms.R.hand.quaternion.w + m.mag.position.y)) nan = true;
      if (shots && i % Math.round(dur * 30 / 7) === 0 && frames.length < 8) { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); frames.push(renderer.domElement.toDataURL('image/png')); }
    }
    window.efcFpClipHands = orig;
    return { handled, magAway: +magAway.toFixed(3), handAway: +handAway.toFixed(3), nan, mag: w.mag, action: VM.action, dur, frames };
  }, [empty, shots]);
  const sheet = process.env.FPCLIP_SHEET;
  const e = await run(true, !!sheet), t = await run(false, false);
  assert.ok(e.handled > 50, `empty reload played from the clip (${e.handled} frames)`);
  assert.ok(e.magAway > 0.1, `magazine left the well (${e.magAway} m)`); assert.ok(e.handAway > 0.1, `support hand went to the magazine (${e.handAway} m)`);
  assert.equal(e.nan, false); assert.equal(e.mag, 30, 'the reload still refills the magazine'); assert.equal(e.action, null);
  assert.ok(t.handled > 40 && t.mag === 30 && !t.nan, 'tactical reload from the clip');
  await page.evaluate(() => { Settings.efcAkClips = false; });
  const off = await run(true, false);
  assert.equal(off.handled, 0, 'setting off: engine reload'); assert.equal(off.mag, 30);
  await page.evaluate(() => { Settings.efcAkClips = true; });
  if (sheet) {
    const png = await page.evaluate(async ([frames, W, H]) => {
      const tw = W / 2, th = H / 2, cols = 4, cv = document.createElement('canvas'); cv.width = tw * cols; cv.height = th * Math.ceil(frames.length / cols);
      const g = cv.getContext('2d');
      for (const [i, url] of frames.entries()) { const im = new Image(); im.src = url; await im.decode(); g.drawImage(im, (i % cols) * tw, Math.floor(i / cols) * th, tw, th); }
      return cv.toDataURL('image/png');
    }, [e.frames, W, H]);
    fs.writeFileSync(sheet, Buffer.from(png.split(',')[1], 'base64')); console.log('sheet', sheet);
  }
  assert.deepEqual(errors, []);
  console.log('fpclips ok', JSON.stringify({ empty: { ...e, frames: e.frames.length }, tactical: { ...t, frames: 0 }, off: off.handled }));
} finally { await browser.close(); }
