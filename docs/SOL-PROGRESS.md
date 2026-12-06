# Codex Sol progress (checkpoint file)

Update this file and push after every step of a card (rules: section 0 of [`CODEX-SOL-TASKS.md`](CODEX-SOL-TASKS.md)). A
fresh session reads this first and continues from **Next step**. Keep it short: the current card block plus a one-line log.

## December 6 update

**Next step (re-ranked 6 Dec evening):** follow the ranked list in [`ROADMAP.md`](ROADMAP.md) "Next steps": weapon-pack fixes (Remington sleeve, M4 left hand), the flaky two-player Shield Warden test, then C25-3c support hand. Engine decision: stay on three.js (owner, 6 Dec).

**Owner polish, 6 Dec (ahead of the roadmap).** Execution horror moment on the victim's machine (`src/efc/45e-efc-exec-horror.js`: view turns to the executioner, synth drone and dissonance, C21 heartbeat d4, riser on his last line, white flash, loud bang, ear ringing d3 as the one exception to the explosion-only rule, "OPFOR got you... better luck next time, human", raid summary held 6.5 s via `raid:deadHold`). Lost contact (`40b-efc-lost-contact.js`, `50-efc-ui-radio.js`): a wiped post with no Warden alerted gets a radio call in radio green, then one or two Wardens of the nearest post walk out 3 s later (net message `rlc`). Warden cover (`40c-efc-warden-cover.js`, seams in `src/07b-tactics.js`): no strafe or jiggle in raids, cover when hit or pinned, half step and lean out of full walls, new cover after 2 to 4 peeks or a hit. Weapon slots renamed Long rifle (key `primary`) and Short rifle (key `sidearm`: pistols, SMGs, shotguns); old saves migrate; starter loadout AK-47 + MP5. Workbench radio default track `radio-yantis-a` (settings sv 10). Tests: `test-downed.mjs` (horror checks), `test-lost-contact.mjs`, `test-warden-cover.mjs`, updated `test-items.mjs`, `test-operator.mjs`, `test-music.mjs`, `test-bench.mjs`; shots `tools/dev/efc/exec-horror-shot.mjs`, sheet `outbound/wip-images/2026-12-06_103221-exec-radio.png`. Known old failures, not from this change: `test-ui` credits list, `test-music` (1) short squelch decodes and (e) death (a 500 body hit now downs).

## December 5 update

**Pause point, 5 Dec ~10:30 UTC (usage limit).** Done and on beta today in this thread: BUG-1205-1 (preview card hides on panel close), BUG-1205-2 (film grain), BUG-1205-3 (Simoun raids without the sandstorm, `73-efc-simoun-sun.js`), and one StG 44 only (Tripo GLB, `49-efc-stg44.js`, Partisan StG 44 bodies and variants removed; save alias `EFC_ITEM_ALIAS` in `20-efc-items.js`). Later 5 Dec: C25-5 effects tune (thicker streaks, trail per shot, louder guns, 60 % less smoke), C22-6 gentler blur and vignette, C25-3d reticle lag (`74-efc-reticle-lag.js`). Bren sight line moved left (-0.066). **Next step:** C25-3c support hand, then the Bren's tall rear-sight leaf (part of an unnamed body mesh).

**C16-9 to C16-13 downed state and execution** (5 Dec, owner defaults confirmed the same day: 30 s bleed-out, no shooting while downed, solo players go down too). `src/efc/23a-efc-downed.js`: a lethal body hit downs a human player at 1 health (headshots still kill); crawl at a fifth of walking speed, no firing, aiming, reloading, grenades, kit or extraction; any further hit kills; bleed-out at 30 s through `killEnt`, credited to whoever downed them; a squadmate within 1.5 m holds F for 5 s to revive at 25 health (moving or being hit cancels). The downed player's own machine decides (the engine applies player hits there); the host relays (`dn`, `dnS`) and checks revives (`rv`). Bodies lie on the ground on every machine, hit volumes too. Bots stop targeting a downed player. `src/efc/45c-efc-execution.js` (host): the nearest hostile that sees a downed player with no standing human within 15 m barks `execute_taunt`, walks to 2 m, draws the M9, barks `execute_final` and fires 1.5 s later, at least 4 s after the first line; it gives up when hurt, when a standing human comes within 15 m, or on a revive. Barks now reach guests (`brk`, the caption half of C16-8). `src/efc/50-efc-ui-downed.js`: static dark edge, thin bleed bar, the executioner's lines large, revive prompt. The downed cry (B5/B11) plays from `56-efc-wounds.js`. Execution cues added to `docs/barks.md` (24 more takes when C16-5 records). Tests: `test-downed.mjs`, `test-downed-net.mjs`; screenshot `docs/barks/execution.png` (copy in `outbound/wip-images/2026-12-05_093353-c16-execution.png`). Still open in C16: the voice (C16-5 to C16-8).

