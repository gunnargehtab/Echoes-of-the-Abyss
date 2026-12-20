# Each searchlight starts at a drawn lamp (#2177)

At High every beam of an own hull now starts at a lit part of that hull's model
([art-direction.md](../../art-direction.md#a-beam-starts-at-a-drawn-lamp)). Until now
each started at a point worked out beside the model, in open water, and the owner sent
that step, #1845, back on 17 December 2026. The [target frame](../issue-1799/README.md) and
its cameras stay locked.

**The named GPU's frames are in [gpu](gpu/run.sh)**, taken on 20 December 2026 and read
below. A software rasteriser drew every other game frame here (SwiftShader; each
`readings.json` names it): those guided the round and are not offered for acceptance.

## The named GPU's run

The GTX 1070 of [graphics-standards.md](../../graphics-standards.md) gate 6, in headed
Edge at 1920 × 1080 and pixel ratio 1, unpaced, on `main` at `7bff6ff5`. Five drives
exited 0 with no console error. Reduced motion held the sway and every body.

![The Cruiser at Close on the GTX 1070, three times size: before the change above, main below](gpu/cruiser-origin-x3.png)

| Frame | Before, `b49a4301` | `main` |
| --- | --- | --- |
| The staged Cruiser, Home | [Before](gpu/main-before/cruiser/01-high-home.png) | [After](gpu/cruiser/01-high-home.png) |
| The staged Cruiser, Close | [Before](gpu/main-before/cruiser/02-high-close.png) | [After](gpu/cruiser/02-high-close.png) |
| The staged Cruiser, Survey | not kept | [After](gpu/cruiser/04-high-survey.png) |
| The fleet at rest | not taken | [Home](gpu/rest/05-high-home.png), [Close](gpu/rest/06-high-close.png), [Survey](gpu/rest/08-high-survey.png) |

Three of the Cruiser's four cones show leaving the hull; the port flood's lamp is on the
far side. The bow cone shows from the stem, about 3 m ahead of its lamp: the bow hides the
cone's first metres and takes no light from it, which is what
[#2185](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2185) changes.

**Gate 6 holds, and the casters' `discard` costs nothing the timer can see.** Queued GPU
milliseconds at High, the Cruiser staged and six beams drawn, two runs of each tree taken
in turn. The budget is 8 ms.

| Camera | Before, two runs | `main`, two runs |
| --- | --- | --- |
| Home | 3.81, 3.79 | 3.79, 3.80 |
| Close | 4.02, 3.98 | 3.99, 4.01 |
| Low | 2.97, 2.98 | 2.94, 2.95 |
| Survey | 3.10, 3.13 | 3.11, 3.11 |

The worst single frame on `main` read 6.90 ms unqueued, against the display's 16.7. At
rest, with four beams, High reads 2.82 to 3.72 ms queued and Low 1.22 to 1.60.
[run.sh](gpu/run.sh) takes the set in about ten minutes.

**No acceptance is asked on these frames.** On 18 December the owner picked that a hull
shadows its own beams (#2185) and throws one beam
([#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186)), and both
change what they show. They are the before set for those two builds.

## The staged Cruiser, before and after

![The Cruiser at Close, three times size: main above, the branch below](software/cruiser-origin-x3.png)

The Commune Cruiser at Close, three times size: `main` at `b49a4301` above, the branch
below, on one rasteriser. Above, the four cones begin beside the hull. Below, the mast
beam leaves `hydrophone_mast_main_tip`, the bow beam `bow_light`, and the floods
`lit_port_p1` and `lit_port_s1`, as
[asset-prompts-3d.md](../../asset-prompts-3d.md#the-lamp-each-beam-starts-at) lists them.
A hull takes none of its own beams, and shadows none: `searchlights.test.ts`, "lights no
hull by a lamp of its own, by the id its beams carry", and `searchlightCast.test.ts` hold
that, and no box of these frames measures it. What it costs is in the lower frame: the
top of the fore mast stands in the soft edge of the mast cone, 13 degrees off the beam,
unlit, and leaves no shaft in it.

| Camera | `main` | Branch |
| --- | --- | --- |
| Home | [Before](software/main/cruiser/01-high-home.png) | [After](software/cruiser/01-high-home.png) |
| Close | [Before](software/main/cruiser/02-high-close.png) | [After](software/cruiser/02-high-close.png) |

[Home to Close in motion](software/clip/home-to-close.mp4), on the branch, at ten times
speed: the rasteriser draws High at seconds a frame, so the match clock runs fast. The
frame the owner sent back is the named GPU's,
[1845-cruiser](../issue-2175/1845-cruiser/02-high-close.png).

Both readings count six beams: the Cruiser's four at SIG 55, and the Corvette's bow and
mast at SIG 28. The Light Scout rests at SIG 6 and throws none.

## The fleet at rest

The study's own fleet, unstaged, at High:
[Home](software/rest/01-high-home.png), [Close](software/rest/02-high-close.png) and
[Survey](software/rest/03-high-survey.png). Four beams: the Corvette's and the
Harvester's bow and mast.

## Low does not move

Low throws no beam, at `main` and on the branch. Two takes of `main` give the noise, and
the branch stands inside it at all three cameras:

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2177/software/main-a/01-low-home.png \
  docs/screenshots/issue-2177/software/branch/01-low-home.png \
  --floor=docs/screenshots/issue-2177/software/main-b/01-low-home.png
```

| Camera | Pair | Mean of 255 | Moved over 2 |
| --- | --- | --- | --- |
| Home | floor, `main` twice | 0.25 | 1.72% |
| Home | `main` and the branch | 0.02 | 0.27% |
| Close | floor, `main` twice | 0.42 | 1.43% |
| Close | `main` and the branch | 0.05 | 0.52% |
| Survey | floor, `main` twice | 0.00 | 0.00% |
| Survey | `main` and the branch | 0.00 | 0.00% |

The other two cameras are the same command over `02-low-close.png` and
`03-low-survey.png`. Reduced motion holds the bodies; the fry and the snow still differ
between two takes of one build, which is the floor.

## Taking them again

[run.sh](run.sh) drives #1845's [frames module](../issue-1845/frames.mjs), and starts and
stops its own servers. The Cruiser is [staged](../issue-1845/staging.patch) in the
Harvester's berth on the server and never committed.

```sh
TREE=<a checkout of main> docs/screenshots/issue-2177/run.sh low main-a
TREE=<a checkout of main> docs/screenshots/issue-2177/run.sh low main-b
docs/screenshots/issue-2177/run.sh low branch
docs/screenshots/issue-2177/run.sh rest
docs/screenshots/issue-2177/run.sh cruiser
docs/screenshots/issue-2177/run.sh clip
OUT=$PWD/docs/screenshots/issue-2177/software/main TREE=<a checkout of main> \
  docs/screenshots/issue-2177/run.sh cruiser
```

The clip is the recording between the two marks the drive prints, 50.3 s and 150.6 s in:

```sh
ffmpeg -ss 49 -t 106 -i <the recording>.webm -vf "setpts=PTS/10,fps=24,scale=1280:-2" \
  -an -c:v libx264 -crf 26 -pix_fmt yuv420p home-to-close.mp4
```

On the named GPU, [gpu/run.sh](gpu/run.sh) takes the whole run above. By hand, the frames
module is driven directly, headed and unpaced, as
[issue-2175's run](../issue-2175/run.sh) drives it. Unstaged
first, then with the staging patch applied to the server:

```sh
export VIEW_W=1920 VIEW_H=1080 UNPACED=1
export SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}'
node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
  --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-2177/gpu/rest --steps docs/screenshots/issue-1845/frames.mjs
git apply docs/screenshots/issue-1845/staging.patch   # then restart the servers
QUALITY=high node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
  --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-2177/gpu/cruiser --steps docs/screenshots/issue-1845/frames.mjs
git checkout -- packages/backend/src/sim/maps/freeWaterSlice.ts
```

## Every model's lamps

[lit-parts.md](lit-parts.md) lists every lit part of all 62 hull models beside the part
each beam starts at, and counts where the rows stand on their hulls.
[lit-parts.mjs](lit-parts.mjs) writes it from the committed models.

Two sheets photograph the models the open calls are about on
`tools/hull-renders/inspect.mjs`' lit table, which is not the game:
[three low mast lamps](table/mast-low.png), the Directorate's Corvette and Thurible and
the Knights' Responsory, and [the four Knights models with a beam and no lamp for
it](table/no-lamp.png), the Light Scout and the Harvester over the Abyssal Submersible
and the Clarion. Each is `node tools/hull-renders/inspect.mjs <slug> --view
lamps:345:42:0.8`, or `lamps:35:30:0.8` for the Responsory and `lamps:35:35:0.8` for the
four, cropped to its view and joined.

## What the frames do not show

- **The Knights' five beams with no lamp**, on four classes. Their Light Scout and
  Harvester throw no bow beam, their Abyssal Submersible no mast beam and their Clarion
  neither flood. The study fields the Commune, so no frame here shows one. The call is
  on Look Calls. The Harvester draws [a work lamp](../issue-2197/README.md) since
  20 December 2026.
- **Most mast lamps low on their hulls.** The mast beam starts at the highest lamp a
  model draws, and on 15 of the 38 that is under half way up from its middle. One is in
  a frame: at [Home](software/rest/01-high-home.png) and
  [Close](software/rest/02-high-close.png) the Commune Corvette's mast beam leaves
  `hullline_port_1`, 0.30 of the way up. The Directorate's seven and the Knights'
  seven are in none. That call is on Look Calls too.
- **A sister ship in a beam.** A thrower is left out of its own beam's shadow map by its
  id; `searchlightCast.test.ts` holds that, and no frame stages it.

Related: [art-direction.md](../../art-direction.md#a-beam-starts-at-a-drawn-lamp) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md#the-lamp-each-beam-starts-at) ·
[issue-1845](../issue-1845/README.md) · [issue-2175](../issue-2175/README.md)
