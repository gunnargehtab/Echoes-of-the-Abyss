/**
 * The Dredge — the Directorate's hull for the floor of the map, 120 m
 * (docs/units.md, "Dredge"; the Dredge block of docs/asset-prompts-3d.md
 * Block 3, read with the Directorate FACTION block and docs/factions.md
 * "Silhouette law"). The block:
 *
 * "The hull for the floor of the map, 120 m — the roster's only PR-4 entry
 * (SIG 40 idle, 52 cruise). The Abyssal Submersible's deep body with the
 * Directorate's armour grown over it, and it walks the floor it holds.
 * Five wide overlapping tergites with a spine off each, a raised ridge
 * across the back at each plate's after edge and a waist in the rim at
 * each of the four joins. A scoop bow with a glowing gullet in its mouth,
 * and a mandible reaching ahead of it either side, wide of the gullet,
 * with open water between the two on the centreline: each a single curved
 * blade hooked in and down toward the floor, toothed along its inner edge
 * and never a claw's two fingers, three teeth on the starboard jaw and two
 * on the port, the starboard rank one longer and its point the further
 * ahead. Off the foremost plate, one great folded claw to port and the
 * dredge boom to starboard, each on an arm off the plate's flank. Astern
 * of them four walking legs down each flank, paired across the keel, one
 * pair to each plate behind the foremost, planted and splayed as a crab
 * stands: a thigh out from under the rim and up to a knee standing above
 * the rim and clear of the shell, and a shank down and out to a foot below
 * the keel, the pairs fanned fore and aft and never folded. A hopper
 * amidships lit around its throat. Sustained glow: rows of photophores
 * along every plate edge."
 *
 * Accent: the great claw, `claw` — folded to port, with no partner: the dredge boom lies opposite it.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was the
 * approved export, ported part for part (#630) and squeezed to 120 m by
 * its root: five plates 24.4 to 29.6 m long as cut on a pitch of 14.4 and
 * 16.2 m, two straight cones for mandibles standing 9.9 m ahead of the
 * scoop and 3.9 m across at the root, the claw's arm laid 30.7 m along
 * the port flank, the boom 27.1 m along the starboard one amidships, and
 * no legs. The law's measure read that as three waists of 12, 14 and
 * 19 %, a reach of 8 %, two "limbs" to port and one to starboard, no
 * accent, and its plan close to the Treble's. The block was amended to the law
 * first and this file answers the amended block; every number below is a
 * shape decision, and "WHAT THE BLOCK DOES NOT SAY" lists them.
 *
 * Metre-true at 120 m along +X, drawn in metres with the hull axis at
 * y = 0: the starboard mandible's point is the bow at +60 and the
 * telson's base ring the stern at −60, 65.1 m across the feet of the
 * third leg pair from the stern and 26.9 m from the feet to the tip of
 * the tallest spine as cut. 155 parts, 5,072 triangles, six materials:
 * the navy's `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), `gullet_glow` and `biolight_crimson`.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two mandibles**, `mandible_s` and `mandible_p`, violet: each one
 *   five-sided run through five joints on radii of 1.7, 1.7, 1.5, 1.15
 *   and 0.15 m (`mandible`). Each is set in a black cube 3.4 m on a side,
 *   `mandible_root_*`, on the scoop's shoulder at (+38.9, ±9.4), 0.3 m
 *   above the axis, its inner face 3.7 m outboard of the gullet's edge.
 *   From the socket a jaw runs 7 m at 0.45 rad outboard to (+45.2,
 *   ±12.4), 6.5 m dead ahead to (+51.7, ±12.4), 5.5 m at 0.55 rad inboard
 *   to (+56.4, ±9.6) and from there 0.95 rad inboard to its point, coming
 *   down 1.5, 2.8, 3.3 and 3.7 m over the four runs. The starboard point
 *   is the bow, at +60.0, 4.6 m off the keel; the port's is at +59.0,
 *   6.0 m off it, so there are 10.6 m of open water between the points,
 *   which is where the jaws are nearest. The scoop's nose is at +43.5:
 *   the starboard jaw stands 16.5 m ahead of it and the port 15.5 m. The
 *   jaws' axes are 24.9 m apart at their widest and their outer faces
 *   28.1 m. Each point is 11.1 m under the axis, 0.9 m above the level
 *   the feet stand on.
 * - **Five mandible teeth**, pale five-sided cones off the jaws' inner
 *   edges, lying level and raked 0.35 rad toward the point: three on the
 *   starboard jaw, 3.7, 3.3 and 2.5 m across the hull as cut, their
 *   points at (+49.4, +9.1), (+52.5, +8.5) and (+55.6, +6.5); two on the
 *   port, 3.6 and 3.1 m, at (+51.0, −9.1) and (+53.9, −7.8).
 * - **The scoop**, black: a six-point bevelled shovel from x = +20.6 to
 *   +43.5, 38.1 m across at its back and 7.2 m deep, from 5.4 m under the
 *   axis to 1.8 m over it. Over it `scoop_lip`, pale, a C of three bars
 *   open toward the hull, +32.2 to +43.5 and 28.8 m across, its top 2.9 m
 *   above the axis. In the mouth the gullet, lit: a slab 9 m long and
 *   8 m across from +31.8 to +40.8 on the keel and 1.8 m deep, its face
 *   3.45 m above the axis, 0.55 m over the lip's top, and its underside
 *   at +1.65, 0.15 m inside the scoop's top face. It stands in the scoop
 *   and against the after face of the lip's forward bar, and touches
 *   nothing else (`contacts.mjs`). Five black teeth on the lip's forward
 *   bar,
 *   `scoop_tooth_0..4` from port, raked forward over the mouth, 3.4 to
 *   3.9 m tall as cut and no two alike, between 5.9 m to port of the keel
 *   and 5.2 m to starboard.
 * - **The head plate**, `tergite_4`, violet: an orb 20.8 m long, 35.9 m
 *   across and 14.8 m deep as cut, from x = +9.0 to +29.8, the scoop's
 *   back 9.25 m inside it. Its ridge, `tergite_ridge_4`, black, lies
 *   across its after edge from +8.8 to +14.0, 33.0 m across, its top
 *   8.8 m above the axis, and carries a pale line along its crest,
 *   `tergite_crest_4`, inside its beam (#2248), as every ridge below does.
 * - **The great claw**, to port (`clawReach`, `claw`). The shoulder is in
 *   the head plate at (+15.5, −16.1), 0.5 m above the axis and 1 m inside
 *   the flank. `claw_arm`, violet, runs 11 m from it at 0.85 rad outboard
 *   to an elbow at (+22.8, −24.4), on radii of 1.6 to 1.5 m, with a black
 *   orb of 2.1 m radius on the elbow, `claw_elbow`. `claw_forearm`, the
 *   hand, violet, runs 13 m from the elbow at 0.3 rad inboard of dead
 *   ahead to a knuckle at (+35.2, −20.6), on radii of 2.0 m at the wrist
 *   to 3.6 m at the knuckle, so the claw turns 1.15 rad at the elbow and
 *   the hand is 7.1 m tall at its knuckle. Two pale fingers stand on the
 *   knuckle: `claw_tip_a`, the fixed one, outboard, 7.1 m dead ahead to a
 *   point at +42.0, and `claw_tip_b`, the dactyl, inboard, 6 m to a point
 *   at +39.7. The claw is 26.5 m along the hull from its shoulder to its
 *   point and its outer face is 26.5 m off the keel; the point is 1.5 m
 *   short of the scoop's nose and 18 m short of the bow. It touches the
 *   head plate at the shoulder and nothing else on the hull
 *   (`contacts.mjs`).
 * - **The dredge boom**, to starboard (`dredgeBoom`). `dredge_boom`, a
 *   steel spar 18 m long on a radius of 1.1 m from x = +23 to +41, lies
 *   along the hull 23.5 m off the keel, 0.5 m above the axis, with three
 *   black blocks stepped along its outboard side 6 m apart, 2 m long, 2 m
 *   tall and reaching 26.75 m off the keel. `dredge_boom_heel`, steel,
 *   carries its after end from the head plate's starboard shoulder at
 *   (+15.5, +16.1), the mirror of the claw's, on radii of 1.5 to 1.3 m,
 *   and `dredge_boom_pivot`, a black orb of 1.7 m radius, is the joint
 *   between them at (+23, +23.5). The spar's forward end is 2.5 m short
 *   of the scoop's nose. The heel touches the head plate and nothing else
 *   on the hull but the boom's own parts.
 * - **Four more plates**, `tergite_3..0`, black and violet by turns: orbs
 *   centred at x = +4, −11.5, −27 and −42.5. The first three are 20.8 m
 *   long as cut, 41.7, 45.6 and 40.7 m across and 17.2, 18.8 and 16.8 m
 *   deep; the tail plate is 17.4 m long, 30.1 m across and 12.4 m deep.
 *   Each lies 5.3 m over the next as cut, and plate 1 lies 3.6 m over the
 *   tail plate. Each trails its ridge, black, 5.2 m long and 4.3 m on the
 *   tail plate, 38.4, 41.9, 37.5 and 27.65 m across, the tops 10.2, 11.1,
 *   9.95 and 7.5 m above the axis: five ridges, the middle plate's the
 *   tallest.
 * - **Five tergite spines**, black and five-sided, one a plate, raked
 *   forward, each one's box centred 1.5 m ahead of its plate's centre: on
 *   plates 0, 2 and 4 to starboard, 5 m off the keel and 6.5 m tall as
 *   cut, and on plates 1 and 3 to port, 6 m off it and 8.9 m tall. The
 *   tallest tip, plate 3's, is 14.9 m above the axis. **Four barbs**,
 *   `tergite_barb_0`, `_1`, `_3` and `_4` (#919): a second, smaller spine
 *   about 3.5 m abaft the plate's centre and about 7 m off the keel on
 *   the same flank as that plate's spine, 4.5 m tall on plates 0 and 4
 *   and 6.2 m on plates 1 and 3. The middle plate carries none: the
 *   hopper stands there.
 * - **Three claw spines**, `claw_spine_0..2` (#919), black, standing on
 *   the arm at 0.35, 0.55 and 0.75 of the way from shoulder to elbow,
 *   5.4, 6.3 and 7.2 m tall as cut. Each touches the arm and nothing
 *   else.
 * - **Four legs a side**, `limb_s0..3` and `limb_p0..3`, black, paired
 *   across the keel, a pair at the centre of each plate astern of the
 *   head, numbered from the stern (`splayedLimbs`). Each is one
 *   five-sided run through four joints on radii of 1.5, 1.45, 1.3 and
 *   0.2 m. The hip is 3 m under the axis and 1.2 m inside the flank
 *   there, 12.4, 18.4, 21.1 and 18.95 m off the keel, stern to bow. The
 *   limb goes 4.8 m out along its own line and 1.6 m up to a turn, where
 *   it has left the shell; 2.8 m out and 6.4 m up to a knee 5 m above the
 *   axis, 19.2, 25.9, 28.6 and 25.8 m off the keel; and 3.8 m further out
 *   and 17 m down to a foot 12 m under the axis, 22.6, 29.7, 32.3 and
 *   29.2 m off the keel. On each knee a black orb, `limb_*_knee`, 2.3 m
 *   long, 2.4 m across and 2.9 m tall as cut. The limb's line is raked
 *   0.45 rad astern of square on the hind pair, 0.15 rad astern on the
 *   second, 0.15 rad ahead on the third and 0.45 rad ahead on the fourth,
 *   so a hind foot stands 5.0 m astern of its hip, a foot of the middle
 *   two pairs 1.7 m astern and ahead, and a fore foot 5.0 m ahead. Each
 *   knee's centre is 4.2, 5.6, 5.8 and 4.9 m outboard of its plate's
 *   widest beam as cut, and each foot 7.6, 9.3, 9.55 and 8.4 m. The knee
 *   tops are 6.45 m above the axis, over the tail plate's crown and 1.95
 *   to 2.95 m under the other three; the feet are 1.6 m under the lowest
 *   shell, which is the pale line along the middle plate's ridge, at −10.45. A leg touches its
 *   own plate and its own knee and nothing else (`contacts.mjs`).
 * - **The hopper**, on the middle plate: a black box 9.5 m long, 11 m
 *   across and 5 m tall from x = −16.65 to −7.15, centred 3 m to port of
 *   the keel; a steel rim 10.5 by 12 m on it, its top 10.6 m above the
 *   axis; and in the rim the lit throat, 6.4 m long and 6.3 m across. The
 *   hopper touches the middle plate and nothing else: it stands between
 *   that plate's ridge and the next plate's, and its rim is 1.1 m clear
 *   of the middle plate's spine, which is to starboard of it.
 * - **The telson**, black: a cone 12.5 m long whose base ring is the
 *   stern, 8.9 m across at −60, its apex buried in the tail plate at
 *   −47.5. Two black tail spines, base aft and point forward and inboard,
 *   from 10.4 and 10.2 m off the keel at x = −53.1 to 6.6 m at −45.2,
 *   each on the tail plate and its ridge.
 * - **Twenty-eight lights**: THE LIGHT, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs dredge` read the baked
 * map on 6 December 2026: mirror 0.94; four waists of 22, 19, 24 and
 * 28 % (22.3, 18.6, 24.4 and 28.4) stern to bow, one at each join;
 * forked reach 13 % (12.9), the map forked from x = +43.6 to +58.9; five
 * limbs a side, the four legs and the claw to port standing 7.8 to 9.9 m
 * clear, the four legs and the boom to starboard 8.3 to 12.65 m; nearest
 * plan the Succentor, then the Verger, the Treble and the Thurible, and
 * the first plan of another navy the Consortium's Freighter since #2030
 * redrew it (its Furnace before), which stands ahead of the Directorate
 * Harvester; the command reads the nearest plan live. The
 * Treble's nearest was this hull and is the Succentor. Six things the
 * measure asks of the shape, which a later edit can break without any
 * part looking wrong:
 *
 * - **A part 3.6 m thick or more (3 % of the length) is read as body.**
 *   The mandibles are 3.4 m and under, the legs 3.0 m at the hip, the
 *   knees 2.4 m across, the claw's arm 3.2 m and the boom's heel 3.0 m,
 *   so the keel between the jaws reads as open water and each limb as a
 *   limb. The claw's elbow, 4.0 m long and 4.1 m across as cut, and its
 *   hand, on a radius of 3.6 m at the knuckle, are thicker than that,
 *   and the claw still reads as one limb, 9.86 m clear at the fixed
 *   finger's point, because the arm that carries them is not. The model
 *   before drew its mandibles 3.9 m across at the root.
 * - **The reach is counted ahead of the body's nose**, the scoop's lip,
 *   +43.4 on the map, where the model before read +49.9. It reads
 *   15.5 m against the band's 12: a scoop more than 3.5 m longer breaks
 *   it. It ends at the port jaw's point, the shorter of the two.
 * - **A notch counts from a tenth of the widest body beam**, 46.75 m on
 *   the map: 4.67 m. The four joins are 6.75, 7.75, 10.5 and 11.0 m
 *   deep, stern to bow, against bulges read at 30.25, 41.75, 46.75, 43.0
 *   and 38.75 m, which take in the legs' roots and, at the head, the two
 *   shoulders.
 * - **Two different notches make the four waists.** At the two after
 *   joins the rim draws in where the plate astern has fallen away and the
 *   next plate's ridge takes it up: 23.5 and 34.0 m of beam at x = −37.1
 *   and −21.1. At the two forward joins, where each plate is narrower
 *   than the one astern, the rim draws in at the forward end of the
 *   ridge, where the wider plate astern has ended and the plate's own rim
 *   has not yet swelled: 32.5 and 27.75 m at −2.6 and +12.9. `PITCH` and
 *   `PLATE` set the first kind; the second is the ridge on its own plate
 *   and no pitch moves it, so the forward joins read deeper than the
 *   after ones on any one pitch.
 * - **The limbs are counted only from 4 m clear.** The two tail spines
 *   read 1.75 m, and nothing but the legs, the claw and the boom reads
 *   over 2.75 m. A draft of this tail stood the spines further aft of
 *   the shorter tail plate, where they read 4.3 m and counted as a sixth
 *   limb a side.
 * - **The nearest plan is a Directorate hull**, but not by much: three
 *   Directorate plans stand over the first of another navy's, the
 *   Succentor's, the Verger's and the Treble's, and the Thurible's barely
 *   over it. That plan is the Consortium's Freighter's since #2030 redrew
 *   it, and was its Furnace's. The
 *   model before led the Order's Harvester by more, on the Treble's plan.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **The plates' lengths and the pitch.** The block gives five plates, a
 *   ridge on each and a waist at each join, and no measure: four orbs of
 *   21.6 m and a tail plate of 18 m, on a 15.5 m pitch. The half-beams
 *   are 15.5, 21, 23.5, 21.5 and 18.5 m, stern to bow, and each plate is
 *   0.4 as tall as it is wide: the model before's beams and heights to
 *   the half metre. As cut the plates are 17.4, 20.8, 20.8, 20.8 and
 *   20.8 m long, stern to bow, where the model before's were 24.4, 27.9,
 *   29.6, 27.9 and 24.4 m: 0.71, 0.75, 0.70, 0.75 and 0.85 as long.
 * - **The ridge is the one the model before drew** (`TERGITE_RIDGE`,
 *   `tergites`' default): the Thurible, the Lure, the Corvette, the
 *   Succentor and the Treble all draw "the Dredge's ridge", and it stays
 *   the thing they name.
 * - **Where the body ends.** The scoop's nose is at +43.5, 6.6 m astern
 *   of where it was, and the body is 103.5 m of the 120 where it was
 *   110.1 m. The scoop is 2.2 m shorter and 1.9 m narrower than the
 *   model before's and as deep; its lip, the gullet and the lip's teeth
 *   are the size they were, to half a metre.
 * - **How a jaw differs from a claw and an antenna.** One blade a side
 *   and no fingers; curved the whole way, out, round and back in toward
 *   the keel, where the Corvette's and the Thurible's claws are an arm
 *   and a hand and the Verger's, the Lure's and the Succentor's antennae
 *   run dead ahead from a bend; and coming down as it goes, to 0.9 m
 *   above the level of the feet. The teeth are on the inner edge only.
 * - **By how much the starboard jaw is the longer**: a metre, and its
 *   last run is the more hooked for it, its point 4.6 m off the keel
 *   against 6.0 m.
 * - **Where the mandible teeth stand**: 0.45 of the way along the second
 *   run, 0.3 along the third and 0.2 along the last to starboard; 0.7
 *   along the second and 0.6 along the third to port, so no tooth's
 *   point is nearer than 1.4 m along the hull to one across the keel.
 * - **The claw is an arm and a hand**, built through `clawReach` as the
 *   Corvette's is and carried folded: the arm out from the shoulder, the
 *   hand turned 1.15 rad back in along the flank. The model before laid a
 *   30.7 m arm along the hull, which the measure read as flank. The hand
 *   is the thickest limb on the hull and the fingers stop short of the
 *   scoop's nose, so the claw is no part of the reach. The orb on the
 *   elbow is new (`claw`'s `knob`): two frusta meeting at that angle
 *   leave a wedge of water on the outside of the fold.
 * - **The boom is on the head plate too**, opposite the claw, where the
 *   model before laid it amidships touching nothing. So the five plates
 *   carry five limb pairs: the claw and the boom on the first, and a pair
 *   of legs on each of the other four. It is 18 m where it was 27.1 m,
 *   with the same three teeth, and it has a heel and a pivot.
 * - **How the legs stand.** The block gives the stance and the law the
 *   4 m: one set of numbers for all eight, and only the rake varies down
 *   the rank, ±0.45 rad on the end pairs and ±0.15 rad on the middle two.
 *   The Succentor folds each limb shut in its own plane, a tick with a
 *   knob on its end from above; these stand open, knee inboard of foot,
 *   and fan.
 * - **The hopper is smaller and to port.** 9.5 by 11 m where the model
 *   before had 16.25 by 12.6 m, since the deck between two ridges is
 *   10.3 m long on these plates; and 3 m to port, where the model before
 *   stood it 1.8 m to starboard with the middle plate's spine in its lit
 *   throat. The throat is 39 m² from above where it was 76.
 * - **The gullet stands in the scoop.** The model before's was a slab
 *   0.45 m deep hung 0.05 m over the lip and 1.13 m over the scoop,
 *   touching neither (`contacts.mjs`). Drawn in metres that slab is half
 *   a metre deep; this one's face and plan are where that puts them and
 *   its underside is run down 1.3 m further, into the scoop (`scoopBow`'s
 *   `gullet.foot`), so its lit sides stand 1.65 m over the scoop's top
 *   where the model before's showed 0.45 m.
 * - **The tail.** The telson is the size the model before's was. The
 *   tail spines are 8 m long, their centres 8 m off the keel and 6.5 m
 *   astern of the tail plate's centre ("THE PLAN", above).
 * - **The spines and barbs** are as tall as the model before's, to
 *   0.2 m, and further off the keel: by their boxes' centres as cut the
 *   starboard spines 0.49 m and the port ones 0.58 m, and the barbs
 *   0.71, 0.56, 0.33 and 0.75 m, stern to bow. The claw's three stood at
 *   quarters of a 30.7 m arm and stand at 0.35, 0.55 and 0.75 of an 11 m
 *   one: at a quarter the first met the head plate's flank
 *   (`contacts.mjs`).
 *
 * THE LIGHT. SIG 40 is the fourth band, "sustained glow". The model
 * lights what the model before lit and nothing else: the gullet, the
 * hopper's throat, and the block's "rows of photophores along every plate
 * edge". The edge ranks keep their rule (`plateEdgePhotophores`): three a
 * plate to starboard on all five, on the plate's centre and 0.4 of a
 * half-length either side of it, at 0.58 of the half-beam; and two to port on
 * plates 0, 2 and 4, 0.2 either side of the centre, at 0.72. Each is dropped
 * onto the shell under it (#894). Twenty-one, 8.3 to 17.3 m off the keel, and
 * each a rank of three points 0.58 m square and 0.85 m apart since #2248
 * (`pointRank`), where a pad 1.3 m square stood. The pads ran from 0.5 abaft
 * to starboard and 0.3 to port, all at 0.66. As ranks the aftmost lay half
 * under the plate's own ridge, a third of starboard's stood on the steep band
 * at the plate's edge, and port's two lay across the keel from starboard's
 * outer two. So port stands midway between starboard's now, and further out. Five
 * marks down the back (`photophores` `rest`), each three points 0.69 m
 * square athwart the keel where a pad 1.1 by 2.2 m lay, one a plate,
 * 1.5 m ahead of the plate's centre: 6 m to port on plate 0 and 7.2 m on
 * plate 4, 8 m to starboard on 1 and 3, and 10.7 m to port on the middle
 * plate, outboard of the hopper. Every one of the twenty-six lies on its own
 * plate and touches nothing else (`contacts.mjs`); none lies on a ridge,
 * where six of the model before's did.
 *
 * Unpaired, and measured so: no starboard mark is nearer than 1.5 m along
 * the hull to a port one, and no point is within 1.2 m of another's mirror
 * in plan. `plateEdgePhotophores` refuses a rank closer than `apart`. The jaws, the claw, the boom and
 * the legs carry no light.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 140.7 m²
 * facing up, none hidden and none floating: the gullet 72.0 m², the
 * throat 39.1 and the twenty-six marks the rest, at 1.7 times the strength.
 * The bake at E(40) = 7.84 read raw E = 31.34 at the maps' 4 px/m and dimmed
 * it ×0.250 (`tools/hull-maps/models.mjs`, sig 40). With the marks as pads
 * it read 161.4 m², 35.26 and ×0.221.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). The claw, its elbow, fingers and spines,
 * `mandible_p` and its root and teeth, `limb_p*`, `tail_spine_p`,
 * `photophore_p_*`, `tergite_spine_1` and `_3`, `tergite_barb_1` and
 * `_3`, `photophore_dorsal_0`, `_2` and `_4` and the hopper's centre are
 * at −z; the boom, its heel, pivot and teeth, `mandible_s` and its root
 * and teeth, `limb_s*`, `tail_spine_s`, `photophore_s_*`,
 * `tergite_spine_0`, `_2` and `_4`, `tergite_barb_0` and `_4` and
 * `photophore_dorsal_1` and `_3` are at +z.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the five plates and five
 * ridges fifteen round and seven down; the telson fifteen; the claw's
 * hand eleven and its elbow seven by four; the knees and the boom's pivot
 * five by three; the mandibles, the legs, the claw's arm and fingers, the
 * boom and its heel and every spine, barb and tooth five. The mandibles
 * are 2.0 m a facet at the root, the claw's arm 1.9, its hand 2.0, its
 * fingers 2.2 and 1.8 and its elbow's orb 1.8 round and 1.6 down: the
 * 1.6 to 2.2 m Block 2c reads off this hull. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of this
 * hull, and the hull's unlit panels read a median edge of 2.35 m over 74,
 * inside the navy's 1 to 3 m, where the model before read 2.35 m over 45.
 *
 * `mandible`, `splayedLimbs`, `claw`'s `knob`, `dredgeBoom`'s `tooth`
 * and `heel` and `scoopBow`'s `gullet.foot` were written for this hull
 * (directorate.mjs, #2027); `clawReach` is the Corvette's (#2026); every
 * other builder is the one the port was written against.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 120;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The five tergites, stern first: `[x, half-length, half-height, half-beam]`,
 * the scales the orbs are drawn at, which are not their boxes (#630, second
 * pass). `PITCH` and `PLATE` are what the waists rest on (the header, "THE
 * PLAN"): four plates of `PLATE` half-length and a shorter tail plate, on
 * one pitch. Every plate is 0.4 as tall as it is wide and as wide as the
 * model before drew it, to the half metre. Passed twice on purpose — the
 * plates are built from them and the plate-edge light is ranked off them —
 * so a plate cannot move out from under its own photophores.
 */
