# Issue 2265: the arch in the shipped tutorial

[#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265): on 23 December
2026 the owner shipped Sorrowgate's arch
([sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) §11, "Decision of 23 December").
Its look was accepted on 17 December, on the GTX 1070's frames
([H](../issue-1637/gpu/arch-lean/gpu-lean-H-on-H-030s.png),
[C](../issue-1637/gpu/arch-lean/gpu-lean-C-on-C-030s.png),
[L](../issue-1637/gpu/arch-lean/gpu-lean-L-on-L-030s.png),
[S](../issue-1637/gpu/arch-lean/gpu-lean-S-on-S-030s.png)). The frames here show that the
shipped client draws it, and that it still reads as accepted under the glass HUD and the
hulls' new finishes.

Every frame is 1920 × 1080 at pixel ratio 1 on a **software rasteriser** (SwiftShader), so
each is a guide and none is offered for acceptance.

## The shipped client

`npm run build`'s client and server, through Tutorial → briefing → Descend, with the camera
where the mission opens it. [`shipped.mjs`](shipped.mjs) has the commands, and fails on a
development build. [`shipped.json`](shipped.json) is what each frame counted.

| Frame | What it shows | Calls | Landmark | Silt motes |
| --- | --- | --- | --- | --- |
| [30 s in](shipped-030s.jpg) | The arch over the flight, in the ring the first order names, clear of every panel | 54 | Whole, 2,630 triangles | 256 |
| [After the collapse](shipped-655s.jpg) | What is left at the new wall's foot, about 15 s after the 10:40 beat; the order to hold there reads met | 42 | Ruined, 732 triangles | 256 |

The player's setting asks for High and the mission draws Low, as it does for everyone: "the
world map is not lit yet".

## On and off, in a development build

The study's four cameras at T+00:30, each half a fresh session:
[`capture.mjs`](../issue-1674/capture.mjs) with no flag, which now draws the arch, and with
`?arch-study=0`, which is the tutorial as it shipped before. Each `s-*.json` is that
capture's record cut to what this page cites and `criteria.mjs` reads.

| Station | On | Off | Reading tick, on / off | Calls | Triangles | Near-black |
| --- | --- | --- | --- | --- | --- | --- |
| H, the mission's opening | [on](s-H-on-H-030s.jpg) | [off](s-H-off-H-030s.jpg) | 1860 / 1812 | 54 / 49 | 127,069 / 124,439 | 98.91 % / 99.55 % |
| C, close | [on](s-C-on-C-030s.jpg) | [off](s-C-off-C-030s.jpg) | 1800 / 1824 | 34 / 29 | 107,273 / 104,643 | 96.50 % / 99.10 % |
| L, low | [on](s-L-on-L-030s.jpg) | [off](s-L-off-L-030s.jpg) | 1848 / 1812 | 52 / 47 | 119,892 / 117,262 | 97.94 % / 98.24 % |
| S, survey | [on](s-S-on-S-030s.jpg) | [off](s-S-off-S-030s.jpg) | 1824 / 1800 | 54 / 49 | 127,069 / 124,439 | 99.03 % / 99.33 % |

The arch costs five calls and 2,630 triangles at every camera, as on 21 December
([issue-1683](../issue-1683/README.md#the-quartet-at-t0030-on-and-off)).

`node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-2265 s` prints the
study's §11 criteria on this set, and every one holds:

| §11 criterion | Here | 21 December |
| --- | --- | --- |
| H, each pier window at least 5 over its floor window | +7.96 W, +8.77 E | +8.14 W, +8.94 E |
| H, the opening at least 5 under both piers | 8.68 under | 8.88 under |
| H, no arch pixel outside a pool over the escorts' brightest lamp pixel | 61.30 against 178.20 | 61.10 against 178.20 |
| H, no arch window over the escorts' laminate mean | 29.22 against 34.39 | 28.01 against 35.00 |
| H, each capital's south face over its floor window | 18.94 against 17.19 W, 20.08 against 17.08 E | 18.88 against 17.18 W, 20.38 against 17.16 E |
| H, the capital, drum 1 and drum 0 at least 2 px tall over the floor, ten columns | 20–63, 11–15 and 13–17 rows | 20–62, 13–17 and 13–18 rows |
| H, near-black at most 0.1 point over 98.9 % | 98.91 % | 98.90 % |
| C, `structure_rib` and `stone_dark` masks at least 5 apart | 5.65 | 5.64 |
| C, near-black inside 95–97 % | 96.50 % | 96.46 % |
| L, crown face and Descent wall windows at least 5 apart | 8.18 | 8.10 |

**At L the glass strip covers the arch's tip.** The strip ends about 14 px lower than the bar
the look was accepted under. L is a capture pose, which a player reaches by moving the
camera there. At H, where the mission opens, nothing covers the arch.

## What else could move

Nothing else draws it. A landmark, its light and its motion hang on the prologue's look, and
`archStudy.test.ts` walks every mission and every map for another that asks. The distance
grade hangs on the same look, on the tutorial's ground, its surround and its props. The
`ventfront-divide` control of 21 December stood nothing of it with the study on
([issue-1683](../issue-1683/README.md#the-control-and-the-return)).

## Related

[sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) ·
[graphics-standards.md](../../graphics-standards.md) gate 1 ·
[mission-sorrowgate.md](../../mission-sorrowgate.md)
