/**
 * The Blight — the Commune's siege hull, 80 m (docs/units.md, "The siege
 * hulls"; #786, off #540 Phase 4).
 *
 * "The spore, 80 m — a hull that seeds a Deepbloom strain on a structure
 * at 350 m and leaves, and the strain eats 1% of the wall's maximum hull a
 * second for 60 s, 60% of it and never the last, while the wall's own SIG
 * never moves (SIG 10 idle, 20 cruise, and no working figure; no weapon;
 * 340 hull; 60 m/s; 300 nodules and 60 Resonance Crystal). A split seed: a
 * slim grown pod with growth rings, widest a little forward of amidships
 * and never wider at the bow than at the waist, its husk parted at the
 * bow into two rounded lobes that curl outward, and standing in the cleft
 * between them the seeding arm — a short jointed stem folded back on
 * itself with the spore head at its tip, a pale sac under a membrane,
 * reaching no further than the husk's own lips; one spore sac sunk into
 * the back amidships, showing through the shell as a paler dome; leaf
 * trim vanes forward; a muscle-drive fluke astern. The arm does not reach
 * and is not a boom: this hull seeds by coming close and touching, and
 * the plan is a pod with a cleft nose, curved everywhere, not a fork. The
 * model is the hull with its husk open and the arm presented, which is
 * the state it seeds in; under way the lobes close over it and it is a
 * seed again. Nearly black at rest, navigation marks only, the sac's dome
 * unlit; under way a dim vein along the stem. Nothing on it brightens
 * when it seeds — no flare at the arm, no light in the sac, no change on
 * the wall — because the silence is the weapon: every other way of taking
 * a wall down announces itself, and this one is a Refinery whose hull is
 * falling with nothing to hear."
 *
 * Accent: the starboard trim vane, `trim_vane_s` — the larger of the pair.
 *
 * Built to that block and not ported from a binary, as the Weaver, the
 * Glider and the Drifter were (#785, #784, #783): the pod, its rings, the
 * sac, the vanes, the fluke, the vein and the marks are the module's
 * existing vocabulary, and the parted husk and the seeding arm are two
 * builders added to `factions/pelagia.mjs` for it, with `bladder` given a
 * `name` and a `z` so the sac can be the Sower's orb in another finish
 * off the keel line. Built in its state, as docs/models-plan.md §3.5 says
 * a stated hull is: the husk open, the arm presented. Metre-true at 80
 * with no root scale — the starboard lobe's tip is the bow at x 40 and
 * the fluke's bevel the stern at −40, and `metreTrue` returns 1. Port is
 * −z (#642); every part that has a side is placed at its own signed z,
 * one at a time, never through `bothSides` (§3.6), except the two vanes,
 * which `finPair` builds a side at a time from one station since #2067;
 * the two lobes are a pair only because the block counts two, and each is
 * its own lathe at its own z, curl and roll, as the Weaver's beads are
 * each leaned their own way.
 *
 * What the script decided that the block does not say — the block stands
 * unamended, because none of these departs from it:
 *
 * - **How a husk parts.** A lathe cannot be split, so the lobes are two
 *   lathes laid beside a nose that closes blunt between them
 *   (`huskLobes`): the body's own profile draws in from 5.1 m at x 20 to
 *   4.0 at 27 and shuts at 30.8, inside the cleft, and each lobe is lathed
 *   on ten facets with its aft station at x 21 buried in the body
 *   (r 1.1 against the body's 5.03 there), its skin clearing the body's
 *   at x 24.4, fullest at x 30 — 4.8 m across and 4.1 tall to starboard,
 *   4.6 by 3.9 to port, squashed 0.85 — and closing to a blunt tip at 40
 *   and 39.4. Their axes lie at z ±2.75 and −2.7, and from x 27 each is
 *   curled outboard in the geometry, on a quadratic, by 1.3 and 1.1 m at
 *   the tip (`curlOutboard`): bent, not yawed, because a lathe yawed off
 *   the keel is a splayed tine and a tine is what a fork has. The first
 *   cut was that — r 2.35 lathes over 16 m of cleft, drawn to points —
 *   and the 8 px/m maps read two tines on a pod. The second swelled the
 *   lobes to r 2.6 at ±2.9 while the body drew in to 4.0 under them, and
 *   the nose read as a bulb on a neck. This one holds the outer envelope
 *   on the body's own taper — 5.2 at x 30, 5.46 at 35.5, 4.05 at the
 *   tips, against a 6.8 waist — so the bow is 10.7 m across at its
 *   fullest, 0.78 of the waist, and never wider than it.
 * - **How deep the cleft is.** The lobes' inner faces part where the nose
 *   shuts, at x 31, a metre's slit, and open to 2.4 m at 35.5, 3.9 at 37.5
 *   and 7.9 m between the tips: 9 m deep, 0.11 of the length, where the
 *   hand-drawn outline this model replaces drew 0.18 and the Herald's
 *   mouth is deeper still. The maps show 7 m of it rather than 9, because
 *   the head and its hood lie over the slit from x 30.3 to 33.8 and the
 *   mask does not open until 33.1 — 0.086 of the length in plan.
 *   `outlines.mjs` closes every bow at the mean of the smoothed first
 *   station's extremes, as it does the Herald's, and smoothed that
 *   station reads the outboard of the first two, +0.052 and −0.068. So the
 *   track a scope resolves is a blunt bow closed at one point, −0.008, and
 *   the cleft is the maps' and the conn view's to show.
 * - **Where the arm stands, and how it folds.** The root is a knuckle of
 *   ridge r 1.0 at (28.4, 1.9, 0.3), half-sunk in the nose's crown where
 *   the lobes' inner faces are 4 m apart at that height; the first stem,
 *   five-sided and r 0.55 to 0.42, rises 7.3 m forward to an elbow orb of
 *   r 0.85 at (35.2, 4.4, −0.15); the second, r 0.42 to 0.32, folds 3.3 m
 *   back to a wrist at (32.6, 6.3, 0.4), and the head sits there: a sac
 *   of r 1.7 in the `spore_pod` finish, 3.4 m across, under a membrane hood
 *   of r 1.94 covering its crown and its back through 198° and open
 *   forward and below, pitched 0.3 rad nose-up so the sac presents forward
 *   and up (`seedingArm`). The elbow's front at x 36.05 is the arm's
 *   foremost point, 4 m inside the lips at 40; the head lies in the
 *   cleft's after half, over the slit. "Presented" is why it stands: the
 *   hood's top at 8.37 m is the hull's highest point, 3.5 m above the
 *   pod's 4.90, and in plan the head is a pale dot between the lobes'
 *   shoulders with the elbow's dark orb ahead of it.
 * - **What a sunk sac is.** The Sower's `bladder` orb in `spore_pod`
 *   rather than chitin, r 3.9 and squashed 0.6 — 7.8 m across, 4.7 tall —
 *   centred at (−2, 3.4, 0.6) so its crown at 5.74 rides 1.1 m proud of
 *   the body's at 4.6: it shows through the top flat within a 6.7 m cap
 *   and further down the shoulders, which the maps read as a 7 by 7.5 m
 *   pale oval. Six tenths to starboard, as the Chorister's is off its
 *   centreline. No ring — a ridge lathed round a dome this deep in the
 *   body would crest above the dome — and no lamp (§3.2 rule 4).
 * - **The vein, dark, from the arm to the sac.** "Under way a dim vein
 *   along the stem" is a later band, so it is built and clad in
 *   `bio_vein_unlit` (§3.2 rule 2; the Weaver's stem vein and the
 *   Glider's tail veins are the precedent). The stem it lies along is the
 *   hull's, not the arm's, though the block calls the arm "a short
 *   jointed stem" a sentence earlier: the Weaver's block carries the
 *   identical lighting sentence and settles the word for the series —
 *   "the stem is what stays" — and its model runs `stem_vein` down the
 *   seed body from the same station, so the arm carries no vein. One tube
 *   of r 0.16 swept along
 *   the crown from the root knuckle's aft edge at x 27.4 to the dome's
 *   forward rim at 3.4, humping over the rings at 20 and 13, and lying
 *   0.25–0.75 m to port of the crown line — the seeding organ's one
 *   vascular line, root to sac. It stops at the dome, where it would be
 *   inside it, and it leaves the crown line to the bow mark.
 * - **Two marks.** The band table's floor row and the block's plural: one
 *   on the crown at x 17.5, between the two forward rings, 0.3 m to
 *   starboard; one on the fluke's top face at x −35, 0.6 to port, so the
 *   tail says which way the hull is facing. Both at strength 1, as the
 *   Weaver's, the Glider's and the Drifter's — and nothing else on the
 *   hull is lit: the sac, the head and the hood carry no lamp, the vein
 *   is clad.
 * - **One pair of vanes at one station, starboard the larger.** "Leaf trim
 *   vanes forward" was two vanes that were not a pair until #2067, rooted
 *   along their chords under the waist at x 17 and 16, and the silhouette
 *   law's measure read the body's outline between them and the waist as a
 *   notch (docs/factions.md, "The Commune": "paired fins sit at one
 *   station, one a side, and one of the pair is the larger"). They are
 *   `finPair` leaves now, as the Drifter's vanes are: both rooted at x 18,
 *   between the two forward rings, at y −1 and z ±4.3, which is 1.2 m
 *   inside the pod's 5.5 m of radius there, each a leaf on a stalk, dipped
 *   0.1 rad and trailing aft, a pale plate with a veined leaf let into its
 *   top face (#2280). The script refuses the pair unless every vertex of
 *   each plate's two root corners lies 0.2 m or more under the pod's flats
 *   (`leafFin` `rooted`); as built the least is 0.53 to starboard and 0.61
 *   to port in that check's own measure, which divides y by the pod's
 *   squash and so reads a little over the radial depth in metres. From
 *   above, measured from the pod's outline at the root station (z ±5.5) to
 *   the tip: the starboard vane runs 8.9 m, its tip 7.2 m aft and 5.3 m
 *   outboard at (10.8, 10.8), and is 3.9 m across at its fullest; the port
 *   vane is the same leaf at 0.74 of it about its root, 6.4 m to a tip
 *   5.3 m aft and 3.6 m outboard at (12.7, −9.1), and 2.8 m across. Each
 *   leaf bows outboard of its tip, so the plates' boxes end at z +11.39 and
 *   −9.52. Open water stands between each vane and the hull from x 16.5
 *   aft, cut every half metre of station against every other part: 0.3 to
 *   0.9 m wide from x 16.5 to 14.5 and 3.95 m at x 11 to starboard, 0.1 to
 *   0.9 m from 16.5 to 14.5 and 2.2 m at x 13 to port. At x 17 and forward
 *   of it the stalk and the blade's root lie over the pod. Neither meets a
 *   ring: the ring at x 20 ends at 19.13 and the plates at 18.64 and 18.48,
 *   and the vanes pass 1.1 m and more outboard of the ring at x 13.
 * - **Four rings, none over the sac.** At x 20, 13, −9 and −17, each a
 *   0.75 m ridge cresting 0.5 m proud of the skin and leaned its own way:
 *   the forward pair either side of the bow mark and of the vanes' root
 *   station, the after pair on the long taper astern. None between 5 and
 *   −8, where a ring would run through the dome.
 * - **The fluke, off the peduncle.** One paddle at y 0, from x −30 inside
 *   the body's tail (r 0.8 at −31) to the stern, 10.3 m across at −36 and
 *   10 long, its port lobe the shorter and both drawn round on fourteen
 *   corners. It roots on the body as the Drifter's does; there is no
 *   knuckle, because nothing leaves this hull astern.
 * - **How slim the pod is.** 13.6 m across at x 6 and 9.8 tall — 0.17 of
 *   the length, slimmer than the Drifter and the Spinner — and
 *   drawn out 37 m astern of the waist against 25 forward of it, so the
 *   swelling favours the bow as the block says without the bow being it.
 *
 * The light, measured on 11 December 2026, after #2067's last change to
 * the geometry: nav_bow shows 0.5 m² from above and nav_tail 0.75, which
 * the export prints as 1.3 m² facing up, nothing hidden. The bake at
 * E(10) = 0.92 reads raw E 1.02 → calibrated 0.92 at a gain of ×0.899,
 * over a mask of 13,532 px at 4 px a metre: 58× above the ×1/64 floor
 * docs/models-plan.md §3.2 warns the quiet end about and 71× under the
 * ×64 ceiling, with no lamp but the two marks. Before #2067 the same bake
 * read raw E 1.10 at ×0.835 over 13,176 px: the lamps are untouched, the
 * plan is 2.7 % larger, and the map is centred on a wider box, so the two
 * marks land elsewhere on the pixel grid. 23 parts, 2,734 triangles; by
 * its vertices the model spans x ±40, y −4.90..8.37 and z −9.52..11.39.
 * The pod is 13.6 m across; the 20.9 m beam is the two vanes' outer
 * margins, and the 13.3 m of height is the hood over the head against the
 * keel under the waist. (The export prints y to 8.6: its box takes each
 * node's own box turned, and the hood is turned.)
 *
 * FACETS (#919). The Commune's rule is one facet edge of 1.5 m
 * (docs/asset-prompts-3d.md Block 2c; pelagia.mjs `cut`), asked in metres,
 * and the pass re-cut what was off it: the pod to sixteen at 6.7 m of
 * radius, where it was fourteen, and its four rings to sixteen at
 * 4.9–6.7 m, where they were fourteen; the two husk lobes to ten at
 * 2.3–2.4 m, where they were twelve; on the arm, the root and elbow
 * knuckles to five by three, where they were ten by six, both stems to
 * five, where they were seven, the head to seven by four at 1.7 m, where
 * it was twelve by six, and the hood over it to four by two — the rule's
 * share of its 198° and 108°, under three's floor of three round and two
 * down, so the floor — where it was twelve by six. The spore sac was
 * sixteen by eight and stays so; the vein stays five, the floor. 20 parts
 * and 2,468 triangles became 20 and 2,114; #2067's two vanes and their two
 * midribs made it 22 and 2,658, and with a leaf let into each vane and the
 * fluke in the midribs' place (#2280) it is 23 and 2,734.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs blight` read the baked
 * map on 11 December 2026: mirror 0.93; no waist, where the two unpaired
 * vanes read one of 11 %; a forked reach of 7 % of the length, which is
 * the cleft; nearest plan the Commune's Corvette, its nearest kin, and the
 * nearest of another navy's the Consortium's Light Scout. The command
 * reads the nearest plan live. The outline `outlines.mjs` cuts from this
 * model (hullOutlines.generated.ts) is nineteen points about the box's
 * middle, which the larger vane puts 0.9 m to starboard of the keel: the
 * vanes at +0.13 and −0.13, the pod to +0.071 and −0.094, the fluke at
 * +0.058 and −0.074, and the bow closed at one point, −0.008, as
 * `outlines.mjs` closes every bow at the mean of the smoothed first
 * station's extremes: the outboard of the first two stations a side,
 * +0.052 and −0.068 (+0.044 until #2136 gave port's end the outboard of
 * its two, as starboard's had).
 */
