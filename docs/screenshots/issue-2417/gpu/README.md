# Issue 2417 on the GTX 1070: the Labyrinth's worn walls

The run [#2422](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2422) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 27 December 2026 on the owner's
GTX 1070, in Edge with no window, at 1,920 × 1,080: `c612c170c`, `main` before the change, against `a683b0499`, with it.

- **The look matches [the software frames](../README.md).** The corners are round, the faces steep and bowed, and every
  colony in view stands at a foot. **The owner accepted it as built** on
  27 December 2026, on these frames.
- **Gate 6 passes:** 3.91 ms of 8 at the dearest camera, for 3.70 before.
- **A match starts no later than on `main`.** The first build, `a683b0499`, started one about 6 s later. `13b3516e4`
  took that off, and a second run the same day confirms it ([below](#the-start-of-a-match)). A test in
  #2422 holds the ground to the same bits, so the frames and gate 6 were not taken again.
- **Low does not move.**

![Five views, main on the left and the change on the right: over the maze, down a corridor, down on an arch, at the arch, and along the south wall. Before, straight trapezoids with coral part way up each slope; after, steep bowed faces with coral at their feet and teal light climbing from it](walls.jpg)

![With the HUD, the same way round: home, the whole map, and the corridor. The base's terrace has worn edges, and the sound rings follow the new ground](hud.jpg)

[walls.mp4](walls.mp4), 15 s, before above built, comes down from over the south wall into the corridor, up to a colony,
and on to the arch.

The share of each frame under 2 % of white ([sheet.py](../sheet.py)) is within a point of the software frames':

| | Before | Built |
| --- | ---: | ---: |
| Over the maze | 48.8 % | 45.1 % |
| Down a corridor | 26.8 % | 28.5 % |
| Down on an arch | 21.1 % | 14.8 % |
| At the arch | 27.6 % | 20.2 % |
| Along the south wall | 62.2 % | 59.3 % |

## Gate 6

Queued GPU time in ms at High, unpaced, with the HUD hidden: two drives a tree by turns, two readings a drive.

| | Before | Built |
| --- | ---: | ---: |
| Down a corridor | 3.12, 3.13, 3.18, 3.17 | 3.20, 3.14, 3.32, 3.27 |
| Down on an arch | 3.24, 3.22, 3.23, 3.26 | 3.33, 3.35, 3.43, 3.66 |
| Over the maze | 3.35, 3.35, 3.63, 3.41 | 3.42, 3.50, 3.65, 3.64 |
| The whole map | 3.24, 3.17, 3.40, 3.34 | 3.62, 3.55, 3.81, 3.77 |
| A Caisson over the inner wall's top | 3.62, 3.70, 3.57, 3.63 | 3.78, 3.80, 3.82, 3.91 |
| The same through a lens five times as long | 6.36, 6.35 | 6.42, 6.42, 6.52, 6.60 |

The ground's 98,304 more triangles, drawn twice with the ink, cost the most where the whole map is in view: 0.4 ms.

Something sank the Caisson in the other drives, so the readings it was missing from are left out.

**The page's own time** in play, in two more drives a tree at home, down the corridor and over the maze: the world view
takes 6.4 ms of the processor a frame, for 6.7. A whole unpaced frame takes 12.8 ms, for 11.7, and the cause of that 1.1 ms
was not looked for. A frame at 60 a second has 16.7.

## The start of a match

From the page's load to a running match, with Ready pressed at once: every task that held the page over 50 ms, as the
browser lists them ([start.mjs](start.mjs)). Three drives a tree by turns, on the development build. `main` is
`7fc9b1312`, where the branch last took it in.

| | `main` | Fixed, `13b3516e4` |
| --- | ---: | ---: |
| The ground arriving in the lobby | 1.36, 1.36, 1.30 s | 1.87, 1.86, 1.87 s |
| The ground, the map and its nodes arriving at the start, two holds together | 1.97, 1.89, 1.81 s | 0.79, 0.72, 0.79 s |
| The first frame of the match, compiling its shaders | 1.22, 1.31, 1.33 s | 1.26, 1.21, 1.63 s |
| All tasks over 50 ms together | 9.8, 9.3, 9.4 s | 8.7, 9.1, 9.1 s |
| The last one ends, after the page's load | 14.7, 14.4, 13.7 s | 13.9, 13.8, 13.1 s |

A profiled drive a tree says what each hold is:

- **The lobby** pays 0.5 s for the worn ground, once.
- **The start** no longer builds the ground. The map and its nodes each still stand the dressing again, 0.35 to 0.40 s a
  time.
- **The first frame** is the graphics driver's work on `main` and here alike. The profiled drives read 1.25 and 1.83 s,
  so its spread is the driver's, or a cost these few drives cannot tell from it.

**The first build** held the page 3.45 s in the lobby and 3.44 to 3.66 s at the start, and its last task ended 20.4 to
20.7 s after the load, for 13.8 to 14.3 on `main` that day. It built the ground twice, and stood the dressing again as each
model loaded, about twenty times. A production build was not timed in either run.

## Low

`tools/render-stack/framediff.mjs --area=frame`, of 255, with the water still and reduced motion on:

| | `main` against itself | `main` against this change |
| --- | ---: | ---: |
| Down a corridor, mean | 0.01 | 0.00 |
| Over the maze, mean | 0.12 | 0.12 |
| Over the maze, pixels that moved over 2 | 0.28 % | 0.24 % |

## Taking it again

[run.sh](run.sh): `looks` takes 6 min. With nothing else on the machine, `time`, `page` and `again` take 30 min, and
`start`, the second run, 3 min.

Related: [issue-2417](../README.md) · [map-visuals.md](../../../map-visuals.md) §4 ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
