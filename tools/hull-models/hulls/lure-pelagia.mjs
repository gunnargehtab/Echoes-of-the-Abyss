/**
 * The Lure, the Commune's — the song, 100 m (docs/units.md, "The siege
 * hulls"; the Lure block of docs/asset-prompts-3d.md Block 3, read with
 * the Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "The song, 100 m — a PR-3 hull that sings for 60 s and doubles what
 * fauna hear from anything within 500 m of the point it sang at (SIG 14
 * idle, 24 cruise, 55 singing; no weapon; HYD 60). A segmented deep body,
 * domed and jointed: a slender rostrum on the keel with an antenna
 * reaching ahead of the head either side; two unequal eyes on the head's
 * shoulders; three overlapping tergites and a jointed abdomen of four
 * plates drawn down toward the stern; a rank of folded walking limbs down
 * each flank, and marginal spines off the abdomen's rims; a ribbed
 * pressure keel — with the abdomen's last plate spread into a sounding
 * fan: five chitin plates opened wide astern, two a side about a telson,
 * a file ridge down the abdomen's back with a plectrum limb raised over it
 * from the port flank, and a resonating bladder in the abdomen forward of
 * the fan, showing through the plate as a dome, a step darker than the
 * plate at rest and paler than it only lit; a spine on the crest of each
 * plate the file does not cross, leaning to port and to starboard by
 * turns. The fan is an instrument and not a weapon, and the plan is
 * antennae forward and a fan astern, widest at the stern, where the sound
 * leaves it. The model is the hull with its fan spread and the plectrum
 * raised. Nearly black at rest, photophores in a pattern that repeats on
 * neither side; under way a dim row along each tergite's edge; singing,
 * sustained glow — the bladder's dome lit through the shell and each
 * plate of the fan lit along its rib." — said the Commune's way: "in
 * plan, one smooth body … a few large fins or leaves trailing aft with
 * open water between them and the body; no bristled edge; symmetric as a
 * fish is, paired fins at one station with one of the pair the larger."
 *
 * The block is written for the Directorate, whose hull it pairs with
 * (#2027 redrew it to that navy's rule), and the paragraph after it hands
 * the plan to each navy in its own shape language. The law says what the
 * Commune makes of three of its nouns (docs/factions.md "The Commune"):
 * "Where a Block 3 kind asks for segments, the Commune draws them as
 * growth rings inside a smooth outline, in value, not in the outline";
 * "Where a shared kind's plan gives limbs, as the Chorister's folded
 * walking limbs, the Commune grows them as one pair of fins"; and "No
 * rank of three or more small parts runs along a flank", which is the
 * marginal spines.
 *
 * Accent: the starboard outer fan blade, `fan_outer_s` — its tip drawn out 6.0 m aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). Until then this file
 * was the Directorate's plan said in grown things (#1441): seven lobes in
 * a row with a waist at every join, a rostrum cone, six folded limbs, a
 * telson plate and four paddles on spars. The law's measure read waists
 * of 63 and 19 % on it, no accent, no part standing clear, and its
 * nearest plan the Consortium's Lure at 0.86, with its nearest Commune
 * kin at 0.58. The block did not move; every number below is a shape
 * decision, and "WHAT THE BLOCK DID NOT SAY" lists them. BUILT, and built
 * in a state (docs/models-plan.md §3.5): the fan spread, the plectrum
 * raised. Metre-true at 100 m along +X, the hull axis at y = 0: the
 * body's own points are the bow at +50 and the stern at −50, 64.2 m
 * across the outer blades' margins and 19.66 m from the keel's lowest
 * ring to the highest thorn's point. 50 parts, 5,362 triangles, five
 * materials: `chitin_hull`, `growth_ridge`, `algae_membrane`,
 * `bio_vein_unlit` and `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a beam, a margin or a stretch of open water by rays down
 * through the part, every 0.25 m of the length; a height over the back by
 * a ray down onto the body; a leaf's run and width in plan, square to the
 * line from its root to its tip, and its stalk square to the stalk's own
 * run; an angle off the keel from that same line.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the seed**: a lathe through eleven knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.8 of its beam in
 *   height, 100 m from point to point and closed at both, 16.0 m across
 *   and 12.8 m deep where it is fullest at x = +8. The rostrum is its
 *   own bow, 5.2 m across at x = +42 and 2.3 m at +47. The telson is its
 *   own tail: 4.4 m across at x = −30, 2.0 m at −40, 0.9 m at −45, and
 *   under 3 m across for the last 14.6 m. No part is set on either end.
 * - **Two eyes**, `eye_s` and `eye_p`: buds of ridge at one station,
 *   x = +42.9, 1.15 m off the keel either side, 1.5 m across to starboard
 *   and 1.1 m to port, standing 0.5 and 0.3 m over the back. Their outer
 *   edges are 1.9 and 1.7 m off the keel where the body is 2.3 m:
 *   inside the outline.
 * - **Seven growth rings** round the body at x = +39, +27, +11, −3, −16,
 *   −25.5 and −31.5, which make the head, the three tergites and the
 *   abdomen's four plates, the last of them the tail the fan spreads
 *   about. Ridges 0.9 to 1.2 m long, let 0.10 m inside the skin at the
 *   beam so the outline from above is the body's own, and pressed less
 *   than the body so they stand 0.10 to 0.66 m over the back and as much
 *   under the keel (`growthRings`).
 * - **Three thorns**, `back_thorn_0..2`: one on the crown of each
 *   tergite, rooted at x = +33, +19.5 and +4.5, raked forward and curled
 *   to starboard, to port and to starboard by turns, their points 4.5,
 *   5.4 and 4.5 m over the back and 1.3 to 1.8 m off the keel
 *   (`backThorns`).
 * - **Three edge veins**, `edge_vein_1..3`: a tube of `bio_vein_unlit`
 *   0.5 m through across the back 1.1 m forward of each tergite's after
 *   ring, at x = +28.1, +12.1 and −1.9. Each runs further down the
 *   starboard shoulder than the port: 4.8 m against 3.1, 5.9 against
 *   3.4 and 6.2 against 4.3 off the keel (`sweptVein`).
 * - **The keel**, `keel` and `keel_ring_0..5`: a ridge spindle under the
 *   belly from x = +32 to −18 that follows it, 2.7 m across, its back
 *   inside the skin and its underside 2.2 to 2.3 m under the belly
 *   amidships, with six growth rings along it, the lowest at y = −9.00
 *   (`grownKeel`).
 * - **The outer pair of fan blades at one station**, x = +16 (`finPair`,
 *   `leafFin`): each a leaf of membrane on a stalk, rooted 1.5 m over
 *   the axis with its root corners up to 2.5 m inside the flank, dipped
 *   0.03 rad and trailing aft. Both are one leaf, 16.3 m across the blade. The port one runs
 *   54.7 m from root to tip, to x = −34.0, its margin 32.0 m off the
 *   keel. The starboard one's tip is drawn out: 60.5 m from root to tip,
 *   to x = −39.95 and 32.1 m off the keel. A rib of `bio_vein_unlit`
 *   0.7 m through runs down each.
 * - **The bladder's dome**, `bladder_dome`: a leaf of `bio_vein_unlit`
 *   risen out of the first abdomen plate's back (`mantle`), showing over
 *   33 m² of it between x = −13.5 and −6.3 and 2.9 m either side of the
 *   keel, its crown 0.71 m over the chitin. `bladder_rim`, a bead of
 *   ridge 0.44 m through, runs round where it rises.
 * - **The plectrum**, `plectrum_hip`, `_femur`, `_knee`, `_tibia`,
 *   `_wrist` and `plectrum`: one jointed stem from a knuckle in the port
 *   flank at x = −13.8, up to a knee at x = −17, y = +9.2, 3.2 m to port, across
 *   to a wrist over the keel line at x = −21.5, and a claw of ridge aimed
 *   down and aft, its point at x = −25.2, 0.8 m to starboard, 0.8 m over
 *   the sixth tooth's point (`plectrumStem`). The hip's outer edge is
 *   6.18 m off the keel where the body is 6.32 m: inside the outline, as
 *   every other joint is.
 * - **The file**, `file_ridge`: twelve teeth of ridge on a bead down the
 *   back from x = −18 to −33, 0.7 m to starboard of the keel line, each
 *   seated on the body or on the ring under it, one part (`fileRidge`).
 * - **The inner pair of fan blades at one station**, x = −22: each a
 *   leaf of membrane on a stalk, rooted 0.8 m over the axis with its
 *   root corners up to 2.0 m inside the flank, 6.4 to 6.5 m across the
 *   blade. The port one runs
 *   25.3 m from root to tip, to x = −44.0 and 16.4 m off the keel; the
 *   starboard one's tip is drawn out 3 m, 28.1 m from root to tip, to
 *   x = −47.0. A rib of `bio_vein_unlit` 0.56 m through runs down each.
 * - **Ten photophores**, below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds
 * are large, each at least 15 % of the length"): four, exactly the four
 * fan blades, 60.5, 54.7, 28.1 and 25.3 m of 100. Each tapers to a
 * point, has its tip 56.0, 50.0, 25.0 and 22.0 m aft of its root, and
 * leaves open water between itself and the body: rays down find 3.2,
 * 5.5, 8.1 and 13.4 m between the body's edge and an outer blade's
 * inboard margin at x = +6, 0, −12 and −24, the same both sides to
 * 0.2 m, and 2.7, 6.4 and 9.2 m inside an inner blade at x = −26, −32
 * and −38. The telson is not a fifth: it is the body's own lathe, the
 * part `pod_body`, and the rule binds fins, leaves and fronds. Nothing
 * else reaches the outline: the dome, the file, the plectrum, the
 * thorns, the eyes and the keel all lie inside the body's own edge from
 * above.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs lure-pelagia` read the
 * baked map on 4 December 2026: mirror 0.93; fill 0.34; no waist; no
 * forked reach; two parts a side standing 4 m clear, 26.8 and 15.4 m to
 * port and 27.9 and 16.8 m to starboard; nearest plan the Glider at
 * 0.63, its nearest kin, under the 0.85 at which two kinds read as one.
 * The nearest of another navy's is the Consortium's Chorister at 0.427,
 * 0.199 under the Glider. What the measure asks of the shape is in
 * pelagia.mjs, over the builders: a stalk under 3.0 m here (3 % of the
 * length), and the four read 2.19, 2.19, 1.99 and 1.99 m.
 *
 * THE TAIL, SLICED BY HAND. The measure counts waists over the middle
 * 70 % of the length, on the body it has left after it strips every part
 * thinner than 3 m. Three readings over all of the length:
 *
 * - The body alone, rays down on `pod_body` every 0.25 m: the beam only
 *   rises from the stern to x = +8 and only falls from there to the bow.
 *   No station of 400 reverses by a centimetre.
 * - The measure's own body, stalks stripped, column by column from
 *   x = −37.9 to +47.1: no column stands 0.5 m or more under both the
 *   widest before it and the widest after it. Where an inner stalk
 *   leaves the flank the measure keeps a stub of it, and that body reads
 *   9.5 m across from x = −23.4 to −21.6 and wider at every column
 *   forward of that. The first cut of this hull drew the tail as the 2D
 *   study had it and read 10.5 m at the stubs and 9.0 m at x = −21.6, a
 *   dip of 1.5 m, 14 % of the stub's bulge and 0.4 m short of the depth
 *   the measure counts. Two changes took it out: the inner stalks are
 *   2.0 m across and bowed 0.18 of their chord, so they leave the flank
 *   squarer, and the abdomen draws in from 5.0 m of half-beam at x = −21
 *   to 3.0 m at −26, so the stubs sit on a falling shoulder.
 * - The whole plan, every part, read out from the keel to the first
 *   water: 9.6 m across at x = −22 and 11.6 m at −23. That step is a
 *   stalk on its way out to its blade, 2.0 m across, which the law reads
 *   as a stalk and the measure strips.
 *
 * NOT A DRAGONFLY (docs/bestiary.md §3: no borrowed animal). A hull with
 * two pairs of blades and a slim tail invites the reading, so in the
 * outline's own terms: a dragonfly's two pairs root together on a thorax
 * behind a head, stand square to the body, span more than its length,
 * and trail a thin abdomen astern of them. Here the two stations are
 * 38 m apart, 0.38 of the length, with 9.2 to 16.0 m of the body's beam
 * between them, its fullest, and the tail abaft both. Every blade lies along
 * the hull, its line from root to tip 22.4 and 24.0° off the keel for
 * the outer pair and 27.3 and 29.5° for the inner, and ends 22 to 56 m
 * abaft its root. The plan is 64.2 m across, 0.64 of its length, and
 * widest at x = −23, 0.73 of the way from the bow to the stern. Nothing
 * stands ahead of the outer roots but 34 m of the body's own bow. What
 * it draws is a seed with four leaves, and the measure agrees: its
 * nearest plan is the Glider, a winged seed.
 *
 * 2D STUDY. The plan was drawn in 2D and read against the live roster
 * before a part was built. It predicted mirror 0.913, the Glider at
 * 0.639 and the Consortium's Chorister at 0.443, 0.196 apart, 64.3 m
 * across; the bake reads 0.925, 0.625 and 0.427, 0.199 apart, 64.2 m
 * across. Three things are not the study's. The outer stalks are 2.2 m
 * across and 0.17 of the span where it drew 2.6 and 0.14: at 2.6 the
 * measure did not strip the starboard one and read the blade as body,
 * 37.5 m of beam. The inner stalks and the abdomen's shoulder are the
 * two changes above.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The segments are rings.** Seven rings make the head, three
 *   tergites and four abdomen plates in value, and none in the outline.
 * - **The rostrum and the telson are the body's points.** A cone or a
 *   plate set on either end is a second part in the outline, and the
 *   first rule is one smooth body.
 * - **No antennae.** The second rule's large parts trail aft, each tip
 *   abaft its root, and four are spoken for. The block's "antennae
 *   forward" is the Directorate's reach, which is that navy's rule.
 * - **The fan is four leaves about the body's own tail.** The block's
 *   five plates are two a side about a telson, and the telson is the
 *   tail. Both pairs are one leaf a pair to 0.7 of its run, and the
 *   starboard one's tip is drawn along the way its midline is running
 *   (`finPair` `drawn`): 6 m on the outer, 5.8 m longer from root to tip
 *   than the port and 2.9 px at the floor, which is the accent; 3 m on
 *   the inner, which is the fourth rule's "one of the pair is the
 *   larger" and half the accent's size.
 * - **The outer pair is the limbs.** "A rank of folded walking limbs
 *   down each flank", grown as the law grows them: one pair of fins.
 *   They root forward of amidships, where the rank stood, and so the
 *   fan and the limbs are four parts and not six.
 * - **The blades are membrane.** The block's plates are chitin, and
 *   main's fan was membrane on ridge spars; every fin and leaf the navy
 *   grows is membrane.
 * - **The bladder's dome is `bio_vein_unlit`**, the lamp family's unlit
 *   finish: "a step darker than the plate at rest", and lit only
 *   singing, which this pipeline never draws (docs/models-plan.md §3.2
 *   rule 2). Main's was `spore_pod`, the block's wording before #2027.
 * - **The tergites' edge rows are veins.** "Under way a dim row along
 *   each tergite's edge" is built and never lit (§3.2 rule 2). Main laid
 *   eighteen unlit buds along the rims; a vein across the back at each
 *   tergite's edge is one part where they were six, and the navy's
 *   block gives it "living bioluminescent veins". With fifteen buds this
 *   hull's median panel from above was 1.3 m, under the band's 1.5.
 * - **The file is to starboard of the keel line and the hip to port**;
 *   the block gives the flank and not the offset.
 * - **What went.** The seven lobes and their rings; `rostrum`; the six
 *   folded limbs, thirty parts; the telson's plate and the four paddles
 *   with their spars and veins, fifteen parts; the eighteen edge buds;
 *   `bladder_bud` in `spore_pod`, and that material from the file.
 * - **What it cost, declared.** 50 parts where there were 106 and 5,362
 *   triangles where there were 5,842. The baked map is 400 by 257 px
 *   where it was 400 by 192, and the plan 2,140 m² where it was
 *   2,396 m², counted on the baked albedo's alpha at 128 of 255 and
 *   over. The model is 19.66 m from keel to top where it was 29.22 m
 *   over its plectrum's knee, and the mean of the rim wash term,
 *   0.55 (1 − h)³ (packages/frontend/src/game/bake.ts), is 0.049 where
 *   it was 0.049. This variant carries no generated outline: the kind's
 *   is cut from the Directorate's file. All four membrane parts are
 *   blades to the client's High surface, 3.74, 3.39, 4.28 and 3.96
 *   depths long over the 2.35 `SURFACE` draws its line at
 *   (factions/pelagia.mjs), where one of main's five was, its telson at
 *   2.53.
 *
 * THE VALUE. 0.52 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where main's was 0.24: 1,118 m² of 2,140 where it
 * was 580 m² of 2,396. The four blades are what is pale, and they are
 * half the plan where main's fan was five paddles astern of a body
 * 34 m across. That is value and not light: no lamp was added, and the
 * body, which carries every lamp, is `chitin_hull`, the navy's darkest
 * skin. The Glider, at SIG 8, is 0.63 pale on the same count.
 *
 * THE LIGHT. SIG 14 is the glow table's first band, "nearly black;
 * navigation marks only, barely visible", and the block's "nearly black
 * at rest, photophores in a pattern that repeats on neither side": ten
 * buds of `bio_light`, main's ten at main's stations. `photophore_s0..2`
 * are on the starboard shoulder at x = +35, +20 and +5 and
 * `photophore_p0..2` on the port at +37, +18.5 and 0, each 0.7 of the
 * half-beam off the keel and 1.1 to 1.2 m across;
 * `photophore_tail_s0..1` are at x = −10.5 and −17.5 and
 * `photophore_tail_p0..1` at −19 and −27, 1.0 m across. Each is dropped
 * onto the body's facet under it and tilted with it (`rimBuds`). No two
 * face each other across the keel.
 *
 * Resting strengths against main's: `bio_light` burns at 0.3, as main's
 * ten did, and the conn view keeps that as each lamp's resting glow
 * (rosterModels.ts `recolor`). The ribs, the edge veins and the dome are
 * `bio_vein_unlit`, which carries no emissive. The audit reads 8.7 m²
 * facing up from ten lit parts and names none hidden or floating. The
 * bake at E(14) = 1.22 reads a raw E of 2.01 and applies ×0.610, where
 * main's read 1.76 and ×0.693: the band is kept, and the gain is 39
 * times the ×1/64 floor.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs lure-pelagia`): 71
 * pairs meet and every one is a mount: the body with each ring, eye,
 * thorn, vein, blade, rib and photophore, the dome, its rim, the file,
 * the keel and its rings, and the plectrum's hip and femur; a body ring
 * with the keel or a keel ring where they cross under the belly; the two
 * after rings with the file that rides over them; each blade with its
 * rib; the dome with its rim; the plectrum's joints in their order. No
 * photophore meets a ring, a vein or a blade. Nothing is sealed inside
 * another part: every part's vertices were tested by ray parity against
 * the body, the dome, its rim, the thorns, the keel and the blades, and
 * the largest share inside is the dome's, 282 of 315 in the body with
 * its crown outside, as a layer risen out of a back is built.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `fan_outer_p`,
 * `fan_inner_p`, `eye_p` and `photophore_p*` are at −z, the plectrum's
 * hip and knee are to port, and the file is to starboard.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list. Main's was named in the second, at 1.5 m over 69 panels; this
 * one reads 2.4 m over 32.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 100;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

/** How the photophores burn (the header): main's figure, kept. */
const BUD = 0.3;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const unlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight(BUD);

