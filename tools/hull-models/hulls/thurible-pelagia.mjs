/**
 * The Thurible, the Commune's — the censer, 105 m (docs/units.md, "The
 * siege hulls"; the Thurible block of docs/asset-prompts-3d.md Block 3,
 * read with the Commune's FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The censer, 105 m — a PR-3 hull that bombs upward, depth charges fused
 * above itself (SIG 16 idle, 28 cruise; 85 at every detonation, and that
 * is the charge's; a 45-damage gun at 500 m). A horseshoe crab,
 * segmented: a rostrum on the keel with a claw reaching ahead of the head
 * either side of it, starboard heavier; a broad domed head shield, the
 * widest plate, two unequal eyes on its shoulders, and five shell plates
 * behind it drawn down to a telson spike, so the plan is a shield
 * tapering to a tail by scallops; the charge rack let into the back as
 * open-topped cells in two ranks, each a round well with a hinged lid,
 * the lids standing open upward because up is the way this hull fires — a
 * rack, not a tube, and no cell faces forward; one small spine-gun off the
 * centreline ahead of the rack, laid forward, a spine on the crest of
 * each plate leaning to port and to starboard by turns, spines off the
 * rims of the last two plates, a rank of walking limbs down each flank, a
 * ribbed pressure keel under all of it. Dim: rows of photophores on the
 * plates' flanks near their rims in a pattern that repeats on neither
 * side, the cells dark; nothing on the hull flares when it fires, because
 * the light and the 85 are the charge's, above it." — said the Commune's
 * way: "in plan, one smooth body … a few large fins or leaves trailing
 * aft with open water between them and the body; no bristled edge;
 * symmetric as a fish is, paired fins at one station with one of the pair
 * the larger."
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
 * rim spines.
 *
 * Accent: the starboard charge pod, `charge_pod_s` — a fourth cell, 5.9 m longer than the port pod of three.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). Until then this file
 * was the Directorate's plan said in grown things (#1440): six lobes in a
 * row, a rostrum cone, a tail cone, four thorns off the rim, eight folded
 * limbs, and the rack as seven cups on the shield's back. The law's
 * measure read no accent on it, two parts a side standing clear, its
 * nearest plan the Consortium's Thurible at 0.84 and its nearest Commune
 * kin the Sower at 0.80. The block did not move; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. BUILT, not
 * ported. Metre-true at 105 m along +X, the hull axis at y = 0: the
 * body's own points are the bow at +52.5 and the stern at −52.5, 62.2 m
 * across the pods' outer margins and 24.17 m from the keel's lowest ring
 * to the highest thorn's point. 65 parts, 5,206 triangles, four
 * materials: `chitin_hull`, `growth_ridge`, `algae_membrane` and
 * `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a beam, a margin or a stretch of open water by rays down
 * through the part, every 0.25 m of the length for the body and every
 * 0.1 m for a pod; a height over the back by a ray down onto the body or
 * the pod; a petiole square to its own run.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the shield and its tail**: a lathe through eleven knots
 *   faired on a monotone cubic (`fairedProfile`), pressed to 0.4 of its
 *   beam in height, 105 m from point to point and closed at both, 44.0 m
 *   across and 17.6 m deep where it is fullest at x = +16. The rostrum is
 *   its own bow, 11.7 m across at x = +48.5. Its after edge draws in from
 *   33.2 m across at x = −4 to 17.0 m at −11 and 3.4 m at −14, and from
 *   there the telson runs to the stern, 2.7 m across at x = −20, 1.8 m at
 *   −36.5 and 0.9 m at −45, and 1.4 to 0.7 m deep. No part is set on
 *   either end.
 * - **The spine-gun**, `spine_gun_node` and `spine_gun`: a knuckle of
 *   ridge 1.9 m across sunk in the head shield at x = +31, 5.5 m to port
 *   of the keel line, and a spike 8 m long and 1.1 m across its butt
 *   laid forward and level from it, its point at x = +39, 2.24 m over
 *   the back (`spineGun`).
 * - **Two eyes**, `eye_s` and `eye_p`: buds of ridge on the head
 *   shield's shoulders at one station, x = +30.9, 9.55 m off the keel
 *   either side, 3.2 m across to starboard and 2.0 m to port, standing
 *   1.0 and 0.7 m over the back. Their outer edges are 11.2 and 10.6 m
 *   off the keel where the body is 19.1 m: inside the outline.
 * - **Six thorns**, `back_thorn_0..5`: one on the crown of the head
 *   shield and of each plate behind it, rooted at x = +22, +11.2, +5.4,
 *   −0.6, −6.3 and −11.2, raked forward and curled to starboard and to
 *   port by turns, their points 4.6, 4.0, 3.6, 3.2, 2.7 and 1.9 m over
 *   the back and 0.8 to 1.7 m off the keel (`backThorns`).
 * - **Five growth rings** round the body at x = +14, +8.5, +2.5, −3.5
 *   and −9, which make the head shield and the five plates behind it.
 *   Ridges 1.4 to 2.0 m long, let 0.16 to 0.17 m inside the skin at the
 *   beam so the outline from above is the body's own, and pressed less
 *   than the body so they stand 0.30 to 0.63 m over the back and as much
 *   under the keel (`growthRings`).
 * - **The keel**, `keel` and `keel_ring_0..5`: a ridge spindle under the
 *   belly from x = +30 to −11 that follows it, 3.1 m across, its
 *   underside 2.1 to 2.2 m under the belly amidships, with six growth
 *   rings along it, the lowest at y = −11.21 (`grownKeel`).
 * - **One pair of charge pods at one station** (`beadedPod`): each a
 *   seed pod on a petiole, one part. The petiole is a tube 2.6 m through
 *   that leaves the flank at x = +6, its root 1.7 m inside the skin and
 *   0.6 m over the axis, runs out and aft and enters the pod's head at
 *   x = −3, 27 m off the keel and 1.2 m over the axis. The pod runs
 *   straight aft from there, pressed to 0.6 of its beam in height.
 *   `charge_pod_s` has four cells, 8.0 m across at x = −7, −13.5, −20
 *   and −26.5, drawn in to 4.72 m between each two and to a beak's point
 *   at x = −35.5: 32.5 m from head to point, its outer margin 31.0 m off
 *   the keel. `charge_pod_p` has three, 8.4 m across at x = −7.2, −14.4
 *   and −21.6, drawn in to 4.88 m between and to its point at x = −29.6:
 *   26.6 m, its outer margin 31.2 m off the keel.
 * - **The rack**, seven cells: `cell_s0..3` and `cell_p0..2`, each
 *   `_cup`, `_floor`, `_node` and `_lid` (`chargeCups`). A cup of ridge
 *   on the crown of each cell, 5.25 m across its swell, its lip 1.31 m
 *   over the pod; a floor of chitin 0.77 m under the lip; a knuckle on
 *   the after lip; and a lid of membrane 4.0 m across hinged on it and
 *   standing open 1.35 rad, forward and upward, its edge 3.84 m over
 *   the lip. A rack and not a tube: no cell has a muzzle and none faces
 *   forward.
 * - **Twelve photophores**, below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds
 * are large, each at least 15 % of the length"): two, the charge pods,
 * 32.5 and 26.6 m from head to point, 31.0 and 25.3 % of 105 m, and 42.6
 * and 36.7 m with their petioles. Each tapers to a point, has its point
 * 41.5 and 35.6 m aft of its root, and leaves open water between itself
 * and the body: rays down find 7.7 m between the body's edge and a pod's
 * inboard margin at x = −4, 11.5 to 11.9 m at −9, and 21 m and more to
 * the tail from x = −14 aft.
 *
 * THE TELSON IS THE BODY'S OWN LATHE, and not a third large part. It is
 * the part `pod_body`, one lathe with the shield, on the keel line, and
 * the second rule "binds fins, leaves and fronds". Measured as the
 * measure would take it: the body is under 3.15 m across, the 3 % of
 * the length the measure strips as too thin to be body, from x = −15.9
 * to the stern, 36.6 m and 34.9 % of the length, and plans.mjs reads the
 * body's own span as x = −17.4 to +52.1. So the chart reads it as a
 * spine astern of the shield, as the block's "telson spike" is. Counted
 * as a part all the same, the hull would carry three large parts, and
 * the rule's ceiling is four.
 *
 * THE BEADING, against the third rule: "No bristled edge. No rank of
 * three or more small parts runs along a flank." Four cells in a row off
 * a flank would be that rank if they were four parts. They are one: each
 * pod is one part in one buffer, one skin swollen over what it carries,
 * and what the outline shows is that part's margin. The parts a cell
 * does add, its cup, floor, knuckle and lid, stand inside the pod's own
 * edge from above, a cup 5.25 m across on a cell 8.0 m across. So the
 * rank off each flank has one member, and it is a large part, which the
 * second rule allows four of. plans.mjs counts the same way: one part a
 * side standing 4 m clear, where its bristle band wants three or more
 * for a Directorate hull; a pod stays one piece to it because its web is
 * 4.7 m, over the 3.15 m it strips. For the margin itself the law gives
 * two numbers, both written for a body: "a notch 10 to 35 % deep is a
 * Directorate segment join", and buds on a stem pinch "40 % deep or
 * more". Each pod is drawn to the second: its pinches are 4.72 m of
 * 7.98, 41 %, and 4.88 m of 8.38, 42 %. The 2D study drew them at 6.4 m
 * of 8, a 20 % scallop, which is inside the band the law gives the
 * Directorate, and the build moved off it.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible-pelagia` read
 * the baked map on 4 December 2026: mirror 0.95; fill 0.41; no waist; no
 * forked reach; one part a side standing 4 m clear, 25.5 m to port and
 * 30.1 m to starboard; nearest plan the Commune's Abyssal Submersible at
 * 0.755, its nearest kin, under the 0.85 at which two kinds read as one.
 * The nearest of another navy's is the Consortium's Thurible at 0.640,
 * 0.115 under it. What the measure asks of the shape is in pelagia.mjs,
 * over the builders: a stalk under 3.15 m here, and the two petioles
 * read 2.46 m square to their own run.
 *
 * Sliced by hand over all of the length, rays down on `pod_body` every
 * 0.25 m: the beam only rises from the stern to x = +16 and only falls
 * from there to the bow, and no station of 420 reverses by a centimetre.
 * The measure's own body keeps a stub of each petiole where it leaves
 * the flank and reads 43.0 m across at x = +5.1 to +5.9 and 41.75 m at
 * +6.9, wider again forward of that: a dip of 1.25 m, 3 % of the bulge
 * beside it, where a notch the law names starts at 10 % and the measure
 * counts one at 4.4 m. It is the one column in the body's span that
 * stands 0.5 m under both sides.
 *
 * THE ABYSSAL SUBMERSIBLE AND THE SOWER. This hull's nearest plan is the
 * Commune's Abyssal Submersible at 0.755, then the Cruiser at 0.629 and
 * the Sower at 0.611. The Submersible's own nearest is still the Cruiser
 * at 0.797, with this hull second. The two are told apart by what trails
 * from them: the Submersible carries a pair of flippers and this hull a
 * pair of beaded pods 27 m off the keel and a tail 38 m long. The Sower
 * is the hull the old plan crowded. Before, its nearest plans were the
 * Bower at 0.808 and this hull at 0.804, then the Consortium's Thurible
 * at 0.781. After, they are the Bower at 0.808 and the Harvester at
 * 0.709, and this hull reads 0.611 to it; the Consortium's Thurible is
 * unchanged at 0.781, and so is the Sower's margin, 0.027. No two
 * Commune kinds read over 0.85 on the table of 74: the highest are the
 * Harvester, the Bower and the Sower at 0.81.
 *
 * 2D STUDY. The plan was drawn in 2D and read against the live roster
 * before a part was built. It predicted mirror 0.940, the Abyssal
 * Submersible at 0.755 and the Consortium's Thurible at 0.635, 0.120
 * apart, 64.0 m across; the bake reads 0.953, 0.755 and 0.640, 0.115
 * apart, 62.2 m across. Four things are not the study's: the pinches,
 * above; the port pod's own pitch, cell and beak, 7.2, 8.4 and 3.8 m
 * where the study gave both pods 6.5, 8 and 5, so that its cells fall
 * out of step with the starboard's; the pods lie along the keel where
 * the study splayed them 0.05 rad, since nothing in this section is
 * yawed; and the petioles are 2.6 m where it drew 2.8.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The segments are rings.** Five rings make the head shield and five
 *   plates in value, and none in the outline. The block's "tapering to a
 *   tail by scallops" is the Directorate's outline; this one is a shield
 *   and its tail.
 * - **The rostrum and the telson are the body's points.**
 * - **No claws.** The second rule's large parts trail aft, each tip
 *   abaft its root. The block's pair reaching ahead of the head is the
 *   Directorate's reach, which is that navy's rule.
 * - **The rack is in the pods, and the pods are the limbs.** "A rank of
 *   walking limbs down each flank", grown as the law grows them, is one
 *   pair; a rank of rim spines is no part the law allows; and seven cups
 *   on a bare back left the plan a shield with nothing trailing. So the
 *   one pair the law allows carries the cells: "open-topped cells in two
 *   ranks", a rank a pod, four to starboard and three to port as main's
 *   two ranks were. A censer hangs from what carries it.
 * - **One of the pair is the larger by a cell.** The starboard pod is
 *   5.9 m longer from head to point, 2.9 px at the floor, which is the
 *   accent. The port pod is not the starboard's mirror less a cell: its
 *   cells are 8.4 m at a pitch of 7.2 m and its beak 3.8 m, so its three
 *   cells stand 0.2, 0.9 and 1.6 m abaft the starboard's first three, a
 *   pod grown at its own pitch (`chargeCups` refuses a mirrored pair).
 * - **The spine-gun is to port and the thorns start to starboard**; the
 *   block gives "off the centreline" and "by turns".
 * - **What went.** The six lobes, their five rings and the husk rim;
 *   `rostrum` and `stem_tail`, the two cones; the four rim thorns; the
 *   eight folded limbs, forty parts; three of the fifteen photophores
 *   and the name `bud_tail`, the tail they stood on being a spine now.
 * - **What moved, declared.** The seven cells, from the shield's back to
 *   the pods. Their cups are 5.25 m across where they were 6.6 m, 1.3 m
 *   proud where they were 2.4 m, and their lids 3.8 by 4.0 m where they
 *   were 5.9 by 5.3 m, to sit on a cell 8 m across. The back carries six
 *   thorns where the rack left it none.
 * - **What it cost, declared.** 65 parts where there were 111 and 5,206
 *   triangles where there were 5,510. The baked map is 420 by 249 px
 *   where it was 420 by 261, and the plan 2,644 m² where it was
 *   3,141 m², counted on the baked albedo's alpha at 128 of 255 and
 *   over. The model is 24.17 m from keel to top where it was 31.93 m,
 *   and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.028 where it was 0.041.
 *   This variant carries no generated outline: the kind's is cut from
 *   the Directorate's file. None of its seven membrane parts, the lids,
 *   is a blade to the client's High surface, as none of main's seven
 *   was.
 *
 * THE VALUE. 0.009 of the plan is brighter than a linear luminance of
 * 0.1 on the baked albedo where main's was 0.015: 24 m² of 2,644 where
 * it was 47 m² of 3,141. The lids' edges are what is pale, as they were.
 *
 * THE LIGHT. SIG 16 is the glow table's second band, "dim accent-colour
 * running lights along the hull line", and the block's "rows of
 * photophores on the plates' flanks near their rims in a pattern that
 * repeats on neither side, the cells dark": twelve buds of `bio_light`.
 * `bud_rim_s0..3` are down the head shield's starboard flank at x = +34,
 * +26, +18 and +10, a pitch of 8 m, and `bud_rim_p0..2` down its port
 * flank at +30, +21 and +12, a pitch of 9 m, each 0.84 of the half-beam
 * off the keel and 1.5 to 1.6 m across. `bud_aft_s0..2` are on the
 * plates behind it at x = 0, −5.5 and −11 and `bud_aft_p0..1` at −1.5
 * and −8.5, 0.8 of the half-beam off the keel and 1.1 to 1.4 m across.
 * Each is dropped onto the body's facet under it and tilted with it
 * (`rimBuds`). No two face each other across the keel. The cells, the
 * pods and the petioles carry no lamp (docs/models-plan.md §3.2 rule 4).
 *
 * Resting strengths against main's: `bio_light` burns at 0.3, as main's
 * fifteen did, and the conn view keeps that as each lamp's resting glow
 * (rosterModels.ts `recolor`). The audit reads 18.6 m² facing up from
 * twelve lit parts and names none hidden or floating. The bake at
 * E(16) = 1.41 reads a raw E of 3.55 and applies ×0.398, where main's
 * read 3.77 and ×0.375: the band is kept, and the gain is 25 times the
 * ×1/64 floor.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs thurible-pelagia`): 83
 * pairs meet and every one is a mount: the body with each ring, thorn,
 * eye and photophore, the spine-gun and its knuckle, the keel and its
 * rings, and each pod, at its petiole's root; a body ring with the keel
 * where they cross under the belly; the keel with its rings; the
 * spine-gun with its knuckle; each pod with its cells' cups and floors;
 * and in each cell the cup with its floor and its knuckle, and the
 * knuckle with its lid. No photophore meets a ring or a thorn. Nothing
 * is sealed inside another part: every part's vertices were tested by
 * ray parity against the body, the thorns, the pods and the keel, and
 * the largest shares inside are the keel rings', 19 of 24 in the body
 * and the keel together with their crests outside.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `charge_pod_p`,
 * `cell_p*`, `eye_p` and `bud_*_p*` are at −z, and the spine-gun is to
 * port.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list; it reads 2.3 m over 46 panels. A pod is a merged buffer, which
 * that measure cannot read, so `beadedPod` cuts its lathe on the rule
 * for its fullest radius as pressed and its petiole at the rule's count
 * for a tube.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 105;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

/** How the photophores burn (the header): main's figure, kept. */
const BUD = 0.3;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const light = pelagia.ink.bioLight(BUD);

