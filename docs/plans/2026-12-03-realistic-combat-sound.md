# Plan: C21 realistic, terrifying combat sound

Written 3 December 2026 (Claude) at the owner's request: "Start with sound design: real gun sounds for everything, sound
reverb, terrifying gun sounds, gurgles and cries when hit, blood, gore", executed with **ElevenLabs and CC0 sounds**.
**Plan only.** Cards are written for Sol or Astra, one card per branch, working rules of `docs/CODEX-SOL-TASKS.md`. Runs
alongside [C20, the realism pivot](2026-12-03-realism-pivot.md).

## 0. Rules for this track

- **Genre feel, our own assets.** The target is the feel of realistic body-camera shooters: real recorded guns, harsh
  close-range dynamics, rooms that ring, wounded people who sound like people. We copy no sound, voice, mix or UI from any
  game or its footage. Every file is either CC0 (with proof), MIT where already credited (Conner IR library), generated on
  the owner's ElevenLabs account, or synthesised by our own code.
- **Credits ledger.** Every new source gets an entry in `assets/sfx/credits.json` in the existing shape (`nom`, `auteur`,
  `licence`, `url`, `preuve`) before its takes are committed. Keep the file intact (AGENTS.md). For Freesound, the `preuve`
  is the API licence field (`apiv2/sounds/<id>`), as in `fs-165526`. Anything without clear proof goes to `outbound/` for the
  owner, not into a pack.
- **No new runtime dependency.** Web Audio only, as now (`src/05-audio.js`, `src/05a-sfx.js`). Packs are built offline by
  `tools/sfx/*.py` into the existing encoder (`tools/build_sfx.py`).
- **The engine stays French, new code English**, in new `src/efc/5x-efc-*.js` modules hooking the engine at the smallest
  points; check `docs/contracts/CONTRACT.md` before touching `05-audio.js` or `05a-sfx.js` and list each hook in the commit.
- **Accessibility setting.** Gore vocals, tinnitus and the body-mic filter each have an off switch in Audio settings
  (`Wounded cries`, `Ear ringing`, `Body-mic colour`). Defaults: on, on, on.

## 1. What already exists (build on it, do not rebuild)

| Piece | Where |
| --- | --- |
| Per-profile firing synthesis and recorded banks: `rifle, ak, battle, smg45, dmr, sniper50, shotgunauto, pistol45, pistol50, smg, pistol, sniper` with `fp`, `world`, `maxD`, `echo`, `duck` and a DSP layer recipe (crack, body, knock, thump, tail, echoes) | `src/05-audio.js` lines 145 to 180 |
| Recorded shots: `g_<profile>_pov`, `g_<profile>_near`, `g_far_<family>`, suppressed `g_sup_*` (Free Firearm Sound Library, CC0) | `assets/sfx/armes` (108 files), source `ffsl_tirs` |
| C19 first-person attacks: ElevenLabs Sound Effects v2 attack blended into FFSL bodies, 17 profiles | `assets/sfx/platform_fire`, `tools/sfx/platform_fire.py` |
| Reverb: synthetic IR, replaced by real outdoor `ir_out` and indoor `ir_in` (Conner IR library, MIT); indoor share `AU.inside` from sky visibility, crossfaded 10 times a second | `05-audio.js` 57 to 66, `05a-sfx.js` 158 to 182 |
| Street echoes: two filtered delays (0.19 s, 0.43 s) on gunfire | `05-audio.js` 50 to 56 |
| Distance: air absorption low-pass (18 kHz to 1.4 kHz over 90 m), inverse panner | `05-audio.js` 104 to 125 |
| Impacts by surface, flesh, head, kill confirm, body fall, ricochets, fly-bys | `assets/sfx/impacts`, `ballistics`; sources `filmmakersmanual`, `magnuswaker`, `survive_head`, `mlsulli` (all CC0) |
| Player hurt: `p_hurt` and a 15 ms duck of the world to 1.4 kHz | `sfxHurt`, `05-audio.js` 763 |
| Handling and reload Foley (C13), workbench Foley, bark captions and radio voice (C16) | `weapon_foley`, `handling`, `45b-efc-barks.js` |

