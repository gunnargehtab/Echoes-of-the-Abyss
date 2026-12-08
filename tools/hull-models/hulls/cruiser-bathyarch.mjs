/**
 * The Cruiser, the Klaxon's — 130 m (docs/units.md; the Cruiser block of
 * docs/asset-prompts-3d.md Block 3, read with the Bathyarch FACTION block,
 * the Consortium's SIZE CLASS block and docs/factions.md "Silhouette
 * law").
 *
 * "Heavy command vessel and firepower anchor (SIG 55 idling with systems
 * live). Large layered hull, prominent sensor arrays and fixed hydrophone
 * masts; sustained glow from vents, sensor arrays and lit ports — clearly
 * a loud, committed asset" — said the Consortium's way: a submarine that
 * has been repaired rather than replaced, the pressure hull the hull, the
 * plan in straight runs and square or chamfered corners.
 *
 * Built, not ported (#2029, off #2023). Until then this file was a port of
 * the approved export: three flat decks stepped up a boxed hull with a
 * citadel on the top one, which the law's first rule reads as a surface
 * ship, and the measure read its plan 0.755 like the Corvette's under a
 * band of 0.75. Every number below is a shape decision, and "WHAT THE
 * BLOCK DID NOT SAY" lists them. Metre-true at 130 m along +X, the hull
 * axes at y = 0: the two sonar bosses' faces are the bow at +65 and the
 * two tunnels' after edges the stern at −65, 33.0 m across the tunnels
 * and 31.8 m from the keel skids' feet to the hydrophone frame's head.
 * 153 parts, 2,924 triangles, six materials: `hull_black`, `oxide_rust`,
 * `iron_grey`, `hazard_amber`, `amber_lamp` at 3.5 and `amber_vent` at
 * the 3.516 the export burned at. No accent is named: every pair is drawn
 * to both sides, port at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Consortium's SIZE CLASS block): "two screw tunnels, one on each
 * quarter, square in plan, each standing at least 4 m clear of the
 * pressure hull, with open water on the keel between them". Measured off
 * the model (`screwTunnels`):
 *
 * - Each tunnel is a duct of four grey plates 0.5 m thick, open fore and
 *   aft, from x = −65 to −55.6 and from 7 m to 16.4 m off the keel: 9.4 m
 *   by 9.4 m in plan and 9.4 m high.
 * - Its outboard wall stands 4.5 m clear of the pressure hull's flank,
 *   which is 11.9 m off the keel.
 * - The water on the keel: 14 m between the two inboard walls from the
 *   stern to x = −58, where the drive legs begin, and 11.4 m between the
 *   legs to the cones' ends at −56. Nothing crosses it.
 * - What carries a tunnel: `drive_shaft_*`, a tube of 1.5 m radius on the
 *   screw's axis from inside the hull's flank at x = −40 to the hub, which
 *   stands clear of the hull as the stern cone draws in; and
 *   `drive_leg_*`, one oxide box from the cone into the inboard wall.
 *   Inside, a screw of three blades 7.8 m across on a stay plate.
 * - Neither of the other two carries it: each drives one shrouded screw
 *   on its keel.
 * - It carries neither of theirs. Nothing stands ahead of the bosses on
 *   its two heads, and amidships nothing stands 4 m clear of a flank: the
 *   torpedo racks stand 1.35 m.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two pressure hulls side by side**, `pressure_hull_s` and `_p` and
 *   their ends (`pressureHull`): fourteen-plate black drums 12.4 m in
 *   beam on axes 5.7 m either side of the keel, 23.8 m over both, from
 *   x = −46 to +59; each a dished head in oxide plate 4 m long with a
 *   grey sonar boss, and a stern cone 10 m to 4.4 m across at −56. Three
 *   frames in oxide round each.
 * - **The bow yoke**, `bow_yoke`: one grey box 8.8 m wide between the two
 *   heads, so the bow is one blunt face.
 * - **The casing**, `casing`: a grey turtleback over the valley between
 *   the hulls from x = −43 to +57, 9.2 m wide at its foot and 5.1 m on
 *   its crown, its ends drawn in. Under two fifths of the width of the
 *   hulls it stands on, not a deck.
 * - **The sail**: 20 m long, 4.6 m wide and 8 m high, its two fore
 *   corners chamfered 1.8 m, a plane a side; grey wall, the lit
 *   `bridge_band` round its head under a black cap, and a mast to
 *   starboard carrying `mast_lamp`.
 * - **The sensor arrays and hydrophone masts**: a lattice tower on the
 *   casing forward of the sail with the dish on its boom, and a taller
 *   one aft with three hydrophones in a frame; a floodlight flat on each
 *   platform.
 * - **A torpedo rack of three a side**, the export's, on each hull's
 *   outboard flank abreast the forward tower.
 * - **The tunnels**, above, a rudder standing on each roof.
 * - **The patchwork**: five armour plates on each hull's back and flank,
 *   grey and oxide on black and no two alike port and starboard; a row of
 *   rivets down each outboard shoulder; seven patches, five seams and
 *   four dogged hatches on the casing; a hazard stencil on each bow and
 *   each tunnel's outboard wall.
 *
 * LIGHT (gate 3, the bake's SIG 55 from tools/hull-maps/models.mjs):
 * "sustained glow from vents, sensor arrays and lit ports" is sixteen
 * lamps: four engine vents on the hulls' backs over the drive, the two
 * tower floodlights, the bridge band, two light lines down each hull's
 * back and one down each edge of the casing, one across each tunnel
 * roof's after edge, and the mast lamp. The bake read raw E 63.93
 * and calibrated it to 22.95 against a target of 22.88, a gain of ×0.357.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser-bathyarch` read
 * the baked map on 8 December 2026: mirror 0.99; fill 0.72; no waist; a
 * forked reach of 2 %, the two bosses, which the Consortium's band does
 * not count; nearest plan the Consortium's Verger at 0.73, its nearest
 * kin; the Light Scout at 0.70, its nearest size class.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **Two pressure hulls, not one.** The law's first rule says "a
 *   cylinder or a box carries everything". Two cylinders under one casing
 *   is this script's reading of it for a hull whose screws stand on its
 *   quarters with open water on the keel between them: each tunnel has a
 *   stern cone ahead of it and a shaft out of a flank. It is also the
 *   block's "layered": hulls, casing, sail.
 * - **The bow yoke.** Two heads side by side left a notch on the keel
 *   that the measure read as a forked reach of 4 %, and a fork is the
 *   Directorate's mark.
 * - **"Square in plan" is read to the letter**: 9.4 m by 9.4 m.
 * - **The torpedo racks stay.** The block names none; the export carried
 *   three a side, and they are kept as hardpoints at 1.35 m off the flank.
 * - **The rudders stand on the tunnels' roofs**, in each screw's wash,
 *   since there is no keel abaft the cones to carry one.
 * - **The stern line is two**, one across each tunnel, where the export
 *   had one; the mast lamp is on a mast off the sail,
 *   where the export's lay on its dish.
 * - **Value.** The shells are black, the oldest plate; oxide is the
 *   heads, cones, frames, shafts and legs; grey, the newest, is the
 *   casing, the sail, the tunnels and the towers. From above grey stands
 *   a step over black and oxide on the chart's value scale.
 */
