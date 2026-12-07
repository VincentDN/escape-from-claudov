/* PP-19-01 'pack arms' variant (pp19a, owner 7 Dec 2026: "one with the original animations and hands imported"): in first person the
   GLB's own arms, gun and clips (Idle, Shoot, Reload, Take) replace our arms and gun. A trimmed port of the 6 Dec weapon-pack player
   (branch external-weapon-pack-animation-bakes, 80-efc-fppack.js) for this one file, loaded by 18c-efc-pp19.js.
   Placement: the pack's root hangs under VM.holder exactly where our own model of the same gun is (pp19b's baked frame), so hip,
   aim, sway, our spring recoil, the muzzle flash and the sight line all match the native variant; only the arms and the clips differ.
   Clips: idle loops as made; Shoot plays when a shot goes off (restarted only once it has finished, so full-auto does not twitch);
   reload and empty reload play the Reload clip stretched over the engine's reload; the draw plays Take. Other actions (mag check,
   inspect) keep the pack at idle while the engine moves the view. A change of clip cross-fades over 0.12 s. */
const EFC_PP19PACK = {
  id: 'pp19a', blend: 0.12,
  clips: { idle: ['Akito Rig|Idle', 0, 2.083], fire: ['Akito Rig|Shoot', 0, 0.417], reload: ['Akito Rig|Reload', 0, 4.167], reloadEmpty: ['Akito Rig|Reload', 0, 4.167], draw: ['Akito Rig|Take', 0, 0.625] },
  P: null, // { root, mixer, clips, clipsB, slots, cur, k }
  st: { on: false, clip: '', fireT: -1, trig: 0, drawT: -1, gunWas: null, idleT: 0, hidden: null },
};

