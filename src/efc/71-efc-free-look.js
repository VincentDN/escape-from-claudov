/* Free-look (owner, 5 Dec 2026; settles realism-pivot decision D4 for free-look): hold Alt in a raid to turn the head
   independently of the weapon and the movement heading, up to 110 degrees each side and 65 degrees up or down. Release Alt
   and the view snaps back to the gun. Shots, the knife and use actions keep going where the gun points (camFwd reads the
   weapon's direction while the head is turned), the crosshair hides, aiming down sights falls back to the hip view, and the
   bodycam compass and motion blur follow the head. Ported from C9-8 on the paused omnimovement branch without its prone and
   dive parts. */
const EFC_FREE_LOOK = { active: false, yaw: 0, pitch: 0, appliedYaw: 0, appliedPitch: 0, appliedRoll: 0, yawLimit: 110 * Math.PI / 180, pitchLimit: 65 * Math.PI / 180 };
const efcFreeLookRelative = new THREE.Quaternion(), efcWeaponViewEuler = new THREE.Euler();

function efcFreeLookKey(event, down) {
  if (event.code !== 'AltLeft' && event.code !== 'AltRight') return false;
  if (MATCH.state === 'playing' && pointerActive() && !CHAT.open) { event.preventDefault(); KEYS[event.code] = down; }
  else if (!down) KEYS[event.code] = false;
  return true;
}

function efcFreeLookHeld() {
  return !!(KEYS.AltLeft || KEYS.AltRight) && efcRaidLive() && pointerActive() && !CHAT.open && !KS.map.open &&
    !PILOT.d && !MECHA_P.me && !efcCall('ui:busy');
}

function efcFreeLookReset() {
  const look = EFC_FREE_LOOK;
  if (look.appliedYaw || look.appliedPitch || look.appliedRoll) { camera.rotation.x -= look.appliedPitch; camera.rotation.y -= look.appliedYaw; camera.rotation.z -= look.appliedRoll; }
  look.active = false; look.yaw = look.pitch = 0; look.appliedYaw = look.appliedPitch = look.appliedRoll = 0;
  if (typeof document !== 'undefined' && $('hud')) $('hud').classList.remove('efc-freelook');
}

/* Mouse deltas (radians) for this frame; true when the head takes them instead of the gun */
function efcFreeLookTick(yaw, pitch) {
  const look = EFC_FREE_LOOK;
  if (look.appliedYaw || look.appliedPitch || look.appliedRoll) { // the controller may read the camera before it is set again
    camera.rotation.x -= look.appliedPitch; camera.rotation.y -= look.appliedYaw; camera.rotation.z -= look.appliedRoll;
    look.appliedYaw = look.appliedPitch = look.appliedRoll = 0;
  }
  if (!efcFreeLookHeld()) { if (look.active || look.yaw || look.pitch) efcFreeLookReset(); return false; }
  if (!look.active) $('hud').classList.add('efc-freelook');
  look.active = true;
  look.yaw = clamp(look.yaw + yaw, -look.yawLimit, look.yawLimit);
  look.pitch = clamp(look.pitch + pitch, -look.pitchLimit, look.pitchLimit);
  look.pitch = clamp(PL.pitch + look.pitch, -1.5, 1.5) - PL.pitch;
  return true;
}

/* After the engine set the camera: turn the head, and keep the weapon camera on the gun's heading */
function efcFreeLookCamera() {
  const look = EFC_FREE_LOOK;
  if (!look.yaw && !look.pitch) return;
  efcWeaponViewEuler.copy(camera.rotation);
  efcFreeLookRelative.setFromEuler(efcWeaponViewEuler).invert();
  camera.rotation.x += look.appliedPitch = look.pitch;
  camera.rotation.y += look.appliedYaw = look.yaw;
  efcFreeLookRelative.multiply(camera.quaternion);
  vmCamera.quaternion.multiply(efcFreeLookRelative);
}

/* The gun's forward direction (where shots go), whatever the head is doing; used by camFwd */
function efcActionForward(out) {
  const { appliedYaw, appliedPitch, appliedRoll } = EFC_FREE_LOOK;
  if (!appliedYaw && !appliedPitch && !appliedRoll) return camera.getWorldDirection(out);
  efcWeaponViewEuler.copy(camera.rotation);
  efcWeaponViewEuler.x -= appliedPitch; efcWeaponViewEuler.y -= appliedYaw; efcWeaponViewEuler.z -= appliedRoll;
  return out.set(0, 0, -1).applyEuler(efcWeaponViewEuler);
}

/* The head's yaw for the compass and the lens blur */
function efcFreeLookYaw() { return PL.yaw + (EFC_FREE_LOOK.active ? EFC_FREE_LOOK.yaw : 0); }

efcOn('raid:begin', efcFreeLookReset);
efcOn('raid:over', efcFreeLookReset);
efcOn('ui:init', () => {
  const st = document.createElement('style');
  st.textContent = '#hud.efc-freelook #xhair { visibility: hidden; }';
  document.head.appendChild(st);
});
