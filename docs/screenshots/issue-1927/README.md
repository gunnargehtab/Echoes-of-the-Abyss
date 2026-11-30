# The shadow behind the chimney

The [target](../issue-1799/README.md) puts lit stone beside dark ground. The
[before frame](main/10-high-vent.png) already lights both chimneys from the left.
In the [after frame](branch/10-high-vent.png), each cuts a shaft to the right,
across the pool and through the water. Neither the vent's own amber light nor
the whole pool goes dark. This is High in development, not visual acceptance.

| Camera | Main, `688494d7` | Branch |
| --- | --- | --- |
| Home | [Before](main/06-high-home.png) | [After](branch/06-high-home.png) |
| Close | [Before](main/07-high-close.png) | [After](branch/07-high-close.png) |
| Low camera | [Before](main/08-high-low.png) | [After](branch/08-high-low.png) |
| Survey | [Before](main/09-high-survey.png) | [After](branch/09-high-survey.png) |
| Vent | [Before](main/10-high-vent.png) | [After](branch/10-high-vent.png) |

[Home to Close in motion](home-to-close.mp4). Same live match setup and HUD, headed
Edge on the GTX 1070, 1920 × 1080 at DPR 1. [Timing](timing.json) is a separate
unpaced, queued drive with normal snow: Home **4.06 ms**, Close **4.29 ms**, the
low camera **3.20 ms**, Survey **3.16 ms** and Vent **4.81 ms** with six beams.
The shadow fits in the existing tile; there is no additional pass or target.

## Reproduce

Use the [#1926 staging patch and drive instructions](../issue-1926/README.md#reproduce),
changing the output root to `docs\screenshots\issue-1927`. Only the capture backend
applies that patch. For timing use `QUEUE_STEPS=34000`; for Low's independent
repeat, run `main` again with `QUALITY=low`. The [difference map](diff.png) marks
the changed pixels in red. Between the near stack and the far stack, the lee moves
by **13.03/255** (largest RGB channel per pixel, averaged); the Light Scout box
stays unchanged. No pixel in Low's measured world area moves by more than 1/255 at
any camera, in either the branch pair or the `main` repeat.

```powershell
$h = 'docs\screenshots\issue-1927'
node tools\render-stack\framediff.mjs "$h\main\10-high-vent.png" "$h\branch\10-high-vent.png" --box=lee:977,542,1074,595 --box=scout:424,170,680,245 --out="$h\diff.png"
Get-ChildItem "$h\branch" -Filter '*-low-*.png' | ForEach-Object {
  $f = $_.Name
  node tools\render-stack\framediff.mjs "$h\main\$f" "$h\branch\$f" "--floor=$h\main-again\$f" --over=1
}
```

The High Vent pair, over 2/255:

| Region | Mean of 255 | Moved over 2 | Box that moved |
| --- | --- | --- | --- |
| World | 0.37 | 3.55% | x 979 to 1555, y 388 to 652 |
| Lee | 13.03 | 78.41% | x 981 to 1074, y 542 to 595 |
| Scout | 0.00 | 0.00% | nothing moved |

Low quality, world area x 0 to 1920 and y 52 to 870:

| Camera | Repeat mean of 255 | Branch mean of 255 | Repeat over 1 | Branch over 1 |
| --- | --- | --- | --- | --- |
| Home | 0.00 | 0.00 | 0.00% | 0.00% |
| Close | 0.00 | 0.00 | 0.00% | 0.00% |
| Low camera | 0.00 | 0.00 | 0.00% | 0.00% |
| Survey | 0.00 | 0.00 | 0.00% | 0.00% |
| Vent | 0.00 | 0.00 | 0.00% | 0.00% |

## Related

- [The standing prop rule](../../art-direction.md#a-searchlight-on-a-standing-prop)
- [The beam's shadow map](../issue-1928/README.md)
