/* Workbench radio sound for the menus, ported from the Partisan opener (partisan-project shared/bench-audio.js, owner, 6 Dec 2026):
   the menu theme plays out of the old radio on the bench (small speaker band, a little driven, panned to the radio) over a crackle bed,
   with a tuning sweep (static, a heterodyne whistle, a snatch of another station) each time the theme starts in the menus, and behind it
   a far, synthesised partisan camp: muttering voices, a campfire, wind and the odd clank of metal, generated live with Web Audio.
   Over that, gruff Yantesian soldiers talk and laugh round the fire (ElevenLabs takes, assets/music/camp-walla.ogg, owner 6 Dec 2026).
   The theme element (MUS.el, src/09g-music.js, looped by 46-efc-music.js) is routed into the radio once the audio context exists; its
   volume stays Music x Volume. The bed and camp follow the same setting and fade out when a raid loads. */
const EFC_BRADIO = { g: null, wired: null, playing: false, started: false, level: 0, space: '', carryStart: 0, carryEnd: 0 };
const efcBradioRand = (a, b) => a + Math.random() * (b - a);

/* ---------- Building blocks ---------- */
function efcBradioNoise(ctx, seconds, brown) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function efcBradioLoop(ctx, buffer, dest) { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(dest); s.start(); return s; }
function efcBradioFilter(ctx, type, f, Q = 0.7) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; return n; }
function efcBradioGain(ctx, v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function efcBradioReverb(ctx, seconds = 2.2) {
  const c = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; }
  c.buffer = b; return c;
}
/* Crackle: sparse clicks of random size over faint hiss, 5 s, looped */
function efcBradioCrackle(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.05;
  for (let k = 0; k < 160; k++) {
    const at = Math.floor(Math.random() * d.length), size = Math.random() ** 3, len = 20 + Math.floor(Math.random() * 200);
    for (let j = 0; j < len && at + j < d.length; j++) d[at + j] += (Math.random() * 2 - 1) * size * (1 - j / len);
  }
  return b;
}
/* Campfire: low roar plus pops and snaps, 7 s, looped */
function efcBradioFire(ctx) {
  const sr = ctx.sampleRate, b = ctx.createBuffer(1, sr * 7, sr), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 1.6; }
  for (let k = 0; k < 90; k++) {
    const at = Math.floor(Math.random() * d.length), size = 0.15 + Math.random() ** 2 * 0.8, len = Math.floor(sr * efcBradioRand(0.002, 0.02));
    for (let j = 0; j < len && at + j < d.length; j++) d[at + j] += (Math.random() * 2 - 1) * size * Math.exp((-6 * j) / len);
  }
  return b;
}
/* Muttering: a sawtooth at speaking pitch through two formant band-passes; each syllable moves to a random vowel along a falling
   phrase contour. Heard far off (low-passed, reverberant, quiet) it reads as people talking, never as words. */
