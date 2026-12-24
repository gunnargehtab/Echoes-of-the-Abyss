/**
 * The Gantry — the Consortium's carrier, 140 m (docs/units.md, "The
 * carriers"; UNIT — Gantry in docs/asset-prompts-3d.md, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The loud deck, 140 m — a yard's gantry crane with a drive under it, the
 * Slipway's line carried to sea, and no gun at all: its slip builds two
 * Sparks and launches them out of its stern … (SIG 52 idle, 66 cruise, +35
 * at every launch; no weapon; HYD 45). One riveted box pressure hull, the
 * drive, its chines chamfered, the forward ninth drawn in to a blunt bow
 * face half the beam wide, the stern cut square. Bolted down each flank
 * over the after three fifths and run out to the stern, its after face the
 * stern's own, a shop gallery … Between the two shops, on the crown and
 * inside the hull's own beam, runs the slip, open at the stern … A sail
 * stands on the crown at its head … The two berths lie on the slip in
 * tandem, both bow-aft to the mouth … Over the slip, parked between the
 * berths and the tallest thing on the hull, the gantry … Two shrouded
 * screws abreast under the stern abaft a heavy skeg, a rudder abaft each,
 * all inside the hull's length."
 *
 * Built, not ported (#2030, off #2023; first built in #840). Until then
 * this file drew a box hull with a yard deck laid across its after three
 * quarters and carried out past both flanks, two halls and a bridge house
 * standing on it: a weather deck with houses, which the law's first rule
 * reads as a surface ship, and the measure read its plan over the fill
 * band. It is one pressure hull with a shop bolted down each flank by the
 * owner's answers of 9 December 2026; the nouns are the old file's, every
 * number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists
 * them. Built with the slip empty: both berths bare, the gate shut, the
 * gantry parked between the berths. Metre-true at 140 m along +X with no
 * root scale, the hull axis at y = 0: the bow band's face is the bow at
 * +70 and the shops' after faces the stern at −70, the bed and the rudders
 * ending with them and the pressure hull's stern band 0.05 m inside,
 * 36.0 m across the shops' faces, and 42.8 m from the skeg's foot to the
 * worklight on the girder. 360 parts, 5,496 triangles, seven materials:
 * `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`, `amber_flood`,
 * `amber_vent` and `amber_lamp`. No accent is named: the hull, the shops
 * and the gantry's frame are drawn to both sides, port at −z (#642). What
 * differs side to side is inside the outline: the bay plates, the
 * patches, the crew hatch and the cab.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the yard, `shop_gallery_s` and `_p` under `shop_roof_s` and `_p`
 * (`flankSlabs`, twice). Measured off the model:
 *
 * - Each shop is one grey body from x = −70 to +14, 84 m, three fifths of
 *   the length, from the hull's axis to 15.4 m over it; its roof plate
 *   lies on it to 16.0 m, 9 m over the crown.
 * - Its outboard face is 18 m off the keel: 6 m off the hull's flank and
 *   5.7 m clear of the widest ring beside it, a frame 12.3 m off the keel.
 *   The script refuses a build under 4 off the frames, and one whose
 *   shops do not stand on the vertical flank.
 * - The forward outboard corner is chamfered 3 m at 45°, so the face is
 *   81 m long, from x = −70 to +11; the after end is square and is the
 *   stern, 0.05 m abaft the hull's stern band.
 * - Seven bays are let 0.5 m into each face, 9.8 m long, between eight
 *   pilasters 1.55 m wide at 11.35 m. The roof plate is cut to the body's
 *   outline with no bays, so the plan's edge is the roof's and the bays
 *   do not show in it. Nothing in a bay stands outboard of the face.
 * - Inboard each shop's body is 1 m inside the flank and its roof 0.3 m
 *   past its inner wall, 10.7 m off the keel. The slip's bed ends 6.5 m
 *   off the keel, so 4.2 m of the hull shows from above between the bed
 *   and each roof: 0.1 m of the crown's flat and the shoulder below it.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The bow**: `bow_plate`, a grey plate 10 m by 4.4 m let 0.2 m into
 *   the hull's bow face, its own face at +69.9, with `bow_band`, a hazard
 *   band 11 m long and 1 m high, across it: let 0.4 m into the plate and
 *   0.1 m proud of it, its face the bow at +70. Nothing stands ahead of
 *   the band.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): one black box 24 m in beam and 14 m deep from
 *   x = −69.4 to +53.6, its four chines chamfered, so that in section it
 *   is a flat 13.2 m wide on the crown, a shoulder falling 3.85 m in
 *   5.4 m to a vertical flank 6.3 m high, and the same below. The bow, in
 *   oxide plate, draws in over 16 m to a face 12 m by 7 m; the stern is
 *   cut square, closed by a band of the same plate 0.55 m long, to
 *   x = −69.95. The shops, the bed and the rudders end 0.05 m abaft it,
 *   so none has a face in the band's own plane. Eight oxide frames 0.9 m
 *   wide stand 0.3 m proud, at x = −57.9, −35.2, −12.5, +10.2, +21.6,
 *   +32.9, +44.3 and +52.9: under every other pilaster, on at the
 *   pilasters' pitch ahead of the shops, and one at the forward end of
 *   the parallel body.
 * - **The crown ahead of the sail**: `hatch_coaming`, an oxide coaming 9 m
 *   square at x = +38.6 with a grey cover 8 m square on it, between two
 *   frames; `crew_hatch`, a dogged hatch 2.6 m across at x = +48.6, 3 m to
 *   port; two patches and four seams on the flat and a patch on the
 *   cover; a hazard stencil on each bow shoulder and `bow_lamp` on the
 *   bow's crown at x = +64.
 * - **The sail** (`sail`): 13 m long and 6 m wide from x = +12.5 to +25.5,
 *   its grey wall 12.7 m from a foot let 0.2 m into the crown, its two
 *   fore corners chamfered 1.6 m, under a black cap whose top is 20.0 m
 *   over the axis; a plane a side, 3.6 m in chord, reaching 6.0 m off the
 *   keel. Its after wall is the head of the slip: the bed ends 0.3 m
 *   inside it and the floor 0.1 m.
 * - **The shops**, above. On each: six plates of older stock, 8.4 m by
 *   8.6 m, in six of its seven bays, black and oxide, the bare bay the
 *   fifth from aft to starboard and the fourth to port; three rivets low
 *   in every bay; two patches on its inner wall over the slip. Under each,
 *   eight knees (`deckKnees`, `shop_knee_*`), one under every pilaster:
 *   an oxide strut 0.9 m square and 9.4 m long, an edge down. It starts on
 *   the hull's lower shoulder 5.2 m under the axis and 9 m off the keel
 *   and lies up it to the lower chine, two fifths of its length, its axis
 *   0.1 m inside the plate and its lower edge 0.5 m proud; from the chine
 *   it crosses open water up and out to 0.3 m inside the shop's foot,
 *   16.6 m off the keel.
 * - **Each roof**, from the slip outboard: `hazard_stripe_*`, 81 m of
 *   hazard paint 0.6 m wide along the inner eave; six `roof_vent_*`,
 *   0.9 m square, at the pilasters' stations clear of the plenum;
 *   `shop_ridge_*`, an oxide ridge 50 m long and 1.6 m wide from x = −41
 *   to +9, 13.6 m off the keel; `crane_rail_*`, an oxide rail 80.4 m long
 *   and 1.2 m wide, let 0.05 m into the roof 16.7 m off the keel, from
 *   x = −69.7 to +10.7; twenty-one rivets down the outer eave; two
 *   patches, no two alike.
 * - **The engine rooms' exhaust** (`exhaustLouvres`, `stack`): on each
 *   roof aft a black plenum 12 m by 3.6 m and 1.2 m high from x = −59 to
 *   −47, let 0.1 m into the roof on the ridge's line; three slats 7 m
 *   long on its forward end between two oxide cheeks, each let 0.1 m into
 *   its top and 0.1 m inside its sides, the forward one 0.1 m inside its
 *   forward end; and on its after end, let 0.3 m into it, a black stack
 *   6 m tall with a hazard band and a lit throat collar, the collar's top
 *   23.0 m over the axis.
 * - **The slip** (kit.mjs `slipwayBed`, in the `yard` frame):
 *   `foundation_slab`, the bed, a grey plate 13 m wide and 1.2 m thick on
 *   the crown's flat from the stern to the sail, let 0.3 m into the
 *   crown, its forward corners chamfered; twenty rivets down each edge.
 *   On it `slip_floor`, oxide plate 11.8 m wide, its top 8.3 m over the
 *   axis, from x = −69.9 to +12.6; `line_light_s` and `_p`, 78 m by 0.6 m,
 *   along the floor's edges 5.45 m off the keel, from x = −67.65 to
 *   +10.35.
 * - **The berths** (`craftBerth`, cut to `sparkPlan`): the head berth
 *   centred on x = 0 and the launch berth on x = −43.8, both bow-aft. The
 *   outlines their rims are painted round are 22 m apart, and the paint
 *   leaves 20.9 m of bare slip between them, from x = −32.34 to −11.44.
 *   The launch berth's ways run 15.4 m on past its bow end to the forward
 *   face of `launch_sill`, a lit bar 1.2 m by 10 m at x = −66.2, inboard
 *   of the line lights.
 * - **The gate** (`launchGate`): a grey plate 11.4 m wide, 6 m tall and
 *   0.8 m thick standing on the floor at x = −68.6, a hazard stripe along
 *   its head; the hinge rail and three knuckles along its foot on the
 *   outboard face, the knuckles ending 0.18 m inside the stern; two
 *   dogging wheels let into its inboard face, each round a hub.
 * - **The gantry** (kit.mjs `slipwayGantry`, in the `gantry_0` frame),
 *   parked at x = −21.9, midway between the berths: a bogie 9.5 m long on
 *   each rail, let 0.05 m onto it; an A-frame on each bogie, two posts
 *   1.5 m square from 4 m either side of the station at the bogie's top
 *   to 1.2 m either side under the girder, a tie across them halfway up;
 *   `gantry_beam`, a box girder 3.6 m by 3.4 m and 36 m long, flush with
 *   the shops' faces, its underside 26.0 m over the axis: 10 m over the
 *   roofs and 9.2 m over the ridges it crosses, and 3 m higher than the
 *   stacks' throats, which stand 32 m abaft it;
 *   `gantry_worklight`, a strip 34 m long, 0.9 m wide and 0.4 m high
 *   seated on the forward edge of its top, its foot the girder's top at
 *   29.4 m over the axis and its own top at 29.8;
 *   the trolley on the keel line, let 0.1 m into its underside, and the
 *   fall from it to `spreader_beam`, the lifting beam, 5.3 m over the
 *   floor: a bar with a cross-head at each end, the two 13.6 m apart as
 *   the Spark's corner posts are, a hook under each corner. `crane_cab`
 *   stands against the girder's after face at its starboard end, 0.1 m
 *   into it, its top 1.2 m up the face and its floor 1.4 m under the
 *   girder, centred 13.5 m off the keel over the starboard roof; two
 *   ports 0.5 m proud of its inboard face.
 * - **The skeg and the screws** (`skegScrews`): `skeg`, an oxide block
 *   16.2 m long and 11.2 m wide from x = −64.2 to −48, its top 0.5 m
 *   inside the hull's keel flat and its foot 6 m under it. Two shrouds
 *   5.9 m across stand 1.1 m abaft its after face, 4.2 m either side of
 *   the keel, each ring's crown let 0.05 m into the keel flat; the
 *   builder refuses a ring that is not. Each hub is 4 m long and runs 1 m
 *   into the block; three blades pass through it, each a diameter 5.2 m
 *   long. `rudder_0` and `rudder_1`, two grey plates 2.2 m long, hang
 *   from 0.6 m inside the keel flat abaft the screws and end at the
 *   stern. All of it is under the hull and none of it shows from above.
 * - **The patchwork ahead of the shops**: two plates on each bare flank
 *   over a rivet row, two on each shoulder inboard of a rivet row, grey
 *   and oxide on black, no two alike port and starboard. Abreast the
 *   slip, three plates on each shoulder between the bed and the shop. No
 *   plate lies under a lamp, and none lies across a frame.
 *
 * LIGHT (gate 3, the bake's SIG 52 from tools/hull-maps/models.mjs):
 * "Sustained glow at rest — the line lights down both edges of the slip,
 * the girder's worklight, the launch sill and the engine-room louvres …
 * with the stack throats, the sail's ports and the cab's ports for the
 * eye that gets closer, and one mark at the bow" is twenty-one lamps, and
 * it is all the light: the under-way clause brightens these same lamps
 * and names none of its own, so nothing is clad in `amber_lamp_unlit`
 * (docs/models-plan.md §3.2 rules 1–2), and the gate's flood is a launch
 * transient and not a lamp (rule 3). In the flood finish, the two line
 * lights at 37.1 m² each and the sill at 12.5; in the lamp finish, the
 * worklight at 34.0, six sail ports at 1.0, three boxed out of each wall
 * under the cap, which is flush with the walls so their tops show, two
 * cab ports at 0.5 and the bow lamp at 3.75; in the vent finish, six
 * louvre slats at 5.25 and the two stack throats at 4.0. The export's
 * audit counts 171.0 m² facing up, 86.8 of flood, 44.8 of lamp and 39.5
 * of vent, no lamp hidden and none floating. The girder covers 3.6 m of
 * each line light and neither berth. The bake read raw E 38.60 and
 * calibrated it to 18.47 against a target of 18.46, a gain of ×0.477.
 * Under way `applyLiveGlow` scales the same lamps by E(66) / E(52), e.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs gantry` read the baked
 * map on 9 December 2026: mirror 1.00; fill 0.85; no waist; no forked
 * reach; no limb; its nearest plan a Consortium hull, and no Consortium
 * kind over 0.85. The figures against other hulls are not quoted here:
 * they move when those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The shrouds' rings are
 * eight; the stacks, their bands and throats, the hatch, the gate's hinge,
 * knuckles, wheels and hubs and the screws' hubs are six. The gantry's
 * fall is the kit's four-sided cable, the navy's one section.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **A box 14 m deep, its crown flat 0.55 of the beam.** The block gives
 *   the plan. The section is `chinedHull`'s own with a wider flat than
 *   the navy's default, since the slip's bed lies on it; the script
 *   refuses a bed wider than the flat.
 * - **The shops stand on the flank from the hull's axis up**, so half the
 *   hull's depth shows under them from the beam, with the knees, and a
 *   shop reads as bolted to a hull rather than as the hull's own side.
 * - **A shop is `flankSlabs`, the Freighter's hold gallery, and no longer
 *   `slipwayHall`.** The hall is a box with pilasters through it, proud of
 *   both walls; a gallery's forward corner is chamfered and nothing may
 *   stand outboard of its face. The Slipway's family is in the slip and
 *   the crane, which are its own builders at a hull's numbers.
 * - **Pilasters are what is left between bays.** A pilaster proud of the
 *   face would widen the plan's rectangle, as the Freighter's hinge rails
 *   did; the bays are let in and the roof covers them.
 * - **The hull's shoulder shows between the slip and each shop.** A shop
 *   as wide as the shoulder would roof the hull over from flank to slip,
 *   which is the yard deck again.
 * - **The louvres stand on a plenum and the stack on its after end.**
 *   Slats on a roof read as paint on it from the conn camera (#1956, the
 *   Caisson); the plenum is what the engine room exhausts through, and
 *   one box carries both.
 * - **The louvres are in the vent, and the line lights in the flood.** The
 *   Slipway lights its line in the flood and so does this; the line is
 *   this hull's brightest thing, so the louvres and the throats are
 *   banked down to the vent.
 * - **The slip is the Slipway's, by construction.** The bed, the floor,
 *   the line lights and the sill are kit.mjs `slipwayBed` and the gantry
 *   kit.mjs `slipwayGantry`; the bed is `foundation_slab` because that is
 *   the builder's word. The Slipway's crosses and keel blocks are passed
 *   as none: the crosses would double the slip's light and the blocks are
 *   the berths' job.
 * - **The slip is built empty.** A craft aboard is counted and not drawn
 *   (docs/systems-combat.md §15), so each berth shows the craft's plan:
 *   the rim round the Spark's outline, the two ways at its skids' beam,
 *   four chocks outboard of its corner posts, a stop at its stern.
 *   hulls/spark.mjs builds to the same `sparkPlan`: a Spark set on the
 *   ways has its axis 11.8 m over the hull's and its highest part 0.2 m
 *   under the shops' roofs.
 * - **Both berths face aft**, since the mouth is the way out; the launch
 *   berth is the one whose ways run on to the sill.
 * - **The gantry is parked between the berths**, so from straight above
 *   the girder covers neither. Its leg is an A-frame (`craneLeg`) where
 *   the Slipway stands one column, and it rides the shops' roofs, so the
 *   frame spans the whole beam and nothing hangs past the shops' faces.
 * - **The cab stands against the girder's after face**, beside it from
 *   above and not under it, and inside the beam.
 * - **The sail is the head gate.** The Slipway closes the head of its
 *   slip with two pylons and a lintel; a lintel here would be a second
 *   bar across the slip, read as a second crane. The old file's bridge
 *   house and its ports are the sail and its ports.
 * - **The screws stand abaft the skeg and not either side of it.** A hub
 *   holds a screw, and `skegScrews` runs each hub into the block's after
 *   face; a screw beside the block would have a hub that reaches nothing.
 *   The old file's were tunnels notched into the stern.
 * - **Value.** The shell is black, the oldest plate; oxide is the bow,
 *   the stern band, the frames, the knees, the skeg, the slip's floor,
 *   the ridges and the rails; grey, the newest, is the shops, the bed,
 *   the sail and the gantry. From above the two roofs and the bed are
 *   three grey bars on black, a step apart on the chart's value scale.
 * - **A 0.05 m lip at the stern.** The block cuts the stern square and
 *   makes the shops' after faces the stern; it does not say where the
 *   hull's own plate ends. Two faces in one plane in two materials
 *   flicker (#2030 review), so the hull's stern band ends at x = −69.95
 *   and the shops, the bed and the rudders at −70, 0.05 m abaft it: the
 *   stern is closed and square, and nothing is past 140 m. For the same
 *   reason the worklight is seated on the girder's top rather than let
 *   into it: its forward face stands over the girder's and shares only
 *   an edge with it.
 * - **Four amber marks at the bow, one of them lit.** `bow_band` and the
 *   two stencils are hazard paint, the navy's asset number (Block 2);
 *   only `bow_lamp` is lit, the navigation mark the glow table's floor
 *   row licenses at every band.
 * - **No hydrophone and no stern vents.** "HYD 45 — plate and a crane, not
 *   sensors" (docs/units.md): nothing on the hull listens, and the
 *   engines vent off the roofs, where the chart reads them.
 * - **Not carried:** the old file's yard deck, its two halls, the bridge
 *   house, the ballast blisters, the prop tunnels and the rubbing
 *   strakes. The deck's knees are the shops' now.
 *
 * Every part comes from `factions/bathyarch.mjs` or kit.mjs. `sparkPlan`,
 * `deckKnees`, `craneRails`, `craneLeg`, `craneBogie`, `liftingBeam`,
 * `craneCab`, `craftBerth` and `launchGate` were written for this hull
 * there in #840 and are still its own; #2030 added a `name` to
 * `deckKnees` and nothing else. Coordinate tables below are laid out as
 * tables on purpose; `tools/**\/*.mjs` is outside the repo's Prettier
 * scope (package.json) precisely so they can be.
 */
