/**
 * The Succentor — the Directorate's carrier, 130 m (docs/units.md, "The
 * carriers"; the Succentor block of docs/asset-prompts-3d.md Block 3, read
 * with the Directorate FACTION block and docs/factions.md "Silhouette
 * law"). The block, less the price and what it says of a cradle's parts:
 *
 * "The deep deck, 130 m — the precentor's deputy, a carrier that sits in
 * the Abyssal and launches its flight into the band it is already in. It
 * has no gun of its own; its gun is five Trebles, somewhere else (SIG 20
 * idle, 30 cruise, +35 at every launch; no gun; HYD 60; PR 4, the Dredge's
 * water; 900 hull; 34 m/s). The Dredge's deep carapace drawn out round a
 * deck. Aft, two small lapped tail plates, each with a pale lip and a
 * spine, marginal spines off their rims at different stations each side, a
 * telson and two tail spines. Amidships, five broad low deck plates, the
 * flattest back the navy grows, each lapping the next under a thin pale
 * lip: the deck is flat, and a join is a waist in the rim and a pale line
 * across the back, at each of the four, and never a ridge across it, and a
 * plate widens at once from under the plate ahead, so a berth has deck
 * under it. The deck's after edge is the aftmost plate's lip, over the
 * tail. At the bow, a head plate with a closed, rounded prow and a pale
 * lip over the deck, carrying a studded listening dome 8.5 m across, six
 * studs round it, with a violet aft dome 4 m across off the centreline,
 * and a short rostrum on the keel. An antenna reaches ahead of the head
 * either side of the rostrum, wide-set, with open water between: a stout
 * scape off each shoulder and a bare whip from its elbow. The starboard
 * antenna forks at the elbow, a second, shorter and finer whip spread
 * inboard of the first and never laid beside it, so the hull reaches with
 * three whips, two to starboard and one to port, the starboard rank one
 * longer as the Precentor's is; every whip ends in a fine point, a feeler
 * and not a finger. On each deck plate sits one cradle, alternating sides
 * from the bow: three to starboard and two to port. Each cradle is laid
 * with its bow 30° outboard and cut to the Treble that is not in it. A
 * rank of five walking limbs down each flank, paired across the keel, one
 * pair to a deck plate, each folded at the knee: a thigh out from under
 * the rim to a knee standing clear of the shell, and the shank folded back
 * down under the deck. A short spine stands off the rim of each deck plate
 * on the flank its cradle is not on, so each flank alternates mouth and
 * spine from the bow, starboard a mouth first and port a spine first, with
 * a knee between each two and a fifth astern of the last. Dim: a row of
 * photophores down each flank of the deck, never answering across the
 * keel, and a sill lit across every cradle's mouth."
 *
 * Accent: the odd whip, `antenna_s_branch` — the starboard antenna's second whip, no partner to port.
 *
 * Redrawn in lapped plates (#2271, a hull of #2248's second step). The
 * shell is `lappedShell`, the plate the owner picked on the Thurible
 * (docs/screenshots/issue-2248/target.png; hulls/thurible.mjs), and the
 * berths are cut to the Treble as that redraw left it (`trebleBody`,
 * hulls/treble.mjs). The antennae, the dome, the berths' parts, the
 * limbs and the telson are the hull #2027 drew, which was eight orbs in
 * three series; "WHAT MOVED" lists what the plate changed, and "THE
 * DECK" the one call this redraw took. This file at `1cd064534` has that
 * hull's header.
 *
 * Metre-true at 130 m along +X, the plates' rims on y = 0: the starboard
 * antenna's point is the bow at +65 and the telson's base ring the stern
 * at −65, 64.3 m across the knees of the middle limb pair and 20.3 m from
 * the foot of a limb at −7.7 to the tip of the tallest clasp. 149 parts,
 * 7,822 triangles, five finishes: the navy's `shell_violet`,
 * `shell_black`, `horn_pale` and `weld_steel` (`hullSkins`, #2248), and
 * `biolight_crimson` at two strengths, 1 on the sills and 1.7 on the
 * marks. The eight orbs, three ridges and three pale lines were 2,520 of
 * the 6,364 triangles the hull had; the lapped shell is 3,938.
 *
 * THE DECK. The navy's plate is a lip, a step and a shadow at every
 * join. A flight deck stepped five times is a different ship, and a
 * berth 16 m long lies over a join. So a deck plate is the navy's plate
 * drawn flat, by `FLAT`: it comes out at 0.97 of the height of the plate
 * ahead (`low`, and `fit`, which is new in the module for this deck),
 * where the navy's comes out at 0.85 or less; it widens at once
 * (`early`); its corners are drawn half as far (`spur`); it has no raised
 * axis and no dark neck; and its pale lip is 0.05 of its length, 0.8 to
 * 0.9 m, for the navy's 0.075. So each join is a step of 0.4 to 0.8 m
 * on the keel, about 2.5 m at 19 m out, where the plate astern is still
 * widening, a scalloped rim, a pale line across the back, and violet
 * against black. Drawn with no lips, as this file first had it, the deck
 * read from low as one long hull with a notched rim.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`. Each is a black scape
 *   rooted inside the head's prow at (+40.5, ±7), 1.5 m above the rims,
 *   9.1 m long, splayed 0.40 rad outboard and rising 0.8 m to an elbow at
 *   (+48.9, ±10.6); and a black whip from the elbow, 6 m at 0.85 rad
 *   outboard to a bend at (+52.9, ±15.1) and from the bend dead ahead and
 *   level to its point (`antenna`). The starboard whip's point is at
 *   +65.0, the bow; the port's at +64.2. The head's nose is at +49.3. The
 *   starboard scape is drawn on radii of 1.75 to 1.5 m and its whip on
 *   1.5, 1.3 and 0.14; the port on 1.6 to 1.4 and 1.4, 1.2 and 0.14.
 * - **The odd whip**, `antenna_s_branch`, black: a second whip from the
 *   starboard elbow, 4.5 m at 0.45 rad inboard to a bend and from there
 *   level and still 0.35 rad inboard of dead ahead to a point at +59.0,
 *   on radii of 1.1, 0.8 and 0.14 m (`antenna` `branch`, `sweep`). The
 *   port antenna carries none.
 * - **A rostrum on the keel**: a black five-sided point 12.5 m long and
 *   2.9 m across from above at its base, which is 4.8 m inside the head's
 *   nose, its point at +57.0, 7.7 m ahead of the nose.
 * - **The head plate**, `tergite_7`, black: 19.3 m from its nose at
 *   x = +49.3 to its lip at +30, 34 m across at the lip and 6.0 m tall
 *   there as cut, its prow closed and rounded, its pale lip,
 *   `tergite_lip_7`, standing over the foremost deck plate.
 * - **The listening dome**, violet: 8.5 m long and 8.5 m across as cut,
 *   centred at x = +40.6 on the keel, its top 7.2 m above the rims, six
 *   black five-sided studs round it to 7.8 m. Astern of it and to port,
 *   `dome_aft`: a violet dome 4.0 m across at (+33.7, −3.5), its top at
 *   6.0 m, on the head plate's skin ahead of its lip.
 * - **Five deck plates**, `tergite_6..2`, violet and black by turns from
 *   the bow: 17.5, 15.5, 15.5, 15.5 and 18.5 m from fore end to after
 *   edge on the keel, 48, 51, 52, 50 and 46 m across there, and 7.2, 7.7,
 *   7.8, 7.5 and 6.9 m tall: the crown is 0.15 of the beam, and the
 *   plate 0.28 as deep as it is wide with its belly. Their after
 *   edges stand at x = +14.5, +1, −12.5, −26 and −42.5, each plate coming
 *   out 2 m ahead of the edge before it. The foremost comes out from
 *   under the head as the navy's plate does, lower than the head's lip;
 *   the others as "THE DECK" says. The two end plates are the longer:
 *   the foremost reaches forward under the head's lip and the aftmost
 *   aft, so that the end berths have deck under them. Each trails a thin
 *   pale lip, `tergite_lip_6..2`; the aftmost's stands over the tail.
 * - **Five cradles**, `cradle_s0`, `cradle_p0`, `cradle_s1`, `cradle_p1`
 *   and `cradle_s2` from the bow, one to a deck plate, alternating sides
 *   from starboard, each laid with its bow 30° outboard (`cradles`). They
 *   are asked at x = +19.2, +6.8, −5.6, −18 and −30.4, 10.5 m off the
 *   keel: a 12.4 m pitch, the foremost 3 m astern of the middle of its
 *   plate's open back, where that plate has widened from under the head,
 *   and the aftmost 3.9 m ahead of its own, its coaming short of the
 *   deck's after lip. In each, a black floor in the plan of the Treble's body grown
 *   0.6 m, a steel coaming round it standing 1.3 m over the floor and
 *   open at the mouth, a lit sill across the mouth, two steel launch
 *   mandibles and two black clasps standing open at the craft's waist,
 *   which is 1.7 m astern of its middle now. No berth touches a part that
 *   is not a deck plate (`contacts.mjs`).
 * - **Five limbs a side**, `limb_s0..4` and `limb_p0..4`, black, paired
 *   across the keel, a pair to each deck plate, 2 m astern of the middle
 *   of its open back (`foldedLimbs`). Each is one five-sided run through
 *   three joints on radii of 1.5, 1.25 and 0.35 m. The hip is 2.6 m under
 *   the rims and 4.4 m inside the flank. The thigh runs 13.4 m outboard,
 *   4.6 m up and 0.25 rad ahead of square to a knee 2 m above the rims,
 *   26.8 to 30.9 m off the keel. The shank comes back down the same line
 *   to a foot 7.5 m under the rims, inside its plate's rim. On each knee
 *   a black orb, `limb_*_knee`. A limb touches its own plate and its own
 *   knee and nothing else (`contacts.mjs`).
 * - **Five rim spines**, `rim_spine_p0`, `_s0`, `_p1`, `_s1` and `_p2`
 *   from the bow, black and five-sided, 4.4 m long and 2 m across at the
 *   root: one to a deck plate on the flank its cradle is not on, leaving
 *   the rim 3.25 m ahead of the middle of the plate's open back, 5.25 m
 *   ahead of that flank's limb and astern of the corner of the plate
 *   ahead, 1 m above the rims, canted 1.05 rad outboard and raked 0.25
 *   forward (`rimSpines`).
 * - **Four marginal spines on the tail**, `tail_rim_spine_p0`, `_s0`,
 *   `_s1` and `_p1`, black: 3.4 m long on plate 1, leaving the rim at
 *   x = −46.5 to port and −48.2 to starboard, and 3 m on plate 0, at
 *   −55.2 to starboard and −56.6 to port, raked 0.6 rad aft.
 * - **Two tail plates**, `tergite_1`, black, and `tergite_0`, violet:
 *   11 and 9.5 m from fore end to lip, 26 and 19 m across at the lip, the
 *   lips at x = −51.5 and −59. Each carries one black spine raked 0.3 rad
 *   forward, a metre ahead of its middle: 7 m long and 4.5 m to port on
 *   plate 1 and 6 m and 3.5 m to starboard on plate 0.
 * - **The telson**, black: an eleven-sided cone, its base ring the stern,
 *   7.5 m across, its apex 11 m forward inside the last plate. Two black
 *   tail spines 7 m long lie either side of it from x = −56.2 to −63.0,
 *   5.3 to 8.5 m off the keel.
 * - **Nineteen lights**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each scape, of the
 * rostrum and of every limb is inside the shell, but the foremost limb
 * pair's, of which 99 % is, measured as 400 points over each cap
 * (`lappedShell` `inside`). The telson's apex is inside the last plate.
 * The listening dome's and the aft dome's lower halves are inside the
 * head, and the rostrum's base stands 0.58 m clear of the dome there.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs succentor` reads the
 * baked map: mirror 0.98; three waists of 16, 14 and 13 %, stern to bow,
 * three of the four deck joins; forked reach 12 %; five limbs a side
 * standing 6.3 to 7.6 m clear. The same command names the nearest plan
 * live and reads the overlap with the Treble's, which the law holds
 * under 0.85. Things the measure asks of the shape, which a later edit
 * can break without any part looking wrong:
 *
 * - **A part 3.9 m thick or more (3 % of the length) is read as body.**
 *   The rostrum is 2.9 m across at its base, the scapes and whips 3.5 m
 *   and under, the limbs 3.0 m at the hip and the knees 2.6 m, so the
 *   keel between the antennae reads as open water and each limb as a
 *   limb.
 * - **A notch counts from a tenth of the widest body beam**, 50 m on the
 *   map: 5 m. The three counted joins are 7.0, 7.0 and 6.5 m deep. The
 *   foremost deck join, at +13.3, is 3 m deep, since the plate ahead of
 *   it is still widening from under the head, and is not counted; the
 *   join behind the head is shallower still, a plate 48 m across coming
 *   out from under one of 34. The law asks three. `FLAT`'s `tuck` sets
 *   them: at 0.72 the aftmost deck plate comes out 33 m across, and the
 *   foremost, held under the head's lip, 22 m.
 * - **The limbs are counted only from 4 m clear**, and the rim spines are
 *   kept under it: they read 2.1 to 3.4 m at 4.4 m long. So the rank the
 *   measure counts is the limbs and nothing else.
 * - **The berths set where the deck's ends are.** A berth's tongue and
 *   its stern both need deck under them (`cradles` refuses an overhang).
 *   With five plates of one length the foremost berth's tongue stood
 *   over open water beside the narrow fore end of its plate, and the
 *   aftmost's stern over the tail.
 *
 * WHAT MOVED from the orbs, and why:
 *
 * - **One series for three.** The tail, the deck and the head were three
 *   calls with three lips; `lappedShell` fits each plate to the one
 *   ahead, so they are one list, and a deck plate's differences are its
 *   own entries (`FLAT`).
 * - **The stations.** A deck orb 25 m long lay 10.6 m over the next on a
 *   13.5 m pitch; a deck plate lies 2 m over it on the same pitch, but at
 *   the ends ("THE PLAN"). The head's nose is 0.5 m further forward, at
 *   +49.3, and each plate's beam and height at its after edge are its
 *   orb's.
 * - **The underside.** An orb was as deep under the axis as it was tall
 *   over it, 15.6 m through amidships. A plate's rims lie on y = 0 and
 *   its belly is 0.85 of its crown, 14.4 m through there.
 * - **The berths** stand on a 12.4 m pitch for 13.5 ("WHAT IT IS"), and
 *   are cut to the lapped craft, which is widest abaft its middle, with
 *   the clasps 1.7 m further aft.
 * - **The limbs** are 2 m astern of the middle of each plate's open back
 *   and the rim spines 3.25 m ahead of it, where both stood at the orb's
 *   middle and 5 m ahead: at the middle a thigh passed under the corner
 *   of the plate ahead and touched it. The hips are 4.4 m inside the
 *   flank for 1.2, and the thigh 13.4 m for 9, so the knees stand where
 *   they stood, to 2.5 m.
 * - **The antennae's shoulders** are 3 m further aft and 1 m nearer the
 *   keel, inside the prow, and each scape that much longer to the elbow
 *   it had. **The rostrum** is 0.5 m longer aft. **The dome** is 0.3 m
 *   further forward and its aft dome 1 m, 6.9 m apart for 7.5, both
 *   ahead of the head's lip.
 * - **The tail's spines** are seated on the facet under them (`spineRank`
 *   `on`) where `tergites` typed them over an orb's crown, and the tail
 *   spines beside the telson are 1.5 m further aft, with the tail's lip.
 *   The four marginal spines on the tail are new: with a pale lip on
 *   every deck plate the hull's unlit panels read a median edge of
 *   3.47 m, past the navy's 1 to 3 m, and with them 2.77 m.
 * - **The coamings** are cut to the craft's envelope with its notches
 *   closed over 4 m (`cradles` `smooth`) for the builder's 1.2: at 1.2 a
 *   lapped craft's corners put two dents in each side.
 * - **The lights**, below.
 *
 * THE LIGHT. Fourteen marks and five sills, and nothing else.
 *
 * "Dim running lights along the hull line": a row down each flank of the
 * deck (`photophores`), each mark a rank of three points 0.6 m square
 * (`pointRank`), at 0.9 of the half-beam of the plate under it, on that
 * plate's skin. Eight to starboard, at x = +25.2, +16.2, +6.6, −2.7,
 * −11.1, −18.2, −30.6 and −39.9, and six to port, at +20.9, +12.2, +2.5,
 * −7, −22.3 and −35.8. The stations are typed, where they stood on one
 * 9 m pitch from +26 and +21.5: a rank may not lie on a lip or across a
 * join, a port mark stands 4 m or more from the starboard marks either
 * side of it (`apart: 4`), and abreast of the waist of a berth on its own
 * flank a mark is hidden from across the keel by that berth's coaming.
 * From the home camera five of the six port marks show whole, and `_p4`
 * 94 %.
 *
 * `photophore_rim_s0` is the bow beam's lamp, and stands at 0.94 of its
 * plate's half-beam, 16.5 m off the keel. At 0.9, close astern of the
 * head, the head's corner cut a quarter of the beam, and at the station
 * this file first gave it, +28, nine tenths; the orbs cut none. From
 * here it loses a hundredth
 * (docs/screenshots/issue-2185/own-plate.mjs).
 *
 * "A sill lit across every cradle's mouth": five, at strength 1, each
 * 0.7 m deep and as wide as the craft at the mouth. The mast beam starts
 * at `cradle_p0_sill`, the foremost of the lights that stand within a
 * metre of the highest; `cradle_s0_sill`, which it started at, is the
 * lowest of the five now that the foremost berth stands on a plate that
 * comes out low from under the head
 * (packages/frontend/src/game/hullLampSeats.ts).
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads none
 * hidden and none floating, and the light that shows from above is
 * 99.0 % of what the orbs showed
 * (docs/screenshots/issue-2248/step-1/held.mjs). The bake at E(20) = 1.88
 * read raw E = 6.19 and dimmed it ×0.304 (`tools/hull-maps/models.mjs`,
 * sig 20).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `cradle_p*`, `limb_p*`,
 * `rim_spine_p*`, `tail_rim_spine_p*`, `photophore_rim_p*`,
 * `tail_spine_p`, `tergite_spine_1`
 * and `dome_aft` are at −z; `antenna_s` and its branch, `cradle_s*`,
 * `limb_s*`, `rim_spine_s*`, `tail_rim_spine_s*`, `photophore_rim_s*`,
 * `tail_spine_s` and
 * `tergite_spine_0` at +z.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell
 * is no ring the measure reads: the head, the deck plates and tail plate
 * 1 are fifteen facets from rim to rim and tail plate 0 eleven, where the
 * rule's share for a half turn is seven (Block 2c records the exception).
 * `node tools/hull-models/facets.mjs directorate --parts` names no ring
 * of this hull, and its unlit panels read a median edge of 2.77 m over
 * 89, inside the navy's 1 to 3 m.
 *
 * WHAT THE MODULE GAINED with this hull and its craft (#2271):
 * `lappedShell`'s `fit`; `trebleBody.lapped` and `bodyShell`, the craft's
 * shell built once for its own script and for `bodyHalfBeam`;
 * `cradles` reads a lapped craft's belly; and `rimSpines` takes a `name`
 * for a second rank on one hull.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 130;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The tail, stern first, as `lappedShell` takes a plate: `[its middle, its
 * half-length, its crown's height at the lip, its half-beam there]`. Two
 * plates growing toward the deck, 0.43 to 0.44 as tall as they are wide,
 * a little rounder than the deck's because a tail is a pressure body,
 * each with a pale lip and a spine.
 */
