// MAP test for Simoun's hand-made raid data (src/efc/82-efc-simoun-raid.js): every insert (and the two squad mates lined up behind it),
// extract, container and post sits on walkable ground of the main nav area and is reachable from insert 0; the inserts obey the hidden-insert
// rules at the map's own distances (rule), cannot see each other and stand inside their shack; weapons crates at the elite post; Simoun is
// offered for raids. Then a bot-only raid runs 90 game seconds of logic as in test-map.mjs. Exits non-zero on failure.
// node tools/dev/efc/test-simoun-raid.mjs [seconds=90]
import { openGame, startSolo } from './harness.mjs';
const secs = +(process.argv[2] || 90);
const { browser, page, errors } = await openGame({ settings: { map: 'simoun', mode: 'raid', difficulty: 2 } });
const fails = [];

const data = await page.evaluate(() => {
  const out = { fails: [], info: {} }, D = MAP_DEFS.simoun.efc, md = efcCall('map:data'), O = D.rule || {};
  if (md !== D) out.fails.push('map:data does not return MAP_DEFS.simoun.efc');
  if (!efcCall('map:raidable', 'simoun')) out.fails.push('simoun is not offered for raids');
  const check = (what, p) => {
    const y = p.y !== undefined ? p.y : gy0(p.x, p.z), g = groundHeight(p.x, p.z, y + 0.5);
    if (Math.hypot(p.x, p.z) > 68) return what + ' outside the ring';
    if (Math.abs(g - y) > 0.35) return `${what} ground ${g.toFixed(2)} not at y ${y.toFixed(2)}`;
    if (!navClear(p.x, p.z, g)) return what + ' blocked (no room for a soldier)';
    const n = navNode(p.x, g, p.z);
    if (n < 0) return what + ' has no nav node';
    if (Math.hypot(NAV.nx[n] - p.x, NAV.nz[n] - p.z) > 1.3 || Math.abs(NAV.ny[n] - g) > 0.6) return what + ' nearest nav node too far';
    return null;
  };
  const i0 = D.inserts[0], s0 = navNode(i0.x, gy0(i0.x, i0.z), i0.z);
  const reach = (what, p) => {
    const g = groundHeight(p.x, p.z, (p.y !== undefined ? p.y : gy0(p.x, p.z)) + 0.5), n = navNode(p.x, g, p.z);
    if (n < 0 || NAV.comp[n] !== NAV.comp[s0]) return what + ' not connected to insert 0';
    if (!findPath(new V3(i0.x, gy0(i0.x, i0.z), i0.z), new V3(p.x, g, p.z), s0)) return what + ' no path from insert 0';
    return null;
  };
  const all = [];
  D.inserts.forEach((p, i) => { all.push(['insert ' + i, p]); for (let k = 1; k < 3; k++) all.push([`insert ${i} mate ${k}`, { x: p.x + p.line[0] * 1.2 * k, z: p.z + p.line[1] * 1.2 * k }]); });
  D.extracts.forEach((p) => all.push(['extract ' + p.name, p]));
  D.containers.forEach((p, i) => all.push([`container ${i} (${p.kind}/${p.table})`, p]));
  D.guards.forEach((p, i) => all.push(['guard ' + i, p]));
  for (const [w, p] of all) { const e = check(w, p) || reach(w, p); if (e) out.fails.push(e); }
  if (D.inserts.length < EFC.cfg.squads) out.fails.push(`${D.inserts.length} inserts for ${EFC.cfg.squads} squads`);
  if (D.extracts.length !== 3 || D.extracts.filter((e) => e.openAt === 0).length !== 2 || !D.extracts.some((e) => e.openAt === 600)) out.fails.push('extract opening times');
  if (D.containers.length < 28 || D.containers.length > 40) out.fails.push('container count ' + D.containers.length);
  if (D.guards.filter((g) => g.elite && g.n === 3).length !== 1) out.fails.push('one elite post of three');
  if (!(O.post >= EFC.cfg.insertPostMin && O.extract >= EFC.cfg.insertExtractMin)) out.fails.push('rule below the minimum distances ' + JSON.stringify(O));
  D.inserts.forEach((p, i) => {
    const w = efcInsertWhy(p, D, O); if (w) out.fails.push(`insert ${i}: ${w}`);
    const g = gy0(p.x, p.z);
    if (!queryBoxes(p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z + 0.5).some((b) => !b.ray && b.y0 > g + 2 && b.y0 < g + 3.2 && b.x0 < p.x && b.x1 > p.x && b.z0 < p.z && b.z1 > p.z)) out.fails.push(`insert ${i} has no roof over it`);
  });
  for (let i = 0; i < D.inserts.length; i++) for (let j = i + 1; j < D.inserts.length; j++) {
    const a = D.inserts[i], b = D.inserts[j];
    if (Math.hypot(a.x - b.x, a.z - b.z) < 15) out.fails.push(`inserts ${i} and ${j} too close`);
    if (lineClear(efcEyeAt(a.x, a.z), efcEyeAt(b.x, b.z))) out.fails.push(`inserts ${i} and ${j} see each other`);
  }
  for (let i = 0; i < D.containers.length; i++) for (let j = i + 1; j < D.containers.length; j++) {
    const a = D.containers[i], b = D.containers[j];
    if (Math.hypot(a.x - b.x, (a.y || 0) - (b.y || 0), a.z - b.z) < 1.5) out.fails.push(`containers ${i} and ${j} closer than 1.5 m`);
  }
  const elite = D.guards.find((g) => g.elite), weap = D.containers.filter((c) => c.table === 'weapons');
  if (!weap.length || weap.some((c) => Math.hypot(c.x - elite.x, c.z - elite.z) > 15)) out.fails.push('weapons crates are not at the elite post');
  out.info = { inserts: D.inserts.length, ring: D.inserts.map((p) => +Math.hypot(p.x, p.z).toFixed(1)), rule: O, wardens: efcWardenNumber(1), navNodes: NAV.count };
  return out;
});
fails.push(...data.fails);
console.log('static checks', JSON.stringify(data.info));

