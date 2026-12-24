/**
 * The Beacon — the Consortium's scout, 70 m (docs/units.md, "The scouts";
 * UNIT — Beacon in docs/asset-prompts-3d.md, read with the Bathyarch
 * FACTION block and docs/factions.md "Silhouette law").
 *
 * "The picket that shouts, 70 m — a cheap active sonar fired every 20 s at
 * SIG 80, and nothing else (SIG 30 idle, 42 cruise; no weapon; HYD 55). One
 * riveted pressure cylinder, stout for its length, a fifth as broad as it
 * is long, closed by a dished head at each end, with four stern fins, the
 * planes' tips a little outboard of the flank, and one shrouded screw abaft
 * the after head. Athwartships amidships, the transducer drum, carried high
 * in a bolted saddle let into the crown, a cheek fore and aft of it: a
 * banded cylinder bigger round than the hull that carries it, its two
 * dished heads standing at least 4 m clear of the pressure hull, one off
 * each flank … so the plan is a short bar crossed amidships by a shorter,
 * thicker one, and the cross is the sonar. A short sail ahead of the drum,
 * lower than its crown, with a dogged crew hatch in its top, a ballast tank
 * under each bilge inside the hull's plan, plate patchworked
 * older-under-newer."
 *
 * Built, not ported (#2030, off #2023; first built in #784). Until then
 * this file drew a box hull over a pressure body with the drum in a cradle
 * on its deck: a weather deck as wide as the hull, which the law's first
 * rule reads as a surface ship, and the measure read its plan under the
 * fill band. It is one pressure cylinder crossed by the drum by the owner's
 * answer of 9 December 2026, which chose the plan: a 14 m cylinder, the
 * drum 15 m across and 22.8 m over its heads. The nouns are the old file's,
 * every number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY"
 * lists them. Metre-true at 70 m along +X with no root scale, the hull axis
 * at y = 0: the bow head's face is the bow at +35 and the screw hub's after
 * face the stern at −35, 22.8 m across the drum's heads, and 24.0 m from
 * the lower rudder's foot to the top of the mast lamp. 102 parts, 2,472
 * triangles, six materials: `hull_black`, `oxide_rust`, `iron_grey`,
 * `hazard_amber`, `amber_lamp` and `amber_vent`. No accent is named: the
 * hull, the drum, the fins and the tanks are drawn to both sides, port at
 * −z (#642). What differs side to side is inside the outline: the patches,
 * the drum's hatch and the plates on its crown.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the sonar, `transducer_drum` and its heads `drum_head_s` and `_p`
 * (`transducerDrum`). Measured off the model:
 *
 * - The drum lies across the keel at x = 0, its axis 5 m over the hull's.
 *   It is a grey fourteen-plate drum 15 m across, a corner fore and aft and
 *   a plate 3.3 m wide on its crown, 18.8 m long; an oxide head 2 m long
 *   closes each end, drawn in to a face 11 m across.
 * - Each head's face is 11.4 m off the keel: 4.4 m clear of the flank,
 *   which is 7 m off it. 2.4 m of that is drum and 2 m is head.
 * - No ring lies abreast it. The nearest frames stand at x = ±11, 2.7 m off
 *   the flanges' corners, and the saddle's cheeks are 10 m across, inside
 *   the hull's 14 m. The script refuses a frame abreast the drum, a cheek
 *   wider than the hull, and a build under 4 m off the flank.
 * - It is bigger round than the hull: 15 m against 14 m. Its crown is
 *   12.3 m over the hull's axis, 5.5 m over the hull's crown, and its
 *   underside 2.3 m under the axis, so there is open water under it
 *   outboard of each flank.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): a black fourteen-plate drum 14 m in beam, a fifth of
 *   the length, a corner on each beam and a plate 3.1 m wide on its crown,
 *   6.8 m over the axis, from x = −29.4 to +32. A dished head in oxide
 *   plate closes each end, 3 m long and drawn in to a face 10 m across.
 *   The bow head's face is the bow and nothing stands ahead of it; the
 *   after head's is at −32.4. Four oxide frames 0.6 m wide stand 0.25 m
 *   proud, at x = −26.5, −11, +11 and +31.
 * - **The sail** (`sail`): 9.5 m long and 3.2 m wide from x = +12 to
 *   +21.5, its black wall 4 m from a foot let 0.3 m into the crown, its two
 *   fore corners chamfered 1.1 m, under a grey cap 0.2 m proud whose top is
 *   10.9 m over the axis, 1.4 m under the drum's crown. `crew_hatch`, a
 *   dogged hatch 1.8 m across, is on the cap at x = +15; `stencil_sail`, a
 *   hazard band 2.2 m long, is across both walls at x = +18.
 * - **The saddle**, `drum_chock_f` and `_a`: a cheek of oxide plate fore
 *   and aft of the drum, each one box 4 m along the keel, from 5.2 m to
 *   9.2 m off the drum's axis, and 10 m across. Its foot is 0.5 m inside
 *   the shell at its corners and deeper everywhere else; its top is 2 m
 *   over the hull's crown and 3.8 m over the drum's axis, so the cheeks
 *   stand over the drum's widest line and their inboard faces are 1.1 m
 *   inside it. Five grey hex bolts 0.6 m across stand along each cheek's
 *   top, 2 m apart, 8.5 m off the drum's axis.
 * - **The drum**, above. Round it, a side: `drum_hoop_*0`, a black flange
 *   16 m across and 0.8 m wide, 5.8 m off the keel, over the hull's
 *   shoulder and run into it; `hoop_lamp_*`, the lit hoop, 15.6 m across
 *   and 0.6 m wide, 8.2 m off the keel, outboard of the flank;
 *   `drum_hoop_*1`, a second flange on the head's joint, 9.4 m off the
 *   keel. On the crown's plate: `drum_hatch`, an oxide coaming 2.4 m
 *   across, 2.6 m to port of the keel, under a black dogging wheel;
 *   `drum_mast` on the keel line, 3 m tall and let 0.2 m into the plate,
 *   with `mast_lamp`, an orb 1.2 m across, on its head, the highest thing
 *   on the hull at 16.0 m over the axis. Four patches, oxide and black on
 *   grey: two on the crown's plate, one on the plate ahead of it and one
 *   on the plate abaft.
 * - **The ballast tanks** (`keelTanks`): `ballast_s` and `_p`, a grey
 *   six-plate drum 3 m across and 30 m long under each bilge, from x = −16
 *   to +14, an oxide cap 2.4 m long on each end. Each is seated 0.5 m into
 *   the bilge plate, its axis 6.4 m under the hull's and 4.7 m off the
 *   keel, so its outboard edge is 6.2 m off the keel, inside the flank,
 *   and it does not show from above. Its foot is 7.7 m under the axis. The
 *   script refuses a tank that reaches the flank.
 * - **The stern** (`sternFins`, `shroudedScrew`): four grey fins 0.5 m
 *   thick and 5.55 m long from x = −33.55 to −28, their roots in the after
 *   head and the shell ahead of it. The rudders reach from 2.4 m to 8 m
 *   above and below the axis, and the planes to 8.5 m off the keel, 1.5 m
 *   outboard of the flank, which shows them from above. Abaft the head's
 *   face, one shroud 6.6 m across at x = −33.7, its ring 0.15 m over the
 *   four fins' after edges; the hub is 3.2 m long, from the stern to 0.6 m
 *   inside the head's face, with three blades through it, each a diameter
 *   4.2 m long: a tip passes 0.3 m inside the fins' inner edges and 0.1 m
 *   abaft their after edges, and clear of the ring. The script refuses a
 *   ring the fins do not reach.
 * - **The patchwork**: on the shell, five patches on the plates two round
 *   from the crown's, two to starboard and three to port, and six small
 *   plates on the shoulders' plates, grey and oxide on black, no two alike
 *   port and starboard; four patches, five seams and `after_hatch`, a
 *   dogged hatch at x = −13.2, on the crown's plate; seven rivets a side on
 *   the plates three round; a hazard stripe on each shoulder of the bow
 *   head. No plate lies under a lamp, and none lies across a frame.
 *
 * LIGHT (gate 3, the bake's SIG 30 from tools/hull-maps/models.mjs): "Dim
 * amber running lights along the crown's shoulders and a lit hoop round
 * each end of the drum, outboard of the flank, at rest" is eleven lamps
 * with the mast's, and it is all the light. The two hoop lamps are in the
 * vent finish, the amber banked down, the navy's machinery light. In the
 * lamp finish, the navigation fixture: `runlight_s0..3` and `_p0..3`, four
 * a side at x = +26, +15.5, −14.5 and −23.5, each 1.5 m by 0.7 m and lying
 * on the plate beside the crown's, 3 m off the keel, clear of the drum,
 * the saddle, the sail and the frames; and the mast lamp, the navigation
 * mark the band table's floor row licenses at every band. The export's
 * audit counts 29.0 m² facing up, no lamp hidden
 * and none floating. "The hoops brightening to a sustained glow under way"
 * names no lamp of its own: `applyLiveGlow` scales these same lamps by
 * E(42) / E(30), so nothing is clad in `amber_lamp_unlit`
 * (docs/models-plan.md §3.2 rules 1–2), and the ping's flood is a transient
 * and not a lamp (rule 3). The bake read raw E 19.36 and calibrated it to
 * 3.83 against a target of 3.84, a gain of ×0.196.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs beacon` read the baked
 * map on 10 December 2026: mirror 1.00; fill 0.69; no waist; no forked
 * reach; no limb; its nearest plan a Consortium hull, and no Consortium
 * kind over 0.85. The owner's mock read fill 0.68; the stern planes are a
 * little longer here and the screw is a ring where the mock drew a block.
 * The figures against other hulls are not quoted here: they move when
 * those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The hull, its frames, the
 * drum, its heads, its flanges and its lit hoops are fourteen; the screw's
 * ring is eight; the tanks, the hatches and their wheels, the bolts, the
 * mast and the hub are six. PANELS: the median unlit part reads 1.6 m from
 * above, over 66 parts.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The drum's axis is 5 m over the hull's.** The block gives the plan
 *   and "let into the crown". A drum bigger round than the hull cannot sit
 *   on the crown: its crown would stand 21 m over the axis. At 5 m it is
 *   let 9.1 m down through the hull's 13.6 m and stands 5.5 m over the
 *   crown, the saddle's cheeks 2 m.
 * - **The saddle is two cheeks, and no bed.** The old cradle stood on a
 *   bed plate on a deck. A pressure hull has no deck, and a bed wide
 *   enough to show would be one.
 * - **Every ring of the drum is turned half a plate**, so its width in
 *   plan is its diameter, as the hull's beam is, and a plate lies on its
 *   crown under the hatch and the mast.
 * - **Value.** The shell is black, the oldest plate; oxide is the hull's
 *   heads, the frames, the saddle and the drum's heads; grey, the newest,
 *   is the drum, the sail's cap, the fins and the tanks. The old file drew
 *   the drum black with grey heads on a grey deck. On a black shell a
 *   black drum would not show from above, so the drum takes the newer
 *   plate and its flanges the black: the cross reads in value on the chart.
 * - **One lit hoop a side, outboard of the flank**, between the two
 *   flanges, as the old file placed it against its outer flange.
 * - **The fins.** The block names four. The planes reach 1.5 m outboard of
 *   the flank and the upper rudder 1.2 m over the crown, so both show; the
 *   planes are inside the drum's width and do not widen the plan's
 *   rectangle.
 * - **The screw is a ring on the fins**, 2.6 m of the length abaft the
 *   after head, as the navy's other shrouded cylinders carry theirs. The
 *   Caisson, which #2030 redrew after this hull, turns an open screw.
 * - **The tanks lie under the bilge**, where a tank's whole width is
 *   inside the hull's beam. On the plate above that one, a tank 3 m across
 *   would stand outboard of the flank and show in the plan.
 * - **The sail is 4 m tall and has no planes.** The block calls it short,
 *   and it stays under the drum's crown.
 * - **A hatch abaft the drum, and the stencils.** The block names the
 *   drum's hatch and the sail's. `after_hatch` is the way into the after
 *   end; the hazard stripes and the sail's band are paint, the navy's
 *   asset number (Block 2), and none is lit.
 * - **No stack, no vents, no bow lamp.** The block names none, and a scout
 *   that is "a cheap active sonar … and nothing else" carries nothing the
 *   block does not give it.
 * - **Not carried:** the old file's box hull and its deck, the banded
 *   pressure body with its bolted end caps, the flank plates and the
 *   rubbing strakes, the cradle's bed, the prop tunnel in a notched
 *   transom and the deck's twenty-two fittings.
 *
 * Every part comes from `factions/bathyarch.mjs`. `transducerDrum` was
 * written for this hull there in #784 and #2030 rebuilt it round a saddle;
 * `bandedHull` and `runningLights`, which this file was the last caller
 * of, went with it. Coordinate tables below are laid out as tables on
 * purpose; `tools/**\/*.mjs` is outside the repo's Prettier scope
 * (package.json) precisely so they can be.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the bow head's face at +35, the screw hub's after face at −35. */
