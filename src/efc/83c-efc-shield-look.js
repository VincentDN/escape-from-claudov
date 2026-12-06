/* C4 Shield Warden look (owner, 6 Dec 2026: "a taller thicker armored dude with riot helmet and faceplate", revolver in one hand):
   the Riot outfit, the soldier drawn 10 % taller and wider (skins with efcTall: model root scaled about his feet, hit volumes, eye,
   head and chest follow), and the one-handed hold: the left forearm carries the shield by its handle, the right arm reaches the
   revolver out past the shield's right edge. Bot-only outfit, like 81-efc-warden-outfits.js. Seam: efcShieldPose in animSoldier. */

/* ---------- The Riot outfit ---------- */
/* Faceplate: a curved polycarbonate visor hinged under the helmet rim, from the brow to below the chin, standing clear of the face.
   Head frame (soldierRest().mats[SB.HEA]): front is -z, the helmet shell is centred at (0, 0.024, 0.008). */
const EFC_RIOT_VISOR = { R: 0.14, cz: 0.0, ph: 1.0, y0: 0.045, y1: -0.088, tilt: 0.018 };
function efcRiotVisorPt(u, vv, grow, out) {
  const V = EFC_RIOT_VISOR, ph = (u - 0.5) * 2 * V.ph, y = lerp(V.y0, V.y1, vv), R = V.R + grow;
  return out.set(Math.sin(ph) * R, y, V.cz - Math.cos(ph) * R * 0.94 - V.tilt * vv * vv);
}
function efcRiotModel(B, skin, hi) {
  const R = soldierRest(), hm = R.mats[SB.HEA], H = SB.HEA, G = skinGear(skin), v = new V3();
  // the visor, both faces (seen from the front and, close up, from inside)
  for (const side of [1, -1]) {
    skinSurf(B, hi ? 18 : 6, hi ? 6 : 2, (u, vv, o) => {
      efcRiotVisorPt(u, vv, side > 0 ? 0 : -0.004, v).applyMatrix4(hm);
      o.x = v.x; o.y = v.y; o.z = v.z; o.w = H; o.col = G.visor;
      const t = GEAR_TILE.paint; o.U = t[0]; o.V = t[1];
    }, { out: side > 0 });
  }
  // the visor's rubber edge along the bottom and sides, and the hinge bosses on the helmet
  const edge = [];
  for (let i = 0; i <= (hi ? 16 : 6); i++) edge.push(efcRiotVisorPt(i / (hi ? 16 : 6), 1, 0.002, new V3()).applyMatrix4(hm));
  gBand(B, edge, 0.014, 0.008, (p) => p.clone().sub(new V3(0, 0, 0.01).applyMatrix4(hm)), H, G.poly, () => GEAR_TILE.rub, hi ? 12 : 4);
  for (const s of [-1, 1]) gCyl(B, 0.02, 0.02, 0.016, hi ? 12 : 6, hm.clone().multiply(gMat(s * 0.112, 0.03, -0.03, 0, 0, Math.PI / 2)), H, G.poly, 'poly');
  // neck guard: a padded skirt hanging from the back of the helmet
  gBox(B, 0.17, 0.085, 0.03, 0.012, hm.clone().multiply(gMat(0, -0.055, 0.118, 0.25)), H, G.pad, 'nyl', -0.9);
  // shoulder pauldrons and elbow pads, on both arms
  for (const sx of [-1, 1]) {
    const b = SIDE_B(sx), sh = R.J[b.jSh], el = R.J[b.jEl];
    const up = new V3().subVectors(el, sh).normalize(), mid = sh.clone().lerp(el, 0.22), out = new V3(sx, 0, 0);
    const X = new V3().crossVectors(up, new V3(0, 0, 1)).normalize(), Z = new V3().crossVectors(X, up);
    const m = new THREE.Matrix4().makeBasis(X, up, Z).setPosition(mid.addScaledVector(out, 0.03).add(new V3(0, 0.01, 0)));
    gBox(B, 0.035, 0.13, 0.135, 0.014, m, b.ua, G.plate, 'poly', 2.6);
    gBox(B, 0.03, 0.075, 0.12, 0.012, m.clone().multiply(gMat(0.008, -0.07, 0)), b.ua, G.plate.clone().multiplyScalar(0.85), 'poly', 2.8);
    gBox(B, 0.075, 0.09, 0.07, 0.025, new THREE.Matrix4().makeBasis(X, up, Z).setPosition(el.clone().add(new V3(0, 0, 0.045))), b.el, G.pad, 'poly');
  }
  // a groin flap and thigh plates (no extra chest plate: the hands come in to the chest when he reloads)
  gBox(B, 0.2, 0.15, 0.03, 0.012, gMat(0, 0.9, -0.13, 0.08), SB.PEL, G.pad, 'nyl', -1.2);
  for (const sx of [-1, 1]) {
    const b = SIDE_B(sx), hp = R.J[b.jHi], kn = R.J[b.jKn], c = hp.clone().lerp(kn, 0.35);
    gBox(B, 0.13, 0.2, 0.03, 0.012, gMat(c.x + sx * 0.01, c.y, c.z - 0.085, 0.04), b.th, G.pad, 'nyl', -2);
  }
}
const EFC_BULK_RIOT = { torso: [1.4, 1.3], pelvis: [1.2, 1.14], head: 1.15, neck: 1.5, upperArm: 1.62, foreArm: 1.46, thigh: 1.38, shin: 1.26 };
SKINS.riot = {
  name: 'Riot Warden', role: 'Shield, revolver, breaching charge', seed: 1409, sym: 'X', efcBot: true, efcTall: 1.1,
  camo: { style: 'poly', base: '#3b4048', soft: ['#41464f', '#353a42', '#3e434b'], mid: ['#2b3037', '#4f545c', '#22252a'], n: [50, 40, 28], branch: ['#1a1c20'], hi: '#8d929a' },
  gear: { vest: '#262a2f', pouch: '#30353b', helm: '#23272c', glove: '#1c1e21', boot: '#1f2023', sole: '#111213', belt: '#2a2d31', poly: '#141517', cup: '#23272c', knee: '#2c3036',
    knit: '#1d1f22', mask: '#1d1f22', lens: '#0c0e10', patch: '#2a2d31', symc: '#c6c9cc', plate: '#3a4049', pad: '#2c3036', visor: '#6b7f88' },
  parts: { helmet: 'paint', mask: 'fab', glasses: false, pouches: 'ar' },
  tone: [[1.12, 1.12, 1.14], [0.5, 0.5, 0.52]], model: efcRiotModel, bulk: EFC_BULK_RIOT,
};

