/* C27-1 (docs/plans/2026-12-06-hit-reactions.md): a Warden hit without being killed staggers along the shot and fights to stay
   upright, instead of the engine's fixed flinch. Raid only.
   Host (or solo): botHurt (src/07-bots.js) calls efcStaggerHit, which picks the severity, knocks the aim, starts the balance state
   and sends one 'stg' event to the guests. updateBot (src/07b-tactics.js) calls efcStaggerDrive: while staggering, the Warden's own
   wish is replaced by stumble steps along the shot, and it cannot fire, aim down the sights or sprint until it has its balance back.
   Every machine: the soldier pose (src/06b-soldier.js) calls efcStaggerPose, a 2D torso spring with little damping (the body leans
   with the hit, swings back past upright, settles) and a knee dip. Positions reach guests with the bot's normal state. */
EFC.cfg.stagger = true;
const EFC_STG = {
  dmgFull: 40, kMin: 0.2, legs: 1.3, head: 0.8, max: 1.3,
  K: 60, zeta: 0.32, kick: 3.5, tiltMax: 0.55,   // torso spring (1/s2, damping ratio), impulse (rad/s per k), clamp (rad)
  run: 2.6, dur0: 0.45, durK: 0.75,              // stumble speed (m/s per k) and length (s)
  lock0: 0.25, lockK: 0.35,                      // s with no shot
  yawKick: 2.5, flinchKeep: 0.35,
  log: null,
};
const _efcStgE = new THREE.Euler(), _efcStgQ = new THREE.Quaternion();

function efcStgOn(e) { return EFC.cfg.stagger !== false && efcRaidMode() && !!e && !e.isPlayer; }

/* Pure: severity of a hit (0.2 to 1.3) */
function efcStgSeverity(dmg, part) {
  const S = EFC_STG;
  let k = clamp((+dmg || 0) / S.dmgFull, S.kMin, 1);
  if (part === 'legs') k *= S.legs; else if (part === 'head') k *= S.head;
  return Math.min(S.max, k);
}

/* Every machine: start (or add to) the balance state. x, z: the shot's horizontal direction (world, normalised here) */
function efcStgStart(e, k, x, z, legs, now) {
  const S = EFC_STG, l = Math.hypot(x, z);
  if (l < 1e-4) { x = Math.sin(e.yaw || 0); z = Math.cos(e.yaw || 0); } else { x /= l; z /= l; } // no direction: pushed backwards
  const left = e.efcStg && now < e.efcStg.t0 + e.efcStg.dur ? e.efcStg.k * (1 - (now - e.efcStg.t0) / e.efcStg.dur) : 0;
  const kk = Math.min(S.max, k + left);
  e.efcStg = { k: kk, x, z, legs: !!legs, t0: now, dur: S.dur0 + S.durK * Math.min(1, kk), lock: S.lock0 + S.lockK * Math.min(1, kk) };
  const sp = e.efcStgS || (e.efcStgS = { tx: 0, tz: 0, vx: 0, vz: 0 });
  sp.vx += x * S.kick * k; sp.vz += z * S.kick * k;
  if (S.log) S.log.push({ t: now, n: e.name, k: +kk.toFixed(2), legs: !!legs });
}

/* WARDEN seam, botHurt (host or solo). The health is already down: a killed soldier falls as a ragdoll instead. */
function efcStaggerHit(b, dmg, dir) {
  if (!efcStgOn(b) || !b.alive || !(b.health > 0)) return;
  const part = b.model && b.model.hitHead ? 'head' : b.lastForce && b.lastForce.part === 'legs' ? 'legs' : 'body';
  const k = efcStgSeverity(dmg, part), x = dir ? dir.x : 0, z = dir ? dir.z : 0, now = MATCH.time;
  efcStgStart(b, k, x, z, part === 'legs', now);
  b.yawV = (b.yawV || 0) + (Math.random() < 0.5 ? -1 : 1) * EFC_STG.yawKick * Math.min(1, k); // the aim is knocked off
  if (b.model && b.model.hitKick) b.model.hitKick *= EFC_STG.flinchKeep; // the engine's fixed flinch keeps a little, so the hit reads at once
  const id = MATCH.online && typeof netIdOf === 'function' ? netIdOf(b) : '';
  if (id && efcIsHost()) netBroadcast({ t: 'efc', k: 'stg', d: { i: id, k: +k.toFixed(3), x: +b.efcStg.x.toFixed(3), z: +b.efcStg.z.toFixed(3), l: part === 'legs' ? 1 : 0 } }, true);
}
efcNetOnClient('stg', (d) => {
  if (efcIsHost() || !d || typeof d.i !== 'string') return;
  const e = typeof netEntity === 'function' ? netEntity(d.i) : null;
  if (!e || e.isPlayer || !e.alive) return;
  efcStgStart(e, clamp(+d.k || 0, 0, EFC_STG.max), clamp(+d.x || 0, -1, 1), clamp(+d.z || 0, -1, 1), !!d.l, MATCH.time);
});

