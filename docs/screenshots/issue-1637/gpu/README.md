# Issue #1637: the one GPU run

Every run owed to
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on
3 December 2026 on the named GPU: a GTX 1070 (driver 581.63) through ANGLE and Direct3D 11,
headed Edge, 1920 × 1080 at device pixel ratio 1, unpaced. The tree is `main` at `1429ebf0`.
Every `readings.json` names its renderer. Gate 6 reads the queued figure against High's
8 ms ([graphics-standards.md](../../../graphics-standards.md)).

What a reading settles is below. What a look settles is the owner's, and the frames for it
are listed last.

## Gate 6

Every High camera of every run is inside the 8 ms, queued. The worst is 4.82 ms.

| Run, owed by | Module | High, queued ms: home, close, low, survey |
| --- | --- | --- |
| [crater-r1](crater-r1/readings.json), [r2](crater-r2/readings.json): #1904, #2017, #1892 | `issue-1891/frames.mjs` | 3.83, 3.99, 3.10, 3.19; 3.91, 3.93, 3.10, 3.12 |
| [school](school/readings.json): #1856 | `issue-1837/frames.mjs` | 4.13, 3.95, 3.14, 3.12, and the garden 3.11 |
| [life-1801](life-1801/readings.json): #1939 | `issue-1801/frames.mjs`, `QUEUE_STEPS=24000` | 3.77, 3.83, 2.98, 3.14 |
| [fleet4-r1](fleet4-r1/readings.json), [r2](fleet4-r2/readings.json): #1928, four beams | `issue-1928/frames.mjs` | 3.91, 3.98, 3.13, 3.10; 3.88, 3.99, 3.10, 3.12 |
| [vent](vent/readings.json): #1908, Ventfront Divide | `issue-1853/frames.mjs` | 3.04, 2.95 at the low camera, 3.51 at survey, 2.23 at the field |
| [cast](cast/readings.json): #1888 | `issue-1836/frames.mjs` | 3.14 at the cast edge, 3.12 with the cast off |

The first `life-1801` run stopped at Home: its default load of 12,000 steps (3.65 ms) ran
out before the unqueued frame (4.43 ms). The kept run doubles it.

The 20.98 ms unqueued frame #1928 read once at Survey did not come back. The four-beam
fleet's worst unqueued frame at Survey is 5.03 ms and 5.50 ms.

## Six beams, and what the cast passes cost

