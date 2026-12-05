# Raid HUD

**Bodycam HUD** (C26, 5 Dec 2026) is on by default under **Settings → Game → Interface → Bodycam HUD in raids**. In a raid the only thing on screen is a small compass in thin monospace camera-overlay type, centred at the top (north is the map's -z axis). Holding **R** for a magazine check also shows a status line under the compass (weapon, ammunition type, health, raid time) and the grenades, until the check ends. Interaction and search prompts, healing and extraction bars, raid messages, chat, captions and the scope stay; the extracts list appears while the tactical map is open. Turn Bodycam HUD off to get the Minimal raid HUD below (or the full HUD). Code: `src/efc/64-efc-bodycam-hud.js`; test: `tools/dev/efc/test-bodycam-hud.mjs`; [screenshot during a magazine check](../outbound/wip-images/2026-12-05_083919-c26-bodycam-hud.png).

**Minimal raid HUD** is enabled by default under **Settings → Game → Interface**. It hides the weapon name, magazine pips, loaded rounds and reserve rounds. The raid still shows the crosshair, hit markers, damage direction, health and treatment, grenades, timer, squad status, minimap and interaction prompts. The extracts list appears when extraction is in progress or the tactical map is open. Disable Minimal raid HUD to restore the full display.

Tap the bound Reload key, **R** by default, to reload. Hold it for about 0.30 seconds to check the loaded ammunition. The player lifts a detachable magazine or looks into the action on a fixed magazine or tube. Release to put the weapon back into its ready position. Firing, aiming down sights, sprinting, switching weapons or opening an inventory panel interrupts the check.

**Magazine check readout** defaults to **Rough**. It uses fill descriptions such as *About half* and displays exact counts for small pistol magazines, the SKS and tube magazines. **Exact** shows the loaded round count for every check. The raid tracks a single loaded count per weapon. Reserve ammunition is available in the raid inventory, and other players see the check in third person.

| Rifle | Pistol | Pump shotgun |
| --- | --- | --- |
| ![Rifle magazine check](hud/mag-check-rifle.png) | ![Pistol magazine check](hud/mag-check-pistol.png) | ![Pump shotgun action check](hud/mag-check-pump.png) |