import { THREE, add, bothSides, box, cyl, drawn, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 130;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lamp = bathyarch.ink.amberLamp(3.5);
const vent = bathyarch.ink.amberVent(3.516);
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_cruiser';

// The pressure hulls: two fourteen-plate drums side by side, each with a
// dished head, a sonar boss on it and a stern cone.
const R = 6.2;
const Z = 5.7;
const HULL = { from: -46, to: 59 };
const HEAD = { length: 4, tip: 3.4 };
const CONE = { length: 10, tip: 2.2 };
const BOSS = { length: 2, r: [2.7, 1.7] };
const FLANK = Z + R;
let crown = 0;
for (const [side, sgn] of [
  ['s', 1],
  ['p', -1],
]) {
  const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
    name: `pressure_hull_${side}`,
    r: R,
    z: sgn * Z,
    ...HULL,
    bow: HEAD,
    stern: CONE,
    frames: { x: [-42, -20, 50], w: 0.7, proud: 0.25 },
  });
  crown = hull.crown;
  add(
    root,
    `bow_boss_${side}`,
    cyl(BOSS.r[1], BOSS.r[0], BOSS.length, cut.round(BOSS.r[0])),
    grey,
    [BOW - BOSS.length / 2, 0, sgn * Z],
    [0, 0, -Math.PI / 2]
  );
  add(root, `keel_skid_${side}`, box(70, 1.2, 2.4), black, [4, -crown - 0.5, sgn * Z]);
}

