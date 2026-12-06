# C21-5 batch log: ElevenLabs combat sound takes

Batch for card C21-5 of [the C21 plan](../../plans/2026-12-03-realistic-combat-sound.md), section 4.3 (groups A to D).
Generated on the owner's ElevenLabs account in the flow `https://elevenlabs.io/app/flows/gOgAtO1tgojA3S1eBzX4` (ElevenLabs
Sound Effects v2), recovered from the export after the generating run stopped, then levelled and encoded into two packs.

## What is here

| File | What it holds |
| --- | --- |
| `manifest.json` | 85 takes for 32 cues: cue, generation id, session id and the prompt actually sent |
| `levels.csv` | per take: gain applied, source loudness (LUFS) and source true peak (dBTP) |
| `durations.csv` | per take: pack key and exact length in seconds |
| `verification.json` | the recovery check: 85 of 85 takes decoded, 20 FFSL source files present |

The packs are `assets/sfx/realism_fire` (group A) and `assets/sfx/realism_body` (groups B, C, D), keys `c21_<cue>-<n>`.
Ledger: source `elevenlabs-c21` in `assets/sfx/credits.json`, one entry per take with its generation id and prompt.
No game code plays these yet; C21-7 to C21-10 wire them in.

## How to rebuild

The recovery folder (kept outside the repository, `inbound/c21-recovered-audio/c21-recovered-audio/` in the main clone)
holds the recovered MP3s, the levelled 48 kHz masters (`masters/`) and the FFSL WAVs fetched for C21-1 (`ffsl/`, mirror
revision in `ffsl/source-revision.txt`). From the repository root:

```
python3 tools/sfx/c21_recovery.py <recovery folder>
python3 build.py && python3 tools/dev/check_decl.py && node tools/dev/efc/smoke.mjs
```

The script encodes every master, re-encodes any take whose MP3 true peak goes over -1 dBTP with the gain trimmed, writes
the pack `meta.json` files, refreshes this folder and rewrites the `elevenlabs-c21` ledger entries. `realism_fire` and
`realism_body` are in `COMMITTED_PACKS` of `tools/build_sfx.py`, so a full `build_sfx.py` run keeps their credits.

## Levels

Masters: vocals (group B) at -18 LUFS integrated, everything capped at -1.2 dBTP. After MP3 encoding all 85 takes measure
at or under -1 dBTP (`ffmpeg ebur128=peak=true`, 5 December 2026). Eight takes needed a small trim after encoding:
`c21_c1-1` -0.2 dB, `c21_b4-6` -1.9 dB, `c21_b2-1` -0.3 dB, `c21_b6-1` -0.2 dB, `c21_b7-3` -0.3 dB, `c21_b9-5` -0.2 dB,
`c21_b12-3` -0.2 dB, `c21_b10-2` -1.0 dB. Quiet beds (A2, A3, D1, D2, C5) were raised by 9 to 17 dB to reach the peak
ceiling; listen for hiss.

## Prompt changes against the plan

The prompts were rewritten from the plan's wording, apparently to pass moderation (the plan allows clinical rephrasing):
"adult actor" or "adult performer portraying a wounded character" for the vocals, "fictional game rifle report" for A1,
"celery and soft fruit prop Foley" for C2 and C3, "heavy cloth-covered impact" for C1, and "Original video game sound
effect" on later rows. The exact prompt for each take is in `manifest.json`. A5 asks for a "pass-by snap" rather than the
plan's supersonic crack.

## Take review (requested against delivered)

Durations were not set per row when generating, so many takes ignore the plan's lengths. Status: **ok** usable as is;
**TRIM** usable after an edit; **MORE TAKES** below the plan's 6 to 8 takes; **RETAKE** not usable for its job (mostly loops
that are far too short to loop). The owner approved the pilot on 4 December 2026; the full batch still needs a listening pass.

