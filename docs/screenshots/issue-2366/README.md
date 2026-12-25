# Issues 2366 and 2373: kelp in the marked beds, and props in places

A marked kelp bed drags a hull, hides it and pays, and almost nothing grew in one
([#2366](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2366)). Props rolled each cell alone,
so no spot on a map was a place ([#2373](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2373)).
The rules are in [graphics-standards.md](../../graphics-standards.md) gate 1 and gate 6,
[art-direction.md](../../art-direction.md) "Environmental Shapes" and [hazards.md](../../hazards.md) §4.

Every frame here is the software rasteriser's, `main` at `c4bcaba82` on the left. None is offered for
acceptance: the named GPU's are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The target

[target-bed.jpg](target-bed.jpg) and [target-garden.jpg](target-garden.jpg): the mock-ups the owner saw in
the map review on 25 December 2026, with the crater's own kelp stands put in Ventfront's beds by hand. The
animals in them are [#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367)'s.

## High

![The north-west apron bed from 620 m, 15 degrees: before, six lone columns; after, groves of dark stands with lit columns among them](high-bed.jpg)

![The north garden's shelf: before, one coral stone and no kelp; after, a lit grove on its top](high-garden.jpg)

![Survey: before, lights sprinkled evenly; after, a bed, a garden and vent fields that each read as one place](high-survey.jpg)

![The maze from the south: before, single columns all over; after, groves along the kelp walls](high-maze.jpg)

![Home, with the HUD](high-home.jpg)

![The same bed gripping, and open: its kelp lies on the ground and its glow has left the water](high-bed-open.jpg)

The open frame has the phase set by hand in the page, since a cutter takes six seconds and a hull. The
[clip](high-bed-moving.webp) is the camera coming down to that bed.

## Low

![The bed at Low](low-bed.jpg)

![The garden at Low](low-garden.jpg)

![Survey at Low](low-survey.jpg)

Low moves on purpose here: the scatter is both qualities'. It stands the clusters and none of the stands.

## The counts

| | Before | After |
| --- | --- | --- |
| Kelp clusters in Ventfront's six beds | 2, 4, 4, 5, 0, 0 | 14, 14, 14, 14, 14, 13 |
| The crater's stands in them, at High | none | 13, 13, 13, 13, 3, 3 |
| Kelp clusters in the Labyrinth's two beds | 14, 14 | 28, 28 of their own |
| Kelp clusters in Marr Plateau's three gardens | 2, 4, 9 | 14, 14, 14 of their own |
| From a prop to its third neighbour, Ventfront, median | 342 m | 150 m |
| The same on the Rift, and in the Labyrinth | 478 m, 378 m | 187 m, 159 m |
| Prop triangles, Ventfront, the tightest map, of 120,000 | 115,802 | 117,624 |
| Triangles a frame at Survey, Ventfront, High | 252,544 | 805,728 |

`packages/backend/test/environmentBudget.test.ts` holds the beds, the budgets and the ten opening views on
the shipped maps. `packages/frontend/test/environment.test.ts` holds the rules, and
`environmentModels.test.ts` holds a bed lying down with its public phase.
