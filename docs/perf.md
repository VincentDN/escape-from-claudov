# Claudov performance capture

Serve the built game over HTTP and open `index.html#bench` in Chromium on the target laptop. Choose the desired window size first. Click **Run all qualities** and keep the tab visible. The capture starts with your configured quality and visits every quality once, including Auto. Allow at least seven and a half minutes for the five 90-second passes, plus map loading.

Send back the **Download JSON report** file and the laptop's GPU, power mode and browser version. The target is 60 frames per second at the intended gameplay settings on a mid-range laptop, equivalent to a 16.67 ms frame budget. Use the median and 1% low together to spot hitches.

The report includes CPU stages from the existing recorder, separate WebGL shadow and render measurements when supported, draw calls, triangles, and JavaScript heap endpoints. GPU values outside the timed shadow and render stages and unsupported browser counters appear as null. The separate shadow query runs only during the benchmark. A headless smoke can check route traversal and schema, but meaningful performance comparisons require the laptop.

## C7 part 1: the 5 and 6 Dec screen effects (6 Dec 2026)

Measured here without a real GPU with `node tools/dev/efc/perf-fx.mjs <label>` (headless Chromium, SwiftShader). CPU numbers are the
time each effect's `tick` listener takes per frame over 20 s of scripted firefight on Claudov (auto fire at 10 shots a second in 2 s
bursts, the camera turning at 6 rad/s so the lens blur and the compass work every frame). GPU numbers are the lens pass drawn alone
at 1920x1080; SwiftShader is a CPU rasteriser, so only the ratio to a plain full-screen copy means anything. The laptop `#bench` run
(above) is still the real check; part 2 starts from it.

| Effect | Measure | Before | After | Change |
| --- | --- | --- | --- | --- |
| Bodycam HUD (64) | CPU per frame while turning | 7.3 to 10.4 ms | 0.004 ms | compass sizes read once per resize, not every frame |
| Shot FX (67) | CPU per frame in a firefight | 0.026 to 0.032 ms | 0.011 ms | no arrays built per streak |
| Shot FX (67) | bytes sent to the GPU per frame | 109 KB | 30 KB (0 when nothing is alive) | only live streaks uploaded; idle pools skipped |
| Lens (62) | CPU per frame | 0.022 to 0.038 ms | 0.002 ms | one media query kept instead of two new ones per frame |
| Lens (62) | GPU, 1080p, vs a plain copy | 4.1x (6.0x in a fast turn) | 4.1x (5.7x) | black corners past the mask skip all taps |
| Slow-mo overlay (78) | repaints per second | 72 | 1.3 | scanlines move by transform (compositor), not background-position |
| Spaces (57) | CPU per frame | 0.011 ms | 0.002 ms | unchanged code; was slowed by the HUD's forced layouts |
| HDR (65) | CPU per frame | 0.005 to 0.007 ms | 0.0005 ms | unchanged code; same |
| Flash (70) | per shot only | | | no per-frame work; flash lights are pooled by the engine |
| Title screen | repaints per second, steady state | 0 | 0 | rise-in animations repaint only in the first 3 s |

All effects together: about 10.5 ms of CPU a frame before, 0.02 ms after. The bodycam compass was the only real offender: it wrote
the heading with `innerHTML` and then read `clientHeight` and `clientWidth`, which forced a full page layout every frame the camera
turned. In a real frame that is one extra layout per frame rather than the 7 to 10 ms of this loop, but it is the same kind of cost.

Left as they are, because the look is the owner's and the cost is in it:
- **Lens grain** is about 40 % of the lens pass (value noise, eight hashes a pixel); fringing is about 12 %. A cheaper hash or a
  noise texture was no faster under SwiftShader and would change the grain, so this waits for the laptop numbers. If the lens
  shows up there, a Video setting "Film grain" (on by default) is the clean way out.
- **Title grade** (`#efcIntroFrame` CSS filter): frames of the opening scene took about 25 to 45 % longer with the filter in a
  one-off check over HTTP (SwiftShader, 1280x720, 4 s each way, twice). The compositor redraws the filtered frame every frame. It is
  menu only, so it stays; baking the grade into the scene's own shaders would remove it, but blended surfaces would change.
