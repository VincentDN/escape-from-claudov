# Plan: C25 V4R shooting drill, the base reference for animation and shot effects

Written 5 December 2026 (Claude) from the owner's note of 4 December 2026 ("CLAUDOV-BODYCAM V4R shooting drill (Update 04-12)"),
which the owner asked to add to this roadmap. **Plan only.** Cards are for Sol or Astra, one branch per card, with the working
rules of `docs/CODEX-SOL-TASKS.md`.

## The owner's note

> We have an UE4 engine demo with great bodycam-style movement at C:\Games\bkitV4Rdemo. You could play this to get a feel of
> proper animations, run a simulated drill to compare motion to motion between V4R and Claudov. In fact, I prefer this more
> arcadey movement than to actual bodycam - make V4R drill our base reference for the animation system in CLAUDOV.
>
> The end goal is to achieve the exact same animation style as V4R, so the final animation of a drill is 90% or more similar
> to the V4R demo.
>
> Additionally, recreate the smoke puffs, bullet trails and muzzle flashes - these are very good and we need to achieve a
> similar 90% similarity in CLAUDOV.
>
> Copy the animation and screen style only, do not copy the weapons, sounds, etc.

## What this changes

- **C23 Animation feel** now takes the V4R drill as its **base reference**. The owner prefers V4R's more arcade movement to
  real bodycam footage. The annotated bodycam frame review stays as secondary input; where the two disagree, V4R wins.
- **New visual work:** smoke puffs, bullet trails (tracers) and muzzle flashes, matched to V4R's look.
- **Target:** a side-by-side drill scores 90 % or more similar to V4R, for motion and for the shot effects (measured as in
  section 2).

## Rules

- **Style, not assets.** Match timing, motion curves, camera behaviour and the look of the effects. Do not extract, rip,
  trace or import anything from the demo: no meshes, animations, textures, particles, shaders, weapons or sounds. Every pose
  is authored by us as data, every effect is our own shader and particle code. This keeps the `AGENTS.md` original-content
  rule and `NOTICE.md`.
- Weapons, sounds and HUD stay ours (C13, C19, C21, C15).
- Fits on top of C22 (bodycam lens): effects render inside the lens pass, the HUD after it.
- Reduced motion turns off camera sway; poses and effects still play.

## 0. Owner step: record the reference drill

The demo is on the owner's PC (`C:\Games\bkitV4Rdemo`); a cloud agent cannot run it. The owner records it once, or a
Remote Control session on that PC does, with the same fixed drill each time:

1. Stand still, raise to aim, fire 5 single shots at a wall about 10 m away, lower.
2. Fire a 2 to 3 second burst on full auto.
3. Walk forward 5 s, then sprint 5 s, stop hard.
4. Turn fast 180° left and right, aiming and from the hip.
5. Reload, empty and tactical.
6. Crouch, fire 5 shots, stand.

Capture at 60 fps, 1080p, same field of view each run, into `inbound/v4r-drill/` (local only, **not committed**: it is a
third party's footage). Commit only our measurements (section 2), not the video.

## 1. Cards

| Card | Work | Size |
| --- | --- | --- |
| C25-1 | **Drill route in Claudov.** `#drill` loads the beta map at a fixed spot and plays the same six steps from a scripted input track, so every run is identical and can be captured the same way as the reference. | M |
| C25-2 | **Measure the reference.** From the owner's capture, a frame-by-frame sheet in `docs/v4r-drill/measurements.md`: time to aim, recoil kick and recovery curve, camera bob amplitude and rate per gait, sway lag on turns, stop overshoot, reload phase timings, flash size and duration, smoke puff size, rise and fade time, tracer length, width and speed. Numbers only. | M |
| C25-3 | **Animation pass.** Tune or author our poses and camera curves (C23 cards) to the C25-2 numbers. One branch per area: aim and recoil, gait bob and sway, turns and stops, reloads, crouch. | L |
| C25-4 | **Muzzle flash.** Our own flash: shape, size, duration and light pulse matched to C25-2, per weapon family. | M |
| C25-5 | **Smoke puffs.** Our own particles at the muzzle and on impacts: size, drift, rise and fade matched to C25-2, with a budget for full auto. | M |
| C25-6 | **Bullet trails.** Our own tracer streaks: length, width, brightness and speed matched to C25-2, visible in first person and from other players. | M |
| C25-7 | **Score it.** Capture the `#drill` run like the reference and fill `docs/v4r-drill/score.md`: each measured value within 10 % of V4R counts as matched; target 90 % of values matched, plus the owner's side-by-side verdict. Repeat C25-3 to C25-6 on what misses. | S, repeated |

Order: C25-1 and C25-2 first (C25-2 waits on the owner's capture), then C25-3 with C23, then C25-4 to C25-6, then C25-7.
