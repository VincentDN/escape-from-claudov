/* Shooting range radio (owner, 5 December 2026): an old valve radio on a crate on the shooting platform plays our own Yantesian songs
   (ElevenLabs Music): the Yantis anthem ("Yantis Must Be Free", assets/music/radio-yantis-*.ogg) and, since 6 December, two takes of
   the lament "Lai-lo Yantis" sung by a woman (radio-lailo-*.ogg). It shifts between the two songs: a random anthem take, then a random
   lament take, and so on; the first song is picked at random when the range opens. The sound is spatialised at the set and dressed
   as old broadcast radio: a narrow 300 Hz to 3.4 kHz band, a nasal mid bump, valve saturation, a bed of static with crackles, and now and then the signal drifts and
   the static swells. F on the set switches it off and on. The raid music beds are kept off on the range so the two never overlap.
   Opened from the main menu, it picks up the menu song where the bench radio had it, so the song goes on without a jump (owner, 7 Dec 2026). */
const EFC_RADIO = {
  songs: [['radio-yantis-a', 'radio-yantis-b', 'radio-yantis-c'], ['radio-lailo-a', 'radio-lailo-b']], // the anthem, the lament: alternated
  get tracks() { return this.songs.flat(); },
  crate: { x0: -6.4, x1: -5.7, z0: 18.5, z1: 19.1, y0: 0.7, h: 1.42 }, // on the shooting platform by the firing line (owner, 5 Dec), far from the combat room; h: top
  size: [0.46, 0.3, 0.2], // the set: width, height, depth
  gain: 0.9, staticGain: 0.035, ref: 1.6, roll: 1.25, verb: 0.12,
  drift: [18, 45], // seconds between two signal drifts
};
const EFCR = { on: true, track: '', played: [], el: null, nodes: null, blocked: false, next: 0, drift: 0, obj: null, glow: null, gap: 0 };

/* ---------- The set: a walnut case, cloth grille, an amber dial, two knobs, a wire aerial ---------- */
function efcRadioLevel() {
  const C = EFC_RADIO.crate;
  box('crate', C.x0, C.x1, C.y0 || 0, C.h, C.z0, C.z1, { m: 'wood' });
}
function efcRadioYaw() { // turned a little towards the spawn so the dial faces the player
  const C = EFC_RADIO.crate, x = (C.x0 + C.x1) / 2, z = (C.z0 + C.z1) / 2;
  return Math.atan2(EFC_RANGE_SPAWN.x - x, EFC_RANGE_SPAWN.z - z) * 0.5;
}
function efcRadioBuild() {
  const C = EFC_RADIO.crate, [w, h, d] = EFC_RADIO.size, g = new THREE.Group(), meshes = [];
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0 }, o || {}));
  const part = (geo, m, x, y, z, hl) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); if (hl) meshes.push(o); return o; };
  const wood = mat(0x5a3418, { roughness: 0.45 }), cloth = mat(0x8a7656, { roughness: 0.95 }), brass = mat(0xb08d48, { metalness: 0.8, roughness: 0.35 });
  part(new THREE.BoxGeometry(w, h, d), wood, 0, h / 2, 0, true);
  part(new THREE.BoxGeometry(w * 1.02, 0.03, d * 1.04), wood, 0, h + 0.012, 0, true); // the lid lip
  part(new THREE.BoxGeometry(w * 0.52, h * 0.7, 0.006), cloth, -w * 0.2, h * 0.52, d / 2 + 0.002, true); // speaker cloth
  for (let i = -2; i <= 2; i++) part(new THREE.BoxGeometry(0.008, h * 0.7, 0.01), wood, -w * 0.2 + i * w * 0.1, h * 0.52, d / 2 + 0.006, true); // grille slats
  const dialM = mat(0xf0d9a0, { emissive: 0xffa640, emissiveIntensity: 0.9, roughness: 0.3 });
  part(new THREE.BoxGeometry(w * 0.3, h * 0.24, 0.006), dialM, w * 0.27, h * 0.68, d / 2 + 0.002);
  part(new THREE.BoxGeometry(0.004, h * 0.2, 0.004), mat(0xb02010), w * 0.25, h * 0.68, d / 2 + 0.007); // the needle
  for (const x of [w * 0.17, w * 0.37]) { const k = part(new THREE.CylinderGeometry(0.022, 0.025, 0.025, 12), brass, x, h * 0.3, d / 2 + 0.012, true); k.rotation.x = Math.PI / 2; }
  const aerial = part(new THREE.CylinderGeometry(0.003, 0.003, 0.5, 6), brass, w * 0.38, h + 0.22, -d * 0.3, true); aerial.rotation.z = -0.5;
  g.rotation.y = efcRadioYaw();
  g.position.set((C.x0 + C.x1) / 2, C.h + 0.001, (C.z0 + C.z1) / 2);
  g.name = 'range radio';
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, d + 0.1), new THREE.MeshBasicMaterial());
  hit.position.y = h / 2; hit.visible = false; g.add(hit);
  EFCR.obj = g; EFCR.glow = dialM;
  return { kind: 'radio', wkey: 'radio', name: 'Radio', pistol: false, obj: g, hit, meshes };
}
function efcRadioPos() { const p = new V3(); if (EFCR.obj) EFCR.obj.getWorldPosition(p); p.y += EFC_RADIO.size[1] * 0.5; return p; }

