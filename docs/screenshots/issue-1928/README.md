# The High slice: a hull's shadow on another hull (#1928)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull)), beside
[the target frame](../issue-1799/README.md) at its three cameras, in the free-water crater
with the HUD on.

**The named GPU drew every frame here**: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in Edge, headed, on
29 November 2026. The branch is `claude/issue-1928-hull-shadow-on-hull`, over `main` at
`86e1c735`. Its client is the one of `8e8060d3` in every set: the commits after it up to
`14de9a69` change no file the client is built from, and the one that follows changes
comments alone there. The look is in development and not
accepted. Acceptance is the owner's, at
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)'s run.

The capture was taken in two parts the same day. The machine ran short of memory after
the first four drives, and the rest were taken once it was freed.

## The staging

The study's own fleet stands no hull behind another in a beam. The frames under
`gpu/staged` were taken with [staging.patch](staging.patch) applied to the server, which
is never committed:

| Hull | Place, depth | Heading | Live SIG | What it is here |
| --- | --- | --- | --- | --- |
| Cruiser | 375 / 1,875, 400 m | East | 55 | The thrower. Its mast lamp stands at 413 / 1,875 and 275 m, and looks east 10 degrees over the level |
| Corvette | 510 / 1,875, 277 m | South | 28 | The hull between: 97 m from the lamp. It shadows as a keel line 54 m long and a half-beam of 12.3 m |
| Harvester | 630 / 1,875, 280 m | South | 18 | The hull behind: 217 m from the lamp |
| Light Scout | 625 / 2,125, 300 m | East | 6 | Out of every beam, and throws none |

The line from the mast lamp to the Harvester's keel passes the Corvette's keel within a
metre. The Corvette and the Harvester head south, so their own beams leave that line.
Every hull stands under the Lid's 150 m. A first staging stood two of them over it: they
bled out inside four minutes, and that run is not kept.

`gpu/open` is the same fleet with [staging-open.patch](staging-open.patch), which stands
the Corvette at 510 / 2,025, 150 m south of the line. `gpu/rest` is the study's own
fleet, unstaged.

## The frames beside the target

![The target frame](../issue-1799/target.png)

| Camera | `main` at High | The branch at High | What the branch shows |
| --- | --- | --- | --- |
| Home | [main](gpu/staged/main/06-high-home.png) | [branch](gpu/staged/branch/06-high-home.png) | The Cruiser's mast cone runs from its back to the Corvette, the small bright hull at the frame's middle. The Harvester beyond it, up and to the right, stands dark, where `main` lights it green |
| Close | [main](gpu/staged/main/07-high-close.png) | [branch](gpu/staged/branch/07-high-close.png), [difference](gpu/staged/diff-high-close-main-vs-branch.png) | The mast cone leaves the Cruiser's back and meets the Corvette, which is lit. The Harvester behind it is dark in the shaft the Corvette cuts |
| Survey | [main](gpu/staged/main/09-high-survey.png) | [branch](gpu/staged/branch/09-high-survey.png) | Nothing moved: the pair reads 0.00 |
| Shadow | [main](gpu/staged/main/10-high-shadow.png) | [branch](gpu/staged/branch/10-high-shadow.png), [difference](gpu/staged/diff-high-shadow-main-vs-branch.png) | The Harvester from the side the beam comes from, 200 m off. The Corvette in front of it is lit to white. On `main` the Harvester is lit as bright behind it. On the branch it keeps the Lid's glow and the rig, and its lamps |

The Shadow camera is this step's own: the focus at 600 / 1,875 and 280 m, a 200 m dolly,
`yawDeg` −70, `pitchDeg` 4. Gate 6's low camera is in each set too, with the fleet off its
frame.

