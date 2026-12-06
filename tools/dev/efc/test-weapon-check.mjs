// Weapon check (owner, 6 Dec 2026): no automatic check at raid start, even after walking; the hold-R check is cancelled at once
// by jump, sprint, fire or aim, and the jump still happens. Ends at rest with the ammunition unchanged.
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
    PL.ent.arms = makeArms(['ak47']);
    vmEquip(curW().def);
    VM.action = null; PL.noFireT = 0; PL.ent.health = 100;
    efcEmit('raid:begin');
    key(true, 'KeyW');
    let auto = false;
    for (let i = 0; i < 480; i++) { step(1); auto ||= VM.action === 'raidCheck'; }
    key(false, 'KeyW');
    step(30);
    const out = { auto };
    const ways = {
      jump: [() => key(true, 'Space'), () => key(false, 'Space')],
      sprint: [() => { key(true, 'KeyW'); key(true, 'ShiftLeft'); }, () => { key(false, 'ShiftLeft'); key(false, 'KeyW'); }],
      fire: [() => window.dispatchEvent(new MouseEvent('mousedown', { button: 0 })), () => window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }))],
      aim: [() => { PL.adsWant = true; }, () => { PL.adsWant = false; }],
    };
    for (const [name, [press, release]] of Object.entries(ways)) {
      const before = [curW().mag, curW().reserve];
      key(true, 'KeyR');
      step(70); // past the tap threshold: the slow check is on
      const started = VM.action === 'raidCheck' && !!efcRaidMagCheck?.active;
      const y0 = PL.ent.pos.y;
      press();
      step(2);
      const cancelled = VM.action !== 'raidCheck' && !efcRaidMagCheck;
      const left = name === 'jump' ? PL.ent.pos.y > y0 + 0.01 || !PL.ent.onGround : true;
      release();
      key(false, 'KeyR');
      step(90);
      out[name] = { started, cancelled, left, rest: atRest(), reloading: !!PL.reload, ammo: name === 'fire' ? true : String([curW().mag, curW().reserve]) === String(before) };
    }
    return out;
  });
  const msg = JSON.stringify(results);
  assert.equal(results.auto, false, 'no automatic check after 8 s of walking ' + msg);
  for (const name of ['jump', 'sprint', 'fire', 'aim']) {
    const r = results[name];
    assert.ok(r.started, `hold R starts the check (${name}) ` + msg);
    assert.ok(r.cancelled, `${name} cancels the check at once ` + msg);
    assert.ok(r.left, 'the jump happens ' + msg);
    assert.ok(r.rest && !r.reloading && r.ammo, `ends at rest, no reload, ammo unchanged (${name}) ` + msg);
  }
  assert.deepEqual(errors, []);
  console.log('no opening check; hold-R check cancelled by jump, sprint, fire and aim');
} finally { await browser.close(); }
