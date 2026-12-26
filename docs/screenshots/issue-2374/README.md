# Issue 2374: the wall under a map's edge

At High the wall under a map's edge draws nearly black
([#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374)). Its colour is written as the display
should show it. High draws it as light, and the grade and the tone curve then darken it. There were two fixes to
pick from, on Look Calls. The owner took the second, open water, on 26 December 2026, and
[it is built](built/README.md).

![The wall as it is, as Low draws it and as open water: from a low camera outside the Ventfront Divide, at its foot twice as bright, and close over the west and the south edge](options.jpg)

A software rasteriser drew every frame (SwiftShader, the live client, 26 December 2026, on `c26359113`).

| Of 255 | The wall | The water under it | Widest step down the frame |
| --- | --- | --- | ---: |
| Low | (4, 10, 18) | (3, 8, 13) | 2.0 |
| High, as it is | (0, 1, 4) | (1, 8, 20) | 10.2 |
| **1: Low's wall** | (4, 10, 18) | (1, 8, 20) | 2.8 |
| **2: open water** | (1, 8, 22) | (1, 8, 20) | 0.9 |

Read down the low camera's frame at its left, in patches of twelve rows ([sheet.py](sheet.py)).

- **1: Low's wall.** The wall is given the light that the grade and the curve bring back to Low's own colour. The
  wall shows, greyer than the blue water, and its foot stays a faint line.
- **2: open water. The lean.** The wall gives no light, and the frame reads it as the water behind. It still hides
  what lies under the ground. No band and no line is left, and the edge line alone says where the map ends.
  [map-visuals.md](../../map-visuals.md) §5 already calls the wall "the deep water the world ends in".

Low does not change in either.

[mockup.patch](mockup.patch) draws both, behind `?wall=low` and `?wall=water`, on `c26359113`, and
[wall.mjs](wall.mjs) films them:

```bash
git apply docs/screenshots/issue-2374/mockup.patch     # on c26359113, on a branch that is never pushed
npm run dev
node docs/screenshots/issue-2374/wall.mjs <today|low|water> <frames>
QUALITY=low node docs/screenshots/issue-2374/wall.mjs today <frames>
python3 docs/screenshots/issue-2374/sheet.py <frames> <out-dir>
```

The server seats two matches at a time for one address and holds a left seat for 90 seconds, so restart it after two
runs.

Related: [art-direction.md](../../art-direction.md) · [map-visuals.md](../../map-visuals.md) ·
[issue-2361](../issue-2361/README.md), whose run found this
