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
  // owner, 6 Dec 2026: no opening check at raid start, even after walking; holding R starts the check, and aiming cancels it
  await walk(true);
  await stepBoth(pages, 3.6, 'PL.ent.health = 100;');
  await walk(false);
  await settle(200);
  await stepBoth(pages, 0.2, 'PL.ent.health = 100;');
  assert.equal(await host.evaluate(() => VM.action === 'raidCheck'), false, 'no opening check after walking');
  const reload = (down) => host.evaluate((down) => document.activeElement.dispatchEvent(
    new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyR', bubbles: true })), down);
  await reload(true);
  await stepBoth(pages, 1.2, 'PL.ent.health = 100;');
  await settle(200);
  await stepBoth(pages, 0.2, 'PL.ent.health = 100;');
  assert.equal(await host.evaluate(() => VM.action === 'raidCheck'), true, 'holding R starts the check');
  assert.equal(await sawCheck(), true, 'the guest sees it');
  await host.evaluate(() => { PL.adsWant = true; });
  await stepBoth(pages, 0.2);
  await settle(200);
  await stepBoth(pages, 0.4);
  assert.equal(await host.evaluate(() => VM.action === 'raidCheck'), false, 'aiming cancels it');
  await reload(false);
  await host.evaluate(() => { PL.adsWant = false; });
  await stepBoth(pages, 1.5);
  await settle(200);
  await stepBoth(pages, 0.2);
  assert.equal(await sawCheck(), false, 'the guest sees it end');
  assert.deepEqual(rig.errors, []);
  console.log('No opening check; the hold-R check reaches the guest and aiming cancels it');
} finally { await rig.close(); }
