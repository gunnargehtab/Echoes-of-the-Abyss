/**
 * The Bulwark — the Consortium's heavy, 150 m (docs/units.md, "The rung, and
 * two hulls a navy"; UNIT — Bulwark in docs/asset-prompts-3d.md, read with
 * the Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The heavy, 150 m — the loudest hull in the game (SIG 70 idle, 75 cruise)
 * and the widest beam of the rung. One box pressure hull, a slab, its
 * chines chamfered: a blunt ram bow drawn in to a plough plate with five
 * teeth that stand inside the bow's own width, parallel flanks, a blunt
 * stern drawn in a quarter of the beam. Standing off each flank for four
 * fifths of the hull's length, the armour: a standoff skirt, one thick wall
 * of riveted plate … its head lower than the hull's crown, carried on five
 * box stays a side, with open water between the wall and the flank from
 * end to end … so the plan is a slab between two bars, and the bars are
 * the plate a torpedo is meant to find. … On the crown a low citadel in
 * three stepped armour tiers, each narrower than the one under it and the
 * lowest narrower than the hull and let into its shoulders, so that no
 * deck shows beside it; one enormous twin turret forward on the lowest
 * tier (an 800 m gun), a sail aft out of the top tier with four stacks
 * abaft it, and three shrouded screws abreast under the stern abaft a
 * heavy skeg, one rudder abaft them."
 *
 * Built, not ported (#2030, off #2023). Until then this file was the port
 * #540 opened with: a slab under three armour tiers as broad as weather
 * decks, a bridge citadel standing on the top one, and its plate bolted
 * flat to its flanks, which the law's first rule reads as a surface ship
 * and its fourth as a box. It is one pressure hull between two standoff
 * skirts by the owner's answers on #2030: a 40 m hull, a wall of plate
 * each flank for 118 m, 8 m of open water inboard of each, five box stays
 * a side, and the three tiers kept as a low citadel on the crown. The nouns are the old file's,
 * every number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY"
 * lists them. Metre-true at 150 m along +X with no root scale, the hull
 * axis at y = 0: the teeth's tips are the bow at +75 and the pressure
 * hull's stern face the stern at −75, 68.0 m across the plates on the two
 * walls' outboard faces, and 45.3 m from the skeg's foot to the sail's
 * cap. 331 parts, 5,076 triangles, seven materials: `hull_black`,
 * `oxide_rust`, `iron_grey`, `hazard_amber`, `amber_flood`, `amber_lamp`
 * and `amber_vent`. No accent is named: the hull, the skirts, the citadel
 * and the turret are drawn to both sides, port at −z (#642). What differs
 * side to side is inside the outline: the plates on the walls, the flanks
 * and the shoulders, the patches and the two crown hatches.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the armour, `skirt_wall_s` and `_p` (`flankSlabs`), carried on
 * `skirt_stay_s0..4` and `_p0..4` (`deckKnees`, laid level). Measured off
 * the model:
 *
 * - Each wall is one grey slab from x = −66 to +52, 118 m, four fifths of
 *   the length, from 7 m under the axis to 5 m over it: 12 m tall, its
 *   head 4 m under the crown. Its two outboard corners are chamfered 2 m.
 * - Its inboard face is 28 m off the keel and its own outboard face
 *   33.85 m; the plates on that face stand 0.15 m proud, to 34 m. So the
 *   wall is 6 m thick over its plates, and the beam, 68.0 m, is the
 *   plates'.
 * - The outboard face is 13.55 m clear of the widest ring beside it, a
 *   frame 20.3 m off the keel, and the inboard face 7.7 m. The script
 *   refuses a wall under 4 off the frames, and water no wider than the
 *   wall is thick.
 * - Between the hull and each wall, 8 m of open water from one end of the
 *   wall to the other, measured off bare flank: every frame abreast a
 *   wall is under a stay. A flank plate stands 0.3 m proud in each bay,
 *   and the water beside one is 7.7 m.
 * - Five stays a side cross it, at x = −59, −33, −7, +19 and +45, 26 m
 *   apart: each an oxide box 3 m square, its axis 1 m under the hull's,
 *   from 0.4 m inside the flank, on a frame, to 0.4 m inside the wall. The
 *   script refuses a stay that lands on no frame, off the vertical flank
 *   or off the wall's inboard face.
 * - That leaves four bays a side, each 23 m of water between two stays'
 *   faces, and 5.5 m more past each end stay to the wall's end, where the
 *   water is open to the sea. Nothing else lies in it: the skeg, the
 *   screws and the rudder are under the hull, inside its beam.
 *
 * WHAT THE WATER SHOWS, as `node docs/screenshots/issue-2030/bulwark-water.mjs`
 * read the baked map and the model on 10 December 2026. It resamples the
 * map's alpha by area to a chart scale at 64 pixel phases, and casts the
 * conn camera's sight lines into each skirt's water, as the Derrick's
 * `derrick-window.mjs` does for its windows:
 *
 * - **On the baked map, 4 px a metre:** every bay is water from the flank
 *   to the wall, 8 m, and 7.75 m beside a flank plate.
 * - **At the chart's floor, 0.52 px a metre:** 8 m is four pixels. Every
 *   one of the eight bays holds a row of clear water from stay to stay at
 *   every pixel phase, so the plan reads there as a slab between two bars
 *   and not as one block.
 * - **The water opens from 0.25 px a metre**, half the floor's scale.
 *   Under that a bay cannot count on one clear pixel.
 * - **From the conn camera's home pitch, 55° down from the starboard
 *   beam,** the water is mostly not what shows. Into the starboard water
 *   74 % of sight lines end on the hull's shoulder and flank, 19 % in
 *   water and 7 % on a stay. Into the port water 92 % end on the port
 *   wall's inboard face and 8 % on a stay, and none reach water. So the
 *   near skirt reads as a wall with the hull standing behind it over a
 *   dark slot, the far one as a wall seen from inside, and the chart is
 *   where the water reads.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The ram** (`ramBow`): `ram_plate`, the plough, one grey casting 6 m
 *   deep round the bow's waist from x = +58.6 to +72, its rim chamfered
 *   0.6 m and standing 0.3 m outside the hull's own taper. It runs 3 m
 *   ahead of the hull's bow face to a face 22.3 m wide.
 *   `ram_tooth_0..4`, five oxide teeth 2.5 m wide and 4 m high, 4 m apart,
 *   stand 3 m out of that face to +75 and 0.8 m into it; the outer two
 *   reach 9.25 m off the keel, 1.9 m inside the face's edge. `bow_band`, a
 *   hazard band 1.4 m by 19 m, lies on the plough's top 0.5 m ahead of the
 *   hull's bow face, 0.1 m let into it and 0.2 m proud. Nothing stands
 *   ahead of the teeth.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): one black box 40 m in beam and 18 m deep from x = −69
 *   to +56, its four chines chamfered, so that in section it is a flat
 *   24 m wide on the crown, a shoulder falling 4.95 m in 8 m to a vertical
 *   flank 8.1 m high, and the same below. The bow, in oxide plate, draws
 *   in over 13 m to a face 24 m by 10.8 m at +69; the stern, in the same
 *   plate, over 6 m to a face 30 m by 13.5 m at −75, a quarter of the beam
 *   drawn in. Both ends keep the section's own aspect, so every facet of
 *   them is flat. Six oxide frames 0.9 m wide stand 0.3 m proud: one under
 *   each stay and one at x = +54.4, at the forward end of the parallel
 *   body.
 * - **The citadel** (`armourTiers`): `armour_tier_1`, grey, 115 m long and
 *   28 m wide from x = −64 to +51, its corners chamfered 4 m, its top
 *   2.5 m over the crown. It is 2 m wider a side than the crown's flat, so
 *   its foot is let into the shoulders, 0.36 m at its edge, and no flat
 *   shows beside it: 6 m of shoulder a side does. `armour_tier_2`, the
 *   hull's black, 67 m by 21 m from x = −56 to +11, chamfered 3 m, 2.5 m
 *   higher. `armour_tier_3`, grey, 40 m by 14 m from x = −48 to −8,
 *   chamfered 2 m, 2.5 m higher again, its top 16.5 m over the axis. Each
 *   upper tier is let 0.3 m into the one under it and leaves a ledge 3.5 m
 *   wide down each side of it.
 * - **The turret** (`twinTurret`), at x = +29 on the lowest tier, ahead of
 *   the middle one: `turret_ring`, an oxide ring 23 m across let 0.3 m
 *   into the tier; `turret`, a black drum 6 m high, 21 m across at its
 *   foot and 19.2 m at its head, 18.8 m over the axis; `turret_face`, a
 *   grey plate 17 m wide and 5 m high, its face 0.8 m ahead of the drum's
 *   foot; `turret_hatch`, a hazard plate on the drum's head. Two grey
 *   barrels 27 m long lie 8.4 m apart and 16.2 m over the axis, 3.4 m
 *   across at the breech and 2.6 m at the mouth, from 1 m inside the face
 *   to x = +66; an oxide collar 3.6 m across runs 0.3 m past each mouth,
 *   to 2.7 m short of the hull's bow face.
 * - **The sail** (`sail`): 16 m long and 7 m wide from x = −28 to −12, its
 *   grey wall 12 m from a foot let 0.2 m into the top tier, its two fore
 *   corners chamfered 2 m, under a black cap flush with the wall; a plane
 *   a side, 4.5 m in chord, reaching 6.5 m off the keel, inside the tier's
 *   beam. Its cap is the highest thing on the hull, 28.9 m over the axis.
 * - **The stacks**: four black drums 9 m tall and 4.4 m across at the
 *   foot, two pairs abreast 3.5 m either side of the keel at x = −35 and
 *   −42, each let 0.3 m into the top tier, a hazard band round each; their
 *   heads are 3.7 m under the sail's cap.
 * - **The skirts**, above. On each wall: four plates of older stock on its
 *   outboard face, oxide and black, 12 to 24 m long; on its head a lit
 *   strip, eight lamp housings outboard of it, twenty rivets down the
 *   inboard edge and a patch at each end.
 * - **The skeg and the screws** (`skegScrews`): `skeg`, an oxide block
 *   18 m long and 22.8 m wide from x = −66 to −48, its top 0.8 m inside
 *   the hull's keel flat and its foot 7.4 m under it. Three shrouds 7.2 m
 *   across stand 1 m abaft its after face, on the keel and 7.4 m either
 *   side of it, and hang from the keel flat: each ring is cut to ten
 *   plates, and the one on its crown is let 0.05 m into the hull's. The
 *   builder refuses a ring that is not seated. Each hub is 4 m long and
 *   runs 1 m into the block. Three blades pass through it, each a diameter
 *   6.2 m long; the upright one's tip is 0.27 m under the keel flat.
 *   `rudder_0`, one grey plate 4 m long on the keel, hangs from inside
 *   the stern's underside to 7.2 m under the keel flat, 1.2 m abaft the
 *   middle hub, and ends 0.8 m inside the stern's face. All of it is under
 *   the hull and none of it shows from above.
 * - **The patchwork**: four plates on each flank, one in each bay; four on
 *   each shoulder inboard of a rivet row down its outboard edge; grey and
 *   oxide on black, no two alike port and starboard. A rivet row down each
 *   edge of the lowest and the middle tier; two patches on the lowest tier
 *   between the middle tier and the turret; two seams and a patch on the
 *   top tier. A dogged hatch on the bare crown ahead of the citadel and
 *   one abaft it, and a hazard stencil on each bow shoulder. No plate lies
 *   under a lamp, and none lies across a frame.
 *
 * LIGHT (gate 3, the bake's SIG 70 from tools/hull-maps/models.mjs):
 * "Burning bright: floodlit tier tops and a row of floods along the head of
 * each skirt, lit ports boxed out of the top tier's walls and the sail's,
 * six raised vent gratings lit along the stern's lip and a bow lamp on the
 * crown over the plough" is fifty lamps, and it is all the light: the loud
 * state is the resting state, so nothing is clad in `amber_lamp_unlit`
 * (docs/models-plan.md §3.2 rules 1–2). In the flood finish:
 * `flood_deck_fwd`, `_fwd_s` and `_fwd_p`, three patches 7 m long on the
 * lowest tier ahead of the turret, from x = +42 to +49: one 4.4 m wide on
 * the keel between the barrels, and one 4.6 m wide outboard of each, from
 * 6.2 to 10.8 m off the keel; `flood_deck_mid`, 14 m by 18 m on the middle
 * tier ahead of the top one; `flood_deck_aft`, 5 m by 15 m on the middle
 * tier abaft it; `flood_deck_ledge_s` and `_p`, 57 m by 2 m along the
 * lowest tier's side ledges; and `flood_strip_s` and `_p`, 104 m by 2.4 m
 * along each wall's head. Each is let 0.05 m into the plate under it. In
 * the lamp finish:
 * `flood_lamp_s0..7` and `_p0..7`, a housing 2 m by 1.6 m every 14 m
 * outboard of each strip, let 0.1 m into the wall's head; `citadel_port_s0..4`
 * and `_p0..4`, 2.4 m long and 1.2 m high, 0.5 m proud of the top tier's
 * walls over the middle tier's ledge; `sail_port_s0..3` and `_p0..3`, 2 m
 * long and 3.6 m apart, 0.5 m proud of the sail's walls and 0.35 m under
 * its cap, which is flush with the wall so that their tops show; and
 * `bow_lamp` on the bow's
 * crown at x = +66.6, on the keel, inboard of the two muzzle collars. In the vent finish:
 * `engine_vent_0..5`, six gratings 2.2 m by 2.6 m standing 0.9 m off the
 * stern's crown, port to starboard, 1.5 m inside its lip. Every port is
 * boxed out of a wall's straight run, the top tier's from x = −46 to −10
 * and the sail's from −28 to −14, where its fore corners' chamfer begins:
 * the citadel's end ports keep 0.8 m and 2.8 m of wall past them, and the
 * sail's 0.6 m each. The script refuses a port with under 0.2 m. The
 * export's audit counts 1,230.8 m² facing up, 1,117.5 of flood, 74.5 of
 * lamp and 38.8 of vent, no lamp hidden and none floating. Nothing stands
 * over a lamp: the forward patches lie 0.3 m outside each barrel's plan at
 * its breech, where it is widest. The bake read raw E 167.15 and
 * calibrated it to 66.78 against a target of 66.79, a gain of ×0.398.
 * Under way the same lamps burn brighter, which is the conn view's live
 * SIG and not a second model.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs bulwark` read the baked
 * map on 10 December 2026: mirror 1.00; fill 0.73; no waist; its nearest
 * plan a Consortium hull, and no Consortium kind over 0.85. Two columns
 * read something the Consortium has no band on. Forked reach, 2 %: the
 * 3 m of teeth, which the measure reads as runs off the keel with a tooth
 * on it. Limbs, one a side: each wall, since the measure strips the stays
 * as parts thinner than 3 % of the length and is left with the wall
 * standing off the body. Both bands are the Directorate's, and begin at
 * 10 % and at three a side. The fill figure is the water's: 0.73 is 0.08
 * over the band's floor, so nothing here may widen the plan's rectangle,
 * and the plates on the walls' faces are why the walls are drawn 0.15 m
 * inside the beam. The figures against other hulls are not quoted here:
 * they move when those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The turret's ring and drum
 * are fourteen, the shrouds' rings ten; the barrels, the collars, the
 * stacks and their bands, the hubs and the hatches are six. PANELS: the
 * median unlit part reads 1.0 m from above, over 262 parts.
 *
 * TRIM (#1005) and OCCLUSION (#1111). This was the first hull laid out on
 * a trim sheet and the first to carry a baked occlusion map, and it keeps
 * both: `exportGlb`'s `trim` takes the Klaxon's plate (factions/bathyarch.mjs
 * `TRIM`) and lays every part's UV0 in metres, 4,388 faces flat and 596
 * unrolled, 216 vertices split, the four claddings tagged and no lamp;
 * `occlusion` then bakes 512² on uv1, 2,277 charts filling 63 % of the
 * atlas at 1.28 texels a metre, 64 rays to 37.5 m. The figures
 * docs/art-direction.md records for #1005 and #1111 are the old file's,
 * dated there.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **A box 18 m deep, its crown flat 0.6 of the beam.** The block gives
 *   the plan. The section is `chinedHull`'s own with a wider flat than the
 *   navy's default, since a citadel stands on it.
 * - **The wall stands 12 m tall, its head 4 m under the crown.** A wall as
 *   high as the crown would close the hull in from the beam, and the conn
 *   camera would see a box; under the crown, the hull's shoulder and the
 *   citadel stand over it.
 * - **The wall is 5.85 m of slab and 0.15 m of plate.** The owner's 6 m
 *   wall, 8 m of water and 68 m beam are held together by counting the
 *   patch plates in the wall. A plate proud of a 34 m face would widen the
 *   plan's rectangle, as the Freighter's hinge rails did.
 * - **A stay is one box 3 m square, level, on the vertical flank.** A
 *   member under 4 m is under 2 px at the chart's floor; a 3 m stay is a
 *   tick there, and five ticks a side are the rank the block names. No
 *   brace or knee runs with one, so nothing else is in the water.
 * - **Every frame abreast a wall is under a stay.** The law's 4 m is
 *   measured off the frames, and a frame between stays would take 0.3 m
 *   of the water's width for no reader.
 * - **The plough is a belt round the bow's waist carried 3 m ahead of the
 *   hull's face**, and the hazard band lies on the ledge that leaves,
 *   where the chart and the conn camera both see it. The old file's band
 *   lay on a plough driven out past a slab.
 * - **The lowest tier is wider than the crown's flat.** A tier inside the
 *   flat leaves a strip of flat crown either side of it, which reads as a
 *   deck with a house on it. Let into the shoulders, the citadel rises
 *   straight from the hull's slope.
 * - **Grey, black, grey.** The old file's values, kept: the middle tier is
 *   the older armour, never replated.
 * - **The turret stands on the lowest tier ahead of the middle one**, and
 *   its barrels end inside the hull's bow face. The old file's stood on
 *   the second tier, and its muzzle collars ended flush with its barrels.
 * - **The sail replaces the bridge citadel**, and the citadel's ports are
 *   the top tier's and the sail's. Ten of the old fourteen ports were on
 *   the house's flanks and four across its bridge.
 * - **The sail's cap is flush with its wall.** A cap proud of the wall
 *   stands over the ports under it, and a port's top is all of it the
 *   chart sees. The Derrick's, the Gantry's and the Freighter's sails carry
 *   their ports under a flush cap too.
 * - **The forward flood is three patches.** "Floodlit tier tops" names no
 *   plan. One plate under the barrels lit 45 m² the chart never saw, so
 *   the patch is cut to what shows between and outboard of them.
 * - **The stacks stand on the top tier abaft the sail, inside its beam.**
 *   The old file's stood on the second tier, a pair either side of the
 *   keel abaft its citadel.
 * - **The screws hang under the hull abaft a skeg, and their rings from
 *   the keel flat.** The block's stern is the hull's own face, so nothing
 *   stands abaft it. The old file's three tunnels and its rudder stood
 *   off its transom.
 * - **The gratings stand on the stern's crown and lean with it**, 20°
 *   from level. The old file's stood in a transom.
 * - **Value.** The shell is black, the oldest plate; oxide is the bow, the
 *   stern, the frames, the stays, the teeth, the turret's ring and the
 *   skeg; grey, the newest, is the walls, the plough, the lowest and the
 *   top tier, the sail and the guns. From above the two walls and the
 *   lowest tier are three grey bars on black.
 * - **Not carried:** the old file's slab, its flank plates 2.2 m thick
 *   with their seam, the ballast blisters, the keel skids, the pipe runs
 *   and their two risers, the three prop tunnels, the bridge citadel and
 *   its visor, and the sixty-four rivets numbered by their place in the
 *   file. "No blister, no pipe, no tank under the turn of the hull" is the
 *   block's.
 *
 * Every part comes from `factions/bathyarch.mjs`. #2030 added no builder
 * for this hull: `armourTiers` is `armouredSlab` with its slab taken out,
 * the stays are `deckKnees` laid level and the walls `flankSlabs` stood
 * clear of the flank. `rudder`, which this file was the last caller of,
 * went with it. Coordinate tables below are laid out as tables on
 * purpose; `tools/**\/*.mjs` is outside the repo's Prettier scope
 * (package.json) precisely so they can be.
 */
