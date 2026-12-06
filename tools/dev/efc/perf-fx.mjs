// C7 part 1: per-frame cost of the 5 and 6 Dec screen effects, measured without a real GPU (docs/perf.md).
// CPU: every 'tick' listener of the raid is timed over a scripted firefight on Claudov (auto fire at 10 shots a second, the camera
// turning at 6 rad/s so the lens blur and the bodycam compass work every frame). GPU stand-ins: the lens pass is drawn alone at
// 1920x1080 under SwiftShader (relative cost against the engine's own final pass), and the bytes sent to the GPU each frame by the
// shot FX buffers are counted. Compositor: Paint events per second of the slow-mo overlay and the title screen, from a trace.
// The title grade (CSS filter on the opening scene's frame) needs the page over HTTP: see docs/perf.md for that one-off check.
// Usage: node tools/dev/efc/perf-fx.mjs [label]   (prints JSON; run before and after a change)
import { openGame, startSolo, simRun, launchEfcBrowser } from './harness.mjs';

const label = process.argv[2] || 'run';
const out = { label };

{ // ---------- CPU per tick listener, and GPU upload bytes ----------
  const { browser, page } = await openGame({ settings: { map: 'claudov' }, w: 960, h: 540 });
  try {
    await startSolo(page);
    await simRun(page, 1);
    out.cpu = await page.evaluate(() => {
      const names = { efcLensSync: 'lens (62)', efcStreakUpdate: 'shot fx (67)', EFC_HDR: 'hdr (65)', EFC_SPACE: 'spaces (57)', efcBhudDecode: 'bodycam hud (64)', efcSlowmo: 'slow-mo (78)' };
      const L = EFC.hooks.tick, cost = new Map();
      const tag = (fn) => { const s = fn.name + ' ' + fn.toString(); for (const k in names) if (s.includes(k)) return names[k]; return 'other'; };
      EFC.hooks.tick = L.map((fn) => { const k = tag(fn); cost.set(k, 0); return (...a) => { const t = performance.now(); const r = fn(...a); cost.set(k, cost.get(k) + performance.now() - t); return r; }; });
      // GPU upload bytes: count the arrays flagged for upload each frame by the shot FX buffers
      const up = { bytes: 0 };
      const watch = () => {
        const a = [];
        if (EFC_SHOTFX.mesh) a.push(EFC_SHOTFX.mesh.geometry.attributes.position, EFC_SHOTFX.mesh.geometry.attributes.color);
        if (EFC_SHOTFX.smokeP) for (const k of ['aP', 'aC', 'aS', 'aR']) a.push(EFC_SHOTFX.smokeP[k]);
        for (const at of a) { if (at.version !== at.__v) { const r = at.updateRange; up.bytes += (r && r.count > -1 ? r.count : at.array.length) * at.array.BYTES_PER_ELEMENT; at.__v = at.version; } }
      };
      const W = typeof DEFS !== 'undefined' && DEFS.ak ? DEFS.ak : { loud: false, silent: false };
      const dt = 1 / 60, frames = 1200; let fire = 0;
      $('hud').classList.add('efc-raid');
      // warm-up, then measure: 20 s of game time, firing in 2 s bursts with 1 s pauses
      const run = (n, measure) => {
        for (let i = 0; i < n; i++) {
          PL.yaw += 6 * dt; // fast turn: lens blur and compass every frame
          fire += dt;
          const t = (i * dt) % 3;
          if (t < 2 && fire >= 0.1) { fire = 0; const f = new THREE.Vector3(Math.sin(PL.yaw), 0, Math.cos(PL.yaw)); efcShotFx(W, f, camera.position.clone().addScaledVector(f, 0.5), 0); }
          efcEmit('tick', dt);
          if (measure) watch();
        }
      };
      run(120, false); for (const k of cost.keys()) cost.set(k, 0); up.bytes = 0;
      run(frames, true);
      EFC.hooks.tick = L;
      const per = {}; let sum = 0;
      for (const [k, v] of cost) { if (k === 'other') continue; per[k] = +(v / frames * 1000).toFixed(1); sum += v; }
      return { usPerFrame: per, effectsUsPerFrame: +(sum / frames * 1000).toFixed(1), gpuUploadKBPerFrame: +(up.bytes / frames / 1024).toFixed(1),
        streaksAlive: EFC_SHOTFX.n, lensOn: !!(EFC_LENS.pass && EFC_LENS.pass.enabled) };
    });
    // ---------- lens pass alone at 1080p (SwiftShader: a CPU rasteriser, so only ratios mean anything) ----------
    out.gpu = await page.evaluate(() => {
      const r = renderer, gl = r.getContext(), w = 1920, h = 1080;
      const src = new THREE.WebGLRenderTarget(w, h), dst = new THREE.WebGLRenderTarget(w, h);
      const P = EFC_LENS.pass || new EFCLensPass(); P.renderToScreen = false;
      const save = r.getRenderTarget(); const size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
      r.setPixelRatio(1); r.setSize(w, h, false);
      const px = new Uint8Array(4), sync = () => { r.setRenderTarget(dst); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; // a read waits for the draws
      const time = (fn, n) => { fn(); sync(); const t = performance.now(); for (let i = 0; i < n; i++) fn(); sync(); return (performance.now() - t) / n; };
      const copy = new THREE.FullScreenQuad(new THREE.MeshBasicMaterial({ map: src.texture }));
      const base = time(() => { r.setRenderTarget(dst); copy.render(r); }, 20);
      const u = P.mat.uniforms; u.uBlur.value.set(0, 0);
      const lens = time(() => P.render(r, dst, src), 20);
      u.uBlur.value.set(0.002, 0);
      const lensBlur = time(() => P.render(r, dst, src), 20);
      u.uBlur.value.set(0, 0);
      const g0 = u.uGrain.value; u.uGrain.value = 0;
      const noGrain = time(() => P.render(r, dst, src), 20); u.uGrain.value = g0;
      r.setPixelRatio(pr); r.setSize(size.x, size.y, false); r.setRenderTarget(save);
      src.dispose(); dst.dispose();
      return { copyMs: +base.toFixed(2), lensMs: +lens.toFixed(2), lensTurnBlurMs: +lensBlur.toFixed(2), lensVsCopy: +(lens / base).toFixed(2), lensBlurVsCopy: +(lensBlur / base).toFixed(2), lensNoGrainMs: +noGrain.toFixed(2) };
    });
  } finally { await browser.close(); }
}

{ // ---------- compositor: Paint events per second (slow-mo overlay on, title screen) ----------
  const paints = async (page, browser, secs) => {
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
    await page.waitForTimeout(secs * 1000);
    const buf = await browser.stopTracing();
    const ev = JSON.parse(buf.toString()).traceEvents || [];
    const n = (name) => ev.filter((e) => e.name === name && e.ph !== 'E').length;
    return { paintsPerSec: +(n('Paint') / secs).toFixed(1), rasterTasksPerSec: +(n('RasterTask') / secs).toFixed(1) };
  };
  const { browser, page } = await openGame({ w: 960, h: 540, noMap: true });
  try {
    await page.evaluate(() => { EFC_SLOWMO.el || efcSlowmoEl(); const el = $('efcSlowmo'); el.hidden = false; el.style.opacity = '1'; });
    out.slowmo = await paints(page, browser, 3);
  } finally { await browser.close(); }
  const b2 = await launchEfcBrowser();
  const { page: p2 } = await openGame({ browser: b2, w: 960, h: 540, noMap: true, init: 'window.EFC_TEST_TITLE = true;' });
  try { await p2.waitForTimeout(6000); out.title = await paints(p2, b2, 3); } // after the title's rise-in animations finally { await b2.close(); }
}

console.log(JSON.stringify(out, null, 1));
