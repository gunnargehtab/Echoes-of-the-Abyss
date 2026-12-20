# What a Harvester's searchlight should show (#2197)

The owner accepted one beam a hull, cut by its own deck, on 20 December 2026, **all but the
Harvesters**. These are four options for them. None is built: the pick comes first, on Look
Calls, and [art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam) moves before
any code.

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

## What they show

- **At rest every beam ahead is faint, whatever cuts it.** A beam follows live SIG (gate 3). The
  same lamp gives 28 to 46 times as much at work as at rest, so B and C add a faint pool and
  little more. D lights a smaller pool from nearer, and its pool can be seen at rest.
- **At work the beam is strong as built.** Uncut, in B and C, its pool is close to white in every
  navy but the Directorate.
- **D stops brightening at SIG 28.** At the full strength of SIG 45 its pool burned white. The
  hull's lamps and its ring still follow SIG past that. The Knights' pool is still near white.
- **The dark wedge in D's pool** is the hull's own ground shadow, which the chart draws over the
  floor.

## What is staged, and not the game

- The navy, the Harvester's SIG and its rising cargo. At work is SIG 45, Standard throttle on
  nodules ([economy.md](../../economy.md) §3). A Commune Harvester on nodules emits 18 and looks
  as it does at rest, so its sheet shows crystal, at 38.
- The lamp in C and D, a plain ball 1.4 m across on the keel. No model draws one there. Each
  would need a lamp built into four models, which is `shape-work`.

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

Related: [issue-2185](../issue-2185/README.md) ·
[art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam)
