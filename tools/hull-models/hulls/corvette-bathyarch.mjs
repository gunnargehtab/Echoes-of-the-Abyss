/**
 * The Corvette, the Klaxon's — 80 m (docs/units.md; the Corvette block of
 * docs/asset-prompts-3d.md Block 3, read with the Bathyarch FACTION block,
 * the Consortium's SIZE CLASS block and docs/factions.md "Silhouette
 * law").
 *
 * "Small fast-attack skirmisher (SIG 28 cruise). Compact aggressive
 * silhouette, visible torpedo hardpoints; dim accent running lights along
 * the hull line" — said the Consortium's way: a submarine that has been
 * repaired rather than replaced, the pressure hull the hull, the plan in
 * straight runs and square or chamfered corners.
 *
 * Built, not ported (#2029, off #2023). Until then this file was a port of
 * the approved export: a boxed hull under a flat deck as wide as itself
 * with a deckhouse on it, which the law's first rule reads as a surface
 * ship, and the measure read its plan nearest another navy's and too
 * like the Cruiser's for rule 3's band of 0.75. Every number below is a shape
 * decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at
 * 80 m along +X, the hull axis at y = 0: the sonar boss's face is the bow
 * at +40 and the screw's hub the stern at −40, 21.5 m across the sponsons
 * and 23.1 m from the keel skid's foot to the mast lamp's head. 115
 * parts, 2,224 triangles, five materials: `hull_black`, `oxide_rust`,
 * `iron_grey`, `hazard_amber`, and `amber_lamp` at the 3.5 the export
 * burned at. No accent is named: every pair is drawn to both sides, port
 * at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Consortium's SIZE CLASS block): "a square-cornered sponson on each
 * flank, standing at least 4 m clear of the pressure hull, with the
 * torpedo tubes racked on it". Measured off the model (`tubeSponsons`):
 *
 * - `sponson_s` and `sponson_p` are one box each from x = −20 to +14,
 *   square-cornered in plan, from 0.9 m inside the hull's skin to 10.75 m
 *   off the keel: its outboard face stands 4.95 m clear of the pressure
 *   hull's 5.8 m flank, and nothing on it stands outboard of that face.
 * - The tubes lie on it in racks: twelve, four racks of three as the
 *   export's, each tube let 0.08 m into the plate it lies on. Each
 *   sponson's after 16.5 m stands a step 1.5 m higher
 *   (`sponson_step_*`), and the rack on the step fires over the rack
 *   ahead of it. A tube is 1.2 m in bore and 16 m long or a little
 *   over, with an oxide collar at its muzzle and two straps across its
 *   rack.
 * - Neither of the other two carries it: the Light Scout's saddle tanks
 *   and the Cruiser's torpedo racks stand nearer their hulls than 4 m.
 * - It carries neither of theirs. Nothing stands ahead of the boss on its
 *   dished head, and one screw drives it, on the keel.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): a fourteen-plate black drum 11.6 m in beam, a flat
 *   on its crown, from x = −29 to +34.5; a dished head in oxide plate
 *   3.5 m long with the grey sonar boss on its face, `bow_boss`; a stern
 *   cone in the same plate, 7.5 m to 3 m across at −36.5. Three frames in
 *   oxide stand 0.25 m proud of the shell. The middle one, at x = +18,
 *   has the casing strip and the keel skid laid over it: its crown is
 *   0.24 m into the strip's 0.35 m, 0.11 m under the strip's top, and its
 *   foot 0.34 m into the skid's 1.0 m.
 * - **The casing**, `spine_plate`: an oxide strip 2.2 m wide on the crown
 *   from −24 to +30, with three patches, two dogged hatches and two
 *   seams. It is under a fifth of the hull's beam, not a deck.
 * - **The sail**: 11 m long and 3.2 m wide, its wall 6 m from a foot let
 *   into the crown, 5.15 m over the casing's top; its two fore corners
 *   chamfered 1.2 m, a plane a side; grey wall, black cap, a
 *   hazard band, and two masts of their own heights off the keel each its
 *   own way, the taller carrying `mast_lamp`.
 * - **The sponsons**, above: grey box and step, black tubes, oxide
 *   collars and straps.
 * - **The stern**: an upper and a lower rudder and a plane a side
 *   (`sternFins`), 6.2 m fore and aft, the planes inside the hull's beam;
 *   one screw, three flat blades through its hub and each a diameter,
 *   in a shroud of 2.9 m radius, on the keel (`shroudedScrew`).
 * - **The patchwork**: six shell patches at two bearings a side, grey and
 *   oxide on black, a row of rivets down each shoulder, and a hazard
 *   stencil on each bow.
 *
 * LIGHT (gate 3, the bake's SIG 28 from tools/hull-maps/models.mjs): "dim
 * accent running lights along the hull line" is fifteen lamps, the
 * export's by name: six pads down each shoulder of the drum, a stern
 * light on the cone, a bow light on the head and the mast lamp: 15.4 m²
 * facing up. The bake read raw E 12.71 and calibrated it to 3.32 against
 * a target of 3.33, a gain of ×0.262.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs corvette-bathyarch` read
 * the baked map on 8 December 2026: mirror 0.99; fill 0.71; no waist; no
 * forked reach; nearest plan the Consortium's Verger, its nearest kin;
 * the Light Scout its nearest size class. `plans.mjs` reads the nearest plan
 * live.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The hull is a drum, not a box.** The law allows either; a drum is
 *   what reads as a submarine from the conn camera, and fourteen plates
 *   at this radius is the navy's facet rule.
 * - **The sponson is 34 m by 5.85 m in plan.** The block asks for square
 *   corners and not equal sides (the owner's reading, 8 December 2026,
 *   docs/asset-prompts-3d.md under the SIZE CLASS blocks); the length is
 *   the script's. Drawn 20 m long it left the plan's fill between 0.63
 *   and 0.67 on a floor of 0.65.
 * - **The sponson stands 4.95 m clear, not 4.** At 4.1 m the live scene
 *   read too like the Light Scout's, over rule 3's 0.75.
 * - **The sponson is low**, its top 0.6 m over the axis and the step
 *   2.1 m, so the drum's back and both shoulders show over it from the
 *   conn camera and the hull is not read as a deck.
 * - **The running lights sit on the shoulders**, 2.45 m off the keel,
 *   where the export had them on its deck edge: the hull line here is
 *   the drum's.
 * - **Value.** The shell is black, the oldest plate; oxide is the heads,
 *   frames, casing, collars and straps; grey, the newest, is the
 *   sponsons, the sail, the fins and the boss. From above grey stands a
 *   step over black and oxide on the chart's value scale.
 * - **"Compact"** is 11.6 m of hull on 80 m, 0.145 of the length; the
 *   Light Scout's drum is the same share of its own.
 */