const PITCH = 15.5;
const PLATE = 10.8;
/** The scoop's lip, the body's nose: the reach is counted ahead of it. */
const NOSE = 43.5;
const HEAD = NOSE - 24;
const SEGMENTS = [
  [9, 15.5],
  [PLATE, 21],
  [PLATE, 23.5],
  [PLATE, 21.5],
  [PLATE, 18.5],
].map(([sx, sz], i) => [HEAD - PITCH * (4 - i), sx, 0.4 * sz, sz]);

/** The Dredge's ridge, which is `tergites`' default: the shell's flank is asked with it. */
const RIDGE = directorate.TERGITE_RIDGE;
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const SHELL = SEGMENTS.flatMap((_, i) => [
  `tergite_${i}`,
  `tergite_ridge_${i}`,
  `tergite_crest_${i}`,
]);

const { violet, black, horn, steel } = directorate.hullSkins();
const gullet = directorate.ink.gulletGlow();
const LIGHT = directorate.pointRank({ size: 1.3, pitch: 0.85, shell: SEGMENTS });
const DORSAL = directorate.pointRank({ size: 1.1, depth: 2.2 });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_dredge';

// The body: five overlapping plates, alternating violet and black from the
// stern, each with a raised trailing ridge, a pale line along that and a
// spine off the plate. `ridge` rather
// than the Precentor's `seam` — this is the heavier carapace of the two, and
// the lip stands proud of the plate instead of shading under the one ahead.
directorate.tergites(root, { violet, red: black, black, edge: horn }, {
  segments: SEGMENTS,
  lip: 'ridge',
  cut,
  // Starboard 5 m off the keel on the even plates, port 6 m on the odd: two
  // constant offsets and not a fraction of the beam (#630 F5).
  spines: { lengths: [6.5, 9], r: 1.1, offsets: [5, 6] },
});
// The stern is a transom, not a point: the telson's base ring is the stern
// and its apex is buried forward in the last plate, and the two tail spines
// are the same way round — base aft, point forward and inboard.
directorate.telson(root, { violet: black, black }, {
  tip: STERN,
  r: 4.5,
  length: 12.5,
  cut,
  tailSpines: { x: SEGMENTS[0][0] - 6.5, y: 1.8, z: 8, r: 1.1, length: 8, splay: 0.35 },
});

