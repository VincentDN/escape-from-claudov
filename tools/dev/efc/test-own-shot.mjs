// Own gunshots (77-efc-own-shot.js): the M4, AK and MP5 play the C21 G takes, open take under the sky, street take in streets and indoors;
// other guns, suppressed guns and the setting switched off keep the engine's own shot.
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
      banks: ['c21_g1', 'c21_g2', 'c21_g3', 'c21_g4', 'c21_g5', 'c21_g6'].map((id) => sfxHas(id)),
      m4: [pick('rifle', 'open'), pick('rifle', 'urban'), pick('rifle', 'corridor')],
      ak: [pick('ak', 'open'), pick('ak', 'room_s')], mp5: [pick('smg', 'open'), pick('smg', 'hall')],
      other: pick('sniper', 'open'), sup: efcOwnShot(Object.assign({}, GUNSND.rifle, { sup: true })),
    };
    Settings.efcOwnShot = false; out.off = pick('rifle', 'open'); Settings.efcOwnShot = true;
    EFC_SPACE.cur = 'open'; const n = EFC_OWN_SHOT.log.length; sfxGun('rifle', null); out.played = EFC_OWN_SHOT.log.length - n;
    return out;
  });
  assert.deepEqual(r.banks, [true, true, true, true, true, true], 'all six G banks are in realism_fire');
  assert.deepEqual(r.m4, ['c21_g1', 'c21_g2', 'c21_g2']);
  assert.deepEqual(r.ak, ['c21_g3', 'c21_g4']);
  assert.deepEqual(r.mp5, ['c21_g5', 'c21_g6']);
  assert.equal(r.other, null); assert.equal(r.sup, null); assert.equal(r.off, null);
  assert.equal(r.played, 1, 'sfxGun asks for the own-shot take');
  assert.deepEqual(errors, []);
  console.log('own shot ok', JSON.stringify(r));
} finally { await browser.close(); }
