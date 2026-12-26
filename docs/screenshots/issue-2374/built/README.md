# Issue 2374, as built: the wall under a map's edge is open water

At High the wall under a map's edge now draws as the water behind it
([#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374);
[art-direction.md](../../../art-direction.md), "The water is a medium"). The owner picked it on Look Calls on
26 December 2026, over Low's wall. [The two options](../README.md) stand on the page before this one.

A software rasteriser drew every frame here (SwiftShader, the live client, 1,920 × 1,080, 26 December 2026): `main`
at `c27021d10` against the change. The run on the GTX 1070 is owed, on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![Before, from a low camera outside the Ventfront Divide: a black wall under the edge line, and a straight line at its foot where the blue water starts](in-before.jpg)

![Built, the same camera: the water under the edge line is one dark blue, and the edge line alone says where the map ends](in-built.jpg)

| Of 255 | The wall | The water under it | Widest step down the frame |
| --- | --- | --- | ---: |
| Before | (0, 1, 4) | (1, 8, 20) | 10.2 |
| **Built** | (1, 8, 22) | (1, 8, 20) | 0.9 |
| The option as it was shown | (1, 8, 22) | (1, 8, 20) | 0.9 |

**It is the option that was picked.** From the edge line down, 0.10 % of the low camera's frame differs from the
option's by more than 2 of 255: specks of drifting snow, 11 pixels at most.

![Home and Close over the west and the south edge, before and built: the black band under the edge line, down to the console and past its foot, is the water's blue. Survey looks the same](play.jpg)

[The clip](wall.mp4), before above built, backs out over the west edge and comes down to 12 degrees.

- **It still hides what lies under the ground.** The wall writes its depth, as it did.
- **It is water from any eye.** `waterMedium.test.ts` holds its pixel to one with no ground in it, light for light,
  over 720 lines from twelve places, six of them under the surface, with the wall 200 m to 9 km off.
- **Nothing else moves at High, and at Low nothing does.** Low's wall reads (4, 10, 18) in both takes of `main` and
  in the change's. Below, the share of the pixels that move by more than 2 of 255. What moves is snow, fish and the
  marks of a match, and `main` moves as much from itself:

| Part of the frame | `main` against itself | `main` against the change |
| --- | ---: | ---: |
| High, a low camera, over the edge line | 0.46 % | 0.49 % |
| High, Home, the ground inside the west edge | 0.15 % | 0.15 % |
| High, Close, the ground inside the west edge | 0.21 % | 0.30 % |
| High, Home, the ground inside the south edge | None | None |
| High, Close, the ground inside the south edge | 0.09 % | 0.18 % |
| High, Survey, the map | 0.83 % | 1.08 % |
| High, Survey, the open water beside it | None | None |
| Low, a low camera, the wall and the water under it | 0.08 % | 0.10 % |
| Low, Close, the west edge's wall | 0.05 % | 0.07 % |
| Low, Home, the south edge's wall | None | None |
| Low, Close, the south edge's wall | 0.08 % | 0.12 % |

## Taking them again

```bash
node docs/screenshots/issue-2374/wall.mjs built <built-dir>        # the servers of the tree to film
node docs/screenshots/issue-2374/wall.mjs built <clip-dir> clip
QUALITY=low node docs/screenshots/issue-2374/wall.mjs built <low-dir>
python3 docs/screenshots/issue-2374/built/sheet.py <main-dir> <built-dir> <option-dir> <out-dir>
node tools/render-stack/framediff.mjs <main>.png <built>.png --floor=<main-again>.png --area=frame --box=wall:<box>
```

The three takes at Low are here for the low camera and for Close, `main`, `main` again and built:

```bash
cd docs/screenshots/issue-2374/built/low
node ../../../../../tools/render-stack/framediff.mjs in-base.png in-built.png \
  --floor=in-base-again.png --area=frame --box=wall:0,700,1920,1080
node ../../../../../tools/render-stack/framediff.mjs close-base.png close-built.png \
  --floor=close-base-again.png --area=frame --box=wall:420,800,1500,850
```

The table's other boxes, from its top: `0,60,1920,410`, `420,300,1500,690`, `420,300,1500,740`, `420,300,1500,760`,
`420,300,1500,650`, `620,215,1300,865` and `200,260,600,860` at High, and `420,800,1500,850` and `420,710,1500,850`
for the south edge at Low.

[The GPU run](../../issue-2333/built/run.sh) takes all of it on the named GPU, with gate 6's timing.

Related: [art-direction.md](../../../art-direction.md) · [map-visuals.md](../../../map-visuals.md) ·
[invariants.md](../../../invariants.md), whose row on the open water round a map holds this ·
[issue-2361](../../issue-2361/README.md)
