// Fire selector test (owner ask, 6 Dec 2026): every weapon's real fire modes, the FAMAS 3-round burst, semi gating, the Mk 14's
// select-fire on a semi template, single-mode weapons that do not click, and the bodycam readout.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 1280, h: 720 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const entity = PL.ent, weapon = armsW(entity), keep = { def: weapon.def, mag: weapon.mag };
    const out = { raid: efcRaidMode(), missing: Object.keys(WEAPONS).filter((id) => !EFC_FIRE_MODES[id]) };
    /* Holds the trigger for `frames` frames (the press only on the first, as PL.queued clears on the shot) and counts shots */
    const pull = (id, mode, frames = 90) => {
      weapon.def = WEAPONS[id]; weapon.mag = 30; weapon.efcMode = mode; weapon.efcBurst = null; weapon.efcSafe = false;
      entity.arms.fireCd = 0; entity.arms.reload = null; entity.arms.boltT = 0; entity.busy = false; entity.sprinting = false; entity.arms.sprintW = 0;
      const before = entity.arms.shots; let t = MATCH.time;
      for (let i = 0; i < frames; i++) {
        const I = entity.input; I.fire = true; I.firePressed = i === 0;
        efcWeaponControlInput(entity); t += 1 / 60; ctlWeapon(entity, 1 / 60, t);
      }
      entity.input.fire = entity.input.firePressed = false;
      return entity.arms.shots - before;
    };
    out.famasBurst = pull('famas', 'burst'); out.famasSemi = pull('famas', 'semi'); out.famasAuto = pull('famas', 'auto');
    out.akSemi = pull('ak47', 'semi'); out.akAuto = pull('ak47', 'auto');
    out.mk14Auto = pull('mk14', 'auto'); out.mk14Semi = pull('mk14', 'semi');
    out.aa12 = pull('aa12', 'semi'); // not a mode of the AA-12: falls back to auto
    // selector order and single-mode weapons
    const clicks = []; const mech = sfxMech; window.sfxMech = (kind, ...a) => { clicks.push(kind); return mech(kind, ...a); };
    weapon.def = WEAPONS.famas; weapon.efcMode = 'semi'; const famas = [];
    for (let i = 0; i < 3; i++) { efcWeaponControlPress('selector'); famas.push(efcFireMode(weapon)); }
    out.famasCycle = famas;
    out.osd = $('efcOsdBR').classList.contains('show') || (efcBhudUpdate(), $('efcOsdBR').classList.contains('show'));
    out.wpn = $('efcOsdBR').querySelector('.efcb-wpn').__bt;
    weapon.def = WEAPONS.m9; weapon.efcMode = undefined; efcWeaponControlPress('selector');
    out.m9 = efcFireMode(weapon);
    out.clicks = clicks.filter((k) => k === 'selector').length; window.sfxMech = mech;
    weapon.def = WEAPONS.l96; out.l96 = efcFireModeLabel(weapon);
    weapon.def = keep.def; weapon.mag = keep.mag; weapon.efcMode = undefined;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.raid);
  assert.deepEqual(r.missing, [], 'every weapon has its modes');
  assert.equal(r.famasBurst, 3, 'FAMAS burst fires three rounds per pull');
  assert.equal(r.famasSemi, 1); assert.ok(r.famasAuto > 10, 'FAMAS auto empties the trigger hold');
  assert.equal(r.akSemi, 1); assert.ok(r.akAuto > 5);
  assert.ok(r.mk14Auto > 2, 'Mk 14 auto on a semi template'); assert.equal(r.mk14Semi, 1);
  assert.ok(r.aa12 > 2, 'AA-12 is full auto only');
  assert.deepEqual(r.famasCycle, ['burst', 'auto', 'semi']);
  assert.ok(r.osd); assert.equal(r.wpn, 'FAMAS F1  SEMI');
  assert.equal(r.m9, 'semi'); assert.equal(r.clicks, 3, 'clicks only on real changes');
  assert.equal(r.l96, 'BOLT');
  assert.deepEqual(errors, []);
  console.log('fire modes ok');
} finally { await browser.close(); }
