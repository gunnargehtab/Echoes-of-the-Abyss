/**
 * The Abyssal Submersible, the Directorate's — 95 m (docs/units.md; the
 * Abyssal Submersible block of docs/asset-prompts-3d.md Block 3, which
 * pairs the kind with the Directorate, read with its FACTION block and
 * docs/factions.md "Silhouette law").
 *
 * "Mid-size deep-raiding hull, 95 m, born to crush depth (Pressure Rating
 * 3, SIG 22 idle). Heavy segmented pressure carapace: a head plate and
 * four shell plates behind it, overlapping, a waist at every join, then a
 * jointed tail of three segments drawn down to a telson fan of three
 * blades; a rostrum on the keel with one barb off its starboard edge and
 * none to port, and two unequal eyes on the head's shoulders. Folded
 * manipulator limbs: the foremost pair carried ahead of the head, one
 * either side of the rostrum with open water between, each a thin arm out
 * to an elbow, a forearm swelling to a club at the wrist and a claw shut
 * back from the wrist toward the head, the port one the crusher, its club
 * and its claw the larger; astern of them a rank of three down each flank,
 * paired across the keel, each an arm raised to an elbow standing clear of
 * the shell and a claw laid forward from the elbow and in toward the hull.
 * A spine on the crest of every plate and tail segment, leaning to port
 * and to starboard by turns; marginal spines off the last plate and the
 * tail at different stations each side; a pressure keel under the
 * carapace. Dim red photophores, and a fainter red along the plate rims,
 * the tail joints, the rostrum and the claws."
 *
 * Accent: the crusher, `striker_p` — the port striker, its club and claw the larger.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was a
 * port of the approved export: a cone of a head, five carapace plates,
 * four tail segments and a telson of three plates, with seven limbs folded
 * under the belly, four to port and three to starboard. The law's measure
 * read it at mirror 0.83, with no waist, a reach of 5 %, no limb standing
 * clear on either side and no accent, nearest the Commune's Verger, a
 * plan #2028 has since redrawn. The block was amended to the law
 * first and this file answers the amended block; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. `634d0b65`
 * has the port and its header.
 *
 * Metre-true at 95 m along +X, the hull axis at y = 0: the rostrum's point
 * is the bow at +47.5 and the middle telson blade's point the stern at
 * −47.5, 45.1 m across the elbows of the middle limb pair and 21.2 m from
 * the keel's underside to the tip of the tallest spine. 77 parts, 4,096
 * triangles, and the four materials the port carried: `chitin_trench`,
 * `plate_violet`, `edge_red` and `biolight_crimson`.
 *
 * WHAT IT IS, from the bow:
 *
 * - **A rostrum on the keel**, `rostrum`, lit: a five-sided point 16.5 m
 *   long and 2.5 m across from above at its base, which is 1.1 m inside
 *   the head's nose. Its point is the bow, 15.4 m ahead of the nose.
 * - **The barb**, `rostrum_barb`, lit: a five-sided spine 6.4 m long on a
 *   root radius of 0.42 m, rooted on the rostrum's axis at x = +41, where
 *   the rostrum's own radius is 0.55 m, and raked aft 44° off the keel
 *   line to a tip at (+36.4, +4.4), to starboard. Every corner of its root
 *   is inside the rostrum, and nothing answers it to port.
 * - **The strikers**, `striker_p` and `striker_s`: the foremost pair of
 *   manipulators, one call a side (`manipulator`), alike to the elbow and
 *   unlike from it. Each has a black arm, `_arm`, 8.6 m long and
 *   five-sided on radii of 1.3 to 1.2 m, from a hip sunk 1.0 m into the
 *   head's flank at (+27.5, ±9.15), 1.2 m under the axis, to an elbow at
 *   (+34.5, ±13.6), 1.2 m above it, and the elbow, `_elbow`, a black orb
 *   of 1.4 m radius. From there:
 *   - **The starboard one**: a black forearm, `_forearm`, 10.0 m long and
 *     seven-sided, swelling from 1.3 to 2.1 m of radius, to a wrist at
 *     (+44.4, +12.4), 0.8 m above the axis; the wrist, `_wrist`, a black
 *     orb of 2.0 m radius, the club's end; and the claw, `_claw`, lit: one
 *     five-sided run, 10.3 m in a straight line from the wrist back to a
 *     point at (+35.6, +7.4), 1.2 m under the axis, on radii of 1.5, 1.15
 *     and 0.05 m, its belly 1.0 m off the straight line on the side away
 *     from the forearm.
 *   - **The crusher**, to port: the forearm 8.6 m long and eleven-sided,
 *     swelling from 1.3 to 3.6 m of radius, to a wrist at (+43.0, −12.4),
 *     0.8 m above the axis; the wrist an orb of 3.5 m radius; and the
 *     claw 11.9 m in a straight line from the wrist back to a point at
 *     (+33.4, −5.6), 1.2 m under the axis, on radii of 2.7, 2.2 and
 *     0.05 m, its belly 2.0 m off the line. Its club is drawn 7.2 m
 *     thick at the wrist against the other's 4.2 m. From above and with
 *     nothing over them, its forearm and wrist together cover 58.7 m²
 *     against 38.3, and its claw 42.0 m² against 18.9.
 *
 *   The head's nose is at +32.1. Each wrist's foremost facet is at +46.2,
 *   14.1 m ahead of it and 1.3 m short of the bow; the starboard claw's
 *   point is 3.5 m ahead of the nose and the crusher's 1.3 m. As cut the
 *   two claws' inner edges stand 12.9 m apart across the keel, with the
 *   rostrum and its barb between them.
 * - **The head**, `tergite_7`, and **four carapace plates**, `tergite_6`
 *   to `tergite_3`, every one violet: orbs 17.4, 17.4, 18.1, 17.4 and
 *   14.7 m long, 22.5, 26.8, 28.3, 26.0 and 22.1 m across and 12.4, 14.8,
 *   15.6, 14.4 and 12.0 m deep as cut, the head from x = +14.7 to +32.1.
 *   Plate 5 is the widest.
 * - **Three tail segments**, `tergite_2`, `_1` and `_0`, violet: orbs
 *   10.4, 8.9 and 7.3 m long and 15.5, 12.8 and 10.5 m across as cut.
 * - **Seven joins.** Each plate overlaps the plate astern of it, by 5.7,
 *   6.1, 6.1, 5.0, 4.8, 4.5 and 3.7 m as cut, bow to stern, and where two
 *   cross the plan draws in. Every plate trails a lit lip at its after
 *   end, `tergite_ridge_i`, in `edge_red`: an orb 0.64 of its plate's beam
 *   (0.62 on tail segment 0), 2.8, 2.8, 2.9 and 2.8 m long on the head and
 *   plates 6 to 4, then 2.3, 1.7, 1.4 and 1.1 m, inside the plan. The lips
 *   of the head and plates 6 to 3 are the block's "plate rims" and those
 *   of the tail segments its "tail joints"; tail segment 0's lies across
 *   the fan's root.
 * - **Two eyes on the head's shoulders**, black, five facets round: the
 *   port one 1.8 m long, 1.7 m across and 2.2 m tall as cut, placed at
 *   (+29.6, −5.4), the starboard 2.3 m, 2.2 m and 2.8 m at (+28.8, +6.2).
 * - **Three limbs a side**, `limb_p0..2` and `limb_s0..2`, paired across
 *   the keel on plates 6, 5 and 4, one call each at the same numbers a
 *   pair. A black arm, `_arm`, 10.4 m long and five-sided on radii of 1.35
 *   to 1.2 m, from a hip sunk 1.0 m into the flank 0.5 m astern of the
 *   plate's centre and 1.5 m under the axis — x = +11.3, −0.3 and −11.9 —
 *   up and outboard to an elbow 2.6 m astern of the centre and 4.6 m above
 *   the axis, at (+9.2, ±20.6), (−2.4, ±21.4) and (−14.0, ±20.2); the
 *   elbow, `_elbow`, a black orb of 1.4 m radius; and the claw, `_claw`,
 *   lit: one five-sided run, 12.9 m in a straight line from the elbow
 *   forward, down and inboard to a point 4.6 m ahead of the plate's centre
 *   and 2.6 m under the axis, at (+16.4, ±12.63), (+4.8, ±13.57) and
 *   (−6.8, ±12.25), on radii of 1.2, 0.95 and 0.05 m, its belly 0.9 m off
 *   the line. Each elbow's centre is 7.2 m outboard of its plate's widest
 *   beam as cut, and no claw touches the shell (`contacts.mjs`).
 * - **A keel**, `keel`: a black nine-sided spar 50 m long from x = +27 to
 *   −23, under the head and the four plates, 4.0 m across from above and
 *   5.1 m deep at its fore end, its underside at −8.6.
 * - **Eight dorsal spines**, `dorsal_spine_0..7`, black and five-sided,
 *   numbered from the bow: one on the head and one on each plate and tail
 *   segment astern of it. On the head and the four plates each is seeded
 *   1.4 m ahead of its plate's centre, at x = +24.9, +13.2, +1.6, −10.0
 *   and −21.0; on the tail segments 0.9 m astern of it, at −31.1, −36.3
 *   and −40.7, clear of the lip ahead. Each is 0.12 of its plate's
 *   half-beam off the keel, to port on spines 0, 2, 4 and 6 and to
 *   starboard on 1, 3, 5 and 7, and leans 33° off upright, aft and to its
 *   own side. They are 6.5, 7.1, 7.4, 7.0, 6.4, 5.4, 5.0 and 4.6 m long.
 * - **Five marginal spines**, `rim_spine_*`, black: on plate 3, 4.4 m
 *   long, leaving the rim at x = −21.0 to port and −23.6 to starboard; on
 *   tail segment 2, 3.6 m, at −31.0 to port and −29.2 to starboard; on
 *   tail segment 1, 3.0 m, at −34.8 to port alone; raked 0.6 rad aft
 *   (`rimSpines`).
 * - **The telson fan**, `telson_0..2`, violet: three five-sided blades
 *   from (−41.5, 0), 0.2 m above the axis, pressed to 0.3 of their height
 *   (`tailFan`). The middle one, `telson_1`, runs 6.0 m dead astern to the
 *   stern point and is 4.7 m across as cut; `telson_0` to port and
 *   `telson_2` to starboard are 10.4 m long at 1.0 rad (57°) off dead
 *   astern, their points at (−47.2, ±8.8), 17.6 m apart. The blades'
 *   roots lie under tail segment 0 and its lip.
 * - **Twelve photophores**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs abyssal-submersible` read
 * the baked map on 3 December 2026: mirror 0.93 (0.934); four waists of
 * 22, 25, 26 and 18 %, stern to bow, at x = −18.0, −6.3, +6.3 and +18.1;
 * forked reach 14 %; three limbs a side standing 7.7 to 8.2 m clear;
 * nearest plan the Directorate's Lure, and the first plan of another navy
 * the Consortium's Caisson, and its Thurible since #2030 redrew the
 * Caisson; `node tools/hull-models/plans.mjs
 * abyssal-submersible` reads the nearest plan live. The Commune's Verger,
 * which the port matched nearest, reads well under both. With matched
 * strikers (`630c03ed`) the mirror read 0.96 and the Lure read closer:
 * the crusher is what the difference buys.
 * Five things the measure asks of the shape,
 * which a later edit can break without any part looking wrong:
 *
 * - **A part on the keel 2.85 m thick or more (3 % of the length) is read
 *   as body.** The rostrum is 2.5 m across at its base, so the measure
 *   strips it and the keel ahead of the nose reads as open water. The
 *   strikers' clubs are drawn 4.2 and 7.2 m thick at the wrist, but they
 *   stand off the keel on arms 2.6 m thick, which the measure strips too,
 *   so each is a piece of its own and no part of the body, 67.8 m² of map
 *   to starboard and 100.3 m² to port: the map is forked from x = +32.75
 *   to +46.25. The flank limbs' arms are 2.7 m thick at most
 *   and their elbows 2.2 to 2.3 m across from above, so each limb is a
 *   piece beside the body and not a bulge of it.
 * - **A notch counts from a tenth of the widest body beam**, 29.75 m on
 *   the map: 2.98 m. The four counted joins are 4.75, 6.75, 7.25 and
 *   4.0 m deep, stern to bow. The measure finds two more notches in the
 *   middle 70 % of the length, where the waists are read and which ends
 *   at −33.25, and counts neither: the join between plate 3 and the tail,
 *   at −28.3, 1.5 m deep, and a dip of one pixel, 0.25 m, at +26.6, where
 *   the head's flank draws in astern of the strikers' hips.
 * - **The limbs are counted only from 4 m clear.** The marginal spines
 *   read 1.3 to 3.0 m, the points of the telson's side blades 1.7 and
 *   1.9 m, and the point of its middle blade 1.25 m, a piece the measure
 *   gives to starboard because its centre falls 0.1 m off the keel. Every
 *   other piece along the body's length is four pixels or fewer and reads
 *   0.25 m. So the tail does not read as more limbs.
 * - **The telson is astern of x = −40.4**, outside the middle 70 %, so
 *   the tail ahead of it is not read as a waist: the fault the Lure's fan
 *   had at −32 before its redraw (hulls/lure.mjs).
 * - **The nearest plan is a Directorate hull**, ahead of the Caisson
 *   until #2030 redrew it and of the Consortium's Thurible since,
 *   and the Lure's nearest was this hull, ahead of the Consortium's
 *   Gantry as it then stood, until #2027 redrew the Chorister, which the
 *   Lure reads nearest now. The crusher is map the Lure does not have:
 *   drawing it took this hull further from the Lure and nearer the Caisson
 *   as it then stood, and a larger one, or one carried further outboard,
 *   costs more. Stouter tail segments
 *   and the broad fan are what keep the two nearest each other: an
 *   earlier build's narrow tail put the Commune's Verger, as it stood
 *   before #2028, level with the Lure.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **The reach is the strikers, shut.** The law allows claws or antennae
 *   (and, since #2066, planted limbs, which are the Acolyte's by name).
 *   The Corvette and the Thurible reach with open pincers and the Lure
 *   with antennae; the brief's own noun here is a folded manipulator, so
 *   the foremost pair is carried ahead of the head folded: a thin arm, a
 *   club and a claw shut back along it. At half a pixel a metre that is
 *   two lumps ahead of the head, the port one the heavier, where the
 *   others show two forks or two threads.
 * - **The accent is the crusher, and how much larger it is.** The law
 *   and the navy's FACTION block bind a hull that reaches with claws:
 *   "one claw is the crusher and the larger, as a lobster's is". This hull
 *   reaches with claws, so the port striker is the crusher, as the
 *   Corvette's and the Thurible's port claw is. The block gives "the
 *   larger" and no measure. Here the two limbs are alike to the elbow,
 *   and the crusher's club is 1.7 times as thick at the wrist, its
 *   forearm 1.4 m the shorter, so that both wrists end at one station,
 *   and its claw 1.6 m the longer on radii 1.8 to 1.9 times the other's.
 *   At half a pixel a metre the port piece is 25 floor pixels and the
 *   starboard 17. The limb rank stays matched pairs.
 * - **The barb is a second detail, and it is to starboard.** The rostrum
 *   is a noun of this block and a raider's ram, and one barb makes it a
 *   hook. It leaves the rostrum on the side away from the crusher, whose
 *   claw shuts 1.8 m nearer the keel than the starboard one: its tip is
 *   3.1 m in plan from the starboard claw's point and 10.5 m from the
 *   crusher's. It shows 2.1 m² from above, half a pixel at that scale,
 *   so it is no mark on the chart and the header names no accent for it.
 * - **A head, four plates and three tail segments.** The block gives
 *   "heavy segmented" and no count; the law asks three waists in the
 *   middle of the hull. The port had a cone of a head; here the head is a
 *   plate like the rest, so the head's join is a waist too.
 * - **Every plate is violet.** The tergite hulls alternate violet and
 *   red. This hull's red is `edge_red`, the block's faint light, so a red
 *   plate would be a lit plate: the plates stay `plate_violet`, as the
 *   port's were, and read apart by the lip at every join.
 * - **The lip is the Lure's, lit.** `tergites` draws a `'ridge'` at 0.75
 *   of the half-length aft and 0.92 of the beam; here it is at 0.72 and
 *   0.64 of the beam, the Lure's numbers, so the join is a notch in the
 *   outline, and in `edge_red`, which is how the block's rims and joints
 *   are lit. From above each is partly covered, mostly by the plate
 *   astern of it: the eight show 3.9 of 31.3 m², 9.8 of 37.1, 19.3 of
 *   41.3, 22.8 of 35.9, 16.6 of 25.7, 6.7 of 13.1, 5.2 of 9.1 and 4.2 of
 *   6.0, bow to stern.
 * - **The limbs fold up and out, and the claws show.** The law holds a
 *   folded limb to its elbow standing clear. The port folded seven limbs
 *   under the belly, where #890 left their lit claws unseen by any map
 *   and ruled a claw lifted to face one a different fixture; that ruling
 *   was a port's, and this is the redraw. Three pairs, on the three
 *   widest plates: each arm rises to an elbow outboard and the claw
 *   comes back down toward the flank, so from above a limb is a black
 *   spar and a red talon beside it. The claws show 12.2 to 13.5 m² each
 *   of 16.0 to 16.6, the starboard striker's 11.6 of 18.9 and the
 *   crusher's 24.3 of 42.0, the rest of each under its own club.
 * - **No mandibles, no flank spikes, no fourth tail segment, no odd
 *   limb.** The port's 4 + 3 limbs, 3 + 2 flank spikes and two unequal
 *   mandibles were its asymmetry. The law pairs limbs across the keel
 *   and puts the difference in detail: the crusher, the barb, the eyes,
 *   the spines' sides and stations, and the photophores.
 * - **Which eye is the larger**: the starboard one, on the barb's side.
 *   The crusher is to port.
 * - **Where the spines went.** Eight on the crest and five off the rims.
 *   The crest rank alternates sides down the hull. The marginal spines
 *   leave the rim 2.6 m apart along the hull on plate 3 and 1.8 m on tail
 *   segment 2, and tail segment 1 has one to port and none to starboard.
 *   With them the hull's unlit panels read a median edge of 2.19 m, inside
 *   the navy's 1 to 3 m.
 * - **The telson is a fan of three leaves**, where the port's was three
 *   plates: 17.6 m across its points against 10.5 m of the last segment.
 * - **Black for all that is neither shell nor lit.** Arms, elbows, clubs,
 *   eyes, spines and keel are `chitin_trench`; plates and telson
 *   `plate_violet`; lips, rostrum, barb and claws `edge_red`.
 *
 * THE LIGHT. Thirty lit parts and 251.5 m² of them facing up, by the
 * export's light audit: twelve photophores, 29.8 m²; eight lips, 88.3;
 * the rostrum and its barb, 20.2; eight claws, 113.3. No lit part is
 * hidden from above and none floats.
 *
 * "Dim red photophores": twelve pads of `biolight_crimson` at 2.2, each
 * 1.6 m square and 0.4 m thick, sunk 0.15 m into its plate's own facet
 * (`photophores` `rest`, kit.mjs `seat`). Ten are flank marks at 0.7 of
 * the flank's half-beam at their stations, tilted 24 to 28° off level:
 * six to port at x = +26.5, +14.5, +3.5, −8.5, −19.5 and −32.0, on the
 * head, plates 6, 5, 4 and 3 and tail segment 2; four to starboard at
 * +20.5, +8.5, −2.5 and −14.0, on the head and plates 6, 5 and 4. Every
 * starboard mark stands between two port stations, 5.0 to 6.0 m from
 * each, and the starboard side has none astern of −14.0, where the port
 * has two. `photophore_head` is at (+28.4, −1.2), tilted 29°, and
 * `photophore_tail` at (−36.6, +1.2) on tail segment 1, tilted 10°: one
 * either side of the keel, 65 m apart. `photophores` refuses a mirrored
 * pair and, at `apart: 4`, any two marks on opposite sides within 4 m of
 * each other along the hull.
 *
 * "A fainter red along the plate rims, the tail joints, the rostrum and
 * the claws": `edge_red` at 0.12, the port's cladding and strength, on
 * the eight lips, the rostrum, the barb and the eight claws. The barb is
 * the rostrum's and carries its finish.
 *
 * SIG 22 is the glow table's dim band, and the bake is calibrated to it
 * (tools/hull-maps/models.mjs `sig: 22`, E = 2.166): raw E 29.83, gain
 * ×0.071, calibrated E 2.172, 0.3 % over. The gain dims the map, and at
 * a fourteenth the map's eight bits are coarse: the lips, the rostrum and
 * the claws bake raw at 42 of 255 and are written at 3, and the pads at
 * 194 are written at 14, the map's peak. So the calibrated E moves in
 * steps, one each time a raw value's product with the gain crosses a
 * half. The bake stopped on the step at ×1/14, where a pixel half
 * covered by an `edge_red` part, raw 21, goes from 1 to 2 and one a
 * quarter covered by a pad, raw 49, from 3 to 4: under it E is 2.108,
 * 2.7 % under the target, and on it 2.172. The twelve pads are the count
 * and size the matched build was tuned with, at 2.15; they were not
 * retuned for the crusher.
 *
 * THE SIDES. Port is −z (kit.mjs `bothSides`, #642): `striker_p`, the
 * crusher, `limb_p0..2`, `eye_p`, `rim_spine_p0..2` and
 * `photophore_p0..5` are at −z, and `telson_0` is the port blade. The
 * barb's tip is at +z, to starboard.
 *
 * FACETS (#919). Cut by the navy's rule, 2 m a facet, odd, five to
 * fifteen (`directorate.cut`): the eight plates fifteen round by seven,
 * their lips fifteen by seven but tail segment 1's, thirteen by seven,
 * and tail segment 0's, eleven by five; the keel nine-sided; the
 * starboard forearm seven-sided and its wrist seven by four, the
 * crusher's eleven-sided and eleven by five; every other round part
 * five-sided — rostrum, barb, arms, spines — or five by three, the
 * elbows and the eyes. facets.mjs `ringsOf` reads 82 rings on this hull,
 * and `node tools/hull-models/facets.mjs directorate --parts` names none
 * of them off the rule.
 *
 * WHAT THE MODULE GAINED: `manipulator`, a limb drawn by its joints and
 * shut. Everything else is vocabulary the navy had: `tergites`,
 * `tergiteCrown`, `tergiteFlank`, `rostrum`, `spineRank`, `eyes`, `keel`,
 * `rimSpines`, `tailFan` and `photophores`.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 95;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The body, stern first: `[x, half-length, half-height, half-beam]`, the
 * scales the orbs are drawn at. Three tail segments growing toward the
 * bow, then the four plates of the pressure carapace and the head, plate 7.
 */
