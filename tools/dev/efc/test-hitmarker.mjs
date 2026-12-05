// Hit marker test (owner ask, 5 Dec 2026): in a raid a hit shows the small X with the tick, a headshot kill the red kill X with the
// confirm (our own c21_h sounds), the engine's marker stays hidden, and the setting turns it all off.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1920, h: 1080 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(async () => {
    initAudio(); await sfxLoad('realism_body');
    const played = []; const real = sfxPlay;
    window.sfxPlay = (id, ...a) => { played.push(id); return real(id, ...a); };
    PL.actT = 1e9; const x = () => document.getElementById('efcHitX');
    const out = { raid: efcRaidMode(), ready: sfxReady('realism_body'), takes: [1, 2, 3].map((n) => (SFX.bank.get('c21_h' + n) || []).length) };
    hitFeedback(false, false);
    out.hit = [...x().classList].sort().join(' '); out.hitVis = x().checkVisibility({ checkVisibilityCSS: true, opacityProperty: false });
    out.engine = getComputedStyle($('hitmarker')).display;
    out.w = x().querySelector('i').getBoundingClientRect().width;
    hitFeedback(true, true); out.kill = [...x().classList].sort().join(' ');
    out.played = played.slice();
    Settings.efcHitMarker = false; x().classList.remove('on', 'head', 'kill'); played.length = 0;
    hitFeedback(false, true); out.off = [...x().classList].join(' '); out.offPlayed = played.length;
    Settings.efcHitMarker = true;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.raid);
  assert.deepEqual(r.takes, [3, 3, 3]);
  assert.equal(r.hit, 'on'); assert.ok(r.hitVis);
  assert.equal(r.engine, 'none');
  assert.ok(r.w > 2, 'marker arms are drawn');
  assert.equal(r.kill, 'head kill on');
  assert.deepEqual(r.played, ['c21_h1', 'c21_h3', 'c21_h2']);
  assert.equal(r.off, ''); assert.equal(r.offPlayed, 0);
  assert.deepEqual(errors, []);
  console.log('hit marker ok');
} finally { await browser.close(); }
