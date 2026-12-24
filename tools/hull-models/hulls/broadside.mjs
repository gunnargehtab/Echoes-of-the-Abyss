/**
 * The Broadside — the Consortium's ordnance hull, 120 m (docs/units.md, "The
 * ordnance hulls"; UNIT — Broadside in docs/asset-prompts-3d.md, read with
 * the Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The alpha strike, 120 m — four tubes and a magazine of four, and no gun at
 * all: twelve seconds of ordnance, then ninety of sailing home empty … One
 * long riveted box pressure hull, a quarter as broad as it is long, its
 * chines chamfered, the forward tenth drawn in to a blunt bow face over a
 * third of the beam wide with a bow plate and a hazard band standing proud
 * across it, the stern drawn in a fifth of the beam. Outside it, the four
 * tubes as four casings, two a side in tandem along each flank: each a
 * banded pressure cylinder over a quarter of the hull's length, toed a few
 * degrees outboard so the after tube fires clear of the forward casing's
 * tail, carried on two saddles off the flank with a band strapping it down
 * over each and its outboard face at least 4 m clear of the pressure hull,
 * a hinged muzzle door on its forward face, a dogged breech door at its
 * tail with a lit hoop round the casing ahead of it — so the plan is a slab
 * with two raked teeth a side, and the teeth are the count. Between each
 * casing and the flank a wedge of open water widens from the breech to the
 * muzzle, and nothing lies in it but the two saddles: no blister, no pipe,
 * and the ballast tanks lie under the turn of the hull inside its plan. On
 * the crown a short sail aft with a plane a side, a dogged crew hatch
 * forward, and between them plate patchworked older-under-newer and nothing
 * else — no turret, no crane, no mount: the hull is a box four tubes are
 * bolted to, and once the four doors have opened there is nothing on it
 * that points at anything. No ram and no teeth: the plough is the
 * Bulwark's. Two shrouded screws abreast under the stern abaft a skeg, a
 * rudder abaft each, inside the hull's length, so nothing stands ahead of
 * the bow plate or off the stern."
 *
 * Built, not ported (#2030, off #2023; first built in #785). Until then
 * this file drew a box hull under a weather deck: a bridge citadel aft, a
 * ram with five teeth driven out past the bow, a ballast blister proud of
 * each flank under the casings, and two prop tunnels notched into a square
 * stern. A deck with a house on it is what the law's first rule reads as a
 * surface ship. It is one box pressure hull by the owner's answer of
 * 10 December 2026, which chose the plan: a 32 m hull, no ram, a long bow
 * taper, and each casing on two saddles with water under it. The casings
 * keep the old file's nouns, their names and their stations along the keel;
 * every number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY"
 * lists them. Built loaded
 * (docs/models-plan.md §3.5): every door shut, every breech dogged.
 * Metre-true at 120 m along +X with no root scale, the hull's axis at
 * y = 0: the bow band's face is the bow at +60 and the stern's face the
 * stern at −60, 53.7 m across the muzzle flanges, and 28.2 m from the
 * shrouds' feet to the sail's cap. 192 parts, 3,908 triangles, six
 * materials: `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`,
 * `amber_vent` and `amber_lamp`. No accent is named: the hull, the casings,
 * the tanks and the stern gear are drawn to both sides, port at −z (#642).
 * What differs side to side is inside the outline: the plates on the flanks
 * and the shoulders, the patches and the crew hatch on the crown.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the four casings (`tubeCasings`). Measured off the model:
 *
 * - A casing's drum is 6 m across and 34 m long, 0.28 of the length, its
 *   axis level with the hull's and toed 7° outboard. At its breech end its
 *   inboard skin is 0.52 m off the flank and its outboard skin 22.5 m off
 *   the keel; at the muzzle the flange reaches 26.8 m off the keel.
 * - The 4 m is read off the widest ring of the hull (#2101), a frame, at
 *   16.3 m off the keel. The outboard skin stands 6.2 m clear of it at the
 *   breech, where the toe has carried the casing out the least, and
 *   `tubeCasings` refuses a build under 4.
 * - Nothing else stands outboard of the flank's plates: the ballast tanks
 *   reach 12.8 m off the keel, the sail's planes 5.3 m, and the flank's
 *   plates and rivets 16.3 m.
 * - The 4 m is the casing's outboard skin, not the water inboard of it.
 *   The wedge of water between a casing and the flank is under 4 m wide
 *   everywhere but the forward end of each mouth, where it opens to 4.5 m
 *   (the next section).
 *
 * WHAT THE WATER SHOWS, as
 * `node docs/screenshots/issue-2030/broadside-water.mjs` read the baked map
 * on 10 December 2026. A casing's water is a wedge in two bays: between its
 * two saddles, and the mouth, ahead of the forward saddle and inboard of
 * the muzzle. The script resamples the map's alpha by area to a chart scale
 * at 64 pixel phases, as `bulwark-water.mjs` and `furnace-prongs.mjs` do:
 *
 * - **On the baked map, 4 px a metre:** each mouth is 9.1 m long and 3.5 m
 *   to 4.5 m wide, and the water between two saddles 12 m long and 1.25 m
 *   to 2.75 m wide, the same on all four casings.
 * - **At the chart's floor, 0.52 px a metre:** every mouth holds a pixel of
 *   clear water at every phase. Between the saddles the most open pixel is
 *   a third plate at worst: more water than plate, and not clear. The
 *   casings count two a side at every phase.
 * - **Thresholds, at every phase:** two casings a side from 0.25 px a
 *   metre; a pixel more water than plate in every mouth from 0.24, and a
 *   clear one from 0.45; between the saddles, more water than plate from
 *   0.40 and clear from 0.77.
 * - **From the conn camera's home pitch,** 55° down from the starboard
 *   beam, a sight line into a starboard wedge ends on the hull's flank, 99
 *   in 100, and the rest in open water. Into a port wedge, over the hull,
 *   80 in 100 end on the casing's own inboard face and 20 in open water.
 *   None is cut off before it reaches the casings' crowns, and none ends
 *   on a ballast tank.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The bow** (`bowPlate`): `bow_plate`, a grey plate cut to the bow's
 *   face 0.8 m inside its every edge, so it is the face's own octagon,
 *   10.4 m by 3.65 m over its flats with four chamfered corners, 31.0 m² of
 *   the face's 52.6, and 0.3 m proud of it. `bow_band`, the hazard band,
 *   11.2 m by 1 m across the plate from 0.1 m to 1.1 m over the axis, under
 *   the face's chamfers: its face the bow at +60 and 0.1 m proud of the
 *   plate's, its ends on the hull's face, 0.4 m past the plate's flanks
 *   and 0.4 m inside the face's. Every corner of both lies on the face,
 *   and `bowPlate` refuses one that does not. No ram, no plough, no teeth.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): a black box 32 m in beam and 14 m deep, 0.27 of the
 *   length, its four chines chamfered, so the crown's flat is 12.8 m wide
 *   and the flank's vertical face 6.3 m tall. The parallel body runs from
 *   x = −55 to +47.6. The bow head in oxide plate draws it in 10 m a side
 *   over 12 m, a tenth of the length, to a face 12 m wide and 5.25 m tall
 *   at +59.6; the stern in the same plate draws it in 3 m a side over 5 m
 *   to a face 26 m wide. Five oxide frames 0.9 m wide stand 0.3 m proud,
 *   at x = −53.5, −24.5, −7.5, +17.5 and +34.5: one under each pair of
 *   saddles and one at the after end of the parallel body.
 * - **The casings** (`tubeCasings`): four black drums, the forward pair's
 *   breech ends at x = +12 and the after pair's at −30, so 5.9 m of bare
 *   flank lie between an after casing's muzzle door and the breech wheel
 *   ahead of it. Each carries four grey bands 6.5 m across and 1.2 m wide,
 *   at 5.5, 14.1, 22.7 and 29.3 m along its axis, the first and the third
 *   over its saddles. At the tail `tail_flange_<n>` in oxide, 6.4 m across,
 *   stands 0.1 m past the drum's end; `breech_door_<n>` on its face, a hub
 *   through the door, and the dogging wheel on the hub facing aft with one
 *   spoke up it, 1.56 m long, its ends inside the ring's tube on the
 *   tube's centre line. `hoop_lamp_<n>`, 6.7 m across and 1.6 m wide,
 *   lies round the drum from the flange forward, 0.26 m off the flank at
 *   its nearest. At the muzzle `muzzle_flange_<n>` stands 0.1 m past the
 *   drum's end, `muzzle_door_<n>` on its face, and `muzzle_hinge_<n>`, a
 *   knuckle 4.2 m tall, up the door's outboard edge.
 * - **The saddles**: `casing_saddle_<n>a` and `<n>f`, two oxide blocks to a
 *   casing, each 5 m along the keel and 4 m tall, from 0.4 m inside the
 *   flank to the casing's axis, so both ends are buried. The after one
 *   begins 3 m ahead of the breech and is 4.6 m athwart; the forward one
 *   begins 20 m ahead of it and is 6.7 m athwart. Each stands on a frame.
 *   Between them and ahead of the forward one the casing has water under
 *   it and nothing else.
 * - **The toe is arithmetic.** The after tube's path runs parallel to the
 *   forward casing's axis, 5.1 m outboard of it (42 m · sin 7°). The
 *   widest thing at that casing's tail is its hoop, 3.35 m off the axis,
 *   so a torpedo 0.8 m across passes it with 1.4 m to spare. 6° clears by
 *   0.6 m and 5° does not, and the script refuses a toe that leaves under
 *   a metre.
 * - **The ballast tanks** (`keelTanks`): `ballast_s` and `_p`, a grey
 *   six-plate drum 4.4 m across and 66 m long on each lower shoulder from
 *   x = −38 to +28, an oxide cap 2.5 m long on each end. Each is seated
 *   0.6 m into the plate with its outboard edge 12.8 m off the keel, 3.2 m
 *   inside the flank, and its foot 8.95 m under the axis, so it does not
 *   show from above. It runs through three frames, and each cap ends in
 *   clear water.
 * - **The crown**: `crew_hatch`, a dogged hatch 2.2 m across at x = +41,
 *   2.6 m to port; four patches and six seams on the flat; on each
 *   shoulder four plates inboard of 23 rivets down its outboard edge.
 * - **The sail** (`sail`): 11 m long and 5 m wide from x = −47 to −36,
 *   between the stern and the after casings' breeches, its grey wall 8 m
 *   from a foot let 0.2 m into the crown, its two fore corners chamfered
 *   1.5 m, under a black cap flush with the wall whose top is 15.3 m over
 *   the axis; a plane a side at x = −41, and `stencil_sail`, a hazard
 *   stripe across both walls abaft the planes, 0.05 m proud of each.
 * - **The stern** (`skegScrews`): `skeg`, an oxide block 12 m by 10.8 m
 *   hung 5.5 m under the keel's flat from x = −50.5 to −38.5. Abaft it two
 *   screws 4 m either side of the keel at x = −52.1: a grey shroud 5.9 m
 *   across whose crown is let into the keel's flat under the parallel
 *   body, a hub run a metre into the skeg's after face, and six blades,
 *   three plates each a diameter 5.2 m long through the hub. A grey rudder
 *   abaft each from x = −59 to −54.7, its head in the stern's keel and its
 *   after edge a metre inside the stern's face. Nothing stands abaft that
 *   face.
 * - **The flanks**: two plates to starboard and three to port, no two
 *   alike and none across a frame, over seven rivets a side. All of it is
 *   abaft the after breeches or on the bare run between the casings: the
 *   script refuses a plate abreast a casing.
 *
 * LIGHT (gate 3, the bake's SIG 42 from tools/hull-maps/models.mjs). Idle
 * 42 and cruise 58 are one band, sustained glow, and the block lights the
 * same lamps at both. The +25 at each launch is a transient, the muzzle
 * door's flood, and a transient is not a lamp (docs/models-plan.md §3.2
 * rule 3): both doors are cladding, and no part wears an unlit lamp
 * finish. Thirteen lamps, as the export's audit counts them from above:
 *
 * - `hoop_lamp_s0`, `_s1`, `_p0` and `_p1`, in the vent finish, the amber
 *   banked down: 10.75 m² each to starboard and 10.94 to port, a raster
 *   alignment and not the model's. 43.4 m² of the 63.0, "the light the
 *   chart reads" by area as by position.
 * - `engine_vent_s` and `_p`, in the vent finish, 2.2 m by 2.4 m on the
 *   stern's crown 2.2 m either side of the keel, inside its flat: 5.63 and
 *   5.06 m².
 * - `sail_port_s0..2` and `_p0..2`, boxed 0.5 m out of the sail's walls
 *   under the cap, on the walls' straight run and over the planes: 0.88 or
 *   1.0 m² each.
 * - `bow_lamp`, the navigation mark the band table's floor row licenses at
 *   every band, on the bow's crown on the keel, wholly on its flat:
 *   3.44 m².
 *
 * 63.0 m² facing up, no lamp hidden and none floating. The bake read raw
 * E 9.70 and calibrated it to 9.04 against a target of 9.04, a gain of
 * ×0.931. `applyLiveGlow` scales the resting lamps to the cruise figure;
 * the model draws no launch.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs broadside` read the baked
 * map on 10 December 2026: mirror 1.00; fill 0.73; one notch 39 % deep,
 * the bare flank between the two casings of a side; no forked reach; no
 * limb, since a casing on its saddles is part of the body the measure
 * keeps; its nearest plan a Consortium hull, and no Consortium kind over
 * 0.85. The owner's mock read fill 0.71 on 120 m by 54.1 m; the model is
 * 53.7 m across. The figures against other hulls are not quoted here: they
 * move when those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The casings, their bands,
 * flanges and hoops and the screws' shrouds are eight; the breech and
 * muzzle doors, the hubs, wheels and hinges, the tanks and their caps, the
 * hatch and its wheel and the screws' hubs are six. PANELS: the median
 * unlit part reads 1.6 m from above, over 141 parts.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The hull is 14 m deep and a casing lies level with its axis**, so a
 *   6 m drum and its saddles land on the flank's 6.3 m vertical face and
 *   not on a shoulder. The old file carried the casings a metre higher on
 *   a 10 m box.
 * - **The bow falls as well as narrows.** Each end keeps the section's own
 *   aspect, so every facet of it is flat (the Tender's reason), and a face
 *   12 m wide is 5.25 m tall: the crown comes down 4.4 m over the forward
 *   12 m.
 * - **The bow plate is cut to the face, not a rectangle.** The face is
 *   12 m by 5.25 m with its corners chamfered, so a rectangle as wide as
 *   the first cut's 10.4 m fits it only 3 m tall, a strip under its band.
 *   The first cut's was 4.2 m tall, and each corner hung 0.56 m off a
 *   chamfer, over open water; its band's upper corners missed the face by
 *   0.05 m, and the band lies 0.3 m lower now (#2030 review).
 * - **The saddles' stations are the owner's mock's**, 3 m and 20 m ahead
 *   of the breech and 5 m long. They are blocks square to the keel, 4 m
 *   tall and set 0.4 m low on the casing's axis, so the drum sits down in
 *   them. The old file's were 3 m long at 6 m and 27 m.
 * - **Four bands, two of them over the saddles.** The old file had three,
 *   evenly spaced. A band over a saddle is the strap that holds the drum
 *   to it.
 * - **A frame under each pair of saddles, and none abreast a breech.** A
 *   saddle foots on a frame, as the Bulwark's stays do, so between saddles
 *   the water is read off bare flank. A ring 0.3 m proud abreast a hoop
 *   0.26 m off the flank would graze it, and the script refuses one.
 * - **The hoop is 6.7 m across, not 6.9 m.** At the old radius its inboard
 *   corner stood 0.16 m off the flank, a graze. `tubeCasings` asks 0.2 m
 *   of water between a hoop and the flank and draws no mount for one that
 *   bears, so at 6.7 m the hoop stands 0.26 m off, clear by that rule.
 * - **The flanges stand 0.1 m past the drum's ends.** In the old file a
 *   flange and its drum ended at one station, so the ring of drum round
 *   each door was the flange's plane in another finish.
 * - **A spoke on each breech wheel.** A ring round a hub meets nothing;
 *   the old file's four wheels did.
 * - **The hoops are the chart's light, in the vent finish**, as the old
 *   file had them and for its reason: of the lights the block names they
 *   alone are wide from above.
 * - **The vents stand on the stern's crown and the bow lamp on the bow's**,
 *   each where the chart sees its top, as the family's do.
 * - **The asset number is on the sail** (`stencil_sail`), as the Beacon's,
 *   the Caisson's and the Furnace's is. The old file painted it on the
 *   foredeck.
 * - **The ballast tanks are 66 m drums on the lower shoulders**, 3.2 m
 *   inside the flank. The block places them under the turn of the hull
 *   inside the plan and gives no size. Seated 2 m further outboard, ten of
 *   the 2,020 sight lines into the starboard wedges ended on a tank under
 *   the flank's foot; here none does.
 * - **The patchwork keeps out of the water.** No flank plate lies abreast
 *   a casing, so the wedge shows flank or saddle and nothing else.
 *
 * NOT CARRIED from the old file: `hull_lower`, `deck` and the strakes;
 * `ram_plate` and `ram_tooth_0..4`; `citadel` with its top, visor and
 * ports, and the four bridge ports; the ballast blisters, whose names the
 * tanks keep; `prop_shroud_s` and `_p` and their hubs in the stern's
 * notches; `engine_vent_0` and `_1` on the transom; the flank seams;
 * `deck_hatch`; `patch_deck`, `patch_citadel_s` and `patch_flank_p`;
 * `stencil_bow`; the numbered rivet rows. No test and no runtime file
 * names any of them. `bathyarch.mjs` lost `boxHull`, `flankPlates`,
 * `citadel`, `engineVents`, `ballastBlisters` and `propTunnel`, whose last
 * caller this was. `ramBow` stays, the Bulwark's alone, and `seamSpans`
 * stays for its test with no caller. `tubeCasings` was rewritten for the
 * saddles and returns what the guards here measure. Coordinate tables
 * below are laid out as tables on purpose; `tools/**\/*.mjs` is outside
 * the repo's Prettier scope (package.json) precisely so they can be.
 */
