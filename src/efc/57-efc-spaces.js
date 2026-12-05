/* C21-8: spaces. A probe classifies where the listener stands into one of the six spaces of the C21 plan (small room,
   corridor, hall, low concrete room, street, open ground) from a ceiling probe and eight horizontal map rays, at most four
   times a second. In a raid, once our synthetic impulse responses (realism_space, tools/sfx/ir_synth.py) are decoded, the
   engine's two reverbs are re-pointed at the IRs of that space: the indoor reverb gets the room IR, the outdoor one the
   street or open-ground IR, crossfaded over 0.3 s on each change. The engine still decides the indoor/outdoor balance
   (AU.inside from VM.sky, src/05a-sfx.js); this file only decides what each side sounds like. Out of a raid, or before the
   pack is decoded, the engine reverbs are untouched. */
const EFC_SPACE = {
  ids: ['room_s', 'corridor', 'hall', 'concrete', 'urban', 'open'],
  probeT: 0, cur: null, inId: null, outId: null, slots: null, bufs: null, log: [],
};

function efcSpaceOn() {
  return typeof Settings === 'undefined' || Settings.efcSpaces !== false;
}

/* Classify a point. Returns { id, roof, walls: [8 distances], near, far }. Pure apart from the map queries. */
function efcSpaceAt(x, y, z) {
  const roofY = ceilingAbove(x, z, y, 0.4), roof = roofY < 98 ? roofY - y : null;
  const walls = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, h = rayWorld(x, y, z, Math.cos(a), 0, Math.sin(a), 60, 2);
    walls.push(h ? h.t : 60);
  }
  const sorted = walls.slice().sort((p, q) => p - q), near = sorted[0], far = sorted[7];
  return { id: efcSpaceClassify(roof, walls), roof, walls, near, far };
}

/* The plan's table (section 3.2) as rules; walls are 8 distances, opposite rays i and i+4 give a span */
function efcSpaceClassify(roof, walls) {
  const spans = [0, 1, 2, 3].map((i) => walls[i] + walls[i + 4]), lo = Math.min(...spans), hi = Math.max(...spans);
  const hits = walls.filter((d) => d < 59).length;
  if (roof === null) return hits >= 3 ? 'urban' : 'open';
  if (lo < 3.2 && hi > 8) return 'corridor';
  if (hi < 8) return 'room_s';
  if (lo > 12 || roof > 5) return 'hall';
  return roof < 3 ? 'concrete' : 'room_s';
}

/* Decoded IR buffer for a space, cut and faded by the engine's own sfxIR */
function efcSpaceBuf(id) {
  if (!EFC_SPACE.bufs) EFC_SPACE.bufs = new Map();
  if (!EFC_SPACE.bufs.has(id)) EFC_SPACE.bufs.set(id, sfxHas('ir_' + id) ? sfxIR('ir_' + id, 3.2) : null);
  return EFC_SPACE.bufs.get(id);
}

/* Take over the two engine convolvers once: each side becomes a slot whose output gain we can crossfade */
function efcSpaceSlots() {
  if (EFC_SPACE.slots) return EFC_SPACE.slots;
  if (!AU.ctx || !AU.conv || !AU.verbReal) return null;
  const mk = (feed, conv) => {
    const g = AU.ctx.createGain(); conv.disconnect(); conv.connect(g); g.connect(AU.wpnG);
    return { feed, conv, g, id: null };
  };
  EFC_SPACE.slots = { out: mk(AU.verbOutG, AU.conv), in: AU.convIn ? mk(AU.verbInG, AU.convIn) : null };
  return EFC_SPACE.slots;
}

