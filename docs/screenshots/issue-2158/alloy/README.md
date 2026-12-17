# Pale alloy at 1.5 times the register: software frames (#2158)

Every frame under `software/` and in the sheets here is SwiftShader's, in headless Chromium,
at the default graphics quality, 1440 × 900. They guide a round and are not for acceptance.
The GTX 1070's are under `gpu/`, taken on 16 December 2026 at `394aa4ed`: the Knights'
[hulls beside the frame sent back](gpu/knights/hulls-before-after-x2.png),
[Home](gpu/knights/home.png), [Close](gpu/knights/close.png),
[Survey](gpu/knights/survey.png), [450 m](gpu/knights/hulls.png) and
[the clip](gpu/knights/clip-home-to-hulls.mp4). The Commune's are in
[the grey set](../grey/gpu), the same tree.
The rule is in [asset-prompts-3d.md](../../../asset-prompts-3d.md), Block 2b,
"A pale finish stands over the register".

## The target

The owner picked the middle of three on 15 December 2026, from builds not committed:
the alloy as built, at 1.5 times the register and at twice.

- [target-clarion.png](target-clarion.png): one Clarion at 450 m, four times size.
- [target-close.png](target-close.png): the Knights' opening force at Close, 1,800 m.
- [target-pelagia.png](target-pelagia.png): the Commune's, whose spore pods are the other
  pale finish.

## The frames

`main` is acbf2f08, taken twice, and the branch is the same tree with the lift.

```bash
.claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2151/capture.mjs <out-dir> hadron pelagia
.claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2033/capture.mjs <out-dir>
ffmpeg -framerate 12 -i <out-dir>/clip/%03d.png -pix_fmt yuv420p <out-dir>/clip-home-to-hulls.mp4
```

- `software/main`, `software/main-take2`, `software/branch`: each navy with a pale finish
  at 450 m (`hulls`) and Close, with its lamp readings.
- `software/knights`: a Clarion, a Herald and a Responsory on the branch at
  [Home](software/knights/home.png), [Close](software/knights/close.png),
  [Survey](software/knights/survey.png) and [450 m](software/knights/hulls.png), and
  [the clip](software/knights/clip-home-to-hulls.mp4) from Home to 450 m.
  `software/knights-main` is `main` at 450 m and Close.
- [clarion-main-branch-target.png](clarion-main-branch-target.png): the right-hand
  Clarion of `hadron-hulls.png` at four times size, `main` over the branch over the pick.
- [close-main-branch.png](close-main-branch.png): the Knights and the Commune at Close.
- [knights-hulls-main-branch.png](knights-hulls-main-branch.png): the three hulls at 450 m.

A teal patch of lit water lies on the Knights' Bastion on `main` and on the Commune's on
the branch. It comes and goes between takes of one build, as #2157's frames found.

Low has no unchanged frame: both qualities move, by the option the pull request takes,
as the fade does. [high-main-branch.png](high-main-branch.png) is the same capture with
the Graphics quality set to High, one take of each, so it has no floor: the Knights'
escorts at 450 m, then the Knights and the Commune at Close.

## What a script reads

The alloy moved, and nothing beside it. Each pixel's largest channel difference, out of
255, on the left-hand Clarion of `hadron-hulls.png` and on the open water between the
two hulls; the floor is `main` against its second take.

```bash
S=docs/screenshots/issue-2158/alloy/software
node tools/render-stack/framediff.mjs $S/main/hadron-hulls.png $S/branch/hadron-hulls.png \
  --floor=$S/main-take2/hadron-hulls.png --box=clarion:100,400,420,520 --box=water:450,250,620,620
```

| Region | Pair | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| Clarion | floor | 0.00 | 0.05% |
| Clarion | `main` against the branch | 3.11 | 16.45% |
| Water | floor | 1.44 | 28.62% |
| Water | `main` against the branch | 0.01 | 0.18% |

The water's floor is the lit patch, which the second take of `main` holds and the other
two do not. A line down through that Clarion, luma of 255, reads the same on both takes
of `main` at every step. On the branch the alloy's steps rise and the crystal's and the
indigo's do not:

```bash
node tools/render-stack/framediff.mjs $S/main/hadron-hulls.png $S/main-take2/hadron-hulls.png \
  $S/branch/hadron-hulls.png --profile=260,440,260,490
```

| Steps | What the line crosses | `main` | `main` again | Branch |
| --- | --- | --- | --- | --- |
| 11 to 16 | Alloy, in shade | 35 to 32 | 35 to 32 | 48 to 44 |
| 17 to 23 | Crystal and indigo | 52, 47, 62, 148, 61, 27, 4 | the same | the same |
| 25 to 28 | Alloy, lit | 151, 168, 169, 155 | the same | 174, 188, 190, 178 |

At Close the same two readings hold on a structure of each navy. The Knights' Foundry,
whose shells are alloy:

```bash
node tools/render-stack/framediff.mjs $S/main/hadron-close.png $S/branch/hadron-close.png \
  --floor=$S/main-take2/hadron-close.png --box=foundry:800,190,1040,330
```

| Region | Pair | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| Foundry | floor | 0.57 | 0.90% |
| Foundry | `main` against the branch | 4.57 | 22.66% |

And a line down through the pod on the Commune's Bastion
(`--profile=643,188,643,222` on the three `pelagia-close.png`). Across the pod, steps 6
to 23, the two takes of `main` lie within 3 of each other and the branch reads 14 to 19
over the first. On the shell under it, steps 29 to 34, all three read within 1, so the
lit patch is not on this line.

The lamps did not move: each own hull's glow ink and resting strength in
`software/main/*-readings.json` equal the branch's, which is gate 3.
