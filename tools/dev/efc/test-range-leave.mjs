// Shooting range, leaving in place (owner, 7 Dec 2026: quitting the range reloaded the tab): the menu entry opens the range, leaving the
// match goes back to the main menu with no page reload, everything the range added comes down (guns, prompt, hint, debug panel, map entry,
// #range route, radio static), the debug panel's tuning is taken off the live values, the range radio's song goes back to the menu radio at
// the same point (no restart), and the range opens again in the same tab. Audio is muted (--mute-audio).
// Run after python3 build.py: node tools/dev/efc/test-range-leave.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']);
const { page, errors } = await openGame({ browser, noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
let loads = 0;
page.on('load', () => { loads++; });
const open = async () => {
  await page.evaluate(() => { LOCK.fallback = true; initAudio && initAudio(); efcRangeOpen(); });
  await page.waitForFunction(() => EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });
};
try {
  await page.evaluate(() => { window.efcNoReloadMark = 1; });
  await open();
  const inRange = await page.evaluate(() => ({ hash: location.hash, maps: MAPS.some((m) => m.id === 'range'), hud: document.querySelectorAll('.efc-range-h').length }));
  assert.deepEqual(inRange, { hash: '#range', maps: true, hud: 1 });
  ok('the menu entry opens the range in place');

  // a tuned debug value, the radio playing a while
  await page.waitForFunction(() => EFC_RDBG.panel && EFC_RDBG.base, null, { timeout: 30000 });
  const tuned = await page.evaluate(async () => {
    const base = EFC_RDBG.base.sway ? EFC_RDBG.base.sway.look.gain : null;
    if (base != null) EFC_VM_SWAY.look.gain = base * 3;
    const el = EFCR.el; if (el) { el.muted = true; try { await el.play(); } catch (e) { /* no audio here */ } }
    await new Promise((r) => setTimeout(r, 2500));
    return { base, radio: el ? { id: EFCR.track, t: el.currentTime, paused: el.paused } : null };
  });
  console.log(JSON.stringify(tuned));

  // leave as the pause menu's Quit does
  const left = await page.evaluate(async () => {
    const before = EFCR.el && !EFCR.el.paused ? { id: EFCR.track, t: EFCR.el.currentTime } : null;
    efcCall('raid:leave');
    await new Promise((r) => setTimeout(r, 1200));
    const a = MUS.el && MUS.el.els[MUS.el.cur];
    return {
      mark: window.efcNoReloadMark, state: MATCH.state, screen: UI.screen, active: EFC_RANGE.active, hash: location.hash,
      guns: EFC_RANGE.guns.length, group: !!EFC_RANGE.group, prompt: document.querySelectorAll('.efc-range-p,.efc-range-h').length,
      panel: !!EFC_RDBG.panel || !!document.getElementById('efcRdbg'), maps: MAPS.some((m) => m.id === 'range'),
      gain: EFC_VM_SWAY.look.gain, radioPaused: !EFCR.el || EFCR.el.paused, out: EFCR.nodes ? EFCR.nodes.out.gain.value : 0,
      before, menuSong: MUS.el ? { url: MUS.url, t: a ? a.currentTime : -1, menuTrack: efcMenuTrack() } : null, takeBack: EFC_BRADIO.takeBack,
    };
  });
  console.log(JSON.stringify(left));
  assert.equal(left.mark, 1, 'no page reload'); assert.equal(loads, 0, 'no load event');
  assert.equal(left.state, 'menu'); assert.equal(left.screen, 'main'); assert.equal(left.active, false); assert.equal(left.hash, '');
  assert.equal(left.guns, 0); assert.equal(left.group, false); assert.equal(left.prompt, 0); assert.equal(left.panel, false); assert.equal(left.maps, false);
  if (tuned.base != null) assert.equal(left.gain, tuned.base, 'the debug tuning is taken off the live values');
  assert.ok(left.radioPaused, 'the range radio is paused'); assert.ok(left.out < 0.01 || !left.out, 'its static is silent: ' + left.out);
  if (left.before && left.menuSong) {
    assert.equal(left.menuSong.menuTrack, left.before.id, 'the menu takes the range radio song over');
    assert.ok(Math.abs(left.menuSong.t - left.before.t) < 3, `the song goes on where it was (${left.before.t.toFixed(1)} s -> ${left.menuSong.t.toFixed(1)} s)`);
    ok(`the menu radio carries the range song on at ${left.menuSong.t.toFixed(1)} s (range ${left.before.t.toFixed(1)} s)`);
  } else console.log('note no range radio sound in this browser, song hand-back not checked');
  ok('leaving the range goes back to the main menu with no reload, the range is taken down');

  // and it opens again in the same tab
  await open();
  const again = await page.evaluate(() => ({ mark: window.efcNoReloadMark, hud: document.querySelectorAll('.efc-range-h').length, guns: EFC_RANGE.guns.length, maps: MAPS.filter((m) => m.id === 'range').length, map: MAPL.id }));
  assert.equal(again.mark, 1); assert.equal(again.hud, 1); assert.ok(again.guns > 10); assert.equal(again.maps, 1); assert.equal(again.map, 'range');
  ok(`the range opens again in the same tab (${again.guns} items on the tables)`);
  await page.evaluate(async () => { toMenu('main'); await new Promise((r) => setTimeout(r, 300)); });
  assert.equal(await page.evaluate(() => window.efcNoReloadMark === 1 && MATCH.state === 'menu' && !EFC_RANGE.active), true);
  ok('leaving a second time stays in place too');
  // the range radio had moved on to the lament: that song becomes the menu song (Options track on its default)
  const other = await page.evaluate(() => { Settings.menuTrack = 'radio-yantis-a'; const r = efcBradioTakeBack('radio-lailo-a', 30); return { r, track: efcMenuTrack(), url: MUS.url, tab: sessionStorage.getItem('efcRadioSong') }; });
  assert.ok(other.r && other.track === 'radio-lailo-a' && /radio-lailo-a/.test(other.url) && other.tab === 'radio-lailo-a', JSON.stringify(other));
  ok('a different range song is taken on as the menu song');
  assert.deepEqual(errors.filter((e) => !/AudioContext|play\(\)/.test(e)), [], errors.join('\n'));
  ok('no page errors');
} finally { await browser.close(); }
