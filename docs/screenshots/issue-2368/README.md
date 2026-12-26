# Issue 2368: the Kelp Labyrinth's walls

93% of this map had one floor, so its maze was on the chart and not in the water, and its bases hung 1,200 m over the
seabed ([#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368)). Its two kelp walls and a terrace under each seat are ground now
([maps.md](../../maps.md), Map Type 2). No cell changed biome.

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![Inside the outer wall, looking to the north-west base: before, a plain; after, a canyon with kelp along both rims](corridor.jpg)

![From over the south wall: before, kelp sprinkled on flat ground; after, two lit walls round the central pocket](overview.jpg)

![The whole map from the south](oblique.jpg)

![The way into the north-west pocket from the corridor: before, open ground and a base hanging over it; after, a doorway under an arch of stone](arch.jpg)

![The same arch from above, over the ring](above.jpg)

![Home, with the HUD: the base stands on its terrace](home.jpg)

## The ground

| | Before | After |
| --- | --- | --- |
| Floors | 1,800 m 93%, 2,600 m 7% | 450 m 11%, 700 m 20%, 1,800 m 63%, 2,600 m 7% |
| Closed to a hull at 600 m | 9% | 20% |
| Water under a base | 1,200 m | 100 m |
| **What a Corvette sails, against the straight line** | | |
| Across the outer wall's middle at 600 m | 0.97, 12 s | 2.03, 24 s |
| The same at 300 m, over the wall | 0.97 | 0.97 |
| Across the inner wall at 1,200 m | 0.96 | 1.91 |
| From beside a seat to the crystal | 0.99, 45 s | 0.99, 45 s |
| From a seat to its neighbour | 0.99 | 0.99 |

A hull stops 25 m short, so a clear line reads just under 1. Every one of these holds its 600 m, 300 m or 1,200 m all the
way. A hull sent along the floor by an ordinary click may not get home at all: over a pocket's 2,600 m most stop
following it, hold their depth and end at the foot of their own terrace. Of 200 random round trips near the first seat 67, and 65
on a second seed, were not home in 300 s, against 67 and 68 on the Rift Corridor, which did it before. That rule is
[#2382](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2382)'s.

The outer wall shut the four corner pockets when it rose: a pocket met the corridor at one point, and the cells on both
sides of that point were wall. It is carried over that corner now, 500 m of stone on a 520 m roof, so a hull at the 600 m
it works at passes under it with no order. Three other answers were declined: a notch open to the surface, which is a
fifth gate; a door at 700 m, which no plain order at 600 m would use; and leaving the pockets shut, which made the step
from one to the corridor behind it three times the straight line.

`packages/backend/test/maps.test.ts` holds the walls by the route a hull takes, the pockets' doors, the terraces, the
four-fold symmetry and the tunnels' mouths. No baseline in `tools/balance/baselines/` plays this map, so none was recorded again. Six
seeded four-navy matches ran to the end on each ground.

## Light

The slope rule refused 136 of the raised walls' 160 kelp cells at first, and the map lost a quarter of its light. Kelp
now grows on the level part of such a cell. At High 5.1% of the ground is lit, against 5.3% before, 8% brighter on
average. Three of the four seats open on fewer lights than they did, since the walls stand between them and the maze.