const root = new THREE.Group();
root.name = 'commune_thurible';

/**
 * The body's knots, `[x, r]` stern first: a shield 44 m across, fullest
 * forward of amidships, its bow drawn to the rostrum's point, and its after
 * edge drawn in to a tail that runs out to the stern as the telson.
 */
const SQUASH = 0.4;
const W = 44;
const PROFILE = pelagia.fairedProfile(
  [
    [STERN, 0],
    [-36.5, 0.9],
    [-14, 1.7],
    [-11, 0.2 * W],
    [-4, 0.38 * W],
    [8, 0.48 * W],
    [16, 0.5 * W],
    [28, 0.46 * W],
    [40.5, 0.3 * W],
    [48.5, 0.13 * W],
    [BOW, 0],
  ],
  3
);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The body's back at `(x, z)`, on its facets as cut. */
const back = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "A broad domed head shield, the widest plate, and five shell plates
// behind it", in value: five growth rings round the one body where the
// five joins are, let inside the skin at the beam so the outline from
// above is the body's own, and pressed less than it so they stand over
// the back.
const RING = { tube: 0.45, inset: 0.16 };
const RINGS = [14, 8.5, 2.5, -3.5, -9];
pelagia.growthRings(root, ridge, {
  stations: RINGS.map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.08,
  tube: RING.tube,
  wobble: 0.03,
  ring: { rise: 0.45 },
  cut,
});

