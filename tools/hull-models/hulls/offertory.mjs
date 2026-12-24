/**
 * The Offertory — the Order's carrier, 120 m (docs/units.md, "Offertory
 * (Slipway)").
 *
 * "UNIT — Offertory (pair with Hadron Knights): the carrier, 120 m — the two
 * that are brought up" (docs/asset-prompts-3d.md, Block 3, the carriers —
 * the block is written from this script, #840). Figures: SIG 18 idle, 48
 * cruise as cone figures, +35 at every launch; no gun at all; 520 hull;
 * 58 m/s; PR 2; 420 nodules and 40 Resonance Crystal; a flight of two
 * Versicles, launched only into the hull's own forward cone.
 *
 * CUT (#2274). The hull wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md). The fore half belongs to the deck and its
 * cradles, so the stones lie along the grip alone, shortening aft as the
 * grip narrows, and the fin rakes as a hilt's spur does. In metres:
 *
 * - `blade_hull` keeps the spar's plan. Its crown stands 2.80 m over a knife
 *   chine at the fullest station, where the flat back stood 2.57, and its
 *   keel line 2.57 under. The deck's underside is at 2.6 and the cradle
 *   floors run from 2.5 to 2.9, starting 2.5 m out, where the skin is at
 *   2.44. So the crown bites 0.20 m into the deck and passes under the
 *   floors. Two facets lie at 8° and fold 14.8° to 15.9° on the keel line,
 *   a join with no line, under the channel and the deck. The flank is
 *   ground at 40° to a shoulder at 0.67 of the half-beam, which turns 27.7°
 *   to 31.9°: at 38° one run of it turned 25.8°.
 * - `blade_spine`, on the deck, is a channel on a level plate (`plateBack`)
 *   on the pressed ridge's top line and plan: 0.84 m over the deck and
 *   1.56 m across from x 13 to 45, running down to 0.45 m at x 9 and 50,
 *   bedded 0.1 m in the deck. `spine_inlay` is the spar it was, closed at
 *   both ends (`closedSpar`): the same plan, top and finish, since a later
 *   band lights it. It shows 42.0 m² from above with the guard's edges,
 *   for 42.1.
 * - `blade_spine_aft` runs from x −52.8, inside the drive, to 9, under the
 *   deck's after edge. Four stones of 5, 6, 7 and 8 m lie in it from x −26.2
 *   to 2.2, each 0.4 m inside its setting at the points; the tallest table
 *   tops out at y 3.73, under the deck's 3.8. From x −49.2 to −37 it is a
 *   level rail at y 1.95, the old ridge's top under `stern_mark`, which lies
 *   on it as it lay: 1.08 m over the crown at the mark and 0.56 m at x −40,
 *   under the fin.
 * - `guard_wing_s` and `_p` lie in the chine's plane, y 0, where the plates
 *   lay at 1.9 under the deck. Rooted in the back (`on: back`), each keeps
 *   its root at z 6, which the hull covers. The ridge is 0.10 of the chord,
 *   0.71 m over the plane at the root. The deck's underside is 1.9 m over it.
 * - Each `guard_edge` is a sheath over the grind from (8.5, 15.5) to the
 *   tip, in the unlit finish, where the strip lay. `wings` carried a part
 *   strip in to the root with the root; it leaves one where it starts now.
 * - The four wing seams keep their plans, as bands round the wing's section
 *   (`wingSeams`).
 * - `dorsal_fin` is rooted at y 1.05 on x −45 to −35 and ends at y 5.25 on
 *   x −46.47 to −41.47: a lean of 0.35 and a tip chord half the foot's. The
 *   `keel` is rooted at y −2.15 on x −5 to 25 and ends at y −5.1 on x −6.03
 *   to 16.47. Both far ends are the boxes'.
 * - 39 parts, 1,864 triangles, seven finishes: `satin_table` is new. No lamp
 *   moved and the plan is the same to the cell.
 *
 * Built, not ported (#840): no approved binary behind it, so every number
 * here is a decision. Metre-true at 120 with no root scale: the bow prism's
 * point is the bow at x 60 and the drive prism's base the stern at −60
 * (`metreTrue` asserts it).
 *
 * The argument is the Lance's cone spent on craft, and the plan says it in
 * three things, forward to aft: a deck the craft leave from, a guard that
 * draws the cone they may leave into, and a grip with the drive.
 *
 * - **The flight deck** (`cradleDeck`, new) is one faceted plate 1.2 m
 *   thick laid over the fore half of the crown from x 8 to 53 — 45 m of the
 *   120 and 32 across, the Antiphon's deck moved forward, because a
 *   Versicle leaves over the bow or not at all (§15, "Launching"). Its prow
 *   is chamfered at 45° either side of a flat nose 10 m across, so the deck
 *   comes to the bow as a wedge. Let into it side by side, their centres at
 *   x 28 and 7.6 m either side of the keel, are the two cradles: each a
 *   well cut to the Versicle's own plan (`hadron.VERSICLE_PLAN`) grown by
 *   0.8 m, point forward, 0.9 m deep to a floor in the Order's dark steel,
 *   and round it a pale-alloy coaming 0.8 m wide and 0.4 m tall. **The
 *   cradles are built empty** (#840; models-plan.md §3.5's states stop
 *   short of the carriers): a craft aboard is not an entity and a craft in
 *   the water is drawn as its own, so a Versicle modelled here would be
 *   drawn twice whenever the flight is out. What the
 *   cradle carries is the craft's outline instead — a dark dagger-shaped
 *   void in the pale deck — which from straight above is the one thing on
 *   the hull that says what it launches. The floor is darker than the deck
 *   and the craft both, so an empty cradle reads as empty by value and not
 *   as a craft sitting in it (Block 2b, rule 2).
 * - **The guard** is `wings` under the Lance's names: each blade's leading
 *   edge at exactly 45° to the keel, running out from under the deck's
 *   after corner at (8, ±16) to the tip at (2, ±22) — so the outline widens
 *   once at the deck and again at the guard and never narrows between them,
 *   the Antiphon's lesson — and the two, extended forward, cross on the keel
 *   at x 24, under the cradles: the wedge ahead of that apex is the cone,
 *   and it holds both cradles' mouths and the whole prow. The launch is
 *   refused outside it; the guard is where the plan says so. 44 m across,
 *   0.367 of the length, the widest thing on the hull, because on an Order
 *   hull the beam is wing. The strip along each leading edge is in the
 *   seam's unlit finish (`ink.satinSeam`, `edge.mat`): the block
 *   lights it under way.
 * - **The grip** has the plan of the rung's blade — a four-facet spar
 *   pressed to 0.55 by 1.6, until the cut ground it (CUT) — fullest at 15 m in beam
 *   under the cradles and drawn to 2.7 m at x −53, where it closes inside
 *   the drive prism: a crystal point 10 m long with its base the stern,
 *   lifted 0.4 m so the after spine's end lies in it, "the drive in the
 *   spine".
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **The bow is the Cantus's.** A plain alloy point 14 m long ahead of the
 *   deck's nose, not an array: this hull has no gun at all, and the
 *   Antiphon's review settled that an unarmed Order hull ends in
 *   `bowPrism` — "the hull saying it has no array, in the place a Knight
 *   would look for one". Its navigation mark is on the deck's nose, on the
 *   centreline between the two sills.
 * - **The launch sills are the resting light.** The block's rest clause is
 *   the 16–35 band's; the Slipway, the yard this hull comes out of, lights
 *   its own launch sill at rest, and a carrier's sill is the same edge. So a
 *   crystal-seam strip 7.1 m long and 0.5 m wide lies along each prow
 *   chamfer ahead of its cradle — where the craft crosses the deck's edge,
 *   and forward, where the cone is loud (models-plan.md §3.3) — with the
 *   bow mark between them and one mark astern on the spine's crown: the
 *   band table's floor row licenses a mark at every band, and the Lance,
 *   whose gate this is, carries the same one.
 * - **What lights under way is built and clad.** The guard's leading edges
 *   and the crystal inlay on the fore spine — the ridge that runs forward
 *   between the two cradles to the prow — carry the seam's unlit finish
 *   (models-plan.md §3.2, rule 2). The launch is +35 on the hull, a
 *   transient, and nothing is modelled for it (rule 3).
 * - **The spine is in two pieces**, as the Antiphon's is, because the deck
 *   cuts it: the fore ridge stands on the deck between the coamings with
 *   its inlay; the after ridge comes out from under the deck's after edge
 *   and runs down the grip onto the drive, uninlaid until the cut set its
 *   stones (CUT).
 *
 * Resting light, all of it forward but for the one mark astern, and the
 * kit's audit clean: the two sills, 2.5 m² each facing up, the bow mark and
 * the stern mark, 1.0 each — 7.0 m² on 2,138 m² of plan (the bake's 34,201
 * mask px at 4 px/m). The bake at E(8.1) = 0.80 — the compass average of
 * the idle 18 (models-plan.md §3.3) — reads raw E 4.28 at the shipped
 * 4 px/m and dims by ×0.186 onto it (3.61 and ×0.223 at intake's 2 px/m),
 * with room either way. At 1 px/m, the squint the carriers are judged at,
 * the deck is 45 px of the 120 and each cradle a dark dart 24 px long in
 * the pale deck. 21 parts, 1,076 triangles, bounds x ±60, y −5.1..5.3, z ±22.
 *
 * PANELS (#919). The median unlit part from above read 7.22 m on a side
 * over sixteen, a cradle coaming, against the hulls' band of 2–6
 * (docs/asset-prompts-3d.md Block 2c; hadron.mjs `ceramicSeams`, "Panels"),
 * on a deck of 942 m² that was bare outside its cradles. Ten seams, each
 * 0.4 m wide standing 0.2 proud and laid on the plate under it, in
 * mirrored pairs, shadow indigo across pale plate: across the deck athwart
 * at x 12 abaft the coamings and at 44 ahead of them, from clear of the
 * fore spine to the deck's edge, and along the keel at z ±14.7 outboard of
 * each coaming from x 16 to 40; across each guard blade athwart at x 4 and
 * 6.5, from the trailing edge to short of the edge strip. The deck's six
 * were alloy across a shadow deck until #2033 (VALUE, below). They show
 * 3.3–12 m² each, so the median lands on a deck seam at 3.46 m over
 * twenty-six; no part moved, no lamp's plan changed, and the outline is
 * what it was. 21 parts and 1,076 triangles become 31 and 1,196, and 1,260
 * since #2255 stepped the deck in under its sills and the guard under its edge.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). Until then the blade and the deck were shadow
 * indigo, most of the plan from above, under alloy ridges and alloy deck
 * seams. The owner picked both swaps from sheets of
 * options: the blade alloy under an indigo ridge, on the Clarion, and a
 * deck alloy over dark wells, here and on the Antiphon, since a deck is
 * body. So `blade_hull` and `flight_deck` are pale alloy, and
 * `blade_spine`, `blade_spine_aft` and the six `deck_seam` strips shadow
 * indigo. The coamings stay alloy, on an alloy deck now, so each reads in
 * relief and its dark-steel floor draws the craft. No part moved and no
 * lamp changed; `diff.mjs offertory-hadron` lists those ten finishes and
 * nothing else.
 */
