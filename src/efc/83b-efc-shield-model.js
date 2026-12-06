/* C4 Shield Warden, every machine: the ballistic shield on the soldier (placed each tick from his position, pulled back for the wind-up,
   thrust out for the bash, dropped to the ground when it breaks), the revolver model, and what the bash does to the player it lands
   on: a hit, a shove backwards and a daze (slow, unsteady legs, no shot for a moment, the view swimming; no ear ringing, owner rule).
   Logic and authority: 83-efc-shield-warden.js. Player seam: efcShieldDazeInput in updatePlayer (src/08-player.js). */
const EFC_SHWM = { mats: null, geo: null, drops: [], k: { idle: [0, 0, 0], charge: [0.04, -0.06, 0.08], windup: [-0.16, 0.05, -0.35], bash: [0.22, 0, 0.12], recover: [0.06, -0.12, 0.2] } };
const EFC_SHWP = { knT: 0, kx: 0, kz: 0, daze: 0, dur: 1, t: 0 };

/* ---------- The revolver: the M9's frame and grip with a swing-out drum, a long barrel and a top strap in place of the slide ---------- */
defineGun('revolver', 'pistol', (c) => {
  GUN_MODELS.m9.build(c);
  const { g, M, info } = c, by = 0.0375;
  if (info.slide) info.slide.visible = false;
  info.slide = new THREE.Group(); g.add(info.slide); info.slideTravel = 0;
  bx(g, M.blued, 0, by + 0.012, -0.045, 0.02, 0.012, 0.12);           // top strap over the drum
  cz(g, M.blued, 0, by - 0.003, -0.022, 0.019, 0.044);                // the drum
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cz(g, M.metal, Math.cos(a) * 0.012, by - 0.003 + Math.sin(a) * 0.012, -0.0005, 0.004, 0.002); }
  cz(g, M.blued, 0, by + 0.004, -0.145, 0.0085, 0.16);                // barrel
  bx(g, M.blued, 0, by - 0.008, -0.12, 0.009, 0.012, 0.09);           // ejector rod housing
  bx(g, M.blued, 0, by + 0.02, -0.218, 0.003, 0.008, 0.008);          // front sight
  bx(g, M.blued, 0, by + 0.022, 0.012, 0.006, 0.018, 0.012, 0.5);     // hammer
  info.muzzle.position.set(0, by + 0.004, -0.226);
  if (info.mount && info.mount.muzzle) info.mount.muzzle.z = -0.225;
});

