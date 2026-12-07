/* Range hideout cave (BD-23, owner 7 Dec 2026): the shooting range sits inside a mountain. The look is modelled in Blender
   (tools/blender/range_cave_build.py -> assets/scenery/range-cave.glb): a faceted rock vault with stalactites, a ragged daylight
   opening at the far end with camo nets and light shafts, I-beam portals with sagging bulb strings, sandbags, tyres, planks and crates,
   and off the shooting platform a short rock doorway to a balcony on the cliff, looking out at the big blue snow cone of Yantis over a
   hazy valley. The far backdrop (meshes named bd_*) is drawn around the camera like a sky: no parallax, no fog, no collision.
   Collisions stay the game's boxes (66-efc-range.js builds the walls as invisible colliders and the balcony's floor and barriers here). */
const EFC_RANGE_CAVE = {
  portal: { z0: 14.2, z1: 18.0, y0: 0.7, y1: 3.3, xCliff: -9.4, xRail: -12.1 }, // same numbers as PORTAL in the Blender script
  frames: [5.6, 12.6, 27.6, 35.2, 42.4], // I-beam portals across the cave (posts at x = +-6.25)
  // warm pools on the Blender meshes (shader, see efcCaveDim): x, y, z, colour r g b, strength, reach (m)
  lamps: [[-3, 3.9, 9, 1, 0.7, 0.42, 9, 10], [3, 3.9, 9, 1, 0.7, 0.42, 9, 10], [-3, 3.9, 20, 1, 0.7, 0.42, 9, 10], [3, 3.9, 20, 1, 0.7, 0.42, 9, 10],
    [-3, 3.9, 31, 1, 0.7, 0.42, 9, 10], [3, 3.9, 31, 1, 0.7, 0.42, 9, 10], [0, 3.9, 39, 1, 0.7, 0.42, 9, 10], [6.0, 3.3, 23.4, 1, 0.96, 0.88, 12, 18],
    [-5.9, 1.4, 8.4, 1, 0.62, 0.3, 4, 6]],
  // shadow casters for the sun ([x0, x1, y0, y1, z0, z1]): roof over the range up to the far opening, the walls above the range's walls
  shadow: [[-9.5, 9.5, 10.5, 12, -4, 44.2], [-9.5, -3.4, 10.5, 12, 44.2, 48], [4.6, 9.5, 10.5, 12, 44.2, 48], [8.4, 9.5, 0, 12, -4, 48], [-9.5, -8.4, 3.4, 12, -4, 48],
    [-9.5, -8.4, 0, 3.4, -4, 14.2], [-9.5, -8.4, 0, 3.4, 18, 48], [-9.5, 9.5, 8.6, 12, 46.6, 48]],
  amb: 0.5, // share of the sky light kept inside the mountain
  state: 'none', gltf: null, mats: null, group: null, wait: [],
};

