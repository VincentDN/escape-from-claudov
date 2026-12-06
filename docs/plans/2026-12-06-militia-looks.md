# Militia player looks and a simple cosmetic system (C31), plan only

Owner ask, 6 Dec 2026 (Vincent): "Add a plan for new player character models that resemble militia more, without chest rig, but with
balaclava, bandana or shemagh. Add a simple cosmetic system feature alongside that feature." Same evening: **plan only**, commit the
roadmap to `beta` so the cards are ready for the weekly burndown.

Status: **PLANNED, not started.** Nothing in `src/` changes until the owner says go. Package id **C31** (given by the roadmap
thread: C28 is the shooting range, C29 the Shield shouts, C30 operator progression, whose plan file still says C28).

## Reading of the ask (owner to confirm)

- **Players are the militia, Wardens stay the army.** The player's operator becomes a Yantesian irregular: civilian and surplus
  clothes, no helmet, **no chest rig or plate carrier**, a belt kit and a shoulder bag for magazines, and a face cover. The ten Riposte
  outfits and the new Sentry and Harbour Guard stay on the Wardens and scavengers. That gives a friend-or-foe read at bodycam distance
  from the silhouette alone (soft heads and slim torsos against helmets and plate carriers), on top of the existing arm bands.
- **"Simple cosmetic system"** means: a few slots (face cover, headwear, top, trousers, footwear, gloves, colours), each picked from a
  short list in one hideout screen with a live preview, saved per operator. No shop, no currency, no loot boxes. Everything is free at
  first; an optional level lock can come from operator progression (C30) later.
- **Purely visual.** Looks never change hit volumes, armour, speed or noise. The head hit sphere stays as it is.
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

- **Belt kit**: a belt with two rifle magazine pouches and a pistol magazine pouch at the hips, and a canvas **shoulder bag** across
  the body, hanging on the left hip. This is where the magazines live without a chest rig.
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

## How it works (technical)

### Look ids and outfit entries

- A look is a small object: `{ face, head, eyes, top, legs, feet, hands, col, cloth }` (each a short string id from the catalogue).
- Its outfit id is `mil~` followed by the nine ids joined with dots, in that order, for example
  `mil~shw.none.dark.jkt.cargo.boot.fing.olive.redw`. Parsing is strict: unknown parts, wrong count or an illegal pair (shemagh wrap plus
  a cap) parse to `null`.
- **Lazy outfit entries**: at load, `84b-efc-militia-looks.js` defines a lazy getter on `SKINS` for every valid id, so `hasKey` (and
  therefore `skinId`, the net path and every engine lookup) accepts them, but the outfit object (`parts`, `gear`, `camo`, `model`,
  `tone`, `bulk`, `tagHead`) is only built on first read and then cached. If 100,000 getters turn out too slow to define (measure in
  C31-5: budget 20 ms at load), the fallback is to register an id on first sight: in `look:set` for the player and in an `efcFilter`
  on the incoming presence `sk` for remote players.
- `model(B, skin, hi)` for a militia outfit calls the piece builders in order: belt kit, bag, top extras (collar, hood, pockets),
  trousers extras, footwear, gloves, face cover, headwear, armband. The vest is skipped (`parts.vest === false`, read by the
  `soldierVest` wrapper).

### Save data (compatible with C30 progression and the workbench weapon-modding save)

- New storage key **`efc_look_v1`**, its own, like `efc_profile_v1` (C30) and the stash's `efc_stash_v1`. This package never reads or
  writes those two:
  ```
  { v: 1, looks: { default: Look }, last: Look|null }
  ```
- `looks` is keyed by **operator id**, ready for the roster (MEMORY to-do 3, 4 operators recommended). Until a roster exists the key is
  `default`. When the roster lands, the roster package provides `profile:operator` (current operator id); this package asks it with
  `efcCall` and falls back to `default`, so no migration is needed.
- **Weapon finishes stay with the workbench**: weapon looks live on the weapon item (`Item.mods.finish`, CONTRACT.md) inside the
  stash save. This plan adds no weapon cosmetics.
- **Level locks (optional, later)**: a catalogue piece may carry `lvl: n`. The store asks `efcCall('profile:get')?.level`; when C30 is
  absent the answer is `undefined` and every piece is open. No piece is locked in the first catalogue.
- **Mirror into the engine**: after every change the composed id is written to `Settings.skin` and the engine settings are saved, so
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
| `look:skin` | `(Look) -> string` | The outfit id |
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
- **Weapon packs** (80-efc-fppack.js: M4, AK-47, G3, L96, Remington 870, SPAS-12) bring their own photographed arms and sleeves.
  They will not follow the look. Option in C31-8: tint the pack's sleeve material towards the colourway (owner question 6).

## Cards (in order; each is one commit, `python3 build.py`, `python3 tools/dev/check_decl.py` and `node tools/dev/efc/smoke.mjs` before each)

