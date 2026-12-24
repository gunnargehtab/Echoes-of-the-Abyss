# Issue 2248, step 4: the lips as dull as the shell

The Directorate's pale edge, `horn_pale`, goes from a roughness of 0.62 to the shell's own 0.74 on all
fourteen hulls ([#2318](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2318); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)). The owner
accepted [satin](../step-3/README.md#on-the-gtx-1070) on 24 December 2026 and took this with it:
"Accept, and dull the lips too".

**The run on the GTX 1070 is owed** on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637). A software rasteriser drew
every built hull here (SwiftShader, the live client).

## The target

![The Dredge's scoop from 15 degrees, the Succentor's lip from 12 and the Dredge from above: the trial on the GTX 1070 on the left, the built hulls on the right](target-beside-built.jpg)

On the left, the trial the owner took: the right-hand column of [lips.jpg](../step-3/gpu/lips.jpg),
drawn by the GTX 1070 with the number rewritten in each model as the page fetched it. On the right, the
built hulls in software at the same cameras.

## What was wrong

A polished flat mirrors the rig's rim light, which stands 17° up. At 0.62 two pale parts still did, seen
from 18° or lower with every lamp out: the lip of the Dredge's scoop, and one lip on the Succentor's back.
No lamp makes that glow, and here a glow is loudness
([graphics-standards.md](../../../graphics-standards.md), gate 3).

## What moves

One number in each of the fourteen models. No shape, lamp, colour or name moved, the chart's icons bake
the same, and no structure wears the finish. One model serves both qualities, so Low moves as High does.

`packages/frontend/test/claddingInk.test.ts` held every cladding on these hulls to the pale edge's own
roughness, which let the edge itself burn. It holds them all to the shell's now.

## What a script counted

[lamps-out.mjs](../step-3/lamps-out.mjs) turns right round each hull in steps of 10°, here at 12° over
the water, with every lamp and beam out. A view burns at 12 pixels over luma 200 or more:

| | Views that burn, of 504 | Which |
| --- | --- | --- |
| Before | 2 | The Dredge from 20° forward of abeam, 199 px, and the Succentor from 20° aft of it, 31 px |
| Built | none | No view holds a pixel over 200 |

The GTX 1070 counted two before as well, on the same two hulls, and none in the trial
([step 3](../step-3/README.md#the-pale-lips-from-low)).

## The frames

![Every hull from above at High, before and built](fleet-near.jpg)

![The same at Low](fleet-lowq.jpg)

![Home, Close and Survey with the HUD on, before and built](play.jpg)

[pass.mp4](pass.mp4) is the clip: the camera passing the Dredge's scoop from 15°, before above built, 48
stills at 12 a second.

From above the lips draw at 96 % of before at High and 98 % at Low, and still mark every plate
([lips.mjs](lips.mjs)). That is over the whole of each lip, its shaded side too, where step 3 put the
trial's loss at a tenth.

## Taking the frames

As [step 3's](../step-3/README.md#taking-the-frames), with its `staging.patch` on. Before is `main` at
`51f399da7`:

```bash
node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir> lips pass play
VIEWS=near node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir> fleet     # QUALITY=low for Low
PITCH=12 node docs/screenshots/issue-2248/step-3/lamps-out.mjs
```

On the GTX 1070 [step 1's run](../step-1/gpu/run.sh) takes them as its `lips`, `satin` and `lamps-out`
drives, with `PITCH=12` before the last.

Related: [the targets](../README.md) · [step 1](../step-1/README.md) · [step 2](../step-2/README.md) ·
[step 3](../step-3/README.md)