const EFC_BRADIO_VOWELS = [[730, 1090], [570, 840], [300, 870], [270, 2290], [530, 1840], [660, 1720], [440, 1020]]; // F1, F2 (Hz)
function efcBradioVoice(ctx, out, o) {
  const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = o.pitch;
  const f1 = efcBradioFilter(ctx, 'bandpass', 500, 6), f2 = efcBradioFilter(ctx, 'bandpass', 1500, 8), amp = efcBradioGain(ctx, 0), pan = ctx.createStereoPanner();
  pan.pan.value = o.pan; osc.connect(f1).connect(amp); osc.connect(f2).connect(amp); amp.connect(pan).connect(out); osc.start();
  let next = o.start ?? ctx.currentTime + efcBradioRand(0.3, 3);
  if (o.stop) osc.stop(o.stop);
  return (until) => {
    while (next < until) {
      const n = Math.floor(efcBradioRand(3, 14)), rate = efcBradioRand(4, 6.5), contour = o.pitch * efcBradioRand(1, 1.15);
      let t = next;
      for (let i = 0; i < n; i++) {
        const len = (1 / rate) * efcBradioRand(0.7, 1.3), [v1, v2] = EFC_BRADIO_VOWELS[Math.floor(Math.random() * EFC_BRADIO_VOWELS.length)];
        osc.frequency.setTargetAtTime(contour * (1 - (0.12 * i) / n) * efcBradioRand(0.97, 1.03), t, 0.03);
        f1.frequency.setTargetAtTime(v1, t, 0.02); f2.frequency.setTargetAtTime(v2, t, 0.02);
        amp.gain.setTargetAtTime(o.level * efcBradioRand(0.6, 1), t, 0.015); amp.gain.setTargetAtTime(0, t + len * 0.7, 0.03);
        t += len;
      }
      next = t + efcBradioRand(0.8, 5);
    }
  };
}
/* A distant metallic clank (mess tin, rifle bolt): a few inharmonic partials with a fast decay */
function efcBradioClank(ctx, out, t) {
  const amp = efcBradioGain(ctx, 0), pan = ctx.createStereoPanner(); pan.pan.value = efcBradioRand(-0.8, 0.8); amp.connect(pan).connect(out);
  const base = efcBradioRand(500, 1400);
  for (const r of [1, 2.76, 5.4, 8.9]) { const o = ctx.createOscillator(); o.frequency.value = base * r; o.connect(amp); o.start(t); o.stop(t + 0.6); }
  amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(efcBradioRand(0.02, 0.05), t + 0.003); amp.gain.exponentialRampToValueAtTime(0.0001, t + efcBradioRand(0.25, 0.5));
}

