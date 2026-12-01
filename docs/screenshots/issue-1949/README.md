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
the water as it falls. On the branch it drains as it falls. West and east it settles at
luma 6 about 115 to 130 px out, 750 m to 850 m at this dolly, and holds there to the
reach, where the open water reads 7. North it dips to 5 (below). The map's own ground does not move.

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
laid the ground 2 to 3 under the open water from about 400 m to 1,000 m out, at 4 and 5
against the water's 7: the shape a flat floor drew round a placed exterior
([world-map.md](../../world-map.md) §7.8). Draining across the fall makes that dip
smaller and narrower, and does not take it away. On this row the ground reads 6 from
x 374 to x 521, but for 7 at x 462 to 478, against the water's 7 past the reach; the
500 m drain reads 6 to x 494, then 5. So both end 1 of 255 under the water at the
reach, where `main` read 7 to 8 and had no step. East of the square the same holds: 6
at x 1353 to 1363 and from x 1384 to 1544, 7 between them, and the water's 7 from
x 1545. The veil drains the ground before the water takes it, and the column leaves 0.13
of its light at the reach.
[#2017](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2017) asks for it to
land on the water's own colour, as a placed exterior does. Past the ground the profile
crosses the open water, which both trees draw alike. Rows 300 and 800 read within 1 of
row 545 past the edge, from x 619 out, but for the HUD's panels that row 800 crosses.

North, down x 960 (`--profile=960,53,960,232`), luma every 10 steps from the top of the
world area, y 63 to 153 of the profile's run to the map's edge at y 232:

| Frame | 63 | 73 | 83 | 93 | 103 | 113 | 123 | 133 | 143 | 153 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | 8 | 8 | 7 | 7 | 8 | 8 | 9 | 9 | 10 | 11 |
| The branch | 7 | 6 | 5 | 5 | 5 | 6 | 7 | 7 | 8 | 9 |
| The 500 m drain | 6 | 6 | 5 | 5 | 4 | 4 | 5 | 5 | 4 | 4 |

There the branch dips to 5 about 850 m to 1,000 m out, 2 under `main`, and the reach
and the water past it are off the frame. The 500 m drain's dip runs deeper and wider: 4
to 5 from y 83 to 183.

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
both qualities. The two builds of this branch, the 500 m drain and the drain across the
fall, carry the same Low code, and their Low frames differ by 0.47, 0.48 and 0.94 at
Home, Close and Low, as much as these pairs. And
[the Close map](software/diff-high-close-main-vs-branch.png) is scattered flakes, none
at an edge or a hull. Calls and triangles are the same in both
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
