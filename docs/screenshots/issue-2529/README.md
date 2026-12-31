# The board stands still

Evidence for [#2529](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2529): a mission
with a long line made the chart's caption taller, and the whole campaign board, which stands in the
middle of its window, moved. The rule is [ui-ux.md](../../ui-ux.md) §14, "The caption keeps room for
the longest line". Before is `main` at `2b8efbc8b`.

```bash
npm -w packages/frontend run dev
node docs/screenshots/issue-2529/still.mjs
node docs/screenshots/issue-2529/still.mjs frames <dir>
```

The table and the frames are the board of a player who has finished the prologue. `--new` reads a new
profile's, whose locked slots say one thing more ([#2473](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2473)).

The script rests a pointer 4 px inside the head and the foot of every slot. It reads where each slot,
the chart and the pane's foot stand in the next eight frames, against where they stood with nothing
under the pointer. It scrolls to a slot the window does not show, as the fourth column at 640 px, and
stops if a slot's own line was never drawn.

| Window | Layout | Missions of 29 that move it, before | after | Farthest, before | after | The body at rest, before | after |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,440 × 900 | loose | 5 | 0 | 20.5 px | 0 | 472.8 px | 513.7 px |
| 1,280 × 720 | loose | 4 | 0 | 12.6 px | 0 | 488.6 px | 513.7 px |
| 1,024 × 768 | tight | 8 | 0 | 9.2 px | 0 | 589.0 px | 607.4 px |
| 640 × 900 | tight | 26 | 0 | 18.4 px | 0 | 636.2 px | 673.0 px |

- **The UI scale changes none of it.** Each row reads the same at 75 % and at 200 %, since the port's
  screens do not take the scale.
- **A pointer that never moved** moved the board four times or more in eight frames before, at the
  worst edge of each window.
- **The body is as tall as it was with *Radicals* lit**, whose line is the longest. That is the
  cost: 41 px more of it at 1,440 × 900, empty while a shorter line is lit.
- **The board still fits its window** from 1,280 × 720 up ([ui-ux.md](../../ui-ux.md) §12.5):
  `docs/screenshots/menu-glass/fit.mjs port` reads every port screen as fitting all 15 of its
  windows.

| Frame | What it shows |
| --- | --- |
| `board.jpg` | 1,440 × 900. Above, `main`; below, this change. Left, the board at rest; right, *Radicals* lit. Above, the rows step up where the two frames meet |
| `tight.jpg` | The same four in the tight layout, at 1,024 × 768 |

The frames are the software rasteriser's.
