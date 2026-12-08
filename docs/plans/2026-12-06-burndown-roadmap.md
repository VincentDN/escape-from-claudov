# Burndown roadmap: ready-to-run cards (6 December 2026)

The ranked list in [`ROADMAP.md`](../ROADMAP.md) "Next steps", written out as cards that one agent thread can take with no
other briefing. Made for the token burndown, which **the owner starts by hand** when he calls for it (no automated schedule,
owner 6 Dec 2026); any session can use it.
Partisan is parked; nothing here touches it. Engine: three.js (owner, 6 Dec 2026).

## 0. How to run a card

**Prompt for a thread** (paste as is, change the card ID):

> Repo VincentDN/escape-from-claudov. Do card **BD-NN** of `docs/plans/2026-12-06-burndown-roadmap.md`, following its
> section 0. Start from `origin/unstable`. Work with no human oversight.

**Rules every card follows**

0. **No human oversight** (owner, 6 Dec 2026). Nobody watches a burndown thread. Do not ask the owner anything and do not wait
   for answers: answer your own questions from the plans, the roadmap and the code, pick the option the plan recommends (or the
   most reversible one), put the choice behind a setting where it changes feel, and write each assumption as one line under
   "Assumptions" in your `SOL-PROGRESS.md` log entry, so the owner can overturn it later. Only stop a card when it truly needs
   something no agent can get (a purchase, the owner's PC, a key); then note why and take the next card.
1. Read `AGENTS.md`, `docs/SOL-PROGRESS.md`, this section and your card. Read only the files the card names, plus what they lead to.
2. **All burndown work lands on the `unstable` branch** (owner, 6 Dec 2026), which deploys to its own site,
   https://vincentdn.github.io/escape-from-claudov/unstable/ (own saves and lobbies, separate from beta). Work on
   `claude/burndown-BD-NN` from `origin/unstable`; when the card's checks pass, `git fetch origin unstable && git merge --no-edit
   FETCH_HEAD`, rebuild and smoke, then push to `unstable` (other threads push there too: merge, never force-push). Never push
   to `beta` or `main`; the owner promotes unstable to beta when he has tried it. Commit style `feat|fix|docs|test(BD-NN): subject`, body says what was verified.
3. Before every commit: `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, plus the card's own tests
   (over http: `python3 -m http.server 8231 --directory dist` and `EFC_TEST_URL=http://127.0.0.1:8231/`).
4. Long runs (the full suite, anything past 10 minutes) go to GitHub: push the branch, then
   `gh api -X POST repos/VincentDN/escape-from-claudov/actions/workflows/checks.yml/dispatches -f ref=claude/burndown-BD-NN`
   and read the run's result (pushes to `unstable` also run the suite). Never loosen a check to make it pass.
5. Cloud container only. Do not use the owner's PC, and keep all audio muted if a card ever needs it. No ElevenLabs
   generations unless the card says so.
6. New code: English, `src/efc/NN-efc-<topic>.js`, every top-level name prefixed `efc`/`EFC`, files under 300 lines where possible,
   host authority for anything that touches bots, loot or damage, and a bark 0.6 s before any new enemy action (telegraph rule).
7. Every new behaviour has a Game, Video or Audio setting when it changes feel, so the owner can A/B it.
8. Screenshots shown to the owner: also copy to `outbound/wip-images/YYYY-MM-DD_HHMMSS-<topic>.png` and commit.
9. **Done** = merged and pushed to `unstable`, the card's tests green, GitHub checks green on `unstable`, the Pages deploy green,
   one log line in `docs/SOL-PROGRESS.md` (with its assumptions), the card's row in `ROADMAP.md` marked "done on unstable", a
   CHANGELOG bullet, and a short result with the screenshot path. Then take the next free card in your lane.
10. **Burn down to 97 % of the weekly limit** (owner, 6 Dec 2026): keep starting cards until the week's usage reaches 97 %, then
    stop new work. Commit and push often (at least after every step), so a thread cut off by the limit or a full context loses
    nothing; before it stops, write the next step into `SOL-PROGRESS.md`.

11. **Reference images that cannot go in this public repo** (third-party photos, renders, stock, frames from other games): never commit
    them. Put them in the private project files and, when the session can reach the owner's PC, also deliver them to
    `D:\SynologyDrive\Dropbox\KCC 25-26\KCC PROJECT 25-26\PARTISAN PROJECT\1. PROJECT\Roadmap Images Unsorted` (owner, 7 Dec 2026).
    The card or doc names the files and says where they are; it never links them as repo paths. Our own screenshots still follow rule 8.

**Running cards in parallel.** Cards in the same lane touch the same files; run at most one per lane at a time.

| Lane | Cards |
| --- | --- |
| Viewmodel (`06f-hands.js`, `68`, `69`, `74`, `76`) | BD-03, BD-04, BD-05, BD-19f, BD-20e |
| Menu UI (`build.py`, `50-efc-ui-menu.js`, `57-efc-title.js`) | BD-00, BD-26 |
| Enemies (`07*.js`, `40*`, `45b`/`45d`/`45g`, `81`, `82*`, `83*`, new `84*`/`85*`) | BD-25, BD-06, BD-07, BD-08, BD-09 |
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
| Weapon models | BD-24 and its batches, BD-27, BD-04 |
| Range | BD-21 (after BD-20), BD-23, BD-16: one at a time |
| Raid flow (`10-efc-raid.js`, `50-efc-ui-summary.js`, new `40d`) | BD-28 |
| Raid loot (`40-efc-wardens.js`, `24-efc-loot-tables.js`, `50-efc-ui-raid.js`, `50-efc-ui-container.js`) | BD-29 (after BD-28) |
| Music | BD-30 (owner PC for downloads) |

Suggested waves are in section 3. Refill from the top of the ranked list.

## 1. Cards in ranked order

### BD-00 Beta "Update List" popup · S · **priority 1** (owner, 6 Dec 2026)

Why: the owner wants every beta visit to say what changed and what to test, so playtests follow the work.
What: a small popup, **on the beta build only**, listing the latest changelog entries and a "Needs testing" checklist.
Read: `build.py` (it already prepends `const EFC_BETA_PAGES`, true only in the Pages beta build), `.github/workflows/pages.yml`,
`CHANGELOG.md`, `outbound/BETA_PLAYTEST_CHECKLIST.md`, `src/efc/57-efc-title.js` and `50-efc-ui-menu.js` (where it shows),
`docs/hud.md` (OSD style).
Steps:
1. **Data at build time.** `build.py` reads the newest dated sections of `CHANGELOG.md` (up to the last 3 dates, about 30
   bullets, bold lead kept, the rest trimmed to one sentence) and a new short file `docs/beta-test.md` (one `- [ ]` line per
   thing to try, grouped by date, newest first), and embeds both as `const EFC_BETA_NOTES = {build, date, changes, tests}`,
   only when `EFC_BETA_PAGES` is true (main stays clean). `build` is the short commit hash (`GITHUB_SHA`, or `git rev-parse`).
   Seed `docs/beta-test.md` from today's changelog: one line per change that needs a human (feel, look, sound).
2. **Popup.** New `src/efc/86-efc-beta-notes.js`: after the title screen, on the main menu, a small centred panel (about
   560 px wide, scrolls inside, never covers the whole menu) in the bodycam OSD style: header "Beta update, <date>, build
   <hash>", two tabs or sections **What changed** and **Needs testing**. Test lines have checkboxes the player can tick (stored
   per build in `localStorage` `efc_beta_notes_v1`); a "Copy my notes" button copies the ticked and unticked lines as plain
   text for the owner's feedback. Close with the button, Escape or a click outside; keyboard operable with visible focus.
