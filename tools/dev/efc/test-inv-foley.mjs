// Inventory foley (src/efc/81-efc-inv-foley.js): each item class and gesture plays its recorded bank, scaled by weight.
// Run: node tools/dev/efc/test-inv-foley.mjs (after python3 build.py)
import { openGame, launchEfcBrowser } from './harness.mjs';

let failed = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const browser = await launchEfcBrowser(['--autoplay-policy=no-user-gesture-required']);
const { page, errors } = await openGame({ browser });
const R = await page.evaluate(async () => {
  initAudio(); sfxLoad('handling');
  for (let i = 0; i < 300 && !(sfxReady('inventory_foley') && sfxReady('handling')); i++) { efcInvFoleyLoad(); await new Promise((r) => setTimeout(r, 100)); }
  const play = (gesture, item) => { EFC_SND.log = []; EFC_SND.invLast = -1; EFC_SND.last = {}; efcEmit('ui:inventory-gesture', gesture, item); return EFC_SND.log[0] || null; };
  const cases = [['pick', 'w_ak47'], ['place', 'w_ak47'], ['equip', 'w_ak47'], ['pick', 'w_glock'], ['equip', 'w_glock'], ['place', 'ammo_rifle', 60],
    ['pick', 'med_kit'], ['place', 'armor_t3'], ['equip', 'armor_t2'], ['equip', 'armor_t1'], ['equip', 'pack_l'], ['place', 'loot_bearing'],
    ['pick', 'loot_keys'], ['rotate', 'loot_keys'], ['split', 'ammo_pistol', 30], ['refuse', 'w_ak47']];
  const out = {};
  for (const [g, id, n] of cases) { const l = play(g, { id: efcItemDef(id) ? id : Object.keys(EFC_ITEMS).find((k) => EFC_ITEMS[k].weapon?.short), n: n || 1 }); out[g + ' ' + id] = l && { id: l.id, rate: +l.rate.toFixed(2) }; }
  const mag = EFC_ITEMS.part_xmag;
  out['pick mag'] = (play('pick', { id: mag.id, n: 1 }) || {}).id;
  const light = play('place', { id: 'ammo_rifle', n: 5 }), heavy = play('place', { id: 'ammo_rifle', n: 60 });
  // a raid inventory change (no gesture) finds the moved item
  const inv = { bag: [{ id: 'armor_t2', n: 1 }], slots: { armor: null } };
  const a = efcSndInvSnap(inv); inv.slots.armor = inv.bag.pop();
  return { ready: sfxReady('inventory_foley'), banks: [...SFX.of.get('inventory_foley')].length, out, light: light.rate, heavy: heavy.rate,
    moved: efcInvFoleyMoved(a, efcSndInvSnap(inv)) };
});
ok(R.ready && R.banks === 25, 'inventory_foley ready with 25 banks ' + R.banks);
const want = { 'pick w_ak47': 'invf_rifle_pick', 'place w_ak47': 'invf_rifle_place', 'equip w_ak47': 'invf_rifle_equip', 'place ammo_rifle': 'invf_ammo_place',
  'pick med_kit': 'invf_med_pick', 'place armor_t3': 'invf_plate_place', 'equip armor_t2': 'invf_plate_equip', 'equip armor_t1': 'invf_fabric_equip',
  'equip pack_l': 'invf_fabric_equip', 'place loot_bearing': 'invf_metal_place', 'pick loot_keys': 'invf_small_pick', 'rotate loot_keys': 'invf_turn',
  'split ammo_pistol': 'invf_ammo_place' };
for (const [k, id] of Object.entries(want)) ok(R.out[k]?.id === id, k + ' -> ' + JSON.stringify(R.out[k]));
ok(Object.entries(R.out).some(([k, v]) => k.startsWith('equip') && v?.id === 'invf_short_equip'), 'short weapon equips into the holster take');
ok(R.out['pick mag'] === 'invf_mag_pick', 'magazine pick ' + R.out['pick mag']);
ok(R.out['refuse w_ak47'] && !R.out['refuse w_ak47'].id.startsWith('invf_'), 'a refusal keeps the handling click');
ok(R.heavy < R.light, 'a full stack plays lower than a few rounds ' + R.light + ' > ' + R.heavy);
ok(R.moved && R.moved.id === 'armor_t2', 'raid diff finds the moved item ' + JSON.stringify(R.moved));
ok(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
await browser.close();
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
