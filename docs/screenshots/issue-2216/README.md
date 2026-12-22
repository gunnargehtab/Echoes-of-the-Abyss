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

## What to judge

- **The shadow on dark ground.** Its edge is soft, so it sits closer to a dune's trough than the
  hard disc did ("The vents, lower", under the Corvette).
- **The rig's fall is quiet here.** The crater's fleet hangs at 300 m, where a back loses 5%. It
  has no frame yet of a hull at depth.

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

Related: [art-direction.md](../../art-direction.md)
