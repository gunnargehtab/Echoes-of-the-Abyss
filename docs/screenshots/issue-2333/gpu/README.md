# Issue 2333 on the GTX 1070: the lamp glass from low

The run [#2397](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2397) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) for the Commune's and the Knights' dulled
lamp glass ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)). It was taken on
27 December 2026 on the owner's GTX 1070, in Edge: `c27021d10`, before the change, against `68769cf5d`, with it.
[The wall under a map's edge](../../issue-2374/gpu/README.md) is the other half of the run.

- **No silent ship holds a white strip,** and a lit lamp keeps its navy's colour.
- **No view burns:** 0 of 4,032, with every light out, all 56 models turned right round at 18° and at 10°.
- **It matches [the software frames](../built/README.md)** the fix was picked on. The owner accepted it as built
  on Look Calls, on 27 December 2026.

![The silent Responsory and Cruiser and the same two at rest, before and built: silent, the white strips on their lamps are gone, and at rest the lamps are violet](ships.jpg)

![The Knights' Vent Tap and Foundry and the Commune's Vent Tap and Slipway, before and built: lamps that were washed nearly white are violet on the Knights' and green on the Commune's](yards.jpg)

| Near-white pixels in the picture | High, before | Built | Low, before | Built |
| --- | ---: | ---: | ---: | ---: |
| The Responsory, silent | 169 | 0 | 163 | 0 |
| The Cruiser, silent | 160 | 0 | 160 | 0 |
| The Responsory at rest | 287 | 123 | 163 | 0 |
| The Cruiser at rest | 84 | 0 | 84 | 0 |
| The Knights' Vent Tap | 5,105 | 0 | 5,105 | 0 |
| The Knights' Foundry | 1,592 | 1 | 1,592 | 2 |
| The Commune's Vent Tap | 4,353 | 0 | 4,354 | 0 |
| The Commune's Slipway | 1,540 | 0 | 1,539 | 0 |

What is left on the Responsory at rest is its searchlight and the motes in it, which Low does not draw.

![The silent Responsory and Cruiser and both Vent Taps at Low, before and built](low.jpg)

[The clip](pass.mp4), before above built, passes the silent Responsory from 18° in 240 stills. Its lamps flash white in
45 of them before, at 12 near-white pixels or more, and in none built.

![Home, Close and Survey with the HUD on and the Knights' twenty hulls silent, before and built: they look the same](play.jpg)

**From Home, Close and Survey nothing moves.** The counts there are the HUD's words and the hulls' rings: 624, 499 and
900 before and 624, 498 and 898 built on the Knights, 599, 500 and 766 before and 599, 500 and 763 built on the Commune.

The most a view holds with every light out is 4 px at 18° and 8 at 10°, both on the Knights' yards.
[counts.json](counts.json) holds every view.

## Two drives taken again

- **The Knights' Slipway at 10°** first read 141 to 146 px in 12 views running. The HUD's Orders panel had come back over
  the picture. Taken again without it, the 12 read none, and the other 24 views read what they had.
- **The Commune's Home, Close and Survey before the change** failed twice: the order to go silent never took. The third
  take is the one here. The cause was not found.

## Taking them again

```bash
bash docs/screenshots/issue-2333/gpu/run.sh stills wall glass   # 43 min
bash docs/screenshots/issue-2333/gpu/run.sh wake time           # 15 min, with nothing else on the machine
python docs/screenshots/issue-2333/gpu/read.py .dev-loop/2333/run <out-dir>
```

[run.sh](run.sh) is [the run as #2397 asked for it](../built/run.sh), with the stills four at a time and the count in
eight parts. It takes [#2403's timing](../../issue-2403/gpu/README.md) too. [read.py](read.py) prints every number on
the three pages and draws their pictures.

Related: [graphics-standards.md](../../../graphics-standards.md), gate 3