import { THREE, add, box, cyl, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 80;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
// The running lights at the 3.5 the approved export's burned at: the bake
// caps a lamp at 1 and calibrates the map, so the figure is the conn view's.
const lamp = bathyarch.ink.amberLamp(3.5);
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_corvette';

// The pressure hull: a fourteen-plate drum, a dished head and a stern cone.
const R = 5.8;
const HULL = { from: -29, to: 34.5 };
const HEAD = { length: 3.5, tip: 2.6 };
const CONE = { length: 7.5, tip: 1.5 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: { x: [-28, 18, 33.5], w: 0.6, proud: 0.25 },
});
// The sonar boss on the head's face: the bow.
const BOSS = { length: 2, r: [2.2, 1.4] };
add(
  root,
  'bow_boss',
  cyl(BOSS.r[1], BOSS.r[0], BOSS.length, cut.round(BOSS.r[0])),
  grey,
  [BOW - BOSS.length / 2, 0, 0],
  [0, 0, -Math.PI / 2]
);

// THE PLAN FEATURE (the header): a sponson a flank, two tube racks in each.
const SPONSON = { x: [-20, 14], z: [4.9, 10.75], y: [-2.6, 0.6] };
bathyarch.tubeSponsons(root, { body: grey, step: grey, tube: black, collar: rust, strap: rust }, {
  ...SPONSON,
  step: { x: [-20, -3.5], rise: 1.5 },
  racks: [
    { x: [-2.7, 13.4] },
    { x: [-19.5, -3] },
  ],
  tubes: { z: [6.7, 8.2, 9.7], r: 0.6 },
  collar: { r: 0.74, length: 0.5, inset: 0.45 },
  straps: { size: [0.4, 0.25], at: [0.3, 0.7], over: 0.12, sink: 0.05 },
});

// The casing along the crown, the sail on it, and the keel.
const SPINE = { from: -24, to: 30, w: 2.2, t: 0.35 };
add(root, 'spine_plate', box(SPINE.to - SPINE.from, SPINE.t, SPINE.w), rust, [
  (SPINE.from + SPINE.to) / 2,
  hull.crown + SPINE.t / 2,
  0,
]);
const SAIL = { x: [5, 16], width: 3.2, height: 6 };
const sailTop = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: hull.crown - 0.5,
  chamfer: 1.2,
  cap: { t: 0.4, over: 0.2 },
  planes: { x: 11, y: hull.crown + 3.2, size: [2.6, 0.3, 2.2] },
});
add(root, 'keel_skid', box(40, 1.0, 2.0), black, [0, -hull.crown - 0.4, 0]);

