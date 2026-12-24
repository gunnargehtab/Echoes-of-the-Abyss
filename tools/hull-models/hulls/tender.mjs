/**
 * The Tender — the Consortium's repair hull, 85 m (docs/units.md, "The rung,
 * and two hulls a navy"; UNIT — Tender in docs/asset-prompts-3d.md, read
 * with the Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "A floating workshop, not a warship (SIG 48 idle, +12 while welding; no
 * weapon). One box pressure hull, broad for its length, its chines
 * chamfered, a blunt bow and the after sixth drawn down to a square stern
 * face, with two shrouded screws abreast abaft it … Off the starboard bow
 * quarter and nowhere else, the work stage: a square-cornered platform low
 * on the flank … On the stage the two welding bays with the plate in
 * repair between them, and over it two derricks stepped on the hull's
 * shoulder … On the crown a riveted workshop trunk amidships … a short
 * sail ahead of it … along the port shoulder a spare-plate rack, gas
 * bottles, a pump house and pipe runs."
 *
 * Built, not ported (#2030, off #2023). Until then this file was a port of
 * the approved export (#587): a box hull under an open work deck with a
 * deckhouse standing on it, which the law's first rule reads as a surface
 * ship, and the measure read its plan over the fill band. It is one
 * pressure hull with the work on a stage off one flank by the owner's
 * answers of 9 December 2026; the nouns are the old file's, every number
 * below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 85 m along +X, the hull axis at y = 0: the bow's face is
 * the bow at +42.5 and the screw hubs' after faces the stern at −42.5,
 * 38.8 m from the frames' port edge to the stage's face, and 25.2 m from
 * the frames' foot to the derricks' heads. 203 parts, 3,264 triangles,
 * eight materials: `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`,
 * `amber_lamp`, `amber_vent`, `amber_flood` and `amber_lamp_unlit`. Port is
 * −z (#642).
 *
 * Accent: the work stage, `work_stage_s` — one square-cornered platform low on the starboard bow quarter, with nothing to answer it to port.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the work stage, `work_stage_s` (`flankSlabs`, starboard only). Measured
 * off the model:
 *
 * - It is one grey slab from x = +14 to +32, 18 m long and square-cornered
 *   in plan, from 13 m off the keel, 2.5 m inside the hull's flank, to 23 m
 *   off it. It is 2.6 m thick: its top is 0.4 m under the axis and its
 *   foot 0.15 m over the foot of the hull's vertical flank.
 * - Its face stands 7.5 m clear of the flank, 15.5 m off the keel. No ring
 *   lies beside it: the two nearest frames stand 0.6 m off its ends, and
 *   it is 7.2 m clear of their 15.8 m. The script refuses a frame that
 *   passes the stage, and a build under 4 m off either.
 * - Nothing stands outboard of the face or past the slab's ends. The kerb,
 *   the bays, the plate in repair, the knees and both hooks are inside its
 *   outline; the derricks stand on the hull and their booms end 3.5 m
 *   inside the face.
 * - Nothing answers it to port. The port flank carries three plates and a
 *   rivet row.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): one black box 31 m in beam and 14 m deep from x = −26
 *   to +38.5, its four chines chamfered, so that in section it is a flat
 *   12.4 m wide on the crown, a shoulder falling 3.85 m in 9.3 m to a
 *   vertical flank 6.3 m high, and the same below. The bow, in oxide
 *   plate, draws in over 4 m to a face 24 m by 10.8 m, and nothing stands
 *   ahead of it. The stern, in the same plate, draws in over 14 m to a
 *   face 12 m by 5.4 m at x = −40. Both ends keep the section's own
 *   aspect, so every facet of them is flat. Four oxide frames 0.8 m wide
 *   stand 0.3 m proud, at x = −25, −6, +13 and +33.
 * - **The stage**, above, and on it (`stageWork`): `stage_kerb_o`, `_f`
 *   and `_a`, an oxide kerb 0.6 m wide and 0.5 m high along the face and
 *   across both ends; `weld_bay_a` and `_f`, two lit pads 4 m by 5.4 m,
 *   each 1 m inside its end of the stage; between them
 *   `hull_plate_in_repair`, an oxide plate 7 m by 4.2 m and 0.7 m thick,
 *   1 m over the stage on two black bearers; eight rivets down the
 *   stage's inboard edge. Under it three black knees 0.9 m square, at
 *   x = +16, +23 and +30, from the hull's lower chine 10.2 m off the keel
 *   out to the slab's underside 21.5 m off it.
 * - **The derricks** (`derrickRig`), both to starboard: an oxide step
 *   2.6 m square let into the shoulder 10.5 m off the keel, at x = +17
 *   and +29; on each a grey mast 11 m tall under a hazard head, its top
 *   17.9 m over the axis and the highest thing on the hull. Each boom is
 *   10 m long, from the mast 5.5 m over the step out and inboard along
 *   the stage to a tip 14.5 m over the axis and 19.3 m off the keel, at
 *   x = +20.6 and +25.4; a topping lift from the head to the tip; a fall
 *   11.9 m long; a hazard hook let 0.1 m into the plate in repair, one on
 *   each end of it. A lamp box low on each head's face toward its tip.
 * - **The stores**, along the port shoulder. `spare_plate_0..2`
 *   (`spareRack`): three plates 9 m long and 0.6 m thick, 5.6, 4.6 and
 *   3.6 m wide, grey, oxide, grey, lying on the shoulder from x = +19.5 to
 *   +28.5, their downhill ends in one plane square to the shoulder, 7.8 m
 *   down it from the crown's edge, so the stack steps 1 m a plate on its
 *   uphill side only. `rack_stop_0` and `_1`: two oxide posts 0.8 m
 *   square at x = +21 and +27, square to the shoulder as the plates are,
 *   2 m out of it and 0.2 m over the stack; every plate's end is let 0.1 m
 *   into both. `gas_bottle_0..3` (`gasBottles`): four hazard bottles 1.6 m across
 *   and 4.2 m tall on `gas_rack`, an oxide block 9.4 m by 2.6 m levelled
 *   on the shoulder beside the trunk. `pump_house`: a grey box 6 m by
 *   5.6 m let into the shoulder's outboard edge from x = −18 to −12, its
 *   outboard wall 0.05 m inside the flank and its roof 1 m over the hull's
 *   crown, and `pump_riser`, 5 m of oxide pipe out of the roof.
 *   `pipe_run_0`, 51 m of oxide pipe 14.9 m off the keel, and
 *   `pipe_run_1`, 33 m, 13.5 m off it: both start 3 m inside the house and
 *   leave through its forward face, the first 0.12 m inside the outboard
 *   wall, which leaves 48 m of it showing to x = +36 and 30 m of the
 *   second to `pipe_manifold`, a grey block at x = +18. Both runs pass
 *   through the frames they cross. The first passes 0.36 m clear of the
 *   stops, down the shoulder from them, and their heads lean 0.37 m over
 *   it in plan.
 * - **The sail** (`sail`): 8.5 m long and 4.6 m wide from x = +7 to +15.5,
 *   its grey wall 8.2 m from a foot let 0.2 m into the crown, its two
 *   fore corners chamfered 1.3 m, under a black cap 0.25 m proud; a plane
 *   a side, 3.2 m in chord, reaching 5.1 m off the keel. Its cap is 15.5 m
 *   over the axis. Its after 1 m stands inside the trunk's nose, and it
 *   is built over the frame at +13.
 * - **The workshop trunk**, `workshop` (`casing`): a grey turtleback on
 *   the crown's flat from x = −22 to +8, 11.2 m wide at its foot and 6.2 m
 *   on its own crown, 4.5 m over the hull's, both ends drawn in over
 *   2.5 m. A little over a third of the hull's beam: not a deck. It is
 *   built over the frame at −6. On its crown `skylight_coaming`, an oxide
 *   plate 16 m by 4.2 m, and on that `roof_skylight`, 15 m by 3.2 m, with
 *   four oxide glazing bars across it; a dogged hatch ahead of it; seven
 *   black rivets down each edge of the crown; two patches on each
 *   shoulder, oxide and black.
 * - **The stacks**: two black drums 6.5 m tall, 2.4 m across at the foot,
 *   at x = −16.8 and 1.75 m either side of the keel, let 0.3 m into the
 *   trunk's crown, a hazard band round each.
 * - **The stern** (`sternFins`, `shroudedScrew`): four grey fins 8.1 m
 *   long from x = −41.1 to −33, their roots in the taper; the rudders
 *   reach 6.2 m above and below the axis and the planes 9.5 m off the
 *   keel, which shows them from above beside the stern's face. Abaft the
 *   face two shrouds 5.7 m across, 3.05 m either side of the keel, their
 *   rings 0.1 m over the fins' after edges; each hub is 3.1 m long, from
 *   the stern to 0.6 m inside the face, with three blades through it,
 *   each a diameter 5 m long.
 * - **The patchwork**: two plates on the starboard flank, abaft the
 *   stage, and three on the port; nine rivets low on the starboard flank
 *   and thirteen on the port; three plates on each shoulder, no two
 *   alike; thirteen rivets down each shoulder's inboard edge and thirteen
 *   down the starboard's outboard edge, where the port carries the pipes;
 *   a hazard stencil on each bow shoulder. On the crown ahead of the sail
 *   two patches, three seams and two dogged hatches, and one seam abaft
 *   the trunk. The only plate under a lamp is the skylight's coaming.
 *
 * LIGHT (gate 3, the bake's SIG 48 from tools/hull-maps/models.mjs):
 * "sustained glow from the two welding bays and the long skylight …, ten
 * lit port boxes …, and a vent grating standing proud of each stern
 * shoulder" is fifteen lamps. `weld_bay_a` and `_f` on the stage, in the flood finish.
 * `roof_skylight`, in the vent finish. `port_s0..4` and `port_p0..4`, five
 * a side at a 4.4 m pitch, each 2.2 m long and 1.3 m high, 0.9 m proud of
 * the trunk's wall and 0.3 m under its shoulder, which falls inboard and
 * leaves their tops open. `engine_vent_s` and `_p`, 4.5 m by 2.6 m, lying
 * on the stern's shoulders at x = −32, 7.2 m off the keel, in the vent
 * finish. The export's audit counts 125.2 m² facing up, no lamp hidden
 * and none floating. The two derrick lamps are built in the lamp family's
 * unlit finish: "floodlit when it works" is the working band, and a part
 * the block lights only in a later band is clad (docs/models-plan.md §3.2
 * rule 2). The bake read raw E 41.03 and calibrated it to 13.92 against a
 * target of 13.87, a gain of ×0.338.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs tender` read the baked
 * map on 9 December 2026: mirror 0.90; fill 0.79; no waist; no forked
 * reach; no limb; its nearest plan a Consortium hull, and no Consortium
 * kind over 0.85. The stage is the whole of what the mirror figure
 * lacks. The figures against other hulls are not quoted here: they move
 * when those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The shrouds' rings are
 * eight; every other drum, ring and tube is six. PANELS: the median unlit
 * part reads 1.2 m from above, over 154 parts.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **A box 14 m deep, in the navy's section.** The block gives the plan.
 *   The section is `chinedHull`'s own, which shows the conn camera a
 *   crown, a falling shoulder and a flank, and no deck.
 * - **The screws stand abaft the stern's face**, in open shrouds on the
 *   planes. So the taper ends at x = −40 and the last 2.5 m of the length
 *   is the screws'. The shrouds' crowns stand 0.14 m over the face's.
 * - **Both ends are the section scaled, not re-proportioned.** A taper
 *   that changes the section's aspect twists its shoulder facets, and
 *   kit.mjs `sweep` cuts a twisted quad on one diagonal, which leaves
 *   port and starboard unalike and tilts a seated grating 0.2 m off its
 *   partner.
 * - **The stage's top is under the axis**, and the flank shows 3.55 m of
 *   black plate over it, so it reads as bolted on low. Three knees carry
 *   it; the block names none.
 * - **The bays lie toward the stage's ends and the plate in repair is
 *   slung from both hooks**, so each boom crosses a corner of the stage
 *   and neither lies over a bay.
 * - **Four frames.** The block names none. One stands near each end of
 *   the parallel body and one off each end of the stage.
 * - **The stores are seated on the shoulder's slope.** The plates lean
 *   with it against two stops that stand square to it, so one face takes
 *   all three ends; the bottles stand on a levelled rack; the pump house
 *   is let into its outboard edge, over the after ends of both pipe runs.
 *   The block's "rack" is the stack and its stops.
 * - **Two pipe runs, both to port.** The starboard shoulder is the
 *   derricks'.
 * - **The ports stand on the trunk's walls, not its shoulders**, where a
 *   box shows a face to the conn camera and a top to the chart.
 * - **The gratings lie on the stern's shoulders**, 9 m ahead of the
 *   screws, over where the shafts run.
 * - **Value.** The shell is black, the oldest plate; oxide is the bow,
 *   the stern, the frames, the kerb and the steps; grey, the newest, is
 *   the stage, the trunk, the sail, the masts and the fins.
 * - **No bow lamp and no lit derrick flood.** The old file lit both; the
 *   block names neither at rest.
 * - **Not carried:** the old file's box hull, deck and strakes, the work
 *   deck, the deckhouse with its roof, ridge and hazard band, the ballast
 *   blisters, the prop tunnels and the deck's twenty-seven fittings.
 *
 * Coordinate tables below are laid out as tables on purpose; `tools/**\/*.mjs`
 * is outside the repo's Prettier scope (package.json) precisely so they can be.
 */
