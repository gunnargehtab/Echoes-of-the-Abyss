/**
 * The Harvester, the Klaxon's — 75 m (docs/units.md; the Harvester block of
 * docs/asset-prompts-3d.md Block 3, read with the Bathyarch FACTION block
 * and docs/factions.md "Silhouette law").
 *
 * "Industrial nodule-mining vessel (SIG 18 idle; mining follows the
 * throttle, up to 68 at Overdrive). Wide cargo body, external intake
 * dredge gear, one work lamp hung under the bow on a short mount, its
 * face down at the floor the gear works; dim at rest — running lights or
 * marks along the hull, the dredge gear dark or marked no brighter, the
 * work lamp as the running lights" — said the Consortium's way: a
 * submarine that has been repaired rather than replaced, the pressure
 * hull the hull.
 *
 * Built, not ported (#2029, off #2023). Until then this file was a port of
 * the approved export: a barge with a flat deck as wide as the hull,
 * gunwales round it, two walled holds, a crusher house and a cab. The
 * measure read that plan inside the band, and the law's first rule reads
 * it as a surface ship, "in the round, from the conn camera, since a plan
 * cannot show it". The nouns are the export's; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true
 * at 75 m along +X, the hull axis at y = 0: the foremost bucket's face is
 * the bow at +37.5 and the screw hub's after face the stern at −37.5,
 * 23.0 m across the hull and 23.6 m over the patches on its flanks, and
 * 24.5 m from the keel skids' feet to the mast lamp. 134 parts, 2,304
 * triangles, five materials: `hull_black`, `iron_grey`, `oxide_rust`,
 * `hazard_amber` and `amber_lamp` at the 3.5 the export burned at. The
 * stack to port and the mast to starboard are fittings inside the plan,
 * and every pair is drawn to both sides, port at −z (#642). One part
 * breaks the plan to one side alone:
 *
 * Accent: the work lamp's boom, `work_lamp_boom` — one outrigger out of the bow plate's starboard flank, the work lamp under its head, with no partner to port.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the dredge, carried ahead of the bow (`dredgeBoom`, which returns the
 * clearance; the script refuses a build under 4). Measured off the model:
 *
 * - The pressure hull's foremost point is its bow face at x = +16.
 * - `dredge_arm_s` and `_p`: two grey box girders 1.8 m deep and 1.4 m
 *   wide, 4.2 m either side of the keel, each 21.4 m from a root inside
 *   the bow plate at x = +12 down to a head at +33.3, 0.8 m past the
 *   wheel's axis.
 * - `dredge_axle_frame`: an oxide beam across both arms at x = +26.4.
 * - `dredge_wheel`: a black drum 3.8 m in radius and 5.6 m wide on
 *   `dredge_hub`, an oxide axle from arm to arm, its axis at x = +32.5
 *   and 0.5 m under the hull's. Eight grey buckets 5 m wide stand round
 *   it on a radius of 4.2 m.
 * - The aftermost bucket's after face is at x = +27.5: 11.5 m ahead of
 *   the bow face. Only the arms, the axle frame, the hopper and the belt
 *   stand in that water.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The hopper and the belt** (`beltConveyor`): `conveyor_hopper`, an
 *   oxide bin 5.8 m wide standing on the axle frame, its forward face
 *   0.1 m abaft the buckets' sweep. `conveyor_ramp`, a black belt 4.6 m
 *   wide and 17.7 m long, climbs from inside the bin to inside the
 *   crusher's chute, a grey rail a side, four oxide ribs across it, and a
 *   leg a side down to the bow plate.
 * - **The cargo body**, `pressure_hull` and its two ends (`chinedHull`):
 *   one black box 23 m in beam and 12 m deep from x = −28 to +10, its
 *   four chines chamfered, so that in section it is a flat 9.2 m wide on
 *   the crown, a shoulder falling 3.3 m in 6.9 m to a vertical flank
 *   5.4 m high, and the same below. The bow, in oxide plate, draws in
 *   over 6 m to a face 12 m by 7.6 m; the tail, in the same plate, over
 *   6.5 m to 4.4 m square. Two oxide frames stand 0.25 m proud, one near
 *   each end of the parallel body. A black skid a side under the keel,
 *   32 m long.
 * - **The crusher**, the plant: `crusher_house`, a grey box 6.5 m long,
 *   7.6 m wide and 5 m over the crown, under a black roof, its forward
 *   face at the bow plate's seam. It is built over the forward frame,
 *   which runs into its walls. `crusher_chute`, a black mouth 5.6 m wide
 *   on that face, takes the belt. Two unequal vents on the roof.
 * - **The hold trunk**, `hold_trunk` (`casing`): a grey turtleback on the
 *   crown's flat from x = −16.5 to +4, 9 m wide at its foot, 2.4 m over
 *   the crown, its after end drawn in and its forward 0.5 m inside the
 *   crusher. Two black covers 8 m by 6.2 m lie on it with a hazard stripe
 *   down each side and `hold_divider` between them. Under two fifths of
 *   the hull's beam: not a deck.
 * - **The sail**, aft: 7.5 m long and 4.2 m wide, its black wall 7 m from
 *   a foot let 0.3 m into the hull, its two fore corners chamfered 1.4 m,
 *   under a grey cap. `mast`, 3.6 m, stands on the cap to starboard with
 *   `mast_lamp` on its head. `stack`, an oxide drum 5 m tall with a
 *   hazard band, stands on the crown 0.2 m off the sail's port wall.
 * - **The stern**: four grey fins on the tail (`sternFins`), 6.5 m long.
 *   The two planes reach 11.5 m off the keel, the hull's own beam; the
 *   rudders 5.4 m above and below the axis. Astern of them one screw in
 *   its shroud (`shroudedScrew`): three blades through the hub, each a
 *   diameter 6 m long, 0.15 m astern of the fins' after edge.
 * - **The patchwork**: two armour plates on each flank and three on each
 *   shoulder, grey and oxide on black and no two alike port and
 *   starboard; nine rivets low on each flank and eight down each
 *   shoulder's outboard edge, the row stopping short of the forward
 *   frame; a hazard stencil on each bow shoulder; on the covers four
 *   dogged hatches and four patches; a hatch and two patches on the
 *   crusher's roof, a patch on its starboard wall and a stencil on its
 *   after one; a patch on the sail's cap. No plate lies under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 18 from tools/hull-maps/models.mjs):
 * "running lights or marks along the hull, the dredge gear dark or
 * marked no brighter" is nine lamps, and the work lamp is the tenth lit
 * part (THE WORK LAMP, below). Three markers down each shoulder,
 * `marker_p0..2` and `marker_s0..2`, 8.6 m off the keel at the same
 * stations port and starboard. `marker_bow`, one strip 4.4 m across the
 * hopper's rim: the dredge's mark, in the markers' own lamp. The belt's
 * foot lies inside the bin under it and does not cover it.
 * `marker_stern` on the tail's crown. `mast_lamp`. Each meets only the
 * part it lies on (`contacts.mjs`). The work lamp's top shows from above
 * since it was hung on its boom, so gate 3 counts ten lamps: on
 * 20 December 2026 the bake read raw E 9.01 and calibrated it to 1.64
 * against a target of 1.63, a gain of ×0.180. With nine it read raw
 * E 8.25 and a gain of ×0.196.
 *
 * THE WORK LAMP (#2197, the owner's pick of 20 December 2026;
 * docs/art-direction.md "A Harvester's work light"). The owner accepted
 * it the same day with one change: "hang the Consortium's lamp where it
 * shows from above". Until then it lay under the bow plate on the keel
 * line, and a camera over the hull saw its beam leave the keel and never
 * the lamp. Measured off the model:
 *
 * - `work_lamp`: one box in the markers' own `amber_lamp` at their 3.5,
 *   1.3 m square and 0.5 m deep, 9.6 m to starboard of the keel at
 *   x = +15, its forward face 0.35 m abaft the bow face. Its underside is
 *   level at y = +0.3, 7.4 m over the skids' feet. Its inboard face
 *   stands 2.0 m outboard of the bow plate's flank at its own station,
 *   and its outboard face 1.25 m inside the hull's beam.
 * - `work_lamp_bracket`: an `iron_grey` box 0.5 m square and 0.4 m deep,
 *   between the lamp's top and the boom's head.
 * - `work_lamp_boom`: an `iron_grey` box girder 0.6 m square and 4.25 m
 *   long, level and square to the keel at x = +15, from y = +1.2 to +1.8.
 *   It stands out of the bow plate's vertical flank, under that flank's
 *   fold to the shoulder. Its root is 1.0 to 1.6 m inside the plate and
 *   0.7 m outboard of the starboard arm; its head is 2.9 m outboard of
 *   the flank, 0.25 m past the lamp's middle. It touches the bow plate
 *   and the bracket, the bracket touches the lamp, and none of the three
 *   touches anything else (`contacts.mjs`).
 * - From straight above the boom covers 0.54 m² of the lamp's top and
 *   1.15 m² shows. The export's audit reads ten lit parts, 13.1 m² facing
 *   up, and warns of none hidden and none floating: this header carries
 *   no residual audit line.
 * - What moved: the four maps, by a spur and a lit mark at the starboard
 *   bow shoulder and by the gain above. The bounds did not, since all
 *   three parts lie inside the hull's own beam and depth. Nor did the
 *   generated outline, which is cut from the kind's canonical model and
 *   not from this one.
 * - From 55° of pitch, the conn camera's, read by rays from the lamp's
 *   faces to an eye on each of 24 bearings round the hull, 15° apart: lit
 *   face shows on every bearing, 1.10 m² on average. The least is 0.47 m²
 *   from the port quarter astern, where the crusher's roof and the lamp's
 *   own boom stand before it. At 40° it shows on 19 of the 24: from the
 *   five on the port side, 210° to 270° round from the bow by starboard,
 *   the hull hides it, as it hides any fitting on its far side. Under the
 *   bow plate it showed on four of the 24 at 55°, 0.4 m² at most.
 * - The beam's cone, from the middle of the lamp's underside, 78° under
 *   the level toward the bow, 17° of half-angle, past the lamp's 2 m of
 *   housing: 2,449 rays met no unlit part of the hull, and none short of
 *   48°, where the bow plate's flank is the first. The starboard arm's
 *   outboard face is 4.05 m inboard of the lamp's inboard one.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs harvester-bathyarch` read
 * the baked map on 20 December 2026: mirror 0.99; fill 0.77; no waist; no
 * forked reach; its nearest plan a Consortium hull; one accent, the boom.
 * The figure against that hull is not quoted here: it moves when the
 * other hull is redrawn (#2088).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The cargo body is a box pressure hull.** The law allows a cylinder
 *   or a box. "Wide" wants 23 m of beam on 75 m, and a cylinder that wide
 *   is 23 m deep. A box 12 m deep with its chines chamfered shows the
 *   conn camera a crown, a falling shoulder and a flank, and no deck.
 * - **The holds are a trunk under covers.** The export's walled holds
 *   stood on a deck. The casing is the Cruiser's noun; the covers, the
 *   stripes and the divider are the export's.
 * - **The crusher stays, as the plant.** The law lets a plant stand on
 *   the hull. It is a third of the beam, not a house on a deck.
 * - **The sail is aft**, where the export's cab was, with its mast and
 *   stack.
 * - **The wheel stands well ahead of the bow.** The export carried it on
 *   two arms and an axle frame too, hard against its bow apron. "External
 *   intake dredge gear" is the job, so it is the part that breaks the
 *   outline, with open water between it and the hull.
 * - **A hopper.** The export had none: its belt began abaft the wheel in
 *   the open. The buckets tip into a bin, and the belt runs from inside
 *   it to inside the chute.
 * - **A blunt bow and planes at the hull's beam.** The plan ends square
 *   at both ends. Drawn in to narrow ends it read as an oval.
 * - **No ballast blisters, pipes or risers.** The export's lay along a
 *   barge's sides; the box hull is its own tank.
 * - **One shrouded screw.** The export drew none.
 * - **Eight markers for the export's eight**, moved from the gunwales to
 *   the shoulders, the bow and the tail.
 * - **Where the work lamp hangs, and on what.** The block says under the
 *   bow, on a short mount, face down. The owner's call says where it
 *   shows from above, and on this hull the two disagree: the bow plate is
 *   13.8 m across at the lamp's station, and ahead of it the belt and the
 *   two arms lie over the keel line as far as the wheel. So "under the
 *   bow" is the phrase this navy does not draw as written. Decided here:
 *   beside the bow at the level of the hull's axis, on a boom out of the
 *   bow plate's flank; to one side, since the dredge fills the keel line,
 *   and to starboard, where the mast and its lamp stand; on the hull and
 *   not on the dredge, since the arms and the wheel would stand in a beam
 *   thrown from among them; a box, as the mast lamp and the markers are
 *   boxes; a plain grey boom and bracket and no hood, since a hood's rim
 *   under the lamp would cut the cone and its roof would hide the lamp
 *   from above.
 */