/* ---------- Colliders, light blockers and baked lamps (called from efcRangeShell) ---------- */
function efcCaveColliders() {
  const P = EFC_RANGE_CAVE.portal, W = EFC_RANGE_W, inv = { skip: 'xXyYzZ', m: 'concrete' };
  for (const z of EFC_RANGE_CAVE.frames) for (const x of [-6.25, 6.25]) box('steel', x - 0.11, x + 0.11, 0, 4.6, z - 0.11, z + 0.11, { skip: 'xXyYzZ', m: 'metal' });
  // the balcony: the floor at the platform's height, the rock either side of the doorway, the ledge's ends and the rail line
  // (thin walls only: a wide flat top at roof height would read as a rooftop to the Marksman's perch finder, 82-efc-marksman.js)
  box('concrete', P.xRail, -W, 0, P.y0, P.z0, P.z1, inv);
  box('concrete', P.xRail, P.xCliff, 0, P.y0, P.z0 - 1.0, P.z1 + 1.0, inv);
  box('concrete', P.xCliff, -W - 0.5, 0, 4.6, P.z0 - 0.3, P.z0, inv);
  box('concrete', P.xCliff, -W - 0.5, 0, 4.6, P.z1, P.z1 + 0.3, inv);
  box('concrete', -W - 0.5, -W, P.y1, 4.6, P.z0, P.z1, inv); // the doorway's lintel, in the wall's line
  box('concrete', P.xRail - 0.3, P.xRail, 0, 3.6, P.z0 - 1.3, P.z1 + 1.3, inv); // the rail: chest high to see, a wall to keep everyone in
  box('concrete', P.xRail, P.xCliff, 0, 3.6, P.z0 - 1.3, P.z0 - 1.0, inv);
  box('concrete', P.xRail, P.xCliff, 0, 3.6, P.z1 + 1.0, P.z1 + 1.3, inv);
  box('concrete', P.xCliff - 0.3, P.xCliff, 0, 3.6, P.z0 - 1.0, P.z0 - 0.3, inv); // the cliff face beside the doorway
  box('concrete', P.xCliff - 0.3, P.xCliff, 0, 3.6, P.z1 + 0.3, P.z1 + 1.0, inv);
  // the mountain over the range for the baked light (02e-light.js): roof and upper walls, the far opening left open
  const D = DECOR, [z0, z1] = EFC_RANGE_Z;
  D.occ(-8.5, 8.5, 6.4, 9, z0 - 1, z1 - 2.5, 0.85); // not fully opaque: a little sky light seeps in, the floor never goes black
  D.occ(-8.5, -3.2, 6.4, 9, z1 - 2.5, z1 + 1.5); D.occ(4.4, 8.5, 6.4, 9, z1 - 2.5, z1 + 1.5);
  D.occ(W, 8.5, 4.6, 6.4, z0 - 1, z1 + 1.5); D.occ(-8.5, -W, 4.6, 6.4, z0 - 1, z1 + 1.5);
  D.occ(-W, W, 4.6, 6.4, z0 - 1, z0); D.occ(-W, -3.2, 4.6, 6.4, z1, z1 + 1.5); D.occ(4.4, W, 4.6, 6.4, z1, z1 + 1.5);
  // the bulb strings and the floodlights, baked (the few real point lights are in efcCaveAttach)
  const F = EFC_RANGE_CAVE.frames;
  for (const x of [-3, 3]) for (let i = 0; i < F.length - 1; i++) for (let z = F[i] + 2.2; z < F[i + 1] - 0.5; z += 2.2) D.lamp(x, 3.85, z, [1.0, 0.72, 0.42], 6, 10, 0.3);
  D.lamp(6.0, 3.3, 23.0, [1.0, 0.95, 0.85], 14, 20, 0.6);
  D.lamp(0, 3.6, 44.5, [0.85, 0.92, 1.0], 6, 12, 0); // daylight falling in through the far opening
  D.lamp(-6.4, 2.6, 16.1, [0.85, 0.92, 1.0], 4, 7, 0); // daylight from the balcony doorway
  D.lamp(-5.9, 1.4, 8.4, [1.0, 0.7, 0.38], 3, 6, 0); // lantern on the crates
}

/* ---------- Materials by role ---------- */
/* Inside the mountain the sun is cut and the sky's light (hemisphere and environment) is cut to a third, so the cave reads dark;
   the bulb strings, the floodlight and the lantern add warm pools computed in the shader from EFC_RANGE_CAVE.lamps (no real
   point lights: each costs a full lighting pass per pixel). The balcony, the cliff and the terraces outside (x below about -9)
   keep the full daylight. The game's own decor gets the same lamps baked (DECOR.lamp in efcCaveColliders). Chained after the
   shadow cascades (csmSetup runs userData.patch), and set alone when shadows are off. */
