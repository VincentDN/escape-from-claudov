# Weapon modding: loot parts, mod every gun at the workbench (W1 to W12)

6 December 2026 · owner: Vincent De Nil. **Plan only.** Vincent asked for "a full weapon modding system using the workbench from
Partisan. Let players loot scopes and attachments, modify their guns", then said "don't start them yet, plan only for now".
Nothing here is built. The operator levelling and perks ask (including slow-mo as a perk) is planned in its own thread; the touch
points are in section 6.

## 1. What already exists on `beta` (3ac9f57)

Handoff A9 built a working first version, so this is an extension, not a new system.

| Piece | Where | State |
| --- | --- | --- |
| Engine attachment rules: 19 parts in 8 slots grouped into 6 mount points, max 4 per gun, stat multipliers, derived weapon (`weaponDef`) every system reads, network key (`gunKey`) | `src/06p-accessoires.js` (engine, French) | works for every engine gun |
| Claudov part items: 12 `part_*` items (red dot, holo, 4× scope, suppressor, two grips, bipod, two lasers, light, two extended mags) | `src/efc/19-efc-weaponmods.js` | **only the StG 44 and AK-47 can take them** (`EFC_A9_WEAPONS`) |
| Loot: `P:common` / `P:all` entries in crates and weapon racks; Warden guns sometimes come with a part mounted; elites drop parts | `src/efc/24-efc-loot-tables.js` | host-rolled, seeded |
| Save: the stash (`efc_stash_v1`, shape `v: 2`) stores each gun as its own item with `mods: { parts, finish }`, `mag` and `res` | `22-efc-stash.js`, `22-efc-stash-mods.js` | **owner question 4 is already answered for those two guns**: attachments and loaded rounds survive |
| Hideout workbench: a dialog with one dropdown per slot, a finish picker, a one-line stat readout and a thumbnail or the StG 44 iframe scene; one stash transaction on Save | `50-efc-ui-workbench.js`, `showcase/workbench/stg44/` | works, plain |
| Field changes in a raid: optic and side rail only, from the bag | `21-efc-carried-mods.js` | instant, no animation |
| Tests | `tools/dev/efc/test-weaponmods.mjs`, `test-migration.mjs` | green |

Gaps against the ask:

1. 16 of the 18 raid guns (fire-modes table: m4, scarh, famas, sks, ak74m, g3, m16, spear, mk14, bren, chauchat, mp5, ppsh41, l96,
   m1014, m9) cannot be modded.
2. ~~Weapon packs hide mounted parts~~: no longer a gap. Vincent deprecated the external weapon packs on 6 Dec (M2); they move to
   branch `external-weapon-pack-animation-bakes`. First person uses our own code-built guns and procedural arms, which already draw parts.
3. Scopes only change the zoom. With no crosshair in the bodycam HUD, sights are the only aim aid, so each optic must sit on the true
   sight line, and a 4× scope should look magnified through the glass.
4. The workbench is a form. Partisan's workbench has a 3D stage with a camera cut per slot, a stat panel with coloured before/after
   bars, owned-only parts with "where to find it" hints (`campaign-bench.js`), and rail sliding.
5. Field changes are instant and limited to two slots (M4 opens every slot).

## 2. Owner decisions (all answered by Vincent on 6 Dec 2026)

| # | Question | Recommendation | Other options |
| --- | --- | --- | --- |
| M1 | How do we bring the Partisan workbench in, given the split plan sends Partisan content to the private fork? | **DECIDED 6 Dec (Vincent): port Partisan's workbench code only** (stage, camera cuts, stat panel, rail rules) into platform files as our own code. No Partisan rifles, attachment meshes or audio. | - |
| M2 | Mounted parts in first person on pack guns | **DECIDED 6 Dec (Vincent): deprecate every external weapon pack gun** (kept on branch `external-weapon-pack-animation-bakes` in case we revisit) and use **native assets and animations only**: our code-built guns, our part meshes (`ATT_BUILD`), our procedural arms and animations. | - |
| M3 | Real magnified scopes | **DECIDED 6 Dec (Vincent): picture-in-picture lens for 4× and up** (second camera into a small render target); red dot and holo get a glowing reticle on the glass | - |
| M4 | Field mods in a raid | **DECIDED 6 Dec (Vincent): anything, anywhere.** Every part on every slot can be swapped during a raid. A short swap time with hands off the gun and foley keeps it realistic, but no slot is bench-only | - |
| M5 | Parts the engine has but Claudov never sold | **DECIDED 6 Dec (Vincent): long and short barrels, heavy and no stock become parts; hollow-point and slug become ammo items** | - |
| M6 | Can parts wear or break? | **DECIDED 6 Dec (Vincent): no wear for now** | - |

## 3. Cards

All models and animations are native (M2): code-built guns and parts, procedural arms. No external packs or imported meshes.

Each card: build, `check_decl.py`, `smoke.mjs`, its own harness test; commit as `feat(W<n>)`. Push to `beta` after W4, W7 and W12.