import { THREE, add, bothSides, box, exportGlb, metreTrue } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the bow band's face at +60, the pressure hull's stern face at −60. */
const L = 120;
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
root.name = 'consortium_broadside';

// THE CASINGS' STATIONS, which the frames are set out from: each casing's
// drum begins at its breech station and is carried on two saddles, and a
// saddle foots on a frame, so between saddles the water is measured off
// bare flank.
const TOE = (7 * Math.PI) / 180;
const CASING = { r: 3, length: 34, gap: 0.5, breech: [12, -30] };
const SADDLE = { at: [[3, 5], [20, 5]], h: 4, dy: -0.4, sink: 0.4 };
const SADDLE_X = CASING.breech.flatMap((b) => SADDLE.at.map(([u, len]) => b + u + len / 2)).sort((a, b) => a - b);

// One box pressure hull, a slab: 32 m in beam and 14 m deep, its four
// chines chamfered. The forward 12 m, a tenth of the length, is drawn in to
// a blunt bow face 12 m wide under the bow plate; the after 5 m to a stern
// face 26 m wide. Each end keeps the section's own aspect, so every facet
// of it is flat (the Tender's reason). Five frames in older plate: one
// under each pair of saddles and one at the after end of the parallel body.
const HALF = [16, 7];
const ASPECT = HALF[1] / HALF[0];
const PLATE = 0.4;
// The bow plate stops BAND short of the bow, so the hazard band stands
// proud of it (the Freighter's reason, `bowPlate`).
const BAND = 0.1;
const FACE = BOW - PLATE;
const HEAD = { length: 12, half: [6, 6 * ASPECT] };
const TAIL = { length: 5, half: [13, 13 * ASPECT] };
const HULL = { x: [STERN + TAIL.length, FACE - HEAD.length] };
const FRAME = { x: [-53.5, ...SADDLE_X], w: 0.9, proud: 0.3 };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  x: HULL.x,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;
/** The crown's flat, half its width, at a station: the parallel body's, drawn in with each end. */
const flatAt = (x) =>
  hull.flat *
  (x > HULL.x[1]
    ? 1 + ((HEAD.half[0] / FLANK - 1) * (x - HULL.x[1])) / HEAD.length
    : x < HULL.x[0]
      ? 1 + ((TAIL.half[0] / FLANK - 1) * (HULL.x[0] - x)) / TAIL.length
      : 1);
