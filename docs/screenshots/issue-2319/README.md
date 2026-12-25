# Issue 2319: what a mixed fleet draws at Low

[#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319). Gate 6 allowed a frame at
Low 150 draw calls, read on forty hulls of one kind. Hulls of a kind draw together, a call for each
finish they wear, so the count follows the kinds in the water and not the hulls.

**A whole mixed fleet did not fit.** The Consortium's draws 152 calls beside the two yards a match
opens with and 191 beside a whole base. With an enemy navy in sight the dearest frame read is 276.

**The owner raised the limit to 300 on 25 December 2026**, on the counts below. One navy's own models
may ask 160 of it ([graphics-standards.md](../../graphics-standards.md#low-the-counted-budgets), "A
mixed fleet"). **The GTX 1070 draws the dearest frame in 11.2 ms at most**, unpaced
([below](#on-the-gtx-1070)).

## What a navy can have

[finishes.mjs](finishes.mjs) counts the committed models as the client builds them at Low:

| Navy | Kinds of hull | Their calls | Its eight kinds of structure | Both |
| --- | ---: | ---: | ---: | ---: |
| Consortium | 16 | 98 | 49 | 147 |
| Commune | 16 | 86 | 49 | 135 |
| Directorate | 14 | 72 | 47 | 119 |
| Knights | 16 | 87 | 41 | 128 |

One of each navy's kinds is the craft its carrier flies. One of every hull takes 30 to 36 of the forty
berths.

**No fleet holds twenty kinds.** The rosters staged for #2255, #2280 and #2296 stand four hulls more:
the Verger, the Acolyte, the Thurible and the Lure. Only the Directorate can build those, since
[#1582](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1582). The 157 to 160 calls that
raised this issue counted them. The Knights' real fleet draws 140.

## In a match

Each navy's whole force on the Ventfront Divide at Low: one of every hull, and Harvesters up to the
forty berths ([staging.patch](staging.patch)). The number is the most calls of ten frames at each of
`capture.mjs`'s cameras ([counts.mjs](counts.mjs), [readings.json](readings.json)).

| The force stands beside | Navy | Home | Close | Low, 12° | Survey | Triangles, at most |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Nothing staged: four hulls, two yards | Consortium | 69 | 68 | 69 | 72 | 170,718 |
| | The other three | 65–68 | 62–67 | 64–68 | 67–70 | 190,110 |
| The opening's two yards | Consortium | 150 | 149 | 152 | 152 | 225,918 |
| | Commune | 140 | 138 | 143 | 142 | 284,958 |
| | Directorate | 124 | 123 | 126 | 126 | 250,481 |
| | Knights | 138 | 137 | 140 | 140 | 171,732 |
| A dozen structures, all eight kinds | Consortium | 191 | 175 | 190 | 191 | 254,242 |
| | Commune | 179 | 159 | 178 | 179 | 363,582 |
| | Directorate | 162 | 146 | 162 | 163 | 299,921 |
| | Knights | 170 | 156 | 172 | 172 | 188,818 |
| The same, and 15 of the Knights' 16 kinds of hull tracked | Consortium | 269 | 255 | 270 | 271 | 266,842 |
| The same, and the Consortium's 16 tracked (`FOE=0`) | Commune | 274 | 256 | 276 | 276 | 420,370 |
| The same, and the Directorate's 14 tracked (`FOE=2`) | Commune | 248 | 230 | 250 | 250 | 420,524 |

A software rasteriser drew these (SwiftShader). Its counts matched the GTX 1070's call for call in
[issue-1079](../issue-1079/README.md).

- **The rest of the frame is 40 to 45 calls** where the whole force shows: the map, its props, the
  water, the marks, the lamp halo and the chromatic split. The other two maps read 40 to 47 with the
  Consortium's opening on them.
- **A Harvester at work adds two,** its silt and its sparks (`AT_WORK=1`). The Kelp Labyrinth reads 49
  with them.
- **A site under construction adds two,** a flat sprite drawn back and front.
- **A fight adds twelve at most:** ten for ordnance of every kind, one for hits and one for guns.
- **The triangles fit beside a navy's own base,** at 363,582 of the 400,000. The Commune's with one of
  each of the Directorate's hulls in sight draws 420,524.

## In a match nobody staged

[matches.mjs](matches.mjs) plays eight matches between four computer commanders and adds up what each
seat would have drawn, looking at the whole map, less a fight's own calls and a working Harvester's:

- **14 of the 32 seats would have passed 150** at some moment, in seven of the eight matches. The
  dearest frame is 192, and a seat is over for 8.3 % of its match at most.
- **Their own models ask 78 at most.** No commander came near one of every kind.
- **The enemy in sight took them past it,** at up to 92 calls for 16 kinds at once. The conn view draws
  a live track as its model
  ([gate 5](../../graphics-standards.md#5-the-asymmetric-fidelity-law-is-a-rendering-gate)), so each
  kind of each enemy navy costs its own calls.
- **The triangles held,** at 307,770 at most.

## What a call costs

The GTX 1070 has drawn more than this at Low. In October a hull cost its calls one by one, and
[issue-1027](../issue-1027/README.md) read five forces that way, unpaced, at pixel ratio 1. The
display's interval is 16.7 ms.

| Force | Calls | GPU, queued, ms | Conn view's CPU, ms | Whole frame, ms |
| --- | ---: | ---: | ---: | ---: |
| The opening | 64 | 0.68–0.83 | 0.74–1.06 | 3.5–4.7 |
| 20 Submersibles and a dozen structures | 200, 164 at Close | 0.79–0.99 | 1.43–1.83 | 6.1–8.2 |
| 40 Scouts and four structures | 250–252 | 0.82–0.94 | 1.47–1.69 | 6.4–7.2 |
| 40 Beacons and four structures | 290–292 | 0.80–1.03 | 1.94–2.49 | 7.2–8.2 |
| 40 Beacons and a dozen structures | 336, 242 at Close | 0.79–0.94 | 1.81–2.26 | 8.0–9.0 |

## On the GTX 1070

[run.sh](run.sh) timed today's frames on the same card on 25 December 2026, in Edge at 1,920 × 1,080, on
this change at `3ac647240`: the opening, the Consortium's whole force beside its base, and that with the
Knights in sight. Four drives were added for the Commune's force with the Consortium in sight, the
dearest frame counted since: seat 1 in place of 0, with `STAGE=met FOE=0`.

![The two dearest frames at Home, as a player sees them at Low: the Consortium's force and base with the Knights in sight, and the Commune's with the Consortium](dearest.jpg)

Unpaced, with the HUD's glass off. Each cell is the least and the most of the four cameras' averages, over
two takes, and three of the opening:

| Force | Calls | GPU, queued, ms | Conn view's CPU, ms | Overlay's CPU, ms | Whole frame, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| The opening | 66–72 | 1.01–1.37 | 1.12–1.79 | 1.55–2.18 | 4.4–6.6 |
| The Consortium's force and base | 172–191 | 1.06–1.35 | 2.35–2.89 | 2.40–2.79 | 8.1–9.6 |
| The same, the Knights in sight | 252–272 | 1.08–1.40 | 3.07–3.45 | 2.58–3.43 | 9.6–10.6 |
| The Commune's, the Consortium in sight | 251–276 | 1.13–1.47 | 3.07–3.79 | 2.60–3.18 | 9.6–11.2 |

- **Every force fits the display's 16.7 ms** by a third or more. The worst single frame of any drive was
  24 ms, and the opening's own worst was 18.
- **The calls cost the CPU, not the GPU.** From the opening to the enemy in sight the GPU's own time moves
  by 0.1 ms, the conn view's CPU by about 2 and the whole frame by about 5, which is 0.025 ms a call. At that
  rate the 300 would take under 12 ms.
- **The 420,430 triangles do not show either.** The Commune's frame draws 153,000 more than the
  Consortium's, and the GPU reads 0.07 ms more at most.
- **At pixel ratio 1.5** the GPU reads 2.0 to 2.7 ms for the first three, and the whole frame what it read at 1.

**Paced, as a player sees it, with the glass on.** The browser drew a page a frame every 17.5 to 17.6 ms
that day, an empty page too, where it drew one every 16.7 on 23 December. So a paced figure is read against
17.6:

| Force | A frame every, ms | With the glass off |
| --- | ---: | ---: |
| The opening | 17.6–17.9 | 17.6 |
| The Consortium's force and base | 17.7–18.0 | Not taken |
| The same, the Knights in sight | 17.8–18.1 | 17.5–17.6 |
| The Commune's, the Consortium in sight | 17.9–18.0 | Not taken |

With the glass off a fleet holds the browser's pace. With it on the opening misses up to one frame in 60 and
the slowest camera on a fleet about one in 30. Holding the camera's sway still changes little.
[timing.json](timing.json) holds every reading.

## The option not taken: a model's cladding as one mesh

Drawing all of a model's cladding in one call, and its lamps as today, would take the Consortium's 147
to 69, the Commune's 135 to 61, the Directorate's 119 to 52 and the Knights' 128 to 64 (the same
script, "merged"). By that count the whole force beside its base would draw about 113, and about 150
with the enemy in sight.

Each vertex would have to carry its finish: its ink, its roughness and its metalness. Three navies'
finishes share one sheet or wear none. The Consortium's four each have a texture of their own
([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296)), so that navy gains nothing
without a texture array and a program that reads it, and it is the navy that sets the limit.

Related: [graphics-standards.md](../../graphics-standards.md) · [issue-1027](../issue-1027/README.md) ·
[issue-1079](../issue-1079/README.md)
