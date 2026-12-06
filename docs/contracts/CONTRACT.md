# Contract between work packages

All `src/efc/*.js` files share one global scope with the engine. Packages never call each other's functions directly. They talk
through `src/efc/00-efc-core.js`:

- **Events**: `efcOn(ev, fn)`, `efcEmit(ev, ...args)`, `efcFilter(ev, value, ...args)`.
- **Services**: `efcProvide(name, fn)`, `efcCall(name, ...args)` (returns `undefined` when the provider is not loaded), `efcHas(name)`.
- **Network**: `efcNetOnHost`, `efcNetOnClient`, `efcNetToHost`, `efcNetToAll`, `efcNetTo`, `efcIsHost()`, `efcMyId()`.
- **State**: `EFC.inv` (local player's raid inventory), `EFC.cfg` (tunables), `efcRaidMode()`, `efcRaidLive()`.

Your package must load, build and pass the smoke test **without** any other package present. Treat every `efcCall` result as
possibly `undefined`. Register listeners at load time (top level of your file).

## Data shapes (plain JSON, no class instances)

```
ItemDef   { id, name, kind: 'weapon'|'ammo'|'armor'|'pack'|'med'|'loot'|'attachment', w (kg), value, stack (max per stack, 1 if absent),
            weapon: { wkey }            // key of the engine WEAPONS table
            ammo:   { fam }             // 'rifle'|'smg'|'sniper'|'shotgun'|'pistol'
            armor:  { tier 1..3, cut }  // cut: share of torso damage removed, 0..1
            pack:   { cap }             // kg added to the carry limit
            med:    { heal, time } }    // health restored, seconds to use
Item      { id, n }                     // n: count. Weapons also carry { mag, res } (rounds in the magazine, reserve rounds) and optionally { mods: { parts: attachment item IDs[], finish } }
Inventory { slots: { primary: Item|null, sidearm: Item|null, armor: Item|null, pack: Item|null }, bag: Item[] }
Grid      { cols, rows, entries: [{ item: Item, x, y, rotated: boolean }] }
Container { id, kind: 'crate'|'locker'|'bag'|'body'|'drop', x, y, z, yaw, name, grid: Grid, rev, items: Item[] }
MapData   { inserts:  [{ x, z, yaw }],                       // one per squad, members spawn around it
            extracts: [{ id, name, x, z, r, openAt }],        // openAt: raid seconds before it opens
            containers: [{ kind, table, x, z, yaw }],         // table: loot table name
            guards:   [{ x, z, r, n, elite }] }               // Warden group posts
Summary   { result: 'extracted'|'dead'|'mia', kills, time, extract (name or ''), items: Item[], value }
```

World container grids are authored by the host. The flat item list is projected from entries in order. Each update advances the revision, and an exact placement request names the revision it was selected from. Wire protocol 14 adds placement acknowledgments and exact destinations for cross-grid transfers. Stash and carried entries can save a local `cell` with `{ area, page, x, y, rotated }`. World items use the host grid for position.

Entity fields added to engine soldiers: `e.squad` (number 0..3 for player squads, `'w'` for Wardens). Two soldiers are allies in a
raid when their `squad` is equal. `e.team` keeps its engine meaning and stays 0 or 1.

## Services

| Name | Provider | Signature | Notes |
| --- | --- | --- | --- |
| `map:data` | core | `() -> MapData or null` | From `MAP_DEFS.<id>.efc`, else derived from the map's points of interest |
| `item:def` | ITEMS | `(id) -> ItemDef` | |
| `item:all` | ITEMS | `() -> ItemDef[]` | |
| `grid:container` | ITEMS | `(kind, equippedItemId?) -> Grid or null` | Uses the item's storage dimensions for equipped armour or a backpack |
| `grid:new` / `grid:size` | ITEMS | `(cols, rows) -> Grid or null` / `(item, rotated?) -> [cols, rows] or null` | Zero-based coordinates and 90-degree rotation |
| `grid:place` / `grid:move` | ITEMS | `(grid, itemOrIndex, x, y, rotated?) -> Grid or null` | Immutable operations; out-of-bounds and occupied cells are refused |
| `grid:import` / `grid:add` | ITEMS | `(grid, items)` / `(grid, item) -> Grid or null` | Import preserves stacks and order; add merges stacks before placing overflow |
| `grid:take` / `grid:split` | ITEMS | `(grid, index, count?) -> { grid, item } or null` / `(grid, index, count, x, y, rotated?) -> Grid or null` | The original grid is unchanged on success or failure |
| `inv:new` | ITEMS | `() -> Inventory` | Empty |
| `inv:weight` / `inv:cap` / `inv:value` | ITEMS | `(inv) -> number` | Weight counts the bag only; equipped slots are free |
| `inv:add` | ITEMS | `(inv, item) -> boolean` | Stacks, then appends; false when over the carry limit or out of cells. Auto-equips into an empty matching slot |
| `inv:remove` | ITEMS | `(inv, bagIdx, n) -> Item or null` | |
| `inv:equip` / `inv:unequip` | ITEMS | `(inv, bagIdx)` / `(inv, slot) -> boolean` | |
| `inv:all` | ITEMS | `(inv) -> Item[]` | Everything carried, slots included (what a body holds) |
| `weaponmods:slots` / `weaponmods:fit` | ITEMS | `(weapon) -> [{ slot, label, item, field }]` / `(weapon, partId) -> slot or null` | Item is the installed attachment or null. Field marks mounts accessible in a raid. |
| `weaponmods:mountCarried` / `weaponmods:detachCarried` | ITEMS | `(weaponSlot, bagIndex) -> boolean` / `(weaponSlot, partSlot) -> boolean` | Validates the resulting carried kit and emits `inv:changed` on success. |
| `weaponmods:open` | UI | `(stashIndexOrLoadoutSlot) -> boolean` | Opens the draft editor in the hideout. |
| `inv:weapons` | ITEMS | `(inv) -> array` | The argument `makeArms()` expects, built from the primary and sidearm slots; fists/knife-only fallback handled by the engine |
| `stash:get` | ITEMS | `() -> { items: Item[], loadout: Inventory }` | Stored as version 2 under `efc_stash_v1`; v1 saves migrate once and overflow moves to the stash |
| `stash:grids` / `grid:loadout` | ITEMS | `() -> { stash: Grid[], loadout: object }` / `(inv) -> object or null` | Indexed layouts for the flat list API; gear determines vest/pack capacity; all stash items span as many pages as needed |
| `stash:toLoadout` / `stash:toStash` | ITEMS | `(stashIdx, count?)` / `(slotOrBagIdx, count?) -> boolean` | Moves the whole stack by default. Partial moves validate the count and carry capacity. Save before publishing changes. |
| `raid:kit` | ITEMS | `() -> Inventory` | Moves the loadout out of the stash (it is now at risk) and returns it. Never returns an unarmed kit: adds the free fallback pistol |
| `raid:commit` | ITEMS | `(result, inv)` | `'extracted'`: everything goes to the stash. Otherwise it is lost |
| `loot:roll` | ITEMS | `(table, rng) -> Item[]` | Tables: `crate`, `locker`, `bag`, `weapons`, `medical`, `warden`, `warden_elite` |
| `med:use` | ITEMS | `(bagIdx) -> boolean` | Starts a timed heal on the local player from `EFC.inv` |
| `world:spawn` | WORLD | `(kind, {x,y,z,yaw}, items, name) -> id` | Host only |
| `world:body` | WORLD | `({x,y,z}, items, name)` | Any machine; routed to the host, which spawns a `body` container |
| `world:list` | WORLD | `() -> Container[]` | Replicated copy on every machine |
| `world:near` | WORLD | `({x,y,z}, r) -> Container or null` | Nearest within r |
| `world:place` | WORLD | `(id, idx, x, y, rotated?, count?, expectedRevision?) -> boolean` | Sends a revision-checked placement or split request. Rejects a locally stale selection when the caller supplies its revision. Host validates reach and occupancy before broadcasting. |
| `world:take` | WORLD | `(id, idx, placement?)` | Asks the host; on success the taker gets event `loot:give`. `placement` may carry `rev`, `cell`, `count`, `settle` and `slot` (an equipment slot to swap the item into) |
| `world:put` | WORLD | `(idOrNull, item)` | Puts into a container, or drops at the local player's feet (`drop` container) |
| `raid:state` | RAID | `() -> { state, t, left, extracts, hold, holdId }` | `state`: `'idle'|'live'|'out'|'dead'|'mia'` |
| `downed:state` | DOWNED (`23a-efc-downed.js`) | `() -> { downed, left, bleed, by, rv: { name, p } or null, near: name or null }` | The local player's downed state and revive prompt (C16-9, C16-10) |
| `downed:reviveHold` / `downed:is` | DOWNED | `(down) -> boolean` / `(ent) -> boolean` | Starts or stops holding F on the nearest downed squadmate / a soldier is downed and alive |
| `exec:update` | EXECUTION (`45c-efc-execution.js`) | `(bot, dt, now) -> boolean` | Host: drives a bot that is executing a downed player; `updateBot` returns when true |
| `ui:busy` | UI | `() -> boolean` | True while an inventory or loot panel is open (the player must not fire or turn) |

## Events

| Event | Emitted by | Arguments | Meaning |
| --- | --- | --- | --- |
| `raid:begin` | RAID | `()` | Raid started on this machine; `EFC.inv` is set |
| `raid:over` | RAID | `(Summary)` | The local player's raid ended; stash already committed |
| `tick` | RAID | `(dt)` | Every logic step of a live raid |
| `damage` (filter) | RAID, in `applyDamage` | `(dmg, victim, attacker, weapon, head) -> dmg` | Only for victims simulated on this machine |
| `died` | RAID, in `killEnt` | `(victim, attacker)` | Victim simulated on this machine (local player, or a bot on the host) |
| `loadout` | RAID | `()` | The local player's weapons were (re)built from `EFC.inv` |
| `inv:changed` | whoever mutates `EFC.inv` | `()` | UI refreshes; RAID rebuilds weapons when a weapon slot changed |
| `world:changed` | WORLD | `(id)` | A container was added, removed or its items changed |
| `downed` | DOWNED, every machine | `(ent, on)` | A human player went down (`on` true) or was revived (`false`); `ent.efcDowned = { since, by }` while downed |
| `loot:give` | WORLD | `(item, containerId, cell?, slot?)` | The host granted the local player an item; the listener adds it to `EFC.inv` (at `cell`, or into equipment `slot`, dropping the old item on the ground) or puts it back |

## Mod layer and host contract (platform extension points)

A game built on this platform adds its own files in `mods/<name>/` and never edits a platform file. `build.py` picks up every folder
that has a `mods/<name>/mod.json`:

- `mods/<name>/src/*.js` joins the single script after `src/efc/` and before `src/99-start.js`, in name order. A mod can
  `efcProvide` a service again (last provider wins) or listen to events. Top-level names use the mod's own prefix (Partisan: `pt` /
  `PT`); `tools/dev/check_decl.py` checks `mods/*/src/*.js` with the rest.