/* ---------- Graph ---------- */
function efcBradioBuild(ctx) {
  const out = ctx.destination, G = { ctx };
  // Radio: theme in, band-limited to a small speaker, lightly driven, panned to the radio (right of centre in the bench shot)
  G.radioIn = efcBradioGain(ctx, 1); G.station = efcBradioGain(ctx, 1);
  const drive = ctx.createWaveShaper(), curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
  drive.curve = curve;
  G.pan = ctx.createStereoPanner(); G.pan.pan.value = 0.35;
  G.hp = efcBradioFilter(ctx, 'highpass', 320); G.lp = efcBradioFilter(ctx, 'lowpass', 3400); G.far = efcBradioFilter(ctx, 'lowpass', 20000);
  G.space = efcBradioGain(ctx, 0.81); G.wet = efcBradioGain(ctx, 0);
  G.radioIn.connect(G.station).connect(G.hp).connect(G.lp).connect(efcBradioFilter(ctx, 'peaking', 1400, 1.2)).connect(drive)
    .connect(G.far).connect(G.pan).connect(G.space).connect(out);
  G.space.connect(G.wet).connect(efcBradioReverb(ctx, 2.8)).connect(out); // a room or the open air round a far radio
  // The radio's own noise: crackle bed and the tuning sweep, band-limited like the theme
  G.amb = efcBradioGain(ctx, 0); G.amb.connect(out); // Music x Volume, faded out in raids
  G.noiseBus = efcBradioGain(ctx, 0.5);
  const noisePan = ctx.createStereoPanner(); noisePan.pan.value = 0.35;
  G.noiseBus.connect(efcBradioFilter(ctx, 'bandpass', 1800, 0.6)).connect(noisePan).connect(G.amb);
  const crackle = efcBradioGain(ctx, 0.35); efcBradioLoop(ctx, efcBradioCrackle(ctx), crackle); crackle.connect(G.noiseBus);
  G.hiss = efcBradioGain(ctx, 0); efcBradioLoop(ctx, efcBradioNoise(ctx, 3), G.hiss); G.hiss.connect(G.noiseBus);
  // Camp: behind the listener and off to the sides, far away and reverberant
  const camp = efcBradioGain(ctx, 0.9), distance = efcBradioFilter(ctx, 'lowpass', 1300);
  camp.connect(distance); distance.connect(G.amb); distance.connect(efcBradioReverb(ctx)).connect(efcBradioGain(ctx, 0.5)).connect(G.amb);
  const voices = [{ pitch: 112, pan: -0.7, level: 0.05 }, { pitch: 128, pan: -0.25, level: 0.04 }, { pitch: 98, pan: 0.55, level: 0.045 }, { pitch: 185, pan: 0.8, level: 0.025 }]
    .map((v) => efcBradioVoice(ctx, camp, v));
  const fire = efcBradioGain(ctx, 0.5), firePan = ctx.createStereoPanner(); firePan.pan.value = -0.5;
  efcBradioLoop(ctx, efcBradioFire(ctx), fire); fire.connect(efcBradioFilter(ctx, 'lowpass', 2600)).connect(firePan).connect(camp);
  const wind = efcBradioGain(ctx, 0.35), windTone = efcBradioFilter(ctx, 'lowpass', 420);
  efcBradioLoop(ctx, efcBradioNoise(ctx, 6, true), wind); wind.connect(windTone).connect(camp);
  // Walla: gruff Yantesian soldiers round the camp (ElevenLabs takes, assets/music/camp-walla.ogg), nearer and clearer than the murmur,
  // about 7 dB under the radio at the default mix: clearly heard, not on top of the song
  G.walla = efcBradioGain(ctx, 1.6); const wallaTone = efcBradioFilter(ctx, 'lowpass', 3200);
  G.walla.connect(wallaTone); wallaTone.connect(G.amb); wallaTone.connect(efcBradioReverb(ctx, 1.8)).connect(efcBradioGain(ctx, 0.35)).connect(G.amb);
  efcWallaLoad(ctx);
  // Scheduler 1.5 s ahead, so background-tab timer throttling does not gap it; idle while the camp is silent
  let nextClank = ctx.currentTime + efcBradioRand(4, 10);
  setInterval(() => {
    if (EFC_BRADIO.level < 0.01) return;
    const until = ctx.currentTime + 1.5;
    for (const v of voices) v(until);
    while (nextClank < until) { efcBradioClank(ctx, camp, nextClank); nextClank += efcBradioRand(7, 22); }
    efcWallaSchedule(ctx, G, until);
    windTone.frequency.setTargetAtTime(efcBradioRand(250, 650), ctx.currentTime, 1.5); // gusts
  }, 250);
  return G;
}
/* Camp walla: one take at a time from the packed file, sometimes overlapping the next speaker, each from its own spot round the fire */
const EFC_WALLA_SEGS = [[0.0,14.556,0],[14.806,15.524,0],[30.58,11.448,1],[42.278,11.164,1],[53.692,14.526,2],[68.468,15.7,2],[84.418,9.004,3],[93.673,8.684,3],[102.606,10.696,1],[113.552,13.944,1],[127.747,10.549,0]]; // [start s, length s, voice] from tools/sfx/camp_walla.py
const EFC_WALLA = { buf: null, loading: false, next: 0, recent: [], pans: [-0.6, 0.55, -0.2, 0.8] };
function efcWallaLoad(ctx) {
  const url = typeof efcMusicUrl === 'function' ? efcMusicUrl('camp-walla') : '';
  if (!url || EFC_WALLA.loading) return;
  EFC_WALLA.loading = true;
  fetch(url).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buf) => { EFC_WALLA.buf = buf; EFC_WALLA.next = ctx.currentTime + efcBradioRand(1.5, 3.5); }).catch(() => {});
}
function efcWallaSchedule(ctx, G, until) {
  if (!EFC_WALLA.buf) return;
  if (EFC_WALLA.next < ctx.currentTime - 2) EFC_WALLA.next = ctx.currentTime + 0.5; // back from a raid or a hidden tab
  while (EFC_WALLA.next < until) {
    let i = 0;
    for (let k = 0; k < 8; k++) { i = Math.floor(Math.random() * EFC_WALLA_SEGS.length); if (!EFC_WALLA.recent.includes(i)) break; }
    EFC_WALLA.recent.push(i); if (EFC_WALLA.recent.length > 4) EFC_WALLA.recent.shift();
    const [off, len, voice] = EFC_WALLA_SEGS[i], t = EFC_WALLA.next;
    const src = ctx.createBufferSource(), g = efcBradioGain(ctx, efcBradioRand(0.6, 0.95)), pan = ctx.createStereoPanner();
    src.buffer = EFC_WALLA.buf; src.playbackRate.value = efcBradioRand(0.96, 1.02);
    pan.pan.value = Math.max(-1, Math.min(1, EFC_WALLA.pans[voice] + efcBradioRand(-0.15, 0.15)));
    src.connect(g).connect(pan).connect(G.walla); src.start(t, off, len);
    // the next speaker cuts in before this one finishes about a third of the time, otherwise a short lull
    EFC_WALLA.next = t + len / src.playbackRate.value * (Math.random() < 0.35 ? efcBradioRand(0.5, 0.8) : 1) + efcBradioRand(0.4, 3.5);
  }
}
/* Static and a heterodyne whistle sliding into place, then the station fades in over it */
function efcBradioTune() {
  const G = EFC_BRADIO.g; if (!G) return;
  const ctx = G.ctx, t = ctx.currentTime;
  G.station.gain.cancelScheduledValues(t); G.station.gain.setValueAtTime(0, t); G.station.gain.setValueAtTime(0, t + 1.3); G.station.gain.linearRampToValueAtTime(1, t + 2.4);
  G.hiss.gain.cancelScheduledValues(t); G.hiss.gain.setValueAtTime(0.5, t); G.hiss.gain.setTargetAtTime(0.05, t + 1.4, 0.35);
  const whistle = ctx.createOscillator(), wg = efcBradioGain(ctx, 0);
  whistle.type = 'sine'; whistle.connect(wg).connect(G.noiseBus);
  whistle.frequency.setValueAtTime(2600, t); whistle.frequency.exponentialRampToValueAtTime(700, t + 0.6);
  whistle.frequency.exponentialRampToValueAtTime(1500, t + 0.9); whistle.frequency.exponentialRampToValueAtTime(60, t + 1.5);
  wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(0.06, t + 0.05); wg.gain.setValueAtTime(0.06, t + 1.2); wg.gain.linearRampToValueAtTime(0, t + 1.5);
  whistle.start(t); whistle.stop(t + 1.6);
  efcBradioVoice(ctx, G.noiseBus, { pitch: 140, pan: 0, level: 0.25, start: t + 0.55, stop: t + 1.6 })(t + 0.56); // another station passing by
}

