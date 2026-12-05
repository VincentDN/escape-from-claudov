// Alt free-look: holding Alt turns the head and not the gun, limits, shots follow the gun, crosshair hides, release snaps back.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const out = { pointer: pointerActive() };
    matchTick(1 / 60, false);
    const yaw0 = PL.yaw, ev = (code, down) => ({ code, preventDefault() {} });
    efcFreeLookKey(ev('AltLeft'), true);
    mouseDX = -300; matchTick(1 / 60, false);
    const gun = camFwd(new THREE.Vector3()), view = camera.getWorldDirection(new THREE.Vector3());
    out.held = { active: EFC_FREE_LOOK.active, yawKept: Math.abs(PL.yaw - yaw0) < 1e-6, head: +EFC_FREE_LOOK.yaw.toFixed(3),
      apart: +gun.angleTo(view).toFixed(2), xhair: $('hud').classList.contains('efc-freelook') };
    for (let i = 0; i < 20; i++) { mouseDX = -2000; matchTick(1 / 60, false); }
    out.limit = +(EFC_FREE_LOOK.yaw * 180 / Math.PI).toFixed(1);
    efcFreeLookKey(ev('AltLeft'), false); matchTick(1 / 60, false);
    const g2 = camFwd(new THREE.Vector3()), v2 = camera.getWorldDirection(new THREE.Vector3());
    out.released = { active: EFC_FREE_LOOK.active, apart: +g2.angleTo(v2).toFixed(3), yawKept: Math.abs(PL.yaw - yaw0) < 1e-6, xhair: $('hud').classList.contains('efc-freelook') };
    return out;
  });
  assert.equal(r.pointer, true, 'pointer active in the harness');
  assert.equal(r.held.active, true); assert.equal(r.held.yawKept, true, 'the gun keeps its heading');
  assert.ok(r.held.head > 0.3 && r.held.apart > 0.3, 'the head turns away from the gun: ' + JSON.stringify(r.held));
  assert.equal(r.held.xhair, true, 'crosshair hidden while looking');
  assert.equal(r.limit, 110, 'yaw limit 110 degrees');
  assert.deepEqual(r.released, { active: false, apart: 0, yawKept: true, xhair: false });
  assert.deepEqual(errors, []);
  console.log('free look ok', JSON.stringify(r));
} finally { await browser.close(); }