const root = new THREE.Group();
root.name = 'commune_lure';

/**
 * The body's knots, `[x, r]` stern first: a slim deep seed, fullest a
 * little forward of amidships, its bow drawn to the rostrum's point and its
 * tail run out to the stern as the telson.
 */
const SQUASH = 0.8;
const PROFILE = pelagia.fairedProfile(
  [
    [STERN, 0],
    [-40, 1.0],
    [-30, 2.2],
    [-26, 3.0],
    [-21, 5.0],
    [-14, 6.3],
    [8, 8],
    [28, 5.92],
    [42, 2.56],
    [47, 1.12],
    [BOW, 0],
  ],
  3
);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The body's back at `(x, z)`, on its facets as cut. */
const bodyBack = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "Three overlapping tergites and a jointed abdomen of four plates", in
// value: seven growth rings round the one body where the seven joins are,
// let inside the skin at the beam so the outline from above is the body's
// own, and pressed less than it so they stand over the back.
const RING = { tube: 0.4, inset: 0.1 };
const RINGS = [39, 27, 11, -3, -16, -25.5, -31.5];
pelagia.growthRings(root, ridge, {
  stations: RINGS.map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.12,
  tube: RING.tube,
  wobble: 0.04,
  ring: { rise: 0.4 },
  cut,
});
const RING_NAMES = RINGS.map((_, i) => `growth_ring_${i}`);

