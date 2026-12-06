/* C26 bodycam HUD (C26-4 and C26-5): the raid GUI drawn as the camera's own on-screen display, after the owner's round-2 proposal
   (vdn-internal outbound/claudov-bodycam-gui/HANDOFF.md, 5 December 2026). His rules: very minimal and small, one font pixel is two
   screen pixels at 1080p; gameplay elements only (no REC, date or unit flavour); no centre crosshair; our own 5x7 OSD type
   (EFC OSD) with light key caps; a slight curve and chromatic fringing on the GUI layer; text first appears in the invented Yantis
   script (EFC Yantis) and decodes to English letter by letter, while digits and key caps are never encoded.
   Layout: the compass sits at the top centre and a key hint ("R CHECK") bottom left. Holding R for a magazine check (C15) adds the
   raid clock and the nearest extract top right, health bottom left, and weapon, fire mode, ammunition and extract distance bottom
   right. Prompts (search, extraction) show in the centre, healing bottom left. Health also shows when it is critical. The source
   elements other packages own (#efcPrompt, #efcHeal, #efcMagCheck, #efcRaidBar) are read, hidden and redrawn here, never edited.
   Settings, Game, Interface: "Bodycam HUD"; off gives back the C15 Minimal HUD or the full one. Reduced motion: no decode.
   Fonts: tools/build_osd_fonts.py. North is the map's -z axis. */
Settings.efcHudBodycam ??= true;
const EFC_BHUD = {
  el: null, strip: null, head: null, headN: null, size: null, deg: null, ppd: 2, // compass: font pixels per degree
  osd: {}, check: null, t: 0, seen: new Set(), dec: new Set(),
  hold: 0.45, dur: 0.7, stagger: 0.09, // decode: seconds fully in Yantis, seconds per element, delay between elements
  replay: 'once', // 'once': a text decodes the first time it appears in a raid; 'always': every time it reappears
  lowHp: 35,
  sel: 0, selW: null, selSecs: 1.6, // fire selector readout (45f-efc-fire-modes.js): seconds left, weapon, seconds shown
};
const EFC_BHUD_NAMES = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };

