/* Reloads up close and loud (owner, 5 Dec 2026: "make all the reload animations closer and louder, ASMR quality").
   - Closer: during a reload (magazine, shotgun shells) the gun is pulled toward the lens and up into the middle of the frame,
     on top of the engine's choreography, eased in and out so a shell-by-shell reload does not bounce between shells.
   - Louder: the player's own reload handling sounds play louder, with the close-mic magazine check takes layered on the
     release (c21_m1) and the palm slap (c21_m6) when the realism_body pack is loaded (45-efc-sounds.js asks efcReloadFoley).
   Poses are data: x, y, z in metres (z toward the camera), then pitch, yaw, roll in radians. Settings, Game: "Close-up reloads". */
Settings.efcReloadClose ??= true;
const EFC_RELOAD_CLOSE = {
  pose: [-0.03, 0.03, 0.075, 0.06, 0.05, 0.1], pistol: [-0.02, 0.02, 0.05, 0.04, 0.03, 0.04],
  in: 7, out: 5, // damp rates
  gain: 1.8, // reload handling sounds, about +5 dB
  layers: { magout: ['c21_m1', 0.7], slap: ['c21_m6', 0.85] },
};
const EFC_RELOAD_ACTIONS = new Set(['reload', 'shellStart', 'shell', 'shellEnd']);
const EFC_RELOAD_STATE = { k: 0 };

function efcReloadCloseOn() { return Settings.efcReloadClose !== false; }
function efcReloadActive() { return typeof VM !== 'undefined' && EFC_RELOAD_ACTIONS.has(VM.action); }

/* Offsets [x, y, z, rx, ry, rz] to add to the viewmodel this frame, or null (06-weapons.js) */
function efcVmReloadClose(dt, kind) {
  const R = EFC_RELOAD_STATE, want = efcReloadCloseOn() && efcReloadActive() ? 1 : 0;
  R.k = damp(R.k, want, want > R.k ? EFC_RELOAD_CLOSE.in : EFC_RELOAD_CLOSE.out, dt);
  if (R.k < 0.001) return null;
  const P = kind === 'pistol' ? EFC_RELOAD_CLOSE.pistol : EFC_RELOAD_CLOSE.pose, k = smoothstep(0, 1, R.k);
  return P.map((v) => v * k);
}

/* Gain factor for a player's handling sound (45-efc-sounds.js), and the close-mic layer played with it */
function efcReloadFoley(kind, t) {
  if (!efcReloadCloseOn() || !efcReloadActive()) return 1;
  const L = EFC_RELOAD_CLOSE.layers[kind];
  if (L && AU.ready && sfxReady('realism_body') && SFX.bank.get(L[0])) sfxPlay(L[0], uiOut(L[1]), t, { rate: rand(1.02, 1.1) });
  return EFC_RELOAD_CLOSE.gain;
}
