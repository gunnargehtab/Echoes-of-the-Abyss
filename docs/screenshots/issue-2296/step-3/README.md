# Issue 2296, step 3: the lamps' glass

The glass of every Consortium lamp goes from a roughness of 0.4 to 0.9, on all twenty hulls and the
eight yards, so that a silent ship is dark from low as it is from above
([#2323](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2323); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)). The
owner accepted [the look](../step-2/README.md#on-the-gtx-1070) on 24 December 2026 and took this with
it: "Accept both steps, and dull the lamps' glass too".

**The built ships match the trial on the GTX 1070**, [below](#on-the-gtx-1070). A software rasteriser
drew every other built ship here (SwiftShader, the live client).

## Beside the trial

![The Derrick, the Bulwark, and the Tender below the Caisson from 18 degrees, silent and at rest: the trial on the GTX 1070, and the built ships beside it](trial-beside-built.jpg)

The target is the trial the owner took, the two "a trial" columns of
[lamp-glass.jpg](../step-2/gpu/lamp-glass.jpg): the GTX 1070 drew it, with the number rewritten in each
model as the page fetched it. The built ships are drawn in software at the same cameras.

## What was wrong

A flat lamp is a sheet of glass on a deck, and the rig's rim light stands 17° over the water. At 0.4
the glass mirrored it, so from low a silent ship's floods, panels and skylights shone white. No lamp
made that glow, and here a glow is loudness
([graphics-standards.md](../../../graphics-standards.md) gate 3).
[Step 1's count](../step-1/README.md#what-a-script-measured) of what burns with every lamp out could
not see it, because it dulled the lamps' own glass first.

## What moves

One number on 49 lamp materials. [moved.mjs](moved.mjs) reads the 28 models against `main`'s: their
geometry is the same byte for byte, and nothing else in them differs, so every lamp keeps its place,
its area, its strength and its colour. The chart's maps read no roughness and stay as they are. One
model serves both qualities, so Low moves as High does. The lamps that are dark until a later band had
this glass already.

`packages/frontend/test/claddingInk.test.ts` holds every finish the 28 models carry to the bible's
table, the glass with them, and lets no glass be glossier than the navy's glossiest plate.

## What a script counted

[lamps-out.mjs](../lamps-out.mjs) turns right round each model, in steps of 10 degrees, with every
light out and each lamp's glass as its file has it (`GLASS=1`). It counts the pixels over luma 200,
which only a lamp should reach. A view burns at 12 or more, and counts for the model it frames, whatever
burns in it:

| From 18 degrees | Hulls: views that burn, of 720 | Yards, of 288 | Worst view |
| --- | --- | --- | --- |
| Before | 30, on 9 of 20 | 15, on 5 of 8 | 962 px, the Bulwark |
| Now | 0 | 0 | No pixel over 200 in any view |

The Bulwark burned in 7 views of its 36, the Derrick in 6, the Cruiser and the Foundry in 5 each, and
the Vent Tap in 4. From 10 degrees, the lowest a player gets, the three hulls tried burned in 16 of 108,
the Bulwark, the Derrick and the Tender, and none does now.

[white.mjs](white.mjs) counts near-white pixels in frames from 18 degrees, one bearing each. The GTX
1070 counted the hulls' for the trial. A yard takes no order to go silent, so its lamps are read lit
here and dark above:

| In the frame | Before | Now | The GTX 1070, before | Its trial |
| --- | --- | --- | --- | --- |
| The twenty hulls silent, in eleven frames | 8,783 | 6 | 8,689 | 79 |
| The same at Low | 8,699 | 5 | 8,586 | Not counted |
| The twenty hulls at rest | 8,392 | 603 | 8,092 | 589 |
| The eight yards at rest, in nine frames | 7,397 | 98 | Not counted | Not counted |

The Foundry was the palest yard: 4,345 pixels over its forge floor, a roof seam, its rim strips and a
crane's lamp. All are amber now. What is left at rest is motes in the searchlights and specks in the
water, and no lamp.

## From above

Dull glass gives back less light from above too, so a silent ship's lamps could have gone under their
own paint again, which [step 2](../step-2/README.md) had just mended. They did not.
[paint.mjs](../step-2/paint.mjs) on all twenty hulls, silent, the brightest tenth of the paint against
the middle of the lamps, out of 255:

- **At High** the numbers stand over the lamps on the same two hulls, the Furnace by 5 and the
  Broadside by 8, for 4 and 10. The gear stands under them on all twenty. The Broadside's, level with
  its lamps at 43 to 42, reads 43 to 44.
- **At Low** the paint does on two for three. The Beacon's number was a point over its lamps and is 3
  under. The Broadside's gear is still over, by 2 for 4.
- **No lamp got brighter,** though the middle of a hull's lamps moved, from 6 down on the Chorister to
  10 up on the Gantry. The script takes a pixel for a lamp's where a quarter of what shows is the lamp's
  own light, and glass that mirrors less lets more of a flat lamp in: 2,265 pixels on the Gantry for
  1,115. No hull's paint moved at all.

[readings/](readings/) holds both, and step 2's own are the ones before.

![The twenty hulls silent, from above at High: before and now](silent-above.jpg)

## The frames

![The twenty hulls silent, seen from 18 degrees: before, now, and now at Low](silent-side.jpg)

![The eight yards at rest, seen from 18 degrees: before and now](yards-side.jpg)

[low.mp4](low.mp4) is the clip: the camera past a silent Gantry and a silent Derrick from 18 degrees,
before above now, 48 stills at 12 a second. The Derrick's floods flash white before as it comes abeam.

![The opening fleet, all silent, at Home, Close and Survey with the HUD on: before on the left, now on the right](fleet.jpg)

In a match, from the heights a player mostly plays at, nothing shows. Each side is a match of its own, so
its contacts and its vents differ.

The five hull portraits (`docs/concept-art/renders/`) are shot again. Their rig draws no surface duller
than 0.5, so 0.03 to 0.18 % of their pixels moved.

## On the GTX 1070

Taken 25 December 2026 in Edge at 1,920 × 1,080, the clip at 1,280 × 720: the tree just before this
step's merge, `305af9ec1`, against the merge, `4c57efd0a`.

![Three places from 18 degrees, silent and at rest: the trial the owner took, and the built ships](gpu/trial-beside-built.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/trial-beside-built.jpg`](gpu/trial-beside-built.jpg) | The trial and the built ships at three places, silent and at rest |
| [`gpu/silent-side.jpg`](gpu/silent-side.jpg) | All twenty silent from 18 degrees: before and built |
| [`gpu/silent-side-low.jpg`](gpu/silent-side-low.jpg) | The same at Low |
| [`gpu/yards-side.jpg`](gpu/yards-side.jpg) | The eight yards at rest, from 18 degrees |
| [`gpu/silent-above.jpg`](gpu/silent-above.jpg) | All twenty silent from above |
| [`gpu/palettes.jpg`](gpu/palettes.jpg) | The look in the standard palette and the three colour-vision ones, each as drawn and as that eye sees it |
| [`gpu/low.mp4`](gpu/low.mp4) | A clip: past a silent Gantry and a silent Derrick from 18 degrees, before above built, 240 stills at 60 a second |

- **The built lamps are the trial's.** In a box round each hull the two frames differ by more than 8 of
  255 on 0.1 to 0.3 % of the pixels, specks in the water. Four boxes read more, up to 2.6 %, where a
  craft's searchlight crosses them.
- **A silent ship is dark from low.** Turned right round with every light out, no view of the 28 models
  burns, from 18 degrees or from 10. Before, 84 of 2,016 did, on 15 models: 46 from 18 degrees and 38
  from 10. The software count said 45 from 18.
- **The yards were burning too.** The Foundry and the Vent Tap burned in 9 views each, the Slipway in 6,
  the Refinery in 5 and the Baffle Barge in 2. The Refinery's worst, 536 pixels, was from 10 degrees.

[white.mjs](white.mjs) on the frames from 18 degrees:

| In the frame | Before | Built | The trial |
| --- | --- | --- | --- |
| The twenty hulls silent, in eleven frames | 8,689 | 7 | 83 |
| The same at Low | 8,586 | 2 | Not taken |
| The twenty hulls at rest | 8,410 | 653 | 615 |
| The eight yards at rest, in nine frames | 7,467 | 157 | Not taken |

What is left at rest is motes in the searchlights, specks in the water, and 44 pixels under a Harvester
at work. No lamp is among it. Step 2 read the trial at 79 and 589 by a rule a shade narrower.

- **From above no lamp goes under its paint.** [paint.mjs](../step-2/paint.mjs) on all twenty, silent at
  High, against step 2's own readings on this card: the gear is over the lamps on none, for one. The
  Broadside's is level with them at 44, where it stood 2 over. The numbers stand over them on the same
  two hulls, the Broadside by 8, for 10, and the Furnace by 5, for 4. No paint moved, and
  [readings/](gpu/readings/silent-high.json) holds every hull's.
- **The palettes.** Lamps, paint and plate read apart in all three. From the 10th to the 90th percentile
  of CIE L\*, each palette read as its own eye sees it, the Derrick's deck with its floods and its number
  spans 29 to 31, for 30 in the standard one, and the Bastion's dome 31 to 32, for 31. There is no rust in
  them, as the rule has it.
- **Reduced motion.** With the motion off, two frames 20 s apart are the same to the pixel.
- **The plates' dish and dents both show.** With the dish taken off, 11 % of a Derrick's pixels move by
  more than 2 of 255 from above, and with the dents off 3 %. Two takes of one tree differ by none.

It was not timed: a finish adds no draw. [frames.mjs](../step-1/frames.mjs) took the frames at Low and
the clip by hand, as `silent` with `QUALITY=low PITCH=18` and as `low` with `STILLS=240`.

## What it leaves

- **The Commune's and the Knights' lamps** are polished to between 0.1 and 0.4, but for the Spore Veil's
  haze, and were not filmed silent
  ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)). The Directorate's went dull
  next ([issue-2248, step 5](../../issue-2248/step-5/README.md)).

## Taking the frames

On a branch with [staging.patch](../step-1/staging.patch) applied, and the servers started with
`STAGE=roster`. Before is `main` at `4c380c632`, and now is this step:

```bash
PITCH=18 node docs/screenshots/issue-2296/step-1/frames.mjs silent <out-dir>   # and roster and yards, at rest
node docs/screenshots/issue-2296/step-1/frames.mjs silent <out-dir>            # from above
node docs/screenshots/issue-2296/step-1/frames.mjs low <out-dir>               # the clip
GLASS=1 PITCH=18 node docs/screenshots/issue-2296/lamps-out.mjs <out-dir> all
node docs/screenshots/issue-2296/step-3/white.mjs <before-dir> <now-dir>
node docs/screenshots/issue-2296/step-2/paint.mjs <out.json>
```

`QUALITY=low` draws at Low. On the GTX 1070 [step 1's run](../step-1/run.sh) takes them as its
`glass`, `silent-side`, `side`, `yards-side` and `silent-high` drives, 19 minutes of them.
[promotion.sh](../../issue-2255/step-1/promotion/promotion.sh) takes `bathyarch` now: the look's
colour-vision palettes and reduced motion, in two and a half more.

Related: [the target](../README.md) · [step 1](../step-1/README.md) · [step 2](../step-2/README.md) ·
[graphics-standards.md](../../../graphics-standards.md) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md)
