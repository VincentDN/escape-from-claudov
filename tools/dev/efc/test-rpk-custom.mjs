// RPK Custom (owner, 7 Dec 2026): the upgraded RPK builds, aims through its red dot, lies on the range table, stays out of raid loot,
// and leaves the plain RPK as it was.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  // the Blender furniture file (assets/guns/rpkc.glb) loads and replaces the code-built parts
  await page.waitForFunction(() => EFC_RPKC_GLB.state !== 'none' && EFC_RPKC_GLB.state !== 'loading', null, { timeout: 60000, polling: 200 });
  const glb = await page.evaluate(() => ({ state: EFC_RPKC_GLB.state, roles: EFC_RPKC_GLB.parts.map((p) => p.role).sort().join(',') }));
  assert.equal(glb.state, 'ready'); assert.ok(glb.roles.includes('tan') && glb.roles.includes('tanOptic'), glb.roles);
  const r = await page.evaluate(() => {
    const id = 'rpkc', gun = buildGunModel(id), world = buildWorldGun(id), arms = makeArms([id]), geo = worldGunGeometry(id);
    const tris = (level) => Object.values(level).reduce((sum, mesh) => sum + (mesh?.index.count || 0) / 3, 0);
    let clear = false, brass = 0;
    gun.mag.traverse((o) => { if (o.isMesh && o.material.transparent) clear = true; if (o.isMesh && o.material === EFC_RPKC_MATS.brass) brass++; });
    const plain = buildGunModel('rpk');
    let plainStock = false;
    plain.group.traverse((o) => { if (o.isMesh && o.material.color?.getHex() === 0x654321) plainStock = true; });
    const slots = efcRangeSlots().slots.map((s) => s.wkey);
    return {
      armed: arms.slots[0]?.def.id === id, world: world.group.children.length > 0,
      lod: tris(geo.lo) > 0 && tris(geo.lo) < tris(geo.hi), hiTris: tris(geo.hi),
      dot: !!gun.dot, sight: gun.sightY > 0.16 && gun.efcIron?.own && gun.adsZ > 0.15,
      muzzleAhead: gun.muzzle.position.z < -0.56, clear, brass,
      item: efcCall('item:def', 'w_' + id)?.w > 0, onRange: slots.includes(id) && slots.includes('rpk'),
      noLoot: WEAPONS[id].lootW === 0, remote: netWeaponDef({ g: id }).id === id,
      modes: efcFireModes(WEAPONS[id]).join(','), plainStock, plainName: WEAPONS.rpk.name,
    };
  });
  console.log(JSON.stringify(r));
  for (const k of ['armed', 'world', 'lod', 'dot', 'sight', 'muzzleAhead', 'clear', 'item', 'onRange', 'noLoot', 'remote', 'plainStock']) assert.ok(r[k], k);
  assert.ok(r.brass >= 10, 'rounds show through the clear magazine');
  assert.equal(r.modes, 'auto,semi');
  assert.equal(r.plainName, 'RPK (7.62×39)');
  assert.deepEqual(errors, []);
  console.log('rpk custom ok', glb.roles);
} finally { await browser.close(); }
