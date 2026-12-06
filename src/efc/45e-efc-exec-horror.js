/* Escape From Claudov execution as a horror moment (owner, 6 Dec 2026), on the downed player's own machine. When a hostile picks
   the local downed player for an execution (its execute_taunt bark, src/efc/45c-efc-execution.js), the view turns on its own to that
   soldier and keeps him in frame while he walks up (the mouse can nudge it, it is pulled back). Sound builds up: a low drone, a
   cluster of thin dissonant tones, the C21 heartbeat take (d4) speeding up and the world dulled; his final line adds a noise riser.
   The shot cuts all of it: a white flash over the whole screen, a very loud bang, then the C21 ear-ringing take (d3) with a high tone
   while the world stays muffled (the one exception to the owner's rule that only explosions ring the ears; Audio, Ear ringing off
   silences it), and the line "OPFOR got you... better luck next time, human". The raid summary waits EFC_EXH.hold seconds for it.
   One flash, never repeated. Reduced motion: the turn is instant and the flash fades faster. Synth parts are ours (Web Audio). */
const EFC_EXH = {
  on: false, ex: null, exId: null, t0: 0, final: false, shot: false, nodes: null, hb: null, ring: null, el: null, flash: null,
  hold: 6.5, // seconds from the fatal shot to the raid summary (2.5 for other deaths)
  turn: 3.2, // view turn rate towards the executioner (1/s, eased)
  msg: 'OPFOR got you... better luck next time, human',
  log: null,
};
const EFC_EXH_RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

/* The soldier who barked: the host's bot by id; on a guest, its remote copy (peer ends in ~b<id>); else the nearest hostile to the bark */
function efcExhFind(bark) {
  const id = bark.id;
  let e = entities.find((o) => !o.isRemote && !efcIsHuman(o) && o.id === id && o.alive);
  if (!e) e = entities.find((o) => o.isRemote && o.remoteBot && typeof o.peer === 'string' && o.peer.endsWith('~b' + id) && o.alive);
  if (!e && Array.isArray(bark.pos)) {
    let bd = Infinity;
    for (const o of entities) {
      if (!o.alive || o === PL.ent || efcIsHuman(o) || allied(o, PL.ent)) continue;
      const d = (o.pos.x - bark.pos[0]) ** 2 + (o.pos.z - bark.pos[2]) ** 2; if (d < bd) { bd = d; e = o; }
    }
  }
  return e || null;
}

