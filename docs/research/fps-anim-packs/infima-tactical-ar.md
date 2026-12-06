# Infima Games: Tactical FPS Animation Pack, Assault Rifle

- **URL:** https://www.fab.com/listings/1ae386ab-4a40-4a0f-ac17-621e2d9d1028
- **Price:** €67.02 Personal, €156.40 Professional (Fab, incl. VAT, 6 Dec 2026). 5.0 stars from 20 ratings. Last update 14 Nov 2026.
- **Formats:** Unreal Engine, plus **raw FBX** for all animations, weapon meshes and textures, plus **Blender source** for the weapon rig.
- **Rig:** UE5 Epic skeleton (tag "Epicskeleton").
- **Fit for Claudov:** one AR-15-style rifle (M4 stand-in). A pistol pack exists on the same framework. Realistic tactical style.

![Listing](img/infima-tactical-ar-listing.jpg)
![100+ animations](img/infima-tactical-ar-animations.jpg)

## Features

- 100+ animations: first person, matching third-person upper body, and weapon mesh.
- Reloads: tactical, quick (emergency), empty, empty retain, each with an aimed version.
- Firing: semi and full auto, aimed versions, empty trigger pull; bolt locks back on the last round.
- Malfunctions: tap-rack, rack, mag swipe clearing.
- Tactical: **ammo checks**, quick grenade throw, fire mode switch, trigger discipline (safe and ready poses).
- Inspections: standard and empty. Melee: bash and two swings. Left hand: grab, punch, push. Syringe heal.
- First-person locomotion: directional walks with aimed variants, run, tactical sprint, crouch, jump set, idles.
- Transitions: equip, quick equip, holster, aim in and out, grip change.
- Rigged magazine with a per-round depletion animation. Attachments: scope, laser, folding irons, silencer, 2 grips, 2 mags.
- Also includes killhouse props, muzzle VFX and SFX (do not use those in Claudov).
- Free Windows demo on the listing.

## Delivery and route check (6 Dec 2026, before purchase)

From Infima's docs (quick start, FAQ, animation list for the AR):

- **Verified:** a separate Fab download `fbx_files_tacticalassaultrifle.zip` holds `Animations/Character/FP`, `Animations/Character/TP`,
  `Animations/Weapon`, `Meshes` (rifle, parts, mags, rounds), `Props`, and `Textures` (Unreal, Unity, Godot, Blender sets).
  Animations are on the UE5 Mannequin skeleton (`SKEL_TFA_Mannequin`), exported from Unreal. Infima says they are not tested in other engines.
- **Verified:** `blender_source_files_tacticalassaultrifle.zip` has only the weapon and magazine rigs
  (`RIG_InfimaGames_TFA_AssaultRifle*.blend`; bones `Grip`, `Trigger`, `Bolt`, `Bolt_Catch`, `Dust_Cover`, `Charging_Handle`,
  `Magazine_Release`, `Fire_Selector`, `Magazine`). Animation source .blend files are not included.
- **Verified:** arms and weapon are separate clips: 70 FP character clips plus 16 FP weapon clips (`A_TFA_FP_WEP_AR_*`). Includes
  `MagCheck`, `MagCheck_Aimed`, `Inspect`, `Inspect_Empty`, 8 reloads, `Transition_Aim_Start/End`, `Aim_Pose`, `Sprint_F_Loop`
  (no sprint start or end), `Fire_Semi`, `Fire_Auto`, `Fire_Aimed`.
- **Verified:** the first-person camera shake is baked on the head bone. Hand IK, grip blending and locomotion offsets are done
  in Infima's Unreal AnimBP, so the raw clips will not look exactly like the demo.
- **Not stated anywhere:** frame rate, whether the FP FBX include an arms mesh (docs name `SKM_FP_Manny_Simple`, likely Epic's
  own mesh, which we must not ship anyway), and whether any clips are additive.

Route B status: our FBX to GLB step is proven on Mixamo FBX only, and the bake to procedural-hand targets does not exist yet.