import { THREE, seat, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 85;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const flood = bathyarch.ink.amberFlood();
const unlit = bathyarch.ink.amberLampUnlit();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_tender';

// One box pressure hull, broad for its length, its four chines chamfered:
// drawn in over 4 m to a blunt bow face and over 14 m to a stern face 12 m
// wide, ahead of the two screws. Four frames in older plate, one near each
// end of the parallel body and one off each end of the stage.
const HALF = [15.5, 7];
// Each end keeps the section's own aspect, so every facet of it is flat:
// `sweep` cuts a twisted quad on one diagonal, port and starboard unalike,
// and a grating seated on one would not mirror its partner.
const ASPECT = HALF[1] / HALF[0];
const HEAD = { length: 4, half: [12, 12 * ASPECT] };
const TAIL = { length: 14, half: [6, 6 * ASPECT] };
const HULL = { x: [-26, BOW - HEAD.length] };
const FRAME = { x: [-25, -6, 13, 33], w: 0.8, proud: 0.3 };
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
const FACE = HULL.x[0] - TAIL.length;

// THE WORK STAGE (the header, and the hull's accent): one slab low on the
// starboard flank, off the bow quarter, square-cornered, and nothing to
// port. The law's 4 m is measured off the widest ring beside it; no frame
// passes the stage, so that is the flank, and the frames off its ends are
// checked too.
const STAGE = { x: [14, 32], z: [13, 23], y: [-3, -0.4] };
const stage = bathyarch.flankSlabs(root, grey, {
  name: 'work_stage',
  x: STAGE.x,
  z: STAGE.z,
  y: STAGE.y,
  beside: FLANK,
  sides: ['s'],
});
if (FRAME.x.some((x) => x + FRAME.w / 2 > STAGE.x[0] && x - FRAME.w / 2 < STAGE.x[1]))
  throw new Error('tender: a frame passes the stage, and the 4 m is measured off it');
if (stage.clear < 4 || STAGE.z[1] - RING < 4) throw new Error(`tender: the stage stands ${stage.clear} m clear of the flank`);
const STAGE_TOP = STAGE.y[1];

// "On the stage the two welding bays with the plate in repair between
// them": a lit pad toward each end, the job on two bearers amidships, a
// kerb of older plate round the three open edges, and three knees under it
// from the hull's lower chine.
const WORK_Z = 19.3;
const JOB = { size: [7, 0.7, 4.2], at: [23, WORK_Z], over: 1.0 };
bathyarch.stageWork(root, { flood, rust, black }, {
  on: 'work_stage_s',
  kerb: { x: STAGE.x, z: [FLANK, STAGE.z[1]], y: STAGE_TOP, w: 0.6, h: 0.5 },
  bays: {
    h: 0.3,
    pads: [
      ['a', [4, 5.4], [17, WORK_Z]],
      ['f', [4, 5.4], [29, WORK_Z]],
    ],
  },
  job: { ...JOB, bearers: [-2.4, 2.4], bearer: [0.8, 0.3, 4.6] },
  knees: { x: [16, 23, 30], foot: [-5.6, 10.2], head: [-2.8, 21.5], t: 0.9 },
});
bathyarch.deckRivets(root, black, {
  on: 'work_stage_s',
  name: 'stage_rivet',
  size: [0.7, 0.4, 0.7],
  rows: [{ tag: 's', z: 16.05, stations: Array.from({ length: 8 }, (_, i) => 15.6 + i * 2.2) }],
});

// "Over it two derricks stepped on the hull's shoulder, their booms swung
// out across the stage": a step let into the starboard shoulder off each
// bay, and each boom swung out and inboard along the stage to a hook on
// its end of the plate in repair. The floods are built dark: the block
// floods the work only when it works (docs/models-plan.md §3.2 rule 2).
const JOB_TOP = STAGE_TOP + JOB.over + JOB.size[1];
const TIP_Y = 14.5;
const HOOK = { size: [1.2, 1.4, 1.2], sink: 0.1 };
bathyarch.derrickRig(root, { grey, rust, amber, black, flood: unlit }, {
  on: 'pressure_hull',
  rigs: [
    { tag: 'a', foot: [17, 10.5], tip: [20.6, TIP_Y, WORK_Z] },
    { tag: 'f', foot: [29, 10.5], tip: [25.4, TIP_Y, WORK_Z] },
  ],
  step: { size: [2.6, 2.0, 2.6], proud: 0.6 },
  mast: { r: 0.9, rTop: 0.65, height: 11, sink: 0.3 },
  head: { size: [1.8, 1.8, 1.8], sink: 0.4 },
  boom: { r: 0.55, rTip: 0.4, heel: 5.5 },
  lift: { r: 0.12, sink: 0.15 },
  fall: { r: 0.15, length: TIP_Y - JOB_TOP - HOOK.size[1] + HOOK.sink },
  hook: { size: HOOK.size, sink: 0 },
  lamp: { size: [0.9, 0.8, 1.3], sink: 0.1, dy: -0.5 },
  cut,
});

// "On the crown a riveted workshop trunk amidships, a turtleback narrower
// than the hull with a long skylight down its back": a casing on the
// crown's flat, both ends drawn in; the skylight on a coaming of older
// plate with four glazing bars across it; a rivet row down each edge of
// its crown.
const TRUNK = { y: [CROWN - 0.3, CROWN + 4.5], half: 5.6, crown: 0.55, sheer: 0.3 };
bathyarch.casing(root, grey, {
  name: 'workshop',
  stations: [
    [8, 3.4],
    [5.5, TRUNK.half],
    [-19.5, TRUNK.half],
    [-22, 3.4],
  ],
  y: TRUNK.y,
  crown: TRUNK.crown,
  sheer: TRUNK.sheer,
});
const TRUNK_TOP = TRUNK.y[1];
const SKY = { x: -4.5, l: 15, w: 3.2 };
bathyarch.deckPlates(root, { rust }, {
  on: 'workshop',
  t: 0.3,
  plates: [['skylight_coaming', 'rust', [SKY.l + 1, SKY.w + 1], [SKY.x, 0]]],
});
bathyarch.seatedLamps(root, vent, { on: 'skylight_coaming', lamps: [['roof_skylight', [SKY.l, 0.3, SKY.w], [SKY.x, 0]]] });
bathyarch.plateSeams(root, rust, { on: 'roof_skylight', name: 'skylight_bar', stations: [-10.5, -6.5, -2.5, 1.5], length: SKY.w, w: 0.3, h: 0.15 });
bathyarch.deckRivets(root, black, {
  on: 'workshop',
  name: 'trunk_rivet',
  size: [0.6, 0.4, 0.6],
  rows: [
    { tag: 's', z: 2.65, stations: Array.from({ length: 7 }, (_, i) => -13.5 + i * 3) },
    { tag: 'p', z: -2.65, stations: Array.from({ length: 7 }, (_, i) => -13.5 + i * 3) },
  ],
});
bathyarch.deckPlates(root, { rust, black }, {
  on: 'workshop',
  t: 0.25,
  plates: [
    ['trunk_patch_s0', 'rust', [5, 1.8], [-8, 4.3]],
    ['trunk_patch_s1', 'black', [3.4, 1.6], [2, 4.4]],
    ['trunk_patch_p0', 'black', [4.2, 1.8], [-13, -4.3]],
    ['trunk_patch_p1', 'rust', [3, 1.6], [-2.5, -4.4]],
  ],
});
bathyarch.deckHatches(root, { hatch: black, wheel: rust }, {
  on: 'workshop',
  r: 0.9,
  h: 0.35,
  wheel: { R: 0.55, t: 0.1 },
  hatches: [['trunk_hatch', [4.9, 0]]],
  cut,
});

// "A short sail ahead of it and two stacks on it": the sail on the crown,
// its after end let into the trunk's nose, a plane a side; the stacks side
// by side on the trunk's after end, a hazard band round each.
const SAIL = { x: [7, 15.5], width: 4.6, height: 8.2 };
bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: CROWN - 0.2,
  chamfer: 1.3,
  cap: { t: 0.5, over: 0.25 },
  planes: { x: 11.5, y: CROWN + 5, size: [3.2, 0.4, 3] },
});
const STACK = { x: -16.8, z: 1.75, r: 1.2, height: 6.5 };
bathyarch.stack(root, black, { name: 'stack_a', at: [STACK.x, TRUNK_TOP - 0.3 + STACK.height / 2, STACK.z], r: STACK.r, rTop: 1.0, height: STACK.height, cut });
bathyarch.stack(root, black, { name: 'stack_b', at: [STACK.x, TRUNK_TOP - 0.3 + STACK.height / 2, -STACK.z], r: STACK.r, rTop: 1.0, height: STACK.height, cut });
bathyarch.stackBand(root, amber, { name: 'stack_a_band', at: [STACK.x, TRUNK_TOP + 4.3, STACK.z], r: 1.3, h: 0.7, cut });
bathyarch.stackBand(root, amber, { name: 'stack_b_band', at: [STACK.x, TRUNK_TOP + 4.3, -STACK.z], r: 1.3, h: 0.7, cut });

