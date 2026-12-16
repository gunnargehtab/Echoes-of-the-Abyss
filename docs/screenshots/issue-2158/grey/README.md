# Grey plate in 0.45 of the ink: software frames (#2158)

Every frame under `software/` and in the sheets here is SwiftShader's, in headless Chromium,
at the default graphics quality save `high-base-branch.png`, at High, and at 1440 × 900. They
guide a round and are not for acceptance. The GTX 1070's are in [`gpu/`](gpu), each navy at
Low, and [`gpu-high/`](gpu-high), the Consortium and the Knights at High, taken on
16 December 2026 at `394aa4ed`.
The rule is in [asset-prompts-3d.md](../../../asset-prompts-3d.md), Block 2b,
"Grey plate wears less of the ink".

## The target

The owner picked the middle of three on 15 December 2026, from builds not committed:
grey plate at 0.70 of the ink as built, at 0.45 and at 0.20.

- [target-caisson.png](target-caisson.png): one Caisson at 450 m, four times size.
- [target-close.png](target-close.png): the Consortium's opening force at Close, 1,800 m.
- [target-hadron-close.png](target-hadron-close.png): the Knights', where nothing is to
  move. It was drawn before the pale lift, so its alloy is darker than the branch's.

The targets stand on another camera centre than the frames below: all four hulls of the
opening force, where the frames centre on three. So a sheet sets a crop of the pick beside
crops of the frames matched by eye, and no reading here differences a target.

## The frames

The base is a4936a3e, this branch before the grey build and with the pale lift, taken
twice. The branch is 810c26f4.

```bash
.claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2158/grey/capture.mjs <out-dir> bathyarch hadron
.claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2158/grey/capture.mjs <out-dir> directorate pelagia
ffmpeg -framerate 12 -i <out-dir>/clip-bathyarch/%03d.png -pix_fmt yuv420p <out-dir>/clip-home-to-hulls.mp4
```

The script centres on the three hulls that hold station. Centred on all four, as
`issue-2151/capture.mjs` centres, two takes of one build stood 15 pixels apart, since
the Harvester is under way.

- `software/base`, `software/base-take2`: each navy at 450 m (`hulls`) and Close, with
  its lamp readings.
- `software/branch`: each navy at 450 m, Close, Home and Survey. The Consortium's are
  [Home](software/branch/bathyarch-home.png), [Close](software/branch/bathyarch-close.png),
  [Survey](software/branch/bathyarch-survey.png) and
  [450 m](software/branch/bathyarch-hulls.png), and
  [the clip](software/branch/clip-home-to-hulls.mp4) dollies from Home to 450 m.
- `software/branch-take2`: the Consortium and the Knights again, at 450 m and Close.
- [caisson-base-branch-target.png](caisson-base-branch-target.png): the middle Caisson
  of `bathyarch-hulls.png` at four times size, the base over the branch over the pick.
- [bastion-base-branch-target.png](bastion-base-branch-target.png): the Consortium's
  Bastion and Foundry at Close, the base and the branch over the pick and the 0.20 panel.
- [close-base-branch.png](close-base-branch.png): every navy at Close, the base beside
  the branch: the Consortium, the Directorate, the Commune, the Knights.

A teal patch of lit water lies on one hull or structure a take, as #2157's frames found.
On the branch's first take it lies on the Consortium's Bastion and tints the dome's lit
side, and on its second it does not, so the sheets and the Close reading below use the
second.

Low has no unchanged frame: both qualities move, as the fade and the pale lift do.
[high-base-branch.png](high-base-branch.png) is the Consortium at Close with the Graphics
quality set to High (`QUALITY=high` before the capture command), the base beside the
branch, one take of each, so it has no floor. The teal patch lies on the branch's dome
there as well.

## What a script reads

The plate moved, in colour and not in value, and nothing beside it. Each pixel's largest
channel difference, out of 255; the floor is the base against its second take.

```bash
S=docs/screenshots/issue-2158/grey/software
node tools/render-stack/framediff.mjs $S/base/bathyarch-hulls.png $S/branch/bathyarch-hulls.png \
  --floor=$S/base-take2/bathyarch-hulls.png --box=caisson:590,355,860,450 --box=water:330,460,540,660
node tools/render-stack/framediff.mjs $S/base/bathyarch-close.png $S/branch-take2/bathyarch-close.png \
  --floor=$S/base-take2/bathyarch-close.png --box=bastion:580,150,830,350 \
  --box=foundry:895,165,1120,320 --box=water:200,450,500,650
```

| Frame | Region | Pair | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- | --- |
| 450 m | Caisson | floor | 0.01 | 0.08% |
| 450 m | Caisson | base against the branch | 1.51 | 20.00% |
| 450 m | Water | floor | 0.00 | 0.08% |
| 450 m | Water | base against the branch | 0.02 | 0.10% |
| Close | Bastion | floor | 0.00 | 0.00% |
| Close | Bastion | base against the branch | 4.10 | 50.44% |
| Close | Foundry | floor | 1.01 | 1.43% |
| Close | Foundry | base against the branch | 3.01 | 43.18% |
| Close | Water | floor | 0.00 | 0.00% |
| Close | Water | base against the branch | 0.00 | 0.00% |

With the patch on the dome, the first take's Bastion reads 5.46 and 52.62%.

A line down through the Caisson's fore deck, luma of 255, reads the same on all three
frames at every one of its 81 steps, to within 1. So the share moved chroma and left
the register where the recolour put it:

```bash
node tools/render-stack/framediff.mjs $S/base/bathyarch-hulls.png $S/base-take2/bathyarch-hulls.png \
  $S/branch/bathyarch-hulls.png --profile=830,365,830,445
```

The Knights' alloy did not move: pale alloy wears the lesser share, 0.20, and not the
product. Two of their finishes did, and neither is in these frames: `alloy_dim`, on the
Sentinel turret alone, now wears 0.45, and `dark_steel`, on seven models, 0.68. On the
chart's sprite their alloy's seams under a sheet wear 0.45 where they wore 0.70. With `--box=escort:590,340,870,460` on `hadron-hulls.png` the Clarion reads 0.01 against
a floor of 0.02, and with `--box=bastion:560,70,880,350` on `hadron-close.png` their
Bastion reads 0.06, nothing moved over 2, against a floor of 0.37.

The Directorate and the Commune moved a little, as Block 2b's table has them: the
Directorate's `weld_steel` now wears 0.45 and its trench blacks 0.66, and the Commune's
`grown_steel` 0.48. At Close the Directorate's Foundry reads 3.73 and 12.32% against a
floor of 1.71 and 2.73% (`--box=foundry:890,110,1100,330`, which stops short of the
contact log), and the Commune's reads 2.73 and 10.17% against 1.82 and 3.87%
(`--box=foundry:890,220,1130,330`). The Reed at 450 m reads 0.01 against 0.03
(`--box=reed:590,340,870,460` on `pelagia-hulls.png`), and each navy's Bastion reads at
its floor, 0.70 against 0.58 and 0.39 against 0.32 (`--box=bastion:560,70,880,350` on
`directorate-close.png` and `pelagia-close.png`).

The lamps did not move: each own hull's glow ink and resting strength in
`software/base/*-readings.json` equal the branch's, which is gate 3. A Harvester's live
SIG differs between takes with what it is doing.
