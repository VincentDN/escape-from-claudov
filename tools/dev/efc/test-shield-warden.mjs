// C4 Shield Warden test (ROADMAP step 8b): how many carry a shield, the plate stops a bullet from the front and not from behind, heavy
// fire breaks it (bark, the plate falls), and in the open he shouts, charges, winds up (bark) and bashes: damage, a shove backwards
// and a daze on the player. Revolver in hand.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame();
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const out = {};
    out.count = [3, 5, 14, 21, 40].map(efcShwCount);
    out.pack = !!SFX_PACKS.barks_shield;
    out.bank = efcBarkVoiceBank({ voice: 'h', kind: 'spot' });
    out.picked = (efcCall('shield:info') || []).length;
    const P = efcShwPlate(0, 0, 0, 0, 0); // facing -z, plate centre about 0.42 m in front
    out.front = +efcShwRayT(P, new V3(0, 1.1, -10), new V3(0, 0, 1), 50).toFixed(2);
    out.high = efcShwRayT(P, new V3(0, 1.9, -10), new V3(0, 0, 1), 50);
    out.wide = efcShwRayT(P, new V3(0.6, 1.1, -10), new V3(0, 0, 1), 50);
    // a Warden in the open, armed with a shield
    const barks = []; efcOn('bark', (b) => barks.push({ k: b.kind, t: MATCH.time, v: b.voice }));
    for (const b of entities) if (b.squad === 'w') { b.tactic = 'roam'; b.visible = false; b.target = null; }
    const b = entities.find((e) => e.squad === 'w' && e.alive && !e.efcMarksman && !e.efcShwMade) || entities.find((e) => e.squad === 'w' && e.alive);
    for (const o of entities) if (o.squad === 'w' && o !== b && o.alive) { o.off = true; o.model.root.visible = false; o.pos.y -= 500; }
    efcCall('shield:make', b); efcShwArm(b);
    out.gun = b.weapon.id; out.mesh = !!efcShwMesh(b);
    // an open lane from the player: the Warden 8 m away, facing him
    const e = PL.ent; let lane = null;
    // some inserts are boxed in: move to open ground first (a nav node on the main component with a level, clear 10 m lane)
    for (let n = 0; n < 4000; n++) {
      const id = Math.floor(Math.random() * NAV.nx.length); if (NAV.comp[id] !== NAV.mainComp) continue;
      const x = NAV.nx[id], ny = NAV.ny[id], z = NAV.nz[id];
      if (Math.abs(ny - gy0(x, z)) > 0.3) continue;
      if ([0, 1, 2, 3, 4, 5, 6, 7].some((k) => { const a = k / 8 * TAU, dx = Math.sin(a), dz = Math.cos(a); return Math.abs(groundHeight(x + dx * 8, z + dz * 8, ny + 1, 0.3) - ny) < 0.3 && lineClear(new V3(x, ny + 1.2, z), new V3(x + dx * 10, ny + 1.2, z + dz * 10)); })) { e.pos.set(x, ny, z); e.vel.set(0, 0, 0); break; }
    }
    const y = e.pos.y;
    for (let k = 0; k < 16 && !lane; k++) {
      const a = k / 16 * TAU, dx = Math.sin(a), dz = Math.cos(a), far = new V3(e.pos.x + dx * 10, y + 1.2, e.pos.z + dz * 10);
      if (lineClear(new V3(e.pos.x, y + 1.2, e.pos.z), far) && Math.abs(groundHeight(e.pos.x + dx * 8, e.pos.z + dz * 8, y + 1, 0.3) - y) < 0.3) lane = { dx, dz };
    }
    out.lane = !!lane;
    const ex = e.pos.x, ez = e.pos.z;
    b.pos.set(ex + lane.dx * 8, y, ez + lane.dz * 8); b.vel.set(0, 0, 0); b.health = 100;
    b.yaw = b.lookYaw = Math.atan2(lane.dx, lane.dz); // facing the player (forward = -sin, -cos)
    poseSoldier(b, 0); poseSoldier(b, 0); layoutSoldier(b.model, true); // hitboxes at the new spot
    const toB = new V3(lane.dx, 0, lane.dz), eye = () => new V3(ex, y + 1.2, ez);
    // (1) a shot from the front stops on the plate; the Warden is not hit
    const def = WEAPONS.ak47;
    const h1 = fireRay(e, eye(), toB, def, null, false);
    out.frontHit = { ent: !!h1, health: b.health, hp: Math.round(b.efcShw.hp) };
    // (2) from behind, the body takes it
    const o2 = new V3(b.pos.x + lane.dx * 1.6, y + 1.2, b.pos.z + lane.dz * 1.6), h2 = fireRay(e, o2, toB.clone().negate(), def, null, false);
    out.backHit = { ent: !!(h2 && h2.ent === b), hurt: b.health < 100 };
    b.health = 100; b.efcStg = null; b.efcStgS = null; b.efcShw.hp = EFC_SHW.hp;
    // (3) charge and bash: the player 7 m in front of him
    e.pos.set(ex + lane.dx, y, ez + lane.dz); e.vel.set(0, 0, 0); PL.yaw = e.yaw = Math.atan2(-lane.dx, -lane.dz); e.health = 100;
    b.efcShw.cd = 0; const phases = [], hp0 = e.health; let z0 = null, dazeSeen = 0, knockZ = 0;
    for (let i = 0; i < 150; i++) {
      b.target = e; b.visible = true; b.lastSeenT = MATCH.time; b.reactT = 99;
      matchTick(1 / 30, false);
      const ph = b.efcShw.ph; if (phases[phases.length - 1] !== ph) phases.push(ph);
      const D = efcCall('shield:daze'); if (D.knock > 0) { if (z0 === null) z0 = e.pos.clone(); knockZ = (e.pos.x - z0.x) * lane.dx + (e.pos.z - z0.z) * lane.dz; } if (D.daze > 0) dazeSeen++;
      if (ph === 'recover' && dazeSeen > 10) break;
    }
    out.phases = phases;
    out.barks = barks.map((x) => x.k).filter((k) => k.startsWith('shield_'));
    out.voice = (barks.find((x) => x.k === 'shield_charge') || {}).v;
    const tc = barks.find((x) => x.k === 'shield_charge'), log = EFC_SHW.log;
    out.chargeLead = tc ? +(phases.includes('charge') ? 1 : 0) : 0;
    out.playerHurt = hp0 - e.health; out.dazeFrames = dazeSeen; out.knockZ = +knockZ.toFixed(2);
    // (4) heavy fire breaks the plate
    e.health = 100; b.efcShw.ph = 'idle'; b.efcStg = null;
    b.pos.set(ex + lane.dx * 8, y, ez + lane.dz * 8); b.vel.set(0, 0, 0); b.yaw = b.lookYaw = Math.atan2(lane.dx, lane.dz);
    poseSoldier(b, 0); poseSoldier(b, 0); layoutSoldier(b.model, true);
    const o3 = eye(), d3 = toB;
    let shots = 0; while (b.efcShw.hp > 0 && shots < 40) { fireRay(e, o3, d3, def, null, false); shots++; }
    efcShwPlace(b, 1 / 30); efcShwPlace(b, 1 / 30);
    out.dbg = { alive: b.alive, off: b.off, ph: b.efcShw.ph, d: +hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z).toFixed(2), clear: lineClear(o3, new V3(b.pos.x, b.pos.y + 1.2, b.pos.z)), pl: e.alive, dn: !!e.efcDowned };
    out.broken = { hp: b.efcShw.hp, shots, mesh: b.model.efcShield.visible, drops: EFC_SHWM.drops.length };
    out.breakBark = barks.some((x) => x.k === 'shield_break');
    const h4 = fireRay(e, o3, d3, def, null, false);
    out.afterBreak = !!(h4 && h4.ent === b);
    return out;
  });
  console.log(JSON.stringify(r));
  assert.deepEqual(r.count, [0, 1, 2, 3, 3]);
  assert.ok(r.pack, 'the shout pack is built'); assert.equal(r.bank, 'bark_x_spot', 'other barks fall back to the specials voice');
  assert.ok(r.picked >= 1, 'a raid with enough Wardens fields a Shield Warden');
  assert.ok(r.front > 9 && r.front < 9.8, 'the plate sits in front of him: ' + r.front);
  assert.equal(r.high, -1); assert.equal(r.wide, -1);
  assert.ok(r.lane, 'an open lane near the insert');
  assert.equal(r.gun, 'revolver'); assert.ok(r.mesh);
  assert.deepEqual(r.frontHit.ent, false, 'a frontal shot stops on the shield');
  assert.equal(r.frontHit.health, 100); assert.ok(r.frontHit.hp < 260, 'and dents it');
  assert.deepEqual(r.backHit, { ent: true, hurt: true });
  for (const p of ['charge', 'windup', 'bash', 'recover']) assert.ok(r.phases.includes(p), 'phase ' + p + ': ' + r.phases.join(' '));
  assert.ok(r.barks.indexOf('shield_charge') >= 0 && r.barks.indexOf('shield_windup') > r.barks.indexOf('shield_charge'), r.barks.join(' '));
  assert.equal(r.voice, 'h');
  assert.ok(r.playerHurt >= 12, 'the bash hurts: ' + r.playerHurt); // 22, less raid hostile cut EFC.cfg.aiDmg and test armour
  assert.ok(r.knockZ < -0.6, 'shoved backwards: ' + r.knockZ);
  assert.ok(r.dazeFrames > 10, 'and dazed');
  assert.equal(r.broken.hp, 0); assert.ok(r.broken.shots >= 5, 'it takes heavy fire: ' + r.broken.shots);
  assert.equal(r.broken.mesh, false); assert.equal(r.broken.drops, 1);
  assert.ok(r.breakBark); assert.ok(r.afterBreak, 'with the shield gone, a frontal shot hits him');
  assert.deepEqual(errors, []);
  console.log('shield warden ok');
} finally { await browser.close(); }
