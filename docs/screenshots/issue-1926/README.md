# A searchlight on a standing prop

The [target frame](../issue-1799/README.md) shows a lamp picking out shapes that stand
above the ground. Here the Commune Cruiser's bow beam crosses two vent chimneys. On
`main` the cone, ground and smoke take its light but the stone does not. On the branch
the near stack catches green light up its side; the far stack catches it lower down
and keeps its amber top. The basalt at the front of the pool shows individual faces.
The bright pool already exists on `main`.

| High camera | `main` (`5cd9ecec`) | Branch |
| --- | --- | --- |
| Vent | [Before](main/10-high-vent.png) | [After](branch/10-high-vent.png) |
| Home | [Before](main/06-high-home.png) | [After](branch/06-high-home.png) |
| Close | [Before](main/07-high-close.png) | [After](branch/07-high-close.png) |
| Low camera | [Before](main/08-high-low.png) | [After](branch/08-high-low.png) |
| Survey | [Before](main/09-high-survey.png) | [After](branch/09-high-survey.png) |

[Home to Close, in motion](home-to-close.mp4). All captures were taken in a live
free-water match, with the HUD, in headed Edge on the GTX 1070 at 1920 × 1080, DPR 1.
The look is in development; these frames are not acceptance.

## What changed

The [difference map](vent-diff.png) colours the pixels that moved by more than 2/255.
The near chimney's box changes by a mean of **32.02/255**, the far chimney's by
**21.00/255**. In the Light Scout's full projected box (424, 170)–(680, 245), the
unrounded mean is **0/255**. The test in
`packages/frontend/test/environmentModels.test.ts` exercises the kelp's bent vertices,
the vent's emissive exclusion and both placement paths through a Low–High–Low switch.

At Low, no pixel of the measured world area at any of the five cameras changes by more
than **1/255** in either the branch pair or the `main` repeat. Close and the low camera
match exactly. The five Low controls and the independent take of each are in `main`,
`branch` and `main-again`; the command below compares them.

## Frame cost

One unpaced run per build with normal snow. Each reading is the station's mean GPU time
behind a fixed load longer than its unqueued mean, not a CPU frame interval. Six beams
were present throughout. The draw counts and triangle counts agree between builds.

| Camera | Main queued ms | Branch queued ms | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Home | 3.92 | 4.05 | 80 | 866,629 |
| Close | 4.27 | 4.24 | 80 | 866,629 |
| Low camera | 3.06 | 3.15 | 54 | 849,886 |
| Survey | 3.17 | 3.17 | 89 | 873,251 |
| Vent | 4.74 | 4.79 | 73 | 861,637 |

[Main timings](main/timing.json) and [branch timings](branch/timing.json) include the
rasteriser, the queue loads and the lamps. All five stations are inside gate 6's 8 ms.
No new draw, pass or render target is needed. A standing slug loaded at both qualities
keeps a second cached model template, as decorative bodies already do.

## Reproduce

Apply [staging.patch](staging.patch) to a **capture checkout's backend only**. It adds
one east-facing Cruiser at (362, 2018), depth 300 m, SIG 55, to the existing fleet.
Neither build moves the vents. Serve that backend with the `main` client and then
with the branch client. With the paths below taken from the branch:

```powershell
$here = 'docs\screenshots\issue-1926'
$drive = '.claude\skills\run-game\scripts\drive.mjs'
$poses = 'docs\screenshots\issue-1928\frames.mjs'
$url = 'http://localhost:5173/?study=free-water'
$env:HULLS = '4'; $env:VIEW_W = '1920'; $env:VIEW_H = '1080'
$env:FRAMES = 'home,close,low,survey,vent'; $env:POSE = 'vent,562,2018,165,-62,13,545'
$env:UNPACED = '1'; $env:QUEUE = '0'
$env:SETTINGS_JSON = '{"reducedMotion":true,"reducedMotionChosen":true,"waterDensity":0}'
node $drive --headed --channel msedge --url $url --steps $poses --out "$here\branch"
```

For `main` use `--out "$here\main"`; for its repeat use `QUALITY=low` and
`--out "$here\main-again"`. The measured area excludes the top strip and bottom console.

```powershell
Get-ChildItem "$here\branch" -Filter '*-low-*.png' | ForEach-Object {
  $f = $_.Name
  node tools\render-stack\framediff.mjs "$here\main\$f" "$here\branch\$f" "--floor=$here\main-again\$f" --over=1
}
node tools\render-stack\framediff.mjs "$here\main\10-high-vent.png" "$here\branch\10-high-vent.png" --box=near:923,390,992,606 --box=far:1100,390,1176,605 --box=scout:424,170,680,245 --json
```

For timing, remove `waterDensity` from the settings, set `QUALITY=high`, `QUEUE=1`
and `QUEUE_STEPS=34000`, and run both clients into separate directories. Their
`readings.json` files are the `timing.json` files above. For the clip, unset `UNPACED`
and `SETTINGS_JSON`; set `CLIP=1` and `RECORD_VIDEO` to the output directory. The clip
is 15 s of that recording from one second before the move, scaled to 1280 × 720.

## Related

- [The receiver rule](../../art-direction.md#a-searchlight-on-a-standing-prop)
- [High's target and cameras](../issue-1799/README.md)
- [Graphics gates](../../graphics-standards.md)
