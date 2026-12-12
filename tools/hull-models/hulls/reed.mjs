/**
 * The Reed — the Commune's line hull, 70 m (docs/units.md, "The line hulls,
 * and the anchor"; #787, off #540 Phase 4).
 *
 * "The line hull that wins the fight it chose, 70 m — faster, thinner and
 * quieter than the Corvette it replaces, with the Corvette's gun 130 m
 * shorter, and the fight it loses is any other (SIG 12 idle, 20 cruise at
 * 100 m/s, +25 firing; 50 at 420 m; 340 hull; PR 1, a reed grows in the
 * shallows; 105 nodules). A reed: a slim grown stem, the thinnest gun hull
 * in the roster, with a fine nose, growth rings at two nodes where the stem
 * swells, and a narrow leaf blade off each node swept aft — one to
 * starboard at the forward node, one to port at the after node, alternate
 * as a reed's leaves are, so the plan is not mirrored across its keel and
 * is still balanced. The Corvette's two hardpoints grown into the stem
 * below the nose as a pair of hollow nodes with lips, one a side, the seed
 * torpedoes inside them; a flat forked muscle-drive fluke astern, the drive
 * of a 100 m/s hull. No wing, no bulbs, no sac, no bloom: a reed is hollow,
 * and this stem is tubes and drive and nothing else. Nearly black at rest,
 * navigation marks only; under way a dim vein along the stem from node to
 * node, the leaves unlit; the two lips flare for the instant of a launch
 * and the stem is dark again."
 *
 * Accent: the starboard leaf, `leaf_blade_s` — the larger of the two, off the forward node.
 *
 * Built to that block and not ported from a binary, as the Blight, the
 * Weaver and the Glider were (#786, #785, #784): the nose, the stem and its
 * rings, the leaf, the vein and the marks are the module's existing
 * vocabulary, and `seedNodes` was added to `factions/pelagia.mjs` for the
 * two hardpoints, with `leafWing` given a `name` so a hull whose block says
 * it has no wing does not carry a part called one. The fluke is the
 * module's `driveFluke`, as the Rootstock's is, since #2067: until then
 * the block read "a narrow deep muscle-drive fluke astern" and the hull
 * carried `standingFluke`, a second builder added for it, which the Runner
 * and the Commune's Corvette still call. Metre-true at 70 with no root
 * scale — the nose's apex is the bow at x 35 and the fluke's port lobe the
 * stern at −35, and `metreTrue` returns 1. Port is −z (#642); every part
 * that has a side is placed at its own signed z, one at a time, never
 * through `bothSides` (docs/models-plan.md §3.6). The plan bullet routes
 * the two leaves "through `flank`"; §3.6 is the rule that governs and
 * `flank` is the Z-long ports' pair placement, which an X-long built hull
 * has no use for, so each leaf is placed by the sign of its root's z as the
 * Glider's wing and vane were before #2028 gave it a pair.
 *
 * The silhouette law (docs/factions.md, "The Commune: one smooth body, and
 * what trails from it"; #2067, off #2023). The owner's decision laid the
 * fluke flat and forked, amending the block in that one sentence, and
 * moved the nodes forward, each leaf, ring and vein end with its node. As
 * built they stand at x 16 and −6, where they stood at 13 and −11: the
 * after node is a metre aft of the decision's −5, since at −5 the pinch
 * between the leaves read 44 %, two map pixels of beam from failing the
 * band's 40. The stem is as thin as it was. `plans.mjs` now reads the
 * Rootstock as the nearest plan, where it read a Knights hull; one body
 * waist, the pinch between the two leaves, 49 % deep, where it read 58;
 * and a mirror of 0.33, which a stem hull is exempt
 * from by name.
 *
 * What the script decided that the block does not say:
 *
 * - **How thin a reed is.** 4.96 m across the forward node, 4.60 across the
 *   after one and 2.62 along the bare stem between them — 0.071 and 0.037
 *   of the length. The forward node is a little over the Weaver's thread
 *   between its beads, and under the Weaver's seed body, the Glider's stem
 *   and the Blight's pod. That is the block's
 *   "thinnest gun hull in the roster" measured, and it is measured on the
 *   stem: the 18.4 m of beam the intake reports is the two leaves, which
 *   are membrane. The nodes stand 22 m apart at x 16 and −6, 0.23 and
 *   −0.09 of the length, which is what puts one leaf's root forward of
 *   amidships and the other's aft without either being at an end. The
 *   forward leaf ends at x −5.98, over the after node, where the after
 *   leaf is still inside the node's skin, so the plan pinches over the
 *   after ring, to 5.0 m on the map.
 * - **Two rings, at the nodes and nowhere else.** `stem_ring_0` and `_1`,
 *   the name the Glider's and the Weaver's stems carry, each a ridge on a
 *   0.5 m tube, 1.1 and 1.2 m along the keel, standing 0.34 and 0.29 m
 *   over its node's crown and 0.11 to 0.25 m off its beam, and leaned its
 *   own few degrees off square. None between them and none aft: a ring on
 *   the bare stem would be a third swelling, and the block counts two.
 * - **Which leaf is which, and why they cannot be a pair.** The `leafWing`
 *   the Glider flew until #2028, stalk forward and crown outboard, at `leaf_blade` rather
 *   than `wing` because the block's own "No wing" would otherwise be
 *   contradicted by a part name. Starboard off the forward node, drawn on
 *   a span of 21.5 by 9.2 of chord; port off the after node, 16.5 by 7.6 —
 *   0.43 and 0.46 of chord to span, narrower than that wing on the Glider,
 *   which is what "narrow" buys. As cut they are 22.1 m along the keel by
 *   8.3 across and 17.0 by 6.9. Neither carries a ring across the blade or
 *   a vein along its edge: the rings are the Glider's stiffening for a hull
 *   that coasts on its wing, and the vein is a lamp the block does not give
 *   this hull ("the leaves unlit"). The starboard leaf reaches aft to
 *   x −5.98 and out to z 9.96, the port to x −22.88 and z −8.45 — one leaf
 *   further out, the other further aft, so the two sides balance and
 *   neither is the other's mirror. Each stalk is inside its node's skin, or
 *   the script throws (`inStem`), and each leaf stands off the stem from
 *   4 to 6 m aft of its root to its tip, the water widening to 3.1 m by
 *   the starboard tip and 3.5 by the port.
 * - **What a hollow lipped node is.** `seedNodes`: one lathe a side whose
 *   profile is a closed *wall* rather than a skin — up the outside from a
 *   throat buried in the stem to the mouth, across the rim at one station,
 *   and back aft down the bore — so the node has an inside and the mouth is
 *   a hole. The outside is drawn first because a lathe's faces wind from
 *   its profile's direction and the other order comes out nine tenths
 *   back-facing, which single-sided chitin renders as a gap in a top-down
 *   bake. A ridge lip round each mouth is the block's "with lips"; it
 *   flares for the instant of a launch and therefore carries no lamp
 *   (docs/models-plan.md §3.2 rule 3). Not `seedLauncher`, the Corvette
 *   port's sheath with a row of seeds in it, and not a tube: the block's
 *   closing "tubes and drive" is these two nodes named again, and its own
 *   earlier sentence says what they are.
 * - **Where the hardpoints sit, and how far they stand out.** Under the
 *   nose, whose root is x 28: the starboard mouth at 27.4 and the port at
 *   25.2, 2.2 m apart so the two lips never meet, their axes 0.60 and
 *   0.56 m below the stem's at z 1.22 and −1.14 and each its own size
 *   (lathed at 1.0 and 0.9 m of radius at the mouth and cut to five sides,
 *   1.81 and 1.63 m across). The lips reach z 2.42 and −2.03, inside the
 *   forward node's 2.48, so the bow carries no swelling wider than the
 *   stem's own; inboard each lip's edge, at z 0.25 and −0.04, is inside
 *   the stem's half-beam at its station, 1.03 and 1.15, which is what
 *   "grown into the stem" is. The seeds are lathes of `spore_pod` lying in
 *   the bores with 0.8 and 0.65 m of nose proud of the mouths: at 4 px/m
 *   that is a pale fleck a side and no more, because a bore that opens
 *   forward shows the chart nothing and the conn view's 55° is where a
 *   loaded hardpoint reads. #2067 left the stem forward of x 20.2 as it
 *   was, so neither hardpoint nor the bow mark moved.
 * - **The fluke lies flat, and forks.** `drive_fluke`, one membrane paddle
 *   across the keel on `driveFluke`: 7.2 m long, from its root at x −27.8
 *   to the stern, 8.25 m across, from z −4.62 to 3.62, and 0.8 m through.
 *   The port lobe is the wider and ends on the stern; the starboard lobe
 *   is the shorter, ending 0.27 m forward of it. The notch between them
 *   closes at x −32.98, 2.0 m in from the stern and 0.38 m to starboard of
 *   the keel. At x −28 the paddle is 1.00 m across on a peduncle 1.29 m
 *   wide, and its root is buried: every vertex of the root's two corners
 *   lies under the peduncle's facets, the four on the paddle's two faces
 *   by 0.045 m and the four on its waist by 0.18 to 0.19, or the script throws
 *   under 0.03 (`driveFluke` `rooted`). The faces are 0.50 m across at
 *   the root. They were 0.70 until #2133, and their corners, on the
 *   faces where the skin has fallen away from the crown, stood 5 mm out
 *   of it; the script then asked only about the mid-plane. The stem runs
 *   on into the blade: its crown stands over the paddle's top face for
 *   the first 1.7 m, as a midrib, its last 3 m are under the face, and it
 *   ends 0.5 m forward of the notch. 4.9 m of bare stem lie between the
 *   port leaf's tip and the root. At the chart's floor, 0.52 px a metre,
 *   the fluke is a wedge four pixels across at its widest and its fork
 *   opens at three of eight grid offsets tried: a notch 2 m deep is one
 *   floor pixel.
 * - **The vein, dark, node to node.** "Under way a dim vein along the stem
 *   from node to node" is a later band, so it is built and clad in
 *   `bio_vein_unlit` (docs/models-plan.md §3.2 rule 2; the Weaver's and the
 *   Blight's stem veins are the precedent): one tube of r 0.13 swept from
 *   the forward ring's crest at x 16 to the after ring's at −6, lying
 *   0.15–0.56 m to port of the crown line — the navy's asymmetry in the
 *   dressing, and it leaves the crown line to the bow mark. It stops at the
 *   rings because the block does: node to node is the whole of it.
 * - **Two marks.** The band table's floor row and the block's plural: one
 *   on the crown at x 21, between the forward ring and the nose's root,
 *   0.25 m to starboard; one lying on the fluke's port lobe at x −33.3,
 *   3.0 m to port, its whole footprint on the paddle's top face, so the
 *   tail says which way the hull is facing. 54.3 m apart along the keel
 *   and on opposite sides of it, which is the Lure's rule (#786) with room
 *   to spare. Both at strength 1, as the Weaver's, the Glider's and the
 *   Blight's — and nothing else on the hull is lit: the leaves are
 *   membrane, the lips are a transient, the seeds are cladding, the vein
 *   is clad. The tail mark stood on the crest of the fluke on edge until
 *   #2067; it is the same box at the same station, facing up as it did.
 * - **The nose.** 7 m of five-sided cone at r 1.0, the radius the stem's
 *   lathe ends on at x 28; the cone is not pressed as the stem is, so its
 *   root stands 0.2 m over the stem's crown — far finer than the Weaver's,
 *   a lathed tip that carries its seed body's curve on to the bow, on a
 *   hull of the same length.
 *
 * The light, measured (`lightAudit`, printed on export): nav_bow 0.75 m²,
 * nav_tail 0.75 — 1.5 m² facing up, nothing hidden, on a plan of 408 m²
 * by glb.mjs `topDown`. The
 * bake at E(12) = 1.06 reads raw E 2.59 → calibrated 1.06 at a gain of
 * ×0.408: 26× above the ×1/64 floor docs/models-plan.md §3.2 warns the
 * quiet end about and 157× under the ×64 ceiling, with no lamp but the two
 * marks. Before #2067 the same bake read raw E 2.85 at ×0.372 on a 388 m²
 * plan. E is per pixel of plan, and the flat fluke shows 31 m² from above
 * where the one on edge showed 13, which is about half the fall: the
 * bake's mask grew 4.9 %, from 6,571 to 6,890 px. The rest is the tail
 * mark, which lights 15 map pixels at its new seat where it lit 16.
 * 16 parts, 2,058 triangles, six materials, bounds by the vertices x ±35,
 * y −2.2..2.3, z −8.4..10.0; the 18.4 m of beam is the two leaves and the
 * 4.5 m of height is the forward ring, with the vein over its crest.
 *
 * FACETS (#919). The Commune's rule is one facet edge of 1.5 m
 * (docs/asset-prompts-3d.md Block 2c; pelagia.mjs `cut`), asked in metres,
 * and the pass re-cut what was off it: the nose to five at 1.0 m of
 * radius, where it was six; the stem to ten at 2.5 m, where it was twelve;
 * its two rings to twelve and eleven at 2.8 and 2.6 m, where both were
 * twelve; the two hardpoints' nodes, lips and seeds to five at 0.5–1.2 m,
 * where they were ten, ten and eight; the vein stays five, the floor. 16
 * parts and 2,448 triangles became 16 and 2,046; #2067's 2,058 are one
 * more station on the stem, 20 triangles, and a fluke of sixteen points
 * where it had seventeen, 8 fewer.
 *
 * TRIM (#1110). The first Commune hull laid out on the navy's trim sheet:
 * `exportGlb`'s `trim` takes the Commune's grown skin (factions/pelagia.mjs
 * `TRIM`, the `grown` pattern) and trim.mjs lays every part's UV0 in
 * metres before the export. The stem, its two rings, the nose, the nodes
 * and their lips and seeds unroll — v along each one's axis, so the
 * sheet's lines are rings round them, and each at one plate of the
 * sheet's 16 m, half a wrap, which the pattern closes on itself since
 * everything on it that varies along u repeats a plate (the review found
 * the first draw's fields, a wrap long, meeting half out of phase down the
 * port beam) — the two leaves lie flat with their lines along the span,
 * the fluke flat with its lines across the keel, lobe to lobe, since its
 * 8.25 m across is the longer of its extents against 7.2 along x, and the
 * vein, a `TubeGeometry` that trim.mjs does not count as round, is laid
 * flat too, 400 of the flat faces, and left bare: 1,141 faces flat and 917
 * unrolled, 1,578 on the one-strake band, none on two or four and 480 on
 * eight, which is the stem's 60.5 m (`PROFILE`, x −32.5 to 28) at 7.56 m a
 * strake and 1.89 m an increment.
 * 261 vertices split, no vertex moved, and four materials tagged —
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, `spore_pod` — with
 * `bio_vein_unlit` laid out and left bare, since the table's `untagged`
 * names it: the vein is a lamp's base worn dark, not skin. The marks are
 * lamps and never tagged. As #1110 landed it the file went from 122,148 to
 * 132,652 bytes, the split vertices and the glTF JSON naming them and the
 * tags, with its parts, triangles, bounds and outline what they had been.
 * #2067 found it at 127,580 bytes, laying 1,149 faces flat and 897
 * unrolled and splitting 260 vertices, with 90 faces on the two-strake
 * band, all of them the fluke's, on edge and 10.9 m across its strakes;
 * with the fluke flat the file is 127,348 bytes. The two rings
 * above stay the hull's only geometry rings; the sheet's checks, a dark
 * 0.5 m line about one increment in four, read between the nodes as growth
 * marks on the stem's skin, the owner's call so the sheet reads at the
 * conn view, and add no part.
 *
 * The outline is cut from the GLB (`tools/hull-maps/outlines.mjs`,
 * hullOutlines.generated.ts), nineteen vertices where the fluke on edge
 * left fifteen. It reads the starboard leaf at +0.131 at x −0.025 and the
 * port at −0.131 at −0.262 — the two extremes equal because `outlines.mjs`
 * centres on the bounding box as the bake does, which puts the keel at
 * −0.011 — the stem between +0.026 and −0.045, the starboard hardpoint as
 * the one vertex at x 0.388, and the fluke astern as a fan to +0.040 and
 * −0.076 with no vertex in its notch.
 */
