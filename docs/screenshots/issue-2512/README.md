# Issue 2512: an own mine or depth charge going off

A player's own mine and depth charge went off with nothing drawn but their lamp at full for 0.6 s
([#2512](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2512)). At High the whole blast is drawn now: a
flash, a pressure front out to the blast's own reach, the gas, the bubbles it climbs away as, and the silt it throws off
the floor. In the world Low is as it was, and at either quality it is heard and has a row in the log.
[art-direction.md](../../art-direction.md), "UI FX", has the look's rule and its numbers, TUNABLE until the owner accepts
it.

Low went the same day, when the owner made High the one standard ([graphics-standards.md](../../graphics-standards.md)
gate 6). What this page shows of it was taken before that, and the scripts here film a match as every match is drawn now.

**Every frame here is a software rasteriser's**, so it guides and is offered for no acceptance. The owner's GTX 1070 has
not drawn it: the run is owed on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), with what a
blast costs a frame.

## The target

The owner picked the third of three mock-ups on 30 December 2026, "the whole blast, so a blast may push silt outward (2 has
nice bubbles that you could use to enrich 3)". `target/` holds five moments of that pick, and under each the second
mock-up, for its bubbles: [home](target/home.jpg), [low](target/low.jpg) and [close](target/close.jpg).

## Built, beside the target

Each sheet is the target's two rows, then the build, at one camera and five moments. The build's blast is **staged**: the
script writes one spent charge into the update the page draws from, at the mock-up's own place and depth, 151 m over the
floor, with the battle site it leaves on the chart. The room dropped nothing. The brown discs on the floor are that site's,
in all three rows. The small triangle on the build's gas is the charge's own mark, which stands for the 0.6 s it is listed.
The mock-ups were filmed without it.

