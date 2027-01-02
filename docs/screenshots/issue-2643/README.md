# Issue 2643: a resonance storm

A resonance storm was a red ring and a red tint
([#2643](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2643)). It is drawn in the water inside that ring
now: charge running out through its floor, lightning off the crystal stands, rings of sound, debris, and a bank of silt
along its edge. [art-direction.md](../../art-direction.md#a-storm), "A storm", has the rule. Its numbers are TUNABLE until
the owner accepts it.

**Every frame here is a software rasteriser's**, so it guides and is offered for no acceptance. The owner's GTX 1070 has
not drawn it: its frames and what a storm costs are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The target

The owner saw three storms filmed and, on 2 January 2027, picked "3, the whole storm" and "1, the red rim alone, as in
the films". `target/` holds four frames of that film: [home at 14 s](target/home-14s.jpg),
[home at 27 s](target/home-27s.jpg), [low at 12.5 s](target/low-12.5s.jpg) and [far at 14 s](target/far-14s.jpg). The
seconds are the storm's own, since it began to gather: it sets in at 12, starts to die down at 42 and is over at 50. The
cameras are in [stage.mjs](stage.mjs).

## Built, beside the target

The ships and the storm's clock are **staged**: they are written into the update the page draws from, and the client is
told none of it. The storm itself is the map's own, north-west on the Abyssal Rift Corridor. The orders panel and the log
are put away in these, as they were in the films.

![From home, 900 m away at 55°, at 14 and 27 s. The same bolts leave the same crystals in the pick and in the build, the same ring of sound runs out past the harvester, and the bank lies along the same red rim](home.jpg)

![From low down at 12.5 s, a bolt arching between two stands behind the harvester, and from far out at 14 s, the whole storm inside its rim with a great strike by the north edge. Pick and build have the same bolts](low-far.jpg)

The bolts, where they strike and when, the rings and the bank are the pick's. Nine things differ:

- **The veins lie elsewhere.** They are read off a table now. The mock-up's came off a hash that two graphics cards work
  out differently, and the floor would not have been one floor for two players.
- **The light along its edge goes over five seconds** as the storm dies, and not two. It takes hull for eight.
- **The debris is splinters, larger and low.** In the film it was thin dark plates, hard to make out from home, and the
  largest hung over the ships. A piece is lifted off the floor as the storm gathers, where it came out of nowhere.
- **The first bolt is a small one.** The mock-up opened on a great strike in its first tenth of a second, before the film
  began.
- **A strike is one flash.** The mock-up's shivered as it faded.
- **From near, it is drawn finer.** The mock-up's small bolts, their light and its rings of sound grew on the page as the
  eye came nearer. Built that way, a storm flashed most of it four times in a second from 250 m. Now they are no larger
  there than from home ("White flashes", below).
- **On a taller screen it is finer from home too**, by the same rule, since the limit counts pixels. The films were 760 px
  high. At 1080 px a small bolt lights half as much of the picture as in them, and a ring's wave is 15 m long and not 22.
  At 1440 px it lights a little over a quarter as much.
- **One crystal's light runs into the next one's.** In the mock-up a straight line parted the two.
- **The water between takes its share of the light on the floor.** In the mock-up a floor kept half of it at any distance,
  so one far across the map lay bright in dark water.

![The storm's life from home in eight moments: a ring of sound and the first veins at 6 s, bolts at 8, the whole field lit at 14, standing at 27, the bank still thick at 44 and in wisps at 46, a last faint vein at 48, and bare floor at 51](life.jpg)

![Close, 380 m from the harvester, at 14 and 20 s: veins run past a crystal stand, which shakes, and splinters hang round it. No splinter covers a ship](close.jpg)

![Storm 3 from 250 m, as near as the wheel goes, at 12.2 and 14.7 s: small bolts as thin bright lines off the crystals, a ring of sound as one clean line, and a great strike flooding the top of the frame](near.jpg)

[clip.mp4](clip.mp4) is the storm from 9 to 17 s with the camera turning about it. It is stills at fifteen a second, not
a recording, so it says nothing about the frame rate.

## Live

![Two whole frames of a storm on the room's own clock, over the ships staged as before: the HUD's glass takes the storm's light through it, and every ring, glyph and lamp reads over it](live.jpg)

Read at one instant, the room's clock and the page's stood at 16.53 and 16.36 s, at 26.93 and 26.76, and at 37.13 and
37.14. The page's keeps within the 0.2 s between two of the room's updates.

## Two in one frame

![Storm 3 from the south, low down, standing. Storm 1 stands 4,800 m behind it: its rim is a short red stroke before the base, and the water has the rest](two.jpg)

## Reduced motion, and the palettes

![Reduced motion at 4, 20, 27.3 and 46 s: one still picture of charge and bank, which comes up and goes. No bolt, no ring, no debris](reduced.jpg)

From 20 to 27.3 s nothing of the storm changes, to the pixel. What does in those frames is the HUD's clock and, by two
parts in 255, a vent at the right edge.

![The standard palette and the three for colour vision at 14 s. The rim and the ships' rings take each palette's own inks. The storm takes its crystal light, which is much the same violet in all four](palettes.jpg)

## White flashes

[ui-ux.md](../../ui-ux.md) §11 allows three in any second. [flashes.py](flashes.py) counts them on film as WCAG 2.3.1 does:
a flash is a tenth more relative luminance over a quarter of ten degrees of sight, 341 × 256 px of the page. Its control
reads a flicker of five a second as five, fading or not, one of two a second as two, and one too small to count as none.
Eight seconds of a standing storm, fifteen frames to each:

| Film | The most in any second |
| --- | ---: |
| From home | 1 |
| Storm 3 from 250 m, where the map's crystals stand thickest | 2 |

Those are the great strikes, each where its light floods a part of the picture. They come twice in a second at the most,
by the storm's schedule, and ask one limit with every other storm in the frame and every own blast. `packages/frontend/test/stormTime.test.ts` and `storms.test.ts` hold
both, for sixty storms, and for three storms in one frame with a mine going off every 0.3 s.

**The rest of its lightning does not ask, so it may never be wide.** The `worst` take of [storm.mjs](storm.mjs) refuses
every flash, goes through the whole life of the map's four storms for the moments when the most lightning lies close
together, and films the six worst from each distance. This is the widest flash in any of them, as a share of ten degrees
of sight. At 25% it would count:

| Window | From 250 m | From 560 m | From home, 900 m |
| --- | ---: | ---: | ---: |
| 1280 × 760 | 19% | 20% | 19% |
| 2560 × 1440 | 18% | 19% | 20% |

```sh
python3 docs/screenshots/issue-2643/flashes.py 15 /tmp/takes/film/film-*.png
python3 docs/screenshots/issue-2643/flashes.py --worst /tmp/takes/near/worst-*.png
python3 docs/screenshots/issue-2643/flashes.py --control
```

## Marks over it

[marks.py](marks.py) reads an own ring and the rim against what each covers, in CIELAB dE, on the same pixels in every
frame: the ships and the camera stand still, and each moment is taken with its marks and without them. The median, and
the same where the storm behind it is over half white:

| Mark | Camera | Asleep | Gathering, 8 s | Standing, 12.5, 14 and 27 s | Over half white |
| --- | --- | ---: | ---: | ---: | ---: |
| An own ring | Home | 107 | 109 | 109 to 111 | 38 to 56 |
| An own ring | Low | 111 | 111 | 101 to 113 | 79 to 86 |
| The red rim | Home | 17 | 77 | 102 to 103 | none there |
| The red rim | Low | 16 | 76 | 103 to 104 | 93 |

From home, 29 pixels of the harvester's ring lie over its own work light with the storm asleep, where it reads 4. The storm
tips up to 15 more beside the lamp over half white, and those 32 to 44 together read 38 to 56.

```sh
python3 docs/screenshots/issue-2643/marks.py /tmp/takes/marks
```

The rim is fainter while it gathers, as it always was.

## Nothing moves without a storm

**The program is the same one.** The text of the composite and of the bloom's prefilter, and of the two that draw an own
blast, were read off the class on `main` at `2091799dc` and on this branch: 5,923 and 15,843 characters, and the same
ones. A storm is in two of its own.

**So is the picture, to the pixel.** With every storm asleep, two takes of `main` beside this branch. The page's clock
stands at the same moment in each and the room at the same update, and no particle is drawn, since the snow drifts on
from wherever a page began. Nothing moved, in any of these:

| Frames | `main` against itself | `main` against this branch |
| --- | ---: | ---: |
| The storm's map: home, low, far and close | 0.00, 0.00% | 0.00, 0.00% |
| Ventfront Divide, which has no storm, at the same four | 0.00, 0.00% | 0.00, 0.00% |
| The campaign board's chart, before a mission and after | 0.00, 0.00% | 0.00, 0.00% |

Each is the mean difference out of 255, and the share of pixels that moved by more than 2. [control/](control) has home
and low of each map, and the chart before:

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2643/control/main-a-storm-map-home.png \
  docs/screenshots/issue-2643/control/branch-storm-map-home.png \
  --floor=docs/screenshots/issue-2643/control/main-b-storm-map-home.png --area=frame
```

## What the probe read

[readings.json](readings.json) has every frame's. From home a frame takes 115 draw calls, and 118 at every moment of a
storm: the bank, the bolts and the debris are a draw each. They still are with two storms in the frame, and 24 bolts
lit.

In the control's frames on the storm's map the renderer holds 41 programs on `main` and 48 here, a storm having been drawn
before them, and its targets take 63.9 MB and 65.8 ([control/readings.json](control/readings.json)). Five of the seven
are the storm's: the bank, the bolts, the debris and the composite's two. The other two are the crystal stands', whose own
program carries the shake in every match. So Ventfront Divide, which has no storm, holds 47 against 45, with the same
draws, triangles and targets.

## Not shown

- **What it costs on a GPU**, and any frame of one. [cost.mjs](cost.mjs) is that run, owed on #1637.
- **An enemy in a storm.** A contact is drawn on the canvas after it, as the ships' rings here are, so it is neither lit
  nor hidden by one.

## Commands

With `npm run dev` up, from the repository root. [run.sh](run.sh) films the takes with [storm.mjs](storm.mjs), and
[sheet.py](sheet.py) lays them out.

```sh
docs/screenshots/issue-2643/run.sh /tmp/takes
python3 docs/screenshots/issue-2643/sheet.py /tmp/takes
```

## Related

[art-direction.md](../../art-direction.md) ("A storm", "Two layers, two laws") · [hazards.md](../../hazards.md) §5 ·
[audio-direction.md](../../audio-direction.md) §4 · [ui-ux.md](../../ui-ux.md) §11 ·
[graphics-standards.md](../../graphics-standards.md) (gate 6) · [issue-2512](../issue-2512/README.md) (an own blast)
