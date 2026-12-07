/* Shooting range (#range route, main menu "Shooting range"): an open-roof concrete range with every weapon of the game laid out on a
   row of steel tool cabinets along the left wall, firing booths across the far end, steel targets downrange and a raised platform. The
   layout follows the range of the V4R bodycam demo (docs/plans/2026-12-05-shooting-range.md); the geometry is our own. It is the
   animation test level: look at a weapon and press F to take it (long guns go to the primary slot, pistols to the sidearm), ammunition
   never runs out, nobody else is there. The range is a raid on map 'range' with no Wardens, Scavengers, extracts or containers and the
   free kit, like the art lab (47-efc-artlab.js), so the stored loadout is never at risk. The menu entry starts it in place, and leaving the match goes back to the main menu in place too (owner, 7 Dec 2026: no tab reload;
   efcRangeLeave takes the range down and the radio song carries on in the menu).
   Without the #range hash this file only adds the main menu entry. */
const EFC_RANGE = {
  active: false, guns: [], group: null, hover: null, prev: null, freeKit: null, prompt: null, hint: null, ray: null, t: 0,
  cab: { x0: 4.9, x1: 5.9, z0: 1.5, len: 3, h: 0.9 }, // the cabinet row: front face x0 (towards the player), back x1, first cabinet at z0
};
const EFC_RANGE_ROUTE = '#range';
const EFC_RANGE_W = 6.5; // half inner width of the range (x)
const EFC_RANGE_Z = [-3, 46]; // inner length: spawn end, far wall
const EFC_RANGE_LINE = 20; // the firing line (booth row)
const EFC_RANGE_SPAWN = { x: 2.2, z: 4.2 }; // 2.7 m in front of the cabinets, facing them (the wall is over 4 m away: spawnFace keeps the heading)
const EFC_RANGE_CAT = ['pistol', 'smg', 'ar', 'shotgun', 'sniper']; // table order from the spawn end, as in the reference

/* ---------- Layout of the table: which weapon lies where (shared by the map build and the gun placement) ---------- */
function efcRangeWeaponKeys() {
  if (typeof WEAPONS === 'undefined') return [];
  const rank = (k) => { const i = EFC_RANGE_CAT.indexOf(WEAPONS[k].cat); return i < 0 ? 2 : i; };
  return Object.keys(WEAPONS).filter((k) => efcCall('item:def', 'w_' + k) && !WEAPONS[k].efcTest).sort((a, b) => rank(a) - rank(b) || WEAPONS[a].name.localeCompare(WEAPONS[b].name));
}
/* Slots along the table: pistols two deep (front and back row, 0.62 m apart along the table), long guns one per 0.72 m, laid at an angle.
   Returns { slots: [{ wkey, x, z, pistol }], len } where len is the table length the slots need. */
function efcRangeSlots() {
  const C = EFC_RANGE.cab, keys = efcRangeWeaponKeys(), slots = [];
  let z = C.z0 + EFC_RANGE_EXTRA_LEN + 0.45, row = 0; // grenades and knives first (efcRangeExtras)
  for (const k of keys) {
    const pistol = WEAPONS[k].cat === 'pistol';
    if (pistol) {
      slots.push({ wkey: k, x: row ? C.x0 + 0.68 : C.x0 + 0.3, z, pistol });
      if (row) z += 0.62;
      row = 1 - row;
    } else {
      if (row) { z += 0.62; row = 0; }
      if (slots.length && slots[slots.length - 1].pistol) z += 0.25; // a gap between the pistols and the long guns
      slots.push({ wkey: k, x: (C.x0 + C.x1) / 2, z, pistol });
      z += 0.72;
    }
  }
  return { slots, len: z - C.z0 + 0.3 };
}

/* Grenades and knives at the spawn end of the table, as in the reference: [what, engine id, name, x, z, yaw] */
const EFC_RANGE_EXTRA_LEN = 1.4;
const EFC_RANGE_EXTRA_NAMES = { frag: 'Frag grenade', flash: 'Flashbang', smoke: 'Smoke grenade', knife: 'Throwing knife' };
function efcRangeExtras() {
  const C = EFC_RANGE.cab, out = [];
  const nades = (typeof NADE_IDS !== 'undefined' ? NADE_IDS : []).filter((id) => EFC_RANGE_EXTRA_NAMES[id]);
  nades.forEach((id, i) => {
    for (let k = 0; k < 2; k++) out.push(['nade', id, EFC_RANGE_EXTRA_NAMES[id], C.x0 + 0.22 + k * 0.17 + (i % 2) * 0.05, C.z0 + 0.25 + i * 0.24 + k * 0.05, i * 0.9 + k * 2.1]);
  });
  out.push(['blade', 'combat', 'Combat knife', C.x0 + 0.62, C.z0 + 0.7, 0.3]);
  return out;
}

