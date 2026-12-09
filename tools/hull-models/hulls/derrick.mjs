/**
 * HEADER PENDING — written after the model is measured.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 120;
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
root.name = 'consortium_derrick';

// One box pressure hull, its four chines chamfered, squared at both ends:
// drawn in over 5 m to a bow face 28 m wide behind the rubbing strake, and
// over 4 m to a stern face 30 m wide. Six frames in older plate: one near
// each end of the parallel body, one under each of the frame's cross
// girders where its legs foot, and two between them and the ends, none
// under a lamp.
const HALF = [18, 8];
// Each end keeps the section's own aspect, so every facet of it is flat:
// kit.mjs `sweep` cuts a twisted quad on one diagonal, port and starboard
// unalike (the Tender's header).
const ASPECT = HALF[1] / HALF[0];
const STRAKE = 0.4;
const HEAD = { length: 5, half: [14, 14 * ASPECT] };
const TAIL = { length: 4, half: [15, 15 * ASPECT] };
const HULL = { x: [STERN + TAIL.length, BOW - STRAKE - HEAD.length] };
const FRAME = { x: [-54.5, -27, -18.5, 18.5, 45, 54], w: 0.9, proud: 0.3 };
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

// "A squared bow with a rubbing strake across it": one hazard bar across
// the bow's face, let 0.1 m into it, and its forward face is the bow.
bathyarch.bowPlate(root, { grey, amber }, {
  band: { at: [BOW - 0.25, 1.5, 0], size: [0.5, 1.4, 2 * HEAD.half[0]] },
  names: { band: 'rubbing_strake' },
});
if (Math.abs(FACE + STRAKE - BOW) > 1e-9) throw new Error('derrick: the strake does not end at the bow');

// THE FRAME (the header): two box girders laid across the crown and carried
// out over the water, a side girder joining their ends each side, a leg at
// each corner footed back to the flank, and a window of open water inside
// it on each side. The law's 4 m is measured off the widest ring beside it,
// the two frames its legs foot on; no frame passes a window.
const RIG = { x: [-20, 20], out: 29, cross: 6, side: 5 };
const frame = bathyarch.outriggerFrame(root, { girder: grey, leg: grey, foot: rust, brace: rust, chock: rust, flood }, {
  x: RIG.x,
  out: RIG.out,
  y: [CROWN - 0.3, CROWN + 2.7],
  cross: RIG.cross,
  side: { w: RIG.side, y: [CROWN + 0.2, CROWN + 2.4], sink: 0.3 },
  hull: FLANK,
  beside: RING,
  legs: { t: 2.6, inset: 0.2, foot: -3.8, sink: 0.3 },
  feet: { size: [2.0, 1.6], y: -2.6, sink: 0.3 },
  braces: { t: 1.0, sink: 0.3 },
  chocks: { z: 13, w: 2.4, foot: 4.8, sink: 0.2, inset: 0.6 },
  floods: { count: 3, size: [4.5, 0.5, 2.2] },
});
const WINDOW = frame.window;
if (FRAME.x.some((x) => x + FRAME.w / 2 > WINDOW.x[0] && x - FRAME.w / 2 < WINDOW.x[1]))
  throw new Error('derrick: a frame passes a window, and its 4 m is measured off the flank');

// "Slung in it from a cradle rail the listening array: a rank of four bare
// hydrophone drums hanging on cables in each window, eight in all": the
// rail down the middle of each window from girder to girder, the drums at
// two drops by turns, and the hard lamp on the rail's middle.
bathyarch.drumCradle(root, { rail: rust, cable: black, drum: rust, lamp: flood }, {
  x: WINDOW.x,
  z: (WINDOW.z[0] + WINDOW.z[1]) / 2,
  window: [RING, WINDOW.z[1]],
  rail: { w: 1, h: 1, top: CROWN + 2.0, sink: 0.3 },
  drums: { count: 4, r: 1.6, h: 3.2, drops: [3.0, 4.6] },
  cable: { r: 0.2, sink: 0.2 },
  lamp: { size: [3, 0.5, 1.6] },
  cut,
});

// "A pile hammer stowed vertical against the port after leg, head down":
// abaft the leg, its head against the leg's after face and its shaft held
// by a keeper to the leg and one to the cross girder.
const LEG = frame.leg;
const HAMMER = { x: LEG.x[0] - LEG.t / 2 + 0.1 - 1.6, z: -LEG.z };
bathyarch.stowedHammer(root, { head: rust, shaft: grey, clamp: rust }, {
  at: [HAMMER.x, HAMMER.z],
  head: { size: [3.2, 3.0, 2.8], foot: -3.8 },
  shaft: { t: 1.4, top: CROWN + 8.5, sink: 0.2 },
  clamps: [
    { y: 2.6, to: LEG.x[0] - LEG.t / 2 + 0.4, size: [0.8, 2.0] },
    { y: CROWN + 1.2, to: RIG.x[0] + 0.4, size: [0.8, 2.0] },
  ],
});

// "The single gun forward of the frame in an open barbette on the crown,
// short and thick, no shield, the plating scuffed bare in a ring around it."
bathyarch.barbette(root, { black, grey, rust, amber }, {
  x: 36, foot: CROWN, r: 5, barrel: { x: 45, length: 11 }, cut,
});

// "Behind the frame the plant: a riveted machinery casing narrower than the
// hull, a raked louvred hood down each side and one stack, the sail standing
// out of its forward end." The casing stands on the crown's flat; each hood
// leans from its wall down to a foot on the shoulder, just past the flat.
const PLANT = { x: -40, length: 30, beam: 10, height: 4 };
const EAVE = PLANT.beam / 2 + 0.5;
const UNDER = CROWN - 0.2 + PLANT.height - 0.2;
const plant = bathyarch.machineryCasing(root, { black, grey, vent }, {
  x: PLANT.x,
  y: CROWN - 0.2 + PLANT.height / 2,
  length: PLANT.length,
  height: PLANT.height,
  beam: PLANT.beam,
  gratings: { x: [-47, -44.8, -42.6, -40.4, -38.2, -36], size: [1.6, 0.4, 7] },
  louvres: {
    count: 5, y: UNDER - 2.9, pitch: 0.6, z: EAVE, step: 0.5, tilt: 0.611, blade: [0.15, 0.9],
    deck: CROWN - 0.3, well: { t: 2.2 },
  },
});
const ROOF = plant.top;
const STACK = { x: -51.5, z: 1.6, height: 6.5 };
bathyarch.stack(root, rust, { name: 'stack', at: [STACK.x, ROOF - 0.3 + STACK.height / 2, STACK.z], r: 2.0, rTop: 1.7, height: STACK.height, cut });
bathyarch.stackBand(root, amber, { name: 'stack_band', at: [STACK.x, ROOF + 4.2, STACK.z], r: 2.1, h: 0.8, cut });
bathyarch.stackBand(root, flood, { name: 'stack_throat', at: [STACK.x, ROOF - 0.3 + STACK.height + 0.2, STACK.z], r: 1.9, h: 1.0, cut });

// The sail stands on the crown through the casing's forward end, its
// chamfered face ahead of the casing's; a plane a side over the roof.
const SAIL = { x: [-33, -24.2], width: 5, foot: CROWN - 0.2, top: ROOF + 7.5 };
const CAP = 0.5;
bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  x: SAIL.x,
  width: SAIL.width,
  foot: SAIL.foot,
  height: SAIL.top - CAP - SAIL.foot,
  chamfer: 1.4,
  cap: { t: CAP, over: 0 },
  planes: { x: -28.5, y: ROOF + 4, size: [3.4, 0.4, 3] },
});

// "A square stern over two shrouded screws": a skeg under the after hull,
// a screw each side of the keel abaft its face and under the stern's
// overhang, and a rudder abaft each.
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-54, -41], half: 7.5, y: [-13.3, -7] },
  screws: {
    x: -55.3,
    y: -10.6,
    z: [-4.4, 4.4],
    shroud: { R: 2.6, tube: 0.35 },
    hub: { x: [-56.8, -53], r: [0.5, 1.1] },
    blades: { x: -55.5, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: [STERN, -57.4], y: [-13.2, -6.2], z: [-4.4, 4.4], t: 0.5 },
  cut,
});

// The patchwork, in value. On the flanks a plate or two a side over a rivet
// row, one of them behind each rank of drums, no two alike port and
// starboard; on the shoulders plates clear of the girders, and a rivet row
// down each outboard edge.
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
const clearOfRig = (x) => Math.abs(x) < RIG.x[1] - RIG.cross - 0.6 || Math.abs(x) > RIG.x[1] + 0.6;
const RANK = Array.from({ length: 27 }, (_, i) => -52 + i * 4).filter(clearOfFrames).filter(clearOfRig);
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [14, 4.4], [34, 0.4], 1],
    ['flank_plate_s1', 'rust', [10, 4], [-2, -0.3], 1],
    ['flank_plate_s2', 'grey', [12, 4.6], [-40, 0.2], 1],
    ['flank_plate_p0', 'rust', [12, 4.2], [38, -0.2], -1],
    ['flank_plate_p1', 'grey', [8, 4], [5, 0.4], -1],
    ['flank_plate_p2', 'rust', [16, 4.6], [-38, 0.3], -1],
  ],
});
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_s${i}`, 'grey', [0.8, 0.8], [x, -3.0], 1]),
    ...RANK.map((x, i) => [`rivet_p${i}`, 'grey', [0.8, 0.8], [x, -3.0], -1]),
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_us${i}`, 'grey', [0.8, 0.8], [x, 16.8]]),
    ...RANK.map((x, i) => [`rivet_up${i}`, 'grey', [0.8, 0.8], [x, -16.8]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'grey', [12, 5], [33, 13]],
    ['shoulder_plate_s1', 'rust', [8, 4], [4, 13.4]],
    ['shoulder_plate_s2', 'grey', [9, 4.4], [-33, 12.8]],
    ['shoulder_plate_s3', 'rust', [6, 4], [-48, 13.6]],
    ['shoulder_plate_p0', 'rust', [10, 4.6], [38, -13.2]],
    ['shoulder_plate_p1', 'grey', [7, 4], [-6, -13]],
    ['shoulder_plate_p2', 'rust', [11, 4.4], [-36, -13.4]],
    ['shoulder_plate_p3', 'grey', [5, 3.6], [49, -14]],
  ],
});
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [1.2, 4], [57.2, 9.5]],
    ['stencil_bow_p', 'amber', [1.2, 4], [57.2, -9.5]],
  ],
});

// The crown's flat between the cross girders and abaft the frame: two
// patches, three seams and two dogged hatches.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'rust', [5, 3.4], [10, -3.6]],
    ['crown_patch_1', 'grey', [4, 3], [-10.5, 3.4]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [-22.3, -6, 6], length: 12, w: 0.4, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.0,
  h: 0.35,
  wheel: { R: 0.6, t: 0.1 },
  hatches: [
    ['crown_hatch_s', [10.5, 3.2]],
    ['crown_hatch_p', [-10.5, -3.2]],
  ],
  cut,
});

// The girders' own plate: a patch or two in older plate on each, and a
// rivet row down each edge of every top face, clear of the work floods.
const GIRDER_F = (RIG.x[1] + RIG.x[1] - RIG.cross) / 2;
const SIDE_Z = RIG.out - RIG.side / 2;
bathyarch.deckPlates(root, { rust, black }, {
  on: 'frame_girder_f',
  t: 0.25,
  plates: [
    ['girder_patch_f0', 'rust', [4, 8], [GIRDER_F, -18]],
    ['girder_patch_f1', 'black', [3.6, 5], [GIRDER_F, 9]],
  ],
});
bathyarch.deckPlates(root, { rust, black }, {
  on: 'frame_girder_a',
  t: 0.25,
  plates: [
    ['girder_patch_a0', 'rust', [4, 6], [-GIRDER_F, 20]],
    ['girder_patch_a1', 'black', [3.4, 7], [-GIRDER_F, -6]],
  ],
});
bathyarch.deckPlates(root, { rust }, { on: 'frame_girder_s', t: 0.25, plates: [['girder_patch_s0', 'rust', [3.4, 3], [4.67, SIDE_Z]]] });
bathyarch.deckPlates(root, { black }, { on: 'frame_girder_p', t: 0.25, plates: [['girder_patch_p0', 'black', [3.4, 3], [-4.67, -SIDE_Z]]] });
const ACROSS = Array.from({ length: 10 }, (_, i) => -27 + i * 6);
for (const [on, tag, x] of [['frame_girder_f', 'f', GIRDER_F], ['frame_girder_a', 'a', -GIRDER_F]])
  bathyarch.deckRivets(root, black, {
    on,
    name: 'girder_rivet',
    size: [0.7, 0.4, 0.7],
    rows: ACROSS.map((z, k) => ({ tag: `${tag}${k}_`, z, stations: [x - RIG.cross / 2 + 0.6, x + RIG.cross / 2 - 0.6] })),
  });
const ALONG = Array.from({ length: 7 }, (_, i) => -12 + i * 4);
for (const [on, tag, sgn] of [['frame_girder_s', 's', 1], ['frame_girder_p', 'p', -1]])
  bathyarch.deckRivets(root, black, {
    on,
    name: 'girder_rivet',
    size: [0.7, 0.4, 0.7],
    rows: [
      { tag: `${tag}i`, z: sgn * (RIG.out - RIG.side + 0.6), stations: ALONG },
      { tag: `${tag}o`, z: sgn * (RIG.out - 0.6), stations: ALONG },
    ],
  });
bathyarch.deckRivets(root, black, {
  on: 'casing_roof',
  name: 'casing_rivet',
  size: [0.7, 0.4, 0.7],
  rows: [
    { tag: 's', z: 4.9, stations: Array.from({ length: 9 }, (_, i) => -53 + i * 3.25) },
    { tag: 'p', z: -4.9, stations: Array.from({ length: 9 }, (_, i) => -53 + i * 3.25) },
  ],
});

// "Sustained glow at rest": the work floods, the gratings, the louvres, the
// throat and the cradle lamps are above; here the six floods on the crown's
// flat, a pair ahead of the gun, a pair between the gun and the frame and a
// pair between the cross girders, and the four ports boxed out of the
// sail's walls under its cap, which is flush with them so their tops show.
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull',
  lamps: [
    ['crown_flood_0', [7, 0.5, 2.4], [50, 4.6]],
    ['crown_flood_1', [7, 0.5, 2.4], [50, -4.6]],
    ['crown_flood_2', [7, 0.5, 2.4], [24, 4.6]],
    ['crown_flood_3', [7, 0.5, 2.4], [24, -4.6]],
    ['crown_flood_4', [7, 0.5, 2.4], [0, 4.6]],
    ['crown_flood_5', [7, 0.5, 2.4], [0, -4.6]],
  ],
});
const PORTS = [-30.5, -27];
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', [1.8, 1.1], [x, SAIL.top - CAP - 0.9], 1]),
    ...PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', [1.8, 1.1], [x, SAIL.top - CAP - 0.9], -1]),
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'derrick-bathyarch.glb', { trim: bathyarch.TRIM });
