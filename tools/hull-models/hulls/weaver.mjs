/**
 * The Weaver — the Commune's decoy-layer, 70 m (docs/units.md, "The
 * ordnance hulls"; #785, off #540 Phase 4).
 *
 * "The lie, 70 m — three noisemakers in a magazine, laid on the move ahead
 * of an approach, and no weapon on the hull itself (SIG 12 idle, 22
 * cruise; each laid decoy 45 for 25 s, astern of it; no weapon; 320 hull;
 * 75 m/s). A grown stem with three decoy pods strung along it like seeds on
 * a stalk: a fine nose, a slim seed body with growth rings, then three
 * bulbs in a row down the aft two thirds, each a smooth bladder the same
 * size as the one before it, so the plan is a beaded thread and the beads
 * are the count; the aftmost sits at an open lay port in the tail, a
 * muscle-drive fluke behind it, a pair of leaf trim vanes forward. The
 * pods are not the Spinner's sacs and not tubes: each is a whole bladder
 * that leaves the hull, and the stem is what stays. Nearly black at rest,
 * navigation marks only; under way a dim vein along the stem, and the pods
 * dark, because a decoy is dark until it is laid and loud after — the
 * light this hull makes is behind it in the water, never on it."
 *
 * Accent: the starboard trim vane, `trim_vane_s` — the larger of the pair.
 *
 * Built to that block and not ported from a binary, as the Drifter and
 * the Glider were (#783, #784): the nose, the stem and its rings, the
 * vanes, the fluke, the vein and the marks are the module's existing
 * vocabulary, and the beads and the lay port are two builders added to
 * `factions/pelagia.mjs` for it, with the Glider's tail knuckle lifted
 * out of `foldedTail` into a builder of its own so the fluke here can
 * hinge on the same orb. Metre-true at 70 with no root scale — the nose's
 * apex is the bow at x 35 and the fluke's bevel the stern at −35, and
 * `metreTrue` returns 1. Port is −z (#642); every part that has a side is
 * placed at its own signed z, one at a time, never through `bothSides`
 * (docs/models-plan.md §3.6), except the two vanes, which `finPair`
 * builds a side at a time from one station since #2067.
 *
 * What the script decided that the block does not say — the block stands
 * unamended, because none of these departs from it:
 *
 * - **The beads are on the thread, not beside it.** "Strung along it like
 *   seeds on a stalk", "a beaded thread": each pod is centred on the
 *   stem's axis so the stem runs through it, and a bead leaves the way a
 *   bead leaves a thread, off its open end astern. That is the difference
 *   from `mineSacs`, which grow on a flank and stay there. Three of one
 *   size — r 5.4, 10.8 m across and 7.8 tall, 0.154 of the length — at x
 *   6.5, −8 and −22, so the run begins at 0.17 L, the block's aft two
 *   thirds, and the waist of bare stem between beads is 3.1–3.7 m: at the
 *   chart's 4 px/m that is 13 px of thread between 43 px beads. One size
 *   is the block's own rule, and `decoyPods` says why the navy's refusal
 *   of a matched pair is set aside for a magazine; what stays grown is
 *   that each is rolled and pitched its own three degrees off square.
 * - **What an open lay port is.** The stem's own skin flared open astern
 *   (`layPort`): a cup of chitin from the throat at x −16.5, where the
 *   stem's lathe ends at 4.4 m across, out to a mouth 11.9 m across at
 *   −24.5, a ridge lip round the mouth, and the membrane that sheathed the
 *   last bead peeled back off the rim in three sepals — at 50°, 145° and
 *   265° round from starboard, 3.4, 2.7 and 3.1 m long, none a pair and
 *   none at the crown. The third bead sits in the cup with its equator
 *   2.5 m inside the mouth and a quarter of it proud in the water, the cup's wall 0.3 m
 *   clear of it at every station, because both are polygons of sixteen
 *   facets and a vertex of one would show through a flat of the other at
 *   less. In plan the cup and the cap it holds are 10.9 m
 *   long by 11.9 wide — bead-sized — which is what keeps the count three.
 * - **Where the fluke hangs.** The block puts the fluke behind the port; a
 *   bead leaves aft, so the water astern of the mouth has to stay clear,
 *   and the drive cannot root on the body as the Drifter's does. It hinges
 *   on a knuckle under the lip (`tailKnuckle`, the Glider's) and its
 *   paddle lies 5.4 m under the axis: a neck 3 m wide running aft past the
 *   third bead's pole at −27.4, then a blade 8.3 m across and 5 m long,
 *   wider than long as a fluke is, its port lobe the shorter. The neck is
 *   the point: the first draft put the blade's leading edge at the bead's
 *   pole, and from throat to stern the tail read as one 18 m mass, four
 *   beads or three and a half. With a waist between the third bead and
 *   the blade, the outline is thread, bead, bead, bead, tail.
 * - **The vein, dark and off the crown line.** "Under way a dim vein along
 *   the stem" is a later band, so it is built and clad in `bio_vein_unlit`
 *   (docs/models-plan.md §3.2 rule 2; the Glider's tail veins are the
 *   precedent): one tube of r 0.14 swept along the crown from x 27.4, on
 *   the tip, to 12.2, humping over each of the three rings, and lying
 *   0.15–0.42 m to starboard of the crown line — the navy's asymmetry in
 *   the dressing, and it leaves the crown line to the bow mark. It stops
 *   at the first bead: along the run it would be inside the beads.
 * - **Two marks.** The band table's floor row and the block's plural: one
 *   on the crown at x 23.5, between the first and second rings, a fifth
 *   of a metre to port; one on the lip's crest at the mouth, half a metre
 *   to starboard, so the tail says which way the hull is facing. Both at
 *   strength 1, as the Spinner's two, the Drifter's one and the Glider's
 *   two are — and nothing else on the hull is lit: the pods carry no lamp
 *   (§3.2 rule 4), the sepals are membrane, the vein is clad. Each is
 *   seated at its corners (`seatOn`), its foot 0.05 m under the lowest
 *   skin at any of the four, as measured on the built parts: the bow
 *   mark's corners lie 0.05 to 0.30 m under the stem's skin, and the tail
 *   mark's 0.05 m under the lip at its two outboard corners and 0.145 at
 *   its two inboard ones, where its foot also sinks up to 0.04 m into
 *   the cup's shell under the lip. The lip is a ridge and falls away
 *   either side of its crest, so the tail mark straddles it: the crest
 *   runs through the box, whose top face stands 0.04 m over the crest's
 *   highest point under it and is all in view from above. Until #2133 the tail mark's height
 *   was read off the crest alone, and its foot stood 0.10 to 0.19 m over
 *   the lip at its corners; it came down 0.24 m, the same box at the same
 *   station, and it shows the 0.75 m² from above it showed.
 * - **One pair of vanes at one station, starboard the larger.** "A pair of
 *   leaf trim vanes forward" was two vanes that were not a pair until
 *   #2067, plates rooted along their chords at x 19.5 and 16.5, the port
 *   one the larger, and the silhouette law asks the other thing
 *   (docs/factions.md, "The Commune": "paired fins sit at one station, one
 *   a side, and one of the pair is the larger"). They are `finPair` leaves
 *   now, as the Drifter's and the Blight's vanes are: both rooted at x 16,
 *   between the second and third rings, at y −0.3 and z ±2.75, which is
 *   0.6 m inside the stem's 3.35 m of radius there, each a leaf on a
 *   stalk, dipped 0.1 rad and trailing aft, a pale plate with a veined
 *   leaf let into its top face (#2280). The script refuses the pair unless
 *   every vertex of each plate's two root corners lies 0.2 or more under
 *   the stem's flats (`leafFin` `rooted`); as built the least is 0.46 to
 *   starboard and 0.47 to port in that check's own measure, which divides
 *   y by the stem's squash and so is not quite a depth in metres. From
 *   above, measured from the stem's outline at the root station (z ±3.35)
 *   to the tip: the starboard vane runs 7.0 m, its tip 5.1 m aft and 4.8 m
 *   outboard at (10.9, 8.2), and is 3.0 m across at its fullest; the port
 *   vane is the same leaf at 0.72 of it about its root, 4.9 m to a tip
 *   3.7 m aft and 3.3 m outboard at (12.3, −6.7), and 2.15 m across. Each
 *   leaf bows outboard of its tip, so the plates' boxes end at z +8.48 and
 *   −6.88. Each stalk is 1.1 and 0.8 m along the keel where it leaves the
 *   outline, under the 2.1 m the plan measure strips, so neither vane is
 *   read as body and neither fills the pinch between the seed body and the
 *   first bead. Open water stands between each vane and the hull from x 15
 *   aft, cut every half metre of station against every other part: 1.1 m
 *   wide at x 15 and 5.2 m at x 11 to starboard, 0.95 m at x 15 and 3.9 m
 *   at 12.5 to port. At x 15.5 and forward of it the stalk and the blade's
 *   root lie over the stem. Neither meets a ring: the ring at x 14 reaches
 *   z +3.21 and −3.14, and the vanes pass 1.2 m and more outboard of it.
 *   Each plate is 0.38 m through, 0.2 between its faces and a bevel of
 *   0.09 either side: thinner than the Blight's, since a vane of 2.15 m at
 *   0.54 was over a quarter of its own breadth through.
 * - **Three rings, all forward.** At x 26, 21 and 14, each a ridge 0.6 m
 *   either side of its crest, lathed 0.4 m over the skin's radius and
 *   leaned its own way. As cut, each on its own count, a crest stands 0.27
 *   to 0.32 m proud of the skin on the crown and 0.18 to 0.32 m on the
 *   beam; the ring at x 21 is on the seed body's fullest station and is
 *   8.8 m across, and the ring at x 26 is 6.4 m across, its crest over
 *   the line where the stem ends and the tip begins. None on the bead
 *   run: a ring in a 3 m waist would fill it, and the waists are what
 *   make the beads count.
 * - **How full the seed body is, and how slim the thread.** The seed body
 *   is 8.4 m across and 6.7 tall at its fullest, x 21 — 0.12 of the
 *   length, and 2.4 m under a bead's 10.8, so "slim" holds against the
 *   beads it carries (the owner's reading, #2067). It was a 5 m thread
 *   fullest at x 17 until then, and the plan's nearest neighbour was
 *   another navy's hull. From x 21 it draws in forward to the bow, as
 *   the next bullet measures, and aft to 4.5 m at x 11.4, where the
 *   first bead's skin takes the outline over: a pinch 0.47 of the seed
 *   body deep, measured on the built parts, which is the law's stem
 *   between two buds. The thread is 4.2–4.4 m along the bead run — 0.06
 *   of the length, slimmer than the Glider's stem and the Drifter's
 *   body. The beads are the hull's volume; the thread is what is left
 *   when they are gone, and the block says so.
 * - **The nose, one curve with the seed body.** The owner's choice of
 *   #2067, taken on the lit sheet: the seed body draws to the bow point
 *   as a seed's tip does, not as a cone set on it. From the fullest
 *   station the skin is 8.4 m across at x 21, 6.3 at x 25, 4.5 at x 28,
 *   1.9 at x 32 and closed at x 35, and no run of it falls slower than
 *   the run aft of it: 0.18 of a metre of radius a metre off the fullest
 *   station, 0.27 to x 23.5, then 0.30 to 0.32 over the last 11.5 m,
 *   which are close to straight. Two parts draw the one curve. The
 *   stem's lathe carries it to x 26 and ends open there; `leaf_tip`, the
 *   name the point of a stem carries in this navy, is lathed from the same
 *   station to the bow (`podBody` on the tip's stations, the module's
 *   builder for a lathed body) and pressed to the stem's own 0.8: 9 m
 *   long, twelve sides, 5.72 m across and 4.58 tall at its root, which
 *   is what the stem measures where it ends. Both are `chitin_hull`, the
 *   owner's choice of #2133 on the lit sheet, so the one curve is one
 *   value too: the tip was `growth_ridge`, and from the conn view the
 *   last 9 m read as a lighter cone set behind the forward ring. They
 *   meet under the forward
 *   ring's crest, because sixteen sides cannot meet twelve corner to
 *   corner: at that station the tip's outline runs from 0.09 m inside
 *   the stem's to 0.04 m outside it, and the ring stands 0.22 m and more
 *   over both. Before
 *   #2067 the nose was a cone of five sides, 7 m long and 2.2 m across
 *   at its root, on the 2 m end of the thread.
 *
 * The light, measured on 11 December 2026, after #2067's last change to
 * the plan: nav_bow shows 0.5 m² from above and nav_tail 0.75, on the
 * maps' four cells a metre, which the export prints as 1.3 m² facing up,
 * nothing hidden, on a plan of 510 m² by glb.mjs `topDown` (462 before).
 * The bake at E(12) = 1.06 reads raw E 1.73 → calibrated 1.06 at a gain
 * of ×0.611, over a mask of 8,510 px at 4 px a metre: 39× above the ×1/64
 * floor docs/models-plan.md §3.2 warns the quiet end about and 105× under
 * the ×64 ceiling, with no lamp but the two marks — the Glider and the
 * Drifter both carry a vein or a seam this hull does not light. Before
 * #2067 the same bake read raw E 1.89 at ×0.562 over 7,676 px: the lamps
 * are the same two boxes, the plan is 10 % larger, and the map is centred
 * on a wider box. #2133 re-clad the tip and lowered the tail mark,
 * neither of which the bake reads from above: on 12 December 2026 the
 * export and the bake printed the same figures, and the emissive map is
 * the same file. 23 parts, 2,982 triangles; by its vertices the model
 * spans x ±35, y −6.00..5.21 and z −6.88..8.48. The 15.4 m beam is the
 * two vanes' outer margins, the lip is 12.7 m across, and the 11.2 m of
 * height is the tail knuckle under the cup against the tip of the sepal
 * at 50°, which stands 0.12 m over the tail mark; the mark carried the
 * height at 5.33 until #2133 seated it (the export prints y to 5.7 and
 * the intake's box reads 11.7, three's bounding box overstating the
 * rotated sepals).
 *
 * FACETS (#919). The Commune's rule is one facet edge of 1.5 m
 * (docs/asset-prompts-3d.md Block 2c; pelagia.mjs `cut`), asked in metres.
 * As built: the tip twelve at 2.9 m of radius; the stem sixteen, the
 * rule's ceiling, at 4.2 m; its three rings fourteen, sixteen and thirteen
 * at 3.3, 4.6 and 3.2 m; the lay port's cup and lip sixteen at 5.9 and
 * 6.3 m; the tail knuckle five by three; the three beads sixteen by eight;
 * the stem vein five, the floor. The stem and the cup are both sixteen
 * now, so the two lathes meet at the throat vertex on vertex; the stem and
 * the tip do not, and meet under a ring (above). Before #2067 the nose was
 * five at 1.1 m, the stem ten at 2.5 m and the rings eight, eleven and
 * twelve at 1.8–2.8 m, as #919's pass had cut them. The sixteen-facet lip
 * reaches the fluke's top face under it, and sepal 1 stands 0.05 m off the
 * cup's wall. 20 parts and 1,954 triangles became 22 and 2,920 with #2067:
 * the two midribs are 200, the two leaves 344 more than the two plates
 * they replace, the stem 288 more, the tip 86 and the rings 48. With a
 * leaf let into each vane and the fluke in the midribs' place (#2280) it
 * is 23 and 2,982.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs weaver` read the baked
 * map on 11 December 2026: mirror 0.92; three waists, 58, 60 and 46 % of
 * the smaller bulge beside each, stern first — the thread between the
 * third bead and the second, between the second and the first, and the
 * pinch between the first bead and the seed body — each a pinch to the
 * stem and none a segment join; nearest plan the Commune's Blight, its
 * nearest kin, and the nearest of another navy's the Knights' Versicle.
 * The command reads the nearest plan live. The outline `outlines.mjs`
 * cuts from this model (hullOutlines.generated.ts) is thirty-three points
 * about the box's middle, which the larger vane puts 0.8 m to starboard
 * of the keel: the vanes at +0.109 and −0.109, the beads' beams at
 * +0.062 to +0.066 and −0.086 to −0.088, the seed body's at +0.046 and
 * −0.069, the thread at +0.019 to +0.020 and −0.042 to −0.043, and the
 * bow closed at one point, −0.011.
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
const veinUnlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_weaver';

const SQUASH = 0.8;

/**
 * The stem's stations, [x, r] in metres: the thread and the seed body.
 * Held at 4.2–4.4 m across down the bead run from the throat, where the
 * lay port's cup takes over; drawn to 4.5 m at x 11.5, just forward of
 * where the first bead's skin leaves the stem's, so the pinch between
 * bead and seed body stays a stem; then swelling to 8.4 m at x 21, the
 * seed body the rings and vanes sit on, and drawn in to 5.72 m at x 26,
 * where the lathe ends open under the forward ring's crest and the tip
 * takes the same curve on to the bow.
 */