// The bow yoke: one boxed housing between the two heads, so the bow is one
// blunt face with a boss either side and not a fork.
const YOKE = { x: [HULL.to - 1, HULL.to + HEAD.length - 0.4], half: 4.4, y: [-2.6, 2.6] };
add(root, 'bow_yoke', box(YOKE.x[1] - YOKE.x[0], YOKE.y[1] - YOKE.y[0], 2 * YOKE.half), grey, [
  (YOKE.x[0] + YOKE.x[1]) / 2,
  (YOKE.y[0] + YOKE.y[1]) / 2,
  0,
]);

// The casing over the two: a turtleback, its crown narrower than either hull.
const CASING = { y: [2, 8.8], half: 4.6, crown: 0.55 };
bathyarch.casing(root, grey, {
  stations: [
    [57, 2.2],
    [53, CASING.half],
    [-38, CASING.half],
    [-43, 2.6],
  ],
  y: CASING.y,
  crown: CASING.crown,
  sheer: 0.3,
});
const DECK = CASING.y[1];

// The sail, its lit band and its planes.
const SAIL = { x: [16, 36], width: 4.6, height: 8 };
const sailTop = bathyarch.sail(root, { wall: grey, cap: black, plane: grey, band: lamp }, {
  ...SAIL,
  foot: DECK - 0.2,
  chamfer: 1.8,
  band: { name: 'bridge_band', t: 0.6, over: 0.45 },
  cap: { t: 0.5, over: 0 },
  planes: { x: 27, y: DECK + 4.6, size: [4.5, 0.4, 3.4] },
});

// THE PLAN FEATURE (the header): a square screw tunnel on each quarter.
const TUNNEL = { x: [STERN, STERN + 9.4], z: [7, 16.4], y: [-4.7, 4.7] };
bathyarch.screwTunnels(root, { duct: grey, stay: rust, leg: rust, hub: black, blade: black, shaft: rust }, {
  ...TUNNEL,
  wall: 0.5,
  hub: { x: [STERN + 0.6, -58.4], r: [0.7, 1.4] },
  blades: { x: -62, count: 3, size: [0.9, 7.8, 0.4] },
  stay: { x: -59, t: 0.8, h: 1.2 },
  leg: { x: [-58, -48], z: [Z, 7.5], y: [-2.4, 2.4] },
  shaft: { x: [-59, -40], r: 1.5 },
});
const TUNNEL_Z = (TUNNEL.z[0] + TUNNEL.z[1]) / 2;
for (const [side, sgn] of [
  ['s', 1],
  ['p', -1],
])
  add(root, `rudder_${side}`, box(6, 5, 0.5), grey, [-61.4, TUNNEL.y[1] + 2.4, sgn * TUNNEL_Z]);

