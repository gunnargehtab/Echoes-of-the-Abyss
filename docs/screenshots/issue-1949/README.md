# The ground past the crater's edge drains to the floor (#1949)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#the-crater-from-above)), beside
[the target frame](../issue-1799/README.md) at its cameras, in the free-water crater with
the HUD on.

**A software rasteriser drew every frame here**: SwiftShader, in headless Chromium, in the
cloud container that built the step. They guide a round and are not offered for
acceptance. The step adds no pass and no per-fragment work: it changes the numbers one
vertex attribute holds, written on the CPU on the Echo tick it was already written on. So
it carries no timing run (`dev-loop`'s "Look work").

The ground #1892 stands past the map's edge copied the veil of the edge vertex nearest
it. In open water the fleet hears the whole 4 km map, so the edge is heard all round, and
the copy drew ground with no cell under it as heard water 2 km out. Now each vertex
starts from the edge's shade and eases to the veil's floor over
`CRATER.OUTER.DRAIN_M`, 500 m.

## Survey

| `main` | The branch | The difference |
| --- | --- | --- |
| [main](software/main/08-high-survey.png) | [branch](software/branch/08-high-survey.png) | [map](software/diff-high-survey-main-vs-branch.png) |

On `main` the ground past the square takes the heard edge's shade and fades only with
the fall: west of it, luma falls from 19 on the edge to 7 at x 439, 220 px out. On the
branch it reaches 5 by 60 px out, inside the drain's 500 m, which is 77 px at this dolly.
The map's own ground does not move.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1949/software/main/08-high-survey.png \
  docs/screenshots/issue-1949/software/branch/08-high-survey.png \
  --floor=docs/screenshots/issue-1949/software/main-again/08-high-survey.png \
  --box=map:652,232,1268,848 --box=west-out:400,232,652,848
```

| Region | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| The world area | 0.00, nothing moved | 1.59, 21.35% |
| The map's square | 0.00, nothing moved | 0.00, nothing moved |
| West of the square | 0.00, nothing moved | 5.36, 69.65% |

Across the west edge at the fleet's row, `--profile=420,545,660,545`, luma of 255 every
20 steps outward from x 659: `main` reads 19, 18, 15, 13, 11, 9, 10, 9, 8, 8, 8, 7; the
branch reads 19, 16, 9, 5, 4, 4, 5, 5, 5, 6, 6, 6. Rows 300 and 800 read within 1 of
these. On
the edge the two agree, and there is no seam.

## The other cameras do not move

[issue-1891's frames.mjs](../issue-1891/frames.mjs), two takes of `main` at `225d30f8`
and one of the branch. Home, Close and gate 6's low camera look east from the west rim,
and no ground past the edge is in them.

| Camera | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| Home, Low | 0.18, 1.54% | 0.00, 0.05% |
| Close, Low | 0.35, 1.27% | 0.01, 0.12% |
| Low, Low | 0.36, 3.00% | 0.01, 0.10% |
| Survey, Low | 0.00, nothing moved | 0.00, nothing moved |
| Home, High | 0.18, 1.53% | 0.01, 0.05% |
| Close, High | 0.35, 1.25% | 0.01, 0.11% |
| Low, High | 0.36, 2.99% | 0.01, 0.10% |
| Survey, High | 0.00, nothing moved | 1.59, 21.35% |

Each pair but Survey's High reads under `main`'s own floor: the water's flakes stand
elsewhere from one page load to the next. Low draws no ground past the edge, and its
Survey moves nothing. Calls and triangles are the same in both trees at all eight frames
(`readings.json`).

The clip is [clip-home-to-survey.mp4](software/clip-home-to-survey.mp4): the camera
moved from Home up and out to Survey at High on the branch, at 1280 × 720, six times the
speed the rasteriser drew it.

## Reproduce

With the dev servers running (`npm run dev`):

```bash
SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1949/software/branch --steps docs/screenshots/issue-1891/frames.mjs
```

`main`'s frames were taken with `main`'s `outerGround.ts`, `PerspectiveView.ts` and
`constants.ts` checked out in the same tree.

## Related

[art-direction.md](../../art-direction.md#the-crater-from-above) ·
[issue-1891](../issue-1891/README.md) · [world-map.md](../../world-map.md) §7.1