/* ---------- Sound ---------- */
function efcExhAudioOk() { return typeof AU !== 'undefined' && AU.ready && AU.ctx && AU.hud; }
function efcExhBuild() {
  if (!efcExhAudioOk() || EFC_EXH.nodes) return;
  const ctx = AU.ctx, t = ctx.currentTime, out = ctx.createGain(); out.gain.value = 0; out.connect(AU.hud);
  out.gain.setTargetAtTime(1, t, 0.4);
  // low drone: two detuned saws under a low-pass, swelling over the walk
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 150; lp.Q.value = 3;
  const dg = ctx.createGain(); dg.gain.value = 0; lp.connect(dg); dg.connect(out);
  dg.gain.setTargetAtTime(0.32, t, 1.6);
  const osc = [];
  for (const f of [41, 41.6, 61.8]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(t); osc.push(o); }
  lp.frequency.setTargetAtTime(420, t + 1, 3); // it opens up as he gets closer
  // thin dissonant cluster, trembling
  const hg = ctx.createGain(); hg.gain.value = 0; hg.connect(out); hg.gain.setTargetAtTime(0.03, t + 0.8, 2.2);
  const trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 5.3; tg.gain.value = 0.012; trem.connect(tg); tg.connect(hg.gain); trem.start(t); osc.push(trem);
  for (const f of [1244, 1318, 1397, 1866]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.setTargetAtTime(-60, t, 4); o.connect(hg); o.start(t); osc.push(o); }
  EFC_EXH.nodes = { out, dg, hg, lp, osc, riser: null };
  // heartbeat (C21 take d4), louder and faster as he comes
  if (typeof sfxReady === 'function' && sfxReady('realism_body') && SFX.bank.get('c21_d4')) {
    const hb = sfxPlay('c21_d4', out, t, { loop: true, gain: 0.5, rate: 1 });
    if (hb) { hb.g.gain.setTargetAtTime(1.1, t, 2.5); hb.s.playbackRate.setTargetAtTime(1.45, t, 3); EFC_EXH.hb = hb; }
  }
  // the world goes dull and far away
  const mix = typeof efcMixNodes === 'function' ? efcMixNodes() : null;
  if (mix) { mix.shelf.gain.cancelScheduledValues(t); mix.shelf.gain.setTargetAtTime(-10, t, 0.8); }
}
/* His last line: a rising noise sweep up to the shot, the heart races */
function efcExhRiser() {
  const N = EFC_EXH.nodes; if (!N || N.riser || !AU.noise) return;
  const ctx = AU.ctx, t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = AU.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(5200, t + 3.2);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.34, t + 3.2);
  s.connect(f); f.connect(g); g.connect(N.out); s.start(t); N.riser = s;
  N.dg.gain.setTargetAtTime(0.5, t, 1); N.hg.gain.setTargetAtTime(0.06, t, 1);
  if (EFC_EXH.hb) EFC_EXH.hb.s.playbackRate.setTargetAtTime(1.9, t, 1.2);
}
/* Stop the build-up: cut (the shot) or a short fade (revived, raid over) */
function efcExhStopBuild(cut) {
  const N = EFC_EXH.nodes; EFC_EXH.nodes = null;
  if (!N || !efcExhAudioOk()) { EFC_EXH.hb = null; return; }
  const t = AU.ctx.currentTime, end = t + (cut ? 0.03 : 1.2);
  N.out.gain.cancelScheduledValues(t); N.out.gain.setTargetAtTime(0, t, cut ? 0.005 : 0.3);
  for (const o of N.osc) { try { o.stop(end + 0.2); } catch (e) { /* already stopped */ } }
  if (N.riser) try { N.riser.stop(end + 0.2); } catch (e) { /* already stopped */ }
  if (EFC_EXH.hb) { try { EFC_EXH.hb.s.stop(end + 0.2); } catch (e) { /* already stopped */ } EFC_EXH.hb = null; }
  const mix = EFC_MIX && EFC_MIX.nodes;
  if (mix && !cut) { mix.shelf.gain.cancelScheduledValues(t); mix.shelf.gain.setTargetAtTime(0, t, 0.5); }
}
/* The shot: a very loud bang straight into the master (the engine limiter keeps it from breaking), then the ringing */
function efcExhBang() {
  if (!efcExhAudioOk() || !AU.noise) return;
  const ctx = AU.ctx, t = ctx.currentTime, g = ctx.createGain(); g.connect(AU.master);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain();
  s.buffer = AU.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(9000, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.5);
  ng.gain.setValueAtTime(2.6, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  s.connect(f); f.connect(ng); ng.connect(g); s.start(t); s.stop(t + 0.8);
  const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.45);
  og.gain.setValueAtTime(2.2, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.connect(og); og.connect(g); o.start(t); o.stop(t + 1);
  // after the bang: the world almost gone, only the ringing
  const mix = typeof efcMixNodes === 'function' ? efcMixNodes() : null;
  if (mix) {
    for (const p of [mix.shelf.gain, AU.wpn.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(-30, t + 0.05, 0.05); }
    AU.world.gain.cancelScheduledValues(t); AU.world.gain.setTargetAtTime(0.25, t + 0.05, 0.1);
  }
  if (typeof Settings !== 'undefined' && Settings.efcEarRing === false) return;
  const rg = ctx.createGain(); rg.gain.value = 0; rg.connect(AU.hud);
  rg.gain.setTargetAtTime(1, t + 0.15, 0.2); rg.gain.setTargetAtTime(0, t + 5.5, 1.4);
  const tone = ctx.createOscillator(), tg = ctx.createGain(); tone.type = 'sine'; tone.frequency.value = 5400; tone.frequency.setTargetAtTime(5150, t, 3);
  tg.gain.value = 0.08; tone.connect(tg); tg.connect(rg); tone.start(t + 0.1); tone.stop(t + 11);
  let take = null;
  if (typeof sfxReady === 'function' && sfxReady('realism_body') && SFX.bank.get('c21_d3')) take = sfxPlay('c21_d3', rg, t + 0.1, { gain: 0.9 });
  EFC_EXH.ring = { rg, tone, take };
}
/* The world comes back (raid over, left, revived) */
function efcExhRestoreMix() {
  if (!efcExhAudioOk()) return;
  const t = AU.ctx.currentTime, mix = EFC_MIX && EFC_MIX.nodes;
  if (mix) { mix.shelf.gain.cancelScheduledValues(t); mix.shelf.gain.setTargetAtTime(0, t, 0.3); AU.wpn.gain.cancelScheduledValues(t); AU.wpn.gain.setTargetAtTime(mix.wpnShelf, t, 0.3); }
  AU.world.gain.cancelScheduledValues(t); AU.world.gain.setTargetAtTime(1, t, 0.3);
  const R = EFC_EXH.ring; EFC_EXH.ring = null;
  if (R) { R.rg.gain.cancelScheduledValues(t); R.rg.gain.setTargetAtTime(0, t, 0.2); try { R.tone.stop(t + 1.5); } catch (e) { /* done */ } }
}

/* ---------- Screen: the flash and the line ---------- */
function efcExhEls() {
  if (EFC_EXH.el) return;
  const style = document.createElement('style');
  style.textContent = `
    #efcExhFlash { position: fixed; inset: 0; z-index: 60; pointer-events: none; background: #fff; opacity: 0; }
    #efcExhMsg { position: fixed; left: 50%; top: 44%; transform: translate(-50%, -50%); z-index: 61; pointer-events: none; width: min(90vw, 1100px);
      text-align: center; color: #e8e4da; font: 700 clamp(24px, 3.2vw, 50px)/1.25 var(--hud, monospace); letter-spacing: .04em;
      text-shadow: 0 0 18px #000, 0 2px 4px #000; opacity: 0; transition: opacity 1.6s ease-in; }
    #efcExhMsg b { color: #c8201a; font-weight: 700; }
    #efcExhMsg.show { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { #efcExhMsg { transition: none; } }`;
  document.head.append(style);
  EFC_EXH.flash = document.createElement('div'); EFC_EXH.flash.id = 'efcExhFlash'; EFC_EXH.flash.setAttribute('aria-hidden', 'true');
  EFC_EXH.el = document.createElement('div'); EFC_EXH.el.id = 'efcExhMsg'; EFC_EXH.el.setAttribute('role', 'status');
  document.body.append(EFC_EXH.flash, EFC_EXH.el);
}
function efcExhFlash() {
  efcExhEls();
  const f = EFC_EXH.flash, rm = !!(EFC_EXH_RM && EFC_EXH_RM.matches);
  f.getAnimations().forEach((a) => a.cancel());
  f.animate([{ opacity: 1 }, { opacity: 1, offset: rm ? 0.05 : 0.08 }, { opacity: 0 }], { duration: rm ? 600 : 1800, easing: 'ease-out' });
}
function efcExhMessage() {
  efcExhEls();
  const el = EFC_EXH.el;
  el.innerHTML = '<b>OPFOR</b> got you... better luck next time, human';
  setTimeout(() => { if (EFC_EXH.shot) el.classList.add('show'); }, 900);
}
function efcExhHide() {
  if (EFC_EXH.el) EFC_EXH.el.classList.remove('show');
  if (EFC_EXH.flash) { EFC_EXH.flash.getAnimations().forEach((a) => a.cancel()); EFC_EXH.flash.style.opacity = '0'; }
}

/* ---------- Flow ---------- */
function efcExhStart(bark) {
  const X = EFC_EXH;
  X.ex = efcExhFind(bark); X.exId = bark.id; X.on = true; X.final = false; X.shot = false; X.t0 = MATCH.time;
  efcExhBuild();
  if (X.log) X.log.push({ k: 'start', t: MATCH.time, ex: X.ex ? X.ex.name : '' });
}
function efcExhEnd(why) {
  const X = EFC_EXH; if (!X.on && !X.shot) return;
  efcExhStopBuild(false);
  if (why !== 'shot') { efcExhRestoreMix(); efcExhHide(); X.shot = false; }
  X.on = false; X.ex = null; X.exId = null; X.final = false;
  if (X.log) X.log.push({ k: 'end', t: MATCH.time, why });
}
efcOn('bark', (bark) => {
  if (!bark || !efcRaidLive() || !PL.ent.alive || !PL.ent.efcDowned) return;
  if (bark.kind === 'execute_taunt' && !EFC_EXH.on) efcExhStart(bark);
  else if (bark.kind === 'execute_final') {
    if (!EFC_EXH.on) efcExhStart(bark);
    if (bark.id === EFC_EXH.exId) { EFC_EXH.final = true; efcExhRiser(); if (EFC_EXH.log) EFC_EXH.log.push({ k: 'final', t: MATCH.time }); }
  }
});
efcOn('downed', (e, on) => { if (e === PL.ent && !on && EFC_EXH.on) efcExhEnd('revived'); });
efcOn('died', (v) => {
  const X = EFC_EXH;
  if (v !== PL.ent || !X.on) return;
  X.shot = true;
  efcExhStopBuild(true);
  efcExhBang();
  efcExhFlash();
  efcExhMessage();
  if (X.log) X.log.push({ k: 'shot', t: MATCH.time });
  X.on = false;
});
/* The raid summary waits for the moment (10-efc-raid.js asks before ending a dead player's raid) */
efcProvide('raid:deadHold', () => (EFC_EXH.on || EFC_EXH.shot ? EFC_EXH.hold : undefined)); // (asked from an earlier 'died' listener)

/* The view turns to the executioner and follows him (eased; reduced motion: at once) */
function efcExhLook(dt) {
  const X = EFC_EXH; if (!X.on) return;
  const me = PL.ent;
  if (!efcRaidLive() || !me.alive || !me.efcDowned) { efcExhEnd('off'); return; }
  let ex = X.ex;
  if (!ex || !ex.alive) { ex = X.ex = null; return; }
  // from the camera itself (the downed eye point lies along the body, ahead of the low camera), at his face and upper chest
  const eye = typeof camera !== 'undefined' ? camera.position : entEye(me, new V3());
  const head = entChest(ex, new V3()).lerp(entHead(ex, new V3()), 0.75).sub(eye);
  const yaw = Math.atan2(-head.x, -head.z), pitch = Math.atan2(head.y, hyp(head.x, head.z));
  const rm = !!(EFC_EXH_RM && EFC_EXH_RM.matches), k = rm ? 1 : 1 - Math.exp(-EFC_EXH.turn * dt);
  PL.yaw += angDiff(PL.yaw, yaw) * k;
  PL.pitch += (clamp(pitch, -1.2, 1.2) - PL.pitch) * k;
}
efcOn('tick', (dt) => efcExhLook(dt || 0));
function efcExhReset() { efcExhEnd('off'); EFC_EXH.shot = false; efcExhRestoreMix(); efcExhHide(); }
efcOn('raid:begin', efcExhReset);
efcOn('raid:over', efcExhReset);
efcOn('match:left', efcExhReset);
