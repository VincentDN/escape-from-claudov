/* Low-poly test rifles from third-party GLB files (owner, 7 Dec 2026: "bring these in with native anims"): vz. 58 (two files), IMBEL
   IA2, M4A1, modernised G3 and CZ 805 BREN (the Q Honey Badger is deprecated), all CC BY 4.0 (authors in NOTICE.md and EFC_GLBGUN_CREDITS below).
   Only the gun mesh comes from each file: it is baked once into static geometry in our gun frame (barrel -z, right hand on the grip
   at the M4's grip point), with grips, magazine, muzzle, ejection port and sight line measured from the mesh (7 Dec,
   tools/dev/efc/test-glbguns.mjs draws them), so our procedural arms, reloads and recoil drive it. Loose rounds and spare magazines
   in the files are left out. Colours are ours (BD-24: subtle dark metal with a tan or olive second tone, small accent parts).
   The modernised G3's EXPS2 sight with its G33 magnifier is split off and kept for later use as an attachment
   (efcGlbGunAttachment('g3optic')); the gun goes in on its irons with a native flip-up rear aperture on the rail.
   Files: assets/guns/<file>.glb (shrunk: gltf-transform prune, weld, quantize), published by build.py and listed in the
   <meta name="efc-fppack"> map. Each gun is a test gun (efcTest): it lies on the range's new-guns table (66-efc-range-testguns.js),
   never in loot. Until its file has loaded the model is the base gun's. */
const EFC_GLBGUN_CREDITS = {
  vz58a: 'Low-Poly vz.58 by TastyTony, CC BY 4.0, https://sketchfab.com/3d-models/low-poly-vz58-ae3ef83660ea4616aedb179f5a774038',
  vz58b: 'low-poly Sa vz.58 by D.U., CC BY 4.0, https://sketchfab.com/3d-models/low-poly-sa-vz58-6c93b39c293b4930833df7635ca01c99',
  ia2: 'Low Poly IMBEL IA2 (2010) by BixFeo, CC BY 4.0, https://sketchfab.com/3d-models/low-poly-imbel-ia2-2010-3ada7d5bf09145148e2589355e78cfb1',
  m4a1lp: 'Low Poly Colt M4A1 by puresaltt, CC BY 4.0, https://sketchfab.com/3d-models/low-poly-colt-m4a1-de142447b4d047bbb0311c2974520f1e',
  g3m: 'Low-Poly Modernized G3 by notcplkerry, CC BY 4.0, https://sketchfab.com/3d-models/low-poly-modernized-g3-e2eb7378fd7a41c5bdeace2764bd1a8b',
  bren805: 'Low-Poly CZ 805 Bren by TastyTony, CC BY 4.0, https://sketchfab.com/3d-models/low-poly-cz-805-bren-ffc93e9963ab4566b8908f57209f98a1',
  qhb: 'low-poly Q Honey Badger by D_U, CC BY 4.0, https://sketchfab.com/3d-models/low-poly-q-honey-badger-72e54e4bdf894b87bfa7297761902296',
};
/* Per gun. file: assets/guns/<file>.glb. rot, s: turn about y (degrees) and scale that bring the file to metres with the barrel to -z
   ("pre frame"); every point below is in the pre frame. A: gripR (right hand), gripL (support hand), mag (magazine home: the
   magazine parts are placed around it), tip (muzzle), eject, butt. sight: rear and front [z, y] of the sight line (rear aperture
   or notch centre, front post tip); the model is tipped about x so both sit level. native: our own rear aperture at that rear
   point (the file has none). Mesh selection: each mesh is named "node/mesh|material" with the loader's node names (spaces to _,
   dots dropped); hide and optic test that name, magRe the name plus "@bone" for skinned meshes (the bone of each triangle's first
   vertex), magBox a box in the pre frame for a magazine merged into another mesh; roles test the name in order (first match), else
   role. Roles are colours (efcGlbGunMats). */