function efcCaveDim(m) {
  const C = EFC_RANGE_CAVE, f = (v) => v.toFixed(3);
  const lamps = C.lamps.map(([x, y, z, r, g, b, p, d]) => `cl(vec3(${f(x)}, ${f(y)}, ${f(z)}), vec3(${f(r * p)}, ${f(g * p)}, ${f(b * p)}), ${f(d)}, nW, L);`).join(' ');
  const patch = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCaveW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCaveW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCaveW;
void cl(vec3 p, vec3 c, float r, vec3 n, inout vec3 L) { vec3 d = p - vCaveW; float l = length(d); L += c * max(dot(n, d / l), 0.0) * (1.0 - smoothstep(0.0, r, l)) / (1.0 + l * l * 0.35); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  float caveIn = smoothstep(-9.8, -8.6, vCaveW.x) * (1.0 - smoothstep(46.8, 48.0, vCaveW.z));
  float sunIn = 1.0 - caveIn * (1.0 - 0.6 * smoothstep(41.0, 45.5, vCaveW.z));
  reflectedLight.directDiffuse *= sunIn; reflectedLight.directSpecular *= sunIn;
  reflectedLight.indirectDiffuse *= mix(1.0, ${f(C.amb)}, caveIn); reflectedLight.indirectSpecular *= mix(1.0, ${f(C.amb)}, caveIn);
  { vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz), L = vec3(0.0); ${lamps}
    reflectedLight.directDiffuse += L * material.diffuseColor * caveIn; }`);
  };
  m.userData.patch = patch; m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'efc-cave';
  if (typeof csmMaterial === 'function') csmMaterial(m);
  // csmSetup keys programs by the text of its chain, the same for every patched material: keep ours apart from the decor's
  const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + '|efc-cave';
  return m;
}
function efcCaveNetTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128);
  g.strokeStyle = '#fff'; g.lineWidth = 5;
  for (let k = -128; k < 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k + 128, 0); g.lineTo(k, 128); g.stroke(); }
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 26; k++) { g.fillStyle = `rgb(${200 + r() * 55 | 0},${210 + r() * 45 | 0},${170 + r() * 50 | 0})`; g.beginPath(); g.ellipse(r() * 128, r() * 128, 6 + r() * 10, 3 + r() * 5, r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function efcCaveMats() {
  if (EFC_RANGE_CAVE.mats) return EFC_RANGE_CAVE.mats;
  const std = (o) => efcCaveDim(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0, flatShading: true }, o))); // the GLB has no normals: faceted, normals per pixel
  const vc = (o) => std(Object.assign({ vertexColors: true, flatShading: true, roughness: 0.96, envMapIntensity: 0.6 }, o));
  const glow = (c, i) => std({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.5 });
  const bd = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  return (EFC_RANGE_CAVE.mats = {
    rock: vc(), rock2: vc(), floor: vc({ roughness: 1 }), grass: vc(), stone: vc(), tree: vc(),
    steel: std({ color: 0x3b2a20, roughness: 0.62, metalness: 0.55 }), wood: std({ color: 0x6e5238 }), sand: std({ color: 0x8f7c58, roughness: 1, flatShading: true }),
    tyre: std({ color: 0x151515, roughness: 0.85, flatShading: true }), crate: std({ color: 0x4b5532, roughness: 0.75 }), tarp: std({ color: 0x8b8573, roughness: 1, side: THREE.DoubleSide }), grate: std({ color: 0x4a4744, roughness: 0.55, metalness: 0.6 }),
    bulb: glow(0xffc070, 4), lamp: glow(0xfff0d2, 5),
    net: std({ color: 0x55633a, map: efcCaveNetTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }),
    shaft: new THREE.MeshBasicMaterial({ color: 0xfff0d0, vertexColors: true, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    bd_valley: bd, bd_peak: bd, bd_range: bd,
  });
}

/* ---------- Load once, add to the map's root when it is the range ---------- */
function efcCaveUrl() { return (typeof efcGlbGunUrls === 'function' ? efcGlbGunUrls() : {})['range-cave']; }
function efcCaveLoad(cb) {
  const C = EFC_RANGE_CAVE, url = efcCaveUrl();
  if (C.state === 'ready') return cb(C.gltf);
  if (cb) C.wait.push(cb);
  if (C.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  C.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    C.gltf = g; C.state = 'ready';
    for (const f of C.wait.splice(0)) f(g);
  }, undefined, (e) => { C.state = 'failed'; C.wait.length = 0; console.warn('[efc] range cave: ' + (e && e.message)); });
}
/* the backdrop follows the camera like a sky: its world matrix is set just before it is drawn */
function efcCaveBackdrop(m) {
  m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = -1;
  m.onBeforeRender = (r, s, cam) => { m.matrixWorld.makeTranslation(cam.position.x, cam.position.y, cam.position.z); };
}
function efcCaveAttach(root) {
  const C = EFC_RANGE_CAVE;
  efcCaveLoad((g) => {
    if (typeof MAPL === 'undefined' || MAPL.id !== 'range' || MAPL.root !== root) return; // the range was left while it loaded
    const M = efcCaveMats(), grp = new THREE.Group(), low = typeof gfxSet === 'function' && gfxSet('quality') === 'low';
    grp.name = 'efc-range-cave';
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const role = (o.material && o.material.name) || o.name, mat = M[role];
      if (!mat || (low && (role === 'shaft' || role === 'tree'))) return;
      const m = new THREE.Mesh(o.geometry, mat); m.name = 'cave-' + role;
      o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
      if (role.startsWith('bd_')) efcCaveBackdrop(m);
      else { m.receiveShadow = role !== 'shaft' && role !== 'net'; if (role === 'floor') m.renderOrder = -0.5; m.castShadow = role === 'steel'; }
      grp.add(m);
    });
    // the mountain's shadow: plain slabs over the vault on the shadow-only layer (cheaper than the 10k-triangle shell in three cascades)
    const occ = new THREE.MeshBasicMaterial();
    for (const [x0, x1, y0, y1, z0, z1] of EFC_RANGE_CAVE.shadow) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), occ);
      b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = true; b.layers.set(LAYER_SHADOW); b.name = 'cave-shadow'; grp.add(b);
    }
    root.add(grp); C.group = grp;
  });
}
function efcCaveClear() { EFC_RANGE_CAVE.group = null; }
