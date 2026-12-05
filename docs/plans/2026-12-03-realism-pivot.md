# Plan: C20 realism pivot, remove omnimovement from `beta`

Written 3 December 2026 (Claude) at the owner's request: "Deprecate all omnimovement features implemented by Codex and roll
back to non-omnimovement Riposte movement. We are shifting to violent and terrifying real-feeling combat, bodycam style. Put
omnimovement on a branch marked 'development paused'." **Plan only.** Sol or Astra implement it one card at a time with the
working rules of `docs/CODEX-SOL-TASKS.md` (one branch per card, push after every step, base checks before every commit).

The sound side of the pivot is [C21, realistic combat sound](2026-12-03-realistic-combat-sound.md). The animation-feel study
is a separate track (another thread). C20 comes first: C21 cards C21-6 and later assume the omni hooks are gone.

## 0. Where the work is today

| Branch | What it holds |
| --- | --- |
| `main` | Only **C9a** (`0c9dc15`): sprint in any direction plus tactical sprint, `src/efc/44-efc-omni.js` (30 lines), hooks in `07c-controller.js` and `08-player.js`, `docs/omnimovement.md`, `tools/dev/efc/test-omni-sprint.mjs`. |
| `beta` (`35d2e82`) | C9a, C9-1 to C9-8 (state machine, dive, mantle and vault, prone, prone turn and roll, stance hit volumes, protocol 15 stance replication, low-stance holds, hold-Alt free-look), C17-1 and C17-2 (first-person legs), C18-1 to C18-15 (Omnimovement 2: phases, tap slide and hold dive, dive flight with firing, momentum, directional sprint, cameras, weapon holds, Omnilab editor, authored clips, prone roll, protocol 16, dive hit volumes, movement Foley). |
| `omnimovement-development-paused` | **Preservation copy** of `beta` at `35d2e82` plus `PAUSED-OMNIMOVEMENT.md`. Pushed 3 December 2026. Never merge it; restart only on the owner's word. |
| `codex/c9-*`, `codex/c18-*`, `codex/beta-c18-*` | Per-card branches, all already in `beta`. Leave them; the paused branch is the reference copy. |

The omni work is interleaved with work we keep (C13 Foley, C15 Minimal HUD, C16 barks, C19 gunfire, healing, K6 lean), so a
`git revert` of a commit range is **not** the method: 45 commits revert with conflicts in six engine files. C20 removes the
feature by hand, file by file, with the paused branch as the record of what was there.

## 1. Target movement (what "Riposte movement" means here)

The engine's own movement before `0c9dc15` (Riposte: Frontline 5.6.0), in raid:

- Walk, crouch (toggle or hold), jump, **sprint forward only** (`I.mz > 0.3`), ADS slows movement, K6 lean (Q/E) stays.
- No tactical sprint, no directional sprint, no dive, no mantle or vault, no prone, no supine, no prone roll, no Alt free-look,
  no authored omni clips, no slide or dive cameras.
- The engine slide (crouch while sprinting, `SLIDE` in `07c-controller.js`) **is Riposte, not omnimovement**. It stays in raid
  (owner, decision D1, 3 December 2026).
- First-person legs (C17) **stay**: a bodycam view shows your own body. They follow the standing and crouching soldier only.

### Open owner decisions (defaults used until answered)

| Id | Question | Default |
| --- | --- | --- |
| D1 | Keep the engine slide in raid? | **Answered 3 December 2026: keep the engine slide.** No gate, no change to `SLIDE`. |
| D2 | Re-add prone later as a slow, heavy realism move (about 1.2 s to go down, 1.5 s to get up, no turning faster than 60°/s, no rolls)? | Not in C20. Proposed as C24 after C23, rebuilt small, not restored from the paused branch. |
| D3 | Re-add mantle (slow, two-handed, weapon lowered, about 1.1 s)? | Same as D2: C24 candidate. |
| D4 | Keep hold-Alt free-look? It suits a body camera (head turns, weapon stays). | Removed with the rest in C20 (it lives in the omni camera path); C24 candidate. |

