/* Escape From Claudov: every gun the player fires (unsuppressed) plays the intense C21 AK take, adapted to its calibre. Owner, 5 Dec
   2026: A2 and A3 were "much more intense" than the game's shots, so the M4, AK and MP5 got their own G takes (ElevenLabs SFX v3,
   tools/sfx/c21_gunshots.py, pack realism_fire), then 40 % less loudness and reverb. Owner, 6 Dec: "the intense gun sounds on the
   AK47 are a great basis; tune that down by another 35 % and make sure every gun uses heavy massive sounds like the AK, adapted to
   their calibre". So every gun now plays the AK pair (G3 open air, G4 street), pitched, levelled and given reverb by calibre. The open
   take plays under open sky, the street take in streets and indoors (listener space from 57-efc-spaces.js, else VM.sky). sfxGun
   (src/05-audio.js) asks efcOwnShot for the bank, pitch, gain and sends; null keeps the engine's own shot. G1, G2, G5 and G6 stay
   on the #c21 page. Setting: Settings.efcOwnShot (on unless switched off). */
const EFC_OWN_SHOT = {
  takes: ['c21_g3', 'c21_g4'], // AK open air, AK street
  // The AK chain at 0.39 is the reference level (1.0 was the first "louder" pass; then 40 % and 35 % off). Other guns are matched
  // to it whatever their engine gain (fp, class gain, heavy drive), then scaled by their calibre below.
  gain: 0.39,
  verb: 0.70, // reverb send (absolute; 1.8, then 1.08, now 35 % less)
  echo: 0.27, // echo send (absolute: the AK's 0.46 times 0.585)
  // bank: [rate, gain, reverb] relative to the AK (7.62x39). Lower rate = deeper, bigger.
  calibre: {
    ak: [1.0, 1.0, 1.0], rifle: [1.06, 0.9, 1.0], famas: [1.08, 0.88, 1.0], battle: [0.94, 1.12, 1.1],
    dmr: [0.92, 1.15, 1.2], sniper: [0.88, 1.25, 1.35], sniper50: [0.78, 1.4, 1.5],
    shotgun: [0.86, 1.2, 1.15], aa12: [0.9, 1.1, 1.1],
    smg: [1.15, 0.75, 0.85], mp7: [1.22, 0.68, 0.8], smg45: [1.08, 0.82, 0.9], vector: [1.1, 0.8, 0.85],
    pistol: [1.18, 0.72, 0.85], glock: [1.2, 0.68, 0.8], pistol45: [1.1, 0.8, 0.9], pistol50: [0.96, 1.05, 1.05],
  },
  hold: 0.9, // indoors the engine cuts a sample's tail at 0.16 s; the tail is the point, so it rings this long first
  street: ['urban', 'corridor', 'hall', 'concrete', 'room_s'],
  log: [],
};

/* The engine's own-shot gain for a profile, before the sample: fp, sample scale, class gain, heavy drive */
function efcOwnShotChain(S) {
  return S.fp * (S.smp || 1) * (typeof GUN_CLS_GAIN !== 'undefined' && GUN_CLS_GAIN[S.cls] || 1) * (S.heavy ? S.heavy.drive : 1);
}

function efcOwnShotOn() { return typeof Settings === 'undefined' || Settings.efcOwnShot !== false; }

/* Space of the shot: 'street' or 'open' */
function efcOwnShotSpace() {
  const cur = typeof EFC_SPACE !== 'undefined' && EFC_SPACE.cur;
  if (cur) return EFC_OWN_SHOT.street.includes(cur) ? 'street' : 'open';
  const sky = typeof VM === 'undefined' || VM.sky === undefined ? 1 : VM.sky;
  return sky < 0.65 ? 'street' : 'open';
}

/* { id, rate, gain, verb, echo, hold, space } for the player's shot with this gun profile, or null */
function efcOwnShot(S) {
  if (!S || S.sup || !efcOwnShotOn()) return null;
  const c = EFC_OWN_SHOT.calibre[S.bank]; if (!c) return null;
  if (!sfxReady('realism_fire')) { if (typeof sfxLoad === 'function') sfxLoad('realism_fire'); return null; }
  const space = efcOwnShotSpace(), id = EFC_OWN_SHOT.takes[space === 'street' ? 1 : 0];
  if (!sfxHas(id)) return null;
  const ref = typeof GUNSND !== 'undefined' && GUNSND.ak ? efcOwnShotChain(GUNSND.ak) : 0.68;
  const gain = EFC_OWN_SHOT.gain * c[1] * ref / efcOwnShotChain(S);
  EFC_OWN_SHOT.log.push({ bank: S.bank, id, space });
  if (EFC_OWN_SHOT.log.length > 30) EFC_OWN_SHOT.log.shift();
  return { id, rate: c[0], gain, verb: EFC_OWN_SHOT.verb * c[2], echo: EFC_OWN_SHOT.echo * c[2], hold: EFC_OWN_SHOT.hold, space };
}

efcOn('raid:begin', () => { EFC_OWN_SHOT.log.length = 0; });