| Card | What | Files | Test | Size |
| --- | --- | --- | --- | --- |
| W1 | **Every raid gun is moddable.** Replace `EFC_A9_WEAPONS` with every weapon item whose engine row has slots; per-gun exceptions (no optic rail on the PPSh-41, Chauchat and Bren unless an adapter part, no suppressor on shotguns except a choke) in a new `EFC_MOD_RULES` table. The AK-only `part_xmag` becomes the generic extended magazine (same id, so saves stay valid). `EFC_FIRE_MODES` untouched. | `19-efc-weaponmods.js`, new `19b-efc-mod-rules.js` | every gun: each fitting part changes the derived def; non-fitting parts are refused; old saves load | medium |
| W2 | **Parts catalogue.** All engine parts as items with English, original names (no trade names: "4× prism scope", not ACOG), weight, value, grid size and a rarity tier (common, uncommon, rare). New meshes for barrels and stocks where `ATT_BUILD` has none. Ammo variants per M5. Thumbnails through `52-efc-thumbs.js`. | `19-efc-weaponmods.js`, `20-efc-items.js`, `52-efc-thumb-props.js` | `test-items`, `test-thumbs` | medium |
| W3 | **Loot.** Rarity drives weights; a new "gunsmith toolbox" container on Claudov, Khamsin and Simoun (2 to 4 per map, near armouries and workshops); Marksman Wardens always carry a scope, Shield Wardens a light, elites a mounted part more often. Host-rolled and seeded as today; no client-local loot. | `24-efc-loot-tables.js`, the three map files | 10,000 seeded rolls: rates per tier within 10 % of target; containers placed | medium |
| W4 | **Save and kit.** Confirm and test that every gun instance keeps parts, finish, `mag` and `res` through stash, raid loadout, extraction, death (lost), Warden loot and host migration; migration test for an old stash with the AK-only magazine. No new storage key. | `22-efc-stash*.js` (tests mostly) | `test-migration`, new `test-weaponmods-save.mjs` | small |
| W5 | **Workbench stage (Partisan port, part 1).** Full-screen bench with the Partisan lighting, floor and canted view, showing **our** gun built by `buildWorldGun` from the derived key, so every gun and part works with one path. Orbit with mouse or pad; each slot has a hotspot and a camera cut (Partisan `cameras` per slot). Replaces the iframe and thumbnail. | new `50b-efc-bench-stage.js` | render test: one frame per gun with all parts, contact sheet | large |
| W6 | **Workbench panel (Partisan port, part 2).** Slot list with only owned parts; locked parts greyed with where they drop ("Gunsmith toolboxes, elite Wardens"); Partisan's five bars (ergonomics, recoil, handling, loudness, sighting range) computed from the derived def, with green and red deltas against the current build; finish picker; keyboard, pad and visible focus. Saves through the existing `weaponmods:save` transaction. | `50-efc-ui-workbench.js` | harness: owned-only, delta signs, save charges and returns parts | large |
| W7 | **Hideout flow.** Open the bench from any gun in the stash or loadout (primary and sidearm), from the bench prop and by dragging a part onto a gun in the grid (today only the primary). | `55-efc-operator.js`, `50-efc-ui-hideout.js`, `22-efc-stash-mods.js` | drag test per source | medium |
| W9 | **Optics that aim true** (M3). Each optic sets the sight line on every gun (red dot, holo, 4×, 8× marksman scope); reticle on the glass; picture-in-picture lens for 4× and up, low resolution, only while aiming. Marksman glint reused for players carrying a scope. | `09qd-visee.js` hook through a service, new `63b-efc-optics.js` | aim test: shot lands on the reticle at 25, 50, 100 m for every gun and optic | large |
| W10 | **Field mods in a raid** (M4: anything, anywhere). Every slot can be mounted or unmounted from the bag, vest or ground: a short timed swap (about 2 to 5 s by slot) with hands off the gun, foley from the inventory-foley pack, cancel on fire or sprint; inventory drag onto any slot of the gun. Host applies the change. A service `weaponmods:fieldTime` the perks thread can scale. Replaces the optic-and-side-only rule (`EFC_MOD_FIELD`). | `19-efc-weaponmods.js`, `21-efc-carried-mods.js`, `50-efc-ui-raid.js` | every slot swaps in a raid; timing and cancel test; magazine swap moves rounds correctly | medium |
| W11 | **Others see and hear it.** Third-person and Warden guns show parts (key already in snapshots; verify every gun); suppressor routes to the C21 suppressed bank for all guns; laser and light visible to other players; host relays field-mod changes. | `58-efc-gunfire-bands.js`, net checks | `test-net` with a modded gun, two clients | medium |
| W12 | **Balance and docs.** Tune values and drop rates from scripted raids; ROADMAP rows (C2 and C3 point here for platform guns), `CONTRACT.md` ownership, CHANGELOG, `run-all.sh`; dispatch `checks.yml` and merge to `beta`. | docs, tables | full suite on GitHub checks | small |

Order: W1, W2, W4, W3, W7, W5, W6, W9, W10, W11, W12 (W8 dropped with the packs). W1 to W4 already give the loop Vincent asked
for (loot a scope, fit it at the bench, keep it) with the current plain dialog; W5 and W6 make it the Partisan bench.

## 4. Rules

- Host authority: parts are loot like any item, rolled by the host; field mods are requested by the client and applied by the host.
- Original names and shapes only; no copied item names, maps or art from existing extraction shooters.
- Desktop only; keyboard, pad and visible focus on the bench.
- All audio muted on Vincent's PC; checks run headless in the cloud, long runs on GitHub checks.

## 5. Risks

- Native only (M2): every new part shape (barrels, stocks in W2) is code-built like the existing `ATT_BUILD` meshes; no imported models.
- Picture-in-picture scopes cost frame time; W9 measures it on `#bench` and falls back to zoom only if it costs over 1 ms.
- `buildWorldGun` for 18 guns times many part sets: cache by key (`WDEFS` already does this for stats).

## 6. Touch points with the levelling and perks thread

- No shared storage key: modding stays in `efc_stash_v1`; levelling keeps its own.
- Perk hooks offered as services, not direct calls: `weaponmods:fieldTime` (faster field mods), `weaponmods:benchUnlock` (a perk could
  unlock a slot or a rare part tier). The perks thread decides whether to use them.
