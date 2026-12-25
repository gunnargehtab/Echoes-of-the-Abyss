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
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction 0 --out <dir> --steps docs/screenshots/lower-console/frames.mjs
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

- **The row is the player's again.** In a live match a right click where the row was orders
  the hull there, and a drag from it draws a selection box, at 100% and at 150%.
- **The orders panel gains the room too** (§11). With every row a mission has shown at once
  and its withheld list open, 89 of 116 panels keep their full type at 1,440 × 900 where 69
  did, and 35 where 16 did at 1,366 × 768: `docs/screenshots/issue-2182/orders-fit.mjs`, run
  at the old cap and at the new one.
- **Fewer refusals run off a narrow screen** (§2, #2219). At 1,280 px only the longest `Alt`
  preview, at 200%, still leaves some no room. Before, a mission log beside that preview did
  from 150%.
