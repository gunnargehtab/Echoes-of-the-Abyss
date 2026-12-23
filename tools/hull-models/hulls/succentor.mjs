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
 * deck. Aft, two small tail plates with the Dredge's raised ridge and a
 * spine each, a telson and two tail spines. Amidships, five broad low deck
 * plates, the flattest back the navy grows, each overlapping the next with
 * no lip between them: a join is a waist in the rim, at each of the four,
 * and never a ridge across the back. At the bow, a ridged head plate
 * carrying the Precentor's studded listening dome at seven eighths of its
 * size, with its violet aft dome off the centreline, and a short rostrum
 * on the keel. An antenna reaches ahead of the head either side of the
 * rostrum, wide-set, with open water between: a stout scape off each
 * shoulder and a bare whip from its elbow. The starboard antenna forks at
 * the elbow, a second, shorter and finer whip spread inboard of the first
 * and never laid beside it, so the hull reaches with three whips, two to
 * starboard and one to port, the starboard rank one longer as the
 * Precentor's is; every whip ends in a fine point, a feeler and not a
 * finger. On each deck plate sits one cradle, alternating sides from the
 * bow: three to starboard and two to port. Each cradle is laid with its
 * bow 30° outboard and cut to the Treble that is not in it. A rank of five
 * walking limbs down each flank, paired across the keel, one pair to a
 * deck plate, each folded at the knee: a thigh out from under the rim to a
 * knee standing clear of the shell, and the shank folded back down under
 * the deck. A short spine stands off the rim of each deck plate on the
 * flank its cradle is not on, so each flank alternates mouth and spine
 * from the bow, starboard a mouth first and port a spine first, with a
 * knee between each two and a fifth astern of the last. Dim: a row of
 * photophores down each flank of the deck, never answering across the
 * keel, and a sill lit across every cradle's mouth."
 *
 * Accent: the odd whip, `antenna_s_branch` — the starboard antenna's second whip, no partner to port.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was
 * built to the block as it then stood (#840; docs/models-plan.md §3.1):
 * five deck plates 32 m long on a 14 m pitch, a rostrum 8.3 m across to
 * the bow, rim spines of 9 and 10 m and four limbs a side folded under
 * the deck. The law's measure read that as one waist, no reach, three
 * "limbs" to port and two to starboard, which were the rim spines, no
 * accent, and a plan nearer the Treble's than the 0.85 band allows. The
 * block was amended to the law first and this file answers the amended
 * block; every number below is a
 * shape decision, and "WHAT THE BLOCK DOES NOT SAY" lists them.
 *
 * Metre-true at 130 m along +X, the hull axis at y = 0: the starboard
 * antenna's point is the bow at +65 and the telson's base ring the stern
 * at −65, 65.7 m across the knees of the middle limb pair and 19.9 m from
 * the underside of the middle deck plate to the tip of the tallest clasp.
 * 135 parts, 6,364 triangles, five finishes: the navy's `shell_violet`,
 * `shell_black`, `horn_pale` and `weld_steel` (`hullSkins`, #2248), and
 * `biolight_crimson` at two strengths, 1 on the sills and 1.7 on the marks.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`. Each is a black scape
 *   rooted in the head at (+43.5, ±8), 1.5 m above the axis, 6 m long,
 *   splayed 0.45 rad outboard and rising 0.8 m to an elbow at (+48.9,
 *   ±10.6); and a black whip from the elbow, 6 m at 0.85 rad outboard to
 *   a bend at (+52.9, ±15.1) and from the bend dead ahead and level to its
 *   point (`antenna`). The starboard whip's point is at +65.0, the bow;
 *   the port's at +64.2. The head's nose is at +48.8, so the starboard
 *   antenna stands 16.2 m ahead of it and the port 15.4 m. The starboard
 *   scape is drawn on radii of 1.75 to 1.5 m and its whip on 1.5, 1.3 and
 *   0.14; the port on 1.6 to 1.4 and 1.4, 1.2 and 0.14. Each whip's end
 *   is 0.25 m across as cut. From the bends forward the two whips' axes
 *   are 30.2 m apart.
 * - **The odd whip**, `antenna_s_branch`, black: a second whip from the
 *   starboard elbow, 4.5 m at 0.45 rad inboard to a bend at (+53.0, +8.7)
 *   and from there level and still 0.35 rad inboard of dead ahead to a
 *   point at (+59.0, +6.4), 0.25 m across as cut, on radii of 1.1, 0.8
 *   and 0.14 m (`antenna` `branch`, `sweep`). Its point is 10.2 m ahead
 *   of the head's nose, 6 m short of the bow and 2 m ahead of the
 *   rostrum's. It spreads from the starboard whip all the way: their axes
 *   are 6.5 m apart at the two bends and 8.7 m apart at its point, where
 *   the model before the review ran them level and parallel 6.0 m apart.
 *   The port antenna carries none.
 * - **A rostrum on the keel**: a black five-sided point 12 m long and 2.9 m
 *   across from above at its base, which is 3.8 m inside the head's nose,
 *   its point at +57.0, 8.2 m ahead of the nose and 8 m short of the bow.
 * - **The head plate**, `tergite_7`, black: an orb 21.2 m long, 33.0 m
 *   across and 12.4 m deep as cut, from x = +27.6 to +48.8. It trails the
 *   Dredge's ridge, `tergite_ridge_7`, black: 5.3 m long from +27.4 to
 *   +32.7, 30.3 m across, its top 7.5 m above the axis, the dark collar
 *   between deck and head, a pale line along its crest (`tergite_crest_7`,
 *   #2248).
 * - **The listening dome**, violet: 8.5 m long and 8.5 m across as cut,
 *   centred at x = +40.2 on the keel, its top 8.3 m above the axis, six
 *   black five-sided studs round it to 8.8 m. Astern of it and to port,
 *   `dome_aft`: a violet dome 4.0 m long and 4.1 m across at (+32.7,
 *   −3.5), its top at 6.2 m, on the head plate, its ridge and deck plate
 *   6 where the three cross.
 * - **Five deck plates**, `tergite_6..2`, violet and black by turns from
 *   the bow, with no lip: orbs centred at x = +21, +7.5, −6, −19.5 and
 *   −33, each 24.1 m long as cut, 46.5, 49.4, 50.4, 48.5 and 44.6 m
 *   across and 14.4, 15.4, 15.6, 15.0 and 13.8 m deep, 0.3 as tall as
 *   they are wide. Each lies 10.6 m over the next as cut; the head lies
 *   5.3 m over plate 6, and plate 2 lies 3.3 m over tail plate 1.
 * - **Five cradles**, `cradle_s0`, `cradle_p0`, `cradle_s1`, `cradle_p1`
 *   and `cradle_s2` from the bow, one to a deck plate, alternating sides
 *   from starboard, each laid with its bow 30° outboard (`cradles`). Each
 *   is asked at its plate's centre and 10.5 m off the keel, which is the
 *   station its plane is fitted to the shell at; the frame stands up that
 *   plane's normal, and a plane on a dome's flank leans outboard. So each
 *   frame's origin, which is where a Treble's own origin goes when it is
 *   aboard, is as placed at (+21.1, +10.9), (+7.5, −10.8), (−6.0, +10.8),
 *   (−19.6, −10.8) and (−33.1, +10.9), 8.8 to 9.7 m above the axis. In
 *   it, a black floor in the plan of the Treble's body grown 0.6 m, a
 *   steel coaming round it standing 1.3 m over the floor
 *   and open at the mouth, a lit sill across the mouth, two steel launch
 *   mandibles and two black clasps standing open. No berth touches a part
 *   that is not a deck plate (`contacts.mjs`): `cradle_s0` stands on
 *   plates 6 and 5, `cradle_p0` on 6, 5 and 4, `cradle_s1` on 5, 4 and 3,
 *   `cradle_p1` on 4, 3 and 2 and `cradle_s2` on 3 and 2. The outboard
 *   mandible's point is 5.0 m ahead of its plate's centre and inside that
 *   plate's rim at the point's own station by 1.5, 2.8, 3.2, 2.4 and
 *   0.6 m, bow to stern; it is 2.8 to 5.8 m inside the plate's widest
 *   beam. The inboard mandible's point is 10.2 to 10.3 m ahead of the
 *   centre, and the sill's middle 3.6 m.
 * - **Five limbs a side**, `limb_s0..4` and `limb_p0..4`, black, paired
 *   across the keel, a pair at each deck plate's centre (`foldedLimbs`).
 *   Each is one five-sided run through three joints on radii of 1.5, 1.25
 *   and 0.35 m. The hip is 3 m under the axis and 1.2 m inside the flank,
 *   20.6, 22.3, 22.8, 21.7 and 19.5 m off the keel, bow to stern. The
 *   thigh runs 10.3 m, outboard, up and 0.25 rad ahead of square, to a
 *   knee 2 m above the axis, 2.2 m ahead of the hip and 29.3, 31.0, 31.5,
 *   30.4 and 28.2 m off the keel. The shank comes 12.1 m back down the
 *   same line to a foot 7.5 m under the axis, 0.4 m ahead of the hip and
 *   22.1, 23.7, 24.3, 23.2 and 21.0 m off the keel, which is 1.0 to 1.3 m
 *   inside its plate's rim as cut. On each knee a black orb,
 *   `limb_*_knee`, 2.5 m long, 2.6 m across and 3.2 m tall as cut. Each
 *   knee's centre is 5.9 to 6.3 m outboard of its plate's widest beam as
 *   cut, and its outer face 7.25 to 7.6 m. A limb touches its own plate
 *   and its own knee and nothing else (`contacts.mjs`).
 * - **Five rim spines**, `rim_spine_p0`, `_s0`, `_p1`, `_s1` and `_p2`
 *   from the bow, black and five-sided, 4.4 m long and 2 m across at the
 *   root: one to a deck plate on the flank its cradle is not on, leaving
 *   the rim 5 m ahead of the plate's centre, at x = +26, +12.5, −1, −14.5
 *   and −28, 1 m above the axis, canted 1.05 rad outboard and raked 0.25
 *   forward (`rimSpines`). Each point ends 1.4 to 1.5 m outboard of its
 *   plate's widest beam as cut.
 * - **Two tail plates**, `tergite_1`, black, and `tergite_0`, violet: orbs
 *   15.4 and 12.5 m long and 25.2 and 18.4 m across as cut, from x =
 *   −41.9 to −57.3 and −50.8 to −63.3. Each trails the Dredge's ridge,
 *   black, 3.9 and 3.1 m long and 23.2 and 17.0 m across, and carries one
 *   black spine raked 0.3 rad forward: 7 m at (−47.5, −4.5) on plate 1
 *   and 6 m at (−55, +3.5) on plate 0. Each ridge has its pale line
 *   too.
 * - **The telson**, black: an eleven-sided cone, its base ring the stern,
 *   7.5 m across, its apex 11 m forward inside the tail. Two black tail
 *   spines 7 m long lie either side of it from x = −54.7 to −61.6, 5.3 to
 *   8.6 m off the keel.
 * - **Nineteen lights**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs succentor` read the baked
 * map on 6 December 2026: mirror 0.98 (0.975); five waists of 14, 17, 17,
 * 17 and 21 %, stern to bow, at x = −26.8, −12.9, +1.0, +14.9 and +31.6,
 * the four deck joins and the join behind the head; forked reach 12 %
 * (11.7), the map forked from x = +49.1 to +64.1; five limbs a side
 * standing 7.0 to 7.5 m clear; nearest plan the Treble, then the Verger,
 * and the first plan of another navy the Consortium's Freighter since
 * #2030 redrew it (its Furnace before, since #2029 redrew its Harvester).
 * The command reads the nearest plan live. Six
 * things the measure asks of the shape,
 * which a later edit can break without any part looking wrong:
 *
 * - **A part 3.9 m thick or more (3 % of the length) is read as body.**
 *   The rostrum is 2.9 m across at its base, the scapes and whips 3.5 m
 *   and under, the limbs 3.0 m at the hip and the knees 2.6 m, so the
 *   keel between the antennae reads as open water and each limb as a
 *   limb. The model before carried a rostrum 8.3 m across: body, and no
 *   fork.
 * - **The reach is counted ahead of the body's nose**, +48.8, where the
 *   model before had it at +53.5. It reads 15.25 m against the band's
 *   13: a head 2.25 m longer breaks it. It ends at the port whip's point,
 *   and reads the same 15.25 m with that point 0.25 m across as it did
 *   with it 0.9 m.
 * - **A notch counts from a tenth of the widest body beam**, 50.75 m on
 *   the map: 5.08 m. The four deck joins are 6.5, 8.25, 8.5 and 8.0 m
 *   deep, stern to bow, and the join behind the head 7.0 m. The join
 *   between tail plate 1 and the deck, at −44.25, is 2.75 m deep against
 *   what of the tail the measure's window takes in, which ends at −45.4,
 *   and is not counted. `PITCH` and `DECK_LENGTH` set the deck joins: a
 *   plate 25 m long on a 13.5 m pitch draws in to 0.84 of its beam where
 *   it meets the next.
 * - **The limbs are counted only from 4 m clear**, and the rim spines are
 *   kept under it: they read 3.2 to 3.4 m at 4.4 m long, and read 3.6 to
 *   3.8 m at 5 m. The two tail spines read 1.75 m. So the rank the measure
 *   counts is the limbs and nothing else.
 * - **The berths set the pitch.** On a 14 m pitch the foremost cradle's
 *   floor met the head's ridge and the aftermost's coaming met tail plate
 *   1 (`contacts.mjs`), and no ridge crosses a berth. At 13.5 m every
 *   berth stands on deck plates alone.
 * - **The nearest plan is a Directorate hull**, the Treble, ahead of the
 *   first plan of another navy, with the Verger close behind it. The
 *   Verger's nearest is this hull, then the Treble, and its first plan of
 *   another navy the Consortium's Freighter since #2030 redrew it (its
 *   Bulwark before, since #2029 redrew the Harvester): a lead that rests
 *   on this plan and the Treble's.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **The deck is built empty** (#840). A craft aboard is not an entity,
 *   and a craft in the water is drawn as its own (docs/systems-combat.md
 *   §15): modelled into its cradle it would be drawn twice whenever the
 *   flight is out. So each cradle is cut to the craft that is not in it —
 *   the plan of the Treble's body grown 0.6 m and closed over its notches
 *   (`cradles`, `bodyPlan`, `trebleBody` in the module) — and five Treble
 *   files placed at the five frames' transforms sit in their berths with
 *   the floor's margin showing round every one from the telson to the
 *   head. The berths are not cut to the two antennae #2027 gave the
 *   craft (the owner's call): a seated craft's whips cross the floor's
 *   edge 6.0 to 6.5 m ahead of the frame's origin and stand past the
 *   tongue from there to their points, inside the launch mandibles, and
 *   the nearest part to either antenna is its own berth's coaming, 1.70
 *   to 1.84 m off across the five.
 * - **Seated on a dome** (#840). Each berth's floor is the least-squares
 *   plane of the shell under it lifted clear of the shell's highest point
 *   by a quarter metre, and floor and coaming run down into the shell
 *   past its lowest point. That point is 2.1 to 2.6 m under the floor,
 *   where the model before had 1.5 to 1.7 m: the creases between 25 m
 *   plates are deeper than between 32 m ones, and the berths stand that
 *   much taller on their downhill side for it.
 * - **The mouths are the Slipway's** (#840): each cradle open at the end
 *   a craft leaves by, forward and outboard, with the Slipway's lit
 *   launch sill across it, its two launch mandibles either side and a
 *   pair of its gantry claws at the craft's waist, standing open.
 * - **Antennae, bare and forked, not claws.** The law allows either
 *   reach. This hull has no gun and no tool, so it has no claw; units.md
 *   gives it HYD 60, "the ears the office implies", and the law calls the
 *   antennae "the Listening made visible". The Lure reaches with two bare
 *   whips and the Verger with two booms, one a comb: this one with three bare whips. As cut
 *   the outer two are 19.4 m apart at their elbows, where they are
 *   nearest, and 30.2 m apart by their axes from the bends forward; the
 *   odd whip comes no nearer the port whip than 17.9 m.
 * - **Feelers, and not a claw's two fingers.** Two runs from one elbow
 *   laid parallel, alike in thickness and blunt are a fixed finger and a
 *   dactyl, which is the Corvette's crusher, on a hull that has no tool.
 *   So the odd whip spreads from the long one and never runs beside it,
 *   is finer than it from the elbow (a radius of 1.1 m against 1.5), ends
 *   6 m astern of the long whip's point, and all three whips end 0.25 m
 *   across as cut, finer than the Lure's and the Verger's.
 * - **Which antenna forks**: the starboard, whose first whip's point is
 *   also the bow. The block's rule for the cradles and the Precentor's
 *   for its array are both "the starboard rank one longer".
 * - **The rostrum is slender**, 2.9 m across where the model before drew
 *   the Dredge's point 8.3 m across, and ends 8 m short of the bow.
 * - **The plates' lengths and the pitch.** The block gives five deck
 *   plates and no measure: 25 m of orb on a 13.5 m pitch, where the model
 *   before drew 32 m on 14 m and its joins did not show in the rim. The
 *   beams and heights are as they were. The head plate is the size it
 *   was, 4.7 m further aft; the tail plates are the size they were, 2.5
 *   and 1 m further aft.
 * - **How the limbs fold.** The block says they fold under the deck and
 *   the law holds a folded limb to its joint standing clear. So each is
 *   a leg shut: the thigh comes out from under the rim, the knee stands
 *   6 m outboard of the plate, and the shank goes back down the same
 *   line to a foot under the rim. The Verger
 *   holds straight spars out square and the Abyssal Submersible folds a
 *   claw forward along its hull; this folds in its own plane, so from
 *   above each limb is one tick with a knob on its end.
 * - **Five pairs, one to a deck plate, at the plate's centre**, where the
 *   rim is widest. The model before had four a side under the deck at
 *   stations of their own.
 * - **Where the spines went, and how long they are.** The block before
 *   #2027 stood them "between the mouths", and the model drew five of 9
 *   and 10 m near the plate joins. Each is now on its own plate, 5 m
 *   ahead of the limb, on the flank that plate's cradle is not on, and
 *   4.4 m long (the header, "THE PLAN"). A plate so carries its limb pair
 *   at its centre and, 5.0 m ahead of it, a spine on one flank and the
 *   point of its cradle's outboard mandible on the other; the sill across
 *   that mouth lies 3.6 m ahead of the centre.
 * - **The ears** (#840). The Precentor's studded dome, 8.52 m across as
 *   built and smaller than that hull's. It was typed at four fifths of the
 *   dome that hull carried until #2066 redrew it; this dome did not move —
 *   2 m ahead of the head plate's centre, and the violet aft
 *   dome 5.5 m astern of that centre and 3.5 m to port, both where the
 *   model before had them on the plate. Dark, as the Precentor's is.
 *
 * THE LIGHT. The resting band is 16–35, "dim accent-colour running lights
 * along the hull line", and the model lights two things. A row of
 * photophores down each flank of the deck, each a rank of three points
 * 0.58 m square and 1.17 m apart since #2248 (`pointRank`), where a pad
 * 1.3 m square stood: eight to starboard from x = +26 to −37 and six to port
 * from +21.5 to −23.5, both at a 9 m pitch and port half a step off, each at 0.9 of
 * the flank's half-beam at its station and dropped onto the deck plate under
 * it (`rimPhotophores` `rest`, #907). And the five sills, one
 * across each cradle's mouth: the Slipway's own resting light, which is
 * also how the flight's count reads on the chart's loudness layer. A
 * launch floods the mouth for the instant of the +35: a transient, not a
 * lamp (docs/models-plan.md §3.2, rule 3). The dome, the floors, the
 * antennae and everything astern carry none.
 *
 * Unpaired, and measured so: no starboard mark is nearer than 4.5 m along
 * the hull to a port one (`apart`), and a rank's three points stand on one
 * plate. Two plates are three steps of 9 m, so a row repeats every second
 * plate and keeps off the joins (x = +14.25, +0.75, −12.75 and −26.25), but
 * for a corner of `photophore_rim_s6`, 0.03 m² over the last. Port ran at 12 m
 * while the marks were pads, 1.5 m from a starboard one at the nearest. As
 * ranks that laid eight pairs of points across the keel from each other, and
 * two ranks across a join.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 35.8 m²
 * facing up, none hidden and none floating: the five sills 22.8 m², 4.4
 * to 4.7 each, and the fourteen marks the rest, at 1.7 times the strength.
 * The bake at E(20) = 1.88 read raw E = 6.00 at the maps' 4 px/m and dimmed
 * it ×0.312 (`tools/hull-maps/models.mjs`, sig 20). With the marks as pads
 * it read 46.2 m², 7.52 and ×0.250.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `cradle_p*`, `limb_p*`,
 * `rim_spine_p*` and `photophore_rim_p*` are at −z, and so is `dome_aft`;
 * `antenna_s_branch` is at +z.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the eight plates and three
 * ridges fifteen round and seven down; the dome thirteen by seven and the
 * aft dome seven by four; the telson eleven; the knees five by three; the
 * rostrum, the antennae, the limbs, every spine, the mandibles and the
 * clasps five. `node tools/hull-models/facets.mjs directorate --parts`
 * names no ring of this hull, and the hull's unlit panels read a median
 * edge of 2.5 m over 85, inside the navy's 1 to 3 m.
 *
 * `foldedLimbs` and `antenna`'s `branch` were written for this hull
 * (directorate.mjs); `cradles`, `bodyPlan`, `bodyEnvelope`, `bodyHalfBeam`
 * and `trebleBody` are #840's, for this hull and the Treble; every other
 * builder is the older hulls' own.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 130;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The tail, stern first: `[x, half-length, half-height, half-beam]`, the
 * scales the orbs are drawn at. Two plates growing toward the deck, 0.43
 * to 0.44 as tall as they are wide — a little rounder than the Dredge's,
 * because a tail is a pressure body — each with the Dredge's ridge
 * and a spine.
 */
const TAIL = [
  [-57, 6.5, 4.2, 9.5],
  [-49.5, 8, 5.6, 13],
];
/**
 * The deck: five broad lipless plates, one a berth, 0.3 as tall as they
 * are wide and widest at the middle one. `PITCH` and `DECK_LENGTH` are
 * what the four waists rest on (the header, "THE PLAN"): a plate
 * `DECK_LENGTH` of half-length on that pitch draws in at each join.
 */
const PITCH = 13.5;
const DECK_LENGTH = 12.5;
const DECK = [
  [6.9, 23],
  [7.5, 25],
  [7.8, 26],
  [7.7, 25.5],
  [7.2, 24],
].map(([sy, sz], k) => [-33 + PITCH * k, DECK_LENGTH, sy, sz]);
/** The head: one plate with the ridge, carrying the dome. Its nose is where the reach is counted from. */
const HEAD = [[38.3, 11, 6.2, 17]];

/** The Dredge's ridge exactly (`tergites`' default). */
const RIDGE = directorate.TERGITE_RIDGE;

/** Where the shell's crown is at `(x, z)`, every series and lip included. */
const crown = (x, z) =>
  Math.max(
    directorate.tergiteCrown(TAIL, x, z, RIDGE),
    directorate.tergiteCrown(DECK, x, z, null),
    directorate.tergiteCrown(HEAD, x, z, RIDGE)
  );
/** Where the shell's flank is at `(x, y)`, the same way. */
const rim = (x, y) =>
  Math.max(
    directorate.tergiteFlank(TAIL, x, y, RIDGE),
    directorate.tergiteFlank(DECK, x, y, null),
    directorate.tergiteFlank(HEAD, x, y, RIDGE)
  );

const { violet, black, horn, steel } = directorate.hullSkins();
const crimson = directorate.ink.biolightCrimson();
const LIGHT = directorate.pointRank({ size: 1.3, shell: [...TAIL, ...DECK, ...HEAD] });
const points = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_succentor';

// The body, in three calls that number as one series from the stern: the
// tail with the Dredge's ridge and a spine off each plate, the deck with
// no lip, the head with the ridge again.
directorate.tergites(root, { violet, red: black, black, edge: horn }, {
  segments: TAIL,
  lip: 'ridge',
  spines: { lengths: [6, 7], r: 1, offsets: [3.5, 4.5] },
  cut,
});
directorate.tergites(root, { violet, red: black, black }, {
  segments: DECK,
  lip: 'none',
  first: 2,
  cut,
});
directorate.tergites(root, { violet, red: black, black, edge: horn }, {
  segments: HEAD,
  lip: 'ridge',
  first: 7,
  cut,
});

// A short rostrum on the keel, between the antennae, its base inside the
// head. Under 3.9 m across (3 % of the length), or the measure reads it as
// body and the reach as unforked. The telson's base ring is the stern at
// −65, its apex buried 11 m forward, and the Dredge's two tail spines off it.
directorate.rostrum(root, black, { tip: 57, r: 1.6, length: 12, cut });
directorate.telson(root, { violet: black, black }, {
  tip: STERN,
  r: 3.8,
  length: 11,
  cut,
  tailSpines: { x: -58, y: 1.5, z: 6.5, r: 0.9, length: 7, splay: 0.35 },
});

// The antennae, each by its own call (`antenna`): the starboard one forks
// at its elbow, and its second whip is the accent; its first whip's point
// is the bow, and the port one's is 0.8 m short of it. The second whip is
// finer and spreads inboard of the first all the way to its point, 6 m
// short of the bow: laid parallel the two were a claw's fingers.
const SHOULDER = [43.5, 1.5, 8];
const SCAPE = { length: 6, splay: 0.45, rise: 0.8 };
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

// The ears: the Precentor's studded dome at seven eighths of its size on the
// head plate, 2 m ahead of its centre, and the violet aft dome 5.5 m
// astern of it, off the centreline to port.
const DOME = HEAD[0][0] + 2;
const AFT = HEAD[0][0] - 5.5;
directorate.listeningDome(root, { red: violet, violet, black }, {
  x: DOME,
  y: crown(DOME, 0) - 1.2,
  r: 4.4,
  ry: 3.4,
  studs: { radius: 2.6, lift: 2.8, length: 2.6, r: 0.4 },
  aft: { x: AFT, y: crown(AFT, -3.5) - 0.8, z: -3.5, r: 2.1, ry: 1.8 },
  cut,
});

// The deck: five cradles cut to the Treble, one a deck plate at the
// plate's centre, alternating sides from the bow — three to starboard and
// two to port — each laid 30° outboard (the header).
const BERTH = ['s', 'p', 's', 'p', 's'];
const PLATES = [...DECK].reverse().map(([x]) => x);
directorate.cradles(root, { black, steel, lamp: crimson }, {
  crown,
  craft: directorate.trebleBody,
  cant: Math.PI / 6,
  cradles: PLATES.map((x, k) => ({ side: BERTH[k], x, z: 10.5 })),
  cut,
});

// A spine off each deck plate's rim, on the flank its cradle is not on,
// 5 m ahead of the plate's centre: rooted at y = 1 in the flank, canted
// 1.05 outboard, raked 0.25 forward. Short, so the measure counts the
// limbs as the rank and not these (the header, "THE PLAN").
directorate.rimSpines(root, black, {
  rim,
  spines: PLATES.map((x, k) => ({ side: BERTH[k] === 's' ? 'p' : 's', x: x + 5, length: 4.4 })),
  r: 1,
  rake: -0.25,
  cant: 1.05,
  sink: 0.8,
});

// The walking limbs, folded: five a side, a pair at each deck plate's
// centre, the thigh out from under the rim to a knee and the shank back
// down under the deck (`foldedLimbs`), the fold swept 0.25 forward.
directorate.foldedLimbs(root, { steel: black, black }, {
  xs: PLATES,
  rim,
  hip: { y: -3, sink: 1.2 },
  knee: { out: 9, rise: 5, r: 1.6 },
  foot: { in: 7.5, drop: 9.5 },
  r: [1.5, 1.25, 0.35],
  sweep: 0.25,
  cut,
});

// "Dim running lights along the hull line": a row down each flank of the
// deck, laid on the shell's slope, eight to starboard and six to port at one
// pitch, port half a step off, so the rows never answer each other across the
// keel; each mark dropped onto the deck plate under it (`rest`, #907; the
// header).
directorate.rimPhotophores(root, points, {
  rim,
  crown,
  name: 'photophore_rim',
  ranks: {
    s: { from: 26, pitch: 9, count: 8 },
    p: { from: 21.5, pitch: 9, count: 6 },
  },
  at: 0.9,
  points: LIGHT,
  apart: 4,
  rest: [2, 3, 4, 5, 6].map((i) => `tergite_${i}`),
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'succentor-directorate.glb');
