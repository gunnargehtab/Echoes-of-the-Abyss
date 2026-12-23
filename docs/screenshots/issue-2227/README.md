# Issue 2227: long ridges and cracked basalt

[#2227](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2227): on 22 December
2026 the owner compared the seabed painted behind the HUD directions with the game's, and
picked two things from it: "Cracks and ridges". The rule is in
[art-direction.md](../../art-direction.md#long-ridges-and-cracked-basalt).

## The target

![The painted seabed](target.png)

`target.png` is [world.png](../../concept-art/hud-materials/world/world.png), 1920 × 1080, a
byte copy.

What transfers:

- **The cracks**, x 180 to 700 and y 810 to 1060: cooled plates between dark seams, some wide
  and some hairlines, that run out into the silt round them.
- **The ridges**, y 600 to 920 from edge to edge: a few long crests with shade under each,
  wandering, and gone at their ends. The silt between them is calm.

What does not:

- **The light.** It is painted from one side, with a pale edge on each seam and crest. There
  is no sun below the Lid ([art-direction.md](../../art-direction.md#two-layers-two-laws),
  limit 1), so nothing in the game lifts a crest.
- **The rest of the scene**: the shafts, the rust, the scarp, the tiered rock and its stones.
  The owner picked two things.

## Cameras

All on the Ventfront Divide at High with the HUD on, held by [frames.mjs](frames.mjs).

| Frame | Camera | What it is for |
| --- | --- | --- |
| Home | 1,400 / 1,400, 2,600 m, 55° | The match's opening dolly and pitch over the western start |
| Shelf | 1,150 / 2,050, 900 m, 40° | The kelp shelf beside the base: ridges near |
| Plain | 3,000 / 1,800, 1,500 m, 45° | Ridges on open water's floor, at 2,600 m |
| Vents | 3,950 / 3,400, 600 m, 45° | The cracked floor near: the round's Close |
| Field | 3,950 / 3,400, 1,100 m, 35° | The vent field at [issue-1853](../issue-1853/README.md)'s camera |
| Edge | 3,950 / 2,800, 700 m, 45° | Where the basalt gives out into silt |
| Reef | 2,580 / 3,300, 900 m, 45° | Calm silt over a coral reef's own relief |
| Low | 1,400 / 1,400, 3,500 m, 12° | Gate 6's low camera |
| Survey | 4,000 / 4,000, 18,000 m, 88° | The whole map |

The vents and the plain stand outside the fleet's hearing when a match opens, and the acoustic
veil drains ground nobody hears. So every frame here has the player's Acoustic veil setting at
0, which draws that ground as a hull in hearing of it would leave it.

## The named GPU's run

Taken 23 December 2026 on the GTX 1070, headed Edge at 1920 × 1080: `20d630647`, the tree
before the change, against `1b738dae5`, the merged one. Fourteen drives exited 0 on the first
try with no console error. The clip is a second take: the first recording ended early. The owner
judged these on 23 December 2026 and asked for one more build, which
[issue-2247](../issue-2247/README.md) holds.

| Camera | Before | After | What shows |
| --- | --- | --- | --- |
| Home | [before](gpu/home-before.jpg) | [after](gpu/home-after.jpg) | A few long ridges where the shelf was striped and blotched |
| Shelf | [before](gpu/shelf-before.jpg) | [after](gpu/shelf-after.jpg) | Two ridges cross the frame, each a hard line with a broad shade under it |
| Plain | [before](gpu/plain-before.jpg) | [after](gpu/plain-after.jpg) | A few ridges in place of a dozen dunes, near black in both |
| Vents | [before](gpu/vents-before.jpg) | [after](gpu/vents-after.jpg) | Plates and cracks, wide and hairline, plainest in each vent's pool |
| Field | [before](gpu/field-before.jpg) | [after](gpu/field-after.jpg) | The floor holds between the vents, under the hazard's red |
| Edge | [before](gpu/edge-before.jpg) | [after](gpu/edge-after.jpg) | The cracks run out past the coast one by one |
| Reef | [before](gpu/reef-before.jpg) | [after](gpu/reef-after.jpg) | One ridge and clean ripples; the coral's upright bands show |
| Low | [before](gpu/low-before.jpg) | [after](gpu/low-after.jpg) | Ridges edge on, over the shelf's cliff |
| Survey | [before](gpu/survey-before.jpg) | [after](gpu/survey-after.jpg) | Nothing of the layer shows |
| The crater's Home | [before](gpu/crater-before.jpg) | [after](gpu/crater-after.jpg) | The silt round the vent is calmer |

[The camera over the ridges and in to the cracks](gpu/clip.mp4), with motion on. The rest hold
reduced motion.

### The three things to judge

- **By tone alone a ridge is as dark as a cliff.** At the Shelf, down x 1200, open silt reads
  20 of 255 and the foot of the ridge 4.9. At the Low camera the shelf's cliff reads 4 to 5
  just under its lip. A dune's trough read 5.2 at the same place, so this is no darker than
  before. What tells them apart is that a ridge's shade fades back to the same silt, and a
  cliff's does not. [The two together](gpu/cliff-crop.png): ridges on the left, the cliff on
  the right.
- **The crests are broader than the painting's.** [The painting, then the
  Shelf](gpu/crest-beside-target.png), both at their own size: its crests are thin lines with a
  pale edge, and the game's are a wide dark band.
- **A reef's blocks show a little more.** The upright bands on the coral stand in both frames.
  The scours that broke them up are gone.

The silt draws lighter, as the software frames had it: the Shelf's box goes from a mean of
12.9 to 18.1, and the Plain's from 2.6 to 3.7.

### Gate 6

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. The budget is
8 ms at ratio 1.

| Camera | Ratio 1, before | After | Adds | Ratio 1.5, before | After | Adds |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 2.44, 2.45 | 2.47, 2.47 | 0.03 | 4.68, 4.75 | 4.78, 4.75 | 0.05 |
| Shelf | 2.73, 2.80 | 2.81, 2.79 | 0.04 | 5.37, 5.38 | 5.50, 5.49 | 0.12 |
| Plain | 1.91, 1.94 | 1.97, 1.94 | 0.03 | 3.76, 3.76 | 3.85, 3.83 | 0.08 |
| Vents | 1.97, 2.02 | 2.30, 2.27 | 0.29 | 4.00, 3.97 | 4.64, 4.68 | 0.68 |
| Field | 2.01, 2.07 | 2.31, 2.27 | 0.25 | 3.91, 3.89 | 4.56, 4.57 | 0.67 |
| Edge | 1.91, 1.94 | 2.16, 2.12 | 0.22 | 3.77, 3.76 | 4.26, 4.27 | 0.50 |
| Reef | 2.00, 1.95 | 2.08, 2.09 | 0.11 | 3.89, 3.85 | 4.14, 4.10 | 0.25 |
| Low | 2.24, 2.22 | 2.32, 2.28 | 0.07 | 4.17, 4.18 | 4.38, 4.33 | 0.18 |
| Survey | 2.10, 2.08 | 2.11, 2.08 | 0.01 | 3.77, 3.76 | 3.80, 3.81 | 0.04 |

**Every camera is well inside the 8 ms.** The dearest is the Shelf, at 2.80 ms and 5.50 at
ratio 1.5. At Home, the Shelf, the Plain and the Survey the change adds at most 0.04 ms at
ratio 1. **On basalt it adds up to 0.29 ms, and 0.68 at ratio 1.5**: the nine reads. That is more than
the 0.15 and 0.30 ms
[the silt detail was held to](../../graphics-standards.md#6-performance-one-world-scene-on-measured-budgets)
before High was built, at cameras that have no vent field in them. On 23 December
2026 the owner ruled that over a vent field the 8 ms alone binds.

Calls and triangles move with the fauna in view, on both trees alike. One queued frame in
three of the 72 windows ran 13 to 14 ms, two of them on the old tree. [timing.json](gpu/timing.json)
has every reading.

### Low, on the GPU

Nine cameras at Low, `framediff.mjs --over=0` over the playfield, with a second take of the
old tree as the floor. **The two trees differ by less than the old tree does from itself at
every camera**: 0.50% to 1.07% of pixels against 1.09% to 2.30%. At the Shelf nothing under
row 178 moves, so the silt is the same to the pixel. [Low at the
Shelf](gpu/low-quality-shelf.jpg) is the merged tree's.

[run.sh](gpu/run.sh) takes every drive above in about an hour, with [clip.mjs](gpu/clip.mjs)
for the clip.

## The software frames

**A software rasteriser drew every frame below** (SwiftShader, 1920 × 1080, reduced motion):
`main` at `20d630647` before, this branch after. They guided the work and are not offered for
acceptance.

| Camera | Before | After | What to look at |
| --- | --- | --- | --- |
| Home | [before](software/home-before.jpg) | [after](software/home-after.jpg) | The stripes and blotches on the shelf are a few ridges |
| Shelf | [before](software/shelf-before.jpg) | [after](software/shelf-after.jpg) | Ridges near: shade from the crest down, ripples in the troughs |
| Plain | [before](software/plain-before.jpg) | [after](software/plain-after.jpg) | Two ridges cross the plain where a dozen dunes did, on the darkest silt that carries much of them |
| Vents | [before](software/vents-before.jpg) | [after](software/vents-after.jpg) | Wide cracks and hairlines, dark in each vent's pool |
| Field | [before](software/field-before.jpg) | [after](software/field-after.jpg) | The floor holds between the vents |
| Edge | [before](software/edge-before.jpg) | [after](software/edge-after.jpg) | The cracks end one by one past the dashed coast |
| Reef | [before](software/reef-before.jpg) | [after](software/reef-after.jpg) | The coral's square blocks show more |
| Low | [before](software/low-before.jpg) | [after](software/low-after.jpg) | Ridges edge on |
| Survey | [before](software/survey-before.jpg) | [after](software/survey-after.jpg) | Nothing of the layer shows, as before |

[The camera from the shelf to the vents](software/clip.mp4), at 1280 × 720, taken as stills, a
step each.

The free-water crater takes the same silt. Its Home camera, by
[issue-2216](../issue-2216/README.md)'s module: [before](software/crater-before.jpg) and
[after](software/crater-after.jpg).

## What to judge

- **Does a ridge or a crack read as a cliff?** In the lit frame either can stand darker than a
  cliff's face. The accepted dunes' troughs could too, but a ridge starts at a harder line, and
  the vent floor had nothing this dark.
- **Are the crests fine enough?** The painting's are thin lines, each with a pale edge and a
  little shade. The game's shade is broader and darker, some 40 m across at half its strength,
  and nothing here may lift an edge. `RIDGE.LIP` is the number that draws it finer.
- **The silt draws lighter.** Fewer hollows take its light. In luma of 255 (Rec. 709 weights
  on the pixels as they are encoded), x 440 to 1200 and y 560 to 860 of the Shelf goes from a
  mean of 12.8 to 18.0, and x 560 to 1500 and y 320 to 860 of the Plain from 2.5 to 3.5. The
  palest silt hardly moves: by the 95th percentile it is 21.2 on the shelf in both, and 4.8
  and 4.9 on the plain.
- **Coral shows more of its own relief.** The dunes and blotches half hid it. A reef's square
  blocks and the crater rim's terraces are in the bake, on `main` too, and the calmer silt
  leaves them in plain sight.
- **The cracks are dark, as the painting's are.** [environments.md](../../environments.md)
  calls them magma-lit. Here the light they stand in is the vents'.

## Low does not move

Only High's lit ground compiles what changed. [low-program.mjs](low-program.mjs) hashes the
text of Low's ground program and the texels it reads, and prints one line on `main` and on
this branch:

```text
survey-ink:seabed-detail-5 fragment 1348cafa6d3877a5 vertex c44db01ee62091d9 cells bd49df4ed707045b
```

By pixels, at the Shelf camera, with a second take of `main` as the floor. Above y 262 the
Harvester works and the HUD's marks move, in the floor as in the pair; below it is silt:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-2227/low/shelf-main-a.png \
  docs/screenshots/issue-2227/low/shelf-branch.png \
  --floor=docs/screenshots/issue-2227/low/shelf-main-b.png --over=0 --box=silt:0,262,1920,870
```

| Region | Pair | Mean difference | Moved |
| --- | --- | --- | --- |
| The playfield | `main` against `main` | 0.69 | 6.03% |
| The playfield | `main` against the branch | 0.73 | 6.09% |
| The silt | `main` against `main` | 0.00 | 0.00% |
| The silt | `main` against the branch | 0.00 | 0.00% |

## Taking the frames

With the game running (`.claude/skills/run-game`), on each tree:

```bash
QUALITY=low,high VIEW_W=1920 VIEW_H=1080 \
  SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"acousticVeil":0}' \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?map=ventfront-divide' \
  --out <dir> --steps docs/screenshots/issue-2227/frames.mjs
```

On the named GPU, headed (`--headed --channel msedge`), that run's High frames are the ones
offered for acceptance, and [run.sh](gpu/run.sh) takes them all. `UNPACED=1` with `QUALITY=high` adds gate 6's queued reading to
`readings.json`, and `CLIP=1` with `RECORD_VIDEO=<dir>` and motion on records the clip.

Related: [art-direction.md](../../art-direction.md)
