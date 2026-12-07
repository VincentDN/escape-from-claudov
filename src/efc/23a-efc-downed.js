/* Escape From Claudov C16-9 and C16-10: the downed state of human players in raids, and teammate revive.
   A body hit that would kill a human player downs them instead (health stays at 1); a headshot still kills at once. Downed: low
   to the ground, crawling at a fifth of walking speed, no firing, no inventory, bleeding out after EFC.cfg.downedBleed seconds through
   the normal death path. Any further damage kills. A squadmate within EFC.cfg.reviveR holds F for EFC.cfg.reviveTime to revive them
   (back to EFC.cfg.reviveHealth); moving or being hit cancels. Owner defaults confirmed 5 Dec 2026: 30 s bleed-out, no shooting while
   downed, solo players go down too.
   Authority: the engine applies every hit on a player on that player's own machine (applyDamage), so that machine decides the down
   and the bleed-out; the host relays the state to everyone ('dnS') and validates revives. Every machine marks the soldier with
   e.efcDowned = { since, by } (by: the downing attacker's name) and emits efcEmit('downed', ent, on). */
for (const [k, v] of Object.entries({ downedOn: true, downedBleed: 30, downedCrawl: 0.2, reviveR: 1.5, reviveTime: 5, reviveHealth: 25 })) if (EFC.cfg[k] === undefined) EFC.cfg[k] = v;
const EFC_DN = { rv: null, cam: 0, byEnt: null, log: null };

/* ---------- Ids across machines ---------- */
function efcDnId(e) { if (!e) return ''; if (e === PL.ent) return efcMyId(); return MATCH.online ? netIdOf(e) : ''; }
function efcDnEnt(id) {
  if (!id) return null;
  if (id === efcMyId()) return PL.ent;
  return (MATCH.online && NET.remotes && NET.remotes.get(id)) || null;
}
function efcDowned(e) { return !!(e && e.efcDowned && e.alive); }

/* ---------- Damage: down, or kill a downed player (local player only: the victim's machine applies its own hits) ---------- */
efcOn('damage', (dmg, victim, attacker, weapon, head) => {
  if (!efcRaidMode() || !victim || victim !== PL.ent || !(dmg > 0)) return undefined;
  if (victim.efcDowned) return Math.max(dmg, victim.health + 1); // any further damage kills
  const cap = efcCall('damage:oneShot', dmg, victim, attacker, weapon, head); // the one-shot rule first (40-efc-wardens.js)
  if (cap !== undefined) dmg = cap;
  if (head || dmg < victim.health || !EFC.cfg.downedOn) return undefined; // headshots kill at once (one-shot rule)
  efcDownedStart(victim, attacker);
  return Math.max(0, victim.health - 1);
});

function efcDownedStart(e, attacker) {
  const by = attacker && attacker !== e ? attacker.name || '' : '';
  e.efcDowned = { since: MATCH.time, by };
  EFC_DN.byEnt = attacker && attacker !== e ? attacker : null;
  EFC_DN.rv = null;
  // whatever the hands were doing stops: no reload, aim, grenade, knife; the weapon goes down
  PL.reload = null; PL.adsWant = false; PL.queued = false; PL.held = false; PL.runShot = false;
  if (PL.nadeState) { dropCookedNade(); PL.nadeState = null; }
  PL.knifeT = 0; PL.knifeBtn = null; PL.crouchToggle = true;
  if (e.arms) e.arms.reload = null;
  VM.lowerTarget = 1;
  if (EFC_DN.log) EFC_DN.log.push({ k: 'down', t: MATCH.time, by });
  efcNetToHost('dn', { on: 1, by });
}

/* Inputs while downed (updatePlayer, src/08-player.js): crawl, no shot, no aim, no sprint or jump */
function efcDownedInput(e, I) {
  if (!efcRaidMode() || !efcDowned(e)) return false;
  const k = EFC.cfg.downedCrawl / 0.6; // the controller already slows a crouch to 0.6
  I.mz *= k; I.mx *= k; I.fire = false; I.firePressed = false; I.ads = false; I.sprint = false; I.jump = false; I.crouch = true;
  PL.queued = false; PL.held = false; PL.runShot = false; PL.adsWant = false; PL.reload = null;
  if (e.arms) e.arms.reload = null;
  VM.lowerTarget = 1;
  return true;
}

