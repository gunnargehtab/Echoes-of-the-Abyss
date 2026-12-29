# Issue 2417: the Kelp Labyrinth's walls, worn

The walls stood up in [#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368) on the plain blend between
250 m cells, so each drew as a ruled box with flat sides
([#2417](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2417)). At High the map now wears the crater's ground:
corners rounded, straight edges wandering, and a face with a foot and a lip. [map-visuals.md](../../map-visuals.md) §4 has
the rule, under "The Kelp Labyrinth's clause". The target is the crater's own ground, in
[issue-1774](../issue-1774/README.md).

Every pair is `main` on the left and this change on the right, at High, 1,600 × 900, from one seat and one camera. **All
of it is a software rasteriser's**, so it guides. The owner accepted the look on 27 December 2026, on [the GTX 1070's
frames](gpu/README.md).

![Five views, before and after: over the maze, down a corridor, down on an arch, at the arch, and along the south wall. Before, straight trapezoids with coral part way up each slope; after, steep worn faces that bow, with coral at their feet and light climbing from it](walls.jpg)

![With the HUD, home and the whole map: the base's terrace has worn edges, and the coral ring keeps its square blocks](hud.jpg)

[walls.webm](walls.webm), 6 s, comes down from over the south wall into the corridor. It is stills joined at ten a second
([clip.mjs](clip.mjs)), not a recording, so it says nothing about the frame rate.

## What stands on the ground

- **The reef moved to the drawn foot.** It was placed from the middle of a cell, where the plain slope starts. Left there,
  9 of its 71 colonies hung on a cliff steeper than 60 degrees. Now the heart of each stands on the level, 10 to 30 m out
  from its wall. It has the same 71 colonies and 464 growths, at the foot of the same walls, with the same light. A colony
  that another would crowd, round a worn corner, slides up to 75 m along its wall.
- **Nothing loose stands on a face.** Eight clumps of coral and two slabs would have stood on faces of 43 to 78 degrees.
  On the plain ground the same ten stand on slopes of 37 to 62. Each stands on the nearest level of its own cell now,
  clear of the cell's edge, and a slab's scour goes with it. Kelp, vents and ore did not have to move.
- **Coral kept its square blocks.** The crater cuts them into benches. The owner chose on 23 December to leave a reef's as
  they are ([#2227](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2227)).
- **The arches and the two wall tunnels keep straight sides**, since a roof holds the cell edges under it. The stone over
  their mouths slopes to a worn brow, as the crater's does.

## Hulls beside a wall

The view lifted a hull that the drawn ground would cover, so a wall drawn over open water showed as a hull that hops. 24
Corvettes sailed the maze for 240 s, and each track was read against both grounds, from twelve seeds
([lift.mjs](lift.mjs), at `9380a41c1`):

| Orders | Lifted, before | Lifted, after | By over 25 m, before | By over 25 m, after |
| --- | ---: | ---: | ---: | ---: |
| Along the floor | 24.45 % | 14.01 % | 14.29 % | 4.02 % |
| At 900 to 1,600 m | 8.38 % | 4.44 % | 2.91 % | 1.28 % |
| At 600 m | 0.54 % | 0.80 % | 0.03 % | 0.02 % |

**At 600 m, the depth a hull works at, it happens more often**, half as much again, where the outer wall's top bows out
over the corridor. The issue asked for no more than today at any depth. The owner took it as built on 27 December 2026,
over the other way: to stop a wall's top from bowing over open water, which draws those faces straighter. The day after,
[#2453](../issue-2453/README.md) ended it: a hull is drawn beside the wall.

## How dark the views are

The share of the frame under 2 % of white ([sheet.py](sheet.py)):

| | Before | After |
| --- | ---: | ---: |
| Over the maze | 48.5 % | 44.2 % |
| Down a corridor | 27.4 % | 28.9 % |
| Down on an arch | 20.5 % | 14.4 % |
| At the arch | 27.5 % | 20.0 % |
| Along the south wall | 62.1 % | 59.2 % |

## Low

Low draws the ground it drew. With reduced motion on, which holds the camera's sway, by
`node tools/render-stack/framediff.mjs low/<view>-main.png low/<view>-branch.png --floor=low/<view>-main-again.png
--area=frame`:

| | Two takes of `main` | `main` against this change |
| --- | ---: | ---: |
| Down a corridor, mean of 255 | 0.05 | 0.05 |
| Over the maze, mean of 255 | 0.10 | 0.25 |

Over the maze the rest is fish and jellies that had drifted on between takes; no edge of the ground is in it. With the sway
left on, every edge moves about a pixel in either pair, so those takes were not used.

## What it costs

- **Triangles.** 98,304 more in the ground, High's alone: over the whole map with the HUD the frame goes from 930,371 to
  1,145,035, the ink's second draw of the ground among them.
- **The start of a match.** A room sends its ground on the join and again as the match starts. `main` builds it both times,
  and this keeps the one standing. In this container:
  - **The join, in the lobby**, holds the page 2.17 s, for 1.38 s on `main` (a browser's profile of a page load).
  - **The start** no longer builds the ground. The room's map and fields each still stand the dressing again, about 0.7 s
    in all, for 2.7 s on `main` (the view's own calls, timed in Node).

  The first build of this change held the page twice for over 3 s, which the GTX 1070 found
  ([#2422](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2422)): it read all twelve kinds of ground at each
  point, and placed every prop again as each model landed. What is drawn has not changed by a byte since. On that card
  [the join now holds the page 1.87 s, for 1.36 s on `main`, and the start 0.79 s, for 1.89 s](gpu/README.md#the-start-of-a-match).
- **A frame's time** passes gate 6 on [the GTX 1070](gpu/README.md#gate-6): 3.91 ms of 8 at the dearest camera, for
  3.70.
