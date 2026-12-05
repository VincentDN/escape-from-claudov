/* C22: bodycam lens, in raids only. One full-screen pass appended after the engine's finalPass works on the finished display
   image: barrel distortion with a fisheye feel, dark soft corners, a little chromatic fringing at the edges and light sensor
   grain. The barrel pass magnifies the centre by (1 + k), so the world and weapon cameras are zoomed out by the same factor
   (camera.zoom): the centre keeps its scale and stays on the crosshair, only the edges stretch. Aiming down sights eases the
   distortion to 30 % so iron sights read straight. Settings (Video): Bodycam lens on or off, and its strength. Reduced motion:
   the grain stops moving. Menus, the killcam and every other mode never see the pass. All values live in EFC_LENS. */
const EFC_LENS = {
  k: 0.16, // barrel strength at full setting (plan: 0.12 to 0.2)
  adsKeep: 0.3, // share of the distortion kept at full aim
  vigRadius: 0.75, vigSoft: 0.45, vigStrength: 0.55, vigAds: 0.08, // vignette, and how much it tightens at full aim
  fringePx: 0.6, // chromatic fringing at the corners, in screen pixels
  grain: 0.035,
  pass: null, zoomed: false, last: { k: 0, vig: 0 },
};
Settings.efcLens ??= true;
Settings.efcLensK ??= 1;

const EFC_LENS_FRAG = `
  uniform sampler2D tDiffuse; uniform vec4 uRS; uniform vec2 uRes;
  uniform float uK, uVigR, uVigS, uVigA, uFringe, uGrain, uTime;
  varying vec2 vUv;
  ${RS_GLSL}
  vec3 src(vec2 u){ return texture2D(tDiffuse, rsUv(u, uRS)).rgb; }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec2 asp = vec2(uRes.x / uRes.y, 1.0), d = vUv - 0.5;
    float r2 = dot(d * asp, d * asp) / dot(0.5 * asp, 0.5 * asp); // 0 at the centre, 1 in the corners
    vec2 uv = 0.5 + d * (1.0 + uK * r2) / (1.0 + uK); // barrel: corners stay put, the centre is magnified by (1 + k)
    vec2 ca = (uv - 0.5) * r2 * uFringe / (0.5 * uRes);
    vec3 col = vec3(src(uv - ca).r, src(uv).g, src(uv + ca).b);
    float r = sqrt(r2);
    col *= 1.0 - uVigA * smoothstep(uVigR - uVigS, uVigR + uVigS * 0.5, r);
    col += (hash(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
    gl_FragColor = vec4(col, 1.0);
  }`;

class EFCLensPass extends THREE.Pass {
  constructor() {
    super();
    this.needsSwap = false; // draws to the screen or the next target itself, like the art lab pass
    const f = (x) => ({ value: x });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: f(null), uRS: RS.u, uRes: f(new THREE.Vector2(1, 1)), uK: f(0), uVigR: f(0.75), uVigS: f(0.45), uVigA: f(0), uFringe: f(0), uGrain: f(0), uTime: f(0) },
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

function efcLensMotionReduced() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }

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
  EFC_LENS.last = v;
  efcLensZoom(v.k);
}

efcOn('tick', efcLensSync);
efcOn('raid:begin', efcLensSync);
/* leaving the raid (summary, menus, death cam): a check four times a second turns the lens and the zoom back off */
setInterval(() => { if (EFC_LENS.pass && EFC_LENS.pass.enabled && !efcLensWanted()) efcLensSync(); }, 250);