// The scoop bow. The plate is drawn rather than lathed because a scoop is a
// plan shape: a 6-point bevelled shovel, and over it a pale rim — a C of
// three bars, one across the mouth and an arm down each side, open toward
// the hull. The order is the shape: the same eight corners walked the other
// way round close into a plate with two notches (#630, second pass). The
// gullet lies proud of the rim, where the top-down maps see it (kit.mjs,
// the light-faces-up rule), and its slab runs down into the scoop's top
// face, which is at +1.8 (`foot`): the half-metre slab the port carried
// hung over the mouth and touched nothing. The mandibles are their own
// calls, below.
const SCOOP = { back: HEAD + 1.8, corner: NOSE - 7.7, nose: NOSE - 0.9 };
directorate.scoopBow(root, { red: black, steel: horn, black, gullet }, {
  y: -1.8,
  depth: 5.4,
  bevel: 0.9,
  outline: [
    [SCOOP.back, -18],
    [SCOOP.corner, -13.5],
    [SCOOP.nose, -5.5],
    [SCOOP.nose, 5.5],
    [SCOOP.corner, 13.5],
    [SCOOP.back, 18],
  ],
  lip: {
    y: 2,
    depth: 1.8,
    outline: [
      [SCOOP.corner - 3.6, 12.6],
      [SCOOP.corner - 1.8, 14.4],
      [NOSE, 6.4],
      [NOSE, -6.4],
      [SCOOP.corner - 1.8, -14.4],
      [SCOOP.corner - 3.6, -12.6],
      [NOSE - 2.7, -5.5],
      [NOSE - 2.7, 5.5],
    ],
  },
  gullet: { x: NOSE - 2.7 - 4.5, y: 3.2, w: 9, d: 8, foot: 1.65 },
  cut,
});

