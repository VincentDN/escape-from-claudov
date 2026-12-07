/* C28-5 Wall text of the shooting range, in the Yantis script. Two styles:
   - projected: the range rules above the weapon table, thrown on the wall by a projector on the opposite wall: warm light that glows
     (bloom), spills a soft pool of light on the wall and the table, wobbles and flickers a little, with a faint beam from the lens;
   - painted: huge brushed letters on the other walls, "THEY HAVE TAKEN YOUR LAND" (right long wall) and "YANTIS IS YOUR HOME" (far wall).
   All of it reads in Yantis and decodes to English, letter by letter with a short scramble, while the player looks straight at it;
   it goes back to Yantis when they look away. The letters are drawn as brush strokes traced through the cells of our own pixel
   glyph tables (the EFC OSD Latin and EFC Yantis tables of tools/build_osd_fonts.py, copied below), so both scripts share one hand:
   neighbouring cells are joined by round-capped strokes on a slight italic slant with a little jitter. No outside font or art. */
const EFC_GLYPH_LATIN = {
  'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.', 'C': '.###.|#...#|#....|#....|#....|#...#|.###.',
  'D': '####.|#...#|#...#|#...#|#...#|#...#|####.', 'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
  'G': '.###.|#...#|#....|#.###|#...#|#...#|.####', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#', 'I': '.###.|..#..|..#..|..#..|..#..|..#..|.###.',
  'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..', 'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
  'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#', 'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  'P': '####.|#...#|#...#|####.|#....|#....|#....', 'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..', 'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..', 'W': '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####', '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
  '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.', '2': '.###.|#...#|....#|...#.|..#..|.#...|#####', '3': '####.|....#|....#|.###.|....#|....#|####.',
  '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.', '6': '..##.|.#...|#....|####.|#...#|#...#|.###.',
  '7': '#####|....#|...#.|..#..|.#...|.#...|.#...', '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.', '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
  ':': '.....|.##..|.##..|.....|.##..|.##..|.....',   '.': '.....|.....|.....|.....|.....|.##..|.##..', ',': '.....|.....|.....|.....|.....|.##..|.##..|.#...',
  '-': '.....|.....|.....|.###.|.....|.....|.....', '/': '....#|....#|...#.|..#..|.#...|#....|#....',
  '\'': '..#..|..#..|.#...|.....|.....|.....|.....', '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
};
const EFC_GLYPH_YANTIS = {
  'a': '.....|.....|.#.#.|#.#.#|#.#.#|#...#|.###.', 'b': '#.#.#|#.#.#|#.#.#|#.#.#|#.#.#|#####|....#|....#',
  'c': '..#..|#####|.....|.###.|#...#|#...#|.###.', 'd': '.###.|.#.#.|.#.#.|.#.#.|#...#|#####|#...#', 'e': '.####|#...#|#...#|.####|..#.#|.#..#|#...#',
  'f': '#...#|#...#|#####|#...#|#...#|#...#|#####', 'g': '##...|.#...|.#...|.###.|.#..#|.#..#|..##.', 'h': '#.#.#|#.#.#|.###.|..#..|.###.|#.#.#|#.#.#',
  'i': '..#..|..#..|###..|..#..|..#..|..#..|..#..|..#..', 'j': '#....|#....|#....|###..|#....|#....|#....',
  'k': '..##.|.#..#|.#..#|.#..#|.#..#|.#..#|#...#', 'l': '.....|.....|#.#.#|#.#.#|#.#.#|#.#.#|.#.#.', 'm': '.....|#####|#...#|#...#|#...#|#####|.....',
  'n': '#..#.|#..#.|#..#.|#..#.|#..#.|#####|....#|....#', 'o': '.....|.....|.#.#.|#.#.#|#.#.#|#.#.#|#...#',
  'p': '#####|.#.#.|.#.#.|.#.#.|.#.#.|#####|.....', 'q': '..#..|.###.|#.#.#|#.#.#|.###.|..#..|..#..|..#..',
  'r': '.....|#####|....#|#####|#....|#####|.....', 's': '#....|#....|#....|#.#.#|#.#.#|#.#.#|.#.#.', 't': '.....|#####|#....|#####|#....|#####|.....',
  'u': '#..#.|#.#.#|#.#.#|###.#|#.#.#|#.#.#|#..#.', 'v': '.....|.##..|#..#.|...#.|..#.#|.#..#|..##.',
  'w': '#.#.#|#.#.#|#.#.#|.###.|..#..|..#..|..#..|.##..', 'x': '.....|#####|..#..|.#.#.|#...#|.....|.....',
  'y': '#...#|#...#|#...#|.####|....#|....#|....#|...#.', 'z': '.###.|#...#|....#|.####|....#|#...#|.###.',
};
const EFC_WALL = { texts: [], ray: null, t: 0, projector: null };
const EFC_WALL_DECODE_IN = 0.9, EFC_WALL_DECODE_OUT = 0.6; // seconds to decode while looked at, to re-encode after

