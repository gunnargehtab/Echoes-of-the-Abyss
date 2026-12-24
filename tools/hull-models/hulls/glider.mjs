/**
 * The Glider — the Commune's scout, 55 m (docs/units.md, "The scouts"; the
 * Glider block of docs/asset-prompts-3d.md Block 3, read with the
 * Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "The quiet way out, 55 m — a hull that cuts its drive and coasts, still
 * under way at 35 of its 105 m/s (SIG 8 idle, 16 cruise, 1.8 gliding; no
 * weapon; HYD 45). A winged seed, a double samara: a slim grown seed body
 * on the centreline and two broad wings swept aft from one station, one
 * off each flank on a narrow stalk, the starboard wing the longer, its
 * tip drawn out aft past the port's; each with growth rings across its
 * blade and a stiffening vein along its leading edge; and the
 * muscle-drive tail folded flat along the stem — the model is the hull
 * with its drive cut, which is the state it was grown for. Nearly black:
 * navigation marks only, the wing veins barely showing, and the tail's
 * veins unlit, because they light only while the drive turns." (as #2028
 * amended it)
 *
 * Accent: the starboard wing, `wing_s` — the longer of the pair, its tip drawn out aft.
 *
 * WHAT CHANGED, AND WHY (#2028, off #2023). The block #784 wrote asked for
 * "a plan not mirrored across its keel": one wing off the starboard flank
 * and a short trim vane to port. docs/factions.md "Silhouette law" has
 * since given the Commune a plan rule — symmetric as a fish is, paired
 * fins at one station, one of the pair the larger — and its measure read
 * this plan's mirror at 0.37 under a band of 0.85, with the wing, rooted
 * along 22 m of flank, read as body. A prompt transcribes the visual law,
 * so the block was amended first and the hull built to it: the single
 * samara became a double one. What the block kept is the winged seed, the
 * drive-cut state, the rings across the blade, the vein along the leading
 * edge and "nearly black"; what it gave up is the unmirrored plan and the
 * port vane. Built in its state, as docs/models-plan.md §3.5 says a
 * stated hull is: the drive cut, the wings spread, the tail folded.
 *
 * Metre-true at 55 m along +X, the hull axis at y = 0: the stem's point is
 * on the bow at +27.5 and the knuckle the tail hinges on is the stern at
 * −27.5, 36.7 m across the wings' margins and 5.0 m from the keel to the
 * folded tail's forward tip. 22 parts, 3,558 triangles, six materials:
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, `bio_vein` at 0.2,
 * `bio_vein_unlit` and `bio_light`.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its outline, and the counts and the stem ring on 24
 * December, after #2280 let a leaf into each wing and the folded tail and
 * took a ring off: a part's box from its vertices in the model's frame; a depth
 * inside the skin by a ray along z from the vertex to the body; a height
 * over a part, or into it, by rays up onto the one and down onto the
 * other; a leaf's run and widths in plan, square to the line from its
 * root to its tip; a blade's area as the sum of its triangles that face
 * straight up.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the seed**: a lathe through twelve knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.75 of its beam in
 *   height, 54.5 m from its point at +27.5 to its tail point at −27,
 *   which is inside the knuckle, and closed at both; 6.15 m across and
 *   4.6 m deep where it is fullest, from x = −3 to +5. Named `stem`, as
 *   the part was. Cut with a vertex on the crown (`podBody` `phase`).
 * - **One growth ring** round it forward of the wings, at x = +18: a ridge
 *   let 0.05 and 0.06 m inside the skin at the beam, standing 0.22 m over
 *   the back and 0.27 m under the keel (`growthRings`), and showing over
 *   0.73 of the beam from above. It stood 0.15 m over the back until
 *   #2280, when in bone what came through the skin read as scratches. A
 *   second stood at x = +23. The navy's facet rule cuts a ring that small
 *   on five sides, and round a stem of thirteen only a corner of it came
 *   through, a scratch however it stood, so it went. None aft: the tail
 *   lies along the after third.
 * - **Two wings at one station**, x = +12, forward of amidships (`finPair`,
 *   `leafFin`): each a leaf on a narrow stalk, rooted on the axis with
 *   its root corners 0.21 m and more inside the flank, dipped 0.05 rad,
 *   swept aft. The port wing is the leaf: 32.6 m from root to tip,
 *   11.4 m across its blade and 1.3 m across its stalk, its tip at
 *   x = −18.0 and its margin 18.34 m off the keel at the widest. The
 *   starboard wing is that leaf, the same root, stalk, chord and sweep,
 *   with its tip drawn out aft (`finPair` `drawn`): 38.4 m from root to
 *   tip, 11.4 m across, its tip at x = −23.95 and its margin 18.36 m
 *   off the keel. So its tip stands 5.95 m abaft the port's and 0.8 m
 *   further off the keel, the two blades are one outline back to about
 *   x = −9 and part from there, and the starboard blade's top face is
 *   239.9 m² where the port's is 209.7 m².
 * - **Three growth rings across each blade**, at 0.4, 0.6 and 0.8 of the
 *   leaf's run along the keel, x = 0, −6 and −12 on both wings: ridges
 *   lathed round the keel's own axis, so each lies square to the keel as
 *   the stem's do, wrapping the chord the blade has there less 0.35 m at
 *   either edge, and pressed flat. Their crests stand 0.30, 0.36 and
 *   0.26 m over each blade's top face and as much under; their ends dive
 *   into the blade inside its margin.
 * - **A stiffening vein inside each leading edge**: one tube of 0.14 m
 *   swept 0.35 m inside the leading margin from the root to 0.96 of the
 *   span, drawn out with the starboard blade, standing 0.10 m over the
 *   top face. Its root end is 0.8 m under the stem's skin and its last
 *   station dives, so the six vertices of its far end lie 0.06 m under
 *   the face: neither end shows.
 * - **The tail, folded**: `tail_knuckle`, a squashed orb of ridge 1.5 m
 *   across whose aftmost vertex is the stern, and `tail_fluke`, the
 *   paddle hinged at x = −26.95 and laid forward over the back to
 *   x = −12.85, pitched 0.105 rad nose up, its broad end forward and
 *   3.65 m across where the stem is 4.9 m (`foldedTail`). Its root is on
 *   the knuckle: along the keel line its underside is 0.09 to 0.39 m
 *   inside the knuckle's crown from x = −26.8 to −26.4. It lies on the
 *   back: along the keel line from x = −23.8 to −15.7 its underside is
 *   within 4 mm over the stem's crown and 53 mm inside it, and its
 *   forward tip stands 0.12 m over. A flat blade on a round back, so its
 *   edges stand off it: 0.15 to 0.3 m at 1 m off the keel, between
 *   x = −22 and −14. Every vertex of it has the stem or the knuckle
 *   under it. Three veins on it, none
 *   straight, clad in `bio_vein_unlit`.
 * - **Two marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs glider` read the baked
 * map on 3 December 2026: mirror 0.90; no waist; no forked reach; one part
 * a side standing 4 m clear, 15.5 m to port and 15.5 m to starboard;
 * nearest plan the Commune's Light Scout, its nearest kin (the Commune's
 * Lure, which #2028 redrew as a pod with a fan of four blades astern,
 * reads far under it); the nearest of another navy's is the Directorate's
 * Verger, since #2029 redrew the Consortium's Thurible. The same command
 * reads the nearest plan live. What
 * the measure asks of the shape is in pelagia.mjs, over the builders: a
 * stalk under 1.65 m here (3 % of the length), long enough to stand the
 * blade clear of the flank.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **How far the tip is drawn, and from where.** The block says the
 *   starboard wing is the longer by its tip; the script draws that tip
 *   6 m along the way the leaf's midline is heading where it ends, which
 *   is 7° off dead aft, starting 0.7 of the leaf's run out and growing as
 *   the square of the distance past it, so the margin has no corner
 *   where the draw begins. Most of this plan is wing, so what the two
 *   wings do not share is most of what the mirror loses: here that is
 *   the 30 m² of the drawn tip and nothing forward of x = −9. A port
 *   wing drawn whole to 0.92 of the starboard, this hull's first cut
 *   under #2028, spent its difference round the whole margin: the baked
 *   map read 0.87, and at the conn's floor the two reaches differed by
 *   under a pixel, an accent nobody could point at. Not kept, and nor
 *   were a port wing narrowed but not shortened (0.852 on a raster, the
 *   open water at its root closed) or a pair on one shared stalk.
 * - **A samara's wing on a stalk.** The wing #784 built lay with 22 m of
 *   its root along the flank, which the measure reads as body and the law
 *   calls no fin. Each wing here leaves the flank as a stalk 1.3 m across
 *   and opens abaft it, with open water between its trailing margin and
 *   the stem: the widest point is 0.65 of the port wing's run from the
 *   root and 0.55 of the longer starboard one's, the same station.
 * - **What a growth ring across a blade is** (#784): a ring round a body
 *   that is a membrane, pressed flat — a rib across the blade from above,
 *   a ridge in the conn view. They lie square to the keel now, where
 *   #784's each leaned its own few degrees.
 * - **The vein is a bead inside the margin** (#784), in `bio_vein` at the
 *   Drifter's fifth (`VEIN` below; hulls/drifter.mjs `SEAM` says why a
 *   fifth is the conn view's number and not the chart's). One a wing,
 *   since the block gives each wing one.
 * - **Where the tail lies** (#784): over the stem's back, hinged on a
 *   knuckle at the stern. It is narrower than the stem under it now, so
 *   the plan's after third is the seed's own outline. Its veins are
 *   built and clad, not lit: the block lights them only while the drive
 *   turns, and the drive is cut (docs/models-plan.md §3.2, rule 2).
 * - **Two marks.** The band table's floor row is "navigation marks only",
 *   and the block's plural: `nav_bow` on the crown at x = +20.4, forward
 *   of the stem ring, and `nav_wing` on the starboard wing at x = −9.7,
 *   13.0 m off the keel, between its after two rings. Both burn at 1, as
 *   the Spinner's two and the Drifter's one do. None on the port wing:
 *   the mark is on the accent.
 * - **The stem ring, forward** (#784), clear of the wings' roots.
 * - **What went.** The port trim vane, `trim_vane_p`, and the unmirrored
 *   plan. Three names moved with the builder: `wing_ring_s0..2` are
 *   `wing_s_ring_0..2` and `wing_vein_s` is `wing_s_vein`, and the port
 *   wing brings `wing_p`, `wing_p_ring_0..2` and `wing_p_vein`. No wing
 *   carries a midrib of its own: its leaf draws one (#2280).
 * - **What it cost, declared.** 20 parts where there were 16 and 3,212
 *   triangles where there were 1,754 (22 and 3,558 now). Four lit parts
 *   where there were three, the port wing's vein being the fourth;
 *   `nav_bow` is at x = +20.4 where it was at +22, and `nav_wing` at
 *   x = −9.7 and 13.0 m off the keel where it was at −15.5 and 9.2 m, and
 *   both are buds where they were boxes. The generated outline had 12
 *   vertices where it had 15, and has 13 since #2136 mirrored the tool's
 *   two sides. The baked map is 220 by 147 px where it was 220 by 99, and
 *   the plan 730 m² where it was 612 m². The model is 5.0 m from keel to
 *   top where it was 5.4 m; the mean height on the baked map is 0.53
 *   where it was 0.63, two wings lying low where one did, and the mean of
 *   the rim wash term, 0.55 (1 − h)³, is 0.071 where it was 0.039. 0.49
 *   of the plan is brighter than a linear luminance of 0.1 on the baked
 *   albedo since #2280, where it was 0.63 and 0.56 before that: the wings
 *   are most of this plan, and each is a pale rim round a leaf whose
 *   ground is dark. No band binds a plan's value; "nearly black" is the
 *   glow table's.
 * - **What moved on the body, declared.** The stem is 6.15 m across where
 *   it was 6.9 m, a profile 7.0 m across as cut, and 4.6 m deep where it
 *   was 5.2 m: a slimmer seed under two wings. Its two rings became tubes
 *   of 0.3 m where they were 0.6 m, let in at the beam where on main they
 *   stood 0.03 to 0.13 m past it, two collars in the outline at the bow.
 *   The after one is 4.0 m across where it was 5.3 m, and is the one #2280
 *   left. `tail_knuckle`
 *   is 1.5 m across where it was 1.65 m, drawn to 0.9, and `tail_fluke`
 *   3.65 m across where it was 5.5 m, so it lies inside the stem's
 *   outline from above where it stood 0.9 m past it either side.
 * - **Where the keel lies on the sprite, declared.** The keel is on
 *   z = 0 in the file: the stem is 3.08 m either side of it. The bake
 *   centres a map on the model's box and not on its keel
 *   (tools/hull-models/plans.mjs `bakeBox`), and the box, which takes
 *   each part's own box through its node, runs from z = −18.350 to
 *   +18.369 with the starboard tip drawn out. So the keel is 0.01 m to
 *   port of the map's middle, row 73.46 of 147 where the middle is 73.5:
 *   0.04 px at the map's 4 px a metre. The two margins differ by 0.02 m
 *   and not by the 0.1 m that 18.3 and 18.4 said when this header
 *   rounded them. What did move is the whole hull on its sprite against
 *   main: one wing's box ran from z = −8.38 to +16.32 there and put the
 *   keel 3.97 m to port of the middle, row 33.6 of 99, and this issue's
 *   first cut left it 0.67 m off. A sprite drawn about its middle shows
 *   the keel 3.96 m nearer the unit's own position than main's did.
 *
 * THE LIGHT. SIG 8 is the glow table's first band, "nearly black,
 * navigation marks only", and the block adds "the wing veins barely
 * showing": two buds of `bio_light`, 0.45 m of radius, each seated on the
 * part under it with its centre a quarter-metre over the skin
 * (`lightBuds` `on`), and the two wing veins at a fifth. The audit reads
 * wing_s_vein 8.44 m², wing_p_vein 7.69 m², nav_bow 0.44 m² and nav_wing
 * 0.38 m² — 16.9 m² facing up from four lit parts, and names none hidden
 * or floating. The bake at E(8) = 0.80 reads a raw E of 6.78 and applies
 * ×0.119, 7.6 times the ×1/64 floor docs/models-plan.md §3.2 warns the
 * quiet end about; the map it writes reads 0.78, the nearest step eight
 * bits leave at that gain.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `wing_p` and its
 * rings and vein are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 55;
const BOW = L / 2;
const STERN = -L / 2;

/**
 * How faintly the wing veins burn: the Drifter's fifth (hulls/drifter.mjs
 * `SEAM`). The conn view keeps the file's strength, so there a fifth is a
 * fifth; the chart dims the map onto E(8) whatever the file says.
 */