const EFC_BHUD_CSS = `
@font-face { font-family: "EFC OSD"; src: url("assets/fonts/efc-osd/EFC-OSD.woff2") format("woff2"); font-display: block; }
@font-face { font-family: "EFC Yantis"; src: url("assets/fonts/efc-osd/EFC-Yantis.woff2") format("woff2"); font-display: block; }
#hud.efc-raid.efc-hud-bodycam > :not(#efcCompass, .efc-osd, #efcRaidMsg, #efcInv, #efcLoot, #scope, #smokeFx, #iemFx, #efcBarkCaptions, #chatBox, #msg, #cd) { visibility: hidden; }
body:has(#tacmap.show) #hud.efc-raid.efc-hud-bodycam > #efcRaidHud { visibility: visible; }
#hud.efc-raid.efc-hud-bodycam { --p: calc(var(--app-h, 100vh) / 540); --ink: #f6f4ec; perspective: calc(1100 * var(--p)); }
#hud.efc-raid.efc-hud-bodycam :is(#efcCompass, .efc-osd, #efcRaidMsg, #msg) {
  --ca: 1; font: 400 calc(10 * var(--p))/calc(14 * var(--p)) "EFC OSD", ui-monospace, monospace; letter-spacing: 0; color: var(--ink); white-space: pre;
  text-shadow: calc(-.5 * var(--ca) * var(--p)) 0 0 rgba(235,52,40,.8), calc(.5 * var(--ca) * var(--p)) 0 0 rgba(70,140,255,.8),
    0 0 calc(1.3 * var(--p)) rgba(0,0,0,.75), 0 0 calc(2.5 * var(--p)) rgba(246,244,236,.16); }
#hud.efc-raid.efc-hud-bodycam :is(#efcRaidMsg, #msg) { text-transform: uppercase; }
#hud.efc-raid.efc-hud-bodycam #msg * { font: inherit; color: inherit; text-shadow: inherit; background: none; }
.efc-osd { display: none; position: absolute; pointer-events: none; }
#hud.efc-raid.efc-hud-bodycam .efc-osd.show { display: block; }
.efc-osd > div { height: calc(14 * var(--p)); display: flex; align-items: center; gap: calc(3 * var(--p)); }
.efc-osd > div:empty, .efc-osd > div.off { display: none; }
.efc-osd .efcb-f { opacity: .58; }
.efc-osd .efcb-y { font-family: "EFC Yantis", "EFC OSD", monospace; }
.efc-osd .efcb-g { opacity: .7; }
.efc-osd .efcb-k { display: inline-block; min-width: calc(7 * var(--p)); height: calc(11 * var(--p)); padding: 0 calc(2 * var(--p)); line-height: calc(11 * var(--p)); text-align: center;
  color: #101010; background: #e6e6e0; text-shadow: none; box-shadow: calc(-.5 * var(--ca) * var(--p)) 0 0 rgba(235,52,40,.6), calc(.5 * var(--ca) * var(--p)) 0 0 rgba(70,140,255,.6); }
.efc-osd .efcb-bat { position: relative; display: inline-block; width: calc(5 * var(--p)); height: calc(7 * var(--p)); box-sizing: border-box; border: var(--p) solid currentColor; margin-top: var(--p); }
.efc-osd .efcb-bat::before { content: ""; position: absolute; left: var(--p); right: var(--p); top: calc(-2 * var(--p)); height: var(--p); background: currentColor; }
.efc-osd .efcb-bat i { position: absolute; left: 0; right: 0; bottom: 0; background: currentColor; }
.efc-osd .efcb-bar { display: block; width: calc(100 * var(--p)); height: calc(3 * var(--p)); background: rgba(246,244,236,.22);
  -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 calc(3 * var(--p)), transparent calc(3 * var(--p)) calc(4 * var(--p)));
  mask-image: repeating-linear-gradient(90deg, #000 0 calc(3 * var(--p)), transparent calc(3 * var(--p)) calc(4 * var(--p))); }
.efc-osd .efcb-bar i { display: block; height: 100%; background: var(--ink); transform-origin: left; }
.efc-osd .efcb-tk { gap: 0; }
.efc-osd .efcb-ticks { display: block; height: calc(7 * var(--p)); background: repeating-linear-gradient(90deg, var(--ink) 0 var(--p), transparent var(--p) calc(3 * var(--p))); }
.efc-osd .efcb-ticks.e { opacity: .3; }
#efcOsdTL, #efcOsdBL { left: calc(44 * var(--p)); bottom: calc(36 * var(--p)); --ca: 2; transform: rotateX(-5deg) rotateY(6deg); transform-origin: 0 100%; }
#efcOsdTR { right: calc(44 * var(--p)); top: calc(36 * var(--p)); --ca: 2; transform: rotateX(5deg) rotateY(-6deg); transform-origin: 100% 0; }
#efcOsdBR { right: calc(44 * var(--p)); bottom: calc(36 * var(--p)); --ca: 2; transform: rotateX(-5deg) rotateY(-6deg); transform-origin: 100% 100%; }
:is(#efcOsdTR, #efcOsdBR) > div { justify-content: flex-end; }
#efcOsdC { left: 50%; top: 54%; transform: translateX(-50%); --ca: .8; }
#efcOsdC > div { justify-content: center; }
#efcCompass { display: none; position: absolute; left: 50%; top: calc(33 * var(--p)); width: calc(184 * var(--p)); height: calc(30 * var(--p)); overflow: hidden; pointer-events: none;
  transform: translateX(-50%) rotateX(6deg); transform-origin: 50% 0; --ca: .7;
  -webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,.2), #000 40%, #000 60%, rgba(0,0,0,.2)); mask-image: linear-gradient(90deg, rgba(0,0,0,.2), #000 40%, #000 60%, rgba(0,0,0,.2)); }
#hud.efc-raid.efc-hud-bodycam #efcCompass { display: block; }
#efcCompass .s { position: absolute; left: 0; top: 0; height: calc(9 * var(--p)); will-change: transform; }
#efcCompass .s i { position: absolute; top: calc(4 * var(--p)); width: calc(.5 * var(--p)); height: var(--p); background: currentColor; }
#efcCompass .s i.l { top: calc(2 * var(--p)); height: calc(4 * var(--p)); }
#efcCompass .s b { position: absolute; top: 0; transform: translateX(-50%); font-weight: 400; line-height: 1; }
#efcCompass .s b .efcb-y { font-family: "EFC Yantis", "EFC OSD", monospace; } #efcCompass .s b .efcb-g { opacity: .7; }
#efcCompass .h { position: absolute; left: 50%; top: calc(9 * var(--p)); transform: translateX(-50%); text-align: center; line-height: calc(9 * var(--p)); }`;

function efcBhudCalm() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
function efcBhudLetter(ch) { return /\p{L}/u.test(ch); }

