/* The range's new-guns table (owner, 7 Dec 2026: "an extra table, we'll use this table for newly added gun testing"): one steel cabinet
   against the right-hand wall, behind the spawn (turn round from the main table), with a yellow and black hazard edge so it reads as the
   test bench. It holds every weapon marked efcTest (18d-efc-glbguns.js: the low-poly rifles), muzzles to the wall, and nothing else (the PP-19-01 test ended on 7 Dec:
   the native variant became a regular gun, 18c-efc-pp19.js); the main table leaves them out (efcRangeWeaponKeys). Looking at one and pressing F takes it, as on the main table.
   A new test gun only needs efcTest: true on its WEAPONS entry. */
const EFC_TESTGUNS = { x0: -4.9, x1: -5.9, z0: 1.4, len: 3, step: 0.72 }; // front face (towards the range), back face, first slot end

function efcTestGunKeys() {
  if (typeof WEAPONS === 'undefined') return [];
  return Object.keys(WEAPONS).filter((k) => WEAPONS[k].efcTest && efcCall('item:def', 'w_' + k)).sort((a, b) => WEAPONS[a].name.localeCompare(WEAPONS[b].name));
}
/* the cabinet, called from efcRangeLevel: same build as the main row, mirrored, plus the hazard edge along its front top */
function efcTestTableLevel() {
  const C = EFC_TESTGUNS, T = EFC_RANGE_TINT, h = EFC_RANGE.cab.h, n = Math.max(1, Math.ceil((efcTestGunKeys().length * C.step + 0.6) / C.len));
  for (let i = 0; i < n; i++) {
    const za = C.z0 + i * C.len, zb = za + C.len - 0.02;
    box('steel', C.x1, C.x0, 0, h, za, zb, { tint: T.cab, m: 'metal' });
    box('steel', C.x1 - 0.01, C.x0 + 0.01, h - 0.02, h, za - 0.01, zb + 0.01, { tint: T.cab, collide: false });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const y0 = 0.1 + r * 0.25, dz = (zb - za) / 3;
      box('steel', C.x0, C.x0 + 0.012, y0, y0 + 0.22, za + c * dz + 0.04, za + (c + 1) * dz - 0.04, { tint: T.drawer, collide: false, ao: false });
    }
    box('steel', C.x1 + 0.02, C.x0 - 0.02, 0, 0.08, za + 0.02, zb - 0.02, { tint: T.post, collide: false });
    // hazard edge: yellow and black blocks along the front of the top
    for (let k = 0, z = za; z < zb - 0.01; k++, z += 0.15) box('steel', C.x0 + 0.002, C.x0 + 0.014, h - 0.1, h - 0.03, z, Math.min(zb, z + 0.15), { tint: k % 2 ? [0.06, 0.06, 0.06] : T.stripe, collide: false, ao: false });
  }
  C.n = n;
}
/* the guns on it, called at the end of efcRangeGunsBuild: laid like the main table's, then turned half round so the muzzles face this wall */
function efcTestGunsBuild(grp) {
  const C = EFC_TESTGUNS, keys = efcTestGunKeys(), x = (C.x0 + C.x1) / 2;
  keys.forEach((wkey, i) => {
    const z = C.z0 + 0.5 + i * C.step;
    try {
      const gun = efcRangeGunPlace({ wkey, x, z, pistol: false }), o = gun.obj;
      o.rotation.y += Math.PI; o.position.x = 2 * x - o.position.x; o.position.z = 2 * z - o.position.z; o.updateMatrixWorld(true);
      gun.kind = 'weapon'; gun.test = true; grp.add(o); gun.hit.userData.gun = gun; EFC_RANGE.guns.push(gun);
    } catch (e) { console.error('[efc] range: could not lay out test gun', wkey, e); }
  });
}
/* a gun whose file decodes after the range is built (the PP-19-01): lay the tables again (it was the stand-in model) */
efcOn('glbguns:ready', () => { if (typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.group) efcRangeGunsBuild(); });
efcOn('pp19:ready', () => { if (typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.group) efcRangeGunsBuild(); });