// "Two unequal eyes on the head's shoulders": two buds of ridge at one
// station, the starboard the larger.
const EYE = { x: 43, f: 0.5 };
for (const [name, sgn, r] of [
  ['eye_s', 1, 0.95],
  ['eye_p', -1, 0.7],
]) {
  const z = sgn * EYE.f * rAt(EYE.x);
  pelagia.bud(root, ridge, {
    name,
    x: EYE.x,
    y: bodyBack(EYE.x, z) - 0.15,
    z,
    r,
    squash: 0.7,
    cut,
  });
}

// "A resonating bladder in the abdomen forward of the fan, showing through
// the plate as a dome, a step darker than the plate at rest": a leaf of the
// lamp family's unlit finish risen out of the first abdomen plate's back,
// a ridge round where it rises.
const DOME = pelagia.fairedProfile([
  [-14.6, 0],
  [-13.6, 2.3],
  [-11, 3.5],
  [-8, 3.7],
  [-5.6, 2.6],
  [-4.4, 0],
]);
pelagia.mantle(
  root,
  { skin: unlit, vein: ridge },
  {
    name: 'bladder_dome',
    profile: DOME,
    squash: 0.85,
    lift: 3.0,
    under: bodyBack,
    ring: { name: 'bladder_rim', r: 0.22, steps: 32 },
    cut,
  }
);

