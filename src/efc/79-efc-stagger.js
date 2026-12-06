/* C27-1 (docs/plans/2026-12-06-hit-reactions.md): a Warden hit without being killed staggers along the shot and fights to stay
   upright, instead of the engine's fixed flinch. Raid only.
   Host (or solo): botHurt (src/07-bots.js) calls efcStaggerHit, which picks the severity, knocks the aim, starts the balance state
   and sends one 'stg' event to the guests. updateBot (src/07b-tactics.js) calls efcStaggerDrive: while staggering, the Warden's own
   wish is replaced by stumble steps along the shot, and it cannot fire, aim down the sights or sprint until it has its balance back.
   Every machine: the soldier pose (src/06b-soldier.js) calls efcStaggerPose, a 2D torso spring with little damping (the body leans
   with the hit, swings back past upright, settles) and a knee dip. Positions reach guests with the bot's normal state.
   After the pose, efcHitReactPost (src/06b-soldier.js, animSoldier) adds what the joint positions carry:
   C27-2 balance: on a hard stagger the support arm leaves the weapon and goes out for balance (toward the wall when the stagger
     runs into one, a hand on it), and the weapon dips and comes back; a stagger stops at a wall.
   C27-3 spasm: a body or leg hit that leaves the Warden under EFC_STG.spzHealth health may set off short, uncontrolled jolts of a
     limb, the head or the torso. The host picks a seed; every machine plays the same jolts from it.
   C27-4 tip-over: when the stacked severity reaches EFC_STG.tipK the Warden falls as a powered partial ragdoll (the 06h-ragdoll.js
     body, pulled toward the animated pose by a strength that fades: the legs try to catch him, the rest goes), lies a moment and gets
     back up by blending to the animated pose (crouched first). Killed meanwhile, the engine's ragdoll takes over from where he lies. */
EFC.cfg.stagger = true;
const EFC_STG = {
  dmgFull: 40, kMin: 0.2, legs: 1.3, head: 0.8, max: 1.3,
  K: 60, zeta: 0.32, kick: 3.5, tiltMax: 0.55,   // torso spring (1/s2, damping ratio), impulse (rad/s per k), clamp (rad)
  run: 2.6, dur0: 0.45, durK: 0.75,              // stumble speed (m/s per k) and length (s)
  lock0: 0.25, lockK: 0.35,                      // s with no shot
  yawKick: 2.5, flinchKeep: 0.35,
  armK: 0.35, wallR: 0.9,                        // C27-2: severity from which the arm goes out; wall distance that stops a stagger (m)
  spzHealth: 35, spzChance: 0.6, spzDur: 0.9,    // C27-3
  tipK: 1.0, tipFall: 1.6, tipLie: 0.6, tipUp: 1.1, tipMax: 5, // C27-4: severity, s falling (at most), lying, getting up; stale after
  log: null,
};
const _efcStgE = new THREE.Euler(), _efcStgQ = new THREE.Quaternion(), _efcStgQ2 = new THREE.Quaternion();
const _efcHrA = new V3(), _efcHrB = new V3(), _efcHrC = new V3(), _efcHrE = new V3(), _efcHrH = new V3(), _efcHrT = [];
for (let i = 0; i < 15; i++) _efcHrT.push(new V3());

function efcStgOn(e) { return EFC.cfg.stagger !== false && efcRaidMode() && !!e && !e.isPlayer; }

/* Pure: severity of a hit (0.2 to 1.3) */
function efcStgSeverity(dmg, part) {
  const S = EFC_STG;
  let k = clamp((+dmg || 0) / S.dmgFull, S.kMin, 1);
  if (part === 'legs') k *= S.legs; else if (part === 'head') k *= S.head;
  return Math.min(S.max, k);
}

/* Every machine: start (or add to) the balance state. x, z: the shot's horizontal direction (world, normalised here).
   o: { tip: true to tip over (host's choice), spz: spasm seed or 0 } */
function efcStgStart(e, k, x, z, legs, now, o = {}) {
  const S = EFC_STG, l = Math.hypot(x, z);
  if (l < 1e-4) { x = Math.sin(e.yaw || 0); z = Math.cos(e.yaw || 0); } else { x /= l; z /= l; } // no direction: pushed backwards
  const left = e.efcStg && now < e.efcStg.t0 + e.efcStg.dur ? e.efcStg.k * (1 - (now - e.efcStg.t0) / e.efcStg.dur) : 0;
  const kk = Math.min(S.max, k + left);
  const wall = efcStgWall(e, x, z);
  e.efcStg = { k: kk, x, z, legs: !!legs, t0: now, dur: S.dur0 + S.durK * Math.min(1, kk), lock: S.lock0 + S.lockK * Math.min(1, kk), wall };
  const sp = e.efcStgS || (e.efcStgS = { tx: 0, tz: 0, vx: 0, vz: 0 });
  const kw = wall < S.wallR ? 0.45 : 1; // against a wall the body is stopped, not thrown
  sp.vx += x * S.kick * k * kw; sp.vz += z * S.kick * k * kw;
  if (o.spz) e.efcSpz = efcSpzPlan(o.spz, now);
  if (e.efcTip) efcTipPush(e, x, z, k);
  else if (o.tip) efcTipBegin(e, x, z, kk, !!legs, now);
  if (S.log) S.log.push({ t: now, n: e.name, k: +kk.toFixed(2), legs: !!legs, tip: !!o.tip, spz: !!o.spz, wall: +wall.toFixed(2) });
}

