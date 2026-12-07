/* Escape From Claudov title screen and main menu behaviour. After the load the workbench scene fades in from black while the camera pushes in
   (55-efc-opening.js, showcase/intro/workbench.js); PRESS ANY BUTTON shows once per page load, and any key, click or gamepad button reveals the
   minimal main menu (styles in shell.html). Hovering or moving the focus along the menu plays the soft UI click. */
const EFC_TITLE = { stage: null, pad: null, eatClick: 0 };
/* Tests skip the title unless they ask for it (window.EFC_TEST_TITLE) */
function efcTitleWanted() {
  let back = false; try { back = sessionStorage.getItem('efcSkipTitle') === '1'; sessionStorage.removeItem('efcSkipTitle'); } catch (e) { /* storage unavailable */ }
  if (back || /^#(range|artlab|bench)$/.test(location.hash)) return false; // back from the range, or a developer route
  return !window.EFC_TEST || !!window.EFC_TEST_TITLE;
}
function efcTitleParts() { const m = $('scr-main'); return [m.querySelector('.mlist'), m.querySelector('.mfoot'), $('efcBuild')].filter(Boolean); }
function efcTitleShow() {
  EFC_TITLE.stage = 'title';
  $('ui').classList.add('efc-title');
  for (const el of efcTitleParts()) el.inert = true;
  if (document.activeElement && $('scr-main').contains(document.activeElement)) document.activeElement.blur();
  setTimeout(() => $('menuBg').classList.add('efc-lit'), 9000); // the scene never loaded: lift the black anyway
  // the audio context now, so the menu song plays through the bench radio from its first note where the browser allows sound before a
  // press; elsewhere it waits for the press and starts there, already on the radio (56-efc-bench-radio.js: never dry, then shifted)
  try { initAudio(); } catch (e) { /* no Web Audio: the press tries again */ }
  requestAnimationFrame(efcTitlePadPoll);
}
/* how: 'key', 'pointer' or 'pad'. Keyboard and gamepad put the focus on the first line; a click leaves it to the pointer. */
function efcTitleReveal(how) {
  if (EFC_TITLE.stage !== 'title') return;
  EFC_TITLE.stage = 'menu';
  EFC_EXT.opening?.skip(); // a press during the fade and push-in jumps to their end
  if (MATCH.state === 'menu') initAudio();
  const ui = $('ui'); ui.classList.remove('efc-title'); ui.classList.add('efc-reveal');
  setTimeout(() => {
    for (const el of efcTitleParts()) el.inert = false;
    if (how === 'pointer' || UI.screen !== 'main') return;
    const first = $('scr-main').querySelector('.mbtn:not(.hidden)');
    if (first) first.focus({ preventScroll: true });
  }, 150);
  setTimeout(() => ui.classList.remove('efc-reveal'), 1600);
}
function efcTitleActive() { return EFC_TITLE.stage === 'title' && UI.screen === 'main' && MATCH.state === 'menu'; }
function efcTitlePadPoll() {
  if (EFC_TITLE.stage !== 'title') return;
  requestAnimationFrame(efcTitlePadPoll);
  let down = false;
  for (const p of (navigator.getGamepads ? navigator.getGamepads() : [])) if (p) for (const b of p.buttons) if (b.pressed) down = true;
  if (down && EFC_TITLE.pad === false && efcTitleActive()) efcTitleReveal('pad'); // a button held since before the title must be let go first
  EFC_TITLE.pad = down;
}
addEventListener('keydown', (e) => {
  if (!efcTitleActive() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^(Shift|Control|Alt|Meta|OS|CapsLock|NumLock|F\d+)$/.test(e.key)) return; // modifiers and browser keys (F5, F11, F12)
  e.preventDefault(); e.stopImmediatePropagation();
  efcTitleReveal('key');
}, true);
addEventListener('pointerdown', (e) => {
  if (!efcTitleActive() || e.target.closest?.('#efcDevMenu')) return;
  EFC_TITLE.eatClick = performance.now() + 800; // the click that ends this press must not open a menu line
  efcTitleReveal('pointer');
}, true);
addEventListener('click', (e) => {
  if (performance.now() > EFC_TITLE.eatClick) return;
  EFC_TITLE.eatClick = 0; e.preventDefault(); e.stopImmediatePropagation();
}, true);

/* ---------- Start-up ---------- */
efcOn('ui:screen', (name) => {
  if (EFC_TITLE.stage) return;
  // only when the main menu is the first screen after the load
  if (name === 'main' && efcTitleWanted()) efcTitleShow(); else EFC_TITLE.stage = 'menu';
});
/* Main menu and pause menu lines: the soft click on hover and on keyboard focus moves, one lit line at a time */
function efcMenuLines(nav) {
  for (const b of nav.querySelectorAll('.mbtn')) b.addEventListener('mouseenter', () => {
    const a = document.activeElement; if (a && a !== b && nav.contains(a)) a.blur();
    sfxUi('hover');
  });
  nav.addEventListener('focusin', () => { if (document.body.classList.contains('kbnav')) sfxUi('hover'); }); // the gamepad plays its own (09qc-manette.js)
}
efcOn('ui:init', () => {
  efcMenuLines($('scr-main').querySelector('.mlist'));
  efcMenuLines($('pause').querySelector('.pm-rail'));
});
