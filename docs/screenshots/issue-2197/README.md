# A Harvester's work light (#2197)

The owner accepted one beam a hull, cut by its own deck, on 20 December 2026, **all but the
Harvesters**, and picked **D** of the four options below the same day: a work light, from a new
lamp under the bow at the floor below it
([art-direction.md](../../art-direction.md#a-harvesters-work-light)). The owner alone accepts it
as built. The [target frame](../issue-1799/target.png) and its cameras stay locked; it shows no
working hull.

**The named GPU drew every frame on this page**, on 20 December 2026: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in headed Edge at 1920 × 1080,
reduced motion on. No drive logged a console error.

## As built

Each sheet has before over built, at rest on the left and at work on the right. Before is option
A. The navy, the Harvester's SIG and its cargo are staged ([built.patch](built.patch)); the lamp
and the beam are the game's.

![The Consortium's Harvester: before, a dim cone ahead at work; built, a cone from the lamp beside the bow and a pool, faint at rest](gpu/built/consortium-near.jpg)

![The Commune's Harvester, the same](gpu/built/commune-near.jpg)

![The Directorate's Harvester, the same](gpu/built/directorate-near.jpg)

![The Knights' Harvester, the same: the beam leaves the bow and no longer the mast](gpu/built/knights-near.jpg)

- **The pool under the bow shows at rest**, at SIG 18, in all four navies. Before, the beam ahead
  showed almost nothing there.
- **Built reads as the picked frames did.** At work the Commune's and the Knights' pools are near
  white, as option D's were.
- **The beam looks 78 degrees down** at Home and Close. At Survey the hulls are drawn larger
  than life and nearer the floor, and it looks 74 to 77. Each beam, a navy:
  [Consortium](gpu/built/consortium.json), [Commune](gpu/built/commune.json),
  [Directorate](gpu/built/directorate.json), [Knights](gpu/built/knights.json).
- **The dark wedge in a pool** is the hull's ground shadow, which the chart draws over the floor.

At Close: [Consortium](gpu/built/consortium-close.jpg) · [Commune](gpu/built/commune-close.jpg) ·
[Directorate](gpu/built/directorate-close.jpg) · [Knights](gpu/built/knights-close.jpg). Whole
frames, the Commune: at rest [Home](gpu/frames/commune-rest-home.png),
[Close](gpu/frames/commune-rest-close.png) and [Survey](gpu/frames/commune-rest-survey.png); at
work [Home](gpu/frames/commune-work-home.png), [Close](gpu/frames/commune-work-close.png) and
[Survey](gpu/frames/commune-work-survey.png). [The clip](gpu/built/clip.mp4) is the Consortium's at
work, Home to the sheets' camera.

### The Consortium's lamp, moved

The owner accepted the look on 20 December 2026 with one change: "hang the Consortium's lamp
where it shows from above". Under the bow plate the lamp showed nothing from straight above,
and 0.4 m² at most at the Home camera's pitch. It now hangs on a boom out of the bow plate's
starboard flank, 9.6 m off the keel, and its pool lands as far to starboard. At 78 degrees the
pool is about 17 m across its middle, so it still lights the wheel's track. From every bearing
at the Home pitch the lamp shows 0.47 m² or more:
`node docs/screenshots/issue-2197/lamp-seen.mjs docs/concept-art/models/harvester-bathyarch.glb`. The sheets above and the Consortium's readings are retaken with
it. [The clip](gpu/built/clip.mp4) still shows it under the plate.

![The Consortium's Harvester close up: the lamp under the bow at work, then on its boom at rest and at work, lit at the bow's corner](gpu/built/consortium-boom.jpg)

### Low moves by one lamp

**This departs from a held condition**: the issue and `dev-loop`'s look-work rule both say Low
does not move. The lamp is part of the model, so Low draws it and throws no beam. The other
reading leaves it off the template Low draws, and the two qualities then draw two hulls. The owner
kept the exception on 20 December 2026: "Low shows the lamp, as built". These Low frames field the
Commune; the Consortium's Low also draws the boom. `main` is `41bda930`, taken
twice for the noise, with the fog and the snow off ([why](../issue-2185/README.md#low-does-not-move)).

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2197/gpu/low-main-a/02-low-close.png \
  docs/screenshots/issue-2197/gpu/low/02-low-close.png \
  --floor=docs/screenshots/issue-2197/gpu/low-main-b/02-low-close.png
```

| Camera | `main` twice, moved over 2 | `main` and the branch, moved over 2 | Where |
| --- | --- | --- | --- |
| Home | 0.00% | 0.00% | x 655 to 695, y 662 to 681 |
| Close | 0.00% | 0.05% | x 116 to 349, y 516 to 583 |
| Survey | 0.00% | 0.00% | nowhere |

At Close 719 pixels move. The new lamp is 167 of them. The other 552 are the halos of the four
older lamps this camera sees, of the hull's five, at most 6 of 255 dimmer: a hull's halo is one amount for its SIG, shared out among its lamps
(`lampHalo.ts`).

### What a frame costs

Queued GPU milliseconds at High, the Commune's fleet at rest, one drive of each tree. Gate 6's
budget is 8 ms.

| Camera | `main` | Built |
| --- | --- | --- |
| Home | 3.19 | 3.19 |
| Close | 3.24 | 3.20 |
| Low | 2.54 | 2.56 |
| Survey | 2.73 | 2.73 |

A hull throws one beam before and after, so nothing the timer can tell was added. The readings:
[`main`](gpu/rest-main/readings.json), [built](gpu/rest/readings.json).

## The four options

**The named GPU drew every frame**, on 20 December 2026: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in headed Edge at 1920 × 1080, High,
reduced motion on. Four drives, one a navy, each without a console error. The sheets are crops at
three quarters of their size.

| Option | Where it starts | Where it looks | What cuts it |
| --- | --- | --- | --- |
| A, as built | The bow lamp, or the Knights' mast lamp | The floor ahead, 25 to 28 degrees down | Its own hull, past 2 m |
| B | The same | The same | Nothing of its own hull |
| C | A new lamp under the bow | The floor ahead, 22 to 24 degrees down | Its own hull, which stands clear |
| D | A new lamp under the bow | The floor below it, 77 to 78 degrees down | Its own hull, which stands clear |

| Navy | Near | Close |
| --- | --- | --- |
| Consortium | [sheet](gpu/consortium-near.jpg) | [sheet](gpu/consortium-close.jpg) |
| Commune | [sheet](gpu/commune-near.jpg) | [sheet](gpu/commune-close.jpg) |
| Directorate | [sheet](gpu/directorate-near.jpg) | [sheet](gpu/directorate-close.jpg) |
| Knights | [sheet](gpu/knights-near.jpg) | [sheet](gpu/knights-close.jpg) |

### What they show

- **At rest every beam ahead is faint, whatever cuts it.** A beam follows live SIG (gate 3). The
  same lamp gives 28 to 46 times as much at work as at rest, so B and C add a faint pool and
  little more. D lights a smaller pool from nearer, and its pool can be seen at rest.
- **At work the beam is strong as built.** Uncut, in B and C, its pool is close to white in every
  navy but the Directorate.
- **D stops brightening at SIG 28.** At the full strength of SIG 45 its pool burned white. The
  hull's lamps and its ring still follow SIG past that. The Knights' pool is still near white.
- **The dark wedge in D's pool** is the hull's own ground shadow, which the chart draws over the
  floor.

### What is staged, and not the game

- The navy, the Harvester's SIG and its rising cargo. At work is SIG 45, Standard throttle on
  nodules ([economy.md](../../economy.md) §3). A Commune Harvester on nodules emits 18 and looks
  as it does at rest, so its sheet shows crystal, at 38.
- The lamp in C and D, a plain ball 1.4 m across on the keel. No model drew one there yet.

## Taking them again

From the repository's root, with no server running. [options.patch](options.patch) is never
committed to the code it patches.

```sh
mkdir -p .dev-loop/harv && echo 0 > .dev-loop/harv/faction
git apply docs/screenshots/issue-2197/options.patch && npm run dev &
for navy in 0 1 2 3; do bash docs/screenshots/issue-2197/drive.sh $navy; done
python docs/screenshots/issue-2197/sheet.py
git checkout -- packages
```

The options' patch applies at `a5d36645`, before the lamps were built. The built frames are the same
with [built.patch](built.patch), and the environment `OUT=built STEPS=built` on
[drive.sh](drive.sh); `CLIP=1` and `RECORD_VIDEO=<dir>` beside them film the clip. Then
[built_sheet.py](built_sheet.py) makes the sheets. The Low and timing drives are
[issue-2185's run.sh](../issue-2185/run.sh), `clear-main-a clear-main-b clear rest`, with
`MAIN=41bda930`; its `rest` drive was run on `main` too.

Related: [issue-2185](../issue-2185/README.md) ·
[art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam)
