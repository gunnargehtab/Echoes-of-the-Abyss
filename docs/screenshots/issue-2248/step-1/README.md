# Issue 2248, step 1: the Directorate's finish

All fourteen hulls of the navy in one finish, built to
[target-finish.png](../target-finish.png)
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)).
Their shapes are step 2.

**The owner accepted it as built on 23 December 2026, on
[the GTX 1070's frames](#on-the-gtx-1070).** A software
rasteriser drew every other frame here (SwiftShader, the live client): those guided the build.

## Beside the target

![The Thurible at the target's camera: the target above, the built hull below](target-beside-built.jpg)

The same camera, water and light. Five things differ, each on purpose. The limbs take the
shell's black and so its relief, where the mock-up gave them a plain black of their own: that is
one finish fewer on every hull. The eyes are pale, as they are in
[step 2's target](../target.png). And every part stands where today's hull has it, where the
mock-up had drawn its lips 0.2 to 0.5 m and its rack about a metre further aft. The pale edge
is matte, at a roughness of 0.62 where the mock-up's was 0.36: polished, its flat faces
mirrored the key light, and from a low camera the Acolyte's feet flashed white like lamps
([the three polishes tried](edge-polish.jpg)). The owner picked matte on 23 December 2026, and
the Submersible's rims pale with it. From there the Dredge's flat scoop floor still
catches the light, as it does today. It is shell and not edge, and shines over less than half
the pixels it did. And a light's three points follow the curve of
their own plate, where the mock-up ran them along the hull's edge, onto its steep side.

![The built hull low off the bow, at 1,200 m, and from 1,800 m with the HUD on](cameras.jpg)

## All fourteen

![The fourteen hulls at High, as near as the camera goes: today above, built below](roster-high.jpg)

At High, as near as the camera goes. The pink on the upper rows is the navy's dark red as the
recolour drew it.

![The same hulls at Low](roster-low.jpg)

At Low there is no relief. The finish moves this quality too, which the target's call said.

## In a match

![Home, Close and Survey with the HUD on, today and built](fleet.jpg)

The opening fleet at the render audit's Home, Close and Survey distances, HUD on, at High.
The Bastion and the Foundry keep the finish they had, as all eight structures do.
[swing.mp4](swing.mp4) is the clip: the camera round the Thurible and the Dredge at High, 48
stills at 12 a second, since a software rasteriser draws too slowly to record.

## What a script measured

`node docs/screenshots/issue-2248/step-1/held.mjs 9b57c5d94`:

| Hull | Unlit parts moved | Gained | Lights moved | Light from above | Materials |
| --- | --- | --- | --- | --- | --- |
| light-scout | none | none | none | 100.0 % | 4 to 4 |
| chorister | none | 3 tergite_crest_N | 4, to 5.4 m | 93.2 % | 5 to 5 |
| treble | none | 2 tergite_crest_N | none | 100.0 % | 5 to 5 |
| corvette | none | none | 8, to 0.5 m | 96.4 % | 4 to 5 |
| acolyte | none | 3 tergite_crest_N | none | 103.5 % | 5 to 4 |
| harvester | none | none | none | 100.0 % | 4 to 4 |
| cruiser | none | none | 2, to 0.9 m | 99.9 % | 4 to 5 |
| lure | none | none | none | 101.2 % | 6 to 6 |
| thurible | none | none | none | 100.7 % | 5 to 5 |
| verger | none | 4 tergite_crest_N | 1, to 0.6 m | 100.3 % | 6 to 7 |
| abyssal-submersible | none | none | 2, to 0.9 m | 90.7 % | 4 to 4 |
| dredge | none | 5 tergite_crest_N | 22, to 2.3 m | 99.4 % | 6 to 6 |
| precentor | none | 4 tergite_crest_N | 2, to 0.9 m | 95.1 % | 5 to 5 |
| succentor | none | 3 tergite_crest_N | 14, to 16.9 m | 100.7 % | 5 to 6 |

- **No unlit part moved on any hull**, and baking all fourteen left
  `hullOutlines.generated.ts` as it was, so no plan changed.
- **The light holds from above.** Ten hulls give 99 to 104 % of what they gave, and the
  Corvette, the Precentor and the Chorister 93 to 96 %. The Submersible gives 91 %: its rims,
  rostrum and claws glowed.
- **Some lights moved**, where three points did not fit where one pad had stood. A light's
  three points stand on one part now, and none answers another across the keel. Two hulls' rows were
  set out again for that, the Dredge's and the Succentor's: port stands half a step off
  starboard. The Acolyte's knees are too small for three points and take one.
- **Glow is on every hull's SIG target.** `node tools/hull-maps/build.mjs` calibrated each of
  the fourteen to within 1.3 % of it.
- **Draws and triangles.** 68 materials became 71 over the fourteen, a draw call each. At Low the
  opening fleet drew 65, 62 and 67 calls at the three cameras before and after, against the 150
  gate 6 allows, and 1,320 more triangles, 171,107 at most of 400,000. At High it drew 143, 113
  and 152 where it had drawn 141, 113 and 152.

## On the GTX 1070

Taken 23 December 2026 in Edge at 1,920 × 1,080: `main` just before the finish, `8bb1e788d`,
against its merge, `d31d9dfeb`. [run.sh](gpu/run.sh) takes every drive below.

![The Thurible at the target's camera: the target, and the built hull on the GPU](gpu/target-beside-built.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/roster-high.jpg`](gpu/roster-high.jpg) | All fourteen from above at High, before on the left |
| [`gpu/roster-low.jpg`](gpu/roster-low.jpg) | The same at Low |
| [`gpu/side.jpg`](gpu/side.jpg) | All fourteen from low and side-on at High (yaw 0, pitch 18) |
| [`gpu/cameras.jpg`](gpu/cameras.jpg) | The Thurible low off the bow, at 1,200 m, and from 1,800 m with the HUD on |
| [`gpu/closer.jpg`](gpu/closer.jpg) | At full size: the Succentor side-on, then the Thurible at 380 m and at 1,200 m |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Thurible and the Dredge, 240 stills at 60 a second |

- **The build holds to its target**, and no plate on any hull reads pink.
- **The sheen from low and side-on covers less, and its core is brighter on four hulls.**
  Near-white pixels (over luma 140 of 255) fell on all eight hulls counted, by 5 to 42 %: from
  5,366 to 3,466 on the Succentor. Those over luma 200 rose there from 363 to 1,126. They rose on the
  Thurible, the Lure and the Dredge by less, and fell on the other four.
- **In deep water the hull stands out, by less.** At 1,200 m the Thurible's median is 32 of
  255 against the water's 6, where it was 49.
- **The pale edge is quiet.** It reads up close and hardly at Close with the HUD on.
- **At Home and Survey the Bastion and the Foundry draw the eye first.** They keep the old
  pink ([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)).

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.35, 2.35 | 2.40, 2.38 | 143 to 143 | 257,030 to 260,804 |
| Close | 2.79, 2.80 | 2.78, 2.78 | 112 to 112 | 228,890 to 232,370 |
| Low | 2.38, 2.40 | 2.38, 2.39 | 126 to 126 | 242,058 to 245,538 |
| Survey | 2.21, 2.22 | 2.20, 2.21 | 147 to 147 | 268,203 to 271,977 |

**The shell's texture costs 0.05 ms at most**, at Home, and nothing that shows over the runs'
spread elsewhere. The HUD's glass is switched off in these drives ([time.mjs](gpu/time.mjs)
says why). [timing.json](gpu/timing.json) holds every reading.

## The promotion run

Taken 24 December 2026 on the same GPU, once the look was accepted, at `57d310c3`, which draws
the hulls as `d31d9dfeb` did. One page holds one match, so each frame is read against its own.

![The roster in the standard palette, deuteranopia, protanopia and tritanopia](promotion/palettes.jpg)

Left to right: the standard palette, deuteranopia, protanopia, tritanopia.

- **The palettes.** The shell stays dark and the points of light stay the brightest thing on it
  in all three. In deuteranopia and protanopia the navy's red is a warm grey with amber lights.
  Tritanopia keeps the red. The ribs and the pale edge are light and shade, and hold in each.
- **Reduced motion.** Two shots 20 s apart with the snow off: held, no pixel moves by more than
  2 of 255. With motion on, 14.23 % do.
- **Each part of the relief shows.** It was taken off alone and the four hulls drawn
  again from above. Two takes of the build differ by 0.00 %.

| Taken off | Pixels moved by more than 2 of 255 |
| --- | --- |
| The ribs | 6.24 % |
| The scores | 2.52 % |
| The pits | 1.36 % |

[promotion.sh](../../issue-2255/step-1/promotion/promotion.sh) takes this navy's in 2 minutes.

## What it leaves for step 2

The shapes are as they were, and the pale edge shows where a lip was already short or broken.
Each figure is the plan the lip shows from above.

- **Buried lips.** The Verger's after two and the Treble's foremost lie inside the next plate,
  so they carry no line.
- **Short ones.** The Cruiser's foremost shows 3.8 m² where its others show 20 to 28, the
  Submersible's foremost 3.4 where the middle ones show 17 to 23, and the Lure's foremost two
  5.6 and 11.8 beside 27.
- **Broken ones.** The Harvester's second and third show either side of its cargo, and the
  Precentor's second as two scraps beside its dome.
- **Panels.** The Submersible and the Verger stand past the navy's 1 to 3 m, at 3.45 and 3.60
  ([asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-hull-finish--spec-2248)).
- **The Thurible's starboard claw.** The root of one finger pokes through the hand.

## Taking the frames

[frames.mjs](frames.mjs) says how, and what [roster.patch](roster.patch) is for. The target's
own cameras are [capture.mjs](../capture.mjs)'s.

```bash
node docs/screenshots/issue-2248/step-1/frames.mjs fleet <out-dir>
node docs/screenshots/issue-2248/step-1/frames.mjs roster <out-dir>   # wants roster.patch
node docs/screenshots/issue-2248/step-1/frames.mjs clip <out-dir>     # wants roster.patch
```

Related: [the targets](../README.md) · [art-direction.md](../../../art-direction.md#a-navys-surface)
