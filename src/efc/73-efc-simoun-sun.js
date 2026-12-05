/* BUG-1205-3 (owner, 5 Dec 2026): Simoun raids keep the original sunny Riposte afternoon. The engine's sandstorm cycle (a storm every
   4 minutes, 02yl-simoun.js SM_STORM) turned long raids foggy, so a raid pins the storm level to 0 (SMS.force) and hands it back to the
   engine when the raid ends. The light haze of ATMO_SIMOUN stays. Every client does the same, so bots and players see equally far. */
const EFC_SIMOUN_SUN = { storm: false }; // true brings the engine's sandstorm cycle back in raids
function efcSimounSunApply(raid) {
  if (typeof SMS === 'undefined') return;
  SMS.force = raid && !EFC_SIMOUN_SUN.storm ? 0 : null;
  SMS.s = -1; // apply on the next frame
}
efcOn('raid:begin', () => efcSimounSunApply(true));
efcOn('raid:over', () => efcSimounSunApply(false));
