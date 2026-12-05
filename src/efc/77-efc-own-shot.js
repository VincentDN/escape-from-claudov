/* Escape From Claudov: the player's own M4, AK and MP5 shots use the intense C21 G takes (owner, 5 Dec 2026: "A2 and A3 are
   much more intense than most firing sounds in the game; refactor the main M4, AK and MP5 sounds to use something like this,
   louder and with more reverb"). Two takes per gun, both ElevenLabs SFX v3 (tools/sfx/c21_gunshots.py, pack realism_fire):
   an open-air report with a long rolling echo, and a narrow-street report with slapback and flutter. The open take plays under
   open sky, the street take in streets and indoors (the listener space from 57-efc-spaces.js, else VM.sky). sfxGun
   (src/05-audio.js) asks efcOwnShot for the bank and the extra gain, reverb and echo; null keeps the engine's own shot.
   Setting: Settings.efcOwnShot (on unless switched off). */
const EFC_OWN_SHOT = {
  banks: { rifle: ['c21_g1', 'c21_g2'], ak: ['c21_g3', 'c21_g4'], smg: ['c21_g5', 'c21_g6'] },
  // The G takes sit at -22 LUFS with peaks near -1.2 dBFS; the engine's own-shot takes sit at about -27 LUFS, -4 dBFS. At 1.0 the
  // G takes were the first "louder" pass (about +3 dB at the crack, +5 dB of body, then the long tail). The HDR window and the bus limiter
  // keep the sum in check.
  gain: { rifle: 0.6, ak: 0.6, smg: 0.6 }, // owner, 5 Dec 23:50: "a little too intense, take them down by 40 %" (was 1.0)
  verb: 1.08, // reverb send, times the engine's (owner asked more reverb, then 40 % less: was 1.8)
  echo: 0.9, // echo send, times the engine's (was 1.5, 40 % less)
  hold: 0.9, // indoors the engine cuts a sample's tail at 0.16 s; the G tail is the point, so it rings this long first
  street: ['urban', 'corridor', 'hall', 'concrete', 'room_s'],
  log: [],
};

function efcOwnShotOn() { return typeof Settings === 'undefined' || Settings.efcOwnShot !== false; }

/* Space of the shot: 'street' or 'open' */
function efcOwnShotSpace() {
  const cur = typeof EFC_SPACE !== 'undefined' && EFC_SPACE.cur;
  if (cur) return EFC_OWN_SHOT.street.includes(cur) ? 'street' : 'open';
  const sky = typeof VM === 'undefined' || VM.sky === undefined ? 1 : VM.sky;
  return sky < 0.65 ? 'street' : 'open';
}

/* { id, gain, verb, echo, hold, space } for the player's shot with this gun profile, or null */
function efcOwnShot(S) {
  if (!S || S.sup || !efcOwnShotOn()) return null;
  const b = EFC_OWN_SHOT.banks[S.bank]; if (!b) return null;
  if (!sfxReady('realism_fire')) { if (typeof sfxLoad === 'function') sfxLoad('realism_fire'); return null; }
  const space = efcOwnShotSpace(), id = b[space === 'street' ? 1 : 0];
  if (!sfxHas(id)) return null;
  EFC_OWN_SHOT.log.push({ bank: S.bank, id, space });
  if (EFC_OWN_SHOT.log.length > 30) EFC_OWN_SHOT.log.shift();
  return { id, gain: EFC_OWN_SHOT.gain[S.bank] || 1, verb: EFC_OWN_SHOT.verb, echo: EFC_OWN_SHOT.echo, hold: EFC_OWN_SHOT.hold, space };
}

efcOn('raid:begin', () => { EFC_OWN_SHOT.log.length = 0; });
