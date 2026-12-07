/* RPK Custom (owner, 7 Dec 2026: "build a fully upgraded RPK from the in-game model ... a visual reference for gun modding"). The
   Partisan RPK's receiver, barrel, sights and trigger, with every furniture part replaced by native code-built geometry. Shape pass 2
   (owner: "blocky and too basic, match the shapes of this reference much more"), traced from the owner's concept side view (kept in
   project files, not here): every outline below is a list of [z, y] points read off that image and scaled onto the RPK receiver.
   - side-folding stock: a black hinge block with two knobs, a tan arm with two recessed angular pockets, a holed butt frame with a
     length knob, a black cheek riser that rises to a lip at the front, an angled rubber buttpad;
   - raked tan pistol grip with a finger swell, a flared base with a front lip, textured side panels;
   - long tan handguard with a rounded nose and rounded top and bottom edges, a row of small almond cuts along the top, M-LOK slots
     with screws between them, a lattice of filleted triangles below; a tan rail riser on its rear half with a slot window, and the
     black gas tube cover showing above its front half;
   - compact tan tube red dot on a tall bracket: big side turret and small top turret with slotted caps, a rear brightness knob;
   - tan waffle 40-round magazine, its pockets a darker smoky tan with the rounds faintly showing, a tan baseplate; slotted muzzle brake.
   Look target for weapon modding (W1-W12, BD-19) and the FPS weapon rework (BD-24). The plain RPK is not changed by this file.
   Range only (lootW 0): it lies on the shooting range table with every other gun. */
const EFC_RPKC = {
  id: 'rpkc', name: 'RPK Custom', x: -0.0098, // the model's centre line
  bore: 0.095, // barrel axis height at the muzzle
  hg: { zR: 0.034, zF: -0.3, yB: 0.0591, yT: 0.123, hw: 0.0311 }, // handguard: rear, front, bottom, top, half width (owner 7 Dec: bulked up, 1.35x wide, 1.3x tall)
  riser: { zR: -0.012, zF: -0.124, yT: 0.1405 }, // tan rail riser on the handguard's rear half
  rail: 0.143, // top of the riser's rail
  gas: { zR: -0.124, zF: -0.236, y: 0.1285, r: 0.0115 }, // black gas tube cover above the handguard's front half
  dot: { z: -0.0555, lift: 0.0138, r: 0.0157, len: 0.072 }, // red dot: tube centre z, bracket height, tube radius and length
  eye: 0.205, // eye position (adsZ) in aim
  bolt: 0x56595c, // bolt carrier and the receiver's grey parts, a lighter grey (owner 7 Dec)
  brake: [-0.516, -0.568], // muzzle brake rear and front
  grip: [0.279, 0.004], // pistol grip centre (z, y): the right hand's anchor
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
    tanDark: mk(0x66543a, 0.68, 0.04, 'paint'), // rail riser and optic bracket, a shade darker
    tanOptic: mk(0x6d5d45, 0.55, 0.2, 'paint'), // the optic's cerakoted body
    black: mk(0x1d1e20, 0.55, 0.35, 'steel'),
    rubber: mk(0x151516, 0.9, 0.02, 'poly'),
    knob: mk(0x5d5a44, 0.5, 0.3, 'paint'), // accent: olive-bronze turret caps and knobs
    brass: mk(0xb58f3e, 0.32, 0.95, 'smooth'),
    tip: mk(0x8a4b2a, 0.42, 0.75, 'smooth'), // copper bullet tips
    clear: new THREE.MeshStandardMaterial({ color: 0x8a7552, roughness: 0.4, metalness: 0.0, transparent: true, opacity: 0.82, depthWrite: false }), // tan smoke polymer (owner 7 Dec: more opaque, tan like the grip)
    clearRib: mk(0x76623f, 0.6, 0.04, 'paint'), // the waffle ribs and baseplate: the grip's tan, solid
  });
  return EFC_RPKC_MATS;
}
/* Closed outline of n points on an ellipse (holes and lenses), each corner rounded rc */
function efcRpkcEllipse(zc, yc, rz, ry, n = 14, rc = 0) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push([zc + Math.cos(a) * rz, yc + Math.sin(a) * ry, rc]); }
  return out;
}
/* A triangle shrunk about its incentre so the struts between neighbours are s wide, corners filleted rc */
function efcRpkcTri(a, b, c, s, rc) {
  const la = hyp(b[0] - c[0], b[1] - c[1]), lb = hyp(a[0] - c[0], a[1] - c[1]), lc = hyp(a[0] - b[0], a[1] - b[1]), P = la + lb + lc;
  const I = [(la * a[0] + lb * b[0] + lc * c[0]) / P, (la * a[1] + lb * b[1] + lc * c[1]) / P];
  const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, r = (2 * area) / P, f = (r - s / 2) / r;
  return [a, b, c].map(([z, y]) => [I[0] + (z - I[0]) * f, I[1] + (y - I[1]) * f, rc]);
}

