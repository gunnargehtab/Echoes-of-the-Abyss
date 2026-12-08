/**
 * The Bathyarch Consortium — the Klaxon's shape language.
 *
 * "Boxy, riveted, over-engineered rectangles and cylinders; no curve unless a
 * pressure vessel demanded it. Visibly patchworked repairs, older armour showing
 * through newer plate" (docs/asset-prompts-3d.md, Block 2).
 *
 * The vocabulary is read off the Bulwark and the Tender, whose node names are
 * the parts list:
 *
 *   Bulwark   hull_slab · armour_tier_1..3 · flank_plate_p0..p3 · flank_seam_p
 *   Tender    hull_lower · deck · strake_p/s · ballast_p · ballast_cap_pf/pa
 *             workshop · workshop_roof
 *
 * Where the Order is a spar with wings, the Klaxon is a **slab with plate on
 * it** — a flat-sided box that carries its beam in the body, patched in tiers.
 * That is the one place these two modules disagree by design, and it is why the
 * silhouette rule for one navy is the failure mode for the other.
 *
 * Light is machinery light: louvres, stack throats, deck floods, lit gratings —
 * and it goes on *upward* faces, because the maps are top-down (see kit.mjs).
 */
import {
  THREE,
  clad,
  lamp,
  hex,
  add,
  box,
  cyl,
  torus,
  plate,
  plan,
  louvres,
  loft,
  sweep,
  uvAlike,
  bothSides,
  polar,
  part,
  drawn,
  eulerXYZ,
  group,
  flanks,
  pointLight,
  sidedPost,
  strut,
  seat,
  zLong,
  xLong,
} from '../kit.mjs';
import { facetsFor, orbFacets, pressedOrb } from '../facets.mjs';

/**
 * The Klaxon's palette — every material name the navy's twenty-four models
 * carry, one factory a name and one value a name (docs/asset-prompts-3d.md
 * Block 2b, rule 3). The four tokens of docs/art-direction.md as the
 * Bulwark's own materials carry them, and — where an approved model needed
 * a colour the docs do not name — that model's own hex, exactly (kit.mjs
 * `hex`). The vent is the amber banked down, the flood is it thrown wide
 * open.
 *
 * Until #888 this module held a table per authoring pass — `structureInk`,
 * `scoutInk`, `cruiserInk`, `submersibleInk`, `bargeInk` — each copying its
 * approved export's finishes to the value, which is how `hull_black` came
 * to be carried at 0.25/0.85 on nineteen models and 0.3/0.45 on three.
 * Re-finishing the navy is now one edit here. Where a name was split, the
 * hulls' value won — "the hull value is canonical" (Block 2b, "One name,
 * one value — held since #888") — and the factory's docstring says what it
 * replaced and on which models.
 *
 * A lamp's `intensity` is the glTF emissive strength: how loud the fixture
 * is at rest, each model's own, approved at intake against its SIG band
 * and carried straight into the conn view (rosterModels.ts `recolor`). It
 * is not part of the value — finishes.mjs compares every field but it — so
 * every lamp factory takes it and a script passes its model's own. The
 * default of 1 writes no strength, as the kit's `lamp` does.
 */
export const ink = {
  /*
   * The three claddings, at the hulls' finish. The Sentinel Turret, the
   * Bastion and the Refinery carried the same three hexes a shade more
   * metal and a good deal less rough — 0.3/0.45, 0.3/0.52 and 0.1/0.75, an
   * earlier authoring pass's, kept to the value by their ports (#639,
   * #652) — and #888 brought them onto these. Metalness and roughness
   * survive the recolour where a hue does not, so that was the one split in
   * this navy a player could have seen.
   */
  hullBlack: () => clad('hull_black', hex('#0E1418'), 0.25, 0.85),
  ironGrey: () => clad('iron_grey', hex('#8C8378'), 0.32, 0.72),
  oxideRust: () => clad('oxide_rust', hex('#3D2B1F'), 0.1, 0.95),
  hazardAmber: () => clad('hazard_amber', hex('#F2B233'), 0.15, 0.6),
  // `oxide_rust`'s hex and finish under a name of its own, as the Order's
  // `alloy_white` is `pale_alloy`'s hex: the ground a structure stands on —
  // the Bio-reactor's kelp holdfast mat, the Vent Tap's basalt chimney,
  // lobes and apron — which is kelp and rock and not plate, so the trim
  // sheet leaves it bare (`TRIM` `untagged`, #1107). The anchor feet, the
  // clamp, the valves and the flanges bolted into it stay `oxide_rust` and
  // keep their plate.
  groundRust: () => clad('ground_rust', hex('#3D2B1F'), 0.1, 0.95),
  /**
   * The amber lamp: the token in `emissive` on the kit's near-black base —
   * the navy's plain amber fixture, on twenty-four models, hull or structure:
   * ports, floods, seams, strips, mast and running lights. The Light Scout,
   * the Corvette, the Cruiser, the Harvester and the Foundry carried it
   * amber through and through — the token in `color` as well — at 3.5
   * (#588, #649); #888 brought the base onto this one and left the 3.5, the
   * emissive unmoved.
   *
   * That is the change of the re-finish that shows on the chart as well as
   * the conn view, and it is meant. A base's hue never reaches a pixel; its
   * value does. The chart bakes v = 0.22 + 0.3 · luma (bake.ts), so these
   * parts fell from 0.435 to 0.244 — the Foundry's whole forge floor from
   * the brightest cladding on the hall to near-black — and the conn view's
   * cladding target from 0.160 to 0.069 (rosterModels.ts `recolor`), which
   * shows whenever live SIG dims the lamps towards `GLOW_FACTOR_MIN`. A
   * near-black base is the kit's convention (kit.mjs `lamp`), and here is
   * why it is right: a dimmed lamp reads dark, so the hull still reads as a
   * black shape against black water when running silent — the consistency
   * checklist's fourth row — and the Foundry's bay reads "Dim at rest", as
   * its STRUCTURE block asks. The strength stayed because it is the lit
   * state, and the lit state did not move.
   *
   * `work_lamp` and `port_glow` are this lamp since #891 — the Sentinel
   * Turret's, the Bastion's and the Refinery's fixtures, which carried the
   * token in `color` as well as in `emissive`, at 0.35 and 0.4 rough (#639,
   * #652), one value each and so no split for #888 to see. That base was
   * the brightest colour on all three models, 0.510 linear against
   * `iron_grey`'s 0.232, and the recolour sets a model's register by its
   * brightest material, lamp bases included (rosterModels.ts `recolor`):
   * so the grey rendered at 0.109 on the three where the ceiling is 0.160.
   * The black and the rust sit near the floor and move under a hundredth
   * (0.068 to 0.070, 0.072 to 0.078); the grey is the change, ×1.46, up
   * to the ceiling, where the Submersible — the one hull with no hazard
   * amber on it — already puts its grey. The navy's other twenty models
   * carry `hazard_amber` as cladding, so on them the amber takes the
   * ceiling and the grey sits at 0.109 under it: per-model normalisation,
   * which is the recolour's law and not the ink's to change. What the
   * two names had left once the base is this one is 0.35 rough under an
   * emissive on one of them, which is not a second fixture, so they folded
   * here rather than onto a second near-black. Each file's strengths
   * stand — 2.4 on the work lamps, 1.1 on the ports — which puts this name
   * at two loudnesses inside the Bastion and the Refinery: one fixture at
   * two settings, since strength is not part of a value (Block 2b). On the
   * chart the lamp parts go near-black, as the five shared kinds' did with
   * #888.
   */
  amberLamp: (intensity = 1) =>
    lamp('amber_lamp', hex('#F2B233'), hex('#1A1408'), 0.4, intensity),
  /**
   * The vent: the amber banked down to #B07A1E, on #120E06. The Cruiser's
   * four engine vents carried #F28A1E on an amber-through base, 0.5 rough,
   * at 2.2 (#649); #888 brought them here. The light moved, so the strength
   * moves with it — the Cruiser passes 3.516, which is 2.2 × 0.371479 /
   * 0.232429, the linear luminances of the two emissives — and luminance
   * × strength holds at 0.817, the resting glow the conn view keeps.
   */
  amberVent: (intensity = 1) =>
    lamp('amber_vent', hex('#B07A1E'), hex('#120E06'), 0.4, intensity),
  amberFlood: (intensity = 1) =>
    lamp('amber_flood', hex('#FFD070'), hex('#2A2210'), 0.4, intensity),
  /**
   * The lamp family's *unlit* finish: `amber_lamp`'s base, #1A1408, at the
   * lamp's own metalness and roughness and with no emissive — worn as
   * cladding by a part the block lights only in a later band
   * (docs/models-plan.md §3.2 rule 2): the Furnace's burner nozzles, bow
   * floods, ladder strips and manifold strip, every one of them lit only
   * cutting and built dark. The Derrick's louvres and bridge ports, the
   * Bulwark's transom vents and bow lamp and the Foundry's roof seams and
   * crane floods wore it from #890 to #893 — lamps the audit could not see
   * from above, clad rather than moved; #893 relit every one of them where
   * the chart can see it and named them in their blocks. The Directorate's
   * `biolight_unlit`, the Commune's `bio_vein_unlit` and the Order's
   * `crystal_seam_unlit` are the same rule in the other three navies. One
   * name, one value (asset-prompts-3d.md Block 2b, rule 3); it recolours to
   * near-black under any flag.
   */
  amberLampUnlit: () => clad('amber_lamp_unlit', hex('#1A1408'), 0, 0.4),
  /**
   * The Baffle Barge's acoustic foam (#652): the near-black #1C1F22 of its
   * vanes and pads, nothing the docs name, rougher than anything else in
   * the navy. `baffle-foam` in the export, and under its hyphen until #891
   * folded the rest of the r184 pass's hyphenated set — the Submersible's
   * and the Barge's `hull-black`, `iron-grey` and `oxide-brown` at a
   * heavier finish (0.55/0.82, 0.6/0.7, 0.25/0.95), `amber-running-light`
   * on #1A1206, and the Barge's `hazard-amber-paint` at 0.4 metal — onto
   * the names that share their hex (the running light its emissive; its
   * base is `amber_lamp`'s #1A1408 now), at the hulls' value (Block 2b,
   * "the hull value is canonical"): the two wear `hull_black`, `iron_grey`,
   * `oxide_rust`, `amber_lamp` and `hazard_amber` now, and the running
   * lights burn at the files' 2.6 still. This one shares its hex with
   * nothing, so it kept its value and lost the hyphen.
   */
  baffleFoam: () => clad('baffle_foam', hex('#1C1F22'), 0.1, 0.98),
};

/**
 * The Klaxon's plate, as the trim sheet kit.mjs `exportGlb` lays a hull
 * over (trim.mjs, #1005): "riveted, over-engineered rectangles ... visibly
 * patchworked repairs, older armour showing through newer plate" (Block 2),
 * said in luminance alone. Strakes of 6 m and plates of 12 m: under the
 * Bulwark's own flank plates (`flankPlates`, 22 m at a 26 m pitch, 7 and
 * 9 m deep), so a hung plate reads as several welded ones rather than one
 * seam per part.
 *
 * The joints are drawn for the conn view's ~3 px/m (#1107): a lapped seam
 * 0.25 m wide on both axes, at 0.4 of the plate, under a lit lip as wide,
 * with 0.8 m of weathering beside it, since a joint narrower than a pixel
 * there is mipmapped away; a 0.12 patchwork between plates, each ramped
 * ±5 % along its length, and 5 % of grime in two octaves from 8 m. Its
 * rivets are the lap's own, discs of 0.07 m radius at a 0.6 m pitch 0.45 m
 * in from each strake edge, and read close in only. The hero rivets stay
 * geometry, `rivetRows`' boxes 0.3 to 1 m across (the Bulwark's 0.9 and
 * 1 m), two to seven times the drawn ones. The sheet's mean holds above 0.85
 * (trim.test.mjs), so the register the conn view puts a navy on moves by a
 * seventh. Hue is not here: the sheet multiplies the ink rosterModels.ts
 * recolours from the palette (gate 4). `untagged` keeps the sheet off
 * `baffle_foam`, the Baffle Barge's acoustic vanes and pads (`baffleFoam`),
 * which are foam and not lapped, riveted plate, and off `amber_lamp_unlit`,
 * the lamp family's base worn dark by a part the block lights in a later
 * band (`amberLampUnlit`), as the Order leaves `crystal_seam_unlit` bare and
 * the Commune `bio_vein_unlit`, and off `ground_rust`, the Bio-reactor's
 * kelp holdfast and the Vent Tap's basalt (`groundRust`): ground, kelp and
 * basalt are not plate, and under `oxide_rust`'s name they wore its rivets.
 * All three are laid out and left bare, and the lamps are never tagged
 * (trim.mjs). `name` is the file sheets.mjs draws
 * (packages/frontend/src/assets/trim/bathyarch.png) and the tag a laid-out
 * material carries. The Bulwark was the first hull on it (#1005); since
 * #1107 every Consortium model is laid on it, each script passing this one
 * table.
 */
export const TRIM = {
  name: 'bathyarch',
  size: 512,
  strakeM: 6,
  plateM: 12,
  seamM: 0.25,
  weatherM: 0.8,
  light: 1,
  seam: 0.4,
  lip: 1,
  weather: 0.1,
  tone: 0.12,
  ramp: 0.05,
  grime: 0.05,
  grimeM: 8,
  rivet: 0.7,
  rivetM: 0.07,
  rivetPitchM: 0.6,
  rivetInM: 0.45,
  samples: 4,
  grain: 0.015,
  untagged: ['amber_lamp_unlit', 'baffle_foam', 'ground_rust'],
};

/**
 * The Klaxon's facet rule and panel bands (docs/asset-prompts-3d.md Block 2c,
 * #919; `tools/hull-models/facets.mjs` is the measure). "No curve unless a
 * pressure vessel demanded it" ranks this navy's curves third of four —
 * rounder only than the Order's planes, coarser than a shell and a pod — so
 * its edge is the third rung of the ladder, two and a half metres, and its
 * detail is on its boxes rather than in its curves. At the rim a Consortium
 * drum is a rectangle bent round in a few flat plates, which is what the
 * approved Bulwark shows: its turret ring is sixteen-sided at 12 m of radius
 * and its shrouds twelve at 5 m, and this edge keeps the shrouds, brings the
 * ring to fourteen and its ballast from twelve to ten, and cuts its guns and
 * stacks — ten-sided at 1.7–2.6 m, the finest thing on the hull — to the
 * six-plate drum a small vessel is. Six is the least a drum reads as a drum
 * rather than a box, and the Klaxon's boxes are boxes. Fourteen is the
 * ceiling, ordered with the other three navies' ceilings as the law orders
 * their curves: the even step under the Directorate's fifteen, which is the
 * odd step under the Commune's sixteen, where gate 6 puts the roundest
 * navy's (`pelagia.mjs`). It was sixteen, the turret ring's own count, until
 * the Commune's came down; a fourteen-gon is still a polygon at the rim, the
 * move puts eleven rings off the rule that sixteen kept (the turret ring,
 * the Derrick's barbette ring, the Beacon's four drum hoops, five rims on the
 * Bio-reactor and the Vent-tap), and the shared kinds' pressure vessels,
 * ballast drums and shrouds and the Derrick's deck scuff carry 18 to 28
 * above it, for the pass to bring under
 * (docs/asset-prompts-3d.md Block 2c). Plates go on
 * in pairs, so the step is two: on an even count the crown and the keel are
 * alike — both the middle of a plate at 6, 10, 14, both a seam at 8 and 12 —
 * and the two flanks mirror; on an odd count neither is the middle of
 * anything and the drum reads as leaning, which is the Directorate's
 * language and not this one. The hulls' drums carry even counts and no odd
 * one — 6 to 16 on the Bulwark and the Tender, 18 to 28 on the shared kinds'
 * vessels and the Derrick's scuff; the odd counts are the r184 structure
 * passes' — nine on
 * the Bastion's ballast drums, the Refinery's silos, caps and ballast and the
 * Turret's mount drum, seven on the Refinery's crusher stack — and a few
 * five-sided wheel tubes and cables under 0.2 m of radius. The pass (#919)
 * re-cut every one of them through `cut` below, so those counts are the
 * files' history and the rule's are what the scripts draw. The one section
 * is four, a square: it keeps the wedge noses of the Spark and the shared
 * kinds (kit.mjs `cyl`, "the Klaxon's nose") and five cables on the Gantry,
 * the Bastion and the Slipway, which at 0.3–1 m of radius read the same at
 * four as at six.
 *
 * Panels: from three-quarters of a metre to two. A rivet head reads 0.6–0.8 m
 * from above and a cable or a dog wheel less, and the Klaxon rivets its
 * plates rather than building a hull out of rivets, so a median part under
 * three-quarters of a metre is a hull of fittings and no plate; a plate two
 * metres on a side is the largest a patch is before a seam crosses it.
 * "Riveted, patchworked" is half the unlit parts on a hull being fittings
 * under two metres, and "over-engineered" is the plates over them being
 * small too. A structure's band is the hull's at the chart's ratio of
 * densities, 4 to 1.5 px/m, rounded to the half metre — a judgement that a
 * structure is dressed 2.7× coarser than a hull, since a structure's pads are
 * not a hull's plates (Block 2c says what it rests on). The panel pass
 * (#919) brought the thirteen models outside the bands inside them with
 * the three divisions "Panels" below names — plates of another finish,
 * seams standing proud, fittings bolted on — and never with a coplanar
 * split, which the chart cannot see; `deckPlates`, `plateSeams`,
 * `deckHatches` and `deckPosts` are what it added — all but the Vent
 * Tap's four foot plates, laid by hand on feet that share one name — and
 * each model's header says where.
 */
export const facets = { chordM: 2.5, min: 6, max: 14, step: 2, sections: [4] };
export const panels = { hull: [0.75, 2], structure: [2, 5.5] };

/**
 * The rule as a builder asks it (#919; hadron.mjs `cut` is the same shape):
 * every round part in this module takes its count from here, so re-faceting
 * the navy is the one line above. `m` is metres a drawn unit — 1 for a hull
 * drawn in metres, `L / DRAWN` for a port that builds in its export's units
 * and is scaled on its root — because the rule is a chord in metres and a
 * builder is handed the file's numbers. A radius is always the widest ring's,
 * as the reader takes it (facets.mjs `facetsFor`): a frustum's wider rim, a
 * torus's ring at its major radius plus its tube.
 *
 * `round(radius, arc)` is a cylinder's, a lathe's, a torus's ring or tube;
 * `orb(radius, window)` a sphere's `[round, down]`. Every builder below takes
 * the bound rule as `cut` and defaults to `METRE`, the rule for a script
 * drawn in metres; a script drawn in its export's units passes
 * `bathyarch.cut(L / DRAWN)`. A section is not asked here: four is the
 * square the Klaxon cuts at any size, and a builder that draws one writes
 * the count (`squareWedge`, `jibCrane`'s cable, the kit's gantry cables).
 */
export function cut(m = 1, { press = 1 } = {}) {
  const round = (radius, arc) => facetsFor(facets, radius * m, arc);
  return {
    round,
    // Under a press on the root's y (kit.mjs `holdCrown`, #960) an orb is
    // settled as the file will draw it, through the measure's own reader.
    orb: (radius, window) => pressedOrb(facets, radius * m, window, press),
  };
}
/** The rule for a model drawn in metres, which is every builder's default. */
const METRE = cut();

/**
 * Where a drum's skin is on its crown once it is laid along X by a quarter
 * turn about Z (`onX`, `LAID`, `TO_BOW`): the kit's `cyl` puts its first
 * vertex on +z, so turned that way a vertex reaches the crown only at a
 * count that is a multiple of four, and at six, ten and fourteen the crown
 * is the middle of a plate, an apothem in — which is where a rivet or a
 * saddle that the file placed at `r` has to come down to. A drum turned
 * about X instead (`ATHWART`, `ALONG_KEEL`) carries that +z vertex onto the
 * crown at every count, and this is not for it.
 */
export const crownOnX = (r, n) => (n % 4 === 0 ? r : r * Math.cos(Math.PI / n));

/** A lamp orb at the rule's two counts — the structures' work lamp and the turret's `base_lamp`. */
const lampOrb = (r, rule = METRE) => new THREE.SphereGeometry(r, ...rule.orb(r));

/* --------------------------------------------------------------------------
 * Panels (#919): the fittings the panel pass adds, each seated on the plate
 * under its station (kit.mjs `seat`, `drop`), so a script hands over a
 * station in plan and the plate's own surface settles the height and the
 * lie. The measure counts unlit parts by their plan from above (facets.mjs
 * `panelsOf`), so what moves a model's median is a division that shows —
 * Block 2c: "a seam that reads in value or relief or a fitting that stands
 * proud" — and these are the three the Klaxon has: a plate of another
 * finish laid over the plate under it, "patchworked older-under-newer"; a
 * seam standing proud across a plate, the riveted joint between two plates;
 * and a fitting bolted on — a dogged hatch, a kerb post, a mooring block. A
 * coplanar split of one finish is not one of them and no builder here makes
 * one. A station is `[x, z]` in the root's frame, or a `drawn` placement's
 * `at` for a Z-long port, whose y is ignored; every size is in the script's
 * own units, as `seat` takes them, and every round part asks `cut`. Sizes
 * are in the root's frame too: a plate's `w` lies along x, the keel, and
 * its `d` along z, athwart, before its `yaw`, on a Z-long port as on a
 * model drawn in the kit's own frame — the boxes go in through kit.mjs
 * `add`, never `part`, whose quarter turn is for a primitive an export
 * drew in its own frame, which these are not. A fitting is laid where
 * nothing stands over it and no lamp lies under it: the first is the plan
 * the measure reads, the second the light audit's.
 * ------------------------------------------------------------------------ */

const planOf = (s) => (s.length === 3 ? [s[0], s[2]] : s);

/**
 * Plates of another finish laid flat on the plate under them — `[name,
 * finish, [w, d], station, yaw]` each, `t` thick and proud by all of it, the
 * finish a key of `mats`. The plate is dropped onto `on` straight under its
 * station and lies on the facet it lands on, `w` along x before the yaw.
 */
export function deckPlates(root, mats, { on, t, plates }) {
  for (const [name, finish, [w, d], station, yaw = 0] of plates) {
    // A finish the call did not hand over would go in as three's default —
    // unnamed, white and unlit — which is what two of the pass's plates did
    // for a round, unseen by every reading (#919).
    if (!mats[finish]) throw new Error(`deckPlates: ${name} asks for '${finish}', not among ${Object.keys(mats)}`);
    const [x, z] = planOf(station);
    const { at, rot } = seat(root, on, [x, 0, z], { stand: t / 2, drop: true, yaw });
    add(root, name, box(w, t, d), mats[finish], at, rot);
  }
}

/**
 * Seams standing proud across a plate: a strip `w` wide, `h` high and
 * `length` long at each of `stations` along x, lying athwart with its length
 * on z — the joint between two plates, which is where a riveted hull shows
 * its division — or along x when `along` is set, at `z`. Named
 * `<name>_<i>`, one box shared.
 */
export function plateSeams(root, mat, opts) {
  const { on, name = 'seam', stations, z = 0, length, w, h, along = false } = opts;
  const strip = box(along ? length : w, h, along ? w : length);
  stations.forEach((x, i) => {
    const { at, rot } = seat(root, on, [x, 0, z], { stand: h / 2, drop: true });
    add(root, `${name}_${i}`, strip, mat, at, rot);
  });
}

/**
 * Dogged hatches on a deck — `doggedHatch`'s coaming and wheel at the rule's
 * counts, each dropped onto `on` at its station, `[name, station]` each, all
 * of one `r`, `h` and `wheel: { R, t }`. The coaming stands on Y whatever
 * the facet under it, since a hatch is cut into a deck and not laid on a
 * shell. The wheel is laid on the coaming here, not by the script: its tube
 * is a polygon of the rule's count — six at any size the Klaxon cuts — with
 * a vertex outward in the ring's plane, so its underside is `t · cos(π/n)`
 * below its centre, 0.87 t at six, and a `dy` of `h / 2 + t` floats it by
 * the rest. Every hatch the pass laid had floated so until this took the
 * number over.
 */
export function deckHatches(root, mats, { on, hatches, r, h, wheel, cut: rule = METRE }) {
  const { R, t } = wheel;
  const dy = h / 2 + t * Math.cos(Math.PI / rule.round(t));
  for (const [name, station] of hatches) {
    const [x, z] = planOf(station);
    const { at } = seat(root, on, [x, 0, z], { stand: h / 2, drop: true });
    doggedHatch(root, mats, { name, at, r, h, wheel: { R, t, dy }, cut: rule });
  }
}

/**
 * Posts standing on a slab — kerb bollards, cable-drum stands, the
 * structures' deck furniture: a drum of `r` and `h` at the rule's count at
 * each `[name, station]`, dropped onto `on`, one drum shared.
 */
export function deckPosts(root, mat, { on, posts, r, h, cut: rule = METRE }) {
  const drum = cyl(r, r, h, rule.round(r));
  for (const [name, station] of posts) {
    const [x, z] = planOf(station);
    const { at, rot } = seat(root, on, [x, 0, z], { stand: h / 2, drop: true });
    add(root, name, drum, mat, at, rot);
  }
}

/** The body: a flat-sided slab from a plan outline, with a bow face and transom. */
export function hullSlab(root, { black, grey, amber }, { outline, lengthM, depth, bow, stern }) {
  add(
    root,
    'hull_slab',
    plate(
      outline.map(([x, y]) => [x * lengthM, y * lengthM]),
      depth
    ),
    black,
    [0, -depth / 2, 0]
  );
  add(root, 'bow_plate', box(2.5, depth * 0.8, 22), grey, [bow - 2, 0, 0]);
  add(root, 'rubbing_strake', box(1.2, 1.4, 24.5), amber, [bow - 0.8, 1.5, 0]);
  add(root, 'transom_plate', box(2, depth * 0.85, 30), grey, [stern + 1.3, -0.5, 0]);
}

/**
 * The spans of a run from `x0` to `x1` once each `[a, b]` of `gaps` is cut
 * out of it, in order along x; a gap off the run or already inside another
 * leaves nothing and an empty span is dropped. Exported for its test.
 */
export function seamSpans(x0, x1, gaps) {
  const spans = [];
  let from = x0;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a > from) spans.push([from, Math.min(a, x1)]);
    from = Math.max(from, b);
  }
  if (from < x1) spans.push([from, x1]);
  return spans.filter(([a, b]) => b > a);
}

/**
 * Patchworked flank plate, older under newer, with its seam and rivet rows.
 *
 * The Derrick's flank is the default: 1.2 m plate, the seam a 0.5 × 1.4 m bar
 * at y 2.2 on the plates' own z, and a rivet row per `rivets` entry. The
 * Bulwark's is the same family in a heavier gauge — `plateT` 2.4 and the seam
 * given outright as `{ y, h, t, z }` — and carries no rivets *here*: its
 * sixty-four are `rivetRows` at the tail of the file, where the approved
 * export put them (#587). The seam is centred on x 0 unless `seam.x` says
 * otherwise, and its rivets go with it: every hull before the Furnace had
 * its parallel flank about the origin, and the Furnace's runs from x 30
 * aft, so a seam centred on 0 stood 7 m past its bow corner with nothing
 * behind it (#786 review).
 *
 * `seam.gaps` breaks the run where the flank leaves it: each `[x0, x1]` is
 * left out, and the bar is laid as `flank_seam_<side>0..n`, one box per
 * remaining span, rather than the one `flank_seam_<side>` an unbroken run
 * is. The Derrick's slab swells to a waist 13.2 m proud of its flank from
 * x -12 to 24, and the one bar ran through it, 36 m of its 112 inside the
 * slab (#1433). The rivet rank still takes its pitch from `seamLength`
 * and `seam.x`, the whole run, so a break moves no rivet. A gap that
 * reaches past the run's end clips the bar at the gap's inner edge, which
 * the Derrick puts at its taper corners (#1481), and the rivet pitch is
 * unmoved by that too.
 *
 * A rivet row is fourteen stations along the seam at one height, and each
 * rivet sits on what is behind its station: the outermost of the plates,
 * the seam and `hull_slab` on its beam line (kit `seat` with `beam`), its
 * centre on that face as the files had it on a plate's. A station with
 * none of the three behind it gets no rivet. Before #1369 the whole rank
 * lay on the plates' outer face, and the Derrick's plates back a third of
 * its seam: nineteen of its twenty-eight a side hung up to 1.6 m clear in
 * open water, and four more of the upper row were buried inside the slab's
 * waist. The upper row at y 3.6 is above every plate and the seam, so it
 * seats on the slab the length of the seam, out onto the waist and in on
 * the bow's taper; the lower row at y -3.2 is under the slab, and keeps
 * the five a side the two deeper plates back. Each rivet keeps its station
 * on the pitch: #919 found that seating the fifth upper rivet by the
 * nearest facet slid it 0.6 m along the waist's 20° shoulder, which the
 * beam line does not do.
 */
export function flankPlates(root, { grey, rust }, opts) {
  const { z, plates, plateT = 1.2, seamLength, seam = {}, rivets = [], cut: rule = METRE } = opts;
  // The rule's orb (#919; the files' six by four).
  const rivet = new THREE.SphereGeometry(0.45, ...rule.orb(0.45));
  const {
    x: seamX = 0,
    y: seamY = 2.2,
    h: seamH = 0.5,
    t: seamT = 1.4,
    z: seamZ = z,
    gaps = [],
  } = seam;
  const spans = seamSpans(seamX - seamLength / 2, seamX + seamLength / 2, gaps);
  const slab = root.children.some((p) => p.name === 'hull_slab') ? ['hull_slab'] : [];
  bothSides((side, sgn) => {
    plates.forEach(([x, len, h, y, old], i) =>
      add(root, `flank_plate_${side}${i}`, box(len, h, plateT), old ? rust : grey, [x, y, sgn * z])
    );
    const seams = spans.map(([x0, x1], i) => {
      const name = gaps.length ? `flank_seam_${side}${i}` : `flank_seam_${side}`;
      add(root, name, box(x1 - x0, seamH, seamT), rust, [(x0 + x1) / 2, seamY, sgn * seamZ]);
      return name;
    });
    const backing = [...slab, ...plates.map((_, i) => `flank_plate_${side}${i}`), ...seams];
    for (const [tag, y] of rivets) {
      for (let i = 0; i < 14; i++) {
        const x = seamX - seamLength / 2 + 4 + ((seamLength - 8) * i) / 13;
        const hit = seat(root, backing, [x, y, sgn * (z + 0.6)], { beam: sgn, optional: true });
        if (hit) add(root, `rivet_${side}${tag}_${i}`, rivet, grey, hit.at);
      }
    }
  });
}

/** Ballast blisters low on the hull, and the keel under them. */
export function ballastAndKeel(root, { black, rust }, { z, x, length, r, keel, cut: rule = METRE }) {
  bothSides((side, sgn) =>
    add(
      root,
      `ballast_${side}`,
      cyl(r, r, length, rule.round(r)),
      black,
      [x, -4.5, sgn * z],
      [0, 0, Math.PI / 2]
    )
  );
  add(root, 'keel', box(keel.length, 1.5, 2), rust, [keel.x, keel.y, 0]);
}

/** Twin prop tunnels in the transom: a shroud ring and a hub each side. */
export function propTunnels(root, { grey, rust }, { x, z, r, cut: rule = METRE }) {
  bothSides((side, sgn) => {
    add(
      root,
      `prop_shroud_${side}`,
      cyl(r, r, 3.6, rule.round(r)),
      rust,
      [x, -1.5, sgn * z],
      [0, 0, Math.PI / 2]
    );
    add(
      root,
      `prop_hub_${side}`,
      cyl(r * 0.29, r * 0.29, 4, rule.round(r * 0.29)),
      grey,
      [x, -1.5, sgn * z],
      [0, 0, Math.PI / 2]
    );
  });
}

/**
 * A riveted machinery house: louvred sides, a lit roof grating, and a stack
 * lit at the throat.
 *
 * The louvred side is a raked hood: a well of hull black leaning from its
 * foot line — the deck, unless `foot` is given — up to the wall
 * (`louvre_well_s/p`), and `louvres.count` blades
 * stepped down its face, each `blade[1]` wide and `blade[0]` thick running
 * the house's length, canted up `tilt` radians — its outer edge the high
 * one — with its inner edge in the well. Blade `i` stands at `y + i ·
 * pitch` and `(count − 1 − i) · step` further outboard than the top one,
 * whose centre is `z`; the well's top face is the line through the blades'
 * inner edges, slope `pitch / step`, from where it meets its foot line
 * (`foot`, the deck `deck` unless given) to where it meets the wall, and
 * the well is `well.t` thick under that face. Standing on the deck, its
 * ends are buried in the slab and the house whatever the thickness; its
 * underside is buried only if `well.t` reaches the corner where the deck
 * meets the wall, which lies under the face's midpoint — 1.73 m on the
 * Derrick's deck — so a 1 m well left a hollow of triangular section open
 * at both ends under the whole hood (#893 round 3), and the builder throws
 * on a thickness that would leave that hollow. Hung — a `foot` over the
 * deck, which the Derrick's has been since #933 raised its hoods back
 * under the eave #907 lifted the house past — the foot's end face is the
 * hood's underside, a plane square to the face sloping back in to the
 * wall, and the well must be thick enough for that face to reach the wall,
 * `(A_z − beam / 2) / n_z` (2.93 m on the Derrick), or the same wedge
 * stands open between the well's back and the wall below the foot; the
 * builder throws on that too. Only the wall end then takes the extra
 * length that sinks an end into what it meets. The form is
 * `exhaustLouvres` below — slats over a well of hull black — stood against
 * a wall rather than laid on a deck, and the well is what makes it a
 * louvred side rather than a slat screen in the air (#893 round 2). A
 * vertical louvre panel shows nothing from above, and the Derrick's slats
 * were five bars flat on the wall under the roof's eave from #531 to
 * #890, which clad them; stepped, every blade shows its `step` of plan
 * width past the one over it and the top one what stands past the eave,
 * and since the step is the whole of what shows, the chart reads the hood
 * as one lit band down each flank, `(count − 1) · step` plus the top
 * blade's reach past the eave wide — 2.4 m on the Derrick. The gratings
 * on the roof are the rest of the light.
 */
export function machineryHouse(root, { black, grey, rust, amber, vent, flood }, opts) {
  const { x, y, length, height, beam, louvres, gratings = 6, stack, cut: rule = METRE } = opts;
  add(root, 'machinery_house', box(length, height, beam), black, [x, y, 0]);
  add(root, 'house_roof', box(length + 1, 1, beam + 1), grey, [x, y + height / 2 + 0.3, 0]);
  for (let i = 0; i < gratings; i++)
    add(root, `roof_grating_${i}`, box(1.6, 0.4, beam * 0.77), vent, [
      x - length * 0.39 + (length * 0.77 * i) / (gratings - 1),
      y + height / 2 + 1,
      0,
    ]);
  const { count = 5, y: ly, pitch, z: lz, step, tilt, blade, deck, foot = deck, well } = louvres;
  const [bt, bw] = blade;
  // The well, in section (z out, y up) on the starboard side. Blade 0 is the
  // lowest and outermost; its inner edge and the slope give the face's line,
  // cut at the foot line (A) and the wall (B). The box is centred half its
  // thickness under the face's midpoint along the outward-up normal `n`,
  // and turned about X so its local +y lies on `n`; a twentieth of a metre
  // of extra length sinks the wall end into the wall, and the foot end past
  // the deck when the hood stands on it.
  const ez = lz + (count - 1) * step - (bw / 2) * Math.cos(tilt);
  const ey = ly - (bw / 2) * Math.sin(tilt);
  const slope = pitch / step;
  const A = [ez + (ey - foot) / slope, foot];
  const B = [beam / 2, ey + slope * (ez - beam / 2)];
  const run = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const n = [(B[1] - A[1]) / run, (A[0] - B[0]) / run];
  const hung = foot > deck;
  // On the deck: the deck/wall corner's depth under the face, which the well
  // must be at least as thick as or its underside stands clear of both, a
  // hollow the conn view sees end-on. Hung: the thickness at which the
  // foot's end face, square to the face, reaches the wall (docstring).
  const hollow = (beam / 2 - A[0]) * n[0] + (deck - A[1]) * n[1];
  const closes = (A[0] - beam / 2) / n[0];
  if (!hung && well.t < -hollow)
    throw new Error(
      `machineryHouse: well.t ${well.t} leaves a hollow under the hood; the deck/wall ` +
        `corner lies ${(-hollow).toFixed(2)} m under the face`
    );
  if (hung && well.t < closes)
    throw new Error(
      `machineryHouse: well.t ${well.t} leaves the hung hood's foot clear of the wall; its ` +
        `end face reaches the wall at ${closes.toFixed(2)} m`
    );
  const ext = hung ? [0, 0.05] : [0.05, 0.05];
  const d = [(B[0] - A[0]) / run, (B[1] - A[1]) / run];
  const along = (ext[1] - ext[0]) / 2;
  const C = [
    (A[0] + B[0]) / 2 - (n[0] * well.t) / 2 + d[0] * along,
    (A[1] + B[1]) / 2 - (n[1] * well.t) / 2 + d[1] * along,
  ];
  const rake = Math.atan2(n[0], n[1]);
  // Canting a blade about X drops its +z edge, so starboard (+z) takes the
  // negative angle and port the positive one: the outer edge rises on both.
  // The well's rake goes the other way for the same reason.
  bothSides((side, sgn) => {
    add(
      root,
      `louvre_well_${side}`,
      box(length * 0.73, well.t, run + ext[0] + ext[1]),
      black,
      [x, C[1], sgn * C[0]],
      [sgn * rake, 0, 0]
    );
    for (let i = 0; i < count; i++)
      add(
        root,
        `louvre_${side}${i}`,
        box(length * 0.73, bt, bw),
        vent,
        [x, ly + i * pitch, sgn * (lz + (count - 1 - i) * step)],
        [-sgn * tilt, 0, 0]
      );
  });
  if (stack) {
    // The Derrick's stack: 2.8 m at the foot, so the rule gives it eight
    // and its band and throat, under 2.75 m, six — a band narrower-cut than
    // the drum it rings, which the chord rule does at every step (#919).
    add(root, 'stack', cyl(2.4, 2.8, 12, rule.round(2.8)), rust, [stack.x, stack.y, stack.z]);
    add(root, 'stack_band', cyl(2.7, 2.7, 1.2, rule.round(2.7)), amber, [stack.x, stack.y + 4, stack.z]);
    add(root, 'stack_throat', cyl(2.6, 2.3, 2.0, rule.round(2.6)), flood, [stack.x, stack.y + 6.8, stack.z]);
  }
}

/**
 * An open riveted lattice frame carried out over both beams, braced in X, with
 * work floods along the top beams. The Klaxon's answer to "it does not hide".
 */
export function lattice(root, { grey, rust, flood }, { fwd, aft, z, deck, height, floods = 3 }) {
  const top = deck + height;
  const legs = [
    [aft, z],
    [fwd, z],
    [aft, -z],
    [fwd, -z],
  ];
  legs.forEach(([x, lz], i) => {
    add(root, `frame_leg_${i}`, box(1.6, height, 1.6), grey, [x, deck + height / 2, lz]);
    add(root, `frame_foot_${i}`, box(4, 1, 4), rust, [x, deck + 0.5, lz * 0.7]);
  });
  bothSides((side, sgn) => {
    add(root, `frame_beam_${side}`, box(fwd - aft, 1.4, 1.4), grey, [
      (fwd + aft) / 2,
      top,
      sgn * z,
    ]);
    // On the beam: the beam's top face is 0.7 over `top`, and the flood's
    // underside meets it. The first cut had them a quarter of a metre over
    // it, which is a flood in the water (#894).
    for (let i = 0; i < floods; i++)
      add(root, `work_flood_${side}${i}`, box(4.5, 0.5, 2.2), flood, [
        aft + 2 + ((fwd - aft - 4) * i) / (floods - 1),
        top + 0.95,
        sgn * z,
      ]);
  });
  add(root, 'frame_cross_fwd', box(1.4, 1.4, z * 2), grey, [fwd, top, 0]);
  add(root, 'frame_cross_aft', box(1.4, 1.4, z * 2), grey, [aft, top, 0]);
  return { top, fwd, aft, z, deck };
}

/** An open barbette and a short thick gun — no shield, this navy does not hide. */
export function barbette(root, { black, grey, rust, amber }, opts) {
  const { x, deck, r, barrel, cut: rule = METRE } = opts;
  add(root, 'barbette_ring', cyl(r, r * 1.07, 2.2, rule.round(r * 1.07)), amber, [x, deck + 0.9, 0]);
  add(root, 'barbette', cyl(r * 0.74, r * 0.74, 3.2, rule.round(r * 0.74)), grey, [x, deck + 2.1, 0]);
  add(root, 'gun_cradle', box(7, 3, 6), black, [x + 2, deck + 4.1, 0]);
  add(
    root,
    'barrel',
    cyl(1.6, 1.9, barrel.length, rule.round(1.9)),
    grey,
    [barrel.x, deck + 4.7, 0],
    [0, 0, Math.PI / 2]
  );
  add(
    root,
    'muzzle',
    cyl(2.2, 2.2, 1.6, rule.round(2.2)),
    rust,
    [barrel.x + barrel.length / 2 + 0.7, deck + 4.7, 0],
    [0, 0, Math.PI / 2]
  );
  add(root, 'deck_scuff', cyl(r * 1.36, r * 1.36, 0.3, rule.round(r * 1.36)), rust, [x, deck + 0.2, 0]);
}

/**
 * Deck floods, facing up — the light gate 3 actually measures. `deck` is the
 * face they stand a tenth above, and it has to be the slab's *top*: the
 * Derrick passed its mid-slab datum from #531 until #890 and its six floods
 * sat inside `hull_slab`, which is the case `lightAudit` was written on.
 */
export function deckFloods(root, lampMat, { deck, spots }) {
  spots.forEach(([x, z], i) =>
    add(root, `deck_flood_${i}`, box(7, 0.6, 2.6), lampMat, [x, deck + 0.4, z])
  );
}

/* --------------------------------------------------------------------------
 * The Bulwark's and the Tender's own families (#587). The builders above
 * were read off those two hulls and written down; these were built *against*
 * them, part for part, and every one takes the approved model's numbers as
 * parameters rather than carrying them as defaults, so the Freighter, the
 * Caisson and the Baffle Barge can call the same vocabulary with their own.
 *
 * Positions are `at: [x, y, z]` in metres and boxes are `size: [x, y, z]`;
 * anything built a side takes scalar `x, y, z` and mirrors z. Facet counts
 * were the two hulls' own until #919 — a pressure vessel or a prop shroud a
 * twelve-facet drum, a stack or a gun ten, a pipe eight, a fall six — and
 * are the rule's at each part's radius now (`cut`).
 * ------------------------------------------------------------------------ */

/**
 * The armoured body: the slab, then the tiers stepped up it (the Bulwark's
 * `hull_slab · armour_tier_1..3`). Each is a plan outline in absolute
 * metres, cut `depth` thick and centred on `y` (kit.mjs `plan`). The slab's
 * rim carries a chamfer, `bevel`, so the caps sit at the outline and the
 * waist a bevel proud of it; the tiers are square-edged. A tier is new
 * `grey` plate unless it names `'black'` — the hull's own, showing through
 * where an older tier was never replated.
 */
export function armouredSlab(root, mats, { slab, tiers }) {
  add(root, 'hull_slab', plan(slab.outline, slab.depth, slab.bevel ?? 0), mats.black, [
    0,
    slab.y,
    0,
  ]);
  tiers.forEach((t, i) =>
    add(root, `armour_tier_${i + 1}`, plan(t.outline, t.depth), mats[t.mat ?? 'grey'], [0, t.y, 0])
  );
}

/**
 * The ram: a plough plate driven out past the slab — a chamfered plan like
 * the slab, so it reads as one casting rather than a box on a box — a rank
 * of teeth across its face and the hazard band painted behind them (the
 * Bulwark's `ram_plate · ram_tooth_0..4 · bow_band`).
 */
export function ramBow(root, { grey, rust, amber }, { plough, teeth, band }) {
  add(root, 'ram_plate', plan(plough.outline, plough.depth, plough.bevel ?? 0), grey, [
    0,
    plough.y,
    0,
  ]);
  teeth.z.forEach((z, i) =>
    add(root, `ram_tooth_${i}`, box(...teeth.size), rust, [teeth.x, teeth.y, z])
  );
  add(root, 'bow_band', box(...band.size), amber, band.at);
}

/**
 * The forward twin turret: the ring it trains on, the drum drawn in toward
 * its top, the face plate and the hatch, then a barrel and its muzzle collar
 * a side, starboard first (the Bulwark's `turret_ring … muzzle_p`). The barrels
 * lie along +X and taper from `r` at the breech to `rMuzzle` at the mouth —
 * a cylinder's top lands on −X once it is rolled onto its side, so the
 * breech radius is the geometry's `rTop`.
 */
export function twinTurret(root, { black, grey, rust, amber }, opts) {
  const { x, ring, drum, face, hatch, barrel, cut: rule = METRE } = opts;
  add(root, 'turret_ring', cyl(ring.r, ring.r, ring.h, rule.round(ring.r)), rust, [x, ring.y, 0]);
  add(
    root,
    'turret',
    cyl(drum.rTop, drum.r, drum.h, rule.round(Math.max(drum.r, drum.rTop))),
    black,
    [x, drum.y, 0]
  );
  add(root, 'turret_face', box(...face.size), grey, face.at);
  add(root, 'turret_hatch', box(...hatch.size), amber, hatch.at);
  bothSides((side, sgn) => {
    add(
      root,
      `barrel_${side}`,
      cyl(barrel.r, barrel.rMuzzle, barrel.length, rule.round(Math.max(barrel.r, barrel.rMuzzle))),
      grey,
      [barrel.x, barrel.y, sgn * barrel.z],
      [0, 0, Math.PI / 2]
    );
    add(
      root,
      `muzzle_${side}`,
      cyl(barrel.muzzle.r, barrel.muzzle.r, barrel.muzzle.length, rule.round(barrel.muzzle.r)),
      rust,
      [barrel.muzzle.x, barrel.y, sgn * barrel.z],
      [0, 0, Math.PI / 2]
    );
  });
}

/**
 * The bridge citadel aft: the block, the top it carries, the visor plate on
 * its forward face, a rank of lit ports along each flank, and the bridge
 * ports across the top's forward face (the Bulwark's `citadel …
 * bridge_port_3`). The ports are lamps on vertical faces, which the top-down
 * bake barely sees — they are the citadel's resting light, not its floods.
 */
export function citadel(root, { black, grey, rust, lampM }, opts) {
  const { block, top, visor, ports, bridgePorts } = opts;
  add(root, 'citadel', box(...block.size), black, block.at);
  add(root, 'citadel_top', box(...top.size), grey, top.at);
  add(root, 'citadel_visor', box(...visor.size), rust, visor.at);
  bothSides((side, sgn) => {
    for (let i = 0; i < ports.count; i++)
      add(root, `citadel_port_${side}${i}`, box(...ports.size), lampM, [
        ports.x + i * ports.pitch,
        ports.y,
        sgn * ports.z,
      ]);
  });
  bridgePorts.z.forEach((z, i) =>
    add(root, `bridge_port_${i}`, box(...bridgePorts.size), lampM, [bridgePorts.x, bridgePorts.y, z])
  );
}

/**
 * A stack — a drum standing on Y, drawn in toward the top, the rule's count
 * at its foot — and, separately, the hazard band ringed round it. Separate
 * because the two hulls order them differently (the Bulwark each band after
 * its stack, the Tender both stacks and then both bands) and name them
 * differently (`stack_band_0` against `stack_a_band`); the hull script
 * spells both. A band a step wider than its stack can cut a step finer —
 * the Bulwark's 2.8 m bands are eight on 2.6 m stacks of six — which is
 * the chord rule read at two radii, and the way the Klaxon's plate steps.
 */
export function stack(root, mat, { name, at, r, rTop, height, cut: rule = METRE }) {
  add(root, name, cyl(rTop, r, height, rule.round(Math.max(r, rTop))), mat, at);
}

export function stackBand(root, mat, { name, at, r, h, cut: rule = METRE }) {
  add(root, name, cyl(r, r, h, rule.round(r)), mat, at);
}

/**
 * A rank of engine vents across the transom: boxes in `vent`, numbered
 * (`engine_vent_0..n`). Given `at`, a list of an export's own positions, it
 * lays them there through kit.mjs `drawn` and not in a rank (#649); no
 * caller passes one since #2029 redrew the Cruiser, whose four vents are
 * `seatedLamps` on its shoulders now. `vent` is the hull's vent lamp: the
 * Bulwark's six stand in the transom with their tops a metre
 * proud of the after deck, where the chart can see them — they sat buried
 * in the slab until #890 clad them, and #893 raised and relit them.
 */
export function engineVents(root, vent, { x, y, z, size, at }) {
  if (at) {
    at.forEach((p, i) => part(root, `engine_vent_${i}`, box(...size), vent, drawn(p)));
    return;
  }
  z.forEach((vz, i) => add(root, `engine_vent_${i}`, box(...size), vent, [x, y, vz]));
}

/**
 * Floodlit deck: flat lamps laid on the armour tiers (`flood_deck_<tag>`) —
 * the Bulwark's resting light, the loudest in the roster, and every square
 * metre of it on an upward face where gate 3 can count it.
 */
export function floodDecks(root, flood, { patches }) {
  for (const [tag, at, size] of patches) add(root, `flood_deck_${tag}`, box(...size), flood, at);
}

/**
 * The rows of floods along both deck edges: a lit strip the length of the
 * deck and a rank of lamp housings outboard of it, the starboard strip and
 * its lamps before port's (`flood_strip_s · flood_lamp_s0..7 · …`).
 */
export function floodStrips(root, { flood, lampM }, { strip, lamps, after }) {
  // `lamps.on` names, by index, a housing dropped onto the part named at
  // its station rather than laid at the rank's height (kit.mjs `seat`):
  // the Bulwark's last housing a side stands past its strip's end, 0.23 m
  // over the armour tier the strip lies on, where the other seven sit into
  // the strip (#907). The rank's numbers are the file's; only the housing
  // named comes down.
  const on = lamps.on ?? {};
  bothSides((side, sgn) => {
    add(root, `flood_strip_${side}`, box(...strip.size), flood, [strip.x, strip.y, sgn * strip.z]);
    for (let i = 0; i < lamps.count; i++) {
      const at = [lamps.x + i * lamps.pitch, lamps.y, sgn * lamps.z];
      const rest = on[i] && seat(root, on[i], at, { stand: lamps.size[1] / 2, drop: true });
      add(root, `flood_lamp_${side}${i}`, box(...lamps.size), lampM, rest ? rest.at : at, rest ? rest.rot : [0, 0, 0]);
    }
  });
  // `after` is a third strip, across the deck's after edge
  // (`flood_strip_a`), written last: the Caisson's, whose caisson ends in a
  // shoulder two thirds of the way aft, so its edge has three sides and the
  // third is the one the step is read by (#1956).
  if (after) add(root, 'flood_strip_a', box(...after.size), flood, after.at);
}

/**
 * Ballast blisters low on both flanks — a twelve-facet drum along X a side
 * — with what the hull hangs on each: end caps (the Tender's
 * `ballast_cap_pf/pa`, fore then aft), a keel skid under it and a pipe run
 * above it (the Bulwark's `keel_skid_p · pipe_p`). Written as a whole
 * starboard group then a whole port group — +z first, which is how both
 * approved files order them; the names turned round with #642.
 * `ballastAndKeel` above is the Derrick's lighter pair with one
 * keel on the centreline; this exists because neither of these hulls has
 * that keel.
 */
export function ballastBlisters(root, { grey, rust }, opts) {
  const { x, y, z, r, length, caps, skid, pipe, straps, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  // The drum's count, and its caps' with it: a cap is a frustum of the
  // drum's radius at its wide end, so the rule reads both at `r`.
  const sides = rule.round(r);
  bothSides((side, sgn) => {
    add(root, `ballast_${side}`, cyl(r, r, length, sides), grey, [x, y, sgn * z], onX);
    // The caps are nose cones, not drums: each tapers from the blister's radius
    // to `caps.tipR` away from the hull, so the fore cap's small end faces +X
    // and the aft cap's -X. A drum has the same bounds and the same triangle
    // count as the frustum, which is how the first port shipped one past
    // every gate (#587 review, F1); diff.mjs now compares surface area too.
    if (caps) {
      const tipR = caps.tipR ?? r;
      for (const [end, cx, rTop, rBottom] of [
        ['f', caps.fore, r, tipR],
        ['a', caps.aft, tipR, r],
      ])
        add(
          root,
          `ballast_cap_${side}${end}`,
          cyl(rTop, rBottom, caps.length, sides),
          rust,
          [cx, y, sgn * z],
          onX
        );
    }
    // Straps: a flat hoop round the blister at each of `straps.x`, in the
    // older plate, cut at the drum's own count so its plates lie on the
    // drum's (`ballast_strap_<side>0..n`). The Caisson's, whose blisters
    // hang under its skirt and are read from the beam, where a 47 m drum
    // with nothing round it is one grey bar (#1956).
    if (straps)
      straps.x.forEach((sx, i) =>
        add(root, `ballast_strap_${side}${i}`, cyl(straps.r, straps.r, straps.width, sides), rust, [sx, y, sgn * z], onX)
      );
    if (skid) add(root, `keel_skid_${side}`, box(...skid.size), rust, [skid.x, skid.y, sgn * skid.z]);
    if (pipe)
      add(
        root,
        `pipe_${side}`,
        cyl(pipe.r, pipe.r, pipe.length, rule.round(pipe.r)),
        rust,
        [pipe.x, pipe.y, sgn * pipe.z],
        onX
      );
  });
}

/** A riser: a pipe standing on Y at the rule's count, named by the caller (`pipe_riser_a`, `pump_riser`). */
export function riser(root, rust, { name, at, r, h, cut: rule = METRE }) {
  add(root, name, cyl(r, r, h, rule.round(r)), rust, at);
}

/**
 * One prop tunnel in the transom: a shroud ring on X with the hub through
 * it, each at the rule's count, and — where the hull shows its screw — blade
 * plates on the hub a half-turn apart between them, and the engine vent
 * beside it. Named by the caller: the Tender has one a side
 * (`prop_shroud_p`), the Bulwark a rank of three (`prop_shroud_0..2`).
 * `propTunnels` above is the Derrick's pair in one call; this is the single
 * tunnel the other two hulls compose.
 */
export function propTunnel(root, { grey, black, vent }, opts) {
  const { name, at, r, length, hub, blades, vent: ev, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  add(root, `prop_shroud_${name}`, cyl(r, r, length, rule.round(r)), grey, at, onX);
  // `hub.x` sets the hub at a station of its own along the keel, for a
  // shaft that runs on forward of its ring to what turns it: the Caisson's,
  // into the drive leg in the notch (#1956). A station and not an offset,
  // so a script can make the hub's after end a number a float holds
  // exactly. Unset, the hub is centred in the shroud as every other
  // hull's is.
  const hubAt = hub.x === undefined ? at : [hub.x, at[1], at[2]];
  add(root, `prop_hub_${name}`, cyl(hub.r, hub.r, hub.length, rule.round(hub.r)), black, hubAt, onX);
  if (blades)
    for (let i = 0; i < blades.count; i++)
      add(
        root,
        `prop_blade_${name}${i}`,
        box(...blades.size),
        grey,
        [at[0] + blades.dx, at[1], at[2]],
        [(i * Math.PI) / blades.count, 0, 0]
      );
  if (ev) add(root, `engine_vent_${name}`, box(...ev.size), vent, ev.at);
}

/** The rudder: one plate on the centreline astern of the screws. */
export function rudder(root, grey, { at, size }) {
  add(root, 'rudder', box(...size), grey, at);
}

/**
 * A row of rivet heads along each flank — `count` of them spread over
 * `[from, to]` at mid-cell, starboard row then port row, each a box.
 *
 * Numbered by their index in the file, not from zero: the approved exports
 * named each rivet by the running part count, so the Bulwark's run
 * `rivet_96 … rivet_159` and the Tender's `rivet_72 … rivet_99`, and
 * check.mjs holds those names. `numberFrom` is that count and defaults to
 * the root's own child count, which is exactly what the approved files did.
 */
export function rivetRows(root, mat, opts) {
  const { from, to, count, y, z, size, numberFrom = root.children.length } = opts;
  let n = numberFrom;
  bothSides((side, sgn) => {
    for (let i = 0; i < count; i++) {
      const x = from + ((to - from) * (i + 0.5)) / count;
      add(root, `rivet_${n++}`, box(...size), mat, [x, y, sgn * z]);
    }
  });
}

/**
 * One rank of rivets, on one side only: `rivetRows` above for a face that
 * has no twin — the outer eave of a Slipway hall carries one rank and the
 * inner eave none (#652). Same pitch rule, same numbering: from
 * `numberFrom`, the root's own child count unless said, which is how the
 * approved Slipway numbers each hall's rank from 39 — the count of parts
 * already in that hall — in both halls alike.
 */
export function rivetRow(root, mat, opts) {
  const { from, to, count, y, z, size, numberFrom = root.children.length } = opts;
  for (let i = 0; i < count; i++)
    add(root, `rivet_${numberFrom + i}`, box(...size), mat, [
      from + ((to - from) * (i + 0.5)) / count,
      y,
      z,
    ]);
}

/**
 * The bow stencil, painted flat on the foredeck, and the bow lamp —
 * separate, because the two hulls write them in opposite orders. Every
 * hull's bow lamp stands on the foredeck where the chart can see it; the
 * Bulwark's sat inside the bow under the plough until #890 clad it, and
 * #893 lifted it onto the deck over the plough and relit it.
 */
export function bowStencil(root, amber, { at, size }) {
  add(root, 'stencil_bow', box(...size), amber, at);
}

export function bowLamp(root, lampM, { at, size }) {
  add(root, 'bow_lamp', box(...size), lampM, at);
}

/**
 * The Tender's body (`hull_lower · deck · strake_p/s`): a chamfered plan
 * with the stern notched between the prop tunnels, the deck plate laid on
 * it a metre or two inside its rim, and a rubbing strake along each flank.
 * `hullSlab` above is the Derrick's — square-edged, with a bow plate and a
 * transom of its own — and this is the working box hull the prompt
 * describes, which has neither.
 */
export function boxHull(root, { black, grey, rust }, { hull, deck, strakes }) {
  add(root, 'hull_lower', plan(hull.outline, hull.depth, hull.bevel ?? 0), black, [0, hull.y, 0]);
  add(root, 'deck', plan(deck.outline, deck.depth), grey, [0, deck.y, 0]);
  bothSides((side, sgn) =>
    add(root, `strake_${side}`, box(...strakes.size), rust, [strakes.x, strakes.y, sgn * strakes.z])
  );
}

/**
 * The riveted workshop deckhouse amidships (`workshop … roof_skylight`): the
 * house, its roof and ridge, one patch of repair a side — older plate to
 * starboard and newer to port, and not the same size, because the Klaxon
 * repairs what broke rather than what would match — the hazard band under
 * the eaves, a rank of lit ports a side, and the skylight in the roof. The
 * ports are boxes, `ports.size` deep: the Tender's stand 0.6 m proud of the
 * hazard band's eave so their top faces reach the top-down bake, where the
 * approved export's 0.4 m panels sat under it (#890). `machineryHouse` above
 * is the Derrick's louvred engine house; a workshop carries a workshop's
 * fittings.
 */
export function workshop(root, { black, grey, rust, amber, lampM, vent }, opts) {
  const { house, roof, ridge, patches, band, ports, skylight } = opts;
  add(root, 'workshop', box(...house.size), black, house.at);
  add(root, 'workshop_roof', box(...roof.size), grey, roof.at);
  add(root, 'workshop_ridge', box(...ridge.size), rust, ridge.at);
  for (const side of ['s', 'p']) {
    const patch = patches[side];
    add(root, `workshop_patch_${side}`, box(...patch.size), patch.old ? rust : grey, patch.at);
  }
  add(root, 'hazard_band', box(...band.size), amber, band.at);
  bothSides((side, sgn) => {
    for (let i = 0; i < ports.count; i++)
      add(root, `port_${side}${i}`, box(...ports.size), lampM, [
        ports.x + i * ports.pitch,
        ports.y,
        sgn * ports.z,
      ]);
  });
  add(root, 'roof_skylight', box(...skylight.size), vent, skylight.at);
}

/**
 * The open work deck forward (`work_deck · weld_bay_p/s · hull_plate_in_repair`):
 * a plate laid on the deck, a lit welding bay each side of the centreline,
 * and the job in hand between them — the light that is the Tender's +12
 * while welding, and the whole of its glow forward.
 */
export function workDeck(root, { black, flood, rust }, { deck, bays, job }) {
  add(root, 'work_deck', box(...deck.size), black, deck.at);
  bothSides((side, sgn) =>
    add(root, `weld_bay_${side}`, box(...bays.size), flood, [bays.x, bays.y, sgn * bays.z])
  );
  add(root, 'hull_plate_in_repair', box(...job.size), rust, job.at);
}

/**
 * A derrick a side over the work deck (`derrick_mast_s … derrick_floodlamp_s`,
 * then port): a tapered mast standing on the deck with a hazard-amber
 * head, the boom — a tube tapering to its tip — swung up `pitch` and in
 * `yaw` toward the centreline, the fall hanging plumb to its hook, and a
 * flood lamp on the head looking down at the work. The Caisson and the
 * Baffle Barge are the same navy's lifting gear.
 *
 * The boom is placed by its centre under Euler (0, ±yaw, pitch − π/2): laid
 * along +X, raised, then swung inboard — the approved rig's own frame, which
 * is why its facets land where they do. The tip is the geometry's top.
 */
export function derrickRig(root, { grey, amber, black, lampM }, opts) {
  const { mast, head, boom, fall, hook, lamp: flood, cut: rule = METRE } = opts;
  bothSides((side, sgn) => {
    add(root, `derrick_mast_${side}`, cyl(mast.rTop, mast.r, mast.height, rule.round(mast.r)), grey, [
      mast.x,
      mast.y,
      sgn * mast.z,
    ]);
    add(root, `derrick_head_${side}`, box(...head.size), amber, [mast.x, head.y, sgn * mast.z]);
    add(
      root,
      `derrick_boom_${side}`,
      cyl(boom.rTip, boom.r, boom.length, rule.round(boom.r)),
      grey,
      [boom.x, boom.y, sgn * boom.z],
      [0, sgn * boom.yaw, boom.pitch - Math.PI / 2]
    );
    add(root, `derrick_cable_${side}`, cyl(fall.r, fall.r, fall.length, rule.round(fall.r)), black, [
      fall.x,
      fall.y,
      sgn * fall.z,
    ]);
    add(root, `derrick_hook_${side}`, box(...hook.size), amber, [fall.x, hook.y, sgn * fall.z]);
    add(root, `derrick_floodlamp_${side}`, box(...flood.size), lampM, [
      flood.x,
      flood.y,
      sgn * flood.z,
    ]);
  });
}

/**
 * The spare-plate rack: plates stacked on the deck, each narrower than the
 * one under it, older plate between newer (`spare_plate_0..n`), each given
 * as `[y, size, old]`.
 */
export function spareRack(root, { grey, rust }, { x, z, plates }) {
  plates.forEach(([y, size, old], i) =>
    add(root, `spare_plate_${i}`, box(...size), old ? rust : grey, [x, y, z])
  );
}

/**
 * Gas bottles in a rank on the deck: cylinders at the rule's count `pitch`
 * apart (`gas_bottle_0..n`). `tag` names the rank when a hull carries more
 * than one (`gas_bottle_s0..`), and `band` — `{ mat, r, h, dy }` — rings
 * each bottle with a reinforcement band `dy` above its centre, written
 * after its bottle (`gas_band_s0`), which is what "banded gas cylinders"
 * (UNIT — Furnace) are. The Tender passes neither.
 */
export function gasBottles(root, amber, opts) {
  const { x, y, z, count, pitch, r, h, tag = '', band, cut: rule = METRE } = opts;
  for (let i = 0; i < count; i++) {
    add(root, `gas_bottle_${tag}${i}`, cyl(r, r, h, rule.round(r)), amber, [x + i * pitch, y, z]);
    if (band)
      add(root, `gas_band_${tag}${i}`, cyl(band.r, band.r, band.h, rule.round(band.r)), band.mat, [
        x + i * pitch,
        y + band.dy,
        z,
      ]);
  }
}

/** A pipe run along each side of the deck (`pipe_run_p/s`): a tube on X at the rule's count. */
export function pipeRuns(root, rust, { x, y, z, r, length, cut: rule = METRE }) {
  const sides = rule.round(r);
  bothSides((side, sgn) =>
    add(root, `pipe_run_${side}`, cyl(r, r, length, sides), rust, [x, y, sgn * z], [0, 0, Math.PI / 2])
  );
}

/** The pump house and the riser standing out of it (`pump_house · pump_riser`). */
export function pumpHouse(root, { grey, rust }, { house, riser: up, cut: rule = METRE }) {
  add(root, 'pump_house', box(...house.size), grey, house.at);
  riser(root, rust, { name: 'pump_riser', ...up, cut: rule });
}

/* --------------------------------------------------------------------------
 * The Freighter's own (#783, off #540 Phase 4): the parts of "the armoured
 * hold" that neither the Bulwark nor the Tender had a word for — hold doors
 * along the flank, crane gantries at hull scale, a skeg with the screws in
 * it — plus a plated bow and a cargo hatch, written the way the family
 * above is written: every number the hull's, none a default. Nothing here
 * is a lamp except the door seams, and those are the whole of what the
 * block lights at rest (docs/asset-prompts-3d.md, UNIT — Freighter).
 * ------------------------------------------------------------------------ */

/**
 * The plated bow: the plate across the bow face and the hazard band over
 * it (`bow_plate · bow_band`). The Derrick's `hullSlab` above writes the
 * same two parts at the Derrick's own sizes (its band named
 * `rubbing_strake`); a box hull with a bluff bow takes its own.
 */
export function bowPlate(root, { grey, amber }, { plate, band }) {
  add(root, 'bow_plate', box(...plate.size), grey, plate.at);
  add(root, 'bow_band', box(...band.size), amber, band.at);
}

/**
 * Hold doors along the flank, a side at a time (starboard first, as every
 * `bothSides` family here is written): each door a plate standing proud of
 * the flank in newer grey or older rust (`[x, length, old]`), a hazard
 * stripe painted across its face, the hinge rail along its bottom edge with
 * its knuckles, dogging wheels on the face — a rim and a hub each — and the
 * lit seams: one along the top edge, lying on the deck edge where the
 * straight-down bake can count it, and one up each end, standing the door's
 * own depth proud so its top shows from above (`hold_door_s0 ·
 * door_stripe_s0 · hinge_rail_s0 · hinge_knuckle_s0_0.. · dog_wheel_s0_0 ·
 * dog_hub_s0_0 .. · door_seam_s0_top · door_seam_s0_f · door_seam_s0_a ·
 * hold_door_s1 …`).
 *
 * The door is hinged at the bottom — it drops as a ramp, which is what six
 * berths of hull drive off — so the three edges that open are the three
 * that leak light, and the hinge edge carries the rail and no lamp. A
 * hinge rail and its knuckles are the one kind of part here that stands
 * outside the door's plan; the seam bars stand inside it, in x, beyond the
 * door's ends.
 */
export function holdDoors(root, { grey, rust, amber, lampM }, opts) {
  const { doors, height, y, z, t, stripe, hinge, wheels, seams, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  const onZ = [Math.PI / 2, 0, 0];
  const wheel = torus(wheels.r, wheels.rim, rule.round(wheels.rim), rule.round(wheels.r + wheels.rim));
  bothSides((side, sgn) => {
    doors.forEach(([x, length, old], i) => {
      const tag = `${side}${i}`;
      add(root, `hold_door_${tag}`, box(length, height, t), old ? rust : grey, [x, y, sgn * z]);
      add(root, `door_stripe_${tag}`, box(length - stripe.inset, stripe.h, stripe.t), amber, [
        x,
        stripe.y,
        sgn * stripe.z,
      ]);
      add(root, `hinge_rail_${tag}`, cyl(hinge.r, hinge.r, length, rule.round(hinge.r)), rust, [x, hinge.y, sgn * hinge.z], onX);
      hinge.knuckles.forEach((dx, k) =>
        add(
          root,
          `hinge_knuckle_${tag}_${k}`,
          cyl(hinge.knuckle.r, hinge.knuckle.r, hinge.knuckle.length, rule.round(hinge.knuckle.r)),
          grey,
          [x + dx, hinge.y, sgn * hinge.z],
          onX
        )
      );
      wheels.at.forEach((dx, k) => {
        add(root, `dog_wheel_${tag}_${k}`, wheel, grey, [x + dx, wheels.y, sgn * wheels.z]);
        add(
          root,
          `dog_hub_${tag}_${k}`,
          cyl(wheels.hub.r, wheels.hub.r, wheels.hub.length, rule.round(wheels.hub.r)),
          rust,
          [x + dx, wheels.y, sgn * wheels.hub.z],
          onZ
        );
      });
      add(root, `door_seam_${tag}_top`, box(length, seams.top.h, seams.top.w), lampM, [
        x,
        seams.top.y,
        sgn * seams.top.z,
      ]);
      for (const [end, s] of [
        ['f', 1],
        ['a', -1],
      ])
        add(
          root,
          `door_seam_${tag}_${end}`,
          box(seams.jamb.w, seams.jamb.h, seams.jamb.t),
          lampM,
          [x + s * (length / 2 + seams.jamb.w / 2), seams.jamb.y, sgn * seams.jamb.z]
        );
    });
  });
}

/**
 * The skeg: a heavy block under the stern (`skeg`) and a rank of prop
 * tunnels through its after face, port to starboard, named `0..n` as the
 * Bulwark's three are (`propTunnel` above, shroud and hub each).
 */
export function skeg(root, { rust, grey, black }, { block, tunnels }) {
  add(root, 'skeg', box(...block.size), rust, block.at);
  tunnels.z.forEach((z, i) =>
    propTunnel(root, { grey, black }, {
      name: `${i}`,
      at: [tunnels.x, tunnels.y, z],
      r: tunnels.r,
      length: tunnels.length,
      hub: tunnels.hub,
    })
  );
}

/**
 * Crane gantries over a deck at hull scale: a rail a side along the deck
 * edges, then each gantry — a leg a side standing on the deck, the beam
 * across them, the trolley under the beam run out to its own side, the
 * fall hanging plumb from it and the hook on the end (`crane_rail_s · _p ·
 * gantry_0_leg_s · _p · gantry_0_beam · gantry_0_trolley · gantry_0_cable ·
 * gantry_0_hook · gantry_1_…`). A gantry is `[x, trolleyZ]`. The Derrick's
 * `lattice` is the same navy's frame carried out *over* both beams; a
 * gantry stays inside the hull's, so the plan outline is still the slab's.
 */
export function deckGantries(root, { grey, rust, black }, opts) {
  const { rails, gantries, legs, beam, trolley, cable, hook, cut: rule = METRE } = opts;
  bothSides((side, sgn) =>
    add(root, `crane_rail_${side}`, box(...rails.size), rust, [rails.x, rails.y, sgn * rails.z])
  );
  gantries.forEach(([x, tz], i) => {
    bothSides((side, sgn) =>
      add(root, `gantry_${i}_leg_${side}`, box(...legs.size), grey, [x, legs.y, sgn * legs.z])
    );
    add(root, `gantry_${i}_beam`, box(...beam.size), grey, [x, beam.y, 0]);
    add(root, `gantry_${i}_trolley`, box(...trolley.size), black, [x, trolley.y, tz]);
    add(root, `gantry_${i}_cable`, cyl(cable.r, cable.r, cable.length, rule.round(cable.r)), black, [x, cable.y, tz]);
    add(root, `gantry_${i}_hook`, box(...hook.size), rust, [x, hook.y, tz]);
  });
}

/**
 * A cargo hatch in the deck: the coaming in older plate and the cover
 * plate on it (`hatch_coaming · hatch_cover`) — what the gantries lift
 * through.
 */
export function cargoHatch(root, { grey, rust }, { coaming, cover }) {
  add(root, 'hatch_coaming', box(...coaming.size), rust, coaming.at);
  add(root, 'hatch_cover', box(...cover.size), grey, cover.at);
}

/* --------------------------------------------------------------------------
 * The Beacon (#784, off #540 Phase 4): the picket that shouts. What the
 * Freighter's family above has no call for — the transducer drum lying
 * across the beam in its bolted cradle, and the dogged hatch the drum's
 * crown and the foredeck share. Built, not ported: the numbers are the
 * hull script's and nothing here transcribes a binary.
 * ------------------------------------------------------------------------ */

/**
 * Athwartships: a drum born on Y laid across the beam by a quarter turn
 * about X, top to starboard. `ALONG_KEEL` below is the same turn on a
 * Z-long export's node; this is the kit's own frame, and the beam is Z.
 */
const ATHWART = [Math.PI / 2, 0, 0];

/**
 * A dogged hatch: a round coaming standing on Y at the rule's count, and the
 * dogging wheel lying flat on it — a torus turned onto the horizontal,
 * `wheel.dy` above the coaming's centre. Named `<name>` and `<name>_wheel`.
 * The hold doors above carry their wheels on a vertical face
 * (`holdDoors`); a hatch is dogged from above, where the top-down maps see
 * the wheel as a ring.
 */
export function doggedHatch(root, { hatch: hatchMat, wheel: wheelMat }, opts) {
  const { name, at, r, h, wheel, cut: rule = METRE } = opts;
  add(root, name, cyl(r, r, h, rule.round(r)), hatchMat, at);
  add(
    root,
    `${name}_wheel`,
    torus(wheel.R, wheel.t, rule.round(wheel.t), rule.round(wheel.R + wheel.t)),
    wheelMat,
    [at[0], at[1] + wheel.dy, at[2]],
    ATHWART
  );
}

/**
 * The transducer drum, athwartships amidships in its bolted cradle — the
 * Beacon's whole argument, "a banded cylinder wider than the hull and proud
 * of both flanks, hoop flanges, a dogged inspection hatch, a stub lamp mast
 * over it" (docs/asset-prompts-3d.md, UNIT — Beacon).
 *
 * In the file's order: the cradle first — the bed plate on the deck, a
 * chock fore and aft of the drum, and the hex bolts along each chock's
 * outboard foot (`drum_bed · drum_chock_f · cradle_bolt_f0..n ·
 * drum_chock_a · cradle_bolt_a0..n`) — then the drum, then a starboard
 * group and a port group each of the dished head (a frustum drawn in to
 * `heads.tipR`, its small end outboard), the hoop flanges at `hoops.z`
 * and the one lit hoop at `hoopLamps.z` (`transducer_drum · drum_head_s ·
 * drum_hoop_s0..n · hoop_lamp_s · drum_head_p …`), then the hatch on the
 * crown with its wheel, and the mast standing on the crown with the lamp
 * on its head (`drum_hatch · drum_hatch_wheel · drum_mast · mast_lamp`).
 *
 * The heads are a dished pressure head, not a flat end: `outlines.mjs`
 * cuts the widest thing at every station, and a frustum gives the plan
 * bump the chamfered corners the hand-drawn outline drew, where a flat end
 * would give it square ones. The lit hoop is a raised band `hoopLamps.r`
 * round the drum, wider than the drum and narrower than the flange beside
 * it, so its whole width is on top where the maps read it and its rim
 * shows from the beam where the conn view does. The mast lamp is the one
 * emitter on the hull that nothing can occlude.
 */
export function transducerDrum(root, { black, grey, rust, lampM }, opts) {
  const { at, r, length, cradle, heads, hoops, hoopLamps, hatch, mast, cut: rule = METRE } = opts;
  const [x, y, z] = at;
  // The drum's count at its radius; the heads are frusta of that radius at
  // the wide end and take it. The hoops and the lit hoop are each read at
  // their own, a step out.
  const facets = rule.round(r);
  const bolt = cyl(cradle.bolts.r, cradle.bolts.r, cradle.bolts.h, rule.round(cradle.bolts.r));
  add(root, 'drum_bed', box(...cradle.bed.size), grey, [x, cradle.bed.y, z]);
  for (const [tag, sgn] of [
    ['f', 1],
    ['a', -1],
  ]) {
    add(root, `drum_chock_${tag}`, box(...cradle.chock.size), rust, [
      x + sgn * cradle.chock.x,
      cradle.chock.y,
      z,
    ]);
    cradle.bolts.z.forEach((bz, i) =>
      add(root, `cradle_bolt_${tag}${i}`, bolt, rust, [
        x + sgn * cradle.bolts.x,
        cradle.bolts.y,
        z + bz,
      ])
    );
  }
  add(root, 'transducer_drum', cyl(r, r, length, facets), black, at, ATHWART);
  const head = cyl(heads.tipR, r, heads.length, facets);
  const hoop = cyl(hoops.r, hoops.r, hoops.width, rule.round(hoops.r));
  const lit = cyl(hoopLamps.r, hoopLamps.r, hoopLamps.width, rule.round(hoopLamps.r));
  bothSides((side, sgn) => {
    // The frustum's small end is its top, and the turn carries the top to
    // +z on the starboard side and -z on the port: outboard both times.
    add(
      root,
      `drum_head_${side}`,
      head,
      grey,
      [x, y, z + sgn * (length / 2 + heads.length / 2)],
      [(sgn * Math.PI) / 2, 0, 0]
    );
    hoops.z.forEach((hz, i) =>
      add(root, `drum_hoop_${side}${i}`, hoop, grey, [x, y, z + sgn * hz], ATHWART)
    );
    add(root, `hoop_lamp_${side}`, lit, lampM, [x, y, z + sgn * hoopLamps.z], ATHWART);
  });
  doggedHatch(
    root,
    { hatch: rust, wheel: grey },
    {
      name: 'drum_hatch',
      at: [x, y + r + hatch.h / 2 - hatch.sink, z + hatch.z],
      r: hatch.r,
      h: hatch.h,
      wheel: hatch.wheel,
      cut: rule,
    }
  );
  add(root, 'drum_mast', cyl(mast.rTop, mast.r, mast.h, rule.round(mast.r)), grey, [
    x,
    y + r + mast.h / 2 - mast.sink,
    z,
  ]);
  add(root, 'mast_lamp', new THREE.SphereGeometry(mast.lamp.r, ...rule.orb(mast.lamp.r)), lampM, [
    x,
    y + r + mast.h - mast.sink + mast.lamp.dy,
    z,
  ]);
}

/**
 * The tube casings outside the hull — the Broadside's whole argument, "four
 * casings, two a side in tandem along each flank: each a banded pressure
 * cylinder toed a few degrees outboard so the aft tube fires clear of the
 * forward casing's tail, a hinged muzzle door on its forward face, a dogged
 * breech door at its tail, so the plan is a box with two teeth a side and
 * the teeth are the count" (docs/asset-prompts-3d.md, UNIT — Broadside).
 *
 * A casing is the Submersible's `bandedHull` family — a faceted drum with
 * flat reinforcement bands round it, not `bandedTank`'s torus, which is a
 * structure's tank lying where it was dropped — laid along its own toed
 * axis rather than the keel, and doored at both ends. Every part is placed
 * by `t`, metres along that axis from the breech face, so a casing is one
 * number to move and one to lengthen. Starboard casings first, then port,
 * each written whole (`casing_s0 · casing_band_s0_0..n · tail_flange_s0 ·
 * breech_door_s0 · breech_hub_s0 · breech_wheel_s0 · hoop_lamp_s0 ·
 * muzzle_flange_s0 · muzzle_door_s0 · muzzle_hinge_s0 · casing_saddle_s0f ·
 * casing_saddle_s0a · casing_s1 …`).
 *
 * The toe: a drum laid on X by a quarter turn about Z and then yawed about
 * Y — an XYZ Euler of `[0, −sgn·toe, π/2]` — carries its muzzle outboard on
 * both sides; the wheel, a torus born facing Z, takes the same yaw after a
 * quarter turn about Y. `toe` is the hull's clearance arithmetic and the
 * hull script states it: the aft tube's path runs parallel to the forward
 * casing's axis at (length + gap) · tan(toe) outboard of it, so it clears
 * when that exceeds the casing's radius and the torpedo's together.
 *
 * The breech door's hoop is the lit part: a raised band `hoopLamp.r` round
 * the casing just ahead of the tail flange, wider than the drum and as wide
 * as a reinforcement band, so its whole width is on top where the maps read
 * it and its rim shows from the beam — the Beacon's `hoop_lamp`, one a
 * casing. The muzzle door is cladding: it floods only for the instant of a
 * launch, a transient, and a transient is not a lamp (docs/models-plan.md
 * §3.2). The hinge is a knuckle standing up the door's outboard edge, so
 * the door swings out and clear of the hull; the breech wheel faces aft on
 * its hub. The saddles are the bolting: a block a quarter-length in from
 * each end, run from the flank to the casing's axis and buried in the drum
 * where the two meet, so the toe's widening gap is filled where it is
 * carried.
 */
export function tubeCasings(root, { black, grey, rust, lampM }, opts) {
  const { r, y, flank, gap, toe, casings, bands, tail, hoopLamp, muzzle, saddles } = opts;
  const { cut: rule = METRE } = opts;
  // Each ring at its own radius: the casing's count, the bands' and the
  // flanges' a step out from it, the doors' a step in, the hoop lamp's.
  const facets = rule.round(r);
  const n = {
    band: rule.round(bands.r),
    tailFlange: rule.round(tail.flange.r),
    tailDoor: rule.round(tail.door.r),
    hub: rule.round(tail.hub.r),
    hoop: rule.round(hoopLamp.r),
    muzzleFlange: rule.round(muzzle.flange.r),
    muzzleDoor: rule.round(muzzle.door.r),
    hinge: rule.round(muzzle.hinge.r),
  };
  const wheel = torus(tail.wheel.R, tail.wheel.t, rule.round(tail.wheel.t), rule.round(tail.wheel.R + tail.wheel.t));
  bothSides((side, sgn) => {
    // The axis runs from the breech face at `breech` outboard by `toe`; `at`
    // is a point `t` metres along it, `out` the same point carried outboard
    // across it.
    const dir = [Math.cos(toe), 0, sgn * Math.sin(toe)];
    const perp = [-Math.sin(toe), 0, sgn * Math.cos(toe)];
    const along = [0, -sgn * toe, Math.PI / 2];
    const facing = [0, -sgn * toe + Math.PI / 2, 0];
    casings.forEach(({ tag, breech, length }) => {
      const name = `${side}${tag}`;
      const zb = sgn * (flank + r + gap);
      const at = (t, dy = 0) => [breech + t * dir[0], y + dy, zb + t * dir[2]];
      const out = (t, d) => [breech + t * dir[0] + d * perp[0], y, zb + t * dir[2] + d * perp[2]];
      add(root, `casing_${name}`, cyl(r, r, length, facets), black, at(length / 2), along);
      bands.t.forEach((t, k) =>
        add(root, `casing_band_${name}_${k}`, cyl(bands.r, bands.r, bands.width, n.band), grey, at(t), along)
      );
      // The tail: the flange the door dogs against, the door on it, the
      // wheel's hub through the door and the wheel on the hub.
      add(root, `tail_flange_${name}`, cyl(tail.flange.r, tail.flange.r, tail.flange.width, n.tailFlange), rust, at(tail.flange.width / 2), along);
      add(root, `breech_door_${name}`, cyl(tail.door.r, tail.door.r, tail.door.h, n.tailDoor), grey, at(-tail.door.h / 2), along);
      add(root, `breech_hub_${name}`, cyl(tail.hub.r, tail.hub.r, tail.hub.length, n.hub), black, at(-tail.door.h - tail.hub.length / 2 + tail.hub.sink), along);
      add(root, `breech_wheel_${name}`, wheel, grey, at(-tail.door.h - tail.wheel.stand), facing);
      add(root, `hoop_lamp_${name}`, cyl(hoopLamp.r, hoopLamp.r, hoopLamp.width, n.hoop), lampM, at(hoopLamp.t), along);
      // The muzzle: its flange, the door on the forward face, the knuckle
      // up the door's outboard edge.
      add(root, `muzzle_flange_${name}`, cyl(muzzle.flange.r, muzzle.flange.r, muzzle.flange.width, n.muzzleFlange), rust, at(length - muzzle.flange.width / 2), along);
      add(root, `muzzle_door_${name}`, cyl(muzzle.door.r, muzzle.door.r, muzzle.door.h, n.muzzleDoor), grey, at(length + muzzle.door.h / 2), along);
      add(root, `muzzle_hinge_${name}`, cyl(muzzle.hinge.r, muzzle.hinge.r, muzzle.hinge.h, n.hinge), rust, out(length + muzzle.door.h / 2, muzzle.hinge.inset));
      for (const [end, t] of [
        ['f', saddles.t[1]],
        ['a', saddles.t[0]],
      ]) {
        const [x, , z] = at(t);
        const reach = Math.abs(z) - flank;
        add(root, `casing_saddle_${name}${end}`, box(saddles.size[0], saddles.size[1], reach), rust, [
          x,
          y + saddles.dy,
          sgn * (flank + reach / 2),
        ]);
      }
    });
  });
}

/* --------------------------------------------------------------------------
 * The Furnace (#786, off #540 Phase 4): the cutters. What the Tender's gas
 * plant and the Derrick's frame have no word for — a boxed gantry frame on
 * the foredeck, three lattice cutter ladders run out through it ahead of
 * the bow with a hooded burner head at each tip and the gas lines strapped
 * along them, the manifold those lines run back to, and the racks the gas
 * plant's cylinders stand in under their lamps. Built, not ported: the
 * numbers are the hull script's, and every part the block lights only
 * cutting is clad in `ink.amberLampUnlit` and never lit
 * (docs/models-plan.md §3.2 rule 2).
 * ------------------------------------------------------------------------ */

/**
 * The boxed gantry frame at the bow the cutter ladders run out through —
 * "a boxed gantry frame" (docs/asset-prompts-3d.md, UNIT — Furnace). Four
 * legs on foot plates at the frame's two stations, a top beam a side and a
 * cross beam at each station over them, a guide sill at each station at
 * ladder height with a keeper over every ladder, one diagonal brace a
 * side from the after foot to the forward beam, and the bow floods on the
 * forward cross beam — clad, not lit, because the block floods the bow
 * only cutting. The Derrick's `lattice` above is the same navy's frame
 * carried out over both beams with its floods lit; this one stays inside
 * the deck edge, so the flanks are bare and the plan outline is the box's,
 * and lights nothing (`frame_leg_0..3 · frame_foot_0..3 · frame_beam_s/p ·
 * frame_cross_a/f · frame_sill_a/f · ladder_keeper_a_<tag>.. ·
 * ladder_keeper_f_<tag>.. · frame_brace_s/p · bow_flood_s/p`). Legs are
 * numbered starboard aft, starboard forward, port aft, port forward, as the
 * Derrick's are.
 */
export function cutterGantry(root, { grey, rust, unlit }, opts) {
  const { fwd, aft, z, deck, top, leg, foot, beam, sill, keepers, brace, floods } = opts;
  const stations = [
    [aft, 'a'],
    [fwd, 'f'],
  ];
  [
    [aft, z],
    [fwd, z],
    [aft, -z],
    [fwd, -z],
  ].forEach(([x, lz], i) => {
    add(root, `frame_leg_${i}`, box(leg.t, top - deck, leg.t), grey, [x, (top + deck) / 2, lz]);
    add(root, `frame_foot_${i}`, box(foot.size, foot.h, foot.size), rust, [x, deck + foot.h / 2, lz]);
  });
  bothSides((side, sgn) =>
    add(root, `frame_beam_${side}`, box(fwd - aft + beam.t, beam.t, beam.t), grey, [
      (fwd + aft) / 2,
      top,
      sgn * z,
    ])
  );
  for (const [x, tag] of stations)
    add(root, `frame_cross_${tag}`, box(beam.t, beam.t, 2 * z + beam.t), grey, [x, top, 0]);
  for (const [x, tag] of stations)
    add(root, `frame_sill_${tag}`, box(sill.t, sill.t, 2 * z + sill.t), rust, [x, sill.y, 0]);
  for (const [x, tag] of stations)
    for (const [ktag, kz] of keepers.at)
      add(root, `ladder_keeper_${tag}_${ktag}`, box(...keepers.size), rust, [x, keepers.y, kz]);
  bothSides((side, sgn) =>
    strut(
      root,
      `frame_brace_${side}`,
      [aft, deck + foot.h, sgn * z],
      [fwd, top - beam.t / 2, sgn * z],
      grey,
      brace.t
    )
  );
  bothSides((side, sgn) =>
    add(root, `bow_flood_${side}`, box(...floods.size), unlit, [fwd, floods.y, sgn * floods.z])
  );
}

/**
 * The cutter ladders run out ahead of the bow — "three cutter ladders run
 * out ahead of the bow from a boxed gantry frame, one on the keel and one
 * either side: each a lattice boom with a hooded burner head at its end
 * and gas lines strapped along it back to the manifold, so the plan is a
 * box with three prongs at the bow and the prongs are the count" (UNIT —
 * Furnace). Each ladder is `[tag, z]`, written whole in the order given —
 * starboard, keel, port — and the three are not a mirrored pair with one
 * between: the keel ladder is the count's middle term and is placed at its
 * own z like the others. A ladder is four chord rails along X; the lacing,
 * a zig-zag of struts across each side face and across the top, `bays` a
 * face, none on the underside nothing looks at; the light strip along the
 * top chords; the head at the tip — the coupling block, the hood's top
 * plate and two cheeks, the nozzle under them; the two gas lines along the
 * lower chords outboard of them with the straps that hold them; and the
 * feed drop at the aft end from each line to the manifold's height
 * (`ladder_chord_s_0..3 · ladder_lace_s_s0.. · ladder_lace_s_p0.. ·
 * ladder_lace_s_t0.. · ladder_strip_s · burner_block_s · burner_hood_s ·
 * burner_cheek_s_s/p · burner_nozzle_s · gas_line_s_s/p · gas_strap_s_0.. ·
 * gas_feed_s_s/p · ladder_chord_keel_0 …`).
 *
 * The strip and the nozzle are cladding in the lamp family's unlit finish,
 * because the block lights them — "the three burner heads the brightest
 * thing on the hull … the ladders and manifolds lit along their length" —
 * only cutting (docs/models-plan.md §3.2 rule 2). The hood is what makes
 * "a nozzle under a hood, not a muzzle": open ahead and below, its top
 * plate the prong's tip in plan and its lip proud of the nozzle's face, so
 * nothing on the ladder points the way a tube points. The prong's tip is
 * the hood's forward edge, and the hull script puts it on the bow.
 */
export function cutterLadders(root, { grey, rust, unlit }, opts) {
  const { ladders, aft, tip, y, half, chord, bays, lace, strip, head, lines, straps, feed } = opts;
  const { cut: rule = METRE } = opts;
  const length = tip - aft;
  const xc = (tip + aft) / 2;
  const onX = [0, 0, Math.PI / 2];
  const bay = length / bays;
  for (const [tag, z] of ladders) {
    [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ].forEach(([sy, sz], j) =>
      add(root, `ladder_chord_${tag}_${j}`, box(length, chord, chord), grey, [
        xc,
        y + sy * half,
        z + sz * half,
      ])
    );
    // Side faces lace up and down between the lower and upper chords;
    // the top face laces across between the two upper chords.
    for (const [face, fz] of [
      ['s', 1],
      ['p', -1],
      ['t', 0],
    ])
      for (let i = 0; i < bays; i++) {
        const x0 = aft + i * bay;
        const s = i % 2 ? -1 : 1;
        const a = fz ? [x0, y - s * half, z + fz * half] : [x0, y + half, z - s * half];
        const b = fz ? [x0 + bay, y + s * half, z + fz * half] : [x0 + bay, y + half, z + s * half];
        strut(root, `ladder_lace_${tag}_${face}${i}`, a, b, grey, lace);
      }
    add(root, `ladder_strip_${tag}`, box(length - strip.inset, strip.h, strip.w), unlit, [
      xc,
      y + half + chord / 2 + strip.h / 2,
      z,
    ]);
    add(root, `burner_block_${tag}`, box(...head.block.size), rust, [tip + head.block.dx, y, z]);
    add(root, `burner_hood_${tag}`, box(head.length, head.plate, head.width), grey, [
      tip + head.length / 2,
      y + head.height / 2 - head.plate / 2,
      z,
    ]);
    bothSides((side, sgn) =>
      add(root, `burner_cheek_${tag}_${side}`, box(head.length, head.height, head.plate), grey, [
        tip + head.length / 2,
        y,
        z + sgn * (head.width / 2 - head.plate / 2),
      ])
    );
    add(
      root,
      `burner_nozzle_${tag}`,
      cyl(head.nozzle.r, head.nozzle.r, head.nozzle.length, rule.round(head.nozzle.r)),
      unlit,
      [tip + head.nozzle.dx, y + head.nozzle.dy, z],
      onX
    );
    bothSides((side, sgn) =>
      add(root, `gas_line_${tag}_${side}`, cyl(lines.r, lines.r, length, rule.round(lines.r)), rust, [
        xc,
        y + lines.dy,
        z + sgn * lines.dz,
      ], onX)
    );
    straps.x.forEach((sx, i) =>
      add(root, `gas_strap_${tag}_${i}`, box(...straps.size), rust, [sx, y + straps.dy, z])
    );
    bothSides((side, sgn) =>
      add(root, `gas_feed_${tag}_${side}`, cyl(lines.r, lines.r, feed.h, rule.round(lines.r)), rust, [
        feed.x,
        feed.y,
        z + sgn * lines.dz,
      ])
    );
  }
}

/**
 * The manifold the gas lines run back to: a header pipe lying across the
 * manifold house's forward face at the feed drops' height, on a post a
 * side where it runs past the house, a valve on it under each ladder — a
 * hub standing forward off the header and the wheel on it facing the bow
 * — and the sight strip along its top in the unlit finish, lit only
 * cutting with the ladders (§3.2 rule 2) (`manifold_header ·
 * manifold_post_s/p · valve_hub_<tag> · valve_wheel_<tag> .. ·
 * manifold_strip`).
 */
export function gasManifold(root, { rust, grey, unlit }, opts) {
  const { header, posts, valves, strip, cut: rule = METRE } = opts;
  add(root, 'manifold_header', cyl(header.r, header.r, header.length, rule.round(header.r)), rust, header.at, ATHWART);
  bothSides((side, sgn) =>
    add(root, `manifold_post_${side}`, cyl(posts.r, posts.r, posts.h, rule.round(posts.r)), rust, [
      posts.x,
      posts.y,
      sgn * posts.z,
    ])
  );
  for (const [tag, z] of valves.at) {
    add(
      root,
      `valve_hub_${tag}`,
      cyl(valves.hub.r, valves.hub.r, valves.hub.length, rule.round(valves.hub.r)),
      grey,
      [valves.hub.x, header.at[1], z],
      [0, 0, Math.PI / 2]
    );
    add(
      root,
      `valve_wheel_${tag}`,
      torus(
        valves.wheel.R,
        valves.wheel.t,
        rule.round(valves.wheel.t),
        rule.round(valves.wheel.R + valves.wheel.t)
      ),
      grey,
      [valves.wheel.x, header.at[1], z],
      [0, Math.PI / 2, 0]
    );
  }
  add(root, 'manifold_strip', box(...strip.size), unlit, strip.at);
}

/**
 * The gas plant's racks — "two ranks of banded gas cylinders in racks on
 * the deck" and "the gas plant's lamps" (UNIT — Furnace). For each rank,
 * `[tag, z]`: the sill the bottles stand in, the bottles through
 * `gasBottles` with their bands, a post at each end of the rank and the
 * rail across them, and the plant's lamps on the rail — lit housings in
 * the machinery light, their tops to the chart, which is the resting light
 * the block names second and the one with plan area (`rack_sill_s ·
 * gas_bottle_s0 · gas_band_s0 .. · rack_post_s_a · rack_post_s_f ·
 * rack_rail_s · rack_lamp_s0.. · rack_sill_p …`).
 */
export function gasRacks(root, { grey, rust, amber, lampM }, opts) {
  const { ranks, bottles, band, sill, posts, rail, lamps, cut: rule = METRE } = opts;
  for (const [tag, z] of ranks) {
    add(root, `rack_sill_${tag}`, box(...sill.size), rust, [sill.x, sill.y, z]);
    gasBottles(root, amber, { ...bottles, z, tag, band: { mat: grey, ...band }, cut: rule });
    for (const [end, x] of [
      ['a', posts.xa],
      ['f', posts.xf],
    ])
      add(root, `rack_post_${tag}_${end}`, box(...posts.size), grey, [x, posts.y, z]);
    add(root, `rack_rail_${tag}`, box(...rail.size), grey, [rail.x, rail.y, z]);
    // "The lamp housings on the rack rails": each housing is dropped onto the
    // rail at its station, its underside on the rail's top (kit.mjs `seat`).
    // The Furnace's numbers stood all six 0.1 m over their rails, 0.36 by
    // the resting measure's corner-to-edge reading (#907);
    // `lamps.y` is the station's height for the record, and the rail decides.
    lamps.x.forEach((x, i) => {
      const { at, rot } = seat(root, `rack_rail_${tag}`, [x, lamps.y, z], {
        stand: lamps.size[1] / 2,
        drop: true,
      });
      add(root, `rack_lamp_${tag}${i}`, box(...lamps.size), lampM, at, rot);
    });
  }
}

/* --------------------------------------------------------------------------
 * The Caisson (#787, off #540 Phase 4): the box of plate, the plant on its
 * back, and the two tubes in its bow face. Four families the navy had no
 * word for — the Bulwark's `armouredSlab` is a hull carrying its beam in
 * tiers, and this hull's plate is a *separate box bolted over the forward
 * two thirds* whose after edge is the step in the plan; `bandedTank` is a
 * structure's tank lying where it was dropped, one torus round it and flat
 * ends, and this one lies fore-and-aft on a hull's spine with dished heads
 * and saddles under it; `tubeCasings` bolts its tubes to the flank, and
 * these are let into the bow face; and the kit's `louvres` draws one bank
 * where a hull wants the pair. Built, not ported: every number is the hull
 * script's.
 *
 * #1956 rebuilt the hull to the same block, because on a lit table the
 * first cut read as a flat raft bolted to a box, and added what ties the
 * two: the caisson's chamfered rim and the bolted flange it ends in, the
 * stays off that flange (`shoulderStays`), the drive hull's bare frames at
 * the caisson's bolt pitch (`ringFrames`), the drive itself, a pressure drum
 * a side geared down into its tunnel (`driveDrums`), and the ducts that make
 * the plant one machine (`plantDucts`).
 * ------------------------------------------------------------------------ */

/**
 * The caisson: "a box of heavier plate bolted over the forward two thirds,
 * riveted, patchworked older-under-newer, its after edge standing proud of
 * the drive hull as a shoulder" (docs/asset-prompts-3d.md, UNIT — Caisson).
 *
 * In the file's order: the box itself — a plan blunt at the bow with a
 * chamfer to each corner, its rim chamfered by `slab.bevel` so the outline
 * given is the top face and the flank stands a bevel proud of it (kit.mjs
 * `plan`) — then the plate courses laid on its back, older first and the
 * newer over it so the older shows round its edges; the shoulder across
 * its after face, a flange a hand proud of the box all round, and the bolt
 * heads on that flange's after face, a starboard wing then a port one,
 * each `[y, z]` of `shoulder.bolts.at`; the plough plate standing proud of
 * the bow face on the centreline with the hazard band across the crown
 * behind it; and a row of bolt heads down each flank, starboard then port,
 * which is what "bolted over" looks like at arm's length (`caisson ·
 * caisson_course_0..n · caisson_shoulder · shoulder_bolt_s0..n ·
 * shoulder_bolt_p0..n · plough_plate · plough_band · caisson_bolt_s0..n ·
 * caisson_bolt_p0..n`).
 *
 * The step is the whole point and `outlines.mjs` has to keep it: the box is
 * the widest thing on the hull at every station it covers, and nothing on
 * the drive hull behind it — frame, strake, drum — reaches past the
 * drive hull's own flank by more than a strake's depth. A tier that stood
 * proud of the box would read as one hull with a bulge rather than a hull
 * in a jacket of plate, which is the Furnace's seam-on-the-flank fault
 * (#786 review) in the other direction.
 */
export function caissonBox(root, mats, opts) {
  const { slab, courses = [], shoulder, plough, band, bolts, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  add(root, 'caisson', plan(slab.outline, slab.depth, slab.bevel ?? 0), mats[slab.mat ?? 'black'], [0, slab.y, 0]);
  courses.forEach((c, i) =>
    add(root, `caisson_course_${i}`, plan(c.outline, c.depth), mats[c.mat ?? 'grey'], [0, c.y, 0])
  );
  add(root, 'caisson_shoulder', box(...shoulder.size), mats.rust, shoulder.at);
  if (shoulder.bolts) {
    const { r, h, x, at } = shoulder.bolts;
    const head = cyl(r, r, h, rule.round(r));
    bothSides((side, sgn) =>
      at.forEach(([y, z], i) => add(root, `shoulder_bolt_${side}${i}`, head, mats.grey, [x, y, sgn * z], onX))
    );
  }
  add(root, 'plough_plate', plan(plough.outline, plough.depth, plough.bevel ?? 0), mats.grey, [
    0,
    plough.y,
    0,
  ]);
  add(root, 'plough_band', box(...band.size), mats.amber, band.at);
  bothSides((side, sgn) => {
    for (let i = 0; i < bolts.count; i++)
      add(
        root,
        `caisson_bolt_${side}${i}`,
        cyl(bolts.r, bolts.r, bolts.h, rule.round(bolts.r)),
        mats.grey,
        [bolts.from + ((bolts.to - bolts.from) * (i + 0.5)) / bolts.count, bolts.y, sgn * bolts.z],
        ATHWART
      );
  });
}

/**
 * "The Corvette's two torpedo tubes let into the bow face either side of
 * the plough plate, with hinged muzzle doors" — the Broadside's door idiom
 * moved off the flank and into the bow.
 *
 * A tube a side, starboard first, each written whole: the socket the tube
 * is let into, sunk back behind the bow face; the flange on the face; the
 * door shut on the flange; and the hinge knuckle standing up its outboard
 * edge, so the door swings out and clear of the hull (`bow_tube_s ·
 * tube_flange_s · tube_door_s · tube_hinge_s · bow_tube_p …`).
 *
 * Built loaded, like the Broadside (docs/models-plan.md §3.5): both doors
 * shut, so the bore is what the door is. Every part is cladding — the
 * muzzle flood is the instant of a launch, and a transient is not a lamp
 * (§3.2 rule 3) — and nothing points outboard: the tubes lie along the
 * keel and only the doors show.
 */
export function bowTubes(root, { black, grey, rust }, opts) {
  const { x, y, z, socket, flange, door, hinge, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  bothSides((side, sgn) => {
    const at = (dx) => [x + dx, y, sgn * z];
    add(root, `bow_tube_${side}`, cyl(socket.r, socket.r, socket.depth, rule.round(socket.r)), black, at(-socket.depth / 2), onX);
    add(root, `tube_flange_${side}`, cyl(flange.r, flange.r, flange.width, rule.round(flange.r)), rust, at(flange.width / 2), onX);
    add(root, `tube_door_${side}`, cyl(door.r, door.r, door.h, rule.round(door.r)), grey, at(flange.width + door.h / 2), onX);
    add(root, `tube_hinge_${side}`, cyl(hinge.r, hinge.r, hinge.h, rule.round(hinge.r)), rust, [
      x + flange.width + door.h / 2,
      y,
      sgn * (z + hinge.out),
    ]);
  });
}

/**
 * The plant's pressure cylinder: "a riveted pressure cylinder lying
 * fore-and-aft along the spine with dished heads".
 *
 * The drum on the centreline, the reinforcement bands round it — flat
 * bands like `tubeCasings`', not `bandedTank`'s torus — a dished head at
 * each end, fore then aft as `ballastBlisters` orders its caps, and the
 * saddles it sits on (`plant_cylinder · plant_band_0..n · plant_head_f ·
 * plant_head_a · plant_saddle_0..n`). The drum is hull black under grey
 * bands and oxide heads, not plate grey: it stands on a grey deck, and a
 * grey cylinder on it is the one part of the plant the top-down albedo
 * cannot tell from the deck it sits on.
 *
 * The heads are frusta drawn in to `heads.tipR`, so the plan bump they add
 * has the chamfered corners a dished pressure head reads as from above and
 * not the square ones a flat end would give — the Beacon's drum heads, the
 * same reason (`transducerDrum`). A cylinder laid on X by a quarter turn
 * about Z carries its `rTop` onto −X, so the fore head is `cyl(r, tipR)`
 * and the after one `cyl(tipR, r)`.
 *
 * A saddle reaches the drum it carries. `saddles.y` and `size[1]` give its
 * underside, the file's; its top is the drum's keel plus `saddles.sink`
 * (a tenth of a metre), and the keel is where the facets put it
 * (`crownOnX`): since #919 the Caisson's plant is a six-plate drum with a
 * plate on its keel, 0.35 m higher than the sixteen-sided drum's vertex
 * was, and a saddle cut to the old keel stood 0.15 m under the new one.
 */
export function plantCylinder(root, { black, grey, rust }, opts) {
  const { at, r, length, bands, heads, saddles, cut: rule = METRE } = opts;
  const [x, y, z] = at;
  const onX = [0, 0, Math.PI / 2];
  const facets = rule.round(r);
  add(root, 'plant_cylinder', cyl(r, r, length, facets), black, at, onX);
  bands.x.forEach((bx, i) =>
    add(root, `plant_band_${i}`, cyl(bands.r, bands.r, bands.width, rule.round(bands.r)), grey, [bx, y, z], onX)
  );
  for (const [end, cx, rTop, rBottom] of [
    ['f', x + length / 2 + heads.length / 2, r, heads.tipR],
    ['a', x - length / 2 - heads.length / 2, heads.tipR, r],
  ])
    add(root, `plant_head_${end}`, cyl(rTop, rBottom, heads.length, facets), rust, [cx, y, z], onX);
  const { sink = 0.1 } = saddles;
  const bottom = saddles.y - saddles.size[1] / 2;
  const top = y - crownOnX(r, facets) + sink;
  saddles.x.forEach((sx, i) =>
    add(root, `plant_saddle_${i}`, box(saddles.size[0], top - bottom, saddles.size[2]), rust, [
      sx,
      (top + bottom) / 2,
      z,
    ])
  );
}

/**
 * "A rank of exhaust louvres down each side that have no shutters, because
 * there is nothing aboard to throttle": the kit's `louvres` a side, laid on
 * the deck rather than hung on a wall, over a well of hull black that the
 * gaps between the slats show (`louvre_well_s · louvre_s_0..n ·
 * louvre_well_p · louvre_p_0..n`).
 *
 * The kit's builder draws one bank and this navy's hulls are bilateral, so
 * the pair is here, and the port rank's tilt mirrors the starboard rank's,
 * as every pair on this hull mirrors: §3.6's one-side-at-a-time rule is
 * the Commune's and the Directorate's, and a plate navy is not it. Every slat presents `slat·cos(tilt)` of plan width, which is
 * why this is the one light on the hull that the top-down bake sees whole
 * (kit.mjs `louvres`). `machineryHouse` above is the same form stood
 * against a wall: the Derrick's well is raked from the deck up to the
 * house side and its blades step down the rake (#893).
 *
 * The well is a box and may be a tall one: the Caisson's is a plenum
 * standing 1.6 m off the plant deck with the slats on its
 * roof, because slats 0.15 m thick over a well flush with the deck read as
 * paint on it from every camera but the chart's (#1956). `well.x` sets the
 * box off the slats' own station where the plenum runs on past them — the
 * Caisson's carries its stack on the fore end — and `cheeks` stands an end
 * plate across each end of the rank, after then fore
 * (`louvre_cheek_<side>a · louvre_cheek_<side>f`), which is what the blades
 * are hung between. Neither is asked for by the Gantry, whose well and
 * slats are as they were.
 */
export function exhaustLouvres(root, { black, flood, rust }, opts) {
  const { x, y, z, length, well, slats, cheeks } = opts;
  bothSides((side, sgn) => {
    add(root, `louvre_well_${side}`, box(...well.size), black, [well.x ?? x, well.y, sgn * z]);
    louvres(root, `louvre_${side}`, flood, {
      ...slats,
      x,
      y,
      z: sgn * z,
      length,
      tilt: sgn * (slats.tilt ?? 0.5),
    });
    if (cheeks)
      for (const [end, dir] of [
        ['a', -1],
        ['f', 1],
      ])
        add(root, `louvre_cheek_${side}${end}`, box(...cheeks.size), rust, [
          x + dir * (length / 2 + cheeks.size[0] / 2),
          cheeks.y,
          sgn * z,
        ]);
  });
}

/**
 * The ducts that make the plant one machine: a box trunk a station from the
 * pressure cylinder's flank out to the louvre plenum abreast of it, the
 * starboard rank then the port (`plant_duct_s0..n · plant_duct_p0..n`).
 * `size` is `[along the keel, tall, across]` and `z` the trunk's centre.
 * The script sets both so the trunk meets both ends: a six-plate drum on
 * saddles has its flank a long way over a deck trunk. On the Caisson a
 * trunk with its top at y 8.7 first meets the drum at z ±1.68, on the
 * plate that rises from the keel plate's edge; at z ±2.0, where the second
 * cut's trunk ended, the drum's flank is at y 9.26 and the trunk met
 * nothing. So the trunk is carried in under the drum to where its top is
 * through the keel plate, and out into the plenum's wall (#1956 review). Without them the cylinder, the louvres and the stacks are
 * three fixtures on a deck; with them the block's sentence is a process —
 * the plant, and what it exhausts through (#1956).
 */
export function plantDucts(root, mat, { x: stations, y, z, size }) {
  const trunk = box(...size);
  bothSides((side, sgn) =>
    stations.forEach((x, i) => add(root, `plant_duct_${side}${i}`, trunk, mat, [x, y, sgn * z]))
  );
}

/**
 * A bare hull's frames: at each station a ring frame standing proud of the
 * flank and the deck — one box through the hull, `size` `[along the keel,
 * tall, across]` centred on `y`, so what shows is its rim (`frame_0..n`,
 * bow first). The Caisson's drive hull carries them at the pitch its
 * caisson's bolt heads are set at, because those bolts are into these
 * frames: forward the plate is bolted over them, and abaft the shoulder
 * there is no plate and they stand bare. That is the block's "bare drive
 * hull" drawn rather than left empty (#1956).
 */
export function ringFrames(root, mat, { x: stations, y, size }) {
  const frame = box(...size);
  stations.forEach((x, i) => add(root, `frame_${i}`, frame, mat, [x, y, 0]));
}

/**
 * The drive, which on this navy's line hull is on the hull and not in it: a
 * pressure drum a side lying fore-and-aft in the drive hull's deck, the
 * drive's own vessel as the plant cylinder is the plant's — not a cover over
 * anything, and nothing covers it — geared down at its after end into the
 * tunnel it turns. A side at a time, starboard first: the drum; the flange
 * where it comes out of the caisson's shoulder, in the older plate; the
 * bands round it, flat and grey as the plant's are; the dished head, a
 * frustum drawn in to `head.tipR` with its small end aft; and the drive
 * leg, a box the head runs into, standing through the deck at the tunnel
 * notch's forward wall and down the notch to the shaft line, where the
 * prop hub runs into it from astern (`drive_drum_s · drive_flange_s ·
 * drive_band_s0..n · drive_head_s · drive_leg_s · drive_drum_p …`).
 *
 * `x` is the drum's centre and `length` its run; the head stands on its
 * after end and the flange at `flange.x`. The leg is `leg.x` `[aft, fore]`
 * and `leg.y` `[foot, top]`, `leg.w` across, on the drum's own beam line;
 * the script sets its foot under the hub and its after face where the hub
 * (`propTunnel` `hub.x`) reaches it, so drum, head, leg, hub and shroud
 * each meet the next. A cylinder laid on X by a quarter turn about Z
 * carries its `rTop` onto −X, so the after head is `cyl(tipR, r)` —
 * `plantCylinder`'s rule.
 */
export function driveDrums(root, { black, grey, rust }, opts) {
  const { x, y, z, r, length, flange, bands, head, leg, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  const facets = rule.round(r);
  bothSides((side, sgn) => {
    add(root, `drive_drum_${side}`, cyl(r, r, length, facets), black, [x, y, sgn * z], onX);
    add(root, `drive_flange_${side}`, cyl(flange.r, flange.r, flange.width, rule.round(flange.r)), rust, [flange.x, y, sgn * z], onX);
    bands.x.forEach((bx, i) =>
      add(root, `drive_band_${side}${i}`, cyl(bands.r, bands.r, bands.width, rule.round(bands.r)), grey, [bx, y, sgn * z], onX)
    );
    add(root, `drive_head_${side}`, cyl(head.tipR, r, head.length, facets), rust, [x - length / 2 - head.length / 2, y, sgn * z], onX);
    add(root, `drive_leg_${side}`, box(leg.x[1] - leg.x[0], leg.y[1] - leg.y[0], leg.w), rust, [
      (leg.x[0] + leg.x[1]) / 2,
      (leg.y[0] + leg.y[1]) / 2,
      sgn * z,
    ]);
  });
}

/**
 * The stays off a shoulder: a raking strut at each of `z`, from `head` on
 * the shoulder's after face down and aft to `foot` on the deck behind it,
 * starboard-most first (`shoulder_stay_0..n`). `deckKnees` above is the
 * same member in the other plane, under a deck wider than its hull; this
 * one is what carries a box bolted over a hull onto the hull abaft it, and
 * is the first thing the eye follows across the Caisson's step (#1956).
 */
export function shoulderStays(root, mat, { z: stations, head, foot, t }) {
  stations.forEach((z, i) =>
    strut(root, `shoulder_stay_${i}`, [head.x, head.y, z], [foot.x, foot.y, z], mat, t)
  );
}

/* --------------------------------------------------------------------------
 * Structures. A settlement is the same architecture grown four ways, so the
 * base / mount / head / barrel family lives here beside the hull vocabulary
 * rather than in any one structure script (#553, off #540 Phase 3).
 *
 * The Klaxon's is the one that does not share the other three's skeleton. Its
 * approved Sentinel Turret is from an earlier authoring pass and speaks a
 * different vocabulary entirely — a bolted raft, a riveted drum, a housing
 * and a glacis where the other navies grow a mound, a collar and a head. The
 * port keeps that, because it *is* the Klaxon's language: "boxy, riveted,
 * over-engineered rectangles and cylinders". A change to what it looks like
 * is a separate PR with its own screenshot (#540).
 * ------------------------------------------------------------------------ */

/*
 * The structures' palette was `structureInk` until #888: the turret's own
 * three claddings, less rough than the hulls', and `work_lamp`. The three
 * claddings are `ink`'s, at the hulls' finish, one value a name; the lamp
 * is `ink.amberLamp` since #891 — the export's `work_lamp` was the token
 * through and through at 0.35 rough, and on the near-black base it is the
 * navy's plain amber fixture, at the turret's 2.4.
 */

/**
 * The heat exchanger on the end of a Vent Tap's draw arm, on `bearing`
 * (#608): a black box with five iron fins through it, the hazard band round
 * its roof, a stack behind it banded amber, the vent grating on the roof, the
 * anchor foot beyond, and a rank of four rivets. Distances are metres out
 * along the bearing, as the kit's `ventDrawArm` takes them.
 *
 * One thing is the approved file's and is carried across rather than
 * corrected (#540): the rivets stagger `rivets.stagger` either side of their
 * rank in *global* z on every arm, not across the arm, so the rank leans one
 * way on two arms and the other way on the other two. The grating is the
 * exchanger's lamp, the last lamp of its pipe run ("lamps along every pipe
 * run"), in `vent`, at `grating.y`: the export set it inside the hazard
 * band's slab, where the top-down bake never saw it, and since #890 the
 * Klaxon's tap stands it on the band's top face, as the Order's
 * `exchanger_seam` stands on its frame's. The Klaxon's tap is this
 * builder's one caller; the Order's calls `hadron.exchangerHead`.
 */
export function exchangerHead(root, { black, grey, rust, amber, vent }, opts) {
  const { bearing: a, at, y, size, fins, band, stack, grating, foot, rivets } = opts;
  const { cut: rule = METRE } = opts;
  const yaw = [0, -a, 0];
  add(root, 'exchanger', box(...size), black, polar(a, at, y), yaw);
  for (let i = 0; i < fins.count; i++)
    add(root, `fin_${i}`, box(...fins.size), grey, polar(a, fins.from + fins.pitch * i, fins.y), yaw);
  add(root, 'hazard_band', box(...band.size), amber, polar(a, at, band.y), yaw);
  add(
    root,
    'stack',
    cyl(stack.r[0], stack.r[1], stack.h, rule.round(Math.max(...stack.r))),
    black,
    polar(a, stack.at, stack.y)
  );
  add(
    root,
    'stack_band',
    cyl(stack.band.r, stack.band.r, stack.band.h, rule.round(stack.band.r)),
    amber,
    polar(a, stack.at, stack.band.y)
  );
  add(root, 'exchanger_vent', box(...grating.size), vent, polar(a, grating.at, grating.y), yaw);
  add(root, 'anchor_foot', box(...foot.size), rust, polar(a, foot.at, foot.y), yaw);
  for (let i = 0; i < rivets.count; i++) {
    const [x, ry, z] = polar(a, at + (rivets.from + rivets.pitch * i), rivets.y);
    add(
      root,
      `rivet_${i}`,
      box(...rivets.size),
      grey,
      [x, ry, z + (i % 2 ? rivets.stagger : -rivets.stagger)],
      yaw
    );
  }
}

/**
 * The raft: a bolted slab on the seabed with a foot at each corner and a bolt
 * through each foot. Feet are numbered 1..4 from the forward-starboard corner
 * round, which is the approved turret's own order.
 *
 * Every number is the approved turret's own (#639), through kit.mjs `drawn`:
 * the raft a frustum, `rTop` over `r`, at the rule's count — the file's was
 * an octagon, which at 32 m of radius the chord rule cuts as its fourteen,
 * still plate cut and welded and not a disc (#919) — and on each of the
 * four diagonal bearings, π/4 + n·π/2 round from +X toward +Z, which is the
 * numbering above, a foot at `foot.radius` yawed by minus its bearing so its
 * long side lies tangential, and its bolt outboard at `bolt.radius`, both
 * standing on the ground.
 */
export function anchoredRaft(root, { black, rust, grey }, opts) {
  const { at, r, rTop = r, height, foot, bolt, cut: rule = METRE } = opts;
  const [cx, cy, cz] = at;
  part(root, 'base_raft', cyl(rTop, r, height, rule.round(Math.max(r, rTop))), black, drawn(at));
  const ground = cy - height / 2;
  for (let n = 1; n <= 4; n++) {
    const a = Math.PI / 4 + ((n - 1) * Math.PI) / 2;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const footAt = [cx + foot.radius * dx, ground + foot.size[1] / 2, cz + foot.radius * dz];
    part(root, `anchor_foot_${n}`, box(...foot.size), rust, drawn(footAt, [0, -a, 0]));
    const boltAt = [cx + bolt.radius * dx, ground + bolt.height / 2, cz + bolt.radius * dz];
    part(root, `anchor_bolt_${n}`, cyl(bolt.r, bolt.r, bolt.height, rule.round(bolt.r)), grey, drawn(boltAt));
  }
}

/**
 * The mount: a drum on the raft, its ring, a rank of rivets round it at a
 * fixed pitch, one patch of older plate showing through, and the feed pipe
 * standing beside it.
 *
 * The rivets are a rank rather than a scatter — the Klaxon repairs in
 * straight lines even when the thing repaired is round.
 *
 * Every number is the approved turret's own (#639), through kit.mjs `drawn`:
 * `r` is `[top, bottom]` and the drum a frustum, the ring a torus, the
 * rivets spheres from `rivets.from` *radians* round from +X toward +Z, each
 * at the rule's count (`cut`, #919; the file's nine, five by twelve and five
 * by four), the patch a box at `patch.at` turned `patch.rot` — and no feed:
 * the approved file writes that after the gun (`feedPipe` below).
 */
export function mountDrum(root, { black, grey, rust }, opts) {
  const { at, r, height, ring, rivets, patch, cut: rule = METRE } = opts;
  const [cx, , cz] = at;
  part(root, 'mount_drum', cyl(r[0], r[1], height, rule.round(Math.max(...r))), black, drawn(at));
  const collar = torus(ring.r, ring.t, rule.round(ring.t), rule.round(ring.r + ring.t));
  part(root, 'mount_ring', collar, grey, drawn([cx, ring.y, cz], [Math.PI / 2, 0, 0]));
  const [w, h] = rule.orb(rivets.r);
  for (let i = 0; i < rivets.count; i++) {
    const a = rivets.from + ((2 * Math.PI) / rivets.count) * i;
    const head = new THREE.SphereGeometry(rivets.r, w, h);
    const [dx, dz] = [rivets.radius * Math.cos(a), rivets.radius * Math.sin(a)];
    part(root, `rivet_${i + 1}`, head, grey, drawn([cx + dx, rivets.y, cz + dz]));
  }
  part(root, 'mount_patch', box(...patch.size), rust, drawn(patch.at, patch.rot));
}

/**
 * The feed pipe beside the mount: a pipe of radius `r` at the rule's count,
 * stood between two points of the export's frame — at their midpoint, turned by
 * the one rotation that carries +Y onto the run (three's
 * `setFromUnitVectors`), which is exactly the node matrix the approved file
 * holds for (0.5, 0.4, -0.45) to (0.2, 0.95, -0.25). The pipe runs from the
 * drum's foot up toward the housing, leaning two ways to do it, and the file
 * writes it after the gun rather than with the drum — which is why it is its
 * own builder and not a line of `mountDrum` (#639).
 */
export function feedPipe(root, rust, { from, to, r, cut: rule = METRE }) {
  // The same rule stands every pipe on the Refinery and the Bastion (#652),
  // so the arithmetic lives once, in `pipeBetween` below.
  pipeBetween(root, alongZ, rust, { name: 'feed_pipe', from, to, r, cut: rule });
}

/**
 * The housing that trains, its glacis, and the patch riveted over its roof.
 *
 * Every number is the approved turret's own (#639), through kit.mjs `drawn`:
 * the gun is trained `bearing` radians off the export's +Z toward +X, so the
 * housing and the roof patch are yawed by it where they stand (`at`), and the
 * glacis sits `along` the bearing at height `y`, pitched `pitch` about its
 * own beam and yawed with them.
 *
 * The glacis's turn is written in YXZ order — the yaw, then the pitch about
 * the axis the yaw carried its beam onto (kit.mjs `eulerXYZ`). The approved
 * file wrote the same two numbers in XYZ, which pitches about the export's
 * own X after the yaw and so rolled the plate 0.16 rad out of the housing's
 * plane, one end of it 4 m lower than the other at 120 m. That is the slip
 * the gun's tubes carry too (`heavyBarrel` below), and it comes out in the
 * same pass (#645, off #540 Phase 6).
 */
export function turretHouse(root, { black, grey, rust }, { housing, glacis, roofPatch, bearing }) {
  part(root, 'turret_housing', box(...housing.size), black, drawn(housing.at, [0, bearing, 0]));
  const at = [glacis.along * Math.sin(bearing), glacis.y, glacis.along * Math.cos(bearing)];
  const trained = eulerXYZ([glacis.pitch, bearing, 0], 'YXZ');
  part(root, 'turret_glacis', box(...glacis.size), grey, drawn(at, trained));
  const roof = box(...roofPatch.size);
  part(root, 'turret_roof_patch', roof, rust, drawn(roofPatch.at, [0, bearing, 0]));
}

/**
 * A short thick gun on a static mount: breech, barrel, jacket, muzzle brake,
 * the recoil cylinder alongside and the counterweight astern.
 *
 * The gun is one axis. It is trained `bearing` radians off the export's +Z
 * toward +X and runs through the breech's centre and the brake's, both where
 * the approved turret has them (#639) — `along` the bearing at height `y` —
 * so its pitch is the file's own droop, 0.055 rad down from breech to
 * muzzle, and not a number chosen here. The barrel and the jacket sit on
 * that axis at their own `along`; the recoil cylinder keeps its own `y`
 * under the breech and lies parallel; the counterweight is a box yawed by
 * the bearing, astern. The five tubes are frusta, `r` `[top, bottom]` by
 * `length`, each at the rule's count for its wider end (`cut`, #919; the
 * file's were eight, the recoil cylinder six), each laid along the axis in
 * YXZ order — the yaw, then a quarter turn less the pitch about the beam
 * the yaw carried the tube's X onto (kit.mjs `eulerXYZ`).
 *
 * The approved file turned each tube `[π/2 − 0.06, bearing, 0]` in three's
 * XYZ order, which yaws *before* it lays the tube down, so every tube lay
 * parallel to the export's +Z with only its centre out on the bearing:
 * breech, jacket, barrel and brake staggered across the line of fire, each
 * on its own axis, the brake 17 m off the barrel's at 120 m, and all of them
 * pitched 0.06 up while their centres stepped down. The port carried that
 * (#639), as a port must; this is the pass it deferred it to (#645, off #540
 * Phase 6). Against the file the jacket comes 0.44 m and the barrel 0.17 m
 * onto the axis, under a pixel at the 1.5 px/m a structure bakes at; the
 * breech, the brake and the recoil cylinder stand where they stood, turned
 * onto the axis with the rest, and the counterweight does not move at all.
 */
export function heavyBarrel(root, { black, grey, rust }, opts) {
  const { breech, barrel, jacket, brake, recoil, counterweight, bearing, cut: rule = METRE } = opts;
  const pitch = Math.atan2(brake.y - breech.y, brake.along - breech.along);
  const at = (p) => [p.along * Math.sin(bearing), p.y, p.along * Math.cos(bearing)];
  const onAxis = (p) => ({ ...p, y: breech.y + (p.along - breech.along) * Math.tan(pitch) });
  const laid = eulerXYZ([Math.PI / 2 - pitch, bearing, 0], 'YXZ');
  const tube = (name, p, mat) =>
    part(root, name, cyl(p.r[0], p.r[1], p.length, rule.round(Math.max(...p.r))), mat, drawn(at(p), laid));
  tube('barrel_breech', breech, grey);
  tube('barrel', onAxis(barrel), black);
  tube('barrel_jacket', onAxis(jacket), rust);
  tube('muzzle_brake', brake, grey);
  tube('recoil_cylinder', recoil, grey);
  const weight = box(...counterweight.size);
  part(root, 'counterweight', weight, rust, drawn(at(counterweight), [0, bearing, 0]));
}

/**
 * The one work lamp on its bracket — the turret's whole resting light budget,
 * flat on an upward face because the maps are top-down (kit.mjs). Every
 * number is the approved turret's own (#639): a sphere of `r` at the rule's
 * two counts (`cut`, #919; the file's six by four) at `at` with the bracket
 * box under it, through kit.mjs `drawn`.
 */
export function baseLamp(root, { lampMat, black }, { at, bracket, r, cut: rule = METRE }) {
  part(root, 'base_lamp', lampOrb(r, rule), lampMat, drawn(at));
  part(root, 'base_lamp_bracket', box(...bracket.size), black, drawn(bracket.at));
}

/* --------------------------------------------------------------------------
 * The Slipway (#652): the Klaxon's yard on the kit's skeleton (kit.mjs
 * `slipwayBed`, `slipwayGantry`, `slipwayHeadGate`). What is the Klaxon's
 * is the hull on the blocks, the posts — a square iron column with a rust
 * brace collar, a black square pylon — and the hall: a riveted shed in
 * "boxy, riveted, over-engineered rectangles and cylinders". Every number
 * is the approved slipway-bathyarch.glb's own and is the default.
 * ------------------------------------------------------------------------ */

/** A gantry leg: a square iron column, 44 m tall, 32 m out from the slip's centre. */
export const slipwayLeg = (grey) =>
  sidedPost({ name: 'gantry_leg', geo: () => box(6, 44, 6), mat: grey, y: 22, spread: 32 });

/** The collar on a leg: a rust brace plate round the column at 30 m. */
export const slipwayBrace = (rust) =>
  sidedPost({ name: 'gantry_leg_brace', geo: () => box(8, 3, 8), mat: rust, y: 30, spread: 32 });

/** A head pylon: a black square column, 50 m tall, 34 m out. */
export const slipwayPylon = (black) =>
  sidedPost({ name: 'head_pylon', geo: () => box(12, 50, 12), mat: black, y: 25, spread: 34 });

/**
 * The hull in progress on the keel blocks: an iron box 110 m long with a
 * rust deck on it, laid a third of the way down the slip toward the mouth.
 * The kit's `slipwayBed` calls this between the last block and the sill.
 */
export function slipwayHull(root, { hull: grey, deck: rust }, opts = {}) {
  const {
    body = { size: [110, 8, 22], at: [-50, 8, 0] },
    deck = { size: [60, 1, 18], at: [-60, 12.5, 0] },
  } = opts;
  add(root, 'hull_in_progress', box(...body.size), grey, body.at);
  add(root, 'hull_in_progress_deck', box(...deck.size), rust, deck.at);
}

/**
 * One hall flanking the slip, on `sgn`'s side, built into `hall` (the
 * `hall_s` or `hall_p` frame the script makes): the black shed body with
 * its iron roof and rust ridge, eight iron pilasters through it each with
 * a rust roof vent over its outer eave, three black stacks banded amber,
 * two roof patches, the hazard stripe along the inner eave, the iron slip
 * apron along the floor's edge with six floods on it, four iron tanks laid
 * along the outer wall, and a rank of rivets down the outer eave.
 *
 * Every z here is `sgn` times the file's, so the −z hall is the +z hall's
 * mirror to the digit — which the approved file is; nothing on the Klaxon
 * refuses a matched pair. The rivets take their numbers from the hall's
 * own child count (`rivetRow`): 39 parts precede them, so they run
 * `rivet_39..62` in both halls, as the approved file has them.
 */
export function slipwayHall(hall, { black, grey, rust, amber, flood }, opts) {
  const {
    sgn,
    z = 54,
    body = { size: [300, 30, 50], y: 15 },
    roof = { size: [302, 3, 54], y: 31 },
    ridge = { size: [296, 3, 8], y: 34 },
    pilasters = { count: 8, from: -140, pitch: 40, size: [6, 32, 54], y: 16 },
    vents = { size: [4, 2.5, 4], y: 33.5, z: 66 },
    stacks = { xs: [-100, -10, 80], y: 42, z: 68, r: 4.2, rTop: 3.5, height: 26 },
    bands = { y: 50, r: 4.4, h: 2 },
    patches = [
      { size: [40, 3.2, 16], at: [-60, 32.6, 46], mat: rust },
      { size: [24, 3.2, 12], at: [90, 32.6, 64], mat: grey },
    ],
    stripe = { size: [296, 0.6, 2], y: 32.6, z: 30 },
    apron = { size: [320, 2, 8], y: 1, z: 27 },
    floods = { count: 6, from: -125, pitch: 50, size: [10, 0.5, 5], y: 2.1 },
    tanks = { xs: [-120, -40, 40, 120], y: 3, z: 90, r: 6, length: 40 },
    rivets = { from: -145, to: 145, count: 24, y: 32.7, z: 78, size: [2.2, 1.32, 2.2] },
    cut: rule = METRE,
  } = opts;
  add(hall, 'hall_body', box(...body.size), black, [0, body.y, sgn * z]);
  add(hall, 'hall_roof', box(...roof.size), grey, [0, roof.y, sgn * z]);
  add(hall, 'hall_ridge', box(...ridge.size), rust, [0, ridge.y, sgn * z]);
  for (let i = 0; i < pilasters.count; i++) {
    const x = pilasters.from + pilasters.pitch * i;
    add(hall, `pilaster_${i}`, box(...pilasters.size), grey, [x, pilasters.y, sgn * z]);
    add(hall, `roof_vent_${i}`, box(...vents.size), rust, [x, vents.y, sgn * vents.z]);
  }
  stacks.xs.forEach((x, i) => {
    stack(hall, black, {
      name: `stack_${i}`,
      at: [x, stacks.y, sgn * stacks.z],
      r: stacks.r,
      rTop: stacks.rTop,
      height: stacks.height,
      cut: rule,
    });
    stackBand(hall, amber, {
      name: `stack_band_${i}`,
      at: [x, bands.y, sgn * stacks.z],
      r: bands.r,
      h: bands.h,
      cut: rule,
    });
  });
  patches.forEach(({ size, at: [x, y, pz], mat }, i) =>
    add(hall, `patch_${'ab'[i]}`, box(...size), mat, [x, y, sgn * pz])
  );
  add(hall, 'hazard_stripe', box(...stripe.size), amber, [0, stripe.y, sgn * stripe.z]);
  add(hall, 'slip_apron', box(...apron.size), grey, [0, apron.y, sgn * apron.z]);
  for (let i = 0; i < floods.count; i++)
    add(hall, `apron_flood_${i}`, box(...floods.size), flood, [
      floods.from + floods.pitch * i,
      floods.y,
      sgn * apron.z,
    ]);
  // A tank is born on Y and laid along the wall by −π/2 about Z, as the file has it.
  tanks.xs.forEach((x, i) =>
    add(
      hall,
      `tank_${i}`,
      cyl(tanks.r, tanks.r, tanks.length, rule.round(tanks.r)),
      grey,
      [x, tanks.y, sgn * tanks.z],
      [0, 0, -Math.PI / 2]
    )
  );
  rivetRow(hall, grey, { ...rivets, z: sgn * rivets.z });
}

/* --------------------------------------------------------------------------
 * Shared kinds. The Light Scout is the first of the six kinds every navy
 * models (#588, off #540 Phase 3). The builders in this section were
 * written for the approved exports and take an export's own numbers
 * (kit.mjs `drawn`); hulls/light-scout-pelagia.mjs states the scale
 * decision the shared kinds follow. The Klaxon's Light Scout, Corvette and
 * Cruiser were redrawn as submarines by #2029 and are built from "The line
 * hulls as submarines" at the foot of this file, so each builder here says
 * what still calls it.
 * ------------------------------------------------------------------------ */

/*
 * The shared kinds' palette was `scoutInk` until #888: the Bulwark's four
 * claddings to the value, and an `amber_lamp` that was the token through
 * and through at 3.5. The five scripts that read it — the Light Scout, the
 * Corvette, the Cruiser, the Harvester and the Foundry — read `ink` now and
 * pass the 3.5; the base moved to the navy's near-black (`ink.amberLamp`).
 */

/**
 * A drum: a closed cylinder, `radii` [top, bottom] as drawn and laid by
 * its node, the rule's count round at its wider rim (`cut`, #919). The
 * Cruiser's dish, and the Harvester's vents, pipes and risers until #2029
 * redrew it; `ballastPair` and `bucketWheel` below lay theirs with it.
 */
export function drum(root, mat, opts) {
  const { name, radii, length, cut: rule = METRE, facets = rule.round(Math.max(...radii)), ...placement } = opts;
  return part(root, name, cyl(radii[0], radii[1], length, facets), mat, placement);
}

/**
 * A square wedge: a four-sided frustum stood on its corners, so its section
 * is a square rather than a diamond — plate cut and welded, which is what
 * the Klaxon's nose is. `squash` stretches the section `[across, tall]`
 * after the turn, the way the Harvester's bow apron is drawn 2.6 times as
 * wide as it is tall (#649): the buffer's first vertex then reads at
 * atan2(across, −tall) rather than 3π/4, which is what parts.mjs prints
 * for it. The Spark's nose is the one caller since #2029: the Harvester's
 * apron went with its barge hull.
 */
export function squareWedge(root, mat, opts) {
  const { name = 'nose_wedge', radii, length, squash = [1, 1], ...placement } = opts;
  const geo = cyl(radii[0], radii[1], length, 4, Math.PI / 4).rotateX(Math.PI / 2);
  if (squash[0] !== 1 || squash[1] !== 1) geo.scale(squash[0], squash[1], 1);
  return part(root, name, geo, mat, placement);
}

/**
 * Standing pipes: thin cylinders on Y, `[name, r, length, placement]` each,
 * the rule's count round — the Cruiser's three hydrophones (#649), and the
 * Harvester's mast until #2029 stood it on its sail with `deckPosts`. A riser or a vent in its own plate is `drum` with no
 * turn on its node.
 */
export function whips(root, mat, { whips: list, cut: rule = METRE }) {
  list.forEach(([name, r, length, placement]) =>
    part(root, name, cyl(r, r, length, rule.round(r)), mat, placement)
  );
}

/**
 * Flank rivets: a rank of square-headed rivets along each flank at fixed
 * `stations` along the length, one box shared by all — the Klaxon repairs in
 * straight lines even when the thing repaired is round. Named
 * `rivet_<side><i>` in station order; `z` is the flank's beam in the kit's
 * frame, which for the export's `_p` rank is the -z its +x lands on. Not
 * `rivetRows` above: that one numbers a running rank the way the Bulwark and
 * the Tender count theirs (`rivet_96..159`), this one names a side.
 *
 * `running` numbers one rank straight through instead — `rivet_0..39` the
 * Harvester's export's, which is how that file counted its own (#649), and
 * every caller today asks for it; a row may then carry its own `y`, since a
 * lower rank sits on the hull and an upper on the deck edge. `size` as a
 * triple is a box rather than a cube, which the Acolyte, the Verger, the
 * Thurible and the Lure pass. A row carrying `on` names the part its
 * rivets are seated on from each one's own station, centre on the surface
 * so the head is half-sunk (kit.mjs `seat`, no stand and no sink): the
 * Acolyte's on its three decks and the Verger's on its two cans. It was
 * written for the Light Scout's export, whose two rows stood 9 mm clear of
 * the rule's ten-gon at the file's z (#919), and #2029 redrew that hull
 * without them. A row without `on` keeps the z it is given.
 */
export function flankRivets(root, mat, { name = 'rivet', size = 0.14, y, rows, running = false }) {
  const head = Array.isArray(size) ? box(...size) : box(size, size, size);
  let n = 0;
  rows.forEach(({ side, z, stations, y: rowY = y, on = null }) =>
    stations.forEach((x, i) => {
      const at = [x, rowY, z];
      part(root, running ? `${name}_${n++}` : `${name}_${side}${i}`, head, mat, {
        at: on ? seat(root, on, at).at : at,
      });
    })
  );
}

/**
 * The screw's shroud: a ring of `tube` section on radius `R`, across the
 * keel once turned, the rule's count on both. No script calls it since
 * #2029: the three hulls that did are built with `shroudedScrew` and
 * `screwTunnels` now.
 */
export function shroud(root, mat, opts) {
  const { name = 'prop_shroud', R, tube, cut: rule = METRE, ...placement } = opts;
  return part(root, name, torus(R, tube, rule.round(tube), rule.round(R + tube)), mat, placement);
}

/**
 * Screw blades: `count` flat blades of one `size` fanned `pitch` apart about
 * the shaft, all at `at`, numbered from the one that stands upright —
 * `prop_blade_<side><i>`, the side empty on a single screw and `p`/`s` on
 * a pair. One box is shared unless `shared: false` asks for a box a blade,
 * as the Corvette's and the Cruiser's exports carried theirs (#649). No
 * script calls it since #2029 redrew the three hulls that did:
 * `shroudedScrew` cuts its own blades, and `screwTunnels` calls that.
 */
export function screwBlades(root, mat, opts) {
  const { name = 'prop_blade', side = '', size, at, count = 3, pitch = Math.PI / 3, shared = true } = opts;
  const blade = shared ? box(...size) : null;
  for (let i = 0; i < count; i++)
    part(root, `${name}_${side}${i}`, blade ?? box(...size), mat, { at, rot: [i * pitch, 0, 0] });
}

/**
 * Navigation domes: lit orbs of one radius, `[name, placement]` each, one
 * geometry shared — the Light Scout's three, one on the sail and one on
 * each shoulder.
 */
export function domes(root, light, { r, domes: list, cut: rule = METRE }) {
  const dome = new THREE.SphereGeometry(r, ...rule.orb(r));
  // A placement carrying `on` is a seed: the dome grows from the nearest of
  // the parts it names, half its radius in (kit.mjs `seat`): the scout's
  // export hung its mast dome 0.27 m over the sensor head and its brow
  // (#907). Without it the placement is as given.
  const rested = (placement) =>
    placement.on
      ? { ...placement, at: seat(root, placement.on, placement.at, { stand: r, sink: r / 2 }).at }
      : placement;
  list.forEach(([name, placement]) => part(root, name, dome, light, rested(placement)));
}

/* --------------------------------------------------------------------------
 * The Corvette, the Harvester and the Cruiser (#649, off #540 Phase 3):
 * builders written for the three Z-long exports behind the Light Scout —
 * ballast, torpedo racks, holds, the dredge gear, sensor towers, light
 * lines. #2029 redrew all three as submarines: the Cruiser keeps
 * `torpedoRacks` and `sensorTower` from here, and the Harvester
 * `bucketWheel`, which `dredgeBoom` carries ahead of its bow. Every builder takes an export's own numbers through kit.mjs
 * `drawn`, and every pair is written port then starboard, because that is
 * how those files order theirs: `_p` is drawn at the export's +x, which
 * `drawn` lands on -z, port (#642).
 * ------------------------------------------------------------------------ */

/**
 * The one turn the exports put on every drum laid along the keel: born on
 * Y, pitched onto the export's Z by its node.
 */
export const ALONG_KEEL = [Math.PI / 2, 0, 0];

// Port then starboard, with the sign of the export's x — the order every
// Z-long pair is written in — is the kit's `flanks` (#649); the Order's
// module grew the same helper, and one copy is the rule.

/*
 * The Cruiser's vent was `cruiserInk.amberVent` until #888: #F28A1E on an
 * amber-through base, 0.5 rough, at 2.2, the approved export's own. It is
 * `ink.amberVent` now, at 3.516 for the luminance the light lost on the way
 * (the arithmetic is on the factory).
 */

/**
 * Running lights along the hull line — "dim accent running lights along the
 * hull line" (docs/asset-prompts-3d.md, UNIT — Corvette): the same rank as
 * `flankRivets`, one shared box a side at fixed stations, in a lamp. Named
 * `runlight_<side><i>` on the Beacon, its one caller since #2029: the
 * Corvette's twelve and the Harvester's six `marker_<side><i>` are
 * `seatedLamps` on their pressure hulls. Since #890 a rank is pads on the
 * deck edge rather than dots on the flank — the Beacon's on the rim of its
 * deck — so each shows its top face to the bake
 * (docs/models-plan.md §3.2 rule 5).
 */
export function runningLights(root, lampM, { name = 'runlight', ...opts }) {
  flankRivets(root, lampM, { name, ...opts });
}

/**
 * Ballast blisters, the shared-kind way: a drum a side laid along the keel,
 * then a fore cap a side — a frustum drawn in to `cap.tipR` forward, and no
 * aft cap on any of the three exports — then, on the Harvester, two straps a
 * side, a box each (`ballast_p · ballast_s · ballast_cap_pf · ballast_cap_sf ·
 * ballast_strap_p1 …`). `ballastBlisters` above is the Tender's and the
 * Bulwark's, capped both ends and written a whole side at a time; these
 * files write each family across both sides before the next. No script
 * calls it since #2029: the Harvester, its last caller, carries no
 * blisters on its one pressure hull.
 */
export function ballastPair(root, { blister, cap: capMat, strap }, opts) {
  const { x, y, z, r, length, cap, straps, cut: rule = METRE } = opts;
  flanks((side, sgn) =>
    drum(root, blister, {
      name: `ballast_${side}`,
      radii: [r, r],
      length,
      cut: rule,
      ...drawn([sgn * x, y, z], ALONG_KEEL),
    })
  );
  flanks((side, sgn) =>
    drum(root, capMat, {
      name: `ballast_cap_${side}f`,
      radii: [cap.tipR, r],
      length: cap.length,
      cut: rule,
      ...drawn([sgn * x, y, cap.z], ALONG_KEEL),
    })
  );
  if (straps)
    flanks((side, sgn) =>
      straps.z.forEach((sz, i) =>
        part(root, `ballast_strap_${side}${i + 1}`, box(...straps.size), strap, drawn([sgn * x, straps.y, sz]))
      )
    );
}

/**
 * Torpedo racks: a frame plate a rack standing off the flank with the
 * tubes racked on it, one cylinder shared by every tube, each laid along
 * the keel by its node at
 * its own height and stand-off (`tubes`, `[x, y]` as the +x rack carries
 * them; a rack's `side` is the sign of its x), rack by rack in the file's
 * order. Then, given `collar`, a collar fore and aft of every tube, one
 * ring shared, numbered straight through the tubes (`torp_collar_0f ·
 * torp_collar_0a · …`). The Cruiser racks two of three without collars
 * and is the one caller: the Corvette's twelve tubes lie on its sponsons
 * since #2029 (`tubeSponsons`). `tubeName` spells a tube, `torp_p0` on the
 * Cruiser.
 */
export function torpedoRacks(root, { frame: frameMat, tube: tubeMat, collar: collarMat }, opts) {
  const { racks, frame, tubes, tube, collar, tubeName = (tag, i) => `torp_${tag}_${i}` } = opts;
  const { cut: rule = METRE } = opts;
  const bore = cyl(tube.r, tube.r, tube.length, rule.round(tube.r));
  const placed = [];
  for (const { tag, side, z } of racks) {
    part(root, `rack_frame_${tag}`, box(...frame.size), frameMat, drawn([side * frame.x, frame.y, z]));
    tubes.forEach(([tx, ty], i) => {
      const at = [side * tx, ty, z];
      part(root, tubeName(tag, i), bore, tubeMat, drawn(at, ALONG_KEEL));
      placed.push(at);
    });
  }
  if (!collar) return;
  const ring = cyl(collar.r, collar.r, collar.length, rule.round(collar.r));
  placed.forEach(([x, y, z], k) => {
    part(root, `torp_collar_${k}f`, ring, collarMat, drawn([x, y, z + collar.stand], ALONG_KEEL));
    part(root, `torp_collar_${k}a`, ring, collarMat, drawn([x, y, z - collar.stand], ALONG_KEEL));
  });
}

/**
 * A cargo hold — "wide cargo body" (UNIT — Harvester): four walls standing
 * on the deck, the two sides then the fore and aft ends `reach` either way
 * of the hold's centre, and a hazard stripe along the outside of each side
 * wall (`hold_<tag>_wall_p · _s · _f · _a · hold_<tag>_stripe_p · _s`). The
 * Harvester's export had one forward and one aft with a divider between.
 * No script calls it since #2029: walls standing on a deck are the law's
 * surface ship, and the Harvester's holds are a `casing` trunk under two
 * covers now.
 */
export function cargoHold(root, { grey, amber }, { tag, y, z, side, ends, stripe }) {
  flanks((s, sgn) =>
    part(root, `hold_${tag}_wall_${s}`, box(...side.size), grey, drawn([sgn * side.x, y, z]))
  );
  part(root, `hold_${tag}_wall_f`, box(...ends.size), grey, drawn([0, y, z + ends.reach]));
  part(root, `hold_${tag}_wall_a`, box(...ends.size), grey, drawn([0, y, z - ends.reach]));
  flanks((s, sgn) =>
    part(root, `hold_${tag}_stripe_${s}`, box(...stripe.size), amber, drawn([sgn * stripe.x, y, z]))
  );
}

/**
 * The bucket wheel — "external intake dredge gear" (UNIT — Harvester): the
 * wheel and its hub, drums turned across the beam by a quarter turn about
 * the export's z, and `count` buckets round the rim at `buckets.r` — a box
 * each, stood at its bearing from the bow round over the crown and turned
 * back by that bearing on its node, so every bucket's mouth faces the way
 * the wheel turns. parts.mjs prints the bearings past a half turn wrapped
 * into (−π, π]; they are the same rotations.
 */
export function bucketWheel(root, { black, rust, grey }, opts) {
  const { at, wheel, hub, buckets, cut: rule = METRE } = opts;
  const [x, y, z] = at;
  const acrossBeam = [0, 0, Math.PI / 2];
  drum(root, black, {
    name: 'dredge_wheel',
    radii: [wheel.r, wheel.r],
    length: wheel.width,
    cut: rule,
    ...drawn(at, acrossBeam),
  });
  drum(root, rust, {
    name: 'dredge_hub',
    radii: [hub.r, hub.r],
    length: hub.width,
    cut: rule,
    ...drawn(at, acrossBeam),
  });
  for (let i = 0; i < buckets.count; i++) {
    const a = (i * 2 * Math.PI) / buckets.count;
    part(
      root,
      `bucket_${i}`,
      box(...buckets.size),
      grey,
      drawn([x, y + buckets.r * Math.sin(a), z + buckets.r * Math.cos(a)], [-a, 0, 0])
    );
  }
}

/**
 * The conveyor from the wheel up to the crusher: the ramp pitched up on its
 * node with a rail a side pitched with it, `count` ribs across it climbing
 * `rise` and running `run` a rib from the first, and a leg a side under the
 * top (`conveyor_ramp · conveyor_rail_p · _s · conveyor_rib_0..3 ·
 * conveyor_leg_p · _s`). Numbers the Harvester's export's own. No script
 * calls it since #2029: `beltConveyor` below draws the same parts between
 * two points in the kit's frame.
 */
export function conveyor(root, { black, grey, rust }, { ramp, rails, ribs, legs }) {
  const pitched = [ramp.pitch, 0, 0];
  part(root, 'conveyor_ramp', box(...ramp.size), black, drawn(ramp.at, pitched));
  flanks((side, sgn) =>
    part(root, `conveyor_rail_${side}`, box(...rails.size), grey, drawn([sgn * rails.x, rails.y, rails.z], pitched))
  );
  for (let i = 0; i < ribs.count; i++)
    part(root, `conveyor_rib_${i}`, box(...ribs.size), rust, drawn([0, ribs.y + i * ribs.rise, ribs.z + i * ribs.run]));
  flanks((side, sgn) =>
    part(root, `conveyor_leg_${side}`, box(...legs.size), grey, drawn([sgn * legs.x, legs.y, legs.z]))
  );
}

/**
 * A sensor tower — "prominent sensor arrays and fixed hydrophone masts"
 * (UNIT — Cruiser): four legs, port fore, port aft, starboard fore,
 * starboard aft, `reach` either way of the tower's station; a brace low and
 * high; the platform; and the floodlight laid flat on it, which is where the
 * top-down bake can count it. The Cruiser stands one forward, the dish on a
 * boom ahead of its platform, and one aft under the hydrophones.
 */
export function sensorTower(root, { grey, rust, lampM }, { tag, z, legs, braces, platform, flood }) {
  flanks((side, sgn) =>
    [
      ['f', legs.reach],
      ['a', -legs.reach],
    ].forEach(([end, dz]) =>
      part(root, `tower_${tag}_leg_${side}${end}`, box(...legs.size), grey, drawn([sgn * legs.x, legs.y, z + dz]))
    )
  );
  part(root, `tower_${tag}_brace_lo`, box(...braces.lo.size), rust, drawn([0, braces.lo.y, z]));
  part(root, `tower_${tag}_brace_hi`, box(...braces.hi.size), rust, drawn([0, braces.hi.y, z]));
  part(root, `tower_${tag}_platform`, box(...platform.size), grey, drawn([0, platform.y, z]));
  part(root, `tower_${tag}_floodlight`, box(...flood.size), lampM, drawn([0, flood.y, z]));
}

/**
 * Light lines — "sustained glow from vents, sensor arrays and lit ports —
 * this is a loud ship and it looks it" (UNIT — Cruiser): a lit strip the
 * length of each hull tier, the port run written first and the starboard
 * run sharing its boxes, then the one across the stern (`lightline_low_p ·
 * _mid_p · _up_p · _low_s … · lightline_stern`). The export hung each
 * strip on the tier's flank under its deck plate, where the bake saw
 * nothing; since #890 the same box lies flat on the deck plate's outer
 * edge, its 0.5 across and 0.18 tall, and the strip is the tier's lit rim.
 * No script calls it since #2029: the one-hull Cruiser has no tiers, and
 * its six light lines along the hull are `seatedLamps`, the two astern
 * boxes on its tunnels' roofs.
 */
export function lightLines(root, lampM, { lines, stern }) {
  const strips = lines.map((l) => box(...l.size));
  flanks((side, sgn) =>
    lines.forEach((l, i) =>
      part(root, `lightline_${l.tag}_${side}`, strips[i], lampM, drawn([sgn * l.x, l.y, l.z]))
    )
  );
  part(root, 'lightline_stern', box(...stern.size), lampM, drawn(stern.at));
}

/* --------------------------------------------------------------------------
 * The Abyssal Submersible (#649). "Heavy segmented pressure carapace, folded
 * manipulator limbs" (docs/asset-prompts-3d.md, UNIT — Abyssal Submersible)
 * said the Klaxon's way: a banded pressure drum bolted shut at both ends, a
 * conning tower, two ballast tanks strapped on, four riveted patches, two
 * manipulator arms in frames of their own, and running lights. The export
 * is X-long, hyphenates every name and carries its own finishes, so its
 * builders place with kit `add` in the file's own frame — nothing is yawed —
 * and its palette was `ink`'s hyphenated set (`hullBlackHeavy`,
 * `ironGreyHeavy`, `oxideBrown`, `runningLight`; `submersibleInk` until
 * #888) until #891 folded the four onto the hull names that share their
 * hex — `hullBlack`, `ironGrey`, `oxideRust`, and `amberLamp`, whose
 * emissive the running light shared and whose base it took — at the
 * hulls' value; the part names keep their hyphens, as the file has them.
 *
 * #2029 rebuilt the hull in metres on `pressureHull`, `sail`, `sternFins`
 * and `shroudedScrew`, with `hullSheaths` for its end frames and `boltRing`
 * and `foldedManipulators` below. From
 * this section it keeps `ballastTanks`, `skids`, `hullLights` and
 * `glowLamps`, and every lamp keeps its hyphenated name. `bandedHull` is
 * the Beacon's alone now.
 * ------------------------------------------------------------------------ */

/**
 * Every drum on the Submersible is born on Y and laid along the keel by a
 * quarter turn about Z on its node, top astern.
 */
const LAID = [0, 0, Math.PI / 2];

/**
 * The pressure hull: the drum, a reinforcement band at each of `bands.x`,
 * and at each end the cap, its core, and a ring of `bolts.count` bolts at
 * `bolts.radius`, numbered from the crown round through starboard
 * (`pressure-hull · reinforcement-band-1..5 · end-cap-fore ·
 * end-cap-fore-core · bolt-fore-1..12 · end-cap-aft …`). Every part is a
 * buffer of its own, as the export carries them.
 */
export function bandedHull(root, { black, grey, brown }, { hull, bands, caps, bolts, cut: rule = METRE }) {
  // Every ring at its own radius (#919): the drum's, the bands' and the
  // caps' a step out from it, the cores' inside it, the bolts' their own.
  add(root, 'pressure-hull', cyl(hull.r, hull.r, hull.length, rule.round(hull.r)), black, [0, 0, 0], LAID);
  bands.x.forEach((x, i) =>
    add(root, `reinforcement-band-${i + 1}`, cyl(bands.r, bands.r, bands.width, rule.round(bands.r)), grey, [x, 0, 0], LAID)
  );
  for (const [end, sgn] of [
    ['fore', 1],
    ['aft', -1],
  ]) {
    add(root, `end-cap-${end}`, cyl(caps.r, caps.r, caps.width, rule.round(caps.r)), grey, [sgn * caps.x, 0, 0], LAID);
    add(
      root,
      `end-cap-${end}-core`,
      cyl(caps.core.r, caps.core.r, caps.core.width, rule.round(caps.core.r)),
      black,
      [sgn * caps.core.x, 0, 0],
      LAID
    );
    for (let k = 0; k < bolts.count; k++) {
      const a = (k * 2 * Math.PI) / bolts.count;
      add(
        root,
        `bolt-${end}-${k + 1}`,
        cyl(bolts.r, bolts.r, bolts.h, rule.round(bolts.r)),
        brown,
        [sgn * bolts.x, bolts.radius * Math.cos(a), bolts.radius * Math.sin(a)],
        LAID
      );
    }
  }
}

/**
 * The conning tower: base, tower and cap stacked; the dome light on the cap,
 * a short lit frustum facing up; the periscope mast and its head; and the
 * snorkel mast (`tower-base · tower · tower-cap · tower-dome-light ·
 * periscope-mast · periscope-head · snorkel-mast`). No script calls it
 * since #2029: the Submersible's tower is `sail`, its masts `deckPosts`.
 */
export function conningTower(root, { black, grey, brown, lampM }, opts) {
  const { base, tower, cap, dome, periscope, snorkel, cut: rule = METRE } = opts;
  add(root, 'tower-base', box(...base.size), black, base.at);
  add(root, 'tower', box(...tower.size), grey, tower.at);
  add(root, 'tower-cap', box(...cap.size), brown, cap.at);
  add(root, 'tower-dome-light', cyl(dome.rTop, dome.r, dome.h, rule.round(Math.max(dome.r, dome.rTop))), lampM, dome.at);
  add(root, 'periscope-mast', cyl(periscope.r, periscope.r, periscope.h, rule.round(periscope.r)), grey, periscope.at);
  add(root, 'periscope-head', box(...periscope.head.size), brown, periscope.head.at);
  add(root, 'snorkel-mast', cyl(snorkel.r, snorkel.r, snorkel.h, rule.round(snorkel.r)), brown, snorkel.at);
}

/**
 * Ballast tanks: a drum a side laid along the keel at `z` either beam, each
 * with a cap fore and aft and a strap aft and fore, port first, every ring
 * at the rule's count for its own radius (`ballast-tank-port ·
 * ballast-cap-fore-port · ballast-cap-aft-port · tank-strap-port-a ·
 * tank-strap-port-f · …-stb`).
 */
export function ballastTanks(root, { brown, grey, black }, { z, y, tank, caps, straps, cut: rule = METRE }) {
  const n = { tank: rule.round(tank.r), cap: rule.round(caps.r), strap: rule.round(straps.r) };
  for (const [side, sgn] of [
    ['port', -1],
    ['stb', 1],
  ]) {
    add(root, `ballast-tank-${side}`, cyl(tank.r, tank.r, tank.length, n.tank), brown, [tank.x, y, sgn * z], LAID);
    add(root, `ballast-cap-fore-${side}`, cyl(caps.r, caps.r, caps.width, n.cap), grey, [caps.fore, y, sgn * z], LAID);
    add(root, `ballast-cap-aft-${side}`, cyl(caps.r, caps.r, caps.width, n.cap), grey, [caps.aft, y, sgn * z], LAID);
    for (const [end, x] of [
      ['a', straps.aft],
      ['f', straps.fore],
    ])
      add(root, `tank-strap-${side}-${end}`, cyl(straps.r, straps.r, straps.width, n.strap), black, [x, y, sgn * z], LAID);
  }
}

/**
 * The pipework over the hull: a main run laid along the keel to an elbow, a
 * drop off its after end leaning `drop.lean` about Z, and a second run to a
 * second elbow on the other side of the tower, in the file's order
 * (`pipe-main · pipe-elbow-a · pipe-drop · pipe-main-2 · pipe-elbow-b`).
 * No script calls it since #2029: the Submersible lays its two runs on its
 * bands with `keelPipes`.
 */
export function deckPipework(root, { grey, brown }, opts) {
  const { main, elbowA, drop, main2, elbowB, cut: rule = METRE } = opts;
  add(root, 'pipe-main', cyl(main.r, main.r, main.length, rule.round(main.r)), grey, main.at, LAID);
  add(root, 'pipe-elbow-a', box(...elbowA.size), brown, elbowA.at);
  add(root, 'pipe-drop', cyl(drop.r, drop.r, drop.length, rule.round(drop.r)), grey, drop.at, [0, 0, drop.lean]);
  add(root, 'pipe-main-2', cyl(main2.r, main2.r, main2.length, rule.round(main2.r)), grey, main2.at, LAID);
  add(root, 'pipe-elbow-b', box(...elbowB.size), brown, elbowB.at);
}

/**
 * A riveted patch on the hull: the plate, a box turned `roll` about X on its
 * node, and four six-facet rivets turned with it — aft-port, fore-port,
 * aft-starboard, fore-starboard — each `rivet.inset.x` in from the plate's
 * ends and, along its depth, `inset.p` in from the port edge and `inset.s`
 * from the starboard, placed in the plate's own frame and carried through
 * its roll (`patch-1 · patch-1-rivetap · -rivetfp · -rivetas · -rivetfs`).
 *
 * Two things here are the export's and are kept because the approved model
 * does them. The plate's roll is its bearing round the hull *plus a quarter
 * turn*: the patch centre sits on the hull at radius 1.02, but the box
 * stands on edge, its depth radial and its thin face tangential, on all
 * four patches. And the rivets are not centred on the plate — the port pair
 * sits 0.07 in from its edge and the starboard pair 0.13, on every patch;
 * the insets are read off the four exports' sixteen rivets and reproduce
 * them to the fifth decimal. No script calls it since #2029: the
 * Submersible's four patches lie flat on its plates (`shellPlates`).
 */
export function rivetedPatch(root, { plate, rivet: rivetMat }, opts) {
  const { name, size, at, roll, rivet, cut: rule = METRE } = opts;
  add(root, name, box(...size), plate, at, [roll, 0, 0]);
  const [w, , d] = size;
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  const head = cyl(rivet.r, rivet.r, rivet.h, rule.round(rivet.r));
  for (const [tag, lz] of [
    ['p', -(d / 2 - rivet.inset.p)],
    ['s', d / 2 - rivet.inset.s],
  ])
    for (const [end, lx] of [
      ['a', -(w / 2 - rivet.inset.x)],
      ['f', w / 2 - rivet.inset.x],
    ])
      add(
        root,
        `${name}-rivet${end}${tag}`,
        head,
        rivetMat,
        [at[0] + lx, at[1] - lz * s, at[2] + lz * c],
        [roll, 0, 0]
      );
}

/**
 * A manipulator arm, folded: a frame at the shoulder (`manipulator-<side>`)
 * holding the shoulder block at its origin, the pin through it, the upper
 * arm rolled back along the hull, the elbow, the forearm rolled the other
 * way, the wrist, and the two claws yawed apart — every part placed inside
 * the frame by the export's own numbers, which are the same numbers on both
 * arms: the port arm is not the starboard one's reflection but the same arm
 * hung at −z. The exporter writes the frame back out under its name, which
 * is where the approved file has it. "Folded manipulator limbs". No script
 * calls it since #2029: `foldedManipulators` below stows the pair along the
 * bow quarters.
 */
export function manipulator(root, { grey, brown, black }, opts) {
  const { side, at, shoulder, pin, upperArm, elbow, forearm, wrist, claws, cut: rule = METRE } = opts;
  const frame = group(root, `manipulator-${side}`, { at });
  const hinge = [Math.PI / 2, 0, 0];
  add(frame, `shoulder-${side}`, box(...shoulder.size), grey);
  add(frame, `shoulder-pin-${side}`, cyl(pin.r, pin.r, pin.length, rule.round(pin.r)), brown, pin.at, hinge);
  add(frame, `upper-arm-${side}`, box(...upperArm.size), black, upperArm.at, [0, 0, upperArm.roll]);
  add(frame, `elbow-${side}`, cyl(elbow.r, elbow.r, elbow.length, rule.round(elbow.r)), grey, elbow.at, hinge);
  add(frame, `forearm-${side}`, box(...forearm.size), black, forearm.at, [0, 0, forearm.roll]);
  add(frame, `wrist-${side}`, box(...wrist.size), brown, wrist.at);
  add(frame, `claw-a-${side}`, box(...claws.size), grey, claws.a, [0, claws.yaw, 0]);
  add(frame, `claw-b-${side}`, box(...claws.size), grey, claws.b, [0, -claws.yaw, 0]);
}

/**
 * The screw: a torus of a shroud yawed across the keel, the hub drawn in
 * astern, each at the rule's count, and four blades of a box each, a quarter
 * turn apart about the keel and every one pitched `blades.pitch` about Y
 * (`prop-shroud · prop-hub · prop-blade-1..4`). parts.mjs prints the fourth
 * blade's three-quarter turn as −π/2; it is the same rotation. No script
 * calls it since #2029: the Submersible's screw is `shroudedScrew`.
 */
export function submersibleScrew(root, { grey, brown, black }, opts) {
  const { at, shroud, hub, blades, cut: rule = METRE } = opts;
  const ring = torus(shroud.R, shroud.tube, rule.round(shroud.tube), rule.round(shroud.R + shroud.tube));
  add(root, 'prop-shroud', ring, grey, at, [0, Math.PI / 2, 0]);
  add(root, 'prop-hub', cyl(hub.radii[0], hub.radii[1], hub.length, rule.round(Math.max(...hub.radii))), brown, at, LAID);
  for (let i = 0; i < blades.count; i++)
    add(root, `prop-blade-${i + 1}`, box(...blades.size), black, at, [
      (i * 2 * Math.PI) / blades.count,
      blades.pitch,
      0,
    ]);
}

/**
 * Dive planes: an aft plane and a fore plane a side, port first, each pair
 * its own size and plate. No script calls it since #2029: the Submersible's
 * after planes are `sternFins` and its fore planes stand on its sail.
 */
export function divePlanes(root, { grey, brown }, { aft, fore }) {
  for (const [side, sgn] of [
    ['port', -1],
    ['stb', 1],
  ]) {
    add(root, `dive-plane-aft-${side}`, box(...aft.size), grey, [aft.x, aft.y, sgn * aft.z]);
    add(root, `dive-plane-fore-${side}`, box(...fore.size), brown, [fore.x, fore.y, sgn * fore.z]);
  }
}

/** Landing skids: a runner a side under the tanks on a fore and an aft leg, port first. */
export function skids(root, { brown, black }, { z, skid, legs }) {
  for (const [side, sgn] of [
    ['port', -1],
    ['stb', 1],
  ]) {
    add(root, `skid-${side}`, box(...skid.size), brown, [skid.x, skid.y, sgn * z]);
    add(root, `skid-leg-f-${side}`, box(...legs.size), black, [legs.fore, legs.y, sgn * z]);
    add(root, `skid-leg-a-${side}`, box(...legs.size), black, [legs.aft, legs.y, sgn * z]);
  }
}

/**
 * The lights: four running lights a side along the hull line, port first, a
 * box each; the strip on the tower's starboard face; and the aft beacon, a
 * lit frustum standing on the stern. With the nose viewport and the tower
 * dome, the whole light of a hull that idles at SIG 22.
 */
export function hullLights(root, lampM, { running, strip, beacon, cut: rule = METRE }) {
  // `running.at` names a light out of its rank — `{ 'stb-4': [x, y, z] }` —
  // for the one the Submersible remounts over a repair patch (#890); the
  // rank itself is unmoved and the Barge passes none.
  const moved = running.at ?? {};
  // `running.on` names, the same way, a light seated on the skin it was hung
  // beside: the box is laid on the nearest of the parts named, half its
  // height proud and tilted with the facet (kit.mjs `seat`) — the
  // Submersible's fourth light a side, 0.5 and 0.24 m off the pressure hull
  // where the other six sit into it (#907).
  const rested = running.on ?? {};
  for (const [side, sgn] of [
    ['port', -1],
    ['stb', 1],
  ])
    running.stations.forEach((x, i) => {
      const tag = `${side}-${i + 1}`;
      const at = moved[tag] ?? [x, running.y, sgn * running.z];
      const rest = rested[tag] && seat(root, rested[tag], at, { stand: running.size[1] / 2 });
      add(
        root,
        `running-light-${tag}`,
        box(...running.size),
        lampM,
        rest ? rest.at : at,
        rest ? rest.rot : [0, 0, 0]
      );
    });
  // The Baffle Barge's six running lights are this rank in this order and
  // nothing else of it (#652), so the strip and the beacon are optional.
  if (strip) add(root, 'tower-light-strip', box(...strip.size), lampM, strip.at);
  if (beacon)
    add(
      root,
      'aft-beacon',
      cyl(beacon.rTop, beacon.r, beacon.h, rule.round(Math.max(beacon.r, beacon.rTop))),
      lampM,
      beacon.at
    );
}

/**
 * Two point lights the export carries as `KHR_lights_punctual` nodes, one
 * either beam (`glow-port · glow-stb`). No mesh, so nothing any gate reads —
 * but the file has them and a loader instantiates them, so the port writes
 * them back with the colour, intensity and range the export's own. r169's
 * exporter writes a `PointLight` exactly as r184 wrote these.
 */
export function glowLamps(root, { color, intensity, range, lamps }) {
  for (const [name, at] of lamps) pointLight(root, { name, color, intensity, range, at });
}

/* --------------------------------------------------------------------------
 * The Chorister (#649): the cohort hull — "three overlapping segments over a
 * pressure bladder" (docs/asset-prompts-3d.md, UNIT — Chorister) said the
 * Klaxon's way: three riveted cans on a keel, the middle one the fattest and
 * in newer plate, a bow block with a ram, a stern block with the screw in
 * its shroud, and a spine-gun off the centreline. An r169 export of the
 * early pass, X-long like the Tender's, so its builders place with kit
 * `add` in the file's own frame and nothing is yawed; every one of its
 * cylinders is born on Y and laid along +X by −π/2 about Z on its node, top
 * to the bow.
 *
 * #2029 redrew the Chorister on one pressure hull, the three segments two
 * `hullSheaths` and the bare hull between them, and it keeps `ramCone` and
 * `spineGun` from here. `cans` and `tailScrew` are the Acolyte's, the
 * Lure's, the Thurible's and the Verger's; `keelPipes` lays the Acolyte's,
 * the Verger's and the Submersible's runs.
 * ------------------------------------------------------------------------ */

const TO_BOW = [0, 0, -Math.PI / 2];

/**
 * The cans: a drum each at the rule's count (`cut`, #919; the file's
 * twelve), centred at `x` on the keel in its own plate, capped fore and aft
 * with a frustum in older plate drawn in to `cap.tip` of the can's radius
 * and standing `cap.proud` past the can's end, and five rivets along its
 * crown at `pitch`, `rivet.proud` above the plate — numbered by their place
 * in the file, the way the Bulwark and the Tender count theirs (`can_0 ·
 * can_cap_0f · can_cap_0a · rivet_3..7 · can_1 …`), a box each. The crown
 * is where the count puts it: a vertex at twelve, the middle of a plate at
 * eight and ten (`crownOnX`), so the rivets come down with it.
 */
export function cans(root, { rust, grey }, { cans: list, cap, rivet, cut: rule = METRE }) {
  list.forEach(({ mat, x, r, length, pitch, rivets = true }, i) => {
    const n = rule.round(r);
    add(root, `can_${i}`, cyl(r, r, length, n), mat, [x, 0, 0], TO_BOW);
    const reach = length / 2 + cap.proud;
    add(root, `can_cap_${i}f`, cyl(cap.tip * r, r, cap.length, n), rust, [x + reach, 0, 0], TO_BOW);
    add(root, `can_cap_${i}a`, cyl(r, cap.tip * r, cap.length, n), rust, [x - reach, 0, 0], TO_BOW);
    // A can whose crown carries something else — the Verger's deck walk on
    // its frames, its listening turret — says `rivets: false` and rivets
    // its shoulders instead (`flankRivets`); the Chorister's three said
    // nothing and kept their five until #2029 (#1438).
    if (!rivets) return;
    const crown = crownOnX(r, n);
    for (let k = -2; k <= 2; k++)
      add(root, `rivet_${root.children.length}`, box(...rivet.size), grey, [x + k * pitch, crown + rivet.proud, 0]);
  });
}

/** Pipe runs laid along the keel, `[name, r, length, at]` each, at the rule's count — two, neither where the other is. */
export function keelPipes(root, mat, { pipes, cut: rule = METRE }) {
  pipes.forEach(([name, r, length, at]) => add(root, name, cyl(r, r, length, rule.round(r)), mat, at, TO_BOW));
}

/** The ram: a cone at the rule's count drawn to a point ahead of the bow block (`bow_ram`). */
export function ramCone(root, mat, { r, length, at, cut: rule = METRE }) {
  add(root, 'bow_ram', cyl(0, r, length, rule.round(r)), mat, at, TO_BOW);
}

/** The tail screw: a shroud and a hub on one axis astern, each at the rule's count (`prop_shroud · prop_hub`). */
export function tailScrew(root, { grey, black }, { at, shroud, hub, cut: rule = METRE }) {
  add(root, 'prop_shroud', cyl(shroud.r, shroud.r, shroud.length, rule.round(shroud.r)), grey, at, TO_BOW);
  add(root, 'prop_hub', cyl(hub.r, hub.r, hub.length, rule.round(hub.r)), black, at, TO_BOW);
}

/**
 * The spine-gun: its mount block on the crown and the gun, a tube at the
 * rule's count drawn in toward the muzzle, laid forward off it (`gun_mount ·
 * gun`).
 */
export function spineGun(root, { grey, black }, { mount, gun, cut: rule = METRE }) {
  add(root, 'gun_mount', box(...mount.size), grey, mount.at);
  add(root, 'gun', cyl(gun.radii[0], gun.radii[1], gun.length, rule.round(Math.max(...gun.radii))), black, gun.at, TO_BOW);
}

/* --------------------------------------------------------------------------
 * The Foundry, the Nodule Refinery, the Bastion and the Baffle Barge (#652,
 * off #540 Phase 3): the Klaxon's four remaining approved structures. The
 * first three are the earlier authoring pass the Sentinel Turret came from
 * and share nothing with the other navies' Foundries, Refineries and
 * Bastions — the turret's bolted raft and riveted drum grown into a riveted
 * hall with gantry cranes, a rank of silos with a crusher, a ribbed dome
 * with docking collars; the fourth is the navy's own signature structure.
 * Two of the four are Z-long exports (the Foundry and the Bastion) and two
 * are X-long (the Refinery and the Barge), and one vocabulary — a banded
 * tank, a pipe stood between two points, a work lamp on a post — sits on
 * both kinds of file, so every builder here takes a `put` that says which
 * frame it lands in, and is written once. Every number is the approved
 * export's own, read off parts.mjs, and every oddity is carried across
 * rather than corrected (#540); the builder that carries one says so.
 * ------------------------------------------------------------------------ */

/**
 * The frame a structure builder lands its parts in, as `put(root, name,
 * geo, mat, t, e, s)` with every argument the export's own — translation,
 * XYZ Euler and scale. `alongZ` is a Z-long export's: kit `part` and
 * `drawn`, the one yaw, the way the Sentinel Turret and the shared kinds
 * are built. `inFrame` is an X-long export's: kit `add` in the file's own
 * frame, nothing turned, the way the Submersible and the Choristers are.
 */
export const alongZ = (root, name, geo, mat, t, e, s) => part(root, name, geo, mat, drawn(t, e, s));
export const inFrame = (root, name, geo, mat, t, e, s) => add(root, name, geo, mat, t, e, s);
// Each placer knows its frame, for a lamp seated rather than placed: `kit`
// turns the file's translation into the kit's, which is the frame `seat`
// works in, and `frame.place` lays the seated placement down through the
// same `part` or `add` the placer itself uses (kit.mjs `zLong`, `xLong`).
alongZ.kit = (t) => drawn(t).at;
alongZ.frame = zLong;
inFrame.kit = (t) => t;
inFrame.frame = xLong;

/**
 * A lamp seated through a placer: the file's station `t` becomes the seed,
 * `seat` finds the surface among `on`, and the part is laid down in the
 * placer's frame with the placement it returns (#907). `opts` are `seat`'s
 * — `drop` for a fixture dropped onto what is under its station, nearest
 * otherwise. What every structure lamp below that was hung a few
 * centimetres off its fitting goes through.
 */
function putSeated(root, put, name, geo, mat, on, t, opts) {
  const { at, rot } = seat(root, on, put.kit(t), opts);
  return put.frame.place(root, name, geo, mat, { at, rot });
}

/*
 * The Baffle Barge's palette was `bargeInk` until #888: the Submersible's
 * four hyphenated finishes and two of its own, the foam and the hazard
 * paint. Five of the six folded onto the hull names with #891 (`hullBlack`,
 * `ironGrey`, `oxideRust`, `amberLamp`, `hazardAmber`); the foam is
 * `baffleFoam`, the navy's own, hyphen gone.
 */

/**
 * A pipe stood between two points of the export's frame: at their
 * midpoint, `length` their distance, turned by the one rotation that
 * carries +Y onto the run (three's `setFromUnitVectors`) — the turret's
 * `feed_pipe` rule, which every pipe on the Refinery and the Bastion
 * follows, each from a round point to a round point. The export's own
 * midpoints and lengths fall out of the same arithmetic, to the bit.
 */
export function pipeBetween(root, put, mat, { name, from, to, r, cut: rule = METRE }) {
  const facets = rule.round(r);
  const A = new THREE.Vector3(...from);
  const B = new THREE.Vector3(...to);
  const run = B.clone().sub(A);
  const e = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize()),
    'XYZ'
  );
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  put(root, name, cyl(r, r, run.length(), facets), mat, mid, [e.x, e.y, e.z]);
}

/**
 * A ballast tank with a reinforcing band round it: a drum and, where the
 * file fits one, a torus of `band.R` by `band.t` at the same point under
 * the same turn, each at the rule's count (`cut`, #919; the files' nine and
 * five by ten) (`ballast · ballast_band` on the Refinery, `ballast_a ·
 * ballast_a_band` on the Bastion, whose `ballast_b` has none).
 * `ballastBlisters` and `ballastPair` above are hulls' pairs along the
 * keel; a structure's tank lies where it was dropped.
 */
export function bandedTank(root, put, { tank, band: bandMat }, opts) {
  const { name, at, r, length, rot, band, cut: rule = METRE } = opts;
  put(root, name, cyl(r, r, length, rule.round(r)), tank, at, rot);
  if (band)
    put(
      root,
      `${name}_band`,
      torus(band.R, band.t, rule.round(band.t), rule.round(band.R + band.t)),
      bandMat,
      at,
      rot
    );
}

/* -- The Foundry: "unit production hall with a recessed launch bay and
 *    gantry cranes" — a Z-long export, every builder through `alongZ`. -- */

/**
 * The foundation: the slab on the seabed, the step it stands on in older
 * plate, and an anchor pylon at each corner — fore then aft, port then
 * starboard (`foundation_slab · foundation_step · anchor_pylon_pf · _sf ·
 * _pa · _sa`). The step is wider than the slab and sinks a tenth into the
 * ground.
 */
export function foundationSlab(root, put, { black, rust }, { slab, step, pylons }) {
  put(root, 'foundation_slab', box(...slab.size), black, slab.at);
  put(root, 'foundation_step', box(...step.size), rust, step.at);
  for (const [end, z] of [
    ['f', pylons.fore],
    ['a', pylons.aft],
  ])
    flanks((side, sgn) =>
      put(root, `anchor_pylon_${side}${end}`, box(...pylons.size), rust, [
        sgn * pylons.x,
        pylons.y,
        z,
      ])
    );
}

/**
 * The production hall: the body on its plinth under its roof and ridge,
 * the gable closing the bay end, the lintel over the bay mouth, and a rank
 * of ribs down each flank — port then starboard at every station, which is
 * how the file interleaves them (`hall_body · hall_plinth · hall_roof ·
 * hall_roof_ridge · hall_gable · bay_lintel · rib_p0 · rib_s0 · rib_p1 …`).
 * A box each; nothing shared.
 */
export function productionHall(root, put, { grey, black }, opts) {
  const { body, plinth, roof, ridge, gable, lintel, ribs } = opts;
  put(root, 'hall_body', box(...body.size), grey, body.at);
  put(root, 'hall_plinth', box(...plinth.size), black, plinth.at);
  put(root, 'hall_roof', box(...roof.size), black, roof.at);
  put(root, 'hall_roof_ridge', box(...ridge.size), grey, ridge.at);
  put(root, 'hall_gable', box(...gable.size), grey, gable.at);
  put(root, 'bay_lintel', box(...lintel.size), black, lintel.at);
  ribs.stations.forEach((z, i) =>
    flanks((side, sgn) =>
      put(root, `rib_${side}${i}`, box(...ribs.size), black, [sgn * ribs.x, ribs.y, z])
    )
  );
}

/**
 * The hall's two stacks: a frustum in older plate with the hazard band
 * ringed round it, and a second, shorter, in black with no band, each at
 * the rule's count (`stack_a · stack_a_band · stack_b`). `stack` and
 * `stackBand` above are the Tender's and the Bulwark's in the X-long frame.
 */
export function hallStacks(root, put, { rust, amber, black }, { a, band, b, cut: rule = METRE }) {
  put(root, 'stack_a', cyl(a.radii[0], a.radii[1], a.h, rule.round(Math.max(...a.radii))), rust, a.at);
  put(root, 'stack_a_band', cyl(band.r, band.r, band.h, rule.round(band.r)), amber, band.at);
  put(root, 'stack_b', cyl(b.radii[0], b.radii[1], b.h, rule.round(Math.max(...b.radii))), black, b.at);
}

/** Two roof vents, a box each, one older plate and one black (`roof_vent_a · roof_vent_b`). */
export function roofVents(root, put, { rust, black }, { a, b }) {
  put(root, 'roof_vent_a', box(...a.size), rust, a.at);
  put(root, 'roof_vent_b', box(...b.size), black, b.at);
}

/**
 * "Visibly patchworked repairs, older armour showing through newer plate":
 * a rank of patches, `[name, plate, size, at]` each, a thin box in the
 * plate named — older under newer, none the size of its opposite, on the
 * flanks, the roof and the gable as the file scatters them.
 */
export function repairPatches(root, put, mats, { patches }) {
  for (const [name, plate, size, at] of patches) put(root, name, box(...size), mats[plate], at);
}

/**
 * "A recessed launch bay … the forge light across the bay and at its
 * mouth": the bay walls a side and the wall closing it aft, the sill
 * across its mouth, an apron a side with a hazard stripe along it, the lit
 * forge floor and back wall, a lit rim strip along each wall and one across
 * the front, a lit seam down each eave of the hall roof, and the strip
 * under the gable — in that order, the file's (`bay_wall_p · _s · _aft ·
 * bay_sill · apron_p · _s · apron_stripe_p · _s · forge_floor ·
 * forge_backwall · bay_rim_strip_p · _s · _fwd · roof_seam_p · _s ·
 * gable_strip`). The roof seams are the hall's and the file writes them
 * with the bay's light, so this does. Every lamp is `amber_lamp` at 3.5,
 * the scout's; the forge floor faces up and is most of what the bake sees
 * of SIG 25.
 */
export function launchBay(root, put, { grey, black, amber, lampM }, opts) {
  const { walls, aft, sill, aprons, stripes, floor, backwall, rim, seams, gableStrip } = opts;
  flanks((side, sgn) =>
    put(root, `bay_wall_${side}`, box(...walls.size), grey, [sgn * walls.x, walls.y, walls.z])
  );
  put(root, 'bay_wall_aft', box(...aft.size), black, aft.at);
  put(root, 'bay_sill', box(...sill.size), black, sill.at);
  flanks((side, sgn) =>
    put(root, `apron_${side}`, box(...aprons.size), black, [sgn * aprons.x, aprons.y, aprons.z])
  );
  flanks((side, sgn) =>
    put(root, `apron_stripe_${side}`, box(...stripes.size), amber, [
      sgn * stripes.x,
      stripes.y,
      stripes.z,
    ])
  );
  put(root, 'forge_floor', box(...floor.size), lampM, floor.at);
  put(root, 'forge_backwall', box(...backwall.size), lampM, backwall.at);
  flanks((side, sgn) =>
    put(root, `bay_rim_strip_${side}`, box(...rim.side.size), lampM, [
      sgn * rim.side.x,
      rim.side.y,
      rim.side.z,
    ])
  );
  put(root, 'bay_rim_strip_fwd', box(...rim.fwd.size), lampM, rim.fwd.at);
  // The seams run along the eaves, flush against the roof slab's edge at its
  // own height, where the chart sees their whole length. The approved file
  // had them inside the slab, where no bake sees them, and #890 clad them;
  // #893 moved them to the eave and relit them.
  flanks((side, sgn) =>
    put(root, `roof_seam_${side}`, box(...seams.size), lampM, [sgn * seams.x, seams.y, seams.z])
  );
  put(root, 'gable_strip', box(...gableStrip.size), lampM, gableStrip.at);
}

/**
 * "Gantry cranes": a rail a side along the bay aprons, then each crane in
 * turn — a leg a side, the bridge across them, its chord, the trolley and
 * the hook under it at the trolley's own station, the hazard stripe on the
 * bridge's bay face and the flood patch under the bridge (`crane_rail_p ·
 * _s · crane_fwd_leg_p · _s · crane_fwd_bridge · _bridge_chord · _trolley ·
 * _hook · _stripe · _floodpatch · crane_aft_…`). The forward trolley is
 * run out to starboard and the after one to port, as the file has them.
 * `derrickRig` above is the Tender's swung boom; a gantry bridges.
 */
export function gantryCranes(root, put, { grey, black, rust, amber, lampM }, opts) {
  const { rails, cranes, legs, bridge, chord, trolley, hook, stripe, flood } = opts;
  flanks((side, sgn) =>
    put(root, `crane_rail_${side}`, box(...rails.size), grey, [sgn * rails.x, rails.y, rails.z])
  );
  for (const { tag, z, trolley: tx } of cranes) {
    flanks((side, sgn) =>
      put(root, `crane_${tag}_leg_${side}`, box(...legs.size), grey, [sgn * legs.x, legs.y, z])
    );
    put(root, `crane_${tag}_bridge`, box(...bridge.size), grey, [0, bridge.y, z]);
    put(root, `crane_${tag}_bridge_chord`, box(...chord.size), black, [0, chord.y, z]);
    put(root, `crane_${tag}_trolley`, box(...trolley.size), black, [tx, trolley.y, z]);
    put(root, `crane_${tag}_hook`, box(...hook.size), rust, [tx, hook.y, z]);
    put(root, `crane_${tag}_stripe`, box(...stripe.size), amber, [0, stripe.y, z + stripe.proud]);
    // The flood patch is the crane's lamp: a lit bar the bridge's length
    // laid along the top of its chord, where the chart sees it. The
    // approved file hung it under the bridge, where nothing did, and #890
    // clad it; #893 raised it onto the chord and relit it.
    put(root, `crane_${tag}_floodpatch`, box(...flood.size), lampM, [0, flood.y, z]);
  }
}

/**
 * The tanks along the hall's flanks: two to port, one over the other in
 * black and older plate, strapped twice; one to starboard in older plate
 * with a black cap drawn in on its forward end (`tank_p1 · tank_p2 ·
 * tank_strap_a · tank_strap_b · tank_s1 · tank_s_cap`). Drums at the rule's
 * count (`cut`, #919; the file's eighteen) laid along the export's z by the
 * same quarter turn the shared kinds put on a keel drum. No pair on this
 * hall matches its opposite.
 */
export function sideTanks(root, put, { black, rust, grey }, opts) {
  const { p1, p2, straps, s1, sCap, cut: rule = METRE } = opts;
  put(root, 'tank_p1', cyl(p1.r, p1.r, p1.length, rule.round(p1.r)), black, p1.at, ALONG_KEEL);
  put(root, 'tank_p2', cyl(p2.r, p2.r, p2.length, rule.round(p2.r)), rust, p2.at, ALONG_KEEL);
  for (const [tag, z] of [
    ['a', straps.a],
    ['b', straps.b],
  ])
    put(root, `tank_strap_${tag}`, box(...straps.size), grey, [straps.x, straps.y, z]);
  put(root, 'tank_s1', cyl(s1.r, s1.r, s1.length, rule.round(s1.r)), rust, s1.at, ALONG_KEEL);
  put(
    root,
    'tank_s_cap',
    cyl(sCap.radii[0], sCap.radii[1], sCap.length, rule.round(Math.max(...sCap.radii))),
    black,
    sCap.at,
    ALONG_KEEL
  );
}

/**
 * The hall's pipework: a run a side laid across the export's x — a pipe at
 * the rule's count rolled a quarter turn about z, `[name, plate, r, length,
 * at]` each, port in older plate and starboard in black, neither at the
 * other's height or station — then the down pipe standing beside the gable
 * and the elbow at its foot (`pipe_p_run · pipe_s_run · pipe_gable_down ·
 * pipe_gable_elbow`).
 */
export function hallPipes(root, put, mats, { runs, down, elbow, cut: rule = METRE }) {
  for (const [name, plate, r, length, at] of runs)
    put(root, name, cyl(r, r, length, rule.round(r)), mats[plate], at, [0, 0, Math.PI / 2]);
  put(root, 'pipe_gable_down', cyl(down.r, down.r, down.h, rule.round(down.r)), mats.rust, down.at);
  put(root, 'pipe_gable_elbow', box(...elbow.size), mats.rust, elbow.at);
}

/* -- The Nodule Refinery: "a rank of upright silos with conveyor and
 *    crusher machinery" — an X-long export, every builder through
 *    `inFrame`. -- */

/**
 * The platform: the slab, the skirt under it in older plate, the working
 * apron beside it, two lit stripes across the apron and the pad between
 * them (`platform · platform_skirt · apron · apron_stripe_1 · _2 ·
 * apron_pad`). The stripes are `amber_lamp` (`work_lamp` until #891), laid
 * flat where the bake can count them — "floodlit working surfaces".
 */
export function refineryPlatform(root, put, { black, rust, grey, lampM }, opts) {
  const { platform, skirt, apron, stripes, pad } = opts;
  put(root, 'platform', box(...platform.size), black, platform.at);
  put(root, 'platform_skirt', box(...skirt.size), rust, skirt.at);
  put(root, 'apron', box(...apron.size), grey, apron.at);
  stripes.x.forEach((x, i) =>
    put(root, `apron_stripe_${i + 1}`, box(...stripes.size), lampM, [x, stripes.y, stripes.z])
  );
  put(root, 'apron_pad', box(...pad.size), black, pad.at);
}

/**
 * "A rank of upright silos": each a frustum standing on the platform top
 * (`base`), its cap a cone to a point sat `cap.lift` above the silo's top,
 * a torus of a band round it `band.at` of its height up, and a work lamp
 * `lamp.above` its top, each at the rule's count (`cut`, #919; the file's
 * nine, nine, five by ten and six by four) — silo by silo in the file's
 * order, then the one patch of older plate on the second (`silo_1 ·
 * silo_cap_1 · silo_band_1 · silo_lamp_1 · silo_2 … · silo_patch`). The
 * heights alternate short, tall, short, tall; each cap's base sits 0.005
 * into its silo's top.
 */
export function siloRank(root, put, { grey, black, rust, lampM }, opts) {
  const { silos, z, base, radii, cap, band, lamp, patch, cut: rule = METRE } = opts;
  const facets = rule.round(Math.max(...radii));
  const bandRing = torus(band.R, band.t, rule.round(band.t), rule.round(band.R + band.t));
  silos.forEach(({ x, h }, i) => {
    const n = i + 1;
    put(root, `silo_${n}`, cyl(radii[0], radii[1], h, facets), grey, [x, base + h / 2, z]);
    put(root, `silo_cap_${n}`, cyl(0, cap.r, cap.h, rule.round(cap.r)), black, [x, base + h + cap.lift, z]);
    put(root, `silo_band_${n}`, bandRing, rust, [x, base + band.at * h, z], [Math.PI / 2, 0, 0]);
    put(root, `silo_lamp_${n}`, lampOrb(lamp.r, rule), lampM, [x, base + h + lamp.above, z]);
  });
  put(root, 'silo_patch', box(...patch.size), rust, patch.at);
}

/**
 * "Crusher machinery": the hall, its roof in older plate, the lit intake
 * on its face with a rank of teeth above and below, the stack leaning
 * `stack.lean` off plumb — a frustum at the rule's count, the file's seven
 * — and the lamp at its throat (`crusher_hall · crusher_roof · crusher_intake · crusher_teeth_top
 * · crusher_teeth_bot · crusher_stack · crusher_stack_lamp`). The intake is
 * `amber_lamp` at the file's 1.1 (`port_glow` until #891), `intake.size`
 * deep from the hall's face: the export drew it
 * a tenth deep, a panel the bake never saw, and the Refinery draws it 0.4
 * since #890, a lit throat whose top face shows past the upper teeth.
 */
export function crusherHall(root, put, { black, rust, glow, grey, lampM }, opts) {
  const { hall, roof, intake, teeth, stack, lamp, cut: rule = METRE } = opts;
  put(root, 'crusher_hall', box(...hall.size), black, hall.at);
  put(root, 'crusher_roof', box(...roof.size), rust, roof.at);
  put(root, 'crusher_intake', box(...intake.size), glow, intake.at);
  put(root, 'crusher_teeth_top', box(...teeth.size), grey, [teeth.x, teeth.top, teeth.z]);
  put(root, 'crusher_teeth_bot', box(...teeth.size), grey, [teeth.x, teeth.bot, teeth.z]);
  put(
    root,
    'crusher_stack',
    cyl(stack.radii[0], stack.radii[1], stack.h, rule.round(Math.max(...stack.radii))),
    rust,
    stack.at,
    [0, 0, stack.lean]
  );
  put(root, 'crusher_stack_lamp', lampOrb(lamp.r, rule), lampM, lamp.at);
}

/**
 * A conveyor: the belt, a box as long as the run from `from` to `to`, at
 * their midpoint and turned by three's `lookAt` so its +z looks up the
 * belt — not `setFromUnitVectors`: the file keeps the belt's width level
 * — and the lit line down it, `line.frac` of the length and `line.width`
 * of the width, `line.lift` straight up (`conveyor_<name> ·
 * conveyor_<name>_line`). The apron belt climbs to the crusher and the
 * silo belt from it; each writes its midpoint from its ends, so the
 * export's own 0.14999999999999997 falls out.
 */
export function conveyorRun(root, put, { belt, line: lineMat }, opts) {
  const { name, from, to, width, t = 0.14, line = {} } = opts;
  const { frac = 0.96, width: wf = 0.4, t: lt = 0.04, lift = 0.09 } = line;
  const A = new THREE.Vector3(...from);
  const B = new THREE.Vector3(...to);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const length = A.distanceTo(B);
  // Object3D.lookAt for a non-camera is Matrix4.lookAt(target, position, up).
  const look = new THREE.Matrix4().lookAt(B, mid, new THREE.Vector3(0, 1, 0));
  const e = new THREE.Euler().setFromRotationMatrix(look, 'XYZ');
  const rot = [e.x, e.y, e.z];
  put(root, `conveyor_${name}`, box(width, t, length), belt, mid.toArray(), rot);
  put(
    root,
    `conveyor_${name}_line`,
    box(width * wf, lt, length * frac),
    lineMat,
    [mid.x, mid.y + lift, mid.z],
    rot
  );
}

/** The conveyors' legs: a box each, `[at, height]`, numbered from one (`leg_1..3`). */
export function conveyorLegs(root, put, grey, { width, legs }) {
  legs.forEach(([at, h], i) => put(root, `leg_${i + 1}`, box(width, h, width), grey, at));
}

/**
 * A flood mast: a post at the rule's count (the file's five) and the lamp
 * bank on its head, turned to look where the file points it
 * (`flood_<tag>_mast · flood_<tag>_bank`).
 * The silo mast writes its bank before its post, alone of the four
 * (`bankFirst`); that is the file's order and the port keeps it. Three of
 * the banks look down and out at 0.5 of pitch and the fourth at 0.4; two
 * are yawed past a right angle, which parts.mjs prints as the wrapped
 * triple and three composes to the same turn.
 */
export function floodMast(root, put, { black, lampM }, opts) {
  const { tag, at, mast, bank, bankFirst = false, cut: rule = METRE } = opts;
  const [x, , z] = at;
  const sides = rule.round(Math.max(...mast.radii));
  const post = () =>
    put(root, `flood_${tag}_mast`, cyl(mast.radii[0], mast.radii[1], mast.h, sides), black, [
      x,
      mast.y,
      z,
    ]);
  const lamp = () =>
    put(root, `flood_${tag}_bank`, box(...bank.size), lampM, [x, bank.y, z], bank.rot);
  if (bankFirst) {
    lamp();
    post();
  } else {
    post();
    lamp();
  }
}

/** A row of work lamps along a line: `count` orbs of `r` from `from` at `pitch` along x (`apron_lamp_1..5`). */
export function lampRow(root, put, lampM, opts) {
  const { name, r, from, pitch, count, y, z, on = null, cut: rule = METRE } = opts;
  // With `on`, each orb is dropped onto the part named at its station, half
  // its radius in (`putSeated`): the Refinery's five apron lamps stood 0.03 of a
  // unit — 1.1 m at its scale — over the apron they light (#907).
  for (let i = 0; i < count; i++) {
    const t = [from + pitch * i, y, z];
    const orb = lampOrb(r, rule);
    if (on) putSeated(root, put, `${name}_${i + 1}`, orb, lampM, on, t, { stand: r, sink: r / 2, drop: true });
    else put(root, `${name}_${i + 1}`, orb, lampM, t);
  }
}

/* -- The Bastion: "a large pressure dome with visible reinforcement ribs,
 *    docking collars and external pipework" — a Z-long export, every
 *    builder through `alongZ`. -- */

/**
 * The dome: the foundation and skirt, the dome itself — a hemisphere
 * squashed `dome.squash` in height and yawed `dome.yaw` on its foot so no
 * seam lies on an axis — `ribs.count` ribs over it, each a half torus stood
 * on end and yawed its share of a half turn, squashed with the dome; the
 * cap on the crown in older plate and the beacon over it, an orb of the
 * work lamp (`foundation · dome_skirt · dome · dome_rib_1..6 · dome_cap ·
 * beacon`). Every count is the rule's (`cut`, #919): the file drew the
 * foundation and skirt ten-sided, the dome twelve by seven, the ribs five by
 * eighteen over the half turn, the cap eight and the beacon eight by five,
 * and at 440 m the Klaxon's rule cuts the lot at its fourteen, the dome four
 * rows deep over its quarter and each rib seven over its half.
 *
 * A rib's outer radius is 2.51 against the dome's 2.4, and it is centred
 * 0.02 higher — the file's — and the rib stands off the dome by that 0.11
 * at a vertex. A seven-segment half ring sags between its vertices by
 * `(R + t)(1 − cos(π/14))`, 0.063 of a unit — a fortieth of the radius,
 * 3.2 m at 440 — where the eighteen-segment one sagged 0.010, so a rib cut
 * to the file's radius would sink to 0.07 proud at a chord's middle and
 * read as half buried. Each rib is set out by that sag, so its chords'
 * middles sit at the file's radius, 2.42, and its vertices a sag further
 * out: flush with the dome at the chords, and at the vertices 3.2 m further
 * out than the file's, up to 2.8 m clear of the dome's facets where the
 * file's sat 1.15 m into its sphere — the collars' answer on the Order's
 * Bio-reactor (hadron.mjs `reactorVessel`).
 */
export function ribbedDome(root, put, { black, grey, rust, lampM }, opts) {
  const { foundation, skirt, dome, ribs, cap, beacon, cut: rule = METRE } = opts;
  put(
    root,
    'foundation',
    cyl(foundation.radii[0], foundation.radii[1], foundation.h, rule.round(Math.max(...foundation.radii))),
    black,
    [0, foundation.y, 0]
  );
  put(
    root,
    'dome_skirt',
    cyl(skirt.radii[0], skirt.radii[1], skirt.h, rule.round(Math.max(...skirt.radii))),
    grey,
    [0, skirt.y, 0]
  );
  const quarter = Math.PI / 2;
  const [round, down] = rule.orb(dome.r, { thetaLength: quarter });
  put(
    root,
    'dome',
    new THREE.SphereGeometry(dome.r, round, down, 0, Math.PI * 2, 0, quarter),
    grey,
    [0, dome.y, 0],
    [0, dome.yaw, 0],
    [1, dome.squash, 1]
  );
  const radial = rule.round(ribs.t);
  const turn = rule.round(ribs.R + ribs.t);
  const tubular = rule.round(ribs.R + ribs.t, Math.PI);
  const sag = (ribs.R + ribs.t) * (1 - Math.cos(Math.PI / turn));
  const rib = new THREE.TorusGeometry(ribs.R + sag, ribs.t, radial, tubular, Math.PI);
  for (let i = 0; i < ribs.count; i++)
    put(
      root,
      `dome_rib_${i + 1}`,
      rib,
      black,
      [0, ribs.y, 0],
      [0, (i * Math.PI) / ribs.count, 0],
      [1, dome.squash, 1]
    );
  put(root, 'dome_cap', cyl(cap.radii[0], cap.radii[1], cap.h, rule.round(Math.max(...cap.radii))), rust, [0, cap.y, 0]);
  put(root, 'beacon', lampOrb(beacon.r, rule), lampM, [0, beacon.y, 0]);
}

/**
 * "Sustained glow from ports": `count` portholes round the skirt at radius
 * `r`, from `phase` radians, each a disc at the rule's count (the file's
 * six) of `amber_lamp` at the file's 1.1 (`port_glow` until #891) turned
 * `[π/2, 0, π/2 − a]` (`porthole_1..10`). That Euler is the file's and it
 * is odd: in three's XYZ order it stands the disc's axis on (−cos a, 0,
 * sin a), the radial mirrored across z, which is 2a off the radial folded
 * into a right angle — so the two ports nearest ±z face out and the other
 * eight face 0.62 to 1.27 radians off their bearings. Carried across, not
 * squared up (#540). `bearings` re-cuts a port by its number — `{ 5: π }` —
 * for the one the quarters module was built over (#890): it keeps its
 * radius and height and takes the bearing given, and its turn follows the
 * bearing by the file's rule, `π/2 − a`, so at π the disc's axis is (1, 0,
 * 0) and the port faces square out along its radial, as ports 3 and 8 do;
 * the other seven face 0.62 to 1.27 off theirs.
 */
export function portholes(root, put, glow, opts) {
  const { count, phase, r, y, disc, bearings = {}, on = {}, cut: rule = METRE } = opts;
  // `on` seats a port by its number — `{ 5: 'dome_skirt' }` — on the nearest
  // face of the part named, the disc laid flat on it (`putSeated`): the file's
  // Euler leaves five of the Bastion's ten standing off the skirt, 0.55 to
  // 6.87 m (#907), the other five touching it edge-on where their turn
  // happens to meet it. A port not named keeps the file's turn.
  const geo = cyl(disc.r, disc.r, disc.h, rule.round(disc.r));
  for (let i = 0; i < count; i++) {
    const a = bearings[i + 1] ?? phase + (i * 2 * Math.PI) / count;
    if (on[i + 1])
      putSeated(root, put, `porthole_${i + 1}`, geo, glow, on[i + 1], polar(a, r, y), { stand: disc.h / 2 });
    else
      put(root, `porthole_${i + 1}`, geo, glow, polar(a, r, y), [Math.PI / 2, 0, Math.PI / 2 - a]);
  }
}

/**
 * "Docking collars": on each of `bearings` — three, at 0.4, 2.3 and 4.4
 * radians, spaced in nothing — a collar at radius `r`, its ring `ring.out`
 * further out, a torus faced radially, and the work lamp `lamp.out` out and
 * up, each at the rule's count (the file's eight, five by ten and six by
 * four) (`dock_collar_1 · dock_ring_1 · dock_lamp_1 · dock_collar_2 …`).
 * The collar carries the portholes' Euler and the same mirrored axis, so
 * the three lie 0.80, 1.46 and 0.62 radians off the rings they are meant
 * to feed. Carried across (#540).
 */
export function dockingCollars(root, put, { grey, rust, lampM }, opts) {
  const { bearings, r, y, collar, ring, lamp, cut: rule = METRE } = opts;
  const sleeve = cyl(collar.radii[0], collar.radii[1], collar.h, rule.round(Math.max(...collar.radii)));
  const hoop = torus(ring.R, ring.t, rule.round(ring.t), rule.round(ring.R + ring.t));
  bearings.forEach((a, i) => {
    const n = i + 1;
    put(root, `dock_collar_${n}`, sleeve, grey, polar(a, r, y), [Math.PI / 2, 0, Math.PI / 2 - a]);
    put(root, `dock_ring_${n}`, hoop, rust, polar(a, r + ring.out, y), [0, Math.PI / 2 - a, 0]);
    put(root, `dock_lamp_${n}`, lampOrb(lamp.r, rule), lampM, polar(a, r + lamp.out, lamp.y));
  });
}

/**
 * The modules round the dome — the refinery, the quarters, the store — a
 * box each yawed its own way with, where the file fits one, a patch of
 * older plate on its face yawed with it; then the lit windows, boxes of
 * `amber_lamp` at 1.1 (`port_glow` until #891), of one size at the file's own points, unyawed (`module_refinery ·
 * module_refinery_patch · module_quarters · module_quarters_patch ·
 * module_store · win_refinery_1 · _2 · win_quarters_1 · _2`). The windows
 * do not turn with their modules; the file's, and kept.
 */
export function bastionModules(root, put, mats, { modules: list, windows }) {
  for (const { name, plate, size, at, yaw, patch } of list) {
    put(root, `module_${name}`, box(...size), mats[plate], at, [0, yaw, 0]);
    if (patch)
      put(root, `module_${name}_patch`, box(...patch.size), mats.rust, patch.at, [0, yaw, 0]);
  }
  for (const [name, at] of windows.at)
    put(root, `win_${name}`, box(...windows.size), mats.glow, at);
}

/**
 * The jib crane on the dome's flank: the mast, the jib pitched `jib.pitch`
 * up off it, the counterweight astern, the fall — a four-facet cable — and
 * the hook under the jib's head, and the work lamp on the head
 * (`crane_mast · crane_jib · crane_counter · crane_cable · crane_hook ·
 * crane_lamp`). The Foundry's are gantries; this one swings.
 */
export function jibCrane(root, put, { grey, rust, black, lampM }, opts) {
  const { mast, jib, counter, cable, hook, lamp, cut: rule = METRE } = opts;
  put(root, 'crane_mast', box(...mast.size), grey, mast.at);
  put(root, 'crane_jib', box(...jib.size), grey, jib.at, [jib.pitch, 0, 0]);
  put(root, 'crane_counter', box(...counter.size), rust, counter.at);
  // Four is the navy's one section, a square (docs/asset-prompts-3d.md
  // Block 2c): the file drew this cable square and the rule never rounds it.
  put(root, 'crane_cable', cyl(cable.r, cable.r, cable.h, 4), black, cable.at);
  put(root, 'crane_hook', box(...hook.size), rust, hook.at);
  // On the jib's head with `lamp.on`: dropped onto the jib at the file's
  // station, half in (`putSeated`) — the file hung it 2.3 m under the jib's
  // end (#907).
  const orb = lampOrb(lamp.r, rule);
  if (lamp.on) putSeated(root, put, 'crane_lamp', orb, lampM, lamp.on, lamp.at, { stand: lamp.r, sink: lamp.r / 2, drop: true });
  else put(root, 'crane_lamp', orb, lampM, lamp.at);
}

/**
 * The perimeter: `count` posts round the foundation's edge at radius `r`
 * from `phase` radians, each a post at the rule's count (the file's five)
 * with a work lamp on it, post then lamp (`perimeter_post_1 ·
 * perimeter_lamp_1 · …_8`) — the ring
 * of light the settlement's "constant hum" shows from above. `lift` makes a
 * post taller by its number — `{ 4: 0.52, 8: 0.82 }` — foot where it was,
 * lamp raised by the same: the two the modules were built over stand up
 * through their roofs, and the lamp shows where the post does not (#890).
 */
export function perimeterPosts(root, put, { black, lampM }, opts) {
  const { count, phase, r, post, lamp, lift = {}, cut: rule = METRE } = opts;
  const sides = rule.round(Math.max(...post.radii));
  for (let i = 0; i < count; i++) {
    const a = phase + (i * 2 * Math.PI) / count;
    const up = lift[i + 1] ?? 0;
    put(
      root,
      `perimeter_post_${i + 1}`,
      cyl(post.radii[0], post.radii[1], post.h + up, sides),
      black,
      polar(a, r, post.y + up / 2)
    );
    put(root, `perimeter_lamp_${i + 1}`, lampOrb(lamp.r, rule), lampM, polar(a, r, lamp.y + up));
  }
}

/* -- The Baffle Barge: "moored noise-masking support barge, boxy and
 *    over-engineered, ringed with baffle vanes and acoustic dampening
 *    panels" — an X-long export, hyphenated like the Submersible, every
 *    builder through `inFrame`. -- */

/**
 * The barge: the hull box at the origin with no transform of its own, the
 * skirt under it in older plate, the deck plate on it and a gunwale a side,
 * port first (`barge-hull · hull-skirt · deck-plate · gunwale-port ·
 * gunwale-stb`). "Boxy and over-engineered": the hull is a box, and that
 * is the whole of it.
 */
export function bargeHull(root, put, { black, brown, grey }, { hull, skirt, deck, gunwales }) {
  put(root, 'barge-hull', box(...hull.size), black);
  put(root, 'hull-skirt', box(...skirt.size), brown, skirt.at);
  put(root, 'deck-plate', box(...deck.size), grey, deck.at);
  for (const [side, sgn] of [
    ['port', -1],
    ['stb', 1],
  ])
    put(root, `gunwale-${side}`, box(...gunwales.size), grey, [0, gunwales.y, sgn * gunwales.z]);
}

/** The Barge's four corners in the file's order for its pontoons and domes: aft port, aft starboard, fore port, fore starboard. */
const CORNERS = [
  ['ap', -1, -1],
  ['as', -1, 1],
  ['fp', 1, -1],
  ['fs', 1, 1],
];

/**
 * A pontoon at each corner: the drum, the cap on it in older plate, the
 * foot drawn in under it, each at the rule's count (the file's ten), and
 * six bolts round the cap at `bolts.radius`, from +x round toward +z a
 * sixth of a turn apart (`pontoon-ap · pontoon-cap-ap · pontoon-foot-ap ·
 * pontoon-bolt-ap-1..6 · pontoon-as …`). Every bolt a buffer of its own,
 * as the file has them.
 */
export function pontoons(root, put, { grey, brown, black }, opts) {
  const { x, z, y, r, h, cap, foot, bolts, cut: rule = METRE } = opts;
  const n = {
    drum: rule.round(r),
    cap: rule.round(cap.r),
    foot: rule.round(Math.max(...foot.radii)),
    bolt: rule.round(bolts.r),
  };
  for (const [tag, sx, sz] of CORNERS) {
    const [cx, cz] = [sx * x, sz * z];
    put(root, `pontoon-${tag}`, cyl(r, r, h, n.drum), grey, [cx, y, cz]);
    put(root, `pontoon-cap-${tag}`, cyl(cap.r, cap.r, cap.h, n.cap), brown, [cx, cap.y, cz]);
    put(root, `pontoon-foot-${tag}`, cyl(foot.radii[0], foot.radii[1], foot.h, n.foot), black, [
      cx,
      foot.y,
      cz,
    ]);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      put(root, `pontoon-bolt-${tag}-${k + 1}`, cyl(bolts.r, bolts.r, bolts.h, n.bolt), black, [
        cx + bolts.radius * Math.cos(a),
        bolts.y,
        cz + bolts.radius * Math.sin(a),
      ]);
    }
  }
}

/**
 * "Ringed with baffle vanes": six foam vanes down each flank at
 * `flank.stations`, each yawed `flank.yaw` outboard, and the rail they
 * hang from in older plate — port then starboard — then three across the
 * stern and three across the bow, yawed the other way round
 * (`baffle-vane-port-1..6 · vane-rail-port · baffle-vane-stb-1..6 ·
 * vane-rail-stb · baffle-vane-stern-1..3 · baffle-vane-bow-1..3`). The end
 * vanes have no rail.
 */
export function baffleVanes(root, put, { foam, brown }, { flank, rail, ends }) {
  for (const [side, sgn] of [
    ['port', -1],
    ['stb', 1],
  ]) {
    flank.stations.forEach((x, i) =>
      put(
        root,
        `baffle-vane-${side}-${i + 1}`,
        box(...flank.size),
        foam,
        [x, flank.y, sgn * flank.z],
        [0, sgn * flank.yaw, 0]
      )
    );
    put(root, `vane-rail-${side}`, box(...rail.size), brown, [0, rail.y, sgn * rail.z]);
  }
  for (const [end, sgn] of [
    ['stern', -1],
    ['bow', 1],
  ])
    ends.stations.forEach((z, i) =>
      put(
        root,
        `baffle-vane-${end}-${i + 1}`,
        box(...ends.size),
        foam,
        [sgn * ends.x, ends.y, z],
        [0, -sgn * ends.yaw, 0]
      )
    );
}

/**
 * "Acoustic dampening panels": foam pads, two on the deck — the second
 * yawed a tenth — and one on each flank, port then starboard, none the
 * size of another (`pad-deck-1 · pad-deck-2 · pad-flank-p · pad-flank-s`);
 * `[name, size, at, yaw]` each.
 */
export function dampeningPads(root, put, foam, { pads }) {
  for (const [name, size, at, yaw = 0] of pads)
    put(root, name, box(...size), foam, at, [0, yaw, 0]);
}

/**
 * Three patch plates, `[plate, size, at, yaw]` each: older plate on the
 * deck, newer grey on the starboard flank, hazard amber low on the port
 * bow (`patch-plate-1..3`).
 */
export function patchPlates(root, put, mats, { plates }) {
  plates.forEach(([plate, size, at, yaw = 0], i) =>
    put(root, `patch-plate-${i + 1}`, box(...size), mats[plate], at, [0, yaw, 0])
  );
}

/**
 * The emitter mast amidships: the base, the trunk — a frustum — the collar
 * round it, the emitter drum at its head, eight foam fins out from the drum
 * at `fins.r`, each yawed back by its bearing so it stands radial, and the
 * beacon on top, the running light's lit frustum, every round part at the
 * rule's count (the file's eight, eight, ten and eight) (`mast-base ·
 * mast-trunk · mast-collar · emitter-drum · emitter-fin-1..8 ·
 * mast-beacon`). The collar sits below the trunk's middle; the file's.
 */
export function emitterMast(root, put, { grey, brown, black, foam, lampM }, opts) {
  const { x, base, trunk, collar, drum, fins, beacon, cut: rule = METRE } = opts;
  put(root, 'mast-base', box(...base.size), grey, [x, base.y, 0]);
  put(root, 'mast-trunk', cyl(trunk.radii[0], trunk.radii[1], trunk.h, rule.round(Math.max(...trunk.radii))), brown, [x, trunk.y, 0]);
  put(root, 'mast-collar', cyl(collar.r, collar.r, collar.h, rule.round(collar.r)), grey, [x, collar.y, 0]);
  put(root, 'emitter-drum', cyl(drum.r, drum.r, drum.h, rule.round(drum.r)), black, [x, drum.y, 0]);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    put(
      root,
      `emitter-fin-${k + 1}`,
      box(...fins.size),
      foam,
      [x + fins.r * Math.cos(a), fins.y, fins.r * Math.sin(a)],
      [0, -a, 0]
    );
  }
  // The beacon stands on the drum with `beacon.on`: dropped onto it at the
  // mast's station, its foot on the drum's top (`putSeated`) — the file stood
  // it 0.64 m over (#907).
  const beaconGeo = cyl(beacon.radii[0], beacon.radii[1], beacon.h, rule.round(Math.max(...beacon.radii)));
  if (beacon.on)
    putSeated(root, put, 'mast-beacon', beaconGeo, lampM, beacon.on, [x, beacon.y, 0], { stand: beacon.h / 2, drop: true });
  else put(root, 'mast-beacon', beaconGeo, lampM, [x, beacon.y, 0]);
}

/**
 * The deck gear, in the file's order: the winch house and its drum laid
 * across the beam; two vent stacks and the elbow on the first; a capstan
 * fore and aft; the pipe run along the port deck edge rolled onto x, an
 * elbow at each end and the riser off the forward one (`winch-house ·
 * winch-drum · vent-stack-1 · _2 · vent-elbow-1 · capstan-f · capstan-a ·
 * pipe-main · pipe-elbow-a · pipe-riser · pipe-elbow-b`). The file drew
 * eight facets throughout; each is the rule's count at its own radius now.
 * `deckPipework` above is the Submersible's run with its drop; this one
 * has a riser.
 */
export function deckGear(root, put, { brown, grey }, { winch, vents, capstans, pipe, cut: rule = METRE }) {
  put(root, 'winch-house', box(...winch.house.size), brown, winch.house.at);
  put(root, 'winch-drum', cyl(winch.drum.r, winch.drum.r, winch.drum.h, rule.round(winch.drum.r)), grey, winch.drum.at, [
    Math.PI / 2,
    0,
    0,
  ]);
  vents.stacks.forEach(({ radii, h, at }, i) =>
    put(root, `vent-stack-${i + 1}`, cyl(radii[0], radii[1], h, rule.round(Math.max(...radii))), grey, at)
  );
  put(root, 'vent-elbow-1', box(...vents.elbow.size), brown, vents.elbow.at);
  const capstan = cyl(capstans.radii[0], capstans.radii[1], capstans.h, rule.round(Math.max(...capstans.radii)));
  for (const [end, x] of [
    ['f', capstans.fore],
    ['a', capstans.aft],
  ])
    put(root, `capstan-${end}`, capstan, grey, [x, capstans.y, capstans.z]);
  const pipeSides = rule.round(pipe.r);
  put(root, 'pipe-main', cyl(pipe.r, pipe.r, pipe.length, pipeSides), grey, pipe.at, [0, 0, Math.PI / 2]);
  put(root, 'pipe-elbow-a', box(...pipe.elbow.size), brown, pipe.elbowA);
  put(root, 'pipe-riser', cyl(pipe.r, pipe.r, pipe.riser.h, pipeSides), grey, pipe.riser.at);
  put(root, 'pipe-elbow-b', box(...pipe.elbow.size), brown, pipe.elbowB);
}

/**
 * "Moored": at each corner a chain — a cylinder at the rule's count from a
 * point under the pontoon down to the anchor block — and the block on the seabed
 * beyond it; aft port, fore port, aft starboard, fore starboard, which is
 * not the order the pontoons come in (`mooring-chain-ap · anchor-block-ap
 * · mooring-chain-fp · …`).
 *
 * Two things here are the file's. The chain is not stood by
 * `setFromUnitVectors` like every pipe on the Refinery and the Bastion: it
 * is three's `lookAt` at the anchor, then a quarter turn about its own x,
 * which keeps the cylinder's x horizontal and rolls its facets differently
 * — the one rule that reproduces all four matrices. And the four anchor
 * blocks are all yawed 0.4 the same way, not mirrored corner to corner.
 */
export function moorings(root, put, { brown, black }, { chain, block, cut: rule = METRE }) {
  const links = rule.round(chain.r);
  for (const [tag, sx, sz] of [
    ['ap', -1, -1],
    ['fp', 1, -1],
    ['as', -1, 1],
    ['fs', 1, 1],
  ]) {
    const A = new THREE.Vector3(sx * chain.from[0], chain.from[1], sz * chain.from[2]);
    const B = new THREE.Vector3(sx * chain.to[0], chain.to[1], sz * chain.to[2]);
    const hang = new THREE.Object3D();
    hang.position.copy(A).add(B).multiplyScalar(0.5);
    hang.lookAt(B);
    hang.rotateX(Math.PI / 2);
    put(
      root,
      `mooring-chain-${tag}`,
      cyl(chain.r, chain.r, A.distanceTo(B), links),
      brown,
      hang.position.toArray(),
      [hang.rotation.x, hang.rotation.y, hang.rotation.z]
    );
    put(
      root,
      `anchor-block-${tag}`,
      box(...block.size),
      black,
      [sx * block.x, block.y, sz * block.z],
      [0, block.yaw, 0]
    );
  }
}

/**
 * A dome light on each pontoon cap, a lit frustum at the rule's count, in
 * the pontoons' corner order (`corner-dome-ap · -as · -fp · -fs`). With the
 * six running lights and the beacon, the "dim amber running lights" of a
 * barge that idles at SIG 30.
 */
export function cornerDomes(root, put, lampM, { x, z, y, radii, h, on = null, cut: rule = METRE }) {
  // `on` is the cap's stem — `'pontoon-cap'` — and each dome is dropped onto
  // its own corner's cap, its foot on the cap's top (`putSeated`): the file
  // stood all four 0.21 m over (#907).
  const sides = rule.round(Math.max(...radii));
  for (const [tag, sx, sz] of CORNERS) {
    const geo = cyl(radii[0], radii[1], h, sides);
    if (on) putSeated(root, put, `corner-dome-${tag}`, geo, lampM, `${on}-${tag}`, [sx * x, y, sz * z], { stand: h / 2, drop: true });
    else put(root, `corner-dome-${tag}`, geo, lampM, [sx * x, y, sz * z]);
  }
}

/* --------------------------------------------------------------------------
 * The Bio-Reactor (#788, off #540 Phase 4). The bed and the three intake
 * arms are the kit's (`reactorBed`, `reactorIntakeArm`) and identical on all
 * four navies; what is a navy's is the vessel that stands on the slab and
 * the outflow off it, which is these two builders.
 * ------------------------------------------------------------------------ */

/**
 * The render vessel, Bathyarch Consortium: a riveted digester tank. A banded
 * cylinder on the footprint slab, a bolted crown with a rank of rivets round
 * its rim, a work hatch and the run mark laid on it, dark roof ports, and the
 * vent stack standing off-centre — "a render vessel standing over the
 * holdfast on a low footprint slab" (docs/asset-prompts-3d.md, STRUCTURE —
 * Bio-Reactor), in the one navy whose answer to a vessel is plate rolled and
 * welded.
 *
 * The stack is off-centre on purpose and the decision is older than this
 * model: the procedural silhouette this replaces draws "the vent stack,
 * off-centre: a reactor is not a symmetrical building"
 * (packages/frontend/src/game/silhouettes.ts), and a script that centred it
 * would lose the one thing the schematic said about the kind.
 *
 * `mark` is the vessel's one lamp. The roof ports and the stack mouth carry
 * the amber lamp's *unlit* finish instead, because the block lights them
 * only while crop is coming in (docs/models-plan.md §3.2 rule 2).
 */
export function reactorVessel(root, { black, grey, rust, lampM, unlit }, opts) {
  const { tank, bands, crown, rivets, hatch, mark, ports, stack, cut: rule = METRE } = opts;
  add(root, 'reactor_vessel', cyl(tank.r[0], tank.r[1], tank.h, rule.round(Math.max(...tank.r))), black, [
    0,
    tank.y,
    0,
  ]);
  bands.ys.forEach((y, i) =>
    add(root, `vessel_band_${i}`, cyl(bands.r, bands.r, bands.h, rule.round(bands.r)), grey, [0, y, 0])
  );
  add(root, 'vessel_crown', cyl(crown.r[0], crown.r[1], crown.h, rule.round(Math.max(...crown.r))), grey, [
    0,
    crown.y,
    0,
  ]);
  // A rank round the rim, not a scatter: the Klaxon repairs in straight
  // lines even when the thing repaired is round (`mountDrum` above).
  for (let i = 0; i < rivets.count; i++) {
    const a = ((2 * Math.PI) / rivets.count) * i;
    add(root, `crown_rivet_${i}`, box(...rivets.size), grey, polar(a, rivets.r, rivets.y), [
      0,
      -a,
      0,
    ]);
  }
  add(root, 'crown_hatch', box(...hatch.size), rust, hatch.at, [0, hatch.yaw, 0]);
  add(root, 'crown_mark', box(...mark.size), lampM, mark.at, [0, mark.yaw ?? 0, 0]);
  const port = cyl(ports.r, ports.r, ports.t, rule.round(ports.r));
  ports.at.forEach(([a, r], i) => add(root, `roof_port_${i}`, port, unlit, polar(a, r, ports.y)));
  add(root, 'vent_stack', cyl(stack.r[0], stack.r[1], stack.h, rule.round(Math.max(...stack.r))), black, stack.at);
  const [sx, , sz] = stack.at;
  add(root, 'stack_band', cyl(stack.band.r, stack.band.r, stack.band.h, rule.round(stack.band.r)), rust, [
    sx,
    stack.band.y,
    sz,
  ]);
  add(root, 'stack_mouth', cyl(stack.mouth.r, stack.mouth.r, stack.mouth.t, rule.round(stack.mouth.r)), unlit, [
    sx,
    stack.mouth.y,
    sz,
  ]);
}

/**
 * The Biomass outflow, Bathyarch Consortium: a flanged trunk off the tank on
 * `bearing`, over a bolted dispatch hopper with its lip and the chute down
 * into it — "the Biomass outflow off the vessel to a dispatch hopper". Bolted
 * rather than grown, and square rather than round, which is the whole of this
 * navy's argument about a container.
 *
 * Distances are metres out along the bearing, as the kit's
 * `reactorIntakeArm` takes them; the chute is the amber lamp's unlit finish
 * for the same reason the roof ports are.
 */
export function reactorOutflow(root, { black, grey, rust, unlit }, opts) {
  const { bearing: a, trunk, flanges, hopper, lip, chute, cut: rule = METRE } = opts;
  const laid = [0, -a, -Math.PI / 2];
  add(
    root,
    'outflow_trunk',
    cyl(trunk.r, trunk.r, trunk.to - trunk.from, rule.round(trunk.r)),
    grey,
    polar(a, (trunk.from + trunk.to) / 2, trunk.y),
    laid
  );
  const flange = cyl(flanges.r, flanges.r, flanges.t, rule.round(flanges.r));
  flanges.at.forEach((d, i) =>
    add(root, `outflow_flange_${i}`, flange, rust, polar(a, d, trunk.y), laid)
  );
  add(root, 'outflow_hopper', box(...hopper.size), black, polar(a, hopper.at, hopper.y), [
    0,
    -a,
    0,
  ]);
  add(root, 'hopper_lip', box(...lip.size), grey, polar(a, hopper.at, lip.y), [0, -a, 0]);
  add(
    root,
    'hopper_chute',
    cyl(chute.r[0], chute.r[1], chute.h, rule.round(Math.max(...chute.r))),
    unlit,
    polar(a, chute.at, chute.y)
  );
}

/* --------------------------------------------------------------------------
 * The Gantry and the Spark (#840, off #838): the Consortium's carrier and
 * the craft its deck builds. The carrier is the Slipway's line carried to
 * sea, and it is built from the Slipway's own words — kit.mjs `slipwayBed`
 * for the slip and its line lights, `slipwayGantry` for the crane, and
 * `slipwayHall` above for the two shops that flank the slip — at a hull's
 * numbers. What is here is only what a yard on a drive needs that a yard on
 * the seabed does not: the knees under a deck laid wider than its hull, the
 * rails the gantry walks on, an A-frame leg and the bogie under it, the
 * lifting beam and the cab, the berths cut to the craft, and the gate across
 * the mouth. The craft is the navy's two shapes and nothing else: a banded
 * cell (`plantCylinder`, the Caisson's plant) in a riveted lifting frame, a
 * square wedge of a nose, a drive box with its louvres and an open screw,
 * and one gun on a ring. Built, not ported: every number is a hull script's
 * or the craft's plan below.
 * ------------------------------------------------------------------------ */

/**
 * The Spark in plan, which two scripts read: hulls/spark.mjs builds the
 * craft to it and hulls/gantry.mjs cuts the berths to it, so a cradle and
 * the thing it holds cannot drift apart. The craft's own frame, metres, bow
 * on +X and the hull axis at y 0: the stations of the frame's corner posts
 * and their beam (the cradle's chocks stand outboard of them, and the
 * gantry's lifting beam is as long as they are apart); the skids under the
 * frame rails, which sit the cradle's ways, and how far below the axis
 * their soles are; and the outline the berth's rim is painted round — the
 * craft's plan with about a metre's margin, bow first down the starboard
 * side, a chamfered nose and a square stern.
 */
export const sparkPlan = {
  length: 20,
  posts: { x: [5.6, -8.0], z: 3.0 },
  skids: { from: -8.6, to: 6.0, z: 2.8, sole: -3.0 },
  rim: [
    [10.9, 2.2],
    [6.4, 4.5],
    [-9.0, 4.5],
    [-10.9, 3.0],
    [-10.9, -3.0],
    [-9.0, -4.5],
    [6.4, -4.5],
    [10.9, -2.2],
  ],
};

/**
 * The knees under a deck laid wider than the hull it stands on: at each
 * station a strut up and out from the hull's flank to the deck's underside
 * at its edge, the starboard rank then the port (`deck_knee_s0.. ·
 * deck_knee_p0..`). They are what says, from the beam, that the deck is
 * carried on the hull rather than being the hull — the Gantry's yard, a
 * yard's worth of deck on a drive's worth of hull.
 */
export function deckKnees(root, mat, { x: stations, foot, head, t }) {
  bothSides((side, sgn) =>
    stations.forEach((x, i) =>
      strut(root, `deck_knee_${side}${i}`, [x, foot.y, sgn * foot.z], [x, head.y, sgn * head.z], mat, t)
    )
  );
}

/**
 * The rails a gantry walks on, one along each deck edge, starboard first
 * (`crane_rail_s · crane_rail_p`) — the Freighter's `deckGantries` rails on
 * a deck whose crane straddles it rather than standing inside it.
 */
export function craneRails(root, rust, { x, y, z, size }) {
  bothSides((side, sgn) => add(root, `crane_rail_${side}`, box(...size), rust, [x, y, sgn * z]));
}

/**
 * A gantry leg for a crane that has to read as a crane from the beam: an
 * A-frame a side where the Slipway stands one square column — two posts
 * from the bogie's ends, `foot.dx` either way of the frame's station, up to
 * the girder's underside `head.dx` either way of it, and a tie across the
 * two at `tie.y` (`gantry_leg_s_f · gantry_leg_s_a · gantry_tie_s`).
 * Returns the `(parent, { tag, sgn, x })` builder kit.mjs `slipwayGantry`
 * calls once a side, as `sidedPost` returns one.
 */
export const craneLeg =
  ({ mat, spread, foot, head, t, tie }) =>
  (parent, { tag, sgn, x }) => {
    for (const [end, s] of [
      ['f', 1],
      ['a', -1],
    ])
      strut(
        parent,
        `gantry_leg_${tag}_${end}`,
        [x + s * foot.dx, foot.y, sgn * spread],
        [x + s * head.dx, head.y, sgn * spread],
        mat,
        t
      );
    const k = (tie.y - foot.y) / (head.y - foot.y);
    const dx = foot.dx + (head.dx - foot.dx) * k;
    add(parent, `gantry_tie_${tag}`, box(2 * dx + t, tie.h, t), mat, [x, tie.y, sgn * spread]);
  };

/** The bogie a leg stands on, riding the rail (`gantry_bogie_s`) — `slipwayGantry`'s ornament. */
export const craneBogie = ({ mat, size, y, spread }) =>
  sidedPost({ name: 'gantry_bogie', geo: () => box(...size), mat, y, spread });

/**
 * The lifting beam hung on the gantry's fall: a bar along the keel as long
 * as the craft's corner posts are apart, a cross-head at each end as wide as
 * they are, and a hook under each corner — the spreader that takes a craft
 * by its four lifting eyes (`spreader_beam · spreader_head_f · _a ·
 * spreader_hook_0..3`). `craft` is the craft's plan (`sparkPlan`); the beam
 * is centred on the fall, so it is the posts' spacing and not their
 * stations that it carries.
 */
export function liftingBeam(root, { grey, rust }, { x, y, craft, bar, hook }) {
  const [xf, xa] = craft.posts.x;
  const half = (xf - xa) / 2;
  const across = 2 * craft.posts.z + bar.t;
  add(root, 'spreader_beam', box(2 * half + bar.t, bar.t, bar.t), grey, [x, y, 0]);
  for (const [end, s] of [
    ['f', 1],
    ['a', -1],
  ])
    add(root, `spreader_head_${end}`, box(bar.t, bar.t, across), grey, [x + s * half, y, 0]);
  let n = 0;
  for (const s of [1, -1])
    bothSides((side, sgn) =>
      add(root, `spreader_hook_${n++}`, box(...hook.size), rust, [
        x + s * half,
        y - bar.t / 2 - hook.size[1] / 2,
        sgn * craft.posts.z,
      ])
    );
}

/**
 * The operator's cab slung off the girder, against one of its faces: the
 * cab, its roof, and a rank of ports along its inboard face, each standing
 * proud of the face so its top shows from above (`crane_cab · cab_roof ·
 * cab_port_0..n`). The cab is
 * crewed where the craft is not; its ports are the one lit window over the
 * slip.
 */
export function craneCab(root, { black, grey, lampM }, { at, size, roof, ports }) {
  add(root, 'crane_cab', box(...size), black, at);
  add(root, 'cab_roof', box(size[0] + roof.over, roof.h, size[2] + roof.over), grey, [
    at[0],
    at[1] + size[1] / 2 + roof.h / 2,
    at[2],
  ]);
  ports.x.forEach((dx, i) =>
    add(root, `cab_port_${i}`, box(...ports.size), lampM, [at[0] + dx, ports.y, ports.z])
  );
}

/**
 * A berth on the slip, empty, cut to the craft it holds (`craft`, the
 * craft's plan — `sparkPlan`) and turned by `facing` (−1 lays the craft
 * bow-aft, toward the mouth it leaves by). In the file's order: the rim
 * painted round the craft's plan in hazard amber, a strip an edge, lying on
 * the slip floor at `y`; the two ways its skids sit on, run on `runOut`
 * metres past its bow end where the berth launches, so the after berth's
 * ways reach the sill; the four chocks the frame's corner posts stand
 * inboard of, starboard pair then port; and the stop across the stern end
 * (`berth_rim_<tag>0.. · berth_way_<tag>_s · _p · berth_chock_<tag>_s0 ..
 * · berth_stop_<tag>`).
 *
 * The deck is built empty, because a craft aboard is counted and not drawn
 * (docs/systems-combat.md §15) and a craft in the water is its own entity:
 * modelled into the berth, it would be drawn twice whenever the flight was
 * out. What the berth shows is where a craft goes and which way it leaves.
 */
export function craftBerth(root, { amber, grey, rust, black }, opts) {
  const { tag, x: cx, y, facing = 1, craft, rim, ways, chocks, stop, runOut = 0 } = opts;
  const X = (lx) => cx + facing * lx;
  craft.rim.forEach(([ax, az], i) => {
    const [bx, bz] = craft.rim[(i + 1) % craft.rim.length];
    const A = [X(ax), az];
    const B = [X(bx), bz];
    const dx = B[0] - A[0];
    const dz = B[1] - A[1];
    add(
      root,
      `berth_rim_${tag}${i}`,
      box(Math.hypot(dx, dz) + rim.w, rim.h, rim.w),
      amber,
      [(A[0] + B[0]) / 2, y + rim.h / 2, (A[1] + B[1]) / 2],
      [0, Math.atan2(-dz, dx), 0]
    );
  });
  const { from, to, z } = craft.skids;
  const aft = X(from - ways.over);
  const bow = X(to + ways.over + runOut);
  bothSides((side, sgn) =>
    add(root, `berth_way_${tag}_${side}`, box(Math.abs(bow - aft), ways.h, ways.w), grey, [
      (aft + bow) / 2,
      y + ways.h / 2,
      sgn * z,
    ])
  );
  bothSides((side, sgn) =>
    craft.posts.x.forEach((px, i) =>
      add(root, `berth_chock_${tag}_${side}${i}`, box(...chocks.size), rust, [
        X(px),
        y + chocks.size[1] / 2,
        sgn * (craft.posts.z + chocks.out),
      ])
    )
  );
  add(root, `berth_stop_${tag}`, box(...stop.size), black, [X(stop.x), y + stop.size[1] / 2, 0]);
}

/**
 * The gate across the slip's mouth, hinged at its foot so it drops outboard
 * as the ramp a craft leaves by — the Freighter's hold door (`holdDoors`)
 * turned athwartships. The gate, standing shut on the slip floor; the
 * hazard stripe along its top edge, where the chart sees it; the hinge rail
 * along its foot on the outboard face and the knuckles on it; and the
 * dogging wheels on its inboard face, a rim and a hub each (`launch_gate ·
 * gate_stripe · gate_hinge · gate_knuckle_0.. · gate_wheel_0.. ·
 * gate_hub_0..`). Cladding throughout: the gate drops and the slip floods
 * only for the instant of a launch, which is a transient and not a lamp
 * (docs/models-plan.md §3.2 rule 3).
 */
export function launchGate(root, { grey, rust, amber }, opts) {
  const { x, y, size, stripe, hinge, wheels, cut: rule = METRE } = opts;
  const [t, h, w] = size;
  add(root, 'launch_gate', box(t, h, w), grey, [x, y + h / 2, 0]);
  add(root, 'gate_stripe', box(t + stripe.over, stripe.h, w), amber, [x, y + h + stripe.h / 2, 0]);
  // The rail lies against the gate's outboard face by whatever its count
  // puts toward it: a vertex at eight, the middle of a plate at six, an
  // apothem in — the same reading `crownOnX` gives a drum laid along X,
  // since a drum turned about X has its vertex toward ±x on the same counts.
  const sides = rule.round(hinge.r);
  const outboard = x - t / 2 - crownOnX(hinge.r, sides);
  add(root, 'gate_hinge', cyl(hinge.r, hinge.r, w, sides), rust, [outboard, y + hinge.r, 0], ATHWART);
  const knuckle = cyl(hinge.knuckle.r, hinge.knuckle.r, hinge.knuckle.length, rule.round(hinge.knuckle.r));
  hinge.knuckles.forEach((kz, i) =>
    add(root, `gate_knuckle_${i}`, knuckle, grey, [outboard, y + hinge.r, kz], ATHWART)
  );
  const inboard = x + t / 2;
  const wheel = torus(wheels.R, wheels.rim, rule.round(wheels.rim), rule.round(wheels.R + wheels.rim));
  const hub = cyl(wheels.hub.r, wheels.hub.r, wheels.hub.length, rule.round(wheels.hub.r));
  wheels.z.forEach((wz, i) => {
    add(root, `gate_wheel_${i}`, wheel, grey, [inboard + wheels.stand, wheels.y, wz], [0, Math.PI / 2, 0]);
    add(root, `gate_hub_${i}`, hub, rust, [
      inboard + wheels.hub.length / 2,
      wheels.y,
      wz,
    ], [0, 0, Math.PI / 2]);
  });
}

/**
 * The craft's lifting frame — "a riveted lifting frame" (UNIT — Spark): a
 * rail down each side, a crossbar at each end on the corner posts'
 * stations, a skid under each rail that sits the carrier's way, and at each
 * corner a post with a hazard cap on its head and the eye the gantry's
 * spreader takes standing on the cap (`frame_rail_s · _p · frame_bar_f ·
 * _a · skid_s · _p · frame_post_s0 · post_cap_s0 · lift_eye_s0 · … ·
 * frame_post_p1 · post_cap_p1 · lift_eye_p1`). `craft` is the plan
 * (`sparkPlan`): the posts' stations and beam, the skids' run and beam, and
 * the skids' sole, which is the craft's lowest point and the height the
 * cradle's ways meet it at.
 */
export function liftFrame(root, { grey, rust, amber }, opts) {
  const { craft, rail, bar, skid, post, cap, eye, cut: rule = METRE } = opts;
  const [xf, xa] = craft.posts.x;
  const zr = craft.posts.z;
  const ring = torus(eye.R, eye.t, rule.round(eye.t), rule.round(eye.R + eye.t));
  bothSides((side, sgn) =>
    add(root, `frame_rail_${side}`, box(rail.to - rail.from, rail.h, rail.w), grey, [
      (rail.from + rail.to) / 2,
      rail.y,
      sgn * zr,
    ])
  );
  for (const [end, x] of [
    ['f', xf],
    ['a', xa],
  ])
    add(root, `frame_bar_${end}`, box(bar.t, rail.h, 2 * zr + rail.w), grey, [x, rail.y, 0]);
  const { from, to, z, sole } = craft.skids;
  bothSides((side, sgn) =>
    add(root, `skid_${side}`, box(to - from, skid.h, skid.w), rust, [
      (from + to) / 2,
      sole + skid.h / 2,
      sgn * z,
    ])
  );
  bothSides((side, sgn) =>
    craft.posts.x.forEach((x, i) => {
      add(root, `frame_post_${side}${i}`, box(post.t, post.top - post.foot, post.t), grey, [
        x,
        (post.top + post.foot) / 2,
        sgn * zr,
      ]);
      add(root, `post_cap_${side}${i}`, box(cap.size, cap.h, cap.size), amber, [
        x,
        post.top + cap.h / 2,
        sgn * zr,
      ]);
      add(root, `lift_eye_${side}${i}`, ring, rust, [
        x,
        post.top + cap.h + eye.R,
        sgn * zr,
      ]);
    })
  );
}

/**
 * The craft's drive — "a riveted drive box aft with the exhaust louvres
 * laid on its roof and an open four-bladed screw behind it, no shroud and no
 * cowl" (UNIT — Spark): the box, its roof, the louvres on the roof in the
 * vent — the kit's `louvres`, laid on a roof where the chart counts them —
 * the shaft out of the box's after face, the hub, and the blades, plates
 * through the hub a half-turn apart over `blades.count`, so two plates are
 * four blades (`drive_box · drive_roof · drive_louvre_0.. · screw_shaft ·
 * screw_hub · screw_blade_0 · _1`). No ring round the screw: "no shroud" is
 * the loud kind, on a craft whose argument is being heard.
 */
export function craftDrive(root, { black, grey, rust, vent }, opts) {
  const { box: body, roof, louvres: lv, shaft, hub, blades, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  add(root, 'drive_box', box(...body.size), black, body.at);
  add(root, 'drive_roof', box(...roof.size), grey, roof.at);
  louvres(root, 'drive_louvre', vent, lv);
  add(root, 'screw_shaft', cyl(shaft.r, shaft.r, shaft.length, rule.round(shaft.r)), rust, shaft.at, onX);
  // Laid on X by a quarter turn about Z, a cylinder's top lands on −X: the
  // hub's tip radius is the geometry's `rTop`, so it draws in astern.
  add(root, 'screw_hub', cyl(hub.rTip, hub.r, hub.length, rule.round(Math.max(hub.r, hub.rTip))), grey, hub.at, onX);
  for (let i = 0; i < blades.count; i++)
    add(root, `screw_blade_${i}`, box(...blades.size), grey, blades.at, [(i * Math.PI) / blades.count, 0, 0]);
}

/**
 * One short thick gun on an open ring, no shield — the Derrick's `barbette`
 * at a craft's scale, which that builder cannot reach because its cradle and
 * barrel are the Derrick's to the metre: the seat plate on the crown, the
 * ring it trains on in hazard amber, the drum, the cradle, the barrel laid
 * forward and drawn in toward its mouth, and the collar at the muzzle
 * (`gun_seat · gun_ring · gun_drum · gun_cradle · gun_barrel · gun_muzzle`).
 * Nothing on it is lit: the muzzle flares for the instant of a shot, a
 * transient and not a lamp.
 */
export function craftGun(root, { black, grey, rust, amber }, opts) {
  const { x, seat, ring, drum, cradle, barrel, muzzle, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  add(root, 'gun_seat', box(...seat.size), grey, [x, seat.y, 0]);
  add(root, 'gun_ring', cyl(ring.r, ring.r, ring.h, rule.round(ring.r)), amber, [x, ring.y, 0]);
  add(root, 'gun_drum', cyl(drum.rTop, drum.r, drum.h, rule.round(Math.max(drum.r, drum.rTop))), grey, [x, drum.y, 0]);
  add(root, 'gun_cradle', box(...cradle.size), black, [x + cradle.dx, cradle.y, 0]);
  // Rolled onto its side by a quarter turn about Z, a cylinder's top lands
  // on −X, so the breech radius is the geometry's `rTop`.
  const bore = rule.round(Math.max(barrel.rBreech, barrel.rMuzzle));
  add(root, 'gun_barrel', cyl(barrel.rBreech, barrel.rMuzzle, barrel.length, bore), grey, [
    barrel.breech + barrel.length / 2,
    barrel.y,
    0,
  ], onX);
  add(root, 'gun_muzzle', cyl(muzzle.r, muzzle.r, muzzle.length, rule.round(muzzle.r)), rust, [
    barrel.breech + barrel.length + muzzle.length / 2 - muzzle.sink,
    barrel.y,
    0,
  ], onX);
}


/* --------------------------------------------------------------------------
 * The Verger, the Klaxon's (#1438): the cohort transport's plan — "a
 * deep-pressure hull … four cohort bays set into its belly behind pressure
 * hatches low on the flanks, a listening dome forward, ballast tanks
 * flanking a heavy keel, and a single ducted drive" (docs/asset-prompts-3d.md,
 * UNIT — Verger) — said the way the Chorister above says the cohort hull:
 * riveted cans on a keel. What the Chorister's section has no call for is
 * here: the frames a long can is hooped with, the flank hatch with a lit
 * rim and a dark door, the dome as a riveted turret, the tanks as a pair
 * that does not mirror, and the drive in a duct. Built, not ported: every
 * number is the hull script's.
 * ------------------------------------------------------------------------ */

/**
 * Hoop frames over a can laid along X: a half-ring of `t` section arched
 * over the crown from beam to beam at each `[name, x, r]`, in older plate,
 * the rule's count on the ring over its half turn and on the tube — a
 * pressure vessel's stiffeners, which is the one rib the Klaxon draws. The
 * ring's polygon is the can's own: both put a vertex on the beam and count
 * the same at one radius, so the hoop stands `t` proud along its whole
 * arc rather than sinking between vertices. It stops at the beam so the
 * hatches and the tanks under the chine meet the can and not the frame.
 */
export function canHoops(root, mat, { hoops, t, cut: rule = METRE }) {
  for (const [name, x, r] of hoops) {
    const geo = new THREE.TorusGeometry(r, t, rule.round(t), rule.round(r + t, Math.PI), Math.PI);
    // The arc is drawn from +X over +Y to −X; a quarter turn about Y lays
    // it from port over the crown to starboard.
    geo.rotateY(Math.PI / 2);
    add(root, name, geo, mat, [x, 0, 0]);
  }
}

/**
 * Pressure hatches low on the flank of a can — the Verger's cohort bays,
 * one `{ side, x, can }` each on `cans[can]` (`{ x, r }`), `y` below the
 * axis where the can's normal points outboard and down, so the chart's
 * straight-down bake and the conn view's 55° both see the rim
 * (hulls/verger.mjs says why there and not under the belly). Each is a
 * frame stood on the can's normal holding, in order: the collar, a frustum
 * of newer plate `r` at its face and a tenth wider at its root, `sink`
 * into the can and `proud` of it; the door, a disc of the lamp family's
 * unlit finish `0.4` thick on the collar's face — the block lights it only
 * with the bays occupied, a later band, so it is cladding (docs/models-plan.md
 * §3.2 rule 2); the rim, a lit torus of `tube` section round the collar's
 * face; the dogging wheel lying on the door, a torus of `wheel.R` and
 * `wheel.t` in grey on a hub in older plate; and `lugs` dog lugs round the
 * collar's wall, a box each in older plate (`hatch_s0 · hatch_s0_collar ·
 * hatch_s0_door · hatch_s0_rim · hatch_s0_wheel · hatch_s0_hub ·
 * hatch_s0_lug_0..`). A pair at one station on opposite sides is refused:
 * the kind's hatches alternate sides and never mirror.
 */
export function canHatches(root, { collar, door, rim, grey, rust }, opts) {
  const { cans: list, hatches, y, r, proud, sink, tube, wheel, hub, lugs = 4, cut: rule = METRE } = opts;
  const up = new THREE.Vector3(0, 1, 0);
  hatches.forEach(({ side, x, can }, i) => {
    const twin = hatches.find((h) => h !== hatches[i] && h.x === x && h.side !== side);
    if (twin) throw new Error(`canHatches: hatch_${side}${i} mirrors another at x ${x}`);
    const { r: cr } = list[can];
    const sgn = side === 'p' ? -1 : 1;
    const z = sgn * Math.sqrt(cr * cr - y * y);
    const n = new THREE.Vector3(0, y / cr, z / cr).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n), 'XYZ');
    const name = `hatch_${side}${i}`;
    const frame = group(root, name, { at: [x, y, z], rot: [e.x, e.y, e.z] });
    add(frame, `${name}_collar`, cyl(r, r * 1.1, proud + sink, rule.round(r * 1.1)), collar, [0, (proud - sink) / 2, 0]);
    const doorR = r * 0.87;
    add(frame, `${name}_door`, cyl(doorR, doorR, 0.4, rule.round(doorR)), door, [0, proud + 0.2, 0]);
    const ring = torus(r, tube, rule.round(tube), rule.round(r + tube)).rotateX(Math.PI / 2);
    add(frame, `${name}_rim`, ring, rim, [0, proud, 0]);
    // The wheel's tube is a polygon of the rule's count with a vertex
    // outward in the ring's plane, so its underside is t · cos(π/n) below
    // its centre (`deckHatches`); it lies on the door's face by that.
    const lift = wheel.t * Math.cos(Math.PI / rule.round(wheel.t));
    const spokes = torus(wheel.R, wheel.t, rule.round(wheel.t), rule.round(wheel.R + wheel.t)).rotateX(Math.PI / 2);
    add(frame, `${name}_wheel`, spokes, grey, [0, proud + 0.4 + lift, 0]);
    add(frame, `${name}_hub`, cyl(hub.r, hub.r, hub.h, rule.round(hub.r)), rust, [0, proud + 0.4 + hub.h / 2 - 0.1, 0]);
    for (let k = 0; k < lugs; k++) {
      const a = (Math.PI * (2 * k + 1)) / lugs;
      const [lx, , lz] = polar(a, r + 0.05);
      add(frame, `${name}_lug_${k}`, box(0.6, 0.7, 0.9), rust, [lx, proud - 0.7, lz], [0, -a, 0]);
    }
  });
}

/**
 * The listening turret: the dome as the Klaxon builds one — a drum skirt
 * of newer plate stood on a can's crown and sunk into it so its rim meets
 * the shoulder plates either side, the dome a hemisphere of hull black
 * pressed to `squash` on it, `ribs` half-rings of older plate over the
 * dome a turn apart with their feet on the skirt's rim,
 * a ring of `rivets` boxes round the skirt's upper rim, and on the dome's
 * crown the lit boss, a disc facing straight up — the chart's one upward
 * emitter on a hull that idles at SIG 14, and not the dome, which at this
 * size would be its whole light budget (`dome_skirt · dome · dome_rib_0.. ·
 * dome_rivet_0.. · dome_crown`). The skirt's centre is dropped onto `on`
 * under `[x, z]` and stood `skirt.h / 2 − skirt.sink` up from it. A hull
 * whose block puts no light on the dome at any band — the Acolyte's lights
 * its knees and nothing else (#1439) — passes `crown: null` and gets the
 * dome without the boss: not a boss clad dark, since a part the block
 * never lights is not a later band's lamp (docs/models-plan.md §3.2).
 * `plumb` seats the skirt straight up from the crown under it rather than
 * along the facet's normal there (the note in the body).
 */
export function listeningTurret(root, { grey, black, rust, lampM }, opts) {
  const { on, x, z = 0, r, skirt, squash, ribs, rivets, crown, plumb = false, cut: rule = METRE } = opts;
  // `seat` stands a part off along the facet's normal under its station.
  // On a can whose count is a multiple of four the crown is a ridge
  // (`crownOnX`), and the facet it hits leans 15° at twelve: the Acolyte's
  // skirt stood 0.23 m to starboard of its keel that way (#1439 review).
  // `plumb` takes the surface point and stands the skirt straight up from
  // it; the Verger's fourteen-sided can has a plate on its crown and reads
  // the same either way, so it says nothing.
  const stand = skirt.h / 2 - skirt.sink;
  const { at } = plumb
    ? (({ at: hit }) => ({ at: [hit[0], hit[1] + stand, hit[2]] }))(seat(root, on, [x, 0, z], { drop: true }))
    : seat(root, on, [x, 0, z], { drop: true, stand });
  const [sx, sy, sz] = at;
  const n = rule.round(r);
  add(root, 'dome_skirt', cyl(r, r, skirt.h, n), grey, at);
  const top = sy + skirt.h / 2;
  const quarter = Math.PI / 2;
  const [round, down] = rule.orb(r, { thetaLength: quarter });
  add(
    root,
    'dome',
    new THREE.SphereGeometry(r, round, down, 0, Math.PI * 2, 0, quarter),
    black,
    [sx, top, sz],
    [0, 0, 0],
    [1, squash, 1]
  );
  // The rib's ring is drawn at the dome's own radius, not pushed out by
  // the dome's sag as a structure's ribs are (`ribbedDome`): its polygon
  // then lies on the dome's meridian polygon — both count the rule's at
  // this radius, both start at the horizontal — so the tube stands half
  // proud all the way over, and its feet, `r ± t` at the skirt's top, land
  // on the skirt's plates in every bearing. Pushed out by the sag they
  // cleared the skirt's apothem by 0.06 m on the rib along the keel
  // (#1438 review).
  const tubular = rule.round(r + ribs.t, Math.PI);
  const rib = new THREE.TorusGeometry(r, ribs.t, rule.round(ribs.t), tubular, Math.PI);
  for (let i = 0; i < ribs.count; i++)
    add(root, `dome_rib_${i}`, rib, rust, [sx, top, sz], [0, (i * Math.PI) / ribs.count, 0], [1, squash, 1]);
  // The rivets sit on the skirt's plates, an apothem out, each turned to
  // its plate; the count is the skirt's so one lands mid-plate each.
  const apothem = r * Math.cos(Math.PI / n);
  for (let k = 0; k < n; k++) {
    const a = (Math.PI * (2 * k + 1)) / n;
    const [rx, , rz] = polar(a, apothem + rivets.size[2] / 2 - rivets.sink);
    add(root, `dome_rivet_${k}`, box(...rivets.size), grey, [sx + rx, top - rivets.below, sz + rz], [0, -a, 0]);
  }
  if (!crown) return;
  const bossY = top + r * squash - crown.sink + crown.h / 2;
  add(root, 'dome_crown', cyl(crown.r, crown.r, crown.h, rule.round(crown.r)), lampM, [sx, bossY, sz]);
}

/**
 * Ballast tanks under the chine, `[name, x, length, seed]` each — a drum of
 * newer plate laid along X and capped both ends with a frustum of older
 * plate drawn in to `cap.tip` of its radius (`ballast_s · ballast_cap_sf ·
 * ballast_cap_sa · …`), the rule's count on all three at the drum's radius.
 * Each is seated from its seed on the nearest skin of `on`, stood its
 * radius off less `sink`, so the pair meets the can wherever its chine is.
 * Not `ballastBlisters`, which is a mirrored pair: the kind's two tanks are
 * of unequal length and station, the starboard the longer and further aft
 * (hulls/verger.mjs), and a list says so where a `bothSides` cannot.
 */
export function keelTanks(root, { grey, rust }, { on, tanks, r, cap, sink, cut: rule = METRE }) {
  const n = rule.round(r);
  for (const [tag, x, length, seed] of tanks) {
    const { at } = seat(root, on, [x, seed[0], seed[1]], { stand: r, sink });
    const [, y, z] = at;
    add(root, `ballast_${tag}`, cyl(r, r, length, n), grey, [x, y, z], TO_BOW);
    const reach = length / 2 + cap.length / 2 - cap.sink;
    add(root, `ballast_cap_${tag}f`, cyl(cap.tip * r, r, cap.length, n), rust, [x + reach, y, z], TO_BOW);
    add(root, `ballast_cap_${tag}a`, cyl(r, cap.tip * r, cap.length, n), rust, [x - reach, y, z], TO_BOW);
  }
}

/**
 * The single ducted drive: the duct, a tube of newer plate `length` long
 * from `stern` forward with its bore faced in (kit.mjs `loft`), set
 * `sink` into the cap ahead of it; the hub, a drum of hull black on the
 * axis with its after face at the stern; `vanes.count` stator vanes of
 * older plate from hub to bore, a box each, holding the duct to the hub
 * the way the Klaxon holds anything — with plate; and `blades.count` screw
 * blades fanned `blades.pitch` apart on the hub inside the duct's after
 * end, in grey (`drive_duct · prop_hub · drive_vane_0.. · prop_blade_0..`).
 * `tailScrew` above is the Chorister's open screw in a short shroud; a
 * duct is the block's word for the Verger, and nothing on it is lit.
 */
export function ductedDrive(root, { grey, black, rust }, opts) {
  const { stern, length, r, wall, sink, hub, vanes, blades, cut: rule = METRE } = opts;
  const inner = r - wall;
  const fore = stern + length + sink;
  const profile = [[stern, inner], [stern, r], [fore, r], [fore, inner], [stern, inner]];
  add(root, 'drive_duct', loft(profile, rule.round(r)), grey);
  add(root, 'prop_hub', cyl(hub.r, hub.r, hub.length, rule.round(hub.r)), black, [stern + hub.length / 2, 0, 0], TO_BOW);
  const span = inner - hub.r + 0.4;
  const rc = (hub.r + inner) / 2;
  for (let i = 0; i < vanes.count; i++) {
    const a = vanes.phase + (i * 2 * Math.PI) / vanes.count;
    add(root, `drive_vane_${i}`, box(vanes.chord, span, vanes.t), rust, [vanes.x, rc * Math.cos(a), rc * Math.sin(a)], [a, 0, 0]);
  }
  const blade = box(...blades.size);
  for (let i = 0; i < blades.count; i++)
    add(root, `prop_blade_${i}`, blade, grey, [blades.x, 0, 0], [i * blades.pitch, 0, 0]);
}

/* --------------------------------------------------------------------------
 * The Acolyte, the Klaxon's (#1439): the scout's plan — "a squat
 * three-tergite carapace, wider in its limbs than in its shell, with six
 * hydrophone limbs walked out and planted … a listening dome sunk low into
 * the middle tergite" (docs/asset-prompts-3d.md, UNIT — Acolyte) — on the
 * Chorister's cans and the Verger's turret. What neither section has is
 * the limb: a planted leg in the Klaxon's boxy jointed language, which is
 * a crawler's outrigger and not a crab's — a riveted hip bracket bolted to
 * the can's flank, a box girder of a femur, a knee block that carries the
 * one lamp, a hydraulic drum of a tibia, an ankle collar, and a transducer
 * pad for a foot, planted. Built, not ported: every number is the hull
 * script's.
 * ------------------------------------------------------------------------ */

/**
 * The flank of the can under station `x` at height `y`: the can of `cans`
 * (`{ x, r, length }`, as `cans` draws them) whose body spans `x`, and the
 * half-beam of its skin there. A station on no can's body is an error, so
 * a leg never roots on a cap or on water.
 */
function canFlank(list, x, y) {
  const can = list.find((c) => Math.abs(x - c.x) <= c.length / 2);
  if (!can) throw new Error(`canFlank: no can body under x = ${x}`);
  if (Math.abs(y) >= can.r) throw new Error(`canFlank: y = ${y} is off a can of radius ${can.r}`);
  return Math.sqrt(can.r * can.r - y * y);
}

/**
 * A rank that must not mirror (docs/models-plan.md §3.6): refuses any two
 * of `spots` (`[name, x, y, z]`) that stand within `tol` of each other's
 * reflection across the keel, as the Directorate's own rule does.
 */
function refuseMirror(what, spots, tol = 0.5) {
  for (const [a, ax, ay, az] of spots)
    for (const [b, bx, by, bz] of spots)
      if (a < b && Math.abs(ax - bx) < tol && Math.abs(ay - by) < tol && Math.abs(az + bz) < tol)
        throw new Error(`${what}: ${a} and ${b} mirror across the keel`);
}

/**
 * A box bone from `a` to `b`, `h` tall and `w` wide in section with its
 * height held as near the vertical as its slope allows — a girder, not a
 * strut turned by the minimal rotation, whose roll a leaning bone leaves
 * wherever the rotation's axis puts it. `overlap` lengthens it by that
 * much at both ends so it roots inside the blocks it joins.
 */
function girder(root, name, mat, a, b, [h, w], overlap = 0) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const xAxis = d.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const yAxis = up.sub(xAxis.clone().multiplyScalar(up.dot(xAxis))).normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis);
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis), 'XYZ');
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  return add(root, name, box(d.length() + 2 * overlap, h, w), mat, mid, [e.x, e.y, e.z]);
}

/** A drum bone from `a` to `b` at the rule's count, born on Y and turned onto the line. */
function drumBone(root, name, mat, r, a, b, rule, overlap = 0) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  return add(root, name, cyl(r, r, d.length() + 2 * overlap, rule.round(r)), mat, mid, [e.x, e.y, e.z]);
}

/**
 * The carbody: the shell's section carried in boxes, as the Klaxon carries
 * a section it will not curve — a riveted deck the hull's length, stepped
 * in beam at the seams as the Directorate's tergites step, with the
 * pressure cans standing up through it (the Verger's V-grooved hold and
 * the Freighter's box hull are the same grammar). `decks` is `[name, x,
 * length, halfBeam, bottom, top]` each, a box of older plate centred at
 * `x` on the keel, from `bottom` to `top`, so most of each station's
 * area is at full beam and the head-on silhouette is wider than tall
 * (#1439 review). Returns `beamAt(x)`, the half-beam of the deck under a
 * station, for the hips to bolt to, with `beamAt.top(x)` the deck plate's
 * height there.
 */
export function carbody(root, mat, { decks }) {
  for (const [name, x, length, half, bottom, top] of decks)
    add(root, name, box(length, top - bottom, half * 2), mat, [x, (top + bottom) / 2, 0]);
  const under = (x) => {
    const deck = decks.find(([, dx, length]) => Math.abs(x - dx) <= length / 2);
    if (!deck) throw new Error(`carbody: no deck under x = ${x}`);
    return deck;
  };
  const beamAt = (x) => under(x)[3];
  // The deck plate's height under a station, for a fitting laid on it.
  beamAt.top = (x) => under(x)[5];
  return beamAt;
}

/**
 * Hydrophone legs walked out and planted: the Acolyte's array in the
 * stance it hears at 85 in (docs/models-plan.md §3.5), the Klaxon's way.
 * Each leg is ten parts in order, `leg_${side}${i}_hip`, `_hip_rivet_0`,
 * `_hip_rivet_1`, `_femur`, `_knee`, `_lamp`, `_tibia`, `_ankle`,
 * `_foot_stem`, `_foot`:
 *
 * - the **hip**, a bracket of older plate, a box of `hip.size` (fore and
 *   aft before the yaw — across the leg, the way the rivets lie along it
 *   — then tall, then out along the leg) yawed to the leg's rake with its centre `hip.sink`
 *   inside the flank at `hip.y` — the outboard face `hip.on` gives, as
 *   `{ s, p }` (one z a side) or as `(x, side) => z` (the Acolyte's
 *   stepped carbody, `carbody`), the can's skin `canFlank` finds there
 *   otherwise — so its inboard half is in the hull and its outboard face
 *   is the plate the femur comes off; two rivet heads of `hip.rivet`,
 *   fore and aft of the femur at `rivet.pitch` and `rivet.out` along the
 *   leg from the bracket's centre, on the bracket's top or — where
 *   `rivet.top(x, side)` gives the height of a plate over the hip, the
 *   Acolyte's deck — on that plate, the bracket's bolts through it;
 * - the **femur**, a box girder of newer plate `femur.section` (`[h, w]`)
 *   from the hip `femur.reach` outboard along the rake and `femur.rise`
 *   up to the knee, rooted `femur.root` into the bracket and the block;
 * - the **knee**, a block of hull black of `knee.size`, yawed to the rake,
 *   and on its upward face the **lamp**, a square plate of `lamp.size`
 *   and `lamp.h`, sunk `lamp.sink` into the block — the one lit part on a
 *   leg, and the one joint that stands clear of the shell facing up
 *   (hulls/acolyte.mjs says why the knee);
 * - the **tibia**, a hydraulic drum of newer plate `tibia.r` in radius at
 *   the rule's count, from the knee `tibia.reach` further out and
 *   `tibia.drop` down to the ankle, rooted `tibia.root` into both blocks;
 * - the **ankle**, a collar of older plate `ankle.size`, yawed to the rake;
 * - the **foot**, a transducer pad of hull black — a drum `foot.r` by
 *   `foot.h` at the rule's count on a stem `foot.stem.r` by `foot.stem.h`
 *   straight down from the ankle, `foot.stem.root` up into the collar —
 *   planted flat with its face down, which is what a hydrophone the hull
 *   stands on is.
 *
 * `cans` is the shell as `cans` drew it, where the hips are rooted.
 * `limbs` is `[{ side, x, rake }]`, each at its own signed side, port −z
 * (#642), its station along the hull and its rake in plan, radians ahead
 * of the beam; the reach is read along the raked line, as the Directorate
 * reads its own. A mirrored pair of hips is refused: the kind's stance
 * was a tripod when this was written and repeated on neither side
 * (docs/models-plan.md §3.6), and the light that sits on the knees
 * inherits the rule. #2066 has since paired the Directorate's hips to
 * that navy's silhouette law; this variant keeps the plan it was given
 * (hulls/acolyte-bathyarch.mjs). Returns the joints,
 * `{ side, i, hip, knee, ankle, lamp }` each, for the header to measure.
 */
export function plantedLegs(root, mats, opts) {
  const { bracket, bone, block, pad, lampM } = mats;
  const { cans: list, hip, femur, knee, tibia, ankle, foot, lamp, limbs, cut: rule = METRE } = opts;
  const count = { p: 0, s: 0 };
  const joints = limbs.map(({ side, x, rake = 0 }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`leg_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const flank = typeof hip.on === 'function' ? hip.on(x, side) : hip.on ? hip.on[side] : canFlank(list, x, hip.y);
    const out = [Math.sin(rake), 0, sgn * Math.cos(rake)];
    const from = ([px, py, pz], reach, lift) => [px + out[0] * reach, py + lift, pz + out[2] * reach];
    const at = [x, hip.y, sgn * (flank - hip.sink)];
    const kneeAt = from(at, femur.reach, femur.rise);
    const ankleAt = from(kneeAt, tibia.reach, -tibia.drop);
    // A box yawed by θ about Y carries its local +z onto (sin θ, 0, cos θ);
    // sgn · rake lays that on the leg's line either side.
    return { side, i, hip: at, knee: kneeAt, ankle: ankleAt, yaw: sgn * rake };
  });
  refuseMirror('leg', joints.map(({ side, i, hip: at }) => [`leg_${side}${i}`, ...at]));
  joints.forEach((j) => {
    const { side, i, hip: at, knee: kneeAt, ankle: ankleAt, yaw } = j;
    const name = `leg_${side}${i}`;
    const turned = [0, yaw, 0];
    add(root, `${name}_hip`, box(...hip.size), bracket, at, turned);
    const [rw, rh, rd] = hip.rivet.size;
    // The bracket's inboard half is in the hull and its top is under the
    // deck plate, so the heads sit where `rivet.top(x, side)` puts the
    // plate over the hip — the bolts through — `rivet.out` along the leg
    // from the bracket's centre, inboard when negative so a yawed
    // bracket's fore and aft heads both land on the plate (#1439 review);
    // `sgn` turns the bracket's local z outboard either side.
    const sgn = side === 'p' ? -1 : 1;
    const dz = sgn * (hip.rivet.out ?? 0);
    const top = hip.rivet.top ? hip.rivet.top(at[0], side) : at[1] + hip.size[1] / 2;
    const rivetY = top + rh / 2 - hip.rivet.sink;
    for (let k = 0; k < 2; k++) {
      const dx = (k === 0 ? -1 : 1) * hip.rivet.pitch;
      // Along the bracket's own length and depth, which the yaw has turned.
      const px = at[0] + dx * Math.cos(yaw) + dz * Math.sin(yaw);
      const pz = at[2] - dx * Math.sin(yaw) + dz * Math.cos(yaw);
      add(root, `${name}_hip_rivet_${k}`, box(rw, rh, rd), bone, [px, rivetY, pz], turned);
    }
    girder(root, `${name}_femur`, bone, at, kneeAt, femur.section, femur.root);
    add(root, `${name}_knee`, box(...knee.size), block, kneeAt, turned);
    const lampAt = [kneeAt[0], kneeAt[1] + knee.size[1] / 2 + lamp.h / 2 - lamp.sink, kneeAt[2]];
    add(root, `${name}_lamp`, box(lamp.size, lamp.h, lamp.size), lampM, lampAt, turned);
    drumBone(root, `${name}_tibia`, bone, tibia.r, kneeAt, ankleAt, rule, tibia.root);
    add(root, `${name}_ankle`, box(...ankle.size), bracket, ankleAt, turned);
    const stemTop = ankleAt[1] - ankle.size[1] / 2 + foot.stem.root;
    const stemBottom = ankleAt[1] - ankle.size[1] / 2 - foot.stem.h;
    add(
      root,
      `${name}_foot_stem`,
      cyl(foot.stem.r, foot.stem.r, stemTop - stemBottom, rule.round(foot.stem.r)),
      bone,
      [ankleAt[0], (stemTop + stemBottom) / 2, ankleAt[2]]
    );
    add(
      root,
      `${name}_foot`,
      cyl(foot.r, foot.r, foot.h, rule.round(foot.r)),
      pad,
      [ankleAt[0], stemBottom - foot.h / 2 + 0.05, ankleAt[2]]
    );
    j.lamp = lampAt;
  });
  return joints;
}

/* --------------------------------------------------------------------------
 * The Thurible, the Klaxon's (#1440): the censer's plan — "a shield over a
 * tail; the charge rack let into the shield's back as open-topped cells in
 * two ranks, each a round well with a hinged lid, the lids standing open
 * upward … spines off the shield's rim … folded walking limbs, a ribbed
 * pressure keel" (docs/asset-prompts-3d.md, UNIT — Thurible, before
 * #2027) — on the Bulwark's armoured slab and the Chorister's cans. What
 * no section has is
 * the rack, the rim's dressing, the limb folded rather than planted, and
 * the keel: a charge well as the Klaxon builds one — a steel can let into
 * the deck with a dogged lid standing open on its hinge and dog lugs round
 * its collar; whip aerials off brackets on the slab's flank; a two-girder
 * limb folded under the shield on a hip bracket; a pressure drum of a keel
 * with hoop frames round it; and the amber lamps along a rim. Built, not
 * ported: every number is the hull script's.
 * ------------------------------------------------------------------------ */

/**
 * The half-beam of a symmetric plan outline at station `x` — the largest
 * |z| of the outline's edges where they cross `x` — for a rank that asks
 * where the slab's rim is, as the Directorate's rim rules ask its shell
 * (`rimSpines`, `rimPhotophores` in directorate.mjs). Nothing at a station
 * off the plan: a caller refuses to root there.
 */
export function planHalfBeam(outline, x) {
  let best = 0;
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = outline[i];
    const [x1, z1] = outline[(i + 1) % n];
    if (x < Math.min(x0, x1) || x > Math.max(x0, x1)) continue;
    const z = x0 === x1 ? Math.max(Math.abs(z0), Math.abs(z1)) : Math.abs(z0 + ((z1 - z0) * (x - x0)) / (x1 - x0));
    best = Math.max(best, z);
  }
  return best;
}

/**
 * The charge rack as the Klaxon builds one: open-topped cells let into a
 * deck in ranks, `cell_${side}${i}` each and ten parts to a cell, in order
 * `_collar`, `_well`, `_lid`, `_hinge`, `_wheel`, `_hub`, `_lug_0..`:
 *
 * - the **collar**, a steel can `r` outside and `r - wall` inside, one
 *   closed profile through the kit's `loft` stood on end so the well has
 *   an inside, running `sink` into the deck and standing `proud` of it;
 * - the **well**, the floor, a drum of hull black across the bore `depth`
 *   under the collar's top — the dark the chart sees down the bore — and
 *   above the deck it is let into by `proud − depth`, which the builder
 *   holds positive: a floor under the deck's plate is a floor the plate
 *   covers from above, and the bake would see plate down every bore;
 * - the **lid**, a disc of the collar's radius `lid.t` thick hinged at the
 *   collar's aft edge and standing `lid.open` radians up from shut, open
 *   forward and upward, because up is the way the rack fires, its outer
 *   face to the stern; the **hinge**, a pin along the hinge line; and on
 *   the lid's outer face its **dogging wheel**, a torus of `wheel.R` and
 *   `wheel.t` on a **hub** of `hub.r` and `hub.h`, the two turned with the
 *   lid — a Klaxon lid is dogged shut, and the wheel on a standing lid is
 *   what says the cell is open;
 * - `lugs` **dog lugs** round the collar's wall, a box each of `lug` (its
 *   first size radial, its last tangential) at the odd bearings so none
 *   stands at the hinge, turned to its bearing, `lug.below` under the
 *   collar's top.
 *
 * Every ring the collar's count (`cut` at `r`), the well and the lid
 * included, as a can's caps take the can's; the pin, the wheel and the hub
 * at their own. `cells` is `[{ side, x, z }]`, `z` unsigned and the side
 * signing it (port −z, #642), each dropped onto `on` under its station
 * (kit.mjs `seat`) — a deck, where the Directorate's rack asks a crown — and
 * a mirrored pair across the keel is refused. A rack and not a tube: no face
 * of it points along the hull, and nothing here is lit (docs/models-plan.md
 * §3.2 rule 4): the light of a charge is the charge's, above the hull.
 */
export function chargeCans(root, mats, opts) {
  const { collar: collarMat, well: wellMat, lid: lidMat, pin: pinMat, wheel: wheelMat, hub: hubMat, lug: lugMat } = mats;
  const {
    on,
    cells,
    r = 2.8,
    wall = 0.55,
    proud = 2.2,
    sink = 1.2,
    depth = 1.8,
    floor = 0.3,
    lid = { t: 0.25, open: 1.35 },
    hinge = { r: 0.22, length: 0.85 },
    wheel = { R: 0.9, t: 0.1 },
    hub = { r: 0.3, h: 0.4 },
    lug = { size: [0.9, 0.9, 1.2], out: 0.15, below: 0.3 },
    lugs = 4,
    cut: rule = METRE,
  } = opts;
  if (depth >= proud)
    throw new Error(`chargeCans: a well ${depth} m down a collar ${proud} m proud puts its floor under the deck`);
  const count = { p: 0, s: 0 };
  const placed = cells.map(({ side, x, z }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`cell_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const { at } = seat(root, on, [x, 0, sgn * z], { drop: true });
    return { name: `cell_${side}${i}`, at: [x, at[1], sgn * z] };
  });
  refuseMirror('cell', placed.map(({ name, at }) => [name, ...at]));
  const n = rule.round(r);
  // The collar's reach on the keel line: a vertex at a count of four's
  // multiples, the middle of a flat at six, ten and fourteen (`crownOnX`'s
  // rule, turned onto the deck). The hinge lies on that edge and the lid
  // turns about it, so a six-plate collar's pin does not hang off its flat.
  const aft = crownOnX(r, n);
  const inner = r - wall;
  const profile = [[0, inner], [0, r], [proud + sink, r], [proud + sink, inner], [0, inner]];
  const collarGeo = loft(profile, n);
  const wellGeo = cyl(inner, inner, floor, n);
  const lidGeo = cyl(r, r, lid.t, n);
  const pinGeo = cyl(hinge.r, hinge.r, 2 * r * hinge.length, rule.round(hinge.r));
  const wheelGeo = torus(wheel.R, wheel.t, rule.round(wheel.t), rule.round(wheel.R + wheel.t)).rotateX(Math.PI / 2);
  const hubGeo = cyl(hub.r, hub.r, hub.h, rule.round(hub.r));
  const lugGeo = box(...lug.size);
  const { t, open } = lid;
  // The lid's outer face: a roll of `open` about Z carries a disc's +Y
  // onto (−sin open, cos open, 0), aft and up.
  const nrm = [-Math.sin(open), Math.cos(open), 0];
  const onLid = (at, lift) => at.map((c, k) => c + nrm[k] * lift);
  // The wheel's tube is a polygon of the rule's count with a vertex outward
  // in the ring's plane, so its underside is t · cos(π/n) below its centre
  // (`deckHatches`); it lies on the lid's face by that.
  const wheelLift = t / 2 + wheel.t * Math.cos(Math.PI / rule.round(wheel.t));
  placed.forEach(({ name, at: [x, y, z] }) => {
    const top = y + proud;
    add(root, `${name}_collar`, collarGeo, collarMat, [x, y - sink, z], [0, 0, Math.PI / 2]);
    add(root, `${name}_well`, wellGeo, wellMat, [x, top - depth - floor / 2, z]);
    // The lid turns about the hinge at the collar's aft edge: its centre
    // swings round the pin with the roll.
    const lidAt = [x - aft + aft * Math.cos(open), top + t / 2 + aft * Math.sin(open), z];
    add(root, `${name}_lid`, lidGeo, lidMat, lidAt, [0, 0, open]);
    add(root, `${name}_hinge`, pinGeo, pinMat, [x - aft, top, z], [Math.PI / 2, 0, 0]);
    add(root, `${name}_wheel`, wheelGeo, wheelMat, onLid(lidAt, wheelLift), [0, 0, open]);
    add(root, `${name}_hub`, hubGeo, hubMat, onLid(lidAt, t / 2 + hub.h / 2 - 0.1), [0, 0, open]);
    for (let k = 0; k < lugs; k++) {
      const a = (Math.PI * (2 * k + 1)) / lugs;
      const [lx, , lz] = polar(a, r + lug.out);
      add(root, `${name}_lug_${k}`, lugGeo, lugMat, [x + lx, top - lug.below - lug.size[1] / 2, z + lz], [0, -a, 0]);
    }
  });
}

/**
 * Whip aerials off a slab's rim, `rim_whip_${side}${i}` and its
 * `_bracket` each — the Klaxon's reading of a spine off a carapace's rim
 * (directorate.mjs `rimSpines`): a pipe at the rule's count, `r` as
 * `[root, tip]`, rooted `sink` inside the slab's flank at `(x, y)` —
 * `rim(x, y)` gives the half-beam there — canted outboard by `cant` and
 * raked forward by `rake`, one cant and one rake for the rank; and at the
 * root a bracket of older plate, a box of `bracket.size` (along the hull,
 * tall, athwart) with its centre `bracket.sink` inside the flank, the
 * plate the whip is bolted off. A whip laid out past the rim reads as a
 * spike in plan, which is the kind's tell on a hull whose back is a rack.
 * `whips` is `[{ side, x, length }]`, each at its own signed side — port
 * −z (#642) — and a mirrored pair is refused: "spines off the shield's rim
 * at different stations each side".
 */
export function rimWhips(root, { whip: whipMat, bracket: bracketMat }, opts) {
  const { rim, whips: list, y = 1, r = [0.55, 0.2], rake = -0.25, cant = 1.05, sink = 0.8, bracket, cut: rule = METRE } = opts;
  const count = { p: 0, s: 0 };
  const placed = list.map(({ side, x, length }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`rim_whip_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const half = rim(x, y);
    if (half <= sink) throw new Error(`rim_whip_${side}${i}: no slab to root in at x = ${x}`);
    // Euler XYZ is Rx · Ry · Rz: the rake about Z first, then the cant about
    // X, so a +Y pipe's tip lands forward, up, and out past the rim.
    const dir = [-Math.sin(rake), Math.cos(rake) * Math.cos(cant), sgn * Math.cos(rake) * Math.sin(cant)];
    const reach = length / 2 - sink;
    const at = [x + dir[0] * reach, y + dir[1] * reach, sgn * half + dir[2] * reach];
    const bracketAt = [x, y, sgn * (half - bracket.sink)];
    return { name: `rim_whip_${side}${i}`, at, rot: [sgn * cant, 0, rake], length, bracketAt };
  });
  refuseMirror('rim_whip', placed.map(({ name, at }) => [name, ...at]));
  const [rootR, tipR] = r;
  placed.forEach(({ name, at, rot, length, bracketAt }) => {
    add(root, `${name}_bracket`, box(...bracket.size), bracketMat, bracketAt);
    add(root, name, cyl(tipR, rootR, length, rule.round(rootR)), whipMat, at, rot);
  });
}

/**
 * Walking limbs folded under a slab's flanks, `limb_${side}${i}` in five
 * parts each — `_hip`, `_thigh`, `_knee`, `_shin`, `_tip` — the Klaxon's
 * reading of the Directorate's folded steel rank (directorate.mjs
 * `limbs`): a hip bracket of older plate hung from the slab's underside at
 * `under`, its top `sink` into the plate and its foot at the limb's line
 * `y`; a thigh, a box girder of newer plate `thigh.section` (`[h, w]`)
 * `thigh.length` out along the beam and swept forward `thigh.sweep`
 * radians; a knee block of hull black; a shin folded further forward by
 * `shin.sweep`; and a tip block. Matched ranks are the kind's
 * regimentation, and the one pair this navy's Thurible allows: `limbs` is
 * `[{ x, z }]`, a hip a station at unsigned `z`, drawn both sides
 * (kit.mjs `bothSides`, starboard first), each with its own `under` where
 * the belly over it is not the rank's `under`. Returns the tips, `[side,
 * i, x, z]` each, for the header to measure against the rim.
 */
export function foldedLimbs(root, { bracket, girder: girderMat, block }, opts) {
  const { limbs, y, under, sink = 0.3, hip, thigh, knee, shin, tip } = opts;
  const tips = [];
  bothSides((side, sgn) =>
    limbs.forEach(({ x, z, under: own = under }, i) => {
      const name = `limb_${side}${i}`;
      const hipAt = [x, y, sgn * z];
      // A limb may carry its own `under` for a body whose belly is not one
      // height — the Lure's three lapped slabs (#1441); the Thurible's one
      // shield hands every hip the same.
      const top = own + sink;
      const bottom = y - thigh.section[0] / 2;
      add(root, `${name}_hip`, box(hip.size[0], top - bottom, hip.size[1]), bracket, [x, (top + bottom) / 2, sgn * z]);
      const kneeAt = [x + thigh.length * Math.sin(thigh.sweep), y, sgn * (z + thigh.length * Math.cos(thigh.sweep))];
      const tipAt = [
        kneeAt[0] + shin.length * Math.sin(shin.sweep),
        y,
        kneeAt[2] + sgn * shin.length * Math.cos(shin.sweep),
      ];
      girder(root, `${name}_thigh`, girderMat, hipAt, kneeAt, thigh.section, thigh.root);
      // A box yawed by θ about Y carries its local +z onto (sin θ, 0, cos θ);
      // sgn · sweep lays it on the bone's line either side (`plantedLegs`).
      add(root, `${name}_knee`, box(...knee.size), block, kneeAt, [0, sgn * thigh.sweep, 0]);
      girder(root, `${name}_shin`, girderMat, kneeAt, tipAt, shin.section ?? thigh.section, shin.root ?? thigh.root);
      add(root, `${name}_tip`, box(...tip.size), block, tipAt, [0, sgn * shin.sweep, 0]);
      tips.push([side, i, tipAt[0], tipAt[2]]);
    })
  );
  return tips;
}

/**
 * A ribbed pressure keel: one drum of hull black under the belly, `radii`
 * `[fore, aft]` over `length` at the rule's count, laid along the hull at
 * `[x, y]`, and `ribs.count` hoop frames of older plate round it, `keel_rib_i`
 * each — a torus `ribs.t` thick standing `ribs.proud` of the drum's own
 * radius at its station, evenly from `ribs.inset` inside one end to
 * `ribs.inset` inside the other, the rule's count on ring and tube. The
 * one rib a pressure vessel demands, as `canHoops` arches over a hold
 * can; a full ring here, since the keel is seen from under the step and
 * its crown is buried in the plates over it.
 */
export function ribbedKeel(root, { keel: keelMat, rib: ribMat }, opts) {
  const { x, y, radii, length, ribs, cut: rule = METRE } = opts;
  const [fore, aft] = radii;
  add(root, 'keel', cyl(fore, aft, length, rule.round(Math.max(fore, aft))), keelMat, [x, y, 0], TO_BOW);
  const { count, t, proud, inset } = ribs;
  for (let i = 0; i < count; i++) {
    const f = count > 1 ? i / (count - 1) : 0.5;
    const rx = x + (length / 2 - inset) * (1 - 2 * f);
    const r = fore + ((aft - fore) * (x + length / 2 - rx)) / length + proud;
    const hoop = torus(r, t, rule.round(t), rule.round(r + t)).rotateY(Math.PI / 2);
    add(root, `keel_rib_${i}`, hoop, ribMat, [rx, y, 0]);
  }
}

/**
 * Lamps along a rim, `${name}_${side}${j}` each: a rank a side, `ranks.s`
 * and `ranks.p` as `{ from, pitch, count }` — its first mark at station
 * `from` and the rest `pitch` metres aft of it — every mark at `at` of the
 * rim's half-beam there (`rim(x)`) and dropped onto `on` under that
 * station, a square plate of `size` and `h` lying on the facet it lands on
 * with its underside `sink` into it (kit.mjs `seat`). The Directorate's
 * `rimPhotophores` on a slab and on cans; the two ranks carry their own
 * numbers, and the one pair the two could still produce is refused: a
 * pattern that repeats on neither side.
 */
export function rimLamps(root, lampM, opts) {
  const { name, ranks, rim, on, at, size, h = 0.4, sink = 0.1 } = opts;
  const spots = [];
  for (const side of ['s', 'p']) {
    const rank = ranks[side];
    if (!rank) continue;
    const sgn = side === 'p' ? -1 : 1;
    for (let j = 0; j < rank.count; j++) {
      const x = rank.from - rank.pitch * j;
      const half = rim(x);
      if (half <= 0) throw new Error(`${name}_${side}${j}: no rim at x = ${x}`);
      const z = sgn * at * half;
      const rest = seat(root, on, [x, 0, z], { drop: true, stand: h / 2, sink });
      spots.push([`${name}_${side}${j}`, rest.at, rest.rot]);
    }
  }
  refuseMirror(name, spots.map(([n, p]) => [n, ...p]));
  const plate = box(size, h, size);
  for (const [n, p, rot] of spots) add(root, n, plate, lampM, p, rot);
}

/* --------------------------------------------------------------------------
 * The Lure (#1441): the song, said the Klaxon's way. What the kind adds
 * that no Klaxon hull before it had — a body in three lapped slabs rather
 * than one shield, a tail that opens into hinged vanes rather than a stern
 * block, a toothed rail down the back with one girder arm raised over it
 * to strike it, and a pressure dome standing on a can — is written here,
 * beside the Thurible's section it borrows the rest from (`cans`,
 * `ribbedKeel`, `foldedLimbs`, `rimLamps`, `planHalfBeam`). Every builder
 * takes the numbers the hull hands it; none decides a shape of its own.
 * ------------------------------------------------------------------------ */

/**
 * The body as lapped slabs: `hull_slab_${i}` each, a chamfered plan of
 * `outline` (the top face, kit.mjs `plan`), `depth` between its faces and
 * `bevel` proud all round, at `y`, in the slab's own `mat`; and on each a
 * tier, `armour_tier_${i}`, a square-edged plan `tier.outline` of
 * `tier.depth` standing on the slab's top face in `tier.mat` — the other
 * finish, so a black slab carries a grey tier and a grey slab the older
 * black showing through (`armouredSlab`'s rule, three times over). The
 * slabs are numbered bow first, as the cans are, and each lies at its own
 * `y`: a series stepped down toward the stern, the plate behind tucked
 * under the plate ahead, is what "overlapping" is in plate. Nothing here
 * is lit.
 */
export function slabSeries(root, mats, { slabs }) {
  slabs.forEach(({ outline, depth, bevel = 0, y, mat, tier }, i) => {
    add(root, `hull_slab_${i}`, plan(outline, depth, bevel), mats[mat], [0, y, 0]);
    if (!tier) return;
    const top = y + depth / 2 + bevel;
    add(root, `armour_tier_${i}`, plan(tier.outline, tier.depth), mats[tier.mat], [0, top + tier.depth / 2, 0]);
  });
}

/**
 * Whip aerials standing off a deck, `dorsal_whip_${side}${i}` and its
 * `_bracket` each — the Klaxon's reading of a spine rank down a carapace's
 * back (directorate.mjs `dorsalSpines`): a pipe at the rule's count, `r` as
 * `[root, tip]`, `length` long, dropped onto `on` under `(x, z)` (kit.mjs
 * `seat`) so its foot is `sink` into the plate, raked forward by `rake`
 * radians about the beam; and at the foot a bracket of older plate, a box
 * of `bracket.size` (along the hull, tall, athwart) stood on the deck with
 * `bracket.sink` of it in the plate. `whips` is `[{ side, x, z, length }]`,
 * `z` unsigned and the side signing it (port −z, #642); a mirrored pair is
 * refused, since the rank alternates sides and never repeats.
 */
export function deckWhips(root, { whip: whipMat, bracket: bracketMat }, opts) {
  const { on, whips: list, r = [0.55, 0.2], rake = -0.3, sink = 0.8, bracket, cut: rule = METRE } = opts;
  const count = { p: 0, s: 0 };
  const placed = list.map(({ side, x, z, length }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`dorsal_whip_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const foot = seat(root, on, [x, 0, sgn * z], { drop: true }).at;
    // A rake about Z carries a +Y pipe's tip onto (−sin rake, cos rake, 0):
    // forward for a negative rake, as the navy's spines lean.
    const reach = length / 2 - sink;
    const at = [foot[0] - Math.sin(rake) * reach, foot[1] + Math.cos(rake) * reach, foot[2]];
    const [bl, bh] = bracket.size;
    const bracketAt = [foot[0], foot[1] + bh / 2 - bracket.sink, foot[2]];
    return { name: `dorsal_whip_${side}${i}`, at, length, bracketAt, bl };
  });
  refuseMirror('dorsal_whip', placed.map(({ name, at }) => [name, ...at]));
  const [rootR, tipR] = r;
  placed.forEach(({ name, at, length, bracketAt }) => {
    add(root, `${name}_bracket`, box(...bracket.size), bracketMat, bracketAt);
    add(root, name, cyl(tipR, rootR, length, rule.round(rootR)), whipMat, at, [0, 0, rake]);
  });
}

/**
 * A pressure dome standing on a can: `${name}` the dome, an orb at the
 * rule's count of `r` pressed to `squash` of it tall, its equator at `at`
 * and its lower half inside a skirt, `${name}_skirt`, a drum of the same
 * radius at the rule's count `skirt.h` tall under the equator, so where the
 * can's skin falls away from the dome's rim the skirt meets it — a pressure
 * vessel on a pressure vessel, the one curve the Klaxon allows twice. The
 * Verger's `listeningTurret` is the same idiom with ribs and a lit boss;
 * this one carries no lamp (docs/models-plan.md §3.2 rule 4).
 */
export function pressureDome(root, { dome: domeMat, skirt: skirtMat }, opts) {
  const { name = 'bladder_dome', at: [x, y, z], r, squash = 0.64, skirt, cut: rule = METRE } = opts;
  const s = [r, r * squash, r];
  add(root, `${name}_skirt`, cyl(r, r, skirt.h, rule.round(r)), skirtMat, [x, y - skirt.h / 2, z]);
  add(root, name, new THREE.SphereGeometry(1, ...rule.orb(r)), domeMat, [x, y, z], [0, 0, 0], s);
}

/**
 * A toothed rack down a tail's back — the Klaxon's reading of the kind's
 * stridulating file (directorate.mjs `fileRidge`): a rail of newer plate,
 * `file_rail`, a box girder `rail.h` by `rail.w` in section from station
 * `from` to `to` at `z`, its top a straight line from `top[0]` to `top[1]`;
 * `teeth` square teeth of hull black standing on it, `file_tooth_${i}`,
 * each `tooth.l` long and `tooth.h` tall and the rail's width, one to a
 * pitch with its forward face at the pitch's forward foot; and
 * `file_post_${i}` pedestals of older plate under the rail at
 * `posts.stations`, each a box of the rail's width dropped onto `posts.on`
 * (kit.mjs `seat`) and sunk `posts.sink` into the plate it stands on, so
 * the rail rides the cans' steps rather than following them. Returns
 * `crest(x)`, the teeth's top at a station, for the arm to aim at.
 */
export function toothedRack(root, { rail: railMat, tooth: toothMat, post: postMat }, opts) {
  const { z, from, to, top: [yFrom, yTo], rail, teeth, tooth, posts } = opts;
  const line = (x) => yFrom + ((yTo - yFrom) * (from - x)) / (from - to);
  const slope = Math.atan2(yTo - yFrom, to - from);
  girder(root, 'file_rail', railMat, [from, yFrom - rail.h / 2, z], [to, yTo - rail.h / 2, z], [rail.h, rail.w]);
  const pitch = (from - to) / teeth;
  const toothGeo = box(tooth.l, tooth.h, rail.w);
  for (let i = 0; i < teeth; i++) {
    const x = from - i * pitch - tooth.l / 2;
    add(root, `file_tooth_${i}`, toothGeo, toothMat, [x, line(x) + tooth.h / 2, z], [0, 0, slope]);
  }
  posts.stations.forEach((x, i) => {
    const foot = seat(root, posts.on, [x, 0, z], { drop: true }).at;
    const bottom = foot[1] - posts.sink;
    const topY = line(x) - rail.h;
    add(root, `file_post_${i}`, box(rail.w, topY - bottom, rail.w), postMat, [x, (topY + bottom) / 2, z]);
  });
  return (x) => line(x) + tooth.h;
}

/**
 * The striking arm: one jointed girder arm raised over the back,
 * `${name}_hip`, `_femur`, `_knee`, `_tibia`, `_wrist` and the striker
 * itself, `${name}` — the Klaxon's reading of the kind's plectrum limb
 * (directorate.mjs `plectrumLimb`). The joints are given — `hip` on a
 * can's flank, `knee` above the back, `wrist` over the rail, the striker's
 * `tip` just clear of its teeth — and the bones drawn between them on
 * `foldedLimbs`' rule (`girder`): a hip bracket of older plate, a box of
 * `bracket.size` centred on the hip; a femur and a tibia, box girders of
 * newer plate in `femur` and `tibia` section (`[h, w]`), rooted `overlap`
 * into the blocks they join; a knee block and a wrist block of hull black.
 * The striker is a four-sided wedge of hull black from the wrist to the
 * tip, `pick.r` across at its base and pressed to `pick.flat` of that
 * across the beam, so its broad face lies along the hull and its edge
 * across the rail's teeth; its frame is built — +Y onto the aim, the beam
 * axis kept as near the hull's beam as the aim allows — as the kind's is.
 * The one limb on the hull that stands up; "raised" is the state it is
 * built in (docs/models-plan.md §3.5).
 */
export function pickArm(root, { bracket: bracketMat, girder: girderMat, block: blockMat, pick: pickMat }, opts) {
  const {
    hip,
    knee,
    wrist,
    tip,
    bracket,
    femur = [1.0, 0.9],
    tibia = [0.9, 0.8],
    blocks = { knee: [1.4, 1.2, 1.4], wrist: [1.2, 1.0, 1.2] },
    pick = { r: 1.2, flat: 0.3 },
    overlap = 0.3,
    name = 'plectrum',
  } = opts;
  add(root, `${name}_hip`, box(...bracket.size), bracketMat, hip);
  girder(root, `${name}_femur`, girderMat, hip, knee, femur, overlap);
  add(root, `${name}_knee`, box(...blocks.knee), blockMat, knee);
  girder(root, `${name}_tibia`, girderMat, knee, wrist, tibia, overlap);
  add(root, `${name}_wrist`, box(...blocks.wrist), blockMat, wrist);
  const W = new THREE.Vector3(...wrist);
  const T = new THREE.Vector3(...tip);
  const aim = T.clone().sub(W);
  const yAxis = aim.clone().normalize();
  const beam = new THREE.Vector3(0, 0, 1);
  const zAxis = beam.sub(yAxis.clone().multiplyScalar(beam.dot(yAxis))).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis), 'XYZ');
  const mid = W.clone().add(T).multiplyScalar(0.5).toArray();
  // Four sides at a phase of π/4: a square with its flats on the frame's
  // axes, which the press then flattens across the beam (`squareWedge`).
  add(root, name, cyl(0, pick.r, aim.length(), 4, Math.PI / 4), pickMat, mid, [e.x, e.y, e.z], [1, 1, pick.flat]);
}

/**
 * A sounding vane's outline in its own frame: the root at the origin, the
 * vane running aft along −x, `root` and `tip` its half-widths at the root
 * and at the squared end, the widening straight — a trapezoid of plate
 * with a squared end, where the kind's paddle shoulders and chamfers
 * (directorate.mjs `paddle`).
 */
const vane = ({ length, root, tip }) => [
  [0, root],
  [-length, tip],
  [-length, -tip],
  [0, -root],
];

/**
 * The sounding fan as the Klaxon builds one: five hinged steel vanes
 * opened wide astern, two a side about a telson, each a frame of its own
 * (`telson`, `fan_${side}${i}`, i = 0 the inner pair and 1 the outer)
 * placed at the fan's root `at` — `dx` along the hull and `y` up from it,
 * the pairs `dz` off the keel at their own signed z, port negative (#642),
 * yawed `spread` radians out from the keel on their own side — holding, in
 * order: a `_plate`, the kit's `plan` of `vane` above, `t` thick and
 * square-edged; a `_rib`, a bar of `rib.w` by `rib.h` down the plate's
 * centreline from `rib.from` to `rib.to` of its length — from just aft of
 * the knuckle on a vane that folds — sunk `rib.sink` into the top face, in
 * `ribMat` — the lamp family's unlit finish, since
 * "each plate of the fan lit along its rib" is the singing band and this
 * is the resting one (docs/models-plan.md §3.2 rule 2), and never a lamp;
 * on a vane that folds (one with a `hinge`), a `_pin`, a vertical drum at
 * the rule's count `hinge.r` in radius standing through the plate at
 * `hinge.at` along its axis, and a `_knuckle_u` and `_knuckle_l`, boxes of
 * `hinge.knuckle` (along the vane, tall, across) lying on the plate's two
 * faces round the pin; and `_rivet_${k}` square-headed rivets in a row
 * along each long edge, `rivets.inset` in from it, from `rivets.from` of
 * the length aft at `rivets.pitch`, `rivets.size` each, half their height
 * proud of the top face. The plates alternate through `skins` from the
 * telson outward.
 *
 * The pairs are matched: "two a side about a telson" is the block's own
 * count, and an instrument is tuned symmetric — the kind's licence
 * (directorate.mjs `soundingFan`), and this navy's `foldedLimbs` is the
 * other pair it allows; neither carries light. Composed as §3.6 asks all
 * the same: each vane placed on its own side at its own signed z and its
 * own yaw, never through `bothSides`. Nothing on the fan points and
 * nothing on it fires.
 */
export function soundingVanes(root, mats, opts) {
  const { skins, rib: ribMat, pin: pinMat, knuckle: knuckleMat, rivet: rivetMat } = mats;
  const {
    at: [ax, ay] = [0, 0],
    t = 0.6,
    rib = { w: 0.7, h: 0.4, from: 0.08, to: 0.92, sink: 0.1 },
    rivets = null,
    telson: tl,
    pairs,
    cut: rule = METRE,
  } = opts;
  const blade = (frame, name, shape, skin) => {
    add(frame, `${name}_plate`, plan(vane(shape), t), skin);
    // On a vane that folds the rib runs from the knuckle aft, so the hinge
    // strap lies on plate and not on the rib; the telson's runs the length.
    const hinge = shape.hinge;
    const ribFrom = hinge
      ? (hinge.at + hinge.knuckle[0] / 2 + (hinge.clear ?? 0.2)) / shape.length
      : rib.from;
    const ribLength = (rib.to - ribFrom) * shape.length;
    add(frame, `${name}_rib`, box(ribLength, rib.h, rib.w), ribMat, [
      -(ribFrom * shape.length + ribLength / 2),
      t / 2 + rib.h / 2 - rib.sink,
      0,
    ]);
    if (hinge) {
      const { r, at: s, knuckle } = hinge;
      const kh = knuckle[1];
      const pinH = t + 2 * kh + 2 * (hinge.proud ?? 0.3);
      add(frame, `${name}_pin`, cyl(r, r, pinH, rule.round(r)), pinMat, [-s, 0, 0]);
      add(frame, `${name}_knuckle_u`, box(...knuckle), knuckleMat, [-s, t / 2 + kh / 2, 0]);
      add(frame, `${name}_knuckle_l`, box(...knuckle), knuckleMat, [-s, -(t / 2 + kh / 2), 0]);
    }
    if (rivets) {
      const head = box(...rivets.size);
      let k = 0;
      for (let s = rivets.from; s <= shape.length - rivets.from + 1e-9; s += rivets.pitch) {
        const half = shape.root + ((shape.tip - shape.root) * s) / shape.length;
        for (const sgn of [1, -1])
          add(frame, `${name}_rivet_${k++}`, head, rivetMat, [-s, t / 2, sgn * (half - rivets.inset)]);
      }
    }
  };
  const frame = group(root, 'telson', { at: [ax + (tl.dx ?? 0), ay + (tl.y ?? 0), 0] });
  blade(frame, 'telson', tl, skins[0]);
  pairs.forEach((p, i) => {
    // A yaw of +a about Y carries the vane's own −x onto (−cos a, +sin a):
    // aft and to starboard; the port vane takes −a.
    for (const side of ['s', 'p']) {
      const sgn = side === 'p' ? -1 : 1;
      const name = `fan_${side}${i}`;
      const f = group(root, name, {
        at: [ax + (p.dx ?? 0), ay + (p.y ?? 0), sgn * p.dz],
        rot: [0, sgn * p.spread, 0],
      });
      blade(f, name, p, skins[(i + 1) % skins.length]);
    }
  });
}

/* --------------------------------------------------------------------------
 * The line hulls as submarines (#2029, off #2023). docs/factions.md's
 * silhouette law makes a Consortium hull "a submarine that has been repaired
 * rather than replaced": a pressure hull that carries everything, a sail,
 * and the gear the job hangs clear of it. The Light Scout, the Corvette and
 * the Cruiser were the first three redrawn to it, and what they are made of
 * is here for the seven that follow: the pressure hull and its patch plate,
 * the sail, the stern's fins and its shrouded screw, and the three SIZE CLASS
 * features (docs/asset-prompts-3d.md Block 3) — the boom and its boxed
 * sensor head, the sponson with its tube racks, the square screw tunnel.
 *
 * Every builder is in the kit's own frame and in metres: bow on +X, port on
 * −z, kit.mjs `add` and never `part`. A drum lies along the keel by
 * `TO_BOW`, its top to the bow, so its first vertex is on the beam and an
 * even count puts one on each flank: the plan's half-beam is the radius.
 * The crown is a vertex only at a count of four's multiples and the middle
 * of a plate at six, ten and fourteen (`crownOnX`), which is where a sail or
 * a spine plate stands.
 * ------------------------------------------------------------------------ */

/**
 * A pressure hull: the drum from `from` to `to` along the keel at radius
 * `r`, one frustum drawn in to `bow.tip` over `bow.length` ahead of it and
 * one to `stern.tip` over `stern.length` abaft it, each ending in a flat
 * face — "a curve appears only where a pressure vessel ends: a dished head
 * or a bow cone" (docs/factions.md), and in plan each end is a chamfer. All
 * three are cut at the drum's count, the rule read at `r`, the wide rim of
 * each, so their plates meet edge to edge. `frames.x` stands a ring frame
 * at each station, `frames.w` along the keel and `frames.proud` of the
 * skin, at the rule's count for its own radius.
 *
 * Named `<name>`, `<name>_bow`, `<name>_stern` and `<name>_frame_<i>`.
 * `mats` is `{ hull, head, frame }`. Returns `{ n, crown }`: the count, and
 * the height of the skin on the crown.
 */
export function pressureHull(root, { hull, head, frame }, opts) {
  const { name = 'pressure_hull', r, from, to, y = 0, z = 0, bow, stern, frames, cut: rule = METRE } = opts;
  const n = rule.round(r);
  add(root, name, cyl(r, r, to - from, n), hull, [(from + to) / 2, y, z], TO_BOW);
  if (bow) add(root, `${name}_bow`, cyl(bow.tip, r, bow.length, n), head, [to + bow.length / 2, y, z], TO_BOW);
  if (stern)
    add(root, `${name}_stern`, cyl(r, stern.tip, stern.length, n), head, [from - stern.length / 2, y, z], TO_BOW);
  if (frames) {
    const fr = r + frames.proud;
    const ring = cyl(fr, fr, frames.w, rule.round(fr));
    frames.x.forEach((fx, i) => add(root, `${name}_frame_${i}`, ring, frame, [fx, y, z], TO_BOW));
  }
  return { n, crown: y + crownOnX(r, n) };
}

/** A point `stand` off a drum's axis at `deg` round it from the crown, toward starboard. */
const roundShell = ([y, z], reach, deg) => {
  const a = (deg * Math.PI) / 180;
  return [y + reach * Math.cos(a), z + reach * Math.sin(a)];
};

/**
 * Patch plate on a round shell — "repairs show as patch plate in value, not
 * as a bent outline" (docs/factions.md). `[name, finish, [w, d], [x, deg]]`
 * each: a plate `t` thick, `w` along the keel and `d` round the hull, laid
 * on the facet of `on` nearest the point at station `x` and `deg` round
 * from the crown toward starboard, negative to port (kit.mjs `seat`). A
 * plate lies flat on one facet when `d` is under the facet's chord and
 * `deg` is a facet's own bearing. `deckPlates` is the same plate dropped
 * onto a deck from above, and cannot reach a flank. `axis` is the drum's
 * `[y, z]` and `r` its radius.
 */
export function shellPlates(root, mats, { on, r, axis = [0, 0], t, plates }) {
  for (const [name, finish, [w, d], [x, deg]] of plates) {
    if (!mats[finish]) throw new Error(`shellPlates: ${name} asks for '${finish}', not among ${Object.keys(mats)}`);
    const [sy, sz] = roundShell(axis, r + 1, deg);
    const { at, rot } = seat(root, on, [x, sy, sz], { stand: t / 2 });
    add(root, name, box(w, t, d), mats[finish], at, rot);
  }
}

/**
 * Rivet ranks along a round shell: square heads of `size`, half-sunk in the
 * facet of `on` nearest each station, `rows` of `{ tag, deg, stations }` —
 * `deg` round from the crown as `shellPlates` takes it. Named
 * `rivet_<tag><i>`, one box shared; `name` renames the rank, as the Lure's
 * unlit `edge_row_*` studs are.
 */
export function shellRivets(root, mat, { on, r, axis = [0, 0], size, rows, name = 'rivet' }) {
  const head = box(size, size, size);
  for (const { tag, deg, stations } of rows)
    stations.forEach((x, i) => {
      const [sy, sz] = roundShell(axis, r + 1, deg);
      const { at, rot } = seat(root, on, [x, sy, sz]);
      add(root, `${name}_${tag}${i}`, head, mat, at, rot);
    });
}

/**
 * Lamps laid on the plate under them: `[name, [l, h, w], [x, z]]` each, a
 * box `l` along the keel, dropped onto `on` at its station and lying on the
 * facet it lands on (kit.mjs `seat`, `drop`), so each shows its top to the
 * chart and rests on the hull (docs/asset-prompts-3d.md, "Glow encodes
 * loudness").
 */
export function seatedLamps(root, lampM, { on, lamps }) {
  for (const [name, [l, h, w], [x, z]] of lamps) {
    const { at, rot } = seat(root, on, [x, 0, z], { stand: h / 2, drop: true });
    add(root, name, box(l, h, w), lampM, at, rot);
  }
}

/**
 * The sail: one plate stood on edge along the keel, `width` across and
 * `height` tall from `foot`, its two forward corners chamfered `chamfer` —
 * a box with its leading edge cut, never a teardrop — and a cap plate of
 * `cap.t` on its head in another value, `cap.over` proud of the wall all
 * round. `band` lays a lit plate between the wall and the cap, `band.t`
 * thick and `band.over` proud of the wall, named `band.name`: the cap
 * covers all of it but the rim that stands past the cap, so "lit ports"
 * (UNIT — Cruiser) show the chart a lit line round the sail's head and the
 * conn view a lit band under its brow. `planes` hangs a fairwater plane a
 * side, `[chord, t, span]` at station `x` and height `y`, its root
 * `planes.sink` inside the wall.
 *
 * `<name>`, `<band.name>`, `<name>_cap`, `<name>_plane_s` and `_p`. `mats`
 * is `{ wall, cap, plane, band }`. Returns the cap's top.
 */
export function sail(root, { wall, cap: capMat, plane, band: bandMat }, opts) {
  const { name = 'sail', x: [aft, fore], foot, height, width, chamfer, cap, planes, band } = opts;
  const outline = (grow) => {
    const hw = width / 2 + grow;
    const c = chamfer + grow * (Math.SQRT2 - 1);
    return [
      [aft - grow, -hw],
      [fore + grow - c, -hw],
      [fore + grow, -hw + c],
      [fore + grow, hw - c],
      [fore + grow - c, hw],
      [aft - grow, hw],
    ];
  };
  add(root, name, plan(outline(0), height), wall, [0, foot + height / 2, 0]);
  const lit = band ? band.t : 0;
  if (band) add(root, band.name, plan(outline(band.over), lit), bandMat, [0, foot + height + lit / 2, 0]);
  const top = foot + height + lit + (cap ? cap.t : 0);
  if (cap) add(root, `${name}_cap`, plan(outline(cap.over ?? 0), cap.t), capMat, [0, top - cap.t / 2, 0]);
  if (planes) {
    const [chord, t, span] = planes.size;
    bothSides((side, sgn) =>
      add(root, `${name}_plane_${side}`, box(chord, t, span), plane, [
        planes.x,
        planes.y,
        sgn * (width / 2 + span / 2 - (planes.sink ?? 0.2)),
      ])
    );
  }
  return top;
}

/**
 * The stern's four fins: an upper and a lower rudder on the centreline and
 * a plane a side, each one plate `t` thick from `x[0]` to `x[1]`, the
 * rudders from `rudder[0]` to `rudder[1]` off the axis and the planes from
 * `planes[0]` to `planes[1]`. Their roots are inside the stern cone and
 * their after ends carry the screw's shroud (`shroudedScrew`). A plane's
 * tip inside the hull's half-beam adds nothing to the plan's width.
 * `rudder_upper · rudder_lower · stern_plane_s · stern_plane_p`.
 */
export function sternFins(root, mat, { x: [aft, fore], y = 0, t, rudder, planes, lower = rudder }) {
  const cx = (aft + fore) / 2;
  const len = fore - aft;
  add(root, 'rudder_upper', box(len, rudder[1] - rudder[0], t), mat, [cx, y + (rudder[0] + rudder[1]) / 2, 0]);
  add(root, 'rudder_lower', box(len, lower[1] - lower[0], t), mat, [cx, y - (lower[0] + lower[1]) / 2, 0]);
  bothSides((side, sgn) =>
    add(root, `stern_plane_${side}`, box(len, t, planes[1] - planes[0]), mat, [
      cx,
      y,
      (sgn * (planes[0] + planes[1])) / 2,
    ])
  );
}

/**
 * A shrouded screw on an axis along the keel: the shroud, a ring of `tube`
 * section on radius `R` across the keel at `x`; the hub, a drum from
 * `hub.x[0]` aft to `hub.x[1]` forward, `hub.r[0]` at its after end and
 * `hub.r[1]` at its forward; and `blades.count` flat blades through the hub
 * a `1 / count` of a half turn apart, `[chord, length, t]`, each a diameter.
 * Every ring at the rule's count. `tag` names a side's (`_s`, `_p`); one on
 * the keel has none. `prop_shroud · prop_hub · prop_blade_<i>`.
 */
export function shroudedScrew(root, { ring, hub: hubMat, blade }, opts) {
  const { tag = '', x, y = 0, z = 0, shroud, hub, blades, cut: rule = METRE } = opts;
  const sfx = tag ? `_${tag}` : '';
  if (shroud)
    add(
      root,
      `prop_shroud${sfx}`,
      torus(shroud.R, shroud.tube, rule.round(shroud.tube), rule.round(shroud.R + shroud.tube)),
      ring,
      [x, y, z],
      [0, Math.PI / 2, 0]
    );
  const [hAft, hFore] = hub.x;
  add(
    root,
    `prop_hub${sfx}`,
    cyl(hub.r[1], hub.r[0], hFore - hAft, rule.round(Math.max(...hub.r))),
    hubMat,
    [(hAft + hFore) / 2, y, z],
    TO_BOW
  );
  const leaf = box(...blades.size);
  for (let i = 0; i < blades.count; i++)
    add(root, `prop_blade${sfx}_${i}`, leaf, blade, [blades.x ?? x, y, z], [(i * Math.PI) / blades.count, 0, 0]);
}

/**
 * The Light Scout's plan feature (SIZE CLASS — Bathyarch Consortium): "a
 * boxed sensor head on a straight boom, the head carried at least 4 m ahead
 * of the pressure hull and wider than the boom under it". The boom is one
 * square bar along the keel from `boom.x[0]`, inside the bow's face, to
 * `boom.x[1]`, under the head; a collar plate rings its root; the head is a
 * box standing on the boom's forward end, `head.sink` of the boom let into
 * its floor, with a brow over its face, a slot of an aperture in the face
 * and a cheek plate a side. A script checks the two figures the block
 * gives, since they are the feature: `gap`, the clear water between the
 * hull's foremost point and the head's after face, which the builder
 * returns beside `head`, the head's full width over its cheeks.
 *
 * `sensor_boom · boom_collar · sensor_head · sensor_brow · sensor_aperture ·
 * sensor_cheek_p · sensor_cheek_s`. `mats` is `{ boom, collar, head, brow,
 * aperture, cheekP, cheekS }`.
 */
export function sensorBoom(root, mats, opts) {
  const { boom, collar, head, brow, aperture, cheeks, hullBow } = opts;
  const [bAft, bFore] = boom.x;
  const [bh, bw] = boom.section;
  add(root, 'sensor_boom', box(bFore - bAft, bh, bw), mats.boom, [(bAft + bFore) / 2, boom.y, 0]);
  if (collar) add(root, 'boom_collar', box(...collar.size), mats.collar, [collar.x, boom.y, 0]);
  const [hAft, hFore] = head.x;
  const foot = boom.y + bh / 2 - (head.sink ?? 0.3);
  const hy = foot + head.height / 2;
  add(root, 'sensor_head', box(hFore - hAft, head.height, head.width), mats.head, [(hAft + hFore) / 2, hy, 0]);
  if (brow)
    add(root, 'sensor_brow', box(...brow.size), mats.brow, [
      hFore - brow.size[0] / 2 + (brow.over ?? 0),
      foot + head.height + brow.size[1] / 2,
      0,
    ]);
  if (aperture)
    add(root, 'sensor_aperture', box(...aperture.size), mats.aperture, [
      hFore + aperture.size[0] / 2 - (aperture.sink ?? 0.05),
      hy + (aperture.dy ?? 0),
      0,
    ]);
  let width = head.width;
  if (cheeks) {
    const [cl, ch, ct] = cheeks.size;
    width += 2 * (ct - (cheeks.sink ?? 0.05));
    for (const [side, sgn, mat] of [
      ['p', -1, mats.cheekP],
      ['s', 1, mats.cheekS],
    ])
      add(root, `sensor_cheek_${side}`, box(cl, ch, ct), mat, [
        cheeks.x,
        hy + (cheeks.dy ?? 0),
        sgn * (head.width / 2 + ct / 2 - (cheeks.sink ?? 0.05)),
      ]);
  }
  return { gap: hAft - hullBow, head: width, boom: bw };
}

/**
 * The Corvette's plan feature (SIZE CLASS — Bathyarch Consortium): "a
 * square-cornered sponson on each flank, standing at least 4 m clear of
 * the pressure hull, with the torpedo tubes racked on it". A sponson is
 * one box from `x[0]` to `x[1]`, `z[0]` inside the hull's skin to `z[1]`
 * outboard, and square-cornered in plan; its after part stands a step
 * higher (`step`), and each of `racks` lays one rank of tubes on it along
 * the keel, breech at `x[0]` and muzzle at `x[1]`, at the stations
 * `tubes.z` across the sponson, each tube lying `racks[i].sink` (0.08 m)
 * into the plate under its middle — so a rack on the step fires over the
 * rack ahead of it. Every tube carries a muzzle collar in older plate and
 * every rack `straps` across its tubes. Nothing here stands outboard of
 * `z[1]`, so the box alone draws the plan.
 *
 * `sponson_<side> · sponson_step_<side> · torp_<side><rack>_<i> ·
 * torp_collar_<side><rack>_<i> · rack_strap_<side><rack>_<k>`, starboard
 * first. `mats` is `{ body, step, tube, collar, strap }`.
 */
export function tubeSponsons(root, mats, opts) {
  const { x: [aft, fore], z: [inner, outer], y: [foot, top], step, racks, tubes, collar, straps } = opts;
  const { cut: rule = METRE } = opts;
  const wide = outer - inner;
  const ring = cyl(collar.r, collar.r, collar.length, rule.round(collar.r));
  bothSides((side, sgn) => {
    const zc = (sgn * (inner + outer)) / 2;
    add(root, `sponson_${side}`, box(fore - aft, top - foot, wide), mats.body, [(aft + fore) / 2, (foot + top) / 2, zc]);
    if (step) {
      const [sAft, sFore] = step.x;
      const [sIn, sOut] = step.z ?? [inner, outer];
      add(root, `sponson_step_${side}`, box(sFore - sAft, step.rise, sOut - sIn), mats.step, [
        (sAft + sFore) / 2,
        top + step.rise / 2,
        (sgn * (sIn + sOut)) / 2,
      ]);
    }
    racks.forEach(({ x: [breech, muzzle], sink = 0.08 }, k) => {
      const bore = cyl(tubes.r, tubes.r, muzzle - breech, rule.round(tubes.r));
      // A tube lies on a flat of its own (the rule's counts are even and
      // TO_BOW puts a corner on the beam), let `sink` into the plate under
      // its middle: the step where that is on it, the sponson otherwise.
      const at = (breech + muzzle) / 2;
      const onStep = step && at >= step.x[0] && at <= step.x[1];
      const y = top + (onStep ? step.rise : 0) + tubes.r * Math.cos(Math.PI / rule.round(tubes.r)) - sink;
      tubes.z.forEach((tz, i) => {
        add(root, `torp_${side}${k}_${i}`, bore, mats.tube, [(breech + muzzle) / 2, y, sgn * tz], TO_BOW);
        add(root, `torp_collar_${side}${k}_${i}`, ring, mats.collar, [muzzle - collar.inset, y, sgn * tz], TO_BOW);
      });
      const span = tubes.z[tubes.z.length - 1] - tubes.z[0] + 2 * tubes.r + 2 * straps.over;
      const mid = (tubes.z[0] + tubes.z[tubes.z.length - 1]) / 2;
      straps.at.forEach((f, j) =>
        add(root, `rack_strap_${side}${k}_${j}`, box(straps.size[0], straps.size[1], span), mats.strap, [
          breech + f * (muzzle - breech),
          y + tubes.r * Math.cos(Math.PI / rule.round(tubes.r)) + straps.size[1] / 2 - straps.sink,
          sgn * mid,
        ])
      );
    });
  });
  return { clear: outer };
}

/**
 * A saddle tank on each flank: a ballast tank bolted on outside the
 * pressure hull, one slab from `x[0]` to `x[1]` and `z[0]` inside the
 * hull's skin to `z[1]` outboard, `y[0]` to `y[1]`, its two outboard
 * corners chamfered `chamfer` in plan, and `straps.at` bands (fractions of
 * its length, `[length, proud]`) over its top and down its outboard face.
 * It is the Light Scout's, by the owner's reading of 8 December 2026
 * (docs/asset-prompts-3d.md, under the SIZE CLASS blocks): the scout "may
 * bolt a saddle tank to each flank", under the 4 m the block keeps for
 * the Corvette's sponson, and the builder refuses one that stands 4 m.
 *
 * `saddle_tank_<side> · tank_strap_<side>_<k>`, starboard first. `mats` is
 * `{ tank, strap }`; `hull` the pressure hull's half-beam.
 */
export function saddleTanks(root, mats, { x: [aft, fore], z: [inner, outer], y: [foot, top], chamfer, straps, hull }) {
  if (outer - hull >= 4) throw new Error(`saddleTanks: ${outer - hull} m clear of the hull is a sponson`);
  const c = chamfer;
  const [sl, proud] = straps.size;
  bothSides((side, sgn) => {
    const outline = [
      [aft, inner],
      [aft, outer - c],
      [aft + c, outer],
      [fore - c, outer],
      [fore, outer - c],
      [fore, inner],
    ].map(([px, pz]) => [px, sgn * pz]);
    if (sgn < 0) outline.reverse();
    add(root, `saddle_tank_${side}`, plan(outline, top - foot), mats.tank, [0, (foot + top) / 2, 0]);
    straps.at.forEach((f, k) =>
      add(root, `tank_strap_${side}_${k}`, box(sl, top - foot + proud, outer - inner + proud), mats.strap, [
        aft + f * (fore - aft),
        (foot + top) / 2 + proud / 2,
        sgn * ((inner + outer) / 2 + proud / 2),
      ])
    );
  });
}

/**
 * The Cruiser's plan feature (SIZE CLASS — Bathyarch Consortium): "two
 * screw tunnels, one on each quarter, square in plan, each standing at
 * least 4 m clear of the pressure hull, with open water on the keel between
 * them". A tunnel is a square duct of four plates — roof, floor, an inboard
 * and an outboard wall, `wall` thick — from `x[0]` to `x[1]` along the
 * keel and `z[0]` to `z[1]` off it, open fore and aft, so the roof alone
 * draws its plan and the screw shows from astern. Inside it the screw on
 * the duct's axis (`shroudedScrew` with no ring: the duct is the shroud).
 * What carries the duct and the hub is `quarterLegs`, below.
 *
 * `screw_tunnel_<side>_roof · _floor · _in · _out · prop_hub_<side> ·
 * prop_blade_<side>_<i>`, starboard first. `mats` is `{ duct, hub, blade }`.
 */
export function screwTunnels(root, mats, opts) {
  const { x: [aft, fore], z: [inner, outer], y: [foot, top], wall, hub, blades, cut: rule } = opts;
  const len = fore - aft;
  const cx = (aft + fore) / 2;
  const cy = (foot + top) / 2;
  bothSides((side, sgn) => {
    const cz = (sgn * (inner + outer)) / 2;
    const name = `screw_tunnel_${side}`;
    add(root, `${name}_roof`, box(len, wall, outer - inner), mats.duct, [cx, top - wall / 2, cz]);
    add(root, `${name}_floor`, box(len, wall, outer - inner), mats.duct, [cx, foot + wall / 2, cz]);
    add(root, `${name}_in`, box(len, top - foot - 2 * wall, wall), mats.duct, [cx, cy, sgn * (inner + wall / 2)]);
    add(root, `${name}_out`, box(len, top - foot - 2 * wall, wall), mats.duct, [cx, cy, sgn * (outer - wall / 2)]);
    shroudedScrew(root, { hub: mats.hub, blade: mats.blade }, { tag: side, x: blades.x, y: cy, z: cz, hub, blades, cut: rule });
  });
}

/**
 * The legs a Cruiser's tunnels stand on: one plate a side, flat on the
 * screws' axis from `y[0]` to `y[1]`, drawn as `outline` (`[x, z]`, the
 * starboard one; the port one is its mirror). Its inboard edge is inside
 * the hull's stern, its after end runs into the duct and carries the hub,
 * and what shows between is the leg — so a tunnel visibly hangs off the
 * hull's quarter, and nothing ends in a cut face.
 *
 * `drive_leg_s · drive_leg_p`.
 */
export function quarterLegs(root, mat, { outline, y: [foot, top], name = 'drive_leg' }) {
  bothSides((side, sgn) => {
    const pts = outline.map(([px, pz]) => [px, sgn * pz]);
    if (sgn < 0) pts.reverse();
    add(root, `${name}_${side}`, plan(pts, top - foot), mat, [0, (foot + top) / 2, 0]);
  });
}

/**
 * A box pressure hull — "a cylinder or a box carries everything"
 * (docs/factions.md): one eight-sided section swept along the keel, a
 * flat crown `flat` of the half-beam across, a shoulder falling from it
 * to a vertical flank that stands `flank` of the half-height either side
 * of the axis, and the same below. `<name>` is the parallel body from
 * `x[0]` to `x[1]`; `<name>_bow` and `<name>_stern` draw it in to
 * `bow.half` and `stern.half` (`[halfBeam, halfHeight]`) over `bow.length`
 * and `stern.length`, so in plan each end is two straight chamfers and a
 * square face. `frames` are hoops of the same section `proud` of the
 * skin, `<name>_frame_<i>`. Returns the crown's height, the flat's and
 * the hull's half-beam, and the flank's half-height.
 */
export function chinedHull(root, { hull, end, frame }, opts) {
  const { name = 'pressure_hull', x: [aft, fore], half: [hb, hh], y = 0, flat = 0.4, flank = 0.45 } = opts;
  const { bow, stern, frames } = opts;
  const section = [
    [-flat, 1],
    [flat, 1],
    [1, flank],
    [1, -flank],
    [flat, -1],
    [-flat, -1],
    [-1, -flank],
    [-1, flank],
  ];
  // Bow first: the section runs crown, starboard, keel, so its sides face
  // out only that way round (kit.mjs `sweep`, #840).
  const run = (n, m, stations) =>
    add(root, n, uvAlike(sweep(stations.map(([sx, b, h]) => [sx, b, h, y]), section)), m);
  run(name, hull, [
    [fore, hb, hh],
    [aft, hb, hh],
  ]);
  run(`${name}_bow`, end, [
    [fore + bow.length, ...bow.half],
    [fore, hb, hh],
  ]);
  run(`${name}_stern`, end, [
    [aft, hb, hh],
    [aft - stern.length, ...stern.half],
  ]);
  if (frames)
    frames.x.forEach((fx, i) =>
      run(`${name}_frame_${i}`, frame, [
        [fx + frames.w / 2, hb + frames.proud, hh + frames.proud],
        [fx - frames.w / 2, hb + frames.proud, hh + frames.proud],
      ])
    );
  return { crown: y + hh, flat: flat * hb, half: hb, sheer: flank * hh };
}

/**
 * Plates standing on a flank: `[name, finish, [l, h], [x, y], side]`
 * each, a box `l` along the keel and `h` up the flank, `t` thick, laid on
 * the outermost surface of `on` on its beam line (kit.mjs `seat`, `beam`),
 * `side` +1 to starboard. A rivet is a small one.
 */
export function beamPlates(root, mats, { on, t, plates }) {
  for (const [name, finish, [l, h], [x, y], side] of plates) {
    if (!mats[finish]) throw new Error(`beamPlates: ${name} asks for '${finish}', not among ${Object.keys(mats)}`);
    const { at, rot } = seat(root, on, [x, y, 0], { stand: t / 2, beam: side });
    add(root, name, box(l, t, h), mats[finish], at, rot);
  }
}

/**
 * A casing: plate on a pressure hull's crown, a turtleback rather than a
 * deck — swept bow first through `stations` (`[x, halfBeam]` each) at one
 * height,
 * its section a flat crown `crown` of the half-beam across with a shoulder
 * falling from it to the sheer at `sheer` of the half-height, then a
 * vertical wall to the foot. A crown narrower than the hull under it and
 * a falling shoulder are what keep it from reading as "a flat weather deck
 * as wide as the hull" (docs/factions.md). In plan it is straight runs:
 * each pair of stations is one run, and a station drawn in is a chamfer.
 */
export function casing(root, mat, { name = 'casing', stations, y: [foot, top], crown = 0.55, sheer = 0.3 }) {
  const section = [
    [-crown, 1],
    [crown, 1],
    [1, sheer],
    [1, -1],
    [-1, -1],
    [-1, sheer],
  ];
  const hh = (top - foot) / 2;
  const yc = (top + foot) / 2;
  add(
    root,
    name,
    uvAlike(
      sweep(
        stations.map(([x, hb]) => [x, hb, hh, yc]),
        section
      )
    ),
    mat
  );
}

/**
 * The Harvester's dredge gear carried ahead of its bow — "external intake
 * dredge gear" (UNIT — Harvester), and the part of its job that stands
 * clear of the pressure hull (docs/factions.md, "The plan is full, but not
 * a box"): two box girders, `dredge_arm_s` and `_p`, each from `arms.root`
 * inside the hull's bow to `arms.head` past the wheel's axle, `arms.z` off
 * the keel and `arms.section` (`[h, w]`); `dredge_axle_frame`, one beam
 * across both abaft the wheel at `frame.x`, on the arms' line; and
 * between the arms' heads the bucket wheel on its hub (`bucketWheel`,
 * whose numbers are an export's `[across, up, forward]` and are handed
 * over so). The hub is as long as the arms are apart, so it ends inside
 * both. Returns `clear`, the water between `hullBow` and the after edge of
 * the buckets' circle, which a script checks against the law's 4 m.
 */
export function dredgeBoom(root, { arm, frame: frameMat, wheel: wheelMat, hub: hubMat, bucket }, opts) {
  const { arms, frame, wheel, hub, buckets, hullBow, cut: rule = METRE } = opts;
  const [ax, ay] = wheel.at;
  bothSides((side, sgn) =>
    girder(root, `dredge_arm_${side}`, arm, [...arms.root, sgn * arms.z], [...arms.head, sgn * arms.z], arms.section)
  );
  const t = (frame.x - arms.root[0]) / (arms.head[0] - arms.root[0]);
  const fy = arms.root[1] + t * (arms.head[1] - arms.root[1]);
  add(root, 'dredge_axle_frame', box(frame.size[0], frame.size[1], 2 * arms.z + arms.section[1]), frameMat, [
    frame.x,
    fy,
    0,
  ]);
  bucketWheel(
    root,
    { black: wheelMat, rust: hubMat, grey: bucket },
    { at: [0, ay, ax], wheel, hub: { r: hub.r, width: 2 * arms.z }, buckets, cut: rule }
  );
  const reach = buckets.r + buckets.size[1] / 2;
  return { clear: ax - reach - hullBow, bow: ax + buckets.r + buckets.size[2] / 2 };
}

/**
 * A belt conveyor between two points on the keel's plane: `conveyor_ramp`,
 * a box girder `width` across and `t` deep from `from` to `to` (`[x, y]`
 * each, the belt's centreline); a rail a side standing `rails.h` over it,
 * `conveyor_rail_s` and `_p`; `ribs` cleats across the belt at even
 * stations between the ends, `conveyor_rib_<i>`; and a leg a side at
 * `legs.x`, `conveyor_leg_s` and `_p`, from the belt's underside down to
 * the part named `legs.on` (kit.mjs `seat`, `drop`), sunk `legs.sink` into
 * both. The Harvester's runs from abaft its wheel up to its crusher: each
 * stage of the process meets the next.
 */
export function beltConveyor(root, { belt, rail, rib, leg }, opts) {
  const { from, to, width, t, rails, ribs, legs } = opts;
  const a = [from[0], from[1], 0];
  const b = [to[0], to[1], 0];
  girder(root, 'conveyor_ramp', belt, a, b, [t, width]);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  // The belt's upward normal in the keel's plane, for what stands on it.
  const nx = -dy / len;
  const ny = dx / len;
  const up = ny < 0 ? -1 : 1;
  const lift = (h) => [up * nx * h, up * ny * h];
  bothSides((side, sgn) => {
    const z = sgn * (width / 2 + rails.w / 2 - (rails.sink ?? 0.05));
    const [lx, ly] = lift((rails.h - t) / 2);
    girder(root, `conveyor_rail_${side}`, rail, [a[0] + lx, a[1] + ly, z], [b[0] + lx, b[1] + ly, z], [rails.h, rails.w]);
  });
  const pitch = Math.atan2(dy, dx);
  for (let i = 0; i < ribs.count; i++) {
    const f = (i + 1) / (ribs.count + 1);
    const [lx, ly] = lift(t / 2 + ribs.size[1] / 2 - (ribs.sink ?? 0.05));
    add(root, `conveyor_rib_${i}`, box(ribs.size[0], ribs.size[1], width), rib, [from[0] + f * dx + lx, from[1] + f * dy + ly, 0], [
      0,
      0,
      pitch,
    ]);
  }
  if (legs) {
    const f = (legs.x - from[0]) / dx;
    const top = from[1] + f * dy;
    bothSides((side, sgn) => {
      const z = sgn * legs.z;
      const foot = seat(root, legs.on, [legs.x, 0, z], { drop: true }).at[1] - (legs.sink ?? 0.2);
      add(root, `conveyor_leg_${side}`, box(legs.size[0], top - foot, legs.size[1]), leg, [legs.x, (top + foot) / 2, z]);
    });
  }
}

/**
 * Armour sheaths over a pressure hull — the Chorister's "three overlapping
 * segments with the bladder showing through the middle one" (UNIT —
 * Chorister) said on one drum: a sleeve of older plate round the hull's
 * fore and after thirds, `proud` of its skin and cut at the count the rule
 * gives the sleeve's own radius, and the pressure hull bare between them
 * in its paler plate. `sheaths` is `[name, [aft, fore]]` each. A sleeve's
 * ends are plain cut faces, so a script stands a ring frame over each
 * (`pressureHull` `frames`, prouder than the sleeve). The Submersible's
 * two end frames are the same sleeve, short and in the bands' plate: each
 * stands over the seam between the drum and its end.
 */
export function hullSheaths(root, mat, { r, proud, y = 0, z = 0, sheaths, cut: rule = METRE }) {
  const sr = r + proud;
  for (const [name, [aft, fore]] of sheaths)
    add(root, name, cyl(sr, sr, fore - aft, rule.round(sr)), mat, [(aft + fore) / 2, y, z], TO_BOW);
}

/**
 * A stub wing on each flank with a folded jack-leg stowed on it — the
 * Chorister's "folded walking limbs" said the Consortium's way, one pair
 * as the Commune grows one pair of fins (docs/factions.md), and the part
 * of the hull that stands clear of the pressure hull. `stub_wing_<side>`
 * is one box from `x[0]` to `x[1]`, `z[0]` inside the hull's skin to
 * `z[1]` outboard, `y[0]` to `y[1]`, square-cornered in plan. On its top
 * the leg lies folded in the wing's own plane, everything inside the
 * wing's outline: `leg_hip_<side>`, a block against the hull at the
 * forward end; `leg_thigh_<side>`, a box girder aft from it along the
 * hull; `leg_knee_<side>`, a block at the after end as wide as both
 * girders; `leg_shin_<side>`, a girder forward again outboard of the
 * thigh; and `leg_foot_<side>`, a pad at its forward end. Each rests
 * `sink` in the plate under it and runs `lap` into the block it meets.
 * The leg is stationed off `hull`, the drum's half-beam. Returns `clear`,
 * how far the wing's edge stands off `beside`: the half-beam of the widest
 * sheath or frame that lies along the wing, which is what the law's 4 m is
 * measured from, and `hull` where none is named.
 */
export function leggedWings(root, { wing, girder: girderMat, block, pad }, opts) {
  const { x: [aft, fore], z: [inner, outer], y: [foot, top], hull, beside = hull, leg } = opts;
  const { inset, section: [gh, gw], gap, knee, hip, foot: footPad, sink = 0.05, lap = 0.2 } = leg;
  bothSides((side, sgn) => {
    add(root, `stub_wing_${side}`, box(fore - aft, top - foot, outer - inner), wing, [
      (aft + fore) / 2,
      (foot + top) / 2,
      (sgn * (inner + outer)) / 2,
    ]);
    const y = top + gh / 2 - sink;
    const zThigh = hull + inset + gw / 2;
    const zShin = zThigh + gw + gap;
    const kneeX = aft + inset + knee / 2;
    const hipX = fore - inset - hip[0] / 2;
    const footX = fore - inset - footPad[0] / 2;
    add(root, `leg_hip_${side}`, box(hip[0], hip[1], gw + 0.3), block, [hipX, top + hip[1] / 2 - sink, sgn * zThigh]);
    add(root, `leg_thigh_${side}`, box(hipX - kneeX + 2 * lap, gh, gw), girderMat, [(hipX + kneeX) / 2, y, sgn * zThigh]);
    add(root, `leg_knee_${side}`, box(knee, gh + 0.3, 2 * gw + gap + 0.3), block, [
      kneeX,
      top + (gh + 0.3) / 2 - sink,
      (sgn * (zThigh + zShin)) / 2,
    ]);
    add(root, `leg_shin_${side}`, box(footX - kneeX + 2 * lap, gh, gw), girderMat, [(footX + kneeX) / 2, y, sgn * zShin]);
    add(root, `leg_foot_${side}`, box(footPad[0], footPad[1], footPad[2]), pad, [
      footX,
      top + footPad[1] / 2 - sink,
      sgn * zShin,
    ]);
  });
  return { clear: outer - beside };
}

/**
 * A ring of bolt heads on a frame's face: `count` drums of `r` and `h`
 * along the keel, evenly round the axis at `radius`, their middles at `x` —
 * the Submersible's twelve on each end frame. `<name>-<i>`, one drum
 * shared, the first on the crown.
 */
export function boltRing(root, mat, { name, x, radius, count, r, h, y = 0, cut: rule = METRE }) {
  const head = cyl(r, r, h, rule.round(r));
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count;
    add(root, `${name}-${i}`, head, mat, [x, y + radius * Math.cos(a), radius * Math.sin(a)], TO_BOW);
  }
}

/**
 * The Submersible's manipulators, folded and stowed along its bow
 * quarters — "folded manipulator limbs" (UNIT — Abyssal Submersible) said
 * the Consortium's way: one pair of boxed crane arms, and the part of the
 * hull's job that stands clear of the pressure hull (docs/factions.md,
 * "The plan is full, but not a box"). A side, all at one height `y`:
 *
 * - `shoulder_<side>`, a block from `shoulder.z[0]`, inside the hull, out
 *   to the upper arm's outboard face, `shoulder.x` along the keel;
 * - `upper_arm_<side>`, a box girder `upper.w` wide whose inboard face
 *   stands `off` from the keel, from inside the shoulder aft to the elbow;
 * - `elbow_<side>`, a block across both girders at the after end, with
 *   `elbow_pin_<side>`, a drum on Y through it;
 * - `forearm_<side>`, a girder `fore.w` wide, `gap` outboard of the upper
 *   arm, from the elbow forward to the wrist;
 * - `wrist_<side>`, a block on the forearm's forward end, and
 *   `claw_<side>_a` and `_b`, two jaws forward from it, one yawed
 *   `claw.yaw` each way;
 * - `arm_rest_<side>`, a bracket under both girders at `rest.x`, from
 *   `rest.z`, inside whatever carries it, to the forearm's outboard face.
 *
 * Every girder runs `lap` into the block it meets, and the rest is `sink`
 * up into both girders. Returns `outer`, the forearm's outboard face off
 * the keel, for a script to measure the clearance from: off the widest
 * band or frame the arm lies beside, not off the bare drum.
 */
export function foldedManipulators(root, { girder: girderMat, block, joint, claw: clawMat }, opts) {
  const { y, off, upper, fore, gap, shoulder, elbow, wrist, claw, rest, lap = 0.4, cut: rule = METRE } = opts;
  const zUpper = off + upper.w / 2;
  const zFore = off + upper.w + gap + fore.w / 2;
  const outer = off + upper.w + gap + fore.w;
  bothSides((side, sgn) => {
    const [sAft, sFore] = shoulder.x;
    add(root, `shoulder_${side}`, box(sFore - sAft, shoulder.h, off + upper.w - shoulder.z[0]), block, [
      (sAft + sFore) / 2,
      y,
      (sgn * (shoulder.z[0] + off + upper.w)) / 2,
    ]);
    const upFore = sAft + lap;
    const upAft = elbow.x - lap;
    add(root, `upper_arm_${side}`, box(upFore - upAft, upper.h, upper.w), girderMat, [(upFore + upAft) / 2, y, sgn * zUpper]);
    add(root, `elbow_${side}`, box(elbow.l, elbow.h, outer - off + 2 * elbow.over), joint, [
      elbow.x - elbow.l / 2,
      y,
      (sgn * (off + outer)) / 2,
    ]);
    add(root, `elbow_pin_${side}`, cyl(elbow.pin.r, elbow.pin.r, elbow.pin.h, rule.round(elbow.pin.r)), girderMat, [
      elbow.x - elbow.l / 2,
      y,
      (sgn * (off + outer)) / 2,
    ]);
    const foAft = elbow.x - lap;
    const foFore = wrist.x + lap;
    add(root, `forearm_${side}`, box(foFore - foAft, fore.h, fore.w), girderMat, [(foFore + foAft) / 2, y, sgn * zFore]);
    add(root, `wrist_${side}`, box(wrist.l, wrist.h, fore.w + 2 * wrist.over), joint, [wrist.x + wrist.l / 2, y, sgn * zFore]);
    const jaw = box(...claw.size);
    for (const [tag, turn] of [
      ['a', 1],
      ['b', -1],
    ])
      add(
        root,
        `claw_${side}_${tag}`,
        jaw,
        clawMat,
        [wrist.x + wrist.l + claw.size[0] / 2 - lap, y, sgn * zFore + turn * claw.spread],
        [0, -turn * claw.yaw, 0]
      );
    const foot = y - Math.max(upper.h, fore.h) / 2 - rest.h + (rest.sink ?? 0.1);
    add(root, `arm_rest_${side}`, box(rest.l, rest.h, outer - rest.z), block, [
      rest.x,
      foot + rest.h / 2,
      (sgn * (rest.z + outer)) / 2,
    ]);
  });
  return { outer };
}

/* --------------------------------------------------------------------------
 * The Directorate's four kinds as submarines (#2029's third instalment): the
 * Thurible, the Lure, the Acolyte and the Verger. Each block pairs its kind
 * with the Directorate, and docs/factions.md's rule 2 has the Consortium
 * compose the same nouns its own way: one pressure hull, the segments in
 * value, and the job's part a slab or a board standing at least 4 m clear
 * of the hull's widest ring. What follows is what those four add to the
 * vocabulary above.
 * ------------------------------------------------------------------------ */

/**
 * A slab on each flank, the job's part standing clear of the pressure hull:
 * `<name>_s` and `_p`, one plan each from `x[0]` to `x[1]` and `z[0]`,
 * inside the hull's skin, to `z[1]` outboard, `y[0]` to `y[1]`. `chamfer`
 * cuts its outboard corners in plan, `fore` and `aft` in metres, a straight
 * run at 45° each; with neither it is square-cornered. A chamfer as deep
 * as the slab is wide draws the corner back to the hull's flank, which is
 * how the Thurible's shield meets its bow. Returns `clear`, how far the
 * outboard edge stands off `beside`: the half-beam of the widest frame,
 * band or sheath that lies along the slab, which is what the law's 4 m is
 * measured from (docs/factions.md, the Consortium's fourth rule).
 */
export function flankSlabs(root, mat, { name, x: [aft, fore], z: [inner, outer], y: [foot, top], chamfer = {}, beside }) {
  const { fore: cf = 0, aft: ca = 0 } = chamfer;
  bothSides((side, sgn) => {
    const outline = [
      [aft, inner],
      ...(ca ? [[aft, outer - ca], [aft + ca, outer]] : [[aft, outer]]),
      ...(cf ? [[fore - cf, outer], [fore, outer - cf]] : [[fore, outer]]),
      [fore, inner],
    ].map(([px, pz]) => [px, sgn * pz]);
    if (sgn < 0) outline.reverse();
    add(root, `${name}_${side}`, plan(outline, top - foot), mat, [0, (foot + top) / 2, 0]);
  });
  return { clear: outer - beside, outer };
}

/**
 * Rivet heads on a plate that faces up: `rows` of `{ tag, z, stations }`,
 * a box of `size` (`[l, h, w]`) at each station, dropped onto `on` and
 * half-sunk in the facet it lands on. `shellRivets` is the same rank round
 * a drum; this one is for a slab's top. `<name>_<tag><i>`, one box shared.
 */
export function deckRivets(root, mat, { on, name = 'rivet', size, rows }) {
  const head = box(...size);
  for (const { tag, z, stations } of rows)
    stations.forEach((x, i) => {
      const { at, rot } = seat(root, on, [x, 0, z], { drop: true });
      add(root, `${name}_${tag}${i}`, head, mat, at, rot);
    });
}

/**
 * The Lure's sounding fan, said the Consortium's way — "five chitin plates
 * opened wide astern, two a side about a telson" (UNIT — Lure) as five
 * steel boards racked side by side on one beam, and the part of the hull's
 * job that stands clear of the pressure hull. A board is one box `w` wide
 * and `t` thick at height `y`, from `root` aft to its own `aft`, on its own
 * centreline `z`, so the plan is straight runs and square corners and the
 * boards' unequal lengths step the fan's after edge. `boards` is
 * `[{ name, z, aft, skin }]`, `skin` the board's plate among `skins`, so a
 * pair wears one value. On each, in order:
 *
 * - `<name>_rib`, a bar `rib.w` by `rib.h` down its centreline from
 *   `rib.from` to `rib.to` of its length, sunk `rib.sink` into its top, in
 *   the lamp family's unlit finish: "each plate of the fan lit along its
 *   rib" is the singing band and a model is built at rest
 *   (docs/models-plan.md §3.2 rule 2);
 * - `<name>_knuckle`, a hinge block `knuckle.l` by `knuckle.h` by
 *   `knuckle.w` on its top, `knuckle.at` abaft the root;
 * - `<name>_rivet_<k>`, square heads in a row along each long edge,
 *   `rivets.inset` in from it, from `rivets.from` abaft the root at
 *   `rivets.pitch`, half their height proud.
 *
 * `fan_beam` carries them: one box girder across the keel from
 * `beam.x[0]` to `beam.x[1]`, `beam.h` deep, as wide as the fan, its top
 * `beam.sink` inside the boards' undersides. Returns `outer`, the fan's
 * half-width, and `clear`, how far that stands off `beside`: the half-beam
 * of the hull's widest ring.
 */
export function soundingBoards(root, mats, opts) {
  const { y, t, root: rootX, w, boards, rib, knuckle, rivets, beam, beside } = opts;
  const top = y + t / 2;
  let outer = 0;
  boards.forEach(({ name, z, aft, skin = 0 }) => {
    const len = rootX - aft;
    outer = Math.max(outer, Math.abs(z) + w / 2);
    add(root, name, box(len, t, w), mats.skins[skin], [(rootX + aft) / 2, y, z]);
    const ribLen = (rib.to - rib.from) * len;
    add(root, `${name}_rib`, box(ribLen, rib.h, rib.w), mats.rib, [
      rootX - rib.from * len - ribLen / 2,
      top + rib.h / 2 - (rib.sink ?? 0.05),
      z,
    ]);
    add(root, `${name}_knuckle`, box(knuckle.l, knuckle.h, knuckle.w), mats.knuckle, [
      rootX - knuckle.at,
      top + knuckle.h / 2 - 0.05,
      z,
    ]);
    const head = box(...rivets.size);
    let k = 0;
    for (let x = rootX - rivets.from; x > aft + rivets.inset; x -= rivets.pitch)
      for (const sgn of [1, -1])
        add(root, `${name}_rivet_${k++}`, head, mats.rivet, [x, top, z + sgn * (w / 2 - rivets.inset)]);
  });
  const [bAft, bFore] = beam.x;
  add(root, 'fan_beam', box(bFore - bAft, beam.h, 2 * outer), mats.beam, [
    (bAft + bFore) / 2,
    y - t / 2 - beam.h / 2 + (beam.sink ?? 0.1),
    0,
  ]);
  return { outer, clear: outer - beside };
}

/**
 * Hydrophone jacks planted through a flank pad — the Acolyte's "hydrophone
 * limbs walked out and planted" said the Consortium's way: a limb becomes
 * a machine's part, here a jack-up rig's spud. `jacks` is `[name, [x, z]]`
 * each, port at −z. On each, in order: `<name>_house`, a block `house`
 * (`[l, h, w]`) standing on the pad's top at `top`, `sink` let into it;
 * `<name>_collar`, a drum of `collar.r` and `collar.h` under the pad's
 * foot at `under`, where the ram leaves it; `<name>_ram`, a drum of
 * `ram.r` from inside the house down through the pad to the foot; and
 * `<name>_foot`, the hydrophone, a drum of `foot.r` and `foot.h` lying
 * face down with its underside at `foot.y`; and `<name>_line`, the
 * hydraulic line, a box `line.size` (`[h, w]`) in section on the pad's
 * top from the house's inboard face to `line.to` off the keel, inside the
 * hull's skin. Refuses two jacks that answer
 * each other across the keel, as `chargeCans` refuses two cells: the pads
 * mirror and the jacks on them do not. The lamp on a house is the
 * script's (`seatedLamps`). Returns the houses' top.
 */
export function plantedJacks(root, mats, opts) {
  const { jacks, top, under, house: [hl, hh, hw], collar, ram, foot, line, sink = 0.1, cut: rule = METRE } = opts;
  refuseMirror('plantedJacks', jacks.map(([name, [x, z]]) => [name, x, 0, z]));
  const houseTop = top + hh - sink;
  for (const [name, [x, z]] of jacks) {
    add(root, `${name}_house`, box(hl, hh, hw), mats.house, [x, top + hh / 2 - sink, z]);
    add(root, `${name}_collar`, cyl(collar.r, collar.r, collar.h, rule.round(collar.r)), mats.collar, [
      x,
      under - collar.h / 2 + sink,
      z,
    ]);
    const head = top + hh / 2;
    const heel = foot.y + foot.h / 2;
    add(root, `${name}_ram`, cyl(ram.r, ram.r, head - heel, rule.round(ram.r)), mats.ram, [x, (head + heel) / 2, z]);
    add(root, `${name}_foot`, cyl(foot.r, foot.r, foot.h, rule.round(foot.r)), mats.foot, [x, foot.y + foot.h / 2, z]);
    const sgn = Math.sign(z);
    const inboard = Math.abs(z) - hw / 2 + sink;
    add(root, `${name}_line`, box(line.size[1], line.size[0], inboard - line.to), mats.line, [
      x,
      top + line.size[0] / 2 - sink,
      (sgn * (inboard + line.to)) / 2,
    ]);
  }
  return { top: houseTop };
}

/**
 * Pressure hatches on a bay lock's top — the Verger's "four cohort bays …
 * behind pressure hatches low on the flanks, one to a bay plate,
 * alternating sides", on a lock that stands off the pressure hull.
 * `hatches` is `[name, [x, z]]` each, port at −z, standing on the plate at
 * `top`. On each, in order: `<name>_collar`, a frustum of plate `r` at its
 * face and a tenth wider at its root, `sink` into the lock and `proud` of
 * it; `<name>_door`, a disc of the lamp family's unlit finish 0.4 m thick
 * on the collar's face — the block lights it only with the bays occupied,
 * a later band, so it is cladding (docs/models-plan.md §3.2 rule 2);
 * `<name>_rim`, a lit ring of `tube` section lying round the collar's
 * face; `<name>_wheel`, the dogging wheel lying on the door, on
 * `<name>_hub`; and `lugs` dog lugs round the collar's wall,
 * `<name>_lug_<k>`. Refuses two hatches that answer each other across the
 * keel: the locks mirror and the bays on them alternate.
 */
export function lockHatches(root, mats, opts) {
  const { hatches, top, r, proud, sink, tube, wheel, hub, lugs = 4, lug = [0.6, 0.7, 0.9], cut: rule = METRE } = opts;
  refuseMirror('lockHatches', hatches.map(([name, [x, z]]) => [name, x, 0, z]), 2 * r);
  const doorR = r * 0.87;
  const face = top + proud;
  // The wheel's tube is a polygon of the rule's count with a vertex outward
  // in the ring's plane, so its underside is t · cos(π/n) below its centre
  // (`deckHatches`); it lies on the door's face by that.
  const lift = wheel.t * Math.cos(Math.PI / rule.round(wheel.t));
  for (const [name, [x, z]] of hatches) {
    add(root, `${name}_collar`, cyl(r, r * 1.1, proud + sink, rule.round(r * 1.1)), mats.collar, [x, top + (proud - sink) / 2, z]);
    add(root, `${name}_door`, cyl(doorR, doorR, 0.4, rule.round(doorR)), mats.door, [x, face + 0.2, z]);
    const ring = torus(r, tube, rule.round(tube), rule.round(r + tube)).rotateX(Math.PI / 2);
    add(root, `${name}_rim`, ring, mats.rim, [x, face, z]);
    const spokes = torus(wheel.R, wheel.t, rule.round(wheel.t), rule.round(wheel.R + wheel.t)).rotateX(Math.PI / 2);
    add(root, `${name}_wheel`, spokes, mats.wheel, [x, face + 0.4 + lift, z]);
    add(root, `${name}_hub`, cyl(hub.r, hub.r, hub.h, rule.round(hub.r)), mats.hub, [x, face + 0.4 + hub.h / 2 - 0.1, z]);
    for (let k = 0; k < lugs; k++) {
      const a = (Math.PI * (2 * k + 1)) / lugs;
      const [lx, , lz] = polar(a, r + 0.05);
      add(root, `${name}_lug_${k}`, box(...lug), mats.lug, [x + lx, face - lug[1], z + lz], [0, -a, 0]);
    }
  }
}

export { THREE };
