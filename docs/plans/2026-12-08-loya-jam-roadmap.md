# Liberation of Yantis (LoYa): 10-day jam demo roadmap

8 December 2026 · owner: Vincent De Nil · target: OpenGame Game Jam #1 · status: **PLAN, waiting on decision D1**

> In LoYa, you are the Resistance. This game blends the mechanics of extraction shooters with the overworld and faction building
> of games like Bannerlord. Push the Occupier from your land by fighting an insurgency struggle across the island of Yantis. Loot
> his weapons to grow your Resistance. Level up your rebels and take back your land. Free YANTIS!

## P0 owner items (Vincent, 8 Dec, on top of everything)

| # | Item | What it means in LoYa (new code, our assets) | Day |
| --- | --- | --- | --- |
| P0-1 | **Militia cosmetics MVP** | On the operator screen (Edit rebel), customise each rebel: 3 bandanas, 3 shirts, 3 pants, 2 hats. Shown on the rebel in the loadout and as sleeve colour on the first-person arms. Saved per rebel. | 7 |
| P0-2 | **AK-47 is the only workbench gun** | An AK-47 made from our AK-74M Zenitco model (CC BY 4.0, credited): stripped to a classic AK-47 look, then attachments and modding rebuilt in LoYa (muzzle, optic, handguard, grip, stock, magazine). Parts are looted in raids. Every other gun is fixed. | 2 (gun), 8 (workbench) |
| P0-3 | **Simple bunker range, not the cave** | LoYa's test range is the older, simpler concrete bunker, with every gun and every AK-47 attachment on a table to try. (Claudov's own beta range is paused with its roadmap: see note in the reply.) | 2 |
| P0-4 | **Operator screen before each mission, one cool idle pose** | Shown before every raid (layout idea from the Sheepdog 6 Dec reference, our own look): the rebel large in the centre, rendered from the waist up, in **one good idle pose** (rifle held low across the body) with subtle shifting idle movement (breathing, weight shift; still under reduced motion). Left: the operation card, Ready up, Edit loadout, Edit rebel (cosmetics). Right: backpack and loadout slots. Pose kept as data, not hard-coded angles. | 7 |

We call it a **demo** from now on. The whole Partisan and Escape From Claudov roadmap is **paused** from 8 December until the jam is submitted. Nothing on `beta` or
`main` of either repo is touched by this plan.

## 0. The rule that changes the plan

