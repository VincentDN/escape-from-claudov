/* Partisan opening scene behind the native menu. The engine owns navigation and audio. */
const EFC_OPENING = { frame: null, ready: false, screen: null, paused: null };
function efcPartisanOpeningEnabled() {
  return !Settings.gfxSafe && (!window.EFC_TEST || window.EFC_TEST_OPENING) && location.protocol !== 'file:' && location.hash !== '#bench';
}
function efcPartisanOpeningHide() {
  if (EFC_OPENING.frame) EFC_OPENING.frame.hidden = true;
  EFC_OPENING.screen = null;
  $('menuBg').classList.remove('intro-ready', 'efc-lit'); // back to black: the next menu visit fades in again
}
function efcPartisanOpeningScene() {
  if (!efcPartisanOpeningEnabled()) {
    efcPartisanOpeningHide();
    $('menuBg').classList.add('efc-lit'); // no scene to wait for: no black fade
    return false;
  }
  const bg = $('menuBg');
  if (!EFC_OPENING.frame) {
    const frame = document.createElement('iframe');
    frame.id = 'efcIntroFrame';
    frame.title = 'Partisan workbench scene';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.src = 'showcase/intro/';
    EFC_OPENING.frame = frame;
    bg.append(frame);
  }
  EFC_OPENING.frame.hidden = false;
  if (!EFC_OPENING.ready) return false;
  bg.classList.add('intro-ready', 'efc-lit'); // the black veil fades out over the scene (shell.html, #efcFade)
  const paused = MAPL.state === 'loading' || UI.busy;
  if (EFC_OPENING.screen !== UI.screen || EFC_OPENING.paused !== paused) {
    EFC_OPENING.screen = UI.screen;
    EFC_OPENING.paused = paused;
    EFC_OPENING.frame.contentWindow.postMessage({ type: 'claudov-opening-screen', screen: UI.screen, paused }, location.origin);
  }
}
addEventListener('message', event => {
  if (event.origin === location.origin && event.source === EFC_OPENING.frame?.contentWindow && event.data?.type === 'claudov-opening-ready') {
    EFC_OPENING.ready = true;
    if (EFC_OPENING.skip) event.source.postMessage({ type: 'claudov-opening-skip' }, location.origin);
  }
});
addEventListener('pointermove', event => {
  const frame = EFC_OPENING.frame;
  if (!efcOpeningMotion() || !EFC_OPENING.ready || !frame || frame.hidden) return;
  frame.contentWindow.postMessage({ type: 'claudov-opening-look', x: event.clientX / Math.max(1, innerWidth) * 2 - 1, y: event.clientY / Math.max(1, innerHeight) * 2 - 1 }, location.origin);
}, { passive: true });
/* Skip the opening: the black veil goes at once and the camera jumps to the end of its push-in (now, or as soon as the scene is ready) */
function efcPartisanOpeningSkip() {
  EFC_OPENING.skip = true;
  const bg = $('menuBg'); bg.classList.add('efc-lit', 'efc-skip');
  if (EFC_OPENING.ready) EFC_OPENING.frame?.contentWindow.postMessage({ type: 'claudov-opening-skip' }, location.origin);
}
EFC_EXT.opening = { scene: efcPartisanOpeningScene, hide: efcPartisanOpeningHide, enabled: efcPartisanOpeningEnabled, skip: efcPartisanOpeningSkip };