// "Spare-plate racks, gas bottles, a pump house and pipe runs along the
// port shoulder": from the bow, three spare plates lashed on the shoulder
// against two stops, opposite the stage; four bottles on a levelled rack
// beside the trunk; the pump house let into the shoulder's outboard edge
// aft, its riser; and two pipe runs out of the house's forward face along
// that edge, the inboard one ending in a manifold short of the plates.
bathyarch.spareRack(root, { grey, rust }, {
  on: 'pressure_hull',
  x: 24,
  z: -10.8,
  plates: [
    [[9, 0.6, 5.6], false],
    [[9, 0.6, 4.6], true],
    [[9, 0.6, 3.6], false],
  ],
  stops: { x: [21, 27], size: [0.8, 2.6, 0.8], sink: 0.6, lean: 0.1 },
});
const BOTTLES = { x: 0, z: -9.6, count: 4, pitch: 2.2, r: 0.8, h: 4.2 };
const RACK_TOP = 6.5;
bathyarch.gasBottles(root, amber, {
  ...BOTTLES,
  y: RACK_TOP - 0.2 + BOTTLES.h / 2,
  rack: { mat: rust, size: [9.4, 1.6, 2.6], y: RACK_TOP - 0.8 },
  cut,
});
// The house stands over the after ends of both runs. Its outboard wall is
// 0.05 m inside the flank, which is as far out as a wall goes without lying
// in the flank's own plane, and the outboard run is then 0.12 m inside it.
// Its foot is 0.05 m under the chine: a foot at the shoulder's height under
// the inboard wall would hang over the shoulder at the outboard one.
const PUMP = { x: -15, z: -12.65, size: [6, 4.9, 5.6], top: 8.0 };
bathyarch.pumpHouse(root, { grey, rust }, {
  house: { at: [PUMP.x, PUMP.top - PUMP.size[1] / 2, PUMP.z], size: PUMP.size },
  riser: { at: [PUMP.x - 1, PUMP.top + 2.3, PUMP.z + 1], r: 0.7, h: 5 },
  cut,
});
const PIPE = { r: 0.45, sink: 0.1 };
const pipeAt = (x, z) => seat(root, 'pressure_hull', [x, 0, z], { stand: PIPE.r - PIPE.sink, drop: true }).at;
const PIPES = [
  ['pipe_run_0', PIPE.r, 51, pipeAt(10.5, -14.75)],
  ['pipe_run_1', PIPE.r, 33, pipeAt(1.5, -13.4)],
];
// A run is the house's: its after end is inside the house and its whole
// section inside the forward face, or it lies along a wall and the pump
// feeds nothing. `seat` moves a run off its station along the shoulder's
// normal, so the test is on where the run landed.
for (const [name, r, length, [x, y, z]] of PIPES) {
  const end = x - length / 2;
  const inside =
    Math.abs(end - PUMP.x) < PUMP.size[0] / 2 &&
    Math.abs(z - PUMP.z) + r < PUMP.size[2] / 2 &&
    y - r > PUMP.top - PUMP.size[1] &&
    y + r < PUMP.top;
  if (!inside) throw new Error(`tender: ${name} does not leave the pump house through its forward face`);
}
bathyarch.keelPipes(root, rust, { pipes: PIPES, cut });
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 1.3,
  plates: [['pipe_manifold', 'grey', [1.6, 1.6], [18, -13.4]]],
});

