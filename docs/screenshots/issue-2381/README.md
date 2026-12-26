# Issue 2381: the Commune's gardens in lines

The Furrow is the garden *Deep Furrow* and *In Writing* are about, and it stood two kelp plants on twelve cells
([#2381](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2381)). The bible calls it "a green terrace on bare
rock, lit from its own pigment, one furrow wide" ([mission-deep-furrow.md](../../mission-deep-furrow.md) §1) and gives the
Commune farm rows ([habitats.md](../../habitats.md) §2). Now a garden's kelp stands in lines. The rule is in
[art-direction.md](../../art-direction.md), "Environmental Shapes", built in `environment.ts` as `GARDEN`.

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), and the light on the right is
[#2369](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2369)'s as well, since `main` draws both maps at Low.

## The target

Nobody had drawn a garden, so these are the four forms tried, from one camera: x 1,875, z 2,125, 1,100 m out, pitch 28, yaw
0. They are on *Look Calls* for the owner to name one. The build is held to the fourth until then.

![Four forms of the Furrow at High: two plants as the scatter had it; one row; rows with one plant in three lit, a lattice of lamps; rows with every plant lit, as built](options.jpg)

## The frames

![The Furrow from 1,100 m: before, two stalks on a dark green terrace; after, four lit lines of kelp under the cleft's wall](furrow.jpg)

![Among its lines, 620 m](furrow-low.jpg)

![*In Writing*, where the second furrow has been sown: six lines, two of them on ground that was bare rock](sown.jpg)

![The Kell Shoulder, *Thin Water*'s way home: before, kelp here and there; after, the home terrace's outer rows](kell.jpg)

![*Thin Water*'s opening view, with the HUD: the column musters over five lit lines](kell-home.jpg)

[sown-moving.webp](sown-moving.webp) is the camera coming down to the sown garden. [capture.mjs](../issue-2366/capture.mjs)
holds the stills' cameras. The clip's runs from x 2,000, z 1,900, 2,000 m out at pitch 48 and yaw -12, to x 1,850, z 2,200,
560 m out at pitch 13 and yaw 26.

## Low

![The Furrow at Low](furrow-lowq.jpg)

Low moves here on purpose: the scatter is both qualities'. The other 21 shipped maps stand exactly the props they stood
at `ce3a9c49c`, the commit before this change, at both qualities. What moved them since `main` is the other issues'.

## The counts

| | `main` | This branch | Triangles of props at Low, of 120,000 |
| --- | --- | --- | --- |
| The Furrow, twelve cells | 2 | 36 | 26,587 |
| The same, once the second is sown, eighteen cells | 3 | 54 | 33,767 |
| The Kell Shoulder, 43 cells | 19 | 129 | 58,948 |

`packages/frontend/test/environment.test.ts` holds the lines, that none stands over a step or under a roof, that a furrow
stands its own as it is sown and moves no other plant, and that nobody's wreck lies in a garden.
`packages/backend/test/environmentBudget.test.ts` holds both maps inside gate 6 with no cut.
