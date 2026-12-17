# A rock's cast edge as grain, not teeth (#1888)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#an-own-hulls-searchlight)), at
[#1836's](../issue-1836/README.md) cast edge and at [the target frame's](../issue-1799/README.md)
cameras, in the free-water crater with the HUD on.

**A software rasteriser drew every frame under `software/`**: SwiftShader, in headless
Chromium, in the cloud container that built the step. They guide a round and are not
offered for acceptance. The GTX 1070's are under [On the GPU](#on-the-gpu).

**This step adds per-fragment work.** Its timing run is taken: gate 6 holds, at 3.15 ms
queued at the cast edge, where `main` read 3.14 before it.
Every fragment of ground, cladding, a standing prop or life now works out its offset, a
dot product, a multiply and two `fract`s, lit or not, and each of its walk's 12 reads
takes two more operations to find its place. No read, pass, call or triangle is added. The commands
are under [Who captures](#who-captures).

The walk asks the ground's heights whether a lit point sees its lamp, at 12 places on the
line between them. Those places stood at the line's thirteenths for every point, so a
sliver of rock between two of them was caught by runs of pixels together and missed by
the next runs: the teeth. Now each pixel starts its reads at its own place in the first
step, by interleaved gradient noise of its place on the screen (`searchlights.ts`
`searchFirst`), and spaces them 11/156 of the line apart. They span what the old reads
spanned, from the first thirteenth to under the twelfth, so no read stands nearer the
point or the lamp than one did. A point in the water keeps its four reads.

## Reproduce

With the dev servers running (`npm run dev`):

```bash
SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1888/software/branch --steps docs/screenshots/issue-1836/frames.mjs
```

[`main`](software/main) is the same command at `46f1c94c`, before the change, and
[`main` again](software/main-again) the same with `QUALITY=low`. Each run takes sixteen
frames. Kept here are Low and High at rest at the four cameras, the rim's foot and the
cast pair; `readings.json` lists all sixteen. Calls and triangles agree in both trees at
every frame. [round-1](software/round-1) is the cast edge of the first round, described
[below](#beside-the-lamp).

## The cast edge

The Corvette rests at 1,075 m, its beam looking 30 m past the west mesa's south-east
corner, seen from the south-south-east (#1836). The control is the same frame with the
walk handed no ground. Both runs print `cast control: lamp moved 0 m ·
beam turned 0° · sway held`.

| Tree | Cast edge | Control | What the walk takes |
| --- | --- | --- | --- |
| `main` | [edge](software/main/15-high-cast-edge.png) | [open](software/main/16-high-cast-open.png) | [cut](software/cut-main.png) |
| The branch | [edge](software/branch/15-high-cast-edge.png) | [open](software/branch/16-high-cast-open.png) | [cut](software/cut-branch.png) |

![The cast edge from x 560 to 1260 and y 420 to 760, main above and the branch below](software/cast-edge-crop.png)

The edge frame from x 560 to 1260 and y 420 to 760, doubled and brightened three times:
`main` above, the branch below. On `main` five teeth run across the pool. On the branch
the edge is a line, with a fringe of grain that widens to the right.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1888/software/main/16-high-cast-open.png \
  docs/screenshots/issue-1888/software/main/15-high-cast-edge.png --over=8 \
  --out=docs/screenshots/issue-1888/software/cut-main.png
node tools/render-stack/framediff.mjs docs/screenshots/issue-1888/software/branch/16-high-cast-open.png \
  docs/screenshots/issue-1888/software/branch/15-high-cast-edge.png --over=8 \
  --out=docs/screenshots/issue-1888/software/cut-branch.png
```

| Tree | Mean of 255 | Moved over 8 | Box that moved |
| --- | --- | --- | --- |
| `main` | 1.52 | 5.34% | x 481 to 1075, y 229 to 619 |
| The branch | 1.47 | 5.26% | x 481 to 1075, y 229 to 619 |

The walk takes as much light as it did, over the same box. The snow and the beam's motes
hold still between a run's two frames, so a cut map is the shadow and a few specks: red
at luma 76 where the control stands 8 or more over the edge, the control dimmed to half
elsewhere, about 10 in the pool.

![The two cut maps from x 600 to 1080 and y 470 to 610, main above](software/cut-edge-crop.png)

Profiles down the cut maps, every 25 px across the pool, from y 430 to 680:

```bash
for x in $(seq 650 25 1025); do
  node tools/render-stack/framediff.mjs docs/screenshots/issue-1888/software/cut-main.png \
    docs/screenshots/issue-1888/software/cut-branch.png --profile=$x,430,$x,680
done
```

Each cell is where the shadow's red ends down the line: the first step under 40 of 255,
then, where red dots run on below it, the first of six steps under 40 in a row.

| x | `main` | The branch |
| --- | --- | --- |
| 650 | 565 | 566 |
| 675 | 562 | 563 |
| 700 | 561 | 560 |
| 725 | 558 | 558 |
| 750 | 555 | 554 to 556 |
| 775 | 546 | 549 to 551 |
| 800 | 550 to 554 | 541 to 554 |
| 825 | 543 | 542 to 548 |
| 850 | 531 | 535 to 543 |
| 875 | 543 | 534 to 542 |
| 900 | 537 | 523 to 541 |
| 925 | 526 | 522 to 534 |
| 950 | 513 | 518 to 530 |
| 975 | 512 | 517 to 525 |
| 1000 | 500 to 529 | 501 to 521 |
| 1025 | 521 | 499 to 520 |

Out to x 725 the rock is thick on every line and both edges are one step. Past it,
`main`'s edge climbs and then falls back, by 4 px at x 800, 12 at x 875 and 21 at x 1025:
the teeth. The middle of the branch's band climbs at every line, and the band widens from
2 px at x 750 to 21 at x 1025 as the sliver each line crosses thins.

## Beside the lamp

![The mesa's face beside the lamp, x 360 to 560 and y 330 to 520: main, round 1, the branch](software/face-crop.png)

The edge frame from x 360 to 560 and y 330 to 520, three times size and brightened three
times: `main`, round 1, the branch. Right of the hot spot on the mesa's face, `main`
already draws a shadow, smooth. The offset turns it to grain too.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1888/software/main/16-high-cast-open.png \
  docs/screenshots/issue-1888/software/main/15-high-cast-edge.png --over=8 --box=face:485,395,530,515
```

The same over the branch's pair, and the box reads:

| Tree | Mean of 255 | Moved over 8 |
| --- | --- | --- |
| `main` | 40.22 | 73.81% |
| The branch | 24.92 | 49.59% |

[offsets.py](offsets.py) bins the box's pixels by their offset, in tenths, and reads the
luma the walk takes in each, control less edge, here on the branch's pair and the same
on `main`'s. It reads luma where `framediff.mjs` reads a pixel's largest channel, so its
figures run lower.

```bash
python3 docs/screenshots/issue-1888/offsets.py docs/screenshots/issue-1888/software/branch/16-high-cast-open.png \
  docs/screenshots/issue-1888/software/branch/15-high-cast-edge.png 485 395 530 515
```

| Offset | 0.0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | 28.7 | 28.6 | 28.8 | 28.8 | 28.7 | 28.6 | 28.7 | 28.9 | 28.5 | 28.7 |
| The branch | 26.6 | 24.8 | 22.9 | 20.7 | 18.9 | 16.6 | 14.9 | 12.8 | 10.4 | 8.9 |

`main` takes the same from every pixel. The branch takes almost as much from a pixel whose
first read stands where `main`'s did, and a third of it where the read stands at the far
end of its step. So `main`'s shadow here is cut at its first read, a thirteenth of the
line out from the face. The same run on the two edge frames, `main`'s less the branch's, reads
-2.2 to -19.7: the branch is lighter in every tenth. Whether that cut is the corner or
the face shadowing itself through heights filtered up its wall, the walk cannot tell at
15.6 m a texel. The owner judges the grain on the GPU frames.

**Round 1 offset each read by half a step either way**, `(i - 0.5 + first) / 13`. A pixel
whose first read fell nearer the point than the first thirteenth darkened this face, by
7.5 of 255 at the nearest offsets against `main`'s edge frame; one whose read fell farther
lightened it by 8.9. That is the same `offsets.py` run on `main`'s and round 1's edge
frames. The branch keeps every read inside the old span. #1836 took the rim's foot to
look for a cut of this kind, and it stands whole below.

## The rim's foot, and the cameras

| `main` | The branch |
| --- | --- |
| [rim's foot](software/main/14-high-rim-foot.png) | [rim's foot](software/branch/14-high-rim-foot.png) |

The pool stands whole on the wall in both, with no grain. The pair differs by 2.10 of 255
on 11.29% of the world area, since the Corvette rested about a metre apart in the two runs
and the camera follows it (`readings.json`).

At the target's four cameras at High, `main` against the branch:

| Camera | Mean of 255 | Moved over 2 |
| --- | --- | --- |
| Home | 0.22 | 1.64% |
| Close | 0.39 | 1.36% |
| Low | 0.44 | 3.20% |
| Survey | 0.00 | 0.00% |
| The cast control, which the walk does not reach | 0.45 | 2.21% |

The control row is the two runs' own noise: snow and motes. With `--over=16 --out`, the
map at each camera shows single motes and no cluster.

## Low does not move

Low throws no beam (`searchlights` reads 0 in `readings.json`) and its ground is one
unlit material (`litGround.ts`), so no Low program holds the walk.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1888/software/main/01-low-home.png \
  docs/screenshots/issue-1888/software/branch/01-low-home.png \
  --floor=docs/screenshots/issue-1888/software/main-again/01-low-home.png
```

| Camera | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| Home | 0.19, 1.57% | 0.22, 1.65% |
| Close | 0.37, 1.29% | 0.40, 1.37% |
| Low | 0.38, 3.04% | 0.44, 3.20% |
| Survey | 0.00, nothing moved | 0.00, nothing moved |

The pair stands within a take's noise: `main` again against the branch reads 0.40, 0.48
and 0.80 at the first three, more than either.

## The clip

[clip-cast-swing.mp4](software/clip-cast-swing.mp4) is the branch at High, the camera
swung 20 degrees about the cast pose in 121 steps, at the frame's own pixels: x 300 to
1580 and y 160 to 880, 20 steps a second. The recording's VP8 smears a pixel's grain, as
it did #1811's shimmer, so the module writes each step as a PNG and ffmpeg assembles them:

```bash
CLIP=cast CLIP_FRAMES=<dir> SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' \
  VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --url 'http://localhost:5173/?study=free-water' --out <dir> \
  --steps docs/screenshots/issue-1836/frames.mjs
ffmpeg -framerate 20 -i <dir>/f%04d.png -vf crop=1280:720:300:160 -c:v libx264 -crf 18 \
  -pix_fmt yuv420p docs/screenshots/issue-1888/software/clip-cast-swing.mp4
```

The offset is fixed to the screen, so as the camera turns the edge moves through a still
pattern, and its grain can crawl along the edge. Whether it does at a frame rate is the
GPU clip's to show: this rasteriser draws a step in seconds.

## On the GPU

Taken on 16 December 2026 at `394aa4ed` with the two commands under
[Who captures](#who-captures), on the GTX 1070 in headed Edge at 1920 × 1080. The before
frames are #2050's, in [issue-1637/gpu/cast](../issue-1637/gpu/cast).

![The cast edge on the GPU, doubled and brightened three times, before above and after below](gpu/edge-before-after-x2.png)

- **The teeth are gone.** The edge is a straight line with a fringe of grain that widens to
  the right, as on software.
- **The mesa's face beside the lamp is grain too**
  ([before and after](gpu/face-before-after-x3.png)), where `main` had one
  clean edge. `offsets.py` reads 28.8 of 255 taken at the nearest offset and 10.0 at the
  farthest, against 26.6 and 8.9 on software.
- **The grain is a regular dot screen, fixed to the display.** In
  [the swing](gpu/clip-cast-swing.mp4) the edge slides through it. Whether that reads as
  crawling is the owner's call.

| Camera, High at rest | Home | Close | Low | Survey | Rim's foot | Cast edge | Cast off |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Queued ms | 3.71 | 3.80 | 2.93 | 3.08 | 3.15 | 3.15 | 3.13 |

The sway was on, as the commands leave it, so the snow moved between the pair's two frames
and a whole-frame difference here is not the shadow's alone.

## Who captures

On the owner's desktop, the named GPU of
[graphics-standards.md](../../graphics-standards.md) gate 6, with the dev servers running
(`npm run dev`):

```bash
UNPACED=1 VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --headed --channel msedge --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1888/gpu --steps docs/screenshots/issue-1836/frames.mjs
CLIP=cast CLIP_FRAMES=docs/screenshots/issue-1888/gpu/swing VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
  --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1888/gpu/swing --steps docs/screenshots/issue-1836/frames.mjs
```

The first writes sixteen frames and `readings.json`. Its `queued` GPU time at the four
cameras at rest is gate 6's reading, and at the cast pair it stands beside #2050's 3.14 ms
with the cast and 3.12 without. `high-cast-edge` and `high-cast-open` are the frames for
acceptance, beside `main`'s from that run in
[issue-1637/gpu/cast](../issue-1637/gpu/README.md). The edge should read as a line with
grain where those frames hold five teeth. The second writes the swing's 121 steps, which
the ffmpeg line under [The clip](#the-clip) assembles. As in #1836, these commands leave
motion to the desktop's setting; run the first again with the software run's
`SETTINGS_JSON` to measure the pair.

## Related

[art-direction.md](../../art-direction.md#an-own-hulls-searchlight) ·
[issue-1836](../issue-1836/README.md) · [issue-1637/gpu](../issue-1637/gpu/README.md)