The jam rules (https://opengame.io/rules, read 8 Dec 2026) say:

- "A fork, reskin or mod of an existing game, open source or not ... can't enter the jam." Escape From Claudov is built on the
  source of Riposte: Frontline 5.6.0 (`NOTICE.md`), so it is a fork of an existing game.
- "Pre-existing games, and projects already in development, are not eligible." Partisan and Claudov both are.
- Not allowed: "Code from a previous game that makes it that game: its gameplay, levels, enemies, progression or other finished
  systems", and "levels, maps or scenes that were built for another game". That rules out Claudov's raid code, its Wardens, the
  Claudov / Khamsin / Simoun maps and Partisan's campaign map and island as they are.
- Allowed: "an idea or a mechanic you used before, in a new game made during the jam"; "general-purpose code ... and your own
  engine or framework"; asset packs, music, SFX, models and fonts, including AI-generated ones made before the jam, if we have the
  right to use them.
- OpenGame "may request development history, source code, or other evidence that a game was created during the Jam."

So the plan below (route A, recommended) builds LoYa **new, in the new repo, from 9 December**, and reuses our **ideas, mechanics
and assets**, not the two games' code or maps. Route B (section 7) is the original idea, Claudov inside Partisan, published on
OpenGame **outside** the jam (allowed: "You can publish it on OpenGame, but it can't enter the jam").

## 1. Jam facts that set the schedule

| Fact | Value |
| --- | --- |
| Deadline | **Fri 18 Dec 23:59 Pacific = Sat 19 Dec 08:59 Brussels.** Server clock is official; an upload still running at close is late. |
| Our submit target | **Fri 18 Dec 18:00 Brussels** (15 h buffer) |
| How to submit | Deploy with the **OpenGame CLI**, submit that release on the entry page, pick one of ten genre tracks, optional sponsor tracks (ElevenLabs, fal, Meshy), description. Max two entries. |
| Hard tech rules | `index.html` at the root; no absolute paths, no `../`, no symlinks; something renders within 30 s; works at five window sizes from 1024×640 to 3440×1440; desktop, mouse and keyboard, no login, no ads or tracking. |
| Soft targets (warnings) | < 50 MB before first frame, < 10 s to playable, < 1.2 GB memory, ≥ 45 fps at 1080p |
| Judging | Five equal criteria: creativity, depth, fun, performance, visual fidelity |
| Entrant | An individual in their own name (Vincent). Winners announced 30 Dec; a winning game stays online one year. |

## 2. The demo in one paragraph

You start on a low-poly island of Yantis split into **8 regions**, 7 held by the Occupier. Your Resistance is a camp and **4 named
rebels** with almost nothing. Each overworld turn you move your band one region, see Occupier columns move, and pick an
**operation** in a region (ambush a patrol, raid a checkpoint, hit a depot). An operation is a **first-person extraction raid**:
one rebel, one life, loot the Occupier's dead and crates, get out before the timer. What you carry out goes to the **rebel stash**;
the guns you loot arm your other rebels. Rebels earn **XP and levels** (3 perks each). Winning operations lowers Occupier
**control** in a region until it flips to you; liberated regions give recruits and supplies, and the Occupier **counter-attacks**.
Take the capital, **free Yantis**, credits and anthem.

## 3. Owner decisions up front (defaults recommended)

| # | Decision | Recommended default |
| --- | --- | --- |
| **D1** | **Route**: A = new jam-legal build (enter the jam), B = Claudov inside Partisan (publish only, not entered) | **A.** It is the only route that can win. Optional: ask OpenGame on day 1 whether our own framework modules count as general-purpose code. |
| **D2** | Create `VincentDN/liberation-of-yantis` | **Private now, public at submission.** First commit = this plan, so the history starts 8 Dec as jam evidence. (I need your yes: my repo creation was blocked.) |
| D3 | Genre track | **Shooter** (Strategy as second thought) |
| D4 | Sponsor track | **ElevenLabs** (barks, radio, anthem, songs, foley are ElevenLabs takes). Skip fal and Meshy unless a model is made with them. |
| D5 | Overworld shape | **Region-node map** (8 regions, turn-based moves), not free-roam Bannerlord travel. Free travel, lords and diplomacy are cut. |
| D6 | Raid view | **First person, bodycam look** (the Claudov feel, rebuilt lean) |
| D7 | Rebel goes down in a raid | **Wounded for 2 turns, kit lost on the body.** Permadeath off. |
| D8 | Solo or co-op | **Solo only.** No networking. |
| D9 | Which of our assets to reuse | **Our own and cleared ones only**: Partisan low-poly weapon GLBs, ElevenLabs barks / radio / anthem / songs / foley, CC0 textures and music, the seahorse coat of arms, OFL fonts. Each one listed in a `CREDITS.md` the jam requires to be honoured. Nothing with unclear rights; Mixamo clips only if sealed as on Claudov. |
| D11 | Rebel body for the cosmetics and operator screen | **Bake Claudov's heavy soldier (Riposte's MIT body builder plus our heavy build) into a GLB asset**, credited, with your sealed Mixamo clips. Not the purchased Partisan body. Add it to the OpenGame question. |
| D10 | Your time | **Two 30-minute play sessions**: Tue 15 Dec evening (loop check) and Thu 17 Dec evening (final feel). Everything else runs without you, checks headless and muted. |

## 4. Day by day

Each day ends with a playable build on the repo's GitHub Pages preview, CI green, and a one-line status in `docs/STATUS.md`.
Long runs (full Playwright suite) go to GitHub checks, per your rule. All in-browser checks are headless and muted.