// "Two unequal eyes on its shoulders": two buds of ridge at one station,
// the starboard the larger.
const EYE = { x: 31, f: 0.5 };
for (const [name, sgn, r] of [
  ['eye_s', 1, 1.7],
  ['eye_p', -1, 1.25],
]) {
  const z = sgn * EYE.f * rAt(EYE.x);
  pelagia.bud(root, ridge, { name, x: EYE.x, y: back(EYE.x, z) - 0.2, z, r, squash: 0.7, cut });
}

// "One small spine-gun off the centreline ahead of the rack, laid
// forward": 5.5 m to port on the forward slope, the knuckle sunk in the
// shell at +31 and the point at +39.
pelagia.spineGun(
  root,
  { knuckle: ridge, spike: ridge },
  { x: 31, y: back(31, -5.5) + 0.3, z: -5.5, r: 0.6, length: 8, cut }
);

// "A spine on the crest of each plate leaning to port and to starboard by
// turns": one thorn on the crown of the head shield and of each plate
// behind it.
pelagia.backThorns(root, ridge, {
  crown: back,
  thorns: [
    { x: 22, z: 0.7, length: 4.6, curl: [0.08, 0.22] },
    { x: 11.2, z: -0.7, length: 4.2, curl: [0.1, 0.18] },
    { x: 5.4, z: 0.6, length: 3.8, curl: [0.06, 0.24] },
    { x: -0.6, z: -0.6, length: 3.5, curl: [0.1, 0.2] },
    { x: -6.3, z: 0.5, length: 3.1, curl: [0.07, 0.22] },
    { x: -11.2, z: -0.4, length: 2.6, curl: [0.09, 0.18] },
  ],
  r: [0.75, 0.1],
  sink: 0.8,
  rake: -0.3,
  steps: 6,
  cut,
});

