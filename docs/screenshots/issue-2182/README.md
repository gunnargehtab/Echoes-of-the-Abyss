# The glass HUD, built

Evidence for [#2182](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2182): the
liquid-glass HUD in a live match, at 1,920 × 1,080 on the software rasteriser. These frames
guide the build and are not offered for acceptance, which waits for the GPU run owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637). The target is
the round-five frames in [hud-liquid-glass](../../concept-art/hud-liquid-glass/README.md).

```bash
VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs --faction <0-3> \
  --out <dir> --steps docs/screenshots/issue-2182/match.mjs
VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
  --faction 0 --out <dir> --steps docs/screenshots/issue-2182/orders.mjs
```

| Frame | What it shows |
| --- | --- |
| `built-four.jpg` | `match.mjs`'s `selected` frame for each navy, half size: Consortium and Commune on top, Directorate and Knights below, a Bastion selected |
| `strip-x2.png` | The Consortium strip at twice size: §3's value, tube and census in one row, clear of the rim band |
| `orders-x2.png` | The tutorial's orders panel at twice size, 288 px: a status icon and word on their own line, the countdown beside the word |

Still to build: the Consortium's and the Directorate's legends (§12.5, "Two legends"), and
Saira at 12 px for labels, a key's words and prose
([style-neon-noir.md](../../style-neon-noir.md), "Navy dress").

## Related

[ui-ux.md](../../ui-ux.md) §2, §3, §7, §10.5, §12.5 ·
[style-neon-noir.md](../../style-neon-noir.md) ·
[graphics-standards.md](../../graphics-standards.md)