![From home, 900 m away at 55°. In the pick and in the build a pale front runs out from a ball of lit gas. By 1.2 s the build's gas has the second mock-up's size and grain, and a low torn cloud of brown silt lies round it as the pick's does](home.jpg)

![From low down, 520 m away at 12°. The front is a wide flat lens that passes two ships. In the build the gas swells and tears as the second mock-up's does, and at 1.2 and 2.5 s a low cloud of silt lies under the ships, with a taller column of bubbles over it than the pick's](low.jpg)

![Close, from 380 m. The flash at 0.12 s, the front sweeping past a ship, the lobed gas, and the silt low on the floor](close.jpg)

The flash and the front are the pick's, number for number, less the 9% that the water between takes at the distance a
camera is set to. Two things differ, the first of them asked for:

- **The gas and the column are the second mock-up's**: a ball up to 30 m in radius and 1,500 bubbles, where the pick had
  22 m and 850. It falls in 0.07 s later, so at 0.6 s there is more light on the floor than in the pick: it is brighter
  and greener there, by up to half as much again from close, and the clods stand out less on it.
- **The silt is one cloud**, marched through in one draw, where the pick's was 300 soft balls. From above those showed as a
  count of balls. Its reach and how long it lasts are the pick's. So are its level and its tone from 1.2 s on, to within
  15% at each of the three cameras.

[tone.py](tone.py) reads that off these sheets: the brightest fifth of a patch of silt with no gas in it, red, green and
blue, in levels of 255.

| Camera | After | The pick | Built |
| --- | --- | ---: | ---: |
| Low | 0.6 s | 113, 103, 66 | 121, 121, 73 |
| Low | 1.2 s | 84, 82, 71 | 79, 78, 68 |
| Low | 2.5 s | 85, 85, 79 | 80, 83, 78 |
| Home | 0.6 s | 77, 76, 47 | 86, 94, 55 |
| Home | 1.2 s | 52, 52, 46 | 52, 55, 48 |
| Home | 2.5 s | 49, 50, 49 | 48, 52, 51 |
| Close | 0.6 s | 96, 92, 50 | 132, 132, 74 |
| Close | 1.2 s | 59, 56, 47 | 67, 62, 48 |
| Close | 2.5 s | 51, 52, 49 | 58, 57, 53 |

![From far out, 2,600 m, five moments: a small pale ring round a point of light beside the base, and then nothing to see but the silt's faint patch. The white spot to the right is the harvester's own silt, which piles up because the page's clock is held](survey.jpg)

[clip.mp4](clip.mp4) turns the camera about the same blast from low down for its first 6 s. It is stills at fifteen a
second, not a recording, so it says nothing about the frame rate.

## A real one

![Three rows, close, home and low, of a charge that a Caisson dropped over the trench north of the base. The front, the gas and the column are as in the staged one. There is no silt: the ground is 1,900 m under it](real.jpg)

A Caisson of the opening fleet is sent up to 300 m over the trench, 990 m off, and drops the charge with the player's `C`.
It goes off at 1,000 m, over ground at 2,900 m, so there is no floor in its reach to throw silt off.

## Near the floor, a mine, and a field of them

All three are staged, at the same place.

![A charge 20 m over the floor, from home and from low down: the silt fills the whole of the blast's ground and rolls under two ships, whose rings read over it](floor.jpg)

![A mine from home and from low down: brighter than the charge, with its front a little wider](mine.jpg)

![Twelve mines in one update, 150 m apart, from home and from close: twelve fronts cross, each whole, and the marks read over them](field.jpg)

The red discs are the battle site that twelve mines leave on the chart, one mark at full strength. Twelve are the most this
navy may hold armed. The Commune may hold 18, which is the most drawn at once. Three of the twelve flash white and nine
go off without it, since no second holds more than three white flashes
([ui-ux.md](../../ui-ux.md) §11).

## Whole frames, and Low

![Four whole frames with the HUD: the real charge from home at 0.3 s, the staged one at 1.2 s, the field at 0.6 s, and Low at 0.3 s, where there is only the charge's small mark with its lamp lit in it, over the battle site's discs](hud.jpg)

![Low, five moments of the same staged charge: its lamp burns until 0.6 s over the battle site's discs, and there is nothing else](at-low.jpg)

## Reduced motion

![Reduced motion from home and from low down: the front stands at the blast's reach from the first frame and fades where it is, in a soft glow. No gas, no bubbles, no silt](reduced.jpg)

## What the probe read

[readings.json](readings.json) has every frame's. From home a frame takes 144 to 147 draw calls while one charge goes off
and 144 to 151 while twelve mines do: the silt, the milk and the bubbles are a draw each, however many blasts there are.
8.2 s after each, none is left.

The renderer holds 47 programs before the first blast of a match and 52 from then on, through a charge near the floor, a
mine and the field. The five are those three draws' and the composite's two. A software rasteriser cannot link off the
frame, so here they link as they are first drawn. With
[links-init.js](../issue-2259/links-init.js) standing in for the extension a GPU's driver has, all are asked for ahead:
113 links before the first charge, and 113 still after it and after a mine ([links-readings.json](links-readings.json)).

## Its bang, and the log

![A whole frame 0.3 s after a real charge. The contact log's two newest rows are "Depth Charge went off", with its bearing and range, and the battle site it left](log-row.jpg)

In that match the mix played one bang and no other cue of the player's own (`window.__audioProbe().selfCues`), and the log
wrote its row on the same update. Neither depends on the graphics quality (`packages/frontend/test/bangRecord.test.ts`).

What it measures at the output, the loudest 400 ms in LUFS, the middle of five runs of
`node tools/audio-meter/meter.mjs --case 'cue:bang*,cue:blow,cue:breaking-silence,cue:exposure,scene:fight,scene:mining-a-fight'`:

| | Loudest 400 ms |
| --- | ---: |
| Breaking silence, for comparison | -17.2 |
| One beside the ear | -18.5 |
| A blow, for comparison | -20.3 |
| One 2.4 km away | -22.9 |
| Twelve on one tick | -18.3 |
| Nine in a row, a snapshot apart | -16.8 |
| A fight at full plant, and the same with four of the player's mines in it | -16.8, -15.7 |
| An enemy's ping lighting a hull, the loudest cue there is | -12.7 |

[audio-direction.md](../../audio-direction.md) §4, "Your own charge going off", has the rule, and
[ui-ux.md](../../ui-ux.md) §5 the row's.

## Nothing moves without a blast

**At High** a frame with no blast in it is drawn by the program it always was. The composite's text and the bloom
prefilter's were read off the class on `main` at `aeaee22fe` and on this branch: 5,923 characters each, and the same ones.
A blast's light is in two programs of its own, and `packages/frontend/test/ownBlast.test.ts` holds which of them draws a
frame.

**At Low** nothing is drawn in the world for a blast but what always was. With nothing going off, the opening fleet at
three cameras, two takes of `main` beside this branch, the page's clock standing at the same moment in each
([low-control/](low-control)):

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2512/low-control/main-a-close.png \
  docs/screenshots/issue-2512/low-control/branch-close.png \
  --floor=docs/screenshots/issue-2512/low-control/main-b-close.png --box=ground:60,300,900,540
```

| Camera | Over | `main` against itself | `main` against this branch |
| --- | --- | ---: | ---: |
| Close | the whole world | 1.77, 18.93% | 1.43, 9.42% |
| Close | bare floor, `60,300,900,540` | 0.23, 3.68% | 0.17, 1.01% |
| Home | the whole world | 0.89, 4.61% | 1.06, 5.91% |
| Home | bare floor, `90,290,850,480` | 0.00, 0.05% | 0.02, 0.15% |
| Survey | the whole world | 0.73, 2.89% | 0.81, 3.42% |
| Survey | bare floor, `190,270,470,420` | 0.00, 0.00% | 0.00, 0.00% |

Each is the mean difference out of 255, and the share of pixels that moved by more than 2. The world moves in both by the
room's own clock, which no two takes share to the tick: hulls, their rings, the sweep and the log.

## Not shown

- **What it costs on a GPU**, and any frame of one. Both are owed on #1637.
- **A blast under an enemy.** The mock-up's stage tried three times, and no contact ever reached the client there. A
  contact is drawn on the canvas after the blast, as the ships' rings here are.
- **The colour-vision palettes.** They run once, when the look is accepted. A blast takes the navy's glow from the palette
  in use.

## Commands

With `npm run dev` up, from the repository root. [run.sh](run.sh) films the takes with [blast.mjs](blast.mjs), and
[sheet.py](sheet.py) lays them out. [cost.mjs](cost.mjs) is the GPU's run.

```sh
docs/screenshots/issue-2512/run.sh /tmp/takes
python3 docs/screenshots/issue-2512/sheet.py /tmp/takes
```

## Related

[art-direction.md](../../art-direction.md) ("UI FX", "Two layers, two laws") ·
[graphics-standards.md](../../graphics-standards.md) (gate 6) · [map-visuals.md](../../map-visuals.md) §8 ·
[ui-ux.md](../../ui-ux.md) §5 and §11 · [audio-direction.md](../../audio-direction.md) §4 · [issue-2259](../issue-2259/README.md) (a lost hull's wreck)
