/* C25-4: the player's muzzle flash after the V4R drill (docs/v4r-drill/measurements.md): small and brief, read mostly as
   light. In live raids the engine's rosette is drawn at about half size (a bit more for loud guns) for two frames
   (0.033 s), the viewmodel light is stronger, the world gets a short warm-white pulse on nearby walls and ground, and a few
   short side jets spit out of the muzzle. Settings, Video: "V4R muzzle flash".
   C25-7 (V4R FX drill): V4R's flash is a warm orange-gold glow, not a white star, so the rosette is tinted warm (tint) while on,
   and the world pulse is warmer. */
Settings.efcFlashV4R ??= true;
const EFC_FLASH = { scale: 0.5, loudScale: 0.62, dur: 0.033, vmLight: 1.8, world: [5, 11, 0.045, 0xffc078], jets: [3, 6], tint: [2.4, 1.45, 0.6], tint0: null };

function efcFlashOn() { return Settings.efcFlashV4R !== false && efcRaidLive(); }

/* Called from vmKick (through efcVmKick) after the engine set its flash */
function efcFlashKick(def) {
  const T = EFC_FLASH, on = efcFlashOn();
  if (VM.flashM) { T.tint0 ??= VM.flashM[0].color.clone(); for (const m of VM.flashM) if (on) m.color.setRGB(...T.tint); else m.color.copy(T.tint0); }
  if (!on || def.silent) return;
  const k = def.loud ? EFC_FLASH.loudScale : EFC_FLASH.scale;
  VM.flash.scale.multiplyScalar(k);
  VM.flashT = VM.flashT0 = EFC_FLASH.dur;
  vmFlash.intensity *= EFC_FLASH.vmLight;
}

/* Called from efcShotFx with the muzzle position and the aim direction */
function efcFlashWorld(m, f, def) {
  if (!efcFlashOn() || def.silent) return;
  const [i, d, t, c] = EFC_FLASH.world;
  flashLight(m, i, d, t, c);
  const side = new THREE.Vector3(-f.z, 0, f.x).normalize();
  for (let j = Math.round(rand(EFC_FLASH.jets[0], EFC_FLASH.jets[1])); j > 0; j--) {
    const s = (Math.random() < 0.5 ? -1 : 1) * rand(6, 12);
    efcStreak(m.x, m.y, m.z, side.x * s + f.x * 4, rand(-1, 2), side.z * s + f.z * 4, rand(0.04, 0.09), 0, 0.3, 2); // golden embers (C25-7)
  }
}
