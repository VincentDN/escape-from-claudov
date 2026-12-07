# Raid combat bark voice script

The captions carry the English meaning. Perform the radio lines in the invented syllables below.
Read the cue first, then the short group marker. Stress the first syllable of the cue and leave a small gap before the marker.
Keep each line short enough for the warning word to be recognizable before the announced action.

## Sound rules

- Use open vowels `a`, `e`, `i`, `o`, and `u`. The syllable starts are short consonants or clusters such as `v`, `sh`, `zh`,
  `kr`, `d`, `r`, `t`, `m`, and `n`. Use `sh` as in “ship” and `zh` as in “measure”. Most cue words have two
  syllables and end in a short consonant.
- `vekar` and `vekri` announce a contact. `tavor` and `tavri` announce a flank, followed by `sen` for left or `dor` for right.
- `zhevik` always announces a grenade. `karo/kari` means frag, `shen/shek` means flash, and `moru/mora` means smoke.
  Put these words first so all three grenade types are easy to recognize.
- The last syllable identifies the speaker's style. Wardens use `ta/ren`, Scavengers use `ka/lek`, and specials use `tho/vek`.
  These markers carry no gameplay meaning.

## Recording plan

There are 15 cues, three voice groups, and four distinct lines per cue and group, for **180 planned generations** at one generation per take.
Use the filenames below with the recording extension. The five sample entries are included in the 180. Approve the sample style
before recording the batch.

| Sample file stem | Line | Cue |
| --- | --- | --- |
| `bark_w_spot_1` | vekar ta | Contact |
| `bark_w_frag_1` | zhevik karo ta | Frag |
| `bark_s_flank_left_2` | tavri sen lek | Left flank |
| `bark_s_lost_1` | neshu ka | Lost sight |
| `bark_x_help_1` | rakum tho | Help |

## Wardens

Crisp and even, like a short radio report.

| Cue | Meaning | Take 1 | Take 2 | Take 3 | Take 4 |
| --- | --- | --- | --- | --- | --- |
| `spot` | Saw a target | `bark_w_spot_1` vekar ta | `bark_w_spot_2` vekri ren | `bark_w_spot_3` vekar ren | `bark_w_spot_4` vekri ta |
| `lost` | Lost sight | `bark_w_lost_1` neshu ta | `bark_w_lost_2` nelak ren | `bark_w_lost_3` neshu ren | `bark_w_lost_4` nelak ta |
| `flank_left` | Moving around the left | `bark_w_flank_left_1` tavor sen ta | `bark_w_flank_left_2` tavri sen ren | `bark_w_flank_left_3` tavor sen ren | `bark_w_flank_left_4` tavri sen ta |
| `flank_right` | Moving around the right | `bark_w_flank_right_1` tavor dor ta | `bark_w_flank_right_2` tavri dor ren | `bark_w_flank_right_3` tavor dor ren | `bark_w_flank_right_4` tavri dor ta |
| `frag` | Throwing a frag | `bark_w_frag_1` zhevik karo ta | `bark_w_frag_2` zhevik kari ren | `bark_w_frag_3` zhevik karo ren | `bark_w_frag_4` zhevik kari ta |
| `flash` | Throwing a flash | `bark_w_flash_1` zhevik shen ta | `bark_w_flash_2` zhevik shek ren | `bark_w_flash_3` zhevik shen ren | `bark_w_flash_4` zhevik shek ta |
| `smoke` | Throwing smoke | `bark_w_smoke_1` zhevik moru ta | `bark_w_smoke_2` zhevik mora ren | `bark_w_smoke_3` zhevik moru ren | `bark_w_smoke_4` zhevik mora ta |
| `suppress` | Giving covering fire | `bark_w_suppress_1` kravel ta | `bark_w_suppress_2` kravri ren | `bark_w_suppress_3` kravel ren | `bark_w_suppress_4` kravri ta |
| `reload` | Reloading | `bark_w_reload_1` neraku ta | `bark_w_reload_2` neraki ren | `bark_w_reload_3` neraku ren | `bark_w_reload_4` neraki ta |
| `move_up` | Advancing | `bark_w_move_up_1` sovek ta | `bark_w_move_up_2` sovri ren | `bark_w_move_up_3` sovek ren | `bark_w_move_up_4` sovri ta |
| `fall_back` | Withdrawing | `bark_w_fall_back_1` darosh ta | `bark_w_fall_back_2` darok ren | `bark_w_fall_back_3` darosh ren | `bark_w_fall_back_4` darok ta |
| `help` | Calling for help | `bark_w_help_1` rakum ta | `bark_w_help_2` rakri ren | `bark_w_help_3` rakum ren | `bark_w_help_4` rakri ta |
| `man_down` | Teammate down | `bark_w_man_down_1` mavren ta | `bark_w_man_down_2` mavrek ren | `bark_w_man_down_3` mavren ren | `bark_w_man_down_4` mavrek ta |
| `search` | Searching the area | `bark_w_search_1` shavor ta | `bark_w_search_2` shavri ren | `bark_w_search_3` shavor ren | `bark_w_search_4` shavri ta |
| `all_clear` | Area clear | `bark_w_all_clear_1` loren ta | `bark_w_all_clear_2` lorek ren | `bark_w_all_clear_3` loren ren | `bark_w_all_clear_4` lorek ta |