/* ---------- The map ---------- */
const EFC_RANGE_GROUND = { base: 'concrete', l1: 'concrete', l2: 'concrete', l3: 'concrete', pom: [0, 0, 0, 0], dirt: [0.4, 0.4, 0.4], mul: 0, env: 0.75 };
const EFC_RANGE_TINT = {
  wall: [0.5, 0.5, 0.5], floor: [0.52, 0.45, 0.36], stripe: [0.85, 0.66, 0.12], cab: [0.6, 0.63, 0.66], drawer: [0.36, 0.38, 0.41],
  post: [0.26, 0.27, 0.28], plate: [0.78, 0.78, 0.74], deck: [0.44, 0.45, 0.46], box: [0.85, 0.72, 0.55],
};
function efcRangeGround() {
  const sp = new Splat();
  MAT.ground = groundMat(sp.finish(0.2), [SPLAT.x0, SPLAT.z0, SPLAT.w, SPLAT.d], EFC_RANGE_GROUND);
  const M = DECOR; WORLD.force = 'g';
  M.save().color([0.46, 0.46, 0.45]).local(1); M.aoFn = null;
  M.save().move(3.5, 0, 20); M.plane('ground', 25, 100, 1, 1); M.restore(); // inside the mountain only: the balcony looks down the cliff
  M.save().move(0, 0, -17.5); M.plane('ground', 40, 29, 1, 1); M.restore(); // under the combat and movement rooms (gy0 there: no false rooftops)
  M.restore(); WORLD.force = null;
}
/* Walls 4.6 m high as invisible colliders: what the player sees is the rock vault of the hideout cave, modelled in Blender
   (66-efc-range-cave.js, BD-23). The floor is packed dirt; the left wall opens onto the balcony off the shooting platform. */
