/**
 * The Abyssal Submersible, the Klaxon's — 95 m (docs/units.md; the Abyssal
 * Submersible block of docs/asset-prompts-3d.md Block 3, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "Mid-size deep-raiding hull, 95 m, born to crush depth (Pressure Rating
 * 3, SIG 22 idle). Heavy segmented pressure carapace … Folded manipulator
 * limbs" — said the Consortium's way: a submarine that has been repaired
 * rather than replaced. The paragraph under the block owes another navy
 * those two nouns only. The waist, the pair carried ahead, the crusher
 * and the rank of limbs are the Directorate's rule; the head plate, the
 * rostrum, the eyes and the spines are not owed, and its red is this
 * navy's amber.
 *
 * Built, not ported (#2029, off #2023). Until then this file was a port of
 * the approved export, and the measure read its plan over the band of
 * 0.85 like the Bulwark's as that hull then stood: a drum 26.4 m across on
 * 95 m, its arms folded under the bow where no plan shows them. The nouns
 * are the
 * export's; every number below is a shape decision, and "WHAT THE BLOCK
 * DID NOT SAY" lists them. Metre-true at 95 m along +X, the hull axis at
 * y = 0: the viewport's face is the bow at +47.5 and the screw hub's
 * after face the stern at −47.5, 30.4 m across the claws' tips, and
 * 37.3 m from the skids' feet to the periscope's head. 140 parts and two
 * point lights, 3,302 triangles, five materials: `hull_black`,
 * `oxide_rust`, `iron_grey`, `hazard_amber` and `amber_lamp` at the 2.6
 * the export burned at. No accent is named: every pair is drawn to both
 * sides, port at −z (#642). The lamps and the parts the export named keep
 * their hyphens; the parts the navy's builders name have underscores.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the manipulators, one folded on each bow quarter (`foldedManipulators`).
 * Measured off the model:
 *
 * - `shoulder_s` and `_p`: an oxide block 3.4 m long on the forward end
 *   frame, from 8.4 m off the keel, inside the frame, to 12.9 m.
 * - `upper_arm_*`: a grey box girder 2.2 m wide from the shoulder 14.6 m
 *   aft to the elbow, its inboard face 10.7 m off the keel: 1.2 m off
 *   the drum's flank and clear of the end frame.
 * - `elbow_*`: a black block 2.6 m long across both girders, an
 *   `elbow_pin_*` stood through it.
 * - `forearm_*`: a grey girder 1.8 m wide, 19.8 m forward again outboard
 *   of the upper arm, to a black `wrist_*` abreast the head.
 * - `claw_*_a` and `_b`: two black fingers 5 m long ahead of the wrist,
 *   each yawed 0.16 rad off the girder's line.
 * - `arm_rest_*`: an oxide chock on the fifth band, from inside the band
 *   out under both girders, which lie on it.
 * - The 4 m is measured off the widest ring that lies beside the arm,
 *   not off the bare drum. The forearm's outboard face is 14.8 m off the
 *   keel: 4.1 m clear of the forward end frame, 10.7 m off it; 4.5 m
 *   where it passes the fifth band, 10.3 m; and 5.3 m clear of the bare
 *   drum's 9.5 m flank. The script refuses a build under 4 off the end
 *   frame. The elbow stands 15.0 m off the keel beside the fourth
 *   band, 4.7 m clear of it; the wrist 15.0 m beside the head; and the
 *   claws' tips 15.2 m beside the nose.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The nose**: `nose-housing`, an oxide box 7.6 m long, 11 m wide and
 *   7 m high on `end_cap_core`, a grey drum 6 m in radius on the head's
 *   face; `nose-viewport`, a lit slot 7.6 m wide let 0.2 m into the
 *   housing's forward face, is the bow.
 * - **The carapace**, `pressure_hull` and its two ends (`pressureHull`):
 *   one black drum of fourteen plates on a radius of 9.5 m from x = −33
 *   to +33. A dished head in oxide plate draws in over 4 m to a face
 *   6.8 m in radius; a cone in the same plate over 8 m to 2.4 m.
 * - **Its segments**: five grey reinforcement bands 3 m wide, 0.8 m
 *   proud, on a 13 m pitch, and a heavier grey frame at each end of the
 *   drum, 2.8 m wide and 1.2 m proud, with twelve black bolts round it on
 *   the face toward the hull's end. Seven rings and six bays of black
 *   plate between them.
 * - **The conning tower**, a sail in the bay between the third band and
 *   the fourth: 9 m long and 6.4 m wide, its grey wall 9 m from a foot
 *   let 0.4 m into the hull, its two fore corners chamfered 2 m, a plane
 *   a side, under an oxide cap. On the cap the `periscope`, 6 m, to port
 *   with its head, and the `snorkel`, 3.6 m, to starboard.
 * - **A ballast tank a side**, the export's, as a saddle tank: an oxide
 *   drum 20 m long and 2.4 m in radius, its axis 8.7 m off the keel and
 *   4.5 m under the hull's, so that it stands 1.6 m outboard of the
 *   flank, 1.9 m over its caps and straps. Under 4 m, which the law
 *   does not limit: its 4 m is a floor for the job's part, and the owner
 *   read a saddle tank under it as any Consortium hull's to bolt on
 *   (docs/asset-prompts-3d.md, "The Consortium's gear moves aft"). Each
 *   is laid over the first two bands, its after
 *   cap let into the first, and its two straps stand in the bays.
 * - **The pipework**: two grey runs on the crown, laid on the bands, 26 m
 *   to starboard of the keel and 13 m to port, an oxide elbow block at
 *   each end of each on a band.
 * - **The skids**: an oxide runner 40 m long a side, 4.2 m off the keel,
 *   on two black legs that stand under the second band and the fourth.
 * - **The stern**: four grey fins on the cone (`sternFins`), 9 m long.
 *   The two planes reach 14.8 m off the keel, as wide as the forearms;
 *   the rudders 10.5 m above and below the axis. Astern of them one screw
 *   in its shroud (`shroudedScrew`): two blades through the hub, each a
 *   diameter 10.4 m long, 0.6 m astern of the fins' after edge.
 * - **The patchwork**: four patches on the shell's shoulders between the
 *   bands, two oxide and two grey, each its own size, no two alike port
 *   and starboard; eighteen pads of grey and oxide on the shell, two on
 *   the nose housing, one on the tower's cap and two on each stern plane;
 *   four dogged hatches, on the crown fore and aft, the nose and the cap.
 *   None lies under a lamp, a pipe or a plane.
 *
 * LIGHT (gate 3, the bake's SIG 22 from tools/hull-maps/models.mjs):
 * twelve lamps by the export's names, and its two point lights. Four
 * running lights a side, `running-light-port-1..4` and `-stb-1..4`, each
 * 4.6 m long, seated on the shell in the four middle bays, the same
 * stations port and starboard. `tower-light-strip` along the cap's
 * starboard edge and `tower-dome-light` on its middle. `aft-beacon` on
 * the after end frame's crown, 2.0 m ahead of the upper rudder.
 * `nose-viewport`. Each meets only the part it lies on (`contacts.mjs`).
 * The bake read raw E 25.07 and calibrated it to 2.17 against a target
 * of 2.17, a gain of ×0.085.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs
 * abyssal-submersible-bathyarch` read the baked map on 8 December 2026:
 * mirror 1.00; fill 0.72; one notch of 16 %, which the Consortium's band
 * does not count; no forked reach; one part a side standing 4 m clear;
 * its nearest plan a Consortium hull, and no Consortium kind over 0.85.
 * The figures against other hulls are not quoted here: they move when
 * those hulls are redrawn (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **A drum 19 m across, not 26.4.** The export's plan was a slab with
 *   round ends, which was the Bulwark's until #2030 redrew it. At a fifth
 *   of the length the drum
 *   reads as a submarine from the conn camera and leaves the plan room
 *   for a part to stand clear inside the fill band.
 * - **The segments are bands on one drum**, as the export had them. A
 *   waist at a join is the Directorate's rule; these stand proud.
 * - **The limbs are one pair, on the bow quarters.** The export folded
 *   its two arms under the bow. Here they are the job's gear, the part
 *   that breaks the outline: boxed crane girders with square blocks at
 *   the joints, stowed along the flank on a rest. A rank of limbs is the
 *   Directorate's rule.
 * - **Clear of the end frame, not of the drum.** The law says "clear of
 *   the pressure hull", and the bands and frames are the carapace. A
 *   first build stood the forearm's face 14.5 m off the keel, 5.0 m off
 *   the drum and 3.8 m off the forward end frame; at 14.8 m it clears
 *   every ring by 4, and the upper arm no longer cuts the frame.
 * - **The tanks are tucked under the flank**, half inside the hull's
 *   beam. Standing 4 m clear they made the plan a slab again.
 * - **The fore planes are on the tower.** The export had a pair on the
 *   hull, where the arms lie now.
 * - **The patches lie flat on their plates.** The export stood each on
 *   edge with a rivet at each corner; a plate on edge shows the bake a
 *   line.
 * - **The beacon stands on the end frame.** At the export's station on
 *   the cone it would stand in this hull's upper rudder.
 * - **The root is `consortium_abyssal_submersible`**, as the navy's other
 *   scripts name theirs. The export's was `bathyarch-abyssal-submersible`,
 *   and nothing reads it.
 * - **One screw of two blades**, the shroud and hub the export's parts,
 *   on `shroudedScrew` as the navy's other redrawn hulls have it.
 */