// "A spine on the crest of each plate the file does not cross, leaning to
// port and to starboard by turns": one thorn on each tergite's crown.
pelagia.backThorns(root, ridge, {
  crown: bodyBack,
  thorns: [
    { x: 33, z: 0.5, length: 4.2, curl: [0.1, 0.2] },
    { x: 19.5, z: -0.6, length: 5.2, curl: [0.06, 0.24] },
    { x: 4.5, z: 0.6, length: 4.6, curl: [0.12, 0.16] },
  ],
  r: [0.7, 0.1],
  sink: 0.8,
  rake: -0.3,
  cut,
});

// "A ribbed pressure keel": a ridge spindle under the belly that follows
// it, six growth rings along it.
const keelAt = (x, hb, hh, sink) => [x, hb, hh, -bodyBack(x, 0) - hh + sink];
pelagia.grownKeel(root, ridge, {
  stations: [
    [32, 0, 0, -bodyBack(32, 0) + 0.3],
    keelAt(27, 0.9, 1.2, 0.9),
    keelAt(18, 1.3, 1.6, 0.9),
    keelAt(8, 1.4, 1.7, 0.9),
    keelAt(-2, 1.3, 1.6, 0.9),
    keelAt(-11, 1.2, 1.5, 0.9),
    [-18, 0, 0, -bodyBack(-18, 0) + 0.3],
  ],
  rings: { count: 6, proud: 0.3, rise: 0.6, halfWidth: 0.5, inset: 5 },
  cut,
});

