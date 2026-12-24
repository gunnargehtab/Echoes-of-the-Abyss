# Issue 2296, step 2: the paint dims while a ship is silent

A Consortium ship's own lamps light its yellow paint now, so the paint falls with them when the
ship goes silent ([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309); the
rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)).
The owner picked it on 24 December 2026 by its words, "The paint dims while a ship is silent", with
no mock-up of it beside them. So what it is built to is two things they had seen: the hull at rest,
as [step 1](../step-1/README.md) left it, and a silent ship that looks dark.

**The owner accepted it as built on 24 December 2026, on [the GTX 1070's frames](#on-the-gtx-1070)**,
[step 1's](../step-1/README.md#on-the-gtx-1070) with them, and asked for the lamps' glass to be dulled
too ([step 3](../step-3/README.md)). A software rasteriser drew every other frame here (SwiftShader, the
live client).

Before is step 1 as merged, `31b2634ea`. Now is this step.

## The Derrick

![A Derrick at rest, silent before and silent now, at High above and at Low below](derrick.jpg)

At rest nothing changed. Silent, its lamps stood on the girders as dark squares on bright yellow.
Now they are the brighter of the two.

## All twenty, silent

![The twenty hulls silent at High: before on the left, now on the right](silent-high.jpg)

![The same hulls silent at Low](silent-low.jpg)

The louder a hull is at rest, the further its lamps fall and its paint with them. A Light Scout
keeps 0.89 of its paint's light and a Harvester 0.57. From the Tender up a hull keeps a third. The
numbers are the same paint, and all but go out. The rust along their edges is not, and stays.

## What a script measured

[paint.mjs](paint.mjs) stands over each silent hull at the camera's home pitch. It takes the gear's
paint, the numbers' paint and the lamps out of the frame in turn, so what each drew is what the
frame lost. Out of 255, the brightest tenth of the paint against the middle of the lamps, at High.
Step 1's tree does not say which texel is a number's, so there the gear is read and the numbers are
not:

| Hull | SIG at rest | Lamps | Gear, before | Gear, now | Number, now |
| --- | --- | --- | --- | --- | --- |
| Light Scout | 6 | 131 | 91 | 82 | 83 |
| Acolyte | 10 | 154 | 87 | 71 | 58 |
| Lure | 14 | 134 | 106 | 73 | 72 |
| Verger | 14 | 133 | 105 | 72 | 71 |
| Chorister | 16 | 103 | 103 | 68 | 69 |
| Thurible | 16 | 126 | 86 | 62 | 68 |
| Harvester | 18 | 126 | 98 | 63 | 49 |
| Abyssal Submersible | 22 | 110 | 98 | 58 | 46 |
| Corvette | 28 | 80 | **91** | 55 | 57 |
| Beacon | 30 | 62 | **82** | 45 | 56 |
| Freighter | 30 | 90 | **92** | 50 | 57 |
| Furnace | 40 | 50 | **99** | 48 | **54** |
| Spark | 40 | 55 | **95** | 49 | 50 |
| Broadside | 42 | 42 | **90** | **43** | **52** |
| Tender | 48 | 66 | **94** | 44 | 50 |
| Gantry | 52 | 52 | **95** | 46 | 45 |
| Cruiser | 55 | 56 | **94** | 44 | 50 |
| Derrick | 58 | 60 | **105** | 46 | 50 |
| Caisson | 64 | 59 | **94** | 43 | 49 |
| Bulwark | 70 | 63 | **97** | 43 | 53 |

Bold is over the lamps. [readings/](readings/) holds these and Low's, as the script wrote them.

- **At High the gear stood over the lamps on 12 of the twenty,** the twelve that rest over SIG 22.
  Now it stands under them on 19 and level with them on the Broadside, 43 to 42, whose lamps are the
  dimmest of the twenty. The numbers, the freshest paint on a hull, stand over them on two, the
  Furnace by 4 and the Broadside by 10.
- **At Low it did on 11.** Now it does on the Broadside alone, by 4. The numbers do on three, the
  Broadside by 8 and the Beacon and the Furnace by 1.
- **With the drives cut** it stands under on the three tried, the Freighter, the Derrick and the
  Bulwark (`STATE=off`).
- **At rest nothing moved.** A Derrick shot at rest on both builds differs by more than 2 of 255 in
  0.18 % of its pixels at High and 0.21 % at Low. Two takes of step 1 alone differ in 0.16 % and
  0.18 %, by the motes that drift past. From this folder:
  `node ../../../../tools/render-stack/framediff.mjs rest/high-before.png rest/high-now.png --floor=rest/high-before-again.png --area=frame`

## In a match

![The opening fleet, all silent, at Home, Close and Survey with the HUD on: before on the left, now on the right](fleet.jpg)

[hush.mp4](hush.mp4) is the clip: the camera round a Gantry and a Derrick at High, which go silent a
third of the way in. 48 stills at 12 a second, since a software rasteriser draws too slowly to
record. The paint falls in the same frame as the lamps do.

## What was decided

- **By how loud the ship is, and not by the SILENT order.** The paint reads the one factor the lamps
  burn at. So it follows them wherever they are down: with the drive cut, which is quieter than
  silence, and in a Spore Veil, which hushes a ship at rest and a yard too. Read off the order, the
  paint would outshine the lamps in both.
- **At Low as at High.** Step 1's recolour brought the paint to both, and at Low it outshone the
  lamps on 11 hulls. Left to High, the fault would stay for whoever plays at Low.
- **How far it falls: to the light of the black plate,** 0.3 of its own. That is no new number, since
  both are in `TRIM_SHEET.COATS`. Four were tried on the silent Derrick:

  ![The silent Derrick with its paint whole, down to a half, down to 0.3 and down to 0.15](floors.jpg)

  At a half the lamps barely stand out. At 0.15 the gear is black and no longer yellow. The number
  was not dimmed yet in these four.
- **All of the gear dims, chips and all,** and of a number only its paint. A chip that stayed bright
  in dark paint would read as a point of light. Plate that dimmed round a number would be a dark
  square.
- **Nothing else changes.** No lamp, model, outline or stat, and nothing new crosses the wire. An
  enemy's paint is drawn at rest, since no enemy's loudness does.

## What it costs

No draw, triangle, texture or pass. The light a number's paint gives sits in the alpha the textures
already had, and the factor in the buffer the lamps already fill. Each finish's program takes a line.
The navy's plate draws with three programs at Low, one more than before, and three at High, as
before. Its time on the named GPU is [below](#on-the-gtx-1070).

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080: the tree just before this step's merge,
`3dc9dc310`, against the merge, `51f399da7`.

![The Derrick at rest and then silent, on the GPU: before on the left, now on the right](gpu/quiet.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/silent-high.jpg`](gpu/silent-high.jpg) | All twenty silent at High, before on the left of each pair |
| [`gpu/silent-low.jpg`](gpu/silent-low.jpg) | The same at Low |
| [`gpu/silent-side.jpg`](gpu/silent-side.jpg) | The same places at High, side-on from 18 degrees |
| [`gpu/quiet.jpg`](gpu/quiet.jpg) | The Derrick at rest, then silent |
| [`gpu/lamp-glass.jpg`](gpu/lamp-glass.jpg) | Three places side-on, silent and at rest, as built and in a trial with duller lamps |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet, all silent, at Home, Close and Survey, HUD on |
| [`gpu/control.jpg`](gpu/control.jpg) | Step 1's five cameras with every hull at rest |
| [`gpu/hush.mp4`](gpu/hush.mp4) | A clip: the camera round the Gantry and the Derrick as they go silent, 240 stills at 60 a second |

- **From above, a silent hull's lamps stand over its gear on 19 of the twenty at High**, and on 18 at
  Low. Before, the gear stood over them on 11 at each. The Broadside's still does, 44 to 42 at High
  and 46 to 41 at Low, and the Furnace's at Low, 47 to 45. The numbers stand over the lamps on the
  same two at High, by 10 and 4, and at Low on the Beacon and the Spark too, by 1.
- **The software readings held.** At High the card's are within 4 of 255 of the table above, but for
  the Light Scout's lamps, which it draws 17 brighter.
- **Side-on, the paint still stands over the lamps on nine hulls**, for ten before, and by less: from
  18 degrees a silent Derrick's gear is at 70 for 113, beside lamps at 30. What is left there is the
  scene's light on the paint, blue-grey and not yellow.
- **Side-on, a silent hull's flat lamps burn white.** [Below](#the-lamps-glass-burns-white-side-on).
- **The gear reads as dark ochre, and not as black.** The brightest quarter of a silent Derrick's
  girder went from `116 92 33` to `52 42 27`: a hue of 36 degrees for 43, and two thirds of the
  saturation. A louder hull's number is hard to make out.
- **From above, the brightest thing on a silent Derrick is its bare pale plate**, at 102 beside
  floods at 68. It was so before, and this step does not touch it.
- **With the drives cut** the lamps fall a little further than the paint, which has a floor. The
  Broadside's gear stands over them by 5 and the Spark's by 1, the numbers of those two and the
  Furnace by 4 to 13, and no other hull's paint does.
- **At rest nothing moved.** From above, from low and side-on no more than 0.05 % of the pixels differ
  by over 2 of 255. At 1,200 m 2.5 % do, all at one Caisson that was louder in the first take, its
  stacks lit. The second is step 1's own frame again. With the HUD on, the contact log differs.
- **In the clip** the paint falls in the same still as the lamps.

### The lamps' glass burns white side-on

![The Derrick, the Bulwark, the Caisson and the Tender from 18 degrees, silent and at rest: as built, and with duller lamp glass](gpu/lamp-glass.jpg)

From 18 degrees, at the one bearing filmed, a silent hull's flat lamps mirror the scene's light. The
Bulwark's deck panel, the Derrick's floods and the Tender's skylight are white, and the brightest
things in the picture. Over the eleven places 8,689 pixels are near white: luma over 200 of 255, and
no more than 60 between the channels. Before this step 8,762 were, so it did not bring them. Low
shows 8,586, and at rest the same lamps are washed pale, 8,092. Step 1's count with every lamp out
could not see it, because it dulls the lamps' own glass first.

The glass has a roughness of 0.4, as most lamps of the other three navies have. A trial gave the
Consortium's 0.9, the mock-up's own number for a lamp that is not lit, rewriting each model as the
page fetched it. Silent, 79 pixels are left, and at rest 589. The lamps keep their amber at rest and
are dull amber in silence, and from above they read within 10 of 255 of what they do now. The owner
took the trial with the acceptance, and [step 3](../step-3/README.md) builds it. The other three navies
were not filmed silent.

### What it costs on the card

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Now | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.42, 2.44 | 2.46, 2.44 | 134 to 134 | 250,770 to 250,770 |
| Close | 2.90, 2.93 | 2.94, 2.95 | 109–110 to 110 | 231,722–232,090 to 232,090 |
| Low | 2.43, 2.45 | 2.45, 2.48 | 118–122 to 122 | 238,350–239,138 to 239,138 |
| Survey | 2.25, 2.27 | 2.26, 2.29 | 149 to 149 | 261,854 to 261,854 |

**The dimming costs 0.03 ms at most**, about what two runs of one tree differ by, and the dearest
camera reads 2.95. [timing.json](gpu/timing.json) holds every reading, and
[gpu/readings/](gpu/readings/) what paint.mjs wrote.

Step 1's [run.sh](../step-1/run.sh) takes the drives, about 16 minutes of them:

```bash
BEFORE=3dc9dc310 AFTER=51f399da7 OUT=.dev-loop/2309/run \
  bash docs/screenshots/issue-2296/step-1/run.sh \
  {target,quiet,silent-high,silent-low,silent-fleet}-{before,after} hush time-{before,after}-{1,2}
```

The side-on frames are its `silent` drive with `PITCH=18`. paint.mjs ran on each tree by hand, with
`HEADED=1 CHANNEL=msedge` and `PITCH=18` for the side-on readings, about a minute and a half a time.

## To take these frames again

[frames.mjs](../step-1/frames.mjs) takes them, on a branch with
[staging.patch](../step-1/staging.patch) applied. `silent` is the roster, `quiet` the Derrick,
`hush` the clip, and `SILENT=1` with `fleet`, on a tree without the patch, the match.

Related: [step 1](../step-1/README.md) · [step 3](../step-3/README.md) · [the target](../README.md) ·
[graphics-standards.md](../../../graphics-standards.md) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md)
