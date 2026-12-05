/* Escape From Claudov C16-10 and C16-12 screens: the downed player's view (dark edge, thin bleed-out bar, the executioner's lines shown
   large) and the squadmate's revive prompt (hold F). Also swallows the keys a downed player cannot use. No flashing: the edge is static;
   reduced motion drops the fade-ins. Data from the services 'downed:state' and 'downed:reviveHold' (src/efc/23a-efc-downed.js). */
const EFC_DNUI = { root: null, edge: null, bar: null, info: null, say: null, sayT: 0, prompt: null, pbar: null, ptext: null, held: false };
const EFC_DNUI_BLOCK = new Set(['Tab', 'KeyF', 'KeyG', 'KeyR', 'KeyH', 'KeyE', 'KeyQ', 'LeanL', 'LeanR', 'KeyC', 'ControlLeft', 'Space', 'ShiftLeft',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyU', 'KeyB', 'KeyV', 'KeyX', 'KeyZ']);

function efcDnUiInit() {
  const style = document.createElement('style');
  style.textContent = `
    #efcDowned { position: absolute; inset: 0; pointer-events: none; display: none; }
    #efcDowned.show { display: block; animation: efc-dn-in .6s ease-out; }
    #efcDownedEdge { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 55%, transparent 38%, rgba(30,0,0,.55) 70%, rgba(6,0,0,.92) 100%); }
    #efcDownedInfo { position: absolute; left: 50%; bottom: 9%; transform: translateX(-50%); width: min(360px, 40vw); text-align: center;
      color: var(--paper, #e8e4da); font: 600 clamp(12px, 1.1vw, 15px)/1.3 var(--hud, monospace); text-shadow: 0 1px 2px #000; letter-spacing: .06em; }
    #efcDownedTrack { height: 3px; margin-top: 6px; background: rgba(255,255,255,.18); }
    #efcDownedBar { height: 100%; background: #b3261e; transform-origin: left; }
    #efcDownedSay { position: absolute; left: 50%; top: 58%; transform: translateX(-50%); max-width: 80vw; text-align: center; color: #fff;
      font: 700 clamp(22px, 3vw, 44px)/1.2 var(--hud, monospace); text-shadow: 0 2px 6px #000, 0 0 2px #000; opacity: 0; }
    #efcDownedSay.show { opacity: 1; }
    #efcRevive { position: absolute; left: 50%; top: 62%; transform: translateX(-50%); display: none; min-width: 220px; text-align: center; pointer-events: none;
      padding: 6px 12px; color: var(--paper, #e8e4da); background: rgba(10,11,9,.85); font: 600 clamp(13px, 1.2vw, 17px)/1.3 var(--hud, monospace); }
    #efcRevive.show { display: block; }
    #efcRevive b { display: inline-block; margin-right: 8px; padding: 0 5px; border: 1px solid currentColor; }
    #efcReviveTrack { height: 3px; margin-top: 5px; background: rgba(255,255,255,.2); }
    #efcReviveBar { height: 100%; background: var(--acc, #c9b37a); transform-origin: left; transform: scaleX(0); }
    body #hud.efc-raid.efc-hud-bodycam > :is(#efcDowned, #efcRevive) { visibility: visible; } /* the bodycam HUD hides the rest (64-efc-bodycam-hud.js) */
    @keyframes efc-dn-in { from { opacity: 0; } to { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { #efcDowned.show { animation: none; } }
  `;
  document.head.append(style);
  const D = EFC_DNUI;
  D.root = document.createElement('div'); D.root.id = 'efcDowned'; D.root.setAttribute('aria-live', 'assertive');
  D.root.innerHTML = '<div id="efcDownedEdge"></div><div id="efcDownedSay"></div><div id="efcDownedInfo"><span id="efcDownedT"></span><div id="efcDownedTrack"><div id="efcDownedBar"></div></div></div>';
  D.prompt = document.createElement('div'); D.prompt.id = 'efcRevive';
  D.prompt.innerHTML = '<span id="efcReviveT"></span><div id="efcReviveTrack"><div id="efcReviveBar"></div></div>';
  $('hud').append(D.root, D.prompt);
  D.bar = $('efcDownedBar'); D.info = $('efcDownedT'); D.say = $('efcDownedSay'); D.pbar = $('efcReviveBar'); D.ptext = $('efcReviveT');
}

function efcDnUiUpdate() {
  const D = EFC_DNUI; if (!D.root) return;
  const s = efcRaidLive() && PL.ent.alive ? efcCall('downed:state') : null;
  const down = !!(s && s.downed);
  D.root.classList.toggle('show', down);
  if (down) {
    D.info.textContent = `DOWNED  ${Math.ceil(s.left)} s`;
    D.bar.style.transform = `scaleX(${(s.left / s.bleed).toFixed(3)})`;
  }
  if (D.sayT && MATCH.time > D.sayT) { D.say.classList.remove('show'); D.sayT = 0; }
  const rv = s && !down ? (s.rv || (s.near ? { name: s.near, p: null } : null)) : null;
  D.prompt.classList.toggle('show', !!rv);
  if (rv) {
    D.ptext.innerHTML = rv.p == null ? `<b>F</b>Hold to revive ${esc(rv.name)}` : `Reviving ${esc(rv.name)}`;
    D.pbar.style.transform = `scaleX(${rv.p || 0})`;
  }
  if (D.held && !(s && s.rv)) D.held = false;
}

/* The executioner's lines, large, while the local player is downed */
efcOn('bark', (bark) => {
  const D = EFC_DNUI; if (!D.say || !bark || !/^execute_/.test(bark.kind) || !PL.ent.efcDowned) return;
  D.say.textContent = bark.line; D.say.classList.add('show'); D.sayT = MATCH.time + 3;
});
efcOn('downed', (e, on) => {
  if (e !== PL.ent) return;
  if (on && typeof efcUirClose === 'function') efcUirClose(true); // no inventory while downed
  if (!on && EFC_DNUI.say) { EFC_DNUI.say.classList.remove('show'); EFC_DNUI.sayT = 0; }
});

/* Keys: a downed player keeps only looking, crawling, chat and the menu; a squadmate holds F to revive */
function efcDnUiKey(e) {
  if (!efcRaidMode() || MATCH.state !== 'playing' || (typeof CHAT !== 'undefined' && CHAT.open)) return;
  const down = e.type === 'keydown', c = keyCanon(e.code);
  if (PL.ent.alive && PL.ent.efcDowned) {
    if (down && EFC_DNUI_BLOCK.has(c)) { e.preventDefault(); e.stopImmediatePropagation(); }
    return;
  }
  if (c !== 'KeyF') return;
  if (down && !e.repeat && efcCall('downed:reviveHold', true)) { EFC_DNUI.held = true; e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (down && EFC_DNUI.held) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (!down && EFC_DNUI.held) { efcCall('downed:reviveHold', false); EFC_DNUI.held = false; e.stopImmediatePropagation(); }
}
addEventListener('keydown', efcDnUiKey, true);
addEventListener('keyup', efcDnUiKey, true);
for (const ev of ['mousedown', 'wheel']) addEventListener(ev, (e) => { if (efcRaidLive() && PL.ent.alive && PL.ent.efcDowned && pointerActive()) e.stopImmediatePropagation(); }, { capture: true, passive: true });

efcOn('tick', efcDnUiUpdate);
efcOn('raid:begin', () => { if (!EFC_DNUI.root) efcDnUiInit(); EFC_DNUI.held = false; });
function efcDnUiHide() { const D = EFC_DNUI; if (!D.root) return; D.root.classList.remove('show'); D.prompt.classList.remove('show'); D.say.classList.remove('show'); D.sayT = 0; D.held = false; }
efcOn('raid:over', efcDnUiHide);
efcOn('match:left', efcDnUiHide);
