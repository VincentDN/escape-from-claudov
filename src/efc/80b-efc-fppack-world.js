/* World models from the first-person packs (owner, 6 Dec 2026: "make sure their world models match the new models"): once a pack
   (80-efc-fppack.js) has loaded, buildWorldGun gives its gun, frozen at the idle pose and textured, instead of our procedural one, for
   every place that uses it: the range table, other soldiers, guns on the ground, inventory pictures. It is turned and scaled onto our
   own model's box (barrel, size, centre), so hands, muzzle and table placement stay where they were. Before a pack is ready, or with the
   setting off, the procedural model is used; the range table swaps its guns in when their pack arrives. */
const EFC_FPPACK_WORLD = { cache: new Map() }; // model id -> { parts: [{ geo, mat }], s, p, q } in our model's frame

/* baked, static copies of the pack gun's meshes in our model's frame, or null */
function efcFpPackWorldParts(model, ours) {
  if (Settings.efcFpPack === false) return null;
  const G = EFC_FPPACK.guns[model], P = G && EFC_FPPACK.packs[G.file];
  if (!P || P.state !== 'ready') return null;
  let W = EFC_FPPACK_WORLD.cache.get(model); if (W) return W;
  const vis = P.root.visible, par = P.root.parent, fit = P.fit; if (par) par.remove(P.root);
  try { W = efcFpPackWorldBake(P, G, ours); } finally { // the first-person fit is kept; bones are re-posed in the holder so no frame is drawn from the detached measuring pose
    if (par) { par.add(P.root); par.updateMatrixWorld(true); P.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.update(); }); }
    P.root.visible = vis; P.fit = fit;
  }
  EFC_FPPACK_WORLD.cache.set(model, W);
  return W;
}
function efcFpPackWorldBake(P, G, ours) {
  const { box, rotInv, F } = efcFpPackGunFrame(P, G);
  const ob = new THREE.Box3().setFromObject(ours, true), ps = box.getSize(new V3()), os = ob.getSize(new V3());
  const s = (Math.max(os.x, os.z) / Math.max(1e-6, ps.z)) * (F.s || 1) / (F.s || 1); // world: true length, without the first-person tweak
  // our world model's barrel runs along z or x (the range reads it from the muzzle); the turned pack's runs along -z
  const turn = new THREE.Matrix4(); if (os.x > os.z) turn.makeRotationY(Math.PI / 2);
  const pc = box.getCenter(new V3()).applyMatrix4(new THREE.Matrix4().makeScale(s, s, s)).applyMatrix4(turn), oc = ob.getCenter(new V3());
  const M = new THREE.Matrix4().makeTranslation(oc.x - pc.x, oc.y - pc.y, oc.z - pc.z).multiply(turn).multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(rotInv);
  const parts = [];
  for (const o of P.gunMeshes) {
    if (G.fitSkip && G.fitSkip.test(o.name + ' ' + (o.material && o.material.name))) continue;
    const src = o.geometry, pos = src.attributes.position, geo = new THREE.BufferGeometry(), out = new Float32Array(pos.count * 3), v = new V3();
    const Mo = new THREE.Matrix4().multiplyMatrices(M, o.matrixWorld);
    if (o.isSkinnedMesh) o.skeleton.update();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.boneTransform(i, v); v.applyMatrix4(Mo); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
    if (src.attributes.uv) geo.setAttribute('uv', src.attributes.uv);
    if (src.index) geo.setIndex(src.index);
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    const mat = o.material.clone(); mat.skinning = false;
    parts.push({ geo, mat });
  }
  return { parts };
}

/* buildWorldGun with the pack's gun when there is one */
const _efcWorldGun0 = buildWorldGun;
buildWorldGun = function (key) {
  const G0 = _efcWorldGun0(key), model = gunSpec(key).model;
  if (!EFC_FPPACK.guns[model]) return G0;
  let W = null; try { W = efcFpPackWorldParts(model, G0.group); } catch (e) { console.warn('fppack world ' + model + ': ' + e.message); }
  if (!W) return G0;
  const out = new THREE.Group();
  for (const { geo, mat } of W.parts) for (const lv of ['hi', 'lo']) {
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = lv === 'lo'; mesh.userData.noPrepass = true; mesh.userData.gunLod = lv; out.add(mesh);
  }
  setGunLod(out, false);
  return { group: out, muzzle: G0.muzzle, kind: G0.kind, magParts: [], efcPack: true };
};

/* the range table: guns laid before their pack arrived are swapped for the pack's */
efcOn('fppack:ready', (P) => {
  if (typeof EFC_RANGE === 'undefined' || !EFC_RANGE.active || !P.G) return;
  const ids = Object.keys(EFC_FPPACK.guns).filter((k) => EFC_FPPACK.guns[k] === P.G);
  for (const s of efcRangeSlots().slots) {
    if (!ids.includes(WEAPONS[s.wkey] && WEAPONS[s.wkey].model)) continue;
    const i = EFC_RANGE.guns.findIndex((g) => g.kind === 'weapon' && g.wkey === s.wkey); if (i < 0) continue;
    const old = EFC_RANGE.guns[i], parent = old.obj.parent; if (!parent) continue;
    try {
      const gun = efcRangeGunPlace(s); gun.kind = 'weapon'; gun.hit.userData.gun = gun;
      parent.remove(old.obj); parent.add(gun.obj); EFC_RANGE.guns[i] = gun;
      if (EFC_RANGE.hover === old) EFC_RANGE.hover = null;
    } catch (e) { console.warn('fppack range ' + s.wkey + ': ' + e.message); }
  }
});
