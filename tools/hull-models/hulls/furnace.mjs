/**
 * The Furnace: header to follow.
 */
import { THREE, bothSides, exportGlb, metreTrue, seat } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the burner hoods' forward edges at +57.5, the pressure hull's stern face at −57.5. */
const L = 115;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const unlit = bathyarch.ink.amberLampUnlit();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_furnace';

// One box pressure hull, a fifth as broad as it is long, its four chines
// chamfered: the stern drawn in a quarter of the beam over 5 m, the bow cut
// square four fifths of the way along the length, drawn in 1.5 m a side
// over its last 2 m. Each end keeps the section's own aspect, so every
// facet of it is flat (the Tender's reason). Five frames in older plate:
// one near each end of the parallel body, one off each end of the banks and
// one between the sail and the pump casing's after end.
const HALF = [12, 7];
const ASPECT = HALF[1] / HALF[0];
const FACE = 34;
const HEAD = { length: 2, half: [10.5, 10.5 * ASPECT] };
const TAIL = { length: 5, half: [9, 9 * ASPECT] };
const HULL = { x: [STERN + TAIL.length, FACE - HEAD.length] };
const FRAME = { x: [-51.5, -30, -9, 4.9, 31.3], w: 0.9, proud: 0.3 };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  x: HULL.x,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;
/** The shoulder's height `z` off the keel, between the crown's flat and the flank's head. */
const shoulderAt = (z) => CROWN - ((Math.abs(z) - hull.flat) * (CROWN - hull.sheer)) / (FLANK - hull.flat);

// THE GAS BANKS (the header): the plant carried outside the pressure hull,
// one bank on each bow quarter. A rack on the vertical flank from its foot
// to just over its head, the bed run half a metre into the plate, two tiers
// of six flasks lying athwartships with their dished heads at the outboard
// face, and the hazard band proud of the forward end plate. The law's 4 m
// is measured off the widest ring beside a bank: no frame passes under
// one, so the two off its ends are the measure.
const BANK = { x: [6, 30], z: [FLANK - 0.5, FLANK + 5] };
const FLASK = { count: 6, pitch: 3.7, r: 1.5 };
if (FRAME.x.some((x) => x + FRAME.w / 2 > BANK.x[0] && x - FRAME.w / 2 < BANK.x[1]))
  throw new Error('furnace: a frame passes under a bank, and the 4 m is measured off it');
const BAND = { size: [0.2, 1.2, 4.2], y: 1.0, z: 14.6, proud: 0.1 };
const bank = bathyarch.gasBanks(root, { grey, rust, amber }, {
  x: BANK.x,
  z: BANK.z,
  foot: -hull.sheer,
  hull: FLANK,
  beside: RING,
  sill: 0.7,
  ends: { t: 0.6 },
  band: BAND,
  posts: { size: [0.5, 0.6] },
  bearers: { size: [0.4, 0.6], z: [12.2, 15.7] },
  rails: { h: 0.6, w: [0.9, 1.0] },
  tiers: 2,
  flasks: {
    ...FLASK,
    z: [12.4, 16.1],
    head: { length: 0.8, tipR: 0.9 },
    band: { r: 1.65, w: 0.6, z: [14.25] },
  },
  cut,
});
// The band lies on the end plate's face outboard of the hull's rings and
// inside the plate's own edges: a band across the flank's corner would hang
// over the frame abaft it.
if (BAND.z - BAND.size[2] / 2 < RING + 0.1 || BAND.z + BAND.size[2] / 2 > BANK.z[1] - 0.1)
  throw new Error("furnace: a bank's hazard band runs off its end plate");
const flaskAt = (i) => (BANK.x[0] + BANK.x[1]) / 2 + (i - (FLASK.count - 1) / 2) * FLASK.pitch;

// Three knees under each bank, from inside the hull's lower shoulder up and
// out to inside the bed: the bank cantilevers 5 m, and a knee is what says
// from the beam that it is carried on the hull.
bathyarch.deckKnees(root, rust, {
  name: 'bank_knee',
  x: [flaskAt(0), (BANK.x[0] + BANK.x[1]) / 2, flaskAt(FLASK.count - 1)],
  foot: { y: -4.2, z: 9.8 },
  head: { y: -hull.sheer + 0.3, z: BANK.z[1] - 1.4 },
  t: 0.8,
});

