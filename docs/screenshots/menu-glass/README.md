# The menus in the HUD's glass

Evidence for every menu's move from the plate VI card to the HUD's liquid glass, which the
owner asked for in December 2026. The rule is [ui-ux.md](../../ui-ux.md) §12.5, "The menus'
glass", and the port's fifth glass is in [style-neon-noir.md](../../style-neon-noir.md), "The
pane".

Every frame is the software rasteriser's, at Low graphics and 1,440 × 900. None is the named
GPU's and none times one: that run is owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

```bash
bash .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/menu-glass/frames.mjs <dir> port
node docs/screenshots/menu-glass/frames.mjs <dir> match <navy 0-3> \
  lobby,menu,leave,mission,result
node docs/screenshots/menu-glass/frames.mjs <dir> match 2 first
node docs/screenshots/menu-glass/bend.mjs <dir>
```

## Frames

In a pair, the left is `main` at `7ee2046a9` and the right is this change.

| Frame | What it shows |
| --- | --- |
| `menu.jpg` | The esc menu over a live match, in the Consortium's bronze. The HUD's words are gone from under it, and the hull behind it shows through |
| `navies.jpg` | The same menu in each navy's glass: Consortium and Commune on top, Directorate and Knights below. The Consortium's is about to leave, so its cost is lit in threat |
| `first-figures.jpg` | The HUD before the room's first figures, in the Directorate's glass: §3's dashes, where the plate VI card stood. The room's snapshots are held back in the page to show it, so the client has called the link lost as well, and its notice stands over the match in the port's glass |
| `ready-room.jpg` | The ready room. The HUD, which had no figure to give, is put away, and the room has a `MENU` of its own |
| `results.jpg` | A match's result as it was and is; below, a mission's, then the menu opened over a match's result, which puts the result away. The mission's card is staged over a skirmish: no mission ends in the time a drive has |
| `title.jpg` | The title. The hydrophone takes the window, and its strip is the match's own in size and place |
| `settings.jpg` | Settings. Before, its title is off the top of the window, where no scroll reached it |
| `board.jpg` | The campaign board, over the world it stands on |
| `bend.jpg` | Why no `z-index` may stand between a pane and the page. Left, the credits' pane over a lattice as built; right, the same with `z-index: 1` on its panel. The lens bends nothing there and the field is flat grey |

## Measured

How far each screen ran past its window, in px, at 1,280 × 720, 1,366 × 768, 1,440 × 900,
1,536 × 864 and 1,920 × 1,080. The other eight screens ran past none, then or now.

| Screen | Before | After |
| --- | --- | --- |
| Settings | 115, 91, 35, 53, 0 | 0 at all five |
| Controls | 69, 45, 0, 6, 0 | 0 at all five |

Lowest contrast of any text against the pixels behind it, read off frames like these. The
floors over the brightest water are `menuGlass.test.ts`'s, for every well on all five glasses.

| Where | Lowest | Which |
| --- | --- | --- |
| The port's ten screens | 6.1:1 | a label on the match browser |
| The ready room | 5.8:1 | the card of a navy someone else holds, greyed |
| The esc menu, its cost and its Settings | 7.0:1 | the Directorate's |
| A result | 5.3:1 | `Contact lost`, in the ink the banner is set in |
