/* First-person weapon packs: a third-party GLB (arms, gun and clips) replaces our viewmodel for the M4, AK-47, G3, L96, Remington 870 and SPAS-12.
   Owner, 6 Dec 2026: "replace M4 AK G3 and sniper on beta with these full models and animations packs and see how it runs";
   rights checked and cleared by the owner the same day. Credits (CC BY 4.0, G3 pack CC BY-SA 4.0): NOTICE.md.
   Files: the public repository holds them only sealed (assets/fppack-sealed.enc, tools/dev/anim/sealed-fppack.sh); the Pages
   workflow opens them into assets/fppack/, build.py publishes dist/fppack/<name>.<hash>.glb and lists them in <meta name="efc-fppack">.
   No file, a load error or the setting off (Interface, "Weapon packs"): our own procedural viewmodel, as before.
   How it plays: the pack hangs under VM.holder, fitted once so its gun lies on ours (bounding boxes, then EFC_FPPACK.guns[id].fit),
   so hip, aim, sway and our spring recoil still move it; its clips give the arms and the gun's own motion:
   idle (eased back and forth at half speed, or the pack's own loop), fire (single shots from the hip; automatic and aimed fire keep our spring recoil only), reload and empty reload (fitted to the engine's reload time), bolt (L96), pump and shell-by-shell loading (shotguns), draw.
   Any other action (mag check, inspect...) keeps the pack at rest while the engine moves the view; a change of clip cross-fades. */
Settings.efcFpPack ??= true;
const EFC_FPPACK = {
  guns: {
    // hip / aim: hand-tuned placement against the Riposte originals at 1080p, FOV 62 (6 Dec, tools/dev/efc/fppack-ads.mjs):
    // [x, y, z cm, pitch, yaw, roll deg] about our sight point, added after the box fit and blended by the aim (80c efcFpPackTune)
    // [clip, from s, to s]: DJMaesen packs hold every action in one 'allanims' timeline (cut points measured 6 Dec from the bolt,
    // magazine and wrist tracks; idle cuts re-measured from the gun's speed so they hold no tail of the draw or the next clip: the
    // owner saw that tail as a twitch); the M4 pack has separate clips
    m4: { file: 'm4', gunGeomScale: 1e-4, hip: [3, -2, 0, 0, 0, 0], aim: [0.2, -1.9, -12, 3.5, 0.6, 0], clips: { idle: ['Armature|Shoot', 0, 0], fire: ['Armature|Shoot', 0, 0.417], reload: ['Armature|Reload', 0, 2.083],
      reloadEmpty: ['Armature|Reload', 0, 2.083], draw: ['Armature|Take', 0, 0.625] } },
    ak47: { file: 'ak', hip: [0, 2, 6, 0, 0, 0], aim: [-1.1, 3.4, -22, 3.1, -0.4, 0], clips: { idle: ['allanims', 6.7, 7.35], fire: ['allanims', 0, 0.3], reloadEmpty: ['allanims', 0.3, 3.3],
      reload: ['allanims', 3.3, 5.07], draw: ['allanims', 5.07, 6.45] } },
    g3: { file: 'g3', hip: [0, 3, 5, 0, 0, 0], aim: [0.2, 2.4, -10, 0.3, 1.2, 0], clips: { idle: ['allanims', 6.68, 7.55], fire: ['allanims', 0, 0.3], reloadEmpty: ['allanims', 0.3, 2.95],
      reload: ['allanims', 3.0, 4.95], draw: ['allanims', 4.95, 6.6] } },
    l96: { file: 'sniper', clips: { idle: ['allanims', 5.02, 5.95], fire: ['allanims', 0, 0.3], bolt: ['allanims', 0.3, 1.7],
      reload: ['allanims', 1.7, 3.3], reloadEmpty: ['allanims', 1.7, 3.3], draw: ['allanims', 3.3, 5.0] } },
    // shotguns: pump after each shot, shells loaded one by one (start, one per shell, end); the Remington pack has no draw clip
    rem870: { file: 'rem870', idleLoop: true, loose: /12ge/, hip: [0, 2, 0, 0, 0, 0], aim: [-2, 2.4, -40, 3.7, -1, 0], arms: /\smaterial$/, clips: { idle: ['Armature|SG_FPS_Idle', 0, 2.48], fire: ['Armature|SG_FPS_Shot', 0, 0.35],
      pump: ['Armature|SG_FPS_Shot', 0.35, 0.98], shellStart: ['Armature|SG_FPS_Reload', 0, 0.6], shell: ['Armature|SG_FPS_Reload', 1.73, 3.07],
      shellEnd: ['Armature|SG_FPS_Reload', 5.2, 6.8] } },
    spas12: { file: 'spas12', idleLoop: true, hip: [0, 3, 3, 0, 0, 0], aim: [1, -1.5, -16, 4.6, 3, -2], fitSkip: /Case/, fit: { s: 0.58, p: [0.015, 0.05, 0.03] }, clips: { idle: ['RIG_UE5_Comando_Idle', 0, 2.5], fire: ['RIG_UE5_Comando_Fire', 0, 0.8],
      pump: ['RIG_UE5_Comando_Accion_Fire', 0, 1.25], shellStart: ['RIG_UE5_Comando_IdleToReload', 0, 1.0], shell: ['RIG_UE5_Comando_Reload', 0, 1.667],
      shellEnd: ['RIG_UE5_Comando_ReloadToIdle', 0, 0.917], draw: ['RIG_UE5_Comando_Equip', 0, 1.167] } },
  },
  blend: 0.12, // seconds of cross-fade between two clips
  packs: {}, // file -> { state: 'loading'|'ready'|'failed', root, mixer, clips, gunMeshes, fit }
  st: { id: '', clip: '', t: 0, fireT: -1, trig: 0, drawT: -1, lowWas: 1, hidden: null },
};