import { THREE, bothSides, group, slipwayBed, slipwayGantry, exportGlb, metreTrue } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the bow band's face at +70, the shops' after faces at −70. */
const L = 140;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const flood = bathyarch.ink.amberFlood();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_gantry';

// The shops' outboard face, which every pilaster below is set out from.
const GALLERY = { x: [STERN, 14], z: [11, 18], chamfer: 3 };
const PILASTER = { w: 1.55, pitch: 11.35, count: 8 };
const pilasterAt = (i) => GALLERY.x[0] + PILASTER.w / 2 + i * PILASTER.pitch;
const BAYS = Array.from({ length: PILASTER.count - 1 }, (_, i) => [
  GALLERY.x[0] + PILASTER.w + i * PILASTER.pitch,
  GALLERY.x[0] + (i + 1) * PILASTER.pitch,
]);

// One box pressure hull, the drive, its four chines chamfered: the forward
// 16 m drawn in to a bow face half the beam wide, the stern cut square, a
// band of older plate closing it 0.05 m inside the stern. Its crown flat is 0.55 of the beam, since
// the slip's bed lies on it. Eight frames in older plate: one under every
// other pilaster of the shops, three on at the pilasters' pitch ahead of
// them, and one at the forward end of the parallel body. None stands at the
// stern, where the rudders hang from the keel flat.
const HALF = [12, 7];
// The bow keeps the section's own aspect, so every facet of it is flat:
// kit.mjs `sweep` cuts a twisted quad on one diagonal, port and starboard
// unalike (the Tender's header).
const ASPECT = HALF[1] / HALF[0];
const PLATE = 0.4;
// The bow plate stops BAND short of the bow and the stern band LIP short of
// the stern, so the hazard band stands proud of the plate and the shops,
// the bed and the rudders proud of the stern band: two faces in one plane
// in two materials flicker (#2030 review).
const BAND = 0.1;
const LIP = 0.05;
const HEAD = { length: 16, half: [6, 6 * ASPECT] };
const TAIL = { length: 0.6 - LIP, half: HALF };
const HULL = { x: [STERN + 0.6, BOW - PLATE - HEAD.length] };
const FRAME = {
  x: [pilasterAt(1), pilasterAt(3), pilasterAt(5), pilasterAt(7), pilasterAt(8), pilasterAt(9), pilasterAt(10), 52.9],
  w: 0.9,
  proud: 0.3,
};
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  ...HULL,
  half: HALF,
  flat: 0.55,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;