const VEIN = 0.2;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const vein = pelagia.ink.bioVein(VEIN);
const veinUnlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_glider';

/**
 * The seed's knots, `[x, r]` stern first: slim, fullest about amidships,
 * drawn to a point at the bow and closed inside the knuckle the tail
 * hinges on.
 */
const SQUASH = 0.75;
const PROFILE = pelagia.fairedProfile([
  [-27, 0],
  [-25.5, 0.8],
  [-22, 1.5],
  [-17, 2.2],
  [-11, 2.75],
  [-3, 3.1],
  [5, 3.1],
  [12, 2.8],
  [18, 2.1],
  [23, 1.25],
  [26.3, 0.5],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();
// A vertex of the section on the crown: an odd count with one on the beam
// is wider to starboard than to port (pelagia.mjs `podBody`).
const PHASE = -Math.PI / 2;

pelagia.podBody(root, chitin, {
  name: 'stem',
  profile: PROFILE,
  squash: SQUASH,
  phase: PHASE,
  cut,
});

// One growth ring forward of the wings' station, let inside the skin at the
// beam so the outline stays the seed's own.
const RING = { tube: 0.3, inset: 0.1 };
pelagia.growthRings(root, ridge, {
  name: 'stem_ring',
  stations: [[18, rAt(18) - RING.tube - RING.inset]],
  squash: SQUASH * 1.15,
  stand: { least: 0.25, body: SQUASH, inset: RING.inset },
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.3 },
  phase: PHASE,
  cut,
});

// The double samara: two wings at one station, each a leaf on a narrow
// stalk swept aft, with growth rings across its blade and a stiffening
// vein inside its leading edge; one leaf both sides, and the starboard
// wing's tip drawn out 6 m aft: the longer of the pair, and so the larger.
const WING = { x: 12, y: 0, in: 0.75, t: 0.4, bevel: 0.15 };
pelagia.finPair(
  root,
  { membrane, ridge, vein },
  {
    name: 'wing',
    larger: 's',
    drawn: { from: 0.7, by: 6 },
    root: [WING.x, WING.y, rAt(WING.x) - WING.in],
    tip: [-18, 15],
    width: 11.4,
    at: 0.6,
    sweep: 0.14,
    stalk: { width: 1.3, length: 0.12 },
    t: WING.t,
    bevel: WING.bevel,
    dip: 0.05,
    rings: [
      { at: 0.4, halfWidth: 0.6, proud: 0.3 },
      { at: 0.6, halfWidth: 0.7, proud: 0.36 },
      { at: 0.8, halfWidth: 0.55, proud: 0.26 },
    ],
    vein: { r: 0.14, inset: 0.35, sink: 0.05, steps: 36 },
    cut,
  }
);

// The tail, folded flat along the stem: the knuckle at the stern, the
// fluke laid forward over the back from it, broad end forward, its three
// dark veins on it.
const KNUCKLE_R = 0.9;
const KNUCKLE_SQUASH = 0.85;
const [, knuckleRows] = cut.orb(1, { scale: [KNUCKLE_R, KNUCKLE_R * KNUCKLE_SQUASH, KNUCKLE_R] });
const knuckleReach = KNUCKLE_R * Math.sin((Math.PI * Math.floor(knuckleRows / 2)) / knuckleRows);
pelagia.foldedTail(
  root,
  { membrane, ridge, vein: veinUnlit },
  {
    cut,
    knuckle: { at: [STERN + knuckleReach, 0.3, 0], r: KNUCKLE_R, squash: KNUCKLE_SQUASH },
    hinge: [-26.95, 0.92, 0],
    pitch: 0.105,
    outline: [
      [0.3, 0.45],
      [2.5, 0.8],
      [6, 1.25],
      [10, 1.7],
      [12.6, 1.75],
      [13.7, 1.1],
      [14, 0.2],
      [13.8, -0.9],
      [12.8, -1.6],
      [10, -1.6],
      [6, -1.15],
      [2.5, -0.7],
      [0.3, -0.4],
    ],
    veins: [
      [
        [0.6, 0.05],
        [5, 0.15],
        [9, 0.05],
        [13, 0.2],
      ],
      [
        [1.2, -0.2],
        [5, -0.6],
        [8.5, -0.95],
        [12, -1.1],
      ],
      [
        [1.2, 0.3],
        [5.5, 0.7],
        [9, 1.05],
        [12.2, 1.15],
      ],
    ],
  }
);

// "Nearly black": two navigation marks and the wing veins, and that is the
// whole resting light of a hull quieter under way than anything else.
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['nav_bow', 0.45, { at: [20.5, 2, 0], on: 'stem' }],
    ['nav_wing', 0.45, { at: [-9.7, 1, 13], on: ['wing_s', 'wing_s_face'] }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'glider-pelagia.glb', { trim: pelagia.TRIM });
