/* C26: the bodycam HUD, drawn as the camera's own CRT overlay. Owner's briefs of 3 and 4 December 2026: in a raid the only
   thing on screen is a small compass centred at the top; holding R for a magazine check (C15) also shows weapon, ammunition type,
   health and raid time until the check ends. C26-4 gives it a real screen feel: our own 5x7 pixel type (EFC OSD, built by
   tools/build_osd_fonts.py), white with a red and blue chromatic fringe that widens towards the screen edges, faint scanlines, a
   slight curve as if printed on bulging glass, and inverted key boxes for button prompts (F, R). Status labels are set in the
   invented Yantis script (EFC Yantis, a letter-for-letter substitution, so the text stays English for screen readers and tests).
   Interaction prompts, progress bars, inventory panels, scope overlays and bark captions stay, restyled where they are ours to
   style from here. Settings, Game, Interface: "Bodycam HUD"; off gives back the C15 Minimal HUD or the full one.
   Reduced motion: no flicker. North is the map's -z axis. */
Settings.efcHudBodycam ??= true;
const EFC_BHUD = { el: null, strip: null, head: null, deg: null, info: null, px: 2.2 };

const EFC_BHUD_CSS = `
@font-face { font-family: "EFC OSD"; src: url("assets/fonts/efc-osd/EFC-OSD.woff2") format("woff2"); font-display: block; }
@font-face { font-family: "EFC Yantis"; src: url("assets/fonts/efc-osd/EFC-Yantis.woff2") format("woff2"); font-display: block; }
#hud.efc-raid.efc-hud-bodycam > :not(#efcCompass, #efcPrompt, #efcHeal, #efcMagCheck, #efcRaidBar, #efcRaidMsg, #efcInv, #efcLoot, #scope, #smokeFx, #iemFx, #efcBarkCaptions, #chatBox, #msg, #cd, #efcCheckInfo) { visibility: hidden; }
body:has(#tacmap.show) #hud.efc-raid.efc-hud-bodycam > #efcRaidHud { visibility: visible; }
#hud.efc-raid.efc-hud-bodycam {
  --osd: "EFC OSD", ui-monospace, Menlo, Consolas, monospace; --osd-ink: #f4f6f2; --osd-u: calc(var(--hu, 1px) * 3.4); /* one font pixel is a tenth of the font size */
  --ca: 1.4; /* fringe width in screen pixels, raised for elements near the edges */
  --osd-ts: calc(-1px * var(--ca)) 0 0 rgba(255,96,48,.62), calc(1px * var(--ca)) 0 0 rgba(64,150,255,.62), 0 0 calc(3 * var(--hu, 1px)) rgba(255,255,255,.28), 0 0 1px rgba(0,0,0,.7), 0 0 calc(6 * var(--hu, 1px)) rgba(0,0,0,.32);
  --scan: repeating-linear-gradient(180deg, #000 0 calc(2 * var(--hu, 1px)), rgba(0,0,0,.74) calc(2 * var(--hu, 1px)) calc(3 * var(--hu, 1px)));
  perspective: calc(1400 * var(--hu, 1px)); }
#hud.efc-raid.efc-hud-bodycam :is(#efcCompass, #efcPrompt, #efcHeal, #efcMagCheck, #efcCheckInfo, #efcRaidBar, #efcRaidMsg, #msg) {
  font-family: var(--osd); font-weight: 400; color: var(--osd-ink); text-shadow: var(--osd-ts); letter-spacing: .06em;
  -webkit-mask-image: var(--scan); mask-image: var(--scan); animation: efc-crt-flicker 4.7s steps(1) infinite; }
@keyframes efc-crt-flicker { 0%, 100% { opacity: 1; } 31% { opacity: .9; } 32% { opacity: 1; } 77% { opacity: .94; } 78% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { #hud.efc-hud-bodycam * { animation: none !important; } }
#efcCompass { display: none; position: absolute; left: 50%; top: calc(14 * var(--hu, 1px)); width: calc(380 * var(--hu, 1px)); height: calc(84 * var(--hu, 1px));
  transform: translateX(-50%) rotateX(16deg); transform-origin: 50% 0; overflow: hidden; pointer-events: none; font-size: calc(6 * var(--osd-u)) !important; line-height: 1; }
#hud.efc-raid.efc-hud-bodycam #efcCompass { display: block;
  -webkit-mask-image: var(--scan), linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); -webkit-mask-composite: source-in;
  mask-image: var(--scan), linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); mask-composite: intersect; }
#efcCompass .s { position: absolute; left: 0; top: 0; height: calc(40 * var(--hu, 1px)); will-change: transform; }
#efcCompass .s i { position: absolute; top: calc(8 * var(--hu, 1px)); width: calc(3.4 * var(--hu, 1px)); height: calc(3.4 * var(--hu, 1px)); margin-left: calc(-1.7 * var(--hu, 1px)); background: currentColor; opacity: .8; }
#efcCompass .s b { position: absolute; top: 0; transform: translateX(-50%); font-weight: 400; }
#efcCompass .s b.n { opacity: .6; font-size: 60%; top: .2em; }
#efcCompass .m { position: absolute; left: 50%; top: calc(34 * var(--hu, 1px)); width: calc(12 * var(--hu, 1px)); height: calc(12 * var(--hu, 1px)); margin-left: calc(-6 * var(--hu, 1px));
  border: calc(3 * var(--hu, 1px)) solid currentColor; transform: rotate(45deg); box-sizing: border-box; }
#efcCompass .h { position: absolute; left: 50%; top: calc(56 * var(--hu, 1px)); transform: translateX(-50%); font-size: 70%; opacity: .85; }
#efcCompass .m::before, #efcCompass .m::after { content: ""; position: absolute; top: 50%; width: calc(3 * var(--hu, 1px)); height: calc(3 * var(--hu, 1px)); background: currentColor; transform: translate(-50%, -50%) rotate(-45deg); }
#efcCompass .m::before { left: calc(-9 * var(--hu, 1px)); top: calc(20 * var(--hu, 1px)); } #efcCompass .m::after { left: calc(20 * var(--hu, 1px)); top: calc(-9 * var(--hu, 1px)); }
#efcCheckInfo { visibility: hidden; position: absolute; left: 7%; bottom: 22%; display: grid; gap: calc(14 * var(--hu, 1px)); pointer-events: none; --ca: 2.2;
  font-size: calc(7 * var(--osd-u)); line-height: 1; transform: rotateY(14deg); transform-origin: 0 50%; white-space: nowrap; }
#hud.efc-raid.efc-hud-bodycam:has(#efcMagCheck.show) #efcCheckInfo { visibility: visible; }
#hud.efc-raid:not(.efc-hud-bodycam) #efcCheckInfo { display: none; }
#efcCheckInfo > div { display: flex; align-items: center; gap: .6em; }
#efcCheckInfo .y { font-family: "EFC Yantis", var(--osd); font-size: 70%; opacity: .8; min-width: 6.6em; text-transform: uppercase; }
#efcCheckInfo .w { font-size: 72%; opacity: .9; }
#efcCheckInfo .bat { position: relative; display: inline-block; width: .55em; height: 1em; border: calc(1.5 * var(--hu, 1px)) solid currentColor; box-sizing: border-box; }
#efcCheckInfo .bat::before { content: ""; position: absolute; left: 22%; right: 22%; top: calc(-4 * var(--hu, 1px)); height: calc(2.5 * var(--hu, 1px)); background: currentColor; }
#efcCheckInfo .bat i { position: absolute; left: 1px; right: 1px; bottom: 1px; background: currentColor; box-shadow: var(--osd-ts); }
#hud.efc-raid.efc-hud-bodycam :is(#efcPrompt, #efcHeal, #efcMagCheck) { background: none; border: 0; padding: 0; gap: calc(10 * var(--hu, 1px));
  font-size: calc(6 * var(--osd-u)); text-transform: uppercase; letter-spacing: .14em; --ca: 1.8; }
#hud.efc-raid.efc-hud-bodycam #efcMagCheck.show { flex-direction: row; align-items: center; }
#hud.efc-raid.efc-hud-bodycam #efcPrompt #efcPromptT { display: flex; align-items: center; }
#hud.efc-raid.efc-hud-bodycam #efcPrompt { transform: translateX(-50%) rotateX(-6deg); }
#hud.efc-raid.efc-hud-bodycam :is(#efcHeal, #efcMagCheck) { transform: translateX(-50%) rotateX(-12deg); --ca: 1.6; }
#hud.efc-raid.efc-hud-bodycam #efcPrompt b, #hud.efc-raid.efc-hud-bodycam #efcMagCheck::before {
  display: inline-grid; place-items: center; min-width: 1.9em; height: 1.9em; margin-right: .7em; padding: 0 .3em; box-sizing: border-box; vertical-align: middle;
  color: #101210; background: #e6e8e3; text-shadow: none; letter-spacing: 0; font-weight: 400;
  box-shadow: calc(-1px * var(--ca)) 0 0 rgba(255,96,48,.55), calc(1px * var(--ca)) 0 0 rgba(64,150,255,.55); }
#hud.efc-raid.efc-hud-bodycam #efcMagCheck::before { content: "R"; }
#hud.efc-raid.efc-hud-bodycam .efc-pbar { width: calc(200 * var(--hu, 1px)); height: calc(5 * var(--hu, 1px)); background: none; outline: 1px solid rgba(244,246,242,.45); outline-offset: 2px;
  -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 calc(6 * var(--hu, 1px)), transparent calc(6 * var(--hu, 1px)) calc(8 * var(--hu, 1px)));
  mask-image: repeating-linear-gradient(90deg, #000 0 calc(6 * var(--hu, 1px)), transparent calc(6 * var(--hu, 1px)) calc(8 * var(--hu, 1px))); }
#hud.efc-raid.efc-hud-bodycam .efc-pbar > i, #hud.efc-raid.efc-hud-bodycam #efcRaidBar i { background: var(--osd-ink); }
#hud.efc-raid.efc-hud-bodycam #efcRaidBar { font-size: calc(6 * var(--osd-u)); text-transform: uppercase; }
#hud.efc-raid.efc-hud-bodycam #efcRaidBar div { height: calc(4 * var(--hu, 1px)); background: rgba(244,246,242,.18); }
#hud.efc-raid.efc-hud-bodycam :is(#efcRaidMsg, #msg) { font-size: calc(8 * var(--osd-u)); letter-spacing: .16em; text-transform: uppercase; --ca: 2; }
#hud.efc-raid.efc-hud-bodycam #msg * { font: inherit; color: inherit; text-shadow: inherit; background: none; }`;

