# Issue 2280: the Commune's growth zones

[#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280): on 23 December
2026 the owner compared three mock-ups of the Commune Corvette on Look Calls, each a step
past the last, and picked the second: "2, growth zones". The eight yards were a second
question, and the answer was "With the hulls, in the first step". So it is built in one step,
on 20 hulls and eight structures, and no hull is cut again. The owner accepted it as built the
day after, on [the named GPU's frames](step-1/README.md#on-the-gtx-1070).

## The targets

![The Corvette from above, dark bands with pale lips down its body, each fin a veined leaf with a pale rim](target.png)

`target.png`, 1920 × 1080, is the hulls'.

![The Bastion as a banded dome with pale rings, and the Foundry beside it](target-yards.png)

`target-yards.png`, 1920 × 1080, is the yards'. [roster-target.jpg](roster-target.jpg) is the
look on all 20 hulls beside [today's](roster-today.jpg), and
[yards-target.jpg](yards-target.jpg) on all eight yards beside [today's](yards-today.jpg).

**A software rasteriser drew every frame here** (SwiftShader, the live client). They are what
the owner picked from. The built hulls are accepted on the named GPU's frames.

## What was wrong

The rings and the veins were modelled, and nobody could see them. A growth ring wore a green a
shade off the skin's own, so it drew at most 8 % paler than what it stood on, and a hull read
as one smooth teal pod. High's veins were relief alone, and a relief of 8 cm is under a pixel
at every camera the game has.

And the skin was glossy, at a roughness of 0.5 to 0.65 with a little metal in it. From low and
side-on a whole fin mirrored one of the rig's lights and burned white. That is a glow no lamp
makes, and here a glow is loudness ([graphics-standards.md](../../graphics-standards.md)
gate 3), in the navy that should be the quietest.

`glare.mjs` turns round each hull with every lamp and searchlight off and counts the pixels
over luma 200, which only a lamp should reach. A view burns at 12 pixels or more:

| Look | Views that burn, of 360 | Hulls that burn, of 20 | Worst view |
| --- | --- | --- | --- |
| Today | 32 | 18 | The Sower, 1,316 pixels of 129,600, from abeam at 18° |
| 2, growth zones | 1 | 1 | The Lure, 18 pixels, from the same place |

## What transfers

- **The finish.** Every grown part is matte, at roughness 0.85 to 0.9 with no metal, at both
  qualities.
- **The pale.** Growth rings, ribs, seeds and pods are one bone grey-green, and the brightest
  finish on every model that is not a lamp. The Submersible's five rings are three metres wide
  and stay dark, a step under its skin.
- **The zones.** Dark bands climb to a pale lip down every body, no two alike. They are the
  navy's trim sheet, so Low shows them too. The Bastion and the Foundry wear them at three and a
  third times the size, and the other six yards at a hull's.
- **The leaf.** Every fin has a pale rim, and inside it a midrib, laterals and a net, drawn and
  not lit.
- **The veins.** At High the skin's relief veins are paler than the skin. High's alone.
- **The lamps.** None moved, in area, place or strength.

What moves of what was accepted, and the call said so: the straight ribs High drew down each
fin (19 November), the Corvette's membrane seeds (13 December), and the near-white seed pods
(17 December).

What does not transfer:

- **The mock-up's loose ends.** Its leaves were single-sided faces 3 cm over the plate, with no
  winding check, no contact sweep and no hull review.
- **Two sheets.** The mock-up drew its leaves on a sheet of their own. A navy has one.
- **Two parts it left behind.** The Sower's bed carried its leaf athwart, and a swallow tail
  was one leaf folded over its cleft.

## Cameras

On the Ventfront Divide at High, held by [capture.mjs](capture.mjs). The focus is on the hull,
at the hull's own depth.

| Frame | Camera | What it is for |
| --- | --- | --- |
| Near | The Corvette at 1,000 / 2,250 and 380 m, 250 m off, 55° | The target, as near as the camera goes |
| Low | The same hull, 250 m off, 24°, yaw 38° | A skin at a grazing light, off the bow |
| Side | The same hull, 250 m off, 18° | Where today's fins burn |
| Deep | The Corvette at 2,900 / 2,900 and 1,200 m, 250 m off, 55° | The hull in dark water |
| Play | The first hull, 1,800 m off, 55°, HUD on | What a player sees of it |
| Yards | 1,425 / 1,200, 900 m off, 55° | The yards' target: the Bastion and the Foundry |
| Fleet | Five places, 250 m off, 55° | All 20 hulls, four at a time |

## What was offered

Today's hull and the three mock-ups from each camera: [near](options-near.jpg),
[near at Low](options-low-quality.jpg), [low](options-low.jpg), [side](options-side.jpg),
[deep](options-deep.jpg), [play](options-play.jpg), and [a silent hull beside one that
pings](options-quiet.jpg). The first was the matte finish and the pale rings alone. The third
laid modelled leaves over a hull's back, and would have re-cut eight hulls. The call told the
owner that at play distance the three read alike.

## How it was drawn

[mockup.patch](mockup.patch) holds the mock-up whole: the finishes swapped in by hand, the
sheets, the leaves, the pale veins, and the hulls and yards that stand in place of the opening
escort. It is a record to read and not a builder: nothing in it ships, and its names and
numbers are the mock-up's own. It lays all eight yards at three and a third times the size, which
is how target-yards.png was drawn. The other six in yards-target.jpg were shot before that line
was written, at a hull's scale.

| What | The mock-up's value |
| --- | --- |
| Skin | `#3FB98E`, roughness 0.88, at 1.4 times the register |
| Leaf and membrane | `#4FD79C`, roughness 0.9, at 1.4 times the register |
| Pale | `#B9C7A6`, roughness 0.88, and 0.85 on seeds and pods |
| Zones | About 6.5 m, from 0.21 of the light to a lip up to 0.55 short of full, wandering 1.3 m |
| Leaf | Nine laterals a side or eight, the ground at 0.21 of the light and the midrib at 1 |
| Veins at High | The skin's ink times 0.92 on the ground and 1.75 on a crest |

To take the frames again, on a branch off `871fc2e33`:

```bash
git apply docs/screenshots/issue-2280/mockup.patch
node tools/hull-models/mock-sheets.mjs
grep -l -- "-pelagia.glb'" tools/hull-models/{hulls,structures}/*.mjs | xargs -n1 node
.claude/skills/run-game/scripts/dev.sh start          # STAGE=roster for yards, fleet and glare.mjs
node docs/screenshots/issue-2280/capture.mjs <out-dir>
```

Related: [art-direction.md](../../art-direction.md) · [factions.md](../../factions.md) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md) ·
[graphics-standards.md](../../graphics-standards.md)