import { THREE, exportGlb, metreTrue } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 120;
const BOW = L / 2;
const STERN = -L / 2;

/** The blade the Cantus and the Antiphon are cut to: a four-facet section pressed to 0.55 tall by 1.6 wide. */
const BLADE = [0.55, 1.6];

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const table = hadron.ink.satinTable();
const seam = hadron.ink.crystalSeam();
const unlit = hadron.ink.satinSeam();
const node = hadron.ink.resonanceNode();
// The cradle floor: the navy's dark steel, matte as the hulls wear it (Block
// 2b's registry, the structures' `dark_steel` by its hex), the darkest cladding
// on the hull under a pale-alloy deck, so an empty cradle reads as a void from
// straight above.
const floor = hadron.ink.satinSteel();

const root = new THREE.Group();
root.name = 'hadron_offertory';

/**
 * The back's section, this hull's own and the Antiphon's angles (CUT, the
 * header). The crown stands at 0.375 of the half-beam: through the deck's
 * underside on the keel line, and under the cradle floors where they start,
 * 2.5 m out. Its two facets lie at 8°, a join that draws no line, and the
 * flank is ground at 40° to a shoulder that turns about 30°.
 */
const CROWN = 0.375;
const [STEEP, SHALLOW] = [40, 8];
const tan = (deg) => Math.tan((deg * Math.PI) / 180);
const SHOULDER = (tan(STEEP) - CROWN) / (tan(STEEP) - tan(SHALLOW));

