import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await startSolo(page);
  const result = await page.evaluate(() => {
    GPUX.halt = true;
    const e = PL.ent, dt = 1 / 60, floor = e.pos.y, anchor = e.pos.clone();
    groundHeight = () => floor;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    for (const actor of entities) if (actor !== e) actor.off = true;
    const clips = EFC_OMNI_CLIPS.filter(clip => clip.id.startsWith('dive_'));
    for (const clip of clips) efcOmniClipParse(JSON.stringify(clip));
    const run = (mx, mz, turn) => {
      e.pos.copy(anchor); e.vel.set(0, 0, 0); e.vy = 0;
      e.efcDiving = e.efcProne = e.crouch = false;
      e.efcPhase = e.efcGroundDive = e.efcProneTurn = e.efcDiveLanding = null;
      e.efcDiveCooldown = e.slideT = e.slideCd = 0; e.onGround = true;
      e.yaw = e.pitch = PL.yaw = PL.pitch = 0;
      Settings.efcSlideDive = 'tap-slide';
      Object.assign(e.input, { mx, mz, sprint: true, slide: false, jump: false, crouch: false });
      for (let i = 0; i < 32; i++) ctlMove(e, dt);
      e.input.slide = KEYS.KeyC = true;
      const rows = [];
      let flight = 0;
      for (let i = 0; i < 88; i++) {
        efcOmniPhaseAdvance(e, dt);
        ctlMove(e, dt);
        if (e.efcDiving) {
          e.input.sprint = KEYS.KeyC = false;
          if (turn) e.yaw = Math.min(++flight / 11, 1) * turn;
        }
        poseSoldier(e, dt);
        const state = e.model.efcDiveAnimation;
        if (!state) continue;
        const forward = new V3(0, 0, -1).applyQuaternion(e.model.gun.quaternion);
        const aim = new V3(0, 0, -1).applyEuler(new THREE.Euler(efcOmniAimPitch(e, e.pitch), efcOmniAimYaw(e, e.yaw), 0, 'YXZ'));
        rows.push({ clip: state.id, mixDone: state.elapsed >= EFC_OMNI_CLIP_BLEND,
          angle: forward.angleTo(aim),
          joints: [J_PEL, J_CHE, J_HEAD, J_FTL, J_FTR].map(joint => e.model.J[joint].clone().sub(e.pos).toArray()) });
      }
      return rows;
    };
    return { ids: clips.map(clip => clip.id),
      routes: [run(0, 1, 0), run(1, 0, 0), run(-1, 0, 0), run(0, -1, 0), run(0, 1, Math.PI)] };
  });
  const seen = new Set(result.routes.flatMap(rows => rows.map(row => row.clip)));
  assert.equal(result.ids.length, 10);
  assert.deepEqual([...seen].sort(), result.ids.slice().sort());
  for (const rows of result.routes) {
    assert.ok(rows.length >= 25, JSON.stringify(rows.map(row => row.clip)));
    for (const [i, row] of rows.entries()) {
      assert.ok(row.angle < Math.PI / 60 && row.joints.flat().every(Number.isFinite), JSON.stringify(row));
      if (row.clip.startsWith('dive_land_') && row.mixDone) {
        assert.ok(row.joints.every(j => j[1] > 0), JSON.stringify(row));
        assert.ok(row.joints[0][1] < 0.32, JSON.stringify(row));
      }
      if (i) {
        const prior = rows[i - 1];
        for (const [j, p] of row.joints.entries()) {
          const change = Math.hypot(...p.map((n, k) => n - prior.joints[j][k]));
          assert.ok(change < 0.53, JSON.stringify({ phase: row.clip, prior: prior.clip, j, change }));
        }
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log('Authored dives passed: ten clips through live movement, all four headings, turn in flight, aim alignment and grounded landings');
} finally { await browser.close(); }
