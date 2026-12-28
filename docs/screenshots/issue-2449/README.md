# Issue 2449: the Ventfront Divide's cliffs, worn and ribbed

The map a new match opens on drew its cliffs as ramps in stairs, along the 250 m cells
([#2449](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2449)). At High it now wears the Kelp Labyrinth's
ground: worn edges, and bare rock in ribs on the faces. [map-visuals.md](../../map-visuals.md) §4 has the rule, under
"The Ventfront Divide's clause". The target is the Labyrinth as the owner accepted it, in
[issue-2417](../issue-2417/gpu/README.md) and [issue-2424](../issue-2424/gpu/README.md).

Every pair is the ground on the cells on the left and as built on the right, at High, 1,600 × 900, in one match from one
camera: the page switches the ground ([divide.mjs](divide.mjs)). **All of it is a software rasteriser's**, so it guides.
The owner accepted the look, with its light, on 28 December 2026, on the GTX 1070's frames
([#2459](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2459)).

**These frames show the ground alone, and its walls dark.** What lights them now came after, and has
[its own page](../issue-2455/README.md). `WAYS="cells dark"` takes these pictures again.

![Six views, before and after: the gap between two bases, a plateau's flank beside the vents, over a reef's end, a reef's side over the vents, the north garden, and a base from the trench. Before, ramps with stair-stepped rims; after, steep cliffs of ribbed rock with curved rims, and the garden a round stack](walls.jpg)

![With the HUD, home and the whole map: the plateaus, the reefs and the gardens have curved rims where they had stairs](hud.jpg)

[walls.webm](walls.webm), 6 s, goes from the gap past the garden to the plateau's flank. It is stills joined at ten a
second, not a recording, so it says nothing about the frame rate.

## The rims

[counts.mjs](counts.mjs) reads every count here and in the next section.

- **They leave the grid.** Over a quarter of the map the cliffs run 9.8 km, and 50 % of that lay along the grid, to
  within 3 degrees. Now it is 22 % of 9.4 km. Of what is left, 40 % is beside a tunnel, whose roof holds the cell edges, and
  42 % is the plateau's rim near the map's edge, where the wander happens to leave a long run nearly straight.
- **They are lines and not teeth.** The mesh split every square the same way. Where a rim crossed the grid the other way
  each square folded across it, and the worn rim came out as a saw. On the two worn maps each square is now split along its
  flatter diagonal, for no more triangles. The free-water study keeps the mesh it was accepted on, at both qualities.

![A reef's far rim three ways: on the cells, a ruled edge; worn with every square split one way, a row of teeth; and as built, one line](rim.jpg)

In the middle of a square as steep as a wall, the mesh lay this far off the ground it draws, in metres as drawn:

| | Split one way | As built |
| --- | ---: | ---: |
| Ventfront Divide | 14.4 | 6.7 |
| Kelp Labyrinth | 8.9 | 5.5 |

A hull's shadow is laid on those triangles, so it reads the same split. Without it a shadow on a cliff breaks:

![Large black test shadows on a cliff painted white: whole as built, and in shards where the shadow does not know how the squares are split](shadow.jpg)

## What stands on the ground

- **Nothing loose stands on a face.** On the cells 26 of 591 props stood on 35 degrees or more, up to 66. Worn, 9 would
  have, and each stands on the nearest level of its own cell instead. The kelp of the beds, the vents and the ore are among
  the 591.
- **The bases stand on more level ground.** On the cells the plateau fell away under 31 % of the Bastion's square and 24 %
  of the Foundry's. Worn, it is 6 to 12 % and 1 to 15 %, seat by seat: the wander differs between the four.
- **Both tunnels stand, and are wider.** 79 % of each floor lies within 25 m of the 1,400 m it is authored at, for 37 %. Half
  way through, that level floor is 440 m wide of 500, for 260. Their sides stay straight, as the Labyrinth's do.

## Hulls beside a cliff

The view lifts a hull that the drawn ground would cover. 24 Corvettes sailed the map's middle for 240 s, from 48 seeds, and
each track was read against both grounds ([lift.mjs](../issue-2417/lift.mjs) `<orders> 48 ventfront-divide`):

| Orders | Lifted, before | After | By over 25 m, before | After | Hulls pushed that far up a wall, before | After |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Along the floor | 31.52 % | 21.38 % | 16.72 % | 6.55 % | 1,076 of 1,152 | 872 |
| At 900 to 2,400 m | 5.80 % | 4.03 % | 2.47 % | 0.82 % | 651 | 309 |
| At 600 m | 1.69 % | 2.03 % | 0.01 % | 0.05 % | 1 | 12 |

- **Fewer hulls are pushed up a wall, and those go further.** A worn face is steep, so a hull that is inside the drawn one
  stands nearer its top: along the floor 482 m at most as drawn, which is the whole wall, for 357. It lasts while the hull
  lies there: along the floor 414 of the 1,152 lay still inside a drawn wall for 10 s or more, for 613 on the cells.
- **At 600 m it happens more often**, and #2449 asked for no more than today. Most of the rise is over the plateaus, whose own
  bumps lift a hull by 10 m at most: level right up to the rim, there is more of them to sail over. A wall drawn into the
  hull's cell is 204 readings of 276,480, for 20. Most of those are four hulls that lay still in an inner corner, which the
  worn ground fills in. Three lay at a reef's end for 21 to 58 s, 17 to 54 m off. One sank beside a plateau for 36 s, up to
  352 m off, where on the cells it was up to 146.

The owner took this trade on the Labyrinth on 27 December 2026, over holding a wall's top from bowing, and here as built on
28 December 2026. [#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453) is to end the jump itself, on
every map.

## How dark the views are

The share of the frame under 2 % of white ([sheet.py](../issue-2417/sheet.py)):

| | Before | After |
| --- | ---: | ---: |
| The gap between two bases | 50.7 % | 45.6 % |
| A plateau's flank | 47.1 % | 42.0 % |
| Over a reef's end | 51.5 % | 41.1 % |
| A reef's side | 56.7 % | 56.8 % |
| The north garden | 55.5 % | 54.8 % |
| A base from the trench | 49.3 % | 45.8 % |

A worn top stays level to its rim, where the cells' sloped away into the dark, so most views are a little lighter.

**The walls themselves stood nearly black** on this ground, by a rule the owner had accepted: no reef grew deeper than 1,800 m,
and these walls start at 2,600. On 28 December 2026 the owner had their foot lit
([#2455](../issue-2455/README.md)).

## What does not move

By `node tools/render-stack/framediff.mjs <view>-main.png <view>-branch.png --floor=<view>-main-again.png --area=frame`,
at 1,200 × 675 with reduced motion on, the mean of each pixel's largest difference, of 255. The frames of this change were
taken again with the cliffs' light in:

| | Two takes of `main` | `main` against this change |
| --- | ---: | ---: |
| This map at Low, the gap ([low/](low)) | 0.18 | 0.12 |
| This map at Low, a plateau's flank | 0.02 | 0.02 |
| The Labyrinth at High, down a corridor ([labyrinth/](labyrinth)) | 0.01 | 0.35 |

**Low does not move. The Labyrinth does, by a hair**: its mesh is split by the new rule too. A few cracks shift at the
corners of its walls, where the mesh had folded, and nothing on their faces. No other ground takes the new split:
`rendererConnView.test.ts` holds the study's triangles at both qualities, and the third map's.

## What it costs

- **Triangles.** 98,304 more in the ground, High's alone, drawn twice with its ink: at the last of the six cameras the frame
  goes from 1,085,112 to 1,284,984.
- **The start of a match.** One build of the ground holds the page 1.0 to 1.3 s in this container, for 0.95 s on the cells.
- **A frame's time** is owed on the GTX 1070, with the ribs' shader on these taller walls.
