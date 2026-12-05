// Opening weapon check (owner, 5 Dec 2026): it starts by itself after about 3 s of walking in a raid, plays the slow magazine
// check on box-magazine guns (the short check on bolt, SKS and pump guns), and aiming, firing, sprinting, reloading or switching
// cannot cancel it; it ends with the weapon at rest and the ammunition unchanged.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const results = await page.evaluate(() => {
    const step = (frames) => { for (let i = 0; i < frames; i++) matchTick(1 / 60, true); };
    const key = (down, code) => document.activeElement.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    const atRest = () => VM.cur.mag.position.distanceTo(VM.cur.magHome) < 1e-6 &&
      (!VM.cur.efcCheckHandle || VM.cur.efcCheckHandle.position.z === 0) && (!VM.cur.pump || VM.cur.pump.position.z === 0);
    for (const ent of entities) if (ent !== PL.ent) ent.alive = false;
    const out = [];
    for (const [id, kind] of [['ak47', 'magHeld'], ['l96', 'bolt'], ['rem870', 'pump']]) {
      PL.ent.arms = makeArms([id]);
      vmEquip(curW().def);
      VM.action = null; PL.noFireT = 0; PL.ent.health = 100;
      efcEmit('raid:begin');
      const before = [curW().mag, curW().reserve];
      step(150); // standing still: nothing
      const idle = VM.action;
      key(true, 'KeyW');
      let startedAt = null;
      for (let i = 0; i < 300 && !startedAt; i++) { step(1); if (VM.action === 'raidCheck') startedAt = i / 60; }
      const started = VM.action === 'raidCheck' && VM.actionData.kind === kind;
      step(20);
      // try everything that used to cancel it
      PL.adsWant = true; window.dispatchEvent(new MouseEvent('mousedown', { button: 0 })); key(true, 'ShiftLeft');
      step(30);
      const stillAfterInputs = VM.action === 'raidCheck';
      const ads = !!PL.ads;
      PL.adsWant = false; window.dispatchEvent(new MouseEvent('mouseup', { button: 0 })); key(false, 'ShiftLeft');
      key(true, 'Digit2'); key(false, 'Digit2'); key(true, 'KeyR'); step(2); key(false, 'KeyR');
      const stillAfterSwitch = VM.action === 'raidCheck' && !PL.reload;
      let readout = false;
      for (let i = 0; i < 400 && VM.action === 'raidCheck'; i++) { step(1); readout ||= $('efcMagCheck').classList.contains('show'); }
      key(false, 'KeyW');
      step(5);
      out.push({ id, idle, startedAt, started, stillAfterInputs, ads, stillAfterSwitch, readout, ended: VM.action !== 'raidCheck',
        rest: atRest(), before, after: [curW().mag, curW().reserve], pending: efcWeaponCheckPending });
    }
    return out;
  });
  for (const r of results) {
    const msg = JSON.stringify(r);
    assert.equal(r.idle, null, 'no check while standing still ' + msg);
    assert.ok(r.started && r.startedAt > 2.5 && r.startedAt < 4.5, 'starts after about 3 s of walking ' + msg);
    assert.ok(r.stillAfterInputs && !r.ads, 'aim, fire and sprint do not cancel it ' + msg);
    assert.ok(r.stillAfterSwitch, 'switch and reload do not cancel it ' + msg);
    assert.ok(r.ended && r.rest && !r.pending, 'ends at rest, once per raid ' + msg);
    assert.deepEqual(r.after, r.before, 'no shot fired, ammunition unchanged ' + msg);
    if (r.id === 'ak47') assert.ok(r.readout, 'the slow check shows the magazine readout');
  }
  assert.deepEqual(errors, []);
  console.log('opening check starts after 3 s of walking, cannot be cancelled, ends at rest with ammo unchanged:',
    results.map((r) => `${r.id} ${r.startedAt.toFixed(2)} s`).join(', '));
} finally { await browser.close(); }
