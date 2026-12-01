# A lit mote near the eye fades, and does not swell (#1989)

Frames for a look step of the High graphics quality
([art-direction.md](../../art-direction.md#snow-in-a-beam)), beside
[the target frame](../issue-1799/README.md) at its cameras, in the free-water crater with
the HUD on.

**A software rasteriser drew every frame here**: SwiftShader, in headless Chromium, in the
cloud container that built the step. They guide a round and are not offered for
acceptance. The step adds no pass and no per-fragment work, so it carries no timing run
(`dev-loop`'s "Look work"): it draws fewer fragments than `main`, never more.

The snow in a beam had a least drawn size and no greatest. A mote near the eye drew as a
disc tens of pixels across at the beam's whole light. Now a mote that would draw wider
than `MOTES.MAX_PX`, 6 pixels, is drawn at 6 with its light cut by the area it was not
given, as the floor's 1.5 pixels cut the light of the area a mote gains.

## The frame that showed it

[#1845](../issue-1845/README.md#the-manta-in-a-mast-beam)'s staged Cruiser, its mast cone
passing close over the Close camera, taken with
[staging-belly.patch](../issue-1845/staging-belly.patch) applied to the server, which is
never committed.

| `main` | The branch | The difference |
| --- | --- | --- |
| [main](software/belly-main/01-high-close.png) | [branch](software/belly-branch/01-high-close.png) | [map](software/diff-belly-main-vs-branch.png) |

On `main` the cone over the eye is a field of green discs, one of them 36 pixels across
in the profile below. On the branch it is fine points over the same haze. The Cruiser's
far cones, the pools and the manta stand as they were.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1989/software/belly-main/01-high-close.png \
  docs/screenshots/issue-1989/software/belly-branch/01-high-close.png \
  --box=near-cone:1100,60,1920,400 --box=far-cone:1460,520,1800,720
```

| Region | Mean of 255 | Moved over 2 |
| --- | --- | --- |
| The world area | 2.23 | 10.51% |
| The cone over the eye | 8.28 | 37.36% |
| The bow cone and pool at the right, far from the eye | 0.23 | 2.55% |

Across one disc, `--profile=1265,192,1325,192`: on `main` the luma climbs from the cone's
123 to 241 and holds over 160 for 36 steps. On the branch it reads 123 to 137 over 6.

## The target's cameras do not move

The fleet at rest, at Low and at High, with
[issue-1845's frames.mjs](../issue-1845/frames.mjs): two takes of `main` at `819cbe64`
and one of the branch. The coarsest mote reaches the ceiling 346 m down the view on a
1,080-line view. At Close the Harvester's mast cone starts nearer, from its lamp about
336 m down, where a mote keeps 0.94 of its light or more. Every other cone at these
cameras stands farther. A box over the Harvester and its cones at Close High,
`--box=harvester:0,250,1000,800`, reads the pair at 0.32 and 1.28% against a floor of
0.43 and 1.48%.

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-1989/software/main/06-high-close.png \
  docs/screenshots/issue-1989/software/branch/06-high-close.png \
  --floor=docs/screenshots/issue-1989/software/main-again/06-high-close.png
```

| Camera | `main` against `main` | `main` against the branch |
| --- | --- | --- |
| Home, Low | 0.20, 1.59% | 0.13, 1.36% |
| Close, Low | 0.37, 1.31% | 0.28, 1.13% |
| Low, Low | 0.39, 3.09% | 0.26, 2.66% |
| Survey, Low | 0.00, nothing moved | 0.00, nothing moved |
| Home, High | 0.20, 1.58% | 0.13, 1.36% |
| Close, High | 0.37, 1.30% | 0.27, 1.11% |
| Low, High | 0.39, 3.09% | 0.26, 2.66% |
| Survey, High | 0.00, nothing moved | 0.00, nothing moved |

Each pair reads under `main`'s own floor. The moved pixels are the water's flakes, which
stand elsewhere from one page load to the next
([map](software/diff-high-close-main-vs-branch.png)). Passes, calls and triangles are
the same in both trees at all eight frames (`readings.json`).

The clip is [clip-home-to-close.mp4](software/clip-home-to-close.mp4): the staged Cruiser,
the camera moved from Home to Close at High and held there, at 1280 × 720, six times the
speed the rasteriser drew it, and without reduced motion, so the snow sinks.

## Reproduce

With the dev servers running (`npm run dev`):

```bash
QUALITY=low,high SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' \
  VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
  --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-1989/software/branch --steps docs/screenshots/issue-1845/frames.mjs
```

The staged frame is the same with `QUALITY=high FRAMES=close` and the patch applied.
`main`'s frames were taken with `main`'s `beamMotes.ts` and `constants.ts` checked out in
the same tree.

## Related

[art-direction.md](../../art-direction.md#snow-in-a-beam) ·
[issue-1855](../issue-1855/README.md) · [issue-1845](../issue-1845/README.md)
