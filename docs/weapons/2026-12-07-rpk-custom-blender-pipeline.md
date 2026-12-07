# RPK Custom: the visual target for Blender and weapon work (7 Dec 2026)

Owner, 7 Dec 2026: "very good work, log this entire process as a visual target for our Blender MCP and weapon work". This page
records how the RPK Custom (`rpkc`, range table only) went from a blocky code-built model to a Blender-modelled one that matches
the owner's concept, and what every later gun should copy. Card: BD-24 (C35 FPS weapon rework); modding cards W1-W12 (BD-19).

![In game, side view](rpk-custom/2026-12-07-rpkc-side.jpg)

![In game, hip and aimed through the red dot](rpk-custom/2026-12-07-rpkc-fps.jpg)

![The furniture alone in Blender (Cycles), framed exactly like the concept for overlay checks](rpk-custom/2026-12-07-rpkc-blender-cycles.jpg)

## References (generated, so they live here; owner 7 Dec: "the ref images can be on repo too, they were generated")

The concept the model was matched to (owner, made in Magnific):

![Concept side view](rpk-custom/refs/2026-12-07-concept-side-owner.jpg)

The orthographic sheet generated from it (Nano Banana 2.1), the source of the octagonal handguard section and the top view:

![Ortho sheet](rpk-custom/refs/2026-12-07-magnific-ortho-sheet-nano-banana-2-1.jpg)

| 17 Sept painting, three-quarter (depth of the handguard, stock top) | Variant A (pinned stock) | Variant B | Variant C (outlined) |
|---|---|---|---|
| ![](rpk-custom/refs/2026-09-17-magnific-modernised-rpk-three-quarter.jpg) | ![](rpk-custom/refs/2026-12-07-magnific-variant-a-pinned-stock.jpg) | ![](rpk-custom/refs/2026-12-07-magnific-variant-b.jpg) | ![](rpk-custom/refs/2026-12-07-magnific-variant-c-outlined.jpg) |

The magazine floorplate detail the owner pointed out is visible at the bottom of the concept's magazine. The first reference,
a photo of a real rifle, is third-party: it stays out of this repo (project files `rpk-custom/` only).

## The look target

- **Silhouette first.** The gun has to match the concept when the two side views are laid on top of each other. Everything
  below serves that check.