const EFC_FPPACK_ACTIONS = new Set(['bolt', 'pump', 'shellStart', 'shell', 'shellEnd']); // engine actions a pack may have a clip for
function efcFpPackUrls() {
  if (EFC_FPPACK.urls) return EFC_FPPACK.urls;
  try { const m = document.querySelector('meta[name="efc-fppack"]'); EFC_FPPACK.urls = (m && m.content && JSON.parse(m.content)) || {}; } catch (e) { EFC_FPPACK.urls = {}; }
  return EFC_FPPACK.urls;
}
/* the pack for the gun in hand, started loading on first use; null until it is ready */
function efcFpPackFor(def) {
  if (Settings.efcFpPack === false || !def || typeof THREE.GLTFLoader !== 'function') return null;
  const G = EFC_FPPACK.guns[def.id]; if (!G) return null;
  const url = efcFpPackUrls()[G.file]; if (!url) return null;
  let P = EFC_FPPACK.packs[G.file];
  if (!P) {
    P = EFC_FPPACK.packs[G.file] = { state: 'loading' };
    new THREE.GLTFLoader().load(url, (g) => efcFpPackSetup(P, g, G), undefined, (e) => { P.state = 'failed'; console.warn('fppack ' + G.file + ': ' + (e && e.message)); });
  }
  return P.state === 'ready' ? P : null;
}
function efcFpPackSetup(P, g, G) {
  P.G = G;
  const root = g.scene, gunMeshes = [];
  root.traverse((o) => {
    if (o.isLight) o.visible = false;
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.userData.noPrepass = true;
    if (!(G.arms || /arm|dmc5|glove|skin|shirt|gear/i).test(o.name + ' ' + (o.material && o.material.name))) gunMeshes.push(o);
  });
  // the M4 pack's gun is stored 10,000 times too large and upside down next to its arms (an export slip): put back in the arms' space
  if (G.gunGeomScale) for (const o of gunMeshes) { o.geometry.scale(G.gunGeomScale, G.gunGeomScale, G.gunGeomScale); o.geometry.rotateX(Math.PI); }
  const holder = new THREE.Group(); holder.name = 'efcFpPack'; holder.add(root); holder.visible = false;
  P.root = holder; P.mixer = new THREE.AnimationMixer(root); P.clips = {}; P.clipsB = {}; P.gunMeshes = gunMeshes; P.fit = null;
  for (const c of g.animations) P.clips[c.name] = c;
  P.state = 'ready';
  if (typeof efcEmit === 'function') efcEmit('fppack:ready', P);
}
/* play clip spec [name, from, to] at time t seconds into it. With dt, a change of clip cross-fades over EFC_FPPACK.blend seconds from
   the pose the previous clip was left in (two actions on separate copies of the clips: the DJMaesen packs cut every action from one
   timeline, so idle and fire are the same clip); without dt the pose is set at once (fitting). */
