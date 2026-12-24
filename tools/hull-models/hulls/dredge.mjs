/**
 * The Dredge — the Directorate's hull for the floor of the map, 120 m
 * (docs/units.md, "Dredge"; the Dredge block of docs/asset-prompts-3d.md
 * Block 3, read with the Directorate FACTION block and docs/factions.md
 * "Silhouette law"). The block:
 *
 * "The hull for the floor of the map, 120 m — the roster's only PR-4 entry
 * (SIG 40 idle, 52 cruise). The Abyssal Submersible's deep body with the
 * Directorate's armour grown over it, and it walks the floor it holds.
 * Five wide lapped tergites with a spine off each, every one coming out
 * narrow from under the plate ahead and flaring to a pale lip that stands
 * over the plate astern, its after corners drawn out to points, a waist
 * and a shadow at each of the four joins; the foremost comes out nearly
 * as wide as its lip and closes in a short blunt prow that lies on the
 * scoop's deck behind the gullet. A scoop bow with a glowing gullet in
 * its mouth,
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
 * along every plate edge, each on its own plate's skin short of the lip."
 *
 * Accent: the great claw, `claw` — folded to port, with no partner: the dredge boom lies opposite it.
 *
 * Redrawn in lapped plates (#2271, a hull of #2248's second step). The
 * shell is `lappedShell`, the plate the owner picked on the Thurible
 * (docs/screenshots/issue-2248/target.png; hulls/thurible.mjs). The
 * scoop, the jaws, the claw, the boom, the legs, the hopper and the
 * telson are the hull #2027 drew, which was five orbs with a ridge and a
 * pale line on each; "WHAT MOVED" lists what the plate changed. This file
 * at `1cd064534` has that hull's header and the drafts its calls were
 * taken against.
 *
 * Metre-true at 120 m along +X, drawn in metres with the plates' rims on
 * y = 0: the starboard mandible's point is the bow at +60 and the
 * telson's base ring the stern at −60, 60.2 m across the feet of the
 * third leg pair from the stern and 25.3 m from the feet to the tip of
 * the tallest spine as cut. 155 parts, 5,414 triangles, six materials:
 * the navy's `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), `gullet_glow` and `biolight_crimson`. The five
 * orbs, their ridges and pale lines and their spines were 2,790 of the
 * 5,072 triangles the hull had; the lapped shell is 3,042.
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
 *   bar, `scoop_tooth_0..4` from port, raked forward over the mouth, 3.4 to
 *   3.9 m tall as cut and no two alike, between 5.9 m to port of the keel
 *   and 5.2 m to starboard.
 * - **The head plate**, `tergite_4`, violet: 17.5 m from its fore end at
 *   x = +30 to its lip at +12.5, and 37 m across at the lip. It comes out
 *   nearly as wide as its lip (`tuck: 0.92`) and closes forward in a
 *   blunt prow 5.25 m long (`nose: 0.3`), which lies on the scoop's deck
 *   1.8 m astern of the gullet's after face: square (`nose: 0`), 97 m² of
 *   black fore wall stood over the deck and read as a part missing its
 *   front. The scoop's back is 9.4 m inside the plate and its two after
 *   corners stand outside the plate's flanks.
 * - **The great claw**, to port (`clawReach`, `claw`). The shoulder is in
 *   the head plate at x = +15.5, 0.5 m above the rims and 1.8 m inside
 *   the flank. `claw_arm`, violet, runs from it outboard and forward to
 *   an elbow at (+22.8, −24.4), on radii of 1.6 to 1.5 m, with a black
 *   orb of 2.1 m radius on the elbow, `claw_elbow`. `claw_forearm`, the
 *   hand, violet, runs 13 m from the elbow at 0.3 rad inboard of dead
 *   ahead to a knuckle, on radii of 2.0 m at the wrist to 3.6 m at the
 *   knuckle. Two pale fingers stand on the knuckle: `claw_tip_a`, the
 *   fixed one, outboard, to a point at +42.0, and `claw_tip_b`, the
 *   dactyl, inboard, to a point at +39.8. The point is 1.5 m short of the
 *   scoop's nose and 18 m short of the bow. The claw touches the head
 *   plate at the shoulder and nothing else on the hull (`contacts.mjs`).
 * - **The dredge boom**, to starboard (`dredgeBoom`). `dredge_boom`, a
 *   steel spar 18 m long on a radius of 1.1 m from x = +23 to +41, lies
 *   along the hull 24.4 m off the keel, 0.5 m above the rims, with three
 *   black blocks stepped along its outboard side 6 m apart, reaching
 *   27.65 m off the keel. `dredge_boom_heel`, steel, carries its after
 *   end from the head plate's starboard shoulder, the mirror of the
 *   claw's, on radii of 1.5 to 1.3 m, and `dredge_boom_pivot`, a black
 *   orb of 1.7 m radius, is the joint between them at (+23, +24.4). The
 *   heel touches the head plate and nothing else on the hull but the
 *   boom's own parts.
 * - **Four more plates**, `tergite_3..0`, black and violet by turns, each
 *   17.5 m from fore end to lip on a 15.5 m pitch, so each comes out 2 m
 *   ahead of the lip before it: 43, 47, 42 and 31 m across at the lip and
 *   8.4, 9.1, 8.2 and 6.0 m tall there as cut. The lips stand on the keel
 *   at x = −3, −18.5, −34 and −49.5, and the head's at +12.5. The two
 *   after corners of each plate are drawn 3.1 to 4.3 m aft of its lip,
 *   the middle plate's 3.5 m (`spur: 0.15`; at the navy's 0.2 behind a
 *   narrower plate its rim folded back over itself). The middle plate
 *   comes out at 0.6 of its lip's beam where the others come out at
 *   0.66. Each plate is three parts and one closed solid: its skin; its
 *   pale lip, `tergite_lip_i`; and `tergite_shade_i`, black, the neck
 *   that comes out from under the lip ahead, the wall under its own lip
 *   and its belly, which is 0.85 of the crown's height deep (`belly`),
 *   8.0 m on the keel under the middle plate's lip: the Submersible's
 *   deep body, which the block gives this hull.
 * - **Five tergite spines**, black and five-sided, one a plate, raked
 *   0.3 rad forward, each a metre ahead of its plate's middle: on plates
 *   0, 2 and 4 to starboard, 5 m off the keel, and 7.6 m on the middle
 *   plate, outboard of the hopper's rim, and 6.5 m long, and on plates 1
 *   and 3 to port, 6 m off it and 9 m long. The tallest tip,
 *   plate 1's, is 13.2 m above the rims. **Four barbs**, `tergite_barb_0`,
 *   `_1`, `_3` and `_4` (#919): a second, smaller spine 8 m off the keel
 *   on the same flank as that plate's spine, 4.5 m long on plates 0 and 4
 *   and 6.3 m on plates 1 and 3. On plates 1 and 3 it stands 3.5 m abaft
 *   the plate's middle, to port, where no edge rank is; on plates 0 and 4
 *   it stands 2.4 m ahead of the middle, ahead of the starboard rank's
 *   foremost lamp, since a barb abreast of a rank stood between it and a
 *   camera to port. The middle plate carries none: the hopper stands
 *   there.
 * - **Three claw spines**, `claw_spine_0..2` (#919), black, standing on
 *   the arm at 0.35, 0.55 and 0.75 of the way from shoulder to elbow.
 * - **Four legs a side**, `limb_s0..3` and `limb_p0..3`, black, paired
 *   across the keel, a pair to each plate astern of the head, numbered
 *   from the stern (`splayedLimbs`). Each is one five-sided run through
 *   four joints on radii of 1.5, 1.45, 1.3 and 0.2 m. The hip is 4.4 m
 *   astern of its plate's middle, a quarter of its length ahead of the
 *   lip, where the plate has flared; 2.2 m under the rims and 3.6 m
 *   inside the flank there. The limb goes 9 m out along its own line and
 *   0.8 m up to a turn, where it has left the shell; 4 m out and 6.4 m up
 *   to a knee 5 m above the rims; and 3.8 m further out and 17 m down to
 *   a foot 12 m under them, 22.8, 28.8, 30.1 and 27.7 m off the keel,
 *   stern to bow. On each knee a black orb, `limb_*_knee`. The limb's
 *   line is raked 0.45 rad astern of square on the hind pair, 0.15 rad
 *   astern on the second, 0.15 rad ahead on the third and 0.45 rad ahead
 *   on the fourth. A leg touches its own plate and its own knee and
 *   nothing else (`contacts.mjs`).
 * - **The hopper**, on the middle plate: a black box 9.5 m long, 11 m
 *   across and 5 m tall from x = −15.9 to −6.4, on the keel; a steel rim
 *   10.5 by 12 m on it, its top 9.5 m above the rims; and in the rim the
 *   lit throat, 6.4 m long and 6.3 m across. It stands on the middle
 *   plate's skin, between that plate's own lip and the lip ahead, and
 *   touches nothing else.
 * - **The telson**, black: a cone 12.5 m long whose base ring is the
 *   stern, 8.9 m across at −60, its apex buried in the tail plate at
 *   −47.5; 10.5 m of it stands astern of that plate's lip. Two black tail
 *   spines, base aft and point forward and inboard, from 10.4 and 10.2 m
 *   off the keel at x = −53.1 to 6.6 m at −45.2, their points inside the
 *   tail plate.
 * - **Twenty-eight lights**: THE LIGHT, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of the claw's arm, of the
 * boom's heel and of every leg is inside the shell, measured as 400
 * points over each cap (`lappedShell` `inside`), and the telson's apex is
 * inside the tail plate.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs dredge` reads the baked
 * map: mirror 0.93; three waists of 22, 24 and 19 %, stern to bow, at
 * x = −19.1, −3.5 and +11.0; forked reach 13 %; five limbs a side, the
 * four legs and the claw to port and the four legs and the boom to
 * starboard, standing 7.5 to 13.6 m clear; the nearest plan a hull of
 * its own navy, which the same command names live. Things the measure
 * asks of the shape, which a later edit can break without any part
 * looking wrong:
 *
 * - **A part 3.6 m thick or more (3 % of the length) is read as body.**
 *   The mandibles are 3.4 m and under, the legs 3.0 m at the hip, the
 *   knees 2.4 m across, the claw's arm 3.2 m and the boom's heel 3.0 m,
 *   so the keel between the jaws reads as open water and each limb as a
 *   limb.
 * - **The reach is counted ahead of the body's nose**, the scoop's lip:
 *   a scoop more than 3.5 m longer breaks the band.
 * - **A notch counts from a tenth of the widest body beam**, 38.25 m on
 *   the map: 3.83 m. The three counted joins are 8.0, 9.0 and 7.0 m
 *   deep. The measure rounds a drawn corner off, so the middle plate's
 *   lip, 47 m across, reads as a bulge of 38.25 m. The tail's join, at
 *   −34.9, is 2.5 m deep against the tail plate's bulge and is not
 *   counted; the law asks three.
 * - **The middle plate's `tuck`.** At 0.66 its join read 4.75 m and
 *   13 %, a pixel over the floor; at 0.6 it reads as above.
 * - **The legs' roots.** Rooted at each plate's middle, where the orbs'
 *   were, the hips stood 5 to 7 m nearer the keel, since a plate is
 *   narrow there, and the stance was 53.5 m across the feet.
 *
 * WHAT MOVED from the orbs, and why:
 *
 * - **The stations.** An orb 21.6 m long lay 6.1 m over the next; a
 *   plate 17.5 m long lies 2 m over it, on the same 15.5 m pitch. The
 *   lips stand within 1.1 m of where the orbs' ridges did, and each
 *   plate's beam and crown at its lip are its orb's.
 * - **The ridge is the lip.** The Dredge's raised ridge was a second orb
 *   across each plate's after edge with a pale line along it; a lapped
 *   plate's after edge stands over the plate astern by itself, and the
 *   pale edge is its own band. `TERGITE_RIDGE` keeps the name for the
 *   hulls not yet redrawn.
 * - **The head** comes out square behind the scoop where an orb's round
 *   end stood, and nearly as wide as its lip: drawn in to the navy's
 *   `tuck` it stood as a neck behind a scoop 38 m across.
 * - **The underside.** An orb was as deep under the axis as it was tall
 *   over it, 18.8 m through at the middle plate. A plate's rims lie on
 *   y = 0 and its belly is 0.85 of its crown, 17.1 m through there.
 * - **The legs.** The hips are 4.4 m astern of the plates' middles, 3.6 m
 *   inside the flank for 1.2 and 0.8 m higher, and the thigh is 9 m out
 *   to its turn for 4.8 and 4 m on to the knee for 2.8, so the knees
 *   stand outboard of the corners. The stance is 60.2 m across the feet
 *   where it was 65.1.
 * - **The claw's shoulder and the boom's** are 1.8 m inside the flank for
 *   1, and the arm runs to the elbow it had. **The boom** lies 0.9 m
 *   further off the keel: its heel, from the new shoulder to the old
 *   pivot, touched the scoop's back corner.
 * - **The spines** are seated on the facet under them (`spineRank` `on`)
 *   where `tergites` typed them 2 m over an orb's crown, and stand a
 *   metre ahead of the plate's middle. The barbs of plates 0 and 4 stand
 *   ahead of the middle where they stood abaft it ("WHAT IT IS").
 * - **The hopper** stands 0.75 m further forward, between its plate's
 *   lip and the lip ahead, on the keel where it stood 3 m to port, and
 *   1.1 m lower: as it stood, it hid the middle plate's port lights from
 *   the home camera. That plate's spine stands 7.6 m off the keel for 5,
 *   outboard of the rim.
 * - **The lights**, below.
 *
 * THE LIGHT. SIG 40 is the fourth band, "sustained glow". The model
 * lights what it lit and nothing else: the gullet, the hopper's throat,
 * and the block's "rows of photophores along every plate edge". The edge
 * ranks keep their rule (`plateEdgePhotophores`): three a plate to
 * starboard on all five, at 0.7, 0.34 and −0.02 of a half-length astern
 * of the plate's middle and 0.58 of the lip's half-beam; and two to port
 * on plates 0, 2 and 4, at 0.52 and 0.16 astern of it and 0.46 of the
 * half-beam. Twenty-one, each a rank of three points 0.58 m square and
 * 0.85 m apart (`pointRank`), each on the skin of one plate, clear of its
 * lip and of the lip ahead; a lamp the rule lands on a lip is moved to
 * the nearest clear station (`lappedShell` `berth`). On the orbs they
 * stood at 0.4, 0 and −0.4 to starboard and ±0.2 to port at 0.72: a
 * plate's fore half is narrow and half under the lip ahead, so both
 * ranks moved aft, onto the flare, port still midway between starboard's.
 * Five marks down the back (`photophores` `rest`), each three points
 * 0.69 m square athwart the keel, one a plate, a metre astern of the
 * plate's middle: 6 m to port on plate 0 and 7.2 m on plate 4, 8 m to
 * starboard on 1 and 3, and 8.5 m to port on the middle plate, outboard
 * of the hopper, where it was 10.7 m.
 *
 * Unpaired, and measured so: `plateEdgePhotophores` refuses a starboard
 * lamp nearer than 1.5 m along the hull to a port one (`apart`), and a
 * point on another's mirror. The jaws, the claw, the boom and the legs
 * carry no light.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 137.2 m²
 * facing up, none hidden and none floating, and the light that shows from
 * above is 99.4 % of what the orbs showed
 * (docs/screenshots/issue-2248/step-1/held.mjs). The bake at E(40) = 7.84
 * read raw E = 33.73 at the maps' 4 px/m and dimmed it ×0.234
 * (`tools/hull-maps/models.mjs`, sig 40). The bow beam starts at the
 * gullet, the mast beam at `photophore_dorsal_4`, the foremost of the
 * lights that tie for highest, and the floods at
 * `photophore_p_21` and `photophore_s_22`
 * (packages/frontend/src/game/hullLampSeats.ts).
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
 * metres and settled on each part as placed. The shell is no ring the
 * measure reads: every plate is fifteen facets from rim to rim, where the
 * rule's share for a half turn is seven (Block 2c records the exception).
 * The telson is fifteen; the claw's hand eleven and its elbow seven by
 * four; the knees and the boom's pivot five by three; the mandibles, the
 * legs, the claw's arm and fingers, the boom and its heel and every
 * spine, barb and tooth five. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull, and the hull's unlit
 * panels read a median edge of 2.35 m over 73, inside the navy's 1 to
 * 3 m.
 *
 * `mandible`, `splayedLimbs`, `claw`'s `knob`, `dredgeBoom`'s `tooth`
 * and `heel` and `scoopBow`'s `gullet.foot` were written for this hull
 * (directorate.mjs, #2027); `clawReach` is the Corvette's (#2026).
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 120;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The five tergites, stern first, as `lappedShell` takes a plate: `[its
 * middle, its half-length, its crown's height at the lip, its half-beam
 * there]`. Five plates of one length on one pitch, each coming out `LAP`
 * ahead of the lip before it. Every plate is 0.4 as tall as it is wide.
 * The head plate closes in a short blunt prow on the scoop's deck, and
 * comes out nearly as wide as its lip: nothing laps it, and a head drawn
 * in to the navy's `tuck` would stand as a neck behind the scoop's back.
 * Plates 3 and 2 come out at 0.6 of their lip's height (`low`), so the
 * two forward joins step as deep as the after ones.
 */
