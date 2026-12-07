/* RPK Custom (owner, 7 Dec 2026: "build a fully upgraded RPK from the in-game model ... a visual reference for gun modding"). The
   Partisan RPK's receiver, barrel, sights and trigger, with every furniture part replaced by native code-built geometry: a tan
   skeletonised side-folding stock with a black cheek riser and buttpad, a tan pistol grip, a long tan skeletonised handguard
   (M-LOK-style slots on top, a triangle lattice below, a full-length top rail), a compact tube red dot on a raised tan mount, a
   translucent waffle-sided 40-round magazine with a tan baseplate and the rounds showing through, and a slotted muzzle brake.
   Look target for weapon modding (W1-W12, BD-19) and the FPS weapon rework (BD-24): dark metal, tan polymer, small accent knobs.
   The plain RPK stays as it is. Range only (lootW 0): it lies on the shooting range table with every other gun. */
const EFC_RPKC = {
  id: 'rpkc', name: 'RPK Custom', x: -0.0098, // the model's centre line
  bore: 0.095, // barrel axis height at the muzzle
  hg: { zR: 0.034, zF: -0.262, yB: 0.054, yT: 0.131, hw: 0.025 }, // handguard: rear, front, bottom, top of the cover, half width
  rail: 0.1435, // top of the rail teeth
  dot: { z: -0.032, lift: 0.018, r: 0.0155, len: 0.056 }, // red dot: tube centre z, mount height, tube radius and length
  eye: 0.205, // eye position (adsZ) in aim
  brake: [-0.516, -0.566], // muzzle brake rear and front
};
const EFC_RPKC_MATS = {};
function efcRpkcMaterials() {
  if (EFC_RPKC_MATS.tan) return EFC_RPKC_MATS;
  const mk = (color, roughness, metalness, kind, o = {}) => {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness, envMapIntensity: 1 }, o));
    return kind ? gunWear(m, kind) : m;
  };
  Object.assign(EFC_RPKC_MATS, {
    tan: mk(0x76623f, 0.66, 0.04, 'paint'), // FDE polymer and anodised aluminium
    tanDark: mk(0x66543a, 0.68, 0.04, 'paint'), // the mount, a shade darker than the handguard
    black: mk(0x1d1e20, 0.55, 0.35, 'steel'), // red dot body, hinge, cheek riser
    rubber: mk(0x151516, 0.9, 0.02, 'poly'),
    knob: mk(0x55563e, 0.5, 0.3, 'paint'), // accent: olive-bronze turret caps
    brass: mk(0xb58f3e, 0.32, 0.95, 'smooth'),
    tip: mk(0x5c3b23, 0.5, 0.6, 'smooth'), // copper bullet tips
    clear: new THREE.MeshStandardMaterial({ color: 0x98a2a8, roughness: 0.2, metalness: 0.0, transparent: true, opacity: 0.3, depthWrite: false }),
    clearRib: new THREE.MeshStandardMaterial({ color: 0xaab3b8, roughness: 0.16, metalness: 0.0, transparent: true, opacity: 0.45, depthWrite: false }),
  });
  return EFC_RPKC_MATS;
}

