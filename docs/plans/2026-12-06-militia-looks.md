# Militia player looks and a simple cosmetic system (C31), plan only

Owner ask, 6 Dec 2026 (Vincent): "Add a plan for new player character models that resemble militia more, without chest rig, but with
balaclava, bandana or shemagh. Add a simple cosmetic system feature alongside that feature." Same evening: **plan only**, commit the
roadmap to `beta` so the cards are ready for the weekly burndown.

Owner answers, 6 Dec 2026 evening (Vincent): **militia only**, plus **transmog slots** so cosmetics stay independent of any gear added
later; **visual rigs**: players start rigless, but an equipped rig or armour shows on the model; same heavy build; some pieces unlock
by level (C30 progression); static shemagh tail; scavengers keep the poncho. Weapon packs are deprecated (native viewmodel only), so
the pack-sleeve question is gone. Folded in below: new cards C31-11 (visual gear) and C31-12 (transmog).

Status: **PLANNED, not started.** Nothing in `src/` changes until the owner says go. Package id **C31** (given by the roadmap
thread: C28 is the shooting range, C29 the Shield shouts, C30 operator progression, renamed from C28).

## Reading of the ask (confirmed by the owner, 6 Dec evening)

- **Players are the militia, Wardens stay the army** (owner: militia only). The player's operator becomes a Yantesian irregular: civilian and surplus
  clothes, no helmet, **no chest rig or plate carrier** at the start (equipped armour shows, see below), a belt kit for magazines, and a face cover. The ten Riposte
  outfits and the new Sentry and Harbour Guard stay on the Wardens and scavengers. That gives a friend-or-foe read at bodycam distance
  from the silhouette alone (soft heads and slim torsos against helmets and plate carriers), on top of the existing arm bands.
- **"Simple cosmetic system"** means: a few slots (face cover, headwear, top, trousers, footwear, gloves, colours), each picked from a
  short list in one hideout screen with a live preview, saved per operator. No shop, no currency, no loot boxes. Most pieces are free;
  some unlock by operator level (C30 progression, table below).
- **Gear shows, cosmetics stay.** The rigless militia look is the base. When the player equips armour or a pack, it appears on the
  model. **Transmog slots** let the player choose how each gear slot looks, so the clothes and face cover never change when gear does.
- **Purely visual.** Looks and transmog never change hit volumes, armour, speed or noise. The head hit sphere stays as it is.
- **Original designs only** (AGENTS.md): generic militia clothing, our own colourways and our own shemagh weave. No item, pattern or
  silhouette lifted from an existing extraction shooter's scav or faction kit.

## Where this builds on what exists

- Soldiers are **procedural** (no mesh files): `soldierGeometry(skin, lod)` in `src/06g-body.js` builds a skinned mesh from the
  outfit's `SKINS[id]` data (`parts`, `gear` colours, `camo`, an optional `model(B, skin, hi)` for extra pieces). Same skeleton, clips,
  IK and hit volumes for every outfit. Geometry is cached per outfit id and level of detail (`SOLDIER_GEOS`).
- The head is already a **knit balaclava** unless `parts.face` is set (06g-body.js, head surface coloured `gear.knit`). Bandana-like
  cloth masks exist (`parts.mask: 'fab'`, `skinMask` in 06ga-tenues.js); the Harbour Guard has a watch cap (`efcBeanie`,
  81-efc-warden-outfits.js).
- `soldierVest` is called for every outfit (06g-body.js:452). It is a function declaration, so an EFC wrapper can skip it, the same
  way 76-efc-bulk-body.js wraps `soldierGeometry`. No engine edit is needed for "no chest rig".
- The player's outfit is `skinMine()` (06s-defis.js), from the engine setting `Settings.skin`. It already drives the third-person
  body (shadow, self-body legs in 44c-efc-self-body.js, killcam), the viewmodel sleeves and gloves (`vmSetLook`, 06f-hands.js), the
  operator preview (55-efc-operator.js) and, online, what others see (field `sk` of the presence packet, 09c-net.js:1206).
- Incoming ids pass `skinId()` (06ga-tenues.js:61), which checks `hasKey(SKINS, id)` and falls back to `assault`. Nothing in the code
  iterates over `SKINS`, so extra entries cost nothing.
