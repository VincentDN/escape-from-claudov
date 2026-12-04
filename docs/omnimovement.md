# C9a movement checkpoint

Development paused 3 December 2026 for omnimovement. See the [archived build](https://github.com/VincentDN/escape-from-claudov/blob/omnimovement-development-paused/PAUSED-OMNIMOVEMENT.md) and [realism pivot](plans/2026-12-03-realism-pivot.md).

In raids, hold Sprint while moving in any direction. The controller caps diagonal input at the same speed as cardinal input. Start a slide with the existing crouch or slide input while sprinting. The slide starts in the direction of current velocity and uses the existing steering, jump exit and wall stop.

Quickly release and press Sprint again while moving to start a tactical sprint. The boost lasts up to 0.82 seconds, with a 1.55-second cooldown between boosts. Releasing Sprint, aiming, or starting a slide ends the boost.

| From | Input or condition | To |
| --- | --- | --- |
| Jog | Hold Sprint and move | Sprint |
| Sprint | Release and press Sprint again within the tap window | Tactical sprint |
| Tactical sprint | Boost expires with Sprint held | Sprint |
| Sprint or tactical sprint | Start slide with enough momentum | Slide |
| Slide | Slide ends on the ground | Crouch |
| Slide | Jump | Airborne with slide momentum |
| Airborne while sprinting or tactical sprinting | Press Crouch | Dive (planned) |
| Grounded approach to an obstacle | Press Jump facing waist-high geometry with a reachable top | Mantle (planned) |
| Grounded approach to an obstacle | Press Jump facing waist-high geometry with a clear far side | Vault (planned) |
| Stand or crouch | Hold Crouch for 0.4 seconds | Prone (planned) |
| Prone | Turn the view until the look angle calls for rolling onto the back | Supine (planned) |
| Prone | Press the corresponding Lean key | Side (planned) |

The owner chose to keep Crouch during a grounded sprint as Slide and use Crouch during an airborne sprint for Dive in C9-2. Supine weapon pose and aiming are part of C9-8.

## C18 phase reporting

`efcOmniPhase(PL.ent)` reports the local raid player's movement and phase, seconds in that phase and direction in radians relative to the view at entry. A rightward launch is `+Math.PI / 2`. Dive direction stays fixed through impact and settle. The observer uses the raid tick to report the preceding controller step. Existing input handling, physics and movement speeds still use their current values.

`EFC_OMNI_TUNING` holds the C18 starting values and references the existing tactical sprint, air dive and prone settings. Use `EFC.cfg.omni = { dive: { impact: 0.2 } }` in the console to override the impact reporting duration. `efcOmniTune('dive', 'impact')` reads the override and leaves the defaults intact. The first card uses the table for slide and landing phase durations.

## Ground dive

By default, tap Crouch during a grounded sprint to slide or hold it for 0.18 seconds to dive in the movement direction. The dive anticipates for 0.08 seconds and uses the tuned travel and apex. The **Slide and dive** setting also offers **Tap dives, hold slides** and **Slide only**. Air dives retain their existing trigger. The hold gesture uses the keyboard Crouch binding.


## Dive landings

The game compares the launch direction with the view at contact. Forward dives land prone. Side dives spend 0.30 seconds on
the corresponding side before settling prone. A backward dive lands supine, with the view raised to at least 10 degrees and
the weapon across the chest. Jump and a fresh sprint input can stand the player up after the 0.12-second impact window when
there is room overhead. Hold and tap behaviour comes from the existing **Slide and dive** setting.

### During flight

In a raid dive, the view can turn all the way around while the body follows within 90 degrees of the launch heading. The weapon
can fire along the current aim with 1.5 times its normal airborne spread. Aiming moves at half speed, with 10 percent air steering.
Reload, magazine check, healing, and inventory access resume on landing.

### Chaining momentum

During a slide, press Crouch again and hold for 0.18 seconds to dive with the speed the slide had when you pressed it.
You can also jump from a slide and press Crouch in the air without holding Sprint. These chains and tactical sprint dives
target 5 metres on level ground and cap horizontal travel at 6 metres. Slower, late slides can travel less.

After the dive's impact, press Jump or release and press Sprint to begin a 0.35-second get-up. Holding a direction during
the rise carries you into a sprint. Low clearance keeps you down.

### Sprint direction

Forward sprint sets the reference speed. Forward diagonals move at 95 percent, sideways at 90 percent, and backward and
backward diagonals at 80 percent. Tactical sprint starts and stays active within 45 degrees of straight ahead. Slides
keep the incoming direction, including diagonal and backward approaches.

### First-person camera

The camera banks into slides and sideways dives, pitches up in backward dives, and dips before takeoff and at landing.
Slides add up to 4° FOV. Dive launch adds up to 6° and settles within 0.25 seconds. The camera offsets are visual.
The weapon keeps its aim while the camera moves.

The system reduced-motion setting disables these movement FOV effects, roll, and shake. Stance height changes immediately
and ADS keeps its own zoom. The first-person sheets show a [slide](omnimovement/camera-slide.jpg),
[side dive](omnimovement/camera-side.jpg), and [backward dive](omnimovement/camera-back.jpg).

### First-person weapon holds

Sprint cants the weapon to the right, tactical sprint raises the muzzle, and slide lowers the hold. Dive flight raises the
weapon before a brief landing dip that recovers into the regular prone, side or supine hold. Aiming blends back into
the usual sight alignment. The Simoun contact sheets cover the [AK-47](omnimovement/weapon-holds-ak47.jpg),
[L96](omnimovement/weapon-holds-l96.jpg) and [Remington 870](omnimovement/weapon-holds-rem870.jpg).

### Animation editor

Append `#omnilab` to the game URL to open the animation editor on Claudov. The left preview shows the full soldier and
the right preview shows the legs from the soldier's eye. Name a clip, choose a length and scrub to the time where you
want to add a key. The 31 channels include pelvis position, hips, torso and head rotations, ankle positions, foot
pitch and yaw, and knee poles. Mirror key reflects the selected pose and swaps the legs.

Export JSON copies the clip into the text field. Paste clip JSON there and select Import JSON to edit it again.
For a shipped clip, select its name in the library and save the exported JSON into `assets/anim/efc-omni-clips.json`
in the repository. The editor holds changes for the current session.

### Authored dive poses

Ground dives animate anticipation, takeoff and flight. Forward flight stretches the legs behind the torso, backward
flight rolls the body face up, and lateral flight leans into the selected side. On contact, each landing pose bends
and settles into its ground stance. The body blends across clip changes over 0.06 seconds. The weapon follows the
current aim through the normal hand solver.

The Claudov sheets show [all ten clips from the outside](omnimovement/dive-clips-third-person.jpg) and
[the landing poses from the first-person editor camera](omnimovement/dive-clips-legs.jpg). The preview uses the same
trousers and boots as the raid. Looking back along the prone body can show the open waist edge.

### Slides, sprints and traversal

The body uses authored poses for the beginning, middle and end of a slide, for tactical sprint, and for mantle and
vault. Side and backward sprints animate the legs while the upper body follows the normal aim solver. The stride cycle
advances with distance travelled. Each foot holds its world position during its ground-contact portion.

Rising from a prone or back stance plays the corresponding clip. The fast get-up uses its own shorter clip. Look for
the change from bracing on the ground into a step as the get-up completes. The [full-body contact sheet](omnimovement/movement-clips-third-person.jpg)
and [first-person legs sheet](omnimovement/movement-clips-legs.jpg) show the authored poses.

### Prone turns and rolls

Turn the view while prone to roll gradually onto a side and onto the back. The torso rolls underneath the weapon
while both legs sweep around it. The normal prone aim range still governs the weapon. The
[third-person sheet](omnimovement/prone-roll.jpg) shows both turn directions on Simoun.

### Online movement

Raid clients share the current move, phase, phase time and direction in protocol 16. The observer advances the last
received pose while waiting for the next snapshot. The two-client test covers all four cardinal dive directions,
their landings and a new dive after the observer missed the intervening standing snapshots.

### Dive hit volumes

During flight and impact, the game's hit spheres follow the solver's head, torso and leg joints. Warden aim
uses the same head and torso targets. The prone or back stance profile applies once the impact phase finishes.

### Movement sound

A slide plays one scrape. A dive plays the existing cloth take on launch and the surface landing cue at impact.
The [handling Foley shot list](handling-foley.md#movement-foley-to-record) describes dedicated cloth, body hit and roll
takes for a future recording pass.