/* Handguard: two side panels (slots on top, a lattice of triangles below), top cover with a Picatinny rail, bottom plate, front cap */
function efcRpkcHandguard(u, K) {
  const H = EFC_RPKC.hg, t = 0.004, xp = H.hw - t / 2;
  const outline = [[H.zR, H.yB + 0.004, 0.004], [H.zR, 0.1, 0.002], [0.002, 0.104, 0.002], [0.002, H.yT, 0.001], [H.zF, H.yT, 0.002],
    [H.zF, H.yB + 0.006, 0.004], [H.zF + 0.01, H.yB, 0.004], [H.zR - 0.008, H.yB, 0.004]];
  const holes = [];
  for (let z = -0.014; z > H.zF + 0.03; z -= 0.041) holes.push([[z, 0.111, 0.0034], [z - 0.03, 0.111, 0.0034], [z - 0.03, 0.12, 0.0034], [z, 0.12, 0.0034]]);
  const y0 = 0.063, y1 = 0.099, L = 0.036, s = 0.0055, z0 = 0.004; // lattice band: bottom, top, triangle base, strut
  const B = (k) => [z0 - k * L, y0], T = (k) => [z0 - (k + 0.5) * L, y1];
  const tri = (a, b, c) => { // the triangle shrunk about its incentre so every strut is s wide
    const la = hyp(b[0] - c[0], b[1] - c[1]), lb = hyp(a[0] - c[0], a[1] - c[1]), lc = hyp(a[0] - b[0], a[1] - b[1]), P = la + lb + lc;
    const I = [(la * a[0] + lb * b[0] + lc * c[0]) / P, (la * a[1] + lb * b[1] + lc * c[1]) / P];
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, r = (2 * area) / P, f = (r - s / 2) / r;
    return [a, b, c].map(([z, y]) => [I[0] + (z - I[0]) * f, I[1] + (y - I[1]) * f, 0.0016]);
  };
  for (let k = 0; z0 - (k + 1.5) * L > H.zF + 0.004; k++) holes.push(tri(B(k), T(k), B(k + 1)), tri(T(k), B(k + 1), T(k + 1)));
  for (const sx of [-1, 1]) prof(u, K.tan, outline, t, sx * xp, 0.0008, 0.004, holes);
  // top cover, its rail (base and teeth), bottom plate, front cap with the barrel hole
  rb(u, K.tan, 0, H.yT + 0.003, (H.zF + 0.002) / 2, H.hw * 2, 0.006, 0.002 - H.zF, 0.0025);
  rb(u, K.tan, 0, EFC_RPKC.rail - 0.0055, (H.zF + 0.002) / 2, 0.0212, 0.0045, 0.002 - H.zF - 0.004, 0.0008);
  for (let z = -0.002; z > H.zF + 0.003; z -= 0.01) bx(u, K.tan, 0, EFC_RPKC.rail - 0.0018, z, 0.0212, 0.0036, 0.0052);
  rb(u, K.tan, 0, H.yB + 0.0025, (H.zF + H.zR - 0.008) / 2, H.hw * 2 - 0.006, 0.005, H.zR - 0.008 - H.zF, 0.002);
  const ring = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ring.push([Math.cos(a) * 0.0125, EFC_RPKC.bore + Math.sin(a) * 0.0125, 0]); }
  zSection(u, K.tan, [[-H.hw, H.yB + 0.004, 0.004], [H.hw, H.yB + 0.004, 0.004], [H.hw, H.yT + 0.006, 0.003], [-H.hw, H.yT + 0.006, 0.003]], H.zF - 0.004, H.zF, 0.0008, { holes: [ring] });
  // panel screws between the slots
  for (const sx of [-1, 1]) for (let z = -0.0315; z > H.zF + 0.02; z -= 0.082) cy(u, K.black, sx * (H.hw + 0.0004), 0.1155, z, 0.0022, 0.0012, 0, 0, Math.PI / 2);
}

