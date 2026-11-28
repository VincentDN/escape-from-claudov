/* View-space offsets applied before the weapon's grip solver. */
const EFC_OMNI_VIEW = {
  prone: [-0.025, -0.032, -0.100, -0.035, -0.05, 0.09],
  supine: [-0.065, 0.018, -0.140, 0.10, 0.64, 0.27],
  sprint: [0.018, -0.014, -0.085, -0.15, 0.24, 0],
  tactical: [-0.015, 0.038, -0.022, 0.44, 0.40, 0.20],
  slide: [0.027, -0.027, -0.083, -0.075, -0.10, 0.29],
  flight: [-0.020, 0.048, -0.015, 0.024, -0.020, -0.045],
  impact: [0.006, -0.065, -0.050, -0.22, 0.015, 0.055],
};

function efcOmniViewPose(entity, offsets, dt) {
  if (!entity.isPlayer || !efcRaidMode()) {
    offsets.fill(0);
    return;
  }

  const phase = efcOmniPhase(entity);
  const landing = entity.efcDiveLanding, turn = entity.efcProneTurn;
  const flight = efcOmniInFlight(entity);
  const prone = entity.onGround && entity.efcProne;
  const sliding = entity.slideT > 0 || phase?.move === 'slide';
  const sprinting = entity.sprinting || entity.efcGroundDive?.phase === 'anticipation';
  const hold = flight ? 'flight' : prone ? (turn?.onBack ? 'supine' : 'prone') :
    sliding ? 'slide' : sprinting ? (entity.efcTactical > 0 ? 'tactical' : 'sprint') : null;
  const pose = EFC_OMNI_VIEW[hold];
  let weight = 1, x = 0, y = 0, yaw = 0, roll = 0;
  if (prone) {
    // Face the body while prone and the opposite direction while supine.
    const bearing = (turn?.bodyYaw ?? entity.yaw) - entity.yaw + (turn?.onBack ? Math.PI : 0);
    const side = turn?.side || 0;
    x = side * 0.045;
    y = -Math.abs(side) * 0.01;
    yaw = clamp(Math.atan2(Math.sin(bearing), Math.cos(bearing)), -0.45, 0.45) * 0.35 - side * 0.12;
    roll = side * 0.38;
  } else if (hold === 'sprint') {
    const min = efcOmniTune('weapon', 'sprintCantMin'), max = efcOmniTune('weapon', 'sprintCantMax');
    roll = lerp(min, max, clamp(hyp(entity.vel.x, entity.vel.z) / 9, 0, 1)) * Math.PI / 180;
  } else if (hold === 'slide' && phase?.phase === 'exit') {
    weight = 1 - smoothstep(0, efcOmniTune('slide', 'exit'), phase.t);
  }
  const adjustment = [x, y, 0, 0, yaw, roll];
  const recovery = efcOmniTune('weapon', 'impactRecovery');
  const impact = prone && landing && !landing.rise ?
    1 - smoothstep(0, recovery, landing.t) : 0;

  for (let i = 0; i < offsets.length; i++) {
    const target = (pose ? pose[i] + adjustment[i] : 0) * weight + EFC_OMNI_VIEW.impact[i] * impact;
    const next = damp(offsets[i], target, impact > 0 ? 32 : 14, dt);
    offsets[i] = Math.abs(next - target) < 1e-4 ? target : next;
  }
}
