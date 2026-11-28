/* The animation editor loads only the map and a preview actor. No raid or inventory is started. */
const EFC_OMNI_LAB = { active: false, dirty: true, elapsed: 0, time: 0, playing: false, key: 0, draws: 0 };
const EFC_OMNI_CHANNEL_LABELS = [
  'Pelvis X', 'Pelvis Y', 'Pelvis Z', 'Hips quaternion X', 'Hips quaternion Y', 'Hips quaternion Z', 'Hips quaternion W',
  'Torso quaternion X', 'Torso quaternion Y', 'Torso quaternion Z', 'Torso quaternion W',
  'Head quaternion X', 'Head quaternion Y', 'Head quaternion Z', 'Head quaternion W',
  'Left ankle X', 'Left ankle Y', 'Left ankle Z', 'Right ankle X', 'Right ankle Y', 'Right ankle Z',
  'Left foot pitch', 'Right foot pitch', 'Left foot yaw', 'Right foot yaw',
  'Left knee pole X', 'Left knee pole Y', 'Left knee pole Z', 'Right knee pole X', 'Right knee pole Y', 'Right knee pole Z',
];

function efcOmniLabElement(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function efcOmniLabKeySync() {
  const lab = EFC_OMNI_LAB, key = lab.clip.keys[lab.key];
  lab.id.value = lab.clip.id;
  lab.length.value = lab.clip.length;
  lab.loop.checked = lab.clip.loop;
  lab.keys.replaceChildren(...lab.clip.keys.map((frame, i) =>
    efcOmniLabElement('option', { value: String(i), textContent: frame.t.toFixed(3) + ' s' })));
  lab.keys.value = String(lab.key);
  lab.keyTime.value = key.t;
  lab.timeline.max = lab.clip.length;
  lab.timeline.value = lab.time;
  for (const [index, pair] of lab.channels.entries()) {
    pair.number.value = key.ch[index];
    pair.range.value = key.ch[index];
  }
  lab.remove.disabled = lab.clip.keys.length === 1;
  lab.dirty = true;
}

function efcOmniLabNewClip() {
  return { id: 'untitled', length: 1, loop: false, keys: [{ t: 0, ch: efcOmniRestChannels() }], events: [] };
}

function efcOmniLabSetClip(clip) {
  const lab = EFC_OMNI_LAB;
  lab.clip = clip;
  lab.key = 0;
  lab.time = clip.keys[0].t;
  lab.playing = false;
  lab.play.textContent = 'Play';
  efcOmniLabKeySync();
}

function efcOmniLabInsert() {
  const lab = EFC_OMNI_LAB, t = Number(lab.timeline.value), clip = lab.clip;
  const frames = efcOmniClipFrames(clip, t);
  const existing = clip.keys.findIndex(key => Math.abs(key.t - t) < 1e-6);
  if (existing >= 0) lab.key = existing;
  else {
    const ch = frames.left.ch.map((value, i) => lerp(value, frames.right.ch[i], frames.weight));
    for (const i of [3, 7, 11]) {
      const rotation = new THREE.Quaternion().fromArray(frames.left.ch, i).normalize();
      rotation.slerp(new THREE.Quaternion().fromArray(frames.right.ch, i).normalize(), frames.weight).toArray(ch, i);
    }
    const next = clip.keys.findIndex(key => key.t > t);
    lab.key = next < 0 ? clip.keys.length : next;
    clip.keys.splice(lab.key, 0, { t, ch });
  }
  efcOmniLabKeySync();
}

function efcOmniLabPanel() {
  const lab = EFC_OMNI_LAB, el = efcOmniLabElement;
  const button = (id, text, onclick) => el('button', { id: 'efcOmni' + id, type: 'button', textContent: text, onclick });
  const input = (id, type, props = {}) => el('input', { id: 'efcOmni' + id, type, ...props });
  const label = (text, field) => el('label', {}, el('span', { textContent: text }), field);
  lab.status = el('output', { id: 'efcOmniStatus' });
  lab.status.setAttribute('aria-live', 'polite');
  lab.id = input('Id', 'text', { onchange() { lab.clip.id = this.value.trim() || 'untitled'; efcOmniLabKeySync(); } });
  lab.length = input('Length', 'number', { min: '0.05', step: '0.01', onchange() {
    if (this.valueAsNumber > 0) lab.clip.length = Math.max(this.valueAsNumber, lab.clip.keys.at(-1).t);
    lab.time = Math.min(lab.time, lab.clip.length);
    efcOmniLabKeySync();
  } });
  lab.loop = input('Loop', 'checkbox', { onchange() { lab.clip.loop = this.checked; } });
  lab.timeline = input('Timeline', 'range', { min: '0', step: '0.001', oninput() {
    lab.playing = false; lab.play.textContent = 'Play'; lab.time = this.valueAsNumber; lab.dirty = true;
  } });
  lab.keys = el('select', { id: 'efcOmniKeys', onchange() {
    lab.key = Number(this.value); lab.time = lab.clip.keys[lab.key].t; efcOmniLabKeySync();
  } });
  lab.keyTime = input('KeyTime', 'number', { min: '0', step: '0.001', onchange() {
    const t = this.valueAsNumber, key = lab.clip.keys[lab.key];
    if (Number.isFinite(t) && t >= 0 && t <= lab.clip.length && !lab.clip.keys.some(other => other !== key && other.t === t)) {
      key.t = t; lab.clip.keys.sort((a, b) => a.t - b.t);
      lab.key = lab.clip.keys.indexOf(key); lab.time = t;
    }
    efcOmniLabKeySync();
  } });
  lab.play = button('Play', 'Play', () => {
    if (!lab.playing && lab.time >= lab.clip.length) lab.time = 0;
    lab.playing = !lab.playing; lab.play.textContent = lab.playing ? 'Pause' : 'Play'; lab.dirty = true;
  });
  lab.remove = button('Remove', 'Remove key', () => {
    if (lab.clip.keys.length <= 1) return;
    lab.clip.keys.splice(lab.key, 1); lab.key = Math.min(lab.key, lab.clip.keys.length - 1);
    lab.time = lab.clip.keys[lab.key].t; efcOmniLabKeySync();
  });
  const controls = el('section', { className: 'efc-omnilab-channels' });
  lab.channels = EFC_OMNI_CHANNEL_LABELS.map((name, i) => {
    const update = (value) => {
      if (!Number.isFinite(value)) return;
      lab.clip.keys[lab.key].ch[i] = value; lab.time = lab.clip.keys[lab.key].t;
      efcOmniLabKeySync();
    };
    const number = input('Channel' + i, 'number', { step: '0.001', onchange() { update(this.valueAsNumber); } });
    const range = input('Range' + i, 'range', { min: '-3.2', max: '3.2', step: '0.001', oninput() { update(this.valueAsNumber); } });
    range.setAttribute('aria-label', name + ' slider');
    controls.append(el('div', {}, label(name, number), range));
    return { number, range };
  });
  lab.json = el('textarea', { id: 'efcOmniJSON', rows: 4, placeholder: 'Clip JSON' });
  lab.json.setAttribute('aria-label', 'Clip JSON');
  const library = el('select', { id: 'efcOmniLibrary', onchange() {
    const clip = EFC_OMNI_CLIPS.find(candidate => candidate.id === this.value);
    efcOmniLabSetClip(clip ? structuredClone(clip) : efcOmniLabNewClip());
    lab.status.textContent = '';
  } }, el('option', { value: '', textContent: 'New clip' }), ...EFC_OMNI_CLIPS.map(clip =>
    el('option', { value: clip.id, textContent: clip.id })));
  const importClip = button('Import', 'Import JSON', () => {
    try {
      efcOmniLabSetClip(efcOmniClipParse(lab.json.value));
      library.value = ''; lab.status.textContent = 'Clip imported.';
    } catch (error) { lab.status.textContent = error.message; }
  });
  const exportClip = button('Export', 'Export JSON', () => {
    lab.json.value = JSON.stringify(lab.clip, null, 2); lab.status.textContent = 'Clip exported.';
  });
  const mirror = button('Mirror', 'Mirror key', () => {
    const key = lab.clip.keys[lab.key];
    key.ch = efcOmniClipMirror(key.ch);
    efcOmniLabKeySync();
  });
  const labelViews = el('div', { id: 'efcOmniViews' }, el('span', { textContent: 'Third person' }), el('span', { textContent: 'First person' }));
  lab.panel = el('aside', { id: 'efcOmniLab' }, el('header', {}, el('h1', { textContent: 'Animation editor' }),
    button('Leave', 'Exit', () => { history.replaceState(null, '', location.pathname + location.search); location.reload(); })),
  el('div', { className: 'efc-omnilab-row' }, label('Clip', lab.id), label('Length (s)', lab.length), label('Loop', lab.loop)),
  label('Clip library', library), label('Timeline', lab.timeline),
  el('div', { className: 'efc-omnilab-row' }, lab.play, button('Insert', 'Add key', efcOmniLabInsert), lab.remove, mirror),
  el('div', { className: 'efc-omnilab-row' }, label('Keyframe', lab.keys), label('Time (s)', lab.keyTime)),
  controls, el('div', { className: 'efc-omnilab-row' }, exportClip, importClip), lab.json, lab.status);
  document.body.classList.add('efc-omnilab');
  document.body.append(labelViews, lab.panel);
  efcOmniLabKeySync();
  lab.id.focus();
}

function efcOmniLabDraw(dt) {
  const lab = EFC_OMNI_LAB, actor = lab.actor;
  const frames = efcOmniClipFrames(lab.clip, lab.time);
  const a = efcOmniReadChannels(frames.left.ch, lab.poseA), b = efcOmniReadChannels(frames.right.ch, lab.poseB);
  animMix(a, b, frames.weight, actor.efcOmniAuthoredPose);
  poseSoldier(actor, dt);
  layoutSoldier(actor.model, true);
  actor.model.root.updateMatrixWorld(true);
  const height = innerHeight, width = Math.max(2, innerWidth - lab.panel.offsetWidth);
  const third = lab.cameras[0], first = lab.cameras[1];
  third.position.copy(actor.pos).add(lab.shoulder);
  third.lookAt(actor.pos.x, actor.pos.y + 0.85, actor.pos.z);
  first.position.copy(actor.model.J[J_HEAD]).add(lab.eye);
  // Frame the knees from the eye so leg contacts are visible during both upright and flat poses.
  lab.legFocus.copy(actor.model.J[J_KNL]).lerp(actor.model.J[J_KNR], 0.5);
  first.lookAt(lab.legFocus);
  renderer.info.reset();
  renderer.setRenderTarget(null);
  renderer.setViewport(0, 0, innerWidth, height);
  renderer.setScissorTest(false);
  renderer.clear(true, true, true);
  renderer.setScissorTest(true);
  const split = Math.floor(width / 2);
  for (const [cam, x, w, body] of [[third, 0, split, true], [first, split, width - split, false]]) {
    actor.model.root.visible = body; lab.legs.visible = !body;
    cam.aspect = w / height; cam.updateProjectionMatrix();
    renderer.setViewport(x, 0, w, height);
    renderer.setScissor(x, 0, w, height);
    renderer.clearDepth();
    renderer.render(scene, cam);
  }
  actor.model.root.visible = true; lab.legs.visible = false;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, innerWidth, height);
  lab.draws++;
}

