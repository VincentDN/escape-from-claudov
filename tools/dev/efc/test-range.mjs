// Shooting range: the #range route boots the range map with no hostiles, every weapon lies on the table within reach of the cabinet top,
// looking at a weapon and pressing F puts it in hand with full ammunition, ammunition never runs out, the stored loadout is never used,
// and the main menu has the entry. Run after python3 build.py, over http: EFC_TEST_URL=http://localhost:8000/dist/index.html
// node tools/dev/efc/test-range.mjs [shot.png]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const shot = process.argv[2];
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const boot = await page.evaluate(() => {
    for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
    const keys = efcRangeWeaponKeys(), top = EFC_RANGE.cab.h, C = EFC_RANGE.cab;
    const off = EFC_RANGE.guns.filter((g) => {
      const b = new THREE.Box3().setFromObject(g.obj.children[0].children[0], true);
      return b.min.y < top - 0.01 || b.min.y > top + 0.05 || b.min.x < C.x0 - 0.15 || b.max.x > C.x1 + 0.15 || b.max.z > C.z0 + C.n * C.len;
    }).map((g) => g.wkey);
    return {
      map: MAPL.id, state: MATCH.state, hostiles: entities.filter((e) => !e.isPlayer && (e.alive || !e.off)).length,
      banner: document.getElementById('msg').textContent + '|' + document.getElementById('msg').className, guns: EFC_RANGE.guns.length, weapons: keys.length, off, savedMap: JSON.parse(localStorage.getItem('dc_settings')).map,
      yaw: Math.round((PL.efcRangeYaw = PL.yaw) * 100) / 100, weapon: EFC.inv && EFC.inv.slots.primary && EFC.inv.slots.primary.id, pos: [PL.ent.pos.x, PL.ent.pos.z].map((v) => Math.round(v * 10) / 10),
    };
  });
  console.log(JSON.stringify(boot));
  assert.equal(boot.map, 'range'); assert.equal(boot.state, 'playing'); assert.equal(boot.hostiles, 0);
  assert.equal(boot.guns, boot.weapons); assert.ok(boot.guns >= 10);
  assert.deepEqual(boot.off, [], 'every weapon rests on the cabinet top');
  assert.equal(boot.savedMap, 'claudov', 'the saved map is the player\'s own');
  assert.equal(boot.weapon, 'w_sks', 'the free kit');
  assert.ok(!/Raid, \d+ minutes/.test(boot.banner) && !/show/.test(boot.banner), 'no raid clock banner: ' + boot.banner);
  ok(`#range boots the range: ${boot.guns} weapons on the table, no hostiles, free kit, saved settings untouched`);

  // look at each weapon in turn from in front of the table, press F, it is in hand
  const takes = await page.evaluate(async () => {
    const out = [];
    for (const gun of EFC_RANGE.guns) {
      const c = new THREE.Box3().setFromObject(gun.hit, true).getCenter(new THREE.Vector3());
      PL.ent.pos.set(EFC_RANGE.cab.x0 - 0.9, 0, c.z); PL.ent.vel.set(0, 0, 0);
      const eye = new THREE.Vector3(PL.ent.pos.x, 1.62, c.z);
      camera.position.copy(eye); camera.lookAt(c); camera.updateMatrixWorld();
      const picked = efcRangePick();
      if (picked !== gun) { out.push([gun.wkey, 'not picked: ' + (picked && picked.wkey)]); continue; }
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true }));
      dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f', bubbles: true }));
      for (let k = 0; k < 45; k++) matchTick(1 / 30, false);
      const w = curW();
      if (!w || w.def.id !== gun.wkey) out.push([gun.wkey, 'held ' + (w && w.def.id)]);
      else if (w.reserve < w.def.reserve) out.push([gun.wkey, 'reserve ' + w.reserve]);
    }
    return out;
  });
  assert.deepEqual(takes, [], 'every weapon can be taken and is held with full reserve');
  ok('every weapon on the table can be looked at, taken with F and is held with a full reserve');

  const ammo = await page.evaluate(() => {
    const w = curW(); w.reserve = 0; w.mag = 0;
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    return { reserve: w.reserve, max: w.def.reserve, stash: efcCall('stash:get').freeKit };
  });
  assert.equal(ammo.reserve, ammo.max);
  ok('ammunition never runs out');

  // C28-2 animation debug panel
  const dbg = await page.evaluate(() => {
    const out = {};
    PL.ent.pos.set(0, 0, 8); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; // facing +z, open floor ahead
    dispatchEvent(new KeyboardEvent('keydown', { code: 'F12', key: 'F12', bubbles: true }));
    out.open = !!EFC_RDBG.panel && !EFC_RDBG.panel.hidden;
    out.fields = EFC_RDBG.fields.length;
    const kind = VM.cur.kind, f = EFC_RDBG.fields.find((x) => x.root === 'hip' && x.path[1] === 0);
    const before = VM_HIP[kind][0];
    f.input.value = String(before + 0.05); f.input.dispatchEvent(new Event('input'));
    out.hipChanged = Math.abs(VM_HIP[kind][0] - before - 0.05) < 1e-9;
    out.saved = Object.keys(JSON.parse(localStorage.getItem('efc_range_tune_v1') || '{}'));
    const z0 = PL.ent.pos.z;
    efcRdbgSetPreview('run');
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    out.moved = Math.round((PL.ent.pos.z - z0) * 100) / 100;
    efcRdbgSetPreview('loop');
    efcRdbgSetPreview('aim'); for (let k = 0; k < 20; k++) matchTick(1 / 30, false);
    out.aim = PL.adsWant;
    efcRdbgSetPreview('aim');
    const shots0 = PL.shots;
    efcRdbgSetPreview('recoil'); let peak = 0;
    for (let k = 0; k < 30; k++) { matchTick(1 / 30, false); peak = Math.max(peak, Math.abs(VM.rec.z) + Math.abs(VM.rec.rx)); }
    out.kick = peak > 0; out.kickShots = PL.shots - shots0;
    efcRdbgSetPreview('fx');
    for (let k = 0; k < 45; k++) matchTick(1 / 30, false);
    out.fxShots = PL.shots - shots0; out.magFull = curW().mag >= curW().def.mag - 1;
    efcRdbgSetPreview('fx');
    efcRdbgReset();
    out.reset = Math.abs(VM_HIP[kind][0] - before) < 1e-9 && localStorage.getItem('efc_range_tune_v1') === '{}';
    efcRdbgToggle(false);
    return out;
  });
  console.log(JSON.stringify(dbg));
  assert.ok(dbg.open && dbg.fields > 20, 'F12 opens the panel with the values');
  assert.ok(dbg.hipChanged && dbg.saved.length === 1, 'an edit reaches the live value and is saved');
  assert.ok(dbg.moved > 1, 'the run loop moves the player');
  assert.ok(dbg.aim, 'aim preview holds aim');
  assert.ok(dbg.kick && dbg.kickShots === 0, 'recoil preview kicks the viewmodel without firing');
  assert.ok(dbg.fxShots > 0 && dbg.magFull, 'recoil with effects fires real shots with the magazine kept full');
  assert.ok(dbg.reset, 'reset puts the game values back and clears the saved edits');
  ok('F12 animation debug panel: previews, live values, saved edits, reset');

  if (shot) {
    // three views: the spawn heading (the table), along the table towards the firing line, and downrange from the line
    const views = [[2.2, 4.2, null, -0.3], [3.2, 0.5, Math.PI - 0.32, -0.12], [1.2, 18.8, Math.PI, -0.04]]; // spawn, table end, behind the line
    for (const [i, [x, z, yaw, pitch]] of views.entries()) {
      await page.evaluate(([x, z, yaw, pitch]) => {
        PL.ent.pos.set(x, 0, z); PL.ent.vel.set(0, 0, 0);
        if (yaw === null) yaw = PL.efcRangeYaw ?? (PL.efcRangeYaw = PL.yaw); else PL.efcRangeYaw ??= PL.yaw;
        PL.yaw = yaw; PL.pitch = pitch;
      }, [x, z, yaw, pitch]);
      await page.waitForTimeout(3500);
      const file = shot.replace(/\.png$/, '') + '-' + (i + 1) + '.png';
      await page.screenshot({ path: file });
      ok('screenshot ' + file);
    }
    await page.evaluate(() => { PL.ent.pos.set(1, 0, 6); PL.yaw = Math.PI - 0.3; PL.pitch = -0.1; efcRdbgToggle(true); efcRdbgSetPreview('run'); efcRdbgSetPreview('aim'); efcRdbgSetPreview('fx'); });
    await page.waitForTimeout(2500);
    const file = shot.replace(/\.png$/, '') + '-panel.png';
    await page.screenshot({ path: file });
    ok('screenshot ' + file);
  }
  assert.deepEqual(errors, []);
  ok('no page errors');
} catch (e) {
  console.error(e); if (errors.length) console.error(errors.join('\n')); process.exitCode = 1;
} finally { await browser.close(); }