// The charge rack, as the law grows it: the cells carried in a beaded pod
// off each flank on a petiole, four to starboard and three to port, each
// pod one part. They are the rank of walking limbs too, grown as the one
// pair the law allows.
const POD = { root: 6, in: 1.5, y: 0.6, head: [-3, 1.2, 27], squash: 0.6 };
const pod = (name, sgn, beads) =>
  pelagia.beadedPod(root, chitin, {
    name,
    root: [POD.root, POD.y, sgn * (rAt(POD.root) - POD.in)],
    head: [POD.head[0], POD.head[1], sgn * POD.head[2]],
    squash: POD.squash,
    stalk: { width: 2.6, square: 0.6, into: 1.5, steps: 12 },
    ...beads,
    cut,
  });
const PODS = {
  s: pod('charge_pod_s', 1, { cells: 4, pitch: 6.5, cell: 8, web: 4.7, beak: 5 }),
  p: pod('charge_pod_p', -1, { cells: 3, pitch: 7.2, cell: 8.4, web: 4.9, beak: 3.8 }),
};

// "Open-topped cells in two ranks, each a round well with a hinged lid, the
// lids standing open upward": a cup on each cell's crown, hinged aft.
pelagia.chargeCups(
  root,
  { cup: ridge, floor: chitin, lid: membrane, node: ridge },
  {
    crown: (x, z) => (z > 0 ? PODS.s : PODS.p).back(x, z),
    cells: [
      ...PODS.s.centres.map((x) => ({ side: 's', x, z: POD.head[2] })),
      ...PODS.p.centres.map((x) => ({ side: 'p', x, z: POD.head[2] })),
    ],
    r: 2.3,
    wall: 0.4,
    proud: 1.3,
    sink: 0.8,
    sag: 0.4,
    throat: 0.6,
    swell: 0.35,
    depth: 1.0,
    node: { r: 0.6, squash: 0.75 },
    lid: { t: 0.25, open: 1.35, length: 3.8, width: 4.0 },
    cut,
  }
);