import { THREE, add, bothSides, box, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 75;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
// The markers at the 3.5 the approved export's burned at: the bake caps a
// lamp at 1 and calibrates the map, so the figure is the conn view's.
const lamp = bathyarch.ink.amberLamp(3.5);
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_harvester';

// "Wide cargo body": one box pressure hull, its four chines chamfered, drawn
// in to a square bow face and to a tail under the stern fins.
const HALF = [11.5, 6];
const HULL = { x: [-28, 10] };
const HEAD = { length: 6, half: [6, 3.8] };
const TAIL = { length: 6.5, half: [2.2, 2.2] };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  ...HULL,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: { x: [-26.6, 8.6], w: 0.7, proud: 0.25 },
});
const HULL_BOW = HULL.x[1] + HEAD.length;
const CROWN = hull.crown;
bothSides((side, sgn) => add(root, `keel_skid_${side}`, box(32, 1.2, 1.6), black, [-9, -CROWN - 0.5, sgn * 3]));

// THE DREDGE (the header): the bucket wheel carried ahead of the bow on two
// arms, and the belt from it up to the crusher.
const WHEEL = { at: [32.5, -0.5], r: 3.8, width: 5.6 };
const BUCKETS = { count: 8, r: 4.2, size: [5.0, 1.4, 1.6] };
const dredge = bathyarch.dredgeBoom(root, { arm: grey, frame: rust, wheel: black, hub: rust, bucket: grey }, {
  hullBow: HULL_BOW,
  arms: { root: [12, 1.8], head: [33.3, -0.5], z: 4.2, section: [1.8, 1.4] },
  frame: { x: 26.4, size: [0.9, 1.2] },
  wheel: WHEEL,
  hub: { r: 1.0 },
  buckets: BUCKETS,
  cut,
});
if (dredge.clear < 4) throw new Error(`harvester: the wheel stands ${dredge.clear} m ahead of the hull`);

