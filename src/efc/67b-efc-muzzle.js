/* C38 (BD-27, step S3): the player's shot effects start at the drawn barrel tip. The viewmodel lives in its own scene with its own
   camera and field of view (vmScene, vmCamera), so its muzzle (info.muzzle, moved by a fitted suppressor or brake) is projected to the
   screen with vmCamera and put back into the world on the same screen point, at the same distance from the eye. Flash, smoke, embers,
   light pulse and tracer then sit on the tip at the hip and in aim, whatever the gun. The barrel axis is mapped the same way, so
   embers and smoke push along the barrel. Plan: docs/plans/2026-12-07-sights-muzzle-tracers.md. */
const EFC_MUZZLE = { dir: new THREE.Vector3(0, 0, -1), at: -1, pos: new THREE.Vector3(), used: 0, fallback: 0 };
const _efcMzA = new THREE.Vector3(), _efcMzB = new THREE.Vector3(), _efcMzC = new THREE.Vector3();

/* A point of the viewmodel scene to the world point drawn on the same pixel, at the same distance from the eye (null behind the eye) */
function efcVmToWorld(pv, out) {
  vmCamera.updateMatrixWorld(); camera.updateMatrixWorld();
  const v = _efcMzA.copy(pv).applyMatrix4(vmCamera.matrixWorldInverse), z = -v.z;
  if (!(z > 0.001)) return null;
  const tv = Math.tan(vmCamera.getEffectiveFOV() * Math.PI / 360), tw = Math.tan(camera.getEffectiveFOV() * Math.PI / 360);
  const nx = v.x / (z * tv * vmCamera.aspect), ny = v.y / (z * tv);
  return out.set(nx * z * tw * camera.aspect, ny * z * tw, -z).applyMatrix4(camera.matrixWorld);
}

/* Is the first-person gun on screen (not lowered, slung, hidden by a vehicle or a dead player)? */
function efcVmShown() {
  return typeof VM !== 'undefined' && !!VM && !!VM.cur && !!VM.cur.muzzle && VM.holder && VM.holder.visible !== false && VM.root && VM.root.visible !== false && VM.cur.group.parent === VM.holder;
}

/* The player's muzzle in the world (into out), and the barrel axis in EFC_MUZZLE.dir; null when no viewmodel is drawn */
function efcPlayerMuzzle(out) {
  if (!efcVmShown()) { EFC_MUZZLE.fallback++; return null; }
  const mz = VM.cur.muzzle;
  mz.updateWorldMatrix(true, false);
  const p = mz.getWorldPosition(_efcMzB);
  const ahead = _efcMzC.set(0, 0, -0.3).applyMatrix4(mz.matrixWorld); // barrel is -z in the gun's frame
  const tip = efcVmToWorld(p, out); if (!tip) { EFC_MUZZLE.fallback++; return null; }
  const fw = efcVmToWorld(ahead, _efcMzB);
  if (fw) EFC_MUZZLE.dir.subVectors(fw, tip).normalize(); else camFwd(EFC_MUZZLE.dir);
  EFC_MUZZLE.pos.copy(tip); EFC_MUZZLE.at = typeof MATCH !== 'undefined' ? MATCH.time : 0; EFC_MUZZLE.used++;
  return tip;
}

/* Barrel axis of the shot just fired (the aim direction f when the muzzle was not mapped this frame) */
function efcMuzzleDir(f) {
  return typeof MATCH !== 'undefined' && EFC_MUZZLE.at === MATCH.time ? EFC_MUZZLE.dir : f;
}