import { THREE, add, box, cyl, hex, seat, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 95;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
// The running light at the 2.6 the approved export's burned at.
const lampM = bathyarch.ink.amberLamp(2.6);
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_abyssal_submersible';

// "Heavy segmented pressure carapace": one fourteen-plate drum under five
// reinforcement bands and a heavier frame at each end, a dished head and a
// stern cone.
const R = 9.5;
const HULL = { from: -33, to: 33 };
const HEAD = { length: 4, tip: 6.8 };
const CONE = { length: 8, tip: 2.4 };
const BAND = { x: [-26, -13, 0, 13, 26], w: 3.0, proud: 0.8 };
const END = { x: [-31.8, 31.8], w: 2.8, proud: 1.2 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: grey }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: { ...BAND },
  cut,
});
bathyarch.hullSheaths(root, grey, {
  r: R,
  proud: END.proud,
  sheaths: [
    ['end_frame_aft', [END.x[0] - END.w / 2, END.x[0] + END.w / 2]],
    ['end_frame_fore', [END.x[1] - END.w / 2, END.x[1] + END.w / 2]],
  ],
  cut,
});
const BOLT = { r: 0.45, h: 0.9, radius: R + 0.55, count: 12 };
bathyarch.boltRing(root, black, { name: 'cap-bolt-fore', x: END.x[1] + END.w / 2 + BOLT.h / 2 - 0.15, ...BOLT, cut });
bathyarch.boltRing(root, black, { name: 'cap-bolt-aft', x: END.x[0] - END.w / 2 - BOLT.h / 2 + 0.15, ...BOLT, cut });
const CROWN = hull.crown;

