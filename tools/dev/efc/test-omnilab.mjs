import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, hash: '#omnilab', w: 1280, h: 780 });
try {
  await page.waitForFunction(() => EFC_OMNI_LAB.draws > 0, null, { timeout: 180000, polling: 100 });
  assert.equal(await page.locator('#efcOmniViews span').count(), 2);
  assert.equal(await page.locator('.efc-omnilab-channels input[type=number]').count(), 31);
  assert.deepEqual(await page.evaluate(() => ({ map: MAPL.id, raid: MATCH.state, actors: entities.filter(actor => actor.model?.root.visible).length })), {
    map: 'claudov', raid: 'menu', actors: 0,
  });
  const knees = await page.evaluate(() => {
    const { actor, cameras } = EFC_OMNI_LAB;
    return [J_KNL, J_KNR].map(i => actor.model.J[i].clone().project(cameras[1]).toArray());
  });
  assert.ok(knees.every(knee => knee.every(axis => Math.abs(axis) < 1)), JSON.stringify(knees));
  const renderedPose = () => page.evaluate(() => ({
    frame: renderer.info.render.frame,
    bones: Array.from(EFC_OMNI_LAB.actor.model.lod.lo.skeleton.boneMatrices),
  }));
  const initialPose = await renderedPose();
  const stash = await page.evaluate(() => localStorage.getItem('efc_stash_v1'));
  await page.locator('#efcOmniId').fill('test_two_keys');
  await page.locator('#efcOmniId').press('Tab');
  const scrub = (t) => page.locator('#efcOmniTimeline').evaluate((el, t) => {
    el.value = t;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, t);
  await scrub(0.65);
  await page.locator('#efcOmniInsert').click();
  await page.locator('#efcOmniChannel0').fill('0.18');
  await page.locator('#efcOmniChannel0').press('Tab');
  await page.locator('#efcOmniMirror').click();
  assert.equal(await page.locator('#efcOmniChannel0').inputValue(), '-0.18');
  await page.locator('#efcOmniMirror').click();
  assert.equal(await page.locator('#efcOmniChannel0').inputValue(), '0.18');
  await scrub(0.325);
  await page.waitForFunction(() => Math.abs(EFC_OMNI_LAB.actor.efcOmniAuthoredPose.pel.x - 0.09) < 0.001);
  const movedPose = await renderedPose();
  assert.ok(movedPose.frame > initialPose.frame);
  assert.notDeepEqual(movedPose.bones, initialPose.bones);
  await page.locator('#efcOmniExport').click();
  const json = page.locator('#efcOmniJSON'), contents = await json.inputValue(), authored = JSON.parse(contents);
  assert.equal(authored.id, 'test_two_keys');
  assert.deepEqual(authored.keys.map(key => key.t), [0, 0.65]);
  assert.equal(authored.keys[1].ch[0], 0.18);
  await json.fill('{"keys":[]}');
  await page.locator('#efcOmniImport').click();
  assert.equal(await page.locator('#efcOmniStatus').textContent(), 'Invalid clip header');
  await json.fill(contents);
  await page.locator('#efcOmniImport').click();
  await page.locator('#efcOmniExport').click();
  assert.equal(await json.inputValue(), contents);
  await page.locator('#efcOmniLoop').check();
  await scrub(0.995);
  await page.locator('#efcOmniPlay').click();
  await page.waitForFunction(() => EFC_OMNI_LAB.playing && EFC_OMNI_LAB.time < 0.8);
  await page.locator('#efcOmniPlay').evaluate(button => button.click());
  assert.equal(await page.locator('#efcOmniPlay').textContent(), 'Play');
  if (process.env.EFC_OMNI_LAB_SCREENSHOT) await page.screenshot({ path: process.env.EFC_OMNI_LAB_SCREENSHOT });
  assert.equal(await page.evaluate(() => localStorage.getItem('efc_stash_v1')), stash);
  assert.deepEqual(errors, []);
  console.log('Omnilab passed: Claudov preview, 31 channels, two-key interpolation, mirror, looping playback and identical JSON round trip');
} finally { await browser.close(); }
