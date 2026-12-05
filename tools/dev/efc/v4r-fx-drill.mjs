// V4R FX drill (C25-7): renders the player's hip fire at a bare range wall in the same beats as the V4R reference frames
// (shot frame, mid burst, long burst, 0.5 s after) and writes the four tiles as PNGs to a folder (default /tmp/v4r-fx-drill),
// so they can be laid next to the demo's frames (kept outside the repo) and scored. Run after python3 build.py:
// node tools/dev/efc/v4r-fx-drill.mjs [outDir] [weaponKey]
import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const OUT = process.argv[2] || '/tmp/v4r-fx-drill', WKEY = process.argv[3] || '';
const W = 728, H = 409;
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, settings: { map: 'claudov', mode: 'raid', quality: 'medium' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const info = await page.evaluate((wkey) => {
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    const keys = efcRangeWeaponKeys();
    const pick = wkey || keys.find((k) => /m4|ar15|m16|hk416/i.test(k)) || keys.find((k) => WEAPONS[k].auto && WEAPONS[k].cat !== 'pistol') || keys[0];
    efcRangeTake(pick);
    for (let k = 0; k < 40; k++) matchTick(1 / 30, false);
    // face the bare long wall opposite the table (x = -EFC_RANGE_W) from 6 m, a little turned and up the wall like the demo's frames
    const e = PL.ent; e.pos.set(-EFC_RANGE_W + 3.2, e.pos.y, 20);
    // the demo's wall is dark board-formed concrete; ours is pale, so a dark panel goes over it to judge the effects on the same tone
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(40, 4.6), new THREE.MeshBasicMaterial({ color: 0x2c2c2b }));
    pan.position.set(-EFC_RANGE_W + 0.03, 2.3, 20); pan.rotation.y = Math.PI / 2; scene.add(pan);
    PL.efcDrill = { pos: e.pos.toArray(), yaw: Math.PI / 2 + 0.3 };
    return { pick, W: EFC_RANGE_W };
  }, WKEY);
  const beat = (o) => page.evaluate((o) => {
    const e = PL.ent, D = PL.efcDrill; e.vel.set(0, 0, 0); e.health = 100;
    e.pos.fromArray(D.pos); PL.yaw = e.yaw = D.yaw; PL.pitch = e.pitch = 0.06; PL.vrollP = 0;
    const w = armsW(e); w.mag = 40;
    const step = () => { matchTick(1 / 60, false); updateFx(1 / 60); };
    for (let i = 0; i < o.rounds; i++) { e.arms.fireCd = 0; ctlShoot(e, MATCH.time); for (let k = 0; k < (i < o.rounds - 1 ? 5 : o.last); k++) step(); }
    for (let t = 0; t < o.after; t += 1 / 60) step();
    renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
    return renderer.domElement.toDataURL('image/png');
  }, o);
  const settle = () => page.evaluate(() => { for (let t = 0; t < 3; t += 1 / 30) { matchTick(1 / 30, false); updateFx(1 / 30); } });
  const beats = { clean: { rounds: 0, last: 0, after: 0 }, shot: { rounds: 1, last: 1, after: 0 }, mid: { rounds: 6, last: 1, after: 0 },
    long: { rounds: 15, last: 1, after: 0 }, after: { rounds: 15, last: 1, after: 0.5 } };
  for (const [name, o] of Object.entries(beats)) {
    await settle();
    const url = await beat(o);
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(JSON.stringify({ ...info, out: OUT, errors }));
} finally { await browser.close(); }