/* Compact tube red dot on a raised mount with a rail clamp; turret caps in the accent colour. Sets the sight line and the dot */
function efcRpkcRedDot(c, u, K) {
  const { info, M } = c, D = EFC_RPKC.dot, yR = EFC_RPKC.rail, yc = yR + D.lift + D.r, zR = D.z + D.len / 2, zF = D.z - D.len / 2;
  // mount: a tan riser with a lightening window, clamp jaws round the rail, the clamp nut on the right
  prof(u, K.tanDark, [[zR - 0.004, yR, 0.002], [zR - 0.004, yc - D.r * 0.55, 0.003], [zF + 0.006, yc - D.r * 0.55, 0.003], [zF + 0.006, yR, 0.002]], 0.02, 0, 0.0012, 0.003,
    [[[zR - 0.012, yR + 0.005, 0.002], [zR - 0.012, yR + 0.013, 0.002], [zF + 0.014, yR + 0.013, 0.002], [zF + 0.014, yR + 0.005, 0.002]]]);
  rb(u, K.tanDark, 0, yR + 0.0015, D.z + 0.001, 0.028, 0.005, D.len - 0.012, 0.0012);
  for (const sx of [-1, 1]) rb(u, K.tanDark, sx * 0.0128, yR - 0.004, D.z + 0.001, 0.0034, 0.008, D.len - 0.016, 0.0008);
  cy(u, K.black, 0.0158, yR - 0.004, D.z + 0.001, 0.0042, 0.004, 0, 0, Math.PI / 2);
  // tube body, front hood a little wider, rear ring; the lens is set back inside the hood
  zRing(u, K.black, D.r, D.r - 0.0022, zF + 0.008, zR - 0.004, yc, { rr: 0.0008, seg: 28 });
  zRing(u, K.black, D.r + 0.0016, D.r - 0.0012, zF, zF + 0.009, yc, { rr: 0.0009, seg: 28 });
  zRing(u, K.black, D.r + 0.0008, D.r - 0.0016, zR - 0.0045, zR, yc, { rr: 0.0008, seg: 28 });
  // turrets: elevation on top, brightness on the right, each a black housing with an accent cap
  cy(u, K.black, 0, yc + D.r + 0.0025, D.z + 0.002, 0.0072, 0.007, 0);
  cy(u, K.knob, 0, yc + D.r + 0.0063, D.z + 0.002, 0.0064, 0.0024, 0);
  cy(u, K.black, D.r + 0.0028, yc, D.z + 0.002, 0.0075, 0.0072, 0, 0, Math.PI / 2);
  cy(u, K.knob, D.r + 0.0068, yc, D.z + 0.002, 0.0068, 0.0026, 0, 0, Math.PI / 2);
  const circle = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; circle.push([Math.cos(a) * (D.r - 0.002), Math.sin(a) * (D.r - 0.002), 0]); }
  const zL = zF + 0.006;
  optGlass(u, M.lens, circle, 0, yc, zL); optGlass(u, M.lensR, circle, 0, yc, zL - 0.0004, true);
  info.sightX = EFC_RPKC.x; info.sightY = yc; info.adsZ = EFC_RPKC.eye;
  info.efcIron = { own: true, y: yc };
  const zD = zL + 0.0005;
  info.dot = optMarks(c, u, [[new THREE.CircleGeometry(ironW(c, zD, 0.0055) / 2, 20), 0, 0]], yc, zD);
}

/* Side-folding skeleton stock: black hinge block on the receiver, tan plate with cut-outs, black cheek riser and rubber buttpad */
function efcRpkcStock(u, K) {
  rb(u, K.black, 0, 0.0975, 0.348, 0.036, 0.055, 0.046, 0.003); // hinge block
  cy(u, K.black, 0.0185, 0.0975, 0.366, 0.0055, 0.06, 0); // hinge barrel on the right (it folds right)
  cy(u, K.knob, -0.0185, 0.108, 0.346, 0.0045, 0.004, 0, 0, Math.PI / 2); // release button on the left
  const outline = [[0.366, 0.123, 0.003], [0.503, 0.125, 0.004], [0.512, 0.118, 0.003], [0.512, -0.036, 0.004], [0.504, -0.043, 0.004],
    [0.486, -0.043, 0.004], [0.471, -0.02, 0.006], [0.402, 0.058, 0.006], [0.366, 0.066, 0.003]];
  const holes = [[[0.389, 0.108, 0.004], [0.474, 0.108, 0.004], [0.474, 0.02, 0.004], [0.462, 0.016, 0.004], [0.414, 0.068, 0.004], [0.389, 0.074, 0.004]]];
  for (const y of [0.091, 0.064, 0.037, 0.01, -0.017]) holes.push([[0.488, y - 0.0075, 0.003], [0.499, y - 0.0075, 0.003], [0.499, y + 0.0075, 0.003], [0.488, y + 0.0075, 0.003]]);
  prof(u, K.tan, outline, 0.022, 0, 0.0016, 0.004, holes);
  rb(u, K.tan, 0, 0.0955, 0.38, 0.026, 0.05, 0.03, 0.003); // the plate's thick front where it meets the hinge
  prof(u, K.black, [[0.4, 0.122, 0.002], [0.5, 0.124, 0.002], [0.502, 0.134, 0.004], [0.41, 0.133, 0.006], [0.4, 0.127, 0.003]], 0.03, 0, 0.0025, 0.003); // cheek riser
  prof(u, K.rubber, [[0.511, 0.132, 0.003], [0.526, 0.13, 0.006], [0.531, 0.05, 0.02], [0.527, -0.042, 0.006], [0.511, -0.048, 0.003]], 0.036, 0, 0.004, 0.004); // buttpad
}

