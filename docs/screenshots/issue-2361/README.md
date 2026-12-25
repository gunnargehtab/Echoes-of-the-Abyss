# Issue 2361: the water behind a map

At High a map's colours hung in the open water behind it: in a block over the horizon, cut off along a straight
line, and in another under the map's near edge
([#2361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2361)). A pixel wore the hue of the biome a
set way along its sight line, even where that line meets no ground. Now that water is open water's blue, and far
ground eases to it as the swim takes the last fifth of its light
([art-direction.md](../../art-direction.md), "The water is a medium").

25 December 2026, on the owner's GTX 1070 in Edge at 1,920 × 1,080: the base, `c4bcaba82`, against the change,
`b50b48c2f`.

![A low camera outside the Ventfront Divide: before, a red block between two green ones over the horizon and a second red one under the map's near edge; built, both waters are one dark blue](gpu/in.jpg)

**No line stands in the open water.** The widest step between two neighbouring patches of it, of 255:

| Camera | Water | Before | Built |
| --- | --- | ---: | ---: |
| A low camera outside the Divide | Over the horizon | 21 | 1 |
| | Under the near edge | 11 | 1 |
| A low camera over the kelp | Over the horizon | 3 | 1 |
| The crater, Home | Over the horizon | 25 | 2 |
| The crater, a low camera | Over the horizon | 23 | 1 |

## Home, Close and Survey

![Home, Close and Survey over the Ventfront Divide's west edge, before and built: the console's glass had a red patch and green ones under it at Home and at Close, and has none built. Survey looks the same](gpu/play.jpg)

- **At Home and at Close the block hung under the map's edge,** behind the console, and its red and green showed
  through the glass. They are gone.
- **From straight above nothing moves.** The sea beside the map reads (1, 8, 22) before and built.

## Far ground

![Three views, before and built: a red ridge on the skyline over the kelp, the crater's Home and the crater's Close](gpu/far.jpg)

- **The ridge over the kelp melts into the blue:** (45, 19, 14) before and (19, 25, 47) built, against
  (3, 26, 49) in the water over it.
- **The crater's far garden goes a shade bluer:** (1, 48, 40) before and (0, 47, 43) built.
- **At the crater's Close the water over eye level goes from grey-green to blue:** (21, 41, 54) before and
  (11, 41, 68) built. At eye level it keeps the map's murk, (13, 29, 39) and (13, 29, 40).
- **A nearer wall keeps its red, and now stands against blue:** (38, 14, 11) before and built, under water that goes
  from (46, 16, 10) to (3, 26, 50). Ground melts from 1.27 reaches off, which is 3.2 km in the second row below.

![Two stills of the clip, before and built, as the eye comes down to the surface: a red vent wall on the skyline, against red water before and blue water built](gpu/near.jpg)

[water.py](gpu/water.py) reads the steps and the colours off the stills.

## An eye under the surface

![An eye 375 m deep over the kelp, looking toward the vents: before, the water behind is one red; built, the red lies level with the eye and gives way to blue over it](gpu/under.jpg)

Level with the eye the water wears the mean hue of the biomes along the line, and 14.5 degrees over it, open
water's. Where a near wall stands before a far one, the far one is the bluer: that draws an upright edge left of the
middle, 5 of 255 at most for 3 before. [The clip](gpu/horizon.mp4), before above built, tilts down to the horizon and
dives under the Lid. No line crosses the water on the way.

## Gate 6

Unpaced, with the HUD's glass off, two drives a revision. Milliseconds of 8, the queued GPU time a frame:

| Camera | Before | Built | Draw calls |
| --- | ---: | ---: | ---: |
| Home | 2.39, 2.41 | 2.38, 2.40 | 134 |
| Close | 2.86, 2.89 | 2.89, 2.92 | 111–113 |
| Low camera, 12° | 2.39, 2.43 | 2.41, 2.43 | 120 |
| Survey | 2.24, 2.25 | 2.23, 2.25 | 150 |
| Among the yards, the eye 397 m deep | 3.82, 3.85 | 3.87, 3.87 | 110–112 |
| By the yards, the eye at the surface | 2.91, 2.92 | 2.92, 2.91 | 116 |
| The picture above, the eye 378 m deep | 2.04, 2.06 | 2.14, 2.14 | 82 |

**At the cameras a match is played from it costs nothing that shows,** 0.03 ms at most, as much as two drives of one
revision differ by. **An eye under the surface pays 0.09 ms** at the last camera, where 39 % of the frame changes colour,
for the eight reads of the map along each line there.
[timing.json](gpu/timing.json) holds every reading.

## The Low quality

Low draws none of this. At all eleven cameras it moved about as little as between two takes of the base:

| Camera | Two takes of the base | Before and built |
| --- | ---: | ---: |
| Home | 0.09 % | 0.09 % |
| Close | 0.08 % | 0.07 % |
| Survey | 0.29 % | 0.28 % |
| A low camera outside the map | 0.25 % | 0.23 % |
| A low camera at its edge | 0.41 % | 0.44 % |
| A low camera over the kelp | 0.16 % | 0.15 % |
| Under the Lid | 0.01 % | 0.03 % |
| The crater, Home | 0.01 % | 0.01 % |
| The crater, Close | 0.09 % | 0.12 % |
| The crater, Survey | 0.00 % | 0.00 % |
| The crater, a low camera | 0.01 % | 0.01 % |

The share of pixels that moved by over 2 of 255, under the contact log, which heard one creature more in both
takes of the base. The three takes at Home and at the low camera outside the map are in `gpu/low/`:

```bash
cd docs/screenshots/issue-2361/gpu/low
node ../../../../../tools/render-stack/framediff.mjs home-base.png home-built.png \
  --floor=home-base-again.png --box=under-the-log:0,180,1920,870
```

## The owner's pick

![Three views in three columns: as it was, far ground melting into the blue, and far ground keeping its colour, with a red ridge on the skyline in the first and the last](gpu/options.jpg)

**Far ground melts into the blue, on 25 December 2026,** of these three. The build draws what that trial drew: at
its nine cameras, patches of 20 pixels differ by over 2 of 255 only where something moves: the vents' embers, animals
that cross a light, a patch of the crater's kelp and the rings round the hulls. Two rules differ, and none of the nine
shows either:

- **A floor the water column takes keeps its biome's hue,** as "The crater from above" has it. The trial read the
  light lost off the pixel, the column's share with it. The build reads the swim's alone.
- **Steam and a jelly over open water stand in open water's hue.** The trial gave them the map's.

## Not taken

- **The colour-vision palettes:** all four draw the water from one table (`palette.ts` `WATER_HUE`).
- **Reduced motion:** nothing here moves.

## Found beside it

**The wall under a map's edge draws nearly black at High,** (0, 2, 5) against (1, 8, 21) in the water under it, as
the first picture shows. Low draws it (4, 10, 18), its own colour. It was so before
([#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374)).

## Taking the frames

```bash
npm run dev
node docs/screenshots/issue-2361/water.mjs <divide|crater|clip> <out-dir>       # QUALITY=low for Low
python docs/screenshots/issue-2361/gpu/water.py <dir-before> <dir-after>
```

`HEADED=1 CHANNEL=msedge` before the driver draws on a desktop's GPU, and a third drive in a row wants a fresh
server. Gate 6 is [capture.mjs](../../../tools/render-stack/capture.mjs) through the run-game driver, `UNPACED=1`
at 1,920 × 1,080, with the glass's panes hidden and `QUEUE_STEPS=60000`. For the last three cameras add to its
`STATIONS` `['under', 380, 10]`, `['level', 900, 10]` and, over (1100, 2600) at a yaw of −150°, `['murk', 380, 10]`.
Ten degrees is the lowest a shipped map's view goes.

Related: [art-direction.md](../../art-direction.md) · [graphics-standards.md](../../graphics-standards.md) ·
[issue-2267](../issue-2267/README.md), whose run found this
