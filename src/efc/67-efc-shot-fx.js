/* C25-5 and C25-4b: shot effects after the V4R drill (docs/v4r-drill/measurements.md). In raids the player's shots throw
   dense muzzle smoke from the muzzle itself (5 or 6 puffs, core opacity about 0.85 at birth, rising and billowing, stacking over a
   burst, gone by about 1.5 s) and a fan of 20 to 40 thin orange spark streaks, 0.3 to 1 m long, for 3 to 8 frames. Hard
   impacts throw streaks too. The owner chose V4R's look on 5 Dec 2026: the streaks read as bullet trails, so no new tracers.
   Replaces the engine's thin smoke (opacity 0.085, 0.9 m ahead of the eye) and its six glow sparks; the bolt-action
   smoke trail stays. Owner, 5 Dec 2026 (later): streaks are thicker ribbons and brighter, each shot adds one bold white-hot trail
   (a little arcade), and the muzzle smoke is 60 % fainter. Settings, Video: "Dense smoke and spark streaks". Off outside raids.
   C25-7 (V4R FX drill, 5 Dec 2026 evening; tools/dev/efc/v4r-fx-drill.mjs): the owner wants 90 % likeness to V4R. Side by side, V4R's
   sparks are short thin golden embers flung forward and out to 1 to 3 m, not a white starburst at the muzzle; its smoke is a thick
   grey-white cloud that sits on the muzzle, rises, and is still dense 0.5 s after a burst. EFC_SHOTFX.spark and .smoke hold those. */
Settings.efcShotFx ??= true;
const EFC_SHOTFX = { max: 900, n: 0, p: null, v: null, life: null, maxLife: null, w: null, len: null, hot: null, mesh: null, seen: 0, k: 0.03,
  width: 0.0075, bright: 2.6, smokeK: 0.4, // owner, 5 Dec 2026 (later): thicker, brighter streaks, a bolder trail per shot, 60 % less smoke; reconfirmed 5 Dec evening (keep fainter)
  // C25-7 V4R embers: count, cone spread, sideways share, speed (m/s), life (s), ribbon width (m), trail length factor, colour (head)
  spark: { n: [18, 32], spread: 0.6, side: 0.45, speed: [8, 28], life: [0.2, 0.5], width: 0.0045, len: 0.35, col: [1, 0.55, 0.15], bright: 2.1, ahead: 0.4 },
  // C25-7 V4R smoke: puffs per shot, forward push (m/s), rise (m/s), life (s), size from and to (m), birth opacity, share left at death, grey
  smoke: { n: 5, push: [0.8, 2.6], rise: [0.35, 0.9], drift: 0.55, jit: 0.06, life: [1.1, 1.6], s0: [0.06, 0.1], s1: [0.28, 0.55], a: 0.85, keep: 0.05, grey: 0.72 },
  tracer: { speed: 260, life: 0.09, width: 0.016, len: 0.55 },
  log: { smoke: 0, streaks: 0, tracers: 0 } };
const _efcSA = new THREE.Vector3(), _efcSB = new THREE.Vector3();

/* C25-7: V4R's smoke reads as lit billows (bright tops, grey undersides, lumpy edges), so muzzle smoke gets its own particle pool
   with a shaded billow texture (the engine's smoke texture is flat white) */
