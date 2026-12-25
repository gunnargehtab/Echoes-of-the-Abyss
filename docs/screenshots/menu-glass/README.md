# The menus in the HUD's glass

Evidence for every menu's move from the plate VI card to the HUD's liquid glass, which the
owner asked for in December 2026. The rule is [ui-ux.md](../../ui-ux.md) §12.5, "The menus'
glass", and the port's fifth glass is in [style-neon-noir.md](../../style-neon-noir.md), "The
pane".

Every frame outside [the GTX 1070's](#on-the-gtx-1070) is the software rasteriser's, at Low graphics,
in a window of 1,440 × 900 unless its row says otherwise.

```bash
bash .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/menu-glass/frames.mjs <dir> port
node docs/screenshots/menu-glass/frames.mjs <dir> match <navy 0-3> \
  lobby,menu,leave,mission,result
node docs/screenshots/menu-glass/frames.mjs <dir> match 2 first
node docs/screenshots/menu-glass/frames.mjs <dir> mission
node docs/screenshots/menu-glass/bend.mjs <dir>
node docs/screenshots/menu-glass/join.mjs
node docs/screenshots/menu-glass/fit.mjs port
node docs/screenshots/menu-glass/fit.mjs <navy 0-3>
```

Run one at a time. The server seats two matches at a time for one address and holds a left seat
for 90 seconds, so restart it between runs. `gpu.mjs` is the timing's, and its header has the
command.

## Frames

In a pair, the left is `main` at `7ee2046a9` and the right is this change.

| Frame | What it shows |
| --- | --- |
| `menu.jpg` | The esc menu over a live match, in the Consortium's bronze. The HUD's words are gone from under it, and the hull behind it shows through |
| `navies.jpg` | The same menu in each navy's glass: Consortium and Commune on top, Directorate and Knights below. The Consortium's is about to leave, so its cost is lit in threat |
| `first-figures.jpg` | The HUD before the room's first figures, in the Directorate's glass: §3's dashes, where the plate VI card stood. The room's snapshots are held back in the page to show it, so the client has called the link lost as well, and its notice stands over the match in the port's glass |
| `ready-room.jpg` | The ready room. The HUD, which had no figure to give, is put away, and the room has a `MENU` of its own |
| `results.jpg` | A match's result as it was and is; below, a mission's, then the menu opened over a match's result, which puts the result away. The mission's card is staged over a skirmish: no mission ends in the time a drive has |
| `mission-1280.jpg` | A mission's result at 1,280 × 720, over the tutorial. It stands 8 px clear of the mission log, whose last line is the one that decided the run. The card is staged |
| `title.jpg` | The title. The hydrophone takes the window, and its strip is the match's own in size and place |
| `settings.jpg` | Settings. Before, its title is off the top of the window, where no scroll reached it |
| `board.jpg` | The campaign board, over the world it stands on |
| `bend.jpg` | Why no `z-index` may stand between a pane and the page. In a window of 900 × 560: left, the credits' pane over a lattice as built; right, the same with `z-index: 1` on its panel. The lens bends nothing there and the field is flat grey |
| `hud-panels.jpg` | The same fault on `main`'s HUD, which this change leaves alone: over the lattice the strip bends its lines, and the orders and the contact log do not ([#2344](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2344)) |

## On the GTX 1070

Taken 25 December 2026 in Edge, this change at `6abca4a88` against `main` at `a26395ea8`.
**A match keeps the browser's full pace with each menu open, at High and at Low.** `gpu.mjs` at
1,920 × 1,080 read a frame every, in ms:

| Open over the match | High, paced | Low, paced | High, unpaced | Low, unpaced |
| --- | ---: | ---: | ---: | ---: |
| The match alone | 17.7 | 17.6–17.7 | 10.8 | 10.0 |
| The menu | 17.6–17.7 | 17.6–17.7 | 7.3 | 5.3 |
| Settings | 17.6 | 17.6 | 7.3 | 5.8 |
| Controls | 17.6 | 17.6–17.8 | 8.7 | 7.0 |

- **The pace that day was 17.5 to 17.6 ms,** on an empty page too, where the same screen read 16.7 on 23
  December. A paced figure is read against that. The slowest here misses about one frame in 80, and no
  single frame took more than 27.2 ms.
- **A menu costs less than it puts away.** Unpaced, the match draws faster with any of the three open
  than alone.

The frames are at High, in a window of 1,440 × 900. In a pair, the left is `main` and the right is this
change:

| Frame | What it shows |
| --- | --- |
| `gpu/title.jpg` | The title |
| `gpu/menu.jpg` | The esc menu over a match, in the Consortium's bronze |
| `gpu/navies.jpg` | The same in each navy's glass |
| `gpu/settings.jpg` | Settings over a match |
| `gpu/results.jpg` | The ready room and a match's result; below, a mission's card, staged over a skirmish, and the menu about to leave |
| `gpu/port.jpg` | The port's other screens: the board, a solo game, the match browser; below, a briefing, the credits and the record |

![The esc menu over a live match, before and in the Consortium's bronze glass](gpu/menu.jpg)

The panes bend, tint and light as the software's do. [#2344](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2344)
shows here too: the orders and the contact log stand flat grey beside them. `gpu/timing.json` holds every
reading.

## Measured

How far each screen ran past its window, in px, at 1,280 × 720, 1,366 × 768, 1,440 × 900,
1,536 × 864 and 1,920 × 1,080. The other eight screens ran past none, then or now.

| Screen | Before | After |
| --- | --- | --- |
| Settings | 115, 91, 35, 53, 0 | 0 at all five |
| Controls | 69, 45, 0, 6, 0 | 0 at all five |

`fit.mjs` reads that in fifteen windows from 1,280 × 720 to 2,560 × 1,600, eleven of them 16:10
or wider. Every screen of the port fits all fifteen, and so do the esc menu's four faces at
100 %, in each navy's glass. At the largest UI scale each window holds they fit the eleven. In
the other four Settings runs 77 to 203 px over and Controls up to 337, and they scroll. In a
match it then resigns, and reads how far the canvas's verdict stands over the result's card: 3 px
at the least, in a window 400 px tall, and 44 or more from 720 up.

Lowest contrast of any text against the pixels behind it, read off frames like these. The
floors over the brightest water are `menuGlass.test.ts`'s, for every well on all five glasses.
The chart beside the board is not in it: it is a picture, hidden from a screen reader, and the
board says the same in words. Its region names are small and in their navies' inks, and *The
trench country* reads about 2.9:1.

| Where | Lowest | Which |
| --- | --- | --- |
| The port's ten screens | 6.1:1 | a label on the match browser |
| The ready room | 5.8:1 | the card of a navy someone else holds, greyed |
| The esc menu, its cost and its Settings | 7.0:1 | the Directorate's |
| A match's result | 5.3:1 | `Contact lost`, in the track's red |
| A mission's result | 4.5:1 | `Failed`, in the threat ink, whose floor is 3:1 |

**From the click to the HUD.** `join.mjs` logs what stands on screen at every change, and exits
1 on a gap. It takes five ways in: the tutorial joined, its seat resumed, a second match in the
same page joined from a hidden tab, a match that ended while its player was away, and another such
with the menu opened in the wait. It finds no gap in any: the notice stands until the HUD has
drawn in its navy's glass, and the panels, or the result, come up with it. A result closes the
menu as it comes up. A development build can stop drawing on a fault of its own
([#2348](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2348)), which reads as a wait
with no end, so it prints any page error too.