function efcRangeShell() {
  const W = EFC_RANGE_W, [z0, z1] = EFC_RANGE_Z, H = 4.6, t = 0.5, P = EFC_RANGE_CAVE.portal, inv = { skip: 'xXyYzZ', m: 'concrete' };
  box('concrete', W, W + t, 0, H, z0 - t, z1 + t, inv);
  box('concrete', -W - t, -W, 0, H, z0 - t, P.z0, inv);
  box('concrete', -W - t, -W, 0, H, P.z1, z1 + t, inv);
  // the back wall (z0) is built by efcRoomsShell, with the doorways into the combat and movement rooms (66-efc-range-rooms.js)
  box('concrete', -W, W, 0, H, z1, z1 + t, inv);
  box('rock', -W, W, 0, 0.02, z0, z1, { skip: 'xXyYzZ', m: 'dirt' }); // packed dirt, drawn by the cave model (66-efc-range-cave.js)
  efcCaveColliders();
}
/* The weapon table: grey steel tool cabinets butted end to end, drawers on the front, as many as the weapons need */
function efcRangeCabinets() {
  const C = EFC_RANGE.cab, T = EFC_RANGE_TINT, n = Math.max(3, Math.ceil(efcRangeSlots().len / C.len));
  for (let i = 0; i < n; i++) {
    const za = C.z0 + i * C.len, zb = za + C.len - 0.02;
    box('steel', C.x0, C.x1, 0, C.h, za, zb, { tint: T.cab, m: 'metal' });
    box('steel', C.x0 - 0.01, C.x1 + 0.01, C.h - 0.02, C.h, za - 0.01, zb + 0.01, { tint: T.cab, collide: false }); // lipped top
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const y0 = 0.1 + r * 0.25, dz = (zb - za) / 3;
      box('steel', C.x0 - 0.012, C.x0, y0, y0 + 0.22, za + c * dz + 0.04, za + (c + 1) * dz - 0.04, { tint: T.drawer, collide: false, ao: false });
      box('steel', C.x0 - 0.03, C.x0 - 0.012, y0 + 0.17, y0 + 0.19, za + (c + 0.5) * dz - 0.12, za + (c + 0.5) * dz + 0.12, { tint: T.post, collide: false, ao: false });
    }
    box('steel', C.x0 + 0.02, C.x1 - 0.02, 0, 0.08, za + 0.02, zb - 0.02, { tint: T.post, collide: false }); // plinth
  }
  EFC_RANGE.cab.n = n;
  // cardboard boxes stacked against the wall past the end of the table
  const ze = C.z0 + n * C.len + 0.4;
  box('cardboard', 5.3, 6.4, 0, 0.6, ze, ze + 0.8, { tint: T.box });
  box('cardboard', 5.5, 6.4, 0.6, 1.1, ze + 0.1, ze + 0.7, { tint: T.box, rot: 0 });
  box('cardboard', 5.6, 6.4, 0, 0.45, ze + 1.0, ze + 1.6, { tint: T.box });
}
/* The firing line: steel booth frames across the range with a waist-high shelf, the end booth on the right left open to walk downrange */
function efcRangeBooths() {
  const T = EFC_RANGE_TINT, z = EFC_RANGE_LINE, W = EFC_RANGE_W, xs = [W, 3.9, 1.3, -1.3, -3.9];
  for (const x of xs.concat([-W])) box('steel', x - 0.06, x + 0.06, 0, 2.6, z - 0.06, z + 0.06, { tint: T.post, m: 'metal' });
  box('steel', -W, W, 2.5, 2.62, z - 0.06, z + 0.06, { tint: T.post, m: 'metal' }); // top beam
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i + 1] + 0.06, b = xs[i] - 0.06;
    box('steel', a, b, 1.0, 1.05, z - 0.5, z + 0.05, { tint: T.deck, m: 'metal' }); // shelf
    box('steel', a, b, 2.2, 2.5, z - 0.03, z + 0.03, { tint: T.drawer, collide: false }); // number board
    // side partitions, 1.6 m deep, between booths
    if (i > 0) box('steel', xs[i] - 0.03, xs[i] + 0.03, 0.4, 2.0, z - 1.6, z, { tint: T.drawer, m: 'metal' });
  }
}
/* Downrange: steel plates on posts at 7, 12 and 20 m from the line, man-sized plates at 15 m, the bare concrete far wall at 26 m */
function efcRangeTargets() {
  const T = EFC_RANGE_TINT, z = EFC_RANGE_LINE;
  const plate = (x, d, w, h, y) => {
    box('steel', x - 0.04, x + 0.04, 0, y, z + d - 0.04, z + d + 0.04, { tint: T.post, m: 'metal' });
    efcSteelAdd(x, y, z + d, w, h, 0.03, T.plate); // its own mesh that swings and rings (66-efc-range-steel.js)
  };
  for (const x of [5.2, 2.6, 0, -2.6]) plate(x, 7, 0.3, 0.3, 1.2);
  for (const x of [5.2, 2.6, 0, -2.6]) plate(x, 12, 0.45, 0.45, 1.1);
  for (const x of [3.9, -1.3]) plate(x, 15, 0.5, 0.9, 0.7);
  for (const x of [5.2, 0, -2.6]) plate(x, 20, 0.6, 0.6, 1.0);
  // a sand berm at the foot of the far wall
  box('concrete', -EFC_RANGE_W, EFC_RANGE_W, 0, 0.8, EFC_RANGE_Z[1] - 1.2, EFC_RANGE_Z[1], { tint: [0.45, 0.4, 0.33], m: 'dirt' });
}
/* A raised diamond-plate steel platform on the right before the line, a ramp up to it from the spawn end, a rail along its open side */
function efcRangePlatform() {
  const T = EFC_RANGE_TINT, W = EFC_RANGE_W, za = 13.5, zb = EFC_RANGE_LINE - 0.1, x0 = -W, x1 = -W + 3.2, h = 0.7;
  box('steel', x0, x1, 0, h, za, zb, { tint: T.deck, m: 'metal' });
  ramp(x0 + 0.4, x0 + 1.6, za - 2.6, za, 'z', 0, h, 'steel', T.deck, { mat: 'metal' });
  for (let z = za + 0.1; z < zb; z += 1.6) box('steel', x1 - 0.06, x1, h, h + 1.0, z, z + 0.06, { tint: T.stripe, m: 'metal' }); // rail posts
  box('steel', x1 - 0.06, x1, h + 0.94, h + 1.0, za + 0.1, zb, { tint: T.stripe, m: 'metal' }); // top rail
  box('steel', x1 - 0.04, x1, h + 0.48, h + 0.52, za + 0.1, zb, { tint: T.stripe, collide: false }); // mid rail
}
function efcRangeLevel() {
  EFC_STEEL.plates = [];
  efcRangeShell();
  efcRangeCabinets();
  efcTestTableLevel(); // the new-guns table on the right-hand wall (66-efc-range-testguns.js)
  efcRangeBooths();
  efcRangeTargets();
  efcRangePlatform();
  efcRoomsLevel(); // the combat and movement rooms behind the spawn end (66-efc-range-rooms.js)
  efcRadioLevel(); // the crate under the radio (66-efc-range-radio.js)
  efcRangeGround();
}
const EFC_RANGE_ATMO = Object.assign({}, ATMO_DEFAULT, {
  sun: [0.45, 0.78, 0.35], sunColor: 0xfff2e0, sunI: 2.6, vmSun: 0xfff2e0,
  fog: [0.4, 0.38, 0.35], fogD: 0.0016, fogSun: 0.3, // dusty cave air (the backdrop outside has no fog)
  hemi: [0xc8d4e2, 0x6a4a40, 0.75], vmHemi: [0xc8d4e2, 0x5a4038],
  hdri: null, lit: true, lamps: 0, winLit: 0,
  grade: { lo: [1, 1, 1.04], hi: [1.02, 1, 0.98], exp: 1.0, sat: 0.9, con: 1.05 },
  wind: [380, 0], // no synthesised wind indoors: the hideout bed is the only ambience
  // the deep blue mountain sky of the Khor Virap references (BD-23): saturated zenith, pale crisp horizon, no photo sky
  sky: Object.assign({}, ATMO_DEFAULT.sky, { zen: [0.02, 0.13, 0.5], mid: [0.1, 0.33, 0.8], hor: [0.5, 0.68, 0.9], gnd: [0.4, 0.5, 0.62], glow: [1.0, 0.95, 0.85], halo: [1.0, 0.97, 0.9], cloudLo: [0.8, 0.85, 0.95], cloudHi: [1.2, 1.2, 1.25] }),
});
const EFC_RANGE_INSERT = { x: EFC_RANGE_SPAWN.x, z: EFC_RANGE_SPAWN.z, yaw: -Math.PI / 2, line: [-1, 0] }; // facing +x (the engine faces -sin, -cos of the yaw): the table
MAP_DEFS.range = {
  type: 'mid',
  bounds: { x0: -16, x1: 16, z0: -31, z1: 48 },
  textures: ['plaster', 'plaster2', 'stone', 'brick', 'cobble', 'pavers', 'asphalt', 'wood', 'concrete', 'rock', 'boards', 'slate', 'crate', 'canvas', 'rust', 'rollshutter', 'steel', 'paintwood', 'timber', 'cardboard'],
  surfaces: PORT_SURFACES,
  kit: () => portKit(),
  // the floor: painted steel's texture, almost no grime, glossy (rough 0.32) so the sun and the walls reflect in it
  materials: (M) => { makePortMaterials(M); M('efcEpoxy', { tex: 'hull', metal: 0.05, rough: 0.32, env: 1.1, macro: 0, grime: 0, dust: 0, streak: 0 }); },
  ambience(on) { efcHideoutSet(on); }, // the Partisan hideout bed, no harbour water (66-efc-range-hideout.js)
  art: { cam: [-4, 1.7, -1], look: [5, 1, 10], fov: 60 },
  landmarks: [],
  splat: { x0: -40, z0: -40, w: 80, d: 100, ppm: 1 },
  far: 260, // the backdrop around the camera sits within 250 m (66-efc-range-cave.js)
  build() { efcRangeLevel(); },
  after() { MAPL.root.add(efcRangeWallTexts()); efcSteelBuild(MAPL.root); efcCaveAttach(MAPL.root); }, // the projected and painted Yantis texts (66-efc-range-script.js)
  unload() { efcCaveClear(); efcRangeGunsClear(); efcSteelClear(); EFC_WALL.texts = []; EFC_WALL.projector = null; },
  spawns: [[EFC_RANGE_SPAWN.x, EFC_RANGE_SPAWN.z]],
  poi: [[-11, 0, -7, 'L'], [-4, 0, -8, 'M'], [-11, 0, -18, 'L'], [-6, 0, -17, 'M', 1], [-2, 0, -12, 'E'], [-10, 0, -12, 'L', 1], [-7, 0, -23.5, 'M'], [-3, 0, -26, 'E', 1]], // the combat room
  dom: [[0, 2], [0, 10], [0, 17]],
  mecha: [],
  lane: (x) => (x < -2 ? 'L' : x > 2 ? 'E' : 'M'),
  sniper: [-4, 0.7, 17],
  coverZ: 40,
  heli: [6, 20],
  cam: 20,
  surface: (p) => (p.y > 0.3 ? 'metal' : 'concrete'),
  zones: [['Firing line', -EFC_RANGE_W, EFC_RANGE_W, EFC_RANGE_LINE - 2, EFC_RANGE_LINE + 1], ['Downrange', -EFC_RANGE_W, EFC_RANGE_W, EFC_RANGE_LINE + 1, 47], ['Weapon table', -EFC_RANGE_W, EFC_RANGE_W, -4, EFC_RANGE_LINE - 2]],
  atmo: EFC_RANGE_ATMO,
  efc: { inserts: [EFC_RANGE_INSERT], extracts: [], containers: [], guards: [{ x: -7.5, z: -17, r: 8, n: 6, elite: false }] }, // the combat room's post
};