3. **When it shows.** Once per new build (compare `build` to the stored one); never in a raid; never on `main`. A small
   "Update list" entry in the main menu (beta only) opens it again. No sound (owner rule: audio stays quiet).
4. **Keeping it fed.** Add one line to `AGENTS.md` hard rules: "Every user-visible change pushed to beta adds a CHANGELOG
   bullet and, if a person must check it, a line in `docs/beta-test.md`." (Docs rule only; no hook.)
Test: `tools/dev/efc/test-beta-notes.mjs`: with `EFC_BETA_PAGES` false the panel never exists; true: shows once per build, not
again after closing, again for a new build hash, reopens from the menu, ticks persist, Escape closes, no element overflows at
1280 by 720. Screenshot of the popup at 1280 by 720 in `outbound/wip-images/`.
Done when: the beta site shows the popup after the next Pages deploy (check `/beta/` with a fetch of `index.html` for
`EFC_BETA_NOTES`, no audio), and `main` has no trace of it.

### BD-25 Soldier pain voices, plate hits and squad reactions (C36) · M · **P1** (owner, 7 Dec 2026)

Owner, 7 Dec 2026: "soldiers should have distinct barks, yelps and urgh sounds when they go down, or when their plates are hit.
Other soldiers should react to a soldier going down: 'Fuck, Echo is down!', 'Plates! They hit plates! I'm good!'"
Today a hit bot only flinches (`09-game.js`, `victim.model.flinch`), dies silently, and the only reaction is the generic `man_down`
bark (`45b-efc-barks.js`). Hostiles have no plates: only the Shield Warden has an armour share (`83-efc-shield-warden.js`), and
player armour (`23-efc-vitals.js`) is a flat damage cut.

1. **Plates for hostiles (host-decided, replicated).** A `plates` flag per Warden outfit and Scavenger tier (`81-efc-warden-outfits.js`
   look data: chest rig or vest = plates), with plate health. A torso hit on a plated soldier is cut and lands on the plate: a hard
   ceramic or steel **plate hit** sound (new, distinct from flesh), a small spark or dust puff, a stagger shorter than a flesh hit,
   and an event `bot:plateHit`. Plates break after N hits; then hits are flesh. Head, arms and legs never hit plates.
2. **Pain vocals, wordless** (new voice kinds in `EFC_BARKS`, lead 0, never queued behind words, short cooldown per speaker):
   `pain_hit` (sharp yelp on a flesh hit), `pain_plate` (winded "urgh", breath knocked out), `pain_down` (the fall: a loud cry or a choked
   grunt), `pain_death` (cut short, or silence on a headshot). Distinct per voice group and per speaker (each bot keeps one voice), 16
   takes per bank like the x4 barks. Positional, not radio-processed when heard in person (the radio chain only on the radio).
3. **Lines** (spoken, so they follow the bark rules: in our invented bark language, English caption, 0.6 s lead where they warn):
   - the hit soldier after a plate hit: `plate_ok` "Plates! They hit plates! I'm good!", "Took it on the plate!", "I'm fine, I'm fine!";
   - a squadmate who sees or hears a soldier go down: `buddy_down` naming him by **callsign** ("Fuck, Echo is down!", "Echo's hit!"):
     each soldier gets a callsign from `EFC_CALLSIGNS` (`40b-efc-lost-contact.js` gives posts callsigns; add a per-soldier one), and
     the line is built as a lead take plus the callsign take, or one take per callsign if the join sounds wrong;
   - a wounded soldier calling out: `wounded` ("I'm hit!", "Medic!"), which can feed the C5 fall-back and help logic.
   The existing `man_down` stays as the fallback when no callsign fits.
4. **Squad reaction, not just a line:** after `buddy_down` the nearest squadmate looks toward the body, one may go to cover or
   suppress the shooter's last known position (uses `suppress` and the C5 tactics when BD-08 lands; until then only the look and the
   bark). Never more than one reaction line per down; host owns the clock like every bark.
