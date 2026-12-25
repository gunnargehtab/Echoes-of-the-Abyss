# Issue 2258: the yards in their ships' finish

[#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258): the Directorate's and the
Knights' ships went matte in December 2026 (#2248, #2255) and their sixteen structures kept the polish
they had. On 25 December 2026 the owner compared a mock-up of both navies' Bastion and Foundry on Look
Calls and took option 1 for each:

- **The Knights:** "1, ships' finish in large plates, and the big dark bodies in pale alloy too".
- **The Directorate:** "1, ships' finish with large ribs, a quarter brighter than theirs".

Each navy's eight yards are built in a step of their own: [the Knights'](step-1/README.md) and
[the Directorate's](step-2/README.md). The owner accepted both as built that same day, on the GTX 1070's
frames, and took a darker rock for the Directorate's Vent Tap ([step 3](step-3/README.md)).

## The targets

![The Knights' Bastion and Foundry in matte pale alloy with violet strips, beside six ships](knights-target.png)

`knights-target.png`, 1920 × 1080.

![The Directorate's Bastion and Foundry in dark ribbed wine shell, beside six ships](directorate-target.png)

`directorate-target.png`, 1920 × 1080. The same camera before: [the Knights](knights-today.jpg) and
[the Directorate](directorate-today.jpg).

**A software rasteriser drew every frame here** (SwiftShader, the live client). They are what the
owner picked from. The built yards were accepted on the named GPU's frames, which are in the steps.

## What was wrong

A polished yard stood out from matte ships, and it burned white from low. [lamps-out.mjs](lamps-out.mjs)
turns right round a yard with every lamp out and counts the pixels over luma 200, which only a lamp
should reach. A view burns at 12 pixels or more, and each yard is seen from 36 sides at 18 degrees:

| Navy | Yard | Before | Option 1 |
| --- | --- | --- | --- |
| Knights | Bastion | 36 burn, 2,445 pixels at worst | None |
| Knights | Foundry | 31 burn, 3,297 at worst | None |
| Directorate | Bastion | 9 burn, 690 at worst | None |
| Directorate | Foundry | 7 burn, 580 at worst | None |

That is a glow no lamp makes, and here a glow is loudness
([graphics-standards.md](../../graphics-standards.md), gate 3).

## The two questions

**Does a darker base still read at Survey?** Yes. [contrast.py](contrast.py) reads how much lighter the
two yards are than the ground round them, in CIE L\*, and how far their colour stands from the ships at
rest beside them:

| Look | Over the ground at Survey | Colour from its ships |
| --- | --- | --- |
| Knights, before | 28.6 | 9.1 |
| Knights, option 2: ships' finish, dark bodies kept dark | 17.1 | 8.6 |
| Knights, option 1 | 17.7 | 6.7 |
| Directorate, before | 21.6 | 5.8 |
| Directorate, option 2: exactly the ships' paint | 11.4 | 5.3 |
| Directorate, option 1 | 14.5 | 1.6 |

The Commune's and the Consortium's yards, accepted on 24 December 2026, stand 13.2 and 13.0 over it.

**Does it wear the hulls' relief at High?** Yes, larger on the two opening yards. A ship's plates and
ribs read as thin stripes on a building of 320 to 440 m, so the Bastion and the Foundry lay them at
three and a third times the size, as the Commune's lay their zones. The other six wear a ship's.
[The Knights' four ways](knights-options.jpg), [the Directorate's](directorate-options.jpg).

## What transfers

- **The finish**, name for name the ships' own, at both qualities. The Knights' facets are flat faces,
  as the ships' are, so a dome that was smooth shows its cuts.
- **The Knights' bodies.** Seen from above, alloy is 57 to 91 % of a ship's cladding. It was 64 % of the
  Bastion's, 44 % of the Foundry's and 20 % of the Slipway's ([plan-share.mjs](plan-share.mjs)). So the
  plinths, the halls, the silos and the vessel turn to alloy, and the strips over them to indigo.
- **The Directorate's roles.** Its shells turn about violet and black, what trails or bites is horn,
  and what was fitted is dull steel, as on its ships.
- **The quarter.** The Directorate's yards stand at 1.25 times the light its ships' paint gives them.
- **The size** of the relief on the Bastion and the Foundry.
- **Nothing else.** No shape, lamp, SIG or stat moves.

What does not transfer: the mock-up's hooks, and its models, which a script re-dressed by part name.

## Cameras

On the Ventfront Divide at High, held by [frames.mjs](frames.mjs).

| Frame | Camera | What it is for |
| --- | --- | --- |
| Near | 1,425 / 1,290 at 300 m, 900 m off, 55° | The target |
| Side | The same place from 18° | Where today's yards burn |
| Home, Close, Survey | 6,000, 1,800 and 18,000 m off, with the HUD | What a player sees |
| Eight | Each yard alone, 230 to 520 m off, 50° | All eight |

## What was offered

Before, and option 1, in a match at Survey, Home and Close: the Knights [before](knights-play-today.jpg)
and [after](knights-play-target.jpg), the Directorate [before](directorate-play-today.jpg) and
[after](directorate-play-target.jpg). Option 2 of [the Knights](knights-option-2.jpg) and
[the Directorate](directorate-option-2.jpg). From the side, before over option 1:
[the Knights](knights-side.jpg), [the Directorate](directorate-side.jpg). All eight yards:
[the Knights](knights-eight.jpg), [the Directorate](directorate-eight.jpg). [At Low](low.jpg). Option 3
was option 1 without the relief, and option 4 the yards as they were.

The Directorate's shapes stay round beside ships in lapped plates, and the call said so.

## How it was drawn

[mockup.patch](mockup.patch) holds the mock-up whole, less the models its script writes. It is a record
to read and not a builder: nothing in it ships. To run it, take the branch `claude/issue-2258-mockup`, or
apply it off `7ee2046a9`:

```bash
git apply docs/screenshots/issue-2258/mockup.patch
node tools/hull-models/mock-yards.mjs bastion-hadron foundry-hadron                  # option 2
VARIANT=alloy node tools/hull-models/mock-yards.mjs bastion-hadron foundry-hadron    # option 1
STAGE=beside .claude/skills/run-game/scripts/dev.sh start
```

`window.__mockLook({ id, finish: true, relief: 3.3333, models: 'alloy' })` then stands the Knights'
option 1 in a running match, and `{ id, finish: true, relief: 3.3333, lift: 1.25 }` the Directorate's.

Related: [art-direction.md](../../art-direction.md) · [factions.md](../../factions.md) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md) ·
[graphics-standards.md](../../graphics-standards.md)