// "Lamp housings along its top rail": one over each flask on the outboard
// rail, seated on it and inside its face, so the plan's edge is the rail's.
const BANK_LAMP = [1.6, 0.6, 0.8];
const LAMP_Z = BANK.z[1] - 0.5;
if (LAMP_Z + BANK_LAMP[2] / 2 > BANK.z[1] - 0.05) throw new Error("furnace: a bank lamp overhangs the rail's outboard face");
bothSides((side, sgn) => {
  const on = `bank_rail_${side}_o`;
  bathyarch.seatedLamps(root, vent, {
    on,
    lamps: Array.from({ length: FLASK.count }, (_, i) => [`bank_lamp_${side}${i}`, BANK_LAMP, [flaskAt(i), sgn * LAMP_Z]]),
  });
});

// THE CUTTERS. The three ladders in the file's order, starboard, keel, port,
// each at its own z (docs/models-plan.md §3.6): 8.5 m apart, so the outer
// pair's gas lines lie 1.6 m and their hoods half a metre inside the flank.
const LADDERS = [
  ['s', 8.5],
  ['keel', 0],
  ['p', -8.5],
];
/** Where the ladders run: heel abaft the frame, tip 4 m short of the bow, the hoods to +57.5; the boom's axis over the crown. */
const LADDER = { aft: 20.5, tip: BOW - 4, y: CROWN + 3.2, half: 1.05, chord: 0.5 };
const LINE = { r: 0.28, dy: -0.5, dz: 1.58 };
const HOOD = { length: 4, width: 6, height: 4 };
if (LADDERS.some(([, z]) => Math.abs(z) + HOOD.width / 2 > FLANK)) throw new Error("furnace: a burner hood stands outside the hull's beam");

// "Ahead of it on the bow the cutter gantry, a boxed frame no wider than
// the hull": its legs stand on the shoulders, each foot a step let into the
// plate, the guide sills under the booms and a keeper over each at both
// stations; the two bow floods on the forward cross beam, clad.
const GANTRY = { fwd: 30.5, aft: 23.5, z: 10.5, top: CROWN + 7.6, leg: 1.6, foot: { size: 2.2, h: 1.2 }, beam: 1.4, sill: 1.4 };
const LEG_OUT = GANTRY.z + GANTRY.foot.size / 2;
const LEG_FOOT = shoulderAt(LEG_OUT) - 0.05;
if (LEG_OUT > FLANK || GANTRY.z + GANTRY.beam / 2 > FLANK) throw new Error("furnace: the gantry stands outside the hull's beam");
if (GANTRY.fwd + GANTRY.foot.size / 2 > HULL.x[1]) throw new Error("furnace: the gantry's forward feet stand past the parallel body");
const BOOM_FOOT = LADDER.y - LADDER.half - LADDER.chord / 2;
const BOOM_TOP = LADDER.y + LADDER.half + LADDER.chord / 2;
bathyarch.cutterGantry(root, { grey, rust, unlit }, {
  fwd: GANTRY.fwd, aft: GANTRY.aft, z: GANTRY.z, deck: LEG_FOOT, top: GANTRY.top,
  leg: { t: GANTRY.leg }, foot: GANTRY.foot, beam: { t: GANTRY.beam },
  sill: { t: GANTRY.sill, y: BOOM_FOOT - GANTRY.sill / 2 },
  keepers: { at: LADDERS, y: BOOM_TOP + 0.3, size: [1.4, 0.6, 3.4] },
  brace: { t: 0.6 },
  floods: { size: [1.4, 1.2, 2.4], y: GANTRY.top + GANTRY.beam / 2 + 0.6, z: 6 },
});