| Cue | Asked (s) | Takes | Delivered (s) | Status | Note |
| --- | --- | --- | --- | --- | --- |
| A1 | 1.5 | 1 | 1 | ok |  |
| A2 | 1.8 | 1 | 1 | ok |  |
| A3 | 4 | 1 | 1 | RETAKE | shorter than asked |
| A4 | 10 loop | 1 | 1 | RETAKE | loop too short |
| A5 | 0.6 | 1 | 2 | TRIM | much longer than asked, trim |
| A6 | 1.2 | 1 | 1 | ok |  |
| B1 | 1 | 6 | 1, 1, 0.48, 1, 2, 2 | ok |  |
| B2 | 3 | 6 | 2, 2, 4, 1, 2, 1 | ok |  |
| B3 | 4 | 6 | 1, 0.48, 1, 1, 2, 0.48 | ok | short; fine as the bursts of section 5, not as a 4 s bed |
| B4 | 3 | 6 | 1, 1, 2, 2, 3, 6 | ok |  |
| B5 | 8 loop | 6 | 2, 2, 1, 2, 3, 2 | RETAKE | loop too short |
| B6 | 2 | 5 | 8, 1, 2, 3, 2 | MORE TAKES | 5 takes, plan asks 6 to 8 |
| B7 | 1 | 5 | 2, 2, 2, 2, 2 | MORE TAKES | 5 takes, plan asks 6 to 8 |
| B8 | 3 | 5 | 2, 1, 3, 1, 2 | MORE TAKES | 5 takes, plan asks 6 to 8 |
| B9 | 4 | 5 | 1, 3, 2, 2, 1 | MORE TAKES | 5 takes, plan asks 6 to 8 |
| B10 | 3 | 5 | 2, 1, 1, 2, 5 | MORE TAKES | 5 takes, plan asks 6 to 8 |
| B11 | 8 loop | 5 | 0.48, 1, 3, 1, 2 | RETAKE | 5 takes, plan asks 6 to 8; loop too short |
| B12 | 2 | 5 | 1, 1, 2, 2, 2 | MORE TAKES | 5 takes, plan asks 6 to 8 |
| B13 | 6 loop | 1 | 1 | RETAKE | loop too short |
| B14 | 4 | 1 | 1 | RETAKE | shorter than asked |
| C1 | 0.6 | 1 | 0.48 | ok |  |
| C2 | 0.5 | 1 | 6 | TRIM | much longer than asked, trim |
| C3 | 0.6 | 1 | 0.48 | ok |  |
| C4 | 1 | 1 | 1 | ok |  |
| C5 | 4 loop | 1 | 1 | RETAKE | loop too short |
| C6 | 2 | 1 | 1 | ok |  |
| C7 | 2 | 1 | 1 | ok |  |
| C8 | 0.8 | 1 | 2 | ok |  |
| D1 | 6 loop | 1 | 1 | RETAKE | loop too short |
| D2 | 4 loop | 1 | 1 | RETAKE | loop too short |
| D3 | 5 | 1 | 1 | RETAKE | shorter than asked |
| D4 | 4 loop | 1 | 2 | RETAKE | loop too short |

Summary: 11 cues need a retake with the duration set explicitly (A3, A4, B5, B11, B13, B14, C5, D1, D2, D3, D4), 7 vocal
rows need one to three extra takes (B6 to B12), and A5 and C2 need trimming to their asked length. At about 17 credits a
generation (the C19 rate) that is roughly 25 generations, near 400 credits. Do not generate before the owner agrees.

## Retakes, 5 December 2026

The owner approved all C21 audio and any credits on 5 December 2026. 38 takes were generated in the same flow with the
length, loop and prompt influence (0.6) set as model parameters this time, two per cue, about 590 credits:

- **Replaced** (first-batch takes removed): A3, A4, A5, C2, B5, B11, B13, B14, C5, D1, D2, D3, D4. Each now has two takes of
  the asked length (A4 10 s, B5 and B11 8 s, B13 and D1 6 s, C5, D2 and D4 4 s, all generated as seamless loops).
- **Added**: two more takes each for B6, B7, B8, B9, B10 and B12, so every vocal row now has 6 or 7 takes.

Packed by `tools/sfx/c21_retakes.py` (levelled like the first batch: vocals to -18 LUFS, the rest to a -1.2 dBTP peak, every
MP3 at or under -1 dBTP). `manifest.json` marks each row with its batch; `durations.csv` lists the 101 takes now shipped.

## Loudness check, 5 December 2026 (C21-12)

`python3 tools/sfx/loudness_check.py` measures every take with ffmpeg `ebur128` and writes [loudness.csv](loudness.csv). All 107
files pass: no sound take peaks above -1 dBTP, and every vocal sits between -26 and -15 LUFS. Thirteen vocals land 3 to 7 LU
under the -18 LUFS target because the -1.2 dBTP cap holds their peaks (screams are peaky); they are noted in the CSV, and the
listening session decides whether any needs a gain lift in the game instead. The six impulse responses are only measured.

## Real guns by distance and Freesound, 5 December 2026 (C21-1, C21-3)

110 FFSL takes (mid, far and very far for every gun bank, [ffsl-map.md](../ffsl-map.md), [bands.csv](bands.csv)) and 7 Freesound
CC0 takes ([freesound.csv](freesound.csv): `g_vfar_rifle-11`, `g_vfar_sniper-11`, `c21_c1-11` and `-12`, `c21_c3-11` to `-13`).
Freesound runs only inside GitHub Actions (`.github/workflows/freesound-fetch.yml`, secret `FREESOUND_API_KEY`); the search list
is `tools/sfx/freesound-c21.json`. All 224 realism takes pass the loudness check (no peak above -1 dBTP).

## Open for the owner

