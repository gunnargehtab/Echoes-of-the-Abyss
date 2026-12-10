import { THREE, add, bothSides, box, exportGlb, metreTrue } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the bow band's face at +60, the pressure hull's stern face at −60. */
const L = 120;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_broadside';

// THE CASINGS' STATIONS, which the frames are set out from: each casing's
// drum begins at its breech station and is carried on two saddles, and a
// saddle foots on a frame, so between saddles the water is measured off
// bare flank.
const TOE = (7 * Math.PI) / 180;
const CASING = { r: 3, length: 34, gap: 0.5, breech: [12, -30] };
const SADDLE = { at: [[3, 5], [20, 5]], h: 4, dy: -0.4, sink: 0.4 };
const SADDLE_X = CASING.breech.flatMap((b) => SADDLE.at.map(([u, len]) => b + u + len / 2)).sort((a, b) => a - b);

// One box pressure hull, a slab: 32 m in beam and 14 m deep, its four
// chines chamfered. The forward 12 m, a tenth of the length, is drawn in to
// a blunt bow face 12 m wide under the bow plate; the after 5 m to a stern
// face 26 m wide. Each end keeps the section's own aspect, so every facet
// of it is flat (the Tender's reason). Five frames in older plate: one
// under each pair of saddles and one at the after end of the parallel body.
const HALF = [16, 7];
const ASPECT = HALF[1] / HALF[0];
const PLATE = 0.4;
// The bow plate stops BAND short of the bow, so the hazard band stands
// proud of it (the Freighter's reason, `bowPlate`).
const BAND = 0.1;
const FACE = BOW - PLATE;
const HEAD = { length: 12, half: [6, 6 * ASPECT] };
const TAIL = { length: 5, half: [13, 13 * ASPECT] };
const HULL = { x: [STERN + TAIL.length, FACE - HEAD.length] };
const FRAME = { x: [-53.5, ...SADDLE_X], w: 0.9, proud: 0.3 };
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
/** The crown's flat, half its width, at a station: the parallel body's, drawn in with each end. */
const flatAt = (x) =>
  hull.flat *
  (x > HULL.x[1]
    ? 1 + ((HEAD.half[0] / FLANK - 1) * (x - HULL.x[1])) / HEAD.length
    : x < HULL.x[0]
      ? 1 + ((TAIL.half[0] / FLANK - 1) * (HULL.x[0] - x)) / TAIL.length
      : 1);
/** The keel's flat under the stern: it rises with the taper. */
const keelAt = (x) => -(x < HULL.x[0] ? HALF[1] + ((TAIL.half[1] - HALF[1]) * (HULL.x[0] - x)) / TAIL.length : HALF[1]);
const clearOfFrames = (x0, x1, by = 0.2) => !FRAME.x.some((f) => x1 > f - FRAME.w / 2 - by && x0 < f + FRAME.w / 2 + by);

// "A bow plate and a hazard band standing proud across it": the plate on
// the bow's face inside its edges, the band across the plate with its ends
// on the face past the plate's, its own face the bow at +60.
bathyarch.bowPlate(root, { grey, amber }, {
  plate: { at: [FACE + (PLATE - BAND - 0.2) / 2, 0, 0], size: [PLATE - BAND + 0.2, 4.2, 10.4] },
  band: { at: [BOW - 0.25, 0.9, 0], size: [0.5, 1.0, 11.2] },
});

