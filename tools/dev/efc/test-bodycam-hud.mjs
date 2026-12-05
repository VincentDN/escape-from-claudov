// C26 test: the bodycam OSD in raids (round-2 layout). Compass and key hint only at rest; the magazine check adds clock, extract,
// health, weapon and ammunition; new text starts in Yantis and decodes to English with digits never encoded; the prompt is redrawn
// in the centre with a key cap; pixel fonts load; the setting turns it off.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1920, h: 1080 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(async () => {
    const vis = (sel) => { const e = document.querySelector(sel); return !!e && e.checkVisibility({ checkVisibilityCSS: true }); };
    const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) efcEmit('tick', 0.05); };
    const boxes = ['#efcOsdTL', '#efcOsdTR', '#efcOsdBL', '#efcOsdBR', '#efcOsdC'];
    const out = { cls: $('hud').classList.contains('efc-hud-bodycam'), compass: vis('#efcCompass'),
      hidden: ['#xhair', '#minimap', '#killfeed', '#efcRaidHud', '#hp', '#timer', '#efcPrompt', '#efcMagCheck'].map(vis),
      heading: [0, -Math.PI / 2, Math.PI / 2, Math.PI].map((y) => Math.round(efcBhudHeading(y))) };
    tick(0.1);
    out.rest = boxes.map(vis);
    out.hintYantis = !!$('efcOsdTL').querySelector('.efcb-y'); out.hintKey = $('efcOsdTL').querySelector('.efcb-k').textContent;
    tick(2);
    out.hint = $('efcOsdTL').textContent; out.hintDone = !$('efcOsdTL').querySelector('.efcb-y');
    out.font = getComputedStyle($('efcOsdTL')).fontFamily;
    out.px = parseFloat(getComputedStyle($('efcOsdTL')).fontSize); // 20 px at 1080p: one font pixel is two screen pixels
    PL.yaw = -Math.PI / 2; tick(0.05); out.head = $('efcCompass').querySelector('.h').textContent;
    efcEmit('mag:readout', curW() || { def: { id: 'ak', name: 'Test rifle', fam: 'rifle', mag: 30 }, mag: 30 }); tick(0.05);
    out.check = boxes.map(vis);
    out.hpMid = $('efcOsdBL').querySelector('.efcb-hp').textContent; // health digits stay readable while the letters are Yantis
    out.yantisMid = !!$('efcOsdBR').querySelector('.efcb-y');
    tick(2.5);
    out.clock = $('efcOsdTR').querySelector('.efcb-clock').textContent; out.hp = $('efcOsdBL').querySelector('.efcb-hp').textContent;
    out.wpn = $('efcOsdBR').querySelector('.efcb-wpn').textContent;
    efcEmit('mag:readout', null); tick(0.1);
    out.after = boxes.map(vis);
    efcUirPrompt = () => {}; // keep the raid UI from clearing the test prompt on the next tick
    const p = $('efcPrompt'); p.classList.add('show'); $('efcPromptT').innerHTML = '<b>F</b>Search crate'; tick(0.1);
    out.prompt = [vis('#efcOsdC'), $('efcOsdC').querySelector('.efcb-k').textContent]; tick(2); out.promptText = $('efcOsdC').querySelector('.efcb-prompt').textContent;
    p.classList.remove('show');
    $('tacmap').classList.add('show'); out.mapExtracts = vis('#efcRaidHud'); $('tacmap').classList.remove('show');
    await document.fonts.load('20px "EFC OSD"'); await document.fonts.load('20px "EFC Yantis"');
    out.fonts = ['20px "EFC OSD"', '20px "EFC Yantis"'].map((f) => document.fonts.check(f));
    const toggle = [...document.querySelectorAll('label.orow')].find((row) => row.textContent.trim().startsWith('Bodycam HUD')).querySelector('input[type=checkbox]');
    out.setting = toggle.checked; toggle.click();
    out.off = { cls: $('hud').classList.contains('efc-hud-bodycam'), compass: vis('#efcCompass'), hp: vis('#hp') };
    toggle.click();
    return out;
  });
  assert.equal(r.cls, true); assert.equal(r.compass, true);
  assert.deepEqual(r.hidden, [false, false, false, false, false, false, false, false]);
  assert.deepEqual(r.heading, [0, 90, 270, 180]);
  assert.deepEqual(r.rest, [true, false, false, false, false]);
  assert.equal(r.hintYantis, true); assert.equal(r.hintKey, 'R');
  assert.equal(r.hint, 'RCHECK'); assert.equal(r.hintDone, true);
  assert.match(r.font, /EFC OSD/); assert.ok(Math.abs(r.px - 20) < 0.5, `font size ${r.px}`);
  assert.equal(r.head, '^090');
  assert.deepEqual(r.check, [false, true, true, true, false]);
  assert.match(r.hpMid, /^\d+ /);
  assert.equal(r.yantisMid, true);
  assert.match(r.clock, /^\d+ min$/); assert.match(r.hp, /^\d+ HP$/); assert.match(r.wpn, /^[A-Z0-9 .\-]+ {2}(AUTO|SEMI)$/);
  assert.deepEqual(r.after, [true, false, false, false, false]);
  assert.deepEqual(r.prompt, [true, 'F']); assert.equal(r.promptText, 'FSEARCH CRATE');
  assert.equal(r.mapExtracts, true);
  assert.deepEqual(r.fonts, [true, true]);
  assert.equal(r.setting, true);
  assert.deepEqual(r.off, { cls: false, compass: false, hp: true });
  assert.deepEqual(errors, []);
  console.log('bodycam OSD: layout at rest and in check, Yantis decode, digits kept, prompt key cap, 2 px font pixel, fonts, setting ok');
} finally {
  await browser.close();
}
