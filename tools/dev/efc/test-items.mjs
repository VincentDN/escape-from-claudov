// ITEMS package tests: catalogue, inventory, stash, loot and vitals in a node vm with stubs, then one check in the real game page.
// node tools/dev/efc/test-items.mjs        (NO_BROWSER=1 skips the game-page check)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const FILES = ['00-efc-core.js', '20-efc-items.js', '21-efc-inventory.js', '22-efc-stash.js', '23-efc-vitals.js', '24-efc-loot-tables.js', '25-efc-grid.js'];
let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.error('FAIL ' + msg); } };
const near = (a, b) => Math.abs(a - b) < 1e-9;

const W = (cat, mag, reserve, name) => ({ name, cat, fam: cat === 'ar' ? 'rifle' : cat, mag, reserve, stats: { dmg: 0.5 } });
function makeCtx(store) {
  const ls = store || new Map();
  const ctx = {
    console, JSON, Math, Object, Array, Number, Set, Map,
    localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) },
    WEAPONS: { m4: W('ar', 30, 150, 'M4A1'), mp5: W('smg', 30, 180, 'MP5'), l96: W('sniper', 5, 25, 'L96A1'), m1014: W('shotgun', 8, 32, 'M1014'),
      m9: W('pistol', 15, 60, 'M9'), ak47: W('ar', 30, 120, 'AK-47'), usp: W('pistol', 12, 60, 'USP .45'), sks: W('ar', 10, 30, 'SKS'), aa12: Object.assign(W('shotgun', 8, 48, 'AA-12'), { fam: 'rifle' }) },
    MATCH: { mode: 'raid', state: 'playing', online: false },
    PL: { ent: { health: 100, alive: true } },
    msgs: [], puts: [],
  };
  ctx.hudMsg = (t) => ctx.msgs.push(t);
  vm.createContext(ctx);
  const src = FILES.map((f) => fs.readFileSync(path.join(REPO, 'src/efc', f), 'utf8')).join('\n')
    + '\nglobalThis.EFC = EFC; globalThis.call = efcCall; globalThis.emit = efcEmit; globalThis.filter = efcFilter; globalThis.provide = efcProvide; globalThis.rngOf = efcRng;';
  vm.runInContext(src, ctx, { filename: 'efc-items-bundle.js' });
  ctx.provide('world:put', (id, item) => ctx.puts.push([id, item]));
  return { ctx, ls };
}

/* ---------- catalogue ---------- */
{
  const { ctx } = makeCtx(), all = ctx.call('item:all');
  ok(all.length === Object.keys(ctx.WEAPONS).length + 26, 'catalogue size ' + all.length); // 18 engine weapons + 26 = 44 in the game
  ok(new Set(all.map((d) => d.id)).size === all.length, 'unique ids');
  for (const k of Object.keys(ctx.WEAPONS)) ok(ctx.call('item:def', 'w_' + k) && ctx.call('item:def', 'w_' + k).name === ctx.WEAPONS[k].name, 'weapon item w_' + k);
  ok(ctx.call('item:def', 'w_aa12').weapon.fam === 'shotgun', 'AA-12 fires shotgun shells');
  ok(all.filter((d) => d.kind === 'armor').map((d) => d.armor.cut).join() === '0.2,0.35,0.5', 'armour cuts');
  ok(all.filter((d) => d.kind === 'pack').map((d) => d.pack.cap).join() === '8,14,22', 'pack caps');
  ok(ctx.call('item:def', 'med_bandage').med.heal === 25 && ctx.call('item:def', 'med_kit').med.time === 4.5, 'med items');
  ok(all.filter((d) => d.kind === 'loot').length >= 12, 'valuables');
  ok(['rifle', 'smg', 'sniper', 'shotgun', 'pistol'].every((f) => all.some((d) => d.kind === 'ammo' && d.ammo.fam === f && d.stack > 1)), 'ammo per family, stackable');
  ok(all.every((d) => d.w > 0 && d.value > 0 && d.name), 'weights, values and names');
}

