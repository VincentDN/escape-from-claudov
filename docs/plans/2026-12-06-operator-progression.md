# Operator progression: XP, levels and perks (C30), plan only

> ID note (6 Dec 2026): renamed from C28 to **C30**, because C28 is the shooting range (`2026-12-05-shooting-range.md`) and C29 the Shield Warden shouts.

Owner ask, 6 Dec 2026 (Vincent): "Add a leveling system where operators can earn xp and select perks. Slowmo is one such ability, only
short bursts of 20 percent at first but more after upgrades." Owner, same evening: **plan only, do not start yet.**

Status: **PLANNED, queued for the token burndown** (owner, 6 Dec: "ready to start when we enter burndown"). Nothing in `src/` changes before then.

## Owner answers (6 Dec 2026, decision cards)

1. Slow-mo: yes, 20 % slower world for a short burst at rank 1, scaling to 60 % slower for 4 s at rank 5.
2. Key: **X**, not Caps Lock. X is today the killstreak cancel key (src/08b-killstreaks.js:323); that cancel moves to Backspace
   and the streak's own key only. Killstreaks are off in raids, so nothing in a raid loses a key. Caps Lock stays the developer toggle.
3. Online the burst slows the world for the whole squad.
4. One progression per browser for now (per operator once the roster lands).
5. Free respec while testing. The six perks are approved as listed.

## Reading of the ask (confirmed by the answers above)

- **"20 percent at first"** is read as: the first rank of the slow-mo perk slows the world by 20 % (the world runs at 80 % speed), for a
  short burst. Upgrades make it deeper and longer, and the cooldown shorter. The top rank reaches the developer toggle's strength
  (world at 40 % speed), so the dev toggle stays the ceiling.
- **One progression per player profile**, like the stash: XP, level and perks live in this browser's storage. There is no named
  operator roster yet (roster size is an open owner decision, see `MEMORY` to-do 3); when a roster lands, the profile becomes per operator.
- **The developer toggle stays** as it is (developer menu, Caps Lock toggles 40 % with no time limit). The perk burst is on **X**,
  a separate key, so both can be used in the same build.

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

- **Key**: **X** (owner, 6 Dec), rebindable through the engine binds list as "Time Dilation". Caps Lock stays the dev toggle.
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

Every card: start from `origin/beta`, branch `claude/burndown-C30-<n>` (or one branch for the whole group), read AGENTS.md and this file,
run `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs` plus the card's own test, commit with
`feat(C30-n): ...`. Cloud container only; any live check stays muted (owner rule). Build with the owner answers at the top and keep every number in one tunable table (`EFC_PERKS`, `EFC_LEVELS`).

### C30-1 Profile store
- New file `src/efc/24b-efc-profile.js` (owned by C30). Storage key `efc_profile_v1`, shape above. Load never throws: corrupt or
  missing storage gives level 1, 0 XP, no perks.
- Level curve `efcProfileNeed(level) = 600 + 200 * (level - 1)`, cap 20; `efcProfileLevelOf(xp)`.
- Services: `profile:get` (a copy with `level`, `xp`, `xpInLevel`, `xpForNext`, `points`, `perks`), `profile:addXp(n, parts)`
  (returns `{ before, after, levelsGained }`), `profile:spend(perkId)` (checks points, max rank, level lock), `profile:respec`,
  `perk:rank(id)` (0 when absent). Event `profile:changed` after every write.
- `EFC_PERKS` table: id, name, ranks, per-rank effect text, per-rank unlock level, per-rank values.
- Accept: `tools/dev/efc/test-profile.mjs` (harness, no rendering) covers the curve at levels 1, 2, 10, 20; XP past level 20 is kept but
  gives no level; corrupt JSON; unknown perk ids dropped; ranks above the level lock clamped on load; spend with 0 points refused;
  respec returns every point.

### C30-2 XP from raids
- Same file. Raid counters reset on `raid:begin`: headshot kills from `hit:confirm (head, kill)`, finished searches (add an event
  `search:done` where 50-efc-ui-raid.js finishes a hold, owner of that file: UI package; one `efcEmit` line, note it in the commit).
- At `raid:over (S)`: parts = kills x 100, headshot kills x 50, searches x 15, `min(150, floor(S.time / 10))`, and when extracted 400
  plus `floor(S.value / 250)`. Add once per raid (guard flag reset on `raid:begin`), store `last: { xp, parts, levelsGained }`.
  Online each player counts their own raid; nothing goes over the network.
- Accept: harness test feeds fake summaries for extracted, dead, MIA; a second `raid:over` in the same raid adds nothing; the
  shooting range (`#range`) and the menus never add XP.

### C30-3 Summary XP block
- 50-efc-ui-summary.js (UI package): under the stats, one line per non-zero part, the total, a bar from the old to the new
  position (0.8 s fill; instant under reduced motion), and "Level N reached, 1 perk point" per level gained. Reads
  `profile:get().last`; the block hides when the profile module is not loaded.
- Accept: Playwright check opens a raid, forces `raid:over` with a fake summary, reads the lines and the level-up text; screenshot
  copy in `outbound/wip-images/`.

