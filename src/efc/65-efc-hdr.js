/* C21-9 HDR window: in raids the loudest shot or blast heard in the last 300 ms sets the top of a 30 dB window, and the world
   bus (footsteps, foley, ambience, voices: everything on AU.bus, not the gun buses) is ducked by however far it sits under
   that window, up to 20 dB, released over 1.5 s. Footsteps vanish under a firefight and come back in the silence after.
   Levels are rough dB SPL: a shot is 150 dB at 1 m (125 suppressed, 158 for loud weapons and blasts), falling 6 dB per doubling of distance;
   the world bus is taken as 85 dB. Sits in front of the engine's own short duck (duckMix), which still answers own shots.
   Audio settings: "Loud shots mask quiet sounds". */
Settings.efcHdr ??= true;
const EFC_HDR = { node: null, ctx: null, seen: new WeakSet(), recent: [], win: 30, hold: 0.3, release: 1.5, bus: 85, max: 20, db: 0 };

/* Level in dB SPL at the listener for a sound event at distance d */
function efcHdrLevel(d, ev) { return (ev.quiet ? 125 : ev.loud ? 158 : 150) - 20 * Math.log10(Math.max(d, 1)); }
/* Duck in dB for the world bus under a window whose top is `top` dB, pure */
function efcHdrDuck(top) { return clamp(top - EFC_HDR.win - EFC_HDR.bus, 0, EFC_HDR.max); }

function efcHdrNode() {
  if (EFC_HDR.node && EFC_HDR.ctx === AU.ctx) return EFC_HDR.node;
  if (!AU.ctx || !AU.bus || !AU.duck) return null;
  const g = AU.ctx.createGain();
  AU.bus.disconnect(); AU.bus.connect(g); g.connect(AU.duck);
  Object.assign(EFC_HDR, { node: g, ctx: AU.ctx, db: 0 });
  return g;
}

function efcHdrSet(db) {
  const g = efcHdrNode(); if (!g) return;
  const t = AU.ctx.currentTime, down = db > EFC_HDR.db;
  if (db === EFC_HDR.db || (db && Math.abs(db - EFC_HDR.db) < 0.5)) return;
  EFC_HDR.db = db;
  g.gain.cancelScheduledValues(t);
  g.gain.setTargetAtTime(Math.pow(10, -db / 20), t, down ? 0.01 : EFC_HDR.release / 3);
}

efcOn('raid:begin', () => {
  EFC_HDR.recent.length = 0; EFC_HDR.seen = new WeakSet();
  if (typeof soundEvents !== 'undefined') for (const ev of soundEvents) EFC_HDR.seen.add(ev);
  if (AU.ready) efcHdrSet(0);
});
efcOn('raid:over', () => { if (AU.ready) efcHdrSet(0); });

efcOn('tick', () => {
  if (!AU.ready || typeof soundEvents === 'undefined' || !PL.ent) return;
  const now = AU.ctx.currentTime, l = camera.position;
  for (let i = soundEvents.length - 1; i >= 0; i--) {
    const ev = soundEvents[i]; if (EFC_HDR.seen.has(ev)) break;
    EFC_HDR.seen.add(ev);
    EFC_HDR.recent.push({ t: now, db: efcHdrLevel(ev.who === PL.ent ? 0 : ev.pos.distanceTo(l), ev) });
  }
  while (EFC_HDR.recent.length && now - EFC_HDR.recent[0].t > EFC_HDR.hold) EFC_HDR.recent.shift();
  const top = EFC_HDR.recent.reduce((m, r) => Math.max(m, r.db), 0);
  efcHdrSet(Settings.efcHdr === false ? 0 : efcHdrDuck(top));
});