function efcFpPackPose(P, spec, t, dt) {
  const c = P.clips[spec[0]]; if (!c) return;
  if (!P.slots) { P.slots = [{}, {}]; P.k = 0; P.cur = 0; }
  let A = P.slots[P.cur];
  if (A.spec !== spec || dt === undefined) {
    if (dt === undefined) { P.mixer.stopAllAction(); P.slots = [{}, {}]; P.cur = 0; } else P.cur ^= 1;
    A = P.slots[P.cur];
    if (A.clip !== spec[0]) { if (A.act) A.act.stop(); const clip = P.cur ? (P.clipsB[spec[0]] || (P.clipsB[spec[0]] = c.clone())) : c; A.act = P.mixer.clipAction(clip); A.clip = spec[0]; }
    A.spec = spec; A.act.reset(); A.act.play(); A.act.paused = true; P.k = dt === undefined ? 1 : 0;
  }
  A.act.time = Math.min(spec[2], spec[1] + Math.max(0, t));
  const B = P.slots[P.cur ^ 1];
  P.k = Math.min(1, P.k + (dt || 0) / EFC_FPPACK.blend); const k = P.k * P.k * (3 - 2 * P.k);
  A.act.setEffectiveWeight(B.act ? k : 1);
  if (B.act) { if (P.k >= 1) { B.act.stop(); B.act = null; B.clip = null; B.spec = null; } else B.act.setEffectiveWeight(1 - k); }
  P.mixer.update(0);
}
/* once per pack and gun: turn, scale and move the pack so its gun lies on ours (in VM.holder space): the gun bone's longest box axis
   (the barrel) onto our -z, its tallest across axis onto our +y, then the boxes' centres and lengths matched; EFC_FPPACK.guns[id].fit
   adds a turn (r, applied after), a position (p, metres) and a scale factor (s) */
