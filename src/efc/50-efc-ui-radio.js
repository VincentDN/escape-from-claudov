/* Escape From Claudov radio intercept (owner, 6 Dec 2026): what the player hears and reads when the Wardens lose contact with a
   wiped post ('radio:lostContact', 40b-efc-lost-contact.js). A squelch and radio static open the call, Warden command calls the lost
   squad by callsign into silence, then orders the search and a Warden acknowledges, in our invented language (pack barks, keys
   radio_*; see efcRadioSound), as a quiet, distant, garbled transmission, and a tooltip in radio green, unlike the white bark captions, reads "We lost contact with squad Echo! Investigate".
   Heard by every player in the raid, wherever they are (it is the enemy net, picked up). Captions follow Settings.efcBarkCaptions;
   voices follow Settings.efcBarkVoice. Reduced motion: no type-in. */
const EFC_RADIO_UI = { root: null, t: 0, dur: 6, log: null };

function efcRadioUiInit() {
  const style = document.createElement('style');
  style.textContent = `
    #efcRadio { position: absolute; left: 50%; top: 13%; transform: translateX(-50%); pointer-events: none; display: none; --bp: var(--p, calc(var(--app-h, 100vh) / 540));
      max-width: 70vw; padding: calc(3 * var(--bp)) calc(7 * var(--bp)); color: #9dff8a; text-transform: uppercase; white-space: nowrap;
      font: 400 calc(8 * var(--bp))/calc(11 * var(--bp)) "EFC OSD", ui-monospace, monospace;
      background: repeating-linear-gradient(rgba(4,14,4,.78) 0 calc(1 * var(--bp)), rgba(4,14,4,.64) calc(1 * var(--bp)) calc(2 * var(--bp)));
      box-shadow: inset 0 0 0 calc(.6 * var(--bp)) rgba(157,255,138,.5), 0 0 calc(6 * var(--bp)) rgba(90,255,70,.18);
      text-shadow: 0 0 calc(2 * var(--bp)) rgba(120,255,100,.6); }
    #efcRadio.show { display: block; animation: efc-radio-in .35s steps(4, end); }
    #efcRadio small { display: block; color: #6fbf62; font-size: calc(6 * var(--bp)); opacity: .9; }
    #efcRadio small::before { content: ''; display: inline-block; width: calc(4 * var(--bp)); height: calc(4 * var(--bp)); margin-right: calc(3 * var(--bp));
      border-radius: 50%; background: #c8201a; vertical-align: middle; animation: efc-radio-rec 1s steps(2, end) infinite; }
    body #hud.efc-raid.efc-hud-bodycam > #efcRadio { visibility: visible; }
    @keyframes efc-radio-in { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
    @keyframes efc-radio-rec { 50% { opacity: .2; } }
    @media (prefers-reduced-motion: reduce) { #efcRadio.show, #efcRadio small::before { animation: none; } }`;
  document.head.append(style);
  EFC_RADIO_UI.root = document.createElement('div');
  EFC_RADIO_UI.root.id = 'efcRadio'; EFC_RADIO_UI.root.setAttribute('role', 'status'); EFC_RADIO_UI.root.setAttribute('aria-live', 'polite');
  $('hud').append(EFC_RADIO_UI.root);
}
function efcRadioLine(call) { return `We lost contact with squad ${call}! Investigate.`; }

/* Radio sound: squelch, static bed, voice takes, squelch out. Dedicated takes (x4 batch, 6 Dec 2026; tools/sfx/radio_far.py) are
   already distant and garbled at -28 LUFS: command calls the lost squad by callsign (radio_call_<callsign>), a dead pause of static,
   an order (radio_order) and a Warden acknowledging (radio_ack). Without them the call falls back to bark_x_lost + bark_w_search
   through the narrow band and drive below. EFC_RADIO_GAIN keeps the whole intercept well under the near barks. */