const EFC_DN_RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
function efcDnStill() { return !!(EFC_DN_RM && EFC_DN_RM.matches); }
/* The camera low to the ground, tilted (applyCamera, after the lean). Reduced motion: no ease, no tilt. */
function efcDownedCam(dt) {
  const e = PL.ent, on = efcRaidMode() && efcDowned(e), rm = efcDnStill();
  EFC_DN.cam = rm ? (on ? 1 : 0) : damp(EFC_DN.cam, on ? 1 : 0, on ? 5 : 3, dt);
  if (EFC_DN.cam < 0.001) return;
  camera.position.y -= Math.max(0, PL.eyeH - 0.34) * EFC_DN.cam;
  if (!rm) camera.rotation.z += 0.16 * EFC_DN.cam;
}

/* ---------- Bleed-out and clean-up (every raid logic step) ---------- */
efcOn('tick', (dt) => {
  for (const e of entities) if (e.efcDowned && !e.alive) e.efcDowned = null; // died (any cause): no longer downed
  const me = PL.ent;
  if (me.efcDowned && me.alive && MATCH.time - me.efcDowned.since >= EFC.cfg.downedBleed) {
    const a = EFC_DN.byEnt && entities.includes(EFC_DN.byEnt) ? EFC_DN.byEnt : me;
    if (EFC_DN.log) EFC_DN.log.push({ k: 'bled', t: MATCH.time });
    killEnt(me, a, 'Bled out', false, new V3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)));
  }
  efcReviveTick(dt || 0);
});
function efcDownedReset() { for (const e of entities) e.efcDowned = null; EFC_DN.rv = null; EFC_DN.byEnt = null; EFC_DN.cam = 0; }
efcOn('raid:begin', efcDownedReset);
efcOn('match:left', efcDownedReset);

/* ---------- Network: the downed machine tells the host, the host tells everyone ---------- */
efcNetOnHost('dn', (d, from) => {
  if (!d || typeof d !== 'object') return;
  const e = efcDnEnt(from); if (!e || !e.alive) return;
  efcNetToAll('dnS', { id: from, on: d.on ? 1 : 0, by: typeof d.by === 'string' ? d.by.slice(0, 40) : '' });
});
efcNetOnClient('dnS', (d) => {
  if (!d || typeof d.id !== 'string') return;
  const e = efcDnEnt(d.id); if (!e) return;
  if (d.on) {
    if (!e.alive) return;
    if (!e.efcDowned) e.efcDowned = { since: MATCH.time, by: d.by || '' };
    efcEmit('downed', e, true);
    return;
  }
  const was = !!e.efcDowned; e.efcDowned = null;
  if (e === PL.ent && e.alive && d.rv) {
    e.health = Math.max(e.health, EFC.cfg.reviveHealth); EFC_DN.byEnt = null; PL.crouchToggle = true; VM.lowerTarget = PL.knifeOut ? 1 : 0;
    const who = efcDnEnt(d.rv);
    if (typeof hudMsg === 'function') hudMsg(who && who.name ? `Revived by ${who.name}` : 'Revived', 'ally', 2);
  }
  if (EFC_DN.log) EFC_DN.log.push({ k: 'revived', id: d.id, rv: d.rv || '', t: MATCH.time });
  if (was) efcEmit('downed', e, false);
});

/* ---------- Revive: the reviver's machine times the hold, the host checks it and revives ---------- */
function efcReviveTarget() {
  const me = PL.ent; if (!efcRaidLive() || !me.alive || me.efcDowned) return null;
  let best = null, bd = EFC.cfg.reviveR;
  for (const e of entities) {
    if (e === me || !efcDowned(e) || !efcIsHuman(e) || !allied(e, me)) continue;
    const d = hyp(e.pos.x - me.pos.x, e.pos.z - me.pos.z);
    if (d <= bd && Math.abs(e.pos.y - me.pos.y) < 1.5) { bd = d; best = e; }
  }
  return best;
}
function efcReviveHold(down) {
  if (!down) { EFC_DN.rv = null; return false; }
  const T = efcReviveTarget(); if (!T) return false;
  EFC_DN.rv = { id: efcDnId(T), ent: T, t: 0, hurt: PL.lastDmgT, x: PL.ent.pos.x, z: PL.ent.pos.z };
  return true;
}
function efcReviveTick(dt) {
  const R = EFC_DN.rv; if (!R) return;
  const me = PL.ent, T = R.ent;
  const moved = hyp(me.pos.x - R.x, me.pos.z - R.z) > 0.25;
  if (!me.alive || me.efcDowned || !efcDowned(T) || moved || PL.lastDmgT !== R.hurt || hyp(T.pos.x - me.pos.x, T.pos.z - me.pos.z) > EFC.cfg.reviveR + 0.3) {
    if (EFC_DN.log) EFC_DN.log.push({ k: 'rvCancel', t: MATCH.time, moved, hurt: PL.lastDmgT !== R.hurt });
    EFC_DN.rv = null; return;
  }
  R.t += dt;
  if (R.t >= EFC.cfg.reviveTime) { EFC_DN.rv = null; efcNetToHost('rv', { id: R.id }); }
}
efcNetOnHost('rv', (d, from) => {
  if (!d || typeof d.id !== 'string') return;
  const R = efcDnEnt(from), T = efcDnEnt(d.id);
  if (!R || !T || R === T || !R.alive || R.efcDowned || !efcDowned(T) || !allied(R, T)) return;
  if (hyp(R.pos.x - T.pos.x, R.pos.z - T.pos.z) > EFC.cfg.reviveR + 1) return; // a little slack for the network
  efcNetToAll('dnS', { id: d.id, on: 0, rv: from });
});

