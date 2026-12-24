# Issue 2255, step 2: the five support hulls

The Verger, the Cantus, the Antiphon, the Offertory and the Chorister wear
[the Knights' cut](../../../../asset-prompts-3d.md#the-knights-cut--spec-2272)
([#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274)). They are the last five of the
eleven flat-backed hulls. [The five that fight](../fighting/README.md) came before them, and
[the Clarion](../README.md), whose cut the owner accepted on 24 December 2026, before those.

**The owner accepted the five on 24 December 2026, as built**, on the GTX 1070's frames
[below](#on-the-gtx-1070). A software rasteriser drew every other frame here (SwiftShader, the live
client): they guided the work.

![The five at the nearest camera at High, before and built](near.jpg)

## One navy, and five hulls

![The Clarion and the five on the lit table, from four cameras](navy-table.jpg)

Each of these carries something the ridge has to give way to:

| Hull | Its stones, stern to bow | Its back | What it keeps |
| --- | --- | --- | --- |
| Verger, 100 m | 13, 13 and 12 m: one to a bay of the hold | A hold: a flank wall over a bilge, under two shallow facets | The hatches, the dome, the frames, which follow the new section, and the heavy keel |
| Cantus, 80 m | None: its back is the node's | A low ridge that swells up to a level rail for the two seams | The node and its cradle |
| Antiphon, 110 m | 7, 5.5 and 4 m, ahead of the deck | Low, so the deck lies on it | The landing deck, its ring and its bays |
| Offertory, 120 m | 5, 6, 7 and 8 m, along the grip | Low, so it passes under the cradles | The flight deck, both cradles and the fore spine's unlit lamp |
| Chorister, 50 m | One great stone, 15.6 by 9.7 m: its dome | Two ridges, one each side of the stone | Three segments, the cage, the gun rails and a point at each end |

## The frames

| Frame | What it shows |
| --- | --- |
| [`near.jpg`](near.jpg) | The nearest camera, 250 m, at High: before and built |
| [`low.jpg`](low.jpg) | Low off the bow, at High |
| [`side.jpg`](side.jpg) | Low and square abeam, at High |
| [`stern.jpg`](stern.jpg) | From the port quarter, at High |
| [`lowq.jpg`](lowq.jpg) | Near, and low off the bow, at Low |
| [`navy-table.jpg`](navy-table.jpg) | The Clarion and the five on the lit table |
| [`match.jpg`](match.jpg) | The twenty Knights hulls at Home, Close and Survey with the HUD on: none of the ten cut, and all ten |
| [`swing.mp4`](swing.mp4) | A clip: the camera round the Offertory at High, 48 stills at 12 a second |

One model serves both qualities, so the shape moves Low too, which draws no plates and no pale line.
There the facets toward the camera go dark, and the stones' tables carry the violet.

## What a script measured

`node docs/screenshots/issue-2255/step-2/held.mjs 9c904b373 verger cantus antiphon offertory chorister`,
before → now:

| Measured | Verger | Cantus | Antiphon | Offertory | Chorister |
| --- | --- | --- | --- | --- | --- |
| Parts | 34 → 39 | 27 → 27 | 31 → 36 | 31 → 39 | 20 → 22 |
| Triangles | 954 → 1562 | 424 → 712 | 696 → 1248 | 1260 → 1864 | 296 → 660 |
| Finishes | 5 → 6 | 5 → 5 | 4 → 5 | 6 → 7 | 4 → 5 |
| Lamps, and those that moved | 6, none moved | 8, none moved | 3, none moved | 4, none moved | 3, none moved |
| Lamps that show less than they did | none | none | none | none | none |
| Light from above, m² | 13.9 → 13.9 | 25.5 → 27.1 | 2.4 → 2.4 | 9.1 → 9.1 | 3.4 → 3.4 |
| Unlit lamps from above, m² | 0.6 → 0.6 | – | – | 42.1 → 42.0 | – |
| Plan overlap | 100.00 % | 100.00 % | 100.00 % | 100.00 % | 100.00 % |
| Hull to the eye, near | 93 % | 90 % | 95 % | 93 % | 87 % |
| Hull to the eye, low | 90 % | 84 % | 85 % | 86 % | 85 % |
| Hull to the eye, abeam | 94 % | 86 % | 86 % | 85 % | 91 % |
| The crown turns, degrees | 27.5 to 28.0 | 26.8 to 53.7 | 14.2 to 16.3 | 10.2 to 15.9 | 26.6 to 30.0 |
| The shoulder turns, degrees | 45.2 to 46.0 | 3.9 to 18.0 | 27.6 to 29.4 | 27.7 to 31.9 | 26.1 to 29.0 |
| Open shells | 7 → 4 | 4 → 2 | 4 → 0 | 4 → 0 | 4 → 0 |
| Parts that touch nothing | none | 4 | none | none | 2 |

- **No lamp moved,** by corner, normal or strength, and none shows less from above, near, low or
  abeam. More of the Verger's hatches shows near and from low. So does more of the Cantus's after seam,
  3.0 m² from above for 1.2, past a raked fin where a box stood.
- **The outline from above is held** on each, to the hundredth of a per cent. On the chart's own outline
  of the Offertory one pair of points moves 1.5 m along the keel, at the same beam: three neighbouring
  stations read one beam there, and rounding settles which of them is kept.
- **The unlit lamps,** which a later band lights, show as much from above. From the player's camera the
  Offertory's guard edges show 12 m² for 18 and from low 7.5 for 16, since a strip on a ground edge is
  thin from its side. So the under-way light should not be sized on the old strips.
- **The hulls are smaller to the eye** from low and abeam, as the Clarion is: a box and a slab show more
  of themselves than a blade does.
- **What touches nothing touched nothing before:** the Cantus's four cradle feet and the Chorister's two
  gun rails. The Chorister's drive did too, and is seated now.
- **No plate burns.** With every lamp out, none of the 60 views [glare.mjs](../../step-1/glare.mjs) takes of
  the five burns, before or built.
- **Draws and triangles.** Four of the five gain the stone's table, a finish of its own. So the navy's
  twenty hulls hold 107 materials, a draw call each, where they held 103 with the fighting hulls cut and
  98 before those. The staged roster, all twenty at the forty-berth ceiling, draws 157, 146 and 160 calls
  at Low where it drew 154, 142 and 155, and 172,126 triangles at most for 169,710. Gate 6 allows 150
  and 400,000, and [#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319) takes it up.
- **Vertices.** The twenty High templates hold 42,983 in 1.88 MB, where they held 37,348 in 1.64 with
  the fighting hulls cut and 31,712 in 1.40 before those ([high.mjs](../../step-1/high.mjs)).

## What the reviews turned

A `hull-reviewer` read each hull and failed none. The Verger, the Cantus and the Offertory were mended
on its notes, and a second one passed those three:

- **The Verger's wing hid its shoulder line.** It stood up to 0.70 m over the line and covered 15 m of it
  a side. The wing lies 0.8 m lower now, and the line runs on whole over it.
- **The Cantus's rail was a dark wall** from low and abeam. Its two seams cannot move, so the rail stands
  at their height, 1.84 m from its foot at most. The back swells up under it now, and 1.29 m is left.
- **The Offertory's fore spine ended square,** 0.84 m tall to both ends. It hid the bow mark from astern.
  It runs down at each end now, as the old ridge did.

**What step 1 left on the Antiphon is closed.** Its wings' root ends stood on the blade's back, with a
short pale line round them. They end inside the hull now.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080, the clip at 1,280 × 720: the tree with the fighting
hulls cut, `a46c58290`, against the build, `a8595c9d8`.

![The five from the nearest camera and low off the bow, before and built](gpu/near-low.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/near-low.jpg`](gpu/near-low.jpg) | Near, and low off the bow, at High: before and built. The Chorister is drawn twice as large |
| [`gpu/side-stern.jpg`](gpu/side-stern.jpg) | Abeam, and from astern |
| [`gpu/lowq.jpg`](gpu/lowq.jpg) | Near, and low off the bow, at Low |
| [`gpu/palettes.jpg`](gpu/palettes.jpg) | The five in the standard palette and the three colour-vision ones, each as drawn and as that eye sees it: the Cantus and the Offertory from 250 m, the others from 900 m |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Offertory, 240 stills at 60 a second, cropped to the middle |

- **Each hull shows its ridge, and its stones where it has them,** near and from astern: a pale table, a
  lit ring round it, and facets of two or three tones. The Verger's three are the largest in a row.
- **The Chorister's dome reads as one cut stone** and does not burn, though its table is 13 % of its plan,
  where the Clarion's are 1.3 %. From above that table is brighter than the dome was, luma 119 for 93.
- **The Cantus's rail is no dark wall,** from low or abeam, at High or at Low. The lit back swells up to it.
- **No hull burns.** With every lamp out the count named 2 of 60 views, and none before. In both, the
  bright pixels stand beside a far ship and not on a hull that was turned. They are a gun's flash: a
  staged hull fires now and then, and its flash is white for a few frames ([below](#a-flash-in-the-count)).
- **The backs are calmer abeam.** Pixels over luma 140 go from 6,284 to 2,714 on the Verger, 4,691 to
  2,274 on the Cantus and 829 to 365 on the Chorister. The two with decks change less.
- **The pale lines are whole and hold still,** on 12 stills of the clip read one after the next.
- **The palettes.** Stones, plates and lamps read apart in all three.
- **Reduced motion.** With the motion off, two frames 20 s apart are the same to the pixel.

Queued GPU milliseconds at High, unpaced, all twenty Knights hulls in the water, two runs of each tree
taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.59, 2.45 | 2.44, 2.42 | 221 to 225 | 220,210 to 224,202 |
| Close | 2.90, 2.87 | 2.92, 2.89 | 187 to 191 | 208,952 to 211,964 |
| Low | 2.42, 2.43 | 2.46, 2.44 | 198 to 202 | 212,116 to 215,300 |
| Survey | 2.04, 2.03 | 2.05, 2.05 | 243 to 249 | 229,434 to 234,978 |

**The cut costs nothing that shows over the runs' spread.** The calls and the triangles are each tree's
most. [timing.json](gpu/timing.json) holds every reading.

### A flash in the count

[glare.mjs](../../step-1/glare.mjs) takes one frame a view, so it can catch a shot. Read on every frame
for a minute, the white marks last about ten, drift off a far hull's bow and fade, with the camera still
as with it moving. That is the flash [gunFire.ts](../../../../../packages/frontend/src/game/gunFire.ts)
draws: ten particles over 320 ms, white-hot first. So look at a flagged view before quoting it.

## What it leaves

- **The draws at Low,** in
  [#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319).
- **The Chorister's guard roots.** 0.22 m² of each one's closed end shows ahead of the segment it stands
  on, where the plate's corner showed. Carried in, the root would widen the plan by 0.18 m².
- **A few gaps in the Cantus's pale line.** Along the chine it stops short over 1.3 of the 51 m that shows
  from the home camera, where a twisted facet's two halves turn a degree or more. The review accepted it.

## Taking the frames

[frames.mjs](../../step-1/frames.mjs) says how, and what its `staging.patch` is for. All of it stands on
the servers started with `STAGE=roster`, but for the clip, which wants them without:

```bash
node docs/screenshots/issue-2255/step-1/frames.mjs hulls <out-dir> Verger Cantus Antiphon Offertory Chorister
node docs/screenshots/issue-2255/step-1/frames.mjs fleet <out-dir>
node docs/screenshots/issue-2255/step-1/glare.mjs <out-dir> Verger,Cantus,Antiphon,Offertory,Chorister
node docs/screenshots/issue-2255/step-1/frames.mjs clip <out-dir> Offertory
```

On the GTX 1070 [step 1's run](../../step-1/gpu/run.sh) takes every drive, for any two revisions:
`HULLS='Verger Cantus Antiphon Offertory Chorister'` names the hulls, for the count too, and
`HULL=Offertory` the clip's. `TIMED=roster` times all twenty, since the opening fleet has none of these.
Thirteen drives took 12 minutes, and [the palettes' run](../../step-1/promotion/promotion.sh) two more.

Related: [the pilot](../README.md) · [the fighting hulls](../fighting/README.md) ·
[the targets](../../README.md) · [The Knights' cut](../../../../asset-prompts-3d.md#the-knights-cut--spec-2272) ·
[factions.md](../../../../factions.md#the-knights-blade-and-instrument-mirrored)