/* Strokes of a glyph in cell units: [[x0, y0, x1, y1], ...] and dots [[x, y]], y down from the cap line (rows 7 and 8 hang below) */
const EFC_GLYPH_CACHE = new Map();
function efcGlyphStrokes(rowsText) {
  if (EFC_GLYPH_CACHE.has(rowsText)) return EFC_GLYPH_CACHE.get(rowsText);
  const rows = rowsText.split('|'), on = (c, r) => rows[r] !== undefined && rows[r][c] === '#', segs = [], dots = [];
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    if (!on(c, r)) continue;
    let linked = false;
    if (on(c + 1, r)) { segs.push([c, r, c + 1, r]); linked = true; }
    if (on(c, r + 1)) { segs.push([c, r, c, r + 1]); linked = true; }
    if (on(c + 1, r + 1) && !on(c + 1, r) && !on(c, r + 1)) { segs.push([c, r, c + 1, r + 1]); linked = true; }
    if (on(c - 1, r + 1) && !on(c - 1, r) && !on(c, r + 1)) { segs.push([c, r, c - 1, r + 1]); linked = true; }
    if (!linked && !on(c - 1, r) && !on(c, r - 1) && !on(c - 1, r - 1) && !on(c + 1, r - 1)) dots.push([c, r]);
  }
  const g = { segs, dots };
  EFC_GLYPH_CACHE.set(rowsText, g);
  return g;
}
/* The glyph table entry of a character in a script ('y' Yantis, 'l' Latin); letters missing from Yantis and all the rest are Latin */
function efcGlyphOf(ch, script) {
  if (ch === ' ') return null;
  if (script === 'y' && EFC_GLYPH_YANTIS[ch.toLowerCase()]) return EFC_GLYPH_YANTIS[ch.toLowerCase()];
  return EFC_GLYPH_LATIN[ch.toUpperCase()] || null;
}
/* Draws one glyph at (x, y) (top left of the cap line) with cell size s; seed gives the same jitter every redraw */
function efcGlyphDraw(g, rowsText, x, y, s, seed) {
  const G = efcGlyphStrokes(rowsText), R = rngOf(seed), slant = 0.2;
  const P = (c, r) => [x + (c + 0.5) * s + (3.5 - r) * s * slant + R.range(-0.12, 0.12) * s, y + (r + 0.5) * s + R.range(-0.12, 0.12) * s];
  g.beginPath();
  for (const [c0, r0, c1, r1] of G.segs) { const a = P(c0, r0), b = P(c1, r1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
  g.stroke();
  for (const [c, r] of G.dots) { const a = P(c, r); g.beginPath(); g.arc(a[0], a[1], g.lineWidth * 0.55, 0, TAU); g.fill(); }
}

/* ---------- A wall text: canvas, plane, decode state ---------- */
/* o: { lines, s (cell px), style 'projected'|'painted', color, w (plane width m), pos [x, y, z], rotY } */
function efcWallText(o) {
  const cols = Math.max(...o.lines.map((l) => l.length)), s = o.s, pad = Math.round(s * 2.5);
  const cv = document.createElement('canvas'); cv.width = Math.ceil(cols * 6 * s + pad * 2); cv.height = Math.ceil(o.lines.length * 10.5 * s + pad * 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const h = o.w * cv.height / cv.width, geo = new THREE.PlaneGeometry(o.w, h);
  const projected = o.style === 'projected';
  const mat = projected
    ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.5, 1.38, 1.18), toneMapped: true })
    : new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...o.pos); mesh.rotation.y = o.rotY; mesh.name = 'range wall text';
  mesh.renderOrder = projected ? 3 : 2;
  const chars = [];
  o.lines.forEach((line, li) => [...line].forEach((ch, ci) => {
    if (ch === ' ') return;
    chars.push({ ch, li, ci, at: 0.75 * (ci / Math.max(1, cols - 1)) * 0.8 + 0.2 * Math.random() + 0.05 * li });
  }));
  const T = { o, cv, g: cv.getContext('2d'), tex, mesh, chars, pad, p: 0, sig: '', drawT: 0, look: false, home: mesh.position.clone(), seed: Math.floor(Math.random() * 1e6) };
  efcWallTextDraw(T, true);
  return T;
}
/* The script each character shows now: Yantis, English, or a scramble glyph close to its turn */
function efcWallTextState(T) {
  const tick = Math.floor(performance.now() / 70);
  return T.chars.map((c, i) => {
    const d = T.p - c.at;
    if (d > 0.06) return 'l';
    if (d > -0.06 && T.p > 0 && T.p < 1) return 'x' + ((tick + i * 7) % 26);
    return 'y';
  });
}
function efcWallTextDraw(T, force) {
  const st = efcWallTextState(T), sig = st.join(',');
  if (!force && sig === T.sig) return;
  T.sig = sig;
  const { g, cv, o, pad } = T, s = o.s;
  g.clearRect(0, 0, cv.width, cv.height);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const passes = o.style === 'projected'
    ? [{ w: 1.15, blur: s * 2.6, a: 0.55 }, { w: 0.82, blur: s * 0.9, a: 1 }]
    : [{ w: 0.95, blur: 0, a: 0.9 }];
  for (const P of passes) {
    g.lineWidth = s * P.w; g.strokeStyle = g.fillStyle = o.color; g.globalAlpha = P.a;
    g.shadowColor = o.color; g.shadowBlur = P.blur;
    T.chars.forEach((c, i) => {
      const k = st[i], ch = k[0] === 'x' ? String.fromCharCode(97 + +k.slice(1)) : c.ch, script = k === 'l' ? 'l' : 'y';
      const rows = efcGlyphOf(ch, script); if (!rows) return;
      efcGlyphDraw(g, rows, pad + c.ci * 6 * s, pad + c.li * 10.5 * s, s, T.seed + i * 131 + (k === 'l' ? 7 : 0));
    });
  }
  g.globalAlpha = 1; g.shadowBlur = 0;
  T.tex.needsUpdate = true;
}