5. **Takes:** ElevenLabs (unlimited credits approved for C21 audio, owner 5 Dec), the bulk route and `tools/sfx/c16_barks_x4.py`
   from the x4 batch; pain vocals as non-verbal prompts per voice. Plate-hit sounds: our own, CC0 (Freesound tool) or ElevenLabs SFX.
   New takes go on the `#c21` listening page in their own rows. No playback on the owner's PC: check levels with
   `tools/sfx/loudness_check.py`; the owner listens himself.
6. **Tests:** a harness test (`tools/dev/efc/harness.mjs`) that a plate hit emits `bot:plateHit`, cuts damage and plays `pain_plate`
   then sometimes `plate_ok`; that a kill near a squadmate gives one `buddy_down` with the right callsign within 1.5 s; that a guest
   hears the same lines (replicated); cooldowns hold under a mag dump.

Files: `45b-efc-barks.js`, `45d-efc-bark-voice.js`, new `45g-efc-pain.js` (vocals, plates, reactions), `81-efc-warden-outfits.js`
(plates flag only), the `barks` pack, `docs/barks.md`. Lane: Enemies (not with BD-06 to BD-09 at once); the plate part touches damage,
so run the suite. Before BD-07 Heavy Warden if possible (the Heavy is the obvious plate wearer).

### BD-27 Sights that hit where they point, effects on the barrel tip, visible tracers (C38) · L · P1 (owner, 7 Dec 2026)

Owner, 7 Dec: iron sights don't line up with where the shot lands and the flash and sparks don't start at the barrel tip, on many
guns; "add nicely visible tracers to bullets". Full plan with measurements: [2026-12-07-sights-muzzle-tracers.md](2026-12-07-sights-muzzle-tracers.md).
Steps: S3 one muzzle mapping (viewmodel tip to world) for every effect; S1 sight calibration tool measured from ID renders, table
`EFC_SIGHT_CAL`, 1 px at 1080p; S4 pooled tracers every 4th round, coloured by side, 400 m/s visual; S2 shots along the sight line in
aim; S5 third-person muzzle audit. Owner decisions D1 to D3 in the plan. Lane: Weapon models / viewmodel (after or beside BD-24's
batches; touches `07c-controller.js`, `06-weapons.js`, `67-efc-shot-fx.js`).

### BD-26 "This Is Yantis" intro animatic (C37) · M · P2 (owner, 6 Dec 2026, via Sheepdog; ranked 7 Dec)

Owner's note (Sheepdog, 6 Dec): "Slow pan past a church and beautiful mountains. *This is YANTIS...* Helicopter overhead. Depicting
slow pans of occupiers executing civilians, loading them on a truck (hands behind back). *THEY HAVE TAKEN IT FROM YOU. THEY HAVE
TAKEN YOUR LAND.*" A short in-engine animatic (about 45 to 75 s) that sets up the war before the player's first raid.
Mood reference: the Khor Virap photos of BD-23 (`range-hideout/view-reference/`, project files and the owner's Roadmap Images Unsorted
folder; the portrait one, a stone church tower against a huge snow wall, is the opening frame). Same mountain as the hideout's view:
the central range of Yantis, so the player later recognises it from the balcony.
Shots, all slow (camera on splines, 8 to 15 s each, cuts on black or slow dissolves):
1. A long, slow pan past a **stone church on a rocky spur** with the snow-capped mountain behind, birds, wind; title card in the
   brush script, floating in the world like the range's painted walls (`66-efc-range-script.js`): **THIS IS YANTIS...**
2. A **helicopter** (or a flight of them) passes low overhead; the camera tilts to follow; rotor wash and sound swell.
3. Slow pans over a village square: **occupiers** marching **civilians**, hands behind their backs, onto a **truck**; an execution
   is shown **without gore**: the shot is framed wide or cuts away on the gunshot (the tone of the 6 Dec execution horror, not a
   spectacle). Title cards: **THEY HAVE TAKEN IT FROM YOU**, then **THEY HAVE TAKEN YOUR LAND**.
4. Fade to the title screen (`57-efc-title.js`).
Rules: own content only (no real monastery recreated: an original church in the same spirit; occupier look = the Warden outfits;
civilians = new simple outfits from the soldier rig, no faces in close-up); plays once on first launch and from a menu entry
"Intro", skippable with any key after 1 s; respects muted audio settings; a Video setting turns it off; text in English with the
Yantis script decode effect where it fits. Sound: wind, birds, distant bells, the helicopter, truck engine, muffled orders in the
invented bark language; a low drone or the lament from `yantis-songs-2` under the title cards (owner to pick).
Build: `src/efc/58-efc-intro-animatic.js` (shot list as data: camera keys, actors, timings, captions), a small set location
outside the raid maps, actors posed with the existing soldier rig (hands-behind-back pose as data). Test: a headless run that steps
the timeline and writes a contact sheet (one frame per shot) to `outbound/wip-images/`; no audio playback.
Related, not in this card: the owner's 3 Dec "RPG ambush, this is Yantis" playable tutorial (Sheepdog, `inbound/discord/sheepdog.md`
in vdn-internal) uses the same title lines in the world; card it after this one.
Lane: Menu UI (title hand-off) plus a new set; not with BD-00.

### BD-01 Withdrawn: weapon packs deprecated

The owner deprecated the weapon packs on 6 Dec 2026 (native models and animations only). The pack work is kept on branch
`external-weapon-pack-animation-bakes`. Skip this card.

### BD-02 Keep the suite green: flaky two-player Shield Warden test and three old failures · S

