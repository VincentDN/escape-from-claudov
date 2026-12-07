/* PP-19-01 test guns (owner, 7 Dec 2026: "add this PP 19 now, two variants - one with the original animations and hands imported, one
   where you use our native animation system, and import only the gun model"). One third-party GLB (Sketchfab "Animated PP-19-01" by
   JUST, CC BY 4.0 per its own metadata; the hands look like a game rip, so the file is only committed sealed: owner chose that route
   on 7 Dec) gives two weapons that lie on the range's test table (66-efc-range-testguns.js) and nowhere else (no loot):
     pp19b  'PP-19-01 (native)': the gun mesh only, frozen at its idle pose and turned into our gun frame (barrel -z), with grips,
            magazine, muzzle and sight line measured from the mesh, so our procedural arms, reloads and recoil drive it;
     pp19a  'PP-19-01 (pack)': the same gun underneath, but in first person the GLB's own arms, gun and clips play over it
            (84-efc-pp19-pack.js).
   File: assets/fppack/pp19.glb, sealed in assets/fppack-sealed.enc (tools/dev/anim/sealed-fppack.sh), published by build.py and listed
   in <meta name="efc-fppack">. Without it (no key, local builds) neither weapon exists. Until the GLB is decoded the model is the MP5. */
const EFC_PP19 = { state: 'none', gltf: null, parts: null, url: '', keys: ['pp19a', 'pp19b'] };
// our gun frame from the GLB's: the gun's centre plane x, the receiver height and the receiver front go to the origin, turned 180°
// about y (the GLB's barrel points +z). Anchors below are in our frame, measured on the idle pose (7 Dec: tools/dev/efc/test-pp19.mjs).
const EFC_PP19_FRAME = { o: [-0.0646, 1.4, 0.3] };
const EFC_PP19_ANCHOR = {
  gripR: [0, -0.06, 0.135], gripL: [0, 0.03, -0.17], mag: [0, 0.041, -0.054], tip: [0, 0.0485, -0.322], eject: [0.022, 0.07, 0.02],
  butt: [0, 0.01, 0.4], sightY: 0.0975, rear: -0.06, relief: 0.31, // AK-style: the eye sits behind the top cover, not over it
};
const EFC_PP19_SKIP = /^MI_|^(casing|jacket|primer)$/; // the arms, and the loose round the reload clip shows

function efcPp19Url() {
  try { const m = document.querySelector('meta[name="efc-fppack"]'); return ((m && m.content && JSON.parse(m.content)) || {}).pp19 || ''; } catch (e) { return ''; }
}
function efcPp19Frame() {
  const [x, y, z] = EFC_PP19_FRAME.o;
  return new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
}
/* The gun's skinned meshes at the idle clip's first frame, baked into static geometry in our frame: one part per mesh and bone
   (every gun vertex follows one bone, so each part is rigid); the magazine's parts are moved to sit around the magazine home */
