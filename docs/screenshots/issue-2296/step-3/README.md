# Issue 2296, step 3: the lamps' glass

The glass of every Consortium lamp goes from a roughness of 0.4 to 0.9, on all twenty hulls and the
eight yards, so that a silent ship is dark from low as it is from above
([#2323](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2323); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)). The
owner accepted [the look](../step-2/README.md#on-the-gtx-1070) on 24 December 2026 and took this with
it: "Accept both steps, and dull the lamps' glass too".

**The run on the GTX 1070 is owed** on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637). A software rasteriser drew
every built ship here (SwiftShader, the live client).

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

## What it leaves

- **The run on the GTX 1070**, with the palettes and reduced motion.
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
`glass`, `silent-side`, `side`, `yards-side` and `silent-high` drives.
[promotion.sh](../../issue-2255/step-1/promotion/promotion.sh) takes `bathyarch` now: the look's
colour-vision palettes and reduced motion, which its acceptance owes that GPU.

Related: [the target](../README.md) · [step 1](../step-1/README.md) · [step 2](../step-2/README.md) ·
[graphics-standards.md](../../../graphics-standards.md) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md)
