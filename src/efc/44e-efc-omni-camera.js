/* C18 first-person motion, sampled from the movement phase clock. */
const EFC_OMNI_REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)');

function efcOmniCameraPose(entity, reduced = EFC_OMNI_REDUCED_MOTION.matches) {
  const phase = efcOmniPhase(entity);
  if (!phase) return null;
  const dive = entity.efcGroundDive, landing = entity.efcDiveLanding;
  const tune = (key) => efcOmniTune('camera', key);
  const radians = Math.PI / 180;
  const active = phase.move === 'slide' || phase.move === 'dive' || entity.slideT > 0 || entity.efcDiving || dive?.phase === 'anticipation';
  const pose = { reduced, active, eye: entity.eyeH, height: 0, pitch: 0, roll: 0, fov: 0, shake: 0 };

  if (reduced) {
    pose.eye = entity.onGround && entity.efcProne ? EFC_PRONE.eye :
      entity.slideT > 0 ? 0.85 : entity.crouch ? 1.1 : 1.62;
    if (dive?.phase === 'anticipation') pose.height = -tune('anticipationDrop');
    return pose;
  }

  if (dive?.phase === 'anticipation') {
    const weight = smoothstep(0, efcOmniTune('dive', 'anticipation'), dive.t);
    pose.height = -tune('anticipationDrop') * weight;
    pose.pitch = -tune('anticipationPitch') * radians * weight;
  } else if (efcOmniInFlight(entity)) {
    const launch = efcOmniTune('dive', 'launch');
    const flightTime = phase.move === 'dive' && phase.phase === 'flight' ? phase.t : 0;
    const elapsed = dive?.phase === 'launch' ? dive.t : (dive ? launch : 0) + flightTime;
    const weight = smoothstep(0, launch, elapsed);
    const dir = entity.efcDiveDir ?? phase.dir;
    pose.roll = -Math.sin(dir) * tune('sideRoll') * radians * weight;
    pose.pitch = Math.max(0, -Math.cos(dir)) * tune('backPitch') * radians * weight;
    const fovTime = tune('launchFovTime');
    pose.fov = tune('launchFov') * (1 - smoothstep(fovTime * 0.3, fovTime, elapsed));
    if (dive?.phase === 'launch' && dive.anticipated) {
      pose.height = -tune('anticipationDrop') * (1 - weight);
      pose.pitch -= tune('anticipationPitch') * radians * (1 - weight);
    }
  } else if (landing && !landing.rise) {
    const impact = efcOmniTune('dive', 'impact'), settle = efcOmniTune('dive', 'settle');
    const drop = smoothstep(0, impact * 0.25, landing.t) * (1 - smoothstep(impact * 0.25, impact + settle, landing.t));
    pose.height = -tune('impactDrop') * drop;
    pose.roll = -Math.sin(landing.dir) * tune('sideRoll') * radians * (1 - smoothstep(0, impact + settle, landing.t));
    pose.shake = tune('impactShake') * (1 - smoothstep(0, impact, landing.t));
  } else if (phase.move === 'slide' || entity.slideT > 0) {
    const exiting = phase.phase === 'exit' || entity.slideT <= 0;
    const exitTime = phase.phase === 'exit' ? phase.t : 0;
    const weight = exiting ? 1 - smoothstep(0, efcOmniTune('slide', 'exit'), exitTime) :
      phase.phase === 'glide' ? 1 : smoothstep(0, efcOmniTune('slide', 'enter'), phase.move === 'slide' ? phase.t : 0);
    const dir = phase.move === 'slide' ? phase.dir : efcOmniDirection(entity);
    pose.roll = -Math.sin(dir) * tune('slideRoll') * radians * weight;
    pose.fov = tune('slideFov') * weight;
  }
  return pose;
}
