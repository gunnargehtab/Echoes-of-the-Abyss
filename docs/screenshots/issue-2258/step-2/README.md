# Issue 2258, step 2: the Directorate's yards in their ships' finish

All eight yards of the navy, built to [directorate-target.png](../directorate-target.png)
([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-yards-in-their-ships-finish--in-development-2258)).

**A software rasteriser drew every frame here** (SwiftShader, the live client). They guided the build and
are not offered for acceptance. The run on the named GPU is owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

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

## What it leaves

- **The run on the GTX 1070** ([run.sh](../run.sh)), with the palettes and gate 6's timing: the ribs are
  work a fragment, on yards that wore none.
- **Three faint edges,** for those frames to judge. At Low the Slipway's steel gantries cross a steel floor,
  and only their lit strips draw two of the beams. One lit line on that floor lies in a gantry's pool of
  light, and the new floor returns more of it, so the pool is as bright as the line. And the Cantor's plate
  on its shaded side is lost at Low, as it was before.
- **One bright pool,** for them too. The Vent Tap's flood lights a pool on its apron, and the new finish
  returns more of it: luma 165 where it was 133, beside the yard's own lit mouth at 114. No lamp moved, and
  the mock-up reads the same. The count above is with every beam out, so it does not say this.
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