// "A ribbed pressure keel under all of it": a ridge spindle under the
// belly that follows it, six growth rings along it.
const keelAt = (x, hb, hh, sink) => [x, hb, hh, -back(x, 0) - hh + sink];
pelagia.grownKeel(root, ridge, {
  stations: [
    [30, 0, 0, -back(30, 0) + 0.3],
    keelAt(24, 1.1, 1.3, 1.0),
    keelAt(14, 1.5, 1.6, 1.0),
    keelAt(4, 1.6, 1.7, 1.0),
    keelAt(-4, 1.4, 1.5, 0.9),
    [-11, 0, 0, -back(-11, 0) + 0.3],
  ],
  rings: { count: 6, proud: 0.3, rise: 0.6, halfWidth: 0.5, inset: 5 },
  cut,
});

// "Dim: rows of photophores on the plates' flanks near their rims in a
// pattern that repeats on neither side": a row a flank on the head shield
// and a shorter one on the plates behind it.
const rim = (x) => rAt(x);
pelagia.rimBuds(root, light, {
  rim,
  crown: back,
  name: 'bud_rim',
  ranks: { s: { from: 34, pitch: 8, count: 4 }, p: { from: 30, pitch: 9, count: 3 } },
  at: 0.84,
  r: 0.95,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});
pelagia.rimBuds(root, light, {
  rim,
  crown: back,
  name: 'bud_aft',
  ranks: { s: { from: 0, pitch: 5.5, count: 3 }, p: { from: -1.5, pitch: 7, count: 2 } },
  at: 0.8,
  r: 0.8,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-pelagia.glb');
