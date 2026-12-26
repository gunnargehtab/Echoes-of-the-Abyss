# The shipped maps on the GTX 1070

[#2380](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2380) brings the shipped maps to life, and its
pictures came from a software rasteriser. This is the run it owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637): the frames its nine looks are judged on, gate
6's times, and the join.

26 December 2026, on the owner's GTX 1070 in Edge at 1,920 × 1,080: the base, `c26359113`, against the branch,
`53518ac30`. The pictures are of `da64b90aa`, which had taken `main`'s open water past a map's edge
([#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374)) in by then, except the clip, the shoal, the
tilts, Low and the palettes. Up to `958cae736` the branch has changed nothing it draws since.

- **The graphics card has room.** The dearest view of nine maps takes 5.53 ms of gate 6's 8.
- **The processor had not,** until the lantern jellies' lights moved to the card. As the run read it, a match dropped 44
  frames of 2,910 at the cameras gate 6 names, and `main` drops none. At `4a9b41b07` it drops 3 of 2,891
  ([below](#after-the-lights-moved)).
- **A lit mission's join holds a frame for 0.7 to 0.9 s,** where [#1495](../../issue-1495/README.md) had left 138 ms.
  `main` holds one for 1.1 to 2.2 s today, so the branch did not bring the stall ([below](#the-join)).
- **The owner took all five looks on 26 December 2026,** on Look Calls. The campaign, the animals, and what people left with
  the roofs stand as built. Two were taken with a change: the beds, gardens and rows with overlapping glows held to 1.5
  plants' light, and the Labyrinth's walls with some light on their faces, from something at their foot. Both are built in
  [#2407](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2407).

## Kelp beds and gardens

![The mock-up, before and built: a marked bed with six lone lit columns, then groves of dark kelp with lit hearts and lanterns over them; the north garden's bare shelf with one glow, then a grove under a glow that is nearly white in the middle; and the map from 4,200 m, its lights sprinkled evenly, then gathered into beds, a garden and vent fields](beds.jpg)

- **A marked bed is close to its mock-up.** Its brightest patch reads 80 of 255, for the mock-up's 56.
- **A garden's heart is 2.9 times its mock-up's:** 178 for 62, and nearly white. Its lit plants stand so close that their
  glows add up.
- **The same adds up in a vent field.** From 300 m, 24 % of the frame is over half of white at one field, for 2 %
  before. `main` has such a view too, at another field: 27 %.

**One rule takes the white out,** tried in the page: glows that overlap give at most so many times the light of one
plant or one vent.

![The garden, the Furrow's lines from among them and from 1,100 m, each as built, held to 1.5 lights and held to one: the garden's white middle goes at 1.5, and the lines change little until one](glow.jpg)

| | Mock-up | Built | Held to 1.5 | Held to 1 |
| --- | ---: | ---: | ---: | ---: |
| The garden's brightest patch | 62 | 178 | 86 | 64 |
| The bed's | 56 | 80 | 62 | 47 |
| Among the Furrow's lines | | 175 | 168 | 123 |
| The vent field, over half of white | | 24.0 % | 24.0 % | 17.7 % |

[light.py](light.py) reads the brightest patch and the shares, here and below.

## Animals

![Four views of Ventfront, before and built: over a bed, lanterns and a ray; past the Foundry, empty water, then lanterns, a manta and a violet river far off; a vent field, then fish in its light; and over the trench, comb jellies as lime points beside a river of lanterns](life.jpg)

- **The lanterns are what a player sees.** From a base the river behind it is a thin scatter of violet points.
- **A comb jelly is a few lime points** at any distance, as its rule has it.

![Four views on the floor of the Rift Corridor's trench, before and built: near black in both, with lime points built](trench.jpg)

**The trench stays as dark as it was,** within one point of its share under 2 % light at all six of its views, and is no
longer empty: 350, 306, 348, 0, 601 and 898 lime pixels, for none before
([trench.py](../../issue-2367/trench.py)).

![A Lampfry shoal, before loose dots and built dashes that all lie one way; and a field of Tetherjellies on Marr Plateau, before with its tentacles under the seabed and built with each as long as its water](shoal.jpg)

**A shoal reads as fish.** 74 % of its dots have a partner one step away, for 14 % by chance and 2 % in the snow
([reading.py](../../issue-2372/reading.py)). The camera goes to the nearest shoal, so the two pictures are of two places.

## The Kelp Labyrinth

![Five views, before and built: the corridor, an open plain and then a canyon with a base seen through an arch; from over the south wall; the whole map; a pocket's door, open ground and then a black arch with a pale doorway; and the same from above](labyrinth.jpg)

- **The walls read by their lit rims,** and from above by their plan.
- **Their faces are near black.** In the corridor 77 % of the frame is under 2 % light, for 36 % before.

## The campaign at High

![Four views of the Ninefold Workings, before in flat brown and built in the light of its vents, with the ground dark between them and past the border](workings.jpg)

![Four views, before and built: Marr Plateau's opening and the same from 4,300 m, with its gardens lit; the Western Margin's border and the Rim's, both blue-black built](campaign.jpg)

- **The Workings and Marr Plateau gain the most.**
- **The Rim and the Western Margin go dark.** Few lights of their own stand there. Of the frame, under 2 % light, before
  and built:

| | Its opening | At its border |
| --- | ---: | ---: |
| The Rim | 0 %, 38 % | 13 %, 80 % |
| The Western Margin | 0 %, 29 % | 0 %, 51 % |
| The Ninefold Workings | 0 %, 3 % | 0 %, 59 % |

![The openings of the Western Margin, the Rim and the Kell Shoulder, before and built, with the HUD](openings.jpg)

## What people left, and the roofs

![Four views, before and built: a mining rig and its pipe beside a vent; a wrecked hauler lying dark beside a Caisson's beam; chitin growths against a chimney's glow; a crystal shrine in a violet glow](left.jpg)

- **The rig and its pipe read at once.** The growths read as shapes against the glow, and the shrine by its lit seams.
- **The wreck is small and dark.** It lies just outside the Caisson's beam here.

![Over a covered passage, before a plain slab and built a jointed one](roof.jpg)

## The gardens in rows

![Four views, before and built: the Furrow's terrace with two stalks, then four lit lines; among its lines; In Writing with its second furrow sown, six lines; and the Kell Shoulder's terrace, seven lines](furrow.jpg)

**The rows are the form the owner picked.** From 1,100 m the brightest patch reads 99, for that picture's 83.

## The openings

![The opening views of Ventfront, the Labyrinth and the Rift Corridor, before and built, with the HUD](home.jpg)

**The first base opens on fewer lit plants,** by eye five for eight on Ventfront and two for six in the Labyrinth. Their
light went to the beds and the gardens.

## The camera from under a hull

![A Caisson off Ventfront's shelf from four tilts, 10, 0, -20 and -60 degrees, with lanterns over it](tilt.jpg)

The new tilts draw as they should: a lantern is round from below, and the beam and the shelf keep their shape.

[maps.mp4](maps.mp4), 46 s, moves the camera over a bed, out over the trench, down to the dead rig, into the Labyrinth and
along the rows.

## Gate 6

Unpaced, with the HUD's glass off. Milliseconds of 8, the queued GPU time a frame. Two numbers are two drives.

| Map | | Home | Close | Low camera, 12° | Survey | Triangles, at most |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Ventfront Divide | before | 2.54, 2.58 | 3.05, 3.07 | 2.74, 2.57 | 2.38, 2.40 | 263,638 |
| | built | 3.38, 3.39 | 3.88, 3.83 | 3.43, 3.40 | 3.29, 3.30 | 1,065,024 |
| Kelp Labyrinth | before | 2.50, 2.49 | 3.07, 3.07 | 2.51, 2.49 | 2.26, 2.29 | 245,624 |
| | built | 3.16, 3.15 | 3.61, 3.61 | 3.10, 3.11 | 3.02, 3.08 | 857,079 |
| Abyssal Rift Corridor | before | 2.66, 2.61 | 3.12, 3.11 | 2.54, 2.49 | 2.25, 2.21 | 216,786 |
| | built | 3.08, 3.09 | 3.56, 3.60 | 2.93, 2.96 | 2.82, 2.79 | 483,827 |
| Ninefold Workings | before, at Low | 1.06 | 1.13 | 0.92 | 0.93 | 102,374 |
| | built | 2.83 | 2.98 | 2.55 | 2.61 | 222,943 |
| Kell Shoulder | built | 2.68 | 2.70 | 2.52 | 2.44 | 422,980 |
| The Rim | built | 2.34 | 2.35 | 2.14 | 2.03 | 132,180 |
| Western Margin | built | 2.21 | 2.29 | 2.06 | 1.93 | 100,076 |
| Marr Plateau | built | 2.13 | 2.51 | 1.98 | 1.95 | 501,228 |
| The Furrow | built | 1.69 | 2.23 | 1.60 | 1.47 | 141,288 |
| The Furrow, sown | built | 1.59 | 1.84 | 1.52 | 1.41 | 128,836 |

- **The dearest view is beside the wrecked hauler,** 5.53 ms for 4.44 before, with two beams in it.
- **On `da64b90aa` Ventfront reads the same:** 3.42, 3.82, 3.40 and 3.26 ms.
- **The most triangles is Ventfront's marked bed,** 1,083,439 at 3.19 ms.
- **The free-water crater,** a development slice, reads 3.41, 3.38, 3.39 and 2.98 ms.

[timing.json](timing.json) holds every reading.

## The processor's time

The world view's own work on the page's thread, in milliseconds a frame at the same four cameras:

| | Before | Built |
| --- | ---: | ---: |
| Ventfront Divide | 2.9 to 3.2 | 9.0 to 10.3 |
| Kelp Labyrinth | 3.1 to 3.3 | 8.5 to 9.5 |
| Abyssal Rift Corridor | 3.0 to 3.6 | 10.2 to 11.5 |
| The missions | 0.8, at Low | 1.4 to 2.4 |

**A match then misses the display's interval.** Paced, with the HUD as a player has it, those cameras on those three
maps lose 44 frames of 2,910, the worst at 33.5 ms. Before, none of 2,889 passes 17.1 ms ([paced.mjs](paced.mjs)). The
count moves between drives: a second of the Labyrinth lost 4 where the first lost 20.

**The lanterns are most of it.** 288 stand on Ventfront. `writeJellyLights` writes each one's 331 points again every
frame, on the screen or not, 95,328 in all, and the whole buffer goes to the card after. The same match with some of the
life taken out of the page ([profile.mjs](profile.mjs)):

| | Before | Built | Points for the lanterns in view alone | No lanterns |
| --- | ---: | ---: | ---: | ---: |
| Home | 4.17 | 10.45 | 8.48 | 5.46 |
| Beside a river of them | 2.51 | 10.70 | 6.81 | |

### After the lights moved

`205551ead` hangs each point from its bell in the vertex program, from the matrices the bells already send, and the page's
thread writes none of them. The same scripts at `4a9b41b07`:

| | Before | Built | After |
| --- | ---: | ---: | ---: |
| Frames lost at gate 6's four cameras, on the three skirmish maps | 0 of 2,889 | 44 of 2,910 | 3 of 2,891 |
| The world view's work at Home on Ventfront, `profile.mjs` | 4.17 ms | 10.45 ms | 6.19 ms |
| The same beside a river of lanterns | 2.51 ms | 10.70 ms | 6.23 ms |
| Gate 6's queued GPU time there, Home, Close, Low camera, Survey | 2.54, 3.05, 2.74, 2.38 | 3.38, 3.88, 3.43, 3.29 | 3.22, 3.68, 3.30, 3.14 |

- **The three lost frames** are one interval each, 33.4 ms at most: two in the Labyrinth and one in the Rift Corridor, all
  from the low camera.
- **The profile was taken with no window,** where the run's had one. Gate 6's processor time reads the same either way, 4.35
  and 4.44 ms at Home.
- **No light moved.** With the match's clock and the camera's sway held, `3df3c3e96` and `4a9b41b07` draw 46 lights of 12
  pixels or more in the same places, 0.00 pixels apart in the median ([lanterns.mjs](lanterns.mjs),
  [lanterns.py](lanterns.py)). One reads 2.67 pixels off, where a speck of snow crosses it.

![Three crops, before the move and after it: a river of violet lanterns past the trench, one lantern before a cluster of them, and one from 60 m by a lit grove. The two columns are the same](lanterns.jpg)

## The join

A launch from the campaign board, in Chrome at 1,440 × 900 as #1495's was, with Descend pressed as soon as the briefing
is up. The longest frame once the room's ground has come, in milliseconds
([its join.mjs](../../issue-1495/join.mjs)):

| | First entry | Second | Third |
| --- | ---: | ---: | ---: |
| The prologue, #1495, October | 138 | 75 | 73 |
| The prologue, `main` now | 2,236 | 123 | |
| Shift Change, `main`, at Low | 1,732 | 1,120 | |
| Shift Change, built, at High | 947 | 737 | 683 |

- **The lit mission joins faster than the same one did flat,** and still seven times slower than #1495's worst.
- **The stall is the seabed's bake, done twice.** With 12 s on the briefing first, one frame of 774 ms and one of 845 each
  bake the ground and the lit ring past its border ([join.mjs](join.mjs)).
- **High always bakes.** #1499 cuts a session's ground from the copy the board had baked. That copy holds no baked light, so
  `rebuildTerrain` does not ask for it at High.
- **`main` misses that copy too,** which is [#2402](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2402). A room also sends a mission's ground
  twice, and baking it once would halve this stall as well.

## The Low quality

![Six views at Low, before and built: a kelp bed's groves, the map from 4,200 m, the Labyrinth's walls, the Workings, Marr Plateau's gardens and the Furrow's rows](low.jpg)

**Low stays inside its budgets:** at most 91 calls of 300 and 171,603 triangles of 400,000, with 117,235 of 120,000 in
props on Ventfront. The kelp, the walls and the rows stand there too, and nothing is lit.

## Palettes and reduced motion

![Five views in four palettes: a kelp bed, lanterns over it, a garden, comb jellies over the trench, and the Furrow](palettes.jpg)

- **All five read in every palette.** With deuteranopia and with protanopia green turns yellow-green, and a lantern
  blue-violet.
- **Reduced motion holds the animals and the kelp.** Between two stills three seconds apart, 0.002 % of the pixels over a
  bed move, for 21 % without it. In the garden and over the trench none do.

## Found beside it

- [#2401](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2401): from a low camera beside a base the HUD's rings hold the game at 31 to 39 frames a
  second, on `main` too.
- [#2402](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2402): the join's stall on `main`.
- [#2403](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2403): a white point at a map's north-west corner. It is the hulls' wake, whose spent
  bubbles the fog paints.
- **[capture.mjs](../capture.mjs) timed Home from the last camera's view.** That is fixed here, and so is a load that could
  run out before a long frame did.

## Not taken

- **Ratio 1.5:** every reading is at ratio 1, as in the runs before this.
- **Gate 6 on `main` for the other missions.** It drew them at Low, so the Workings stand for them.

## Taking the frames

`npm run dev`, then the command at the head of [capture.mjs](../capture.mjs) with `UNPACED=1`, `VIEW_W=1920`,
`VIEW_H=1080`, `--headed` and `--channel msedge`, for each address in its `SETS`.

- **Gate 6** is `tools/render-stack/capture.mjs` with the HUD's glass panes hidden and `QUEUE_STEPS=60000`, or 24,000 for a
  mission: a longer load stopped the Western Margin's page.
- **The rest** has its command at its head: [paced.mjs](paced.mjs), [profile.mjs](profile.mjs), [join.mjs](join.mjs) and
  [light.py](light.py).

Related: [issue-2366](../README.md) · [graphics-standards.md](../../../graphics-standards.md) ·
[art-direction.md](../../../art-direction.md) · [map-visuals.md](../../../map-visuals.md)
