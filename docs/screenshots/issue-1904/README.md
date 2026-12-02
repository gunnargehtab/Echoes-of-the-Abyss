# The edge's silt carried past the crater's edge (#1904)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#the-crater-from-above)), beside
[the target frame](../issue-1799/README.md), in the free-water crater with the HUD on.

**A software rasteriser drew every frame here**: SwiftShader, in headless Chromium, in the
cloud container that built the step. They guide a round and are not offered for
acceptance.

**This step adds per-fragment work and carries no timing run.** The ground past the edge
now runs the silt detail's fragment code, as the map's lit ground does, on one draw that
already stood. `dev-loop`'s "Look work" asks one unpaced, queued timing run from the named
GPU of such a step, and a cloud container has none. The owner moved it to
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)'s one GPU run in
session on 2 December 2026, with #1892's own run that #1904 held, and the step merged
on these frames. The commands are under [Who captures](#who-captures).

The ground #1892 stands past the map's edge drew no silt, so a low camera told it from
the map's ground beside it. Now it takes the map's silt detail as relief, in the lit
ground's own order, and a point past the edge reads the strengths of the edge cell
nearest it: the detail's cell texture clamps at its edge. The dunes run on with the same
current, and the layer fades with the pixel's size as it does on the map.

## Two cameras at the edge

The target's three cameras stand too far from the edge, or look away from it, for the
silt to show whole: it fades out between 2 and 8 m a pixel, and at Survey only a strip
about 45 px wide past the edge carries it ([below](#the-targets-cameras)). [frames.mjs](frames.mjs) stands two
eyes 600 m inside the map, pitched 18 degrees, looking out across the west and the north
edge at the seabed. Two takes of `main` at `e3c5b898` and one of the branch.

| Camera | `main` | The branch | The difference |
| --- | --- | --- | --- |
| West, High | [main](software/main/03-high-edge-west.png) | [branch](software/branch/03-high-edge-west.png) | [map](software/diff-high-edge-west-main-vs-branch.png) |
| North, High | [main](software/main/04-high-edge-north.png) | [branch](software/branch/04-high-edge-north.png) | |
| West, Low | [main](software/main/01-low-edge-west.png) | [branch](software/branch/01-low-edge-west.png) | |
| North, Low | [main](software/main/02-low-edge-north.png) | [branch](software/branch/02-low-edge-north.png) | |

The rim line crosses each frame at about y 530. Under it is the map's ground, and over it
the ground past the edge. What the branch adds there is the dunes' pattern, in the band
from the line up to about y 420, where the silt stands whole
([the difference](software/diff-high-edge-west-main-vs-branch.png)); farther out it has
faded with the pixel's size, and only the water's flakes move. With
`--box=band:0,400,1920,545 --box=far:0,52,1920,400` the west pair reads 3.65 and 45.50%
in the band and 0.01 and 0.15% beyond it.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1904/software/main/03-high-edge-west.png \
  docs/screenshots/issue-1904/software/branch/03-high-edge-west.png \
  --floor=docs/screenshots/issue-1904/software/main-again/03-high-edge-west.png \
  --box=past:0,52,1920,520 --box=map:0,545,1920,870
```

| Frame, region | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| West High, past the edge | 0.02, 0.33% | 0.87, 11.31% |
| West High, the map | 0.06, 0.77% | 0.06, 0.71% |
| North High, past the edge | 0.02, 0.34% | 0.56, 8.55% |
| North High, the map | 0.06, 0.77% | 0.07, 0.84% |
| West Low, past the edge | 0.03, 0.34% | 0.02, 0.26% |
| North Low, past the edge | 0.03, 0.34% | 0.02, 0.26% |

Only the ground past the edge at High moves, and the map's own ground reads at its
floor, within 0.01 and 0.07%. Low draws no ground past the edge, and nothing there moves. Along y 480, just past
the west edge, `--profile=0,480,1919,480` reads a mean luma of 19.5 on both takes of
`main` and 16.6 on the branch, and a spread of 4.55 and 4.60 against 5.04: the silt's
hollows lose the Lid's glow, as on the map, and nothing lifts. Calls and triangles are
the same in both trees at all four frames (`readings.json`).

## The target's cameras

[issue-1891's frames.mjs](../issue-1891/frames.mjs) on the branch, in
[branch-cameras](software/branch-cameras), against
[#1949's frames](../issue-1949/README.md), which are `main`'s code at these cameras,
with #1949's two takes of `main` for the floor.

| Camera | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| Home, Low | 0.18, 1.54% | 0.34, 1.93% |
| Home, High | 0.18, 1.53% | 0.34, 1.92% |
| Close, Low | 0.35, 1.27% | 0.47, 1.56% |
| Close, High | 0.35, 1.25% | 0.46, 1.54% |
| Low, Low | 0.36, 3.00% | 0.68, 3.71% |
| Low, High | 0.36, 2.99% | 0.68, 3.71% |
| Survey, Low | 0.00, nothing moved | 0.00, nothing moved |
| Survey, High | 0.00, nothing moved | 0.08, 0.31% |

Home, Close and gate 6's low camera look away from the edge, and each moves at High as
it moves at Low, which draws no ground past the edge: page-load flakes, as
[issue-1949](../issue-1949/README.md#the-other-cameras-do-not-move) measures them. At
Survey the silt shows in a strip about 45 px wide past the edge, some 300 m before it
fades with the pixel's size. The map's square reads 0.00, the box west of it 0.27 and
1.52% and the box east 0.25 and 0.59%, the moved pixels at x 609 to 652 and 1268 to
1316:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1949/software/branch/08-high-survey.png \
  docs/screenshots/issue-1904/software/branch-cameras/08-high-survey.png \
  --box=map:652,232,1268,848 --box=west-out:400,232,652,848 --box=east-out:1268,232,1520,848
```

The clip is [clip-home-to-survey.mp4](software/clip-home-to-survey.mp4): the camera moved
from Home up and out to Survey at High on the branch, at 1280 × 720, six times the speed
the rasteriser drew it.

## Who captures

On the owner's desktop, the named GPU of
[graphics-standards.md](../../graphics-standards.md) gate 6, with the dev servers running
(`npm run dev`), the timing run is #1891's own command, which reads gate 6's queued GPU
time at its four cameras:

```bash
UNPACED=1 VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --headed --channel msedge --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1904/gpu --steps docs/screenshots/issue-1891/frames.mjs
```

## Reproduce

```bash
SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1904/software/branch --steps docs/screenshots/issue-1904/frames.mjs
```

`main`'s frames were taken with `main`'s `PerspectiveView.ts` in the same tree.

## Related

[art-direction.md](../../art-direction.md#the-crater-from-above) ·
[issue-1891](../issue-1891/README.md) · [issue-1949](../issue-1949/README.md)