// The mandibles, drawn out: a jaw either side of the gullet, each one run
// from a socket on the scoop's shoulder out, round and hooked back in toward
// the keel at its point, coming down toward the floor as it goes
// (`mandible`). The starboard jaw's point is the bow; the port's is a metre
// short of it and stands wider open. Starboard carries three teeth on its
// inner edge and port two.
const JAW = { root: [NOSE - 4.6, 0.3, 9.4], r: [1.7, 1.7, 1.5, 1.15, 0.15], socket: 3.4 };
const JAW_RUNS = [
  { length: 7, splay: 0.45, drop: 1.5 },
  { length: 6.5, splay: 0, drop: 2.8 },
  { length: 5.5, splay: -0.55, drop: 3.3 },
];
const TOOTH = { length: 3.6, r: 0.8, rake: 0.35 };
directorate.mandible(root, { steel: violet, black, tooth: horn }, {
  side: 's',
  ...JAW,
  runs: [...JAW_RUNS, { to: BOW, splay: -0.95, drop: 3.7 }],
  teeth: [
    { run: 1, at: 0.45, ...TOOTH },
    { run: 2, at: 0.3, ...TOOTH, length: 3.2 },
    { run: 3, at: 0.2, ...TOOTH, length: 2.6, r: 0.65 },
  ],
});
directorate.mandible(root, { steel: violet, black, tooth: horn }, {
  side: 'p',
  ...JAW,
  runs: [...JAW_RUNS, { to: BOW - 1, splay: -0.95, drop: 3.7 }],
  teeth: [
    { run: 1, at: 0.7, ...TOOTH },
    { run: 2, at: 0.6, ...TOOTH, length: 3 },
  ],
});