const FACE = HULL.x[1] + HEAD.length;
bathyarch.bowPlate(root, { grey, amber }, {
  face: hull.bow,
  plate: { at: [FACE + (PLATE - BAND - 0.2) / 2, 0, 0], size: [PLATE - BAND + 0.2, 4.4, 10] },
  band: { at: [BOW - 0.25, 1.3, 0], size: [0.5, 1.0, 11] },
});

// THE SHOP GALLERIES (the header): one a side over the after three fifths,
// run out to the stern, the forward outboard corner chamfered.
// Each is a body from the hull's axis, on the vertical flank, to above the
// crown, its outboard face let back in seven bays between eight pilasters,
// and a roof plate on it to the same outline, which covers the bays from
// above. The law's 4 m is measured off the widest ring beside a gallery, a
// frame.
const SHOP = { foot: 0, top: 15.4 };
const ROOF = { y: [SHOP.top - 0.2, SHOP.top + 0.6], over: 0.3 };
const shop = bathyarch.flankSlabs(root, grey, {
  name: 'shop_gallery',
  x: GALLERY.x,
  z: GALLERY.z,
  y: [SHOP.foot, SHOP.top],
  chamfer: { fore: GALLERY.chamfer },
  beside: RING,
  pockets: { depth: 0.5, spans: BAYS },
});
if (shop.clear < 4) throw new Error(`gantry: the shops stand ${shop.clear} m clear of the frames`);
if (GALLERY.z[0] >= FLANK || SHOP.foot >= hull.sheer) throw new Error('gantry: the shops do not stand on the flank');
bathyarch.flankSlabs(root, grey, {
  name: 'shop_roof',
  x: GALLERY.x,
  z: [GALLERY.z[0] - ROOF.over, GALLERY.z[1]],
  y: ROOF.y,
  chamfer: { fore: GALLERY.chamfer },
  beside: RING,
});
const EAVE = ROOF.y[1];