/* ---------- Weapons on the table ---------- */
const _efcRangeBox = new THREE.Box3(), _efcRangeV = new THREE.Vector3();
/* One weapon lying flat on its side: long axis from the muzzle, rolled 90 degrees, muzzle towards the wall, resting on the top */
function efcRangeGunPlace(slot) {
  const G = buildWorldGun(slot.wkey), g = G.group;
  setGunLod(g, true);
  for (const m of g.children) if (m.isMesh) { m.material = m.material.clone(); m.castShadow = m.userData.gunLod === 'lo'; m.receiveShadow = true; }
  // the barrel axis of the model, from where its muzzle sits
  const mz = G.muzzle.position || G.muzzle, along = Math.abs(mz.x) > Math.abs(mz.z) ? 'x' : 'z', sign = Math.sign(along === 'x' ? mz.x : mz.z) || 1;
  const local = new THREE.Box3().setFromObject(g, true); // in the model's own frame (it has no parent yet)
  const holder = new THREE.Group(), roll = new THREE.Group();
  roll.add(g);
  if (along === 'z') roll.rotation.z = Math.PI / 2; else roll.rotation.x = Math.PI / 2; // on its side: the sights point along the table
  holder.add(roll);
  // the muzzle points to the wall (+x), long guns angled 35 degrees towards the far end so they fit the 1 m deep top
  const yawToX = along === 'z' ? (sign > 0 ? Math.PI / 2 : -Math.PI / 2) : (sign > 0 ? 0 : Math.PI);
  holder.rotation.y = yawToX + (slot.pistol ? 0.15 : 0.62);
  holder.updateMatrixWorld(true);
  _efcRangeBox.setFromObject(holder, true);
  const c = _efcRangeBox.getCenter(_efcRangeV);
  holder.position.set(slot.x - c.x, EFC_RANGE.cab.h - _efcRangeBox.min.y + 0.002, slot.z - c.z);
  holder.updateMatrixWorld(true);
  // an invisible hit box for looking at it (the raycaster ignores visibility)
  const size = local.getSize(new THREE.Vector3());
  const hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(size.x, 0.06) + 0.04, Math.max(size.y, 0.06) + 0.04, Math.max(size.z, 0.06) + 0.04), new THREE.MeshBasicMaterial());
  local.getCenter(hit.position);
  hit.visible = false; hit.userData.efcRangeHit = true;
  roll.add(hit);
  holder.name = 'range gun ' + slot.wkey;
  return { wkey: slot.wkey, name: WEAPONS[slot.wkey].name, pistol: slot.pistol, obj: holder, hit, meshes: g.children.filter((m) => m.isMesh) };
}
/* A grenade or a knife lying on the top: the engine's own hand models (06c-models.js), materials cloned for the highlight */
function efcRangeExtraPlace([kind, id, name, x, z, yaw]) {
  const M = gunMaterials(), model = kind === 'blade' ? buildKnifeModel(M) : buildGrenadeModel(M, id);
  model.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.castShadow = true; m.receiveShadow = true; m.layers.enableAll(); } });
  model.visible = true;
  const local = new THREE.Box3().setFromObject(model, true);
  const holder = new THREE.Group(), lay = new THREE.Group();
  lay.add(model); holder.add(lay);
  if (kind === 'blade' || id === 'knife') lay.rotation.x = Math.PI / 2; // knives lie flat
  else if (id !== 'frag') lay.rotation.z = Math.PI / 2; // cans on their side
  holder.rotation.y = yaw;
  holder.updateMatrixWorld(true);
  _efcRangeBox.setFromObject(holder, true);
  const c = _efcRangeBox.getCenter(_efcRangeV);
  holder.position.set(x - c.x, EFC_RANGE.cab.h - _efcRangeBox.min.y + 0.002, z - c.z);
  const size = local.getSize(new THREE.Vector3());
  const hit = new THREE.Mesh(new THREE.BoxGeometry(size.x + 0.05, size.y + 0.05, size.z + 0.05), new THREE.MeshBasicMaterial());
  local.getCenter(hit.position); hit.visible = false; lay.add(hit);
  holder.name = 'range ' + kind + ' ' + id;
  const meshes = []; model.traverse((m) => { if (m.isMesh) meshes.push(m); });
  return { kind, wkey: id, name, pistol: false, obj: holder, hit, meshes };
}
function efcRangeGunsBuild() {
  efcRangeGunsClear();
  const grp = new THREE.Group(); grp.name = 'range guns';
  for (const s of efcRangeSlots().slots) {
    try { const gun = efcRangeGunPlace(s); gun.kind = 'weapon'; grp.add(gun.obj); gun.hit.userData.gun = gun; EFC_RANGE.guns.push(gun); } catch (e) { console.error('[efc] range: could not lay out', s.wkey, e); }
  }
  for (const b of EFC_ROOMS.buttons) {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.3), new THREE.MeshBasicMaterial());
    hit.position.set(b.x, b.y, b.z); hit.visible = false; grp.add(hit);
    const it = { kind: 'button', wkey: 'reset', name: 'Reset enemies', pistol: false, obj: hit, hit, meshes: [] };
    hit.userData.gun = it; EFC_RANGE.guns.push(it);
  }
  for (const x of efcRangeExtras()) {
    try { const it = efcRangeExtraPlace(x); grp.add(it.obj); it.hit.userData.gun = it; EFC_RANGE.guns.push(it); } catch (e) { console.error('[efc] range: could not lay out', x[1], e); }
  }
  efcTestGunsBuild(grp); // 66-efc-range-testguns.js
  try { const it = efcRadioBuild(); grp.add(it.obj); it.hit.userData.gun = it; EFC_RANGE.guns.push(it); } catch (e) { console.error('[efc] range: no radio', e); } // 66-efc-range-radio.js
  scene.add(grp); EFC_RANGE.group = grp;
}
function efcRangeGunsClear() {
  if (EFC_RANGE.group) {
    scene.remove(EFC_RANGE.group);
    for (const gun of EFC_RANGE.guns) { for (const m of gun.meshes) m.material.dispose(); gun.hit.geometry.dispose(); gun.hit.material.dispose(); }
  }
  EFC_RANGE.group = null; EFC_RANGE.guns = []; EFC_RANGE.hover = null;
}

