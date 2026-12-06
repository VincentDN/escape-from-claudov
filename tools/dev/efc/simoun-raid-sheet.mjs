// Top-down sheet of Simoun's raid layout (src/efc/82-efc-simoun-raid.js): a real render from straight above (+z at the top, so +x, the
// great rock, is on the left) with the posts, inserts, extracts, loot and added cover drawn over it.
// EFC_TEST_URL=http://127.0.0.1:8231/ S=900 OUT=/tmp/simoun-sheet.png node tools/dev/efc/simoun-raid-sheet.mjs
import { launchEfcBrowser } from './harness.mjs';
const URL = process.env.EFC_TEST_URL, S = +(process.env.S || 1000), OUT = process.env.OUT || '/tmp/simoun-sheet.png';
const browser = await launchEfcBrowser();
const page = await browser.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: +(process.env.DSF || 2), bypassCSP: true });
const settings = { quality: process.env.Q || 'medium', sv: 2, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1 };
await page.addInitScript(`localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify(settings))}); window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;`);
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(URL);
await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.evaluate(() => mapEnsure('simoun'));
await page.evaluate(() => { if (typeof efcSimounSunApply === 'function') efcSimounSunApply(true); document.querySelectorAll('body > *:not(canvas)').forEach((e) => { e.style.display = 'none'; }); for (const e of entities) if (e.model) e.model.root.visible = false; VM.root.visible = false; MATCH.state = 'capture'; });
const pts = await page.evaluate(async () => {
  const H = 420, half = 76;
  camera.position.set(0, H, 0); camera.up.set(0, 0, 1); camera.lookAt(0, 0, 0);
  camera.fov = 2 * Math.atan(half / (H - 3)) * 180 / Math.PI; camera.far = 3000; camera.near = 50; camera.updateProjectionMatrix();
  if (scene.fog) { scene.fog.near = 1e5; scene.fog.far = 1e6; }
  for (const l of csm.lights) l.shadow.needsUpdate = true;
  const wait = async (k) => { const n0 = frameN; while (frameN < n0 + k) await new Promise((r) => setTimeout(r, 30)); };
  await wait(4);
  const D = MAP_DEFS.simoun.efc, W = innerWidth, Hh = innerHeight;
  const pj = (x, z, y) => { const v = new V3(x, y !== undefined ? y : gy0(x, z), z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; };
  const rpx = (r, x, z) => Math.abs(pj(x + r, z)[0] - pj(x, z)[0]);
  return { W, Hh,
    guards: D.guards.map((g) => ({ p: pj(g.x, g.z), r: rpx(g.r, g.x, g.z), n: g.n, elite: g.elite })),
    inserts: D.inserts.map((p) => ({ p: pj(p.x, p.z), yaw: p.yaw })),
    extracts: D.extracts.map((e) => ({ p: pj(e.x, e.z), r: rpx(e.r, e.x, e.z), name: e.name, openAt: e.openAt })),
    containers: D.containers.map((c) => ({ p: pj(c.x, c.z, c.y), table: c.table })),
    cover: EFC_SM_COVER.flatMap(([x, z, lx, lz]) => [pj(x + lx / 2, z + lz / 2), pj(x + lx / 2, -z - lz / 2)]), ring: { p: pj(0, 0, 2.4), r: rpx(70, 0, 0) }, N: pj(0, 70), E: pj(70, 0) };
});
await page.screenshot({ path: '/tmp/simoun-sheet-raw.png', timeout: 900000 });
await page.evaluate((P) => {
  const c = document.createElement('canvas'); c.width = P.W * 2; c.height = P.Hh * 2;
  Object.assign(c.style, { position: 'fixed', left: 0, top: 0, width: P.W + 'px', height: P.Hh + 'px', zIndex: 99999, pointerEvents: 'none' });
  document.body.appendChild(c); const g = c.getContext('2d'); g.scale(2, 2);
  g.font = '600 13px system-ui, sans-serif'; g.lineJoin = 'round';
  const label = (t, x, y, col) => { if (x + g.measureText(t).width > P.W - 6) x = Math.max(6, x - g.measureText(t).width - 40); if (y > P.Hh - 6) y = P.Hh - 8; x = Math.max(6, x); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.setLineDash([6, 6]); g.lineWidth = 1.5; g.beginPath(); g.arc(P.ring.p[0], P.ring.p[1], P.ring.r, 0, 6.283); g.stroke(); g.setLineDash([]);
  const gn = ['Oasis (elite)', 'North camp', 'South camp', 'Airliner wreck'];
  P.guards.forEach((q, i) => { g.fillStyle = q.elite ? 'rgba(220,40,40,.22)' : 'rgba(255,120,40,.2)'; g.strokeStyle = q.elite ? '#ff4040' : '#ff8a3c'; g.lineWidth = 2.5; g.beginPath(); g.arc(q.p[0], q.p[1], q.r, 0, 6.283); g.fill(); g.stroke(); label(`P${i} ${gn[i] || ''} ×${q.n}`, q.p[0] + q.r + 4, q.p[1] + 4, q.elite ? '#ff6b6b' : '#ffb07a'); });
  P.cover.forEach((c) => { g.strokeStyle = '#ffe9c0'; g.lineWidth = 2; g.strokeRect(c[0] - 10, c[1] - 10, 20, 20); });
  P.extracts.forEach((e) => { g.fillStyle = 'rgba(60,220,90,.3)'; g.strokeStyle = '#3cff6a'; g.lineWidth = 3; g.beginPath(); g.arc(e.p[0], e.p[1], Math.max(e.r, 8), 0, 6.283); g.fill(); g.stroke(); label(`EXIT ${e.name}${e.openAt ? ' (opens 10:00)' : ''}`, e.p[0] + 14, e.p[1] + 4, '#7dff9a'); });
  const tc = { weapons: '#ff4d4d', medical: '#5fd0ff', locker: '#ffd84d', bag: '#d9a3ff', crate: '#ffffff' };
  P.containers.forEach((c) => { g.fillStyle = tc[c.table] || '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.fillRect(c.p[0] - 4, c.p[1] - 4, 8, 8); g.strokeRect(c.p[0] - 4, c.p[1] - 4, 8, 8); });
  P.inserts.forEach((q, i) => { const [x, y] = q.p; g.fillStyle = '#29a3ff'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 8, y + 7); g.lineTo(x - 8, y + 7); g.closePath(); g.fill(); g.stroke(); label(`I${i}`, x + 10, y - 6, '#8fd0ff'); });
  // north arrow
  g.fillStyle = '#fff'; label('N (+z)', P.N[0] - 22, P.N[1] - 22, '#fff'); label('great rock (+x)', P.E[0] + 4, P.E[1] + 40, '#fff');
  // legend
  const L = [['#29a3ff', '▲ hidden insert (tin shack)'], ['#3cff6a', '● extract'], ['#ff8a3c', '○ Warden post (×max)'], ['#ff4d4d', '■ weapons crate'], ['#5fd0ff', '■ medical'], ['#ffd84d', '■ locker'], ['#d9a3ff', '■ bag'], ['#ffffff', '■ crate'], ['#ffe9c0', '□ added pisé cover']];
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, P.Hh - 46, P.W, 46);
  label('SIMOUN raid layout, top-down', 10, P.Hh - 28, '#fff');
  let lx = 260, row = 0; L.forEach(([c, t]) => { const w = g.measureText(t).width + 22; if (lx + w > P.W) { row++; lx = 10; } label(t, lx, P.Hh - 28 + row * 18, c); lx += w; });
  g.fillStyle = 'rgba(80,80,80,.9)';
}, pts);
await page.screenshot({ path: OUT, timeout: 900000 });
console.log('done', OUT);
await browser.close();
