/* C38 (BD-27, step S4): bullet tracers that read. Owner, 7 Dec 2026: "add nicely visible tracers to bullets"; decisions the same day:
   a tracer every 4th round (3 for light machine guns, 5 for SMGs, none for pistols, shotguns and suppressed guns; d.tracerEvery
   overrides), red-orange for our side and green for the Wardens and anyone else, and a slowed visual speed of 400 m/s so the eye can
   follow it (the hit itself stays instant). Each tracer is a white-hot head with a soft halo and a fading trail, kept at a constant
   screen width so far tracers stay visible and near ones stay thin; it burns out into the impact. Replaces the engine's FX.tracers
   drawing for every caller (bots, net, killcam, helicopter, mecha) by patching the Tracers class. Settings, Video: "Bullet tracers".
   Plan: docs/plans/2026-12-07-sights-muzzle-tracers.md. */
Settings.efcTracers ??= true;
const EFC_TRACER = {
  max: 128, speed: 400, head: 2.4, trail: 18, skip: 1.2, // m/s visual; head and trail length (m); first metres hidden (never a laser from the eye)
  px: 5, halo: 4, haloA: 0.5, minW: 0.005, bright: 2.2, trailA: 0.7,
  col: { us: [1.0, 0.22, 0.03], them: [0.08, 1.0, 0.16] }, hot: [1.0, 0.93, 0.7],
  every: { def: 4, lmg: 3, smg: 5 }, list: [], mesh: null, log: { made: 0, us: 0, them: 0 },
};
const _efcTrA = new THREE.Vector3(), _efcTrB = new THREE.Vector3(), _efcTrS = new THREE.Vector3(), _efcTrV = new THREE.Vector3();

function efcTracersOn() { return Settings.efcTracers !== false; }

/* Tracer every Nth round for this gun (0 = never) */
function efcTracerEvery(d) {
  if (!d || d.silent || d.pellets) return 0;
  if (d.tracerEvery != null) return d.tracerEvery;
  if (d.cat === 'pistol' || d.cat === 'shotgun' || d.pump) return 0;
  if (d.bipod || /rpk|bren|lmg|m249|pkm|chauchat/i.test(d.id || '')) return EFC_TRACER.every.lmg;
  if (d.cat === 'smg') return EFC_TRACER.every.smg;
  return EFC_TRACER.every.def;
}
/* Is this shot a tracer round? The shooter's own shot counter decides, so every client agrees */
function efcTracerRound(ent, d) {
  const n = efcTracerEvery(d); if (!n || !efcTracersOn()) return false;
  return ((ent.arms ? ent.arms.shots : 0) % n) === 0;
}
function efcTracerNetRound(e, shots) {
  const n = efcTracerEvery(e.weapon); return !!n && efcTracersOn() && shots % n === 0;
}
/* Our side (the local player's team) burns red-orange, everyone else green */
function efcTracerSide(who) {
  const me = typeof PL !== 'undefined' && PL && PL.ent;
  return who && me && (who === me || (who.team != null && who.team === me.team)) ? 'us' : 'them';
}

function efcTracerMesh() {
  const T = EFC_TRACER; if (T.mesh && T.mesh.parent === scene) return T.mesh;
  const q = T.max * 3, g = new THREE.BufferGeometry(), idx = new Uint32Array(q * 6), uv = new Float32Array(q * 8);
  for (let i = 0; i < q; i++) { idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); uv.set([0, 0, 0, 1, 1, 0, 1, 1], i * 8); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q * 12), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q * 12), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
  // soft edge across the ribbon: a small gradient texture times the vertex colours (a basic material, drawn like the C25 streaks)
  const n = 32, px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const e = 1 - Math.abs((i + 0.5) / n * 2 - 1), v = Math.round(255 * e * e); px.set([v, v, v, 255], i * 4); }
  const tex = new THREE.DataTexture(px, 1, n); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, toneMapped: false });
  T.mesh = new THREE.Mesh(g, mat); T.mesh.frustumCulled = false; T.mesh.renderOrder = 4; T.mesh.name = 'efcTracers';
  scene.add(T.mesh); return T.mesh;
}

/* World half-width for a screen width in pixels at point p */
function efcTrW(p, px) {
  const dist = p.distanceTo(camera.position), h = (typeof renderer !== 'undefined' && renderer.domElement.height) || innerHeight || 1080;
  return Math.max(EFC_TRACER.minW, px * dist * 2 * Math.tan(camera.getEffectiveFOV() * Math.PI / 360) / h * 0.5);
}