import { THREE, exportGlb, metreTrue } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (HULL_LENGTH_M, silhouettes.ts); the file is drawn to it. */
const L = 80;
const BOW = L / 2;
const STERN = -L / 2;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const spore = pelagia.ink.sporePod();
const veinUnlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_blight';

const SQUASH = 0.72;

/**
 * The pod's stations, [x, r] in metres: a seed, widest at x 6 — a little
 * forward of amidships — at 13.6 m across and 9.8 m tall, drawn out long
 * astern to the peduncle the fluke grows from, and closed blunt at x 30.8
 * inside the cleft, where the husk's two lobes have already taken over
 * the skin.
 */
const PROFILE = [
  [-31, 0.8],
  [-28, 1.7],
  [-24, 2.9],
  [-18, 4.3],
  [-11, 5.6],
  [-4, 6.4],
  [2, 6.75],
  [6, 6.8],
  [11, 6.55],
  [16, 5.9],
  [20, 5.1],
  [24, 4.8],
  [27, 4.0],
  [29, 2.7],
  [30.3, 1.3],
  [30.8, 0.12],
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
/** The pod's count under the rule, as squashed: what the crown's flat is cut on. */
const FACETS = cut.lathe(PROFILE, PRESSED);
const FLAT = Math.cos(Math.PI / FACETS);
/** The crown's height at `x`: the squashed radius, on the flat the loft turns up. */
const crownAt = (x) => rAt(x) * SQUASH * FLAT;

/** Where the rings sit, and how far proud of the skin their crests ride. */
const RING_X = [20, 13, -9, -17];
const RING_TUBE = 0.75;
const RING_SINK = 0.25;
/** A ring's own count under the rule — a ridge of this crown, as squashed — and the flat it turns up. */
const ringFlatAt = (x) => {
  const crown = rAt(x) - RING_SINK + RING_TUBE;
  const profile = [
    [-RING_TUBE, crown - 0.75],
    [0, crown],
    [RING_TUBE, crown - 0.75],
  ];
  return Math.cos(Math.PI / cut.lathe(profile, PRESSED));
};
const ringCrestAt = (x) => (rAt(x) - RING_SINK + RING_TUBE) * SQUASH * ringFlatAt(x);

pelagia.podBody(root, chitin, { squash: SQUASH, profile: PROFILE, cut });
pelagia.growthRings(root, ridge, {
  stations: RING_X.map((x) => [x, rAt(x) - RING_SINK]),
  squash: SQUASH,
  tube: RING_TUBE,
  wobble: 0.06,
  ring: { rise: 0.75 },
  cut,
});

// The husk, parted: two lobes, one a side, each its own size and curl.
pelagia.huskLobes(root, chitin, {
  cut,
  lobes: [
    {
      side: 's',
      z: 2.75,
      profile: [
        [21, 1.1],
        [24, 1.95],
        [27, 2.3],
        [30, 2.4],
        [33, 2.35],
        [35.5, 2.15],
        [37.5, 1.75],
        [39.1, 1.2],
        [39.7, 0.7],
        [BOW, 0.001],
      ],
      from: 27,
      curl: 1.3,
      roll: 0.07,
    },
    {
      side: 'p',
      z: -2.7,
      profile: [
        [21, 1.05],
        [24, 1.85],
        [27, 2.2],
        [30, 2.3],
        [32.5, 2.25],
        [35, 2.05],
        [37, 1.65],
        [38.6, 1.1],
        [39.2, 0.65],
        [39.4, 0.001],
      ],
      from: 27,
      curl: 1.1,
      roll: -0.09,
    },
  ],
});

// The spore sac, sunk into the back amidships: a paler dome, no ring, no lamp.
pelagia.bladder(
  root,
  { chitin: spore, ridge },
  {
    name: 'spore_sac',
    x: -2,
    y: 3.4,
    z: 0.6,
    r: 3.9,
    squash: 0.6,
    cut,
  }
);

// "Leaf trim vanes forward": one pair of leaves at one station, each on a
// narrow stalk and trailing aft, starboard the larger (the header's accent).
const VANE = { x: 18, y: -1, in: 1.2, t: 0.3, bevel: 0.12, ratio: 0.74 };
/** How far under the pod's skin a point lies, taken off its flats: never over. */
const underSkin = (x, y, z) => rAt(x) * FLAT - Math.hypot(y / SQUASH, z);
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'trim_vane',
    larger: 's',
    ratio: VANE.ratio,
    root: [VANE.x, VANE.y, rAt(VANE.x) - VANE.in],
    tip: [10.8, 10.9],
    width: 3.6,
    at: 0.45,
    sweep: 0.3,
    stalk: { width: 1.3, length: 0.28 },
    t: VANE.t,
    bevel: VANE.bevel,
    dip: 0.1,
    rooted: { inside: underSkin, by: 0.2 },
    cut,
  }
);

