# The floating panels' glass

Evidence for [#2344](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2344): the orders
panel and both logs were flat grey, because each panel made a stacking context round its pane. The
rule is [ui-ux.md](../../ui-ux.md) §12.5. Every frame is the software rasteriser's, at Low graphics.

```bash
bash .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2344/lattice.mjs <dir>
```

The server holds a left seat for 90 seconds, so restart it between runs.

| Frame | What it shows |
| --- | --- |
| `panels.jpg` | The orders and the contact log over a lattice at 100 %. Left, `main` at `570c886dd`; right, this change |
| `lattice-75.jpg`, `lattice-200.jpg` | The whole HUD over the lattice at 75 % and 200 %, with this change |
| `match.jpg` | The tutorial at 1,440 × 900, with this change: a vent's light shows through the orders |

`lattice.mjs` reads each pane twice, 0 to 255. **Shows** is how far its field changes when the
lattice is taken away, and **bends** how far its rim changes when the lens keeps its frost and loses
its bend. A field is dark by design, so a working one shows little.

| Scale | Pane | Shows, before | after | Bends, before | after |
| --- | --- | ---: | ---: | ---: | ---: |
| 75 % | orders | 0.00 | 0.22 | 0.00 | 34.66 |
| 75 % | contact log | 0.00 | 1.78 | 0.00 | 11.52 |
| 75 % | mission log | 0.00 | 0.22 | 0.00 | 22.80 |
| 75 % | console block | 0.25 | 0.25 | 11.50 | 11.50 |
| 100 % | orders | 0.00 | 0.30 | 0.00 | 15.41 |
| 100 % | contact log | 0.01 | 1.94 | 0.01 | 31.70 |
| 100 % | mission log | 0.02 | 0.26 | 0.01 | 34.88 |
| 100 % | console block | 0.20 | 0.20 | 16.17 | 16.17 |
| 200 % | orders | 0.00 | 0.10 | 0.01 | 15.02 |
| 200 % | contact log | 0.00 | 2.59 | 0.01 | 18.34 |
| 200 % | mission log | 0.00 | 0.08 | 0.02 | 17.85 |
| 200 % | console block | 0.29 | 0.29 | 18.03 | 18.03 |