// The crusher: the plant on the crown the belt feeds, hard against the hold
// trunk it fills.
// Its forward face 5 cm inside the hull's own end, where the two were one plane (#2251).
const CRUSHER = { x: [3.5, 9.95], half: 3.8, h: 5 };
const CR_X = (CRUSHER.x[0] + CRUSHER.x[1]) / 2;
const CR_L = CRUSHER.x[1] - CRUSHER.x[0];
add(root, 'crusher_house', box(CR_L, CRUSHER.h + 0.4, 2 * CRUSHER.half), grey, [CR_X, CROWN - 0.4 + (CRUSHER.h + 0.4) / 2, 0]);
const CR_TOP = CROWN + CRUSHER.h;
add(root, 'crusher_roof', box(CR_L + 0.6, 0.5, 2 * CRUSHER.half + 0.6), black, [CR_X, CR_TOP + 0.25, 0]);
add(root, 'crusher_chute', box(1.6, 2.6, 5.6), black, [CRUSHER.x[1] + 0.5, CROWN + 2.6, 0]);
add(root, 'crusher_patch', box(4.2, 3.0, 0.16), rust, [CR_X - 0.3, CROWN + 2.4, CRUSHER.half + 0.08]);
add(root, 'crusher_stencil', box(0.1, 0.9, 2.6), amber, [CRUSHER.x[0] - 0.05, CROWN + 3.9, 0]);
bathyarch.deckPosts(root, rust, { on: 'crusher_roof', r: 0.5, h: 2.4, posts: [['crusher_vent_a', [5.4, 2.2]]], cut });
bathyarch.deckPosts(root, black, { on: 'crusher_roof', r: 0.7, h: 3.0, posts: [['crusher_vent_b', [7.9, -2.0]]], cut });
// The bin the buckets tip into stands on the axle frame between the arms;
// the belt runs from inside it to inside the crusher's chute.
const BIN = { x: [25.8, 27.4], y: [0.8, 3.3], half: 2.9 };
add(root, 'conveyor_hopper', box(BIN.x[1] - BIN.x[0], BIN.y[1] - BIN.y[0], 2 * BIN.half), rust, [
  (BIN.x[0] + BIN.x[1]) / 2,
  (BIN.y[0] + BIN.y[1]) / 2,
  0,
]);
bathyarch.beltConveyor(root, { belt: black, rail: grey, rib: rust, leg: grey }, {
  from: [26.8, 2.5],
  to: [10.3, 9.0],
  width: 4.6,
  t: 0.8,
  rails: { h: 1.3, w: 0.5 },
  ribs: { count: 4, size: [0.6, 0.4] },
  legs: { x: 14.5, z: 1.7, size: [0.6, 0.6], on: 'pressure_hull_bow' },
});

