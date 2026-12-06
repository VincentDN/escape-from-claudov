# Burndown roadmap: ready-to-run cards (6 December 2026)

The ranked list in [`ROADMAP.md`](../ROADMAP.md) "Next steps", written out as cards that one agent thread can take with no
other briefing. Made for the weekly token burndown (Wednesday 18:00 to Friday 09:00, Brussels), but any session can use it.
Partisan is parked; nothing here touches it. Engine: three.js (owner, 6 Dec 2026).

## 0. How to run a card

**Prompt for a thread** (paste as is, change the card ID):

> Repo VincentDN/escape-from-claudov. Do card **BD-NN** of `docs/plans/2026-12-06-burndown-roadmap.md`, following its
> section 0. Start from `origin/beta`.

**Rules every card follows**

1. Read `AGENTS.md`, `docs/SOL-PROGRESS.md`, this section and your card. Read only the files the card names, plus what they lead to.
2. Branch `claude/burndown-BD-NN` from `origin/beta`. Commit style `feat|fix|docs|test(BD-NN): subject`, body says what was verified.
3. Before every commit: `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, plus the card's own tests
   (over http: `python3 -m http.server 8231 --directory dist` and `EFC_TEST_URL=http://127.0.0.1:8231/`).
4. Long runs (the full suite, anything past 10 minutes) go to GitHub: push the branch, then
   `gh api -X POST repos/VincentDN/escape-from-claudov/actions/workflows/checks.yml/dispatches -f ref=claude/burndown-BD-NN`
   and read the run's result. Never loosen a check to make it pass.
5. Cloud container only. Do not use the owner's PC, and keep all audio muted if a card ever needs it. No ElevenLabs
   generations unless the card says so.
6. New code: English, `src/efc/NN-efc-<topic>.js`, every top-level name prefixed `efc`/`EFC`, files under 300 lines where possible,
   host authority for anything that touches bots, loot or damage, and a bark 0.6 s before any new enemy action (telegraph rule).
7. Every new behaviour has a Game, Video or Audio setting when it changes feel, so the owner can A/B it.
8. Screenshots shown to the owner: also copy to `outbound/wip-images/YYYY-MM-DD_HHMMSS-<topic>.png` and commit.
9. **Done** = branch pushed, the card's tests green, GitHub checks green, one log line in `docs/SOL-PROGRESS.md`, the card's row in
   `ROADMAP.md` marked done on the branch, and a short result with the screenshot path. Do not merge to `beta` during the
   burndown; the owner merges at the end (owner rule, 5 Dec 2026).
10. Stop at about 80 % of the token window: commit, push, and write the next step into `SOL-PROGRESS.md`.

**Running cards in parallel.** Cards in the same lane touch the same files; run at most one per lane at a time.

| Lane | Cards |
| --- | --- |
| Viewmodel (`80-efc-fppack*`, `06f-hands.js`, `68`, `69`, `74`, `76`) | BD-01, BD-03, BD-04, BD-05, BD-13 |
| Enemies (`07*.js`, `40*`, `82*`, `83*`, new `84*`/`85*`) | BD-06, BD-07, BD-08, BD-09 |
| Tests | BD-02 (alone on the machine: two-client tests break under CPU load) |
| Map and HUD (`64`, new map module) | BD-10 |
| Look (`62`, `73`, new grade module) | BD-11 |
| Sound (`57`, `59`, `65`) | BD-14 |
| Tech | BD-15 (three.js spike, separate branch, no game files changed) |
| Range and legs | BD-16 |
| AI systems | BD-17 (after BD-08) |
| Progression | BD-18a to BD-18d, in order |
| Weapon modding | BD-19a to BD-19h, see the lanes in its section |
| Outfits (soldier build wrappers, `SKINS`) | BD-20b to BD-20d, in order; not with other outfit work |

Suggested waves are in section 3. Refill from the top of the ranked list.

## 1. Cards in ranked order

### BD-01 Finish the weapon packs (Remington sleeve, M4 left hand) · S

Why: the owner chose hand-tuned placement per pack gun (6 Dec, beta 28cacfd); two visible faults remain.
Read: `src/efc/80-efc-fppack.js` (`EFC_FPPACK.guns`, `efcFpPackTune`), `80c-efc-fppack-sights.js`, `tools/dev/efc/fppack-ads.mjs`.
Steps:
1. The sealed packs need `EFC_FPPACK_KEY`. If the container lacks it, stop after step 4 and say so; the tune loop cannot run.
2. Remington 870: the cut end of the left sleeve shows when aimed. Try the rig's `Head_Cam_014` bone as camera reference, or
   hide the sleeve's open end (scale the forearm end bone, or move the aimed pose 1 to 2 cm so the cut leaves the frame).
   Also confirm the loose shell stays hidden outside shell clips.