Read: `tools/dev/efc/test-shield-warden-net.mjs`, `test-warden-pace.mjs`, `test-warden-outfits.mjs`, `tools/dev/check_i18n.py`
(or the i18n check `run-all.sh` calls), `docs/bugs-2026-12.md`.
Steps:
1. Run `test-shield-warden-net.mjs` ten times alone; log pass/fail and the failing check. Net tests are timing-sensitive:
   freeze host bots (`off`) during holds and wait on game state instead of fixed sleeps.
2. Find the cause (timing in the test, or a real replication bug in `83-efc-shield-warden.js` messages `shw`/`shh`/`shb`).
   Fix a real bug in code, a timing assumption in the test.
3. Same for `check_i18n` (credit line), `test-warden-pace` (6), `test-warden-outfits` (rotation shows 2 of 4 outfits),
   `test-warden` (a: Marksman and Shield names, the Marksman's perch outside the post radius) and `test-music` (b, f: the menu
   theme still plays in a raid and at music volume 0; check this one first, it may be a real bug from the title radio): each either follows a deliberate
   change (update the test) or is a bug (fix it). Write each verdict into `docs/bugs-2026-12.md`.
Test: ten clean runs of the net test in a row; full suite green on a dispatched GitHub run.

### BD-03 C25-3c support hand stays on the handguard · M

Why: SOL-PROGRESS next step since 5 Dec; the left hand floats off the gun in aim, recoil, sprint and reload.
Read: `src/06f-hands.js` (procedural IK arms), `68-efc-recoil-v4r.js`, `69-efc-vm-poses.js`, `76-efc-vm-sway.js`.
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

### BD-28 Body-recovery raid after death (C39) · M · mid priority (owner, 8 Dec 2026)

Owner, 8 Dec: "after you die, the Raid Again button allows you to respawn with a free loadout and attempt to loot your body back. Dead Wardens will be maintained, but extra squads will have spawned around your body, patrolling. Explain this via tooltip."
Full plan: [2026-12-08-body-recovery-raid.md](2026-12-08-body-recovery-raid.md). The recovery is the same match continued (world, body and dead Wardens kept), not a new raid. Steps: R1 respawn far from the body with the free kit; R2 killed Wardens stay dead; R3 extra squads on a 20 to 50 m patrol ring around the body (new `40d-efc-recovery-squads.js`); R4 the tooltip on "Raid again" (hover and focus, OSD style, text in the plan); R5 second death and timer rules; R6 `test-body-recovery.mjs`. Solo only; online keeps "Back to the squad". Owner decisions D1 to D5, defaults in the plan. Lane: raid flow (`10-efc-raid.js`, `50-efc-ui-summary.js`, `40-efc-wardens.js`); not beside BD-08 (same Warden files).

### BD-29 Looting upgrade (C40) · M · owner, 7 Dec 2026 (Sheepdog)

Owner, 7 Dec: "you can't pick up the gun a Warden was carrying when you kill him ... make their guns a distinct drop and remove the crate spawn when they die; when a Warden dies, make his body itself lootable. Add a thin white outline to all lootable elements so you know you can interact with them. Make the F to loot button a bit less in your face: you need to be looking at a lootable object for a second or two directly before the prompt appears."
Today: `40-efc-wardens.js` on `died` calls `world:body` with `loot:roll('warden')`, so the carried gun is lost and nearby bodies blur together.
Steps:
1. **Own gun drops.** On a Warden's death the host spawns his carried weapon (with its attachments and the rounds left in it) as a separate world item next to the body, replicated like other loot.
2. **The body is the container.** Open the loot panel from the soldier's body (aim at the torso), not a crate mesh; no crate spawns; the roll keeps the rest of his kit. Remove the body container's crate visual.
3. **White outline.** Thin white outline (screen-space or inverted hull, one pass) on lootable bodies, dropped guns and containers within reach; off for emptied bodies; under 0.3 ms in `#bench`.
4. **Quiet F prompt.** Smaller, lower-contrast prompt; shows only after about 1 s of looking directly at the lootable (dwell timer reset when the aim leaves it); keyboard and pad.
5. **Test** `test-loot-drop.mjs`: kill a Warden in the harness, his gun is a distinct pickup with his attachments, body opens, no crate, prompt dwell honoured; two-client check that the drop replicates.
Lane: raid loot (`40-efc-wardens.js`, `24-efc-loot-tables.js`, `50-efc-ui-raid.js`, `50-efc-ui-container.js`); not beside BD-28 or BD-08 (same Warden file).

### BD-30 Sadder Yantesian lament · S · owner, 7 Dec 2026 (Sheepdog)

Owner, 7 Dec: "the Yantis female vocals sound too saccharine; it should be sad, rather." Regenerate "Lai-lo Yantis" in the same ElevenLabs music flow as the anthem (prompt: slower, minor key, grief, sparse guitar, restrained breathy voice, no sweet pop phrasing), 3 takes; download on the owner's PC (the container cannot reach ElevenLabs downloads); replace `radio-lailo-a/b.ogg` after the owner picks. Never play audio unmuted on the owner's PC.

### BD-11 C26 world art grade · M

Read: `docs/plans/2026-12-03-bodycam-rebuild.md` (target screenshot 1), `62-efc-lens.js`, `73-efc-simoun-sun.js`.
Steps: a raid-only colour grade (warm sand, cool shade, bright exposure, slightly flatter textures) plus material tweaks
(lower roughness contrast, less saturated albedo) behind Video setting "Bodycam world grade". No new textures.
Test: contact sheet of four spots per map before and after; frame cost under 0.3 ms in `#bench`.

### BD-12 C7 performance, part 2 · M · **waits on the owner**

Starts only when the owner's `#bench` JSON from the laptop is in `docs/perf.md`. Then: lens grain and title grade cost on a
real GPU, host tick sleep for far bots, draw-call merges, a 20-minute heap check (`docs/HANDOFF-CODEX.md` C7).

### BD-13 Withdrawn: Infima pack pilot

