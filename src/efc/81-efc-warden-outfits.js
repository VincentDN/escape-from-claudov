/* Two more Warden outfits and the raid outfit rotation (owner ask, 6 December 2026: the cloaked Ghillie becomes the Marksman, so the
   normal Warden rotation needs more variety). Both are procedural like the engine's outfits (06ga-tenues.js): same skeleton, clips and
   hit volumes, light or dark tone by relation to the player, ally and enemy bands, heavy build (76-efc-bulk-body.js).
   - Sentry: garrison rifleman in olive four-colour camo, painted olive helmet, bare face and dark glasses, a manpack radio on the back
     with a tall whip antenna and a handset clipped to the left shoulder strap.
   - Harbour Guard: port patrol in cold urban greys, black plate carrier, knit watch cap with a turned cuff (the band goes round the
     cuff), khaki face scarf and dark glasses, respirator canister on the left hip.
   Rotation: in a raid, every normal Warden (not a scavenger, not the Marksman or Shield Warden, not one in Ghillie) gets an outfit from
   EFC_WARDEN_OUTFITS by its place in the roster, so a raid shows all four looks evenly. The host decides; the outfit id travels in
   the usual state packet (sk, 09c-net.js), so guests see the same. Bots only: they are not in the player's Outfits screen. */
EFC.cfg.wardenOutfits = true; // false: Wardens keep the engine's outfit-by-weapon rule

/* Watch cap: a rounder knit dome than the skull (the head shape made it peak), from the crown down to the brow, over the tops of the
   ears and low at the nape, with a thicker turned-up cuff. Head frame, same proportions as the helmet shell (soldierHelmet). */
const EFC_BEANIE = { c: [0, 0.012, 0.006], r: [0.086, 0.112, 0.112] };
function efcBeanieRimY(ph) { const a = Math.abs(ph); return a < 1 ? lerp(0.034, 0.018, smoothstep(0, 1, a)) : lerp(0.018, -0.012, smoothstep(1.2, 2.6, a)); }
function efcBeaniePt(ph, f, grow, out) {
  const [cx, cy, cz] = EFC_BEANIE.c, [rx, ry, rz] = EFC_BEANIE.r, th = f * Math.acos(clamp((efcBeanieRimY(ph) - cy) / ry, -1, 1));
  return out.set(cx + Math.sin(th) * Math.sin(ph) * (rx + grow), cy + Math.cos(th) * (ry + grow), cz - Math.sin(th) * Math.cos(ph) * (rz + grow));
}
function efcBeanie(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), v = new V3(), C = G.beanie, CUFF = G.beanie.clone().multiplyScalar(0.8);
  skinSurf(B, hi ? 32 : 12, hi ? 10 : 4, (u, vv, o) => {
    const ph = (u - 0.5) * TAU, cuff = vv > 0.74;
    efcBeaniePt(ph, vv, cuff ? 0.006 * smoothstep(0.74, 0.8, vv) : 0, v).applyMatrix4(hm);
    o.x = v.x; o.y = v.y; o.z = v.z; o.w = SB.HEA; o.col = cuff ? CUFF : C;
    const t = atlasUV('glove', 0.5 + ph / TAU * 0.7, vv * 0.5); o.U = t[0]; o.V = t[1];
  }, { out: true });
}
/* Recognition band round the cap's cuff (in place of the helmet band, skinTags) */
function efcBeanieTag(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], WH = new THREE.Color(1, 1, 1), seg = hi ? 28 : 16, S = [], c = new V3(...EFC_BEANIE.c).applyMatrix4(hm);
  for (let i = 0; i <= seg; i++) S.push(efcBeaniePt((i / seg - 0.5) * TAU, 0.88, 0.009, new V3()).applyMatrix4(hm));
  gBand(B, S, 0.022, 0.004, (p) => p.clone().sub(c), SB.HEA, WH, () => GEAR_TILE.tag, 4);
}

/* Sentry: manpack radio, whip and blade antennas, handset on the left shoulder strap */
function efcSentryModel(B, skin, hi) {
  const G = skinGear(skin), CH = SB.CHE, web = (u, v) => atlasUV('web', u, v);
  gBox(B, 0.235, 0.3, 0.1, 0.016, gMat(0, 1.25, 0.205, -0.07), CH, G.radio, web, -0.5, hi ? 2 : 0); // pouch
  gBox(B, 0.19, 0.075, 0.075, 0.01, gMat(0, 1.405, 0.215, -0.07), CH, G.handset, 'poly'); // set top, out of the pouch
  if (hi) for (const x of [-0.05, -0.02, 0.03]) gCyl(B, 0.011, 0.011, 0.016, 8, gMat(x, 1.447, 0.212), CH, G.poly, 'rub'); // knobs
  gBox(B, 0.2, 0.025, 0.11, 0.006, gMat(0, 1.12, 0.21, -0.07), CH, G.belt, 'nyl'); // bottom strap
  // whip antenna, gently bent back, and a short blade
  const whip = [[0.065, 1.44, 0.225], [0.07, 1.62, 0.245], [0.076, 1.8, 0.27], [0.082, 1.96, 0.3], [0.088, 2.08, 0.335]].map(([x, y, z]) => new V3(x, y, z));
  gBand(B, whip, hi ? 0.007 : 0.01, hi ? 0.007 : 0.01, () => new V3(1, 0, 0), CH, G.handset, () => GEAR_TILE.rub, hi ? 6 : 3);
  gBox(B, 0.024, 0.15, 0.01, 0.004, gMat(-0.065, 1.51, 0.222, -0.1), CH, G.handset, 'rub');
  // handset clipped high on the left front strap, its coiled cord running round to the pack
  gBox(B, 0.038, 0.095, 0.03, 0.01, gMat(-0.105, 1.395, -0.142, 0.35, 0, 0.12), CH, G.handset, 'poly');
  if (hi) {
    const cord = [[-0.11, 1.345, -0.15], [-0.15, 1.3, -0.11], [-0.18, 1.29, -0.02], [-0.17, 1.31, 0.09], [-0.11, 1.34, 0.18]].map(([x, y, z]) => new V3(x, y, z));
    gBand(B, cord, 0.009, 0.009, (p) => new V3(p.x, 0, p.z).normalize(), (p) => torsoW(p), G.handset, () => GEAR_TILE.rub, 8);
  }
}
/* Harbour Guard: watch cap, respirator canister pouch on the left hip */
function efcHarbourModel(B, skin, hi) {
  const G = skinGear(skin);
  efcBeanie(B, skin, hi);
  gCyl(B, 0.047, 0.047, 0.1, hi ? 14 : 6, gMat(-0.165, 0.95, -0.06, 0, 0, 0.08), SB.PEL, G.pouch, 'nyl');
  if (hi) gCyl(B, 0.049, 0.049, 0.018, 14, gMat(-0.169, 1.0, -0.06, 0, 0, 0.08), SB.PEL, G.poly, 'rub'); // lid
}

