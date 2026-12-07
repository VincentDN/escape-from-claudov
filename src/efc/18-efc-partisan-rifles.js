/* Q2 raid rifles use Partisan geometry with the game's existing model and animation interfaces. */
const EFC_PARTISAN_PROFILES = [
  ['ak74m', 'ak74m', 'ak47', 30, 640, 1],
  ['ak15k', 'ak15k', 'ak47', 30, 690, 1.02],
  ['g3', 'g3', 'scarh', 20, 520, 1.12],
  ['m16', 'm16', 'm4', 20, 735, 0.98],
  ['mk14', 'mk14', 'svd', 20, 400, 1.05],
  ['spear', 'spear', 'scarh', 20, 590, 1.07],
  ['ppsh41', 'ppsh41', 'mp5', 71, 870, 0.92],
  ['bren', 'bren', 'scarh', 30, 490, 1.04],
  ['chauchat', 'chauchat', 'scarh', 20, 270, 1.08],
  ['rpk', 'rpk', 'ak47', 40, 570, 1.04],
  ['spearretro', 'spear-retro', 'scarh', 20, 590, 1.07],
];
const EFC_PARTISAN_WEAPON_MODELS = EFC_EXT_WEAPON_MODELS;
const EFC_PARTISAN_GEOMETRY = new Map();
const EFC_PARTISAN_MATERIALS = new Map();

function efcPartisanBytes(encoded) {
  return Uint8Array.from(atob(encoded), c => c.charCodeAt(0)).buffer;
}
function efcPartisanMaterial(color) {
  if (!EFC_PARTISAN_MATERIALS.has(color)) {
    EFC_PARTISAN_MATERIALS.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.22 }));
  }
  return EFC_PARTISAN_MATERIALS.get(color);
}

function efcPartisanLowGeometry(source) {
  const { array, count } = source.attributes.position, index = source.index.array;
  const remap = new Uint32Array(count), cells = new Map(), positions = [], triangles = [], faces = new Set();
  const cellsPerMeter = 200;
  for (let i = 0, p = 0; i < count; i++, p += 3) {
    const x = array[p], y = array[p + 1], z = array[p + 2];
    const key = [x, y, z].map(value => Math.round(value * cellsPerMeter)).join(',');
    if (!cells.has(key)) {
      cells.set(key, positions.length / 3);
      positions.push(x, y, z);
    }
    remap[i] = cells.get(key);
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = remap[index[i]], b = remap[index[i + 1]], c = remap[index[i + 2]];
    if (a === b || b === c || c === a) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(',');
    if (faces.has(key)) continue;
    faces.add(key);
    triangles.push(a, b, c);
  }
  if (!triangles.length) return source;
  const low = new THREE.BufferGeometry();
  low.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  low.setIndex(triangles);
  low.computeVertexNormals();
  return low;
}

function efcPartisanGeometry(model) {
  if (EFC_PARTISAN_GEOMETRY.has(model)) return EFC_PARTISAN_GEOMETRY.get(model);
  const [min, max] = model.bounds;
  const mount = model.mount;
  const magAt = mount.magazine || [0, min[1] * 0.45, 0];
  const meshes = model.meshes.map(([slot, color, vertices, indices, wide]) => {
    const geometry = new THREE.BufferGeometry();
    const positions = Float32Array.from(new Int16Array(efcPartisanBytes(vertices)), v => v / 10000);
    const IndexArray = wide ? Uint32Array : Uint16Array;
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(new THREE.BufferAttribute(new IndexArray(efcPartisanBytes(indices)), 1));
    if (slot === 'magazine') geometry.translate(...magAt.map(n => -n));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    geometry.userData.efcExtLow = efcPartisanLowGeometry;
    return { slot, geometry, material: efcPartisanMaterial(color) };
  });
  const set = { meshes, magAt, min, max };
  EFC_PARTISAN_GEOMETRY.set(model, set);
  return set;
}
/* A model whose own rear and front sights are not level (AK-15K: the front post tip sits 5 mm under the rear aperture centre) is
   tipped about its rear sight until they are, so the post sits in the middle of the aperture on the aim line. Mount points
   follow the tilt, so attachments, hands and the muzzle stay on the body. */
