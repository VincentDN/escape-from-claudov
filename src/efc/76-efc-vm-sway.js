/* Tunable viewmodel sway and bob (owner, 5 December 2026: "the vertical wobble on the gun barrel feels a little off"). The engine's
   constants in vmStep (src/06-weapons.js) and the mouse input (src/08-player.js) now read this table, so the F12 animation debug panel
   on the shooting range (66-efc-range-debug.js) can tune them live. The defaults are the engine's own values plus a still idle drift.
   look: the gun lagging behind the mouse. gain and vgain (vertical share) set how much a mouse move pushes it, max caps it, follow is how
     fast the gun chases that target (lower: smoother, lazier), settle how fast the target returns to centre (lower: longer wobble);
     pitch, yaw, roll and x turn the lag into barrel angles (radians) and sideways travel (m); adsKeep: share kept aiming down sights.
   walk: the step bob, scaled by speed: x and y travel (m), pitch, yaw and roll (radians); adsKeep as above.
   idle: breathing. amp (m) and freq of the vertical rise and fall; pitch (radians) of a slow barrel drift at half that rate. */
const EFC_VM_SWAY = {
  look: { gain: 0.0006, vgain: 1, max: 0.12, follow: 12, settle: 9, pitch: 0.7, yaw: 1.0, roll: 0.25, // 5 Dec hotfix: was follow 10, settle 6, pitch 0.9, yaw 1.2, roll 0.6
    x: 0.08, adsKeep: 0.2 },
  walk: { x: 0.012, y: 0.013, pitch: 0.01, yaw: 0.012, roll: 0.02, adsKeep: 0.15 },
  idle: { amp: 0.0018, freq: 1.6, pitch: 0, adsKeep: 0 },
};
