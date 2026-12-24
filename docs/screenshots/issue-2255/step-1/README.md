# Issue 2255, step 1: the Knights' finish

All twenty hulls of the navy in one finish, built to
[target-finish.png](../target-finish.png)
([#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-knights-hull-finish--spec-2255)).
Eleven of them are cut again in step 2.

**The owner accepted it as built on 23 December 2026, on
[the GTX 1070's frames](#on-the-gtx-1070).** A software
rasteriser drew every other frame here (SwiftShader, the live client): those guided the build.

Both sides of each pair stand on one base, `237d37798`. `main`'s seabed has moved since
([#2250](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2250)), so a frame taken now
shows other dunes behind the same hull.

## Beside the target

![The Clarion at the target's camera: the target above, the built hull below](target-beside-built.jpg)

The same camera, water and light. 0.27 % of the frame's pixels moved by more than 2 of 255. Three things differ, each on purpose:

- **The pale line is whole.** The mock-up read a face a triangle at a time, so a line stopped
  short at each seam: 6.2 % of it over the navy, and 30 % on the Submersible's bow. Now 0.1 %
  ([high.mjs](high.mjs)).
- **The wing tips are clean.** The mock-up kept today's fault
  ([#2251](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2251)), so its violet
  strips showed teeth where they shared a plane with the wing.
- **A plate's joint stops at the edge of its face.** The mock-up's ran a little way down the
  flank, since its normals were still round.

![The mock-up and the built hull: low off the bow, at 1,200 m, and from 1,800 m with the HUD on](cameras.jpg)

## All twenty

![The twenty hulls at High, as near as the camera goes: today above, built below](roster-high.jpg)

At High, as near as the camera goes.

![The same hulls at Low](roster-low.jpg)

At Low there are no plates and no pale line. The finish and the flat facets move this quality
too, which the target's call said.

## In a match

![Home, Close and Survey with the HUD on, today and built](fleet.jpg)

The opening fleet at the render audit's Home, Close and Survey distances, HUD on, at High. The
Bastion and the Foundry keep the finish they had, as all eight structures do.
[swing.mp4](swing.mp4) is the clip: the camera round the Cruiser, the Clarion, the Cantus and
the Reciter at High, 48 stills at 12 a second, since a software rasteriser draws too slowly to
record.

## What a script measured

[glare.mjs](glare.mjs) turns round each hull with every lamp and beam out, and counts the
pixels over luma 200, which only a lamp should reach. A view burns at 12 pixels or more:

| Build | Views that burn, of 240 | Hulls that burn, of 20 | Worst view |
| --- | --- | --- | --- |
| `main` at `237d37798` | 168 | 20 | 10,448 px, the Offertory |
| This step | 3 | 1 | 26 px, the Cruiser |

The Cruiser's 26 are its spine lamp's own glossy base, with the light out. No plate burns.

![The Herald, the Lance and the Clarion with every lamp out: today's glow in two places, the built ones in none](lamps-out.jpg)

Three of them with every lamp out, today and built.

`node docs/screenshots/issue-2255/step-1/held.mjs 237d37798 939ccdd34`:

| Hull | Parts re-cut | Lamps moved | Plan, m² | Box | Triangles | Shared, m² |
| --- | --- | --- | --- | --- | --- | --- |
| light-scout | none | none | held | held | 164 | 0 to 0 |
| corvette | none | none | held | held | 264 | 0 to 0 |
| harvester | none | none | held | held | 432 | 0 to 0 |
| chorister | none | none | held | held | 296 | 0 to 0 |
| cruiser | none | none | held | held | 664 | 0 to 0 |
| clarion | wing_s wing_p | none | 0.00 | held | 364 | 12.4 to 0 |
| cantus | guard_blade_s guard_blade_p | none | held | held | 424 | 7.4 to 0 |
| reciter | wing_s wing_p | none | 0.01 | held | 336 | 16.0 to 0 |
| responsory | array_horn wing_s wing_p | none | held | held | 1156 to 1188 | 74.1 to 0 |
| lance | transom guard_blade_s guard_blade_p | none | 0.08 | held | 396 | 47.5 to 0 |
| tocsin | brace_blade_s brace_blade_p | none | held | held | 436 | 20.9 to 0 |
| offertory | flight_deck guard_wing_s guard_wing_p | none | 0.00 | held | 1196 to 1260 | 20.2 to 0 |
| antiphon | guard_wing_s guard_wing_p | none | 0.01 | held | 696 | 14.5 to 0 |
| herald | transom tine_s tine_p | none | 0.06 | held | 256 to 272 | 71.8 to 0 |
| abyssal-submersible | none | none | held | held | 500 | 0.006 to 0.006 |
| versicle | guard_blade_s guard_blade_p | none | 0.00 | held | 200 to 216 | 3.0 to 0 |
| verger | guard_wing_s guard_wing_p | none | 0.00 | held | 954 | 16.3 to 0 |
| acolyte | none | none | held | held | 330 | 0 to 0 |
| thurible | none | none | held | held | 1540 | 0 to 0 |
| lure | none | none | held | held | 974 | 0 to 0 |

- **No lamp moved on any hull**, by corner, normal or strength, and none changed place in
  the file. `node tools/hull-maps/build.mjs` put each of the twenty within 1.2 % of its SIG
  target.
- **The plans hold.** The Herald and the Lance lose 0.06 and 0.08 m² beside the drive, where
  the transom steps in 5 cm. One vertex of the Offertory's generated outline stands at the
  next of two stations of equal beam.
- **No two finishes share a plane** but at one lamp's foot on the Submersible, as before.
- **Draws and triangles.** The twenty hulls hold 97 materials, as before, a draw call each. At
  Low the opening fleet drew 64, 61 and 66 calls at the three cameras where `main` drew 64, 60
  and 66, and the same 155,336 triangles at most, of the 150 and the 400,000 gate 6 allows. At
  High it drew 122, 100 and 127 where `main` drew 119, 103 and 127, by what drifts into view.
- **Vertices.** The navy's twenty High templates hold 30,026 in 1.3 MB, where they held 27,153
  in 0.9 ([high.mjs](high.mjs)). The line is four numbers a vertex, and the alloy and the
  crystal share none.

## On the GTX 1070

Taken 23 December 2026 in Edge at 1,920 × 1,080, the clip at 1,280 × 720: `main` just before
the finish, `d31d9dfeb`, against the branch's head, `40d80a23a`, which is what merged.
[run.sh](gpu/run.sh) takes every drive below.

| Frame | What it shows |
| --- | --- |
| [`gpu/roster-high.jpg`](gpu/roster-high.jpg) | All twenty at High, before on the left |
| [`gpu/roster-low.jpg`](gpu/roster-low.jpg) | The same at Low |
| [`gpu/cameras.jpg`](gpu/cameras.jpg) | The Clarion at the target's camera, low off the bow, at 1,200 m, and from 1,800 m with the HUD on |
| [`gpu/quiet.jpg`](gpu/quiet.jpg) | The Antiphon and the Herald: at rest, then the Herald silent beside a pinging Antiphon, then both quiet |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Cruiser, the Clarion, the Cantus and the Reciter, 240 stills at 60 a second |

![A quiet Herald beside a loud Antiphon, before and built](gpu/quiet.jpg)

- **No plate burns on any of the twenty.** The white patches of the old finish are gone from
  every view here, and a lamp's halo is the brightest thing on a hull.
- **A quiet hull is one even grey-violet.** Silent at SIG 4, the Herald's median is 84 of 255
  where it was 52. Its brightest pixel is 140, where it was 220.
- **The loud hull is told by its lamps and its beam.** The Antiphon's plate reads 97, much as
  the quiet hull's does. Before, 4,193 of its pixels passed luma 200 with its lamps out; now
  none does.
- **The pale line holds.** Over 50 frames of the clip the marine snow sparkles and the hulls
  do not. A thin line that lies nearly level steps by a pixel as the camera turns, as any
  one-pixel edge does. No pale speck shows.
- **At Home the Bastion and the Foundry still shine white**
  ([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)).

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.27, 2.31 | 2.29, 2.30 | 123 to 123 | 204,122 to 204,122 |
| Close | 2.71, 2.74 | 2.71, 2.74 | 104 to 104 | 195,658 to 195,658 |
| Low | 2.35, 2.38 | 2.35, 2.40 | 112 to 112 | 197,462 to 197,462 |
| Survey | 2.11, 2.14 | 2.13, 2.14 | 125 to 125 | 209,768 to 209,768 |

**The texture and the line cost nothing that shows over the runs' spread**, 0.02 ms at most
between like runs. The HUD's glass is switched off in these drives ([time.mjs](gpu/time.mjs)
says why). [timing.json](gpu/timing.json) holds every reading.

## The promotion run

Taken 24 December 2026 on the same GPU, once the look was accepted, at `57d310c3`, which draws
the hulls as `40d80a23a` did. One page holds one match, so each frame is read against its own.

![The roster in the standard palette, deuteranopia, protanopia and tritanopia](promotion/palettes.jpg)

Left to right: the standard palette, deuteranopia, protanopia, tritanopia.

- **The palettes.** The plate stays pale and matte and the edge stays its lightest line in all
  three. The violet goes blue in deuteranopia and protanopia. In tritanopia it is a grey-blue,
  and there the edge and the flat facets carry the navy.
- **Reduced motion.** Two shots 20 s apart with the snow off: held, no pixel moves by more than
  2 of 255. With motion on, 22.03 % do.
- **Each part of the drawing shows.** It was taken off alone and four hulls drawn again from
  above. Two takes of the build differ by 0.00 %.

| Taken off | Pixels moved by more than 2 of 255 |
| --- | --- |
| The plates' rise | 3.86 % |
| The brushed grain | 0.27 % |
| The 25° a crease must turn, to 1° | 0.49 % |

Without the angle, a line crosses every bend of a blade's back. The grain is faint and stays
TUNABLE. So do `MATTE_FROM` and `METAL_FROM`, which no frame can show: no pale finish on any
approved model stands near either.

[promotion.sh](promotion/promotion.sh) takes both navies in 5 minutes.

## What it leaves

- **The yards.** The Bastion and the Foundry still shine white at Home, beside hulls that no
  longer do. All eight structures keep the polish the owner accepted, as the target's call said.
- **The flat backs.** Eleven hulls still show a flat back under the plates. Step 2 cuts them.
- **A wing's root on the Antiphon.** Its guard wings end on the blade's back and not inside it,
  as they do today, so their edge draws a short pale line there. It goes with step 2's shape.
- **A quiet hull is a little brighter by its plate.** The alloy shows its value from every side
  now, where the mirror was dark from most. On the mock-up's roster the hull review read the
  Herald's median plate at 84 of 255, where today's is 52. The GPU reads the same, and
  [sets a quiet hull beside a loud one](#on-the-gtx-1070).
- **Pale specks.** Software frames show a few along the strips. The GPU's show none.

## Taking the frames

[frames.mjs](frames.mjs) says how, and what [staging.patch](staging.patch) is for. The target's
own cameras are [capture.mjs](../capture.mjs)'s.

```bash
node docs/screenshots/issue-2255/step-1/frames.mjs fleet <out-dir>
node docs/screenshots/issue-2255/step-1/frames.mjs target <out-dir>   # wants staging.patch
node docs/screenshots/issue-2255/step-1/frames.mjs roster <out-dir>   # and STAGE=roster
node docs/screenshots/issue-2255/step-1/frames.mjs clip <out-dir>     # and STAGE=roster
node docs/screenshots/issue-2255/step-1/glare.mjs <out-dir>           # and STAGE=roster
```

Related: [the targets](../README.md) · [art-direction.md](../../../art-direction.md#a-navys-surface)