/* The pack's gun at its idle pose: rotation q turning it onto our axes (barrel -z, up +y) and its box in that turned pack space */
function efcFpPackGunFrame(P, G) {
  const keep = [P.root.position.clone(), P.root.quaternion.clone(), P.root.scale.clone()];
  try { return efcFpPackGunFrame0(P, G); } finally { // the measuring pose and frame must not leak into what is drawn
    P.root.position.copy(keep[0]); P.root.quaternion.copy(keep[1]); P.root.scale.copy(keep[2]); P.root.updateMatrixWorld(true);
    P.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.update(); });
  }
}
function efcFpPackGunFrame0(P, G) {
  efcFpPackPose(P, G.clips.idle, 0);
  P.root.position.set(0, 0, 0); P.root.quaternion.identity(); P.root.scale.setScalar(1); P.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(P.root.matrixWorld).invert(), F = G.fit || {};
  // gun axes from its vertices (principal axes, in the pack's root space): barrel = longest, up = next; signs from the hands (the
  // support hand is ahead of the firing hand) and the magazine (below the gun)
  const fitMeshes = G.fitSkip ? P.gunMeshes.filter((o) => !G.fitSkip.test(o.name + ' ' + (o.material && o.material.name))) : P.gunMeshes;
  const pts = efcFpPackPoints(fitMeshes, inv), c = new V3(); for (const p of pts) c.add(p); c.multiplyScalar(1 / pts.length);
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of pts) { const d = [p.x - c.x, p.y - c.y, p.z - c.z]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a * 3 + b] += d[a] * d[b]; }
  const eig = (skip) => { let v = new V3(1, 0.3, 0.2); for (let k = 0; k < 60; k++) { if (skip) v.sub(skip.clone().multiplyScalar(v.dot(skip))); v = new V3(C[0] * v.x + C[1] * v.y + C[2] * v.z, C[3] * v.x + C[4] * v.y + C[5] * v.z, C[6] * v.x + C[7] * v.y + C[8] * v.z).normalize(); } if (skip) v.sub(skip.clone().multiplyScalar(v.dot(skip))).normalize(); return v; };
  const fwd = eig(null), up = eig(fwd), at = (re) => { let o = null; P.root.traverse((n) => { if (!o && re.test(n.name)) o = n; }); return o ? new V3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)) : null; };
  const hR = at(/^(R_wrist|Hand\.?_?R_|DEF-hand\.?R_)/), hL = at(/^(L_wrist|Hand\.?_?L_|DEF-hand\.?L_)/);
  if (hR && hL && fwd.dot(hL.clone().sub(hR)) < 0) fwd.negate();
  if (F.flipFwd) fwd.negate();
  const magMesh = P.gunMeshes.find((o) => /^(mag|clip)/i.test(o.name)), magBone = at(/^Mag(_|$)/);
  const mc = magMesh ? efcFpPackPoints([magMesh], inv).reduce((a, p) => a.add(p), new V3()).multiplyScalar(1 / Math.max(1, efcFpPackPoints([magMesh], inv).length)) : magBone;
  if (mc) { if (up.dot(mc.clone().sub(c)) > 0) up.negate(); } else if (hR && hL) { // no magazine (shotguns): up is from the hands to the gun's axis
    up.copy(c).sub(hR.clone().add(hL).multiplyScalar(0.5)); up.sub(fwd.clone().multiplyScalar(up.dot(fwd))).normalize();
  }
  if (F.flipUp) up.negate();
  const src = new THREE.Matrix4().makeBasis(new V3().crossVectors(up, fwd.clone().negate()), up, fwd.clone().negate());
  const q = new THREE.Quaternion().setFromRotationMatrix(src).invert();
  P.axdbg = { hR: hR && hR.toArray().map((v) => +v.toFixed(2)), hL: hL && hL.toArray().map((v) => +v.toFixed(2)), c: c.toArray().map((v) => +v.toFixed(2)), fwd: fwd.toArray().map((v) => +v.toFixed(2)), up: up.toArray().map((v) => +v.toFixed(2)), hands: !!(hR && hL), mag: magMesh ? magMesh.name : !!magBone };
  q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(F.r || [0, 0, 0]))));
  const box = new THREE.Box3(), tmp = new THREE.Box3(), rotInv = new THREE.Matrix4().makeRotationFromQuaternion(q).multiply(inv);
  for (const o of fitMeshes) efcFpPackMeshBox(o, rotInv, box);
  return { q, box, rotInv, fitMeshes, F };
}
function efcFpPackFit(P, G, m) {
  const { q, box, F } = efcFpPackGunFrame(P, G), tmp = new THREE.Box3();
  VM.holder.updateMatrixWorld(true);
  const hinv = new THREE.Matrix4().copy(VM.holder.matrixWorld).invert(), ours = new THREE.Box3();
  P.dbg = 0; const hid = EFC_FPPACK.st.hidden && EFC_FPPACK.st.hidden.gun === m ? EFC_FPPACK.st.hidden.list : []; // ours may already be hidden (a refit)
  m.group.traverse((o) => { if (!o.isMesh || !(o.visible || hid.includes(o)) || efcFpPackInFlash(o)) return; P.dbg++; o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(hinv, o.matrixWorld)); ours.union(tmp); });
  const ps = box.getSize(new V3()), os = ours.getSize(new V3());
  const s = (os.z / Math.max(1e-6, ps.z)) * (F.s || 1);
  const pc = box.getCenter(new V3()), oc = ours.getCenter(new V3());
  P.sight = undefined; // the sight vertices are found again for this fit
  P.fit = { s, q, p: oc.sub(pc.multiplyScalar(s)).add(new V3(...(F.p || [0, 0, 0]))), gun: m, packSize: ps.toArray(), ourSize: os.toArray(), n: P.dbg };
}