// The hold trunk: a turtleback on the crown's flat from the crusher aft,
// under two hatch covers with the divider between them.
const TRUNK = { x: [-16.5, 4], half: 4.5, y: [CROWN - 0.3, CROWN + 2.4], crown: 0.78 };
bathyarch.casing(root, grey, {
  name: 'hold_trunk',
  stations: [
    [TRUNK.x[1], TRUNK.half],
    [TRUNK.x[0] + 2, TRUNK.half],
    [TRUNK.x[0], 2.6],
  ],
  y: TRUNK.y,
  crown: TRUNK.crown,
  sheer: 0.2,
});
const TRUNK_TOP = TRUNK.y[1];
const COVER = { l: 8, w: 6.2, t: 0.3 };
const COVERS = [
  ['fwd', -0.7],
  ['aft', -9.9],
];
for (const [tag, x] of COVERS) {
  add(root, `hold_cover_${tag}`, box(COVER.l, COVER.t, COVER.w), black, [x, TRUNK_TOP + COVER.t / 2, 0]);
  bothSides((side, sgn) =>
    add(root, `hold_${tag}_stripe_${side}`, box(COVER.l, 0.12, 0.8), amber, [x, TRUNK_TOP + COVER.t + 0.06, sgn * 2.5])
  );
}
add(root, 'hold_divider', box(1.0, 0.7, 6.8), grey, [-5.3, TRUNK_TOP + 0.35, 0]);