// The knees each shop stands on, one under every pilaster: a strut laid up
// the hull's lower shoulder, its axis in the plate as far as the lower
// chine, then up and out to the shop's foot inside its outboard face.
const KNEE = { foot: { y: -5.2, z: 9.0 }, head: { y: SHOP.foot + 0.3, z: GALLERY.z[1] - 1.4 }, t: 0.9 };
bathyarch.deckKnees(root, rust, { name: 'shop_knee', x: Array.from({ length: PILASTER.count }, (_, i) => pilasterAt(i)), ...KNEE });

// The shops' walls, in value: a plate of older stock in each bay but one a
// side, over three rivets, no two bays alike port and starboard; two patches
// on each inner wall, over the slip.
const bayAt = (i) => (BAYS[i][0] + BAYS[i][1]) / 2;
const BAY_PLATES = {
  s: ['black', 'black', 'rust', 'black', null, 'black', 'rust'],
  p: ['rust', 'rust', 'black', null, 'black', 'rust', 'black'],
};
bothSides((side, sgn) => {
  bathyarch.beamPlates(root, { black, rust }, {
    on: `shop_gallery_${side}`,
    t: 0.3,
    plates: BAY_PLATES[side].flatMap((finish, i) => (finish ? [[`bay_plate_${side}${i}`, finish, [8.4, 8.6], [bayAt(i), 9.4], sgn]] : [])),
  });
  bathyarch.beamPlates(root, { black }, {
    on: `shop_gallery_${side}`,
    t: 0.3,
    plates: BAYS.flatMap((_, i) => [-3, 0, 3].map((dx, k) => [`bay_rivet_${side}${i}_${k}`, 'black', [0.7, 0.7], [bayAt(i) + dx, 2.4], sgn])),
  });
});
const INNER = GALLERY.z[0] - 0.05;
bathyarch.repairPatches(root, bathyarch.inFrame, { black, rust }, {
  patches: [
    ['wall_patch_s0', 'rust', [9, 3.6, 0.3], [-52, 11.4, INNER]],
    ['wall_patch_s1', 'black', [6, 3, 0.3], [-8, 10.8, INNER]],
    ['wall_patch_p0', 'black', [7, 3.2, 0.3], [-33, 11.2, -INNER]],
    ['wall_patch_p1', 'rust', [8, 3.4, 0.3], [3, 11, -INNER]],
  ],
});

