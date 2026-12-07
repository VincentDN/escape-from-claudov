/* C38 (BD-27, steps S1 and S2): sights that hit where they point. EFC_SIGHT_CAL (18e, measured from depth renders by
   tools/dev/efc/sight-calibrate.mjs) replaces each gun's hand-typed sight height: in aim the rear sight centre sits on the eye and the
   front post tip on the screen centre, within 1 px at 1080p. In aim the shot then follows the drawn front post (owner decision D1,
   7 Dec 2026): sway, breathing and the gun's kick move the post, and the bullet goes where the post is, not to a hidden crosshair.
   Optics and guns not in the table keep their own numbers and the camera direction. Plan: docs/plans/2026-12-07-sights-muzzle-tracers.md. */
const EFC_SIGHTCAL = { off: false, follow: 1, used: 0 };
const _efcScA = new THREE.Vector3(), _efcScB = new THREE.Vector3();

/* Called once per built viewmodel (vmEquip): a gun fitted with an optic keeps the optic's own line */
function efcSightCalApply(m, key) {
  const c = !EFC_SIGHTCAL.off && EFC_SIGHT_CAL[key];
  if (!c || !m || m.efcCal) return false;
  m.efcCal0 = { x: m.sightX || 0, y: m.sightY, z: m.adsZ };
  m.sightX = c.x; m.sightY = c.y; m.adsZ = c.z;
  m.efcCal = { rx: c.rx, ry: c.ry, rear: new THREE.Vector3(...c.rear), post: new THREE.Vector3(...c.post) };
  return true;
}

/* In aim, turn the shot direction f toward the drawn front post tip (blended by the aim amount) */
function efcAimDir(f, ads) {
  if (!(ads > 0) || !EFC_SIGHTCAL.follow || typeof efcVmShown !== 'function' || !efcVmShown()) return f;
  const m = VM.cur; if (!m.efcCal) return f;
  m.group.updateWorldMatrix(true, false);
  const p = efcVmToWorld(m.group.localToWorld(_efcScA.copy(m.efcCal.post)), _efcScB);
  if (!p) return f;
  const d = p.sub(camera.position).normalize();
  f.lerp(d, Math.min(1, ads) * EFC_SIGHTCAL.follow).normalize();
  EFC_SIGHTCAL.used++;
  return f;
}