const EFC_GLBGUNS = {
  vz58a: {
    file: 'vz58', name: 'vz. 58 (A)', base: 'ak47', rot: 90, s: 0.01, mass: 2.9, rpm: 800, mag: 30, dmg: 1,
    A: { gripR: [0, 0.0, 0.175], gripL: [0, 0.028, -0.13], mag: [0, 0.02, 0.03], tip: [0, 0.061, -0.406], eject: [0.02, 0.066, 0.05], butt: [0, 0.0, 0.435] },
    sight: { rear: [-0.03, 0.095], front: [-0.383, 0.092] }, // the low-poly leaf lies flush with the top cover: the line clears it
    magRe: /@(magazine|bullet)/, hide: null,
    roles: [[/\|Material\.003$/, 'tan'], [/\|Material\.00[48]$/, 'black'], [/\|Material\.010$/, 'steel'], [/\|Material\.005$/, 'knob'],
      [/\|Material\.006$/, 'black'], [/\|Material\.007$/, 'rubber'], [/\|material_0$/, 'steel'], [/\|Material\.011$/, 'magGrey'], [/\|Material(\.00[12])?$/, 'brass']],
    role: 'black',
  },
  vz58b: {
    file: 'vz58b', name: 'vz. 58 (B)', base: 'ak47', rot: -90, s: 0.098, mass: 2.9, rpm: 800, mag: 30, dmg: 1,
    A: { gripR: [0, -0.03, 0.115], gripL: [0, -0.004, -0.15], mag: [0, -0.01, 0.035], tip: [0, 0.025, -0.415], eject: [0.02, 0.04, 0.03], butt: [0, -0.03, 0.43] },
    sight: { rear: [-0.055, 0.071], front: [-0.40, 0.067] }, // as on the other vz. 58: the line clears the top cover
    magRe: /^Cube_1\//, hide: /^(Cylinder002_0|Cube002_5)\//,
    roles: [[/\|material_2$/, 'olive'], [/\|material_3$/, 'steel'], [/^Cylinder004/, 'knob']],
    role: 'black',
  },
  ia2: {
    file: 'ia2', name: 'IMBEL IA2', base: 'm4', rot: -90, s: 0.19, mass: 3.4, rpm: 700, mag: 30, dmg: 1,
    A: { gripR: [0, -0.025, 0.14], gripL: [0, 0.01, -0.15], mag: [0, -0.02, 0.035], tip: [0, 0.03, -0.427], eject: [0.02, 0.04, 0.04], butt: [0, -0.02, 0.426] },
    sight: { rear: [0.205, 0.085], front: [-0.28, 0.086] },
    magRe: /^mag\//, hide: null,
    roles: [[/^(green|pistol-grip|stock2)\//, 'olive'], [/^charginghandle\//, 'knob'], [/^tritim\//, 'knob2'], [/^(stubby-grip|magwell-grip)\//, 'poly'], [/^receiver\//, 'black']],
    role: 'black',
  },
  m4a1lp: {
    file: 'm4a1', name: 'M4A1 Carbine', base: 'm4', rot: 90, s: 1, mass: 3.1, rpm: 800, mag: 30, dmg: 1,
    A: { gripR: [0, -0.065, 0.595], gripL: [0, -0.004, 0.3], mag: [0, -0.06, 0.48], tip: [0, 0, 0], eject: [0.02, 0.005, 0.5], butt: [0, -0.02, 0.82] },
    sight: { rear: [0.603, 0.0605], front: [0.19, 0.067] },
    magBox: { min: [-0.03, -0.2, 0.42], max: [0.03, -0.05, 0.56], from: /\|Grey_Metal$/ }, hide: null,
    roles: [[/\|(Grey|Black)_Plastic$/, 'tan'], [/\|Grey_Metal$/, 'steel']],
    role: 'black',
  },
  g3m: {
    file: 'g3', name: 'G3 Modernized', base: 'scarh', rot: 0, s: 1, mass: 4.4, rpm: 550, mag: 20, dmg: 1,
    A: { gripR: [0, -0.07, 0.115], gripL: [0, -0.01, -0.21], mag: [0, -0.03, -0.035], tip: [0, 0, -0.562], eject: [0.02, 0.02, -0.06], butt: [0, -0.02, 0.425] },
    sight: { rear: [0.105, 0.064], front: [-0.405, 0.064] }, native: true,
    magRe: /^mag_waffle/, hide: /^(308_0|casing_2)\//, optic: /^(EXPS2|G33STS|mount_15)/, opticId: 'g3optic',
    roles: [[/^(handguard_10|stock_9)\/|\|polymer_grip$/, 'olive'], [/\|buttons$/, 'knob'], [/\|(white|yellow)$/, 'mark'], [/\|material$/, 'markRed'],
      [/\|metal_bolt$/, 'steel'], [/\|(Brass|Primer|jacket)$/, 'brass'], [/\|sight$/, 'glass'], [/^mag_waffle/, 'magGrey']],
    role: 'black',
  },
  bren805: {
    file: 'bren', name: 'CZ 805 BREN', base: 'm4', rot: 90, s: 0.0193, mass: 3.6, rpm: 760, mag: 30, dmg: 1,
    A: { gripR: [0, -0.02, 0.135], gripL: [0, 0.03, -0.15], mag: [0, -0.02, -0.015], tip: [0, 0.045, -0.473], eject: [0.02, 0.06, 0.02], butt: [0, 0.03, 0.44] },
    sight: { rear: [0.18, 0.112], front: [-0.205, 0.112] },
    magRe: /@(MAG|BULLET)/, hide: null,
    roles: [[/^Cube00[01]\//, 'black'], [/\|Material\.004$/, 'tan'], [/\|Material\.012$/, 'poly'], [/\|(Material\.00[23]|material_0)$/, 'brass'], [/\|Material\.01[13]$/, 'knob'], [/\|Material\.008$/, 'knob2'],
      [/\|Material\.010$/, 'steel']],
    role: 'black',
  },
  qhb: { // DEPRECATED (owner, 7 Dec 2026: "deprecate badger", too heavy at about 19k triangles): file removed, assets/guns/badger.glb in
    // git history (commit 6397f8f); delete the deprecated flag and restore the file to bring it back
    deprecated: true, file: 'badger', name: 'Honey Badger', base: 'm4', rot: 90, s: 0.1, mass: 3.0, rpm: 750, mag: 30, dmg: 0.92,
    A: { gripR: [0, -0.045, 0.15], gripL: [0, 0.0, -0.12], mag: [0, -0.03, 0.035], tip: [0, 0.022, -0.371], eject: [0.02, 0.03, 0.06], butt: [0, 0.0, 0.435] },
    sight: { rear: [0.15, 0.077], front: [-0.262, 0.077] },
    magRe: /^ar15_30rnd_mag_empty/, hide: /^(300blk|ar15_30rnd_mag_\(300blk\))/,
    roles: [[/^qhb_selector|^qhb_charging/, 'knob'], [/\|clear_anod$/, 'tan'], [/^qhb_handguard/, 'black'], [/\|stell$/, 'steel'], [/\|polymer$/, 'poly'], [/\|gray$/, 'steel'], [/\|brass$/, 'brass'], [/\|copper$/, 'brass']],
    role: 'black',
  },
};
const EFC_GLBGUN_GRIP = [0, -0.028, 0.062]; // every gun's right-hand grip point goes to the M4's
const EFC_GLBGUN = { state: {}, parts: {}, attach: {}, urls: {}, mats: null };

function efcGlbGunUrls() {
  try { const m = document.querySelector('meta[name="efc-fppack"]'); return (m && m.content && JSON.parse(m.content)) || {}; } catch (e) { return {}; }
}
/* Materials by role: the game's gun wear on our own two-tone palette (BD-24) */
function efcGlbGunMats() {
  if (EFC_GLBGUN.mats) return EFC_GLBGUN.mats;
  const mk = (color, roughness, metalness, kind, o = {}) => {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness, envMapIntensity: 1 }, o));
    return kind ? gunWear(m, kind) : m;
  };
  return (EFC_GLBGUN.mats = {
    black: mk(0x1d1e20, 0.55, 0.35, 'steel'), // receivers, rails, small metal
    steel: mk(0x34373b, 0.4, 0.75, 'metal'), // barrels, bolts, carriers
    poly: mk(0x232426, 0.62, 0.05, 'poly'),
    rubber: mk(0x151516, 0.9, 0.02, 'poly'),
    tan: mk(0x76623f, 0.66, 0.04, 'paint'), // FDE polymer and anodised aluminium
    olive: mk(0x4a4e37, 0.68, 0.05, 'paint'), // olive drab polymer (the IMBEL reference)
    magGrey: mk(0x3a3d40, 0.5, 0.55, 'metal'), // steel and aluminium magazines
    knob: mk(0x55563e, 0.5, 0.3, 'paint'), // accent: olive-bronze knobs, levers, charging handles
    knob2: mk(0x4b3f32, 0.5, 0.3, 'paint'), // accent: a warmer bronze for a second part
    brass: mk(0xb58f3e, 0.32, 0.95, 'smooth'),
    mark: mk(0x8c8a80, 0.6, 0.05), markRed: mk(0x7a2a22, 0.6, 0.05), // selector markings
    glass: new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.35 }),
  });
}
/* the pre frame, then the tilt that levels the sight line, then the shift that brings the grip to the M4's */
function efcGlbGunFrame(D) {
  const pre = new THREE.Matrix4().makeRotationY(D.rot * Math.PI / 180).multiply(new THREE.Matrix4().makeScale(D.s, D.s, D.s));
  const [rz, ry] = D.sight.rear, [fz, fy] = D.sight.front, tilt = Math.atan2(ry - fy, rz - fz);
  const T = new THREE.Matrix4().makeRotationX(tilt), g = new V3(...D.A.gripR).applyMatrix4(T), off = new V3(...EFC_GLBGUN_GRIP).sub(g);
  T.premultiply(new THREE.Matrix4().makeTranslation(off.x, off.y, off.z));
  const P = (p) => new V3(...p).applyMatrix4(T).toArray();
  const A = {}; for (const k of Object.keys(D.A)) A[k] = P(D.A[k]);
  const rear = P([0, ry, rz]), front = P([0, fy, fz]);
  return { pre, T, F: T.clone().multiply(pre), A, rear, front, tilt };
}
/* Every mesh of the file, posed at rest (skinned ones through their bones), in our frame: one geometry per role, plus the magazine
   (around the magazine home) and the split-off optic; non-indexed, positions and normals only */