/* Pistol grip, tan, raked back, with a black base cap and grip lines on the back strap */
function efcRpkcGrip(u, K) {
  gripProf(u, K.tan, 0.248, 0.062, 0.284, -0.052, 0.042, 0.03, 0.004);
  rb(u, K.black, 0, -0.054, 0.2855, 0.026, 0.006, 0.04, 0.002, -0.3);
  for (let i = 0; i < 7; i++) { const t = 0.15 + i * 0.1; bx(u, K.tan, 0, 0.045 - t * 0.1, 0.27 + t * 0.026 + 0.012, 0.031, 0.0022, 0.006, -0.3); }
}

/* Slotted muzzle brake on the barrel, its front chamfered */
function efcRpkcBrake(u, K, M) {
  const [zR, zF] = EFC_RPKC.brake, y = EFC_RPKC.bore, r = 0.0118, mid = (zR + zF) / 2;
  cone(u, M.dark, 0, y, mid, r, r, zR - zF, 16);
  cone(u, M.dark, 0, y, zF - 0.0025, r * 0.82, r, 0.005, 16);
  for (const z of [-0.531, -0.543, -0.555]) {
    for (const sx of [-1, 1]) bx(u, K.rubber, sx * (r - 0.0008), y + 0.001, z, 0.0022, 0.0105, 0.0065);
    bx(u, K.rubber, 0, y + r - 0.0008, z, 0.007, 0.0022, 0.0055);
  }
}

/* Translucent 40-round magazine in the magazine's own frame (origin at the magazine catch, magAt): a curved body, a waffle frame over
   it (the pockets show the body 3 mm under), the rounds inside, a tan baseplate; extension stretches it like the original */
function efcRpkcMag(parent, extension, magAt) {
  const K = efcRpkcMaterials(), R = 0.3, top = [0.112 - magAt[2], 0.09 - magAt[1]], th1 = -0.86;
  const at = (th, off) => [top[0] - R + (R + off) * Math.cos(th), top[1] + (R + off) * Math.sin(th)];
  const hw = (t) => 0.036 + 0.006 * t; // half depth front to back, the magazine widens a little towards the bottom
  const N = 12, rear = [], front = [];
  for (let i = 0; i <= N; i++) { const t = i / N, th = th1 * t; rear.push([...at(th, hw(t)), 0.002]); front.push([...at(th, -hw(t)), 0.002]); }
  const outline = rear.concat(front.reverse());
  const g = new THREE.Group(); g.scale.y = extension; parent.add(g);
  prof(g, K.clear, outline, 0.022, 0, 0.002, 0.003);
  const holes = []; // waffle pockets: rows along the curve, two columns across
  for (let i = 0; i < 9; i++) {
    const a = th1 * (0.17 + i * 0.09), b = th1 * (0.17 + i * 0.09 + 0.07);
    for (const [o0, o1] of [[-0.8, -0.06], [0.06, 0.8]]) {
      const ta = 0.17 + i * 0.09, tb = ta + 0.07;
      holes.push([[...at(a, o0 * hw(ta)), 0.0015], [...at(a, o1 * hw(ta)), 0.0015], [...at(b, o1 * hw(tb)), 0.0015], [...at(b, o0 * hw(tb)), 0.0015]]);
    }
  }
  prof(g, K.clearRib, outline, 0.028, 0, 0.0012, 0.003, holes);
  // rounds: a staggered double stack following the curve, bullets forward
  for (let i = 0; i < 15; i++) {
    const th = th1 * (0.03 + i * 0.058), [z, y] = at(th, 0.004), sx = i % 2 ? 1 : -1, rx = -th;
    const r = new THREE.Group(); r.position.set(sx * 0.0048, y, z); r.rotation.x = rx; g.add(r);
    cy(r, K.brass, 0, 0, 0.004, 0.0055, 0.03);
    cone(r, K.tip, 0, 0, -0.0165, 0.0018, 0.0042, 0.011, 10);
  }
  // baseplate: tan, wider than the body, with a front lip
  const [bz, by] = at(th1, 0), bp = new THREE.Group(); bp.position.set(0, by, bz); bp.rotation.x = -th1; g.add(bp);
  rb(bp, K.tan, 0, -0.004, 0.001, 0.031, 0.011, hw(1) * 2 + 0.008, 0.003);
  rb(bp, K.tan, 0, 0.0005, -hw(1) - 0.0035, 0.031, 0.012, 0.006, 0.002);
  bx(bp, K.black, 0.0156, -0.004, 0.006, 0.0006, 0.004, 0.016); // a small dark inlay on the right face
}