const L = 70;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_beacon';

// One riveted pressure cylinder, stout for its length: a fourteen-plate drum
// 14 m in beam, a fifth of the length, closed by a dished head at each end.
// The bow head's face is the bow; the after head's stands 2.6 m ahead of the
// stern, which is the screw's. Four frames in older plate, one near each end
// of the parallel body and one off each cheek of the saddle. None stands
// abreast the drum, where the law's 4 m is measured.
const R = 7;
const HEAD = { length: 3, tip: 5 };
const SCREW = 2.6;
const HULL = { from: STERN + SCREW + HEAD.length, to: BOW - HEAD.length };
const FRAME = { x: [-26.5, -11, 11, 31], w: 0.6, proud: 0.25 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: HEAD,
  frames: FRAME,
  cut,
});
const CROWN = hull.crown;
const FACE = HULL.from - HEAD.length;

// THE TRANSDUCER DRUM (the header): athwartships amidships, bigger round
// than the hull, its axis 5 m over the hull's, so it stands 5.5 m over the
// crown and its underside is 2.3 m under the hull's axis, with open water
// under it outboard of each flank. Two cheeks of older plate across the
// crown carry it, their tops over its widest line, bolted along them. A
// flange a side over the hull's shoulder and one on each head's joint, the
// lit hoop between them outboard of the flank; the inspection hatch on the
// crown to port, the mast on the keel line.
const DRUM = { at: [0, 5, 0], r: 7.5, length: 18.8 };
const CHEEK = { size: [4, 4.6, 10], x: 7.2, y: 6.5 };
const HATCH = { r: 1.2, h: 0.5 };
// A wheel lies on its coaming: its six-plate tube's underside is a plate,
// `t · cos(π/6)` under its centre (`deckHatches` says the same of its own).
const WHEEL = { R: 0.55, t: 0.1 };
const drum = bathyarch.transducerDrum(
  root,
  { drum: grey, head: rust, hoop: black, lamp: vent, chock: rust, bolt: grey, hatch: rust, wheel: black, mast: grey, mastLamp: lampM },
  {
    ...DRUM,
    saddle: {
      chock: CHEEK,
      bolts: { z: [-4, -2, 0, 2, 4], x: 8.5, r: 0.3, h: 0.4, sink: 0.1 },
    },
    heads: { length: 2, tipR: 5.5 },
    hoops: { z: [5.8, 9.4], r: 8, width: 0.8 },
    hoopLamps: { z: 8.2, r: 7.8, width: 0.6 },
    hatch: {
      ...HATCH,
      z: -2.6,
      sink: 0.15,
      wheel: { ...WHEEL, dy: HATCH.h / 2 + WHEEL.t * Math.cos(Math.PI / cut.round(WHEEL.t)) },
    },
    mast: { rTop: 0.3, r: 0.4, h: 3, sink: 0.2, lamp: { r: 0.6, dy: 0.3 } },
    cut,
  }
);
// The law's 4 m, off the flank: no frame stands abreast the drum and the
// cheeks are inside the hull's beam, so the flank is what it is read off.
const abreast = FRAME.x.some((x) => Math.abs(x) - FRAME.w / 2 < drum.across / 2);
if (abreast) throw new Error('beacon: a frame stands abreast the drum, and the 4 m is measured off it');
if (CHEEK.size[2] / 2 >= R) throw new Error('beacon: a cheek of the saddle is as wide as the hull, and the 4 m is measured off it');
if (drum.out - R < 4) throw new Error(`beacon: the drum's heads stand ${drum.out - R} m clear of the flank`);
if (DRUM.r <= R) throw new Error('beacon: the drum is no bigger round than the hull that carries it');

