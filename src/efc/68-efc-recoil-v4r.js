/* C25-3a: viewmodel recoil springs after the V4R drill (docs/v4r-drill/measurements.md, section 1). In raids the held weapon
   rides two spring families instead of the engine's stiff ones (omega about 16, zeta about 0.6): location soft and well damped
   (omega 5, zeta 0.85, a slow push back), rotation loose and ringing (omega 9, zeta 0.22, the gun wobbles for about 2 s).
   Each shot adds a random yaw and roll twist of up to about 7 degrees (30 % of it while aiming down sights, so the sight
   stays usable), the push back is scaled to keep the same travel on the softer spring, and the camera rolls a little more with
   every round of a burst. Values are data (EFC_RECOIL_V4R); Settings, Game: "V4R recoil feel". Off outside raids.
   Hotfix 5 Dec 2026 (owner: "the weapon tip and butt wobble too much when firing ... more like a straight jackhammer driving the
   gun back towards the view"): location spring stiffer and stronger (a sharp straight punch back, then home), rotation spring
   near critical damping, the engine's pitch/yaw/roll impulses cut to rotScale per shot, random twist and camera roll small. */
Settings.efcRecoilV4R ??= true;
const EFC_RECOIL_V4R = {
  loc: { w: 11, z: 0.8 }, rot: { w: 14, z: 0.95 }, // was loc 5/0.85, rot 9/0.22 (rang for about 2 s)
  locScale: 0.85, // impulse scale on z and y: the rearward punch (was 0.42)
  rotScale: 0.3, // share of the engine's pitch, yaw and roll impulse kept per shot (new; 1 = engine)
  twist: 0.015, adsTwist: 0.3, // radians of random yaw and roll per shot (was 0.12, about 7 degrees), share kept at full aim
  roll: 0.012, rollMax: 0.05, // camera roll impulse per round of a burst, and its cap (was 0.05 and 0.3)
};

function efcRecoilOn() { return Settings.efcRecoilV4R !== false && efcRaidLive(); }

/* Spring constants (k, c) for unit mass from omega and zeta, pure */
function efcRecoilKC(f) { return [f.w * f.w, 2 * f.z * f.w]; }

/* Called from vmStep (src/06-weapons.js) instead of the engine's five springs; false lets the engine run its own */
function efcVmSprings(R, dt) {
  if (!efcRecoilOn()) return false;
  const [lk, lc] = efcRecoilKC(EFC_RECOIL_V4R.loc), [rk, rc] = efcRecoilKC(EFC_RECOIL_V4R.rot);
  spring(R, 'z', 'vz', lk, lc, dt); spring(R, 'y', 'vy', lk, lc, dt);
  spring(R, 'rx', 'vrx', rk, rc, dt); spring(R, 'ry', 'vry', rk, rc, dt); spring(R, 'rz', 'vrz', rk, rc, dt);
  return true;
}

/* Called at the end of vmKick with the location state from before the kick */
function efcVmKick(def, ads, before) {
  if (typeof efcFlashKick === 'function') efcFlashKick(def); // C25-4 (70-efc-flash.js)
  if (!efcRecoilOn()) return;
  const C = EFC_RECOIL_V4R, R = VM.rec, s = C.locScale;
  R.vz = before.vz + (R.vz - before.vz) * s; R.vy = before.vy + (R.vy - before.vy) * s; R.z = before.z + (R.z - before.z) * s;
  const q = C.rotScale ?? 1; // jackhammer: keep the kick straight back, little muzzle and stock rotation
  if (before.vrx !== undefined) for (const k of ['vrx', 'vry', 'vrz', 'rx']) R[k] = before[k] + (R[k] - before[k]) * q;
  const tw = C.twist * C.rot.w * (ads ? C.adsTwist : 1) * (def.silent ? 0.8 : 1);
  R.vry += rand(-1, 1) * tw; R.vrz += rand(-1, 1) * tw;
  const n = (PL.ent && PL.ent.arms && PL.ent.arms.burstN) || 0;
  PL.vrollP += (Math.random() < 0.5 ? -1 : 1) * Math.min(C.rollMax, C.roll * (1 + n * 0.25)) * (ads ? 0.5 : 1);
}