/* the pack, set up once from the decoded GLB (after 18c baked our copy of the gun from it); null until then */
function efcPp19Pack() {
  const E = EFC_PP19PACK;
  if (E.P || typeof EFC_PP19 === 'undefined' || EFC_PP19.state !== 'ready') return E.P;
  const g = EFC_PP19.gltf, root = g.scene;
  root.traverse((o) => {
    if (o.isLight) o.visible = false;
    if (!o.isMesh) return;
    if (!o.isSkinnedMesh) { o.visible = false; return; } // stray scene planes of the Sketchfab export
    o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.userData.noPrepass = true;
    if (/^(casing|jacket|primer)$/.test(o.material.name)) o.userData.efcLoose = true; // the round the reload clip shows
  });
  const holder = new THREE.Group(); holder.name = 'efcPp19Pack'; holder.add(root); holder.matrixAutoUpdate = false; holder.visible = false;
  E.P = { root: holder, mixer: new THREE.AnimationMixer(root), clips: {}, clipsB: {}, slots: [{}, {}], cur: 0, k: 1, F: efcPp19Frame() };
  for (const c of g.animations) E.P.clips[c.name] = c;
  return E.P;
}
/* clip spec [name, from, to] at t seconds into it, cross-faded from the previous one (two actions: the second on a copy of the clip) */
function efcPp19PackPose(P, spec, t, dt) {
  const c = P.clips[spec[0]]; if (!c) return;
  let A = P.slots[P.cur];
  if (A.spec !== spec) {
    P.cur ^= 1; A = P.slots[P.cur];
    if (A.clip !== spec[0]) { if (A.act) A.act.stop(); const clip = P.cur ? (P.clipsB[spec[0]] || (P.clipsB[spec[0]] = c.clone())) : c; A.act = P.mixer.clipAction(clip); A.clip = spec[0]; }
    A.spec = spec; A.act.reset(); A.act.play(); A.act.paused = true; P.k = P.slots[P.cur ^ 1].act ? 0 : 1;
  }
  A.act.time = Math.min(spec[2], spec[1] + Math.max(0, t));
  const B = P.slots[P.cur ^ 1];
  P.k = Math.min(1, P.k + dt / EFC_PP19PACK.blend); const k = P.k * P.k * (3 - 2 * P.k);
  A.act.setEffectiveWeight(B.act ? k : 1);
  if (B.act) { if (P.k >= 1) { B.act.stop(); B.act = null; B.clip = null; B.spec = null; } else B.act.setEffectiveWeight(1 - k); }
  P.mixer.update(0);
}
/* which clip and how far into it */
function efcPp19PackClip(dt) {
  const S = EFC_PP19PACK.st, C = EFC_PP19PACK.clips;
  if (VM.action) {
    const u = VM.actionDur ? Math.min(1, VM.actionT / VM.actionDur) : 0;
    const name = VM.action === 'reload' ? (VM.actionData && VM.actionData.empty ? 'reloadEmpty' : 'reload') : null;
    if (!name) return { name: 'idle', t: 0 };
    return { name, t: u * (C[name][2] - C[name][1]) };
  }
  if (VM.trigT > S.trig + 1e-4 && S.fireT < 0) S.fireT = 0; // a shot (vmKick sets VM.trigT)
  S.trig = VM.trigT;
  if (S.fireT >= 0) { S.fireT += dt; if (S.fireT < C.fire[2] - C.fire[1]) return { name: 'fire', t: S.fireT }; S.fireT = -1; }
  if (S.gunWas !== VM.cur) { S.gunWas = VM.cur; S.drawT = 0; }
  if (S.drawT >= 0) { S.drawT += dt; if (S.drawT < C.draw[2] - C.draw[1]) return { name: 'draw', t: S.drawT }; S.drawT = -1; }
  S.idleT = (S.idleT + dt) % (C.idle[2] - C.idle[1]);
  return { name: 'idle', t: S.idleT };
}
/* our gun's meshes (not the muzzle flash) and our arms hidden, or shown again */
function efcPp19PackHideOurs(m, hide) {
  const S = EFC_PP19PACK.st, inFlash = (o) => { for (let p = o; p; p = p.parent) if (p === VM.flash) return true; return false; };
  if (hide) {
    if (!S.hidden || S.hidden.gun !== m) {
      if (S.hidden) efcPp19PackHideOurs(S.hidden.gun, false);
      S.hidden = { gun: m, list: [] }; m.group.traverse((o) => { if (o.isMesh && o.visible && !inFlash(o)) S.hidden.list.push(o); });
    }
    for (const o of S.hidden.list) o.visible = false;
    setArmVisible(VM.arms.L, false); setArmVisible(VM.arms.R, false); if (VM.watch) VM.watch.visible = false;
  } else if (S.hidden && S.hidden.gun === m) { for (const o of S.hidden.list) o.visible = true; S.hidden = null; }
}
/* 06-weapons.js: the engine's own action offsets are left out while a pack clip moves the gun */
function efcPp19PackOwnsPose() { const S = EFC_PP19PACK.st; return !!(S.on && VM.action && S.clip && S.clip !== 'idle'); }
/* 06-weapons.js, end of the viewmodel update (after our arms are placed): pose the pack over our gun, or hand back */
function efcPp19PackUpdate(m, def, dt) {
  const E = EFC_PP19PACK, S = E.st, P = def && def.id === E.id ? efcPp19Pack() : null;
  if (!P || !m) { if (E.P) E.P.root.visible = false; S.on = false; S.clip = ''; if (S.hidden) efcPp19PackHideOurs(S.hidden.gun, false); return; }
  const clip = efcPp19PackClip(dt);
  S.on = true; S.clip = clip.name;
  if (P.root.parent !== VM.holder) VM.holder.add(P.root);
  efcPp19PackPose(P, E.clips[clip.name], clip.t, dt);
  m.group.updateMatrix();
  P.root.matrix.multiplyMatrices(m.group.matrix, P.F); P.root.matrixWorldNeedsUpdate = true;
  P.root.visible = VM.sling < 0.5;
  P.root.traverse((o) => { if (o.userData.efcLoose) o.visible = clip.name === 'reload' || clip.name === 'reloadEmpty'; });
  efcPp19PackHideOurs(m, true);
}