import { THREE, bothSides, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the teeth's tips at +75, the stern's face at −75. */
const L = 150;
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
root.name = 'consortium_bulwark';

// The stays' stations, which the frames are set out from: a stay foots on a
// frame, so between stays the water is measured off bare flank.
const STAYS = [-59, -33, -7, 19, 45];

// One box pressure hull, a slab, its four chines chamfered: 40 m in beam
// and 18 m deep, its crown flat 0.6 of the beam. The forward 13 m is drawn
// in to a bow face 24 m wide, which the plough stands ahead of; the after
// 6 m to a stern face 30 m wide, a quarter of the beam drawn in. Six frames
// in older plate: one under each stay and one at the forward end of the
// parallel body.
const HALF = [20, 9];
// Each end keeps the section's own aspect, so every facet of it is flat:
// kit.mjs `sweep` cuts a twisted quad on one diagonal, port and starboard
// unalike (the Tender's header).
const ASPECT = HALF[1] / HALF[0];
const PLOUGH = { ahead: 3, bevel: 0.6 };
const TOOTH = { length: 3, sink: 0.8 };
const HEAD = { length: 13, half: [12, 12 * ASPECT] };
const TAIL = { length: 6, half: [15, 15 * ASPECT] };
const FACE = BOW - TOOTH.length - PLOUGH.ahead;
const HULL = { x: [STERN + TAIL.length, FACE - HEAD.length] };
const FRAME = { x: [...STAYS, 54.4], w: 0.9, proud: 0.3 };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  ...HULL,
  half: HALF,
  flat: 0.6,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;

// "A blunt ram bow drawn in to a plough plate with five teeth that stand
// inside the bow's own width": the plough is one chamfered casting round
// the bow's waist, its rim 0.3 m outside the hull's own taper and carried
// 3 m ahead of the bow's face; the teeth stand out of its face and the
// hazard band lies on its top ahead of the hull, let 0.1 m into it.
const TAPER = (HALF[0] - HEAD.half[0]) / HEAD.length;
const rim = (x) => HALF[0] - (x - HULL.x[1]) * TAPER + 0.3;
const PLATE = { x: [HULL.x[1] + 3, FACE + PLOUGH.ahead - PLOUGH.bevel], y: -0.6, depth: 4.8 };
const PLATE_TOP = PLATE.y + PLATE.depth / 2 + PLOUGH.bevel;
const TEETH = [-8, -4, 0, 4, 8];
const BAND = { x: FACE + 1.2, l: 1.4, w: 19, h: 0.3, sink: 0.1 };
bathyarch.ramBow(root, { grey, rust, amber }, {
  plough: {
    outline: [
      [PLATE.x[1], rim(PLATE.x[1])], [PLATE.x[0], rim(PLATE.x[0])],
      [PLATE.x[0], -rim(PLATE.x[0])], [PLATE.x[1], -rim(PLATE.x[1])],
    ],
    depth: PLATE.depth, bevel: PLOUGH.bevel, y: PLATE.y,
  },
  teeth: { x: BOW - (TOOTH.length + TOOTH.sink) / 2, y: PLATE.y, z: TEETH, size: [TOOTH.length + TOOTH.sink, 4, 2.5] },
  band: { at: [BAND.x, PLATE_TOP - BAND.sink + BAND.h / 2, 0], size: [BAND.l, BAND.h, BAND.w] },
});
if (Math.max(...TEETH) + 1.25 >= rim(PLATE.x[1])) throw new Error('bulwark: a tooth stands outside the plough');
if (BAND.x - BAND.l / 2 <= FACE || BAND.x + BAND.l / 2 >= PLATE.x[1] || BAND.w / 2 >= rim(BAND.x + BAND.l / 2))
  throw new Error("bulwark: the bow band does not lie on the plough's top ahead of the hull");
if (rim(PLATE.x[0]) + 2 * PLOUGH.bevel >= FLANK) throw new Error("bulwark: the plough stands outside the hull's beam");

// THE SKIRT (the header): one wall of plate standing off each flank, open
// water between it and the hull from end to end, and five box stays a side
// across the water, each from inside the flank on a frame to inside the
// wall. The law's 4 m is measured off the frames; between stays the water
// is measured off bare flank, and where a flank plate stands, off the plate.
const PATCH = 0.15;
const SKIRT = { x: [-66, 52], z: [28, 34], y: [-7, 5], chamfer: 2 };
const STAY = { t: 3, y: -1, sink: 0.4 };
const wall = bathyarch.flankSlabs(root, grey, {
  name: 'skirt_wall',
  x: SKIRT.x,
  z: [SKIRT.z[0], SKIRT.z[1] - PATCH],
  y: SKIRT.y,
  chamfer: { fore: SKIRT.chamfer, aft: SKIRT.chamfer },
  beside: RING,
});
const WATER = SKIRT.z[0] - FLANK;
const THICK = SKIRT.z[1] - SKIRT.z[0];
if (wall.clear + PATCH < 4) throw new Error(`bulwark: the skirt stands ${wall.clear + PATCH} m clear of the frames`);
if (SKIRT.z[0] - RING < 4) throw new Error(`bulwark: ${SKIRT.z[0] - RING} m of water off the frames, under the law's 4`);
if (WATER <= THICK) throw new Error(`bulwark: ${WATER} m of water is no wider than the wall is thick, ${THICK}`);
if (STAYS.some((x) => !FRAME.x.includes(x))) throw new Error('bulwark: a stay foots on no frame');
if (STAYS[0] - STAY.t / 2 <= SKIRT.x[0] || STAYS[STAYS.length - 1] + STAY.t / 2 >= SKIRT.x[1])
  throw new Error('bulwark: an end stay closes the end of the water');
if (STAY.y + STAY.t / 2 > hull.sheer || STAY.y - STAY.t / 2 < -hull.sheer) throw new Error('bulwark: a stay does not land on the vertical flank');
if (STAY.y + STAY.t / 2 >= SKIRT.y[1] || STAY.y - STAY.t / 2 <= SKIRT.y[0]) throw new Error("bulwark: a stay does not land on the wall's inboard face");
bathyarch.deckKnees(root, rust, {
  name: 'skirt_stay',
  x: STAYS,
  foot: { y: STAY.y, z: FLANK - STAY.sink },
  head: { y: STAY.y, z: SKIRT.z[0] + STAY.sink },
  t: STAY.t,
});

// The wall's own plate, "patchworked older-under-newer on its outboard
// face": four plates a side, no two alike port and starboard, each 0.15 m
// proud of a wall drawn 0.15 m inside the beam, so the beam is the plates'.
// On its head two patches and a rivet row down the inboard edge.
const SKIRT_PLATES = {
  s: [['rust', [24, 7], [-46, -0.6]], ['black', [15, 5], [-14, 1.4]], ['rust', [19, 8.4], [14, -1.2]], ['black', [12, 6], [40, 0.4]]],
  p: [['black', [17, 6.4], [-50, 0.6]], ['rust', [21, 8], [-22, -1.4]], ['black', [14, 5.4], [8, 1.2]], ['rust', [22, 7.4], [36, -0.8]]],
};
const HEAD_PATCHES = {
  s: [['rust', [5, 1.4], [-61, 32.9]], ['black', [5, 1.4], [47.5, 32.9]]],
  p: [['black', [4.4, 1.4], [-60.7, 32.9]], ['rust', [4, 1.4], [47, 32.9]]],
};
const HEAD_RIVETS = Array.from({ length: 20 }, (_, i) => -64 + i * 6);
bothSides((side, sgn) => {
  const on = `skirt_wall_${side}`;
  bathyarch.beamPlates(root, { rust, black }, {
    on,
    t: PATCH,
    plates: SKIRT_PLATES[side].map(([finish, size, at], i) => [`skirt_plate_${side}${i}`, finish, size, at, sgn]),
  });
  bathyarch.deckPlates(root, { rust, black }, {
    on,
    t: 0.25,
    plates: HEAD_PATCHES[side].map(([finish, size, [x, z]], i) => [`skirt_patch_${side}${i}`, finish, size, [x, sgn * z]]),
  });
  bathyarch.deckRivets(root, black, { on, name: 'skirt_rivet', size: [0.7, 0.4, 0.7], rows: [{ tag: side, z: sgn * 28.7, stations: HEAD_RIVETS }] });
});

// THE CITADEL (the header): three armour tiers stepped up the crown, each
// narrower and shorter than the one under it and the lowest narrower than
// the hull. A plan each, bow first down the starboard side and back up the
// port. The lowest is 2 m wider than the crown's flat a side, so its foot
// is let into the shoulders and no flat shows beside it. New plate, the
// hull's own black, new plate: the middle tier is the older armour showing.
const TIER = { foot: CROWN - 1.6, tops: [CROWN + 2.5, CROWN + 5, CROWN + 7.5], sink: 0.3 };
const tier = (fore, aft, half, c) => [
  [fore, half - c], [fore - c, half], [aft + c, half], [aft, half - c],
  [aft, -(half - c)], [aft + c, -half], [fore - c, -half], [fore, -(half - c)],
];
const T1 = { x: [-64, 51], half: 14, chamfer: 4 };
const T2 = { x: [-56, 11], half: 10.5, chamfer: 3 };
const T3 = { x: [-48, -8], half: 7, chamfer: 2 };
const feet = [TIER.foot, TIER.tops[0] - TIER.sink, TIER.tops[1] - TIER.sink];
bathyarch.armourTiers(root, { black, grey }, {
  tiers: [T1, T2, T3].map((t, i) => ({
    outline: tier(t.x[1], t.x[0], t.half, t.chamfer),
    depth: TIER.tops[i] - feet[i],
    y: (TIER.tops[i] + feet[i]) / 2,
    ...(i === 1 ? { mat: 'black' } : {}),
  })),
});
if (T1.half >= FLANK || T2.half >= T1.half || T3.half >= T2.half) throw new Error('bulwark: a tier is no narrower than what it stands on');
const [TOP1, TOP2, TOP3] = TIER.tops;

// "One enormous twin turret forward on the lowest tier (an 800 m gun)": a
// 23 m ring let into the tier, the drum drawn in from 10.5 m to 9.6 m, the
// face plate proud of it, and two 27 m barrels 8.4 m apart tapering to the
// muzzle, each collar 0.3 m past its barrel's mouth, inside the bow's face.
const TURRET = { x: 29, ring: 11.5, drum: 10.5 };
const RING_TOP = TOP1 - 0.3 + 1.8;
const DRUM_TOP = RING_TOP - 0.2 + 6;
const BORE = RING_TOP + 3.2;
const BARREL = { x: 52.5, z: 4.2, length: 27, r: 1.7 };
bathyarch.twinTurret(root, { black, grey, rust, amber }, {
  x: TURRET.x,
  ring: { r: TURRET.ring, h: 1.8, y: RING_TOP - 0.9 },
  drum: { r: TURRET.drum, rTop: 9.6, h: 6, y: DRUM_TOP - 3 },
  face: { at: [TURRET.x + TURRET.drum + 0.5 - 3.75, BORE, 0], size: [7.5, 5, 17] },
  hatch: { at: [TURRET.x - 2, DRUM_TOP + 0.15, 0], size: [3.6, 0.5, 4.4] },
  barrel: { ...BARREL, y: BORE, rMuzzle: 1.3, muzzle: { x: 64.6, length: 3.4, r: 1.8 } },
  cut,
});

// "A sail aft out of the top tier with four stacks abaft it": the sail's
// foot let into the tier, a plane a side inside the tier's beam; the stacks
// in two pairs abreast on the tier's after end, a hazard band round each.
const SAIL = { x: [-28, -12], width: 7 };
const SAIL_CHAMFER = 2;
const SAIL_CAP = 0.6;
const SAIL_TOP = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: TOP3 - 0.2,
  height: 12,
  chamfer: SAIL_CHAMFER,
  cap: { t: SAIL_CAP, over: 0 },
  planes: { x: -20, y: TOP3 + 7, size: [4.5, 0.45, 3.2] },
});
const STACK = { x: [-35, -42], z: 3.5, height: 9, sink: 0.3 };
STACK.x.forEach((x, k) =>
  [-1, 1].forEach((sgn, j) => {
    const i = 2 * k + j;
    bathyarch.stack(root, black, { name: `stack_${i}`, at: [x, TOP3 - STACK.sink + STACK.height / 2, sgn * STACK.z], r: 2.2, rTop: 1.9, height: STACK.height, cut });
    bathyarch.stackBand(root, amber, { name: `stack_band_${i}`, at: [x, TOP3 - STACK.sink + 6.6, sgn * STACK.z], r: 2.35, h: 0.9, cut });
  })
);