const TAIL = [
  [-54.25, 4.75, 4.2, 9.5, { early: 0.7 }],
  [-46, 5.5, 5.6, 13],
];
/**
 * The deck: five broad plates, one a berth, their crowns 0.15 of their
 * beam and the middle one the widest, each coming out 2 m ahead of the lip
 * before it. A deck plate is not the navy's plate in five things, all
 * `FLAT`: it comes out nearly as tall as the plate ahead (`low`, `fit`),
 * so a join is a small step; it widens at once (`early`), so a berth has
 * deck under it and the join is still a waist in the rim; its corners are
 * drawn half as far (`spur`); it has no raised axis (`crest`) and no dark
 * neck (`neck`); and its pale lip is thin (`lip`). The aftmost's lip is
 * the deck's after edge, over the tail.
 */
const FLAT = { low: 0.97, fit: 0.97, tuck: 0.72, early: 0.6, spur: 0.1, crest: 0, neck: 0, lip: 0.05 };
/** Each deck plate's fore end and lip on the keel, its crown's height and its half-beam, stern first. */
const DECK = [
  [-24, -42.5, 6.9, 23, FLAT],
  [-10.5, -26, 7.5, 25, FLAT],
  [3, -12.5, 7.8, 26, FLAT],
  [16.5, 1, 7.7, 25.5, FLAT],
  [32, 14.5, 7.2, 24, { ...FLAT, low: 0.75, fit: 0.85 }],
].map(([fore, lip, sy, sz, own]) => [(fore + lip) / 2, (fore - lip) / 2, sy, sz, own]);
/** The head: one plate with a closed prow, carrying the dome. Its nose is where the reach is counted from. */
const HEAD = [[39.65, 9.65, 6.2, 17]];