/* Handguard: side panels with the three rows of cuts, a rounded top and bottom between them, a rounded nose cap round the barrel */
function efcRpkcHandguard(u, K) {
  const H = EFC_RPKC.hg, t = 0.0045, xp = H.hw - t / 2, zF = H.zF, zR = H.zR;
  const outline = [[zR, H.yB + 0.012, 0.004], [zR, 0.1, 0.003], [zR - 0.012, H.yT, 0.004], [zF + 0.022, H.yT, 0.004],
    [zF, H.yT - 0.014, 0.014], [zF + 0.004, H.yB + 0.01, 0.01], [zF + 0.026, H.yB, 0.008], [zR - 0.03, H.yB, 0.006], [zR - 0.012, H.yB + 0.004, 0.004]];
  const holes = [];
  for (let z = zR - 0.03; z > zF + 0.045; z -= 0.031) holes.push(efcRpkcEllipse(z - 0.01, 0.1043, 0.0105, 0.0022, 8, 0.001)); // almond cuts
  const slotY = 0.0905, slotH = 0.0085, slots = [];
  for (let z = zR - 0.036; z - 0.046 > zF + 0.03; z -= 0.064) slots.push(z);
  for (const z of slots) holes.push([[z, slotY - slotH / 2, 0.0052], [z - 0.046, slotY - slotH / 2, 0.0052], [z - 0.046, slotY + slotH / 2, 0.0052], [z, slotY + slotH / 2, 0.0052]]);
  const y0 = 0.0625, y1 = 0.0805, L = 0.03, s = 0.0042, z0 = zR - 0.03; // lattice band: bottom, top, triangle base, strut
  const B = (k) => [z0 - k * L, y0], T = (k) => [z0 - (k + 0.5) * L, y1];
  for (let k = 0; z0 - (k + 1.5) * L > zF + 0.028; k++) holes.push(efcRpkcTri(B(k), T(k), B(k + 1), s, 0.0022), efcRpkcTri(T(k), B(k + 1), T(k + 1), s, 0.0022));
  for (const sx of [-1, 1]) prof(u, K.tan, outline, t, sx * xp, 0.0012, 0.004, holes);
  // screws between the slots, both sides
  for (const sx of [-1, 1]) for (let i = 0; i < slots.length - 1; i++) {
    const z = slots[i] - 0.055;
    cy(u, K.black, sx * (H.hw + 0.0002), slotY, z, 0.0033, 0.0012, 0, 0, Math.PI / 2);
    cy(u, K.tanDark, sx * (H.hw + 0.0008), slotY, z, 0.0021, 0.0008, 0, 0, Math.PI / 2);
  }
  // rounded top and bottom between the panels (their outer corners carry the curve), nose cap round the barrel
  const w = H.hw - 0.0008;
  zSection(u, K.tan, [[-w, 0.1, 0], [w, 0.1, 0], [w, H.yT - 0.004, 0.006], [w - 0.008, H.yT, 0.004], [-w + 0.008, H.yT, 0.004], [-w, H.yT - 0.004, 0.006]], zF + 0.02, zR - 0.012, 0.001, { seg: 4 });
  zSection(u, K.tan, [[-w, 0.066, 0], [-w, H.yB + 0.006, 0.008], [-w + 0.01, H.yB, 0.006], [w - 0.01, H.yB, 0.006], [w, H.yB + 0.006, 0.008], [w, 0.066, 0]], zF + 0.03, zR - 0.03, 0.001, { seg: 4 });
  const hole = efcRpkcEllipse(0, EFC_RPKC.bore, 0.0102, 0.0102, 20).map(([x, y]) => [x, y, 0]);
  zSection(u, K.tan, [[-w, H.yB + 0.004, 0.008], [w, H.yB + 0.004, 0.008], [w, H.yT - 0.004, 0.008], [-w, H.yT - 0.004, 0.008]], zF + 0.004, zF + 0.012, 0.0015, { holes: [hole], seg: 4, bev: 2 });
}