Object.assign(SKINS, {
  sentry: {
    name: 'Sentry', role: 'Garrison rifleman, radio', seed: 1207, sym: 'L', efcBot: true,
    camo: { style: 'poly', base: '#5d6042', soft: ['#666a4b', '#53573a', '#606446'], mid: ['#3c472b', '#6e5738', '#26261f'], n: [55, 44, 30], branch: ['#2b2c24'], hi: '#aaa886' },
    gear: { vest: '#58593d', pouch: '#5f5e43', helm: '#575c3d', glove: '#3a3a31', boot: '#3d3830', sole: '#1e1c1a', belt: '#4a4a36', poly: '#2b2c27', cup: '#3a3b31', knee: '#55553c',
      knit: '#3a3a31', lens: '#141719', patch: '#4a4a36', symc: '#d2cdb4', radio: '#56573c', handset: '#202120' },
    parts: { helmet: 'paint', face: true, pouches: 'ar' },
    tone: [[1.1, 1.1, 1.05], [0.47, 0.47, 0.47]], model: efcSentryModel,
  },
  harbour: {
    name: 'Harbour Guard', role: 'Port patrol, close quarters', seed: 1311, sym: 'X', efcBot: true,
    camo: { style: 'poly', base: '#56595d', soft: ['#5e6165', '#4d5054', '#5a5d62'], mid: ['#3b3e42', '#7a7d81', '#26282b'], n: [52, 44, 28], branch: ['#1c1d20'], hi: '#9a9da1' },
    gear: { vest: '#2a2b2d', pouch: '#3a3c3e', glove: '#222325', boot: '#28282a', sole: '#141415', belt: '#2e2f31', poly: '#1c1d1f', cup: '#2a2b2d', knee: '#3a3c3e',
      knit: '#2c2e31', mask: '#7a7262', lens: '#0c0e10', patch: '#2e2f31', symc: '#c6c9cc', beanie: '#3b4140' },
    parts: { mask: 'fab', pouches: 'smg', pack: true, antenna: true },
    tone: [[1.16, 1.16, 1.17], [0.5, 0.5, 0.52]], model: efcHarbourModel, tagHead: efcBeanieTag,
  },
});
for (const id of ['sentry', 'harbour']) SKINS[id].bulk = EFC_BULK_HEAVY;
/* C36 plates (45g-efc-pain.js): plate hits each normal Warden outfit takes before its plate breaks (vest or chest rig = plates) */
for (const [id, n] of Object.entries({ assault: 4, smg: 3, sentry: 3, harbour: 4 })) if (SKINS[id]) SKINS[id].plates = n;

/* Normal Warden outfits, in roster order */
const EFC_WARDEN_OUTFITS = ['assault', 'sentry', 'smg', 'harbour'];
/* Outfits a Warden keeps: the Ghillie (Marksman) and the scavengers' Breach poncho */
const EFC_WARDEN_KEEP = ['sniper']; // (the Marksman, tempest, sets efcMarksman in its own later scav:assign listener, 82-efc-marksman.js)
function efcWardenOutfitFor(b, k) {
  if (!EFC.cfg.wardenOutfits || !b || b.isPlayer || b.isRemote || b.efcOff || b.squad !== 'w') return null;
  if (b.efcScav || b.efcMarksman || b.efcShield || EFC_WARDEN_KEEP.includes(b.skin)) return null;
  return EFC_WARDEN_OUTFITS[k % EFC_WARDEN_OUTFITS.length];
}
/* After the Warden roster is dealt (end of efcWardenAssign, host and solo): hand out the outfits. A random start each raid, so the same
   name does not always wear the same outfit. */
function efcWardenDress() {
  if (!efcRaidMode() || !efcIsHost()) return;
  let k = Math.floor(Math.random() * EFC_WARDEN_OUTFITS.length);
  for (const b of entities) {
    const s = efcWardenOutfitFor(b, k); if (!s) continue;
    k++;
    if (b.skin === s) continue;
    b.skin = s; if (b.model) soldierLook(b.model, s, skinRel(b));
  }
}
efcOn('scav:assign', () => efcWardenDress());
