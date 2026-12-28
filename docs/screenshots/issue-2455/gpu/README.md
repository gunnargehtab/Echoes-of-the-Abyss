# Issue 2455 on the GTX 1070: the Ventfront Divide's cliffs, worn, ribbed and lit

The run [#2451](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2451) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), for
[#2449](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2449) and
[#2455](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2455). Taken on 28 December 2026 on the owner's
GTX 1070, in Edge with no window, at 1,920 × 1,080 and High, at `7911026c1`. The page switches the ground there, so a pair
is one match from one camera. The start of a match is against `570c886dd`, `main` before the change.

- **The look matches [the software frames](../README.md)**, view for view. **The owner accepted it as built** on
  28 December 2026, on these frames.
- **Gate 6 passes:** 4.77 ms of 8 at the dearest camera of the plain lens, for 3.48 before. Through a lens five times as
  long, on a ship, 6.63.
- **A match starts about as soon.** Two holds of the page in the lobby are longer, by 0.4 and 0.7 s
  ([below](#the-start-of-a-match)).

![Six views, before on the left and built on the right: the gap between two bases, a plateau's flank, over a reef's end, a reef's side, the north garden, and a base from the trench. Before, dark ramps in stairs; after, steep ribbed cliffs lit orange over the rift and teal over open water, and the base's own cliff, over a trench, dark](walls.jpg)

![What lights them, before and built: chimneys at a cliff's foot with their smoke rising up orange rock, and coral at the foot of a teal one](near.jpg)

![With the HUD, before and built: home, and the whole map, whose cliffs draw the rift in orange and the gaps in teal](hud.jpg)

[walls.mp4](walls.mp4), 16 s, before above built, goes from the gap past the garden to the plateau's flank and the rift. It
is recorded in real time.

## A ship before a lit cliff

![Two Caissons with the HUD, before and built: one before the vents' cliff and one before the coral's. The amber ring and the lit hull stand clear of both, the ring thinnest over the brightest orange rock, where the ship's own beam crosses it](ships.jpg)

![The same two in the four palettes, standard, deuteranopia, protanopia and tritanopia: hull, lamps and ring stand out in each](palettes.jpg)

Gate 7's glance holds in all four. The ring is faintest over the brightest orange rock, as the software page found.

## The light

The share of the frame under 2 % of white, here and on the software page, and the mean as displayed here, of 255:

| | Dark, before | Built | Software, before | Built | Mean, before | Built |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| The gap between two bases | 50.6 % | 32.3 % | 50.5 % | 32.1 % | 9.2 | 14.9 |
| A plateau's flank | 47.6 % | 9.5 % | 47.3 % | 9.5 % | 9.8 | 24.8 |
| Over a reef's end | 52.8 % | 33.4 % | 51.3 % | 32.1 % | 8.9 | 14.2 |
| A reef's side | 57.1 % | 28.2 % | 56.8 % | 28.1 % | 8.2 | 19.3 |
| The north garden | 56.4 % | 45.7 % | 55.5 % | 44.7 % | 9.2 | 11.5 |
| A base from the trench | 49.4 % | 42.3 % | 48.9 % | 41.7 % | 13.2 | 14.4 |

## Gate 6

Queued GPU time in ms, unpaced, with the HUD hidden: two drives, each ground first in one of them, two readings a drive.

| | Before | Built |
| --- | ---: | ---: |
| The gap between two bases | 3.16, 3.17, 3.13, 3.13 | 3.83, 3.82, 3.78, 3.77 |
| A plateau's flank | 3.28, 3.35, 3.33, 3.31 | 4.03, 3.99, 4.13, 4.09 |
| A reef's side | 3.41, 3.45, 3.39, 3.38 | 4.52, 4.51, 4.44, 4.41 |
| The whole map | 3.46, 3.43, 3.40, 3.41 | 4.47, 4.48, 4.40, 4.36 |
| A Caisson in the cell by a cliff with the most lights, 10 | 3.42, 3.48, 3.44, 3.47 | 4.66, 4.77, 4.74, 4.77 |
| The same through a lens five times as long | 5.13, 5.13, 5.22, 5.21 | 6.42, 6.57, 6.63, 6.50 |

So the cliffs cost 0.6 to 1.3 ms a frame.

## The start of a match

From the page's load to a running match, with Ready pressed at once: every task that held the page over 50 ms, by
[start.mjs](../../issue-2417/gpu/start.mjs). Three drives a tree by turns, on the development build. What each hold is comes
from [#2424's profile](../../issue-2424/gpu/README.md#the-start-of-a-match) of the same two.

| | Before | Built |
| --- | ---: | ---: |
| The ground arriving in the lobby | 1.22, 1.24, 1.25 s | 1.63, 1.63, 1.61 s |
| The first frame that draws it, still in the lobby | 0.67, 0.57, 0.67 s | 1.39, 1.39, 1.21 s |
| All tasks over 50 ms together | 7.9, 8.7, 9.2 s | 9.0, 8.8, 8.7 s |
| The last one ends, after the page's load | 13.1, 12.5, 13.2 s | 13.3, 12.6, 13.4 s |

## Taking it again

[run.sh](run.sh): `looks` and `clip` take 5 min, then `time` 16 and `start` 2 with nothing else on the machine. It
needs the commits of #2451 in the clone.

Related: [issue-2449](../../issue-2449/README.md) · [the Labyrinth's ribs on the GTX 1070](../../issue-2424/gpu/README.md) ·
[map-visuals.md](../../../map-visuals.md) §4 · [graphics-standards.md](../../../graphics-standards.md), gate 6
