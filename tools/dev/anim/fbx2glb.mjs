/* Mixamo FBX (binary, 30 fps, T-pose, X Bot) to the GLB files that cuire.mjs reads from /anim-source/ (the skeleton and the first clip).
   node tools/dev/anim/fbx2glb.mjs in.fbx out.glb [in2.fbx out2.glb ...]
   Needs a recent three in tools/dev/visual/node_modules or THREE_NM=<path to node_modules/three> (r147's FBXLoader rejects some Mixamo
   files). The content is cut at the top-level NULL record and padded with zeros: three's end-of-content test reads the FBX footer as
   nodes for some file sizes ("Unknown property type"). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const NM = process.env.THREE_NM || path.join(HERE, '../visual/node_modules/three');
globalThis.self = globalThis; globalThis.window = globalThis;
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((a) => { this.result = a; this.onloadend?.(); }); }
  readAsDataURL(b) { b.arrayBuffer().then((a) => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(a).toString('base64'); this.onloadend?.(); }); }
};
const THREE = await import(path.join(NM, 'build/three.module.js'));
const { FBXLoader } = await import(path.join(NM, 'examples/jsm/loaders/FBXLoader.js'));
const { GLTFExporter } = await import(path.join(NM, 'examples/jsm/exporters/GLTFExporter.js'));

/* the binary FBX up to its top-level NULL record, then zeros (null records) up to a 16-byte boundary plus the footer room */
function efcFbxContent(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), ver = dv.getUint32(23, true), big = ver >= 7500, rec = big ? 25 : 13;
  let off = 27;
  for (;;) {
    const end = big ? Number(dv.getBigUint64(off, true)) : dv.getUint32(off, true);
    if (end === 0 || end > b.byteLength) break;
    off = end;
  }
  const size = Math.ceil((off + rec * 8 + 176) / 16) * 16, out = new Uint8Array(size);
  out.set(b.subarray(0, off));
  return out.buffer;
}

const args = process.argv.slice(2);
if (!args.length || args.length % 2) { console.error('usage: node tools/dev/anim/fbx2glb.mjs in.fbx out.glb [...]'); process.exit(2); }
for (let i = 0; i < args.length; i += 2) {
  const g = new FBXLoader().parse(efcFbxContent(fs.readFileSync(args[i])), '');
  g.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial(); });
  const anim = g.animations.slice(0, 1);
  const glb = await new Promise((res, rej) => new GLTFExporter().parse(g, res, rej, { binary: true, animations: anim, onlyVisible: false }));
  fs.mkdirSync(path.dirname(args[i + 1]), { recursive: true });
  fs.writeFileSync(args[i + 1], Buffer.from(glb));
  console.log(path.basename(args[i + 1]).padEnd(30), anim.length ? anim[0].duration.toFixed(3) + ' s' : 'no clip', (glb.byteLength / 1024).toFixed(0) + ' KB');
}