/* ---------- The projector: device, beam, light pool ---------- */
function efcWallSoftTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}
/* lens: [x, y, z]; T: the projected text it lights */
function efcWallProjector(lens, T) {
  const grp = new THREE.Group(); grp.name = 'range projector';
  // the device on its wall bracket
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x2b2e30, roughness: 0.6, metalness: 0.4 }));
  body.position.set(lens[0] - 0.17, lens[1], lens[2]); grp.add(body);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.04), body.material); arm.position.set(lens[0] - 0.36, lens[1] - 0.04, lens[2]); grp.add(arm);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.8) }));
  glass.position.set(lens[0] + 0.001, lens[1], lens[2]); glass.rotation.y = Math.PI / 2; grp.add(glass);
  // the beam: a thin pyramid from the lens to the corners of the text, additive, very faint
  T.mesh.updateMatrixWorld(true);
  const hw = T.mesh.geometry.parameters.width / 2, hh = T.mesh.geometry.parameters.height / 2;
  const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(T.mesh.matrixWorld));
  const L = new THREE.Vector3(...lens), pos = [];
  for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4]; pos.push(L.x, L.y, L.z, a.x, a.y, a.z, b.x, b.y, b.z); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setAttribute('color', new THREE.Float32BufferAttribute(pos.map((_, i) => (Math.floor(i / 3) % 3 === 0 ? 1 : 0.15)), 3));
  const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffe2b0, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.renderOrder = 4; grp.add(beam);
  // the light the text throws: a warm pool on the wall around it and on the table top below
  const soft = efcWallSoftTex();
  const poolMat = new THREE.MeshBasicMaterial({ map: soft, color: 0xffd9a0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2.6, hh * 3.2), poolMat);
  pool.position.copy(T.mesh.position); pool.position.x -= 0.004; pool.rotation.y = T.mesh.rotation.y; pool.renderOrder = 2; grp.add(pool);
  const C = EFC_RANGE.cab, top = new THREE.Mesh(new THREE.PlaneGeometry(C.x1 - C.x0 + 0.2, hw * 2.2), poolMat.clone());
  top.material.opacity = 0.1; top.rotation.x = -Math.PI / 2; top.position.set((C.x0 + C.x1) / 2, C.h + 0.004, T.mesh.position.z); grp.add(top);
  EFC_WALL.projector = { grp, beam, pool, poolTop: top, glass };
  return grp;
}

