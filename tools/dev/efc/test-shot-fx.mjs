// C25-5 and C25-4b: dense muzzle smoke and spark streaks on the player's shots in raids, impact streaks, setting off gives the
// engine's effects back. SHOTFX_SHEET=1 writes a contact sheet of a 9-round burst to outbound/wip-images/<UTC>-c25-shot-fx.png.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const run = await page.evaluate(() => {
    const w = armsW(PL.ent); w.mag = 30; PL.ent.arms.fireCd = 0;
    const s0 = efcSmokePool().n, a0 = FX.add.n;
    ctlShoot(PL.ent, MATCH.time);
    const on = { smoke: efcSmokePool().n - s0, sparks: FX.add.n - a0, streaks: EFC_SHOTFX.n, tracers: EFC_SHOTFX.log.tracers };
    efcImpactStreaks(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0), 'metal', false);
    const impact = EFC_SHOTFX.n - on.streaks;
    for (let i = 0; i < 20; i++) efcEmit('tick', 0.05);
    const gone = EFC_SHOTFX.n;
    Settings.efcShotFx = false; Settings.efcFlashV4R = false; PL.ent.arms.fireCd = 0;
    const s1 = FX.smoke.n, a1 = FX.add.n; ctlShoot(PL.ent, MATCH.time + 1);
    const off = { smoke: FX.smoke.n - s1, sparks: FX.add.n - a1, streaks: EFC_SHOTFX.n };
    Settings.efcShotFx = true; Settings.efcFlashV4R = true;
    return { on, impact, gone, off };
  });
  assert.ok(run.on.smoke >= 5 && run.on.streaks >= 20, JSON.stringify(run.on)); // C38: the per-shot trail gave way to real tracers (test-tracers.mjs)
  assert.ok(run.impact >= 11, 'metal impact throws streaks');
  assert.equal(run.gone, 0, 'streaks die within a second');
  assert.equal(run.off.streaks, 0); assert.ok(run.off.sparks > 0, 'setting off: the engine sparks are back');
  if (process.env.SHOTFX_SHEET) {
    const pose = await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; return [PL.ent.pos.x, PL.ent.pos.y, PL.ent.pos.z, PL.yaw]; });
    const frame = (o) => page.evaluate((o) => {
      Settings.efcShotFx = o.on; const e = PL.ent; e.vel.set(0, 0, 0); e.health = 100;
      e.pos.set(o.pose[0], o.pose[1], o.pose[2]); PL.yaw = e.yaw = o.pose[3]; PL.pitch = e.pitch = 0.02; PL.vrollP = 0;
      const w = armsW(e); w.mag = 30;
      for (let i = 0; i < 9; i++) { e.arms.fireCd = 0; ctlShoot(e, MATCH.time); for (let k = 0; k < (i < 8 ? 3 : 1); k++) { matchTick(1 / 30, false); updateFx(1 / 30); } }
      for (let t = 0; t < o.after; t += 1 / 30) { matchTick(1 / 30, false); updateFx(1 / 30); }
      renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
      return renderer.domElement.toDataURL('image/png');
    }, o);
    const settle = () => page.evaluate(() => { for (let t = 0; t < 3; t += 1 / 30) { matchTick(1 / 30, false); updateFx(1 / 30); } });
    const tiles = [];
    await settle(); tiles.push(['Engine effects (setting off), end of burst', await frame({ on: false, after: 0, pose })]);
    await settle(); tiles.push(['V4R style, end of a 9-round burst', await frame({ on: true, after: 0, pose })]);
    await settle(); tiles.push(['V4R style, 0.5 s after the burst', await frame({ on: true, after: 0.5, pose })]);
    await settle(); tiles.push(['V4R style, 1.5 s after the burst', await frame({ on: true, after: 1.5, pose })]);
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const L = 26, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + L) * 2;
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode();
        const x = (i % 2) * W, y = Math.floor(i / 2) * (H + L);
        g.drawImage(im, x, y + L, W, H);
        g.fillStyle = '#e5e9e8'; g.font = '15px system-ui, sans-serif'; g.fillText((i + 1) + '. ' + label, x + 8, y + 18);
      }
      return cv.toDataURL('image/png');
    }, [tiles, W, H]);
    const stamp = new Date().toISOString().replace('T', '_').replace(/:/g, '').slice(0, 17);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp}-c25-shot-fx.png`);
    fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('sheet', out);
  }
  assert.deepEqual(errors, []);
  console.log('shot fx ok', JSON.stringify(run));
} finally { await browser.close(); }
