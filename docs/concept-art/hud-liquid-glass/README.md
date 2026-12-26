# In-match interface — liquid glass on the Console

One HUD drawn as liquid glass on the Console's own seats, with each navy a slight tint and a
few small changes on top. The owner took it as drawn on 20 December 2026, with the orders
panel narrowed to 288 px, and [ui-ux.md](../../ui-ux.md) §12.5 and
[style-neon-noir.md](../../style-neon-noir.md) "Navy dress" are written from these frames.
Those documents stay the source of every rule cited below: where a frame and one of them
disagree, the document is right, and "What the docs took" below records each place the build
departs from these frames, the owner's later calls among them.

This is the fifth round, and the second in glass. The [first](../hud-mockups/README.md)
chose the Console layout. The [second](../hud-materials/README.md) gave it four materials,
one per navy, which #2180 built and the owner did not accept. A third, one layout per navy,
was drawn on 18 December and set aside unreviewed. The fourth, on 20 December, drew the
glass over seats of its own: SIG as a tube in the top-left corner, production in the right
column and the command keys without a card.

![The four tints side by side, over the same world](renders/four-tints.jpg)

## What the owner answered

The owner answered this round on 20 December 2026:

- **The glass on the Console's seats:** taken as drawn. The documents are amended from
  these frames, then the client is built.
- **A greyed key's reason:** as drawn, `silent running` on the key and the whole sentence
  in the hint bar.
- **The orders panel's foot:** keep the centre box clear. The panel narrows to 288 px,
  under §2's 340, and its lines wrap to more of them. The frames are redrawn so.

Five more calls came the same day, on the software build's frames:

- **The scope:** a round glass round the whole map, inscribed in the disc, about 29 %
  smaller.
- **The lens's reach:** the browser's filter. Chrome and Edge bend; the rest stand on the
  field.
- **The sheen:** it ends at the rim, on the band and off the field.
- **The capsules:** the depth readout's, and the hint's while it carries a refusal or a
  prompt.
- **A key under silent running:** live, with `silent running` as a warning line, and the
  hint saying a press breaks the silence. This replaces the greyed key above for silent
  running; a mission's lock still greys its key.

"What the docs took", below, lists every amendment. They answered the fourth round the same
day:

- **The glass:** taken, with *"one more round of mockups (With lens on)"*.
- **The tints:** as drawn, slight.
- **The faces:** as drawn, so the Knights keep Bruno Ace SC (option A below).
- **The layout:** *"The Console's layout, in glass"*. Round four's own seats are set
  aside, and every seat here is §2's.

"With lens on" reads three ways, and the owner was not asked which:

- **A, taken:** the bend shows at full size over the game's own world, not only over
  stripes, so the glass itself changes. Round four's bend showed only over stripes.
- **B:** the lens stays on as round four drew it, and only the seats change. That reads the
  note as "keep the lens", which asks for nothing new.
- **C:** round four's glass, with the note answered by evidence: an on and off pair over
  the world for each navy.

A is taken because it is the only reading under which the note asks for something. What
it bought over this plate is small, and "One glass" says how small. The reading goes to the
owner on Look Calls with the frames, and the owner took the frames as drawn.

## What is held still

The moment, the world plate and the words are round two's: two Corvettes in Silent
Running, control group 1, ordered to the nodule field on The Ventfront Divide, with the
break-silence hint up. The world behind each frame is
[hud-materials/world/world.png](../hud-materials/world/world.png). The orders and the
mission log carry the Sorrowgate's words as its panels hold them at T+06:24. That mission
has nothing to build and withholds seven of the player's actions
([mission-sorrowgate.md](../../mission-sorrowgate.md) §11), and the frame pairs its words
with an economy and a full command card, so that every block of the console is drawn full,
as round two's did.

