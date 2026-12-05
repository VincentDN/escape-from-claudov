/* C21-7: gunfire over distance, in raids. Three things the engine shot sound (sfxGun, src/05-audio.js) asks this file for:
   the recorded band (C21-1, efcGunBank below), the report delay, which follows the speed of sound up to 2.7 s (the engine caps it at
   0.5 s), so a shot from 400 m lands
   more than a second after its flash; and the supersonic crack. A rifle or sniper bullet whose line passes within 8 m of the
   listener snaps past (c21_a5, from realism_fire) at the moment of closest approach, which for a far shooter is well before
   the report: crack first, thump later. Pistols, SMGs and suppressed (subsonic) rounds never crack. Outside raids the engine
   behaves as before. */
const EFC_GUNFIRE = { cap: 2.7, crackR: 8, speed: { rifle: 800, sniper: 900 }, log: [] };

/* C21-1 bands: real recordings of the same gun at each distance (FFSL Master Tracks, docs/audio/ffsl-map.md), pack realism_fire.
   Under 40 m the engine's near take plays; 40 to 120 m g_<bank>_mid (the FFSL "mid distance" microphone); 120 m to the gun's old
   cut-off (maxD) g_<bank>_far; past it, rifles, sniper rifles and shotguns carry on to their reach as g_vfar_<class> (far takes
   through more air, and real distant shots from Freesound). air scales the engine's air absorption, since these takes were already
   recorded at a distance; gain continues the inverse fall-off past the panner's 400 m limit. */
const EFC_GUN_BANDS = { mid: 40, far: 120, reach: { rifle: 700, sniper: 900, shotgun: 450 }, air: { mid: 0.5, far: 0.35, vfar: 0.2 } };

/* Pure: the band for a shot of class cls at d metres, the gun's cut-off at maxD; null past its reach */
function efcGunBandOf(cls, maxD, d) {
  const B = EFC_GUN_BANDS;
  if (d < B.mid) return 'near';
  if (d <= maxD) return d < B.far ? 'mid' : 'far';
  return d <= (B.reach[cls] || 0) ? 'vfar' : null;
}

function efcGunBank(S, d) {
  if (!efcRaidMode() || S.sup) return null;
  const band = efcGunBandOf(S.cls, S.maxD, d);
  if (!band || band === 'near') return null;
  const id = band === 'vfar' ? 'g_vfar_' + S.cls : 'g_' + S.bank + '_' + band;
  if (!sfxHas(id)) return null;
  return { id, band, air: EFC_GUN_BANDS.air[band], gain: d > 400 ? 400 / d : 1 };
}

function efcGunDelay(d) {
  return Math.min(d / 343, efcRaidMode() ? EFC_GUNFIRE.cap : 0.5);
}

/* Bullet line from the shooter's aim; null when the shooter has no aim (audition page, killcam) */
function efcGunAim(who) {
  if (!who || typeof who !== 'object') return null;
  const yaw = who.net && who.net.yaw !== undefined ? who.net.yaw : who.yaw, pitch = who.net && who.net.pitch !== undefined ? who.net.pitch : who.pitch;
  if (typeof yaw !== 'number' || typeof pitch !== 'number') return null;
  const cp = Math.cos(pitch);
  return new V3(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
}

/* Pure: where and when a bullet from muzzle m along dir passes the listener l. Returns { r, s, t } or null if it moves away. */
function efcGunPass(m, dir, l, speed) {
  const lx = l.x - m.x, ly = l.y - m.y, lz = l.z - m.z, s = lx * dir.x + ly * dir.y + lz * dir.z;
  if (s <= 0) return null;
  const r = Math.sqrt(Math.max(0, lx * lx + ly * ly + lz * lz - s * s));
  return { r, s, t: s / speed + r / 343 };
}

function efcGunCrack(S, pos, who) {
  if (!efcRaidMode() || S.sup || !EFC_GUNFIRE.speed[S.cls] || !sfxHas('c21_a5')) return;
  const dir = efcGunAim(who), l = camera.position; if (!dir) return;
  const p = efcGunPass(pos, dir, l, EFC_GUNFIRE.speed[S.cls]);
  if (!p || p.r > EFC_GUNFIRE.crackR || p.s < 6) return;
  const at = new V3(pos.x + dir.x * p.s, pos.y + dir.y * p.s, pos.z + dir.z * p.s);
  const gain = 0.9 * (1 - (p.r / EFC_GUNFIRE.crackR) * 0.75);
  const v = sfxAt('c21_a5', at, gain, { delay: p.t, prop: false, verb: 0.25, ref: 2 });
  if (v) sfxFadeOut(v, AU.ctx.currentTime + p.t + 0.45, 0.05); // the takes run 2 s for an asked 0.6 s: keep the snap only
  EFC_GUNFIRE.log.push({ r: +p.r.toFixed(1), crack: +p.t.toFixed(3), report: +efcGunDelay(pos.distanceTo(l)).toFixed(3) });
  if (EFC_GUNFIRE.log.length > 40) EFC_GUNFIRE.log.shift();
}

efcOn('raid:begin', () => {
  EFC_GUNFIRE.log.length = 0;
  if (typeof sfxLoad === 'function') sfxLoad('realism_fire');
});

/* Owner, 5 Dec 2026: louder bangs. In raids the player's own shots play 4.4 dB up and other guns 2.9 dB up (the HDR window and the
   bus limiter keep the peaks in check) */
const EFC_GUN_LOUD = { own: 1.65, world: 1.4 };
function efcGunLoud(pos) { return typeof efcRaidLive === 'function' && efcRaidLive() ? (pos ? EFC_GUN_LOUD.world : EFC_GUN_LOUD.own) : 1; }