/* Tan rail riser on the handguard's rear half: slot window, two screws, a short Picatinny run on top; the black gas tube cover in front */
function efcRpkcRiser(u, K, M, glb) {
  const R = EFC_RPKC.riser, yB = EFC_RPKC.hg.yT - 0.002;
  if (glb) return efcRpkcGasCover(u, M);
  prof(u, K.tanDark, [[R.zR, yB, 0.002], [R.zR, R.yT - 0.004, 0.003], [R.zR - 0.006, R.yT, 0.003], [R.zF + 0.01, R.yT, 0.003], [R.zF, R.yT - 0.01, 0.004], [R.zF, yB, 0.002]],
    0.03, 0, 0.0015, 0.003, [[[R.zR - 0.022, 0.117, 0.003], [R.zF + 0.024, 0.117, 0.003], [R.zF + 0.024, 0.1235, 0.003], [R.zR - 0.022, 0.1235, 0.003]]]);
  for (const z of [R.zR - 0.012, R.zF + 0.013]) for (const sx of [-1, 1]) cy(u, K.black, sx * 0.0152, 0.1203, z, 0.0026, 0.0012, 0, 0, Math.PI / 2);
  for (let z = R.zR - 0.008; z > R.zF + 0.006; z -= 0.01) bx(u, K.tanDark, 0, R.yT + 0.0012, z, 0.0212, 0.0026, 0.005);
  efcRpkcGasCover(u, M);
}
/* Gas tube cover: a black tube with a chamfered front, resting on the handguard */
function efcRpkcGasCover(u, M) {
  const G = EFC_RPKC.gas;
  cone(u, M.dark, 0, G.y, (G.zR + G.zF + 0.012) / 2, G.r, G.r, G.zR - G.zF - 0.012, 20);
  cone(u, M.dark, 0, G.y - 0.002, G.zF + 0.006, G.r * 0.62, G.r, 0.012, 20);
  bx(u, M.dark, 0, G.y - 0.0035, (G.zR + G.zF) / 2, 0.003, 0.002, G.zR - G.zF - 0.02); // a line along its top-side seam
}

