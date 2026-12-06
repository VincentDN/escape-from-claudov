/* C4 Shield Warden (ROADMAP step 8b, owner 6 Dec 2026): a Warden with a frontal ballistic shield and a revolver. Bullets that meet the
   shield stop on it (flank him, or break it with heavy fire); he walks at you behind it, shouts, charges, winds up and bashes: a hit
   knocks you back and dazes you (83b-efc-shield-model.js). Raid only.
   Host (or solo) decides everything: who carries a shield ('scav:assign', after the Marksman pick), shield health, the charge and the bash.
   updateBot (src/07b-tactics.js) calls efcShieldDrive after the stagger. Every machine tests bullets against the shield (fireRay seam
   efcShieldRay / efcShieldHit, src/07-bots.js); a guest's hit goes to the host as 'shh'. The host sends the shield list as 'shw'
   (on change and every second) and the bash to its victim as 'shb'. Barks: shield_charge, shield_windup, shield_break (voice group h). */
const EFC_SHW = {
  per: 7, max: 3, minWardens: 5,            // one Shield Warden per 7 Wardens, at most 3, none in a raid of fewer than 5
  hp: 260, armour: 0.7,                     // shield health (bullet damage); share of damage his body takes (heavy vest)
  w: 0.78, y0: 0.3, y1: 1.86, fwd: 0.5, side: -0.27, // owner 6 Dec: 30 % bigger (was 0.6 x 1.2 m)
  crouchK: 0.72, // the plate, body frame (m)
  advanceR: 32, chargeR: 9, chargeMax: 2.8, windupR: 2.3, windup: 0.6, bash: 0.18, recover: 1.1, cooldown: 5,
  reach: 2.4, cone: 0.9, bashDmg: 22, knock: 7.5, knockT: 0.32, daze: 2.4, turn: 5,
  log: null,
};
const EFC_SHW_PH = { idle: 0, charge: 1, windup: 2, bash: 3, recover: 4 };
const EFC_SHW_PHN = ['idle', 'charge', 'windup', 'bash', 'recover'];
Object.assign(EFC_BARKS, {
  shield_charge: { lead: 0.6, cooldown: 0, priority: 4, range: 45, captions: ['Charging!', 'Here I come!'] },
  shield_windup: { lead: 0, cooldown: 0, priority: 4, range: 45, captions: ['Hrrah!', 'Down you go!'] },
  shield_break: { lead: 0, cooldown: 0, priority: 4, range: 45, captions: ['My shield!', 'Shield’s gone!'] },
});

/* ---------- The revolver: a heavy six-shot built on the M9 (model in 83b) ---------- */
{
  const base = WEAPONS.m9;
  const def = {
    ...base, id: 'revolver', key: 'revolver', model: 'revolver', name: 'Revolver', unlock: undefined, lootW: 0, mass: 1.2,
    rpm: 150, dmg: [58, 30], range: [8, 30], head: 1.6, mag: 6, reserve: 36, reload: 2.9, reloadEmpty: 2.9,
    spread: [0.03, 0.005], recoil: { v: 0.034, h: 0.012, kick: 0.08, rot: 0.15 }, ai: { ideal: 9, aggr: 0.9 },
    stats: { ...base.stats, dmg: 0.62, rof: 0.2 }, desc: 'Six-shot revolver carried one-handed behind a ballistic shield.',
  };
  def.base = def; def.att = []; def.camo = null; def.slots = (base.slots || []).slice();
  WEAPONS.revolver = def;
  if (typeof WEAPON_ID_BY_NAME !== 'undefined') WEAPON_ID_BY_NAME[def.name] = 'revolver';
  // the item tables were built before this file: its item (never in a loot table, like the SKS) and its one fire mode (double action)
  const it = efcWeaponItems().find((d) => d.id === 'w_revolver');
  if (it && !EFC_ITEMS[it.id]) { Object.assign(it, { size: [2, 1], noLoot: true, value: 900 }); EFC_ITEMS[it.id] = it; }
  EFC_FIRE_MODES.revolver = ['semi'];
}