/** One shell, numbered from the stern: the tail 0 and 1, the deck 2 to 6, the head 7. */
const SHELL = directorate.lappedShell({ segments: [...TAIL, ...DECK, ...HEAD], belly: 0.85, cut });
/** The shell's height over a plan point, the plate that shows on the keel at a station, and the outermost shell at a height. */
const { crown, rim, flank } = SHELL;
/** The middle of each deck plate's open back, bow first: where a limb pair and a rim spine stand. */
const PLATES = [22.25, 7.75, -5.75, -19.25, -34.25];
/**
 * Where the five berths stand, bow first, on a 12.4 m pitch: the foremost
 * 3 m astern of its plate's middle, since that plate comes out narrow
 * from under the head and a berth's tongue needs deck under it, and the
 * aftmost 3.9 m ahead of its own, its coaming short of the deck's after
 * lip.
 */
const BERTHS = [19.2, 6.8, -5.6, -18, -30.4];

const { violet, black, horn, steel } = directorate.hullSkins();
const crimson = directorate.ink.biolightCrimson();
const LIGHT = directorate.pointRank({ size: 1.3, shell: SHELL });
const points = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_succentor';

// The body: eight lapped plates in one series from the stern, violet and
// black turn about. The tail's two, the aftmost deck plate and the head
// trail a pale lip; the four deck plates between trail none.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// A spine off each tail plate, raked forward: starboard 3.5 m off the keel
// on plate 0 and port 4.5 m on plate 1.
const LEAN = [Math.sin(0.3), Math.cos(0.3), 0];
directorate.spineRank(root, {
  name: 'tergite_spine',
  on: SHELL.rest,
  spines: TAIL.map(([x], i) => {
    const z = i % 2 ? -4.5 : 3.5;
    return [i, black, 1, i % 2 ? 7 : 6, [x + 1, crown(x + 1, z), z], LEAN];
  }),
});

