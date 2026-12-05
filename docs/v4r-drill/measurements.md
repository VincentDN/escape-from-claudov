# C25-2 V4R drill: measurements, comparison and gap list

Run 5 December 2026 (Claude) on the owner's PC, against beta `a7fce05`. This fills **C25-2** and proposes the cards under
C25-3 to C25-6. Numbers only: no footage, frames, meshes or particles from the demo are committed (`AGENTS.md`, original
content). The side-by-side contact sheet and the reference frames are kept outside the repo, in the project's shared files
(`v4r-drill/v4r-vs-claudov.jpg`).

## How it was measured

- The demo (Bodycam FPS Kit IV, UE5, `C:\Games\bkitV4Rdemo`) has an **F12 animation debug menu** that shows every procedural
  pose and recoil value of the held weapon. Those values are copied below, so most of C25-2 is exact, not eyeballed.
- Drill steps run in the demo: rifle and pistol, hip idle, aim, walk loop, run, sprint, single shot, full-auto bursts (9 and
  17 rounds), 0.5 s after a burst. Frames were grabbed by screenshot (not 60 fps), so timings are rough.
- Claudov: values with file:line read from beta `a7fce05`, frames captured with Playwright in a solo raid (AK-74M, lens on).

## 1. V4R values (copied from the debug menu)

Units are Unreal's: centimetres and degrees. X forward, Y right, Z up; rotations are given as the menu shows them (X, Y, Z).

| Pose (rifle) | Loc X, Y, Z | Rot X, Y, Z |
| --- | --- | --- |
| Base (hip) | -4.34, 35.57, 10.92 | -25.0, -91.57, 25.49 |
| Aim in / aim out offsets | -2, 5, 2 / -2, 5, -5 | |
| Run (low ready) | 8.05, 3.71, -3.88 | 8.50, -21.77, -35.65 |
| Sprint (muzzle up, port arms) | -6.30, 5.74, 7.85 | -61.93, -1.97, -0.33 |
| Sprint left hand rot | | 0, 3.40, 0 |

Pistol differs only in pose: base -7.93, 42.18, 5.37 / -1.5, -101.72, 1.5; run loc 5.67, 1.30, -2.70; sprint loc -15.63,
2.78, 10.05 with left hand rot 31.45, 3.40, 0; aim in -5, -5, 0, aim out 1, 25, 0. Run and sprint rotations are shared.

**Recoil (one profile shared by pistol and rifle):**

| Value | V4R |
| --- | --- |
| Aim recoil alpha (share of recoil kept in ADS) | 0.6 |
| Recoil amplitude loc X, Y, Z | 15, -25, -25 |
| Recoil amplitude rot X, Y, Z | -5, -5, -1 |
| Random loc per shot | X ±1, **Y 6.7 to 8.2** (straight back), Z ±1 |
| Random rot per shot | X 0.8 to 1.5, **Y ±7, Z ±7** |
| Spring, location | critical damping factor 0.85, mass 0.015, stiffness 0.258 |
| Spring, rotation | critical damping factor **0.2**, mass 0.01, stiffness 0.8 |
| Target velocity amount | 0 / 0 |

Reading the springs as Unreal's spring interp (ζ = damping factor, ω = √(stiffness / mass)): **location ω ≈ 4.1 rad/s,
ζ 0.85** (a soft, slow push back); **rotation ω ≈ 8.9 rad/s, ζ 0.2** (the gun wobbles and rings for about 2 s). This is
the "arcade" feel the owner likes. Treat the exact ω as an estimate; the damping ratios are certain.

**Observed in frames:**

- Lens: hard circular fisheye mask. Corners go fully black with a thin blue rim; strong barrel curve on walls. Heavy motion
  blur on fast turns.
- Hip: rifle low right, canted, red-dot laser at screen centre, both hands always on the gun.
- Run: rifle drops to low ready, canted about 35°, muzzle down-left, mostly off screen. Sprint: rifle swings up to port arms
  at the right edge, muzzle up.
- ADS: sight dead centre. Walk loop moves the sight about 10 to 25 px at 1456 px width, and the reticle lags the sight
  slightly.
