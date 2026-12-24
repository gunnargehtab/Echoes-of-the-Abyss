/**
 * The Light Scout, the Klaxon's — 60 m (docs/units.md; the Light Scout
 * block of docs/asset-prompts-3d.md Block 3, read with the Bathyarch
 * FACTION block, the Consortium's SIZE CLASS block and docs/factions.md
 * "Silhouette law").
 *
 * "Small fast reconnaissance vessel (SIG 6 at slow, the quietest hull).
 * Sleek darting silhouette, minimal lighting — nearly black, navigation
 * marks only" — said the Consortium's way: a submarine that has been
 * repaired rather than replaced, the pressure hull the hull, the plan in
 * straight runs and square or chamfered corners.
 *
 * Built, not ported (#2029, off #2023). Until then this file was a port of
 * the approved export: a boxed hull under a flat deck with a wheelhouse on
 * it and a bow cone, which the law's first rule reads as a surface ship,
 * and its plan filled 0.47 of its rectangle under a floor of 0.65. Every
 * number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists
 * them. Metre-true at 60 m along +X, the hull axis at y = 0: the sensor
 * head's aperture is the bow at +30 and the screw's hub the stern at −30,
 * 13.0 m across the saddle tanks' straps and 17.4 m from the keel skid's
 * foot to the taller whip's tip. 63 parts, 1,220 triangles, five
 * materials: `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`, and
 * `amber_lamp` at the 3.5 the export burned at. No accent is named: every
 * pair is drawn to both sides, port at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Consortium's SIZE CLASS block): "a boxed sensor head on a straight
 * boom, the head carried at least 4 m ahead of the pressure hull and
 * wider than the boom under it". Measured off the model (`sensorBoom`
 * returns the three figures and the script refuses a build that fails
 * either test):
 *
 * - The pressure hull's foremost point is the face of its dished head at
 *   x = +19.2. The head, `sensor_head`, is one box from +23.7 to +29.9:
 *   its after face stands 4.5 m ahead of the hull.
 * - The boom, `sensor_boom`, is one straight girder 2.4 m wide and 1.4 m
 *   deep, 0.2 m under the axis, from inside the hull's head to inside the
 *   sensor head; `boom_collar` is its foot on the hull.
 * - The head is 6.6 m wide and 3.4 m high on that 2.4 m boom, its brow
 *   7.0 m. `sensor_aperture`, let into its forward face, is the bow.
 * - Neither of the other two carries it: the Corvette's bow is the boss
 *   on its dished head and the Cruiser's the boss on its bow's face.
 * - It carries neither of theirs. One screw on the keel. The saddle tanks
 *   stand 2.0 m clear of the hull amidships, 2.15 m over their straps,
 *   under the 4 m at which the block counts a sponson (`saddleTanks`
 *   refuses 4 m).
 *
 * WHAT IT IS, from the bow:
 *
 * - **The sensor head on its boom**, above: grey box, black brow and
 *   aperture, a rust cheek plate to port and a black one to starboard.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): a ten-plate black drum 8.7 m in beam, a flat on its
 *   crown, from x = −19 to +16.8; a dished head in oxide plate 2.4 m
 *   long; a stern cone in the same plate, 6 m to 2.8 m across at −25. Two
 *   frames in oxide stand 0.15 m proud of the shell, one abaft the casing
 *   and one ahead of it.
 * - **The casing**, `spine_plate`: an oxide strip 2.0 m wide on the crown
 *   from −15 to +13, with one grey patch, two dogged hatches and two
 *   seams. It is under a quarter of the hull's beam, not a deck.
 * - **The sail**: 8.5 m long and 2.4 m wide, its wall 4.2 m from a foot
 *   let into the crown: 3.6 m over the casing's top, 3.9 m with its cap.
 *   Its two fore corners are chamfered 0.8 m; black wall, grey cap.
 * - **The saddle tanks**, `saddle_tank_s` and `_p`: a grey ballast tank
 *   bolted to each flank from x = −7 to +10, its outboard corners
 *   chamfered 1.2 m, two oxide straps over each.
 * - **The stern**: an upper and a lower rudder and a plane a side
 *   (`sternFins`), 7.2 m fore and aft, the planes 11 m over their tips;
 *   one screw, three flat blades through its hub and each a diameter,
 *   in a shroud of 2.1 m radius, on the keel (`shroudedScrew`).
 * - **The patchwork**: four shell patches at two bearings a side, grey
 *   and oxide on black, a row of rivets down each flank, a hazard stencil
 *   on the starboard bow and one on the upper rudder.
 * - **Two whips**, one off the sensor head to starboard and one off the
 *   sail to port.
 *
 * LIGHT (gate 3, the bake's SIG 6 from tools/hull-maps/models.mjs):
 * "navigation marks only" is five lamps, a dome on the sail, one on each
 * shoulder, a strip on the casing aft and one across the stern cone:
 * 4.8 m² facing up. The bake read raw E 7.87 and calibrated it to 0.68
 * against a target of 0.69, a gain of ×0.089.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs light-scout-bathyarch`
 * read the baked map on 8 December 2026: mirror 0.97; fill 0.70; one
 * notch of 29 %, the hull between the tanks and the stern planes, which
 * the Consortium's band does not count; no forked reach; nearest plan the
 * Consortium's Corvette, its nearest kin and its nearest size class.
 * The command reads the nearest plan live.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The hull is a drum, not a box.** The law allows either. A drum is
 *   what reads as a submarine from the conn camera, and ten plates at
 *   this radius is the navy's facet rule.
 * - **The saddle tanks' size and station.** That the scout may carry
 *   them is the owner's reading (8 December 2026, docs/asset-prompts-3d.md
 *   under the SIZE CLASS blocks); 17 m long, 2.0 m clear and under the
 *   sail is the script's. Without them the plan was a slim full hull and
 *   read nearer another navy's slim hulls than any of its own (rule 2).
 *   The block's "sleek" is answered by the hull under them, 8.7 m on
 *   60 m.
 * - **The stern planes span 11 m**, 2.3 m wider than the hull, so the
 *   plan's after end fills its rectangle; the rudders stay inside the
 *   drum's height.
 * - **The hull runs aft to x = −19**, so the notch between cone and
 *   planes falls in the last 15 % of the length, where the measure counts
 *   no waist.
 * - **The head is 6.6 m wide**, under the hull's 8.7 m: an instrument
 *   carried ahead of the hull, not a second hull.
 * - **Value.** The shell is black, the oldest plate; oxide is the heads,
 *   frames, casing and straps; grey, the newest, is the sensor head, the
 *   tanks, the fins and the sail's cap. From above grey stands a step
 *   over black and oxide on the chart's value scale.
 * - **The lamps are the export's five by name**, reseated on the new
 *   shell: the mast dome on the sail's cap, the stern strip across the
 *   cone.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
// The navigation marks at the 3.5 the approved export's burned at: the bake
// caps a lamp at 1 and calibrates the map, so the figure is the conn view's.
const lamp = bathyarch.ink.amberLamp(3.5);

const root = new THREE.Group();
root.name = 'consortium_light_scout';

// The pressure hull: a ten-plate drum, a dished head forward and a cone aft.
const R = 4.35;
const HULL = { from: -19, to: 16.8 };
const HEAD = { length: 2.4, tip: 2.6 };
const CONE = { length: 6, tip: 1.4 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: { x: [-16.5, 14.5], w: 0.5, proud: 0.15 },
});
const HULL_BOW = HULL.to + HEAD.length;

// THE PLAN FEATURE (the header): the boom, and the boxed head on its end.
const feature = bathyarch.sensorBoom(
  root,
  { boom: grey, collar: rust, head: grey, brow: black, aperture: black, cheekP: rust, cheekS: black },
  {
    hullBow: HULL_BOW,
    boom: { x: [18.8, 26.5], y: -0.2, section: [1.4, 2.4] },
    collar: { x: HULL_BOW + 0.2, size: [0.7, 2.6, 3.2] },
    head: { x: [23.7, BOW - 0.1], height: 3.4, width: 6.6, sink: 0.4 },
    brow: { size: [2.0, 0.4, 7.0] },
    aperture: { size: [0.16, 1.0, 4.2], sink: 0.06, dy: -0.1 },
    cheeks: { x: 26.6, size: [3.2, 2.0, 0.45], dy: -0.2 },
  }
);
if (feature.gap < 4 || feature.head <= feature.boom)
  throw new Error(`light scout: the head stands ${feature.gap} m ahead, ${feature.head} m on a ${feature.boom} m boom`);

// The casing along the crown, the sail on it, and the keel skid.
const SPINE = { from: -15, to: 13, w: 2.0, t: 0.3 };
add(root, 'spine_plate', box(SPINE.to - SPINE.from, SPINE.t, SPINE.w), rust, [
  (SPINE.from + SPINE.to) / 2,
  hull.crown + SPINE.t / 2,
  0,
]);
const sailTop = bathyarch.sail(root, { wall: black, cap: grey }, {
  x: [-1, 7.5],
  foot: hull.crown - 0.3,
  height: 4.2,
  width: 2.4,
  chamfer: 0.8,
  cap: { t: 0.3, over: 0.15 },
});
add(root, 'keel_skid', box(18, 0.8, 1.6), black, [-2, -hull.crown - 0.3, 0]);

// The saddle tanks: ballast bolted on outside the hull, under the sail.
const TANK = { x: [-7, 10], z: [R - 1.2, 6.35], y: [-2.4, 0.8] };
bathyarch.saddleTanks(root, { tank: grey, strap: rust }, {
  ...TANK,
  hull: R,
  chamfer: 1.2,
  straps: { size: [0.5, 0.15], at: [0.25, 0.75] },
});

// The stern: four fins on the cone, and the screw they carry the shroud of.
bathyarch.sternFins(root, grey, { x: [-27.7, -20.5], t: 0.3, rudder: [1.0, 4.0], planes: [1.0, 5.5] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -27.9,
  shroud: { R: 2.1, tube: 0.3 },
  hub: { x: [STERN, -24.4], r: [0.5, 1.2] },
  blades: { x: -28, count: 3, size: [0.4, 4.2, 0.3] },
});

// The patchwork, in value: newer grey and older oxide on the black shell.
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.2,
  plates: [
    ['shell_patch_s0', 'rust', [3.4, 1.9], [9.5, 36]],
    ['shell_patch_s1', 'grey', [2.6, 1.8], [-12, 72]],
    ['shell_patch_p0', 'grey', [3.0, 1.9], [-4, -36]],
    ['shell_patch_p1', 'rust', [2.0, 1.7], [12.2, -72]],
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'spine_plate',
  t: 0.15,
  plates: [['spine_patch', 'grey', [1.6, 1.4], [-6.3, 0.2]]],
});
bathyarch.deckHatches(root, { hatch: black, wheel: rust }, {
  on: 'spine_plate',
  r: 0.7,
  h: 0.3,
  wheel: { R: 0.4, t: 0.08 },
  hatches: [
    ['spine_hatch', [-2.6, 0]],
    ['spine_hatch_f', [10.3, 0]],
  ],
});
bathyarch.plateSeams(root, grey, {
  on: 'spine_plate',
  name: 'spine_seam',
  stations: [-8.4, 12.2],
  length: 2.0,
  w: 0.3,
  h: 0.12,
});
bathyarch.shellRivets(root, grey, {
  on: 'pressure_hull',
  r: R,
  size: 0.36,
  rows: [
    { tag: 's', deg: 72, stations: [-15.5, -8, -4, 0, 4, 8] },
    { tag: 'p', deg: -72, stations: [-15.5, -12, -8, -4, 0, 4] },
  ],
});
bathyarch.shellPlates(root, { amber }, {
  on: 'pressure_hull',
  r: R,
  t: 0.12,
  plates: [['stencil_bow', 'amber', [1.6, 0.6], [13, 72]]],
});
add(root, 'stencil_fin', box(1.3, 0.9, 0.36), amber, [-24.2, 2.7, 0]);

// The whips: one off the sensor head, one off the sail, neither on the keel.
bathyarch.deckPosts(root, grey, { on: 'sensor_head', r: 0.14, h: 6, posts: [['whip_a', [26.2, 1.3]]] });
bathyarch.deckPosts(root, grey, { on: 'sail_cap', r: 0.12, h: 4.2, posts: [['whip_b', [2.4, -0.5]]] });

// "Nearly black, navigation marks only": a dome on the sail and one on each
// shoulder, a strip on the casing aft and one across the stern cone.
bathyarch.domes(root, lamp, {
  r: 0.55,
  domes: [
    ['nav_dome_mast', { at: [5.6, sailTop + 0.5, 0], on: ['sail_cap'] }],
    ['nav_dome_p', { at: [13, 4.3, -3.1], on: ['pressure_hull'] }],
    ['nav_dome_s', { at: [13, 4.3, 3.1], on: ['pressure_hull'] }],
  ],
});
bathyarch.seatedLamps(root, lamp, {
  on: 'spine_plate',
  lamps: [['nav_strip_spine', [4.5, 0.22, 0.5], [-11.5, 0]]],
});
bathyarch.seatedLamps(root, lamp, {
  on: 'pressure_hull_stern',
  lamps: [['nav_strip_stern', [0.5, 0.25, 1.5], [-20.1, 0]]],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(sensor_head|sensor_cheek|boom_collar)/);
bathyarch.assetNumber(root, '061', {
  deck: { on: ['pressure_hull', 'spine_plate', 'spine_patch', 'spine_seam_0', 'shell_patch_p0'], at: [-9.2, 0], tall: 4.4 },
  starboard: { on: ['pressure_hull', 'shell_patch_s1'], at: [-11.5, 0], tall: 4.2 },
  port: { on: 'pressure_hull', at: [-11.5, 0], tall: 4.2 },
});

await exportGlb(root, 'light-scout-bathyarch.glb', { trim: bathyarch.TRIM });