/* Distance (m) from the soldier's hips to a wall along the stagger, 9 when none is near */
function efcStgWall(e, x, z) {
  if (!e.pos || typeof rayWorld !== 'function') return 9;
  const h = rayWorld(e.pos.x, e.pos.y + 1.0, e.pos.z, x, 0, z, 2);
  return h ? h.t : 9;
}

/* WARDEN seam, botHurt (host or solo). The health is already down: a killed soldier falls as a ragdoll instead. */
function efcStaggerHit(b, dmg, dir) {
  if (!efcStgOn(b) || !b.alive || !(b.health > 0)) return;
  const part = b.model && b.model.hitHead ? 'head' : b.lastForce && b.lastForce.part === 'legs' ? 'legs' : 'body';
  const k = efcStgSeverity(dmg, part), x = dir ? dir.x : 0, z = dir ? dir.z : 0, now = MATCH.time, S = EFC_STG;
  const left = b.efcStg && now < b.efcStg.t0 + b.efcStg.dur ? b.efcStg.k * (1 - (now - b.efcStg.t0) / b.efcStg.dur) : 0;
  const tip = !b.efcTip && Math.min(S.max, k + left) >= S.tipK;
  const spz = part !== 'head' && b.health < S.spzHealth && (tip || Math.random() < S.spzChance) ? 1 + Math.floor(Math.random() * 1e9) : 0;
  efcStgStart(b, k, x, z, part === 'legs', now, { tip, spz });
  b.yawV = (b.yawV || 0) + (Math.random() < 0.5 ? -1 : 1) * EFC_STG.yawKick * Math.min(1, k); // the aim is knocked off
  if (b.model && b.model.hitKick) b.model.hitKick *= EFC_STG.flinchKeep; // the engine's fixed flinch keeps a little, so the hit reads at once
  const id = MATCH.online && typeof netIdOf === 'function' ? netIdOf(b) : '';
  if (id && efcIsHost()) netBroadcast({ t: 'efc', k: 'stg', d: { i: id, k: +k.toFixed(3), x: +b.efcStg.x.toFixed(3), z: +b.efcStg.z.toFixed(3), l: part === 'legs' ? 1 : 0, t: tip ? 1 : 0, s: spz } }, true);
}
efcNetOnClient('stg', (d) => {
  if (efcIsHost() || !d || typeof d.i !== 'string') return;
  const e = typeof netEntity === 'function' ? netEntity(d.i) : null;
  if (!e || e.isPlayer || !e.alive) return;
  efcStgStart(e, clamp(+d.k || 0, 0, EFC_STG.max), clamp(+d.x || 0, -1, 1), clamp(+d.z || 0, -1, 1), !!d.l, MATCH.time, { tip: d.t === 1, spz: Number.isFinite(d.s) ? d.s >>> 0 : 0 });
});

/* Pure: share of the stagger done (0 to 1), or -1 when there is none */
function efcStgU(s, now) { return s ? (now - s.t0) / s.dur : -1; }

