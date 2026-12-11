/* A1: repeatable camera route, using the engine's per-frame performance recorder. */
const EFC_BENCH_ROUTE = [
  [-51, 26], [-56, 1], [-42, -19], [-21, -12], [-14, 16],
  [0, 51], [29, 45], [41, 27], [69, 41],
];
const EFC_BENCH_SECONDS = 90;
const EFC_BENCH_CAPTURE = { start: null, heap: null, calls: 0, triangles: 0, gpu: {}, gpuFrames: {}, alert: -1, hud: null, label: null, wardens: [],
  worst: 0, over50: 0, over100: 0, freezes: [] };
/* Stutters and freezes (owner, 11 Dec): every frame of a pass is checked, long ones included (the engine recorder 09zo drops gaps over 1 s) */
const EFC_BENCH_FREEZE_MS = 250;
const EFC_BENCH_NAMES = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low', ultra: 'Ultra' };
const efcBenchmarkHeap = () => performance.memory?.usedJSHeapSize ?? null;

function efcBenchmarkPoint(fraction) {
  const progress = clamp(fraction, 0, 1) * (EFC_BENCH_ROUTE.length - 1);
  const i = Math.min(EFC_BENCH_ROUTE.length - 2, Math.floor(progress));
  const t = progress - i, k = t * t * (3 - 2 * t);
  const a = EFC_BENCH_ROUTE[i], b = EFC_BENCH_ROUTE[i + 1];
  return [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])];
}

function efcBenchmarkPlayer() {
  const B = EFC_BENCH_CAPTURE;
  if (B.start === null) return;
  const [x, z] = efcBenchmarkPoint((performance.now() - B.start) / (EFC_BENCH_SECONDS * 1000));
  const player = PL.ent;
  player.pos.set(x, gy0(x, z), z);
  player.vel.set(0, 0, 0);
  player.health = 100;
  if (MATCH.time - B.alert >= 1) {
    B.alert = MATCH.time;
    for (const w of B.wardens) {
      if (!w.alive) continue;
      w.lastKnown.copy(player.pos);
      w.lastSeenT = MATCH.time;
      w.chaseE = player; w.contactT = MATCH.time; w.contactD = Math.min(40, w.pos.distanceTo(player.pos));
      w.aw.set(player, 1);
      efcWardenAlert(w, player, MATCH.time);
    }
  }
}

function efcBenchmarkCamera(now) {
  if (EFC_BENCH_CAPTURE.start === null) return;
  const fraction = (now - EFC_BENCH_CAPTURE.start) / (EFC_BENCH_SECONDS * 1000);
  const [x, z] = efcBenchmarkPoint(fraction);
  const [tx, tz] = efcBenchmarkPoint(Math.min(0.997, fraction) + 0.03);
  camera.position.set(x, 10, z);
  camera.lookAt(tx === x && tz === z ? x + 3 : tx, 2.5, tz);
  VM.root.visible = false;
}

function efcBenchmarkGpu(stage, ms) {
  const B = EFC_BENCH_CAPTURE;
  if (B.start === null) return;
  B.gpu[stage] = (B.gpu[stage] || 0) + ms;
  B.gpuFrames[stage] = (B.gpuFrames[stage] || 0) + 1;
}

function efcBenchmarkReport() {
  const B = EFC_BENCH_CAPTURE;
  const values = PFR.all.slice(0, Math.min(PFR.n, PFR_MAX)).sort();
  const pct = p => values.length ? values[Math.ceil(values.length * p) - 1] : null;
  const p99 = pct(0.99), n = PFR.n;
  return {
    quality: Settings.quality, tier: RQ.tier, map: 'claudov', seconds: EFC_BENCH_SECONDS, frames: n,
    frameMedianMs: pct(0.5), frameP99Ms: p99, low1Fps: p99 ? 1000 / p99 : null,
    cpuMs: n ? PFR.cpuSum / n : null,
    cpuStageMs: Object.fromEntries(PFR_STEPS.map((name, i) => [name, n ? PFR.stepSum[i] / n : null])),
    gpuStageMs: Object.fromEntries(PFR_STEPS.map(name => [name, B.gpuFrames[name] ? B.gpu[name] / B.gpuFrames[name] : null])),
    drawCalls: n ? B.calls / n : null, triangles: n ? B.triangles / n : null,
    heapStartBytes: B.heap, heapEndBytes: efcBenchmarkHeap(),
    worstFrameMs: B.worst, hitchesOver50Ms: B.over50, hitchesOver100Ms: B.over100, freezes: B.freezes.slice(0, 50),
    slowFrames: (PFR.slow || []).slice().sort((a, b) => b[1] - a[1]).slice(0, 20)
      .map(r => ({ atS: r[0], ms: r[1], cpuMs: r[2], steps: Object.fromEntries(PFR_STEPS.map((name, i) => [name, r[3 + i]])), drawCalls: r[10], event: r[13] || '' })),
  };
}

