# Escape From Claudov: roadmap

Development paused 3 December 2026 for omnimovement. See the [archived build](https://github.com/VincentDN/escape-from-claudov/blob/omnimovement-development-paused/PAUSED-OMNIMOVEMENT.md) and [realism pivot](plans/2026-12-03-realism-pivot.md).

Single status page for the whole project. Updated 6 December 2026, evening (next steps re-ranked; the older tables below date from 28 November). The linked handoffs record what is done, what is assigned, and what needs the owner.

## Next steps (re-ranked 6 December 2026, evening)

Partisan is parked; the focus is the core shooter and combat feel, with V4R as the reference.

**Engine: we stay on three.js** (owner, 6 Dec 2026). The engine-choice question is closed; no move to Godot, Unity or
Unreal. Reopen only if a real-GPU `#bench` misses 60 fps after C7 and a renderer upgrade, the art target turns photoreal,
or public PvP with anti-cheat or consoles become goals. This also unblocks the r147 to r187 upgrade spike (step 15).

### Done and on `beta` on 6 December 2026

| What | Where |
| --- | --- |
| **Maps trimmed to three:** Claudov, Khamsin and Simoun; the other seven flagged `dep` (code kept, `?cartesRetirees=1`). **Simoun raidable** with hand-made raid data. | `src/02-map.js`, `src/efc/82-efc-simoun-raid.js`, `test-simoun-raid.mjs` |
| **Full test suite green**: 11 failures from deliberate changes fixed, `checks.yml` now runs on every beta push, K9 closed. | `docs/bugs-2026-12.md` |
| **C27 hit reactions**: Warden stagger (C27-1), balance arm, spasm and tip-over as a powered partial ragdoll (C27-2 to C27-4), **near-miss cues** (whiz and a CRT edge hint; no ringing from gunfire). | [plan](plans/2026-12-06-hit-reactions.md) |
| **C4 Marksman Warden**: rooftop perches on any map, big scope glint, bark lead, roof-only dashes, falls when killed. | `82-efc-marksman.js`, `82b-efc-marksman-glint.js`, `test-marksman.mjs` |
| **C4 Shield Warden**: frontal shield to flank or break, charge, bash with knockback and daze, one-handed revolver, own shouts, Riot outfit. | `83-efc-shield-warden.js`, `83b`, `83c`, `test-shield-warden*.mjs` |
| **Fire selector**: real modes per gun, FAMAS three-round burst, B or pad D-pad right. | dbf7a9d |
| **Inventory foley**: weighty close-mic sounds by item class and weight, hideout, stash and raid. | 24d55ad |
| **Barks times four** (16 takes per bank) and a distant, garbled lost-contact radio. | 50d8d6c |
| **C7 performance, part 1**: screen effects CPU from 10.5 ms to 0.02 ms a frame. | `docs/perf.md` |
| **Weapon packs deprecated** (owner, 6 Dec): every gun is back on our own models and animations; the pack work is kept on branch `external-weapon-pack-animation-bakes`. | that branch |
| Owner polish: execution horror, lost-contact radio call, Wardens fight from cover, long and short rifle slots, anthem and lament on the radios, title screen with camp walla, Sentry and Harbour Guard outfits. | `SOL-PROGRESS.md` (6 Dec) |

### Ranked open work

| Order | What | Notes and needs |
| --- | --- | --- |
| 1 | **P0 (owner, 7 Dec): C35 FPS weapon rework, models, hands and animation, sound**: every gun rebuilt natively; modelled gloved hands with reloads to the Ravenfield reference; layered, animation-synced handling sound to the Sandstorm reference ([analyses](research/fps-weapon-rework/)); at the quality of the AK-15K and RPK (bolt, charging handle, selector, CNC grips, rails), then the attachments, on the same anchors so the animation keeps working. Colour reference: subtle dark plus tan or olive drab two-tone, accented knobs and dials (IMBEL IA2). Rough idea: "weird guns" such as the IMBEL IA2 and the vz. 58 instead of more M4s and AKs. | Owner, 7 Dec. Card BD-24: contract test, detail kit, AK-47 pilot for the owner, then batches by family. |
| 1b | **P1 (owner, 7 Dec): C38 sights, muzzle effects and tracers**: iron sights line up with where the shot lands on every gun (measured calibration, shots follow the sight line in aim), flash, smoke and sparks start at the real barrel tip, and nicely visible tracers on every 4th round. | Card BD-27, [plan](plans/2026-12-07-sights-muzzle-tracers.md) with the measured errors and three owner decisions. |
| 2 | **Beta "Update List" popup** (owner, 6 Dec): on the beta build only, a small popup after the title lists the latest changelog and a "Needs testing" checklist; once per new build, reopen from the menu. | Card BD-00. Uses `EFC_BETA_PAGES` from `build.py`; new `docs/beta-test.md`. |
| 3 | **P1 (owner, 7 Dec): C36 soldier pain voices, plate hits and squad reactions**: distinct yelps, grunts and "urgh" sounds when a soldier is hit, goes down or takes a hit on his plates; plates for hostiles with their own hit sound; squadmates react by callsign ("Fuck, Echo is down!", "Plates! They hit plates! I'm good!"). | Card BD-25. **Code on beta 7 Dec** (src/efc/45g-efc-pain.js, plates, callsigns, look at the body, lines; test-pain). Voices on beta 7 Dec: pack `pain` (pain voices, plate hits) and new `barks` keys, cut by tools/sfx/c36_pain.py; listen on #c21. Open: owner listen and tuning; old Warden barks in Imperial (follow-up). |
| 4 | **Flaky two-player Shield Warden test** (`test-shield-warden-net.mjs`), plus the older failures in `check_i18n`, `test-warden-pace` and `test-warden-outfits`. | Keep the suite green; never loosen a check to pass. |
| 5 | **C25-3c support hand** stays on the handguard through aim, recoil, sprint and reload. | Before 4 and 5 (same viewmodel files). |
| 6 | **Bren rear-sight leaf**: fold or hide the tall leaf while aiming so the sight line is clear. | Part of an unnamed body mesh. |
| 7 | **C25-3 turn and stop inertia**: weapon over-rotation on turns and overshoot on stops, from the V4R numbers. | Tunable in the F12 range panel. |
| 8 | **C4 Breacher Warden**: shotgun, pushes rooms, flashbang or grenade bark first. | Telegraph rule: bark 0.6 s before acting. |
| 9 | **C4 Heavy Warden**: slow, armoured, LMG suppression with a suppress bark. | Uses the heavy outfit build. |
| 10 | **C5 AI upgrade** for every hostile: flank, fall back, grenades, all telegraphed. | Cards first, then C5-1. Builds on the 6 Dec cover AI. |
| 11 | **C27-5 player stagger and C27-6 tuning.** | Rest of C27. |
| 12 | **C11 raid map and extract flares**: `M` opens a full-screen map with extracts and points of interest; green smoke over open extracts. | Bodycam OSD style. |
| 12b | **Mid priority (owner, 8 Dec): C39 body-recovery raid**: after a solo death, "Raid again" respawns you in the same raid with the free kit to loot your body back; Wardens you killed stay dead, but extra squads now patrol around your body. A tooltip on the button explains it. | Card BD-28, [plan](plans/2026-12-08-body-recovery-raid.md), R1 to R6, about 2 sessions. Owner decisions D1 to D5 (defaults in the plan). Solo first. |
| 12c | **C40 looting upgrade** (owner, Sheepdog 7 Dec): a killed Warden drops **the gun he was carrying** as its own distinct world item (today his body is a container with a random `warden` loot roll, so you get nothing or a different gun); **his body itself is the lootable** (no separate crate spawns); a **thin white outline** on every lootable thing you can interact with; the **F to loot prompt is quieter** and only appears after you look straight at the object for about a second. | Card BD-29. Host authority: the gun drop and body contents are host-decided and replicated. Touches `40-efc-wardens.js` (`world:body` on death), `24-efc-loot-tables.js`, `50-efc-ui-raid.js` (F prompt). Pairs with BD-28 (looting your own body). |
| 12d | **Sadder Yantesian lament** (owner, Sheepdog 7 Dec): the female "Lai-lo Yantis" takes on the radios sound too saccharine; it should be sad. New takes, then replace `radio-lailo-a/b.ogg`. | Card BD-30. ElevenLabs music (approved spend for C21-era audio); download on the owner's PC; audio stays muted on his PC. |
| 13 | **C26 world art grade**: warm sand, cool shade, bright exposure, flatter textures, behind a Video setting. | From the bodycam brief's target screenshot. |
| 14 | **P2 (owner, 6 Dec, ranked 7 Dec): C37 "This Is Yantis" intro animatic**: slow pans past a stone church and the snow-capped central range of Yantis ("This is YANTIS..."), helicopters overhead, occupiers loading civilians onto a truck, hands behind their backs, an execution shown without gore; title cards "THEY HAVE TAKEN IT FROM YOU", "THEY HAVE TAKEN YOUR LAND"; then the title screen. | Card BD-26. Khor Virap photos as mood reference (not in the repo). Same mountain as the hideout balcony view. |
| 15 | **C7 performance, part 2** (lens grain, title grade). | **Waits on the owner's `#bench` run on the laptop.** |
| 16 | **C21 sound leftovers**: C21-8 source-side space, C21-9 gear rustle and wind (C21-1 real guns by distance is done, eafb115). | |
| 17 | **three.js upgrade spike**, r147 to r187 (WebGPU renderer with WebGL 2 fallback), on `#range` only. | Unblocked by the three.js decision. |
| 18 | **C28-4** last shooting-range card; **C17-2 to C17-4** first-person legs. | |
| 19 | **C6 rival raider squads**, then **C8 raid balance** from scripted raids. | After C5. |
| 20 | **C30 operator progression**: XP from raids, levels, a perk board; slow-mo becomes the Time Dilation perk (20 % at rank 1, deeper with upgrades). | [Plan](plans/2026-12-06-operator-progression.md), C30-1 to C30-8, about 4 sessions. Owner questions in the plan. |
| 21 | **Weapon modding W1 to W12**: every raid gun takes parts, parts drop as loot (gunsmith toolboxes), Partisan-style 3D bench as our own code, optics that aim true, field mods. | [Plan](plans/2026-12-06-weapon-modding.md), about 8 to 10 sessions. Owner decisions M1 to M6. Replaces the platform part of C2 and C3. |
| 22 | **C31 militia player looks and cosmetics**: players as militia (no helmet or chest rig; balaclava, bandana or shemagh), Wardens stay army; a simple free cosmetic screen in the hideout, purely visual. | [Plan](plans/2026-12-06-militia-looks.md), C31-0 to C31-12 (visual gear and transmog added 6 Dec), about 6 to 8 sessions. C31-0 look-dev sheet is a gate for the owner. Owner questions in the plan. |
| 23 | **C32 range rebels**: three militia rebels in relaxed poses on the range's radio platform (one smoking against the wall, one arms crossed on the railing); they look at you only up close; the arms-crossed one offers "Show controls", a popup of every control from the live key binds. | Owner, 7 Dec. Card BD-21. **Needs the militia models (C31).** |
| 24 | **C34 rebel hideout**: the whole shooting range becomes a militia hideout inside a mountain cave (rock walls, steel frame, camo nets over a daylight opening, bulbs and lanterns, sandbags, weapon rack, rebels), hidden in the mountains with a balcony looking out on a big blue snow-capped mountain, the central range of Yantis (Khor Virap photos as mood reference, kept out of the repo, shared with C37). | Owner, 7 Dec, with a [keyframe](range-hideout/2026-12-07-keyframe-range-from-spawn.jpg). Card BD-23. Rebels need C31 and C32; the cave can start earlier. |
| 25 | **C33 omnimovement, second attempt** (low priority): recreate Call of Duty style body movement in first and third person in three.js, starting from the paused C18 work. | Owner, 7 Dec. Card BD-22. **Waits on the owner's reference footage** (first and third person). |

**Burndown:** every row above is a ready-to-run card in
[`plans/2026-12-06-burndown-roadmap.md`](plans/2026-12-06-burndown-roadmap.md) (BD-00 to BD-20, with lanes, waves and the
one-line prompt). The progression, modding and militia rows can run in parallel with the combat rows; the waves mix them.

**Parked with Partisan** (do not start): C2, C3 and C14 Partisan and Second World War weapons, and the Partisan split from
step S3 on ([plan](plans/2026-12-05-partisan-split.md)). **Paused** since the realism pivot: C9 and C18 omnimovement (second attempt: row 23).

**Waiting on the owner:** Call of Duty movement footage for omnimovement (row 23); `#bench` on the laptop; slow prone and mantle (D2, D3, C24); K8 stash names
(one line or two); C12 dirty-lens reference image; look feedback on the Shield Warden; a listening pass on the barks.

## Done and merged on `main`

| Area | What | Where it was specified |
| --- | --- | --- |
| Vertical slice | Raid mode, items and stash, host-owned loot, squads lobby, Wardens, menus, Claudov map | `docs/PLAN.md`, `docs/briefs/` |
| Polish pass 1 | Hidden spawns and Warden numbers, Partisan handling foley, Warden pace and low ready, leaning, thumbnails, workbench main screen, music and harbour ambience, free SKS loadout, fork credit line | `docs/plans/2026-11-14-polish-pass.md` P1 to P7 |
| Handoff T1 to T7 | English page metadata, panel events, bench radio, changelog 0.2.0, full test suite in Actions, holster sound, weapon-check proposal | `docs/HANDOFF.md` |
| Handoff A1 to A9 | Performance route (`#bench`), StG 44 in raids, Scavengers, host migration, container collision, grid inventory data, grid interactions, operator inventory screen, attachments and the hideout workbench | `docs/HANDOFF-ASTRA.md` |
| Other | Raid-only game (team deathmatch retired), Partisan opening scene and StG 44 studio in `showcase/`, ElevenLabs and CC0 handling takes, Partisan radio tracks | git log |

## Open: third track, tasks C0 to C16

**Design rule (owner, 26 November 2026): telegraphing.** Hostiles announce what they are about to do (spotting, flanking,
grenades, suppressing, falling back and more) with a caption and a radio voice line, early enough for the player to react.
Every enemy and AI feature from C16 on emits its bark.

Detailed in [`docs/HANDOFF-CODEX.md`](HANDOFF-CODEX.md) and split into step-by-step cards in [`docs/CODEX-SOL-TASKS.md`](CODEX-SOL-TASKS.md). The owner moved C15 to the next open priority on 27 November 2026. Agents on a five-hour token window work by section 0 of the task cards and keep [`docs/SOL-PROGRESS.md`](SOL-PROGRESS.md) up to date after every step. Each task ends on its own
mergeable branch.

| Order | Task | What | Size |
| --- | --- | --- | --- |
| deprecated | L0 | Art style lab (deprecated 5 Dec 2026, superseded by the shooting range; menu entry removed, `#artlab` still opens): `#artlab` loads Claudov empty with live dials (retro/PS1 dither, lens, colour), presets, A/B split, copy and paste of settings (`docs/artlab/README.md`); done, merged into `beta` and live at `/beta/#artlab`; waiting for the owner's chosen settings | medium |
| first | K1 to K10 | Make `beta` green: K1 to K5, K7 and K10 done (26 November); open are K6 (flaky online lean timing), K9 (flaky SKS time-to-kill order) and K8 (stash names, waits on the owner) | small |
| done | C0 | Finish the grid inventory: raid drag test (`test-inventory-drag.mjs`), R-key test (`test-inventory-keys.mjs`), unmount cue and one shared sound gap (cards C0-1 to C0-4, PR #15 on `beta`); K10 added a "Drop here to leave it on the ground" zone under the operator, since the raid panel fills the screen | small |
| 1 | C1 | Raid-start weapon check (P9), from the T7 proposal | medium |
| 2 | C9 | Omnimovement: dives, slides, prone in every direction, weapon canting with the body | very large, two parts |
| done | C15 | Minimal HUD hides ammo and weapon name in raids. Tap R to reload and hold R to check the magazine. See [Raid HUD](hud.md). | medium |
| done | C13 | Weapon handling and workbench Foley. The [shot list](weapon-foley-shot-list.md) covers four takes per applicable action and family. | medium to large |
| done in beta | C19 | Platform gunfire pass. Two new first-person takes for each of 17 firing profiles, using ElevenLabs attacks layered into CC0 recordings. Verify nearby, distant and suppressed routing and C13 reload coverage in the [beta checklist](../outbound/BETA_PLAYTEST_CHECKLIST.md). | medium |
| 4 | C16 | Enemy combat barks: every hostile action announced before it happens, with an on-screen caption and an ElevenLabs radio voice in an invented gibberish language (owner, 26 November); plus a downed state and the execution of a downed player (a hostile walks up, taunts, draws a pistol, last line, finishing shot), telegraphed so teammates can save them | large |
| 4b | C2 | Partisan modern weapons, batch 1: AK-15K, AK-74M Zenitco, RPK, M16, G3. Integrate Partisan’s modding system and assets with Riposte’s base weapons in the same workbench. Use the StG 44 bench only for lighting, background, floor and canted weapon view. | large |
| 5 | C11 | `M` opens a full-screen map with extracts and points of interest; green smoke flares over open extracts | medium |
| 6 | C12 | Dirty lens, lens flare and bloom when looking at light sources | medium |
| 8 | C3 | Remaining modern weapons (MK14, SPEAR) and every remaining attachment through the same Partisan modding system | large |
| 9 | C4 | Marksman and Shield done on beta (6 Dec 2026); Breacher and Heavy open (Next steps 6 and 7) | medium to large |
| 10 | C5 | AI behaviour upgrade for every hostile | large |
| 11 | C6 | Rival raider squads | large |
| 12 | C7 | Optimisation: part 1 done 6 Dec 2026 (screen effects); part 2 waits on `#bench` | medium |
| 13 | C8 | Raid balance from scripted raids | medium |
| 14 | C14 | Second World War weapons: PPSh-41, Bren, Chauchat (in, but after the modern ones) | large |
| done | C10 | Clean, modern menu fonts instead of the stencil face | small |

## Planned: C17 first-person lower body and C18 Omnimovement 2 (owner, 27 November 2026)

Cards in [`docs/plans/2026-11-27-omnimovement-2.md`](plans/2026-11-27-omnimovement-2.md) and in the table of
[`docs/CODEX-SOL-TASKS.md`](CODEX-SOL-TASKS.md), for Sol or Astra, after C15 is on `beta`.

| Task | What | Size |
| --- | --- | --- |
| C17 | The player always sees their own legs and feet in first person, in every stance and move (C17-1 to C17-4) | medium |
| C18 | Omnimovement 2, aimed at the feel of Black Ops 6: hold-to-dive in any direction, landings by direction (backward dive lands on the back), free look and firing in the air, momentum chains, per-phase camera and weapon choreography, our own authored body clips made in a new `#omnilab` editor, online replication (C18-1 to C18-16) | very large |

## Realism pivot: C20 to C27 (owner, 3 to 4 December 2026)

Plans in [`docs/plans/2026-12-03-realism-pivot.md`](plans/2026-12-03-realism-pivot.md),
[`docs/plans/2026-12-03-realistic-combat-sound.md`](plans/2026-12-03-realistic-combat-sound.md),
[`docs/plans/2026-12-05-v4r-shooting-drill.md`](plans/2026-12-05-v4r-shooting-drill.md) and the owner's full
[Claudov BODYCAM rebuild brief](plans/2026-12-03-bodycam-rebuild.md) (with its screenshots and sources).

| Priority | Task | What | Size |
| --- | --- | --- | --- |
| P0 | C20 | Roll back omnimovement to Riposte movement; omni kept on `omnimovement-development-paused` | medium |
| P0 | C21 | Realistic combat sound | large |
| P1 | C22 | Bodycam lens: vignette with a fisheye feel | medium |
| P2 | C23 | Animation feel. **Base reference: the V4R drill (C25)**, owner, 4 December 2026; the bodycam frame review is secondary | large |
| P2 | C25 | **V4R shooting drill.** A scripted `#drill` compared motion for motion with the owner's UE4 V4R demo; match its animation style, smoke puffs, bullet trails and muzzle flashes to 90 % or more. Style only: no weapons, sounds or other assets copied from the demo | large |
| P2 | C26 | **Bodycam art style and overlay HUD:** the art style of the brief's target screenshot, a small compass as the only raid HUD, ammo type and health only during Check Mag (HUD parts done 5 Dec 2026; round-2 OSD with Yantis decode done as C26-4/C26-5 on 5 Dec; world art style open) | medium |
| P2 | C27 | **Balance and tipping hit reactions:** non-fatal hits make soldiers stagger, fight to stay upright or spasm; hard hits tip them over (partial powered ragdoll) | large |
| P2 | C28 | **Shooting range** (`#range`, main menu): every weapon on a table, laid out like the V4R demo's range; the animation test level. C28-1, C28-2 (F12 animation debug panel), C28-3 (grenades, knives), C28-5 (projected Yantis wall text) and C28-6 (combat room with harmless Wardens and a reset button, movement room for vault and mount tests) done 5 Dec 2026, C28-4 open ([plan](plans/2026-12-05-shooting-range.md)) | medium |
| P3 | C24 | Optional realism re-adds: slow prone, mantle, free-look | medium |

## Waiting on the owner

These cannot be done by an agent in a cloud sandbox:

1. **Play it.** Feel, pacing, difficulty, loot values and the music choice have only been checked by tests. A written list of
   what feels wrong is the most valuable input for C5, C7 and C8.
2. **Performance numbers from a real GPU.** Open the deployed game with `#bench` on the target laptop, run all qualities and
   send the JSON report (`docs/perf.md`). Optimisation part 2 starts from it.
3. **A real-internet raid.** All network tests run two pages in one browser. Two machines on different networks, one raid,
   loot, die, extract, and the host leaving mid-raid: note what breaks.
4. **Soldier animations.** Download the Mixamo animations from your own account; step by step in
   [`outbound/TODO_VINCENT_MIXAMO.md`](../outbound/TODO_VINCENT_MIXAMO.md). Until then soldiers use the engine's procedural poses.
5. **Repository settings.** Make `main` the default branch and allow it in the Pages environment, so pushes to `main` deploy.
6. **Public-server squads.** The engine's public lobby server is not in this repository; squads work in private lobbies only.
   Decide whether a server is in scope at all.
7. **Record the V4R reference drill (C25).** The demo is on your PC (`C:\Games\bkitV4Rdemo`). Play the six-step drill in
   section 0 of the [C25 plan](plans/2026-12-05-v4r-shooting-drill.md) and capture it at 60 fps, 1080p. C25-2 and the
   C25 score wait on that capture. A Remote Control session on your PC can do the capture if you prefer.

## Out of scope until the owner says otherwise

Traders and a currency economy, quests, weapon durability, limb health, a dedicated authoritative server and anti-cheat,
phones and touch, more maps.