Files owned by C31: `src/efc/84-efc-militia-parts.js`, `84b-efc-militia-looks.js`, `84c-efc-look-store.js`,
`50-efc-ui-appearance.js`, their tests and `tools/dev/efc/militia-sheet.mjs`. Every top-level name starts with `efc`/`EFC`.

### C31-0 Look-dev sheet (owner checkpoint)
- Size: small, no src.
- Three mock-up looks built with existing parts only (vest skipped, knit balaclava; the Harbour Guard cloth mask as a stand-in
  bandana; the hood as a stand-in shemagh) rendered as turnaround sheets with the pipeline of `character-sheets/render-sheets.mjs`
  (project files), next to an Assault Warden for scale.
- Delivered to Vincent for paint-over or a yes, before any piece is modelled. No commit to `src/`.

### C31-1 Rigless militia base
- Size: medium, about 300 lines.
- `84-efc-militia-parts.js`: `soldierVest` wrapper (skips when `parts.vest === false`), belt kit, shoulder bag, Yantis armband, a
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
- Size: small, about 80 lines.
- Viewmodel sleeves and hands follow the look on `look:changed` (`vmSetLook`), bare-hand skin tone, glove styles.
- Option (owner question 6): tint the weapon packs' sleeve material towards the colourway.
- Accept: `test-militia-fp.mjs` screenshots the viewmodel for two looks with our own arms; the sleeve colour differs.

### C31-9 Online check
- Size: small, test only.
- Two-client test `test-looks-net.mjs` (run alone, as for the downed tests): host and guest pick different looks in the lobby; each
  sees the other's `mil~` id on the remote soldier, the geometry is built before the raid starts, the killcam shows the killer's look.
- Accept: test green; no `NET_PROTO` change.

### C31-10 Ship
- Size: small.
- Contact sheet of 12 random looks plus the defaults; perf note (build time per look, texture count) in `docs/perf.md`.
- Full suite on GitHub checks (`checks.yml` on the branch), then merge to `beta` and deploy; ROADMAP row and CHANGELOG line.

Estimated size: about 1,400 to 1,800 new lines, most of it in the piece builders (C31-2 and C31-3).

## Lanes: which cards touch the outfit files

- **No card edits** `src/06ga-tenues.js`, `src/efc/81-efc-warden-outfits.js` or `src/efc/83c-efc-shield-look.js`. C31 only *calls* engine
  builders from 06ga/06g/06e (`skinSurf`, `gBox`, `gBand`, `skinMask`, `skinGear`, `skinTone`) and wraps two engine functions from its own
  files (`soldierVest` in C31-1, `gearTextures` in C31-4), the way 76-efc-bulk-body.js wraps `soldierGeometry`.
- **Shared runtime surfaces** (same lane as the outfit work, so do not run in parallel with other outfit cards): C31-1 and C31-4 (the
  wrappers change what every soldier geometry and texture build goes through), C31-5 (adds entries to `SKINS`).
- **Viewmodel lane**: C31-8 touches the look of the first-person arms (`vmSetLook` path, optionally the fppack sleeve tint); keep it away
  from the open weapon-pack and C25-3 viewmodel cards.
- **Hideout UI lane**: C31-7 adds one button to the hideout markup, next to operator progression's button.
- Independent: C31-0, C31-6, C31-9.

## Open questions for the owner (provisional answers are what the cards build)

1. **Players militia only** and the Riposte outfits for Wardens only? (Provisional: yes. The engine's Outfits screen stays hidden.)
2. **Armour**: with an armour item equipped, does the body stay rigless (armour invisible, provisional) or show a slim plate carrier over
   the clothes (truer to what protects you, but it brings the chest rig back)?
3. **Heavy build** on militia like every other outfit? (Provisional: yes.)
4. **Unlocks**: everything free now (provisional), with level locks from C30 later?
5. **Shemagh tail**: static (provisional) or simulated cloth like the Breach poncho (costs CPU per soldier)?
6. **Weapon pack arms**: leave their own sleeves, or tint them towards the colourway?
7. **Scavengers** in militia pieces too (they are irregulars) or keep the Breach poncho? (Provisional: keep, decide after C31-4.)

## Coordination

- **C30 progression** (`docs/plans/2026-12-06-operator-progression.md`): own key `efc_profile_v1`. This plan only reads `profile:get`
  for optional level locks and `profile:operator` for the roster, both through `efcCall`, both optional. Both plans add one hideout
  button; whichever lands second adds its button next to the other's.
- **Workbench weapon modding**: weapon finishes and parts stay on the weapon item in the stash save. This plan never touches
  `efc_stash_v1` or the weapon-mod services.
- **Warden outfits** (81-efc-warden-outfits.js): untouched. The militia watch cap is built here rather than calling `efcBeanie`, since
  packages do not call each other's functions.
