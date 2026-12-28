# Issue 2429: the dust of the arch's fall, at High

When Sorrowgate's arch falls at T+10:40, the cloud of dust that is drawn cannot be seen. The owner asked for one that can, at
High, and picked it from three mock-ups on 27 December 2026
([#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429)). The rules are in
[sorrowgate-arch-study.md](../../sorrowgate-arch-study.md#the-dust-of-the-fall) §12.

The frames are a software rasteriser's. The owner accepted the look on 28 December 2026 on [the GTX 1070's](gpu/README.md),
where gate 6 passes at 3.40 ms of 8.

## The target

The mock-up the owner picked, in the middle column of the first two sheets: dust that hangs for a moment where the arch
stood, then rolls out over the flight. The build is the same 384 puffs on the same paths, but for four things:

- **It has no cards.** The mock-up drew flat cards of light. The build draws soft balls that end where the ground, the wall or
  a hull does.
- **Each puff sends 10 to 17 % more light through its heart**, since a ball that a wall or the floor cuts gives less than a
  whole card did: 0.045 of the silt's colour, for 0.03 of a paler one. In eleven windows of the sheets below the two read
  within 5 of 255 of each other ([pick.py](pick.py)): the wall at the pier 49 for 53, its foot 66 for 61.
- **Every puff comes up in 0.8 s.** In the mock-up each took a twentieth of its own life, 0.5 to 0.9 s. So the wall's foot
  fills some 0.2 s sooner than in the first film, as it does in [the third way](#how-it-starts) the owner watched and took.
- **No searchlight lights it.** The mock-up's dust took the player's beams. In the mission none stands there while the dust
  does, but for the second an escort dives.

## The frames

![The opening, 4 and 8 s after the fall. Before: bare dark rock. The mock-up and the build: pale dust in the arch's outline, then a low sheet of it over the four escorts](opening.jpg)

![The west pier from 330 m, 4 s after. Before: near black. The mock-up and the build: the wall, the rubble and an escort stand in pale dust](pier.jpg)

![The survey, 8 s after: the dust is a small pale patch at the foot of the rock](survey.jpg)

With the HUD, 8 s after the fall: [the opening](hud-opening.jpg) and [the pier](hud-pier.jpg).

![Twelve moments from the opening: falling blocks at 0.2 and 0.6 s, dust at the foot at 1.5 s, the arch's outline whole in it at 2.5 s, sinking from 4 s, a low sheet over the escorts by 8 s, thin at 12 s and gone to the eye at 14 s](moments.jpg)

The [clip](clip.mp4) is the first 16 s of it, until nothing of the dust is left to see, with the camera coming down from the
opening to the flight. The dust's clock is held for each of its frames, so the clip runs at the fall's own speed.

## How it starts

![The opening at 0.6, 1.5 and 2.5 s after the fall, three ways: at once, the arch's outline stands in dust from 0.6 s; in 1.5 s, it has half filled from the foot; in 2.5 s, as in the mock-up, its place is empty at 0.6 s](start.jpg)

The first build filled the arch's outline at once, which the mock-up had not, so three ways went to the owner on Look Calls,
with the first five seconds [side by side](start.mp4). The owner took the third on 27 December 2026:

- **At once (recommended).** The outline stands within a second: the pick was dust that hangs where the arch stood, and this
  one does from the first moment.
- **In 1.5 s.** It fills from the foot, so the place is bare at its crown for a moment.
- **In 2.5 s, as in the mock-up (taken, built).** The place stands bare for the first second, but for falling blocks.

From 3.5 s on the three look the same. [start.py](start.py) says how they were taken.

## The flight reads through it

The dust only adds light, and every mark is drawn after it. At the opening each escort's ring stands out from the ground
beside it by a contrast of 1.25 to 1.39 in the dust, and of 1.12 to 1.37 once it is down, read by [rings.py](rings.py) on
[these cuts](rings):

| | West | Middle | East | South |
| --- | ---: | ---: | ---: | ---: |
| 4 s after the fall | 1.25 | 1.28 | 1.26 | 1.35 |
| 8 s | 1.27 | 1.31 | 1.30 | 1.33 |
| 10 s | 1.37 | 1.33 | 1.36 | 1.39 |
| The dust down | 1.18 | 1.23 | 1.12 | 1.37 |

In the three colour-vision palettes the rings read 1.30 to 1.43 at 8 s, and 1.17 to 1.37 with the dust down.

## What it costs

One draw, into the pass at a quarter of the frame's pixels, for 20.5 s. [layers.mjs](layers.mjs) counts how many times over
the dust covers that pass, 0.52 million pixels, at its densest second:

| Camera | Layers | Pixels drawn |
| --- | ---: | ---: |
| The opening | 0.9 | 0.5 million |
| Survey | 0.2 | 0.1 million |
| The low court, 650 m off | 6.3 | 3.2 million |
| The flight, 260 m off | 43.2 | 22.4 million |
| The west pier, 330 m off, in the dust | 44.5 | 23.1 million |
| 120 m off, in the middle of it | 74.9 | 38.8 million |

On the GTX 1070 that is 1.0 ms at its dearest, from the middle of it, where the whole view takes 3.40 ms of gate 6's 8. At
the opening it cannot be read ([the run](gpu/README.md#gate-6)).

That pass is half the frame's size each way. So where a rock stands in front of the dust, the dust's edge along it steps by
two pixels, as the light of a growth and of a searchlight does there.

## Low does not move

Three cameras at Low once the arch is down, twice before and once after this change, with reduced motion and no particle or
panel, in [low-control](low-control). At each camera the three files are the same to the byte. Two different cameras read
alike move 78 %.

```bash
cd docs/screenshots/issue-2429/low-control
for n in H F S; do node ../../../../tools/render-stack/framediff.mjs before-$n.png after-$n.png \
  --floor=before-again-$n.png --area=frame; done
```

With motion on, Low raises the motes it raised, and `fallDust.test.ts` holds that it draws no dust.

## How they were taken

[fall.mjs](fall.mjs) takes every frame and the clip, and says how to run it. The arch falls at T+10:40. For these,
[early.py](early.py) brought that to T+0:30 in a private copy, which is never committed:

```bash
python3 docs/screenshots/issue-2429/early.py <a copy of the repository>
# in that copy, with its server and client running
VIEW_W=1920 VIEW_H=1080 SETTINGS_JSON='{"graphicsQuality":"high"}' POSES=H,F,S AT=4,8 TAG=built HUD=0 \
  node .claude/skills/run-game/scripts/drive.mjs --entry tutorial --url 'http://localhost:5173/' \
  --out <dir> --steps docs/screenshots/issue-2429/fall.mjs
```

The dust is held at each second it is shown at (`window.__archStudy({ fallS })`). `main` cannot hold its fall, so its frames
are at true seconds. [sheet.py](sheet.py) lays the frames side by side and cuts the rings. What each took beside the above:

| Frames | How | Version |
| --- | --- | --- |
| Before, in the sheets | `TAG=before` | `73e67bfb3`, which this change was built on |
| Built | `TAG=built` | `fd31e52d8` |
| With the HUD, and the rings | `TAG=hud AT=8`, `TAG=ring POSES=H AT=4,8,10,20.4`, no `HUD=0` | `fd31e52d8` |
| The rings in a palette | the same at 8 and 20.4, `TAG` its name, `"palette":"protanopia"` in `SETTINGS_JSON` | `813a6e967`, whose dust is this from 4.5 s on |
| Twelve moments | `TAG=m POSES=H` at 1,280 × 720 | `fd31e52d8` |
| The clip | `CLIP=1 FPS=10 SECS=16 HUD=0` at 1,280 × 720 | `fd31e52d8` to 5 s, then `86d19002f`, whose dust is this from 4.5 s on |
| The three ways to start | [start.py](start.py) | `e61fd15d0`, with two numbers its own |
| Low, before and after | `REAL=1 AT=25 REDUCED_MOTION=1 PARTICLES=0 HUD=0` at 1,280 × 720 | `73e67bfb3` and `fd31e52d8` |
| The mock-up | its source is `f/2429-study.txt` in the owner's Look Calls page | a trial on `899bbbc4a` |

Related: [the run on the GTX 1070](gpu/README.md) · [sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) §12 ·
[issue-2378](../issue-2378/README.md) · [graphics-standards.md](../../graphics-standards.md), gate 6
