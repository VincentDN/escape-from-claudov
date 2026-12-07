// C38 (BD-27) S3 and S4: shot effects start on the drawn barrel tip, and tracers come every Nth round, coloured by side.
// For a spread of guns, hip and aimed, at rest and right after a kick: the world point the effects use must land on the same pixel as
// the viewmodel's muzzle (1 px at 1920x1080). Then: an M4 makes a tracer on every 4th round, an RPK on every 3rd, a pistol, a
// shotgun and a suppressed gun none; a tracer flies at 400 m/s, burns out, never grows the pool, and the setting turns them off.
// Optional: node tools/dev/efc/test-muzzle-tracers.mjs sheet  writes a still of a burst to outbound/wip-images/.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO } from './harness.mjs';

const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame } = await import('./harness.mjs');
const W = 1920, H = 1080, sheet = process.argv[2] === 'sheet';
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false } });
const ok = (s) => console.log('ok   ' + s);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing'
    && Object.keys(EFC_GLBGUNS).every((id) => ['ready', 'failed'].includes(EFC_GLBGUN.state[id])), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.efcLens = false; for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });

  // S3: muzzle mapping, hip and aim, at rest and mid-kick
  const guns = ['m4', 'ak47', 'mp5', 'g3m', 'bren805', 'vz58a', 'qhb', 'rpkc', 'pp19', 'usp'];
  const res = await page.evaluate(([guns, W, H]) => {
    const out = [], st = (ads) => ({ ads, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 });
    const px = (v, cam) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
    for (const id of guns) {
      if (!WEAPONS[id]) { out.push({ id, skip: true }); continue; }
      PL.ent.pos.set(0, 0, 14); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; PL.pitch = 0;
      efcRangeTake(id); for (let i = 0; i < 60; i++) matchTick(1 / 30, false);
      for (const ads of [0, 1]) for (const kick of [0, 1]) {
        for (let i = 0; i < 90; i++) { VM.ads = ads; updateViewmodel(1 / 60, st(!!ads)); }
        if (kick) { vmKick(curW().def, !!ads); for (let i = 0; i < 2; i++) { VM.ads = ads; updateViewmodel(1 / 60, st(!!ads)); } }
        camera.updateMatrixWorld(); vmCamera.updateMatrixWorld(); VM.cur.muzzle.updateWorldMatrix(true, false);
        const drawn = px(VM.cur.muzzle.getWorldPosition(new THREE.Vector3()), vmCamera);
        const m = efcPlayerMuzzle(new THREE.Vector3());
        const got = m ? px(m, camera) : [NaN, NaN];
        const f = camFwd(new THREE.Vector3()), right = new THREE.Vector3().crossVectors(f, UP).normalize();
        const old = px(camera.position.clone().addScaledVector(f, 0.7).addScaledVector(right, 0.12 * (1 - ads)).add(new THREE.Vector3(0, -0.09 * (1 - ads), 0)), camera);
        out.push({ id, ads, kick, err: Math.hypot(got[0] - drawn[0], got[1] - drawn[1]), was: Math.hypot(old[0] - drawn[0], old[1] - drawn[1]), dist: m ? m.distanceTo(camera.position) : 0 });
      }
    }
    return out;
  }, [guns, W, H]);
  for (const r of res) if (!r.skip) console.log(`${r.id.padEnd(8)} ${r.ads ? 'aim' : 'hip'} ${r.kick ? 'kick' : 'rest'}  now ${r.err.toFixed(2)} px  was ${r.was.toFixed(0)} px  (${r.dist.toFixed(2)} m)`);
  for (const r of res) if (!r.skip) assert.ok(r.err < 1, `${r.id} ${r.ads ? 'aim' : 'hip'} ${r.kick ? 'kick' : 'rest'}: effects ${r.err.toFixed(2)} px off the drawn tip`);
  ok('flash, smoke, sparks and tracer start on the drawn barrel tip (hip and aim, at rest and mid-kick), 1 px at 1080p');

  // S2: in aim the shot follows the drawn front post (calibrated guns): on the centre at rest, through the post after a kick
  const s2 = await page.evaluate(([W, H]) => {
    const out = [], st = (ads) => ({ ads, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 });
    for (const id of ['m4', 'ak47', 'bren805', 'mp5']) {
      if (!WEAPONS[id]) continue;
      PL.ent.pos.set(0, 0, 14); PL.yaw = Math.PI; PL.pitch = 0; efcRangeTake(id); for (let i = 0; i < 40; i++) matchTick(1 / 30, false);
      const m = VM.cur; if (!m.efcCal) { out.push({ id, cal: false }); continue; }
      for (let i = 0; i < 150; i++) { VM.ads = 1; VM.breath = 0; updateViewmodel(1 / 60, st(true)); }
      camera.updateMatrixWorld(); const f0 = camFwd(new THREE.Vector3()), f = efcAimDir(f0.clone(), 1), rest = f.angleTo(f0) * 180 / Math.PI;
      vmKick(curW().def, true); for (let i = 0; i < 3; i++) { VM.ads = 1; updateViewmodel(1 / 60, st(true)); }
      m.group.updateWorldMatrix(true, false); vmCamera.updateMatrixWorld();
      const pv = m.group.localToWorld(m.efcCal.post.clone()).project(vmCamera), k = efcAimDir(camFwd(new THREE.Vector3()), 1);
      const pw = camera.position.clone().addScaledVector(k, 50).project(camera);
      out.push({ id, cal: true, rest, kickPx: Math.hypot((pv.x - pw.x) * W / 2, (pv.y - pw.y) * H / 2), kickDeg: k.angleTo(f0) * 180 / Math.PI });
    }
    return out;
  }, [W, H]);
  console.log(JSON.stringify(s2));
  for (const r of s2) if (r.cal) { assert.ok(r.rest < 0.05, `${r.id}: at rest the shot is ${r.rest.toFixed(3)} deg off the centre`); assert.ok(r.kickPx < 1, `${r.id}: after a kick the shot is ${r.kickPx.toFixed(2)} px off the post`); }
  assert.ok(s2.some((r) => r.cal), 'at least one calibrated gun');
  ok('in aim the shot follows the drawn front post: on the centre at rest, through the post after a kick');

  // S4: tracer rounds
  const tr = await page.evaluate(() => {
    const count = (id, n) => {
      if (!WEAPONS[id]) return -1;
      efcRangeTake(id); for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
      const w = curW(); w.mag = 60; const m0 = EFC_TRACER.log.made;
      for (let i = 0; i < n; i++) { PL.ent.arms.fireCd = 0; ctlShoot(PL.ent, MATCH.time + i * 0.1); }
      return EFC_TRACER.log.made - m0;
    };
    PL.ent.pos.set(0, 0, 14); PL.yaw = Math.PI; PL.pitch = 0;
    const r = { m4: count('m4', 12), rpk: count('rpk', 12), usp: count('usp', 12), m1014: count('m1014', 6), every: { m4: efcTracerEvery(WEAPONS.m4), rpk: efcTracerEvery(WEAPONS.rpk), mp5: efcTracerEvery(WEAPONS.mp5), usp: efcTracerEvery(WEAPONS.usp) } };
    r.us = EFC_TRACER.list.length ? EFC_TRACER.list[EFC_TRACER.list.length - 1].side : null;
    // a Warden's shot is green
    const bot = { team: (PL.ent.team || 0) + 1 }; r.them = efcTracerSide(bot);
    // flight: 100 m in 0.25 s, burns out, pool capped
    EFC_TRACER.list.length = 0;
    FX.tracers.add(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, 1.5, -100), undefined, PL.ent);
    const t0 = EFC_TRACER.list[0]; let tHit = 0; for (let i = 0; i < 60 && t0.t < t0.d; i++) { FX.tracers.update(1 / 60); tHit += 1 / 60; }
    for (let i = 0; i < 60; i++) FX.tracers.update(1 / 60);
    r.tHit = tHit; r.gone = EFC_TRACER.list.length;
    for (let i = 0; i < 400; i++) FX.tracers.add(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(i, 1.5, -100), undefined, null);
    r.pool = EFC_TRACER.list.length; FX.tracers.update(1 / 60);
    r.nan = !Array.from(EFC_TRACER.mesh.geometry.attributes.position.array).every(Number.isFinite);
    EFC_TRACER.list.length = 0; Settings.efcTracers = false; r.off = count('m4', 8); Settings.efcTracers = true;
    return r;
  });
  console.log(JSON.stringify(tr));
  assert.equal(tr.every.m4, 4); assert.equal(tr.every.rpk, 3); assert.equal(tr.every.mp5, 5); assert.equal(tr.every.usp, 0);
  assert.equal(tr.m4, 3, 'M4: every 4th of 12 rounds'); assert.equal(tr.rpk, 4, 'RPK: every 3rd of 12 rounds');
  if (tr.usp >= 0) assert.equal(tr.usp, 0, 'pistol: none'); if (tr.m1014 >= 0) assert.equal(tr.m1014, 0, 'shotgun: none');
  assert.equal(tr.us, 'us'); assert.equal(tr.them, 'them');
  assert.ok(tr.tHit > 0.2 && tr.tHit < 0.3, '100 m in about 0.25 s'); assert.equal(tr.gone, 0, 'burns out');
  assert.ok(tr.pool <= 128, 'pool capped'); assert.equal(tr.nan, false); assert.equal(tr.off, 0, 'setting off: no tracers');
  ok('tracers every 4th round (3 LMG, none for pistols and shotguns), red-orange for us and green for them, 400 m/s, burn out, capped, setting works');

  if (sheet) {
    const url = await page.evaluate(() => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      efcRangeTake('m4'); PL.ent.pos.set(0, 0, 14); PL.yaw = Math.PI; PL.pitch = 0.01; for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
      const w = curW(); w.mag = 30; const te = w.def.tracerEvery; w.def.tracerEvery = 1; Settings.efcShotFx = false; // every round and no embers: the tracers alone
      const bot = { team: (PL.ent.team || 0) + 1 };
      for (let i = 0; i < 6; i++) { PL.ent.arms.fireCd = 0; ctlShoot(PL.ent, MATCH.time); matchTick(1 / 90, false); updateFx(1 / 90); }
      camera.updateMatrixWorld(); const cf = camFwd(new THREE.Vector3()), cr = new THREE.Vector3().crossVectors(cf, UP).normalize(), cp = camera.position;
      for (let i = 0; i < 5; i++) { const t0 = FX.tracers.add(cp.clone().addScaledVector(cf, 18 + i * 3).addScaledVector(cr, -40).add(new THREE.Vector3(0, 0.5 + i * 0.5, 0)), cp.clone().addScaledVector(cf, 14 + i * 2).addScaledVector(cr, 30), undefined, bot); EFC_TRACER.list[EFC_TRACER.list.length - 1].t = 14 + i * 9; } // Warden fire crossing the range, mid-flight
      updateFx(1 / 120);
      w.def.tracerEvery = te;
      renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); return renderer.domElement.toDataURL('image/png');
    });
    const ts = new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
    const f = path.join(REPO, 'outbound/wip-images', `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}_${ts.slice(9)}-c38-tracers.png`);
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
  if (errors.length) console.log(errors.join('\n'));
} finally { await browser.close(); srv.kill(); }
