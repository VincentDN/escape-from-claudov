/* C27-N (docs/plans/2026-12-06-hit-reactions.md, owner 6 Dec 2026): the player knows when a bullet nearly hit him.
   Each shot line that is not his own (bots on the host or in solo, src/07-bots.js; every shot replayed from another machine,
   src/09c-net.js) is tested against the camera. Within EFC_NM.r of the head:
   - ear: the fly-by whiz under EFC_NM.rWhiz (any gun). The supersonic crack of rifles stays in 58-efc-gunfire-bands.js (C21-7),
     timed on the bullet; nothing here rings: ear ringing is for explosions and the execution shot only, never for gunfire;
   - eye: a short CRT edge hint on the side the bullet passed, in the bodycam style (the edge darkens, a few scanlines tear);
     no crosshair, no arrow;
   - body: the engine's suppression shake (PL.suppress).
   Each machine works out its own player's near misses; nothing is replicated. Raid only (the engine's whiz stays outside raids).
   Reduced motion: no tear jitter, the edge only fades. */
EFC.cfg.nearMiss = true;
const EFC_NM = { r: 2.5, rWhiz: 1.4, minS: 3, gapFx: 0.07, gapWhiz: 0.05, fxT: -9, whizT: -9, n: 0, last: null, el: null, log: null };
const _efcNmA = new V3(), _efcNmQ = new THREE.Quaternion();
const EFC_NM_CSS = `
#efcNM { position: fixed; inset: 0; z-index: 29; pointer-events: none; overflow: hidden; opacity: 0; --o: .5; --a: 0deg; }
#efcNM i { position: absolute; left: 50%; top: 50%; width: 160vmax; height: 160vmax; margin: -80vmax 0 0 -80vmax; transform: rotate(var(--a));
  background: linear-gradient(90deg, transparent 58%, rgba(0,0,0,.35) 64%, rgba(0,0,0,.8) 72%); }
#efcNM b { position: absolute; top: 0; bottom: 0; width: 22%;
  background: repeating-linear-gradient(0deg, rgba(246,244,236,.16) 0 1px, transparent 1px 3px);
  -webkit-mask-image: linear-gradient(var(--m), #000, transparent); mask-image: linear-gradient(var(--m), #000, transparent); }
#efcNM.l b { left: 0; --m: 90deg; } #efcNM.r b { right: 0; --m: 270deg; }
#efcNM.on { animation: efcNM .34s ease-out; } #efcNM.on b { animation: efcNMTear .34s steps(4); }
@keyframes efcNM { 0% { opacity: var(--o); } 30% { opacity: calc(var(--o) * .8); } 100% { opacity: 0; } }
@keyframes efcNMTear { 0% { transform: translateX(0); } 25% { transform: translateX(-1.2%); } 50% { transform: translateX(.8%); } 75% { transform: translateX(-.4%); } 100% { transform: none; } }
@media (prefers-reduced-motion: reduce) { #efcNM.on b { animation: none; } }
`;

/* Pure: where a bullet from origin along dir (unit), stopped at endT, passes the point eye. null when it does not get past minS. */
function efcNmPass(origin, dir, endT, eye, minS) {
  const lx = eye.x - origin.x, ly = eye.y - origin.y, lz = eye.z - origin.z;
  const s = clamp(lx * dir.x + ly * dir.y + lz * dir.z, 0, endT);
  if (s < minS) return null;
  const ax = origin.x + dir.x * s, ay = origin.y + dir.y * s, az = origin.z + dir.z * s;
  return { s, r: Math.hypot(ax - eye.x, ay - eye.y, az - eye.z), at: new V3(ax, ay, az) };
}

/* Pure: the screen angle (deg, 0 right, 90 up, CSS rotation is clockwise so it is negated by the caller) and the side (l/r) of a
   point given in camera space (x right, y up, z back) */
function efcNmScreen(x, y) {
  const a = Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3 ? 0 : Math.atan2(y, x) * 180 / Math.PI;
  return { a, side: x < 0 ? 'l' : 'r' };
}

function efcNmEl() {
  if (EFC_NM.el && EFC_NM.el.isConnected) return EFC_NM.el;
  if (!document.getElementById('efcNMCss')) { const st = document.createElement('style'); st.id = 'efcNMCss'; st.textContent = EFC_NM_CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.id = 'efcNM'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><b></b>';
  document.body.appendChild(el);
  return (EFC_NM.el = el);
}

function efcNmShow(at, k) {
  _efcNmA.copy(at).sub(camera.position).applyQuaternion(_efcNmQ.copy(camera.quaternion).invert());
  const sc = efcNmScreen(_efcNmA.x, _efcNmA.y), el = efcNmEl();
  el.classList.remove('on', 'l', 'r'); void el.offsetWidth;
  el.style.setProperty('--a', (-sc.a).toFixed(1) + 'deg'); el.style.setProperty('--o', (0.3 + 0.45 * k).toFixed(2));
  el.classList.add('on', sc.side);
  return sc;
}

/* Seams: src/07-bots.js (bot shots, host or solo) and src/09c-net.js (shots replayed from another machine), raid only */
function efcNearMiss(shooter, origin, dir, endT, hitEnt) {
  if (EFC.cfg.nearMiss === false || !efcRaidLive() || !PL.ent || !PL.ent.alive || !shooter || shooter === PL.ent || hitEnt === PL.ent) return null;
  if (allied(shooter, PL.ent)) return null;
  const p = efcNmPass(origin, dir, endT, camera.position, EFC_NM.minS);
  if (!p || p.r > EFC_NM.r) return null;
  const k = 1 - p.r / EFC_NM.r, now = MATCH.time;
  EFC_NM.n++;
  let whiz = false, sc = null;
  if (p.r < EFC_NM.rWhiz && now - EFC_NM.whizT >= EFC_NM.gapWhiz) { EFC_NM.whizT = now; whiz = true; sfxWhiz(p.at); }
  if (now - EFC_NM.fxT >= EFC_NM.gapFx) { EFC_NM.fxT = now; sc = efcNmShow(p.at, k); }
  PL.suppress = Math.min(1, PL.suppress + 0.25 * (0.4 + 0.6 * k));
  EFC_NM.last = { r: +p.r.toFixed(2), k: +k.toFixed(2), whiz, side: sc ? sc.side : null, a: sc ? Math.round(sc.a) : null };
  if (EFC_NM.log) EFC_NM.log.push(EFC_NM.last);
  return EFC_NM.last;
}

efcOn('raid:begin', () => { EFC_NM.n = 0; EFC_NM.last = null; EFC_NM.fxT = EFC_NM.whizT = -9; if (EFC_NM.el) EFC_NM.el.classList.remove('on'); });
