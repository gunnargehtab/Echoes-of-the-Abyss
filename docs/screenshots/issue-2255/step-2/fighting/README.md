# Issue 2255, step 2: the five fighting hulls

The Lance, the Reciter, the Responsory, the Herald and the Versicle wear
[the Knights' cut](../../../../asset-prompts-3d.md#the-knights-cut--spec-2272)
([#2273](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2273)). The Clarion was
[the pilot](../README.md), and the owner accepted its cut on 24 December 2026, for the ten hulls that
follow it.

**The owner accepted the five on 24 December 2026, as built**, on the GTX 1070's frames
[below](#on-the-gtx-1070). A software rasteriser drew every other frame here (SwiftShader, the live
client): they guided the work.

![The five at the nearest camera at High, before and built](near.jpg)

## One navy, and five hulls

![The Clarion and the five on the lit table, from four cameras](navy-table.jpg)

The ridge, the ground wings, the stones in shadow indigo and the raked fin are the navy's. The rest is
each hull's own:

| Hull | Its stones, stern to bow | Its back | What it keeps |
| --- | --- | --- | --- |
| Lance, 95 m | 8, 8, 8 and 8 m: a rank of four alike | The Clarion's section, its joins square to the keel | The spike, the rail and the crossguard at 45° |
| Reciter, 100 m | 9.3, 7.5, 5.6 and 3.7 m: shorter toward the needle | Flatter, since the drive seam lies on it | The needle and its plates |
| Responsory, 95 m | 5, 7 and 9 m: the Clarion's row, broken off at the rings | A short steep flank under the navy's roof, since the nav marks and the barrel lie on it | The two rings, the barrel and the array |
| Herald, 65 m | 10 and 10 m: a pair, as its tines are | Joins that sweep toward the bow, as the fork does | The fork, now ground to three edges a tine, and the crystal in its throat |
| Versicle, 22 m | 1.8, 2.6 and 3.4 m: longer toward the point | The cut's metres at a craft's size | The dagger's point, and the plan the Offertory's cradles are cut to |

## The frames

| Frame | What it shows |
| --- | --- |
| [`near.jpg`](near.jpg) | The nearest camera, 250 m, at High: before and built |
| [`low.jpg`](low.jpg) | Low off the bow, at High |
| [`side.jpg`](side.jpg) | Low and square abeam, at High |
| [`stern.jpg`](stern.jpg) | From the port quarter, at High |
| [`lowq.jpg`](lowq.jpg) | Near, and low off the bow, at Low |
| [`navy-table.jpg`](navy-table.jpg) | The Clarion and the five on the lit table |
| [`match.jpg`](match.jpg) | The twenty Knights hulls at Home, Close and Survey with the HUD on, before and built |
| [`swing.mp4`](swing.mp4) | A clip: the camera round the Responsory at High, 48 stills at 12 a second |

One model serves both qualities, so the shape moves Low too, which draws no plates and no pale line.
There the facets toward the camera go dark, and the stones' tables carry the violet. The Versicle is
130 pixels long at the nearest camera, so its stones are the smallest here: 2.4, 3.4 and 4.5 pixels
wide.

**The dark bars across the Reciter's lance at Low are gone,** and the lance did not change. They were a
hole in the glow. At Low a lamp drawn before the plate that hides it still keeps the glow off that
plate, and this model names its finishes in another order now
([#2321](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2321)).

The lit table is brighter than the game. On a hull as small as the Versicle the pale lines, which
keep their width, cover most of it there.

## What a script measured

`node docs/screenshots/issue-2255/step-2/held.mjs 9c904b373 lance reciter responsory herald versicle`,
before → now:

| Measured | Lance | Reciter | Responsory | Herald | Versicle |
| --- | --- | --- | --- | --- | --- |
| Parts | 21 → 28 | 23 → 33 | 48 → 55 | 15 → 18 | 11 → 16 |
| Triangles | 396 → 916 | 336 → 1004 | 1188 → 1744 | 272 → 620 | 216 → 604 |
| Finishes | 6 → 7 | 5 → 6 | 5 → 6 | 6 → 7 | 5 → 6 |
| Lamps, and those that moved | 2, none moved | 7, none moved | 7, none moved | 2, none moved | 1, none moved |
| Lamps that show less than they did | none | none | none | none | none |
| Light from above, m² | 10.2 → 10.2 | 26.8 → 26.8 | 32.9 → 32.9 | 5.7 → 5.8 | 0.9 → 0.9 |
| Unlit lamps from above, m² | 84.6 → 86.5 | – | – | 16.6 → 16.6 | 2.5 → 2.6 |
| Plan overlap | 100.00 % | 100.00 % | 100.00 % | 100.00 % | 100.00 % |
| Hull to the eye, near | 87 % | 87 % | 97 % | 86 % | 84 % |
| Hull to the eye, low | 82 % | 79 % | 95 % | 77 % | 76 % |
| Hull to the eye, abeam | 87 % | 78 % | 93 % | 75 % | 85 % |
| The crown turns, degrees | 29.1 to 30.0 | 27.9 to 28.0 | 25.0 to 29.6 | 26.7 to 30.0 | 29.7 to 30.0 |
| The shoulder turns, degrees | 28.3 to 29.0 | 28.1 to 28.3 | 52.2 to 54.7 | 26.8 to 32.7 | 28.7 to 29.0 |
| Open shells | 5 → 2 | 5 → 2 | 1 → 0 | 3 → 0 | 3 → 0 |
| Parts that touch nothing | none | none | 10 | none | none |

- **No lamp moved,** by corner, normal or strength, and none shows less from above, near, low or
  abeam. From the quarter the Reciter's raked fin hides more of its far wing lamp than the box fin did:
  16 to 35 % more of it, 18° to 30° abaft the beam and 15° up.
- **The outline from above is held** on each, to the hundredth of a per cent.
- **The unlit lamps,** which a later band lights, show as much from above. From the player's camera the
  Lance's guard edges show 28 m² for 41 and the Herald's tine seams 14 for 25, since a strip on a ground
  edge is thin from its side. So the under-way light should not be sized on the old strips.
- **The hulls are smaller to the eye** from low and abeam, as the Clarion is: a box and a slab show more
  of themselves than a blade does.
- **The ten parts that touch nothing** are the Responsory's rings on their cradles, which stood free
  before. [#2314](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2314) has since given
  each cradle an arm.
- **No plate burns.** With every lamp out, none of the 60 views [glare.mjs](../../step-1/glare.mjs) takes
  of the five burns, before or built.
- **Draws and triangles.** The navy's twenty hulls hold 103 materials for 98, a draw call each, since a
  stone's table is a finish of its own. The staged roster, all twenty at the forty-berth ceiling, draws
  154, 142 and 155 calls at Low where it drew 149, 137 and 151, and 169,710 triangles at most for
  167,230. Gate 6 allows 150 and 400,000: a fleet of every kind stood at the line before this, and
  [#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319) takes it up.
- **Vertices.** The twenty High templates hold 37,348 in 1.64 MB, where they held 31,712 in 1.40
  ([high.mjs](../../step-1/high.mjs)).

## What the reviews turned

A `hull-reviewer` read each hull and failed two. The Lance passed on its second reading, and so did the
Responsory. No gate saw what they found, and
[cut.test.mjs](../../../../../tools/hull-models/test/cut.test.mjs) holds the first five now:

- **A wing's closed root end over the skin.** A pressed spar's flank stood upright and buried it, and a
  ground flank falls away. The Lance showed 2.6 m² a side, with a pale line round it.
- **A pale line through dark crystal.** The wing's own edge lay in the front face of the strip over it.
- **Stones that read as smooth bars,** on the Lance and the Responsory. Their facets met at 21°, under
  the 25° where the client draws its line.
- **A channel that closed ahead of the Versicle's stones,** because the builder dropped a station in
  silence.
- **Seams, seats and transoms that no test judged,** left to other builders by name.
- **A body with no light on it.** The Responsory's first flank stood at 57.5° and filled the hull's side: a
  dark wall between pale wings, on the live frames alone. The flank is a quarter of the half-beam wide
  now, under a roof at the navy's 15°.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080, the clip at 1,280 × 720: `main` before the cut,
`4c380c632`, against the build, `a46c58290`.

![The five from the nearest camera and low off the bow, before and built](gpu/near-low.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/near-low.jpg`](gpu/near-low.jpg) | Near, and low off the bow, at High: before and built. The Versicle is drawn twice as large |
| [`gpu/side-stern.jpg`](gpu/side-stern.jpg) | Abeam, and from astern |
| [`gpu/lowq.jpg`](gpu/lowq.jpg) | Near, and low off the bow, at Low |
| [`gpu/palettes.jpg`](gpu/palettes.jpg) | The Reciter, the Clarion, the Responsory and the Lance in the standard palette and the three colour-vision ones |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Responsory, 240 stills at 60 a second, cropped to the middle |
| [`gpu/arms.jpg`](gpu/arms.jpg) | The Responsory's rings, free and on the arms of #2314 |

- **Each hull shows its ridge and its stones,** near, low and from astern: a pale table, a lit ring round
  it, and facets of two or three tones. The Versicle's three are too small
  for facets: near they are a pale mark on violet each, and from low dark bumps.
- **The Responsory's flank is no dark wall.** Near, amidships, its median luma goes from 43 to 56 of 255.
  Abeam the side under the rings is as dark as it was, 17 to 19. Low off the bow it is darker, 32 to 21,
  under a roof that is lit.
- **The pale lines are whole and hold still,** on 12 stills of the clip read one after the next.
- **Nothing burns.** With every lamp out, 0 of 60 views. The count named 1 before, of the Herald, and that
  was [a far ship's gun flash](../support/README.md#a-flash-in-the-count). Abeam, a third of the Lance's
  bright wash is left: 1,157 pixels over luma 140, for 3,469.
- **The palettes.** Stones, plates and lamps read apart in all three, on the four hulls filmed close. From
  the 10th to the 90th percentile of CIE L\*, each read as its own eye sees it, the Reciter's back spans
  23 in each, for 27 in the standard one.
- **Reduced motion.** With the motion off, two frames 20 s apart are the same to the pixel.

Queued GPU milliseconds at High, unpaced, all twenty Knights hulls in the water, two runs of each tree
taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.43, 2.44 | 2.43, 2.44 | 216 to 221 | 215,826 to 220,210 |
| Close | 2.86, 2.89 | 2.88, 2.88 | 182 to 188 | 206,366 to 208,948 |
| Low | 2.42, 2.41 | 2.41, 2.43 | 193 to 198 | 209,536 to 212,116 |
| Survey | 2.00, 2.03 | 2.03, 2.03 | 237 to 243 | 224,086 to 229,430 |

**The cut costs nothing that shows over the runs' spread.** The calls and the triangles are each tree's
most. [timing.json](gpu/timing.json) holds every reading.

**The arms hold the rings.** The Responsory with the arms of
[#2314](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2314), at `51e6d4fa8`, was filmed the
same evening. Near and from astern each cradle is joined to the hull, with no water between. At Low it is
too. Nothing on it burns in 12 views, and the arms' edges hold still in its clip.

## What it leaves

- **The five support hulls,** cut since in
  [#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274)
  ([frames](../support/README.md)).
- **The Responsory's rings,** which stood 3 m beside the hull and were held by nothing.
  [#2314](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2314) has since given each
  cradle an arm.

## Taking the frames

[frames.mjs](../../step-1/frames.mjs) says how, and what its `staging.patch` is for. All of it stands on
the servers started with `STAGE=roster`, but for the clip, which wants them without:

```bash
node docs/screenshots/issue-2255/step-1/frames.mjs hulls <out-dir> Lance Reciter Responsory Herald Versicle
node docs/screenshots/issue-2255/step-1/frames.mjs fleet <out-dir>
node docs/screenshots/issue-2255/step-1/glare.mjs <out-dir> Lance,Reciter,Responsory,Herald,Versicle
node docs/screenshots/issue-2255/step-1/frames.mjs clip <out-dir> Responsory
```

On the GTX 1070 [step 1's run](../../step-1/gpu/run.sh) takes every drive, for any two revisions:
`HULLS='Lance Reciter Responsory Herald Versicle'` names the hulls, for the count too, and
`HULL=Responsory` the clip's. `TIMED=roster` times all twenty, since the opening fleet has none of these.
The 15 drives took 14 minutes, and [the palettes' run](../../step-1/promotion/promotion.sh) two more.

Related: [the pilot](../README.md) · [the targets](../../README.md) ·
[The Knights' cut](../../../../asset-prompts-3d.md#the-knights-cut--spec-2272) ·
[factions.md](../../../../factions.md#the-knights-blade-and-instrument-mirrored)