import { THREE, exportGlb, metreTrue } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (HULL_LENGTH_M, silhouettes.ts); the file is drawn to it. */
const L = 70;
const BOW = L / 2;
const STERN = -L / 2;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const spore = pelagia.ink.sporePod();
const veinUnlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_reed';

const SQUASH = 0.78;

/**
 * The stem's stations, [x, r] in metres: a reed. 2.6 m across between the
 * nodes and 4.96 at the forward one — 0.071 of the length at its fullest,
 * a little over the Weaver's thread between its beads and under its seed
 * body, the Glider's stem and the Blight's pod. Open at the nose root,
 * where the cone covers it, and drawn out to the peduncle the fluke
 * roots on. The station at 20.2 lies on the line the stem ran from 19 to
 * 22 before #2067 moved the forward node, so the stem from there to the
 * nose, and what is mounted on it, is as it was.
 */
const PROFILE = [
  [-32.5, 0.3],
  [-30, 0.5],
  [-27, 0.72],
  [-23, 1.0],
  [-19, 1.12],
  [-15, 1.25],
  [-11.5, 1.4],
  [-9, 1.72],
  [-7, 2.14],
  [-6, 2.3],
  [-5, 2.18],
  [-3, 1.7],
  [0, 1.42],
  [5, 1.31],
  [8, 1.36],
  [10, 1.52],
  [13, 1.92],
  [15, 2.34],
  [16, 2.48],
  [17, 2.36],
  [18.5, 1.9],
  [20.2, 1.508],
  [22, 1.34],
  [25, 1.16],
  [28, 1.0],
];