function efcShwOn(e) { return efcRaidMode() && !!e && !!e.efcShw && e.alive; }
function efcShwUp(e) { return efcShwOn(e) && e.efcShw.hp > 0; }

/* ---------- Who carries a shield (host or solo) ---------- */
/* Pure: from the posts (each a list of Wardens), n carriers, each from a different post with a mate to back him, elite posts last */
function efcShwPick(posts, n) {
  const out = [], order = posts.slice().sort((a, b) => (a.elite ? 1 : 0) - (b.elite ? 1 : 0) || b.members.length - a.members.length);
  for (const p of order) {
    if (out.length >= n) break;
    const free = p.members.filter((m) => !m.efcMarksman && m.squad === 'w');
    if (free.length >= 2) out.push(free[free.length - 1]);
  }
  return out;
}
function efcShwCount(nWardens) { const S = EFC_SHW; return nWardens < S.minWardens ? 0 : Math.min(S.max, Math.max(1, Math.floor(nWardens / S.per))); }
function efcShwMake(b) {
  b.efcShw = { hp: EFC_SHW.hp, ph: 'idle', t: 0, cd: 0, rev: 0 }; b.efcBarkVoice = 'h'; b.efcShwMade = true;
  if (!b.efcShwName && b.name) { b.efcShwName = b.name; b.name = b.name.replace(/^Warden /, 'Shield Warden '); }
  return b;
}
function efcShwClear(b) { b.efcShw = null; b.efcShwMade = false; if (b.efcBarkVoice === 'h') b.efcBarkVoice = undefined; if (b.efcShwName) { b.name = b.efcShwName; b.efcShwName = null; } }
efcOn('scav:assign', () => { // runs after 40-efc-wardens.js (and the Marksman pick) have handed out the posts
  if (typeof entities === 'undefined') return;
  for (const e of entities) if (e.efcShwMade && !e.isRemote) efcShwClear(e);
  if (!efcIsHost()) return;
  const posts = efcCall('warden:posts') || [], n = efcShwCount(EFC.wd.n || 0);
  for (const b of efcShwPick(posts, n)) { efcShwMake(b); if (b.alive) efcShwArm(b); }
  efcShwSend(true);
});
efcProvide('shield:make', (b) => { efcShwMake(b); if (b.alive && efcRaidMode()) efcShwArm(b); return b; }); // the range or a test can arm any host bot
/* A new life: full shield, the revolver in hand (spawnEntity built the arms from e.weapon before this) */
efcOn('scav:spawned', (b) => { if (b.efcShwMade && efcRaidMode()) efcShwArm(b); });
function efcShwArm(b) {
  b.efcShw = { hp: EFC_SHW.hp, ph: 'idle', t: 0, cd: 0, rev: (b.efcShw ? b.efcShw.rev : 0) + 1 };
  const W = WEAPONS.revolver; b.weapon = W; b.mag = W.mag; b.arms = makeArms([W.id], 60); b.nadeOn = false;
  if (b.model && b.model.gunKey !== W.key) setSoldierGun(b.model, W.key);
  b.skin = 'riot'; if (b.model) soldierLook(b.model, b.skin, skinRel(b));
  efcShwSend(true);
}
efcOn('damage', (dmg, v, a, weapon, head) => (efcRaidMode() && v && v.efcShwMade && !head ? dmg * EFC_SHW.armour : undefined));