// "Prominent sensor arrays and fixed hydrophone masts": a lattice tower
// forward with the dish on its boom, one aft with three hydrophones in a
// frame, and a floodlight flat on each platform.
const TOWER_F = 45;
const TOWER_A = -26;
bathyarch.sensorTower(root, { grey, rust, lampM: lamp }, {
  tag: 'fwd',
  z: TOWER_F,
  legs: { x: 1.9, y: DECK + 4.4, reach: 1.9, size: [0.5, 9, 0.5] },
  braces: { lo: { y: DECK + 2.6, size: [4.4, 0.5, 4.4] }, hi: { y: DECK + 6.2, size: [4.2, 0.5, 4.2] } },
  platform: { y: DECK + 9.2, size: [5.6, 0.8, 5.6] },
  flood: { y: DECK + 9.75, size: [4.8, 0.3, 4.8] },
});
bathyarch.sensorTower(root, { grey, rust, lampM: lamp }, {
  tag: 'aft',
  z: TOWER_A,
  legs: { x: 1.9, y: DECK + 5.4, reach: 1.9, size: [0.5, 11, 0.5] },
  braces: { lo: { y: DECK + 3, size: [4.4, 0.5, 4.4] }, hi: { y: DECK + 7.6, size: [4.2, 0.5, 4.2] } },
  platform: { y: DECK + 11.2, size: [5.6, 0.8, 5.6] },
  flood: { y: DECK + 11.75, size: [4.8, 0.3, 4.8] },
});
bathyarch.drum(root, grey, {
  name: 'dish',
  radii: [3, 0.7],
  length: 1.3,
  cut,
  ...drawn([0, DECK + 12.2, TOWER_F + 1.6], [2.2, 0, 0]),
});
add(root, 'dish_boom', box(3.4, 0.6, 0.6), black, [TOWER_F + 0.5, DECK + 10.8, 0]);
bathyarch.whips(root, black, {
  cut,
  whips: [-1.5, 0, 1.5].map((z, i) => [`hydrophone_${i}`, 0.5, 3.8, drawn([z, DECK + 13.6, TOWER_A])]),
});
add(root, 'hydro_frame', box(1.4, 0.6, 5.2), rust, [TOWER_A, DECK + 15.6, 0]);

// The export's torpedo rack of three a side, no collars: a frame plate on
// each hull's outboard flank abreast the forward tower, 1.35 m proud.
bathyarch.torpedoRacks(
  root,
  { frame: black, tube: black },
  {
    racks: [
      { tag: 'p', side: 1, z: 38 },
      { tag: 's', side: -1, z: 38 },
    ],
    frame: { x: FLANK + 0.05, y: 0, size: [0.5, 4, 12.5] },
    tubes: [-1.3, 0, 1.3].map((y) => [FLANK + 0.75, y]),
    tube: { r: 0.6, length: 11 },
    cut,
    tubeName: (tag, i) => `torp_${tag}${i}`,
  }
);

// The patchwork, in value: on the two hulls' backs and outboard flanks.
for (const [side, sgn] of [
  ['s', 1],
  ['p', -1],
]) {
  const shell = `pressure_hull_${side}`;
  const plates =
    side === 's'
      ? [
          ['armor_s1', 'grey', [26, 2.5], [14, 77.1]],
          ['armor_s2', 'rust', [14, 2.5], [-16, 51.4]],
          ['armor_s3', 'grey', [12, 2.4], [-34, 77.1]],
          ['armor_s4', 'grey', [16, 2.5], [40, 25.7]],
          ['armor_s5', 'rust', [9, 2.4], [-8, 25.7]],
        ]
      : [
          ['armor_p1', 'grey', [22, 2.5], [16, -77.1]],
          ['armor_p2', 'rust', [16, 2.5], [-6, -51.4]],
          ['armor_p3', 'grey', [14, 2.4], [-30, -77.1]],
          ['armor_p4', 'grey', [12, 2.5], [-30, -25.7]],
          ['armor_p5', 'rust', [11, 2.4], [34, -25.7]],
        ];
  bathyarch.shellPlates(root, { grey, rust }, { on: shell, r: R, axis: [0, sgn * Z], t: 0.36, plates });
  bathyarch.shellPlates(root, { amber }, {
    on: shell,
    r: R,
    axis: [0, sgn * Z],
    t: 0.14,
    plates: [[`stencil_bow_${side}`, 'amber', [3.4, 1.4], [55, sgn * 77.1]]],
  });
  bathyarch.shellRivets(root, grey, {
    on: shell,
    r: R,
    axis: [0, sgn * Z],
    size: 0.6,
    rows: [{ tag: side, deg: sgn * 51.4, stations: [-44, -38, -32, -26, 2, 8, 14, 20, 26, 32, 38, 44, 50, 56] }],
  });
}

