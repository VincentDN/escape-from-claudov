/* Local body animation for the non-dive phases. Sprint contacts are held in world space. */
const EFC_OMNI_STEP_LENGTH = 2.125;
const EFC_OMNI_STEP_CONTACT = 0.32;
let efcOmniMoveLibrary;

function efcOmniMoveClipChoice(entity, state) {
  const rise = entity.efcDiveLanding?.rise;
  if (rise) return { id: 'getup_fast', time: rise.t };
  const phase = efcOmniPhase(entity);
  if (!phase || phase.move === 'dive') return null;
  if (state.rise) return state.rise;
  const bearing = entity.isRemote ? phase.dir : efcOmniDirection(entity);
  if (phase.move === 'slide') {
    const id = phase.phase === 'enter' ? 'slide_enter' : phase.phase === 'exit' ? 'slide_exit' : 'slide_loop';
    return { id, time: phase.t, yaw: -bearing };
  }
  const traversal = entity.efcTraversal?.kind ?? (phase.move === 'mantle' || phase.move === 'vault' ? phase.move : null);
  if (traversal) return { id: traversal, time: phase.t };
  if (!entity.sprinting || hyp(entity.vel.x, entity.vel.z) < 2.5) return null;
  if (entity.efcTactical > 0 || phase.move === 'tactical') return { id: 'tactical_sprint', gait: true, yaw: -bearing };
  const dir = entity.isRemote ? Math.abs(bearing) : efcOmniInputAngle(entity.input);
  const side = Math.sign(entity.isRemote ? bearing : entity.input.mx);
  if (dir <= Math.PI / 4) return null;
  if (dir >= Math.PI * 0.75) return { id: 'sprint_back', gait: true, legsOnly: true, yaw: Math.PI - bearing };
  return { id: side > 0 ? 'sprint_right' : 'sprint_left', gait: true, legsOnly: true, yaw: side * Math.PI / 2 - bearing };
}

function efcOmniSprintContacts(entity, state, pose, bodyYaw, cycle, dt) {
  const base = entity.pos, local = state.footLocal;
  for (let i = 0; i < 2; i++) {
    const contact = state.contacts[i], t = (cycle + i * 0.5) % 1;
    if (t >= EFC_OMNI_STEP_CONTACT && !contact.on) continue;
    if (!contact.on) {
      contact.target.copy(pose.ft[i]).applyAxisAngle(UP, bodyYaw).add(base);
      contact.target.y = groundHeight(contact.target.x, contact.target.z, contact.target.y + 0.32, 0.09) + 0.09;
    }
    local.copy(contact.target).sub(base).applyAxisAngle(UP, -bodyYaw);
    contact.on = t < EFC_OMNI_STEP_CONTACT;
    // Soften the first two frames of swing after releasing a contact.
    const weight = contact.on ? 1 : 1 - smoothstep(EFC_OMNI_STEP_CONTACT, EFC_OMNI_STEP_CONTACT + dt * 2, t);
    pose.ft[i].lerp(local, weight);
  }
}

function efcOmniMovePose(entity, bodyYaw, dt) {
  if (!efcOmniVisualActor(entity) || !efcRaidMode()) return null;
  const state = entity.model.efcMoveAnimation ??= {
    id: null, a: animSmp(), b: animSmp(), target: animSmp(), previous: animSmp(), pose: animSmp(),
    footLocal: new V3(), contacts: Array.from({ length: 2 }, () => ({ on: false, target: new V3() })),
    cycle: 0, lastPos: entity.pos.clone(),
  };
  if (!entity.efcProne && state.wasProne && !state.wasFast && entity.onGround) {
    state.rise = { id: state.wasBack ? 'getup_supine' : 'getup_prone', time: 0 };
  }
  state.wasProne = !!entity.efcProne;
  state.wasBack = !!entity.efcProneTurn?.onBack;
  state.wasFast = !!entity.efcDiveLanding?.rise;
  if (state.rise) {
    state.rise.time += dt;
    const duration = efcOmniTune('getup', state.rise.id === 'getup_supine' ? 'supine' : 'prone');
    if (entity.efcProne || state.rise.time >= duration) state.rise = null;
  }
  const choice = efcOmniMoveClipChoice(entity, state);
  const distance = hyp(entity.pos.x - state.lastPos.x, entity.pos.z - state.lastPos.z);
  state.lastPos.copy(entity.pos);
  if (!choice) { state.id = null; return null; }
  efcOmniMoveLibrary ??= new Map(EFC_OMNI_CLIPS.map(clip => [clip.id, clip]));
  const clip = efcOmniMoveLibrary.get(choice.id);
  if (!clip) return null;
  if (state.id !== choice.id) {
    state.elapsed = state.id ? 0 : EFC_OMNI_CLIP_BLEND;
    animMix(state.pose, state.pose, 0, state.previous);
    for (const contact of state.contacts) contact.on = false;
    if (!state.id || !choice.gait) state.cycle = 0;
    state.id = choice.id;
  }
  state.cycle = (state.cycle + distance / EFC_OMNI_STEP_LENGTH) % 1;
  const time = choice.gait ? state.cycle * clip.length : clip.loop ? choice.time % clip.length : Math.min(choice.time, clip.length);
  const frames = efcOmniClipFrames(clip, time);
  animMix(efcOmniReadChannels(frames.left.ch, state.a), efcOmniReadChannels(frames.right.ch, state.b), frames.weight, state.target);
  if (choice.yaw) {
    animYaw(state.target, choice.yaw);
    for (let i = 0; i < 2; i++) state.target.fy[i] += choice.yaw;
  }
  if (choice.gait) efcOmniSprintContacts(entity, state, state.target, bodyYaw, state.cycle, dt);
  state.elapsed = Math.min(state.elapsed + dt, EFC_OMNI_CLIP_BLEND);
  animMix(state.previous, state.target, smoothstep(0, EFC_OMNI_CLIP_BLEND, state.elapsed), state.pose);
  state.legsOnly = !!choice.legsOnly;
  return state;
}
