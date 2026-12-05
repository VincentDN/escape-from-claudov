/* Escape From Claudov C21-10 wound sound (docs/plans/2026-12-03-realistic-combat-sound.md section 5): wounded soldiers cry,
   choke and go quiet, headshots are silent, bodies hit the ground in their gear, and the player's own wound puts their breathing
   in front. Raids only. Uses the C21 ElevenLabs takes (pack realism_body, loaded at raid start; docs/audio/c21/README.md).
   The host decides each reaction from the 'damage' filter (victims it simulates) and sends it to every player ('c21w'), so
   everyone hears the same cry at the same place. Settings.efcCries === false turns the vocals off (accessibility). */
const EFC_WOUND = {
  gap: 1.2, // s between two vocals of one body (plan section 5)
  last: new Map(), // victim key -> raid time of its last vocal (host)
  breathT: 0, // player's own breathing: seconds to the next breath
  log: null, // array: every reaction played { k, x, z } (tests)
};
/* Voices: men B1 to B6, women B7 to B12, same order (hit, hard hit, choke, dying, downed, stomach) */
const EFC_WOUND_VOICE = { m: ['c21_b1', 'c21_b2', 'c21_b3', 'c21_b4', 'c21_b5', 'c21_b6'], f: ['c21_b7', 'c21_b8', 'c21_b9', 'c21_b10', 'c21_b11', 'c21_b12'] };

function efcWoundOn() { return typeof Settings === 'undefined' || Settings.efcCries !== false; }
function efcWoundReady() { return typeof sfxReady === 'function' && sfxReady('realism_body'); }
/* One voice per soldier, stable for the raid: about one in four is a woman's (the plan's B7 to B12 rows) */
function efcWoundVoice(victim) {
  const key = String(victim.name || victim.id || ''); let h = 7;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 4 === 3 ? 'f' : 'm';
}
/* The reaction to one hit (plan section 5), or null for no sound beyond the existing impact. rnd: 0..1 numbers (tests pass fixed ones). */
function efcWoundPick(dmg, health, head, voice, rnd) {
  const V = EFC_WOUND_VOICE[voice] || EFC_WOUND_VOICE.m, kill = health - dmg <= 0;
  if (head) return { gore: kill ? 'c21_c3' : null, vocal: null, fall: kill }; // headshot: the silence after is the point
  if (kill) return { gore: 'c21_c1', vocal: rnd() < 0.5 ? V[3] : V[2], cut: 0.7, fall: true };
  if (dmg >= 50) return { gore: 'c21_c1', vocal: V[1] };
  return { gore: rnd() < 0.5 ? 'c21_c1' : null, vocal: rnd() < 0.7 ? (rnd() < 0.7 ? V[0] : V[5]) : null };
}

/* Host: every hit on a soldier it simulates. Returns nothing, so the damage passes through unchanged. */
efcOn('damage', (dmg, victim, attacker, weapon, head) => {
  if (!efcRaidMode() || !victim || victim.isPlayer || !(dmg > 0) || !victim.pos) return;
  const R = efcWoundPick(dmg, victim.health, head, efcWoundVoice(victim), Math.random);
  const key = victim.name || victim.id, now = MATCH.time;
  if (R.vocal && !R.fall && now - (EFC_WOUND.last.get(key) ?? -9) < EFC_WOUND.gap) R.vocal = null;
  if (R.vocal) EFC_WOUND.last.set(key, now);
  if (!R.vocal && !R.gore) return;
  const p = victim.pos;
  efcNetToAll('c21w', { x: +p.x.toFixed(2), y: +(p.y + 1.4).toFixed(2), z: +p.z.toFixed(2), v: R.vocal, g: R.gore, c: R.cut || 0, d: +(0.12 + Math.random() * 0.13).toFixed(3) });
});

/* Every machine: play the reaction the host sent */
efcNetOnClient('c21w', (m) => {
  if (!m || !(Math.abs(m.x) < 1e5 && Math.abs(m.z) < 1e5)) return;
  if (EFC_WOUND.log) EFC_WOUND.log.push({ v: m.v, g: m.g, x: m.x, z: m.z });
  if (!AU.ready || !efcWoundReady()) return;
  const pos = new V3(m.x, m.y, m.z), d = pos.distanceTo(camera.position);
  if (d > 60) return; // a hit 150 m away is not heard: the target's own sound is the only confirmation
  if (m.g && d < 25 && sfxHas(m.g)) sfxAt(m.g, pos, 0.5, { ref: 4, roll: 1.2, verb: 0.05 });
  if (m.v && efcWoundOn() && sfxHas(m.v)) {
    const v = sfxAt(m.v, pos, 0.9, { delay: clamp(+m.d || 0.15, 0, 0.4), ref: 5, roll: 1.1, verb: 0.12 });
    if (v && m.c > 0) sfxFadeOut(v, AU.ctx.currentTime + m.c, 0.08); // a dying cry cut short
  }
});

/* C16-9 downed: the downed cry (B5 men, B11 women) where the player went down, on every machine */
efcOn('downed', (e, on) => {
  if (!on || !e || !e.pos || !AU.ready || !efcWoundReady() || !efcWoundOn()) return;
  const v = EFC_WOUND_VOICE[efcWoundVoice(e)][4];
  if (!sfxHas(v)) return;
  if (e === PL.ent) sfxPlay(v, uiOut(0.55), AU.ctx.currentTime + 0.1, {});
  else sfxAt(v, new V3(e.pos.x, e.pos.y + 0.4, e.pos.z), 0.9, { delay: 0.1, ref: 5, roll: 1.1, verb: 0.12 });
});

/* Bodies in gear hitting the ground: the recorded gear fall under the engine's fall (concrete C6, soft ground C7) */
function efcWoundBodyFall(pos, k) {
  if (!efcRaidMode() || !efcWoundReady() || !CURMAP.def) return;
  const sf = surfaceAt(pos), soft = sf === 'dirt' || sf === 'grass' || sf === 'sand' || sf === 'snow' || sf === 'leaf' || sf === 'ground';
  sfxAt(soft ? 'c21_c7' : 'c21_c6', pos, 0.55 * clamp(k, 0.4, 1.2), { ref: 4, roll: 1.2, verb: 0.08 });
}
/* Raids: the engine's hit marker and sound stay off; 'hit:confirm' gives the hit to the raid marker (75-efc-hitmarker.js, owner ask 5 Dec) */
function efcHitMarkerSound(head, kill, chain) {
  if (!efcRaidMode()) return true;
  efcEmit('hit:confirm', !!head, !!kill, chain || 1); return false;
}

/* The player's own wound: shaky breaths in front of the mix below 60 health, closer together below 30 */
efcOn('tick', (dt) => {
  const e = PL.ent;
  if (!AU.ready || !efcWoundReady() || !e.alive || e.health >= 60 || !efcWoundOn()) { EFC_WOUND.breathT = 0; return; }
  EFC_WOUND.breathT -= dt;
  if (EFC_WOUND.breathT > 0) return;
  const low = e.health < 30;
  EFC_WOUND.breathT = (low ? 1.3 : 2.2) + Math.random() * (low ? 0.6 : 1.2);
  sfxPlay('c21_b13', uiOut(low ? 0.5 : 0.32), AU.ctx.currentTime, { rate: rand(0.94, 1.04) });
});
efcOn('raid:begin', () => {
  EFC_WOUND.last.clear(); EFC_WOUND.breathT = 0;
  if (AU.ctx && SFX_PACKS.realism_body) sfxLoad('realism_body');
});
