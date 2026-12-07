// C16-10 and C16-13 online: a host and a guest in one squad. The guest sees the host go down; the host's executioner's walk, pistol and
// captions reach the guest; the guest interrupts it by shooting the executioner, then revives the host (hold F, 5 s, back to 25
// health); finally a downed guest is executed by a host Warden and the kill reaches both machines.
import assert from 'node:assert/strict';
import { openPair, createLobby, joinLobby, launch, waitInMatch, stepBoth, settle } from './net2.mjs';

const rig = await openPair({ map: 'simoun', settings: { efcWeaponCheck: false } });
const calm = `for (const b of entities) if (!b.isPlayer && !b.isRemote && b.alive && !b.efcExec && !b.efcTest) { b.pos.set(9999, 0, 9999); b.target = null; }`;
try {
  const { host, guest } = rig, pages = [host, guest];
  const code = await createLobby(host, { mode: 'raid', map: 'simoun' });
  await joinLobby(guest, code);
  await launch(host);
  await Promise.all(pages.map((page) => waitInMatch(page)));
  for (const p of pages) await p.evaluate(() => { window.efcBarkSeen = []; efcOn('bark', (b) => window.efcBarkSeen.push({ kind: b.kind, line: b.line })); });
  const step = async (s) => { await host.evaluate((c) => new Function(c)(), calm); await stepBoth(pages, s, ''); await host.evaluate((c) => new Function(c)(), calm); await settle(80); };
  await step(1);
  const peer = (page) => page.evaluate(() => { const p = [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot); return p ? { downed: !!p.efcDowned, alive: p.alive, x: p.pos.x, z: p.pos.z, y: p.pos.y } : null; });
  // Teleport one side's own soldier (each machine simulates its own player)
  const put = (page, x, z, y) => page.evaluate(([x, z, y]) => { const me = PL.ent; me.pos.set(x, groundHeight(x, z, (y ?? me.pos.y) + (y === null ? 3 : 0.5)), z); me.vel.set(0, 0, 0); }, [x, z, y ?? null]);
  // Host: a Warden at 8 m from a soldier, in plain view of its body on the ground
  const placeWarden = (target) => host.evaluate((target) => {
    const T = target === 'me' ? PL.ent : [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot);
    const bot = entities.find((e) => !e.isPlayer && !e.isRemote && e.alive && e.squad === 'w');
    for (let a = 0; a < 80; a++) {
      const yaw = a * Math.PI / 8, r = 4 + 2 * Math.floor(a / 16), x = T.pos.x - Math.sin(yaw) * r, z = T.pos.z - Math.cos(yaw) * r, y = groundHeight(x, z, T.pos.y + 2);
      if (Math.abs(y - T.pos.y) > 0.6 || !lineClear(new V3(x, y + 1.6, z), new V3(T.pos.x, T.pos.y + 0.22, T.pos.z))) continue;
      bot.pos.set(x, y, z); bot.vel.set(0, 0, 0); bot.efcTest = true; return bot.name;
    }
    return null;
  }, target);

  // the host goes down, the guest is 30 m away
  const h0 = await host.evaluate(() => ({ x: PL.ent.pos.x, z: PL.ent.pos.z }));
  { const l = Math.hypot(h0.x, h0.z) || 1; await put(guest, h0.x - h0.x / l * 22, h0.z - h0.z / l * 22); } await step(0.6); // 22 m toward the map centre
  const wName = await placeWarden('me');
  assert.ok(wName, 'an open spot for the Warden');
  await host.evaluate(() => { EFC_EXEC.log = []; EFC_DN.log = []; const me = PL.ent, bot = entities.find((e) => e.efcTest); me.health = 90; me.protT = 0; applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1)); });
  await step(1);
  assert.equal((await peer(guest)).downed, true, 'the guest sees the host downed');
  await step(1.4); // the taunt and the walk, well before the shot (at least 4 s after the taunt)
  const mid = await guest.evaluate((n) => {
    const w = [...NET.remotes.values()].find((e) => e.name === n);
    return { gun: w && w.weapon.key, barks: window.efcBarkSeen.map((b) => b.kind) };
  }, wName);
  const hostLog = await host.evaluate(() => EFC_EXEC.log.map((r) => r.k));
  assert.ok(hostLog.includes('taunt'), 'the host starts an execution ' + JSON.stringify(hostLog));
  assert.ok(mid.barks.includes('execute_taunt'), 'the guest gets the taunt caption ' + JSON.stringify(mid));
  // the guest shoots the executioner: the hit goes to the host, the Warden gives up
  await guest.evaluate((n) => { const w = [...NET.remotes.values()].find((e) => e.name === n); applyDamage(w, 5, PL.ent, curW().def.name, false, new V3(0, 0, 1)); }, wName);
  await step(0.6);
  const ab = await host.evaluate(() => ({ last: EFC_EXEC.log[EFC_EXEC.log.length - 1], alive: PL.ent.alive, downed: !!PL.ent.efcDowned }));
  assert.equal(ab.last.k, 'abort'); assert.equal(ab.last.why, 'hurt', 'shooting the executioner stops it'); assert.ok(ab.alive && ab.downed);
  // revive: the guest walks to the host and holds F for 5 s
  await host.evaluate(() => { for (const e of entities) if (e.efcTest) { e.efcTest = false; } });
  // no hostile may shoot the reviver during the hold (being hit cancels it): the host's bots sit out the revive
  const freeze = (on) => host.evaluate((on) => { for (const e of entities) if (!e.isPlayer && !e.isRemote) { if (on) { e.efcFrozen = true; e.off = true; } else if (e.efcFrozen) { e.efcFrozen = false; e.off = false; } } }, on);
  await freeze(true);
  const hp = await peer(guest);
  let near = null;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7]]) { // the first free side of the body
    const at = await peer(guest);
    await put(guest, at.x + dx, at.z + dz, at.y); await step(0.4);
    near = await guest.evaluate(() => efcCall('downed:state'));
    if (near.near) break;
  }
  assert.ok(near.near, 'the guest is offered the revive ' + JSON.stringify(near) + await guest.evaluate(() => { const p = [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot), me = PL.ent; return JSON.stringify({ me: [me.pos.x, me.pos.y, me.pos.z, me.alive, me.squad], p: [p.pos.x, p.pos.y, p.pos.z, p.alive, !!p.efcDowned, p.squad], allied: allied(p, me), hum: efcIsHuman(p), live: efcRaidLive() }); }));
  await guest.evaluate(() => { EFC_DN.log = []; document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true })); });
  await step(2.5);
  const half = await guest.evaluate(() => efcCall('downed:state').rv);
  assert.ok(half && half.p > 0.3 && half.p < 0.7, 'revive in progress ' + JSON.stringify(half) + JSON.stringify(await guest.evaluate(() => EFC_DN.log)));
  await step(3);
  await guest.evaluate(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true })); });
  await step(0.6);
  const rv = await host.evaluate(() => ({ alive: PL.ent.alive, downed: !!PL.ent.efcDowned, health: PL.ent.health }));
  assert.deepEqual(rv, { alive: true, downed: false, health: 25 }, 'the guest revived the host ' + JSON.stringify(await host.evaluate(() => EFC_EXEC.log)) + JSON.stringify(await guest.evaluate(() => ({ log: EFC_DN.log, st: efcCall('downed:state') }))) + JSON.stringify(await host.evaluate(() => EFC_DN.log)));
  assert.equal((await peer(guest)).downed, false);
  await freeze(false);

  // a downed guest, alone: a host Warden executes them, the kill reaches both
  await put(host, hp.x + 40, hp.z); await step(0.8);
  const gp = await host.evaluate(() => { const p = [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot); return { x: p.pos.x, z: p.pos.z }; });
  assert.ok(gp, 'the host sees the guest');
  const w2 = await placeWarden('peer');
  assert.ok(w2, 'an open spot near the guest');
  await host.evaluate(() => { EFC_EXEC.log = []; Object.assign(EFC.cfg, { aiSee: 1, aiQuietSee: 1, aiQuietHear: 1, aiDmg: 1 }); }); // engine eyes: the placed Warden notices the guest it walks up to (the raid tuning of 7 Dec is not under test here)
  await guest.evaluate(() => { window.efcBarkSeen = []; const me = PL.ent, w = [...NET.remotes.values()].find((e) => e.remoteBot || e.netBot); me.health = 90; me.protT = 0; applyDamage(me, 150, w || me, 'test', false, new V3(0, 0, -1)); });
  await guest.evaluate((n) => { window.efcSawPistol = false; window.efcGunLog = []; efcOn('tick', () => { const w = [...NET.remotes.values()].find((e) => e.name === n); const k = w ? w.weapon.key : 'none'; if (window.efcGunLog.at(-1)?.[0] !== k) window.efcGunLog.push([k, +MATCH.time.toFixed(2)]); if (k === 'm9') window.efcSawPistol = true; }); }, w2);
  for (let i = 0; i < 24; i++) { await step(0.5); if (!(await guest.evaluate(() => PL.ent.alive))) break; }
  const pistol = await guest.evaluate(() => window.efcSawPistol);
  assert.ok(pistol || w2.startsWith('Scav'), 'the guest sees the executioner draw the pistol ' + w2 + JSON.stringify(await guest.evaluate(() => window.efcGunLog)) + JSON.stringify(await host.evaluate(() => EFC_EXEC.log.map((r) => [r.k, r.bot, +r.t.toFixed(2)]))));
  const end = await guest.evaluate(() => ({ alive: PL.ent.alive, killer: PL.efcKiller, barks: window.efcBarkSeen.map((b) => b.kind), say: $('efcDownedSay') && $('efcDownedSay').textContent }));
  const hlog = await host.evaluate(() => EFC_EXEC.log.map((r) => ({ k: r.k, why: r.why, since: r.since, t: +r.t.toFixed(2), state: r.state })));
  assert.equal(end.alive, false, 'the downed guest is executed ' + JSON.stringify({ end, hlog }));
  assert.equal(end.killer, w2, 'by the Warden');
  assert.deepEqual(end.barks.filter((k) => /^execute_/.test(k)), ['execute_taunt', 'execute_final'], 'the guest hears both lines, once ' + JSON.stringify({ end, hlog }) + JSON.stringify(await host.evaluate(() => ({ dn: EFC_DN.log, alive: PL.ent.alive, downed: !!PL.ent.efcDowned, raid: efcCall('raid:state').state, role: NET.role, h: PL.ent.health }))));
  assert.ok(hlog.find((r) => r.k === 'shot').since >= 4);
  await step(0.6);
  assert.equal((await peer(host)).alive, false, 'the host sees the guest dead');
  assert.deepEqual(rig.errors, []);
  console.log('downed net ok', JSON.stringify({ hlog, say: end.say }));
} finally {
  await rig.close();
}
