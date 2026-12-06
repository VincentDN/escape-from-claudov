/* Developer slow-mo (owner, 6 Dec 2026): turned on in the hidden developer menu, then Caps Lock toggles it in a raid. The world runs at
   40 % speed (a 60 % slow-down), eased in and out over 0.35 s. Online the host decides and replicates it, so it slows the world for
   everyone (any player with the feature on may ask the host; NET_PROTO 18 keeps older builds out of the lobby). Sound: new sounds play
   20 % lower and longer, and the whole mix passes a crisp chain (mud cut under 120 Hz and at 250 Hz, +5 dB bite at 3.5 kHz, +4 dB air
   above 8 kHz, a fast compressor for punch) with a clean sub heartbeat; a short whoosh marks the way in and out. Screen: a cold tint and
   vignette with chromatic edges, slow scanlines and a SLOW-MO tag; reduced motion keeps the tint and drops the movement.
   The engine calls the service 'time:scale' from matchTick (src/09-game.js) and exposes its master limiter as AU.lim (src/05-audio.js). */
const EFC_SLOWMO = {
  allowed: false, on: false, by: '', scale: 1, factor: 0.4, ramp: 0.35, rate: 0.8, key: 'CapsLock',
  beat: 0, beatGap: 0.95, resend: 0, nodes: null, el: null, tag: null,
};

/* ---------- Time ---------- */
/* Called once per world step with the real step; returns the multiplier for that step and advances the ease */
function efcSlowmoScale(dt) {
  const S = EFC_SLOWMO, target = S.on ? S.factor : 1, step = dt / S.ramp * (1 - S.factor);
  S.scale = S.scale > target ? Math.max(target, S.scale - step) : Math.min(target, S.scale + step);
  if (S.on) {
    if ((S.beat -= dt) <= 0) { S.beat = S.beatGap; efcSlowmoHeart(); }
    if (MATCH.online && efcIsHost() && (S.resend -= dt) <= 0) { S.resend = 2; efcNetToAll('slowmo', { on: true, by: S.by }); } // late joiners, lost packets
  }
  efcSlowmoView();
  return S.scale;
}
efcProvide('time:scale', efcSlowmoScale);

/* ---------- Network: clients ask, the host decides and tells everyone, itself included ---------- */
function efcSlowmoAsk(on) { efcNetToHost('slowmo:req', { on: !!on }); }
efcNetOnHost('slowmo:req', (d, from) => {
  if (!efcRaidLive() || MATCH.state === 'finish') return;
  const pl = MATCH.online && NET.players ? NET.players.get(from) : null;
  efcSlowmoSend(!!(d && d.on), String((pl && pl.nick) || (from === efcMyId() ? NET.nick || '' : '')).slice(0, 24));
});
function efcSlowmoSend(on, by) { EFC_SLOWMO.resend = 2; efcNetToAll('slowmo', { on, by: on ? by : '' }); }
efcNetOnClient('slowmo', (d) => efcSlowmoApply(!!(d && d.on), d && typeof d.by === 'string' ? d.by.slice(0, 24) : ''));

function efcSlowmoApply(on, by) {
  const S = EFC_SLOWMO;
  S.by = by || '';
  if (S.tag) S.tag.dataset.by = MATCH.online && S.by ? S.by : '';
  if (S.on === on) return;
  S.on = on; S.beat = 0.25;
  efcSlowmoMix(on);
}
function efcSlowmoReset() {
  EFC_SLOWMO.scale = 1;
  efcSlowmoApply(false, '');
  efcSlowmoView();
}
efcOn('raid:begin', efcSlowmoReset);
efcOn('raid:over', () => { if (efcIsHost() && EFC_SLOWMO.on) efcSlowmoSend(false, ''); efcSlowmoReset(); });
efcOn('match:left', efcSlowmoReset);

