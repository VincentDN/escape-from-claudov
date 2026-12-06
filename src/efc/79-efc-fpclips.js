/* First-person clips on our procedural arms (route B, docs/research/fps-anim-packs/route-b-proof.md). Owner, 6 Dec 2026: "ship the
   full AK-47 free animations to beta". A baked clip (79-efc-fpclip-ak47-data.js, CC BY 4.0, see NOTICE.md) gives per frame both
   wrists and hand frames, finger flex, the magazine and the gun bone. They drive our own arms (poseArmToHand: IK, wrist limits),
   AK-47 model and magazine; nothing of the source mesh is used. Settings, Interface: "AK-47 clip animations".
   Mapping, per frame:
   1. map A from the clip's gun space to ours: its barrel and top axes onto ours, its idle right wrist onto ours;
   2. contact: near its idle spot each hand is pulled onto our own grip, fading out 3 to 12 cm away from it;
   3. the gun turns as the clip's gun bone turns, about our magazine well (the clip's camera framing is not ours);
   4. presentation: while the support hand is off the gun, the weapon comes up, left and canted toward the lens;
   5. fingers from the clip (scaled 0.85: our palm is longer), thumb from our grip pose; magazine from the clip's magazine bone.
   Used for: reload with rounds left (clip up to the magazine seated, before the charging handle) and empty reload (whole clip),
   each fitted to the engine's reload time; idle at the hip adds the clip's breathing to the gun. Firing keeps our spring recoil. */
Settings.efcAkClips ??= true;
const EFC_FPCLIP = {
  models: { ak47: () => (typeof EFC_FPCLIP_AK47 !== 'undefined' ? EFC_FPCLIP_AK47 : null) },
  reload: { clip: 'reload_empty', tacEnd: 4.45 }, // seconds of the clip: left hand back on the handguard, before the charging handle
  wristOff: 0.056, fingers: 0.85, contact: [0.03, 0.12],
  pres: { x: -0.05, y: 0.09, z: 0.04, rz: 0.25, rate: 8 },
  idleK: 1,
  st: { key: '', A: null, R0: null, L0: null, corrR: null, corrL: null, gun0: null, mag0: null, pres: 0, ourR: null, ourL: null, t: 0 },
};
const _fcM = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
const _fcP = new V3(), _fcQ = new THREE.Quaternion(), _fcS = new V3(), _fcV = new V3(), _fcV2 = new V3(), _fcQ2 = new THREE.Quaternion();

function efcFpClipOn() { return Settings.efcAkClips !== false; }
/* the clip set for the gun in hand, or null */
function efcFpClipData(m) {
  if (!efcFpClipOn() || !m || m.kind === 'pistol' || !VM.curDef) return null;
  if (typeof efcFpPackFor === 'function' && efcFpPackFor(VM.curDef)) return null; // a full pack (80-efc-fppack.js) has this gun
  const get = EFC_FPCLIP.models[VM.curDef.model || VM.curDef.id];
  return get ? get() : null;
}
/* frame k of a clip: views into the flat array */
function efcFpClipFrame(C, k) {
  const o = Math.max(0, Math.min(C.n - 1, k)) * 52, d = C.d;
  return { R: o, L: o + 19, mag: o + 38, gun: o + 45, d };
}
function efcFpClipM4(d, o, out) { return out.compose(_fcV.set(d[o], d[o + 1], d[o + 2]), _fcQ.set(d[o + 3], d[o + 4], d[o + 5], d[o + 6]), _fcS.set(1, 1, 1)); }
/* hand origin and frame (ours: wrist minus WRIST_OFF along +z of the hand) */
function efcFpClipHandM(d, o, out) {
  _fcQ.set(d[o + 3], d[o + 4], d[o + 5], d[o + 6]);
  _fcV.set(d[o], d[o + 1], d[o + 2]).sub(_fcV2.set(0, 0, EFC_FPCLIP.wristOff).applyQuaternion(_fcQ));
  return out.compose(_fcV, _fcQ, _fcS.set(1, 1, 1));
}
function efcFpClipArmM(arm) { return new THREE.Matrix4().compose(arm.hand.position, arm.hand.quaternion, new V3(1, 1, 1)); }

