# Issue 2255: the Knights' cut hulls

[#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255): on 23 December
2026 the owner compared three mock-ups of the Clarion on Look Calls, each a step past the
last, and picked the third: "3, cut hulls: 2 first, then the 11 flat-backed hulls one by
one". It is built in two steps, the finish on every hull and then the shapes, so there are
two targets.

Step 1, the finish, is built and accepted: [step-1](step-1/README.md). Step 2, the shapes, is built on
all eleven ([step-2](step-2/README.md)): the Clarion, the pilot, and the five that fight, which are
accepted, and the five that support them.

## The targets

![The Clarion with a ridge down its back, five violet stones along it and wings ground to an edge](target.png)

`target.png`, 1920 × 1080, is step 2's: the hull re-cut, wearing the finish.

![The Clarion as it is shaped today, in matte pale alloy with swept plates and thin pale edges](target-finish.png)

`target-finish.png`, 1920 × 1080, is step 1's, and was the second mock-up: the same finish on
the hull as it is shaped today. [roster-finish.jpg](roster-finish.jpg) is that finish on all
20 hulls, beside [today's](roster-today.jpg), with the searchlights off.

**A software rasteriser drew every frame here** (SwiftShader, the live client at High). They
are what the owner picked from. The built hulls are accepted on the named GPU's frames.

## What was wrong

The Order's pale alloy is a near mirror, at metalness 0.85 and roughness 0.22, and the water
gives a mirror nothing to show. So a plate sits flat violet, or shows one of the rig's two
lights whole and burns white. That is a glow no lamp makes, and here a glow is loudness
([graphics-standards.md](../../graphics-standards.md) gate 3).

`glare.mjs` turns round each hull with every lamp and searchlight off and counts the pixels
over luma 200, which only a lamp should reach. A view burns at 12 pixels or more:

| Look | Views that burn, of 240 | Hulls that burn, of 20 | Worst view |
| --- | --- | --- | --- |
| Today | 168 | 20 | 10,448 px, the Offertory |
| 2, ground edges | 3 | 1 | 26 px, the Cruiser's spine lamp, unlit |

So no plate burns in the second. What is left is a lamp's own glossy base, with its light
switched off.

## What transfers

- **The finish.** Every cladding is matte enough that no flat plate mirrors a light, from any
  side. The alloy is still pale and still metal, and every facet is a flat face of its own.
- **Its level.** A mirror had to be drawn at 1.5 times the register to read as pale
  ([asset-prompts-3d.md](../../asset-prompts-3d.md#a-pale-finish-stands-over-the-register--spec-2158)).
  A matte plate shows its value from every side and glows all over at 1.5, so it stands at
  0.9. This moves what the owner accepted on 17 December 2026, the Clarion's blue-white bloom
  with it. The call said so.
- **The plates.** The hull is laid in swept plates of three widths, each rising a hand to its
  after lip, and port is starboard turned over. High's alone, as a navy's surface is.
- **The ground edge.** A thin pale line runs along every convex rim of the alloy and the
  crystal. High's alone.
- **The cut.** The flat back is a ridge, a wing's section is ground to an edge, and the long
  crystal is five stones set in shadow indigo. Read from above, the outline is 99.9 % today's.
- **The lamps.** None moved, in area, place or strength.

What does not:

- **The Clarion.** The stones, the ridge's sweep and the raked fin are this hull's. The other
  ten flat-backed hulls keep their own plans and instruments: the Antiphon, the Cantus, the
  Chorister, the Herald, the Lance, the Offertory, the Reciter, the Responsory, the Verger
  and the Versicle.
- **The mock-up's loose ends.** It has had no contact sweep and no hull review. Its facets
  were shaded from screen derivatives, where a built hull carries its own flat normals.

## Cameras

On the Ventfront Divide at High, held by [capture.mjs](capture.mjs). The focus is on the hull,
at the hull's own depth.

| Frame | Camera | What it is for |
| --- | --- | --- |
| Near | The hull at 1,000 / 2,250 and 380 m, 250 m off, 55° | The targets, as near as the camera goes |
| Low | The same hull, 250 m off, 24°, yaw 38° | A plate at a grazing light, off the bow |
| Deep | The hull at 2,900 / 2,900 and 1,200 m, 250 m off, 55° | The hull in dark water |
| Play | The first hull, 1,800 m off, 55°, HUD on | What a player sees of it |

## What was offered

Today's hull and the three mock-ups from each camera: [near](options-near.jpg),
[low](options-low.jpg), [deep](options-deep.jpg) and [play](options-play.jpg). The first was
the matte finish and the flat facets alone. The call told the owner that at play distance the
three read alike, that Low takes the finish and the facets without plates or edges, and that
the eight structures keep today's finish.

## How it was drawn

[mockup.patch](mockup.patch) holds the mock-up whole: the finishes swapped in by hand, the
plates, the edge line, the re-cut Clarion, and the hulls that stand in place of the opening
escort. It is a record to read and not a builder: nothing in it ships, and its names and
numbers are the mock-up's own.

| What | The mock-up's value |
| --- | --- |
| Alloy | `#E6E9F2` at metalness 0.4 and roughness 0.74, at 0.9 of the register |
| Indigo, crystal | Metalness 0.3 and roughness 0.8, 0.1 and 0.78 |
| The unlit seam, the dark steel | Roughness 0.8 and 0.75 |
| Plates | 1024² over 18 m: widths of 9, 6 and 3 m, rising 2.2 cm a metre, swept a metre aft a metre out |
| Edge | 18 cm either side of a crease on the alloy at 1.7 times its ink, 14 cm on the crystal at 2.2 |
| Stones | `#C9A6FF` tables on the crystal, five from 5 to 9 m long |

Roughness 0.58 was tried first and refused. It was clean at all four cameras, and `glare.mjs`
found it: low and side-on, the Lance's flat wings still mirrored the rig's second light.

To take the frames again, on a branch off `8607a9ff7`:

```bash
git apply docs/screenshots/issue-2255/mockup.patch
node tools/hull-models/mock-looks.mjs
node tools/hull-models/hulls/clarion-cut.mjs
.claude/skills/run-game/scripts/dev.sh start          # STAGE=roster for glare.mjs
node docs/screenshots/issue-2255/capture.mjs cut <out-dir>
```

Related: [art-direction.md](../../art-direction.md) · [factions.md](../../factions.md) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md) ·
[graphics-standards.md](../../graphics-standards.md)