/* ---------- Bodies on the ground: hit volumes and the points bots look at, for downed players simulated here ---------- */
const EFC_DN_HB = [{ f: 0.78, y: 0.2, r: 0.15, part: 'head' }, { f: 0.38, y: 0.2, r: 0.22, part: 'body' }, { f: 0, y: 0.18, r: 0.21, part: 'body' },
  { f: -0.45, y: 0.13, r: 0.17, part: 'legs' }, { f: -0.85, y: 0.1, r: 0.15, part: 'legs' }];
function efcDownedSpheres(e, HS) {
  const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw);
  for (let i = 0; i < EFC_DN_HB.length; i++) { const h = EFC_DN_HB[i]; HS[i].c.set(e.pos.x + fx * h.f, e.pos.y + h.y, e.pos.z + fz * h.f); HS[i].r = h.r; HS[i].part = h.part; }
  return EFC_DN_HB.length;
}
/* kind: 'eye' | 'chest' | 'head' */
function efcDownedPoint(e, out, kind) {
  const f = kind === 'chest' ? 0.38 : 0.7, y = kind === 'chest' ? 0.22 : 0.3;
  return out.set(e.pos.x - Math.sin(e.yaw) * f, e.pos.y + y, e.pos.z - Math.cos(e.yaw) * f);
}

/* ---------- Pose: the soldier model tipped forward onto the ground (animSoldier, after poseSoldier) ---------- */
const efcDnQ = new THREE.Quaternion(), efcDnAxis = new V3();
function efcDownedPrePose(e) { if (e.efcDowned && e.alive) { e.crouchAmt = 0; e.sprinting = false; } }
function efcDownedPose(e, dt) {
  const S = e.model; if (!S) return;
  const on = !!(e.efcDowned && e.alive);
  S.efcDn = damp(S.efcDn || 0, on ? 1 : 0, on ? 6 : 4, dt || 0);
  if (!on && S.efcDn < 0.002) { S.efcDn = 0; return; }
  const k = S.efcDn, a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
  const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), px = e.pos.x, pz = e.pos.z, py0 = e.pos.y + 0.95, py1 = e.pos.y + lerp(0.95, 0.2, k);
  for (let i = 0; i < 15; i++) {
    const J = S.J[i], rx = J.x - px, rz = J.z - pz, u = J.y - py0, fo = rx * fx + rz * fz, sx = rx - fx * fo, sz = rz - fz * fo;
    const u2 = u * ca - fo * sa, f2 = fo * ca + u * sa;
    J.set(px + sx + fx * f2, Math.max(e.pos.y + 0.05, py1 + u2), pz + sz + fz * f2);
  }
  efcDnAxis.set(fz, 0, -fx); // up x forward: tips the head forward and the chest down
  efcDnQ.setFromAxisAngle(efcDnAxis, a);
  if (S.headQ) S.headQ.premultiply(efcDnQ);
  if (S.gun && on && k > 0.3) S.gun.visible = false; // no weapon in hand while downed
}

efcProvide('downed:state', () => {
  const me = PL.ent, D = me && me.alive ? me.efcDowned : null, R = EFC_DN.rv, T = efcReviveTarget();
  return {
    downed: !!D, left: D ? Math.max(0, EFC.cfg.downedBleed - (MATCH.time - D.since)) : 0, bleed: EFC.cfg.downedBleed, by: D ? D.by : '',
    rv: R ? { name: R.ent.name || '', p: Math.min(1, R.t / EFC.cfg.reviveTime) } : null, near: !R && T ? T.name || 'squadmate' : null,
  };
});
efcProvide('downed:reviveHold', efcReviveHold);
efcProvide('downed:is', efcDowned);