// Each shop's roof, from the slip outboard: the hazard stripe along the
// inner eave, a vent at each pilaster's station clear of the plenum, the
// ridge down the middle forward of the engine room, the rail the gantry
// rides along the outer eave, and a rivet row outboard of the rail. Two
// patches a roof, no two alike and none under the parked gantry.
const RIDGE_Z = 13.6;
const PLENUM = { x: [-59, -47], h: 1.2, w: 3.6, sink: 0.1 };
const VENTS = Array.from({ length: PILASTER.count }, (_, i) => pilasterAt(i)).filter((x) => x < PLENUM.x[0] - 1 || x > PLENUM.x[1] + 1);
const RAIL = { z: 16.7, h: 0.8, sink: 0.05, x: [GALLERY.x[0] + 0.3, 10.7] };
const RAIL_TOP = EAVE - RAIL.sink + RAIL.h;
const EAVE_RIVETS = Array.from({ length: 21 }, (_, i) => -67.4 + i * 3.8);
const ROOF_PATCHES = {
  s: [['rust', [7, 3], [-64.8, 13.4]], ['black', [8, 1.4], [-34, 15.25]]],
  p: [['black', [6, 2.6], [-64.6, 13.8]], ['rust', [9, 1.4], [2, 15.25]]],
};
bothSides((side, sgn) => {
  const on = `shop_roof_${side}`;
  bathyarch.plateSeams(root, amber, { on, name: `hazard_stripe_${side}`, stations: [-28.5], z: sgn * 11.2, length: 81, w: 0.6, h: 0.2, along: true });
  bathyarch.plateSeams(root, rust, { on, name: `shop_ridge_${side}`, stations: [-16], z: sgn * RIDGE_Z, length: 50, w: 1.6, h: 0.8, along: true });
  bathyarch.deckRivets(root, rust, { on, name: 'roof_vent', size: [0.9, 1.0, 0.9], rows: [{ tag: side, z: sgn * 12.15, stations: VENTS }] });
  bathyarch.deckRivets(root, black, { on, name: 'eave_rivet', size: [0.5, 0.3, 0.5], rows: [{ tag: side, z: sgn * 17.65, stations: EAVE_RIVETS }] });
  bathyarch.deckPlates(root, { rust, black }, {
    on,
    t: 0.25,
    plates: ROOF_PATCHES[side].map(([finish, size, [x, z]], i) => [`roof_patch_${side}${i}`, finish, size, [x, sgn * z]]),
  });
});
bathyarch.craneRails(root, rust, {
  x: (RAIL.x[0] + RAIL.x[1]) / 2,
  y: RAIL_TOP - RAIL.h / 2,
  z: RAIL.z,
  size: [RAIL.x[1] - RAIL.x[0], RAIL.h, 1.2],
});