/* ---------- Looking at a weapon, taking it ---------- */
function efcRangeHoverSet(gun) {
  if (EFC_RANGE.hover === gun) return;
  for (const g of [EFC_RANGE.hover, gun]) if (g) for (const m of g.meshes) m.material.emissive?.setRGB(g === gun ? 0.22 : 0, g === gun ? 0.18 : 0, g === gun ? 0.08 : 0);
  EFC_RANGE.hover = gun;
  const p = EFC_RANGE.prompt;
  if (p) { p.classList.toggle('show', !!gun); if (gun) p.innerHTML = `<b>F</b><span>${gun.kind === 'button' ? 'Press' : gun.kind === 'radio' ? 'Switch' : 'Take'}</span> ${esc(gun.name)}${gun.kind === 'nade' ? ' <span>(G throws)</span>' : ''}`; }
}
/* The weapon under the crosshair within reach (2.6 m), every frame */
function efcRangePick() {
  if (!EFC_RANGE.active || !EFC_RANGE.guns.length || MATCH.state !== 'playing' || !PL.ent.alive || efcCall('ui:busy')) { efcRangeHoverSet(null); return null; }
  const R = EFC_RANGE.ray || (EFC_RANGE.ray = new THREE.Raycaster());
  camera.updateMatrixWorld(); R.setFromCamera({ x: 0, y: 0 }, camera); R.far = 2.6;
  const hits = R.intersectObjects(EFC_RANGE.guns.map((g) => g.hit), false);
  const gun = hits.length ? hits[0].object.userData.gun : null;
  efcRangeHoverSet(gun);
  return gun;
}
/* Takes a weapon from the table: a fresh full weapon item in the primary slot (sidearm for a pistol), then held */
function efcRangeTake(wkey) {
  if (!EFC.inv || !WEAPONS[wkey]) return false;
  const d = efcCall('item:def', 'w_' + wkey); if (!d) return false;
  const slot = d.weapon.slot, item = efcWeaponFill({ id: d.id, n: 1 });
  EFC.inv.slots[slot] = item;
  efcEmit('inv:changed');
  const i = PL.ent.arms.slots.findIndex((s) => s.def.id === wkey);
  if (i >= 0 && PL.ent.arms.cur !== i) switchWeapon(i);
  efcRangeAmmo();
  if (typeof sfxUi === 'function') sfxUi('click');
  return true;
}
/* Takes what lies on the table: a weapon (efcRangeTake), a grenade type (G throws it; three, always refilled) or the combat knife (in hand) */
function efcRangeTakeItem(it) {
  if (it.kind === 'weapon') return efcRangeTake(it.wkey);
  if (it.kind === 'button') { efcRoomsReset(); return true; }
  if (it.kind === 'radio') return efcRadioSwitch();
  if (it.kind === 'nade') { PL.nadeType = it.wkey; PL.nades = 3; EFC_RANGE.nade = it.wkey; if (typeof updateStreakHud === 'function') updateStreakHud(); }
  else if (it.kind === 'blade') knifeDraw();
  if (typeof sfxUi === 'function') sfxUi('click');
  return true;
}
/* Ammunition never runs out: reserves back to the weapon's maximum */
function efcRangeAmmo() {
  const slots = PL.ent.arms && PL.ent.arms.slots; if (!slots) return;
  for (const s of slots) if (s.def && s.reserve < s.def.reserve) s.reserve = s.def.reserve;
  if (EFC_RANGE.nade && PL.nadeType === EFC_RANGE.nade && PL.nades < 3 && !PL.nadeState) PL.nades = 3;
}
function efcRangeKey(e) {
  if (!EFC_RANGE.active || e.code !== 'KeyF' || CHAT.open || MATCH.state !== 'playing') return;
  const gun = EFC_RANGE.hover; if (!gun) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.type === 'keydown' && !e.repeat) efcRangeTakeItem(gun);
}
addEventListener('keydown', efcRangeKey, true);
addEventListener('keyup', efcRangeKey, true);
function efcRangeLoop(now) {
  if (!EFC_RANGE.active) return;
  const dt = Math.min(0.1, EFC_RANGE.last ? (now - EFC_RANGE.last) / 1000 : 0); EFC_RANGE.last = now;
  try { efcRangePick(); efcWallFrame(dt); } catch (e) { console.error('[efc] range', e); }
  requestAnimationFrame(efcRangeLoop);
}
efcOn('tick', (dt) => {
  if (!EFC_RANGE.active) return;
  efcRangeNoRaidBanner();
  efcRoomsTick();
  if ((EFC_RANGE.t += dt) >= 0.5) { EFC_RANGE.t = 0; efcRangeAmmo(); }
});
/* The start of a raid announces its clock ("Raid, N minutes to get out", 09y-decompte.js); the range is an all-day raid with no
   clock that matters, so the message is taken down whenever it shows */
