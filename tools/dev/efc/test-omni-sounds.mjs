import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await startSolo(page);
  const cases = await page.evaluate(() => {
    GPUX.halt = true;
    const e = PL.ent, dt = 1 / 60, spawn = e.pos.clone();
    groundHeight = () => spawn.y;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    for (const actor of entities) if (actor !== e) actor.off = true;
    let effects, phases, surface;
    surfaceAt = () => surface;
    sfxSlide = () => effects.push(['slide']);
    sfxLand = (material, gain) => effects.push(['land', material, gain]);
    efcOmniLaunchFoley = () => effects.push(['cloth']);
    efcOn('omni:phase', event => phases.push([event.move, event.phase]));
    const tick = (n = 1) => {
      for (let i = 0; i < n; i++) { e.health = 100; matchTick(dt, true); }
    };
    return ['slide', 'ground', 'air'].map(route => {
      efcOmniReset(e);
      e.efcPhase = null; e.pos.copy(spawn);
      e.vel.set(0, 0, 0); e.vy = e.slideT = e.slideCd = e.slideBuf = 0;
      e.onGround = true; e.jumpHeld = false;
      PL.crouchToggle = false; PL.wasSliding = false;
      PL.yaw = PL.pitch = 0;
      Settings.efcSlideDive = 'tap-slide';
      KEYS.KeyW = KEYS.ShiftLeft = true; KEYS.KeyC = KEYS.Space = false;
      effects = []; phases = [];
      surface = route === 'air' ? 'dirt' : 'concrete';
      tick(38);
      if (route === 'air') {
        KEYS.Space = true; tick(2); KEYS.Space = false;
      }
      KEYS.KeyC = route !== 'slide';
      e.input.slide = true;
      for (let i = 0; i < 116; i++) {
        tick();
        if (e.efcDiving) KEYS.KeyC = false;
      }
      return { route, effects, phases };
    });
  });
  for (const { route, effects, phases } of cases) {
    const context = JSON.stringify({ route, effects, phases });
    if (route === 'slide') {
      assert.deepEqual(effects, [['slide']], context);
      assert.equal(phases.filter(([move, phase]) => move === 'slide' && phase === 'enter').length, 1, context);
    } else {
      assert.deepEqual(effects, [['cloth'], ['land', route === 'ground' ? 'concrete' : 'dirt', 0.86]], context);
      assert.equal(phases.filter(([move, phase]) => move === 'dive' && phase === (route === 'ground' ? 'launch' : 'flight')).length, 1, context);
      assert.equal(phases.filter(([move, phase]) => move === 'dive' && phase === 'impact').length, 1, context);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Movement sound checks passed: one slide cue and one cloth and surface impact cue for each dive type');
} finally { await browser.close(); }
