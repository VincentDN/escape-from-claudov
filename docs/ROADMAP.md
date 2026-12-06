# Escape From Claudov: roadmap

Development paused 3 December 2026 for omnimovement. See the [archived build](https://github.com/VincentDN/escape-from-claudov/blob/omnimovement-development-paused/PAUSED-OMNIMOVEMENT.md) and [realism pivot](plans/2026-12-03-realism-pivot.md).

Single status page for the whole project. Updated 6 December 2026 (next steps only; the tables below date from 28 November). The linked handoffs record what is done, what is assigned, and what needs the owner.

## Next steps (assessed 6 December 2026, owner notes added the same day)

Partisan is parked; the focus is the core shooter and combat feel, with V4R as the reference.

| Order | What | Owner notes and needs |
| --- | --- | --- |
| done | **Maps: keep three.** Only Claudov, Khamsin and Simoun are offered; the other seven are flagged `dep` in `src/02-map.js` (code kept, `?cartesRetirees=1` reopens them). Simoun is raidable since 6 Dec 2026 with hand-made raid data (`src/efc/82-efc-simoun-raid.js`: five hidden inserts in tin shacks, four Warden posts, three extracts, 33 loot spots, pisé cover; checked by `tools/dev/efc/test-simoun-raid.mjs`), so the raid picker offers all three. | Owner, 6 Dec 2026. |
| 1 | Green the full test suite (`run-all.sh` over http). Known failures: `test-ui` credits list, `test-music` (e). | Run alone (CPU load breaks net tests). |
| 2 | C25-3c support hand stays on the handguard. | Before 3 and 4 (same viewmodel files). |
| 3 | Pilot the Infima Tactical FPS Animation Pack, Assault Rifle ([research](research/fps-anim-packs/infima-tactical-ar.md)), baked offline (Route B). | Owner buys it on Fab (about EUR 67). |
| 4 | C25-3 turns and stops: weapon inertia and stop overshoot from the V4R numbers. | After 2 and 3. |
| done | Lament takes on the range radio (0aa1123, 6 Dec 2026). | |
| 6 | C27 hit reactions: cards, then stagger first. **Add near-miss indicators** when a player is nearly hit. | Owner, 6 Dec 2026. **C27-1 stagger and C27-N near-miss done** (6 Dec, [plan](plans/2026-12-06-hit-reactions.md)); C27-2 balance arm, C27-3 spasm and C27-4 tip-over done the same day; open C27-5 player stagger, C27-6 tuning. |
| 7 | C7 performance pass on the 5 Dec screen effects (lens, shot FX, flash, HDR, spaces). Part 1 done 6 Dec: effects CPU 10.5 ms to 0.02 ms a frame (bodycam compass layout), see `docs/perf.md`. | Part 2 needs a `#bench` run on the target laptop (lens grain, title grade). |
| 8 | C4 Marksman Warden. **High, static positions on several maps** (rooftops and other high points); a **very clear scope glint** and telegraphing (bark) before he starts shooting; he **moves only across rooftops**; when killed he **falls down** from his position. | Owner, 6 Dec 2026. **On `beta`** (6 Dec): `src/efc/82-efc-marksman.js` (host brain, perches from the nav grid of any map, one per raid out of the Warden number), `82b-efc-marksman-glint.js` (glint, roof fall, `p.mks` for guests), test `tools/dev/efc/test-marksman.mjs`, shot `tools/dev/efc/marksman-shot.mjs`. Simoun gets one too (perches derived, no hand-made data). Tempest storm-cloak outfit, L96. Range combat room: `efcCall('mk:make', bot)`. |
| 8b | C4 **Shield Warden** (new enemy type). A frontal ballistic shield: you have to **flank him** to shoot him, or deal **serious damage to break the shield**. His AI **charges** you; if he connects in melee he **bashes, knocks you back and dazes you**. Strongly telegraphed: **special voice lines for the charge and for the wind-up** before the bash (new bark cues, own voice like the elite Wardens). Shoots a **revolver** one-handed from behind the shield. | Owner, 6 Dec 2026. **Built 6 Dec 2026 (on beta)**: src/efc/83-efc-shield-warden.js (AI, shield health, host authority, net 'shw'/'shh'/'shb'), 83b-efc-shield-model.js (shield and revolver models, player shove and daze); tests test-shield-warden.mjs and test-shield-warden-net.mjs. Shouts: pack barks_shield (tools/sfx/c29_shield_barks.py, docs/audio/c29). |

Open owner decisions: buy the Infima pack; confirm "stay on three.js" (blocks the r147 to r187 spike only); slow prone and
mantle (D2, D3); K8 stash names; C12 reference image.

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
| 9 | C4 | Marksman, Breacher, Heavy and Shield enemy types (Shield Warden added by the owner, 6 Dec 2026; see Next steps 8b) | medium to large |
| 10 | C5 | AI behaviour upgrade for every hostile | large |
| 11 | C6 | Rival raider squads | large |
| 12 | C7 | Optimisation, part 1 (what can be measured without a GPU) | medium |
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