function efcRangeNoRaidBanner() {
  const el = document.getElementById('msg');
  if (!el || !/^Raid, \d+ minutes/.test(el.textContent)) return;
  el.textContent = ''; el.className = 'msg'; HUD.msgT = 0;
}

/* ---------- HUD: the take prompt under the crosshair and a hint in the corner ---------- */
function efcRangeHud() {
  const css = EFC_RANGE.css = document.createElement('style');
  css.textContent = '.efc-range-p{position:fixed;left:50%;top:calc(50% + 44px);transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:6px 12px;'
    + 'background:rgba(10,12,12,.62);color:#e8ebe6;font:600 15px/1.2 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;z-index:40;pointer-events:none}'
    + '.efc-range-p.show{display:flex}.efc-range-p b{display:inline-grid;place-items:center;min-width:22px;height:22px;border:1px solid #e8ebe6;border-radius:3px;font-size:13px}'
    + '.efc-range-p span{opacity:.7}.efc-range-h{position:fixed;left:14px;top:12px;color:rgba(232,235,230,.85);font:600 13px/1.4 system-ui,sans-serif;letter-spacing:.06em;'
    + 'text-transform:uppercase;z-index:40;pointer-events:none;text-shadow:0 1px 2px #000}';
  document.head.append(css);
  EFC_RANGE.prompt = Object.assign(document.createElement('div'), { className: 'efc-range-p', role: 'status' });
  EFC_RANGE.hint = Object.assign(document.createElement('div'), { className: 'efc-range-h', textContent: 'Shooting range · look at a weapon and press F to take it · F12 animation debug · Esc to leave' });
  document.body.append(EFC_RANGE.prompt, EFC_RANGE.hint);
}