// The manifold header across the crown between the banks, just abaft the
// ladders' heels: a post a side on the crown's flat, a feed pipe from each
// end down and out to inside its bank's inboard rail, a valve under each
// ladder with its wheel to the bow, and the sight strip on its crown, lit
// only cutting. Each ladder's two feed drops come down onto its forward
// plates, so a line can be read from a bank to a burner head.
const HEADER = { x: LADDER.aft - 0.25, y: CROWN + 1.0, r: 0.5, length: 20.6 };
const FEED_X = HEADER.x + 0.45;
const RAIL_Y = bank.top - 0.3;
if (HEADER.x < BANK.x[0] || HEADER.x > BANK.x[1]) throw new Error('furnace: the header does not lie between the banks');
if (HEADER.length / 2 < LADDERS[0][1] + LINE.dz) throw new Error("furnace: the header stops short of the outer ladders' feed drops");
bathyarch.gasManifold(root, { rust, grey, unlit }, {
  header: { at: [HEADER.x, HEADER.y, 0], r: HEADER.r, length: HEADER.length },
  posts: { on: 'pressure_hull', r: 0.3, z: 4.2, sink: 0.2 },
  valves: { at: LADDERS, hub: { r: 0.18, length: 1.0, x: HEADER.x + 0.93 }, wheel: { R: 0.55, t: 0.1, x: HEADER.x + 1.5 } },
  strip: { size: [0.4, 0.25, 18.6], at: [HEADER.x, HEADER.y + HEADER.r + 0.1, 0] },
  feeds: { r: 0.32, sink: 0.3, to: [HEADER.x, RAIL_Y, BANK.z[0] + 0.5] },
  cut,
});
if (HEADER.x + 1.5 + 0.2 > GANTRY.aft - GANTRY.sill / 2) throw new Error("furnace: a valve wheel stands in the gantry's after sill");

// The three ladders: 33 m of lattice boom each from x 20.5 to 53.5 with the
// hood to 57.5; four chords, six bays of lacing on each side face and
// across the top, the strip along the top, a gas line outboard of each
// lower chord held by four straps, and a feed drop at the heel from each
// line down onto the header.
bathyarch.cutterLadders(root, { grey, rust, unlit }, {
  ladders: LADDERS, aft: LADDER.aft, tip: LADDER.tip, y: LADDER.y,
  half: LADDER.half, chord: LADDER.chord, bays: 6, lace: 0.35,
  strip: { inset: 2, h: 0.25, w: 0.7 },
  head: {
    ...HOOD, plate: 0.5,
    block: { size: [2.4, 2.6, 2.6], dx: 0.2 },
    nozzle: { r: 0.8, length: 2.4, dx: 1.9, dy: -0.3 },
  },
  lines: LINE,
  straps: { x: [27, 35, 43, 50.5], size: [0.5, 1.4, 3.9], dy: -0.5 },
  feed: { x: FEED_X, y: (LADDER.y + LINE.dy + HEADER.y) / 2 - 0.05, h: LADDER.y + LINE.dy - HEADER.y + 0.6 },
  cut,
});

// "Abaft the banks a low pump casing on the crown with pipe runs forward to
// the header": a turtleback on the crown's flat, both ends drawn in, a
// riser out of its crown, and a pipe a side from inside its forward end
// along the crown to under the header, each end buried.
const PUMP = { x: [-18, 0], half: 3.8, y: [CROWN - 0.3, CROWN + 2.4] };
bathyarch.casing(root, grey, {
  name: 'pump_casing',
  stations: [
    [PUMP.x[1], 3.0],
    [PUMP.x[1] - 1.5, PUMP.half],
    [PUMP.x[0] + 1.5, PUMP.half],
    [PUMP.x[0], 3.0],
  ],
  y: PUMP.y,
  crown: 0.55,
  sheer: 0.3,
});
bathyarch.riser(root, rust, { name: 'pump_riser', at: [-13, PUMP.y[1] - 0.3 + 1.5, 0], r: 0.6, h: 3, cut });
const PIPE = { r: 0.45, sink: 0.1, z: 2.6, x: [PUMP.x[1] - 1, HEADER.x + 0.2] };
if (PIPE.z - PIPE.r < LINE.dz + LINE.r) throw new Error("furnace: a pipe run lies under the keel ladder's feed drops");
bathyarch.keelPipes(root, rust, {
  pipes: [
    ['s', 1],
    ['p', -1],
  ].map(([side, sgn]) => [
    `pipe_run_${side}`,
    PIPE.r,
    PIPE.x[1] - PIPE.x[0],
    seat(root, 'pressure_hull', [(PIPE.x[0] + PIPE.x[1]) / 2, 0, sgn * PIPE.z], { stand: PIPE.r - PIPE.sink, drop: true }).at,
  ]),
  cut,
});

