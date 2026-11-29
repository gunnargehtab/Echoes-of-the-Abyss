# The High slice: a hull's shadow on another hull (#1928)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull)), beside
[the target frame](../issue-1799/README.md) at its three cameras, in the free-water crater
with the HUD on.

**The named GPU drew every frame here**: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in Edge, headed, on
29 November 2026. The branch is `claude/issue-1928-hull-shadow-on-hull` at `8e8060d3`,
over `main` at `86e1c735`. The look is in development and not accepted. Acceptance is the
owner's, at [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637)'s
run.

**The set is not whole.** The machine ran short of memory during the capture, and the
run was stopped after its first four drives. [Not taken](#not-taken) lists what is owed.

## The staging

The study's own fleet stands no hull behind another in a beam. Every frame here was taken
with [staging.patch](staging.patch) applied to the server, which is never committed:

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

What the target shows and these do not: white light where these are the navy's green
(limit 3).

## The shadow is on the Harvester, and nowhere else

Each pair is `main` against the branch, beside two takes of `main` for the noise. Reduced
motion held the camera and the bodies. The snow was drawn, and stands a little elsewhere
from one page load to the next.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/main/10-high-shadow.png \
  docs/screenshots/issue-1928/gpu/staged/branch/10-high-shadow.png \
  --floor=docs/screenshots/issue-1928/gpu/staged/main-again/10-high-shadow.png \
  --box=harvester:777,437,1240,651 --box=corvette:324,456,777,765
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/main/07-high-close.png \
  docs/screenshots/issue-1928/gpu/staged/branch/07-high-close.png \
  --floor=docs/screenshots/issue-1928/gpu/staged/main-again/07-high-close.png \
  --box=harvester:759,467,1009,571 --box=corvette:532,471,759,577 \
  --box=cruiser:0,535,579,851 --box=scout:1571,510,1695,577
```

Mean of 255, `main` against `main` and then `main` against the branch:

| Region | Shadow | Close | Home |
| --- | --- | --- | --- |
| The world area | 0.04, 1.86 | 0.05, 0.41 | 0.02, 0.15 |
| The Harvester | 0.05, 26.93 | 0.06, 14.04 | 0.04, 10.86 |
| The Corvette | 0.05, 0.18 | 0.06, 0.25 | 0.04, 0.17 |
| The Cruiser | off the frame | 0.03, 0.13 | 0.05, 0.18 |
| The Light Scout | off the frame | 0.06, 0.23 | 0.04, 0.14 |

Home's boxes are `harvester:938,560,1063,648`, `corvette:801,593,897,675`,
`cruiser:527,640,779,797` and `scout:1197,691,1309,755`. Each box is the hull's own in
`readings.json`, the Corvette's cut where the Harvester's begins.

The Harvester moves by 11 to 27 of 255. Every other hull moves by 0.13 to 0.25, which is
what Low moves by between the same two trees ([Low does not move](#low-does-not-move)),
where no beam is thrown. The Corvette has nothing between it and the lamp, and is lit as
it was. [The difference map](gpu/staged/diff-high-shadow-main-vs-branch.png) is the
Harvester's whole silhouette and flakes of snow.

The shadow only takes light away. A profile across the Harvester reads it:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/main/10-high-shadow.png \
  docs/screenshots/issue-1928/gpu/staged/branch/10-high-shadow.png --profile=850,540,1180,540
```

From step 10 to step 300 of that line, which crosses the hull, `main`'s luma has a mean of 86.0
of 255 and the branch's 23.5. The branch stands over `main` by more than 2 on none of the
291 steps.

## What the frame costs

Queued GPU time at High, unpaced, in milliseconds: four runs interleaved branch, `main`,
`main`, branch, each the whole module on the staged fleet, which draws the frame's cap of
six beams.

| Camera | `main` | The branch |
| --- | --- | --- |
| Home | 4.10, 4.26 | 4.37, 4.20 |
| Close | 4.44, 4.88 | 4.75, 4.51 |
| Low | 2.77, 2.98 | 2.98, 2.95 |
| Survey | 2.93, 3.17 | 3.11, 3.24 |
| Shadow | 4.71, 4.91 | 5.00, 6.06 |

Gate 6's 8 ms holds at every camera in all four runs. The branch's mean stands 0.09 to
0.13 ms over `main`'s at Home, Low and Survey, and 0.03 ms under it at Close. At the
Shadow camera its first run stands 0.19 ms over `main`'s mean. Two runs of one tree
differ by 0.03 to 0.44 ms, so the step's cost is not told from the noise, and is under
0.2 ms. The Low quality read 1.24 to 1.85 ms in all four, within 0.14 ms at each camera,
so the runs compare.

The reading left out is the second branch run's Shadow camera, 6.06 ms queued. Unqueued, the
same station read 4.89 ms with a worst frame of 6.65 ms. Queued, its worst frame was
16.52 ms, and that run's Home had one of 14.56 ms. Gate 6 warns that a queued frame whose
handover outlasts the load reads high, and
[issue-1845](../issue-1845/README.md#what-the-frame-costs) found such frames in both
trees. That run was also the last before the capture was stopped for want of memory. So
the 6.06 is not read as the step's cost, and it is inside the budget either way.

Calls and triangles are the same in both trees at every camera: 76 and 864,289 at Home
and Close at High. The step adds no pass, no draw and no texture. A cladding fragment in a
cone now asks up to eight capsules, and asks them before it reads the ground's heights,
so a face in a hull's shadow reads no height at all.

## Low does not move

Low throws no beam: `frames.mjs` asserts it at every camera. Calls and triangles are the
same in both trees at all five cameras. Low's template carries nothing of this step, and
`packages/frontend/test/hullLight.test.ts` holds that it draws the template's own
geometry.

The pixels, on the `01` to `05` frames of the four runs, mean of 255 over the world area:

| Camera | `main` against `main` | The branch against the branch | `main` against the branch |
| --- | --- | --- | --- |
| Home | 0.02 | 0.23 | 0.08 |
| Close | 0.05 | 0.40 | 0.18 |
| Low | 0.04 | 0.46 | 0.16 |
| Survey | 0.00 | 0.00 | 0.00 |
| Shadow | 0.04 | 0.34 | 0.16 |

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/main/02-low-close.png \
  docs/screenshots/issue-1928/gpu/staged/branch/02-low-close.png \
  --floor=docs/screenshots/issue-1928/gpu/staged/main-again/02-low-close.png
node tools/render-stack/framediff.mjs docs/screenshots/issue-1928/gpu/staged/branch/02-low-close.png \
  docs/screenshots/issue-1928/gpu/staged/branch-again/02-low-close.png
```

`main` against the branch reads over `main`'s own two takes and under the branch's own
two. So the snow accounts for it: a map of the Close pair is flakes and nothing else. The
reading that would say 0.00 is the pair with the water's density at 0, which draws no
flake ([issue-1845](../issue-1845/README.md#low-does-not-move)). It is
[not taken](#not-taken).

## Not taken

The capture was planned as sixteen drives and a clip. The machine ran critically short
of memory after the fourth drive, the dev servers were stopped, and the rest was
abandoned.
Owed, each a drive or two of [frames.mjs](frames.mjs):

- **The clip**, the camera moved from Home to Close at High over the staged fleet.
- **The pairs with no snow**, `"waterDensity":0`, at Low and at High, which read a pair
  to the pixel.
- **The Corvette 150 m off the line**, [staging-open.patch](staging-open.patch), on both
  trees: a hull with nothing between it and the lamp, lit alike in both. Here the
  Corvette's own box and `packages/frontend/test/searchlights.test.ts` stand for it.
- **The study's own fleet**, unstaged, on both trees at High and Low, with its timing.

## Reproduce

With the dev servers running (`npm run dev`) and `git apply
docs/screenshots/issue-1928/staging.patch`, on the named GPU:

```bash
UNPACED=1 HULLS=4 SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' \
  VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --headed --channel msedge --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1928/gpu/staged/branch --steps docs/screenshots/issue-1928/frames.mjs
```

That writes ten frames and `readings.json`, which names every hull's box on the screen,
the capsule it shadows as and each beam's lamp. `main`'s sets are the same command with
`packages/frontend/src` checked out from `main`.
`git checkout -- packages/backend/src/sim/maps/freeWaterSlice.ts` undoes the staging.

## Related

- [The target frame](../issue-1799/README.md) — the cameras, and who captures
- [issue-1836](../issue-1836/README.md) — the accepted step, and a hull's shadow on the
  ground
- [issue-1845](../issue-1845/README.md) — a beam from each lamp, and the hull a mast beam
  lights
- [art-direction.md](../../art-direction.md#a-hulls-shadow-on-a-hull) — the rule, and the
  calls taken
- [graphics-standards.md](../../graphics-standards.md) — gate 6, the two graphics qualities
