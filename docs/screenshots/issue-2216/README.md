# Issue 2216: the light on and around a hull

[#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216): the owner's frame of
21 December 2026, "The lighting and shade seems off on and around the hull." Three steps answer
it in [art-direction.md](../../art-direction.md): "The rig falls with depth", "A hull beside a
source" and "A hull's shadow on the ground".

![The owner's frame, cropped to the game](target-before.jpg)

It is the free-water crater (`?study=free-water`) at High, in its opening pose, on a phone. The
Light Scout hangs 164 m in plan from the vents, the Corvette 109 m, and both 66 drawn metres
over the floor.

**A software rasteriser drew every frame below** (SwiftShader, 1920 × 1080, reduced motion).
They guide the work and are not offered for acceptance. The named GPU's run is owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The frames, all at High

| Camera                      | Before                                   | After                                  | What to look at                                                                   |
| --------------------------- | ---------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| The vents                   | [before](software/vent-close-before.jpg) | [after](software/vent-close-after.jpg) | The grey disc on the glow is the scout's own shape, and the glow keeps its orange |
| The vents, lower            | [before](software/vent-low-before.jpg)   | [after](software/vent-low-after.jpg)   | The same from 10°                                                                 |
| The Corvette from the vents | [before](software/vent-side-before.jpg)  | [after](software/vent-side-after.jpg)  | Its lit flank turns warm, most at the edges, and keeps its ink                    |
| Home                        | [before](software/home-before.jpg)       | [after](software/home-after.jpg)       | The match's opening camera                                                        |
| Close                       | [before](software/close-before.jpg)      | [after](software/close-after.jpg)      | A warm rim under the Corvette, on the vents' side                                 |
| Survey                      | [before](software/survey-before.jpg)     | [after](software/survey-after.jpg)     | The whole map: nothing new shows                                                  |

[The camera from Home to the vents and round them](software/clip.mp4).

Two more, each on a fleet staged by a patch beside this file, `main` against the branch:

| Staging                                                                            | Before                               | After                              | What to look at                                                         |
| ---------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------- | ----------------------------------------------------------------------- |
| [Two Corvettes at 1,350 m and 900 m](staging-deep.patch)                           | [before](software/deep-before.jpg)   | [after](software/deep-after.jpg)   | The rig's fall: the hull at 900 m draws 8% darker and its outline holds |
| [Two turned Corvettes at 300 m and 540 m over a 600 m floor](staging-turned.patch) | [before](software/turned-before.jpg) | [after](software/turned-after.jpg) | Each shadow turns with its hull                                         |

The turned frame divided by the same frame with no shadow is
[the shadows alone](software/turned-shadow-alone.png): tight under the low hull on the left,
soft under the high one on the right. The white shapes are the hulls, which stand in front.

## What to judge

- **The shadow over a glow.** It is on the canvas, so it dims the vent's water, which no hull
  overhead would. Kept to the ground it is truer and faint: with that ground wholly black, a
  scout's shadow takes 1, 7 and 16 of 255 off the frame's red, green and blue. As built it
  takes 33, 17 and 11.
- **The shadow on dark ground.** Its edge is soft, so it sits closer to a dune's trough than the
  hard disc did ("The vents, lower", under the Corvette).
- **The scout itself hardly moves** in the owner's own pose. The Corvette is where the vent's
  light shows.

## Low does not move

Six cameras at Low against `main`, by `tools/render-stack/framediff.mjs --over=0`, with a second
take of `main` as the floor: 0.00% of pixels moved in each, and 0.00% in the floor. Home's
three takes are in `low/`:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-2216/low/home-main-a.png \
  docs/screenshots/issue-2216/low/home-branch.png \
  --floor=docs/screenshots/issue-2216/low/home-main-b.png --over=0
```

## Taking the frames

With the game running (`.claude/skills/run-game`), at each quality:

```bash
QUALITY=high VIEW_W=1920 VIEW_H=1080 \
  SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"graphicsQuality":"low"}' \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
  --out <dir> --steps docs/screenshots/issue-2216/frames.mjs
```

A staged pair adds `STAGING=deep` or `STAGING=turned`, with its patch applied.

Related: [art-direction.md](../../art-direction.md)
