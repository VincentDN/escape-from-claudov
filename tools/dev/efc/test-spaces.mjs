// C21-8 spaces: the classifier rules, the probe on the live map, and the reverb takeover with our synthetic IRs.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const rules = await page.evaluate(() => {
    const w = (a, b, c, d) => [a, b, c, d, a, b, c, d];
    return {
      open: efcSpaceClassify(null, Array(8).fill(60)),
      urban: efcSpaceClassify(null, [8, 60, 20, 60, 12, 60, 30, 60]),
      corridor: efcSpaceClassify(2.6, w(0.9, 6, 0.9, 6)),
      room: efcSpaceClassify(2.6, w(1.5, 1.8, 1.5, 1.8)),
      hall: efcSpaceClassify(8, w(10, 14, 10, 14)),
      low: efcSpaceClassify(2.4, w(3, 5, 3, 5)),
    };
  });
  assert.deepEqual(rules, { open: 'open', urban: 'urban', corridor: 'corridor', room: 'room_s', hall: 'hall', low: 'concrete' });
  // the probe on a grid over the map: every point gets one of the six spaces, and the map has more than one
  const grid = await page.evaluate(() => {
    const seen = {}, p = camera.position;
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const id = efcSpaceAt(p.x + i * 12, 1.6, p.z + j * 12).id; seen[id] = (seen[id] || 0) + 1;
    }
    const t0 = performance.now(); for (let k = 0; k < 100; k++) efcSpaceAt(p.x, p.y, p.z);
    return { seen, ms: (performance.now() - t0) / 100 };
  });
  assert.ok(Object.keys(grid.seen).every((id) => ['room_s', 'corridor', 'hall', 'concrete', 'urban', 'open'].includes(id)));
  assert.ok(Object.keys(grid.seen).length >= 2, 'the map has more than one kind of space');
  assert.ok(grid.ms < 2, 'one probe costs under 2 ms');
  // with audio: the engine reverbs are taken over and crossfaded to our IRs
  const verb = await page.evaluate(async () => {
    initAudio(); await sfxLoad('armes'); sfxVerbSetup(); efcEmit('raid:begin'); await sfxLoad('realism_space');
    const ok = ['ir_room_s', 'ir_corridor', 'ir_hall', 'ir_concrete', 'ir_urban', 'ir_open'].every(sfxHas);
    efcSpaceApply('hall'); const a = { in: EFC_SPACE.slots.in && EFC_SPACE.slots.in.id, out: EFC_SPACE.slots.out.id };
    efcSpaceApply('open'); const b = { in: EFC_SPACE.slots.in && EFC_SPACE.slots.in.id, out: EFC_SPACE.slots.out.id };
    return { ok, a, b, len: EFC_SPACE.slots.out.conv.buffer.duration };
  });
  assert.ok(verb.ok, 'realism_space has the six IRs');
  assert.deepEqual(verb.a, { in: 'hall', out: 'urban' });
  assert.deepEqual(verb.b, { in: 'hall', out: 'open' });
  assert.ok(verb.len > 2.5, 'open ground keeps its long tail');
  assert.deepEqual(errors, []);
  console.log('spaces ok', JSON.stringify(grid));
} finally { await browser.close(); }