// A short rostrum on the keel, between the antennae, its base inside the
// head. Under 3.9 m across (3 % of the length), or the measure reads it as
// body and the reach as unforked. The telson's base ring is the stern at
// −65, its apex buried 11 m forward, and the Dredge's two tail spines off it.
const ROSTRUM = { tip: 57, r: 1.6, length: 12.5 };
directorate.rostrum(root, black, { ...ROSTRUM, cut });
directorate.telson(root, { violet: black, black }, {
  tip: STERN,
  r: 3.8,
  length: 11,
  cut,
  tailSpines: { x: -59.5, y: 1.5, z: 6.5, r: 0.9, length: 7, splay: 0.35 },
});

// The antennae, each by its own call (`antenna`): the starboard one forks
// at its elbow, and its second whip is the accent; its first whip's point
// is the bow, and the port one's is 0.8 m short of it. The second whip is
// finer and spreads inboard of the first all the way to its point, 6 m
// short of the bow: laid parallel the two were a claw's fingers.
// Each scape roots inside the head's prow and runs to the elbow it had.
const SHOULDER = [40.5, 1.5, 7];
const ELBOW = [48.9, 10.6];
const SCAPE = {
  length: Math.hypot(ELBOW[0] - SHOULDER[0], ELBOW[1] - SHOULDER[2]),
  splay: Math.atan2(ELBOW[1] - SHOULDER[2], ELBOW[0] - SHOULDER[0]),
  rise: 0.8,
};
const WHIP = { length: 6, splay: 0.85 };
// Every whip ends on a radius of 0.14 m, 0.25 m across as cut: a feeler, where a
// blunt end is a finger.
const POINT = 0.14;
directorate.antenna(root, { scape: black, whip: black }, {
  side: 's',
  shoulder: SHOULDER,
  scape: { r: [1.75, 1.5], ...SCAPE },
  whip: { r: [1.5, 1.3, POINT], ...WHIP, to: BOW },
  branch: { r: [1.1, 0.8, POINT], length: 4.5, splay: -0.45, sweep: -0.35, to: BOW - 6 },
});
directorate.antenna(root, { scape: black, whip: black }, {
  side: 'p',
  shoulder: SHOULDER,
  scape: { r: [1.6, 1.4], ...SCAPE },
  whip: { r: [1.4, 1.2, POINT], ...WHIP, to: BOW - 0.8 },
});

