import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo } from './harness.mjs';

const contacts = process.env.EFC_OMNI_WEAPON_FRAMES;
const { browser, page, errors } = await openGame({ w: 640, h: 360 });
try {
  await startSolo(page);
  const framing = [];
  for (const weapon of ['ak47', 'l96', 'rem870']) {
    const result = await page.evaluate(([weapon, capture]) => {
      GPUX.halt = true;
      efcSelfLegsHide();
      const e = PL.ent, dt = 1 / 60, y = e.pos.y;
      initCtl(e, [weapon], 1);
      for (const actor of entities) if (actor !== e) {
        actor.off = true;
        if (actor.model) actor.model.root.visible = false;
      }
      vmEquip(armsW(e).def);
      const frames = {};
      const neutral = () => {
        e.vel.set(0, 0, 0);
        e.efcDiving = e.efcProne = e.sprinting = false;
        e.efcDiveLanding = e.efcProneTurn = e.efcGroundDive = null;
        e.onGround = true; e.crouch = false;
        e.eyeH = 1.62; e.slideT = e.slideAmt = e.efcTactical = 0;
        e.yaw = e.pitch = e.leanX = 0;
        e.pos.y = y;
        Object.assign(PL, { pitch: 0, yaw: 0, lastY: y, bobA: 0, punchP: 0, punchY: 0, rollP: 0, shake: 0, fovK: 0 });
        vmResetHandling(VM.cur);
        VM.action = null; VM.lastAct = '';
        for (const values of [VM.efcLowPose, VM.lastGo, VM.popO, VM.popV, VM.gV]) values.fill(0);
        Object.assign(VM, { ads: 0, farK: 0, lower: 0, lowerTarget: 0, lowV: 0, lowArr: true, sling: 0 });
        VM.slideHold = false; VM.sprint = VM.sprV = VM.land = VM.vland = VM.jump = 0;
        efcFreeLookReset();
      };
      const tick = (ads = false) => {
        efcFreeLookTick(0, 0);
        applyCamera(dt, MATCH.time, false);
        updateViewmodel(dt, { ads, speed: e.vel.length(), sprint: e.sprinting, grounded: e.onGround,
          crouch: e.crouch, empty: false, lat: 0, fwd: -e.vel.z, fire: false, wall: 0, slide: e.slideAmt });
      };
      const sample = (name) => {
        if (capture && !name.startsWith('aimed') && name !== 'stand') {
          renderer.info.reset();
          renderFrame(dt);
          frames[name] = canvas.toDataURL('image/png').split(',')[1];
        }
        vmScene.updateMatrixWorld(true);
        vmCamera.updateMatrixWorld(true);
        const m = VM.cur;
        const mid = VM.holder.localToWorld(m.gripL.clone().lerp(m.gripR, 0.5)).project(vmCamera);
        const error = (hand, frame, grip) => hand.position.clone()
          .add(frame.off.clone().applyQuaternion(hand.quaternion)).distanceTo(grip);
        return { pose: VM.efcLowPose.slice(), p: VM.holder.position.toArray(), q: VM.holder.quaternion.toArray(), mid: mid.toArray(),
          grip: [error(VM.arms.R.hand, HAND_FRAMES.R, m.gripR), error(VM.arms.L.hand, lHandFrame(m), m.gripL)] };
      };
      const phase = (move, state = {}) => {
        neutral();
        Object.assign(e, state);
        e.efcPhase = { move, phase: move === 'dive' ? 'flight' : 'loop', t: 0.15, dir: 0 };
        for (let i = 0; i < 45; i++) tick();
      };
      phase('stand');
      const stand = sample('stand');
      phase('sprint', { sprinting: true });
      const sprint = sample('sprint');
      phase('tactical', { sprinting: true, efcTactical: 1 });
      const tactical = sample('tactical');
      phase('slide', { slideT: 0.4, slideAmt: 1, crouch: true, eyeH: 0.85 });
      const slide = sample('slide');
      phase('dive', { onGround: false, efcDiving: true, efcDiveDir: Math.PI, eyeH: 1.1 });
      const flight = sample('flight');
      e.onGround = e.efcProne = true; e.efcDiving = false; e.eyeH = 0.35;
      e.efcPhase = { move: 'dive', phase: 'impact', t: 0, dir: 0 };
      e.efcDiveLanding = { t: 0, dir: 0 };
      for (let i = 0; i < 4; i++) { e.efcDiveLanding.t += dt; tick(); }
      const impact = sample('impact');
      for (let i = 0; i < 12; i++) { e.efcDiveLanding.t += dt; tick(); }
      const recovered = sample('recovery');
      phase('prone', { efcProne: true, eyeH: 0.35 });
      const prone = sample('prone');
      phase('side', { efcProne: true, eyeH: 0.35, efcProneTurn: { side: 1, bodyYaw: 0 } });
      const side = sample('side');
      phase('supine', { efcProne: true, eyeH: 0.35, efcProneTurn: { onBack: true, bodyYaw: Math.PI } });
      const supine = sample('supine');

      phase('slide', { slideT: 0.4, slideAmt: 1 });
      VM.ads = 1; VM.adsSnap = true; tick(true);
      const aimedSlide = sample('aimed-slide');
      phase('stand');
      VM.ads = 1; VM.adsSnap = true; tick(true);
      const aimedStand = sample('aimed-stand');
      return { views: { stand, sprint, tactical, slide, flight, impact, recovered, prone, side, supine }, aimedSlide, aimedStand, frames };
    }, [weapon, !!contacts]);
    if (contacts) {
      fs.mkdirSync(contacts, { recursive: true });
      for (const [name, image] of Object.entries(result.frames)) fs.writeFileSync(path.join(contacts, weapon + '-' + name + '.png'), Buffer.from(image, 'base64'));
    }
    const v = result.views, detail = JSON.stringify(v);
    assert.ok(v.sprint.pose[1] < -0.01 && v.sprint.pose[5] >= Math.PI / 9, detail);
    assert.ok(v.tactical.pose[1] > 0.03 && v.tactical.pose[3] > 0.4, detail);
    assert.ok(v.slide.pose[1] < -0.023 && v.flight.pose[1] > 0.04, detail);
    assert.ok(v.impact.pose[1] < v.prone.pose[1] - 0.025 && Math.abs(v.recovered.pose[1] - v.prone.pose[1]) < 0.015, detail);
    for (const [name, view] of Object.entries(v)) {
      assert.ok(view.grip.every(error => error < 0.05), JSON.stringify({ weapon, name, view }));
      if (!view.mid.slice(0, 2).every(axis => Math.abs(axis) < 1)) framing.push({ weapon, name, screen: view.mid });
    }
    for (const [i, value] of result.aimedSlide.p.entries()) assert.ok(Math.abs(value - result.aimedStand.p[i]) < 0.005, weapon);

  }
  assert.deepEqual(framing, [], 'The grip midpoint should sit inside the first-person frame');
  assert.deepEqual(errors, []);
  console.log('Movement weapon holds passed for AK-47, L96 and Remington 870, including grip contact, ADS blend and impact recovery');
} finally { await browser.close(); }
