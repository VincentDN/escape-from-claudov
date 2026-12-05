# Phase 1: split Partisan content out of the platform

5 December 2026 · owner: Vincent De Nil. Phase 1 of `docs/plans/2026-11-27-partisan-integration.md`. Vincent said "begin" on 5 Dec.
Decisions taken on the plan's recommendations and marked **provisional** in Partisan `docs/vincent-todo.md`: PXC-1 all
Partisan-derived content moves to the fork, PXC-5 solo first, PXC-6 the fork is private. Nothing is deleted from this repo, and no
repository is created, until Vincent says yes to that step (5 Dec: he chose "not yet" for the fork, so S5 and S6 wait).

The realism pivot (3 Dec) paused omnimovement, so the old "wait for C9 on main" gate no longer applies. Other threads merge to `beta`
daily, so platform-side changes stay small and land on `beta` at checkpoints.

## Gate for leaving phase 1

1. This repo builds and passes `smoke.mjs` with no Partisan files in it, and no platform file names Partisan.
2. The private fork builds from this repo plus `mods/partisan/` only, with zero edits to platform files.
3. The fork's first sync from this repo is green.

## Steps

| Step | What | Where | State |
| --- | --- | --- | --- |
| S1 | Mod layer in `build.py` (`mods/<name>/mod.json`, `src/*.js` sorted by name with `src/efc/`, `assets/`), `check_decl.py` covers mods, host contract in `CONTRACT.md` | here, `beta` | done 5 Dec: build byte-identical without `mods/` |
| S2 | Route the platform's calls into Partisan code through `src/efc/17-efc-extensions.js` (`EFC_EXT_WEAPON_MODELS`, `EFC_EXT_ITEM_PARTS`, `EFC_EXT_SLOT_LABELS`, `EFC_EXT.partMesh`, `EFC_EXT.benchPreview`, `EFC_EXT.opening`, a fallback StG 44 mesh); dev menu split out to `56-efc-devmenu.js`; `build.py` skips Partisan data that is absent | here, `beta` | done 5 Dec: with the files, smoke, partisan-rifles, sks and weaponmods pass; in a copy with the Partisan files removed, build, check_decl and smoke pass. Only the workbench iframe part of `test-weaponmods` needs `showcase/` (moves with it) |
| S3 | Remaining names: menu music tracks (`01-core.js`), a build hook so `mods/partisan/` writes its own raid-model and StG 44 data instead of `build.py`, the hf_ handling and workbench foley, split `test-weaponmods` and `test-sks` (counts Partisan rifles) | here, `beta` | open |
| S4 | Move the Partisan files into `mods/partisan/` inside this repo (same names first, `pt` prefix later); Claudov still ships them until S6 | here, branch | open |
| S5 | Create the private repo `VincentDN/partisan-claudov` with this repo's history, plus a weekly sync Action from `main` that fails if a file outside `mods/` and `assets-partisan/` differs | new repo | **needs Vincent's yes** |
| S6 | Delete `mods/partisan/`, `showcase/` and the other moved files from this repo in one commit; fix `NOTICE.md` | here | **needs Vincent's yes** |
| S7 | Move C2, C3 and C14 (Partisan weapons) to the fork's backlog in `CODEX-SOL-TASKS.md` | here | open |
| S8 | First sync PR in the fork is green; Partisan site `combat/` vendoring starts in phase 2 | fork | open |

## What is Partisan-derived (inventory on `beta`, 5 Dec)

| Group | Files that move | Platform files that name it today (S2/S3 fix) |
| --- | --- | --- |
| Partisan rifles (14 models) | `src/efc/18-efc-partisan-rifles.js`, `assets/raid-models/partisan.json`, `tools/dev/efc/prepare-partisan-raid.mjs`, `tools/dev/efc/test-partisan-rifles.mjs` | `build.py` (writes `tex/partisan.*.js`), `src/efc/19-efc-weaponmods.js` (`EFC_PARTISAN_WEAPON_MODELS`), `src/efc/50-efc-ui-workbench.js`, `src/06-weapons.js` (`efcPartisanLow`), `tools/dev/efc/test-sks.mjs` |
| Partisan attachments | `src/efc/18a-efc-partisan-parts.js`, `assets/raid-models/partisan-parts.json` | `19-efc-weaponmods.js` (`EFC_PARTISAN_ITEM_PARTS`, `EFC_PARTISAN_SLOT_LABELS`), `52-efc-thumb-props.js` (`efcPartisanPartMesh`) |
| StG 44 (Neuro-Bash derivative) | `src/efc/49-efc-stg44.js`, `assets/raid-models/stg44.glb`, `tools/dev/efc/prepare-stg44.py`, `tools/dev/efc/test-stg44.mjs`, `showcase/workbench/stg44/` | `build.py` (`efc-stg44` meta), `src/06i-armes.js` (the `stg44` weapon row stays a platform weapon with a fallback mesh, or moves: decide in S3) |
| Opening scene | `src/efc/55-efc-opening.js`, `showcase/intro/` | `src/09-game.js`, `src/09e-menus.js`, `src/09o-vitrine.js`, `src/09u-tenues.js` (direct calls, unguarded) |
| Showcase (18 MB) | `showcase/` whole, with `showcase/LICENSE.Partisan` | `build.py` (copies it, builds the foley manifest) |
| Menu music | `showcase/assets/audio/duce-uniform.mp3`, `abdulena.mp3` | `src/01-core.js` (`EFC_MENU_TRACKS`), `build.py` |
| Handling and workbench foley | Partisan takes in `assets/sfx/handling/hf_*`, `assets/sfx/workbench_foley/`, `tools/sfx/partisan.py` | `src/efc/45-efc-sounds.js`, `src/05-audio.js` (Partisan rifle shots, ricochets in pack `ballistics`) |
| Kotwica emblem and site icons | `assets/brand/kotwica.svg`, `assets/icon/*`, `tools/dev/efc/brand-kotwica.mjs` | `NOTICE.md` item 6; the platform needs its own icon (ties to PXC-2, the platform name) |

Docs that describe the Partisan port (`docs/weapon-port.md`, `docs/handling-foley.md`) move with the content or are trimmed in S6.

## Rules for this work

- Platform changes are small and land on `beta` at checkpoints; the fork never edits a platform file.
- The layer uses the `pt` / `PT` prefix once it is in the fork; the files keep their `efc` names until then so `beta` keeps working.
- Each step keeps `python3 build.py`, `python3 tools/dev/check_decl.py` and `node tools/dev/efc/smoke.mjs` green.