// The sounding fan, spread, as the law grows it: four leaves on narrow
// stalks trailing aft about the body's own tail. The outer pair leaves the
// flank forward of amidships and is the rank of walking limbs the law
// grows as one pair of fins; the inner pair leaves the abdomen. One leaf
// both sides in each pair, the starboard's tip drawn out. A rib in the
// unlit finish down each: the fan's light is the singing band's.
const OUTER = { x: 16, y: 1.5, f: 0.75 };
pelagia.finPair(
  root,
  { membrane, ridge: unlit },
  {
    name: 'fan_outer',
    larger: 's',
    drawn: { from: 0.7, by: 6 },
    root: [OUTER.x, OUTER.y, OUTER.f * rAt(OUTER.x)],
    tip: [-34, 27],
    width: 16,
    at: 0.66,
    sweep: 0.14,
    stalk: { width: 2.2, length: 0.17 },
    t: 0.5,
    bevel: 0.2,
    dip: 0.03,
    midrib: { r: 0.35, to: 0.88, steps: 16 },
    segments: 16,
    cut,
  }
);
const INNER = { x: -22, y: 0.8, f: 0.7 };
pelagia.finPair(
  root,
  { membrane, ridge: unlit },
  {
    name: 'fan_inner',
    larger: 's',
    drawn: { from: 0.7, by: 3 },
    root: [INNER.x, INNER.y, INNER.f * rAt(INNER.x)],
    tip: [-44, 15],
    width: 6,
    at: 0.6,
    sweep: 0.18,
    stalk: { width: 2.0, length: 0.18 },
    t: 0.4,
    bevel: 0.15,
    dip: 0.03,
    midrib: { r: 0.28, to: 0.88, steps: 10 },
    cut,
  }
);

