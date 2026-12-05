/* Our own StG 44, built from the engine's own primitives (owner, 5 Dec 2026: retire the Tripo-generated mesh and make one
   that works natively in the Claudov engine). Same anchors as the old raid model (grips, magazine, muzzle, mounts), so the
   hands, reloads, attachments and recoil tables carry over: stamped steel receiver with the gas cylinder above the barrel,
   tangent rear sight, hooded front post, curved 30-round magazine (the 25-round default is the same body, shorter),
   bakelite pistol grip and a fixed wooden stock. Attachment swaps that need source sockets still go through the Partisan
   body (efcPartisanBuild), as before. The Tripo GLB path (49-efc-stg44.js) stays only as a developer fallback behind
   Settings.efcStgTripo and is no longer used by default. */
const EFC_STG_TRIPO = GUN_MODELS.stg44;

defineGun('stg44', 'rifle', (c) => {
  const { g, M, info, A } = c;
  if (Settings.efcStgTripo === true && EFC_STG_TRIPO && document.querySelector('meta[name="efc-stg44"]')) { EFC_STG_TRIPO.build(c); return; }
  if (Object.values(A).some((key) => ATT[key]?.extPart)) { efcPartisanBuild(EFC_PARTISAN_MODELS[EFC_PARTISAN_NEURO], c); return; }
  const y = 0.113, rz = -0.15; // sight line and rear notch
  info.sightY = y; info.adsZ = 0.22; // the eye sits behind the receiver, over the stock comb
  // lower receiver and trigger housing (stamped, flat sides), upper receiver box with its dust cover rib
  prof(g, M.metal, [[-0.2, 0.06, 0.003], [0.1, 0.06, 0.003], [0.1, 0.012, 0.004], [0.04, 0.0, 0.004], [-0.05, 0.0, 0.004], [-0.06, 0.02, 0.003], [-0.2, 0.024, 0.003]], 0.036, 0, 0.0025, 0.003);
  rb(g, M.metal, 0, 0.074, -0.045, 0.034, 0.032, 0.31, 0.005);
  rb(g, M.dark, 0, 0.0905, -0.03, 0.012, 0.003, 0.24, 0.0012);
  rb(g, M.dark, 0.0175, 0.07, -0.03, 0.0012, 0.012, 0.09, 0.0005); // ejection port
  cy(g, M.metal, -0.026, 0.078, -0.14, 0.0045, 0.022, 0, 0, Math.PI / 2); // charging handle, left
  part(g, new THREE.SphereGeometry(1, 8, 6), M.metal, -0.038, 0.078, -0.14, 0.006, 0.006, 0.006);
  // tangent rear sight on its block at the front of the receiver: slider, leaf and notch on the sight line
  rb(g, M.metal, 0, 0.096, -0.175, 0.03, 0.018, 0.07, 0.003);
  rb(g, M.dark, 0, 0.1065, -0.165, 0.02, 0.004, 0.05, 0.001);
  const nw = ironW(c, rz, 0.05), sw = 0.011 - nw / 2;
  rb(g, M.dark, 0, 0.105, rz, 0.022, 0.008, 0.008, 0.0015);
  for (const sx of [-1, 1]) bx(g, M.dark, sx * (nw / 2 + sw / 2), (0.108 + y) / 2, rz, sw, y - 0.108, 0.006);
  // gas cylinder above the barrel, its front block, the barrel and the threaded muzzle nut
  cy(g, M.metal, 0, 0.074, -0.34, 0.0125, 0.29);
  rb(g, M.metal, 0, 0.062, -0.49, 0.026, 0.05, 0.03, 0.004);
  cy(g, M.metal, 0, 0.047, -0.41, 0.0088, 0.38);
  if (!A.muzzle) cy(g, M.dark, 0, 0.047, -0.598, 0.0105, 0.016);
  // lower handguard sleeve around the barrel ahead of the receiver (where the support hand sits)
  rb(g, M.dark, 0, 0.051, -0.28, 0.03, 0.036, 0.15, 0.006);
  for (let i = 0; i < 5; i++) rb(g, M.metal, 0, 0.051, -0.225 - i * 0.026, 0.0315, 0.002, 0.004, 0.001);
  // hooded front sight post on the muzzle block, framed by its hood when aiming
  const fz = -0.565;
  rb(g, M.metal, 0, 0.07, fz, 0.016, 0.04, 0.026, 0.003);
  bx(g, M.sight, 0, (0.088 + y) / 2, fz, ironW(c, fz, IRON.post), y - 0.088, 0.004);
  cone(g, M.dark, 0, 0.107, fz, 0.0165, 0.0165, 0.018, 18, true);
  // magazine well ahead of the grip, trigger guard, trigger and safety
  rb(g, M.metal, 0, 0.012, -0.105, 0.036, 0.03, 0.062, 0.003);
  guard(g, M.metal, -0.03, 0.06, 0.004, -0.04, 0.005, 0.004, 0.009);
  rb(g, M.dark, 0, -0.016, 0.01, 0.006, 0.034, 0.006, 0.002, 0.2);
  rb(g, M.metal, -0.019, 0.04, 0.03, 0.003, 0.01, 0.012, 0.001);
  // bakelite pistol grip, raked back
  prof(g, M.dark, [[0.04, 0.004, 0.004], [0.085, 0.004, 0.004], [0.11, -0.1, 0.008], [0.072, -0.106, 0.008], [0.048, -0.02, 0.004]], 0.03, 0, 0.004, 0.005);
  // fixed wooden stock with its steel butt plate and sling loop
  prof(g, M.wood, [[0.1, 0.064, 0.004], [0.37, 0.056, 0.006], [0.37, -0.088, 0.006], [0.2, -0.038, 0.012], [0.1, 0.012, 0.004]], 0.038, 0, 0.004, 0.006);
  rb(g, M.metal, 0, -0.016, 0.372, 0.04, 0.15, 0.006, 0.003);
  part(g, G_TOR, M.metal, 0, -0.06, 0.3, 0.0065, 0.0065, 0.0065, 0, Math.PI / 2, 0);
  // curved magazine: three straight steel sections bending forward, longer for the 30-round mag
  info.magHome.set(0, 0.05, -0.105);
  info.buildMag = (parent) => {
    const long = A.mag === 'stg40', k = long ? 1.25 : 1;
    // segments overlap so the body reads as one curved piece; each one tilts a little further forward
    const segs = [[0, 0.04], [1, 0.14], [2, 0.26], [3, 0.36]].slice(0, long ? 4 : 3);
    let yy = -0.03, zz = 0;
    for (const [i, rx] of segs) {
      const h = 0.072 * (long ? 1.05 : 1);
      rb(parent, M.dark, 0, yy - h / 2 * Math.cos(rx), zz - h / 2 * Math.sin(rx), 0.026, h + 0.012, 0.05 - i * 0.002, 0.003, rx);
      yy -= h * Math.cos(rx); zz -= h * Math.sin(rx);
    }
    rb(parent, M.metal, 0, yy - 0.004, zz - 0.002, 0.03, 0.008, 0.054, 0.002, segs[segs.length - 1][1]); // floor plate
  };
  info.magGrip = new V3(0, -0.085, 0);
  info.muzzle.position.set(0, 0.047, -0.61);
  info.mount.optic = { y: 0.093, z: -0.04, len: 0.14, D: 0.22 };
  info.mount.under = { y: 0.03, z: -0.28, len: 0.07 };
  info.mount.side = { x: -0.02, y: 0.051, z: -0.3 };
  info.mount.muzzle = { y: 0.047, z: -0.6, r: 0.011 };
  info.eject.position.set(0.02, 0.075, -0.03);
  info.butt = [0, 0.0, 0.37];
  info.gripR.set(0, -0.035, 0.063); info.gripL.set(0, 0.03, -0.3);
  efcPartisanViewGrip(info, 'ak47');
  if (A.optic) { info.sightY = 0.093 + 0.03; info.adsZ = 0.15; }
  info.efcIron = { native: true, line: y };
  info.gripDef = {
    R: [{ c: [0, -0.045, 0.075], h: [0.016, 0.05, 0.022], r: 0.011, rx: -0.36 }],
    L: [{ c: [0, 0.051, -0.3], h: [0.016, 0.02, 0.075], r: 0.012 }],
  };
  info.trigDef = { at: [0.004, -0.016, 0.01], xTip: -0.005, guard: [] };
});