/** The keel's flat under the stern: it rises with the taper. */
const keelAt = (x) => -(x < HULL.x[0] ? HALF[1] + ((TAIL.half[1] - HALF[1]) * (HULL.x[0] - x)) / TAIL.length : HALF[1]);
const clearOfFrames = (x0, x1, by = 0.2) => !FRAME.x.some((f) => x1 > f - FRAME.w / 2 - by && x0 < f + FRAME.w / 2 + by);

// "A bow plate and a hazard band standing proud across it": the plate cut
// to the bow's face, 0.8 m inside its every edge, the band across the plate
// with its ends on the face past the plate's, its own face the bow at +60.
// The band lies under the face's chamfers, where the face is its full 12 m
// wide. The builder refuses a corner of either that hangs off the face: the
// first cut's plate was a rectangle 10.4 m by 4.2 m, and its corners did.
bathyarch.bowPlate(root, { grey, amber }, {
  face: hull.bow,
  plate: { x: [FACE - 0.2, BOW - BAND], inset: 0.8 },
  band: { at: [BOW - 0.25, 0.6, 0], size: [0.5, 1.0, 11.2] },
});

// THE CASINGS (the header): four tubes outside the pressure hull, two a
// side in tandem, each toed 7° outboard and carried on two saddles with
// water under the rest of it. The law's 4 m is measured off the frames.
const HOOP = { t: 1.5, r: 3.35, width: 1.6 };
const BANDS = { r: 3.25, width: 1.2, t: [...SADDLE.at.map(([u, len]) => (u + len / 2) / Math.cos(TOE)), 14.1, 29.3].sort((a, b) => a - b) };
const TAIL_END = { flange: { r: 3.2, width: 0.8, proud: 0.1 }, door: { r: 2.75, h: 0.5 }, hub: { r: 0.25, length: 0.9, sink: 0.2 }, wheel: { R: 0.9, t: 0.14, stand: 0.6 } };
const MUZZLE = { flange: { r: 3.2, width: 0.8, proud: 0.1 }, door: { r: 2.75, h: 0.5 }, hinge: { r: 0.35, h: 4.2, inset: 2.5 } };
// The toe is arithmetic: the after tube's path runs parallel to the
// forward casing's axis, the two breeches' spacing times sin(toe) outboard
// of it, and has to pass the widest thing at that casing's tail, its hoop,
// by a torpedo's half-width and a metre to spare.
const TORPEDO = 0.8;
const PASS = (CASING.breech[0] - CASING.breech[1]) * Math.sin(TOE) - HOOP.r - TORPEDO / 2;
if (PASS < 1) throw new Error(`broadside: the after tube's path clears the forward casing's hoop by ${PASS} m, under 1`);
if (SADDLE_X.some((x) => !FRAME.x.includes(x))) throw new Error('broadside: a saddle foots on no frame');
if (SADDLE.dy + SADDLE.h / 2 > hull.sheer || SADDLE.dy - SADDLE.h / 2 < -hull.sheer) throw new Error('broadside: a saddle does not land on the vertical flank');
if (CASING.r > hull.sheer) throw new Error("broadside: a casing stands taller than the flank's vertical face");
const casings = bathyarch.tubeCasings(root, { black, grey, rust, lampM: vent }, {
  r: CASING.r, y: 0, flank: FLANK, beside: RING, gap: CASING.gap, toe: TOE,
  casings: CASING.breech.map((breech, i) => ({ tag: `${i}`, breech, length: CASING.length })),
  bands: BANDS,
  tail: TAIL_END,
  hoopLamp: HOOP,
  muzzle: MUZZLE,
  saddles: SADDLE,
  cut,
});
// What a casing covers along the keel, breech fittings to muzzle door, and
// where the water under it is open: ahead of the after saddle's after end.
const SPAN = CASING.breech.map((b, i) => [b - 2, casings.at(`${i}`, CASING.length + MUZZLE.flange.proud + MUZZLE.door.h, -MUZZLE.door.r)[0]]);
const abreast = (x0, x1) => SPAN.some(([a, f]) => x1 > a && x0 < f);
// No frame lies abreast a breech, where the hoop stands 0.27 m off bare
// flank: a ring 0.3 m proud there would graze it.
if (CASING.breech.some((b) => !clearOfFrames(b - 2, b + HOOP.t + HOOP.width / 2 + 1, 0))) throw new Error("broadside: a frame lies abreast a casing's breech");