const rAt = (x) => {
  for (let i = 1; i < PROFILE.length; i++) {
    const [x0, r0] = PROFILE[i - 1];
    const [x1, r1] = PROFILE[i];
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
  }
  return PROFILE[PROFILE.length - 1][1];
};
// The Commune's facet rule, a chord of 1.5 m (docs/asset-prompts-3d.md Block
// 2c; pelagia.mjs `cut`, #919), asked in metres since the file is drawn in them.
const cut = pelagia.cut();
const PRESSED = { scale: [1, SQUASH, 1] };
/** The stem's count under the rule, as squashed: what the crown's flat is cut on. */
const FACETS = cut.lathe(PROFILE, PRESSED);
const FLAT = Math.cos(Math.PI / FACETS);
/** The crown's height at `x`: the squashed radius, on the flat the loft turns up. */
const crownAt = (x) => rAt(x) * SQUASH * FLAT;
/**
 * Whether a point is inside the stem's skin at its station: inside the
 * ellipse the squashed section's flats are tangent to, so inside the facets
 * wherever round the section it lies. What a leaf's stalk is held to,
 * since a mount that stands out of its host floats; the fluke's root
 * answers to `underStem` below.
 */
const inStem = (x, y, z) => Math.hypot(z / rAt(x), y / (rAt(x) * SQUASH)) < FLAT;
/**
 * How far under the stem's facets a point lies, in metres across its
 * station and negative outside them: the least of its distances inside
 * the section's flats, the section being the polygon `loft` cuts, a
 * vertex on the beam, pressed to `SQUASH`. `inStem`'s ellipse cannot say
 * by how much, and a margin wants a length.
 */