const PROFILE = [
  [-16.5, 2.2],
  [-8, 2.1],
  [0, 2.15],
  [6, 2.2],
  [9, 2.15],
  [11.5, 2.25],
  [13, 2.55],
  [14.5, 2.95],
  [16, 3.35],
  [18.5, 3.9],
  [21, 4.2],
  [22, 4.02],
  [23.5, 3.62],
  [25, 3.17],
  [26, 2.86],
];
/**
 * The tip's, from the stem's last station to the bow: the nose's forward
 * 9 m, lathed and pressed as the stem is. No run falls slower than the
 * one aft of it, 0.18 of a metre a metre off x 21 and 0.32 into the
 * point, so the outline from the fullest station to the bow has no
 * hollow in it.
 */
const TIP = [PROFILE.at(-1), [28, 2.24], [30, 1.61], [32, 0.97], [BOW, 0]];
const TIP_X = TIP[0][0];
/** The skin from the throat to the bow: the stem's stations and the tip's, one curve. */
const SKIN = [...PROFILE, ...TIP.slice(1)];

const rAt = (x) => pelagia.radiusAt(SKIN, x);
// The Commune's facet rule, a chord of 1.5 m (docs/asset-prompts-3d.md Block
// 2c; pelagia.mjs `cut`, #919), asked in metres since the file is drawn in them.
const cut = pelagia.cut();
const PRESSED = { scale: [1, SQUASH, 1] };
/** The stem's count under the rule, as squashed: what its back is cut on. */
const FACETS = cut.lathe(PROFILE, PRESSED);
/** The tip's, which is narrower and so cut on fewer. */
const TIP_FACETS = cut.lathe(TIP, PRESSED);
/** The skin's back at `x`, `z` off the keel: the height of the facet there, as cut. */
const backAt = (x, z = 0) =>
  pelagia.latheBack(rAt(x), SQUASH, x > TIP_X ? TIP_FACETS : FACETS, z);
