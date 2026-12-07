/* Escape From Claudov C36 (burndown BD-25): soldier pain voices, plates for hostiles and squad reactions (owner, 7 Dec 2026).
   Plates: Wardens in a vest or chest rig (SKINS[id].plates, 81-efc-warden-outfits.js) and some Scavengers wear plates. A body hit
   (not head, arms or legs) on a plate is cut to EFC_PAIN.cut, rings the steel plate (spark and plate sound on every machine, net
   message 'c36p') and emits 'bot:plateHit'. After the plate's hits run out it breaks and hits are flesh again. The host decides.
   Pain vocals: the C21 wound reaction (56-efc-wounds.js, filter 'wound:vocal') plays our pain banks pain_<g>_<kind>_v<n> instead of
   the generic C21 cries, so every soldier keeps one voice (g: w Wardens, s Scavengers, x specials; n 0..3 from his name). Kinds: hit,
   plate (winded), down (falling cry), death (cut short); headshots stay silent. Positional, not radio-processed (pack pain).
   Lines (barks, so captions, cooldowns and replication follow 45b): plate_ok from the plated soldier, wounded once a life below half
   health, buddy_down from the nearest squadmate naming the fallen soldier's callsign (each soldier gets one, EFC_CALLSIGNS), which
   then looks toward the body. Wardens get it through their post (40-efc-wardens.js 'died', service 'pain:downCall'); Scavengers here.
   Wardens and specials speak Imperial, Scavengers the bark language (docs/barks.md). */
for (const [k, v] of Object.entries({ platesOn: true })) if (EFC.cfg[k] === undefined) EFC.cfg[k] = v;
const EFC_PAIN = {
  cut: 0.45, // share of a body hit that passes a plate (0.22 until 7 Dec 2026: Wardens took twice the AK hits; owner found raids too hard)
  maxHits: 2, // plate hits per life at most, before the elite bonus (outfits list 3 or 4)
  scavPlate: 0.35, // chance that a Scavenger wears one plate
  scavHits: 2, eliteBonus: 1,
  okChance: 0.55, okDelay: 0.9, // plate_ok after a plate hit the soldier survives
  woundChance: 0.6, woundDelay: 0.8, // wounded once a life, when a flesh hit leaves less than half health
  buddyRange: 30, // m: a Scavenger within this range of a fallen Scavenger reacts
  lookFor: 1.6, // s the reacting squadmate looks at the body
  pending: [], // host: delayed lines { b, kind, at, life }
  next: 0, // host: next callsign index this raid
  log: null, // tests: [{ ev, ... }]
};

/* ---------- Who wears what ---------- */
function efcPainGroup(b) { return b.squad === 's' ? 's' : b.efcElite || b.efcShield || b.efcBarkVoice === 'h' || b.efcBarkVoice === 'x' ? 'x' : 'w'; }
function efcPainHash(s) { let h = 23; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function efcPainVoice(b) { return efcPainHash(b.name || b.id) % 4; }
/* Plate hits for a fresh life: by outfit for Wardens, by chance for Scavengers; none for the Shield Warden (his shield is his armour)
   and the Marksman (cloak, no rig) */
function efcPlateCount(b) {
  if (!EFC.cfg.platesOn || b.efcShield || b.efcShwMade || b.efcMarksman) return 0;
  if (b.squad === 's') return Math.random() < EFC_PAIN.scavPlate ? EFC_PAIN.scavHits : 0;
  if (b.squad !== 'w') return 0;
  const n = (typeof SKINS !== 'undefined' && SKINS[b.skin] && SKINS[b.skin].plates) || 0;
  return n > 0 ? Math.min(n, EFC_PAIN.maxHits) + (b.efcElite ? EFC_PAIN.eliteBonus : 0) : 0;
}
function efcPlates(b) {
  if (!b.efcPlate || b.efcPlate.life !== b.spawnAt) b.efcPlate = { life: b.spawnAt, hits: efcPlateCount(b), said: false };
  return b.efcPlate;
}
/* Per-soldier callsign, dealt in roster order at raid start (and to latecomers when first needed) */
function efcSoldierCall(b) {
  if (!b.efcCallsign) b.efcCallsign = efcPostCall(EFC_PAIN.next++);
  return b.efcCallsign;
}
efcOn('scav:assign', () => {
  if (!efcRaidMode() || !efcIsHost()) return;
  EFC_PAIN.next = 0;
  for (const b of entities) if (!b.isPlayer && !b.isRemote && (b.squad === 'w' || b.squad === 's')) { b.efcCallsign = null; efcSoldierCall(b); }
});

/* ---------- Plates (host: the 'damage' filter runs on the machine that simulates the victim) ---------- */
efcOn('damage', (dmg, v, a, weapon, head) => {
  if (!efcRaidMode() || !v || v.isPlayer || v.isRemote || head || !(dmg > 0) || !v.alive) return undefined;
  if (!v.lastForce || v.lastForce.part !== 'body' || v.lastForce.radial) return undefined; // arms and legs read 'legs'; blasts are not plate hits
  const P = efcPlates(v); if (P.hits <= 0) return undefined;
  P.hits--;
  const broke = P.hits <= 0, out = dmg * EFC_PAIN.cut;
  v.efcPlateAt = MATCH.time; // 56-efc-wounds.js: no blood spray sound, the winded grunt instead of a cry
  const c = entChest(v, new V3()), d = v.lastForce.dir;
  efcNetToAll('c36p', { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), nx: d ? +(-d.x).toFixed(2) : 0, nz: d ? +(-d.z).toFixed(2) : 1, b: broke ? 1 : 0 });
  efcEmit('bot:plateHit', v, { broke, dmg: out, cut: dmg - out, left: P.hits, attacker: a });
  if (EFC_PAIN.log) EFC_PAIN.log.push({ ev: 'plate', n: v.name, broke, dmg: out });
  if (v.health - out > 0 && !P.said && Math.random() < EFC_PAIN.okChance) { P.said = true; efcPainLater(v, 'plate_ok', EFC_PAIN.okDelay); }
  return out;
});
/* Every machine: the plate rings (our plate take if the pain pack has it, else the engine's steel impact) and sparks */
efcNetOnClient('c36p', (m) => {
  if (!m || !(Math.abs(m.x) < 1e5 && Math.abs(m.z) < 1e5) || typeof AU === 'undefined' || !AU.ready) return;
  const p = new V3(m.x, m.y, m.z), n = new V3(+m.nx || 0, 0.25, +m.nz || 0).normalize();
  if (typeof impactFx === 'function') impactFx(p, n, 'metal', !!m.b, true);
  const id = m.b ? 'c36_plate_break' : 'c36_plate';
  if (typeof sfxHas === 'function' && sfxHas(id)) sfxAt(id, p, 0.85, { ref: 5, roll: 1.1, verb: 0.08 });
  else if (typeof sfxImpact === 'function') sfxImpact(p, 'metal');
});

