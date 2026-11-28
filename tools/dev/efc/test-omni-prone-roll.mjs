import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo } from './harness.mjs';

const contacts = process.env.EFC_OMNI_ROLL_FRAMES;
const { browser, page, errors } = await openGame({ w: 640, h: 360 });
try {
  await startSolo(page);
  const { sweeps, frames } = await page.evaluate(capture => {
    GPUX.halt = true;
    const e = PL.ent, dt = 1 / 60, floor = e.pos.y, frames = {};
    let reviewCamera;
    if (capture) {
      e.model.root.visible = false;
      e.model = makeSoldier(e.model.lod.skin, 0, armsW(e).def.key);
      reviewCamera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.08, 180);
      reviewCamera.layers.enable(LAYER_NEAR);
      reviewCamera.position.copy(e.pos).add(new V3(2.7, 1.35, -3.2));
      reviewCamera.lookAt(e.pos.x, e.pos.y + 0.25, e.pos.z);
      efcSelfLegsHide();
    }
    groundHeight = () => floor;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    for (const actor of entities) if (actor !== e) actor.off = true;
    e.onGround = e.efcProne = true;
    e.vel.set(0, 0, 0);
    e.pitch = 0.12;
    const forward = new V3(), expected = new V3();
    const run = (sign) => {
      e.efcProneTurn = null;
      const rows = [];
      for (let i = 0; i <= 240; i++) {
        e.yaw = sign * i * Math.PI / 120;
        PL.yaw = e.yaw; PL.pitch = e.pitch;
        efcOmniProneTurn(e, true, dt);
        poseSoldier(e, dt);
        if (reviewCamera && [0, 90, 120, 240].includes(i)) {
          layoutSoldier(e.model, true);
          renderer.info.reset();
          renderer.setRenderTarget(null);
          renderer.setViewport(0, 0, innerWidth, innerHeight);
          renderer.clear();
          renderer.render(scene, reviewCamera);
          frames[(sign < 0 ? 'left' : 'right') + '-' + i] = renderer.domElement.toDataURL('image/png').split(',')[1];
        }
        forward.set(0, 0, -1).applyQuaternion(e.model.gun.quaternion);
        expected.set(0, 0, -1).applyEuler(new THREE.Euler(e.pitch, efcOmniAimYaw(e, e.yaw), 0, 'YXZ'));
        rows.push({
          back: e.efcProneTurn.onBack, roll: e.efcProneTurn.rollAngle, error: forward.angleTo(expected),
          feet: [J_FTL, J_FTR].map(joint => e.model.J[joint].clone().sub(e.pos).toArray()),
          headHeight: e.model.J[J_HEAD].y - floor,
          muzzleHeight: e.model.gun.position.clone().add(e.model.muzzleLocal.clone().applyQuaternion(e.model.gun.quaternion)).y - floor,
        });
      }
      return rows;
    };
    return { sweeps: [run(1), run(-1)], frames };
  }, !!contacts);
  if (contacts) {
    fs.mkdirSync(contacts, { recursive: true });
    for (const [name, data] of Object.entries(frames)) fs.writeFileSync(path.join(contacts, name + '.png'), Buffer.from(data, 'base64'));
  }
  for (const [direction, rows] of sweeps.entries()) {
    assert.ok(rows.some(row => row.back) && !rows[0].back && !rows.at(-1).back);
    assert.ok(rows.some(row => Math.abs(row.roll) > 0.65 && Math.abs(row.roll) < 2.5), 'the body should pass through a side pose');
    assert.ok(rows.some(row => (direction ? -1 : 1) * row.roll > 3), 'roll direction follows the turn ' + JSON.stringify({direction, ends: [Math.min(...rows.map(row => row.roll)), Math.max(...rows.map(row => row.roll))]}));
    assert.ok(Math.max(...rows.map(row => row.error)) < Math.PI / 60, 'muzzle stays within three degrees of the view aim');
    assert.ok(rows.every(row => row.feet.every(foot => foot[1] > 0.045)), 'both legs stay clear of the ground');
    assert.ok(rows.every(row => row.muzzleHeight > 0.12), 'the muzzle stays above the ground');
    assert.ok(rows.every(row => row.headHeight >= 0.15), 'the head stays above the ground');
    for (const [i, row] of rows.entries()) {
      if (!i) continue;
      for (const [k, foot] of row.feet.entries()) {
        assert.ok(Math.hypot(...foot.map((n, j) => n - rows[i - 1].feet[k][j])) < 0.19, JSON.stringify({ i, row }));
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log('Both 360-degree prone turns passed with continuous foot arcs and under three degrees of muzzle error');
} finally { await browser.close(); }