// "One banded stack and a rank of louvres on a plenum over its engine room
// aft": the plenum on each roof aft, three slats on it between two cheeks,
// and the stack let into its after end, banded, its throat a lit collar.
// The cheeks are let 0.1 m into the plenum's top and stand 0.1 m inside its
// forward end and its sides, so no face of one lies in a face of the other.
const PLENUM_TOP = EAVE - PLENUM.sink + PLENUM.h;
const SLATS = { x: -51, length: 7 };
bathyarch.exhaustLouvres(root, { black, flood: vent, rust }, {
  x: SLATS.x, y: PLENUM_TOP + 0.2, z: RIDGE_Z, length: SLATS.length,
  well: { x: (PLENUM.x[0] + PLENUM.x[1]) / 2, y: PLENUM_TOP - PLENUM.h / 2, size: [PLENUM.x[1] - PLENUM.x[0], PLENUM.h, PLENUM.w] },
  slats: { count: 3, pitch: 1, slat: 0.8, tilt: 0.5, t: 0.15 },
  cheeks: { y: PLENUM_TOP + 0.25, size: [0.4, 0.7, PLENUM.w - 0.2] },
});
const STACK = { x: -56.6, r: 1.3, rTop: 1.1, height: 6, sink: 0.3 };
const STACK_TOP = PLENUM_TOP - STACK.sink + STACK.height;
bothSides((side, sgn) => {
  bathyarch.stack(root, black, { name: `stack_${side}`, at: [STACK.x, STACK_TOP - STACK.height / 2, sgn * RIDGE_Z], r: STACK.r, rTop: STACK.rTop, height: STACK.height, cut });
  bathyarch.stackBand(root, amber, { name: `stack_band_${side}`, at: [STACK.x, STACK_TOP - 1.9, sgn * RIDGE_Z], r: 1.4, h: 0.6, cut });
  bathyarch.stackBand(root, vent, { name: `stack_throat_${side}`, at: [STACK.x, STACK_TOP, sgn * RIDGE_Z], r: 1.2, h: 0.4, cut });
});

// THE SLIP, on the crown between the shops and inside the hull's own beam:
// the Slipway's bed at a hull's numbers, in a frame at the slip's station.
// The bed, a plate on the crown's flat from the sail to the stern; the
// floor of older plate down it; a line light along each edge of the floor;
// the two berths, empty, cut to the Spark, both bow-aft to the mouth, the
// after one's ways run on to the sill; and the lit launch sill inboard of
// the gate.
const SAIL = { x: [12.5, 25.5], width: 6 };
const BED = { x: [STERN, SAIL.x[0] + 0.3], half: 6.5, top: CROWN + 0.9, sink: 0.3, chamfer: 1.5 };
const FLOOR = { x: [STERN + 0.1, SAIL.x[0] + 0.1], half: 5.9, top: BED.top + 0.4 };
const XO = (FLOOR.x[0] + FLOOR.x[1]) / 2;
const SILL = { x: -66.2, size: [1.2, 0.4, 10] };
const BERTH = { head: 0, launch: -43.8 };
const CX = (BERTH.head + BERTH.launch) / 2;
if (BED.half > hull.flat) throw new Error('gantry: the slip bed is wider than the crown flat');
const yard = group(root, 'yard', { at: [XO, 0, 0] });
slipwayBed(yard, { slab: grey, floor: rust, line: flood, keel: black }, {
  foundation: {
    outline: [
      [BED.x[1] - XO, BED.half - BED.chamfer], [BED.x[1] - BED.chamfer - XO, BED.half], [BED.x[0] - XO, BED.half],
      [BED.x[0] - XO, -BED.half], [BED.x[1] - BED.chamfer - XO, -BED.half], [BED.x[1] - XO, -(BED.half - BED.chamfer)],
    ],
    t: BED.top - (CROWN - BED.sink), bevel: 0, y: CROWN - BED.sink,
  },
  slip: { size: [FLOOR.x[1] - FLOOR.x[0], FLOOR.top - BED.top, 2 * FLOOR.half], y: (BED.top + FLOOR.top) / 2 },
  lines: { size: [78, 0.3, 0.6], y: FLOOR.top + 0.15, z: 5.45 },
  crosses: { count: 0 },
  blocks: { count: 0 },
  hull: (g) => {
    const runOut = BERTH.launch - bathyarch.sparkPlan.skids.to - 0.4 - (SILL.x + SILL.size[0] / 2);
    for (const [tag, x, out] of [['h', BERTH.head, 0], ['l', BERTH.launch, runOut]])
      bathyarch.craftBerth(g, { amber, grey, rust, black }, {
        tag, x: x - XO, y: FLOOR.top, facing: -1, craft: bathyarch.sparkPlan, runOut: out,
        rim: { w: 0.8, h: 0.08 },
        ways: { w: 0.9, h: 0.5, over: 0.4 },
        chocks: { size: [1.0, 1.1, 0.8], out: 0.85 },
        stop: { x: -10.3, size: [0.8, 0.9, 6.0] },
      });
  },
  sill: { size: SILL.size, at: [SILL.x - XO, FLOOR.top + SILL.size[1] / 2, 0] },
});
const BED_RIVETS = Array.from({ length: 20 }, (_, i) => -66 + i * 4);
bathyarch.deckRivets(root, black, {
  on: 'foundation_slab',
  name: 'bed_rivet',
  size: [0.5, 0.3, 0.5],
  rows: [
    { tag: 's', z: 6.2, stations: BED_RIVETS },
    { tag: 'p', z: -6.2, stations: BED_RIVETS },
  ],
});