/* ---------- The route ---------- */
function efcRangeWaitBoot() {
  const t = setInterval(() => {
    if (typeof GPUX === 'undefined' || !GPUX.booted || MATCH.state !== 'menu') return;
    clearInterval(t);
    efcRangeStart().catch((e) => console.error('[efc] the shooting range could not start', e));
  }, 200);
}
async function efcRangeStart() {
  EFC_RANGE.prev = { map: Settings.map, mode: Settings.mode, raidMinutes: EFC.cfg.raidMinutes };
  Settings.map = 'range'; Settings.mode = 'raid';
  await mapEnsure('range');
  window.MATCH_COUNTDOWN = 0;
  EFC.cfg.raidMinutes = 24 * 60; // no raid clock worth the name
  EFC_RANGE.prev.wardenMin = EFC.cfg.wardenMin; EFC.cfg.wardenMin = 6; // six Wardens in the combat room: four plain, one Shield Warden, one Marksman (66-efc-range-rooms.js)
  EFC_RANGE.active = true;
  LOCK.fallback = LOCK.fallback || !!window.EFC_TEST;
  startMatch();
  EFC.cfg.raidMinutes = EFC_RANGE.prev.raidMinutes; EFC.cfg.wardenMin = EFC_RANGE.prev.wardenMin;
  efcRangeRestore();
  efcRangeGunsBuild();
  efcRadioStart(); // a random take of the Yantis anthem on the radio (66-efc-range-radio.js)
  efcRangeHud();
  requestAnimationFrame(efcRangeLoop);
}
/* The player's own map and mode go back into the saved settings (startMatch saved the range) */
function efcRangeRestore() {
  if (!EFC_RANGE.prev) return;
  Settings.map = EFC_RANGE.prev.map; Settings.mode = EFC_RANGE.prev.mode;
  try { saveSettings(); } catch (e) { /* storage unavailable */ }
}
/* Leaving the range (toMenu emits 'match:left'): everything the range added comes down in place, no page reload (owner, 7 Dec 2026). The
   map itself stays loaded, as after any match, until the next raid loads its own (its unload clears the steel and the wall texts). */
