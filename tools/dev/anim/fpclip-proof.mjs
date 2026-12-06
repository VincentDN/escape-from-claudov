/* Proof of route B (docs/research/fps-anim-packs): plays a clip baked by fpclip-bake.mjs on Claudov's own procedural arms and
   AK-47, next to the engine's own reload, and writes a contact sheet. Dev only: the player is injected into the page, nothing in
   src/ changes.
   python3 build.py && node tools/dev/anim/fpclip-proof.mjs anim-source/fpclip/ak47-baked.json reload_empty out.png
   How the clip drives our rig (per frame):
   1. one rigid map A from the clip's gun space to ours: its barrel and top axes onto ours, its idle right wrist onto ours;
   2. a contact correction: near its idle spot each hand is pulled onto our own grip (pistol grip, handguard), fading out
      as the hand leaves the gun (3 to 12 cm), so contact holds although the two AKs and hands differ in size;
   3. the hands go through poseArmToHand (our IK, wrist limits, elbow search), the fingers through a per-frame HAND_POSES entry;
   4. the weapon turns as the clip's gun bone turns (relative to its first frame), mapped into our gun's frame, about our
      magazine well: the clip's camera framing is not ours, so its gun travel is dropped;
   5. presentation: while the support hand is off the gun, the weapon comes up, left and canted toward the camera (fitted by
      eye for this clip: the clip's camera frames the hands higher than ours);
   6. the magazine follows the clip's magazine bone, moved into our gun's frame with the same map. The thumb keeps our grip pose. */
import fs from 'node:fs';
import { openGame, startSolo } from '../efc/harness.mjs';

const [bakedPath, clipName = 'reload_empty', outPng = 'fpclip-proof.png'] = process.argv.slice(2);
const baked = JSON.parse(fs.readFileSync(bakedPath, 'utf8'));
const W = 640, H = 360, FRACS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9];