/* every 5th vertex of the meshes, posed (skinned: through their bones), in the space inv maps world into */
function efcFpPackPoints(meshes, inv) {
  const out = [];
  for (const o of meshes) {
    const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), pos = o.geometry.attributes.position;
    if (o.isSkinnedMesh) o.skeleton.update();
    for (let i = 0; i < pos.count; i += 5) { const v = new V3().fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.boneTransform(i, v); out.push(v.applyMatrix4(M)); }
  }
  return out;
}
/* a mesh's posed bounding box in the space inv maps world into (skinned meshes: every 7th vertex through its bones) */
function efcFpPackMeshBox(o, inv, box) {
  const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), v = new V3(), pos = o.geometry.attributes.position;
  if (o.isSkinnedMesh) { o.skeleton.update(); for (let i = 0; i < pos.count; i += 7) { v.fromBufferAttribute(pos, i); o.boneTransform(i, v); box.expandByPoint(v.applyMatrix4(M)); } return; }
  o.geometry.computeBoundingBox(); box.union(new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(M));
}
function efcFpPackActive() { const S = EFC_FPPACK.st; return !!S.on; }
/* 06-weapons.js: the engine's own action pose (reload tilt) is left out while the pack plays that action */
function efcFpPackOwnsPose() { return !!(EFC_FPPACK.st.on && VM.action && EFC_FPPACK.st.clip && EFC_FPPACK.st.clip !== 'idle'); }

/* which clip and how far into it, or null to hand back to our procedural viewmodel */
function efcFpPackClip(G, dt) {
  const S = EFC_FPPACK.st, C = G.clips;
  if (VM.action) {
    const u = VM.actionDur ? Math.min(1, VM.actionT / VM.actionDur) : 0;
    const name = VM.action === 'reload' ? (VM.actionData && VM.actionData.empty ? 'reloadEmpty' : 'reload') : EFC_FPPACK_ACTIONS.has(VM.action) ? VM.action : null;
    if (!name || !C[name]) { S.last = null; return { name: 'idle', t: 0, other: true }; } // mag check, inspect...: the pack stays, at rest (no swap to our arms)
    S.gap = 0; S.last = { name, t: u * (C[name][2] - C[name][1]) };
    return S.last;
  }
  // between two engine shell actions there can be a frame or two with no action: hold the last pose instead of flashing to idle
  if (S.last && /^shell(Start)?$/.test(S.last.name) && (S.gap += dt) < 0.2) return S.last;
  S.last = null;
  if (VM.trigT > S.trig + 1e-4 && !(VM.curDef && VM.curDef.auto) && VM.ads < 0.5) S.fireT = 0; // a shot (vmKick sets VM.trigT); automatic or aimed: our spring recoil alone (owner: restarting the clip each round twitched)
  S.trig = VM.trigT;
  if (S.fireT >= 0 && C.fire) { S.fireT += dt; if (S.fireT < C.fire[2] - C.fire[1]) return { name: 'fire', t: S.fireT }; S.fireT = -1; }
  if (S.gunWas !== VM.cur) { S.gunWas = VM.cur; S.drawT = 0; } // a gun drawn (not the lowering near walls, which only moves the view)
  if (S.drawT >= 0 && C.draw) { S.drawT += dt; if (S.drawT < C.draw[2] - C.draw[1]) return { name: 'draw', t: S.drawT }; S.drawT = -1; }
  // idle back and forth: a cut of a longer timeline does not end where it starts, a plain loop would jump each time round
  // eased (no hard turn at the ends) and at half speed (owner: "loops too fast"); a pack's own idle clip (G.idleLoop) loops as made
  const len = Math.max(1e-3, C.idle[2] - C.idle[1]); if (C.idle[2] <= C.idle[1]) return { name: 'idle', t: 0 };
  if (G.idleLoop) { S.idleT = ((S.idleT || 0) + dt) % len; return { name: 'idle', t: S.idleT }; }
  S.idleT = ((S.idleT || 0) + dt * 0.5) % (2 * len);
  return { name: 'idle', t: len * (1 - Math.cos(Math.PI * S.idleT / len)) / 2 };
}

