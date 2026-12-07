/* C28-2 Animation debug panel of the shooting range (F12, or the chip at the top right). An idea taken from the V4R demo's range, our
   own UI. Preview buttons drive the player as if keys were held: a movement loop (forward then back, or sprint forward and run back)
   at a walk, run or sprint; aim held; recoil (the viewmodel kick only, at the weapon's rate of fire, no shot, flash or sound) or recoil
   with effects (real shots: flash, smoke, tracers, sound, impacts; the magazine stays full). Below, the live values that shape the
   held weapon's motion, as sliders with a value box: the barrel sway (look lag, walk bob, idle breathing; 76-efc-vm-sway.js), its recoil and feel, the hip pose of its family, the sprint and low-ready poses (69-efc-vm-poses.js) and the
   V4R recoil springs (68-efc-recoil-v4r.js). Edits apply at once, are kept in localStorage (key efc_range_tune_v1) and re-applied
   whenever the range opens (and taken off again when it is left: efcRdbgLeave); Copy JSON puts every value on the clipboard, Reset puts the game's own values back. Only on #range. */
const EFC_RDBG = {
  panel: null, chip: null, open: false, loop: false, gait: 'run', aim: false, recoil: '', leg: 0, legT: 0, fireT: 0,
  base: null, saved: null, def: null, fields: [], body: null, status: null,
};
const EFC_RDBG_KEY = 'efc_range_tune_v1';
const EFC_RDBG_LEG = 2.4; // seconds per leg of the movement loop
const EFC_RDBG_POSE = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'];

