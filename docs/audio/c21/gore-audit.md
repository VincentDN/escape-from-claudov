# C21-3 gore and impact bank audit (5 Dec 2026)

Every old body and gore bank the game plays, next to the C21 references. The measures are in [gore-audit.csv](gore-audit.csv)
(`python3 tools/sfx/c21_gore_audit.py`): length, sample peak, spectral centroid, tonality (the share of energy in the strongest
40 Hz band; above about 0.55 the take is a pitched thunk rather than a wet, noisy impact) and decay. The sources and processing come
from `assets/sfx/credits.json`. This audit was done by measuring the takes, not by listening; the owner's listening pass is the last word.

## Verdicts

| Bank | Plays when | Built from | Verdict |
| --- | --- | --- | --- |
| `i_flesh` 1-4 | a bullet hits a body (world) | Filmmaker's Manual "bullet hit body" field recordings, CC0, high-pass only | **Keep.** Real recordings. Takes 1 and 3 measure as low pitched thunks (tonality 0.86 and 0.76): listen first if anything sounds boomy. In raids the C21 C1 wet impact is layered on top. |
| `i_head` 1-2 | headshot (world) | survive_head headshot + vinni_r bone break (CC0) + FMM body hit | **Keep.** Noisy, bright crack (tonality 0.08 to 0.14), as the plan asks. In raids C3 bone crack is added on a headshot kill. |
| `b_fall` 1-3 | a body hits the ground | mlsulli "body hits concrete" recordings | **Keep.** Real recordings; C21 C6 or C7 gear fall plays under them in raids. |
| `p_hurt` 1-3 | the player is shot | FMM body hit + **Kenney heavy punch** + Kenney leather drop + added sine harmonics 180 to 900 Hz | **Reject in raids.** The punch and the sine harmonics give the game-library "oof" thump. Swapped for C21 C1 (wet body impact). |
| `p_down` | the player dies | mlsulli body fall + **Kenney heavy punch** + Kenney soft hit + sine harmonics 110 to 500 Hz | **Reject in raids.** Centroid 86 Hz, tonality 0.55: a synthetic boom. Swapped for C21 C6 (body in gear collapsing). |
| `f_knife_hit` 1-2 | the player's knife hits a body | magnuswaker "pound of flesh" + **Kenney punch** + **Kenney RPG knifeSlice** + cloth | **Reject in raids.** The RPG slice is a fantasy-game whoosh. Swapped for C21 C1. |
| `h_head`, `h_kill` | hit marker (headshot clink, kill thunk) | Kenney sword helmet hits, Kenney punch and plate | **Already replaced in raids** by the C26 hit marker (`c21_h1` to `c21_h3`, src/efc/75-efc-hitmarker.js). Kept for the arcade modes. |

The swap lives in `src/efc/56b-efc-gore-swap.js`: raids only, the arcade modes and menus keep the old takes. No file was deleted.

## Also found

- The old banks peak at -0.7 to -1.6 dBFS sample peak, so several are over the C21 limit of -1 dBTP. They predate C21 and their
  source masters are not in the repo, so they were not re-encoded; the rejected ones no longer play in raids.
- Still missing from CC0 searches (C21-3 Freesound part): `blood drip` and `body fall gear`. C21 C5 (dripping) and C6/C7 (ElevenLabs)
  cover them.