/* Caps Lock in a live raid, once the developer menu turned the feature on */
addEventListener('keydown', (e) => {
  if (e.code !== EFC_SLOWMO.key || e.repeat || !EFC_SLOWMO.allowed) return;
  if (!efcRaidLive() || MATCH.state !== 'playing' || (typeof CHAT !== 'undefined' && CHAT.open)) return;
  e.preventDefault();
  efcSlowmoAsk(!EFC_SLOWMO.on);
}, true);
/* Kept for the tab's session: the shooting range and leaving a match reload the page (owner, 6 Dec: "does not work on the range") */
function efcSlowmoAllow(on) {
  EFC_SLOWMO.allowed = !!on;
  try { sessionStorage.setItem('efcDevSlowmo', on ? '1' : '0'); } catch (e) { /* storage unavailable */ }
  if (!on && EFC_SLOWMO.on && efcRaidLive()) efcSlowmoAsk(false);
}

/* ---------- Sound ---------- */
/* Spliced once per audio context after the engine's limiter: lim -> dry ----------------------> out -> safety -> speakers
                                                                  lim -> crisp chain -> wet ----/ */
function efcSlowmoNodes() {
  const S = EFC_SLOWMO;
  if (S.nodes && S.nodes.ctx === AU.ctx) return S.nodes;
  if (!AU.ctx || !AU.lim) return null;
  const ctx = AU.ctx, f = (type, hz, gain, q) => {
    const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.gain.value = gain; n.Q.value = q; return n;
  };
  const hp = f('highpass', 120, 0, 0.7), mud = f('peaking', 250, -3, 1), bite = f('peaking', 3500, 5, 0.9), air = f('highshelf', 8000, 4, 0.7);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -22; comp.ratio.value = 4; comp.knee.value = 4; comp.attack.value = 0.002; comp.release.value = 0.08;
  const make = ctx.createGain(); make.gain.value = 1.45;
  const dry = ctx.createGain(), wet = ctx.createGain(), out = ctx.createGain(), sub = ctx.createGain();
  dry.gain.value = 1; wet.gain.value = 0; sub.gain.value = 0.55;
  const safe = ctx.createDynamicsCompressor();
  safe.threshold.value = -1; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = 0.001; safe.release.value = 0.1;
  AU.lim.disconnect();
  AU.lim.connect(dry); dry.connect(out);
  AU.lim.connect(hp); hp.connect(mud); mud.connect(bite); bite.connect(air); air.connect(comp); comp.connect(make); make.connect(wet); wet.connect(out);
  sub.connect(out); out.connect(safe); safe.connect(ctx.destination);
  S.nodes = { ctx, dry, wet, sub, hp };
  return S.nodes;
}
function efcSlowmoMix(on) {
  const n = efcSlowmoNodes(); if (!n) return;
  const t = AU.ctx.currentTime, r = EFC_SLOWMO.ramp;
  for (const [g, v] of [[n.dry, on ? 0 : 1], [n.wet, on ? 1 : 0]]) {
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + r);
  }
  efcSlowmoWhoosh(on);
}
/* New sounds start lower and longer while slow-mo runs (loops already playing keep their pitch) */
(() => {
  const P = typeof AudioBufferSourceNode !== 'undefined' && AudioBufferSourceNode.prototype; if (!P || P.efcSlowmo) return;
  const start = P.start;
  P.start = function (...a) {
    const S = EFC_SLOWMO;
    if (S.scale < 1 && this.context === AU.ctx) this.playbackRate.value *= 1 - (1 - S.rate) * (1 - S.scale) / (1 - S.factor);
    return start.apply(this, a);
  };
  P.efcSlowmo = true;
})();
/* Clean sub heartbeat (lub-dub, 52 and 46 Hz) straight to the output, under the crisp chain so it never muddies it */
function efcSlowmoHeart() {
  const n = efcSlowmoNodes(); if (!n || AU.ctx.state !== 'running') return;
  const ctx = AU.ctx, t0 = ctx.currentTime + 0.02;
  for (const [dt, hz, gain] of [[0, 52, 0.9], [0.17, 46, 0.6]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + dt;
    o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(n.sub); o.start(t); o.stop(t + 0.25);
  }
}
/* Way in: a band of noise sweeping down with a falling sub; way out: the reverse, shorter */
function efcSlowmoWhoosh(on) {
  const n = EFC_SLOWMO.nodes; if (!n || AU.ctx.state !== 'running') return;
  const ctx = AU.ctx, t = ctx.currentTime, len = on ? 0.55 : 0.35, rate = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.ceil(rate * len), rate), ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(on ? 5200 : 600, t); bp.frequency.exponentialRampToValueAtTime(on ? 380 : 4800, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp); bp.connect(g); g.connect(n.sub); src.start(t); src.playbackRate.value = 1; // the noise itself is not pitched down
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.frequency.setValueAtTime(on ? 110 : 40, t); o.frequency.exponentialRampToValueAtTime(on ? 38 : 100, t + len);
  og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.7, t + 0.04); og.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(og); og.connect(n.sub); o.start(t); o.stop(t + len + 0.05);
}