/* ---------- The shield mesh ---------- */
function efcShwMats() {
  if (EFC_SHWM.mats) return EFC_SHWM.mats;
  EFC_SHWM.mats = {
    plate: new THREE.MeshStandardMaterial({ color: 0x2f342c, metalness: 0.55, roughness: 0.62 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x1b1c1a, metalness: 0.4, roughness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0c1418, metalness: 0.2, roughness: 0.08 }),
    band: new THREE.MeshStandardMaterial({ color: 0xc9c2a8, metalness: 0.05, roughness: 0.85 }),
  };
  return EFC_SHWM.mats;
}
/* A plate 0.6 x 1.2 m, curved a little, a viewport near the top, a pale band and two handles behind; local -z is its front */
function efcShwBuild() {
  const M = efcShwMats(), S = EFC_SHW, g = new THREE.Group(), H = S.y1 - S.y0, B = new THREE.BoxGeometry(1, 1, 1);
  const add = (mat, x, y, z, w, h, d, ry = 0) => { const m = new THREE.Mesh(B, mat); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
  const wing = S.w * 0.22;
  add(M.plate, 0, H / 2, 0, S.w - wing * 2 + 0.002, H, 0.03);
  for (const s of [-1, 1]) add(M.plate, s * (S.w / 2 - wing / 2 + 0.004), H / 2, 0.018, wing, H, 0.03, -s * 0.28); // curved wings
  add(M.rim, 0, H - 0.01, 0.004, S.w, 0.03, 0.04); add(M.rim, 0, 0.01, 0.004, S.w, 0.03, 0.04);
  add(M.glass, 0, H - 0.18, -0.018, 0.3, 0.09, 0.012);
  add(M.rim, 0, H - 0.18, -0.016, 0.34, 0.12, 0.008);
  add(M.band, 0, H - 0.46, -0.017, S.w - wing * 2, 0.07, 0.006);
  for (const y of [H * 0.38, H * 0.58]) { add(M.rim, -0.04, y, 0.1, 0.03, 0.14, 0.03); for (const s of [-1, 1]) add(M.rim, -0.04, y + s * 0.07, 0.05, 0.03, 0.02, 0.08); } // handles on standoffs
  g.userData.efcShield = true;
  return g;
}
function efcShwMesh(e) {
  const M = e.model; if (!M || !M.root) return null;
  if (!M.efcShield) { M.efcShield = efcShwBuild(); M.root.add(M.efcShield); }
  return M.efcShield;
}
/* Every tick: each Shield Warden's plate follows him; the pose eases between the phase offsets [forward, up, tilt] */
function efcShwPlace(e, dt) {
  const m = efcShwMesh(e); if (!m) return;
  const S = e.efcShw, show = !!S && S.hp > 0 && e.alive && e.model.root.visible && !e.model.rag;
  if (!show) { if (m.visible && S && S.hp <= 0 && e.alive) efcShwDrop(e, m); m.visible = false; return; }
  m.visible = true;
  const K = EFC_SHWM.k[S.ph] || EFC_SHWM.k.idle, p = m.userData.p || (m.userData.p = [0, 0, 0]), r = 1 - Math.exp(-dt * (S.ph === 'bash' ? 30 : 12));
  for (let i = 0; i < 3; i++) p[i] += (K[i] - p[i]) * r;
  const P = efcShwPlate(e.pos.x, e.pos.y, e.pos.z, e.yaw, e.crouchAmt, _efcShwP), k = lerp(1, EFC_SHW.crouchK, e.crouchAmt || 0);
  m.position.set(P.cx + P.nx * p[0], P.ya + p[1], P.cz + P.nz * p[0]);
  m.rotation.set(-p[2] * 0.5, e.yaw, 0, 'YXZ'); m.scale.set(1, k, 1);
  const t = efcTallK(e); if (t !== 1) { efcTallPt(e, 1 / t, m.position); m.scale.multiplyScalar(1 / t); } // the taller soldier's root is scaled (83c)
}
/* The shield breaks: a copy of the plate tips over and lies on the ground for a while */
function efcShwDrop(e, m) {
  const c = m.clone(); c.scale.set(1, 1, 1); scene.add(c);
  EFC_SHWM.drops.push({ o: c, t: 0, y0: c.position.y, g: gy0(c.position.x, c.position.z), yaw: e.yaw, s: Math.random() < 0.5 ? -1 : 1 });
  sfxImpact(c.position, 'metal');
}
function efcShwDrops(dt) {
  for (const d of EFC_SHWM.drops) {
    if (d.t > 1) continue;
    d.t = Math.min(1.01, d.t + dt * 1.6); const u = Math.min(1, d.t), f = u * u;
    d.o.rotation.set(-f * 1.45, d.yaw, d.s * f * 0.3, 'YXZ');
    d.o.position.y = lerp(d.y0, d.g + 0.03, f);
    if (d.t > 1) sfxImpact(d.o.position, 'metal');
  }
}
function efcShwDropsClear() { for (const d of EFC_SHWM.drops) { scene.remove(d.o); } EFC_SHWM.drops.length = 0; }
efcOn('tick', (dt) => {
  for (const e of entities) if (e.efcShwMade || (e.model && e.model.efcShield)) {
    if (!e.efcShwMade && e.model.efcShield) { e.model.efcShield.visible = false; continue; }
    efcShwPlace(e, dt);
  }
  efcShwDrops(dt);
});
efcOn('raid:begin', efcShwDropsClear);
efcOn('raid:over', efcShwDropsClear);
efcOn('match:left', efcShwDropsClear);

/* ---------- The bash on this machine's own player ---------- */
function efcShwStill() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
function efcShieldBashed(d, attacker) {
  const e = PL.ent; if (!efcRaidMode() || !e.alive) return;
  const x = clamp(+d.x || 0, -1, 1), z = clamp(+d.z || 0, -1, 1), dir = new V3(x, 0, z), C = EFC_SHW;
  applyDamage(e, clamp(+d.d || C.bashDmg, 0, 60), attacker || e, 'Revolver', false, dir, attacker ? attacker.pos : null);
  Object.assign(EFC_SHWP, { knT: C.knockT, kx: x, kz: z, daze: C.daze, dur: C.daze, t: MATCH.time });
  e.vy = Math.max(e.vy || 0, 2.2); // a little off the ground: the shove reads as a hit, not a slide
  PL.vpP += 2.4; PL.vpY += (Math.random() < 0.5 ? -1 : 1) * 1.6; PL.vrollP += (Math.random() < 0.5 ? -1 : 1) * 1.3;
  if (typeof FinalShader !== 'undefined') FinalShader.uniforms.uDamage.value = Math.min(0.9, FinalShader.uniforms.uDamage.value + 0.5);
  sfxImpact(e.pos.clone().setY(e.pos.y + 1.2), 'metal'); efcShwThump();
  if (typeof padRumble === 'function') padRumble(1, 1, 380);
  efcEmit('shield:bashed', d);
}
/* A dull body blow: a low sine drop with a short noise crack (HUD bus, no ringing) */
function efcShwThump() {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx) return;
  const a = AU.ctx, t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.28);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  o.connect(g); g.connect(AU.hud); o.start(t); o.stop(t + 0.45);
}
/* updatePlayer seam, after the downed input: the shove, then the daze */
function efcShieldDazeInput(e, I, dt) {
  const P = EFC_SHWP; if (!efcRaidMode() || (P.knT <= 0 && P.daze <= 0)) return false;
  if (!e.alive) { P.knT = 0; P.daze = 0; return false; }
  if (P.knT > 0) {
    const v = EFC_SHW.knock * (P.knT / EFC_SHW.knockT);
    P.knT = Math.max(0, P.knT - dt); e.vel.x = P.kx * v; e.vel.z = P.kz * v;
    I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false;
  }
  if (P.daze > 0) {
    P.daze = Math.max(0, P.daze - dt);
    const k = P.daze / P.dur, since = P.dur - P.daze;
    I.mx *= lerp(1, 0.45, k); I.mz *= lerp(1, 0.45, k); I.sprint = false; I.ads = false; I.jump = false;
    if (since < 0.8) { I.fire = false; I.firePressed = false; PL.queued = false; }
    if (!efcShwStill()) {
      const n = MATCH.time * 2.2; PL.vpY += Math.sin(n * 1.7) * 2.2 * k * dt; PL.vrollP += Math.sin(n) * 1.6 * k * dt; PL.vpP += Math.cos(n * 1.3) * 0.9 * k * dt;
    }
    if (typeof FinalShader !== 'undefined') FinalShader.uniforms.uDamage.value = Math.max(FinalShader.uniforms.uDamage.value, 0.28 * k);
  }
  return true;
}
efcOn('raid:begin', () => { EFC_SHWP.knT = 0; EFC_SHWP.daze = 0; });
efcProvide('shield:daze', () => ({ knock: EFC_SHWP.knT, daze: EFC_SHWP.daze }));