/* ---------- The shield as a plate in space (every machine) ---------- */
/* Pure: the plate of a soldier at pos (x, y, z), yaw, crouch share c: centre, normal (its front), right axis, height range */
function efcShwPlate(x, y, z, yaw, c, out = {}) {
  const S = EFC_SHW, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), k = lerp(1, S.crouchK, c || 0);
  out.cx = x + fx * S.fwd + rx * S.side; out.cz = z + fz * S.fwd + rz * S.side;
  out.nx = fx; out.nz = fz; out.rx = rx; out.rz = rz; out.ya = y + S.y0 * k; out.yb = y + S.y1 * k;
  return out;
}
/* Pure: distance along the ray (o, d) to the plate, or -1 */
function efcShwRayT(P, o, d, maxT) {
  const den = d.x * P.nx + d.z * P.nz; if (Math.abs(den) < 1e-5) return -1;
  const t = ((P.cx - o.x) * P.nx + (P.cz - o.z) * P.nz) / den; if (t < 0 || t > maxT) return -1;
  const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, u = (px - P.cx) * P.rx + (pz - P.cz) * P.rz;
  return Math.abs(u) <= EFC_SHW.w / 2 && py >= P.ya && py <= P.yb ? t : -1;
}
const _efcShwP = {};
/* fireRay seam: the nearest standing shield the ray meets before maxT, as { e, t, nx, nz } (a shooter's own shield never counts) */
function efcShieldRay(shooter, o, d, maxT) {
  let best = null;
  for (const e of entities) {
    if (e === shooter || !efcShwUp(e)) continue;
    const t = efcShwRayT(efcShwPlate(e.pos.x, e.pos.y, e.pos.z, e.efcShwYaw ?? e.yaw, e.crouchAmt, _efcShwP), o, d, maxT);
    if (t >= 0 && (!best || t < best.t)) best = { e, t, nx: _efcShwP.nx, nz: _efcShwP.nz };
  }
  return best;
}
/* fireRay seam: the bullet stops on the plate. Sparks and a clang everywhere; damage from the machine that fired (host decides). */
function efcShieldHit(sh, end, dir, def, endT, dmgMul, shooter) {
  const n = new V3(sh.nx, 0, sh.nz); if (n.dot(dir) > 0) n.negate();
  impactFx(end, n, 'metal', false, true); sfxImpact(end, 'metal');
  efcEmit('shield:hit', sh.e, end, shooter);
  const local = shooter && (shooter === PL.ent || (efcIsHost() && !shooter.isRemote));
  if (!local) return;
  const dmg = lerp(def.dmg[0], def.dmg[1], clamp((endT - def.range[0]) / (def.range[1] - def.range[0]), 0, 1)) * (dmgMul || 1);
  if (efcIsHost()) efcShwDamage(sh.e, dmg, shooter, dir);
  else efcNetToHost('shh', { i: netIdOf(sh.e), d: Math.round(dmg) });
}
efcNetOnHost('shh', (d, from) => {
  if (!d || typeof d.i !== 'string' || !(d.d > 0)) return;
  const e = typeof netEntity === 'function' ? netEntity(d.i) : null, a = typeof netEntity === 'function' ? netEntity(from) : null;
  if (e && efcShwUp(e)) efcShwDamage(e, Math.min(+d.d, 400), a, a ? new V3(e.pos.x - a.pos.x, 0, e.pos.z - a.pos.z).normalize() : null);
});
/* Host: the shield takes the hit; at zero it breaks (bark, stagger, the plate falls on every machine) */
function efcShwDamage(e, dmg, attacker, dir) {
  const S = e.efcShw; if (!S || S.hp <= 0) return;
  S.hp = Math.max(0, S.hp - dmg);
  if (attacker && !allied(attacker, e)) { e.lastHitT = MATCH.time; if (!e.visible) botLookAt(e, attacker.pos, MATCH.time, 0.6); }
  if (S.hp > 0) { efcShwSend(false); return; }
  S.ph = 'idle'; S.broke = MATCH.time;
  efcBark(e, 'shield_break');
  if (typeof efcStaggerHit === 'function') efcStaggerHit(e, 40, dir);
  if (EFC_SHW.log) EFC_SHW.log.push({ t: MATCH.time, n: e.name, ev: 'break' });
  efcShwSend(true);
}