/* Sets a node's text. A text whose letters are new this raid (digits ignored) first shows in Yantis, then decodes left to right;
   digits, punctuation and spaces are never encoded, so a ticking number updates without replaying the decode. */
function efcBhudText(node, text, delay = 0) {
  text = String(text || '');
  if (node.__bt === text) return;
  const key = text.replace(/[0-9]/g, '#'), dec = node.__dec;
  node.__bt = text;
  if (dec && dec.key === key) { dec.text = text; [...text].forEach((ch, i) => { if (!efcBhudLetter(ch)) dec.spans[i].textContent = ch; }); return; }
  const fresh = /\p{L}/u.test(text) && !efcBhudCalm()
    && (EFC_BHUD.replay === 'always' ? node.__bk !== key : !EFC_BHUD.seen.has(key));
  node.__bk = key; if (text) EFC_BHUD.seen.add(key);
  if (!fresh) { node.__dec = null; EFC_BHUD.dec.delete(node); node.textContent = text; return; }
  node.textContent = '';
  const spans = [...text].map((ch) => {
    const s = document.createElement('span'); s.textContent = ch;
    if (efcBhudLetter(ch)) s.className = 'efcb-y';
    node.appendChild(s); return s;
  });
  node.__dec = { t: -delay, text, key, spans, step: -1 };
  EFC_BHUD.dec.add(node);
}

function efcBhudDecode(dt) {
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', pick = () => L[(Math.random() * 26) | 0];
  for (const node of EFC_BHUD.dec) {
    const d = node.__dec; if (!d) { EFC_BHUD.dec.delete(node); continue; }
    d.t += dt;
    const prog = (d.t - EFC_BHUD.hold) / EFC_BHUD.dur, step = Math.floor(prog * 40);
    if (prog >= 1) { node.__dec = null; EFC_BHUD.dec.delete(node); node.textContent = d.text; continue; }
    if (prog < 0 || step === d.step) continue;
    d.step = step;
    const chars = [...d.text], n = chars.length;
    chars.forEach((ch, i) => {
      if (!efcBhudLetter(ch)) return;
      const s = d.spans[i], start = (i / n) * 0.7;
      if (prog >= start + 0.3) { s.className = ''; s.textContent = ch; }
      else if (prog >= start) { const y = Math.random() < 0.6; s.className = y ? 'efcb-y' : 'efcb-g'; s.textContent = pick(); }
    });
  }
}

function efcBhudBuild() {
  if (EFC_BHUD.el || typeof document === 'undefined' || !$('hud')) return;
  const st = document.createElement('style'); st.id = 'efcBhudCss'; st.textContent = EFC_BHUD_CSS;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'efcCompass'; el.setAttribute('aria-hidden', 'true');
  let h = '';
  for (let d = -360; d <= 720; d += 5) {
    const a = ((d % 360) + 360) % 360, x = `calc(${(d + 360) * EFC_BHUD.ppd} * var(--p))`;
    h += EFC_BHUD_NAMES[a] !== undefined ? `<b data-a="${a}" style="left:${x}"></b>` : `<i class="${a % 15 ? '' : 'l'}" style="left:${x}"></i>`;
  }
  el.innerHTML = `<div class="s">${h}</div><div class="h">^<br>000</div>`;
  $('hud').appendChild(el);
  const mk = (id, lines) => {
    const o = document.createElement('div'); o.id = id; o.className = 'efc-osd'; o.setAttribute('aria-live', 'polite');
    o.innerHTML = lines.map((c) => `<div class="${c}"></div>`).join(''); $('hud').appendChild(o);
    return [...o.children];
  };
  const [hint] = mk('efcOsdTL', ['efcb-hint']);
  const [clock, ext] = mk('efcOsdTR', ['efcb-clock', 'efcb-ext efcb-f']);
  const [state, stateBar, hp] = mk('efcOsdBL', ['efcb-state', 'efcb-sbar', 'efcb-hp']);
  const [wpn, ammo, ticks, dist] = mk('efcOsdBR', ['efcb-wpn', 'efcb-ammo', 'efcb-tk', 'efcb-dist efcb-f']);
  const [title, prompt, bar] = mk('efcOsdC', ['efcb-title', 'efcb-prompt', 'efcb-pbar']);
  Object.assign(EFC_BHUD, { el, strip: el.firstChild, head: el.lastChild, headN: el.lastChild.lastChild, osd: { hint, clock, ext, state, stateBar, hp, wpn, ammo, ticks, dist, title, prompt, bar } });
  efcBhudCompassLabels();
}