// "Three shrouded screws abreast under the stern abaft a heavy skeg, one
// rudder abaft them": the block hangs from the keel flat, the three hubs
// run into its after face, and each ring hangs from the flat, the plate on
// its crown let into the hull's; the builder refuses one that is not. The
// rudder hangs from the stern's underside on the keel, abaft the middle
// screw, and ends 0.8 m inside the stern's face: at 0.1 m it read as flush
// with the face from the stern quarter (#2030's review).
const SCREW = { R: 3.2, tube: 0.4, x: -67.4, z: 7.4 };
const RIM = SCREW.R + SCREW.tube;
const RING_FACETS = cut.round(RIM);
const RING_CROWN = RIM * Math.max(...Array.from({ length: RING_FACETS }, (_, j) => Math.sin((2 * Math.PI * j) / RING_FACETS)));
const SHAFT = -CROWN + 0.05 - RING_CROWN;
const SKEG = { x: [-66, -48], half: 11.4, y: [-CROWN - 7.4, -CROWN + 0.8] };
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: SKEG,
  screws: {
    x: SCREW.x,
    y: SHAFT,
    z: [-SCREW.z, 0, SCREW.z],
    under: { y: -CROWN, half: hull.flat, x: HULL.x },
    shroud: { R: SCREW.R, tube: SCREW.tube },
    hub: { x: [SKEG.x[0] - 3, SKEG.x[0] + 1], r: [0.6, 1.3] },
    blades: { x: SCREW.x - 0.2, count: 3, size: [0.6, 6.2, 0.35] },
  },
  rudders: { x: [STERN + 0.8, -70.2], y: [-CROWN - 7.2, -6.5], z: [0], t: 0.7 },
  cut,
});

