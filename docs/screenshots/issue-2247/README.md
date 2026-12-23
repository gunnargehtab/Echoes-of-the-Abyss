# Issue 2247: the ridges mixed with the old dunes, and fainter cracks

[#2247](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2247): on 23 December 2026
the owner judged [issue-2227](../issue-2227/README.md)'s frames. The long ridges went back:
"iterate once more - a mixture of both designs might be appealing". The vent floor's cracks were
to be fainter, and a reef's square blocks to stay. The rule is in
[art-direction.md](../../art-direction.md#long-ridges-and-cracked-basalt).

**"Both designs" is read as the dunes before #2227 and the ridges after it.** The target is
still [the painted seabed](../issue-2227/target.png), and the cameras are
[issue-2227's](../issue-2227/README.md#cameras).

## What changed

- **A ridge is finer and lighter.** Its shade is at half its strength 22 m up the slope, where it
  was 38, and it takes 0.75 of a dune's depth.
- **The old dunes are back between the ridges**, at 0.45 of their depth, on their own 110 m,
  wandering as far as they did.
- **A crack is half as deep.** Its plates and widths are the same.

## The frames

GTX 1070, headed Edge, 1920 × 1080, High, 23 December 2026, at `1f6fd196`. Every drive exited 0
on the first try with no console error. **The owner accepted the ridges and the cracks as built
the same day.** "Before" is the frame the owner judged, and the dunes' is older still.

| Camera | The dunes | The ridges alone | The mixture |
| --- | --- | --- | --- |
| Home | [frame](../issue-2227/gpu/home-before.jpg) | [frame](../issue-2227/gpu/home-after.jpg) | [frame](home-after.jpg) |
| Shelf | [frame](../issue-2227/gpu/shelf-before.jpg) | [frame](../issue-2227/gpu/shelf-after.jpg) | [frame](shelf-after.jpg) |
| Plain | [frame](../issue-2227/gpu/plain-before.jpg) | [frame](../issue-2227/gpu/plain-after.jpg) | [frame](plain-after.jpg) |
| Reef | [frame](../issue-2227/gpu/reef-before.jpg) | [frame](../issue-2227/gpu/reef-after.jpg) | [frame](reef-after.jpg) |
| Low | [frame](../issue-2227/gpu/low-before.jpg) | [frame](../issue-2227/gpu/low-after.jpg) | [frame](low-after.jpg) |
| Survey | [frame](../issue-2227/gpu/survey-before.jpg) | [frame](../issue-2227/gpu/survey-after.jpg) | [frame](survey-after.jpg) |
| The crater's Home | [frame](../issue-2227/gpu/crater-before.jpg) | [frame](../issue-2227/gpu/crater-after.jpg) | [frame](crater-after.jpg) |

| Camera | No cracks | Cracks as first built | Fainter |
| --- | --- | --- | --- |
| Vents | [frame](../issue-2227/gpu/vents-before.jpg) | [frame](../issue-2227/gpu/vents-after.jpg) | [frame](vents-after.jpg) |
| Field | [frame](../issue-2227/gpu/field-before.jpg) | [frame](../issue-2227/gpu/field-after.jpg) | [frame](field-after.jpg) |
| Edge | [frame](../issue-2227/gpu/edge-before.jpg) | [frame](../issue-2227/gpu/edge-after.jpg) | [frame](edge-after.jpg) |

[The three grounds side by side](shelf-three.jpg), the Shelf at its own size: the dunes, the
ridges alone, the mixture. [The clip](clip.mp4) flies over the ridges and in to the cracks.

Down x 1200 of the Shelf, a ridge's foot reads 5.6 of 255 where it read 4.5, and a dune between
the ridges about 11 where it read 4.0. Open silt reads 20 in all three. The Shelf's box, x 440
to 1200 and y 560 to 860, has a mean of 16.3, between the dunes' 12.9 and the ridges' 18.1.

## How strong the dunes are

`RIDGE.DUNES` is the number to move. The frames at 0.25 and 0.55 were staged on the same GPU
with that number alone changed on the silt. The ones at 0.55 also have cracks at 0.08 in place
of 0.1, which shows only in the corner of basalt at Home.

| Dunes at | Shelf | Home |
| --- | --- | --- |
| 0.25 of their depth | [frame](shelf-fewer-dunes.jpg) | [frame](home-fewer-dunes.jpg) |
| **0.45, as built** | [frame](shelf-after.jpg) | [frame](home-after.jpg) |
| 0.55 | [frame](shelf-more-dunes.jpg) | [frame](home-more-dunes.jpg) |

[Dunes on the ridges' own wave](home-locked-dunes.jpg), three to a ridge, at 0.35 of the old
depth, were staged too, with a `RIDGE.LIP` of 45 and a `RIDGE.SKIRT` of 0.05. They look much
like the mixture as built at Home. The old dunes were taken because they are the design the owner named,
and because they do not stand at the same places between every pair of ridges.

## Gate 6

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn: `7ba1ae86`, which
is `main` with the ridges alone, against `1f6fd196`. The budget is 8 ms at ratio 1.

| Camera | Ratio 1, before | After | Ratio 1.5, before | After |
| --- | --- | --- | --- | --- |
| Home | 2.43, 2.46 | 2.45, 2.47 | 4.70, 4.75 | 4.78, 4.75 |
| Shelf | 2.77, 2.78 | 2.77, 2.78 | 5.46, 5.52 | 5.48, 5.50 |
| Plain | 1.92, 1.94 | 1.96, 1.95 | 3.84, 3.83 | 3.85, 3.83 |
| Vents | 2.27, 2.28 | 2.28, 2.29 | 4.62, 4.61 | 4.61, 4.64 |

**The mixture adds 0.03 ms at most at ratio 1, and 0.04 at 1.5**, about what two runs of one tree
differ by. It adds no texture read, no pass and no draw. [timing.json](timing.json) has every
reading. These four cameras are the dearest one, open silt at two depths, and basalt.

## Low does not move

[low-program.mjs](../issue-2227/low-program.mjs) prints the line it printed before #2227 and
after it, so Low compiles the same text and reads the same texels:

```text
survey-ink:seabed-detail-5 fragment 1348cafa6d3877a5 vertex c44db01ee62091d9 cells bd49df4ed707045b
```

By pixels, at the Shelf, with a second take of `7ba1ae86` as the floor:

```bash
node tools/render-stack/framediff.mjs docs/screenshots/issue-2247/low/shelf-before-a.png \
  docs/screenshots/issue-2247/low/shelf-after.png \
  --floor=docs/screenshots/issue-2247/low/shelf-before-b.png --over=0 --box=silt:0,262,1920,870
```

| Region | Pair | Mean difference | Moved |
| --- | --- | --- | --- |
| The playfield | before against before | 0.53 | 2.80% |
| The playfield | before against after | 0.75 | 3.15% |
| The silt | before against before | 0.00 | 0.00% |
| The silt | before against after | 0.00 | 0.00% |

The playfield's extra 0.35 points are the contact log, which held a different number of lines.
With x 1560 on and y 52 to 230 left out, the pair moves 1.35% of the playfield and the floor
1.34%.

## The promotion run

Taken once the look was accepted, the same day on the same GPU, at `576f983b`, which draws what
`1f6fd196` drew. Thirteen drives exited 0 on the first try with no console error.

| Camera | Deuteranopia | Protanopia | Tritanopia |
| --- | --- | --- | --- |
| Shelf | [deut](promotion/shelf-deuteranopia.jpg) | [prot](promotion/shelf-protanopia.jpg) | [trit](promotion/shelf-tritanopia.jpg) |
| Vents | [deut](promotion/vents-deuteranopia.jpg) | [prot](promotion/vents-protanopia.jpg) | [trit](promotion/vents-tritanopia.jpg) |

- **The palettes.** The ridges, the dunes and the cracks take light away and add no colour, so
  they stand as they do in the standard palette. The lights round them change: the vents' pools
  go salmon in deuteranopia and protanopia and gold in tritanopia, and a crack crosses each as a
  dim line.
- **Reduced motion.** Two shots 20 s apart, by [held.mjs](held.mjs), with the snow off, over
  y 262 to 870, which leaves out the panels. Held, no pixel of the Shelf's ground moves
  ([a](promotion/held-shelf-a.png), [b](promotion/held-shelf-b.png)). At the Vents 0.37% do
  ([a](promotion/held-vents-a.png), [b](promotion/held-vents-b.png)): two spots of glow, and
  nothing of the floor. With motion on, 77% and 81% do (Shelf [a](promotion/moving-shelf-a.png),
  [b](promotion/moving-shelf-b.png); Vents [a](promotion/moving-vents-a.png),
  [b](promotion/moving-vents-b.png)).
- **The station table** is [Gate 6](#gate-6) above. Nothing drawn has changed since.
- **Every number shows.** Six might not have, so each was taken off alone and the frames drawn
  again. The table reads them over the same rows, a ridge's at the Shelf and a crack's at the Vents.

| Taken off | Camera | Pixels moved | By more than 2 of 255 | Two takes of the build, moved |
| --- | --- | --- | --- | --- |
| `RIDGE.SKIRT` to 0 | Shelf | 42.86% | 0.00% | 0.00% |
| `RIDGE.MEANDER`'s fine half to 0 | Shelf | 54.20% | 20.52% | 0.00% |
| `CRACK.BEND`'s fine half to 0 | Vents | 39.68% | 9.71% | 0.35% |
| `CRACK.MEET` to 0.001 | Vents | 15.58% | 6.94% | 0.35% |
| `CRACK.EDGE` to 0 | Vents | 61.79% | 10.10% | 0.35% |
| `CRACK.EDGE_M` to 12 | Vents | 48.87% | 2.72% | 0.35% |

`SKIRT` is the faintest: it moves two fifths of the Shelf by 3 of 255 at most. The other numbers
are the shapes themselves: where each lies, how long, wide and deep it is, and how quiet the
silt between is.

```bash
bash docs/screenshots/issue-2247/promotion.sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2247/promotion/held-shelf-a.png \
  docs/screenshots/issue-2247/promotion/held-shelf-b.png --over=0 --box=ground:0,262,1920,870
node tools/render-stack/framediff.mjs docs/screenshots/issue-2247/promotion/base-vents-1.png \
  .dev-loop/2247/spec/guard-meet/04-high-vents.png \
  --floor=docs/screenshots/issue-2247/promotion/base-vents-2.png --over=2 --box=ground:0,262,1920,870
```

The last reads a row of the table, `--over=0` its first figure. The build's two takes are kept:
Shelf [1](promotion/base-shelf-1.png), [2](promotion/base-shelf-2.png) and Vents
[1](promotion/base-vents-1.png), [2](promotion/base-vents-2.png).

[promotion.sh](promotion.sh) takes all thirteen in 12 minutes.

## Taking them again

[issue-2227's run.sh](../issue-2227/gpu/run.sh) takes every drive here:

```bash
export OUT=.dev-loop/2247/run BEFORE=7ba1ae86 AFTER=1f6fd196
R=docs/screenshots/issue-2227/gpu/run.sh
bash $R frames-before frames-after frames-before-b crater-before crater-after clip
FRAMES=home,shelf,plain,vents bash $R time{1,15}-{before,after}-{1,2}
```

Related: [art-direction.md](../../art-direction.md)
