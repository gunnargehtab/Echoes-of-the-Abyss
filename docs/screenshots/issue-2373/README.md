# Issue 2373: props in places, and roofs of stone

Props rolled each cell alone, so no spot on a map was a place, and a passage's roof was a blank slab
([#2373](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2373)). Now a biome's props gather into groves, stands and rubble with open ground between, and a roof wears
its biome's rock. The rules are in [art-direction.md](../../art-direction.md), "Environmental Shapes" and "Passages".

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![Over a covered passage: before, flat slabs; after, slabs jointed as the coral stone under them](roof.jpg)

![Survey: a bed, a garden and vent fields with open ground between](survey.jpg)

## Distance from a prop to its third neighbour, median, at Low

The ore fields are left out: they always gathered.

| Map | Before | After |
| --- | --- | --- |
| Ventfront Divide | 342 m | 145 m |
| Abyssal Rift Corridor | 478 m | 211 m |
| Kelp Labyrinth | 378 m | 181 m |
| Marr Plateau | 320 m | 134 m |

## The light, at High

Gathering the props dimmed the ground between them at first. Three rules answer that. High's extra open kelp stands
singly, each plant with its light. A grove's few lit plants carry the light of the ones they stand for. And past the
cap of 192 sources each 750 m square of a map keeps its best of each family before the brightest of the rest fill it.

| Ventfront Divide | Before | After |
| --- | --- | --- |
| Ground a source lights | 5.6% | 5.3% |
| Mean light over the map, x 1,000 | 9.9 | 11.0 |
| Vent, flora, crystal and ore lights drawn | 118, 73, 1, 0 | 109, 75, 1, 7 |
| Light in the four opening views | 92, 17, 112, 125 | 81, 136, 140, 84 |

Both tables come from [measure.mts](measure.mts):

```bash
cd packages/backend
node --import tsx --import ../frontend/test/support/viteAssets.mjs \
  ../../docs/screenshots/issue-2373/measure.mts [<a checkout of the commit before>]
```

## What does not move

Low's props move on purpose, since the scatter is both qualities'. Sorrowgate is the control: its frames were accepted
as they are, so it keeps its even scatter and its plain roof. Two takes of `main` and one of this branch at Low are in
[low-control](low-control), over the lock's roof: x 2000, z 2125, 700 m out, pitch 40, yaw 30, focus 400. Motion was
reduced and the particles off, so nothing but the change could move:

```bash
cd docs/screenshots/issue-2373/low-control
node ../../../../tools/render-stack/framediff.mjs before.png after.png --floor=before-again.png --area=frame
```

| Region | Pair | Mean of 255 | Moved over 2 | Box that moved |
| --- | --- | --- | --- | --- |
| area | floor | 0.00 | 0.00% | nothing moved |
| area | pair | 0.00 | 0.00% | nothing moved |

Sorrowgate keeps its accepted scatter to the digit. `packages/frontend/test/environment.test.ts` holds that, the
gathering and what each cell answers for, and `packages/backend/test/environmentBudget.test.ts` holds every map inside
120,000 triangles and 600 bodies with no prop cut.
