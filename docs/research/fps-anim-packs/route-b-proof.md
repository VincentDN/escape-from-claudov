# Route B proof: a bought clip on Claudov's procedural arms (6 Dec 2026)

Question: can first-person clips from a pack drive Claudov's code-built arms (`src/06f-hands.js`) and guns, so we keep our models
and our spring recoil? Tested before buying Infima's pack, on a free CC BY clip.

**Result: yes, the route works.** A third-party AK-47 empty reload plays on our own arms and AK-47: the left hand rocks the
magazine out, drops it, rocks a new one in, and the right hand goes over the top to the charging handle. Hands stay on the
pistol grip and handguard when they are meant to.

![Clip frames on our arms](../../../outbound/wip-images/2026-12-06_113253-fpclip-frames.png)
![Clip vs engine reload](../../../outbound/wip-images/2026-12-06_113253-fpclip-vs-engine.png)

## Source and credit

"Ak47" by kursat_sokmen (https://skfb.ly/6UEL9), licensed under CC BY 4.0, taken from the MIT example repo
https://github.com/mohsenheydari/three-fps (Sketchfab itself is blocked from the agent container). Arms and gun on one Blender
metarig, 72 bones, clips `fire`, `idle`, `reload_empty` at 24 fps. The GLB and the baked data stay in `/anim-source/fpclip/`
(gitignored). Only our own renders are committed.

## How to run

```
THREE_NM=<node_modules/three> node tools/dev/anim/fpclip-bake.mjs anim-source/fpclip/ak47.glb anim-source/fpclip/ak47-baked.json rigify
python3 build.py && node tools/dev/anim/fpclip-proof.mjs anim-source/fpclip/ak47-baked.json reload_empty out.png
```

## What is proven, what is not

| Step | Status |
|---|---|
| Read a glTF arms rig and bake per frame: wrist and hand frame, finger flex, magazine bone, gun bone, in gun space, scaled to metres | Proven (`fpclip-bake.mjs`) |
| Our IK arms follow the baked hands (wrist limits and elbow search still apply) | Proven |
| Fingers from the clip | Proven for the four fingers. Thumb keeps our grip pose (not mapped yet) |
| Magazine follows the clip's magazine bone in our gun's frame | Proven |
| Gun's own motion (tilt during the reload) | Proven, about our magazine well |
| Contact: hands land on our grip and handguard although the two AKs and hands differ | Proven with a correction that fades out 3 to 12 cm from the grip |
| Map from the clip's gun axes to ours | Must be set per rig (barrel and top axes). Fitting it from the hand alone was 45 degrees off |
| Framing: the clip's camera sees hands higher than ours, so the support hand left the screen | Fixed by a hand-tuned lift while the hand is off the gun. Needs tuning per clip |
| Finger contact on the magazine, charging handle and bolt parts, the fire clip, blending in and out of engine actions, sealing the data | Not done |
| Unreal-exported FBX (Infima) through our converter, and the `ue5` bone map in the baker | Not tested (map drafted, gun axes guessed) |

## Cost to do this with Infima's assault rifle pack (estimate)

About 6 to 9 working sessions for the M4 at shipping quality: FBX to GLB for Unreal exports and the ue5 bone map (1 to 2),
joining arms clips with the separate weapon clips (bolt, charging handle, magazine) (1), a real runtime module with an engine
hook in `placeHands`, clip choice per action (reload, mag check, inspect, aim) and blends (2 to 3), sealing the baked data like
`anim-sealed.enc` (0.5), per-clip framing and contact tuning plus thumb mapping (1 to 2). AK, MP5 could reuse the rifle motion
with per-gun tuning (about 1 each, at lower fidelity). StG 44 and Bren need their own clips.
