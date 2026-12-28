# Issue 2429 on the GTX 1070: the dust of the arch's fall

The run [#2437](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2437) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 27 and 28 December 2026 on the
owner's GTX 1070, in Edge with no window, at 1,920 × 1,080 and High: `f5bb0bc35`, `main` before the change, against
`737f7a460`, with it. It is also the fall that
[the prologue's own run](../../issue-2378/gpu/README.md) left out.

- **The look matches
  [the software frames](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/737f7a460e1aa58892697cc1bd13b8b8a48161fd/docs/screenshots/issue-2429/README.md).**
  Pale dust fills the arch's place from the foot, sinks, and rolls out low over the four escorts.
  **The owner accepted it as built** on 28 December 2026, on these frames.
- **Gate 6 passes:** 3.40 ms of 8 at most, with the camera inside the dust. At the opening the dust costs nothing that can
  be read.
- **The page holds for 0.3 s as the arch falls**, on `main` and with the dust alike.

![4 s after the fall, main on the left and the dust on the right, from the opening and from 330 m off the west pier. Before: bare dark rock. After: a pale cloud in the arch's place, and at the pier the wall, the rubble and an escort standing in pale blue dust](pair.jpg)

![The fall with the HUD at 2, 4, 8 and 12 s, from the opening, the west pier, the flight at 260 m and the whole map. The cloud sinks from the arch's outline to a low sheet over the escorts, and is thin at 12 s. Each escort's ring reads in all of them](fall.jpg)

[fall.mp4](fall.mp4), 16 s at 20 frames a second, comes down from the opening to the flight. The dust's clock is held for
each of its frames, so it runs at the fall's own speed and says nothing about the frame rate.

At 8 s, against the software frames with the HUD, the mean of a window in 255:

| | Software | GTX 1070 |
| --- | ---: | ---: |
| The cloud over the escorts, from the opening | 32.5 | 32.3 |
| The open floor beside it | 13.0 | 13.2 |
| The floor at the pier's foot | 83.3 | 83.2 |
| The floor before it | 45.4 | 45.5 |
| The wall over it | 42.7 | 47.8 |

The wall reads 5 brighter here. The cause was not looked for.

## Gate 6

Queued GPU time in ms, unpaced, with the HUD: two drives, each there and back, with the dust held at 4 and 10 s and once it
is down. The draw is still made then and covers next to nothing, so the first column stands for `main`, which was not timed.

| | The dust down | 4 s | 10 s |
| --- | ---: | ---: | ---: |
| The opening | 1.92, 1.99, 1.97, 1.96 | 2.00, 1.98, 1.95, 2.07 | 1.98, 2.06, 1.96, 2.00 |
| The low court, 650 m off | 2.61, 2.58, 2.66, 2.56 | 2.67, 2.74, 2.58, 2.67 | 2.71, 2.66, 2.64, 2.66 |
| The west pier, 330 m off | 2.11, 2.12, 2.17, 2.31 | 2.43, 2.39, 2.39, 2.48 | 2.89, 2.86, 2.85, 2.87 |
| Inside the dust, 120 m off | 2.30, 2.28, 2.33, 2.34 | 2.72, 2.68, 2.73, 2.70 | 3.40, 3.31, 3.30, 3.33 |

So the dust costs 1.0 ms at its dearest, and more at 10 s than at 4, when its puffs are wider.

## The page as the arch falls

By [hitch.mjs](hitch.mjs), from the opening, in real time and at the screen's pace: four drives a tree.

| | Before | Dust |
| --- | ---: | ---: |
| The longest gap between two frames, as the arch falls | 302, 340, 285, 304 ms | 341, 305, 286, 285 ms |
| The task that holds it | 268, 304, 254, 269 ms | 323, 283, 274, 266 ms |
| Frames missed in the 5 s after it | 4, 5, 2, 4 | 5, 43, 4, 4 |

The hold is not the dust's: `main` has it, and nothing here says what it is. One drive in four with the dust missed 43
frames, one at a time, in the first 4 s. The other three read as `main` does, so that drive was most likely the machine's.

## Taking it again

[run.sh](run.sh): `looks` takes 3 min. `time` takes 46 min and `again` 4, with nothing else on the machine. The arch falls at
T+10:40, and #2437's own `early.py` brings that to T+0:30 for the run. It needs #2437's commits in the clone.

Related: [issue-2378 on the GTX 1070](../../issue-2378/gpu/README.md) ·
[sorrowgate-arch-study.md](../../../sorrowgate-arch-study.md) ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