// The pressure hull's own plate, in value. On each flank four plates, one
// in each bay between stays, no two alike port and starboard; on each
// shoulder, beside the lowest tier, four plates inboard of a rivet row down
// its outboard edge.
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [16, 5], [-46, 0.4], 1],
    ['flank_plate_s1', 'rust', [12, 4.4], [-21, -0.4], 1],
    ['flank_plate_s2', 'grey', [18, 5.4], [6, 0.2], 1],
    ['flank_plate_s3', 'rust', [14, 4.6], [32, -0.2], 1],
    ['flank_plate_p0', 'rust', [14, 4.8], [-45, -0.3], -1],
    ['flank_plate_p1', 'grey', [18, 5.2], [-20, 0.3], -1],
    ['flank_plate_p2', 'rust', [10, 4.2], [5, -0.5], -1],
    ['flank_plate_p3', 'grey', [16, 5], [33, 0.4], -1],
  ],
});
const SHOULDER_RIVETS = Array.from({ length: 30 }, (_, i) => -64 + i * 4).filter(clearOfFrames);
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_us${i}`, 'grey', [0.8, 0.8], [x, 18.9]]),
    ...SHOULDER_RIVETS.map((x, i) => [`rivet_up${i}`, 'grey', [0.8, 0.8], [x, -18.9]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'grey', [14, 3.2], [-46, 16.3]],
    ['shoulder_plate_s1', 'rust', [9, 3], [-20, 16.4]],
    ['shoulder_plate_s2', 'grey', [11, 3.2], [6, 16.3]],
    ['shoulder_plate_s3', 'rust', [8, 3], [32, 16.4]],
    ['shoulder_plate_p0', 'rust', [10, 3], [-47, -16.4]],
    ['shoulder_plate_p1', 'grey', [12, 3.2], [-19, -16.3]],
    ['shoulder_plate_p2', 'rust', [7, 3], [7, -16.4]],
    ['shoulder_plate_p3', 'grey', [13, 3.2], [31, -16.3]],
  ],
});

// The tiers' own plate: a rivet row down each edge of the lowest and the
// middle tier, a patch on the lowest between the middle tier and the
// turret, and two seams and a patch on the top tier ahead of the sail and
// between the sail and the stacks.
const T1_RIVETS = Array.from({ length: 27 }, (_, i) => -58 + i * 4);
const T2_RIVETS = Array.from({ length: 15 }, (_, i) => -52 + i * 4);
bathyarch.deckRivets(root, black, {
  on: 'armour_tier_1',
  name: 'tier_rivet',
  size: [0.7, 0.4, 0.7],
  rows: [
    { tag: 'as', z: 13.4, stations: T1_RIVETS },
    { tag: 'ap', z: -13.4, stations: T1_RIVETS },
  ],
});
bathyarch.deckRivets(root, grey, {
  on: 'armour_tier_2',
  name: 'tier_rivet',
  size: [0.7, 0.4, 0.7],
  rows: [
    { tag: 'bs', z: 9.9, stations: T2_RIVETS },
    { tag: 'bp', z: -9.9, stations: T2_RIVETS },
  ],
});
bathyarch.deckPlates(root, { rust, black }, {
  on: 'armour_tier_1',
  t: 0.25,
  plates: [
    ['tier_patch_0', 'rust', [4.4, 7], [14.2, -5]],
    ['tier_patch_1', 'black', [3.6, 5], [14, 6.4]],
  ],
});
bathyarch.deckPlates(root, { rust }, { on: 'armour_tier_3', t: 0.25, plates: [['tier_patch_2', 'rust', [2.4, 4], [-46, -1.6]]] });
bathyarch.plateSeams(root, rust, { on: 'armour_tier_3', name: 'tier_seam', stations: [-10, -30.4], length: 12.4, w: 0.4, h: 0.25 });

// The bare crown at each end: a dogged hatch ahead of the lowest tier and
// one abaft it, a hazard stencil on each bow shoulder.
bathyarch.deckHatches(root, { hatch: rust, wheel: grey }, {
  on: 'pressure_hull',
  r: 1.2,
  h: 0.5,
  wheel: { R: 0.7, t: 0.12 },
  hatches: [
    ['crown_hatch_f', [52.6, -5]],
    ['crown_hatch_a', [-66.6, 4]],
  ],
  cut,
});
// Inboard of the fold in the bow cap: at z 8.6 a corner stood 51 mm clear
// of the hull (#2141).
bathyarch.deckPlates(root, { amber }, {
  on: 'pressure_hull_bow',
  t: 0.15,
  plates: [
    ['stencil_bow_s', 'amber', [1.2, 4], [59.5, 8.2]],
    ['stencil_bow_p', 'amber', [1.2, 4], [59.5, -8.2]],
  ],
});

// "Burning bright": the floodlit tier tops — three patches on the lowest
// tier ahead of the turret, one between the barrels and one outboard of
// each, one on the middle tier ahead of the top tier and one abaft it, and
// a strip along each of the lowest tier's side ledges — each let 0.05 m
// into its tier; then the row of floods along the head of each skirt, a
// lit strip and eight lamp housings outboard of it.
//
// The forward patch was one plate 20 m across with the two barrels 2.75 m
// over it, which covered 45 of its 140 m² from the chart (#2030's review).
// It is cut to the three strips the chart saw, each `FWD.clear` outside a
// barrel's plan at the breech, where the barrel is widest; the outboard two
// run 0.8 m further out, so the area in sight is what it was.
const LEDGE = { x: [-50, 7], z: 11.9, w: 2 };
const FWD = { x: [42, 49], out: 10.8, clear: 0.3 };
const FWD_IN = BARREL.z - BARREL.r - FWD.clear;
const FWD_OUT = BARREL.z + BARREL.r + FWD.clear;
if (FWD.x[0] < BARREL.x - BARREL.length / 2 || FWD.x[1] > BARREL.x + BARREL.length / 2)
  throw new Error('bulwark: the forward flood patches run past the barrels, which their gaps are cut for');
// The tier's half-width at the patch's fore end: its full half abaft the
// chamfer, and drawn in a metre a metre on it.
if (FWD.out >= Math.min(T1.half, T1.half - T1.chamfer + (T1.x[1] - FWD.x[1])))
  throw new Error("bulwark: a forward flood patch overhangs the lowest tier's side or fore corner");
const lay = (top) => top + 0.1;
const fwd = (tag, [from, to]) => [tag, [(FWD.x[0] + FWD.x[1]) / 2, lay(TOP1), (from + to) / 2], [FWD.x[1] - FWD.x[0], 0.3, to - from]];
bathyarch.floodDecks(root, flood, {
  patches: [
    fwd('fwd', [-FWD_IN, FWD_IN]),
    fwd('fwd_s', [FWD_OUT, FWD.out]),
    fwd('fwd_p', [-FWD.out, -FWD_OUT]),
    ['mid', [1, lay(TOP2), 0], [14, 0.3, 18]],
    ['aft', [-52, lay(TOP2), 0], [5, 0.3, 15]],
    ['ledge_s', [(LEDGE.x[0] + LEDGE.x[1]) / 2, lay(TOP1), LEDGE.z], [LEDGE.x[1] - LEDGE.x[0], 0.3, LEDGE.w]],
    ['ledge_p', [(LEDGE.x[0] + LEDGE.x[1]) / 2, lay(TOP1), -LEDGE.z], [LEDGE.x[1] - LEDGE.x[0], 0.3, LEDGE.w]],
  ],
});
bathyarch.floodStrips(root, { flood, lampM }, {
  strip: { x: -7, y: lay(SKIRT.y[1]), z: 30.6, size: [104, 0.3, 2.4] },
  lamps: { count: 8, x: -56, pitch: 14, y: SKIRT.y[1] + 0.5, z: 32.7, size: [2, 1.2, 1.6] },
});

// "Lit ports boxed out of the citadel's walls and across the sail": five a
// side out of the top tier's walls, over the middle tier's ledge, and four
// a side out of the sail's under its cap, which is flush with the walls so
// their tops show.
//
// A port is boxed out of a wall's straight run. `beamPlates` seats one by
// its middle, so a port whose end runs past the run onto a chamfered corner
// hangs there with water behind it: the sail's foremost pair did, by 0.4 m
// (#2030's review). `PORT_LAND` is the wall a port keeps past each end.
const PORT_LAND = 0.2;
const onRun = (what, stations, l, [aft, fore]) => {
  for (const x of stations)
    if (x - l / 2 < aft + PORT_LAND || x + l / 2 > fore - PORT_LAND)
      throw new Error(`bulwark: a ${what} port from ${x - l / 2} to ${x + l / 2} runs past the wall's straight run, ${aft} to ${fore}`);
};
const CITADEL_PORTS = [-44, -36.5, -29, -21.5, -14];
const CITADEL_PORT = [2.4, 1.2];
onRun('citadel', CITADEL_PORTS, CITADEL_PORT[0], [T3.x[0] + T3.chamfer, T3.x[1] - T3.chamfer]);
bathyarch.beamPlates(root, { lampM }, {
  on: 'armour_tier_3',
  t: 0.5,
  plates: [
    ...CITADEL_PORTS.map((x, i) => [`citadel_port_s${i}`, 'lampM', CITADEL_PORT, [x, TOP3 - 1.1], 1]),
    ...CITADEL_PORTS.map((x, i) => [`citadel_port_p${i}`, 'lampM', CITADEL_PORT, [x, TOP3 - 1.1], -1]),
  ],
});
// The sail's four stand 3.6 m apart, the rank centred on its straight run,
// which ends where the fore corners' chamfer begins: 0.6 m of wall past
// each end port. Only the fore corners are chamfered.
const SAIL_PORTS = [-26.4, -22.8, -19.2, -15.6];
const SAIL_PORT = [2, 1.2];
onRun('sail', SAIL_PORTS, SAIL_PORT[0], [SAIL.x[0], SAIL.x[1] - SAIL_CHAMFER]);
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...SAIL_PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.95], 1]),
    ...SAIL_PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.95], -1]),
  ],
});

