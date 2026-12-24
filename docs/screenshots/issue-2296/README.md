# Issue 2296: the Consortium in working yellow

[#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296): on 24 December
2026 the owner compared three mock-ups of the Consortium's hulls on Look Calls, each a step
past the last, and picked the third: "3, working yellow". The eight yards were a second
question, and the answer was "With the hulls, in the first step". So it is built in one step,
on 20 hulls and eight structures, and no hull is cut again.

The owner accepted it that evening, on the named GPU's frames of [step 1](step-1/README.md#on-the-gtx-1070),
the look at rest, and of [step 2](step-2/README.md#on-the-gtx-1070), the paint that dims while a ship is
silent. [Step 3](step-3/README.md) dulls the lamps' glass, which the owner asked for with it.

## The targets

![A Freighter from above, rust between dark plates, 160 stencilled on its back and its gantries in worn yellow, with a Harvester and a Caisson below it](target.png)

`target.png`, 1920 × 1080, is the hulls'.

![The Bastion and the Foundry in large plates, their cranes in worn yellow](target-yards.png)

`target-yards.png`, 1920 × 1080, is the yards'. [roster-target.jpg](roster-target.jpg) is the
look on all 20 hulls beside [today's](roster-today.jpg), and
[yards-target.jpg](yards-target.jpg) on all eight yards beside [today's](yards-today.jpg).
[four-navies.jpg](four-navies.jpg) stands it beside the other three.

**A software rasteriser drew every frame here** (SwiftShader, the live client). They are what
the owner picked from. The built hulls are accepted on the named GPU's frames.

## What was wrong

The rust, the old plate and the numbers of
[factions.md](../../factions.md) could not be seen. Two finishes are 65 % of a hull seen from
above, `hull_black` and `oxide_rust`, and the recolour drew both as one dark brown, at 0.068 to
0.078 of full light. The trim sheet's plates differ from one another by 12 % at most. No number
was anywhere. And the yards wore a hull's plate at a hull's size, which read as brick.
[finishes.mjs](finishes.mjs) prints every model's share and its brightness.

One glare was found on the way. The Furnace's burners that are not lit are dark glass, glossy
enough to mirror a light of the rig, so three white lamps showed on its rails where no lamp is.
Here a glow is loudness ([graphics-standards.md](../../graphics-standards.md) gate 3).
[lamps-out.mjs](lamps-out.mjs) turns right round a hull with every lamp off and counts the
pixels over luma 200, which only a lamp should reach. A view burns at 12 pixels or more:

| Hull, at 22° in steps of 10° | Today, of 36 views                         | Look 3, of 36 views |
| ---------------------------- | ------------------------------------------ | ------------------- |
| Furnace                      | 3 burn, the worst at 277 pixels of 129,600 | 0                   |
| Freighter                    | 0                                          | 0                   |
| Derrick, Bulwark             | 0                                          | Not counted         |

## What transfers

- **Plate in three ages.** New, middling and old, plain apart, at Low and High. Steel, black
  plate and old oxide keep a brightness each, the same on every model.
- **Rust.** It runs aft from a hull's seams and rivets, and down a yard's. It is orange and not
  the navy's amber.
- **Worn yellow** on what lifts, digs, opens or fires. It is chipped to the steel at its edges.
  The navy's hazard strips are the same paint in bars, bare steel between them.
- **A number on every model**, stencilled on its back and on its flanks, about its length in
  metres. No two are alike.
- **High alone** adds dented plate and bare metal along the worn edges.
- **The finish** is matte everywhere, the unlit glass with it.
- **The lamps.** None moved, in area, place or strength. The paint stays darker than a lamp at
  rest: it peaks at 122 of 255, and those start at 173. The silent Harvester filmed dimmed its own
  to between 125 and 159.

**It moves a rule**, and the call said so: a hull takes its hue from its navy's one ink
([graphics-standards.md](../../graphics-standards.md) gate 4), and rust is a second.

What does not transfer:

- **The mock-up's loose ends.** Its numbers were 28 images laid through the hull by a search,
  so the Bulwark's is lost on its painted turret, the Broadside's has a stray dark square, and
  the Bio-reactor's cannot be seen.
- **"Under even a silent ship's dimmed lamps"**, as the call put it. That is true of the
  Harvester, which was filmed. By the glow curve a hull that rests well over SIG 22 dims further,
  and its lamps then stand darker than its paint.
- **The colour-vision palettes.** The mock-up left them alone. Two of them ink the Directorate
  brown, which the rust would sit beside.
- **Finishes that share a plane** (#2251). Seven models carry them, and the mock-up kept them.

## Cameras

On the Ventfront Divide at High, held by [capture.mjs](capture.mjs):

| Frame | Camera                                                          | What it is for                                 |
| ----- | --------------------------------------------------------------- | ---------------------------------------------- |
| Near  | A Freighter, a Harvester and a Caisson at 380 m, 250 m off, 55° | The target, as near as the camera goes         |
| Low   | The same, 24°, yaw 38°                                          | A plate at a grazing light, off the bow        |
| Side  | The same, 18°                                                   | The flanks and their numbers                   |
| Deep  | The same three at 1,200 m, 55°                                  | The hulls in dark water                        |
| Play  | 1,150 / 2,236, 1,800 m off, 55°, HUD on                         | What a player sees of them                     |
| Yards | 1,425 / 1,200, 900 m off, 55°                                   | The yards' target: the Bastion and the Foundry |
| Fleet | Eleven places, 250 m off, 55°                                   | All 20 hulls, two at a time                    |

## What was offered

Today's hulls and the three mock-ups from each camera: [near](options-near.jpg),
[near at Low](options-low-quality.jpg), [low](options-low.jpg), [side](options-side.jpg),
[deep](options-deep.jpg), [play](options-play.jpg), and [a silent hull beside one that
pings](options-quiet.jpg). The first set the plates apart and nothing more. The second added
the rust and the numbers. The call told the owner that from playing height the three read
nearly alike.

## How it was drawn

[mockup.patch](mockup.patch) holds the mock-up whole: the sheet, the layout, the shader, the
tables and the hulls that stand in place of the opening escort. It is a record to read and not
a builder: nothing in it ships, and its names and numbers are the mock-up's own.

| What                      | The mock-up's value in look 3                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| Steel, black plate, oxide | 0.2, 0.072 and 0.07 of full light                                                        |
| Rust and paint            | `#9A5A26` at 0.145 and `#F2B233` at 0.24                                                 |
| Finish                    | Roughness 0.86 and metal 0.12, the oxide 0.92 and 0.05, dark glass 0.9 and 0             |
| Plate                     | 9 to 21 m by 6 m, 42 % new, 33 % middling and 25 % old, up to three times that on a yard |
| Hazard bars               | 2.4 m a pair                                                                             |
| Worn edges at High        | 0.16 m on steel, 0.13 m on black plate, 0.1 m on oxide                                   |

To take the frames again, on a branch off `a59b48eed`:

```bash
git apply docs/screenshots/issue-2296/mockup.patch
bash tools/hull-models/mock-build.sh
.claude/skills/run-game/scripts/dev.sh start          # STAGE=roster for yards, fleet and lamps-out.mjs
LOOK=3 node docs/screenshots/issue-2296/capture.mjs <out-dir>
```

Related: [step 1, as built](step-1/README.md) · [step 2, the paint dims](step-2/README.md) ·
[step 3, the lamps' glass](step-3/README.md) ·
[art-direction.md](../../art-direction.md) · [factions.md](../../factions.md) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md) ·
[graphics-standards.md](../../graphics-standards.md)
