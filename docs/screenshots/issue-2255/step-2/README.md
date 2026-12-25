# Issue 2255, step 2: the cut hulls

The Knights' flat-backed hulls, cut again to [target.png](../target.png) a hull at a time: a ridge
down the back, wings ground to an edge, and stones set in shadow indigo
([#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-knights-cut--spec-2272)).
They wear step 1's finish, which is [accepted](../step-1/README.md). The Clarion is the pilot. The
owner accepted its cut on 24 December 2026, for the ten hulls that follow it:
[five that fight](fighting/README.md) and [five that support them](support/README.md). They were
accepted the same day, on frames of their own.

**The frames offered for acceptance are the GTX 1070's**, [below](#on-the-gtx-1070). A software
rasteriser drew every other frame here (SwiftShader, the live client): they guided the work.

## The Clarion, the pilot

[#2272](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2272) builds the cut every hull
will take, and this hull wearing it.

![The Clarion at the target's camera: before, the target, and the built hull](clarion-target.jpg)

The same camera, water and light, and one base for both hulls, `fa651d433`. The stones' places and the
tip of the raked fin are the target's. The dark channel's two wedges, under the fin and behind the horn,
are about 3 cm a side wider than the target's. What differs, each on purpose (lengths are the script's,
which the model scales by 0.91 to its 90 m):

- **The back stands 3.00 m over its edge** where the target's stands 2.80. The pale line starts on a
  crease of 25°. The target's shoulder turned 10.8° to 25.5°, so its line broke twice along the
  back. Here it turns 26.9° or more, and the line is whole.
- **The stones' facets are steeper,** for the same reason: they meet at 27.0° or more, where the
  target's met at 25.3°. The stones stand about as high, 0.79 to 1.31 m over the ridge under them for
  the target's 0.81 to 1.27.
- **The dark line under a stone is thicker,** by the steeper back that falls away under it. From the
  home camera the middle stone shows 0.33 m of lit rim before it, 0.20 m beyond, and 0.36 m of dark
  wall; the target shows 0.30, 0.25 and 0.20.
- **The indigo runs on between the stones and the two ends,** where the target leaves bare back. One
  part draws it, so the dark line is whole from the horn to the stern, as it was. It folds over the
  ridge and stands 0.2 m high, where the target's lay across it as a slab 0.3 to 0.6 m high.
- **It runs on under the stern mark too,** as a level seat 1.24 m wide that ends 1 m further aft than
  the target's, so that the mark stands on something. It shows as a dark collar round the mark.
- **The keel is a raked blade** where the target kept the box.
- **Every part the cut draws is closed and rooted.** The mock-up had had no contact sweep: its keel
  hung clear of the hull, its stern mark touched nothing, and its wings stood through their tip
  stones.

![Before, the target and the built hull: low off the bow, at 1,200 m, and from 1,800 m with the HUD on](clarion-cameras.jpg)

At 1,800 m the three read alike, as the call told the owner.

![Before and built: low and square abeam, and from astern](clarion-side.jpg)

![Before and built at Low](clarion-lowq.jpg)

One model serves both qualities, so the shape moves Low too, which draws no plates and no pale line.
There the facets toward the camera go dark, and the stones' tables carry the violet. Nothing else
moves at Low: the change is one model, its four chart maps and one row of High's edge lines.
[clarion-swing.mp4](clarion-swing.mp4) is the clip: the camera round the built hull at High, 48 stills
at 12 a second, cropped to the middle of the frame.

![Before and built on the lit table: from astern, from ahead, abeam and from below](clarion-table.jpg)

## In a match

![Home, Close and Survey with the HUD on, before and built](match.jpg)

The opening fleet holds two Clarions. At these distances the two shapes read alike.

## What a script measured

`node docs/screenshots/issue-2255/step-2/held.mjs fa651d433 clarion`:

| The Clarion | At `fa651d433` | Now |
| --- | --- | --- |
| Parts | 23 | 32 |
| Triangles | 364 | 1040 |
| Finishes | 5 | 6 |
| Lamps, and those that moved | 9 | 9, none moved |
| Plan, m² | 902.8 | 902.8 |
| Plan overlap | - | 100.00 %, 0.00 m² lost, 0.00 gained |
| Light that shows from above, m² | 27.7 | 27.8 |
| Light that shows from near, m² | 25.7 | 25.7 |
| Hull to the eye from near, m² | 866 | 775, 89 % |
| Light that shows from low, m² | 28.6 | 28.6 |
| Hull to the eye from low, m² | 582 | 490, 84 % |
| Light that shows from abeam, m² | 19.1 | 19.2 |
| Hull to the eye from abeam, m² | 543 | 474, 87 % |
| The crown turns, degrees | - | 26.4 to 30.1 |
| The shoulder turns, degrees | - | 26.9 to 29.0 |
| Unlit parts that are open shells | 4 | 1 |
| Parts that touch nothing | `emitter_crystal`, `emitter_core`, `keel`, `stern_mark` | `emitter_crystal`, `emitter_core` |

- **No lamp moved,** by corner, normal or strength, and as much of their light shows from every
  camera. The old spine's tip hid a fifth of the stern mark from above, and the raked fin hides 6 %.
  The outline is held too: two rim pixels of the baked plan's 14,898 differ, by a shade.
- **No plate burns.** [glare.mjs](../step-1/glare.mjs) puts every lamp out and turns round the hull.
  None of 12 views burns, before or built, and no pixel of the hull passes luma 200. The worst view
  counts 8 pixels, the same 8 in both runs, at the top edge of the frame and off the hull.
- **The hull is smaller to the eye** from low and abeam. A box and a slab show more of themselves than
  a blade does. The target reads 86 % and 89 % there.
- **Draws and triangles.** At Low the opening fleet drew 66, 62 and 67 calls at the three cameras and
  156,688 triangles at most: one call and 1,352 triangles more than before, of the 150 and the
  400,000 gate 6 allows. At High it drew 120, 109 and 121 calls where it drew 118, 107 and 119, by
  what drifts into view too. The navy's twenty High templates hold 1.40 MB where they held 1.33.

## What the reviews turned

The hull was cut six times. A `hull-reviewer` read four of them, live frames sent back two, and a
fresh critic one. No gate saw these.
[cut.test.mjs](../../../../tools/hull-models/test/cut.test.mjs) holds all but the last now:

- **Stones that stood as blocks** on a black band 0.72 m high from the home camera. A bevel took the
  black away and the lit rim with it, so the settings are level again, narrower and lower.
- **A channel that lost the ridge.** The builder read the crown's first knot and dropped the rest. The
  ridge came within 2 cm of one setting's top here, and up through the Antiphon's channel.
- **Creases close to 25°,** whose pale line would come and go along an edge.
- **Tables with no ring.** Their finish had no edge line of its own.
- **A wing that stood through its tip stone,** over 0.25 m² a side.
- **A keel that leaned toward the bow.** It kept the hull's size from abeam and read as a wedge.
- **An after end off the frame:** a fin more upright than the target's, over a dark channel half as
  wide, and the stones 0.8 m too far aft. These are the Clarion's own numbers.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080, the clip at 1,280 × 720: `main` just before the
cut, `088505a39`, against the branch's build, `5c8b950de`, whose model is the one that merged. The two
differ only in the cut, the Clarion and their tests and pages.

![The Clarion at the target's camera: before, the target, and built on the GPU](gpu/clarion-target.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/clarion-target.jpg`](gpu/clarion-target.jpg) | The target's camera: before, the target, built |
| [`gpu/clarion-cameras.jpg`](gpu/clarion-cameras.jpg) | Low off the bow, abeam, from astern, at 1,200 m, and from 1,800 m with the HUD on |
| [`gpu/clarion-lowq.jpg`](gpu/clarion-lowq.jpg) | The hull at Low |
| [`gpu/clarion-fleet.jpg`](gpu/clarion-fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/clarion-swing.mp4`](gpu/clarion-swing.mp4) | A clip: the camera round the hull, 240 stills at 60 a second, cropped to the middle |

![Before and built from five more cameras](gpu/clarion-cameras.jpg)

- **The stones read as cut stones,** near, low, abeam and from astern: a pale table, a lit ring
  round it, and facets of two or three tones.
- **The back's pale line is whole.** Along the near shoulder from the target's camera, under the five
  stones, it shows at 344 of 345 columns of pixels. The target's shows at 311.
- **It holds still in the clip,** as do the rings, on the 12 stills read one after the next. The marine
  snow sparkles and the hull does not. At 1,280 wide the smallest stones' rings are a pixel thick, and
  they fade as the camera comes low.
- **No plate and no stone burns.** Abeam is the brightest view. With the lamps lit and the drifting
  motes set aside, no pixel of the hull behind the horn passes 180 of 255 there, and 935 pass 140
  where 2,579 did.
- **Abeam, the pale lines across the wing and the back break into dots.** They did before the cut
  too: at 14° a line is thinner than a pixel.
- **From 1,800 m the two shapes read alike,** as the call told the owner.

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.26, 2.32 | 2.27, 2.30 | 124, 124 to 126, 124 | 204,598 to 207,302 |
| Close | 2.71, 2.74 | 2.73, 2.73 | 103, 100 to 102, 102 | 195,658 to 198,382 |
| Low | 2.36, 2.39 | 2.33, 2.42 | 105, 104 to 106, 105 | 197,482 to 200,186 |
| Survey | 2.14, 2.16 | 2.14, 2.13 | 125, 125 to 127, 128 | 209,768 to 212,472 |

**The cut costs nothing that shows over the runs' spread.** The triangles are each tree's most.
[clarion-timing.json](gpu/clarion-timing.json) holds every reading.

## What it leaves

- **The other ten hulls, cut since:** the Lance, the Reciter, the Responsory, the Herald and the
  Versicle in [#2273](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2273)
  ([frames](fighting/README.md)), and the Antiphon, the Cantus, the Chorister, the Offertory and the
  Verger in [#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274)
  ([frames](support/README.md)). [What the builders made of them](#what-the-next-ten-need) at this step
  is below.
- **The horn.** It is drawn from outside alone, and the emitter floats in its mouth, as before
  ([#2305](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2305)).

## What the next ten need

Each hull's own tables, handed to the builders as they stood on 24 December 2026, before #2273:

| Hull | Body | Spine | Wings |
| --- | --- | --- | --- |
| Herald | taken | taken | it has none |
| Antiphon | taken | taken | its tip walls stand 1.41 m for a `t` of 1.4, and past that a crease turns 25.7° |
| Reciter | taken | taken | its wing lamp is not built |
| Lance, Versicle | taken | taken | a stone along the leading edge is not built |
| Offertory | an edge turns 25.7°, for 26.5 | waits for the body | a stone along the leading edge is not built |
| Cantus | an edge turns 26.0° | waits for the body | its stone runs 2 m past the tip |
| Verger | an edge turns 25.9° | waits for the body | its tip walls stand 1.65 m for a `t` of 1.4, and past that a crease turns 26.3° |
| Responsory | a loft, with no table to hand over | waits for the body | no outline to hand over |
| Chorister | three spars | a spar | its seated guard is not built |

A fin and a keel are taken wherever the body is. The Reciter needs both cut: over a ground back its box
fin would stand clear by up to 1.04 m, and its box keel hangs 0.90 m or more under the belly today. The
Herald, the Antiphon, the Lance and the Versicle can keep the boxes they have.

## Taking the frames

[step 1's frames.mjs](../step-1/frames.mjs) says how, and what its `staging.patch` is for. Its
`target` drive takes two cameras more by name, and its `clip` one hull:

```bash
node docs/screenshots/issue-2255/step-1/frames.mjs target <out-dir> deep near low play side stern
node docs/screenshots/issue-2255/step-1/frames.mjs clip <out-dir> Clarion
node docs/screenshots/issue-2255/step-1/frames.mjs fleet <out-dir>
```

On the GTX 1070 [step 1's run](../step-1/gpu/run.sh) takes every drive, for any two revisions, in
about 15 minutes:

```bash
BEFORE=088505a39 AFTER=5c8b950de OUT=.dev-loop/2272/run HULL=Clarion \
  CAMERAS='deep near low play side stern' bash docs/screenshots/issue-2255/step-1/gpu/run.sh
```

Related: [the targets](../README.md) · [step 1](../step-1/README.md) ·
[factions.md](../../../factions.md#the-knights-blade-and-instrument-mirrored)
