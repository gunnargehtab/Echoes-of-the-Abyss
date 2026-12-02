# The ground past the crater's edge lands on the water (#2017)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#the-crater-from-above)), beside
[the target frame](../issue-1799/README.md) at its cameras, in the free-water crater with
the HUD on.

**A software rasteriser drew every frame here**: SwiftShader, in headless Chromium, in the
cloud container that built the step. They guide a round and are not offered for
acceptance.

**This step adds per-fragment work, and its timing run is owed.** The outer ground's
program gains one varying and one multiply of its colour, after the fog, on a draw that
already stood. `dev-loop`'s "Look work" asks one unpaced, queued timing run from the named
GPU of such a step, in its pull request, and a cloud container has none. The owner moved
the runs of #1904 and #1928 to [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)'s
one run by name. This step's has not been moved: it is owed by #2017, which stays open for
it. The commands are issue-1891's [Who captures](../issue-1891/README.md#who-captures).

Since [#1949](../issue-1949/README.md) the ground past the edge drains its veil to the floor
across the fall. The veil drains the ground before the water takes it, and the column
leaves 0.13 of that drained ground's light at the reach. So it ended under the open water
beside it: 6 of 255 against the water's 7 out to the reach, west and east, and 5 north of
the map. Now, after the fog, the ground's light and its alpha both scale by what is left of
it as it falls. The composite adds the water's light by what the alpha lost
(`highFrame.ts`), so the pixel reads the ground mixed toward the water it stands in, and
by the 2,000 m reach it is that water whole. The ease is the fall's own, the one the
veil's drain takes (`outerGround.ts` `installOuterFall`).

**Which water it lands on is a call, taken in the open.** A placed exterior mixes to the
backdrop's colour along each fragment's ray ([world-map.md](../../world-map.md) §7.4;
`worldBorder.ts` `borderFadeFragment`). The outer ground mixes to the water at its own
depth, which the composite adds for a solid pixel.

- **The water it stands in (taken).** One multiply, exact with the composite, and the fog
  chunk's own anchor: the water a fragment stands in is always a real depth. Mid-fall it
  stands up to 3 over the open water at Survey, below. At the reach it is the 3,000 m
  water, which matches the backdrop where the ray grades near that depth, as Survey's do.
- **The backdrop behind it, as `borderFadeFragment`.** It lands on the open water exactly
  at any pitch, and mid-fall sits between `main`'s 6 and the water's 7. The outer material
  would need the water's hue texture, the focus depth and the backdrop's span: more
  per-fragment work.

The issue asks for no step under the open water at the reach, and the first meets it at
less cost. A ground that fades from its rim toward deeper water keeps depth as luminance.

## Survey

| `main` | The branch | `main` again |
| --- | --- | --- |
| [main](software/main/08-high-survey.png) | [branch](software/branch/08-high-survey.png) | [main again](software/main-again/08-high-survey.png) |

![Survey brightened four times: main above, the branch below](software/survey-compare.png)

The world area at Survey from x 300 to 1620, `main` above and the branch below,
brightened four times and halved so the steps of 1 of 255 show. On `main` a dark band rings the square past its edge,
under the open water beyond it. On the branch the ground fades into the water with none.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-2017/software/main/08-high-survey.png \
  docs/screenshots/issue-2017/software/branch/08-high-survey.png \
  --floor=docs/screenshots/issue-2017/software/main-again/08-high-survey.png \
  --box=map:652,232,1268,848 --box=west-out:400,232,652,848 --box=north-out:652,52,1268,232
```

| Region | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| The world area | 0.00, nothing moved | 0.75, 15.64% |
| The map's square | 0.00, nothing moved | 0.00, nothing moved |
| West of the square | 0.00, nothing moved | 2.08, 43.63% |
| North of the square | 0.00, nothing moved | 2.08, 50.53% |

Luma of 255 out across each edge, read off the frames as
`--profile` reads them. West along y 545 from x 659, on the map, every 40 px:

| Frame | 659 | 619 | 579 | 539 | 499 | 459 | 419 | 379 | 339 to 59 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | 19 | 14 | 9 | 7 | 6 | 6 | 6 | 6 | 6 to 7 |
| The branch | 19 | 14 | 11 | 10 | 9 | 9 | 8 | 7 | 6 to 7 |

East along y 545 from x 1261, on the map, every 40 px:

| Frame | 1261 | 1301 | 1341 | 1381 | 1421 | 1461 | 1501 | 1541 to 1701 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | 11 | 11 | 7 | 7 | 6 | 6 | 6 | 6 to 7 |
| The branch | 11 | 11 | 9 | 10 | 9 | 9 | 8 | 7 |

North down x 960, every 10 px from the top of the world area to the map's edge:

| Frame | 63 | 73 | 83 | 93 | 103 | 113 | 123 | 133 | 143 | 153 | 163 to 223 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | 7 | 6 | 5 | 5 | 5 | 6 | 7 | 7 | 8 | 9 | 9 to 16 |
| The branch | 8 | 8 | 8 | 8 | 8 | 9 | 10 | 10 | 10 | 10 | 11 to 16 |

On the edge the two agree, so there is no seam. Out from it the branch never stands under
the open water, and it falls to that water's 7 by the reach, west and east. Between, it
stands 1 to 3 over `main`'s ground: the water the composite adds there is the water at the
ground's own depth, lighter than the open water's past the reach. North the reach is off the frame, and the ground reads 8
where `main` dipped to 5.

## The other cameras do not move

[issue-1891's frames.mjs](../issue-1891/frames.mjs), two takes of `main` at `57070dfa`
and one of the branch. Home, Close and gate 6's low camera look east from the west rim,
and no ground past the edge is in them. Low draws no ground past the edge at all.

| Camera | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| Home, Low | 0.04, 0.61% | 0.02, 0.25% |
| Close, Low | 0.09, 0.73% | 0.04, 0.51% |
| Low, Low | 0.08, 1.25% | 0.04, 0.46% |
| Survey, Low | 0.00, nothing moved | 0.00, nothing moved |
| Home, High | 0.04, 0.60% | 0.02, 0.24% |
| Close, High | 0.09, 0.72% | 0.04, 0.51% |
| Low, High | 0.08, 1.25% | 0.04, 0.46% |

Every pair stands inside `main`'s own floor, which is the water's flakes. Calls and
triangles are the same in both trees at all eight frames (`readings.json`): High's Survey
draws 75 calls and 859,091 triangles in each.

The clip is [clip-home-to-survey.mp4](software/clip-home-to-survey.mp4): the camera moved
from Home up and out to Survey at High on the branch, at 1280 × 720, six times the speed
the rasteriser drew it.

## Reproduce

With the dev servers running (`npm run dev`):

```bash
SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-2017/software/branch --steps docs/screenshots/issue-1891/frames.mjs
```

`main`'s two takes ran the same command at `57070dfa` before the change.

## Related

[art-direction.md](../../art-direction.md#the-crater-from-above) ·
[issue-1949](../issue-1949/README.md) · [issue-1891](../issue-1891/README.md) ·
[world-map.md](../../world-map.md) §7.4