await page.evaluate((seed) => {
  GPUX.halt = true;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}, Number(process.env.SEED || 0x19731117));
await startSolo(page);
const sim = await page.evaluate((secs) => {
  // the player is out of play: invulnerable at the south rim of the ring
  const dt = 1 / 30, bots = entities.filter((e) => !e.isPlayer && !e.off), B = MAP;
  const st = new Map(bots.map((e) => [e, { trail: [], still: 0, maxStill: 0, w: [], cm: 0, lost: 0, bumpT: 0, maxBump: 0, dist: 0, prev: e.pos.clone() }]));
  let out = 0, steps = 0;
  for (; steps < secs * 30 && MATCH.state === 'playing'; steps++) {
    PL.ent.health = 1e9; PL.ent.pos.set(0, gy0(0, -66), -66);
    const before = new Map(bots.map((e) => [e, [e.pos.x, e.pos.z, e.alive]]));
    matchTick(dt, false);
    for (const e of bots) {
      const s = st.get(e), [x0, z0, was] = before.get(e);
      if (!e.alive || !was) { s.trail.length = 0; s.still = 0; s.w.length = 0; s.cm = s.lost = 0; s.bumpT = 0; s.prev.copy(e.pos); continue; }
      if (e.pos.x < B.x0 - 0.5 || e.pos.x > B.x1 + 0.5 || e.pos.z < B.z0 - 0.5 || e.pos.z > B.z1 + 0.5 || e.pos.y < -1) out++;
      s.dist += Math.hypot(e.pos.x - s.prev.x, e.pos.z - s.prev.z); s.prev.copy(e.pos);
      // stuck against the decor: share of the wanted step taken back by collisions over 0.5 s
      const cx = e.vel.x * dt, cz = e.vel.z * dt, cm = Math.hypot(cx, cz), lost = cm > 1e-4 ? Math.max(0, cm - ((e.pos.x - x0) * cx + (e.pos.z - z0) * cz) / cm) : 0;
      s.w.push([cm, lost]); s.cm += cm; s.lost += lost; if (s.w.length > 15) { const o = s.w.shift(); s.cm -= o[0]; s.lost -= o[1]; }
      if (s.cm > 0.3 && s.lost / s.cm > 0.55) { s.bumpT += dt; s.maxBump = Math.max(s.maxBump, s.bumpT); } else if (s.cm < 0.3 || s.lost / s.cm < 0.25) s.bumpT = 0;
      // stuck in place: for the last 10 s it stayed within 2 m and ended under 0.5 m from where it was, though it is not fighting and its goal is further on
      const fighting = e.target && MATCH.time - (e.lastSeenT || -99) < 6;
      const wants = !fighting && e.goal && cm > 0.02 * dt * 30;
      // A preceding guard hold or a different destination cannot count as time blocked on this route.
      if (!wants || !s.goal || Math.hypot(e.goal.x - s.goal.x, e.goal.z - s.goal.z) > 1) {
        s.trail.length = 0; s.goal = wants ? e.goal.clone() : null;
      }
      if (wants) s.trail.push([e.pos.x, e.pos.z]);
      if (s.trail.length > 300) s.trail.shift();
      const t0 = s.trail[0], moved = t0 ? Math.hypot(e.pos.x - t0[0], e.pos.z - t0[1]) : Infinity;
      const span = s.trail.length >= 300 && moved < 0.5 ? Math.max(...s.trail.map((q) => Math.hypot(q[0] - t0[0], q[1] - t0[1]))) : 99;
      const arrived = !e.goal || Math.hypot(e.goal.x - e.pos.x, e.goal.z - e.pos.z) < 2;
      if (span < 2 && wants && !arrived) { s.still += dt; if (s.still > s.maxStill) { s.maxStill = s.still; s.where = [+e.pos.x.toFixed(1), +e.pos.y.toFixed(1), +e.pos.z.toFixed(1), Math.round(cm * 3000) / 100, e.path ? e.path.length : -1, +Math.max(...s.trail.map((q) => Math.hypot(q[0] - t0[0], q[1] - t0[1]))).toFixed(1), e.goal ? [+e.goal.x.toFixed(1), +e.goal.z.toFixed(1)] : null, e.target ? 'T' : '', +(MATCH.time - (e.lastSeenT || -99)).toFixed(1)]; } } else s.still = 0;
    }
  }
  const v = [...st.values()];
  return { ran: steps / 30, out, kills: bots.reduce((a, e) => a + e.kills, 0), metres: v.map((s) => Math.round(s.dist)), maxBump: +Math.max(...v.map((s) => s.maxBump)).toFixed(2), maxStill: +Math.max(...v.map((s) => s.maxStill)).toFixed(2), stuckAt: v.filter((s) => s.maxStill > 0).map((s) => [+s.maxStill.toFixed(1), s.where]) };
}, secs);
console.log('bot match', JSON.stringify(sim));
if (sim.ran < secs - 1) fails.push('match stopped at ' + sim.ran + ' s');
if (sim.out) fails.push(sim.out + ' bot steps out of the map');
if (sim.maxBump > 10) fails.push('a bot pushed against the decor for ' + sim.maxBump + ' s');
if (sim.maxStill > 0) fails.push('a bot stood stuck for ' + (10 + sim.maxStill).toFixed(1) + ' s');
if (sim.metres.filter((m) => m > 30).length < sim.metres.length * 0.75) fails.push('bots barely move: ' + sim.metres.join(','));
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-simoun-raid ok');
