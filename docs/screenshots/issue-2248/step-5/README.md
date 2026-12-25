# Issue 2248, step 5: the lamps' glass

The glass of every Directorate lamp goes to a roughness of 0.9, on all fourteen hulls and the eight
structures, so that a silent ship is dark from low as it is from above
([#2329](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2329); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)). The owner
took it on 24 December 2026, from a trial on Look Calls: "Dull it, on all 14 ships and the eight yards".

**On the GTX 1070 the silent Dredge is dark from low, and lit lamps keep their red**,
[below](#on-the-gtx-1070). A software rasteriser drew every other frame here (SwiftShader, the live
client).

## The target

![The Dredge silent from 18 and from 15 degrees, and at rest: the trial on the left, the built hull on the right](trial-beside-built.jpg)

On the left, the trial the owner took, with the number rewritten in each model. On the right, the built
hull at the same cameras. The fourteen hulls are the trial's byte for byte. The trial moved no structure.

## What was wrong

A lamp is glass over its light, and flat glass at 0.4 mirrored the rig's rim light, which stands 17° up.
A ship running silent dims its lamps, so on the Dredge what was left was the mirror: its hopper and the
lamp in its scoop shone white. No lamp makes that glow, and here a glow is loudness
([graphics-standards.md](../../../graphics-standards.md), gate 3).
[Step 3's count](../step-3/README.md#what-a-script-counted) could not see it, because it dulled the lamps'
own glass first.

## What moves

One number on 30 lamp materials of 22 models:

| Finish | On | Roughness |
| --- | --- | --- |
| `biolight_crimson` | Every hull and structure | 0.4 to 0.9 |
| `gullet_glow` | The Dredge, the Refinery, the Slipway and the Vent Tap | 0.4 to 0.9 |
| `forge_light` | The Foundry | 0.3 to 0.9 |
| `floodlight_hot` | The Refinery | 0.3 to 0.9 |

Nothing else in a model differs, so every lamp keeps its place, area, strength and colour. The dark
lamps' `biolight_unlit` has been at 0.9 since step 3. The chart's maps read no roughness and stay as they
are. One model serves both qualities, so Low moves as High does.

`packages/frontend/test/claddingInk.test.ts` holds the glass of the 22 models to the bible's table, and
lets none be glossier than the shell.

## What a script counted

[lamps-out.mjs](../step-3/lamps-out.mjs) turns right round each model in steps of 10°, at 12° and 18° over
the water, with every light out and each lamp's glass as its file has it (`GLASS=1`). A view burns at 12
pixels over luma 200 or more:

| | Views that burn, before | Now |
| --- | --- | --- |
| Hulls, of 1,008 | 6, all on the Dredge, at worst 312 px from 18°, 20° forward of abeam | None. No view holds a pixel over 200 |
| Structures, of 576 | 104, on all eight | 104, on all eight |

**What burns on a structure is not its lamps.** It is the steel and the shells, which wait for
[#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258). The glass took its share off
three of them: at worst the Refinery goes from 181 px to 116, the Slipway from 729 to 677 and the Vent Tap
from 1,708 to 1,698. With the lamps' glass dulled right out of the count, as the script does without
`GLASS=1`, the three burn in the same number of views and at worst read 116, 680 and 1,698.

The other thirteen hulls stood under the bar before, the Harvester nearest at 11 px, and hold none now.

## The frames

![Five views of the silent hulls, before and built, at High and at Low](silent.jpg)

Here the ships run silent by the player's own key, so their lamps are dim and not out.
[white.mjs](../../issue-2296/step-3/white.mjs) counts near-white pixels: luma over 200, and no more than 60
between the channels. Over the five views 446 go to none at High, and 427 to none at Low. From above the
small lights on the Dredge's far side were pale dots and are red now, where the call had said that nothing
shows from there.

![All fourteen hulls at rest from 18 degrees, before and built](fleet-side.jpg)

![The same from above](fleet-near.jpg)

At rest the Dredge alone loses white. From 18° its frame goes from 380 near-white pixels to 6, and its
hopper and scoop are red where they were washed pale. No other hull's frame moves by more than 9, from
there or from above. On most of them a few small lamps were pale pink where they caught the light, and are
red now, the most on the Cruiser. What is left near white is the light of searchlights in the water and on
the ground, as before.

![The eight structures at rest, from low and from above, before and built](yards.jpg)

A structure cannot run silent, so its lamps are always lit, and from low they were washed pale. The
Refinery's bowl, the Slipway's line and the Vent Tap's floods are red now. At Low, where no glow spreads
round the white steel, the Refinery goes from 691 near-white pixels to 3, the Vent Tap from 396 to 99 and
the Slipway from 792 to 528. From above two of the Vent Tap's rim lamps go from pale to red, and nothing
else shows.

![Home, Close and Survey with the HUD on, every hull silent, before and built](play.jpg)

[pass.mp4](pass.mp4) is the clip: the camera passing the silent Dredge's scoop from 15°, before above
built, 48 stills at 12 a second.

The five hull portraits (`docs/concept-art/renders/`) are shot again. Their rig draws no surface duller
than 0.5, so at most 0.13 % of a picture moved.

## On the GTX 1070

Taken 25 December 2026 in Edge at 1,280 × 720, `play` at 1,920 × 1,080: the tree just before the merge,
`5ff19d29d`, against the merge, `d54f0f2c7`.

![The Dredge silent from 18 and from 15 degrees, and at rest from 15: its hopper and scoop lamps are white panels before and dull red built](gpu/closer.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/closer.jpg`](gpu/closer.jpg) | The Dredge's two lamps, silent and at rest, at two and a half times the size |
| [`gpu/silent.jpg`](gpu/silent.jpg) | The five silent views, at High and at Low |
| [`gpu/rest.jpg`](gpu/rest.jpg) | The Dredge and the Succentor at rest |
| [`gpu/yards.jpg`](gpu/yards.jpg) | The eight structures at rest, from low and from above |
| [`gpu/play.jpg`](gpu/play.jpg) | Home, Close and Survey with the HUD on, every hull silent |
| [`gpu/pass.mp4`](gpu/pass.mp4) | A clip: the camera passes the silent Dredge from 15 degrees, before above built, 48 stills at 12 a second |

- **The silent Dredge is dark from low, as in the trial.** Its hopper and scoop were white panels and are
  a dull red on a dark hull.
- **No silent hull burns.** Turned right round from 12 and 18 degrees with every light out, none of 1,008
  views of the fourteen hulls holds a pixel over luma 200. Before, 6 burned, all on the Dredge, at worst
  311 px. The software count said 6 and 312.
- **A lit lamp keeps its red.** At rest from 15 degrees the scoop's lamp was half washed to pale pink and is
  red all over: 1,689 clearly red pixels in the frame, for 1,384. From above the ship looks as it did.

[white.mjs](../../issue-2296/step-3/white.mjs)'s count of near-white pixels on the same frames:

| In the frame | High, before | High, built | Low, before | Low, built |
| --- | --- | --- | --- | --- |
| Five silent views | 443 | 0 | 428 | 0 |
| The 48 stills of the clip | 4,026 | 0 | 3,990 | 0 |
| The Dredge at rest from 15° | 293 | 5 | 291 | 2 |
| The eight structures from low | 27,583 | 26,174 | 4,708 | 3,412 |

- **The structures burn on their steel and shells**, in 105 of 576 views, for 109. That is
  [#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)'s. The glass gave back its share:
  at worst the Refinery goes from 182 px to 129, the Slipway from 723 to 673 and the Vent Tap from 1,738 to
  1,724. At Low the Refinery keeps 5 near-white pixels of 692.

It was not timed: a finish adds no draw. The six drives took 17 minutes:

```bash
BEFORE=5ff19d29d AFTER=d54f0f2c7 OUT=.dev-loop/2329/run \
  bash docs/screenshots/issue-2248/step-1/gpu/run.sh {glass,silent-high,silent-low}-{before,after}
```

## What it leaves

- **The structures' steel and shells** still burn white from low. They keep the finish they had until
  [#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258).
- **The Commune's and the Knights' lamps** are polished too, and were not filmed silent
  ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)).

## Taking the frames

With [staging.patch](../step-3/staging.patch) applied and the servers started with `STAGE=yards`. Before
is `main` at `7bff3db23`:

```bash
node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir> lips yards silent pass play   # QUALITY=low
VIEWS=side,near node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir> fleet         # without STAGE
GLASS=1 PITCH=12,18 node docs/screenshots/issue-2248/step-3/lamps-out.mjs all
```

On the GTX 1070 [step 1's run](../step-1/gpu/run.sh) takes them as its `glass` and `silent` drives.

Related: [the targets](../README.md) · [step 1](../step-1/README.md) · [step 2](../step-2/README.md) ·
[step 3](../step-3/README.md) · [step 4](../step-4/README.md)