// The ears: a studded dome 8.5 m across on the head plate's prow, and the
// violet aft dome 6.9 m astern of it, off the centreline to port, both
// ahead of the head's lip.
const DOME = 40.6;
const AFT = DOME - 6.9;
directorate.listeningDome(root, { red: violet, violet, black }, {
  x: DOME,
  y: crown(DOME, 0) - 1.2,
  r: 4.4,
  ry: 3.4,
  studs: { radius: 2.6, lift: 2.8, length: 2.6, r: 0.4 },
  aft: { x: AFT, y: crown(AFT, -3.5) - 0.8, z: -3.5, r: 2.1, ry: 1.8 },
  cut,
});

// The deck: five cradles cut to the Treble, one a deck plate at `BERTHS`,
// alternating sides from the bow — three to starboard and
// two to port — each laid 30° outboard (the header).
const BERTH = ['s', 'p', 's', 'p', 's'];
directorate.cradles(root, { black, steel, lamp: crimson }, {
  crown,
  craft: directorate.trebleBody,
  cant: Math.PI / 6,
  cradles: BERTHS.map((x, k) => ({ side: BERTH[k], x, z: 10.5 })),
  // The coaming follows the craft's envelope, not its notches: at the
  // builder's 1.2 a lapped craft's corners put two dents in each side.
  smooth: 4,
  cut,
});

