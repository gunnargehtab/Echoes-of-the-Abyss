# Issue 2374 on the GTX 1070: the wall under a map's edge

The run [#2397](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2397) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) for the wall drawn as open water at High
([#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374)). It was taken on 27 December 2026 on the
owner's GTX 1070, in Edge at 1,920 × 1,080: `c27021d10`, before the change, against `68769cf5d`, with it.

- **One water stands under the edge line,** with no band and no line at its foot.
- **Low does not move.**
- **Gate 6 does not move:** 2.75 ms of 8 at the dearest of its four cameras, before and built.
- **It matches [the software frames](../built/README.md)** the fix was picked on. The owner accepted it as built
  on Look Calls, on 27 December 2026.

![Before, from a low camera outside the Ventfront Divide: a black wall under the edge line, and a straight line at its foot where the blue water starts](in-before.jpg)

![Built, the same camera: the water under the edge line is one dark blue, and the edge line alone says where the map ends](in-built.jpg)

![Home and Close over the west and the south edge, the low camera and Survey, before and built: the black band under the edge line is the water's blue, and Survey looks the same](edges.jpg)

| Of 255 | The wall | The water under it | Widest step down the frame |
| --- | --- | --- | ---: |
| High, before | (0, 1, 4) | (1, 8, 20) | 10.2 |
| **High, built** | (1, 8, 22) | (1, 8, 20) | 0.3 |
| Low, before and built | (4, 10, 18) | (2, 8, 14) | 2.3 |

At Low, in the boxes over the wall that [the built page](../built/README.md) reads, under 0.005 % of the pixels differ
by more than 2 of 255 between the two trees, as between two takes of the first.

[The clip](wall.mp4), before above built, backs out over the west edge and comes down to 12 degrees in 240 stills.

## Gate 6

Queued GPU time in ms at High on the Ventfront Divide, unpaced, with the HUD's glass off, two drives a tree by turns:

| | Home | Close | Low camera | Survey |
| --- | ---: | ---: | ---: | ---: |
| Before | 2.31, 2.28 | 2.71, 2.78 | 2.35, 2.37 | 2.11, 2.13 |
| Built | 2.30, 2.28 | 2.75, 2.75 | 2.37, 2.38 | 2.15, 2.12 |

Both trees are from before [#2380](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2380) dressed the map, so
these are not today's times: [#2403's page](../../issue-2403/gpu/README.md) reads those.

[run.sh](../../issue-2333/gpu/run.sh) takes it all again.

Related: [art-direction.md](../../../art-direction.md), "The water is a medium" ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