- Full auto: about 650 to 750 rpm (estimate). In long bursts the **camera** climbs and rolls visibly (about 10 to 15° of
  roll by round 15). The gun twists a lot per shot (the ±7° random yaw and roll).
- Muzzle flash: small and brief, white-yellow core, no star shape. It reads mostly as light on the gun and wall.
- Sparks: a fan of 20 to 40 thin orange streaks per shot, flying forward and out from the muzzle and the impact, each about
  0.3 to 1 m long, living several frames. **These streaks are what reads as "bullet trails"**; no classic tracer line was
  seen.
- Smoke: dense white-grey puffs, high opacity (about 0.6 to 0.8 at the core), billowing up from the muzzle. They stack
  into one cloud over a burst, are still clear 0.5 s after it, and fade by about 1.5 s.
- Brass: large, clearly visible casings flying right.
- Impacts: dark scorch and dust patches around the holes.

## 2. Claudov now (beta a7fce05), against V4R

| Area | Claudov | V4R | Similarity (rough) |
| --- | --- | --- | --- |
| Lens | barrel k 0.16, soft vignette 0.55, corners visible (`62-efc-lens.js:8-15`) | hard circular mask, black corners, blue rim | 40 % |
| Motion blur / camera lag | none | strong blur on turns | 0 % |
| Hip pose | low right, canted; **support hand often off the handguard** (frames 01, 08) | both hands on gun | 60 % |
| Run pose | same as walk | low ready, muzzle down-left, 35° cant | 20 % |
| Sprint pose | rifle swung across, horizontal, muzzle left (`06-weapons.js:294`) | port arms, muzzle up, right edge | 15 % |
| ADS time | about 0.26 s to 90 % (`06-weapons.js:425`) | about 0.2 to 0.3 s (eyeballed) | 80 % |
| Walk bob | x 12 mm, y 13 mm "smile" path | similar size, reticle lag | 70 % |
| Recoil springs | k 265 / c 20, ω ≈ 16, ζ ≈ 0.6 (`06-weapons.js:446-448`) | loc ω ≈ 4, ζ 0.85; rot ω ≈ 9, ζ 0.2 | 30 % |
| Per-shot random twist | yaw ±0.26, roll ±0.55 rad/s impulses | ±7° yaw and roll targets | 40 % |
| Camera kick on long bursts | small climb, roll ±0.5 × 0.35 | big climb and roll | 40 % |
| Muzzle flash | big stylised star rosette 0.18 m × 1.3, 0.05 s (`06-weapons.js:314-371`) | small, brief, light-led | 30 % |
| Sparks / streaks | 6 glow points, 0.06 to 0.16 s (`08-player.js:300`) | 20 to 40 long streaks | 15 % |
| Smoke | 2 puffs per shot at **opacity 0.085**, spawned 0.9 m ahead of the eye (`08-player.js:297`) | dense, about 0.7 opacity, at the muzzle, stacks into a cloud | 10 % |
| Tracers | random 25 % for the player (`07c-controller.js:249`) | none seen; the streaks do the job | n/a |
| Brass | 14 pooled, viewmodel only, 0.7 s life, no bounce | large, visible | 60 % |
| Impacts | hole decal plus dust and chips (`04-fx.js:241-279`) | holes plus dark scorch patches | 60 % |

Overall the drill reads at about **35 % similar** today. Most of the gap is in six things: the smoke, the spark streaks,
the flash style, the recoil springs, the run and sprint poses, and the lens mask with motion blur.

## 3. Card proposals (slot into C25-3 to C25-6)