/* ---------- The values: [group, label, root, path, step] ; root 'w' is the held weapon (per weapon id), the others are shared ---------- */
function efcRdbgRoots() {
  const W = curW && curW();
  return {
    w: W ? W.def : null,
    hip: VM_HIP, sprint: VM_SPRINT,
    poses: typeof EFC_VM_POSES !== 'undefined' ? EFC_VM_POSES : null,
    springs: typeof EFC_RECOIL_V4R !== 'undefined' ? EFC_RECOIL_V4R : null,
    sway: typeof EFC_VM_SWAY !== 'undefined' ? EFC_VM_SWAY : null,
  };
}
function efcRdbgFieldList() {
  const kind = (VM.cur && VM.cur.kind) || 'rifle', F = [];
  // first, what moves the barrel when nothing is fired: look lag, step bob, breathing (76-efc-vm-sway.js); [min, max] for the sliders
  if (typeof EFC_VM_SWAY !== 'undefined') {
    for (const [k, st, mx] of [['gain', 0.0001, 0.003], ['vgain', 0.05, 2], ['max', 0.01, 0.3], ['follow', 0.5, 30], ['settle', 0.5, 20], ['pitch', 0.05, 3], ['yaw', 0.05, 3], ['roll', 0.05, 2], ['x', 0.005, 0.25], ['adsKeep', 0.05, 1]]) F.push(['Barrel sway: look lag', k, 'sway', ['look', k], st, [0, mx]]);
    for (const [k, st, mx] of [['x', 0.001, 0.05], ['y', 0.001, 0.05], ['pitch', 0.001, 0.05], ['yaw', 0.001, 0.05], ['roll', 0.002, 0.08], ['adsKeep', 0.05, 1]]) F.push(['Barrel sway: walk bob', k, 'sway', ['walk', k], st, [0, mx]]);
    for (const [k, st, mx] of [['amp', 0.0002, 0.01], ['freq', 0.05, 6], ['pitch', 0.0005, 0.03], ['adsKeep', 0.05, 1]]) F.push(['Barrel sway: idle breathing', k, 'sway', ['idle', k], st, [0, mx]]);
  }
  const W = curW && curW(), d = W && W.def;
  if (d) {
    for (const k of ['v', 'h', 'kick', 'rot']) F.push(['Held weapon: recoil', k, 'w', ['recoil', k], 0.001]);
    F.push(['Held weapon: recoil', 'adsTime', 'w', ['adsTime'], 0.01], ['Held weapon: recoil', 'adsFov', 'w', ['adsFov'], 0.01]);
    if (d.feel) for (const k of ['kick', 'rot', 'roll', 'shake', 'punch', 'fov', 'flash', 'smoke', 'spark']) if (typeof d.feel[k] === 'number') F.push(['Held weapon: feel', k, 'w', ['feel', k], k === 'spark' ? 1 : 0.05]);
  }
  if (VM_HIP[kind]) EFC_RDBG_POSE.forEach((n, i) => F.push([`Hip pose (${kind})`, n, 'hip', [kind, i], i < 3 ? 0.005 : 0.01]));
  if (kind !== 'pistol') {
    if (typeof EFC_VM_POSES !== 'undefined') {
      EFC_RDBG_POSE.forEach((n, i) => F.push(['Sprint pose (V4R port arms)', n, 'poses', ['sprint', i], i < 3 ? 0.005 : 0.01]));
      EFC_RDBG_POSE.forEach((n, i) => F.push(['Run pose (V4R low ready)', n, 'poses', ['run', i], i < 3 ? 0.005 : 0.01]));
      for (const k of ['runAfter', 'runIn', 'runOut', 'pace']) F.push(['Run pose (V4R low ready)', k, 'poses', [k], k === 'runAfter' || k === 'pace' ? 0.05 : 1]);
    }
    EFC_RDBG_POSE.forEach((n, i) => F.push(['Sprint pose (engine, V4R poses off)', n, 'sprint', [i], i < 3 ? 0.005 : 0.01]));
  }
  if (typeof EFC_RECOIL_V4R !== 'undefined') {
    F.push(['Recoil springs (V4R)', 'location omega', 'springs', ['loc', 'w'], 0.1], ['Recoil springs (V4R)', 'location zeta', 'springs', ['loc', 'z'], 0.01],
      ['Recoil springs (V4R)', 'rotation omega', 'springs', ['rot', 'w'], 0.1], ['Recoil springs (V4R)', 'rotation zeta', 'springs', ['rot', 'z'], 0.01]);
    for (const k of ['locScale', 'rotScale', 'twist', 'adsTwist', 'roll', 'rollMax']) F.push(['Recoil springs (V4R)', k, 'springs', [k], 0.01]);
  }
  return F;
}
function efcRdbgGet(root, path) { let o = efcRdbgRoots()[root]; for (const k of path) { if (o == null) return undefined; o = o[k]; } return o; }
function efcRdbgSet(root, path, v) {
  let o = efcRdbgRoots()[root]; if (!o) return false;
  for (let i = 0; i < path.length - 1; i++) { o = o[path[i]]; if (o == null) return false; }
  if (typeof o[path[path.length - 1]] !== 'number' || !Number.isFinite(v)) return false;
  o[path[path.length - 1]] = v;
  return true;
}
/* Storage key of a value: shared values by root and path, weapon values by weapon id */
function efcRdbgKey(root, path) { return (root === 'w' ? 'w:' + (curW() && curW().def.id) : root) + ':' + path.join('.'); }

