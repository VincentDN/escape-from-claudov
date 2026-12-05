# C28 Shooting range (owner, 5 December 2026)

> "On the V4R drill, I would like you to rebuild a shooting range with all weapons on a table almost identical to the layout of V4R,
> available from main menu. This will be good as an animation test level." (Vincent, 5 Dec 2026)

Reference: the range of the owner's UE4 V4R bodycam demo, captured on 5 Dec 2026 by the V4R drill thread (layout notes and frames in
the project files, `v4r-range/`; the frames are the demo's own render and stay out of this repository). We copy the layout only. The
geometry, text, materials and HUD are our own.

## C28-1 The range (done, 5 Dec 2026)

`src/efc/66-efc-range.js`, route `#range`, main menu entry **Shooting range** under Settings.

- Open-roof concrete enclosure 13 m wide, 49 m long, walls 4.6 m, hard daylight. Glossy rust-red epoxy floor, yellow edge stripes and
  kickplates.
- The weapon table runs along the left long wall: grey steel tool cabinets (3 m each, 0.9 m high, 1 m deep, drawers on the front),
  as many as the weapons need (12 at the time of writing: 34 weapons). Every weapon in `WEAPONS` lies flat on its side, muzzle to the
  wall: pistols two deep at the spawn end, then SMGs, rifles, shotguns and marksman rifles, long guns angled to fit the top.
- Range rules above the table (now projected Yantis text, C28-5). Cardboard boxes past the end of the table.
- Firing line at 20 m from the spawn end: steel booth frames with shelves and partitions, the end booth on the right open to walk
  downrange. A raised steel platform with a ramp and a rail on the right before the line.
- Downrange: steel plates at 7, 12 and 20 m, tall plates at 15 m, a berm at the foot of the bare far wall (26 m from the line).
- The player spawns 2.7 m in front of the pistols, facing the table, as in the reference.
- Look at a weapon within 2.6 m: it lights up and **F Take NAME** shows under the crosshair. F puts a fresh weapon in the primary slot
  (pistols: sidearm) and in hand. Reserves are topped up twice a second: ammunition never runs out.
- Technically a raid on map `range` (registered only on the `#range` route) with no Wardens, Scavengers, extracts or containers,
  a day on the clock and the free kit, as the art lab: the stored loadout never goes in and nothing reaches the stash. Leaving the
  match (pause menu) reloads the main menu.
- Test: `tools/dev/efc/test-range.mjs` (boots the route, checks every weapon rests on the top, takes every weapon with F, ammo, saved
  settings untouched, three screenshots).

## C28-2 Animation debug panel (done, 5 Dec 2026)

`src/efc/66-efc-range-debug.js`. F12 (or the chip at the top right) opens it and frees the mouse; the previews keep running while
the panel is open. Our own version of the V4R range's debug menu:

- Previews: Start / Stop movement loop (2.4 s forward, 2.4 s back; sprint goes forward and runs back), Walk (half stick), Run, Sprint,
  Aim (held), Recoil (the viewmodel kick only at the weapon's rate of fire: no shot, flash or sound), Recoil with effects (real shots,
  magazine kept full).
- Live values of the held weapon: recoil (v, h, kick, rot, adsTime, adsFov) and feel (kick, rot, roll, shake, punch, fov, flash,
  smoke, spark); the hip pose of its family; the V4R sprint and low-ready poses and their timings; the engine sprint pose; the V4R
  recoil springs. Edits apply at once, are saved in localStorage (`efc_range_tune_v1`, weapon values per weapon id) and come back
  each time the range opens. Copy JSON copies every value; Reset puts the game's values back. The saved edits only apply on the range.
- Test: the panel part of `tools/dev/efc/test-range.mjs`.

## C28-3 Grenades and knives on the table (done, 5 Dec 2026)

At the spawn end, before the pistols: two each of frag, flashbang, smoke and throwing knife (the engine's hand models), and the combat
knife. F on a grenade makes it the grenade type (G throws it; three, always refilled); F on the combat knife puts it in hand.

## C28-5 Yantis wall text (owner, 5 Dec 2026, after the sheepdog note on Deathloop-style text on walls; done the same day)

`src/efc/66-efc-range-script.js`. The range rules above the table are projected: warm light with bloom, a soft pool on the wall and
the table, a faint beam from a projector on the opposite wall, a slow wobble and a flicker. Huge painted letters on the other walls:
THEY HAVE TAKEN YOUR LAND (right long wall) and YANTIS IS YOUR HOME (far wall, red). All of it reads in the Yantis script and decodes
to English letter by letter, with a short scramble, while the player looks straight at it (centre ray, within 45 m), and goes back
when they look away. Letters are brush strokes traced through the cells of our own EFC OSD and EFC Yantis pixel glyph tables
(tools/build_osd_fonts.py), so the two scripts share one hand.

## C28-6 Combat room and movement room (owner, 5 Dec 2026; done the same day)

Two rooms of equal size (13.75 x 18 m) behind the range's back wall, entered through doorways beside the weapon table
(`src/efc/66-efc-range-rooms.js`).

- **Combat room (west).** One Warden post (`efc.guards`, 3 to 4 Wardens) placed in the room; every other bot is switched off on the range.
  They move, take cover and shoot like in a raid, but the range's damage filter gives 0 for the player, grenades are off, and every tick
  pushes them back inside the room. They never respawn on their own. Cover: low walls (1.1 m), pillars and walls (2.2 to 3 m), crates, and
  a baffle inside the door so nothing shoots out onto the range. A red button on each side of the door (look at it, press F) brings every
  Warden back alive at fixed spots deep in the room.
- **Movement room (east).** Vault walls 0.5, 0.8, 1.0, 1.2 m; mount blocks 1.0, 1.4, 1.8, 2.2 m; a wall with a window (0.9 to 2.0 m);
  a 2.4 m platform with a ramp and rail; crates and steel plates to shoot from up high. Height labels are painted on each prop.
  Nothing moves yet: it is set up for vault and mount tests once those moves come back (C24).
- **Prompts.** Painted signs over each door, "RED BUTTON: RESET ENEMIES" by the button, and a projected Yantis prompt on each room's side
  wall that decodes to English when looked at (C28-5).
- **Test.** `tools/dev/efc/test-range.mjs`: the Wardens shoot the player (hits counted, health stays 100), stay in the room, the reset
  brings all of them back; the room views are in the screenshots.

## C28-7 Hideout ambience (owner, 5 Dec 2026; done the same day)

The harbour water bed (`amb_embruns`) and the synthesised wind are gone from the range. In their place, the Partisan Project hideout
bed (`src/efc/66-efc-range-hideout.js`): a large-room tone, distant walla and a lamp hum looped, and a squelch, radio call, squelch every
7 to 20 s, band-limited and panned across the building. 15 CC0 Freesound recordings from Partisan's warehouse set, converted to
`assets/music/range-hideout-*.ogg` (2.3 MB) and credited per file in `assets/music/credits.json` and NOTICE.md item 5. Levels sit under
the anthem radio. The test checks no sound pack, no wind, three beds playing and a radio call.

## Open

- ~~C28-4 Steel that answers~~ **done 5 Dec 2026** (`src/efc/66-efc-range-steel.js`, test `test-range-steel.mjs`): each plate is its own mesh hinged at its bottom edge, a hit knocks it back (more for big rounds) and it rocks back on a damped spring; it rings with five synthetic plate modes (lower for bigger plates), delayed by distance; a white hit marker flashes at the hit point for 0.35 s. Hook: `impactFx` in src/04-fx.js.