### C30-4 Perk board
- New file `src/efc/50-efc-ui-perks.js` + markup in index.html (`scr-perks` screen) and an "Operator" button on the hideout.
  Level, XP bar, points left, one row per perk: rank pips, current and next effect in one line each, the lock note ("Level 8"),
  a Spend button; a Respec button with a one-line confirm in place (no browser dialog).
- Keyboard and pad: arrows move between rows, Enter spends, Escape back to the hideout, visible focus. CRT bodycam style, EFC OSD font
  for numbers (see the bodycam HUD rules in docs/hud.md).
- Accept: Playwright spends two points, checks the pips and points, respecs, checks the reset; focus visible on every control.

### C30-5 Time Dilation (slow-mo perk)
- 78-efc-slowmo.js. Rank table from "Time Dilation ranks". New state: `mode: 'dev' | 'perk'`, `burstEnd`, `coolEnd` (real time,
  `performance.now()` based, not `MATCH.time`).
- Caps Lock: developer toggle, keep today's behaviour exactly. X (bind `timeDilation`): ask the host for a burst with
  `{ burst: true, rank }`; nothing happens at rank 0 or during the cooldown (a short dry click and the cooldown pip flashes).
  While the developer toggle runs, a burst request is refused.
- Host: clamp rank to 1..5, refuse while any slow-mo runs or the player's own cooldown runs (per player id map, cleared on
  `raid:begin`), broadcast `slowmo { on, by, f, dur }`, end the burst itself after `dur` real seconds, then broadcast `on: false`.
  Clients apply `f` as `EFC_SLOWMO.factor` for that burst; the dev toggle restores 0.4.
- Feedback: overlay tag reads the real percentage (`SLOW-MO 20%`); overlay opacity and the crisp chain's wet gain scale with the
  slow-down (k = (1 - f) / 0.6); heartbeat only from rank 3. Cooldown pip in the bodycam OSD (64-efc-bodycam-hud.js, HUD package:
  read a service `slowmo:cool` returning 0..1, one line there).
- `NET_PROTO` 18 to 19 in src/09c-net.js (engine file; one-line change noted in the commit).
- Bind: "Time Dilation" entry `['timeDilation', 'KeyX', 'Time Dilation']` in src/08a-binds.js (raid row, beside raidSafety) so it
  can be rebound. In src/08b-killstreaks.js:323 drop `code === 'KeyX' ||` (cancel stays on Backspace and the streak's own key).
  50-efc-ui-downed.js already blocks KeyX while downed: keep it blocked (no slow-mo while downed). Check BIND conflicts in the
  binds screen (no other default uses X).
- Accept: extend `test-slowmo.mjs` (rank 1 burst gives scale 0.8 and ends after 2 s real time; second press during cooldown does
  nothing; dev toggle still unlimited at 0.4; no rank, no burst) and `test-slowmo-net.mjs` (client asks with forged rank 9, host
  applies rank 5 at most; host ends the burst on both clients; a client's cooldown blocks a re-ask).

### C30-6 Passive perks
- One filter or service per perk at its read site, each a single line, numbers from `EFC_PERKS`:
  `perk:searchTime` in 50-efc-ui-raid.js (need x (1 - 0.12 x rank)); `perk:carry` in `efcInvCap` (+2 kg x rank);
  `perk:med` in 23-efc-vitals.js (time x (1 - 0.15 x rank), bandage heal + 5 x rank); `raid:extractHold` service used by
  10-efc-raid.js, 10-efc-raidhud.js and 64-efc-bodycam-hud.js (7 s - 1.5 s x rank); `perk:sway` in 76-efc-vm-sway.js (x (1 - 0.1 x rank)).
- Online: search, carry, meds and sway are local feel. The extract hold is decided by the host today (10-efc-raid.js runs on each
  player's own machine for its own extract; check, and if the host decides, send the rank with `raid:out`, clamped).
- Accept: `test-perks.mjs` (harness) sets each perk's rank and reads the effective number; carry change never drops items already
  carried after a respec (overflow goes to the stash like efcStashBankOverflow).

### C30-7 Developer menu and badge
- Developer menu (56-efc-devmenu.js): "Grant 5,000 XP", "Reset progression". Main menu: level badge beside the operator name.
- Accept: smoke passes; screenshot of the badge and board in `outbound/wip-images/`.

### C30-8 Ship
- Dispatch `.github/workflows/checks.yml` on the branch (long runs go to GitHub checks), fix failures, merge to beta, ROADMAP row
  to done, SOL-PROGRESS log line, project memory `claudov-progression` updated.

Estimated size: about 700 to 900 new lines, mostly the profile store and the perk board. About one burndown session for C30-1 to C30-3,
one for C30-4, one for C30-5, one for C30-6 to C30-8.

## Open questions for the owner

None. All five were answered on 6 Dec 2026 (see "Owner answers" at the top).

## Coordination

The workbench weapon-modding thread changes the stash and weapon-mod save. This plan keeps its own storage key and touches no stash
file. If that thread later rewards XP for modding, it calls `profile:addXp` through the core.