/* ---------- Taller: the model root scales about his feet, and what aims at him follows ---------- */
function efcTallK(e) { const s = e && e.model && SKINS[e.skin]; return s && s.efcTall && !e.isPlayer ? s.efcTall : 1; }
function efcTallPt(e, k, p) { return p.set(e.pos.x + (p.x - e.pos.x) * k, e.pos.y + (p.y - e.pos.y) * k, e.pos.z + (p.z - e.pos.z) * k); }
const efcAnimSoldierBase = animSoldier;
// eslint-disable-next-line no-global-assign
animSoldier = function (e, dt) {
  efcAnimSoldierBase(e, dt);
  const R = e.model && e.model.root; if (!R) return;
  const k = efcTallK(e);
  if (k === 1 && R.scale.x === 1) return;
  R.scale.setScalar(k); R.position.set(e.pos.x * (1 - k), e.pos.y * (1 - k), e.pos.z * (1 - k));
};
const efcHitSpheresBase = hitSpheres;
// eslint-disable-next-line no-global-assign
hitSpheres = function (e) {
  const n = efcHitSpheresBase(e), k = efcTallK(e);
  if (k !== 1) for (let i = 0; i < n; i++) { efcTallPt(e, k, HS[i].c); HS[i].r *= k; }
  return n;
};
for (const name of ['entEye', 'entHead', 'entChest']) {
  const base = window[name];
  window[name] = function (e, out) { const r = base(e, out), k = efcTallK(e); return k !== 1 && e.alive ? efcTallPt(e, k, r) : r; };
}

/* ---------- The one-handed hold ---------- */
const _efcShA = new V3(), _efcShB = new V3(), _efcShE = new V3(), _efcShH = new V3(), _efcShD = new V3(), _efcShP = {};
/* Where the left hand grips the shield (the upper handle, behind the plate), in the soldier's unscaled frame */
function efcShwHandle(e, out) {
  const m = e.model.efcShield, p = (m && m.userData.p) || EFC_SHWM.k.idle, k = efcTallK(e);
  const P = efcShwPlate(e.pos.x, e.pos.y, e.pos.z, e.yaw, e.crouchAmt, _efcShP), ck = lerp(1, EFC_SHW.crouchK, e.crouchAmt || 0);
  const H = (EFC_SHW.y1 - EFC_SHW.y0) * ck, back = p[0] - 0.15; // the wrist sits behind the handle, the fist round it
  out.set(P.cx + P.nx * back - P.rx * 0.04, P.ya + p[1] + H * 0.56, P.cz + P.nz * back - P.rz * 0.04);
  return efcTallPt(e, 1 / k, out); // the root scale takes it back onto the real plate
}
function efcShieldPose(e, dt) {
  const S = e.model;
  if (!e.efcShwMade || !S || !S.J || !S.gun || e.efcTip || e.efcDowned || !efcRaidMode()) return;
  const J = S.J, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), rx = cy, rz = -sy, fx = -sy, fz = -cy;
  // right arm: the revolver held out one-handed along its aim, from the right shoulder, past the shield's right edge
  const aim = _efcShD.set(0, 0, -1).applyQuaternion(S.gun.quaternion);
  const reach = (SD.ua + SD.fa) * 0.95;
  const sh = J[J_SHR], tgt = _efcShA.copy(sh).addScaledVector(aim, reach).add(_efcShB.set(rx * 0.03, -0.03, rz * 0.03));
  const pole = _efcShB.copy(sh).add(_efcShE.set(rx * 0.25, -0.35, rz * 0.25));
  ik2(sh, tgt, SD.ua, SD.fa, pole, _efcShE, _efcShH);
  S.gun.position.add(_efcShA.subVectors(_efcShH, J[J_HAR]));
  J[J_ELR].copy(_efcShE); J[J_HAR].copy(_efcShH);
  // left arm: on the shield's handle while it holds; once it breaks, down at his side
  const shL = J[J_SHL], S2 = e.efcShw;
  if (S2 && S2.hp > 0) efcShwHandle(e, _efcShA);
  else _efcShA.copy(shL).add(_efcShB.set(fx * 0.08 - rx * 0.06, -0.52, fz * 0.08 - rz * 0.06));
  const poleL = _efcShB.copy(shL).add(_efcShE.set(-rx * 0.35 - fx * 0.05, -0.3, -rz * 0.35 - fz * 0.05));
  ik2(shL, _efcShA, SD.ua, SD.fa, poleL, _efcShE, _efcShH);
  J[J_ELL].copy(_efcShE); J[J_HAL].copy(_efcShH);
}
