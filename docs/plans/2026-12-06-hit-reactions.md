# C27: hit reactions and near-miss cues (plan, 6 December 2026)

Roadmap step 6 ([ROADMAP.md](../ROADMAP.md)). Source briefs: [bodycam rebuild](2026-12-03-bodycam-rebuild.md) row C27 and the
owner's notes of 6 December 2026. Goal: a Warden that takes a non-fatal hit reacts like a body, not like a clip. It staggers in
the direction of the shot, fights to stay upright, sometimes spasms, and a hard enough hit tips it over. The player who is nearly
hit knows it, by ear first and by a light hint at the edge of the bodycam image second.

## Rules that hold for every card

- **Host authority.** The host (or the solo game) decides every reaction from the hit it applied, then replicates it with one
  small event. Guests only animate what they are told; positions keep coming with the bot's normal state.
- **Raid only.** Outside raids the engine's flinch stays as it is.
- **No new clips, no Mixamo.** Reactions are procedural, on top of the existing pose (`src/06b-soldier.js`) and later the
  ragdoll (`src/06h-ragdoll.js`).
- **Cover AI is not ours.** `src/07b-tactics.js` also carries the Warden cover seams (`40c-efc-warden-cover.js`). C27 adds one
  seam line there and never changes the cover logic. A staggered Warden simply cannot fire or move by itself for a moment; the
  cover code picks up again where it was.
- **Near-miss rules (owner, 6 Dec 2026):** ear ringing only for explosions and the execution shot, never for gunfire; no
  crosshair and no arrow; cues in the bodycam and CRT style.

## Cards

| Card | What | Size | Status |
| --- | --- | --- | --- |
| C27-1 | **Stagger.** A non-fatal hit pushes the Warden along the shot: torso tilt on a spring that overshoots and swings back (the fight to stay upright), knees dip, 1 to 3 stumble steps, aim knocked off, no shot until it has its balance back. Severity from damage and body part (legs stagger more, a survived head hit less). Hits stack up to a cap. Replaces most of the fixed flinch in raids. | M | **done** (this change) |
| C27-N | **Near-miss cues for the player.** A bullet line that passes within 2.5 m of the player's head and is not his own: fly-by whiz under 1.4 m (all guns), the supersonic crack stays where C21-7 put it (rifles, under 8 m), a short CRT edge hint toward the side the bullet passed (darkened edge, a few torn scanlines), and the existing suppression shake. Works for bot shots on the host and for every replayed remote shot on guests. No ringing, no crosshair. | S | **done** (this change) |
| C27-2 | **Fight to stay upright, part 2.** Arms out for balance on hard staggers, the weapon dips and comes back to the shoulder; a stagger toward a wall stops on it (hand on the wall). | M | **done** 6 Dec: support arm out (severity from 0.35), hand to the wall within 0.9 m, weapon dips about the firing hand |
| C27-3 | **Spasm.** Short, uncontrolled twitches for hits in the gut or legs at low health. Host picks a seed; guests replay it. | S | **done** 6 Dec: body or leg hit under 35 health, 60 % (always on a tip-over); 0.9 s of jolts on limbs, head and torso, on the ragdoll when lying |
| C27-4 | **Tip-over.** Above a severity threshold (one big hit or stacked hits), the Warden falls as a *powered partial ragdoll*: `06h-ragdoll.js` points driven by the pose with joint strength that drops, then he gets up (or dies) once the body is at rest. Replicated as one event (seed, direction, strength). | L | **done** 6 Dec: stacked severity 1.0 tips him; pull toward the pose fades from 26 to 1.5 per s2 in 0.7 s (legs 1.6 times, arms 0.4); falls up to 1.6 s, lies 0.6 s, gets up crouched over 1.1 s; no will of his own meanwhile; killed while down, the engine ragdoll continues |
| C27-5 | **Player side.** The player's own camera stagger on non-fatal hits (bounded, never takes control) in the same spring model. | S | open |
| C27-6 | **Tuning pass** with the owner: severity per weapon family, recover time per Warden difficulty. | S | open |

## C27-1 numbers (first pass)

- Severity `k = clamp(damage / 40, 0.2, 1)` times 1.3 for legs, 0.8 for a survived head hit; stacked hits add, capped at 1.3.
- Torso tilt: a 2D spring per soldier (stiffness 60, damping ratio 0.32), kicked at `3.5 k` rad/s along the shot. Peak about
  `0.25 k` rad, then a visible swing back past upright. Armour lowers the damage first, so a rifle body hit on an armoured Warden is about `k = 0.45`.
- Stumble: speed `2.6 k (1 - u)^2` m/s along the shot for `0.45 + 0.75 k` s (`u` from 0 to 1), so 0.3 m to 1 m.
- Balance lock: no fire, no aim-down-sights, no sprint for `0.25 + 0.35 k` s. Yaw is knocked by up to 2.5 rad/s.
- The engine's fixed flinch spring keeps 35 % of its kick, so the impact still reads at once.

## Seams added (one line each)

| File | Owner | Line |
| --- | --- | --- |
| `src/07-bots.js` `botHurt` | WARDEN | `efcStaggerHit(b, dmg, dir)` in raids |
| `src/07-bots.js` near-player block | WARDEN | in raids `efcNearMiss(...)` takes over from the engine's whiz |
| `src/07b-tactics.js` `updateBot` | WARDEN | `efcStaggerDrive(b, I, now)` after the controller input is set |
| `src/06b-soldier.js` pose | lead | `efcStaggerPose(e, _qT, L[J_PEL], dt)` before the lean |
| `src/06b-soldier.js` `animSoldier` | lead | `efcHitReactPost(e, dt)` after the downed pose (balance arm, spasm, tip-over) |
| `src/09c-net.js` remote shot | NETLOBBY | `efcNearMiss(...)` on every replayed shot in raids |

Code: `src/efc/79-efc-stagger.js`, `src/efc/80-efc-near-miss.js`. Test: `tools/dev/efc/test-hit-react.mjs`. Joint recording for a
stick-figure sheet: `tools/dev/efc/hit-react-skeleton.mjs` (bodies do not render in the headless harness, only the weapon).
