# The glass HUD, built

Evidence for [#2182](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2182): the
liquid-glass HUD in a live match, at 1,920 × 1,080 (one crop at 1,440 × 900) on the
software rasteriser. These frames
guide the build and are not offered for acceptance, which waits for the GPU run owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637). The target is
the round-five frames in [hud-liquid-glass](../../concept-art/hud-liquid-glass/README.md).

```bash
VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs --faction <0-3> \
  --out <dir> --steps docs/screenshots/issue-2182/match.mjs
VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
  --faction 0 --out <dir> --steps docs/screenshots/issue-2182/orders.mjs
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction <0-3> --out <dir> --steps docs/screenshots/issue-2182/calls.mjs
CROPS=<dir> SETTINGS_JSON='{"uiScale":1.25}' VIEW_W=1440 VIEW_H=900 \
  node .claude/skills/run-game/scripts/drive.mjs --faction 0 --out <dir> \
  --steps docs/screenshots/issue-2182/calls.mjs
```

| Frame | What it shows |
| --- | --- |
| `built-four.jpg` | `match.mjs`'s `selected` frame for each navy, half size: Consortium and Commune on top, Directorate and Knights below, a Bastion selected |
| `strip-x2.png` | The Consortium strip at twice size: §3's value, tube and census in one row, clear of the rim band |
| `orders-x2.png` | The tutorial's orders panel at twice size, 288 px: a status icon and word on their own line, the countdown beside the word |
| `calls-four.jpg` | `calls.mjs`'s `silent` frame for each navy, half size, in the same order: an escort selected and running silent, so the scope's round glass, the depth readout's capsule and four or five warned keys show (CHARGE greys outside its band, and a greyed key warns of nothing) |
| `calls-foot.png` | The Consortium's foot of the screen, `calls.mjs`'s `silent` crop over its `placing` crop: `silent running` on PING, DIVE, ENGAGE and MINE, CHARGE greyed by its own rule, then a Foundry armed and the prompt in the hint's lit capsule |
| `armed-foot.png` | The Consortium's foot at 1,440 × 900 and 125% UI scale, `calls.mjs`'s `armed` crop: an attack-move armed, its prompt trimmed to the capsule's room and keeping `ATTACK-MOVE armed: click the water` and `SHIFT queues`, while the count and `ESC cancels` drop |

Still to build: the Consortium's and the Directorate's legends (§12.5, "Two legends"), and
Saira at 12 px for labels, a key's words and prose
([style-neon-noir.md](../../style-neon-noir.md), "Navy dress").

Where these frames stand apart from the target, and why:

- **The strip** draws one row of mono text. The frames' labelled cells, icons, large SIG
  figure and scale ticks are in no section of [ui-ux.md](../../ui-ux.md), so nothing builds
  them yet. The one row costs room on a narrow window: on a 1,280 px strip the map name goes
  at 100%, the clock at 110%, and from 115% to 125% the draw bar prints through the contact
  count (§13).
- **The scope** is a round glass round the whole map, where the frames draw a bearing scope
  2,800 m round its centre: the owner's call of 20 December, since §2 makes the scope the
  only view of the whole map. The map is about 29 % smaller than a square filling the disc.
- **The hint's capsule** stands only while the hint carries a refusal or an armed key's
  prompt (a placement, an attack-move), the owner's call; the rest of the time the hint is
  bare, since it stands all match.
- **No key greys for silent running.** The server lays a mine or fires and ends the silence
  rather than refusing, so the owner kept the keys live with `silent running` as a warning
  line. A mission's lock reads `withheld`.
- **The depth readout** keeps its 10 px type in a capsule the frames fill with 20 px, and is
  keyed by the ribbon's marker bar where the frames draw a ring round a dot.
- **Both capsules stand on one row**, 8 px above the console, where the frames stand the
  readout's 18 px above the tabs; the hint's words keep the label ink where the frames set
  them in asks; and the scope's disc takes its navy's rim band and bend, where the frames'
  is 4 px wider and bends 1.2 times as hard. Each was taken in the build, unasked.

## Related

[ui-ux.md](../../ui-ux.md) §2, §3, §7, §10.5, §12.5 ·
[style-neon-noir.md](../../style-neon-noir.md) ·
[graphics-standards.md](../../graphics-standards.md)
