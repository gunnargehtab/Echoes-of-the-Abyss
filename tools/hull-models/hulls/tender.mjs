/**
 * The Tender — the Consortium's repair hull, 85 m. HEADER PENDING: written
 * after the model is measured.
 *
 * Accent: the work stage, `work_stage_s` — one square-cornered platform low on the starboard bow quarter, with nothing to answer it to port.
 */
import { THREE, add, box, seat, metreTrue, exportGlb } from '../kit.mjs';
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
const HEAD = { length: 4, half: [12, 5] };
const TAIL = { length: 14, half: [6, 3.4] };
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
/** The shoulder's height at `z` off the keel, on the parallel body. */
const shoulder = (z) => CROWN - ((Math.abs(z) - hull.flat) * (CROWN - hull.sheer)) / (FLANK - hull.flat);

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
const rigs = bathyarch.derrickRig(root, { grey, rust, amber, black, flood: unlit }, {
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
void rigs;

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
// beside the trunk; the pump house let into the shoulder aft, its riser;
// and two pipe runs out of the house's forward face along the shoulder's
// outboard edge, the inboard one ending in a manifold short of the plates.
bathyarch.spareRack(root, { grey, rust }, {
  on: 'pressure_hull',
  x: 24,
  z: -10.8,
  plates: [
    [[9, 0.6, 5.6], false],
    [[9, 0.6, 4.6], true],
    [[9, 0.6, 3.6], false],
  ],
  stops: { at: [[21, -13.8], [27, -13.8]], size: [0.8, 2.6, 0.8], sink: 0.6 },
});
const BOTTLES = { x: 0, z: -9.6, count: 4, pitch: 2.2, r: 0.8, h: 4.2 };
const RACK_TOP = 6.5;
bathyarch.gasBottles(root, amber, {
  ...BOTTLES,
  y: RACK_TOP - 0.2 + BOTTLES.h / 2,
  rack: { mat: rust, size: [9.4, 1.6, 2.6], y: RACK_TOP - 0.8 },
  cut,
});
const PUMP = { x: -15, z: -11.8, size: [6, 4.6, 5.6], top: 8.0 };
bathyarch.pumpHouse(root, { grey, rust }, {
  house: { at: [PUMP.x, PUMP.top - PUMP.size[1] / 2, PUMP.z], size: PUMP.size },
  riser: { at: [PUMP.x - 1, PUMP.top + 2.3, PUMP.z + 1], r: 0.7, h: 5 },
  cut,
});
const PIPE = { r: 0.45, sink: 0.1 };
const pipeAt = (x, z) => seat(root, 'pressure_hull', [x, 0, z], { stand: PIPE.r - PIPE.sink, drop: true }).at;
bathyarch.keelPipes(root, rust, {
  pipes: [
    ['pipe_run_0', PIPE.r, 51, pipeAt(10.5, -14.75)],
    ['pipe_run_1', PIPE.r, 33, pipeAt(1.5, -13.4)],
  ],
  cut,
});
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
// vent grating let into each stern quarter": the bays and the skylight
// above; the ports on the trunk's walls under its shoulders, whose fall
// leaves their tops open to the chart; the gratings on the stern's
// shoulders, over the shafts.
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

void add;
void box;
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'tender-bathyarch.glb', { trim: bathyarch.TRIM });
