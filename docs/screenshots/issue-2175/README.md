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

## Related

[issue-1637/gpu](../issue-1637/gpu/README.md) ·
[issue-2154](../issue-2154/README.md) ·
[art-direction.md](../../art-direction.md#what-is-built-at-high) ·
[graphics-standards.md](../../graphics-standards.md)
