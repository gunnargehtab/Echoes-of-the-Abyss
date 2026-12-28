# Issue 2424 on the GTX 1070: ribs on the Labyrinth's walls

The run [#2434](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2434) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 27 December 2026 on the owner's
GTX 1070, in Edge with no window, at 1,920 × 1,080: `5f9ec755a`, `main` before the change, against `1247f20d8`, with it.
The commit after it draws the same.

- **The look matches
  [the software frames](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/709e49cb91da212773d490acc982377c5195f263/docs/screenshots/issue-2424/README.md).**
  The stripes are gone, and dark cracks part each lit face into buttresses. **The owner accepted it on 28 December 2026.**
- **Gate 6 passes:** 4.78 ms of 8 at the dearest camera of the plain lens, for 3.63 before. Through a lens five times as
  long, on a ship, 6.82.
- **One hold of the page in the lobby is twice as long,** 1.4 s for 0.7, and a match starts no later
  ([below](#the-start-of-a-match)).
- **Low does not move.**

![Five views, main on the left and the ribs on the right: over the maze, down a corridor, down on an arch, at the arch, and along the south wall. Before, smooth faces with fine upright stripes; after, bare rock parted into buttresses by dark cracks that lean, fork and close](walls.jpg)

![A Caisson's searchlight on a wall, before and after, from the side and from over the hull: a pale yellow pool on smooth stripes, and then on rock with the cracks running dark through it](beam.jpg)

![Two Caissons in the corridor with the HUD, before and after: beside the wall, and deeper. The amber rings and the lit hulls stand clear of the teal wall on both sides](ships.jpg)

![With the HUD, before and after: home, the whole map and the corridor](hud.jpg)

[walls.mp4](walls.mp4), 15 s, before above built, comes down from over the south wall into the corridor, up to a colony,
and on to the arch.

## The light

As the software page reads it, with its own scripts: the mean as displayed, of 255, the share under 2 % of white, and the
share paler than 18.8 %, which the ladder's comparisons hold to.

| | Mean, before | Ribs | Dark, before | Ribs | Paler, before | Ribs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Over the maze | 11.0 | 11.0 | 44.9 % | 45.0 % | 2.9 % | 3.0 % |
| Down a corridor | 18.2 | 18.6 | 28.2 % | 28.5 % | 6.2 % | 7.9 % |
| Down on an arch | 17.2 | 17.0 | 14.8 % | 15.3 % | 4.9 % | 5.1 % |
| At the arch | 22.2 | 22.2 | 20.2 % | 20.5 % | 4.1 % | 5.5 % |
| Along the south wall | 8.3 | 8.4 | 59.4 % | 57.0 % | 2.5 % | 2.5 % |
| Ships beside the wall, with the HUD | 39.5 | 40.8 | | | 22.2 % | 27.5 % |
| Ships deeper, with the HUD | 32.6 | 36.6 | | | 17.9 % | 21.7 % |

The two sides of the last two rows are two matches, so more than the wall differs between them.

- **A searchlight's pool on a wall is no brighter.** Its brightest twentieth starts at 247 or 248 of 255 on both sides. The
  whole pool reads 213 for 226 from the side and 221 for 236 from over the hull, for the cracks in it.
- **Gate 7's glance:** over the lit wall the two ships and their rings read in the standard palette and in the three
  colour-vision ones. The tritanopia ring, a dull red, is the faintest of them.

![The ribs in four palettes, standard, deuteranopia, protanopia and tritanopia, with two ships before the wall: each hull and its ring stand out from the lit rock](palettes.jpg)

## Gate 6

Queued GPU time in ms at High, unpaced, with the HUD hidden: two drives a tree by turns, two readings a drive.

| | Before | Ribs |
| --- | ---: | ---: |
| Down a corridor | 3.24, 3.15, 3.19, 3.17 | 4.13, 4.04, 4.13, 4.15 |
| Down on an arch | 3.31, 3.33, 3.35, 3.35 | 3.95, 3.94, 3.95, 4.00 |
| Over the maze | 3.54, 3.52, 3.63, 3.55 | 4.62, 4.61, 4.78, 4.67 |
| The whole map | 3.56, 3.58, 3.62, 3.57 | 4.32, 4.31, 4.40, 4.36 |
| A Caisson over the inner wall's top | 3.79, 3.73, 3.84, 3.84, 3.89 | 4.43, 4.44, 4.35, 4.38, 4.55, 4.55 |
| The same through a lens five times as long | 6.55 | 6.59, 6.56, 6.51, 6.47, 6.81, 6.82 |

The ribs cost most where walls fill the frame: about 1.1 ms over the maze, and 0.9 down a corridor.

Something sank the Caisson in some drives, so one more was taken of the ribs and two of `main`, and readings with no ship
in the frame are left out. That leaves one through the long lens on `main`.

**The page's own time** shows no difference: the world view takes 5.7 to 7.0 ms of the processor a frame before and 5.7 to
6.7 with the ribs, and a whole unpaced frame 10.7 to 11.6 and 10.9 to 11.2.

## The start of a match

From the page's load to a running match, with Ready pressed at once: every task that held the page over 50 ms, by
[start.mjs](../../issue-2417/gpu/start.mjs). Three drives a tree by turns, on the development build.

| | Before | Ribs |
| --- | ---: | ---: |
| The ground arriving in the lobby | 1.85, 1.85, 1.93 s | 1.91, 1.99, 1.98 s |
| The first frame that draws it, still in the lobby | 0.64, 0.70, 0.72 s | 1.38, 1.36, 1.36 s |
| All tasks over 50 ms together | 9.0, 9.0, 9.3 s | 9.9, 9.9, 9.2 s |
| The last one ends, after the page's load | 13.2, 13.1, 13.2 s | 13.5, 13.2, 13.1 s |

A profiled drive a tree says what the second row is: the page waiting for the graphics driver to compile shaders,
0.71 s of a 0.74 s hold before and 1.36 of 1.41 with the ribs. So the ribs' own program is the likely cause. A production
build was not timed.

## Low

`tools/render-stack/framediff.mjs --area=frame`, of 255, with the water still and reduced motion on:

| | `main` against itself | `main` against the ribs |
| --- | ---: | ---: |
| Down a corridor, mean | 0.05 | 0.00 |
| Down a corridor, pixels that moved over 2 | 0.10 % | 0.00 % |
| Over the maze, mean | 0.17 | 0.20 |
| Over the maze, pixels that moved over 2 | 0.30 % | 0.34 % |

## Taking it again

[run.sh](run.sh): `looks`, `marks` and `beam` untimed, then `time`, `hull` and `profile` with nothing else on the machine.
It needs #2434's commits in the clone.

Related: [issue-2417 on the GTX 1070](../../issue-2417/gpu/README.md) · [map-visuals.md](../../../map-visuals.md) §4 ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
