import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  const result = await page.evaluate(() => {
    MATCH.mode = 'raid';
    groundHeight = () => 0;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    const h = 1 / 60;
    const soldier = isPlayer => {
      const entity = { isPlayer, pos: new V3(), vel: new V3(), yaw: 0, crouchAmt: 0 };
      initCtl(entity, ['ak47'], 1);
      return entity;
    };
    const move = (mx, mz) => {
      const e = soldier(true);
      Object.assign(e.input, { mx, mz, sprint: true });
      for (let i = 0; i < 30; i++) ctlMove(e, h);
      const sprinting = e.sprinting, speed = e.vel.length(), before = e.vel.clone().normalize();
      e.input.slide = true;
      const { slid } = ctlMove(e, h);
      const heading = e.vel.clone().normalize().dot(before);
      efcOmniPhaseAdvance(e, h);
      return { mx, mz, sprinting, speed, slid, heading, dir: e.efcPhase.dir };
    };
    const headings = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
    const tacticalStart = (mx, mz) => {
      const entity = soldier(true);
      Object.assign(entity.input, { mx, mz, sprint: true });
      ctlMove(entity, h);
      entity.input.sprint = false;
      for (let i = 0; i < 4; i++) ctlMove(entity, h);
      entity.input.sprint = true;
      ctlMove(entity, h);
      return entity;
    };
    const e = tacticalStart(0, 1);
    const tactical = e.efcTactical;
    for (let i = 0; i < 60; i++) ctlMove(e, h);
    const after = e.efcTactical;
    const diagonal = tacticalStart(1, 1);
    const onBoundary = diagonal.efcTactical;
    Object.assign(diagonal.input, { mx: 1, mz: 0.9 });
    ctlMove(diagonal, h);
    const outside = diagonal.efcTactical;
    const side = tacticalStart(-1, 0).efcTactical;
    const back = tacticalStart(0, -1).efcTactical;
    const warden = soldier(false);
    Object.assign(warden.input, { mx: 1, sprint: true });
    for (let i = 0; i < 30; i++) ctlMove(warden, h);
    return { direction: headings.map(([mx, mz]) => move(mx, mz)), tactical, after, onBoundary, outside, side, back, wardenSprinted: warden.sprinting };
  });
  for (const entry of result.direction) assert.ok(entry.sprinting && entry.slid && entry.heading > 0.999, JSON.stringify(entry));
  const multipliers = [1, 0.95, 0.9, 0.8, 0.8, 0.8, 0.9, 0.95];
  const reference = result.direction[0].speed;
  for (const [i, route] of result.direction.entries()) {
    assert.ok(Math.abs(route.speed / reference - multipliers[i]) < 0.001, JSON.stringify(route));
    assert.ok(Math.abs(route.dir - Math.atan2(route.mx, route.mz)) < 0.001, JSON.stringify(route));
  }
  assert.ok(result.tactical > 0 && result.onBoundary > 0 && result.after === 0);
  assert.equal(result.outside, 0);
  assert.equal(result.side, 0);
  assert.equal(result.back, 0);
  assert.equal(result.wardenSprinted, false);
  assert.deepEqual(errors, []);
  console.log('Eight sprint speeds and slide headings passed, including the 45-degree tactical arc and Warden movement');
} finally { await browser.close(); }
