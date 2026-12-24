# Issue 2248: the Directorate's shells

[#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248): on 23 December
2026 the owner compared three mock-ups of the Thurible on Look Calls, each a step past the
last, and picked the third: "Lapped shells. 2's finish, and all 14 hulls reshaped". It is
built in two steps, the finish on every hull and then the shapes, so there are two targets.

Both steps are built on all fourteen hulls and accepted: the finish on 23 December 2026
([step-1](step-1/README.md)), and the shapes on the 24th ([step-2](step-2/README.md)). A third made
the shells satin, so that no back burns white side-on, and was accepted that evening
([step-3](step-3/README.md)). A fourth dulls the pale lips to match ([step-4](step-4/README.md)), and a
fifth the glass of every lamp, on the hulls and the eight structures ([step-5](step-5/README.md)).

## The targets

![The Thurible in lapped plates behind a crescent shield](target.png)

`target.png`, 1920 × 1080, is step 2's: the shapes, wearing the finish.

![The Thurible as it is shaped today, in the finish alone](target-finish.png)

`target-finish.png`, 1920 × 1080, is step 1's, and was the second mock-up: the same finish on
the hull as it is shaped today.

**A software rasteriser drew every frame here** (SwiftShader, the live client at High). They
are what the owner picked from. The built hulls are accepted on the named GPU's frames.

What transfers:

- **The finish.** The shell is about as dark as the recolour draws anything, with no bright
  red plate on it, and a pale edge marks each lip and the claws' fingers. The edge is also
  what darkens the shell: `recolor` sets a model's level by its brightest finish, so a small
  pale part takes the rest down with it.
- **The texture.** Ribs run along the keel every 4 m over flat ground, which is scored once
  down its middle, with a rank of pits either side of the score. It is High's alone, as
  [the Commune's](../../art-direction.md#a-navys-surface) is.
- **The lights.** A short rank of three small points stands where one square pad did, and the
  pattern still repeats on neither side.
- **The shape.** Each plate flares to a lip that stands over the plate astern, and its after
  corners are drawn out to points, so every join is a waist and a shadow. That is the
  silhouette law's own sentence, plates "each overlapping the next"
  ([factions.md](../../factions.md#the-directorate-overlapping-segments-reaching-forward)).
  The head is a crescent shield, its corners swept back past the first join.

What does not:

- **The horseshoe crab.** The shield is the Thurible's own block
  ([asset-prompts-3d.md](../../asset-prompts-3d.md#the-ordnance-hulls--one-a-navy-and-one-corner-of-the-triangle-each)).
  The other thirteen hulls keep their own plans, claws and instruments. The plate that laps
  is what they share.
- **The mock-up's loose ends.** It has had no contact sweep and no hull review. It draws
  9,530 triangles where today's Thurible draws 5,098, and one port light lies mostly under a
  lip.

The pale edge is a new finish, outside the navy's four colours. The call said so, and offered
red edges on a lighter shell in its place.

## Cameras

On the Ventfront Divide at High, held by [capture.mjs](capture.mjs). The focus is on the hull,
at the hull's own depth.

| Frame | Camera | What it is for |
| --- | --- | --- |
| Near | The hull at 1,000 / 2,250 and 380 m, 250 m off, 55° | The targets, as near as the camera goes |
| Low | The same hull, 250 m off, 24°, yaw 38° | The shapes, off the bow |
| Deep | The hull at 2,900 / 2,900 and 1,200 m, 250 m off, 55° | A dark hull in dark water |
| Play | The first hull, 1,800 m off, 55°, HUD on | What a player sees of it |

## What was offered

Today's hull and the three mock-ups from each camera: [near](options-near.jpg),
[low](options-low.jpg), [deep](options-deep.jpg) and [play](options-play.jpg), the last at
three times size. The first mock-up was the texture alone on today's finishes, and it stayed
pink. The call told the owner that little of the texture survives at play distance, and that
the darker hulls stand out less from the water than today's do.

## How it was drawn

[mockup.patch](mockup.patch) holds the mock-up whole: the texture, both hulls, the shape that
laps, and two of the hull in the water in place of the opening escort. It is a record to read
and not a builder: nothing in it ships, and its names and numbers are the mock-up's own.

| What | The mock-up's value |
| --- | --- |
| Shell | `#2D1B3D` at metalness 0.12 and roughness 0.5, `#0A0710` at 0.14 and 0.5, on alternate plates |
| Edge | `#A89A97` at metalness 0.12 and roughness 0.36 |
| Texture | 512² over 16 m: four ribs 8.5 cm proud, scores 3.5 cm deep, pits 3 cm deep |
| Lights | 36 pads 0.62 m square at strength 2.2, for twelve 1.4 m square at 1 |

The silhouette law and the glow hold. Baked by `node tools/hull-maps/build.mjs thurible`, the
lapped hull reads inside every band of `node tools/hull-models/plans.mjs thurible`: mirror
0.97, waists of 21, 18 and 18 %, a forked reach of 12 %, and the Treble the nearest plan at
0.70. Its glow bakes onto its SIG's target of 1.41, dimmed.

A smoother shell was tried first, at the Submersible's roughness of 0.32. On a ribbed plate
the bloom spread its glints into tinsel along the lit side.

To take the frames again, on a branch off `7ba1ae869`:

```bash
git apply docs/screenshots/issue-2248/mockup.patch
node tools/hull-models/surfaces.mjs
node tools/hull-models/hulls/thurible-lapped.mjs   # or thurible-finish.mjs
.claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2248/capture.mjs <out-dir>
```

Related: [art-direction.md](../../art-direction.md) · [factions.md](../../factions.md) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md)
