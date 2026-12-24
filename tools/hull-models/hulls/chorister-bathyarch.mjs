/**
 * The Chorister, the Klaxon's — 50 m (docs/units.md; the Chorister block of
 * docs/asset-prompts-3d.md Block 3, read with the Bathyarch FACTION block
 * and docs/factions.md "Silhouette law").
 *
 * "The cohort hull, 50 m — the shortest and cheapest hull in the roster,
 * grown chitin over a pressure bladder (SIG 16 idle, 24 cruise). Three
 * overlapping segments with the bladder showing through the middle one as
 * a paler dome, a rostrum, a telson, folded walking limbs, one small
 * dorsal spine-gun off the centreline" — said the Consortium's way: a
 * submarine that has been repaired rather than replaced. The block's
 * antennae are the Directorate's alone (the paragraph under the block),
 * and of its light only "dim" is kept.
 *
 * Built, not ported (#2029, off #2023). Until then this file was a port of
 * the approved export: three cans on a keel, a bow block and a stern
 * block. The owner's reading of 8 December 2026 is one pressure hull
 * (docs/asset-prompts-3d.md, under the SIZE CLASS blocks), and the measure
 * read that plan's fill 0.41 under a floor of 0.65. Every number below is
 * a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 50 m along +X, the hull axis at y = 0: the ram's point is
 * the bow at +25 and the screw hub's after face the stern at −25, 19.4 m
 * across the stub wings and the stern planes, and 15.3 m from the keel's
 * foot to the sail's cap. 72 parts, 1,504 triangles, six materials:
 * `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`, `amber_lamp`
 * and `amber_vent`. Port is −z (#642).
 *
 * Accent: the spine-gun, `gun` on `gun_mount` — one barrel on the fore sheath, to port of the walk, with no partner to starboard.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * a stub wing a side, `stub_wing_s` and `_p` (`leggedWings`). Each is one
 * grey box from x = −5 to +14, square-cornered in plan, from 4.2 m off
 * the keel, inside the hull's skin, to 9.7 m off it. The 4 m is measured
 * off the widest ring that lies beside the wing, not off the bare drum:
 * its outboard edge stands 4.05 m clear of the two middle frames, 5.65 m
 * off the keel, which pass it for 0.7 m each, and the script refuses a
 * build under 4 off them. Beside a sheath, 5.42 m, it is 4.28 m clear,
 * and 4.5 m clear of the bare drum's 5.2 m flank over 11.3 m of its
 * length. Nothing on a wing stands outboard of that edge. Its root
 * is laid over the after sheath's forward end, the fore sheath's after
 * end and the two middle frames, which pass through it.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The rostrum**, `bow_ram`: a six-facet grey cone 3.3 m long on a
 *   radius of 2.1 m, its base 0.1 m inside the head's face.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): one grey drum of fourteen plates on a radius of
 *   5.2 m from x = −15 to +19, its crown the middle of a plate. A dished
 *   head in oxide plate draws in over 2.8 m to a face 3.6 m in radius; a
 *   cone in the same plate over 6.5 m to 1.4 m. This is the bladder.
 * - **The three segments**: two black sheaths, `sheath_fore` and
 *   `sheath_aft` (`hullSheaths`), each 10.7 m long and 0.22 m proud of the
 *   hull, over its fore and after thirds. The 12 m between them is the
 *   bare grey hull: the middle segment, the paler one. An oxide ring frame
 *   0.7 m wide stands 0.45 m proud at each end of each sheath.
 * - **The keel and the walk**: `keel`, 27 m of oxide plate under the hull;
 *   `deck_walk`, 29 m long, 2.2 m wide and 0.65 m thick on the crown, laid
 *   over both sheaths and the two middle frames, whose crowns are inside
 *   it. It is under a quarter of the hull's beam: not a deck.
 * - **The sail**, on the bare middle: 6.4 m long and 2.0 m wide, its black
 *   wall 4.4 m from a foot let 0.3 m into the hull, its two fore corners
 *   chamfered 0.7 m, under an oxide cap.
 * - **The folded walking limbs**: on each wing's top a jack-leg, stowed.
 *   A black hip block at the wing's fore end, an oxide thigh girder 16.1 m
 *   aft to a black knee block, a shin girder 15.8 m forward again
 *   outboard of the thigh, and a black foot pad beside the hip. Every
 *   part stands on the wing; the knee joins the two girders.
 * - **The spine-gun**: `gun_mount`, a grey block on the fore sheath 2.5 m
 *   to port of the keel, and `gun`, a black barrel 8 m long laid forward
 *   from it. A black `stack` stands on the after sheath 2.4 m to
 *   starboard.
 * - **The telson**: four grey fins on the cone (`sternFins`), 8.2 m long.
 *   The two planes reach 9.7 m off the keel, as wide as the wings; the
 *   rudders 4.0 m above and below the axis. Astern of them one screw in
 *   its shroud (`shroudedScrew`): three blades through the hub, each a
 *   diameter 4.6 m long, 0.18 m astern of the fins' after edge.
 * - **The patchwork**: six plates of the other finishes, two on each
 *   sheath and two on the bare hull, no two alike port and starboard;
 *   fourteen rivets in four rows on the sheaths' shoulders; on the walk
 *   two dogged hatches, three plates, two seams and a hazard stripe. No
 *   plate, seam or rivet lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 16 from tools/hull-maps/models.mjs):
 * "dim" is four lamps, all on the centreline and by the export's names.
 * `port_a` and `port_b` on the walk, one abaft the sail and one ahead of
 * it; `bow_lamp` on the head's crown; `stern_lamp`, the vent, on the after
 * sheath's crown 0.55 m astern of the walk's end. Each meets only the
 * plate it lies on (`contacts.mjs`). The bake read raw E 6.03 and
 * calibrated it to 1.42 against a target of 1.41, a gain of ×0.233.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs chorister-bathyarch` read
 * the baked map on 8 December 2026: mirror 1.00; fill 0.76; one notch of
 * 47 %, the hull between the wings and the stern planes, which the
 * Consortium's band does not count; no forked reach; its nearest plan a
 * Consortium hull. The figure against that hull is not quoted here: it
 * moves when the other hull is redrawn (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **One drum, the segments in value.** The export drew three cans. One
 *   pressure hull is the owner's reading, so the three segments are two
 *   sheaths of older, darker plate and the bare hull between them, as the
 *   Commune draws them as growth rings inside one outline. The export's
 *   fatter middle can is not carried: the middle reads by its value.
 * - **A radius of 5.2 m.** At 4.3 m the hull cut ten plates and the
 *   sheaths and frames twelve, whose ridge at the crown came through the
 *   walk and a lamp. At 5.2 m all three cut fourteen, the crown a flat on
 *   each.
 * - **The limbs are one pair of wings, each carrying a stowed leg.** The
 *   export's stub wings were its limbs, and the wing is this hull's part
 *   standing clear. A rank of legs down a flank is the Directorate's
 *   rule, so there is one leg a side, folded flat on the wing, inside its
 *   outline.
 * - **The telson is the stern planes**, drawn to the wings' width, so the
 *   plan ends square.
 * - **Clear of the frames, not of the drum.** The law says "clear of the
 *   pressure hull", and the sheaths and frames are this hull's own
 *   rings. A first build stood the edge 9.5 m off the keel, 4.3 m off the
 *   drum and 3.85 m off a frame; at 9.7 m it clears all three by 4.
 * - **The gun is to port and the stack to starboard**, the gun where the
 *   export had it. The block says only "off the centreline".
 * - **The export's two pipe runs are not carried.** The sheaths'
 *   shoulders, where they lay, carry the rivet rows and the patches.
 * - **The sail** is the law's, not the block's: the export had none.
 * - **The lamps are the export's four**, moved onto the new plate. The
 *   block's flank photophores are the Directorate's light.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 50;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const rust = bathyarch.ink.oxideRust();
const grey = bathyarch.ink.ironGrey();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_chorister';

// One pressure hull, the bladder: a fourteen-plate drum in the paler plate, a
// dished head and a stern cone, and a ring frame at each end of each sheath.
const R = 5.2;
const HULL = { from: -15, to: 19 };
const HEAD = { length: 2.8, tip: 3.6 };
const CONE = { length: 6.5, tip: 1.4 };
const SHEATH = { proud: 0.22, aft: [-14.7, -4], fore: [8, 18.7] };
const FRAME = { w: 0.7, proud: 0.45 };
const hull = bathyarch.pressureHull(root, { hull: grey, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: { x: [SHEATH.aft[0], SHEATH.aft[1], SHEATH.fore[0], SHEATH.fore[1]], ...FRAME },
  cut,
});
// "Three overlapping segments with the bladder showing through the middle
// one": a sheath of older plate over the fore third and the after third.
bathyarch.hullSheaths(root, black, {
  r: R,
  proud: SHEATH.proud,
  sheaths: [
    ['sheath_aft', SHEATH.aft],
    ['sheath_fore', SHEATH.fore],
  ],
  cut,
});
const HULL_BOW = HULL.to + HEAD.length;

// The rostrum: a six-facet ram on the head's face, its point the bow.
const RAM = { r: 2.1, length: 3.3 };
bathyarch.ramCone(root, grey, { r: RAM.r, length: RAM.length, at: [BOW - RAM.length / 2, 0, 0], cut });

// The keel under the hull and the deck walk over it, laid over the sheaths
// and the two middle frames.
add(root, 'keel', box(27, 1.0, 1.8), rust, [1.5, -hull.crown - 0.3, 0]);
const WALK = { from: -12.5, to: 16.5, w: 2.2, t: 0.65 };
const WALK_TOP = hull.crown - 0.05 + WALK.t;
add(root, 'deck_walk', box(WALK.to - WALK.from, WALK.t, WALK.w), rust, [
  (WALK.from + WALK.to) / 2,
  WALK_TOP - WALK.t / 2,
  0,
]);
add(root, 'hazard_stripe', box(4, 0.12, 0.6), amber, [-7.8, WALK_TOP + 0.06, 0]);

// The sail on the bare middle section.
bathyarch.sail(root, { wall: black, cap: rust }, {
  x: [0.4, 6.8],
  foot: hull.crown - 0.3,
  height: 4.4,
  width: 2.0,
  chamfer: 0.7,
  cap: { t: 0.3, over: 0.15 },
});

// "Folded walking limbs": a stub wing a side with a jack-leg stowed on it.
// The law's 4 m is measured off the widest ring the wing lies beside, the
// two middle frames, and not off the bare drum.
const WING = { x: [-5, 14], z: [4.2, 9.7], y: [-1.8, -0.5] };
const RING = R + Math.max(SHEATH.proud, FRAME.proud);
const wings = bathyarch.leggedWings(root, { wing: grey, girder: rust, block: black, pad: black }, {
  ...WING,
  hull: R,
  beside: RING,
  leg: { inset: 0.8, section: [0.9, 1.1], gap: 0.4, knee: 1.6, hip: [1.8, 1.5], foot: [2.4, 0.6, 1.5] },
});
if (wings.clear < 4) throw new Error(`chorister: the wings stand ${wings.clear} m clear of the frames`);

// The telson: four fins on the cone, the planes as wide as the wings, and
// the one screw in its shroud.
bathyarch.sternFins(root, grey, { x: [-23.6, -15.4], t: 0.4, rudder: [1.0, 4.0], planes: [1.0, WING.z[1]] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -23.8,
  shroud: { R: 2.3, tube: 0.3 },
  hub: { x: [STERN, -20.9], r: [0.5, 1.3] },
  blades: { x: -23.98, count: 3, size: [0.4, 4.6, 0.3] },
  cut,
});

// "One small dorsal spine-gun off the centreline", to port on the fore
// sheath; the stack to starboard on the after one.
bathyarch.spineGun(root, { grey, black }, {
  mount: { size: [2.4, 2.0, 2.2], at: [11.5, 5.0, -2.5] },
  gun: { radii: [0.4, 0.47], length: 8, at: [15.5, 5.65, -2.5] },
  cut,
});
add(root, 'stack', box(1.2, 3.0, 1.2), black, [-8, 5.7, 2.4]);

// The patchwork, in value: plate of the other finishes on the sheaths and
// on the bare hull, and a rivet row down each sheath's shoulder.
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'sheath_fore',
  r: R + SHEATH.proud,
  t: 0.2,
  plates: [
    ['can_patch_f', 'rust', [2.4, 1.8], [15.5, 25.7]],
    ['can_patch_fp', 'grey', [2.0, 1.6], [10.2, -77.1]],
  ],
});
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'sheath_aft',
  r: R + SHEATH.proud,
  t: 0.2,
  plates: [
    ['patch', 'rust', [3.6, 2.0], [-10.5, 51.4]],
    ['can_patch_a', 'grey', [2.2, 1.8], [-8.5, -25.7]],
  ],
});
bathyarch.shellPlates(root, { black, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.2,
  plates: [
    ['can_patch_s', 'rust', [2.2, 1.6], [-1.6, 25.7]],
    ['can_patch_p', 'rust', [2.2, 1.6], [4.4, -51.4]],
  ],
});
bathyarch.shellRivets(root, grey, {
  on: 'sheath_fore',
  r: R + SHEATH.proud,
  size: 0.36,
  rows: [
    { tag: 'fs', deg: 25.7, stations: [9.2, 11.2, 13.2] },
    { tag: 'fp', deg: -51.4, stations: [13.6, 15, 16.4, 17.8] },
  ],
});
bathyarch.shellRivets(root, grey, {
  on: 'sheath_aft',
  r: R + SHEATH.proud,
  size: 0.36,
  rows: [
    { tag: 'as', deg: 25.7, stations: [-13.6, -12.2, -5.2] },
    { tag: 'ap', deg: -25.7, stations: [-13.6, -12.2, -10.8, -5.2] },
  ],
});

// The walk's own plate: a dogged hatch fore and aft, plates and a seam.
bathyarch.deckHatches(root, { hatch: black, wheel: grey }, {
  on: 'deck_walk',
  r: 0.7,
  h: 0.3,
  wheel: { R: 0.4, t: 0.08 },
  hatches: [
    ['walk_hatch_a', [-4.0, 0]],
    ['walk_hatch_f', [13.6, 0.1]],
  ],
  cut,
});
bathyarch.deckPlates(root, { black, grey }, {
  on: 'deck_walk',
  t: 0.2,
  plates: [
    ['walk_plate_0', 'black', [1.6, 1.4], [-11.5, 0]],
    ['walk_plate_1', 'black', [1.6, 1.4], [10.4, 0.2]],
    ['walk_plate_2', 'grey', [1.4, 1.2], [15.5, -0.2]],
  ],
});
bathyarch.plateSeams(root, grey, { on: 'deck_walk', name: 'walk_seam', stations: [-5.3, 12.2], length: 2.0, w: 0.3, h: 0.15 });

// "Dim": two lit ports on the walk, a bow lamp on the head and the stern
// vent on the after sheath.
bathyarch.seatedLamps(root, lampM, {
  on: 'deck_walk',
  lamps: [
    ['port_a', [1.4, 0.3, 1.0], [-1.9, 0]],
    ['port_b', [1.4, 0.3, 1.0], [8.2, 0]],
  ],
});
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull_bow',
  lamps: [['bow_lamp', [0.8, 0.3, 1.6], [HULL_BOW - 1.3, 0]]],
});
bathyarch.seatedLamps(root, vent, {
  on: 'sheath_aft',
  lamps: [['stern_lamp', [0.7, 0.3, 1.4], [-13.4, 0]]],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(stub_wing|leg_thigh|leg_shin|gun_mount)/);
bathyarch.assetNumber(root, '050', {
  deck: { on: 'stern_plane_s', at: [-19.5, 6.4], tall: 3.7 },
  flanks: { on: 'sheath_aft', at: [-9.5, 0.3], tall: 4.3 },
});

await exportGlb(root, 'chorister-bathyarch.glb', { trim: bathyarch.TRIM });
