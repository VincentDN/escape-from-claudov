// C4 Marksman screenshot: the player's view of the rooftop Marksman aiming (scope glint on), from a ground spot at about `dist` metres.
// node tools/dev/efc/marksman-shot.mjs out.png [dist]   Renders real frames: slow with software GL.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo } from './harness.mjs';

const out = path.resolve(process.argv[2] || 'marksman.png'), want = Number(process.argv[3] || 45), any = process.argv[4] === 'any'; // any: the spot may be off the ground (another roof)
const { browser, page, errors } = await openGame({ w: 1280, h: 720, settings: { map: 'claudov', minutes: 60, quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const info = await page.evaluate(([want, any]) => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false); // the raid places its inserts and hands out the posts again
    const m = entities.find((e) => e.efcMarksman), me = PL.ent, eye = entEye(m, new V3());
    for (const e of entities) if (e !== m && !e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    let spot = null, bd = 1e9;
    for (let i = 0; i < NAV.count; i += 2) {
      if (!any && (NAV.comp[i] !== NAV.mainComp || NAV.ny[i] - gy0(NAV.nx[i], NAV.nz[i]) > 0.5)) continue;
      const dx = NAV.nx[i] - m.pos.x, dz = NAV.nz[i] - m.pos.z, d = Math.hypot(dx, dz);
      if (Math.abs(angDiff(m.efcMk.yaw0, Math.atan2(-dx, -dz))) > 0.6 || Math.abs(d - want) > bd) continue;
      if (lineClear(eye, new V3(NAV.nx[i], NAV.ny[i] + 1.5, NAV.nz[i])) && lineClear(new V3(NAV.nx[i], NAV.ny[i] + 1.6, NAV.nz[i]), new V3(m.pos.x, m.pos.y + 0.5, m.pos.z))) { bd = Math.abs(d - want); spot = [NAV.nx[i], NAV.ny[i], NAV.nz[i]]; }
    }
    if (entities.find((e) => e.efcMarksman) !== m) return { error: 'Marksman changed' };
    EFC.cfg.mkAim = 999; // he keeps aiming for the picture
    for (let i = 0; i < 30 * 25 && !m.efcMkGlint; i++) { me.pos.set(spot[0], spot[1], spot[2]); me.health = 100; me.efcGrace = { on: false }; matchTick(1 / 30, false); }
    for (let i = 0; i < 30; i++) { me.pos.set(spot[0], spot[1], spot[2]); matchTick(1 / 30, false); }
    const d = new V3().subVectors(entEye(m, new V3()), entEye(me, new V3()));
    PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    matchTick(1 / 30, false);
    $('msg').className = 'msg'; HUD.msgT = 0;
    renderFrame(0); renderFrame(0);
    const hs = entEye(m, new V3()).project(camera); return { vis: m.model.root.visible, crouch: +m.crouchAmt.toFixed(2), lod: m.model.lod && m.model.lod.level, rootPos: m.model.root.position.toArray().map((v) => +v.toFixed(1)), scr: [+hs.x.toFixed(2), +hs.y.toFixed(2)], spot, mpos: m.pos.toArray().map((v) => +v.toFixed(1)), glint: m.efcMkGlint, dist: +d.length().toFixed(1), level: +efcMkGlintLevel(m, camera.position).toFixed(2), state: m.efcMk.state };
  }, [want, any]);
  mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, timeout: 300000 });
  console.log('marksman shot', out, info, errors.length ? errors : '');
} finally { await browser.close(); }