/* ---------- Pain vocals: the C21 wound reaction picks our banks ---------- */
function efcPainBank(b, kind) { return `pain_${efcPainGroup(b)}_${kind}_v${efcPainVoice(b)}`; }
efcOn('wound:vocal', (vocal, v, R, head) => {
  if (head || v.isPlayer || (v.squad !== 'w' && v.squad !== 's')) return undefined;
  let kind = null;
  if (v.efcPlateAt === MATCH.time && !R.fall) kind = 'plate';
  else if (R.fall) kind = Math.random() < 0.5 ? 'down' : 'death';
  else if (vocal) kind = 'hit';
  if (!kind) return undefined;
  const bank = efcPainBank(v, kind);
  if (typeof sfxHas === 'function' && !sfxHas(bank)) return undefined; // pack not built: the C21 cry stays
  if (kind === 'down') R.cut = 1.3;
  if (kind === 'plate') R.gore = null;
  return bank;
});
/* Wounded: once a life, after a flesh hit that leaves less than half health */
efcOn('damage', (dmg, v, a, weapon, head) => {
  if (!efcRaidMode() || !v || v.isPlayer || v.isRemote || !(dmg > 0) || v.efcPlateAt === MATCH.time) return undefined;
  if (v.squad !== 'w' && v.squad !== 's') return undefined;
  const left = v.health - dmg;
  if (left <= 0 || left >= 50 || v.efcWoundSaid === v.spawnAt) return undefined;
  v.efcWoundSaid = v.spawnAt;
  if (Math.random() < EFC_PAIN.woundChance) efcPainLater(v, 'wounded', EFC_PAIN.woundDelay);
  return undefined;
});

/* ---------- Delayed lines (raid time, host) ---------- */
function efcPainLater(b, kind, delay, data) {
  if (!efcIsHost()) return;
  EFC_PAIN.pending.push({ b, kind, at: MATCH.time + delay, life: b.spawnAt, data });
}
efcOn('tick', () => {
  if (!EFC_PAIN.pending.length) return;
  if (!efcIsHost() || !efcRaidLive()) { EFC_PAIN.pending.length = 0; return; }
  const now = MATCH.time;
  EFC_PAIN.pending = EFC_PAIN.pending.filter((p) => {
    if (now < p.at) return true;
    if (p.b.alive && p.b.spawnAt === p.life) {
      const bark = efcBark(p.b, p.kind, p.data || {});
      if (EFC_PAIN.log) EFC_PAIN.log.push({ ev: 'line', n: p.b.name, kind: p.kind, said: !!bark });
    }
    return false;
  });
});

/* ---------- A soldier goes down: the nearest squadmate names him and looks ---------- */
/* For the Warden post reaction (40-efc-wardens.js): the bark to give, with the fallen soldier's callsign */
function efcPainDownCall(v, mate) {
  if (!v || !mate) return null;
  if (EFC_PAIN.log) EFC_PAIN.log.push({ ev: 'down', n: v.name, by: mate.name, call: efcSoldierCall(v) });
  if (v.pos && typeof botLookAt === 'function') botLookAt(mate, v.pos, MATCH.time, EFC_PAIN.lookFor);
  return { kind: 'buddy_down', data: { call: efcSoldierCall(v) } };
}
efcProvide('pain:downCall', efcPainDownCall);
/* Scavengers have no posts: the nearest living Scavenger within range reacts */
efcOn('died', (v, a) => {
  if (!efcRaidMode() || !efcIsHost() || !v || v.isPlayer || v.isRemote || v.squad !== 's' || !a || a === v) return;
  let mate = null, best = EFC_PAIN.buddyRange ** 2;
  for (const o of entities) {
    if (o === v || !o.alive || o.off || o.isPlayer || o.isRemote || o.squad !== 's') continue;
    const d = o.pos.distanceToSquared(v.pos); if (d < best) { best = d; mate = o; }
  }
  const C = mate && efcPainDownCall(v, mate);
  if (C) efcCall('bark:before', mate, C.kind, () => {}, () => true, C.kind, C.data);
});

efcOn('raid:begin', () => {
  EFC_PAIN.pending.length = 0;
  if (typeof AU !== 'undefined' && AU.ctx && typeof SFX_PACKS !== 'undefined' && SFX_PACKS.pain) sfxLoad('pain');
});
efcOn('raid:over', () => { EFC_PAIN.pending.length = 0; });
efcOn('match:left', () => { EFC_PAIN.pending.length = 0; });