`fleet6-r1` and `fleet6-r2` stage [#1928's fleet](../../issue-1928/staging.patch) and take each
High camera twice on one page, `OPEN=1`: with the cast drawn and handed to no reader.
`frames.mjs` now also records `connMs`, the conn view's CPU time.

| Camera | Queued ms, cast and open, r1 / r2 | CPU ms, cast and open, r1 / r2 |
| --- | --- | --- |
| Home | 4.33, 4.23 / 4.41, 4.19 | 8.44, 8.23 / 8.65, 8.64 |
| Close | 4.57, 4.59 / 4.60, 4.46 | 8.80, 8.61 / 8.43, 8.56 |
| Low | 3.30, 3.23 / 3.27, 3.23 | 7.67, 7.52 / 7.72, 7.79 |
| Survey | 3.31, 3.52 / 3.37, 3.29 | 8.39, 8.28 / 8.51, 8.63 |
| Shadow | 4.81, 4.75 / 4.82, 4.73 | 8.50, 8.14 / 8.43, 8.20 |

The six passes cost at most 0.22 ms queued, and their CPU difference is inside the run
noise. High's frame costs the page 7.5 to 8.8 ms of CPU against Low's 0.5 to 1.3 ms, and
that cost is not the cast's. Low also read single frames of 390 to 555 ms of CPU at Close,
Survey and Shadow, right after the tripod jumped the camera. #2087 filed both.

## The fleet6 rerun, 13 December

Pull request #2099 owed it for #2087. `fleet6-r3` and `fleet6-r4` are the same drive at
`b844851b`, on the same GPU and Edge. Only `readings.json` is kept.

| Camera | Queued ms, cast and open, r3 / r4 | CPU ms, cast and open, r3 / r4 |
| --- | --- | --- |
| Home | 4.06, 3.95 / 4.03, 4.03 | 4.51, 4.41 / 4.69, 4.17 |
| Close | 4.24, 4.21 / 4.30, 4.21 | 4.45, 4.29 / 4.48, 4.39 |
| Low | 3.01, 2.99 / 3.01, 2.99 | 3.63, 3.57 / 3.67, 3.60 |
| Survey | 3.19, 3.15 / 3.16, 3.18 | 4.55, 4.27 / 4.49, 4.16 |
| Shadow | 4.58, 4.49 / 4.58, 4.51 | 4.19, 4.01 / 4.31, 4.03 |

- **High's CPU halved.** It reads 3.6 to 4.7 ms a frame, against 7.5 to 8.8 on 3 December.
- **Gate 6 still holds.** The worst queued High camera is 4.58 ms.
- **Low's stall after a jump is unchanged.** Its worst frame at Close, Survey and Shadow is
  323 to 648 ms. Home and the low camera read at most 2 ms.
- **High now stalls after a jump too.** Its worst frame reads 51 to 205 ms at Close and
  Shadow in both runs, and 104 ms once at Home. On 3 December no High frame passed 35.1 ms.

Three control drives, the same module on today's desktop, place the High stall at #2099:

| Tree | High CPU ms | Worst High frame, ms |
| --- | --- | --- |
| [`1429ebf0`](fleet6-at-1429ebf0/readings.json), the first run's | 7.8 to 8.9 | 23.8 |
| [`71f741ab`](fleet6-at-71f741ab/readings.json), `main` before #2099 | 7.8 to 9.0 | 19.0 |
| [`bdd29088`](fleet6-at-bdd29088/readings.json), #2099's merge | 3.5 to 4.5 | 156.6 |

The first control reproduces 3 December's readings, so the desktop has not moved.

The two #2033 frame sets below were taken the same day at `b844851b`, headed Edge at
1440 × 900. Their `readings.json` says `timing` where the software set says `software`:
the GPU drew them.

## The held run, 15 December

Pull request #2165 owed it for #2087 and #2150. [`fleet6-hold`](fleet6-hold/readings.json) is
the fleet drive at `fc87d781` with `HOLD=1 OPEN=1`: besides each camera's jump, it reads two
still windows, one around the screenshot and one around the queued load going off, kept as
`held`. [`fleet6-noqueue-r1`](fleet6-noqueue-r1/readings.json) and
[`r2`](fleet6-noqueue-r2/readings.json) take Low's five cameras again with `HOLD=1 QUEUE=0`,
with no queued load at all. [`fleet6-trace-low`](fleet6-trace-low/readings.json) and
[`fleet6-trace-high`](fleet6-trace-high/readings.json) add Chrome traces, which slow the page,
so their times are not readings. Same GPU and Edge. Only `readings.json` is kept.

| Window, worst frame ms | Low, queued | Low, no load, r1 / r2 | High, queued |
| --- | --- | --- | --- |
| The jump | 3.6 to 5.9; 99.8 at Close, 358.1 at Low | 3.8 to 10.6 / 4.1 to 7.1 | 6.7 to 13.6 |
| The screenshot | 4.5 to 7.6; 113.4 at Close, 121.6 at Shadow | 3.9 to 4.5 / 3.6 to 5.9 | 7.6 to 11.9 |
| The queued load going off | 372.0 to 613.0 | none drawn | 27.5 to 106.0 |

- **Every stall #2087 and #2150 read was the queued load going off.** Low reads 372 to
  613 ms there, where #2087 read 323 to 648 ms after a jump; High reads 27.5 to 106 ms, where
  #2150 read 51 to 205 ms. The drive aimed the next camera straight after it, so the next
  jump carried it.
- **Without the load nothing stalls.** Low's ten jumps read at most 10.6 ms and its ten
  screenshots at most 5.9 ms, so the four Low stalls in the queued run were the load's too.
  High's ten jumps read at most 13.6 ms even with it.
- **No player draws that load.** It is gate 6's measuring aid, in development builds only
  (`packages/frontend/src/game/gpuQueueLoad.ts`).
- **The GPU falls behind the page while the load is drawn.** A held window waits for 240 GPU
  timer readings. With the load in the run, Low's windows took up to 9,295 frames to collect
  them; without it, at most 662. That backlog is what drains when the load goes off. It fits
  #2150's date: #2099 halved High's CPU, so the page began to outrun the GPU there too.
- **A window after the load goes off does not absorb the backlog.** Each queue-off window
  above held 240 timed frames, and 2 of Low's 4 later jumps and 2 of its 4 later screenshots
  still stalled, 99.8 to 358.1 ms. So `frames.mjs`, `capture.mjs` and `two-seat.mjs` take
  every queued reading after every unqueued one (#2168), which replaced #2167's window. The
  arch drives under issue-1683 and issue-1674 run against the mission clock and keep a
  window after the load goes off.
- **The capture drive's committed readings carry the drain too.** In the 59 GPU runs of
  `tools/render-stack/capture.mjs` under #1027, #1083, #1103, #1459, #1463 and #1800, 161 of
  177 stations after the first read a worst frame over 50 ms, up to 1,018 ms, against 1 of 59
  first stations. Their GPU times do not show it: a later station's worst GPU frame reads at
  most 19.1 ms, a first station's 24.9 ms.

## The runs of 16 December

Every run owed since the held run, at `394aa4ed`: the same GPU, headed Edge, no console
error. The arch's command names Chrome; Edge drew the earlier arch frames, so it drew these.

**The stall is gone (#2169).** [`fleet6-last`](fleet6-last/readings.json) is the held fleet
drive with every queued reading taken last.

| Window, worst frame ms | Low | High |
| --- | --- | --- |
| The jump | 4.2 to 6.2 | 8.0 to 14.8 |
| The screenshot | 3.5 to 7.4 | 8.5 to 12.5 |
| The queued load going off, once, at the end | not taken | 47.4 |

No window passes 50 ms. On 15 December four of Low's read 99.8 to 358.1 ms.

**Gate 6 holds with the offset reads (#2166).** With six beams, High reads 4.05, 4.25, 2.97,
3.16 and 4.55 ms queued at Home, Close, Low, Survey and Shadow. With four beams it reads
3.71, 3.80, 2.93 and 3.08 at the first four ([readings](../../issue-1888/gpu/readings.json)),
and 3.15 at the cast edge against 3.13 with the cast off. #2050 read 3.14 and 3.12 there, so
the offset adds no measurable time.

**The leaning arch (#2170).** [`arch-lean`](arch-lean) holds H, C, L and S, each read at
tick 1,800. `node docs/screenshots/issue-1683/criteria.mjs
docs/screenshots/issue-1637/gpu/arch-lean gpu-lean` prints §11's criteria: every one holds,
as on round 9's software frames. C's two masks hold by 0.64.

| For the owner's eye | Frames | What to judge |
| --- | --- | --- |
| #2151, #2157 and #2160: the Knights | [Before and after](../../issue-2158/alloy/gpu/knights/hulls-before-after-x2.png), [450 m](../../issue-2158/alloy/gpu/knights/hulls.png), [Close](../../issue-2158/alloy/gpu/knights/close.png), [clip](../../issue-2158/alloy/gpu/knights/clip-home-to-hulls.mp4) | Whether the hulls read as pale alloy. A Harvester works beside the Responsory, and its violet work light falls on that hull |
| #2158 and #2160: every navy | [Consortium](../../issue-2158/grey/gpu/bathyarch-close.png), [Knights](../../issue-2158/grey/gpu/hadron-close.png), [Directorate](../../issue-2158/grey/gpu/directorate-close.png), [Commune](../../issue-2158/grey/gpu/pelagia-close.png), and [High](../../issue-2158/grey/gpu-high/bathyarch-close.png) | Grey plate in 0.45 of the ink, pale finishes at 1.5 times the register |
| #1888, #2166 | [Edge](../../issue-1888/gpu/16-high-cast-edge.png), [before and after](../../issue-1888/gpu/edge-before-after-x2.png), [the face](../../issue-1888/gpu/face-before-after-x3.png), [swing](../../issue-1888/gpu/clip-cast-swing.mp4) | The grain at the edge and on the mesa's face, and whether it crawls |
| #1683, #2170 | [H](arch-lean/gpu-lean-H-on-H-030s.png), [C](arch-lean/gpu-lean-C-on-C-030s.png), [L](arch-lean/gpu-lean-L-on-L-030s.png), [S](arch-lean/gpu-lean-S-on-S-030s.png), [before and after at H](arch-lean/H-tall-lean-x3.png) | Whether H reads as a point. Rounds 10 and 11 wait on this |

**Called on 17 December.** On Look Calls the owner accepted all four: the Knights as pale
alloy, the recolour in every navy at both qualities, the cast edge as grain, and the leaning
arch as it stands, with no further round. Moving their numbers to SPEC is
[#2154](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2154)'s.

Pull requests #2157 and #2160 asked for eight captures of one tree. Four were taken:
`issue-2158/grey/capture.mjs` takes `issue-2151/capture.mjs`'s cameras and two more, so its
four navies answer for both, and one Knights capture serves both.

## The two-seat study and the cap

[`two-seat.mjs`](../two-seat.mjs) seats two clients in `?seats=2` and reads seat A on the GPU
([readings](two-seat/readings.json)). Every High camera is under the 950,000 cap
([free-water-slice.md](../../../free-water-slice.md) §9). The most is 885,205 triangles at
Survey, with six beams. The worst queued time is 4.55 ms, at Close.

## The tall arch

[`issue-1683/gpu.mjs`](../../issue-1683/gpu.mjs), the study on, twice: H 0.72 and 0.73 ms,
L 1.11 and 1.08, S 0.75 and 0.77, C 0.94 and 0.94
([r1](arch-gpu-r1/gpu-dpr1-r1.json), [r2](arch-gpu-r2/gpu-dpr1-r2.json)). H and L
match the 150 m arch's readings of 31 October, so the tall arch adds no measurable time.

## For the owner's eye

| Owed by | Frames | What to judge |
| --- | --- | --- |
| #1856 | [Close](school/07-high-close.png), [clip](school/clip.mp4) | Whether a body of the school reads as a silhouette against the vent |
| #1908 | [Low camera](vent/08-high-close.png), [field](vent/07-high-field.png) | Keep the `vent` family's strength, or turn it down. The near stacks merge into one bank; the far ones keep their pools |
| #1888 | [Edge](cast/16-high-cast-edge.png), [open](cast/17-high-cast-open.png), [crop](cast/16-high-cast-edge-crop.png) | The teeth hold on the GPU: about five across the pool. The cast cuts 73,672 pixels by 8 or more of 255, at most 170, and brightens none |
| #1939 | [Close](life/01-close.png), [Home](life/02-home.png), [deep Close](deep-body/01-high-close.png), [deep Home](deep-body/02-high-home.png), [clip](life/clip-home-to-close.mp4) | The lanterns over the fry, the far bloom, and whether the six comb jellies tell depth from Home |
| #1925 | [Corvette](blades-corvette/04-near-port.png), [Spinner](blades-spinner/04-near-port.png), [Lure](blades-lure/04-near-port.png), [Submersible](blades-abyssal-submersible/04-near-port.png), each with `05-near-bow.png` | Whether each of the three wants a blade row, beside the accepted Corvette |
| #1683 | [H](arch-H/gpu-H-on-H-030s.png), [C](arch-C/gpu-C-on-C-030s.png), [L](arch-L/gpu-L-on-L-030s.png), [S](arch-S/gpu-S-on-S-030s.png) | The tall arch's look at §9's stations, T+00:30 |
| #1928 | [Shadow](turret/01-high-turret-shadow.png), [open](turret/02-high-turret-open.png), [what it removes](turret/03-cast-removes-light.png) | A hull and lit ground in a structure's shadow |
| #2033, #2142 | [Home](../../issue-2033/gpu/branch/home.png), [close](../../issue-2033/gpu/branch/close.png), [survey](../../issue-2033/gpu/branch/survey.png), [hulls](../../issue-2033/gpu/branch/hulls.png), [clip](../../issue-2033/gpu/branch/clip-home-to-hulls.mp4) | The Knights' pale-alloy body on a Clarion, a Herald and a Responsory, at Ventfront Divide |
| #2033, #2144 | [Home](../../issue-2033/gpu/corvette-pelagia/home.png), [close](../../issue-2033/gpu/corvette-pelagia/close.png), [survey](../../issue-2033/gpu/corvette-pelagia/survey.png), [hulls](../../issue-2033/gpu/corvette-pelagia/hulls.png), [clip](../../issue-2033/gpu/corvette-pelagia/clip-home-to-hulls.mp4) | The Commune Corvette's seeds in membrane, two hulls from 450 m |

The blade frames stage the three hulls with [their patch](../../issue-1925/staging.patch) and
take them with `HULL=<name>` on `tools/hull-models/blender/frames.mjs`. The structure's
shadow needed a smaller caster than the Bastion: drawn 128 m tall, it stands almost to the
surface in the study, so no beam passes it. [staging-turret.patch](../staging-turret.patch)
stands a Sentinel Turret in a Cruiser's bow beam, with a Corvette behind it at 540 m. The
pair is `issue-1928/frames.mjs` with `OPEN=1`, `QUEUE=0`, `"waterDensity":0` and
`POSE=behind,560,1890,300,-110,14,540`. The cast takes light from 108,151 pixels by 8 or
more of 255, the Corvette and the ground round it, and adds it to 485.

Not taken: the colour-vision palettes, which wait for promotion (#1939), and §9's tall-arch
evidence, which waits on a grant (#2047).

## Reproduce

With `npm run dev` running, each module's own header gives its command. Every run here added
`--headed --channel msedge`, `VIEW_W=1920 VIEW_H=1080` and `UNPACED=1` to it. A staged run
applies its patch to the running server and restores the file after it. Chained drives
under about 20 s apart sometimes fail to join a match; two did here and were taken again.

## Related

[issue-1928](../../issue-1928/README.md) · [issue-1891](../../issue-1891/README.md) ·
[issue-1836](../../issue-1836/README.md) · [issue-1683](../../issue-1683/README.md) ·
[art-direction.md](../../../art-direction.md)