/* Compact tan tube red dot on a tall bracket. Sets the sight line and the dot */
function efcRpkcRedDot(c, u, K, glb) {
  const { info, M } = c, D = EFC_RPKC.dot, yR = EFC_RPKC.rail, yc = yR + D.lift + D.r, zR = D.z + D.len / 2, zF = D.z - D.len / 2, r = D.r;
  if (!glb) efcRpkcRedDotBody(u, K, yc);
  // lens and dot (the body is the model file's, or the code-built one)
  const circle = efcRpkcEllipse(0, 0, r - 0.0024, r - 0.0024, 24).map(([x, y]) => [x, y, 0]);
  const zL = zF + 0.0065;
  optGlass(u, M.lens, circle, 0, yc, zL); optGlass(u, M.lensR, circle, 0, yc, zL - 0.0004, true);
  info.sightX = EFC_RPKC.x; info.sightY = yc; info.adsZ = EFC_RPKC.eye;
  info.efcIron = { own: true, y: yc };
  const zD = zL + 0.0005;
  info.dot = optMarks(c, u, [[new THREE.CircleGeometry(ironW(c, zD, 0.0055) / 2, 20), 0, 0]], yc, zD);
}
/* The code-built red dot body (until the model file has loaded) */
function efcRpkcRedDotBody(u, K, yc) {
  const D = EFC_RPKC.dot, yR = EFC_RPKC.rail, zR = D.z + D.len / 2, zF = D.z - D.len / 2, r = D.r;
  // bracket: a wide clamp base on the rail rising in two shoulders that cradle the tube, a window between them; the clamp nut on the right
  prof(u, K.tanDark, [[D.z + 0.032, yR, 0.002], [D.z + 0.032, yR + 0.006, 0.003], [D.z + 0.024, yc - r * 0.55, 0.004], [D.z - 0.024, yc - r * 0.55, 0.004],
    [D.z - 0.032, yR + 0.006, 0.003], [D.z - 0.032, yR, 0.002]], 0.03, 0, 0.0015, 0.003,
  [[[D.z + 0.012, yR + 0.004, 0.0025], [D.z - 0.012, yR + 0.004, 0.0025], [D.z - 0.012, yR + 0.0095, 0.0025], [D.z + 0.012, yR + 0.0095, 0.0025]]]);
  for (const sx of [-1, 1]) rb(u, K.tanDark, sx * 0.0128, yR - 0.004, D.z, 0.0034, 0.008, 0.05, 0.0008);
  cy(u, K.black, 0.0158, yR - 0.004, D.z, 0.0042, 0.004, 0, 0, Math.PI / 2);
  // body: the main tube, a lower housing that sits in the bracket, a wider rear ring and a front hood
  zRing(u, K.tanOptic, r, r - 0.0024, zF + 0.009, zR - 0.006, yc, { rr: 0.001, seg: 32 });
  zRing(u, K.tanOptic, r + 0.0022, r - 0.0015, zR - 0.0065, zR, yc, { rr: 0.0012, seg: 32 });
  zRing(u, K.tanOptic, r + 0.0018, r - 0.0012, zF, zF + 0.0095, yc, { rr: 0.0012, seg: 32 });
  zRing(u, K.black, r - 0.0012, r - 0.0026, zR - 0.0008, zR + 0.0006, yc, { seg: 32 }); // dark rim of the rear lens
  rb(u, K.tanOptic, 0, yc - r - 0.001, D.z, r * 1.5, 0.006, D.len * 0.7, 0.0025);
  // turrets: the big side turret (right), the small top turret, each a housing and a slotted accent cap; a brightness knob at the rear
  const side = (x, y, rad, h, axis) => {
    const rot = axis === 'x' ? [0, 0, Math.PI / 2] : [0, 0, 0];
    cy(u, K.tanOptic, x, y, D.z + 0.002, rad, h, ...rot);
    const o = h / 2 + 0.0014, cx = axis === 'x' ? x + o : x, cyy = axis === 'x' ? y : y + o;
    cy(u, K.knob, cx, cyy, D.z + 0.002, rad * 0.86, 0.003, ...rot);
    if (axis === 'x') bx(u, K.black, cx + 0.0016, cyy, D.z + 0.002, 0.0006, rad * 1.4, 0.0016, Math.PI / 5);
    else bx(u, K.black, cx, cyy + 0.0016, D.z + 0.002, rad * 1.4, 0.0006, 0.0016, 0, Math.PI / 5);
  };
  side(r + 0.004, yc, 0.0128, 0.008, 'x');
  side(0, yc + r + 0.0035, 0.0085, 0.007, 'y');
  cy(u, K.knob, r + 0.002, yc - r * 0.35, zR - 0.009, 0.0048, 0.006, 0, 0, Math.PI / 2);
}