function efcPartisanTilt(model) {
  const own = efcPartisanSightFix(model).own;
  if (!own?.front) return null;
  const [fz, fy] = own.front;
  return { a: Math.atan2(own.y - fy, own.rear - fz), y: own.y, z: own.rear };
}
function efcPartisanTiltPoint(tilt, p) {
  if (!tilt || !p) return p;
  const dy = p[1] - tilt.y, dz = p[2] - tilt.z, c = Math.cos(tilt.a), s = Math.sin(tilt.a);
  return [p[0], tilt.y + dy * c - dz * s, tilt.z + dy * s + dz * c];
}
/* Splits a model mesh into the triangles outside and inside an axis box (cached): the inside part takes another colour */
const EFC_PARTISAN_SPLITS = new Map();
function efcPartisanSplit(geometry, cut) {
  const key = geometry.uuid + JSON.stringify(cut);
  if (EFC_PARTISAN_SPLITS.has(key)) return EFC_PARTISAN_SPLITS.get(key);
  const p = geometry.attributes.position, index = geometry.index.array, lists = [[], []], v = new V3(), c = new V3();
  for (let t = 0; t < index.length; t += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(p, index[t + k]));
    c.multiplyScalar(1 / 3);
    const inside = [0, 1, 2].every(k => c.getComponent(k) >= cut.min[k] && c.getComponent(k) <= cut.max[k]);
    lists[inside ? 1 : 0].push(index[t], index[t + 1], index[t + 2]);
  }
  const parts = lists.map(list => {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', p);
    out.setIndex(list);
    out.computeVertexNormals();
    out.computeBoundingSphere();
    out.userData.efcExtLow = efcPartisanLowGeometry;
    return out;
  });
  EFC_PARTISAN_SPLITS.set(key, parts);
  return parts;
}
function efcPartisanBuild(model, context, template = 'stg44') {
  const { g, info, M, spec, A } = context;
  const { meshes, magAt, min, max } = efcPartisanGeometry(model);
  const { mount } = model, length = max[2] - min[2];
  const tilt = efcPartisanTilt(model), T = p => efcPartisanTiltPoint(tilt, p);
  const sight = T(mount.optic || [0, max[1] * 0.75, -length * 0.18]);
  const muzzle0 = mount.muzzle || [0, max[1] * 0.42, min[2]];
  const fix = efcPartisanSightFix(model), drop = new Set(fix.drop || []);
  // with its muzzle device dropped (AK-74M brake) the muzzle (flash, smoke, tracers, attachments) sits at the bare barrel end
  const tip = T([muzzle0[0], muzzle0[1], drop.has('muzzle') ? muzzle0[2] : min[2]]);
  const muzzle = T(muzzle0);
  const hand = T(fix.hand || mount.foregrip || [0, max[1] * 0.16, min[2] + length * 0.3]);
  const side = T(mount.side || [min[0], sight[1] * 0.75, hand[2]]);
  info.efcPartisanMount = mount;
  const replaced = new Set(Object.values(A).map(key => ATT[key]?.extPart?.slot));
  let body = g;
  if (tilt) {
    const pivot = new THREE.Group();
    pivot.position.set(0, tilt.y, tilt.z);
    pivot.rotation.x = tilt.a;
    body = new THREE.Group();
    body.position.set(0, -tilt.y, -tilt.z);
    pivot.add(body);
    g.add(pivot);
  }
  meshes.forEach((part, i) => {
    if (part.slot === 'magazine' || replaced.has(part.slot) || drop.has(part.slot)) return;
    const recolor = fix.recolor?.[i], cut = fix.recolorBox?.find(r => r.mesh === i);
    const material = spec.camo ? M.metal : recolor != null ? efcPartisanMaterial(recolor) : part.material;
    if (!cut) return void body.add(new THREE.Mesh(part.geometry, material));
    const [rest, inside] = efcPartisanSplit(part.geometry, cut);
    body.add(new THREE.Mesh(rest, material), new THREE.Mesh(inside, spec.camo ? M.metal : efcPartisanMaterial(cut.color)));
  });
  info.buildMag = (parent, extension) => {
    for (const part of meshes) if (part.slot === 'magazine') {
      const mesh = new THREE.Mesh(part.geometry, spec.camo ? M.dark : part.material);
      mesh.scale.y = extension;
      parent.add(mesh);
    }
  };
  info.magHome.set(...T(magAt));
  info.magGrip = new V3(0, -0.065, 0);
  info.gripR.set(...T(model.grip || [0, min[1] * 0.55, max[2] - length * 0.35]));
  info.gripL.set(...hand);
  info.muzzle.position.set(0, tip[1], tip[2]);
  info.eject.position.set(max[0], sight[1] * 0.75, sight[2] + 0.05);
  info.butt = [0, sight[1] * 0.66, max[2]];
  efcPartisanViewGrip(info, template);
  efcPartisanIrons(context, model, muzzle, max, meshes);
  if (fix.grip) info.gripDef = { // hand shapes, so the fingers close on the pistol grip and around the handguard
    R: [{ c: T(fix.grip.R.c), h: fix.grip.R.h, r: fix.grip.R.r, rx: fix.grip.R.rx }],
    L: [{ c: T(fix.grip.L.c), h: fix.grip.L.h, r: fix.grip.L.r }],
  };
  info.mount.optic = { y: sight[1], z: sight[2], len: 0.13, D: 0.22 };
  info.mount.muzzle = { y: tip[1], z: tip[2], r: 0.011 };
  info.mount.under = { y: hand[1], z: hand[2], len: 0.09 };
  info.mount.side = { x: side[0], y: side[1], z: side[2] };
}