// The foremost limb pair, off the head plate's flanks: one great folded claw
// to port and the dredge boom to starboard. Not the same object flipped: one
// folds and closes, the other is a spar with teeth stepped along it.
const SHOULDER = { x: HEAD - 4, y: 0.5 };
SHOULDER.z = rim(SHOULDER.x, SHOULDER.y) - 1;
const CLAW = directorate.clawReach('p', {
  shoulder: [SHOULDER.x, SHOULDER.y, SHOULDER.z],
  arm: { r: [1.6, 1.5], length: 11, splay: 0.85 },
  hand: { r: [2, 3.6], length: 13, bend: 0.3 },
  fixed: { r: 1.85, to: NOSE - 1.5 },
  dactyl: { r: 1.55, length: 6, close: -0.15 },
});
directorate.claw(
  root,
  { steel: violet, black, tip: horn },
  { side: 'p', ...CLAW, knob: { r: 2.1 }, cut }
);

const BOOM = { length: 18, z: 23.5 };
directorate.dredgeBoom(root, { steel, black }, {
  side: 's',
  x: NOSE - 2.5 - BOOM.length / 2,
  y: SHOULDER.y,
  z: BOOM.z,
  r: 1.1,
  length: BOOM.length,
  tooth: { size: [2, 2, 2.7], out: 1.9 },
  heel: { from: [SHOULDER.x, SHOULDER.y, SHOULDER.z], r: [1.5, 1.3], knuckle: 1.7 },
  cut,
});