C21-4 and C21-5 (ElevenLabs pilot and batch): 85 takes for 32 cues generated, recovered, levelled and encoded into `realism_fire` and `realism_body`, credited as `elevenlabs-c21`; every take at or under -1 dBTP. On `beta` since 5 Dec (listening page `#c21`). Retakes done 5 Dec after the owner approved all C21 audio: 38 new takes (13 cues replaced at their planned lengths, 2 more takes each for B6 to B12), 101 takes in all; see the [batch log](audio/c21/README.md). C21-1 (FFSL map) is still open: the 20 FFSL WAVs are fetched but `docs/audio/ffsl-map.md` is not written.

Also 5 Dec: **C21-10** wound sound (`src/efc/56-efc-wounds.js`): the host picks a vocal and gore per hit, replicated as `c21w`; headshots silent; body falls by surface; no hit-marker ping in raids; the player's own breathing below 60 health. Downed-state rows wait for C16-9. **C21-2** `tools/sfx/ir_synth.py` makes our six IRs (`realism_space`, credited `efc-ir-synth`); `tools/sfx/freesound_cc0.py` is written but needs the owner's `FREESOUND_TOKEN`. **C21-8** (`src/efc/57-efc-spaces.js`): the listener's space (8 map rays and the ceiling, 4 times a second) picks the IR of each engine reverb, crossfaded. Shots behind one wall lose 8 dB and their highs above 1.2 kHz, behind two or more 14 dB above 500 Hz. Still open in C21-8: source-side space, slapback from measured walls. **C21-7** (`src/efc/58-efc-gunfire-bands.js`): in raids the report delay follows the speed of sound up to 1.8 s, and rifle and sniper bullets passing within 8 m crack (A5) at closest approach, before the report. **C21-9** (`src/efc/59-efc-mix.js`): body-mic band-pass on the player's own shots, ear ringing for 3 to 8 s only after an explosion within about 14 m (fixed 5 Dec at the owner's report: rifle fire rang the ears), and a Raid realism block in Audio settings. HDR window still open. **C22** bodycam lens (`src/efc/62-efc-lens.js`): barrel distortion with the centre scale kept, dark soft corners, edge fringing and grain, eased while aiming; Video settings Bodycam lens and strength; [contact sheet](../outbound/wip-images/2026-12-05_082452-c22-lens.png). Tests: `test-wounds.mjs`, `test-spaces.mjs`, `test-gunfire.mjs`, `test-mix.mjs`, `test-lens.mjs`, `test-c21-page.mjs`. **C21-11**: the `#c21` page has a Scenes section (distance, six spaces, walls, wounds) through the game's own sound code. **C26** HUD parts (`src/efc/64-efc-bodycam-hud.js`): in raids only a top-centre compass; Check Mag adds weapon, ammo type, health and time; setting Bodycam HUD in raids; test `test-bodycam-hud.mjs`. C26 art style still open. **C21-9 HDR window** (`src/efc/65-efc-hdr.js`): the loudest shot in the last 300 ms sets a 30 dB window and the world bus (footsteps, foley, voices) ducks up to 20 dB under it, released over 1.5 s; Audio setting Loud shots mask quiet sounds; test `test-hdr.mjs`. **C21-12**: `tools/sfx/loudness_check.py` (107 takes pass, see `docs/audio/c21/loudness.csv`) and a new `CHANGELOG.md`; only the owner's listening session is left. **C21-8 slapback** (`src/efc/66-efc-slapback.js`): outdoors in raids up to three reflections off the measured walls (2 x distance / 343 s, 2.5 kHz low-pass) replace the engine's fixed street echoes; test `test-slapback.mjs`. **C25-5 and C25-4b** after the V4R drill (`src/efc/67-efc-shot-fx.js`): dense muzzle smoke from the muzzle that stacks over a burst and fades by 1.5 s, 20 to 40 orange spark streaks per shot and from hard impacts, replacing the engine's thin smoke and glow sparks in raids; Video setting Dense smoke and spark streaks; test `test-shot-fx.mjs`, [sheet](../outbound/wip-images/2026-12-05_085440-c25-shot-fx.png). **C25-3a** (`src/efc/68-efc-recoil-v4r.js`): in raids the viewmodel uses V4R's spring families (location omega 5, zeta 0.85; rotation omega 9, zeta 0.22), a random yaw and roll twist of about 7 degrees per shot (30 % at full aim) and a camera roll that grows over a burst; Game setting V4R recoil feel; test `test-recoil-v4r.mjs`. **C25-3b** (`src/efc/69-efc-vm-poses.js`): sprint is port arms (muzzle up on the right), and after 0.6 s at full pace without firing or aiming long guns drop to low ready (muzzle down-left, 35 degree cant), back up in about 0.12 s on fire or aim; Game setting V4R run and sprint poses; test `test-vm-poses.mjs`, [sheet](../outbound/wip-images/2026-12-05_091022-c25-poses.png). **C25-4** (`src/efc/70-efc-flash.js`): the rosette at about half size for two frames, a stronger viewmodel light, a warm-white world light pulse and 3 to 6 side jets; Video setting V4R muzzle flash; test `test-flash.mjs`. **C22-6** (in `src/efc/62-efc-lens.js`): optional round lens mask with black corners and a blue rim (Video setting, off by default) and a camera-turn motion blur (on by default, off with reduced motion); test `test-lens-mask.mjs`, [sheet](../outbound/wip-images/2026-12-05_092138-c22-6-mask-blur.png). **Alt free-look** (owner 5 Dec, D4 free-look part; `src/efc/71-efc-free-look.js`): hold Alt in a raid to turn the head up to 110 degrees left or right and 65 up or down while the gun keeps its heading; shots follow the gun (camFwd), the crosshair hides, ADS falls back to hip view, the compass and blur follow the head; test `test-free-look.mjs`.

## December 4 update

C20-1 through C20-6 complete. Protocol 17 restores forward sprint, crouch-slide, jump, scoped aim and standing/crouched hit volumes. First-person legs and weapon handling remain active. Browser checks passed for the restored movements, self legs, bandaging, magazine checks (local and network), Wardens, Scavengers, lean and private lobbies. See the [movement contact sheet](../outbound/2026-12-04-realism-movement.jpg). The next track is C21 realistic combat audio.

## Historical November checkpoint

## Current card

- **Card:** C18-15 movement sound hooks and Foley shot list.
- **Next step:** C18-16 movement review, tuning guide and beta checklist.
- **How to verify:** Use the [beta playtest checklist](../outbound/BETA_PLAYTEST_CHECKLIST.md).
- **Checks so far:** Build, declarations, raid smoke and movement sound checks passed. Verified one slide cue and one cloth and surface impact cue per dive.
- **Questions for the owner:** C17-2 still needs the steep-pitch framing choice. C16-5 requires approval of the [five-line bark sample sheet](barks.md#recording-plan) before generation.
- **Watch out for:** C19 retains the existing CC0 nearby, distant and suppressed shots. C17-3 waits on C17-2 visual acceptance.

## Next open cards, in order

1. Continue with C18-16 and the [Omnimovement 2 plan](plans/2026-11-27-omnimovement-2.md).
2. C16-5 to C16-13 and C17-2 to C17-4 can resume when the owner decisions are recorded.
3. C2-1 to C2-8, Partisan modding and weapons.
4. Then C11 and C12 (section 6), followed by C3 to C8 and C14 (section 7).

Blocked on the owner: K8 (stash names, one line or two), C12 (reference image missing). Owner may still change K10's drop zone.
C1-2 hand contact quality on the contact sheets (`docs/weapon-check/`) needs the owner's eye.

## Log (one line per finished card, newest first)

- 2026-12-05 Claude: C25-7 V4R FX drill: orange-gold embers instead of the starburst, lit billow smoke on the muzzle (owner density kept), warm flash; rig tools/dev/efc/v4r-fx-drill.mjs.
- 2026-12-05 Claude: HOTFIX-1205-R jackhammer recoil (rotation spring near critical, engine rotation impulse x0.3, twist and camera roll cut, stiffer rearward punch, calmer look lag) and toggle lean as the default.
- 2026-12-05 Claude: C16-9 to C16-13 downed state, revive, execution with telegraphed barks, online relay and the downed view.

- 2026-11-28 Codex Sol: C18-15 routed slide and dive sounds through movement transitions and added the movement Foley recording list.

- 2026-11-28 Codex Sol: C18-14 matched dive flight and impact hit volumes to the animated body and checked Warden damage.

- 2026-11-28 Codex Sol: C18-13 synchronized the movement clips over protocol 16 and corrected the side landing poses.

- 2026-11-28 Codex Sol: C18-12 added left and right prone roll clips and anchored the weapon while the body moves underneath.

- 2026-11-28 Codex Sol: C18-11 added 12 original movement clips and kept lateral and backward sprint feet planted through ground contact.

- 2026-11-28 Codex Sol: C18-10 added ten original dive clips with blended transitions and aim during flight and landing. Captured the full body and first-person legs.

- 2026-11-28 Codex Sol: C18-9 added the Claudov animation editor with 31 channels, split previews, keyframes and JSON import/export.

- 2026-11-28 Codex Sol: C18-8 added distinct sprint, tactical sprint, slide and dive weapon holds, followed by impact recovery. Captured three contact sheets.

- 2026-11-28 Codex Sol: C18-7 added camera curves for slides and dives, an impact dip, and reduced-motion handling. Captured three Simoun contact sheets.

- 2026-11-28 Codex Sol: C18-6 added four sprint speeds, restricted tactical sprint to the forward arc, and verified slide headings in all eight directions.

- 2026-11-28 Codex Sol: C18-5 added slide-to-dive, slide-jump-to-dive, tactical sprint carry and a timed fast get-up into sprint.

- 2026-11-28 Codex Sol: Fixed a beta regression where bark cooldowns blocked Warden firing and reloads. Verified simultaneous firing and the sight-to-fire raid scenario.

- 2026-11-28 Codex Sol: C18-4 verified firing behind the dive heading, bounded body twist, half-speed aiming, air steering and the in-flight action gates.

- 2026-11-28 Codex Sol: Integrated directional prone, side and supine landings. Ground and air tests covered all headings, two in-flight view changes, impact, side settle and return to standing. The final C19 audio suite passed 111 checks.

- 2026-11-28 Codex Sol: Integrated the C18-1 phase model and C18-2 ground dives. All eight directions, three slide/dive settings, wall clearance and cooldown passed.

- 2026-11-28 Codex Sol: C19 produced 34 first-person variants across 17 recorded profiles from 14 ElevenLabs generations (233.310 credits) and CC0 bases. Updated the beta playtest checklist.

- 2026-11-28 Codex Sol: Wired the final C13 gameplay cues, corrected remote gunshot routing, aligned all imported Partisan rifle profiles, and updated stash placement and operator preview. Added the beta playtest checklist and C19 firing card.
- 2026-11-28 Codex Sol: C13-2 to C13-5 done on `codex/c13-2-weapon-foley`. 304 credited takes, 76 banks, 644.1023 ElevenLabs credits, Partisan turn recordings, and 102/102 sound checks.
- 2026-11-28 Codex Sol: C13-1 done. The foley audit verified 76 action/family pairs, 304 slots, 19 credited reuse candidates and 285 new takes across five batches.
- 2026-11-28 Codex Sol: C16-4 integrated from `ef536b4`. The voice script has 180 takes across 15 cues and three voice groups, plus five sample lines for approval before recording.
- 2026-11-28 Codex Sol: C15-4 done. Both clients see the magazine detach, return and cancel. Documented the raid HUD and captured rifle, pistol and pump shotgun checks. Build, declaration, translation, smoke, local and two-client checks passed.
- 2026-11-27 Codex Sol: C15-3 done. Hold Reload to show and keep the magazine in view and release to put it back. Rough is the owner-selected default, and exact numbers are selectable. Browser pose/readout, insertion check and all base checks passed.
- 2026-11-27 Codex Sol: C15-2 done. Tap Reload to reload, hold for 0.30 s to enter the local check. Focused tests ended with `magazine key tap, hold, cancellation, and rebinding ok` and `inventory keys ok`. Build, declaration, translation and smoke checks passed.
- 2026-11-27 Codex Sol: C15-1 done. The default raid HUD hides ammo and weapon names, with a persisted full-HUD toggle. Browser check ended with `minimal raid HUD default, cues, visibility, toggle and persistence ok`. Build, declaration, translation and smoke checks passed.
- 2026-11-27 Codex Sol: Raid healing follow-up done. Hold H to use a carried medical item with a first-person bandage wrap. Build, declaration and translation checks passed. Browser checks ended with `bandage hold, animation, cancellation, consumption and rebinding ok`, `items ok` and `smoke ok`.
- 2026-11-27 Codex Sol: Alt free-look follow-up done. Firing, reloads and grenade throws work while detached and use weapon aim. Focused and smoke tests passed.
- 2026-11-27 Codex Sol: C16-3 done. Scheduled raid AI cues ahead of actions, including automatic reloads and Scavenger cues. All 15 lead-time scenarios and Warden/Scavenger regressions passed.
- 2026-11-27 Codex Sol: C16-2 done. Added projected bark captions, an off-screen arrow feed, and a settings toggle. Verified ordering, 2.5 s expiry, reduced motion and the reference screenshot.
- 2026-11-27 Codex Sol: C16-1 done. Added the host bark catalogue, hearing range, priorities and cooldowns. Five logic tests and all base checks passed.
- 2026-11-27 Codex Sol: C9-8 done. Hold Alt for free-look. Low weapon holds passed first- and third-person review with AK-47, L96 and Remington 870, and both clients matched the replicated poses.
- 2026-11-27 Codex Sol: C9-7 done. Both clients saw prone, supine, both side rolls and get-up. Body yaw matched in all eight headings. Network protocol 15 and regressions passed.
- 2026-11-27 Codex Sol: C9-6 done. Prone, supine and side hit spheres share body-relative Warden aim points. Fixed rays and Warden aim passed in eight directions, and remote bots kept their legacy volumes.
- 2026-11-27 Codex Sol: C9-5 done. Prone camera yaw stays free, body yaw is bounded, and turning to the rear or holding a Lean key updates roll state. Full Lean, prone and base checks passed.
- 2026-11-27 Codex Sol: C9-4 done. Hold Crouch to go prone and crawl. Jump or tap Crouch to rise with headroom. Dive lands prone. Movement and Warden regressions passed.
- 2026-11-26 Claude: merged the Codex branches k6, k9, c10-3 (with C10-1 and C10-2) and c9-omni (with C1-2) into `beta`.
- 2026-11-26 Codex Sol: C9-3 done. Mantle and vault passed in all eight headings with blocked landing and ordinary jump fallbacks. Dive, movement, and Warden regressions passed.
- 2026-11-26 Codex Sol: C9-2 done. Sprint + Crouch dives in the air and slides on the ground. The eight-direction dive, collision, cooldown and movement/Warden regressions passed.
- 2026-11-26 Codex Sol: C9-1 done. simRun drove all six existing movement states. Sprint and Warden regressions passed. Owner chose grounded Slide and airborne Dive for Sprint + Crouch.
- 2026-11-26 Codex Sol: C10-3 done. Page-wide visible Inter text had no overflow on eight screens at both desktop resolutions. Three reference PNGs and the run-all check are committed.
- 2026-11-26 Codex Sol: C10-2 done. Inter and Barlow Condensed load locally. Vendored PeerJS 1.5.5 with matching SRI and MIT license. Default startup audit: zero off-origin requests; UI, bench and network checks passed.
- 2026-11-26 Codex Sol: C10-1 done. Seven Inter and Barlow Condensed font files and both licenses ship in dist/assets/fonts (321057 bytes).
- 2026-11-26 Codex Sol: C1-2 done. Generated four labelled first- and third-person contact sheets and confirmed the weapon is visible in all 32 tiles. Hand contact quality needs the owner's eye.
- 2026-11-26 Codex Sol: K9 done. Fixed the 25 m lane and standing target pose, and seeded each simulation tick. Full SKS test passed 5/5 (L96 1.267 s, SKS 1.733 s).
- 2026-11-26 Codex Sol: K6 done. Lean check (7) passed twice at 0.27 s and the network suite passed; beta had no reproduced bad endpoint.
- 2026-11-26 Claude: C16-9 to C16-13 (downed state and execution) planned, PR #17 merged into `beta`.
- 2026-11-26 Claude: K1 to K5, K7, K10, C0-1 to C0-4, C1-1 done and merged into `beta` (PR #15, `a9d990f`), live at /beta.
