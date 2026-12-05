import assert from 'node:assert/strict';
import { openPair, createLobby, joinLobby, launch, waitInMatch, stepBoth, settle } from './net2.mjs';

const rig = await openPair({ map: 'simoun' });
try {
  const { host, guest } = rig, pages = [host, guest];
  const code = await createLobby(host, { mode: 'raid', map: 'simoun' });
  await joinLobby(guest, code);
  await launch(host);
  await Promise.all(pages.map(page => waitInMatch(page)));
  await stepBoth(pages, 0.4);
  await settle(200);
  await stepBoth(pages, 0.2);
  const sawCheck = () => guest.evaluate(() => {
    const peer = [...NET.remotes.values()].find(entity => !entity.remoteBot && !entity.netBot);
    return !!peer && !!efcWeaponCheckPose(peer);
  });
  assert.equal(await sawCheck(), false, 'no opening check before the player walks');
  const walk = (down) => host.evaluate((down) => document.activeElement.dispatchEvent(
    new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyW', bubbles: true })), down);
  await walk(true);
  await stepBoth(pages, 3.6, 'PL.ent.health = 100;');
  await settle(200);
  await stepBoth(pages, 0.2, 'PL.ent.health = 100;');
  assert.equal(await host.evaluate(() => VM.action === 'raidCheck'), true, 'the opening check starts after about 3 s of walking');
  assert.equal(await sawCheck(), true, 'the guest sees it');
  await host.evaluate(() => { PL.adsWant = true; });
  await stepBoth(pages, 0.2);
  await settle(200);
  await stepBoth(pages, 0.2);
  assert.equal(await host.evaluate(() => VM.action === 'raidCheck' && !PL.ent.adsActive), true, 'aiming does not cancel it');
  assert.equal(await sawCheck(), true);
  await walk(false);
  assert.deepEqual(rig.errors, []);
  console.log('The opening check starts after walking, the guest sees it, and aiming does not cancel it');
} finally { await rig.close(); }
