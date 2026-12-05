/**
 * The Chorister, the Commune's — the cohort hull, 50 m (docs/units.md; the
 * Chorister block of docs/asset-prompts-3d.md Block 3, read with the
 * Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "… the cohort hull, 50 m — the shortest and cheapest hull in the
 * roster, grown chitin over a pressure bladder (SIG 16 idle, 24 cruise).
 * Three overlapping segments with the bladder showing through the middle
 * one as a paler dome, a rostrum, a telson, folded walking limbs, one
 * small dorsal spine-gun off the centreline. Dim: a short row of
 * photophores along one flank and one on the other, in a pattern that
 * repeats on neither side." — said the Commune's way: "In plan, one
 * smooth body, or buds with open stem between them, never a row of
 * segments; a few large fins or leaves trailing aft with open water
 * between them and the body; no bristled edge; symmetric as a fish is,
 * paired fins at one station with one of the pair the larger, and a
 * stem's leaves alternating a side at a time."
 *
 * The block is quoted whole but for its label, "UNIT — Chorister (pair
 * with Directorate):", which is the one ellipsis in it. The FACTION block
 * is quoted in its plan sentence, the block's last, whole and with no
 * elision.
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
 * Accent: the starboard walking fin, `walking_fin_s` — its tip drawn out 5.7 m aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). Until then this file
 * was a port of the approved export (#649): three lobes in a row with a
 * waist at each join, the middle one membrane, a rostrum cone, a tail
 * cone, two pectorals, two flukes and a dorsal leaf. The law's measure
 * read a 52 % pinch on it, no accent, no part standing clear, and its
 * nearest plan the Directorate's Chorister at 0.75. The block did not
 * move; every number below is a shape decision, and "WHAT THE BLOCK DID
 * NOT SAY" lists them. Metre-true at 50 m along +X, the hull axis at
 * y = 0: the body's own points are the bow at +25 and the stern at −25,
 * 28.7 m across the fins' margins, 9.82 m from the keel to the bladder's
 * crown and 10.09 m from the fore ring's underside to it. 14 parts, 3,238
 * triangles, five materials: `chitin_hull`, `growth_ridge`,
 * `algae_membrane`, `spore_pod` and `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry, and each names its measure where it
 * is not one of these: a part's box from its vertices in the model's
 * frame; a height over the back by a ray down onto the body, or onto the
 * window where it is the skin; a width across a station, and the open
 * water between two parts, by rays down every centimetre across it; a
 * leaf's run in plan from the middle of its root to its tip, and its
 * width square to that line. What was not read off the built file is the
 * 2D study's figures (2D STUDY) and what this header says of main's
 * model and of this hull's first build.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, a bladder with a tail**: a lathe through ten knots faired
 *   on a monotone cubic (`fairedProfile`), pressed to 0.62 of its beam in
 *   height, 50 m from point to point and closed at both, 14.0 m across
 *   and 8.68 m deep where it is fullest at x = +3. It is bluff forward
 *   and drawn out long astern: 3 m abaft the bow it is 7.0 m across, half
 *   its beam, and 3 m ahead of the stern 1.1 m. The rostrum and the
 *   telson are its own two points, with no part set on either: the
 *   rostrum a beak over the bow's last 2 m, 5.2 m across at x = +23 and
 *   2.8 m at +24, and the telson 2.2 m across at x = −19.
 * - **The spine-gun**, `spine_gun`: a cone of ridge 8.6 m long and 1.2 m
 *   across its butt, lying level along the fore segment's back 1.7 m to
 *   port of the keel line. Its butt is under the skin 2.9 m ahead of
 *   the fore ring, its crest leaves the back at x = +16.4, and its point
 *   stands at x = +22.5, 1.33 m over the back, where the body's edge is
 *   3.10 m off the keel: inside the outline from above. From the conn
 *   view its point stands outside the silhouette (THE PITCH).
 * - **Two growth rings** round the body at x = +10.5 and −4.5, which
 *   make its three segments: ridges 1.0 and 1.2 m long, let inside the
 *   skin at the beam so the outline from above is the body's own. By a
 *   ray along z from each ring vertex within a metre of the axis's
 *   height to the body, none comes nearer the skin than 0.26 and
 *   0.27 m; from above, the ring's outline stays 0.35 and 0.30 m inside
 *   the body's at the least. They are pressed less than the body, so
 *   they stand 0.57 and 0.48 m over the back at the most and as much
 *   under the keel (`growthRings`).
 * - **The bladder's window**, `bladder_window`: the middle segment's own
 *   skin, thin over the bladder, membrane where the rest is chitin and
 *   risen out of the back between the rings (`mantle`). It stands proud
 *   of the chitin from x = −3.4 to +8.8 on the keel line, 12.2 m, and
 *   9.3 m across at its widest, its crown 0.62 m over the body's.
 *   `window_rim`, a bead of ridge 0.44 m through, runs round where it
 *   rises and stands 0.28 m over the skin at the most.
 * - **The bladder**, `bladder_bud`: a dome of `spore_pod` 4.0 m across
 *   on the window, centred at x = +3.4 and 0.9 m to starboard of the
 *   keel line, its crown 0.65 m over the window under it and the highest
 *   point of the hull.
 * - **One pair of walking fins at one station**, x = −7, abaft the
 *   bladder (`finPair`, `leafFin`): each a leaf on a stalk 1.2 m across,
 *   rooted 0.6 m under the axis with its root corners 0.35 to 0.61 m
 *   inside the flank, dipped 0.08 rad and trailing aft. Both are one
 *   leaf, 5.5 to 5.6 m across the blade. A fin's run is measured in
 *   plan from the middle of its root, at x = −7 and 4.56 m off the
 *   keel, to its tip. The port one runs 14.6 m, to x = −19.0, its
 *   margin 13.8 m off the keel. The starboard one's tip is drawn out:
 *   20.5 m, to x = −24.7 and 14.9 m off the keel. Each carries a ridge
 *   midrib.
 * - **Three photophores**, below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds are
 * large, each at least 15 % of the length"): two, the walking fins, 14.6
 * and 20.5 m of 50 by that run. Each tapers to a point, has its tip 12.0
 * and 17.7 m aft of its root's station, x = −7, and leaves open water
 * between itself and the body: across x = −10, −14 and −18 there are
 * 2.62, 5.00 and 8.75 m between the body's edge and the starboard fin's
 * inboard margin, and 2.61, 5.00 and 9.64 m to port. Nothing else reaches
 * the outline. "The rule binds fins, leaves and fronds", the law goes on,
 * and two parts here are longer than 15 % of the length and are none of
 * the three: the window, 12.2 m and 24 %, is the middle segment's skin,
 * and the spine-gun, 8.6 m and 17 %, is the kind's one weapon. Both lie
 * on the back, inside the body's own edge.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs chorister-pelagia` read
 * the baked map on 4 December 2026: mirror 0.92; fill 0.39; no waist; no
 * forked reach; one part a side standing 4 m clear, 11.5 m to port and
 * 14.6 m to starboard; nearest plan the Commune's Verger at 0.75, its
 * nearest kin, under the 0.85 at which two kinds read as one. The
 * measure counts waists over the middle 70 % of the length. Sliced by
 * hand over all of it, rays down on the body every 0.25 m, the beam only
 * rises from the stern to x = +3 and only falls from there to the bow:
 * no station of 200 reverses by a centimetre. The nearest of another
 * navy's is the Knights' Harvester at 0.642, then the Directorate's
 * Chorister at 0.637: 0.105 under the Verger. What the measure asks of
 * the shape is in pelagia.mjs, over the builders: a stalk under 1.5 m
 * here (3 % of the length).
 *
 * THE DRIFTER'S FIELDED SIBLING. The Verger's is a dormant variant,
 * which nothing loads (docs/models-plan.md §3.4). Of the plans a player
 * can field the nearest to this one is the Drifter's at 0.718, then the
 * Cruiser's at 0.626 and the Runner's at 0.614. Until this hull the
 * Drifter's nearest fielded plan was another navy's, the Consortium's
 * Cruiser at 0.680 (hulls/drifter.mjs); it is this one now, 0.038 over
 * that. The two are one skeleton, a seed pod with one pair of leaves
 * abaft amidships, and three things in the outline tell them apart.
 * The Drifter ends in a crescent fluke 12.5 m across and this hull in
 * its own point, with no fluke. This hull's starboard fin runs 20.5 m,
 * 0.41 of the length, to within 0.4 m of the stern's station, where the
 * Drifter's vanes end 8 m short of its stern. And the bow: the Drifter
 * is a spindle, 3.6 m across 3 m abaft its bow, a quarter of its beam,
 * where this hull is 7.0 m across at the same station, half its beam.
 * The bow is the cohort's own: the roster's slowest combat hull, with
 * "no engine to speak of" (docs/units.md), is a bladder with a tail and
 * not a dart. At the floor (0.5 px/m) the second pixel from the bow
 * carries 3.4 px of ink where the Drifter's carries 1.8.
 *
 * Two more differences are not outline and are not counted as one. The
 * back carries one pale window with a paler dome in it, where the
 * Drifter's carries two dark shells side by side: value. And this hull
 * is 25 px long at the floor where the Drifter is 31: size, which the
 * law's finding of 2 December does not take for a difference of kind
 * (docs/factions.md: the three shared kinds "differed mostly by size").
 *
 * 2D STUDY. The study's rasters are not kept in the repository: its
 * figures, here and wherever this header quotes them, are the author's
 * record and not a reading a command reproduces. The plan was drawn in 2D
 * and read against the live roster before a part was built, twice. The
 * first plan was a seed pointed at both ends with its fins rooted at
 * x = −8: it predicted mirror 0.904, the Verger at 0.756, the Drifter at
 * 0.736 and the Directorate's Chorister at 0.637, and its bake read
 * 0.926, 0.763, 0.752 and 0.636. The review of that build asked for one
 * more difference from the Drifter in the outline, one that belongs to
 * the cohort's role, and the second study read 47 variants of three kinds
 * against the roster as it then stood: round-ended paddles for fins, a
 * broader body, and a bluff bow. A body 16 m across or broader took the
 * Drifter under 0.70, the floor this hull keeps over the Consortium
 * Cruiser's 0.680. Paddles alone held every band, the Drifter at 0.732,
 * and with a bluff bow as well took it to 0.695, so one of the two could
 * be had; the bow is the body's own end and the one that says slow.
 * Fullest forward as well, at x = +8, read 0.690. The plan taken is the
 * first plan with its knots from x = +11 forward fuller and its fins'
 * root a metre forward, at x = −7, which holds the Drifter. It predicted
 * mirror 0.930, the Verger at 0.746, the Drifter at 0.723 and the nearest
 * of another navy's the Knights' Harvester at 0.641; the bake reads
 * 0.922, 0.747, 0.718 and 0.642. No other row of the roster moved a band
 * or a nearest plan for it.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The segments are rings and the middle one a window.** Two rings
 *   make three segments in value. "the bladder showing through the
 *   middle one" is the window's membrane, a step paler than the chitin,
 *   with the bladder's crown through it a step paler again.
 * - **The rostrum and the telson are the body's points.** A cone set on
 *   either end is a second part in the outline, and the first rule is
 *   one smooth body. That reduces the block's rostrum to the body's
 *   last 2 m, a beak 5.2 m across at x = +23, and it is no part of its
 *   own.
 * - **A bluff bow.** The block gives a rostrum and says nothing of the
 *   bow behind it. It is blunt, with the rostrum a short beak on it (THE
 *   DRIFTER'S FIELDED SIBLING).
 * - **One pair of fins, abaft the bladder, starboard's tip drawn.** Both
 *   are one leaf to 0.7 of its run, and the starboard one's tip is drawn
 *   6 m along the way its midline is running (`finPair` `drawn`). In
 *   plan it is 5.85 m longer than the port one by the run above, the
 *   middle of the root to the tip, and its tip 5.66 m further aft,
 *   2.8 px at the floor.
 * - **No fluke.** The block names none, and the units entry gives this
 *   hull "no engine to speak of".
 * - **The row of photophores is two, to port, and the one is to
 *   starboard.** The block leaves the side open and gives the row no
 *   count. The first build's row of three stood over the far outline from
 *   the conn view's side, which this file reads as the rank the law's
 *   third rule refuses; the row is two, and low (THE LIGHT).
 * - **What went.** `rostrum` and `stem_tail`, the two cones; `fluke_s`
 *   and `fluke_p`; `dorsal_leaf`; `dorsal_vein`, `nav_bow` and
 *   `nav_dorsal`, the export's three lamps, which were not the block's;
 *   `bio_vein` from the materials. The lobes' own names went with the
 *   lobes.
 * - **What it cost, declared.** 14 parts where there were 18 and 3,238
 *   triangles where there were 1,048. The baked map is 200 by 115 px
 *   where it was 200 by 86, and the plan 563 m² where it was 477 m²,
 *   counted on the baked albedo's alpha at 128 of 255 and over. The
 *   model's box is 10.09 m tall where it was 11.23 m over its dorsal
 *   leaf, and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.043 where it was 0.052.
 *   This variant carries no generated outline: the kind's is cut from
 *   the Directorate's file. Its two fins are blades to the client's High
 *   surface, 3.70 and 2.64 depths long over the 2.35 `SURFACE` draws its
 *   line at (factions/pelagia.mjs), as its two flukes were at 2.49: two
 *   blades before and two now.
 *
 * THE VALUE. 0.37 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where main's was 0.47: 206 m² of 563 where it was
 * 222 m² of 477. The fins and the window are what is pale now, where the
 * whole middle lobe and four membranes were.
 *
 * THE LIGHT. SIG 16 is the glow table's second band, "Dim accent-colour
 * running lights along the hull line", and the block's "a short row of
 * photophores along one flank and one on the other": three buds of
 * `bio_light`, all one size (`rimBuds`), each 0.72 to 0.76 m along the
 * keel and 0.71 to 0.72 m across it over its box, 0.77 to 0.78 m on its
 * widest chord in plan, and 0.68 m tall, seated on the body with its
 * centre 0.04 to 0.07 m over the skin. `photophore_p0` and
 * `photophore_p1` are the row, on the port flank off the window's two
 * ends at x = +8.0 and −2.5, 10.5 m apart, 4.9 and 4.6 m off the keel,
 * which is 0.72 of the half-beam at each. `photophore_s0` is on the after
 * segment at x = −12.0, 2.3 m off the keel. Nothing answers the row
 * across the keel, and the one to starboard has no partner to port.
 *
 * Two to port, and low. The law's third rule is headed "No bristled edge"
 * and says "No rank of three or more small parts runs along a flank." An
 * edge is the outline's, so this file reads a rank on the outline: three
 * or more small parts down one flank that stand on the hull's outline or
 * clear of it, from above or from the conn view at its home pitch (THE
 * PITCH). That is this file's reading and not the rule's words, and by it
 * a part that lies wholly inside the outline is in no rank. This hull's
 * first build carried three there, 4.5 m apart on one line and a metre
 * tall, and the review read them as that rank: from the conn view's side
 * (55° of pitch from +Z, where the far outline at a station is the hull's
 * greatest y cos 55° − z sin 55°) they stood 0.40 to 0.50 m over the far
 * outline. These two stand 0.11 and 0.08 m under it. From −Z, where the
 * upright is y cos 55° + z sin 55°, `photophore_s0` is the lamp by the
 * far edge, and it stands over the body's own: at x = −12.1 its top is at
 * 2.93 m, the body's far edge at 2.82 m, 0.11 m under it, and the
 * starboard fin's outer margin, the hull's far outline at that station,
 * at 9.79 m. On a raster at 0.02 m a pixel 0.04 m² of the lamp lies
 * outside the silhouette of the body and the fins, over the water between
 * the body and the fin. It is one part and no rank. The row stays two:
 * the reading would let a third lamp lie inside the outline, the block's
 * "a short row" gives no count, and this build adds none. At the floor,
 * 0.5 px to the metre, a bud 0.78 m across is under 0.4 px: the three
 * lamps do not read there, and are the conn view's.
 *
 * THE PITCH. The conn view is read at its home pitch only, 55° below the
 * horizontal (`HOME_PITCH_DEG`,
 * packages/frontend/src/game/PerspectiveView.ts). The camera pitches from
 * 10° to 88° on a map (`PITCH_MIN_DEG` and `PITCH_MAX_DEG` there), and
 * from −60°, looking up, in the free-water study (`STUDY_PITCH_MIN_DEG`),
 * which this file does not read. At 55° itself one part of this hull
 * stands outside its silhouette from seven of the twelve bearings. It
 * was read again on 5 December 2026 on a raster: every part drawn
 * orthographic at 0.02 m a pixel against the silhouette of `pod_body` and
 * the two fins with their midribs, the hull turned to twelve bearings 30°
 * apart, at 55, 50, 45, 35 and 20° of pitch. At bearing 0° the camera is
 * on +Z, off the starboard beam; at 90° it is astern, and at 180° on −Z.
 * A part stands outside when a pixel of it is off the silhouette, and a
 * distance off it is from the farthest such pixel to the nearest pixel
 * of the silhouette. Nine parts are neither the body nor a fin: the two
 * rings, the window, its rim, the bladder, the spine-gun and the three
 * lamps.
 *
 * - **At 55°** one part stands outside from seven of the twelve
 *   bearings, and none from the other five. From 0° to 90° it is the
 *   spine-gun's point, over the bow's far edge: 0.17 m off the
 *   silhouette from +Z, 0.52 m at 30°, 0.58 m at 60° and 0.32 m from
 *   astern. The point is finer than a pixel, and its tip vertex stands
 *   0.23, 0.57, 0.62 and 0.42 m off. At 180°, 210° and 240° it is
 *   `photophore_s0`, by 0.10, 0.12 and 0.03 m. One part is no rank by
 *   this file's reading.
 * - **At 50°** the gun or a lamp stands outside from nine of the twelve,
 *   the farthest the gun's point, 0.72 m. From +Z it is the gun and both
 *   port lamps, three parts down the far flank: read at 50°, a rank by
 *   this file's reading.
 * - **At 45°** the growth rings and the window's rim too: up to six
 *   parts at one bearing, from +Z, one ring of them by a single pixel;
 *   the farthest 0.90 m.
 * - **At 35°** the window and the bladder too: up to seven, 1.06 m.
 * - **At 20°** up to eight of the nine, 1.06 m.
 *
 * Resting strengths against main's: `bio_light` burns at 1, as main's
 * two marks did, and the conn view keeps that as each lamp's resting
 * glow (rosterModels.ts `recolor`). Main's third lamp, the crest vein of
 * `bio_vein` at 1, is gone and nothing burns in its place. The audit
 * reads 1.3 m² facing up from three lit parts and names none hidden or
 * floating. The bake at E(16) = 1.41 reads a raw E of 1.56 and applies
 * ×0.904, where this hull's first build, four buds a metre across, read
 * 3.00 and ×0.469, and main's read 5.01 and ×0.282: the band is kept,
 * and the gain is 58 times the ×1/64 floor.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs chorister-pelagia`): 17
 * pairs meet and every one is a mount: the body with each ring, the
 * window, its rim, the bladder, each fin and midrib, the spine-gun and
 * each photophore; the window with its rim and the bladder; each fin
 * with its midrib. No photophore meets a ring, the rim or the window.
 * Nothing is sealed inside another part: every part's vertices were
 * tested by ray parity against the body, the window, the rim and the
 * fins, and the largest share inside is the spine-gun's, six of seven
 * in the body with its point outside.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `walking_fin_p`,
 * `photophore_p0` and `photophore_p1` are at −z, and the spine-gun is
 * to port.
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

/**
 * The body's knots, `[x, r]` stern first: a bladder, fullest a little
 * forward of amidships, bluff at the bow and drawn out long astern.
 */