// A spine off each deck plate's rim, on the flank its cradle is not on,
// 3.25 m ahead of the middle of the plate's open back: rooted at y = 1 in the flank, canted
// 1.05 outboard, raked 0.25 forward. Short, so the measure counts the
// limbs as the rank and not these (the header, "THE PLAN").
directorate.rimSpines(root, black, {
  rim: flank,
  spines: PLATES.map((x, k) => ({ side: BERTH[k] === 's' ? 'p' : 's', x: x + 3.25, length: 4.4 })),
  r: 1,
  rake: -0.25,
  cant: 1.05,
  sink: 0.8,
});

// Marginal spines off the two tail plates, at different stations each side,
// raked aft: `tail_rim_spine_${side}${i}`. Short, as the deck's are, so the
// measure does not count them as limbs. With a pale lip on every deck plate
// the hull's unlit panels read past the navy's band without them.
directorate.rimSpines(root, black, {
  rim: flank,
  name: 'tail_rim_spine',
  spines: [
    { side: 'p', x: -46.5, length: 3.4 },
    { side: 's', x: -48.2, length: 3.4 },
    { side: 's', x: -55.2, length: 3 },
    { side: 'p', x: -56.6, length: 3 },
  ],
  r: 0.8,
  rake: 0.6,
  cant: 1.05,
  sink: 0.8,
});