function efcBenchmarkFrame(now, interval) {
  const B = EFC_BENCH_CAPTURE;
  if (B.start === null || MATCH.state !== 'playing') return;
  if (interval > 0 && interval <= 1000) {
    B.calls += renderer.info.render.calls;
    B.triangles += renderer.info.render.triangles;
  }
  if (interval > 0 && now - B.start > 1000) { // the first second is the match warming up
    if (interval > B.worst) B.worst = interval;
    if (interval > 50) B.over50++;
    if (interval > 100) B.over100++;
    if (interval >= EFC_BENCH_FREEZE_MS) {
      const p = PL.ent.pos, f = { atS: +((now - B.start) / 1000).toFixed(1), ms: Math.round(interval), x: Math.round(p.x), z: Math.round(p.z) };
      B.freezes.push(f);
      console.warn(`[bench] freeze ${f.ms} ms at ${f.atS} s (x ${f.x}, z ${f.z})`);
    }
  }
  const elapsed = Math.floor((now - B.start) / 1000);
  B.hud.value = elapsed;
  B.label.textContent = efcBenchmarkPassName(EFC_BENCH_BOOT) + ' · ' + Math.min(elapsed, EFC_BENCH_SECONDS) + ' / ' + EFC_BENCH_SECONDS + ' s';
  if (elapsed < EFC_BENCH_SECONDS) return;
  const row = efcBenchmarkReport(), run = EFC_BENCH_BOOT;
  run.rows.push(row);
  B.start = null;
  console.info(`[bench] pass ${run.rows.length}/${run.levels.length} (${row.quality}): median ${efcBenchmarkFixed(row.frameMedianMs)} ms, 1% low ${efcBenchmarkFixed(row.low1Fps)} fps, `
    + `worst ${Math.round(row.worstFrameMs)} ms, ${row.hitchesOver100Ms} hitches over 100 ms, ${row.freezes.length} freezes, ${efcBenchmarkFixed(row.drawCalls)} draw calls`, row);
  sessionStorage.setItem('efc_bench_route', JSON.stringify(run));
  if (run.rows.length < run.levels.length) { efcBenchmarkReload(); return; }
  run.finishedAt = new Date().toISOString();
  efcBenchmarkKeep(run);
  B.hud.parentElement.remove(); toMenu('main'); efcBenchmarkSummary(run);
}

/* Owner, 8 Dec 2026 ( "closes on a tab reload, I don't see the test info logged anywhere"). The bench reloads the page between
   quality passes while a match is playing, so the engine's leave-page guard (09-game.js beforeunload) stopped it with the browser's
   "Leave site?" prompt: dismissed, the run stalled; accepted, it went on but looked like a crash. Bench reloads now pass the guard
   (PAGE_LEAVE), each pass is logged to the console, and every finished run is kept in localStorage (last 10, newest first) so the
   report survives a closed tab and shows again on the next #bench visit. */