function efcRpkcBuild(model, c) {
  const K = efcRpkcMaterials();
  efcPartisanBuild(model, c, 'ak47');
  const { g, info, M } = c, u = new THREE.Group();
  u.position.x = EFC_RPKC.x; g.add(u);
  efcRpkcHandguard(u, K);
  efcRpkcStock(u, K);
  efcRpkcGrip(u, K);
  efcRpkcBrake(u, K, M);
  efcRpkcRedDot(c, u, K);
  const magAt = model.mount.magazine;
  info.buildMag = (parent, extension) => efcRpkcMag(parent, extension, magAt);
  info.muzzle.position.set(EFC_RPKC.x, EFC_RPKC.bore, EFC_RPKC.brake[1] - 0.005);
  info.mount.muzzle = { y: EFC_RPKC.bore, z: EFC_RPKC.brake[1] - 0.005, r: 0.012 };
  info.mount.under = { y: EFC_RPKC.hg.yB, z: -0.2, len: 0.09 };
  info.mount.side = { x: EFC_RPKC.x - EFC_RPKC.hg.hw, y: 0.115, z: -0.2 };
  info.gripDef = { // hands: the right on the pistol grip, the left wrapped round the handguard
    R: [{ c: [EFC_RPKC.x, 0.004, 0.266], h: [0.014, 0.05, 0.02], r: 0.01, rx: -0.3 }],
    L: [{ c: [EFC_RPKC.x, 0.093, -0.17], h: [EFC_RPKC.hg.hw, 0.04, 0.07], r: 0.012 }],
  };
}

{
  const src = EFC_PARTISAN_MODELS.rpk, X = EFC_RPKC.x;
  const model = { ...src, name: EFC_RPKC.name, weight: 4.4, bounds: [[src.bounds[0][0], -0.155, EFC_RPKC.brake[1]], src.bounds[1]],
    mount: { ...src.mount, foregrip: [X, 0.093, -0.17], muzzle: [X, EFC_RPKC.bore, EFC_RPKC.brake[1]], optic: [X, EFC_RPKC.rail, EFC_RPKC.dot.z] } };
  // the furniture is ours; the receiver's white part (a placeholder colour) in the gun's black; no extra irons (the red dot is the sight)
  EFC_PARTISAN_SIGHTS[EFC_RPKC.name.toLowerCase()] = { own: { y: EFC_RPKC.rail + EFC_RPKC.dot.lift + EFC_RPKC.dot.r }, drop: ['stock', 'grip', 'handguard', 'muzzle', 'foregrip'], recolor: { 9: 0x1b1b1b } };
  const base = WEAPONS.rpk, id = EFC_RPKC.id;
  EFC_PARTISAN_WEAPON_MODELS.set(id, model);
  const def = {
    ...base, id, key: id, model: id, name: EFC_RPKC.name, unlock: undefined, mass: model.weight, lootW: 0,
    slots: ['under', 'side', 'mag'], desc: 'Fully upgraded RPK: skeleton folding stock, long rail handguard, red dot, clear 40-round magazine.',
  };
  def.base = def;
  WEAPONS[id] = def;
  WEAPON_ID_BY_NAME[def.name] = id;
  defineGun(id, base.fam || 'rifle', (context) => efcRpkcBuild(model, context));
}