// The bow: the head's core, the nose housing on it, and the lit viewport —
// the bow.
const HEAD_END = HULL.to + HEAD.length;
const CORE = { length: 3.4, r: 6.0 };
add(root, 'end_cap_core', cyl(CORE.r, CORE.r, CORE.length, cut.round(CORE.r)), grey, [HEAD_END + CORE.length / 2 - 0.4, 0, 0], [
  0,
  0,
  -Math.PI / 2,
]);
const NOSE = { x: [HEAD_END + 2.2, BOW - 0.7], h: 7, w: 11, y: 0.6 };
add(root, 'nose-housing', box(NOSE.x[1] - NOSE.x[0], NOSE.h, NOSE.w), rust, [(NOSE.x[0] + NOSE.x[1]) / 2, NOSE.y, 0]);
add(root, 'nose-viewport', box(0.9, 1.6, 7.6), lampM, [BOW - 0.45, NOSE.y + 0.9, 0]);

// The conning tower: a sail between the third band and the fourth, its cap
// in older plate, the periscope and the snorkel.
const TOWER = { x: [2, 11], width: 6.4, height: 9 };
const towerTop = bathyarch.sail(root, { wall: grey, cap: rust, plane: grey }, {
  name: 'conning_tower',
  ...TOWER,
  foot: CROWN - 0.4,
  chamfer: 2,
  cap: { t: 0.8, over: 0.5 },
  planes: { x: 7, y: CROWN + 5, size: [3.6, 0.5, 2.4] },
});
bathyarch.deckPosts(root, grey, { on: 'conning_tower_cap', r: 0.45, h: 6, posts: [['periscope', [4.4, -1.7]]], cut });
add(root, 'periscope-head', box(1.8, 0.9, 0.9), rust, [4.9, towerTop + 6 + 0.35, -1.7]);
bathyarch.deckPosts(root, grey, { on: 'conning_tower_cap', r: 0.65, h: 3.6, posts: [['snorkel', [9.2, 1.7]]], cut });

