# Issue 2296, step 1: the Consortium in working yellow

All twenty hulls of the navy and its eight yards in one finish, built to
[target.png](../target.png) and [target-yards.png](../target-yards.png)
([#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-consortiums-hull-finish--spec-2296)).

**The owner accepted it as built on 24 December 2026, on [the GTX 1070's frames](#on-the-gtx-1070)**,
together with [step 2](../step-2/README.md), the paint that dims while a ship is silent
([#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309)). A software rasteriser drew
every other frame here (SwiftShader, the live client): they guided the build.

Both sides of each of its pairs are the game as it is: `main` at `726bde80a`, and this step. The step stands
on a later `main` that draws nothing different, so only the Consortium differs.

## Beside the target

![The Freighter, the Harvester and the Caisson at the target's camera: the target above, the built hulls below](target-beside-built.jpg)

![The Bastion and the Foundry at theirs: the target above, the built yards below](yards-beside-target.jpg)

The same cameras, water and light. What differs, each on purpose:

- **The numbers stand where they can be read.** The mock-up laid pictures of them through a hull,
  and some were cut, dark or lost. They are cut into the plate now, on the back and on both flanks.
  Every figure shows at the camera's home pitch, and no lamp stands on one. The Vent Tap's is the
  small one, 4.6 m tall on a yard 180 m across: its pipes are the only plate it has to write on.
- **More of the gear is painted, and some less.** Painted now: the Chorister's and the Thurible's
  gun, the Cruiser's torpedo racks, the middle of the Lure's fan, the Freighter's trolleys and
  hooks, and the whole of the Bio-reactor's arms. Bare again: the Caisson's stacks, so their hazard
  bands show, and the Baffle Barge's winch house.
- **The Verger's bay doors stay dark.** They are lamps, which its block lights once they open.
- **The rust is a purer orange,** `#9F5914` for the mock-up's `#9A5A26`, 8.5 dE from it. That one
  stood 37.6 dE from the Directorate's red, and this stands 43.1. Two navies keep 30 from each
  other. This step asks 40 of an ink that names no navy, which is its own number
  ([graphics-standards.md](../../../graphics-standards.md) gate 4).
- **Three palettes have no rust.** In the ones for colour-blind players it would fall on the
  Directorate's inks, so there a plate rusts in a darker shade of its navy's own.
- **No two finishes share a plane the camera sees** (#2251). Seven models did, and the mock-up kept
  it. Each pair is parted inside the outline, by what it took: the Foundry's aprons end 2.9 m
  sooner, inside its bay walls, and one plate on the Barge moved 1.07 m.

![Today, the mock-up and the built hulls: low off the bow, from the side, at 1,200 m, and from 1,800 m with the HUD on](cameras.jpg)

## All twenty

![The twenty hulls at High, as near as the camera goes: today on the left, built on the right](roster-high.jpg)

At High, as near as the camera goes.

![The same hulls at Low](roster-low.jpg)

At Low the dents and the worn edges go. The three ages of plate, the rust, the paint and the
numbers stay, as the call said.

## The eight yards

![The eight yards at High: today on the left, built on the right](yards-high.jpg)

![The same yards at Low](yards-low.jpg)

A yard wears a hull's plate at up to three times the size, by how large the yard is.

## When a hull goes silent

![A Derrick at rest and then silent, beside a Gantry at rest: today above, built below](quiet.jpg)

**The call told the owner the paint stays under the lamps, "even a silent ship's dimmed ones". That
is not so for a loud hull.** A silent ship's lamps dim by how loud it is at rest. Two hulls were
filmed silent. The Harvester, SIG 18 at rest, kept its lamps over its paint in the mock-up, and the
Derrick here does not. The other eighteen are worked out from the glow curve and not filmed: the
turn comes at about SIG 22 at rest, where the two come out level. Eight hulls rest at that or under,
and twelve over it.

The Derrick's deck floods read 181 of 255 at rest and 68 silent, today and built alike, since no
lamp was changed. The girder beside them reads up to 66 in today's steel, and up to 97 in paint. So
the ship that has gone quiet keeps a yellow that does not glow.

The owner was asked what that paint should do, and picked paint that dims with the lamps
([step 2](../step-2/README.md), #2309).

## In a match

![Home, Close and Survey with the HUD on, today and built](fleet.jpg)

The opening fleet at the render audit's Home, Close and Survey distances, HUD on, at High.
[swing.mp4](swing.mp4) is the clip: the camera round the Bulwark and the Freighter at High, 48
stills at 12 a second, since a software rasteriser draws too slowly to record.

## What a script measured

[lamps-out.mjs](../lamps-out.mjs) turns right round a model with every lamp, beam and wake out, and
counts the pixels over luma 200, which only a lamp should reach. A view burns at 12 or more:

| Build | Hulls: views that burn, of 720 | Yards, of 288 | Worst view |
| --- | --- | --- | --- |
| `main` at `726bde80a` | 8, on 4 of 20 | 2, on 2 of 8 | 401 px, the Lure's fan |
| This step | 0 | 0 | 4 px, the Broadside |

![Four models with every lamp out: today's glare above, the built ones below with none](lamps-out.jpg)

A view counts for the model it frames, whatever burns in it: the Refinery's one is the Lure behind
it, and the Thurible's and the Verger's are mostly the Furnace. The silt a Harvester stirs is
cleared with the wakes, since in a small frame its motes add up to white. The Bastion was counted
again for that. Until then the plume stood in three of its views on `main` and in two here.

[held.mjs](held.mjs) reads the 28 models against the same files on `main`:

- **No lamp moved on any model**, by corner, normal or strength, and each shows from above the
  light it showed, 100.0 % of it.
- **Every plan holds**, cell for cell at 19.4 a metre, or 6.4 on a yard over 200 m, and every box.
  The outlines file did not change by a byte.
- **No part came or went.** On 21 models every corner stands where it did, but for the plate a
  number is cut into, whose surface did not move. On the other seven the parts that shared a plane
  moved:

| Model | Shared in sight, m² | Moved |
| --- | --- | --- |
| Slipway | 1,105.8 to 0 | `gantry_leg` and `head_pylon`, both sides, and `patch_b` |
| Foundry | 807.0 to 0 | `bay_lintel`, and `bay_wall` and `apron`, both sides |
| Baffle Barge | 4.6 to 0 | `patch-plate-3` |
| Harvester | 3.8 to 0 | The crusher's house, roof, chute and patch, and the conveyor's rails |
| Lure | 0.4 to 0 | `fan_beam` |
| Submersible | 0.01 to 0 | `upper_arm`, both sides |
| Spark | 0.01 to 0 | `gun_seat` |

The rest, each by the script named:

- **Draws and triangles** ([draws.mjs](draws.mjs)). The twenty hulls ask 120 draw calls for 119,
  since the Submersible wears paint it did not, and 71,666 triangles for 68,798. The eight yards
  ask 49 for 46, for the paint on the Bastion, the Refinery and the Sentinel Turret, and 23,690
  triangles for 23,362. Each triangle more is a number's.
- **Vertices** (the same). 200,903 for the hulls in 9.43 MB, where they held 197,910 in as much, and
  61,500 for the yards in 2.82 MB, from 61,882 in 2.86.
- **Memory.** 10.67 MiB of texture on the GPU for 1.33: four finishes, each mixed from the sheet
  into a texture of its own. High adds one image for the dents, 1.33 MiB.
- **Bytes to fetch.** The sheet is 478 KB from 47, and High's dents 191 KB. The 28 models are
  4.49 MB from 4.39 (0.92 from 0.85 gzipped), and the chart's maps of them 3.09 MB from 2.24,
  because their albedo carries the plate.

## On the GTX 1070

Taken 24 December 2026 in Edge at 1,920 × 1,080: `main` just before the finish, `088505a39`,
against its merge, `31b2634ea`. [run.sh](run.sh) takes every drive below.

![The Freighter, the Harvester and the Caisson at the target's camera: the target, and the built hulls on the GPU](gpu/target-beside-built.jpg)

![The Bastion and the Foundry at theirs: the target, and the built yards on the GPU](gpu/yards-beside-target.jpg)

| Frame | What it shows |
| --- | --- |
| [`gpu/roster-high.jpg`](gpu/roster-high.jpg) | All twenty from above at High, before on the left of each pair |
| [`gpu/roster-low.jpg`](gpu/roster-low.jpg) | The same at Low |
| [`gpu/side.jpg`](gpu/side.jpg) | The same places at High, side-on from 18 degrees |
| [`gpu/yards-high.jpg`](gpu/yards-high.jpg) | The eight yards at High |
| [`gpu/yards-low.jpg`](gpu/yards-low.jpg) | The same at Low |
| [`gpu/cameras.jpg`](gpu/cameras.jpg) | The Freighter low off the bow, side-on, at 1,200 m, and the group from 1,800 m with the HUD on |
| [`gpu/quiet.jpg`](gpu/quiet.jpg) | The Derrick at rest, then silent |
| [`gpu/fleet.jpg`](gpu/fleet.jpg) | The opening fleet at Home, Close and Survey, HUD on |
| [`gpu/swing.mp4`](gpu/swing.mp4) | A clip: the camera round the Bulwark and the Freighter, 240 stills at 60 a second |

- **The build holds to both targets**, but for what is listed [above](#beside-the-target).
- **The pale glare side-on is mostly gone.** Before, the Lure's fan, the Derrick's girders and the
  Freighter's deck shone pale blue there. In all eleven frames fewer pixels are near white, the
  lamps' own cores among them.
- **Rust and numbers do not shimmer from afar.** Under a camera that slides a quarter of a pixel a
  still, half the pixels of the Freighter's plate vary by no more than 0.53 of 255 at 900 m, for
  0.40 before, and by 0.82 for 0.57 at 1,800. The Harvester, small and all gear, goes from 0.88 to
  1.70 and from 1.91 to 3.43.
- **From 1,800 m a hull's number cannot be read.** The Foundry's can, and the Bastion's
  just about. The rust and the Harvester's yellow arm still show.
- **A silent Derrick's paint outshines its lamps**, as it did in software. Its deck floods go from
  180 of 255 to 68, and its brightest paint stays at 125. That is what #2309 changes.

Near-white pixels over luma 140 of 255, before to built, at each place side-on. They are counted by
[glint.mjs](../../issue-2248/step-2/glint.mjs) over the whole frame (`BOX=0,1920,0,1080`), so they
hold the hulls behind too, and the pale cores of lamps, which did not change:

| Place | Over 140 | Place | Over 140 |
| --- | --- | --- | --- |
| Light Scout, Corvette | 230 to 15 | Bulwark | 9,234 to 6,998 |
| Chorister, Acolyte | 257 to 101 | Freighter | 6,805 to 2,974 |
| Beacon, Harvester | 851 to 79 | Gantry, Derrick | 7,318 to 4,715 |
| Caisson, Tender | 4,703 to 3,035 | Furnace, Verger | 4,259 to 1,272 |
| Abyssal Submersible, Lure | 3,167 to 885 | Thurible, Spark | 2,025 to 570 |
| Cruiser, Broadside | 2,048 to 1,571 | | |

Queued GPU milliseconds at High, unpaced, two runs of each tree taken in turn. Gate 6 allows 8:

| Camera | Before | Built | Calls | Triangles |
| --- | --- | --- | --- | --- |
| Home | 2.36, 2.36 | 2.41, 2.42 | 134–136 to 134 | 250,530 to 250,770 |
| Close | 2.79, 2.82 | 2.89, 2.91 | 105–107 to 109 | 227,730–229,890 to 231,722 |
| Low | 2.38, 2.44 | 2.43, 2.43 | 116–117 to 118 | 236,960–237,068 to 238,350–238,478 |
| Survey | 2.21, 2.22 | 2.25, 2.27 | 148 to 149 | 261,998–262,514 to 261,854 |

**The finish costs 0.1 ms at most**, at Close, which is also the dearest camera, at 2.91. The HUD's
glass is switched off in these drives ([time.mjs](../../issue-2280/step-1/gpu/time.mjs) says why).
[timing.json](gpu/timing.json) holds every reading.

The run takes about 25 minutes. The slide is read on its own, by
[flicker.mjs](../../issue-2280/step-1/gpu/flicker.mjs):

```bash
AFTER=31b2634ea bash docs/screenshots/issue-2296/step-1/run.sh
BOXES='[[900,"Freighter",1235,1478,348,426],[900,"Harvester",512,605,668,708],
  [1800,"Freighter",1102,1230,440,482],[1800,"Harvester",742,806,602,622]]' \
  node docs/screenshots/issue-2280/step-1/gpu/flicker.mjs \
  .dev-loop/2296/run/far-before .dev-loop/2296/run/far-after
```

## To take these frames again

[frames.mjs](frames.mjs) takes them, on a branch with [staging.patch](staging.patch) applied, which
stands the hulls and yards where the opening escort would be. Its header says how.

Related: [the target](../README.md) · [step 2](../step-2/README.md) · [step 3](../step-3/README.md) ·
[art-direction.md](../../../art-direction.md) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md) ·
[graphics-standards.md](../../../graphics-standards.md)
