# Issue 2366: gathered glows, held

Glows of one family add up in the water where their plants or vents gather, and a garden's grove stood in a nearly
white cloud. The owner took the beds, the gardens and the rows on 26 December 2026 with such glows held to one and a half of
their sources ([art-direction.md](../../../art-direction.md), "The world's own sources light the world").

![Five places in three columns: before, the trial the owner took, and the build. The garden's white middle is gone in both of the last two, the marked bed and the Furrow's lines are a little dimmer, and the vent field has not changed](glow.jpg)

All of it is High on a GTX 1070, 1920 × 1080. Before and built are one match a place, the hold switched off and on in the
page. The trial is the picture the owner chose from
([#2404](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2404)).

| The brightest patch, of 255 | Before | The trial | Built |
| --- | ---: | ---: | ---: |
| The north garden | 178 | 86 | 85 |
| A marked bed | 81 | 62 | 64 |
| Among the Furrow's lines | 177 | 168 | 171 |
| The Furrow from 1,100 m | 98 | 91 | 91 |
| A vent field from 300 m | 214 | 209 | 211 |

- **It dims the glow in the water alone.** The light on the ground and on a hull is as it was.
- **A resource field keeps its whole glow,** which the trial held too. Its beds are what a player finds it by, and held
  the Rift Corridor's ore kept 60 % of its light.
- **The free-water crater hardly moves.** 12 of its 72 lights are held, and its brightest patches read within 4 of 255
  of what they were at five cameras.

[held.mjs](held.mjs) switches the hold in the page and takes each place both ways, with the command at its head, and
[held.py](held.py) reads the brightest patches out of the stills. The plants sway and the vents smoke, so a patch reads a
few of 255 apart from one drive to the next. The trial's column is that run's own.

Related: [issue-2366](../README.md) · [the reef at the Labyrinth's walls](../../issue-2368/reef/README.md) ·
[art-direction.md](../../../art-direction.md)
