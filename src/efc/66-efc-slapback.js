/* C21-8 slapback (plan section 3.2): in raids the engine's fixed street echoes (0.19 s and 0.43 s) give way to up to three
   single reflections off the walls the space probe measured around the listener: delay 2 x distance / 343, gain falling with
   distance, low-passed at 2.5 kHz. Outdoors only; indoors the room IR carries the reflections. Out of a raid, or with Room
   acoustics off, the engine's echoes come back. Works by putting our own node in place of AU.echo, which each shot looks up
   when it plays, and feeding the engine's echo network through a gate behind it. */
const EFC_SLAP = { ctx: null, input: null, gate: null, taps: [], walls: [], on: null, log: [] };

/* Up to three reflections from the 8 measured wall distances (one per ray): nearest first, 1.5 to 58 m, pure */
function efcSlapTaps(walls) {
  const order = walls.map((d, i) => ({ d, i })).filter((w) => w.d >= 1.5 && w.d < 58).sort((a, b) => a.d - b.d), out = [];
  for (const w of order) {
    out.push({ i: w.i, delay: (2 * w.d) / 343, gain: clamp(3 / w.d, 0.08, 0.45) });
    if (out.length === 3) break;
  }
  return out;
}

function efcSlapNodes() {
  if (EFC_SLAP.ctx === AU.ctx && EFC_SLAP.input) return true;
  if (!AU.ctx || !AU.echo || !AU.wpnG) return false;
  const ctx = AU.ctx, input = ctx.createGain(), gate = ctx.createGain();
  input.connect(gate); gate.connect(AU.echo);
  const taps = [0, 1, 2].map(() => {
    const d = ctx.createDelay(1), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 2500; g.gain.value = 0;
    input.connect(d); d.connect(lp); lp.connect(g); g.connect(AU.wpnG);
    return { d, g };
  });
  Object.assign(EFC_SLAP, { ctx, input, gate, taps, orig: AU.echo });
  AU.echo = input;
  return true;
}

/* Apply: walls from the probe when outdoors in a raid, else the engine's echoes */
function efcSlapApply(sp) {
  if (!efcSlapNodes()) return;
  const raid = efcRaidLive() && efcSpaceOn(), outdoor = raid && sp && sp.roof === null;
  const taps = outdoor ? efcSlapTaps(sp.walls) : [], t = AU.ctx.currentTime;
  EFC_SLAP.gate.gain.setTargetAtTime(raid ? 0 : 1, t, 0.05);
  EFC_SLAP.taps.forEach((n, k) => {
    const tap = taps[k];
    n.g.gain.setTargetAtTime(tap ? tap.gain : 0, t, 0.08);
    if (tap) n.d.delayTime.setTargetAtTime(tap.delay, t, 0.08);
  });
  EFC_SLAP.on = raid; EFC_SLAP.walls = taps;
  EFC_SLAP.log.push(taps.map((x) => +x.delay.toFixed(3))); if (EFC_SLAP.log.length > 30) EFC_SLAP.log.shift();
}

let efcSlapLast = null;
efcOn('tick', () => {
  if (!AU.ready) return;
  const sp = EFC_SPACE.last || null;
  if (sp === efcSlapLast && EFC_SLAP.on === (efcRaidLive() && efcSpaceOn())) return;
  efcSlapLast = sp; efcSlapApply(sp);
});
efcOn('raid:over', () => { if (AU.ready) { EFC_SPACE.last = null; efcSlapLast = null; efcSlapApply(null); } });
