# Operator progression: XP, levels and perks (C28), plan only

Owner ask, 6 Dec 2026 (Vincent): "Add a leveling system where operators can earn xp and select perks. Slowmo is one such ability, only
short bursts of 20 percent at first but more after upgrades." Owner, same evening: **plan only, do not start yet.**

Status: **PLANNED, not started.** Nothing in `src/` changes until the owner says go.

## Reading of the ask (owner to confirm)

- **"20 percent at first"** is read as: the first rank of the slow-mo perk slows the world by 20 % (the world runs at 80 % speed), for a
  short burst. Upgrades make it deeper and longer, and the cooldown shorter. The top rank reaches the developer toggle's strength
  (world at 40 % speed), so the dev toggle stays the ceiling.
- **One progression per player profile**, like the stash: XP, level and perks live in this browser's storage. There is no named
  operator roster yet (roster size is an open owner decision, see `MEMORY` to-do 3); when a roster lands, the profile becomes per operator.
- **The developer toggle stays** as it is (developer menu, Caps Lock toggles 40 % with no time limit). With the developer toggle off,
  Caps Lock fires the perk burst instead.

## Design

### XP sources (counted on the player's own machine at raid end, from the raid summary plus raid counters)

| Source | XP | Notes |
| --- | --- | --- |
| Kill (Warden, Scavenger, player) | 100 | from `PL.ent.kills` |
| Headshot kill bonus | +50 | counted from `hit:confirm (head, kill)` |
| Container or body searched | 15 | each finished search, once per container |
| Extracted | 400 | the survival bonus |
| Time in raid | 1 per 10 s | capped at 150; dead or MIA still earn it |
| Value brought out | 1 per 250 | extracted only |
| Died or MIA | keeps everything above except the extract and value parts | |

Rough pace: a decent raid (2 kills, 6 searches, extract, 12 min) is about 1,000 XP.

### Levels

- Level 1 to 20. XP for the next level: `600 + 200 x (level - 1)` (level 2 at 600, level 10 at about 12,600 total, level 20 at about 46,000).
  That is roughly one level per raid early on and one per three or four raids late.
- Each level gives **one perk point**. 19 points in total, so a level 20 operator cannot max every perk; choices matter.
- **Respec**: free in the hideout while the slice is in testing (a button), so the owner can try builds. Later it can cost money.

### Perks (original names; each rank costs one point)

| Perk | Ranks | Effect per rank | Hook it needs |
| --- | --- | --- | --- |
| **Time Dilation** (slow-mo) | 5 | see the table below | 78-efc-slowmo.js (owned by C-slowmo, this card extends it) |
| **Quick Hands** | 3 | searches 12 % faster | `EFC.cfg.searchTime` read in 50-efc-ui-raid.js: add a filter `perk:searchTime` |
| **Pack Mule** | 3 | +2 kg carry limit | `efcInvCap` (21-efc-inventory.js): add `perk:carry` to the base |
| **Field Medic** | 3 | meds work 15 % faster, bandages heal +5 | `efcMedCur` in 23-efc-vitals.js: filter `perk:med` |
| **Cold Feet** | 2 | extract hold 1.5 s shorter | `EFC.cfg.extractHold` read in 10-efc-raid.js and the two HUDs: one service `raid:extractHold` |
| **Steady Breath** | 3 | 10 % less aim sway | 76-efc-vm-sway.js amplitude, filter `perk:sway` |

A perk may require a level (Time Dilation rank 1 at level 2, rank 3 at 8, rank 5 at 14) so the strongest ability cannot be bought at once.
Recoil, damage and health perks are left out on purpose: they change gunfights between players, which the realism pivot keeps grounded.

### Time Dilation ranks

| Rank | World speed | Burst | Cooldown | Unlocks at |
| --- | --- | --- | --- | --- |
| 1 | 80 % (20 % slower) | 2.0 s | 60 s | level 2 |
| 2 | 70 % | 2.5 s | 55 s | level 5 |
| 3 | 60 % | 3.0 s | 50 s | level 8 |
| 4 | 50 % | 3.5 s | 45 s | level 11 |
| 5 | 40 % (the dev toggle) | 4.0 s | 40 s | level 14 |

