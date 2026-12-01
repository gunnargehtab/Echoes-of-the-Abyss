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
the copy drew ground with no cell under it as heard water out to the reach. Now each
vertex starts from the edge's shade and drains to the veil's floor across the fall,
eased as the fall is, and wholly by the 2,000 m reach, as a placed exterior drains along
its fade ([world-map.md](../../world-map.md) §7.4).

## Survey

| `main` | The branch | The difference | The 500 m drain, not taken |
| --- | --- | --- | --- |
| [main](software/main/08-high-survey.png) | [branch](software/branch/08-high-survey.png) | [map](software/diff-high-survey-main-vs-branch.png) | [frame](software/branch-500m/08-high-survey.png), [map](software/diff-high-survey-main-vs-500m.png) |

On `main` the ground past the square takes the heard edge's shade and loses it only to
the water as it falls. On the branch it drains as it falls, to the water's own luma about
160 px out, a kilometre at this dolly, and never under it. The map's own ground does not
move.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1949/software/main/08-high-survey.png \
  docs/screenshots/issue-1949/software/branch/08-high-survey.png \
  --floor=docs/screenshots/issue-1949/software/main-again/08-high-survey.png \
  --box=map:652,232,1268,848 --box=west-out:400,232,652,848
```

| Region | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| The world area | 0.00, nothing moved | 0.54, 4.32% |
| The map's square | 0.00, nothing moved | 0.00, nothing moved |
| West of the square | 0.00, nothing moved | 1.78, 23.81% |

Across the west edge at the fleet's row, `--profile=20,545,660,545`, luma of 255 every
40 steps outward from x 659, which is on the map:

| Frame | 659 | 619 | 579 | 539 | 499 | 459 | 419 | 379 | 339 to 59 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | 19 | 15 | 11 | 10 | 8 | 8 | 7 | 7 | 6 to 7 |
| The branch | 19 | 15 | 9 | 7 | 6 | 6 | 6 | 6 | 6 to 7 |
| The 500 m drain | 19 | 9 | 4 | 5 | 5 | 6 | 6 | 6 | 6 to 7 |

On the edge the three agree, so there is no seam. The 500 m drain was built first. It
laid the ground under the open water from about 400 m to 1,000 m out, at 4 and 5 against
the water's 6 and 7: the shape a flat floor drew round a placed exterior
([world-map.md](../../world-map.md) §7.8). Draining across the fall leaves no ground under
the water. Past the ground the profile crosses the open water, which both trees draw
alike. Rows 300 and 800 read within 1 of these past the edge, from x 619 out, but for the
HUD's panels that row 800 crosses.

## The other cameras do not move

[issue-1891's frames.mjs](../issue-1891/frames.mjs), two takes of `main` at `225d30f8`
and one of the branch. Home, Close and gate 6's low camera look east from the west rim,
and no ground past the edge is in them.

| Camera | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| Home, Low | 0.18, 1.54% | 0.46, 2.16% |
| Close, Low | 0.35, 1.27% | 0.48, 1.62% |
| Low, Low | 0.36, 3.00% | 0.93, 4.17% |
| Survey, Low | 0.00, nothing moved | 0.00, nothing moved |
| Home, High | 0.18, 1.53% | 0.46, 2.16% |
| Close, High | 0.35, 1.25% | 0.47, 1.59% |
| Low, High | 0.36, 2.99% | 0.93, 4.16% |
| Survey, High | 0.00, nothing moved | 0.54, 4.32% |

These pairs read over `main`'s own floor, and it is the water's flakes, which stand
elsewhere from one page load to the next. The change cannot reach Low: Low draws no
ground past the edge. Yet each Low pair moves as its High pair does, to the hundredth at
Home and Low. The same frames against `main`'s second take read 0.30, 0.45 and 0.61 at
both qualities, and [the Close map](software/diff-high-close-main-vs-branch.png) is
scattered flakes, none at an edge or a hull. Calls and triangles are the same in both
trees at all eight frames (`readings.json`).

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
[issue-1891](../issue-1891/README.md) · [world-map.md](../../world-map.md) §7.4 and §7.8
