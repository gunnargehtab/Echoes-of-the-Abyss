/**
 * The Chorister, the Commune's — the cohort hull, 50 m (docs/units.md; the
 * Chorister block of docs/asset-prompts-3d.md Block 3, read with the
 * Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "The cohort hull, 50 m — the shortest and cheapest hull in the roster,
 * grown chitin over a pressure bladder (SIG 16 idle, 24 cruise). Three
 * overlapping segments with the bladder showing through the middle one as
 * a paler dome, a rostrum, a telson, folded walking limbs, one small
 * dorsal spine-gun off the centreline. Dim: a short row of photophores
 * along one flank and one on the other, in a pattern that repeats on
 * neither side." — said the Commune's way: "in plan, one smooth body … a
 * few large fins or leaves trailing aft with open water between them and
 * the body; no bristled edge; symmetric as a fish is, paired fins at one
 * station with one of the pair the larger."
 *
 * The block is written for the Directorate, whose hull it pairs with, and
 * the paragraph after it hands the same cohort plan to each navy in its
 * own shape language. The law says what the Commune makes of two of its
 * nouns (docs/factions.md "The Commune"): "Where a Block 3 kind asks for
 * segments, the Commune draws them as growth rings inside a smooth
 * outline, in value, not in the outline", and "Where a shared kind's plan
 * gives limbs, as the Chorister's folded walking limbs, the Commune grows
 * them as one pair of fins."
 *
 * Accent: the starboard walking fin, `walking_fin_s` — its tip drawn out 5.5 m aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). Until then this file
 * was a port of the approved export (#649): three lobes in a row with a
 * waist at each join, the middle one membrane, a rostrum cone, a tail
 * cone, two pectorals, two flukes and a dorsal leaf. The law's measure
 * read a 52 % pinch on it, no accent, no part standing clear, and its
 * nearest plan the Directorate's Chorister at 0.75. The block did not move; every number
 * below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 50 m along +X, the hull axis at y = 0: the body's own
 * points are the bow at +25 and the stern at −25, 28.9 m across the fins'
 * margins and 9.82 m from the keel to the bladder's crown. 15 parts, 3,130
 * triangles, five materials: `chitin_hull`, `growth_ridge`,
 * `algae_membrane`, `spore_pod` and `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body, or
 * onto the window where it is the skin; a leaf's run and width in plan,
 * square to the line from its root to its tip, and its stalk square to
 * the stalk's own run.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the seed**: a lathe through nine knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.62 of its beam in
 *   height, 50 m from point to point and closed at both, 14.0 m across
 *   and 8.68 m deep where it is fullest at x = +3. The rostrum and the
 *   telson are its own two points: 2.8 m across at x = +23 and 2.2 m
 *   across at x = −19, with no part set on either.
 * - **The spine-gun**, `spine_gun`: a cone of ridge 8.6 m long and 1.2 m
 *   across its butt, lying level along the fore segment's back 1.7 m to
 *   port of the keel line. Its butt is under the skin 0.38 m ahead of
 *   the fore ring, its crest leaves the back at x = +12.8, and its point
 *   stands at x = +20, 1.37 m over the back, where the body is 3.05 m
 *   off the keel: inside the outline.
 * - **Two growth rings** round the body at x = +10.5 and −4.5, which
 *   make its three segments: ridges 1.0 and 1.3 m long, let 0.33 and
 *   0.39 m inside the skin at the beam so the outline from above is the
 *   body's own, and pressed less than the body so they stand 0.52 and
 *   0.46 m over the back at the most and as much under the keel
 *   (`growthRings`).
 * - **The bladder's window**, `bladder_window`: the middle segment's skin
 *   thin over the bladder, a leaf of membrane risen out of the back
 *   between the rings (`mantle`). It stands proud of the chitin from
 *   x = −3.4 to +9.1 on the keel line, 12.5 m, and 9.3 m across at its
 *   widest, its crown 0.62 m over the body's. `window_rim`, a bead of
 *   ridge 0.44 m through, runs round where it rises and stands 0.27 m
 *   over the skin at the most.
 * - **The bladder**, `bladder_bud`: a dome of `spore_pod` 4.0 m across
 *   on the window, centred at x = +3.4 and 0.9 m to starboard of the
 *   keel line, its crown 0.65 m over the window under it and the highest
 *   point of the hull.
 * - **One pair of walking fins at one station**, x = −8, abaft the
 *   bladder (`finPair`, `leafFin`): each a leaf on a stalk 1.2 m across,
 *   rooted 0.6 m under the axis with its root corners 0.32 to 0.58 m
 *   inside the flank, dipped 0.08 rad and trailing aft. Both are one
 *   leaf, 5.6 to 5.7 m across the blade. The port one runs 14.4 m from root to
 *   tip, to x = −19.0, its margin 13.6 m off the keel. The starboard
 *   one's tip is drawn out: 20.2 m from root to tip, to x = −24.5 and
 *   15.3 m off the keel. Each carries a ridge midrib.
 * - **Four photophores**, below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds
 * are large, each at least 15 % of the length"): two, the walking fins,
 * 14.4 and 20.2 m of 50. Each tapers to a point, has its tip 11.0 and
 * 16.5 m aft of its root, and leaves open water between itself and the
 * body: rays down at x = −10, −14 and −18 find 1.9, 4.7 and 8.6 m
 * between the body's edge and the starboard fin's inboard margin, and
 * 1.9, 4.7 and 9.3 m to port. Nothing else reaches the outline. The
 * window and the spine-gun are longer than 15 % of the length and lie on
 * the back, inside the body's own edge.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs chorister-pelagia` read
 * the baked map on 4 December 2026: mirror 0.93; fill 0.37; no waist; no
 * forked reach; one part a side standing 4 m clear, 11.5 m to port and
 * 14.9 m to starboard; nearest plan the Commune's Verger at 0.76, its
 * nearest kin, under the 0.85 at which two kinds read as one. The
 * measure counts waists over the middle 70 % of the length. Sliced by
 * hand over all of it, rays down on the body every 0.25 m, the beam only
 * rises from the stern to x = +3 and only falls from there to the bow:
 * no station of 200 reverses by a centimetre. The nearest of another
 * navy's is the Directorate's Chorister at 0.636, 0.127 under the
 * Verger. What the measure asks of the shape is in pelagia.mjs, over the
 * builders: a stalk under 1.5 m here (3 % of the length).
 *
 * THE DRIFTER'S FIELDED SIBLING. The Verger's is a dormant variant,
 * which nothing loads (docs/models-plan.md §3.4). Of the plans a player
 * can field the nearest to this one is the Drifter's at 0.752, then the
 * Runner's at 0.638. Until this hull the Drifter's nearest fielded plan
 * was another navy's, the Consortium's Cruiser at 0.680
 * (hulls/drifter.mjs); it is this one now, 0.072 over that. The two are
 * one skeleton, a seed pod with one pair of leaves abaft amidships, and
 * are told apart by four things a player can point at. The Drifter ends
 * in a crescent fluke 12.5 m across and this hull in its own point, with
 * no fluke. This hull's fins run to within 0.5 m of the stern's station,
 * 0.40 of the length, where the Drifter's vanes end 8 m short of its
 * stern. Its back carries one pale window with a paler dome in it, where
 * the Drifter's carries two dark shells side by side. And it is 25 px
 * long at the floor (0.5 px/m) where the Drifter is 31.
 *
 * 2D STUDY. The plan was drawn in 2D and read against the live roster
 * before a part was built. It predicted mirror 0.904, the Verger at
 * 0.756, the Drifter at 0.736 and the Directorate's Chorister at 0.637;
 * the bake reads 0.926, 0.763, 0.752 and 0.636. The study's first cut of
 * this plan read 0.829 to the Verger, too near the 0.85 at which two
 * kinds read as one, and a grid of fin placements gave this one: the
 * root at x = −8, the undrawn tip at x = −19 and 13 m off the keel.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The segments are rings and the middle one a window.** Two rings
 *   make three segments in value. "The bladder showing through the
 *   middle one" is the window's membrane, a step paler than the chitin,
 *   with the bladder's crown through it a step paler again.
 * - **The rostrum and the telson are the body's points.** A cone set on
 *   either end is a second part in the outline, and the first rule is
 *   one smooth body.
 * - **One pair of fins, abaft the bladder, starboard's tip drawn.** Both
 *   are one leaf to 0.7 of its run, and the starboard one's tip is drawn
 *   6 m along the way its midline is running (`finPair` `drawn`). In
 *   plan it is 5.8 m longer from root to tip than the port one, 2.9 px
 *   at the floor.
 * - **No fluke.** The block names none, and the units entry gives this
 *   hull "no engine to speak of".
 * - **The row of photophores is to port and the one to starboard**,
 *   which the block leaves open.
 * - **What went.** `rostrum` and `stem_tail`, the two cones; `fluke_s`
 *   and `fluke_p`; `dorsal_leaf`; `dorsal_vein`, `nav_bow` and
 *   `nav_dorsal`, the export's three lamps, which were not the block's;
 *   `bio_vein` from the materials. The lobes' own names went with the
 *   lobes.
 * - **What it cost, declared.** 15 parts where there were 18 and 3,130
 *   triangles where there were 1,048. The baked map is 200 by 116 px
 *   where it was 200 by 86, and the plan 530 m² where it was 477 m²,
 *   counted on the baked albedo's alpha at 128 of 255 and over. The
 *   model is 9.82 m from keel to top where it was 11.23 m over its
 *   dorsal leaf, and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.048 where it was 0.052.
 *   This variant carries no generated outline: the kind's is cut from
 *   the Directorate's file. Its two fins are blades to the client's High
 *   surface, 3.60 and 2.55 depths long over the 2.35 `SURFACE` draws its
 *   line at (factions/pelagia.mjs), as its two flukes were at 2.49: two
 *   blades before and two now.
 *
 * THE VALUE. 0.39 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where main's was 0.47: 206 m² of 530 where it was
 * 222 m² of 477. The fins and the window are what is pale now, where the
 * whole middle lobe and four membranes were.
 *
 * THE LIGHT. SIG 16 is the glow table's second band, "dim accent-colour
 * running lights along the hull line", and the block's "a short row of
 * photophores along one flank and one on the other": four buds of
 * `bio_light`.
 * `photophore_port_1..3` are a row down the port flank beside the
 * window at x = +7.5, +3.0 and −1.5, a pitch of 4.5 m, on the line 0.82
 * of the half-beam off the keel, and 0.83, 0.90 and 0.74 m across, each
 * a size of its own. `photophore_starboard` is on the after segment at
 * x = −12, 1.95 m off the keel and 0.83 m across. Each is seated on the
 * body with its centre 0.27 to 0.33 m over the skin (`lightBuds` `on`).
 * Nothing answers the row across the keel, and the one to starboard has
 * no partner to port.
 *
 * Resting strengths against main's: `bio_light` burns at 1, as main's
 * two marks did, and the conn view keeps that as each lamp's resting
 * glow (rosterModels.ts `recolor`). Main's third lamp, the crest vein of
 * `bio_vein` at 1, is gone and nothing burns in its place. The audit
 * reads 1.6 m² facing up from four lit parts and names none hidden or
 * floating. The bake at E(16) = 1.41 reads a raw E of 3.00 and applies
 * ×0.469, where main's read 5.01 and ×0.280: the band is kept, and the
 * gain is 30 times the ×1/64 floor.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs chorister-pelagia`): 18
 * pairs meet and every one is a mount: the body with each ring, the
 * window, its rim, the bladder, each fin and midrib, the spine-gun and
 * each photophore; the window with its rim and the bladder; each fin
 * with its midrib. No photophore meets a ring, the rim or the window.
 * Nothing is sealed inside another part: every part's vertices were
 * tested by ray parity against the body, the window, the rim and the
 * fins, and the largest share inside is the spine-gun's, six of seven
 * in the body with its point outside.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `walking_fin_p`
 * and `photophore_port_*` are at −z, and the spine-gun is to port.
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
const L = 50;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const spore = pelagia.ink.sporePod();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'commune_chorister';

/** The body's knots, `[x, r]` stern first: a seed, fullest a little forward of amidships. */
const SQUASH = 0.62;
const PROFILE = pelagia.fairedProfile([
  [STERN, 0],
  [-19, 1.12],
  [-10, 3.85],
  [-3, 6.3],
  [3, 7],
  [11, 6.16],
  [19, 3.5],
  [23, 1.4],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The body's back at `(x, z)`, on its facets as cut. */
const bodyBack = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "Three overlapping segments", in value: two growth rings round the one
// body, let inside the skin at the beam so the outline from above is the
// body's own, and pressed less than it so they stand over the back.
const RING = { tube: 0.4, inset: 0.14 };
const RINGS = [10.5, -4.5];
pelagia.growthRings(root, ridge, {
  stations: RINGS.map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.4 },
  cut,
});

// "The bladder showing through the middle one as a paler dome": the middle
// segment's skin thin over the bladder, a leaf of membrane risen out of the
// back between the two rings with a ridge round where it rises, and the
// bladder's crown through it, a dome of spore pale off the keel line.
const WINDOW = pelagia.fairedProfile([
  [-4.4, 0],
  [-3.4, 3.6],
  [-1, 5],
  [3, 5.4],
  [7, 5],
  [9.4, 3.6],
  [10.4, 0],
]);
const window = pelagia.mantle(
  root,
  { skin: membrane, vein: ridge },
  {
    name: 'bladder_window',
    profile: WINDOW,
    squash: 0.62,
    lift: 1.6,
    under: bodyBack,
    ring: { name: 'window_rim', r: 0.22, steps: 48 },
    cut,
  }
);
const back = (x, z = 0) => Math.max(bodyBack(x, z), window.back(x, z));
const BLADDER = { x: 3.4, z: 0.9, r: 2.0, squash: 0.6, sink: 0.55 };
pelagia.bud(root, spore, {
  name: 'bladder_bud',
  x: BLADDER.x,
  y: back(BLADDER.x, BLADDER.z) - BLADDER.sink,
  z: BLADDER.z,
  r: BLADDER.r,
  squash: BLADDER.squash,
  cut,
});

// "Folded walking limbs", grown as the law grows them: one pair of fins at
// one station abaft the bladder, each a leaf on a narrow stalk trailing
// aft, starboard's tip drawn out.
const FIN = { x: -8, y: -0.6, in: 0.45 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'walking_fin',
    larger: 's',
    drawn: { from: 0.7, by: 6 },
    root: [FIN.x, FIN.y, rAt(FIN.x) - FIN.in],
    tip: [-19, 13],
    width: 5.5,
    at: 0.55,
    sweep: 0.14,
    stalk: { width: 1.2, length: 0.2 },
    t: 0.3,
    bevel: 0.12,
    dip: 0.08,
    midrib: { r: 0.2 },
    cut,
  }
);

// "One small dorsal spine-gun off the centreline": a spine of ridge lying
// along the fore segment's back, to port of the keel line, its butt under
// the skin and its point standing over the bow.
pelagia.nose(root, ridge, {
  name: 'spine_gun',
  tip: 20,
  y: 2.9,
  z: -1.7,
  r: 0.65,
  length: 8.6,
  cut,
});

// "Dim: a short row of photophores along one flank and one on the other":
// three down the port flank beside the bladder and one on the after
// segment to starboard.
const LINE = 0.82;
const photophore = (name, x, f, r) => {
  const z = f * rAt(x);
  return [name, r, { at: [x, back(x, z) + 0.3, z], on: 'pod_body' }];
};
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    photophore('photophore_port_1', 7.5, -LINE, 0.5),
    photophore('photophore_port_2', 3, -LINE, 0.55),
    photophore('photophore_port_3', -1.5, -LINE, 0.45),
    photophore('photophore_starboard', -12, 0.6, 0.5),
  ],
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'chorister-pelagia.glb');