function efcBhudCompassLabels() {
  for (const b of EFC_BHUD.strip.querySelectorAll('b')) { b.__bt = null; b.__dec = null; efcBhudText(b, EFC_BHUD_NAMES[b.dataset.a], 0); }
}

/* Heading in degrees, clockwise from north (-z); the camera yaw turns anticlockwise */
function efcBhudHeading(yaw) { return ((-yaw * 180 / Math.PI) % 360 + 360) % 360; }

function efcBhudSync() {
  efcBhudBuild();
  if ($('hud')) $('hud').classList.toggle('efc-hud-bodycam', Settings.efcHudBodycam !== false);
}

/* A key cap (never encoded) and a label that decodes, on one line */
function efcBhudKey(line, key, label, delay) {
  if (line.__key !== key) { line.__key = key; line.innerHTML = key ? `<span class="efcb-k">${esc(key)}</span><span></span>` : '<span></span>'; }
  efcBhudText(line.lastChild, label, delay);
}
function efcBhudBar(line, frac) {
  if (frac == null) { if (line.firstChild) line.innerHTML = ''; return; }
  if (!line.firstChild) line.innerHTML = '<span class="efcb-bar"><i></i></span>';
  hudStyle(line.firstChild.firstChild, 'transform', `scaleX(${Math.max(0, Math.min(1, frac)).toFixed(3)})`);
}
function efcBhudScale(el) { const m = el && /scaleX\(([\d.]+)\)/.exec(el.style.transform); return m ? Number(m[1]) : 0; }
function efcBhudShow(id, on) { const o = $(id); if (o) hudCls(o, 'show', !!on); }

function efcBhudUpdate() {
  const O = EFC_BHUD.osd, S = efcCall('raid:state') || {}, check = EFC_BHUD.check;
  const hpText = $('hpN') ? $('hpN').textContent : '', hp = Number(hpText) || 0, low = !!hpText && hp <= EFC_BHUD.lowHp;
  const healing = !!$('efcHeal') && $('efcHeal').classList.contains('show');
  const extracting = S.state === 'live' && !!S.holdId;
  const byD = (S.extracts || []).slice().sort((a, b) => a.d - b.d), ex = byD.find((x) => x.open) || byD[0];
  const reload = typeof bindOf === 'function' && typeof keyLabel === 'function' ? keyLabel(bindOf('reload')) : 'R';
  efcBhudKey(O.hint, reload, 'CHECK', 0);
  efcBhudText(O.clock, S.left != null ? `${Math.ceil(S.left / 60)} min` : '', 0);
  efcBhudText(O.ext, ex ? ex.name.toUpperCase() : '', EFC_BHUD.stagger);
  efcBhudText(O.state, healing ? ($('efcHealT').textContent.replace(/^Using\s+/i, '') || 'MED').toUpperCase() : '', 0);
  efcBhudBar(O.stateBar, healing ? efcBhudScale($('efcHealBar')) : null);
  if (O.hp.__hp !== hp) { O.hp.__hp = hp; O.hp.innerHTML = `<span class="efcb-bat"><i style="height:${Math.max(0, Math.min(100, hp))}%"></i></span><span></span>`; }
  efcBhudText(O.hp.lastChild, hpText ? `${hp} HP` : '', EFC_BHUD.stagger * 2);
  const sel = !check && EFC_BHUD.sel > 0 && EFC_BHUD.selW;
  if (sel) { // fire selector: weapon and mode alone, bottom right
    const def = sel.def || {};
    efcBhudText(O.wpn, `${String(def.name || def.id || '').toUpperCase()}  ${efcFireModeLabel(sel)}`, 0);
    efcBhudText(O.ammo, '', 0); efcBhudText(O.dist, '', 0);
    if (O.ticks.__h) { O.ticks.__h = ''; O.ticks.innerHTML = ''; }
  }
  if (check) {
    const def = check.def || {}, exact = Settings.efcMagCount === 'exact', n = Math.min(40, def.mag || 0), m = Math.min(n, check.mag || 0);
    efcBhudText(O.wpn, `${String(def.name || def.id || '').toUpperCase()}  ${efcFireModeLabel(check)}`, 0);
    const rough = ($('efcMagCheck') && $('efcMagCheck').textContent) || '';
    efcBhudText(O.ammo, exact ? (Number.isFinite(check.res) ? `${check.mag}/${check.res}` : `${check.mag}`) : rough.toUpperCase(), EFC_BHUD.stagger);
    const tk = exact && n ? `<span class="efcb-ticks" style="width:calc(${3 * m} * var(--p))"></span><span class="efcb-ticks e" style="width:calc(${3 * (n - m)} * var(--p))"></span>` : '';
    if (O.ticks.__h !== tk) { O.ticks.__h = tk; O.ticks.innerHTML = tk; }
    efcBhudText(O.dist, ex ? `${ex.name.split(' ').pop().toUpperCase()} ${Math.round(ex.d)}m` : '', EFC_BHUD.stagger * 2);
  }
  const pr = $('efcPrompt'), promptOn = !!pr && pr.classList.contains('show');
  if (extracting) {
    const x = (S.extracts || []).find((e) => e.id === S.holdId) || ex;
    efcBhudText(O.title, x ? `${x.name.toUpperCase()} ${Math.round(x.d)}m` : '', 0);
    efcBhudKey(O.prompt, '', 'EXTRACTING', EFC_BHUD.stagger);
    efcBhudBar(O.bar, S.hold / ((EFC.cfg && EFC.cfg.extractHold) || 1));
  } else if (promptOn) {
    const t = $('efcPromptT'), k = t.querySelector('b'), key = k ? k.textContent : '';
    efcBhudText(O.title, '', 0);
    efcBhudKey(O.prompt, key, t.textContent.slice(key.length).trim().toUpperCase(), 0);
    const pb = pr.querySelector('.efc-pbar');
    efcBhudBar(O.bar, pb && pb.style.display !== 'none' ? efcBhudScale($('efcPromptBar')) : null);
  }
  efcBhudShow('efcOsdTL', !check && !healing && !low);
  efcBhudShow('efcOsdTR', check || extracting);
  efcBhudShow('efcOsdBL', check || healing || low);
  hudCls(O.hp, 'off', !(check || low));
  efcBhudShow('efcOsdBR', check || sel);
  efcBhudShow('efcOsdC', promptOn || extracting);
}

