# Issue 2333, as built: the Commune's and the Knights' lamp glass is dull

Every lamp on the 40 hulls and 16 yards of the Pelagia Commune and the Hadron Knights now wears its glass at a
roughness of 0.9 ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)), the number the
[Consortium](../../issue-2296/step-3/README.md) and the [Directorate](../../issue-2248/step-5/README.md) already
have. The owner took it on Look Calls on 26 December 2026. [The count before it and the trial](../README.md) stand on
the page before this one.

A software rasteriser drew every frame here (SwiftShader, the live client, 26 December 2026): `main` at `c27021d10`
against the change. The run on the GTX 1070 is owed, on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## What a script counted

As before: each model turned right round at High in steps of 10°, from 18° over the water, with every light out. A
view burns at 12 pixels over luma 200, in a frame of 480 × 270.

| Views that burn | The Commune, before | Built | The Knights, before | Built |
| --- | ---: | ---: | ---: | ---: |
| Hulls, of 720 | 0 | 0 | 4 | 0 |
| Yards, of 288 | 7 | 0 | 14 | 0 |
| Worst view | 316 px | 0 px | 367 px | 4 px |

[counts.json](counts.json) holds every view.

**From 10°, the lowest a player's camera goes, none burns either.** The 11 models that burned from 18° were turned
round there as well. The most a view holds is 10 px, and it is no lamp: the Knights' pale alloy catches light on a
gantry's cap of their Foundry, where [#2258](../../issue-2258/step-1/README.md)'s run on the GTX 1070 read 8. The
Offertory's and the Slipway's plates hold 8.

## The frames

The ships run silent by the player's own key, from the nearest a player's camera goes, and yards are lit as they
always are. At the same eight cameras the build draws what [the trial](../README.md#the-frames) drew: at most 0.47 %
of a frame differs by more than 2 of 255, specks of drifting snow.

![The silent Responsory and Cruiser and the same two at rest, before and built: silent, the white strips on their lamps are gone, and at rest the lamps are violet](ships.jpg)

![The Knights' Vent Tap and Foundry and the Commune's Vent Tap and Slipway, before and built: the lamps that were washed nearly white are violet on the Knights' and green on the Commune's](yards.jpg)

One model serves both qualities, so Low has it too:

![The silent Responsory and Cruiser and both Vent Taps at Low, before and built](low.jpg)

| Near-white pixels in the picture | Before | The trial | Built | Low, before | Low, built |
| --- | ---: | ---: | ---: | ---: | ---: |
| The Responsory, silent | 167 | 0 | 0 | 161 | 0 |
| The Cruiser, silent | 161 | 0 | 0 | 161 | 0 |
| The Responsory at rest | 286 | 124 | 124 | | |
| The Cruiser at rest | 85 | 0 | 0 | | |
| The Knights' Vent Tap | 5,108 | 0 | 0 | 5,108 | 0 |
| The Knights' Foundry | 1,598 | 2 | 2 | | |
| The Commune's Vent Tap | 4,347 | 0 | 0 | 4,348 | 0 |
| The Commune's Slipway | 1,549 | 0 | 0 | | |

What is left on the Responsory at rest is its searchlight and the motes in it.

![Home, Close and Survey with the HUD on and the Knights' twenty hulls silent, before and built: they look the same](play.jpg)

**From Home, Close and Survey nothing moves.** The flash shows from low alone. The near-white pixels there are the
HUD's words and the rings round the selected hulls, most where two cross: 390, 258 and 669 before and 390, 258 and
671 built, and on the Commune 356, 248 and 527 before and 357, 248 and 528 built ([play.py](play.py)).

[The clip](pass.mp4), before above built, passes the silent Responsory from 18°, 48 stills at 12 a second. Its bow
lamps flash white in 10 of them before, and in none built.

## What moved in the models

86 lamps' materials, 42 on the Commune's and 44 on the Knights', each from a roughness of 0.1 to 0.4 to 0.9, and
nothing else in the 56 files ([moved.mjs](moved.mjs)): every shape is the same byte for byte, and so is every lamp's
place, size, colour and strength. The Spore Veil's haze was dull already and stays so.

`claddingInk.test.ts` holds all four navies to it: nothing on any of the 106 models, lit or not, is glossier than
0.74, and no lamp is glossier than its navy's plate. Handed the models of `main` it fails.

The Chorister's portrait in the Knights' colours was stale before this
([#2342](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2342)). All ten portraits of the two navies were
taken again with the change, and it is the only one that looks any different.

## Taking them again

```bash
node docs/screenshots/issue-2333/built/moved.mjs c27021d10
git apply docs/screenshots/issue-2333/staging.patch     # on a branch that is never pushed
STAGE=roster .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2333/lamps-out.mjs knights <out-dir>
node docs/screenshots/issue-2333/silent.mjs knights <frames>/knights-built Responsory:18/10 Cruiser:18/-5 VentTap:18/350 Foundry:18/40
MODELS=c27021d10 QUALITY=low node docs/screenshots/issue-2333/silent.mjs commune <frames>/commune-low-before VentTap:18/10
python3 docs/screenshots/issue-2333/built/sheet.py <frames> <out-dir>
node docs/screenshots/issue-2333/built/play.mjs knights <built-dir>
node docs/screenshots/issue-2333/built/play.mjs knights <clip-dir> pass
python3 docs/screenshots/issue-2333/built/play.py <before-dir> <built-dir> <out.jpg>
```

`MODELS=<revision>` draws the models of that revision. [run.sh](run.sh) takes the whole run on the named GPU, both
trees, with [#2374's wall](../../issue-2374/built/README.md) and gate 6's timing.

Related: [graphics-standards.md](../../../graphics-standards.md), gate 3 ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md), "A lamp's glass" ·
[invariants.md](../../../invariants.md), whose row on the glass and the plate of every model holds this
