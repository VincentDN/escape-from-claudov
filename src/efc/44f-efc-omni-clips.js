/* Authored keyframes use the decoded animation channels: metres, radians and unit quaternions. */
const EFC_OMNI_CHANNEL_COUNT = 31;
const EFC_OMNI_CLIPS = window.SOCLE?.omniClips || [];

function efcOmniRestChannels() {
  const rest = soldierRest().J;
  return [...rest[J_PEL].toArray(), 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1,
    ...rest[J_FTL].toArray(), ...rest[J_FTR].toArray(), 0, 0, 0, 0, -0.06, -0.1, -1, 0.06, -0.1, -1];
}

function efcOmniReadChannels(ch, out) {
  out.pel.fromArray(ch, 0); out.qP.fromArray(ch, 3).normalize();
  out.qT.fromArray(ch, 7).normalize(); out.qH.fromArray(ch, 11).normalize();
  out.ft[0].fromArray(ch, 15); out.ft[1].fromArray(ch, 18);
  out.fp[0] = ch[21]; out.fp[1] = ch[22]; out.fy[0] = ch[23]; out.fy[1] = ch[24];
  out.kn[0].fromArray(ch, 25); out.kn[1].fromArray(ch, 28);
  return out;
}

function efcOmniClipFrames(clip, time) {
  const keys = clip.keys;
  const i = keys.findIndex(key => key.t >= time);
  const right = keys[i < 0 ? keys.length - 1 : i];
  const left = i <= 0 ? right : keys[i - 1];
  return { left, right, weight: left === right ? 0 : (time - left.t) / (right.t - left.t) };
}

function efcOmniClipMirror(ch) {
  const mirrorX = (i) => [-ch[i], ch[i + 1], ch[i + 2]];
  const mirrorQ = (i) => [ch[i], -ch[i + 1], -ch[i + 2], ch[i + 3]];
  return [...mirrorX(0), ...mirrorQ(3), ...mirrorQ(7), ...mirrorQ(11), ...mirrorX(18), ...mirrorX(15),
    ch[22], ch[21], -ch[24], -ch[23], ...mirrorX(28), ...mirrorX(25)];
}

function efcOmniClipParse(text) {
  const clip = JSON.parse(text);
  if (!clip || typeof clip.id !== 'string' || !clip.id.trim() || typeof clip.loop !== 'boolean' ||
      !Number.isFinite(clip.length) || clip.length <= 0 || !Array.isArray(clip.events) ||
      !Array.isArray(clip.keys) || clip.keys.length === 0) throw new Error('Invalid clip header');
  let last = -1;
  for (const key of clip.keys) {
    if (!key || !Number.isFinite(key.t) || key.t < 0 || key.t > clip.length || key.t <= last ||
        !Array.isArray(key.ch) || key.ch.length !== EFC_OMNI_CHANNEL_COUNT || !key.ch.every(Number.isFinite)) {
      throw new Error('Keyframes need 31 numeric channels and strictly increasing times within the clip');
    }
    last = key.t;
  }
  return { id: clip.id, length: clip.length, loop: clip.loop, keys: clip.keys.map(({t, ch}) => ({t, ch})), events: clip.events };
}
