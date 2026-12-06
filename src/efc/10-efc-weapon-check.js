/* C1 insertion choreography. Timelines use the existing viewmodel hand solver and foley. */
const EFC_WEAPON_CHECK_DURATION = 1.55;
const EFC_WEAPON_CHECK_GUN = [
  [0, 0, 0, 0, 0, 0, 0], [0.24, -0.045, 0.033, 0.022, 0.12, 0.27, 0.42],
  [0.54, -0.056, 0.04, 0.035, 0.14, 0.36, 0.60],
  [0.92, -0.047, 0.036, 0.030, 0.08, 0.24, 0.45],
  [1.22, -0.020, 0.012, 0.012, 0.04, 0.10, 0.18], [EFC_WEAPON_CHECK_DURATION, 0, 0, 0, 0, 0, 0],
];
const EFC_WEAPON_CHECK_TIMELINES = {
  mag: {
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.34, 0, 0, 0, 1, 1, 1, 0], [0.40, 0, 0, 0, 1, 1, 1, 1],
      [0.63, -0.06, -0.105, 0.04, 1, 1, 1, 1], [0.78, -0.06, -0.10, 0.035, 1, 1, 1, 1],
      [1.04, 0, 0, 0, 1, 1, 1, 1], [1.08, 0, 0, 0, 1, 1, 1, 0], [1.43, 0, 0, 0, 3, 0, 0, 0]],
    ev: [[0.08, 'draw'], [0.40, 'magout'], [1.08, 'insert']],
  },
  bolt: {
    bolt: [[0, 0, 0], [0.38, 0, 0], [0.52, 0.72, 0], [0.67, 0.72, 0.033], [0.88, 0.72, 0.033], [1.04, 0.72, 0], [1.18, 0, 0]],
    rh: [[0, 0, 0, 0, 6, 0, 6], [0.38, 0, 0, 0, 5, 1, 2], [1.18, 0, 0, 0, 5, 1, 2], [1.43, 0, 0, 0, 6, 0, 6]],
    ev: [[0.08, 'draw'], [0.52, 'boltsnd'], [1.16, 'boltfwd']],
  },
  sks: {
    rh: [[0, 0, 0, 0, 6, 0, 6], [0.38, 0, 0, 0, 5, 1, 2], [1.18, 0, 0, 0, 5, 1, 2], [1.43, 0, 0, 0, 6, 0, 6]],
    ev: [[0.08, 'draw'], [0.52, 'boltsnd'], [1.05, 'boltfwd']],
  },
  pump: {
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.42, 0, 0, 0, 3, 1, 0, 0], [0.67, 0, 0, 0.041, 3, 1, 0, 0],
      [0.91, 0, 0, 0.041, 3, 1, 0, 0], [1.12, 0, 0, 0, 3, 1, 0, 0], [1.40, 0, 0, 0, 3, 0, 0, 0]],
    ev: [[0.08, 'draw'], [0.61, 'pumpsnd'], [1.10, 'shellin']],
  },
};
for (const timeline of Object.values(EFC_WEAPON_CHECK_TIMELINES)) {
  timeline.dur = EFC_WEAPON_CHECK_DURATION;
  timeline.gun = EFC_WEAPON_CHECK_GUN;
}
/* Slow magazine check (box-magazine guns, hold R): roll the rifle over, thumb the release, drag the
   magazine out a centimetre at a time, bring it up close to the lens and hold it there (EFC_MAG_SLOW.view, 10-efc-raid-magcheck.js)
   while R is held, then guide it home, latch, slap. Close-mic foley from 10-efc-raid-magcheck.js, not engine events. */