// A ballast tank a side, capped fore and aft and strapped twice, each strap
// in a bay between two bands.
const TANK = { x: -17, length: 20, r: 2.4, z: R - 0.8, y: -4.5 };
bathyarch.ballastTanks(root, { brown: rust, grey, black }, {
  z: TANK.z,
  y: TANK.y,
  tank: { x: TANK.x, r: TANK.r, length: TANK.length },
  caps: { r: TANK.r + 0.3, width: 1.4, fore: TANK.x + TANK.length / 2 - 0.5, aft: TANK.x - TANK.length / 2 + 0.5 },
  straps: { r: TANK.r + 0.3, width: 1.0, aft: -19.5, fore: -9.9 },
  cut,
});

// THE MANIPULATORS (the header): one folded crane arm on each bow quarter.
// The law's 4 m is measured off the widest ring the arm lies beside, the
// forward end frame, and not off the bare drum.
const ARM = { off: R + END.proud, y: -2 };
const RING = R + Math.max(BAND.proud, END.proud);
const arms = bathyarch.foldedManipulators(root, { girder: grey, block: rust, joint: black, claw: black }, {
  ...ARM,
  upper: { w: 2.2, h: 2.0 },
  fore: { w: 1.8, h: 1.8 },
  gap: 0.1,
  shoulder: { x: [30.2, 33.6], z: [8.4], h: 3.2 },
  elbow: { x: 16.4, l: 2.6, h: 2.2, over: 0.2, pin: { r: 0.9, h: 3.0 } },
  wrist: { x: 35.4, l: 2.0, h: 2.0, over: 0.2 },
  claw: { size: [5.0, 1.1, 0.7], spread: 0.55, yaw: 0.16 },
  rest: { x: 26, l: 1.8, h: 0.9, z: 8.6 },
  cut,
});
if (arms.outer - RING < 4) throw new Error(`submersible: the arms stand ${arms.outer - RING} m clear of the end frame`);

// The stern: four fins on the cone, the planes standing clear, and the one
// screw in its shroud.
bathyarch.sternFins(root, grey, { x: [-44, -35], t: 0.7, rudder: [1.5, 10.5], planes: [1.5, arms.outer] });
bathyarch.shroudedScrew(root, { ring: grey, hub: rust, blade: black }, {
  x: -44.4,
  shroud: { R: 5.6, tube: 1.0 },
  hub: { x: [STERN, -40.4], r: [1.1, 2.5] },
  blades: { x: -45, count: 2, size: [0.8, 10.4, 0.6] },
  cut,
});

