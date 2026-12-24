/**
 * The Acolyte, the Klaxon's — 58 m (docs/units.md, "The scouts"; the
 * Acolyte block of docs/asset-prompts-3d.md Block 3, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The ears that sit still, 58 m — the Listening made a hull that holds a
 * chokepoint rather than driving past it (SIG 10 idle, 20 cruise; no
 * weapon; HYD 60 under way, 85 stationary …). A squat three-tergite
 * carapace, wider in its limbs than in its shell: three overlapping
 * plates, the middle one the widest … Eight hydrophone limbs walked out
 * and planted, paired across the keel … each ending in a hydrophone spike
 * planted point-down … a short rostrum on the keel … A telson, and a
 * listening dome sunk low into the middle tergite. The limbs are the
 * array and the model shows them down and planted, which is the posture
 * it hears at 85 in … Nearly black: a photophore on every other limb's
 * knee, alternating sides down the hull, so that no lit knee answers
 * another across the keel" — said the Consortium's way: a submarine that
 * has been repaired rather than replaced. The block pairs the kind with
 * the Directorate, and the paragraph under it owes another navy the squat
 * shell, the planted array and the sunk dome. The waists, the fork, the
 * great ear and the rank of limbs are the Directorate's rule, and its
 * photophores are this navy's amber.
 *
 * Built, not ported (#2029, off #2023). Until then this file drew a
 * carbody of three decks with three cans standing through it and six
 * raked girder legs: no pressure hull and no sail, a mirror of 0.78 under
 * a floor of 0.85 and a fill of 0.42 under one of 0.65. Every number below
 * is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 58 m along +X, the hull axis at y = 0: the ram's point is
 * the bow at +29 and the screw hub's point the stern at −29, 23.8 m
 * across the pads, and 22.8 m from the hydrophones' faces to the sail's
 * cap. 118 parts, 2,200 triangles, five materials: `hull_black`,
 * `oxide_rust`, `iron_grey`, `hazard_amber` and `amber_lamp`. No accent is
 * named: the hull and its four pads are drawn to both sides, port at −z
 * (#642). What differs side to side is inside the outline: the jacks'
 * stations, the stripes, the stack and the patches.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the array's four jack pads, `fore_pad_s` and `_p` and `aft_pad_s` and
 * `_p` (`flankSlabs`). Each is one grey slab 13.5 m long and 3 m deep,
 * its top 0.4 m over the axis, from 6.2 m off the keel, inside the hull's
 * skin, to 11.9 m off it. The fore pair lies from x = +7.5 to +21 and the
 * after pair from −15 to −1.5, with 9 m of bare flank between them. Each
 * fore pad's leading outboard corner and each after pad's trailing one is
 * chamfered 2.2 m. The 4 m is measured off the widest ring that lies
 * beside a pad, not off the bare drum: the sheaths, 7.75 m off the keel,
 * and every pad's edge stands 4.15 m clear of them. The script refuses a
 * build under 4 off the sheaths. Where a pad passes a join between two
 * sheaths it is 4.4 m clear of the drum's 7.5 m flank. Nothing on a pad
 * stands outboard of its edge.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The rostrum**, `bow_ram`: a six-facet grey cone 3.5 m long on a
 *   radius of 1.6 m, its base 0.1 m inside the head's face.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): one black drum of fourteen plates on a radius of
 *   7.5 m from x = −15.5 to +22, its crown the middle of a plate: 15 m
 *   across on a 58 m hull, which is the "squat". A dished head in oxide
 *   plate draws in over 3.6 m to a face 5.2 m in radius, and a stern cone
 *   in oxide plate over 9 m to a radius of 1.6 m.
 * - **The three tergites**, in value: `tergite_0`, `_1` and `_2`
 *   (`hullSheaths`), three sheaths 0.25 m proud, 10, 13 and 9 m long, the
 *   black hull showing in the 2 m between two of them. The fore and after
 *   ones are oxide plate and the middle one, the longest, is the newest
 *   grey.
 * - **The walk and the sail**: two runs of black plate 2.4 m wide on the
 *   crown, `deck_walk` from x = +6.5 to +20.5 and `deck_walk_aft` from
 *   −13.5 to −0.5, their tops 0.55 m over the sheaths' crown. The sail
 *   stands through the fore run on the fore tergite: 6.5 m long and 2.8 m
 *   wide, its black wall 5.6 m from a foot let 0.3 m into the hull, its
 *   two fore corners chamfered 1.0 m, under a grey cap.
 * - **The listening dome**, `listening_dome` on its skirt
 *   (`pressureDome`): a black dome 6 m across at x = +3, pressed to 0.45
 *   of its radius and sunk into the middle tergite. Its rim, the oxide
 *   skirt's top, lies 0.45 m under the sheath's crown plate, so the dome
 *   leaves the plate 5.7 m across and its crown stands 0.9 m over the
 *   sheath's, 0.35 m over the walk's top. The skirt is under the plate on
 *   the crown and shows 0.17 m at the shoulders, where the sheath falls
 *   away. The walk stops 0.5 m short of the skirt fore and aft.
 * - **The array** (`plantedJacks`): six hydrophone jacks planted through
 *   the four pads, 9.9 m off the keel. `leg_s0` and `leg_s1` stand on the
 *   starboard fore pad at x = +17.5 and +10.5 and `leg_s2` on its after
 *   pad at −8.5; `leg_p0` on the port fore pad at +14 and `leg_p1` and
 *   `leg_p2` on its after pad at −5 and −12. Each is a black house 2.6 m
 *   square standing 1.8 m over the pad; an oxide ram 1.6 m across from
 *   inside the house down through the pad; an oxide collar where the ram
 *   leaves the pad's foot; the hydrophone, a black drum 3.6 m across
 *   lying face down, its face 9.8 m under the axis and 2.2 m under the
 *   hull's belly; and an oxide hydraulic line on the pad's top from the
 *   house inboard into the hull's skin.
 * - **The telson**: four grey fins on the cone (`sternFins`), 5.9 m long,
 *   reaching 4.2 m off the axis. One screw in its shroud
 *   (`shroudedScrew`), three blades through the hub, each a diameter
 *   4.8 m long. The hub runs out 2.9 m astern of the blades to a point
 *   0.6 m across.
 * - **The patchwork**: six shell patches, grey, black and oxide, no two
 *   alike port and starboard; twenty black rivets on the tergites'
 *   shoulders; a black `stack` on the after tergite 3 m to starboard; on
 *   each pad one patch and a rivet row along its inboard edge, and a
 *   hazard stripe across each of the two pads that carry one jack; on the
 *   walk two dogged hatches, two plates and three seams. No plate, seam
 *   or rivet lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 10 from tools/hull-maps/models.mjs):
 * "nearly black" is six lamps, by the names the file carried before the
 * redraw: `leg_s0_lamp`, `_s1_`, `_s2_`, `leg_p0_lamp`, `_p1_` and
 * `_p2_`, a plate a metre square on each jack house's top, 2.5 m over the
 * axis. No lit house answers another across the keel (`plantedJacks`
 * refuses a pair that does). Each lamp meets only the house it lies on
 * (`contacts.mjs`). The bake read raw E 5.86 and calibrated it to 0.92
 * against a target of 0.92, a gain of ×0.155.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs acolyte-bathyarch` read
 * the baked map on 8 December 2026: mirror 1.00; fill 0.69; one notch
 * 35 % deep, the bare flank between the pads; no forked reach; no limb;
 * its nearest plan a Consortium hull, and no Consortium kind over 0.85.
 * The law sets the Consortium no waist band. The figures against other
 * hulls are not quoted here: they move when those hulls are redrawn
 * (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The limbs are jacks through pads.** A limb becomes a machine's
 *   part: a jack-up rig's spud, plumb, with the hydrophone for its foot.
 *   "Walked out" is the pad, which carries the jack 9.9 m off the keel,
 *   and "planted" is the foot under the belly. The Chorister's stub wings
 *   carry its legs folded; these are down.
 * - **Six jacks, not eight, and every house lit.** The block now gives
 *   eight limbs and lights every other knee, four lamps. This file
 *   carried six legs and six lamps from the block as it read before
 *   #2066, and the lamps' names are kept, so all six are built and lit.
 * - **Four pads, two a side.** Three jacks a side in a rank, each
 *   standing 4 m clear, is the Directorate's limb rule to the letter. So
 *   a side's three stand on two pads, two on one and one on the other,
 *   and the sides are opposite: the file's tripod stance, kept inside a
 *   mirrored outline.
 * - **The tergites are three sheaths.** Segments go in value, as the
 *   Chorister's are two sheaths. "The middle one the widest" is the
 *   longest and the newest: a sheath wider than its neighbours is a step
 *   in the outline.
 * - **A radius of 7.5 m**, 0.26 of the length across, where the
 *   Thurible is slender for its length.
 * - **Clear of the sheaths, not of the drum.** At 11.9 m a pad clears the
 *   sheaths by 4.15 m.
 * - **The dome is black in an oxide skirt and carries no lamp.** The
 *   block lights the knees and nothing else.
 * - **"Sunk low" is a rim 0.45 m under the plate.** The cap that is left
 *   stands 0.9 m over the sheath, where the dome as first built stood
 *   2.0 m over it on a skirt 0.65 m out of the plate. The walk is broken
 *   for it, since a walk laid through would stand out of the cap.
 * - **No fork and no great ear.** The fore pair planted ahead of the head
 *   is the Directorate's forked reach, and one hydrophone larger than its
 *   partner would break the mirror for no job.
 * - **The sail** is the law's, not the block's.
 * - **Not carried:** the file's carbody, its three cans, its bow and
 *   stern blocks and its two pipe runs. A deck the hull's width with cans
 *   standing on it is what the law's first rule refuses.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 58;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_acolyte';

// One pressure hull, and a squat one: a fourteen-plate black drum 15 m
// across on a 58 m hull, a dished head and a stern cone. The three tergites
// are three sheaths of plate round it, the middle one the newest, the black
// hull showing at the two joins between them.
const R = 7.5;
const HULL = { from: -15.5, to: 22 };
const HEAD = { length: 3.6, tip: 5.2 };
const CONE = { length: 9, tip: 1.6 };
const SHEATH = { proud: 0.25, at: [[11.5, 21.5], [-3.5, 9.5], [-14.5, -5.5]] };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  cut,
});
bathyarch.hullSheaths(root, rust, { r: R, proud: SHEATH.proud, sheaths: [['tergite_0', SHEATH.at[0]]], cut });
bathyarch.hullSheaths(root, grey, { r: R, proud: SHEATH.proud, sheaths: [['tergite_1', SHEATH.at[1]]], cut });
bathyarch.hullSheaths(root, rust, { r: R, proud: SHEATH.proud, sheaths: [['tergite_2', SHEATH.at[2]]], cut });
const SKIN = R + SHEATH.proud;
const CROWN = hull.crown;

// "A short rostrum on the keel": a ram on the head's face, its point the bow.
const RAM = { r: 1.6, length: 3.5 };
bathyarch.ramCone(root, grey, { r: RAM.r, length: RAM.length, at: [BOW - RAM.length / 2, 0, 0], cut });

// THE ARRAY (the header): a jack pad on each flank fore and aft, four in
// all, and six hydrophone jacks planted through them. The law's 4 m is
// measured off the widest ring beside a pad, the sheath it lies along.
const PAD = { z: [6.2, 11.9], y: [-2.6, 0.4], chamfer: 2.2 };
const FORE = { x: [7.5, 21] };
const AFT = { x: [-15, -1.5] };
const fore = bathyarch.flankSlabs(root, grey, { name: 'fore_pad', ...FORE, ...PAD, chamfer: { fore: PAD.chamfer }, beside: SKIN });
const aft = bathyarch.flankSlabs(root, grey, { name: 'aft_pad', ...AFT, ...PAD, chamfer: { aft: PAD.chamfer }, beside: SKIN });
const clear = Math.min(fore.clear, aft.clear);
if (clear < 4) throw new Error(`acolyte: the pads stand ${clear} m clear of the sheaths`);

// "Hydrophone limbs walked out and planted": six jacks, two on the starboard
// fore pad and one on its after pad, one on the port fore pad and two on its
// after pad, so the stance is a tripod a side and no jack answers another
// across the keel.
const JACK_Z = 9.9;
const JACKS = [
  ['leg_s0', [17.5, JACK_Z]],
  ['leg_s1', [10.5, JACK_Z]],
  ['leg_s2', [-8.5, JACK_Z]],
  ['leg_p0', [14, -JACK_Z]],
  ['leg_p1', [-5, -JACK_Z]],
  ['leg_p2', [-12, -JACK_Z]],
];
const FOOT_Y = -9.8;
bathyarch.plantedJacks(root, { house: black, collar: rust, ram: rust, foot: black, line: rust }, {
  jacks: JACKS,
  top: PAD.y[1],
  under: PAD.y[0],
  house: [2.6, 1.9, 2.6],
  collar: { r: 1.3, h: 0.9 },
  ram: { r: 0.8 },
  foot: { r: 1.8, h: 0.9, y: FOOT_Y },
  line: { size: [0.5, 0.6], to: SKIN - 0.5 },
  cut,
});

// The walk on the crown, and the sail through it on the fore tergite.
// It is two runs, broken 0.5 m either side of the dome's well.
const DOME = { x: 3, r: 3.0, squash: 0.45, sunk: 0.45, skirt: 1.6 };
const WALK = { fore: [DOME.x + DOME.r + 0.5, 20.5], aft: [-13.5, DOME.x - DOME.r - 0.5], w: 2.4, t: 0.6 };
const WALK_TOP = CROWN + SHEATH.proud - 0.05 + WALK.t;
const WALKS = ['deck_walk', 'deck_walk_aft'];
[WALK.fore, WALK.aft].forEach(([from, to], i) =>
  add(root, WALKS[i], box(to - from, WALK.t, WALK.w), black, [(from + to) / 2, WALK_TOP - WALK.t / 2, 0])
);
bathyarch.sail(root, { wall: black, cap: grey }, {
  x: [12.5, 19],
  foot: CROWN - 0.3,
  height: 5.6,
  width: 2.8,
  chamfer: 1.0,
  cap: { t: 0.4, over: 0.2 },
});

// "A listening dome sunk low into the middle tergite": its rim, the skirt's
// top, lies `sunk` under the sheath's crown plate, so only the cap stands
// out of the plate and the skirt shows where the shoulders fall away.
bathyarch.pressureDome(root, { dome: black, skirt: rust }, {
  name: 'listening_dome',
  at: [DOME.x, CROWN + SHEATH.proud - DOME.sunk, 0],
  r: DOME.r,
  squash: DOME.squash,
  skirt: { h: DOME.skirt },
  cut,
});
add(root, 'stack', box(1.2, 3.2, 1.2), black, [-12, 8.2, 3.0]);

// "A telson": four fins on the cone and the one screw in its shroud, the
// hub drawn out to the stern.
bathyarch.sternFins(root, grey, { x: [-25.4, -19.5], t: 0.4, rudder: [1.0, 4.2], planes: [1.0, 4.2] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -25.6,
  shroud: { R: 2.4, tube: 0.3 },
  hub: { x: [STERN, -24.4], r: [0.3, 1.6] },
  blades: { x: -25.85, count: 3, size: [0.4, 4.8, 0.3] },
  cut,
});

// The patchwork, in value.
const PATCH = [
  ['tergite_0', ['shell_patch_0', 'grey', [2.4, 2.0], [19.5, 25.7]], ['shell_patch_1', 'black', [2.2, 1.8], [14.5, -51.4]]],
  ['tergite_1', ['shell_patch_2', 'rust', [2.6, 2.2], [8, -25.7]], ['shell_patch_3', 'black', [2.2, 1.8], [-1, 51.4]]],
  ['tergite_2', ['shell_patch_4', 'grey', [2.4, 2.0], [-8, 25.7]], ['shell_patch_5', 'black', [2.0, 1.8], [-12.5, -51.4]]],
];
for (const [on, ...plates] of PATCH) bathyarch.shellPlates(root, { grey, black, rust }, { on, r: SKIN, t: 0.25, plates });
const RIVETS = [
  ['tergite_0', black, { tag: '0s', deg: 51.4, stations: [13, 15, 17, 19] }, { tag: '0p', deg: -51.4, stations: [17, 19] }],
  ['tergite_1', black, { tag: '1s', deg: 51.4, stations: [1.5, 3.5, 5.5, 7.5] }, { tag: '1p', deg: -51.4, stations: [-2, 0, 2, 4] }],
  ['tergite_2', black, { tag: '2s', deg: 51.4, stations: [-7, -9, -11, -13] }, { tag: '2p', deg: -51.4, stations: [-7, -9] }],
];
for (const [on, mat, ...rows] of RIVETS) bathyarch.shellRivets(root, mat, { on, r: SKIN, size: 0.45, rows });

// Each pad's own plate: a patch where no jack stands, a hazard stripe across
// the two pads that carry one jack, and a rivet row along the inboard edge.
bathyarch.deckPlates(root, { rust, black }, { on: 'fore_pad_s', t: 0.2, plates: [['pad_patch_s0', 'rust', [1.6, 1.4], [14, JACK_Z]]] });
bathyarch.deckPlates(root, { rust, black }, { on: 'aft_pad_s', t: 0.2, plates: [['pad_patch_s1', 'black', [2.0, 1.6], [-12.4, JACK_Z - 0.4]]] });
bathyarch.deckPlates(root, { rust, black }, { on: 'fore_pad_p', t: 0.2, plates: [['pad_patch_p0', 'rust', [1.8, 1.4], [9.5, -JACK_Z]]] });
bathyarch.deckPlates(root, { rust, black }, { on: 'aft_pad_p', t: 0.2, plates: [['pad_patch_p1', 'black', [1.6, 1.4], [-8.5, -JACK_Z]]] });
add(root, 'hazard_stripe_s', box(0.8, 0.12, 3.4), amber, [-4, PAD.y[1] + 0.06, 9.8]);
add(root, 'hazard_stripe_p', box(0.8, 0.12, 3.4), amber, [18.4, PAD.y[1] + 0.06, -9.7]);
const EDGE = 8.25;
bathyarch.deckRivets(root, black, { on: 'fore_pad_s', name: 'pad_rivet', size: [0.45, 0.3, 0.45], rows: [{ tag: 'fs', z: EDGE, stations: [8.5, 14, 20] }] });
bathyarch.deckRivets(root, black, { on: 'aft_pad_s', name: 'pad_rivet', size: [0.45, 0.3, 0.45], rows: [{ tag: 'as', z: EDGE, stations: [-2.5, -5.5, -11.5, -14] }] });
bathyarch.deckRivets(root, black, { on: 'fore_pad_p', name: 'pad_rivet', size: [0.45, 0.3, 0.45], rows: [{ tag: 'fp', z: -EDGE, stations: [8.5, 10.5, 17, 20] }] });
bathyarch.deckRivets(root, black, { on: 'aft_pad_p', name: 'pad_rivet', size: [0.45, 0.3, 0.45], rows: [{ tag: 'ap', z: -EDGE, stations: [-2.5, -8.5, -14] }] });

// The walk's own: two dogged hatches, two plates and three seams.
bathyarch.deckHatches(root, { hatch: rust, wheel: grey }, {
  on: WALKS,
  r: 0.8,
  h: 0.3,
  wheel: { R: 0.45, t: 0.08 },
  hatches: [
    ['walk_hatch_a', [-10.5, 0]],
    ['walk_hatch_f', [8.2, 0.1]],
  ],
  cut,
});
bathyarch.deckPlates(root, { rust, grey }, {
  on: WALKS,
  t: 0.2,
  plates: [
    ['walk_plate_0', 'rust', [1.8, 1.5], [-7, 0.2]],
    ['walk_plate_1', 'grey', [1.6, 1.4], [-2.5, -0.2]],
  ],
});
bathyarch.plateSeams(root, rust, { on: WALKS, name: 'walk_seam', stations: [-12.4, -4.6, 10.8], length: 2.2, w: 0.3, h: 0.15 });

// "Nearly black": six lamps, one on each jack house, and the hull's whole
// light. No lit house answers another across the keel.
bathyarch.seatedLamps(root, lampM, {
  on: JACKS.map(([name]) => `${name}_house`),
  lamps: JACKS.map(([name, [x, z]]) => [`${name}_lamp`, [1.0, 0.3, 1.0], [x, z]]),
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^leg_\w+_(house|foot|ram)/);
bathyarch.assetNumber(root, '058', {
  deck: { on: ['tergite_0', 'shell_patch_0'], at: [16, 3.8], tall: 4.2 },
  flanks: { on: 'tergite_1', at: [2.8, 1], tall: 4.2 },
});

await exportGlb(root, 'acolyte-bathyarch.glb', { trim: bathyarch.TRIM });
