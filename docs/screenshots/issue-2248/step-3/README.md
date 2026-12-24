# Issue 2248, step 3: satin shells

The Directorate's fourteen hulls in a duller shell, so that nothing on them burns white but a lamp
([#2297](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2297); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)). The
owner asked for it when they accepted [the shapes](../step-2/README.md) on 24 December 2026, and
picked the step from two the same day: "1, satin", over a matte like the Commune's.

**The owner accepted it as built on 24 December 2026, on [the GTX 1070's frames](#on-the-gtx-1070)**,
and asked for the pale lips to be dulled too ([step 4](../step-4/README.md)). A software rasteriser drew
every frame above that section (SwiftShader, the live client).

## The target

![The Succentor, the Dredge and the Thurible side-on: the picked frame on the left, the built hulls on the right](target-beside-built-side.jpg)

![The same three from above](target-beside-built-near.jpg)

On the left, the two frames the owner picked: [target-side.jpg](target-side.jpg), square abeam from
18° over the water, and [target-near.jpg](target-near.jpg), from the home pitch. On the right, the
built hulls at the same cameras: nothing on them differs that an eye can find.

## What was wrong

Step 1 gave the shells a roughness of 0.5 and the steel 0.44. The rig's rim light stands 17° up
behind the scene, and from the other side and as low, a flat back mirrored it. That is a glow no
lamp makes, and here a glow is loudness
([graphics-standards.md](../../../graphics-standards.md), gate 3). The orbs did it and so did the
plates.

## What moves

| Finish | On | Roughness |
| --- | --- | --- |
| `shell_violet`, `shell_black` | Every hull | 0.5 to 0.74 |
| `dull_steel`, new, for `weld_steel` | What is fitted, on ten hulls | 0.44 to 0.74 |
| `biolight_unlit` | Dark lamp glass: the Lure's fan ribs and edge rows, the Verger's bay doors, and the Bio-reactor's throats and ports | 0.4 to 0.9 |

The pale edge stays at 0.62. The structures keep `weld_steel` until
[#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258), and one name is one value
across a navy, so the hulls' steel took a name of its own. No shape, lamp or colour moved. One model
serves both qualities, so Low moves as High does, as it did in both steps before.

**The dark glass has to move with them.** The picked frames were staged with it dulled, but none of the
three hulls in them wears it. With the shells and the steel alone in satin, the Lure still burned in
4 views of 72, up to 140 px, on its five fan ribs. The Verger did not.

## What a script counted

[lamps-out.mjs](lamps-out.mjs) turns right round each hull in steps of 10°, at 18° and 22° over the
water, with every lamp and beam out, and counts the pixels over luma 200 of 255 in the box the hull
fills of a 480 × 270 frame. It stands 110 m off, nearer than the game's camera goes. The glass of the
lamps it puts out is dulled for the count, and the drifting life and the wakes are hidden, so it says
nothing of either. A view burns at 12 pixels or more:

| Hull | Before | Built |
| --- | --- | --- |
| Succentor | 15 of 72, at worst 821 px | none, 9 px |
| Thurible | 12, 157 px | none, 0 px |
| Dredge | 11, 928 px | none, 1 px |
| Verger | 8, 84 px | none, 0 px |
| Lure | 7, 888 px | none, 0 px |
| Harvester | 6, 352 px | none, 0 px |
| Abyssal Submersible | 6, 26 px | none, 0 px |
| Cruiser | 3, 26 px | none, 0 px |
| Precentor | 2, 70 px | none, 0 px |
| Acolyte | 1, 15 px | none, 0 px |
| Chorister | none, 2 px | none, 0 px |
| Corvette | none, 1 px | none, 0 px |
| Treble | none, 3 px | none, 0 px |
| Light Scout | none, 0 px | none, 0 px |
| **All fourteen** | **71 of 1,008, on ten hulls** | **none of 1,008** |

## The frames

![Every hull side-on at High, before and built](fleet-side.jpg)

The Succentor's searchlight is up in the frame before because it was launching its Trebles.

![The same from above](fleet-near.jpg)

![The same from above at Low](fleet-lowq.jpg)

![Home, Close and Survey with the HUD on, before and built](play.jpg)

![The Bio-reactor side-on and from above, before and built](bio-reactor.jpg)

The Bio-reactor is the fifteenth model: its throats and ports are the dark glass, and nothing else on it
moved. The throat at the end of the far arm burned side-on, and is dark now. The steel round it and the
dome below it still burn.

[swing.mp4](swing.mp4) is the clip: the camera passing the Succentor abeam, before above built,
60 stills at 12 a second.

## What it costs

**From above at High, the hulls draw 15 % darker on average,** 8 to 19 by hull, lamps and all, where
the call had said about an eighth. The ribs lose the most: on the lit flank they are fainter, and still
drawn. The pale lips stand out more, since no sheen beside them is as bright
([fleet-near.jpg](fleet-near.jpg)). [shine.mjs](shine.mjs) reads the frames above:

| Hull | From above, mean luma | From abeam, px over 200 |
| --- | --- | --- |
| Light Scout | 42.8 to 35.7 | 1 to 0 |
| Corvette | 48.9 to 40.8 | 26 to 0 |
| Cruiser | 60.3 to 55.5 | 345 to 86 |
| Harvester | 47.6 to 39.8 | 899 to 0 |
| Chorister | 39.8 to 34.1 | 17 to 0 |
| Acolyte | 42.0 to 35.4 | 79 to 0 |
| Precentor | 38.3 to 33.0 | 323 to 0 |
| Verger | 39.1 to 33.9 | 453 to 0 |
| Abyssal Submersible | 43.9 to 37.8 | 276 to 0 |
| Lure | 44.4 to 37.0 | 208 to 0 |
| Dredge | 44.2 to 38.9 | 3,877 to 384 |
| Thurible | 42.0 to 35.7 | 912 to 0 |
| Succentor | 49.0 to 39.7 | 5,357 to 0 |
| Treble | 36.0 to 31.3 | 11 to 0 |
| **All fourteen** | **85 % of before** | **12,784 to 470** |

What is left over 200 from abeam is light, but for ten pixels on one of the Dredge's pale lips: that
hull's lit hopper, 374 px, and the motes in the Cruiser's searchlight.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080: `main` just before the satin, `dedd6ef0d`, against
its merge, `92f148e15`. [Step 1's run.sh](../step-1/gpu/run.sh) takes every drive below.

![The Succentor, the Dredge and the Thurible side-on: the picked frame on the left, the built hulls on the GPU on the right](gpu/target-beside-built-side.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/side.jpg`](gpu/side.jpg) | All fourteen side-on at High, each before and in satin |
| [`gpu/target-beside-built-near.jpg`](gpu/target-beside-built-near.jpg) | The picked frame from above, beside the build |
| [`gpu/roster-high.jpg`](gpu/roster-high.jpg), [`gpu/roster-low.jpg`](gpu/roster-low.jpg) | All fourteen from above, at High and at Low |
| [`gpu/sheen.jpg`](gpu/sheen.jpg) | The Succentor, the Dredge and the Thurible side-on, from 12, 18 and 30 degrees |
| [`gpu/closer.jpg`](gpu/closer.jpg) | The ribs on three backs from above, at more than twice the size |
| [`gpu/cameras.jpg`](gpu/cameras.jpg) | The Thurible low off the bow, side-on, at 1,200 m, and from 1,800 m with the HUD on |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/reactor.jpg`](gpu/reactor.jpg) | The Bio-reactor side-on and from above |
| [`gpu/pass.mp4`](gpu/pass.mp4) | A clip: the camera passing the Succentor abeam, before above satin |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Thurible and the Dredge, 240 stills at 60 a second |

- **The build is the frame that was picked**, from the side and from above.
- **No back burns.** At 18 and 22 degrees, with every lamp out, 68 of 1,008 views burned before, on
  ten hulls. In satin none does.
- **Two hulls' pale lips still do, seen from lower.** [Below](#the-pale-lips-from-low).
- **The ribs still read.** From above they stand off the plate by 18 to 48 % less on six hulls, the
  Succentor's by the most. Side-on they lose 7 to 19 %, and stand out more than they did, since the
  plate round them no longer glares ([ribs.py](gpu/ribs.py)).
- **From above the hulls draw at 86 % of before,** as the software frames said.
- **The Succentor's searchlight** is up in some frames and not in others. It was launching Trebles.

Near-white pixels over luma 140 and over 200 of 255, before to satin, counted as
[step 2](../step-2/README.md#on-the-gtx-1070) counted them:

| Hull | 12 degrees | 18 degrees | 30 degrees |
| --- | --- | --- | --- |
| Succentor, over 140 | 9,586 to 1,291 | 12,295 to 658 | 12,575 to 240 |
| Succentor, over 200 | 4,424 to 62 | 5,049 to 12 | 2,143 to 0 |
| Dredge, over 140 | 10,741 to 2,294 | 11,057 to 2,380 | 9,242 to 1,056 |
| Dredge, over 200 | 3,638 to 177 | 3,386 to 333 | 2,077 to 0 |
| Thurible, over 140 | 3,681 to 94 | 3,020 to 145 | 4,245 to 192 |
| Thurible, over 200 | 979 to 8 | 852 to 0 | 152 to 0 |

Most of what is left over 200 is lamp: the Dredge's deck hatch and the Succentor's launch bars.

### The pale lips from low

![The Dredge from 15 degrees, the Succentor from 12 and the Dredge from above: as built, and in a trial with duller lips](gpu/lips.jpg)

The rim light stands 17° up, and the camera goes down to 10°. So the count was taken again from 12
degrees: `PITCH=12` before the run's `lamps-out` drives. There 53 of 504 views burned before, and
two do in satin. Both are the pale edge, `horn_pale`, at its 0.62:

- **The frame round the Dredge's hopper,** seen from 10 to 26 degrees forward of abeam.
- **One lip on the Succentor's back,** seen from 10 to 24 degrees aft of it.

A player can see it. At 250 m, as near as the camera goes, and with every lamp out, 592 pixels of the
Dredge's frame stand over luma 200 from 15 degrees and 143 from 18, and 104 of the Succentor's lip.

**A trial at 0.74, the shells' own number, burns nowhere:** in none of the same 504 views, and on
neither hull at 250 m from 10 to 18 degrees. From above it takes a tenth off the lips' brightness, and
they still read. The trial rewrote the number in each model as the page fetched it. The owner took it,
and [step 4](../step-4/README.md) builds it.

### The palettes, the motion and the relief

![The Dredge, the Lure and the Verger in the standard palette, deuteranopia, protanopia and tritanopia](gpu/palettes.jpg)

Left to right: the standard palette, deuteranopia, protanopia, tritanopia. Each hull is drawn twice,
as the game draws it and as that eye sees it
([contrast.py](../../issue-2280/step-1/promotion/contrast.py) holds the model).

- **The palettes.** Lamps, lips and plates read apart in all three. On the Dredge the lightness of
  each stays within 4 points of 100 of the standard palette's: plates 10, lips and lit plates 28,
  lamps 61.
- **Reduced motion.** Two shots 20 s apart with the snow off: held, no pixel moves by more than 2 of
  255. With motion on, 11.31 % do.
- **Each part of the relief shows.** Taken off alone, the ribs move 4.28 % of the pixels, the
  scores 1.77 % and the pits 0.92 %. Two takes of the build differ by 0.00 %, a launched Treble's
  corner left out of all of them.

[promotion.sh](../../issue-2255/step-1/promotion/promotion.sh) takes this navy's.

## What it leaves

- **The pale edge is the least dull cladding on a hull,** at 0.62 beside 0.74, and on the GTX 1070 it
  burns on two hulls [from low](#the-pale-lips-from-low). [Step 4](../step-4/README.md) moves it.
- **The portraits cannot show it.** Their rig draws no surface duller than 0.5
  ([scene.html](../../../../tools/hull-renders/scene.html)), so only the steel moved, in three of the
  five.
- **Eight structures at the old finish,** until
  [#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258). Side-on their steel and
  their domes burn white as the hulls' did, the Bio-reactor's above among them.

## Taking the frames

Before is `main` at `088505a39`, and built is this step's models on it. The frames come from
[capture.mjs](capture.mjs) and the count from [lamps-out.mjs](lamps-out.mjs), both in a match with
[staging.patch](staging.patch) on it, which is never pushed:

```bash
git apply docs/screenshots/issue-2248/step-3/staging.patch
.claude/skills/run-game/scripts/dev.sh start     # again before each run, so each gets its own match
node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir>     # QUALITY=low for Low
node docs/screenshots/issue-2248/step-3/lamps-out.mjs
node docs/screenshots/issue-2248/step-3/shine.mjs <before>/fleet <built>/fleet
```

`STAGE=reactor` before `dev.sh` stands the Bio-reactor by the Bastion, for `capture.mjs <out-dir> reactor`.

On the GTX 1070 [step 1's run](../step-1/gpu/run.sh) takes both trees. The count is its `lamps-out`
drive, the Bio-reactor its `reactor` drive, and the fourteen hulls and the picked frames' cameras its
`satin` drive. There is no timing to take: a finish adds no draw and no triangle.

Related: [the targets](../README.md) · [step 1](../step-1/README.md) · [step 2](../step-2/README.md)