// The stern: four fins on the taper, their after edges carrying the two
// shrouds, and a screw each side of the centreline rudder abaft the
// stern's face, its hub run into the face.
bathyarch.sternFins(root, grey, { x: [-41.1, -33], t: 0.5, rudder: [0.2, 6.2], planes: [0.25, 9.5] });
const SCREW = { x: -41.3, z: 3.05 };
for (const [tag, sgn] of [['s', 1], ['p', -1]])
  bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
    tag,
    x: SCREW.x,
    z: sgn * SCREW.z,
    shroud: { R: 2.5, tube: 0.35 },
    hub: { x: [STERN, FACE + 0.6], r: [0.5, 1.1] },
    blades: { x: SCREW.x - 0.2, count: 3, size: [0.5, 5.0, 0.3] },
    cut,
  });

// The patchwork, in value. On the flanks a plate or two over a rivet row,
// no two alike port and starboard, and none where the stage stands; on the
// shoulders plates clear of the stores and the derricks' steps, a rivet
// row down each shoulder's inboard edge and one down the starboard's
// outboard edge, where the port carries the pipes.
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [12, 4], [3.5, 0.3], 1],
    ['flank_plate_s1', 'rust', [8, 3.6], [-15.5, -0.4], 1],
    ['flank_plate_p0', 'rust', [14, 4.4], [23, 0.2], -1],
    ['flank_plate_p1', 'grey', [10, 4], [3.5, -0.3], -1],
    ['flank_plate_p2', 'grey', [7, 3.4], [-16, 0.5], -1],
  ],
});
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
const RANK = Array.from({ length: 16 }, (_, i) => -24 + i * 4).filter(clearOfFrames);
const offStage = (x) => x < STAGE.x[0] - 1 || x > STAGE.x[1] + 1;
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.filter(offStage).map((x, i) => [`rivet_s${i}`, 'grey', [0.7, 0.7], [x, -2.7], 1]),
    ...RANK.map((x, i) => [`rivet_p${i}`, 'grey', [0.7, 0.7], [x, -2.7], -1]),
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_us${i}`, 'grey', [0.7, 0.7], [x, 7.0]]),
    ...RANK.map((x, i) => [`rivet_up${i}`, 'grey', [0.7, 0.7], [x, -7.0]]),
    ...RANK.map((x, i) => [`rivet_os${i}`, 'grey', [0.7, 0.7], [x, 14.5]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'grey', [10, 4], [0.4, 11]],
    ['shoulder_plate_s1', 'rust', [6, 3.4], [-16, 11.6]],
    ['shoulder_plate_s2', 'grey', [4.4, 3], [36, 10.6]],
    ['shoulder_plate_p0', 'grey', [5, 3.2], [-21.4, -10.6]],
    ['shoulder_plate_p1', 'rust', [3.8, 3], [10.4, -10.4]],
    ['shoulder_plate_p2', 'rust', [4.2, 3.4], [36, -10.2]],
  ],
});
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [1, 3.6], [40.6, 8.6]],
    ['stencil_bow_p', 'amber', [1, 3.6], [40.6, -8.6]],
  ],
});

// The crown's flat ahead of the sail: two patches, three seams and two
// dogged hatches, and one seam abaft the trunk.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'grey', [5, 3.4], [29.6, 2.8]],
    ['crown_patch_1', 'rust', [4, 3], [23.8, -3.4]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [19.4, 26.4, 35.6, -23.4], length: 11, w: 0.4, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.0,
  h: 0.35,
  wheel: { R: 0.6, t: 0.1 },
  hatches: [
    ['fore_hatch_s', [23.8, 2.6]],
    ['fore_hatch_p', [31, -3]],
  ],
  cut,
});

// "Sustained glow from the two welding bays and the long skylight …, ten
// lit port boxes standing proud of the trunk's walls, five a side, and a
// vent grating standing proud of each stern shoulder": the bays and the
// skylight above; the ports on the trunk's walls under its shoulders,
// whose fall leaves their tops open to the chart; the gratings on the
// stern's shoulders, over the shafts and ahead of the screws.
const PORTS = [-15.8, -11.4, -7, -2.6, 1.8];
bathyarch.beamPlates(root, { lampM }, {
  on: 'workshop',
  t: 0.9,
  plates: [
    ...PORTS.map((x, i) => [`port_s${i}`, 'lampM', [2.2, 1.3], [x, CROWN + 1.9], 1]),
    ...PORTS.map((x, i) => [`port_p${i}`, 'lampM', [2.2, 1.3], [x, CROWN + 1.9], -1]),
  ],
});
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull_stern',
  lamps: [
    ['engine_vent_s', [4.5, 0.3, 2.6], [-32, 7.2]],
    ['engine_vent_p', [4.5, 0.3, 2.6], [-32, -7.2]],
  ],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(derrick_(mast|boom|step|head|hook)|stage_(kerb|knee)|gas_bottle)/);
bathyarch.assetNumber(root, '085', {
  deck: { on: ['pressure_hull', 'crown_patch_1', 'crown_seam_0', 'crown_seam_1'], at: [23, -1.8], tall: 6.6 },
  starboard: { on: ['pressure_hull', 'flank_plate_s1'], at: [-18.5, 0.6], tall: 5 },
  port: { on: ['pressure_hull', 'flank_plate_p2'], at: [-18.5, 0.6], tall: 5 },
});

await exportGlb(root, 'tender-bathyarch.glb', { trim: bathyarch.TRIM });