function efcPartisanViewGrip(info, template) {
  const referenceGrip = gripsFor(template).R;
  const hip = VM_HIP[info.kind] || VM_HIP.rifle;
  const hipRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(hip[3], hip[4], hip[5]));
  info.efcHip = new V3().subVectors(referenceGrip, info.gripR).applyQuaternion(hipRotation);
}

/* Sights (BUG-1205-4, owner 5 Dec 2026): a rifle whose model carries a working optic of its own (SPEAR) aims through it and gets no
   extra irons. Otherwise irons sit low on the receiver, just above the optic rail height, instead of above the model's
   tallest point (a top magazine, a carry handle or a stock drew rings floating on tall posts). */
/* Per-model sight fixes (owner, 7 Dec 2026). own: the model's own irons are the sights, so no ring is added; y is the sight line
   (centre of the rear aperture, or top of the notch shoulders: the AK post tip sits level with them), rear the z of the rear sight (the eye sits behind it), front [z, y] of the
   front post tip (the model is tipped to bring it onto the line, see efcPartisanTilt).
   drop: mesh slots left off the model (the RPK's bipod, slot 'foregrip'; the AK-74M's dead scope, its dovetail side mount with top rail, its vertical grip; its own
   AK irons were under the rail; its muzzle brake, owner 7 Dec 2026).
   recolor: mesh index to colour (the AK-15K's light grey rear sight in the gun's black); recolorBox: the same for the
   triangles of one mesh inside a box (the AK-74M's rear sight block). grip: hand shapes (gripDef) for the
   pistol grip (R) and the handguard (L), so the support hand wraps the handguard instead of resting open under it.
   hand: the support hand point (gripL, under mount), in place of the model's foregrip mount. */
