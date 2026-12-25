# The lower console

Evidence for the console at 196 px, where it was 246. The owner asked for a lower HUD at the
foot of the screen in December 2026, so that more of the screen is the game's. The rule is
[ui-ux.md](../../ui-ux.md) §2, "The tabs have no row of their own", and §12.5, "The tabs and
MENU".

Every frame is the software rasteriser's: at High graphics in `foot-1080.jpg`,
`whole-1440.jpg` and `tabs.png`, at Low in the other two. `before` is `main` at `51d058e96`,
served beside the change from one backend.

```bash
bash .claude/skills/run-game/scripts/dev.sh start
# foot-1080, whole-1440 and the crops of tabs.png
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
| `tabs.png` | The command card's head after, a row a navy: Consortium, Commune, Directorate and Knights. Four tabs on the 380-unit card, the Bastion's page as a fifth, and five on the 484-unit card. `BUILD`, `FOUNDRY` and `SLIPWAY` stand in one place in the first two columns |
| `mission-1280.jpg` | The tutorial at 1,280 × 720, with a hull in hand, every panel up and the mission log over MENU |
| `scale-1080.jpg` | The tutorial at 1,920 × 1,080 with the UI scale set to 200% |

![The foot of the screen, before and after](foot-1080.jpg)

## What it buys

| Window | UI scale | Console before | Console after |
| --- | --- | ---: | ---: |
| 1,920 × 1,080 | 100% | 246 px, 22.8% | 196 px, 18.1% |
| 1,440 × 900 | 100% | 246 px, 27.3% | 196 px, 21.8% |
| 1,366 × 768 | 100% | 246 px, 32.0% | 196 px, 25.5% |
| 1,920 × 1,080 | 200%, drawn at 157% and 160% | 386 px, 35.8% | 313 px, 29.0% |

- **The row is the player's again.** It took every left click. In a live match a click there now
  picks a hull, a drag draws a selection box and an armed attack-move lands, at 100% and at
  150%, and none of them did before. A right click there orders the hull, as it always did.
- **The orders panel gains the room too** (§11). With every row a mission has shown at once
  and its withheld list open, 89 of 116 panels keep their full type at 1,440 × 900 where 69
  did, and 35 where 16 did at 1,366 × 768: `docs/screenshots/issue-2182/orders-fit.mjs`, run
  at the old cap and at the new one.
- **Fewer refusals run off a narrow screen** (§2, #2219). At 1,280 px, over every navy, scale
  and preview in the test runner's face, 112 of 10,400 do, where 292 did.

## What it costs

- **MENU stands 14 px higher**, its top 260 px over the screen's foot where the row's was 246,
  and the mission log over it gains 6 px of water, not 50.
- **One refusal case is worse.** At 200% on 1,280 px, beside the longest preview of a held `Alt`
  and with no log up, 56 of 208 refusals run off the screen until `Alt` is let go. All fitted
  before MENU stood where their upper rows wrapped.
- **The largest UI scale a short window holds grew by 1.8%** (§11), and the esc menu with it. By
  `docs/screenshots/menu-glass/fit.mjs`, in all four navies, every face of it still fits every
  window of 16:10 or wider. Settings does so with columns of 19.5rem at the least, where 20
  would leave it two of its three. In the four squarer windows Settings scrolls 107 to 223 px,
  where it was 77 to 203, and Controls up to 358, where it was 337.
