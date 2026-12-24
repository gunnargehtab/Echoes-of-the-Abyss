# Issue 2248, step 2: the lapped shells

The Directorate's hulls in plates that lap, built to [target.png](../target.png) a hull at a time
([#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248); the rule is in
[asset-prompts-3d.md](../../../asset-prompts-3d.md#the-directorates-lapped-shells--in-development-2268)).
They wear step 1's finish, which is [accepted](../step-1/README.md).

**A software rasteriser drew every frame here** (SwiftShader, the live client). They guide the
work and are not offered for acceptance. The named GPU's frames, a clip and gate 6's timing are
owed on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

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
| Nearest plan | the Dredge | the Treble, 0.71 | the same |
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
the frames and their near-white counts were taken before.

**No other model changed.** `held.mjs` reads the other thirteen part for part as they were.

## What it leaves

- **An angle to look at on the GPU.** From 30° of pitch, abeam to starboard, the hull review counted
  more near-white pixels than today's hull shows, 4,677 to 2,897, nearly all of them under the
  brightest level. From 12° and 18° it counted no more.
- **Thirteen hulls in spheres,** beside one in plates, until #2269, #2270 and #2271.
- **The last two limb pairs stand short of the corners ahead of them,** as in the target, so three
  pairs of the five are clear of the hull by the silhouette law's 4 m.

## Taking the frames

The target's cameras are [capture.mjs](../capture.mjs)'s, with `side` added here: low and square
abeam, where a part that hangs off a hull shows. The whole navy, the clip and the timing are
[step 1's run](../step-1/gpu/run.sh), which takes any two revisions:

```bash
BEFORE=871fc2e33 AFTER=<this step's merge> OUT=.dev-loop/2268/run \
  bash docs/screenshots/issue-2248/step-1/gpu/run.sh
```

Related: [the targets](../README.md) · [step 1](../step-1/README.md) ·
[factions.md](../../../factions.md#the-directorate-overlapping-segments-reaching-forward)