/* ---------- Charge, wind-up, bash (updateBot seam, host or solo) ---------- */
function efcShwFace(b, x, z, dt) {
  const want = Math.atan2(-(x - b.pos.x), -(z - b.pos.z)), d = angDiff(b.yaw, want), s = EFC_SHW.turn * dt;
  b.yaw = b.lookYaw = b.yaw + clamp(d, -s, s); b.efcFace = b.yaw; b.yawV = 0;
  return Math.abs(angDiff(b.yaw, want));
}
/* World direction (x, z) as the controller's look-frame input, share amt of full speed */
function efcShwMove(b, I, x, z, amt) {
  const fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw), rx = Math.cos(b.yaw), rz = -Math.sin(b.yaw), l = hyp(x, z) || 1;
  I.mx = (x * rx + z * rz) / l * amt; I.mz = (x * fx + z * fz) / l * amt;
}
function efcShwPhase(b, ph, now) {
  const S = b.efcShw; if (S.ph === ph) return; S.ph = ph; S.t = now;
  if (EFC_SHW.log) EFC_SHW.log.push({ t: now, n: b.name, ev: ph });
  efcShwSend(true);
}
function efcShieldDrive(b, I, dt, now) {
  if (!efcShwOn(b) || !efcIsHost()) return;
  const S = b.efcShw, C = EFC_SHW, T = b.target, ok = T && T.alive && !T.out && efcIsHumanEnt(T) && !T.efcDowned;
  if (S.hp <= 0) { if (S.ph !== 'idle') efcShwPhase(b, 'idle', now); return; } // shield gone: an ordinary (armoured) Warden
  const dx = ok ? T.pos.x - b.pos.x : 0, dz = ok ? T.pos.z - b.pos.z : 0, d = hyp(dx, dz), vis = ok && b.visible;
  const u = now - S.t;
  if (b.efcStg && S.ph !== 'idle' && S.ph !== 'recover') efcShwPhase(b, 'recover', now); // a stagger breaks the rush
  if (S.ph === 'charge') {
    if (!ok || u > C.chargeMax || Math.abs(T.pos.y - b.pos.y) > 1.4) { efcShwPhase(b, 'recover', now); return; }
    efcShwFace(b, T.pos.x, T.pos.z, dt); I.mx = 0; I.mz = 1; I.sprint = true; I.ads = false; I.fire = false; I.firePressed = false; I.crouch = false;
    if (d < C.windupR) { efcShwPhase(b, 'windup', now); efcBark(b, 'shield_windup', { actionWarning: true }); }
    return;
  }
  if (S.ph === 'windup' || S.ph === 'bash') {
    if (ok) efcShwFace(b, T.pos.x, T.pos.z, dt);
    I.fire = false; I.firePressed = false; I.ads = false; I.sprint = false; I.crouch = false;
    if (ok && d > 0.9) efcShwMove(b, I, dx, dz, S.ph === 'bash' ? 0.9 : 0.25); else { I.mx = 0; I.mz = 0; }
    if (S.ph === 'windup' && u >= C.windup) { efcShwPhase(b, 'bash', now); return; }
    if (S.ph === 'bash' && u >= C.bash) { efcShwBashLand(b, now); efcShwPhase(b, 'recover', now); S.cd = now + C.cooldown; }
    return;
  }
  if (S.ph === 'recover') {
    I.mx = 0; I.mz = 0; I.sprint = false; I.fire = false; I.firePressed = false;
    if (u >= C.recover) efcShwPhase(b, 'idle', now);
    return;
  }
  // idle: behind the shield, walk at a target in sight and shoot the revolver; close enough, shout and charge
  if (!vis || d > C.advanceR) return;
  efcShwFace(b, T.pos.x, T.pos.z, dt); I.crouch = false; I.sprint = false;
  if (d > 3) efcShwMove(b, I, dx, dz, 0.55); else { I.mx = 0; I.mz = 0; }
  if (d < C.chargeR && now >= S.cd && !S.asked && Math.abs(T.pos.y - b.pos.y) < 1.2) {
    S.asked = true; S.cd = now + C.cooldown;
    const life = b.spawnAt;
    efcBarkAction(b, 'shield_charge', () => { S.asked = false; if (b.alive && b.spawnAt === life && S.hp > 0 && S.ph === 'idle') efcShwPhase(b, 'charge', MATCH.time); },
      () => { const go = b.alive && S.hp > 0 && b.target && b.target.alive; if (!go) S.asked = false; return go; }, 'shield');
  }
}
/* Host: the bash lands on the target if it is still in reach, in front of the shield and not behind a wall */
function efcShwBashLand(b, now) {
  const T = b.target, C = EFC_SHW;
  if (!T || !T.alive || !efcIsHumanEnt(T)) return false;
  const dx = T.pos.x - b.pos.x, dz = T.pos.z - b.pos.z, d = hyp(dx, dz);
  const off = Math.abs(angDiff(b.yaw, Math.atan2(-dx, -dz)));
  if (d > C.reach || off > C.cone || Math.abs(T.pos.y - b.pos.y) > 1.2) { if (C.log) C.log.push({ t: now, n: b.name, ev: 'miss', d: +d.toFixed(2) }); return false; }
  if (!lineClear(new V3(b.pos.x, b.pos.y + 1.1, b.pos.z), new V3(T.pos.x, T.pos.y + 1.1, T.pos.z))) return false;
  const data = { a: netIdOf(b) || '', x: +(dx / (d || 1)).toFixed(3), z: +(dz / (d || 1)).toFixed(3), d: C.bashDmg };
  if (C.log) C.log.push({ t: now, n: b.name, ev: 'hit', d: +d.toFixed(2) });
  if (T === PL.ent) efcShieldBashed(data, b);
  else if (MATCH.online) efcNetTo(netIdOf(T), 'shb', data);
  return true;
}
efcNetOnClient('shb', (d) => { if (d && typeof d.a === 'string' && !efcIsHost()) efcShieldBashed(d, netEntity(d.a)); });