Round four's four doctrine rules stand: the Commune's `SPEED −20%`, `ENGAGE`'s price
(`+25 SIG`, the Knights' `+10 SIG`), the Consortium's legend at SIG 60 and the
Directorate's at 400 m. These words differ from round two's, each to match the client or
the room the Console's seats leave:

- The clock reads `T+06:24`, not `T+06:12`, so that the mission log's fifth line, which
  lands at T+06:20, is in.
- The orders are the mission's, where round two's three rows were not: at T+06:24 the
  panel holds the station, `OPEN` with its countdown `04:16` to the arch's fall at T+10:40,
  and the silence order, `KEPT`. Each row is the court's reading, marked `OPTIONAL` as
  neither decides the result, over its plain gloss, word for word from the literal, and
  the withheld list is folded to `7 actions withheld`. The
  status words are the client's (`objectiveWords.ts`), where round two printed `MET`,
  `LIVE` and `PENDING`, and the panel's title is the client's `ORDERS`.
- The mission log is drawn, titled `IN THE WATER` and scrolled to its newest line: Voice
  Ren Kalliso's at T+06:20, word for word from the mission's literal. Round two drew none.
- The fleet's census heads its block, `3 HULLS · 2 STRUCTURES`, where round two put
  `2 SELECTED` there and a census by class at its foot.
- `IDLE — 1 WAITING · I TO GO` loses round two's `TAP OR`.
- MINE and CHARGE are named as the client names them, without round two's `40` and `60`,
  and their greyed keys read `silent running` where round two printed `disabled — silent
  running` ("What the docs took" has the three ways).
- `DRAW 6/4` stands on the strip with its segmented bar, as §2 keeps it while draw is made
  or asked for, and the contact log has its fold button.
- `PING` prints `2,400 m` without round two's `cost`, and MENU loses `the water runs`.

## One glass

Every panel is one lens in two layers, and both show the world bent.

- **The lens** takes the world plate through a displacement map cut from the pane's own
  outline. Across the pane it magnifies the water about the centre, 1.12 to 1.22 times by
  navy. In the rim, 10 to 13 px wide by navy and three quarters of that on the small
  panes, it pulls in water from beyond the edge, hardest at the edge, so a line crossing a
  pane kinks at the rim. A bright thing seen through it fringes, blue a little further
  than red. It is barely blurred.
- **The field** inside the rim, where all the type sits, is frosted 0.6 to 1.5 px by navy,
  lifted in saturation and veiled at 18 %. Its backdrop is the lens's output, so the
  magnification shows through it.
- **One light** falls from the top left: each rim is lit at that corner and the opposite
  one, a fine line marks where rim and field meet, and every panel casts a shadow downward
  only.

The map is computed in the page from the same radii and chamfers that cut both clip paths
and draw the rim, so they cannot disagree.

Round four's lens did not show over the world, for two causes. Each pane's shadow was drawn
under its own glass, and the glass sees what lies behind it, so the water under every pane
was dimmed to about a third before the lens could bend it: each shadow is now cut away
under its glass. And the field was frosted 6 to 11 px under a 36 % veil, which drowned
whatever the rim had bent. This round frosts 0.6 to 1.5 px, veils 18 %, bends about three
and a half times as hard (a map scale of 160 to 300 against 46 to 90), and adds the
magnification. Type still holds every floor. The contact log, which stands over the
plate's light shaft, is the one pane veiled deeper, at 26 %, with its tint at 60 %.

At full size the bend shows plainly in one place: inside the hint's capsule, where the
corvettes' dashed route kinks and fringes ([on](renders/lens-world-on.png),
[off](renders/lens-world-off.png), the Commune at 1x, every word in place). Under the fleet
and the commands the plate's dashed ring and the vent lights move as well, but only a
difference map of the pair shows it; to the eye the two panes are the same. Over the
plate's near-black floor there is nothing for the lens to bend, and magnifying the Commune
1.45 times was tried and showed no more. Drawn on these seats with round four's glass and
its shadows cut away, the frame is hard to tell from this round's except in the hint's
capsule and a slightly lighter veil. Over black and white stripes the bend shows plainly
([on](renders/lens-on.png), [off](renders/lens-off.png), the selection and fleet at 2x).
Each pair differs by the displacement alone.

## The Console's seats, in glass

The seats are §2's, and the same in all four:

- **The strip** across the top, 60 px tall: SIG `042` beside its glass tube, §3's 240 by
  12 px, the stops cut at 30 and 65 with the bands as an unlit legend under it; the unit
  census; NODULES, CRYSTAL, BIOMASS, BERTHS and DRAW; `TRACKED ×1` on a threat-lit well;
  the map and the clock; and the contact count.
