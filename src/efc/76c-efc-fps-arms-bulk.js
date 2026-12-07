/* Thicker first-person arms (owner, 7 Dec 2026: "bulk up the fps arms, they feel thin"). The sleeve and the glove cuff of each
   viewmodel arm are pushed out from the arm's rest-pose axis (shoulder-elbow, elbow-wrist) once, when their geometry is first
   built: the upper arm and most of the forearm 1.3x, tapering to 1.1x at the wrist so the cuff still meets the unchanged glove.
   Bones, rest pose, IK, hand shapes and weapon grips are untouched. Same approach as the soldiers' heavy build (76-efc-bulk-body.js). */
const EFC_FPS_ARM_BULK = { upper: 1.3, fore: 1.3, wrist: 1.1, taper: [0.6, 1] };

const efcArmGeometryBase = armGeometry;
// eslint-disable-next-line no-global-assign
armGeometry = function (side, rest) {
  const G = efcArmGeometryBase(side, rest);
  if (!G.efcBulk) { efcFpsArmInflate(G.sleeve); efcFpsArmInflate(G.cuff); G.efcBulk = true; }
  return G;
};

/* Pushes every vertex out from the nearer of the two rest-pose arm segments (the construction pose of makeArm) */
function efcFpsArmInflate(geo) {
  const K = EFC_FPS_ARM_BULK, S = new V3(0, 0, 0), E = new V3(0, 0, -ARM_LU);
  const W = E.clone().add(new V3(0, -Math.sin(0.35), -Math.cos(0.35)).multiplyScalar(ARM_LF));
  const pos = geo.attributes.position, p = new V3(), cu = new V3(), cf = new V3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const tu = efcBulkSeg(p, S, E, cu), tf = efcBulkSeg(p, E, W, cf);
    const onFore = tf > 0 && (tu >= 1 || p.distanceToSquared(cf) < p.distanceToSquared(cu));
    const c = onFore ? cf : cu;
    const s = smoothstep(K.taper[0], K.taper[1], tf);
    const k = onFore ? K.fore + (K.wrist - K.fore) * s : K.upper;
    p.sub(c).multiplyScalar(k).add(c);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}
