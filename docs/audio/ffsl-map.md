# FFSL map: real gun recordings by weapon and distance (C21-1)

Card C21-1 of [the C21 plan](../plans/2026-12-03-realistic-combat-sound.md), done 5 December 2026. Source: **The Free Firearm
Sound Library** (Still North Media, CC0 1.0), mirror `github.com/buddingmonkey/FreeFirearmsSFXLibrary`, ledger sources `ffsl`
and `ffsl_tirs` in `assets/sfx/credits.json`. Built from the library's own track list (`Master Sheet.xlsx`, 724 rows; the
repository holds 785 files, 724 Master Tracks and 61 Prepared SFX), not guessed.

## What the library holds

Every gun was recorded outdoors on a range with several microphone pairs. "At the shooter" covers the "behind shooter" and
"right of shooter" pairs (our first-person takes); near, mid and far are "front of shooter" pairs downrange, so far takes
carry the bullet's crack before the report. Shot tracks are the tracks whose description says gunshot; the rest are handling
(magazines, bolts, slides), which C13 already used.

| FFSL gun | Calibre | Tracks | Shot tracks | At the shooter | Near | Mid | Far | Bursts | Suppressed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1911 | .45 | 43 | 10 | 4 | 2 | 2 | 2 | no |  |
| 1917 | .30-06 | 25 | 10 | 4 | 2 | 2 | 2 | no |  |
| AK-47 | 7.62x39 | 51 | 34 | 12 | 6 | 8 | 8 | yes |  |
| AR-15 | .223 | 33 | 10 | 4 | 2 | 2 | 2 | no |  |
| Arisaka | .30-06 | 26 | 10 | 4 | 2 | 2 | 2 | no |  |
| Bersa | .380 | 48 | 8 | 2 | 2 | 2 | 2 | no |  |
| Carl Gustav M45 | 9mm | 37 | 24 | 6 | 6 | 6 | 6 | yes |  |
| CD | 12 gauge | 22 | 8 | 2 | 2 | 2 | 2 | no |  |
| Marlin 336 | .30-30 | 23 | 8 | 2 | 2 | 2 | 2 | no |  |
| Supressed .22 Pistol | .22 | 5 | 5 | 2 | 0 | 2 | 1 | no | 5 |
| Model 12 | 12 gauge | 23 | 8 | 2 | 2 | 2 | 2 | no |  |
| Model 1894 | .32 Winchester Special | 24 | 8 | 2 | 2 | 2 | 2 | no |  |
| Mosin | 7.62x54 | 27 | 8 | 2 | 2 | 2 | 2 | no |  |
| Mossberg | 12 gauge | 31 | 8 | 2 | 2 | 2 | 2 | no |  |
| Nova | 12 gauge | 22 | 8 | 2 | 2 | 2 | 2 | no |  |
| PPSh | 7.62x25 Tokarev | 36 | 24 | 6 | 6 | 4 | 8 | yes |  |
| Ruger 10/22 | .22 | 35 | 16 | 5 | 3 | 4 | 4 | no | 6 |
| Ruger Mark III | .22 | 36 | 9 | 2 | 3 | 2 | 2 | no |  |
| Ruger Single Six | .22 | 19 | 8 | 2 | 2 | 2 | 2 | no |  |
| Savage 10 | .300 AAC Blackout | 32 | 17 | 5 | 4 | 4 | 4 | no | 8 |
| SKS | 7.62x39 | 20 | 8 | 2 | 2 | 2 | 2 | no | 2 |
| Smith & Wesson 642 | .38 Special | 28 | 8 | 2 | 2 | 2 | 2 | no |  |
| Tikka | .30-06 | 30 | 8 | 2 | 2 | 2 | 2 | no |  |
| Walther PPQ | 9mm | 48 | 19 | 6 | 5 | 4 | 4 | no | 10 |