/* our gun's meshes (not the muzzle flash) and arms hidden or shown */
function efcFpPackHideOurs(m, hide) {
  const S = EFC_FPPACK.st;
  if (hide) {
    if (!S.hidden || S.hidden.gun !== m) { if (S.hidden) efcFpPackHideOurs(S.hidden.gun, false); S.hidden = { gun: m, list: [] }; m.group.traverse((o) => { if (o.isMesh && o !== VM.flash && !efcFpPackInFlash(o)) S.hidden.list.push(o); }); }
    for (const o of S.hidden.list) o.visible = false;
    setArmVisible(VM.arms.L, false); setArmVisible(VM.arms.R, false); if (VM.watch) VM.watch.visible = false;
  } else if (S.hidden && S.hidden.gun === m) { for (const o of S.hidden.list) o.visible = true; if (m.mag) m.mag.visible = !m.tubeFed; S.hidden = null; }
}
function efcFpPackInFlash(o) { for (let p = o; p; p = p.parent) if (p === VM.flash) return true; return false; }

/* 06-weapons.js, end of the viewmodel update (after our arms are placed): pose the pack or hand back */
function efcFpPackUpdate(m, def, dt) {
  const S = EFC_FPPACK.st, G = def && EFC_FPPACK.guns[def.id], P = G ? efcFpPackFor(def) : null;
  for (const k in EFC_FPPACK.packs) { const Q = EFC_FPPACK.packs[k]; if (Q.root && Q !== P) Q.root.visible = false; }
  const clip = P ? efcFpPackClip(G, dt) : null;
  S.on = !!clip; S.clip = clip ? clip.name : '';
  if (!clip) { if (S.hidden) efcFpPackHideOurs(S.hidden.gun, false); return; }
  if (P.root.parent !== VM.holder) VM.holder.add(P.root);
  if (!P.fit || P.fit.gun !== m) efcFpPackFit(P, G, m);
  efcFpPackPose(P, G.clips[clip.name], clip.t, dt);
  P.root.position.copy(P.fit.p); P.root.quaternion.copy(P.fit.q); P.root.scale.setScalar(P.fit.s);
  efcFpPackTune(P, G, m, smoothstep(0, 1, VM.ads)); // hand-tuned hip and aimed placement per gun (80c-efc-fppack-sights.js)
  P.root.visible = VM.sling < 0.5;
  efcFpPackLoose(P, G, clip.name); // loose rounds shown only while loading them
  efcFpPackHideOurs(m, true);
}

/* all packs start loading shortly after the page opens, so world models (range table, other soldiers, loot) can use them */
setTimeout(() => { if (Settings.efcFpPack !== false) for (const id in EFC_FPPACK.guns) efcFpPackFor({ id }); }, 1500);