function efcBhudBuild() {
  if (EFC_BHUD.el || typeof document === 'undefined' || !$('hud')) return;
  const st = document.createElement('style'); st.id = 'efcBhudCss'; st.textContent = EFC_BHUD_CSS;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'efcCompass'; el.setAttribute('aria-hidden', 'true');
  const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  let h = '';
  for (let d = -360; d <= 720; d += 15) {
    const a = ((d % 360) + 360) % 360, x = (d + 360) * EFC_BHUD.px;
    if (names[a] !== undefined) h += `<b style="left:${x}px">${names[a]}</b>`;
    else if (a % 45 === 0) h += `<b class="n" style="left:${x}px">${a}</b>`;
    else h += `<i style="left:${x}px"></i>`;
  }
  el.innerHTML = `<div class="s">${h}</div><div class="m"></div><div class="h">000</div>`;
  $('hud').appendChild(el);
  const info = document.createElement('div'); info.id = 'efcCheckInfo'; info.setAttribute('aria-live', 'polite'); $('hud').appendChild(info);
  Object.assign(EFC_BHUD, { el, strip: el.firstChild, head: el.lastChild, info });
}

/* Heading in degrees, clockwise from north (-z); the camera yaw turns anticlockwise */
function efcBhudHeading(yaw) { return ((-yaw * 180 / Math.PI) % 360 + 360) % 360; }

