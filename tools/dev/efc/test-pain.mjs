// C36 (BD-25) pain voices, plates and squad reactions: a body hit on a plated Warden is cut, rings the plate ('c36p', 'bot:plateHit'),
// plays the winded pain bank and may say plate_ok; the plate breaks after its hits; head and limb hits skip the plate; a kill gives one
// buddy_down naming the fallen soldier's callsign within 1.5 s and the squadmate looks at the body; the bark carries the callsign
// (guests get the same bark through the relay); a mag dump does not stack lines.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const out = {}, barks = [], plates = [], nets = [];
    efcOn('bark', (b) => barks.push({ k: b.kind, t: MATCH.time, call: b.call, line: b.line, id: b.id }));
    efcOn('bot:plateHit', (v, d) => plates.push({ n: v.name, broke: d.broke, dmg: d.dmg }));
    const c36p = EFC.netClient.c36p; EFC.netClient.c36p = (m) => { nets.push(m); c36p(m); };
    EFC_PAIN.log = []; EFC_PAIN.okChance = 1; EFC_PAIN.woundChance = 1;
    const e = PL.ent; e.protT = 1e9;
    const ws = entities.filter((b) => b.squad === 'w' && b.alive && !b.efcMarksman && !b.efcShwMade && !b.efcShield);
    const post = ws.find((b) => { const p = efcWardenPost(b); return p && p.members.filter((m) => m.alive && ws.includes(m)).length >= 2; });
    const mate = efcWardenPost(post).members.find((m) => m !== post && m.alive);
    for (const o of entities) if (!o.isPlayer && o !== post && o !== mate) { o.off = true; o.pos.y -= 500; }
    for (const [b, dx] of [[post, 4], [mate, 7]]) { b.pos.set(e.pos.x + dx, e.pos.y, e.pos.z); b.vel.set(0, 0, 0); b.tactic = 'roam'; b.visible = false; b.target = null; }
    post.skin = 'assault'; post.efcPlate = null; post.health = 100; post.efcElite = false;
    out.calls = [efcSoldierCall(post), efcSoldierCall(mate)];
    out.plates0 = efcPlates(post).hits;
    const dir = new V3(1, 0, 0);
    const hit = (dmg, part, head = false) => { post.lastForce = { dir: dir.clone(), mag: 2, part }; applyDamage(post, dmg, e, 'AK-47', head, dir); };
    const step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) { for (const b of [post, mate]) { b.target = null; b.visible = false; } matchTick(1 / 30, false); } };
    // (1) a body hit lands on the plate
    hit(40, 'body');
    out.first = { health: +post.health.toFixed(1), plates: plates.slice(), net: nets.length, at: post.efcPlateAt === MATCH.time };
    step(1.3);
    out.okLines = barks.filter((b) => b.k === 'plate_ok').length;
    // (2) the vocal the wound reaction picks (pack stubbed present): plate grunt, hit yelp, fall, silent headshot
    const has = sfxHas; window.sfxHas = () => true;
    post.efcPlateAt = MATCH.time;
    out.vPlate = efcFilter('wound:vocal', 'c21_b1', post, { fall: false }, false);
    post.efcPlateAt = -1;
    out.vHit = efcFilter('wound:vocal', 'c21_b1', post, { fall: false }, false);
    out.vFall = efcFilter('wound:vocal', 'c21_b3', post, { fall: true }, false);
    out.vHead = efcFilter('wound:vocal', null, post, { fall: true }, true);
    out.vScav = efcPainBank({ squad: 's', name: 'x' }, 'hit');
    out.bankBuddy = efcBarkVoiceBank({ voice: 'w', kind: 'buddy_down', call: 'Echo 2' });
    window.sfxHas = has;
    out.bankFallback = efcBarkVoiceBank({ voice: 'w', kind: 'buddy_down', call: 'Echo' });
    // (3) limbs and the head skip the plate; the plate breaks after its hits; then flesh
    post.health = 100; const n0 = plates.length;
    hit(20, 'legs'); out.legs = { plated: plates.length > n0, health: +post.health.toFixed(1) };
    post.health = 100; hit(10, 'head', true); out.head = plates.length > n0;
    post.health = 100;
    for (let i = 0; i < 8; i++) { hit(30, 'body'); post.health = 100; }
    out.broke = plates.filter((p) => p.broke).length; out.platesTotal = plates.length;
    out.okAfterDump = barks.filter((b) => b.k === 'plate_ok').length;
    // (4) a kill: the post mate names him and looks at the body
    step(5);
    const t0 = MATCH.time; post.health = 30; hit(80, 'body'); const deadX = +post.pos.x.toFixed(1);
    out.dead = !post.alive;
    step(0.5);
    out.lookEarly = +mate.lookAtX.toFixed(1);
    step(1);
    const bd = barks.filter((b) => b.k === 'buddy_down' && b.t >= t0);
    out.buddy = bd.map((b) => ({ call: b.call, line: b.line, by: b.id === mate.id, dt: +(b.t - t0).toFixed(2) }));
    out.manDown = barks.filter((b) => b.k === 'man_down' && b.t >= t0).length;
    out.look = { x: +mate.lookAtX.toFixed(1), want: deadX, until: mate.lookAtT > t0 };
    out.pack = !!SFX_PACKS.pain && !!SFX_PACKS.barks;
    out.log = EFC_PAIN.log.slice(0, 3); out.barks = barks.slice(0, 6);
    return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.calls[0] !== r.calls[1], true, 'two soldiers, two callsigns');
  assert.equal(r.plates0, 2, 'an assault Warden carries a 2-hit plate (outfit 4, capped by EFC_PAIN.maxHits since 7 Dec)');
  assert.equal(r.first.plates.length, 1, 'bot:plateHit');
  assert.ok(r.first.health > 75 && r.first.health < 100, `the plate cuts the hit (health ${r.first.health})`);
  assert.equal(r.first.net, 1, 'one c36p plate message (spark and plate sound everywhere)');
  assert.equal(r.okLines, 1, 'plate_ok after the plate hit');
  assert.match(r.vPlate, /^pain_x?w?_plate_v[0-3]$/, 'winded grunt bank');
  assert.match(r.vHit, /_hit_v[0-3]$/);
  assert.match(r.vFall, /_(down|death)_v[0-3]$/);
  assert.equal(r.vHead, null, 'headshots stay silent');
  assert.match(r.vScav, /^pain_s_hit_v[0-3]$/);
  assert.equal(r.bankBuddy, 'bark_w_buddy_down_echo');
  assert.equal(r.bankFallback, 'bark_w_man_down', 'no callsign take: man_down');
  assert.equal(r.legs.plated, false, 'limb hits skip the plate'); assert.equal(r.legs.health, 80);
  assert.equal(r.head, false, 'head hits skip the plate');
  assert.equal(r.broke, 1, 'the plate breaks once');
  assert.equal(r.platesTotal, 2, 'two plate hits, then flesh');
  assert.equal(r.okAfterDump, 1, 'one plate_ok per life under a mag dump');
  assert.ok(r.dead, 'the Warden died');
  assert.equal(r.buddy.length, 1, 'one buddy_down');
  assert.equal(r.buddy[0].call, r.calls[0], 'naming the fallen soldier');
  assert.ok(r.buddy[0].by && r.buddy[0].dt <= 1.5, 'by the post mate within 1.5 s');
  assert.ok(r.buddy[0].line.includes(r.calls[0]), 'caption names him');
  assert.equal(r.manDown, 0, 'no second reaction line');
  assert.equal(r.lookEarly, r.look.want, 'looks at the body first'); assert.ok(r.look.until, 'the mate looks at the body');
  assert.ok(r.pack, 'packs pain and barks are built');
  // the banks the code asks for exist in the packs (assets/sfx/<pack>/meta.json)
  const meta = (p) => Object.keys(JSON.parse(readFileSync(`assets/sfx/${p}/meta.json`, 'utf8')).s);
  const pain = meta('pain'), barks = meta('barks'), n = (keys, bank) => keys.filter((k) => k.startsWith(bank + '-')).length;
  for (const g of ['w', 's', 'x']) {
    for (const k of ['hit', 'plate', 'down', 'death']) for (let v = 0; v < 4; v++) assert.equal(n(pain, `pain_${g}_${k}_v${v}`), 4, `pain_${g}_${k}_v${v}`);
    assert.equal(n(barks, `bark_${g}_plate_ok`), 12); assert.equal(n(barks, `bark_${g}_wounded`), 8);
    for (const c of ['alpha', 'echo', 'november']) assert.equal(n(barks, `bark_${g}_buddy_down_${c}`), 2);
  }
  assert.equal(n(pain, 'c36_plate'), 4); assert.equal(n(pain, 'c36_plate_break'), 4);
  assert.deepEqual(errors, []);
  console.log('test-pain: OK');
} finally {
  await browser.close();
}