// "The ballast tanks lie under the turn of the hull inside its plan": a
// drum a side on the lower shoulder, outboard of the skeg and 3.2 m inside
// the flank, so neither shows from above, and far enough inboard that no
// sight line through a wedge from the conn's home pitch ends on one
// (broadside-water.mjs).
const TANK = { x: -5, length: 66, r: 2.2, cap: 2.5 };
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  r: TANK.r,
  sink: 0.6,
  cap: { length: TANK.cap, tip: 0.6, sink: 0.3 },
  tanks: [
    ['s', TANK.x, TANK.length, [-6.8, 10.5]],
    ['p', TANK.x, TANK.length, [-6.8, -10.5]],
  ],
  cut,
});
// A cap ends in clear water, not against a frame: the drums run through
// three frames, which are mounts, and each end stands off the next one.
for (const end of [TANK.x - TANK.length / 2 - TANK.cap, TANK.x + TANK.length / 2 + TANK.cap])
  if (!clearOfFrames(end - 0.1, end + 0.1)) throw new Error(`broadside: a ballast cap ends at ${end}, on a frame`);

// "Two shrouded screws abreast under the stern abaft a skeg, a rudder abaft
// each, inside the hull's length": the block hangs from the keel flat under
// the parallel body's after end, the hubs run into its after face, and each
// ring hangs from the flat, its crown let into the plate; the builder
// refuses one that is not. The rudders end a metre inside the stern's face.
const SCREW = { x: -52.1, z: 4, R: 2.6, tube: 0.35 };
const RUDDER = { x: [STERN + 1, -54.7] };
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-50.5, -38.5], half: 5.4, y: [-CROWN - 5.5, -CROWN + 0.5] },
  screws: {
    x: SCREW.x,
    y: -CROWN + 0.05 - SCREW.R - SCREW.tube,
    z: [-SCREW.z, SCREW.z],
    under: { y: -CROWN, half: hull.flat, x: HULL.x },
    shroud: { R: SCREW.R, tube: SCREW.tube },
    hub: { x: [-53.7, -49.5], r: [0.5, 1.1] },
    blades: { x: SCREW.x - 0.2, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: RUDDER.x, y: [-CROWN - 5.3, keelAt(RUDDER.x[0]) + 0.2], z: [-SCREW.z, SCREW.z], t: 0.5 },
  cut,
});

