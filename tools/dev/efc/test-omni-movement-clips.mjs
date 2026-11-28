import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await startSolo(page);
  const report = await page.evaluate(() => {
    GPUX.halt = true;
    const actor = PL.ent, dt = 1 / 60;
    const spawn = actor.pos.clone(), floor = spawn.y;
    groundHeight = () => floor;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    for (const entity of entities) if (entity !== actor) entity.off = true;
    const seen = new Set(), results = [];
    const reset = () => {
      efcOmniReset(actor);
      actor.model.efcMoveAnimation = actor.model.efcDiveAnimation = null;
      actor.pos.copy(spawn); actor.vel.set(0, 0, 0);
      actor.onGround = true; actor.crouch = actor.jumpHeld = false;
      actor.vy = actor.eyeH = actor.yaw = actor.pitch = 0;
      actor.slideT = actor.slideCd = actor.slideBuf = 0;
      actor.efcPhase = null; actor.efcDiveLanding = null;
      Object.assign(actor.input, { mx: 0, mz: 0, jump: false, crouch: false, sprint: false, slide: false });
      KEYS.KeyC = false;
    };
    const tick = (move = true) => {
      efcOmniPhaseAdvance(actor, dt);
      if (move) ctlMove(actor, dt);
      poseSoldier(actor, dt);
      const state = actor.model.efcMoveAnimation;
      if (state?.id) seen.add(state.id);
      return state;
    };
    for (const [mx, mz, wanted] of [[-1, 0, 'sprint_left'], [1, 0, 'sprint_right'], [0, -1, 'sprint_back']]) {
      reset();
      Object.assign(actor.input, { mx, mz, sprint: true });
      let maxSlip = 0, worst = null, pairs = 0, contacts = [false, false];
      const feet = [new V3(), new V3()];
      for (let i = 0; i < 110; i++) {
        const state = tick();
        if (state?.id !== wanted || state.elapsed < EFC_OMNI_CLIP_BLEND) continue;
        for (const [foot, joint] of [J_FTL, J_FTR].entries()) {
          const p = actor.model.J[joint], grounded = state.contacts[foot].on;
          if (contacts[foot] && grounded) {
            const slip = Math.hypot(p.x - feet[foot].x, p.z - feet[foot].z);
            if (slip > maxSlip) {
              maxSlip = slip;
              worst = { i, foot, cycle: state.cycle, footWorld: p.toArray(), mark: feet[foot].toArray(),
                target: state.contacts[foot].target.toArray(), hip: actor.model.J[foot ? J_HIR : J_HIL].toArray() };
            }
            pairs++;
          }
          if (grounded && !contacts[foot]) feet[foot].copy(p);
          contacts[foot] = grounded;
        }
      }
      results.push({ wanted, maxSlip, pairs, worst });
    }
    reset();
    Object.assign(actor.input, { mz: 1, sprint: true });
    tick();
    actor.input.sprint = false; tick();
    actor.input.sprint = true;
    for (let i = 0; i < 32; i++) tick();
    actor.input.slide = true;
    tick(); actor.input.sprint = false;
    for (let i = 0; i < 100; i++) tick();

    for (const onBack of [false, true]) {
      reset();
      actor.efcProne = true;
      actor.efcProneTurn = { onBack, bodyYaw: onBack ? Math.PI : 0 };
      tick(false);
      actor.efcProne = false;
      actor.efcProneTurn = null;
      for (let i = 0; i < 35; i++) tick(false);
    }
    reset();
    actor.efcProne = true;
    actor.efcDiveLanding = { t: 0.2, side: 0, rise: { t: 0.01 } };
    actor.efcProneTurn = { bodyYaw: 0, onBack: false };
    tick(false);

    for (const kind of ['mantle', 'vault']) {
      reset();
      actor.efcTraversal = { kind, next: 0, points: [spawn.clone().add(new V3(0, 0.8, -0.2))] };
      tick(false);
    }
    return { results, seen: [...seen].sort() };
  });
  assert.deepEqual(report.seen, [
    'getup_fast', 'getup_prone', 'getup_supine', 'mantle', 'slide_enter', 'slide_exit', 'slide_loop',
    'sprint_back', 'sprint_left', 'sprint_right', 'tactical_sprint', 'vault',
  ]);
  for (const result of report.results) assert.ok(result.pairs > 15 && result.maxSlip < 0.05, JSON.stringify(result));
  assert.deepEqual(errors, []);
  console.log('Movement clips passed: all twelve phases are selected and sprint foot contacts slide under 0.05 m per step');
} finally { await browser.close(); }