// Four walking legs a side, a pair at the centre of each plate astern of
// the head, planted and splayed: out from under the rim, up to a knee
// standing clear of the shell, down to a foot under the keel. The ranks
// fan, the hind pair raked astern and the fore pair ahead (`splayedLimbs`).
const RAKE = [-0.45, -0.15, 0.15, 0.45];
directorate.splayedLimbs(root, { steel: black, black }, {
  limbs: SEGMENTS.slice(0, 4).map(([x], i) => ({ x, rake: RAKE[i] })),
  rim,
  hip: { y: -3, sink: 1.2 },
  turn: { out: 4.8, rise: 1.6 },
  knee: { out: 2.8, rise: 6.4, r: 1.45 },
  foot: { out: 3.8, drop: 17 },
  r: [1.5, 1.45, 1.3, 0.2],
  cut,
});

// The hopper amidships, lit around its throat: let into the middle plate's
// back between its own ridge and the next plate's, to port of that plate's
// spine.
directorate.hopper(root, { black, steel, gullet }, {
  x: SEGMENTS[2][0] - 0.4,
  y: 7.5,
  z: -3,
  w: 9.5,
  h: 5,
  d: 11,
});

// The panel pass's spines (#919): a second, smaller spine abaft and outboard
// of the first on four plates — not the third, where the hopper stands —
// three stepped along the claw's arm, at 0.35, 0.55 and 0.75 of it, as the
// boom's teeth are stepped along the boom, and five teeth on the scoop's lip
// raked forward over the mouth,
// no two the same length. Black and five-sided, each seated on the plate,
// ridge, arm or lip it grows from (`spineRank`; kit.mjs `seat`).
const LEAN = [Math.sin(0.3), Math.cos(0.3), 0];
directorate.spineRank(root, {
  name: 'tergite_barb',
  on: SHELL,
  spines: [0, 1, 3, 4].map((i) => {
    const [x, , sy] = SEGMENTS[i];
    return [i, black, 0.8, i % 2 ? 6.3 : 4.5, [x - 3.5, sy + 1, (i % 2 ? -1 : 1) * 8], LEAN];
  }),
});
const [ELBOW_X, ELBOW_Z] = CLAW.elbow;
directorate.spineRank(root, {
  name: 'claw_spine',
  on: 'claw_arm',
  spines: [0.35, 0.55, 0.75].map((t, i) => [
    i,
    black,
    0.8,
    5.4 + 0.9 * i,
    [CLAW.x + t * (ELBOW_X - CLAW.x), CLAW.y + 1.3, CLAW.z + t * (ELBOW_Z - CLAW.z)],
    [0.2, 1, 0.15],
  ]),
});
const BITE = [Math.sin(0.45), Math.cos(0.45), 0];
directorate.spineRank(root, {
  name: 'scoop_tooth',
  on: 'scoop_lip',
  spines: [
    [-5.4, 3.8],
    [-3.2, 3.5],
    [-0.5, 4.0],
    [2.2, 3.6],
    [4.5, 3.9],
  ].map(([z, length], i) => [i, black, 0.65, length, [NOSE - 2, 3.1, z], BITE]),
});