/* Pure: share of the stagger done (0 to 1), or -1 when there is none */
function efcStgU(s, now) { return s ? (now - s.t0) / s.dur : -1; }

/* WARDEN seam, updateBot, after the controller input is set (host or solo): stumble steps and the balance lock */
function efcStaggerDrive(b, I, now) {
  const s = b.efcStg; if (!s) return;
  const u = efcStgU(s, now);
  if (u >= 1 || !efcStgOn(b)) { b.efcStg = null; return; }
  if (now - s.t0 < s.lock) { I.fire = false; I.firePressed = false; I.ads = false; }
  I.sprint = false;
  // stumble: the shot's direction in the look frame, as a share of the controller's base speed
  const v = EFC_STG.run * Math.min(1, s.k) * (1 - u) * (1 - u), base = MOVE_SPEED * ((b.weapon && b.weapon.move) || 1);
  const fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw), rx = Math.cos(b.yaw), rz = -Math.sin(b.yaw);
  const sx = (s.x * rx + s.z * rz) * v / base, sz = (s.x * fx + s.z * fz) * v / base;
  const w = 1 - smoothstep(0.55, 1, u); // the Warden's own wish comes back at the end
  I.mx = lerp(I.mx || 0, sx, w); I.mz = lerp(I.mz || 0, sz, w);
}

/* Seam in the soldier pose (src/06b-soldier.js), every machine, before the lean: the torso tilts on the spring, the knees give.
   qT: the torso's orientation in the body frame; pel: the pelvis, body frame. */
function efcStaggerPose(e, qT, pel, dt) {
  const sp = e.efcStgS; if (!sp || !efcRaidMode()) return;
  const S = EFC_STG, c = 2 * S.zeta * Math.sqrt(S.K), h = Math.min(dt, 1 / 30);
  sp.vx += (-S.K * sp.tx - c * sp.vx) * h; sp.vz += (-S.K * sp.tz - c * sp.vz) * h;
  sp.tx = clamp(sp.tx + sp.vx * h, -S.tiltMax, S.tiltMax); sp.tz = clamp(sp.tz + sp.vz * h, -S.tiltMax, S.tiltMax);
  const tilt = Math.hypot(sp.tx, sp.tz), s = e.efcStg, u = efcStgU(s, MATCH.time);
  if (tilt < 1e-4 && Math.hypot(sp.vx, sp.vz) < 1e-3 && !(u >= 0 && u < 1)) { e.efcStgS = null; return; }
  // world tilt into the body frame (as the engine turns its hit direction, 06b-soldier.js)
  const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), lx = sp.tx * cy - sp.tz * sy, lz = sp.tx * sy + sp.tz * cy;
  _efcStgE.set(lz, 0, -lx); qT.premultiply(_efcStgQ.setFromEuler(_efcStgE));
  // knees give with the tilt, more on a leg hit, at the start of the stagger
  const bump = u >= 0 && u < 1 ? Math.sin(Math.PI * Math.min(1, u * 1.6)) : 0;
  pel.y -= tilt * 0.12 + (s ? (0.04 + (s.legs ? 0.14 : 0)) * Math.min(1, s.k) * bump : 0);
  pel.x += lx * 0.08; pel.z += lz * 0.08;
}

efcOn('raid:begin', () => { if (EFC_STG.log) EFC_STG.log.length = 0; });
