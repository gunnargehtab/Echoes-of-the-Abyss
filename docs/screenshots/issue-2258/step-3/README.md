# Issue 2258, step 3: the rock under the Vent Tap

The rock the Directorate's Vent Tap stands on, its chimney, lobes and apron, is drawn at 0.65 of the yard's
own black, so that the pool of light on the apron is about as bright as the lit mouth again
([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-yards-in-their-ships-finish--spec-2258)). The owner
accepted [the yards](../step-2/README.md#on-the-gtx-1070) on 25 December 2026 and took this with them: "The
darker apron".

**The GTX 1070 drew every frame here**, in Edge: `main` just before, `386d2217d`, against the build,
`75b68dea3`. The built yard is the trial the owner took.

## Beside the trial

![The Vent Tap at High from 50 degrees, from 18 and from Close: step 2's on the left, the trial the owner took, and the build on the right](gpu/trial-beside-built.jpg)

The trial is the right-hand column of [vent-tap.jpg](../step-2/gpu/vent-tap.jpg): the same card drew it, with
the level rewritten in the client as the page fetched it.

## What was wrong

At High the yard throws a flood on its own apron. [Step 2](../step-2/README.md) put the apron in the yard's
black, which throws back more of that light than the old one did, and the pool came out paler and brighter
than the lit mouth beside it.

[pool.py](pool.py) reads the yard from 50 degrees at High, the mean luma of 255 in three boxes:

| | The pool | The lit mouth | The apron, clear of the pool |
| --- | --- | --- | --- |
| Before #2258 | 115 | 115 | 37 |
| Step 2 | 147 | 114 | 44 |
| The trial | 120 | 114 | 34 |
| **Built** | **120** | **114** | **34** |

## What moves

- **One finish on seven parts.** The chimney, its five lobes and the apron go from `brim_black` to
  `ground_black`, the same hex and polish under a name of its own, and the client draws that name at 0.65 of
  the yard's black (`GROUND_LIFT`). The model's geometry is the same byte for byte, and so are the chart's
  four maps when they are baked again.
- **Low moves too.** One name is one value at both qualities, as in the trial. Low throws no pool, so all
  that shows there is the darker rock ([low.jpg](gpu/low.jpg)).
- **Nothing else.** The Bio-Reactor throws no light on its mat, so its ground keeps the brim's black.

## On the GTX 1070

| Frame | What it shows |
| --- | --- |
| [`gpu/trial-beside-built.jpg`](gpu/trial-beside-built.jpg) | At High from 50 degrees, from 18 and from Close: step 2's, the trial, the build |
| [`gpu/low.jpg`](gpu/low.jpg) | The same three at Low, step 2's beside the build |
| [`gpu/cameras-high.jpg`](gpu/cameras-high.jpg) | Home, Close and Survey with the HUD on, before on the left |
| [`gpu/cameras-low.jpg`](gpu/cameras-low.jpg) | The same at Low |
| [`gpu/palettes.jpg`](gpu/palettes.jpg) | The build in deuteranopia, protanopia and tritanopia, from 50 degrees and from 18 |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera swings past the yard from high to low, before above built, 90 stills at 30 a second |

- **The build is the trial.** In a box round the yard the two frames differ by more than 8 of 255 on 0.4 to
  0.7 % of the pixels, specks in the water, at both qualities and from both heights. Step 2's differ from the
  trial's on 18 to 30 %.
- **The yard still stands off the floor.** From Close its apron is 12.9 L\* over the floor at High, for 18.5
  before, and 13.8 at Low, for 19.0 (`pool.py` on the Close frames).
- **No view burns with the lamps out.** Of 72, from 36 sides at 18 and at 10 degrees, none holds a pixel over
  luma 200.
- **The palettes hold.** The pool, the lamps, the pale seams and the ribbed shells read apart in all three.
- **It draws what it drew**: 195 calls in the frame from 18 degrees at High, before and built. So it was not
  timed.

Every frame was taken with reduced motion on. Nothing in this step moves.

## Taking the frames

```bash
git apply docs/screenshots/issue-2258/staging.patch
STAGE=yards .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2258/step-3/vent.mjs still,play,clip <out-dir>       # QUALITY=low for Low
PALETTE=deuteranopia node docs/screenshots/issue-2258/step-3/vent.mjs still <out-dir>
PITCH=18,10 node docs/screenshots/issue-2258/lamps-out.mjs directorate <out-dir> VentTap
python docs/screenshots/issue-2258/step-3/pool.py <frame.png> [...]
```

`HEADED=1 CHANNEL=msedge` before a driver draws on a desktop's GPU.

Related: [the targets](../README.md) · [step 1, the Knights'](../step-1/README.md) ·
[step 2, the Directorate's](../step-2/README.md) · [art-direction.md](../../../art-direction.md) ·
[graphics-standards.md](../../../graphics-standards.md)