- `mods/<name>/assets/` is copied to `dist/mods/<name>/`; the mod loads it with relative URLs.
- No `mods/` folder: the build output is byte-identical to a build without this feature.

**Host contract.** An embedding game (the host) changes what goes into a raid and what comes home by re-providing these services from
its mod. Without a host the platform behaves exactly as now.

| Service | Today | Host use |
| --- | --- | --- |
| `raid:kit` | ITEMS, from the stash | The host's operator kit, translated into an `Inventory` |
| `raid:commit` | ITEMS, banks on `extracted` | The host writes its own result (`extracted` / `dead` / `mia`) and keeps its save the source of truth |
| `host:raid` | not yet called (phase 2) | `() -> { map, enemies, extracts, timer, seed } or null`; null means the platform's own raid setup |
| `host:exit` | not yet called (phase 2) | `(summary) -> url or null`; where to go after the raid summary instead of the hideout |

Plan and owners: `docs/plans/2026-12-05-partisan-split.md`. The lead owns `build.py` and this section.

## Engine files and who may edit them

| Package | Engine files it may edit | Its `src/efc/` files |
| --- | --- | --- |
| RAID | `src/09i-modes.js`, `src/09-game.js`, `src/08-player.js`, `src/09l-fin.js`, `src/09b-killcam.js`, `src/09y-decompte.js`, `src/08b-killstreaks.js`, `src/06ga-tenues.js` | `10-efc-raid*.js`, `11-efc-squad.js` |
| ITEMS | none | `20-efc-items.js`, `21-efc-inventory.js`, `22-efc-stash.js`, `23-efc-vitals.js`, `24-efc-loot-tables.js` |
| WORLD | `src/08c-pickups.js` | `30-efc-world*.js` |
| NETLOBBY | `src/09c-net.js`, `src/09cb-serveurs.js`, `src/09d-netrelay.js` | `35-efc-netlobby.js` |
| WARDEN | `src/07-bots.js`, `src/07b-tactics.js`, `src/07c-controller.js`, `src/07d-squad.js`, `src/07e-humain.js` | `40-efc-wardens.js` |
| UI | `shell.html`, `src/09e-menus.js`, `src/09ea-liste.js`, `src/08a-binds.js`, `i18n/en.txt` | `50-efc-ui-*.js` |
| MAP | `src/02-map.js`, `src/02z-load.js`, `assets/maps/` | `60-efc-claudov*.js`, `82-efc-simoun-raid.js` (also `tools/dev/efc/test-simoun-raid.mjs`) |
| RANGE (C28) | none | `66-efc-range.js`, `66-efc-range-debug.js`, `66-efc-range-script.js`, `66-efc-range-rooms.js`, `66-efc-range-radio.js` (also `tools/dev/efc/test-range.mjs`, `docs/plans/2026-12-05-shooting-range.md`) |
| HITREACT (C27) | none; one-line seams in `src/07-bots.js`, `src/07b-tactics.js`, `src/06b-soldier.js`, `src/09c-net.js` (listed in `docs/plans/2026-12-06-hit-reactions.md`) | `79-efc-stagger.js`, `80-efc-near-miss.js` (also `tools/dev/efc/test-hit-react.mjs`) |
| ARTLAB (L0) | none | `47-efc-artlab*.js` (also `tools/dev/efc/test-artlab.mjs`, `tools/dev/efc/artlab-contact-sheet.mjs`, `docs/artlab/`) |

Everything else is the lead's. If you need a change outside your files, do not make it: describe it in your handoff note.

## Tests

`tools/dev/efc/harness.mjs` opens the built game headless and steps game logic without rendering (`openGame`, `startSolo`,
`simRun`). Software rendering is very slow here (4 game seconds take 2 minutes of real frames), so test logic with `simRun` and
take at most one or two screenshots. Add `tools/dev/efc/test-<package>.mjs`; it must exit non-zero on failure.