const EFC_BENCH_KEEP = 'efc-bench-history';
const efcBenchmarkFixed = n => typeof n === 'number' ? n.toFixed(1) : '—';
function efcBenchmarkReload() { PAGE_LEAVE.ok = true; location.reload(); }
/* "High, pass 2 of 5": shown on the loading panel and beside the progress bar, so a reload between qualities does not read as the bench starting over */
function efcBenchmarkPassName(run) {
  const q = run.levels[run.rows.length];
  return (EFC_BENCH_NAMES[q] || q) + ' quality, pass ' + (run.rows.length + 1) + ' of ' + run.levels.length;
}
function efcBenchmarkStart(levels) {
  sessionStorage.setItem('efc_bench_route', JSON.stringify({ map: 'claudov', levels, rows: [], gpu: GPU.name || null,
    viewport: [innerWidth, innerHeight], userAgent: navigator.userAgent, build: document.querySelector('meta[name="cod-build"]')?.content,
    startedAt: new Date().toISOString() }));
  efcBenchmarkReload();
}
function efcBenchmarkHistory() {
  try { const h = JSON.parse(localStorage.getItem(EFC_BENCH_KEEP) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return []; }
}
function efcBenchmarkKeep(run) {
  try { localStorage.setItem(EFC_BENCH_KEEP, JSON.stringify([run, ...efcBenchmarkHistory()].slice(0, 10))); } catch (e) { /* storage full or off */ }
  console.info('[bench] run finished, kept in localStorage "' + EFC_BENCH_KEEP + '"');
  console.table(run.rows.map(r => ({ quality: r.quality, medianMs: r.frameMedianMs, low1Fps: r.low1Fps, cpuMs: r.cpuMs,
    gpuShadowMs: r.gpuStageMs.shadow, gpuRenderMs: r.gpuStageMs.render, worstMs: r.worstFrameMs, over100: r.hitchesOver100Ms, freezes: r.freezes?.length,
    drawCalls: r.drawCalls, triangles: r.triangles })));
}

function efcBenchmarkPanel(title) {
  const dialog = document.createElement('dialog');
  Object.assign(dialog.style, { maxWidth: 'min(94vw, 980px)', color: '#e5e9e8', background: '#172020', padding: '24px', zIndex: '1000' });
  const heading = document.createElement('h2'); heading.textContent = title;
  dialog.append(heading);
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

function efcBenchmarkButton(label, action) {
  const button = document.createElement('button'); button.textContent = label;
  button.className = 'btn'; button.addEventListener('click', action);
  return button;
}

function efcBenchmarkExit() {
  sessionStorage.removeItem('efc_bench_route');
  history.replaceState(null, '', location.pathname + location.search);
  efcBenchmarkReload();
}

function efcBenchmarkSummary(run) {
  const panel = efcBenchmarkPanel('Claudov performance capture');
  panel.addEventListener('cancel', efcBenchmarkExit);
  panel.append(...efcBenchmarkResults(run), efcBenchmarkButton('Return to Claudov', efcBenchmarkExit));
}

function efcBenchmarkResults(run) {
  const when = document.createElement('p');
  when.textContent = [run.finishedAt ? 'Finished ' + new Date(run.finishedAt).toLocaleString() : '', run.gpu || '', run.viewport ? run.viewport.join(' x ') : '']
    .filter(Boolean).join(' · ');
  const table = document.createElement('table');
  for (const values of [
    ['Quality', 'Median ms', '1% low FPS', 'Worst frame ms', 'Hitches > 100 ms', 'Freezes', 'CPU ms', 'GPU shadow / render ms', 'Draw calls', 'Triangles', 'Heap MB start / end'],
    ...run.rows.map(r => [r.quality, r.frameMedianMs, r.low1Fps, r.worstFrameMs ?? null, r.hitchesOver100Ms ?? null, r.freezes ? String(r.freezes.length) : null, r.cpuMs, [r.gpuStageMs.shadow, r.gpuStageMs.render].map(n => n === null ? '—' : n.toFixed(2)).join(' / '), r.drawCalls, r.triangles,
      [r.heapStartBytes, r.heapEndBytes].map(n => n === null ? '—' : (n / 1048576).toFixed(1)).join(' / ')]),
  ]) {
    const row = table.insertRow();
    for (const value of values) {
      const cell = row.insertCell(); cell.style.padding = '2px 10px 2px 0';
      cell.textContent = typeof value === 'number' ? (Number.isInteger(value) ? String(value) : value.toFixed(1)) : value ?? '—';
    }
  }
  return [when, table, efcBenchmarkButton('Download JSON report', () => {
    const blob = new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'claudov-performance' + (run.finishedAt ? '-' + run.finishedAt.slice(0, 16).replace(/[:T]/g, '') : '') + '.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  })];
}

async function efcBenchmarkInit() {
  const run = EFC_BENCH_BOOT;
  if (!run) {
    let last = null;
    try { last = JSON.parse(sessionStorage.getItem('efc_bench_route') || 'null'); } catch (e) { /* unavailable */ }
    if (last?.rows?.length && last.rows.length === last.levels?.length) { efcBenchmarkSummary(last); return; }
    const panel = efcBenchmarkPanel('Claudov performance capture');
    const info = document.createElement('p');
    info.textContent = 'The camera flies the same route through Claudov for 90 seconds per graphics quality and logs frame times, hitches and freezes. '
      + 'All qualities take about 9 minutes: the page reloads between them and the same flight starts again at the next quality. '
      + 'Keep this tab visible; the results screen appears at the end, each pass is also logged in the console, and the last 10 runs are kept for your next visit.';
    panel.append(info);
    const previous = efcBenchmarkHistory()[0];
    if (previous?.rows?.length) {
      const h = document.createElement('h3'); h.textContent = 'Last run';
      panel.append(h, ...efcBenchmarkResults(previous));
    }
    const names = Object.keys(EFC_BENCH_NAMES), current = names.includes(Settings.quality) ? Settings.quality : 'auto';
    panel.append(efcBenchmarkButton('Run ' + EFC_BENCH_NAMES[current] + ' quality only (90 s)', () => efcBenchmarkStart([current])),
      efcBenchmarkButton('Run all qualities', () => efcBenchmarkStart([current, ...names].filter((q, i, all) => all.indexOf(q) === i))),
      efcBenchmarkButton('Return to Claudov', efcBenchmarkExit));
    return;
  }
  const panel = efcBenchmarkPanel('Loading Claudov: ' + efcBenchmarkPassName(run));
  if (run.rows.length) {
    const h = document.createElement('h3'); h.textContent = 'Done so far';
    panel.append(h, ...efcBenchmarkResults(run).slice(1, 2));
  }
  panel.append(efcBenchmarkButton('Cancel', efcBenchmarkExit));
  panel.addEventListener('cancel', efcBenchmarkExit);
  try {
    await mapEnsure('claudov');
    panel.remove();
    window.MATCH_COUNTDOWN = 0;
    LOCK.fallback = true;
    startMatch();
    PAGE_LEAVE.ok = true; // no "Leave site?" prompt during a capture: the bench reloads itself, and F5 resumes the same pass
    EFC_BENCH_CAPTURE.wardens = entities.filter(e => e.alive && e.squad === 'w');
    EFC_BENCH_CAPTURE.hud = document.createElement('progress');
    EFC_BENCH_CAPTURE.hud.max = EFC_BENCH_SECONDS;
    EFC_BENCH_CAPTURE.hud.setAttribute('aria-label', 'Benchmark progress');
    EFC_BENCH_CAPTURE.hud.style.cssText = 'position:fixed;top:8px;left:calc(50% - 80px);z-index:1000';
    const controls = document.createElement('div');
    controls.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:1000;display:flex;align-items:center';
    EFC_BENCH_CAPTURE.hud.removeAttribute('style');
    EFC_BENCH_CAPTURE.label = document.createElement('span');
    EFC_BENCH_CAPTURE.label.style.cssText = 'color:#e5e9e8;font:600 13px Inter,sans-serif;margin:0 8px;text-shadow:0 1px 2px #000';
    EFC_BENCH_CAPTURE.label.textContent = efcBenchmarkPassName(run);
    controls.append(EFC_BENCH_CAPTURE.label, EFC_BENCH_CAPTURE.hud, efcBenchmarkButton('Cancel', efcBenchmarkExit));
    document.body.append(controls);
    EFC_BENCH_CAPTURE.heap = efcBenchmarkHeap();
    EFC_BENCH_CAPTURE.start = performance.now();
  } catch (e) {
    panel.querySelector('h2').textContent = 'Could not load the Claudov benchmark';
    console.error(e);
  }
}

addEventListener('hashchange', () => { if (location.hash === '#bench' && !EFC_BENCH_BOOT) efcBenchmarkReload(); }); // a typed #bench URL
efcOn('damage', (dmg, victim) => EFC_BENCH_CAPTURE.start !== null && victim === PL.ent ? 0 : undefined);
