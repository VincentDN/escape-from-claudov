# FPS arms and gun animation packs (research, 6 Dec 2026)

Parked for later. Nothing has been bought. The full comparison of six options, with licences, prices and the retarget plan,
is the Claude Doc "Claudov: first-person arms and gun animation packs" (https://claude.ai/artifact/7H9pPPfRGWV8gEnitiEcpc).

| Pack | Seller | Price (Fab Personal, incl. VAT, BE) | Note |
|---|---|---|---|
| [Tactical FPS Animation Pack: Assault Rifle](infima-tactical-ar.md) | Infima Games | €67.02 (Professional €156.40) | Recommended pilot. Raw FBX and Blender rig |
| [Low-Poly FPS Weapon Animation Collection](dannyboy730-collection.md) | Dannyboy730 | €189.92 bundle of 7 (Professional €391.03) | M4/M16, MP5, AK-74, RPD. Unreal only |
| [Low Poly Shooter Pack v6.0](infima-low-poly-shooter-pack.md) | Infima Games | €201.10 (Professional €391.03) | Full Unreal template, 18 stylised guns |

Prices were read on fab.com on 6 Dec 2026 and change with sales.

## Licence in one line

Fab Standard licence: use in any engine, including three.js. Do not redistribute the files on their own, so third-party
animation stays sealed like `assets/anim-sealed.enc`. Personal tier only while revenue or funding stays at or under $100k
over the last 12 months.

## How it would plug in

Claudov's first-person arms (`src/06f-hands.js`) and guns are built in code, so the preferred route is to bake pack clips
offline into wrist, finger and gun-part targets that the existing IK arms follow, and to keep our own spring recoil.
The screenshots in `img/` are store listing captures for reference only. They are not game assets.

## Route B proof (6 Dec 2026)

Done on a free CC BY AK-47 clip: it works. See [route-b-proof.md](route-b-proof.md).