/* The game's own values, read once when the range opens (before any saved edit is applied), for Reset */
function efcRdbgSnapshot() {
  const R = efcRdbgRoots(), clone = (o) => (o ? JSON.parse(JSON.stringify(o)) : null);
  return { hip: clone(R.hip), sprint: clone(R.sprint), poses: clone(R.poses), springs: clone(R.springs), sway: clone(R.sway), w: {} };
}
function efcRdbgWeaponBase(def) {
  if (!def || EFC_RDBG.base.w[def.id]) return;
  EFC_RDBG.base.w[def.id] = { recoil: { ...def.recoil }, adsTime: def.adsTime, adsFov: def.adsFov, feel: def.feel ? { ...def.feel } : null };
}
function efcRdbgLoad() { try { return JSON.parse(localStorage.getItem(EFC_RDBG_KEY) || '{}') || {}; } catch (e) { return {}; } }
function efcRdbgSave() { try { localStorage.setItem(EFC_RDBG_KEY, JSON.stringify(EFC_RDBG.saved)); } catch (e) { /* storage unavailable */ } }
/* Saved edits onto the live objects: the shared ones, and those of the held weapon */
function efcRdbgApplySaved() {
  const S = EFC_RDBG.saved, id = curW() && curW().def.id;
  efcRdbgWeaponBase(curW() && curW().def);
  for (const [key, v] of Object.entries(S)) {
    const parts = key.split(':');
    if (parts[0] === 'w') { if (parts[1] === id) efcRdbgSet('w', parts[2].split('.').map((p) => (/^\d+$/.test(p) ? +p : p)), v); } else efcRdbgSet(parts[0], parts[1].split('.').map((p) => (/^\d+$/.test(p) ? +p : p)), v);
  }
}
/* The game's own values back on the live objects: the shared ones, and those of one weapon def (or of every weapon edited, all = true) */
function efcRdbgPutBase(def, all) {
  const B = EFC_RDBG.base, R = efcRdbgRoots(); if (!B) return;
  const put = (dst, src) => { if (!dst || !src) return; for (const k in src) { if (src[k] && typeof src[k] === 'object') put(dst[k], src[k]); else dst[k] = src[k]; } };
  put(R.hip, B.hip); put(R.sprint, B.sprint); put(R.poses, B.poses); put(R.springs, B.springs); put(R.sway, B.sway);
  const defs = all ? Object.values(WEAPONS).filter((d) => d && B.w[d.id]) : def ? [def] : [];
  for (const d of defs) {
    const wb = B.w[d.id]; if (!wb) continue;
    Object.assign(d.recoil, wb.recoil); d.adsTime = wb.adsTime; d.adsFov = wb.adsFov; if (wb.feel && d.feel) Object.assign(d.feel, wb.feel);
  }
}
function efcRdbgReset() {
  efcRdbgPutBase(curW() && curW().def);
  EFC_RDBG.saved = {}; efcRdbgSave();
  efcRdbgBuild();
}
/* Leaving the range in place (no reload since 7 Dec 2026): the previews stop, the panel and its chip go and the game's own values come back,
   so the tuning stays a range-only thing; the saved edits stay in localStorage and the next visit applies them again */
function efcRdbgLeave() {
  const R = EFC_RDBG;
  if (R.loop || R.aim || R.recoil) efcRdbgStopInput();
  R.loop = false; R.aim = false; R.recoil = ''; R.open = false;
  efcRdbgPutBase(null, true);
  if (R.panel) R.panel.remove(); if (R.chip) R.chip.remove();
  R.panel = null; R.chip = null; R.body = null; R.status = null; R.def = null; R.base = null; R.saved = null;
}
function efcRdbgJson() {
  const out = { weapon: curW() && curW().def.id, values: {} };
  for (const [group, label, root, path] of efcRdbgFieldList()) (out.values[group] ??= {})[label] = efcRdbgGet(root, path);
  out.saved = EFC_RDBG.saved;
  return JSON.stringify(out, null, 2);
}

