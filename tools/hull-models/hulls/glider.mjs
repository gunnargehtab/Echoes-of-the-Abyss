/**
 * The Glider — the Commune's scout, 55 m (docs/units.md, "The scouts"; the
 * Glider block of docs/asset-prompts-3d.md Block 3, read with the
 * Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "The quiet way out, 55 m — a hull that cuts its drive and coasts, still
 * under way at 35 of its 105 m/s (SIG 8 idle, 16 cruise, 1.8 gliding; no
 * weapon; HYD 45). A winged seed, a double samara: a slim grown seed body
 * on the centreline and two broad wings swept aft from one station, one
 * off each flank on a narrow stalk, the starboard wing plainly the larger;
 * each with growth rings across its blade and a stiffening vein along its
 * leading edge; and the muscle-drive tail folded flat along the stem — the
 * model is the hull with its drive cut, which is the state it was grown
 * for. Nearly black: navigation marks only, the wing veins barely showing,
 * and the tail's veins unlit, because they light only while the drive
 * turns." (as #2028 amended it)
 *
 * Accent: the starboard wing, `wing_s` — the larger of the pair.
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
 * −27.5, 36.2 m across the wings' margins and 5.0 m from the keel to the
 * folded tail's forward tip. 20 parts, 3,208 triangles, six materials:
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, `bio_vein` at 0.2,
 * `bio_vein_unlit` and `bio_light`.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over a part, or into it, by rays up onto the one
 * and down onto the other; a leaf's run and widths in plan, square to the
 * line from its root to its tip.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the seed**: a lathe through twelve knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.75 of its beam in
 *   height, 54.5 m from its point at +27.5 to its tail point at −27,
 *   which is inside the knuckle, and closed at both; 6.15 m across and
 *   4.6 m deep where it is fullest, from x = −3 to +5. Named `stem`, as
 *   the part was. Cut with a vertex on the crown (`podBody` `phase`).
 * - **Two growth rings** round it forward of the wings, at x = +23 and
 *   +18: ridges let 0.04 to 0.07 m inside the skin at the beam, standing
 *   0.06 and 0.15 m over the back and 0.05 and 0.20 m under the keel
 *   (`growthRings`). None aft: the tail lies along the after third.
 * - **Two wings at one station**, x = +12, forward of amidships (`finPair`,
 *   `leafFin`): each a leaf on a narrow stalk, rooted on the axis with
 *   its root corners 0.21 m and more inside the flank, dipped 0.05 rad,
 *   swept aft. The starboard wing runs 33.7 m from root to tip, 11.4 m
 *   across its blade and 1.3 m across its stalk, to x = −19 and 18.8 m
 *   off the keel; the port one is the same leaf at 0.92 of it — 31.0 m,
 *   10.5 m and 1.2 m, to x = −16.5 and 17.4 m off the keel.
 * - **Three growth rings across each blade**, at 0.4, 0.6 and 0.8 of its
 *   run along the keel — x = −0.4, −6.6 and −12.8 to starboard, +0.6,
 *   −5.1 and −10.8 to port: ridges lathed round the keel's own axis, so
 *   each lies square to the keel as the stem's do, wrapping the chord the
 *   blade has there less 0.35 m at either edge, and pressed flat. Their
 *   crests stand 0.30, 0.36 and 0.26 m over the starboard blade's top
 *   face and 0.28, 0.33 and 0.24 m over the port one's, and as much
 *   under; their ends dive into the blade inside its margin.
 * - **A stiffening vein inside each leading edge**: one tube of 0.14 m
 *   (0.13 m to port) swept 0.35 m inside the leading margin from the root
 *   to 0.96 of the span, standing 0.10 m over the top face. Its root end
 *   is 0.8 m under the stem's skin and its last station dives, so the six
 *   vertices of its far end lie 0.06 m under the face: neither end shows.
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
 * map on 3 December 2026: mirror 0.87; no waist; no forked reach; one part
 * a side standing 4 m clear, 14.5 m to port and 16.0 m to starboard;
 * nearest plan the Commune's Light Scout at 0.53, its nearest kin; the
 * nearest of another navy's is the Consortium's Thurible at 0.44. What
 * the measure asks of the shape is in pelagia.mjs, over the builders: a
 * stalk under 1.65 m here (3 % of the length), long enough to stand the
 * blade clear of the flank.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **"Plainly the larger" is 0.92, and the mirror was measured before it
 *   was settled.** Most of this plan is wing, so the pair's ratio is most
 *   of its mirror: with the port wing at 0.9 of the starboard a raster of
 *   the model from above read 0.845, under the band, and that raster
 *   reads 0.01 to 0.025 over the baked map; at 0.92 the baked map reads
 *   0.87. The
 *   starboard wing is 2.7 m the longer, 0.9 m the broader and reaches
 *   1.35 m further off the keel, and it alone carries a mark. A port wing
 *   narrowed but not shortened read 0.852 and closed the open water at
 *   its root, and a pair on one shared stalk gained 0.007; neither was
 *   kept.
 * - **A samara's wing on a stalk.** The wing #784 built lay with 22 m of
 *   its root along the flank, which the measure reads as body and the law
 *   calls no fin. Each wing here leaves the flank as a stalk 1.3 m across
 *   and opens abaft it, with open water between its trailing margin and
 *   the stem: the widest point is 0.65 of the run from the root.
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
 *   and the block's plural: `nav_bow` on the crown at x = +20.4, between
 *   the two stem rings, and `nav_wing` on the starboard wing at x = −9.7,
 *   13.0 m off the keel, between its after two rings. Both burn at 1, as
 *   the Spinner's two and the Drifter's one do. None on the port wing:
 *   the mark is on the accent.
 * - **Two stem rings, both forward** (#784), clear of the wings' roots.
 * - **What went.** The port trim vane, `trim_vane_p`, and the unmirrored
 *   plan. Three names moved with the builder: `wing_ring_s0..2` are
 *   `wing_s_ring_0..2` and `wing_vein_s` is `wing_s_vein`, and the port
 *   wing brings `wing_p`, `wing_p_ring_0..2` and `wing_p_vein`. No wing
 *   carries a midrib: the vein and the rings are this leaf's.
 * - **What it cost, declared.** 20 parts where there were 16 and 3,208
 *   triangles where there were 1,754. Four lit parts where there were
 *   three, the port wing's vein being the fourth; `nav_bow` is at
 *   x = +20.4 where it was at +22, and `nav_wing` at x = −9.7 and 13.0 m
 *   off the keel where it was at −15.5 and 9.2 m. The generated outline
 *   has 14 vertices where it had 15. The baked map is 220 by 145 px
 *   where it was 220 by 99, and the plan 678 m² where it was 612 m². The
 *   model is 5.0 m from keel to top where it was 5.4 m; the mean height
 *   on the baked map is 0.54 where it was 0.63, two wings lying low
 *   where one did, and the mean of the rim wash term, 0.55 (1 − h)³, is
 *   0.068 where it was 0.039. 0.61 of the plan is brighter than a linear
 *   luminance of 0.1 on the baked albedo where 0.56 was: the wings are
 *   `algae_membrane`, the navy's one fin ink, and they are most of this
 *   plan. No band binds a plan's value; "nearly black" is the glow
 *   table's.
 *
 * THE LIGHT. SIG 8 is the glow table's first band, "nearly black,
 * navigation marks only", and the block adds "the wing veins barely
 * showing": two buds of `bio_light`, 0.45 m of radius, each seated on the
 * part under it with its centre a quarter-metre over the skin
 * (`lightBuds` `on`), and the two wing veins at a fifth. The audit reads
 * wing_s_vein 8.06 m², wing_p_vein 6.38 m², nav_bow 0.25 m² and nav_wing
 * 0.44 m² — 15.1 m² facing up from four lit parts, and names none hidden
 * or floating. The bake at E(8) = 0.80 reads a raw E of 6.57 and applies
 * ×0.119, 7.6 times the ×1/64 floor docs/models-plan.md §3.2 warns the
 * quiet end about.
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

// Two growth rings forward of the wings' station, let inside the skin at
// the beam so the outline stays the seed's own.
const RING = { tube: 0.3, inset: 0.1 };
pelagia.growthRings(root, ridge, {
  name: 'stem_ring',
  stations: [23, 18].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.3 },
  phase: PHASE,
  cut,
});

// The double samara: two wings at one station, each a leaf on a narrow
// stalk swept aft, with growth rings across its blade and a stiffening
// vein inside its leading edge; the starboard wing the larger.
const WING = { x: 12, y: 0, in: 0.75, t: 0.4, bevel: 0.15 };
pelagia.finPair(
  root,
  { membrane, ridge, vein },
  {
    name: 'wing',
    larger: 's',
    ratio: 0.92,
    root: [WING.x, WING.y, rAt(WING.x) - WING.in],
    tip: [-19, 15.5],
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
    ['nav_wing', 0.45, { at: [-9.7, 1, 13], on: 'wing_s' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'glider-pelagia.glb');