The owner deprecated external weapon packs on 6 Dec 2026 (native guns and animations only; the pack work is on branch
`external-weapon-pack-animation-bakes`). A bought animation pack would be the same route, so this card is parked until the
owner asks for it again.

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
our own code (no Partisan rifles, meshes or audio), optics that aim true with picture-in-picture scopes, and
timed field mods. It replaces the platform part of C2 and C3. Owner decisions M1 to M6 all answered 6 Dec (its section 2): own port of the Partisan bench, native guns only (W8 dropped), picture-in-picture scopes, any part swappable in a raid, barrels and stocks as parts, no wear.

| Thread | Cards | Notes |
| --- | --- | --- |
| BD-19a | W1 every raid gun is moddable, W2 parts catalogue | Foundation; first. |
| BD-19b | W4 save and kit, W3 loot and gunsmith toolbox | After 19a. |
| BD-19c | W7 hideout flow | After 19b. |
| BD-19d | W5 workbench stage (Partisan port, part 1) | Large. After 19a. |
| BD-19e | W6 workbench panel (Partisan port, part 2) | Large. After 19d. |
| BD-19f | W9 optics that aim true (picture-in-picture for 4x and up) | Viewmodel lane: not with BD-03/05. |
| BD-19g | W10 field mods, W11 others see and hear it | After 19c. W11 needs two-client tests: run alone. |
| BD-19h | W12 balance and docs | Last. (W8, parts on pack guns, was dropped with the packs.) |

Lanes: 19a to 19c and 19g touch the stash and weapon-mod files (`19-efc-weaponmods.js`, `21`, `22`, `25`); run one at a time.
19d and 19e touch the workbench UI (`50-efc-ui-workbench.js`) and can run beside them.

### BD-20 Militia player looks and cosmetics (C31) · about 6 to 8 sessions

Plan: [`2026-12-06-militia-looks.md`](2026-12-06-militia-looks.md) (cards C31-0 to C31-12; order 0 to 6, 11, 7, 12, 8, 9, 10). Players become Yantesian militia:
no helmet, no chest rig, belt kit and shoulder bag, balaclava, bandana or shemagh; Wardens keep the army outfits. A simple
cosmetic system: a few slots picked in one hideout screen with a live preview, purely visual, with optional level unlocks from
C30 and transmog slots. Own save key `efc_look_v1`. Owner answers are in the plan (6 Dec).

**Look reference (owner, 7 Dec 2026):** a third-party insurgent concept sheet (Antistasi key art, front and back turnaround), kept out
of this public repo. File `2026-12-07_C31-rebel-cosmetics-ref_Antistasi-key-art-BTS-6.jpg`, in the project files (`militia-looks/`)
and in `Roadmap Images Unsorted` on the owner's PC. The look to take from it: bearded fighter, bare head with a patterned headband,
hooded jacket over a hoodie, cargo trousers with knee pads, boots and gloves; a colour armband on the upper arm and a matching band
on one shin as the faction marker; a sleeve patch; a light strap-on chest and belt rig with a back pouch (fits C31-11 visual gear),
thigh holster. Use it for silhouette, layering and the armband idea in the BD-20a sheet; our own patch, colours and names, nothing copied.

| Thread | Cards | Notes |
| --- | --- | --- |
| BD-20a | C31-0 look-dev sheet | **Gate:** three mock-up turnarounds for the owner. No `src/` work. Nothing below starts until the owner says yes or paints over. |
| BD-20b | C31-1 rigless militia base, C31-2 face covers | Outfit lane. |
| BD-20c | C31-3 clothes, C31-4 fabric and shemagh textures, colourways | Outfit lane. After 20b. |
| BD-20d | C31-5 catalogue and outfit entries, C31-6 look store, C31-11 visual gear (vests, carriers, satchel, frame pack) | Outfit lane. After 20c. May need two sessions. |
| BD-20e | C31-7 appearance screen, C31-12 transmog slots, C31-8 first person (our own arms only) | C31-8 is in the viewmodel lane: not with BD-03, BD-05, BD-19f. C31-7 adds its hideout button next to C30's. |
| BD-20f | C31-9 online check, C31-10 ship | Two-client test: run alone. |

### BD-24 FPS weapon rework: models, hands and animation, sound (C35) · XL · **P0, top priority** (owner, 7 Dec)

Owner, 7 Dec 2026: "Opus works much better when using its own native weapon builds"; target look: the **AK-15K** now in the game, a
clean low-poly bake, and the **RPK** ("a good mix of low-poly and stylised", owner, 7 Dec). Both are Partisan geometry
(`partisan.json` keys `ak15k` and `rpk`, built by `efcPartisanBuild`). Goal: proper detail (bolt carrier, charging handle, selector, rivets and screws, CNC-machined grips, rails),
and attachments to match, **without breaking the viewmodel animation**.

**Why native works (from the code).** The engine never plays clips on a gun. `defineGun` builders (`src/06j-modeles.js`,
`06l-modeles-fusils.js`, our `72-efc-stg44-native.js`) put static meshes in a group and fill one `info` object: hand anchors
(`gripR`, `gripL`, `magGrip`), magazine home and axis (`magHome`, `buildMag`), `muzzle`, `eject`, `butt`, sight line (`sightY`,
`adsZ`), attachment mounts (`mount.optic/muzzle/under/side`) and the bolt cycle (`bolt`). Hands, reloads (`06d-reload.js`), recoil
springs, sway, poses and attachments are all procedural and read only those anchors. Any mesh that fills the contract animates for
free. The AK-15K proves it: Partisan geometry baked into a compact mesh per part slot (`assets/raid-models/partisan.json`), plugged
into the contract by `efcPartisanBuild` (`18-efc-partisan-rifles.js`), borrowing the AK-47's animation family. The external packs
failed because they brought their own skeletons, arms and clips that fought this system (sight line, framing, idle twitch, sleeves).
Note: the AK-15K and RPK meshes are Partisan-derived and the split plan moves Partisan content to the fork, so the redesign makes our own guns.