function efcBhudSync() {
  efcBhudBuild();
  if ($('hud')) $('hud').classList.toggle('efc-hud-bodycam', Settings.efcHudBodycam !== false);
}

/* One status line: a Yantis label (the English word set in the Yantis script) and its value in OSD type */
function efcBhudLine(label, value, extra = '') { return `<div><span class="y">${esc(label)}</span>${extra}<span>${esc(value)}</span></div>`; }

efcOn('tick', () => {
  if (!EFC_BHUD.strip || Settings.efcHudBodycam === false) return;
  const deg = Math.round(efcBhudHeading(typeof efcFreeLookYaw === 'function' ? efcFreeLookYaw() : PL.yaw) * 2) / 2;
  if (deg === EFC_BHUD.deg) return;
  EFC_BHUD.deg = deg;
  const half = EFC_BHUD.el.clientWidth / 2;
  EFC_BHUD.strip.style.transform = `translateX(${half - (deg + 360) * EFC_BHUD.px}px)`;
  EFC_BHUD.head.textContent = String(Math.round(deg) % 360).padStart(3, '0');
});
efcOn('mag:readout', (weapon) => {
  if (!EFC_BHUD.info) return;
  if (!weapon) { EFC_BHUD.info.innerHTML = ''; return; }
  const def = weapon.def || {}, ammo = efcItemDef('ammo_' + def.fam);
  const hp = $('hpN') ? $('hpN').textContent : '', time = $('timer') ? $('timer').textContent : '';
  const fill = Math.max(0, Math.min(100, Number(hp) || 0));
  EFC_BHUD.info.innerHTML = efcBhudLine('Weapon', def.name || def.id || '') + efcBhudLine('Ammo', ammo ? ammo.name : 'rounds')
    + (hp ? efcBhudLine('Health', hp, `<span class="bat"><i style="height:calc(${fill}% - 2px)"></i></span>`) : '')
    + (time ? efcBhudLine('Time', time) : '');
});
efcOn('raid:begin', () => { efcBhudSync(); EFC_BHUD.deg = null; });
efcOn('ui:init', efcBhudSync);