const underStem = (x, y, z) => {
  const r = rAt(x);
  const corner = (k) => {
    const a = (2 * Math.PI * k) / FACETS;
    return [r * Math.cos(a), r * SQUASH * Math.sin(a)];
  };
  let least = Infinity;
  for (let k = 0; k < FACETS; k++) {
    const [z0, y0] = corner(k);
    const [z1, y1] = corner(k + 1);
    const [ez, ey] = [z1 - z0, y1 - y0];
    least = Math.min(least, ((y - y0) * ez - (z - z0) * ey) / Math.hypot(ez, ey));
  }
  return least;
};

/** The two nodes: where the stem swells, where a leaf springs, where the vein ends. */
const FORE_NODE = 16;
const AFT_NODE = -6;
const RING_TUBE = 0.5;
const RING_SINK = 0.18;
/**
 * A ring's own count under the rule — a ridge of this crown, as squashed —
 * and the flat it turns up.
 */
const ringFlatAt = (x) => {
  const crown = rAt(x) - RING_SINK + RING_TUBE;
  const profile = [
    [-RING_TUBE, crown - 0.5],
    [0, crown],
    [RING_TUBE, crown - 0.5],
  ];
  return Math.cos(Math.PI / cut.lathe(profile, PRESSED));
};
const ringCrestAt = (x) => (rAt(x) - RING_SINK + RING_TUBE) * SQUASH * ringFlatAt(x);