// "On the crown a short sail aft with a plane a side": between the stern
// and the after casings' breeches, its cap flush with its walls so the
// ports' tops show, and the asset number across both walls abaft the
// planes, 0.05 m proud of each.
const SAIL = { x: [-47, -36], width: 5, height: 8 };
const SAIL_CHAMFER = 1.5;
const SAIL_CAP = 0.5;
const SAIL_TOP = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: CROWN - 0.2,
  chamfer: SAIL_CHAMFER,
  cap: { t: SAIL_CAP, over: 0 },
  planes: { x: -41, y: CROWN + 4.6, size: [3.4, 0.4, 3] },
});
const STENCIL = { x: -45.2, length: 2.2 };
if (STENCIL.x - STENCIL.length / 2 < SAIL.x[0] + 0.2 || STENCIL.x + STENCIL.length / 2 > SAIL.x[1] - SAIL_CHAMFER - 0.2)
  throw new Error("broadside: the sail's stencil runs past the wall's straight run");
add(root, 'stencil_sail', box(STENCIL.length, 0.7, SAIL.width + 0.1), amber, [STENCIL.x, CROWN + 2.4, 0]);

// The patchwork, in value. The flanks carry plate only where no casing
// lies abreast: abaft the after breeches and in the bare run between a
// muzzle and the breech ahead of it. "Nothing lies in [the water under a
// casing] but the two saddles", so a plate there is refused.
const FLANK_PLATES = [
  ['flank_plate_s0', 'grey', [15, 4.4], [-44.5, 0.3], 1],
  ['flank_plate_s1', 'rust', [4, 3.6], [7.4, -0.2], 1],
  ['flank_plate_p0', 'rust', [11, 4], [-47, -0.1], -1],
  ['flank_plate_p1', 'grey', [7, 4.6], [-36.5, 0.4], -1],
  ['flank_plate_p2', 'grey', [3.6, 3.2], [7.3, 0.3], -1],
];
for (const [name, , [l], [x]] of FLANK_PLATES) {
  if (abreast(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies abreast a casing`);
  if (!clearOfFrames(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies on a frame`);
}
bathyarch.beamPlates(root, { grey, rust }, { on: 'pressure_hull', t: 0.3, plates: FLANK_PLATES });
const FLANK_RIVETS = [-50, -46, -42, -38, -34, 5.5, 9].filter((x) => !abreast(x - 0.4, x + 0.4) && clearOfFrames(x - 0.4, x + 0.4));
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...FLANK_RIVETS.map((x, i) => [`rivet_s${i}`, 'grey', [0.7, 0.7], [x, -2.7], 1]),
    ...FLANK_RIVETS.map((x, i) => [`rivet_p${i}`, 'grey', [0.7, 0.7], [x, -2.7], -1]),
  ],
});