/* ---------- Screen ---------- */
const EFC_SLOWMO_CSS = `
#efcSlowmo { position: fixed; inset: 0; pointer-events: none; z-index: 4; opacity: 0; }
#efcSlowmo[hidden] { display: none; }
#efcSlowmo .g { position: absolute; inset: 0; background: #1d4a5c; opacity: .16; }
#efcSlowmo .v { position: absolute; inset: 0;
  background: radial-gradient(ellipse 72% 66% at 50% 50%, #0b1a2200 50%, #0b1a2273 78%, #050b0fd9 100%); }
#efcSlowmo .c { position: absolute; inset: 0; box-shadow: inset 6px 0 18px -8px #ff2a4a99, inset -6px 0 18px -8px #20e0ff99,
  inset 0 0 0 1px #c8f4ff22; }
#efcSlowmo { overflow: hidden; }
#efcSlowmo .s { position: absolute; top: -60px; right: 0; bottom: 0; left: 0; opacity: .14; will-change: transform;
  background: repeating-linear-gradient(0deg, #000 0 1px, transparent 1px 3px); animation: efcSlowmoScan 6s linear infinite; }
#efcSlowmo .t { position: absolute; left: 50%; top: 17%; transform: translateX(-50%); font: 14px/1 "EFC OSD", "Barlow Condensed", monospace;
  letter-spacing: .18em; color: #dff7ff; text-shadow: 1px 0 #ff2a4a, -1px 0 #20e0ff, 0 0 8px #20e0ff66; white-space: nowrap; }
#efcSlowmo .t::before { content: ""; display: inline-block; width: .55em; height: .55em; margin-right: .6em; border-radius: 50%;
  background: #ff3348; vertical-align: .08em; animation: efcSlowmoDot 1.9s steps(2, jump-none) infinite; }
#efcSlowmo .t[data-by]:not([data-by=""])::after { content: "  " attr(data-by); opacity: .6; }
@keyframes efcSlowmoScan { to { transform: translateY(60px); } } /* C7: moved by the compositor, not repainted every frame */
@keyframes efcSlowmoDot { 50% { opacity: .15; } }
@media (prefers-reduced-motion: reduce) { #efcSlowmo .s, #efcSlowmo .t::before { animation: none; } }
`;
function efcSlowmoEl() {
  const S = EFC_SLOWMO;
  if (S.el) return S.el;
  const style = document.createElement('style'); style.textContent = EFC_SLOWMO_CSS; document.head.append(style);
  const el = document.createElement('div'); el.id = 'efcSlowmo'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="g"></div><div class="v"></div><div class="s"></div><div class="c"></div><div class="t">SLOW-MO 40%</div>';
  document.body.append(el);
  S.el = el; S.tag = el.querySelector('.t');
  return el;
}
function efcSlowmoView() {
  const S = EFC_SLOWMO, k = (1 - S.scale) / (1 - S.factor);
  if (!S.el && k <= 0) return;
  const el = efcSlowmoEl();
  el.hidden = k <= 0;
  el.style.opacity = k.toFixed(3);
}

/* ---------- Developer menu ---------- */
efcOn('ui:init', () => {
  try { EFC_SLOWMO.allowed = sessionStorage.getItem('efcDevSlowmo') === '1'; } catch (e) { /* storage unavailable */ }
  const input = $('efcDevSlowmo'); if (!input) return;
  input.checked = EFC_SLOWMO.allowed;
  input.addEventListener('change', () => efcSlowmoAllow(input.checked));
});
