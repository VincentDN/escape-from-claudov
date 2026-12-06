/* First-person clip baker (route B of docs/research/fps-anim-packs): reads a GLB with first-person arms, a gun bone and clips,
   and writes, for every frame of every clip, what Claudov's procedural arms need instead of bones:
     L, R: wrist position and hand frame (our convention: -z toward the fingers, +y back of the hand, thumb on x * side),
           flex angles [base, middle, tip] for index, middle, ring and pinky, and knuckle span;
     mag:  magazine bone position and rotation;
     gun:  the gun bone in the rig's root space (the camera, for a first-person rig), for the weapon's own motion;
   all in the gun's frame, scaled to metres from the forearm length (Claudov's forearm is 0.33 m).
   node tools/dev/anim/fpclip-bake.mjs in.glb out.json [rig]
   rig: 'rigify' (Blender metarig: hand.L, f_index.01.L, thumb.01.L, gun, magazine) or 'ue5' (UE5 Mannequin arms: hand_l,
   index_01_l, thumb_01_l; gun = ik_hand_gun, mag = a bone you name with FPCLIP_MAG). The ue5 map is untested.
   Needs three (any recent build): THREE_NM=<path to node_modules/three>, default tools/dev/visual/node_modules/three.
   Inputs and outputs are third-party animation: keep them in /anim-source (gitignored), never commit them in plain form. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const NM = process.env.THREE_NM || path.join(HERE, '../visual/node_modules/three');
const THREE = await import(path.join(NM, 'build/three.module.js'));

const RIGS = {
  rigify: {
    hand: (s) => `hand.${s}`, fore: (s) => `forearm.${s}`, thumb: (s) => `thumb.01.${s}`,
    finger: (f, k, s) => (k === 4 ? `f_${f}.03.${s}_end` : `f_${f}.0${k}.${s}`), fingers: ['index', 'middle', 'ring', 'pinky'],
    gun: 'gun', mag: 'magazine', sides: { L: 'L', R: 'R' }, gunFwd: [0, -1, 0], gunUp: [0, 0, 1],
  },
  just: { // "Animated FPS M4A4" by JUST (Sketchfab): Sketchfab-suffixed names (Hand.R_06), gun bone Base, magazine Mag
    hand: (s) => `Hand.${s}`, fore: (s) => `LowerArm.${s}`, thumb: (s) => `Thumb_0.${s}`,
    finger: (f, k, s) => { const F = f[0].toUpperCase() + f.slice(1); return k === 4 ? `${F}_2.${s}_end` : `${F}_${k - 1}.${s}`; }, fingers: ['index', 'middle', 'ring', 'pinky'],
    gun: 'Base', mag: 'Mag', sides: { L: 'L', R: 'R' }, gunFwd: (process.env.FPCLIP_FWD || '0,1,0').split(',').map(Number), gunUp: (process.env.FPCLIP_UP || '0,0,1').split(',').map(Number),
  },
  ue5: {
    hand: (s) => `hand_${s}`, fore: (s) => `lowerarm_${s}`, thumb: (s) => `thumb_01_${s}`,
    finger: (f, k, s) => (k === 4 ? `${f}_03_${s}` : `${f}_0${k}_${s}`), fingers: ['index', 'middle', 'ring', 'pinky'],
    gun: 'ik_hand_gun', mag: process.env.FPCLIP_MAG || 'Magazine', sides: { L: 'l', R: 'r' }, tipFromLast: true, gunFwd: [1, 0, 0], gunUp: [0, 0, 1], // ue5 gun axes: a guess, check on the first file
  },
};

/* ---------- minimal GLB reader: nodes, rest TRS, animation channels ---------- */
function readGlb(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jl).toString('utf8'));
  const binAt = 20 + jl + 8, bin = b.subarray(binAt, binAt + b.readUInt32LE(20 + jl));
  const SIZE = { SCALAR: 1, VEC3: 3, VEC4: 4 };
  const acc = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], n = SIZE[a.type];
    if (a.componentType !== 5126) throw new Error('only float accessors are supported');
    const off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * 4, out = new Float32Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) out[k * n + j] = bin.readFloatLE(off + k * stride + j * 4);
    return { arr: out, n };
  };
  return { json, acc };
}

const [inp, outp, rigName = 'rigify'] = process.argv.slice(2);
if (!inp || !outp) { console.error('usage: fpclip-bake.mjs in.glb out.json [rigify|ue5]'); process.exit(1); }
const RIG = RIGS[rigName], { json, acc } = readGlb(inp), N = json.nodes;
const parent = new Array(N.length).fill(-1);
N.forEach((n, i) => (n.children || []).forEach((c) => (parent[c] = i)));
const byName = (s) => { let i = N.findIndex((n) => n.name === s); if (i < 0) i = N.findIndex((n) => n.name && n.name.startsWith(s + '_') && /^\d+$/.test(n.name.slice(s.length + 1))); if (i < 0) throw new Error('no node ' + s); return i; };
const rest = N.map((n) => ({ t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] }));