/* ---------- grid geometry ---------- */
{
  const { ctx } = makeCtx(), C = ctx.call;
  const rifle = { id: 'w_mp5', n: 1 }, ammo = { id: 'ammo_rifle', n: 40 };
  const base = C('grid:new', 5, 3);
  const one = C('grid:place', base, rifle, 0, 0);
  ok(one.entries.length === 1 && base.entries.length === 0, 'placement is immutable');
  ok(C('grid:place', one, ammo, 4, 1) === null, 'overlap refused');
  ok(C('grid:move', one, 0, 1, 0) === null, 'right edge refused');
  ok(C('grid:move', one, 0, 0, 0, true) === null, 'rotation cannot cross bottom edge');
  const tall = C('grid:import', C('grid:new', 2, 5), [rifle]);
  ok(tall.entries[0].rotated, 'imports rotate if needed');
  ok(C('grid:container', 'pack', 'pack_s').cols === 4 && C('grid:container', 'pockets').rows === 3, 'container dimensions');
  const withAmmo = C('grid:add', one, ammo);
  const fullStack = C('grid:add', withAmmo, ammo);
  ok(fullStack.entries[1].item.n === 60 && fullStack.entries[2].item.n === 20, 'stacks fill before allocating a new cell');
  const split = C('grid:split', fullStack, 1, 10, 4, 2);
  ok(split.entries[1].item.n === 50 && split.entries.at(-1).item.n === 10, 'split consumes from source and places new stack');
  ok(C('grid:split', fullStack, 1, 10, 0, 0) === null && fullStack.entries[1].item.n === 60, 'failed split keeps source unchanged');
  ok(C('grid:split', fullStack, 1, 60, 4, 2) === null && C('grid:take', fullStack, 1, 61) === null, 'invalid counts refused');
  const taken = C('grid:take', split, 1, 5);
  ok(taken.item.n === 5 && taken.grid.entries[1].item.n === 45, 'partial take');
  ok(C('grid:add', C('grid:place', C('grid:new', 1, 1), ammo, 0, 0), ammo) === null, 'overflow cannot partially merge');
  for (const def of C('item:all')) {
    ok(C('grid:import', C('grid:container', 'drop'), [{ id: def.id, n: 1 }]), 'drop fits ' + def.id);
  }
}

/* ---------- legacy stash migration ---------- */
{
  const key = 'efc_stash_v1';
  const original = { v: 1, items: [{ id: 'loot_wrench', n: 1 }], freeKit: true,
    loadout: { slots: { primary: { id: 'w_mp5', n: 1, mag: 9, res: 13 } }, bag: [{ id: 'armor_t3', n: 1 }, { id: 'ammo_rifle', n: 20 }] } };
  const ls = new Map([[key, JSON.stringify(original)]]);
  const first = makeCtx(ls).ctx.call('stash:get');
  const saved = ls.get(key), migrated = JSON.parse(saved);
  ok(first.v === 2 && first.freeKit && first.loadout.slots.sidearm.mag === 9 && first.loadout.slots.sidearm.res === 13 && !first.loadout.slots.primary, 'v1 migration preserves preference and weapon ammo (an MP5 saved as primary moves to the short rifle slot)');
  ok(first.items.some(it => it.id === 'armor_t3') && first.items.some(it => it.id === 'ammo_rifle'), 'migration banks overflow without deleting paid gear');
  ok(migrated.grids.stash[0].entries.length === first.items.length && migrated.grids.loadout.pockets.entries.length === first.loadout.bag.length, 'v2 storage includes layouts');
  const second = makeCtx(ls).ctx.call('stash:get');
  ok(JSON.stringify(first) === JSON.stringify(second) && ls.get(key) === saved, 'reloading v2 does not migrate again');
}

