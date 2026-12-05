/* C25-3d (V4R drill): the reflex sight's reticle trails its housing slightly while aiming. In V4R the dot lags the sight a few
   pixels in the walk loop and on turns; a collimated dot sits at infinity, so it follows the gun's aim, not every jolt of the
   housing. Each frame the dot's direction from the eye is low-passed and the dot is drawn at the smoothed direction, the gap
   capped at EFC_RETICLE_LAG.max radians so it never leaves the window. Red dot and holographic sights only (info.dot without a
   magnified ocular); scaled by the aim blend. Raids only. Setting (Game): "Reticle lag while aiming". */
Settings.efcReticleLag ??= true;
const EFC_RETICLE_LAG = { rate: 16, max: 0.0035, sx: null, sy: null, dot: null, off: [0, 0] };
const _efcRlP = new THREE.Vector3(), _efcRlA = new THREE.Vector3(), _efcRlB = new THREE.Vector3(), _efcRlQ = new THREE.Quaternion();

/* Pure: one smoothing step of the aim direction (ax, ay in rad); returns the smoothed direction and the capped lag gap */
function efcReticleLagStep(S, ax, ay, dt) {
  if (S.sx === null || dt > 0.2) { S.sx = ax; S.sy = ay; }
  const k = 1 - Math.exp(-S.rate * dt);
  S.sx += (ax - S.sx) * k; S.sy += (ay - S.sy) * k;
  const gx = S.sx - ax, gy = S.sy - ay, l = Math.hypot(gx, gy), c = l > S.max ? S.max / l : 1;
  return [gx * c || 0, gy * c || 0];
}

function efcReticleLagReset() {
  const L = EFC_RETICLE_LAG;
  if (L.dot && L.dot.userData.efcRest) L.dot.position.copy(L.dot.userData.efcRest);
  L.dot = null; L.sx = L.sy = null; L.off = [0, 0];
}

/* Called at the end of updateViewmodel (src/06-weapons.js) */
function efcReticleLag(dt) {
  const L = EFC_RETICLE_LAG, m = VM.cur, dot = m && !m.ocular ? m.dot : null;
  if (dot !== L.dot) efcReticleLagReset();
  if (!dot || Settings.efcReticleLag === false || !efcRaidLive() || VM.ads < 0.05) { if (L.dot) efcReticleLagReset(); return; }
  L.dot = dot;
  const rest = dot.userData.efcRest || (dot.userData.efcRest = dot.position.clone());
  dot.position.copy(rest);
  VM.root.updateMatrixWorld(true); vmCamera.updateMatrixWorld();
  dot.getWorldPosition(_efcRlP);
  _efcRlA.copy(_efcRlP).applyMatrix4(vmCamera.matrixWorldInverse); // camera space, the eye looks down -z
  const depth = Math.max(0.02, -_efcRlA.z), g = efcReticleLagStep(L, _efcRlA.x / depth, _efcRlA.y / depth, dt), a = clamp(VM.ads, 0, 1);
  L.off = [g[0] * a, g[1] * a];
  // the gap, as a camera-space shift at the dot's depth, into the dot's parent space
  _efcRlB.set(L.off[0] * depth, L.off[1] * depth, 0).applyQuaternion(vmCamera.getWorldQuaternion(_efcRlQ)).add(_efcRlP);
  dot.parent.worldToLocal(_efcRlB); dot.parent.worldToLocal(_efcRlP);
  dot.position.add(_efcRlB.sub(_efcRlP));
}
efcOn('raid:over', efcReticleLagReset);
