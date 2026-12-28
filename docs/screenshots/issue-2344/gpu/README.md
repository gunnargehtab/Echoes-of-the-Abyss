# Issue 2344 on the GTX 1070: the floating panels' glass

The run [#2457](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2457) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 28 December 2026 on the owner's
GTX 1070, in Edge at 1,920 × 1,080: `570c886dd`, `main` before the change, against `ec06304d4`, with it.

- **The three panels show and bend the water**, at 100 % and at 200 %. On `main` they stand flat grey.
- **A match keeps its 60 frames a second**, at High and at Low, with all three up.
- **The cost is too small to read.** Unpaced, the two trees differ by less than two drives of one tree do.

![The orders, the contact log and the mission log at 100 %, main on the left and the change on the right. Before: grey panes. After: the vents' orange runs along the orders' rim and the coral's teal along the logs', and the water shows through all three](panels-100.jpg)

![The same three at 200 %, in a window 1,400 px tall: before, grey; after, dark blue and green glass, with the coral's glow and a ship's outline through the logs and light bent along each rim](panels-200.jpg)

The whole window, before and after, at [100 %](match-100.jpg) and at [200 %](match-200.jpg). All of it is the tutorial at
High. The contacts that came in one tick stand in another order in the two logs, since they are two matches.

## A frame's time

By [gpu.mjs](../../menu-glass/gpu.mjs), whose reading is the time between frames, since the browser draws the glass and no
timer query sees that. A solo game opens with the orders and the contact log, and the tutorial has all three. Two drives a
tree, there and back, the match with no menu open, in ms:

| | Paced, before | After | Unpaced, before | After |
| --- | ---: | ---: | ---: | ---: |
| A solo game, High | 16.67, 16.73 | 16.67, 16.67 | 11.61, 11.28 | 11.66, 11.72 |
| A solo game, Low | 16.67, 16.67 | 16.67, 16.67 | 9.47, 9.10 | 9.14, 10.36 |
| The tutorial, High | 16.67, 16.67 | 16.67, 16.74 | 11.39, 11.38 | 11.99, 11.14 |
| The tutorial, Low | 16.67, 16.74 | 16.74, 16.81 | 11.27, 11.29 | 11.20, 11.24 |

- **Paced, the screen draws every 16.67 ms.** The slowest reading, 16.81, is five frames missed of 600, and `main` has a
  16.74 of its own there. No frame of a match took over 34.9 ms before or 30.9 after.
- **With the esc menu, Settings or Controls open**, every paced reading is 16.65 to 16.68 on both trees.
  [timing.json](timing.json) has them all: the mean and the longest frame, in ms.

## Taking it again

[run.sh](run.sh): `frames` takes a minute and a half. `paced` and `unpaced` take 28 min together, with nothing else on the
machine. It needs #2457's commits in the clone.

Related: [the software page](../README.md) · [the menus on the GTX 1070](../../menu-glass/README.md#on-the-gtx-1070) ·
[ui-ux.md](../../../ui-ux.md) §12.5