/* ---------- Sound: element -> band -> nasal bump -> valve drive -> + static -> panner at the set ---------- */
function efcRadioCurve(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
function efcRadioStatic(ctx) { // 4 s of hiss with sparse crackles, looped
  const sr = ctx.sampleRate, b = ctx.createBuffer(1, sr * 4, sr), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
  for (let k = 0; k < 70; k++) { const at = Math.floor(Math.random() * (d.length - 200)), a = rand(0.6, 1) * (Math.random() < 0.5 ? -1 : 1); for (let j = 0; j < 60; j++) d[at + j] += a * Math.exp(-j / 9); }
  return b;
}
function efcRadioGraph() {
  if (EFCR.nodes || typeof AU === 'undefined' || !AU.ctx || !AU.bus || !EFCR.el) return EFCR.nodes;
  const ctx = AU.ctx, N = {};
  try {
    N.src = ctx.createMediaElementSource(EFCR.el);
    N.hp = ctx.createBiquadFilter(); N.hp.type = 'highpass'; N.hp.frequency.value = 300; N.hp.Q.value = 0.8;
    N.lp = ctx.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 3400; N.lp.Q.value = 1.1;
    N.mid = ctx.createBiquadFilter(); N.mid.type = 'peaking'; N.mid.frequency.value = 1300; N.mid.Q.value = 1.2; N.mid.gain.value = 6;
    N.drive = ctx.createWaveShaper(); N.drive.curve = efcRadioCurve(2.2); N.drive.oversample = '2x';
    N.music = ctx.createGain(); N.music.gain.value = 1;
    N.hiss = ctx.createBufferSource(); N.hiss.buffer = efcRadioStatic(ctx); N.hiss.loop = true;
    N.hissBp = ctx.createBiquadFilter(); N.hissBp.type = 'bandpass'; N.hissBp.frequency.value = 2400; N.hissBp.Q.value = 0.6;
    N.hissG = ctx.createGain(); N.hissG.gain.value = EFC_RADIO.staticGain;
    N.out = ctx.createGain(); N.out.gain.value = EFCR.on ? EFC_RADIO.gain : 0;
    N.pan = ctx.createPanner(); N.pan.panningModel = 'equalpower'; N.pan.distanceModel = 'inverse'; N.pan.refDistance = EFC_RADIO.ref; N.pan.rolloffFactor = EFC_RADIO.roll; N.pan.maxDistance = 200;
    const p = efcRadioPos();
    if (N.pan.positionX) { N.pan.positionX.value = p.x; N.pan.positionY.value = p.y; N.pan.positionZ.value = p.z; } else N.pan.setPosition(p.x, p.y, p.z);
    N.src.connect(N.hp); N.hp.connect(N.lp); N.lp.connect(N.mid); N.mid.connect(N.drive); N.drive.connect(N.music); N.music.connect(N.out);
    N.hiss.connect(N.hissBp); N.hissBp.connect(N.hissG); N.hissG.connect(N.out);
    N.out.connect(N.pan); N.pan.connect(AU.bus);
    if (AU.verb) { N.verb = ctx.createGain(); N.verb.gain.value = EFC_RADIO.verb; N.pan.connect(N.verb); N.verb.connect(AU.verb); }
    N.hiss.start();
  } catch (e) { console.error('[efc] range radio: no audio graph', e); return null; }
  EFCR.nodes = N; return N;
}

/* ---------- The playlist: the other song from the one just played, in a random take ---------- */
function efcRadioPick() {
  const songs = EFC_RADIO.songs.map((takes) => takes.filter((id) => efcMusicUrl(id))).filter((takes) => takes.length);
  if (!songs.length) return '';
  const now = songs.findIndex((takes) => takes.includes(EFCR.track));
  const next = now < 0 ? Math.floor(Math.random() * songs.length) : (now + 1) % songs.length;
  const fresh = songs[next].filter((id) => id !== EFCR.track), pool = fresh.length ? fresh : songs[next];
  return pool[Math.floor(Math.random() * pool.length)];
}
function efcRadioTune(id, from) {
  if (!id) return;
  EFCR.track = id; EFCR.played.push(id);
  if (!EFCR.el) {
    EFCR.el = new Audio(); EFCR.el.preload = 'auto';
    EFCR.el.addEventListener('ended', () => { EFCR.gap = rand(2, 4); }); // a few seconds of static between two songs
  }
  EFCR.el.src = efcMusicUrl(id);
  efcRadioGraph();
  if (from) efcRadioPickUp(from); else efcRadioPlay();
}
/* Hand-over from the bench radio: seek to where the menu song is once this file can seek, play, and when it sounds, fade in over the
   bench's last 0.8 s (efcBradioHandover). No sound in time (blocked, slow file): the bench lets go and the radio plays as usual. */
function efcRadioPickUp(from) {
  const el = EFCR.el, N = EFCR.nodes, done = (how) => { if (typeof efcBradioHandover === 'function') efcBradioHandover(how); };
  if (N) { N.out.gain.cancelScheduledValues(AU.ctx.currentTime); N.out.gain.value = 0; }
  el.addEventListener('loadedmetadata', () => {
    const at = from.at();
    if (at > 0 && at < el.duration - 1) { try { el.currentTime = at; } catch (e) { /* not seekable: from the top */ } }
    efcRadioPlay();
  }, { once: true });
  el.addEventListener('playing', () => {
    const n = EFCR.nodes;
    if (n && EFCR.on) { const t = AU.ctx.currentTime; n.out.gain.cancelScheduledValues(t); n.out.gain.setValueAtTime(0, t); n.out.gain.linearRampToValueAtTime(EFC_RADIO.gain, t + 0.8); }
    done('done');
  }, { once: true });
  setTimeout(() => { if (EFCR.nodes && EFCR.on && EFCR.nodes.out.gain.value < 0.01) EFCR.nodes.out.gain.value = EFC_RADIO.gain; done('done'); }, 6000);
}
function efcRadioPlay() {
  if (!EFCR.el || !EFCR.on) return;
  let p; try { p = EFCR.el.play(); } catch (e) { p = null; }
  if (p && p.then) p.then(() => { EFCR.blocked = false; }, (e) => { if (e && e.name === 'NotAllowedError') EFCR.blocked = true; });
}
/* A typed #range URL reloads the page into the range, so the first play can be refused until the player clicks or presses a key */
function efcRadioUnblock() { if (EFCR.blocked && EFC_RANGE.active) { efcRadioGraph(); efcRadioPlay(); } }
addEventListener('pointerdown', efcRadioUnblock, true);
addEventListener('keydown', efcRadioUnblock, true);

function efcRadioSwitch() {
  EFCR.on = !EFCR.on;
  const N = efcRadioGraph();
  if (N) { const t = AU.ctx.currentTime; N.out.gain.cancelScheduledValues(t); N.out.gain.setValueAtTime(N.out.gain.value, t); N.out.gain.linearRampToValueAtTime(EFCR.on ? EFC_RADIO.gain : 0, t + 0.08); }
  if (EFCR.on) efcRadioPlay(); else if (EFCR.el) EFCR.el.pause();
  if (EFCR.glow) EFCR.glow.emissiveIntensity = EFCR.on ? 0.9 : 0;
  if (typeof sfxUi === 'function') sfxUi('click');
  return true;
}
function efcRadioStart() {
  EFCR.on = true; EFCR.track = ''; EFCR.played = []; EFCR.gap = 0; EFCR.drift = rand(EFC_RADIO.drift[0], EFC_RADIO.drift[1]);
  const N = EFCR.nodes; // a later visit in the same tab: the graph is still there, silenced when the range was left
  if (N) { N.out.gain.cancelScheduledValues(AU.ctx.currentTime); N.out.gain.value = EFC_RADIO.gain; }
  const from = typeof efcBradioHandover === 'function' ? efcBradioHandover() : null; // the menu song, if one is playing
  if (from && efcMusicUrl(from.id)) efcRadioTune(from.id, from); else { if (from) efcBradioHandover('done'); efcRadioTune(efcRadioPick()); }
}
/* Each logic step on the range: the next song after the gap, the signal drifting now and then */
function efcRadioTick(dt) {
  if (!EFC_RANGE.active || !EFCR.track) return;
  const N = efcRadioGraph();
  if (EFCR.gap > 0 && (EFCR.gap -= dt) <= 0) efcRadioTune(efcRadioPick());
  if (!N || !EFCR.on || (EFCR.drift -= dt) > 0) return;
  EFCR.drift = rand(EFC_RADIO.drift[0], EFC_RADIO.drift[1]);
  const t = AU.ctx.currentTime, len = rand(1.2, 3), low = rand(0.45, 0.75);
  N.music.gain.setValueAtTime(1, t); N.music.gain.linearRampToValueAtTime(low, t + len * 0.3); N.music.gain.linearRampToValueAtTime(1, t + len);
  N.hissG.gain.setValueAtTime(EFC_RADIO.staticGain, t); N.hissG.gain.linearRampToValueAtTime(EFC_RADIO.staticGain * 4, t + len * 0.3); N.hissG.gain.linearRampToValueAtTime(EFC_RADIO.staticGain, t + len);
  N.lp.frequency.setValueAtTime(3400, t); N.lp.frequency.linearRampToValueAtTime(2300, t + len * 0.3); N.lp.frequency.linearRampToValueAtTime(3400, t + len);
}
efcOn('tick', (dt) => efcRadioTick(dt));
efcOn('raid:begin', () => { if (EFC_RANGE.active) efcMusicEnd(true); }); // after 46-efc-music.js began its beds: none on the range
efcOn('match:left', () => { if (EFCR.el && !EFC_RANGE.active) EFCR.el.pause(); }); // the range itself is left through efcRadioLeave
/* Leaving the range in place (owner, 7 Dec 2026: no reload, the song goes on): the set falls silent, its static included, and the song it
   was playing goes back to the menu's bench radio at the same point (efcBradioTakeBack), the reverse of efcBradioHandover */
function efcRadioLeave() {
  const el = EFCR.el, N = EFCR.nodes;
  const song = el && EFCR.on && EFCR.track && !el.paused && !el.ended ? { id: EFCR.track, at: el.currentTime } : null;
  if (el) el.pause();
  if (N) { const t = AU.ctx.currentTime; N.out.gain.cancelScheduledValues(t); N.out.gain.setValueAtTime(N.out.gain.value, t); N.out.gain.linearRampToValueAtTime(0, t + 0.15); }
  EFCR.gap = 0;
  if (song && typeof efcBradioTakeBack === 'function') efcBradioTakeBack(song.id, song.at);
}
efcProvide('range:radio', () => ({ on: EFCR.on, track: EFCR.track, played: EFCR.played.slice(), graph: !!EFCR.nodes, blocked: EFCR.blocked }));
