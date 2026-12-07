# Sights that hit where they point, effects on the barrel tip, visible tracers (C38)

Owner, 7 December 2026, after approving the seven low-poly test rifles: "their iron sights don't properly line up with where your
shot will land, and the sparks and fire effects don't line up with the barrel tip as well. This is an issue with many guns, and will
need a broader rework. Prepare a detailed plan, and in that plan add nicely visible tracers to bullets."

Card BD-27 in the [burndown roadmap](2026-12-06-burndown-roadmap.md). This file is the plan only; nothing here is built yet.

## 1. What happens today (traced and measured 7 Dec)

### 1.1 Where a shot goes

`ctlFire` (src/07c-controller.js): for the player, the shot starts at the **camera** and goes along the camera's forward direction
(`camFwd`, which already carries the recoil punch and shake), inside a spread cone: `lerp(spread[hip], spread[ads], ads)`, plus
`moveSpread` while moving, plus the burst **bloom** (up to 0.03 rad, kept at 40 % in aim), plus 0.05 rad in the air. The gun model
plays no part: a shot lands on the screen centre, give or take the cone.

### 1.2 Where the sights are

The viewmodel is drawn in its own scene with its own camera (`vmScene`, `vmCamera`, fixed, field of view 50° or the gun's `vmFov`).
In aim, `updateViewmodel` (src/06-weapons.js) moves the gun so that the point `(sightX, sightY, adsZ)` of its model sits on the eye.
The sight line is therefore at the screen centre only if two things are true:

1. **`sightY`, `sightX` and the model's tilt match the real rear sight and front post of the mesh.** Each value is typed by hand per
   gun (EFC_PARTISAN_SIGHTS, the native models, EFC_GLBGUNS). Nothing checks them against the drawn sights.
2. **No rotation is left on the gun.** Recoil (`R.rx`, `R.ry`, `R.rz`), mouse-look sway (`SL.pitch`, `SL.yaw` times `adsKeep`),
   breathing and landing keep turning the gun about its own origin in aim, so the sight line swings off the centre while the bullet
   still goes to the centre.

Measured (tools in §6), aimed sight picture of 17 guns at 1080p, white background, gun at rest
([contact sheet](../weapons/2026-12-07-aimed-sight-picture.jpg)):

| Gun | What the eye sees | Error |
| --- | --- | --- |
| M4A1, SCAR-H, FAMAS (generic ring irons) | post tip on the centre, ring centred about 10 px **above** it | ring off |
| MP5 | ring and post centred | fine |
| AK-47, StG 44, PP-19-01 | the rear-sight block hides the front post; its top edge is on the centre | eye too low behind the notch |
| AK-15K | post tip about 18 px **above** the centre | sight line too low |
| RPK | post on the centre | fine |
| RPK Custom (red dot) | dot near the centre, tube large | check the dot |
| vz. 58 (A), vz. 58 (B) | post on the centre | fine |
| IMBEL IA2 | post inside the aperture, on the centre | fine |
| M4A1 Carbine, G3 Modernized, BREN, Honey Badger | rear aperture **30 to 70 px above** the centre, post not inside it | rear sight height wrong by 6 to 14 mm, eye too close |

In motion, with the sights right at rest, six recoil kicks in aim move the sight line 1 to 4 px (960x540, so 2 to 8 px at 1080p)
off the centre, and mouse sway adds more. A front post is about 6 to 10 px wide at 1080p, so both errors are visible.

### 1.3 Where the muzzle flash, smoke and sparks start

The player's flash, smoke, ember fan and "bold trail" (src/efc/67-efc-shot-fx.js, `efcFlashWorld`) all start at a **fixed point**:
0.7 m in front of the camera, plus 0.12 m right and 0.09 m down at the hip, on the centre in aim. It is the same for every gun.
The real barrel tip is elsewhere, and differs per gun (960x540, pixels from the centre):

| | Barrel tip in the viewmodel | Effects spawn at |
| --- | --- | --- |
| Hip, range over 11 guns | x 20 to 72, y 29 to 74 | x 77, y 58 |
| Aim, range over 11 guns | x 0, y 26 to 67 below the centre | the centre |

So in aim the fire comes out of the front sight, not the muzzle, and at the hip it floats beside short guns. Two more reasons it
cannot match by moving the point: the viewmodel has its own field of view (the world point that looks like the muzzle depends on
the view's field of view and aim zoom), and the viewmodel moves (recoil, sway, reloads) while the fixed point does not.

Bots and other players use `ent.model.muzzleLocal` on their third-person gun, which is per model and roughly right; it has not been
checked for the Partisan rifles, the native guns or the new file guns.

### 1.4 Tracers today

`FX.tracers` (src/04-fx.js) draws a short additive streak from the muzzle to the impact. Bots fire one 60 % of the time, the player
25 % of single shots. In raids C25 added one 0.09 s white-hot "trail" per player shot; on 5 Dec the owner chose V4R's spark streaks
as the bullet read and "no new tracers". This plan reverses that on the owner's request of 7 Dec.

## 2. Goals and rules

- **G1 Point of aim = point of impact in aim.** With the sights settled, the post tip (or the dot) is on the shot's line to within
  **1 px at 1080p** (about 0.05°), for every gun with irons or an optic, at rest and between shots.
- **G2 The sights tell the truth in motion.** While the gun sways or kicks in aim, the shot follows the sights, so a player who
  fires mid-sway hits where the post was, not where an invisible crosshair was.
- **G3 Effects come out of the barrel.** Flash, smoke, embers and tracer start at the real muzzle of the gun in hand (first person),
  of the third-person gun (others), and of a fitted suppressor or brake, within 1 px of the drawn tip at the moment of the shot.
- **G4 Tracers that read.** A visible, pleasing tracer on tracer rounds, first and third person, without a frame-time cost worth
  measuring.
- **Rules kept:** host authority (the host still decides hits; tracers are visual and replicated as shot events already are),
  bodycam look (tracers go through the lens and grain like everything else), no crosshair, desktop only, audio muted in checks.

## 3. The work

### 3.1 S1 Sight calibration, measured from the drawn sights (fixes G1 at rest)

A tool and a table replace hand-typed sight numbers.

1. **`tools/dev/efc/sight-calibrate.mjs <ids|all>`**: for each gun, settle aim headless at 1920x1080 on a flat white background
   (as `gun-fps-render.mjs` does), with breathing, sway and recoil off. Render a second pass with the sight parts in a flat ID colour
   (rear sight, front post or dot), found by the gun's sight description (below). From the pixels find:
   - the **front post tip** (top centre of the post's silhouette) or the **dot centre**;
   - the **rear aperture centre** (centre of the hole in the ring) or the **notch centre** (middle of the notch, at its shoulders).
2. Solve for the three numbers that put both on the screen centre: **`sightY`** and **`sightX`** (moves the eye onto the rear
   centre), and a small **tilt** about the rear sight (brings the post tip onto the same line, the `efcPartisanTilt` idea, generalised).
   Check the eye distance **`adsZ`**: the rear aperture should fill 6 to 12 % of the screen height (a ghost ring) and the notch should
   not hide the post (the AK-47, StG 44 and PP-19-01 case: raise the eye to the notch shoulders or move it back).
3. Write the result to **`EFC_SIGHT_CAL`** (new `src/efc/18e-efc-sight-cal.js`, generated, one line per gun and per optic:
   `{ y, x, tilt, adsZ, at: 'YYYY-MM-DD' }`), applied after each model's build, before attachments. Hand numbers stay as the
   fallback for guns not yet calibrated.
4. **Sight description per gun**: which meshes (or triangles in a box) are the rear sight and the front post. The file guns name them
   in EFC_GLBGUNS; the native guns tag their sight parts (`part(..., { sight: 'rear' | 'front' })`); the Partisan rifles get a box per
   model in EFC_PARTISAN_SIGHTS. Generic ring irons (`ironRing`) and every optic (red dot, holo, ACOG, scopes) already know their own
   centre: the tool checks them too.
5. The tool also writes a contact sheet (sight picture before and after per gun, crosshair overlay) for the owner's review.

Order: the guns that are visibly wrong first (M4A1 Carbine, G3 Modernized, BREN, Honey Badger, AK-15K, M4A1, SCAR-H, FAMAS,
AK-47, StG 44, PP-19-01), then every other gun and every optic on every gun that takes one.

### 3.2 S2 The shot follows the sights (fixes G2)

Today the gun moves and the bullet doesn't. Two options; **recommended: A**.

- **A. Shots along the sight line in aim, along the barrel at the hip (weapon-forward aim).** At the moment of the shot, take the
  gun's sight line in the viewmodel (eye point to post tip, both in `vmCamera` space), turn it into a world direction with the world
  camera's orientation, and fire along it from the camera. Between hip and aim blend from the hip direction to the sight line by the
  aim amount. At the hip use the camera direction as now (hip fire stays centre-weighted; there is no crosshair anyway), or optionally
  the barrel axis for a "point shooting" feel later. Spread, bloom and moveSpread stay as cones **around the sight line**.
  Result: whatever moves the sights (sway, breathing, recoil, landing) moves the shot with them. This is how the realism pivot's
  bodycam shooters read.
- **B. Pin the sights to the centre in aim.** Rotate the aimed gun about the eye instead of its origin, and scale recoil and sway
  rotations so the sight line never leaves the centre; recoil shows only as camera punch. Simpler, but the gun feels glued to the
  screen and sway becomes invisible.

Also under S2:
- Recoil in aim: the gun's kick (`R.rx`, `R.z`) and the camera punch must agree in direction and recover together, so the post
  climbs and settles back on the target instead of the camera and the gun recovering at different rates.
- **Zeroing**: shots are hitscan from the eye with no drop; the sight line goes through the eye, so there is no parallax to zero.
  If bullet drop or travel time is added later (not planned), each gun gets a zero range (100 m for rifles, 50 m for SMGs) and the
  tilt from S1 is offset by the drop at that range.
- Host: the direction is computed by the shooter (as the camera direction is now) and sent in the shot event; the host's existing
  checks (distance, rate, cone limit) stay. No new trust.

### 3.3 S3 Effects from the real muzzle (fixes G3)

1. **One muzzle function**: `efcMuzzleWorld(ent, out)`.
   - First person: take the drawn muzzle (`info.muzzle`, or the end of a fitted suppressor or brake from `info.mount.muzzle` plus the
     attachment's length) in the viewmodel, project it with `vmCamera` to the screen, then find the world point on the same screen
     point with the world camera, at the same distance from the eye as the viewmodel muzzle (about 0.5 to 0.8 m). On screen it then
     sits exactly on the drawn tip, whatever the two fields of view and the aim zoom.
   - Third person: `ent.model.gun.localToWorld(muzzleLocal)` as now, with `muzzleLocal` taken from the same `info.muzzle` the
     viewmodel uses (one source per gun), so new guns are right without hand numbers.
2. Every effect uses it: `efcShotFx` (smoke, ember fan, trail), `efcFlashWorld` (light pulse, side jets), the engine's
   `muzzleWorldFx`, `FX.tracers`, shell ejection (`info.eject`, same mapping), the killcam's shot events and network shot events.
3. **The flash core in the viewmodel.** The brightest first frame of the flash (the star and core, 1 to 2 frames) is a small additive
   sprite parented to the viewmodel muzzle, so it rides on the barrel through recoil; smoke, embers and the light pulse are spawned in
   the world at the mapped point and stay there as the gun moves (as smoke really does). Depth: the world pass is drawn before the
   viewmodel, so world smoke near the muzzle can be hidden by the gun; spawn it 3 to 8 cm ahead of the tip.
4. **Direction**: embers and smoke push along the barrel axis (from the viewmodel, mapped like the point), not along the camera.
5. Suppressed guns: no flash core, a small grey puff only (as now, from the right point).

### 3.4 S4 Tracers (G4)

What the owner sees: a **bright, thin, glowing streak** that leaves the muzzle and reaches the target in a few frames, readable at
50 to 300 m in daylight and striking at dusk, with a soft halo, never a laser line.

1. **Which rounds**: a tracer every **4th round** for rifles and machine guns by default (`d.tracerEvery`, per gun: 3 for the RPK and
   other light machine guns, 5 for SMGs, 0 for pistols, shotguns and suppressed guns). Later a loot item (W-track ammo): "tracer
   magazine" makes every round one, and an option marks the last 3 rounds of a magazine as tracers (a low-ammo cue).
2. **Look** (first and third person, one system):
   - a head: a short **elongated glow** 0.6 to 1.2 m long, white-yellow core fading to the tracer colour at the tail, additive, HDR
     so the bloom of the bodycam lens catches it;
   - a soft **halo** 3 to 4 times the core width, 30 % opacity;
   - a faint **trail** behind it that fades over 0.15 s (the persistence of vision a camera sensor gives);
   - width kept at a constant **screen size** (1.5 to 3 px core at 1080p) with distance, so far tracers stay visible and near ones are
     not fat;
   - colour: **red-orange** for the Yantis militia and the player, **green** for the Wardens (both factions are ours, so the colour
     tells the player who fired, a cheap readability win).
3. **Motion**: drawn as a **visible projectile** from the mapped muzzle (S3) to the hit point at a visual speed of about **400 m/s**
   (a real 7.62 is 700 to 900 m/s, too fast to read at 60 fps; 400 shows it over 3 to 20 frames at range). The hit stays hitscan and
   instant; the tracer is only the picture. It burns out at the impact with a spark pop (reusing C25 impact streaks), or flies on
   **up to 600 m** and burns out in the air on a miss. Ricochet (optional, later): 20 % of hard-surface hits throw the tracer off at a
   random angle, dimming.
4. **First person**: the first 2 to 3 m of the tracer are hidden behind the viewmodel and the flash anyway; start drawing it 1.5 m out
   so it never looks like a laser from the eye. In aim it then rises out of the post and travels to the target: the best proof that
   S2 works.
5. **Third person / incoming**: tracers from others are drawn the same way. Tracers passing within 3 m of the player tie into the C27
   near-miss cue (whiz plus CRT edge hint), so incoming tracer fire is both seen and heard.
6. **Network and killcam**: no new message. The shot event already carries the muzzle and direction; the round number decides the
   tracer on every client (`(shotIndex % tracerEvery) === 0`, shot index already per entity).
7. **Cost**: one instanced mesh (2 quads per tracer: core and halo, camera-facing ribbons), pool of 128, no lights (an optional cheap
   point light only for the player's own tracer at dusk, off by default). Target under 0.1 ms per frame with 60 tracers in flight.
8. **Settings, Video**: "Tracers": on (default), off. The C25 white-hot "trail" per shot is retired (the tracer replaces it); the
   spark streaks stay.
9. Replaces `FX.tracers` for everyone; the killcam uses the same drawing.

### 3.5 S5 Audit of third-person muzzles and ejection

Walk every gun's third-person model: muzzle and ejection port positions from the same `info` the viewmodel uses (S3.1), a side sheet
per gun with both marked, and the bots' flash checked in a recorded clip of a Warden firing at the range.

## 4. Tests (all headless, muted)

- **test-sight-cal.mjs**: for every gun and every optic, settle aim and measure the post tip or dot against the centre from an ID
  render; fails above 1 px at 1080p. Runs in the GitHub checks (long run), plus a 5-gun quick subset locally.
- **test-shot-follows-sights.mjs**: aim, apply sway and three recoil kicks, fire; the shot's direction must pass within 0.05° of the
  drawn post at the moment of the shot (S2). At the hip the shot stays inside the cone around the camera direction.
- **test-muzzle-fx.mjs**: hip and aim, at rest and mid-recoil, for 10 guns plus one suppressor and one brake: the projected spawn
  point of the flash, smoke and tracer is within 1 px of the projected drawn tip.
- **test-tracers.mjs**: every 4th round of an M4 burst makes a tracer, none for a suppressed gun or a pistol; a tracer reaches a target
  at 100 m in 0.25 s, burns out at a wall, flies on and burns out on a miss; colours by side; the pool never grows; no NaN.
- Existing tests kept green: test-glbguns, test-partisan-rifles, test-rpk-custom, test-shotfx (C25), test-fire-modes, smoke.

## 5. Order of work and size

| Step | What | Size | Needs |
| --- | --- | --- | --- |
| 1 | S3 muzzle mapping and every effect on it (biggest visible win, no feel change) | M | none |
| 2 | S1 calibration tool, ID render, `EFC_SIGHT_CAL`, first 11 guns | M | none |
| 3 | S1 remaining guns and all optics | M | step 2 |
| 4 | S4 tracers (system, look, settings, colours) | M | step 1 (muzzle) |
| 5 | S2 shots along the sight line (option A) and matched recoil recovery | M | step 2 |
| 6 | S5 third-person audit | S | step 1 |
| 7 | Owner review: contact sheets (sight picture before and after, muzzle at hip and aim, tracer stills and a short muted clip), then tuning | S | all |

Steps 1, 2 and 4 can run in parallel (different files: shot FX, a new calibration file, a new tracer file). Step 5 touches
`ctlFire` and the viewmodel and goes after 2.

Files: new `src/efc/18e-efc-sight-cal.js` (generated table), `src/efc/67b-efc-muzzle.js` (muzzle mapping), `src/efc/67c-efc-tracers.js`
(tracers); edits to `src/efc/67-efc-shot-fx.js`, `src/efc/70-efc-flash.js`, `src/07c-controller.js` (shot direction and muzzle call),
`src/06-weapons.js` (aim pose: apply calibration, recoil in aim), `src/04-fx.js` (`FX.tracers` hands over), the gun builders for sight tags.

## 6. Evidence and tools used for this plan

- Aimed sight picture of 17 guns: [docs/weapons/2026-12-07-aimed-sight-picture.jpg](../weapons/2026-12-07-aimed-sight-picture.jpg)
  (red cross = screen centre = where the shot goes).
- Numbers in §1.2 and §1.3 come from two throwaway scripts run on beta ea2cc68 (settle aim with `updateViewmodel`, project the model's
  sight line and muzzle with `vmCamera`, project the engine's effect point with the world camera); S1 and the tests above turn them
  into kept tools.

## 7. Owner decisions

Decided by the owner on 7 December 2026 ("yes" to the three recommendations, then "approved do BD27 now"):
**D1 = A** (shots follow the sight line in aim), **D2** = every 4th round, red-orange for us and green for the Wardens,
**D3** = 400 m/s visual speed.

## 8. Build status

- S3 muzzle mapping: `src/efc/67b-efc-muzzle.js`; seams in `src/07c-controller.js` (`ctlShoot`), `src/08-player.js` (`playerShotFx`),
  `src/efc/67-efc-shot-fx.js`. Effects now within 0.01 px of the drawn tip at 1080p on 10 guns (were 23 to 138 px off).
- S4 tracers: `src/efc/67c-efc-tracers.js` patches the engine's `Tracers` class, so every caller uses them; seams in `src/07-bots.js`
  (`fireRay` passes the shooter) and `src/09c-net.js` (remote shots). Settings, Video: "Bullet tracers". The C25 per-shot white trail
  only comes back with tracers off.
- S1 calibration: `tools/dev/efc/sight-calibrate.mjs` (depth renders, ring apertures and notches) writes `src/efc/18e-efc-sight-cal-data.js`;
  `src/efc/18f-efc-sight-cal.js` applies it (seams in `src/06-weapons.js`: `vmEquip`, and the aim rotation in `updateViewmodel`).
  Guns the tool cannot measure keep their hand numbers; it prints them.
- S2: `efcAimDir` (18f), one seam in `ctlShoot`.
- Test: `tools/dev/efc/test-muzzle-tracers.mjs` (in run-all).

### Earlier list of choices

- **D1 Shot direction in aim**: A, shots follow the sight line (recommended), or B, sights pinned to the centre.
- **D2 Tracer rate and colours**: every 4th round, red-orange for us, green for the Wardens (recommended), or every round, or one colour.
- **D3 Tracer speed**: 400 m/s visual (recommended, readable) or real speed (700 to 900 m/s, barely seen).