/* Our hands on the gun, remembered each plain frame (no action) per gun: the clip's map is fitted to them */
function efcFpClipRemember(m) {
  const S = EFC_FPCLIP.st, key = VM.curDef ? VM.curDef.id : '';
  if (VM.action || VM.sprK > 0.05 || VM.lower > 0.01 || VM.sling > 0.01 || VM.ads > 0.05 || !VM.arms) return;
  S.ourR = efcFpClipArmM(VM.arms.R); S.ourL = efcFpClipArmM(VM.arms.L); S.ourKey = key;
}
function efcFpClipFit(D, m) {
  const S = EFC_FPCLIP.st, C = D.clips[EFC_FPCLIP.reload.clip], f = efcFpClipFrame(C, 0), d = f.d;
  const fw = new V3(...D.gunFwd), up = new V3(...D.gunUp), back = fw.clone().negate();
  const Rot = new THREE.Matrix4().makeBasis(new V3().crossVectors(up, back), up, back).invert();
  const oR = VM.arms.R.hand, ourW = new V3(0, 0, EFC_FPCLIP.wristOff).applyQuaternion(S.ourR ? _fcQ2.setFromRotationMatrix(S.ourR) : oR.quaternion);
  ourW.add(S.ourR ? new V3().setFromMatrixPosition(S.ourR) : oR.position);
  const tw = new V3(d[f.R], d[f.R + 1], d[f.R + 2]).applyMatrix4(Rot);
  S.A = new THREE.Matrix4().makeTranslation(ourW.x - tw.x, ourW.y - tw.y, ourW.z - tw.z).multiply(Rot);
  S.R0 = S.A.clone().multiply(efcFpClipHandM(d, f.R, new THREE.Matrix4()));
  S.L0 = S.A.clone().multiply(efcFpClipHandM(d, f.L, new THREE.Matrix4()));
  S.corrR = (S.ourR || efcFpClipArmM(VM.arms.R)).clone().multiply(S.R0.clone().invert());
  S.corrL = (S.ourL || efcFpClipArmM(VM.arms.L)).clone().multiply(S.L0.clone().invert());
  S.gun0 = efcFpClipM4(d, f.gun, new THREE.Matrix4()).invert();
  S.mag0 = efcFpClipM4(d, f.mag, new THREE.Matrix4()).invert();
  S.key = efcFpClipKey();
}
function efcFpClipKey() { return (VM.curDef ? VM.curDef.id : '') + ':' + (EFC_FPCLIP.st.ourKey || ''); }

/* The clip and its time for this frame, or null: reloads only */
function efcFpClipNow(D) {
  if (VM.action !== 'reload' || !VM.actionDur) return null;
  const C = D.clips[EFC_FPCLIP.reload.clip]; if (!C) return null;
  const empty = !!(VM.actionData && VM.actionData.empty), len = empty ? C.n / C.fps : EFC_FPCLIP.reload.tacEnd;
  const u = Math.min(1, Math.max(0, VM.actionT / VM.actionDur));
  return { C, t: u * len };
}

/* 06-weapons.js: the engine's own reload pose is left out while a clip plays the reload */
function efcFpClipOwnsPose(m) { const D = efcFpClipData(m); return !!(D && efcFpClipNow(D) && EFC_FPCLIP.st.ourR); }