// "A short sail ahead of the drum with a dogged crew hatch in its top": one
// plate on edge on the crown, its fore corners chamfered, its cap under the
// drum's crown; the hatch on the cap, a hazard band across both walls.
const SAIL = { x: [12, 21.5], width: 3.2, height: 4 };
bathyarch.sail(root, { wall: black, cap: grey }, {
  ...SAIL,
  foot: CROWN - 0.3,
  chamfer: 1.1,
  cap: { t: 0.4, over: 0.2 },
});
bathyarch.deckHatches(root, { hatch: rust, wheel: black }, {
  on: 'sail_cap',
  r: 0.9,
  h: 0.35,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [['crew_hatch', [15, 0]]],
  cut,
});
add(root, 'stencil_sail', box(2.2, 0.7, SAIL.width + 0.1), amber, [18, CROWN + 2.4, 0]);

// "A ballast tank under each bilge inside the hull's plan": one a side,
// seated on the bilge plate 0.5 m into the shell, capped in older plate.
// The seed is 145° round from the crown, which is on the plate under the
// bilge's corner: on the plate above it a tank this size stands outboard of
// the flank.
const TANK = { r: 1.5, x: -1, length: 30 };
const bilge = (sgn) => [9 * Math.cos((145 * Math.PI) / 180), sgn * 9 * Math.sin((145 * Math.PI) / 180)];
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  tanks: [
    ['s', TANK.x, TANK.length, bilge(1)],
    ['p', TANK.x, TANK.length, bilge(-1)],
  ],
  r: TANK.r,
  cap: { length: 2.4, tip: 0.55, sink: 0.1 },
  sink: 0.5,
  cut,
});
for (const name of ['ballast_s', 'ballast_p'])
  if (Math.abs(root.getObjectByName(name).position.z) + TANK.r >= R)
    throw new Error(`beacon: ${name} reaches the flank, and a tank is inside the plan`);