/** How far under the stem's skin a point lies, taken off its flats: never over. */
const FLAT = Math.cos(Math.PI / FACETS);
const underSkin = (x, y, z) => rAt(x) * FLAT - Math.hypot(y / SQUASH, z);

/** Where the stem's rings sit, and how far proud of the skin their crests ride. */
const RING_X = [26, 21, 14];
const RING_TUBE = 0.6;
const RING_SINK = 0.2;
/** A ring's crest at `z` off the keel, on its own count under the rule: a ridge as squashed. */
const ringBackAt = (x, z = 0) => {
  const crown = rAt(x) - RING_SINK + RING_TUBE;
  const profile = [
    [-RING_TUBE, crown - 0.6],
    [0, crown],
    [RING_TUBE, crown - 0.6],
  ];
  return pelagia.latheBack(crown, SQUASH, cut.lathe(profile, PRESSED), z);
};

/** The beads: three, one size, centred on the stem's axis. */
const POD_R = 5.4;
const POD_SQUASH = 0.72;
const POD_X = [6.5, -8, -22];

/** The lay port's cup, throat to mouth, and its lip. */
const CUP = [
  [-24.5, 5.95],
  [-23, 5.9],
  [-22, 5.8],
  [-21, 5.65],
  [-20, 5.35],
  [-19, 4.85],
  [-18, 4.0],
  [-17.2, 2.9],
  [-16.5, 2.2],
];
const LIP = { tube: 0.4, rise: 0.4, halfWidth: 0.6 };
const [MOUTH_X, MOUTH_R] = CUP[0];
/** The lip's own count under the rule. */
const LIP_FACETS = cut.lathe(
  [
    [-LIP.halfWidth, MOUTH_R + LIP.tube - LIP.rise],
    [0, MOUTH_R + LIP.tube],
    [LIP.halfWidth, MOUTH_R + LIP.tube - LIP.rise],
  ],
  PRESSED
);
/** The lip's back `dx` along the keel from its crest and `z` off it: a ridge, as squashed. */
const lipBackAt = (dx, z) => {
  const r = MOUTH_R + LIP.tube - (LIP.rise * Math.abs(dx)) / LIP.halfWidth;
  return pelagia.latheBack(r, SQUASH, LIP_FACETS, z);
};

