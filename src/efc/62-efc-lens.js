/* C22: bodycam lens, in raids only. One full-screen pass appended after the engine's finalPass works on the finished display
   image: barrel distortion with a fisheye feel, dark soft corners, a little chromatic fringing at the edges and light film
   grain. The barrel pass magnifies the centre by (1 + k), so the world and weapon cameras are zoomed out by the same factor
   (camera.zoom): the centre keeps its scale and stays on the crosshair, only the edges stretch. Aiming down sights eases the
   distortion to 30 % so iron sights read straight. Settings (Video): Bodycam lens on or off, and its strength. Reduced motion:
   the grain stops moving. Menus, the killcam and every other mode never see the pass. All values live in EFC_LENS.
   C22-6 (after the V4R drill): an hard circular mask with black corners and a thin blue rim (Video setting Bodycam
   lens mask, on by default since the owner's ask of 5 Dec), and a camera-turn motion blur along the screen direction of the turn (Bodycam motion blur, on
   by default, always off with reduced motion). */
const EFC_LENS = {
  k: 0.16, // barrel strength at full setting (plan: 0.12 to 0.2)
  adsKeep: 0.3, // share of the distortion kept at full aim
  vigRadius: 0.97, vigSoft: 0.22, vigStrength: 0.55, vigAds: 0.05, // vignette (owner 5 Dec: pushed out to the screen edges), and how much it tightens at full aim
  fringePx: 0.6, // chromatic fringing at the corners, in screen pixels
  grain: 0.035, grainPx: 1.7, grainFps: 24, // BUG-1205-2 film grain: amount, clump size in pixels at 1080p, new pattern per film frame
  maskR: 0.94, maskSoft: 0.025, rim: [0.25, 0.5, 1.0], rimA: 0.55, // C22-6 mask radius (corners = 1), edge and blue rim
  blurK: 0.0012, blurMax: 0.0025, blurMinRate: 4, // C22-6 blur length in screen units per rad/s of turn past blurMinRate, and its cap (owner 5 Dec: 10 %, very fast turns only)
  prev: null, blur: [0, 0],
  pass: null, zoomed: false, last: { k: 0, vig: 0 },
};
Settings.efcLens ??= true;
Settings.efcLensK ??= 1;
// owner, 5 Dec 2026: the round mask is on by default; a setting saved as off before that is turned on once
if (!Settings.efcLensMaskDefault2) { Settings.efcLensMask = true; Settings.efcLensMaskDefault2 = true; }
Settings.efcLensBlur ??= true;