/* One camera-facing quad from A to B: half-widths wA, wB, colours cA, cB (already scaled by opacity) */
function efcTrQuad(P, C, k, A, B, wA, wB, cA, cB) {
  _efcTrV.subVectors(A, B); _efcTrS.subVectors(B, camera.position).cross(_efcTrV);
  const sl = _efcTrS.length(); if (sl < 1e-9) return k; _efcTrS.multiplyScalar(1 / sl);
  const o = k * 12, s = _efcTrS;
  P[o] = A.x - s.x * wA; P[o + 1] = A.y - s.y * wA; P[o + 2] = A.z - s.z * wA; P[o + 3] = A.x + s.x * wA; P[o + 4] = A.y + s.y * wA; P[o + 5] = A.z + s.z * wA;
  P[o + 6] = B.x - s.x * wB; P[o + 7] = B.y - s.y * wB; P[o + 8] = B.z - s.z * wB; P[o + 9] = B.x + s.x * wB; P[o + 10] = B.y + s.y * wB; P[o + 11] = B.z + s.z * wB;
  C.set(cA, o); C.set(cA, o + 3); C.set(cB, o + 6); C.set(cB, o + 9);
  return k + 1;
}

function efcTracerAdd(a, b, who) {
  if (!efcTracersOn() || typeof scene === 'undefined') return;
  const T = EFC_TRACER, d = a.distanceTo(b); if (d < T.skip + 0.5) return;
  if (T.list.length >= T.max) T.list.shift();
  const side = efcTracerSide(who);
  T.list.push({ a: a.clone(), dir: new THREE.Vector3().subVectors(b, a).normalize(), d, t: T.skip, side });
  T.log.made++; T.log[side]++;
}

function efcTracerUpdate(dt) {
  const T = EFC_TRACER; if (!T.mesh && !T.list.length) return;
  const mesh = efcTracerMesh(), pa = mesh.geometry.attributes.position, ca = mesh.geometry.attributes.color, P = pa.array, C = ca.array;
  let k = 0;
  T.list = T.list.filter((tr) => { tr.t += dt * T.speed; return tr.t - T.trail < tr.d; });
  const cH = [0, 0, 0], cM = [0, 0, 0], cT = [0, 0, 0], hA = [0, 0, 0], hB = [0, 0, 0], zero = [0, 0, 0];
  for (const tr of T.list) {
    const col = T.col[tr.side], h = Math.min(tr.t, tr.d), tail = Math.max(T.skip, tr.t - T.trail), mid = Math.max(tail, h - T.head);
    const burn = tr.t > tr.d ? Math.max(0, 1 - (tr.t - tr.d) / T.trail) : 1, B = T.bright * burn;
    for (let c = 0; c < 3; c++) {
      cH[c] = (T.hot[c] * 0.15 + col[c] * 0.85) * B; // the faction colour must survive the bodycam grade cM[c] = col[c] * B * 0.8; cT[c] = col[c] * B * T.trailA;
      hA[c] = col[c] * B * T.haloA; hB[c] = col[c] * B * T.haloA * 0.3;
    }
    const Hp = _efcTrA.copy(tr.a).addScaledVector(tr.dir, h), Mp = _efcTrB.copy(tr.a).addScaledVector(tr.dir, mid);
    const wH = efcTrW(Hp, T.px), wM = efcTrW(Mp, T.px);
    if (h - mid > 0.01) {
      k = efcTrQuad(P, C, k, Hp, Mp, wH, wM * 0.8, cH, cM); // white-hot head
      k = efcTrQuad(P, C, k, Hp, Mp, wH * T.halo, wM * T.halo * 0.7, hA, hB); // soft halo
    }
    if (mid - tail > 0.05) {
      const Tp = _efcTrA.copy(tr.a).addScaledVector(tr.dir, tail), wT = efcTrW(Tp, T.px);
      k = efcTrQuad(P, C, k, Mp, Tp, wM * 0.6, wT * 0.25, cT, zero); // fading trail (what a camera sensor keeps)
    }
  }
  mesh.geometry.setDrawRange(0, k * 6);
  pa.updateRange.offset = ca.updateRange.offset = 0; pa.updateRange.count = ca.updateRange.count = k * 12;
  pa.needsUpdate = ca.needsUpdate = k > 0 || !!T.drawn; T.drawn = k > 0;
}

/* Every caller of FX.tracers (fireRay, net shots, killcam, helicopter, mecha) goes through the new tracers; the old mesh stays hidden */
if (typeof Tracers === 'function') {
  Tracers.prototype.add = function (a, b, speed, who) { if (this.mesh) this.mesh.visible = false; efcTracerAdd(a, b, who); };
  Tracers.prototype.update = function (dt) { if (this.mesh) this.mesh.visible = false; efcTracerUpdate(dt); };
}
efcOn('raid:begin', () => { EFC_TRACER.list.length = 0; });
efcOn('raid:over', () => { EFC_TRACER.list.length = 0; });