## Scavengers

Clipped and hurried, with a short tail.

| Cue | Meaning | Take 1 | Take 2 | Take 3 | Take 4 |
| --- | --- | --- | --- | --- | --- |
| `spot` | Saw a target | `bark_s_spot_1` vekar ka | `bark_s_spot_2` vekri lek | `bark_s_spot_3` vekar lek | `bark_s_spot_4` vekri ka |
| `lost` | Lost sight | `bark_s_lost_1` neshu ka | `bark_s_lost_2` nelak lek | `bark_s_lost_3` neshu lek | `bark_s_lost_4` nelak ka |
| `flank_left` | Moving around the left | `bark_s_flank_left_1` tavor sen ka | `bark_s_flank_left_2` tavri sen lek | `bark_s_flank_left_3` tavor sen lek | `bark_s_flank_left_4` tavri sen ka |
| `flank_right` | Moving around the right | `bark_s_flank_right_1` tavor dor ka | `bark_s_flank_right_2` tavri dor lek | `bark_s_flank_right_3` tavor dor lek | `bark_s_flank_right_4` tavri dor ka |
| `frag` | Throwing a frag | `bark_s_frag_1` zhevik karo ka | `bark_s_frag_2` zhevik kari lek | `bark_s_frag_3` zhevik karo lek | `bark_s_frag_4` zhevik kari ka |
| `flash` | Throwing a flash | `bark_s_flash_1` zhevik shen ka | `bark_s_flash_2` zhevik shek lek | `bark_s_flash_3` zhevik shen lek | `bark_s_flash_4` zhevik shek ka |
| `smoke` | Throwing smoke | `bark_s_smoke_1` zhevik moru ka | `bark_s_smoke_2` zhevik mora lek | `bark_s_smoke_3` zhevik moru lek | `bark_s_smoke_4` zhevik mora ka |
| `suppress` | Giving covering fire | `bark_s_suppress_1` kravel ka | `bark_s_suppress_2` kravri lek | `bark_s_suppress_3` kravel lek | `bark_s_suppress_4` kravri ka |
| `reload` | Reloading | `bark_s_reload_1` neraku ka | `bark_s_reload_2` neraki lek | `bark_s_reload_3` neraku lek | `bark_s_reload_4` neraki ka |
| `move_up` | Advancing | `bark_s_move_up_1` sovek ka | `bark_s_move_up_2` sovri lek | `bark_s_move_up_3` sovek lek | `bark_s_move_up_4` sovri ka |
| `fall_back` | Withdrawing | `bark_s_fall_back_1` darosh ka | `bark_s_fall_back_2` darok lek | `bark_s_fall_back_3` darosh lek | `bark_s_fall_back_4` darok ka |
| `help` | Calling for help | `bark_s_help_1` rakum ka | `bark_s_help_2` rakri lek | `bark_s_help_3` rakum lek | `bark_s_help_4` rakri ka |
| `man_down` | Teammate down | `bark_s_man_down_1` mavren ka | `bark_s_man_down_2` mavrek lek | `bark_s_man_down_3` mavren lek | `bark_s_man_down_4` mavrek ka |
| `search` | Searching the area | `bark_s_search_1` shavor ka | `bark_s_search_2` shavri lek | `bark_s_search_3` shavor lek | `bark_s_search_4` shavri ka |
| `all_clear` | Area clear | `bark_s_all_clear_1` loren ka | `bark_s_all_clear_2` lorek lek | `bark_s_all_clear_3` loren lek | `bark_s_all_clear_4` lorek ka |

## Specials

Low and measured, with a clear first word.

