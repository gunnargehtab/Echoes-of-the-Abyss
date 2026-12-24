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
 * ship, and the measure read its plan just over the band of 0.75 like
 * the Corvette's. It is one pressure hull by the owner's reading of
 * 8 December 2026 (docs/asset-prompts-3d.md, under the SIZE CLASS
 * blocks); this script's first draw stood two side by side. Every number
 * below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 130 m along +X, the hull axis at y = 0: the sonar boss's
 * face is the bow at +65 and the two tunnels' after edges the stern at
 * −65, 32.8 m across the tunnels' outboard walls, 33.0 m over the
 * stencils on them, and 32.9 m from the keel skids' feet to the
 * hydrophones' heads. 176 parts, 2,876 triangles, six materials:
 * `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`, `amber_lamp`
 * at 3.5 and `amber_vent` at the 3.516 the export burned at. No accent is
 * named: every pair is drawn to both sides, port at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Consortium's SIZE CLASS block): "two screw tunnels, one on each
 * quarter, square in plan, each standing at least 4 m clear of the
 * pressure hull, with open water on the keel between them". Measured off
 * the model (`screwTunnels`, `quarterLegs`):
 *
 * - Each tunnel is a duct of four grey plates 0.5 m thick, open fore and
 *   aft, from x = −65 to −55.6 and from 7 m to 16.4 m off the keel: 9.4 m
 *   by 9.4 m in plan and 9.4 m high.
 * - Its outboard wall stands 4.4 m clear of the pressure hull's flank,
 *   which is 12 m off the keel.
 * - The water on the keel: 14 m between the two inboard walls for the
 *   8 m from the stern to the hull's tail at x = −57. Nothing crosses it.
 *   The tail's last 1.4 m, 6 m wide, stands between the tunnels' mouths.
 * - Each tunnel stands on a leg, `drive_leg_s` and `_p`: one oxide plate
 *   2.4 m thick on the screw's axis, its inboard edge inside the hull's
 *   tail from x = −47.5 to −56.5, its outboard edge chamfered out to
 *   14.5 m off the keel, and its after 4.4 m inside the duct, which it
 *   enters at the mouth and through the inboard wall's forward 0.9 m,
 *   and where it carries the screw's hub. It meets the hull, the duct
 *   and the hub, and shows from above between hull and duct.
 * - Inside each duct, a screw: three flat blades through its hub, each
 *   a diameter 7.8 m long.
 * - Neither of the other two carries it: each drives one shrouded screw
 *   on its keel.
 * - It carries neither of theirs. Nothing stands ahead of the boss on
 *   its bow, and amidships nothing stands 4 m clear of a flank: the
 *   torpedo racks stand 1.27 m.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): one black box 24 m in beam and 13 m deep from
 *   x = −46 to +55, its four chines chamfered, so that in section it is
 *   a flat 9.6 m wide on the crown, a shoulder falling 3.6 m in 7.2 m to
 *   a vertical flank 5.85 m high, and the same below. The bow, in oxide
 *   plate, draws in over 8 m to a face 12 m by 8 m with the grey sonar
 *   boss on it; the tail, in the same plate, over 11 m to 6 m by 6 m.
 *   Two frames in oxide stand 0.25 m proud, one at each end of the
 *   parallel body, clear of every lamp.
 * - **The casing**, `casing`: a grey turtleback on the crown's flat from
 *   x = −43 to +53, 9.2 m wide at its foot and 5.1 m on its own crown,
 *   3.1 m over the hull's, its ends drawn in. Under two fifths of the hull's beam,
 *   not a deck.
 * - **The sail**: 20 m long and 4.6 m wide, its wall 8 m from a foot let
 *   0.2 m into the casing; its two fore corners chamfered 1.8 m, a plane
 *   a side; grey wall, the lit `bridge_band` round its head under a
 *   black cap, and a mast to starboard carrying `mast_lamp`.
 * - **The sensor arrays and hydrophone masts** ("the fixed masts a
 *   kind's brief names", docs/factions.md): a lattice tower on the casing
 *   forward of the sail and a taller one aft, a floodlight flat on each
 *   platform. `dish_boom` is an arm 4 m long out of the forward
 *   platform's forward face, and the dish stands on its end, clear of
 *   the platform and the floodlight. The three hydrophones stand on the
 *   after floodlight's top and pass through `hydro_frame`.
 * - **A torpedo rack of three a side**, the export's, on a frame plate on
 *   each flank, 12.5 m long and centred abreast the forward tower.
 * - **The tunnels on their legs**, above; a rudder stands on each roof,
 *   0.55 m ahead of the roof's stern line.
 * - **The patchwork**: three armour plates on each flank and two on each
 *   shoulder, grey and oxide on black and no two alike port and
 *   starboard; a rivet row low on each flank and one down each
 *   shoulder's outboard edge; seven patches, five seams and four dogged
 *   hatches on the casing's crown; a hazard stencil on each bow shoulder
 *   and each tunnel's outboard wall. No plate lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 55 from tools/hull-maps/models.mjs):
 * "sustained glow from vents, sensor arrays and lit ports" is sixteen
 * lamps. Four engine vents on the shoulders over the drive. The two
 * tower floodlights and the bridge band. Two light lines down each
 * shoulder, the same port and starboard and each one unbroken strip:
 * `lightline_low_*` 76 m long 10 m off the keel and `lightline_mid_*`
 * 54 m long 6.6 m off it. `lightline_up_*`, 30 m down each edge of the
 * casing's crown. `lightline_stern_*` across each tunnel roof's after
 * edge. The mast lamp. The bake read raw E 72.13 and calibrated it to
 * 22.90 against a target of 22.88, a gain of ×0.316.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser-bathyarch` read
 * the baked map on 8 December 2026: mirror 1.00; fill 0.72; no waist; no
 * forked reach; nearest plan the Consortium's Lure, its nearest kin;
 * the Light Scout its nearest size class. `plans.mjs` reads the nearest plan
 * live.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The hull is a box, not a cylinder.** The law allows either. The
 *   tunnels stand 4 m clear, so the plan's rectangle is 8 m and more
 *   wider than the hull, and the fill floor of 0.65 wants a hull near
 *   24 m in beam on 130 m: a cylinder that wide is 24 m deep. A box 13 m
 *   deep with its chines chamfered shows the conn camera a crown, a
 *   falling shoulder and a flank, and no deck.
 * - **The crown's flat is as wide as the casing on it**, 9.6 m under
 *   9.2 m, so no flat shows beside the casing.
 * - **The tunnels stand abaft the hull**, their mouths 1.4 m ahead of the
 *   tail's end, so the keel between them is open for 8 m of their 9.4 m.
 * - **"Square in plan" is read to the letter**: 9.4 m by 9.4 m.
 * - **The legs are one plate a side on the screws' axis**, which is also
 *   the stay that carries each hub.
 * - **The torpedo racks stay.** The block names none; the export carried
 *   three a side, and they are kept as hardpoints.
 * - **The rudders stand on the tunnels' roofs**, in each screw's wash,
 *   since there is no keel abaft the tail to carry one.
 * - **The stern line is two**, one across each tunnel, where the export
 *   had one; the mast lamp is on a mast off the sail, where the export's
 *   lay on its dish.
 * - **Value.** The shell is black, the oldest plate; oxide is the bow,
 *   the tail, the frames and the legs; grey, the newest, is the casing,
 *   the sail, the tunnels and the towers. From above grey stands a step
 *   over black and oxide on the chart's value scale.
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

// The pressure hull: one box, its four chines chamfered, drawn in to a
// blunt bow with the sonar boss on its face and to a tail between the
// tunnels.
const HALF = [12, 6.5];
const HULL = { x: [-46, 55] };
const HEAD = { length: 8, half: [6, 4] };
const TAIL = { length: 11, half: [3, 3] };
const BOSS = { length: 2, r: [2.7, 1.7] };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  ...HULL,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: { x: [-44, 53.8], w: 0.7, proud: 0.25 },
});
const FLANK = hull.half;
add(root, 'bow_boss', cyl(BOSS.r[1], BOSS.r[0], BOSS.length, cut.round(BOSS.r[0])), grey, [BOW - BOSS.length / 2, 0, 0], [
  0,
  0,
  -Math.PI / 2,
]);
bothSides((side, sgn) => add(root, `keel_skid_${side}`, box(70, 1.2, 2.4), black, [4, -hull.crown - 0.5, sgn * 3]));

// The casing on the crown's flat: a turtleback, narrower than the flat.
const CASING = { y: [hull.crown - 0.3, hull.crown + 3.1], half: 4.6, crown: 0.55 };
bathyarch.casing(root, grey, {
  stations: [
    [53, 2.2],
    [49, CASING.half],
    [-38, CASING.half],
    [-43, 2.6],
  ],
  y: CASING.y,
  crown: CASING.crown,
  sheer: 0.3,
});
const DECK = CASING.y[1];

// The sail, its lit band and its planes; the mast and its lamp.
const SAIL = { x: [16, 36], width: 4.6, height: 8 };
const sailTop = bathyarch.sail(root, { wall: grey, cap: black, plane: grey, band: lamp }, {
  ...SAIL,
  foot: DECK - 0.2,
  chamfer: 1.8,
  band: { name: 'bridge_band', t: 0.6, over: 0.45 },
  cap: { t: 0.5, over: 0 },
  planes: { x: 27, y: DECK + 4.6, size: [4.5, 0.4, 3.4] },
});
bathyarch.deckPosts(root, grey, { on: 'sail_cap', r: 0.25, h: 5, posts: [['mast', [31, 0.9]]] });
add(root, 'mast_lamp', box(0.7, 0.7, 0.7), lamp, [31, sailTop + 5 + 0.35, 0.9]);

// THE PLAN FEATURE (the header): a square screw tunnel on each quarter, on
// a leg off the hull's tail.
const TUNNEL = { x: [STERN, STERN + 9.4], z: [7, 16.4], y: [-4.7, 4.7] };
bathyarch.screwTunnels(root, { duct: grey, hub: black, blade: black }, {
  ...TUNNEL,
  wall: 0.5,
  hub: { x: [STERN + 0.6, -58.4], r: [0.7, 1.4] },
  blades: { x: -62, count: 3, size: [0.9, 7.8, 0.4] },
});
bathyarch.quarterLegs(root, rust, {
  outline: [
    [-47.5, 9.5],
    [-47.5, 12],
    [-52, 14.5],
    [-60, 14.5],
    [-60, 9],
    [-56.5, 9],
    [-56.5, 2.5],
  ],
  y: [-1.2, 1.2],
});
const TUNNEL_Z = (TUNNEL.z[0] + TUNNEL.z[1]) / 2;
bothSides((side, sgn) => {
  add(root, `rudder_${side}`, box(5.4, 5, 0.5), grey, [-61.1, TUNNEL.y[1] + 2.4, sgn * TUNNEL_Z]);
  add(root, `stencil_stern_${side}`, box(3.4, 1.2, 0.12), amber, [-60, 0, sgn * (TUNNEL.z[1] + 0.06)]);
});

// "Prominent sensor arrays and fixed hydrophone masts": a lattice tower
// forward with the dish on a boom off its platform, one aft with three
// hydrophones in a frame, and a floodlight flat on each platform.
const TOWER_F = 43;
const TOWER_A = -26;
const FLOOD = 0.3;
const tower = (tag, x, legH) => {
  const top = DECK + legH - 0.2;
  bathyarch.sensorTower(root, { grey, rust, lampM: lamp }, {
    tag,
    z: x,
    legs: { x: 1.9, y: DECK + legH / 2 - 0.1, reach: 1.9, size: [0.5, legH, 0.5] },
    braces: {
      lo: { y: DECK + legH * 0.28, size: [4.4, 0.5, 4.4] },
      hi: { y: DECK + legH * 0.68, size: [4.2, 0.5, 4.2] },
    },
    platform: { y: top + 0.4, size: [5.6, 0.8, 5.6] },
    flood: { y: top + 0.8 + FLOOD / 2, size: [4.8, FLOOD, 4.8] },
  });
  return { platform: top + 0.4, lit: top + 0.8 + FLOOD };
};
const fwd = tower('fwd', TOWER_F, 9);
const aft = tower('aft', TOWER_A, 11);
// The boom: one arm out of the platform's forward face, the dish on its end.
const BOOM = { x: [TOWER_F + 2.4, TOWER_F + 6.4], t: 0.6 };
add(root, 'dish_boom', box(BOOM.x[1] - BOOM.x[0], BOOM.t, BOOM.t), black, [(BOOM.x[0] + BOOM.x[1]) / 2, fwd.platform, 0]);
bathyarch.drum(root, grey, {
  name: 'dish',
  radii: [3, 0.7],
  length: 1.3,
  cut,
  ...drawn([0, fwd.platform + 2.9, TOWER_F + 6.2], [2.2, 0, 0]),
});
// The hydrophones stand on the floodlight's top, through the frame.
const HYDRO = 3.8;
bathyarch.whips(root, black, {
  cut,
  whips: [-1.5, 0, 1.5].map((z, i) => [`hydrophone_${i}`, 0.5, HYDRO, drawn([z, aft.lit + HYDRO / 2, TOWER_A])]),
});
add(root, 'hydro_frame', box(1.4, 0.6, 5.2), rust, [TOWER_A, aft.lit + HYDRO - 0.5, 0]);

// The export's torpedo rack of three a side, no collars: a frame plate on
// each flank abreast the forward tower.
const RACK = 43;
bathyarch.torpedoRacks(
  root,
  { frame: black, tube: black },
  {
    racks: [
      { tag: 'p', side: 1, z: RACK },
      { tag: 's', side: -1, z: RACK },
    ],
    frame: { x: FLANK + 0.05, y: 0, size: [0.5, 4, 12.5] },
    tubes: [-1.3, 0, 1.3].map((y) => [FLANK + 0.75, y]),
    tube: { r: 0.6, length: 11 },
    cut,
    tubeName: (tag, i) => `torp_${tag}${i}`,
  }
);

// The patchwork, in value. On the flanks: three armour plates a side over
// a rivet row, no two alike port and starboard. On the shoulders: two a
// side, clear of every lamp.
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.36,
  plates: [
    ['armor_s1', 'grey', [26, 2.5], [14, 0.6], 1],
    ['armor_s2', 'rust', [14, 2.4], [-16, -0.6], 1],
    ['armor_s3', 'grey', [12, 2.4], [-34, 0.4], 1],
    ['armor_p1', 'grey', [22, 2.5], [10, -0.5], -1],
    ['armor_p2', 'rust', [16, 2.4], [-18, 0.6], -1],
    ['armor_p3', 'grey', [14, 2.4], [-36, -0.3], -1],
  ],
});
const RIVETS = [-42, -36, -30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36, 42, 48];
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RIVETS.map((x, i) => [`rivet_s${i}`, 'grey', [0.6, 0.6], [x, -2.5], 1]),
    ...RIVETS.map((x, i) => [`rivet_p${i}`, 'grey', [0.6, 0.6], [x, -2.5], -1]),
  ],
});
// A rivet row down each shoulder's outboard edge, outboard of the lower
// light line, where the chart sees it.
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ...RIVETS.map((x, i) => [`rivet_us${i}`, 'grey', [0.6, 0.6], [x + 3, 11.3]]),
    ...RIVETS.map((x, i) => [`rivet_up${i}`, 'grey', [0.6, 0.6], [x + 3, -11.3]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust, amber }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['armor_s4', 'grey', [10, 2.2], [34, 6.6]],
    ['armor_s5', 'rust', [8, 1.6], [-36, 6.1]],
    ['armor_p4', 'grey', [9, 2.2], [39, -6.6]],
    ['armor_p5', 'rust', [10, 1.6], [-37, -6.1]],
    ['stencil_bow_s', 'amber', [3.4, 1.4], [50, 9]],
    ['stencil_bow_p', 'amber', [3.4, 1.4], [50, -9]],
  ],
});

// "Sustained glow from vents, sensor arrays and lit ports": four engine
// vents on the shoulders over the drive; two unbroken light lines down
// each shoulder, the same port and starboard, with no plate under either;
// one down each edge of the casing's crown; one across each tunnel roof's
// after edge.
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull',
  lamps: [
    ['engine_vent_0', [3.6, 0.35, 1.4], [-34, 8.4]],
    ['engine_vent_1', [3.6, 0.35, 1.4], [-40, 8.4]],
    ['engine_vent_2', [3.6, 0.35, 1.4], [-34, -8.4]],
    ['engine_vent_3', [3.6, 0.35, 1.4], [-40, -8.4]],
  ],
});
for (const [side, sgn] of [
  ['p', -1],
  ['s', 1],
]) {
  bathyarch.seatedLamps(root, lamp, {
    on: 'pressure_hull',
    lamps: [
      [`lightline_low_${side}`, [76, 0.2, 0.5], [8, sgn * 10]],
      [`lightline_mid_${side}`, [54, 0.2, 0.5], [-1, sgn * 6.6]],
    ],
  });
  bathyarch.seatedLamps(root, lamp, {
    on: 'casing',
    lamps: [[`lightline_up_${side}`, [30, 0.2, 0.3], [-4, sgn * 2.3]]],
  });
  add(root, `lightline_stern_${side}`, box(0.5, 0.2, 8.4), lamp, [STERN + 0.4, TUNNEL.y[1] + 0.1, sgn * TUNNEL_Z]);
}

// The casing's own plate: patches, seams and dogged hatches on its crown,
// all inboard of its two light lines.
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
    ['patch_up_7', 'black', [1.6, 1.4], [47.5, -0.6]],
  ],
});
bathyarch.plateSeams(root, rust, {
  on: 'casing',
  name: 'seam_up',
  stations: [-31, -14, 1, 13, 37.2],
  length: 3.6,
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
    ['hatch_up_d', [-21.5, 1.1]],
  ],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(rack_frame|screw_tunnel_|tower_(fwd|aft)_(leg|platform))/);
bathyarch.assetNumber(root, '130', {
  deck: { on: 'sail_cap', at: [24.8, 0], tall: 4 },
  starboard: { on: ['pressure_hull', 'armor_s2'], at: [-4.2, 0.1], tall: 4.8 },
  port: { on: ['pressure_hull', 'armor_p1'], at: [-4.2, 0.1], tall: 4.8 },
});

await exportGlb(root, 'cruiser-bathyarch.glb', { trim: bathyarch.TRIM });
