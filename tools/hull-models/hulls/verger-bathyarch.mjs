/**
 * The Verger, the Klaxon's — 100 m (docs/units.md, "The transports"; the
 * Verger block of docs/asset-prompts-3d.md Block 3, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The cohort's way down, 100 m — four berths of hull taken below the
 * Shelf line at PR-3 (SIG 14 idle, 26 cruise, 38 with a full hold; no
 * weapon; 800 hull). A deep-pressure hull, ribbed and domed … a head
 * plate, four bay plates behind it … the two amidships plates the widest,
 * and a stern plate drawn down to a single ducted drive. A short rostrum
 * on the keel … A listening dome forward. Four cohort bays set into its
 * belly behind pressure hatches low on the flanks, one to a bay plate,
 * alternating sides … Ballast tanks flanking a heavy keel. Lit low and
 * cold at the hatch rims and at a boss on the dome's crown; the doors
 * behind the rims stay dark until the bays are occupied" — said the
 * Consortium's way: a submarine that has been repaired rather than
 * replaced. The block pairs the kind with the Directorate, and the
 * paragraph under it owes another navy the ribbed pressure hull, the four
 * bays behind their hatches low on the flanks, the dome forward, the
 * tanks about the keel and the one ducted drive. The waists, the
 * antennae, the comb and the rank of limbs are the Directorate's rule,
 * and its cold light is this navy's amber.
 *
 * Built, not ported (#2029, off #2023). Until then this file drew four
 * cans of two radii, 6.5 and 9.5 m, in a row on a keel, with a bow block
 * and a duct: no sail, and nothing 4 m clear of a can, its hatches and
 * its fins reaching 2.5 m off the hold cans' flanks. Judged in the round
 * at `bec29450`, as #2029 asked before any redraw, it did not read as one
 * pressure hull with a sail. Every number below is a shape decision,
 * and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at 100 m along
 * +X, the hull axis at y = 0: the ram's point is the bow at +50 and the
 * duct's after face the stern at −50, 28.2 m across the locks, and 30.0 m
 * from the keel ribs' feet to the sail's cap. 194 parts, 4,658 triangles,
 * six materials: `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`,
 * `amber_lamp_unlit` and `amber_lamp`. No accent is named: the hull and
 * its four locks are drawn to both sides, port at −z (#642). What differs
 * side to side is inside the outline: the hatches' stations, the tanks,
 * the stripes, the stack and the patches.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the four bay locks, `fore_lock_s` and `_p` and `aft_lock_s` and `_p`
 * (`flankSlabs`). Each is one grey slab 18 m long and 4 m deep, its top
 * 1.5 m under the axis, from 8.2 m off the keel, inside the hull's skin,
 * to 14.1 m off it. The fore pair lies from x = +7 to +25 and the after
 * pair from −25 to −7, with 14 m of bare flank between them. Each fore
 * lock's leading outboard corner and each after lock's trailing one is
 * chamfered 2.4 m. The 4 m is measured off the widest ring that lies
 * beside a lock, not off the bare drum: a frame, 9.95 m off the keel,
 * passes each lock, at x = +12.5 and −13.5, and the lock's edge stands
 * 4.15 m clear of it. The script refuses a build under 4 off the frames.
 * Along the bay plates the lock is 4.35 m clear of their 9.75 m, and
 * 4.6 m clear of the drum's 9.5 m flank. Nothing on a lock stands
 * outboard of its edge.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The rostrum**, `bow_ram`: a six-facet grey cone 4.1 m long on a
 *   radius of 2.2 m, its base 0.1 m inside the head's face.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): one black drum of fourteen plates on a radius of
 *   9.5 m from x = −26 to +41, its crown the middle of a plate. A dished
 *   head in oxide plate draws in over 5 m to a face 6.5 m in radius.
 * - **The head plate and the four bay plates**, in value: `head_plate`
 *   and `bay_plate_0..3` (`hullSheaths`), five sheaths 0.25 m proud, the
 *   head plate 12.5 m long and each bay plate 11 m. The head plate and
 *   the first and last bay plates are oxide, and the two amidships are
 *   the newest grey. The ribs are four oxide ring frames 0.8 m wide and
 *   0.45 m proud, one in the black join ahead of each bay plate, at
 *   x = +26, +12.5, −0.5 and −13.5.
 * - **The listening dome** (`listeningTurret`): a grey skirt 7.6 m across
 *   at x = +33.5 on the head plate, standing 1.6 m out of it; a black
 *   dome on the skirt pressed to 0.6 of its radius, its crown 3.9 m over
 *   the plate's; four oxide ribs over it and ten rivets round the skirt;
 *   and the lit boss on its crown.
 * - **The walk and the sail**: `deck_walk`, 53 m of black plate 2.6 m
 *   wide on the crown, laid over all four frames, with an 8 m hazard
 *   stripe on it. The sail stands through it on the first bay plate:
 *   9.5 m long and 3.2 m wide, its black wall 7.0 m from a foot let 0.3 m
 *   into the hull, its two fore corners chamfered 1.2 m, under a grey
 *   cap. A black `stack` stands on the last bay plate 3.4 m to port.
 * - **The bays** (`lockHatches`): a pressure hatch on each lock's top,
 *   11.9 m off the keel: `hatch_s0` at x = +19, `hatch_p1` at +9.5,
 *   `hatch_s2` at −9.5 and `hatch_p3` at −19, each beside its own bay
 *   plate, alternating sides from starboard. Each is an oxide collar
 *   3.6 m across its face, standing 0.9 m over the lock; a door in the
 *   lamp family's unlit finish on the collar's face; the lit rim, a ring
 *   4.1 m across lying round the door; a grey dogging wheel on an oxide
 *   hub; and four black lugs round the collar.
 * - **The keel and the ballast tanks**: `keel` and six `keel_rib_*`
 *   (`ribbedKeel`), a black drum 56 m long from x = −22 to +34, 2.6 m in
 *   radius forward and 2.2 m aft, its crown 0.95 m inside the hull's
 *   belly, six oxide hoops round it. A grey tank either side of it under
 *   the turn of the hull (`keelTanks`), 2.2 m in radius, capped in oxide:
 *   the starboard 34 m long from −21 to +13, the port 28 m from −11 to
 *   +17. Neither shows from above.
 * - **The stern**: a cone in oxide plate, 14 m from the drum to a radius
 *   of 4 m at x = −40. Four grey fins on it (`sternFins`), 8.4 m long,
 *   the planes 8.0 m off the keel, inside the hull's beam, and the
 *   rudders 7.4 m above and below the axis. The duct on its end
 *   (`ductedDrive`): a grey tube 9.6 m across and 10.5 m long to the
 *   stern, three oxide vanes from its bore to a black hub, and three
 *   blades through the hub, each a diameter 8 m long.
 * - **The patchwork**: ten shell patches, grey, black and oxide, no two
 *   alike port and starboard; forty-two black rivets on the plates'
 *   shoulders; on each lock a patch at the station its hatch leaves
 *   empty, a seam and four rivets, and a hazard stripe across the inner
 *   end of the starboard fore lock and the port after one; on the walk
 *   three dogged hatches, three plates and four seams. No plate, seam or
 *   rivet lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 14 from tools/hull-maps/models.mjs):
 * "lit low … at the hatch rims and at a boss on the dome's crown" is
 * eight lamps, by the names the file carried before the redraw. The four
 * rims, `hatch_s0_rim`, `hatch_p1_rim`, `hatch_s2_rim` and
 * `hatch_p3_rim`, lie 0.6 m under the axis and face up. `dome_crown` is
 * the boss, a disc 2.4 m across 13.7 m over the axis. `port_a` lies on
 * the third bay plate's starboard shoulder at x = −8 and `port_b` on the
 * second's port shoulder at +5.5, each 4.9 m off the keel line, and
 * `bow_lamp` on the head's crown at +43.6. No lamp answers another
 * across the keel. The four doors are built unlit: the block lights them
 * with the bays occupied, a band the model at rest does not wear. The
 * boss is let 0.05 m into the dome's top and 0.14 m into the four ribs
 * where they cross under it, and meets those five parts. Each hatch rim
 * meets its collar and the door it frames; every other lamp meets only
 * the part it lies on (`contacts.mjs`). The bake read
 * raw E 10.71 and calibrated it to 1.21 against a target of 1.22, a gain
 * of ×0.114.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs verger-bathyarch` read
 * the baked map on 8 December 2026: mirror 1.00; fill 0.72; one notch
 * 32 % deep, the bare flank between the locks; no forked reach; no limb;
 * its nearest plan a Consortium hull, and no Consortium kind over 0.85.
 * The law sets the Consortium no waist band. The figures against other
 * hulls are not quoted here: they move when those hulls are redrawn
 * (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The bays are four locks, a pair forward and a pair aft.** The
 *   block sets its bays into the belly, where nothing breaks the
 *   outline. Here each bay is a lock standing off the flank, low, with
 *   its hatch on top. One lock a side amidships was drawn first, and the
 *   live scene read close to the Corvette, whose plan feature is a
 *   sponson at that station (the Consortium's SIZE CLASS block), so the locks stand
 *   either side of amidships and the flank between them is bare.
 * - **"Alternating sides" is the hatches' stations, inside a mirrored
 *   outline.** A lock stands on both flanks at each station and carries
 *   one hatch: forward, at its outer end to starboard and its inner end
 *   to port, and aft the other way. Four locks alternating sides were
 *   drawn too: the measure read a mirror of 0.92 and three notches 11 %
 *   deep, a Directorate body's count.
 * - **The hatches face up.** The file's stood on the cans' flanks facing
 *   outboard. A lock's top is "low on the flanks", 1.5 m under the axis,
 *   and a rim lying on it shows whole from above and from the conn.
 * - **The bay plates are sheaths and the ribs frames.** Segments go in
 *   value, as the Chorister's are two sheaths. "The two amidships plates
 *   the widest" is the two in the newest plate: a wider sheath is a step
 *   in the outline.
 * - **A radius of 9.5 m**, the widest drum of the four, for "a
 *   deep-pressure hull" of 800.
 * - **Clear of the frames, not of the drum.** At 14.1 m a lock clears
 *   the frame that passes it by 4.15 m.
 * - **The ballast tanks are under the hull, beside the keel**, as the
 *   block has them, and of unequal length and station as the file's
 *   were. They are not saddle tanks and add nothing to the plan.
 * - **The two ports and the bow lamp** are the file's, not the block's:
 *   the names are kept, the ports moved from the walk to a shoulder of
 *   each amidships bay plate and the bow lamp from the bow block to the
 *   head.
 * - **Four fins ahead of the duct.** The file had one a side.
 * - **The sail** is the law's, not the block's.
 * - **Not carried:** the file's bow block and its hazard band, its two
 *   hoops and its two pipe runs along the hold. The block's antennae,
 *   comb and limbs are the Directorate's, and this file never drew them.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 100;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const unlit = bathyarch.ink.amberLampUnlit();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_verger';

// One deep-pressure hull: a fourteen-plate black drum 19 m across, a dished
// head and a stern cone drawn down to the duct. The head plate and the four
// bay plates are five sheaths of plate round it, the two amidships the
// newest, and the ribs are four ring frames, one ahead of each bay plate.
const R = 9.5;
const HULL = { from: -26, to: 41 };
const HEAD = { length: 5, tip: 6.5 };
const CONE = { length: 14, tip: 4.0 };
const SHEATH = { proud: 0.25, head: [27.5, 40], bays: [[13.5, 24.5], [0.5, 11.5], [-12.5, -1.5], [-25.5, -14.5]] };
const FRAME = { x: [26, 12.5, -0.5, -13.5], w: 0.8, proud: 0.45 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: FRAME,
  cut,
});
bathyarch.hullSheaths(root, rust, { r: R, proud: SHEATH.proud, sheaths: [['head_plate', SHEATH.head]], cut });
SHEATH.bays.forEach((span, i) =>
  bathyarch.hullSheaths(root, i === 1 || i === 2 ? grey : rust, { r: R, proud: SHEATH.proud, sheaths: [[`bay_plate_${i}`, span]], cut })
);
const SKIN = R + SHEATH.proud;
const RING = R + Math.max(FRAME.proud, SHEATH.proud);
const CROWN = hull.crown;

// "A short rostrum on the keel": a ram on the head's face, its point the bow.
const RAM = { r: 2.2, length: 4.1 };
bathyarch.ramCone(root, grey, { r: RAM.r, length: RAM.length, at: [BOW - RAM.length / 2, 0, 0], cut });

// THE BAY LOCKS (the header): a lock on each flank fore and aft, four in
// all, one to a bay. The law's 4 m is measured off the widest ring beside a
// lock, a frame.
const LOCK = { z: [8.2, 14.1], y: [-5.5, -1.5], chamfer: 2.4 };
const FORE = { x: [7, 25] };
const AFT = { x: [-25, -7] };
const fore = bathyarch.flankSlabs(root, grey, { name: 'fore_lock', ...FORE, ...LOCK, chamfer: { fore: LOCK.chamfer }, beside: RING });
const aft = bathyarch.flankSlabs(root, grey, { name: 'aft_lock', ...AFT, ...LOCK, chamfer: { aft: LOCK.chamfer }, beside: RING });
const clear = Math.min(fore.clear, aft.clear);
if (clear < 4) throw new Error(`verger: the locks stand ${clear} m clear of the frames`);

// "Four cohort bays … behind pressure hatches low on the flanks, one to a
// bay plate, alternating sides": a hatch on each lock's top, starboard
// first, each beside its own bay plate and no two at one station.
const HATCH_Z = 11.9;
const BAYS = [
  ['hatch_s0', [19, HATCH_Z]],
  ['hatch_p1', [9.5, -HATCH_Z]],
  ['hatch_s2', [-9.5, HATCH_Z]],
  ['hatch_p3', [-19, -HATCH_Z]],
];
bathyarch.lockHatches(root, { collar: rust, door: unlit, rim: lampM, wheel: grey, hub: rust, lug: black }, {
  hatches: BAYS,
  top: LOCK.y[1],
  r: 1.8,
  proud: 0.9,
  sink: 0.5,
  tube: 0.25,
  wheel: { R: 0.7, t: 0.1 },
  hub: { r: 0.25, h: 0.45 },
  cut,
});

// "Ballast tanks flanking a heavy keel": the ribbed keel under the hull and
// a tank either side of it, of unequal length and station.
bathyarch.ribbedKeel(root, { keel: black, rib: rust }, {
  x: 6,
  y: -CROWN - 1.3,
  radii: [2.6, 2.2],
  length: 56,
  ribs: { count: 6, t: 0.3, proud: 0.22, inset: 3 },
  cut,
});
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  r: 2.2,
  sink: 0.6,
  cap: { length: 2.0, tip: 0.6, sink: 0.3 },
  tanks: [
    ['s', -4, 34, [-8, 5]],
    ['p', 3, 28, [-8, -5]],
  ],
  cut,
});

// The walk on the crown, and the sail through it on the first bay plate.
const WALK = { from: -24.5, to: 28.5, w: 2.6, t: 0.6 };
const WALK_TOP = CROWN + SHEATH.proud - 0.05 + WALK.t;
add(root, 'deck_walk', box(WALK.to - WALK.from, WALK.t, WALK.w), black, [(WALK.from + WALK.to) / 2, WALK_TOP - WALK.t / 2, 0]);
add(root, 'hazard_stripe', box(8, 0.12, 0.7), amber, [-6, WALK_TOP + 0.06, 0]);
bathyarch.sail(root, { wall: black, cap: grey }, {
  x: [14, 23.5],
  foot: CROWN - 0.3,
  height: 7.0,
  width: 3.2,
  chamfer: 1.2,
  cap: { t: 0.4, over: 0.2 },
});
add(root, 'stack', box(1.4, 3.4, 1.4), black, [-20, 9.6, -3.4]);

// "A listening dome forward", on the head plate, the lit boss on its crown.
bathyarch.listeningTurret(root, { grey, black, rust, lampM }, {
  on: 'head_plate',
  x: 33.5,
  r: 3.8,
  skirt: { h: 3.2, sink: 1.6 },
  squash: 0.6,
  ribs: { count: 4, t: 0.35 },
  rivets: { size: [0.6, 0.4, 0.6], below: 0.5, sink: 0.1 },
  crown: { r: 1.2, h: 0.4, sink: 0.05 },
  cut,
});

// "A stern plate drawn down to a single ducted drive": four fins on the
// cone ahead of the duct, inside the hull's beam, and the duct on its end.
bathyarch.sternFins(root, grey, { x: [-39.4, -31], t: 0.5, rudder: [1.0, 7.4], planes: [1.0, 8.0] });
bathyarch.ductedDrive(root, { grey, black, rust }, {
  stern: STERN,
  length: 9.5,
  r: 4.8,
  wall: 0.6,
  sink: 1.0,
  hub: { r: 1.3, length: 10.5 },
  vanes: { count: 3, phase: 0.5, chord: 1.6, t: 0.4, x: -45.5 },
  blades: { count: 3, pitch: Math.PI / 3, size: [0.3, 8.0, 1.0], x: -48.4 },
  cut,
});

// The patchwork, in value.
const PATCH = [
  ['head_plate', ['shell_patch_0', 'grey', [2.6, 2.2], [30, -51.4]], ['shell_patch_1', 'black', [2.2, 1.8], [38, 25.7]]],
  ['bay_plate_0', ['shell_patch_2', 'grey', [2.8, 2.2], [21.5, 51.4]], ['shell_patch_3', 'black', [2.4, 2.0], [16, -25.7]]],
  ['bay_plate_1', ['shell_patch_4', 'rust', [2.8, 2.2], [8, 25.7]], ['shell_patch_5', 'black', [2.2, 1.8], [3, -51.4]]],
  ['bay_plate_2', ['shell_patch_6', 'black', [2.6, 2.2], [-3.5, -25.7]], ['shell_patch_7', 'rust', [2.4, 2.0], [-10, 51.4]]],
  ['bay_plate_3', ['shell_patch_8', 'grey', [2.8, 2.2], [-17, 25.7]], ['shell_patch_9', 'black', [2.2, 1.8], [-23, 51.4]]],
];
for (const [on, ...plates] of PATCH) bathyarch.shellPlates(root, { grey, black, rust }, { on, r: SKIN, t: 0.25, plates });
const RIVETS = [
  ['head_plate', { tag: 'hs', deg: 51.4, stations: [29, 31, 33, 35, 37, 39] }, { tag: 'hp', deg: -51.4, stations: [33, 35, 37, 39] }],
  ['bay_plate_0', { tag: '0s', deg: 51.4, stations: [15, 17, 19] }, { tag: '0p', deg: -51.4, stations: [15, 17, 19, 21, 23] }],
  ['bay_plate_1', { tag: '1s', deg: 51.4, stations: [2, 4, 6, 8, 10] }, { tag: '1p', deg: -51.4, stations: [6, 8, 10] }],
  ['bay_plate_2', { tag: '2s', deg: 51.4, stations: [-3, -5, -7] }, { tag: '2p', deg: -51.4, stations: [-3, -5, -7, -9, -11] }],
  ['bay_plate_3', { tag: '3s', deg: 51.4, stations: [-16, -18, -20] }, { tag: '3p', deg: -51.4, stations: [-16, -18, -20, -22, -24] }],
];
for (const [on, ...rows] of RIVETS) bathyarch.shellRivets(root, black, { on, r: SKIN, size: 0.45, rows });

// Each lock's own plate: a patch beside the hatch's empty station, a seam
// across it, a rivet row along its inboard edge, and a hazard stripe at the
// square end of the two locks whose hatch stands at the other.
const LOCK_TOP = [
  ['fore_lock_s', 's0', 1, 11.5, [10, 13, 15, 23], 14.8],
  ['fore_lock_p', 'p1', -1, 18.5, [13.5, 15.5, 21, 23], 14.2],
  ['aft_lock_s', 's2', 1, -18.5, [-13.5, -15.5, -21, -23], -14.2],
  ['aft_lock_p', 'p3', -1, -11.5, [-10, -13, -15, -23], -14.8],
];
for (const [on, tag, sgn, patchX, stations, seamX] of LOCK_TOP) {
  bathyarch.deckPlates(root, { rust, black }, {
    on,
    t: 0.2,
    plates: [[`lock_patch_${tag}`, sgn > 0 ? 'rust' : 'black', [2.4, 1.8], [patchX, sgn * HATCH_Z]]],
  });
  bathyarch.plateSeams(root, black, { on, name: `lock_seam_${tag}`, stations: [seamX], z: sgn * 12.3, length: 2.8, w: 0.3, h: 0.15 });
  bathyarch.deckRivets(root, black, { on, name: 'lock_rivet', size: [0.45, 0.3, 0.45], rows: [{ tag, z: sgn * 10.3, stations }] });
}
add(root, 'lock_stripe_s', box(0.8, 0.12, 3.6), amber, [8.3, LOCK.y[1] + 0.06, 12.1]);
add(root, 'lock_stripe_p', box(0.8, 0.12, 3.6), amber, [-8.3, LOCK.y[1] + 0.06, -12.1]);

// The walk's own: three dogged hatches, three plates and four seams.
bathyarch.deckHatches(root, { hatch: rust, wheel: grey }, {
  on: 'deck_walk',
  r: 0.8,
  h: 0.3,
  wheel: { R: 0.45, t: 0.08 },
  hatches: [
    ['walk_hatch_a', [-22.5, 0]],
    ['walk_hatch_m', [3, 0.1]],
    ['walk_hatch_f', [26.5, 0]],
  ],
  cut,
});
bathyarch.deckPlates(root, { rust, grey }, {
  on: 'deck_walk',
  t: 0.2,
  plates: [
    ['walk_plate_0', 'rust', [1.8, 1.5], [-16, 0.2]],
    ['walk_plate_1', 'grey', [1.6, 1.4], [6.5, -0.2]],
    ['walk_plate_2', 'rust', [1.8, 1.5], [10.5, 0.2]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'deck_walk', name: 'walk_seam', stations: [-18.5, -11.5, 0.8, 12.6], length: 2.4, w: 0.3, h: 0.15 });

// "Lit low and cold at the hatch rims and at a boss on the dome's crown":
// those five, the two walk ports the file carried, one on a shoulder of
// each amidships bay plate, and the bow lamp on the head.
bathyarch.seatedLamps(root, lampM, { on: 'bay_plate_2', lamps: [['port_a', [1.2, 0.35, 0.8], [-8, 4.9]]] });
bathyarch.seatedLamps(root, lampM, { on: 'bay_plate_1', lamps: [['port_b', [1.2, 0.35, 0.8], [5.5, -4.9]]] });
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', [1.0, 0.35, 1.6], [43.5, 0]]] });

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(hatch_\w+_(collar|door)|fore_lock|aft_lock)/);
bathyarch.assetNumber(root, '102', {
  deck: { on: 'drive_duct', at: [-44.8, 0.5], tall: 4.8 },
  flanks: { on: 'head_plate', at: [33.8, 1.4], tall: 5.6 },
});

await exportGlb(root, 'verger-bathyarch.glb', { trim: bathyarch.TRIM });