/* ---------- Building, looking, animating ---------- */
function efcRangeWallTexts() {
  const root = new THREE.Group(); root.name = 'range wall texts';
  EFC_WALL.texts = [];
  const W = EFC_RANGE_W, C = EFC_RANGE.cab, zMid = C.z0 + 6.5;
  // projected rules above the table, on the left wall (faces -x)
  const rules = efcWallText({ lines: ['RANGE 1 / LIVE FIRE', 'MUZZLE DOWNRANGE. FINGER OFF THE TRIGGER.', 'CLEAR YOUR WEAPON BEFORE YOU LEAVE THE LINE.'],
    s: 9, style: 'projected', color: 'rgb(255,238,206)', w: 11.5, pos: [W - 0.03, 2.75, zMid], rotY: -Math.PI / 2 });
  // painted, huge: the right long wall (faces +x) and the far wall (faces -z)
  const land = efcWallText({ lines: ['THEY HAVE TAKEN YOUR LAND'], s: 14, style: 'painted', color: 'rgb(214,206,192)', w: 17.5, pos: [-W + 0.02, 2.95, 31], rotY: Math.PI / 2 }); // on the canvas sheet past the balcony doorway (BD-23)
  const home = efcWallText({ lines: ['YANTIS IS', 'YOUR HOME'], s: 18, style: 'painted', color: 'rgb(150,36,28)', w: 10.5, pos: [0, 2.6, EFC_RANGE_Z[1] - 0.05], rotY: Math.PI }); // on the far wall's canvas sheet
  for (const T of [rules, land, home, ...efcRoomsTexts()]) { root.add(T.mesh); EFC_WALL.texts.push(T); }
  root.add(efcWallProjector([-W + 0.42, 3.95, zMid], rules));
  return root;
}
/* Every frame on the range: which text the player looks straight at (centre ray, within 45 m), decode progress, wobble and flicker */
function efcWallFrame(dt) {
  if (!EFC_WALL.texts.length) return;
  let looked = null;
  if (MATCH.state === 'playing' && PL.ent.alive) {
    const R = EFC_WALL.ray || (EFC_WALL.ray = new THREE.Raycaster());
    R.setFromCamera({ x: 0, y: 0 }, camera); R.far = 45;
    const hit = R.intersectObjects(EFC_WALL.texts.map((T) => T.mesh), false)[0];
    looked = hit ? hit.object : null;
  }
  const now = performance.now() / 1000;
  for (const T of EFC_WALL.texts) {
    T.look = T.mesh === looked;
    T.p = clamp(T.p + (T.look ? dt / EFC_WALL_DECODE_IN : -dt / EFC_WALL_DECODE_OUT), 0, 1.06);
    efcWallTextDraw(T, false);
    if (T.o.style === 'projected') {
      // the projector shakes a little on its bracket: a slow drift and a fine tremble, and the lamp breathes
      const wob = Math.sin(now * 1.7) * 0.006 + Math.sin(now * 13.3 + 1.1) * 0.0018;
      T.mesh.position.set(T.home.x, T.home.y + Math.sin(now * 2.3 + 0.4) * 0.005 + Math.sin(now * 17.1) * 0.0012, T.home.z + wob);
      T.mesh.rotation.x = Math.sin(now * 1.1) * 0.002;
      const flick = 0.93 + 0.05 * Math.sin(now * 7.9) + 0.02 * Math.sin(now * 31.7) - (Math.random() < 0.01 ? 0.12 : 0);
      T.mesh.material.opacity = flick;
      const P = EFC_WALL.projector;
      if (P) { P.beam.material.opacity = 0.05 * flick; P.pool.material.opacity = 0.16 * flick; P.poolTop.material.opacity = 0.1 * flick; }
    }
  }
}
