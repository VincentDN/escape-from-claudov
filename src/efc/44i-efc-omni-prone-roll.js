/* Roll the lower body around a stable weapon line while keeping both feet at ground height. */
const EFC_OMNI_ROLL_DURATION = 0.34;
const EFC_OMNI_ROLL_PIVOT = new V3(0.055, 0, -0.20);
let efcOmniRollLibrary;

function efcOmniRollAdvance(entity, turn, bearing, dt) {
  if (turn.onBack) turn.rollSide ??= Math.sign(bearing) || 1;
  if (!turn.onBack && Math.abs(turn.rollAngle || 0) < 0.03) turn.rollSide = null;
  const goal = (turn.onBack ? (turn.rollSide || 1) * Math.PI : 0) + turn.side * Math.PI / 2;
  const landing = entity.efcDiveLanding;
  if (turn.rollAngle == null || (landing && landing.t < efcOmniTune('dive', 'impact'))) {
    turn.rollAngle = goal;
    return;
  }
  const max = Math.PI * dt / EFC_OMNI_ROLL_DURATION;
  turn.rollAngle += clamp(angDiff(turn.rollAngle, goal), -max, max);
  turn.rollAngle = angDiff(0, turn.rollAngle);
}

function efcOmniProneRollPose(entity, bodyYaw) {
  const turn = entity.efcProneTurn;
  if (!efcOmniVisualActor(entity) || !entity.efcProne || !turn || !efcRaidMode()) return null;
  efcOmniRollLibrary ??= new Map(EFC_OMNI_CLIPS.filter(clip => clip.id.startsWith('prone_roll_')).map(clip => [clip.id, clip]));
  const roll = turn.rollAngle ?? 0;
  const clip = efcOmniRollLibrary.get(roll < 0 ? 'prone_roll_left' : 'prone_roll_right');
  if (!clip) return null;
  const sample = entity.model.efcProneRollPose ??= { a: animSmp(), b: animSmp(), out: animSmp(), pivot: new V3() };
  const frames = efcOmniClipFrames(clip, Math.abs(roll) / Math.PI * clip.length);
  const out = animMix(efcOmniReadChannels(frames.left.ch, sample.a), efcOmniReadChannels(frames.right.ch, sample.b), frames.weight, sample.out);
  const yaw = angDiff(bodyYaw, turn.bodyYaw);
  animYaw(out, yaw);
  const pivotOffset = sample.pivot.copy(EFC_OMNI_ROLL_PIVOT).applyAxisAngle(UP, yaw).negate().add(EFC_OMNI_ROLL_PIVOT);
  out.pel.add(pivotOffset);
  for (let i = 0; i < 2; i++) {
    out.ft[i].add(pivotOffset);
    out.fy[i] += yaw;
  }
  return out;
}