| Cue | Meaning | Take 1 | Take 2 | Take 3 | Take 4 |
| --- | --- | --- | --- | --- | --- |
| `spot` | Saw a target | `bark_x_spot_1` vekar tho | `bark_x_spot_2` vekri vek | `bark_x_spot_3` vekar vek | `bark_x_spot_4` vekri tho |
| `lost` | Lost sight | `bark_x_lost_1` neshu tho | `bark_x_lost_2` nelak vek | `bark_x_lost_3` neshu vek | `bark_x_lost_4` nelak tho |
| `flank_left` | Moving around the left | `bark_x_flank_left_1` tavor sen tho | `bark_x_flank_left_2` tavri sen vek | `bark_x_flank_left_3` tavor sen vek | `bark_x_flank_left_4` tavri sen tho |
| `flank_right` | Moving around the right | `bark_x_flank_right_1` tavor dor tho | `bark_x_flank_right_2` tavri dor vek | `bark_x_flank_right_3` tavor dor vek | `bark_x_flank_right_4` tavri dor tho |
| `frag` | Throwing a frag | `bark_x_frag_1` zhevik karo tho | `bark_x_frag_2` zhevik kari vek | `bark_x_frag_3` zhevik karo vek | `bark_x_frag_4` zhevik kari tho |
| `flash` | Throwing a flash | `bark_x_flash_1` zhevik shen tho | `bark_x_flash_2` zhevik shek vek | `bark_x_flash_3` zhevik shen vek | `bark_x_flash_4` zhevik shek tho |
| `smoke` | Throwing smoke | `bark_x_smoke_1` zhevik moru tho | `bark_x_smoke_2` zhevik mora vek | `bark_x_smoke_3` zhevik moru vek | `bark_x_smoke_4` zhevik mora tho |
| `suppress` | Giving covering fire | `bark_x_suppress_1` kravel tho | `bark_x_suppress_2` kravri vek | `bark_x_suppress_3` kravel vek | `bark_x_suppress_4` kravri tho |
| `reload` | Reloading | `bark_x_reload_1` neraku tho | `bark_x_reload_2` neraki vek | `bark_x_reload_3` neraku vek | `bark_x_reload_4` neraki tho |
| `move_up` | Advancing | `bark_x_move_up_1` sovek tho | `bark_x_move_up_2` sovri vek | `bark_x_move_up_3` sovek vek | `bark_x_move_up_4` sovri tho |
| `fall_back` | Withdrawing | `bark_x_fall_back_1` darosh tho | `bark_x_fall_back_2` darok vek | `bark_x_fall_back_3` darosh vek | `bark_x_fall_back_4` darok tho |
| `help` | Calling for help | `bark_x_help_1` rakum tho | `bark_x_help_2` rakri vek | `bark_x_help_3` rakum vek | `bark_x_help_4` rakri tho |
| `man_down` | Teammate down | `bark_x_man_down_1` mavren tho | `bark_x_man_down_2` mavrek vek | `bark_x_man_down_3` mavren vek | `bark_x_man_down_4` mavrek tho |
| `search` | Searching the area | `bark_x_search_1` shavor tho | `bark_x_search_2` shavri vek | `bark_x_search_3` shavor vek | `bark_x_search_4` shavri tho |
| `all_clear` | Area clear | `bark_x_all_clear_1` loren tho | `bark_x_all_clear_2` lorek vek | `bark_x_all_clear_3` loren vek | `bark_x_all_clear_4` lorek tho |

## Execution cues (C16-11)