const SEGMENTS = [
  [-39.8, 3.8, 3.2, 5.4],
  [-35.4, 4.6, 3.9, 6.6],
  [-30.2, 5.4, 4.6, 8.0],
  [-22.4, 7.6, 6.0, 11.4],
  [-11.4, 9.0, 7.2, 13.4],
  [0.2, 9.4, 7.8, 14.6],
  [11.8, 9.0, 7.4, 13.8],
  [23.5, 9.0, 6.2, 11.6],
];
const HEAD = SEGMENTS.length - 1;
/** The first carapace plate; the three before it are the tail. */
const TAIL = 3;

/** The trailing lip, at the Lure's numbers (#2027): inside the plan, at the join. */
const RIDGE = { at: -0.72, size: [0.16, 0.9, 0.64], lift: 0.4 };

const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const PLATES = SEGMENTS.map((_, i) => `tergite_${i}`);
const SHELL = SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_ridge_${i}`]);

const chitin = directorate.ink.chitinTrench();
const violet = directorate.ink.plateViolet();
// The strengths the hull has always burned at: the rims' faint 0.12, the photophores' 2.2.
const edge = directorate.ink.edgeRed(0.12);
const photophore = directorate.ink.biolightCrimson(2.2);

const root = new THREE.Group();
root.name = 'directorate_abyssal_submersible';

// Eight plates, every one violet, each trailing a lit lip at its join.
directorate.tergites(root, { violet, red: violet, black: edge }, {
  segments: SEGMENTS,
  lip: 'ridge',
  ridge: RIDGE,
  cut,
});

// The rostrum: lit, its point the bow, its base inside the head.
const ROSTRUM = { r: 1.4, length: 16.5 };
directorate.rostrum(root, edge, { tip: BOW, ...ROSTRUM, cut });

// The barb: one hook off the rostrum's starboard edge, raked aft, its root inside the rostrum.
const BARB = { x: 41, length: 6.4, r: 0.42 };
directorate.spineRank(root, {
  name: 'rostrum',
  spines: [['barb', edge, BARB.r, BARB.length, [BARB.x, 0, 0], [-0.72, 0.04, 0.69]]],
});

// The strikers: the foremost pair of manipulators, carried ahead of the head
// and alike to the elbow. From the elbow on the port one is the crusher, with
// the larger club and the larger claw.
const STRIKER = {
  hip: { x: 27.5, y: -1.2, sink: 1.0 },
  elbow: [34.5, 1.2, 13.6],
  r: { arm: [1.3, 1.2], elbow: 1.4 },
  p: {
    wrist: [43.0, 0.8, 12.4],
    tip: [33.4, -1.2, 5.6],
    r: { forearm: [1.3, 3.6], wrist: 3.5 },
    claw: { r: [2.7, 2.2, 0.05], bow: 2.0, at: 0.45 },
  },
  s: {
    wrist: [44.4, 0.8, 12.4],
    tip: [35.6, -1.2, 7.4],
    r: { forearm: [1.3, 2.1], wrist: 2.0 },
    claw: { r: [1.5, 1.15, 0.05], bow: 1.0, at: 0.45 },
  },
};
for (const side of ['p', 's']) {
  const hand = STRIKER[side];
  directorate.manipulator(root, { arm: chitin, joint: chitin, claw: edge }, {
    side,
    name: `striker_${side}`,
    hip: [STRIKER.hip.x, STRIKER.hip.y, rim(STRIKER.hip.x, STRIKER.hip.y) - STRIKER.hip.sink],
    elbow: STRIKER.elbow,
    wrist: hand.wrist,
    tip: hand.tip,
    r: { ...STRIKER.r, ...hand.r },
    claw: hand.claw,
    cut,
  });
}

// The manipulator rank: three a side, a pair on each of plates 6, 5 and 4.
const LIMB = {
  hip: { dx: -0.5, y: -1.5, sink: 1.0 },
  elbow: { dx: -2.6, y: 4.6, out: 6.8 },
  tip: { dx: 4.6, y: -2.6, clear: 1.8 },
  r: { arm: [1.35, 1.2], elbow: 1.4 },
  claw: { r: [1.2, 0.95, 0.05], bow: 0.9, at: 0.45 },
};
[HEAD - 1, HEAD - 2, HEAD - 3].forEach((i, k) => {
  const x = SEGMENTS[i][0];
  const hx = x + LIMB.hip.dx;
  const tx = x + LIMB.tip.dx;
  for (const side of ['p', 's'])
    directorate.manipulator(root, { arm: chitin, joint: chitin, claw: edge }, {
      side,
      name: `limb_${side}${k}`,
      hip: [hx, LIMB.hip.y, rim(hx, LIMB.hip.y) - LIMB.hip.sink],
      elbow: [x + LIMB.elbow.dx, LIMB.elbow.y, rim(x, 0) + LIMB.elbow.out],
      tip: [tx, LIMB.tip.y, rim(tx, LIMB.tip.y) + LIMB.tip.clear],
      r: LIMB.r,
      claw: LIMB.claw,
      cut,
    });
});

// Two eyes on the head's shoulders, the starboard one the larger.
directorate.eyes(root, chitin, {
  cut,
  eyes: [
    ['eye_p', 1.1, { at: [29.6, crown(29.6, -5.4) - 0.2, -5.4] }],
    ['eye_s', 1.4, { at: [28.8, crown(28.8, 6.2) - 0.2, 6.2] }],
  ],
});

// The keel: a spar under the carapace.
directorate.keel(root, chitin, { x: 2, y: -6, radii: [2.6, 1.8], length: 50, cut });

// A spine on the crest of every plate and tail segment, numbered from the
// bow, leaning aft and to port and starboard by turns. On the tail it stands
// astern of its segment's centre, clear of the lip ahead.
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: PLATES,
  spines: [7, 6, 5, 4, 3, 2, 1, 0].map((i, k) => {
    const [x, , , sz] = SEGMENTS[i];
    const side = k % 2 ? 1 : -1;
    const z = side * 0.12 * sz;
    const sx = x + (i >= TAIL ? 1.4 : -0.9);
    const length = 3 + 0.3 * sz;
    return [k, chitin, 0.5 + 0.04 * sz, length, [sx, crown(sx, z), z], [-0.5, 0.84, 0.2 * side]];
  }),
});

// Marginal spines off the last carapace plate and the tail, where no limb stands.
directorate.rimSpines(root, chitin, {
  rim,
  spines: [
    { side: 'p', x: SEGMENTS[3][0] + 1.4, length: 4.4 },
    { side: 's', x: SEGMENTS[3][0] - 1.2, length: 4.4 },
    { side: 'p', x: SEGMENTS[2][0] - 0.8, length: 3.6 },
    { side: 's', x: SEGMENTS[2][0] + 1.0, length: 3.6 },
    { side: 'p', x: SEGMENTS[1][0] + 0.6, length: 3.0 },
  ],
  r: 0.8,
  rake: 0.6,
  cant: 1.05,
  sink: 0.7,
});

// The telson: three blades fanned from the last segment, the middle one's point the stern.
const FAN = -41.5;
directorate.tailFan(root, {
  at: [FAN, 0.2],
  blades: [
    { bearing: -1.0, length: 10.4, r: 3.2, skin: violet },
    { bearing: 0, length: FAN - STERN, r: 2.6, skin: violet },
    { bearing: 1.0, length: 10.4, r: 3.2, skin: violet },
  ],
});

// "Dim red photophores": twelve, six to port, four to starboard, one on the head, one on the tail.
const at = (name, x, side, share = 0.7) => [
  name,
  x,
  12,
  (side === 'p' ? -1 : 1) * share * rim(x, 0),
];
directorate.photophores(root, photophore, {
  spots: [
    at('photophore_p0', 26.5, 'p'),
    at('photophore_p1', 14.5, 'p'),
    at('photophore_p2', 3.5, 'p'),
    at('photophore_p3', -8.5, 'p'),
    at('photophore_p4', -19.5, 'p'),
    at('photophore_p5', -32, 'p'),
    at('photophore_s0', 20.5, 's'),
    at('photophore_s1', 8.5, 's'),
    at('photophore_s2', -2.5, 's'),
    at('photophore_s3', -14, 's'),
    ['photophore_head', 28.4, 12, -1.2],
    ['photophore_tail', -36.6, 12, 1.2],
  ],
  size: 1.6,
  h: 0.4,
  rest: SHELL,
  sink: 0.15,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'abyssal-submersible-directorate.glb');
