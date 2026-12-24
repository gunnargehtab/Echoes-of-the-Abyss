# Issue 2280, step 1: the Commune's growth zones

All twenty hulls of the navy and its eight yards in one finish, built to
[target.png](../target.png) and [target-yards.png](../target-yards.png)
([#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-communes-hull-finish--spec-2280)).

**The owner accepted it as built on 24 December 2026, on
[the GTX 1070's frames](#on-the-gtx-1070).** The same card drew
[the promotion run](#the-promotion-run). A software rasteriser drew every other frame here
(SwiftShader, the live client): those guided the build.

Both sides of each pair stand on `main` at `b06e551a3`, so only the Commune differs.

## Beside the target

![The Corvette at the target's camera: the target above, the built hull below](target-beside-built.jpg)

![The Bastion and the Foundry at theirs: the target above, the built yards below](yards-beside-target.jpg)

The same cameras, water and light. What differs, each on purpose:

- **One sheet and not two.** The mock-up drew its zones and its leaves on a sheet each. The
  navy's one sheet holds both now, 256 texels by 1,024, for the memory of the square one it was.
- **A nose is ringed to its point, and a dome is banded all the way over.** The mock-up laid a
  blunt end flat, which showed as a patch with a hard edge round it. A dome's waves are as broad
  as its zones, where the frame's were teeth. Its zones follow one another the way the frame's do,
  fore and aft, and athwart on the Bastion's dome. Ten parts over 10 m across are the exception.
  The Harvester's two cargo lobes, the Bower's four gill mounds, two of the Weaver's decoy pods
  and two mounds on the Spore Veil ran athwart in the frames, and run here with the body they sit
  on. So do some of the Bower's small mats.
- **A leaf is let into its fin.** The mock-up laid it 3 cm over the plate, and from the camera a
  match opens on the two would have flickered.
- **A swallow tail wears two leaves**, one a lobe, but for the Reed's and the Rootstock's. The
  Sower's one leaf runs down its keel.
- **Seven rings stand up to 0.2 m prouder, and one is gone.** They barely broke the skin, and in
  the pale that read as scratches. The Glider's foremost read so at any height: cut on five sides
  round a stem of thirteen, it showed one corner.

![Today, the mock-up and the built hull: low off the bow, from the side, at 1,200 m, and from 1,800 m with the HUD on](cameras.jpg)

## All twenty

![The twenty hulls at High, as near as the camera goes: today on the left, built on the right](roster-high.jpg)

At High, as near as the camera goes.

![The same hulls at Low](roster-low.jpg)

At Low the veins in the skin go. The finish, the zones, the leaves and the pale rims move this
quality too, which the target's call said.

## The eight yards

![The eight yards at High: today on the left, built on the right](yards-high.jpg)

The same finishes. The Bastion and the Foundry wear the zones at three and a third times the size
and the other six at a hull's, as the frames the owner picked from have them:

![The six smaller yards: the picked frame on the left of each pair, built on the right](six-yards.jpg)

Those frames all look from one side. From astern, a round pod's zones close on its end in a
rosette:

![The Turret, the Spore Veil and the Vent Tap from astern: today above, built below](astern.jpg)

## In a match

![Home, Close and Survey with the HUD on, today and built](fleet.jpg)

The opening fleet at the render audit's Home, Close and Survey distances, HUD on, at High.
[swing.mp4](swing.mp4) is the clip: the camera round the Cruiser, the Spinner, the Sower and the
Drifter at High, 48 stills at 12 a second, since a software rasteriser draws too slowly to record.

## In the tutorial

![Sorrowgate as the mission opens, and an escort near, today and built](tutorial.jpg)

The flight's four escorts and the two tenders are Commune hulls, so they wear the finish under the
mission's own laminate. The look the owner accepted there has one rule this could have broken: no
part of the arch may outshine the escorts
([sorrowgate-arch-study.md](../../../sorrowgate-arch-study.md) §11). It holds, by half the margin
it had. By that study's own capture, the arch's brightest window reads 28.13 against the escorts'
30.68, where it read 28.58 against 33.59:

```bash
VIEW_W=1920 VIEW_H=1080 SPAN_Z=45 SPAN_Y=290.95 SHOTS=H@30 TAG=a-H-on \
  node .claude/skills/run-game/scripts/drive.mjs --entry tutorial --url http://localhost:5173/ \
  --out <dir> --steps docs/screenshots/issue-1674/capture.mjs
```

## What a script measured

[glare.mjs](../glare.mjs) turns round each hull and yard with every lamp, beam and wake out, and
counts the pixels over luma 200, which only a lamp should reach. A view burns at 12 pixels or
more:

| Build | Hulls: views that burn, of 360 | Yards, of 144 | Worst view |
| --- | --- | --- | --- |
| `main` at `e7e58db8a`, with the same models | 32, on 18 of 20 | 6, on 3 of 8 | 1,316 px, the Sower |
| This step | 0 | 0 | 9 px, the Runner and the Foundry |

![Three hulls and a yard with every lamp out: today's glare in each, the built ones with none](lamps-out.jpg)

[held.mjs](held.mjs) reads the 28 models against the same files on `main`:

- **No lamp moved on any model**, by corner, normal or strength, and each shows from above the
  light it showed, 100.0 % of it. `node tools/hull-maps/build.mjs` put each of the twenty-eight
  within 2.5 % of its SIG target.
- **Every plan holds**, cell for cell at 40 a metre, and every box.
- **No two finishes share a plane** that did not: 40.1 m² on the Refinery and 0.1 on the Sower, as
  before.
- **Ten kept every corner of every part**: the Acolyte, the Thurible and the eight yards. On the
  other eighteen a plate is re-cut because its top is cut out where its leaf goes, and a ring
  because it stands prouder:

| Hull | Leaves let in | Midribs dropped | Re-cut | Triangles |
| --- | --- | --- | --- | --- |
| abyssal-submersible | 2 | 2 | flipper_s flipper_p | 5,674 to 5,606 |
| blight | 3 | 2 | trim_vane_s trim_vane_p drive_fluke | 2,786 to 2,734 |
| bower | 1 | none | drive_fluke | 8,836 to 8,866 |
| chorister | 2 | 2 | walking_fin_s walking_fin_p | 3,302 to 3,234 |
| corvette | 3 | 2 | pectoral_s pectoral_p tail_fluke | 3,562 to 3,566 |
| cruiser | 2 | 2 | pectoral_s pectoral_p | 12,312 to 12,244 |
| drifter | 4 | 2 | trim_vane_s trim_vane_p drive_fluke | 4,554 to 4,582 |
| glider | 3 | none, but a ring | stem_ring_0 wing_s wing_p tail_fluke | 3,430 to 3,558 |
| harvester | 2 | none | dredge_fan drive_paddle | 4,100 to 4,190 |
| light-scout | 4 | 2 | growth_ring_0 growth_ring_2 pectoral_s pectoral_p tail_fluke | 2,132 to 2,160 |
| lure | 4 | 4 | fan_outer_s fan_outer_p fan_inner_s fan_inner_p | 5,594 to 5,374 |
| reed | 3 | none | leaf_blade_s leaf_blade_p drive_fluke | 2,124 to 2,296 |
| rootstock | 1 | none | drive_fluke | 5,324 to 5,352 |
| runner | 2 | none | seed_leaf_s seed_leaf_p | 858 to 990 |
| sower | 3 | none | bloom_bed caudal_s caudal_p | 1,990 to 2,038 |
| spinner | 4 | 2 | growth_ring_0 growth_ring_1 growth_ring_2 pectoral_s pectoral_p tail_flukes | 3,160 to 3,188 |
| verger | 2 | 2 | growth_ring_4 trim_vane_s trim_vane_p | 6,858 to 6,790 |
| weaver | 3 | 2 | trim_vane_s trim_vane_p drive_fluke | 3,038 to 2,982 |

The rest, each by the script named:

- **A leaf never fights its rim.** Nothing of the plate lies under one, which `leaf.test.mjs`
  holds. The first cut laid a face 5 cm over a whole plate, and a step of the depth buffer is 4 cm
  at the 2,600 m a match opens at, and 15 cm at 5,000 m.
- **Rounding decides no layout** (`trim.test.mjs`). Twenty-four orbs are true spheres, as tall as
  they are wide to the last bit of a double, and that bit chose the axis of each until the review
  found it. It found two more such ties, and a test nudges every corner by a bit and holds the
  layout still.
- **Draws and triangles** ([draws.mjs](draws.mjs)). The twenty hulls ask 105 draw calls, as before,
  and 88,912 triangles for 88,796. The eight yards ask 49 for 46, since the Bastion, the Foundry
  and the Turret wear a pale they did not, and the same 70,502 triangles.
- **Vertices** (the same). 134,810 for the hulls in 4.67 MB, where they held 123,025 in 4.31, and
  84,005 for the yards in 3.05 MB, from 79,242 in 2.90: a sheet's seam is a split vertex.
- **Memory.** The navy's sheet is 1.33 MiB on the GPU, as it was, and High's surfaces are the same
  images.
- **Bytes to fetch.** The sheet is 160 KB from 40, since the old one was nearly blank. The
  twenty-eight models are 5.41 MB from 4.15 (1.62 from 1.27 gzipped), and the chart's maps of them
  2.89 MB from 1.60, because their albedo carries the zones. The Consortium's are 2.24 MB.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080: `main` just before the finish, `b06e551a3`,
against its merge, `0222d3dc8`. [run.sh](gpu/run.sh) takes every drive below.

![The Corvette at the target's camera: the target, and the built hull on the GPU](gpu/target-beside-built.jpg)

![The Bastion and the Foundry at theirs: the target, and the built yards on the GPU](gpu/yards-beside-target.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/roster-high.jpg`](gpu/roster-high.jpg) | All twenty from above at High, before on the left |
| [`gpu/roster-low.jpg`](gpu/roster-low.jpg) | The same at Low |
| [`gpu/yards-high.jpg`](gpu/yards-high.jpg) | The eight yards at High |
| [`gpu/yards-low.jpg`](gpu/yards-low.jpg) | The same at Low |
| [`gpu/astern.jpg`](gpu/astern.jpg) | The Turret, the Spore Veil and the Vent Tap from astern |
| [`gpu/cameras.jpg`](gpu/cameras.jpg) | The Corvette low off the bow, side-on, at 1,200 m, and from 1,800 m with the HUD on |
| [`gpu/closer.jpg`](gpu/closer.jpg) | The Verger, the Corvette, the Spinner and the Drifter at three times the size |
| [`gpu/quiet.jpg`](gpu/quiet.jpg) | A Light Scout and a Corvette at rest, pinging beside silent, and both quiet |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Cruiser, the Spinner, the Sower and the Drifter, 240 stills at 60 a second |

- **The build holds to both targets**, but for what is listed [above](#beside-the-target).
- **From astern the rosettes read as cut wood.** They are ragged knots on the ends of the pods,
  the strongest on the Turret's head and mound, then the Spore Veil's near pod and the Vent Tap's
  four. No playing camera starts there, but one can be turned to it.
- **No dotted line runs on past a ring** on the Verger, the Spinner, the Corvette, the Drifter or
  the Acolyte, from above at 250 m. None does on the Drifter from the clip's other angles.
- **The veins do not shimmer from afar.** Under a camera that slides a quarter of a pixel a still
  ([far.mjs](gpu/far.mjs)), a pixel of the Submersible's leaf varies by less than it did: 2.15 of
  255 at the median for 2.75 at 900 m, and 2.80 for 3.96 at 1,800. Its banded body varies by a
  little more, 1.58 for 1.02 and 2.24 for 1.37 ([flicker.mjs](gpu/flicker.mjs)).
- **The fins no longer flash white side-on.** At the Corvette's side camera, near-white pixels
  (over luma 140 of 255) fell from 1,785 to 49, which are its lamps.
- **The Slipway's pods read as two kinds.** Six of its twelve, every other one, are bone.
- **At Home and Close the Bastion's pale rings draw the eye first**, before its lamps.
- **A silent hull still reads apart from a loud one.** At SIG 5 the Corvette's lamps go down to
  points, and at SIG 95 the Light Scout wears three halos and a beam.

Queued GPU milliseconds at High, unpaced, three runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.18, 2.19, 2.17 | 2.20, 2.17, 2.20 | 103 to 108–110 | 286,676 to 284,722 |
| Close | 2.53, 2.52, 2.54 | 2.54, 2.53, 2.54 | 89 to 95–97 | 267,948 to 266,086–272,910 |
| Low | 2.19, 2.22, 2.19 | 2.18, 2.43, 2.20 | 99 to 104 | 285,818 to 282,484 |
| Survey | 1.99, 2.00, 1.99 | 1.99, 2.01, 1.99 | 100–102 to 108–109 | 305,180–305,568 to 293,870–297,298 |

**The finish costs nothing that shows over the runs' spread.** The 2.43 holds one frame of 6.52 ms,
which neither other run has, and the third pair was taken to settle it. The dearest camera is
Close, at 2.54. The HUD's glass is switched off in these drives ([time.mjs](gpu/time.mjs) says
why). [timing.json](gpu/timing.json) holds every reading.

## The promotion run

Taken 24 December 2026 on the same GPU, once the look was accepted, at `088505a39`. One page holds
one match, so each frame is read against its own.

![The Corvette, the Bastion and the Foundry in the standard palette, deuteranopia, protanopia and tritanopia, each as drawn and as the eye it serves sees it](promotion/palettes.jpg)

Left to right: the standard palette, deuteranopia, protanopia, tritanopia. Each part is there as
drawn, and under it as the eye its palette serves sees it, by a model of that eye (Machado,
Oliveira and Fernandes 2009). The standard column is the same twice.

- **The palettes.** The bands, the leaves and the lamps read apart in all three, because lightness
  carries them. As that eye sees it, no part's light and dark stand closer than in the standard
  palette. In deuteranopia and protanopia the navy is blue and its lamps a pale blue. In
  tritanopia the Commune keeps its standard colours, and in the near view no pixel moves by more
  than 2 of 255 from the standard palette's.
- **The green pools by the yards** in the two red-green palettes are the kelp's own light, which
  has a colour of its own there
  ([style-neon-noir.md](../../../style-neon-noir.md), "Rule 5 in the colour-vision palettes").
- **Reduced motion.** Two shots 20 s apart with the snow off: held, no pixel moves by more than
  2 of 255. With motion on, 5.59 % do.

The lightness from dark to light in each part, in CIE L\* of 100, from the 10th percentile to the
90th ([contrast.py](promotion/contrast.py)):

| Part | Standard | Deuteranopia | Protanopia | Tritanopia |
| --- | --- | --- | --- | --- |
| The Corvette's bands | 24.7 | 27.0 | 29.5 | 25.0 |
| The veins and rim of its fin | 19.2 | 20.2 | 21.5 | 19.6 |
| The Bastion's rings and zones | 31.7 | 38.6 | 41.1 | 31.9 |
| The Foundry's pods | 14.3 | 14.7 | 16.9 | 14.8 |
| The dimmest of their lamps, L\* itself | 91.9 | 83.8 | 87.8 | 91.3 |

Then each part of the skin's relief was taken off alone, and the near view drawn again. Two takes
of the build differ by 0.00 %:

| Taken off | Pixels moved by more than 2 of 255 | The most one moves, on the Corvette |
| --- | --- | --- |
| The veins | 0.49 % | 69 |
| The net | 0.09 % | 8 |
| The growth lines | 0.10 % | 7 |

The veins show. The net and the growth lines are faint, even as near as the camera goes.

[promotion.sh](../../issue-2255/step-1/promotion/promotion.sh) takes it in under three minutes:

```bash
bash docs/screenshots/issue-2255/step-1/promotion/promotion.sh pelagia
python docs/screenshots/issue-2280/step-1/promotion/contrast.py .dev-loop/promotion/pelagia
```

## What it leaves

- **Two things the owner accepted as they are:** the knots on the yards' pods from astern, and the
  Slipway's two kinds of pod.
- **Buried rings.** The Turret's mound ring is 94 % inside its mound, and stays green. Nothing
  shows from above of the Foundry's stern ring, the first of the Turret's three recoil ribs, the
  Sower's two bladder rings, or two of the three on each of the Vent Tap's bladders. The shapes
  are old, and showing any of them is a change of shape.
- **Pale hairlines, in software alone.** On the review's lit table a dotted pale line runs on past the ends of some
  rings, on the Verger, the Spinner, the Corvette, the Drifter and the Acolyte. Where it was
  measured the ring is centimetres under the skin there. It was the software rasteriser: the
  GTX 1070 draws none of them.
- **The Slipway is nearly half bone.** Its husks and its floor wore the ridge's finish and still
  do, as the picked frame drew them.
- **[#2267](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2267)'s stripes** in the
  water at High are on both sides of these frames.

## Taking the frames

[frames.mjs](frames.mjs) says how, and what [staging.patch](staging.patch) is for. The target's
own cameras are [capture.mjs](../capture.mjs)'s.

```bash
node docs/screenshots/issue-2280/step-1/held.mjs b06e551a3
node docs/screenshots/issue-2280/step-1/frames.mjs fleet <out-dir>
node docs/screenshots/issue-2280/step-1/frames.mjs target <out-dir>   # wants staging.patch
node docs/screenshots/issue-2280/step-1/frames.mjs roster <out-dir>   # and STAGE=roster
node docs/screenshots/issue-2280/step-1/frames.mjs yards <out-dir>    # and STAGE=roster
YAW=-90 PITCH=30 node docs/screenshots/issue-2280/step-1/frames.mjs yards <out-dir>   # from astern
node docs/screenshots/issue-2280/step-1/frames.mjs clip <out-dir>     # and STAGE=roster
node docs/screenshots/issue-2280/glare.mjs <out-dir>                  # and STAGE=roster
```

Related: [the targets](../README.md) ·
[art-direction.md](../../../art-direction.md#uv-layout-and-trim-sheets--spec) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-communes-hull-finish--spec-2280)