/* ---------- inventory ---------- */
{
  const { ctx } = makeCtx(), C = ctx.call;
  const inv = C('inv:new');
  ok(C('inv:cap', inv) === 8 && C('inv:weight', inv) === 0, 'empty inventory');
  // stacking
  ok(C('inv:add', inv, { id: 'ammo_rifle', n: 50 }) && C('inv:add', inv, { id: 'ammo_rifle', n: 30 }), 'add ammo');
  ok(inv.bag.length === 2 && inv.bag[0].n === 60 && inv.bag[1].n === 20, 'stacks fill to 60 then split');
  ok(C('inv:add', inv, { id: 'ammo_rifle', n: 10 }) && inv.bag.length === 2 && inv.bag[1].n === 30, 'stack first');
  // no shared references
  const src = { id: 'loot_wrench', n: 1 }; C('inv:add', inv, src); src.n = 99;
  ok(inv.bag[inv.bag.length - 1].n === 1, 'item copied on add');
  // auto-equip
  ok(C('inv:add', inv, { id: 'w_m4', n: 1 }) && inv.slots.primary.id === 'w_m4' && inv.slots.primary.mag === 30 && inv.slots.primary.res === 75, 'rifle to primary with default mag/res');
  ok(C('inv:add', inv, { id: 'w_m9', n: 1 }) && inv.slots.sidearm.id === 'w_m9', 'pistol to sidearm');
  ok(C('inv:add', inv, { id: 'armor_t2', n: 1 }) && inv.slots.armor.id === 'armor_t2', 'armour auto-equipped');
  ok(C('inv:add', inv, { id: 'w_ak47', n: 1 }) && inv.bag.some((i) => i.id === 'w_ak47'), 'second rifle to bag');
  // weight limit (bag base 8 kg)
  const w0 = C('inv:weight', inv);
  ok(!C('inv:add', inv, { id: 'armor_t3', n: 1 }) && near(C('inv:weight', inv), w0), 'over the limit refused, nothing changed');
  ok(!C('inv:add', inv, { id: 'nope', n: 1 }), 'unknown item refused');
  ok(C('inv:add', inv, { id: 'pack_l', n: 1 }) && C('inv:cap', inv) === 30, 'pack equipped raises the cap');
  ok(C('inv:add', inv, { id: 'armor_t3', n: 1 }), 'now it fits');
  // equip swap
  const ai = inv.bag.findIndex((i) => i.id === 'w_ak47');
  ok(C('inv:equip', inv, ai) && inv.slots.primary.id === 'w_ak47' && inv.bag[ai].id === 'w_m4', 'equip swaps into the same bag index');
  ok(!C('inv:equip', inv, 0), 'ammo cannot be equipped');
  // unequip and the pack rule
  ok(!C('inv:unequip', inv, 'pack'), 'pack removal refused when the bag would be over the limit');
  const t3 = inv.bag.findIndex((i) => i.id === 'armor_t3');
  ok(C('inv:remove', inv, t3).id === 'armor_t3', 'remove whole entry');
  ok(C('inv:unequip', inv, 'armor') && !inv.slots.armor && inv.bag.some((i) => i.id === 'armor_t2'), 'unequip armour to bag');
  // remove part of a stack
  const part = C('inv:remove', inv, 0, 15);
  ok(part.n === 15 && inv.bag[0].n === 45, 'remove part of a stack');
  ok(C('inv:remove', inv, 99) === null && C('inv:remove', inv, 0, 0) === null, 'bad remove gives null');
  // value, all, weapons
  ok(C('inv:all', inv).length === 3 + inv.bag.length, 'inv:all includes slots');
  ok(C('inv:value', inv) > 0, 'value');
  ok(JSON.stringify(C('inv:weapons', inv)) === '["ak47","m9"]', 'inv:weapons ' + JSON.stringify(C('inv:weapons', inv)));
  const wi = C('inv:weaponItems', inv); ok(wi[0] === inv.slots.primary && wi[1].id === 'w_m9', 'weaponItems are the live slot items');
  const e2 = C('inv:new'); C('inv:add', e2, { id: 'w_usp', n: 1 });
  ok(JSON.stringify(C('inv:weapons', e2)) === '["usp"]' && C('inv:weaponItems', e2)[0] === null, 'empty primary omitted');
  // equip into an empty slot and an unequip over the limit
  const e3 = C('inv:new'); e3.slots.armor = { id: 'armor_t3', n: 1 };
  ok(!C('inv:unequip', e3, 'armor'), 'unequip over the limit refused');
  // loot:give
  ctx.EFC.inv = C('inv:new'); let changed = 0; ctx.EFC.hooks['inv:changed'] = [() => changed++];
  ctx.emit('loot:give', { id: 'loot_chrono', n: 1 }, 'c1');
  ok(ctx.EFC.inv.bag[0].id === 'loot_chrono' && changed === 1, 'loot:give adds');
  ctx.emit('loot:give', { id: 'armor_t3', n: 1 }, 'c1'); // auto-equips (slot empty)
  ctx.emit('loot:give', { id: 'armor_t3', n: 1 }, 'c2'); // 9 kg: does not fit
  ok(ctx.puts.length === 1 && ctx.puts[0][0] === 'c2' && ctx.msgs.length === 1 && changed === 3, 'loot:give puts back when full and tells the player');
}