// "A file ridge down the abdomen's back": twelve teeth on a bead, a little
// to starboard of the keel line, each seated on the body or the ring under
// it.
const teeth = pelagia.fileRidge(root, ridge, {
  on: ['pod_body', ...RING_NAMES],
  z: 0.7,
  from: -18,
  to: -33,
  teeth: 12,
  r: 0.35,
  tooth: 0.9,
  rake: 0.35,
  sink: 0.3,
  bead: { r: 0.3, sink: 0.12 },
  cut,
});

// "A plectrum limb raised over it from the port flank": hip in the flank,
// knee over the back to port, wrist over the file, the claw aimed down at
// a tooth.
const struck = teeth[5];
const HIP = { x: -13.8, y: 1.2 };
pelagia.plectrumStem(
  root,
  { knuckle: ridge, stem: chitin, claw: ridge },
  {
    hip: [HIP.x, HIP.y, -(rAt(HIP.x) * Math.sqrt(1 - (HIP.y / (SQUASH * rAt(HIP.x))) ** 2) - 0.95)],
    knee: [-17, 9.2, -3.2],
    wrist: [-21.5, 8.0, 0.2],
    tip: [struck[0], struck[1] + 0.8, struck[2]],
    joints: { hip: 1.2, knee: 1.05, wrist: 0.8 },
    femur: [0.9, 0.7],
    tibia: [0.7, 0.55],
    claw: { r: 0.7 },
    cut,
  }
);