function efcBillowTex() {
  return canvasTex(128, (g, s) => {
    let sd = 4111; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 22; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * s * 0.24, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, r = s * (0.1 + rnd() * 0.13);
      const top = 1 - (y / s) * 0.55, c0 = Math.round(255 * top), c1 = Math.round(150 * top);
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r);
      gr.addColorStop(0, `rgba(${c0},${c0},${c0},0.85)`); gr.addColorStop(0.6, `rgba(${c1 + 40},${c1 + 40},${c1 + 40},0.6)`); gr.addColorStop(1, `rgba(${c1},${c1},${c1},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }
  }, false);
}
function efcSmokePool() {
  const S = EFC_SHOTFX;
  if (!S.smokeP || S.smokeP.points.parent !== scene) { S.billow ??= efcBillowTex(); S.smokeP = new Particles(700, S.billow, false); S.smokeP.mat.uniforms.uScale = FX.smoke.mat.uniforms.uScale; } // same point scale as the engine's pools
  return S.smokeP;
}

function efcShotFxOn() { return Settings.efcShotFx !== false && efcRaidMode() && typeof FX !== 'undefined' && !!FX; }

/* Streaks are camera-facing ribbons (WebGL lines are one pixel wide whatever the line width): 4 vertices, 2 triangles each */
function efcStreakMesh() {
  if (EFC_SHOTFX.mesh && EFC_SHOTFX.mesh.parent === scene) return EFC_SHOTFX.mesh;
  const m = EFC_SHOTFX.max, g = new THREE.BufferGeometry(), idx = new Uint32Array(m * 6);
  for (let i = 0; i < m; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  Object.assign(EFC_SHOTFX, { p: new Float32Array(m * 3), v: new Float32Array(m * 3), life: new Float32Array(m), maxLife: new Float32Array(m),
    w: new Float32Array(m), len: new Float32Array(m), hot: new Uint8Array(m), n: 0 });
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 12), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m * 12), 3).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
  EFC_SHOTFX.mesh = mesh;
  return mesh;
}

/* One streak: position, velocity (m/s), life (s); width (m), trail length factor and hot (white core, the shot's trail) optional */
function efcStreak(x, y, z, vx, vy, vz, life, w, len, hot) {
  efcStreakMesh();
  const S = EFC_SHOTFX; if (S.n >= S.max) return;
  const i = S.n++;
  S.p.set([x, y, z], i * 3); S.v.set([vx, vy, vz], i * 3); S.life[i] = S.maxLife[i] = life;
  S.w[i] = w || S.width * rand(0.7, 1.3); S.len[i] = len || 1; S.hot[i] = hot === 2 ? 2 : hot ? 1 : 0;
  if (hot === 2 || !hot) S.log.streaks++; else S.log.tracers++;
}

/* A fan of V4R embers around direction (dx, dy, dz), spread in radians, speeds lo to hi: short thin golden streaks (C25-7) */
function efcStreakFan(p, dx, dy, dz, count, spread, lo, hi) {
  const E = EFC_SHOTFX.spark;
  for (let i = 0; i < count; i++) {
    const s = rand(lo, hi), o = rand(0, E.ahead);
    efcStreak(p.x + dx * o, p.y + dy * o, p.z + dz * o, (dx + rand(-spread, spread)) * s, (dy + rand(-spread, spread) + 0.12) * s, (dz + rand(-spread, spread)) * s,
      rand(E.life[0], E.life[1]), E.width * rand(0.7, 1.3), E.len * rand(0.6, 1.4), 2);
  }
}

/* C7: no arrays are built per streak, and only the live part of the buffers is sent to the GPU (nothing once the last streak is gone) */
function efcStreakUpdate(dt) {
  const S = EFC_SHOTFX; if (!S.mesh) return;
  if (!S.n && !S.drawn) return;
  const pa = S.mesh.geometry.attributes.position, ca = S.mesh.geometry.attributes.color, P = pa.array, C = ca.array, cam = camera.position, E = S.spark;
  let i = 0;
  while (i < S.n) {
    S.life[i] -= dt;
    if (S.life[i] <= 0) {
      const j = --S.n;
      if (j !== i) {
        S.p.copyWithin(i * 3, j * 3, j * 3 + 3); S.v.copyWithin(i * 3, j * 3, j * 3 + 3);
        S.life[i] = S.life[j]; S.maxLife[i] = S.maxLife[j]; S.w[i] = S.w[j]; S.len[i] = S.len[j]; S.hot[i] = S.hot[j];
      }
      continue;
    }
    const k = i * 3, hot = S.hot[i], drag = hot === 1 ? 1 : Math.max(0, 1 - 2.5 * dt);
    S.v[k] *= drag; S.v[k + 1] = S.v[k + 1] * drag - (hot === 1 ? 0 : 7 * dt); S.v[k + 2] *= drag;
    S.p[k] += S.v[k] * dt; S.p[k + 1] += S.v[k + 1] * dt; S.p[k + 2] += S.v[k + 2] * dt;
    const L = S.k * S.len[i], hx = S.p[k], hy = S.p[k + 1], hz = S.p[k + 2], tx = hx - S.v[k] * L, ty = hy - S.v[k + 1] * L, tz = hz - S.v[k + 2] * L;
    _efcSA.set(hx - tx, hy - ty, hz - tz); _efcSB.set(hx - cam.x, hy - cam.y, hz - cam.z); _efcSA.cross(_efcSB);
    const sl = _efcSA.length() || 1, wh = S.w[i] / sl, wt = wh * 0.3, ax = _efcSA.x, ay = _efcSA.y, az = _efcSA.z, o = i * 12;
    P[o] = hx + ax * wh; P[o + 1] = hy + ay * wh; P[o + 2] = hz + az * wh; P[o + 3] = hx - ax * wh; P[o + 4] = hy - ay * wh; P[o + 5] = hz - az * wh;
    P[o + 6] = tx + ax * wt; P[o + 7] = ty + ay * wt; P[o + 8] = tz + az * wt; P[o + 9] = tx - ax * wt; P[o + 10] = ty - ay * wt; P[o + 11] = tz - az * wt;
    const a = S.life[i] / S.maxLife[i], b = (hot === 2 ? E.bright : S.bright) * (hot === 2 ? Math.min(1, a * 2.2, (1 - a) * 6 + 0.15) : a); // embers fade in as they leave the muzzle
    let h0, h1, h2, t0, t1, t2;
    if (hot === 1) { h0 = b; h1 = b * 0.92; h2 = b * 0.7; t0 = b * 0.6; t1 = b * 0.35; t2 = b * 0.1; }
    else if (hot === 2) { h0 = b * E.col[0]; h1 = b * E.col[1]; h2 = b * E.col[2]; t0 = h0 * 0.35; t1 = h1 * 0.25; t2 = h2 * 0.1; }
    else { h0 = b; h1 = b * 0.55; h2 = b * 0.16; t0 = b * 0.5; t1 = b * 0.2; t2 = b * 0.04; }
    C[o] = C[o + 3] = h0; C[o + 1] = C[o + 4] = h1; C[o + 2] = C[o + 5] = h2;
    C[o + 6] = C[o + 9] = t0; C[o + 7] = C[o + 10] = t1; C[o + 8] = C[o + 11] = t2;
    i++;
  }
  S.mesh.geometry.setDrawRange(0, S.n * 6);
  pa.updateRange.offset = ca.updateRange.offset = 0; pa.updateRange.count = ca.updateRange.count = S.n * 12;
  pa.needsUpdate = ca.needsUpdate = S.n > 0;
  S.drawn = S.n > 0;
}

/* The player's shot: called from playerShotFx (src/08-player.js); true means the engine skips its own smoke and sparks */
function efcShotFx(d, f0, muzzle, ads) {
  const f = typeof efcMuzzleDir === 'function' ? efcMuzzleDir(f0) : f0; // C38: smoke and embers push along the barrel (67b-efc-muzzle.js)
  if (muzzle && typeof efcFlashWorld === 'function') efcFlashWorld(muzzle.clone().addScaledVector(f, 0.04), f, d); // C25-4 light pulse and side jets
  if (!efcShotFxOn() || !muzzle) return false;
  const m = muzzle.clone().addScaledVector(f, 0.04), quiet = !!d.silent, aim = ads > 0.5;
  const K = EFC_SHOTFX.smoke, E = EFC_SHOTFX.spark;
  const puffs = quiet ? 2 : K.n + (d.loud ? 1 : 0), a0 = K.a * (quiet ? 0.45 : 1) * (aim ? 0.45 : 1) * EFC_SHOTFX.smokeK;
  for (let i = 0; i < puffs; i++) {
    const fw = rand(K.push[0], K.push[1]), g = K.grey * rand(0.94, 1.04); // the cloud sits on the muzzle and rises (V4R)
    efcSmokePool().spawn(m.x + rand(-K.jit, K.jit), m.y + rand(-K.jit, K.jit), m.z + rand(-K.jit, K.jit), f.x * fw + rand(-K.drift, K.drift), f.y * fw + rand(K.rise[0], K.rise[1]), f.z * fw + rand(-K.drift, K.drift),
      rand(K.life[0], K.life[1]), rand(K.s0[0], K.s0[1]), rand(K.s1[0], K.s1[1]), g, g, g * 0.98, a0 * rand(0.8, 1.1), a0 * K.keep, -0.18, 2.4, rand(-1.2, 1.2));
    EFC_SHOTFX.log.smoke++;
  }
  if (!quiet) { // embers fly forward and out to the sides
    const sd = new THREE.Vector3(-f.z, 0, f.x).normalize().multiplyScalar((Math.random() < 0.5 ? -1 : 1) * E.side);
    efcStreakFan(m, f.x + sd.x, f.y, f.z + sd.z, Math.round(rand(E.n[0], E.n[1])), E.spread, E.speed[0], E.speed[1]);
  }
  if (!quiet && Settings.efcTracers === false) { const T = EFC_SHOTFX.tracer; efcStreak(m.x, m.y, m.z, f.x * T.speed, f.y * T.speed, f.z * T.speed, T.life, T.width, T.len, true); } // the shot's own bright trail (C38: only with tracers off; 67c-efc-tracers.js)
  return true;
}

/* Hard impacts (metal, concrete, ground, stone) throw a smaller fan along the surface normal */
function efcImpactStreaks(p, n, m, big) {
  if (!efcShotFxOn() || m === 'water' || m === 'leaf' || m === 'glass' || m === 'flesh') return;
  const count = m === 'metal' ? 20 : m === 'wood' ? 6 : 12;
  efcStreakFan(p, n.x, n.y, n.z, Math.round(count * (big ? 1.5 : 1) * rand(0.7, 1.2)), 0.7, 4, 14);
}

/* C7: an empty smoke pool is updated once more (to clear its draw range), then left alone instead of re-sending its buffers every frame */
efcOn('tick', (dt) => {
  efcStreakUpdate(dt);
  const sp = EFC_SHOTFX.smokeP; if (!sp || (!sp.n && !EFC_SHOTFX.smokeDrawn)) return;
  sp.update(dt); EFC_SHOTFX.smokeDrawn = sp.n > 0;
});
efcOn('raid:begin', () => { EFC_SHOTFX.n = 0; EFC_SHOTFX.drawn = true; if (EFC_SHOTFX.smokeP) { EFC_SHOTFX.smokeP.n = 0; EFC_SHOTFX.smokeP.update(0); EFC_SHOTFX.smokeDrawn = false; } if (EFC_SHOTFX.mesh) efcStreakUpdate(0); });
efcOn('raid:over', () => { EFC_SHOTFX.n = 0; EFC_SHOTFX.drawn = true; if (EFC_SHOTFX.mesh) efcStreakUpdate(0); });
