# Issue 2368: a reef at the walls' foot

The Kelp Labyrinth's walls read by their lit rims, and their faces were near black. The owner took the walls on
26 December 2026 "with some light on the faces, from something at their foot"
([#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368)). So at High living coral grows there, one cell
in two wherever a face comes down to a corridor: 71 colonies, 464 growths, and none over the deep pockets.
[art-direction.md](../../../art-direction.md) has the rule, under "Environmental Shapes", and `wallReef.ts` transcribes it.
The owner took it as built on 27 December 2026, on these frames, over the two other strengths below.

Every picture is High on a GTX 1070, 1,920 × 1,080, 26 December 2026. Before and built are one match, the reef switched
off and on in the page. The fleet is at home except where a picture says otherwise.

![Four views, before and built. Down a corridor, along the south wall, over the maze from the south, and down on the arch: before, black faces under lit rims; built, clusters of coral a little way up each face, and teal light that climbs from them and leaves dark between](walls.jpg)

![The same with the HUD: home, which does not change, the corridor, the arch from above, and the whole map from the south](hud.jpg)

[walls.mp4](walls.mp4), 15 s, comes down from over the south wall into the corridor, up to a colony, and on to the arch.

![A colony from 260 m: dark craggy growths with small lit tips, on a face in teal light](near.jpg)

**From close by a growth is dark rock with lit tips.** It is the model the Coral Ruins and the kelp stand already. The
light on the face is the whole colony's, thrown from over its largest growth.

## With ships there

![The corridor with ships in it, then one ship of each navy beside a colony, before and built: the Consortium's Caisson, the Commune's Reed, the Directorate's Chorister and the Knights' Clarion. The walls round the ships stand in teal light, and each hull keeps its own colours with teal on the side that faces the coral](ships.jpg)

- **The walls are brighter where your ships hear.** Ground that none of them hears is drawn drained
  ([ui-ux.md](../../../ui-ux.md) §4.5), so with the fleet at home a far wall is at its darkest.
- **A hull takes the reef's light** on the side that faces it, as it takes any source's
  ([art-direction.md](../../../art-direction.md), "A hull beside a source"). Each navy keeps its own colours, and its
  lamps still read. The Commune's hulls are teal themselves, so they stand out least.
- **A searchlight's beam pales in front of a lit face.** The Consortium's amber turns to sand there. The Knights' violet is
  brighter, and keeps more of its colour.

## How dark the views are

The share of the frame under 2 % of white, before and built, and at two other strengths tried
([sheet.py](sheet.py)):

| | Before | Built | More light | A colony on every cell |
| --- | ---: | ---: | ---: | ---: |
| Down a corridor | 76.9 % | 27.0 % | 23.5 % | 28.1 % |
| At the arch | 65.9 % | 27.7 % | 26.4 % | 29.9 % |
| Along the south wall | 83.0 % | 62.0 % | 51.9 % | 54.2 % |
| Over the maze | 69.7 % | 48.8 % | 44.5 % | 39.3 % |
| From outside the wall | 56.8 % | 49.7 % | 46.7 % | 41.9 % |
| Down on the arch | 43.1 % | 21.3 % | 18.4 % | 16.9 % |
| The whole map | 52.2 % | 48.0 % | 46.7 % | 45.6 % |
| Ships in a corridor, from above it | 52.8 % | 13.6 % | 12.8 % | 15.0 % |
| Down that corridor, ships there | 67.4 % | 22.6 % | 20.2 % | 22.8 % |
| Over the maze, ships there | 57.6 % | 31.3 % | 28.7 % | 22.6 % |

![Three columns, from four places, the first with ships there: as built; more light, the same colonies a third brighter; and a colony on every cell, smaller and dimmer, which from above stands as a row of lamps](ways.jpg)

- **More light** throws a third more from the same colonies, and reaches a little farther.
- **A colony on every cell** leaves no dark stretch. From above its light stands in an even row, as lamps do.

## What it costs

The Labyrinth on the same card, the branch below against this one, unpaced and with no window. Milliseconds of 8, the
queued GPU time a frame:

| | Home | Close | Low camera, 12° | Survey | Down a corridor | Over the maze | The whole map |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before | 2.83 | 3.27 | 2.78 | 2.90 | 3.12 | 3.30 | 3.25 |
| Built | 2.93 | 3.34 | 2.97 | 2.81 | 3.22 | 3.43 | 3.40 |

- **A hull there costs a little more,** since its fragments read every source over their own cell. Where a Caisson lay
  for these, over the inner wall's top, that is 12 now, for 3 before, and nowhere on the map more than 13, for 10. It
  takes 3.72 and 3.75 ms, for 3.56 and 3.58 ms, from as near as the camera goes. Through a lens five times as long,
  where the hull covers half the frame, it takes 6.62 ms, for 5.75 and 5.78 ms.
- **The other two strengths** would make the most sources a cell 14, and 21 with a colony on every cell. No hull was
  timed there.
- **The processor's part** at gate 6's four cameras is 4.1 to 5.0 ms over two drives, for 4.1 to 4.5.
- **In a paced window** gate 6's four cameras lose 2 frames of 969, and 1 of 965 in a second drive, for 2 of 962 before.
  A low camera beside a base, which [#2401](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2401) covers,
  loses 17 of 283 in each, for 95 of 202. These drives and Low's frames below are of `96a6113cc`. Since then only the
  strength of the growths' glows has changed, at High alone.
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
`CAMS="home corridor above oblique"`; `CLIP=1` with `UNPACED=1`; `FLEET=1` with
`CAMS="fleet corridor overview beside deep high"`, once a navy; `TIMES=1` with `UNPACED=1` for the hull's; and, on each
tree, `WAYS=drawn CAMS="corridor overview"`
with `SETTINGS_JSON='{"graphicsQuality":"low","waterDensity":0,"reducedMotion":true,"reducedMotionChosen":true}'`. Then
[sheet.py](sheet.py). The times are `tools/render-stack/capture.mjs` and
[capture.mjs](../../issue-2366/capture.mjs), `UNPACED=1`, `QUEUE_STEPS=60000`, with the HUD's glass panes hidden.

Related: [issue-2368](../README.md) · [graphics-standards.md](../../../graphics-standards.md) gates 1 and 6 ·
[style-neon-noir.md](../../../style-neon-noir.md#world-light--the-terrain-carve-outs) · [maps.md](../../../maps.md)