**Plan.**
1. **Contract first.** `docs/weapons/contract.md`: every `info` field, its units and who reads it. `tools/dev/efc/test-gun-contract.mjs`
   checks every gun: anchors set and inside the bounds, the magazine separable, the sight line clear, every compatible attachment
   mounts. This is the safety net: a new body that passes it cannot break the animation.
2. **Detail kit** `src/efc/87-efc-gunkit.js`: helpers Opus builds guns with, tuned to the AK-15K and RPK look (flat-shaded facets, chamfered
   and bevelled extrusions from 2D profiles, lightening cuts, Picatinny and M-LOK generators, screws and rivets, stippled or CNC
   pocketed grip panels, two-tone metal and polymer materials), merged per material for draw calls. Budget: about 3,000 to 6,000
   triangles per gun in first person, a low version for soldiers and the ground (`efcExtLow`).
3. **Moving parts as separate meshes**, named in `info`: bolt carrier and charging handle (cycle a few millimetres per shot, lock
   back on an empty magazine, released by the existing reload key frames), selector (turns with the B fire-mode change), trigger, mag
   catch, dust cover. Added as optional anchors, so old guns keep working.
4. **Pilot:** build the FPS quality render tool (below), then rebuild the AK-47 at AK-15K quality with the kit, same anchors. Side-by-side sheet (old, new, AK-15K, RPK; hip, aimed,
   reload) for the owner. Gate: owner says yes to the pilot look.
5. **Roll out by family**, one card per batch (AK family, M4 family, SMGs, pistols, shotguns, marksman and sniper, the StG 44 and the
   Second World War guns), each with the contract test and a sheet. Then **attachments** with the same kit (optics, CNC grips,
   suppressors, lights), feeding weapon modding (BD-19).
6. Each rebuilt gun replaces the old body directly (the anchors match); a Video setting "Classic gun models" keeps the old ones
   during the roll-out.