// The muscle-drive fluke, one paddle off the peduncle, its port lobe the shorter.
const BEVEL = 0.2;
pelagia.driveFluke(
  root,
  { membrane, ridge },
  {
    y: 0,
    t: 0.4,
    bevel: BEVEL,
    outline: [
      [-30, 1.2],
      [-31.6, 2.6],
      [-33.4, 4.3],
      [-35.5, 5.4],
      [-37.6, 5.4],
      [-39.1, 3.8],
      [STERN + BEVEL, 1.8],
      [STERN + BEVEL, -1.4],
      [-39.0, -3.3],
      [-37.2, -4.8],
      [-35.2, -4.9],
      [-33.4, -4.0],
      [-31.6, -2.4],
      [-30, -1.0],
    ],
  }
);

// The seeding arm, standing in the cleft and presented.
pelagia.seedingArm(
  root,
  { ridge, chitin, sac: spore, membrane },
  {
    cut,
    joints: [
      [28.4, 1.9, 0.3],
      [35.2, 4.4, -0.15],
      [32.6, 6.3, 0.4],
    ],
    knuckles: [
      { r: 1.0, squash: 0.85 },
      { r: 0.85, squash: 0.9 },
    ],
    stems: [{ r: [0.55, 0.42] }, { r: [0.42, 0.32] }],
    head: { at: [32.0, 6.7, 0.5], r: 1.7, squash: 0.85 },
    hood: { at: [31.85, 6.8, 0.5], grow: 1.14, pitch: 0.3, roll: 0.08 },
  }
);

