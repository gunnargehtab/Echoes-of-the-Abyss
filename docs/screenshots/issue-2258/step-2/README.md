# Issue 2258, step 2: the Directorate's yards in their ships' finish

All eight yards of the navy, built to [directorate-target.png](../directorate-target.png)
([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-yards-in-their-ships-finish--in-development-2258)).

**A software rasteriser drew every frame outside [the GTX 1070's](#on-the-gtx-1070)** (SwiftShader, the
live client). They guided the build and are not offered for acceptance. The GPU's are, and the owner has
not accepted them yet.

Before is `main` at `53da37d7c`, before either navy's step. Built is this step, which stands on the
Knights' ([step 1](../step-1/README.md)); no Knights model is in any frame.

## Beside the target

![The Bastion and the Foundry at the target's camera: the target above, the built yards below](target-beside-built.jpg)

Every part of the eight models wears what the mock-up gave it, but eleven on six yards:

- **Six were shell on shell, and lost.** The two shells draw alike, and no pale seam runs between these:
  the Cantor's lower tier and its three plates, and the Slipway's floor, beside a black slab and under
  black keel blocks. They are dull steel. The deck of the hull on the Slipway's blocks is horn.
- **Four go by the navy's own roles,** which the mock-up's table had missed. The Refinery's ridge at the
  crusher is horn, as its other five are, and the turret's collar, as the Cantor's is. The Foundry's two
  trolleys are steel, as its cranes are.
- **One is calmer.** The Bio-Reactor's slab wears the plain black of the mat under it. A shell's ribs ran
  over it, flat as it is, like the lines of a deck.

![The Cantor, the Slipway, the turret and the Refinery: the mock-up on the left, built on the right](mock-up-beside-built.jpg)

## In a match

![Home, Close and Survey with the HUD on: before on the left, built on the right](cameras.jpg)

![The two yards side-on from 18 degrees: before above, built below](side.jpg)

[swing.mp4](swing.mp4) is the clip: the camera past the Bastion and the Foundry at High, before above
built, 36 stills at 12 a second, since a software rasteriser draws too slowly to record.

## All eight

![The eight yards at High, before and built](yards-high.jpg)

![The same yards at Low](yards-low.jpg)

At Low the ribs go, and the finish and the quarter stay. [From 18 degrees at High](yards-side.jpg).

## What a script measured

[lamps-out.mjs](../lamps-out.mjs) turns right round each yard with every lamp out and counts the pixels
over luma 200, which only a lamp should reach. A view burns at 12 or more, and there are 36 a yard, from
18 degrees:

| Yard | Before: views that burn, worst | Built |
| --- | --- | --- |
| Bastion | 9, 690 px | 0 |
| Foundry | 7, 579 px | 0 |
| Slipway | 7, 787 px | 0 |
| Refinery | 3, 73 px | 0 |
| Cantor | 7, 205 px | 0 |
| Vent Tap | 9, 1,692 px | 0 |
| Bio-Reactor | 4, 280 px | 0 |
| Sentinel Turret | 14, 354 px | 0 |
| **All eight, of 288** | **60** | **0** |

The brightest built view shows 2 pixels over the line.

![Every lamp out: four yards before, each at its brightest view, and the same four built](lamps-out.jpg)

The built Bastion, Slipway and Refinery show no pixel over the line from any side, so they are pictured from
yaw 0.

[held.mjs](../held.mjs) reads the eight models against the same files on `main`:

| Yard | Parts, moved | Lamps, moved | Parts in another cladding | Draws | kB |
| --- | --- | --- | --- | --- | --- |
| Bastion | 134, 0 | 20, 0 | 114 | 5 to 5 | 204 to 204 |
| Refinery | 168, 0 | 53, 0 | 115 | 7 to 7 | 220 to 220 |
| Foundry | 100, 0 | 23, 0 | 77 | 6 to 6 | 132 to 132 |
| Sentinel Turret | 33, 0 | 4, 0 | 29 | 5 to 5 | 85 to 85 |
| Cantor | 102, 0 | 23, 0 | 79 | 6 to 5 | 155 to 155 |
| Slipway | 124, 0 | 33, 0 | 91 | 6 to 6 | 55 to 55 |
| Vent Tap | 102, 0 | 41, 0 | 61 | 6 to 7 | 64 to 64 |
| Bio-Reactor | 72, 0 | 7, 0 | 57 | 6 to 7 | 71 to 71 |

- **No part and no lamp moved**, by any corner, and no lamp changed its finish or its strength.
- **The Vent Tap and the Bio-Reactor cost a draw more each.** They wear the shell's black, and on the rock
  the one stands on and the mat and the slab under the other a second with no ribs. **The Cantor costs one
  less:** its three shell plates had a two-sided violet of their own, and are one-sided steel now.
  So the navy's own models ask 120 calls at Low, of the 160 a navy may
  ([graphics-standards.md](../../../graphics-standards.md#low-the-counted-budgets), "A mixed fleet").
- **The chart's maps** of height and light are byte for byte what they were, so the outline and the
  glow's budget are too. Only the albedo and the finish maps changed.

[contrast.py](../contrast.py) reads the base against the ground at Survey and against its ships:

| Look | Over the ground at Survey, L\* | Colour from its ships |
| --- | --- | --- |
| High, before | 21.3 | 5.8 |
| **High, built** | **14.2** | **1.6** |
| Low, before | 15.9 | 3.1 |
| Low, built | 12.4 | 2.9 |

The Commune's and the Consortium's bases, accepted on 24 December 2026, stand 13.2 and 13.0 over the
ground at High. At its ships' own level this one stood 11.4, in the mock-up, so it is drawn a quarter
brighter than they are (`YARD_LIFT`).

## On the GTX 1070

Taken 25 December 2026 in Edge: `main` just before the step, `9d723069b`, against the build, which `main`
holds since `eb8f201d4`. [run.sh](../run.sh) takes every drive below but the player's view of one yard,
which is [play.mjs](gpu/play.mjs), and the trial.

![The Bastion and the Foundry at the target's camera: the target above, the built yards on the GPU below](gpu/target-beside-built.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/base-high.jpg`](gpu/base-high.jpg) | The two yards and their ships from the target's camera and from 18 degrees, before on the left |
| [`gpu/base-low.jpg`](gpu/base-low.jpg) | The same at Low |
| [`gpu/cameras-high.jpg`](gpu/cameras-high.jpg) | Home, Close and Survey with the HUD on |
| [`gpu/cameras-low.jpg`](gpu/cameras-low.jpg) | The same at Low |
| [`gpu/yards-high.jpg`](gpu/yards-high.jpg) | All eight from 50 degrees, before beside built |
| [`gpu/yards-high-side.jpg`](gpu/yards-high-side.jpg) | The same from 18 degrees |
| [`gpu/yards-low.jpg`](gpu/yards-low.jpg) | All eight at Low from 50 degrees |
| [`gpu/yards-low-side.jpg`](gpu/yards-low-side.jpg) | The same from 18 degrees |
| [`gpu/slipway.jpg`](gpu/slipway.jpg) | The Slipway, before beside built: at Low, at Low from Close, and at High |
| [`gpu/vent-tap.jpg`](gpu/vent-tap.jpg) | The Vent Tap at High from 50 degrees, from 18 and from Close: before, built, and a trial with a darker apron |
| [`gpu/lamps-out.jpg`](gpu/lamps-out.jpg) | Every lamp out: the Bastion, the Foundry, the Vent Tap and the Slipway, each at its own brightest view, before above built. The built Vent Tap and Slipway have no pixel over the line, so their first views stand there |
| [`gpu/palettes.jpg`](gpu/palettes.jpg) | The base in deuteranopia, protanopia and tritanopia |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera past the Bastion and the Foundry, before above built, 240 stills at 60 a second |

- **The build holds to the target**, rib for rib.
- **It belongs with its ships.** The mean colours of the two yards and of the three ships at rest beside
  the Bastion stand 1.6 apart in CIE Lab at High, for 6.5 before, and 2.0 at Low, for 3.8. The other three
  ships of the mask stood elsewhere in this run.
- **No view burns with the lamps out.** Of 576, eight yards from 36 sides at 18 and at 10 degrees, 136 did
  before and none does. The brightest built view shows 2 pixels over the line, and 12 is a burn.
- **The base is still easy to find at Survey.** It stands 14.6 L\* over the ground at High, for 21.8
  before, and 13.2 at Low, for 16.9.
- **The Slipway's gantries show at Low**, by the lit strip along each, its dark side and its black legs, and
  from Close too. The beams' own steel hardly stands off the floor's: luma 58 over 50 to 56, where it was 80
  over 47. The lit line under the last gantry reads 110 over 50. At High it crosses that gantry's pool of
  light and shows faintly there, 110 over 95, where it was 112 over 60.
- **The Vent Tap's pool is brighter than its lit mouth now.** At High it averages luma 147 beside a mouth at
  114, and before the two were level at 115. It has gone from red to a pale pink, and from Close it is the
  brightest thing on the yard, as it was before. At Low there is no pool. **With the rock and the apron at
  0.65 of what the build draws them at**, the pool averages 120 and the apron is as dark as it was. The
  trial rewrote `rosterModels.ts` as the page fetched it; nothing in the tree draws it.
- **The palettes hold.** The lamps, the pale seams and claws and the ribbed shell read apart in all three.

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn, with the opening base in
frame and the HUD's glass off. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.33, 2.36 | 2.33, 2.37 | 139 to 133 | 259,842 to 253,768 |
| Close | 2.74, 2.75 | 2.79, 2.79 | 112 to 110 | 227,610 to 226,710 |
| Low | 2.34, 2.35 | 2.35, 2.38 | 119 to 118 | 232,882 to 231,546 |
| Survey | 2.19, 2.19 | 2.18, 2.20 | 148–149 to 143 | 268,217–268,289 to 262,605 |

**The ribs cost about 0.04 ms at Close**, the dearest camera, at 2.79, and nothing that shows over the
runs' spread at the other three. [timing.json](gpu/timing.json) holds every reading.

## What it leaves

- **The owner's word on the look**, on the frames above, and on the Vent Tap's pool: as built, or with the
  darker apron of the trial.
- **One faint edge.** The Cantor's plate on its shaded side is lost at Low, as it was before.
- **The round shapes.** The ships went from spheres to lapped plates in
  [#2268](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2268), and the yards keep theirs.
  This issue moves no shape.
- **The prompt blocks** change when the look is accepted.

## Taking the frames

```bash
git apply docs/screenshots/issue-2258/staging.patch
STAGE=beside .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2258/frames.mjs directorate near,play <out-dir>      # and clip
STAGE=yards .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2258/frames.mjs directorate eight,side <out-dir>     # QUALITY=low for Low
node docs/screenshots/issue-2258/lamps-out.mjs directorate <out-dir>
node docs/screenshots/issue-2258/held.mjs directorate 53da37d7c
```

Related: [the targets](../README.md) · [step 1, the Knights'](../step-1/README.md) ·
[art-direction.md](../../../art-direction.md) · [graphics-standards.md](../../../graphics-standards.md)