// The sail aft, the stack abaft it, and the mast with its lamp.
const SAIL = { x: [-25.5, -18], width: 4.2, height: 7 };
const sailTop = bathyarch.sail(root, { wall: black, cap: grey }, {
  ...SAIL,
  foot: CROWN - 0.3,
  chamfer: 1.4,
  cap: { t: 0.5, over: 0.25 },
});
bathyarch.stack(root, rust, { name: 'stack', at: [-20, CROWN + 2.3, -3.4], r: 1.1, rTop: 0.9, height: 5, cut });
bathyarch.stackBand(root, amber, { name: 'stack_band', at: [-20, CROWN + 3.9, -3.4], r: 1.15, h: 0.6, cut });
bathyarch.deckPosts(root, grey, { on: 'sail_cap', r: 0.2, h: 3.6, posts: [['mast', [-22.5, 0.9]]], cut });
add(root, 'mast_lamp', box(0.6, 0.6, 0.6), lamp, [-22.5, sailTop + 3.6 + 0.3, 0.9]);

// The stern: four fins on the tail, and the one screw on the keel.
bathyarch.sternFins(root, grey, { x: [-36, -29.5], t: 0.4, rudder: [1.0, 5.4], planes: [1.0, 11.5] });
bathyarch.shroudedScrew(root, { ring: grey, hub: black, blade: black }, {
  x: -36.2,
  shroud: { R: 3.0, tube: 0.4 },
  hub: { x: [STERN, -33.8], r: [0.6, 1.4] },
  blades: { x: -36.4, count: 3, size: [0.5, 6.0, 0.35] },
  cut,
});