const PITCH = 15.5;
const PLATE = 8.75;
/** The scoop's lip, the body's nose: the reach is counted ahead of it. */
const NOSE = 43.5;
/** The head plate's middle. */
const HEAD = NOSE - 22.25;
const SEGMENTS = [15.5, 21, 23.5, 21.5, 18.5].map((sz, i) => [
  HEAD - PITCH * (4 - i),
  PLATE,
  0.4 * sz,
  sz,
  i === 4
    ? { nose: 0.3, tuck: 0.92, low: 0.9 }
    : i === 3
      ? { low: 0.6 }
      : i === 2
        ? { tuck: 0.6, spur: 0.15, low: 0.6 }
        : {},
]);

const SHELL = directorate.lappedShell({ segments: SEGMENTS, belly: 0.85, cut });
/** The shell's height over a plan point, the plate that shows on the keel at a station, and the outermost shell at a height. */
const { crown, rim, flank } = SHELL;

const { violet, black, horn, steel } = directorate.hullSkins();
const gullet = directorate.ink.gulletGlow();
const LIGHT = directorate.pointRank({ size: 1.3, pitch: 0.85, shell: SHELL });
const DORSAL = directorate.pointRank({ size: 1.1, depth: 2.2 });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

/** Where a plate's spine and its barb stand, metres ahead of its middle. */
const SPINE = { at: 1, barb: [2.4, -3.5] };