// The stern: four fins, their roots in the after head and the shell ahead
// of it, their after edges carrying the shroud; one screw abaft the head,
// its hub run 0.6 m into the head's face. A ring is carried when a fin's
// after edge is inside its tube: the tube is six plates with a corner on
// its outer face, so it reaches `tube · sin 60°` along the keel, and the
// ring's eight corners put its centre line `R` off the axis at each fin.
const RING = { x: STERN + 1.3, R: 2.95, tube: 0.35 };
const FIN = { aft: RING.x + 0.15, inner: 2.4 };
if (FIN.aft >= RING.x + RING.tube * Math.sin(Math.PI / 3) || FIN.inner >= RING.R)
  throw new Error('beacon: the fins do not reach the shroud, and nothing else carries it');
bathyarch.sternFins(root, grey, { x: [FIN.aft, -28], t: 0.5, rudder: [FIN.inner, 8.0], planes: [FIN.inner, 8.5] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: RING.x,
  shroud: { R: RING.R, tube: RING.tube },
  hub: { x: [STERN, FACE + 0.6], r: [0.6, 1.4] },
  blades: { x: RING.x - 0.2, count: 3, size: [0.5, 4.2, 0.3] },
  cut,
});

// The patchwork, in value: newer grey and older oxide on the black shell.
// Five patches on the plates two round from the crown's and six small
// plates on the shoulders', where the running lights lie, no two alike port
// and starboard; four patches, five seams and a dogged hatch on the crown's
// plate; four patches on the drum; a rivet rank a side on the plates three
// round. No plate lies under a lamp, and none lies across a frame.
const DEG = 360 / hull.n;
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.25,
  plates: [
    ['shell_patch_s0', 'grey', [6, 2.6], [21, 2 * DEG]],
    ['shell_patch_s1', 'rust', [4.6, 2.4], [-18.5, 2 * DEG]],
    ['shell_patch_p0', 'rust', [5, 2.6], [16, -2 * DEG]],
    ['shell_patch_p1', 'grey', [5.4, 2.4], [-21, -2 * DEG]],
    ['shell_patch_p2', 'grey', [3, 2.2], [26.5, -2 * DEG]],
    ['shoulder_plate_s0', 'rust', [1.8, 1.4], [21, DEG]],
    ['shoulder_plate_s1', 'grey', [1.6, 1.2], [-19, DEG]],
    ['shoulder_plate_s2', 'rust', [1.4, 1.2], [29, DEG]],
    ['shoulder_plate_p0', 'grey', [2, 1.4], [22.5, -DEG]],
    ['shoulder_plate_p1', 'rust', [1.6, 1.4], [-18, -DEG]],
    ['shoulder_plate_p2', 'grey', [1.4, 1.2], [-28.2, -DEG]],
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'rust', [2.6, 2.2], [24.8, -0.2]],
    ['crown_patch_1', 'grey', [3.4, 2.2], [-19, 0.3]],
    ['crown_patch_2', 'grey', [1.6, 1.4], [29.2, 0.4]],
    ['crown_patch_3', 'rust', [1.8, 1.6], [-23.8, -0.3]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [22.6, 27.5, -15.5, -21.8, -25.4], length: 3, w: 0.35, h: 0.2 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 0.9,
  h: 0.35,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [['after_hatch', [-13.2, 0]]],
  cut,
});
bathyarch.deckPlates(root, { rust, black }, {
  on: 'transducer_drum',
  t: 0.25,
  plates: [
    ['drum_patch_0', 'rust', [2, 1.6], [0.2, 3.1]],
    ['drum_patch_1', 'black', [1.6, 1.8], [3.2, -3.4]],
    ['drum_patch_2', 'black', [1.6, 1.4], [-3.2, 2.4]],
    ['drum_patch_3', 'rust', [1.8, 1.2], [0.3, -7.05]],
  ],
});
const RANK = [-24, -20, -16, 14.5, 18.5, 22.5, 26.5];
bathyarch.shellRivets(root, grey, {
  on: 'pressure_hull',
  r: R,
  size: 0.45,
  rows: [
    { tag: 's', deg: 3 * DEG, stations: RANK },
    { tag: 'p', deg: -3 * DEG, stations: RANK },
  ],
});
// The hazard stencil, one stripe on each shoulder of the bow head. The seed
// is taken off the head's own radius at that station, not the shell's, so
// the stripe lands in the middle of its plate and not on the head's seam.
bathyarch.shellPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  r: (R + HEAD.tip) / 2 - 1,
  t: 0.12,
  plates: [
    ['stencil_bow_s', 'amber', [0.8, 2.2], [BOW - HEAD.length / 2, 2 * DEG]],
    ['stencil_bow_p', 'amber', [0.8, 2.2], [BOW - HEAD.length / 2, -2 * DEG]],
  ],
});

// "Dim amber running lights along the crown's shoulders": four a side on
// the plate beside the crown's, clear of the drum, the saddle and the
// frames, each lying on its plate so it shows its top to the chart.
const RUN = [26, 15.5, -14.5, -23.5];
const SHOULDER = CROWN * Math.sin((DEG * Math.PI) / 180);
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull',
  lamps: [
    ...RUN.map((x, i) => [`runlight_s${i}`, [1.5, 0.3, 0.7], [x, SHOULDER]]),
    ...RUN.map((x, i) => [`runlight_p${i}`, [1.5, 0.3, 0.7], [x, -SHOULDER]]),
  ],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(transducer_drum|drum_mast|drum_chock)/);
bathyarch.assetNumber(root, '070', {
  deck: { on: ['pressure_hull', 'crown_patch_1', 'crown_patch_3', 'crown_seam_2', 'crown_seam_3', 'crown_seam_4'], at: [-20.2, 0], tall: 5.6 },
  flanks: { on: 'pressure_hull', at: [22.8, 0.3], tall: 5.4 },
});

await exportGlb(root, 'beacon-bathyarch.glb', { trim: bathyarch.TRIM });