3. M4: the left arm sprawls. Tune the M4 `hip` and `aim` entries (x, y, z cm and pitch, yaw, roll) and, if the pose itself is
   wrong, rotate the left upper arm bone a few degrees toward the body after the clip is applied.
4. Tune loop: `FPPACK_TUNE='{..}' FPPACK_PACK_ONLY=1 FPPACK_W=960 FPPACK_H=540 node tools/dev/efc/fppack-ads.mjs` (about 3 min).
Test: `tools/dev/efc/test-fppack.mjs` green; a hip and aimed sheet for all six pack guns next to the Riposte originals.
Done when: no cut sleeve and no sprawling arm on the sheet.

### BD-02 Keep the suite green: flaky two-player Shield Warden test and three old failures · S

Read: `tools/dev/efc/test-shield-warden-net.mjs`, `test-warden-pace.mjs`, `test-warden-outfits.mjs`, `tools/dev/check_i18n.py`
(or the i18n check `run-all.sh` calls), `docs/bugs-2026-12.md`.
Steps:
1. Run `test-shield-warden-net.mjs` ten times alone; log pass/fail and the failing check. Net tests are timing-sensitive:
   freeze host bots (`off`) during holds and wait on game state instead of fixed sleeps.
2. Find the cause (timing in the test, or a real replication bug in `83-efc-shield-warden.js` messages `shw`/`shh`/`shb`).
   Fix a real bug in code, a timing assumption in the test.
3. Same for `check_i18n` (credit line), `test-warden-pace` (6) and `test-warden-outfits`: each either follows a deliberate
   change (update the test) or is a bug (fix it). Write each verdict into `docs/bugs-2026-12.md`.
Test: ten clean runs of the net test in a row; full suite green on a dispatched GitHub run.

### BD-03 C25-3c support hand stays on the handguard · M

Why: SOL-PROGRESS next step since 5 Dec; the left hand floats off the gun in aim, recoil, sprint and reload.
Read: `src/06f-hands.js` (procedural IK arms), `68-efc-recoil-v4r.js`, `69-efc-vm-poses.js`, `76-efc-vm-sway.js`, `80-efc-fppack.js`
(pack guns bring their own arms: leave them alone).
Steps:
1. Per weapon, find the handguard grip point on the gun model (a named node, or the front of the handguard mesh bounds).
2. New module `src/efc/84-efc-support-hand.js`: each frame after recoil and pose offsets, solve the left arm IK to that point
   in gun space, so the hand rides with the gun. Exception: one-handed reload phases and pistols with no support hand.
3. Setting: Game, "Support hand locks to the handguard" (default on).
Test: `tools/dev/efc/test-support-hand.mjs` (hand-to-grip distance under 1.5 cm in hip, aim, a 17-round burst, sprint, low
ready); contact sheet AK-74M, Bren, M9 in those poses.

### BD-04 Bren rear-sight leaf · S

Why: BUG-1205-4 follow-up; the tall rear-sight leaf blocks the sight line while aiming.
Read: the Bren model build (`grep -n "bren" src/06*.js src/efc/*.js`), `outbound/wip-images` Bren sheet
(`2026-12-05_150037-bren-sights-before-after.png` in project files).
Steps: isolate the leaf's vertices (by bounds) from the unnamed body mesh into its own mesh at build time; fold it flat
(rotate about its hinge) while aiming, upright otherwise, eased over the aim time.
Test: a before/after aimed screenshot; a unit check that the leaf mesh exists and folds when `aim > 0.9`.

### BD-05 C25-3 turn and stop inertia · M

Why: V4R's weapon over-rotates on turns and overshoots on stops; ours is stiff.
Read: `docs/v4r-drill/measurements.md` (spring values), `68-efc-recoil-v4r.js`, `76-efc-vm-sway.js`, `66-efc-range-debug.js` (F12 panel).
Steps: drive viewmodel lag from mouse delta and from velocity change with the V4R location and rotation springs; clamp at
high turn speeds; lighter while aiming. Expose stiffness, damping and gain in the F12 panel. Setting: Game, "V4R weapon inertia".
After BD-03 (same files).
Test: `test-vm-inertia.mjs` (a 90 degree flick overshoots and settles within 0.4 s; stop from sprint overshoots forward);
range contact sheet of a flick mid-settle.

