/* Packs clips baked by fpclip-bake.mjs into a src/efc data file for 79-efc-fpclips.js: one flat array per clip, 52 numbers a
   frame: right hand [wrist xyz, frame quaternion xyzw, flex index/middle/ring/pinky x3], left hand (same 19), magazine
   [xyz, xyzw], gun bone in rig space [xyz, xyzw]. Only clips whose licence allows redistribution may be packed in plain form
   (the CC BY AK-47 below does, with credit); paid packs go through the sealed route instead.
   node tools/dev/anim/fpclip-pack.mjs baked.json out.js CONST_NAME "credit line" clip[:fps] [clip[:fps] ...] */
import fs from 'node:fs';
const [inp, outp, name, credit, ...specs] = process.argv.slice(2);
const B = JSON.parse(fs.readFileSync(inp, 'utf8'));
const r = (v) => Math.round(v * 1000) / 1000;
const hand = (h) => [...h.w, ...h.q, ...h.f.index, ...h.f.middle, ...h.f.ring, ...h.f.pinky].map(r);
const out = { credit, gunFwd: B.gunFwd, gunUp: B.gunUp, clips: {} };
for (const s of specs) {
  const [clip, fpsArg] = s.split(':'), C = B.clips[clip], fps = +fpsArg || C.fps, step = C.fps / fps, d = [];
  for (let k = 0; k < C.frames.length; k += step) { const f = C.frames[Math.round(k)]; d.push(...hand(f.R), ...hand(f.L), ...[...f.mag.p, ...f.mag.q, ...f.gun.p, ...f.gun.q].map(r)); }
  out.clips[clip] = { fps, n: d.length / 52, d };
}
fs.writeFileSync(outp, `/* ${credit}\n   Baked by tools/dev/anim/fpclip-bake.mjs and fpclip-pack.mjs (generated: do not edit). Read by 79-efc-fpclips.js. */\n` +
  `const ${name} = ${JSON.stringify(out)};\n`);
console.log(outp, (fs.statSync(outp).size / 1024).toFixed(0) + ' KB', Object.entries(out.clips).map(([k, c]) => `${k} ${c.n}f@${c.fps}`).join(', '));