pelagia.podBody(root, chitin, { name: 'leaf_tip', profile: TIP, squash: SQUASH, cut });
pelagia.stem(root, { chitin, ridge }, { profile: PROFILE, squash: SQUASH, cut });
pelagia.growthRings(root, ridge, {
  name: 'stem_ring',
  stations: RING_X.map((x) => [x, rAt(x) - RING_SINK]),
  squash: SQUASH,
  tube: RING_TUBE,
  wobble: 0.06,
  ring: { rise: 0.6 },
  cut,
});

pelagia.decoyPods(root, chitin, {
  stations: POD_X,
  r: POD_R,
  squash: POD_SQUASH,
  lean: 0.05,
  cut,
});

pelagia.layPort(
  root,
  { chitin, ridge, membrane },
  {
    profile: CUP,
    squash: SQUASH,
    cut,
    lip: LIP,
    sepals: [
      { angle: 0.87, length: 3.4, width: 2.8, curl: 0.4 },
      { angle: 2.53, length: 2.7, width: 2.3, curl: 0.28 },
      { angle: 4.63, length: 3.1, width: 2.5, curl: 0.34 },
    ],
  }
);

// "A pair of leaf trim vanes forward": one pair of leaves at one station, each
// on a narrow stalk and trailing aft, starboard the larger (the header's accent).
const VANE = { x: 16, y: -0.3, in: 0.6, ratio: 0.72 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'trim_vane',
    larger: 's',
    ratio: VANE.ratio,
    root: [VANE.x, VANE.y, rAt(VANE.x) - VANE.in],
    tip: [10.7, 8.5],
    width: 2.9,
    at: 0.45,
    sweep: 0.3,
    stalk: { width: 1.1, length: 0.28 },
    t: 0.2,
    bevel: 0.09,
    dip: 0.1,
    rooted: { inside: underSkin, by: 0.2 },
    cut,
  }
);

