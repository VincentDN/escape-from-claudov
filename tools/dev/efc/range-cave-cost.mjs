// BD-23: what the cave adds to a frame on the range (draw calls, triangles, CPU of renderFrame), spawn view and balcony view.
// node tools/dev/efc/range-cave-cost.mjs   (EFC_TEST_URL=... a served build). Compare with a beta build for before/after.
import { openGame } from './harness.mjs';
const { browser, page } = await openGame({ hash: '#range', noMap: true, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid', quality: process.argv[2] || 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing' && (typeof EFC_RANGE_CAVE === 'undefined' || EFC_RANGE_CAVE.group), null, { timeout: 400000, polling: 500 });
  const r = await page.evaluate(() => {
    const out = {}, me = PL.ent;
    for (const [k, S] of Object.entries({ spawn: [0.4, 0, 1, Math.PI, 0.06], balcony: [-11, 0.7, 17.4, Math.PI / 2 - 0.12, -0.22] })) {
      for (let i = 0; i < 10; i++) { me.pos.set(S[0], S[1], S[2]); PL.yaw = S[3]; PL.pitch = S[4]; matchTick(1 / 30, false); }
      renderFrame(0); renderFrame(0);
      let calls = 0, tris = 0, cpu = 0; const n = 6;
      for (let i = 0; i < n; i++) { renderer.info.reset(); const t = performance.now(); renderFrame(0); cpu += performance.now() - t; calls += renderer.info.render.calls; tris += renderer.info.render.triangles; }
      out[k] = { calls: Math.round(calls / n), tris: Math.round(tris / n), ms: +(cpu / n).toFixed(1) };
    }
    return out;
  });
  console.log(JSON.stringify(r));
} finally { await browser.close(); }