efcOn('tick', (dt) => {
  if (!EFC_BHUD.strip || Settings.efcHudBodycam === false || !$('hud').classList.contains('efc-raid')) return;
  efcBhudDecode(dt || 0);
  if (EFC_BHUD.sel > 0 && (EFC_BHUD.sel -= dt || 0) <= 0) EFC_BHUD.t = 0;
  if ((EFC_BHUD.t -= dt || 0) <= 0) { EFC_BHUD.t = 0.05; efcBhudUpdate(); }
  const deg = Math.round(efcBhudHeading(typeof efcFreeLookYaw === 'function' ? efcFreeLookYaw() : PL.yaw) * 2) / 2;
  if (deg === EFC_BHUD.deg) return;
  EFC_BHUD.deg = deg;
  // C7: sizes are read once per resize, not per frame (reading them after this frame's HUD writes forced a full layout, about 7 ms a frame while turning)
  let sz = EFC_BHUD.size;
  if (!sz) { sz = { p: $('hud').clientHeight / 540, half: EFC_BHUD.el.clientWidth / 2 }; if (sz.p > 0 && sz.half > 0) EFC_BHUD.size = sz; }
  EFC_BHUD.strip.style.transform = `translateX(${sz.half - (deg + 360) * EFC_BHUD.ppd * sz.p}px)`;
  EFC_BHUD.headN.data = String(Math.round(deg) % 360).padStart(3, '0');
});
efcOn('mag:readout', (weapon) => { EFC_BHUD.check = weapon || null; EFC_BHUD.t = 0; });
efcOn('fire:mode', (weapon) => { EFC_BHUD.selW = weapon; EFC_BHUD.sel = EFC_BHUD.selSecs; EFC_BHUD.t = 0; });
efcOn('raid:begin', () => {
  efcBhudSync(); EFC_BHUD.deg = null; EFC_BHUD.size = null; EFC_BHUD.check = null; EFC_BHUD.sel = 0; EFC_BHUD.selW = null; EFC_BHUD.seen.clear(); EFC_BHUD.dec.clear();
  if (!EFC_BHUD.strip) return;
  for (const n of Object.values(EFC_BHUD.osd)) { n.__bt = null; n.__key = undefined; n.__hp = undefined; n.__h = undefined; n.innerHTML = ''; }
  efcBhudCompassLabels();
});
efcOn('ui:init', efcBhudSync);
if (typeof addEventListener === 'function') addEventListener('resize', () => { EFC_BHUD.size = null; EFC_BHUD.deg = null; });