- **The depth ribbon** down the left edge, a glass column 30 px wide from 0 to 3,000 m:
  the Lid hatched in threat ink, the duct in the tells ink, a bead at 1,140 m and the
  ordered 1,200 m as a dashed ghost. The band names stand on the water beside it, and its
  readout, `1,140 m`, is a small glass at its foot.
- **The orders** top left, 288 px wide from x 96, so their edge stops at x 384, clear of
  the ribbon and its band names, and as tall as what they hold, 266 to 270 px by navy. At
  that width the silence row's reading takes two lines and its gloss three.
- **The contact log** top right, 340 px wide and 227 to 233 px tall by navy, about 21 % of
  the height against §2's cap of 30 %, with its fold button.
- **The mission log** bottom right, 150 px tall, 14 % against a cap of 18 %, with its fold
  button and a scroll thumb. It stands clear of the heard Tier 3 contact the plate draws
  at about x 1600–1650 by y 600–674.
- **The hint line**, transient, centred above the console.
- **The tabs** as one capsule above the scope, SQUAD up, and **MENU** as a capsule at the
  right.
- **The console**, five panes 188 px tall: the round scope; SELECTION; FLEET with its
  five group keys; COMMANDS, under its rule line, a grid of four by three 44 px keys,
  MINE and CHARGE greyed and two cells empty; and PRODUCTION, two 44 px yard rows and a column of BERTHS, DRAW,
  CRYSTAL and RALLY.

## Four tints

| Navy | Glass | Corner | Faces | Its doctrine, in this frame |
| --- | --- | --- | --- | --- |
| Consortium | Smoked bronze, bolts at the top corners, a 12 px rim, magnified 1.16 times | 12 px round | Oxanium, Share Tech Mono | `KLAXON · over 60: +12% damage` under the census in the strip, and a dashed line at 60 on the tube, both unlit. The mark is not drawn: the selection's SIG 8 is not over 60 |
| Commune | Sea glass, the most liquid: a 13 px rim, the hardest bend and the most magnification, 1.22 times | 24 px, one lobe of 40 px | Audiowide, Space Mono | The leaf mark beside `SPEED −20%` |
| Directorate | Slate water glass, one titanium edge, an 11 px rim, 1.14 times | Chamfered top left and bottom right | Saira Stencil One, Kode Mono | A dashed 400 m line out of the ribbon, and `above 400 m: −20% speed` and `hull bleeds to 85%` beside the depth readout, unlit. The mark is not drawn: 1,140 m is below 400 m |
| Knights | Cyanotype blue with the least frost, a ruled staff in the glass and two pins, a 10 px rim, 1.12 times | 8 px round | Bruno Ace SC, Geist Mono | The blade mark beside `ENGAGE`'s `+10 SIG`; the two rule lines are doubled |

The information inks are one set in all four (`palette.ts`, standard): SIG bands
`#3FA86A` / `#F2B233` / `#E0452F`, friendly `#5FD0C0`, threat `#FF3B30`, tiers
`#4A7A8C` / `#6FA8BF` / `#A8D0E0` / `#FF6B5B`. Tells is `#40E0FF`, 26 dE from friendly
teal, Tier 2 and Tier 3, its three nearest; asks is `#FF4FD8`, 43 dE from Resonance
Crystal, its nearest. A navy's console accent draws its mark and its two rule lines and
nothing else.

## Faces

The owner took the faces as drawn. Each navy's two were set in round four against the
brief its first faces were picked to ([art-direction.md](../../art-direction.md), "Fonts"):
angular industrial, soft rounded, blocky military and sharp serif. Every data face is
monospaced and near the width the columns were set for.

| Navy | Titles | Data | Round two's |
| --- | --- | --- | --- |
| Consortium | Oxanium 700 | Share Tech Mono | Federo, IBM Plex Mono |
| Commune | Audiowide | Space Mono | Fraunces, DM Mono |
| Directorate | Saira Stencil One | Kode Mono | Big Shoulders Stencil, JetBrains Mono |
| Knights | Bruno Ace SC | Geist Mono | IM Fell English SC, Courier Prime |

