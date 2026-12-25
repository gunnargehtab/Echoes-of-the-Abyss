# Issue 2267: the water past a map's edge

At High the water past a map's edge kept the last cell's colour for ever. An edge of vents between two beds
of kelp drew a red stripe between two green ones across the open sea
([#2267](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2267)). Now it eases to open water's
colour over 750 m past the edge ([art-direction.md](../../art-direction.md), "The water is a medium").

The four stills beside this page (`survey-*.png`, `low-camera-*.png`) are the software rasteriser's, taken
with the change. The GTX 1070 drew everything below.

## On the GTX 1070

25 December 2026, in Edge at 1,920 × 1,080, on the Ventfront Divide: the base, `386d2217d`, against the
change, `d6cfc8f19`.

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

| Width | How far off the edge the old red shows, from 7 km | At Survey, Home, Close and the low cameras |
| --- | ---: | --- |
| 250 m | 6 pixels | Nothing shows |
| 750 m, as built | 30 pixels | Nothing shows |
| 1,500 m | 66 pixels | A dark green edge at Close |

At Survey the width does not matter. The water's colour is read 0.8 of a reach along the sight line, and a
reach is 3.2 times the camera's distance, so beside the map's drawn edge it is already read some 10 km out.

**From 7 km, 750 m leaves a faint stub of the red beside the edge.** 250 m, the one cell a biome's colour
takes to ease inside the map, leaves none that shows. The width is the owner's call. The two other widths
were drawn on the same build, with the number rewritten in the client as the page fetched it.

### Found beside it

![Over the west edge from outside the map, built: a dark red block between two green ones over the horizon, cut off along a straight line](gpu/horizon.jpg)

**The map's colours still hang over the horizon where a low camera looks in from outside the map,** in a block
with a straight foot: (22, 5, 3) over the line and (1, 9, 24) under it. It was so before too. That water is
read over the map and not past its edge, so this change leaves it as it was
([#2361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2361)).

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