The clip is [clip-home-to-close.mp4](gpu/staged/clip-home-to-close.mp4): the camera moved
from Home to Close at High over the staged fleet, 16 s at 1280 × 720, taken without
reduced motion. It is Playwright's screencast of the drive, a WebM at 1920 × 1080, cut
from a second before the move and scaled ([Reproduce](#reproduce)). The recording ends
about a second before the hold at Close does.

What the target shows and these do not: white light where these are the navy's green
(limit 3).

## The shadow is on the Harvester, and nowhere else

Read first with the water's density at 0, which draws no flake
(`"waterDensity":0` beside the reduced-motion settings), so two page loads frame alike.
Two takes of `main` differ by 0.00 at all five cameras.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/pixels/main/05-high-shadow.png \
  docs/screenshots/issue-1928/gpu/staged/pixels/branch/05-high-shadow.png \
  --floor=docs/screenshots/issue-1928/gpu/staged/pixels/main-again/05-high-shadow.png \
  --box=harvester:777,437,1240,651 --box=corvette:324,456,777,765
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/pixels/main/02-high-close.png \
  docs/screenshots/issue-1928/gpu/staged/pixels/branch/02-high-close.png \
  --floor=docs/screenshots/issue-1928/gpu/staged/pixels/main-again/02-high-close.png \
  --box=harvester:759,467,1009,571 --box=corvette:532,471,759,577 \
  --box=cruiser:0,535,579,851 --box=scout:1571,510,1695,577
```

`main` against the branch, mean of 255:

| Region | Shadow | Close | Home |
| --- | --- | --- | --- |
| The world area | 2.05 | 0.46 | 0.10 |
| The Harvester | 32.38 | 27.63 | 14.06 |
| The Corvette | 0.00, nothing moved | 0.00, nothing moved | 0.00, nothing moved |
| The Cruiser | off the frame | 0.00, nothing moved | 0.00, nothing moved |
| The Light Scout | off the frame | 0.00, nothing moved | 0.00, nothing moved |

Home's boxes are `harvester:938,560,1063,648`, `corvette:801,593,897,675`,
`cruiser:527,640,779,797` and `scout:1197,691,1309,755`. Each box is the hull's own in
`readings.json`, the Corvette's cut where the Harvester's begins. At Survey and at gate
6's low camera nothing moved.

All that moved lies in one box a frame: x 815 to 1205 and y 419 to 641 at Shadow, x 784
to 975 and y 455 to 573 at Close, x 949 to 1036 and y 562 to 642 at Home. Each is the
Harvester's own box, and up to 18 rows over its top at Shadow and 12 at Close.
[The difference map](gpu/staged/pixels/diff-high-shadow-main-vs-branch.png) is the
Harvester's silhouette and nothing else. The Corvette has nothing between it and the
lamp, and does not move by a pixel.

As a player has it, with the snow, on the frames linked above. Mean of 255, `main`
against `main` and then `main` against the branch:

| Region | Shadow | Close | Home |
| --- | --- | --- | --- |
| The world area | 0.04, 1.86 | 0.05, 0.41 | 0.02, 0.15 |
| The Harvester | 0.05, 26.93 | 0.06, 14.04 | 0.04, 10.86 |
| The Corvette | 0.05, 0.18 | 0.06, 0.25 | 0.04, 0.17 |
| The Cruiser | off the frame | 0.03, 0.13 | 0.05, 0.18 |
| The Light Scout | off the frame | 0.06, 0.23 | 0.04, 0.14 |

Those are the two commands above on `gpu/staged`'s `10-high-shadow` and `07-high-close`.
The other hulls' 0.13 to 0.25 is snow, which stands a little elsewhere from
one page load to the next.

The shadow only takes light away. A profile across the Harvester reads it:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/main/10-high-shadow.png \
  docs/screenshots/issue-1928/gpu/staged/branch/10-high-shadow.png --profile=850,540,1180,540
```

From step 10 to step 300 of that line, which crosses the hull, `main`'s luma has a mean of
86.0 of 255 and the branch's 23.5. The branch stands over `main` by more than 2 on none of
the 291 steps.

## Nothing between, nothing moved

With the Corvette 150 m south of the line, the Harvester has no hull between it and the
lamp. `main` against the branch, with no snow, at Home, Close and Shadow:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/open/pixels/main/03-high-shadow.png \
  docs/screenshots/issue-1928/gpu/open/pixels/branch/03-high-shadow.png
```

Each reads 0.00, nothing moved. So a hull the branch darkens is one a hull stands in
front of, and a hull in the open is lit as `main` lights it.

The study's own fleet, unstaged, reads the same at High: 0.00, nothing moved, at all five
cameras, on the `06` to `10` frames of `gpu/rest/pixels`. The cladding
[#1814](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1814) accepted is
drawn through a changed program and to the same pixels.

## What the frame costs

Queued GPU time at High, unpaced, in milliseconds. Each set is four runs of the whole
module, interleaved branch, `main`, `main`, branch.

The study's own fleet, which draws four beams:

| Camera | `main` | The branch |
| --- | --- | --- |
| Home | 3.67, 3.72 | 3.66, 3.66 |
| Close | 3.75, 3.80 | 3.76, 3.77 |
| Low | 2.86, 2.80 | 2.93, 2.84 |
| Survey | 2.96, 2.92 | 2.91, 2.89 |
| Shadow | 3.51, 3.50 | 3.53, 3.54 |

The staged fleet, which draws the frame's cap of six:

| Camera | `main` | The branch |
| --- | --- | --- |
| Home | 4.10, 4.26 | 4.37, 4.20 |
| Close | 4.44, 4.88 | 4.75, 4.51 |
| Low | 2.77, 2.98 | 2.98, 2.95 |
| Survey | 2.93, 3.17 | 3.11, 3.24 |
| Shadow | 4.71, 4.91 | 5.00, 6.06 |

Gate 6's 8 ms holds at every camera in all eight runs. On the study's own fleet the
branch's mean stands within 0.06 ms of `main`'s at every camera, over it at two and
under it at three. On the staged fleet it reads at most 0.19 ms over `main`'s, leaving
out one reading, inside a run-to-run spread of 0.44 ms. That set was taken as the machine
ran out of memory, and the study fleet's set after it had been freed. The Low quality
read 1.21 to 1.60 ms in the study fleet's four runs and 1.24 to 1.85 ms in the staged
fleet's, within 0.14 ms at each camera, so the runs of a set compare.

The reading left out is the second staged branch run's Shadow camera, 6.06 ms queued.
Unqueued, the same station read 4.89 ms with a worst frame of 6.65 ms. Queued, its worst
frame was 16.52 ms. Gate 6 warns that a queued frame whose handover outlasts the load
reads high, and [issue-1845](../issue-1845/README.md#what-the-frame-costs) found such
frames in both trees. They are in both trees here too: a queued frame of 26.09 ms on the
branch and of 20.70, 14.96 and 13.99 ms on `main` in the study fleet's runs, where no
unqueued frame passes 5.87 ms. So the 6.06 is not read as the step's cost, and it is
inside the budget either way.

Calls and triangles are the same in both trees at every camera: 69 and 854,853 at Home
and Close for the study's fleet, 76 and 864,289 staged. The step adds no pass, no draw
and no texture. A cladding fragment in a cone now asks up to eight capsules, and asks
them before it reads the ground's heights, so a face in a hull's shadow reads no height
at all.

The four timing runs of the study's fleet keep their `readings.json` under `gpu/rest`
and not their frames, which repeat `gpu/rest/pixels` with the snow.

## Low does not move

Low throws no beam: `frames.mjs` asserts it at every camera. Calls and triangles are the
same in both trees at all five cameras. Low's template carries nothing of this step, and
`packages/frontend/test/hullLight.test.ts` holds that it draws the template's own
geometry.

The pixels, with no snow, on the study's own fleet:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/rest/pixels/main/02-low-close.png \
  docs/screenshots/issue-1928/gpu/rest/pixels/branch/02-low-close.png
```

`main` against the branch reads 0.00, nothing moved, at Home, Close, Low, Survey and
Shadow, on the `01` to `05` frames.

As a player has it, with the snow, on the `01` to `05` frames of the staged fleet's four
runs, mean of 255 over the world area:

| Camera | `main` against `main` | The branch against the branch | `main` against the branch |
| --- | --- | --- | --- |
| Home | 0.02 | 0.23 | 0.08 |
| Close | 0.05 | 0.40 | 0.18 |
| Low | 0.04 | 0.46 | 0.16 |
| Survey | 0.00 | 0.00 | 0.00 |
| Shadow | 0.04 | 0.34 | 0.16 |

`main` against the branch reads over `main`'s own two takes and under the branch's own
two: the snow stands elsewhere from one page load to the next, and a map of the Close
pair is flakes and nothing else.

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
screen, the capsule it shadows as and each beam's lamp. The second records the clip and
prints where the move starts and ends in it: 20.1 s in for the clip here. The committed
file is that WebM cut and scaled:

```bash
ffmpeg -ss 19.1 -i docs/screenshots/issue-1928/gpu/staged/page@<id>.webm -vf scale=1280:720   -c:v libx264 -crf 22 -pix_fmt yuv420p -an docs/screenshots/issue-1928/gpu/staged/clip-home-to-close.mp4
```

`main`'s sets are the first command with `packages/frontend/src` checked out from `main`.
A `pixels` set adds `"waterDensity":0` to the settings and `QUEUE=0`, and
`gpu/staged/pixels` and `gpu/open/pixels` also `QUALITY=high`. The open control is the
same after `staging-open.patch`, with `FRAMES=home,close,shadow`, and the study's own
fleet is the first command with no patch and no `HULLS`.
`git checkout -- packages/backend/src/sim/maps/freeWaterSlice.ts` undoes a staging.

## Related

- [The target frame](../issue-1799/README.md) — the cameras, and who captures
- [issue-1836](../issue-1836/README.md) — the accepted step, and a hull's shadow on the
  ground
- [issue-1845](../issue-1845/README.md) — a beam from each lamp, and the hull a mast beam
  lights
- [art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull) — the rule, and the
  calls taken
- [graphics-standards.md](../../graphics-standards.md) — gate 6, the two graphics qualities