/* ---------- Previews: the player driven as if keys and buttons were held ---------- */
function efcRdbgStopInput() {
  KEYS.KeyW = false; KEYS.KeyS = false; KEYS.ShiftLeft = false; PAD.mz = 0;
  PL.held = false; PL.queued = false; PL.adsWant = false;
}
function efcRdbgTick(dt) {
  const R = EFC_RDBG;
  if (!EFC_RANGE.active || MATCH.state !== 'playing' || !PL.ent.alive) return;
  if (R.loop) {
    R.legT += dt;
    if (R.legT >= EFC_RDBG_LEG) { R.legT = 0; R.leg = 1 - R.leg; }
    const back = R.leg === 1, walk = R.gait === 'walk';
    KEYS.KeyW = !back && !walk; KEYS.KeyS = back && !walk;
    PAD.mz = walk ? (back ? -0.45 : 0.45) : 0; // half the stick: a walk
    KEYS.ShiftLeft = R.gait === 'sprint' && !back; // sprint forward, run back
  }
  if (R.aim) PL.adsWant = true;
  const W = curW(), d = W && W.def;
  if (R.recoil && d) {
    const gap = d.auto ? 60 / d.rpm : Math.max(60 / d.rpm, d.bolt || d.pump ? 1.1 : 0.28);
    if (R.recoil === 'fx') {
      if (W.mag < W.def.mag) W.mag = W.def.mag; // no reload in the middle of a preview
      if (d.auto) PL.held = true; else if ((R.fireT += dt) >= gap) { R.fireT = 0; PL.queued = true; }
    } else if ((R.fireT += dt) >= gap) {
      R.fireT = 0;
      vmKick(d, PL.adsWant);
      VM.flashT = 0; // the kick only: no muzzle flash
    }
  }
}
efcOn('tick', (dt) => { try { efcRdbgTick(dt); } catch (e) { console.error('[efc] range debug', e); } });
function efcRdbgSetPreview(kind) {
  const R = EFC_RDBG;
  if (kind === 'loop') { R.loop = !R.loop; R.leg = 0; R.legT = 0; if (!R.loop) { KEYS.KeyW = KEYS.KeyS = KEYS.ShiftLeft = false; PAD.mz = 0; } }
  else if (kind === 'walk' || kind === 'run' || kind === 'sprint') { R.gait = kind; if (!R.loop) { R.loop = true; R.leg = 0; R.legT = 0; } }
  else if (kind === 'aim') { R.aim = !R.aim; if (!R.aim) PL.adsWant = false; }
  else if (kind === 'recoil' || kind === 'fx') { R.recoil = R.recoil === (kind === 'fx' ? 'fx' : 'kick') ? '' : (kind === 'fx' ? 'fx' : 'kick'); R.fireT = 0; PL.held = false; PL.queued = false; }
  efcRdbgButtons();
}