### BD-06 C4 Breacher Warden · M

Read: `docs/HANDOFF-CODEX.md` C4, `src/efc/82-efc-marksman.js` and `83-efc-shield-warden.js` (the pattern for a special:
picking from the Warden number, host brain, net list, outfit), `45d-efc-bark-voice.js`, `07b-tactics.js`.
Rules: indoor rusher with a shotgun (Remington 870 or SPAS-12); guards building interiors; pushes when he hears footsteps
inside his building, not on gunfire outside; barks, then throws a flashbang before entering a room. Counts come out of the
Warden number; Claudov up to two, small maps at most one special. Own loot table. Own look (use the outfit system; reuse a
heavy or breacher outfit sheet in project files `character-sheets/`).
Files: `src/efc/84-efc-breacher.js` (brain), `84b-efc-flashbang.js` if the engine's flash grenade does not fit.
Voice: reuse existing bark banks (`push`, `grenade`); new takes are a later card.
Test: `test-breacher.mjs` (pushes on footsteps inside, not on shots outside; flashbang only after the bark; host-only
decisions; a guest sees him); range: `efcCall('breacher:make', bot)`.

### BD-07 C4 Heavy Warden · M

Rules: slow, high armour (helmet and plate absorb the first rifle hits; headshots still count), LMG (RPK or Bren) that
suppresses a cover point with a "suppress" bark first; posted on the elite loot; drops the best gear. Out of the Warden number.
Files: `src/efc/85-efc-heavy.js`; look from the heavy outfit build (`76-efc-bulk-body.js`, project files `character-sheets/heavy/`).
Test: `test-heavy.mjs` (bark before suppressing; suppression fire lands on the player's last cover; armour soaks; counts
within budget across 20 raid starts per map); range: `efcCall('heavy:make', bot)`.

### BD-08 C5 AI upgrade: cards, then C5-1 · L

Read: `docs/HANDOFF-CODEX.md` C5, `src/efc/40c-efc-warden-cover.js` (cover AI from 6 Dec), `07b-tactics.js`.
Steps:
1. Write `docs/plans/2026-12-06-ai-upgrade.md`: C5-1 to C5-8 cards for squad suppress-and-flank, cover discipline (reload and
   heal from cover), grenades to flush a camper, investigate shots and changed containers, fall back when outnumbered or hurt
   and call for help, notice looted containers. Every card names its bark and caption.
2. Build C5-1 (suppress and flank) on the branch, behind raid mode, host side.
Test: `tools/dev/efc/test-ai-scenarios.mjs`, one scenario per built card; `docs/ai.md` table of time to kill and survival
before and after. The P1 one-shot, insert-grace and spawn-distance tests must still pass.

### BD-09 C27-5 player stagger and C27-6 tuning · M

Read: [hit-reactions plan](2026-12-06-hit-reactions.md), `79-efc-stagger.js`, `80-efc-near-miss.js`.
Steps: C27-5: non-fatal hits on the player kick the view and slow aim for a moment (scaled by calibre and body part), never
taking control; Game setting. C27-6: one tuning table for Warden stagger, balance and tip-over, with F12 range-panel dials.
Test: `test-hit-react.mjs` extended; range sheet.

### BD-10 C11 raid map and extract flares · M

Read: `docs/HANDOFF-CODEX.md` C11 (full rules), `docs/hud.md`, `64-efc-bodycam-hud.js`, `67-efc-shot-fx.js` (smoke),
engine `drawTacMap` in `src/08b-killstreaks.js` and `src/09ga-minicarte.js`.
Steps: `M` opens a full-screen map in the bodycam OSD style (player, squad, insert, extracts with name, distance and state,
points of interest; never enemies or loot); zoom and pan; blocks firing. Green smoke column and pulsing ground flare over
open extracts only; the late extract's flare ignites with a sound when it opens. All three maps (Claudov, Khamsin, Simoun).
Test: `test-raid-map.mjs`; screenshots of the map and a flare across Claudov in `docs/map/` and `outbound/wip-images/`.

### BD-11 C26 world art grade · M

