// Own gunshots (77-efc-own-shot.js): every unsuppressed gun plays the C21 AK takes (G3 open, G4 street) adapted to its calibre;
// suppressed guns and the setting switched off keep the engine's own shot.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 900, h: 700, hash: '#c21', noMap: true });
try {
  await page.waitForSelector('#efcC21 button[data-a=start]', { timeout: 120000 });
  await page.click('#efcC21 button[data-a=start]');
  await page.waitForFunction(() => sfxReady('realism_fire') && sfxReady('armes'), null, { timeout: 300000, polling: 500 });
  const r = await page.evaluate(() => {
    const pick = (bank, space) => { EFC_SPACE.cur = space; const o = efcOwnShot(GUNSND[bank]); return o && o.id; };
    const out = {
      banks: ['c21_g3', 'c21_g4'].map((id) => sfxHas(id)),
      m4: [pick('rifle', 'open'), pick('rifle', 'urban'), pick('rifle', 'corridor')],
      ak: [pick('ak', 'open'), pick('ak', 'room_s')], mp5: [pick('smg', 'open'), pick('smg', 'hall')],
      all: Object.keys(GUNSND).filter((k) => !pick(k, 'open')), sup: efcOwnShot(Object.assign({}, GUNSND.rifle, { sup: true })),
    };
    EFC_SPACE.cur = 'open';
    const lvl = (k) => { const S = GUNSND[k], o = efcOwnShot(S); return { rate: o.rate, level: +(o.gain * efcOwnShotChain(S)).toFixed(3), verb: +o.verb.toFixed(2) }; };
    out.lv = { ak: lvl('ak'), smg: lvl('smg'), sniper50: lvl('sniper50'), pistol: lvl('pistol') };
    Settings.efcOwnShot = false; out.off = pick('rifle', 'open'); Settings.efcOwnShot = true;
    EFC_SPACE.cur = 'open'; const n = EFC_OWN_SHOT.log.length; sfxGun('rifle', null); out.played = EFC_OWN_SHOT.log.length - n;
    return out;
  });
  assert.deepEqual(r.banks, [true, true], 'the AK takes are in realism_fire');
  assert.deepEqual(r.m4, ['c21_g3', 'c21_g4', 'c21_g4']);
  assert.deepEqual(r.ak, ['c21_g3', 'c21_g4']);
  assert.deepEqual(r.mp5, ['c21_g3', 'c21_g4']);
  assert.deepEqual(r.all, [], 'every gun profile has a calibre');
  assert.equal(r.sup, null); assert.equal(r.off, null);
  assert.equal(r.lv.ak.level, 0.265, 'AK at the reference level (0.39 times its chain 0.68)');
  assert.ok(r.lv.smg.level < r.lv.ak.level && r.lv.sniper50.level > r.lv.ak.level, 'level follows calibre, whatever the engine gain');
  assert.ok(r.lv.pistol.rate > 1 && r.lv.sniper50.rate < 1);
  assert.equal(r.played, 1, 'sfxGun asks for the own-shot take');
  assert.deepEqual(errors, []);
  console.log('own shot ok', JSON.stringify(r));
} finally { await browser.close(); }
