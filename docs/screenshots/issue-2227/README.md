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
offered for acceptance. `UNPACED=1` with `QUALITY=high` adds gate 6's queued reading to
`readings.json`, and `CLIP=1` with `RECORD_VIDEO=<dir>` and motion on records the clip.

Related: [art-direction.md](../../art-direction.md)