// "Six raised vent gratings lit along the stern's lip and a bow lamp on the
// crown over the plough": the gratings stand on the stern's crown across
// its flat, port to starboard; the lamp on the bow's, between the muzzles.
const VENTS = [-8.25, -4.95, -1.65, 1.65, 4.95, 8.25];
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull_stern',
  lamps: VENTS.map((z, i) => [`engine_vent_${i}`, [2.2, 0.9, 2.6], [-72.4, z]]),
});
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', [1.4, 0.5, 4], [66.6, 0]]] });

// Metre-true as drawn: 150 from the stern's face to the teeth's tips, so the
// scale this returns is 1 and the root carries nothing.
const k = metreTrue(root, L, { drawn: L });
if (Math.abs(k - 1) > 1e-6) throw new Error(`consortium_bulwark: root scale ${k}, expected 1`);

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(turret(_face)?$|barrel_|ram_tooth|skirt_stay)/);
bathyarch.assetNumber(root, '150', {
  deck: { on: 'sail_cap', at: [-20, 0], tall: 6 },
  flanks: { on: 'skirt_wall_±', at: [-5, -4.4], tall: 5.2 },
});

// OCCLUSION (#1111): the first hull baked, the header's OCCLUSION paragraph.
await exportGlb(root, 'bulwark-bathyarch.glb', { trim: bathyarch.TRIM, occlusion: { size: 512 } });
