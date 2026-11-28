import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo } from './harness.mjs';

const contacts = process.env.EFC_OMNI_CAMERA_FRAMES;
const { browser, page, errors } = await openGame({ w: 640, h: 360 });
try {
  await startSolo(page);
  await page.evaluate(() => {
    GPUX.halt = true;
    const e = PL.ent, from = new V3(), to = new V3();
    let anchor = e.pos.clone();
    for (let i = 0; i < NAV.count; i += 3) {
      if (NAV.comp[i] !== NAV.mainComp) continue;
      from.set(NAV.nx[i], NAV.ny[i] + 0.8, NAV.nz[i]);
      const clear = [[7, 0], [-7, 0], [0, 8], [0, -8]].every(([x, z]) => {
        to.set(from.x + x, from.y, from.z + z);
        return lineClear(from, to) && Math.abs(groundHeight(to.x, to.z, from.y, 0.3) - (from.y - 0.8)) < 0.15;
      });
      if (clear) { anchor = from.clone().add(new V3(0, -0.8, 0)); break; }
    }
    groundHeight = () => anchor.y;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    for (const actor of entities) if (actor !== e) { actor.off = true; actor.model.root.visible = false; }
    window.efcCameraRoute = (route, capture) => {
      const dt = 1 / 60, rows = [], frames = {};
      initCtl(e, ['m4'], 1);
      e.pos.copy(anchor); e.vel.set(0, 0, 0);
      e.efcPhase = null; e.leanX = e.yaw = e.pitch = 0;
      Object.assign(PL, { yaw: 0, pitch: 0, lastY: anchor.y, lastOn: true, bobA: 0, punchP: 0, punchY: 0,
        vpP: 0, vpY: 0, rollP: 0, vrollP: 0, lunge: 0, vlunge: 0, shake: 0, suppress: 0, fovK: 0, stepOff: 0, stepV: 0 });
      KEYS.KeyC = false;
      VM.ads = 0; VM.swayX = 0; VM.camK.fill(0);
      vmEquip(WEAPONS.m4);
      camera.fov = Settings.fov; camera.updateProjectionMatrix();
      Object.assign(e.input, { mx: route === 'back' ? 0 : 1, mz: route === 'back' ? -1 : 0, sprint: true });
      const snap = (name) => {
        if (!capture || frames[name]) return;
        renderFrame(dt);
        frames[name] = canvas.toDataURL('image/png').split(',')[1];
      };
      const tick = (record = true) => {
        efcFreeLookTick(0, 0);
        efcOmniPhaseAdvance(e, dt);
        ctlMove(e, dt);
        applyCamera(dt, MATCH.time, false);
        updateViewmodel(dt, { ads: false, sprint: e.sprinting, speed: e.vel.length(), grounded: e.onGround,
          crouch: e.crouch, empty: false, lat: e.vel.x, fwd: -e.vel.z, fire: false, wall: 0, slide: e.slideAmt });
        if (!record) return;
        const pose = efcOmniCameraPose(e), landing = e.efcDiveLanding;
        const phase = e.efcGroundDive?.phase ?? e.efcPhase.phase;
        const row = { phase, pose, eye: camera.position.y - e.pos.y, roll: camera.rotation.z,
          pitch: camera.rotation.x - PL.pitch, view: PL.pitch, fov: camera.fov - Settings.fov,
          aim: efcActionForward(new V3()).toArray(), airborne: !e.onGround };
        rows.push(row);
        if (route === 'slide') {
          if (phase === 'enter' && e.efcPhase.t >= 0.055) snap('entry');
          if (phase === 'glide') snap('glide');
          if (phase === 'exit') snap('exit');
        } else {
          if (phase === 'anticipation' && e.efcGroundDive.t >= 0.04) snap('anticipation');
          if (phase === 'launch' && e.efcGroundDive.t >= 0.045) snap('launch');
          if (phase === 'flight' && e.efcPhase.t >= 0.12) snap('flight');
          if (landing?.t >= 0.055) snap('impact');
          if (landing?.t >= 0.32) snap('settle');
        }
      };
      for (let i = 0; i < 32; i++) tick(false);
      snap('sprint');
      e.input.slide = true;
      KEYS.KeyC = route !== 'slide';
      for (let i = 0; i < 112; i++) {
        tick();
        if (e.efcDiving || route === 'slide') KEYS.KeyC = false;
      }
      snap('recovered');
      KEYS.KeyC = false;
      return { rows, frames };
    };
  });
  const routes = ['slide', 'side', 'back'];
  for (const route of routes) {
    const { rows, frames } = await page.evaluate(([name, capture]) => efcCameraRoute(name, capture), [route, !!contacts]);
    const min = (metric) => Math.min(...rows.map(metric));
    const max = (metric) => Math.max(...rows.map(metric));
    if (route === 'slide') {
      assert.ok(Math.abs(min(r => r.pose.roll) + 4 * Math.PI / 180) < 1e-6);
      assert.equal(max(r => r.pose.fov), 4);
      assert.ok(min(r => r.eye) < 0.87);
    } else {
      assert.ok(min(r => r.pose.height) < -0.09);
      assert.ok(min(r => r.pose.pitch) < -0.02);
      assert.equal(max(r => r.pose.fov), 6);
      assert.ok(rows.some(r => r.pose.shake > 0));
      assert.ok(rows.filter(r => r.airborne).every(r => Math.abs(r.aim[1]) < 1e-6));
      if (route === 'side') assert.ok(Math.abs(min(r => r.roll) + Math.PI / 15) < 0.003);
      else {
        assert.ok(Math.abs(max(r => r.pitch) - Math.PI / 18) < 0.003);
        assert.ok(rows.some(r => !r.airborne && r.view >= Math.PI / 18));
      }
    }
    assert.ok(Math.abs(rows.at(-1).roll) < 0.003);
    if (contacts) {
      fs.mkdirSync(contacts, { recursive: true });
      for (const [name, image] of Object.entries(frames)) fs.writeFileSync(path.join(contacts, route + '-' + name + '.png'), Buffer.from(image, 'base64'));
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of routes) {
    const { rows } = await page.evaluate(name => efcCameraRoute(name, false), route);
    assert.ok(rows.every(r => r.roll === 0 && r.fov === 0 && r.pose.shake === 0 && r.pose.pitch === 0));
    if (route === 'slide') assert.ok(rows.some(r => Math.abs(r.eye - 0.85) < 1e-6));
    else assert.ok(rows.some(r => !r.airborne && Math.abs(r.eye - 0.35) < 1e-6));
  }
  assert.deepEqual(errors, []);
  console.log('Camera curves passed: slide, side and backward dives, impact, aim isolation and reduced motion');
} finally { await browser.close(); }