// The stem vein, dark: under way only, so clad in the vein's unlit finish.
const VEIN_R = 0.16;
const VEIN_SINK = 0.05;
const veinY = (x) => (RING_X.includes(x) ? ringCrestAt(x) : crownAt(x)) + VEIN_R - VEIN_SINK;
pelagia.sweptVein(root, veinUnlit, {
  name: 'stem_vein',
  through: [
    [27.4, -0.25],
    [25.5, -0.3],
    [23, -0.35],
    [21, -0.4],
    [20, -0.45],
    [19, -0.5],
    [17.5, -0.65],
    [15.5, -0.75],
    [14, -0.72],
    [13, -0.7],
    [12, -0.66],
    [10, -0.6],
    [7, -0.55],
    [5, -0.6],
    [3.4, -0.7],
  ].map(([x, z]) => [x, veinY(x), z]),
  steps: 48,
  r: VEIN_R,
  cut,
});

// "Nearly black at rest, navigation marks only": two marks.
pelagia.navMarks(root, light, {
  marks: [
    ['nav_bow', 17.5, crownAt(17.5) + 0.15, 0.3],
    ['nav_tail', -35, 0.2 + BEVEL + 0.2, -0.6],
  ],
  w: 0.8,
  h: 0.4,
  d: 0.6,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'blight-pelagia.glb', { trim: pelagia.TRIM });
