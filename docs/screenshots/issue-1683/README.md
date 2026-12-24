# #1683 — the arch study's normal-view refinement, before and after

The readings [sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) §11 asks of the
refinement, at §9's four stations. Round 1 built every change at its 29 October bound and failed
H: its critic stopped the loop. On 30 October the owner restated the court bounce's bound in
display terms, then set its gain and amended three criteria from rounds 2 and 3's sweeps (§11,
the decisions of 30 October). Round 3, at a bounce gain of 9, met every criterion this
container can read but the band clause; round 4, granted with a fifth for that clause, reads it
on the mask's band tags (below). What this container cannot read is listed at the foot.

## How the frames were taken

Every frame is the real client through Tutorial → briefing → Descend, one fresh session per
half, 1920 × 1080 at device pixel ratio 1, HUD on, default settings. The renderer is
SwiftShader in every JSON, so no frame time here is evidence; calls and triangles are. The
study is on with `?arch-study=1` and off without it (since
[#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265), off is `?arch-study=0`).
Each was taken by
[`capture.mjs`](../issue-1674/capture.mjs), which now also reads §11's windows and masks:

```sh
VIEW_W=1920 VIEW_H=1080 SHOTS=H@30 TAG=a-H-on SPAN_Z=45 \
  node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
  --url 'http://localhost:5173/?arch-study=1' --out <dir> \
  --steps docs/screenshots/issue-1674/capture.mjs
```

- **Before** (`b-*`): `0015aa68`, the base `8411623f` scene with only the probe added, which
  changes nothing in it. `SPAN_Z` 72.
- **Round 1** (`a-*.json`): `db269506`, with the bounce at the ambient again, the 0.10 ceiling,
  rib roughness 0.6, the distance grade and the reshaped model. `SPAN_Z` 45, the span face's
  new Z. Its frames are superseded and not kept.
- **Round 2** (`g-*.json`): `20bd0000`, the bounce at 10 times the ambient. Its frames are
  superseded and not kept. The study-off halves `r-H-off.json` and `r-C-off.json` are from the
  same branch at `8b774ba3`, whose scene with the study off is the same, and read the escorts'
  masks with the study off.
- **Round 4** (`u-H-on*`): H only, over the round-3 scene with the band tags and their silt
  and span corrections, each pier column read on the mask's band tags (`arch.bands`).
- **Round 3** (`t-*`): `4a2db756`, the bounce at 9 times the ambient. Each JSON also carries
  every pier face read on its own rows (`arch.faces`), between its top and bottom edges
  projected through the frame's camera.

Where a set keeps one, `*-windows.png` is the frame with each §11 window drawn where it fell.
Each `*.json` carries the reading tick, the pose, the probe, the windows and the per-material
masks (`arch.masks`: pixels outside the pools, mean and brightest luma, and the pixels inside
the pools).

Sessions on this container stand the six hull models between ticks 1,730 and 2,150, so in round
1 a station at T+00:30 failed on most tries: C with the study on took thirty-one. Rounds 2 and
3 took one try each. Reading ticks run 1,800 to 1,884, so a pair's halves are up to 1.2 s apart,
not matched to the tick.

[`sweep.mjs`](sweep.mjs) reads the same windows and masks at several settings of the study's
switches in one session; `sweep-H.json`, `sweep-L.json`, `sweep-C.json` and
`diagnosis-H.json` are round 2's runs, and `sweep-H-faces.json` and `sweep-L-whole.json`
round 3's, with the faces and whole gains from 5.

## The readings

| Station | Reading tick before / round 3 | Calls on / off | Landmark triangles | Near-black before → round 1 → round 3 |
| --- | --- | --- | --- | --- |
| H | 1824 / 1812 | 56 / 51 | 2,412 → 2,626 | 98.71 % → 98.80 % → 98.75 % |
| C | 1848 / 1824 | 36 / 31 | 2,412 → 2,626 | 86.9 % → 89.3 % → 88.8 % |
| L | 1872 / 1800 | 54 / 49 | 2,412 → 2,626 | 98.1 % → 97.9 % → 97.9 % |
| S | 1848 / 1800 | 56 / 51 | 2,412 → 2,626 | 99.1 % → 99.0 % → 98.9 % |

The study-off halves read the same calls and triangles before and after (120,963 at H and S,
103,715 at C, 112,998 at L), so nothing outside the flag moved.

| §11 criterion, as amended on 30 October | Before | Round 1, gain 1 | Round 3, gain 9 |
| --- | --- | --- | --- |
| H, each pier window at least 5 over its floor window | −12.65 W, −9.79 E | +1.09, +0.85: fails | +8.34, +8.77: holds |
| H, the opening at least 5 under both piers | 12.05 over | 1.47 under: fails | 8.98 under: holds |
| H, no arch pixel outside a pool over the escorts' brightest lamp pixel or the ember's 83 | 44.4 | 63.7: holds | 63.6 against 177.9: holds |
| H, no arch window over the escorts' laminate mean, the capital windows included | 17.4 < 29.3 | 18.3 < 29.3: holds | 29.74, the west capital's, against 29.92: holds |
| H, near-black rises at most 0.1 point from 98.71 % | 98.71 % | 98.80 %: holds | 98.75 %: holds |
| H, each capital's south face over its floor window, on its own rows | — | — | 18.88 against 17.18 W, 20.16 against 17.10 E: holds |
| C, `structure_rib` and `stone_dark` masks at least 5 apart | 3.5 / 19.5 | 8.1 / 23.2 | holds, 16.9 |
| C, near-black inside 85–90 % | 86.9 % | 89.3 % | 88.8 %: holds |
| L, span face and Descent wall windows at least 5 apart | 5.4 / 12.7 | 8.1 / 14.3 | 20.76 / 14.31: holds, 6.45 |

Three margins are thin. The west capital's face clears its floor by 1.7. The capital windows
`capW` and `capE`, which take in the key-lit tops, read 29.74 and 29.30 against the laminate's
29.92; §11's own windows read at most 25.87. L's span face clears the wall by 6.45, where gain 8
gave 4.95.
C's west capital, under the HUD's orders panel and read on the GL canvas, is 17.7 on its rows.

The faces: at H a capital's south face is 2 px tall and reads 18.9 west and 20.2 east, over
the court floor's 17.2. The other face rows are not each face's own: drum 2 stands 10 m behind
the capital, so its projected top lies above the capital's and its upper rows are the capital's
(round 3's critic, from the rows in `t-H-on.json`), and drum 1's mean is carried by its lit
ledge, its face rows reading 14.4–17.7. So "the capitals and the drum bands draw as separate
lit bands at least 2 px tall" is not shown by the face rows; round 4 reads it on the band
tags instead.

### The bands, round 4

The mask's blue channel tags every pier fragment with its mass (plinth, drums 0–2, capital) and
whether it is a top or a south face (`archMask.ts` `MASK_BAND`). A top is banded by the height
just under it, 2 m for silt so a ledge's drift stays its ledge's; a face at the capital's
heights counts only in front of Z 70, so the span's face is not the capital's. `u-H-on.json`,
H at T+00:30 (tick 1800, gain 9), reads five 16 px columns a pier, every 20 m from X 195 to
275, from the capital top's north edge to the plinth's foot, each row taking its most common
tag. Rows and mean luma of each mass, top and face together, against the court floor's 17.21
west and 17.12 east (§11 "H, masses" as amended on 30 October: the capital, drum 1 and drum 0
each at least 2 px tall over the floor; drum 2 excepted):

| Column | Capital | Drum 2 | Drum 1 | Drum 0 |
| --- | --- | --- | --- | --- |
| West 195 | 16 @ 34.0 | 3 @ 22.3 | 14 @ 22.2 | 14 @ 23.3 |
| West 215 | 16 @ 35.9 | 3 @ 20.5 | 12 @ 21.9 | 16 @ 26.9 |
| West 235 | 17 @ 34.9 | — | 13 @ 20.8 | 18 @ 28.6 |
| West 255 | 17 @ 36.2 | 3 @ 19.6 | 14 @ 21.4 | 13 @ 24.8 |
| West 275 | 17 @ 35.6 | 3 @ 22.4 | 14 @ 23.3 | 13 @ 25.5 |
| East 195 | 22 @ 36.3 | 2 @ 22.3 | 15 @ 22.2 | 14 @ 24.7 |
| East 215 | 22 @ 36.8 | — | 13 @ 20.9 | 18 @ 29.3 |
| East 235 | 22 @ 37.7 | — | 14 @ 20.6 | 17 @ 26.7 |
| East 255 | 22 @ 36.5 | — | 13 @ 19.4 | 18 @ 26.2 |
| East 275 | 21 @ 37.1 | — | 16 @ 19.9 | 15 @ 23.1 |

Every capital, drum 1 and drum 0 holds. Apart, the capital's top reads 39.1–41.4 over 12–18
rows and its face 18.7–21.5 over 4. Drum 1's face reads 18.0–20.5 and its ledge 33.0–39.8 over
1–2 rows, one row in four of the five east columns; drum 0's face reads 20.0–22.8 and its
ledge 34.6–41.4 over 2–7, the east pier's from the ledge at 20 m where its cladding fell.
Drum 2 draws at most 3 rows, of face, where its cladding stands, and none where it has fallen:
the capital stands 10 m proud of it. `sweep-H-bands.json` is an earlier untimed session,
taken before the silt and span corrections.

`H-arch-before-after-x3.png` crops the arch from `b-H-on-H-030s.png` and `t-H-on-H-030s.png`
and scales both three times, nearest neighbour, at the frames' own values.

### How the gain was set

| Gain | H piers over the floor | L span over the wall | H piers against the laminate |
| --- | --- | --- | --- |
| 5 | +3.99, +4.62 | 0.10 | 21.2 / 21.8 against 30.1 |
| 6 | +5.38, +5.75 | 1.71 | 22.6 / 22.9 against 30.2 |
| 8 | +8.10, +8.15 | 4.95 | 25.3 / 25.3 against 29.7 |
| 9 | +8.65, +9.23; +8.25, +8.94 | 6.46; 6.45 | 25.8 / 26.4 against 29.9 |
| 10 | +9.15, +10.14 | 8.02 | 26.4 / 27.3 against 29.5 |
| 12 | +11.53, +12.30 | 10.9 (round 2) | 28.7 / 29.5 against 29.9 |

From `sweep-H-faces.json` and `sweep-L-whole.json`, one session a station. Nine is the least
whole gain holding both. At 12, of the gains read, H's capital faces reach 24.0 and 25.7,
nearest the 25.5 near-black line, and the capital windows pass the laminate there (30.79 and
31.04 against 29.89). Gain 11 was not read with the faces.

## Why round 1 fell short

Round 1's critic read the after frame's rows through the west pier's window. The capital's
top read about 42 luma, key-lit; its south face 4–15 and drum 2's face 4. §11 had projected a
south face of luma 19.5 from a 3.3× gain in linear light. That gain applies before the tone
curve: the view tone-maps with ACES at exposure 1, which divides by 0.6, and three's fit
returns zero below about 0.0034. A south face lit only by the ambient, the bounce and the
environment sat in that toe, and went from about 2 luma to 4. The court floor is drawn unlit
and is not tone-mapped, so it reads 17 either way.

## The diagnosis

`diagnosis-H.json`, one session at H, the pier windows west and east against floors of about
17.2:

| Switches | Piers | Over the floor |
| --- | --- | --- |
| Bounce 7, ceiling 0.10, grade on | 23.7 / 24.7 | +6.5 / +7.5 |
| No bounce | 16.8 / 16.1 | −0.5 / −1.1 |
| Ceiling 0.06 | 16.7 / 17.1 | −0.6 / 0.0 |
| Grade off | 23.7 / 23.7 | +6.3 / +6.4, the floors at 17.4 |
| No bounce, ceiling 0.06, grade off | 13.2 / 12.9 | −4.2 / −4.4 |

The bounce and the ceiling each carry about half of the lift, and neither does alone. The
veil's shade on the arch reads 1, 1, 1 in every reading, so the veil takes nothing from it at
T+00:30. The grade darkens the court floor's windows by about 0.2 and adds 0.03–0.06 point of
near-black at H; with it off, H read 98.71–98.73 %.

## GPU time with the bounce and the grade

§11 asks for GPU time with the bounce and the grade on and off, on a named desktop GPU, the
grade read at L and S. The study's switches had only zeroed a uniform, so the code still ran.
Off now compiles the term out: `ARCH_BOUNCE` on the landmark's materials at gain 0, and
`ARCH_GRADE` on every graded ground and prop material with the grade off
(`archRefinement.test.ts` holds both).

[`gpu.mjs`](gpu.mjs) read §9's stations on the GTX 1070 of
[#1674's GPU run](../issue-1674/README.md#the-gpu-run): `ANGLE (NVIDIA, NVIDIA GeForce GTX
1070 (0x00001B81) Direct3D11 vs_5_0 ps_5_0, D3D11)`, 1920 × 1080, unpaced, the client at
`74b498c2`. Each session holds one station with the study on, from 0:18–0:21 of the mission
clock. It reads the settings in the order on, bounce off, grade off, both off, then back,
each for 240 GPU frames behind #1674's queue load, 3.6 ms, and 12 ms at C. Behind C's load
about three frames a second are timed, so its eight windows outran the 10:40 change. C is
read in two sessions instead, the bounce in one and the grade in the other, with no "both"
reading. Two runs at each ratio, 20 sessions; no frame or load was dropped. The JSONs are
`gpu-dpr<ratio>-r<run>-<station>.json`, and run 1's frames at ratio 1 are
`gpu-dpr1-r1-<station>.png`.

Queued `avgGpuMs`, in ms. A term's cost is the mean of its two "on" readings less the mean
of its two "off" readings, in one session. C's "on" is each session's.

| Station | On, r1 / r2 | Bounce, r1 / r2 | Grade, r1 / r2 | Both, r1 / r2 | Worst queued |
| --- | --- | --- | --- | --- | --- |
| **Ratio 1** | | | | | |
| H | 0.73 / 0.77 | −0.01 / +0.00 | −0.02 / −0.00 | +0.00 / +0.01 | 2.06 |
| L | 1.11 / 1.09 | −0.01 / +0.00 | +0.01 / +0.00 | +0.04 / +0.03 | 1.99 |
| S | 0.72 / 0.72 | −0.01 / −0.02 | +0.01 / +0.01 | +0.02 / +0.04 | 1.86 |
| C | 1.04, 1.04 / 1.03, 1.04 | −0.01 / −0.03 | −0.02 / −0.02 | — | 2.60 |
| **Ratio 1.5** | | | | | |
| H | 1.50 / 1.47 | +0.01 / −0.03 | −0.01 / −0.02 | +0.03 / −0.01 | 5.30 |
| L | 2.30 / 2.30 | −0.03 / −0.03 | +0.00 / −0.02 | +0.04 / +0.01 | 5.15 |
| S | 1.38 / 1.38 | −0.04 / −0.03 | +0.00 / +0.02 | +0.04 / +0.04 | 3.02 |
| C | 2.12, 2.21 / 2.11, 2.12 | +0.01 / −0.03 | −0.01 / +0.01 | — | 5.60 |

Neither term has a cost the GTX 1070 can read. Every difference lies within 0.04 ms of zero,
either side, at both ratios. The "on" readings differ between runs by up to 0.04 ms at ratio
1 and 0.09 ms at C at ratio 1.5, so the differences are inside the instrument's spread.
At L and S, where the grade covers most of the frame, it reads −0.02 to +0.02 ms. Together the
two read at most +0.04 ms. #1674 read the whole study at +0.09 ms at L and ratio 1, so most of
that is the model and its pools, not these two terms.

## The pointed opening, round 6

On 2 December the owner granted three more rounds and chose a pointed opening
([§11](../../sorrowgate-arch-study.md), "Decision of 2 December"). Round 6 reshapes the span's
soffit: it springs at 60 m on the piers' inner faces and rises on one 570 m arc a side to a
point at 130 m, where the loft's facets meet at 155.4°. What hung from or stood on the old
soffit moved with it: the sixteen ribs that ran from it have their feet cut to the new one,
twelve in the east recess and four in the west patch, and the four fittings hung from it have
new cables, 20 to 50 m. Past each springing a level bearing runs 6 m into the pier, and each
drum's north inner corner is cut back 10 m around it. The intact state is 2,698 triangles,
from 2,626; the ruined state does not change.

![The arch at H, before beside the pointed opening, three times size](H-pointed-before-after-x3.png)

![The arch at L, before beside the pointed opening, twice size](L-pointed-before-after-x2.png)

![The model on the lit table, before beside after: elevation, the 55° home camera and low](pointed-inspect.png)

The frames are SwiftShader's, so they guide and are not offered for acceptance. `v-*` is the
before set, at `26b69a5c` with the 30 October shape; `w-*` is the pointed opening at
`29515cf2`. Both were taken as "How the frames were taken" says, with `SPAN_Z=45`, one fresh
session a station, and no console error. The lit sheet was taken as
`node tools/hull-renders/inspect.mjs env-ruin-transit-arch --before HEAD` with the tree at
`4d00e4cf` over `26b69a5c`, so it is titled "HEAD → working tree". `--before 15dd8d3a2` draws
the same before model: the GLB is one blob at both commits. The bearing's later turn-in is on
the north side under the capitals, out of its three cameras.

Before the before set could be taken the study had to draw again. Since #1801 the fog chunk's
water colour is a local of its Low half, and the distance grade read it after that block had
closed, so every graded program failed to compile with the study on. `26b69a5c` fixes it;
`archRefinement.test.ts` holds the scope. The grade's High half is held by that test's text
alone: High is unavailable on Sorrowgate today.

Not every frame of the two sets is kept. `v-*` keeps the H and L frames and all four JSONs;
its C and S frames were not committed. `w-*` keeps all four frames. Neither set keeps a
`*-windows.png`, so its windows are read from the JSONs. No Low control was taken: the
landmark's model and the grade load only behind `?arch-study=1` on a development build, so
with the flag off the round draws nothing.

[`criteria.mjs`](criteria.mjs) prints each line below from the two sets:

| §11 criterion | Before, `v-*` | Pointed, `w-*` |
| --- | --- | --- |
| H, each pier window at least 5 over its floor window | +8.11 W, +9.40 E | +8.15, +9.36: holds |
| H, the opening at least 5 under both piers | 8.86 under | 8.89 under: holds |
| H, no arch pixel outside a pool over the escorts' brightest lamp pixel | 61.8 against 177.9 | 61.8 against 177.9: holds |
| H, no arch window over the escorts' laminate mean | 28.91, the east capital's, against 28.77: over by 0.14 | 28.86, the east capital's, against 28.76: over by 0.10 |
| H, each capital's south face over its floor window | 20.68 against 17.20 W, 22.23 against 17.13 E | 20.54 against 17.20, 22.28 against 17.13: holds |
| C, `structure_rib` and `stone_dark` masks at least 5 apart | 16.68 | 17.67: holds |
| L, span face and Descent wall windows at least 5 apart | 6.34 | 6.42: holds |

Calls are 54, 34, 52 and 54 at H, C, L and S in both sets, and the frame's triangles rise by
the landmark's 72. The band clause holds in all ten columns of `w-H-on.json` (`arch.bands`):
the capital draws 16–22 rows, drum 1 10–15 and drum 0 13–18, each with a mean over its floor.

One criterion does not hold, before or after: the east capital's window, which takes in the
key-lit top, reads 0.10 to 0.14 over the escorts' laminate. Round 3 read it 0.18 under, as its
thinnest margin, on the renderer of 30 October. An earlier session on the pointed shape
(`w-H-on.json` as committed at `ac35c670`), at `8bb71f66` and tick 1,824, read it 1.56 under
(28.08 against 29.64), so the laminate's mean moves about 0.9 between sessions and the reading
turns on the tick. The shape does not move it: the capitals are untouched. It stays open on
this issue, and no gain was changed for it here.
H's near-black and the escorts' pixels were not re-read this round.

## The tall arch, rounds 7 and 8

The owner looked at round 6's frames and showed a reference: a gothic arch, each side one arc
that leaves its pier vertically ([§11](../../sorrowgate-arch-study.md), "The reference of
2 December"). They chose one tall arch, and §6's top rose from 150 m to at most 300 m. The
intact state is rebuilt above the capitals: a ring 27 m through springs at 30 m from an impost
on each pier and meets in a point at 270 m, its outer line following its inner one to 297.8 m,
on three stepped abutments a side. On seeing it the owner kept the six silt drifts and asked
for wear on the stepped shoulders, so each step is broken its own way and eight fallen blocks
lie on the ledges. It is 2,642 triangles, from 2,698; the ruined state does not change.

Round 7's critic said revise: four calls were the owner's, and two readings had not been read.
The owner answered on 3 December (§11's last decision table), and round 8 carries the answers:
C moves to a pose that frames the arch, with its darkness budget re-set; "H, darkness" is
re-anchored at the tall arch's reading; the wear stays on no single direction; and L's window
stays on the crown. Three silt wedges came off the capitals' open tops.

![The arch at H, round 6 beside the tall arch, three times size](H-tall-before-after-x3.png)

![The arch at L, round 6 beside the tall arch, twice size](L-tall-before-after-x2.png)

![C at its pose of 3 December, round 6's model beside the tall arch](C-tall-before-after.png)

![The model on the lit table, round 6 beside the tall arch: 55°, 12°, the south elevation and close](tall-inspect.png)

![The shoulders before and after their wear, on the lit table](tall-worn-inspect.png)

![The six silt drifts, one view centred on each](tall-drifts-labelled.png)

The frames are SwiftShader's, so they guide and are not offered for acceptance. The before set
is round 6's `w-*`, at `29515cf2`: `main` changed no renderer file between that commit and this
round's base. `wc-C-*` is that model again at C's new pose, taken with round 6's GLB and
registry row checked out over this tree. `x-*` is the tall arch at `181cce9d`, taken the same
way with `SPAN_Y=289.83`, which puts §11's crown window 8 m under the top. One fresh session a
station, no console error. `x-H-on-H-030s-windows.png` and `x-L-on-L-030s-windows.png` draw
each window where it fell. The lit sheets are
`node tools/hull-renders/inspect.mjs env-ruin-transit-arch --exposure 4`, `tall-inspect.png`
with `--before 3056e88ec` and the wear's with `--before 41eb87924`; the drift views frame
`silt_2` to `silt_7` one a panel, and the rings are drawn on at each panel's centre. A camera
framed on so small a part sets its clip planes by that part (`inspect.html`), so they cut the
ring into thin blades in panels 3 and 5; the ring is closed.

`clip-tall-H-to-L.mp4` is the camera moving from H's pose down to L's
([`clip.mjs`](clip.mjs), its marks in `clip-tall-H-to-L.json`). SwiftShader drew the 96 poses
in 48 s, two frames a second, so the clip plays the recording at six times its speed and the
mission clock runs fast in it.

No Low control exists to take: the landmark's model and the grade load only behind
`?arch-study=1` on a development build, so with the flag off this round draws nothing.

`node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 w wc` and
`… x` print:

| §11 criterion, as it stands on 3 December | Round 6, `w-*` and `wc-C` | Tall arch, `x-*` |
| --- | --- | --- |
| H, each pier window at least 5 over its floor window | +8.15 W, +9.36 E | +8.63, +9.19: holds |
| H, the opening at least 5 under both piers | 8.89 under | 9.43 under: holds |
| H, no arch pixel outside a pool over the escorts' brightest lamp pixel | 61.8 against 177.9 | 61.4 against 177.9: holds |
| H, no arch window over the escorts' laminate mean | 28.86, the east capital's, against 28.76: over by 0.10 | 28.89, the east capital's, against 29.73: holds in this session |
| H, each capital's south face over its floor window | 20.54 against 17.20 W, 22.28 against 17.13 E | 20.12 against 17.24, 21.00 against 17.12: holds |
| H, near-black at most 0.1 point over 98.9 % | 98.80 % | 98.94 %: holds |
| C, `structure_rib` and `stone_dark` masks at least 5 apart, at the pose of 3 December | 11.57 | 5.43: holds by 0.43 |
| C, near-black inside 95–97 %, at that pose | 96.13 % | 96.55 %: holds |
| L, crown face and Descent wall windows at least 5 apart | 6.42, on the span's face | 8.21, on the crown's: holds |

Calls are 54, 34, 52 and 54 at H, C, L and S, as before, and the frame's triangles fall by the
landmark's 56. The band clause holds in all ten columns of `x-H-on.json`: the capital draws
20–63 rows, drum 1 13–17 and drum 0 13–18, each with a mean over its floor. The capital's rows
grew because its top now shows a wider platform in front of the first abutment step.

What the table does not settle:

- **C's masks hold thinly, and less than round 6's.** At the new pose round 6's model read
  11.57 apart and the tall arch reads 5.43: the ring's shaded soffit and the abutment's north
  side bring the stone's mean down from 21.51 to 17.87, and the ribs in view are the lit ones
  on the pier's face, 12.44 against 9.94. The pose shows the east pier, its lamps and ribs, the
  rail shelf, the first abutment step, the ring's haunch and two escorts.
- **C's darkness is the pose's, not the arch's.** Round 6's model reads 96.13 % there. Under
  the old pose the tall arch read 96.23 % against round 6's 89.10 %, with the masks 4.88
  apart: the lit soffit that filled that frame stands 240 m overhead. Four other poses tried
  read 96.0 to 97.7 %.
- **The laminate criterion still turns on the session.** It holds here, with the east
  capital's window at 28.89 and the crown's at 28.83 under a laminate mean of 29.73. Round 7's
  session (`x-H-on.json` as committed at `79ae5656`) read the laminate at 28.80 and both
  windows over it, by 0.17 and 0.02, and round 6's set read the capital over by 0.10. No hull changed
  between them. The crown window is the tall arch's own.
- **H is darker than round 6, inside its re-anchored limit.** Near-black reads 98.94 % against
  round 6's 98.80 %: the ring shows less lit top than the deck it replaced. The owner accepted
  it and the criterion now counts from 98.9 %.
- **L's crown is at the frame's top.** The crown window falls at rows 63 to 71, under the HUD's
  top bar, which ends at about row 50. The owner kept it there.

The escorts' pixels were not re-read in these rounds.

## The leaning sides, round 9

On 13 December the owner looked at the GPU frames of the tall arch at H, C, L and S, which
\#2050 posted on #1637, did not accept them, and granted rounds 9 to 11 to refine the arch,
naming no clause ([§11](../../sorrowgate-arch-study.md), "Decision of 16 December"). The
frames show one cause.
H looks down at 55°, so it draws the arch's south face at 0.57 of its height and the ring's lit
back in full: the back is about 50 px deep at the crown and the pointed face about 9 px. The
point's facets met at 144.2°, which that pose draws as about 159°, so the opening read as a
hoop.

The call went to the owner with a preview: the same script with each side leaning 7.4° at its
impost, on the lit table and at H and L. On 16 December they chose it, and left rounds 10 and
11 until this round's frames. On seeing those the same day they held both rounds until the
frames are taken on the named GPU. They were taken on 16 December
([issue-1637/gpu](../issue-1637/gpu/README.md#the-runs-of-16-december)). On 17 December
the owner accepted the look on them, as it stands, and took no further round
([§11](../../sorrowgate-arch-study.md), "Decision of 16 December").

### The target: the preview the owner picked

"Lean the sides, as previewed" names a frame, so the preview is this round's target. It is
the script at `8fb39906` with [`target-lean-preview.patch`](target-lean-preview.patch) and
`ARCH_LEAN=7.4 ARCH_PREVIEW=1`, which leans the arc and turns the script's own failures into
warnings; its GLB was never committed. `target-lean-H.png` and `target-lean-L.png` are the
real client at H and L at T+00:30 with that GLB swapped in, SwiftShader, with their readings
beside them, and `target-lean-table.png` is its lit sheet. Look Calls shows the same frames
in its settled log for 16 December. They were committed after the round's first critic found
no target to grade against, and the owner let the round be graded again outside the count
([§11](../../sorrowgate-arch-study.md), "The cap").

![H, the preview the owner picked beside the arch as built, three times size](H-target-built-x3.png)

![L, the preview the owner picked beside the arch as built, twice size](L-target-built-x2.png)

The ring is the preview's: one arc a side, the same lean, point and top, and five ribs a side
in its two stretches, since the lean itself takes the east stretch's sixth. What the build
adds is the fit the preview left undone, which the call on Look Calls named beside its
frames: "Round 9 re-fits them, their wear and the drifts on them." In the preview the
abutment steps and one drift stand where the plumb ring was, and the soffit's hangs keep the
plumb ring's X on the leaning soffit, about 23 m lower. Four of the script's checks fail on
it: the steps' inner ends no longer lie inside the ring, `silt_7` has no top under it,
`hang_0` and `hang_2` end at 54.55 and 57.34 m, under §11's +60, and the outline falls
toward the point at X ±140.

The lit sheet's two labels are the session's figures for where the arcs cross, not where the
facets meet: 151° for the plumb arch, which is 150.5°, and 134° for the preview, which is a
slip for 135.7°. The facets meet at 144.2° and 130.7°, the figures the call's text carried.

Each side is now one arc of 301 m radius struck from 113 m past the centreline and 39 m under
the springing line. The facets meet at 130.7°, which H draws as about 150°, the first facet
stands 9.9° off plumb against §11's 10°, and the top is 298.95 m. To fit the ring, the author:

- kept each abutment step's outer end and moved its inner end in, by 10, 12 and 14 m from the
  lowest step up, so the treads are longer and the top one is the longest;
- kept five ribs a side in the ring's stretches: the east stretch's sixth went with the
  lean, in the preview too, so it is not a call;
- moved four of the soffit's hangs in with the ring, by 9 to 13 m, and two sift sources, by
  6 m and about 9 m;
- cut the ring's foot level on the springing line;
- let the west bottom step's break run to the ring's back, so it loses 5,913 m³ against 4,614;
- moved one silt drift, `silt_7`, 13.8 m in. The eight fallen blocks did not move.

The model is 2,630 triangles intact, from 2,642, and 732 ruined as before.

![The arch at H, the tall arch beside the leaning sides, three times size](H-lean-before-after-x3.png)

![The arch at L, the tall arch beside the leaning sides, twice size](L-lean-before-after-x2.png)

![C, the tall arch beside the leaning sides](C-lean-before-after.png)

![The model on the lit table, the tall arch beside the leaning sides, seven views](lean-inspect.png)

The frames are SwiftShader's, so they guide and are not offered for acceptance. Both sets were
taken on 16 December over this round's tree, whose renderer is `main`'s at `d3891d76`: `y-*`
with the model of `8fb39906` checked out over it and `SPAN_Y=289.83`, and `z-*` with the
leaning arch at `2a2f9f26` and `SPAN_Y=290.95`, which keeps the crown window 8 m under the
top. One fresh session a station at T+00:30, no console error, and the dev servers restarted
after every second session, since a third fails to join a match.
`z-H-on-H-030s-windows.png` and `z-L-on-L-030s-windows.png` draw each window where it fell.
`lean-inspect.png` is the tall arch's command with `--before HEAD`, taken with the tree at
`8fb39906` and the shape not yet committed, so it is titled "HEAD → working tree".

`clip-lean-H-to-L.mp4` is the camera moving from H's pose down to L's
([`clip.mjs`](clip.mjs), its marks in `clip-lean-H-to-L.json`). SwiftShader drew the 120 poses
in 75 s, so the clip plays the recording at eight times its speed, the mission clock runs fast
in it, and its last frame is held 1.5 s.

No Low control exists to take, as before: with `?arch-study=1` off this round draws nothing.

`node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 y` and `… z` print:

| §11 criterion | Tall arch, `y-*` | Leaning sides, `z-*` |
| --- | --- | --- |
| H, each pier window at least 5 over its floor window | +8.17 W, +9.32 E | +8.35, +8.66: holds |
| H, the opening at least 5 under both piers | 8.91 under | 9.06 under: holds |
| H, no arch pixel outside a pool over the escorts' brightest lamp pixel | 61.10 against 178.20 | 59.30 against 178.20: holds |
| H, no arch window over the escorts' laminate mean | 28.80 against 34.59 | 28.14 against 34.46: holds |
| H, each capital's south face over its floor window | 20.61 against 17.19 W, 22.13 against 17.13 E | 19.14 against 17.17, 20.34 against 17.16: holds |
| H, the capital, drum 1 and drum 0 at least 2 px tall over the floor, ten columns | 21–63, 10–17 and 13–18 rows | 21–63, 12–16 and 13–18 rows: holds |
| H, near-black at most 0.1 point over 98.9 % | 98.91 % | 98.91 %: holds |
| C, `structure_rib` and `stone_dark` masks at least 5 apart | 5.43 | 5.63: holds by 0.63 |
| C, near-black inside 95–97 % | 96.48 % | 96.45 %: holds |
| L, crown face and Descent wall windows at least 5 apart | 8.25 | 8.17: holds |

Calls are 54, 34, 52 and 54 at H, C, L and S in both sets, and each frame's triangles fall by
the landmark's 12. Reading ticks run 1,800 to 1,836. `criteria.mjs` prints the masses' line
since this round; earlier rounds read it by hand.

What the table does not settle:

- **Whether H now reads as a point is the owner's call, on a GPU.** The crop shows the facets
  meeting where the hoop was. The lean changes the outline and not the pose, so H still sees
  the ring's lit back in full.
- **The capitals' south faces read 1.5 and 1.8 lower at H**, 19.14 and 20.34 from 20.61 and
  22.13, with the same floors. They clear their floors by 1.97 and 3.18. The capitals did not
  move, and the same model read up to 1.13 apart across two sessions: round 8's `x` set has
  the tall arch's east face at 21.00, and `y` has it at 22.13.
- **C's masks still hold thinly**, 5.63 apart from 5.43, for the reason the tall arch's
  section gives.
- **The laminate reads 34.5 here and 29.7 in round 8's session.** `main`'s renderer moved
  between the two, and both of this round's sets are on one tree; the criterion holds by 5.8
  and 6.3 in them.
- **H's near-black sits on its limit's anchor**, 98.91 % in both sets.

The escorts' pixels were not re-read in this round.

## §9's set on the accepted arch, 21 December

The owner accepted the leaning arch on 17 December
([§11](../../sorrowgate-arch-study.md), "Decision of 16 December"). This is the rest of §9's
evidence on it. Nothing in the arch, its materials, its light or a number changed: a reading
that fails is recorded here and put to the owner on Look Calls, not fixed.

Every frame is `main` at `226cb66b` with one commit over it, `eb4ba727`, which adds a
capture switch and draws nothing differently until it is thrown ("The escorts' pixels").
Each is the real client at 1920 × 1080 and device pixel ratio 1 with its HUD on, and all but
the control enter through Tutorial → briefing → Descend. The quartet is one fresh session a
frame at default settings; a section below says where a take holds several frames, seeds a
setting or enters another way. The renderer is SwiftShader in every JSON, so the frames guide
and none is offered for acceptance; no millisecond here is evidence. The store asks for High,
the default since #2175, and the prologue draws Low (`graphicsQuality.drawn`: "unavailable:
the world map is not lit yet"), so the prologue's passes are round 9's: `canvas`,
`split-copy`, `split`, and the lamp halo's four at L. The control's match draws High.

```sh
# a station, the study on; the off half dropped ?arch-study=1 (since #2265 it opens with ?arch-study=0)
VIEW_W=1920 VIEW_H=1080 SPAN_Z=45 SPAN_Y=290.95 SHOTS=C@30 TAG=q-C-on \
  node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
  --url 'http://localhost:5173/?arch-study=1' --out <dir> \
  --steps docs/screenshots/issue-1674/capture.mjs
# a palette: SETTINGS_JSON='{"palette":"deuteranopia"}'; reduced motion: REDUCED_MOTION=1
# the transit pair: SHOTS=H@635,H@655 TAG=q-T-on
# the other readings: MODE=switches|pools|escort|ember|control|return TAG=<tag> and
#   --steps docs/screenshots/issue-1683/section9.mjs, whose header has each mode's line
```

### The quartet at T+00:30, on and off

A pair's halves were retaken in turn until one of each read the same tick
(`q-<station>-tries.json` lists every take). Every frame's HUD clock reads T+00:30. Six hull
models stood in every session, between ticks 732 and 852, and none counted the array
fallback.

| Station | On | Off | Reading tick, both | Calls on / off | Triangles on / off | Near-black on / off |
| --- | --- | --- | --- | --- | --- | --- |
| H, the unmodified opening | `q-H-on-H-030s.png` | `q-H-off-H-030s.png` | 1812 | 54 / 49 | 126,781 / 124,151 | 98.90 % / 99.56 % |
| C, §9's pose of 3 December | `q-C-on-C-030s.png` | `q-C-off-C-030s.png` | 1812 | 34 / 29 | 107,273 / 104,643 | 96.46 % / 99.09 % |
| L | `q-L-on-L-030s.png` | `q-L-off-L-030s.png` | 1800 | 52 / 47 | 119,604 / 116,974 | 97.95 % / 98.24 % |
| S | `q-S-on-S-030s.png` | `q-S-off-S-030s.png` | 1812 | 54 / 49 | 126,781 / 124,151 | 99.03 % / 99.32 % |

The study is five calls and 2,630 triangles at every station: the landmark's four calls and
the sift's one, with 256 motes. `q-H-on-H-030s-windows.png` and `q-L-on-L-030s-windows.png`
draw §11's windows where they fell.

`node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 q` prints §11's
criteria on this set, and every one holds, as on round 9's `z-*`:

| §11 criterion | `q-*` |
| --- | --- |
| H, each pier window at least 5 over its floor window | +8.14 W, +8.94 E |
| H, the opening at least 5 under both piers | 8.88 under |
| H, no arch pixel outside a pool over the escorts' brightest lamp pixel | 61.10 against 178.20 |
| H, no arch window over the escorts' laminate mean | 28.01 against 35.00 |
| H, each capital's south face over its floor window | 18.88 against 17.18 W, 20.38 against 17.16 E |
| H, the capital, drum 1 and drum 0 at least 2 px tall over the floor, ten columns | 20–62, 13–17 and 13–18 rows |
| H, near-black at most 0.1 point over 98.9 % | 98.90 % |
| C, `structure_rib` and `stone_dark` masks at least 5 apart | 5.64 |
| C, near-black inside 95–97 % | 96.46 % |
| L, crown face and Descent wall windows at least 5 apart | 8.10 |

C's masks still hold thinly, and the west capital's face clears its floor by 1.70.

### The palettes and reduced motion

H and C with the study on, each its own session at T+00:30, seeded through `SETTINGS_JSON`;
each JSON's `settings` is the record the page held. The palette is in the frames: the contact
log's TRACKED reads orange in deuteranopia and protanopia and red in tritanopia and the
standard palette. Reduced motion is the browser's preference (`reducedMotion: true` in the
JSON).

| Setting | H | C | Reading tick H / C | C near-black | C lamp glass, lamps 0, 2, 3 |
| --- | --- | --- | --- | --- | --- |
| Deuteranopia | `q-H-deuteranopia-H-030s.png` | `q-C-deuteranopia-C-030s.png` | 1800 / 1812 | 96.46 % | 90.2, 80.6, 81.7 |
| Protanopia | `q-H-protanopia-H-030s.png` | `q-C-protanopia-C-030s.png` | 1800 / 1812 | 96.45 % | 90.2, 80.6, 81.7 |
| Tritanopia | `q-H-tritanopia-H-030s.png` | `q-C-tritanopia-C-030s.png` | 1824 / 1824 | 96.46 % | 90.2, 81.7, 82.9 |
| Reduced motion | `q-H-reduced-H-030s.png` | `q-C-reduced-C-030s.png` | 1800 / 1800 | 96.49 % | 90.2, 80.6, 80.7 |

The arch and the sift are the same in all eight: 54 calls at H and 34 at C, the landmark
2,630 triangles, 256 motes, and H's near-black 98.90 to 98.91 %. The glass is the brightest
pixel in a 28 px window round each lamp. Lamp 1's window reads 120 to 122 in these four C frames
and the pair's: that is its housing's rim, not its glass ("C's lamps and pools").

### The transit pair

Two sessions, the study on and off, run side by side on one server start, each at H's pose
re-applied at T+10:35 and T+10:55. The pose held in all four readings: focus (2550, 2553) on
the seabed, 2,600 m, 55°, 0°, so the ground change drove no focus clamp.

| Time | On | Off | Reading tick on / off | Landmark on | Lamps standing on | Calls on / off | Props on / off |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T+10:35 | `q-T-on-H-635s.png` | `q-T-off-H-635s.png` | 38112 / 38112 | intact, 2,630 triangles | 4 | 54 / 49 | 186 / 186 |
| T+10:55 | `q-T-on-H-655s.png` | `q-T-off-H-655s.png` | 39300 / 39300 | ruined, 732 triangles | 0 | 42 / 38 | 198 / 198 |

At 10:55 the ruin stands no lamp, the sift's 256 motes carry on and the cloud has settled
(0 motes). The props read 49,244 triangles before the change and 50,356 after it in both
halves.

### C's lamps and pools

§9 reads the lamp glass, the lit stone and the frame's dark fraction at C, on and off at one
tick. Three takes read them at the pose of 3 December:

- `q-C-on.json` and `q-C-off.json`, the pair at tick 1812.
- `q-C-switches.json`: one session from T+00:30, as it stands, with the pools off and with the
  glass dark through the study's switches, five frames a setting, the brightest glass kept
  (`q-C-switches-on.png`, `-pools-off.png`, `-glass-dark.png`).
- `q-C-pools.json`: the same three settings on one view held by reduced motion, with the
  particles off, the canvas and the mask written out. `node
  docs/screenshots/issue-1683/pools-read.mjs docs/screenshots/issue-1683 q-C-pools` reads
  them pixel by pixel.

| Reading at C | Lamp 0 | Lamp 1 | Lamp 2 | Lamp 3 |
| --- | --- | --- | --- | --- |
| The 28 px window as it stands (max luma, RGB) | 90.2 (113, 86, 65) | 124.9 (99, 130, 151) | 79.5 (100, 76, 54) | 83.3 (102, 80, 61) |
| With the pools off: the glass alone | 90.2 | 125.9 | 80.6 | 81.7 |
| With the glass dark: the stone alone | 66.2 (64, 66, 74) | 123.1 (98, 128, 149) | 51.1 (50, 51, 56) | 57.4 (54, 58, 62) |

Near-black reads 96.46 % with the study on and 99.09 % off, 96.53 % in the switches' session
and 96.50 % and 96.54 % with the pools off and the glass dark: inside C's 95–97 %, and the
pools and the glass move it by under 0.1 point. The frame's brightest pixel is an escort's
green navigation mark in both halves, luma 211.5 and RGB (151, 239, 117).

At lamps 0, 2 and 3 the stone under the dark glass reads 51 to 66, under the glass beside it
(80 to 90), under the ember's mean (79 to 82 at the first chimney as #1637 took it, and
a breath of 91 to 102 at §9's, below) and under the escorts' mark. #1637 read 36 to 48 there, before the refinement's
ceiling and bounce.

**Lamp 1 does not read that way, and it goes to the owner.** The pose of 3 December brings the
east pier's outer lamp into the frame, lit side on. Its window holds the rim of its own
housing, which the mask gives to `structure_rib` and the key light catches: blue-grey at 123
to 126 in every setting. `pools-read.mjs` on the held take:

| Read on `q-C-pools` | Value |
| --- | --- |
| Lamp glass, brightest pixel and mean, pools off | 98.0 (99, 98, 95) at lamp 1; 79.0 over 193 px |
| The most a pool adds to any one pixel | 10.1, on stone that then reads 29.9 |
| What a pool adds, mean over its pixels | 0.75 on `structure_rib`, 1.28 on `stone_dark`, 0.83 on `silt_drift` |
| Brightest pixel a pool adds 5 or more to | 67.2 on `structure_rib`, 53.5 on `stone_dark` |
| Brightest `stone_dark` pixel inside a pool | 59.4, and 59.4 with the pools off |
| Brightest `structure_rib` pixel inside a pool | 125.1 (100, 130, 151), and 125.1 with the pools off and with the glass dark |
| Brightest `structure_rib` pixel outside any pool | 164.1 (136, 170, 188), on the ring's shoulder |
| Arch pixels inside the pools over the glass's 98.0 | 58 of 29,576; a pool adds at most 3.4 to one of them |
| Brightest hull lamp pixel | 211.8 |

So what the pools light stays under everything §8 names: a pool adds at most 10 levels, and
no pixel it adds 5 or more to passes 67.2. But 58 `structure_rib` pixels inside the pools
read over the glass, up to 125: the rim of lamp 1's housing and the lit top of a rib's end
beside it. They read within 3.4 of that with the pools off, over lamp 1's glass (98) and the
ember's mean, and under the escorts' mark. §8's "the
brightest lit stone stays under its lamp" holds if lit stone is what a pool lights, as #1637
read it, and fails at lamp 1 if it is any arch pixel inside a pool's radius. Both stand lit in the accepted GPU frame too
([`gpu-lean-C-on-C-030s.png`](../issue-1637/gpu/arch-lean/gpu-lean-C-on-C-030s.png)). Which
reading stands went to Look Calls, and the owner held the first ("Not taken here").

§9 pairs L as well. `q-L-pools.json` is the held take there, and `pools-read.mjs … q-L-pools`
reads no arch pixel inside a pool over the glass: 0 of 5,409. The glass reads 70.0 to 73.9 in
its windows and the stone under the dark glass 33.1 to 59.7; a pool adds at most 7.8, and the
brightest hull lamp pixel is 185.7. L's lit stone stays under its lamps, the ember's mean and
the escorts. §9 also holds the pair to the 85–90 % darkness budget, and L reads 97.95 % on and
98.24 % off. That is not counted as a reading gone short: the baseline is over the band
before the study adds anything, as #1674 found, and §11 has read 85 % as a floor at every
station since 30 October.

### The escorts' pixels

§9: one escort's pixels at the same SIG must not change between the pair. The snow and the
sift lie over the hulls and differ between sessions, so the pair is read without them.
`eb4ba727` adds `__perspectiveParticles(false)`, a development-only switch that hides every
`Points` cloud for a frame's passes and changes nothing else. Each take is a station at
T+00:30 with reduced motion, which holds the sway. C has two with the study on and two with it
off (`q-E-on`, `q-E-on2`, `q-E-off`, `q-E-off2`, each a `-conn.png`, a `-mask.png` and a JSON;
`q-E-on.png` and `q-E-off.png` are the first takes with their HUD). H, where §11's "H, order"
asks it, and L, §9's other pair, have theirs as `q-E-H-*` and `q-E-L-*`.

`node docs/screenshots/issue-1683/escort-diff.mjs docs/screenshots/issue-1683 q-E-on q-E-off
q-E-off2 q-E-on2` compares the pixels the mask gives a hull in both takes, and the same line
with `q-E-H-…` or `q-E-L-…` reads the other stations. The mask codes a contact's model as it
does an own hull's, so the hull pixels below count the contacts in the frame too: none at C,
2,631 at H and 12,700 at L. Every own hull is at the same SIG in both halves, a Light Scout
at 6 and a Harvester at 18, and 0.00 m from itself; a contact's SIG is not the client's to
read. Each pair's halves read tick 1812. `q-E-L-on2` is the first L take, at tick 1824,
renamed when the retake landed on 1812: its JSON's tag and file names were rewritten to
match, and nothing else.

| Pair | Hull pixels | Changed | By more than 2 | Largest change, of 255 | Inner pixels changed |
| --- | --- | --- | --- | --- | --- |
| C, on against off | 10,272 | 140 | 0 | 2 | 0 of 6,604 |
| C, off against off again | 10,272 | 0 | 0 | 0 | 0 |
| C, on against on again | 10,272 | 0 | 0 | 0 | 0 |
| H, on against off | 4,325 | 32 | 0 | 1 | 0 of 1,971 |
| H, off against off again | 4,325 | 0 | 0 | 0 | 0 |
| L, on against off | 28,454 | 240 | 38 | 27 | 1 of 22,574 |
| L, off against off again | 28,454 | 0 | 0 | 0 | 0 |
| L, on against on again | 28,454 | 0 | 0 | 0 | 0 |

**This goes to the owner too.** Two takes of one half are identical, so the changed pixels
are the study's. At C: Every one is within two pixels of a hull's edge, and no pixel further in changes; no mask
pixel moves. `q-E-changed.png` draws them in red: 65 on the scout the frame's left edge cuts,
72 on the next and 3 on the nearest. The ground behind those hulls is not the same in the
two halves: in the first's box it differs by 2.66 levels on average and 25 at most, in the
next's by 0.52 and 2, and in the nearest's by 0.12 and 1, the order the changed shares fall
in (4.7 %, 1.8 % and 0.06 % of each hull). So the reading is consistent with an edge pixel
mixing the hull with the ground behind it.

At H 20 are on the four scouts under the arch, each by one level, and 12 more, also by one,
are on the three contacts' hulls at the frame's right (`q-E-H-changed.png`); the two
Harvesters do not change. L is the larger reading. Its 240 are on the four scouts, and neither the
Harvesters nor the contact at the frame's centre changes. The two scouts that stand in front of the piers carry the 38 pixels
over 2 levels, 22 on the west one up to 27 and 16 on the east one up to 8, where the pier's
lit stone stands behind a hull 13 px tall (`q-E-L-changed.png`). One pixel counts as inner:
on the nearer of the two middle scouts, by one level. By §9's and §11's words the pixels changed at all three stations;
whether an edge's blend counts went to Look Calls, and the owner held that it does not ("Not
taken here").

### The ember

A vent ember's mean breath, as #1637 read it: C's dolly and yaw over the mouth of the probe's
first standing chimney, the West Approach vent at (208, 2184, 1,415 m), the brightest warm
pixel round the mouth on twelve sonar buckets from T+00:30, and their mean. It is #1637's
chimney, kept so the mean compares with its 83.2. §9's is the West Approach's nearest to the
arch, which the probe did not name on that day: "The ember at §9's chimney" below reads it.

| Station | Window | Twelve reads | Mean |
| --- | --- | --- | --- |
| #1637's: C's pitch of that day, 35° (`q-ember-35.png`) | 60 px | 63.8 to 111.7 | 81.9 |
| C's pitch since 3 December, 15° (`q-ember.png`) | 120 px | 64.7 to 109.7 | 79.4 |

At the first station #1637 read 83.2. At 15° the embers climb the frame from the mouth, the
first about 50 px over it, so that pose is read in a wider window. At H the brightest arch
pixel outside a pool is 61.10, under both.

### The ember at §9's chimney

§9 reads the ember "on the West Approach's nearest chimney"
([#2211](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2211)). The probe now
lists every standing chimney's mouth (`ventPlumeSites`), and `MODE=ember` picks the one
inside the West Approach's outline nearest the arch's anchor, (2550, 2125). Three stand on
Sorrowgate, all in the West Approach:

| Chimney's mouth | To the arch's anchor | Read |
| --- | --- | --- |
| (208, 2184, 1,415 m) | 2,343 m | The probe's first: #1637's and the table above |
| (399, 2293, 1,395 m) | 2,158 m | Not read |
| (703, 2288, 1,472 m) | 1,854 m | §9's, below |

Taken on 21 December on this change's tree, which draws nothing differently: the same
windows, a still frame at T+00:30 and then twelve buckets, two sessions a station, on
SwiftShader.
`EMBER_SITE=first` re-reads the first chimney as the control.

```sh
VIEW_W=1920 VIEW_H=1080 MODE=ember TAG=q-ember-nearest \
  node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
  --url 'http://localhost:5173/?arch-study=1' --out <dir> \
  --steps docs/screenshots/issue-1683/section9.mjs
# the pose #1637 read: EMBER_PITCH=35; the first chimney: EMBER_SITE=first
```

Each take holds two means. "As #1637 took it" is the brightest warm pixel in the window,
whatever it is. The stack lights a few pixels of its own at its mouth, and that light does
not breathe, though an ember can pass over it: with every `Points` cloud off, one to six
warm pixels in the window read 51 to 99, 98.9 at §9's chimney, and the ground round them
under 40. "The breath" leaves those pixels and the two round each out of the read (`still`
in each JSON lists them). The lit spot shifts by up to 2 px between the still frame and the
reads, which is what the two cover.

| Take | Window | As #1637 took it: reads, mean | The breath: reads, mean |
| --- | --- | --- | --- |
| §9's chimney, 15° (`q-ember-nearest.png`) | 120 px | 93.7 to 139.6, 108.4 | 71.1 to 139.6, 102.0 |
| The same, second take (`q-ember-nearest-2.json`) | 120 px | 78.4 to 139.6, 106.7 | 71.1 to 139.6, 97.9 |
| §9's chimney, 35° (`q-ember-nearest-35.png`) | 60 px | 85.4 to 131.9, 103.8 | 65.3 to 131.9, 90.6 |
| The same, second take (`q-ember-nearest-35-2.json`) | 60 px | 85.4 to 131.9, 102.7 | 65.3 to 131.9, 92.8 |
| The first chimney, 15° (`q-ember-first-2.json`) | 120 px | 64.7 to 107.2, 85.3 | 64.7 to 107.2, 83.6 |
| The first chimney, 35° (`q-ember-first-35-2.json`) | 60 px | 55.3 to 111.7, 85.5 | 35.0 to 109.4, 74.3 |

Which mean is §9's is a choice of method, taken here as the breath: §9 says "mean breath",
and the stack's own light holds one value. The other column is kept beside it, since
it is how the three readings on record were taken. At §9's chimney the breath reads 91 to
102, against 74 to 84 at the first. The first chimney's 74.3 at 35° is a low bound: the
patch left out also hides an ember crossing the mouth, where the warm read runs 55.3 to
111.7, and two of its reads, 35.0 and 37.0, are ground. Every breath read at §9's chimney
is 17 px or more from a still pixel. The first chimney's means as #1637 took them, 85.3 and
85.5, sit 4 to 6 over the 79.4 and 81.9 recorded on this day; a control pair taken before the
still frame was added, and not kept, read 86.4 and 80.7.

Everything §8 and §11 hold under the ember stays under it, by either mean. C's lit stone
under the dark glass reads 51 to 66 and L's 33 to 60, and H's brightest arch pixel outside a
pool 61.10, against a lowest mean of 74.3 here. The rim of lamp 1's housing, 125, is over
every mean, as it was over the first chimney's, and the owner held on 21 December that it is
not the pool's. The glass at C's lamps 0, 2 and 3 reads 80 to 90, which §8 holds under the
ember as an emissive level and not as a pixel: it is under §9's chimney's breath at 15° and
level with it at 35° (90.2 against 90.6). No call goes to the owner, and §9 asks for no
ember on the named GPU.

### The control and the return

The standard `ventfront-divide` match at home, read at T+01:00, twice with the flag and
twice without (`q-control-on.png`, `q-control-off.png` and the second takes, each with its
JSON):

| Take | Tick | Look, quality drawn | Landmarks, sift, cloud | Textures | Props | Calls | Triangles |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Flag on | 3648 | standard, High | 0, 0, 0 | 38 | 430 | 105 | 226,322 |
| Flag off | 3624 | standard, High | 0, 0, 0 | 38 | 430 | 106 | 227,450 |
| Flag on, again | 3648 | standard, High | 0, 0, 0 | 38 | 430 | 106 | 227,450 |
| Flag off, again | 3612 | standard, High | 0, 0, 0 | 38 | 430 | 107 | 228,482 |

Nothing of the study stands with the flag on. Calls and triangles spread by two calls and
2,160 triangles across the four sessions, the flag's two takes inside the spread.

The return (`q-return.json`): the tutorial with the flag on (landmark 1, sift 256, 18
textures; `q-return-tutorial.png`), left through the Esc menu's "Return to port", then Solo
game and Descend in the same page (`q-return-setup.png`, `q-return-solo.png`). The solo
match is The Ventfront Divide at High: look `standard`, landmark 0, sift 0, cloud 0, and the
control's 38 textures and 430 props. The template cache itself is not in the probe, as #1637
noted.

### The clips, on a software rasteriser

§9's clips on the leaning arch, each from
[`gpu.mjs`](../issue-1674/gpu.mjs) with `MODE=clip` and `RECORD_VIDEO`, and again with
`REDUCED_MOTION=1`. SwiftShader draws 1.5 to 2 frames a second at 1920 × 1080 and the
recording is Playwright's screencast, so each `q-clip-*.mp4` shows the sequence and its
timing and not the motion: no surface, sway or mote can be judged on them. The real-time
clips are in the next section. Each `q-clip-*.json` holds the ticks and
the probe at its end, as its run wrote it: `frame` names the driver's end frame in the
container, which is not kept. The two H pairs ran side by side on one server start.

| Clip | File | Ticks | What its JSON records |
| --- | --- | --- | --- |
| C, no input | `q-clip-C-still.mp4` | 1524–2292 | Sway on, 256 motes, the intact arch |
| The same, reduced motion | `q-clip-C-still-reduced.mp4` | 1656–2376 | Sway held |
| C, one escort's move and Stop | `q-clip-C-move.mp4` | 1440–2520 | Held to 1716, the order at 1956, 107.2 m run, depth 1,450 to 1,470 m, no drift after |
| The same, reduced motion | `q-clip-C-move-reduced.mp4` | 1356–2436 | 108.7 m, depth 1,450 to 1,470 m |
| H, 10:38 to 10:56 | `q-clip-H-change.mp4` | 38316–39396 | The ruin arrived at 38388, T+10:39.8, and the sequence began on that tick |
| The same, reduced motion | `q-clip-H-change-reduced.mp4` | 38304–39396 | The ruin arrived at 38388; no sequence ran |
| H, reload after 10:40 | `q-clip-H-reload.mp4` | 38664–40056 | Reload at 38784; first landmark frame 39516, the ruin; 18 frames, none intact, collapsing or with a cloud |
| The same, reduced motion | `q-clip-H-reload-reduced.mp4` | 38676–40092 | Reload at 38796; first landmark frame 39528, the ruin; 18 frames, the same |

Three things the move clip found:

- **The order at C had to change.** `gpu.mjs` right-clicked 800 px east of the escort. At
  the pose of 3 December the escort stands at about (818, 755), so that point is inside the
  "In the water" panel, which `q-C-on-C-030s.png` shows from x 1568. A first take, not kept,
  moved no hull. The order is now 420 px west and 40 up, on the court.
- **C's focus is 150 m over the escorts.** An order given with the focus raised lands on the
  focus plane (#1132). `q-clip-C-move-1300.json` is the take at C as §9 poses it: the escort
  rose 118.8 m, to 1,331 m, and the module's no-dive assert failed. So the move is filmed
  from C with the focus at the escorts' 1,450 m; the pull request's Options has the call. The
  hull then follows the floor down 20 m, to 1,470 m.
- **Stop is not shown here.** The order runs about 109 m and SwiftShader's key lands after
  the hull arrives, which both logs warn of, as #1674's header said a software run would. On
  a GPU the module presses Stop at 70 m (`order.runM` in the JSON); that form has run on no
  GPU yet. After the move the orders panel still reads the flight at SIG 6 of 20.

`clip-lean-H-to-S.mp4` is the camera pulling out from H to S
([`clip.mjs`](clip.mjs) with `TO=2500,2000,6500,55,seabed`): 120 poses drawn in 56 s and
played at eight times their speed, with the last frame held 1.5 s.

### The clips, on the GTX 1070

The same clips in real time, on `main` at `d546d6aa`, in headed Edge at 1920 × 1080 and
ratio 1 (`ANGLE (NVIDIA, NVIDIA GeForce GTX 1070 …)`), on 21 December from 20:28 to 21:27.
[`gpu-clips/run.sh`](gpu-clips/run.sh) films the display lossless at 60 frames a second and
[`gpu-clips/cut.mjs`](gpu-clips/cut.mjs) cuts each hold, H.264 at CRF 16. Every kept drive
exited 0 with no console error, and the page held 16.67 ms a frame at the end of every hold.

```sh
bash docs/screenshots/issue-1683/gpu-clips/run.sh   # every clip, about 55 minutes
node docs/screenshots/issue-1683/gpu-clips/cut.mjs
```

| Clip, in `gpu-clips/` | Ticks | What it records |
| --- | --- | --- |
| `gpu-clip-H-to-L.mp4` | 732–864 | H down to L in 2.0 s, held 2 s at each end |
| `gpu-clip-H-to-S.mp4` | 720–840 | H out to S in 2.0 s, held the same |
| `gpu-clip-H-to-S-slow.mp4` | 756–1236 | The same pull-out in 8.0 s, `STEPS=480` |
| `gpu-clip-C-still-r0.mp4` | 1128–1848 | C, no input: the sift, the sway and the lamps |
| `gpu-clip-C-still-r1.mp4` | 1116–1836 | Reduced motion: the sway held |
| `gpu-clip-C-move-r0.mp4` | 1140–1884 | The order at 1428, Stop at 1500 after 128 m of 210, at 1,450 m throughout, two wake bubbles, no drift after |
| `gpu-clip-C-move-r1.mp4` | 1140–1896 | Reduced motion: the same, settled at 130 m |
| `gpu-clip-H-change-r0.mp4` | 38280–39360 | The ruin arrived at 38388, T+10:39.8, and the sequence began on that tick |
| `gpu-clip-H-change-r1.mp4` | 38280–39360 | Reduced motion: the ruin at 38388, no sequence |
| `gpu-clip-H-reload-r0.mp4` | 38640–39372 | Reload at 38640; first landmark frame 38880, the ruin; 479 frames, none intact, collapsing or with a cloud |
| `gpu-clip-H-reload-r1.mp4` | 38640–39384 | Reduced motion: first landmark frame 38892, the ruin; 480 frames, the same |

- **They are filmed off the screen, not by `RECORD_VIDEO`,** which #1637's commands name for
  the two moving ones: Playwright's screencast is 25 frames a second at about 1 Mbit/s, and a
  shimmer cannot be told from its smear. The 8 s pull-out is extra, for the same reason.
- **The move order moved.** The first take, not kept, ordered the escort onto the court floor
  as the software clip had. It followed the floor from 1,450 down to 1,470 m, and for a third of
  a second the orders panel read "An escort dived" and "silence owed · 1s", which §9's "no dive"
  does not allow and two frames a second had not shown. An order within 100 m of the floor
  follows it, and the court's floor is 1,500 m south of z 2,250 and 1,600 m north. The order now
  lands north of that line, and the hull holds its depth.
  [`gpu.mjs`](../issue-1674/gpu.mjs) has it as the default; `ORDER_DY=-40 RUN_M=70` is the
  software clip's.
- **No other window is in a cut.** The display is filmed, so `cut.mjs` refuses a cut in which any
  frame lacks the HUD's top rule or has a taskbar over its foot. H-reload has no HUD while it
  joins, and was read by eye, a frame every half second.

## Not taken here

Taken on 21 December, above: the transit pair, the palettes, reduced motion, the
`ventfront-divide` control and the return, C's and L's pool and lamp readings and their
pairs, the escorts' pixels with the particles off at C, H and L, the ember's breath at the
chimney #1637 read and at §9's own, and §9's clips as sequence records.

The owner answered the three calls the same day ([§11](../../sorrowgate-arch-study.md),
"Decision of 21 December"): the drift lines at S hold, lamp 1's reading holds, since lit
stone is what a pool lights, and the escorts' reading holds, since an edge's blend is not the
hull changing. §8 and §9 now say so. No round is reopened.

The two items this section still owed are taken. The clips are above, "The clips, on the GTX 1070", and on
them the owner called S's shimmer on 21 December: no surface shimmers, and it holds
([#1683](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1683#issuecomment-7927869333)).
The ember at §9's own chimney is above too, "The ember at §9's chimney".

## Related

- [The arch study's brief](../../sorrowgate-arch-study.md)
- [#1674's §9 evidence](../issue-1674/README.md)
- [The study's first evidence](../issue-1637/README.md)
