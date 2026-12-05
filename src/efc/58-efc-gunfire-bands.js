/* C21-7: gunfire over distance, in raids. Two things the engine shot sound (sfxGun, src/05-audio.js) asks this file for:
   the report delay, which follows the speed of sound up to 1.8 s (the engine caps it at 0.5 s), so a shot from 400 m lands
   more than a second after its flash; and the supersonic crack. A rifle or sniper bullet whose line passes within 8 m of the
   listener snaps past (c21_a5, from realism_fire) at the moment of closest approach, which for a far shooter is well before
   the report: crack first, thump later. Pistols, SMGs and suppressed (subsonic) rounds never crack. Outside raids the engine
   behaves as before. The far band's dull top end and the new mid and very-far banks wait for the FFSL guns (C21-1). */
const EFC_GUNFIRE = { cap: 1.8, crackR: 8, speed: { rifle: 800, sniper: 900 }, log: [] };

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