// The gate across the mouth, shut, standing on the floor's after end and
// hinged at its foot on the outboard face, inside the stern.
const GATE = { x: -68.6, t: 0.8 };
bathyarch.launchGate(root, { grey, rust, amber }, {
  x: GATE.x, y: FLOOR.top, size: [GATE.t, 6, 11.4],
  stripe: { over: 0.2, h: 0.25 },
  hinge: { r: 0.4, knuckles: [-4, 0, 4], knuckle: { r: 0.55, length: 1.2 } },
  wheels: { z: [-2.8, 2.8], R: 0.6, rim: 0.12, y: FLOOR.top + 3.5, stand: 0.08, hub: { r: 0.2, length: 0.5 } },
  cut,
});

// THE GANTRY: the Slipway's frame at a hull's numbers, parked between the
// berths — an A-frame leg a side on a bogie riding the rail on its shop's
// roof, the girder across the whole beam, over both ridges and higher than
// both stacks, which stand 32 m abaft it, the trolley under it and its fall,
// the worklight seated on the forward edge of the girder's top, its foot
// the top's own plane: let into the top, its forward face lay in the
// girder's for the depth it was let in, one plane in two materials (#2030
// review); seated, the two faces share an edge —
// then the lifting beam on the fall and the cab against the girder's after
// face at its starboard end.
const GIRDER = { foot: EAVE + 10, h: 3.4, w: 3.6 };
const GIRDER_TOP = GIRDER.foot + GIRDER.h;
const BOGIE = { size: [9.5, 1.4, 2.4], sink: 0.05 };
const BOGIE_TOP = RAIL_TOP - BOGIE.sink + BOGIE.size[1];
const TROLLEY = { size: [4.8, 2, 4.8], sink: 0.1 };
const TROLLEY_FOOT = GIRDER.foot + TROLLEY.sink - TROLLEY.size[1];
const BEAM = { y: FLOOR.top + 5.3, t: 0.6 };
const FALL = { top: TROLLEY_FOOT + 0.1, foot: BEAM.y + BEAM.t / 2 - 0.1 };
const WORKLIGHT = [0.9, 0.4, 34];
const gantry = slipwayGantry(root, { beam: grey, trolley: amber, cable: black, worklight: lampM }, {
  index: 0, x: CX,
  leg: bathyarch.craneLeg({
    mat: grey, spread: RAIL.z, t: 1.5,
    foot: { dx: 4, y: BOGIE_TOP }, head: { dx: 1.2, y: GIRDER.foot }, tie: { y: (BOGIE_TOP + GIRDER.foot) / 2, h: 0.9 },
  }),
  ornament: bathyarch.craneBogie({ mat: rust, size: BOGIE.size, y: BOGIE_TOP - BOGIE.size[1] / 2, spread: RAIL.z }),
  beam: { size: [GIRDER.w, GIRDER.h, 2 * GALLERY.z[1]], y: GIRDER.foot + GIRDER.h / 2 },
  trolley: { size: TROLLEY.size, y: TROLLEY_FOOT + TROLLEY.size[1] / 2, z: 0 },
  cable: { r: 0.25, h: FALL.top - FALL.foot, y: (FALL.top + FALL.foot) / 2 },
  worklight: { size: WORKLIGHT, y: GIRDER_TOP + WORKLIGHT[1] / 2, clear: -WORKLIGHT[0] / 2 },
});
bathyarch.liftingBeam(gantry, { grey, rust }, {
  x: CX, y: BEAM.y, craft: bathyarch.sparkPlan, bar: { t: BEAM.t }, hook: { size: [0.6, 0.9, 0.6] },
});
const CAB = { size: [3.0, 2.6, 3.4], z: 13.5, sink: 0.1, up: 1.2 };
const CAB_Y = GIRDER.foot + CAB.up - CAB.size[1] / 2;
bathyarch.craneCab(gantry, { black, grey, lampM }, {
  at: [CX - GIRDER.w / 2 + CAB.sink - CAB.size[0] / 2, CAB_Y, CAB.z], size: CAB.size, roof: { over: 0.2, h: 0.3 },
  ports: { x: [-0.7, 0.7], y: CAB_Y + 0.1, z: CAB.z - CAB.size[2] / 2 - 0.25, size: [1.0, 0.9, 0.5] },
});

// "A sail stands on the crown at its head with a plane a side": the slip's
// bed and floor end inside its after wall, so it is the wall the slip
// starts at; three ports boxed out of each wall under its cap, which is
// flush with the walls so their tops show.
const SAIL_CAP = 0.5;
const SAIL_TOP = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: CROWN - 0.2,
  height: 12.7,
  chamfer: 1.6,
  cap: { t: SAIL_CAP, over: 0 },
  planes: { x: 19.5, y: CROWN + 7.5, size: [3.6, 0.4, 3.2] },
});
const PORTS = [15.5, 19, 22.5];
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', [1.8, 1.1], [x, SAIL_TOP - SAIL_CAP - 0.9], 1]),
    ...PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', [1.8, 1.1], [x, SAIL_TOP - SAIL_CAP - 0.9], -1]),
  ],
});