The raid weapon set: SKS (free kit), AK-47, StG 44 (A9 workbench weapons) plus the engine loot categories (`ar`, `smg`,
`pistol`, `shotgun`, `sniper` in `24-efc-loot-tables.js`).

## 2. The sound we are after (design targets)

1. **Gunfire is the loudest thing in the world, by far.** A close rifle shot is a physical event: a hard transient, a chest
   thump, then the space answering. Nothing is pleasant about it. Target: first-person shot peak at -1 dBFS before the master
   limiter, a 12 dB gap to every other in-game sound.
2. **Distance is told by time, not only volume.** Speed of sound (343 m/s) delays a distant report; a supersonic round aimed
   near you arrives as a crack **before** the report ("crack-thump"); far shots lose highs and gain the landscape's echo.
3. **The space is half the shot.** Indoors the room rings short and dense and the shot hurts; in a corridor it flutters;
   outdoors the report slaps back off buildings or rolls through trees. The source's space and the listener's space both count.
4. **The body camera hears.** A small body-worn microphone clips on shots, pumps its gain back up after them, hears cloth
   and gear rustle and wind buffeting. That colouring on the player's mix is the "bodycam" signature, done in our own DSP.
5. **Being hit is terrifying, killing is not glamorous.** No hit-marker ping in realism mode; a hit sounds like meat. The
   wounded cry, choke and gurgle; the dying go quiet slowly. Your own wound muffles the world and puts your breathing in front.
6. **Ears get damaged.** Close shots, worst indoors, dull the highs and leave a ringing that fades over seconds.

## 3. Signal chain (target)

```
shot event (pos, profile, shooter, indoor share at source)
 ├─ mech      close mechanics (bolt, carrier, brass)      only < 15 m
 ├─ attack    POV attack (C19 bank) or near report         by distance band
 ├─ body      low thump, sub < 120 Hz                      < 40 m
 ├─ crack     supersonic crack if the round passes < 8 m   at bullet time, before the report
 ├─ report    near / mid / far / very-far bank             crossfaded by distance, delayed d / 343 s
 └─ space     send to room IR (source space) + slapback (outdoor geometry)
      │
listener: occlusion low-pass ─ distance air absorption ─ panner ─ HDR mix ─ ear damage ─ body-mic bus ─ master limiter
```

### 3.1 Distance bands

| Band | Range | Layers | Notes |
| --- | --- | --- | --- |
| Point blank | 0 to 15 m | mech + attack + body + report near + space | the only band with mechanics |
| Near | 15 to 60 m | report near, body faded out by 40 m, space | delay starts to be audible (44 ms at 15 m) |
| Mid | 60 to 200 m | report mid (new bank), strong slapback | crack-thump obvious for shots toward the listener |
| Far | 200 to 600 m | `g_far_<family>`, landscape echo | highs gone above 3 kHz |
| Very far | 600 m + | very-far rumble bank (new), long echo | used for ambient battle beyond the map |

Crossfades are equal power over the last 20 % of each band. Report delay: `d / 343` s, capped at 1.8 s (2.7 s since C21-1 added the very-far band). The crack layer
plays when the bullet's closest approach to the listener is under 8 m and its speed is supersonic (rifles, DMRs, snipers,
not most pistols or SMGs, nor subsonic suppressed rounds), timed at that closest approach.

### 3.2 Spaces and reverb

Six spaces, each a pair (IR, early-reflection preset). The space at the source and at the listener are taken from a new
probe (`efcSpaceAt(pos)`): ceiling ray (exists: `ceilingAbove`), four horizontal rays (wall distances), and a map tag where
the map author marks a room. The probe runs at most 4 times a second per source cluster.