const EFC_PARTISAN_SIGHTS = {
  'm16a1': { own: { y: 0.112 } },
  'ak-15k': {
    own: { y: 0.1332, rear: 0.145, front: [-0.294, 0.1279] }, recolor: { 5: 0x1b1b1b },
    grip: { R: { c: [-0.0091, -0.045, 0.118], h: [0.012, 0.045, 0.016], r: 0.01, rx: -0.36 },
      L: { c: [-0.009, 0.082, -0.166], h: [0.011, 0.025, 0.08], r: 0.01 } },
  },
  'rpk (7.62×39)': { // bipod off (owner, 7 Dec 2026): the support hand holds the wooden handguard instead of the bipod legs
    own: { y: 0.149, rear: 0.063, front: [-0.506, 0.1454] }, drop: ['foregrip'], hand: [-0.0098, 0.074, -0.075] },
  'ak-74m zenitco': {
    recolorBox: [{ mesh: 1, min: [-0.03, 0.095, -0.06], max: [0.02, 0.13, 0.035], color: 0x1b1b1b }], // light grey rear sight block
    drop: ['optic', 'rail', 'foregrip', 'muzzle'], own: { y: 0.1144, rear: 0.019, front: [-0.375, 0.112] }, // its AK irons were under the rail
    grip: { R: { c: [-0.0044, -0.045, 0.232], h: [0.012, 0.045, 0.016], r: 0.01, rx: -0.36 },
      L: { c: [-0.0045, 0.0705, -0.1], h: [0.0195, 0.026, 0.06], r: 0.012 } }, // the handguard's real width (x -0.024..0.015): narrower, the thumb missed it and stood up
  },
};
function efcPartisanSightFix(model) {
  return EFC_PARTISAN_SIGHTS[model.name.toLowerCase()] || {};
}
function efcPartisanBuiltInOptic(meshes) {
  const box = new THREE.Box3(), part = new THREE.Box3();
  let found = false;
  for (const m of meshes) if (m.slot === 'optic') { m.geometry.computeBoundingBox(); part.copy(m.geometry.boundingBox); box.union(part); found = true; }
  return found ? box : null;
}
function efcPartisanIrons({ g, M, info, A }, model, muzzle, max, meshes) {
  const fix = efcPartisanSightFix(model);
  const rear = Math.min(max[2] - 0.12, info.gripR.z - 0.045);
  const front = Math.min(muzzle[2] + 0.095, rear - 0.18);
  const center = model.name.toLowerCase().includes('bren') ? -0.066 : muzzle[0]; // the Bren's sights sit left of its top magazine
  const eyeRelief = info.kind === 'smg' ? 0.135 : 0.19;
  const own = !A.optic && meshes && !fix.drop?.includes('optic') ? efcPartisanBuiltInOptic(meshes) : null;
  if (own) { // aim through the model's own optic: the window sits in the upper part of its housing
    info.sightX = (own.min.x + own.max.x) / 2;
    info.sightY = own.min.y + (own.max.y - own.min.y) * 0.62;
    info.adsZ = own.max.z + eyeRelief;
    info.efcIron = { own: true, y: info.sightY };
    return;
  }
  if (fix.own && fix.own.rear != null && !A.optic) { // the model's own irons, no extra ring
    info.sightX = center;
    info.sightY = fix.own.y;
    info.adsZ = fix.own.rear + eyeRelief;
    info.efcIron = { own: true, y: info.sightY };
    return;
  }
  const mo = model.mount, own2 = fix.own?.y;
  let rail = mo.optic?.[1] ?? max[1] - 0.035;
  if (mo.buis) rail = Math.min(rail, mo.buis[1] + 0.008);
  const line = own2 != null ? own2 : Math.min(max[1] + 0.016, rail + 0.022);
  info.sightX = A.optic ? 0 : center;
  info.sightY = line;
  info.adsZ = rear + eyeRelief;
  info.efcIron = { rear, front, center, line };
  if (A.optic || own2 != null) return; // a carry handle or other sights of its own: aim through them
  const irons = new THREE.Group();
  irons.position.x = center;
  g.add(irons);
  const c = { g: irons, M, info };
  const rim = ironRing(c, rear, IRON.hole[info.kind] || IRON.hole.rifle);
  ironFoot(c, M.sight, rear, Math.min(rail, rim - 0.008), rim, 0.014);
  const bladeBase = Math.min(muzzle[1] + 0.018, line - 0.014);
  bx(irons, M.sight, 0, (line + bladeBase) / 2, front, ironW(c, front, IRON.post), line - bladeBase, 0.008);
}

for (const [id, source, template, mag, rpm, impact] of EFC_PARTISAN_PROFILES) {
  const model = EFC_PARTISAN_MODELS[source], base = WEAPONS[template];
  EFC_PARTISAN_WEAPON_MODELS.set(id, model);
  const def = {
    ...base, id, key: id, model: id, name: model.name, unlock: undefined, mass: model.weight,
    mag, rpm, reserve: mag * 4, dmg: base.dmg.map(value => Math.round(value * impact)),
    slots: ['optic', 'muzzle', 'under', 'side', 'mag'],
  };
  def.base = def;
  WEAPONS[id] = def;
  WEAPON_ID_BY_NAME[def.name] = id;
  defineGun(id, base.fam, context => efcPartisanBuild(model, context, template));
}