// "A sail aft with a plane a side": on the crown, its cap flush with its
// walls so the ports' tops show.
const SAIL = { x: [-38, -27], width: 5, height: 8.5 };
const SAIL_CHAMFER = 1.5;
const SAIL_CAP = 0.5;
const SAIL_TOP = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: CROWN - 0.2,
  chamfer: SAIL_CHAMFER,
  cap: { t: SAIL_CAP, over: 0 },
  planes: { x: -32, y: CROWN + 5, size: [3.4, 0.4, 3] },
});

// "Ballast tanks under the turn of the hull inside its plan": a drum a side
// on the lower shoulder abaft the banks' knees, outboard of the skeg.
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  r: 2.0,
  sink: 0.6,
  cap: { length: 2.5, tip: 0.6, sink: 0.3 },
  tanks: [
    ['s', -21, 42, [-6.5, 9.5]],
    ['p', -21, 42, [-6.5, -9.5]],
  ],
  cut,
});

// "Two shrouded screws abreast under the stern abaft a skeg, a rudder abaft
// each, inside the hull's length": the block hangs from the keel flat under
// the parallel body's after end, the hubs run into its after face, and each
// ring hangs from the flat, its crown let into the plate; the builder
// refuses one that is not. The flat is the parallel body's: under the
// stern's taper the keel rises, and a ring there would hang clear of it.
const SCREW = { x: -49.6, z: 4, R: 2.6, tube: 0.35 };
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-48, -36], half: 5.4, y: [-CROWN - 5.5, -CROWN + 0.5] },
  screws: {
    x: SCREW.x,
    y: -CROWN + 0.05 - SCREW.R - SCREW.tube,
    z: [-SCREW.z, SCREW.z],
    under: { y: -CROWN, half: hull.flat, x: HULL.x },
    shroud: { R: SCREW.R, tube: SCREW.tube },
    hub: { x: [-51.2, -47], r: [0.5, 1.1] },
    blades: { x: SCREW.x - 0.2, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: [-56.5, -52.2], y: [-CROWN - 5.3, -TAIL.half[1] - 0.15], z: [-SCREW.z, SCREW.z], t: 0.5 },
  cut,
});