/* ---------- stash ---------- */
{
  const { ctx, ls } = makeCtx(), C = ctx.call;
  const st = C('stash:get');
  const ws = (l) => l.filter((i) => i.id.startsWith('w_'));
  ok(ws(st.items).length + ws(C('inv:all', st.loadout)).length === 4, 'starter: four weapons');
  ok(st.loadout.slots.primary && st.loadout.slots.sidearm && st.loadout.slots.armor.id === 'armor_t1' && st.loadout.slots.pack.id === 'pack_s', 'starter loadout equipped');
  ok(st.items.some((i) => i.id === 'med_kit') && C('inv:all', st.loadout).some((i) => i.id === 'med_bandage'), 'starter meds');
  st.items.length = 0; ok(C('stash:get').items.length > 0, 'stash:get returns a copy');
  // moves
  ok(C('stash:toStash', 'armor') && !C('stash:get').loadout.slots.armor, 'slot to stash');
  const ai = C('stash:get').items.findIndex((i) => i.id === 'armor_t1');
  ok(C('stash:toLoadout', ai) && C('stash:get').loadout.slots.armor.id === 'armor_t1', 'stash to loadout equips');
  ok(JSON.parse(ls.get('efc_stash_v1')).loadout.slots.armor.id === 'armor_t1', 'saved after each move');
  ok(!C('stash:toLoadout', 999) && !C('stash:toStash', 'nope'), 'bad moves refused');
  // kit / commit: extracted keeps everything
  const kit = C('raid:kit');
  ok(kit.slots.primary && C('inv:all', C('stash:get').loadout).length === 0, 'kit taken out of the stash');
  ok(JSON.parse(ls.get('efc_stash_v1')).loadout.bag.length === 0, 'kit removal saved');
  kit.slots.primary.mag = 3; C('inv:add', kit, { id: 'loot_dispatch', n: 1 });
  const before = C('stash:get').items.length;
  C('raid:commit', 'extracted', kit);
  const after = C('stash:get');
  ok(after.items.some((i) => i.id === 'loot_dispatch') && after.items.some((i) => i.id === 'w_ak47' && i.mag === 3) && after.items.length > before, 'extracted: items banked with their rounds');
  ok(C('inv:all', after.loadout).length === 0, 'loadout empty after commit');
  // dead loses everything
  const i2 = after.items.findIndex((i) => i.id === 'w_ak47'); C('stash:toLoadout', i2);
  const n2 = C('stash:get').items.length, kit2 = C('raid:kit');
  ok(kit2.slots.primary.id === 'w_ak47', 'kit carries the chosen rifle');
  C('raid:commit', 'dead', kit2);
  ok(C('stash:get').items.length === n2 && !C('stash:get').items.some((i) => i.id === 'w_ak47'), 'dead: kit lost');
  // free kit (P6), forced: stash and loadout hold no weapon
  const isFreeKit = (k, C2) => k.slots.primary && k.slots.primary.id === 'w_sks' && k.slots.primary.free === true && k.slots.primary.mag === 10
    && k.slots.primary.res === 30 && !k.slots.sidearm && !k.slots.armor && !k.slots.pack && k.bag.length === 0 && C2('inv:all', k).every((i) => i.free === true);
  const empty = new Map([['efc_stash_v1', JSON.stringify({ v: 1, items: [{ id: 'loot_wrench', n: 1 }], loadout: { slots: {}, bag: [] } })]]);
  const B = makeCtx(empty).ctx;
  ok(B.call('stash:get').fallback === true && B.call('stash:get').freeNext === true, 'fallback flagged when no weapon is owned, free kit next');
  const fk = B.call('raid:kit');
  ok(isFreeKit(fk, B.call) && B.call('inv:weapons', fk).length === 1, 'auto-switch: an unarmed player gets the free kit (SKS, 10 + 30 rounds, all free)');
  B.call('inv:add', fk, { id: 'loot_dispatch', n: 1 }); B.call('inv:add', fk, { id: 'w_mp5', n: 1 });
  B.call('raid:commit', 'extracted', fk);
  const Bs = B.call('stash:get');
  ok(!Bs.items.some((i) => i.free || i.id === 'w_sks'), 'free kit never banked');
  ok(Bs.items.some((i) => i.id === 'loot_dispatch') && Bs.items.some((i) => i.id === 'w_mp5' && !i.free), 'loot of a free raid banked');
  // free kit by choice: the stored loadout stays untouched, extracted or dead
  {
    const F = makeCtx().ctx, Cf = F.call, lo0 = JSON.stringify(Cf('stash:get').loadout), n0 = Cf('stash:get').items.length;
    ok(Cf('stash:get').freeKit === false && Cf('stash:get').freeNext === false, 'own loadout by default');
    ok(Cf('stash:setFreeKit', true) && Cf('stash:get').freeKit === true && Cf('stash:get').freeNext === true, 'choice stored');
    ok(makeCtx(new Map([['efc_stash_v1', F.localStorage.getItem('efc_stash_v1')]])).ctx.call('stash:get').freeKit === true, 'choice remembered across loads');
    const k1 = Cf('raid:kit');
    ok(isFreeKit(k1, Cf), 'stored flag: raid:kit gives the free kit');
    ok(JSON.stringify(Cf('stash:get').loadout) === lo0, 'loadout untouched while the free kit is out');
    Cf('raid:commit', 'dead', k1);
    ok(JSON.stringify(Cf('stash:get').loadout) === lo0 && Cf('stash:get').items.length === n0, 'dead with the free kit: loadout and stash untouched');
    const k2 = Cf('raid:kit'); Cf('inv:add', k2, { id: 'loot_chrono', n: 1 }); Cf('raid:commit', 'extracted', k2);
    const s2 = Cf('stash:get');
    ok(JSON.stringify(s2.loadout) === lo0 && s2.items.some((i) => i.id === 'loot_chrono') && !s2.items.some((i) => i.id === 'w_sks'), 'extracted with the free kit: loot kept, SKS not banked, loadout untouched');
    const k3 = Cf('raid:kit', { free: false });
    ok(k3.slots.primary && k3.slots.primary.id === 'w_ak47' && !k3.slots.primary.free && Cf('inv:all', Cf('stash:get').loadout).length === 0, 'option free: false overrides the flag: own loadout taken out');
    Cf('raid:commit', 'dead', k3);
    ok(isFreeKit(Cf('raid:kit', true), Cf), 'bare boolean option');
  }
  // a bag weapon is equipped rather than adding the free pistol
  const bagW = new Map([['efc_stash_v1', JSON.stringify({ v: 1, items: [], loadout: { slots: {}, bag: [{ id: 'w_mp5', n: 1 }] } })]]);
  const bk = makeCtx(bagW).ctx.call('raid:kit');
  ok(bk.slots.sidearm && bk.slots.sidearm.id === 'w_mp5' && !bk.slots.primary, 'bag weapon equipped for the raid (an SMG: short rifle slot)');
  { const inv = makeCtx(new Map()).ctx.call('inv:new'), C2 = makeCtx(new Map()).ctx.call;
    ok(C2('slot:accepts', 'sidearm', 'w_mp5') && C2('slot:accepts', 'sidearm', 'w_m1014') && !C2('slot:accepts', 'primary', 'w_mp5') && C2('slot:accepts', 'primary', 'w_m4') && !C2('slot:accepts', 'sidearm', 'w_m4'), 'long rifle and short rifle slots: SMGs, shotguns and pistols short');
    ok(C2('slot:label', 'primary') === 'Long rifle' && C2('slot:label', 'sidearm') === 'Short rifle', 'slot labels'); void inv; }
  // corrupt storage
  for (const bad of ['{not json', 'null', '[]', '{"v":2}', '{"v":1,"items":"x"}', JSON.stringify({ v: 1, items: [null, 5, { id: 'zzz' }, { id: 'ammo_smg', n: 'many' }], loadout: { slots: { primary: { id: 'w_m9' }, armor: 7 }, bag: 'x' } })]) {
    let threw = false, s;
    try { s = makeCtx(new Map([['efc_stash_v1', bad]])).ctx.call('stash:get'); } catch (e) { threw = true; }
    ok(!threw && s && Array.isArray(s.items) && s.loadout && Array.isArray(s.loadout.bag), 'corrupt storage recovered: ' + bad.slice(0, 30));
    if (bad.includes('zzz')) ok(s.items.length === 1 && s.items[0].n === 1 && !s.loadout.slots.primary, 'invalid entries dropped, pistol not kept in primary');
  }
  const partial = makeCtx(), P = partial.ctx.call;
  const initial = P('stash:get');
  const source = initial.items.findIndex(it => it.id === 'ammo_pistol');
  ok(P('stash:toLoadout', source, 12), 'stash can send part of a stack to the loadout');
  const sent = P('stash:get'), received = sent.loadout.bag.findIndex(it => it.id === 'ammo_pistol');
  ok(sent.items[source].n === initial.items[source].n - 12 && sent.loadout.bag[received].n === 12, 'partial send conserves rounds');
  ok(P('stash:toStash', received, 5) && P('stash:get').loadout.bag[received].n === 7, 'loadout can return part of a stack');
  const afterReturn = JSON.stringify(P('stash:get'));
  for (const count of [0, 0.5, 1000, NaN]) ok(!P('stash:toLoadout', source, count), 'invalid transfer count refused: ' + count);
  ok(!P('stash:toStash', 'primary', 2) && JSON.stringify(P('stash:get')) === afterReturn, 'invalid slot count leaves both inventories unchanged');
  const persisted = partial.ctx.localStorage.getItem('efc_stash_v1');
  const restored = makeCtx(new Map([['efc_stash_v1', persisted]])).ctx.call('stash:get');
  const rounds = items => items.filter(it => it.id === 'ammo_pistol').reduce((total, it) => total + it.n, 0);
  ok(rounds(restored.items) === rounds(initial.items) - 7 && rounds(restored.loadout.bag) === 7, 'split moves survive reload');
  partial.ctx.localStorage.setItem = () => { throw new Error('disk full'); };
  ok(!P('stash:toStash', received, 1) && !P('stash:toLoadout', source, 1) && JSON.stringify(P('stash:get')) === afterReturn,
    'failed persistence rolls back both transfer directions');

  const T = makeCtx(); T.ctx.localStorage.getItem = () => { throw new Error('denied'); }; T.ctx.localStorage.setItem = () => { throw new Error('denied'); };
  let threw = false; try { T.ctx.call('stash:get'); T.ctx.call('raid:kit'); } catch (e) { threw = true; } ok(!threw, 'storage that throws');
}

