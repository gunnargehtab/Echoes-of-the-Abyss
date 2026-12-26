# Issue 2372: shoals that read as fish, and jellies above the ground

Three small faults in how the public animals draw and seed ([#2372](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2372)). The rules are in
[map-visuals.md](../../map-visuals.md) §8 and [bestiary.md](../../bestiary.md) §4.

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## A shoal against the snow

![A formed Lampfry shoal from 320 m, twice its size: before, loose dots; after, dashes that all lie one way](shoal.jpg)

A fish is a dash of three dots, and a shoal's dashes share one heading. [reading.py](reading.py) finds the step most
pairs of dots share and says what share of the dots have a partner one step away:

| Palette | Shoal, share with a partner one step away | The same dots at random, mean and most | Snow | Lift over the water, shoal and snow |
| --- | --- | --- | --- | --- |
| `main`, standard | 17% | 18%, 24% | 3% | 85, 34 |
| Standard | 79% | 25%, 28% | 5% | 72, 34 |
| Deuteranopia | 86% | 23%, 31% | 3% | 64, 32 |
| Protanopia | 89% | 22%, 26% | 3% | 71, 39 |
| Tritanopia | 82% | 25%, 31% | 4% | 62, 32 |

```bash
python3 docs/screenshots/issue-2372/reading.py docs/screenshots/issue-2372/shoal-*.webp
```

Past about 2 km a fish closes into the one dot it was, so a far shoal weighs what the ladder gave it.

## Tentacles above the ground

![Marr Plateau's Tetherjelly field: before, two thirds of each tentacle under the seabed; after, each as long as the water it has](jelly.jpg)

The left half is Low, since `main` draws every campaign map at Low: the blue water and the glow on the right are
[#2369](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2369)'s.

A field reads the ground under it, wherever it hangs, and a bell whose spot is rock moves aside in its field.
`packages/frontend/test/faunaStipple.test.ts` holds, over the real ground of every shipped map, that no tentacle ends
under the seabed and no bell hangs more than 40 m off its field's depth, and that over deep water the field is the one
it was.

## The start exclusion

The 2,600 m round a start stays closed to the Lampfry and the Tetherjelly too, and bestiary.md §4 now says why: a jelly
field quiets the water under it and a shoal's scatter is told to every player, so either one drawn over a base by the
seed would favour or report that seat by luck. What lives round a start is [#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367)'s decoration.
