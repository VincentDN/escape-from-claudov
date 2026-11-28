import assert from 'node:assert/strict';
import { createLobby, joinLobby, launch, openPair, waitInMatch } from './net2.mjs';

const rig = await openPair({ map: 'simoun' });
try {
  const code = await createLobby(rig.host, { map: 'simoun', mode: 'raid' });
  await joinLobby(rig.guest, code);
  await launch(rig.host);
  await Promise.all([waitInMatch(rig.host), waitInMatch(rig.guest)]);
  const hostId = await rig.host.evaluate(() => {
    const e = PL.ent, spawn = e.pos.clone(), dt = 1 / 60;
    groundHeight = () => spawn.y;
    ceilingAbove = () => Infinity;
    collideCircle = () => {};
    for (const actor of entities) if (actor !== e) actor.off = true;
    window.efcTestNetDiveTick = () => {
      MATCH.time += dt;
      efcOmniPhaseAdvance(e, dt);
      ctlMove(e, dt);
      if (e.efcDiving) KEYS.KeyC = e.input.sprint = false;
      poseSoldier(e, dt);
    };
    window.efcTestNetDiveStart = (mx, mz) => {
      efcOmniReset(e);
      e.model.efcDiveAnimation = null;
      e.pos.copy(spawn); e.vel.set(0, 0, 0);
      e.onGround = true; e.vy = e.efcTactical = e.slideT = e.slideCd = 0;
      PL.yaw = PL.pitch = e.yaw = e.pitch = 0;
      e.efcPhase = null; Settings.efcSlideDive = 'tap-slide';
      Object.assign(e.input, { mx, mz, sprint: true, slide: false, jump: false, crouch: false });
      for (let i = 0; i < 30; i++) efcTestNetDiveTick();
      KEYS.KeyC = e.input.slide = true;
    };
    window.efcTestNetPublish = () => {
      NET.lastPub = -Infinity;
      const phase = efcOmniPhase(e);
      netUpdate(dt);
      return { phase, clip: e.model.efcDiveAnimation?.id, stance: efcOmniState(e), packet: efcOmniNetPublish(e) };
    };
    return NET.me;
  });
  const cases = [[0, 1, 'fwd', 'prone'], [-1, 0, 'left', 'side_left'], [1, 0, 'right', 'side_right'], [0, -1, 'back', 'supine']];
  async function readGuest(local) {
    await rig.guest.waitForFunction(({ id, phase, dir }) => {
      const remote = NET.remotes.get(id);
      return remote?.net.omni?.phase === phase && Math.abs(remote.net.omni.dir - dir) < 0.001;
    }, { id: hostId, phase: local.phase.phase, dir: local.packet[3] / 1000 }, { timeout: 30000, polling: 15 });
    return await rig.guest.evaluate(id => {
      const e = NET.remotes.get(id);
      updateRemote(e, 1 / 60);
      return { phase: efcOmniPhase(e), clip: e.model.efcDiveAnimation?.id, stance: efcOmniState(e), version: NET_PROTO };
    }, hostId);
  }
  for (const [mx, mz, direction, landing] of cases) {
    const flight = await rig.host.evaluate(([mx, mz]) => {
      efcTestNetDiveStart(mx, mz);
      for (let i = 0; i < 60; i++) {
        efcTestNetDiveTick();
        const phase = efcOmniPhase(PL.ent);
        if (phase.phase === 'flight' && phase.move === 'dive' && phase.t > 0.12) break;
      }
      return efcTestNetPublish();
    }, [mx, mz]);
    assert.equal(flight.clip, 'dive_air_' + direction);
    const guestFlight = await readGuest(flight);
    assert.equal(guestFlight.clip, flight.clip);
    assert.equal(guestFlight.stance, 'dive');
    assert.deepEqual(flight.packet, flight.packet.map(Math.trunc));
    assert.equal(guestFlight.version, 16);
    assert.ok(Math.abs(guestFlight.phase.t - flight.phase.t) < 0.05, JSON.stringify({ flight, guestFlight }));

    const impact = await rig.host.evaluate(() => {
      for (let i = 0; i < 60; i++) {
        efcTestNetDiveTick();
        if (efcOmniPhase(PL.ent).phase === 'impact' && PL.ent.efcDiveLanding?.t > 0.04) break;
      }
      return efcTestNetPublish();
    });
    assert.equal(impact.clip, 'dive_land_' + landing);
    const guestLanding = await readGuest(impact);
    assert.equal(guestLanding.clip, impact.clip);
    assert.equal(guestLanding.stance, impact.stance);
    assert.ok(Math.abs(guestLanding.phase.t - impact.phase.t) < 0.05, JSON.stringify({ impact, guestLanding }));
  }
  assert.deepEqual(rig.errors, []);
  console.log('Two clients matched all four flight and landing clips, stances and phase clocks on protocol 16');
} finally { await rig.close(); }
