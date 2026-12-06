/* Weighty close-mic inventory foley (pack inventory_foley, ElevenLabs takes 6 Dec 2026): pick, place, equip, turn by item class and weight.
   Owner, 6 Dec 2026: moving items in the hideout, inventory and stash should sound like real kit in a backpack, as close and weighty as
   the workbench rifle turn. 45-efc-sounds.js decides when an inventory cue plays (gaps, mix); this file picks the recorded bank for
   the item and scales it by weight. Banks invf_<class>_<action> (tools/sfx/inventory_foley.py); without them the old handling cues play. */
const EFC_INVF = { pack: 'inventory_foley', asked: false, voice: null };
/* Weight (kg) each class was recorded at: heavier than this plays lower and louder, lighter plays higher and softer */
const EFC_INVF_REF = { rifle: 3.6, short: 1.4, mag: 0.5, part: 0.4, ammo: 0.5, med: 0.3, fabric: 1.5, plate: 7, metal: 1.8, small: 0.3 };
const EFC_INVF_GAIN = { pick: 0.7, place: 0.8, equip: 0.8, turn: 0.45 }; // the workbench turn plays at 0.22 to 0.44 of a similar level
/* 45-efc-sounds.js inventory keys -> recorded action ('split' places part of a stack; unequip puts the item back in the bag) */
const EFC_INVF_ACTION = { pickup: 'pick', inv_take: 'pick', inv_drop: 'place', inv_split: 'place', inv_unequip: 'place', inv_equip: 'equip', inv_rotate: 'turn' };

function efcInvFoleyClass(def) {
  if (!def) return null;
  switch (def.kind) {
    case 'weapon': return def.weapon?.short ? 'short' : 'rifle';
    case 'attachment': return (typeof ATT !== 'undefined' && ATT[def.part?.key]?.slot === 'mag') || /magazine/i.test(def.name) ? 'mag' : 'part';
    case 'ammo': return 'ammo';
    case 'med': return 'med';
    case 'pack': return 'fabric';
    case 'armor': return (def.armor?.tier || 1) <= 1 ? 'fabric' : 'plate';
    default: return (def.w || 0) >= 0.8 ? 'metal' : 'small';
  }
}
/* The recorded bank for this inventory key and item, or null (equip falls back to place for classes with no equip takes) */
function efcInvFoleyBank(key, item) {
  const act = EFC_INVF_ACTION[key];
  if (!act || typeof sfxHas !== 'function') return null;
  if (act === 'turn') return sfxHas('invf_turn') ? 'invf_turn' : null;
  const cls = item && efcInvFoleyClass(efcItemDef(item.id));
  if (!cls) return null;
  for (const a of act === 'equip' ? ['equip', 'place'] : [act]) if (sfxHas('invf_' + cls + '_' + a)) return 'invf_' + cls + '_' + a;
  return null;
}
/* Rate and gain from the moved weight against the class reference (a full stack of rounds is heavier than one) */
function efcInvFoleyWeight(item) {
  const def = item && efcItemDef(item.id), cls = efcInvFoleyClass(def);
  if (!def || !cls) return { rate: 1, gain: 1 };
  const ratio = Math.max(0.05, (def.w || 0.1) * (item.n || 1)) / EFC_INVF_REF[cls], l = Math.log2(ratio);
  return { rate: Math.min(1.12, Math.max(0.88, 1 - 0.05 * l)), gain: Math.min(1.25, Math.max(0.7, 1 + 0.12 * l)) };
}
/* Plays bank into out at t. A new cue fades the last one out, so quick drags stay crisp instead of piling up. */
function efcInvFoleyPlay(bank, key, item, out, t) {
  const act = EFC_INVF_ACTION[key], w = efcInvFoleyWeight(item);
  const rate = w.rate * rand(0.97, 1.03), gain = EFC_INVF_GAIN[act] * w.gain * Math.pow(10, rand(-1, 1) / 20);
  if (EFC_INVF.voice) sfxFadeOut(EFC_INVF.voice, t, 0.03);
  const v = sfxPlay(bank, out, t, { gain, rate });
  EFC_INVF.voice = v;
  if (v && EFC_SND.log) EFC_SND.log.push({ kind: key, id: bank, t, e: v.e, rate });
  return !!v;
}
/* The item a change between two inventory snapshots (efcSndInvSnap) moved: { id } or null */
function efcInvFoleyMoved(a, b) {
  if (!a || !b) return null;
  for (const k of new Set(Object.keys(a.slots).concat(Object.keys(b.slots)))) {
    if (b.slots[k] && b.slots[k] !== a.slots[k]) return { id: b.slots[k] };
    if (a.slots[k] && !b.slots[k]) return { id: a.slots[k] };
  }
  for (const [id, n] of a.bag) if ((b.bag.get(id) || 0) < n) return { id, n: n - (b.bag.get(id) || 0) };
  return null;
}
function efcInvFoleyLoad() {
  if (EFC_INVF.asked || typeof AU === 'undefined' || !AU.ready || !SFX_PACKS[EFC_INVF.pack]) return;
  EFC_INVF.asked = true;
  sfxLoad(EFC_INVF.pack);
}
efcOn('tick', efcInvFoleyLoad);
efcOn('raid:begin', efcInvFoleyLoad);
efcOn('workbench:open', efcInvFoleyLoad);
efcOn('ui:panel', efcInvFoleyLoad);