- **Key**: Caps Lock (the existing slow-mo key), rebindable through the engine binds list as "Time Dilation".
- Burst and cooldown count in **real seconds**, not slowed game time, so a burst cannot stretch itself.
- HUD: the existing SLOW-MO overlay shows the real percentage (`SLOW-MO 20%`), its strength scales with the rank (a 20 % burst gets a
  lighter tint and quieter audio chain than 60 %), and a small cooldown pip sits in the bodycam OSD corner.
- **Online**: slow-mo slows the world for everyone (as today). The client asks the host with its rank; the host clamps the rank to 1..5,
  enforces the burst length and a per-player cooldown, ends the burst itself, and ignores a new request while any burst runs. The host
  cannot verify a client's local rank: acceptable for co-op; a server-side profile is out of scope for the slice. The message gains
  `f` (factor) and `dur`; `NET_PROTO` goes 18 to 19 so older builds cannot mix.

### Save data

- New storage key **`efc_profile_v1`**: `{ v: 1, xp, level, points, perks: { timeDilation: 2, ... }, last: { xp, parts } }`.
  Separate from `efc_stash_v1`, so it **does not touch the stash or the weapon-mod save** the workbench thread is changing.
- Corrupt or missing storage falls back to level 1 with no perks; unknown perk ids are dropped; ranks are clamped to what the level allows.
- Developer menu: "Grant 5,000 XP" and "Reset progression", for testing.

### UI

- **Raid summary**: an XP block under the stats: each source on its own line, the total, the bar filling to the new level, and a
  "Level up, 1 perk point" line. Uses the existing summary card (50-efc-ui-summary.js), no new screen.
- **Hideout**: an "Operator" panel button opens a perk board: the level, XP bar, points left, and one row per perk with its ranks as
  pips, the next rank's effect in one line, and a lock note ("Level 8"). Keyboard and pad navigable like the other hideout lists,
  visible focus, reduced motion respected. In the CRT bodycam style the HUD uses (EFC OSD font).
- Main menu: the level badge beside the operator name.

## Cards (in order; each is one commit, build + check_decl + smoke before each)

- **C28-1 Profile store** (`src/efc/24b-efc-profile.js`): load/save/sanitise `efc_profile_v1`, level curve, services
  `profile:get`, `profile:addXp`, `profile:spend`, `profile:respec`, `perk:rank(id)`; event `profile:changed`. Harness test
  `test-profile.mjs` (curve, clamps, corrupt storage, respec).
- **C28-2 XP from raids** (same file): counters for headshot kills and finished searches during the raid, XP parts computed at
  `raid:over` from the summary, added once per raid (guard against the summary showing twice). Harness test with a fake summary.
- **C28-3 Summary XP block** (50-efc-ui-summary.js): lines, total, animated bar (instant under reduced motion), level-up line.
- **C28-4 Perk board** (`src/efc/50-efc-ui-perks.js` + a hideout button and markup): spend, respec, locks; Playwright check on
  keyboard focus and spending.
- **C28-5 Time Dilation** (78-efc-slowmo.js): rank table, burst timer in real time, cooldown, host clamp and per-player cooldown,
  message fields `f` and `dur`, overlay percentage and strength, cooldown pip, NET_PROTO 19. Dev toggle untouched. Tests: extend
  `test-slowmo.mjs` (burst ends, cooldown blocks, dev toggle still unlimited) and `test-slowmo-net.mjs` (host clamps a forged rank 9,
  ends the burst for both clients).
- **C28-6 Passive perks**: the five filters above, each one line at the read site plus the perk table; harness test per perk.
- **C28-7 Dev menu + badge**: grant XP, reset; level badge on the main menu.
- **C28-8 Full suite** on GitHub checks (dispatch `checks.yml` on the branch), then merge to beta and deploy; ROADMAP row.

Estimated size: about 700 to 900 new lines, mostly the profile store and the perk board.

## Open questions for the owner

1. Is "20 percent" right as **20 % slower for a short burst** (world at 80 %), growing to the dev toggle's 60 % slower at rank 5?
2. Keep **Caps Lock** for the ability, or a different key?
3. Online, a burst **slows the world for the whole squad** (as the dev toggle does). Fine, or should it only slow time for the user
   (much harder: it would need per-player time in a shared world; not planned)?
4. One progression **per browser profile** now, moved to per operator when the roster lands. OK?
5. Free respec while testing?
6. Any perks to add or drop from the six above?

## Coordination

The workbench weapon-modding thread changes the stash and weapon-mod save. This plan keeps its own storage key and touches no stash
file. If that thread later rewards XP for modding, it calls `profile:addXp` through the core.
