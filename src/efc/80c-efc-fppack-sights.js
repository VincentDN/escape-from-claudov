/* Iron sights for the first-person packs (owner, 6 Dec 2026: "their ironsights are way off"): the pack's gun is fitted onto ours by
   its box, so its own sights sit off our sight line. When aiming, the pack is turned and moved so that its rear sight and front sight
   lie on our gun's sight line (sightX, sightY), the line the engine puts on the eye. The two sight points are vertices found once per
   fit (highest points on the gun's centre plane: front sight in the front quarter, rear sight in the middle of the gun) and followed
   every frame through their bones, so the sights stay put while the arms breathe. Scoped guns aim through their scope overlay. */
const EFC_FPSIGHT = { q: new THREE.Quaternion(), q1: new THREE.Quaternion(), v: new THREE.Vector3(), m: new THREE.Matrix4(), fwd: new THREE.Vector3(0, 0, -1), relief: 0.22 };

/* a vertex of a (skinned) mesh in the space inv maps world into */
function efcFpSightVertex(ref, inv, out) {
  const o = ref.mesh; out.fromBufferAttribute(o.geometry.attributes.position, ref.i);
  if (o.isSkinnedMesh) o.boneTransform(ref.i, out);
  return out.applyMatrix4(EFC_FPSIGHT.m.multiplyMatrices(inv, o.matrixWorld));
}

/* once per fit, with the pack placed: the front and rear sight vertices, or null */
function efcFpSightFind(P, G, m) {
  const meshes = G.fitSkip ? P.gunMeshes.filter((o) => !G.fitSkip.test(o.name + ' ' + (o.material && o.material.name))) : P.gunMeshes;
  VM.holder.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(VM.holder.matrixWorld).invert(), v = new THREE.Vector3(), pts = [];
  for (const o of meshes) {
    if (o.isSkinnedMesh) o.skeleton.update();
    const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(o.geometry.attributes.position, i); if (o.isSkinnedMesh) o.boneTransform(i, v); v.applyMatrix4(M); pts.push([o, i, v.x, v.y, v.z]); }
  }
  if (pts.length < 20) return null;
  let z0 = Infinity, z1 = -Infinity, xs = 0; for (const p of pts) { z0 = Math.min(z0, p[4]); z1 = Math.max(z1, p[4]); xs += p[2]; }
  const cx = xs / pts.length, len = z1 - z0, half = 0.006; // the gun's centre plane, 6 mm either side
  const top = (from, to) => { let b = null; for (const p of pts) { const f = (p[4] - z0) / len; if (f < from || f > to || Math.abs(p[2] - cx) > half) continue; if (!b || p[3] > b[3]) b = p; } return b; };
  const F = top(0, 0.25), R = top(0.4, 0.67); // muzzle at z0 (barrel along -z); the stock (rear third) is left out
  if (!F || !R) return null;
  P.sightDbg = { z: [z0, z1].map((v) => +v.toFixed(3)), cx: +cx.toFixed(3), F: F.slice(2).map((v) => +v.toFixed(3)), R: R.slice(2).map((v) => +v.toFixed(3)), Fm: F[0].name, Rm: R[0].name, n: pts.length };
  return { F: { mesh: F[0], i: F[1] }, R: { mesh: R[0], i: R[1] } };
}

/* every frame after the pack is placed: aimed (a = 0..1), its sight line onto ours */
function efcFpSightAlign(P, G, m, a) {
  if (a < 0.001 || !m || m.sightY === undefined || (VM.curDef && VM.curDef.scope)) return;
  if (P.sight === undefined || P.sightGun !== m) { P.sightGun = m; P.sight = efcFpSightFind(P, G, m); }
  if (!P.sight) return;
  const S = EFC_FPSIGHT;
  VM.holder.updateMatrixWorld(true); // our gun and the pack, this frame
  const inv = new THREE.Matrix4().copy(VM.holder.matrixWorld).invert();
  const F = efcFpSightVertex(P.sight.F, inv, new THREE.Vector3()), R = efcFpSightVertex(P.sight.R, inv, new THREE.Vector3());
  // our sight line in holder space: through (sightX, sightY) of our gun, along its barrel
  const g2h = new THREE.Matrix4().multiplyMatrices(inv, m.group.matrixWorld);
  const o0 = new THREE.Vector3(m.sightX || 0, m.sightY, 0).applyMatrix4(g2h), o1 = new THREE.Vector3(m.sightX || 0, m.sightY, -1).applyMatrix4(g2h);
  const want = o1.clone().sub(o0).normalize(), have = F.clone().sub(R).normalize();
  if (G.sightRear === false) have.copy(want); // shotguns: a bead and the barrel, no rear sight (the line is the barrel's, as fitted)
  S.q.setFromUnitVectors(have, want); S.q1.identity().slerp(S.q, a); // turn about the rear sight
  P.root.position.sub(R).applyQuaternion(S.q1).add(R); P.root.quaternion.premultiply(S.q1);
  F.sub(R).applyQuaternion(S.q1).add(R);
  // then slide it across (not along) the line until the front sight is on it
  const d = F.clone().sub(o0), off = d.sub(want.clone().multiplyScalar(d.dot(want)));
  P.root.position.addScaledVector(off, -a);
  // eye relief: the rear sight (bead for shotguns) no nearer the eye than EFC_FPSIGHT.relief, else the receiver fills the view
  vmCamera.updateMatrixWorld(); const eye = new THREE.Vector3().setFromMatrixPosition(vmCamera.matrixWorld).applyMatrix4(inv);
  const near = (G.sightRear === false ? F : R).clone().addScaledVector(off, -a), ahead = near.sub(eye).dot(want), need = G.sightRelief || EFC_FPSIGHT.relief;
  if (ahead < need) P.root.position.addScaledVector(want, (need - ahead) * a);
  P.root.updateMatrixWorld(true);
}
