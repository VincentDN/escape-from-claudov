/* C25-3b: run and sprint poses of long guns after the V4R drill (docs/v4r-drill/measurements.md). In live raids:
   - Sprint: port arms, the rifle swung up on the right with the muzzle about 60 degrees up, instead of the engine's
     horizontal sweep across the screen.
   - Run: low ready, muzzle down and to the left with about 35 degrees of cant, once the player has moved at full pace for
     0.6 s without firing or aiming; any shot, aim or slowing down brings the gun back up in about 0.12 s, so hip fire on the
     move still works. Pistols keep the engine's own poses.
   Poses are data (x, y, z in metres, then pitch, yaw, roll in radians, as the engine's VM_SPRINT). Settings, Game:
   "V4R run and sprint poses". */
Settings.efcVmPoses ??= true;
const EFC_VM_POSES = {
  sprint: [0.15, -0.09, -0.06, 0.95, -0.1, -0.55],
  run: [-0.01, -0.035, 0.0, -0.3, 0.3, 0.61],
  runAfter: 0.6, runIn: 5, runOut: 26, // seconds at pace before low ready; damp rates in and out
  pace: 0.8, // share of MOVE_SPEED that counts as running
};
const EFC_VM_RUN = { t: 0, k: 0 };

function efcVmPosesOn() { return Settings.efcVmPoses !== false && efcRaidLive(); }

/* The sprint pose for long guns, or null for the engine's */
function efcVmSprintPose() { return efcVmPosesOn() ? EFC_VM_POSES.sprint : null; }

/* Low-ready weight from the frame's state, pure apart from EFC_VM_RUN */
function efcVmRunWeight(dt, S, ads, sprint) {
  const P = EFC_VM_POSES, R = EFC_VM_RUN;
  const running = S.grounded && S.speed >= MOVE_SPEED * P.pace && !S.fire && ads < 0.05 && sprint < 0.05 && !S.slide;
  R.t = running ? R.t + dt : 0;
  const want = R.t >= P.runAfter ? 1 : 0;
  R.k = damp(R.k, want, want > R.k ? P.runIn : P.runOut, dt);
  return R.k;
}

/* Offsets [x, y, z, rx, ry, rz] to add for the run pose this frame, or null */
function efcVmRunPose(dt, S, ads, sprint, kind) {
  if (!efcVmPosesOn() || kind === 'pistol') { EFC_VM_RUN.t = 0; EFC_VM_RUN.k = 0; return null; }
  const k = efcVmRunWeight(dt, S, ads, sprint);
  return k > 0.001 ? EFC_VM_POSES.run.map((v) => v * k) : null;
}