/** The stern mark, where it has always lain, and the old after spine's top under it. */
const MARK = { size: [1.0, 0.4, 0.8], x: -48.5, y: 2.05 };
const RAIL = MARK.y - MARK.size[1] / 2 + 0.1;

// The grip, and the body under all of it: 104 m of blade from inside the
// drive at x −53 to inside the bow prism at 51, on the stations the pressed
// spar had, fullest from x 16 to 32 under the cradles.
const back = hadron.bladeBody(root, alloy, {
  profile: [
    [-53, 1.2],
    [-46, 2.6],
    [-34, 4.0],
    [-18, 5.2],
    [0, 6.0],
    [16, 6.6],
    [32, 6.6],
    [44, 5.4],
    [49, 3.2],
    [51, 1.4],
  ],
  facets: 4,
  flat: BLADE,
  ground: { slope: [STEEP, SHALLOW], shoulder: SHOULDER },
});

// The flight deck and its two cradles, empty, cut to the Versicle's plan;
// the sills along the prow chamfers ahead of them (the header).
const DECK_TOP = 3.8;
hadron.cradleDeck(
  root,
  { deck: alloy, rim: alloy, floor, seam },
  {
    outline: [
      [53, 5],
      [42, 16],
      [8, 16],
      [8, -16],
      [42, -16],
      [53, -5],
    ],
    y: DECK_TOP,
    t: 1.2,
    plan: hadron.VERSICLE_PLAN,
    cradle: { x: 28, z: 7.6 },
    clearance: 0.8,
    depth: 0.9,
    floor: { t: 0.4 },
    rim: { width: 0.8, t: 0.4 },
    sill: { a: [52.6, 5.4], b: [47.6, 10.4], width: 0.5, t: 0.3 },
  }
);