const SQUASH = 0.62;
const PROFILE = pelagia.fairedProfile([
  [STERN, 0],
  [-19, 1.12],
  [-10, 3.85],
  [-3, 6.3],
  [3, 7],
  [11, 6.51],
  [18, 5.25],
  [22, 3.5],
  [24, 1.4],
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
const RING = { tube: 0.4, inset: 0.35 };
const RINGS = [10.5, -4.5];
pelagia.growthRings(root, ridge, {
  stations: RINGS.map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.2,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.4 },
  cut,
});

// "with the bladder showing through the middle one as a paler dome": the middle
// segment's own skin thin over the bladder, membrane risen out of the back
// between the two rings with a ridge round where it rises, and the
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

// "folded walking limbs", grown as the law grows them: one pair of fins at
// one station abaft the bladder, each a leaf on a narrow stalk trailing
// aft, starboard's tip drawn out.
const FIN = { x: -7, y: -0.6, in: 0.45 };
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

// "one small dorsal spine-gun off the centreline": a spine of ridge lying
// along the fore segment's back, to port of the keel line, its butt under
// the skin and its point standing over the bow.
pelagia.nose(root, ridge, {
  name: 'spine_gun',
  tip: 22.5,
  y: 2.9,
  z: -1.7,
  r: 0.65,
  length: 8.6,
  cut,
});

// "Dim: a short row of photophores along one flank and one on the other":
// two on the port flank, off the window's two ends, and one on the after
// segment to starboard. The first build's row of three stood over the far
// outline from the conn view's side, the rank this file reads the law's
// third rule as refusing; the row is two, low buds seated on the skin
// inboard of the beam, under the far outline at the conn view's 55° of
// pitch. From the port beam the starboard one stands 0.11 m over the
// body's own edge, under the fin's margin (the header, THE LIGHT).
pelagia.rimBuds(root, light, {
  name: 'photophore',
  rim: (x) => rAt(x),
  crown: back,
  ranks: { p: { from: 8, pitch: 10.5, count: 2 }, s: { from: -12, pitch: 1, count: 1 } },
  on: ['pod_body'],
  at: 0.72,
  r: 0.45,
  squash: 0.55,
  sink: 0.2,
  cut,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'chorister-pelagia.glb');