EFC_WEAPON_CHECK_TIMELINES.magHeld = {
  dur: 4.0, ev: [],
  gun: [[0, 0, 0, 0, 0, 0, 0], [0.55, -0.045, 0.05, 0.03, 0.12, 0.28, 0.44], [0.9, -0.052, 0.075, 0.038, 0.14, 0.33, 0.54],
    [1.6, -0.06, 0.115, 0.05, 0.16, 0.38, 0.62], [2.3, -0.064, 0.13, 0.065, 0.17, 0.4, 0.66], [2.75, -0.055, 0.1, 0.045, 0.14, 0.34, 0.56],
    [2.9, -0.05, 0.09, 0.04, 0.12, 0.3, 0.5], [3.06, -0.048, 0.1, 0.04, 0.115, 0.29, 0.48], [3.45, -0.022, 0.035, 0.015, 0.05, 0.12, 0.2],
    [4.0, 0, 0, 0, 0, 0, 0]],
  lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.62, 0, -0.02, 0, 1, 1, 1, 0], [0.86, 0, 0, 0, 1, 1, 1, 0], [0.92, 0, 0, 0, 1, 1, 1, 1],
    [1.15, 0, -0.012, 0.002, 1, 1, 1, 1], [1.6, -0.04, -0.07, 0.03, 1, 1, 1, 1], [2.3, -0.08, -0.02, 0.05, 1, 1, 1, 1],
    [2.6, -0.03, -0.045, 0.02, 1, 1, 1, 1], [2.86, 0, -0.006, 0, 1, 1, 1, 1], [2.9, 0, 0, 0, 1, 1, 1, 1], [2.91, 0, 0, 0, 1, 1, 1, 0],
    [2.98, 0, -0.045, 0, 1, 1, 1, 0], [3.04, 0, 0.002, 0, 1, 1, 1, 0], [3.2, 0, -0.04, 0.01, 1, 1, 1, 0], [3.65, 0, 0, 0, 3, 0, 0, 0]],
};
/* The automatic opening check at raid start was removed (owner, 6 Dec 2026): the check only plays when the player holds R, and
   jump, sprint, fire, aim, reload or a switch cancel it (10-efc-raid-magcheck.js). */
function efcWeaponCheckKind(def) {
  if (def.id === 'sks') return 'sks';
  if (def.bolt) return 'bolt';
  if (def.pump) return 'pump';
  return !def.tube ? 'mag' : 'pump';
}
function efcWeaponCheckResetPose() {
  VM.action = null;
  vmResetHandling(VM.cur);
  if (VM.cur?.bolt) { VM.cur.bolt.position.set(0.02, 0.045, 0.07); VM.cur.bolt.rotation.set(0, 0, 0); }
  if (VM.cur?.pump) VM.cur.pump.position.z = 0;
}
function efcWeaponCheckCancel() {
  if (VM.action !== 'raidCheck' || VM.actionData.magazine) return;
  efcWeaponCheckResetPose();
  PL.ent.efcWeaponCheck = null;
  if (MATCH.online) netEvent({ k: 'weaponCheck', on: false });
}
function efcWeaponCheckRemote(entity, event) {
  if (event.on === true && Object.hasOwn(EFC_WEAPON_CHECK_TIMELINES, event.kind)) {
    entity.efcWeaponCheck = { kind: event.kind, start: MATCH.time, held: event.held === true, weapon: entity.weapon };
  } else if (event.held === true && event.stow === true && entity.efcWeaponCheck?.held) {
    const check = entity.efcWeaponCheck;
    check.returnFrom = Math.min(MATCH.time - check.start, EFC_MAG_CHECK_VIEW);
    check.returnStart = MATCH.time;
  } else entity.efcWeaponCheck = null;
}
function efcWeaponCheckPose(entity) {
  const check = entity.efcWeaponCheck;
  if (!check) return null;
  let t = MATCH.time - check.start;
  if (check.held) {
    if (entity.alive === false || entity.weapon !== check.weapon) {
      entity.efcWeaponCheck = null;
      return null;
    }
    if (check.returnStart === undefined) t = Math.min(t, EFC_MAG_CHECK_VIEW);
    else {
      const returning = (MATCH.time - check.returnStart) / EFC_MAG_CHECK_RETURN;
      if (returning >= 1) { entity.efcWeaponCheck = null; return null; }
      t = lerp(check.returnFrom, EFC_WEAPON_CHECK_DURATION, clamp(returning, 0, 1));
    }
  }
  if (t >= EFC_WEAPON_CHECK_DURATION || t < 0) return null;
  const magPull = check.held && check.kind === 'mag' ? env(t, 0.4, 0.65, 0.78, 1.04) : 0;
  return { kind: check.kind, tilt: env(t, 0, 0.45, 0.95, EFC_WEAPON_CHECK_DURATION), reach: env(t, 0.20, 0.48, 0.98, 1.26), magPull };
}
efcOn('raid:begin', () => { PL.ent.efcWeaponCheck = null; });
efcOn('raid:over', efcWeaponCheckCancel);
efcOn('match:left', efcWeaponCheckCancel);
efcOn('died', (victim) => { if (victim === PL.ent) efcWeaponCheckCancel(); });