// On each shoulder four plates, no two alike port and starboard and none
// across a frame, inboard of a rivet row down its outboard edge.
const SHOULDER_PLATES = [
  ['shoulder_plate_s0', 'grey', [12, 4], [-16, 11]],
  ['shoulder_plate_s1', 'rust', [8, 3.6], [8, 11.4]],
  ['shoulder_plate_s2', 'grey', [7, 3.4], [40, 10.8]],
  ['shoulder_plate_s3', 'rust', [9, 3.8], [-44, 11.2]],
  ['shoulder_plate_p0', 'rust', [10, 4], [-15.5, -11.2]],
  ['shoulder_plate_p1', 'grey', [9, 3.6], [26, -11]],
  ['shoulder_plate_p2', 'grey', [8, 3.8], [-33, -11.4]],
  ['shoulder_plate_p3', 'rust', [6, 3.2], [3, -10.8]],
];
for (const [name, , [l, w], [x, z]] of SHOULDER_PLATES) {
  if (!clearOfFrames(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies on a frame`);
  // A plate lies wholly on the shoulder's own facet, off the crown's flat
  // and inside the chine.
  if (Math.abs(z) - w / 2 < hull.flat + 0.2 || Math.abs(z) + w / 2 > FLANK - 0.2 || x - l / 2 < HULL.x[0] || x + l / 2 > HULL.x[1])
    throw new Error(`broadside: ${name} runs off the shoulder`);
}
bathyarch.deckPlates(root, { grey, rust }, { on: 'pressure_hull', t: 0.3, plates: SHOULDER_PLATES });
const SHOULDER_RIVETS = Array.from({ length: 25 }, (_, i) => -52 + i * 4).filter((x) => clearOfFrames(x - 0.4, x + 0.4, 0.4));
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_us${i}`, 'grey', [0.8, 0.8], [x, 15.2]]),
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_up${i}`, 'grey', [0.8, 0.8], [x, -15.2]]),
  ],
});

// "A dogged crew hatch forward, and between them plate patchworked
// older-under-newer and nothing else": on the crown's flat four patches
// and six seams between the sail and the hatch and abaft the sail, none on
// a frame and no seam across a patch.
const CROWN_PATCHES = [
  ['crown_patch_0', 'grey', [6, 4], [-18, 2.2]],
  ['crown_patch_1', 'rust', [5, 3.4], [6, -2.4]],
  ['crown_patch_2', 'grey', [4, 3], [26, 1.8]],
  ['crown_patch_3', 'rust', [3.6, 2.6], [-31, -2.4]],
];
const SEAMS = { x: [-50.5, -33.5, -12.5, 12, 21.5, 44.5], length: 11, w: 0.4 };
for (const [name, , [l, w], [x, z]] of CROWN_PATCHES) {
  if (!clearOfFrames(x - l / 2, x + l / 2)) throw new Error(`broadside: ${name} lies on a frame`);
  if (Math.abs(z) + w / 2 > hull.flat) throw new Error(`broadside: ${name} runs off the crown's flat`);
  if (SEAMS.x.some((s) => s + SEAMS.w / 2 + 0.2 > x - l / 2 && s - SEAMS.w / 2 - 0.2 < x + l / 2)) throw new Error(`broadside: a seam crosses ${name}`);
}
for (const s of SEAMS.x) {
  if (!clearOfFrames(s - SEAMS.w / 2, s + SEAMS.w / 2)) throw new Error(`broadside: the seam at ${s} lies on a frame`);
  if (s + SEAMS.w / 2 > SAIL.x[0] - 0.2 && s - SEAMS.w / 2 < SAIL.x[1] + 0.2) throw new Error(`broadside: the seam at ${s} runs under the sail`);
}
bathyarch.deckPlates(root, { grey, rust }, { on: 'pressure_hull', t: 0.25, plates: CROWN_PATCHES });
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: SEAMS.x, length: SEAMS.length, w: SEAMS.w, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.1,
  h: 0.4,
  wheel: { R: 0.65, t: 0.1 },
  hatches: [['crew_hatch', [41, -2.6]]],
  cut,
});