// THE CASINGS (the header): four tubes outside the pressure hull, two a
// side in tandem, each toed 7° outboard and carried on two saddles with
// water under the rest of it. The law's 4 m is measured off the frames.
const HOOP = { t: 1.5, r: 3.35, width: 1.6 };
const BANDS = { r: 3.25, width: 1.2, t: [...SADDLE.at.map(([u, len]) => (u + len / 2) / Math.cos(TOE)), 14.1, 29.3].sort((a, b) => a - b) };
const TAIL_END = { flange: { r: 3.2, width: 0.8, proud: 0.1 }, door: { r: 2.75, h: 0.5 }, hub: { r: 0.25, length: 0.9, sink: 0.2 }, wheel: { R: 0.9, t: 0.14, stand: 0.6 } };
const MUZZLE = { flange: { r: 3.2, width: 0.8, proud: 0.1 }, door: { r: 2.75, h: 0.5 }, hinge: { r: 0.35, h: 4.2, inset: 2.5 } };
// The toe is arithmetic: the after tube's path runs parallel to the
// forward casing's axis, the two breeches' spacing times sin(toe) outboard
// of it, and has to pass the widest thing at that casing's tail, its hoop,
// by a torpedo's half-width and a metre to spare.
const TORPEDO = 0.8;
const PASS = (CASING.breech[0] - CASING.breech[1]) * Math.sin(TOE) - HOOP.r - TORPEDO / 2;
if (PASS < 1) throw new Error(`broadside: the after tube's path clears the forward casing's hoop by ${PASS} m, under 1`);
if (SADDLE_X.some((x) => !FRAME.x.includes(x))) throw new Error('broadside: a saddle foots on no frame');
if (SADDLE.dy + SADDLE.h / 2 > hull.sheer || SADDLE.dy - SADDLE.h / 2 < -hull.sheer) throw new Error('broadside: a saddle does not land on the vertical flank');
if (CASING.r > hull.sheer) throw new Error("broadside: a casing stands taller than the flank's vertical face");
const casings = bathyarch.tubeCasings(root, { black, grey, rust, lampM: vent }, {
  r: CASING.r, y: 0, flank: FLANK, beside: RING, gap: CASING.gap, toe: TOE,
  casings: CASING.breech.map((breech, i) => ({ tag: `${i}`, breech, length: CASING.length })),
  bands: BANDS,
  tail: TAIL_END,
  hoopLamp: HOOP,
  muzzle: MUZZLE,
  saddles: SADDLE,
  cut,
});
// What a casing covers along the keel, breech fittings to muzzle door, and
// where the water under it is open: ahead of the after saddle's after end.
const SPAN = CASING.breech.map((b, i) => [b - 2, casings.at(`${i}`, CASING.length + MUZZLE.flange.proud + MUZZLE.door.h, -MUZZLE.door.r)[0]]);
const abreast = (x0, x1) => SPAN.some(([a, f]) => x1 > a && x0 < f);
// No frame lies abreast a breech, where the hoop stands 0.27 m off bare
// flank: a ring 0.3 m proud there would graze it.
if (CASING.breech.some((b) => !clearOfFrames(b - 2, b + HOOP.t + HOOP.width / 2 + 1, 0))) throw new Error("broadside: a frame lies abreast a casing's breech");

// "Ballast tanks inside the plan": a drum a side on the lower shoulder,
// outboard of the skeg and inside the flank, so neither shows from above
// and nothing of them lies in the water under a casing.
const TANK = { x: -5, length: 66, r: 2.2, cap: 2.5 };
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  r: TANK.r,
  sink: 0.6,
  cap: { length: TANK.cap, tip: 0.6, sink: 0.3 },
  tanks: [
    ['s', TANK.x, TANK.length, [-6.5, 12.5]],
    ['p', TANK.x, TANK.length, [-6.5, -12.5]],
  ],
  cut,
});
// A cap ends in clear water, not against a frame: the drums run through
// three frames, which are mounts, and each end stands off the next one.
for (const end of [TANK.x - TANK.length / 2 - TANK.cap, TANK.x + TANK.length / 2 + TANK.cap])
  if (!clearOfFrames(end - 0.1, end + 0.1)) throw new Error(`broadside: a ballast cap ends at ${end}, on a frame`);

// "Two shrouded screws abreast under the stern abaft a skeg, a rudder abaft
// each, inside the hull's length": the block hangs from the keel flat under
// the parallel body's after end, the hubs run into its after face, and each
// ring hangs from the flat, its crown let into the plate; the builder
// refuses one that is not. The rudders end a metre inside the stern's face.
const SCREW = { x: -52.1, z: 4, R: 2.6, tube: 0.35 };
const RUDDER = { x: [STERN + 1, -54.7] };
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-50.5, -38.5], half: 5.4, y: [-CROWN - 5.5, -CROWN + 0.5] },
  screws: {
    x: SCREW.x,
    y: -CROWN + 0.05 - SCREW.R - SCREW.tube,
    z: [-SCREW.z, SCREW.z],
    under: { y: -CROWN, half: hull.flat, x: HULL.x },
    shroud: { R: SCREW.R, tube: SCREW.tube },
    hub: { x: [-53.7, -49.5], r: [0.5, 1.1] },
    blades: { x: SCREW.x - 0.2, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: RUDDER.x, y: [-CROWN - 5.3, keelAt(RUDDER.x[0]) + 0.2], z: [-SCREW.z, SCREW.z], t: 0.5 },
  cut,
});