function efcGlbGunBake(D, g) {
  const fr = efcGlbGunFrame(D), out = { body: {}, mag: {}, optic: {}, frame: fr }, magAt = new V3(...fr.A.mag).negate();
  const add = (bin, role, pos, nor) => { (bin[role] = bin[role] || { p: [], n: [] }).p.push(...pos); bin[role].n.push(...nor); };
  const root = g.scene; root.updateMatrixWorld(true);
  const v = new V3(), n = new V3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), tmp = new THREE.Matrix4();
  const box = D.magBox ? new THREE.Box3(new V3(...D.magBox.min), new V3(...D.magBox.max)) : null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const base = (o.parent ? o.parent.name : '') + '/' + o.name + '|' + (o.material && o.material.name);
    if (D.hide && D.hide.test(base)) return;
    const geo = o.geometry, pos = geo.attributes.position, nrm = geo.attributes.normal, idx = geo.index;
    const sk = o.isSkinnedMesh ? (o.skeleton.update(), o.skeleton) : null, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const world = new THREE.Matrix4().multiplyMatrices(fr.F, o.matrixWorld);
    const vx = (i) => { // matrix of vertex i: skin (weighted bone matrices in bind space), world, pre frame, tilt and shift
      if (!sk) return world;
      M.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      let best = 0, bw = -1;
      for (const [k, f] of ['getX', 'getY', 'getZ', 'getW'].entries()) {
        const w = sw[f](i); if (!w) continue; const b = si[f](i); if (w > bw) { bw = w; best = b; }
        tmp.fromArray(sk.boneMatrices, b * 16).multiplyScalar(w);
        for (let e = 0; e < 16; e++) M.elements[e] += tmp.elements[e];
      }
      M.premultiply(o.bindMatrixInverse).multiply(o.bindMatrix).premultiply(world);
      M.bone = sk.bones[best] ? sk.bones[best].name : '';
      return M;
    };
    const count = idx ? idx.count : pos.count;
    for (let t = 0; t < count; t += 3) {
      const tri = [], nor = []; let name = base, bin = out.body;
      for (let c = 0; c < 3; c++) {
        const i = idx ? idx.getX(t + c) : t + c, m = vx(i);
        if (c === 0 && m.bone) name = base + '@' + m.bone;
        v.fromBufferAttribute(pos, i).applyMatrix4(m); tri.push(v.x, v.y, v.z);
        if (nrm) { N.getNormalMatrix(m); n.fromBufferAttribute(nrm, i).applyMatrix3(N).normalize(); nor.push(n.x, n.y, n.z); }
      }
      if (!nrm) { const a = new V3(tri[0], tri[1], tri[2]), b = new V3(tri[3], tri[4], tri[5]), c3 = new V3(tri[6], tri[7], tri[8]); n.subVectors(c3, b).cross(a.sub(b)).normalize(); for (let c = 0; c < 3; c++) nor.push(n.x, n.y, n.z); }
      const isMag = (D.magRe && D.magRe.test(name)) || (box && D.magBox.from.test(name) && efcGlbGunInBox(box, tri, fr.F));
      if (D.optic && D.optic.test(name)) bin = out.optic;
      else if (isMag) { bin = out.mag; for (let c = 0; c < 9; c += 3) { tri[c] += magAt.x; tri[c + 1] += magAt.y; tri[c + 2] += magAt.z; } }
      let role = D.role; for (const [re, r] of D.roles) if (re.test(base)) { role = r; break; }
      add(bin, role, tri, nor);
    }
  });
  const geos = (bin) => Object.entries(bin).map(([role, d]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    geo.computeBoundingSphere(); return { role, geo };
  });
  return { body: geos(out.body), mag: geos(out.mag), optic: geos(out.optic), frame: fr };
}
/* a magazine triangle of a merged mesh: its centre, back in the pre frame, inside the magazine box */
function efcGlbGunInBox(box, tri, F) {
  const inv = efcGlbGunInBox.inv && efcGlbGunInBox.F === F ? efcGlbGunInBox.inv : (efcGlbGunInBox.F = F, efcGlbGunInBox.inv = F.clone().invert());
  return box.containsPoint(new V3((tri[0] + tri[3] + tri[6]) / 3, (tri[1] + tri[4] + tri[7]) / 3, (tri[2] + tri[5] + tri[8]) / 3).applyMatrix4(inv));
}
/* The split-off optic of a gun (the G3's EXPS2 and G33 magnifier), in the gun's frame: kept for a later attachment */
function efcGlbGunAttachment(id) {
  const parts = EFC_GLBGUN.attach[id]; if (!parts) return null;
  const grp = new THREE.Group(), K = efcGlbGunMats();
  for (const p of parts) grp.add(new THREE.Mesh(p.geo, K[p.role] || K.black));
  return grp;
}
/* Our model: the baked parts with the measured anchors; the base gun's model until the file has loaded */
function efcGlbGunBuild(id, c) {
  const D = EFC_GLBGUNS[id], P = EFC_GLBGUN.parts[id];
  if (!P) return GUN_MODELS[WEAPONS[D.base].model].build(c);
  const { g, info } = c, K = efcGlbGunMats(), A = P.frame.A;
  for (const p of P.body) g.add(new THREE.Mesh(p.geo, K[p.role] || K.black));
  info.buildMag = (parent) => { for (const p of P.mag) parent.add(new THREE.Mesh(p.geo, K[p.role] || K.black)); };
  info.magHome.set(...A.mag);
  info.magGrip = new V3(0, -0.07, -0.01);
  info.gripR.set(...A.gripR); info.gripL.set(...A.gripL);
  info.muzzle.position.set(...A.tip);
  info.eject.position.set(...A.eject);
  info.butt = A.butt.slice();
  efcPartisanViewGrip(info, D.base === 'ak47' ? 'ak47' : 'm4');
  const rear = P.frame.rear, front = P.frame.front;
  if (D.native) efcGlbGunRearAperture(g, K, rear);
  // the file's own irons (or our rear aperture): rear and front on one line, no ring added
  info.sightX = 0; info.sightY = rear[1]; info.adsZ = rear[2] + (D.base === 'ak47' ? 0.3 : 0.24);
  info.efcIron = { own: true, y: rear[1] };
  info.mount.muzzle = { y: A.tip[1], z: A.tip[2], r: 0.011 };
  info.mount.under = { y: A.gripL[1], z: A.gripL[2], len: 0.09 };
}
/* A small flip-up rear aperture on the rail (the G3 file has only the front post): base, two ears, the ring */
function efcGlbGunRearAperture(g, K, rear) {
  const [, y, z] = rear, m = K.black, box = (w, h, d, x, yy, zz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, yy, zz); g.add(o); };
  const yb = y - 0.022; // rail top under it
  box(0.026, 0.006, 0.03, 0, yb + 0.003, z);
  box(0.0045, 0.02, 0.008, -0.0095, yb + 0.014, z); box(0.0045, 0.02, 0.008, 0.0095, yb + 0.014, z);
  box(0.006, 0.012, 0.004, 0, yb + 0.011, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0017, 6, 14), m); ring.position.set(0, y, z); g.add(ring);
}
/* Once a file is baked: cached copies of its stand-in model are dropped, the gun in hand is re-equipped, the range table rebuilt */
function efcGlbGunReady(id) {
  const ours = (k) => k === id || k.startsWith(id + '~');
  for (const cache of [VM.models, typeof WORLD_GUN_GEO !== 'undefined' ? WORLD_GUN_GEO : {}, typeof GRIP_SHAPES !== 'undefined' ? GRIP_SHAPES : {}, typeof PALM_GRIDS !== 'undefined' ? PALM_GRIDS : {}])
    for (const k of Object.keys(cache)) if (ours(k)) delete cache[k];
  if (VM.curDef && VM.curDef.id === id && typeof vmEquip === 'function') vmEquip(VM.curDef);
  if (typeof efcEmit === 'function') efcEmit('glbguns:ready', id);
}
function efcGlbGunLoad(id) {
  const D = EFC_GLBGUNS[id], url = EFC_GLBGUN.urls[D.file];
  if (EFC_GLBGUN.state[id] || !url || typeof THREE.GLTFLoader !== 'function') return;
  EFC_GLBGUN.state[id] = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    try {
      const b = efcGlbGunBake(D, g);
      EFC_GLBGUN.parts[id] = b; if (b.optic.length) EFC_GLBGUN.attach[D.opticId || id + 'optic'] = b.optic;
      EFC_GLBGUN.state[id] = 'ready'; efcGlbGunReady(id);
    } catch (e) { EFC_GLBGUN.state[id] = 'failed'; console.error('[efc] ' + id + ': could not bake the gun', e); }
  }, undefined, (e) => { EFC_GLBGUN.state[id] = 'failed'; console.warn('[efc] ' + id + ': ' + (e && e.message)); });
}

EFC_GLBGUN.urls = efcGlbGunUrls();
for (const [id, D] of Object.entries(EFC_GLBGUNS)) {
  if (D.deprecated || !EFC_GLBGUN.urls[D.file] || !WEAPONS[D.base]) continue;
  const base = WEAPONS[D.base];
  const def = {
    ...base, id, key: id, model: id, name: D.name, unlock: undefined, mass: D.mass, mag: D.mag, reserve: D.mag * 5, rpm: D.rpm, efcTest: true, lootW: 0,
    dmg: base.dmg.map((v) => Math.round(v * D.dmg)), desc: 'Test gun on the range\'s new-guns table: ' + D.name + ' from a CC BY low-poly model.',
  };
  def.base = def; def.att = []; def.camo = null; def.slots = [];
  WEAPONS[id] = def;
  if (typeof WEAPON_ID_BY_NAME !== 'undefined') WEAPON_ID_BY_NAME[def.name] = id;
  defineGun(id, GUN_MODELS[base.model].fam, (c) => efcGlbGunBuild(id, c));
  efcGlbGunLoad(id);
}
