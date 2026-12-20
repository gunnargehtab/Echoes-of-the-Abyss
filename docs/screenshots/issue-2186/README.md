# One beam a hull, from its bow (#2186)

At High every own hull now throws one beam, its bow lamp's
([art-direction.md](../../art-direction.md#a-beam-from-each-lamp)). The owner decided it
for now on 18 December 2026, on frames of a Cruiser throwing four. The
[target frame](../issue-1799/README.md) and its cameras stay locked.

**The named GPU drew every game frame here**, on 20 December 2026: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in headed Edge at
1920 × 1080 and pixel ratio 1, with reduced motion on. The branch stood at `1538c4fc`. Six
drives exited 0 with no console error, and each `readings.json` names the card. The owner
alone accepts the look.

## Before and after

![The Cruiser at Close: four beams before, above, and one from the bow after, below](gpu/cruiser-before-after.png)

The staged Commune Cruiser at Close, cropped: before above, after below. Before, the
mast beam ran ahead over the level and a flood pooled on each side. After, the bow beam
alone leaves the stem and pools on the floor ahead.

| Frame | Before | After |
| --- | --- | --- |
| The staged Cruiser, Home | [six beams](../issue-2177/gpu/cruiser/01-high-home.png) | [two](gpu/cruiser/01-high-home.png) |
| The staged Cruiser, Close | [six](../issue-2177/gpu/cruiser/02-high-close.png) | [two](gpu/cruiser/02-high-close.png) |
| The staged Cruiser, Survey | [six](../issue-2177/gpu/cruiser/04-high-survey.png) | [two](gpu/cruiser/04-high-survey.png) |
| The fleet at rest, Home | [four](../issue-2177/gpu/rest/05-high-home.png) | [two](gpu/rest/01-high-home.png) |
| The fleet at rest, Close | [four](../issue-2177/gpu/rest/06-high-close.png) | [two](gpu/rest/02-high-close.png) |
| The fleet at rest, Survey | [four](../issue-2177/gpu/rest/08-high-survey.png) | [two](gpu/rest/04-high-survey.png) |

The before frames are [issue-2177](../issue-2177/README.md)'s, at `7bff6ff5`. The change
was built on `fe9a9b80`, and only docs moved between the two.

Each reading names every beam by its hull and lamp. The Cruiser at SIG 55, the Corvette
at 28 and the Harvester at 18 throw a bow beam each, and the Light Scout at SIG 6 throws
none. [Home to Close in motion](gpu/clip/home-to-close.mp4), on the staged Cruiser, at
the match's own speed.

## Low does not move

Low throws no beam, at `main` or on the branch. Two takes of `main` give the noise:

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2186/gpu/low-main-a/01-low-home.png \
  docs/screenshots/issue-2186/gpu/low/01-low-home.png \
  --floor=docs/screenshots/issue-2186/gpu/low-main-b/01-low-home.png
```

| Camera | Pair | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| Home | floor, `main` twice | 0.14 | 1.38% |
| Home | `main` and the branch | 0.00 | 0.00% |
| Close | floor, `main` twice | 0.29 | 1.13% |
| Close | `main` and the branch | 0.00 | 0.00% |
| Survey | floor, `main` twice | 0.00 | 0.00% |
| Survey | `main` and the branch | 0.00 | 0.00% |

The other two cameras are the same command over `02-low-close.png` and
`03-low-survey.png`.

## What a frame costs

No timing run is owed, since the change adds no pass and takes beams away. The drives
read it all the same: queued GPU milliseconds at High, one run, beside #2177's reading of
the same day.

| Camera | Cruiser, six beams | Cruiser, two | At rest, four beams | At rest, two |
| --- | --- | --- | --- | --- |
| Home | 3.79 | 3.31 | 3.62 | 3.25 |
| Close | 3.99 | 3.39 | 3.72 | 3.30 |
| Low | 2.94 | 2.63 | 2.82 | 2.60 |
| Survey | 3.11 | 2.84 | 2.96 | 2.84 |

## What the frames do not show

- **The Knights' Harvester and Light Scout.** The study fields the Commune. The Harvester
  draws no bow lamp and keeps its mast beam, and the Light Scout throws none.
  `packages/frontend/test/hullLampSeats.test.mjs` holds both, and every other model to a
  bow beam. Both calls were open on Look Calls then. The Harvester throws
  [a work light](../issue-2197/README.md) since 20 December 2026.
- **A hull lit by its own beam.** The bow still hides the beam's first 3 m or so and takes
  no light from it, until
  [#2185](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2185).

## Taking them again

[run.sh](run.sh) takes the set in about twelve minutes, with the Cruiser
[staged](../issue-1845/staging.patch) on the server and never committed. The drive
prints where the move starts in the recording, 21.1 s in, and ends, 30.8 s in. The clip
is cut round it, from 20 s to 35.5 s:

```sh
ffmpeg -ss 20 -t 15.5 -i <the recording>.webm -vf "fps=25,scale=1280:-2" \
  -an -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart home-to-close.mp4
```

Related: [art-direction.md](../../art-direction.md#a-beam-from-each-lamp) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md#searchlights-a-hull-class-throws) ·
[issue-2177](../issue-2177/README.md) · [issue-1845](../issue-1845/README.md)