// The fore spine on the deck, between the coamings: a channel on the deck's
// top on the pressed ridge's own top line, which runs down to each end, and
// in it the inlay as it was, closed, in the unlit finish — it lights under
// way, up the ridge to the prow.
/** The pressed ridge's top at a station of radius `r`: its axis at 4.1, pressed 0.7. */
const ridgeTop = (r) => 4.1 + r * 0.7 * Math.SQRT1_2;
hadron.spine(
  root,
  { ridge: shadow },
  {
    on: hadron.plateBack({ y: DECK_TOP, from: 8, to: 53, halfBeam: 5 }),
    profile: [
      [9, 0.3, ridgeTop(0.3)],
      [13, 1.1, ridgeTop(1.1)],
      [45, 1.1, ridgeTop(1.1)],
      [50, 0.3, ridgeTop(0.3)],
    ],
    flat: [0.7, 1],
    cut: { proud: ridgeTop(0.3) - DECK_TOP, batter: 1 },
  }
);
hadron.closedSpar(root, 'spine_inlay', unlit, {
  profile: [
    [15, 0.3],
    [18, 0.75],
    [41, 0.75],
    [44, 0.3],
  ],
  y: 4.6,
  flat: [0.5, 1],
});
// The after channel, from under the deck's after edge down the grip into the
// drive. Four stones lie along the grip, each shorter than the one ahead.
// Abaft them the channel is a level rail at the old spine's height, under
// the fin and out to the stern mark, which lies on it as it lay.
const rail = (x) => [x, 1.1, RAIL];
hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    name: 'blade_spine_aft',
    profile: [
      [-52.8, 0.3],
      [-50.5, 0.8],
      rail(MARK.x - 0.7),
      ...back.knots.filter((x) => x > MARK.x - 0.6 && x < -37.1).map(rail),
      rail(-37),
      [-33, 1.8],
      [5, 2.0],
      [9, 0.4],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-26.6, 0.4],
        [2.6, 0.4],
      ],
    },
    stones: [5, 6, 7, 8],
  }
);