// The patchwork, in value: two plates on each flank over a rivet row, three
// on each shoulder inboard of another, no two alike port and starboard.
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['patch_s1', 'rust', [7.6, 2.2], [1, 0.3], 1],
    ['patch_s2', 'grey', [4.8, 2.0], [-14, -0.4], 1],
    ['patch_p1', 'rust', [6.4, 2.4], [-11, 0.2], -1],
    ['patch_p2', 'grey', [4.0, 1.8], [3, -0.5], -1],
  ],
});
const RIVETS = [-25, -21, -17, -13, -9, -5, -1, 3, 7];
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RIVETS.map((x, i) => [`rivet_s${i}`, 'grey', [0.5, 0.5], [x, -2.1], 1]),
    ...RIVETS.map((x, i) => [`rivet_p${i}`, 'grey', [0.5, 0.5], [x, -2.1], -1]),
  ],
});
// The shoulder row stops short of the forward frame.
const SHOULDER = RIVETS.slice(0, -1).map((x) => x + 1.5);
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ...SHOULDER.map((x, i) => [`rivet_us${i}`, 'grey', [0.5, 0.5], [x, 10.6]]),
    ...SHOULDER.map((x, i) => [`rivet_up${i}`, 'grey', [0.5, 0.5], [x, -10.6]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust, amber }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['patch_deck', 'rust', [5.0, 2.4], [-8.5, 7.0]],
    ['patch_us1', 'grey', [3.6, 2.0], [4.5, 6.6]],
    ['patch_us2', 'grey', [2.2, 1.6], [-23.5, 6.4]],
    ['patch_up1', 'grey', [4.4, 2.2], [-2, -7.0]],
    ['patch_up2', 'rust', [3.2, 2.0], [-14.5, -6.6]],
    ['patch_up3', 'rust', [2.4, 1.6], [6.5, -6.2]],
  ],
});
// deckPlates lays a plate flat on the one facet under its station, so a
// station near a fold of the bow cap's twisted quads hangs a corner off: at
// [12.6, 6.4] one hung 72 mm clear (#2119). At [12.0, 5.8] all four corners
// of the 2.6 m by 1.2 m plate rest on the hull, as do those of a station
// 0.2 m off it either way along each axis.
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [2.6, 1.2], [12.0, 5.8]],
    ['stencil_bow_p', 'amber', [2.6, 1.2], [12.0, -5.8]],
  ],
});