The Knights' titles drop the serif their brief asked for. Round four put three options:
**A**, Bruno Ace SC, sharp and wide, of a kind with the other three; **B**, Cinzel, a sharp
serif that reads as old beside them; **C**, IM Fell English SC, round two's face. The
owner's "as drawn" takes A.

Labels, key names and the objectives' lines share one body face in all four: Saira, whose
square shoulders read as engineered at 12 px. A percent sign takes the body face too, since
Kode Mono's reads as "/." at 12 to 14 px. This round also sets the ribbon's band names in
it: in the Commune's title face SHELF ran into the orders, and at its title scale the names
fell under 12 px.

Each sheet sets one navy's round-four frame in round two's faces and body, the faces drawn
and two more pairings: [Consortium](faces/Consortium.jpg), [Commune](faces/Commune.jpg),
[Directorate](faces/Directorate.jpg) and [Knights](faces/Knights.jpg); and one sets
[the body face](faces/body.jpg). Every face on the sheets is under the SIL Open Font
License 1.1, as the faces they would replace are. The faces are settled, so the sheets
were not set again on this round's seats.

## The four frames

| Navy | Chrome | Centre box | Controls under 44 px | Type under 12 px | Texts under floor | Frame |
| --- | --- | --- | --- | --- | --- | --- |
| Consortium | 36.7 % | 0 px | 0 of 34 | 0 | 0 of 213 | [render](renders/Consortium.jpg) |
| Commune | 36.5 % | 0 px | 0 of 34 | 0 | 0 of 208 | [render](renders/Commune.jpg) |
| Directorate | 36.7 % | 0 px | 0 of 34 | 0 | 0 of 215 | [render](renders/Directorate.jpg) |
| Knights | 36.6 % | 0 px | 0 of 34 | 0 | 0 of 208 | [render](renders/Knights.jpg) |

Chrome counts every pixel the HUD changes, glass and shadow included, though the water
shows through all of it. Of the Commune's 36.5 % and the Knights' 36.6 %, the shadows are
2.2 points each and the mission log 2.4 and 2.5. §2's count, "close to 30 %", has neither,
since the mission log mounts only while a mission has lines; counted so, both read 31.9 %.
Nothing is in the centre box: the orders panel ends at x 384, and its shadow is kept on its
own side of that edge. The `006` in its header is SIG's band ink, so it is held at 3:1 as
an information ink, with the words around it at 4.5:1.

## How they are made and checked

The four artboards are written by one script, so the layout cannot drift between navies.
Run from this directory:

```text
node build.mjs                                       writes artboards/<Navy>.dc.html
node render.mjs artboards/Commune.dc.html renders/Commune.jpg
node render.mjs artboards/Commune.dc.html crop.png --crop 0,760,340,320 --scale 2
node measure.mjs artboards/Commune.dc.html           the five readings in the table
node lens.mjs artboards/Commune.dc.html renders/lens --crop 180,820,640,260 --scale 2
node lens.mjs artboards/Commune.dc.html renders/lens-world --crop 540,740,800,340 --world
node faces.mjs                                       writes faces/<Navy>.jpg and faces/body.jpg
```

`measure.mjs` hides the world and the hint and counts what is left (chrome, and what of it
falls in the centre box, x 384–1536 by y 216–864); reads every control marked `data-ctl`
and every text's computed size; and holds each text's ink against the ground behind it with
the glyphs hidden: 7:1 for text and titles, 4.5:1 for labels and greyed keys, 3:1 for an
information ink. It does not measure a glyph drawn as a path, and none is. `lens.mjs`
removes only the displacement from every glass layer, so frost, tint and veil stay; with
`--world` it hides nothing, and without it the world is swapped for stripes and the words
are hidden. `faces.mjs` sets whatever artboards stand in `artboards/`, so run now it would
set this round's.

## What the docs took

