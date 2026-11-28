/* Raid dive clips use the decoded soldier channels and leave arm IK to poseSoldier. */
const EFC_OMNI_CLIP_BLEND = 0.06;
let efcOmniDiveLibrary;

function efcOmniDiveClipChoice(entity) {
  const phase = efcOmniPhase(entity);
  const landing = entity.efcDiveLanding;
  if (landing && !landing.rise && entity.efcProne && landing.t < efcOmniTune('dive', 'impact') + efcOmniTune('dive', 'settle')) {
    const turn = entity.efcProneTurn;
    const id = turn?.onBack ? 'dive_land_supine' :
      landing.side < 0 ? 'dive_land_side_left' : landing.side > 0 ? 'dive_land_side_right' : 'dive_land_prone';
    return { id, time: landing.t, yaw: turn?.onBack ? (turn.bodyYaw - Math.PI) : (turn?.bodyYaw ?? entity.yaw) };
  }
  if (!phase || phase.move !== 'dive' || (!entity.efcDiving && phase.phase !== 'anticipation')) return null;
  if (phase.phase === 'anticipation' && !entity.efcGroundDive) return null;
  if (phase.phase === 'anticipation') return { id: 'dive_anticipate', time: phase.t, yaw: entity.yaw };
  const dir = entity.efcDiveDir ?? phase.dir, angle = Math.abs(dir);
  const yaw = (entity.efcDiveYaw ?? entity.yaw) + dir;
  if (phase.phase === 'launch' && angle <= Math.PI / 4) return { id: 'dive_launch', time: phase.t, yaw };
  const suffix = angle > 2 * Math.PI / 3 ? 'back' : angle <= Math.PI / 4 ? 'fwd' : dir > 0 ? 'right' : 'left';
  const time = phase.phase === 'launch' ? phase.t : phase.t + (entity.efcGroundDive && suffix !== 'fwd' ? efcOmniTune('dive', 'launch') : 0);
  return { id: 'dive_air_' + suffix, time, yaw };
}

function efcOmniDivePose(entity, bodyYaw, dt) {
  if (!efcOmniVisualActor(entity)) return null;
  const choice = efcOmniDiveClipChoice(entity);
  const model = entity.model;
  if (!choice) { model.efcDiveAnimation = null; return null; }
  efcOmniDiveLibrary ??= new Map(EFC_OMNI_CLIPS.map(clip => [clip.id, clip]));
  const clip = efcOmniDiveLibrary.get(choice.id);
  if (!clip) return null;
  const state = model.efcDiveAnimation ??= {
    id: null, a: animSmp(), b: animSmp(), target: animSmp(), previous: animSmp(), output: animSmp(),
  };
  const frames = efcOmniClipFrames(clip, Math.min(choice.time, clip.length));
  animMix(efcOmniReadChannels(frames.left.ch, state.a), efcOmniReadChannels(frames.right.ch, state.b), frames.weight, state.target);
  const targetYaw = angDiff(bodyYaw, choice.yaw);
  animYaw(state.target, targetYaw);
  // Foot yaw is relative to the solver basis, unlike the knee poles which stay relative to the hips.
  for (let i = 0; i < 2; i++) state.target.fy[i] += targetYaw;
  if (state.id !== choice.id) {
    state.elapsed = state.id ? 0 : EFC_OMNI_CLIP_BLEND;
    if (state.id) {
      animMix(state.output, state.output, 0, state.previous);
      const delta = angDiff(bodyYaw, state.yaw);
      animYaw(state.previous, delta);
      for (let i = 0; i < 2; i++) state.previous.fy[i] += delta;
    }
    state.previousYaw = bodyYaw;
    state.id = choice.id;
  }
  state.elapsed = Math.min(state.elapsed + dt, EFC_OMNI_CLIP_BLEND);
  const delta = angDiff(bodyYaw, state.previousYaw);
  if (state.elapsed < EFC_OMNI_CLIP_BLEND && delta) {
    animYaw(state.previous, delta);
    for (let i = 0; i < 2; i++) state.previous.fy[i] += delta;
    state.previousYaw = bodyYaw;
  }
  state.yaw = bodyYaw;
  return animMix(state.previous, state.target, smoothstep(0, EFC_OMNI_CLIP_BLEND, state.elapsed), state.output);
}
