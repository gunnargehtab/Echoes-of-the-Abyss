# Issue 2435 on the GTX 1070: the arch falls apart

The run [#2450](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2450) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), for
[#2435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2435) and
[#2440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2440). Taken on 28 December 2026 on the owner's
GTX 1070, in Edge with no window, at 1,920 × 1,080 and High: `45311f21b`, `main` before the change, against `943202178`,
with it.

- **The look matches [the software frames](../README.md)**: the crown drops, the sides topple after it, the feet go, and
  the rock and the dust are over them by 4 s. **The owner accepted it as built** on 28 December 2026, on these frames.
- **The long hold is gone.** The frame the arch falls in takes 50 to 67 ms, and took 250 to 289.
- **Gate 6 passes:** 2.67 ms of 8 at most.

![From the court, 0.75 to 4 s after the change, main on the left and built on the right. Before: bare rock in the arch's place from the first frame, and then dust. Built: the arch stands dark, its crown breaks and drops, the sides topple in, and dust closes over the last stones before the rock](court.jpg)

![The same with the HUD from where the match opens, at 0.75, 1.5 and 3 s](opening.jpg)

![Built, from four cameras, before the change and at 0, 1.5, 3 and 4 s: the opening, the court, centred on the arch, and the east end of the new rock's row, where the rock comes up in lumps with the map's rim on it](moments.jpg)

[fall.mp4](fall.mp4), the first 6 s, from the opening on the left and the court on the right. The clock is held for each of
its frames, 20 a second, so it runs at the fall's own speed and says nothing about the frame rate.

## The page as the arch falls

By [hold.mjs](../hold.mjs), in real time and at the screen's pace. The longest gap between two frames in ms, which is the
frame of the change in every drive, and the frames in which the canvas kept its last picture while a shader linked:

| | Before, longest | Kept | Built, longest | Kept |
| --- | ---: | ---: | ---: | ---: |
| From the opening, the fall brought forward | 267, 283 | 0, 3 | 67, 50 | 0, 0 |
| Over the whole map, the fall brought forward | 283, 250 | 0, 3 | 50, 67 | 0, 0 |
| Over the whole map, played to T+10:40 | 289 | 1 | 54 | 0 |
| From the opening, played to T+10:40 | 322 | 0 | 90 | 0 |

- **No drive of the build kept a picture**, in a match played to the fall or in one brought forward.
- **The last row ran beside a second match**, which held both versions to about 40 frames a second. Read it for what was
  kept, and not for its gaps.
- From 0.5 to 8 s after the change a drive misses 1 to 9 single frames built, and 0 to 7 before, that row aside.

## Gate 6

Queued GPU time in ms, unpaced, with the HUD, the clock held at each second and once the dust is down: two drives built and
one before, each there and back.

| | Before | Built |
| --- | ---: | ---: |
| The opening, 1.5 s | 1.86, 2.01 | 1.86, 1.90, 1.89, 1.94 |
| 2.5 s | 1.86, 1.86 | 2.12, 2.17, 2.25, 2.15 |
| 3.5 s | 1.85, 1.91 | 2.15, 2.14, 2.12, 2.10 |
| The dust down | 1.90, 1.85 | 2.08, 2.12, 2.10, 2.12 |
| The west pier, 330 m off, 1.5 s | 2.14, 2.13 | 2.34, 2.37, 2.25, 2.44 |
| 2.5 s | 2.18, 2.20 | 2.60, 2.66, 2.61, 2.65 |
| 3.5 s | 2.25, 2.26 | 2.65, 2.66, 2.67, 2.65 |
| The dust down | 2.05, 2.02 | 2.44, 2.37, 2.37, 2.35 |

The build reads 0.5 ms more at its dearest. **What it still reads with the dust down, 0.2 to 0.4 ms, is the held clock's.**
Held, a fall never ends: every frame writes the rock's heights again, and draws what stood on the old floor. A match ends it
after 5.1 s, and a frame then hands the card what `main`'s does. Counted by [work.mjs](../work.mjs) on a CPU, from the
opening:

| | | Draws | Vertices | Pixels uploaded |
| --- | --- | ---: | ---: | ---: |
| Held at 20.4 s, as above | Before | 78 | 478,824 | 320 |
| | Built | 78 | 487,260 | 24,529 |
| Run out, as in a match | Before | 74 | 467,403 | 320 |
| | Built | 74 | 467,405 | 320 |

The west pier counts alike. The card itself was not read again.

## Taking it again

[run.sh](run.sh): `looks` takes 8 min. With nothing else on the machine, `early` takes 7, `gate` 20 and `played` 25. But for
`played`, [early.py](../../issue-2429/early.py) brings the fall forward in the checked-out tree, and the script puts the
files back. It needs the commits of #2450 in the clone.

Related: [the dust on the GTX 1070](../../issue-2429/gpu/README.md) ·
[sorrowgate-arch-study.md](../../../sorrowgate-arch-study.md) §12 ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