const EFC_RADIO_GAIN = { far: 0.75, fallback: 0.5, staticBed: 0.035, silence: 1.3 };
function efcRadioSquelch(dest, t, gain) {
  const ctx = AU.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 1.2;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + 0.2);
}
function efcRadioTake(bank, n) { const takes = SFX.bank.get(bank); return takes[((n % takes.length) + takes.length) % takes.length]; }
/* The banks and pauses of one intercept: [bank, take index seed, pause after] */
function efcRadioPlan(d) {
  const has = (b) => typeof sfxHas === 'function' && sfxHas(b), call = 'radio_call_' + String(d.call || '').split(' ')[0].toLowerCase(), k = d.post | 0;
  if (has(call) && has('radio_order') && has('radio_ack'))
    return { far: true, steps: [[call, k, EFC_RADIO_GAIN.silence], ['radio_order', k * 3 + 1, 0.45], ['radio_ack', k * 5 + 2, 0.2]] };
  return { far: false, steps: [['bark_x_lost', k, 0.35], ['bark_w_search', k + 1, 0.35]].filter((s) => has(s[0])) };
}
function efcRadioSound(d) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.noise || !AU.hud) return 0;
  const plan = efcRadioPlan(d), ctx = AU.ctx, t = ctx.currentTime + 0.05, out = ctx.createGain();
  out.gain.value = plan.far ? EFC_RADIO_GAIN.far : EFC_RADIO_GAIN.fallback; out.connect(AU.hud);
  const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), drive = ctx.createWaveShaper();
  hp.type = 'highpass'; hp.frequency.value = plan.far ? 300 : 500; lp.type = 'lowpass'; lp.frequency.value = plan.far ? 3200 : 2400;
  const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; curve[i] = Math.tanh((plan.far ? 1 : 2.6) * x); } drive.curve = curve;
  hp.connect(lp); lp.connect(drive); drive.connect(out);
  efcRadioSquelch(out, t, 0.35);
  let at = t + 0.22, end = at + 1.2;
  const voice = typeof Settings === 'undefined' || Settings.efcBarkVoice !== false;
  for (const [bank, n, pause] of voice ? plan.steps : []) {
    const e = efcRadioTake(bank, n), v = sfxPlay(bank, hp, at, { e, gain: plan.far ? 1 : 1.1 });
    if (!v) continue;
    at += e.d + pause; end = at;
    if (!plan.far) efcRadioSquelch(out, at - 0.3, 0.25);
  }
  // static under the whole call, softer when the takes carry their own
  const s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(), bedGain = EFC_RADIO_GAIN.staticBed * (plan.far ? 0.6 : 1);
  s.buffer = AU.noise; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sf.Q.value = 0.8;
  sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(bedGain, t + 0.1); sg.gain.setValueAtTime(bedGain, end); sg.gain.exponentialRampToValueAtTime(0.0001, end + 0.25);
  s.connect(sf); sf.connect(sg); sg.connect(out); s.start(t); s.stop(end + 0.3);
  efcRadioSquelch(out, end, 0.3);
  return end - t + 0.4;
}

efcOn('radio:lostContact', (d) => {
  if (!efcRaidMode() || !d) return;
  if (!EFC_RADIO_UI.root) efcRadioUiInit();
  const secs = efcRadioSound(d);
  const R = EFC_RADIO_UI;
  if (R.log) R.log.push({ t: MATCH.time, call: d.call, secs });
  if (typeof Settings !== 'undefined' && Settings.efcBarkCaptions === false) return;
  R.root.innerHTML = `<small>Radio intercept · Warden net</small>${esc(efcRadioLine(d.call))}`;
  R.root.classList.remove('show'); void R.root.offsetWidth; R.root.classList.add('show');
  R.t = MATCH.time + Math.max(R.dur, secs + 1.5);
});
efcOn('tick', () => { const R = EFC_RADIO_UI; if (R.root && R.t && MATCH.time > R.t) { R.root.classList.remove('show'); R.t = 0; } });
function efcRadioUiHide() { const R = EFC_RADIO_UI; if (R.root) R.root.classList.remove('show'); R.t = 0; }
efcOn('raid:begin', efcRadioUiHide);
efcOn('raid:over', efcRadioUiHide);
efcOn('match:left', efcRadioUiHide);
