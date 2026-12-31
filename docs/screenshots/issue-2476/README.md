# Which tender needs an escort

Evidence for [#2476](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2476): Thin Water's
opening at 1,440 × 900 and two pixels to one, cropped to the water. The rule is
[mission-sorrowgate.md](../../mission-sorrowgate.md) §8. Before is `main` at `e9337b7a7`.

```bash
REDUCED_MOTION=1 VIEW_DPR=2 node .claude/skills/run-game/scripts/drive.mjs \
  --url "http://localhost:5173/?mission=seeding-thin-water" \
  --out <dir> --steps docs/screenshots/issue-2476/frames.mjs
```

The script selects the rightmost tender of the upper row, one of the two held at the start. Then it
sends a Corvette into the middle of the column and selects the same tender again.

| Frame | What it shows |
| --- | --- |
| `home.jpg` | Pitch 55°, before on the left and after on the right. The two held tenders wear the bars, and the selected one's ring is the heavier line |
| `low.jpg` | Pitch 20°, the same pair. Each mark stays by its own hull |
| `grey.jpg` | `home.jpg` with the colour taken out |
| `covered.jpg` | After alone, with the Corvette in the column: no bars, and the selected ring in cyan |

The frames are the software rasteriser's.
