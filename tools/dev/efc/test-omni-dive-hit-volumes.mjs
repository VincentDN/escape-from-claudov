import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await startSolo(page);
  const results = await page.evaluate(() => {
    GPUX.halt = true;
    const e = PL.ent, dt = 1 / 60, floor = 30;
    const warden = entities.find(actor => actor !== e && actor.squad === 'w' && actor.alive);
    if (!warden) throw new Error('A Warden is required');
    initCtl(warden, ['m4'], 1);
    setSoldierGun(warden.model, 'm4');
    warden.dmgMul = 0.32;
    const anchor = e.pos.clone().setY(floor);
    entities.splice(0, entities.length, e, warden);
    groundHeight = () => floor;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    rayWorld = () => null;
    const originalCone = coneDir;
    coneDir = forward => forward.clone();
    const tick = () => {
      efcOmniPhaseAdvance(e, dt);
      ctlMove(e, dt);
      if (e.efcDiving) KEYS.KeyC = e.input.sprint = false;
      poseSoldier(e, dt);
    };
    const read = (travel, name) => {
      const count = hitSpheres(e), template = efcOmniHitVolumes(e);
      const targets = [entHead(e, new V3()), entChest(e, new V3()), efcOmniHitPoint(e, template.at(-1), new V3())];
      const bodyAxis = targets[0].clone().sub(targets[2]);
      const side = bodyAxis.clone().cross(UP).normalize();
      const ray = (target, sign) => {
        const origin = target.clone().addScaledVector(side, sign * 3.5);
        const hit = rayEntities(origin, target.clone().sub(origin).normalize(), 3.8, warden);
        return hit?.ent === e ? hit.part : null;
      };
      const rays = [-1, 1].map(sign => targets.map(target => ray(target, sign)));
      const travelSpan = Math.abs(bodyAxis.dot(travel));
      const oldHead = e.pos.clone().add(new V3(0, 1.63, 0));
      warden.pos.copy(e.pos).addScaledVector(side, 3.5);
      warden.vel.set(0, 0, 0);
      poseSoldier(warden, dt);
      const dir = targets[1].clone().sub(entEye(warden, new V3())).normalize();
      warden.yaw = Math.atan2(-dir.x, -dir.z);
      warden.pitch = Math.asin(dir.y);
      e.health = 100;
      armsW(warden).mag = Math.max(1, armsW(warden).mag);
      const fired = ctlShoot(warden, MATCH.time);
      return { name, direction: travel.toArray(), count, rays, travelSpan, oldHead: ray(oldHead, 1), wardenHit: fired.hitAny, health: e.health };
    };
    const routes = [];
    try {
      for (const [mx, mz] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
        efcOmniReset(e); e.efcPhase = null; e.model.efcDiveAnimation = null;
        e.alive = true; e.health = 100;
        e.pos.copy(anchor); e.vel.set(0, 0, 0);
        e.onGround = true; e.vy = e.slideT = e.slideCd = 0;
        PL.yaw = PL.pitch = e.yaw = e.pitch = 0;
        Settings.efcSlideDive = 'tap-slide';
        Object.assign(e.input, { mx, mz, sprint: true, jump: false, crouch: false, slide: false });
        for (let i = 0; i < 30; i++) tick();
        e.input.slide = KEYS.KeyC = true;
        for (let i = 0; i < 36; i++) {
          tick();
          const phase = efcOmniPhase(e);
          if (phase.phase === 'flight' && phase.t > 0.12) break;
        }
        const travel = new V3(mx, 0, -mz);
        routes.push(read(travel, 'flight'));
        for (let i = 0; i < 55; i++) {
          tick();
          if (e.efcDiveLanding?.t > 0.085) break;
        }
        routes.push(read(travel, 'impact'));
      }
    } finally { coneDir = originalCone; }
    return routes;
  });
  assert.equal(results.length, 8);
  for (const result of results) {
    const context = JSON.stringify(result);
    assert.equal(result.count, 7, context);
    for (const rays of result.rays) assert.deepEqual(rays, ['head', 'body', 'legs'], context);
    assert.equal(result.oldHead, null, context);
    assert.ok(result.name !== 'flight' || result.travelSpan > 0.5, context);
    assert.ok(result.wardenHit && result.health < 100, context);
  }
  assert.deepEqual(errors, []);
  console.log('Dive hit volumes passed from both sides in all four directions, including live Warden hits during flight and impact');
} finally { await browser.close(); }
