# Issue 2258, step 1: the Knights' yards in their ships' finish

All eight yards of the navy, built to [knights-target.png](../knights-target.png)
([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-yards-in-their-ships-finish--in-development-2258)).

**A software rasteriser drew every frame outside [the GTX 1070's](#on-the-gtx-1070)** (SwiftShader, the
live client). They guided the build and are not offered for acceptance. The GPU's are, and the owner has
not accepted them yet.

Both sides of each pair are the game as it is: `main` at `53da37d7c`, and this step on it.

## Beside the target

![The Bastion and the Foundry at the target's camera: the target above, the built yards below](target-beside-built.jpg)

Six of the eight models are the mock-up's to the byte. Two differ:

- **What lies on an alloy body is indigo.** The mock-up turned bodies to alloy and left alloy parts lying
  on them, where they vanished: the Slipway's sixteen hall seams and eight buttresses, and the
  Bio-reactor's three arches. This navy lays a strip in the finish the plate under it is not
  (`tools/hull-models/factions/hadron.mjs`, "Panels"), so they are shadow indigo.
- **One cap is alloy.** The mock-up turned the cap of the Bio-reactor's cistern to indigo, and the mouth
  in it, which is dark at rest, was lost. The cap is alloy, as it was, and the mouth shows.

## In a match

![Home, Close and Survey with the HUD on: before on the left, built on the right](cameras.jpg)

![The two yards side-on from 18 degrees: before above, built below](side.jpg)

[swing.mp4](swing.mp4) is the clip: the camera past the Bastion and the Foundry at High, before above
built, 36 stills at 12 a second, since a software rasteriser draws too slowly to record.

## All eight

![The eight yards at High, before and built](yards-high.jpg)

![The same yards at Low](yards-low.jpg)

At Low the plates and the edges go, and the finish stays. [From 18 degrees at High](yards-side.jpg).

## What a script measured

[lamps-out.mjs](../lamps-out.mjs) turns right round each yard with every lamp out and counts the pixels
over luma 200, which only a lamp should reach. A view burns at 12 or more, and there are 36 a yard, from
18 degrees:

| Yard | Before: views that burn, worst | Built |
| --- | --- | --- |
| Bastion | 36, 2,446 px | 0 |
| Foundry | 31, 3,297 px | 0 |
| Slipway | 17, 2,812 px | 0 |
| Refinery | 15, 752 px | 0 |
| Sounding Spire | 5, 1,058 px | 0 |
| Vent Tap | 36, 4,012 px | 0 |
| Bio-reactor | 28, 694 px | 0 |
| Sentinel Turret | 13, 1,341 px | 0 |
| **All eight, of 288** | **181** | **0** |

The brightest built view shows 4 pixels over the line.

![Every lamp out: four yards before, and the same four built, each at its own brightest view](lamps-out.jpg)

[held.mjs](../held.mjs) reads the eight models against the same files on `main`:

| Yard | Parts, moved | Lamps, moved | Parts in another cladding | Draws | kB |
| --- | --- | --- | --- | --- | --- |
| Bastion | 58, 0 | 16, 0 | 42 | 5 to 5 | 309 to 320 |
| Refinery | 84, 0 | 27, 0 | 57 | 5 to 5 | 68 to 89 |
| Foundry | 66, 0 | 25, 0 | 41 | 5 to 5 | 43 to 55 |
| Sentinel Turret | 35, 0 | 7, 0 | 28 | 5 to 5 | 39 to 50 |
| Sounding Spire | 46, 0 | 16, 0 | 30 | 6 to 6 | 55 to 79 |
| Slipway | 98, 0 | 25, 0 | 73 | 5 to 5 | 43 to 46 |
| Vent Tap | 82, 0 | 29, 0 | 53 | 5 to 5 | 52 to 72 |
| Bio-reactor | 65, 0 | 7, 0 | 58 | 5 to 5 | 52 to 78 |

- **No part and no lamp moved**, by any corner, and no lamp changed its finish or its strength.
- **No yard costs a draw more.** A finish took another's place on each.
- **The chart's maps** of height and light are byte for byte what they were, so the outline and the
  glow's budget are too. Only the albedo and the finish maps changed, and the Vent Tap's not at all.
- **129 kB more to fetch** over the eight files, for the flat faces: a facet's corners carry its own
  normal.

[contrast.py](../contrast.py) reads the base against the ground at Survey and against its ships:

| Look | Over the ground at Survey, L\* | Colour from its ships |
| --- | --- | --- |
| High, before | 28.3 | 9.1 |
| **High, built** | **17.2** | **6.7** |
| Low, before | 16.1 | 5.6 |
| Low, built | 12.7 | 3.7 |

So a base is duller than it was and still easy to find: the Commune's and the Consortium's, accepted on
24 December 2026, stand 13.2 and 13.0 over the ground at High.

[plan-share.mjs](../plan-share.mjs) reads how much of a yard is alloy, seen from above. A ship's is 57 to
91 % of its cladding:

| Yard | Before | Built |
| --- | --- | --- |
| Bastion | 64 % | 75 % |
| Slipway | 20 % | 68 % |
| Foundry | 44 % | 58 % |
| Refinery | 38 % | 41 % |
| Sounding Spire | 20 % | 41 % |
| Bio-reactor | 28 % | 35 % |
| Sentinel Turret | 20 % | 20 % |
| Vent Tap | 13 % | 13 % |

The last four stand on ground, a cap or a mount of their own that stays indigo.

## On the GTX 1070

Taken 25 December 2026 in Edge: `main` just before the step, `a26395ea8`, against the build, `55acd6ee8`,
which `main` holds since `852ba39d7`. [run.sh](../run.sh) takes every drive below but the
Spire's, which is [spire.mjs](gpu/spire.mjs).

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
| [`gpu/spire.jpg`](gpu/spire.jpg) | The Sounding Spire: High above, Low below |
| [`gpu/spire-play.jpg`](gpu/spire-play.jpg) | The same among the yards at Low, from Home, Close and Survey |
| [`gpu/lamps-out.jpg`](gpu/lamps-out.jpg) | Every lamp out: the Bastion, the Foundry, the Vent Tap and the Slipway, each at its own brightest view, before above built. The built Vent Tap has no pixel over the line, so its first view stands there |
| [`gpu/palettes.jpg`](gpu/palettes.jpg) | The base in deuteranopia, protanopia and tritanopia |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera past the Bastion and the Foundry, before above built, 240 stills at 60 a second |

- **The build holds to the target**, plate for plate, and the base and its ships now wear one alloy.
- **No view burns with the lamps out.** Of 576, eight yards from 36 sides at 18 and at 10 degrees, 398
  did before and none does. The brightest built view shows 8 pixels over the line, on the Foundry's
  gantries, and 12 is a burn.
- **The base is still easy to find at Survey.** It stands 17.5 L\* over the ground at High, for 28.5
  before, and 13.1 at Low, for 16.5.
- **It belongs with its ships.** The mean colours of the two yards and of the three ships at rest beside
  the Bastion stand 10.1 apart in CIE Lab at High, for 12.6 before, and 5.1 at Low, for 7.1. The step's
  6.7 and 3.7 were read over six ships, and three stood elsewhere in this run.
- **The Sounding Spire is as easy to find at Low** from Home, Close and Survey: what shows there is its
  crystal, as bright as it was, inside its ring. Its two blades
  were a faint navy on the water and are near black now. From low its base loses its shine.
- **The palettes hold.** The lower band on the Bastion's plinth reads in all three: a strong blue in the
  two red-green ones, and in tritanopia a dark blue on slate, the faintest of the three.

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn, with the opening base in
frame and the HUD's glass off. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.23, 2.18 | 2.26, 2.18 | 124 to 122–123 | 207,072 to 206,356–206,832 |
| Close | 2.67, 2.62 | 2.65, 2.63 | 106–107 to 107 | 198,762 to 198,906 |
| Low | 2.31, 2.25 | 2.25, 2.27 | 113 to 113 | 199,356 to 199,500 |
| Survey | 2.08, 2.02 | 2.03, 2.03 | 131 to 132–133 | 212,830–212,988 to 214,492 |

**The finish costs nothing that shows over the runs' spread.** The dearest camera is Close, at 2.65.
[timing.json](gpu/timing.json) holds every reading.

## What it leaves

- **The owner's word on the look**, on the frames above.
- **The lamps' own glass.** The Knights' is polished to between 0.1 and 0.4 and shows white points from
  low, on ships and yards ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)).
- **The prompt blocks** still ask a structure for polished alloy. They change when the look is accepted.

## Taking the frames

```bash
git apply docs/screenshots/issue-2258/staging.patch
STAGE=beside .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2258/frames.mjs knights near,play <out-dir>      # and clip
STAGE=yards .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2258/frames.mjs knights eight,side <out-dir>     # QUALITY=low for Low
node docs/screenshots/issue-2258/lamps-out.mjs knights <out-dir>
node docs/screenshots/issue-2258/held.mjs hadron 53da37d7c
```

Related: [the targets](../README.md) · [art-direction.md](../../../art-direction.md) ·
[graphics-standards.md](../../../graphics-standards.md)
