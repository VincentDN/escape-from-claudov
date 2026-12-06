// C16-7 and C16-8 in the built game: the barks pack loads at raid start, a host Warden's bark plays its recorded line on the host,
// and the relayed bark plays the same take on the guest (host and guest in one squad, two pages).
import assert from 'node:assert/strict';
import { openPair, createLobby, joinLobby, launch, waitInMatch, stepBoth, settle } from './net2.mjs';

const rig = await openPair({ map: 'simoun', settings: { efcWeaponCheck: false } });
try {
  const { host, guest } = rig, pages = [host, guest];
  const code = await createLobby(host, { mode: 'raid', map: 'simoun' });
  await joinLobby(guest, code);
  await launch(host);
  await Promise.all(pages.map((page) => waitInMatch(page)));
  for (const p of pages) {
    const ok = await p.evaluate(async () => {
      initAudio(); if (typeof sfxGate === 'function') sfxGate(true);
      await sfxLoad('barks'); EFC_BARKV.log = []; EFC_BARKV.busy.clear();
      return sfxHas('bark_w_spot') && sfxHas('bark_x_execute_final') && SFX.bank.get('bark_s_frag').length === 16 && sfxHas('radio_call_echo');
    });
    assert.ok(ok, 'the barks pack loads with every bank');
  }
  await stepBoth(pages, 0.4, '');
  // a host Warden 6 m from the guest's soldier, as seen on the host; it calls a reload (no cooldown blocks a fresh speaker)
  const sent = await host.evaluate(() => {
    const G = [...NET.remotes.values()].find((e) => !e.remoteBot && !e.netBot);
    const bot = entities.find((e) => !e.isPlayer && !e.isRemote && e.alive && e.squad === 'w');
    PL.ent.pos.set(G.pos.x + 3, G.pos.y, G.pos.z);
    bot.pos.set(G.pos.x + 6, G.pos.y, G.pos.z); bot.vel.set(0, 0, 0); bot.efcElite = false;
    const b = efcBark(bot, 'frag', { actionWarning: true });
    return b && { id: b.id, at: b.at, kind: b.kind };
  });
  assert.ok(sent, 'the host emits the bark');
  await stepBoth(pages, 0.4, ''); await settle(400);
  const [h, g] = await Promise.all(pages.map((p) => p.evaluate(() => EFC_BARKV.log.slice())));
  const hr = h.find((r) => r.id === sent.id), gr = g.find((r) => r.id === sent.id);
  assert.ok(hr && hr.played, 'the host hears its Warden: ' + JSON.stringify(h));
  assert.ok(gr && gr.played, 'the guest hears the relayed bark: ' + JSON.stringify(g));
  assert.equal(hr.bank, 'bark_w_frag'); assert.equal(gr.bank, 'bark_w_frag');
  assert.equal(gr.take, hr.take, 'same take on both machines');
  assert.ok(hr.warn && gr.warn, 'a grenade call is a warning');
  assert.deepEqual(rig.errors, [], 'no page errors');
  console.log('bark voice net: ok', hr.bank, 'take', hr.take + 1);
} finally {
  await rig.close();
}
