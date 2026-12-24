/**
 * The Thurible, the Klaxon's — 105 m (docs/units.md, "The ordnance hulls";
 * the Thurible block of docs/asset-prompts-3d.md Block 3, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The censer, 105 m — a PR-3 hull that bombs upward, depth charges fused
 * above itself … and a modest gun so it is not helpless between racks (SIG
 * 16 idle, 28 cruise …). A horseshoe crab, segmented … a broad domed head
 * shield, the widest plate … and five shell plates behind it … drawn down
 * to a telson spike, so the plan is a shield tapering to a tail … the
 * charge rack let into the back as open-topped cells in two ranks, each a
 * round well with a hinged lid, the lids standing open upward … one small
 * spine-gun off the centreline ahead of the rack, laid forward … a ribbed
 * pressure keel under all of it" — said the Consortium's way: a submarine
 * that has been repaired rather than replaced. The block pairs the kind
 * with the Directorate, and the paragraph under it owes another navy the
 * shield over the tail, the open-lidded rack and the one gun. The waist
 * at every join, the claws, the crusher, the eyes, the spines and the
 * rank of limbs are the Directorate's rule, and its photophores are this
 * navy's amber.
 *
 * Built, not ported (#2029, off #2023). Until then this file drew a slab
 * 54 m across with two armour tiers on its back and three cans for a
 * tail: no pressure hull and no sail, a fill of 0.44 under a floor of
 * 0.65, and a plan the measure read nearest the Commune's Sower. Every
 * number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists
 * them. Metre-true at 105 m along +X, the hull axis at y = 0: the ram's
 * point is the bow at +52.5 and the screw hub's point the stern at −52.5,
 * 25.2 m across the charge banks, and 25.6 m from the keel ribs' feet to
 * the sail's cap. 198 parts, 4,622 triangles, five materials:
 * `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber` and
 * `amber_lamp`. No accent is named: the hull and every slab on it are
 * drawn to both sides, port at −z (#642). What differs side to side is
 * inside the outline: the cells' stations, the gun, the stack and the
 * lamps.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the shield, a charge bank on each bow shoulder, `charge_bank_s` and `_p`
 * (`flankSlabs`). Each is one grey slab from x = −2 to +36, 4.8 m deep,
 * its top 2.2 m over the axis, from 7.0 m off the keel, inside the hull's
 * skin, to 12.6 m off it. Its trailing edge is square. Its leading corner
 * is chamfered 4.6 m, a straight run from the outboard edge at x = +31.4
 * back to the hull's flank at +36. The 4 m is measured off the widest ring
 * that lies beside the bank, not off the bare drum: the fifth frame,
 * 8.45 m off the keel, passes its trailing 0.4 m, and the bank's edge
 * stands 4.15 m clear of it. The script refuses a build under 4 off the
 * frames. Along the rest of its length the bank is 4.6 m clear of the
 * drum's 8.0 m flank. Nothing on a bank stands outboard of its edge.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The rostrum**, `bow_ram`: a six-facet grey cone 6.1 m long on a
 *   radius of 2.6 m, its base 0.1 m inside the head's face.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): one black drum of fourteen plates on a radius of
 *   8 m from x = −36 to +42, its crown the middle of a plate. A dished
 *   head in oxide plate draws in over 4.5 m to a face 5.6 m in radius.
 * - **The head shield**: the two charge banks, above, with the rack on
 *   them. Seven cells (`chargeCans`): four on the starboard bank at
 *   x = +26.5, +18.5, +10.5 and +2.5, three on the port bank half a pitch
 *   aft of them. Each is an oxide collar of six plates 4 m across, let
 *   0.9 m into the bank's top and standing 1.5 m over it; a black well
 *   floor 1.1 m down its bore; a black lid hinged on a pin along the
 *   collar's after flat and standing 77° open, its upper edge 7.2 m over
 *   the axis, 0.6 m under the hull's crown; a dogging wheel on a hub on
 *   the lid's outer face; and four black lugs round the collar.
 * - **The five shell plates**, in value: five oxide ring frames 0.8 m
 *   wide and 0.45 m proud down the after body, at x = −2, −9, −16, −23
 *   and −30, with the black hull showing between them.
 * - **The taper**: a saddle tank a side, `saddle_tank_s` and `_p`
 *   (`saddleTanks`), abaft the bank from x = −33 to −1, its forward metre
 *   inside the bank. An oxide slab 3.0 m clear of the drum, 3.15 m over
 *   its four black straps, one in each bay between two frames, its after
 *   outboard corner chamfered 1.2 m. So the plan steps in from 12.6 m off
 *   the keel to 11.0, then to the drum's 8.0.
 * - **The walk and the sail**: `deck_walk`, 63 m of oxide plate 2.4 m
 *   wide on the crown, laid over all five frames. The sail stands through
 *   it between the two ranks of cells: 10 m long and 3 m wide, its black
 *   wall 6.4 m from a foot let 0.3 m into the hull, its two fore corners
 *   chamfered 1.1 m, under a grey cap.
 * - **The spine-gun**: `gun_mount`, a grey block on the port shoulder
 *   3.4 m off the keel at x = +33.5, and `gun`, a black barrel 9 m long
 *   laid forward from it to a muzzle at +42, over the head's seam. A
 *   black `stack` stands on the after body 3.2 m to port.
 * - **The ribbed pressure keel**, `keel` and six `keel_rib_*`
 *   (`ribbedKeel`): a black drum 58 m long under the hull, 2.2 m in
 *   radius forward and 1.8 m aft, its crown 0.7 m inside the hull's belly,
 *   six oxide hoops round it.
 * - **The tail**: a cone in oxide plate, 9 m from the drum to a radius of
 *   2 m at x = −45. Four grey fins on it (`sternFins`), 8.5 m long, the
 *   planes 6.4 m off the keel, inside the hull's beam, and the rudders
 *   6.0 m above and below the axis. One screw in its shroud
 *   (`shroudedScrew`): three blades through the hub, each a diameter
 *   6.6 m long. The telson spike is the hub, drawn out 6.3 m astern of
 *   the blades to a point 0.5 m across.
 * - **The patchwork**: seven shell patches, grey and oxide on black, no
 *   two alike port and starboard; twenty-four rivets in four rows on the
 *   shoulders; on each bank three plates, a seam between every two cells
 *   and a rivet row along its inboard edge; on the walk three dogged
 *   hatches, four plates, four seams and a hazard stripe; a second stripe
 *   across the port bank's after end. No plate, seam or rivet lies under
 *   a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 16 from tools/hull-maps/models.mjs):
 * "dim" is fifteen lamps, by the names the file carried before the
 * redraw. `rim_lamp_s0..4` lie along the starboard bank's outboard edge,
 * between its cells and at each end of the rank, and `rim_lamp_p0..3`
 * along the port bank's, a half pitch from them. `tail_lamp_s0..3` lie on
 * the after body's starboard shoulder, one in each bay between two
 * frames, and `tail_lamp_p0` and `_p1` on the cone to port. No lamp
 * answers another across the keel, and no cell is lit. Each meets only
 * the plate it lies on (`contacts.mjs`). The bake read raw E 8.61 and
 * calibrated it to 1.40 against a target of 1.41, a gain of ×0.163.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible-bathyarch` read
 * the baked map on 8 December 2026: mirror 1.00; fill 0.75; no waist; no
 * forked reach; no limb; its nearest plan a Consortium hull, and no
 * Consortium kind over 0.85. The figures against other hulls are not
 * quoted here: they move when those hulls are redrawn (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The shield is the rack.** The block's shield is a head plate and
 *   its rack is let into the back. One pressure hull is the owner's
 *   reading (docs/asset-prompts-3d.md, under the SIZE CLASS blocks), so
 *   the widest part is the job's own: the two ranks of cells stand on a
 *   bank a side, forward of amidships, and the drum's back shows between
 *   them.
 * - **"Tapering to a tail by scallops" is three square steps.** A scallop
 *   is a waist, the Directorate's rule. Here the bank, the tank and the
 *   bare drum step in, each a step darker than the last: grey, oxide,
 *   black.
 * - **The five shell plates are five frames.** Segments go in value, as
 *   the Chorister's are two sheaths.
 * - **A radius of 8 m**, 0.15 of the length across: slender for its
 *   length, as the Corvette is.
 * - **Clear of the frame, not of the drum.** At 12.6 m the bank clears
 *   the fifth frame by 4.15 m.
 * - **Seven cells, four and three.** The block gives two ranks and no
 *   count. Seven is what this file carried before the redraw, and
 *   `chargeCans` refuses two cells that answer each other across the
 *   keel.
 * - **A collar 4 m across**, where the file's were 5.6 m: a bank's top is
 *   4.9 m wide outboard of the hull's skin. At that radius the navy's rule
 *   cuts six plates, with a flat aft, so `chargeCans` now lays the hinge
 *   on the flat.
 * - **The gun is to port and the stack to port aft.** The block says only
 *   "off the centreline".
 * - **The telson spike is the screw's hub.** The file's stern was a
 *   block; a Consortium hull is driven by a screw, and the point is what
 *   is left astern of it.
 * - **The tanks are the taper's middle step.** A saddle tank under 4 m is
 *   any Consortium hull's to bolt on (the owner's reading, 8 December
 *   2026). Without them the plan stepped once, not twice.
 * - **The after body is the drum, 34 m of it abaft the banks, and the
 *   cone is 9 m.** The redraw's first bake drew the drum down from
 *   x = −24 over a 20 m cone, with tanks 2.2 m clear. That plan, a deck
 *   forward on a thin tail, was the nearest plan of two Knights' hulls,
 *   the Offertory and the Herald, which had read their own navy's. So
 *   the drum runs to −36, the frames are spaced 7 m and the tanks stand
 *   3.0 m clear, and both read their own navy's again.
 * - **The sail** is the law's, not the block's.
 * - **Not carried:** the file's four whip aerials and its eight folded
 *   limbs. The whips stood off the rim at different stations a side, and
 *   a rank of limbs is the Directorate's rule.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 105;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_thurible';

// One pressure hull: a fourteen-plate black drum, a dished head and a long
// stern cone — the tail — and five ring frames down the after body, one for
// each of the block's five shell plates behind the head shield.
const R = 8;
const HULL = { from: -36, to: 42 };
const HEAD = { length: 4.5, tip: 5.6 };
const CONE = { length: 9, tip: 2.0 };
const FRAME = { x: [-30, -23, -16, -9, -2], w: 0.8, proud: 0.45 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: FRAME,
  cut,
});
const HULL_BOW = HULL.to + HEAD.length;
const CROWN = hull.crown;

// The rostrum: a ram on the head's face, its point the bow.
const RAM = { r: 2.6, length: 6.1 };
bathyarch.ramCone(root, grey, { r: RAM.r, length: RAM.length, at: [BOW - RAM.length / 2, 0, 0], cut });

// THE SHIELD (the header): a charge bank on each bow shoulder, its leading
// corner chamfered back to the hull's flank and its trailing edge square.
// The law's 4 m is measured off the widest ring the bank lies beside, the
// frame at its trailing edge, and not off the bare drum.
const BANK = { x: [-2, 36], z: [7.0, 12.6], y: [-2.6, 2.2], chamfer: { fore: 4.6 } };
const RING = R + FRAME.proud;
const banks = bathyarch.flankSlabs(root, grey, { name: 'charge_bank', ...BANK, beside: RING });
if (banks.clear < 4) throw new Error(`thurible: the banks stand ${banks.clear} m clear of the frames`);

// The taper's second step: a saddle tank a side abaft the bank, under 4 m,
// its forward end let into the bank.
const TANK = { x: [-33, -1], z: [7.2, 11.0], y: [-2.2, 1.6] };
bathyarch.saddleTanks(root, { tank: rust, strap: black }, {
  ...TANK,
  chamfer: 1.2,
  straps: { at: [0.203, 0.422, 0.641, 0.859], size: [0.9, 0.15] },
  hull: R,
});

// The ribbed pressure keel under all of it, its crown let into the belly.
bathyarch.ribbedKeel(root, { keel: black, rib: rust }, {
  x: 8,
  y: -CROWN - 1.2,
  radii: [2.2, 1.8],
  length: 58,
  ribs: { count: 6, t: 0.3, proud: 0.22, inset: 3 },
  cut,
});

// The walk on the crown, laid over the five frames, and the sail on it.
const WALK = { from: -32, to: 31, w: 2.4, t: 0.6 };
const WALK_TOP = CROWN - 0.05 + WALK.t;
add(root, 'deck_walk', box(WALK.to - WALK.from, WALK.t, WALK.w), rust, [
  (WALK.from + WALK.to) / 2,
  WALK_TOP - WALK.t / 2,
  0,
]);
add(root, 'deck_stripe', box(8, 0.12, 0.7), amber, [-9.5, WALK_TOP + 0.06, 0]);
bathyarch.sail(root, { wall: black, cap: grey }, {
  x: [9, 19],
  foot: CROWN - 0.3,
  height: 6.4,
  width: 3.0,
  chamfer: 1.1,
  cap: { t: 0.35, over: 0.2 },
});

// "The charge rack let into the back as open-topped cells in two ranks": a
// rank on each bank, four to starboard and three to port half a pitch aft,
// each a collar let into the bank's top, a dark well and a lid standing open.
const CELL = { z: 10.1, pitch: 8 };
bathyarch.chargeCans(root, { collar: rust, well: black, lid: black, pin: grey, wheel: grey, hub: rust, lug: black }, {
  on: ['charge_bank_s', 'charge_bank_p'],
  cells: [
    ...[26.5, 18.5, 10.5, 2.5].map((x) => ({ side: 's', x, z: CELL.z })),
    ...[22.5, 14.5, 6.5].map((x) => ({ side: 'p', x, z: CELL.z })),
  ],
  r: 2.0,
  wall: 0.4,
  proud: 1.5,
  sink: 0.9,
  depth: 1.1,
  floor: 0.3,
  lid: { t: 0.22, open: 1.35 },
  hinge: { r: 0.18, length: 0.85 },
  wheel: { R: 0.65, t: 0.09 },
  hub: { r: 0.24, h: 0.35 },
  lug: { size: [0.7, 0.7, 0.9], out: 0.12, below: 0.25 },
  cut,
});
add(root, 'hazard_stripe', box(0.8, 0.12, 4.0), amber, [-1.2, BANK.y[1] + 0.06, -10.1]);

// "One small spine-gun off the centreline ahead of the rack, laid forward":
// to port on the crown's shoulder, its muzzle over the head.
const MOUNT = { size: [3.0, 2.2, 2.6], at: [33.5, 7.4, -3.4] };
bathyarch.spineGun(root, { grey, black }, {
  mount: MOUNT,
  gun: { radii: [0.42, 0.5], length: 9, at: [37.5, MOUNT.at[1] + MOUNT.size[1] / 2 + 0.2, -3.4] },
  cut,
});
add(root, 'stack', box(1.4, 3.6, 1.4), black, [-14.5, 8.3, -3.2]);

// The tail: four fins on the cone inside the hull's beam, the one screw in
// its shroud, and the hub drawn out astern of it to a point — the telson.
bathyarch.sternFins(root, grey, { x: [-45.5, -37], t: 0.5, rudder: [1.0, 6.0], planes: [1.0, 6.4] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -45.7,
  shroud: { R: 3.3, tube: 0.4 },
  hub: { x: [STERN, -43.4], r: [0.25, 2.0] },
  blades: { x: -46.0, count: 3, size: [0.5, 6.6, 0.35] },
  cut,
});

// The patchwork, in value: plate of the other finishes on the shell, a rivet
// row down each shoulder, and each bank's own plates, seams and rivets.
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.25,
  plates: [
    ['shell_patch_0', 'rust', [3.2, 2.4], [26, 25.7]],
    ['shell_patch_1', 'grey', [2.6, 2.0], [4, 51.4]],
    ['shell_patch_2', 'grey', [3.0, 2.2], [22, -25.7]],
    ['shell_patch_3', 'rust', [2.4, 2.0], [29, -51.4]],
    ['shell_patch_4', 'grey', [2.4, 1.8], [-12.5, -25.7]],
    ['shell_patch_5', 'rust', [2.2, 1.8], [-19.5, -51.4]],
    ['shell_patch_6', 'grey', [2.0, 1.6], [38.5, 25.7]],
  ],
});
bathyarch.shellRivets(root, grey, {
  on: 'pressure_hull',
  r: R,
  size: 0.45,
  rows: [
    { tag: 'fs', deg: 51.4, stations: [9, 12, 15, 18, 21, 24, 27, 30] },
    { tag: 'fp', deg: -51.4, stations: [2, 5, 8, 11, 14, 17, 20, 23] },
    { tag: 'as', deg: 25.7, stations: [0.5, 3, 5.5] },
    { tag: 'ap', deg: -25.7, stations: [-4.5, -19.5, 2, 6, 10] },
  ],
});
for (const [side, sgn] of [
  ['s', 1],
  ['p', -1],
]) {
  bathyarch.deckPlates(root, { black, rust }, {
    on: `charge_bank_${side}`,
    t: 0.2,
    plates: [
      [`bank_patch_${side}0`, 'rust', [2.0, 1.4], [side === 's' ? 22.5 : 26.5, sgn * 9.3]],
      [`bank_patch_${side}1`, 'black', [1.6, 1.2], [side === 's' ? 6.5 : 10.5, sgn * 9.3]],
      [`bank_patch_${side}2`, 'rust', [1.4, 1.2], [side === 's' ? 14.5 : 2.5, sgn * 9.3]],
    ],
  });
  // A seam across the bank between every two cells, inboard of the lamp.
  bathyarch.plateSeams(root, black, {
    on: `charge_bank_${side}`,
    name: `bank_seam_${side}`,
    stations: side === 's' ? [22.5, 14.5, 6.5] : [18.5, 10.5],
    z: sgn * 10.7,
    length: 1.2,
    w: 0.3,
    h: 0.15,
  });
  bathyarch.deckRivets(root, black, {
    on: `charge_bank_${side}`,
    name: 'bank_rivet',
    size: [0.45, 0.3, 0.45],
    rows: [{ tag: side, z: sgn * 8.1, stations: side === 's' ? [30.5, 29, 22.5, 14.5, 6.5, -1] : [30.5, 29, 26.5, 18.5, 10.5, 2.5] }],
  });
}
bathyarch.deckHatches(root, { hatch: black, wheel: grey }, {
  on: 'deck_walk',
  r: 0.8,
  h: 0.3,
  wheel: { R: 0.45, t: 0.08 },
  hatches: [
    ['walk_hatch_a', [-19.5, 0]],
    ['walk_hatch_m', [4.5, 0.1]],
    ['walk_hatch_f', [27, 0]],
  ],
  cut,
});
bathyarch.deckPlates(root, { black, grey }, {
  on: 'deck_walk',
  t: 0.2,
  plates: [
    ['walk_plate_0', 'black', [1.8, 1.5], [-15.5, 0.2]],
    ['walk_plate_1', 'grey', [1.6, 1.4], [-3.5, -0.2]],
    ['walk_plate_2', 'black', [1.8, 1.5], [0.8, 0.2]],
    ['walk_plate_3', 'grey', [1.6, 1.4], [23, -0.2]],
  ],
});
bathyarch.plateSeams(root, grey, { on: 'deck_walk', name: 'walk_seam', stations: [-21.5, 7, 21, 29.5], length: 2.2, w: 0.3, h: 0.15 });

// "Dim: rows of photophores on the plates' flanks near their rims": a rank
// of amber lamps down each bank's outboard edge, between its cells, and one
// down the tail — four on the after body's starboard shoulder between the
// frames and two on the cone to port. No two answer each other.
const LAMP = [1.4, 0.35, 0.9];
bathyarch.seatedLamps(root, lampM, {
  on: 'charge_bank_s',
  lamps: [30.5, 22.5, 14.5, 6.5, -1].map((x, i) => [`rim_lamp_s${i}`, LAMP, [x, 11.9]]),
});
bathyarch.seatedLamps(root, lampM, {
  on: 'charge_bank_p',
  lamps: [26.5, 18.5, 10.5, 2.5].map((x, i) => [`rim_lamp_p${i}`, LAMP, [x, -11.9]]),
});
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull',
  lamps: [-5.5, -12.5, -19.5, -26.5].map((x, i) => [`tail_lamp_s${i}`, [1.2, 0.35, 0.9], [x, 3.47]]),
});
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull_stern',
  lamps: [-38.5, -41.5].map((x, i) => [`tail_lamp_p${i}`, [1.2, 0.35, 0.9], [x, -1.6]]),
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(cell_\w+_(lid|collar)|gun$)/);
bathyarch.assetNumber(root, '105', {
  deck: { on: ['pressure_hull', 'deck_walk', 'shell_patch_6', 'walk_seam_3'], at: [34.3, 1.2], tall: 6.2 },
  flanks: { on: 'charge_bank_±', at: [25.7, -0.3], tall: 4.5 },
});

await exportGlb(root, 'thurible-bathyarch.glb', { trim: bathyarch.TRIM });
