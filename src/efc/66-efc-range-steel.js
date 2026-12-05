/* Escape From Claudov C28-4: the range's steel plates answer a hit. Each plate is its own mesh, hinged at its bottom edge on the post:
   a hit knocks it back (harder for big rounds) and it rocks back on a damped spring, it rings with the inharmonic modes of a steel
   plate (lower for the big ones), placed where it hangs and late by the speed of sound, and a white hit marker flashes on the plate
   at the hit point for a moment. The world keeps an invisible collision box per plate, so rounds stop on it as before.
   Hooked from impactFx (src/04-fx.js). Range only. */
const EFC_STEEL = { plates: [], marks: [], log: null, mat: null, tex: null };

/* Called while the level is built (efcRangeTargets): the collision box now, the mesh after the map is up */
function efcSteelAdd(x, y, z, w, h, d, tint) {
  box('steel', x - w / 2, x + w / 2, y, y + h, z, z + d, { m: 'metal', skip: 'xXyYzZ' });
  EFC_STEEL.plates.push({ x, y, z, w, h, d, tint, a: 0, v: 0, mesh: null, hits: 0 });
}
function efcSteelBuild(root) {
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0.5); // hinge on the bottom front edge
  for (const P of EFC_STEEL.plates) {
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.tint[0], P.tint[1], P.tint[2]), metalness: 0.55, roughness: 0.5 });
    const m = new THREE.Mesh(geo, mat); m.scale.set(P.w, P.h, P.d); m.position.set(P.x, P.y, P.z);
    m.castShadow = true; m.receiveShadow = true; P.mesh = m; P.a = 0; P.v = 0; root.add(m);
  }
}
function efcSteelClear() { EFC_STEEL.plates = []; for (const k of EFC_STEEL.marks) k.s.parent && k.s.parent.remove(k.s); EFC_STEEL.marks = []; }
/* The plate a world hit landed on, if any */
function efcSteelAt(p) {
  const e = 0.06;
  return EFC_STEEL.plates.find((P) => p.x > P.x - P.w / 2 - e && p.x < P.x + P.w / 2 + e && p.y > P.y - e && p.y < P.y + P.h + e && p.z > P.z - e && p.z < P.z + P.d + e) || null;
}
/* Ring: five plate modes, decays of 0.5 to 1.6 s, the base note from the plate's size (30 cm plate about 900 Hz, 60 by 90 cm about 330 Hz) */
function efcSteelRing(P, p, big) {
  if (typeof AU === 'undefined' || !AU.ready) return false;
  const area = P.w * P.h, f0 = 290 / Math.sqrt(area / 0.36) * 1.1, d = p.distanceTo ? p.distanceTo(camera.position) : 10;
  const t = AU.ctx.currentTime + Math.min(d / 343, 0.2), out = auOut(new V3(p.x, p.y, p.z), 0.25, big ? 1.2 : 0.9, 1.0, 8);
  const modes = [[1, 1, 1.6], [1.59, 0.55, 1.2], [2.14, 0.4, 0.9], [2.65, 0.3, 0.7], [3.6, 0.2, 0.5]];
  for (const [r, g, dec] of modes) {
    const o = AU.ctx.createOscillator(), v = AU.ctx.createGain();
    o.type = 'sine'; o.frequency.value = f0 * r * (0.99 + Math.random() * 0.02);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.16 * g, t + 0.002); v.gain.exponentialRampToValueAtTime(0.0005, t + dec);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + dec + 0.05);
  }
  return true;
}
function efcSteelMarkTex() {
  if (EFC_STEEL.tex) return EFC_STEEL.tex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
  for (const [a, b, e, f] of [[12, 12, 26, 26], [52, 12, 38, 26], [12, 52, 26, 38], [52, 52, 38, 38]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(e, f); g.stroke(); }
  return (EFC_STEEL.tex = new THREE.CanvasTexture(c));
}
function efcSteelMark(p) {
  if (typeof THREE === 'undefined' || !MAPL.root) return;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: efcSteelMarkTex(), depthTest: false, transparent: true, sizeAttenuation: false }));
  s.scale.set(0.035, 0.035, 1); s.position.set(p.x, p.y, p.z - 0.05); s.renderOrder = 999; MAPL.root.add(s);
  EFC_STEEL.marks.push({ s, t: 0 });
}
/* impactFx hook: knock the plate, ring it, mark it */
function efcSteelHit(p, n, m, big) {
  if (!EFC_RANGE.active || !EFC_STEEL.plates.length) return false;
  const P = efcSteelAt(p); if (!P) return false;
  P.hits++; P.v += (big ? 9 : 5) / Math.max(0.3, P.w * P.h * 4); // small plates jump further
  const rang = efcSteelRing(P, p, big); efcSteelMark(p);
  if (EFC_STEEL.log) EFC_STEEL.log.push({ x: P.x, z: P.z, rang, big: !!big });
  return true;
}
/* Spring back: about 1.5 Hz, half the swing gone in 0.4 s; never past 25 degrees back or 4 forward (the post stops it) */
function efcSteelStep(dt) {
  for (const P of EFC_STEEL.plates) {
    if (!P.mesh || (P.a === 0 && P.v === 0)) continue;
    P.v += (-90 * P.a - 3.5 * P.v) * dt; P.a += P.v * dt;
    if (P.a > 0.44) { P.a = 0.44; P.v = -Math.abs(P.v) * 0.3; }
    if (P.a < -0.07) { P.a = -0.07; P.v = Math.abs(P.v) * 0.3; }
    if (Math.abs(P.a) < 1e-4 && Math.abs(P.v) < 1e-3) { P.a = 0; P.v = 0; }
    P.mesh.rotation.x = P.a; // +x rotation tips the top away from the line (+z)
  }
  for (let i = EFC_STEEL.marks.length - 1; i >= 0; i--) {
    const k = EFC_STEEL.marks[i]; k.t += dt; k.s.material.opacity = Math.max(0, 1 - k.t / 0.35);
    if (k.t >= 0.35) { k.s.parent && k.s.parent.remove(k.s); k.s.material.dispose(); EFC_STEEL.marks.splice(i, 1); }
  }
}
efcOn('tick', (dt) => { if (EFC_RANGE.active) efcSteelStep(dt); });