/* ---------- loot ---------- */
{
  const { ctx } = makeCtx(), C = ctx.call;
  const tables = ['crate', 'locker', 'bag', 'weapons', 'medical', 'warden', 'warden_elite'];
  let allValid = true, armourT3 = 0, n = 0;
  const counts = {};
  for (const t of tables) for (let s = 1; s <= 300; s++) {
    const items = C('loot:roll', t, ctx.rngOf(s));
    for (const it of items) {
      const d = C('item:def', it.id); n++;
      if (!d || !(it.n >= 1) || it.n > (d.stack || 1) || (d.kind === 'weapon' && !(it.mag >= 1 && it.res >= 0))) { allValid = false; console.error('bad', t, it); }
      counts[it.id] = (counts[it.id] || 0) + 1; if (it.id === 'armor_t3') armourT3++;
    }
    if (t.startsWith('warden')) ok(items.some((i) => i.id.startsWith('w_')), t + ' carries a weapon');
  }
  ok(allValid && n > 1000, 'loot rolls give valid items (' + n + ')');
  ok(!counts.w_sks, 'the SKS is in no loot table and on no Warden');
  ok(C('item:def', 'w_sks') && C('item:def', 'w_sks').noLoot && C('item:def', 'w_sks').value <= 1000, 'w_sks: low value, noLoot');
  ok(JSON.stringify(C('loot:roll', 'crate', ctx.rngOf(42))) === JSON.stringify(C('loot:roll', 'crate', ctx.rngOf(42))), 'deterministic for a seeded rng');
  ok(JSON.stringify(C('loot:roll', 'warden_elite', ctx.rngOf(7))) === JSON.stringify(C('loot:roll', 'warden_elite', ctx.rngOf(7))), 'warden deterministic');
  ok((counts.ammo_rifle || 0) > armourT3 * 5 && (counts.med_bandage || 0) > (counts.loot_dispatch || 0) * 5, 'common ammo and bandages, rare tier 3 and top valuables');
  ok(C('loot:roll', 'nope').length === 0 && Array.isArray(C('loot:roll', 'crate')), 'unknown table empty, default rng works');
  const val = (t) => { let v = 0; for (let s = 1; s <= 200; s++) v += C('loot:roll', t, ctx.rngOf(s)).reduce((a, i) => a + C('item:def', i.id).value * i.n, 0); return v; };
  ok(val('warden_elite') > val('warden') * 1.5, 'elites carry better');
}

