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

## Reproduce

[run.sh](run.sh) takes the whole set in one pass, about 37 minutes. It starts and stops
`npm run dev` itself, applies each staging patch before its group and restores
`freeWaterSlice.ts` on exit. It writes to `.dev-loop/2175`, or to `OUT`.

```bash
bash docs/screenshots/issue-2175/run.sh
```

## Related

[issue-1637/gpu](../issue-1637/gpu/README.md) ·
[issue-2154](../issue-2154/README.md) ·
[art-direction.md](../../art-direction.md#what-is-built-at-high) ·
[graphics-standards.md](../../graphics-standards.md)