function sample(s, t) {
  const I = s.I.arr, O = s.O.arr, k = s.O.n;
  let j = 0; while (j < I.length - 1 && I[j + 1] <= t) j++;
  if (j >= I.length - 1 || t <= I[0]) { const e = t <= I[0] ? 0 : I.length - 1; return Array.from(O.subarray(e * k, e * k + k)); }
  const u = (t - I[j]) / (I[j + 1] - I[j]), a = O.subarray(j * k, j * k + k), b = O.subarray((j + 1) * k, (j + 2) * k);
  if (k === 4) { const q = new THREE.Quaternion(...a).slerp(new THREE.Quaternion(...b), u); return [q.x, q.y, q.z, q.w]; }
  return Array.from(a, (x, m) => x + (b[m] - x) * u);
}
const anims = (json.animations || []).map((a) => {
  const samplers = a.samplers.map((s) => ({ I: acc(s.input), O: acc(s.output) }));
  const channels = a.channels.map((c) => ({ node: c.target.node, path: c.target.path, s: samplers[c.sampler] }));
  const dur = Math.max(...samplers.map((s) => s.I.arr[s.I.arr.length - 1]));
  const keys = Math.max(...samplers.map((s) => s.I.arr.length));
  return { name: a.name, channels, dur, fps: Math.round((keys - 1) / dur) || 30 };
});
function worlds(anim, t) {
  const L = rest.map((r) => ({ t: r.t, r: r.r, s: r.s }));
  if (anim) for (const c of anim.channels) { const v = sample(c.s, t); if (c.path === 'translation') L[c.node].t = v; else if (c.path === 'rotation') L[c.node].r = v; else if (c.path === 'scale') L[c.node].s = v; }
  const W = new Array(N.length);
  const get = (i) => W[i] || (W[i] = (() => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...L[i].t), new THREE.Quaternion(...L[i].r), new THREE.Vector3(...L[i].s));
    return parent[i] < 0 ? m : get(parent[i]).clone().multiply(m);
  })());
  N.forEach((_, i) => get(i));
  return W;
}
const P = (m) => new THREE.Vector3().setFromMatrixPosition(m);
const r4 = (v) => Array.from(v, (x) => +x.toFixed(4));
/* gun frame without its scale (rigs often scale the gun bone), then metres */
function gunInv(m, K) { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return new THREE.Matrix4().makeScale(K, K, K).multiply(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)).invert()); }

function handFrame(W, gi, S) {
  const s = RIG.sides[S], side = S === 'L' ? 1 : -1, at = (name) => P(W[byName(name)]).applyMatrix4(gi);
  const wrist = at(RIG.hand(s)), kn = (f) => at(RIG.finger(f, 1, s));
  const mid = kn('middle'), ik = kn('index'), pk = kn('pinky'), th = at(RIG.thumb(s));
  const z = wrist.clone().sub(mid).normalize();
  let y = new THREE.Vector3().crossVectors(ik.clone().sub(pk), z).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  if (x.dot(th.clone().sub(wrist)) * side < 0) { y.negate(); x.negate(); }
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const f = {};
  for (const name of RIG.fingers) {
    const p = [1, 2, 3, 4].map((k) => at(RIG.finger(name, k, s)));
    if (RIG.tipFromLast) p[3] = p[2].clone().add(p[2].clone().sub(p[1]).multiplyScalar(0.8)); // UE5 has no tip bone
    const d = [0, 1, 2].map((k) => p[k + 1].clone().sub(p[k]).normalize());
    // signed flex: positive when the segment turns toward the palm (around the hand's x axis)
    const ang = (a, b) => { const v = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))); return a.clone().cross(b).dot(x) <= 0 ? v : -v; };
    f[name] = [ang(z.clone().negate(), d[0]), ang(d[0], d[1]), ang(d[1], d[2])].map((v) => +v.toFixed(3));
  }
  return { w: r4(wrist.toArray()), q: r4(q.toArray()), f, span: +ik.distanceTo(pk).toFixed(4) };
}

const W0 = worlds(null, 0), fore = P(W0[byName(RIG.fore(RIG.sides.R))]).distanceTo(P(W0[byName(RIG.hand(RIG.sides.R))])), K = 0.33 / fore;
const GUN = byName(RIG.gun), MAG = (() => { try { return byName(RIG.mag); } catch { return -1; } })();
const out = { source: path.basename(inp), rig: rigName, scale: +K.toFixed(5), gunFwd: RIG.gunFwd, gunUp: RIG.gunUp, clips: {} };
for (const a of anims) {
  const frames = [];
  for (let k = 0; k * (1 / a.fps) <= a.dur + 1e-6; k++) {
    const t = k / a.fps, W = worlds(a, t), gi = gunInv(W[GUN], K), fr = { L: handFrame(W, gi, 'L'), R: handFrame(W, gi, 'R') };
    { const p = new THREE.Vector3(), q = new THREE.Quaternion(); W[GUN].decompose(p, q, new THREE.Vector3()); fr.gun = { p: r4(p.multiplyScalar(K).toArray()), q: r4(q.toArray()) }; }
    if (MAG >= 0) { const m = gi.clone().multiply(W[MAG]), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); fr.mag = { p: r4(p.toArray()), q: r4(q.toArray()) }; }
    frames.push(fr);
  }
  out.clips[a.name] = { fps: a.fps, dur: +a.dur.toFixed(3), frames };
}
fs.writeFileSync(outp, JSON.stringify(out));
console.log(`${out.source}: scale ${out.scale}, ` + Object.entries(out.clips).map(([k, c]) => `${k} ${c.frames.length}f @${c.fps}`).join(', '));