/* ---------- vitals ---------- */
{
  const { ctx } = makeCtx(), C = ctx.call, P = ctx.PL.ent;
  ctx.EFC.inv = C('inv:new');
  ok(ctx.filter('damage', 40, P, null, null, false) === 40, 'no armour: full damage');
  C('inv:add', ctx.EFC.inv, { id: 'armor_t2', n: 1 });
  ok(near(ctx.filter('damage', 40, P, null, null, false), 26), 'tier 2 cuts 35 %');
  ok(ctx.filter('damage', 40, P, null, null, true) === 40, 'headshots ignore armour');
  ok(ctx.filter('damage', 40, { other: 1 }, null, null, false) === 40, 'other victims untouched');
  ctx.EFC.inv.slots.armor = { id: 'armor_t3', n: 1 };
  ok(near(ctx.filter('damage', 100, P, null, null, false), 50), 'tier 3 halves damage');
  // healing
  C('inv:add', ctx.EFC.inv, { id: 'med_bandage', n: 2 }); C('inv:add', ctx.EFC.inv, { id: 'med_kit', n: 1 });
  ok(!C('med:use', 0), 'no heal at full health');
  P.health = 40;
  ok(C('med:use', 0) && ctx.EFC.inv.bag[0].n === 1, 'bandage consumed');
  ok(!C('med:use', 1), 'one heal at a time');
  ctx.emit('tick', 1); ok(P.health === 40 && near(C('med:state').t, 1) && C('med:state').time === 2, 'heal pending');
  ctx.emit('tick', 1.01); ok(P.health === 65 && C('med:state') === null, 'bandage heals 25 when the timer ends');
  ok(C('med:use', 1) && ctx.EFC.inv.bag.length === 1, 'medkit consumed');
  ctx.emit('tick', 2); ctx.filter('damage', 10, P, null, null, true);
  ok(C('med:state') === null, 'damage cancels the heal');
  ctx.emit('tick', 5); ok(P.health === 65, 'cancelled heal lost');
  ok(C('med:use', 0) && (ctx.emit('tick', 4.6), P.health === 90), 'bandage caps at 100');
  ok(!C('med:use', 5), 'bad index refused');
}