// "Rows of photophores along every plate edge": three a plate to starboard on
// all five, two to port on every other one and midway between them, each three
// points resting on the shell at their station (`plateEdgePhotophores`, #890, #894). `ridge` is passed as it
// always was, so a lamp whose station fell under the ridge ahead would ride
// that ridge's crown; on these plates none does, and every lamp lies on its
// own plate (`contacts.mjs`).
directorate.plateEdgePhotophores(root, crimson, {
  segments: SEGMENTS,
  starboard: { count: 3, start: -0.4, pitch: 0.4 },
  port: { count: 2, start: -0.2, pitch: 0.4, every: 2, z: 0.72 },
  y: 0.72,
  z: 0.58,
  points: LIGHT,
  apart: 1.5,
  ridge: RIDGE,
});

// Five marks down the spine, one a plate, side alternating with the tergite
// spines they sit between, each seated on the plate or ridge under its
// station (#894). The middle plate's stands outboard of the hopper.
// `photophores` refuses a mirrored pair, so this rank cannot quietly become
// symmetrical.
directorate.photophores(root, crimson, {
  spots: SEGMENTS.map(([x, , sy], i) => [
    `photophore_dorsal_${i}`,
    x + 1.5,
    sy,
    [-6, 8, -10.7, 8, -7.2][i],
  ]),
  points: DORSAL,
  rest: SHELL,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'dredge-directorate.glb');
