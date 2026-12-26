# Issue 2368: a reef at the walls' foot

The Kelp Labyrinth's walls read by their lit rims, and their faces were near black. The owner took the walls on
26 December 2026 "with some light on the faces, from something at their foot"
([#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368)). So at High living coral grows there, one cell
in two along both faces: 71 colonies, 464 growths. [art-direction.md](../../../art-direction.md) has the rule, under
"Environmental Shapes", and `wallReef.ts` transcribes it.

Every picture is High on a GTX 1070, 1,920 × 1,080, 26 December 2026. Before and built are one match, the reef switched
off and on in the page.

![Four views, before and built. Down a corridor, along the south wall, over the maze from the south, and down on the arch: before, black faces under lit rims; built, clusters of coral a little way up each face, and teal light that climbs from them and leaves dark between](walls.jpg)

![The same with the HUD: home, which does not change, the corridor, the arch from above, and the whole map from the south](hud.jpg)

[walls.mp4](walls.mp4), 15 s, comes down from over the south wall into the corridor, up to a colony, and on to the arch.

![A colony from 260 m: dark craggy growths with small lit tips, on a face in teal light](near.jpg)

**From close by a growth is dark rock with lit tips.** It is the model the Coral Ruins and the kelp stand already. The
light on the face is the whole colony's, thrown from over its largest growth.

## How dark the views are

The share of the frame under 2 % of white, before and built, and at two other strengths tried
([sheet.py](sheet.py)):

| | Before | Built | More light | A colony on every cell |
| --- | ---: | ---: | ---: | ---: |
| Down a corridor | 76.8 % | 26.9 % | 23.4 % | 28.2 % |
| At the arch | 66.0 % | 27.7 % | 26.4 % | 30.0 % |
| Along the south wall | 83.1 % | 62.5 % | 52.5 % | 54.6 % |
| Over the maze | 69.7 % | 48.8 % | 44.4 % | 39.3 % |
| From outside the wall | 56.8 % | 49.7 % | 46.7 % | 42.0 % |
| Down on the arch | 42.8 % | 21.1 % | 18.4 % | 17.0 % |
| The whole map | 52.1 % | 48.2 % | 47.2 % | 46.2 % |

![Three columns: as built; more light, the same colonies a third brighter; and a colony on every cell, smaller and dimmer, which from above stands as a row of lamps](ways.jpg)

- **More light** throws a third more from the same colonies, and reaches a little farther.
- **A colony on every cell** leaves no dark stretch. From above its light stands in an even row, as lamps do.

## What it costs

The Labyrinth on the same card, the branch below against this one, unpaced and with no window. Milliseconds of 8, the
queued GPU time a frame:

| | Home | Close | Low camera, 12° | Survey | Down a corridor | Over the maze | The whole map |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before | 2.83 | 3.27 | 2.78 | 2.90 | 3.12 | 3.30 | 3.25 |
| Built | 2.92 | 3.36 | 2.98 | 2.80 | 3.19 | 3.41 | 3.40 |

- **The processor's part** at gate 6's four cameras is 4.3 to 5.0 ms, for 4.1 to 4.5.
- **In a paced window** a match loses 2 frames of 969, and 1 of 965 in a second drive, for 2 of 962 before.
- **Triangles** are 968,623 at most, for 876,751.

## What it does not touch

- **No other light moves.** The map's own 192 stand as they did, and a colony's is one more
  (`worldLights.test.ts`).
- **Low stands none of it.** Both builds draw the same 296 props, 75 calls and 141,241 triangles over the maze. What
  moves in the picture is the match's own animals, and the base moves as much from itself:

| Pixels over 2 of 255 | The base against itself | The base against this |
| --- | ---: | ---: |
| Down a corridor | 0.02 % | 0.00 % |
| Over the maze | 0.38 % | 0.34 % |

```bash
node tools/render-stack/framediff.mjs low/overview-base.png low/overview-built.png \
  --floor=low/overview-base-again.png --area=frame    # from this folder; corridor-* the same
```

## Taking them again

`npm run dev`, then the command at the head of [walls.mjs](walls.mjs): `WAYS="none built more every"`; `HUD=1` with
`CAMS="home corridor above oblique"`; `CLIP=1` with `UNPACED=1`; and, on each tree, `WAYS=drawn CAMS="corridor overview"`
with `SETTINGS_JSON='{"graphicsQuality":"low","waterDensity":0,"reducedMotion":true,"reducedMotionChosen":true}'`. Then
[sheet.py](sheet.py). The times are `tools/render-stack/capture.mjs` and
[capture.mjs](../../issue-2366/capture.mjs), `UNPACED=1`, `QUEUE_STEPS=60000`, with the HUD's glass panes hidden.

Related: [issue-2368](../README.md) · [graphics-standards.md](../../../graphics-standards.md) gates 1 and 6 ·
[style-neon-noir.md](../../../style-neon-noir.md#world-light--the-terrain-carve-outs) · [maps.md](../../../maps.md)