/* WARDEN seam, updateBot, after the controller input is set (host or solo): stumble steps and the balance lock */
function efcStaggerDrive(b, I, now) {
  const T = b.efcTip;
  if (T && efcStgOn(b)) { // tipped over: no will of his own until he is up; crouched while getting up
    I.mx = 0; I.mz = 0; I.fire = false; I.firePressed = false; I.ads = false; I.sprint = false; I.jump = false;
    I.crouch = T.phase !== 'fall'; return;
  }
  const s = b.efcStg; if (!s) return;
  const u = efcStgU(s, now);
  if (u >= 1 || !efcStgOn(b)) { b.efcStg = null; return; }
  if (now - s.t0 < s.lock) { I.fire = false; I.firePressed = false; I.ads = false; }
  I.sprint = false;
  // stumble: the shot's direction in the look frame, as a share of the controller's base speed
  const v = (efcStgWall(b, s.x, s.z) < 0.55 ? 0 : 1) * EFC_STG.run * Math.min(1, s.k) * (1 - u) * (1 - u), base = MOVE_SPEED * ((b.weapon && b.weapon.move) || 1);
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
  const Z = e.efcSpz; if (Z) for (const j of Z.j) if (j.torso && !j.done && MATCH.time >= j.t) { j.done = true; sp.vx += j.x * 2.2; sp.vz += j.z * 2.2; } // spasm: torso jolts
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



/* ---------- C27-3 spasm: the host's seed gives every machine the same jolts ---------- */
const EFC_SPZ_LIMBS = [[J_ELL, J_HAL], [J_ELR, J_HAR], [J_KNL, J_FTL], [J_KNR, J_FTR], [J_HEAD]];
function efcSpzPlan(seed, now) {
  const r = efcRng(seed), j = [];
  let t = now + 0.04 + r() * 0.08;
  while (t < now + EFC_STG.spzDur) {
    const a = r() * Math.PI * 2;
    j.push({ t, torso: r() < 0.3, limb: EFC_SPZ_LIMBS[Math.floor(r() * EFC_SPZ_LIMBS.length)], x: Math.cos(a), z: Math.sin(a), y: r() * 0.6 - 0.2, m: 0.05 + r() * 0.07, done: false });
    t += 0.06 + r() * 0.14;
  }
  return { seed, t0: now, j };
}
/* Limb jolts on the posed joints (standing), or on the ragdoll (tipped over) */
function efcSpzApply(e, J, now) {
  const Z = e.efcSpz; if (!Z) return;
  if (now > Z.t0 + EFC_STG.spzDur + 0.2) { e.efcSpz = null; return; }
  const R = e.efcTip && e.efcTip.phase === 'fall' ? e.efcTip.R : null;
  for (const j of Z.j) {
    if (j.torso || now < j.t) continue;
    const age = now - j.t; if (age > 0.12) continue;
    if (R && !j.hit) { j.hit = true; for (const i of j.limb) R.v[i].add(_efcHrA.set(j.x, j.y + 0.5, j.z).multiplyScalar(j.m * 30)); R.sleep = false; continue; }
    const f = j.m * Math.exp(-age / 0.04) * Math.min(1, age / 0.015);
    for (let n = 0; n < j.limb.length; n++) J[j.limb[n]].add(_efcHrA.set(j.x, j.y, j.z).multiplyScalar(f * (n + 1) / j.limb.length));
  }
}

/* ---------- C27-4 tip-over: powered partial ragdoll ---------- */
function efcTipBegin(e, x, z, k, legs, now) {
  const S = e.model; if (!S || !S.J || S.cyc === undefined || !e.alive) return;
  const lf = e.lastForce, keep = S.rag;
  e.lastForce = { dir: new V3(x, 0, z), mag: 1.6 + 1.6 * Math.min(1, k), lift: 0.3, part: legs ? 'legs' : 'body' };
  try { startRagdoll(e); } finally { e.lastForce = lf; }
  const R = S.rag; S.rag = keep;
  if (!R) return;
  e.efcTip = { t0: now, R, x, z, phase: 'fall', at: now, snap: null, gp: new V3(), gq: new THREE.Quaternion() };
}
function efcTipPush(e, x, z, k) {
  const T = e.efcTip; if (!T) return;
  if (T.phase === 'up') return; // already getting up: the stagger spring takes it
  T.phase = 'fall'; T.at = MATCH.time; T.R.sleep = false; T.R.still = 0; T.R.t = Math.min(T.R.t, 0.5);
  for (let i = 0; i < T.R.n; i++) { T.R.v[i].x += x * k * 1.2; T.R.v[i].z += z * k * 1.2; }
}
/* Strength of the pull toward the animated pose (1/s2): a moment of resistance, then the body goes; legs keep more */
function efcTipPower(t, i) {
  const base = t < 0.12 ? 26 : lerp(14, 1.5, smoothstep(0.12, 0.7, t));
  return i >= J_HIL && i <= J_FTR ? base * 1.6 : i === J_ELL || i === J_HAL || i === J_ELR || i === J_HAR ? base * 0.4 : base;
}

/* Seam after the pose (src/06b-soldier.js animSoldier, alive soldiers, every machine) */
function efcHitReactPost(e, dt) {
  const S = e.model; if (!S || !S.J || !efcRaidMode() || e.isPlayer) return;
  const J = S.J, now = MATCH.time, T = e.efcTip;
  if (T && now - T.t0 > EFC_STG.tipMax) e.efcTip = null;
  if (e.efcTip) { efcTipPose(e, J, dt, now); efcSpzApply(e, J, now); return; }
  efcBalanceArm(e, J, now);
  efcSpzApply(e, J, now);
}

function efcTipPose(e, J, dt, now) {
  const S = e.model, T = e.efcTip, R = T.R;
  for (let i = 0; i < 15; i++) _efcHrT[i].copy(J[i]); // the animated pose this frame: the target
  if (T.phase === 'fall' || T.phase === 'lie') {
    const t = now - T.at;
    if (T.phase === 'fall' && dt > 0) {
      const h = Math.min(dt, 0.05);
      for (let i = 0; i < 15; i++) R.v[i].addScaledVector(_efcHrA.subVectors(_efcHrT[i], R.p[i]), efcTipPower(t, i) * h);
      const keep = S.rag; S.rag = R; try { stepRagdoll(e, dt); } finally { S.rag = keep; }
      if (R.sleep || t > EFC_STG.tipFall) { T.phase = 'lie'; T.at = now; }
    } else for (let i = 0; i < 15; i++) J[i].copy(R.p[i]);
    // the host's capsule follows the body, so the Warden gets up where he fell (guests get the position as usual)
    if (!e.isRemote && efcIsHost()) {
      const px = R.p[J_PEL].x, pz = R.p[J_PEL].z;
      e.pos.x = damp(e.pos.x, px, 6, dt); e.pos.z = damp(e.pos.z, pz, 6, dt); collideCircle(e.pos, 0.34, 1.2);
    }
    if (T.phase === 'lie' && now - T.at > EFC_STG.tipLie) {
      T.phase = 'up'; T.at = now; T.snap = R.p.slice(0, 15).map((p) => p.clone());
      if (S.gun) { T.gp.copy(S.gun.position); T.gq.copy(S.gun.quaternion); }
    }
    efcTipHead(S, J);
    return;
  }
  // getting up: from where he lies to the animated pose (crouched, then standing)
  const u = clamp((now - T.at) / EFC_STG.tipUp, 0, 1), w = u * u * (3 - 2 * u);
  for (let i = 0; i < 15; i++) J[i].lerpVectors(T.snap[i], _efcHrT[i], w);
  if (S.gun) { S.gun.position.lerpVectors(T.gp, S.gun.position, w); S.gun.quaternion.slerpQuaternions(T.gq, S.gun.quaternion, w); }
  efcTipHead(S, J);
  if (u >= 1) e.efcTip = null;
}
/* The head turns with the trunk (the pose's head orientation is for an upright body) */
function efcTipHead(S, J) {
  if (!S.headQ) return;
  const up = _efcHrA.subVectors(J[J_CHE], J[J_PEL]); if (up.lengthSq() < 1e-6) return;
  _efcStgQ2.setFromUnitVectors(_efcHrB.set(0, 1, 0), up.normalize());
  S.headQ.premultiply(_efcStgQ2);
}

/* ---------- C27-2 balance: support arm out, weapon dips ---------- */
function efcBalanceArm(e, J, now) {
  const s = e.efcStg, u = efcStgU(s, now), S = e.model;
  if (!(u >= 0 && u < 1)) return;
  const wallNear = s.wall < EFC_STG.wallR;
  const w = smoothstep(0, 0.12, u) * (1 - smoothstep(0.6, 1, u)) * Math.max(clamp((s.k - EFC_STG.armK) / 0.4, 0, 1), wallNear ? 0.9 : 0);
  if (w < 0.01) return;
  const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), rx = cy, rz = -sy, fx = -sy, fz = -cy;
  const sh = J[J_SHL], tgt = _efcHrC;
  if (wallNear) tgt.copy(J[J_CHE]).add(_efcHrA.set(s.x * Math.min(s.wall, 0.62), 0.12, s.z * Math.min(s.wall, 0.62))); // a hand on the wall
  else tgt.copy(sh).add(_efcHrA.set(-rx * 0.5 + fx * 0.15 - s.x * 0.15, -0.08, -rz * 0.5 + fz * 0.15 - s.z * 0.15)); // out to the side, against the push
  const pole = _efcHrB.copy(sh).add(_efcHrA.set(-rx * 0.2 - fx * 0.2, -0.4, -rz * 0.2 - fz * 0.2));
  ik2(sh, tgt, SD.ua, SD.fa, pole, _efcHrE, _efcHrH);
  J[J_ELL].lerp(_efcHrE, w); J[J_HAL].lerp(_efcHrH, w);
  // the weapon dips about the firing hand and comes back to the shoulder
  if (S.gun) {
    const sp = e.efcStgS, tilt = sp ? Math.hypot(sp.tx, sp.tz) : 0, a = -(0.55 * w + 0.8 * tilt);
    _efcStgQ2.setFromAxisAngle(_efcHrA.set(rx, 0, rz), a);
    S.gun.position.sub(J[J_HAR]).applyQuaternion(_efcStgQ2).add(J[J_HAR]); S.gun.quaternion.premultiply(_efcStgQ2);
  }
}

efcOn('died', (v) => { if (v) { v.efcTip = null; v.efcSpz = null; v.efcStg = null; v.efcStgS = null; } });
efcOn('raid:begin', () => { if (EFC_STG.log) EFC_STG.log.length = 0; });