/* Crossfade one side to a new IR: a fresh convolver fades in, the old one fades out and is disconnected */
function efcSpaceSwap(slot, id) {
  const buf = efcSpaceBuf(id); if (!buf || slot.id === id) return;
  const ctx = AU.ctx, t = ctx.currentTime, c = ctx.createConvolver(), g = ctx.createGain();
  c.buffer = buf; g.gain.value = 0; slot.feed.connect(c); c.connect(g); g.connect(AU.wpnG);
  g.gain.setTargetAtTime(1, t, 0.1); slot.g.gain.setTargetAtTime(0, t, 0.1);
  const old = slot;
  setTimeout(() => { try { old.feed.disconnect(old.conv); old.conv.disconnect(); old.g.disconnect(); } catch (e) { /* already gone */ } }, 900);
  Object.assign(slot, { conv: c, g, id });
}

function efcSpaceApply(id) {
  const s = efcSpaceSlots(); if (!s) return;
  const indoor = id !== 'urban' && id !== 'open';
  if (indoor && s.in) efcSpaceSwap(s.in, id);
  if (!indoor) efcSpaceSwap(s.out, id);
  else if (!s.out.id) efcSpaceSwap(s.out, 'urban'); // first room of the raid: the street IR still waits outside
}

efcOn('raid:begin', () => {
  EFC_SPACE.cur = null; EFC_SPACE.probeT = 0; EFC_SPACE.log.length = 0;
  if (typeof sfxLoad === 'function') sfxLoad('realism_space');
});

efcOn('tick', (dt) => {
  if (!AU.ready || !efcSpaceOn() || typeof camera === 'undefined') return;
  EFC_SPACE.probeT -= dt; if (EFC_SPACE.probeT > 0) return;
  EFC_SPACE.probeT = 0.25;
  const p = camera.position, sp = efcSpaceAt(p.x, p.y, p.z);
  EFC_SPACE.last = sp;
  if (sp.id === EFC_SPACE.cur) return;
  EFC_SPACE.cur = sp.id;
  EFC_SPACE.log.push({ id: sp.id, roof: sp.roof === null ? null : +sp.roof.toFixed(1), near: +sp.near.toFixed(1), far: +sp.far.toFixed(1) });
  if (EFC_SPACE.log.length > 50) EFC_SPACE.log.shift();
  if (sfxReady('realism_space') && AU.ctx.sampleRate === (SFX.bank.get('ir_open') || [{ b: {} }])[0].b.sampleRate) efcSpaceApply(sp.id);
});

/* Occlusion (plan section 3.3): walls between the listener and a shot, counted along one map ray each time a shot plays,
   cached per shooter for 250 ms. One wall: -8 dB and a 1.2 kHz low-pass; two or more: -14 dB and 500 Hz. */
const EFC_OCCL = { cache: new WeakMap(), ttl: 0.25, log: [] };
function efcSpaceWalls(from, to, max = 3) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, d = Math.hypot(dx, dy, dz);
  if (d < 0.5) return 0;
  const ux = dx / d, uy = dy / d, uz = dz / d;
  let n = 0, s = 0;
  while (n < max) {
    const h = rayWorld(from.x + ux * s, from.y + uy * s, from.z + uz * s, ux, uy, uz, d - s - 0.3, 2);
    if (!h) break;
    n++; s += h.t + 0.6; // step through the wall (walls are rarely thicker than half a metre)
    if (s >= d - 0.3) break;
  }
  return n;
}
function efcGunOcclude(pos, who, dst) {
  if (!efcRaidMode() || !efcSpaceOn() || !AU.ctx) return dst;
  const now = AU.ctx.currentTime, key = who && typeof who === 'object' ? who : null;
  let c = key && EFC_OCCL.cache.get(key);
  if (!c || now - c.t > EFC_OCCL.ttl) { c = { n: efcSpaceWalls(camera.position, pos), t: now }; if (key) EFC_OCCL.cache.set(key, c); }
  EFC_OCCL.log.push(c.n); if (EFC_OCCL.log.length > 40) EFC_OCCL.log.shift();
  if (!c.n) return dst;
  const f = AU.ctx.createBiquadFilter(), g = AU.ctx.createGain();
  f.type = 'lowpass'; f.frequency.value = c.n === 1 ? 1200 : 500; f.Q.value = 0.5;
  g.gain.value = c.n === 1 ? 0.4 : 0.2;
  f.connect(g); g.connect(dst);
  return f;
}
