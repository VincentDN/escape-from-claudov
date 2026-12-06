/* SPAS-12 (owner, 6 Dec 2026: "add two shotguns ... the Remington and the SPAS12 - spas is more rare, remington would be a basic
   weapon"). The Remington 870 already exists; the SPAS-12 is a new pump shotgun built on it: eight shells, a slightly harder hit, a
   quarter of the loot weight of other shotguns (lootW, read by 24-efc-loot-tables.js). In first person it shows its own pack
   (80-efc-fppack.js); elsewhere (third person, the range table, no pack) it uses the Remington's procedural model. */
{
  const base = WEAPONS.rem870;
  const def = {
    ...base, id: 'spas12', key: 'spas12', model: 'spas12', name: 'SPAS-12', unlock: undefined, mass: 4.4, lootW: 0.25,
    mag: 8, reserve: 32, dmg: base.dmg.map((v) => Math.round(v * 1.08)), spread: [0.068, 0.048],
    stats: { ...base.stats, dmg: 1, acc: 0.36, mob: 0.66 },
    desc: 'Italian combat shotgun, rare. Eight shells and a heavy pump; hits harder than the 870 at close range.',
  };
  def.base = def; def.att = []; def.camo = null; def.slots = base.slots.slice();
  WEAPONS.spas12 = def;
  if (typeof WEAPON_ID_BY_NAME !== 'undefined') WEAPON_ID_BY_NAME[def.name] = 'spas12';
  defineGun('spas12', 'shotgun', (c) => GUN_MODELS.rem870.build(c));
}
