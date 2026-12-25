# Issue 2321: a hidden lamp and its halo

[#2321](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2321): at Low, a lamp that
something hid cut a dark hole in the lamp halo. The halo skips every pixel a lamp marked in the
canvas stencil, and a plate drawn after the lamp left the mark. Now an opaque lamp draws after
everything else opaque. A closed tunnel roof blends at Low, so it draws later still, and it takes
back the marks it covers ([art-direction.md](../../art-direction.md#lamp-halo--spec), "Composite").

**A software rasteriser drew every frame** (SwiftShader, the live client). [staging.patch](staging.patch)
holds every entity at SIG 80 or over, which is what a Knights' Bastion strikes at an instant refit.

## Before and after, at Low

`main` at `7ee2046a9` is on the left and the fix on the right, at one camera.

![The crown of a Bastion twice: on the left the struts before its crystal are black, on the right they glow](bastion.jpg)

The Knights' Bastion. The struts that cross its crown crystal stood black in the glow.

![A Foundry, a Verger and a Vent Tap, each twice, with black patches on the left that glow on the right](others.jpg)

The Commune's Foundry, the Directorate's Verger and the Consortium's Vent Tap. Look under the
Foundry's tank, inside the Verger's ring lamps and round the Vent Tap's well.

![A hull's bow over a dark edge, twice: on the left dark bars cut its glow on the stone, on the right the glow is whole](roof.jpg)

A Reciter half behind the west tunnel's closed roof, enlarged four times.

## What the live client counted

`capture.mjs` reads each view above. A pixel is hidden when a lamp marked it and does not show
there. A draw is over a lamp when it is solid, follows the first lamp and leaves its marks.

| View | Hidden pixels, `main` | The fix | Draws over a lamp, `main` | The fix |
| --- | --- | --- | --- | --- |
| Bastion | 1,898 | 0 | 6 | 0 |
| Foundry | 5,874 | 0 | 13 | 0 |
| Verger | 495 | 0 | 4 | 0 |
| Vent Tap | 5,818 | 0 | 8 | 0 |
| Reciter, at the roof | 258 | 0 | 2 | 0 |
| Bastion, at High | 0 | 0 | 0 | 0 |
| Reciter, at the roof, at High | 0 | 0 | 0 | 0 |

High was clear already, on a yard as on a hull: its world pass draws an own model's plates, the
ground and the roofs before the canvas draws a lamp. Both trees mark the same 10,048 pixels on the
Bastion there. A contact's model draws on the canvas at both qualities, so there the new order is
what keeps its plates from holding a mark.

## What a sweep of every model counted

`sweep.mjs` draws each of the 106 roster models at Low from 24 sides, with the client's own batches
and stencil, beside the same model with its lamps white and the rest black.

| Reading | `main` | The fix |
| --- | --- | --- |
| Models with a hole | 32 | 0 |
| A hole of over a twentieth of the lamp that shows | 16 | 0 |
| Models with a lamp that shows and is not marked | 0 | 0 |

The worst on `main` were the Commune's Foundry at 43 %, the Directorate's Verger at 41 %, the
Knights' Bastion at 30 % and the Consortium's Slipway at 23 %. The issue counted 113 models: seven
were world props, whose lights never mark.

With the halo off, drawing the lamps last moves at most 33 of a model's 2,160,000 pixels.
