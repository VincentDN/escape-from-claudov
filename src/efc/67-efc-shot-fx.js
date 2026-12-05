/* C25-5 and C25-4b: shot effects after the V4R drill (docs/v4r-drill/measurements.md). In raids the player's shots throw
   dense muzzle smoke from the muzzle itself (5 or 6 puffs, core opacity about 0.85 at birth, rising and billowing, stacking over a
   burst, gone by about 1.5 s) and a fan of 20 to 40 thin orange spark streaks, 0.3 to 1 m long, for 3 to 8 frames. Hard
   impacts throw streaks too. The owner chose V4R's look on 5 Dec 2026: the streaks read as bullet trails, so no new tracers.
   Replaces the engine's thin smoke (opacity 0.085, 0.9 m ahead of the eye) and its six glow sparks; the bolt-action
   smoke trail stays. Owner, 5 Dec 2026 (later): streaks are thicker ribbons and brighter, each shot adds one bold white-hot trail
   (a little arcade), and the muzzle smoke is 60 % fainter. Settings, Video: "Dense smoke and spark streaks". Off outside raids. */
Settings.efcShotFx ??= true;
const EFC_SHOTFX = { max: 900, n: 0, p: null, v: null, life: null, maxLife: null, w: null, len: null, hot: null, mesh: null, seen: 0, k: 0.03,
  width: 0.0075, bright: 2.6, smokeK: 0.4, // owner, 5 Dec 2026 (later): thicker, brighter streaks, a bolder trail per shot, 60 % less smoke
  tracer: { speed: 260, life: 0.09, width: 0.016, len: 0.55 },
  log: { smoke: 0, streaks: 0, tracers: 0 } };
const _efcSA = new THREE.Vector3(), _efcSB = new THREE.Vector3();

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
  S.w[i] = w || S.width * rand(0.7, 1.3); S.len[i] = len || 1; S.hot[i] = hot ? 1 : 0;
  if (hot) S.log.tracers++; else S.log.streaks++;
}

/* A fan of streaks around direction (dx, dy, dz), spread in radians, speeds lo to hi */
function efcStreakFan(p, dx, dy, dz, count, spread, lo, hi) {
  for (let i = 0; i < count; i++) {
    const s = rand(lo, hi);
    efcStreak(p.x, p.y, p.z, (dx + rand(-spread, spread)) * s, (dy + rand(-spread, spread) + 0.08) * s, (dz + rand(-spread, spread)) * s, rand(0.06, 0.15));
  }
}

function efcStreakUpdate(dt) {
  const S = EFC_SHOTFX; if (!S.mesh) return;
  const P = S.mesh.geometry.attributes.position.array, C = S.mesh.geometry.attributes.color.array, cam = camera.position;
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
    const k = i * 3, hot = S.hot[i], drag = hot ? 1 : Math.max(0, 1 - 2.5 * dt);
    S.v[k] *= drag; S.v[k + 1] = S.v[k + 1] * drag - (hot ? 0 : 7 * dt); S.v[k + 2] *= drag;
    S.p[k] += S.v[k] * dt; S.p[k + 1] += S.v[k + 1] * dt; S.p[k + 2] += S.v[k + 2] * dt;
    const L = S.k * S.len[i], hx = S.p[k], hy = S.p[k + 1], hz = S.p[k + 2], tx = hx - S.v[k] * L, ty = hy - S.v[k + 1] * L, tz = hz - S.v[k + 2] * L;
    _efcSA.set(hx - tx, hy - ty, hz - tz); _efcSB.set(hx - cam.x, hy - cam.y, hz - cam.z); _efcSA.cross(_efcSB);
    const sl = _efcSA.length() || 1, wh = S.w[i] / sl, wt = wh * 0.3, ax = _efcSA.x, ay = _efcSA.y, az = _efcSA.z;
    P.set([hx + ax * wh, hy + ay * wh, hz + az * wh, hx - ax * wh, hy - ay * wh, hz - az * wh,
      tx + ax * wt, ty + ay * wt, tz + az * wt, tx - ax * wt, ty - ay * wt, tz - az * wt], i * 12);
    const a = S.life[i] / S.maxLife[i], b = S.bright * a;
    const head = hot ? [b, b * 0.92, b * 0.7] : [b, b * 0.55, b * 0.16], tail = hot ? [b * 0.6, b * 0.35, b * 0.1] : [b * 0.5, b * 0.2, b * 0.04];
    C.set([...head, ...head, ...tail, ...tail], i * 12);
    i++;
  }
  S.mesh.geometry.setDrawRange(0, S.n * 6);
  S.mesh.geometry.attributes.position.needsUpdate = S.mesh.geometry.attributes.color.needsUpdate = true;
}

/* The player's shot: called from playerShotFx (src/08-player.js); true means the engine skips its own smoke and sparks */
function efcShotFx(d, f, muzzle, ads) {
  if (muzzle && typeof efcFlashWorld === 'function') efcFlashWorld(muzzle.clone().addScaledVector(f, 0.08), f, d); // C25-4 light pulse and side jets
  if (!efcShotFxOn() || !muzzle) return false;
  const m = muzzle.clone().addScaledVector(f, 0.08), quiet = !!d.silent, aim = ads > 0.5;
  const puffs = quiet ? 2 : d.loud ? 6 : 5, a0 = (quiet ? 0.35 : 0.85) * (aim ? 0.6 : 1) * EFC_SHOTFX.smokeK;
  for (let i = 0; i < puffs; i++) {
    const fw = rand(2, 6); // pushed out ahead so the cloud forms in front of the gun, not over the sight
    FX.smoke.spawn(m.x, m.y, m.z, f.x * fw + rand(-0.4, 0.4), f.y * fw + rand(0.3, 0.7), f.z * fw + rand(-0.4, 0.4),
      rand(1.1, 1.6), rand(0.06, 0.1), rand(0.45, 0.75), 0.74, 0.73, 0.71, a0 * rand(0.8, 1.1), 0, -0.25, 2.2, rand(-0.8, 0.8));
    EFC_SHOTFX.log.smoke++;
  }
  if (!quiet) efcStreakFan(m, f.x, f.y, f.z, Math.round(rand(26, 48)), 0.32, 14, 40);
  if (!quiet) { const T = EFC_SHOTFX.tracer; efcStreak(m.x, m.y, m.z, f.x * T.speed, f.y * T.speed, f.z * T.speed, T.life, T.width, T.len, true); } // the shot's own bright trail
  return true;
}

/* Hard impacts (metal, concrete, ground, stone) throw a smaller fan along the surface normal */
function efcImpactStreaks(p, n, m, big) {
  if (!efcShotFxOn() || m === 'water' || m === 'leaf' || m === 'glass' || m === 'flesh') return;
  const count = m === 'metal' ? 20 : m === 'wood' ? 6 : 12;
  efcStreakFan(p, n.x, n.y, n.z, Math.round(count * (big ? 1.5 : 1) * rand(0.7, 1.2)), 0.7, 6, 22);
}

efcOn('tick', (dt) => efcStreakUpdate(dt));
efcOn('raid:begin', () => { EFC_SHOTFX.n = 0; if (EFC_SHOTFX.mesh) efcStreakUpdate(0); });
efcOn('raid:over', () => { EFC_SHOTFX.n = 0; if (EFC_SHOTFX.mesh) efcStreakUpdate(0); });
