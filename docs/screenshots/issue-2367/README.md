# Issue 2367: animals on the skirmish maps

High drew 999 moving animals in the free-water crater and none on a shipped map
([#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367)). Now a rule places the crater's accepted animals on the three skirmish maps, from the map's published
ground alone: schools and rays in kelp, crabs on its floor, deep fish and comb jellies in a trench, a river of lantern
jellies behind each seat. The rule is [map-visuals.md](../../map-visuals.md) §8, built in `mapLife.ts`.

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![Over the north-west bed: before, a few lone stalks; after, lantern jellies over its groves and a ray passing](bed.jpg)

![Past seat 1's Foundry: before, empty water; after, a manta over the ore, and a river of lantern jellies behind it](field.jpg)

![A vent field: before, chimneys; after, fish holding station in the light](vent.jpg)

![Looking out over Ventfront's trench: before, empty water; after, comb jellies falling into the dark, the lime points, and a river of lanterns beyond](trench.jpg)

The two pale clusters in that last frame are Lampfry shoals, which are the match's own and seeded anew each time.

## The Rift Corridor's trench

A trench is pitch black by design ([environments.md](../../environments.md) §3), so what a hull finds at the bottom of one
is a body's light. The map review called this trench black from one low camera. That camera stood 420 m from the rock choke
across it and could show nothing else. These six stand in its two basins, on the floor:

![Across the middle basin, and up the west one: before, the crystal's glow and stones; after, a loose curtain of comb jellies, the lime points, falling almost to the floor](rift-trench.jpg)

| Camera | Under 2% | Lime pixels, before | After |
| --- | --- | --- | --- |
| mid-east | 93%, 93% | 0 | 178 |
| mid-west | 88%, 88% | 0 | 137 |
| mid-north | 85%, 85% | 0 | 165 |
| mid-south | 85%, 84% | 0 | 0 |
| west-north | 95%, 95% | 0 | 296 |
| west-south | 98%, 97% | 0 | 448 |

The frame stays as dark as it was, before and after. [trench.py](trench.py) reads it and says what it counts as lime, and
[capture.mjs](../issue-2366/capture.mjs) holds the six cameras. One looks at the south wall from close by, and has none.

## The counts

| Map | Places | Animals | Rivers |
| --- | --- | --- | --- |
| Ventfront Divide | 27 | 1,846 | 4 |
| Abyssal Rift Corridor | 24 | 746 | 6 |
| Kelp Labyrinth | 20 | 882 | 4 |

Low stands none of them, and neither does a mission. Each is drawn only as far as it reads.
`packages/frontend/test/mapLife.test.ts` holds that a map gives the same life in every match, so it says nothing of a
player, and that no school swims in the Lampfry's own water.

## What the lanterns cost

A lantern carries 331 points of light, and their places were written on the page's thread every frame. The GTX 1070's run
([#2404](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2404)) read 5 ms of a frame for the 288 on Ventfront, and
frames dropped that `main` keeps. The card hangs them now, from the matrix each bell is drawn with.

| What a frame does for the animals, in the container | Before | After |
| --- | --- | --- |
| Ventfront Divide, 240 lanterns | 4.2 ms | 0.7 ms |
| Abyssal Rift Corridor, 360 | 4.9 ms | 0.2 ms |
| Kelp Labyrinth, 240 | 3.0 ms | 0.2 ms |
| Sent to the card for the lanterns, Ventfront | 2.5 MB, and their bells' 31 kB | their bells' 31 kB |

The times are the median of 600 ticks of the layer in Node, with the real models. The layer was given neither the maps'
kelp beds nor their ore, so fewer lanterns stood than in a match, and 802 of Ventfront's 1,846 animals. With both, the
review timed 4.74 and 0.85 ms on Ventfront, 4.87 and 0.20 on the Rift, and 3.85 and 0.18 in the Labyrinth. None of it is
the owner's machine, whose run is owed again on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

**No light moves.** [lanterns.mjs](lanterns.mjs) compiles the points' own program in a headless Chromium and reads each
light back: 45,678 of them stand within 1.2 mm of where the old writer put them, which is a 32-bit number's rounding at
8 km, with levels 3e-5 apart. Of 921,600 pixels, a picture of the bed above taken after differs from two taken before in
5,504 and 6,807 by over 2 of 255, and those two from each other in 5,274: the drifting snow.