/* 06c-models.js, start of placeHands: true when the clip placed the arms (the engine's placement is skipped) */
function efcFpClipHands(m, gR, gL) {
  const D = efcFpClipData(m);
  if (!D) return false;
  const now = efcFpClipNow(D);
  if (!now) { efcFpClipIdle(D, m); return false; }
  const S = EFC_FPCLIP.st;
  if (!S.ourR) return false; // no plain frame seen yet with this gun: engine reload
  if (S.fitFor !== VM.actionData || !S.A) { efcFpClipFit(D, m); S.fitFor = VM.actionData; S.pres = 0; } // fitted on the grip of the frame before each reload
  const C = now.C, k = Math.floor(now.t * C.fps), f = efcFpClipFrame(C, k), d = f.d, dt = VM.handDt || 1 / 60;
  // 3. gun motion about our magazine well
  const Lg = S.gun0.clone().multiply(efcFpClipM4(d, f.gun, _fcM[0])), Lm = S.A.clone().multiply(Lg).multiply(S.A.clone().invert());
  Lm.decompose(_fcP, _fcQ2, _fcS);
  const pv = m.magHome || _fcV.set(0, 0, 0);
  const Lo = new THREE.Matrix4().makeTranslation(pv.x, pv.y, pv.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(_fcQ2)).multiply(new THREE.Matrix4().makeTranslation(-pv.x, -pv.y, -pv.z));
  VM.holder.updateMatrix(); VM.holder.matrix.multiply(Lo).decompose(VM.holder.position, VM.holder.quaternion, _fcS);
  // 4. presentation while the support hand is off the gun
  const mL = S.A.clone().multiply(efcFpClipHandM(d, f.L, _fcM[1])), pL = new V3().setFromMatrixPosition(mL), pL0 = new V3().setFromMatrixPosition(S.L0);
  const away = smoothstep(EFC_FPCLIP.contact[0], EFC_FPCLIP.contact[1], pL.distanceTo(pL0)), P = EFC_FPCLIP.pres;
  S.pres += (away - S.pres) * (1 - Math.exp(-P.rate * dt));
  VM.holder.position.x += P.x * S.pres; VM.holder.position.y += P.y * S.pres; VM.holder.position.z += P.z * S.pres; VM.holder.rotation.z += P.rz * S.pres;
  VM.holder.updateMatrix();
  const inv = VM.holder.matrix.clone().invert(), toGun = (v) => v.clone().applyMatrix4(inv);
  const ka = smoothstep(0, 1, VM.ads);
  const SR = new V3().lerpVectors(VM_BODY.R, VM_BODY.RA, ka), SL = new V3().lerpVectors(VM_BODY.L, VM_BODY.LA, ka);
  const PR = new V3().lerpVectors(VM_BODY.poleR, VM_BODY.poleRA, ka), PL = new V3().lerpVectors(VM_BODY.poleL, VM_BODY.poleLA, ka);
  efcFpClipArm(VM.arms.R, d, f.R, S.R0, S.corrR, SR, PR, PR, 'trigger', 'fpclipR', 0.33, toGun);
  efcFpClipArm(VM.arms.L, d, f.L, S.L0, S.corrL, SL, PL, VM_BODY.poleLD, 'support', 'fpclipL', 0.34, toGun);
  // 5. magazine: the clip's motion from its first frame, carried into our gun's frame
  if (m.mag && m.magHome) {
    const Dm = S.A.clone().multiply(efcFpClipM4(d, f.mag, _fcM[2])).multiply(S.mag0).multiply(S.A.clone().invert());
    const G = m.group && m.group.parent === VM.holder ? (m.group.updateMatrix(), m.group.matrix) : _fcM[3].identity();
    G.clone().invert().multiply(Dm).multiply(G).multiply(new THREE.Matrix4().makeTranslation(m.magHome.x, m.magHome.y, m.magHome.z)).decompose(m.mag.position, m.mag.quaternion, _fcS);
    m.mag.visible = true;
    if (m.spare) m.spare.visible = false;
  }
  if (VM.rlD) VM.rlD.dropAt = 0; // the clip keeps its magazine: no engine drop
  return true;
}
const _fcPoses = {};
function efcFpClipArm(arm, d, o, H0, corr, S, pole, poleFar, rest, key, fore, toGun) {
  const mapped = EFC_FPCLIP.st.A.clone().multiply(efcFpClipHandM(d, o, new THREE.Matrix4()));
  const a = { p: new V3(), q: new THREE.Quaternion() }, b = { p: new V3(), q: new THREE.Quaternion() }, p0 = new V3().setFromMatrixPosition(H0);
  mapped.decompose(a.p, a.q, _fcS); corr.clone().multiply(mapped).decompose(b.p, b.q, _fcS);
  const w = 1 - smoothstep(EFC_FPCLIP.contact[0], EFC_FPCLIP.contact[1], a.p.distanceTo(p0));
  a.p.lerp(b.p, w); a.q.slerp(b.q, w);
  const k = EFC_FPCLIP.fingers, f = (i) => [d[o + 7 + i * 3] * k, d[o + 8 + i * 3] * k, d[o + 9 + i * 3] * k];
  const base = HAND_POSES[w > 0.5 ? rest : 'mag'];
  HAND_POSES[key] = Object.assign(_fcPoses[key] || (_fcPoses[key] = {}), { i: f(0), m: f(1), r: f(2), p: f(3), t: base.t.slice(), spread: 0 });
  const P = pole.clone().lerp(poleFar, 1 - w);
  poseArmToHand(arm, toGun(S), a.p, a.q, toGun(S.clone().add(P)), key, 0, 0.34, fore);
}

/* Idle at the hip, no action: the clip's breathing turns the gun a little about the magazine well (the engine places the arms) */
function efcFpClipIdle(D, m) {
  efcFpClipRemember(m);
  const C = D.clips.idle, S = EFC_FPCLIP.st;
  if (S.ourR && S.ourKey === (VM.curDef ? VM.curDef.id : '') && S.key !== efcFpClipKey()) efcFpClipFit(D, m);
  if (!C || VM.action || VM.ads > 0.05 || VM.sprK > 0.05 || !S.A) return;
  S.t = (S.t + (VM.handDt || 0)) % (C.n / C.fps);
  const f = efcFpClipFrame(C, Math.floor(S.t * C.fps)), f0 = efcFpClipFrame(C, 0);
  const Lg = efcFpClipM4(f0.d, f0.gun, _fcM[0]).invert().multiply(efcFpClipM4(f.d, f.gun, _fcM[1]));
  const Lm = S.A.clone().multiply(Lg).multiply(S.A.clone().invert());
  Lm.decompose(_fcP, _fcQ2, _fcS);
  _fcQ2.slerp(_fcQ.identity(), 1 - EFC_FPCLIP.idleK);
  const pv = m.magHome || _fcV.set(0, 0, 0);
  const Lo = new THREE.Matrix4().makeTranslation(pv.x, pv.y, pv.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(_fcQ2)).multiply(new THREE.Matrix4().makeTranslation(-pv.x, -pv.y, -pv.z));
  VM.holder.updateMatrix(); VM.holder.matrix.multiply(Lo).decompose(VM.holder.position, VM.holder.quaternion, _fcS);
  VM.holder.updateMatrix();
}
