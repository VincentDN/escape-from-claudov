/* Fire selector (owner ask, 6 Dec 2026): each weapon's real-world fire modes, the 3-round burst and the mode readout.
   Modes are listed in the order the real selector moves through them; the selector key (B, pad D-pad right) steps to the next.
   A weapon's default is full auto when it has it (the old behaviour), else its first mode. The mode belongs to the weapon slot
   held in this raid (weapon.efcMode), like the safety. Shots are replicated one by one, so the mode itself never goes on the network.
   Weapon ids are the WEAPONS keys (06i-armes.js) and the Partisan rifles (18-efc-partisan-rifles.js); an id missing here falls
   back to the def: bolt, pump, semi and auto, or semi only. Burst exists only on the FAMAS F1 in this build: the UMP, Vector and
   MP5 have burst trigger groups as options, but their standard service groups are semi and auto, which is what we model. */
const EFC_FIRE_MODES = {
  // assault and battle rifles
  m4: ['semi', 'auto'], // M4A1: SAFE, SEMI, AUTO
  ak47: ['auto', 'semi'], // AK lever: safe, auto (middle), semi (bottom)
  scarh: ['semi', 'auto'],
  famas: ['semi', 'burst', 'auto'], // FAMAS F1: semi or auto on the trigger guard, plus the 3-round burst selector behind the magazine
  stg44: ['semi', 'auto'], // push-through selector, E (semi) and D (auto)
  sks: ['semi'],
  ak74m: ['auto', 'semi'], ak15k: ['auto', 'semi'], rpk: ['auto', 'semi'], rpkc: ['auto', 'semi'],
  // low-poly test rifles (18d-efc-glbguns.js)
  vz58a: ['semi', 'auto'], vz58b: ['semi', 'auto'], ia2: ['semi', 'auto'], m4a1lp: ['semi', 'auto'], g3m: ['semi', 'auto'], bren805: ['semi', 'auto'], qhb: ['semi', 'auto'],
  g3: ['semi', 'auto'], // G3A3: S, E, F
  m16: ['semi', 'auto'], // M16A1: SAFE, SEMI, AUTO (burst came with the A2)
  spear: ['semi', 'auto'], spearretro: ['semi', 'auto'],
  mk14: ['semi', 'auto'], // Mk 14 EBR keeps the M14's selector
  bren: ['semi', 'auto'], // R (single) and A (automatic)
  chauchat: ['semi', 'auto'], // C (coup par coup) and M (mitrailleuse)
  // submachine guns
  mp5: ['semi', 'auto'], mp7: ['semi', 'auto'], ump45: ['semi', 'auto'], vector: ['semi', 'auto'],
  pp19: ['auto', 'semi'], // PP-19-01 Vityaz: AK-pattern lever (safe, auto, semi); only present when its sealed file is opened
  ppsh41: ['auto', 'semi'], // selector in front of the trigger
  // precision rifles
  l96: ['bolt'], svd: ['semi'], m82: ['semi'],
  // shotguns
  m1014: ['semi'], rem870: ['pump'], spas12: ['pump'], aa12: ['auto'], // the AA-12 fires full auto only
  // pistols
  m9: ['semi'], usp: ['semi'], deagle: ['semi'], glock18: ['semi', 'auto'],
};
const EFC_FIRE_LABEL = { semi: 'SEMI', burst: 'BURST', auto: 'AUTO', bolt: 'BOLT', pump: 'PUMP' };
const EFC_FIRE_BURST = { n: 3, maxSecs: 2 }; // maxSecs: real-time guard only (slow-mo stretches a burst)

function efcFireModes(def) {
  if (!def) return ['semi'];
  return EFC_FIRE_MODES[def.id] || EFC_FIRE_MODES[def.base?.id] || (def.bolt ? ['bolt'] : def.pump ? ['pump'] : def.auto ? ['semi', 'auto'] : ['semi']);
}
/* The weapon slot's current mode */
function efcFireMode(weapon) {
  const modes = efcFireModes(weapon?.def);
  return modes.includes(weapon?.efcMode) ? weapon.efcMode : modes.includes('auto') ? 'auto' : modes[0];
}
function efcFireModeLabel(weapon) { return EFC_FIRE_LABEL[efcFireMode(weapon)] || 'SEMI'; }
/* Steps the selector; false when the weapon has a single mode */
function efcFireModeNext(weapon) {
  const modes = efcFireModes(weapon.def);
  if (modes.length < 2) return false;
  weapon.efcMode = modes[(modes.indexOf(efcFireMode(weapon)) + 1) % modes.length];
  weapon.efcBurst = null;
  return true;
}

/* Gates the trigger for the mode. Runs after the player's input is built and before ctlWeapon (08-player.js). */
function efcFireModeGate(entity, weapon, input, now) {
  const mode = efcFireMode(weapon);
  if (mode === 'burst') {
    let b = weapon.efcBurst;
    if (!b && input.firePressed && weapon.mag > 0) b = weapon.efcBurst = { mag: weapon.mag, at: now };
    if (b && (weapon.mag > b.mag || b.mag - weapon.mag >= EFC_FIRE_BURST.n || weapon.mag <= 0 || entity.arms.reload || entity.arms.switching > 0 || entity.sprinting || now - b.at > EFC_FIRE_BURST.maxSecs)) b = weapon.efcBurst = null;
    input.fire = !!b; // the burst finishes even if the trigger is let go; holding it fires no more until the next pull
  } else if (mode === 'auto') {
    if (!weapon.def.auto) input.firePressed = input.firePressed || input.fire; // select-fire on a semi-auto template (Mk 14)
  } else input.fire = input.firePressed;
}

/* Bodycam OSD readout, or the plain message when the bodycam HUD is off */
function efcFireModeShow(weapon, changed) {
  if (Settings.efcHudBodycam !== false && typeof EFC_BHUD !== 'undefined' && EFC_BHUD.strip) efcEmit('fire:mode', weapon, changed);
  else hudMsg(efcFireModeLabel(weapon) + (changed ? '' : ' only'), 'ally', 1);
}
