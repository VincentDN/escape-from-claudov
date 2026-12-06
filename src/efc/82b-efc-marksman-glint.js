/* C4 Marksman Warden, what every machine sees: the scope glint while he aims (a hard star flare in front of his scope, brightest when his
   rifle points at you, sized with distance so it reads across the map), his fall off the roof when killed (startRagdoll gets an outward
   push), and his state for the guests (netPresence p.mks: 1 Marksman, 2 Marksman aiming; netApply -> efcMkNet). Brain: 82-efc-marksman.js. */
const EFC_MKG = { tex: null, sprites: new Map() };

function efcMkGlintTexture() {
  if (EFC_MKG.tex) return EFC_MKG.tex;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), h = S / 2;
  const core = g.createRadialGradient(h, h, 0, h, h, h * 0.42);
  core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(0.3, 'rgba(250,252,255,1)'); core.addColorStop(0.6, 'rgba(200,225,255,0.4)'); core.addColorStop(1, 'rgba(180,210,255,0)');
  g.fillStyle = core; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'lighter';
  // the star: a long horizontal lens streak (reads even against a white sky), a shorter vertical one, two thin diagonals
  for (const [w, l, a] of [[7, h, 0], [5, h * 0.7, Math.PI / 2], [3, h * 0.38, Math.PI / 4], [3, h * 0.38, -Math.PI / 4]]) {
    g.save(); g.translate(h, h); g.rotate(a);
    const s = g.createLinearGradient(-l, 0, l, 0);
    s.addColorStop(0, 'rgba(170,205,255,0)'); s.addColorStop(0.35, 'rgba(215,232,255,0.7)'); s.addColorStop(0.5, 'rgba(255,255,255,1)'); s.addColorStop(0.65, 'rgba(215,232,255,0.7)'); s.addColorStop(1, 'rgba(170,205,255,0)');
    g.fillStyle = s; g.fillRect(-l, -w / 2, 2 * l, w); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (EFC_MKG.tex = t);
}
function efcMkGlintSprite(e) {
  let s = EFC_MKG.sprites.get(e);
  if (s) return s;
  s = new THREE.Sprite(new THREE.SpriteMaterial({ map: efcMkGlintTexture(), color: new THREE.Color(5, 5.6, 7), blending: THREE.AdditiveBlending,
    depthWrite: false, depthTest: true, transparent: true, toneMapped: false, fog: false }));
  s.renderOrder = 20; s.frustumCulled = false; s.visible = false;
  scene.add(s); EFC_MKG.sprites.set(e, s);
  return s;
}
/* Glint strength for the camera: 0 when he does not aim, up to 1 when the rifle points at the viewer (a 40 degree cone, softened) */
function efcMkGlintLevel(e, cam) {
  if (!e.efcMarksman || !e.alive || !(e.efcMkGlint > 0)) return 0;
  const fx = -Math.sin(e.yaw) * Math.cos(e.pitch || 0), fy = Math.sin(e.pitch || 0), fz = -Math.cos(e.yaw) * Math.cos(e.pitch || 0);
  const dx = cam.x - e.pos.x, dy = cam.y - (e.pos.y + 1.5), dz = cam.z - e.pos.z, d = Math.hypot(dx, dy, dz) || 1;
  const dot = (fx * dx + fy * dy + fz * dz) / d;
  return clamp((dot - 0.55) / 0.35, 0, 1) * 0.85 + 0.15 * clamp(dot, 0, 1);
}
function efcMkGlintUpdate() {
  const cam = camera.position, now = performance.now() / 1000;
  for (const [e, s] of EFC_MKG.sprites) if (!entities.includes(e)) { scene.remove(s); EFC_MKG.sprites.delete(e); }
  for (const e of entities) {
    if (!e.efcMarksman || e === PL.ent) continue;
    const k = efcMkGlintLevel(e, cam), s = k > 0 || EFC_MKG.sprites.has(e) ? efcMkGlintSprite(e) : null;
    if (!s) continue;
    s.visible = k > 0.02;
    if (!s.visible) continue;
    const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), head = e.model && e.model.J ? e.model.J[J_HEAD] : null;
    s.position.set(head ? head.x : e.pos.x, (head ? head.y : e.pos.y + 1.55) - 0.04, head ? head.z : e.pos.z).add(new V3(fx * 0.55, Math.sin(e.pitch || 0) * 0.55, fz * 0.55));
    const d = s.position.distanceTo(cam), pulse = 0.82 + 0.18 * Math.sin(now * 11 + e.id) + 0.12 * Math.sin(now * 3.1);
    const size = Math.max(1.3, d * 0.13) * (0.4 + 0.6 * k) * pulse; // about 7.5 degrees wide at any range, the bright core about 2 (owner: 30 % bigger, 6 Dec)
    s.scale.set(size, size, 1);
    s.material.opacity = clamp(k * 1.15, 0, 1);
  }
}
function efcMkGlintClear() { for (const s of EFC_MKG.sprites.values()) scene.remove(s); EFC_MKG.sprites.clear(); }
efcOn('tick', efcMkGlintUpdate);
efcOn('raid:over', efcMkGlintClear);
efcOn('match:left', efcMkGlintClear);

/* ---------- He falls off his roof: an outward push on the ragdoll (host, solo and guests alike) ---------- */
/* The nearest open roof edge: the direction (of 16) in which the ground first drops 2 m below him with nothing in the way, and how far it
   is (null: none within 9 m) */
function efcMkEdge(e) {
  let best = null;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU, dx = Math.sin(a), dz = Math.cos(a);
    for (let d = 0.5; d <= 9 && (!best || d < best.d); d += 0.5) {
      const x = e.pos.x + dx * d, z = e.pos.z + dz * d;
      if (groundHeight(x, z, e.pos.y + 0.6, 0.3) < e.pos.y - 2) {
        const q = d + 0.4, y = e.pos.y, clear = (h) => lineClear(new V3(e.pos.x, y + h, e.pos.z), new V3(e.pos.x + dx * q, y + h, e.pos.z + dz * q));
        if (clear(0.45) && clear(0.95)) best = { dir: new V3(dx, 0, dz), d }; // nothing (railing, parapet) holds the body back
        break;
      }
    }
  }
  return best;
}
function efcMkFallForce(e) {
  const edge = efcMkEdge(e), f = e.lastForce, dir = edge ? edge.dir.clone() : new V3(-Math.sin(e.yaw), 0, -Math.cos(e.yaw));
  if (f && f.dir) dir.addScaledVector(new V3(f.dir.x, 0, f.dir.z).normalize(), 0.25);
  const far = edge ? edge.d : 1;
  e.lastForce = { dir: dir.normalize(), mag: 3.4 + far * 1.1, lift: 2.2 + far * 0.25, part: f ? f.part : 'body', radial: true };
}
const efcMkStartRagdollBase = startRagdoll;
startRagdoll = function (e) { // eslint-disable-line no-func-assign
  if (e && e.efcMarksman && efcRaidMode() && e.pos.y - gy0(e.pos.x, e.pos.z) > 1.5) efcMkFallForce(e);
  return efcMkStartRagdollBase(e);
};

/* ---------- Online: the guests' copy knows he is the Marksman and when he aims ---------- */
function efcMkPub(e) { return e.efcMarksman ? (e.efcMkGlint > 0 ? 2 : 1) : undefined; }
function efcMkNet(e, v) {
  if (!e || !e.remoteBot) return;
  e.efcMarksman = v === 1 || v === 2; e.efcMkGlint = v === 2 ? 1 : 0;
}