// A landing skid a side on two legs.
bathyarch.skids(root, { brown: rust, black }, {
  z: 4.2,
  skid: { size: [40, 1.2, 1.8], x: -2, y: -11.2 },
  legs: { size: [1.6, 2.6, 1.6], y: -9.6, fore: 13, aft: -13 },
});

// The pipework over the crown, laid on the bands: a run a side of the keel,
// neither where the other is, an elbow block at each end.
const PIPE_Y = CROWN + BAND.proud + 0.35;
const PIPES = [
  ['pipe-main', 1.3, [-26, 0]],
  ['pipe-main-2', -1.3, [-26, -13]],
];
bathyarch.keelPipes(root, grey, {
  pipes: PIPES.map(([name, z, [aft, fore]]) => [name, 0.5, fore - aft, [(aft + fore) / 2, PIPE_Y, z]]),
  cut,
});
for (const [name, z, [aft, fore]] of PIPES) {
  add(root, `${name}-elbow-a`, box(1.4, 1.2, 1.4), rust, [aft, PIPE_Y - 0.1, z]);
  add(root, `${name}-elbow-f`, box(1.4, 1.2, 1.4), rust, [fore, PIPE_Y - 0.1, z]);
}

// "Visibly patchworked repairs": four patches on the shell between the
// bands, two in older plate and two in newer, each its own size.
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.3,
  plates: [
    ['patch-1', 'rust', [7.0, 3.2], [19.5, 25.7]],
    ['patch-2', 'grey', [6.0, 3.0], [-19.5, -25.7]],
    ['patch-3', 'grey', [5.0, 3.2], [-6.5, 25.7]],
    ['patch-4', 'rust', [4.0, 2.6], [19.5, -25.7]],
  ],
});

