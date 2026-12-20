# A hull in its own beam (#2185)

At High a hull now takes and shadows the beam it throws
([art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam)). The owner
picked it on 18 December 2026: a set-back bow lamp lights its own bow, and less ground.
The [target frame](../issue-1799/README.md) and its cameras stay locked.

**The named GPU drew every frame here**, on 20 December 2026: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in headed Edge at
1920 × 1080 and pixel ratio 1, with reduced motion on. Before is `73599196` and after is
`b23656a9`. Six drives exited 0 with no console error. The owner alone accepts the look.

## One number is open

A lamp sits on its hull, so some plate is always beside it. Plate inside
`LAMPS.FITTING_M` is the lamp's housing and shadows nothing. It is 2 m as built. Each
sheet shows before, then 2 m, then 8 m.

![The Commune Cruiser's bow beam: whole before, its lower edge cut at 2 m, whole at 8 m](gpu/commune-cruiser.png)

![The Commune Corvette's bow beam: whole before, its lower half and its pool dimmed at 2 m, whole at 8 m](gpu/commune-corvette.png)

![The Knights' Corvette's bow beam: whole before, a thin sliver at 2 m, whole at 8 m](gpu/knights-corvette.png)

![The Commune fleet at Close, the same three](gpu/commune-close.png)

- **At 2 m a foredeck cuts the beam.** The Commune Corvette's deck takes 59% of its light
  and the Knights' Corvette's 86%. The floor behind keeps a quarter.
- **At 8 m both pools come back**, and only a deck longer than that cuts one.
- **The lit bow is a thin line at either.** A lamp low on its deck grazes the plate, so
  little of its light lands there. No bow burns out, so no frame here asks for a share of
  its own.

[own-plate.md](own-plate.md) has every model. Of 61, 24 are shut at 2 m and 5 at 8 m.

## The Knights' Harvester

Its one beam starts at its mast lamp and looked 10 degrees up. Since the owner's call of
20 December 2026 it looks at the floor ahead, 26 degrees down at Close. Its own back takes
all of that beam at 2 m and 70% at 8 m. At SIG 18 the beam is faint in any case, and no
sheet shows it.

## What a frame costs

Queued GPU milliseconds at High, one run, no timing run. Each reading is
beside its sheet in `gpu/`.

| Camera | Commune, before | 2 m | 8 m | Knights, before | 2 m | 8 m |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 3.25 | 3.28 | 3.34 | 3.33 | 3.36 | 3.31 |
| Close | 3.37 | 3.38 | 3.46 | 3.42 | 3.36 | 3.37 |
| Low | 2.62 | 2.74 | 2.67 | 2.68 | 2.71 | 2.68 |
| Survey | 2.80 | 2.92 | 2.87 | 2.86 | 2.88 | 2.87 |

The thrower's own kind is drawn into its beam's map, so the Commune's Home goes from 72
calls to 76 and from 865,859 triangles to 876,179, under the crater's 950,000.

## Still owed

Low against `main`, a clip and the timing run wait for the number, and are taken on it.

## Taking them again

[run.sh](run.sh) takes the six in about ten minutes. The Cruiser is
[staged](../issue-1845/staging.patch) and so is [the Knights' fleet](knights.patch), on the
server and never committed. The 8 m drives move the constant in the working tree and put it
back. Copy the script out of the tree first, since its before drives check out a commit
without it:

```sh
cp docs/screenshots/issue-2185/run.sh .dev-loop/ && bash .dev-loop/run.sh
```

Related: [art-direction.md](../../art-direction.md#a-hull-stands-in-its-own-beam) ·
[issue-2186](../issue-2186/README.md) · [issue-2177](../issue-2177/README.md)