Read: `docs/plans/2026-12-03-bodycam-rebuild.md` (target screenshot 1), `62-efc-lens.js`, `73-efc-simoun-sun.js`.
Steps: a raid-only colour grade (warm sand, cool shade, bright exposure, slightly flatter textures) plus material tweaks
(lower roughness contrast, less saturated albedo) behind Video setting "Bodycam world grade". No new textures.
Test: contact sheet of four spots per map before and after; frame cost under 0.3 ms in `#bench`.

### BD-12 C7 performance, part 2 · M · **waits on the owner**

Starts only when the owner's `#bench` JSON from the laptop is in `docs/perf.md`. Then: lens grain and title grade cost on a
real GPU, host tick sleep for far bots, draw-call merges, a 20-minute heap check (`docs/HANDOFF-CODEX.md` C7).

### BD-13 Infima Assault Rifle pack pilot · L · **waits on the owner buying it**

Starts only when the pack is bought on Fab and its FBX zip is staged. Route B (bake offline to our arms), as proven with the
AK clip (`79-efc-fpclips.js`, `tools/dev/anim/fpclip-bake.mjs`). Seal it like the other packs. Estimate 6 to 9 sessions.

### BD-14 C21 sound leftovers: source space, rustle and wind · M

Read: `docs/plans/2026-12-03-realistic-combat-sound.md`, `57-efc-spaces.js`, `59-efc-mix.js`, `65-efc-hdr.js`.
Steps: C21-8 source space (a shot indoors heard from outside uses the shooter's space too and leaks through openings);
C21-9 synthetic gear rustle tied to movement speed and an outdoor wind bed ducked by the HDR window. No ElevenLabs.
Audio setting per layer. Test: extend `test-spaces.mjs` and `test-mix.mjs`; `tools/sfx/loudness_check.py` passes; add both to
the `#c21` Scenes section.

### BD-15 three.js upgrade spike, r147 to r187 · M

Why: the engine decision (stay on three.js) leaves the renderer upgrade as the way to more performance.
Steps: on a separate branch, swap the vendored three.js for r187 (WebGLRenderer first, then try WebGPURenderer with WebGL 2
fallback) and get `#range` running. List every breaking change hit (deprecated APIs, colour management, lights' intensity
units, shader chunks) in `docs/research/threejs-r187-spike.md` with an estimate for the whole game. Do not merge.
Test: `#range` loads with no console errors; a screenshot side by side with r147; `#bench` numbers on both.

### BD-16 Last range card and first-person legs · M

C28-4 from [the shooting-range plan](2026-12-05-shooting-range.md), then C17-2 to C17-4 from
[omnimovement 2](2026-11-27-omnimovement-2.md) (legs under the camera, stances, shadows and setting). C17-2 needs the
owner's steep-pitch framing choice: offer two screenshots and keep going on the other cards.

### BD-17 C6 rival raider squads, then C8 raid balance · L

After BD-08. `docs/HANDOFF-CODEX.md` C6 and C8: write cards, build rival squads (host-simulated, loot, extract, hostile to
all), then `tools/dev/efc/balance.mjs` running N raids and `docs/balance.md`. Raise taste questions to the owner instead of tuning them.

## 2. New feature tracks from 6 December

Three plans written on 6 Dec 2026 (plan only, owner: "ready to start when we enter burndown"). Their cards keep their own IDs
and detail; the BD cards below say which ones to take per thread. Section 0 rules apply, except that each plan's own card
rules win where they are stricter. Build with each plan's recommended answers while the owner's questions stay open, and keep
every number in one tunable table.

### BD-18 Operator progression: XP, levels and perks (C30) · about 4 sessions

Plan: [`2026-12-06-operator-progression.md`](2026-12-06-operator-progression.md) (cards C30-1 to C30-8; renamed from C28).
Slow-mo becomes the perk Time Dilation: rank 1 slows the world by 20 % for a short burst, upgrades go deeper and longer up to
the developer toggle's strength. Own storage key `efc_profile_v1`; touches no stash file.

| Thread | Cards | Notes |
| --- | --- | --- |
| BD-18a | C30-1 profile store, C30-2 XP from raids, C30-3 summary XP block | One session. |
| BD-18b | C30-4 perk board | One session. After 18a. |
| BD-18c | C30-5 Time Dilation (needs net protocol 19) | One session. After 18b. Lane: enemies/net, not with BD-06/07 if they bump the protocol. |
| BD-18d | C30-6 passive perks, C30-7 developer menu and badge, C30-8 ship | One session. |

Owner answered all five questions on 6 Dec (see the plan's "Owner answers"): 20 % slower at rank 1 to 60 % for 4 s at rank 5,
key **X** (killstreak cancel moves off X), squad-wide slow-mo online, one progression per browser, free respec, six perks as listed.

### BD-19 Weapon modding: loot parts, mod every gun (W1 to W12) · about 8 to 10 sessions

Plan: [`2026-12-06-weapon-modding.md`](2026-12-06-weapon-modding.md). Extends the A9 workbench (today only the StG 44 and
AK-47 take parts) to all 18 raid guns, rarity-tiered loot and a gunsmith toolbox container, a Partisan-style 3D bench ported as
our own code (no Partisan rifles, meshes or audio), parts on pack guns, optics that aim true with picture-in-picture scopes, and
timed field mods. It replaces the platform part of C2 and C3. Owner decisions M1 to M6 are in its section 2.

| Thread | Cards | Notes |
| --- | --- | --- |
| BD-19a | W1 every raid gun is moddable, W2 parts catalogue | Foundation; first. |
| BD-19b | W4 save and kit, W3 loot and gunsmith toolbox | After 19a. |
| BD-19c | W7 hideout flow | After 19b. |
| BD-19d | W5 workbench stage (Partisan port, part 1) | Large. After 19a. |
| BD-19e | W6 workbench panel (Partisan port, part 2) | Large. After 19d. |
| BD-19f | W8 step 1 (procedural gun when a pack gun has parts), W9 optics that aim true | Viewmodel lane: not with BD-01/03/05. |
| BD-19g | W10 field mods, W11 others see and hear it | After 19c. W11 needs two-client tests: run alone. |
| BD-19h | W8 step 2 (parts on pack-gun bones, per gun), W12 balance and docs | Last. |

Lanes: 19a to 19c and 19g touch the stash and weapon-mod files (`19-efc-weaponmods.js`, `21`, `22`, `25`); run one at a time.
19d and 19e touch the workbench UI (`50-efc-ui-workbench.js`) and can run beside them.

### BD-20 Militia player looks and cosmetics (C31) · about 5 to 6 sessions

Plan: [`2026-12-06-militia-looks.md`](2026-12-06-militia-looks.md) (cards C31-0 to C31-10). Players become Yantesian militia:
no helmet, no chest rig, belt kit and shoulder bag, balaclava, bandana or shemagh; Wardens keep the army outfits. A simple
cosmetic system: a few slots picked in one hideout screen with a live preview, all free, purely visual. Own save key
`efc_look_v1`. Owner questions 1 to 7 are in the plan.

| Thread | Cards | Notes |
| --- | --- | --- |
| BD-20a | C31-0 look-dev sheet | **Gate:** three mock-up turnarounds for the owner. No `src/` work. Nothing below starts until the owner says yes or paints over. |
| BD-20b | C31-1 rigless militia base, C31-2 face covers | Outfit lane. |
| BD-20c | C31-3 clothes, C31-4 fabric and shemagh textures, colourways | Outfit lane. After 20b. |
| BD-20d | C31-5 catalogue and outfit entries, C31-6 look store | Outfit lane. After 20c. |
| BD-20e | C31-7 appearance screen, C31-8 first person | C31-8 is in the viewmodel lane: not with BD-01, BD-03, BD-05, BD-19f. C31-7 adds its hideout button next to C30's. |
| BD-20f | C31-9 online check, C31-10 ship | Two-client test: run alone. |

## 3. Suggested burndown order

Wave 1 (five threads, plus the BD-20a sheet): BD-01, BD-02, BD-06, BD-18a, BD-19a, BD-20a.
Wave 2: BD-03, BD-07, BD-10, BD-18b, BD-19b (or BD-19d).
Wave 3: BD-04, BD-05, BD-08, BD-14, BD-18c, BD-19c.
Then: BD-09, BD-11, BD-15, BD-16, BD-18d, the rest of BD-19, BD-20b onward once the owner has passed the BD-20a sheet, BD-17. BD-12 and BD-13 only when the owner has done their part.

## 4. Not in the burndown

Partisan (C2, C3, C14, split S3 on); omnimovement (C9, C18, paused); C12 dirty lens (needs the owner's reference image);
K8 stash names (owner); C24 slow prone and mantle (owner undecided); anything that needs the owner's PC or ElevenLabs downloads.