/* ---------- The panel ---------- */
function efcRdbgEl(tag, props, ...kids) { const el = Object.assign(document.createElement(tag), props || {}); el.append(...kids); return el; }
function efcRdbgFmt(v) { return typeof v !== 'number' ? '' : Number.isInteger(v) ? String(v) : String(Math.round(v * 10000) / 10000); }
function efcRdbgButtons() {
  const R = EFC_RDBG, P = R.panel; if (!P) return;
  const on = { loop: R.loop, walk: R.loop && R.gait === 'walk', run: R.loop && R.gait === 'run', sprint: R.loop && R.gait === 'sprint', aim: R.aim, recoil: R.recoil === 'kick', fx: R.recoil === 'fx' };
  for (const b of P.querySelectorAll('[data-prev]')) { b.classList.toggle('on', !!on[b.dataset.prev]); b.setAttribute('aria-pressed', String(!!on[b.dataset.prev])); }
  P.querySelector('[data-prev="loop"]').textContent = R.loop ? 'Stop movement loop' : 'Start movement loop';
}
/* The value fields for the held weapon (rebuilt when it changes) */
function efcRdbgBuild() {
  const R = EFC_RDBG; if (!R.body) return;
  const d = curW() && curW().def; R.def = d;
  efcRdbgWeaponBase(d);
  R.body.textContent = ''; R.fields = [];
  let sec = null, group = '';
  for (const [g, label, root, path, step, lim] of efcRdbgFieldList()) {
    if (g !== group) { group = g; sec = efcRdbgEl('fieldset', {}, efcRdbgEl('legend', { textContent: g })); R.body.append(sec); }
    const v = efcRdbgGet(root, path); if (typeof v !== 'number') continue;
    // a slider to drag and a box to type in, both live; the slider's range comes from the field, or spans the game's value
    const span = Math.max(Math.abs(v) * 2, step * 60), [lo, hi] = lim || [v >= 0 && root !== 'hip' && root !== 'sprint' && root !== 'poses' ? 0 : v - span, v + span];
    const slider = efcRdbgEl('input', { type: 'range', min: String(lo), max: String(hi), step: String(step), value: String(v) });
    const input = efcRdbgEl('input', { type: 'number', step: String(step), value: efcRdbgFmt(v) });
    slider.setAttribute('aria-label', g + ', ' + label); input.setAttribute('aria-label', g + ', ' + label + ' (value)');
    const put = (n, from) => {
      if (!Number.isFinite(n)) return;
      if (efcRdbgSet(root, path, n)) { R.saved[efcRdbgKey(root, path)] = n; efcRdbgSave(); }
      if (from !== slider) slider.value = String(n);
      if (from !== input) input.value = efcRdbgFmt(n);
    };
    slider.addEventListener('input', () => put(parseFloat(slider.value), slider));
    input.addEventListener('input', () => put(parseFloat(input.value), input));
    sec.append(efcRdbgEl('label', {}, efcRdbgEl('span', { textContent: label }), slider, input));
    R.fields.push({ input, slider, root, path });
  }
  R.status.textContent = d ? `Held: ${d.name} (${(VM.cur && VM.cur.kind) || ''})` : 'Nothing in hand';
}
/* Fields follow the live values (a value changed elsewhere, a different weapon in hand) */
function efcRdbgSync() {
  const R = EFC_RDBG; if (!R.open) return;
  const d = curW() && curW().def;
  if (d !== R.def) { efcRdbgApplySaved(); efcRdbgBuild(); return; }
  for (const f of R.fields) if (document.activeElement !== f.input && document.activeElement !== f.slider) { const v = efcRdbgGet(f.root, f.path); if (typeof v === 'number') { f.input.value = efcRdbgFmt(v); f.slider.value = String(v); } }
}
function efcRdbgPanel() {
  const css = efcRdbgEl('style', { textContent:
    '#efcRdbg input[type=range]{padding:0;accent-color:#c7a332;min-width:0}#efcRdbg{position:fixed;top:44px;right:12px;width:min(420px,44vw);max-height:calc(100vh - 60px);overflow:auto;z-index:60;background:rgba(14,17,17,.92);'
    + 'color:#e5e9e6;font:13px/1.35 system-ui,sans-serif;padding:12px 12px 14px;border:1px solid #3a4441}#efcRdbg[hidden]{display:none}'
    + '#efcRdbg h2{font-size:15px;margin:0 0 4px;letter-spacing:.05em;text-transform:uppercase}#efcRdbg p{margin:2px 0 8px;opacity:.75}'
    + '#efcRdbg .prev{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:8px 0}#efcRdbg button{font:600 12px system-ui,sans-serif;letter-spacing:.05em;'
    + 'text-transform:uppercase;padding:7px 8px;background:#26302d;color:#e5e9e6;border:1px solid #4a5753;cursor:pointer}#efcRdbg button.on{background:#c7a332;color:#111;border-color:#c7a332}'
    + '#efcRdbg button:focus-visible,#efcRdbg input:focus-visible,#efcRdbgChip:focus-visible{outline:2px solid #f2d36b;outline-offset:1px}#efcRdbg .wide{grid-column:1/-1}'
    + '#efcRdbg fieldset{border:1px solid #33403c;margin:8px 0 0;padding:6px 8px}#efcRdbg legend{font-weight:700;padding:0 4px}'
    + '#efcRdbg label{display:grid;grid-template-columns:76px 1fr 74px;align-items:center;gap:8px;margin:3px 0}#efcRdbg input{background:#0b0e0d;color:#e5e9e6;'
    + 'border:1px solid #4a5753;padding:3px 5px;font:12px ui-monospace,monospace}#efcRdbg .tools{display:flex;gap:6px;margin-top:10px}'
    + '#efcRdbgChip{position:fixed;top:10px;right:12px;z-index:60;font:600 12px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:6px 10px;'
    + 'background:rgba(14,17,17,.7);color:#e5e9e6;border:1px solid #4a5753;cursor:pointer}' });
  document.head.append(css);
  const R = EFC_RDBG;
  const prev = efcRdbgEl('div', { className: 'prev' });
  for (const [k, label, wide] of [['loop', 'Start movement loop', 1], ['walk', 'Walk'], ['run', 'Run'], ['sprint', 'Sprint'], ['aim', 'Aim'], ['recoil', 'Recoil'], ['fx', 'Recoil with effects', 1]]) {
    const b = efcRdbgEl('button', { type: 'button', textContent: label, className: wide ? 'wide' : '' });
    b.dataset.prev = k; b.addEventListener('click', () => efcRdbgSetPreview(k)); prev.append(b);
  }
  R.status = efcRdbgEl('p', { role: 'status' });
  R.body = efcRdbgEl('div');
  const copy = efcRdbgEl('button', { type: 'button', textContent: 'Copy JSON' });
  copy.addEventListener('click', () => { navigator.clipboard?.writeText(efcRdbgJson()).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy JSON'; }, 1200); }, () => {}); });
  const reset = efcRdbgEl('button', { type: 'button', textContent: 'Reset to the game\'s values' });
  reset.addEventListener('click', efcRdbgReset);
  R.panel = efcRdbgEl('section', { id: 'efcRdbg', hidden: true },
    efcRdbgEl('h2', { textContent: 'Animation debug' }),
    efcRdbgEl('p', { textContent: 'F12 or Escape closes the panel; click the scene to look around. Previews keep running while you edit.' }),
    prev, R.status, R.body, efcRdbgEl('div', { className: 'tools' }, copy, reset));
  R.panel.setAttribute('aria-label', 'Animation debug panel');
  for (const ev of ['keydown', 'keyup']) R.panel.addEventListener(ev, (e) => { if (e.code !== 'F12' && e.code !== 'Escape') e.stopPropagation(); });
  R.chip = efcRdbgEl('button', { id: 'efcRdbgChip', type: 'button', textContent: 'F12 animation debug' });
  R.chip.addEventListener('click', () => efcRdbgToggle(true));
  document.body.append(R.panel, R.chip);
  efcRdbgButtons();
}
function efcRdbgToggle(open) {
  const R = EFC_RDBG; if (!R.panel) return;
  R.open = open === undefined ? !R.open : !!open;
  R.panel.hidden = !R.open; R.chip.hidden = R.open;
  if (R.open) {
    if (document.pointerLockElement) document.exitPointerLock(); // the guard below keeps the match from pausing
    efcRdbgBuild(); efcRdbgButtons();
    R.panel.querySelector('button').focus();
  } else if (MATCH.state === 'playing' && typeof requestLock === 'function') requestLock(true);
}
function efcRdbgLoop() {
  if (!EFC_RANGE.active) return;
  try { efcRdbgSync(); } catch (e) { console.error('[efc] range debug', e); }
  requestAnimationFrame(efcRdbgLoop);
}
addEventListener('keydown', (e) => {
  if (!EFC_RANGE.active || !EFC_RDBG.panel) return;
  if (e.code === 'F12' || (e.code === 'Escape' && EFC_RDBG.open)) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) efcRdbgToggle(e.code === 'F12' ? undefined : false);
  }
}, true);
document.addEventListener('pointerlockchange', (e) => {
  if (!EFC_RANGE.active || !EFC_RDBG.panel) return;
  if (document.pointerLockElement === canvas) { if (EFC_RDBG.open) efcRdbgToggle(false); return; } // clicking the scene closes the panel
  if (EFC_RDBG.open) e.stopImmediatePropagation(); // the panel freed the pointer: no pause screen
}, true);
/* After the range starts (66-efc-range.js emits nothing; the first live raid tick on the range builds it) */
efcOn('loadout', () => { if (EFC_RANGE.active && EFC_RDBG.saved) efcRdbgApplySaved(); });
efcOn('tick', () => {
  const R = EFC_RDBG;
  if (!EFC_RANGE.active || R.panel) return;
  R.base = efcRdbgSnapshot(); R.saved = efcRdbgLoad();
  efcRdbgApplySaved();
  efcRdbgPanel();
  requestAnimationFrame(efcRdbgLoop);
});
