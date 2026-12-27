# Issue 2417 on the GTX 1070: the Labyrinth's worn walls

The run [#2422](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2422) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 27 December 2026 on the owner's
GTX 1070, in Edge with no window, at 1,920 × 1,080: `c612c170c`, `main` before the change, against `a683b0499`, with it.

- **The look matches [the software frames](../README.md).** The corners are round, the faces steep and bowed, and every
  colony in view stands at a foot. **The owner has not accepted it yet.**
- **Gate 6 passes:** 3.91 ms of 8 at the dearest camera, for 3.70 before.
- **A match starts about 6 s later,** and holds the page for 3.4 to 3.7 s twice, for 1.3 to 1.5 s twice before. In a
  container that was read as 1.1 s, once ([below](#the-start-of-a-match)).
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
browser lists them ([start.mjs](start.mjs)). Three drives a tree, on the development build.

| | Before | Built |
| --- | ---: | ---: |
| The ground arriving in the lobby | 1.32, 1.40, 1.39 s | 3.46, 3.46, 3.45 s |
| The ground arriving again at the start | 1.40, 1.44, 1.46 s | 3.66, 3.56, 3.44 s |
| All such tasks together | 9.6, 9.6, 9.3 s | 17.3, 16.9, 16.4 s |
| The last one ends, after the page's load | 13.8, 14.1, 14.3 s | 20.5, 20.4, 20.7 s |

A profiled drive a tree names three costs:

- **The ground is built twice,** in the lobby and again at the start, as
  [#2402](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2402) found of a mission's. So its new cost is paid
  twice: about 2.1 s each time, of which `erodedGroundAtM` is the most.
- **Each model that loads stands the dressing again.** That is a held frame of 55 to 80 ms about twenty times over while
  the lobby is up, most of it `wallReefs` seating the same 71 colonies. On `main` those rebuilds stay under 50 ms.
- **The map's name and its nodes** each stand it once more: 0.8 and 1.1 s, for 0.2 and 0.6 s.

The colonies, the floor and the seats are the same at every rebuild, so keeping them until the ground changes would save
most of it, and skipping a ground equal to the one standing the rest. A production build was not timed.

## Low

`tools/render-stack/framediff.mjs --area=frame`, of 255, with the water still and reduced motion on:

| | `main` against itself | `main` against this change |
| --- | ---: | ---: |
| Down a corridor, mean | 0.01 | 0.00 |
| Over the maze, mean | 0.12 | 0.12 |
| Over the maze, pixels that moved over 2 | 0.28 % | 0.24 % |

## Taking it again

[run.sh](run.sh), on a tree that has this folder: `looks` takes 6 min, and `time`, `page` and `again` 30 min with
nothing else on the machine.

Related: [issue-2417](../README.md) · [map-visuals.md](../../../map-visuals.md) §4 ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
