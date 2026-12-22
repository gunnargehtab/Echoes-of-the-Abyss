# Issue 2216: the light on and around a hull

[#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216): the owner's frame of
21 December 2026, "The lighting and shade seems off on and around the hull." Three steps answer
it in [art-direction.md](../../art-direction.md): "The rig falls with depth", "A hull beside a
source" and "A hull's shadow on the ground".

![The owner's frame, cropped to the game](target-before.jpg)

It is the free-water crater (`?study=free-water`) at High, in its opening pose, on a phone. The
Light Scout hangs 164 m in plan from the vents, the Corvette 109 m, and both 66 drawn metres
over the floor.

## The named GPU's run

Taken 22 December 2026 on the GTX 1070, headed Edge at 1920 × 1080 and pixel ratio 1:
`b094d667f`, the tree before the change, against `ff7ff25a3`, the merged one. Every reading
below is from a drive that exited 0 with no console error. One Ventfront drive failed its
first try and passed its second; its log was not kept.

**The owner accepted all of it as built on these frames, on 22 December 2026**, the soft
shadow on dark ground included.

| Camera | Before | After | What shows |
| --- | --- | --- | --- |
| The vents | [before](gpu/vent-close-before.jpg) | [after](gpu/vent-close-after.jpg) | The scout's own shape on the glow in place of a grey disc, and the glow keeps its orange |
| The vents, lower | [before](gpu/vent-low-before.jpg) | [after](gpu/vent-low-after.jpg) | The same from 10° |
| The Corvette from the vents | [before](gpu/vent-side-before.jpg) | [after](gpu/vent-side-after.jpg) | Its lit flank turns warm, most along the keel, and its back keeps its ink |
| Home | [before](gpu/home-before.jpg) | [after](gpu/home-after.jpg) | The match's opening camera |
| Close | [before](gpu/close-before.jpg) | [after](gpu/close-after.jpg) | A warm rim under the Corvette |
| Low camera | [before](gpu/low-before.jpg) | [after](gpu/low-after.jpg) | Nothing moves |
| Survey | [before](gpu/survey-before.jpg) | [after](gpu/survey-after.jpg) | Nothing new shows |
| [Two deep Corvettes](staging-deep.patch) | [before](gpu/deep-before.jpg) | [after](gpu/deep-after.jpg) | The rig's fall, at 1,350 m on the left and 900 m on the right |
| [Two turned Corvettes](staging-turned.patch) | [before](gpu/turned-before.jpg) | [after](gpu/turned-after.jpg) | Each shadow has its hull's shape and heading |

[The camera from Home to the vents and round the Corvette](gpu/clip.mp4), with motion on.

### The two things to look at

![The ground under the Corvette from the vents, lower, three times size: the old disc, the shadow, and no shadow](gpu/dark-ground-x3.png)

- **The shadow on dark ground takes as much light as the disc did, and is harder to find.**
  Above, from the top: the disc, the shadow, and the merged tree with its shadow switched
  off. Where each darkens that ground by 3 of 255 or more, the disc takes 23% of its
  luminance and the shadow 27%, over about half the disc's area. The edge is what went: the
  ground's own ripples and trough run from 14 to 30 there, a wider span than the shadow's 6,
  so a soft shape reads as one more trough. Over the vents' glow it reads plainly.
- **The rig's fall keeps the outline.** At 900 m the hull's cladding draws 9% darker and at
  1,350 m 6%, by mean luminance over its green pixels. Both stay well over the water round
  them: 36 and 20 of 255, against 7 and 11.

### Gate 6

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. The budget is
8 ms. The crater is read at issue-1845's four cameras and Ventfront at `capture.mjs`'s.

| Camera | Crater, before | Crater, after | Ventfront, before | Ventfront, after |
| --- | --- | --- | --- | --- |
| Home | 3.31, 3.36 | 3.33, 3.36 | 2.21, 2.22 | 2.26, 2.25 |
| Close | 3.36, 3.36 | 3.41, 3.44 | 2.62, 2.63 | 2.72, 2.73 |
| Low | 2.69, 2.79 | 2.73, 2.76 | 2.24, 2.23 | 2.28, 2.24 |
| Survey | 2.89, 2.89 | 2.90, 2.89 | 2.08, 2.13 | 2.12, 2.11 |

**It costs at most 0.1 ms**, by the mean of the two runs: 0.10 at Ventfront's Close, 0.07 at
the crater's and no more than 0.04 elsewhere. The crater's readings are a second take, at `QUEUE_STEPS=24000`: at the module's
12,000 the load ran out before the unqueued frame at Home and Close, so that take does not
count. [timing.json](gpu/timing.json) has every reading, the loads and worst frames included.

### Low

Seven cameras at Low, with a second take of the old tree as the floor: at most 4 pixels of
the playfield differ in any, each by 1 of 255. The floor differs by 3 at the survey and by
none elsewhere. [Low at Home](gpu/low-quality-home.jpg) is the merged tree's.

### The promotion run

Taken once the look was accepted, the same day on the same GPU and the merged tree. Five
drives exited 0 with no console error.

| Camera | Deuteranopia | Protanopia | Tritanopia |
| --- | --- | --- | --- |
| The vents | [deut](gpu/vent-close-deuteranopia.jpg) | [prot](gpu/vent-close-protanopia.jpg) | [trit](gpu/vent-close-tritanopia.jpg) |
| The Corvette from the vents | [deut](gpu/vent-side-deuteranopia.jpg) | [prot](gpu/vent-side-protanopia.jpg) | [trit](gpu/vent-side-tritanopia.jpg) |

- **The palettes.** The Corvette's keel turns the vent's colour in each. In deuteranopia and
  protanopia the flank over it goes mauve, between the vent's and the navy's blue, and the
  back, fins and tail stay blue. In tritanopia it goes khaki, as in the standard palette. The
  scout's shadow reads on the glow in all three.
- **Reduced motion.** Two shots 20 s apart at Close and at Home, by
  [held.mjs](../issue-2154/held.mjs), read by `node tools/render-stack/framediff.mjs <a> <b>
  --over=8`. Held, 0.00% of pixels move by more than 8 of 255
  ([close-a](gpu/held-close-a.png), [close-b](gpu/held-close-b.png),
  [home-a](gpu/held-home-a.png), [home-b](gpu/held-home-b.png)). With motion on, 7.40% and
  5.76% do ([close-a](gpu/moving-close-a.png), [close-b](gpu/moving-close-b.png),
  [home-a](gpu/moving-home-a.png), [home-b](gpu/moving-home-b.png)).
- **The station table** is [Gate 6](#gate-6) above. Nothing drawn has changed since that tree.
- **Two limits no frame shows.** `HULL_SHADOW.OVERHEAD_M` and `GROW_M` were each taken off in
  the shadow's shader, and the nine High cameras above drawn again. Outside the match clock
  and the dock's scope, no pixel moved by more than 1 of 255 without `OVERHEAD_M`. Without `GROW_M`, 14 pixels on a ridge in the deep frame moved
  by 2 to 4. So neither was accepted by eye, and both stay TUNABLE.

[run.sh](gpu/run.sh) takes every drive above, in about 30 minutes, with
[clip.mjs](gpu/clip.mjs) for the clip.

## The software frames, all at High

**A software rasteriser drew every frame below** (SwiftShader, 1920 × 1080, reduced motion).
They guided the work and are not offered for acceptance.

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
