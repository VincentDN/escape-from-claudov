// C25-3a V4R recoil springs: constants from omega and zeta; since the 5 Dec 2026 hotfix ("a straight jackhammer") the rotation is
// near critically damped (no ringing, settles fast), the engine's rotation impulse is cut to rotScale, location barely overshoots,
// a small twist per shot remains, the setting off gives the engine springs back.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const kc = efcRecoilKC({ w: 9, z: 0.22 }).map((v) => +v.toFixed(2));
    const sim = (on) => {
      Settings.efcRecoilV4R = on;
      const R = { z: 0, vz: 0, y: 0, vy: 0, rx: 0, vrx: 0, ry: 0, vry: 0, rz: 0, vrz: 0 };
      R.vz = 1; R.vrz = 1;
      let cross = 0, prev = 0, zMin = 0, settle = 0;
      for (let i = 1; i <= 240; i++) {
        if (!efcVmSprings(R, 1 / 60)) return null;
        if (prev !== 0 && Math.sign(R.rz) !== Math.sign(prev)) cross++;
        prev = R.rz; zMin = Math.min(zMin, R.z);
        if (Math.abs(R.rz) > 0.005) settle = i / 60;
      }
      return { cross, zOver: +(-zMin).toFixed(4), settle: +settle.toFixed(2) };
    };
    const on = sim(true), off = sim(false);
    Settings.efcRecoilV4R = true;
    const w = armsW(PL.ent); w.mag = 30; PL.ent.arms.fireCd = 0;
    VM.rec.vry = 0; VM.rec.vrz = 0;
    let twisted = 0, dRx = 0;
    for (let i = 0; i < 6; i++) { const a = VM.rec.vry, b = VM.rec.vrx; vmKick(w.def, false); if (Math.abs(VM.rec.vry - a) > 0.001) twisted++; dRx += VM.rec.vrx - b; }
    Settings.efcRecoilV4R = false; let dRx0 = 0;
    for (let i = 0; i < 6; i++) { const b = VM.rec.vrx; vmKick(w.def, false); dRx0 += VM.rec.vrx - b; }
    Settings.efcRecoilV4R = true;
    return { kc, on, off, twisted, pitchShare: +(dRx / dRx0).toFixed(3) };
  });
  assert.deepEqual(r.kc, [81, 3.96]);
  assert.ok(r.on.cross <= 1, 'rotation does not ring (crosses zero at most once): ' + JSON.stringify(r.on));
  assert.ok(r.on.settle < 0.6, 'rotation settles within about half a second: ' + JSON.stringify(r.on));
  assert.ok(r.on.zOver < 0.01, 'location barely overshoots');
  assert.ok(Math.abs(r.pitchShare - 0.3) < 0.02, 'muzzle pitch impulse cut to rotScale: ' + r.pitchShare);
  assert.equal(r.off, null, 'setting off: the engine springs run');
  assert.ok(r.twisted >= 5, 'each shot twists the gun');
  assert.deepEqual(errors, []);
  console.log('recoil v4r ok', JSON.stringify(r));
} finally { await browser.close(); }
