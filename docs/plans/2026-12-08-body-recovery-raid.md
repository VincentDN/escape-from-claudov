# Body-recovery raid after death (C39)

Owner, 8 December 2026, mid priority: "after you die, the Raid Again button allows you to respawn with a free loadout and attempt to
loot your body back. Dead Wardens will be maintained, but extra squads will have spawned around your body, patrolling. Explain this
via tooltip."

Card BD-28 in the [burndown roadmap](2026-12-06-burndown-roadmap.md), ROADMAP row 12b. This file is the plan only; nothing here is
built yet. Size M, about two sessions.

## 1. What exists today (read 8 Dec, beta 82eb8c7)

- **Death drops a body.** `10-efc-raid.js` on `died`: `world:body` (30-efc-world.js) sends the carried items to the host, which
  makes a lootable body container at the death spot. Then `raid:commit('dead')` writes the stash (the kit is lost) and the
  summary opens after the death hold (2.5 s, longer after an execution).
- **Raid again** (`50-efc-ui-summary.js`, `efcSumLeave('again')`): `raid:leave` goes to the menu, which ends the match, then
  `efcUiRaidLaunch(map)` starts a **new** raid. The world, the body and every Warden are rebuilt from scratch.
- **Free kit** already exists (`22-efc-stash.js`, `raid:freeKit`, P6): the SKS, a full magazine and 30 rounds, items flagged `free`.
- **Wardens respawn** at posts after `wardenReassign` (`efcWardenCanRespawn`, 40-efc-wardens.js).

## 2. Design

The recovery raid is the **same match, continued**, not a new one. That keeps the world for free: dead Wardens, opened and looted
containers, dropped guns and the player's body all stay as they are.

1. **Offer.** On the summary after a **solo death** (result `dead`, offline, a body was dropped), "Raid again" becomes the
   recovery button. Its label stays "Raid again" (owner's words); the tooltip explains it (section 3). After an extraction or
   MIA, or online, the button keeps today's behaviour.
2. **Respawn.** The summary closes without `raid:leave`. The player respawns alive at an insertion point at least 150 m from the
   body (the farthest one on Simoun, whose ring is 140 m), with the free kit (`raid:freeKit`) in a fresh `EFC.inv`. The raid state
   goes back to `live`; `EFC_RAID.recovery = { body: id, pos, n: 1 }`. The quiet phase (aiQuietSee/aiQuietHear) applies again
   until the player fires.
3. **Dead stay dead.** In a recovery raid `efcWardenCanRespawn` returns false for every Warden killed before the death (a flag
   `b.efcStayDead` set when the player dies). Wardens alive at the death keep their posts and alert state cools to calm.
4. **Extra squads.** The host spawns `recSquads` (default 2) squads of `recSquadSize` (default 3) Wardens, entering from map edges
   or the nearest posts, then **patrolling** a ring of 20 to 50 m around the body (patrol goal like `efcGuardGoal`, waypoints on the
   ring, one pauses near the body). They follow every existing rule: bark 0.6 s before acting, cover AI, quiet phase. Spawned
   out of the player's sight, at least 60 m from the player.
5. **The body.** The body container keeps every item, marked with the player's name ("Your body"). Looting it is normal container
   use. No map marker by default (owner decision D3).
6. **Ways out.** Extracting banks everything carried, body loot included (`raid:commit('extracted')`). Dying again ends the raid
   for good: the summary shows "Killed in action" with only "Hideout" and a plain "Raid again" (new raid), unless D2 says otherwise.
   The raid timer keeps running from where it was, with a floor (D1).
7. **Online later.** Solo first. Online, the button reads "Back to the squad" and nothing changes. A squad version (host decides,
   replicated) is a follow-up card.

## 3. Tooltip

On the "Raid again" button, only when a recovery is on offer. It shows on mouse hover **and** on keyboard or pad focus (the button is
focused when the summary opens, so the text is visible straight away), in the bodycam OSD style, above the button. Not a native
`title` attribute (keyboard and pad players never see those). `aria-describedby` points at it.

> **Recovery raid.** Go back in with a free kit and loot your body to get your gear back. The Wardens you killed stay dead, but
> extra squads now patrol around your body.

## 4. Steps

| Step | What | Files |
| --- | --- | --- |
| R1 | Keep the match on "Raid again" after a solo death; respawn at a far insertion point with the free kit; raid state back to live. | `10-efc-raid.js`, `10-efc-raidkit.js`, `50-efc-ui-summary.js` |
| R2 | Dead Wardens stay dead in the recovery raid. | `40-efc-wardens.js` |
| R3 | Extra squads around the body: spawn, ring patrol, knobs `recSquads`, `recSquadSize`, `recRingMin`, `recRingMax`. | new `40d-efc-recovery-squads.js` |
| R4 | Tooltip on the button (section 3), focus and hover, reduced motion respected. | `50-efc-ui-summary.js`, `shell.html` (CSS) |
| R5 | Second death and timer rules (D1, D2); summary result for a recovered raid ("Body recovered" line when the body was looted). | `10-efc-raid.js`, `50-efc-ui-summary.js` |
| R6 | Test `test-body-recovery.mjs` (harness, no frames): die, recover, Wardens killed before stay dead, N extra squads within the ring, body items extract and land in the stash, second death ends the raid. Add to `checks.yml`. | `tools/dev/efc/` |

## 5. Owner decisions (defaults used if no answer)

- **D1 Timer.** Default: the clock keeps running, with a floor of 10 minutes left when the recovery starts.
- **D2 Tries.** Default: one recovery per raid; die again and both bodies are lost.
- **D3 Body marker.** Default: none (realism); the player remembers where they fell. Option: a rough circle on the C11 map.
- **D4 Squad strength.** Default: 2 squads of 3, regular Wardens (no elites, no Shield or Marksman).
- **D5 Free kit.** Default: today's free kit (SKS, 30 rounds). Option: the free kit plus one bandage.
