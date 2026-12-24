/**
 * The Freighter — the Consortium's transport, 160 m (docs/units.md, "The
 * transports"; UNIT — Freighter in docs/asset-prompts-3d.md, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The armoured hold, 160 m — six berths of hull moved slowly and loudly
 * and very hard to sink (SIG 30 idle, 50 cruise, 68 with a full hold; no
 * weapon; 1,800 hull). One long slab-sided box pressure hull in the
 * Bulwark's riveted plate … with the hold carried outside it: a hold
 * gallery bolted down each flank for half the hull's length … Two great
 * hold doors let into each gallery's outboard face, hinged at the sill
 * with hinge rails and dogging wheels … A turtleback casing along the
 * crown with a cargo hatch forward under two crane gantries … a sail aft
 * … two stacks abaft it, ballast tanks under the turn of the hull, and
 * four shrouded screws abreast under the stern abaft a heavy skeg."
 *
 * Built, not ported (#2030, off #2023). Until then this file drew a box
 * with a lid: a slab 72 m in beam with a plated weather deck inside its
 * rim and a bridge castle standing on it, which the law's first rule
 * reads as a surface ship, and the measure read its plan over the fill
 * band and over the kin band. It is one pressure hull with the hold
 * outside it by the owner's answers of 9 December 2026; the nouns are
 * the old file's, every number below is a shape decision, and "WHAT THE
 * BLOCK DID NOT SAY" lists them. Metre-true at 160 m along +X,
 * the hull axis at y = 0: the bow band's face is the bow at +80 and the
 * pressure hull's stern face the stern at −80, 55.0 m across the
 * galleries' faces, and 41.8 m from the skeg's foot to the sail's cap.
 * 280 parts, 5,590 triangles, five materials: `hull_black`, `oxide_rust`,
 * `iron_grey`, `hazard_amber` and `amber_lamp`. No accent is named: the
 * hull, the galleries and their doors are drawn to both sides, port at −z
 * (#642). What differs side to side is inside the outline: the plates,
 * the patches and seams, and the two trolleys.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the hold, `hold_gallery_s` and `_p` (`flankSlabs`). Measured off the
 * model:
 *
 * - Each gallery is one grey slab from x = −38 to +44, 82 m at its root
 *   and 11 m high, its roof 3.5 m over the axis: a metre under the head
 *   of the hull's vertical flank.
 * - Its outboard face is 27.5 m off the keel: 8 m off the hull's flank
 *   and 7.7 m clear of the widest ring beside it, the frame at x = +3,
 *   19.8 m off the keel. The script refuses a build under 4 off the
 *   frames.
 * - Both ends are chamfered 8 m at 45°, back to the flank, so the face
 *   is 66 m long, from x = −30 to +36. The script refuses a chamfer that
 *   does not come back to the flank.
 * - Two pockets in each face take the doors, 29 m long and 1.5 m deep,
 *   from x = −28 to +1 and from +5 to +34: 2 m of face at each end and
 *   4 m between them.
 * - Nothing on a door stands outboard of the face. The hinge knuckles
 *   reach its line and the sills stop 0.1 m short of it, so the plan's
 *   rectangle is the galleries' and the pockets do not show in it.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The bow** (`bowPlate`): `bow_plate`, a grey plate cut to the hull's
 *   bow face 2 m inside its every edge, so it is the face's own octagon,
 *   24 m by 10 m over its flats with four chamfered corners, 197 m² of
 *   the face's 327; let 0.2 m into the face, its own face at +79.9.
 *   `bow_band`, a hazard band 25 m long and 1.2 m high, lies across it
 *   from 1.9 m to 3.1 m over the axis: let 0.4 m into the plate and 0.1 m
 *   proud of it, its face the bow at +80, its ends on the hull's face
 *   past the plate's chamfers and 1.5 m inside the face's flanks. Every
 *   corner of both lies on the face, and `bowPlate` refuses one that
 *   does not. Nothing stands ahead of the band.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): one black box 39 m in beam and 20 m deep from
 *   x = −75 to +73.6, its four chines chamfered, so that in section it
 *   is a flat 15.6 m wide on the crown, a shoulder falling 5.5 m in
 *   11.7 m to a vertical flank 9 m high, and the same below. The bow, in
 *   oxide plate, draws in over 6 m to a face 28 m by 14 m; the stern, in
 *   the same plate, over 5 m to a face 32 m by 16 m. Five oxide frames
 *   0.9 m wide stand 0.3 m proud, at x = −73.5, −42, +3, +48 and +71.
 * - **The galleries**, above, and in each face two doors (`holdDoors`):
 *   a plate 28 m by 9.45 m standing in its pocket, its face 0.9 m inside
 *   the gallery's and its head 0.05 m under the gallery's roof, the
 *   forward door grey and the after oxide. Under each,
 *   `door_sill_*`, 29 m of oxide plate 1.4 m high; the hinge rail lies
 *   along the sill with three knuckles; three dogging wheels 2.1 m
 *   across stand on the door's face, each on a hub, under a hazard
 *   stripe 24 m long.
 * - **The ballast tanks** (`keelTanks`): a grey drum a side, 4.8 m across
 *   and 78 m long from x = −34 to +44, capped in oxide, on the lower
 *   chine 8 to 12.8 m off the keel. Each lies 1.1 m under its gallery's
 *   foot and meets only the hull and the frame at +3. Neither shows from
 *   above.
 * - **The casing**, `casing`: a grey turtleback on the crown's flat from
 *   x = −72 to +70, 14.8 m wide at its foot and 8.9 m on its own crown,
 *   3 m over the hull's, both ends drawn in over 5 m. Under two fifths
 *   of the hull's beam: not a deck.
 * - **The cargo hatch and the gantries** (`cargoHatch`, `deckGantries`):
 *   an oxide coaming 32 m by 8.4 m on the casing's crown from x = +30 to
 *   +62, a grey cover on it. An oxide rail 40 m long lies down each
 *   shoulder 11 m off the keel. Two gantries stand on the rails, at
 *   x = +37 and +56: two legs 12 m tall and a box beam 25.6 m long
 *   across them, its top 9.9 m over the casing. The after trolley is run
 *   out 2.4 m to starboard and the forward 2.0 m to port; each hook
 *   hangs 0.8 m over the cover. The beams end 6.7 m inside the hull's
 *   flanks.
 * - **The sail**, aft (`sail`): 20 m long and 8 m wide from x = −58 to
 *   −38, its grey wall 11 m from a foot let 0.2 m into the casing, its
 *   two fore corners chamfered 2.4 m, under a black cap; a plane a side,
 *   6 m in chord, reaching 8.8 m off the keel. Its cap is the highest
 *   thing on the hull, 24.4 m over the axis.
 * - **The stacks**: two black drums 8 m tall, 3.8 m across at the foot,
 *   at x = −63.5 and 3.2 m either side of the keel, let 0.3 m into the
 *   casing, a hazard band round each.
 * - **The skeg and the screws** (`skegScrews`): `skeg`, an oxide block
 *   22 m long and 34 m wide from x = −72 to −50, its top 4.6 m inside
 *   the hull's keel flat and its foot 7.4 m under it. Four shrouds 6.8 m
 *   across stand 2.2 m abaft its after face, 4.4 and 12.8 m either side
 *   of the keel, 1.6 m apart a side and 2 m across the keel. None touches
 *   the hull: the inner pair's crowns are 0.2 m under the keel flat, and
 *   the outer pair stand under the hull's turn, 2.2 m clear of it. Each ring is carried by two stays,
 *   `prop_stay_<n>_0` from its crown and `_1` from its foot: oxide bars
 *   0.4 m square and 2.6 m long, from 0.15 m inside the ring's forward
 *   edge to 0.3 m inside the block's after face. A stay begins 0.1 m
 *   ahead of the blades, clear of their sweep, and meets only its ring
 *   and the block; the inner pair's crown stays pass 0.1 m under the
 *   frame at −73.5. The builder refuses a ring with neither a stay nor a
 *   seat, since its only other contact is the three blades' tips inside
 *   it. Each hub is 6 m long and runs 1 m into the block; three blades
 *   pass through it, each a diameter 6 m long. `rudder_0` and
 *   `rudder_1`, two grey plates 2.4 m long, hang from the stern's
 *   underside 8.6 m either side of the keel and end 0.2 m inside the
 *   stern's face. All of it is under the hull and none of it shows from
 *   above.
 * - **The patchwork**: three plates on the starboard flank and two on
 *   the port, ahead of the galleries and abaft them, grey and oxide on
 *   black; thirteen rivets low on each flank; three plates on the
 *   starboard shoulder and four on the port, and twenty rivets down each
 *   shoulder's outboard edge; a hazard stencil on each bow shoulder. On
 *   each gallery's roof two patches, oxide and black, three seams and
 *   twelve rivets down its inboard edge, 0.1 m proud of the patches whose
 *   edges they cross. On the casing five patches,
 *   five seams and three dogged hatches, and a patch on the hatch cover.
 *   No plate lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 30 from tools/hull-maps/models.mjs):
 * "lit along the hold-door seams … and at the sail's ports, with one
 * mark at the bow" is twenty-three lamps. `door_seam_*_top`, four strips
 * 28 m by 0.7 m, each lying on its door's head and let 0.05 m into 0.2 m
 * of the gallery's roof behind it, 1 m inside the gallery's face: the
 * light the chart reads first. `door_seam_*_f` and `_a`, eight jambs, each
 * standing 0.2 m over the roof so its head shows from above.
 * `sail_port_s0..4` and `_p0..4`, five a side, each 1.8 m long and 0.5 m
 * proud of the sail's wall under the cap, which is flush with the wall
 * so that their tops show. `bow_lamp` on the bow's crown at x = +76.7.
 * The export's audit counts 101.8 m² facing up, no lamp hidden and none
 * floating. The doors-open floodlight is a transient and is not
 * modelled (docs/models-plan.md §3.2). The bake read raw E 11.96 and
 * calibrated it to 3.84 against a target of 3.84, a gain of ×0.320.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs freighter` read the
 * baked map on 9 December 2026: mirror 1.00; fill 0.84; no waist; no
 * forked reach; no limb; its nearest plan a Consortium hull, and no
 * Consortium kind over 0.85. The figures against other hulls are not
 * quoted here: they move when those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The shrouds' rings are
 * eight; every other drum, ring and tube is six.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **A box 20 m deep, in the navy's section.** The block gives the
 *   plan. The section is `chinedHull`'s own, a crown flat two fifths of
 *   the beam, which shows the conn camera a crown, a falling shoulder
 *   and a flank, and no deck.
 * - **The galleries hang on the vertical flank**, their roofs a metre
 *   under its head, so black plate shows between a roof and the
 *   shoulder and a gallery reads as bolted on.
 * - **The doors stand in pockets.** A hinge rail proud of a gallery's
 *   face widens the plan's rectangle and costs the fill band about
 *   0.03. The pocket is `flankSlabs`' and the sill `holdDoors`', both
 *   written for this hull.
 * - **Three wheels, a stripe and a sill to a door**, and the hinge at
 *   the foot: the door drops as a ramp, so the three edges that open
 *   are the three that leak light.
 * - **Five frames.** The block names none. One stands at each end of
 *   the parallel body, one off each end of the galleries and one
 *   between the doors.
 * - **The gantries stand on rails on the shoulders**, across the
 *   casing, and the hatch is on the casing's crown.
 * - **The rudders hang under the stern's overhang**, in the screws'
 *   wash. The block's stern is the hull's own face, so nothing stands
 *   abaft it.
 * - **"The Bulwark's riveted plate" is plate over rivet rows**, 0.3 m
 *   proud on the flanks and the shoulders, in two values. The old file
 *   hung `flankPlates` in the Bulwark's own gauge, a builder that went
 *   with the Broadside's redraw (#2030).
 * - **The screws stand in open shrouds abaft the skeg**, where the old
 *   file's were tunnels through it.
 * - **Two stays to a ring, crown and foot.** A hub holds a screw and not
 *   its ring. The inner pair could be let into the keel flat and the
 *   outer pair could not, so all four are carried alike, from the block.
 * - **Five ports a side on the sail, none on its face.** They replace
 *   the old file's castle and bridge ports.
 * - **Value.** The shell is black, the oldest plate; oxide is the bow,
 *   the stern, the frames, the sills, the skeg and its stays; grey, the
 *   newest, is the galleries, the casing, the sail and the gantries. From
 *   above grey stands a step over black and oxide on the chart's value
 *   scale.
 * - **The bow plate is cut to the face, not a rectangle.** The face is
 *   28 m by 14 m with its corners chamfered. The first cut's plate was a
 *   rectangle 24 m by 10 m, and each corner hung 0.85 m off a chamfer,
 *   3.8 m² of plate over open water (#2030 review). Drawn in 2 m from
 *   every edge it keeps both measures and loses the corners.
 * - **Four amber marks at the bow, one of them lit.** `bow_band` across
 *   the bow plate, of which its ends and the 0.1 m it stands proud show
 *   from above, and the two stencils are hazard paint, the navy's asset
 *   number (Block 2); only `bow_lamp` is lit.
 * - **Not carried:** the old file's weather deck and its rivet rows,
 *   the bridge castle, the flank seam, the ballast blisters and keel
 *   skids, the prop tunnels and the bow stencil on the deck.
 *
 * Coordinate tables below are laid out as tables on purpose; `tools/**\/*.mjs`
 * is outside the repo's Prettier scope (package.json) precisely so they can be.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 160;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_freighter';

// One box pressure hull, its four chines chamfered, drawn in to a blunt bow
// face under the bow plate and to a square stern. Five frames in older
// plate, one at each end of the parallel body, one off each end of the
// galleries and one between the doors.
const HALF = [19.5, 10];
const PLATE = 0.4;
// The bow plate stops BAND short of the bow, so the hazard band stands
// proud of it: with both faces at +80 the two were one plane in two
// materials and the band did not show across the plate (#2030 review).
const BAND = 0.1;
const HULL = { x: [STERN + 5, BOW - PLATE - 6] };
const HEAD = { length: 6, half: [14, 7] };
const TAIL = { length: 5, half: [16, 8] };
const FRAME = { x: [-73.5, -42, 3, 48, 71], w: 0.9, proud: 0.3 };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  ...HULL,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;
const FACE = HULL.x[1] + HEAD.length;
// The plate is cut to the bow's face, 2 m inside its every edge, and the
// band lies across it with its ends on the face. The builder refuses a
// corner of either that hangs off the face: the first cut's plate was a
// rectangle 24 m by 10 m, and its corners did (#2030 review).
bathyarch.bowPlate(root, { grey, amber }, {
  face: hull.bow,
  plate: { x: [FACE - 0.2, BOW - BAND], inset: 2 },
  band: { at: [BOW - 0.25, 2.5, 0], size: [0.5, 1.2, 25] },
});

// THE HOLD GALLERIES (the header): one a side, the hold carried outside the
// pressure hull. Both ends are chamfered back to the flank, and two pockets
// in each outboard face take the doors. The law's 4 m is measured off the
// widest ring beside a gallery, a frame.
const GALLERY = { x: [-38, 44], z: [13, 27.5], y: [-7.5, 3.5], chamfer: 8 };
const DOOR = { length: 28, at: [19.5, -13.5], jamb: 0.5, recess: 1.5, foot: -6 };
const POCKET = DOOR.length / 2 + DOOR.jamb;
const gallery = bathyarch.flankSlabs(root, grey, {
  name: 'hold_gallery',
  x: GALLERY.x,
  z: GALLERY.z,
  y: GALLERY.y,
  chamfer: { fore: GALLERY.chamfer, aft: GALLERY.chamfer },
  beside: RING,
  pockets: { depth: DOOR.recess, spans: [...DOOR.at].reverse().map((x) => [x - POCKET, x + POCKET]) },
});
if (gallery.clear < 4) throw new Error(`freighter: the galleries stand ${gallery.clear} m clear of the frames`);
if (Math.abs(GALLERY.z[1] - GALLERY.chamfer - FLANK) > 1e-9) throw new Error('freighter: the chamfers do not come back to the flank');

// "Two great hold doors in each gallery's outboard face, hinged at the sill
// with hinge rails and dogging wheels": each door stands in its pocket on a
// sill of older plate, the rail along the sill, three wheels across its
// face under a hazard stripe, and the three lit seams — the top one lying
// on the door's head at the gallery's edge, one up each jamb. Everything is
// inside the gallery's face.
const TOP = GALLERY.y[1];
const BACK = gallery.floor;
const DOOR_T = 0.8;
const DOOR_Z = BACK + DOOR_T / 2 - 0.2;
const DOOR_FACE = DOOR_Z + DOOR_T / 2;
// A door's head stands HEAD_UNDER below the gallery's roof, and the top seam
// is let that far into the roof to lie on it: level with the roof, the
// after doors' oxide and the roof's grey were one plane along each door's
// head (#2030 review).
const HEAD_UNDER = 0.05;
const DOOR_H = TOP - HEAD_UNDER - DOOR.foot;
bathyarch.holdDoors(root, { grey, rust, amber, lampM }, {
  doors: [
    [DOOR.at[0], DOOR.length, false],
    [DOOR.at[1], DOOR.length, true],
  ],
  height: DOOR_H,
  y: (TOP - HEAD_UNDER + DOOR.foot) / 2,
  z: DOOR_Z,
  t: DOOR_T,
  sill: { over: DOOR.jamb, h: DOOR.foot - GALLERY.y[0] - 0.1, t: 1.6, y: (DOOR.foot + GALLERY.y[0] + 0.1) / 2, z: BACK + 0.6 },
  stripe: { inset: 4, h: 0.8, t: 0.2, y: 1.6, z: DOOR_FACE + 0.05 },
  hinge: { r: 0.4, y: DOOR.foot + 0.1, z: DOOR_FACE + 0.35, knuckles: [-11, 0, 11], knuckle: { r: 0.55, length: 1.6 } },
  wheels: { at: [-8.5, 0, 8.5], r: 0.9, rim: 0.16, y: -1.6, z: DOOR_FACE + 0.1, hub: { r: 0.3, length: 0.7, z: DOOR_FACE + 0.3 } },
  seams: {
    top: { h: 0.3 + HEAD_UNDER, w: 0.7, y: TOP + (0.3 - HEAD_UNDER) / 2, z: DOOR_Z - 0.05 },
    jamb: { w: DOOR.jamb, h: TOP - DOOR.foot + 0.2, t: 1.0, y: (TOP + DOOR.foot) / 2 + 0.1, z: BACK + 0.4 },
  },
  cut,
});

// "Ballast tanks under the turn of the hull": a drum a side on the lower
// chine, inboard of the galleries' feet and ahead of the skeg.
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  r: 2.4,
  sink: 0.7,
  cap: { length: 3, tip: 0.6, sink: 0.3 },
  tanks: [
    ['s', 5, 78, [-11, 10.5]],
    ['p', 5, 78, [-11, -10.5]],
  ],
  cut,
});

// "Four shrouded screws abreast under the stern abaft a heavy skeg": the block
// hangs from the hull's underside, the four hubs run into its after face,
// and a rudder hangs abaft each pair, under the stern's overhang. A hub
// holds a screw and not its ring, and the outer pair stand under the
// hull's turn, clear of it: so each ring is carried by two stays, from its
// crown and its foot forward into the block's after face, ahead of the
// blades. The rudders' heads are in the stern's keel, so their after faces
// stop RUDDER_IN inside its face: ending at it, grey and oxide were one
// plane there (#2030 review), and the builder refuses that.
const RUDDER_IN = 0.2;
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey, stay: rust }, {
  block: { x: [-72, -50], half: 17, y: [-17.4, -5.4] },
  screws: {
    x: -74.5,
    y: -13.6,
    z: [-12.8, -4.4, 4.4, 12.8],
    stays: { at: [0, 180], t: 0.4, from: 0.2, sink: 0.3 },
    shroud: { R: 3.0, tube: 0.4 },
    hub: { x: [-77, -71], r: [0.6, 1.3] },
    blades: { x: -74.7, count: 3, size: [0.6, 6.0, 0.35] },
  },
  rudders: { x: [STERN + RUDDER_IN, -77.4], y: [-16.8, -6.4], z: [-8.6, 8.6], t: 0.6, stern: STERN },
  cut,
});

// The casing on the crown's flat: a turtleback, narrower than the flat.
const CASING = { y: [CROWN - 0.3, CROWN + 3], half: 7.4, crown: 0.6 };
bathyarch.casing(root, grey, {
  stations: [
    [70, 3.6],
    [65, CASING.half],
    [-67, CASING.half],
    [-72, 4],
  ],
  y: CASING.y,
  crown: CASING.crown,
  sheer: 0.3,
});
const DECK = CASING.y[1];

// "A cargo hatch forward under two crane gantries that stand inside the
// hull's beam": the coaming and its cover on the casing's crown, a rail down
// each shoulder, and the two gantries standing on the rails across the
// casing, one trolley run out to starboard and one to port.
const HATCH = { x: 46, l: 32, w: 8.4 };
bathyarch.cargoHatch(root, { grey, rust }, {
  coaming: { size: [HATCH.l, 1.0, HATCH.w], at: [HATCH.x, DECK + 0.3, 0] },
  cover: { size: [HATCH.l - 1.6, 0.6, HATCH.w - 1.2], at: [HATCH.x, DECK + 1.0, 0] },
});
const RAIL = { z: 11, y: 8.7, h: 1 };
const BEAM = { foot: 20.5, h: 2.4 };
bathyarch.deckGantries(root, { grey, rust, black }, {
  rails: { size: [40, RAIL.h, 1.6], x: HATCH.x, y: RAIL.y, z: RAIL.z },
  gantries: [
    [37, 2.4],
    [56, -2.0],
  ],
  legs: { size: [2.2, BEAM.foot + 0.2 - RAIL.y, 2.2], y: (BEAM.foot + 0.2 + RAIL.y) / 2, z: RAIL.z },
  beam: { size: [2.6, BEAM.h, 2 * RAIL.z + 3.6], y: BEAM.foot + BEAM.h / 2 },
  trolley: { size: [3.2, 1.8, 3.2], y: BEAM.foot - 0.7 },
  cable: { r: 0.2, length: 2.6, y: BEAM.foot - 2.85 },
  hook: { size: [1.4, 1.4, 1.4], y: BEAM.foot - 4.7 },
  cut,
});

// "A sail aft with two stacks abaft it": the sail on the casing, a plane a
// side, and the stacks on the casing's crown with a hazard band each.
const SAIL = { x: [-58, -38], width: 8, height: 11 };
bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: DECK - 0.2,
  chamfer: 2.4,
  cap: { t: 0.6, over: 0 },
  planes: { x: -46, y: DECK + 5.5, size: [6, 0.5, 5] },
});
[-3.2, 3.2].forEach((z, i) => {
  bathyarch.stack(root, black, { name: `stack_${i}`, at: [-63.5, DECK - 0.3 + 4, z], r: 1.9, rTop: 1.6, height: 8, cut });
  bathyarch.stackBand(root, amber, { name: `stack_band_${i}`, at: [-63.5, DECK + 5.4, z], r: 2.05, h: 0.8, cut });
});

// The patchwork, in value. On the bare flank ahead of the galleries and
// abaft them, a plate or two a side over a rivet row; on the shoulders,
// plates inboard of a rivet row down each outboard edge, no two alike port
// and starboard.
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [18, 5], [59, 0.6], 1],
    ['flank_plate_s1', 'rust', [14, 4.4], [-52, -0.4], 1],
    ['flank_plate_s2', 'grey', [8, 4], [-65.5, 0.8], 1],
    ['flank_plate_p0', 'rust', [12, 4.6], [62, -0.3], -1],
    ['flank_plate_p1', 'grey', [20, 5], [-56, 0.5], -1],
  ],
});
const FLANK_RIVETS = [-70, -66, -62, -58, -54, -50, -46, 50, 54, 58, 62, 66, 70];
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...FLANK_RIVETS.map((x, i) => [`rivet_s${i}`, 'grey', [0.8, 0.8], [x, -3.4], 1]),
    ...FLANK_RIVETS.map((x, i) => [`rivet_p${i}`, 'grey', [0.8, 0.8], [x, -3.4], -1]),
  ],
});
const SHOULDER_RIVETS = Array.from({ length: 22 }, (_, i) => -66 + i * 6).filter((x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.5));
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_us${i}`, 'grey', [0.8, 0.8], [x, 18.2]]),
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_up${i}`, 'grey', [0.8, 0.8], [x, -18.2]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'grey', [16, 5], [14, 13.6]],
    ['shoulder_plate_s1', 'rust', [10, 4], [-20, 14.2]],
    ['shoulder_plate_s2', 'grey', [9, 4.4], [-59, 13]],
    ['shoulder_plate_p0', 'rust', [14, 4.6], [14, -14]],
    ['shoulder_plate_p1', 'grey', [12, 5], [-27, -13.4]],
    ['shoulder_plate_p2', 'rust', [8, 4], [-62, -13.8]],
    ['shoulder_plate_p3', 'grey', [7, 3.6], [62, -15]],
  ],
});
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [1.2, 4.4], [77, 10.6]],
    ['stencil_bow_p', 'amber', [1.2, 4.4], [77, -10.6]],
  ],
});

// Each gallery's roof: a patch or two in older plate, seams across it and a
// rivet row down its inboard edge, all inboard of the doors' top seams.
const ROOF = [
  ['hold_gallery_s', 's', 1, [['rust', [12, 4.4], -21], ['black', [6, 3.6], 30]], [-8, 9, 24]],
  ['hold_gallery_p', 'p', -1, [['rust', [9, 4], 12], ['black', [7, 3.8], -4]], [-17, 2, 27]],
];
const ROOF_RIVETS = Array.from({ length: 12 }, (_, i) => -27 + i * 5.5);
// The rivet row crosses two patches' inboard edges. A rivet is half sunk,
// and it stands RIVET_PROUD over a patch: at the patch's own height four
// rivets' tops and two patches' were one plane (#2030 review).
const ROOF_PATCH = 0.25;
const RIVET_PROUD = 0.1;
for (const [on, tag, sgn, patches, seams] of ROOF) {
  bathyarch.deckPlates(root, { rust, black }, {
    on,
    t: ROOF_PATCH,
    plates: patches.map(([finish, size, x], i) => [`gallery_patch_${tag}${i}`, finish, size, [x, sgn * 22.6]]),
  });
  bathyarch.plateSeams(root, rust, { on, name: `gallery_seam_${tag}`, stations: seams, z: sgn * 22.6, length: 5.4, w: 0.5, h: 0.25 });
  bathyarch.deckRivets(root, black, { on, name: 'gallery_rivet', size: [0.8, 2 * (ROOF_PATCH + RIVET_PROUD), 0.8], rows: [{ tag, z: sgn * 20.4, stations: ROOF_RIVETS }] });
}

// The casing's own plate abaft the hatch: patches, seams and dogged hatches
// on its crown; a patch and two dogs on the hatch cover.
bathyarch.deckPlates(root, { rust, black }, {
  on: 'casing',
  t: 0.25,
  plates: [
    ['casing_patch_0', 'rust', [6, 3.2], [21, 1.6]],
    ['casing_patch_1', 'black', [4, 2.8], [6, -2]],
    ['casing_patch_2', 'rust', [5, 3], [-12, 1.8]],
    ['casing_patch_3', 'black', [3.6, 2.6], [-29, -1.8]],
    ['casing_patch_4', 'rust', [3, 2.4], [-33, 2]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'casing', name: 'casing_seam', stations: [26.5, 13, -3, -20, -35], length: 8, w: 0.5, h: 0.25 });
bathyarch.deckHatches(root, { hatch: black, wheel: rust }, {
  on: 'casing',
  r: 1.2,
  h: 0.4,
  wheel: { R: 0.8, t: 0.14 },
  hatches: [
    ['casing_hatch_a', [-25, 2]],
    ['casing_hatch_b', [1, 2.2]],
    ['casing_hatch_c', [17, -2.2]],
  ],
  cut,
});
bathyarch.deckPlates(root, { rust }, {
  on: 'hatch_cover',
  t: 0.25,
  plates: [['patch_hatch', 'rust', [8, 4], [46.5, 1.2]]],
});

// "Dim: lit along the hold-door seams … and at the sail's ports, with one
// mark at the bow": the twelve seams above, five ports proud of each of the
// sail's walls under its cap, and the bow lamp on the bow's crown.
const PORTS = [-55.5, -52, -48.5, -45, -41.5];
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', [1.8, 1.1], [x, DECK + 8.6], 1]),
    ...PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', [1.8, 1.1], [x, DECK + 8.6], -1]),
  ],
});
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', [1.2, 0.4, 3], [76.6, 0]]] });

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(gantry_\d_(leg|beam|trolley|hook)|hold_door_|crane_rail)/);
bathyarch.assetNumber(root, '160', {
  deck: { on: ['casing', 'casing_patch_2', 'casing_seam_2'], at: [-9.2, 0.3], tall: 7 },
  starboard: { on: ['pressure_hull', 'flank_plate_s2'], at: [-66, 1.5], tall: 6 },
  port: { on: ['pressure_hull', 'flank_plate_p1'], at: [-66, 1.5], tall: 6 },
});

await exportGlb(root, 'freighter-bathyarch.glb', { trim: bathyarch.TRIM });