function efcPp19Bake(g) {
  const root = g.scene, mixer = new THREE.AnimationMixer(root), idle = g.animations.find((c) => /Idle/.test(c.name));
  if (idle) { mixer.clipAction(idle).play(); mixer.update(0); }
  root.updateMatrixWorld(true);
  const F = efcPp19Frame(), parts = [], magAt = new THREE.Matrix4().makeTranslation(...EFC_PP19_ANCHOR.mag.map((v) => -v));
  root.traverse((o) => {
    if (!o.isSkinnedMesh || EFC_PP19_SKIP.test(o.material.name)) return;
    o.skeleton.update();
    const geo = o.geometry, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, idx = geo.index.array, bones = o.skeleton.bones;
    const main = (i) => { let b = 0, w = -1; for (const [k, f] of ['getX', 'getY', 'getZ', 'getW'].entries()) if (sw[f](i) > w) { w = sw[f](i); b = si[f](i); } return b; };
    const groups = new Map();
    for (let t = 0; t < idx.length; t += 3) { const b = main(idx[t]); if (!groups.has(b)) groups.set(b, []); groups.get(b).push(idx[t], idx[t + 1], idx[t + 2]); }
    for (const [b, list] of groups) {
      const mag = /^Mag/.test(bones[b].name);
      // rigid bone matrix: mesh world x bind inverse x bone world x bone inverse x bind, then into our frame
      const M = new THREE.Matrix4().multiplyMatrices(o.matrixWorld, o.bindMatrixInverse).multiply(bones[b].matrixWorld).multiply(o.skeleton.boneInverses[b]).multiply(o.bindMatrix).premultiply(F);
      if (mag) M.premultiply(magAt);
      const part = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv', 'tangent']) if (geo.attributes[name]) part.setAttribute(name, geo.attributes[name].clone());
      part.setIndex(list); part.applyMatrix4(M); part.computeBoundingSphere();
      parts.push({ geo: part, mat: o.material, mag });
    }
  });
  mixer.stopAllAction();
  return parts;
}
/* Our model: the baked parts and the measured anchors; the MP5 until the file is decoded */
function efcPp19Build(c) {
  if (EFC_PP19.state !== 'ready') return GUN_MODELS.mp5.build(c);
  const { g, info } = c, A = EFC_PP19_ANCHOR;
  for (const p of EFC_PP19.parts) if (!p.mag) g.add(new THREE.Mesh(p.geo, p.mat));
  info.buildMag = (parent) => { for (const p of EFC_PP19.parts) if (p.mag) parent.add(new THREE.Mesh(p.geo, p.mat)); };
  info.magHome.set(...A.mag);
  info.magGrip = new V3(0, -0.07, 0.005);
  info.gripR.set(...A.gripR); info.gripL.set(...A.gripL);
  info.muzzle.position.set(...A.tip);
  info.eject.position.set(...A.eject);
  info.butt = A.butt.slice();
  efcPartisanViewGrip(info, 'mp5');
  // its own AK-pattern irons: rear tangent sight notch and front post on one line (no ring added)
  info.sightX = 0; info.sightY = A.sightY; info.adsZ = A.rear + A.relief;
  info.efcIron = { own: true, y: A.sightY };
  info.mount.muzzle = { y: A.tip[1], z: A.tip[2], r: 0.011 };
  info.mount.under = { y: A.gripL[1], z: A.gripL[2], len: 0.09 };
}
/* Once decoded: every cached copy of the stand-in MP5 model is dropped, the gun in hand is re-equipped, the range table rebuilt */
function efcPp19Ready() {
  const ours = (k) => EFC_PP19.keys.some((id) => k === id || k.startsWith(id + '~'));
  for (const cache of [VM.models, typeof WORLD_GUN_GEO !== 'undefined' ? WORLD_GUN_GEO : {}, typeof GRIP_SHAPES !== 'undefined' ? GRIP_SHAPES : {}, typeof PALM_GRIDS !== 'undefined' ? PALM_GRIDS : {}])
    for (const k of Object.keys(cache)) if (ours(k)) delete cache[k];
  if (VM.curDef && EFC_PP19.keys.includes(VM.curDef.id) && typeof vmEquip === 'function') vmEquip(VM.curDef);
  if (typeof efcEmit === 'function') efcEmit('pp19:ready');
}
function efcPp19Load() {
  if (EFC_PP19.state !== 'none' || !EFC_PP19.url || typeof THREE.GLTFLoader !== 'function') return;
  EFC_PP19.state = 'loading';
  new THREE.GLTFLoader().load(EFC_PP19.url, (g) => {
    try { EFC_PP19.gltf = g; EFC_PP19.parts = efcPp19Bake(g); EFC_PP19.state = 'ready'; efcPp19Ready(); }
    catch (e) { EFC_PP19.state = 'failed'; console.error('[efc] pp19: could not bake the gun', e); }
  }, undefined, (e) => { EFC_PP19.state = 'failed'; console.warn('[efc] pp19: ' + (e && e.message)); });
}

EFC_PP19.url = efcPp19Url();
if (EFC_PP19.url) {
  const base = WEAPONS.mp5;
  for (const [id, label] of [['pp19a', 'PP-19-01 (pack arms)'], ['pp19b', 'PP-19-01 (native)']]) {
    const def = {
      ...base, id, key: id, model: id, name: label, unlock: undefined, mass: 2.9, mag: 30, reserve: 150, rpm: 700, efcTest: true, lootW: 0,
      dmg: base.dmg.map((v) => Math.round(v * 0.95)), desc: 'Test gun on the range\'s new-guns table: 9 mm PP-19-01 from a third-party file.',
    };
    def.base = def; def.att = []; def.camo = null; def.slots = [];
    WEAPONS[id] = def;
    if (typeof WEAPON_ID_BY_NAME !== 'undefined') WEAPON_ID_BY_NAME[def.name] = id;
    defineGun(id, 'smg', efcPp19Build);
  }
  efcPp19Load();
}
