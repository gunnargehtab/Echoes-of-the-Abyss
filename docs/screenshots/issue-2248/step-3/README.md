# Issue 2248, step 3: satin shells

The Directorate's fourteen hulls in a duller shell, so that nothing on them burns white but a lamp
([#2297](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2297); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)). The
owner asked for it when they accepted [the shapes](../step-2/README.md) on 24 December 2026, and
picked the step from two the same day: "1, satin", over a matte like the Commune's.

**The frames offered for acceptance are the GTX 1070's, and they are owed** on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), with the colour-vision
palettes. A software rasteriser drew every frame here (SwiftShader, the live client).

## The target

![The Succentor, the Dredge and the Thurible in satin, side-on](target-side.jpg)

![The same three from above](target-near.jpg)

The two frames the owner picked, at [capture.mjs](capture.mjs)'s cameras: 18° over the water and
square abeam, and the home pitch.

## What was wrong

Step 1 gave the shells a roughness of 0.5 and the steel 0.44. The rig's rim light stands 17° up
behind the scene, and from the other side and as low, a flat back mirrored it. That is a glow no
lamp makes, and here a glow is loudness
([graphics-standards.md](../../../graphics-standards.md), gate 3). The orbs did it and so did the
plates.

## What moves

| Finish | On | Roughness |
| --- | --- | --- |
| `shell_violet`, `shell_black` | Every hull | 0.5 to 0.74 |
| `dull_steel`, new, for `weld_steel` | What is fitted, on ten hulls | 0.44 to 0.74 |
| `biolight_unlit` | Dark lamp glass: the Lure's fan ribs and edge rows, the Verger's bay doors, and the Bio-reactor's throat and ports | 0.4 to 0.9 |

The pale edge stays at 0.62. The structures keep `weld_steel` until
[#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258), and one name is one value
across a navy, so the hulls' steel took a name of its own. No shape, lamp or colour moved. It moves
Low and High.

**The dark glass came out of the count.** The picked frames were staged with it dulled, but none of the
three hulls in them wears it. With the shells alone in satin, GLASSSENTENCE

## What a script counted

[lamps-out.mjs](lamps-out.mjs) turns right round each hull in steps of 10°, at 18° and 22° over the
water, with every lamp and beam out, and counts the pixels over luma 200 of 255 in a 480 x 270 frame.
A view burns at 12 or more:

COUNTTABLE

