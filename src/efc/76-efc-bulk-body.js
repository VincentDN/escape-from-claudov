/* Heavier soldier build (owner ask, 5 December 2026): an outfit can set SKINS[id].bulk to make its soldier look beefier and
   tougher (thicker arms, legs, neck and torso) without touching the skeleton. Only the bind-pose vertices move: each vertex
   is pushed out from the axis of the bones that carry it (torso: the vertical trunk axis; limbs: the rest-pose joint segment),
   blended by its own skin weights. Bones, rest pose, poses, baked clips, IK targets, hand shapes, weapon grips and hit volumes
   stay exactly as they were. Hands, boots and feet keep their size, and the forearm and shin taper back to 1 at the
   wrist and the boot so gloves and boots still fit.
   head: the head and everything on it (helmet, glasses, mask) scale uniformly from just under the chin, so it grows up and out
   and stays on the neck (owner ask: 15% bigger to match the frame). The head hit sphere is unchanged.
   bulk: { torso: [x, z], pelvis: [x, z], head, neck, upperArm, foreArm, thigh, shin } (radial scale factors; 1 = unchanged). */
const EFC_BULK_HEAVY = { torso: [1.22, 1.17], pelvis: [1.1, 1.08], head: 1.15, neck: 1.35, upperArm: 1.48, foreArm: 1.36, thigh: 1.28, shin: 1.18 };
// Owner sign-off 5 Dec 2026: every outfit the slice can show (base outfits worn by bots and scavengers, challenge outfits the player can wear)
for (const id of SKIN_IDS.concat(SKIN_DEFI, SKIN_UNIQUE.map((u) => u.id || u))) if (SKINS[id]) SKINS[id].bulk = EFC_BULK_HEAVY;

const efcSoldierGeometryBase = soldierGeometry;
// eslint-disable-next-line no-global-assign
soldierGeometry = function (skin, lod) {
  const geo = efcSoldierGeometryBase(skin, lod), bulk = SKINS[skin] && SKINS[skin].bulk;
  if (bulk && !geo.userData.efcBulk) { efcBulkInflate(geo, bulk); geo.userData.efcBulk = true; }
  return geo;
};

/* Closest point to p on the line a-b (not clamped, so the shoulder dome and the hip grow sideways, not up), into out; returns its
   parameter t clamped to the segment (0 at a, 1 at b) for the taper */
const _efcBulkAB = new V3(), _efcBulkAP = new V3();
function efcBulkSeg(p, a, b, out) {
  const ab = _efcBulkAB.subVectors(b, a), t = ab.dot(_efcBulkAP.subVectors(p, a)) / ab.lengthSq();
  out.copy(a).addScaledVector(ab, t);
  return Math.max(0, Math.min(1, t));
}

/* Pushes the rest-pose vertices of a soldier geometry out from their bones' axes, weighted by their skin weights */
function efcBulkInflate(geo, bulk) {
  const J = soldierRest().J, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const tr = bulk.torso || [1, 1], pv = bulk.pelvis || [1, 1], seg = {};
  for (const sx of [-1, 1]) {
    const b = SIDE_B(sx);
    for (const k of [b.ua, b.el]) seg[k] = { a: J[b.jSh], b: J[b.jEl], k: bulk.upperArm || 1 };
    for (const k of [b.fa, b.tw]) seg[k] = { a: J[b.jEl], b: J[b.jHa], k: bulk.foreArm || 1, taper: [0.55, 1] }; // full size near the elbow, back to 1 at the wrist
    for (const k of [b.th, b.hp]) seg[k] = { a: J[b.jHi], b: J[b.jKn], k: bulk.thigh || 1 };
    for (const k of [b.kn, b.sh, b.shh]) seg[k] = { a: J[b.jKn], b: J[b.jFt], k: bulk.shin || 1, taper: [0.35, 0.72] }; // back to 1 at the boot collar
  }
  const headPivot = J[J_HEAD].clone().add(new V3(0, -0.1, 0.005)), kh = bulk.head || 1;
  seg[SB.NEC] = { a: J[J_CHE], b: J[J_HEAD], k: bulk.neck || 1, taper: [0.45, 0.8] };
  const p = new V3(), d = new V3(), c = new V3(), out = new V3();
  for (let v = 0; v < pos.count; v++) {
    p.fromBufferAttribute(pos, v); d.set(0, 0, 0);
    for (let j = 0; j < 4; j++) {
      const w = sw.array[v * 4 + j], bone = si.array[v * 4 + j];
      if (w <= 0) continue;
      if (bone === SB.PEL || bone === SB.SPI || bone === SB.CHE) {
        // trunk: around the vertical axis through the chest joint; the waist grows less than the chest and back
        const [kx, kz] = bone === SB.PEL ? pv : bone === SB.SPI ? [(pv[0] + tr[0]) / 2, (pv[1] + tr[1]) / 2] : tr;
        d.x += w * (kx - 1) * p.x; d.z += w * (kz - 1) * (p.z - J[J_CHE].z);
        continue;
      }
      if (bone === SB.HEA) { d.addScaledVector(out.subVectors(p, headPivot), w * (kh - 1)); continue; }
      const s = seg[bone]; if (!s) continue; // hands, head, feet, toes: unchanged
      const t = efcBulkSeg(p, s.a, s.b, c);
      let k = s.k;
      if (s.taper) k = 1 + (k - 1) * (1 - smoothstep(s.taper[0], s.taper[1], t));
      d.addScaledVector(out.subVectors(p, c), w * (k - 1));
    }
    pos.setXYZ(v, p.x + d.x, p.y + d.y, p.z + d.z);
  }
  pos.needsUpdate = true;
}