| Card | Work | Size |
| --- | --- | --- |
| C25-3a | **Recoil springs to V4R.** Re-tune the per-axis viewmodel springs to two families: location ζ 0.85 at ω ≈ 4 to 6, rotation ζ 0.2 to 0.3 at ω ≈ 9. Per shot: a 6.7 to 8.2 cm push back and random yaw and roll targets of ±7° (scaled to our metres and radians). Keep 60 % in ADS. Add a camera roll kick that builds over a burst. Data in the FEEL table, not code. | M |
| C25-3b | **Run and sprint poses.** Add a low-ready run pose (muzzle down-left, about 35° cant) and replace the canted sprint pose with port arms (muzzle up about 60°, right side). Poses as data. | M |
| C25-3c | **Support hand stays on the gun.** Fix the left-hand IK so the hand stays on the handguard at hip, in walk and in recoil (it floats today). | S |
| C25-3d | **Reticle lag in ADS walk.** The reticle trails the sight by a few pixels during walk and turns. | S |
| C25-4 | **Muzzle flash, V4R style.** Retire the star rosette for the rifle family. Use a small, short white-yellow core (about half today's size, 1 to 2 frames), a stronger light pulse on the gun and nearby walls, and a few side jets. | M |
| C25-4b | **Spark streaks ("bullet trails").** A fan of 20 to 40 stretched streak particles per shot from the muzzle and the impact point, 0.3 to 1 m long, 3 to 8 frames. Owner decision 5 Dec 2026: follow V4R, so streaks, not classic tracers. | M |
| C25-5 | **Muzzle smoke.** Spawn at the muzzle, not 0.9 m ahead of the eye. Core opacity about 0.6 to 0.7, 3 to 5 puffs per shot, rise and billow, stack over a burst, fade by about 1.5 s. Pool sized for a 30-round burst. Impact puffs denser too. | M |
| C25-6 | **Tracers.** Dropped by the owner on 5 Dec 2026 in favour of the V4R streaks (C25-4b). At most, leave the existing random player tracer as is. | - |
| C22-6 | **Lens mask and motion blur.** Optional hard circular mask with black corners and a thin blue rim, plus camera-turn motion blur (setting; off with reduced motion). | M |
| C25-1b | **F12 tuning panel in the range.** Our own live panel to toggle walk, run, sprint, aim and recoil previews and edit pose and recoil values per weapon, for the shooting-range thread. | M |

Order: C25-5 and C25-4b first (the biggest visual gain), then C25-3a and C25-3b, then C25-4, C22-6, C25-3c and C25-3d.

## Capture caveat for tests

Weapons and arms are skinned meshes, and their bones only update when `renderer.info.render.frame` changes. Stepping with
`matchTick` plus `renderFrame` (as `tools/dev/efc/test-lens.mjs` does) renders a stale hip pose with no arms. Call
`renderer.info.reset(); renderer.info.render.frame++` before each captured render, and call `updateFx(dt)` per tick for
particles. The "full aim" tile in test-lens is probably affected.

## 4. C25-7 FX drill, 5 December 2026 evening

Owner priority (Sheepdog, 4 Dec): smoke puffs, bullet trails and muzzle flashes at 90 % or more likeness to V4R. The demo PC was
offline, so the drill compares against the V4R frames of the 5 Dec contact sheet (kept outside the repo). New rig:
`node tools/dev/efc/v4r-fx-drill.mjs [outDir]` renders hip fire with the M16 at the range's long wall (a dark panel over it to match
the demo's dark concrete) in the reference beats: shot frame, mid burst (6 rounds), long burst (15), 0.5 s after.

Changes (`67-efc-shot-fx.js`, `70-efc-flash.js`, data in `EFC_SHOTFX.spark`, `EFC_SHOTFX.smoke`, `EFC_FLASH.tint`):
- **Streaks to embers.** The white starburst at the muzzle became short, thin orange-gold embers (18 to 32 per shot) that fade in
  as they leave the muzzle, fly 8 to 28 m/s forward and to one side, and live 0.2 to 0.5 s, so they scatter over the wall
  like V4R's. Side jets and impact sparks use the same embers. The owner's white-hot trail per shot stays.
- **Smoke as lit billows.** Own particle pool with a shaded billow texture (bright tops, grey undersides, lumpy edges), spawned on
  the muzzle, rising and drifting; fainter while aiming. Density stays at the owner's 60 % fainter setting (`smokeK` 0.4,
  reconfirmed by the owner on 5 Dec evening), so it is lighter than V4R's on purpose.
- **Warm flash.** Rosette tinted orange-gold and a warmer wall pulse, instead of white.

Rough likeness after the change (eyeballed side by side): sparks about 80 %, flash about 70 % (V4R's is a soft glow, ours still a
small rosette), smoke shape about 75 % (density lower by owner choice). The rest of the gap is the hip pose and framing (animation).
