// C26 test: compass-only CRT bodycam HUD in raids, the hold-R magazine check reveals status, pixel fonts load, the setting turns it off.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(async () => {
    const vis = (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility === 'visible'; };
    const status = () => ['#hp', '#nades', '#timer', '#efcCheckInfo'].map(vis);
    const out = { cls: $('hud').classList.contains('efc-hud-bodycam'), compass: vis('#efcCompass'), hidden: ['#xhair', '#minimap', '#killfeed', '#efcRaidHud'].map(vis),
      kept: ['#efcPrompt', '#efcHeal', '#efcMagCheck'].map((s) => getComputedStyle(document.querySelector(s)).visibility), status: status(),
      heading: [0, -Math.PI / 2, Math.PI / 2, Math.PI].map((y) => Math.round(efcBhudHeading(y))) };
    PL.yaw = 0; efcEmit('tick', 0.016); const t0 = EFC_BHUD.strip.style.transform;
    PL.yaw = -Math.PI / 2; efcEmit('tick', 0.016); const t1 = EFC_BHUD.strip.style.transform;
    out.turns = t0 !== t1 && /translateX/.test(t1);
    efcEmit('mag:readout', PL.weapon || PL.wpn || { def: { id: 'ak', name: 'Test rifle', fam: 'rifle' } });
    out.check = status(); out.info = $('efcCheckInfo').textContent; out.lines = $('efcCheckInfo').children.length;
    out.head = $('efcCompass').querySelector('.h').textContent;
    out.font = getComputedStyle($('efcPrompt')).fontFamily; out.key = getComputedStyle($('efcMagCheck'), '::before').content;
    efcEmit('mag:readout', null);
    out.after = status();
    $('tacmap').classList.add('show'); out.mapExtracts = vis('#efcRaidHud'); $('tacmap').classList.remove('show');
    const toggle = [...document.querySelectorAll('label.orow')].find((row) => row.textContent.trim().startsWith('Bodycam HUD in raids')).querySelector('input[type=checkbox]');
    out.setting = toggle.checked; toggle.click();
    out.off = { cls: $('hud').classList.contains('efc-hud-bodycam'), compass: vis('#efcCompass'), hp: vis('#hp') };
    toggle.click();
    await document.fonts.load('16px "EFC OSD"'); await document.fonts.load('16px "EFC Yantis"');
    out.fonts = ['16px "EFC OSD"', '16px "EFC Yantis"'].map((f) => document.fonts.check(f));
    return out;
  });
  assert.equal(r.cls, true); assert.equal(r.compass, true);
  assert.deepEqual(r.hidden, [false, false, false, false]);
  assert.deepEqual(r.kept, ['visible', 'visible', 'visible']);
  assert.deepEqual(r.status, [false, false, false, false]);
  assert.deepEqual(r.heading, [0, 90, 270, 180]);
  assert.equal(r.turns, true);
  assert.deepEqual(r.check, [false, false, false, true]);
  assert.equal(r.lines, 4); assert.equal(r.head, '090');
  assert.match(r.font, /EFC OSD/); assert.equal(r.key, '"R"'); assert.deepEqual(r.fonts, [true, true]);
  assert.match(r.info, /Health\d+Time\d+:\d\d/);
  assert.deepEqual(r.after, [false, false, false, false]);
  assert.equal(r.mapExtracts, true);
  assert.equal(r.setting, true);
  assert.deepEqual(r.off, { cls: false, compass: false, hp: true });
  assert.deepEqual(errors, []);
  console.log('bodycam HUD: CRT pixel type, compass only, mag check status, heading, map extracts, setting ok');
} finally {
  await browser.close();
}
