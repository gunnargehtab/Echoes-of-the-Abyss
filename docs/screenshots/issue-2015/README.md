# The far bloom against the survey ink at Survey (#2015)

A reading, and no change to the game. [free-water-slice.md](../../free-water-slice.md) §7
asks that Survey keep decoration below tactical ink. Since
[#1892](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1892) the ink over the
bowl fades by the water over it at High, and the far bloom hangs over that bowl at 150 to
230 m, where the column takes nothing ([issue-1891](../issue-1891/README.md#gate-7-and-the-limits)).
This page reads the two together.

**A software rasteriser drew both frames**: SwiftShader, in headless Chromium, in a cloud
container, at `main` 57070dfa. They guide a call and are not offered for acceptance. The
glance on the named GPU stays the owner's.

## Reproduce

```bash
FRAMES=survey SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' VIEW_W=1920 VIEW_H=1080 \
  node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
  --out docs/screenshots/issue-2015/software --steps docs/screenshots/issue-1891/frames.mjs
python3 docs/screenshots/issue-2015/bloom.py docs/screenshots/issue-2015/software
```

[frames.mjs](../issue-1891/frames.mjs) takes Low and then High at Survey's camera:
(2,000, 2,000), 10,000 m of dolly, pitch 88. [bloom.py](bloom.py) finds the bloom's pixels
by the lantern's magenta, finds the ink's strokes as ridges in the Low frame, and reads
both in the High frame. Low draws the same strokes at the same camera with no bloom and
no column, so it says where a stroke lies.

[again](software/again) is a second take of the same tree. Under reduced motion it frames
alike: `framediff.mjs` reads 0.00 over the world area and over the bowl, nothing moved.

## The frames

| Low | High | The bowl, Low beside High, at four times |
| --- | --- | --- |
| [low](software/01-low-survey.png) | [high](software/02-high-survey.png) | [crop](software/bloom-ink.png) |

![The bowl at Survey: Low on the left, High on the right](software/bloom-ink.png)

The crop is x 780 to 1000, y 440 to 620 of the frame. The dashed lines are biome borders:
the bowl's west wall, the pocket's west wall and the garden's south edge. The isobaths the
issue names are gone: #1988 took every depth line off the ground, and the coastlines
stayed (`surveyInk.ts`).

## What the frames read

By [bloom.py](bloom.py), luma of 255 in the box x 790 to 1100, y 440 to 700:

| What | Pixels | Luma, the least | At the median | The most |
| --- | --- | --- | --- | --- |
| The bloom's points, High | 225 | 16 | 41 | 128 |
| The ink's strokes, High, no bloom pixel within 3 px | 963 | | 11 | 36 |

A stroke at High stands 6 over the ground beside it at the median, where Low's stands 11.
160 of the 225 bloom pixels read over the brightest stroke.

Across a stroke, by `node tools/render-stack/framediff.mjs <low> <high> --profile=…`:

| Line | Low, the stroke over the ground beside it | High |
| --- | --- | --- |
| The pocket's west border, `891,520,901,520` | 17 over 8 | 10 over 5 |
| The bowl's west border, `809,520,819,520` | 22 over 13 | 12 over 5 |
| The bowl's floor 15 px east of that border, `824,520,834,520` | 18, no stroke | 128 at x 829, a lantern |
| The pocket's west border where a lantern stands on it, `905,485,920,485` | 17 over 8 at x 912 | 42 over 5 at x 912 |

The issue's pixel, (892, 490), reads 99 on #1891's frame by this measure (the issue's 89
is another luma) and 104 here. It is on the bowl's floor, about 8 px west of the dark band
beside the pocket's west border, and no stroke is under it.

## Which lines stay apart

**In place, all of them.** 13 of the 225 bloom pixels stand within 2 px of a stroke: six
on the garden's south border at x 950 to 959, y 471 to 473, and seven on the pocket's west
border: two at (912, 485) and (912, 486), one at (918, 476), and four at x 888 to 891, y 557
to 570. Every other
point lies on the floor between the strokes, and no stroke is hidden for more than a pixel
or two.

**In strength, none against the survey ink.** The median bloom pixel, 41, is nearly four
times the median stroke's 11, and the faintest, 16, still stands over it. At Low the two
borders profiled above read 17 and 22, with no bloom over them.

## Which ink the row means

§7 asks that Survey keep decoration below tactical ink. Three readings stand in the bible,
and this page gives no verdict between them.

- **The survey ink.** [glossary.md](../../glossary.md) lists the survey ink first in the
  tactical layer, beside agents' marks. Against it the bloom stands over, as above.
- **A mark.** [issue-1859](../issue-1859/README.md#gate-7-and-the-limits) read the row
  against a ring's stroke, 184. The owner left the second cut's Survey, 85 at most, on
  22 November 2026, before #1892 thinned the ink. Against 184 the bloom still stands
  below: its most is 128 here.
- **Not this light at all.** [map-visuals.md](../../map-visuals.md) §5 puts world light
  outside the loudness ladder, to outshine any line by design under its own rules, and the
  `jelly-lantern` token is world light ([style-neon-noir.md](../../style-neon-noir.md)).
  [free-water-slice.md](../../free-water-slice.md) §5 calls the far bloom decoration,
  which is what §7's row reaches. The bloom is both, decorative life whose light is world
  light, and the two rules disagree on how bright it may stand at Survey.
  [art-direction.md](../../art-direction.md) limit 6 still binds it: the ink must read
  over it, which "Which lines stay apart" answers in place and the named GPU's glance
  decides.

Which reading holds, and what to do with the bloom if it is the first, is the owner's
call, filed as [#2037](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2037).

## Related

- [issue-1891](../issue-1891/README.md) — the column, and the ink that takes it
- [issue-1859](../issue-1859/README.md) — the far bloom's own frames
- [free-water-slice.md](../../free-water-slice.md) — §5, the far bloom; §7, the Survey row
- [art-direction.md](../../art-direction.md#a-far-bloom-of-lanterns) — what the bloom is
