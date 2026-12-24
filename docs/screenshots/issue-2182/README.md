# The glass HUD, built

Evidence for [#2182](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2182): the
liquid-glass HUD in a live match, on the software rasteriser, at 1,920 × 1,080 unless a
row below says otherwise. Those frames guided the build. **The
owner accepted [the GTX 1070's](#the-whole-hud-on-the-gtx-1070)** on 23 December 2026, taken
card by card and then whole. The target is the round-five
frames in [hud-liquid-glass](../../concept-art/hud-liquid-glass/README.md).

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
CROPS=<dir> node .claude/skills/run-game/scripts/drive.mjs --faction <0-3> --out <dir> \
  --steps docs/screenshots/issue-2182/card.mjs
CROPS=<dir> node .claude/skills/run-game/scripts/drive.mjs --faction <0-3> --out <dir> \
  --steps docs/screenshots/issue-2182/fleet.mjs
CROPS=<dir> node .claude/skills/run-game/scripts/drive.mjs --faction 0 --out <dir> \
  --steps docs/screenshots/issue-2182/fleet-lit.mjs
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction 0 --out <dir> --steps docs/screenshots/issue-2182/command.mjs
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction 0 --out <dir> --steps docs/screenshots/issue-2182/production.mjs
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction 0 --out <dir> --steps docs/screenshots/issue-2182/menu.mjs
CROPS=<dir> VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction 2 --out <dir> --steps docs/screenshots/issue-2182/legend.mjs
CROPS=<dir> LADDER_ALL=1 VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --faction <0-3> --out <dir> --steps docs/screenshots/issue-2182/ladder.mjs
CROPS=<dir> SETTINGS_JSON='{"graphicsQuality":"low"}' VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --faction 0 --out <dir> \
  --steps docs/screenshots/issue-2182/strip.mjs
```

| Frame | What it shows |
| --- | --- |
| `built-four.jpg` | `match.mjs`'s `selected` frame for each navy, half size: Consortium and Commune on top, Directorate and Knights below, a Bastion selected |
| `strip-x2.png` | The Consortium strip at twice size: §3's value, tube and census in one row, clear of the rim band |
| `orders-x2.png` | The tutorial's orders panel at twice size, 288 px: a status icon and word on their own line, the countdown beside the word |
| `calls-four.jpg` | `calls.mjs`'s `silent` frame for each navy, half size, in the same order: an escort selected and running silent, so the scope's round glass, the depth readout's capsule and four or five warned keys show (CHARGE greys outside its band, and a greyed key warns of nothing) |
| `calls-foot.png` | The Consortium's foot of the screen, `calls.mjs`'s `silent` crop over its `placing` crop: `silent running` on PING, DIVE, ENGAGE and MINE, CHARGE greyed by its own rule, then a Foundry armed and the prompt in the hint's lit capsule |
| `armed-foot.png` | The Consortium's foot at 1,440 × 900 and 125% UI scale, `calls.mjs`'s `armed` crop: an attack-move armed, its prompt trimmed to the capsule's room and keeping `ATTACK-MOVE armed: click the water` and `SHIFT queues`, while the count and `ESC cancels` drop |
| `selection-card.jpg` | The selection card (§12.5, "The selection card"): the round-five frames' four cards over `card.mjs`'s `silent` crop for each navy at 1,440 × 900, in the frames' order, Consortium, Commune, Directorate and Knights. One hull runs silent, so SPEED reads `−45% silent`, and the Commune's `−20%` wears its mark |
| `fleet-card.jpg` | The fleet card (§12.5, "The fleet card"): the round-five frames' four cards, then `fleet-lit.mjs`'s four crops, then `fleet.mjs`'s `silent` and `groups` for each navy, all at 1,440 × 900 in the same order. The second row is staged: the page marks a Harvester waiting and a hull at 38 % in each snapshot it receives, and one match wears each navy's dress in turn. In the last two rows three hulls run silent in hand, so both chips wear `S` and the second reads `+2`; then they are group 1 with nothing in hand |
| `command-card.jpg` | The command card (§12.5, "The command card"): the round-five frames' four cards, then `command.mjs`'s `squad` and `silent` crops at 484 px, then `silent` at 380 px and the build page at 380, the card's width at 1,440 × 900. One match wears each navy's dress in turn, so the hulls are the Consortium's in all four |
| `production-card.jpg` | The production card (§12.5, "The production card"): the round-five frames' four cards, then `production.mjs`'s `frame` and `late` crops at 1,920 × 1,080, then its `frame` and `three` crops at 1,440 × 900, each in the same order. The yards and the draw are staged: the page sets them in each snapshot it receives, so the berths, which it leaves alone, do not count the staged queues. One match wears each navy's dress in turn |
| `menu.jpg` | The tab row and MENU (§12.5, "The tab row and MENU"): a block for each navy, Consortium and Commune on top. In each, the round-five frame's row, then `menu.mjs`'s `squad` crop and its `armed` one, a Foundry waiting on its click, both at 1,920 × 1,080, the water between the two capsules cut out; then all five tabs in two narrow windows: its `hint` crop at 600 px, with the pointer on MENU and its hint line above the row, and its `five` crop at 480. One match wears each navy's dress in turn |
| `legend.jpg` | The Directorate's legend (§12.5, "The Directorate's legend"): the round-five frame's ladder and foot of the screen, then `legend.mjs`'s crops from one match seated as the Directorate. At 1,920 × 1,080: the hull where the match has it, at 600 m, then staged at 300 m, above the line, and at 1,900 m, where the readout widens. At 1,024 × 768: the same hull, then with an attack-move armed, whose prompt takes the words' room |
| `ladder.jpg` | The depth ladder's marks (§12.5, "The depth ladder"). On top, the round-five frame and `ladder.mjs`'s `frame` shot side by side for each navy, Consortium, Commune, Directorate and Knights, at 1,920 × 1,080: a hull at 1,140 m ordered to 1,200 m. Then the Directorate's at three times the size: the frame and the build at the Lid, and the frame and the build at the duct. Then its other states: two hulls ordered to 1,700 m, their order and a crushed hull under it, an order the orders panel stands beside, and a window 1,024 × 700. Last, a depth ordered just above the Directorate's 400 m line: 340 m at 1,920 × 1,080, written over the line, which stays whole, and 200 m in the short window, where the line keeps only its start, at the tube. Depths, orders and ratings are staged in each snapshot the page receives |
| `strip-short.jpg` | What the strip gives up in a short window (§12.5, "What stands on the glass"): a block for each navy, Consortium, Commune, Directorate and Knights, from `strip.mjs`. In each, a late match's strip at 1,440 px with 22 hulls and the alert up, then the middle game's there with 11; the late one at 1,366 px; at 1,280, with twelve hulls loud and then none, where the meter keeps its length; and at 1,024 the late one and the opening's. The figures are staged in each snapshot the page receives, and one match wears each navy's dress in turn |

Where these frames stand apart from the target, and why:

- **The strip** in the frames above draws one row of mono text, taken before §12.5 wrote
  its cells. The cells are built since 21 December, with what the strip gives up in a short
  window (`strip-short.jpg`, §13); these frames are not retaken.
- **The selection card** reads the live hull: one hull where the frames select two
  Corvettes, at 300 m or 600 m with no order, so no `GROUP 1`, `DUCT`, ORDERED or QUEUE
  shows.
  `rendererSmoke.test.ts`, "the selection card on the glass", holds each of those.
- **The fleet card** is 258 units wide where the frames draw 260, prints the production
  rows' `CRV` where they print `CORV`, and names no `I` key. Its bar under half is threat red (`#FF3B30`), where the frames use the red of
  a high SIG (`#E0452F`). `+N`, `NO HULL SELECTED` and `IDLE — NONE` are states the frames do
  not draw. §12.5 says why for each.
  `rendererSmoke.test.ts`, "the fleet card on the glass", holds its presses and its cases.
- **The command card** has the orders the frames' two Corvettes leave out, `RISE` and `DIVE`.
  `DECOY` says how loud it is and for how long, where the frames print a `25` that is no
  price in this game, and `MINE` stays live in silence, by the owner's call. CHARGE is greyed
  by its own rule. `rendererSmoke.test.ts`, "the command card on the glass", holds each line.
- **The production card** gives its rows the command card's pitch, 46 units where the frames
  have 48, so a third well clears the rim. `CRYSTAL` says what is banked and `RALLY` a
  distance and a bearing, where the frames print `no refinery` and a place. `idle`,
  `fitting`, `under construction` and `+2 YARDS` are states the frames do not draw. §12.5
  says why for each.
  `rendererSmoke.test.ts`, "the production card on the glass", holds its cases.
- **The tab row and MENU** set the pill of the tab on show flat at 13 % white, where the
  frames run it from 20 % to 6 %, and leave out its dark foot line and its shadow. MENU's
  `ESC` goes while `Esc` would let go of an armed order first. The frames draw neither that
  nor a narrow window.
  `rendererSmoke.test.ts`, "the tab row and MENU on the glass", holds both.
- **The Directorate's legend** sets its figures in the body face with its words, as the
  Consortium's does, where the frames set them in the data face. Its words move out as the
  readout widens, and give way to a passing hint and to a panel over them, which the frames
  do not draw.
  `rendererSmoke.test.ts`, "the Directorate's legend on the water", holds both.
- **The depth ladder** keeps the SIG tube's dark glass under its four waters, which the frames
  leave out, since without it the Lid's hatch falls under §12.5 rule 3's floor in one palette.
  The duct is the game's 1,100 to 1,300 m, its hatch stops short of the thermocline, and the
  depth ordered is 12 px where the frames' is 12.5. The pane and the orders panel start 2 units
  lower, since the build leaves 8 under the strip where the frames leave 6. The focus tick, the
  `Alt` preview, a hairline to a far order, several hulls, a short window, a panel over the
  figure and an order just above the Directorate's 400 m line are cases the frames do not draw. §12.5
  says why for each.
  `rendererSmoke.test.ts`, "the depth ladder's marks", and `depthLadder.test.ts` hold them.
- **The orders panel** starts at x 96, as in the frames, and is 288 px rim to rim. Its rows
  are narrower than when `orders-x2.png` was taken. `orders-fit.mjs` lays out every mission's
  panel at both widths and prints what that costs.
- **The scope** is a round glass round the whole map, where the frames draw a bearing scope
  2,800 m round its centre: the owner's call of 20 December, since §2 makes the scope the
  only view of the whole map. The map is about 29 % smaller than a square filling the disc.
- **The hint's capsule** stands only while the hint carries a refusal or an armed key's
  prompt (a placement, an attack-move), the owner's call; the rest of the time the hint is
  bare, since it stands all match.
- **No key greys for silent running.** The server lays a mine or fires and ends the silence
  rather than refusing, so the owner kept the keys live with `silent running` as a warning
  line. A mission's lock reads `withheld`.
- **The frames above predate the owner's calls of 21 December**, which took the rest as
  drawn and are built since `44654a413`: the depth readout at 20 px after a ring round a
  dot, in a capsule 18 px above the console; every line in the hint's capsule in the asks
  ink; and the scope's disc 4 px wider in its band, bending 1.2 times as hard. These frames
  still show the 10 px readout keyed by a bar, both capsules on one row and the hint in the
  label ink.

## The selection card, on the GTX 1070

Taken 21 December 2026 on `461b8cd3`, at 1,440 × 900 in Edge: `card.mjs` for each navy at
Low and at High, eight drives, each exiting 0 with no console error. The branch drew Low by
default at that commit, and High is the default since #2206, so both are here.

```bash
bash docs/screenshots/issue-2182/gpu/run.sh
```

| Frame | What it shows |
| --- | --- |
| [`gpu/selection-card-gpu.jpg`](gpu/selection-card-gpu.jpg) | The card at full size, Consortium, Commune, Directorate and Knights: one hull silent at Low, the same at High, then three hulls bound to group 1 at High |
| [`gpu/silent-four-high.jpg`](gpu/silent-four-high.jpg) | The whole `silent` frame for each navy at High, half size, Consortium and Commune on top. The fleet card in it was still being built |

- **The card reads as the software crops do.** The words, cells, chips and marks stand in
  the same places. The state line's meaning follows the match's noise, so it comes and goes
  between takes.
- **High shows in the glass.** The ground's lamps bend in the rim, green at its foot, and
  the ground's shading shows faintly through the field.
- **Three hulls read as §12.5 has it.** HULL is the sum and SIG the loudest. SPEED and the
  state are the first hull's, so they read `—` and `SYSTEMS LIVE` though one of the three
  runs silent.
- **Not staged:** damage, DUCT, ORDERED and QUEUE, which `rendererSmoke.test.ts` holds.

## The fleet card, on the GTX 1070

Taken 22 December 2026 on `5d74f5bf`, at 1,440 × 900 in Edge, at Low and at High:
`fleet.mjs` for each navy and `fleet-lit.mjs` once, ten drives, each exiting 0 with no
console error.

```bash
CARD=fleet.mjs OUT=.dev-loop/2182/fleet bash docs/screenshots/issue-2182/gpu/run.sh
CARD=fleet-lit.mjs ONLY="low-0 high-0" OUT=.dev-loop/2182/lit \
  bash docs/screenshots/issue-2182/gpu/run.sh
```

| Frame | What it shows |
| --- | --- |
| [`gpu/fleet-card-gpu.jpg`](gpu/fleet-card-gpu.jpg) | The card at full size, Consortium, Commune, Directorate and Knights. The first two rows are `fleet-lit.mjs`'s staged state at Low and at High, one match worn in each navy's dress; the rest are live: three hulls running silent at Low and at High, then at High group 1 with nothing in hand, and its key pressed |

- **The card reads as the software crops do.** The census, chips, keys and rows stand in the
  same places, and the hull under half reads in threat red in all four navies.
- **The idle row's words are lit.** `IDLE — 1 WAITING` glows softly in the asks ink at both
  qualities, and the row stays the one pink thing on the card.
- **High shows in the glass,** at the rim and faintly through the field, as on the selection
  card.
- **The key works in a live match.** A press on `1` takes the three hulls in hand again, and
  the selection card's title reads `GROUP 1`.

## The other cards, on the GTX 1070

Taken 22 December 2026 on `47c0c21b5`, at 1,920 × 1,080 in Edge, at Low and at High:
`command.mjs`, `production.mjs` and `menu.mjs` in one match each, worn in each navy's dress,
and `legend.mjs` seated as the Directorate. Eight drives, each exiting 0 with no console
error. The modules set the narrower windows themselves.

```bash
export VIEW_W=1920 VIEW_H=1080
for card in command production menu; do
  CARD=$card.mjs ONLY="low-0 high-0" OUT=.dev-loop/2182/$card \
    bash docs/screenshots/issue-2182/gpu/run.sh
done
CARD=legend.mjs ONLY="low-2 high-2" OUT=.dev-loop/2182/legend \
  bash docs/screenshots/issue-2182/gpu/run.sh
```

| Frame | What it shows |
| --- | --- |
| [`gpu/command-card-gpu.jpg`](gpu/command-card-gpu.jpg) | The command card, Consortium, Commune, Directorate and Knights: silent at Low, the same at High, then the squad page at High, all at 484 px; silent at 380 px at High; and the Consortium's build page at both widths |
| [`gpu/production-card-gpu.jpg`](gpu/production-card-gpu.jpg) | The production card in the same order: the staged `late` yards at Low and at High, `frame` at High, then `frame` and `three` at 1,440 × 900 |
| [`gpu/menu-gpu.jpg`](gpu/menu-gpu.jpg) | The tab row and MENU, a block of four rows for two navies, then for the other two: the squad page at Low, the same at High, a Foundry armed, and the 600 px window with MENU's hint. The water between the capsules is cut out at 1,920 px. The last row is the 480 px window |
| [`gpu/legend-gpu.jpg`](gpu/legend-gpu.jpg) | The Directorate's legend: a hull at 600 m at Low, the same at High, then at High at 300 m, at 1,900 m, in the 1,024 px window, and there with an attack-move armed |
| [`gpu/corners-x3.png`](gpu/corners-x3.png) | The depth readout and the tab row in the 1,024 px window, three times size, at Low and at High |

- **The four read as the software crops do.** Words, keys, wells and capsules stand in the
  same places, and nothing clips at the narrow widths.
- **High shows in the glass,** at the rim and faintly through the field, as on the first two
  cards.
- **A fault, fixed since: every capsule stood in a dark square.** With a hull under the
  thermocline the overlay tints the water, and the tint stopped at a rectangle round each
  capsule, so its corners showed dark. `EchoRenderer.ts` cut the overlay's mask with a box
  for each pane, the round ones among them, and now cuts each pane's outline.
  `legend.jpg`, above, is taken after the fix; the GPU frames here are from before it.
  `rendererSmoke.test.ts`, "the chart's marks round a pane of glass", holds it.

## The whole HUD, on the GTX 1070

Taken 23 December 2026 at 1,920 × 1,080 in Edge: `main` just before the glass, `9b57c5d94`,
against the merge that brought it, `8607a9ff7`. The owner accepted the look on these frames
the same day, on one condition: a cheaper bend, which is [built](#one-bend-a-pane).

```bash
bash docs/screenshots/issue-2182/gpu/accept.sh
CARD=strip.mjs ONLY="low-0 high-0" OUT=.dev-loop/2182/strip \
  bash docs/screenshots/issue-2182/gpu/run.sh
export VIEW_W=1920 VIEW_H=1080
CARD=ladder.mjs LADDER_ALL=1 ONLY="low-2 high-2" OUT=.dev-loop/2182/ladder \
  bash docs/screenshots/issue-2182/gpu/run.sh
CARD=ladder.mjs ONLY="low-0 low-1 low-3 high-0 high-1 high-3" OUT=.dev-loop/2182/ladder-rest \
  bash docs/screenshots/issue-2182/gpu/run.sh
```

| Frame | What it shows |
| --- | --- |
| [`gpu/accept-high-gpu.jpg`](gpu/accept-high-gpu.jpg) | A pair in hand at Close, High, Consortium, Commune, Directorate and Knights: before on the left, the glass on the right |
| [`gpu/accept-low-gpu.jpg`](gpu/accept-low-gpu.jpg) | The same at Low |
| [`gpu/accept-states-gpu.jpg`](gpu/accept-states-gpu.jpg) | The glass at High in the same order: Home, Survey, and Home with the pair silent and an attack-move armed |
| [`gpu/strip-gpu.jpg`](gpu/strip-gpu.jpg) | The strip late in a match with its alert lit, staged: 1,920 px at High, then 1,440 and 1,024 px, each at Low and at High |
| [`gpu/ladder-gpu.jpg`](gpu/ladder-gpu.jpg) | The ladder in four navies at Low and at High, then the Directorate's other states at High |
| [`gpu/bend-gpu.jpg`](gpu/bend-gpu.jpg) | Two cards at full size: the bend as built, and under it the cheaper one below |
| [`gpu/match.mp4`](gpu/match.mp4) | A clip: the Consortium at High, 23 seconds from Home down to Close, an order, silence, and out to Survey |

- **The HUD reads as the software frames do**, in all four navies at both qualities. Nothing
  is cut off, and every drive behind a frame exited 0 with no console error.
- **A fault in the water, not the glass's.** At Survey a red stripe between two green ones
  crosses the open water beside the map, before the glass and since
  ([twice as bright here](gpu/survey-stripe-x2.jpg)).
- **The strip holds with its alert lit.** No number is cut off or covered at 1,920, 1,440 or
  1,024 px.
- **The world under the glass is unmoved.** With the HUD hidden and the snow off, Low's Close
  frame is the same pixel for pixel. Home and Survey move 0.20 and 0.09 % of theirs, where
  two takes of the old tree move 0.20 and 0.07.

### What the glass costs

**The bend holds a match to 20 frames a second on this card**
([#2264](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2264)), where gate 6 has
High hold the display's 16.7 ms. At High and 1,920 × 1,080,
paced by the display at 60, a frame came every:

| Camera | Before the glass | With it |
| --- | --- | --- |
| Home | 16.7 ms | 49.4 ms |
| Close | 16.7 ms | 49.6 ms |
| Low | 16.7 ms | 49.8 ms |
| Survey | 16.7 ms | 49.9 ms |

Gate 6's other number, the 8 ms, does not see it: queued, the world's view reads 2.2 to 2.8 ms with the
glass and 2.5 to 3.1 before it, of 8. The browser draws the panes after the view is done.

[split.mjs](gpu/split.mjs) switches one part of the glass off at a time, at Home:

| Glass | A frame every, paced | Unpaced |
| --- | --- | --- |
| As built | 49.7 ms | 29.2 ms |
| No frost | 48.6 ms | 28.8 ms |
| No cap | 49.2 ms | 28.5 ms |
| No bend, the frost and tint kept | 16.7 ms | 9.7 ms |
| No glass at all | 16.7 ms | 8.8 ms |

The bend is the SVG filter in `glassLayer.ts`, run as a backdrop filter under each of twelve
panes, 28 % of the window. A browser that cannot run it draws the fourth row.

[bend.mjs](gpu/bend.mjs) keeps the glass and changes the bend alone, at Home:

| Bend | High, paced | High, unpaced | Low, paced |
| --- | --- | --- | --- |
| As built: three displacements a pane, for a fringe of colour | 50.2 ms | 29.1 ms | 50.8 ms |
| One displacement a pane, no fringe | 17.3 ms | 11.8 ms | 18.1 ms |
| The strip alone bends | 17.1 ms | 12.1 ms | 17.5 ms |
| The console's cards and scope alone bend | 33.3 ms | 20.1 ms | 33.8 ms |
| Nothing bends | 16.7 ms | 9.9 ms | 16.7 ms |

**One displacement a pane gives nearly all of it back**, missing the display about one frame
in 25 at High, and [side by side](gpu/bend-gpu.jpg) the rim reads the same. The owner took
it on 23 December 2026.

[timing.json](gpu/timing.json) holds every reading. Gate 6's unpaced queue ran out before a
frame did with the glass on, so its unpaced queued figures there are not read here.

### One bend a pane

Built for [#2264](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2264) and timed
the same evening, `23d28124` against `ecb4b44d`, both with a pair in hand. **A match holds the
display's 60 frames a second at all four cameras.** A frame came every:

| Camera | Three reads, High | One, High | One, Low |
| --- | --- | --- | --- |
| Home | 50.0 ms | 16.7 ms | 16.7 ms |
| Close | 50.0 ms | 16.7 ms | 16.7 ms |
| Low | 50.0 ms | 16.8 ms | 16.7 ms |
| Survey | 50.1 ms | 16.9 ms | 16.7 ms |

Each figure is a camera's average. High still drops a frame now and then: the worst at a
camera was 18.9 to 30.8 ms. At Survey, the slowest, the average is one miss in about 80, where
`bend.mjs` found one in 25 at Home. Queued, the world's view reads 2.2 to 2.8 ms, of 8.

- [`gpu/one-bend/navies-gpu.jpg`](gpu/one-bend/navies-gpu.jpg): Close at High in all four
  navies, three reads on the left and one on the right. The water and hulls drift between
  two takes.
- [`gpu/one-bend/rims-gpu.jpg`](gpu/one-bend/rims-gpu.jpg): the console at full size, the
  Commune's and then the Knights', three reads above one.
- [`gpu/one-bend/timing.json`](gpu/one-bend/timing.json): every reading.

```bash
BEFORE=23d28124 AFTER=ecb4b44d OUT=.dev-loop/2264/run \
  bash docs/screenshots/issue-2182/gpu/accept.sh paced-before paced-after paced-low time-after-1
```

## Related

[ui-ux.md](../../ui-ux.md) §2, §3, §7, §10.5, §12.5 ·
[style-neon-noir.md](../../style-neon-noir.md) ·
[graphics-standards.md](../../graphics-standards.md)