// "Sustained glow from vents, sensor arrays and lit ports": four engine
// vents on the hulls' backs over the drive, a lit line down each hull's
// shoulder and crown and down each edge of the casing, and one across each
// tunnel's after edge.
bathyarch.seatedLamps(root, vent, {
  on: ['pressure_hull_s', 'pressure_hull_p'],
  lamps: [
    ['engine_vent_0', [3.6, 0.35, 1.4], [-37, Z + 0.4]],
    ['engine_vent_1', [3.6, 0.35, 1.4], [-43, Z + 0.4]],
    ['engine_vent_2', [3.6, 0.35, 1.4], [-37, -Z - 0.4]],
    ['engine_vent_3', [3.6, 0.35, 1.4], [-43, -Z - 0.4]],
  ],
});
for (const [side, sgn] of [
  ['p', -1],
  ['s', 1],
]) {
  bathyarch.seatedLamps(root, lamp, {
    on: `pressure_hull_${side}`,
    lamps: [
      [`lightline_low_${side}`, [76, 0.2, 0.5], [8, sgn * (Z + 2.6)]],
      [`lightline_mid_${side}`, [54, 0.2, 0.5], [-5, sgn * (Z + 0.7)]],
    ],
  });
  bathyarch.seatedLamps(root, lamp, {
    on: 'casing',
    lamps: [[`lightline_up_${side}`, [30, 0.2, 0.3], [-4, sgn * 2.3]]],
  });
  add(root, `lightline_stern_${side}`, box(0.5, 0.2, 8.4), lamp, [STERN + 0.6, TUNNEL.y[1] + 0.1, sgn * TUNNEL_Z]);
}
bothSides((side, sgn) =>
  add(root, `stencil_stern_${side}`, box(3.4, 1.2, 0.12), amber, [-60, 0, sgn * (TUNNEL.z[1] + 0.06)])
);
bathyarch.deckPosts(root, grey, { on: 'sail_cap', r: 0.25, h: 5, posts: [['mast', [31, 0.9]]] });
add(root, 'mast_lamp', box(0.7, 0.7, 0.7), lamp, [31, sailTop + 5 + 0.35, 0.9]);

// The casing's own plate: patches, seams and dogged hatches on its crown.
bathyarch.deckPlates(root, { rust, black }, {
  on: 'casing',
  t: 0.2,
  plates: [
    ['patch_up_1', 'rust', [1.8, 1.6], [-34, -0.8]],
    ['patch_up_2', 'black', [1.6, 1.4], [-18, 1.0]],
    ['patch_up_3', 'rust', [1.7, 1.5], [-10, -1.1]],
    ['patch_up_4', 'black', [1.5, 1.5], [4, 0.9]],
    ['patch_up_5', 'rust', [1.8, 1.4], [10, -0.9]],
    ['patch_up_6', 'rust', [1.6, 1.6], [39, 1.0]],
    ['patch_up_7', 'black', [1.6, 1.4], [51, -0.6]],
  ],
});
bathyarch.plateSeams(root, rust, {
  on: 'casing',
  name: 'seam_up',
  stations: [-31, -14, 1, 13, 41],
  length: 4.4,
  w: 0.4,
  h: 0.2,
});
bathyarch.deckHatches(root, { hatch: black, wheel: rust }, {
  on: 'casing',
  r: 0.8,
  h: 0.3,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [
    ['hatch_up_a', [-36.5, 0.8]],
    ['hatch_up_b', [-6, 0.9]],
    ['hatch_up_c', [7, 0]],
    ['hatch_up_d', [49, 1.2]],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'cruiser-bathyarch.glb', { trim: bathyarch.TRIM });