console.log(`vm tests: ${passes} passed, ${fails} failed`);

/* ---------- real game page: engine weapons and makeArms ---------- */
if (!process.env.NO_BROWSER) {
  const { openGame } = await import('./harness.mjs');
  const { browser, page, errors } = await openGame({ noMap: true });
  const r = await page.evaluate(() => {
    const out = { missing: [], nWeapons: Object.keys(WEAPONS).length, items: 0, arms: [], throwErr: null };
    const ws = efcCall('item:all').filter((d) => d.kind === 'weapon'); out.items = ws.length;
    for (const d of ws) if (!WEAPONS[d.weapon.wkey] || d.id !== 'w_' + d.weapon.wkey) out.missing.push(d.id);
    for (const k of Object.keys(WEAPONS)) if (!efcCall('item:def', 'w_' + k)) out.missing.push('no item for ' + k);
    try {
      for (const pair of [['w_ak47', 'w_m9'], ['w_l96', null], [null, 'w_deagle'], [null, null], ['w_aa12', 'w_glock18']]) {
        const inv = efcCall('inv:new'); for (const id of pair) if (id) efcCall('inv:add', inv, { id, n: 1 });
        const ids = efcCall('inv:weapons', inv), A = makeArms(ids);
        out.arms.push(ids.join('+') + ':' + A.slots.map((s) => s.def.id + '/' + s.mag + '/' + s.reserve).join(','));
      }
      const kit = efcCall('raid:kit'); out.kit = efcCall('inv:weapons', kit); makeArms(out.kit);
      efcCall('raid:commit', 'extracted', kit);
    } catch (e) { out.throwErr = String(e && e.stack || e); }
    return out;
  });
  await browser.close();
  console.log(JSON.stringify(r));
  ok(r.missing.length === 0 && r.items === r.nWeapons, 'every w_<wkey> maps to an engine weapon and back');
  ok(!r.throwErr && r.arms.length === 5, 'makeArms accepts inv:weapons ' + (r.throwErr || ''));
  ok(errors.length === 0, 'no page errors ' + errors.slice(0, 3).join(' | '));
  console.log(`after game page: ${passes} passed, ${fails} failed`);
}
if (fails) process.exit(1);
console.log('items ok');