pelagia.nose(root, ridge, { tip: BOW, r: 1.0, length: 7, cut });
pelagia.stem(root, { chitin, ridge }, { profile: PROFILE, squash: SQUASH, cut });
pelagia.growthRings(root, ridge, {
  name: 'stem_ring',
  stations: [FORE_NODE, AFT_NODE].map((x) => [x, rAt(x) - RING_SINK]),
  squash: SQUASH,
  tube: RING_TUBE,
  wobble: 0.06,
  ring: { rise: 0.5 },
  cut,
});

// The two hardpoints, grown into the stem below the nose: a hollow lipped
// node a side with a seed torpedo in it, each its own size.
pelagia.seedNodes(
  root,
  { chitin, ridge, seed: spore },
  {
    cut,
    nodes: [
      {
        side: 's',
        at: [27.4, -0.6, 1.22],
        squash: 0.85,
        profile: [
          [-5.4, 0.3],
          [-4.1, 0.6],
          [-2.5, 0.86],
          [-1.1, 0.95],
          [0, 1.0],
          [0, 0.72],
          [-0.9, 0.7],
          [-2.4, 0.61],
          [-3.9, 0.42],
          [-4.9, 0.18],
        ],
        lip: { tube: 0.2, rise: 0.2, halfWidth: 0.28 },
        seed: {
          proud: 0.8,
          squash: 0.9,
          profile: [
            [-1.8, 0.04],
            [-1.4, 0.27],
            [-0.85, 0.46],
            [-0.2, 0.55],
            [0.45, 0.53],
            [1.0, 0.39],
            [1.5, 0.19],
            [1.8, 0.02],
          ],
        },
      },
      {
        side: 'p',
        at: [25.2, -0.56, -1.14],
        squash: 0.82,
        profile: [
          [-5.0, 0.28],
          [-3.8, 0.55],
          [-2.3, 0.78],
          [-1.0, 0.86],
          [0, 0.9],
          [0, 0.65],
          [-0.85, 0.63],
          [-2.2, 0.55],
          [-3.6, 0.38],
          [-4.6, 0.16],
        ],
        lip: { tube: 0.2, rise: 0.2, halfWidth: 0.26 },
        seed: {
          proud: 0.65,
          squash: 0.88,
          profile: [
            [-1.6, 0.04],
            [-1.25, 0.24],
            [-0.75, 0.41],
            [-0.2, 0.48],
            [0.4, 0.46],
            [0.9, 0.34],
            [1.3, 0.17],
            [1.6, 0.02],
          ],
        },
      },
    ],
  }
);