/* Side-folding stock (outlines read off the owner's concept side view) */
function efcRpkcStock(u, K) {
  // hinge block on the receiver's rear, two knobs on its right face, the arm's thick front in tan beside it
  prof(u, K.black, [[0.318, 0.056, 0.002], [0.318, 0.098, 0.002], [0.358, 0.098, 0.003], [0.358, 0.056, 0.003]], 0.034, 0, 0.0025, 0.003);
  for (const y of [0.0885, 0.0715]) {
    cy(u, K.black, 0.0172, y, 0.338, 0.0062, 0.003, 0, 0, Math.PI / 2);
    cy(u, K.knob, 0.0192, y, 0.338, 0.0046, 0.0025, 0, 0, Math.PI / 2);
  }
  // arm: an outer frame with two angular pockets over a thinner core, so the pockets read as recessed
  const arm = [[0.356, 0.096, 0.002], [0.512, 0.096, 0.002], [0.512, 0.044, 0.004], [0.478, 0.048, 0.008], [0.44, 0.058, 0.01], [0.356, 0.056, 0.002]];
  const pockets = [
    [[0.452, 0.075, 0.002], [0.461, 0.0845, 0.002], [0.5, 0.0845, 0.002], [0.505, 0.079, 0.002], [0.505, 0.064, 0.002], [0.474, 0.0655, 0.002]],
    [[0.369, 0.0745, 0.002], [0.379, 0.0845, 0.002], [0.44, 0.0845, 0.002], [0.447, 0.077, 0.002], [0.436, 0.065, 0.002], [0.38, 0.065, 0.002]],
  ];
  prof(u, K.tanDark, arm, 0.0155, 0, 0.001, 0.004); // pocket floors, a shade darker
  prof(u, K.tan, arm, 0.0235, 0, 0.0012, 0.004, pockets);
  for (const z of [0.418, 0.483]) cy(u, K.black, 0.0118, 0.0708, z, 0.0024, 0.0012, 0, 0, Math.PI / 2); // pocket screws
  rb(u, K.black, 0, 0.049, 0.46, 0.012, 0.008, 0.032, 0.002); // sling lug under the arm
  // butt frame: holes down its length, the length-of-pull knob where the arm meets it
  const holes = [0.089, 0.046, 0.0285, 0.0135, -0.0005].map((y) => efcRpkcEllipse(0.5215, y, 0.0034, 0.0034, 10));
  prof(u, K.tan, [[0.507, 0.104, 0.004], [0.533, 0.104, 0.003], [0.533, -0.0115, 0.003], [0.513, -0.0115, 0.005], [0.509, 0.0, 0.004], [0.507, 0.044, 0.002]],
    0.026, 0, 0.0016, 0.004, holes);
  cy(u, K.black, 0, 0.065, 0.5, 0.0085, 0.031, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) cy(u, K.knob, sx * 0.0162, 0.065, 0.5, 0.0062, 0.0022, 0, 0, Math.PI / 2);
  // buttpad: angled rubber with a hooked top; cheek riser: black, rising from the rear to a lip at the front
  prof(u, K.rubber, [[0.532, 0.11, 0.003], [0.541, 0.108, 0.003], [0.545, 0.096, 0.004], [0.546, 0.03, 0.02], [0.543, -0.016, 0.004], [0.532, -0.017, 0.003]],
    0.03, 0, 0.004, 0.004);
  prof(u, K.black, [[0.352, 0.0985, 0.003], [0.356, 0.112, 0.004], [0.364, 0.1185, 0.005], [0.38, 0.117, 0.006], [0.505, 0.106, 0.006], [0.511, 0.1, 0.003],
    [0.511, 0.095, 0.002], [0.37, 0.095, 0.002]], 0.028, 0, 0.003, 0.004);
}

/* Raked pistol grip: finger swell on the front strap, beavertail at the top rear, flared base with a front lip, side panels, a black plug */
function efcRpkcGrip(u, K) {
  const out = [[0.286, 0.058, 0.002], [0.294, 0.047, 0.006], [0.298, 0.03, 0.008], [0.305, 0.0, 0.01], [0.313, -0.03, 0.006],
    [0.317, -0.04, 0.003], [0.312, -0.047, 0.003], [0.266, -0.047, 0.003], [0.259, -0.043, 0.002], [0.262, -0.036, 0.003],
    [0.257, -0.024, 0.006], [0.249, -0.006, 0.006], [0.2425, 0.01, 0.004], [0.248, 0.026, 0.004], [0.24, 0.044, 0.003], [0.236, 0.058, 0.002]];
  prof(u, K.tan, out, 0.03, 0, 0.0055, 0.006);
  // textured side panels, a shade darker, set into both faces
  prof(u, K.tanDark, [[0.291, 0.036, 0.004], [0.297, 0.004, 0.006], [0.304, -0.028, 0.004], [0.269, -0.028, 0.004], [0.26, -0.008, 0.004], [0.264, 0.022, 0.004], [0.262, 0.036, 0.004]],
    0.0306, 0, 0.0004, 0.004);
  prof(u, K.black, [[0.31, -0.042, 0.002], [0.268, -0.042, 0.002], [0.267, -0.0495, 0.002], [0.311, -0.0495, 0.002]], 0.022, 0, 0.0015, 0.002); // plug
}

/* Slotted muzzle brake: two big angled ports per side and a chamfered front */
function efcRpkcBrake(u, K, M) {
  const [zR, zF] = EFC_RPKC.brake, y = EFC_RPKC.bore, r = 0.0122, mid = (zR + zF) / 2;
  cone(u, M.dark, 0, y, mid + 0.002, r, r, zR - zF - 0.004, 20);
  cone(u, M.dark, 0, y, zF + 0.002, r * 0.78, r, 0.004, 20);
  cone(u, M.dark, 0, y, zR + 0.002, r, r * 0.95, 0.004, 20);
  for (const z of [-0.535, -0.551]) {
    for (const sx of [-1, 1]) rb(u, K.rubber, sx * (r - 0.0012), y, z, 0.0034, 0.0158, 0.0085, 0.0018, 0.35);
    bx(u, K.rubber, 0, y + r - 0.001, z, 0.008, 0.0024, 0.006);
  }
}

