# How to stop an orbit, and the way back

Evidence for [#2477](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2477), the software
rasteriser's frames. The rules are [ui-ux.md](../../ui-ux.md) §9, "A turn of the view says how to
stop it", and §5, "Home's key stands in the scope's corner".

```bash
VIEW_W=1280 VIEW_H=720 node .claude/skills/run-game/scripts/drive.mjs --faction 0 \
  --out <dir> --steps docs/screenshots/issue-2477/frames.mjs
KEY_ONLY=1 VIEW_W=720 VIEW_H=720 VIEW_DPR=2 node .claude/skills/run-game/scripts/drive.mjs \
  --faction <0-3> --out <dir> --steps docs/screenshots/issue-2477/frames.mjs
```

| Frame | What it shows |
| --- | --- |
| `held.jpg` | Three hulls selected and a right drag held: the hint line says how to stop the turn |
| `key.jpg` | The key beside the scope on a view turned 135°, in the Directorate's glass and the Knights'. The filled end points north |

The first command prints the turn. The drag left the view at 75.9° and 32.1°, and a press on the key
put it at 0° and 55°, with the focus at 1,276, 1,418 and the dolly at 2,600 m both times. These frames
come too slowly for a release to coast, so what the line does through a coast is held by
`packages/frontend/test/rendererCamera.test.ts`, on a clock of its own.
