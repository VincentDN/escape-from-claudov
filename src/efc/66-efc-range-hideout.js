/* Shooting range ambience (owner, 5 December 2026): the Partisan Project hideout bed in place of the harbour water. Looped beds of a
   large room, distant walla and a lamp hum, and every 7 to 20 seconds a radio call between squelches somewhere across the building.
   All CC0 Freesound recordings from Partisan's warehouse set (assets/music/range-hideout-*.ogg, credits in assets/music/credits.json).
   It sits under the anthem radio (66-efc-range-radio.js): beds at a third of its level or less, calls band-limited and far off.
   Driven by the map's ambience hook (setAmbience in src/05-audio.js), so it follows the menus and the effects mix like any map bed. */
const EFC_HIDEOUT = {
  beds: [
    { ids: ['amb-room-1', 'amb-room-2', 'amb-room-3'], level: 0.3, pan: 0 },
    { ids: ['voices-1', 'voices-2', 'voices-3'], level: 0.12, pan: -0.35, lp: 5200 },
    { ids: ['hum-1'], level: 0.025, pan: 0.2 },
  ],
  calls: ['radio-chatter-1', 'radio-chatter-2', 'radio-chatter-3', 'radio-chatter-4'],
  squelch: ['radio-squelch-1', 'radio-squelch-2', 'radio-squelch-3', 'radio-squelch-4'],
  callLevel: 0.1, every: [7, 20], verb: 0.25,
};
const EFCH = { gen: 0, on: false, out: null, srcs: [], bufs: new Map(), next: 0, calls: 0, beds: 0 };

function efcHideoutBuf(id) {
  const url = efcMusicUrl('range-hideout-' + id);
  if (!url || !AU.ctx) return Promise.resolve(null);
  if (!EFCH.bufs.has(id)) {
    EFCH.bufs.set(id, fetch(url).then((r) => r.arrayBuffer()).then((b) => AU.ctx.decodeAudioData(b)).catch(() => null));
  }
  return EFCH.bufs.get(id);
}
/* one source: (radio band) -> tone -> gain -> pan -> the hideout output, with a send to the room reverb */
function efcHideoutVoice(buf, o) {
  const ctx = AU.ctx, t = ctx.currentTime + (o.when || 0), src = ctx.createBufferSource();
  src.buffer = buf; src.loop = !!o.loop;
  let node = src;
  if (o.radio) {
    const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 2900;
    node.connect(hp); hp.connect(lp); node = lp;
  }
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = o.lp || 16000;
  const g = ctx.createGain(), pan = ctx.createStereoPanner();
  g.gain.setValueAtTime(o.fade ? 0.0001 : o.level, t);
  if (o.fade) g.gain.linearRampToValueAtTime(o.level, t + o.fade);
  pan.pan.value = o.pan || 0;
  node.connect(tone); tone.connect(g); g.connect(pan); pan.connect(EFCH.out);
  if (AU.verb) { const v = ctx.createGain(); v.gain.value = EFC_HIDEOUT.verb * (o.radio ? 2 : 1); pan.connect(v); v.connect(AU.verb); }
  src.start(t);
  if (o.loop) EFCH.srcs.push(src); else src.onended = () => { try { pan.disconnect(); } catch (e) { /* already gone */ } };
  return src;
}
function efcHideoutStart() {
  if (EFCH.out || !AU.ctx || !AU.bus) return;
  const ctx = AU.ctx;
  EFCH.out = ctx.createGain(); EFCH.out.gain.value = 0.0001; EFCH.out.gain.setTargetAtTime(1, ctx.currentTime, 1.2); EFCH.out.connect(AU.bus);
  EFCH.next = rand(3, 8); EFCH.beds = 0;
  const gen = ++EFCH.gen; // a bed still loading from an earlier start must not join this one
  for (const B of EFC_HIDEOUT.beds) {
    efcHideoutBuf(B.ids[Math.floor(Math.random() * B.ids.length)]).then((buf) => {
      if (!buf || !EFCH.out || gen !== EFCH.gen) return;
      EFCH.beds++;
      efcHideoutVoice(buf, { level: B.level, pan: B.pan, lp: B.lp, loop: true, fade: 2 });
    });
  }
}
function efcHideoutStop() {
  if (!EFCH.out) return;
  const out = EFCH.out, srcs = EFCH.srcs.splice(0), t = AU.ctx.currentTime;
  EFCH.out = null; EFCH.gen++;
  out.gain.setTargetAtTime(0.0001, t, 0.3);
  setTimeout(() => { for (const s of srcs) { try { s.stop(); } catch (e) { /* not started */ } } try { out.disconnect(); } catch (e) { /* gone */ } }, 1500);
}
/* a radio call across the building: squelch, the call, squelch */
async function efcHideoutCall() {
  const H = EFC_HIDEOUT, pick = (a) => a[Math.floor(Math.random() * a.length)];
  const [call, sq1, sq2] = await Promise.all([efcHideoutBuf(pick(H.calls)), efcHideoutBuf(pick(H.squelch)), efcHideoutBuf(pick(H.squelch))]);
  if (!call || !EFCH.out) return;
  const pan = rand(-0.8, 0.8), level = H.callLevel * rand(0.7, 1), lp = rand(2200, 3400);
  if (sq1) efcHideoutVoice(sq1, { level: level * 0.8, pan, lp, radio: true });
  efcHideoutVoice(call, { level, pan, lp, radio: true, when: 0.25 });
  if (sq2) efcHideoutVoice(sq2, { level: level * 0.8, pan, lp, radio: true, when: 0.35 + call.duration });
  EFCH.calls++;
}
/* the map's ambience hook (MAP_DEFS.range.ambience) */
function efcHideoutSet(on) {
  EFCH.on = !!on;
  if (on) efcHideoutStart(); else efcHideoutStop();
}
efcOn('tick', (dt) => {
  if (!EFCH.out || !EFC_RANGE.active) return;
  if ((EFCH.next -= dt) > 0) return;
  EFCH.next = rand(EFC_HIDEOUT.every[0], EFC_HIDEOUT.every[1]);
  efcHideoutCall().catch(() => {});
});
efcOn('match:left', () => efcHideoutSet(false));
efcProvide('range:hideout', () => ({ on: EFCH.on, playing: !!EFCH.out, beds: EFCH.beds, calls: EFCH.calls }));