const root = new THREE.Group();
root.name = 'directorate_dredge';

// The body: five lapped plates, alternating violet and black from the
// stern, each trailing a pale lip over the plate astern.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// A spine off each plate, raked forward: starboard 5 m off the keel on the
// even plates, port 6 m on the odd, two constant offsets and not a fraction
// of the beam (#630 F5).
const LEAN = [Math.sin(0.3), Math.cos(0.3), 0];
directorate.spineRank(root, {
  name: 'tergite_spine',
  on: SHELL.rest,
  spines: SEGMENTS.map(([x], i) => {
    // The middle plate's stands outboard of the hopper's rim.
    const z = i % 2 ? -6 : i === 2 ? 7.6 : 5;
    return [i, black, 1.1, i % 2 ? 9 : 6.5, [x + SPINE.at, crown(x + SPINE.at, z), z], LEAN];
  }),
});

// The stern is a transom, not a point: the telson's base ring is the stern
// and its apex is buried forward in the last plate, and the two tail spines
// are the same way round — base aft, point forward and inboard.
directorate.telson(root, { violet: black, black }, {
  tip: STERN,
  r: 4.5,
  length: 12.5,
  cut,
  tailSpines: { x: SEGMENTS[0][0] - 8.25, y: 1.8, z: 8, r: 1.1, length: 8, splay: 0.35 },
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
const SCOOP = { back: NOSE - 22.2, corner: NOSE - 7.7, nose: NOSE - 0.9 };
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
const SHOULDER = { x: NOSE - 28, y: 0.5, sink: 1.8 };
SHOULDER.z = flank(SHOULDER.x, SHOULDER.y) - SHOULDER.sink;
/** The claw's elbow, in plan: the arm runs to it from wherever the flank puts the shoulder. */
const ELBOW = [NOSE - 20.7, 24.4];
const CLAW = directorate.clawReach('p', {
  shoulder: [SHOULDER.x, SHOULDER.y, SHOULDER.z],
  arm: {
    r: [1.6, 1.5],
    length: Math.hypot(ELBOW[0] - SHOULDER.x, ELBOW[1] - SHOULDER.z),
    splay: Math.atan2(ELBOW[1] - SHOULDER.z, ELBOW[0] - SHOULDER.x),
  },
  hand: { r: [2, 3.6], length: 13, bend: 0.3 },
  fixed: { r: 1.85, to: NOSE - 1.5 },
  dactyl: { r: 1.55, length: 6, close: -0.15 },
});
directorate.claw(
  root,
  { steel: violet, black, tip: horn },
  { side: 'p', ...CLAW, knob: { r: 2.1 }, cut }
);

const BOOM = { length: 18, z: 24.4 };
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

// Four walking legs a side, a pair to each plate astern of the head, rooted
// where the plate has flared (`LEG.at`), planted and splayed: out from under the rim, up to a knee
// standing clear of the shell, down to a foot under the keel. The ranks
// fan, the hind pair raked astern and the fore pair ahead (`splayedLimbs`).
const RAKE = [-0.45, -0.15, 0.15, 0.45];
/** A leg's hip: how far ahead of its plate's middle, how far under the rims and how far inside the flank. */
const LEG = { at: -4.4, hip: { y: -2.2, sink: 3.6 } };
directorate.splayedLimbs(root, { steel: black, black }, {
  limbs: SEGMENTS.slice(0, 4).map(([x], i) => ({ x: x + LEG.at, rake: RAKE[i] })),
  rim: flank,
  hip: LEG.hip,
  turn: { out: 9, rise: 0.8 },
  knee: { out: 4, rise: 6.4, r: 1.45 },
  foot: { out: 3.8, drop: 17 },
  r: [1.5, 1.45, 1.3, 0.2],
  cut,
});

// The hopper amidships, lit around its throat: let into the middle plate's
// back on the keel, between that plate's own lip and the lip ahead, low
// enough that the plate's port lights show past it from the home camera.
directorate.hopper(root, { black, steel, gullet }, {
  x: SEGMENTS[2][0] - 1.4,
  y: 6.4,
  z: 0,
  w: 9.5,
  h: 5,
  d: 11,
});

// The panel pass's spines (#919): a second, smaller spine outboard of the
// first on four plates, abaft it to port and ahead of it to starboard — not
// the third, where the hopper stands —
// three stepped along the claw's arm, at 0.35, 0.55 and 0.75 of it, as the
// boom's teeth are stepped along the boom, and five teeth on the scoop's lip
// raked forward over the mouth,
// no two the same length. Black and five-sided, each seated on the plate,
// arm or lip it grows from (`spineRank`; kit.mjs `seat`).
directorate.spineRank(root, {
  name: 'tergite_barb',
  on: SHELL.rest,
  spines: [0, 1, 3, 4].map((i) => {
    const [x] = SEGMENTS[i];
    const z = (i % 2 ? -1 : 1) * 8;
    const at = x + SPINE.barb[i % 2];
    return [i, black, 0.8, i % 2 ? 6.3 : 4.5, [at, crown(at, z), z], LEAN];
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
// points on its own plate's skin (`plateEdgePhotophores` on a lapped shell,
// which moves a lamp the rule lands on a lip to the nearest clear station).
// Port stands nearer the keel, at 0.46 of the half-beam, where the plate is
// flatter and the hopper does not stand between a lamp and the home camera.
directorate.plateEdgePhotophores(root, crimson, {
  starboard: { count: 3, start: -0.7, pitch: 0.36 },
  port: { count: 2, start: -0.52, pitch: 0.36, every: 2, z: 0.46 },
  y: 0.72,
  z: 0.58,
  points: LIGHT,
  apart: 1.5,
});

// Five marks down the spine, one a plate, side alternating with the tergite
// spines they sit between, each seated on the plate under its station
// (#894). The middle plate's stands outboard of the hopper's rim.
// `photophores` refuses a mirrored pair, so this rank cannot quietly become
// symmetrical.
directorate.photophores(root, crimson, {
  spots: SEGMENTS.map(([x, , sy], i) => [
    `photophore_dorsal_${i}`,
    x - 1,
    sy,
    [-6, 8, -8.5, 8, -7.2][i],
  ]),
  points: DORSAL,
  rest: SHELL.rest,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'dredge-directorate.glb');