/* ---------- Where the radio is (owner, 6 Dec: the song keeps playing between levels, with a radio effect and location shifting) ----------
   bench    the radio on the workbench, panned to where it sits in each menu camera shot;
   carried  a raid or the range loading: the set is picked up, a narrower band, swaying from side to side;
   distant  the match has begun: the song is left behind, far, muffled and in the open air, and fades away (12 s, the range 3 s: its own
            radio takes over), while the raid's own music comes in. Back in the menus it goes on from where it was, tuned in again. */
const EFC_BRADIO_PAN = { main: 0.35, hideout: 0.12, deploy: -0.15, raid: -0.15, solo: -0.15, multi: -0.15, arsenal: 0.2, skins: 0.2, classes: 0.2 };
const EFC_BRADIO_CARRY = 12;
function efcBradioSpace() {
  if (MATCH.state === 'menu') return UI.flow || UI.busy || (typeof EFC_RANGE !== 'undefined' && EFC_RANGE.opening) ? 'carried' : 'bench';
  return 'distant';
}
/* The menu theme keeps playing (src/09g-music.js asks this): in the menus and their loading screens, then for a while into the match */
function efcMenuMusicWant() {
  if (typeof MUS === 'undefined' || MUS.off || document.hidden) return false;
  if (MATCH.state === 'menu') return true;
  return performance.now() < EFC_BRADIO.carryEnd;
}
/* Which space the radio is in; on entering the match, how long the song is carried (runs every frame, audio or not) */
function efcBradioTrack() {
  const sp = efcBradioSpace();
  if (sp === EFC_BRADIO.space) return sp;
  if (sp === 'distant') {
    const secs = typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active ? 3 : EFC_BRADIO_CARRY;
    EFC_BRADIO.carryStart = performance.now(); EFC_BRADIO.carryEnd = EFC_BRADIO.carryStart + secs * 1000;
  }
  return (EFC_BRADIO.space = sp);
}
function efcBradioPlace() {
  const G = EFC_BRADIO.g, t = G.ctx.currentTime, sp = EFC_BRADIO.space;
  let hp = 320, lp = 3400, far = 20000, pan = EFC_BRADIO_PAN[UI.screen] ?? 0.25, gain = 0.81, wet = 0;
  if (sp === 'carried') { hp = 480; lp = 2700; pan = Math.sin(t * 0.7) * 0.35; gain = 0.75; wet = 0.04; }
  else if (sp === 'distant') {
    const B = EFC_BRADIO, left = Math.max(0, Math.min(1, (B.carryEnd - performance.now()) / Math.max(1, B.carryEnd - B.carryStart)));
    hp = 260; lp = 2400; far = 700 + 1400 * left; pan = -0.45; gain = 0.6 * left; wet = 0.55;
  }
  G.hp.frequency.setTargetAtTime(hp, t, 0.4); G.lp.frequency.setTargetAtTime(lp, t, 0.4); G.far.frequency.setTargetAtTime(far, t, 0.5);
  G.pan.pan.setTargetAtTime(pan, t, sp === 'carried' ? 0.15 : 0.6); G.space.gain.setTargetAtTime(gain, t, 0.5); G.wet.gain.setTargetAtTime(wet, t, 0.6);
}