- **Chunky furniture, thin steel.** The owner asked for the furniture to be bulked up 30 to 40% ("note the barrel to handguard
  ratio"). The handguard is 1.35x wide and 1.3x tall about the bore, and the barrel is unchanged, so it reads thin beside it.
  Stock, cheek riser, buttpad, hinge and grip are all 1.35x wide.
- **Two-tone.** Dark steel receiver and barrel; tan (FDE) furniture; tan-dark recesses; olive-bronze accents on knobs and
  turret caps; a lighter grey bolt carrier.
- **Real cuts, not painted ones.** The M-LOK slots, the almond cuts and the triangle lattice go through the handguard, which is
  hollow, so you see the barrel through it. The stock pockets are recessed, with a darker floor. Screws and knobs stand proud.
- **Rounded edges everywhere.** Every part is bevelled (1 to 7 mm). In flat game lighting a sharp box reads as "blocky and
  too basic" (the owner's verdict on the first pass).
- **Magazine:** tan, mostly opaque, waffle pockets, with a Magpul-style thick floorplate. The plate has a stepped shoulder, a
  squared front lip and a recessed panel with a dimple.
- **First-person arms:** the sleeves and cuffs are 1.3x thicker, tapering to 1.1x at the wrist (`76c-efc-fps-arms-bulk.js`),
  so the arms don't look spindly next to the bulked gun.

## How it went (four passes in one day)

| Pass | Method | Owner verdict |
|---|---|---|
| 1 | Code-built furniture from primitives on the Partisan RPK receiver | "blocky and too basic, match the shapes of this reference much more" |
| 2 | Code-built outlines traced off the concept ([z, y] point lists, fillets) | Still parametric: "you don't model by hand, right?" |
| 3 | Blender, headless in the cloud (bpy 5.3 via `pip install bpy`), from traced outlines plus a Magnific orthographic sheet | "good progress" |
| 4 | Bulked 1.3 to 1.35x, lighter bolt, Magpul floorplate, thicker FPS arms | "very good work" |

**The lesson:** primitives and parametric code cap the quality. Real modelling (booleans, bevels, curves) is what gets close to
a concept. Blender's Python module runs headless in a cloud session, so no desktop Blender or MCP bridge on the owner's PC
(Roci) is needed for this.

## The pipeline (repeat it for the next gun)

1. **References.** Use the owner's concept side view, plus Magnific creations. Search "our creations" first. Then generate one
   orthographic sheet (left, right, top, front, rear, cross-sections) from the concept with **Nano Banana 2.1**
   (`imagen-nano-banana-2-1`). The default model's provider blocked a weapon sheet; 2.1 worked. The sheet gave the handguard's
   octagonal section.
   - Generated images (the owner's and ours) may go in this repo: `docs/weapons/<gun>/refs/`, as here. Photos of real guns
     and other third-party images never do: they stay in the private project files and on the owner's PC in
     `PARTISAN PROJECT\1. PROJECT\Roadmap Images Unsorted`.
   - The Magnific CDN is blocked from the cloud. View images with `creations_read`; a Remote Control session on Roci can
     download them.
2. **Scale.** Pin the concept to the in-game receiver: metres per pixel and one anchor pixel. RPK: 0.00053 m/px; pixel (480, 415)
   is model (z 0.32, y 0.056).
3. **Trace.** `tools/blender/rpkc_trace.py` masks the tan parts by colour (OpenCV). It returns outlines and holes (round, thin or
   cut) as [z, y] metres in `rpkc-outlines.json` (derived numbers only).
   - Where the drawing's lines break the mask (the stock), close the mask (9 px) and take the outer contour.
   - Raw traces are noisy, so clean them before modelling. `soft()` rounds every corner with shapely buffers; `inset()` makes
     panels.
   - Where the concept is regular, rebuild the shapes cleanly at the traced places rather than trusting the trace: slots as
     stadiums, almonds as lenses, the lattice as inset filleted triangles.
4. **Model** (`tools/blender/rpkc_build.py`). Side-view parts are filled 2D curves extruded across x, with the curve bevel for
   rounded edges.
   - Weld each curve mesh (`remove_doubles`) before any boolean. If you skip this, the EXACT solver mangles the result.
   - Two-view parts: intersect the side extrusion with a front-section prism (the handguard's octagon). Hollow them with a
     difference, and cut every hole with one cutter object.
   - Screws, knobs and turrets are cylinders.
   - Join the parts by material role: one mesh per role (tan, tanDark, tanOptic, black, rubber, knob).
5. **Check the overlay.** Render a Cycles orthographic camera framed exactly like the concept (`ortho_scale = width_px * S`),
   with a transparent film. Lay it over the concept (`/tmp` overlay script: concept, plus the render at 60% alpha). Fix until
   the edges coincide.
6. **Export.** `assets/guns/rpkc.glb`: glTF with Y up and no textures; material names are the roles. `build.py` publishes it
   with a hash and lists it in the `efc-fppack` meta tag.
7. **Load in game.** In `18c-efc-rpk-custom.js`:
   - `efcRpkcGlbLoad` bakes each mesh into a geometry, adds it to the model group with our own materials per role, then calls
     `efcGlbGunReady`, which clears the caches and re-equips the gun.
   - The code-built parts stand in until the file arrives.
   - The functional parts stay as code: lens, red dot reticle, sight line, gas cover, brake, magazine (the reload animation
     builds it).
8. **Verify.**
   - `test-rpk-custom.mjs` waits for the file and checks every role loaded.
   - `gun-fps-render.mjs rpkc <dir> --side` gives hip, aim and side views, which the owner reviews against the concept.
   - Then run `build.py`, `check_decl.py` and `smoke.mjs`, merge to beta and check the deploy.

## Numbers and gotchas

- **Triangles:** 21.6k for the Blender furniture, plus the Partisan receiver's 10.7k. This is above the BD-24 budget of 3 to
  6k per gun. A decimate pass, or fewer bevel segments, is the next step if performance needs it.
- **GLB size:** about 530 KB, not quantised. The other GLB guns use `gltf-transform` quantize; do the same here if size matters.
- **Recolouring receiver parts:** the Partisan receiver's carrier is flush in its wall, so recolouring by box bled into the body
  (the owner caught it). Use a thin overlay plate in the part's outline instead.
- **Light colours in the side render:** under ACES the side render shows light colours very bright. Judge colours in the FPS
  views.
- **Headless renders:** they can frame the hands slightly differently from run to run. Compare like with like.

## Files

- **Repo:**
  - `tools/blender/rpkc_trace.py`, `rpkc-outlines.json`, `rpkc_build.py`
  - `assets/guns/rpkc.glb`
  - `src/efc/18c-efc-rpk-custom.js`, `src/efc/76c-efc-fps-arms-bulk.js`
  - `tools/dev/efc/gun-fps-render.mjs`, `test-rpk-custom.mjs`
- **References in the repo:** `docs/weapons/rpk-custom/refs/` (concept, ortho sheet, 17 Sept painting, three variants)
- **Project files (private), `rpk-custom/`:**
  - the comparison sheets of every pass
  - `rpkc.blend`
  - the Magnific ortho sheet and the 17 Sept three-quarter painting
