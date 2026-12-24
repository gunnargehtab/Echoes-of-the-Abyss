/**
 * The Lure, the Klaxon's — 100 m (docs/units.md, "The siege hulls"; the
 * Lure block of docs/asset-prompts-3d.md Block 3, read with the Bathyarch
 * FACTION block and docs/factions.md "Silhouette law").
 *
 * "The song, 100 m — a PR-3 hull that sings for 60 s and doubles what
 * fauna hear from anything within 500 m of the point it sang at … (SIG 14
 * idle, 24 cruise, 55 singing; no weapon …). A segmented deep body … a
 * slender rostrum on the keel … three overlapping tergites and a jointed
 * abdomen of four plates drawn down toward the stern … a ribbed pressure
 * keel — with the abdomen's last plate spread into a sounding fan: five
 * chitin plates opened wide astern, two a side about a telson, a file
 * ridge down the abdomen's back with a plectrum limb raised over it from
 * the port flank, its knee standing outboard of the shell … and a
 * resonating bladder in the abdomen forward of the fan, showing through
 * the plate as a dome … the plan is antennae forward and a fan astern,
 * widest at the stern, where the sound leaves it" — said the Consortium's
 * way: a submarine that has been repaired rather than replaced. The block
 * pairs the kind with the Directorate, and the paragraph under it owes
 * another navy the rostrum forward and the fan astern, with the segmented
 * body and the raised plectrum. The antennae, the eyes, the waist at every
 * join, the limb rank and the spines are the Directorate's rule, and its
 * photophores are this navy's amber.
 *
 * Built, not ported (#2029, off #2023). Until then this file drew three
 * carapace slabs on a tail of four cans with five vanes splayed from the
 * last: no pressure hull and no sail, a fill of 0.53 under a floor of
 * 0.65. Every number below is a shape decision, and "WHAT THE BLOCK DID
 * NOT SAY" lists them. Metre-true at 100 m along +X, the hull axis at
 * y = 0: the ram's point is the bow at +50 and the telson's after edge
 * the stern at −50, 27.0 m across the fan, and 28.9 m from the keel ribs'
 * feet to the sail's cap. 176 parts, 3,456 triangles, six materials:
 * `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`,
 * `amber_lamp_unlit` and `amber_lamp`. The hull and the fan are drawn to
 * both sides, port at −z (#642).
 *
 * Accent: the plectrum crane, `plectrum_femur` — one girder crane on the port flank, its knee 2.4 m outboard of the drum, with no partner to starboard.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the sounding fan (`soundingBoards`). Five flat boards lie side by side
 * astern, 4 m over the axis, each 4.8 m wide and 0.6 m thick with 0.75 m
 * of water between two neighbours: `telson` on the keel line, `fan_s0`
 * and `fan_p0` beside it, `fan_s1` and `fan_p1` outboard. All five root
 * at x = −22 on `fan_beam`, an oxide beam 27 m long across the stern
 * cone's shoulder. The telson runs to the stern at −50, the inner pair to
 * −48 and the outer pair to −45.5, so the fan's after edge steps. The
 * outer boards' edges are 13.5 m off the keel. The 4 m is measured off
 * the widest ring on the hull, not off the bare drum: no ring lies beside
 * the fan, whose beam is 0.9 m astern of the last frame, so the measure
 * is that frame's 9.45 m, and the fan stands 4.05 m clear of it. The
 * script refuses a build under 4 off the frames. The sheaths, forward,
 * are 9.25 m off the keel. Nothing on a board stands outboard of its
 * edge.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The rostrum**, `bow_ram`: a six-facet grey cone 7.1 m long on a
 *   radius of 2.0 m, its base 0.1 m inside the head's face.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): one black drum of fourteen plates on a radius of
 *   9 m from x = −20 to +38, its crown the middle of a plate. A dished
 *   head in oxide plate draws in over 5 m to a face 6.2 m in radius, and
 *   a stern cone in oxide plate over 9 m to a radius of 2 m at −29.
 * - **The three tergites**, in value: `tergite_0`, `_1` and `_2`
 *   (`hullSheaths`), three sheaths of oxide plate 0.25 m proud round the
 *   forward body, 11.5, 11 and 11 m long, the black hull showing in the
 *   2 m between two of them.
 * - **The walk and the sail**: `deck_walk`, 24.5 m of grey plate 2.6 m
 *   wide on the crown over the two forward tergites. The sail stands
 *   through it on the second: 9 m long and 3.2 m wide, its black wall
 *   7.2 m from a foot let 0.3 m into the hull, its two fore corners
 *   chamfered 1.2 m, under a grey cap.
 * - **The ribbed pressure keel**, `keel` and six `keel_rib_*`
 *   (`ribbedKeel`): a black drum 48 m long under the hull from x = −11 to
 *   +37, 2.4 m in radius forward and 2.0 m aft, its crown 0.9 m inside
 *   the hull's belly, six oxide hoops round it.
 * - **The abdomen's four plates**, in value: four oxide ring frames 0.8 m
 *   wide and 0.45 m proud down the after body, at x = −4.5, −9.5, −14.5
 *   and −19.5, with the black hull showing in the four bays.
 * - **The file ridge**, `file_rail` and twelve `file_tooth_*`
 *   (`toothedRack`): a grey rail 12 m long, a metre to starboard of the
 *   keel line, on three oxide posts in the first three bays, its black
 *   teeth 2.1 m over the crown.
 * - **The plectrum crane** (`pickArm`): an oxide bracket on the port
 *   flank 2.5 m over the axis at x = −7.5; a grey girder from it up and
 *   outboard to a black knee block 14.2 m over the axis and 11.4 m off
 *   the keel, 2.4 m outboard of the drum's flank; a second girder from
 *   the knee inboard to a wrist block over the keel line; and the
 *   plectrum, a black disc hung from the wrist, its lower edge 0.9 m
 *   over the teeth.
 * - **The bladder**, `bladder_dome` on `bladder_plate`: a black dome
 *   3.1 m across on a grey saddle plate in the fourth bay, its crown
 *   2.6 m over the hull's, a step darker than the plate it sits on.
 * - **The fan**, above. On every board a rib in the lamp family's unlit
 *   finish down the middle of its top, an oxide knuckle over the beam
 *   and an oxide rivet row down each edge.
 * - **The drive**: four grey fins on the hub (`sternFins`), 7.6 m long,
 *   reaching 3.6 m off the axis, the upper rudder's top 0.1 m under the
 *   boards. One screw in its shroud (`shroudedScrew`), three blades
 *   through the hub, each a diameter 5.8 m long, 6.5 m across the shroud,
 *   all of it under the telson and the inner pair. The hub is a black
 *   shaft housing from the cone's end to the stern.
 * - **The patchwork**: nine shell patches, grey, black and oxide, no two
 *   alike port and starboard; sixteen rivets on the after body's
 *   shoulders; on the walk two dogged hatches, two plates, two seams and
 *   a hazard stripe. Fifteen studs in the unlit finish, `edge_row_*`,
 *   three to starboard and two to port at each tergite's after edge. No
 *   plate, seam, rivet or stud lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 14 from tools/hull-maps/models.mjs):
 * "nearly black" is ten lamps, by the names the file carried before the
 * redraw. `rim_lamp_s0..2` and `rim_lamp_p0..2` lie on the tergites'
 * shoulders 4 m off the keel line, one to a tergite a side, at x = +33.5,
 * +20.5 and +8 to starboard and +35.5, +22.5 and +2 to port.
 * `tail_lamp_s0` and `_s1` lie in the second and fourth bays to
 * starboard and `tail_lamp_p0` and `_p1` in the first and third to port.
 * No lamp answers another across the keel. The fan's ribs, the edge rows
 * and the bladder are built and never lit: the block lights them under
 * way and singing, a band the model at rest does not wear. Each lamp
 * meets only the plate it lies on (`contacts.mjs`). The bake read raw E
 * 6.06 and calibrated it to 1.22 against a target of 1.22, a gain of
 * ×0.201.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs lure-bathyarch` read the
 * baked map on 8 December 2026: mirror 0.99; fill 0.69; no waist; no
 * forked reach; no limb; its nearest plan a Consortium hull, and no
 * Consortium kind over 0.85. The figures against other hulls are not
 * quoted here: they move when those hulls are redrawn (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The fan is a rack of boards, not a spread.** The block's five
 *   plates open wide about a telson. This file drew them so, five vanes
 *   splayed from one joint, and `plans.mjs` read its plan at a fill of
 *   0.53 under the Consortium's floor of 0.65, with one notch 73 % deep:
 *   the water between splayed vanes is plan the bounding rectangle counts
 *   empty. Here the five lie parallel on one beam, square to it, which is
 *   the second rule's straight runs and square corners, and "two a side
 *   about a telson" is kept by count.
 * - **"Widest at the stern" is the fan's 27 m** against the hull's 18.9 m
 *   over its frames, from 0.045 to 0.29 of the length off the stern.
 * - **The fan rides 4 m over the axis.** So the screw turns under it and
 *   the plan's stern is plate, not water.
 * - **The boards step, 28, 26 and 23.5 m long**, and wear grey, black and
 *   grey outward from the telson, a pair in one value.
 * - **The tergites are three sheaths and the abdomen's plates four
 *   frames.** Segments go in value, as the Chorister's are two sheaths.
 *   "Lapped by the one ahead of it" is not drawn: a lap is a step in the
 *   outline.
 * - **A radius of 9 m**, 0.18 of the length across: a deep body, a
 *   little under the Verger's, which is the same length.
 * - **The plectrum is a crane.** A limb becomes a machine's part: two
 *   girders and two blocks. The block puts its knee outboard of the
 *   shell, and it is the one part of this hull with no partner.
 * - **The bladder is black on a grey plate.** The block has it "a step
 *   darker than the plate at rest". The file's dome was grey, from the
 *   block as it read before #2027.
 * - **The file is a metre to starboard**, so the plectrum's disc hangs
 *   beside the keel line and the dome astern of it stays on it.
 * - **The screw's hub is a shaft housing 21.3 m long.** The cone ends at
 *   −29 so the fan's beam has a shoulder to cross, and the screw sits
 *   astern under the boards.
 * - **The sail** is the law's, not the block's.
 * - **Not carried:** the file's six folded limbs, three a side, and the
 *   three whip aerials that stood for the block's crest spines. A limb
 *   rank and spines are the Directorate's rule. The block's antennae and
 *   eyes are its too, and this file never drew them.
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
root.name = 'consortium_lure';

// One pressure hull: a fourteen-plate black drum, a dished head and a short
// stern cone. The three tergites are three sheaths of oxide plate round its
// forward body, the black hull showing at the two joins between them; the
// abdomen's four plates are four ring frames down the after body.
const R = 9;
const HULL = { from: -20, to: 38 };
const HEAD = { length: 5, tip: 6.2 };
const CONE = { length: 9, tip: 2.0 };
const SHEATH = { proud: 0.25, at: [[26, 37.5], [13, 24], [0, 11]] };
const FRAME = { x: [-4.5, -9.5, -14.5, -19.5], w: 0.8, proud: 0.45 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: FRAME,
  cut,
});
bathyarch.hullSheaths(root, rust, {
  r: R,
  proud: SHEATH.proud,
  sheaths: SHEATH.at.map((span, i) => [`tergite_${i}`, span]),
  cut,
});
const SHEATHS = SHEATH.at.map((_, i) => `tergite_${i}`);
const CROWN = hull.crown;
const HULL_BOW = HULL.to + HEAD.length;

// "A slender rostrum on the keel": a ram on the head's face, its point the bow.
const RAM = { r: 2.0, length: 7.1 };
bathyarch.ramCone(root, grey, { r: RAM.r, length: RAM.length, at: [BOW - RAM.length / 2, 0, 0], cut });

// The ribbed pressure keel under the forward body.
bathyarch.ribbedKeel(root, { keel: black, rib: rust }, {
  x: 13,
  y: -CROWN - 1.2,
  radii: [2.4, 2.0],
  length: 48,
  ribs: { count: 6, t: 0.3, proud: 0.22, inset: 3 },
  cut,
});

// The walk on the crown over the two forward tergites, and the sail on it.
const WALK = { from: 12, to: 36.5, w: 2.6, t: 0.6 };
const WALK_TOP = CROWN + SHEATH.proud - 0.05 + WALK.t;
add(root, 'deck_walk', box(WALK.to - WALK.from, WALK.t, WALK.w), grey, [
  (WALK.from + WALK.to) / 2,
  WALK_TOP - WALK.t / 2,
  0,
]);
add(root, 'deck_stripe', box(6, 0.12, 0.7), amber, [31.5, WALK_TOP + 0.06, 0]);
bathyarch.sail(root, { wall: black, cap: grey }, {
  x: [14, 23],
  foot: CROWN - 0.3,
  height: 7.2,
  width: 3.2,
  chamfer: 1.2,
  cap: { t: 0.4, over: 0.2 },
});

// THE SOUNDING FAN (the header): five boards racked side by side astern on
// one beam, the telson on the keel line and two a side. The law's 4 m is
// measured off the widest ring on the hull, a frame, since no ring lies
// beside the fan itself.
const FAN = { y: 4.0, t: 0.6, root: -22, w: 4.8, gap: 0.75 };
const pitch = FAN.w + FAN.gap;
const RING = R + Math.max(FRAME.proud, SHEATH.proud);
const fan = bathyarch.soundingBoards(root, { skins: [grey, black], rib: unlit, knuckle: rust, rivet: rust, beam: rust }, {
  y: FAN.y,
  t: FAN.t,
  root: FAN.root,
  w: FAN.w,
  boards: [
    { name: 'telson', z: 0, aft: STERN, skin: 0 },
    { name: 'fan_s0', z: pitch, aft: -48, skin: 1 },
    { name: 'fan_p0', z: -pitch, aft: -48, skin: 1 },
    { name: 'fan_s1', z: 2 * pitch, aft: -45.5, skin: 0 },
    { name: 'fan_p1', z: -2 * pitch, aft: -45.5, skin: 0 },
  ],
  rib: { w: 0.7, h: 0.4, from: 0.14, to: 0.94, sink: 0.05 },
  knuckle: { l: 1.6, h: 0.5, w: 3.0, at: 1.6 },
  rivets: { pitch: 5, from: 5, size: [0.8, 0.35, 0.8], inset: 0.65 },
  // The boards sit on it. Sunk into them, as the builder has it, its ends and theirs were one plane.
  beam: { x: [-24, -20.8], h: 1.4, sink: 0 },
  beside: RING,
});
if (fan.clear < 4) throw new Error(`lure: the fan stands ${fan.clear} m clear of the frames`);

// The screw under the fan: a shaft housing from the cone's end to the stern
// and the screw in its shroud, clear under the boards.
bathyarch.sternFins(root, grey, { x: [-45.6, -38], t: 0.45, rudder: [1.0, 3.6], planes: [1.0, 3.6] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -45.8,
  shroud: { R: 2.9, tube: 0.35 },
  hub: { x: [STERN, -28.7], r: [0.4, 2.0] },
  blades: { x: -46.1, count: 3, size: [0.45, 5.8, 0.3] },
  cut,
});

// "A file ridge down the abdomen's back": a toothed rack a metre to
// starboard on the after body's crown, on three posts between the frames.
const crest = bathyarch.toothedRack(root, { rail: grey, tooth: black, post: rust }, {
  z: 1,
  from: -1,
  to: -13,
  top: [CROWN + 1.3, CROWN + 1.3],
  rail: { h: 0.5, w: 0.7 },
  teeth: 12,
  tooth: { l: 0.5, h: 0.8 },
  posts: { stations: [-2.5, -7.5, -12.5], on: ['pressure_hull'], sink: 0.3 },
});

// "A plectrum limb raised over it from the port flank, its knee standing
// outboard of the shell": one girder crane on a bracket low on the port
// flank, its knee over the water and its striker over the teeth.
const HIP_Y = 2.5;
const hipZ = -(Math.sqrt(R * R - HIP_Y * HIP_Y) - 0.6);
bathyarch.pickArm(root, { bracket: rust, girder: grey, block: black, pick: black }, {
  hip: [-7.5, HIP_Y, hipZ],
  knee: [-8.5, 14.2, -11.4],
  wrist: [-10.5, 13.0, 0.2],
  tip: [-11.2, crest(-11.2) + 0.9, 1],
  bracket: { size: [1.8, 2.0, 1.6] },
  femur: [1.1, 1.0],
  tibia: [1.0, 0.9],
  pick: { r: 1.2, flat: 0.3 },
});

// "A resonating bladder in the abdomen forward of the fan … a step darker
// than the plate at rest": a black dome on a grey saddle plate in the
// abdomen's last bay.
bathyarch.deckPlates(root, { grey }, { on: 'pressure_hull', t: 0.25, plates: [['bladder_plate', 'grey', [3.9, 3.6], [-17, 0]]] });
bathyarch.pressureDome(root, { dome: black, skirt: black }, {
  at: [-17, CROWN + 1.3, 0],
  r: 1.8,
  squash: 0.7,
  skirt: { h: 1.6 },
  cut,
});

// The patchwork, in value.
bathyarch.shellPlates(root, { grey, black }, {
  on: 'tergite_0',
  r: R + SHEATH.proud,
  t: 0.25,
  plates: [
    ['shell_patch_0', 'grey', [3.0, 2.4], [33, 51.4]],
    ['shell_patch_1', 'black', [2.4, 2.0], [29, -25.7]],
  ],
});
bathyarch.shellPlates(root, { grey, black }, {
  on: 'tergite_1',
  r: R + SHEATH.proud,
  t: 0.25,
  plates: [
    ['shell_patch_2', 'black', [2.8, 2.2], [16.5, 25.7]],
    ['shell_patch_3', 'grey', [2.6, 2.2], [19.5, -51.4]],
  ],
});
bathyarch.shellPlates(root, { grey, black }, {
  on: 'tergite_2',
  r: R + SHEATH.proud,
  t: 0.25,
  plates: [
    ['shell_patch_4', 'grey', [2.4, 2.0], [4, 25.7]],
    ['shell_patch_5', 'black', [2.2, 2.0], [7.5, -25.7]],
    ['shell_patch_6', 'grey', [2.0, 1.8], [5.5, 0]],
  ],
});
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.25,
  plates: [
    ['shell_patch_7', 'rust', [2.4, 2.0], [-12.5, 51.4]],
    ['shell_patch_8', 'grey', [2.2, 1.8], [-7.5, -51.4]],
  ],
});
// "Under way a dim row along each tergite's edge": three studs down each
// tergite's shoulder at its after edge, in the lamp family's unlit finish —
// built, and never lit.
SHEATH.at.forEach(([aft], i) =>
  bathyarch.shellRivets(root, unlit, {
    on: `tergite_${i}`,
    r: R + SHEATH.proud,
    size: 0.8,
    name: 'edge_row',
    rows: [
      { tag: `${i}s`, deg: 51.4, stations: [aft + 0.9, aft + 2.4, aft + 3.9] },
      { tag: `${i}p`, deg: -51.4, stations: [aft + 0.9, aft + 2.4] },
    ],
  })
);
bathyarch.shellRivets(root, grey, {
  on: 'pressure_hull',
  r: R,
  size: 0.45,
  rows: [
    { tag: 'as', deg: 25.7, stations: [-2.5, -12.5] },
    { tag: 'ap', deg: -25.7, stations: [-7.5, -17.5] },
    { tag: 'bs', deg: 51.4, stations: [-1.5, -3.5, -6.5, -8.5, -16.5, -18.5] },
    { tag: 'bp', deg: -51.4, stations: [-1.5, -3.5, -11.5, -13.5, -16.5, -18.5] },
  ],
});
bathyarch.deckHatches(root, { hatch: black, wheel: rust }, {
  on: 'deck_walk',
  r: 0.8,
  h: 0.3,
  wheel: { R: 0.45, t: 0.08 },
  hatches: [
    ['walk_hatch_a', [12.9, 0]],
    ['walk_hatch_f', [26.8, 0.2]],
  ],
  cut,
});
bathyarch.deckPlates(root, { black, rust }, {
  on: 'deck_walk',
  t: 0.2,
  plates: [
    ['walk_plate_0', 'black', [1.8, 1.6], [24.4, -0.2]],
    ['walk_plate_1', 'rust', [1.6, 1.4], [35.5, 0.2]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'deck_walk', name: 'walk_seam', stations: [25.65, 28.05], length: 2.4, w: 0.3, h: 0.15 });

// "Nearly black at rest, photophores in a pattern that repeats on neither
// side": six lamps on the tergites' shoulders, one to a tergite a side, and
// four on the abdomen's, one to a bay — none answering another.
const LAMP = [1.3, 0.35, 0.9];
const SHOULDER = 4.0;
bathyarch.seatedLamps(root, lampM, {
  on: SHEATHS,
  lamps: [
    ...[33.5, 20.5, 8].map((x, i) => [`rim_lamp_s${i}`, LAMP, [x, SHOULDER]]),
    ...[35.5, 22.5, 2].map((x, i) => [`rim_lamp_p${i}`, LAMP, [x, -SHOULDER]]),
  ],
});
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull',
  lamps: [
    ...[-7.5, -17.5].map((x, i) => [`tail_lamp_s${i}`, [1.1, 0.35, 0.9], [x, SHOULDER]]),
    ...[-2.5, -12.5].map((x, i) => [`tail_lamp_p${i}`, [1.1, 0.35, 0.9], [x, -SHOULDER]]),
  ],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(plectrum|(telson|fan_[ps]\d)(_rivet|$)|file_rail)/);
bathyarch.assetNumber(root, '100', {
  deck: { on: ['tergite_2', 'shell_patch_6'], at: [5.5, 0.3], tall: 5 },
  flanks: { on: 'tergite_0', at: [31.5, 0.9], tall: 5.2 },
});

await exportGlb(root, 'lure-bathyarch.glb', { trim: bathyarch.TRIM });