Two more cues for the execution of a downed player, slower and colder than combat chatter: the speaker is not in a hurry. The
captions carry the English meaning (owner's lines first). `ghorun` always opens the taunt and `ulvesh` always opens the last line, so
players learn that the first means "someone is coming for the downed one" and the second means "the shot is next". These add
2 cues x 3 groups x 4 takes = **24 generations** (204 in all).

| Cue | Meaning | Wardens | Scavengers | Specials |
| --- | --- | --- | --- | --- |
| `execute_taunt` | "Got you, you bastard." and three more | `bark_w_execute_taunt_1..4` ghorun ta, ghoruk ren, ghorun ren, ghoruk ta | `bark_s_execute_taunt_1..4` ghorun ka, ghoruk lek, ghorun lek, ghoruk ka | `bark_x_execute_taunt_1..4` ghorun tho, ghoruk vek, ghorun vek, ghoruk tho |
| `execute_final` | "You had a good run, meatbag." and three more | `bark_w_execute_final_1..4` ulvesh mor ta, ulvesh mori ren, ulvesh mor ren, ulvesh mori ta | `bark_s_execute_final_1..4` ulvesh mor ka, ulvesh mori lek, ulvesh mor lek, ulvesh mori ka | `bark_x_execute_final_1..4` ulvesh mor tho, ulvesh mori vek, ulvesh mor vek, ulvesh mori tho |

During combat, firing and reload warnings use their full lead even while ordinary chatter is on cooldown. Each hostile announces its own burst. Sustained fire shares the same warning.

## Recording log (C16-5 to C16-8, 5 Dec 2026)

- Recorded: 204 takes (51 banks: 17 cues x 3 groups x 4 takes) with ElevenLabs eleven_v4, 8,017 credits, flow NHO6gNtb2WRoVt5GmgGy. Owner approved the five-line sample sheet and the full batch on 5 Dec.
- Voices: Wardens "Akh - Strong & Sharp" (u8J6IRF3HyYJ3965FyUk), Scavengers "Q. Patrick" (7oES1ORyeFJLVrsZXtP7), specials "Rich - Raspy/deep rough" (ZPQIhmOU6dxcnhcAjNkS). Elite Warden posts speak as specials.
- Processing: `python3 tools/sfx/c16_barks.py <download folder>` (radio band 300 to 3,400 Hz, soft clip, squelch, -16 LUFS, MP3 capped at -1 dBTP; measured peaks -1.3 dBTP at most). Per-take table: docs/audio/c16/durations.csv; prompts: docs/audio/c16/manifest.json. Masters stay in assets-incoming/ (not committed).
- Playback: src/efc/45d-efc-bark-voice.js. Listen on the #c21 page, section "Enemy radio barks". Settings.efcBarkVoice = false mutes the voices; captions stay.

## x4 batch and lost-contact radio (6 Dec 2026)

Owner, 6 Dec 2026: "4x the amount of radio babble voice lines we have, go to ElevenLabs and get me more variety. The radio voices indicating a squad has been wiped should have a much stronger and distant garbled radio feeling, be more quiet, as if you are picking up a distant transmission."

- Barks: three new lines per cue and group (L5 to L7), four takes each, so every bank grows from 4 to **16 takes** (153 lines, 612 takes; 816 bark takes in all). Same stems as before so players keep learning them, new endings and deliveries (calm, shouted over gunfire, breathless). Keys `bark_<g>_<kind>-5` to `-16`; the game picks a take by hash as before.
- Lost-contact intercept: 20 dedicated lines, two takes each. Command (specials voice) calls the wiped squad by its callsign into silence (`radio_call_<callsign>`, all 14), then gives the order (`radio_order`, 3 lines) and a Warden acknowledges (`radio_ack`, 3 lines). Played by src/efc/50-efc-ui-radio.js as call, a dead pause of static, order, ack; the old bark_x_lost + bark_w_search pair is the fallback.
- Processing: `python3 tools/sfx/c16_barks_x4.py <download folder>` (barks through the C16 radio chain at -16 LUFS; radio_* through tools/sfx/radio_far.py: 550 Hz to 2.2 kHz, 8 kHz crush, fading and dropouts, static, crackle and a faint whistle, -28 LUFS, so 12 LU under the near barks). Flow S8csMcfnwTmTqVVlTmBK, eleven_v4. Raw takes stay on the owner's PC (Downloads-Temp/claudov-barks-x4). Pack barks grows from 3.5 MB to 17 MB.

| Cue | Wardens L5 to L7 | Scavengers L5 to L7 | Specials L5 to L7 |
| --- | --- | --- | --- |
| `spot` | VEkosh... ta! / VEkra... ren! / VEkal... VEkal... ta! | VEkosh... ka! / VEkra... lek! / VEkal... VEkal... ka! | VEkosh... tho! / VEkra... vek! / VEkal... VEkal... tho! |
| `lost` | NEshra... ta. / NElor... ren. / NEshek... ta. | NEshra... ka. / NElor... lek. / NEshek... ka. | NEshra... tho. / NElor... vek. / NEshek... tho. |
| `flank_left` | TAvek sen... ta! / TAvra sen... ren! / TAvosh sen... ta! | TAvek sen... ka! / TAvra sen... lek! / TAvosh sen... ka! | TAvek sen... tho! / TAvra sen... vek! / TAvosh sen... tho! |
| `flank_right` | TAvek dor... ta! / TAvra dor... ren! / TAvosh dor... ta! | TAvek dor... ka! / TAvra dor... lek! / TAvosh dor... ka! | TAvek dor... tho! / TAvra dor... vek! / TAvosh dor... tho! |
| `frag` | ZHEvik karu... ta! / ZHEvik karo, karo... ren! / ZHEvra karosh... ta! | ZHEvik karu... ka! / ZHEvik karo, karo... lek! / ZHEvra karosh... ka! | ZHEvik karu... tho! / ZHEvik karo, karo... vek! / ZHEvra karosh... tho! |
| `flash` | ZHEvik sheno... ta! / ZHEvik shen, shen... ren! / ZHEvra shekul... ta! | ZHEvik sheno... ka! / ZHEvik shen, shen... lek! / ZHEvra shekul... ka! | ZHEvik sheno... tho! / ZHEvik shen, shen... vek! / ZHEvra shekul... tho! |
| `smoke` | ZHEvik moro... ta! / ZHEvik moru, moru... ren! / ZHEvra morak... ta! | ZHEvik moro... ka! / ZHEvik moru, moru... lek! / ZHEvra morak... ka! | ZHEvik moro... tho! / ZHEvik moru, moru... vek! / ZHEvra morak... tho! |
| `suppress` | KRAvosh... ta! / KRAvek... ren! / KRAval... KRAval... ta! | KRAvosh... ka! / KRAvek... lek! / KRAval... KRAval... ka! | KRAvosh... tho! / KRAvek... vek! / KRAval... KRAval... tho! |
| `reload` | NErako... ta! / NErash... ren! / NErakel... ta! | NErako... ka! / NErash... lek! / NErakel... ka! | NErako... tho! / NErash... vek! / NErakel... tho! |
| `move_up` | SOvra... ta! / SOvosh... ren! / SOvaren... ta! | SOvra... ka! / SOvosh... lek! / SOvaren... ka! | SOvra... tho! / SOvosh... vek! / SOvaren... tho! |
| `fall_back` | DArash... ta! / DArvek... ren! / DArokum... ta! | DArash... ka! / DArvek... lek! / DArokum... ka! | DArash... tho! / DArvek... vek! / DArokum... tho! |
| `help` | RAkul... ta! / RAkosh... RAkosh... ren! / RAkumi... ta! | RAkul... ka! / RAkosh... RAkosh... lek! / RAkumi... ka! | RAkul... tho! / RAkosh... RAkosh... vek! / RAkumi... tho! |
| `man_down` | MAvrosh... ta! / MAvra... ren! / MAvrenu... ta! | MAvrosh... ka! / MAvra... lek! / MAvrenu... ka! | MAvrosh... tho! / MAvra... vek! / MAvrenu... tho! |
| `search` | SHAvek... ta. / SHAvra... ren. / SHAvorim... ta. | SHAvek... ka. / SHAvra... lek. / SHAvorim... ka. | SHAvek... tho. / SHAvra... vek. / SHAvorim... tho. |
| `all_clear` | LOrash... ta. / LOrvi... ren. / LOrenta... ta. | LOrash... ka. / LOrvi... lek. / LOrenta... ka. | LOrash... tho. / LOrvi... vek. / LOrenta... tho. |
| `execute_taunt` | GHOrash... ta. / GHOrvi... ren. / GHOrunek... ta. | GHOrash... ka. / GHOrvi... lek. / GHOrunek... ka. | GHOrash... tho. / GHOrvi... vek. / GHOrunek... tho. |
| `execute_final` | ULvesh moro... ta. / ULvesh mak... ren. / ULvesh morak... ta. | ULvesh moro... ka. / ULvesh mak... lek. / ULvesh morak... ka. | ULvesh moro... tho. / ULvesh mak... vek. / ULvesh morak... tho. |

## C36 pain voices, plates and squad reactions (7 Dec 2026)

Owner, 7 Dec 2026: "soldiers should have distinct barks, yelps and urgh sounds when they go down, or when their plates are hit. Other soldiers should react to a soldier going down." Code: `src/efc/45g-efc-pain.js`; test `tools/dev/efc/test-pain.mjs`.

### Imperial, the Empire's language

The Empire's soldiers (Wardens and specials) speak **Imperial** in the C36 lines; Scavengers keep the bark language above. Yantesian is the anthem's language (take A of the Yantis anthem is the reference for how Yantesian sounds), so Imperial is built to sound unlike it:

- clipped and cold: short closed words that end on a hard stop, `-k`, `-t`, `-st`, `-sk`; no open vowel endings;
- tight front vowels `e` and `i`, few `a`, `o` or `u`;
- hard initial clusters `st`, `sk`, `tr`, `vr`, `kr`; none of the soft `zh`, `sh`, `dz`, `gh` or `kh` sounds;
- stress on the last syllable, so lines bark out flat and fast.

| Imperial | English |
| --- | --- |
| skarn | plate, plates |
| trekt | hit, struck |
| vekt | took (it) |
| ek stet | I'm good |
| trisk | hit, wounded |
| halsk | medic, help |
| pekt | damn (the curse) |
| vrest | is down |

The older Warden barks (`vekar ta` and the rest) stay as they are for now; redoing them in Imperial is a possible follow-up.

### Lines

| Cue | Caption | Imperial (Wardens, specials) | Scavengers |
| --- | --- | --- | --- |
| `plate_ok` | Plates! They hit plates! I'm good! / Took it on the plate! / I'm fine, I'm fine! | Skarn! Skarn trekt! Ek stet! / Skarn vekt... ek stet! / Stet, stet! Ek stet! | KAvesh! KAvesh... DOren ka! / KAvra... DOren lek! / DOren, DOren... ka! |
| `wounded` | I'm hit! Medic! / I'm hit! | Ek trisk! Halsk, halsk! / Trisk... ek trisk! | SHIrak! RAkul, RAkul ka! / SHIrak... SHIrak lek! |
| `buddy_down` | Fuck, {callsign} is down! / {callsign}'s hit! | Pekt! {Callsign} vrest! | MAvrosh! {Callsign}... mavren ka! |

Banks (pack `barks`, radio chain like the other barks): `bark_<g>_plate_ok` (12 takes), `bark_<g>_wounded` (8), `bark_<g>_buddy_down_<callsign>` (2 per callsign, all 14). With no callsign take the squadmate says `man_down`. Lines are spoken by the main voice of each group (Akh, Q. Patrick, Rich).

### Pain vocals (wordless)

Banks `pain_<g>_<kind>_v<n>` in pack `pain` (positional, no radio chain), 4 takes each. Every soldier keeps one of four voices per group (n from his name):

| Group | v0 | v1 | v2 | v3 |
| --- | --- | --- | --- | --- |
| Wardens (w) | Akh | Jacob | Ronny | Marek |
| Scavengers (s) | Q. Patrick | Connery | Gaspar | Bunty |
| Specials (x) | Rich | Grav | Joe | Rannox |

Kinds: `hit` (sharp yelp), `plate` (winded, breath knocked out), `down` (cry while falling, cut after 1.3 s), `death` (cut short). Headshots stay silent. They replace the generic C21 cries (B1 to B6) for hostile soldiers through the filter `wound:vocal` in `56-efc-wounds.js`; with the pack not built the C21 cries stay.

### Plates and reactions

- Plate hits per outfit (`SKINS[id].plates`, `81-efc-warden-outfits.js`): Assault 4, SMG 3, Sentry 3, Harbour Guard 4; elite posts one more; a Scavenger has one 2-hit plate one time in three; the Marksman and Shield Warden none. Only body hits land on a plate (head, arms and legs never); a plate hit passes 22 % of the damage, sparks, rings (`c36_plate`, `c36_plate_break` when it breaks; the engine's steel impact until those exist) and emits `bot:plateHit`.
- `plate_ok` once a life after a plate hit the soldier survives (55 %, 0.9 s later); `wounded` once a life when a flesh hit leaves under half health (60 %, 0.8 s later).
- A death: the nearest post mate (Wardens) or the nearest Scavenger within 30 m looks at the body, says `buddy_down` with the fallen soldier's callsign (each soldier gets one at raid start), and only then (1.2 s later) responds to the shooter. One line per death.
- Takes: ElevenLabs flow PwXX5GpsRlXB4Is34v12, eleven_v4, 336 voice takes, and 8 plate sounds (eleven_text_to_sound_v3). Cut by `python3 tools/sfx/c36_pain.py <download folder>`: pain voices at -18 LUFS, capped at 1.2 s (hit), 1.8 s (plate), 1.5 s (death), 2.6 s (down) with a short fade; plate sounds peak at -3 dBFS; lines through the C16 radio chain at -16 LUFS. Pack `pain` 3.1 MB. On the #c21 page (efcC21PainHtml). Raw takes on the owner's PC (Downloads-Temp/claudov-c36); generation IDs per row in the project files (c36-pain/gens.txt).
