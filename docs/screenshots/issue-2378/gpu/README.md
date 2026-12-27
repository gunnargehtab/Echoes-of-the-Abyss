# Issue 2378 on the GTX 1070: the prologue at High

The run [#2425](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2425) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 27 December 2026 on the owner's
GTX 1070, in Edge with no window, at 1,920 × 1,080 and `61d29200c`, with the arch's lamps at the full strength the owner
picked ([#2430](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2430)).

- **The look matches [the software frames](../README.md).** **The owner accepted it as built** on
  27 December 2026, on these frames.
- **Gate 6 passes:** 2.52 ms of 8 at the dearest camera.
- **The prologue is ready about 2.7 s later at High than at Low** ([below](#the-start)).
- **The arch's fall is not here.** Its dust is being built in
  [#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429), and the fall is taken with it.

![Five views, Low on the left and High on the right: the opening, the east pier, the low court, the survey and a lamp on the paving. At High the paving shows, teal growths glow over the court, and warm light lies on the piers, the floor and the water round them](pairs.jpg)

![The opening and the pier with the HUD, the same way round](hud.jpg)

[clip.mp4](clip.mp4), 3 s, comes down from the opening to the pier. It is 60 frames posed one by one, so the mission's clock
runs fast in it, and it says nothing about the frame rate.

## Gate 6

Queued GPU time in ms at High, unpaced, by [issue-1683/gpu.mjs](../../issue-1683/gpu.mjs): two drives, two readings each.

| | GPU time |
| --- | ---: |
| H, the opening | 1.88, 1.87, 1.93, 1.84 |
| C, the east pier | 2.23, 2.27, 2.23, 2.24 |
| L, the low court | 2.52, 2.49, 2.47, 2.52 |
| S, the survey | 1.99, 1.85, 1.94, 1.83 |

A whole unpaced frame, before the queue's load, takes 10.9 to 12.9 ms with the HUD up. A frame at 60 a second has 16.7.

## The start

From the page's load to a running prologue, as [issue-2417/gpu/start.mjs](../../issue-2417/gpu/start.mjs) reads it from the
browser's tasks over 50 ms. Two drives a quality by turns, on the development build.

| | Low | High |
| --- | ---: | ---: |
| The longest hold | 1.52, 1.53 s | 1.63, 1.57 s |
| All such tasks together | 6.2, 6.3 s | 8.1, 8.2 s |
| The last one ends, after the page's load | 9.7, 9.6 s | 12.5, 12.3 s |

No single hold is much longer. The causes of the 2.7 s were not profiled. A launch at High does wait for the copies it draws
([the page](../README.md#the-join-from-the-campaign-board)). The prologue drew Low for everyone before this change.

## The arch study's readings

[The study](../../../sorrowgate-arch-study.md#12-at-the-high-graphics-quality)'s §11, by `criteria.mjs` and `first-read.mjs`
on [these readings](readings). The two cards agree within about 2 of 255, and two rules lie so near their line that they
swap:

| At H, mean luma | Software | GTX 1070 |
| --- | --- | --- |
| The windows round the four lamps | 80, 93, 72, 64 | 82, 95, 73, 64 |
| The east capital over its floor | 24.8 under 26.2: fails | 26.7 over 25.9: holds |
| The brightest window of the arch, against the escorts' laminate | 32.7 under 34.2: holds | 33.6 over 33.2: fails |
| The piers over the court's floor, west and east | 8.9, 6.5 | 9.5, 7.7 |

So the lamps are read before the flight here too, as the owner's pick of full lamps accepted. At L the crown stands 10.2 over
the wall behind it on both.

## Taking it again

[run.sh](run.sh): `looks` takes 4 min, and `time` 21 min with nothing else on the machine.

Related: [issue-2378](../README.md) · [sorrowgate-arch-study.md](../../../sorrowgate-arch-study.md) §12 ·
[graphics-standards.md](../../../graphics-standards.md), gate 6