// The stern: four fins on the cone, and the one screw on the keel.
bathyarch.sternFins(root, grey, { x: [-38.2, -32], t: 0.4, rudder: [1.2, 5.2], planes: [1.2, 5.6] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -38.4,
  shroud: { R: 2.9, tube: 0.4 },
  hub: { x: [STERN, -36.2], r: [0.6, 1.3] },
  blades: { x: -38.55, count: 3, size: [0.5, 5.8, 0.35] },
});

// The patchwork, in value.
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.25,
  plates: [
    ['patch_oxide_s0', 'rust', [5.0, 2.1], [24.5, 51.4]],
    ['patch_iron_s1', 'grey', [4.0, 2.0], [-21, 51.4]],
    ['patch_oxide_s2', 'rust', [3.4, 2.0], [21, 77.1]],
    ['patch_iron_p0', 'grey', [4.6, 2.1], [23, -51.4]],
    ['patch_oxide_p1', 'rust', [4.2, 2.0], [-20, -51.4]],
    ['patch_iron_p2', 'grey', [3.0, 2.0], [-23, -77.1]],
  ],
});
bathyarch.deckPlates(root, { grey, black }, {
  on: 'spine_plate',
  t: 0.2,
  plates: [
    ['deck_patch_1', 'grey', [1.8, 1.6], [-8, 0.2]],
    ['deck_patch_2', 'black', [1.6, 1.4], [-17, -0.3]],
    ['deck_patch_3', 'grey', [1.6, 1.5], [22, -0.2]],
  ],
});
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'spine_plate',
  r: 0.75,
  h: 0.3,
  wheel: { R: 0.4, t: 0.08 },
  hatches: [
    ['deck_hatch_a', [-3, 0]],
    ['deck_hatch_f', [26, 0]],
  ],
});
bathyarch.plateSeams(root, grey, {
  on: 'spine_plate',
  name: 'deck_seam',
  stations: [-12.5, 19],
  length: 2.2,
  w: 0.3,
  h: 0.15,
});
bathyarch.shellRivets(root, grey, {
  on: 'pressure_hull',
  r: R,
  size: 0.4,
  rows: [
    { tag: 's', deg: 51.4, stations: [-27, -16, -12, -8, -4, 0, 4, 8, 12, 16, 30] },
    { tag: 'p', deg: -51.4, stations: [-27, -16, -12, -8, -4, 0, 4, 8, 12, 16, 30] },
  ],
});

// Hazard stencils: one on each bow flank and a band round the sail.
bathyarch.shellPlates(root, { amber }, {
  on: 'pressure_hull',
  r: R,
  t: 0.12,
  plates: [
    ['stencil_bow_s', 'amber', [2.6, 1.0], [31, 77.1]],
    ['stencil_bow_p', 'amber', [2.6, 1.0], [31, -77.1]],
  ],
});
add(root, 'stencil_sail', box(2.2, 0.7, SAIL.width + 0.1), amber, [9, hull.crown + 4.6, 0]);

// The masts, of their own heights and off the keel each its own way.
bathyarch.deckPosts(root, grey, { on: 'sail_cap', r: 0.22, h: 4.4, posts: [['mast_a', [9, 0.6]]] });
bathyarch.deckPosts(root, grey, { on: 'sail_cap', r: 0.16, h: 3, posts: [['mast_b', [12.5, -0.7]]] });
add(root, 'mast_lamp', box(0.6, 0.6, 0.6), lamp, [9, sailTop + 4.4 + 0.3, 0.6]);

// "Dim accent running lights along the hull line": six a side on the
// shoulder, a stern light and a bow light.
const RUN = [-26, -17, -8, 1, 20, 29];
const SHOULDER = 2.45;
bathyarch.seatedLamps(root, lamp, {
  on: 'pressure_hull',
  lamps: [
    ...RUN.map((x, i) => [`runlight_s${i}`, [2, 0.28, 0.5], [x, SHOULDER]]),
    ...RUN.map((x, i) => [`runlight_p${i}`, [2, 0.28, 0.5], [x, -SHOULDER]]),
  ],
});
bathyarch.seatedLamps(root, lamp, {
  on: 'pressure_hull_stern',
  lamps: [['sternlight', [0.6, 0.3, 1.6], [-30.8, 0]]],
});
bathyarch.seatedLamps(root, lamp, {
  on: 'pressure_hull_bow',
  lamps: [['bowlight', [1.2, 0.4, 1.4], [36.2, 0]]],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(sponson_|rack_strap)/);
bathyarch.assetNumber(root, '080', {
  deck: { on: ['pressure_hull', 'spine_plate', 'deck_patch_2', 'patch_iron_s1'], at: [-19, 1.4], tall: 5 },
  starboard: { on: ['pressure_hull', 'patch_oxide_s2'], at: [25.5, -0.4], tall: 5.4 },
  port: { on: 'pressure_hull', at: [25.5, -0.4], tall: 5.4 },
});

await exportGlb(root, 'corvette-bathyarch.glb', { trim: bathyarch.TRIM });
