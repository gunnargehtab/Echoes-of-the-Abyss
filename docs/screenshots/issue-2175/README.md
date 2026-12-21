# The eight built High steps on the named GPU (#2175)

Frames for the owner's acceptance of the eight High steps built and merged but not
accepted ([art-direction.md](../../art-direction.md#what-is-built-at-high)). Each step's
own frames module drew it again on current `main`, since the recolour (#2158), the pale
alloy (#2151) and the cast edge (#1888) changed what those steps' earlier frames show.

**The named GPU drew every frame here**: the GTX 1070 of
[graphics-standards.md](../../graphics-standards.md) gate 6, in headed Edge at 1920 × 1080
and pixel ratio 1, on 17 December 2026, on `main` at `f4ecb7e4`. Each `readings.json`
names that renderer with `"software": false`. Reduced motion held the camera's sway and
every body at its loop's start; the marine snow was left on, as a player sees it. The
looks are put to the owner on Look Calls, one call a step, and none is accepted here.

## The frames

| Step | Folder | Staging | What it shows |
| --- | --- | --- | --- |
| A searchlight on a standing prop ([#1926](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1926)) | [1926](1926) | [issue-1926/staging.patch](../issue-1926/staging.patch) | Low and High at Home, Close, Low, Survey and the vent camera |
| A beam from each lamp ([#1845](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1845)) | [1845-rest](1845-rest), [1845-cruiser](1845-cruiser), [1845-belly](1845-belly) | none; [staging.patch](../issue-1845/staging.patch); [staging-belly.patch](../issue-1845/staging-belly.patch) | The opening fleet at both qualities; the Cruiser's four beams at High; the manta's belly in a beam at Close |
| A structure lights its approach ([#1929](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1929)) | [1929](1929) | [issue-1929/staging.patch](../issue-1929/staging.patch) | Low and High at the four stations and Dock |
| A lantern lights what passes it ([#1861](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1861)) | [1861-stations](1861-stations), [1861-reach](1861-reach), [1861-flyby](1861-flyby) | none | The four stations; a Light Scout under a lantern; the manta's pass |
| Life and effects ([#1837](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1837)) | [1837](1837) | none | Low and High at the four stations and the garden close |
| Every map's lit smoke ([#1853](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1853)) | [1853](1853) | none | Ventfront Divide at Home, Field, Close and Survey |
| Snow in a beam ([#1855](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1855)) | [1855](1855) | none | The four stations, and the plume with the beam and on Silent Running |
| The crater from above ([#1891](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1891)) | [1891](1891) | none | Low and High at the four stations |

On 17 December 2026 the owner accepted seven of the steps on these frames: those of
issues #1926, #1929, #1861, #1837, #1853, #1855 and #1891. They sent back the step of
issue #1845, asking where a searchlight comes from: each beam starts at a point worked
out beside the model, at no lamp on it
([#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177)).

Five of the modules queue their frames as they take them. Their High readings run from
2.11 to 4.04 ms of GPU time, inside gate 6's 8 ms. The set is not a timing run: gate 6's
station table on this code is the one of 16 December
([issue-1637/gpu](../issue-1637/gpu/README.md)).

## The promotion run

The owner accepted seven of the eight steps on 17 December 2026 (#1845 was sent back).
Their numbers became SPEC with the checks a promotion owes, run once on the GTX 1070 in
headed Edge, on `main` at `4b49fbfd`: the three colour-vision palettes and reduced motion.
Twenty drives exited 0 with no console error, and the frames are in
[promotion/](promotion/run.sh).

**The palettes.** Each step's key frame was drawn under each palette, with reduced motion
held. #1837's life and smoke stand in the vent, reach and plume frames, so it has no
row of its own. Every world light took the palette's token, the vents' and the smoke's
`vent-ember` and a lantern's `jelly-lantern`, and each beam, its pool and its snow took
the navy's glow.

| Step | Frame | Deuteranopia | Protanopia | Tritanopia |
| --- | --- | --- | --- | --- |
| #1926 A searchlight on a standing prop | A Cruiser's beam across the vent stand | [deut](promotion/1926-vent-deuteranopia.png) | [prot](promotion/1926-vent-protanopia.png) | [trit](promotion/1926-vent-tritanopia.png) |
| #1929 A structure lights its approach | The Commune Bastion's dock lamp | [deut](promotion/1929-dock-deuteranopia.png) | [prot](promotion/1929-dock-protanopia.png) | [trit](promotion/1929-dock-tritanopia.png) |
| #1861 A lantern lights what passes it | A Light Scout under a lantern | [deut](promotion/1861-reach-deuteranopia.png) | [prot](promotion/1861-reach-protanopia.png) | [trit](promotion/1861-reach-tritanopia.png) |
| #1853 The vents at work, every map | Ventfront Divide's middle field | [deut](promotion/1853-field-deuteranopia.png) | [prot](promotion/1853-field-protanopia.png) | [trit](promotion/1853-field-tritanopia.png) |
| #1855 Snow in a beam | The Corvette's beam across the stand's plume | [deut](promotion/1855-plume-deuteranopia.png) | [prot](promotion/1855-plume-protanopia.png) | [trit](promotion/1855-plume-tritanopia.png) |
| #1891 The crater from above | The crater at Survey | [deut](promotion/1891-survey-deuteranopia.png) | [prot](promotion/1891-survey-protanopia.png) | [trit](promotion/1891-survey-tritanopia.png) |

**Reduced motion.** One page took two shots 20 s apart at Close and Home, with the snow
on. Held, 0.001% and 0.045% of pixels moved by more than 8 of 255, all of them in the
match clock at the top right. With motion on, the same pair moved 6.5% and 5.3%. So the
smoke, the motes, the life and the lanterns' wave all hold
([held-close-a](promotion/held-close-a.png), [held-close-b](promotion/held-close-b.png),
[moving-close-a](promotion/moving-close-a.png),
[moving-close-b](promotion/moving-close-b.png)).

**The station table.** Only comments in the client have changed since gate 6's table
of 16 December, at `394aa4ed` ([issue-1637/gpu](../issue-1637/gpu/README.md)), so that table stands for
the promotion.

## The searchlight look's promotion run

The owner accepted the eighth step's answer on 20 December 2026, on Look Calls: every
hull's beam from a lamp its model draws (#2177), one a hull (#2186), a hull in its own
beam (#2185) and a Harvester's work light (#2197). Its numbers became SPEC with the same
checks, run once on the GTX 1070 in headed Edge at 1920 × 1080, on `main` at `23afb020`,
between 23:55 on 20 December and 00:09 on 21 December. Thirteen drives exited 0 on their
first try, each on fresh servers, with no console error
([searchlights/run.sh](searchlights/run.sh)).

**The palettes.** Each beam, its pool, its snow and its lamp took the navy's glow in the
palette's token: the Commune's pale blue under the red-green palettes and green under
tritanopia, and the Consortium's amber, white under tritanopia. The Cruiser's ring crosses its own
pool in each: the frames gate 7's glance owed in the three since 19 November. The owner
read the ring in all three on 21 December 2026
([art-direction.md](../../art-direction.md#an-own-hulls-searchlight)). The standard frames
are the steps' own.

| Frame | Deuteranopia | Protanopia | Tritanopia | Standard |
| --- | --- | --- | --- | --- |
| A staged Cruiser's beam from its bow lamp, its deck in the beam | [deut](searchlights/bow-deuteranopia.jpg) | [prot](searchlights/bow-protanopia.jpg) | [trit](searchlights/bow-tritanopia.jpg) | [issue-2185](../issue-2185/gpu/commune-cruiser.png) |
| The Consortium's Harvester at work under its lamp | [deut](searchlights/work-near-deuteranopia.jpg) | [prot](searchlights/work-near-protanopia.jpg) | [trit](searchlights/work-near-tritanopia.jpg) | [issue-2197](../issue-2197/README.md#as-built) |
| The study's fleet at rest, at Close | [deut](searchlights/rest-close-deuteranopia.jpg) | [prot](searchlights/rest-close-protanopia.jpg) | [trit](searchlights/rest-close-tritanopia.jpg) | [held-close-a](searchlights/held-close-a.png), the same pose and tree |

**Reduced motion.** [held.mjs](../issue-2154/held.mjs) took Close and Home twice on one
page, 20 s apart, with the snow on. From the repository's root, `node tools/render-stack/framediff.mjs
docs/screenshots/issue-2175/searchlights/held-close-a.png
docs/screenshots/issue-2175/searchlights/held-close-b.png --over=8`, and the same for each
pair:

| Pair | Close, mean of 255 | Close, moved | Home, mean | Home, moved |
| --- | --- | --- | --- | --- |
| Reduced motion, `held-*` | 0.00 | 0.00 % | 0.00 | 0.00 % |
| Motion on, `moving-*` | 3.73 | 7.42 % | 2.65 | 5.77 % |

So the work light's snow and the beams hold under reduced motion, with the rest.

**The station table.** The client's beams changed after 16 December's table, so gate 6's
five High cameras were taken again, twice, over [#1928's staged
fleet](../issue-1928/staging.patch) through its
[frames.mjs](../issue-1928/frames.mjs), unpaced and queued: three beams, the Cruiser's,
the Corvette's and the Harvester's, with the Light Scout too quiet to throw one.

| Camera | Queued ms, r1 / r2 | Worst queued frame, r1 / r2 | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 3.49 / 3.47 | 4.36 / 4.41 | 86 | 884,947 |
| Close | 3.59 / 3.60 | 4.55 / 4.70 | 86 | 884,943 |
| Low | 2.75 / 2.77 | 3.70 / 3.75 | 61 | 863,412 |
| Survey | 2.93 / 2.98 | 3.85 / 3.74 | 90 | 897,551 |
| Shadow | 3.84 / 3.85 | 4.95 / 4.77 | 80 | 882,103 |

Every camera is inside gate 6's 8 ms ([r1](searchlights/stations-r1.json),
[r2](searchlights/stations-r2.json)). On 16 December, with a class throwing up to four
beams, the same cameras read 2.97 to 4.55 ms with six
([issue-1637/gpu](../issue-1637/gpu/README.md#the-runs-of-16-december)).

## The two steps never called

Two built High steps were never put to the owner, and their frames predate #2177, #2186, #2185
and #2197. Before the call on accepting High whole they were taken again on `main`
`3de0bb5c`, on 21 December 2026, from 02:08 to 02:10: three drives on fresh servers,
headed Edge on the GTX 1070 (ANGLE, D3D11, `software: false`), 1920 × 1080, reduced
motion on, each exiting 0 with no console error.

**A deep fish's photophores as world light** (#1857;
[issue-1857](../issue-1857/README.md)). [pocket.mjs](../issue-1857/pocket.mjs) unchanged:
the ring of six from the pocket eye at [Low](uncalled/1857-pocket/01-low-pocket.png) and
[High](uncalled/1857-pocket/02-high-pocket.png), and
[the flight eye](uncalled/1857-pocket/03-high-flight.png) at High, 40 m from the ring.
High reports 156 seat lights and no stipple dot; Low, 156 dots and no seat light
([readings](uncalled/1857-pocket/readings.json)). Read with
[seats.py](../issue-1857/seats.py):

| What | Six fish's peaks, of 255 | The water between |
| --- | --- | --- |
| Low: the stipple's dots | 127, 145, 168, 180, 186, 237 | 6 |
| High: the seat lights | 61, 67, 85, 92, 102, 107 | 1 |
| High, the flight eye: one fish (`--near 440,405,520,450`) | 183, 22 px over the Corvette lamp's 165 | |

![The ring from the pocket eye at four times size: Low, then High](uncalled/1857-pocket/beside.png)

At 40 m a flank's three seats read as [one pale patch](uncalled/1857-pocket/near.png).

**A standing prop's shadow in a beam** (#1927; [issue-1927](../issue-1927/README.md)).
It is #2175's 1926 drive, the Cruiser staged west of the vent stand by
[the staging patch](../issue-1926/staging.patch), at High, with its one bow beam since #2186.
The control is the same tree with no stand aimed into a beam's tile, so none casts
and hulls still do. The run script applies it with `sed` and restores the file.

| Camera | Stands cast | Control |
| --- | --- | --- |
| Home | [on](uncalled/1927-on/01-high-home.png) | [off](uncalled/1927-off/01-high-home.png) |
| Close | [on](uncalled/1927-on/02-high-close.png) | [off](uncalled/1927-off/02-high-close.png) |
| Vent | [on](uncalled/1927-on/03-high-vent.png) | [off](uncalled/1927-off/03-high-vent.png) |

![The vent stand at twice size: the control on the left, the stands casting on the right](uncalled/1927-pair-x2.jpg)

`framediff.mjs` on the Vent pair, #1927's own boxes ([map](uncalled/1927-diff.png)): the
lee behind the near chimney moves by 12.67 of 255, 74.69 % of it by more than 2, where #1927
read 13.03 and 78.41 %; the frame's world area by 0.48. The stands add three calls
a camera. Gate 6's reading of this tree is the station table above.

On 21 December 2026 the owner accepted both steps as built, and the High slice whole, and
moved the default to High ([graphics-standards.md](../../graphics-standards.md) gate 6).

## Reproduce

[run.sh](run.sh) takes the whole set in one pass, about 37 minutes. It starts and stops
`npm run dev` itself, applies each staging patch before its group and restores
`freeWaterSlice.ts` on exit. It writes to `.dev-loop/2175`, or to `OUT`.

```bash
bash docs/screenshots/issue-2175/run.sh
```

The promotion run is its own script, about 29 minutes, writing to `.dev-loop/2175p` or
to `OUT`:

```bash
bash docs/screenshots/issue-2175/promotion/run.sh
```

The searchlight look's run took 14 minutes, a fresh server a drive, writing to
`.dev-loop/2175s` or to `OUT`. Name drives to take only those, as its header lists them:

```bash
bash docs/screenshots/issue-2175/searchlights/run.sh
```

The two uncalled steps' run took two minutes, writing to `.dev-loop/2175u` or to `OUT`:

```bash
bash docs/screenshots/issue-2175/uncalled/run.sh
```

## Related

[issue-1637/gpu](../issue-1637/gpu/README.md) ·
[issue-2154](../issue-2154/README.md) ·
[art-direction.md](../../art-direction.md#what-is-built-at-high) ·
[graphics-standards.md](../../graphics-standards.md)
