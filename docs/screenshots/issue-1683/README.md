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
study is on with `?arch-study=1` and off without it. Each was taken by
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

## Not taken here

§11 asks for §9's whole set on the accepted arch. These are left:

- An escort's pixels unchanged with the study on. At C's matched tick 1800 (`r-C-*` at
  `8b774ba3`) the escorts' laminate mean reads 31.12 on and 31.10 off, but pixels differ
  everywhere by up to 115 levels, in boxes with and without an escort, because the snow and
  the sift move between the two sessions' frames. A per-pixel reading needs a render without
  the particles.
- A vent ember's mean breath at this branch: #1637 read it at 83, and the refinement does not
  touch the embers.
- No drift line reading as a chart mark at S, which is the owner's look, and no surface
  shimmering in motion.
- The transit pair, the palettes and the `ventfront-divide` control.
- §9's motion clips on the tall arch: C's two clips at its pose of 3 December, H's from 10:38
  to 10:56, the reload after 10:40, and each with reduced motion.
  [#1674's clips](../issue-1674/README.md#clips) were filmed at `710ba338` on 30 October and
  show the 150 m arch; `clip-tall-H-to-L.mp4` and `clip-lean-H-to-L.mp4` are the loop's
  moving-camera clips, not §9's.
- C's pool and lamp readings at its new pose, and the pair with the study off there.

## Related

- [The arch study's brief](../../sorrowgate-arch-study.md)
- [#1674's §9 evidence](../issue-1674/README.md)
- [The study's first evidence](../issue-1637/README.md)