// The muscle-drive fluke, hinged on a knuckle under the lip.
const FLUKE_Y = -5.4;
const BEVEL = 0.2;
pelagia.tailKnuckle(root, ridge, { at: [-23.5, -4.95, 0], r: 1.4, squash: 0.75, cut });
pelagia.driveFluke(
  root,
  { membrane, ridge },
  {
    y: FLUKE_Y,
    t: 0.4,
    bevel: BEVEL,
    outline: [
      [-22.5, 1.0],
      [-27, 1.5],
      [-29.6, 2.0],
      [-31.4, 3.9],
      [-33.4, 4.3],
      [STERN + BEVEL, 2.2],
      [STERN + BEVEL, -1.5],
      [-33.0, -4.0],
      [-30.8, -3.5],
      [-29.4, -1.7],
      [-27, -1.3],
      [-22.5, -0.9],
    ],
  }
);

// The stem vein, dark: under way only, so clad in the vein's unlit finish.
const VEIN_R = 0.14;
const VEIN_SINK = 0.05;
const veinY = (x, z) =>
  (RING_X.includes(x) ? Math.max(ringBackAt(x, z), backAt(x, z)) : backAt(x, z)) +
  VEIN_R -
  VEIN_SINK;
pelagia.sweptVein(root, veinUnlit, {
  name: 'stem_vein',
  through: [
    [27.4, 0.15],
    [26, 0.2],
    [24, 0.3],
    [21, 0.38],
    [18, 0.42],
    [14, 0.36],
    [12.2, 0.3],
  ].map(([x, z]) => [x, veinY(x, z), z]),
  steps: 40,
  r: VEIN_R,
  cut,
});

// "Nearly black at rest, navigation marks only": two marks.
const MARK = { w: 0.8, h: 0.4, d: 0.6, sink: 0.05 };
/**
 * A mark's centre height on a back: its foot `sink` under the lowest skin
 * at its four corners, so no corner stands off what it lies on. `back` is
 * the surface's height at a station and an offset from the keel.
 */
const seatOn = (back, x, z) => {
  const corners = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => back(x + (i * MARK.w) / 2, z + (j * MARK.d) / 2))
  );
  return Math.min(...corners) - MARK.sink + MARK.h / 2;
};
pelagia.navMarks(root, light, {
  marks: [
    ['nav_bow', 23.5, seatOn(backAt, 23.5, -0.2), -0.2],
    ['nav_tail', MOUTH_X, seatOn((x, z) => lipBackAt(x - MOUTH_X, z), MOUTH_X, 0.5), 0.5],
  ],
  w: MARK.w,
  h: MARK.h,
  d: MARK.d,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'weaver-pelagia.glb', { trim: pelagia.TRIM });