function efcRangeLeave() {
  if (!EFC_RANGE.active) return;
  efcRadioLeave(); // the radio falls silent and hands its song back to the menu's bench radio (66-efc-range-radio.js)
  EFC_RANGE.active = false; EFC_RANGE.last = 0;
  efcRdbgLeave(); // the animation debug panel goes, the game's own values come back (66-efc-range-debug.js)
  efcRangeHoverSet(null);
  efcRangeGunsClear();
  for (const k of ['prompt', 'hint', 'css']) { if (EFC_RANGE[k]) EFC_RANGE[k].remove(); EFC_RANGE[k] = null; }
  const i = MAPS.findIndex((m) => m.id === 'range'); if (i >= 0) MAPS.splice(i, 1); // out of the map pickers again
  history.replaceState(null, '', location.pathname + location.search);
}
/* Raid start on the range: every bot but the combat room's Wardens leaves play and the free kit is used, so the stored loadout never goes in (as the art lab) */
efcOn('raid:placed', () => {
  if (!EFC_RANGE.active) return;
  EFC_ROOMS.wardens = efcRoomsWardens(); EFC_ROOMS.mk = null; // the combat room keeps the Wardens of its post (66-efc-range-rooms.js)
  for (const e of entities) {
    if (e.isPlayer || e.isRemote || EFC_ROOMS.wardens.includes(e)) continue;
    e.efcOff = true; e.off = true; e.alive = false; e.respawnT = Infinity; e.target = null;
    if (e.model) { e.model.rag = null; e.model.root.visible = false; }
  }
  const st = efcCall('stash:get');
  EFC_RANGE.freeKit = st ? st.freeKit === true : null;
  if (st && !st.freeKit) efcCall('stash:setFreeKit', true);
});
efcOn('raid:begin', () => {
  if (!EFC_RANGE.active || EFC_RANGE.freeKit === null) return;
  if (!EFC_RANGE.freeKit) efcCall('stash:setFreeKit', false);
  EFC_RANGE.freeKit = null;
});
efcOn('match:left', () => { if (EFC_RANGE.active) efcRangeLeave(); });
/* Nothing hurts the player on the range: the combat room's rounds, their own grenades, a fall */
// first in the chain, so the downed rule (23a-efc-downed.js) never sees a lethal round here (the range Marksman's rifle hits for 100+)
(EFC.hooks.damage || (EFC.hooks.damage = [])).unshift((dmg, victim) => (EFC_RANGE.active && victim === PL.ent ? 0 : undefined));
efcOn('raid:over', () => { if (EFC_RANGE.active) setTimeout(() => efcCall('raid:leave'), 50); }); // straight back to the menu (efcRangeLeave on 'match:left')

/* Main menu entry, under Hideout and Settings */
function efcRangeMenuEntry() {
  const after = document.getElementById('efcMmSettings'); if (!after || document.getElementById('efcMmRange')) return;
  const b = document.createElement('button');
  b.className = 'mbtn m2'; b.type = 'button'; b.id = 'efcMmRange';
  b.innerHTML = '<b>Shooting range</b><span>Every weapon on a table, animation test</span>';
  b.addEventListener('click', efcRangeOpen);
  after.after(b);
}
/* The menu entry starts the range in place (no page reload): the map is registered, the #range route set without a hashchange, then the match */
/* One click: full screen and the pointer capture are asked inside the click itself, because the map build outlasts the click's user activation
   (asked later, the game showed "click to play" and needed a second click). The engine's loading screen shows while the range builds. */
async function efcRangeOpen() {
  if (EFC_RANGE.active || EFC_RANGE.opening || MATCH.state !== 'menu' || UI.busy) return;
  EFC_RANGE.opening = true;
  history.replaceState(null, '', location.pathname + location.search + EFC_RANGE_ROUTE);
  efcRangeRegister();
  enterGameFullscreen();
  LOCK.inputT = performance.now(); requestLock(true);
  const F = { map: 'range', raid: true };
  UI.busy = true; UI.flow = F; uiHide();
  try {
    if (!await menuLoading(F)) return; // the load failed: the loading screen shows the error and its Back button
    $('matchload').classList.add('hidden');
    UI.busy = false; UI.flow = null;
    await efcRangeStart();
  } catch (e) { console.error('[efc] the shooting range could not start', e); } finally { EFC_RANGE.opening = false; }
}
function efcRangeRegister() {
  if (!MAPS.some((m) => m.id === 'range')) MAPS.push({ id: 'range', name: 'Shooting range', tag: 'Animation test', ok: true, desc: 'Every weapon on a table, steel downrange.' });
  CLOTH_BREEZE.range = [0.4, 0.2, 1.5];
}
efcRangeMenuEntry();
addEventListener('hashchange', () => { if (location.hash === EFC_RANGE_ROUTE && !EFC_RANGE.active) location.reload(); }); // a typed #range URL
if (location.hash === EFC_RANGE_ROUTE) {
  efcRangeRegister();
  efcRangeWaitBoot();
}
