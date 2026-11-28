/* The room sends movement, phase, a 60 Hz clock and direction in milliradians. */
const EFC_OMNI_NET_MOVES = ['stand', 'crouch', 'sprint', 'tactical', 'slide', 'dive', 'prone', 'supine', 'side', 'getup', 'mantle', 'vault', 'air'];
const EFC_OMNI_NET_PHASES = ['loop', 'enter', 'glide', 'exit', 'anticipation', 'launch', 'flight', 'impact', 'settle', 'fast'];
const EFC_OMNI_NET_STEPS = 60;
const EFC_OMNI_NET_MAX_TICKS = 3600;

function efcOmniNetPublish(entity) {
  const state = efcOmniPhase(entity);
  if (!state) return null;
  const move = EFC_OMNI_NET_MOVES.indexOf(state.move), phase = EFC_OMNI_NET_PHASES.indexOf(state.phase);
  if (move < 0 || phase < 0) return null;
  const dir = state.move === 'dive' ? entity.efcDiveDir ?? entity.efcDiveLanding?.dir ?? state.dir : efcOmniDirection(entity);
  return [move, phase, Math.round(clamp(state.t * EFC_OMNI_NET_STEPS, 0, EFC_OMNI_NET_MAX_TICKS)), Math.round(dir * 1000)];
}

function efcOmniNetDecode(packet) {
  if (!Array.isArray(packet) || packet.length !== 4) return null;
  const [move, phase, elapsed, direction] = packet;
  if (![move, phase, elapsed, direction].every(Number.isInteger)) return null;
  if (!EFC_OMNI_NET_MOVES[move] || !EFC_OMNI_NET_PHASES[phase] ||
      elapsed < 0 || elapsed > EFC_OMNI_NET_MAX_TICKS || Math.abs(direction) > 3142) return null;
  return { move: EFC_OMNI_NET_MOVES[move], phase: EFC_OMNI_NET_PHASES[phase],
    t: elapsed / EFC_OMNI_NET_STEPS, dir: direction / 1000 };
}

function efcOmniVisualActor(entity) {
  return entity.isPlayer || (entity.isRemote && entity.remoteBot === false && !!entity.net?.omni);
}

function efcOmniNetApply(entity, packet) {
  const net = entity.net, prior = net.omni, state = efcOmniNetDecode(packet);
  net.omni = state;
  if (!state) {
    if (prior) {
      entity.onGround = true;
      entity.efcDiving = false;
      entity.efcGroundDive = entity.efcDiveLanding = null;
      entity.efcDiveYaw = entity.efcDiveDir = null;
    }
    return;
  }

  const dive = state.move === 'dive', { phase, dir } = state;
  const airborne = dive && (phase === 'launch' || phase === 'flight');
  const landing = dive && (phase === 'impact' || phase === 'settle');
  const priorLanding = prior?.phase === 'impact' || prior?.phase === 'settle';
  const newDive = prior?.move !== 'dive' || (priorLanding && !landing);
  if (dive && newDive) {
    net.omniLaunchYaw = net.yaw - dir;
    net.omniSide = 0;
  }
  if (airborne && prior?.phase === 'anticipation') net.omniLaunchYaw = net.yaw - dir;
  entity.onGround = !airborne && state.move !== 'air';
  entity.efcDiving = airborne;
  entity.efcDiveYaw = airborne ? net.omniLaunchYaw : null;
  entity.efcDiveDir = airborne ? dir : null;
  if (dive && (phase === 'anticipation' || phase === 'launch')) entity.efcGroundDive = { phase, dir };
  else if (!airborne || newDive) entity.efcGroundDive = null;

  if (landing) {
    net.omniSide ||= entity.efcProneTurn?.side || 0;
    entity.efcDiveLanding = { side: net.omniSide, dir, t: state.t + (phase === 'settle' ? efcOmniTune('dive', 'impact') : 0) };
  } else if (state.move === 'getup') entity.efcDiveLanding = { rise: { t: state.t } };
  else entity.efcDiveLanding = null;
}

function efcOmniRemotePhase(entity) {
  const state = entity.net?.omni;
  return state && { ...state, t: state.t + clamp(MATCH.time - entity.net.at, 0, 0.15) };
}

function efcOmniNetPoseTick(entity, dt, age) {
  const state = entity.net.omni;
  if (!state) return;
  const landing = entity.efcDiveLanding, turn = entity.efcProneTurn;
  if (landing?.rise) landing.rise.t = state.t + Math.min(age, 0.15);
  else if (landing) landing.t = state.t + Math.min(age, 0.15) + (state.phase === 'settle' ? efcOmniTune('dive', 'impact') : 0);
  if (turn) efcOmniRollAdvance(entity, turn, angDiff(turn.bodyYaw, entity.yaw), dt);
}