// The patchwork, in value, and all of it abaft the banks: "abaft the banks
// the flanks carry plate and nothing else". On each flank plates over a
// rivet row, no two alike port and starboard and none across a frame; on
// each shoulder plates inboard of a rivet row down its outboard edge.
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [14, 3.8], [-19.5, 0.2], 1],
    ['flank_plate_s1', 'rust', [9, 3.4], [-40, -0.1], 1],
    ['flank_plate_p0', 'rust', [12, 3.6], [-19, 0.1], -1],
    ['flank_plate_p1', 'grey', [10, 3.6], [-41, 0.3], -1],
    ['flank_plate_p2', 'grey', [5, 3], [-2, 0.4], -1],
  ],
});
const RANK = Array.from({ length: 9 }, (_, i) => -46 + i * 6).filter(clearOfFrames);
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_s${i}`, 'grey', [0.7, 0.7], [x, -2.5], 1]),
    ...RANK.map((x, i) => [`rivet_p${i}`, 'grey', [0.7, 0.7], [x, -2.5], -1]),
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
    ['shoulder_plate_s0', 'grey', [9, 3], [-20, 8.2]],
    ['shoulder_plate_s1', 'rust', [6, 2.8], [-44, 8]],
    ['shoulder_plate_s2', 'rust', [5, 2.6], [12, 7.8]],
    ['shoulder_plate_p0', 'rust', [8, 3], [-15, -8.1]],
    ['shoulder_plate_p1', 'grey', [7, 2.8], [-42, -8.3]],
    ['shoulder_plate_p2', 'grey', [4, 2.6], [15, -7.9]],
  ],
});

// The crown's flat: two patches, four seams and a dogged crew hatch between
// the sail and the pump casing and abaft the sail; a patch and a hatch
// between the pipe runs ahead of the casing; a patch and a hatch on the
// casing's own crown.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'grey', [4, 3], [-22.2, 1.4]],
    ['crown_patch_1', 'rust', [4, 2.6], [-44.5, -1.6]],
    ['crown_patch_2', 'rust', [3.6, 2.4], [10.5, -0.4]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [-48.5, -40.5, -25.2, -19.2], length: 9, w: 0.4, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.0,
  h: 0.35,
  wheel: { R: 0.6, t: 0.1 },
  hatches: [['crew_hatch', [-22.2, -2.6]]],
  cut,
});
bathyarch.deckPlates(root, { rust }, {
  on: 'pump_casing',
  t: 0.25,
  plates: [['casing_patch', 'rust', [4, 2.4], [-7, 0.7]]],
});

// "The sail's ports boxed out of its walls": three a side under the cap. A
// port is boxed out of a wall's straight run, which ends where the fore
// corners' chamfer begins (the Bulwark's guard, #2030 review).
const PORT_LAND = 0.2;
const SAIL_PORTS = [-36.3, -33.25, -30.2];
const SAIL_PORT = [1.8, 1.1];
for (const x of SAIL_PORTS)
  if (x - SAIL_PORT[0] / 2 < SAIL.x[0] + PORT_LAND || x + SAIL_PORT[0] / 2 > SAIL.x[1] - SAIL_CHAMFER - PORT_LAND)
    throw new Error(`furnace: a sail port at ${x} runs past the wall's straight run`);
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...SAIL_PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], 1]),
    ...SAIL_PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], -1]),
  ],
});

// "Two raised vent gratings on the stern's lip, and one mark at the bow":
// the gratings on the stern's crown, inside its flat where it is narrowest;
// the lamp on the bow's crown to starboard, in the water between the keel
// ladder and the starboard one, where nothing lies over it.
const VENT = { size: [2.2, 0.9, 2.4], x: -55.8, z: 2.1 };
const flatAt = (x) => hull.flat * (1 + ((TAIL.half[0] / FLANK - 1) * (HULL.x[0] - x)) / TAIL.length);
if (VENT.z + VENT.size[2] / 2 > flatAt(VENT.x - VENT.size[0] / 2) || VENT.x - VENT.size[0] / 2 < STERN)
  throw new Error("furnace: a vent grating overhangs the stern's crown");
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull_stern',
  lamps: [
    ['engine_vent_s', VENT.size, [VENT.x, VENT.z]],
    ['engine_vent_p', VENT.size, [VENT.x, -VENT.z]],
  ],
});
const BOW_LAMP = { size: [1.2, 0.4, 2.2], x: 33, z: 3.2 };
const overLadder = (z) => LADDERS.some(([, lz]) => Math.abs(z - lz) < LINE.dz + LINE.r + 0.1);
if (overLadder(BOW_LAMP.z - BOW_LAMP.size[2] / 2) || overLadder(BOW_LAMP.z + BOW_LAMP.size[2] / 2) || overLadder(BOW_LAMP.z))
  throw new Error('furnace: the bow lamp lies under a ladder');
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', BOW_LAMP.size, [BOW_LAMP.x, BOW_LAMP.z]]] });

// Metre-true as drawn: 115 from the pressure hull's stern face to the
// burner hoods' forward edges, so the scale this returns is 1 and the root
// carries nothing.
const k = metreTrue(root, L, { drawn: L });
if (Math.abs(k - 1) > 1e-6) throw new Error(`consortium_furnace: root scale ${k}, expected 1`);

await exportGlb(root, 'furnace-bathyarch.glb', { trim: bathyarch.TRIM });