// "The sail's ports boxed out of its walls": three a side under the cap. A
// port is boxed out of a wall's straight run, which ends where the fore
// corners' chamfer begins (the Bulwark's guard, #2030 review).
const PORT_LAND = 0.2;
const SAIL_PORTS = [-45.3, -42.25, -39.2];
const SAIL_PORT = [1.8, 1.1];
for (const x of SAIL_PORTS)
  if (x - SAIL_PORT[0] / 2 < SAIL.x[0] + PORT_LAND || x + SAIL_PORT[0] / 2 > SAIL.x[1] - SAIL_CHAMFER - PORT_LAND)
    throw new Error(`broadside: a sail port at ${x} runs past the wall's straight run`);
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...SAIL_PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], 1]),
    ...SAIL_PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], -1]),
  ],
});

// "Two raised vent gratings on the stern's lip, and one mark at the bow":
// the gratings on the stern's crown inside its flat, the lamp on the bow's
// crown on the keel, each wholly on the facet that carries it.
const VENT = { size: [2.2, 0.9, 2.4], x: -58.3, z: 2.2 };
if (VENT.z + VENT.size[2] / 2 > flatAt(VENT.x - VENT.size[0] / 2) || VENT.x - VENT.size[0] / 2 < STERN || VENT.x + VENT.size[0] / 2 > HULL.x[0])
  throw new Error("broadside: a vent grating overhangs the stern's crown");
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull_stern',
  lamps: [
    ['engine_vent_s', VENT.size, [VENT.x, VENT.z]],
    ['engine_vent_p', VENT.size, [VENT.x, -VENT.z]],
  ],
});
const BOW_LAMP = { size: [1.2, 0.4, 2.6], x: 55, z: 0 };
if (BOW_LAMP.size[2] / 2 > flatAt(BOW_LAMP.x + BOW_LAMP.size[0] / 2) || BOW_LAMP.x - BOW_LAMP.size[0] / 2 < HULL.x[1] || BOW_LAMP.x + BOW_LAMP.size[0] / 2 > FACE)
  throw new Error("broadside: the bow lamp overhangs the bow's crown");
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', BOW_LAMP.size, [BOW_LAMP.x, BOW_LAMP.z]]] });

// Metre-true as drawn: 120 from the stern's face to the bow band's, so the
// scale this returns is 1 and the root carries nothing.
const k = metreTrue(root, L, { drawn: L });
if (Math.abs(k - 1) > 1e-6) throw new Error(`consortium_broadside: root scale ${k}, expected 1`);

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(breech_door|muzzle_door|casing_(band|saddle))/);
bathyarch.assetNumber(root, '120', {
  deck: { on: ['pressure_hull', 'crown_patch_2', 'crown_seam_4'], at: [26.6, 0.3], tall: 6.6 },
  starboard: { on: ['pressure_hull', 'flank_plate_s0'], at: [-45.2, 0.1], tall: 5.4 },
  port: { on: ['pressure_hull', 'flank_plate_p0', 'flank_plate_p1'], at: [-45.2, 0.1], tall: 5.4 },
});

await exportGlb(root, 'broadside-bathyarch.glb', { trim: bathyarch.TRIM });
