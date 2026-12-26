# The lower console

Evidence for the console at 172 px, where it was 246. The owner asked for a lower HUD at the
foot of the screen in December 2026, so that more of the screen is the game's, and on
25 December took 172 px and rows of 36 px over 196 px and rows of 44 (#2365). The rules are
[ui-ux.md](../../ui-ux.md) §2, "A console row is a pointer target" and "The tabs have no row of
their own", §11, "A 44 px target floor, and 36 px for a console row", and §12.5's card tables.

Every frame is the software rasteriser's: at Low graphics in the two of the tutorial, at High
in the rest. `before` is `main` at `51d058e96`.

```bash
bash .claude/skills/run-game/scripts/dev.sh start
# foot-1080, whole-1440 and the crops of tabs.png and navies.jpg
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction 0 --out <dir> --steps docs/screenshots/lower-console/frames.mjs
# mission-1280; scale-1080 adds "uiScale":2 to the settings, and is 1920x1080
SETTINGS_JSON='{"graphicsQuality":"low"}' SIZES=1280x720 VIEW_W=1280 VIEW_H=720 \
  node .claude/skills/run-game/scripts/drive.mjs \
  --url 'http://localhost:5173/?mission=prologue-sorrowgate' --out <dir> \
  --steps docs/screenshots/lower-console/mission.mjs
```

| Frame | What it shows |
| --- | --- |
| `foot-1080.jpg` | The foot of a 1,920 × 1,080 screen, before over after, with two hulls in hand and two yards working. Both are cut at the same height |
| `whole-1440.jpg` | The whole screen at 1,440 × 900 |
| `navies.jpg` | The console in each navy's glass, Consortium, Commune, Directorate and Knights, at its fullest: two hulls silent, three yards queued and the draw short |
| `tabs.png` | The command card's head, a row a navy in the same order. Four tabs on the 380-unit card, the Bastion's page as a fifth, and five on the 484-unit card. `BUILD`, `FOUNDRY` and `SLIPWAY` stand in one place in the first two columns |
| `mission-1280.jpg` | The tutorial at 1,280 × 720, with a hull in hand, every panel up and the mission log over MENU |
| `scale-1080.jpg` | The tutorial at 1,920 × 1,080 with the UI scale set to 200% |

![The foot of the screen, before and after](foot-1080.jpg)

## What it buys

| Window | UI scale | Console before | Console after |
| --- | --- | ---: | ---: |
| 1,920 × 1,080 | 100% | 246 px, 22.8% | 172 px, 15.9% |
| 1,440 × 900 | 100% | 246 px, 27.3% | 172 px, 19.1% |
| 1,366 × 768 | 100% | 246 px, 32.0% | 172 px, 22.4% |
| 1,920 × 1,080 | 200%, drawn at 157% | 386 px, 35.8% | 270 px, 25.0% |

- **The tabs' row is the player's again.** It took every left click. In a live match a click
  there now picks a hull, a drag draws a selection box and an armed attack-move lands, at 100%
  and at 150%, and none of them did before. A right click there orders the hull, as it always
  did.
- **The panels over the water gain room.** The mission log's foot is 30 px lower, and 72 in a
  window of 900 px and under. With every row a mission has shown at once and its withheld list
  open, 92 of 116 orders panels keep their full type at 1,440 × 900 where 69 did, and 46 where 16
  did at 1,366 × 768 (`docs/screenshots/issue-2182/orders-fit.mjs`).
- **A raised UI scale keeps the gain.** The largest scale a window holds is what it was (§11), so
  the esc menu is as it was too: `docs/screenshots/menu-glass/fit.mjs` reads the same in all four
  navies.
- **Fewer refusals run off a 1,280 px screen** (§2, #2219): 718 of 20,800, where 1,189 did. That is
  in the game's own typefaces, over 65 refusals, four navies, five scales, seven previews of a
  held `Alt` and none, with a mission log and without. None does under 200%, where 394 did.

## What it costs

- **Smaller targets.** A command cell, a yard's row and a fleet chip are 36 px tall, not 44. The
  UI scale brings the 44 back in a window 841 px tall or more. A 768 px window draws a row at
  40 px at the most, where it drew 49.
- **Closer lines.** The words keep their sizes but three: a group's digit and a yard's seconds
  are 16 px, not 18, and the Knights' tabs are 11 px on the 380-unit card, not 12. The scope is
  164 px across for 170, and the Consortium's map in it 93 px for 97. The free-water study's
  section, development only, is 107 px for 131.
- **Three refusal cases are worse**, all at 200% on 1,280 px with no log up. Beside one of the two
  longest previews, `DIVE 72 SIG · FLOOR · PR EDGE` or `DIVE · BREAKS SILENCE · CRUSH`, 144 of
  260 refusals run off the screen until `Alt` is let go, and beside `RISE 250s · FLOOR · PR EDGE`
  71 do. All fitted before MENU stood where their upper rows wrapped.