// The trunk's and the crusher's own plate: dogged hatches through each
// cover, patches and a seam.
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'hold_cover_fwd',
  r: 0.75,
  h: 0.25,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [
    ['hatch_hold_f_s', [1.3, 0.9]],
    ['hatch_hold_f_p', [-2.9, -0.9]],
  ],
  cut,
});
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'hold_cover_aft',
  r: 0.75,
  h: 0.25,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [
    ['hatch_hold_a_s', [-7.9, 0.9]],
    ['hatch_hold_a_p', [-12.1, -0.9]],
  ],
  cut,
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'hold_cover_fwd',
  t: 0.2,
  plates: [
    ['patch_hold_1', 'grey', [1.4, 1.2], [-2.1, 1.0]],
    ['patch_hold_2', 'rust', [1.2, 1.4], [0.9, -1.0]],
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'hold_cover_aft',
  t: 0.2,
  plates: [
    ['patch_hold_3', 'rust', [1.4, 1.2], [-11.5, 1.0]],
    ['patch_hold_4', 'grey', [1.2, 1.4], [-8.5, -1.0]],
  ],
});
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'crusher_roof',
  r: 0.75,
  h: 0.25,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [['hatch_crusher', [8.2, 1.6]]],
  cut,
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'crusher_roof',
  t: 0.2,
  plates: [
    ['patch_roof_1', 'grey', [1.4, 1.2], [5.2, -1.6]],
    ['patch_roof_2', 'rust', [1.2, 1.2], [8.6, -0.2]],
  ],
});
bathyarch.deckPlates(root, { rust }, {
  on: 'sail_cap',
  t: 0.2,
  plates: [['patch_cab', 'rust', [1.4, 1.2], [-19.8, -0.6]]],
});

// "Dim at rest — running lights or marks along the hull": three markers down
// each shoulder, one on the bow and one on the tail.
const MARKS = [-21, -8, 5];
bathyarch.seatedLamps(root, lamp, {
  on: 'pressure_hull',
  lamps: [
    ...MARKS.map((x, i) => [`marker_p${i}`, [1.4, 0.3, 0.9], [x, -8.6]]),
    ...MARKS.map((x, i) => [`marker_s${i}`, [1.4, 0.3, 0.9], [x, 8.6]]),
  ],
});
add(root, 'marker_bow', box(0.5, 0.3, 4.4), lamp, [BIN.x[1] - 0.3, BIN.y[1] + 0.15, 0]);
bathyarch.seatedLamps(root, lamp, {
  on: 'pressure_hull_stern',
  lamps: [['marker_stern', [0.9, 0.3, 1.8], [-28.8, 0]]],
});

// "One work lamp ... on a short mount, its face down at the floor the gear
// works" (#2197), hung where it shows from above by the owner's call: a lamp
// box on a bracket under the head of a boom, which stands out of the bow
// plate's starboard flank. `top` is the lamp's top face and `root` the boom's
// inboard end, inside the plate (THE WORK LAMP, the header).
const WORK = { x: 15, z: 9.6, top: 0.8, lamp: [1.3, 0.5, 1.3], bracket: [0.5, 0.4, 0.5], boom: { section: 0.6, root: 5.6 } };
const BOOM_FOOT = WORK.top + WORK.bracket[1];
const BOOM_HEAD = WORK.z + WORK.bracket[2] / 2;
add(root, 'work_lamp_boom', box(WORK.boom.section, WORK.boom.section, BOOM_HEAD - WORK.boom.root), grey, [
  WORK.x,
  BOOM_FOOT + WORK.boom.section / 2,
  (BOOM_HEAD + WORK.boom.root) / 2,
]);
add(root, 'work_lamp_bracket', box(...WORK.bracket), grey, [WORK.x, WORK.top + WORK.bracket[1] / 2, WORK.z]);
add(root, 'work_lamp', box(...WORK.lamp), lamp, [WORK.x, WORK.top - WORK.lamp[1] / 2, WORK.z]);

if (Math.abs(dredge.bow - BOW) > 1e-6) throw new Error(`harvester: the wheel's foremost bucket is at ${dredge.bow}`);
metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(dredge_arm|dredge_axle|conveyor_(rail|leg|rib)|bucket_|work_lamp_boom)/);
bathyarch.assetNumber(root, '075', {
  deck: { on: ['pressure_hull', 'patch_deck'], at: [-14.7, 7.2], tall: 5.2 },
  starboard: { on: ['pressure_hull', 'patch_s2'], at: [-20, -0.1], tall: 4.8 },
  port: { on: 'pressure_hull', at: [-20, -0.1], tall: 4.8 },
});

await exportGlb(root, 'harvester-bathyarch.glb', { trim: bathyarch.TRIM });