// "Dim photophores", amber here: four running lights a side between the
// bands, the strip on the tower, the dome light, the aft beacon and the two
// point lights the export carried beside its meshes.
const BEARING = (51.43 * Math.PI) / 180;
bathyarch.hullLights(root, lampM, {
  running: {
    size: [4.6, 0.5, 0.9],
    stations: [-19.5, -6.5, 6.5, 19.5],
    y: (R + 0.5) * Math.cos(BEARING),
    z: (R + 0.5) * Math.sin(BEARING),
    on: Object.fromEntries(
      ['port', 'stb'].flatMap((side) => [1, 2, 3, 4].map((i) => [`${side}-${i}`, 'pressure_hull']))
    ),
  },
  strip: { size: [6, 0.5, 0.7], at: [6.5, towerTop + 0.25, TOWER.width / 2 + 0.05] },
  cut,
});
add(root, 'tower-dome-light', cyl(1.3, 1.6, 1.1, cut.round(1.6)), lampM, [6.8, towerTop + 0.55, 0]);
{
  const { at, rot } = seat(root, 'end_frame_aft', [END.x[0], 0, 0], { stand: 0.5, drop: true });
  add(root, 'aft-beacon', cyl(1.2, 1.4, 1.0, cut.round(1.4)), lampM, at, rot);
}
// The carapace's own division (docs/asset-prompts-3d.md Block 2c): pads of
// the other finishes on the shell between the bands, on the nose housing,
// the tower's cap and the stern planes, and a dogged hatch on the crown fore
// and aft of the tower — none under a lamp, a patch, a pipe or a plane. The
// inner pads at the ends sit at z 1.3, not 1.6, where two corners stood
// 37 mm clear of a facet that falls away under them (#2141).
const PAD = [1.6, 1.2];
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.2,
  plates: [
    ['crown-pad-1', 'grey', PAD, [19.5, 1.2]],
    ['crown-pad-2', 'rust', PAD, [-6.5, -1.1]],
    ['flank-pad-stb-1', 'grey', PAD, [-21.5, 4.4]],
    ['flank-pad-stb-2', 'rust', PAD, [-17.5, 4.2]],
    ['flank-pad-stb-3', 'rust', PAD, [3, 4.9]],
    ['flank-pad-stb-4', 'grey', PAD, [10.4, 4.9]],
    ['flank-pad-stb-5', 'grey', PAD, [28.9, 1.3]],
    ['flank-pad-stb-6', 'rust', PAD, [28.9, 4.6]],
    ['flank-pad-stb-7', 'rust', PAD, [-28.9, 1.3]],
    ['flank-pad-stb-8', 'grey', PAD, [-28.9, 4.6]],
    ['flank-pad-port-1', 'rust', PAD, [-8.5, -4.4]],
    ['flank-pad-port-2', 'grey', PAD, [-4.5, -4.2]],
    ['flank-pad-port-3', 'grey', PAD, [3, -4.9]],
    ['flank-pad-port-4', 'rust', PAD, [10.4, -4.9]],
    ['flank-pad-port-5', 'rust', PAD, [28.9, -1.3]],
    ['flank-pad-port-6', 'grey', PAD, [28.9, -4.6]],
    ['flank-pad-port-7', 'grey', PAD, [-28.9, -1.3]],
    ['flank-pad-port-8', 'rust', PAD, [-28.9, -4.6]],
  ],
});
const HATCH = { r: 0.65, h: 0.3, wheel: { R: 0.4, t: 0.08 }, cut };
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  ...HATCH,
  hatches: [
    ['crown-hatch-aft', [-19.5, -0.1]],
    ['crown-hatch-fore', [21.5, -1.2]],
  ],
});
bathyarch.deckPlates(root, { grey, black }, {
  on: 'nose-housing',
  t: 0.2,
  plates: [
    ['nose-pad-stb', 'grey', PAD, [42.6, 3.2]],
    ['nose-pad-port', 'black', PAD, [44.4, -3.4]],
  ],
});
bathyarch.deckHatches(root, { hatch: grey, wheel: black }, {
  on: 'nose-housing',
  ...HATCH,
  hatches: [['nose-hatch', [43.4, 0]]],
});
bathyarch.deckPlates(root, { grey, black }, {
  on: 'conning_tower_cap',
  t: 0.2,
  plates: [['cap-pad-port', 'grey', [1.4, 1.2], [9.2, -1.7]]],
});
bathyarch.deckHatches(root, { hatch: grey, wheel: black }, {
  on: 'conning_tower_cap',
  ...HATCH,
  hatches: [['cap-hatch-stb', [3.8, 0.9]]],
});
for (const [side, sgn] of [
  ['stb', 1],
  ['port', -1],
])
  bathyarch.deckPlates(root, { rust, black }, {
    on: `stern_plane_${side === 'stb' ? 's' : 'p'}`,
    t: 0.2,
    plates: [
      [`plane-pad-${side}-a`, 'rust', PAD, [-41.5, sgn * 8]],
      [`plane-pad-${side}-f`, 'black', PAD, [-37.5, sgn * 11.5]],
    ],
  });

bathyarch.glowLamps(root, {
  color: hex('#F2B233'),
  intensity: 4,
  range: 3.5,
  lamps: [
    ['glow-port', [0, 2.9, -12.4]],
    ['glow-stb', [0, 2.9, 12.4]],
  ],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(upper_arm|forearm|elbow|claw)/);
bathyarch.assetNumber(root, '095', {
  deck: { on: ['pressure_hull', 'patch-1'], at: [19, 4], tall: 4.2 },
  flanks: { on: 'pressure_hull', at: [-19.7, 2.5], tall: 4.4 },
});

await exportGlb(root, 'abyssal-submersible-bathyarch.glb', { trim: bathyarch.TRIM });
