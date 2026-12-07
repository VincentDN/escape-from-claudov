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
function efcPartisanBuild(model, context, template = 'stg44') {
  const { g, info, M, spec, A } = context;
  const { meshes, magAt, min, max } = efcPartisanGeometry(model);
  const { mount } = model, length = max[2] - min[2];
  const tilt = efcPartisanTilt(model), T = p => efcPartisanTiltPoint(tilt, p);
  const sight = T(mount.optic || [0, max[1] * 0.75, -length * 0.18]);
  const muzzle0 = mount.muzzle || [0, max[1] * 0.42, min[2]];
  const tip = T([muzzle0[0], muzzle0[1], min[2]]);
  const muzzle = T(muzzle0);
  const hand = T(mount.foregrip || [0, max[1] * 0.16, min[2] + length * 0.3]);
  const side = T(mount.side || [min[0], sight[1] * 0.75, hand[2]]);
  info.efcPartisanMount = mount;
  const replaced = new Set(Object.values(A).map(key => ATT[key]?.extPart?.slot));
  const stripOptic = efcPartisanSightFix(model).stripOptic;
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
  for (const part of meshes) if (part.slot !== 'magazine' && !replaced.has(part.slot) && !(stripOptic && part.slot === 'optic')) {
    body.add(new THREE.Mesh(part.geometry, spec.camo ? M.metal : part.material));
  }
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
   stripOptic: the model's built-in scope is not a working optic; its meshes are dropped and the gun gets AK-style irons: a low
   notch on the rail and a front post, no ring. */
const EFC_PARTISAN_SIGHTS = {
  'm16a1': { own: { y: 0.112 } },
  'ak-15k': { own: { y: 0.1332, rear: 0.145, front: [-0.294, 0.1279] } },
  'rpk (7.62×39)': { own: { y: 0.149, rear: 0.063, front: [-0.506, 0.1454] } },
  'ak-74m zenitco': { stripOptic: true, notch: true },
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
  const own = !A.optic && meshes && !fix.stripOptic ? efcPartisanBuiltInOptic(meshes) : null;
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
  const line = own2 != null ? own2 : fix.notch && mo.buis ? mo.buis[1] + 0.012 : Math.min(max[1] + 0.016, rail + 0.022);
  info.sightX = A.optic ? 0 : center;
  info.sightY = line;
  info.adsZ = rear + eyeRelief;
  info.efcIron = { rear, front, center, line };
  if (A.optic || own2 != null) return; // a carry handle or other sights of its own: aim through them
  const irons = new THREE.Group();
  irons.position.x = center;
  g.add(irons);
  const c = { g: irons, M, info };
  if (fix.notch) { // AK-style rear notch on the rail: two shoulders, the gap 5 % of the screen wide, tops on the sight line
    const base = mo.buis[1], nw = ironW(c, rear, 0.05), sw = 0.009;
    bx(irons, M.sight, 0, base + 0.002, rear, nw + sw * 2, 0.004, 0.012);
    for (const sx of [-1, 1]) bx(irons, M.sight, sx * (nw / 2 + sw / 2), (base + line) / 2, rear, sw, line - base, 0.006);
  } else {
    const rim = ironRing(c, rear, IRON.hole[info.kind] || IRON.hole.rifle);
    ironFoot(c, M.sight, rear, Math.min(rail, rim - 0.008), rim, 0.014);
  }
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