**Required FPS quality render** (owner, 7 Dec 2026). Every rebuilt gun, and the pilot, is judged on one fixed render from the
player's view: [`docs/weapons/2026-12-07-fps-quality-render-reference.jpg`](../weapons/2026-12-07-fps-quality-render-reference.jpg)
(the owner's screenshot: rifle at the hip, the view tilted up so more of the gun shows). Render only, not gameplay:
- head (camera) pitched up slightly, about 25 to 35 degrees as in the reference, so the top, side and receiver read;
- **flat background**: one plain neutral colour behind the gun, no sky, range or map; arms and gun lit the same for every gun;
- **normal FPS view**: the game's standard field of view and hip pose, with the bodycam lens, grain, blur, HUD and compass off;
- 1920 by 1080, same pose and light every time, hip and aimed shots, old and new side by side.
Tool: `tools/dev/efc/gun-fps-render.mjs <gun ids>` (headless, no audio), output to `outbound/wip-images/`. Build the tool in step 4,
before the pilot; every batch card attaches these renders, and the owner approves a gun on them.

**Widened 7 Dec 2026 (owner): a full FPS weapon rework in three tracks, models, hands and animation, sound.** References, analysed
frame by frame and with ffmpeg (no playback), in `docs/research/fps-weapon-rework/`:
[Ravenfield reloads](../research/fps-weapon-rework/ravenfield-reloads.md) (target for **gloved hands and reload animation**; gun detail
a step below the AK-15K and RPK) and [Sandstorm reload sound](../research/fps-weapon-rework/sandstorm-sound.md) (target for **sound**;
its modern segments also show the glove detail we want).

**Track A, models:** steps 1 to 6 above.

**Track B, hands and animation** (from the Ravenfield analysis):
- B1 **Gloved hands**: replace the procedural IK arms' hands (`06f-hands.js`) with modelled low-poly gloves: separate fingers and
  thumb, padded knuckles, a cuff and the sleeve (detail level of the Sandstorm modern gloves, faceted like the AK-15K); a small set of
  **grip poses** as data (pistol grip, handguard wrap, flat magazine grip, fist on a bolt knob, thumb press, palm-heel slap, overhand
  slide rack, fingertip flick, thumb along a lever). Tinted by the C31 looks.
- B2 **Reload choreography as data** per family, keyed to the anchors: tilt-in that **presents the worked part to the camera**
  (roll or pitch 30–90°), hold, off-hand travel, insert with a reactive push, seat (push or slap), bolt or release, return with a
  0.1–0.2 s settle; overlap so there is no dead frame; trigger hand never leaves the grip; camera still. Timings from the analysis
  (rifles 2.0–2.7 s, pistols 1.4–2.0 s, empty adds 0.4–1.2 s, shells about 0.55 s each). Keep the engine's reload lengths unless a
  card changes them on purpose.
- B3 **Contact:** a moved part (magazine, bolt, slide, shell, clip) is parented to the hand while held; no floating hands, no parts
  moving on their own. Moving parts come from Track A step 3.
- B4 Each family's reload is checked on the FPS quality render plus a 10 fps phase sheet next to the analysis table.

**Track C, sound** (from the Sandstorm analysis):
- C1 **Animation events drive sound**: every B2 contact emits an event (`release`, `magOut`, `hookIn`, `lock`, `boltBack`,
  `boltHome`, `slap`, `shellIn`...) and the sound fires on it, 0 to 10 ms after the visual contact.
- C2 **Layered one-shots**: each action is 2 to 4 layers (click, metal body, low thump only on finishing actions, optional scrape),
  3 to 5 variants each, plus a quiet cloth layer during hand travel (with BD-14's rustle).
- C3 **Mix rules**: handling mono, centred and dry over the wide world bed; the level ladder release −22 < lock −18 < slam −12
  (5 ms RMS); one signature tonal ring per weapon at most; checked with `tools/sfx/loudness_check.py` and a new event-timing test.
- C4 Sources: our own recordings, CC0 (Freesound tool) or ElevenLabs takes made for us, never audio from the references. Gunshots
  are not covered by this reference and stay on the C21 work.

**Colour reference** (owner, 7 Dec 2026): [IMBEL IA2 low-poly on Sketchfab](https://sketchfab.com/3d-models/imbel-a2-ia2-low-poly-7fbb31a276a9430395f159c6927fef90)
(someone else's model, so the owner's screenshot of it stays in the private project files, `fps-weapon-rework/colour-reference/`, never
in this repo). What to take from it, not the model itself: **subtle two-tone finishes**, dark (black or gunmetal) metal against tan or
olive drab polymer, worn a little at the edges; **knobs, dials, levers and screws accented** in a subtly different colour (a lighter
steel, a darker oxide, a muted brass), so the moving parts from step 3 read without looking painted. The gun kit's two-tone materials
(step 2) and every batch sheet are checked against it.

**Rough idea, "weird guns"** (owner, 7 Dec 2026, not yet scheduled): fewer M4s and AKs, more unusual service rifles that fit the
militia setting, for example the Brazilian IMBEL IA2 and the Czech vz. 58 (looks like a Kalashnikov, is not one). When the batches
reach the roster, propose a short list of these for the owner first; each is our own native build on the anchor contract.

Order: Track A steps 1, 2 and the render tool first (P0); then B1 and C1 together with the AK-47 pilot (model, hands, reload and
sound in one owner review); then the family batches carry all three tracks.

Files: `87-efc-gunkit.js`, `87b-efc-gun-<family>.js` per batch, the contract test, `docs/weapons/`. Lane: weapon models (not with
BD-19a/b, which change the weapon list, nor BD-04, the Bren sight).

### BD-21 Range rebels on the radio platform, "Show controls" popup (C32) · M · after BD-20

Owner, 7 Dec 2026. **Needs the militia models** (BD-20, C31-1 to C31-5 at least): the rebels wear militia looks, not Warden outfits.
What: on the shooting range's raised platform with the radio (`66-efc-range-radio.js`, crate at x -6.4..-5.7, z 18.5..19.1), three
rebel militiamen stand around in relaxed poses:
- one **leans back against the wall, smoking** (cigarette in hand, a small ember glow and a thin smoke wisp from the C25 smoke, raised to
  the mouth every 8 to 15 s);
- one **leans forward on the railing, arms crossed** on it;
- the third is the agent's choice in the same spirit (for example sitting on an ammo crate by the radio, rifle across his knees).
Rules:
1. Poses are data (a pose table with bone angles, like `operator/poses.json` in Partisan, or the engine's pose format in `06ab-anim.js`),
   with a slow idle breath and weight shift; no walking, no weapons fired, not hostile, not targetable (shots pass through, or hit with
   no effect; never killable).
2. **Heads do not track the player.** Only when the player comes within about 2.5 m does that rebel turn his head (and eyes, if the rig
   has them) to look at him, eased over 0.4 s, clamped to a natural neck range; he looks away again when the player leaves.
3. Approaching the **arms-crossed rebel** (within 2 m, facing him) shows a small dialogue-style prompt in the bodycam OSD style:
   "[F] Show controls". Pressing it opens a **simple popup listing every control**, built from the live key binds (`08a-binds.js`
   `BIND_DEFS` and `Settings.binds`, so rebound keys show correctly) plus the fixed keys (hold R mag check, B fire selector, Alt
   free-look, X Time Dilation once C30 lands, Caps Lock dev slow-mo only with dev mode). Grouped: Move, Combat, Weapon, Inventory,
   Other. Closes with Escape, F or a click; keyboard operable; pauses nothing (the range keeps running).
4. Range only; nothing in raids. No new audio (owner rule: keep audio quiet), except an optional soft UI click on open.
Files: `src/efc/66-efc-range-rebels.js` (placement, poses, look-at), `50-efc-ui-controls.js` (prompt and popup). Range only, so it runs
beside any lane except BD-20 itself.
Test: `tools/dev/efc/test-range-rebels.mjs`: three rebels on the platform, heads still at 6 m and turned at 2 m, prompt only near the
arms-crossed rebel, popup lists every bind (rebind one key and check it updates), Escape closes. Screenshot of the platform and the
popup at 1280 by 720 in `outbound/wip-images/`.

### BD-23 Rebel hideout: the shooting range becomes a militia hideout in the mountains (C34) · L · above BD-22

**Status, 7 Dec 2026:** step 1 (blockout) built in Blender on beta: `tools/blender/range_cave_build.py` -> `assets/scenery/range-cave.glb`,
loaded by `src/efc/66-efc-range-cave.js` (cave shell, frame, bulbs, nets, sandbags, balcony doorway and ledge, the snow cone backdrop drawn
around the camera). Range walls are invisible colliders now. Renders: `outbound/wip-images/2026-12-07_211229-bd23-range-cave-pass1.jpg`;
cost `tools/dev/efc/range-cave-cost.mjs` (+37 draw calls at the spawn view). Next: rock detail and dressing (step 2), rebels (step 3).

Owner, 7 Dec 2026, with a keyframe of the look he wants, seen from the range spawn:
[`docs/range-hideout/2026-12-07-keyframe-range-from-spawn.jpg`](../range-hideout/2026-12-07-keyframe-range-from-spawn.jpg)
(an AI paint-over of our own range screenshot; a mood target, not an asset: build everything ourselves, procedural or modelled).
What the keyframe shows, to match:
- The whole range sits **inside a mountain cave**: faceted low-poly rock walls and ceiling with stalactites, a bright opening at the
  far end letting in daylight through hanging **camo nets** (light shafts, green dapple).
- A **rough steel frame** (I-beam posts and lintels) braces the cave and frames the firing lanes; strings of **bare bulbs** sag
  between the beams, two **floodlights** on a post, **oil lanterns** and wall lamps give warm pools of light against the cool daylight.
- The floor is packed dirt with **duct grates and loose planks**, scattered rocks; **sandbag walls and tyre stacks** form the firing
  line; paper targets hang on a line downrange.
- Left side: a **weapon rack and workbench** with crates, ammo cans, tarps and an open canvas lean-to; the range's weapon tables
  become this rack (still "look at a weapon, press F").
- Right side: **militia rebels** standing, talking and sitting on crates (BD-21's rebels and more), ropes and cables on the wall,
  pinned notes and maps.
- The HUD, lens and compass stay as they are.
**View and balcony** (owner, 7 Dec 2026): the hideout is **hidden in the mountains** and has a **beautiful view of a big blue
snow-capped mountain**, the central mountain range of Yantis. Somewhere there is a **balcony** (a ledge or gallery off the cave, with a
rail or sandbag lip) where the player can **step out and look over the surroundings**. Mood and composition reference: two photos of
Khor Virap in front of a snow-capped peak (third-party photos, one a stock image, so kept only in the private project files,
`range-hideout/view-reference/` and the owner's Roadmap Images Unsorted folder, never in this repo; the third, a portrait shot of the
church against the snow wall, is shared with BD-26). Take from them, not the landmark itself:
- a lone, near-symmetrical **snow cone** filling much of the sky, its lower slopes blue with haze, standing over a wide flat valley;
- a **deep, saturated blue sky**, crisp air, a few wisps of cloud on the peak;
- the foreground as **terraced rock and stone walls** on a spur, with green grass and a few trees, so the hideout feels perched;
- the balcony framed so the mountain sits centred and large behind its rail (a postcard view), seen first when the player walks out.
Build: original geometry only (no real monastery or real mountain recreated); the peak and range as a low-poly backdrop (skybox
layer or distant mesh, no collision), the valley in haze; the balcony inside the range bounds and safe (no falling out). Add the
balcony view to the step (1) sheet as a second shot.
Rules: keep every range function (weapon pick-up, F12 panel, steel targets, combat and movement rooms, radio, reset) and their
tests green; the layout may move, but `test-range*.mjs` must pass. Keep the frame budget (`#bench` on the range before and after,
no more than 1 ms CPU and 150 draw calls added); lights are mostly baked or faked (emissive bulbs, a few real lights). Video
setting fallback for low quality. Original content only.
Steps: (1) a blockout pass of the cave shell, opening and steel frame with a screenshot from the keyframe's spawn view side by side
with the keyframe; (2) dressing and lights; (3) rebels and props from BD-20/BD-21 once they exist (until then, leave marked spots).
Files: `src/efc/66-efc-range-cave.js` (shell, frame, lights), `66-efc-range-dressing.js` (props); range layout in `66-efc-range.js`.
Test: `test-range.mjs`, `test-range-steel.mjs`, `test-range-rebels.mjs` green; a side-by-side sheet with the keyframe in
`outbound/wip-images/`. Rebels need BD-20 (militia models) and BD-21; the cave and dressing do not, so steps 1 and 2 can start earlier.

### BD-22 Omnimovement, second attempt (C33) · L · **low priority, owner gate first**

Owner, 7 Dec 2026: "we are taking another stab at omnimovement". Omnimovement was paused on 3 Dec for the realism pivot (C9, C18;
the old build is on branch `omnimovement-development-paused`, cards in [`2026-11-27-omnimovement-2.md`](2026-11-27-omnimovement-2.md)).
1. **Gate (owner):** ask the owner for detailed Call of Duty reference footage showing how bodies move in **first and third person**
   (dives in every direction, slides, prone turns, landings, how the arms and weapon follow the body). Burndown threads have no human
   oversight, so a thread that reaches this card only writes the shot list it needs into `docs/plans/2026-12-07-omnimovement-3.md`
   and moves on; nothing is built until the footage is in. Reference only: no frames, clips or assets from the footage are committed.
2. Once the footage is in: measure it (timings, body angles, camera height and roll per phase), compare with the paused C18 build, and
   write C33 cards in that file: reuse what held up from C18, keep the realism rules (bodycam camera, no arcade speed), every move
   behind a Game setting.
3. Build in three.js from those cards, host-replicated, first and third person matched.
Ranked last; no lane until step 2.

## 3. Suggested burndown order

Wave 1 (five threads, plus the BD-20a sheet): BD-24 (P0: contract test, render tool, AK-47 pilot), BD-00, BD-02, BD-06, BD-18a, BD-19a, BD-20a.
Wave 2: BD-25 (P1), BD-27 (P1), BD-28 (mid), BD-29 (after BD-28, same Warden file), BD-03, BD-07, BD-10, BD-18b, BD-19b (or BD-19d).
Wave 3: BD-04, BD-05, BD-08, BD-14, BD-18c, BD-19c, BD-26.
Then: the BD-24 batches, BD-09, BD-11, BD-15, BD-16, BD-18d, the rest of BD-19, BD-20b onward once the owner has passed the BD-20a sheet, BD-21 after BD-20, BD-17. BD-23 (its steps 1 and 2 can start any time), then BD-22 only after the owner sends the footage. BD-12 only when the owner has sent `#bench`. BD-01 and BD-13 are withdrawn.

## 4. Not in the burndown

Partisan (C2, C3, C14, split S3 on); omnimovement (C9, C18, paused); C12 dirty lens (needs the owner's reference image);
K8 stash names (owner); C24 slow prone and mantle (owner undecided); anything that needs the owner's PC or ElevenLabs downloads.