// One leaf blade off each node, swept aft and alternate: starboard at the
// forward node, port at the after one. Neither carries a ring or a vein —
// "the leaves unlit" — and the two are not a pair.
const LEAF_ROOT_S = [FORE_NODE, -0.35, 1.85];
const LEAF_ROOT_P = [AFT_NODE, -0.2, -1.75];
for (const [side, at] of [
  ['s', LEAF_ROOT_S],
  ['p', LEAF_ROOT_P],
])
  if (!inStem(...at))
    throw new Error(`leaf_blade_${side}: its stalk at ${at.join(', ')} is outside its node's skin`);
pelagia.leafWing(
  root,
  { membrane, ridge },
  {
    name: 'leaf_blade',
    side: 's',
    cut,
    root: LEAF_ROOT_S,
    span: 21.5,
    depth: 9.2,
    t: 0.34,
    bevel: 0.12,
  }
);
pelagia.leafWing(
  root,
  { membrane, ridge },
  {
    name: 'leaf_blade',
    side: 'p',
    cut,
    root: LEAF_ROOT_P,
    span: 16.5,
    depth: 7.6,
    t: 0.3,
    bevel: 0.1,
  }
);

// The muscle-drive fluke, flat and forked: one paddle lying across the
// keel off the peduncle, its notch off the keel line to starboard and its
// starboard lobe the shorter. The port lobe's tip is a constant-x edge a
// bevel short of the stern, so the miter carries exactly the bevel aft and
// the stern is -35.000.
const BEVEL = 0.2;
const FLUKE_T = 0.4;
const FLUKE = [
  [-28.0, 0.25],
  [-29.6, 1.3],
  [-31.3, 2.35],
  [-33.0, 3.15],
  [-34.2, 3.4],
  [-34.5, 2.9],
  [-33.9, 1.6],
  [-32.7, 0.4],
  [-33.9, -1.1],
  [STERN + BEVEL, -2.7],
  [STERN + BEVEL, -4.0],
  [-34.0, -4.4],
  [-32.2, -3.5],
  [-30.4, -2.3],
  [-29.2, -1.3],
  [-28.0, -0.25],
];
// Mounted, not bolted on: every vertex of the root's two corners, on both
// faces and on the waist the bevel carries out, lies `ROOT_UNDER` or more
// under the peduncle's skin, or the script throws (`driveFluke` `rooted`).
// The faces' corners are the ones to ask: the skin is lowest over them.
const ROOT_UNDER = 0.03;
pelagia.driveFluke(root, membrane, {
  y: 0,
  t: FLUKE_T,
  bevel: BEVEL,
  outline: FLUKE,
  rooted: { inside: underStem, by: ROOT_UNDER },
});