## 2. Cards

Each card: own branch `codex/c20-N-<topic>` from `beta`, push after every step, then merge into `beta`. Base checks before every
commit: `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs` (over http with `EFC_TEST_URL`;
see the C10-2 note in `docs/SOL-PROGRESS.md`). Line numbers below are on `beta` at `35d2e82`; search by name if they moved.

### C20-1 Freeze the omni track (S, docs only)

1. In `docs/CODEX-SOL-TASKS.md` section 4, set every C9 and C18 row to `paused (3 Dec 2026, realism pivot)`; C17 rows stay done.
2. In `docs/ROADMAP.md`, add a "Paused" line for omnimovement linking `PAUSED-OMNIMOVEMENT.md` on the paused branch and this plan.
3. Top of `docs/plans/2026-11-27-omnimovement-2.md` and `docs/omnimovement.md`: one line "Development paused 3 December 2026;
   see `omnimovement-development-paused`". Keep the files on `beta` until C20-5.
4. Check `git ls-remote origin omnimovement-development-paused` points at the paused commit. Never push to it.

### C20-2 Remove the controller and player hooks (M)

`src/07c-controller.js` (check `docs/contracts/CONTRACT.md` first; list every hook in the commit body):

| Line | Now | Back to |
| --- | --- | --- |
| 25 | `if (ent.isPlayer) efcOmniReset(ent);` | delete |
| 49 to 50 | `efcOmniTraversalStep` early return | delete |
| 51 | `efcOmniSprintDirection(ent, I)` | `I.mz > 0.3` |
| 54 to 57 | `wasProne`, `efcOmniDive`, `efcOmniProne`, `efcOmniProneTurn` | delete; `diving` and `prone` no longer exist |
| 84 | `* efcOmniFlightAimRate(ent)` | delete the factor |
| 86 to 87 | `efcOmniTacticalSprint`, `efcOmniSprintSpeed` | `if (sprint) spd *= SPRINT_MUL; else if ...` |
| 89 | `if (prone) spd = EFC_PRONE.speed;` | delete |
| 110 to 115 | flight steering, `efcOmniLimitDiveTravel` | delete the `else if` branch |
| 118 | `efcOmniSaveSlideJump(ent);` | delete the call, keep the slide jump |
| 128 | `prone ? EFC_PRONE.height :` | delete the prone case |
| 156, 160 to 161 | dive landing, `rise` get-up eye height | `ent.eyeH = damp(ent.eyeH, sliding ? 0.85 : ent.crouch ? 1.1 : 1.62, sliding ? 22 : 12, dt);` |
| 189, 223, 268, 281 | `efcOmniInFlight` reload, fire and spread gates | delete each condition |

Use `git show 0c9dc15^:src/07c-controller.js` as the reference for the original expressions; keep every non-omni change made
since (C15, C16, healing).

`src/08-player.js`: line 42 `efcFreeLookKey`, 313 `efcFreeLookReset()`, 321 `efcFreeLookTick` (mouse goes straight to yaw and
pitch again), 345 `efcOmniSprintDirection` back to `fw > 0`, 444 to 445 `efcOmniAimBlocked` (both become `false`, then simplify),
484 `adsRate: efcOmniFlightAimRate(e)` (drop the key), 525 `efcOmniCameraPose` and 557 `efcFreeLookCamera` (delete; the engine's
own slide and landing kicks at about lines 357 to 378 and 540 stay).

`src/06-weapons.js` 521 `efcOmniViewPose` (delete). `src/09-game.js` 358 (`aimDetached` becomes `false`; remove the variable if
unused), 785 `efcOmniLabFrame` (delete). `src/efc/42-efc-lean.js` 40 (delete the prone branch). `src/efc/44c-efc-self-body.js`
42 (`bodyYaw = e.yaw`).

Test: `tools/dev/efc/harness.mjs` raid run, sprint forward only (strafe and backward Shift does not sprint), slide from a forward sprint, crouch, jump, lean,
heal, mag check, reload, fire. Raid smoke 30 s.