No track is recorded indoors: rooms come from our impulse responses (C21-8). The SKS has no unsuppressed mid take, and the
StG 44 has no recording at all, so both use the AK-47 (same 7.62x39 family; the StG's slower rhythm is its fire rate).

## Map: engine bank to tracks

Pack `realism_fire`, three takes per band. The mid and far takes come from the same gun, with the same transposition, as the
bank's existing pov and near takes (`tools/sfx/armes.py`), so a shooter keeps one voice from 5 m to 300 m. Exact shot times,
channels and peaks per take: [c21/bands.csv](c21/bands.csv).

| Raid weapons | Bank | FFSL gun | Mid tracks (40 to 120 m) | Far tracks (120 m to the cut-off) | Transposition |
| --- | --- | --- | --- | --- | --- |
| AK-47, SKS, StG 44 | `ak` | AK-47 | C_31, C_37 | C_17, C_23 | 0 |
| M4 | `rifle` | AR-15 | D_23, D_24 | D_25, D_26 | 0 |
| FAMAS | `famas` | AR-15 | D_23, D_24 | D_25, D_26 | +1.2 to +2 |
| SCAR-H | `battle` | Springfield 1917 | B_15, B_16 | B_21, B_22 | -0.1 to -0.5 |
| MP5 | `smg` | Carl Gustav M45 | G_14, G_20 | G_13, G_19 | 0 |
| MP7 | `mp7` | Carl Gustav M45 | G_14, G_20 | G_13, G_19 | +1.7 to +2.3 |
| UMP-45 | `smg45` | PPSh | P_13, P_15 | P_12, P_14 | -0.8 to -1.2 |
| Vector | `vector` | PPSh | P_13, P_15 | P_12, P_14 | -0.4 to -0.8 |
| SVD | `dmr` | Mosin-Nagant | M_24, M_26 | M_23, M_25 | 0 |
| L96 | `sniper` | Tikka T3 | W_22, W_24 | W_23, W_25 | 0 |
| Barrett M82 | `sniper50` | Mosin-Nagant | M_24, M_26 | M_23, M_25 | -3.2 to -3.8 |
| M1014, 870 | `shotgun` | Benelli Nova | O_14, O_16 | O_15, O_17 | 0 |
| AA-12 | `aa12` | Winchester Model 12 | K_15, K_17 | K_16, K_18 | +0.2 to +0.5 |
| M9 | `pistol` | Walther PPQ | X_30, X_32 | X_31, X_33 | 0 |
| Glock 18 | `glock` | Bersa | F_40, F_41 | F_42, F_43 | 0 |
| USP .45 | `pistol45` | 1911 | A_33, A_34 | A_39, A_40 | 0 |
| Desert Eagle | `pistol50` | S&W 642 | V_20, V_22 | V_21, V_23 | -2.2 to -2.8 |

**Very far** (`g_vfar_<class>`, past the gun's old cut-off): rifles AR-15 D_25, AK-47 C_17 and C_23; sniper rifles Tikka
W_23, Mosin M_23 and M_25 (one pitched down for the Barrett); shotguns Nova O_15 and Model 12 K_16; each low-passed at 1.8 kHz
(the air over several hundred metres). Take 11 of the rifle and sniper banks is a real distant shot from Freesound (CC0):
[c21/freesound.csv](c21/freesound.csv).

Suppressed shots keep the existing `g_sup_*` takes (Savage 10 .300 Blackout and Walther PPQ) at every distance.

## In the game

`src/efc/58-efc-gunfire-bands.js` (`efcGunBank`, raids only): under 40 m the engine's near take, 40 to 120 m mid, 120 m to the
gun's `maxD` far, then very far up to 700 m (rifles), 900 m (sniper rifles) or 450 m (shotguns); pistols and SMGs still stop
at their cut-off. The engine's air absorption is scaled down for these takes (x0.5 mid, x0.35 far, x0.2 very far) because
they were recorded at a distance, and the report delay now follows the speed of sound up to 2.7 s.

## Rebuild

```
python3 tools/sfx/c21_bands.py <folder with the Master Tracks listed above, as <gun folder>/<track>.wav>
python3 tools/sfx/loudness_check.py
```

Every take is levelled to a -1.2 dBFS peak and its MP3 re-encoded with less gain until the true peak is at or under -1 dBTP.

## Left in the library for later

Burst tracks (AK-47, M45, PPSh short and long bursts) for a distant-firefight bed; the Arisaka, Marlin 336, Model 1894 and Ruger
.22 guns (no raid weapon needs them yet).
