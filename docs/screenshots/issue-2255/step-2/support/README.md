# Issue 2255, step 2: the five support hulls

The Verger, the Cantus, the Antiphon, the Offertory and the Chorister wear
[the Knights' cut](../../../../asset-prompts-3d.md#the-knights-cut--spec-2272)
([#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274)). They are the last five of the
eleven flat-backed hulls. [The five that fight](../fighting/README.md) came before them, and
[the Clarion](../README.md), whose cut the owner accepted on 24 December 2026, before those.

**A software rasteriser drew every frame here** (SwiftShader, the live client). They guided the work.
The five are offered for acceptance on the GTX 1070's frames, asked for on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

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

## What it leaves

- **The GTX 1070's run,** asked for on
  [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637). The Chorister's table is
  13 % of its plan, where the Clarion's are 1.3 %, so the run counts what burns with every lamp out.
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

Related: [the pilot](../README.md) · [the fighting hulls](../fighting/README.md) ·
[the targets](../../README.md) · [The Knights' cut](../../../../asset-prompts-3d.md#the-knights-cut--spec-2272) ·
[factions.md](../../../../factions.md#the-knights-blade-and-instrument-mirrored)