// "On the crown a short sail aft with a plane a side": between the stern
// and the after casings' breeches, its cap flush with its walls so the
// ports' tops show, and the asset number across both walls abaft the
// planes, 0.05 m proud of each.
const SAIL = { x: [-47, -36], width: 5, height: 8 };
const SAIL_CHAMFER = 1.5;
const SAIL_CAP = 0.5;
const SAIL_TOP = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: CROWN - 0.2,
  chamfer: SAIL_CHAMFER,
  cap: { t: SAIL_CAP, over: 0 },
  planes: { x: -41, y: CROWN + 4.6, size: [3.4, 0.4, 3] },
});
const STENCIL = { x: -45.2, length: 2.2 };
if (STENCIL.x - STENCIL.length / 2 < SAIL.x[0] + 0.2 || STENCIL.x + STENCIL.length / 2 > SAIL.x[1] - SAIL_CHAMFER - 0.2)
  throw new Error("broadside: the sail's stencil runs past the wall's straight run");
add(root, 'stencil_sail', box(STENCIL.length, 0.7, SAIL.width + 0.1), amber, [STENCIL.x, CROWN + 2.4, 0]);

// The patchwork, in value. The flanks carry plate only where no casing
// lies abreast: abaft the after breeches and in the bare run between a
// muzzle and the breech ahead of it. "Nothing lies in [the water under a
// casing] but the two saddles", so a plate there is refused.
const FLANK_PLATES = [
  ['flank_plate_s0', 'grey', [15, 4.4], [-44.5, 0.3], 1],
  ['flank_plate_s1', 'rust', [4, 3.6], [7.4, -0.2], 1],
  ['flank_plate_p0', 'rust', [11, 4], [-47, -0.1], -1],
  ['flank_plate_p1', 'grey', [7, 4.6], [-36.5, 0.4], -1],
  ['flank_plate_p2', 'grey', [3.6, 3.2], [7.3, 0.3], -1],
];
for (const [name, , [l], [x]] of FLANK_PLATES) {
  if (abreast(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies abreast a casing`);
  if (!clearOfFrames(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies on a frame`);
}
bathyarch.beamPlates(root, { grey, rust }, { on: 'pressure_hull', t: 0.3, plates: FLANK_PLATES });
const FLANK_RIVETS = [-50, -46, -42, -38, -34, 5.5, 9].filter((x) => !abreast(x - 0.4, x + 0.4) && clearOfFrames(x - 0.4, x + 0.4));
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...FLANK_RIVETS.map((x, i) => [`rivet_s${i}`, 'grey', [0.7, 0.7], [x, -2.7], 1]),
    ...FLANK_RIVETS.map((x, i) => [`rivet_p${i}`, 'grey', [0.7, 0.7], [x, -2.7], -1]),
  ],
});