// The walking limbs, folded: five a side, a pair to each deck plate, 2 m
// astern of the middle of its open back, the thigh out from under the rim to a knee and the shank back
// down under the deck (`foldedLimbs`), the fold swept 0.25 forward.
const LIMB_HIP = { y: -2.6, sink: 4.4 };
directorate.foldedLimbs(root, { steel: black, black }, {
  xs: PLATES.map((x) => x - 2),
  rim: flank,
  hip: LIMB_HIP,
  knee: { out: 13.4, rise: 4.6, r: 1.6 },
  foot: { in: 9.5, drop: 9.5 },
  r: [1.5, 1.25, 0.35],
  sweep: 0.25,
  cut,
});

// "Dim running lights along the hull line": a row down each flank of the
// deck, eight to starboard and six to port, each a rank of three points on
// its own plate's skin at 0.9 of that plate's half-beam (`photophores` on a
// lapped shell). The stations are typed: with a lip at every join no one
// pitch clears the lips, the berths' outboard mandibles and the 4 m the rows
// keep from each other across the keel. The foremost starboard mark is the
// bow beam's lamp, and stands where the head does not cut the beam.
const RIM = {
  s: [[25.2, 0.94], 16.2, 6.6, -2.7, -11.1, -18.2, -30.6, -39.9],
  p: [20.9, 12.2, 2.5, -7, -22.3, -35.8],
};
directorate.photophores(root, points, {
  spots: ['s', 'p'].flatMap((side) =>
    RIM[side].map((at, j) => {
      const [x, share = 0.9] = [at].flat();
      const z = (side === 'p' ? -1 : 1) * share * rim(x, 0);
      return [`photophore_rim_${side}${j}`, x, crown(x, z) + 1, z];
    })
  ),
  points: LIGHT,
  rest: SHELL.rest,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'succentor-directorate.glb');
