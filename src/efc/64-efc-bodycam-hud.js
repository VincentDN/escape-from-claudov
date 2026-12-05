/* C26 (HUD part): the bodycam HUD from the owner's brief of 3 December 2026. In a raid the only thing on screen is a small compass in
   thin camera-overlay type, centred at the top. Holding R for a magazine check (C15) also shows the ammunition type, health,
   grenades and the raid time until the check ends. Interaction prompts, progress bars (search, heal, extract), inventory panels,
   scope overlays and bark captions stay, since they are actions in progress rather than a HUD. Settings, Game, Interface:
   "Bodycam HUD (compass only)"; off gives back the C15 Minimal HUD or the full one. North is the map's -z axis. */
Settings.efcHudBodycam ??= true;
const EFC_BHUD = { el: null, strip: null, deg: null, info: null, px: 2.2 };

function efcBhudBuild() {
  if (EFC_BHUD.el || typeof document === 'undefined' || !$('hud')) return;
  const st = document.createElement('style');
  st.textContent = `
#hud.efc-raid.efc-hud-bodycam > :not(#efcCompass, #efcPrompt, #efcHeal, #efcMagCheck, #efcRaidBar, #efcRaidMsg, #efcInv, #efcLoot, #scope, #smokeFx, #iemFx, #efcBarkCaptions, #chatBox, #msg, #cd) { visibility: hidden; }
body:has(#tacmap.show) #hud.efc-raid.efc-hud-bodycam > #efcRaidHud { visibility: visible; }
#hud.efc-raid.efc-hud-bodycam:has(#efcMagCheck.show) :is(#hp, #nades, #efcCheckInfo) { visibility: visible; }
#efcCompass { display: none; position: absolute; left: 50%; top: calc(14 * var(--hu, 1px)); transform: translateX(-50%); width: calc(264 * var(--hu, 1px));
  height: calc(30 * var(--hu, 1px)); overflow: hidden; pointer-events: none; color: #f2f0e8; text-shadow: 0 0 2px #000, 0 0 4px rgba(0,0,0,.8);
  font: 400 calc(12 * var(--hu, 1px))/1 ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace; letter-spacing: .08em;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); mask-image: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); }
#hud.efc-raid.efc-hud-bodycam #efcCompass { display: block; }
#efcCompass .s { position: absolute; left: 0; top: 0; height: 100%; will-change: transform; }
#efcCompass .s i { position: absolute; top: calc(18 * var(--hu, 1px)); width: 1px; height: calc(5 * var(--hu, 1px)); background: currentColor; opacity: .7; }
#efcCompass .s b { position: absolute; top: 0; transform: translateX(-50%); font-weight: 400; }
#efcCompass .s b.c { font-weight: 700; }
#efcCompass .m { position: absolute; left: 50%; bottom: 0; width: 1px; height: calc(8 * var(--hu, 1px)); background: currentColor; }
#efcCheckInfo { visibility: hidden; position: absolute; left: 50%; top: calc(50 * var(--hu, 1px)); transform: translateX(-50%); pointer-events: none;
  font: 400 calc(13 * var(--hu, 1px))/1.3 ui-monospace, Menlo, Consolas, 'Courier New', monospace; color: rgba(242,240,232,.92); text-shadow: 0 0 2px #000; }
#hud.efc-raid:not(.efc-hud-bodycam) #efcCheckInfo { display: none; }`;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'efcCompass'; el.setAttribute('aria-hidden', 'true');
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  let h = '';
  for (let d = -360; d <= 720; d += 15) {
    const a = ((d % 360) + 360) % 360, x = (d + 360) * EFC_BHUD.px;
    h += names[a] !== undefined ? `<b class="${a % 90 ? '' : 'c'}" style="left:${x}px">${names[a]}</b>` : `<b style="left:${x}px;opacity:.6">${a}</b>`;
    h += `<i style="left:${x}px"></i>`;
  }
  el.innerHTML = `<div class="s">${h}</div><div class="m"></div>`;
  $('hud').appendChild(el);
  const info = document.createElement('div'); info.id = 'efcCheckInfo'; $('hud').appendChild(info);
  Object.assign(EFC_BHUD, { el, strip: el.firstChild, info });
}

/* Heading in degrees, clockwise from north (-z); the camera yaw turns anticlockwise */
function efcBhudHeading(yaw) { return ((-yaw * 180 / Math.PI) % 360 + 360) % 360; }

function efcBhudSync() {
  efcBhudBuild();
  if ($('hud')) $('hud').classList.toggle('efc-hud-bodycam', Settings.efcHudBodycam !== false);
}

efcOn('tick', () => {
  if (!EFC_BHUD.strip || Settings.efcHudBodycam === false) return;
  const deg = Math.round(efcBhudHeading(PL.yaw) * 2) / 2;
  if (deg === EFC_BHUD.deg) return;
  EFC_BHUD.deg = deg;
  const half = EFC_BHUD.el.clientWidth / 2;
  EFC_BHUD.strip.style.transform = `translateX(${half - (deg + 360) * EFC_BHUD.px}px)`;
});
efcOn('mag:readout', (weapon) => {
  if (!EFC_BHUD.info) return;
  const def = weapon && weapon.def, ammo = def && efcItemDef('ammo_' + def.fam);
  const hp = $('hpN') ? $('hpN').textContent : '', time = $('timer') ? $('timer').textContent : '';
  EFC_BHUD.info.textContent = weapon ? [def.name || def.id, ammo ? ammo.name : 'rounds', hp && `Health ${hp}`, time && `Time ${time}`].filter(Boolean).join('  ·  ') : '';
});
efcOn('raid:begin', () => { efcBhudSync(); EFC_BHUD.deg = null; });
efcOn('ui:init', efcBhudSync);