// The node-to-node vein, dark: under way only, so clad in the vein's unlit
// finish. It runs crest to crest and leaves the crown line to the bow mark.
const VEIN_R = 0.13;
const VEIN_SINK = 0.05;
const veinY = (x) =>
  (x === FORE_NODE || x === AFT_NODE ? ringCrestAt(x) : crownAt(x)) + VEIN_R - VEIN_SINK;
pelagia.sweptVein(root, veinUnlit, {
  name: 'stem_vein',
  through: [
    [FORE_NODE, -0.3],
    [14, -0.38],
    [11, -0.45],
    [7.5, -0.42],
    [4, -0.34],
    [0, -0.28],
    [-2.5, -0.34],
    [-4.5, -0.4],
    [AFT_NODE, -0.45],
  ].map(([x, z]) => [x, veinY(x), z]),
  steps: 40,
  r: VEIN_R,
  cut,
});

// "Nearly black at rest, navigation marks only": two marks, the tail's lying
// on the fluke's top face, which is the paddle's outline as drawn, since
// `plan` bevels outward from it.
const MARK_H = 0.4;
pelagia.navMarks(root, light, {
  marks: [
    ['nav_bow', 21, crownAt(21) + 0.15, 0.25],
    ['nav_tail', -33.3, FLUKE_T / 2 + BEVEL + MARK_H / 2, -3.0],
  ],
  w: 0.9,
  h: MARK_H,
  d: 0.7,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'reed-pelagia.glb', { trim: pelagia.TRIM });
