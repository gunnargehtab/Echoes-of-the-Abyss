# Issue 2248, step 2: the lapped shells

The Directorate's hulls in plates that lap, built to [target.png](../target.png) a hull at a time
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-lapped-shells--spec-2268)).
They wear step 1's finish, which is [accepted](../step-1/README.md). All fourteen are built.

**The owner accepted the shapes as built on 24 December 2026, on
[the GTX 1070's frames](#on-the-gtx-1070)**, and asked for the white side-on to be calmed in a step
of its own ([#2297](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2297)). A software
rasteriser drew every other frame here (SwiftShader, the live client): they guided the work.

## The Thurible, the pilot

[#2268](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2268) builds the plate every
hull will take, and this hull wearing it.

![The Thurible at the target's camera: the target above, the built hull below](thurible-target.jpg)

The same camera, water and light. What differs, each on purpose:

- **The launch cells stand 2.3 to 4.6 m further aft on the shield,** and a metre nearer the keel.
  In the mock-up the front two hung over the dome's foot, with shell showing inside one.
- **The shield's rim is matte.** Polished as the mock-up's was, it flashed white at the bow from a
  low camera. The owner had settled that for the pale edge on 23 December 2026: matte.
- **Every plate is closed underneath,** and the claws, the limbs and the rostrum are rooted in it.
  The mock-up was open at the bow and had had no contact sweep.
- **Lights moved** where one lay in a cell's collar or across a join. Each now lies on one plate.
- **The lip lies flush** where the mock-up's stood 0.2 m proud, and the shield carries no ridges.

![The target, today's hull and the built one from the target's other three cameras: low off the bow, at 1,200 m, and from 1,800 m with the HUD on](thurible-cameras.jpg)

The target's own three cameras, its panels cut from the sheets the owner picked from.

![Today's hull and the built one, from low and square abeam](thurible-side.jpg)

![Today's hull and the built one at Low](thurible-lowq.jpg)

One model serves both qualities, so the shape moves Low too, where there is no relief.
[thurible-swing.mp4](thurible-swing.mp4) is the clip: the camera round the built Thurible and
today's Dredge at High, 48 stills at 12 a second.

![The built hull on the lit table: from astern, from ahead, from under the bow and from below](thurible-table.jpg)

| What | Today | Built | Read with |
| --- | --- | --- | --- |
| Parts, triangles, finishes | 118, 5,098, 5 | 121, 6,094, 6 | `parts.mjs` |
| Mirror, waists, forked reach | 0.96; five of 24 to 27 %; 12 % | 0.97; three of 19 to 23 %; 12 % | `plans.mjs thurible` |
| Limbs 4 m clear, a side | 5 | 3 of 5 | the same |
| Nearest plan | the Dredge | the Treble, 0.70 | the same |
| Light from above | 100 % | 98.5 % | `step-1/held.mjs 871fc2e33` |
| Near-white pixels in `low`, over luma 140 and 200 | 380 and 0 | 240 and 0 | [glint.mjs](glint.mjs) |
| Near-white pixels in `side`, over luma 140 and 200 | 4,060 and 1,277 | 3,513 and 924 | the same |

The sixth finish is the shield's rim, `brim_black`, which wears no ribs. It is a draw call more for
each Thurible in view, and no other hull carries it.

**Two things follow the frame past the navy's own rules,** and Block 2c and the hull's block record
them. The shield is cut 29 facets across, where a ring stops at fifteen, since its edge is the bow
in plan and ran in straights of up to 12.6 m. And the four marginal spines the block asked for are
gone: the target has none, and the drawn corners do their work.

**One corner is shorter than in these frames.** At the target's 3.4 m, the second plate's rim folded
back over itself for 0.17 m² a side, which no camera here shows and every check passed. The builder
refuses a fold now, and that plate's corners reach 2.7 m. The numbers above are the plate as it is;
the frames above and their near-white counts were taken before, and the fleet's sheets below after.

## The other thirteen

[#2269](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2269),
[#2270](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2270) and
[#2271](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2271) take the pilot's plate to
the rest of the navy. Each hull keeps its length, its plan, its claws and instruments, and its lamps
by name, count and strength.

![Every hull today and built, from the target's camera](fleet-near.jpg)

![The same from low off the bow](fleet-low.jpg)

![The same from low and square abeam](fleet-side.jpg)

![The same at Low, from the target's camera](fleet-lowq.jpg)

| Hull | Parts | Triangles | Waists, stern to bow, % | Nearest plan | Light from above | Body shown, % | Own beam lost | `low` over 140 | `side` over 140 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Light Scout | 33 to 38 | 1,872 to 1,406 | 17, 24, 23, 22 | Corvette, 0.63 | 99.8 % | 88, 97, 93 | 77 % to 74 % | 0 to 0 | 727 to 284 |
| Corvette | 93 to 99 | 3,328 to 2,730 | 30, 24, 20, 16, 12 | Cruiser, 0.70 | 100.4 % | 90, 93, 90 | 39 % to 50 % | 0 to 38 | 2,096 to 994 |
| Cruiser | 142 to 150 | 5,684 to 6,998 | 26, 14, 17, 17, 14, 13, 16 | Corvette, 0.70 | 99.1 % | 89, 94, 93 | 0 % to 0 % | 297 to 304 | 4,429 to 1,510 |
| Harvester | 95 to 105 | 3,760 to 3,598 | 27, 23, 23, 25 | Succentor, 0.70 | 99.8 % | 100, 101, 98 | 0 % to 0 % | 51 to 28 | 3,673 to 3,055 |
| Chorister | 44 to 42 | 2,322 to 1,708 | 24, 21 | Acolyte, 0.72 | 100.2 % | 89, 94, 94 | 100 % to 93 % | 2 to 12 | 603 to 171 |
| Acolyte | 65 to 68 | 2,590 to 2,280 | 30, 20, 20 | Chorister, 0.72 | 98.4 % | 89, 96, 94 | 0 % to 0 % | 0 to 21 | 1,253 to 388 |
| Precentor | 74 to 74 | 3,302 to 2,290 | 29, 23, 26 | Chorister, 0.66 | 99.1 % | 89, 90, 90 | 100 % to 100 % | 2 to 10 | 1,311 to 797 |
| Verger | 95 to 99 | 5,114 to 5,452 | 25, 21, 21 | Succentor, 0.79 | 103.3 % | 89, 95, 94 | 0 % to 16 % | 80 to 326 | 3,553 to 1,899 |
| Abyssal Submersible | 101 to 121 | 4,384 to 4,878 | 19, 22, 15 | Chorister, 0.63 | 98.9 % | 88, 93, 88 | 44 % to 42 % | 254 to 107 | 3,321 to 1,520 |
| Lure | 110 to 118 | 4,922 to 5,422 | 25, 27, 27 | Chorister, 0.65 | 100.4 % | 92, 99, 93 | 2 % to 0 % | 336 to 94 | 4,053 to 2,126 |
| Dredge | 155 to 155 | 5,072 to 5,414 | 22, 24, 19 | Verger, 0.73 | 99.7 % | 88, 90, 87 | 100 % to 100 % | 337 to 345 | 11,548 to 12,760 |
| Succentor | 135 to 149 | 6,364 to 7,822 | 16, 14, 13 | Verger, 0.79 | 99.0 % | 92, 94, 93 | 0 % to 1 % | 553 to 378 | 13,081 to 12,065 |
| Treble | 22 to 23 | 754 to 570 | 18, 17 | Succentor, 0.75 | 97.9 % | 90, 95, 90 | 95 % to 100 % | 0 to 5 | 31 to 30 |

Read with `parts.mjs`, `plans.mjs`, [step 1's held.mjs](../step-1/held.mjs), and
[own-plate.mjs](../../issue-2185/own-plate.mjs) past the 2 m the game leaves out. **Body shown** is the
area of the plates and domes against today's, from the target's camera, from low and from abeam; the
pilot reads 92, 93 and 92. The last two are [glint.mjs](glint.mjs)'s near-white pixels: from abeam
eleven of the thirteen flash less than today, the Treble as much and the Dredge a tenth more. From low
the Verger's rise is a soft sheen, on the plate behind its dome and on its prow, none of it over 200.
No hull gained a finish, the fleet draws 4 % more triangles, and all 74 hulls of the roster stand in
their navy's bands.

### What the reviews turned

A `hull-reviewer` read each hull, and again after each mend, until all thirteen passed. No gate saw
these. The builder refuses the first two now, and `plans.test.mjs` holds the law's waists to the plates
alone:

- **Plates that fold back over themselves,** on the Cruiser, the Harvester, the Dredge and the pilot.
- **Bellies that hang below the belly ahead,** on the Verger, a flat wall facing the bow.
- **Joins that were no waist,** on the Light Scout and the Corvette: `plans.mjs` had counted the dip
  beside a limb's root.
- **Hulls a fifth smaller to the eye.** A plate is as tall as its sphere at the lip alone. Seven hulls
  were filled out.
- **Heads in their own searchlights.** The Lure's stood in 97 % of its beam and the Succentor's in 91 %.
- **Lamps behind a spine or a corner.** The Verger's four hatch rims had gone in under the plates ahead.
  They stand 3 m out of the flank now, as lugs.
- **Parts that hung in open water** once the shell got thinner: the Precentor's boom sleeve, the
  Harvester's paddles, the Lure's eye.

### Where a hull is no longer what it was

- **The Harvester has no dome on its back.** A 23 m hump over three plates buried their lips, and cut to
  one plate it read as a ball. It is in no block. Its three tail balls are plates.
- **The Succentor's deck is flat, with a thin pale lip at every join.** Without the lips it read from low
  as one long hull.
- **The Verger's hatches and the Dredge's hopper moved** so that their lights show, and the Verger's
  limbs hang lower.
- **The Precentor's listening dome is 8.1 m across for 9.7,** as wide as its plate can bed. It counts
  three waists for five and three limbs a side for four, and the law asks three of each: a lapped head
  needs no nose collar, and the after limb stands 3.4 m clear beside a wider plate, where a limb is
  counted from 4.
- **The Light Scout is 11.2 m in beam for 10.3.** Its share of its length stays under the Corvette's, by
  3 % where it was 7.
- **The Submersible has ten shoulder spines and the Succentor four on its tail,** which hold their panels
  inside the navy's band.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080: `main` just before the shapes, `bfcf73fd1`,
against their merge, `2fbc51c32`. [Step 1's run.sh](../step-1/gpu/run.sh) takes every drive below.

![The Thurible at the target's camera: the target, and the built hull on the GPU](gpu/target-beside-built.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/roster-high.jpg`](gpu/roster-high.jpg) | All fourteen from above at High, before on the left |
| [`gpu/roster-low.jpg`](gpu/roster-low.jpg) | The same at Low |
| [`gpu/side.jpg`](gpu/side.jpg) | All fourteen from low and side-on at High (yaw 0, pitch 18) |
| [`gpu/sheen.jpg`](gpu/sheen.jpg) | The Succentor, the Dredge and the Thurible side-on, from 12, 18 and 30 degrees |
| [`gpu/closer.jpg`](gpu/closer.jpg) | The Chorister, the Precentor and the Succentor's deck at three times the size |
| [`gpu/cameras.jpg`](gpu/cameras.jpg) | The Thurible low off the bow, side-on, at 1,200 m, and from 1,800 m with the HUD on |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Thurible and the Dredge, 240 stills at 60 a second |

- **The build holds to its target**, but for what is listed [above](#the-thurible-the-pilot).
- **Side-on, the backs still burn white.** The Succentor's burns over nearly half its length, with a
  halo, as today's does. It is the finish and not the shape: from 12 and 18 degrees the brightest part
  is smaller on all three hulls counted, and from 30 the paler sheen is wider on all three.
- **The Dredge's deck hatch wears a white frame** from there, before and built.
- **No thin upright line shows** on the Chorister, the Precentor or the Succentor's deck. What
  crosses the deck is the pale lip at each join.
- **At Home and Close the Bastion and the Foundry draw the eye first.** They keep the old pink
  ([#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258)).

Near-white pixels over luma 140 and over 200 of 255, before to built. Each is counted by
[glint.mjs](glint.mjs) in [sheen.mjs](../step-1/gpu/sheen.mjs)'s frames, in a crop that holds
that hull alone: `BOX=500,1420,420,680` for the Succentor, `560,1360,400,592` for the others.

| Hull | 12 degrees | 18 degrees | 30 degrees |
| --- | --- | --- | --- |
| Succentor, over 140 | 11,280 to 10,040 | 12,871 to 11,899 | 10,676 to 12,289 |
| Succentor, over 200 | 5,374 to 4,464 | 5,679 to 4,852 | 2,004 to 2,002 |
| Dredge, over 140 | 9,380 to 10,741 | 10,449 to 11,056 | 6,776 to 9,242 |
| Dredge, over 200 | 4,361 to 3,638 | 4,135 to 3,386 | 1,530 to 2,077 |
| Thurible, over 140 | 3,724 to 3,681 | 3,725 to 3,020 | 2,696 to 4,245 |
| Thurible, over 200 | 1,509 to 979 | 1,235 to 852 | 122 to 152 |

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.37, 2.37 | 2.34, 2.37 | 143 to 141 | 260,574–262,922 to 256,690 |
| Close | 2.77, 2.78 | 2.76, 2.78 | 113 to 108 | 235,318 to 225,338 |
| Low | 2.37, 2.39 | 2.37, 2.38 | 122 to 121 | 243,875 to 239,311 |
| Survey | 2.19, 2.22 | 2.19, 2.21 | 151–152 to 145–149 | 273,949 to 267,701–268,477 |

**The shapes cost nothing that shows over the runs' spread.** The dearest camera is Close, at 2.78.
The HUD's glass is switched off in these drives ([time.mjs](../step-1/gpu/time.mjs) says why).
[timing.json](gpu/timing.json) holds every reading.

## What it leaves

- **The white sheen side-on**, above. Calming it means the shells' polish, which step 1's
  acceptance covers, and not a shape. [Step 3](../step-3/README.md) is that.
- **Thin upright lines, in software alone,** on the Chorister and the Precentor in `near` and across
  the Succentor's deck. Each stands where a plate's buried fore end is seen almost edge on. That
  rasteriser places a triangle to a sixteenth of a pixel, and the GTX 1070 draws none of them.
- **Seven marks behind the hull from the lower cameras.** The home camera loses none, and the fleet's
  lit parts show as much as they did from all three: 89 % for 88 there, 65 % from low and 60 % from
  abeam ([marks.mjs](marks.mjs)). But from low a mark on the far flank went behind a plate, a dome or a
  hopper on each of six hulls, the Precentor, the Submersible, the Lure, the Dredge, the Thurible and
  the Succentor, and from abeam another did on the Thurible.
- **Eight structures in spheres,** until [#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258).
- **The last two limb pairs stand short of the corners ahead of them,** as in the target, so three
  pairs of the five are clear of the hull by the silhouette law's 4 m.

## Taking the frames

The target's cameras are [capture.mjs](../capture.mjs)'s, with `side` added here: low and square
abeam, where a part that hangs off a hull shows. The whole navy, the clip and the timing are
[step 1's run](../step-1/gpu/run.sh), which takes any two revisions:

```bash
BEFORE=bfcf73fd1 AFTER=2fbc51c32 OUT=.dev-loop/2268/run \
  bash docs/screenshots/issue-2248/step-1/gpu/run.sh
```

Related: [the targets](../README.md) · [step 1](../step-1/README.md) ·
[factions.md](../../../factions.md#the-directorate-overlapping-segments-reaching-forward)