const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(([baked, clipName]) => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    GPUX.halt = true;
    PL.ent.arms = makeArms(['ak47']); vmEquip(WEAPONS.ak47);
    const C = baked.clips[clipName], WRIST_OFF = 0.056;
    const M4 = (p, q) => new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion(...q), new V3(1, 1, 1));
    const handM = (h) => { const q = new THREE.Quaternion(...h.q), w = new V3(...h.w); return M4(w.sub(new V3(0, 0, WRIST_OFF).applyQuaternion(q)).toArray(), h.q); };
    const X = window.EFC_FPCLIP = { on: false, t: 0, C, A: null };
    const ours = (arm) => M4(arm.hand.position.toArray(), arm.hand.quaternion.toArray());
    const dec = (m) => { const p = new V3(), q = new THREE.Quaternion(); m.decompose(p, q, new V3()); return { p, q }; };
    X.calibrate = (idle) => {
      const f0 = idle || C.frames[0];
      // rotation from the gun's axes (their barrel and top onto ours: -z forward, +y up), translation from the right wrist
      const fw = new V3(...baked.gunFwd), up = new V3(...baked.gunUp), Rt = new THREE.Matrix4().makeBasis(new V3().crossVectors(up, fw.clone().negate()), up, fw.clone().negate());
      const Rot = new THREE.Matrix4().copy(Rt).invert(), oR = VM.arms.R.hand, ourW = new V3(0, 0, WRIST_OFF).applyQuaternion(oR.quaternion).add(oR.position);
      const tw = new V3(...f0.R.w).applyMatrix4(Rot);
      X.A = new THREE.Matrix4().makeTranslation(ourW.x - tw.x, ourW.y - tw.y, ourW.z - tw.z).multiply(Rot);
      X.L0 = X.A.clone().multiply(handM(f0.L)); X.R0 = X.A.clone().multiply(handM(f0.R));
      X.corrL = ours(VM.arms.L).multiply(X.L0.clone().invert()); X.corrR = ours(VM.arms.R).multiply(X.R0.clone().invert());
      X.gun0 = M4(C.frames[0].gun.p, C.frames[0].gun.q).invert();
      X.pivot = VM.cur.magHome ? VM.cur.magHome.clone() : new V3();
      X.mag0 = C.frames[0].mag ? M4(C.frames[0].mag.p, C.frames[0].mag.q) : null;
    };
    const orig = placeHands;
    const toPose = (h, base) => ({ i: h.f.index.map((v) => v * 0.85), m: h.f.middle.map((v) => v * 0.85), r: h.f.ring.map((v) => v * 0.85), p: h.f.pinky.map((v) => v * 0.85), t: HAND_POSES[base].t.slice(), spread: 0 });
    window.placeHands = function (m, gR, gL) {
      if (!X.on) return orig(m, gR, gL);
      const fps = C.frames.length / C.dur, k = Math.min(C.frames.length - 1, Math.floor(X.t * fps)), f = C.frames[k];
      // the weapon's own motion: the clip's gun move from its first frame, in the gun's frame, mapped into ours and applied to the holder
      if (X.gun0 && X.gunOn !== false) {
        const Lg = X.gun0.clone().multiply(M4(f.gun.p, f.gun.q)), Lm = X.A.clone().multiply(Lg).multiply(X.A.clone().invert());
        // framing: the clip's camera sits elsewhere, so its gun turns about the magazine well (which stays put on screen) and
        // keeps only a share of its travel, instead of swinging the grip and both hands out of the bottom of the view
        const q = new THREE.Quaternion(); Lm.decompose(new V3(), q, new V3());
        const pv = X.pivot, Lo = new THREE.Matrix4().makeTranslation(pv.x, pv.y, pv.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-pv.x, -pv.y, -pv.z));
        VM.holder.updateMatrix(); VM.holder.matrix.multiply(Lo).decompose(VM.holder.position, VM.holder.quaternion, new V3());
      }
      // presentation: while the support hand is off the gun, the weapon is brought up and in toward the camera (the clip's own
      // camera sees the hands lower in frame than ours), eased so the hand under the gun stays on screen
      { const hL = dec(X.A.clone().multiply(handM(f.L))).p, away = smoothstep(0.03, 0.12, hL.distanceTo(dec(X.L0).p));
        X.pres = X.pres === undefined ? away : X.pres + (away - X.pres) * (1 - Math.exp(-8 * (VM.handDt || 1 / 60)));
        VM.holder.position.x -= 0.05 * X.pres; VM.holder.position.y += 0.09 * X.pres; VM.holder.position.z += 0.04 * X.pres; VM.holder.rotation.z += 0.25 * X.pres; }
      VM.holder.updateMatrix(); const inv = VM.holder.matrix.clone().invert(), toGun = (v) => v.clone().applyMatrix4(inv);
      const side = (arm, h, H0, corr, S, pole, poleFar, rest) => {
        const mapped = X.A.clone().multiply(handM(h)), a = dec(mapped), b = dec(corr.clone().multiply(mapped)), c = dec(H0);
        const w = 1 - smoothstep(0.03, 0.12, a.p.distanceTo(c.p));
        a.p.lerp(b.p, w); a.q.slerp(b.q, w);
        const key = 'fpclip' + (arm === VM.arms.L ? 'L' : 'R'); HAND_POSES[key] = toPose(h, w > 0.5 ? rest : 'mag');
        const P = pole.clone().lerp(poleFar, 1 - w);
        poseArmToHand(arm, toGun(S), a.p, a.q, toGun(S.clone().add(P)), key, 0, 0.34, arm === VM.arms.L ? 0.34 : 0.33);
      };
      side(VM.arms.R, f.R, X.R0, X.corrR, VM_BODY.R, VM_BODY.poleR, VM_BODY.poleR, 'trigger');
      side(VM.arms.L, f.L, X.L0, X.corrL, VM_BODY.L, VM_BODY.poleL, VM_BODY.poleLD, 'support');
      if (X.mag0 && f.mag && m.mag) { // magazine: clip motion relative to its first frame, carried into our gun's frame
        const D = X.A.clone().multiply(M4(f.mag.p, f.mag.q)).multiply(X.mag0.clone().invert()).multiply(X.A.clone().invert());
        m.group.updateMatrix(); const G = m.group.parent === VM.holder ? m.group.matrix : new THREE.Matrix4();
        const Dg = G.clone().invert().multiply(D).multiply(G).multiply(new THREE.Matrix4().makeTranslation(m.magHome.x, m.magHome.y, m.magHome.z));
        Dg.decompose(m.mag.position, m.mag.quaternion, new V3()); m.mag.visible = true;
      }
    };
  }, [baked, clipName]);
  const S = { ads: 0, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 };
  const shot = () => page.evaluate(() => { renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/png'); });
  const step = (n) => page.evaluate(([n, S]) => { for (let i = 0; i < n; i++) { if (EFC_FPCLIP.on) EFC_FPCLIP.t += 1 / 60; updateViewmodel(1 / 60, S); } }, [n, S]);
  // settle at rest, calibrate on our own grip, then play the baked clip
  await step(90);
  const restUrl = await shot();
  await page.evaluate((still) => { EFC_FPCLIP.calibrate(); EFC_FPCLIP.on = true; EFC_FPCLIP.gunOn = !still; EFC_FPCLIP.t = 0; }, !!process.env.FPCLIP_STILL_GUN);
  const dur = await page.evaluate(() => EFC_FPCLIP.C.dur);
  const clipTiles = []; let tNow = 0;
  for (const fr of FRACS) { const t = fr * dur; await step(Math.max(1, Math.round((t - tNow) * 60))); tNow = t; clipTiles.push([`clip ${t.toFixed(1)} s`, await shot()]);
    if (process.env.FPCLIP_FRAMES) fs.writeFileSync(`${process.env.FPCLIP_FRAMES}/clip-${t.toFixed(1)}.png`, Buffer.from(clipTiles.at(-1)[1].split(',')[1], 'base64')); }
  await page.evaluate(() => { EFC_FPCLIP.on = false; vmEquip(WEAPONS.ak47); curW().mag = 0; });
  await step(60);
  // the engine's own empty reload, sampled at the same fractions of its length
  await page.evaluate(() => ctlStartReload(PL.ent));
  const engDur = await page.evaluate(() => VM.actionDur || 2.5);
  const engTiles = []; tNow = 0;
  for (const fr of FRACS) {
    const t = fr * engDur, n = Math.max(1, Math.round((t - tNow) * 30)); tNow = t;
    await page.evaluate((n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); }, n);
    engTiles.push([`engine ${t.toFixed(1)} s`, await shot()]);
  }
  const cols = FRACS.length, rows = [['Baked CC BY clip on our arms', clipTiles], ['Engine reload today', engTiles]];
  const png = await page.evaluate(async ([rows, cols, W, H, restUrl]) => {
    const tw = W / 2, th = H / 2, L = 18, head = 22, cv = document.createElement('canvas');
    cv.width = tw * cols; cv.height = head + rows.length * (th + L);
    const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#e5e9e8'; g.font = '13px system-ui, sans-serif';
    g.fillText('Route B proof: AK-47 empty reload. Top: baked third-party clip driving Claudov’s procedural arms. Bottom: current engine reload.', 6, 15);
    for (const [r, [label, tiles]] of rows.entries()) {
      const y0 = head + r * (th + L);
      for (const [c, [lab, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode(); g.drawImage(im, c * tw, y0 + L, tw, th);
        g.fillStyle = '#9fb3ad'; g.font = '11px system-ui, sans-serif'; g.fillText(c === 0 ? `${label}: ${lab}` : lab, c * tw + 4, y0 + 13);
      }
    }
    return cv.toDataURL('image/png');
  }, [rows, cols, W, H, restUrl]);
  fs.writeFileSync(outPng, Buffer.from(png.split(',')[1], 'base64'));
  if (errors.length) console.log('page errors:', errors.slice(0, 5));
  console.log('wrote', outPng);
} finally { await browser.close(); }
