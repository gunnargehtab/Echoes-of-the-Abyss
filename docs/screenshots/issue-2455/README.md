# Issue 2455: light at the foot of the Ventfront Divide's cliffs

The Divide's worn cliffs ([issue-2449](../issue-2449/README.md)) stood nearly black at High, so their ribs hardly showed
([#2455](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2455)). What stands at their foot lights them now: vents
along the rift, living coral on the open water, and nothing in a trench. [art-direction.md](../../art-direction.md) has the
rule, "On worn ground the floor says what lights a wall".

**The target is the owner's pick of 28 December 2026**, the fourth of four mock-ups. All of it is a software rasteriser's, so
it guides and is not offered for acceptance. What it owes the GTX 1070 is on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![The owner's pick on the left and the build on the right, from three cameras: a plateau's flank, orange where it faces the rift and teal round the corner; a reef's side, orange from the chimneys at its foot; and the gap between two bases, its cliffs teal](target.jpg)

Below, `main` is on the left and this change on the right, at High, 1,600 × 900, in one match from one camera: the page
switches the ground ([divide.mjs](../issue-2449/divide.mjs)).

![Six views: the gap between two bases, a plateau's flank, over a reef's end, a reef's side, the north garden, and a base from the trench. Before, ramps in stairs, dark but for a vent here and there; after, steep ribbed cliffs lit orange or teal from their foot, and the base's own cliff, over a trench, dark](walls.jpg)

![With the HUD, home and the whole map: the cliffs' feet draw the rift in orange and the gaps in teal, and the hazards' rims read over both](hud.jpg)

![Three near views: chimneys at a cliff's foot with their smoke rising up the lit rock, a lit face as near as a ring lies, and coral at the foot of another](near.jpg)

[walls.webm](walls.webm), 6 s, goes from the gap past the garden to the plateau's flank and the rift. It is stills joined at
ten a second ([clip.mjs](../issue-2417/clip.mjs)), not a recording, so it says nothing about the frame rate.
[stands.mjs](stands.mjs) reads the counts below.

## Against the target

- **It is the pick, view for view.** The three pictures' means are 25.0, 19.5 and 15.1 of 255 as displayed, for the
  mock-up's 25.2, 19.6 and 15.9 ([light.py](../issue-2424/light.py) on `target.jpg`).
- **No coral hangs on a cliff.** In the mock-up a few did, where two walls meet. Everything now stands within 36 m of its own
  floor's depth, 8 m as drawn, so 391 stand for the mock-up's 398, in the same 72 groups.
- **The chimneys stand plumb.** In the mock-up they leaned with the ground, which is as steep as 61 degrees under one by a
  wall, and their smoke rose beside their mouths.

## Reading a ship before a lit cliff

![Two Caissons in the four palettes, standard, deuteranopia, protanopia and tritanopia, one before a cliff the vents light and one before the coral's: hull, lamps and ring stand out in each, the ring faintest where the ship's own beam crosses the brightest rock, and on the right the brine's thin rim crosses the lit cliff](ships.jpg)

**The hulls, their lamps and their rings stand out in all four.** One hazard's rim crosses a lit face, the toxic brine's. It is
thin, red or rust by the palette, and it reads: at the lower left of each picture in the right column it runs down the coral's
cliff. It passes 2 m from the nearest colony, and no rim comes nearer than 236 m to a group of vents.

A ring wears its ship's loudness, in one of three inks a palette. [marks.py](marks.py) reads how much of a view is under 3:1
against each: a [lit face](face) as near as a ring lies, and vents the owner has accepted on the GTX 1070, on this map's rift
([issue-2247](../issue-2247/README.md)) and in the crater ([issue-2216](../issue-2216/README.md)).

| Palette | Ink | A lit face | This map's vents | The crater's vents, two views |
| --- | --- | ---: | ---: | ---: |
| Standard | Quiet, green | 20.3 % | 15.7 % | 10.3 %, 28.5 % |
| | Mid, amber | 9.3 % | 11.5 % | 7.1 %, 21.0 % |
| | Loud, red | 32.7 % | 20.5 % | 15.1 %, 38.9 % |
| Deuteranopia | Quiet | 18.6 % | 16.1 % | 11.8 %, 30.5 % |
| | Mid | 18.4 % | 16.0 % | 11.8 %, 30.4 % |
| | Loud | 2.1 % | 7.5 % | 4.7 %, 13.8 % |
| Protanopia | Quiet | 18.6 % | 16.0 % | 11.8 %, 30.5 % |
| | Mid | 18.5 % | 16.0 % | 11.8 %, 30.4 % |
| | Loud | 2.1 % | 7.4 % | 4.8 %, 13.8 % |
| Tritanopia | Quiet | 12.4 % | 13.4 % | 8.8 %, 25.2 % |
| | Mid | 55.4 % | 63.7 % | 90.8 %, 93.1 % |
| | Loud | 18.5 % | 15.9 % | 11.7 %, 30.7 % |

So a mark is no harder to read over a lit cliff than over vents the owner took: each share is inside theirs or under it. The
face's brightest hundredth is about half as bright, 0.27 of white for 0.46 to 0.58.

## How dark the views are

The share of the frame under 2 % of white ([sheet.py](../issue-2417/sheet.py)):

| | `main` | Worn, unlit | As built |
| --- | ---: | ---: | ---: |
| The gap between two bases | 50.5 % | 45.6 % | 32.1 % |
| A plateau's flank | 47.3 % | 42.0 % | 9.5 % |
| Over a reef's end | 51.3 % | 41.1 % | 32.1 % |
| A reef's side | 56.8 % | 56.8 % | 28.1 % |
| The north garden | 55.5 % | 54.8 % | 44.7 % |
| A base from the trench | 48.9 % | 45.8 % | 41.7 % |

## What does not move

- **No other map stands anything new.** `stands.mjs digest` prints the same line before the light and after for the other 24:
  every shipped map, every mission and the study's two. The Divide keeps its 591 props where they stood.
- **The Labyrinth keeps its 71 colonies**, prop for prop.
- **Low stands none of it**, and draws as `main` does: 0.12 of 255 at the gap for 0.18 between two takes of `main`, and 0.02
  for 0.02 at a plateau's flank ([issue-2449](../issue-2449/README.md), "What does not move").

## What it costs

- **391 props and 100,198 triangles**, High's alone.
- **72 lights**, 264 for 192. A ship's surface pays for the lights that reach its own cell. The fullest on the map still has
  11. In the 250 m beside a cliff the fullest has 10, for 7. On the Labyrinth, as accepted, those are 13 and 11.
- **99 more columns of smoke.**
- **A frame's time** is owed on the GTX 1070.
