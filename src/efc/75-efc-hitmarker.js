/* Raid hit marker (owner ask, 5 December 2026): a small X at screen centre with a crisp tick on a hit, a ringing tick on a
   headshot and a heavier confirm on a kill, drawn in the bodycam OSD ink (thin strokes, slight chromatic fringe, no glow).
   Hit: off-white X for 0.18 s. Headshot: longer arms. Kill: thicker red X that pops and holds 0.45 s.
   Sounds are our own synthesis (tools/sfx/c21_hitmarker.py, pack realism_body, cues c21_h1..h3), heard on the #c21 page.
   The engine's hit feedback (09-game.js hitFeedback, 05-audio.js sfxHit) emits 'hit:confirm' through 56-efc-wounds.js in
   raids; its own marker and sound stay off there. Settings, Game, Interface: "Hit marker and kill confirm in raids".
   Reduced motion: no pop, fade only. */
Settings.efcHitMarker ??= true;
const EFC_HITX = { el: null, n: 0 };
const EFC_HITX_CSS = `
#hud.efc-raid #hitmarker { display: none; }
#efcHitX { position: fixed; left: 50%; top: 50%; width: 0; height: 0; z-index: 30; pointer-events: none; opacity: 0;
  --p: calc(var(--app-h, 100vh) / 540); --c: #f6f4ec; --g: calc(3 * var(--p)); --l: calc(4 * var(--p)); --t: var(--p); }
#efcHitX i { position: absolute; left: 0; top: 0; width: var(--l); height: var(--t); margin-top: calc(var(--t) / -2);
  transform-origin: 0 50%; background: var(--c);
  box-shadow: calc(-.5 * var(--p)) 0 0 rgba(235,52,40,.7), calc(.5 * var(--p)) 0 0 rgba(70,140,255,.7), 0 0 calc(.5 * var(--p)) rgba(0,0,0,.8); }
#efcHitX i:nth-child(1) { transform: rotate(45deg) translateX(var(--g)); } #efcHitX i:nth-child(2) { transform: rotate(135deg) translateX(var(--g)); }
#efcHitX i:nth-child(3) { transform: rotate(225deg) translateX(var(--g)); } #efcHitX i:nth-child(4) { transform: rotate(315deg) translateX(var(--g)); }
#efcHitX.head { --l: calc(6 * var(--p)); }
#efcHitX.kill { --c: #eb3428; --t: calc(1.5 * var(--p)); --l: calc(5 * var(--p)); }
#efcHitX.kill.head { --l: calc(7 * var(--p)); }
#efcHitX.on { animation: efcHitX .18s steps(6, end); }
#efcHitX.on.kill { animation: efcHitXKill .45s steps(12, end); }
@keyframes efcHitX { 0%, 40% { opacity: 1; } 100% { opacity: 0; } }
@keyframes efcHitXKill { 0% { opacity: 1; transform: scale(1.35); } 15% { transform: scale(1); } 60% { opacity: 1; } 100% { opacity: 0; transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { #efcHitX.on.kill { animation-name: efcHitX; animation-duration: .45s; } }
`;

function efcHitXEl() {
  if (EFC_HITX.el && EFC_HITX.el.isConnected) return EFC_HITX.el;
  if (!document.getElementById('efcHitXCss')) {
    const st = document.createElement('style'); st.id = 'efcHitXCss'; st.textContent = EFC_HITX_CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div'); el.id = 'efcHitX'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.appendChild(el);
  return (EFC_HITX.el = el);
}
function efcHitXShow(head, kill) {
  const el = efcHitXEl(); el.classList.remove('on', 'head', 'kill'); void el.offsetWidth;
  el.classList.add('on'); if (head) el.classList.add('head'); if (kill) el.classList.add('kill');
}
/* Our own tick and confirm; a short dip of the player's own gunfire leaves room for them, like the engine's */
function efcHitXSound(head, kill) {
  if (typeof AU === 'undefined' || !AU.ready || !sfxReady('realism_body')) return;
  const id = kill ? 'c21_h3' : head ? 'c21_h2' : 'c21_h1';
  if (!SFX.bank.get(id)) return;
  const t = AU.ctx.currentTime, fp = AU.fpBus && AU.fpBus.gain;
  if (fp) { fp.cancelScheduledValues(t); fp.setValueAtTime(fp.value, t); fp.linearRampToValueAtTime(kill ? 0.35 : 0.6, t + 0.003); fp.linearRampToValueAtTime(1, t + (kill ? 0.22 : 0.09)); }
  sfxPlay(id, uiOut(kill ? 0.75 : 0.55), t, { rate: rand(0.98, 1.02) });
  if (kill && head) sfxPlay('c21_h2', uiOut(0.35), t + 0.01, { rate: rand(0.98, 1.02) });
}
function efcHitConfirm(head, kill) {
  EFC_HITX.n++;
  if (Settings.efcHitMarker === false) return;
  efcHitXShow(head, kill); efcHitXSound(head, kill);
}
efcOn('hit:confirm', efcHitConfirm);
efcOn('raid:begin', () => { EFC_HITX.n = 0; if (EFC_HITX.el) EFC_HITX.el.classList.remove('on', 'head', 'kill'); });
