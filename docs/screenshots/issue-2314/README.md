# Issue 2314: the Responsory's rings, held

Each of the Responsory's two resonator rings stood on a cradle beside the hull, held by nothing
([#2314](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2314)). Each cradle now stands on
a short blade ground out of the flank, as
[the hull's block](../../asset-prompts-3d.md) has it.

**A software rasteriser drew every frame here** (SwiftShader). They guide the owner's call and are
not offered for acceptance. The before is the hull as
[#2273](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2273) cut it.

## In a match, at High

![The Responsory from the nearest camera, before](match-before.png)

![The same camera, with the arms](match-after.png)

From astern: [before](match-stern-before.png) and [after](match-stern-after.png). The nearest camera
[at Low](match-after-low.png), after.

## On the lit table

![From the play camera's pitch, before](table-play-before.png)

![The same, with the arms](table-play-after.png)

From ahead: [before](table-ahead-before.png) and [after](table-ahead-after.png). One shoulder up
close: [before](table-shoulder-before.png) and [after](table-shoulder-after.png).

## Taking the frames

The match frames use [#2255's driver](../issue-2255/step-1/frames.mjs) on its staged roster, once on
each tree:

```bash
git apply docs/screenshots/issue-2255/step-1/staging.patch
STAGE=roster .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2255/step-1/frames.mjs hulls <out-dir> Responsory
QUALITY=low VIEWS=near node docs/screenshots/issue-2255/step-1/frames.mjs hulls <out-dir> Responsory
```

Each is cut to 720 × 405 px round the hull, at the frame's own pixels. The table frames are cut from
two sheets:

```bash
node tools/hull-renders/inspect.mjs responsory-hadron --light 0.4 --before <base>
node tools/hull-renders/inspect.mjs responsory-hadron --light 0.4 --before <base> \
  --view ahead:0:12 --view shoulder:60:25:0.5:ring_cradle_s+resonator_ring_s
```

Related: [the five fighting hulls](../issue-2255/step-2/fighting/README.md) ·
[The Knights' cut](../../asset-prompts-3d.md#the-knights-cut--spec-2272) ·
[graphics-standards.md](../../graphics-standards.md)