/* Translucent 40-round magazine in the magazine's own frame (origin at the magazine catch, magAt): a curved body, a waffle frame over
   it (its pockets show the body under), the full double stack of rounds, a clear baseplate; extension stretches it like the original */
function efcRpkcMag(parent, extension, magAt) {
  const K = efcRpkcMaterials(), R = 0.3, top = [0.112 - magAt[2], 0.09 - magAt[1]], th1 = -0.86;
  const at = (th, off) => [top[0] - R + (R + off) * Math.cos(th), top[1] + (R + off) * Math.sin(th)];
  const hw = (t) => 0.036 + 0.006 * t; // half depth front to back, the magazine widens a little towards the bottom
  const N = 16, rear = [], front = [];
  for (let i = 0; i <= N; i++) { const t = i / N, th = th1 * t; rear.push([...at(th, hw(t)), 0.003]); front.push([...at(th, -hw(t)), 0.003]); }
  const outline = rear.concat(front.reverse());
  const g = new THREE.Group(); g.scale.y = extension; parent.add(g);
  prof(g, K.clear, outline, 0.022, 0, 0.003, 0.004);
  const holes = []; // waffle pockets: rows along the curve, two columns across
  for (let i = 0; i < 9; i++) {
    const ta = 0.15 + i * 0.092, tb = ta + 0.074, a = th1 * ta, b = th1 * tb;
    for (const [o0, o1] of [[-0.82, -0.06], [0.06, 0.82]]) {
      holes.push([[...at(a, o0 * hw(ta)), 0.0025], [...at(a, o1 * hw(ta)), 0.0025], [...at(b, o1 * hw(tb)), 0.0025], [...at(b, o0 * hw(tb)), 0.0025]]);
    }
  }
  prof(g, K.clearRib, outline, 0.028, 0, 0.0016, 0.004, holes);
  // rounds: a staggered double stack along the whole curve, bullets forward
  for (let i = 0; i < 26; i++) {
    const th = th1 * (0.02 + i * 0.034), [z, y] = at(th, 0.004), sx = i % 2 ? 1 : -1;
    const rd = new THREE.Group(); rd.position.set(sx * 0.0048, y, z); rd.rotation.x = -th; g.add(rd);
    cy(rd, K.brass, 0, 0, 0.004, 0.0055, 0.03);
    cone(rd, K.tip, 0, 0, -0.0165, 0.0016, 0.0042, 0.011, 10);
  }
  // floorplate (owner 7 Dec: "a magpul style thicker element and a different edge"): a thick solid shell round the bottom of the
  // body, its top edge a shoulder that climbs towards the rear with a small step, a squared front lip, a recessed panel with a
  // dimple on each face
  const [bz, by] = at(th1, 0), bp = new THREE.Group(); bp.position.set(0, by, bz); bp.rotation.x = -th1; g.add(bp);
  const D = hw(1), zr = D + 0.0035, zf = -D - 0.0045;
  prof(bp, K.clearRib, [[zf, -0.009, 0.003], [zr, -0.009, 0.004], [zr, 0.03, 0.002], [zr - 0.003, 0.0315, 0.001], [zr - 0.003, 0.037, 0.002],
    [zf + 0.006, 0.0215, 0.003], [zf, 0.0195, 0.002]], 0.0318, 0, 0.0018, 0.0035);
  for (const sx of [-1, 1]) {
    rb(bp, K.tanDark, sx * 0.0156, 0.004, 0.004, 0.0012, 0.017, 0.036, 0.0015); // recessed panel
    cy(bp, K.tan, sx * 0.0161, -0.001, -0.009, 0.0014, 0.0008, 0, 0, Math.PI / 2); // dimple
  }
}

