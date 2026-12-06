// Developer slow-mo online: the guest asks, the host decides and both worlds run at 40 % speed; the host turns it off for both.
import assert from 'node:assert/strict';
import { openPair, createLobby, joinLobby, launch, waitInMatch, stepBoth, settle } from './net2.mjs';

const rig = await openPair({ map: 'simoun' });
try {
  const { host, guest } = rig, pages = [host, guest];
  const code = await createLobby(host, { mode: 'raid', map: 'simoun' });
  await joinLobby(guest, code);
  await launch(host);
  await Promise.all(pages.map((page) => waitInMatch(page)));
  for (const page of pages) await page.evaluate(() => { const i = $('efcDevSlowmo'); i.checked = true; i.dispatchEvent(new Event('change')); });
  const caps = (page) => page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'CapsLock', bubbles: true })));
  const scale = () => Promise.all(pages.map((p) => p.evaluate(() => [EFC_SLOWMO.on, EFC_SLOWMO.scale])));
  const keep = 'PL.ent.health = 100;';

  await stepBoth(pages, 0.4, keep);
  assert.equal(await host.evaluate(() => NET_PROTO), 18);
  await caps(guest);
  await settle(300);
  await stepBoth(pages, 0.6, keep);
  assert.deepEqual(await scale(), [[true, 0.4], [true, 0.4]], 'a guest request slows both worlds');
  await caps(host);
  await settle(300);
  await stepBoth(pages, 0.6, keep);
  assert.deepEqual(await scale(), [[false, 1], [false, 1]], 'the host brings both worlds back');
  assert.deepEqual(rig.errors, []);
  console.log('slow-mo online: guest request slows host and guest to 40 %, host restores both');
} finally {
  await rig.close();
}