The seats are §2's own. On 20 December 2026 the owner took these frames as drawn, and the
documents were amended from them (#2182):

- **§2's console** is 246 px: 44 px tab capsules over 188 px blocks, where the client's was
  208 px with 24 px tabs. A block holds its rim band, its title and three rows of 44 px
  cells, none of them on the band, which a 172 px block cannot. The built console is lower
  than these frames since later in December 2026: 172 px in all, its tabs in the command
  card's head, MENU on the water and its rows 36 px ([ui-ux.md](../../ui-ux.md) §2).

- **§2's orders panel** is 288 px wide, where the contact log and the mission log stay 340.
  At 340 its foot reached about 5,000 px into the centre box, since §2 makes it as tall as
  what it holds; at 288 its edge stops at x 384 and nothing of it is in the box. The owner
  chose this over letting it reach in.
- **§3's readout** stands beside the meter, not under it: `042` to the tube's left and the
  census to its right, in the strip's one row. The meter itself is §3's 240 by 12 px.
- **§7's keys under silent running** stay live. The frames grey MINE and CHARGE with
  `silent running` on their second line, but the server lays the mine or fires and ends
  the silence rather than refusing, so on 20 December 2026 the owner kept the keys live
  with `silent running` as a warning line in the asks ink, and the hint saying that a
  press breaks the silence. A mission's lock still greys its key, which reads `withheld`,
  the word §10.5's list uses, with its own authored reason in the hint bar.
- **§10.5's status word** stands on a line of its own over the reading, with a countdown
  beside it, where §10.5 set the word in a 3.2rem column beside the reading and the
  countdown under it.
- **§12.5's dress** is four tints of one glass, and
  [art-direction.md](../../art-direction.md) "UI Direction" and
  [style-neon-noir.md](../../style-neon-noir.md) "Navy dress" give up the material
  dresses' opacities, 84 to 97 %, for a lens over a field veiled at 18 %. §12.5 adds a cap
  on the field that these frames do not draw. It holds the floors over a lamp's core behind
  a pane, and over this water it moves under 0.1 % of the console's pixels by more than 12
  levels. The frames lay the rim's sheen over the field, where no level of the cap held the
  floors under it; the owner ended it at the rim on 20 December 2026, and §12.5 and
  [style-neon-noir.md](../../style-neon-noir.md) "The pane" lay it on the band alone. The
  owner took the browser's backdrop filter for the lens the same day: Chrome and Edge bend,
  and the rest draw the field alone. The frames bend each colour a little further than
  the last, for a fringe at the rim. The build bends all three alike, since 23 December
  2026: the fringe held a match to 20 frames a second
  ([#2264](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2264)).
- **§5's scope** is a round glass round the whole map. The frames draw a bearing scope,
  2,800 m from its centre to its rim; §5's is the square of the whole map, and §2 calls it
  the only view of it. The owner kept the whole map and took the round glass on 20
  December 2026: the map's square is inscribed in the disc's field, about 29 % smaller
  than a square that fills it.
- **§2's two capsules**, taken the same day: the depth readout always stands in its
  capsule, and the hint line in its own only while it carries a refusal or an armed key's
  prompt, a structure being placed or an attack-move waiting on its click. The rest of the
  time the hint stands bare on its row, since it stands all match where the frames' hint is
  a passing prompt. The build sets both capsules on one row 8 px above the console, where
  the frames stand the readout's 18 above the tabs; keys the readout with the ribbon's
  marker bar, not a ring round a dot; keeps its 10 px type; and keeps the hint's words in the
  label ink, not asks.
- **§5's disc** takes its navy's own rim band and bend, where the frames' scope disc has a
  band 4 px wider and a bend 1.2 times the navy's.
- **The faces**: [style-neon-noir.md](../../style-neon-noir.md) "Type" and "Navy dress",
  §12.5's table and [art-direction.md](../../art-direction.md) "Fonts" take the four
  pairings above, the Hadron serif dropped, and Saira for labels, keys and prose.
- **Two engraved legends**, the Consortium's at SIG 60 and the Directorate's at 400 m, in
  §12.5's "Doctrine marks". Each is unlit, states a doctrine's threshold in plain words,
  and stands whether or not the bend is live; the mark beside the value still shows only
  while it is.

## Related

[hud-mockups/](../hud-mockups/README.md) (round one) ·
[hud-materials/](../hud-materials/README.md) (round two) · [ui-ux.md](../../ui-ux.md)
§2, §3, §7, §8, §12.5 · [style-neon-noir.md](../../style-neon-noir.md) "Console accent" ·
[art-direction.md](../../art-direction.md) "UI Direction" ·
[factions.md](../../factions.md) (each navy's doctrine)
