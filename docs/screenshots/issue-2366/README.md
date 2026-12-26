# Issue 2366: kelp in the marked beds

A marked kelp bed drags a hull, hides it and pays, and almost nothing grew in one ([#2366](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2366)). Now each stands a
grove you can see at both qualities, and lies down with the bed's public phase. The rules are in
[graphics-standards.md](../../graphics-standards.md) gates 1 and 6 and [hazards.md](../../hazards.md) §4.

Every pair is `main` at `5eba71fef` on the left and this branch at `79515e467` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The target

[target-bed.jpg](target-bed.jpg) and [target-garden.jpg](target-garden.jpg): the mock-ups of the map review of
25 December 2026, with the crater's own kelp stands put in Ventfront's beds by hand. The animals in them are
[#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367)'s.

## High

![The north-west apron bed from 620 m, 15 degrees: before, six lone columns; after, groves of dark stands with a few lit columns among them](high-bed.jpg)

![The north garden's shelf: before, one coral stone and no kelp; after, a lit grove on its top, a ray and lanterns over it and a shoal beyond](high-garden.jpg)

![Survey: before, lights sprinkled evenly; after, a bed, a garden and vent fields that each read as one place](high-survey.jpg)

![Home, with the HUD](high-home.jpg)

![The same bed gripping, and open: its kelp lies on the ground and its glow has left the water](high-bed-open.jpg)

The open frame, on the right, has the phase set by hand in the page, since a cutter takes six seconds and a hull. The
[clip](high-bed-moving.webp) is the camera coming down to that bed.

[capture.mjs](capture.mjs) holds the cameras of this page and of the seven beside it, and how to run them.

## Low

![The bed at Low](low-bed.jpg)

![Survey at Low](low-survey.jpg)

Low moves on purpose: the scatter is both qualities'. It stands the clusters and none of the stands.

## The counts

| | Before | After |
| --- | --- | --- |
| Kelp clusters in Ventfront's six beds | 2, 4, 4, 5, 0, 0 | 14, 14, 14, 14, 14, 13 |
| The crater's stands in them, at High | none | 13, 13, 13, 13, 3, 3 |
| Kelp clusters in the Labyrinth's two beds | 14, 14 | 28, 28 |
| Kelp clusters in Marr Plateau's three gardens | 2, 4, 9 | 14, 14, 14 |
| Prop triangles at Low, Ventfront, the tightest map, of 120,000 | 115,802 | 117,235 |
| Triangles a frame at Survey, Ventfront, Low | 170,160 | 171,595 |
| The same at High | 250,644 | 1,022,096 |

`packages/backend/test/environmentBudget.test.ts` holds the beds and the budgets on every shipped map, and
`packages/frontend/test/environmentModels.test.ts` holds a bed lying down with its public phase.
