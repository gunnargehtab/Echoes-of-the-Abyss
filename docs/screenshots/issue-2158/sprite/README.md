# The chart's sprite reads the finish (#2158)

The sprite is a canvas 2D bake of the committed maps, drawn here in headless Chromium, and
two takes of `main` are byte-identical. The meshes beside them are
SwiftShader's, drawn in headless Chromium at the default graphics quality and 1440 × 900.
They guide a round and are not for acceptance.
The rule is in [asset-prompts-3d.md](../../../asset-prompts-3d.md), Block 2b, "Both
renderers read the share off the finish".

## The target

[target-call.png](target-call.png) is the frame the call was put on, from Look Calls on
15 December 2026: the Knights' sprites from the roster sheet, twice size. The Responsory
wears a trim sheet and the Clarion does not. The owner picked "the sprite reads the finish,
not the pixel, so a trim sheet no longer moves its ink".

So the target is the mesh's share: each finish wears the same share of the ink on the sprite
as on its mesh. `packages/frontend/test/finishMap.test.mjs` holds it per pixel, from the
committed maps, for the Responsory's pale alloy, the Caisson's dark hull and the Clarion's
alloy as the control.

## The frames

`main` is 2a906e53. The branch is 0cf6abd8, whose maps and sprite code the later commits do
not touch.

```bash
git worktree add .dev-loop/main-tree 2a906e539
node docs/screenshots/issue-2158/sprite/sprites.mjs .dev-loop/main-tree <out>/main.png
node docs/screenshots/issue-2158/sprite/sprites.mjs .dev-loop/main-tree <out>/main-take2.png
node docs/screenshots/issue-2158/sprite/sprites.mjs . <out>/branch.png
```

- [main.png](main.png), [main-take2.png](main-take2.png), [branch.png](branch.png): the
  Responsory and the Clarion in the Knights' ink, the Reed in the Commune's and the Caisson
  in the Consortium's, at their own pixels on the chart's black.
- [responsory-x2.png](responsory-x2.png): the Responsory at twice size, `main` beside the
  branch. On `main` the wing plates' seams read violet. On the branch they read as darker
  grey on grey alloy, as the Clarion's do.
- [sheet-cells-main-branch.png](sheet-cells-main-branch.png): four cells of the roster sheet
  at three times size, `main` over the branch: the Responsory, the Clarion, the Reed and the
  Caisson.
- [mesh-main-branch.png](mesh-main-branch.png): the Responsory, the Reed and the Caisson,
  each as a mesh at 450 m beside its sprite on `main` and on the branch.
- `software/knights`: the Clarion, the Herald and the Responsory at
  [Home](software/knights/home.png), [Close](software/knights/close.png),
  [Survey](software/knights/survey.png) and [450 m](software/knights/hulls.png), and
  [the clip](software/knights/clip-home-to-hulls.mp4) from Home to 450 m.
- `software/opening`: the Commune's Reeds and the Consortium's Caissons at 450 m.

```bash
.claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2033/capture.mjs <out>/knights
ffmpeg -framerate 12 -i <out>/knights/clip/%03d.png -pix_fmt yuv420p <out>/knights/clip-home-to-hulls.mp4
node docs/screenshots/issue-2151/capture.mjs <out>/opening bathyarch pelagia
```

The mesh's code is untouched, so its frames are what the sprite is held to, not a change.
Low has no unchanged frame: this is gate 4's recolour, which both qualities share (#2161).

## What a script reads

Each pixel's largest channel difference, out of 255. The floor is `main` against its
second take.

```bash
S=docs/screenshots/issue-2158/sprite
node tools/render-stack/framediff.mjs $S/main.png $S/branch.png --floor=$S/main-take2.png \
  --area=frame --box=responsory:0,0,404,157 --box=clarion:404,0,784,157 \
  --box=reed:784,0,1086,157 --box=caisson:1086,0,1466,157
```

| Region | Floor | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| Whole strip | 0.00, 0.00% | 0.61 | 7.49% |
| Responsory | 0.00, 0.00% | 2.07 | 26.89% |
| Clarion | 0.00, 0.00% | 0.00 | 0.00% |
| Reed | 0.00, 0.00% | 0.00 | 0.00% |
| Caisson | 0.00, 0.00% | 0.16 | 0.31% |

The roster sheet moves in the Responsory's cell and in a few dozen pixels of Consortium
cells. A second take of `main`'s sheet (`node tools/hull-maps/sheet.mjs` in the worktree)
is byte-identical to the committed one, so its floor is nothing.

```bash
git show 2a906e539:docs/concept-art/roster-sheet.png > <out>/sheet-main.png
node tools/render-stack/framediff.mjs <out>/sheet-main.png docs/concept-art/roster-sheet.png \
  --area=frame --box=consortium:0,0,1600,388 --box=commune:0,388,1600,760 \
  --box=directorate:0,760,1600,1132 --box=knights:0,1132,1600,1504 \
  --box=responsory:486,1250,643,1338
```

| Region | Mean of 255 | Moved over 2 |
| --- | --- | --- |
| Whole sheet | 0.03 | 0.11% |
| Consortium | 0.08 | 0.03% |
| Commune | 0.00 | 0.00% |
| Directorate | 0.00 | 0.00%, the light scout's 4 pixels |
| Knights | 0.03 | 0.40% |
| The Responsory's cell | 1.24 | 17.20% |

Three albedos also came current in the re-bake: `spark`, and the structures `bastion` and
`refinery`. Their GLBs changed in #1501 and their maps were not re-baked. Those move the
sprites' value, not their ink.

## The share, by model

What `inkModelAlbedo` gives each opaque pixel, read off the finish against off the albedo,
for the 31 models whose finish map differs from their albedo. Every other model's two maps
are byte-identical, so its sprite cannot move.

| Model | Pixels | Mean moved | Moved over 0.02 | Most |
| --- | --- | --- | --- | --- |
| Responsory | 23,038 | 0.074 | 80.4% | 0.25 |
| Reed | 6,235 | 0.000 | 0.0% | 0.01 |
| Light scout, Directorate | 5,982 | 0.010 | 22.1% | 0.05 |
| 28 Consortium models | 1,533 to 265,175 | 0.001 to 0.015 | 1.3% to 34.2% | 0.05 to 0.17 |

The Responsory's pale alloy wore 0.29 of the ink off its albedo on average, and wears 0.20
off its finish, its mesh's share. Every finish the Reed shows from above is a strong colour,
which keeps 0.70 under the Commune's sheet; its pale `spore_pod` draws no pixel of the map.
A Consortium model's dark hull is where the rounding fell: off its albedo, 4,114 of the
Caisson's 8,487 `hull_black` pixels stood more than 0.02 off the mesh's 0.57, with the mean
unchanged.

## Red

With the share read off the albedo again in `bake.ts`, three tests fail: the seam test in
`claddingInk.test.ts` (the seam wears 0.449, not 0.20) and `finishMap.test.mjs`'s Responsory
and Caisson tests, and 32 pass. With it read off the finish, all 35 of the two files pass.

```bash
cd packages/frontend
node --import tsx --import ./test/support/viteAssets.mjs --test test/claddingInk.test.ts test/finishMap.test.mjs
```

## Related

[asset-prompts-3d.md](../../../asset-prompts-3d.md) (Block 2b) ·
[art-direction.md](../../../art-direction.md) (the trim sheet) ·
[../grey/README.md](../grey/README.md) · [../alloy/README.md](../alloy/README.md)