- Heavy build: `SKINS[id].bulk = EFC_BULK_HEAVY` (76-efc-bulk-body.js), owner sign-off 5 Dec.
- Recognition bands: `skinTags` puts white bands round both upper arms and round the helmet, or calls `SKINS[id].tagHead` for a
  custom head (the Harbour Guard puts it round the cap's cuff). The intro operator already wears the white and red Yantis armband
  (patch option `pl`, commit 42e5e9b).

## The look

### Slots and pieces (first catalogue; every piece is original and procedural)

| Slot | Pieces | Notes |
| --- | --- | --- |
| **Face cover** | Balaclava (knit, eye opening), Bandana (triangle over nose and mouth, knot at the back), Shemagh wrap (over the head and the lower face, eye slit, a tail over one shoulder), Shemagh scarf (round the neck and pulled over nose and mouth, head bare), None | The heart of the ask. The balaclava reuses the engine's knit head. |
| **Headwear** | None, Watch cap, Ball cap, Boonie hat | The shemagh wrap hides headwear (the slot greys out). Cap over balaclava is allowed. |
| **Eyes** | None, Dark glasses, Clear shooting glasses | Engine glasses part (`parts.glasses`). |
| **Top** | Surplus field jacket (collar, four pockets), Hooded sweatshirt (hood bunched at the nape), Work fleece (half zip), Knit pullover (shoulder and elbow patches) | Sleeves are what the player sees most in first person. |
| **Trousers** | Cargo trousers (thigh pockets), Work jeans (seams, turn-ups), Track trousers (side stripes) | |
| **Footwear** | Worn boots, Trainers | Visible in first person (self-body legs). |
| **Gloves** | Bare hands, Knit fingerless, Work gloves | Viewmodel hands use this. |
| **Colours** | 6 colourways for the clothes: Olive drab, Faded khaki, Ash grey, Mud brown, Denim and drab, Winter (grey and off-white). 4 cloth colours for the face cover: red and white, black and white, olive and sand, plain black | A colourway sets every clothing colour at once, so mixes stay plausible. |

Fixed on every militia look (not cosmetic, the faction's identity):

- **Belt kit**: a belt with two rifle magazine pouches and a pistol magazine pouch at the hips. This is where the magazines live
  without a chest rig. (A bag only shows when a pack is equipped, see "Visual gear and transmog".)
- **Yantis armband** (white and red) on the left upper arm, and the engine's recognition band on the right upper arm. The head band
  goes round the cap, the shemagh's brow wrap or the balaclava's brow (a `tagHead` per head piece), never floating.
- **Heavy build** (`EFC_BULK_HEAVY`), like every other outfit, so militia are not slimmer than Wardens once the vest is gone. One
  torso tweak may be needed (the vest used to fill the chest); tuned on the sheet in C31-1.

Count: 5 x 4 x 3 x 4 x 3 x 2 x 3 x 6 x 4 is about 100,000 combinations. Only the few that are worn in a raid are ever built.

### Colours, textures

- Clothing uses a new **plain fabric** texture style (no camo): a fine weave, fading at the seams, knit for the pullover and the
  balaclava, twill for jeans. The engine's camo generator knows `poly` and `leaf` (06e-gear.js); `gearTextures` is a function
  declaration, so C31-4 wraps it for `style: 'plain'` and `style: 'shemagh'` (an original check weave in two colours with a fringe) without
  editing the engine.
- Textures are keyed by **colourway**, not by look id, so eight players in eight looks share at most a handful of textures.

### Level unlocks (owner: some pieces unlock by level)

Read from C30's `profile:get` through `efcCall`. When C30 is not loaded every piece is open, so C31 never waits on it.

| Piece | Level |
| --- | --- |
| Clear shooting glasses | 2 |
| Knit pullover | 3 |
| Boonie hat | 4 |
| Shemagh colours black and white, plain black | 5 |
| Track trousers | 6 |
| Winter colourway | 8 |
| Shemagh wrap (the full head wrap; the scarf is free) | 10 |

Everything else is free from level 1: the balaclava, the bandana and the shemagh scarf are always available, so the ask's three face
covers are there from the first raid. A locked piece shows in the screen with its level and cannot be picked. One table
(`EFC_LOOK_PARTS[*].lvl`), easy to retune.

## Visual gear and transmog (owner, 6 Dec evening)

### What gear shows

Equipped gear slots (CONTRACT.md `Inventory.slots`) map to a **gear visual** in C31's own table, by item id with a fallback by class,
so the ITEMS package needs no change and a new item gets a sensible look without a code change:

| Gear slot | Item (today) | Gear visual | Built from |
| --- | --- | --- | --- |
| Armour, tier 1 | `armor_t1` Padded work vest | **Soft vest**: quilted vest over the top, two magazine pouches, no plates | new, C31-11 |
| Armour, tier 2 | `armor_t2` Stevedore plate carrier | **Slim plate carrier**: front and back plates, cummerbund, three magazine pouches | new, C31-11 |
| Armour, tier 3 | `armor_t3` Harbour guard cuirass | **Full carrier**: the engine's vest (`soldierVest`, `pouches: 'ar'`) with shoulder pads | engine builder |
| Pack, small | `pack_s` Canvas satchel | **Satchel** across the body, left hip | new, C31-11 |
| Pack, medium | `pack_m` Oilskin rucksack | **Rucksack** | engine `pack` part, recoloured |
| Pack, large | `pack_l` Rigger frame pack | **Frame pack**, taller, a rolled mat on top | new, C31-11 |
| Headgear (future) | none yet | reserved slot; a helmet item would show over the face cover, hiding headwear | later |

- Players **start rigless** (no armour equipped, nothing shows). Loot or equip armour in the hideout or in a raid and it appears.
- Rig colours follow the item (drab, black, sand), not the clothing colourway, so the gear reads as gear.

### Transmog slots

- One transmog slot per gear slot: **Armour look**, **Pack look** (and **Headgear look** once that slot exists). Each is either
  **As equipped** (default), **Hidden** (owner, 6 Dec evening: transmog may hide equipped gear), or a chosen visual of the
  **same class** that the operator has unlocked.
- A visual is unlocked for transmog the first time the operator **loots** an item that shows it (owner, 6 Dec evening): the item
  enters the raid inventory or a body or container take lands it in the operator's kit. Kept in the save's `seen` list. When C31
  ships, gear already in the stash or kit counts as looted, so existing saves do not start empty.
- **Hidden is allowed** (owner decision): with armour equipped and its look set to Hidden, the model shows the bare militia clothes; the
  armour still protects as usual. With no armour equipped, nothing shows whatever the transmog says (transmog never adds gear that is
  not there). One switch, `EFC.cfg.transmogHide` (default `true`), turns Hidden off if PvP ever needs honest silhouettes.
- Cosmetic slots (face, headwear, eyes, top, trousers, footwear, gloves, colours) are never touched by gear. A future helmet would hide
  only the headwear piece, and the Appearance screen says so.

### Changing gear mid-raid

- The outfit id carries the gear visuals (see ids below), so equipping armour changes the id. The engine already swaps a soldier's
  geometry when its outfit id changes, locally and for remote players (`soldierLook` on a new `sk`, 09c-net.js:934); no rebuild code.
- To avoid a hitch, the raid load **pre-builds** the player's look with every gear visual its kit could produce (armour none/1/2/3
  times pack none/s/m/l, at most 16 geometries at `lo` plus the current one at `hi`), and the same for each remote player once their
  presence arrives. Budget: under 0.5 s total per player during the load screen.
- A dead body keeps the look it died in; looting its armour does not change the body (as today).

## How it works (technical)

### Look ids and outfit entries

- A look is a small object: `{ face, head, eyes, top, legs, feet, hands, col, cloth }` (each a short string id from the catalogue).
- The worn outfit adds the **gear visuals** after transmog: `{ armor, pack }` (`none` or a gear visual id).
- Its outfit id is `mil~` followed by the nine look ids joined with dots, then `~` and the two gear visuals, for example
  `mil~shw.none.dark.jkt.cargo.boot.fing.olive.redw~slim.none`. Parsing is strict: unknown parts, wrong count or an illegal pair
  (shemagh wrap plus a cap) parse to `null`. Locks are not checked when parsing (a remote player's level is theirs).
- **Lazy outfit entries**: at load, `84b-efc-militia-looks.js` defines a lazy getter on `SKINS` for every valid id, so `hasKey` (and
  therefore `skinId`, the net path and every engine lookup) accepts them, but the outfit object (`parts`, `gear`, `camo`, `model`,
  `tone`, `bulk`, `tagHead`) is only built on first read and then cached. If 100,000 getters turn out too slow to define (measure in
  C31-5: budget 20 ms at load), the fallback is to register an id on first sight: in `look:set` for the player and in an `efcFilter`
  on the incoming presence `sk` for remote players.
- `model(B, skin, hi)` for a militia outfit calls the piece builders in order: belt kit, top extras (collar, hood, pockets),
  trousers extras, footwear, gloves, face cover, headwear, armband, then the gear visuals (armour over the top, pack last). The engine
  vest is skipped (`parts.vest === false`, read by the `soldierVest` wrapper) unless the armour visual is the full carrier, which calls
  the original builder.
- The count of possible ids grows to about 1.6 million, so the lazy getters become a **register-on-first-sight** rule if the
  getters cost too much (C31-5 measures both).

### Save data (compatible with C30 progression and the workbench weapon-modding save)

- New storage key **`efc_look_v1`**, its own, like `efc_profile_v1` (C30) and the stash's `efc_stash_v1`. This package never reads or
  writes those two:
  ```
  { v: 1, looks: { default: Look }, tm: { default: { armor: 'auto', pack: 'auto' } }, seen: { default: { armor: [], pack: [] } },
    last: Look|null }
  ```
  `tm` holds the transmog choices (`auto` = as equipped, `hidden`, or a gear visual id), `seen` the gear visuals unlocked for
  transmog (first looted).
- `looks` is keyed by **operator id**, ready for the roster (MEMORY to-do 3, 4 operators recommended). Until a roster exists the key is
  `default`. When the roster lands, the roster package provides `profile:operator` (current operator id); this package asks it with
  `efcCall` and falls back to `default`, so no migration is needed.
- **Weapon finishes stay with the workbench**: weapon looks live on the weapon item (`Item.mods.finish`, CONTRACT.md) inside the
  stash save. This plan adds no weapon cosmetics.
- **Level locks** (owner: yes): a catalogue piece may carry `lvl: n` (table above). The store asks `efcCall('profile:get')?.level`;
  when C30 is absent the answer is `undefined` and every piece is open. A stored piece above the operator's level (after a reset) falls
  back to the default for that slot.
- **Gear is read, not saved**: the equipped armour and pack come from `EFC.inv.slots` (raid) or the stash loadout (hideout), on
  `inv:changed`. This package never writes inventory.
- **Mirror into the engine**: after every change (look, transmog or `inv:changed`) the composed id is written to `Settings.skin` and the engine settings are saved, so
  `skinMine()`, the viewmodel, the self-body, the killcam and the net presence all pick it up with no engine change. `efc_look_v1` stays
  the source of truth: on load, if `Settings.skin` is not a valid `mil~` id (an old save, or a Riposte outfit picked earlier), the stored
  look (or the default look) is written back.
- Load never throws. Corrupt JSON or unknown piece ids fall back piece by piece to the default look:
  balaclava, no headwear, no glasses, field jacket, cargo trousers, boots, fingerless gloves, olive drab, olive and sand.

### Services and events (through the core, CONTRACT.md)

| Name | Signature | Notes |
| --- | --- | --- |
| `look:get` | `() -> Look` | A copy of the current operator's look |
| `look:set` | `(partial Look) -> Look` | Merges, sanitises (illegal pairs fixed, locked pieces refused), saves, mirrors, emits `look:changed` |
| `look:random` | `() -> Look` | A plausible random look (one colourway, legal pairs); does not save |
| `look:skin` | `(Look, gear?) -> string` | The outfit id; gear defaults to the equipped gear after transmog |
| `look:transmog` | `(slot, visualId, 'auto' or 'hidden') -> boolean` | Refuses a visual not in `seen` or of another class |
| `look:gearVisual` | `(item or null) -> string` | The gear visual for an item (table above), `none` for null |
| `look:parse` | `(string) -> Look or null` | Strict |
| `look:catalogue` | `() -> { slot: [{ id, name, lvl? }] }` | For the screen |
| event `look:changed` | `(look, skinId)` | The operator preview and the viewmodel refresh on it |

### Online

- No protocol change. The look travels as the outfit id in the presence field `sk` that already exists. An old build that does not
  know `mil~` ids shows the Assault outfit (graceful). If C30 has already moved `NET_PROTO` to 19, nothing more is needed.
- Each remote look builds its geometry once on the guest (two levels of detail). Budget: under 40 ms per look on the laptop `#bench`,
  built while the raid loads (the presence arrives in the lobby), never on the first frame of a fight.

### First person

- Viewmodel sleeves take the top's colourway and texture, the hands take the glove piece (bare hands use the face skin tone). This is
  the engine's `vmSetLook` path; the militia outfit only has to provide `gear.glove`, the sleeve texture and a hand style.
- Weapon packs are deprecated (owner, 6 Dec evening: native viewmodel only), so every gun uses our own arms and follows the look.
- Armour does not show in first person (the camera sits inside the chest), only on the self-body shadow and to others.

## Cards (in order; each is one commit, `python3 build.py`, `python3 tools/dev/check_decl.py` and `node tools/dev/efc/smoke.mjs` before each)

Files owned by C31: `src/efc/84-efc-militia-parts.js`, `84b-efc-militia-looks.js`, `84c-efc-look-store.js`,
`50-efc-ui-appearance.js`, their tests and `tools/dev/efc/militia-sheet.mjs`. Every top-level name starts with `efc`/`EFC`.

### C31-0 Look-dev sheet (owner checkpoint)
- Size: small, no src.
- Three mock-up looks built with existing parts only (vest skipped, knit balaclava; the Harbour Guard cloth mask as a stand-in
  bandana; the hood as a stand-in shemagh) rendered as turnaround sheets with the pipeline of `character-sheets/render-sheets.mjs`
  (project files), next to an Assault Warden for scale.
- Delivered to Vincent for paint-over or a yes, before any piece is modelled. No commit to `src/`.
- Look reference (owner, 7 Dec): third-party insurgent concept, not in the repo; see the BD-20 card in `2026-12-06-burndown-roadmap.md`.

### C31-1 Rigless militia base
- Size: medium, about 300 lines.
- `84-efc-militia-parts.js`: `soldierVest` wrapper (skips when `parts.vest === false`), belt kit, Yantis armband, a
  fixed militia outfit `mil~` + default look registered directly (no catalogue yet), heavy build plus the torso tweak.
- Player default becomes that look (written to `Settings.skin`); Wardens untouched.
- Accept: build, check_decl, smoke; harness test `test-militia.mjs`: the outfit exists, `soldierGeometry` builds for `hi` and `lo`,
  the vest section is empty, hit volumes and the skeleton are identical to Assault, triangle count at or below Assault's. Turnaround
  sheet from `militia-sheet.mjs` (project files `character-sheets/militia/`).

### C31-2 Face covers (the ask's core)
- Size: medium to large, about 400 lines.
- Balaclava (knit head, eye opening, brow band), bandana (triangle surface over the lower face, knot and two short tails at the back),
  shemagh wrap (head wrap surface over the skull, cross wrap under the chin, eye slit, a static tail over the left shoulder), shemagh
  scarf (neck roll, pulled over nose and mouth), none (bare face). A `tagHead` for each so the head band sits on cloth.
- Glasses: none, dark, clear (engine part).
- Accept: `test-militia.mjs` builds every face cover with and without glasses; sheet with a head close-up row (front, three-quarter,
  side, back) for each cover. **Owner checkpoint** on the sheet before C31-3.

### C31-3 Clothes
- Size: large, about 500 lines.
- Tops (field jacket, hoodie, fleece, pullover), trousers (cargo, jeans, track), footwear (boots, trainers), gloves (bare,
  fingerless, work), headwear (watch cap, ball cap, boonie). Each a builder that adds surfaces over the base body, weighted to the
  same bones; tops hide nothing the arm IK needs (elbow and wrist).
- Accept: every piece builds alone and with every other slot at its default; the 50 baked rifle and pistol clips play without
  visible poke-through on a contact sheet of six poses (idle, aim, sprint, crouch, reload, prone) for each top.

### C31-4 Plain fabric and shemagh textures, colourways
- Size: medium, about 200 lines.
- `gearTextures` wrapper for `style: 'plain'` (weave, knit, twill, fade) and `style: 'shemagh'` (original two-colour check, fringe).
  Six colourways and four cloth colours as one table. Textures cached by colourway, not by look.
- Accept: texture count stays at or below colourways in use plus one per cloth colour; sheet strip of all colourways on one look.
  **Owner checkpoint**.

### C31-5 Catalogue, ids and lazy outfit entries
- Size: small to medium, about 150 lines.
- `84b-efc-militia-looks.js`: catalogue table (`EFC_LOOK_PARTS`), illegal pairs, compose and parse, lazy `SKINS` getters (or the
  register-on-first-sight fallback), outfit object factory.
- Accept: harness `test-looks.mjs`: compose then parse returns the same look for 1,000 random looks; every illegal pair and every
  malformed id parses to `null`; `skinId(id)` returns the id for a valid look and `assault` for garbage; load-time cost measured and
  logged (budget 20 ms).

### C31-6 Look store
- Size: small to medium, about 150 lines.
- `84c-efc-look-store.js`: `efc_look_v1`, services and event above, operator-keyed looks, mirror into `Settings.skin`, level-lock hook.
- Accept: `test-looks.mjs` adds: corrupt storage, unknown pieces, a Riposte id in `Settings.skin` replaced by the stored look, C30
  absent (all open) and present with a fake `profile:get` (locked piece refused), `profile:operator` absent and present.

### C31-7 Appearance screen
- Size: medium, about 250 lines.
- `50-efc-ui-appearance.js`: a hideout button "Appearance" (one line in the hideout markup, coordinated with C30's "Operator" button)
  opens a panel in the CRT bodycam style: the operator preview on the left (drag or arrow keys to turn; a "Face" button zooms to the
  head), one row per slot with previous and next buttons and the piece name, then Randomise, Reset and Done. Changes apply on Done;
  Escape cancels.
- Keyboard and pad: up and down move between rows, left and right change the piece, visible focus on every control, reduced motion
  turns the preview turn and zoom into instant cuts. The preview renders only when something changes (the existing operator renderer).
- Accept: Playwright `test-appearance.mjs`: open from the hideout, change every slot by keyboard, Done saves `efc_look_v1` and
  `Settings.skin`, Escape restores, the preview redraws once per change, focus is never lost; axe check on the panel.

### C31-8 First person
- Size: small, about 60 lines.
- Viewmodel sleeves and hands follow the look on `look:changed` (`vmSetLook`), bare-hand skin tone, glove styles.
- Accept: `test-militia-fp.mjs` screenshots the viewmodel for two looks with our own arms; the sleeve colour differs.

### C31-9 Online check
- Size: small, test only.
- Two-client test `test-looks-net.mjs` (run alone, as for the downed tests): host and guest pick different looks in the lobby; each
  sees the other's `mil~` id on the remote soldier, the geometry is built before the raid starts, the killcam shows the killer's look.
- Accept: test green; no `NET_PROTO` change.

### C31-11 Visual gear
- Size: medium to large, about 450 lines.
- In `84-efc-militia-parts.js` (or `84d-efc-militia-gear.js` if the parts file passes 600 lines): soft vest, slim plate carrier,
  satchel and frame pack builders; full carrier through the original `soldierVest`; rucksack through the engine pack part. The gear
  visual table by item id and class; the `~armor.pack` id segment; `inv:changed` recomposes the worn id and mirrors it.
- Pre-build at raid load (own look and every remote look, all gear combinations at `lo`).
- Accept: `test-militia-gear.mjs` (harness): each gear item gives its visual, a new armour item of tier 2 falls back to the slim
  carrier, equipping and unequipping changes `Settings.skin` and the soldier's geometry, no geometry is built on a frame after the raid
  starts. Sheet: one look with each armour and each pack. **Owner checkpoint** on the sheet.

### C31-12 Transmog slots
- Size: medium, about 250 lines.
- Store: `tm` and `seen`, service `look:transmog`, `seen` updated when gear is looted (on `inv:changed`, any armour or pack item in
  `inv:all`, plus a one-off scan of the stash at first load). Appearance screen: an "Armour look" and a "Pack look" row
  below the cosmetic rows, showing "As equipped", "Hidden" or a seen visual, with the note "Shows only while armour is equipped". Preview shows the
  equipped gear with transmog, and a "Gear on / off" toggle to judge the clothes alone.
- Accept: `test-looks.mjs` adds: a visual not in `seen` refused, a visual of another class refused, no armour equipped means no armour
  visual whatever `tm` says, Hidden on equipped armour gives the bare id segment `none` while protection is unchanged, looting (not
  equipping) adds to `seen`, `transmogHide` false refuses Hidden. `test-appearance.mjs` adds the two rows by keyboard.

### C31-10 Ship
- Size: small.
- Contact sheet of 12 random looks plus the defaults; perf note (build time per look, texture count) in `docs/perf.md`.
- Full suite on GitHub checks (`checks.yml` on the branch), then merge to `beta` and deploy; ROADMAP row and CHANGELOG line.

**Order:** C31-0, 1, 2, 3, 4, 5, 6, 11, 7, 12, 8, 9, 10 (visual gear lands before the screen, transmog after it; C31-10 ships last).

Estimated size: about 2,100 to 2,500 new lines, most of it in the piece and gear builders (C31-2, C31-3, C31-11).

## Lanes: which cards touch the outfit files

- **No card edits** `src/06ga-tenues.js`, `src/efc/81-efc-warden-outfits.js` or `src/efc/83c-efc-shield-look.js`. C31 only *calls* engine
  builders from 06ga/06g/06e (`skinSurf`, `gBox`, `gBand`, `skinMask`, `skinGear`, `skinTone`) and wraps two engine functions from its own
  files (`soldierVest` in C31-1, `gearTextures` in C31-4), the way 76-efc-bulk-body.js wraps `soldierGeometry`.
- **Shared runtime surfaces** (same lane as the outfit work, so do not run in parallel with other outfit cards): C31-1 and C31-4 (the
  wrappers change what every soldier geometry and texture build goes through), C31-5 (adds entries to `SKINS`).
- **Viewmodel lane**: C31-8 touches the look of the first-person arms (`vmSetLook` path); keep it away from the C25-3 viewmodel cards
  and the weapon-pack deprecation.
- **Outfit lane** also: C31-11 (gear builders, calls the original `soldierVest`).
- **Inventory**: C31-11 and C31-12 only *listen* to `inv:changed` and read `EFC.inv.slots`; no inventory or ITEMS file changes.
- **Hideout UI lane**: C31-7 and C31-12 (same screen); C31-7 adds one button to the hideout markup, next to operator progression's button.
- Independent: C31-0, C31-6, C31-9.

## Owner decisions (6 Dec 2026 evening) and what is still open

| # | Question | Decision |
| --- | --- | --- |
| 1 | Players militia only? | **Yes**, plus transmog slots so cosmetics stay independent of later gear |
| 2 | Armour on the model? | **Visual rigs**: start rigless, equipped armour and packs show (C31-11), transmog changes their look (C31-12) |
| 3 | Heavy build? | **Yes**, same as every outfit |
| 4 | Unlocks? | **Some pieces by level** (C30), table above; the three face covers free |
| 5 | Shemagh tail | **Static** |
| 6 | Weapon-pack sleeves | Moot: weapon packs deprecated, native viewmodel only |
| 7 | Scavengers | **Keep the poncho** |

| 8 | May transmog hide equipped armour? | **Yes** (Hidden option; `EFC.cfg.transmogHide` defaults to `true`) |
| 9 | When does a rig look unlock for transmog? | **When the item is first looted** (not first equipped) |

Nothing is open.

## Coordination

- **C30 progression** (`docs/plans/2026-12-06-operator-progression.md`): own key `efc_profile_v1`. This plan only reads `profile:get`
  for level locks and `profile:operator` for the roster, both through `efcCall`, both optional. Both plans add one hideout
  button; whichever lands second adds its button next to the other's.
- **Workbench weapon modding**: weapon finishes and parts stay on the weapon item in the stash save. This plan never touches
  `efc_stash_v1` or the weapon-mod services.
- **Warden outfits** (81-efc-warden-outfits.js): untouched. The militia watch cap is built here rather than calling `efcBeanie`, since
  packages do not call each other's functions.
