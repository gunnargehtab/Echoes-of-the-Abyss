# Lantern light on a passing surface

Evidence for [#1861](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1861),
beside the [High target and its cameras](../issue-1799/README.md).
`main` is `506c67ef`. All frames are from the free-water match in headed Edge on the
named GTX 1070, at 1920 × 1080 and pixel ratio 1. The look is in development; the
frames are for the owner's review, not a claim of acceptance.

## What to look at

| Camera | Main | With lantern light |
| --- | --- | --- |
| Normal Close, snow on, hulls at 300 m | [Before](main/high-close-with-snow.png) | [After](branch/high-close-with-snow.png) |
| Light Scout ordered up beside a lantern | [Before](main/high-reach.png) | [After](branch/high-reach.png) |
| Manta passing the second near lantern | [Before](main/high-manta.png) | [After](branch/high-manta.png) |
| Home, decor held | [Before](main/high-home.png) | [After](branch/high-home.png) |
| Close, decor held | [Before](main/high-close.png) | [After](branch/high-close.png) |
| Low camera at High quality | [Before](main/high-low.png) | [After](branch/high-low.png) |
| Survey | [Before](main/high-survey.png) | [After](branch/high-survey.png) |

[Home to Close, in motion](branch/home-to-close.mp4).

The [scout drive](reach.mjs) selects the opening Light Scout on the canvas and gives it
a fixed-depth move through **MOVE 3D**. The first bell is held at (319, 2041), 190 m
deep. The order and actual arrival are recorded for [main](main/reach.json) and
[the branch](branch/reach.json); this is not a changed spawn or a screenshot-only hull.
Reduced motion holds the decorative loops. Snow is off in the pixel pairs so their
differences measure the surfaces, not passing flakes.

The [manta drive](flyby.mjs) holds only the decorative clock, 2,885 s into the
unchanged orbits. The manta is at (384.3, 2065.3), 163.9 m deep; the bell is at
(402.0, 2062.2), 170.1 m deep. They pass 19.0 m apart. The drive neither moves a
body nor adds a light. Its time hold lives in the capture script, not the client.

## What changed in the frames

The scout stays at SIG 6, 13.24 m from the bell. Its flank picks up a patch of
orchid while the lamps keep their green cores: across the scout's screen box the
mean largest-channel difference is **9.71/255**, with 18.83% of pixels changing by
more than 2. Three core samples (1069,542; 971,555; 865,522) are identical.
The manta's grazing pass is much fainter: 0.20/255 over its box, with 0.93% changing
by more than 2. The normal Close frame is the negative control: no pixel in the
resting scout's box changes by more than 2.

At Low quality, Close and the low camera match `main` exactly over the world area.
Home differs in two pixels by one code value; Survey differs in three by one,
as does a second take of `main` at Survey. No Low pixel differs by more than one.

| High camera | Main queued GPU (ms) | Branch queued GPU (ms) | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Home | 3.48 | 3.66 | 73 | 857,193 |
| Close | 3.54 | 3.89 | 73 | 857,193 |
| Low | 2.79 | 3.16 | 54 | 849,862 |
| Survey | 2.88 | 3.03 | 75 | 859,091 |

One unpaced run per revision. Every camera stayed inside 8 ms; the change added
no draw calls or triangles. The compact [main](main/timing.json) and
[branch](branch/timing.json) records include the unqueued frame and queue load
at each camera. This is the increment's GPU reading, not #1637's promotion run.

## Reproduce

Start `npm run dev` from the revision to capture. With the paths below relative to
that tree, use the same commands on the branch and `main` (pass the feature tree's
absolute path to `reach.mjs` and `flyby.mjs` when driving `main`):

```powershell
$drive = '.claude\skills\run-game\scripts\drive.mjs'
$poses = 'docs\screenshots\issue-1928\frames.mjs'
$here = 'docs\screenshots\issue-1861'
$url = 'http://localhost:5173/?study=free-water'
$env:VIEW_W = '1920'; $env:VIEW_H = '1080'; $env:UNPACED = '1'
$env:SETTINGS_JSON = '{"reducedMotion":true,"reducedMotionChosen":true,"waterDensity":0}'
$env:QUEUE = '0'; $env:FRAMES = 'home,close,low,survey'
node $drive --headed --channel msedge --url $url --out .dev-loop\pixels --steps $poses
node $drive --headed --channel msedge --url $url --out .dev-loop\scout --steps "$here\reach.mjs"
node $drive --headed --channel msedge --url $url --out .dev-loop\manta --steps "$here\flyby.mjs"
```

For `main-again` repeat the pixel drive with `QUALITY=low`. The committed frames drop
the drive's sequence-number prefix. A browser that closes without returning to port
holds its seat for 90 s; let it go before a third drive.

```powershell
foreach ($cam in 'home','close','low','survey') {
  node tools\render-stack\framediff.mjs "$here\main\low-$cam.png" "$here\branch\low-$cam.png" "--floor=$here\main-again\low-$cam.png" --over=0
}
node tools\render-stack\framediff.mjs "$here\main\high-reach.png" "$here\branch\high-reach.png" --box=scout:784,472,1100,622 --box=bow:1069,542,1070,543 --box=mid:971,555,972,556 --box=aft:865,522,866,523
node tools\render-stack\framediff.mjs "$here\main\high-manta.png" "$here\branch\high-manta.png" --box=manta:892,320,976,411
node tools\render-stack\framediff.mjs "$here\main\high-close.png" "$here\branch\high-close.png" --box=rest-scout:799,505,948,555
```

For timing, restore the normal snow, set `QUALITY=high`, `QUEUE=1` and
`QUEUE_STEPS=34000`, and rerun the four cameras. Each camera holds at least 240
frames, then another 240 behind the GPU load. For the clip, unset `UNPACED` and
`SETTINGS_JSON`, set `CLIP=1` and `RECORD_VIDEO` to the capture directory, and use
the same camera script.

## Related

- [The lighting rule](../../art-direction.md#a-lantern-lights-what-passes-it)
- [Gate 6](../../graphics-standards.md) and its High budget