// On each shoulder four plates, no two alike port and starboard and none
// across a frame, inboard of a rivet row down its outboard edge.
const SHOULDER_PLATES = [
  ['shoulder_plate_s0', 'grey', [12, 4], [-16, 11]],
  ['shoulder_plate_s1', 'rust', [8, 3.6], [8, 11.4]],
  ['shoulder_plate_s2', 'grey', [7, 3.4], [40, 10.8]],
  ['shoulder_plate_s3', 'rust', [9, 3.8], [-44, 11.2]],
  ['shoulder_plate_p0', 'rust', [10, 4], [-15.5, -11.2]],
  ['shoulder_plate_p1', 'grey', [9, 3.6], [26, -11]],
  ['shoulder_plate_p2', 'grey', [8, 3.8], [-33, -11.4]],
  ['shoulder_plate_p3', 'rust', [6, 3.2], [3, -10.8]],
];
for (const [name, , [l], [x]] of SHOULDER_PLATES)
  if (!clearOfFrames(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies on a frame`);
bathyarch.deckPlates(root, { grey, rust }, { on: 'pressure_hull', t: 0.3, plates: SHOULDER_PLATES });
const SHOULDER_RIVETS = Array.from({ length: 25 }, (_, i) => -52 + i * 4).filter((x) => clearOfFrames(x - 0.4, x + 0.4, 0.4));
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_us${i}`, 'grey', [0.8, 0.8], [x, 15.2]]),
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_up${i}`, 'grey', [0.8, 0.8], [x, -15.2]]),
  ],
});

// "A dogged crew hatch forward, and between them plate patchworked
// older-under-newer and nothing else": on the crown's flat four patches
// and six seams between the sail and the hatch and abaft the sail, none on
// a frame and no seam across a patch.
const CROWN_PATCHES = [
  ['crown_patch_0', 'grey', [6, 4], [-18, 2.2]],
  ['crown_patch_1', 'rust', [5, 3.4], [6, -2.4]],
  ['crown_patch_2', 'grey', [4, 3], [26, 1.8]],
  ['crown_patch_3', 'rust', [3.6, 2.6], [-31, -2.4]],
];
const SEAMS = { x: [-50.5, -33.5, -12.5, 12, 21.5, 44.5], length: 11, w: 0.4 };
for (const [name, , [l, w], [x, z]] of CROWN_PATCHES) {
  if (!clearOfFrames(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies on a frame`);
  if (Math.abs(z) + w / 2 > hull.flat) throw new Error(`broadside: ${name} runs off the crown's flat`);
  if (SEAMS.x.some((s) => s + SEAMS.w / 2 + 0.2 > x - l / 2 && s - SEAMS.w / 2 - 0.2 < x + l / 2)) throw new Error(`broadside: a seam crosses ${name}`);
}
for (const s of SEAMS.x) {
  if (!clearOfFrames(s - SEAMS.w / 2, s + SEAMS.w / 2)) throw new Error(`broadside: the seam at ${s} lies on a frame`);
  if (s + SEAMS.w / 2 > SAIL.x[0] - 0.2 && s - SEAMS.w / 2 < SAIL.x[1] + 0.2) throw new Error(`broadside: the seam at ${s} runs under the sail`);
}
bathyarch.deckPlates(root, { grey, rust }, { on: 'pressure_hull', t: 0.25, plates: CROWN_PATCHES });
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: SEAMS.x, length: SEAMS.length, w: SEAMS.w, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.1,
  h: 0.4,
  wheel: { R: 0.65, t: 0.1 },
  hatches: [['crew_hatch', [41, -2.6]]],
  cut,
});

// "The sail's ports boxed out of its walls": three a side under the cap. A
// port is boxed out of a wall's straight run, which ends where the fore
// corners' chamfer begins (the Bulwark's guard, #2030 review).
const PORT_LAND = 0.2;
const SAIL_PORTS = [-45.3, -42.25, -39.2];
const SAIL_PORT = [1.8, 1.1];
for (const x of SAIL_PORTS)
  if (x - SAIL_PORT[0] / 2 < SAIL.x[0] + PORT_LAND || x + SAIL_PORT[0] / 2 > SAIL.x[1] - SAIL_CHAMFER - PORT_LAND)
    throw new Error(`broadside: a sail port at ${x} runs past the wall's straight run`);
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...SAIL_PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], 1]),
    ...SAIL_PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], -1]),
  ],
});

// "Two raised vent gratings on the stern's lip, and one mark at the bow":
// the gratings on the stern's crown inside its flat, the lamp on the bow's
// crown on the keel, each wholly on the facet that carries it.
const VENT = { size: [2.2, 0.9, 2.4], x: -58.3, z: 2.2 };
if (VENT.z + VENT.size[2] / 2 > flatAt(VENT.x - VENT.size[0] / 2) || VENT.x - VENT.size[0] / 2 < STERN || VENT.x + VENT.size[0] / 2 > HULL.x[0])
  throw new Error("broadside: a vent grating overhangs the stern's crown");
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull_stern',
  lamps: [
    ['engine_vent_s', VENT.size, [VENT.x, VENT.z]],
    ['engine_vent_p', VENT.size, [VENT.x, -VENT.z]],
  ],
});
const BOW_LAMP = { size: [1.2, 0.4, 2.6], x: 55, z: 0 };
if (BOW_LAMP.size[2] / 2 > flatAt(BOW_LAMP.x + BOW_LAMP.size[0] / 2) || BOW_LAMP.x - BOW_LAMP.size[0] / 2 < HULL.x[1] || BOW_LAMP.x + BOW_LAMP.size[0] / 2 > FACE)
  throw new Error("broadside: the bow lamp overhangs the bow's crown");
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', BOW_LAMP.size, [BOW_LAMP.x, BOW_LAMP.z]]] });

// Metre-true as drawn: 120 from the stern's face to the bow band's, so the
// scale this returns is 1 and the root carries nothing.
const k = metreTrue(root, L, { drawn: L });
if (Math.abs(k - 1) > 1e-6) throw new Error(`consortium_broadside: root scale ${k}, expected 1`);

await exportGlb(root, 'broadside-bathyarch.glb', { trim: bathyarch.TRIM });
