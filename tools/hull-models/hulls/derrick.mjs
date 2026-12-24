/**
 * The Derrick — the Consortium's mid-tier, 120 m (docs/units.md, "The
 * mid-tier"; UNIT — Derrick in docs/asset-prompts-3d.md, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "A pier under construction, made to swim: one blunt riveted box pressure
 * hull … Standing off both beams amidships and the widest thing on the
 * hull, the derrick itself — an open riveted frame a third of the hull's
 * length: two box girders laid across the crown and carried out over the
 * water a third of the beam each side, a side girder joining their ends,
 * and four legs down from its corners … Inside the frame on each side,
 * between the hull and the side girder, a window of open water, and slung
 * in it from a cradle rail the listening array: a rank of four bare
 * hydrophone drums hanging on cables in each window, eight in all."
 *
 * The frame is the hull's argument and has to read at distance as the
 * biggest thing on it, because this is the gun that aims by ear. The water
 * inside it reads as water closer in than the chart's floor, and "WHAT A
 * WINDOW SHOWS" below says from where.
 *
 * Built, not ported (#2030, off #2023). Until then this file drew a slab
 * 74.4 m across its waist with a weather deck on it, a machinery house 9 m
 * tall on the deck, and a lattice of 1.4 m members 22 m over it, which the
 * law's first rule reads as a surface ship. It is one pressure hull carrying a frame of plated girders round
 * two windows by the owner's answers of 9 December 2026; the nouns are the
 * old file's, every number below is a shape decision, and "WHAT THE BLOCK
 * DID NOT SAY" lists them. Metre-true at 120 m along +X, the hull axis at
 * y = 0: the rubbing strake's face is the bow at +60 and the pressure
 * hull's stern face the stern at −60, 58.0 m across the frame's two side
 * girders, and 35.0 m from the skeg's foot to the sail's cap. 301 parts,
 * 4,512 triangles, seven materials: `hull_black`, `oxide_rust`,
 * `iron_grey`, `hazard_amber`, `amber_lamp`, `amber_vent` and
 * `amber_flood`. Port is −z (#642).
 *
 * Accent: the pile hammer, `hammer_shaft` on `hammer_head` — one bar stowed upright against the port after leg, its top 7.3 m over the frame, with no partner at the other three corners.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the frame, `frame_girder_f`, `_a`, `_s` and `_p` (`outriggerFrame`).
 * Measured off the model:
 *
 * - It runs from x = −20 to +20, 40 m, a third of the length, and its side
 *   girders' outboard faces are 29 m off the keel: 11 m off the hull's
 *   flank and 10.7 m clear of the widest ring beside it, the two frames at
 *   x = ±18.5, 18.3 m off the keel. The builder refuses a frame under 4 m
 *   clear of those.
 * - The two cross girders are 6 m wide and 3 m deep, 58 m long, their
 *   undersides 0.3 m inside the crown's flat and their tops 10.7 m over the
 *   axis. The two side girders are 5 m wide and 2.2 m deep, 0.3 m let into
 *   each cross girder, their tops 0.3 m under the cross girders'.
 * - A window on each side, from the hull's flank 18 m off the keel to the
 *   side girder's inboard face 24 m off it, and from x = −14 to +14: 6 m
 *   by 28 m gross. No frame passes a window; the script refuses one that
 *   does, and the builder refuses a gross window under 4 m either way, its
 *   width read off the rings at 18.3 m: 5.7 m. That is the opening before
 *   the cradle is hung in it, and not the water that reads.
 * - In each window `cradle_rail_s` or `_p`, 1 m wide, 21 m off the keel,
 *   from girder to girder; four drums 3.2 m across at its centreline; and
 *   the cradle lamp on the rail's middle, 3 m by 1.6 m. Rail, drums and
 *   lamp are all of the window that the baked map draws solid. What they
 *   leave is a lane of water each side of the rail: 2.5 m outboard of it
 *   to the side girder, and inboard 2.5 m to bare flank and 2.2 m where a
 *   flank plate stands proud. Abreast of a drum each lane narrows to
 *   1.4 m, and inboard to 1.1 m against a plate.
 * - Nothing stands outboard of the girders' faces. Every leg, foot and
 *   brace is under a girder, so none shows from above. The hammer's head
 *   reaches 2.9 m abaft the frame's after face, inside its outboard one.
 *
 * WHAT A WINDOW SHOWS, as `node docs/screenshots/issue-2030/derrick-window.mjs`
 * read the baked map and the model on 9 December 2026. It resamples the
 * map's alpha by area to a chart scale at 64 pixel phases, and casts the
 * conn camera's sight lines through each window:
 *
 * - **On the baked map, 4 px a metre:** both lanes of both windows are
 *   water from end to end.
 * - **At the chart's floor, 0.52 px a metre:** a window is three pixels by
 *   fourteen and the rank lies down the middle row. The most open pixel a
 *   lane can count on is 29 to 35 % plate. The window is a grey slot there
 *   and does not read as water.
 * - **From 0.8 px a metre** a pixel of clear water stands in each of the
 *   four lanes at any pixel phase, between the drums. An outboard lane
 *   runs clear the length of its window from 1.4 px a metre, and an
 *   inboard lane from 2.35.
 * - **The owner accepted the grey slot on 9 December 2026** (#2030). The
 *   drums stay in the windows. At the floor the hull is told by the frame
 *   standing 11 m off each beam. A Directorate waist does not read there
 *   either, and whether one must is still open (docs/factions.md, "The
 *   test", #2051).
 * - **From the conn camera's home pitch, 55° down from the starboard
 *   beam,** no sight line through the starboard window reaches water: 66 %
 *   end on the hull's shoulder and flank and 34 % on the array. Through
 *   the port window 24 % reach water, 34 % end on the array and 42 % on
 *   the port side girder's inboard face and the X of braces under it. So
 *   the window on the near beam looks onto the hull, and only the one on
 *   the far beam shows water.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The bow**: `rubbing_strake`, a hazard bar 28 m long and 1.4 m high
 *   across the bow's face, 0.1 m let into it; its face is the bow at +60,
 *   and nothing stands ahead of it.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): one black box 36 m in beam and 16 m deep from x = −56
 *   to +54.6, its four chines chamfered, so that in section it is a flat
 *   14.4 m wide on the crown, a shoulder falling 4.4 m in 10.8 m to a
 *   vertical flank 7.2 m high, and the same below. The bow, in oxide
 *   plate, draws in over 5 m to a face 28 m by 12.4 m; the stern, in the
 *   same plate, over 4 m to a face 30 m by 13.3 m at −60. Both ends keep
 *   the section's own aspect, so every facet of them is flat and the two
 *   flanks are alike. Six oxide frames 0.9 m wide stand 0.3 m proud, at
 *   x = −54.5, −27, −18.5, +18.5, +45 and +54.
 * - **The crown floods**: `crown_flood_0..5`, six lamps 7 m by 2.4 m on
 *   the crown's flat 4.6 m either side of the keel: a pair from x = +46.5
 *   to +53.5, one either side of the gun's barrel and muzzle, 1.2 m off
 *   the muzzle's collar and 1.5 m past its mouth; a pair at +24 between
 *   the gun and the frame; and a pair at 0 between the cross girders.
 * - **The gun** (`barbette`), at x = +36: a hazard ring 10.7 m across let
 *   0.2 m into the crown, a grey drum 7.4 m across on it, a black cradle,
 *   and a grey barrel 11 m long, 3.2 m across at the breech and 3.8 m at
 *   the muzzle, laid forward 4.7 m over the crown, its oxide muzzle collar
 *   ending at x = +52. `barbette_scuff`, a disc of oxide plate 13.6 m across lying on
 *   the crown round the ring, inside the flat. No shield.
 * - **The frame**, above, and under it (`outriggerFrame`): four grey legs
 *   2.6 m square at its corners, 0.2 m inside its outer faces, each from
 *   3.8 m under the axis up 0.3 m into its cross girder. From each leg
 *   `frame_foot_<i>`, an oxide strut 2 m by 1.6 m, runs level 2.6 m under
 *   the axis back to the frame under that girder, 0.3 m into the flank.
 *   Under each cross girder's overhang an X of oxide bars 1 m square: one
 *   from the leg at the foot strut's height, 1.2 m over the leg's foot, up
 *   to the girder over the flank, and one from the leg a metre under the
 *   girder down to the foot strut's root. Under each side girder an X
 *   between its two legs. Under each cross girder an oxide
 *   chock 2.4 m wide a side, 13 m off the keel, from inside the shoulder
 *   up into the girder. On each side girder three work floods 4.5 m by
 *   2.2 m.
 * - **The listening array** (`drumCradle`): eight oxide drums 3.2 m across
 *   and 3.2 m tall on black falls, four to a rail at x = ±3.5 and ±10.5,
 *   hung by turns 3 m and 4.6 m under the rail, so their crowns are 6 m
 *   and 4.4 m over the axis and the lowest foot 1.2 m over it. Nothing on
 *   them is lit.
 * - **The pile hammer** (`stowedHammer`), the accent: `hammer_head`, an
 *   oxide block 3.2 m by 3 m by 2.8 m abaft the port after leg at the
 *   leg's foot, 0.1 m into its after face; `hammer_shaft`, a grey bar
 *   1.8 m square standing on it to 18 m over the axis; two oxide keepers,
 *   one into the leg and one into the after cross girder's face.
 * - **The plant** (`machineryCasing`): `machinery_casing`, a black box
 *   30 m by 10 m and 4 m high on the crown's flat from x = −55 to −25,
 *   0.2 m let into it; `casing_roof`, a grey plate 1 m thick and 0.5 m
 *   proud all round, its top 12.6 m over the axis; six gratings 1.6 m by
 *   7 m across the roof from x = −48.4 to −37.4; seven black rivets down
 *   each edge of the roof. Down each side a raked hood: a black well
 *   22.1 m long leaning from the wall out to a foot on the hull's shoulder
 *   7.8 m off the keel, and five blades 21.9 m long stepped down its face,
 *   their ends a tenth of a metre inside the well's, the top one under the
 *   roof's eave and the lowest reaching 7.9 m off the keel.
 *   The box is a little over a quarter of the hull's beam and the two
 *   hoods' feet span under half of it: not a deck, and not a house on one.
 * - **The stack**: one oxide drum 6.5 m tall, 4 m across at the foot, on
 *   the roof at x = −51.5 and 1.6 m to starboard of the keel, let 0.3 m
 *   into it; a hazard band round it; `stack_throat`, a lit collar on its
 *   head, 19.5 m over the axis.
 * - **The sail** (`sail`): 11 m long and 6 m wide from x = −35.2 to −24.2,
 *   its grey wall 12.8 m from a foot let 0.2 m into the crown, standing up
 *   through the casing's forward end with its face 0.8 m ahead of the
 *   casing's and 0.3 m ahead of the roof's; its two fore corners chamfered
 *   1.7 m, under a black cap flush with the wall; a plane a side, 3.6 m in
 *   chord, reaching 6 m off the keel. Its cap is the highest thing on the
 *   hull, 21.1 m over the axis.
 * - **The skeg and the screws** (`skegScrews`): `skeg`, an oxide block
 *   13 m long and 15 m wide from x = −54 to −41, its top 1 m inside the
 *   hull's keel flat and its foot 5.9 m under it. Two shrouds 5.9 m across
 *   stand 1 m abaft its after face, 4.4 m either side of the keel, and
 *   hang from the keel flat: each ring's crown, one corner of its eight,
 *   is let 0.05 m into the plate. That seat is what carries a ring, since
 *   its only other contact is the three blades' tips inside it, and the
 *   builder refuses a ring with neither a seat nor a stay. A ring's
 *   forward edge stands 0.05 m abaft the frame at −54.5 and does not touch
 *   it; its foot is 0.05 m over the skeg's. Each hub is 3.8 m long and
 *   runs 1 m into the block, 2.9 m under the block's top. Three blades
 *   pass through it, each a diameter 5.2 m long; the upright one's tip is
 *   0.3 m under the keel flat, and the builder refuses a blade that
 *   reaches it. `rudder_0` and `rudder_1`, two grey plates 2.4 m long,
 *   hang from the stern's underside 1.8 m abaft the rings and end 0.2 m
 *   inside the stern's face. All of it is under the hull and none of it
 *   shows from above.
 * - **The patchwork**: three plates on each flank, grey and oxide on
 *   black, one behind each rank of drums; twenty-one rivets low on each
 *   flank; four plates on each shoulder, no two alike, and twenty-one
 *   rivets down each shoulder's outboard edge; a hazard stencil on each
 *   bow shoulder. On the crown between the cross girders two patches, two
 *   seams and two dogged hatches, and one seam abaft the frame. On each
 *   cross girder two patches, oxide and black, and fourteen rivets down
 *   its edges; on each side girder one patch and ten rivets. No plate lies
 *   under a lamp.
 *
 * LIGHT (gate 3, the bake's SIG 58 from tools/hull-maps/models.mjs):
 * "sustained glow at rest — six floods on the crown, work floods along the
 * frame's side girders, the casing's roof gratings and the louvres of its
 * two hoods, the stack lit at the throat, four ports boxed out of the
 * sail's walls under and past its cap, and a hard lamp boxed on the middle
 * of each cradle rail" is thirty-five lamps. `crown_flood_0..5`, in the
 * lamp finish.
 * `work_flood_s0..2` and `_p0..2`, in the flood finish. `roof_grating_0..5`
 * and `louvre_s0..4` and `_p0..4`, in the vent finish: each blade shows the
 * chart its half-metre step past the one over it, so a hood reads as one
 * lit band 2.4 m wide. `stack_throat`, in the flood finish.
 * `sail_port_s0..1` and `_p0..1`, each 1.8 m long and 1.1 m high, 0.5 m
 * proud of the sail's wall and 0.35 m under its cap, which is flush with
 * the wall so that their tops show. `cradle_lamp_s` and `_p`, in the flood
 * finish, on the rails. The export's audit counts 347.3 m² facing up, no
 * lamp hidden and none floating. The drums are dark. Under way the same
 * lamps burn brighter, which is the conn view's live SIG and not a second
 * model (docs/models-plan.md §3.2). The bake read raw E 59.08 and
 * calibrated it to 28.38 against a target of 28.34, a gain of ×0.480.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs derrick` read the baked
 * map on 9 December 2026: mirror 0.99; fill 0.71; no waist; no forked
 * reach; no limb; its nearest plan a Consortium hull, and no Consortium
 * kind over 0.85. The hammer's head is what the mirror figure lacks beyond
 * the bake's own pixel seam. The windows are what the fill figure lacks:
 * 0.71 is 0.06 over the band's floor, so nothing here may widen the plan's
 * rectangle and the girders may not be thinned. The figures against other
 * hulls are not quoted here: they move when those hulls are redrawn
 * (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The barbette's ring and its
 * scuff are fourteen, its drum ten, the shrouds' rings eight; every other
 * drum, ring and tube is six. PANELS: the median unlit part reads 0.87 m
 * from above, over 195 parts.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **A box 16 m deep, in the navy's section.** The block gives the plan.
 *   The section is `chinedHull`'s own, which shows the conn camera a
 *   crown, a falling shoulder and a flank, and no deck.
 * - **The girders are plate, 6 m and 5 m wide.** A member under 4 m is
 *   under 2 px at the chart's floor; the old lattice's were 1.4 m.
 * - **The cross girders bear on the crown's flat and on a chock a side**,
 *   and stand clear of the shoulders between: up to 4.1 m of water shows
 *   under each from the flank.
 * - **The side girders are shallower than the cross girders and let into
 *   them**, so the frame reads as two girders laid down and two joining
 *   them.
 * - **The legs stand at the frame's outer corners, plumb, and are footed
 *   back to the flank.** "Four legs down from its corners, each footed
 *   back to the hull's flank": a leg standing 8.2 m off the flank meets
 *   it through its foot strut and its X, on the frame ring under its
 *   girder.
 * - **Six X-braces, all under girders.** One under each cross girder's
 *   overhang a side and one under each side girder. A brace across a
 *   window would be plate in the water the chart reads.
 * - **The rail lies along the keel down each window's middle**, and the
 *   block's two lengths are 3 m and 4.6 m of fall. Nothing moves: until
 *   9 December 2026 the block had the drums swaying, which a static model
 *   cannot show.
 * - **The cradle lamp is a box 3 m by 1.6 m.** A model throws no shadow:
 *   until 9 December 2026 the block had the lamp throwing the frame's
 *   shadow across the hull, which is the conn view's to draw.
 * - **The hammer stands abaft the leg, outside the frame's plan**, with its
 *   head at the leg's foot and its shaft held to the leg and the girder.
 *   Inside the window it would close water.
 * - **Six frames.** The block names none. One stands near each end of the
 *   parallel body, one under each cross girder where the legs foot, and
 *   two more: one at −27 under the casing's forward end and the sail,
 *   1.6 m ahead of the hoods, and one at +45 under the gun's barrel,
 *   between the scuff and the forward crown floods. No crown flood lies on
 *   a frame.
 * - **The plant is a box under a roof plate**, 4 m high on the crown's
 *   flat, where the old file's house was 9 m on a deck. Its hoods stand on
 *   the shoulder rather than hang under the eave.
 * - **The stack stands off the keel**, to starboard, and under the sail's
 *   cap.
 * - **Two ports a side on the sail, none on its face.** They replace the
 *   old file's four bridge ports under the house's forward eave.
 * - **The crown floods lie on the flat, the third pair between the cross
 *   girders.** The old file's stood on a deck, outboard.
 * - **The screws hang under the stern from a skeg, and their rings from
 *   the keel flat.** The block's stern is the hull's own face, so nothing
 *   stands abaft it. A hub holds a screw and not its ring.
 * - **Value.** The shell is black, the oldest plate; oxide is the bow, the
 *   stern, the frames, the feet, the braces, the chocks, the drums and the
 *   skeg; grey, the newest, is the girders, the legs, the casing's roof,
 *   the sail and the gun.
 * - **Not carried:** the old file's slab and its waist, the bow plate and
 *   the transom plate, the flank plates in the Bulwark's family with their
 *   seam, the ballast drums and the keel, the prop tunnels, the house, and
 *   the one cradle lamp 14 m long over a single rail.
 *
 * Coordinate tables below are laid out as tables on purpose; `tools/**\/*.mjs`
 * is outside the repo's Prettier scope (package.json) precisely so they can be.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 120;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const flood = bathyarch.ink.amberFlood();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_derrick';

// One box pressure hull, its four chines chamfered, squared at both ends:
// drawn in over 5 m to a bow face 28 m wide behind the rubbing strake, and
// over 4 m to a stern face 30 m wide. Six frames in older plate: one near
// each end of the parallel body, one under each of the frame's cross
// girders where its legs foot, and two between them and the ends: one under
// the casing's forward end and one under the gun's barrel. No crown flood
// lies on one.
const HALF = [18, 8];
// Each end keeps the section's own aspect, so every facet of it is flat:
// kit.mjs `sweep` cuts a twisted quad on one diagonal, port and starboard
// unalike (the Tender's header).
const ASPECT = HALF[1] / HALF[0];
const STRAKE = 0.4;
const HEAD = { length: 5, half: [14, 14 * ASPECT] };
const TAIL = { length: 4, half: [15, 15 * ASPECT] };
const HULL = { x: [STERN + TAIL.length, BOW - STRAKE - HEAD.length] };
const FRAME = { x: [-54.5, -27, -18.5, 18.5, 45, 54], w: 0.9, proud: 0.3 };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  ...HULL,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;
const FACE = HULL.x[1] + HEAD.length;

// "A squared bow with a rubbing strake across it": one hazard bar across
// the bow's face, let 0.1 m into it, and its forward face is the bow.
bathyarch.bowPlate(root, { grey, amber }, {
  face: hull.bow,
  band: { at: [BOW - 0.25, 1.5, 0], size: [0.5, 1.4, 2 * HEAD.half[0]] },
  names: { band: 'rubbing_strake' },
});
if (Math.abs(FACE + STRAKE - BOW) > 1e-9) throw new Error('derrick: the strake does not end at the bow');

// THE FRAME (the header): two box girders laid across the crown and carried
// out over the water, a side girder joining their ends each side, a leg at
// each corner footed back to the flank, and a window of open water inside
// it on each side. The law's 4 m is measured off the widest ring beside it,
// the two frames its legs foot on; no frame passes a window.
const RIG = { x: [-20, 20], out: 29, cross: 6, side: 5 };
const frame = bathyarch.outriggerFrame(root, { girder: grey, leg: grey, foot: rust, brace: rust, chock: rust, flood }, {
  x: RIG.x,
  out: RIG.out,
  y: [CROWN - 0.3, CROWN + 2.7],
  cross: RIG.cross,
  side: { w: RIG.side, y: [CROWN + 0.2, CROWN + 2.4], sink: 0.3 },
  hull: FLANK,
  beside: RING,
  legs: { t: 2.6, inset: 0.2, foot: -3.8, sink: 0.3 },
  feet: { size: [2.0, 1.6], y: -2.6, sink: 0.3 },
  braces: { t: 1.0, sink: 0.3 },
  chocks: { z: 13, w: 2.4, foot: 4.8, sink: 0.2, inset: 0.6 },
  floods: { count: 3, size: [4.5, 0.5, 2.2] },
});
const WINDOW = frame.window;
if (FRAME.x.some((x) => x + FRAME.w / 2 > WINDOW.x[0] && x - FRAME.w / 2 < WINDOW.x[1]))
  throw new Error('derrick: a frame passes a window, and its 4 m is measured off the flank');

// "Slung in it from a cradle rail the listening array: a rank of four bare
// hydrophone drums hanging on cables in each window, eight in all": the
// rail down the middle of each window from girder to girder, the drums at
// two drops by turns, and the hard lamp on the rail's middle.
bathyarch.drumCradle(root, { rail: rust, cable: black, drum: rust, lamp: flood }, {
  x: WINDOW.x,
  z: (WINDOW.z[0] + WINDOW.z[1]) / 2,
  window: [RING, WINDOW.z[1]],
  rail: { w: 1, h: 1, top: CROWN + 2.0, sink: 0.3 },
  drums: { count: 4, r: 1.6, h: 3.2, drops: [3.0, 4.6] },
  cable: { r: 0.2, sink: 0.2 },
  lamp: { size: [3, 0.5, 1.6] },
  cut,
});

// "A pile hammer stowed vertical against the port after leg, head down":
// abaft the leg, its head against the leg's after face and its shaft held
// by a keeper to the leg and one to the cross girder.
const LEG = frame.leg;
const HAMMER = { x: LEG.x[0] - LEG.t / 2 + 0.1 - 1.6, z: -LEG.z };
bathyarch.stowedHammer(root, { head: rust, shaft: grey, clamp: rust }, {
  at: [HAMMER.x, HAMMER.z],
  head: { size: [3.2, 3.0, 2.8], foot: -3.8 },
  shaft: { t: 1.8, top: CROWN + 10, sink: 0.2 },
  clamps: [
    { y: 2.6, to: LEG.x[0] - LEG.t / 2 + 0.4, size: [0.8, 2.0] },
    { y: CROWN + 1.2, to: RIG.x[0] + 0.4, size: [0.8, 2.0] },
  ],
});

// "The single gun forward of the frame in an open barbette on the crown,
// short and thick, no shield, the plating scuffed bare in a ring around it."
bathyarch.barbette(root, { black, grey, rust, amber }, {
  x: 36, foot: CROWN, r: 5, barrel: { x: 45, length: 11 }, cut,
});

// "Behind the frame the plant: a riveted machinery casing narrower than the
// hull, a raked louvred hood down each side and one stack, the sail standing
// out of its forward end." The casing stands on the crown's flat; each hood
// leans from its wall down to a foot on the shoulder, just past the flat.
const PLANT = { x: -40, length: 30, beam: 10, height: 4 };
const EAVE = PLANT.beam / 2 + 0.5;
const UNDER = CROWN - 0.2 + PLANT.height - 0.2;
const plant = bathyarch.machineryCasing(root, { black, grey, vent }, {
  x: PLANT.x,
  y: CROWN - 0.2 + PLANT.height / 2,
  length: PLANT.length,
  height: PLANT.height,
  beam: PLANT.beam,
  gratings: { x: [-48.4, -46.2, -44, -41.8, -39.6, -37.4], size: [1.6, 0.4, 7] },
  louvres: {
    count: 5, y: UNDER - 2.9, pitch: 0.6, z: EAVE, step: 0.5, tilt: 0.611, blade: [0.15, 0.9],
    deck: CROWN - 0.3, well: { t: 2.2 },
  },
});
const ROOF = plant.top;
const STACK = { x: -51.5, z: 1.6, height: 6.5 };
bathyarch.stack(root, rust, { name: 'stack', at: [STACK.x, ROOF - 0.3 + STACK.height / 2, STACK.z], r: 2.0, rTop: 1.7, height: STACK.height, cut });
bathyarch.stackBand(root, amber, { name: 'stack_band', at: [STACK.x, ROOF + 4.2, STACK.z], r: 2.1, h: 0.8, cut });
bathyarch.stackBand(root, flood, { name: 'stack_throat', at: [STACK.x, ROOF - 0.3 + STACK.height + 0.2, STACK.z], r: 1.9, h: 1.0, cut });

// The sail stands on the crown through the casing's forward end, its
// chamfered face ahead of the casing's; a plane a side over the roof.
const SAIL = { x: [-35.2, -24.2], width: 6, foot: CROWN - 0.2, top: ROOF + 8.5 };
const CAP = 0.5;
bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  x: SAIL.x,
  width: SAIL.width,
  foot: SAIL.foot,
  height: SAIL.top - CAP - SAIL.foot,
  chamfer: 1.7,
  cap: { t: CAP, over: 0 },
  planes: { x: -29, y: ROOF + 4.5, size: [3.6, 0.4, 3.2] },
});

// "A square stern over two shrouded screws": a skeg under the after hull,
// a screw each side of the keel abaft its face and under the stern's
// overhang, and a rudder abaft each. A hub holds a screw and not its ring,
// so each ring hangs from the keel flat, its crown let into the plate; the
// builder refuses one that is not, and a blade that reaches the flat. The
// rudders' heads are in the stern's keel, so their after faces stop
// RUDDER_IN inside its face: ending at it, grey and oxide were one plane
// there (#2030 review), and the builder refuses that.
const RUDDER_IN = 0.2;
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-54, -41], half: 7.5, y: [-13.9, -7] },
  screws: {
    x: -55.3,
    y: -10.9,
    z: [-4.4, 4.4],
    under: { y: -CROWN, half: hull.flat, x: HULL.x },
    shroud: { R: 2.6, tube: 0.35 },
    hub: { x: [-56.8, -53], r: [0.5, 1.1] },
    blades: { x: -55.5, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: [STERN + RUDDER_IN, -57.4], y: [-13.8, -6.2], z: [-4.4, 4.4], t: 0.5, stern: STERN },
  cut,
});

// The patchwork, in value. On the flanks a plate or two a side over a rivet
// row, one of them behind each rank of drums, no two alike port and
// starboard; on the shoulders plates clear of the girders, and a rivet row
// down each outboard edge.
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
const clearOfRig = (x) => Math.abs(x) < RIG.x[1] - RIG.cross - 0.6 || Math.abs(x) > RIG.x[1] + 0.6;
const RANK = Array.from({ length: 27 }, (_, i) => -52 + i * 4).filter(clearOfFrames).filter(clearOfRig);
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [14, 4.4], [34, 0.4], 1],
    ['flank_plate_s1', 'rust', [10, 4], [-2, -0.3], 1],
    ['flank_plate_s2', 'grey', [12, 4.6], [-40, 0.2], 1],
    ['flank_plate_p0', 'rust', [12, 4.2], [38, -0.2], -1],
    ['flank_plate_p1', 'grey', [8, 4], [5, 0.4], -1],
    ['flank_plate_p2', 'rust', [16, 4.6], [-38, 0.3], -1],
  ],
});
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_s${i}`, 'grey', [0.8, 0.8], [x, -3.0], 1]),
    ...RANK.map((x, i) => [`rivet_p${i}`, 'grey', [0.8, 0.8], [x, -3.0], -1]),
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_us${i}`, 'grey', [0.8, 0.8], [x, 16.8]]),
    ...RANK.map((x, i) => [`rivet_up${i}`, 'grey', [0.8, 0.8], [x, -16.8]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'grey', [12, 5], [33, 13]],
    ['shoulder_plate_s1', 'rust', [8, 4], [4, 13.4]],
    ['shoulder_plate_s2', 'grey', [9, 4.4], [-33, 12.8]],
    ['shoulder_plate_s3', 'rust', [6, 4], [-48, 13.6]],
    ['shoulder_plate_p0', 'rust', [10, 4.6], [38, -13.2]],
    ['shoulder_plate_p1', 'grey', [7, 4], [-6, -13]],
    ['shoulder_plate_p2', 'rust', [11, 4.4], [-36, -13.4]],
    ['shoulder_plate_p3', 'grey', [5, 3.6], [49, -14]],
  ],
});
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [1.2, 4], [57.2, 9.5]],
    ['stencil_bow_p', 'amber', [1.2, 4], [57.2, -9.5]],
  ],
});

// The crown's flat between the cross girders and abaft the frame: two
// patches, three seams and two dogged hatches.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'rust', [5, 3.4], [10, -3.6]],
    ['crown_patch_1', 'grey', [4, 3], [-10.5, 3.4]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [-22.3, -6, 6], length: 12, w: 0.4, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.0,
  h: 0.35,
  wheel: { R: 0.6, t: 0.1 },
  hatches: [
    ['crown_hatch_s', [10.5, 3.2]],
    ['crown_hatch_p', [-10.5, -3.2]],
  ],
  cut,
});

// The girders' own plate: a patch or two in older plate on each, and a
// rivet row down each edge of every top face, clear of the work floods.
// Every patch lies between the two rows, 0.15 m inside each: a patch as
// wide as the rows are apart buries half a rivet under its edge.
const GIRDER_F = (RIG.x[1] + RIG.x[1] - RIG.cross) / 2;
const SIDE_Z = RIG.out - RIG.side / 2;
bathyarch.deckPlates(root, { rust, black }, {
  on: 'frame_girder_f',
  t: 0.25,
  plates: [
    ['girder_patch_f0', 'rust', [3.6, 8], [GIRDER_F, -18]],
    ['girder_patch_f1', 'black', [3.6, 5], [GIRDER_F, 9]],
  ],
});
bathyarch.deckPlates(root, { rust, black }, {
  on: 'frame_girder_a',
  t: 0.25,
  plates: [
    ['girder_patch_a0', 'rust', [3.6, 6], [-GIRDER_F, 20]],
    ['girder_patch_a1', 'black', [3.4, 7], [-GIRDER_F, -6]],
  ],
});
bathyarch.deckPlates(root, { rust }, { on: 'frame_girder_s', t: 0.25, plates: [['girder_patch_s0', 'rust', [3.4, 2.6], [4.67, SIDE_Z]]] });
bathyarch.deckPlates(root, { black }, { on: 'frame_girder_p', t: 0.25, plates: [['girder_patch_p0', 'black', [3.4, 2.6], [-4.67, -SIDE_Z]]] });
const ACROSS = Array.from({ length: 7 }, (_, i) => -27 + i * 9);
for (const [on, tag, x] of [['frame_girder_f', 'f', GIRDER_F], ['frame_girder_a', 'a', -GIRDER_F]])
  bathyarch.deckRivets(root, black, {
    on,
    name: 'girder_rivet',
    size: [0.9, 0.4, 0.9],
    rows: ACROSS.map((z, k) => ({ tag: `${tag}${k}_`, z, stations: [x - RIG.cross / 2 + 0.6, x + RIG.cross / 2 - 0.6] })),
  });
const ALONG = Array.from({ length: 5 }, (_, i) => -12 + i * 6);
for (const [on, tag, sgn] of [['frame_girder_s', 's', 1], ['frame_girder_p', 'p', -1]])
  bathyarch.deckRivets(root, black, {
    on,
    name: 'girder_rivet',
    size: [0.9, 0.4, 0.9],
    rows: [
      { tag: `${tag}i`, z: sgn * (RIG.out - RIG.side + 0.6), stations: ALONG },
      { tag: `${tag}o`, z: sgn * (RIG.out - 0.6), stations: ALONG },
    ],
  });
bathyarch.deckRivets(root, black, {
  on: 'casing_roof',
  name: 'casing_rivet',
  size: [0.9, 0.4, 0.9],
  rows: [
    { tag: 's', z: 4.9, stations: Array.from({ length: 7 }, (_, i) => -53 + i * 4.4) },
    { tag: 'p', z: -4.9, stations: Array.from({ length: 7 }, (_, i) => -53 + i * 4.4) },
  ],
});

// "Sustained glow at rest": the work floods, the gratings, the louvres, the
// throat and the cradle lamps are above; here the six floods on the crown's
// flat, a pair either side of the gun's barrel and muzzle, a pair between
// the gun and the frame and a pair between the cross girders, and the four
// ports boxed out of the
// sail's walls under its cap, which is flush with them so their tops show.
bathyarch.seatedLamps(root, lampM, {
  on: 'pressure_hull',
  lamps: [
    ['crown_flood_0', [7, 0.5, 2.4], [50, 4.6]],
    ['crown_flood_1', [7, 0.5, 2.4], [50, -4.6]],
    ['crown_flood_2', [7, 0.5, 2.4], [24, 4.6]],
    ['crown_flood_3', [7, 0.5, 2.4], [24, -4.6]],
    ['crown_flood_4', [7, 0.5, 2.4], [0, 4.6]],
    ['crown_flood_5', [7, 0.5, 2.4], [0, -4.6]],
  ],
});
const PORTS = [-31.6, -27.8];
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', [1.8, 1.1], [x, SAIL.top - CAP - 0.9], 1]),
    ...PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', [1.8, 1.1], [x, SAIL.top - CAP - 0.9], -1]),
  ],
});

metreTrue(root, L, { drawn: L });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(frame_(girder|leg|brace)|barbette$|barrel$|hammer_)/);
bathyarch.assetNumber(root, '124', {
  deck: { on: ['pressure_hull', 'crown_patch_0', 'crown_seam_2'], at: [2.2, -0.2], tall: 6.6 },
  starboard: { on: ['pressure_hull', 'flank_plate_s2'], at: [-48, 0], tall: 6 },
  port: { on: ['pressure_hull', 'flank_plate_p2'], at: [-48, 0], tall: 6 },
});

await exportGlb(root, 'derrick-bathyarch.glb', { trim: bathyarch.TRIM });
