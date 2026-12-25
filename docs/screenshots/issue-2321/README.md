# Issue 2321: a hidden lamp and its halo

[#2321](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2321): at Low, a lamp that
something hid cut a dark hole in the lamp halo. The halo skips every pixel a lamp marked in the
canvas stencil, and a plate drawn after the lamp left the mark. Now an opaque lamp draws after
everything else opaque. Two things hide a lamp and blend, so they draw later still, and they take
back the marks they cover: a closed tunnel roof at Low, and the flat sprite a hull wears without its
model ([art-direction.md](../../art-direction.md#lamp-halo--spec), "Composite").

**A software rasteriser drew every frame** (SwiftShader, the live client). [staging.patch](staging.patch)
holds every entity at SIG 80 or over, which is what a Knights' Bastion strikes at an instant refit.

## Before and after, at Low

`main` at `7ee2046a9` is on the left and the fix on the right, with one camera and the same models.

![The crown of a Bastion twice: on the left the struts before its crystal are black, on the right they glow](bastion.jpg)

The Knights' Bastion. The struts that cross its crown crystal stood black in the glow.

![A Foundry, a Verger and a Vent Tap, each twice, with black patches on the left that glow on the right](others.jpg)

The Commune's Foundry, the Directorate's Verger and the Consortium's Vent Tap. Look under the
Foundry's tank, inside the Verger's ring lamps and round the Vent Tap's well.

![A hull's bow over a dark edge, twice: on the left dark bars cut its glow on the stone, on the right the glow is whole](roof.jpg)

A Reciter half behind the west tunnel's closed roof, enlarged four times.

![A flat grey hull over a glowing one, twice: on the left dark bars cross the flat hull, on the right the glow falls on it whole](sprite.jpg)

A Light Scout over a Reciter's bow lamps, its model refused, so it stays the flat sprite it loads as.

## What the live client counted

`capture.mjs` reads each view above. A pixel is hidden when a lamp marked it and something covers
the lamp there: anything opaque, a closed roof, or a sprite at half strength or more.

| View | Hidden pixels, `main` | The fix |
| --- | --- | --- |
| Bastion | 1,898 | 0 |
| Foundry | 5,874 | 0 |
| Verger | 495 | 0 |
| Vent Tap | 5,818 | 0 |
| Reciter, at the roof | 258 | 0 |
| Light Scout's sprite | 309 | 0 |
| Bastion, at High | 0 | 0 |
| Reciter, at the roof, at High | 0 | 0 |
| Light Scout's sprite, at High and pixel ratio 1 | 126 | 0 |

Behind an own model's plates High was clear already, on a yard as on a hull: its world pass draws
those plates, the ground and the roofs before the canvas draws a lamp. Both trees mark the same
10,048 pixels on the Bastion there. A sprite and a contact's model draw on the canvas at both
qualities, so the fix reaches High for them.

A sprite has a soft rim, and it takes marks too. So a lamp seen through the rim takes some of the
halo: 72 pixels of the Light Scout's view at Low, and 46 at High.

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