/* ---------- Shield list to the guests: 'shw' { l: [[id, hp, phase]] } ---------- */
let efcShwSentAt = -99;
function efcShwList() {
  const l = [];
  for (const e of entities) if (e.efcShwMade && !e.isRemote && e.efcShw) { const id = netIdOf(e); if (id) l.push([id, Math.round(e.efcShw.hp), EFC_SHW_PH[e.efcShw.ph] || 0]); }
  return l;
}
function efcShwSend(now) {
  if (!MATCH.online || !efcIsHost() || !efcRaidMode()) return;
  if (!now && MATCH.time - efcShwSentAt < 0.25) return;
  efcShwSentAt = MATCH.time;
  netBroadcast({ t: 'efc', k: 'shw', d: { l: efcShwList() } }, true);
}
efcNetOnClient('shw', (d) => {
  if (efcIsHost() || !d || !Array.isArray(d.l)) return;
  const seen = new Set();
  for (const r of d.l.slice(0, 16)) {
    if (!Array.isArray(r) || typeof r[0] !== 'string') continue;
    const e = netEntity(r[0]); if (!e || e.isPlayer) continue;
    seen.add(e);
    const ph = EFC_SHW_PHN[r[2] | 0] || 'idle', S = e.efcShw || (e.efcShw = { hp: EFC_SHW.hp, ph: 'idle', t: MATCH.time, rev: 0 });
    if (S.ph !== ph) { S.ph = ph; S.t = MATCH.time; }
    S.hp = clamp(+r[1] || 0, 0, EFC_SHW.hp); e.efcShwMade = true;
  }
  for (const e of entities) if (e.isRemote && e.efcShwMade && !seen.has(e)) { e.efcShw = null; e.efcShwMade = false; }
});
efcOn('tick', () => { if (MATCH.online && efcIsHost() && MATCH.time - efcShwSentAt > 1) efcShwSend(true); });
efcOn('raid:begin', () => { if (EFC_SHW.log) EFC_SHW.log.length = 0; efcShwSentAt = -99; });
efcProvide('shield:info', () => entities.filter((e) => e.efcShwMade).map((e) => ({ name: e.name, alive: e.alive, hp: e.efcShw ? e.efcShw.hp : 0, ph: e.efcShw ? e.efcShw.ph : '' })));