function efcRpkcBuild(model, c) {
  const K = efcRpkcMaterials();
  efcPartisanBuild(model, c, 'ak47');
  const { g, info, M } = c, u = new THREE.Group();
  u.position.x = EFC_RPKC.x; g.add(u);
  const glb = EFC_RPKC_GLB.parts;
  if (glb) for (const p of glb) u.add(new THREE.Mesh(p.geo, K[p.role] || K.tan)); // the Blender model: handguard, riser, stock, grip, optic
  else { efcRpkcHandguard(u, K); efcRpkcStock(u, K); efcRpkcGrip(u, K); }
  efcRpkcRiser(u, K, M, !!glb);
  efcRpkcBrake(u, K, M);
  // bolt carrier in a lighter grey (owner 7 Dec): a thin plate on the receiver's right wall, the carrier's outline with its raked rear
  // end (the receiver mesh has the carrier flush in its wall, so recolouring by box bled into the body)
  prof(u, efcPartisanMaterial(EFC_RPKC.bolt), [[0.046, 0.1057, 0.001], [0.138, 0.1057, 0.002], [0.116, 0.1223, 0.002], [0.046, 0.1223, 0.001]], 0.0008, 0.0191, 0.0002, 0.001);
  efcRpkcRedDot(c, u, K, !!glb);
  const magAt = model.mount.magazine;
  info.buildMag = (parent, extension) => efcRpkcMag(parent, extension, magAt);
  info.muzzle.position.set(EFC_RPKC.x, EFC_RPKC.bore, EFC_RPKC.brake[1] - 0.005);
  info.mount.muzzle = { y: EFC_RPKC.bore, z: EFC_RPKC.brake[1] - 0.005, r: 0.012 };
  info.mount.under = { y: EFC_RPKC.hg.yB, z: -0.2, len: 0.09 };
  info.mount.side = { x: EFC_RPKC.x - EFC_RPKC.hg.hw, y: 0.0905, z: -0.2 };
  info.gripDef = { // hands: the right on the pistol grip, the left wrapped round the handguard
    R: [{ c: [EFC_RPKC.x, EFC_RPKC.grip[1], EFC_RPKC.grip[0]], h: [0.02, 0.05, 0.021], r: 0.01, rx: -0.3 }],
    L: [{ c: [EFC_RPKC.x, 0.091, -0.18], h: [EFC_RPKC.hg.hw, 0.033, 0.07], r: 0.012 }],
  };
}

/* The furniture modelled in Blender (tools/blender/rpkc_build.py, from the concept's traced outlines and the Magnific ortho sheet):
   assets/guns/rpkc.glb, one mesh per material role, already in the model frame about x = 0. Until it has loaded (or if it cannot),
   the code-built parts above stand in. */
const EFC_RPKC_GLB = { state: 'none', parts: null };
function efcRpkcGlbLoad() {
  const url = efcGlbGunUrls()[EFC_RPKC.id];
  if (EFC_RPKC_GLB.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  EFC_RPKC_GLB.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    const parts = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); geo.computeBoundingSphere();
      parts.push({ role: (o.material && o.material.name) || 'tan', geo });
    });
    EFC_RPKC_GLB.parts = parts; EFC_RPKC_GLB.state = 'ready';
    efcGlbGunReady(EFC_RPKC.id);
  }, undefined, (e) => { EFC_RPKC_GLB.state = 'failed'; console.warn('[efc] rpkc: ' + (e && e.message)); });
}

{
  const src = EFC_PARTISAN_MODELS.rpk, X = EFC_RPKC.x;
  const model = { ...src, name: EFC_RPKC.name, weight: 4.4, grip: [X, EFC_RPKC.grip[1], EFC_RPKC.grip[0]],
    bounds: [[src.bounds[0][0], -0.155, EFC_RPKC.brake[1]], [src.bounds[1][0], src.bounds[1][1], 0.546]],
    mount: { ...src.mount, foregrip: [X, 0.091, -0.18], muzzle: [X, EFC_RPKC.bore, EFC_RPKC.brake[1]], optic: [X, EFC_RPKC.rail, EFC_RPKC.dot.z] } };
  // the furniture is ours; the receiver's white part (a placeholder colour) in the gun's black; no extra irons (the red dot is the sight)
  EFC_PARTISAN_SIGHTS[EFC_RPKC.name.toLowerCase()] = { own: { y: EFC_RPKC.rail + EFC_RPKC.dot.lift + EFC_RPKC.dot.r }, drop: ['stock', 'grip', 'handguard', 'muzzle', 'foregrip'], recolor: { 9: 0x1b1b1b, 13: EFC_RPKC.bolt } };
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
  efcRpkcGlbLoad();
}
