// FPS quality render (BD-24, owner 7 Dec 2026): the fixed review render of a gun from the player's view, plus a plain side view.
// Flat neutral background, the game's own viewmodel camera and lights, hip and aimed pose, lens, grain, HUD and compass off (only the
// viewmodel scene is drawn), headless and without audio. Reference: docs/weapons/2026-12-07-fps-quality-render-reference.jpg.
// Usage: node tools/dev/efc/gun-fps-render.mjs <gun ids comma-separated> [out dir] [--side] [--size=1920x1080]
//   Writes <out>/<id>-hip.png and <id>-aim.png (and <id>-side.png with --side). Default out dir: outbound/wip-images/.
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), pos = args.filter((a) => !a.startsWith('--'));
const ids = (pos[0] || 'rpk').split(',');
const outDir = pos[1] || path.join(REPO, 'outbound/wip-images');
const [W, H] = (flags.find((f) => f.startsWith('--size='))?.slice(7) || '1920x1080').split('x').map(Number);
const side = flags.includes('--side'), only = flags.includes('--side-only');
fs.mkdirSync(outDir, { recursive: true });
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'high', efcLens: false } });
const save = (name, url) => { const f = path.join(outDir, name); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f); };
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  // guns from files (18c-efc-pp19.js, 18c-efc-rpk-custom.js, 18d-efc-glbguns.js) load after the page: wait until each has baked or failed
  await page.waitForFunction(() => (typeof EFC_GLBGUN === 'undefined' || Object.keys(EFC_GLBGUNS).every((id) => !EFC_GLBGUN.urls[EFC_GLBGUNS[id].file] || ['ready', 'failed'].includes(EFC_GLBGUN.state[id])))
    && (typeof EFC_PP19 === 'undefined' || EFC_PP19.state !== 'loading') && (typeof EFC_RPKC_GLB === 'undefined' || EFC_RPKC_GLB.state !== 'loading'), null, { timeout: 120000, polling: 300 });
  for (const id of ids) {
    if (!only) for (const ads of [0, 1]) {
      const url = await page.evaluate(([id, ads]) => {
        for (const e of entities) if (!e.isPlayer) e.off = true;
        Settings.efcLens = false;
        PL.pitch = 0.52; // head pitched up about 30 degrees, as in the reference
        vmEquip(WEAPONS[id]); VM.lower = 0; VM.lowerTarget = 0;
        const s = { ads: !!ads, sprint: false, speed: 0, grounded: true, crouch: false, empty: false, lat: 0, fwd: 0, fire: false, wall: 0, slide: 0 };
        for (let i = 0; i < 120; i++) { VM.ads = ads; updateViewmodel(1 / 60, s); }
        // flat background: the world is hidden for this frame, only the arms and gun are drawn through the normal render chain
        const hidden = scene.children.filter((o) => o.visible && !o.isLight); hidden.forEach((o) => { o.visible = false; });
        const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color(0x8c9094); scene.fog = null;
        renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
        const out = renderer.domElement.toDataURL('image/png');
        hidden.forEach((o) => { o.visible = true; }); scene.background = bg; scene.fog = fog;
        return out;
      }, [id, ads]);
      save(`${id}-${ads ? 'aim' : 'hip'}.png`, url);
    }
    if (side || only) {
      const url = await page.evaluate(([id]) => { // the gun alone from its right side, muzzle to the right, the same light for every gun
        const info = buildGunModel(id), sc = new THREE.Scene(), g = info.group;
        sc.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4640, 1.1));
        const sun = new THREE.DirectionalLight(0xfff4e6, 2.2); sun.position.set(2, 3, 1.2); sc.add(sun);
        const fill = new THREE.DirectionalLight(0xcfd8ff, 0.7); fill.position.set(1, -0.5, -2); sc.add(fill);
        sc.environment = vmScene.environment;
        sc.add(g); g.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
        const aspect = innerWidth / innerHeight, half = Math.max(sz.z / aspect, sz.y) * 0.56;
        const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.01, 10);
        cam.position.set(c.x + 2, c.y, c.z); cam.lookAt(c); cam.updateMatrixWorld();
        renderer.setRenderTarget(null); renderer.autoClear = true; renderer.setClearColor(0x8c9094, 1);
        const tm = renderer.toneMapping, enc = renderer.outputEncoding; // the side view skips the post chain: ACES and sRGB here
        renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.render(sc, cam);
        renderer.toneMapping = tm; renderer.outputEncoding = enc;
        sc.remove(g);
        let tris = 0; g.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
        console.log(id, 'triangles', tris);
        return renderer.domElement.toDataURL('image/png');
      }, [id]);
      save(`${id}-side.png`, url);
    }
  }
  if (errors.length) console.log(errors.join('\n'));
} finally { await browser.close(); }
