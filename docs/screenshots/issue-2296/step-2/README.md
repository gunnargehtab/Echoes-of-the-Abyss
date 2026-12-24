# Issue 2296, step 2: the paint dims while a ship is silent

A Consortium ship's own lamps light its yellow paint now, so the paint falls with them when the
ship goes silent ([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309); the
rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-consortiums-hull-finish--in-development-2296)).
The owner picked it on 24 December 2026 by its words, "The paint dims while a ship is silent", with
no mock-up of it beside them. So what it is built to is two things they had seen: the hull at rest,
as [step 1](../step-1/README.md) left it, and a silent ship that looks dark.

**No frame here is offered for acceptance.** A software rasteriser drew every one (SwiftShader,
the live client). The frames to accept are the GTX 1070's, [owed below](#on-the-gtx-1070), and
[step 1's](../step-1/README.md#on-the-gtx-1070) go to the owner with them.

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
before. Its time on the named GPU is owed below.

## On the GTX 1070

Owed on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), once this is
merged. Step 1's run read a silent Derrick's brightest paint at 125 of 255 beside floods at 68, and
that is what this changes. Its [run.sh](../step-1/run.sh) takes the drives this step needs, some 15
of its one-minute drives, with `AFTER` the merge:

```bash
BEFORE=31b2634ea AFTER=<the merge> OUT=.dev-loop/2309/run \
  bash docs/screenshots/issue-2296/step-1/run.sh \
  {target,quiet,silent-high,silent-low,silent-fleet}-{before,after} hush time-{before,after}-{1,2}
```

`target` is the control: at rest the two trees should draw one picture.

## To take these frames again

[frames.mjs](../step-1/frames.mjs) takes them, on a branch with
[staging.patch](../step-1/staging.patch) applied. `silent` is the roster, `quiet` the Derrick,
`hush` the clip, and `SILENT=1` with `fleet`, on a tree without the patch, the match.

Related: [step 1](../step-1/README.md) · [the target](../README.md) ·
[graphics-standards.md](../../../graphics-standards.md) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md)
