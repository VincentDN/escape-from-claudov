import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await startSolo(page);
  const result = await page.evaluate(() => {
    const original = PL.ent, floor = 30;
    let ground = floor, ceiling = Infinity;
    groundHeight = () => ground;
    ceilingAbove = () => ceiling;
    collideCircle = () => {};
    for (const actor of entities) if (actor !== original) actor.off = true;
    const cases = [];
    try {
      for (const hz of [30, 60, 120]) {
        const dt = 1 / hz;
        const tick = (actor, count = 1) => {
          for (let i = 0; i < count; i++) {
            ctlMove(actor, dt);
            efcOmniPhaseAdvance(actor, dt);
          }
        };
        const setup = () => {
          ground = floor;
          ceiling = Infinity;
          KEYS.KeyC = false;
          Settings.efcSlideDive = 'tap-slide';
          const actor = { isPlayer: true, alive: true, pos: new V3(0, floor, 0), vel: new V3(), eyeH: 1.62, yaw: 0, pitch: 0, crouchAmt: 0 };
          PL.ent = actor;
          initCtl(actor, ['m4'], 1);
          Object.assign(actor.input, { mx: 0, mz: 1, sprint: true });
          return actor;
        };
        const startSlide = (actor) => {
          tick(actor, Math.ceil(hz * 0.6));
          actor.input.slide = true;
          tick(actor);
          if (actor.slideT <= 0) throw new Error('Expected slide');
        };
        const measure = (actor, start, drop = false) => {
          if (!actor.efcDiving) throw new Error('Expected dive');
          const speed = Math.hypot(actor.vel.x, actor.vel.z);
          KEYS.KeyC = actor.input.sprint = false;
          actor.input.mx = actor.input.mz = 0;
          if (drop) ground = -30;
          for (let i = 0; i < hz * 4 && !actor.onGround; i++) tick(actor);
          if (!actor.onGround) throw new Error('Expected landing');
          return { distance: Math.hypot(actor.pos.x - start.x, actor.pos.z - start.z), speed };
        };
        const slideDive = (drop = false) => {
          const actor = setup();
          startSlide(actor);
          const slideSpeed = Math.hypot(actor.vel.x, actor.vel.z);
          actor.input.sprint = false;
          KEYS.KeyC = actor.input.slide = true;
          let ticks = 0, start;
          while (!actor.efcDiving && ticks < hz / 2) {
            start = actor.pos.clone();
            tick(actor);
            ticks++;
          }
          return { ...measure(actor, start, drop), slideSpeed, hold: ticks * dt };
        };
        const airDive = () => {
          const actor = setup();
          startSlide(actor);
          actor.input.sprint = false;
          actor.input.jump = true;
          tick(actor);
          actor.input.jump = false;
          const start = actor.pos.clone();
          const jumpSpeed = Math.hypot(actor.vel.x, actor.vel.z);
          actor.input.slide = true;
          tick(actor);
          return { ...measure(actor, start), jumpSpeed };
        };
        const tacDive = () => {
          const actor = setup();
          tick(actor, Math.ceil(hz * 0.11));
          actor.input.sprint = false;
          tick(actor);
          actor.input.sprint = true;
          tick(actor, Math.ceil(hz * 0.23));
          const tactical = actor.efcTactical > 0;
          KEYS.KeyC = actor.input.slide = true;
          let start;
          for (let i = 0; i < hz && !actor.efcDiving; i++) {
            start = actor.pos.clone();
            tick(actor);
          }
          return { ...measure(actor, start), tactical };
        };
        const getup = (key, blocked = false) => {
          const actor = setup();
          actor.input.sprint = false;
          actor.eyeH = EFC_PRONE.eye;
          efcOmniDiveLand(actor);
          if (blocked) ceiling = floor + 1.2;
          actor.input[key] = true;
          let rise = 0, peakEye = actor.eyeH;
          for (let i = 0; i < hz && actor.efcProne; i++) {
            tick(actor);
            if (actor.efcPhase.move === 'getup') rise++;
            peakEye = Math.max(peakEye, actor.eyeH);
          }
          if (!blocked) tick(actor, Math.ceil(hz * 0.2));
          return { rise: rise * dt, peakEye, prone: actor.efcProne, sprinting: actor.sprinting, cooldown: actor.efcDiveCooldown };
        };
        cases.push({ hz, slide: slideDive(), air: airDive(), tactical: tacDive(), drop: slideDive(true),
          sprint: getup('sprint'), jump: getup('jump'), blocked: getup('jump', true) });
      }
    } finally {
      PL.ent = original;
      KEYS.KeyC = false;
    }
    return cases;
  });
  for (const run of result) {
    const label = JSON.stringify(run);
    for (const route of [run.slide, run.air, run.tactical]) assert.ok(route.distance >= 4.5 && route.distance <= 5.5, label);
    assert.ok(Math.abs(run.slide.speed - run.slide.slideSpeed) < 0.08, label);
    assert.ok(Math.abs(run.air.speed - run.air.jumpSpeed) < 0.08, label);
    assert.ok(run.tactical.tactical && run.drop.distance <= 6.001 && run.drop.distance > 5.95, label);
    assert.ok(run.slide.hold >= 0.18 - 1e-6 && run.slide.hold < 0.18 + 1 / run.hz + 1e-6, label);
    for (const rise of [run.sprint, run.jump]) {
      assert.ok(Math.abs(rise.rise - 0.35) <= 1 / run.hz + 1e-6, label);
      assert.ok(!rise.prone && rise.sprinting && rise.peakEye > 1.5, label);
    }
    assert.ok(run.blocked.prone && run.blocked.rise === 0, label);
  }
  assert.deepEqual(errors, []);
  console.log('Momentum chains passed at 30, 60 and 120 Hz, including the 6 m cap, fast rise, sprint and low ceiling');
} finally {
  await browser.close();
}
