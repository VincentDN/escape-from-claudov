# Brief: Claudov BODYCAM rebuild (owner, 3 December 2026)

The owner's full Discord brief "Claudov BODYCAM rebuild" of 3 December 2026, added to the roadmap on 5 December 2026 at the
owner's request, with the tasks it adds. The V4R drill that followed on 4 December is [C25](2026-12-05-v4r-shooting-drill.md);
the "Bodycam FPS kit" demo named below is the same V4R demo.

**Screenshots.** The five screenshots are third-party or AI images of uncertain rights and this repository is public, so they are
linked from the owner's private `vdn-internal` repository rather than copied here (you need to be signed in to GitHub as the owner
to open them). They are reference only: nothing in them ships.

## The brief, in full

> **11:25** Here is a sample AI screenshot that we want as strict visual target - recreate this art style as exactly as
> possible. Ignore the top-left GUI, but the central 'camera overlay' font style is good as GUI. I would like a small compass
> indicator there to be the only GUI the player sees unless they Check Mag (at which point they see an indication of ammo type,
> health, etc).
>
> Add Bodycam FPS kit to possible sources and engine ideas https://www.fab.com/listings/cc66e2c7-0a79-4436-a204-b6cdf9614960
> I have the demo locally, you could play it to ingest the animation feel information from screen.
>
> Screenshot 1, the strict visual target: [https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1125_4626_1_image.png](https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1125_4626_1_image.png)
> (sun-bleached desert alley, flat low-poly shapes, warm sand and cool shade, wide lens with dark vignette and edge fringing,
> gloved hands and rifle low in frame, round timer in small centred type at the top).
>
> **11:49** Screenshot 2: [https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1149_0734_1_image.png](https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1149_0734_1_image.png)
> (washed-out, overexposed courtyard through a very wide camera with chromatic fringing; a drone-style overlay in a thin
> monospaced face: FOV, tilt, battery voltages, speed, distance, a centre reticle and a small bottom gauge).
>
> **12:04** Screenshot 3: [https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1204_5736_1_image.png](https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1204_5736_1_image.png)
> (an operator selection screen titled "Bodycam": dark panel, thin red accents, helmeted operator with camera, skin cards).
>
> **12:06** https://youtu.be/HGfmtgoG2xc ingest these panic reload animations as well.
>
> **12:08** Add Gmod bodycam collection to our sources and references:
> https://steamcommunity.com/sharedfiles/filedetails/?id=3423515384
>
> **15:20** Screenshot 4: [https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1520_0654_1_v2_81f6a2fdf047435e8af8ef94480955d05091053_img_gif.png](https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1520_0654_1_v2_81f6a2fdf047435e8af8ef94480955d05091053_img_gif.png)
> (three characters running and keeping their balance, from a GAMEV write-up).
>
> **15:21** Grab the ragdoll physics examples and tipping features from this writeup and put them in roadmap.
> Screenshot 5: [https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1521_0307_1_image.png](https://github.com/VincentDN/vdn-internal/blob/main/inbound/discord/sheepdog-images/2026-12-03_1521_0307_1_image.png)
> (the write-up: characters driven by physics rather than pre-made animations; on damage that affects balance but does not
> disable movement, such as non-fatal gunshot wounds, shrapnel or knife wounds, they react like people subconsciously trying to
> stay balanced, or with muscle spasms from severe pain).
>
> A review file, `bodycam-review-2026-12-03-11-04.md`, was attached to the brief but was not mirrored (not an image). It is the
> frame review that C23 already builds on.

## Sources and references (style and feel only)

| Source | Use |
| --- | --- |
| Bodycam FPS kit (Fab listing above), demo on the owner's PC | Animation feel; the base reference through the C25 drill |
| Panic reload video (YouTube above) | Timing and hand behaviour of rushed reloads, for C23 and C25-3 |
| Gmod bodycam collection (Steam Workshop above) | Camera, lens and overlay ideas |
| GAMEV write-up (screenshots 4 and 5) | Balance-keeping hit reactions and tipping, for C27 |

Rule for all of them, as in C23 and C25: watch and measure, then author our own. No assets, animations, models, textures, fonts or
sounds are taken from any of them, and none of the screenshots ships.

## Tasks this adds

| Task | What | Size |
| --- | --- | --- |
| C22 (extended) | The bodycam lens matches screenshot 1: wide lens, dark soft vignette, edge fringing, warm bleached light. | as C22 |
| C26 | **Bodycam art style and overlay HUD.** (1) Art style matched as closely as possible to screenshot 1 (flat, clean shapes, warm sand and cool shade, bright exposure), set through the `#artlab` dials and our own textures. (2) The only HUD in raid is a small compass in a thin "camera overlay" type, centred at the top. (3) Check Mag (hold R, C15) additionally shows ammo type, health and the rest of the status. Updates `docs/hud.md`. Screenshots 2 and 3 are ideas for the overlay type and an operator screen, not targets. | medium |
| C27 | **Balance and tipping hit reactions.** Non-fatal hits (gunshot, shrapnel, knife) make a soldier stagger and fight to stay upright, or spasm, instead of playing a fixed flinch; hard enough hits tip them over. Built on our ragdoll (`src/06h-ragdoll.js`) as a partial, powered ragdoll blended with the authored poses, replicated from the host. | large |
| C23 / C25 | Panic reloads join the reload timings measured in C25-2 and tuned in C25-3. | in C25 |