### C20-3 Remove the soldier poses and hit volumes (M)

`src/06b-soldier.js`: delete `efcOmniSoldierPoint`, `efcOmniSoldierUpper`, `efcOmniSoldierLegs` (lines 163 to 205); in the pose
function remove `flat`, `lowYaw`, `efcOmniFlightBodyYaw` (218: `bodyYaw` back to the engine's own expression), the authored
pose block (367 to 370) and its uses (417 to 424, 567); the hit-volume functions at 603 to 644 return to the standing and
crouching boxes only (`git show 0c9dc15^:src/06b-soldier.js` for the originals).

Test: Warden and Scavenger ray hits on a standing and a crouching target (`test-warden*.mjs` and the C9-6 test before deletion:
run it once to confirm it now fails only on prone cases, then delete it in C20-5).

### C20-4 Network: protocol 17 without stance or omni fields (S)

`src/09c-net.js`: delete the prone pose read (944 to 950) and write (1225 to 1230), `efcOmniNetApply` (951),
`efcOmniNetPoseTick` (1096), `efcOmniNetPublish` (1225). Bump `NET_PROTO` to **17** so a beta client with omni cannot join a
rolled-back host. Two-client test: `tools/dev/efc/net-*.mjs` host and guest see each other sprint, crouch, lean, reload.

### C20-5 Delete the omni modules, clips, tools and tests (S)

Delete on `beta` (all preserved on the paused branch):

```
src/efc/44-efc-omni.js  44a-efc-omni-prone.js  44b-efc-free-look.js  44d-efc-omni-phases.js  44e-efc-omni-camera.js
src/efc/44f-efc-omni-clips.js  44g-efc-omni-dive-clips.js  44h-efc-omni-movement-clips.js  44i-efc-omni-prone-roll.js
src/efc/44j-efc-omni-network.js  47b-efc-omnilab.js
assets/anim/efc-omni-clips.json
tools/dev/efc/test-omni-*.mjs  test-omnilab.mjs  omni-clip-contact-sheet.mjs
docs/omnimovement/  (the reference images)
```

Keep `44c-efc-self-body.js` (legs) and `tools/dev/efc/test-self-legs.mjs`. Check for leftovers:
`git grep -n -E 'efcOmni|EFC_OMNI|efcProne|EFC_PRONE|EFC_SUPINE|efcFreeLook|EFC_FREE_LOOK|OmniLab'` must print nothing.
Remove the Omnilab entry from the developer menu and any key binding text (Alt free-look, C hold-to-dive, prone hold) from
the controls screen and `docs/HANDOFF*.md`. C18-15 movement Foley takes stay in `assets/sfx/` for C21 (jump and land reuse).

### C20-6 Verify and record (S)

1. Base checks, `test-self-legs.mjs`, lean, healing, magazine-check, Warden, Scavenger and two-client tests pass.
2. One contact sheet: sprint, crouch, lean, jump, land, in first person and third person, saved to `outbound/` with the date.
3. `docs/SOL-PROGRESS.md` checkpoint, `CHANGELOG` line "Omnimovement removed for the realism pivot; development paused on
   branch `omnimovement-development-paused`", and the C20 rows in `CODEX-SOL-TASKS.md` set to done.
4. `main`: only C9a is there. Do **not** touch `main` in C20; the next beta-to-main promotion carries the removal. If the owner
   wants `main` cleaned earlier, a single small card reverts `0c9dc15` there (one commit, two hooks).

## 3. Size and order

C20-1 (S) then C20-2 (M) then C20-3 (M) then C20-4 (S) then C20-5 (S) then C20-6 (S): about two Sol sessions. C21 sound cards
C21-1 to C21-5 (sourcing, tools, ElevenLabs pilots) can run in parallel since they do not touch movement code.

## 4. After the rollback: priorities (owner, 3 December 2026)

| Priority | Track | What |
| --- | --- | --- |
| P0 | C20 | This rollback. |
| P0, in parallel | C21 | [Realistic combat sound](2026-12-03-realistic-combat-sound.md). |
| **P1** | **C22** | **Bodycam lens: vignette with a fisheye feel.** First thing after C20. |
| P2 | C23 | Animation feel: chaotic, real, grounded, from the owner's annotated frame review. |
| P2 | C25 | [V4R shooting drill](2026-12-05-v4r-shooting-drill.md): the base reference for C23 and for smoke puffs, bullet trails and muzzle flashes (owner, 4 December 2026). |
| P2 | C26, C27 | From the owner's [BODYCAM rebuild brief](2026-12-03-bodycam-rebuild.md): art style and compass-only HUD (C26), balance and tipping hit reactions (C27). |
| P3 | C24 | Optional realism re-adds (D2 to D4): slow prone, mantle, free-look. |

### C22 Bodycam lens (P1)

**Done 5 Dec 2026** as `src/efc/62-efc-lens.js` (56 was taken): the engine already had a composer chain, so the lens is one pass appended after `finalPass` in live raids; the centre scale is kept with `camera.zoom` on the world and weapon cameras. Contact sheet: `outbound/wip-images/2026-12-05_082452-c22-lens.png`. Not done: the mild extra highlight bloom (the engine's own bloom stays) and the sprint tile. Our own shader, no new
dependency (three.js is already in the build).

| Card | Work | Size |
| --- | --- | --- |
| C22-1 | `src/efc/56-efc-lens.js`: render the raid scene to a render target, then one full-screen pass. One hook where the engine calls `renderer.render` in raid; menus and other modes untouched. Measure frame time before and after on the beta map (budget: +1 ms at 1080p). | M |
| C22-2 | Barrel distortion (fisheye feel, not a true fisheye): `k1` about 0.12 to 0.2, with the camera FOV widened to keep the centre scale, so aim stays true at the crosshair. Edge stretch is the point; the centre must not move. | M |
| C22-3 | Vignette: dark, slightly soft corners (radius 0.75, softness 0.45, strength 0.55), a touch of chromatic fringing at the edges (0.6 px), light sensor grain and a mild highlight bloom. All values in one tuning table `EFC_LENS`. | S |
| C22-4 | ADS behaviour: distortion eases to about 30 % while aiming down sights so iron sights read straight; vignette tightens a little. | S |
| C22-5 | Settings: `Bodycam lens` on or off, and a strength slider. Reduced motion: no change needed (static effect), but grain stops moving. Contact sheet of four scenes (street, room, aim, sprint) in `outbound/`. | S |

Hit and bullet-impact effects on the hit ray still use the centre; the distortion is screen-only. Check the C15 Minimal HUD and
the bark captions sit outside the pass (drawn after it), so text is never distorted.

### C23 Animation feel (P2)

**Base reference (owner, 4 December 2026): the V4R shooting drill, see [C25](2026-12-05-v4r-shooting-drill.md).** The owner
prefers its more arcade movement to real bodycam footage; where the two disagree, V4R wins.

Secondary input: the owner's annotated slow-motion frame review of bodycam-style reference footage, produced in the project thread
"Build bodycam combat animation reference sheet". Each clip has Claude's frame-by-frame analysis next to it and the owner's
own "how it feels" prose, editable, meant to be reused as prompts. C23 cards are written **from that review once the owner
has annotated it**, not before.

Rules, set now:

- **Feel, not frames.** The footage is reference for timing, weight, camera and weapon behaviour. Every clip is authored by
  us as data (poses are data; no hard-coded bone angles beyond what exists). No tracing, rotoscoping or importing from the
  footage or from any game, and no new Mixamo clips (`NOTICE.md`).
- Likely areas, to be confirmed by the review: camera bob and sway tied to the body rather than a smooth rig, weapon
  inertia and over-rotation on turns, uneven, jerky reload hands, stumble and flinch on being hit, ragged recoil recovery,
  heavy-feeling stops, falls and deaths without ragdoll comedy.
- Every C23 card names the review clip and the owner's note it implements, and quotes the note in the commit body.
- Reduced motion turns off camera sway and flinch; poses still play.