- Listen to the takes, the Real guns by distance section and the Scenes section (distance, rooms, walls, wounds): the built game with the address ending in `#c21` (beta: https://vincentdn.github.io/escape-from-claudov/beta/#c21).

## Magazine check and reload foley (5 December 2026)

The owner asked for a much slower, more intense hold-R magazine check with loud close-mic ASMR foley, and for every reload to be
closer and louder. 28 takes (cues M1 to M7, four each) were generated with ElevenLabs Sound Effects v3 in the same flow; prompts
and generation ids are in `magcheck.json`, levels in `magcheck-levels.csv`. `tools/sfx/c21_magcheck.py <folder>` cuts each take to
its sound, levels it to -20 LUFS under a -1.2 dBTP ceiling and encodes it into `realism_body` as `c21_m<n>-<take>` (every MP3 at or
under -1 dBTP; loudest -1.5 dBTP). Ledger source `elevenlabs-magcheck`. All takes are on the #c21 page under "Magazine check and
reloads".

| Cue | Sound | Played by |
| --- | --- | --- |
| M1 | magazine release button | slow check at 0.86 s; layered on every reload's magazine-out |
| M2 | magazine dragged out of the well | slow check at 1.0 s |
| M3 | rounds shifting | slow check at 1.75 s, then every 3.4 s while held |
| M4 | thumb on the top round | 0.4 s after the magazine reaches the lens |
| M5 | magazine guided back in, latch | start of the return |
| M6 | palm slap | slow check at 3.03 s; layered on every reload's slap |
| M7 | glove and sling rustle | start of the check |

Code: `src/efc/10-efc-raid-magcheck.js` (cues and timing), `src/efc/10-efc-weapon-check.js` (the `magHeld` pose timeline, the
opening check after 3 s of walking), `src/efc/74-efc-reload-close.js` (reload close-up pose and gain).

## Hit marker and kill confirm (5 December 2026)

The owner asked for a hit marker with a hit sound and a distinct kill sound. The sounds are our own synthesis, no recordings:
`python3 tools/sfx/c21_hitmarker.py` builds three takes each of H1 hit tick (bright click, short metal ping), H2 headshot tick
(the click with a higher ringing ping) and H3 kill confirm (low thock with a falling sub punch under the click), peak-levelled to
-3 dBFS and encoded into `realism_body` as `c21_h<n>-<take>` (every MP3 under -1 dBTP; loudest -2.5 dBTP). Ledger source
`efc-synth-hitmarker`. Played with the raid X marker by `src/efc/75-efc-hitmarker.js` (setting "Hit marker and kill confirm in
raids"); this replaces the C21-10 rule of no hit-marker sound in raids. On the #c21 page under "Hit marker and kill confirm".

## Own gunshots, M4, AK and MP5 (5 December 2026)

Owner, 5 Dec: "A2 and A3 are better than most firing sounds in the game right now, these two are much more intense. Can we refactor
the main M4, AK and MP5 sounds to use something like this, louder and with more reverb". 24 ElevenLabs SFX v3 takes in flow
gOgAtO1tgojA3S1eBzX4, cues G1 to G6 (per gun an open-air take with a long rolling echo and a narrow-street take with slapback and
flutter); prompts and generation ids in `gunshots.json`, levels in `gunshots-levels.csv`. `tools/sfx/c21_gunshots.py <folder>`
keeps each tail (3.2 s open, 2.2 to 2.6 s street), levels to -22 LUFS with a 0.5 ms limiter under -1.5 dBFS (all MP3s at or under
-1 dBTP) and encodes into realism_fire as `c21_g<n>-<take>`. Four thin, distant-sounding takes (over 14 dB of make-up gain) are
skipped, so 20 ship. Ledger source `elevenlabs-gunshots`.

Code: `src/efc/77-efc-own-shot.js` (bank by gun and by listener space: open take under the sky, street take in streets and
indoors; reverb send 1.08x, echo 0.9x, gain 0.6 (owner: 40 % down from the first pass 1.8x, 1.5x, 1.0), indoor tail held 0.9 s instead of 0.16 s), hook in `sfxGun` (src/05-audio.js). Setting
"Intense own gunshots". Other guns and suppressed shots are unchanged. Test: `tools/dev/efc/test-own-shot.mjs`.

6 Dec 2026, owner: "the intense gun sounds on the AK47 are a great basis; tune that down by another 35 % and make sure every gun uses
heavy massive sounds like the AK, adapted to their calibre". Every unsuppressed gun the player fires now plays G3 (open) or G4
(street), with a pitch, level and reverb per calibre (`EFC_OWN_SHOT.calibre` in `77-efc-own-shot.js`; levels are matched to the AK
whatever the engine's per-gun gain). Reference: gain 0.39, reverb 0.70, echo 0.27 (35 % under the 5 Dec 23:50 values). G1, G2,
G5 and G6 are no longer played in game and stay on the #c21 page.
