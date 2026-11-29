# The High slice: a hull's shadow on another hull (#1928)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull)), beside
[the target frame](../issue-1799/README.md) at its three cameras, in the free-water crater
with the HUD on.

**The named GPU drew every frame here**: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in Edge, headed, on
29 November 2026. The branch is `claude/issue-1928-hull-shadow-on-hull` at `cf260b62`,
over `main` at `86e1c735`. One commit of code follows the frames, `43ed0492`: it holds
the sphere a lamp leaves a model out by to the model's own bound, which is a little
wider, so it can add a kind to a pass and never take one away. Its counts are read
again at #1637's run. The look is in development and not accepted. Acceptance is the
owner's, at [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)'s
run.

This is the second build. [The first](#the-first-build) read a hull as its keel line and
half its beam, and the owner turned it down the same day for a shadow that is drawn.

**The set is short.** The machine ran short of memory twice during the day's captures.
[Moved to #1637's run](#moved-to-1637s-run) says what was left for it.

## The staging

The study's own fleet stands no hull behind another in a beam. The frames under
`gpu/staged` were taken with [staging.patch](staging.patch) applied to the server, which
is never committed:

| Hull | Place, depth | Heading | Live SIG | What it is here |
| --- | --- | --- | --- | --- |
| Cruiser | 375 / 1,875, 400 m | East | 55 | The thrower. Its mast lamp stands at 413 / 1,875 and 275 m, and looks east 10 degrees over the level |
| Corvette | 510 / 1,875, 277 m | South | 28 | The hull between: 97 m from the lamp, broadside to it |
| Harvester | 630 / 1,875, 280 m | South | 18 | The hull behind: 217 m from the lamp |
| Light Scout | 625 / 2,125, 300 m | East | 6 | Out of every beam, and throws none |

The line from the mast lamp to the Harvester's keel passes the Corvette's keel within a
metre. The Corvette and the Harvester head south, so their own beams leave that line.
Every hull stands under the Lid's 150 m. A first staging stood two of them over it: they
bled out inside four minutes, and that run is not kept.

`gpu/bastion` was taken with [staging-bastion.patch](staging-bastion.patch): the study's
Bastion on the floor at its spawn, 625 / 1,875, and the Cruiser west of it at 300 m. The
Cruiser is staged at 428 / 1,875 and comes to rest at 340 / 1,875. `gpu/rest` is the
study's own fleet, unstaged.

## The frames beside the target

![The target frame](../issue-1799/target.png)

| Camera | `main` at High | The branch at High | What the branch shows |
| --- | --- | --- | --- |
| Home | [main](gpu/staged/main/06-high-home.png) | [branch](gpu/staged/branch/06-high-home.png) | The Cruiser's mast cone runs from its back to the Corvette, the small bright hull at the frame's middle. The Harvester beyond it stands dim, where `main` lights it green |
| Close | [main](gpu/staged/main/07-high-close.png) | [branch](gpu/staged/branch/07-high-close.png) | The mast cone meets the Corvette, which is lit. Behind it the cone is cut to a quarter, and the Harvester stands in that shaft at a quarter of the beam |
| Survey | [main](gpu/staged/main/09-high-survey.png) | [branch](gpu/staged/branch/09-high-survey.png) | Nothing a survey shows |
| Shadow | [main](gpu/staged/main/10-high-shadow.png) | [branch](gpu/staged/branch/10-high-shadow.png) | The Harvester from the side the beam comes from, 200 m off. Its body is in the Corvette's shadow, and its top fin and the fin nearest the eye stand outside the Corvette's outline and are lit: a silhouette, where the first build drew a blob |

The Shadow camera is this step's own: the focus at 600 / 1,875 and 280 m, a 200 m dolly,
`yawDeg` −70, `pitchDeg` 4. Gate 6's low camera is in each set too, with the fleet off its
frame.

The clip is [clip-home-to-close.mp4](gpu/staged/clip-home-to-close.mp4): the camera moved
from Home to Close at High over the staged fleet, 15 s at 1280 × 720, taken without
reduced motion. It is Playwright's screencast of the drive, a WebM at 1920 × 1080, cut
from a second before the move and scaled ([Reproduce](#reproduce)). The recording ends
two and a half seconds into the hold at Close.

What the target shows and these do not: white light where these are the navy's green
(limit 3).

## What the own models cast

The control is on the same page. `frames.mjs` takes each High camera twice with `OPEN=1`:
as drawn, and with `__perspectiveCastShadow(false)`, a development switch that hands the
beams' readers no tile. Every beam stands as it was, so the pair differs by what the own
models cast and by nothing else. Both were taken with the water's density at 0, which
draws no flake.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/pixels/branch/10-high-shadow-open.png \
  docs/screenshots/issue-1928/gpu/staged/pixels/branch/05-high-shadow.png \
  --box=harvester:777,437,1240,651 --box=corvette:324,456,777,765
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/pixels/branch/07-high-close-open.png \
  docs/screenshots/issue-1928/gpu/staged/pixels/branch/02-high-close.png \
  --box=harvester:759,467,1009,571 --box=corvette:532,471,759,577 \
  --box=cruiser:0,535,579,851 --box=scout:1571,510,1695,577
```

No shadow against the shadow drawn, mean of 255:

| Region | Shadow | Close | Home |
| --- | --- | --- | --- |
| The world area | 2.86 | 0.86 | 0.28 |
| The Harvester's box | 38.04 | 35.73 | 17.42 |
| The Corvette's box | 0.37 | 4.23 | 6.88 |
| The Cruiser's box | off the frame | 0.00, nothing moved | 0.00, nothing moved |
| The Light Scout's box | off the frame | 0.01, nothing moved | 0.01, nothing moved |

Home's boxes are `harvester:938,560,1063,648`, `corvette:801,593,897,675`,
`cruiser:527,640,779,797` and `scout:1197,691,1309,755`. Each is the hull's own box in
`readings.json`, the Corvette's cut where the Harvester's begins. At Survey and at gate
6's low camera nothing moved.

All that moved lies in one region a frame, down the beam from the Corvette: x 615 to 1463 and y 306 to 651 at Shadow, x 670 to 1216 and y 396 to 584
at Close, x 841 to 1264 and y 503 to 657 at Home.
[The Close map](gpu/staged/pixels/diff-high-close-open-vs-cast.png) is that region: the
shaft the Corvette cuts in the cone, with the Harvester in it. What moves inside the
Corvette's box lies in that region too, where the shaft crosses the box. The Corvette has
nothing between it and the lamp. The Cruiser throws the beam and does not move by a pixel.

## Against `main`

`main` reads a hull as a capsule, on the ground and in the water alone, and whole. The
same frames against `main`'s, with no snow, beside two takes of `main`:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/pixels/main/05-high-shadow.png \
  docs/screenshots/issue-1928/gpu/staged/pixels/branch/05-high-shadow.png \
  --floor=docs/screenshots/issue-1928/gpu/staged/pixels/main-again/05-high-shadow.png \
  --box=harvester:777,437,1240,651 --box=corvette:324,456,777,765
```

| Camera | `main` against `main` | `main` against the branch | The box that moved |
| --- | --- | --- | --- |
| Home | 0.00 | 0.57 | x 813 to 1304, y 478 to 662 |
| Close | 0.00 | 1.55 | x 578 to 1284, y 381 to 605 |
| Low | 0.00 | 0.00 | nothing moved |
| Survey | 0.00 | 0.05 | x 712 to 809, y 489 to 592 |
| Shadow | 0.00 | 6.49 | x 463 to 1538, y 287 to 716 |

At Shadow the Harvester's box reads 58.67 and the Corvette's 10.53. More moves here than
against the control, since the shaft in the cone changes too: `main`'s is the capsule's
and whole, and the branch's is the Corvette's outline and keeps a quarter.
[The Shadow map](gpu/staged/pixels/diff-high-shadow-main-vs-branch.png) draws both.
`main`'s three sets here were taken earlier the same day, at the same commit.

## A structure casts

With the Bastion staged, the Cruiser's mast cone passes over the Bastion's dome. On the
same page, no shadow against the shadow drawn:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/bastion/pixels/branch/03-high-home-open.png \
  docs/screenshots/issue-1928/gpu/bastion/pixels/branch/01-high-home.png
```

| Camera | Mean of 255 | The box that moved |
| --- | --- | --- |
| [Home](gpu/bastion/pixels/branch/01-high-home.png), [its control](gpu/bastion/pixels/branch/03-high-home-open.png), [the map](gpu/bastion/pixels/diff-high-home-open-vs-cast.png) | 0.11 | x 856 to 1254, y 462 to 612 |
| [Close](gpu/bastion/pixels/branch/02-high-close.png), [its control](gpu/bastion/pixels/branch/04-high-close-open.png) | 0.13 | x 675 to 1240, y 350 to 459 |

What moves is the cone beyond the dome: with the shadow drawn the cone is cut at the
Bastion, and without it the cone runs on through. No frame here stands a hull or lit
ground in a structure's shadow. That staging is
[moved to #1637's run](#moved-to-1637s-run).

## Where nothing stands in a beam, nothing moved

The study's own fleet, unstaged, `main` against the branch with no snow:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/rest/pixels/main/07-high-close.png \
  docs/screenshots/issue-1928/gpu/rest/pixels/branch/07-high-close.png
```

It reads 0.00, nothing moved, at Home, Close, Low and Survey at High, on the `06` to `09`
frames, and 0.01 with nothing moved at Shadow. So the ground, the cone and the cladding
[#1814](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1814) accepted draw to
the same pixels through the changed programs.

## Low does not move

Low throws no beam: `frames.mjs` asserts it at every camera. Calls and triangles are the
same in both trees at all five cameras, 51 and 603,116 at Home with the staged fleet.
After a visit to High, Low holds none of the casters' target:
`packages/frontend/test/rendererSmoke.test.ts` reads it as 0 bytes there.
Low's template carries nothing of this step, and
`packages/frontend/test/hullLight.test.ts` holds that it draws the template's own
geometry and is on no lamp's layer.

The pixels, with no snow, on the study's own fleet: `main` against the branch reads 0.00,
nothing moved, at Home, Close, Low, Survey and Shadow, on the `01` to `05` frames of
`gpu/rest/pixels`.

## What the frame costs

Counted work first. Calls and triangles at High, `main` and then the branch:

| Fleet, camera | Calls | Triangles |
| --- | --- | --- |
| The study's own, Home, no snow | 67, 71 | 854,853, 857,193 |
| The study's own, Survey, no snow | 69, 75 | 855,491, 859,091 |
| Staged, Home and Close | 76, 90 | 864,289, 875,781 |
| Staged, Survey | 76, 98 | 864,927, 884,283 |
| Staged, the low camera | 50, 64 | 847,546, 859,038 |

The study's own rows are `gpu/rest/pixels`', and the staged rows `gpu/staged`'s. A pass
draws only the kinds with a model in its lamp's cone, the
thrower aside, so the six passes cost the staged frame 11,492 triangles at Home. The
casters' target holds 12,582,912 bytes, colour and depth, and a view that leaves High lets
it go.

With the Bastion staged the frame reads 904,689 triangles at Home and 899,381 at Close,
where its control with no caster drawn reads 878,013 and 872,705: the Bastion stands in
two of the Cruiser's cones, and its cladding is drawn twice. That was over the 900,000
the crater's frame was held to at High. The owner raised that cap to 950,000 in session
on 29 November 2026 ([free-water-slice.md](../../free-water-slice.md) §7). The study's
own fleet stands at up to 859,091.

Queued GPU time at High, unpaced, in milliseconds, on the staged fleet, which draws the
frame's cap of six beams. One run a tree, the branch and then `main`:

| Camera | `main` | The branch |
| --- | --- | --- |
| Home | 5.24 | 4.17 |
| Close | 5.15 | 4.34 |
| Low | 2.98 | 2.92 |
| Survey | 3.34 | 3.15 |
| Shadow | 5.51 | 4.42 |

Gate 6's 8 ms holds at every camera. The branch reads under `main` at each. The Low
quality read 1.25 to 1.83 ms in both, within 0.07 ms at each camera. Unqueued, the branch
read 5.24, 5.18, 3.59, 4.55 and 5.62 ms and `main` 5.82, 5.02, 2.97, 3.40 and 5.11: over
`main` at four cameras, by up to 1.15 ms, and under it at Home. Gate 6 reads the queued
figure, since an unqueued one counts the time the GPU waits on the page, and six more
passes are six more walks of the scene on the page's side. That is a guess at the cause,
and no reading here takes the CPU's time.

This pair was taken late, on a machine that had twice run out of memory, and `main` read
about a millisecond over its own earlier runs at Home, Close and Shadow. Those earlier
runs were four, interleaved, on the build before a pass was held to its cone, at
[`a35c96d8`](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/a35c96d8/docs/screenshots/issue-1928/README.md#what-the-frame-costs):
`main` read 4.10 and 4.09 at Home, 4.43 and 4.42 at Close and 4.67 and 4.65 at Shadow,
and the branch 3.72 and 3.73, 3.95 and 3.89, and 4.00 and 4.06. Both sets put the branch
under `main` where the cones fill the frame, and inside the budget.

Queued, single frames read up to 8.50 ms on the branch and 13.70 ms on `main` in this
pair. [issue-1845](../issue-1845/README.md#what-the-frame-costs) found such frames in both
trees and read them as the queue's. Unqueued, the worst frame was 10.10 ms on `main` and
20.98 ms on the branch, at Survey, where its next worst station read 9.26 ms. That one
frame is over the display's 16.7 ms. The earlier four runs' worst unqueued frame was
7.51 ms, so it is left for a second run and not read as the step's.

## Moved to #1637's run

The day's captures were stopped twice when the machine ran critically short of memory,
and the last set was kept short. The owner moved what was left to
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)'s one GPU run in
session on 29 November 2026, and
[its list](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637#issuecomment-7262077707)
holds them:

- **Gate 6's 8 ms, twice a tree**, on the staged fleet's six beams, and on the study's
  own fleet at its four. The one long unqueued frame above is read again there.
- **A hull and lit ground in a structure's shadow.** The Bastion here cuts only the cone.
- **The two-seat study**, which stands a Bastion a seat, read against the crater's cap.
- **A CPU reading of the six passes**, which the unqueued figures point at.

## The first build

The first build read a hull as its keel line and half its beam on cladding too, as the
accepted step read one on the ground. Its frames are in the branch's history at
`4ea8707e`:
[its page](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/4ea8707e/docs/screenshots/issue-1928/README.md),
[Close](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/4ea8707e/docs/screenshots/issue-1928/gpu/staged/branch/07-high-close.png)
and
[Shadow](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/4ea8707e/docs/screenshots/issue-1928/gpu/staged/branch/10-high-shadow.png).
The owner was shown them in session on 29 November 2026 and took five calls another way:
a shadow drawn a map a beam, read by every reader, that leaves a quarter of the beam,
tells a model by an id, and that a structure casts too
([art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull)).

## Reproduce

With the dev servers running (`npm run dev`) and `git apply
docs/screenshots/issue-1928/staging.patch`, on the named GPU:

```bash
UNPACED=1 HULLS=4 SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' \
  VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --headed --channel msedge --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1928/gpu/staged/branch --steps docs/screenshots/issue-1928/frames.mjs
CLIP=1 HULLS=4 RECORD_VIDEO=docs/screenshots/issue-1928/gpu/staged VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
  --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1928/gpu/staged --steps docs/screenshots/issue-1928/frames.mjs
```

The first writes ten frames and `readings.json`, which names every hull's box on the
screen and each beam's lamp. The second records the clip and prints where the move starts
and ends in it: 20.4 s in for the clip here. The committed file is that WebM cut and
scaled:

```bash
ffmpeg -ss 19.4 -i docs/screenshots/issue-1928/gpu/staged/page@<id>.webm -vf scale=1280:720 \
  -c:v libx264 -crf 22 -pix_fmt yuv420p -an docs/screenshots/issue-1928/gpu/staged/clip-home-to-close.mp4
```

`main`'s sets are the first command with `packages/frontend/src` and
`packages/shared/src` checked out from `main` and `npm run build:shared` run, since the
branch retires two constants `main`'s client reads. On `main` the module ends in a failed
assertion that a frame with beams draws the casters' pass, after it has written every
frame and reading. A `pixels` set adds `"waterDensity":0` to the settings and `QUEUE=0`.
The three under `gpu/staged/pixels` also set `QUALITY=high`, the branch's with `OPEN=1`, and
`gpu/bastion/pixels/branch` those with `MODELS=5` and `FRAMES=home,close`, after
`staging-bastion.patch`. The study's own fleet is the first command with no patch and no
`HULLS`. `git checkout -- packages/backend/src/sim/maps/freeWaterSlice.ts` undoes a
staging.

## Related

- [The target frame](../issue-1799/README.md) — the cameras, and who captures
- [issue-1836](../issue-1836/README.md) — the accepted step, and a hull read as a capsule
- [issue-1845](../issue-1845/README.md) — a beam from each lamp, and the hull a mast beam
  lights
- [art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull) — the rule, and the
  calls taken
- [graphics-standards.md](../../graphics-standards.md) — gate 6, and the camera gate 8
  licenses a light