function efcOmniLabFrame(dt) {
  const lab = EFC_OMNI_LAB;
  if (!lab.active) return false;
  lab.elapsed += dt;
  if (lab.playing) {
    lab.time += dt;
    if (lab.clip.loop) lab.time %= lab.clip.length;
    else if (lab.time >= lab.clip.length) {
      lab.time = lab.clip.length; lab.playing = false; lab.play.textContent = 'Play';
    }
    lab.timeline.value = lab.time; lab.dirty = true;
  }
  if (lab.dirty && lab.elapsed >= 1 / 30) {
    efcOmniLabDraw(Math.min(lab.elapsed, 0.05)); lab.elapsed = 0; lab.dirty = false;
  }
  return true;
}

async function efcOmniLabStart() {
  await mapEnsure('claudov');
  for (const entity of entities) if (entity.model) entity.model.root.visible = false;
  const lab = EFC_OMNI_LAB, pos = new V3();
  let best = Infinity;
  for (let i = 0; i < NAV.count; i += 2) {
    if (NAV.comp[i] !== NAV.mainComp) continue;
    const dist = NAV.nx[i] ** 2 + NAV.nz[i] ** 2;
    if (dist < best) { best = dist; pos.set(NAV.nx[i], NAV.ny[i], NAV.nz[i]); }
  }
  const model = makeSoldier(Settings.skin || Object.keys(SKINS)[0], 0, 'm4');
  lab.actor = { model, pos, vel: new V3(), yaw: 0, pitch: 0, crouchAmt: 0, onGround: true, alive: true,
    visible: true, target: { alive: true }, lastShotT: -99, lastSeenT: -99, recoil: 0, throwT: 0, arms: null, efcOmniAuthoredPose: animSmp() };
  lab.legs = efcSelfLegsBuild(model, model.lod.skin);
  lab.poseA = animSmp(); lab.poseB = animSmp();
  lab.cameras = [new THREE.PerspectiveCamera(47, 1, 0.1, 180), new THREE.PerspectiveCamera(70, 1, 0.08, 180)];
  for (const cam of lab.cameras) cam.layers.enable(LAYER_NEAR);
  lab.shoulder = new V3(2.9, 1.45, -3.3);
  lab.eye = new V3(0, 0.10, -0.12); lab.legFocus = new V3();
  lab.clip = efcOmniLabNewClip();
  menuBgShow(false);
  efcOmniLabPanel();
  lab.active = true;
  addEventListener('resize', () => { lab.dirty = true; });
}

if (location.hash === '#omnilab') {
  const efcOmniLabBoot = setInterval(() => {
    if (typeof GPUX === 'undefined' || !GPUX.booted || MATCH.state !== 'menu') return;
    clearInterval(efcOmniLabBoot);
    efcOmniLabStart().catch(error => console.error('Animation editor failed to load', error));
  }, 200);
}
addEventListener('hashchange', () => {
  if ((location.hash === '#omnilab') !== EFC_OMNI_LAB.active) location.reload();
});