const EFC_LENS_FRAG = `
  uniform sampler2D tDiffuse; uniform vec4 uRS; uniform vec2 uRes;
  uniform float uK, uVigR, uVigS, uVigA, uFringe, uGrain, uGrainPx, uGrainFps, uTime, uMask, uMaskR, uMaskS, uRimA; uniform vec3 uRim; uniform vec2 uBlur;
  varying vec2 vUv;
  ${RS_GLSL}
  vec3 src(vec2 u){ return texture2D(tDiffuse, rsUv(u, uRS)).rgb; }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  // BUG-1205-2 film grain: soft clumps a little over a pixel wide, two sizes, a fresh pattern per film frame (not per display frame)
  float grain(vec2 px){ float fr = floor(uTime * uGrainFps); vec2 o = vec2(hash(vec2(fr, 1.7)), hash(vec2(fr, 9.1))) * 400.0;
    vec2 p = (px + o) / (uGrainPx * max(uRes.y / 1080.0, 0.5)); return (vnoise(p) * 0.62 + vnoise(p * 2.07 + 31.0) * 0.38 - 0.5) * 2.6; }
  void main(){
    vec2 asp = vec2(uRes.x / uRes.y, 1.0), d = vUv - 0.5;
    float r2 = dot(d * asp, d * asp) / dot(0.5 * asp, 0.5 * asp); // 0 at the centre, 1 in the corners
    if (uMask > 0.5 && r2 >= (uMaskR + uMaskS * 0.6) * (uMaskR + uMaskS * 0.6)) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; } // C7: black past the mask, no taps
    vec2 uv = 0.5 + d * (1.0 + uK * r2) / (1.0 + uK); // barrel: corners stay put, the centre is magnified by (1 + k)
    vec2 ca = (uv - 0.5) * r2 * uFringe / (0.5 * uRes);
    vec3 col = vec3(src(uv - ca).r, src(uv).g, src(uv + ca).b);
    if (dot(uBlur, uBlur) > 1e-8) { // camera-turn blur: four more taps along the turn, centre weighted
      col = col * 0.36 + (src(uv + uBlur * 0.5) + src(uv - uBlur * 0.5)) * 0.2 + (src(uv + uBlur) + src(uv - uBlur)) * 0.12;
    }
    float r = sqrt(r2);
    col *= 1.0 - uVigA * smoothstep(uVigR - uVigS, uVigR + uVigS * 0.5, r);
    float lum = dot(col, vec3(0.299, 0.587, 0.114)); // grain sits in the mid-tones and shadows, fades in highlights, no colour noise
    col += grain(gl_FragCoord.xy) * uGrain * (0.35 + 2.6 * lum * (1.0 - lum)) * (1.0 - 0.6 * smoothstep(0.7, 1.0, lum));
    if (uMask > 0.5) { // hard circular lens edge: a thin blue rim, then black
      float e = smoothstep(uMaskR - uMaskS, uMaskR, r);
      col = mix(col, uRim * uRimA, e * (1.0 - smoothstep(uMaskR, uMaskR + uMaskS, r)));
      col *= 1.0 - smoothstep(uMaskR, uMaskR + uMaskS * 0.6, r);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

class EFCLensPass extends THREE.Pass {
  constructor() {
    super();
    this.needsSwap = false; // draws to the screen or the next target itself, like the art lab pass
    const f = (x) => ({ value: x });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: f(null), uRS: RS.u, uRes: f(new THREE.Vector2(1, 1)), uK: f(0), uVigR: f(0.75), uVigS: f(0.45), uVigA: f(0), uFringe: f(0), uGrain: f(0), uGrainPx: f(EFC_LENS.grainPx), uGrainFps: f(EFC_LENS.grainFps), uTime: f(0), uMask: f(0), uMaskR: f(0.94), uMaskS: f(0.025), uRimA: f(0.5), uRim: f(new THREE.Vector3(0.25, 0.5, 1)), uBlur: f(new THREE.Vector2(0, 0)) },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: EFC_LENS_FRAG, depthTest: false, depthWrite: false,
    });
    this.mat.uniforms.uRS = RS.u;
    this.quad = new THREE.FullScreenQuad(this.mat);
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms;
    u.tDiffuse.value = readBuffer.texture;
    renderer.getDrawingBufferSize(u.uRes.value);
    if (!efcLensMotionReduced()) u.uTime.value = (performance.now() / 1000) % 100;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}

/* C7: one media query list kept, not a new one twice a frame */
let efcLensMotionMq;
function efcLensMotionReduced() { if (efcLensMotionMq === undefined) efcLensMotionMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null; return !!efcLensMotionMq && efcLensMotionMq.matches; }

/* Whether the lens applies this frame: raid, live, setting on, not looking through a magnified scope (its own overlay) */
function efcLensWanted() {
  return Settings.efcLens !== false && efcRaidLive() && !(typeof KC !== 'undefined' && KC.active)
    && !(FinalShader.uniforms.uScope && FinalShader.uniforms.uScope.value > 0.5);
}

/* Lens values for a strength setting (0..1) and an aim amount (0..1); pure */
function efcLensValues(strength, ads) {
  const s = clamp(strength, 0, 1), a = clamp(ads, 0, 1);
  return { k: EFC_LENS.k * s * lerp(1, EFC_LENS.adsKeep, a), vig: EFC_LENS.vigStrength * s, vigR: EFC_LENS.vigRadius - EFC_LENS.vigAds * a };
}

function efcLensZoom(k) {
  const z = 1 / (1 + k);
  for (const cam of [camera, vmCamera]) if (Math.abs(cam.zoom - z) > 1e-4) { cam.zoom = z; cam.updateProjectionMatrix(); }
  EFC_LENS.zoomed = k > 0;
}

function efcLensSync() {
  if (typeof composer === 'undefined' || !composer) return;
  const on = efcLensWanted();
  if (on && !EFC_LENS.pass) EFC_LENS.pass = new EFCLensPass();
  const P = EFC_LENS.pass; if (!P) return;
  const ps = composer.passes;
  if (on && ps[ps.length - 1] !== P && !(typeof EFC_ART !== 'undefined' && EFC_ART.active)) { if (ps.includes(P)) composer.removePass(P); composer.addPass(P); }
  P.enabled = on;
  if (!on) { if (EFC_LENS.zoomed) efcLensZoom(0); return; }
  const v = efcLensValues(Settings.efcLensK, typeof VM !== 'undefined' ? VM.ads : 0), u = P.mat.uniforms;
  u.uK.value = v.k; u.uVigA.value = v.vig; u.uVigR.value = v.vigR; u.uVigS.value = EFC_LENS.vigSoft;
  u.uFringe.value = EFC_LENS.fringePx * clamp(Settings.efcLensK, 0, 1); u.uGrain.value = EFC_LENS.grain * clamp(Settings.efcLensK, 0, 1);
  u.uMask.value = Settings.efcLensMask ? 1 : 0; u.uMaskR.value = EFC_LENS.maskR; u.uMaskS.value = EFC_LENS.maskSoft; u.uRimA.value = EFC_LENS.rimA;
  u.uRim.value.set(...EFC_LENS.rim);
  const b = efcLensBlurStep(); u.uBlur.value.set(b[0], b[1]);
  EFC_LENS.last = v;
  efcLensZoom(v.k);
}

/* Blur vector (screen units) from the camera's turn rate since the last sync; zero with reduced motion or the setting off */
function efcLensBlurStep() {
  const now = performance.now() / 1000, yaw = typeof efcFreeLookYaw === 'function' ? efcFreeLookYaw() : PL.yaw, pitch = PL.pitch + (typeof EFC_FREE_LOOK !== 'undefined' && EFC_FREE_LOOK.active ? EFC_FREE_LOOK.pitch : 0), p = EFC_LENS.prev;
  EFC_LENS.prev = { now, yaw, pitch };
  if (!p || Settings.efcLensBlur === false || efcLensMotionReduced()) return (EFC_LENS.blur = [0, 0]);
  const dt = Math.max(now - p.now, 1 / 240);
  if (dt > 0.2) return (EFC_LENS.blur = [0, 0]);
  return (EFC_LENS.blur = efcLensBlurVec((yaw - p.yaw) / dt, (pitch - p.pitch) / dt));
}
/* Pure: turn rates (rad/s) to a blur vector; yaw left (positive) moves the image right */
function efcLensBlurVec(wYaw, wPitch) {
  const w = Math.hypot(wYaw, wPitch), over = w - EFC_LENS.blurMinRate; // only very rapid turns blur
  if (over <= 0) return [0, 0];
  const l = Math.min(EFC_LENS.blurMax, over * EFC_LENS.blurK), sc = l / w;
  return [-wYaw * sc || 0, wPitch * sc || 0];
}

efcOn('tick', efcLensSync);
efcOn('raid:begin', efcLensSync);
/* leaving the raid (summary, menus, death cam): a check four times a second turns the lens and the zoom back off */
setInterval(() => { if (EFC_LENS.pass && EFC_LENS.pass.enabled && !efcLensWanted()) efcLensSync(); }, 250);