// "A stores hatch and a dogged crew hatch lie on the crown ahead of it":
// the coaming and its cover between two frames, the crew hatch to port
// ahead of the next.
const HATCH = { x: 38.6, l: 9 };
bathyarch.cargoHatch(root, { grey, rust }, {
  coaming: { size: [HATCH.l, 1.0, HATCH.l], at: [HATCH.x, CROWN + 0.3, 0] },
  cover: { size: [HATCH.l - 1, 0.5, HATCH.l - 1], at: [HATCH.x, CROWN + 1.0, 0] },
});
bathyarch.deckHatches(root, { hatch: rust, wheel: grey }, {
  on: 'pressure_hull',
  r: 1.3,
  h: 0.5,
  wheel: { R: 0.75, t: 0.12 },
  hatches: [['crew_hatch', [48.6, -3]]],
  cut,
});

// "Two shrouded screws abreast under the stern abaft a heavy skeg, a rudder
// abaft each, all inside the hull's length": the block hangs from the keel
// flat, the hubs run into its after face, and each ring hangs from the
// flat, its crown let into the plate; the builder refuses one that is not.
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-64.2, -48], half: 5.6, y: [-CROWN - 6, -CROWN + 0.5] },
  screws: {
    x: -65.6,
    y: -CROWN - 2.9,
    z: [-4.2, 4.2],
    under: { y: -CROWN, half: hull.flat, x: [STERN, HULL.x[1]] },
    shroud: { R: 2.6, tube: 0.35 },
    hub: { x: [-67.2, -63.2], r: [0.5, 1.1] },
    blades: { x: -65.8, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: [STERN, -67.8], y: [-CROWN - 5.8, -CROWN + 0.6], z: [-4.2, 4.2], t: 0.5 },
  cut,
});

// The patchwork forward of the shops, in value. On each bare flank two
// plates over a rivet row, no two alike port and starboard; on each
// shoulder two plates inboard of a rivet row down its outboard edge.
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
const RANK = Array.from({ length: 10 }, (_, i) => 16.6 + i * 3.8).filter(clearOfFrames);
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [8.6, 3.6], [27.2, 0.4], 1],
    ['flank_plate_s1', 'rust', [8, 3.2], [38.6, -0.2], 1],
    ['flank_plate_p0', 'rust', [8.4, 3.4], [27.3, -0.1], -1],
    ['flank_plate_p1', 'grey', [6.4, 3], [48.6, 0.5], -1],
  ],
});
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_s${i}`, 'grey', [0.7, 0.7], [x, -2.4], 1]),
    ...RANK.map((x, i) => [`rivet_p${i}`, 'grey', [0.7, 0.7], [x, -2.4], -1]),
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_us${i}`, 'grey', [0.7, 0.7], [x, 11.2]]),
    ...RANK.map((x, i) => [`rivet_up${i}`, 'grey', [0.7, 0.7], [x, -11.2]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'rust', [7, 3.4], [38.6, 9]],
    ['shoulder_plate_s1', 'grey', [5, 3], [48.6, 9.2]],
    ['shoulder_plate_p0', 'grey', [8, 3.6], [27.3, -9]],
    ['shoulder_plate_p1', 'rust', [6, 3.2], [38.6, -9.1]],
  ],
});

// The hull's shoulder between the slip and each shop, where the pressure
// hull shows from above: three plates a side, no two alike.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['valley_plate_s0', 'grey', [7, 2.4], [-64.5, 8.8]],
    ['valley_plate_s1', 'rust', [9, 2.6], [-46.5, 8.8]],
    ['valley_plate_s2', 'grey', [6, 2.4], [-1, 8.8]],
    ['valley_plate_p0', 'rust', [8, 2.6], [-48, -8.8]],
    ['valley_plate_p1', 'grey', [10, 2.4], [-23.8, -8.8]],
    ['valley_plate_p2', 'rust', [6, 2.6], [3.4, -8.8]],
  ],
});

// The crown's flat ahead of the sail: a patch, two seams, and a patch on the
// stores hatch's cover; a hazard stencil on each bow shoulder and the bow
// lamp on the bow's crown.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'rust', [3.2, 3.2], [29.4, 3.2]],
    ['crown_patch_1', 'grey', [3.4, 2.8], [48.8, 2.8]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [27.4, 31.4, 46.6, 50.9], length: 12.4, w: 0.4, h: 0.25 });
bathyarch.deckPlates(root, { rust }, { on: 'hatch_cover', t: 0.2, plates: [['patch_hatch', 'rust', [3.4, 2.6], [40, 1.6]]] });
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [1.0, 3.4], [57, 7.8]],
    ['stencil_bow_p', 'amber', [1.0, 3.4], [57, -7.8]],
  ],
});
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', [1.2, 0.4, 3], [64, 0]]] });

// Metre-true as drawn: 140 from the shops' after faces to the bow band's,
// so the scale this returns is 1 and the root carries nothing.
const k = metreTrue(root, L, { drawn: L });
if (Math.abs(k - 1) > 1e-6) throw new Error(`consortium_gantry: root scale ${k}, expected 1`);

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(gantry_(leg|tie|beam|bogie|trolley)|spreader_|launch_gate)/);
bathyarch.assetNumber(root, '140', {
  deck: { on: 'pressure_hull_bow', at: [58.5, 2.6], tall: 4.6 },
  starboard: { on: ['pressure_hull', 'flank_plate_s1'], at: [38.5, 0.6], tall: 4.8 },
  port: { on: 'pressure_hull', at: [38.5, 0.6], tall: 4.8 },
});

await exportGlb(root, 'gantry-bathyarch.glb', { trim: bathyarch.TRIM });