| Space | Detected by | IR | Decay | Character |
| --- | --- | --- | --- | --- |
| Small room | roof, walls < 4 m | synthetic `ir_room_s` (ours) | 0.4 s | boxy, painful, strong early reflections |
| Corridor | roof, two walls < 2 m and two > 8 m | synthetic `ir_corridor` | 0.7 s | flutter echo (25 to 40 ms repeats) |
| Hall or warehouse | roof, walls > 12 m | Conner IR (MIT) hall or synthetic | 1.6 s | long tail |
| Basement or bunker | roof and below ground level tag | synthetic `ir_concrete` | 1.1 s | dense, dark, boomy below 200 Hz |
| Outdoor urban | no roof, walls 5 to 60 m | `ir_out` + slapback delays from measured wall distances | 1.2 s | sharp slaps off facades |
| Outdoor open or forest | no roof, no walls | short diffuse IR, long low-passed rolling tail | 2.5 s | rolling thunder, trees soften highs |

**Synthetic IRs are built offline by our own script** (`tools/sfx/ir_synth.py`): exponentially decaying filtered noise with
per-band decay times, plus early reflections from a simple image-source box model. They are wholly ours, so no licence
question. Real IR libraries are allowed only where each file is CC0 or MIT with proof (OpenAIR files carry their own
licences, often CC BY: do not use those without the owner's say).

Slapback outdoors: up to three single reflections from the four horizontal rays (delay = 2 x wall distance / 343, gain by
distance, low-passed at 2.5 kHz). Replaces the fixed 0.19 s and 0.43 s street echoes in raid; other modes keep the old echo.

Source indoors, listener outdoors (and the reverse): the report is low-passed at 800 Hz, -9 dB, and leaks through the
nearest opening (a door or window position from the map tags, else the source position). Indoors-to-indoors through a wall:
occlusion below.

### 3.3 Occlusion

One ray from listener to source each time a shot plays (not per frame): 0 hits clear, 1 wall -8 dB and low-pass 1.2 kHz,
2 or more -14 dB and low-pass 500 Hz. Reuse the bullet ray code; cache per source for 250 ms.

### 3.4 HDR mix and the body-mic bus

- **HDR window**: the loudest event in the last 300 ms sets a 30 dB window; quieter sounds below it are culled or ducked
  (footsteps vanish under a firefight, come back in the silence after). Release 1.5 s. Replaces the fixed `duck` values.
- **Body-mic bus** (player's own mix only, switchable): band-pass 90 Hz to 9 kHz, soft clipper (drive 2.5) that the player's
  own shots and near explosions hit, then an auto-gain that ducks 6 dB on a shot and recovers over 0.8 s (audible pumping),
  plus a quiet rustle layer driven by player speed and a wind-buffet layer outdoors when moving fast. Gentle, not lo-fi.
- **Master**: brick-wall limiter at -1 dBFS (a `DynamicsCompressor` with fast attack as the last node).

### 3.5 Ear damage

An exposure meter adds each shot's level at the ear (indoor shots x2, point-blank x3). Above a threshold: high-shelf cut
(-12 dB at 4 kHz) on the world bus and a ringing tone (sine 3.5 to 6 kHz, random per event, -24 dB) that fades over 3 to 8 s.
Stacking extends it, never stacks louder. Off switch: `Ear ringing`.

## 4. Sourcing

### 4.1 Guns: real recordings (CC0)

Primary source: **The Free Firearm Sound Library** (Still North Media, CC0 1.0, already credited as `ffsl` and `ffsl_tirs`;
mirror `github.com/buddingmonkey/FreeFirearmsSFXLibrary` with the full CC0 text). It has multi-microphone takes (close,
mid, far, inside and outside) of real firearms, which is what the distance bands need.

Card C21-1 builds the table below from the library's own track list (do not guess: open the archive and list the folders).
Where the exact weapon is missing, take the nearest calibre and action, and make the difference in the mechanics layer:

| Raid weapon | Profile | Target recording (best match by calibre and action) | Bands needed |
| --- | --- | --- | --- |
| SKS | `ak` family, semi | 7.62x39 rifle takes (AK-family if no SKS) | POV, near, mid, far; SKS bolt and stripper-clip Foley from C13 |
| AK-47 | `ak` | 7.62x39 rifle, full auto | all |
| StG 44 | `battle` or new `stg` | nearest intermediate-calibre rifle, full auto; slower cyclic rhythm set by the weapon's own fire rate | all |
| Loot `ar` (M4, FAMAS) | `rifle` | 5.56 rifle | all |
| Loot `smg` | `smg`, `smg45` | 9 mm and .45 SMG | POV, near, far |
| Loot `pistol` | `pistol`, `pistol45`, `pistol50` | 9 mm, .45, large-calibre handgun | POV, near, far |
| Loot `shotgun` | `shotgun`, `shotgunauto` | 12-gauge pump and semi | POV, near, far |
| Loot `sniper` | `sniper`, `sniper50`, `dmr` | bolt rifle .308 class; .50 BMG class | all, very far |

Second source: Freesound with the API filter `license:"Creative Commons 0"`, searches `gunshot distant`, `gunfire
far`, `rifle shot field recording`, `gunshot reverb indoor`, `artillery distant`. Needs the owner's Freesound API token
(an environment secret); the container may block the host, in which case Vincent's computer runs the fetch script.
Do not use Sonniss GDC bundles or ZapSplat here: their licences are not CC0.

### 4.2 Bodies, blood, gore (CC0)

Already credited and on hand: `filmmakersmanual` (bullet into body, concrete, metal), `magnuswaker` "Flesh & Blood" pack,
`survive_head` (headshot, gore impact), `mlsulli` (body hits concrete), `rubberduck_casse`. C21-3 audits these banks for
quality (no cartoon splats) and adds Freesound CC0 searches: `meat impact`, `bone break celery` (Foley practice: celery,
cabbage, wet chamois), `blood drip`, `liquid splatter`, `body fall gear`. Where CC0 takes are thin, ElevenLabs fills them (4.3).

### 4.3 ElevenLabs generations

Tool: **Sound Effects v2** (as C13 and C19), on the owner's account, generations recorded in `credits.json` like
`elevenlabs-c19` (flow URL in `url`). One take per prompt (`generations_count` 1), duration set per row, prompt influence
0.6 unless noted. Every prompt ends with "no music, no voice-over" where speech is not wanted. Pilot first (C21-4): one row
from each group, owner listens, then the batch. If a prompt is refused by ElevenLabs moderation, rephrase clinically (for
example "wounded man, pained moan" instead of graphic wording) and note it in the batch log.

**Group A: gunfire sweeteners** (blended under real recordings, never used alone)

| Id | Prompt | s |
| --- | --- | --- |
| A1 | Close rifle gunshot inside a small concrete room, harsh pressure slap, short dense ringing reflections, recorded on a small body-worn microphone that clips | 1.5 |
| A2 | Rifle gunshot in a narrow concrete corridor, hard transient followed by fast flutter echo | 1.8 |
| A3 | Single rifle shot heard from 400 metres across open farmland, dull thud then long rolling echo off a treeline | 4 |
| A4 | Distant sustained firefight beyond a village, muffled automatic bursts and single shots overlapping, no music | 10 (loop) |
| A5 | Supersonic bullet cracking past one metre from the ear, sharp snap with no gunshot | 0.6 |
| A6 | Bullet striking a brick wall right beside the listener, stone chips spraying, dust falling | 1.2 |

**Group B: wounded and dying vocals** (non-verbal, so no language; male and female adult voices, 6 to 8 takes per row for variety)

| Id | Prompt | s |
| --- | --- | --- |
| B1 | Adult man hit by a bullet, sharp involuntary grunt and gasp of pain, close | 1 |
| B2 | Adult man badly wounded, raw scream of pain that breaks into ragged breathing | 3 |
| B3 | Wounded man choking and gurgling, wet laboured breathing, struggling for air | 4 |
| B4 | Dying man's last weak exhale and faint rattle, very quiet | 3 |
| B5 | Wounded soldier on the ground moaning in pain, breathing hard, calling out without words | 8 (loop) |
| B6 | Man hit in the stomach, winded cough and groan, doubled over | 2 |
| B7 to B12 | Same as B1 to B6 for an adult woman's voice | same |
| B13 | Player's own breathing after being shot: fast, shaky, pained breaths through clenched teeth, close microphone | 6 (loop) |
| B14 | Muffled panicked shouting heard through a wall, indistinct words | 4 |

Barks stay in the C16 invented language; these cries carry no words, so they suit every faction and both languages.

**Group C: gore and body** (layered with the CC0 impacts)

| Id | Prompt | s |
| --- | --- | --- |
| C1 | Bullet hitting a human body at close range, wet heavy meat impact, cloth tearing | 0.6 |
| C2 | Bullet hitting a skull, sharp wet crack | 0.5 |
| C3 | Bone snapping under impact, dry crack with wet edge | 0.6 |
| C4 | Blood spattering on a concrete floor | 1 |
| C5 | Blood dripping steadily onto wooden floorboards, quiet | 4 (loop) |
| C6 | Body in tactical gear collapsing onto concrete, rifle clattering, buckles and pouches rattling | 2 |
| C7 | Same collapse onto mud and leaves | 2 |
| C8 | Shotgun blast hitting a body at close range, heavy wet thump | 0.8 |

**Group D: body-mic and player** (D1 to D4: wind buffet on a small microphone (loop 6 s), clothing and gear rustle while
running (loop 4 s), ear ringing high tone after a gunshot (5 s), heartbeat heard from inside the body under stress (loop 4 s).)

Budget: C19 spent 233 credits for 14 generations; this list is about 90 generations (with variants), so plan roughly
1,500 credits including pilots and retakes. The owner confirms the plan has the credits before C21-5.

## 5. Hit reactions: event to sound

| Event (who, what) | Sound | Rule |
| --- | --- | --- |
| Enemy hit, limb or torso, survives | C1 or CC0 flesh + B1/B6 vocal 70 % of the time | vocal 120 to 250 ms after the impact; one vocal per 1.2 s per body |
| Enemy hit hard (> 50 % health) | C1 + C3 + B2 | scream interrupted if hit again |
| Enemy headshot | C2 + `survive_head`, **no vocal** | silence after is the point |
| Enemy downed (C16 downed state) | B5 loop, B3 bursts every 4 to 9 s | stops on execution, revive or bleed-out |
| Enemy dies (not headshot) | B4 (50 %) or B3 cut short, then C6/C7 fall by surface, C4 if close | world goes quiet for the HDR release |
| Player hit | C1 through the body-mic bus (bass-heavy, felt), existing world duck to 1.4 kHz, B13 breathing until health > 60 % | no hit marker sound in raid realism mode |
| Player heavily wounded (< 30 %) | world low-pass 2.5 kHz, D4 heartbeat, B13 louder | ends on heal (hold-H bandage) |
| Shots through a wall | B14 when the target is occluded | |
| Bullet passes close | A5 crack, existing fly-by | |

Hit confirms are audible only through the target's own sound, which reaches the shooter through distance and occlusion like
any other: at 150 m you may not hear that you hit someone.

## 6. Cards

| Card | Work | Size | Depends on |
| --- | --- | --- | --- |
| C21-1 | FFSL inventory: list every track, map each to profile and band, write `docs/audio/ffsl-map.md`. **Done 5 Dec 2026:** [map](../audio/ffsl-map.md); mid, far and very-far takes for all 17 banks in `realism_fire` (`tools/sfx/c21_bands.py`) | S | none |
| C21-2 | Sourcing tools: `tools/sfx/freesound_cc0.py` (search, licence check from the API, download, ledger stub), `tools/sfx/ir_synth.py` (six IRs). **Done 5 Dec 2026:** both tools written, six IRs in `realism_space`; Freesound runs wait for the token | M | owner's Freesound token |
| C21-3 | Audit existing gore and impact banks; Freesound CC0 additions; reject list. **Freesound part done 5 Dec 2026:** searches run by `.github/workflows/freesound-fetch.yml` (key in the Actions secret `FREESOUND_API_KEY`); 2 distant shots, 2 wet impacts and 3 bone breaks packed (`tools/sfx/c21_freesound.py`, [list](../audio/c21/freesound.csv)); synthetic or effected shots, firework, burst and clap takes rejected; `blood drip` and `body fall gear` found no CC0 match. **Bank audit done 5 Dec 2026:** [gore-audit.md](../audio/c21/gore-audit.md); p_hurt, p_down and f_knife_hit (Kenney punch and RPG slice layers) swapped for C21 takes in raids (`56b-efc-gore-swap.js`) | S | C21-2 |
| C21-4 | ElevenLabs pilot: A1, A5, B1, B3, C1, C6, D1; owner listens and signs off (owner approved 4 Dec 2026) | S | none |
| C21-5 | ElevenLabs batch (sections 4.3 A to D), edit, level (-1 dBTP peaks, vocals -18 LUFS short-term), credit. **Done 5 Dec 2026:** 101 takes after the approved retakes, see [batch log](../audio/c21/README.md) | M | C21-4 sign-off, credits |
| C21-6 | Packs: `realism_fire` (bands, cracks), `realism_body` (vocals, gore), `realism_space` (IRs) via `tools/build_sfx.py` | M | C21-1, 3, 5 |
| C21-7 | `src/efc/52-efc-gunfire-bands.js`: distance bands, speed-of-sound delay, crack-thump; one hook in the engine shot function. **Partly done 5 Dec 2026** as `58-efc-gunfire-bands.js` (52 was taken): delay (now to 2.7 s) and the crack; recorded mid, far and very-far bands added with C21-1 (`efcGunBank`), rifles carry to 700 m, sniper rifles 900 m, shotguns 450 m | M | C21-6, C20 |
| C21-8 | `src/efc/53-efc-spaces.js`: space probe, IR per space, slapback, indoor/outdoor leak, occlusion. **Partly done 5 Dec 2026** as `57-efc-spaces.js`: listener space and IR per space, occlusion through walls (section 3.3); measured slapback done 5 Dec as `66-efc-slapback.js`; source space open | L | C21-6 |
| C21-9 | `src/efc/54-efc-mix.js`: HDR window, body-mic bus, master limiter, ear damage, Audio settings toggles. **Partly done 5 Dec 2026** as `59-efc-mix.js`: body-mic band-pass, exposure meter with muffling and ringing, four Audio settings (Wounded cries, Room acoustics, Body-mic colour, Ear ringing); the engine's master limiter kept; HDR window done 5 Dec as `65-efc-hdr.js` (setting Loud shots mask quiet sounds); rustle and wind layers open | M | C21-7 |
| C21-10 | `src/efc/55-efc-wounds.js`: section 5 table; raid realism removes the hit-marker ping; host replicates hit severity (existing hit events). **Done 5 Dec 2026** as `56-efc-wounds.js` (55 was taken); downed rows wait | M | C21-6; downed rows after C16-9 |
| C21-11 | Audition page: extend `45-efc-sounds-audition.js` with bands, spaces and wounds; a test map corridor (shooter at 5, 50, 150, 400 m, inside and outside). **Done 5 Dec 2026** as a Scenes section on the `#c21` page (`63-efc-c21-scenes.js`): 5 to 230 m (rifles stop at 240 m), six spaces, walls, wounds | S | C21-7 to 10 |
| C21-12 | Verify: harness routing tests (event to bank, band selection, delay values), loudness check (`ffmpeg ebur128` on renders), owner listening session, `CHANGELOG` | S | all |

Order: C21-1, C21-4 and C21-2 now (no movement code touched); C21-5 after the owner's pilot sign-off; C21-7 onward after
C20 lands. About five to six Sol sessions.

## 7. Done means

- Every raid weapon has POV, near, mid and far recordings from real guns, routed by distance with the delay and the crack.
- Shooting in a small room, a corridor, a hall, a basement, a street and a field each sounds clearly different, and a shot
  heard from outside a building sounds muffled and leaks.
- Wounded enemies cry, choke and go quiet; headshots are silent; the player's own wound changes the whole mix.
- All new files are in `credits.json` with proof; the three accessibility toggles work; base checks pass.
