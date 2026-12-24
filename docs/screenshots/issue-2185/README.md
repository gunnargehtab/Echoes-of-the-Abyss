# A hull in its own beam (#2185)

At High a hull now takes and shadows the beam it throws
([art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam)). The owner
picked it on 18 December 2026: a set-back bow lamp lights its own bow, and less ground.
The [target frame](../issue-1799/README.md) and its cameras stay locked.

**The named GPU drew every frame here**, on 20 December 2026: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in headed Edge at
1920 × 1080 and pixel ratio 1, with reduced motion on. Every drive exited 0 with no
console error, and each `readings.json` names the card. The owner alone accepts the look,
and takes [#2186](../issue-2186/README.md)'s one beam a hull on these frames too.

## The number, decided

A lamp sits on its hull, so some plate is always beside it. Plate inside
`LAMPS.FITTING_M` is the lamp's housing and shadows nothing. **The owner kept it at 2 m**
on 20 December 2026, on these four sheets: the deck cuts the beam wherever it stands in
it. Each shows before, at `73599196`, then 2 m, then 8 m, both at `b23656a9`.

![The Commune Cruiser's bow beam: whole before, its lower edge cut at 2 m, whole at 8 m](gpu/commune-cruiser.png)

![The Commune Corvette's bow beam: whole before, its lower half and its pool dimmed at 2 m, whole at 8 m](gpu/commune-corvette.png)

![The Knights' Corvette's bow beam: whole before, a thin sliver at 2 m, whole at 8 m](gpu/knights-corvette.png)

![The Commune fleet at Close, the same three](gpu/commune-close.png)

- **At 2 m a foredeck cuts the beam.** The Commune Corvette's deck takes 59% of its light
  and the Knights' Corvette's 86%. The floor behind keeps a quarter.
- **The lit bow is a broken thin line**, a few bright pixels long at these cameras, and the
  Knights' Corvette shows none. A lamp low on its deck grazes the plate, so little of its
  light lands there. No bow burns out, so no frame here asks for a share of its own.

[own-plate.md](own-plate.md) has every model. Of 61, 24 lose nine tenths or more at 2 m.
It was 24 on these frames, and 22 between two Harvesters' lamps moving
([#2197](../issue-2197/README.md)) and the Directorate's hulls being lapped
([#2248](../issue-2248/README.md)).

## The look as built

Taken at `01903195`, whose client and shared code is this pull request's.

| Frame | Before | Built |
| --- | --- | --- |
| The staged Cruiser, Home | [before](gpu/main/01-high-home.png) | [built](gpu/built/01-high-home.png) |
| The staged Cruiser, Close | [before](gpu/main/02-high-close.png) | [built](gpu/built/02-high-close.png) |
| The staged Cruiser, Survey | [before](gpu/main/03-high-survey.png) | [built](gpu/built/03-high-survey.png) |

Before is `main` at `456b886e`. [Home to Close in motion](gpu/clip/home-to-close.mp4), as
built, at the match's own speed.

## The quiet Harvesters

![Two Harvesters at Close, each before and built: the Commune's faint pool gone, the Knights' beam now under its bow and barely seen](gpu/harvesters.png)

Both rest at SIG 18, where a beam is faint before anything cuts it. This is how they stood on
20 December 2026, before [their work light](../issue-2197/README.md) took the beam's place.

- **The Commune's** lamp is set back on its deck. Its faint pool on the floor is gone, and
  a few lit specks of snow are left.
- **The Knights'** beam starts at its mast lamp and looked 10 degrees up. Since the owner's
  call of 20 December 2026 it looks at the floor ahead, 26 degrees down at Close. Its own
  back takes all of that beam, so at rest it lights almost nothing a player can see.

## Low does not move

Low throws no beam, at `main` or on the branch, and the two draw the same pixels. `main` is
`456b886e`, taken twice for the noise. The marine snow is off, and the fog with it, since
one setting holds both:

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2185/gpu/low-main-a/01-low-home.png \
  docs/screenshots/issue-2185/gpu/low/01-low-home.png \
  --floor=docs/screenshots/issue-2185/gpu/low-main-b/01-low-home.png
```

| Camera | Pair | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| Home | floor, `main` twice | 0.00 | 0.00% |
| Home | `main` and the branch | 0.00 | 0.00% |
| Close | floor, `main` twice | 0.00 | 0.00% |
| Close | `main` and the branch | 0.00 | 0.00% |
| Survey | floor, `main` twice | 0.00 | 0.00% |
| Survey | `main` and the branch | 0.00 | 0.00% |

The other two cameras are the same command over `02-low-close.png` and
`03-low-survey.png`.

**Why the snow is off.** With it on, a page load leaves the snow at one of two heights,
[a pixel or two apart](gpu/snow-heights.png). It sinks until reduced motion reaches it, and
how long that takes is the load's (`water.ts`, `MarineSnow.update`). This change touches no
line of that file. Four takes of `main` stood at one height and two of the branch at the
other, 1.4% of Home's pixels apart. That is the load and not the branch, since
[issue-2186](../issue-2186/README.md#low-does-not-move)'s two takes of `main` stand at both.
Read against those two, with the fog and the snow on:

| Home | Against | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| [The branch](gpu/low-snow/01-low-home.png) | `main`, [issue-2186's second take](../issue-2186/gpu/low-main-b/01-low-home.png) | 0.01 | 0.01% |
| [`main`](gpu/low-snow/main-01-low-home.png) | `main`, [issue-2186's first take](../issue-2186/gpu/low-main-a/01-low-home.png) | 0.00 | 0.00% |

## What a frame costs

The timing run: queued GPU milliseconds at High, the Cruiser staged, two drives of each
tree taken in turn. Gate 6's budget is 8 ms.

| Camera | `main`, two runs | Built, two runs | Built, Knights |
| --- | --- | --- | --- |
| Home | 3.19, 3.21 | 3.25, 3.23 | 3.45 |
| Close | 3.27, 3.28 | 3.28, 3.25 | 3.47 |
| Low | 2.53, 2.55 | 2.55, 2.54 | 2.71 |
| Survey | 2.73, 2.73 | 2.73, 2.74 | 2.87 |

**The change costs about 0.04 ms at Home and nothing the timer can tell at the other
three**: two runs of one tree differ by up to 0.03. The
thrower's own kind is drawn into its beam's map, so Home goes from 72 calls to 76 and from
866,021 triangles to 876,435, under the crater's 950,000.

One frame of one built run read 21.2 ms unqueued, at the first camera of the drive, over
the display's 16.7. The second built run's worst there was 5.8 ms. No other frame passed
6.5 in those four drives, the Knights' one or [the fleet at rest](gpu/rest/readings.json).

## Taking them again

[run.sh](run.sh) takes every drive here in about 50 minutes, or the ones it is given by
name. The Cruiser is [staged](../issue-1845/staging.patch) and so is
[the Knights' fleet](knights.patch), on the server and never committed. The 8 m drives move
the constant in the working tree and put it back. Copy the script out of the tree first,
since its before drives check out a commit without it:

```sh
cp docs/screenshots/issue-2185/run.sh .dev-loop/ && bash .dev-loop/run.sh
```

The clip is cut round the camera's move, 21.3 s to 31.2 s into the recording:

```sh
ffmpeg -ss 20.2 -t 15.5 -i <the recording>.webm -vf "fps=25,scale=1280:-2" \
  -an -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart home-to-close.mp4
```

Related: [art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam) ·
[issue-2186](../issue-2186/README.md) · [issue-2177](../issue-2177/README.md)
