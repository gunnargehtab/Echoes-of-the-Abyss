# Issue 2267: the water past a map's edge

At High the water past a map's edge kept the last cell's colour for ever. An edge of vents between two beds
of kelp drew a red stripe between two green ones across the open sea
([#2267](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2267)). Now it eases to open water's
colour over 250 m past the edge ([art-direction.md](../../art-direction.md), "The water is a medium"). It was
built at 750 m, and the owner took 250 m from the frames below.

The four stills beside this page (`survey-*.png`, `low-camera-*.png`) are the software rasteriser's, taken
with the change at 750 m. The GTX 1070 drew everything below.

## On the GTX 1070

25 December 2026, in Edge at 1,920 × 1,080, on the Ventfront Divide: the base, `386d2217d`, against the
change at 750 m, `d6cfc8f19`.

![Survey at High: before, a red stripe between two green ones crosses the water on both sides of the map; built, the water is one blue](gpu/survey.jpg)

![A low camera over the middle of the map: before, a red column stands on the horizon between two green ones; built, the water is one blue](gpu/low-camera.jpg)

- **The stripes are gone at Survey.** Down the water on either side of the map, neighbouring patches differed
  by up to 15 of 255 before, and by 1 at most now. No line stands on the edge.
- **So is the red column from a low camera,** over the horizon and under it.
- **The water off the map is a little bluer:** (1, 8, 21) at Survey for (3, 8, 16) before, and (3, 8, 14) at
  Low. It is open water's own colour, which every edge now reaches.
- **Low does not move.** Its water reads the same before and after in all four views
  ([colours.py](gpu/colours.py)).

### Gate 6

Unpaced, with the HUD's glass off, two drives a revision. Milliseconds of 8, the queued GPU time a frame:

| Camera | Before | After | Draw calls |
| --- | ---: | ---: | ---: |
| Home | 2.31, 2.31 | 2.31, 2.31 | 134 |
| Close | 2.77, 2.80 | 2.78, 2.79 | 111–112 |
| Low camera, 12° | 2.30, 2.33 | 2.33, 2.32 | 120–121 |
| Survey | 2.14, 2.13 | 2.15, 2.15 | 150 |

**The ease costs nothing that shows.** [timing.json](gpu/timing.json) holds every reading.

### How wide the ease should be

![The west edge from 7 km, straight down: before, then the ease at 250, 750 and 1,500 m, as drawn above and four times brighter below](gpu/widths.jpg)

| Width | How far off the edge the old red reads 3 of 255 or more, from 7 km | At Survey, Home, Close and the low cameras |
| --- | ---: | --- |
| 250 m | 11 pixels | Nothing shows |
| 750 m, as first built | 35 pixels | Nothing shows |
| 1,500 m | 71 pixels | A dark green edge at Close |

[colours.py](gpu/colours.py) counts them. In the picture, "as built" is the first build, at 750 m.

At Survey the width does not matter. The water's colour is read 0.8 of a reach along the sight line, and a
reach is 3.2 times the camera's distance, so beside the map's drawn edge it is already read some 10 km out.

**From 7 km, 750 m leaves a faint stub of the red beside the edge.** 250 m, the one cell a biome's colour
takes to ease inside the map, leaves none that shows. The 250 m and 1,500 m stills here are trials, drawn on
the 750 m build with the number rewritten in the client as the page fetched it.

### The width the owner took

**250 m, on 25 December 2026.**

![The west edge from 7 km: before, at 750 m, the trial at 250 m and the build at 250 m, as drawn above and four times brighter below](gpu/taken.jpg)

**The build draws what the trial drew.** At all seven cameras the water off the map differs from the
trial's by 1 of 255 at most. At Survey, neighbouring patches of open sea still differ by 1 at most. Gate 6 was
not read again, since only the number in the shader changed.

**Low is still unmoved.** At Survey 0.06 % of its pixels move by more than 2, as between two takes of the base:
the creatures over the map. None moves in the sea, there or in the four other views read. The three takes are in
`gpu/low/`:

```bash
cd docs/screenshots/issue-2267/gpu/low
node ../../../../../tools/render-stack/framediff.mjs base.png built.png --floor=base-again.png --area=frame \
  --box=sea-west:0,60,600,1020 --box=sea-east:1320,60,1920,1020
```

### Found beside it

![Over the west edge from outside the map, built: a dark red block between two green ones over the horizon, cut off along a straight line](gpu/horizon.jpg)

**The map's colours still hang over the horizon where a low camera looks in from outside the map,** in a block
with a straight foot: (22, 5, 3) over the line and (1, 9, 24) under it. It was so before too. That water is
read over the map and not past its edge, so this change leaves it as it was
([#2361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2361)). The same camera shows a second red
patch, under the map's near edge at the foot of the frame: (18, 4, 2) between (1, 8, 22), before and at every
width.

## Taking the frames

```bash
npm run dev
node docs/screenshots/issue-2267/gpu/water.mjs <out-dir>       # QUALITY=low for Low
python docs/screenshots/issue-2267/gpu/colours.py <dir-before> <dir-after>
```

`HEADED=1 CHANNEL=msedge` before the driver draws on a desktop's GPU. Gate 6 is
[capture.mjs](../../../tools/render-stack/capture.mjs) through the run-game driver, `UNPACED=1` at 1,920 ×
1,080, with the glass's panes hidden and `QUEUE_STEPS=60000`.

Related: [art-direction.md](../../art-direction.md) · [graphics-standards.md](../../graphics-standards.md) ·
[issue-2182](../issue-2182/README.md), whose GPU run found the stripes