/* ---------- Driving it from the game loop ---------- */
function efcBradioTick(dt) {
  efcBradioTrack();
  if (typeof AU === 'undefined' || !AU.ctx || AU.ctx.state !== 'running') return;
  if (!EFC_BRADIO.g) EFC_BRADIO.g = efcBradioBuild(AU.ctx);
  const G = EFC_BRADIO.g, L = typeof MUS !== 'undefined' ? MUS.el : null;
  // route the theme into the radio (once per element: the theme is re-created when the track changes)
  if (L && !L.dead && L !== EFC_BRADIO.wired && !L.g) {
    try { L.g = AU.ctx.createGain(); L.g.gain.value = 0; L.g.connect(G.radioIn); for (const a of L.els) AU.ctx.createMediaElementSource(a).connect(L.g); EFC_BRADIO.wired = L; }
    catch (e) { L.g = null; EFC_BRADIO.wired = L; } // could not route it: it keeps playing as before
  }
  efcBradioPlace();
  // the tuning sweep each time the theme starts in the menus
  const playing = !!(L && L.playing && MATCH.state === 'menu');
  // not on the first start: the press that leaves the title screen only switches the radio on (owner, 6 Dec 2026)
  if (playing && !EFC_BRADIO.playing) { if (EFC_BRADIO.started) efcBradioTune(); EFC_BRADIO.started = true; }
  EFC_BRADIO.playing = playing;
  // bed and camp: Music x Volume in the menus (not while a raid loads), faded out otherwise
  const want = MATCH.state === 'menu' && !UI.flow && !document.hidden && !(typeof MUS !== 'undefined' && MUS.off) ? 1 : 0;
  EFC_BRADIO.level += (want - EFC_BRADIO.level) * Math.min(1, dt * (want ? 1.2 : 3.5));
  G.amb.gain.value = EFC_BRADIO.level * Math.max(0, Math.min(1, Settings.music * Settings.volume));
}
/* Its own frame hook: the bench runs in the menus, where the raid tick does not */
let efcBradioLast = 0;
function efcBradioFrame(now) {
  requestAnimationFrame(efcBradioFrame);
  const dt = efcBradioLast ? Math.min(0.1, (now - efcBradioLast) / 1000) : 0; efcBradioLast = now;
  efcBradioTick(dt);
}
requestAnimationFrame(efcBradioFrame);
