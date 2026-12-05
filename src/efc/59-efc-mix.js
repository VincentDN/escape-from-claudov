/* C21-9: the player's mix in raids. Body-mic colour: the player's own shots pass a band-pass (90 Hz to 9 kHz) like a small
   body-worn microphone, on top of the engine's existing duck of the world after each shot (duckMix). Ear damage: only an
   explosion close to the listener rings the ears (owner, 5 Dec 2026: gunfire, even a rifle indoors, never does). A blast
   within 14 m (scaled by its size, indoors counts as 1.5 times closer) dulls the world and weapon buses (-12 dB shelf at
   4 kHz) and plays a thin ringing tone (3.5 to 6 kHz, -24 dB) for 3 to 8 s, longer the closer it was. More blasts extend
   it, never louder. The exposure meter and its shot dose (efcMixDose) remain for the log only. Settings in Audio: Body-mic colour, Ear ringing.
   The engine's master limiter (-1.5 dBFS, src/05-audio.js) stays the last node. The HDR window is in 65-efc-hdr.js. */
Settings.efcBodyMic ??= true;
Settings.efcEarRing ??= true;
Settings.efcCries ??= true;
Settings.efcSpaces ??= true;
const EFC_MIX = { nodes: null, exp: 0, ring: null, ringUntil: 0, seen: new WeakSet(), log: [], limit: 8, decay: 1, bm: null, blastR: 14 };

/* Our nodes, spliced in once per audio context: fpBus -> hp -> lp -> AU.wpn, and AU.world -> shelf -> AU.master */
function efcMixNodes() {
  if (EFC_MIX.nodes && EFC_MIX.nodes.ctx === AU.ctx) return EFC_MIX.nodes;
  if (!AU.ctx || !AU.fpBus || !AU.world) return null;
  const ctx = AU.ctx, f = (type, hz, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz; if (q) n.Q.value = q; return n; };
  const hp = f('highpass', 20, 0.7), lp = f('lowpass', 20000, 0.7), shelf = f('highshelf', 4000);
  AU.fpBus.disconnect(); AU.fpBus.connect(hp); hp.connect(lp); lp.connect(AU.wpn);
  AU.world.disconnect(); AU.world.connect(shelf); shelf.connect(AU.master);
  EFC_MIX.nodes = { ctx, hp, lp, shelf, wpnShelf: AU.wpn.gain.value };
  efcMixBodyMic();
  return EFC_MIX.nodes;
}

/* Body-mic colour on or off: the filters open fully when off */
function efcMixBodyMic() {
  const n = EFC_MIX.nodes; if (!n) return;
  const on = Settings.efcBodyMic !== false && efcRaidMode(), t = AU.ctx.currentTime;
  if (on === EFC_MIX.bm) return;
  EFC_MIX.bm = on;
  n.hp.frequency.setTargetAtTime(on ? 90 : 20, t, 0.05); n.lp.frequency.setTargetAtTime(on ? 9000 : 20000, t, 0.05);
}

/* Exposure added by one shot heard at distance d (0 = the player's own), pure */
function efcMixDose(d, own, indoor, quiet) {
  if (quiet) return own ? 0.2 : 0;
  const base = own ? 1 : d < 3 ? 3 : d < 15 ? 1 - d / 15 : 0;
  return base * (indoor ? 2 : 1);
}

/* Muffle and ring: extend the current ring instead of stacking a louder one */
function efcMixDeafen(secs) {
  const n = EFC_MIX.nodes; if (!n || Settings.efcEarRing === false) return;
  const ctx = AU.ctx, t = ctx.currentTime, end = t + secs;
  for (const p of [n.shelf.gain, AU.wpn.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(-12, t, 0.03); p.setTargetAtTime(p === AU.wpn.gain ? n.wpnShelf : 0, end - secs * 0.4, secs * 0.15); }
  if (!EFC_MIX.ring || t > EFC_MIX.ringUntil) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = rand(3500, 6000); g.gain.value = 0;
    o.connect(g); g.connect(AU.hud); o.start(t);
    EFC_MIX.ring = { o, g };
    g.gain.setTargetAtTime(0.063, t, 0.05);
  }
  const { o, g } = EFC_MIX.ring;
  g.gain.cancelScheduledValues(t + 0.2); g.gain.setTargetAtTime(0, Math.max(t + 0.2, end - secs * 0.6), secs * 0.15);
  try { o.stop(end + 1); } catch (e) { /* stop already set earlier: the later stop wins */ }
  EFC_MIX.ringUntil = end;
  EFC_MIX.log.push({ secs: +secs.toFixed(1), exp: +EFC_MIX.exp.toFixed(1) });
  if (EFC_MIX.log.length > 20) EFC_MIX.log.shift();
}

efcOn('raid:begin', () => {
  EFC_MIX.exp = 0; EFC_MIX.log.length = 0; EFC_MIX.seen = new WeakSet();
  if (typeof soundEvents !== 'undefined') for (const ev of soundEvents) EFC_MIX.seen.add(ev); // shots from before the raid do not count
  if (AU.ready && efcMixNodes()) efcMixBodyMic();
});
/* Out of a raid the body-mic filters open again (checked from the menus' audio settings and each raid tick) */
function efcMixSettings() { if (EFC_MIX.nodes) efcMixBodyMic(); }

efcOn('tick', (dt) => {
  if (!AU.ready || typeof soundEvents === 'undefined' || !PL.ent) return;
  if (!efcMixNodes()) return;
  efcMixBodyMic();
  EFC_MIX.exp = Math.max(0, EFC_MIX.exp - dt * EFC_MIX.decay);
  const indoor = (AU.inside || 0) > 0.5, l = camera.position;
  let add = 0;
  for (let i = soundEvents.length - 1; i >= 0; i--) {
    const ev = soundEvents[i]; if (EFC_MIX.seen.has(ev)) break;
    EFC_MIX.seen.add(ev);
    const own = ev.who === PL.ent;
    add += efcMixDose(own ? 0 : ev.pos.distanceTo(l), own, indoor, ev.quiet);
  }
  if (!add) return;
  EFC_MIX.exp += add; // logged only: gunfire no longer rings the ears
});

/* An explosion at p of size k (explosionFx, src/04-fx.js): seconds of ringing for the listener at distance d, pure */
function efcMixBlastSecs(d, k, indoor) {
  const r = EFC_MIX.blastR * Math.sqrt(k) * (indoor ? 1.5 : 1);
  return d >= r ? 0 : clamp(3 + (1 - d / r) * 6, 3, 8);
}
function efcMixBlast(p, k) {
  if (!AU.ready || !efcRaidMode() || typeof camera === 'undefined' || !efcMixNodes()) return;
  const secs = efcMixBlastSecs(camera.position.distanceTo(p), k, (AU.inside || 0) > 0.5);
  if (secs) efcMixDeafen(secs);
}