// "Under way a dim row along each tergite's edge": a vein across the back
// just forward of each tergite's ring, in the vein family's unlit finish,
// built and never lit (models-plan.md §3.2 rule 2). Each runs further
// down the starboard shoulder than the port.
const EDGE = { r: 0.25, sink: 0.13, ahead: 1.1 };
[
  [RINGS[1], 0.5, 0.78],
  [RINGS[2], 0.42, 0.74],
  [RINGS[3], 0.56, 0.8],
].forEach(([ring, port, starboard], i) => {
  const x = ring + EDGE.ahead;
  const through = [];
  for (let k = 0; k <= 12; k++) {
    const z = rAt(x) * (-port + ((port + starboard) * k) / 12);
    through.push([x, bodyBack(x, z) + EDGE.r - EDGE.sink, z]);
  }
  pelagia.sweptVein(root, unlit, {
    name: `edge_vein_${i + 1}`,
    through,
    steps: 12,
    r: EDGE.r,
    cut,
  });
});
const rim = (x) => rAt(x);

// "Nearly black at rest, photophores in a pattern that repeats on neither
// side": ten buds on the shoulders, six on the tergites and four down the
// abdomen.
pelagia.rimBuds(root, light, {
  rim,
  crown: bodyBack,
  name: 'photophore',
  ranks: { s: { from: 35, pitch: 15, count: 3 }, p: { from: 37, pitch: 18.5, count: 3 } },
  at: 0.7,
  r: 0.7,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});
pelagia.rimBuds(root, light, {
  rim,
  crown: bodyBack,
  name: 'photophore_tail',
  ranks: { s: { from: -10.5, pitch: 7, count: 2 }, p: { from: -19, pitch: 8, count: 2 } },
  at: 0.7,
  r: 0.6,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'lure-pelagia.glb');