| Day | Date | Milestone (gate at end of day) |
| --- | --- | --- |
| 0 | Tue 8 Dec | This plan; decisions D1, D2 asked |
| 1 | Wed 9 Dec | **Skeleton and pipeline.** Repo, `index.html` at root, vendored current three.js, relative paths only, state machine (title → overworld → raid → debrief), save in `localStorage` (`loya-save-v1`), CI (lint, `node --test`, Playwright smoke at the 5 window sizes). **First OpenGame CLI test deploy** so submission is never a surprise. |
| 2 | Thu 10 Dec | **Shooting feels right.** FPS controller (walk, sprint, crouch, lean), the **AK-47 from the Zenitco model (P0-2)** and a pistol, mags, reload, recoil, muzzle flash, tracers, hit marker; health, bleeding, bandage. **Simple bunker range (P0-3).** |
| 3 | Fri 11 Dec | **The Occupier fights back.** One soldier type with patrol, alert with a bark 0.6 s before acting (telegraphing is core), take cover, shoot, die. Bodies are loot containers, their own gun drops. Raid timer and extraction zones. |
| 4 | Sat 12 Dec | **Three raid maps, built new** from one modular low-poly kit: Roadblock (patrol ambush), Village checkpoint, Harbour depot. Night/day variant. **A full raid can be won, lost and extracted.** |
| 5 | Sun 13 Dec | **The island.** New low-poly Yantis with 8 regions, Occupier control per region, band marker, turn button, operations offered per region, launch raid, results flip control. Occupier columns move and counter-attack. |
| 6 | Mon 14 Dec | **The Resistance grows.** Stash, 4-rebel roster, simple slot kit screen (primary, sidearm, armour, 6 pockets), XP and levels with 3 perks, wounds, recruits and supplies from liberated regions, win (capital freed) and lose (camp overrun) states. **Loop feature-complete.** |
| 7 | Tue 15 Dec | **Operator screen (P0-4, P0-1).** Rebel body baked from the heavy Claudov soldier (credited), one idle pose with subtle movement, the pre-mission screen, militia cosmetics per rebel. **Your play session 1.** |
| 8 | Wed 16 Dec | **AK-47 workbench (P0-2) and sound.** Attachments looted in raids, fitted on the workbench; gunshots by distance, foley, barks with English captions, anthem on liberation; mute and volume. |
| 9 | Thu 17 Dec | **Look, speed, freeze.** Bodycam effect (light), lighting per map, win/lose screens; perf pass (45 fps at 1080p, < 50 MB before first frame, < 10 s to playable); bug bash, the 5 window sizes, entry page text, screenshots, `CREDITS.md`. Content freeze at 18:00. **Your play session 2.** |
| 10 | Fri 18 Dec | **Submit by 18:00 Brussels** with the OpenGame CLI; play the hosted build headless; repo public. After that, hands off. |

Slip rule: if a day's gate is not met, the next day starts by cutting from section 5, not by moving the deadline. Day 10 is
protected and gets no new features; day 9 only polishes.

## 5. Cut list

**Out of the jam (cut now):** multiplayer and co-op; Bannerlord free travel, lords, diplomacy and village dialogue; weapon modding
W1-W12 beyond the AK-47 (other looted guns are fixed); Tetris-grid inventory; omnimovement (slide, dive, prone); operator
XP plan C30 beyond 3 perks; cosmetics and militia looks C31; body recovery BD-28; Shield and Marksman Wardens; plates and pain-voice
system C36; slow-mo; Claudov's cave range; operator customiser; the 7 deprecated maps; Claudov's and Partisan's maps and code as such (rules, section 0).

**Cut in this order if behind:** (1) the third raid map, (2) Occupier counter-attacks (control only goes down), (3) perks (levels
only raise health and carry), (4) night variant, (5) tutorial raid (a text card instead), (6) radio briefings, (7) the pistol.
**Never cut:** the P0 items, the full loop raid → stash → arm a rebel → region flips → win, the OpenGame deploy, and the
performance targets.

**Later (after the jam, back to the paused roadmap):** what LoYa proves feeds Partisan and Claudov, not the other way round.

## 6. Risks

| Risk | Mitigation |
| --- | --- |
| Eligibility challenged | New repo from 8 Dec, daily commits, no Claudov or Partisan code or maps copied; keep this plan as the record. |
| Ten days is short for a new FPS | One enemy type, three small maps, slot inventory; slip rule; agents work in parallel lanes (shooter / AI / overworld / audio-UI) from day 2. |
| OpenGame CLI surprises | Test deploy on day 1, again on day 6 and day 9. |
| Performance on judges' machines | Budgets from day 1, perf pass day 8, no post effects that cost more than 2 ms. |
| Asset rights | Only our own or cleared assets, `CREDITS.md` from day 1. |

## 7. Route B (if you choose it): Claudov inside Partisan, not entered

The 27 Nov integration plan, phase 2 only, cut to 10 days: the bridge (`host:raid/kit/commit/exit`) in Claudov's mod layer, a
`combat/` page in Partisan, the Oros Roadblock as the first Claudov fight, one-operator deploy, settle into the stash, maps limited
to Claudov, Khamsin and Simoun. Published on OpenGame as a normal game, **not a jam entry**. Days: 1-2 split S3/S4, 3-5 bridge and
fixtures, 6 roadblock map, 7 operator deploy and stash, 8 perf, 9 freeze, 10 publish.

---
Sources: OpenGame jam rules https://opengame.io/rules (read 8 Dec 2026); Claudov `NOTICE.md` and `docs/plans/2026-12-05-partisan-split.md`
on `beta`; Partisan `docs/partisan-claudov-roadmap.md`.