// The bow: a plain alloy point, the Cantus's answer for an Order hull with
// no weapon, its tip the bow at x 60; the mark on the deck's nose.
hadron.bowPrism(
  root,
  { alloy, seam },
  {
    x: BOW - 7,
    r: 2.4,
    length: 14,
    mark: { size: [1, 0.4, 0.8], x: 51.6, y: DECK_TOP + 0.15 },
  }
);

// The guard: the leading edge at 45° from under the deck's after corner to
// the tip, the two lines crossing on the keel at x 24 under the cradles
// (the header); the strip along it in the unlit finish.
const wing = hadron.wings(
  root,
  { alloy, crystal },
  {
    on: back,
    ground: { rise: 0.1 },
    name: 'guard_wing',
    edgeName: 'guard_edge',
    outline: [
      [8, 6],
      [18, 6],
      [2, 22],
      [-2, 20],
    ],
    t: 0.9,
    y: 0,
    edge: {
      mat: unlit,
      outline: [
        [8.5, 15.5],
        [2, 22],
        [1.248, 21.623],
        [7.934, 14.934],
      ],
      t: 1.3,
      y: 2.0,
    },
  }
);

// The fin and the keel, ground: thin raked blades rooted in the hull, on the
// stations and to the far ends the boxes had.
hadron.finAndKeel(root, alloy, {
  on: back,
  fin: { x: -40, y: 3.0, length: 10, height: 4.5 },
  keel: { x: 10, y: -3.6, length: 30, height: 3 },
  t: 0.8,
  cut: { rake: 0.35, tip: 0.5, keel: { rake: 0.35, tip: 0.75 } },
});

// The drive: a crystal point in the spine's line, its base the stern at
// x −60; no ring, and the one mark astern on the after spine's crown.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: STERN + 5,
    y: 0.4,
    r: 3.0,
    facets: 4,
    taper: 0,
    length: 10,
    mat: crystal,
    ring: false,
    mark: { mat: seam, ...MARK },
  }
);

// Metre-true as drawn: 120 from the drive's base to the bow prism's point.
metreTrue(root, L, { drawn: L });

// Seams across the flight deck and the guard (PANELS, the header), shadow
// across pale plate: on the deck abaft and ahead of the coamings and along
// their outboard side, and across the guard blades athwart.
hadron.ceramicSeams(root, shadow, {
  name: 'deck_seam',
  on: 'flight_deck',
  pairs: [
    ['0', [12, 1.7], [12, 15.5]],
    ['1', [44, 1.7], [44, 13.5]],
    ['2', [16, 14.7], [40, 14.7]],
  ],
});
hadron.wingSeams(root, shadow, {
  name: 'wing_seam',
  on: wing,
  pairs: [
    ['0', [4, 12.1], [4, 18.4]],
    ['1', [6.5, 8.6], [6.5, 15.9]],
  ],
});

await exportGlb(root, 'offertory-hadron.glb');
