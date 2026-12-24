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
 * The Tender's row is the model as it was first approved. `boxHull`, which
 * drew that list, went when #2030 redrew the Broadside, its last caller, and
 * `workshop`, the deckhouse, when it redrew the Furnace. #2030 redrew the
 * Tender itself as a submarine
 * (`chinedHull`, `casing`, a one-sided `flankSlabs` with `stageWork` on it).
 * The Bulwark's row is its first approved model too: #2030 redrew it as a
 * `chinedHull` under `armourTiers`, between two walls of plate
 * (`flankSlabs`) standing off its flanks on stays (`deckKnees`), and its
 * `flank_plate_p0..p3` are `beamPlates` now.
 *
 * Where the Order is a spar with wings, the Klaxon is **plate on a pressure
 * hull** — a flat-sided box or a cylinder that carries its beam in the body,
 * patched in value, with its job's part standing clear of it
 * (docs/factions.md, "The Consortium"; until #2030 the large hulls were a
 * slab with plate on it, patched in tiers). That is the one place these two
 * modules disagree by design, and it is why the silhouette rule for one navy
 * is the failure mode for the other.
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
  flanks,
  pointLight,
  sidedPost,
  strut,
  seat,
  proudCorner,
  zLong,
  xLong,
} from '../kit.mjs';
import { facetsFor, orbFacets, pressedOrb } from '../facets.mjs';
import { paintPlate, stencil } from '../coats.mjs';

/**
 * How rough the glass of a lamp is, lit or dark (#2323). At the kit's 0.4 a flat lamp mirrored the
 * rig's rim light, so from low over the water a hull that had just gone silent showed white
 * floods, panels and skylights, and a glow means loudness (docs/graphics-standards.md gate 3).
 * What a lamp gives is all in its `emissive`, and this moves none of it.
 */
const GLASS = 0.9;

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
   * The four claddings, matte (#2296, docs/asset-prompts-3d.md "The Consortium's hull finish").
   * A plate that mirrors nothing shows its own value from every side, which is what the coats
   * on it are for, and no light of the rig comes back off it as a lamp would. Until then the
   * grey stood at 0.32 metal and 0.72 rough and the paint at 0.15 and 0.6. The hex is what the
   * chart and a palette's ink are read off; how bright each is drawn is `TRIM_SHEET.COATS`.
   *
   * The Sentinel Turret, the Bastion and the Refinery carried the same hexes at an earlier
   * pass's finish until #888 brought every model onto one value a name.
   */
  hullBlack: () => clad('hull_black', hex('#0E1418'), 0.12, 0.86),
  ironGrey: () => clad('iron_grey', hex('#8C8378'), 0.12, 0.86),
  oxideRust: () => clad('oxide_rust', hex('#3D2B1F'), 0.05, 0.92),
  hazardAmber: () => clad('hazard_amber', hex('#F2B233'), 0.12, 0.86),
  // `oxide_rust`'s hex under a name of its own, as the Order's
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
    lamp('amber_lamp', hex('#F2B233'), hex('#1A1408'), GLASS, intensity),
  /**
   * The vent: the amber banked down to #B07A1E, on #120E06. The Cruiser's
   * four engine vents carried #F28A1E on an amber-through base, 0.5 rough,
   * at 2.2 (#649); #888 brought them here. The light moved, so the strength
   * moves with it — the Cruiser passes 3.516, which is 2.2 × 0.371479 /
   * 0.232429, the linear luminances of the two emissives — and luminance
   * × strength holds at 0.817, the resting glow the conn view keeps.
   */
  amberVent: (intensity = 1) =>
    lamp('amber_vent', hex('#B07A1E'), hex('#120E06'), GLASS, intensity),
  amberFlood: (intensity = 1) =>
    lamp('amber_flood', hex('#FFD070'), hex('#2A2210'), GLASS, intensity),
  /**
   * The lamp family's *unlit* finish: `amber_lamp`'s base, #1A1408, in its
   * glass, with no emissive. It went dull before the lit lamps did (#2296): at
   * 0.4 the Furnace showed three white lamps on its rails that nothing had
   * lit. It is worn as cladding by a part the block lights only in a later band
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
  amberLampUnlit: () => clad('amber_lamp_unlit', hex('#1A1408'), 0, GLASS),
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
 * The Klaxon's plate, as the coats kit.mjs `exportGlb` lays a model on (coats.mjs, #2296): "visibly
 * patchworked repairs, older armour showing through newer plate" and "rust bleed" (Block 2), under
 * the asset number docs/factions.md stencils on everything the Consortium owns.
 *
 * Strakes of 6 m, and plates of five lengths, so few butts line up with the one beside them. `ages`
 * cuts the noise that ages a plate into new, middling and old, and these two draw a sheet that is
 * 45 % new, 38 % middling and 18 % old. `tones` is the light each keeps, set far enough apart to
 * be told from 250 m, where the sheet this replaced held its plates within 12 % of one another and
 * drew as one brown. `film` is the rust that lies all over a plate of each age, and `trail` how far
 * it runs from a seam and from a rivet, in metres a noise scales by 0.1 to 2, and how strongly. A seam is a lap 0.25 m wide at `seam` of the plate's light, under a lip
 * `lip` times it, with `weatherM` of dirt beside it: a joint narrower than a pixel at the conn
 * view's 3 px/m is mipmapped away (#1107). The rivets are drawn at 0.17 m for the same reason.
 *
 * `bars` is the finish that marks a hazard: every part of it is laid on the paint in bars, a pair
 * every `barsM`, but the gear `workingYellow` paints whole.
 *
 * `untagged` keeps the coats off `baffle_foam`, the Baffle Barge's acoustic vanes and pads
 * (`baffleFoam`), which are foam and not lapped, riveted plate, off `amber_lamp_unlit`, the lamp
 * family's base worn dark by a part the block lights in a later band (`amberLampUnlit`), as the
 * Order leaves `crystal_seam_unlit` bare and the Commune `bio_vein_unlit`, and off `ground_rust`,
 * the Bio-reactor's kelp holdfast and the Vent Tap's basalt (`groundRust`): ground, kelp and
 * basalt are not plate, and under `oxide_rust`'s name they wore its rivets. All three are laid out
 * and left bare, and the lamps are never tagged. `name` is the file sheets.mjs draws
 * (packages/frontend/src/assets/trim/bathyarch.png) and the tag a laid-out material carries.
 *
 * What a finish is under the coats — how bright its steel, which rust, which paint — is the
 * client's and not the sheet's (packages/shared/src/constants.ts, `TRIM_SHEET.COATS`).
 *
 * SPEC where docs/art-direction.md, "The Consortium's coats", prints a number, and
 * test/coats.test.mjs holds the two together. The rest is TUNABLE.
 */
export const TRIM = {
  name: 'bathyarch',
  coats: true,
  strakeM: 6,
  wrapM: 48,
  lengthsM: [9, 12, 15, 18, 21],
  ages: [0.42, 0.33],
  tones: [
    [0.9, 1],
    [0.7, 0.8],
    [0.46, 0.58],
  ],
  film: [0, 0.05, 0.22],
  seam: 0.3,
  seamM: 0.25,
  lip: 1.18,
  weather: 0.16,
  weatherM: 0.8,
  grime: 0.16,
  rivet: { inM: 0.55, pitchM: 1.2, radiusM: 0.17 },
  trail: { seamM: [2.4, 5.5, 9], rivetM: [0.9, 1.8, 3], strength: [0.6, 0.85, 1] },
  bars: 'hazard_amber',
  barsM: 2.4,
  untagged: ['amber_lamp_unlit', 'baffle_foam', 'ground_rust'],
};

/** The same coats on a structure, which stands: its rust runs down, and its plate is a yard's (coats.mjs). */
export const YARD_TRIM = { ...TRIM, fall: 'down' };

/**
 * Paint what a model works with in the Consortium's yellow (#2296): the parts `gear` matches, which
 * are what lifts, digs, opens or fires on it. The paint is worn, and chipped to the steel at its
 * edges (coats.mjs). A part already in `hazard_amber` is a warning and wears the bars, unless
 * `gear` names it too: a hook or a gas bottle is yellow and warns of nothing. A part in a finish
 * the sheet leaves bare is refused, since a lamp that is dark until its band is no gear
 * (docs/models-plan.md §3.2 rule 2).
 */
export function workingYellow(root, gear) {
  const parts = [];
  let paint = null;
  root.traverse((o) => {
    if (!o.isMesh || o.material.emissive.getHex() !== 0) return;
    if (o.material.name === TRIM.bars) paint ??= o.material;
    if (!gear.test(o.name)) return;
    if (TRIM.untagged.includes(o.material.name))
      throw new Error(`workingYellow: ${o.name} is ${o.material.name}, which takes no paint`);
    parts.push(o);
  });
  if (parts.length === 0) throw new Error(`workingYellow: ${gear} names no part`);
  paint ??= ink.hazardAmber();
  for (const part of parts) paintPlate(part).material = paint;
}

/**
 * Enter a model in the register (#2296): "everything is stencilled with an asset number"
 * (docs/factions.md). Three figures, on its back and, on a hull, on both flanks. A hull's is its
 * length in metres, near enough, and a yard's its length in tens of them, so a number says how
 * big the thing is; but the Bastion is 001, the first thing entered. No two are alike. Each place
 * is `stencil`'s, and shows every figure to a player's camera with nothing lit on it
 * (test/coats.test.mjs). A flank's part names take `±` for `s` to starboard and `p` to port.
 */
export function assetNumber(root, text, { deck, flanks, starboard = flanks, port = flanks }) {
  if (deck) stencil(root, { text, side: 'deck', ...deck });
  for (const [side, place] of Object.entries({ starboard, port })) {
    if (!place) continue;
    const on = [place.on].flat().map((name) => name.replace('±', side[0]));
    stencil(root, { text, side, ...place, on });
  }
}

/** An edge worn to the metal under it, on plate and not on a fitting: a bright line round every patch is an outline. */
const wornEdge = (halfM, bare) => ({
  halfM,
  deg: 25,
  worn: { bare, share: 0.8, leastM: [5, 2.6] },
});

/**
 * What the Klaxon's cladding wears at High (#2296; docs/art-direction.md, "A navy's surface").
 *
 * One plate under every finish, dished between frames three metres apart and dented: 9 cm from its
 * highest point to its lowest, over eight panels of a hull's strake. The edges are where the
 * finish has gone. A hull rubs along its corners first, so each convex crease of a plate shows
 * bare metal in stretches, up to a hand's breadth either side: on steel as bright as steel is,
 * and on the black and the old oxide a step over what is on them. Paint has its own chips on the
 * sheet, and wears none.
 */
export const SURFACE = {
  name: 'bathyarch',
  materials: {
    iron_grey: {
      pattern: 'dished',
      also: ['hull_black', 'oxide_rust', 'hazard_amber'],
      filtered: true,
      size: 512,
      tileM: 24,
      slope: 0.3,
      frames: 8,
      stringers: 8,
      dishM: 0.075,
      dents: 6,
      dentM: 0.07,
      fineM: 0.003,
      fineCells: 60,
    },
  },
  edges: {
    iron_grey: wornEdge(0.3, 0.25),
    hull_black: wornEdge(0.25, 0.13),
    oxide_rust: wornEdge(0.19, 0.12),
  },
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
 * files' history and the rule's are what the scripts draw. The hulls are
 * named as #919 found them: #2030 has since redrawn the Bulwark, the
 * Tender, the Derrick and the Beacon, and each header's FACETS line gives
 * the counts it is cut to. The one section is four, a square: it keeps the
 * wedge nose of the Spark, and kept the shared kinds' until #2029 redrew
 * them (kit.mjs `cyl`, "the Klaxon's nose"), and five cables on the Gantry,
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
export function deckPlates(root, mats, { on, t, plates, metre = 1 }) {
  for (const [name, finish, [w, d], station, yaw = 0] of plates) {
    // A finish the call did not hand over would go in as three's default —
    // unnamed, white and unlit — which is what two of the pass's plates did
    // for a round, unseen by every reading (#919).
    if (!mats[finish]) throw new Error(`deckPlates: ${name} asks for '${finish}', not among ${Object.keys(mats)}`);
    const [x, z] = planOf(station);
    const { at, rot } = seat(root, on, [x, 0, z], { stand: t / 2, drop: true, yaw });
    layPlate(root, 'deckPlates', on, name, [w, t, d], mats[finish], at, rot, metre);
  }
}

// A corner may sink into the plate under it, which is how a patch is
// mounted, and the deepest of the 656 the two builders laid sank 14.6 mm;
// it may not stand off it. Every plate laid flush read under 0.05 mm, so a
// millimetre is room for rounding and nothing else (#2141). It is a metre's
// thousandth, and every script lays its plates before `metreTrue` or
// `fitFootprint` scales its root to metres. A hull drawn at its length in
// metres needs nothing; a structure drawn at another scale hands both
// builders `metre`, the units it draws in to the metre, `DRAWN / L`, or the
// Bastion's millimetre would be 51 mm, loose enough to pass the
// Submersible's 37.
const PROUD = 0.001;

/** One plate, `add`ed where `seat` put it and refused if a corner stands off `on`. */
function layPlate(root, builder, on, name, size, mat, at, rot, metre) {
  const plate = add(root, name, box(...size), mat, at, rot);
  const proud = proudCorner(root, on, plate, size) / metre;
  if (proud > PROUD)
    throw new Error(
      `${builder}: ${name} stands a corner ${(proud * 1000).toFixed(1)} mm off ${on}; ` +
        'move its station so the whole plate lies on one facet (#2141)'
    );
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

/**
 * The spans of a run from `x0` to `x1` once each `[a, b]` of `gaps` is cut
 * out of it, in order along x; a gap off the run or already inside another
 * leaves nothing and an empty span is dropped. Exported for its test, and
 * called by nothing since #2030: `flankPlates`, which broke a slab hull's
 * flank seam with it, went when the Broadside, its last caller, was redrawn
 * with its plates as `beamPlates`. test/seamSpans.test.mjs still holds its
 * rule, for the next hull that breaks a seam.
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
 * A riveted machinery casing on a pressure hull's crown — the plant, which
 * docs/factions.md lets stand on the pressure hull, in the Derrick's form: a
 * box narrower than the crown's flat under a roof plate `roof.over` proud of
 * it all round, lit gratings across the roof and a raked louvred hood down
 * each side. `machinery_casing · casing_roof · roof_grating_<i> ·
 * louvre_well_s · louvre_s<i> · louvre_well_p · louvre_p<i>`. `gratings` is
 * `{ x, size }`: one strip `size` (`[l, h, w]`) across the roof at each
 * station of `x`, which a script keeps clear of whatever stands on the roof,
 * since a grating under a sail or a stack is a lamp the chart cannot see.
 * The Caisson asks for none: its block lights the louvres and the stacks'
 * throats, and its roof carries the two stacks. `vent` is the finish of the
 * gratings and the blades alike, and the Caisson hands over its flood,
 * since its louvres are the brightest thing on it. Its casing stands on a
 * round crown, wider than the flat, with its foot let into the shell.
 * Returns `top`, the roof's top face, `hood`, how far off the keel a hood's
 * lowest blade reaches, and `foot`, how far off it the hood's foot lands.
 *
 * Until #2030 this was `machineryHouse`, a house 9 m tall on a weather deck
 * with six gratings at stations of its own and its stack inside it; the
 * stack is `stack`'s now, and a script stands one where it wants it.
 *
 * The louvred side is a raked hood: a well of hull black leaning from its
 * foot line — the height `deck`, unless `foot` is given — up to the wall
 * (`louvre_well_s/p`), and `louvres.count` blades
 * stepped down its face, each `blade[1]` wide and `blade[0]` thick running
 * `louvres.length` of the casing (0.73 of its length unless given), canted
 * up `tilt` radians — its outer edge the high
 * one — with its inner edge in the well. Blade `i` stands at `y + i ·
 * pitch` and `(count − 1 − i) · step` further outboard than the top one,
 * whose centre is `z`; the well's top face is the line through the blades'
 * inner edges, slope `pitch / step`, from where it meets its foot line
 * (`foot`, the height `deck` unless given) to where it meets the wall, and
 * the well is `well.t` thick under that face. It runs `well.past` beyond
 * the blades at each end, 0.1 m unless given and never under 0.05: at one
 * length a blade's end face and the well's were one plane in two finishes
 * at both ends of both hoods, on the Derrick and the Caisson alike (#2030
 * review). Standing, its
 * ends are buried in what it stands on and the casing whatever the
 * thickness; its
 * underside is buried only if `well.t` reaches the corner where `deck`
 * meets the wall, which lies under the face's midpoint, so a thin well
 * leaves a hollow of triangular section open
 * at both ends under the whole hood (#893 round 3), and the builder throws
 * on a thickness that would leave that hollow. On a crown the foot lands
 * past the flat, on the falling shoulder, so a script passes as `deck` the
 * shoulder's height under the foot and not the crown's: the corner the
 * check reads is then lower than the real one, and the well is thicker
 * than it need be rather than thinner. Hung — a `foot` over
 * `deck` — the foot's end face is the
 * hood's underside, a plane square to the face sloping back in to the
 * wall, and the well must be thick enough for that face to reach the wall,
 * `(A_z − beam / 2) / n_z`, or the same wedge
 * stands open between the well's back and the wall below the foot; the
 * builder throws on that too. Only the wall end then takes the extra
 * length that sinks an end into what it meets. The form is
 * `exhaustLouvres` below — slats over a well of hull black — stood against
 * a wall rather than laid on a deck, and the well is what makes it a
 * louvred side rather than a slat screen in the air (#893 round 2). A
 * vertical louvre panel shows nothing from above; stepped, every blade
 * shows its `step` of plan
 * width past the one over it and the top one what stands past the eave,
 * and since the step is the whole of what shows, the chart reads the hood
 * as one lit band down each flank, `(count − 1) · step` plus the top
 * blade's reach past the eave wide. The gratings
 * on the roof are the rest of the light.
 */
export function machineryCasing(root, { black, grey, vent }, opts) {
  const { x, y, length, height, beam, roof = {}, gratings, louvres } = opts;
  const { over = 0.5, t: roofT = 1, sink: roofSink = 0.2 } = roof;
  add(root, 'machinery_casing', box(length, height, beam), black, [x, y, 0]);
  const top = y + height / 2 - roofSink + roofT;
  add(root, 'casing_roof', box(length + 2 * over, roofT, beam + 2 * over), grey, [x, top - roofT / 2, 0]);
  if (gratings) {
    const [gl, gh, gw] = gratings.size;
    const strip = box(gl, gh, gw);
    gratings.x.forEach((gx, i) => add(root, `roof_grating_${i}`, strip, vent, [gx, top + gh / 2, 0]));
  }
  const { count = 5, y: ly, pitch, z: lz, step, tilt, blade, deck, foot = deck, well } = louvres;
  const run = louvres.length ?? length * 0.73;
  const [bt, bw] = blade;
  // The well, in section (z out, y up) on the starboard side. Blade 0 is the
  // lowest and outermost; its inner edge and the slope give the face's line,
  // cut at the foot line (A) and the wall (B). The box is centred half its
  // thickness under the face's midpoint along the outward-up normal `n`,
  // and turned about X so its local +y lies on `n`; a twentieth of a metre
  // of extra length sinks the wall end into the wall, and the foot end past
  // the foot line when the hood stands on it.
  const ez = lz + (count - 1) * step - (bw / 2) * Math.cos(tilt);
  const ey = ly - (bw / 2) * Math.sin(tilt);
  const slope = pitch / step;
  const A = [ez + (ey - foot) / slope, foot];
  const B = [beam / 2, ey + slope * (ez - beam / 2)];
  const face = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const n = [(B[1] - A[1]) / face, (A[0] - B[0]) / face];
  const hung = foot > deck;
  // Standing: the deck/wall corner's depth under the face, which the well
  // must be at least as thick as or its underside stands clear of both, a
  // hollow the conn view sees end-on. Hung: the thickness at which the
  // foot's end face, square to the face, reaches the wall (docstring).
  const hollow = (beam / 2 - A[0]) * n[0] + (deck - A[1]) * n[1];
  const closes = (A[0] - beam / 2) / n[0];
  if (!hung && well.t < -hollow)
    throw new Error(
      `machineryCasing: well.t ${well.t} leaves a hollow under the hood; the deck/wall ` +
        `corner lies ${(-hollow).toFixed(2)} m under the face`
    );
  if (hung && well.t < closes)
    throw new Error(
      `machineryCasing: well.t ${well.t} leaves the hung hood's foot clear of the wall; its ` +
        `end face reaches the wall at ${closes.toFixed(2)} m`
    );
  const ext = hung ? [0, 0.05] : [0.05, 0.05];
  // The well's ends stand past the blades': at one length a blade's end
  // face and the well's were one plane in two finishes at each end of each
  // hood (#2030 review).
  const past = well.past ?? 0.1;
  if (!(past >= 0.05))
    throw new Error(`machineryCasing: well.past ${past} leaves a blade's end in the plane of the well's`);
  const d = [(B[0] - A[0]) / face, (B[1] - A[1]) / face];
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
      box(run + 2 * past, well.t, face + ext[0] + ext[1]),
      black,
      [louvres.x ?? x, C[1], sgn * C[0]],
      [sgn * rake, 0, 0]
    );
    for (let i = 0; i < count; i++)
      add(
        root,
        `louvre_${side}${i}`,
        box(run, bt, bw),
        vent,
        [louvres.x ?? x, ly + i * pitch, sgn * (lz + (count - 1 - i) * step)],
        [-sgn * tilt, 0, 0]
      );
  });
  return { top, hood: lz + (count - 1) * step + (bw / 2) * Math.cos(tilt), foot: A[0] };
}

/**
 * The Derrick's frame — "an open riveted frame a third of the hull's
 * length: two box girders laid across the crown and carried out over the
 * water …, a side girder joining their ends each side, four legs down from
 * its corners" (UNIT — Derrick), and the part of the hull's job that stands
 * clear of the pressure hull (docs/factions.md, the Consortium's fourth
 * rule). The Klaxon's answer to "it does not hide". Until #2030 this was
 * `lattice`: four posts 1.6 m square on a weather deck under beams 1.4 m
 * square, 22 m tall, which the chart's floor drew as nothing at all.
 *
 * In plan it is plate round a window. Two cross girders, `cross` along the
 * keel, lie athwart from `x[0]` and to `x[1]`, each `2 · out` long from
 * `y[0]` up to `y[1]`; a side girder `side.w` wide joins their ends on each
 * beam, from `side.y[0]` to `side.y[1]` and `side.sink` let into each cross
 * girder's inner face. What is left inside on each side, between the hull's
 * flank at `hull` and the side girder, is the window: open water in plan.
 * In order:
 *
 * - `frame_girder_f · _a`, the cross girders, fore then aft, and
 *   `frame_girder_s · _p`, the side girders.
 * - `frame_chock_<f|a>_<s|p>`: a block of `chocks.w` under each cross
 *   girder at `chocks.z` off the keel, from `chocks.foot`, inside the
 *   hull's shoulder, up into the girder's underside. A girder laid across
 *   a crown bears on its flat and stands clear of the falling shoulders;
 *   the chocks are what it bears on there.
 * - A leg at each corner, numbered starboard aft, starboard fore, port
 *   aft, port fore: `frame_leg_<i>`, a post `legs.t` square standing
 *   `legs.inset` inside the frame's two outer faces, from `legs.foot` up
 *   `legs.sink` into the cross girder; `frame_foot_<i>`, a strut
 *   `feet.size` (`[along the keel, up]`) at `feet.y` from the leg back to
 *   the hull's flank, `feet.sink` into each; and `frame_brace_<i>_0 · _1`,
 *   an X of `braces.t` square under the cross girder between the leg and
 *   the flank — `_0` from the leg at the foot strut's height, `feet.y` and
 *   not the leg's foot, up to the flank's line `braces.sink` inside the
 *   girder, and `_1` from the leg `braces.t` under the girder down to the
 *   foot strut's root.
 * - `frame_brace_s_0 · _1` and `_p_0 · _1`: an X under each side girder
 *   between that side's two legs.
 * - `work_flood_s<i>` and `_p<i>`: `floods.count` lamps `floods.size`
 *   (`[l, h, w]`) on each side girder's top, evenly along the window.
 *
 * Every leg, foot and brace stands under a girder, so none of them shows in
 * plan and none widens it: the plan is the girders' and the window is the
 * window. The builder refuses a frame that stands under 4 m clear of
 * `beside` — the half-beam of the widest ring that lies along it, a frame,
 * band or sheath (#2101) — and a window under 4 m either way, its width
 * read off `beside` too. That second figure is the gross opening, from
 * `beside` to the side girder's inboard face and between the cross
 * girders, before a script hangs anything in it. So the guard holds that
 * the girders are drawn round an opening of the law's 4 m (docs/factions.md,
 * "The test"), and nothing about the water left once a cradle is hung
 * there: `drumCradle` splits a window into lanes narrower than 4 m, which
 * do not read as water at the chart's floor, and the Derrick's header says
 * from what scale they do. `mats` is `{ girder, leg, foot, brace, chock,
 * flood }`. Returns `clear`; `window`, `{ x, z, across, along }`, the gross
 * figures; `top` and `sideTop`; and `leg`, `{ x: [aft, fore], z, t }`, the
 * legs' stations.
 */
export function outriggerFrame(root, mats, opts) {
  const { x: [aft, fore], out, y: [foot, top], cross, side, hull, beside = hull, legs, feet, braces, chocks, floods } = opts;
  const inner = out - side.w;
  const window = { x: [aft + cross, fore - cross], z: [hull, inner], across: inner - beside, along: fore - aft - 2 * cross };
  const clear = out - beside;
  if (clear < 4) throw new Error(`outriggerFrame: the frame stands ${clear} m clear of the hull's rings, under the law's 4`);
  if (window.across < 4 || window.along < 4)
    throw new Error(`outriggerFrame: the gross window is ${window.across} m by ${window.along} m, under the law's 4 m before anything is hung in it`);
  const mid = (aft + fore) / 2;
  const span = box(cross, top - foot, 2 * out);
  add(root, 'frame_girder_f', span, mats.girder, [fore - cross / 2, (foot + top) / 2, 0]);
  add(root, 'frame_girder_a', span, mats.girder, [aft + cross / 2, (foot + top) / 2, 0]);
  const [sFoot, sTop] = side.y;
  const sideZ = out - side.w / 2;
  const run = box(window.along + 2 * side.sink, sTop - sFoot, side.w);
  bothSides((s, sgn) => add(root, `frame_girder_${s}`, run, mats.girder, [mid, (sFoot + sTop) / 2, sgn * sideZ]));
  if (chocks) {
    const block = box(cross - chocks.inset * 2, foot + chocks.sink - chocks.foot, chocks.w);
    for (const [end, cx] of [['f', fore - cross / 2], ['a', aft + cross / 2]])
      bothSides((s, sgn) =>
        add(root, `frame_chock_${end}_${s}`, block, mats.chock, [cx, (foot + chocks.sink + chocks.foot) / 2, sgn * chocks.z])
      );
  }
  const lx = [aft + legs.inset + legs.t / 2, fore - legs.inset - legs.t / 2];
  const lz = out - legs.inset - legs.t / 2;
  const head = foot + legs.sink;
  const post = box(legs.t, head - legs.foot, legs.t);
  // A brace is a bar `t` square between two points, turned about the one
  // axis square to its plane, so its faces stay square to that plane: kit
  // `strut` takes the shortest turn from +X and rolls a bar that runs
  // athwart about its own length.
  const brace = (name, a, b) => {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    if (dz === 0) add(root, name, box(Math.hypot(dx, dy), braces.t, braces.t), mats.brace, at, [0, 0, Math.atan2(dy, dx)]);
    else add(root, name, box(braces.t, Math.hypot(dy, dz), braces.t), mats.brace, at, [Math.atan2(dz, dy), 0, 0]);
  };
  const under = foot - braces.t;
  const root0 = hull - feet.sink;
  const strutLen = lz - legs.t / 2 + feet.sink - root0;
  const footing = box(feet.size[0], feet.size[1], strutLen);
  [
    [lx[0], 1],
    [lx[1], 1],
    [lx[0], -1],
    [lx[1], -1],
  ].forEach(([x, sgn], i) => {
    add(root, `frame_leg_${i}`, post, mats.leg, [x, (head + legs.foot) / 2, sgn * lz]);
    add(root, `frame_foot_${i}`, footing, mats.foot, [x, feet.y, sgn * (root0 + strutLen / 2)]);
    brace(`frame_brace_${i}_0`, [x, feet.y, sgn * lz], [x, foot + braces.sink, sgn * hull]);
    brace(`frame_brace_${i}_1`, [x, under, sgn * lz], [x, feet.y, sgn * root0]);
  });
  bothSides((s, sgn) => {
    brace(`frame_brace_${s}_0`, [lx[0], feet.y, sgn * lz], [lx[1], under, sgn * lz]);
    brace(`frame_brace_${s}_1`, [lx[0], under, sgn * lz], [lx[1], feet.y, sgn * lz]);
  });
  if (floods) {
    const [fl, fh, fw] = floods.size;
    const lampBox = box(fl, fh, fw);
    bothSides((s, sgn) => {
      for (let i = 0; i < floods.count; i++)
        add(root, `work_flood_${s}${i}`, lampBox, mats.flood, [
          window.x[0] + ((i + 0.5) / floods.count) * window.along,
          sTop + fh / 2,
          sgn * sideZ,
        ]);
    });
  }
  return { clear, window, top, sideTop: sTop, leg: { x: lx, z: lz, t: legs.t } };
}

/**
 * The Derrick's listening array — "slung in it from a cradle rail …: a rank
 * of four bare hydrophone drums hanging on cables in each window" (UNIT —
 * Derrick). On each side, or on those `sides` lists: `cradle_rail_<side>`,
 * a rail `rail.w` wide and `rail.h` deep along the keel at `z`, its top at
 * `rail.top`, from `x[0]` to `x[1]` and `rail.sink` past each into what
 * carries it; `drums.count` drums evenly along it, each
 * `hydrophone_drum_<side><i>`, a drum of `drums.r` and `drums.h` standing
 * on Y, hanging `drums.drops[i]` under the rail's underside (the list is
 * read round, so two figures alternate) on `drum_cable_<side><i>`, a fall
 * of `cable.r` from inside the rail to `cable.sink` inside the drum's top;
 * and `cradle_lamp_<side>`, a lamp `lamp.size` (`[l, h, w]`) on the rail's
 * top at `lamp.x`, the middle of the rail unless given. Bare drums: no
 * fairing, no shroud, and nothing on them is lit. Until #2030 the rail,
 * the cables and one rank of eight were inline in the Derrick's script.
 *
 * `window` is the open water the rank hangs in, `[inner, outer]` off the
 * keel: the builder refuses a drum that reaches either edge, since a drum
 * against the hull or the girder closes the water the chart is meant to
 * read. `mats` is `{ rail, cable, drum, lamp }`. Returns `foot`, the lowest
 * drum's underside.
 */
export function drumCradle(root, mats, opts) {
  const { x: [aft, fore], z, window, rail, drums, cable: fall, lamp: lampBox, sides, cut: rule = METRE } = opts;
  if (z - drums.r <= window[0] || z + drums.r >= window[1])
    throw new Error(`drumCradle: a drum ${2 * drums.r} m across at ${z} reaches the window's edge, ${window}`);
  const under = rail.top - rail.h;
  const mid = (aft + fore) / 2;
  const body = cyl(drums.r, drums.r, drums.h, rule.round(drums.r));
  let lowest = Infinity;
  bothSides((side, sgn) => {
    if (sides && !sides.includes(side)) return;
    add(root, `cradle_rail_${side}`, box(fore - aft + 2 * rail.sink, rail.h, rail.w), mats.rail, [mid, rail.top - rail.h / 2, sgn * z]);
    for (let i = 0; i < drums.count; i++) {
      const x = aft + ((i + 0.5) / drums.count) * (fore - aft);
      const crown = under - drums.drops[i % drums.drops.length];
      const from = rail.top - rail.h / 2;
      const to = crown - fall.sink;
      add(root, `drum_cable_${side}${i}`, cyl(fall.r, fall.r, from - to, rule.round(fall.r)), mats.cable, [x, (from + to) / 2, sgn * z]);
      add(root, `hydrophone_drum_${side}${i}`, body, mats.drum, [x, crown - drums.h / 2, sgn * z]);
      lowest = Math.min(lowest, crown - drums.h);
    }
    if (lampBox) add(root, `cradle_lamp_${side}`, box(...lampBox.size), mats.lamp, [lampBox.x ?? mid, rail.top + lampBox.size[1] / 2, sgn * z]);
  });
  return { foot: lowest };
}

/**
 * A pile hammer stowed vertical, head down — the Derrick's, against one leg
 * of its frame: `hammer_head`, a block `head.size` (`[l, h, w]`) standing
 * with its foot at `head.foot`; `hammer_shaft`, a bar `shaft.t` square on
 * the head's axis from `shaft.sink` inside its top up to `shaft.top`; and
 * `hammer_clamp_<i>`, a keeper for each of `clamps` (`{ y, to, size }`,
 * `size` `[up, across]`) from the shaft's axis along the keel to `to`,
 * inside what the hammer is stowed against. `at` is the shaft's `[x, z]`.
 * It stands on one side only, where the job left it, so a script that
 * calls it has an accent to name (docs/factions.md, "What every navy
 * owes"). `mats` is `{ head, shaft, clamp }`.
 */
export function stowedHammer(root, mats, { at: [x, z], head, shaft, clamps = [] }) {
  const headTop = head.foot + head.size[1];
  add(root, 'hammer_head', box(...head.size), mats.head, [x, head.foot + head.size[1] / 2, z]);
  const from = headTop - shaft.sink;
  add(root, 'hammer_shaft', box(shaft.t, shaft.top - from, shaft.t), mats.shaft, [x, (shaft.top + from) / 2, z]);
  clamps.forEach(({ y, to, size: [h, w] }, i) =>
    add(root, `hammer_clamp_${i}`, box(Math.abs(to - x), h, w), mats.clamp, [(to + x) / 2, y, z])
  );
}

/**
 * An open barbette and a short thick gun — no shield, this navy does not
 * hide. It stands on the face at `foot`, a crown's flat: the hazard ring
 * `r` across its head and 0.2 m let into the face, the drum, the cradle,
 * the barrel laid forward, the muzzle collar, and `barbette_scuff`, "the
 * plating scuffed bare in a ring around it" (UNIT — Derrick), a disc of
 * older plate 1.36 r in radius lying 0.05 m into the face and a quarter of
 * a metre proud. The cradle and barrel are the Derrick's to the metre at
 * any `r`. `barbette_ring · barbette · gun_cradle · barrel · muzzle ·
 * barbette_scuff`. Until #2030 the face was a weather deck's, the scuff was
 * `deck_scuff` and it floated 0.05 m over the plate.
 */
export function barbette(root, { black, grey, rust, amber }, opts) {
  const { x, foot, r, barrel, cut: rule = METRE } = opts;
  add(root, 'barbette_ring', cyl(r, r * 1.07, 2.2, rule.round(r * 1.07)), amber, [x, foot + 0.9, 0]);
  add(root, 'barbette', cyl(r * 0.74, r * 0.74, 3.2, rule.round(r * 0.74)), grey, [x, foot + 2.1, 0]);
  add(root, 'gun_cradle', box(7, 3, 6), black, [x + 2, foot + 4.1, 0]);
  add(
    root,
    'barrel',
    cyl(1.6, 1.9, barrel.length, rule.round(1.9)),
    grey,
    [barrel.x, foot + 4.7, 0],
    [0, 0, Math.PI / 2]
  );
  add(
    root,
    'muzzle',
    cyl(2.2, 2.2, 1.6, rule.round(2.2)),
    rust,
    [barrel.x + barrel.length / 2 + 0.7, foot + 4.7, 0],
    [0, 0, Math.PI / 2]
  );
  add(root, 'barbette_scuff', cyl(r * 1.36, r * 1.36, 0.3, rule.round(r * 1.36)), rust, [x, foot + 0.1, 0]);
}

/* --------------------------------------------------------------------------
 * The Bulwark's and the Tender's own families (#587). The builders above
 * were read off those two hulls and written down; these were built *against*
 * them, part for part, and every one takes the approved model's numbers as
 * parameters rather than carrying them as defaults, so the Freighter and
 * the Baffle Barge can call the same vocabulary with their own. That is
 * #587's account, kept: #2030 redrew both hulls on `chinedHull`, and the
 * builders that drew the Bulwark's slab and the Tender's box hull and deck
 * went with them.
 *
 * Positions are `at: [x, y, z]` in metres and boxes are `size: [x, y, z]`;
 * anything built a side takes scalar `x, y, z` and mirrors z. Facet counts
 * were the two hulls' own until #919 — a pressure vessel or a prop shroud a
 * twelve-facet drum, a stack or a gun ten, a pipe eight, a fall six — and
 * are the rule's at each part's radius now (`cut`).
 * ------------------------------------------------------------------------ */

/**
 * The armour tiers stepped up a crown, lowest first (the Bulwark's
 * `armour_tier_1..3`): a low citadel, which docs/factions.md lets stand on
 * a pressure hull. Each is a plan outline in absolute metres, cut `depth`
 * thick and centred on `y` (kit.mjs `plan`), square-edged. A tier is new
 * `grey` plate unless it names `'black'` — the hull's own, showing through
 * where an older tier was never replated. A script draws each narrower than
 * the one under it and the lowest narrower than the hull, and lets each
 * foot into what it stands on.
 *
 * Until #2030 this was `armouredSlab`, and laid `hull_slab` under the tiers:
 * a chamfered plan 14 m thick that was the Bulwark's whole body, with the
 * tiers as its weather decks. The body is `chinedHull`'s now.
 */
export function armourTiers(root, mats, { tiers }) {
  tiers.forEach((t, i) =>
    add(root, `armour_tier_${i + 1}`, plan(t.outline, t.depth), mats[t.mat ?? 'grey'], [0, t.y, 0])
  );
}

/**
 * The ram: a plough plate driven out past the bow — a chamfered plan, so
 * it reads as one casting rather than a box on a box — a rank of teeth
 * across its face and the hazard band painted behind them (the Bulwark's
 * `ram_plate · ram_tooth_0..4 · bow_band`). Since #2030 the Bulwark's
 * plough is a belt round a pressure hull's bow, carried ahead of the bow's
 * face, and its band lies on the ledge that leaves. The Broadside carried
 * one past a box hull's bow until #2030 redrew it with a bow plate and no
 * ram: the plough is the Bulwark's alone.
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
 * A stack — a drum standing on Y, drawn in toward the top, the rule's count
 * at its foot — and, separately, the hazard band ringed round it. Separate
 * because the two hulls order them differently (the Bulwark each band after
 * its stack, the Tender both stacks and then both bands) and name them
 * differently (`stack_band_0` against `stack_a_band`); the hull script
 * spells both. A band a step wider than its stack can cut a step finer —
 * until #2030 the Bulwark's 2.8 m bands were eight on 2.6 m stacks of six —
 * which is the chord rule read at two radii, and the way the Klaxon's plate
 * steps.
 */
export function stack(root, mat, { name, at, r, rTop, height, cut: rule = METRE }) {
  add(root, name, cyl(rTop, r, height, rule.round(Math.max(r, rTop))), mat, at);
}

export function stackBand(root, mat, { name, at, r, h, cut: rule = METRE }) {
  add(root, name, cyl(r, r, h, rule.round(r)), mat, at);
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
 * its lamps before port's (`flood_strip_s · flood_lamp_s0..7 · …`). A
 * deck's edges until #2030: the Bulwark lays its pair along its skirts'
 * heads and the Caisson its pair on its box's back since.
 */
export function floodStrips(root, { flood, lampM }, { strip, lamps }) {
  // `lamps.on` names, by index, a housing dropped onto the part named at
  // its station rather than laid at the rank's height (kit.mjs `seat`):
  // the Bulwark's last housing a side stood past its strip's end, 0.23 m
  // over the armour tier the strip lay on, where the other seven sat into
  // the strip (#907). No caller passes it since #2030 laid the Bulwark's
  // strips along its skirts' heads, every housing let into the wall.
  const on = lamps.on ?? {};
  bothSides((side, sgn) => {
    add(root, `flood_strip_${side}`, box(...strip.size), flood, [strip.x, strip.y, sgn * strip.z]);
    for (let i = 0; i < lamps.count; i++) {
      const at = [lamps.x + i * lamps.pitch, lamps.y, sgn * lamps.z];
      const rest = on[i] && seat(root, on[i], at, { stand: lamps.size[1] / 2, drop: true });
      add(root, `flood_lamp_${side}${i}`, box(...lamps.size), lampM, rest ? rest.at : at, rest ? rest.rot : [0, 0, 0]);
    }
  });
}

/** A riser: a pipe standing on Y at the rule's count, named by the caller (`pipe_riser_a`, `pump_riser`). */
export function riser(root, rust, { name, at, r, h, cut: rule = METRE }) {
  add(root, name, cyl(r, r, h, rule.round(r)), rust, at);
}

/**
 * A row of rivet heads along each flank — `count` of them spread over
 * `[from, to]` at mid-cell, starboard row then port row, each a box.
 *
 * Numbered by their index in the file, not from zero: the approved exports
 * named each rivet by the running part count, so the Bulwark's run
 * `rivet_96 … rivet_159` and the Tender's `rivet_72 … rivet_99` (each until
 * #2030 redrew it, its rivets `deckRivets` and `deckPlates` or `beamPlates`
 * since), and check.mjs holds the names of the Spark, the one hull that
 * calls this still. `numberFrom` is that count and defaults to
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
 *
 * That is the two builders as #587 wrote them, for the Bulwark and the
 * Tender. Since #2030 the Spark calls both and the Caisson `bowLamp`; the
 * other redrawn hulls that carry a `bow_lamp` seat it on the bow's crown
 * through `seatedLamps`, and their stencils are plates laid on the shell.
 */
export function bowStencil(root, amber, { at, size }) {
  add(root, 'stencil_bow', box(...size), amber, at);
}

export function bowLamp(root, lampM, { at, size }) {
  add(root, 'bow_lamp', box(...size), lampM, at);
}

/**
 * What stands on a work stage (`flankSlabs`, one side): the kerb round its
 * three open edges, the welding bays, the job in hand between them and the
 * knees that carry it. The Tender's whole glow forward, and its +12 while
 * welding. Until #2030 this was `workDeck`, a plate on an open deck with a
 * bay either side of the keel; the hull was redrawn as a submarine and the
 * work went out to a stage on one flank, since a hull in repair lies along
 * one side.
 *
 * - `stage_kerb_o · _f · _a`: bars of older plate `kerb.w` wide and
 *   `kerb.h` high on the stage's top at `kerb.y`, one along its outboard
 *   edge from `kerb.x[0]` to `kerb.x[1]` and one across each end from
 *   `kerb.z[0]` out to it. All three lie inside the stage's own outline.
 * - `weld_bay_<tag>`: `[tag, [l, w], [x, z]]` each, a lit pad `bays.h`
 *   thick dropped onto `on`, where the chart counts it.
 * - `job_bearer_<i>` and `hull_plate_in_repair`: the plate, `job.size`
 *   (`[l, t, w]`), carried `job.over` above `on` at `job.at` on a bearer
 *   across it at each of `job.bearers`, stations off its middle.
 * - `stage_knee_<i>`: a strut `knees.t` square at each of `knees.x`, from
 *   `knees.foot` (`[y, z]`), on the hull under the stage, up and out to
 *   `knees.head` inside the stage's underside.
 *
 * `mats` is `{ flood, rust, black }`.
 */
export function stageWork(root, { flood, rust, black }, { on, kerb, bays, job, knees }) {
  const [aft, fore] = kerb.x;
  const [inner, outer] = kerb.z;
  const ky = kerb.y + kerb.h / 2;
  add(root, 'stage_kerb_o', box(fore - aft, kerb.h, kerb.w), rust, [(aft + fore) / 2, ky, outer - kerb.w / 2]);
  const end = box(kerb.w, kerb.h, outer - kerb.w - inner);
  add(root, 'stage_kerb_f', end, rust, [fore - kerb.w / 2, ky, (inner + outer - kerb.w) / 2]);
  add(root, 'stage_kerb_a', end, rust, [aft + kerb.w / 2, ky, (inner + outer - kerb.w) / 2]);
  for (const [tag, [l, w], [x, z]] of bays.pads) {
    const { at, rot } = seat(root, on, [x, 0, z], { stand: bays.h / 2, drop: true });
    add(root, `weld_bay_${tag}`, box(l, bays.h, w), flood, at, rot);
  }
  const [jl, jt, jw] = job.size;
  const [jx, jz] = job.at;
  const { at: deck } = seat(root, on, [jx, 0, jz], { drop: true });
  const bearer = box(job.bearer[0], job.over + job.bearer[1], job.bearer[2]);
  job.bearers.forEach((dx, i) =>
    add(root, `job_bearer_${i}`, bearer, black, [jx + dx, deck[1] + (job.over + job.bearer[1]) / 2 - job.bearer[1], jz])
  );
  add(root, 'hull_plate_in_repair', box(jl, jt, jw), rust, [jx, deck[1] + job.over + jt / 2, jz]);
  knees.x.forEach((x, i) =>
    strut(root, `stage_knee_${i}`, [x, knees.foot[0], knees.foot[1]], [x, knees.head[0], knees.head[1]], black, knees.t)
  );
}

/**
 * Derricks stepped on a pressure hull's shoulder, one to each of `rigs`
 * (`{ tag, foot: [x, z], tip: [x, y, z] }`) and so on one side or both, as
 * the job puts them: "a crane … stands off one side only where its job
 * puts it there" (docs/factions.md). In order, each:
 *
 * - `derrick_step_<tag>`: a block of older plate, `step.size`, levelled on
 *   the plate of `on` under the foot, its top `step.proud` over the plate
 *   at the mast's own station and the rest of it let into the slope.
 * - `derrick_mast_<tag>`: a tapered drum `mast.height` tall from `mast.sink`
 *   inside the step's top, and `derrick_head_<tag>`, a hazard block on it.
 * - `derrick_boom_<tag>`: a tube drawn in from `boom.r` to `boom.rTip`,
 *   from its heel on the mast's axis `boom.heel` over the step to `tip`,
 *   turned by the one rotation that carries +Y onto the run.
 * - `derrick_lift_<tag>`: the topping lift, a cable from the head's axis,
 *   `lift.sink` under its top, to the boom's tip, over the lamp.
 * - `derrick_cable_<tag>` and `derrick_hook_<tag>`: the fall, plumb from
 *   the tip for `fall.length`, and the hook block on its end.
 * - `derrick_floodlamp_<tag>`: a lamp box on the head's face toward the
 *   tip, in `flood` — the lit lamp, or the family's unlit finish where the
 *   block floods the work only while it works (docs/models-plan.md §3.2
 *   rule 2).
 *
 * Until #2030 this drew a mirrored pair on an open deck, each boom placed
 * by a centre and two angles, and the Tender was its one caller. `mats` is
 * `{ grey, rust, amber, black, flood }`. Returns each rig's `{ tag, top,
 * hook }`: the head's top and the hook's foot.
 */
export function derrickRig(root, { grey, rust, amber, black, flood }, opts) {
  const { on, rigs, step, mast, head, boom, lift, fall, hook, lamp: lampBox, cut: rule = METRE } = opts;
  const up = new THREE.Vector3(0, 1, 0);
  const between = (name, geo, mat, a, b) => {
    const run = b.clone().sub(a);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, run.clone().normalize()));
    add(root, name, geo(run.length()), mat, a.clone().add(b).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
  };
  return rigs.map(({ tag, foot: [x, z], tip }) => {
    const { at } = seat(root, on, [x, 0, z], { drop: true });
    const stepTop = at[1] + step.proud;
    add(root, `derrick_step_${tag}`, box(...step.size), rust, [x, stepTop - step.size[1] / 2, z]);
    const mastTop = stepTop - mast.sink + mast.height;
    add(root, `derrick_mast_${tag}`, cyl(mast.rTop, mast.r, mast.height, rule.round(mast.r)), grey, [
      x,
      mastTop - mast.height / 2,
      z,
    ]);
    const top = mastTop + head.size[1] - head.sink;
    add(root, `derrick_head_${tag}`, box(...head.size), amber, [x, top - head.size[1] / 2, z]);
    const heel = new THREE.Vector3(x, stepTop + boom.heel, z);
    const end = new THREE.Vector3(...tip);
    between(`derrick_boom_${tag}`, (l) => cyl(boom.rTip, boom.r, l, rule.round(boom.r)), grey, heel, end);
    between(
      `derrick_lift_${tag}`,
      (l) => cyl(lift.r, lift.r, l, rule.round(lift.r)),
      black,
      new THREE.Vector3(x, top - lift.sink, z),
      end
    );
    add(root, `derrick_cable_${tag}`, cyl(fall.r, fall.r, fall.length, rule.round(fall.r)), black, [
      tip[0],
      tip[1] - fall.length / 2,
      tip[2],
    ]);
    const hookFoot = tip[1] - fall.length - hook.size[1] + hook.sink;
    add(root, `derrick_hook_${tag}`, box(...hook.size), amber, [tip[0], hookFoot + hook.size[1] / 2, tip[2]]);
    // The lamp looks down the boom: on the head's face toward the tip, in plan.
    const toward = new THREE.Vector3(tip[0] - x, 0, tip[2] - z).normalize();
    const reach = head.size[0] / 2 + lampBox.size[0] / 2 - lampBox.sink;
    add(
      root,
      `derrick_floodlamp_${tag}`,
      box(...lampBox.size),
      flood,
      [x + toward.x * reach, top - head.size[1] / 2 + lampBox.dy, z + toward.z * reach],
      [0, Math.atan2(-toward.z, toward.x), 0]
    );
    return { tag, top, hook: hookFoot };
  });
}

/**
 * The spare-plate rack: plates stacked on the plate of `on` under the
 * station `[x, z]`, lying on the facet they land on, each `[[l, t, w],
 * old]` and narrower than the one under it, older plate between newer
 * (`spare_plate_0..n`). On a pressure hull's shoulder the stack leans with
 * the shoulder and every plate is slid downhill until its downhill end
 * lies in the plane of the first one's, square to the facet, so the stack
 * steps on its uphill side only. `stops` stands a post of older plate
 * against that plane at each station of `stops.x`: `stops.size`, square to
 * the facet as the plates are, `stops.sink` into the hull's plate, and its
 * uphill face `stops.lean` inside the plates' ends, so every plate in the
 * stack rests on every post by the same amount (`rack_stop_0..n`). The
 * posts are placed off the stack and not by a `z` the script gives: #2030's
 * first pass gave one, slid the plates uphill and stood the posts upright,
 * and two plates of three stood off the stops. Until #2030 the stack stood
 * level on an open deck, each plate at a height the script gave.
 */
export function spareRack(root, { grey, rust }, { on, x, z, plates, stops }) {
  const { at, rot, normal } = seat(root, on, [x, 0, z], { drop: true });
  // Down the facet, across the keel: the way a narrower plate is slid so
  // that its downhill end lies in the plane of the first one's.
  const down = [0, normal[2], -normal[1]].map((v) => (normal[2] > 0 ? -v : v));
  const [, , w0] = plates[0][0];
  let off = 0;
  plates.forEach(([[l, t, w], old], i) => {
    const c = at.map((v, k) => v + normal[k] * (off + t / 2) + (down[k] * (w0 - w)) / 2);
    add(root, `spare_plate_${i}`, box(l, t, w), old ? rust : grey, c, rot);
    off += t;
  });
  if (!stops) return;
  // One facet carries the stack, so a post is the stack's own seat moved
  // along the keel, down the facet to the plates' ends and out of the plate.
  const [, h, d] = stops.size;
  const post = box(...stops.size);
  const run = w0 / 2 + d / 2 - stops.lean;
  stops.x.forEach((sx, i) => {
    const c = at.map((v, k) => v + down[k] * run + normal[k] * (h / 2 - stops.sink));
    add(root, `rack_stop_${i}`, post, rust, [sx, c[1], c[2]], rot);
  });
}

/**
 * Gas bottles in a rank: cylinders standing on end at the rule's count,
 * `pitch` apart (`gas_bottle_0..n`). `rack`, `{ mat, size, y }`, lays one
 * level block under the rank at height `y`, written first (`gas_rack`): the
 * bottles' footing on a shoulder that slopes. The Tender is its caller. The
 * Furnace stood two ranks on a deck through it until #2030, tagged and
 * banded; its flasks lie athwartships in `gasBanks` now, and the tag and
 * the band went with the deck.
 */
export function gasBottles(root, amber, opts) {
  const { x, y, z, count, pitch, r, h, rack, cut: rule = METRE } = opts;
  if (rack) add(root, 'gas_rack', box(...rack.size), rack.mat, [x + ((count - 1) * pitch) / 2, rack.y, z]);
  for (let i = 0; i < count; i++) add(root, `gas_bottle_${i}`, cyl(r, r, h, rule.round(r)), amber, [x + i * pitch, y, z]);
}

/** The pump house and the riser standing out of it (`pump_house · pump_riser`). */
export function pumpHouse(root, { grey, rust }, { house, riser: up, cut: rule = METRE }) {
  add(root, 'pump_house', box(...house.size), grey, house.at);
  riser(root, rust, { name: 'pump_riser', ...up, cut: rule });
}

/* --------------------------------------------------------------------------
 * The Freighter's own (#783, off #540 Phase 4): the parts of "the armoured
 * hold" that neither the Bulwark nor the Tender had a word for — hold doors
 * along the flank, crane gantries at hull scale, a skeg with the screws on
 * it — plus a plated bow and a cargo hatch, written the way the family
 * above is written: every number the hull's, none a default. Nothing here
 * is a lamp except the door seams; the block lights the sail's ports and a
 * bow mark beside them (docs/asset-prompts-3d.md, UNIT — Freighter). #2030
 * redrew the hull as a submarine and kept the nouns: the doors stand in
 * pockets in a hold gallery (`flankSlabs`) and the gantries on a pressure
 * hull's shoulders.
 * ------------------------------------------------------------------------ */

/** The least a bow band stands proud of its plate: under it the two are one plane to a depth buffer. */
const BAND_PROUD = 0.05;

/**
 * Refuses two boxes in two finishes that share a face. `a` and `b` are
 * `{ name, at, size }`, square to the axes, as a builder is about to add
 * them. Two faces that look the same way within `BAND_PROUD` of one plane,
 * and overlap in it, are one plane in two materials to a depth buffer, and
 * which one shows changes with the camera: the Furnace's bank end plates
 * enclosed their bed's ends, its gantry feet were as wide as their legs and
 * its burner blocks as wide as their booms (#2030 review). A box that stands
 * on another, or butts it, shares an edge and no face, and passes. The guard
 * is arithmetic on the two boxes and reads no mesh.
 */
function refuseFlush(builder, a, b) {
  const lo = (p, k) => p.at[k] - p.size[k] / 2;
  const hi = (p, k) => p.at[k] + p.size[k] / 2;
  for (let k = 0; k < 3; k++) {
    const shared = [0, 1, 2].filter((j) => j !== k).every((j) => Math.min(hi(a, j), hi(b, j)) - Math.max(lo(a, j), lo(b, j)) > 1e-9);
    if (!shared) continue;
    for (const face of [lo, hi]) {
      const off = Math.abs(face(a, k) - face(b, k));
      if (off < BAND_PROUD - 1e-9)
        throw new Error(
          `${builder}: ${a.name} and ${b.name} share a face at ${'xyz'[k]} ${face(a, k).toFixed(3)}, ${off.toFixed(3)} m apart, under ${BAND_PROUD}`
        );
    }
  }
}

/**
 * How far `p` stands outside a convex `outline`, both `[z, y]` in one
 * plane: the most it is past any edge, so zero or less is on the outline or
 * inside it. Either way round.
 */
function offOutline(outline, [pz, py]) {
  const n = outline.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [z0, y0] = outline[i];
    const [z1, y1] = outline[(i + 1) % n];
    area += z0 * y1 - z1 * y0;
  }
  const s = Math.sign(area);
  let off = -Infinity;
  for (let i = 0; i < n; i++) {
    const [z0, y0] = outline[i];
    const [z1, y1] = outline[(i + 1) % n];
    const len = Math.hypot(z1 - z0, y1 - y0);
    off = Math.max(off, (-s * ((z1 - z0) * (py - y0) - (y1 - y0) * (pz - z0))) / len);
  }
  return off;
}

/** The four corners of a box square to the axes, as `[z, y]`: what it covers of a face across the keel. */
const acrossKeel = ({ at, size }) =>
  [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ].map(([sz, sy]) => [at[2] + (sz * size[2]) / 2, at[1] + (sy * size[1]) / 2]);

/**
 * The plated bow: the plate across the bow face and the hazard band over
 * it (`bow_plate · bow_band`); a box hull with a bluff bow takes its own.
 * `names` renames either, and a call with no `plate` lays the band alone:
 * the Derrick's is `rubbing_strake`, one bar across a bow face that shows
 * its own plate (#2030).
 *
 * `face` is the face they lie on, `{ x, outline }`: its station and its
 * outline as `[z, y]`, convex, which `chinedHull` returns for each end. The
 * plate is one of two things. `{ at, size }` is a box, which a face tall
 * enough for one takes (the Gantry's). `{ x: [aft, fore], inset }` is a
 * plate cut to the face, its outline the face's drawn in by `inset` on
 * every edge (`insetPlan`), so its corners are chamfered as the face's are:
 * the Broadside's and the Freighter's faces are too squat for a box that is
 * both as wide and as tall as the block's plate.
 *
 * Every corner of the plate and of the band has to lie on the face, and
 * the builder refuses one that does not. A box hull's bow face is an
 * octagon, and a rectangle drawn to its width and its height hangs its four
 * corners off the chamfers, plate over open water: the Broadside's did by
 * 0.56 m and the Freighter's by 0.85 m (#2030 review). It refuses a plate, or
 * a band laid alone, that begins ahead of the face, since that one floats,
 * and an `inset` so deep that an edge of the face is drawn in to nothing.
 * A plate has to end ahead of the face too, boxed or cut to it: one that
 * ends at the face or behind it is buried in the hull, and the band is laid
 * on nothing.
 *
 * `bumper` is the other relation, a craft's: the plate caps the tip of a
 * wedge and is wider than the tip all round, so the guard is turned over
 * and refuses a bumper that leaves a corner of the tip bare. Of its band
 * only the guard below is asked. The Spark's is the one bumper.
 *
 * The band is paint with a thickness, so its forward face has to stand
 * ahead of the plate's and its back inside it. Laid flush the two are one
 * plane in two materials and the band loses it: the Freighter's and the
 * Gantry's both ended at the bow, and from ahead each band was two amber
 * stubs past the plate's ends (#2030 review). So a band under `BAND_PROUD`
 * of its plate is refused, and so is one that floats ahead of it. Where
 * the band runs past the plate's outline it lies on the hull's own face, as
 * a band laid alone does, so there its back has to be at the face or behind
 * it: a band whose back was only inside the plate hung its ends ahead of
 * the face over water, past the plate's flanks.
 */
export function bowPlate(root, { grey, amber }, { face, plate, band, bumper = false, names = {} }) {
  if (!face) throw new Error('bowPlate: no face to lie on');
  const plateName = names.plate ?? 'bow_plate';
  const bandName = names.band ?? 'bow_band';
  const fore = (part) => part.at[0] + part.size[0] / 2;
  const aft = (part) => part.at[0] - part.size[0] / 2;
  const onFace = (name, corners) => {
    for (const [z, y] of corners) {
      const off = offOutline(face.outline, [z, y]);
      if (off > 1e-9)
        throw new Error(
          `bowPlate: ${name} stands ${off.toFixed(3)} m off the bow face at z ${z.toFixed(3)}, y ${y.toFixed(3)}`
        );
    }
  };
  const begins = (name, x) => {
    if (x > face.x + 1e-9)
      throw new Error(`bowPlate: ${name} begins at ${x.toFixed(3)}, ahead of the bow face at ${face.x.toFixed(3)}`);
  };
  if (plate) {
    const cutToFace = plate.inset !== undefined;
    const outline = cutToFace ? insetPlan(face.outline, plate.inset) : acrossKeel(plate);
    const [back, front] = cutToFace ? plate.x : [aft(plate), fore(plate)];
    if (cutToFace)
      outline.forEach(([z, y], i) => {
        const j = (i + 1) % outline.length;
        const run = (pts, k) => pts[j][k] - pts[i][k];
        if (run(outline, 0) * run(face.outline, 0) + run(outline, 1) * run(face.outline, 1) <= 1e-9)
          throw new Error(`bowPlate: an inset of ${plate.inset} draws an edge of the face in to nothing at z ${z.toFixed(3)}, y ${y.toFixed(3)}`);
      });
    begins(plateName, back);
    if (front <= face.x + 1e-9)
      throw new Error(
        `bowPlate: ${plateName} ends at ${front.toFixed(3)}, not ahead of the bow face at ${face.x.toFixed(3)}: buried`
      );
    if (bumper) {
      for (const [z, y] of face.outline) {
        const off = offOutline(outline, [z, y]);
        if (off > 1e-9)
          throw new Error(
            `bowPlate: the bumper ${plateName} leaves the tip bare by ${off.toFixed(3)} m at z ${z.toFixed(3)}, y ${y.toFixed(3)}`
          );
      }
    } else {
      onFace(plateName, outline);
      onFace(bandName, acrossKeel(band));
      if (acrossKeel(band).some((corner) => offOutline(outline, corner) > 1e-9)) begins(bandName, aft(band));
    }
    const proud = fore(band) - front;
    if (proud < BAND_PROUD - 1e-9)
      throw new Error(
        `bowPlate: the band's face stands ${proud.toFixed(3)} m proud of the plate's, under ${BAND_PROUD}`
      );
    if (aft(band) > front) throw new Error('bowPlate: the band floats ahead of the plate');
    if (cutToFace) {
      // The outline is the face's own, crown first and on to starboard, so
      // its sides face out with the stations bow first (kit.mjs `sweep`).
      const mid = (k) => outline.reduce((sum, p) => sum + p[k], 0) / outline.length;
      const [cz, cy] = [mid(0), mid(1)];
      const half = (front - back) / 2;
      const geo = sweep(
        [
          [half, 1, 1],
          [-half, 1, 1],
        ],
        outline.map(([z, y]) => [z - cz, y - cy])
      );
      add(root, plateName, uvAlike(geo), grey, [(front + back) / 2, cy, cz]);
    } else add(root, plateName, box(...plate.size), grey, plate.at);
  } else {
    begins(bandName, aft(band));
    onFace(bandName, acrossKeel(band));
  }
  add(root, bandName, box(...band.size), amber, band.at);
}

/**
 * Hold doors along a flank or a gallery's face, a side at a time (starboard
 * first, as every `bothSides` family here is written): each door a plate in
 * newer grey or older rust (`[x, length, old]`) at `z`, a hazard stripe
 * painted across its face, the hinge rail along its bottom edge with its
 * knuckles, dogging wheels on the face — a rim and a hub each — and the
 * lit seams: one along the top edge at `seams.top`, laid where the
 * straight-down bake can count it, and one up each end, a bar whose head
 * shows from above (`hold_door_s0 · door_stripe_s0 · hinge_rail_s0 ·
 * hinge_knuckle_s0_0.. · dog_wheel_s0_0 · dog_hub_s0_0 .. ·
 * door_seam_s0_top · door_seam_s0_f · door_seam_s0_a · hold_door_s1 …`,
 * with `door_sill_s0` after its door where a sill is asked).
 *
 * The door is hinged at the bottom — it drops as a ramp, which is what six
 * berths of hull drive off — so the three edges that open are the three
 * that leak light, and the hinge edge carries the rail and no lamp. A
 * hinge rail and its knuckles stand outboard of the door's face; the seam
 * bars stand beyond the door's ends, in x.
 *
 * `sill` lays the sill the door is hinged at under each one, in older plate:
 * `door_sill_<tag>`, a box `sill.over` longer than the door at each end,
 * `sill.h` high and `sill.t` across at `sill.y` and `sill.z`. A door let
 * into a pocket (`flankSlabs`) wants one, since the pocket runs the slab's
 * whole height and the rail needs something to lie on. Without it nothing
 * is added.
 */
export function holdDoors(root, { grey, rust, amber, lampM }, opts) {
  const { doors, height, y, z, t, stripe, hinge, wheels, seams, sill, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  const onZ = [Math.PI / 2, 0, 0];
  const wheel = torus(wheels.r, wheels.rim, rule.round(wheels.rim), rule.round(wheels.r + wheels.rim));
  bothSides((side, sgn) => {
    doors.forEach(([x, length, old], i) => {
      const tag = `${side}${i}`;
      add(root, `hold_door_${tag}`, box(length, height, t), old ? rust : grey, [x, y, sgn * z]);
      if (sill) add(root, `door_sill_${tag}`, box(length + 2 * sill.over, sill.h, sill.t), rust, [x, sill.y, sgn * sill.z]);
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
 * The skeg under a pressure hull's stern, and the screws it carries: `skeg`,
 * one block of older plate from `block.x[0]` to `block.x[1]`, `block.half`
 * either side of the keel and from `block.y[0]` up to `block.y[1]`, which a
 * script sets inside the hull's underside so the block hangs from it; then
 * a shrouded screw abaft the block's after face at each of `screws.z`, port
 * to starboard, tagged `0..n` (`shroudedScrew`: `prop_shroud_0 · prop_hub_0
 * · prop_blade_0_0..`). Each hub runs from `hub.x[0]`, its after end, forward to
 * `hub.x[1]` inside the block, which is what holds the screw; `rudders` hangs
 * a plate abaft the screws at each of its `z`, `rudder_0..n`, from `y[0]` up
 * to `y[1]` inside the hull. `rudders.stern`, where a script gives it, is the
 * stern's face: a rudder whose after face lies within `BAND_PROUD` of it is
 * refused, since the two are one plane in two finishes where the rudder's
 * head is in the stern (the Derrick's and the Freighter's ended at it, #2030
 * review). Until #2030 the noun was `skeg`, a block on
 * a slab with its screws in tunnels through it (`propTunnel`, gone with
 * the Broadside's redraw), and the Freighter was its one caller; these stand in open shrouds, as every hull
 * redrawn as a submarine carries its screws (#2023).
 *
 * A hub holds a screw and not its ring: the blades' tips are in the ring, so
 * a ring that meets nothing else turns with them (#1975, #1977, and #2030's
 * review of the Derrick and the Freighter, its two callers then). A ring is
 * carried one of two ways, or both:
 *
 * - `screws.under`, `{ y, half, x: [aft, fore] }`: a flat of the hull's
 *   underside at `y`, `half` either side of the keel over that run. A ring
 *   is seated when its crown stands inside the flat.
 * - `screws.stays`, `{ at, t, from, sink }`: for each angle of `at`, in
 *   degrees round from the crown towards starboard, `prop_stay_<n>_<k>`, a
 *   bar `t` square along the keel on the ring's centre line, from `from`
 *   ahead of the ring's plane forward to `sink` inside the block's after
 *   face. `mats.stay` is its plate.
 *
 * The builder refuses a ring that has neither. The guard is arithmetic on
 * the figures above and reads no mesh. The crown is the ring's highest
 * vertex at the facet count it is cut to, `y + (R + tube)` when a facet's
 * corner stands on top, and it is seated when that is over `under.y` with
 * the ring's axis inside `under.half` and its plane inside `under.x`. A
 * stay counts when its after end is inside the tube's run along the keel
 * and its section inside the block's face, both ends buried; the builder
 * throws on one that is not. It also throws on a blade that reaches
 * `under.y`, and on a stay that begins abaft the blades' forward face,
 * where the tips sweep. It does not measure how much of the ring is
 * buried, nor any part a script adds afterwards: `contacts.mjs` reads the
 * built file.
 */
export function skegScrews(root, { block: blockMat, ring, hub: hubMat, blade, rudder: rudderMat, stay: stayMat }, opts) {
  const { block, screws, rudders, cut: rule = METRE } = opts;
  const [aft, fore] = block.x;
  const [foot, top] = block.y;
  add(root, 'skeg', box(fore - aft, top - foot, 2 * block.half), blockMat, [(aft + fore) / 2, (foot + top) / 2, 0]);
  if (screws.hub.x[1] <= aft) throw new Error(`skegScrews: the hubs end at ${screws.hub.x[1]}, abaft the block's face at ${aft}`);
  const { R, tube } = screws.shroud;
  const { under, stays } = screws;
  // The ring as kit `torus` cuts it and `shroudedScrew` turns it: `facets`
  // corners round the ring, the first on the port beam, and `radial` round
  // the tube, the first on its outer face. So the crown is a corner only
  // when the count divides by four, and the tube's reach along the keel is
  // short of `tube` at any count that does not.
  const facets = rule.round(R + tube);
  const radial = rule.round(tube);
  const corners = (n) => Array.from({ length: n }, (_, j) => (2 * Math.PI * j) / n);
  const crown = screws.y + (R + tube) * Math.max(...corners(facets).map(Math.sin));
  const reach = tube * Math.max(...corners(radial).map(Math.sin));
  const bladeFace = (screws.blades.x ?? screws.x) + screws.blades.size[0] / 2;
  const bladeTop = screws.y + screws.blades.size[1] / 2;
  if (under && bladeTop >= under.y)
    throw new Error(`skegScrews: a blade's tip at ${bladeTop} reaches the hull's underside at ${under.y}`);
  // The centre line of the tube at an angle round from the crown: `R` at a
  // corner, and the chord between two corners elsewhere.
  const centreLine = (deg) => {
    const u = Math.PI / 2 + (deg * Math.PI) / 180;
    const step = (2 * Math.PI) / facets;
    const off = u - (Math.floor(u / step) + 0.5) * step;
    return (R * Math.cos(step / 2)) / Math.cos(off);
  };
  screws.z.forEach((z, i) => {
    shroudedScrew(root, { ring, hub: hubMat, blade }, {
      tag: `${i}`,
      x: screws.x,
      y: screws.y,
      z,
      shroud: screws.shroud,
      hub: screws.hub,
      blades: screws.blades,
      cut: rule,
    });
    const seated =
      !!under && crown > under.y && Math.abs(z) <= under.half && screws.x - reach >= under.x[0] && screws.x + reach <= under.x[1];
    const stayed = !!stays && stays.at.length > 0;
    if (!seated && !stayed)
      throw new Error(
        `skegScrews: prop_shroud_${i} meets nothing but its own blades` +
          (under ? `: its crown at y ${crown}, z ${z} is not inside the hull's flat at ${under.y}, ${under.half} either side of the keel` : '') +
          ', and no stay carries it to the block'
      );
    if (!stayed) return;
    const from = screws.x + stays.from;
    const to = aft + stays.sink;
    if (stays.from >= reach) throw new Error(`skegScrews: a stay begins ${stays.from} m ahead of the ring's plane, outside a tube that reaches ${reach}`);
    if (from < bladeFace) throw new Error(`skegScrews: a stay begins at ${from}, abaft the blades' forward face at ${bladeFace}, where their tips sweep`);
    if (from >= aft || stays.sink <= 0) throw new Error(`skegScrews: a stay from ${from} to ${to} does not end inside the block's face at ${aft}`);
    stays.at.forEach((deg, k) => {
      const a = (deg * Math.PI) / 180;
      const r = centreLine(deg);
      const [sy, sz] = [screws.y + r * Math.cos(a), z + r * Math.sin(a)];
      const half = (stays.t / 2) * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
      if (sy - half < foot || sy + half > top || Math.abs(sz) + half > block.half)
        throw new Error(`skegScrews: prop_stay_${i}_${k} at y ${sy}, z ${sz} does not land on the block's after face`);
      add(root, `prop_stay_${i}_${k}`, box(to - from, stays.t, stays.t), stayMat, [(from + to) / 2, sy, sz], [a, 0, 0]);
    });
  });
  if (rudders) {
    const [rAft, rFore] = rudders.x;
    const [rFoot, rTop] = rudders.y;
    if (rudders.stern !== undefined && Math.abs(rAft - rudders.stern) < BAND_PROUD - 1e-9)
      throw new Error(`skegScrews: the rudders end at ${rAft}, in the plane of the stern's face at ${rudders.stern}`);
    rudders.z.forEach((z, i) =>
      add(root, `rudder_${i}`, box(rFore - rAft, rTop - rFoot, rudders.t), rudderMat, [
        (rAft + rFore) / 2,
        (rFoot + rTop) / 2,
        z,
      ])
    );
  }
}

/**
 * Crane gantries at hull scale: a rail a side, then each gantry — a leg a
 * side, the beam across them, the trolley under the beam run out to its
 * own side, the fall hanging plumb from it and the hook on the end
 * (`crane_rail_s · _p ·
 * gantry_0_leg_s · _p · gantry_0_beam · gantry_0_trolley · gantry_0_cable ·
 * gantry_0_hook · gantry_1_…`). A gantry is `[x, trolleyZ]`. The Derrick's
 * `outriggerFrame` is the same navy's frame carried out *over* both beams;
 * a gantry stays inside the hull's, so the plan outline is still the
 * hull's. Written for a weather deck's edges; since #2030 the Freighter,
 * its one caller, lays the rails down a pressure hull's shoulders.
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
 * A cargo hatch: the coaming in older plate and the cover plate on it
 * (`hatch_coaming · hatch_cover`) — what the gantries lift through. In a
 * deck until #2030; a script stands it on a casing's or a hull's crown now.
 */
export function cargoHatch(root, { grey, rust }, { coaming, cover }) {
  add(root, 'hatch_coaming', box(...coaming.size), rust, coaming.at);
  add(root, 'hatch_cover', box(...cover.size), grey, cover.at);
}

/* --------------------------------------------------------------------------
 * The Beacon (#784, off #540 Phase 4): the picket that shouts. What the
 * Freighter's family above has no call for — the transducer drum lying
 * across the beam in its bolted saddle, and the dogged hatch on the drum's
 * crown, which `deckHatches` lays on a crown, a casing or a sail's cap for
 * every hull since. Built, not ported: the numbers are the hull script's
 * and nothing here transcribes a binary.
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
 * The transducer drum, athwartships amidships in a bolted saddle let into
 * the crown — the Beacon's whole argument, "a banded cylinder bigger round
 * than the hull that carries it, its two dished heads standing at least 4 m
 * clear of the pressure hull, one off each flank, with hoop flanges, a
 * dogged inspection hatch and a stub lamp mast over it"
 * (docs/asset-prompts-3d.md, UNIT — Beacon). Until #2030 it stood in a
 * cradle on a box hull's deck, a bed plate under it; a pressure hull has no
 * deck to lay a bed on, so the saddle is two cheeks let into the crown.
 *
 * In the file's order: the saddle first — a cheek fore and aft of the
 * drum, one box across the crown each, its foot inside the hull and its
 * inboard face inside the drum, and the hex bolts along each cheek's top
 * (`drum_chock_f · cradle_bolt_f0..n · drum_chock_a · cradle_bolt_a0..n`)
 * — then the drum, then a starboard group and a port group each of the
 * dished head (a frustum drawn in to `heads.tipR`, its small end
 * outboard), the hoop flanges at `hoops.z` and the one lit hoop at
 * `hoopLamps.z` (`transducer_drum · drum_head_s · drum_hoop_s0..n ·
 * hoop_lamp_s · drum_head_p …`), then the hatch on the crown with its
 * wheel, and the mast standing on the crown with the lamp on its head
 * (`drum_hatch · drum_hatch_wheel · drum_mast · mast_lamp`).
 *
 * Every ring is turned half a plate about the drum's axis, so a plate lies
 * flat on the crown, where the hatch and the mast stand, and a corner
 * points fore and aft: the drum is `2 r` across in plan, as the hull's
 * own corner on each beam makes it `2 r` in beam. The heads are a dished
 * pressure head, not a flat end, which chamfers the corners of the bar the
 * drum draws across the plan. The lit hoop is a raised band `hoopLamps.r`
 * round the drum, wider than the drum and narrower than the flange beside
 * it, so its whole width is on top where the maps read it and its rim
 * shows from the beam where the conn view does. The mast lamp is the one
 * emitter on the hull that nothing can occlude.
 *
 * `mats` is `{ drum, head, hoop, lamp, chock, bolt, hatch, wheel, mast,
 * mastLamp }`. Returns `out`, how far off the keel a head's face stands,
 * which a script measures the law's 4 m from; `across`, its width in plan
 * over its flanges, which no frame may stand abreast; `crown`, the height
 * of the plate on its crown; and `fore`, the forward face of the forward
 * cheek, the after one its mirror.
 */
export function transducerDrum(root, mats, opts) {
  const { at, r, length, saddle, heads, hoops, hoopLamps, hatch, mast, cut: rule = METRE } = opts;
  const [x, y, z] = at;
  // The drum's count at its radius; the heads are frusta of that radius at
  // the wide end and take it. The hoops and the lit hoop are each read at
  // their own, a step out. `half(n)` is the half plate each is turned by.
  const facets = rule.round(r);
  const half = (n) => Math.PI / n;
  const flat = (radius, n) => radius * Math.cos(Math.PI / n);
  const { chock, bolts } = saddle;
  const bolt = cyl(bolts.r, bolts.r, bolts.h, rule.round(bolts.r));
  const top = chock.y + chock.size[1] / 2;
  for (const [tag, sgn] of [
    ['f', 1],
    ['a', -1],
  ]) {
    add(root, `drum_chock_${tag}`, box(...chock.size), mats.chock, [x + sgn * chock.x, chock.y, z]);
    bolts.z.forEach((bz, i) =>
      add(root, `cradle_bolt_${tag}${i}`, bolt, mats.bolt, [
        x + sgn * bolts.x,
        top + bolts.h / 2 - bolts.sink,
        z + bz,
      ])
    );
  }
  add(root, 'transducer_drum', cyl(r, r, length, facets, half(facets)), mats.drum, at, ATHWART);
  const head = cyl(heads.tipR, r, heads.length, facets, half(facets));
  const nh = rule.round(hoops.r);
  const nl = rule.round(hoopLamps.r);
  const hoop = cyl(hoops.r, hoops.r, hoops.width, nh, half(nh));
  const lit = cyl(hoopLamps.r, hoopLamps.r, hoopLamps.width, nl, half(nl));
  bothSides((side, sgn) => {
    // The frustum's small end is its top, and the turn carries the top to
    // +z on the starboard side and -z on the port: outboard both times.
    // A ring turned half a plate is its own mirror, so both heads' corners
    // meet the drum's.
    add(
      root,
      `drum_head_${side}`,
      head,
      mats.head,
      [x, y, z + sgn * (length / 2 + heads.length / 2)],
      [(sgn * Math.PI) / 2, 0, 0]
    );
    hoops.z.forEach((hz, i) =>
      add(root, `drum_hoop_${side}${i}`, hoop, mats.hoop, [x, y, z + sgn * hz], ATHWART)
    );
    add(root, `hoop_lamp_${side}`, lit, mats.lamp, [x, y, z + sgn * hoopLamps.z], ATHWART);
  });
  const crown = y + flat(r, facets);
  doggedHatch(
    root,
    { hatch: mats.hatch, wheel: mats.wheel },
    {
      name: 'drum_hatch',
      at: [x, crown + hatch.h / 2 - hatch.sink, z + hatch.z],
      r: hatch.r,
      h: hatch.h,
      wheel: hatch.wheel,
      cut: rule,
    }
  );
  add(root, 'drum_mast', cyl(mast.rTop, mast.r, mast.h, rule.round(mast.r)), mats.mast, [
    x,
    crown + mast.h / 2 - mast.sink,
    z,
  ]);
  add(root, 'mast_lamp', new THREE.SphereGeometry(mast.lamp.r, ...rule.orb(mast.lamp.r)), mats.mastLamp, [
    x,
    crown + mast.h - mast.sink + mast.lamp.dy,
    z,
  ]);
  return {
    out: length / 2 + heads.length,
    across: 2 * Math.max(r, hoops.r, hoopLamps.r),
    crown,
    fore: x + chock.x + chock.size[0] / 2,
  };
}

/**
 * Half the length of a hand wheel's spoke: the bar a hub turns its ring by,
 * stood up the wheel a quarter-turn round from the ring's first corner,
 * which is where a `torus` yawed about Y to face along the keel or along a
 * toed axis has it. `R` is the ring's radius and `sides` the count it is
 * cut to. The spoke ends where the tube's centre line crosses it: the
 * ring's radius where a corner stands there and less between two, its
 * inradius at the middle of a flat. The tube's centre is the thickest of it
 * across the wheel, wider than a spoke as thick as the tube's radius at any
 * count, so each end is inside the tube. Drawn to the radius a spoke stands
 * out through a flat: a Furnace valve's did by 0.012 m and a Broadside
 * breech wheel's by 0.034 m, both at six sides (#2030 review).
 */
function spokeHalf(R, sides) {
  const step = (2 * Math.PI) / sides;
  const offFlat = (((Math.PI / 2) % step) + step) % step - step / 2;
  return (R * Math.cos(step / 2)) / Math.cos(offFlat);
}

/**
 * The tube casings outside the hull — the Broadside's whole argument, "the
 * four tubes as four casings, two a side in tandem along each flank: each a
 * banded pressure cylinder … toed a few degrees outboard so the after tube
 * fires clear of the forward casing's tail, carried on two saddles off the
 * flank … a hinged muzzle door on its forward face, a dogged breech door at
 * its tail with a lit hoop round the casing ahead of it — so the plan is a
 * slab with two raked teeth a side, and the teeth are the count"
 * (docs/asset-prompts-3d.md, UNIT — Broadside).
 *
 * A casing is a faceted drum with flat reinforcement bands round it, as
 * the Submersible's first pressure body was, not `bandedTank`'s torus,
 * which is a structure's tank lying where it was dropped — laid along its
 * own toed axis rather than the keel, and doored at both ends. Every ring
 * is placed by `t`, metres along that axis from the drum's breech end, so
 * a casing is one number to move and one to lengthen. Starboard casings
 * first, then port, each written whole (`casing_s0 · casing_band_s0_0..n ·
 * tail_flange_s0 · breech_door_s0 · breech_hub_s0 · breech_wheel_s0 ·
 * breech_spoke_s0 · hoop_lamp_s0 · muzzle_flange_s0 · muzzle_door_s0 ·
 * muzzle_hinge_s0 · casing_saddle_s0f · casing_saddle_s0a · casing_s1 …`).
 *
 * The toe: a drum laid on X by a quarter turn about Z and then yawed about
 * Y — an XYZ Euler of `[0, −sgn·toe, π/2]` — carries its muzzle outboard on
 * both sides; the wheel, a torus born facing Z, takes the same yaw after a
 * quarter turn about Y. `toe` is the hull's clearance arithmetic and the
 * hull script states it: the aft tube's path runs parallel to the forward
 * casing's axis at (length + gap) · tan(toe) outboard of it, so it clears
 * when that exceeds the casing's radius and the torpedo's together.
 *
 * The ends. A flange closes each end of the drum and stands
 * `flange.proud` past it, so the drum's own end face is inside the flange.
 * Until #2030 both ended at one station, and the ring of drum that showed
 * round each door lay in the flange's plane in another finish; under
 * `BAND_PROUD` the builder refuses it. The door
 * stands on the flange's face. The breech door is dogged: a hub through
 * it, the wheel on the hub facing aft, and one spoke up the wheel through
 * the hub, since a ring round a hub meets nothing (`gasManifold`'s valves).
 * The spoke ends inside the ring's tube, top and bottom, on its centre
 * line (`spokeHalf`): the ring is cut to flats, and a spoke as long as the
 * wheel's diameter stood out through one at each end. The toe turns wheel
 * and spoke together about Y, so the spoke stays a quarter-turn round from
 * the ring's first corner. The muzzle door is hinged: a knuckle standing
 * up its outboard edge, so the door swings out and clear of the hull. Both
 * doors are cladding: the muzzle floods only for the instant of a launch,
 * a transient, and a transient is not a lamp (docs/models-plan.md §3.2).
 *
 * The breech door's hoop is the lit part: a raised band `hoopLamp.r` round
 * the casing ahead of the tail flange, wider than the drum, so its whole
 * width is on top where the maps read it and its rim shows from the beam —
 * the Beacon's `hoop_lamp`, one a casing. It is refused within
 * `BAND_PROUD` of the flange's radius or a band's, where two finishes
 * would share a facet's plane, and within 0.2 m of `flank`, since a lamp
 * that grazes the hull is neither mounted on it nor clear of it. That is
 * read off bare flank: a script lays no frame and no plate abreast a
 * breech, and checks that itself.
 *
 * The saddles are what carries a casing, and there are two to each, with
 * water under the rest of it. `saddles.at` lists them breech first,
 * `[u, length]` each: a block of older plate square to the keel from
 * `u` metres ahead of the breech station, `saddles.sink` inside the
 * flank at one end and on the casing's axis at the other, so both ends are
 * buried, `saddles.h` tall about `y + saddles.dy`. Since the casing is
 * toed and the flank is not, the forward saddle is the longer athwart and
 * the water between the casing and the flank is a wedge, widest at the
 * muzzle. The builder lays nothing else in it and a script keeps its own
 * plate out. Refused: a saddle whose outboard end is not inside the drum,
 * and saddles that overlap or run past the drum's ends.
 *
 * Returns what a script measures: `clear`, how far the casings' outboard
 * faces stand off `beside` at the least, the breech (docs/factions.md, the
 * Consortium's fourth rule, and under 4 m the builder refuses the build);
 * `half`, the half-beam over the muzzle flanges; `water`, the wedge's
 * width at the breech and at the muzzle, flank to the drum's inboard face;
 * and `at(tag, t, d)`, the starboard point `t` along a casing's axis and
 * `d` outboard across it, as `[x, z]`.
 */
export function tubeCasings(root, { black, grey, rust, lampM }, opts) {
  const { r, y, flank, beside = flank, gap, toe, casings, bands, tail, hoopLamp, muzzle, saddles } = opts;
  const { cut: rule = METRE } = opts;
  const [cos, sin] = [Math.cos(toe), Math.sin(toe)];
  const zb = flank + r + gap;
  for (const [what, flange] of [
    ['tail', tail.flange],
    ['muzzle', muzzle.flange],
  ])
    if (flange.proud < BAND_PROUD - 1e-9)
      throw new Error(`tubeCasings: the ${what} flange stands ${flange.proud} m past the drum's end, under ${BAND_PROUD}`);
  for (const [what, other] of [
    ['tail flange', tail.flange.r],
    ['bands', bands.r],
  ])
    if (Math.abs(hoopLamp.r - other) < BAND_PROUD - 1e-9)
      throw new Error(`tubeCasings: the hoop lamp at r ${hoopLamp.r} shares a facet's plane with the ${what} at ${other}`);
  if (hoopLamp.t - hoopLamp.width / 2 < tail.flange.width - tail.flange.proud - 1e-9)
    throw new Error('tubeCasings: the hoop lamp lies inside the tail flange');
  // The law's 4 m, at the breech, where the toe has carried the casing out
  // the least: the drum's outboard skin at its after end, off the widest
  // ring abreast it.
  const clear = zb + r * cos - beside;
  if (clear < 4) throw new Error(`tubeCasings: the casings stand ${clear} m clear of the hull's rings, under the law's 4`);
  // The hoop's inboard after corner is the casing's nearest approach to the
  // hull but for the saddles.
  const hoopIn = zb + (hoopLamp.t - hoopLamp.width / 2) * sin - hoopLamp.r * cos;
  if (hoopIn - flank < 0.2)
    throw new Error(`tubeCasings: a hoop lamp stands ${hoopIn - flank} m off the flank, a graze: under the 0.2 m of water a hoop needs`);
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
  // The drum's flat is an apothem off its axis: a saddle's end is buried
  // when every corner of it is inside that.
  const apothem = r * Math.cos(Math.PI / facets);
  const ringSides = rule.round(tail.wheel.R + tail.wheel.t);
  const wheel = torus(tail.wheel.R, tail.wheel.t, rule.round(tail.wheel.t), ringSides);
  const spoke = 2 * spokeHalf(tail.wheel.R, ringSides);
  const longest = Math.max(...casings.map((c) => c.length));
  saddles.at.forEach(([u, len], k) => {
    if (u < 0 || (u + len) / cos > Math.min(...casings.map((c) => c.length)))
      throw new Error(`tubeCasings: saddle ${k} runs past the drum's ends`);
    if (k && u < saddles.at[k - 1][0] + saddles.at[k - 1][1]) throw new Error('tubeCasings: two saddles overlap, and no water lies between them');
    if (Math.hypot((len / 2) * (sin / cos), saddles.h / 2 + Math.abs(saddles.dy ?? 0)) >= apothem)
      throw new Error(`tubeCasings: saddle ${k}'s outboard end is not inside the drum`);
  });
  if (saddles.sink <= 0) throw new Error('tubeCasings: a saddle has to start inside the flank');
  bothSides((side, sgn) => {
    // The axis runs from the drum's breech end at `breech` outboard by
    // `toe`; `at` is a point `t` metres along it, `out` the same point
    // carried outboard across it.
    const dir = [cos, 0, sgn * sin];
    const perp = [-sin, 0, sgn * cos];
    const along = [0, -sgn * toe, Math.PI / 2];
    const facing = [0, -sgn * toe + Math.PI / 2, 0];
    casings.forEach(({ tag, breech, length }) => {
      const name = `${side}${tag}`;
      const at = (t, dy = 0) => [breech + t * dir[0], y + dy, sgn * zb + t * dir[2]];
      const out = (t, d) => [breech + t * dir[0] + d * perp[0], y, sgn * zb + t * dir[2] + d * perp[2]];
      add(root, `casing_${name}`, cyl(r, r, length, facets), black, at(length / 2), along);
      bands.t.forEach((t, k) =>
        add(root, `casing_band_${name}_${k}`, cyl(bands.r, bands.r, bands.width, n.band), grey, at(t), along)
      );
      // The tail: the flange the door dogs against, the door on its face,
      // the wheel's hub through the door, the wheel on the hub and the
      // spoke the hub turns it by.
      const tf = tail.flange;
      const face = -tf.proud;
      add(root, `tail_flange_${name}`, cyl(tf.r, tf.r, tf.width, n.tailFlange), rust, at(face + tf.width / 2), along);
      add(root, `breech_door_${name}`, cyl(tail.door.r, tail.door.r, tail.door.h, n.tailDoor), grey, at(face - tail.door.h / 2), along);
      add(root, `breech_hub_${name}`, cyl(tail.hub.r, tail.hub.r, tail.hub.length, n.hub), black, at(face - tail.door.h - tail.hub.length / 2 + tail.hub.sink), along);
      const wheelAt = at(face - tail.door.h - tail.wheel.stand);
      add(root, `breech_wheel_${name}`, wheel, grey, wheelAt, facing);
      add(root, `breech_spoke_${name}`, box(tail.wheel.t, spoke, tail.wheel.t), grey, wheelAt, [0, -sgn * toe, 0]);
      add(root, `hoop_lamp_${name}`, cyl(hoopLamp.r, hoopLamp.r, hoopLamp.width, n.hoop), lampM, at(hoopLamp.t), along);
      // The muzzle: its flange, the door on the flange's face, the knuckle
      // up the door's outboard edge.
      const mf = muzzle.flange;
      const mouth = length + mf.proud;
      add(root, `muzzle_flange_${name}`, cyl(mf.r, mf.r, mf.width, n.muzzleFlange), rust, at(mouth - mf.width / 2), along);
      add(root, `muzzle_door_${name}`, cyl(muzzle.door.r, muzzle.door.r, muzzle.door.h, n.muzzleDoor), grey, at(mouth + muzzle.door.h / 2), along);
      add(root, `muzzle_hinge_${name}`, cyl(muzzle.hinge.r, muzzle.hinge.r, muzzle.hinge.h, n.hinge), rust, out(mouth + muzzle.door.h / 2, muzzle.hinge.inset));
      // The saddles, forward first as the file has always written them:
      // from inside the flank out to the casing's axis at the saddle's
      // middle, square to the keel.
      const [aft, fore] = saddles.at;
      for (const [end, [u, len]] of [
        ['f', fore],
        ['a', aft],
      ]) {
        const x = breech + u + len / 2;
        const axis = zb + ((u + len / 2) / cos) * sin;
        const inner = flank - saddles.sink;
        add(root, `casing_saddle_${name}${end}`, box(len, saddles.h, axis - inner), rust, [
          x,
          y + (saddles.dy ?? 0),
          (sgn * (inner + axis)) / 2,
        ]);
      }
    });
  });
  return {
    clear,
    half: zb + (longest + muzzle.flange.proud) * sin + muzzle.flange.r * cos,
    water: [gap, zb + longest * sin - r / cos - flank],
    at: (tag, t, d = 0) => {
      const { breech } = casings.find((c) => c.tag === tag);
      return [breech + t * cos - d * sin, zb + t * sin + d * cos];
    },
  };
}

/* --------------------------------------------------------------------------
 * The Furnace (#786, off #540 Phase 4; redrawn on a pressure hull in #2030):
 * the cutters. What the Tender's gas bottles and the Derrick's frame have no
 * word for: a boxed gantry frame on the bow, three lattice cutter ladders
 * run out through it ahead of the bow face with a hooded burner head at each
 * tip and the gas lines strapped along them, the manifold those lines run
 * back to, and the banks the gas is kept in. Built, not ported: the numbers
 * are the hull script's, and every part the block lights only cutting is
 * clad in `ink.amberLampUnlit` and never lit (docs/models-plan.md §3.2
 * rule 2).
 *
 * Until #2030 the plant stood on a weather deck: two ranks of upright
 * bottles in racks (`gasRacks`) abaft a manifold house (`workshop`), a pump
 * house between the ranks with a pipe run a side (`pipeRuns`). All three
 * builders went with the deck, this hull their last caller. The gas is
 * carried outside the pressure hull now, in a bank on each bow quarter
 * (`gasBanks`), and the header lies across the crown between them.
 * ------------------------------------------------------------------------ */

/**
 * The boxed gantry frame at the bow the cutter ladders run out through —
 * "a boxed gantry frame" (docs/asset-prompts-3d.md, UNIT — Furnace). Four
 * legs on foot plates at the frame's two stations, a top beam a side and a
 * cross beam at each station over them, a guide sill at each station at
 * ladder height with a keeper over every ladder, one diagonal brace a
 * side from the after foot to the forward beam, and the bow floods on the
 * forward cross beam — clad, not lit, because the block floods the bow
 * only cutting. The Derrick's `outriggerFrame` above is the same navy's frame
 * carried out over both beams with its floods lit; this one stays inside
 * the hull's beam, so it adds nothing to the plan, and lights nothing
 * (`frame_leg_0..3 · frame_foot_0..3 · frame_beam_s/p ·
 * frame_cross_a/f · frame_sill_a/f · ladder_keeper_a_<tag>.. ·
 * ladder_keeper_f_<tag>.. · frame_brace_s/p · bow_flood_s/p`). Legs are
 * numbered starboard aft, starboard forward, port aft, port forward, as the
 * Derrick's are. `deck` is the legs' foot and `foot` a block on it,
 * `foot.size` square or `[along, across]`: on a pressure hull a script sets
 * `deck` inside the shoulder under the legs, so each foot is a step let into
 * the plate and no leg ends in the water. A leg passes through its foot, in
 * another finish, so no face of the one may lie in a face of the other
 * (`refuseFlush`): the foot's underside is `BAND_PROUD` under the leg's, and
 * a foot within `BAND_PROUD` of its leg's width, along the keel or across
 * it, is refused.
 *
 * A side beam runs into the two cross beams and ends inside them: it is
 * `beam.inset` smaller than a cross beam on each of its four faces and ends
 * that far inside each one's outer face. Drawn to the cross beams' own
 * section and length, its top, its underside, its outboard face and each
 * end lay in a face of theirs at all four corners, one finish in one plane
 * twice over (#2030 review). An inset under `BAND_PROUD` is refused, and so
 * is a side beam whose flanks come within `BAND_PROUD` of the legs' under
 * it.
 */
export function cutterGantry(root, { grey, rust, unlit }, opts) {
  const { fwd, aft, z, deck, top, leg, foot, beam, sill, keepers, brace, floods } = opts;
  const stations = [
    [aft, 'a'],
    [fwd, 'f'],
  ];
  const [footL, footW] = Array.isArray(foot.size) ? foot.size : [foot.size, foot.size];
  [
    [aft, z],
    [fwd, z],
    [aft, -z],
    [fwd, -z],
  ].forEach(([x, lz], i) => {
    const post = { name: `frame_leg_${i}`, size: [leg.t, top - deck, leg.t], at: [x, (top + deck) / 2, lz] };
    const step = { name: `frame_foot_${i}`, size: [footL, foot.h + BAND_PROUD, footW], at: [x, deck + (foot.h - BAND_PROUD) / 2, lz] };
    refuseFlush('cutterGantry', post, step);
    add(root, post.name, box(...post.size), grey, post.at);
    add(root, step.name, box(...step.size), rust, step.at);
  });
  if (beam.inset < BAND_PROUD - 1e-9)
    throw new Error(`cutterGantry: a side beam ends ${beam.inset} m inside the cross beams' faces, under ${BAND_PROUD}`);
  const side = beam.t - 2 * beam.inset;
  if (Math.abs(side - leg.t) / 2 < BAND_PROUD - 1e-9)
    throw new Error(`cutterGantry: a side beam ${side} m wide over a leg ${leg.t} m wide shares its flanks, under ${BAND_PROUD} apart`);
  bothSides((tag, sgn) =>
    add(root, `frame_beam_${tag}`, box(fwd - aft + side, side, side), grey, [(fwd + aft) / 2, top, sgn * z])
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
 * The cutter ladders run out ahead of the bow — "run out through it ahead
 * of the bow face, a fifth of the whole length, the three cutter ladders,
 * one on the keel and one either side, all three inside the hull's own
 * beam: each a lattice boom with a hooded burner head at its end and gas
 * lines strapped along it back to the manifold" (UNIT — Furnace). Each ladder is `[tag, z]`, written whole in the order given —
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
 *
 * A cheek hangs from inside the top plate: its head ends half the plate's
 * thickness inside it, and its outboard face and both its ends stand
 * `head.lip` inside the plate's edges, so the plate is a lid with a lip all
 * round. Drawn to the plate's own top, edge and ends, three faces of each
 * cheek lay in three of the plate's (#2030 review). A lip under
 * `BAND_PROUD` is refused.
 *
 * The four chords run into the coupling block and end inside it, so the
 * block is not the boom's own section: a block within `BAND_PROUD` of the
 * boom's width or height over its chords is refused (`refuseFlush`).
 */
export function cutterLadders(root, { grey, rust, unlit }, opts) {
  const { ladders, aft, tip, y, half, chord, bays, lace, strip, head, lines, straps, feed } = opts;
  const { cut: rule = METRE } = opts;
  const length = tip - aft;
  const xc = (tip + aft) / 2;
  const onX = [0, 0, Math.PI / 2];
  const bay = length / bays;
  if (head.lip < BAND_PROUD - 1e-9)
    throw new Error(`cutterLadders: a burner cheek stands ${head.lip} m inside its hood's edges, under ${BAND_PROUD}`);
  for (const [tag, z] of ladders) {
    [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ].forEach(([sy, sz], j) => {
      const rail = { name: `ladder_chord_${tag}_${j}`, size: [length, chord, chord], at: [xc, y + sy * half, z + sz * half] };
      refuseFlush('cutterLadders', rail, { name: `burner_block_${tag}`, size: head.block.size, at: [tip + head.block.dx, y, z] });
      add(root, rail.name, box(...rail.size), grey, rail.at);
    });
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
      add(root, `burner_cheek_${tag}_${side}`, box(head.length - 2 * head.lip, head.height - head.plate / 2, head.plate), grey, [
        tip + head.length / 2,
        y - head.plate / 4,
        z + sgn * (head.width / 2 - head.lip - head.plate / 2),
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
 * crown at the feed drops' height, a valve on it under each ladder — a hub
 * standing forward off the header and the wheel on it facing the bow — and
 * the sight strip along its top in the unlit finish, lit only cutting with
 * the ladders (§3.2 rule 2). A wheel is a ring, and a ring round a hub
 * touches nothing, so each has one spoke, a bar up the wheel, and the hub
 * runs from inside the header through the spoke's middle. The spoke ends on
 * the centre line of the ring's tube, top and bottom, where the ring as cut
 * crosses it (`spokeHalf`): a flat at six sides, nearer the hub than the
 * ring's radius. Drawn to the radius, each end stood 0.012 m out through
 * the tube (#2030 review). The builder refuses a hub that begins ahead of
 * the header's face or stops short of its spoke: the first cut's hubs
 * ended 0.02 m abaft their spokes, so three wheels and three spokes hung on
 * nothing (#2030 review). Two things carry the header and say where the gas
 * comes from. `posts`, `{ on, r, z, sink }`: a post a side under the header
 * at `z`, from `sink` inside the plate of `on` straight under it up to the
 * header's axis, so its length is the hull's to decide. `feeds`,
 * `{ r, sink, to }`: a pipe a side from `sink` inside each end of the header
 * down and out to `to` (`[x, y, z]`, starboard's; port's is its mirror), a
 * point a script sets inside the gas bank's own rack, so the header starts
 * on a bank at each end (`manifold_header · manifold_post_s/p ·
 * valve_hub_<tag> · valve_wheel_<tag> · valve_spoke_<tag> .. ·
 * manifold_strip · manifold_feed_s/p`). Until #2030 the header lay across a deckhouse's
 * face on two posts of a given height.
 */
export function gasManifold(root, { rust, grey, unlit }, opts) {
  const { header, posts, valves, strip, feeds, cut: rule = METRE } = opts;
  const [hx, hy, hz] = header.at;
  add(root, 'manifold_header', cyl(header.r, header.r, header.length, rule.round(header.r)), rust, header.at, ATHWART);
  bothSides((side, sgn) => {
    const z = hz + sgn * posts.z;
    const foot = seat(root, posts.on, [hx, 0, z], { drop: true }).at[1] - posts.sink;
    if (foot >= hy) throw new Error(`gasManifold: manifold_post_${side} has its foot at ${foot}, over the header's axis at ${hy}`);
    add(root, `manifold_post_${side}`, cyl(posts.r, posts.r, hy - foot, rule.round(posts.r)), rust, [hx, (hy + foot) / 2, z]);
  });
  // The chain a valve hangs by: header, hub, spoke, ring. The header's
  // forward face at its axis' height is a flat at any count that does not
  // divide by four, its inradius off the axis. The spoke stands up the
  // wheel and ends inside the ring's tube (`spokeHalf`).
  const hubAft = valves.hub.x - valves.hub.length / 2;
  const hubFore = valves.hub.x + valves.hub.length / 2;
  const headerFace = hx + header.r * Math.cos(Math.PI / rule.round(header.r));
  const spokeAft = valves.wheel.x - valves.wheel.t / 2;
  const spoke = 2 * spokeHalf(valves.wheel.R, rule.round(valves.wheel.R + valves.wheel.t));
  if (hubAft >= headerFace)
    throw new Error(`gasManifold: a valve hub begins at ${hubAft}, ahead of the header's forward face at ${headerFace}`);
  if (hubFore <= spokeAft)
    throw new Error(`gasManifold: a valve hub ends at ${hubFore}, short of its spoke's after face at ${spokeAft}`);
  for (const [tag, z] of valves.at) {
    add(
      root,
      `valve_hub_${tag}`,
      cyl(valves.hub.r, valves.hub.r, valves.hub.length, rule.round(valves.hub.r)),
      grey,
      [valves.hub.x, hy, z],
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
      [valves.wheel.x, hy, z],
      [0, Math.PI / 2, 0]
    );
    // A ring round a hub meets nothing: the spoke is what the hub turns,
    // and the hub runs through it.
    add(root, `valve_spoke_${tag}`, box(valves.wheel.t, spoke, valves.wheel.t), grey, [valves.wheel.x, hy, z]);
  }
  add(root, 'manifold_strip', box(...strip.size), unlit, strip.at);
  if (feeds.sink <= 0) throw new Error('gasManifold: a feed has to start inside the header');
  bothSides((side, sgn) =>
    pipeBetween(root, inFrame, rust, {
      name: `manifold_feed_${side}`,
      from: [hx, hy, hz + sgn * (header.length / 2 - feeds.sink)],
      to: [feeds.to[0], feeds.to[1], sgn * feeds.to[2]],
      r: feeds.r,
      cut: rule,
    })
  );
}

/**
 * The gas banks: "a gas bank bolted to each bow quarter, a riveted rack …
 * at least 4 m clear of the pressure hull, square at both ends, … twelve
 * banded gas flasks lying athwartships in it in two tiers of six with their
 * dished heads at its outboard face" (docs/asset-prompts-3d.md, UNIT —
 * Furnace). The job's part that
 * stands clear of the pressure hull, and it is pressure vessels in a rack,
 * not a slab: `flankSlabs` draws the Freighter's galleries and the Gantry's
 * shops as one closed body a side, and this draws a frame with the flasks
 * showing through it from above and from the beam.
 *
 * A bank runs from `x[0]` to `x[1]` and from `z[0]`, inside the hull's
 * flank, to `z[1]`, its outboard face, and stands from `foot` up. A side at
 * a time, starboard first, in this order:
 *
 * - `bank_sill_<side>`: the bed, one plate of older stock `sill` thick over
 *   the whole plan of the bank. It is what closes the plan: from above the
 *   flasks have water between them and the bed has none.
 * - `bank_end_<side>_a` and `_f`: a plate `ends.t` thick across each end,
 *   standing on the bed, from its top to the rails' underside, so the bank
 *   is square at both ends. Until #2030's review each ran from the bed's
 *   foot and enclosed the bed's end: three faces of grey in three of oxide.
 *   `bank_band_<side>`: the hazard band across the forward plate's face, `band.size` (`[t, h, l]`) at height `band.y`, `band.proud`
 *   of the face and the rest let into it, `band.z` off the keel at its
 *   middle. Paint with a thickness, as `bowPlate`'s is: under `BAND_PROUD`
 *   it is refused.
 * - `bank_post_<side>_<i>`: a post `posts.size` (`[l, w]`) at the outboard
 *   face between each two flasks, from the bed's top to inside the rail.
 * - `bank_bearer_<side>_<tier>_i` and `_o`: for every tier over the first,
 *   two bars `bearers.size` (`[h, w]`) along the keel between the end
 *   plates at `bearers.z`, the inboard and the outboard, which the tier
 *   lies on.
 * - `bank_rail_<side>_i` and `_o`: the top rails, `rails.h` high, the
 *   inboard `rails.w[0]` wide from `z[0]` and the outboard `rails.w[1]` wide
 *   to `z[1]`, over the end plates for the bank's whole length. A script
 *   seats the lamp housings on the outboard one.
 * - The flasks, a tier at a time from the lowest, `flasks.count` to a tier
 *   at `flasks.pitch`, centred on the bank: `gas_flask_<side><tier>_<i>`, a
 *   drum of `flasks.r` lying across the keel from `flasks.z[0]` to
 *   `flasks.z[1]`; `gas_band_<side><tier>_<i>_<k>`, a flat band of
 *   `flasks.band.r` and `flasks.band.w` round it at each of
 *   `flasks.band.z`; `gas_head_<side><tier>_<i>`, the dished head, a
 *   frustum drawn in to `flasks.head.tipR` over `flasks.head.length`,
 *   outboard.
 *
 * Every ring is turned half a plate about the flask's axis
 * (`transducerDrum`'s reason): a plate lies flat under it and over it, so a
 * flask lies `let` into the bed or the bearers under it, the next tier's
 * bearers `let` into its top, and the rails `let` into the top tier's. A
 * band is a wider ring than its flask, so where one lies over the bed it is
 * seated deeper than its flask, by the difference of the two rings' flats.
 * The tiers' heights and the rack's are therefore the flasks' own, and the
 * builder returns them: `{ clear, top, tiers }`, how far the outboard face
 * stands off `beside`, the widest ring of the hull along the bank; the top
 * of the rails; and each tier's axis.
 *
 * Refused: a bank under 4 m clear of `beside` (docs/factions.md, the
 * Consortium's fourth rule); one whose inner edge is not inside `hull`, the
 * flank's half-beam, since a rack that stops short of the flank hangs
 * beside it; a flask that begins inside `beside`, because gas under
 * pressure is not kept in the hull, or whose head passes the outboard face;
 * a tier that does not fit between the end plates, or whose bands touch; an
 * end plate or a post that shares a face with the bed (`refuseFlush`).
 */
export function gasBanks(root, { grey, rust, amber }, opts) {
  const { x: [aft, fore], z: [inner, outer], foot, hull, beside, sill, ends, band, posts, bearers, rails, tiers: count, flasks } = opts;
  const { let: sunk = 0.05, cut: rule = METRE } = opts;
  const clear = outer - beside;
  if (clear < 4) throw new Error(`gasBanks: the banks stand ${clear} m clear of the hull's rings, under the law's 4`);
  if (inner >= hull) throw new Error(`gasBanks: a bank from ${inner} off the keel does not run into the flank at ${hull}`);
  const [z0, z1] = flasks.z;
  if (z0 < beside) throw new Error(`gasBanks: a flask from ${z0} off the keel begins inside the hull's rings at ${beside}`);
  if (z1 + flasks.head.length > outer)
    throw new Error(`gasBanks: a flask's head ends ${z1 + flasks.head.length} off the keel, past the bank's face at ${outer}`);
  const mid = (aft + fore) / 2;
  const at = (i) => mid + (i - (flasks.count - 1) / 2) * flasks.pitch;
  if (at(0) - flasks.band.r < aft + ends.t || at(flasks.count - 1) + flasks.band.r > fore - ends.t)
    throw new Error('gasBanks: a tier does not fit between the end plates');
  if (flasks.pitch <= 2 * flasks.band.r) throw new Error("gasBanks: two flasks' bands touch");
  if (band.proud < BAND_PROUD - 1e-9)
    throw new Error(`gasBanks: the hazard band stands ${band.proud} m proud of its plate, under ${BAND_PROUD}`);
  // A ring turned half a plate: a flat under it and over it, `flat` off its
  // axis, and a corner fore and aft at its full radius.
  const n = rule.round(flasks.r);
  const nb = rule.round(flasks.band.r);
  const half = (k) => Math.PI / k;
  const flat = flasks.r * Math.cos(half(n));
  const axes = [];
  let y = foot + sill - sunk;
  for (let t = 0; t < count; t++) {
    if (t) y += bearers.size[0] - 2 * sunk;
    axes.push(y + flat);
    y += 2 * flat;
  }
  const railFoot = y - sunk;
  const top = railFoot + rails.h;
  const wide = outer - inner;
  const length = fore - aft;
  const drum = cyl(flasks.r, flasks.r, z1 - z0, n, half(n));
  const hoop = cyl(flasks.band.r, flasks.band.r, flasks.band.w, nb, half(nb));
  const head = cyl(flasks.head.tipR, flasks.r, flasks.head.length, n, half(n));
  bothSides((side, sgn) => {
    const zc = (sgn * (inner + outer)) / 2;
    const bed = { name: `bank_sill_${side}`, size: [length, sill, wide], at: [mid, foot + sill / 2, zc] };
    add(root, bed.name, box(...bed.size), rust, bed.at);
    // Grey on oxide: an end plate and a post stand on the bed's top and
    // share no face with it.
    const bedTop = foot + sill;
    for (const [end, ex] of [
      ['a', aft + ends.t / 2],
      ['f', fore - ends.t / 2],
    ]) {
      const plate = { name: `bank_end_${side}_${end}`, size: [ends.t, railFoot - bedTop, wide], at: [ex, (railFoot + bedTop) / 2, zc] };
      refuseFlush('gasBanks', plate, bed);
      add(root, plate.name, box(...plate.size), grey, plate.at);
    }
    const [bt, bh, bl] = band.size;
    add(root, `bank_band_${side}`, box(bt, bh, bl), amber, [fore + band.proud - bt / 2, band.y, sgn * band.z]);
    const [pl, pw] = posts.size;
    for (let i = 0; i + 1 < flasks.count; i++) {
      const post = {
        name: `bank_post_${side}_${i}`,
        size: [pl, railFoot + sunk - bedTop, pw],
        at: [(at(i) + at(i + 1)) / 2, (railFoot + sunk + bedTop) / 2, sgn * (outer - pw / 2)],
      };
      refuseFlush('gasBanks', post, bed);
      add(root, post.name, box(...post.size), grey, post.at);
    }
    const [rh, rw] = bearers.size;
    for (let t = 1; t < count; t++)
      for (const [tag, bz] of [
        ['i', bearers.z[0]],
        ['o', bearers.z[1]],
      ])
        add(root, `bank_bearer_${side}_${t}_${tag}`, box(length - 2 * ends.t + 2 * sunk, rh, rw), rust, [
          mid,
          axes[t] - flat + sunk - rh / 2,
          sgn * bz,
        ]);
    add(root, `bank_rail_${side}_i`, box(length, rails.h, rails.w[0]), grey, [mid, railFoot + rails.h / 2, sgn * (inner + rails.w[0] / 2)]);
    add(root, `bank_rail_${side}_o`, box(length, rails.h, rails.w[1]), grey, [mid, railFoot + rails.h / 2, sgn * (outer - rails.w[1] / 2)]);
    // The frustum's small end is its top, and the turn carries the top to
    // +z on the starboard side and -z on the port: outboard both times.
    const lay = [(sgn * Math.PI) / 2, 0, 0];
    axes.forEach((ty, t) => {
      for (let i = 0; i < flasks.count; i++) {
        const tag = `${side}${t}_${i}`;
        add(root, `gas_flask_${tag}`, drum, amber, [at(i), ty, (sgn * (z0 + z1)) / 2], lay);
        flasks.band.z.forEach((bz, k) => add(root, `gas_band_${tag}_${k}`, hoop, grey, [at(i), ty, sgn * bz], lay));
        add(root, `gas_head_${tag}`, head, amber, [at(i), ty, sgn * (z1 + flasks.head.length / 2)], lay);
      }
    });
  });
  return { clear, top, tiers: axes };
}

/* --------------------------------------------------------------------------
 * The Caisson (#787, off #540 Phase 4; redrawn on a pressure cylinder in
 * #2030): the box of plate round its bow and the two tubes in the plough
 * face. Two families the navy had no word for — the Bulwark's `armourTiers`
 * is plate stepped up a hull's own crown (until #2030, a hull carrying its
 * beam in tiers), and this hull's plate is a
 * *separate box bolted round the forward third* whose after face is the
 * step in the plan; `tubeCasings` bolts its tubes to the flank, and these
 * are let into the bow face. Built, not ported: every number is the hull
 * script's.
 *
 * Until #2030 the box stood over a box hull, with a pressure cylinder for a
 * plant on its back (`plantCylinder`, the Spark's cell still), a plenum of
 * louvres each side of it (`exhaustLouvres`, the Gantry's still) and the
 * drive in the open on a bare drive hull abaft it. `plantDucts`,
 * `ringFrames`, `driveDrums` and `shoulderStays`, which that hull was the
 * one caller of, went with it: the plant is `machineryCasing` on the
 * cylinder's crown now, the frames are `pressureHull`'s own, and the drive
 * is one open screw (`shroudedScrew` with no shroud).
 * ------------------------------------------------------------------------ */

/**
 * An outline drawn in by `d` on every edge, mitred at its corners: the top
 * face of a slab whose rim is chamfered `d`, from the outline of its flank
 * (kit.mjs `plan` grows a bevel outward from the outline it is given, so a
 * script that knows where its flank stands asks for this). Convex outlines
 * only, either way round.
 */
export function insetPlan(points, d) {
  const n = points.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[(i + 1) % n];
    area += x0 * z1 - x1 * z0;
  }
  const s = Math.sign(area);
  const inward = ([ax, az], [bx, bz]) => {
    const len = Math.hypot(bx - ax, bz - az);
    return [(-s * (bz - az)) / len, (s * (bx - ax)) / len];
  };
  return points.map((p, i) => {
    const n1 = inward(points[(i + n - 1) % n], p);
    const n2 = inward(p, points[(i + 1) % n]);
    const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + k * (n1[0] + n2[0]), p[1] + k * (n1[1] + n2[1])];
  });
}

/**
 * The caisson: "Bolted round the forward third, the caisson: one box of
 * heavier riveted plate, its chines chamfered, patchworked
 * older-under-newer, standing at least 4 m clear of the pressure hull on
 * each flank" (docs/asset-prompts-3d.md, UNIT — Caisson).
 *
 * In the file's order: the box itself — `slab.flank` is the outline of its
 * flank, blunt at the bow with a chamfer to each corner, and its rim is
 * chamfered by `slab.bevel`, so its top face is that outline drawn in by
 * the bevel (`insetPlan`) and the flank stands where the script put it —
 * then the plate courses laid on its back, older first and the newer over
 * it so the older shows round its edges; the shoulder across its after
 * face, a flange a hand proud of the box all round, and the bolt heads on
 * that flange's after face, a starboard wing then a port one, each
 * `[y, z]` of `shoulder.bolts.at`; the plough's stem plate standing proud
 * of the bow face on the centreline with the hazard band across the crown
 * behind it; and a row of bolt heads down each flank, starboard then port,
 * which is what "bolted round" looks like at arm's length (`caisson ·
 * caisson_course_0..n · caisson_shoulder · shoulder_bolt_s0..n ·
 * shoulder_bolt_p0..n · plough_plate · plough_band · caisson_bolt_s0..n ·
 * caisson_bolt_p0..n`). The pressure hull runs through the box and the
 * flange: the builder draws neither a hole nor a collar, and a script
 * stands a ring frame of the hull against the flange's after face. A
 * script also ends `slab.flank` inside the flange, short of its after
 * face: drawn to one station, the box's after face and the flange's are
 * one plane in two finishes, and which shows is the camera's choice (#2030
 * review). hulls/caisson.mjs reads the two faces off the built parts and
 * refuses them within a tenth of a metre.
 *
 * The step is the whole point and `outlines.mjs` has to keep it: the box is
 * the widest thing on the hull at every station it covers, and nothing on
 * the shank abaft it — frame, tank, fin — reaches its flank. A tier that
 * stood proud of the box would read as one hull with a bulge rather than a
 * hull in a jacket of plate, which is the Furnace's seam-on-the-flank fault
 * (#786 review) in the other direction.
 *
 * Returns `{ top }`, the top face's outline, for a script to hold its
 * floods and its band to the face's straight runs.
 */
export function caissonBox(root, mats, opts) {
  const { slab, courses = [], shoulder, plough, band, bolts, cut: rule = METRE } = opts;
  const onX = [0, 0, Math.PI / 2];
  const top = insetPlan(slab.flank, slab.bevel ?? 0);
  add(root, 'caisson', plan(top, slab.depth, slab.bevel ?? 0), mats[slab.mat ?? 'black'], [0, slab.y, 0]);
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
  return { top };
}

/**
 * "The Corvette's two torpedo tubes let into the plough face, one each side
 * of the stem plate, with hinged muzzle doors" — the Broadside's door idiom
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
 * A pressure cylinder lying fore-and-aft with dished heads: the Spark's
 * cell, and until #2030 the Caisson's plant, which it was written for and
 * whose part names it keeps.
 *
 * The drum on the centreline, the reinforcement bands round it — flat
 * bands like `tubeCasings`', not `bandedTank`'s torus — a dished head at
 * each end, fore then aft as `keelTanks` orders its caps, and the
 * saddles it sits on (`plant_cylinder · plant_band_0..n · plant_head_f ·
 * plant_head_a · plant_saddle_0..n`). The drum is hull black under grey
 * bands and oxide heads, not plate grey: the Caisson's stood on a grey deck
 * and the Spark's lies between two grey rails, and a grey cylinder is the
 * one part the top-down albedo cannot tell from what it lies on or in.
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
 * (`crownOnX`): since #919 the drum is six plates with a plate on its
 * keel, higher than the sixteen-sided drum's vertex was, and a saddle cut
 * to the old keel stood under the new one.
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
 * there is nothing aboard to throttle": the kit's `louvres` a side, laid
 * flat rather than hung on a wall, over a well of hull black that the
 * gaps between the slats show (`louvre_well_s · louvre_s_0..n ·
 * louvre_well_p · louvre_p_0..n`).
 *
 * The kit's builder draws one bank and this navy's hulls are bilateral, so
 * the pair is here, and the port rank's tilt mirrors the starboard rank's,
 * as every pair on this hull mirrors: §3.6's one-side-at-a-time rule is
 * the Commune's and the Directorate's, and a plate navy is not it. Every slat presents `slat·cos(tilt)` of plan width, which is
 * why this is the one light on the hull that the top-down bake sees whole
 * (kit.mjs `louvres`). `machineryCasing` above is the same form stood
 * against a wall: the Derrick's well is raked from the hull's shoulder up
 * to the casing's side and its blades step down the rake (#893).
 *
 * The well is a box and may be a tall one, a plenum with the slats on its
 * roof, because slats 0.15 m thick over a well flush with the deck read as
 * paint on it from every camera but the chart's (#1956, on the Caisson,
 * which carried a plenum a side until #2030 gave it a raked hood,
 * `machineryCasing`). `well.x` sets the box off the slats' own station
 * where the plenum runs on past them, and `cheeks` stands an end plate
 * across each end of the rank, after then fore
 * (`louvre_cheek_<side>a · louvre_cheek_<side>f`), which is what the blades
 * are hung between. The Gantry asks for both: a plenum on each shop's
 * roof, its stack let into the plenum's after end.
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
 * is the approved slipway-bathyarch.glb's own and is the default, but for the
 * three that drew two finishes in one plane (#2251).
 * ------------------------------------------------------------------------ */

/**
 * A gantry leg: a square iron column, 44 m tall, 31.7 m out from the slip's centre. The file
 * had 32, its inner face in the hall wall's own plane, so the two finishes flickered (#2251).
 */
export const slipwayLeg = (grey) =>
  sidedPost({ name: 'gantry_leg', geo: () => box(6, 44, 6), mat: grey, y: 22, spread: 31.7 });

/** The collar on a leg: a rust brace plate round the column at 30 m. */
export const slipwayBrace = (rust) =>
  sidedPost({ name: 'gantry_leg_brace', geo: () => box(8, 3, 8), mat: rust, y: 30, spread: 32 });

/** A head pylon: a black square column 34 m out, and 49 m tall, which is the lintel's foot (#2251). */
export const slipwayPylon = (black) =>
  sidedPost({ name: 'head_pylon', geo: () => box(12, 49, 12), mat: black, y: 24.5, spread: 34 });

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
      // Its fore end inside the vent it runs under, where the file had the two flush (#2251).
      { size: [24, 3.2, 12], at: [89.4, 32.6, 64], mat: grey },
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
 * redrew it; `bucketWheel` below lays its own with it.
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
 * the Tender counted theirs until #2030 (`rivet_96..159`) and the Spark
 * does still, this one names a side.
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
 * `glowLamps`, and every lamp keeps its hyphenated name. `bandedHull`,
 * the banded drum the section was first written round, went with #2030,
 * which redrew the Beacon, its last caller, on `pressureHull`.
 * ------------------------------------------------------------------------ */

/**
 * Every drum on the Submersible is born on Y and laid along the keel by a
 * quarter turn about Z on its node, top astern.
 */
const LAID = [0, 0, Math.PI / 2];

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
 * `spineGun` from here, as the Thurible and the Lure keep the ram and the
 * Thurible the gun. The cans and the tail screw went when #2029 redrew the
 * last four hulls that called them; `keelPipes` lays the Submersible's
 * runs.
 * ------------------------------------------------------------------------ */

const TO_BOW = [0, 0, -Math.PI / 2];

/** Pipe runs laid along the keel, `[name, r, length, at]` each, at the rule's count — two, neither where the other is. */
export function keelPipes(root, mat, { pipes, cut: rule = METRE }) {
  pipes.forEach(([name, r, length, at]) => add(root, name, cyl(r, r, length, rule.round(r)), mat, at, TO_BOW));
}

/** The ram: a cone at the rule's count drawn to a point ahead of the bow block (`bow_ram`). */
export function ramCone(root, mat, { r, length, at, cut: rule = METRE }) {
  add(root, 'bow_ram', cyl(0, r, length, rule.round(r)), mat, at, TO_BOW);
}

/** The tail screw: a shroud and a hub on one axis astern, each at the rule's count (`prop_shroud · prop_hub`). */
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
 * `keelTanks` below is a hull's pair along the keel; a structure's
 * tank lies where it was dropped.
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
 * This run has a riser.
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
 * the craft its slip builds. The carrier is the Slipway's line carried to
 * sea, and it is built from the Slipway's own words — kit.mjs `slipwayBed`
 * for the slip and its line lights and `slipwayGantry` for the crane — at a
 * hull's numbers. Until #2030 its two shops were `slipwayHall` above, on a
 * yard deck laid over a box hull; redrawn as a submarine they are a shop
 * gallery bolted down each flank (`flankSlabs`, the Freighter's hold
 * gallery), and the Slipway's own yard is `slipwayHall`'s one caller. What
 * is here is only what a yard on a drive needs that a yard on the seabed
 * does not: the knees under a gallery hung off a flank, the rails the
 * gantry walks on, an A-frame leg and the bogie under it, the lifting beam
 * and the cab, the berths cut to the craft, and the gate across the mouth.
 * The craft is the navy's two shapes and nothing else: a banded cell
 * (`plantCylinder`, the Caisson's plant until #2030) in a riveted lifting frame, a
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
 * The knees under a part carried wider than the hull it stands on: at each
 * station a strut up and out from `foot` on the hull to `head` under the
 * part's outboard edge, the starboard rank then the port (`<name>_s0.. ·
 * <name>_p0..`, `deck_knee` unless named). They are what says, from the
 * beam, that the part is carried on the hull rather than being the hull.
 * Written for the yard deck the Gantry carried until #2030; its shop
 * galleries stand on them now, as `shop_knee`, laid up the hull's lower
 * shoulder to its chine and from there out to each gallery's foot. The
 * Bulwark's `skirt_stay` is the same member laid level, `foot` and `head`
 * at one height: a box `t` square from inside the flank to inside a wall
 * that stands off it, faces square to the keel, since a level strut takes
 * no roll.
 */
export function deckKnees(root, mat, { name = 'deck_knee', x: stations, foot, head, t }) {
  bothSides((side, sgn) =>
    stations.forEach((x, i) =>
      strut(root, `${name}_${side}${i}`, [x, foot.y, sgn * foot.z], [x, head.y, sgn * head.z], mat, t)
    )
  );
}

/**
 * The rails a gantry walks on, one a side, starboard first (`crane_rail_s ·
 * crane_rail_p`) — the Freighter's `deckGantries` rails for a crane that
 * straddles the whole beam rather than standing inside it. The Gantry's lie
 * along the outer eave of each shop's roof.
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
 * The berth is built empty, because a craft aboard is counted and not drawn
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
 * UNIT — Verger). #2029 redrew the hull on one pressure hull, and what it
 * keeps from here is the dome as a riveted turret, the tanks as a pair
 * that does not mirror, and the drive in a duct. The hoops over its hold
 * cans went with the cans, and the flank hatch is `lockHatches` now, on a
 * lock's top (below). Built, not ported: every number is the hull
 * script's.
 * ------------------------------------------------------------------------ */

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
 * whose block puts no light on the dome at any band — the Acolyte's, until
 * #2029 gave it a `pressureDome` (#1439) — passes `crown: null` and gets the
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
 * A list and not a mirrored pair: the kind's two tanks are of unequal
 * length and station, the starboard the longer and further aft
 * (hulls/verger.mjs), and a list says so where a `bothSides` cannot.
 * `ballastBlisters`, the mirrored pair proud of a box hull's flank, went
 * with #2030, the Broadside its last caller.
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
 * `shroudedScrew` below is an open screw in a short shroud; a duct is the
 * block's word for the Verger, and nothing on it is lit.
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
 * the middle tergite" (docs/asset-prompts-3d.md, UNIT — Acolyte, before
 * #2066). Its carbody and its six raked legs went when #2029 redrew the
 * hull on one pressure hull: the limb is a jack through a pad now
 * (`plantedJacks`, below). What is left here is what other builders
 * still stand on: the refusal of a mirrored rank, and the box girder a
 * crane's bones are drawn with.
 * ------------------------------------------------------------------------ */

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

/* --------------------------------------------------------------------------
 * The Thurible, the Klaxon's (#1440): the censer's plan — "a shield over a
 * tail; the charge rack let into the shield's back as open-topped cells in
 * two ranks, each a round well with a hinged lid, the lids standing open
 * upward … spines off the shield's rim … folded walking limbs, a ribbed
 * pressure keel" (docs/asset-prompts-3d.md, UNIT — Thurible, before
 * #2027) — on the Bulwark's armoured slab, as that hull stood until #2030,
 * and the Chorister's cans. What
 * no section has is
 * the rack, the rim's dressing, the limb folded rather than planted, and
 * the keel: a charge well as the Klaxon builds one — a steel can let into
 * the deck with a dogged lid standing open on its hinge and dog lugs round
 * its collar; whip aerials off brackets on the slab's flank; a two-girder
 * limb folded under the shield on a hip bracket; a pressure drum of a keel
 * with hoop frames round it; and the amber lamps along a rim. Built, not
 * ported: every number is the hull script's. #2029 redrew the Thurible on
 * one pressure hull with the rack on two bow banks (`flankSlabs`, below):
 * the rack and the keel are what it keeps from here, and the whips, the
 * folded limb, the rim lamps and the slab went.
 * ------------------------------------------------------------------------ */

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
 * A ribbed pressure keel: one drum of hull black under the belly, `radii`
 * `[fore, aft]` over `length` at the rule's count, laid along the hull at
 * `[x, y]`, and `ribs.count` hoop frames of older plate round it, `keel_rib_i`
 * each — a torus `ribs.t` thick standing `ribs.proud` of the drum's own
 * radius at its station, evenly from `ribs.inset` inside one end to
 * `ribs.inset` inside the other, the rule's count on ring and tube. The
 * one rib a pressure vessel demands: a full ring, since the keel is seen
 * from under the hull and its crown is buried in the plates over it.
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

/* --------------------------------------------------------------------------
 * The Lure (#1441): the song, said the Klaxon's way. What the kind adds
 * that no Klaxon hull before it had — a body in three lapped slabs rather
 * than one shield, a tail that opens into hinged vanes rather than a stern
 * block, a toothed rail down the back with one girder arm raised over it
 * to strike it, and a pressure dome standing on a can — was written here,
 * beside the Thurible's section it borrowed the rest from. #2029 redrew
 * the Lure on one pressure hull with its fan racked astern
 * (`soundingBoards`, below): the dome, the rack and the arm are what it
 * keeps from here, and the slabs, the whips and the hinged vanes went.
 * Every builder takes the numbers the hull hands it; none decides a shape
 * of its own.
 * ------------------------------------------------------------------------ */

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
 * `tip` just clear of its teeth — and the bones drawn between them with
 * `girder`: a hip bracket of older plate, a box of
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
export function shellPlates(root, mats, { on, r, axis = [0, 0], t, plates, metre = 1 }) {
  for (const [name, finish, [w, d], [x, deg]] of plates) {
    if (!mats[finish]) throw new Error(`shellPlates: ${name} asks for '${finish}', not among ${Object.keys(mats)}`);
    const [sy, sz] = roundShell(axis, r + 1, deg);
    const { at, rot } = seat(root, on, [x, sy, sz], { stand: t / 2 });
    layPlate(root, 'shellPlates', on, name, [w, t, d], mats[finish], at, rot, metre);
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
 * a `1 / count` of a half turn apart, `[chord, length, t]`, each a diameter,
 * so the eye counts two blades to a plate: `count: 2` is a four-bladed
 * screw and `count: 3` a six-bladed one, and a header says what is seen.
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
 * the hull's half-beam, the flank's half-height, and each end's face as
 * `bowPlate` takes one: `bow` and `stern`, `{ x, outline }`, the face's
 * station and its eight corners as `[z, y]`, crown first and on to
 * starboard.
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
  const face = (x, [b, h]) => ({ x, outline: section.map(([u, v]) => [u * b, y + v * h]) });
  return {
    crown: y + hh,
    flat: flat * hb,
    half: hb,
    sheer: flank * hh,
    bow: face(fore + bow.length, bow.half),
    stern: face(aft - stern.length, stern.half),
  };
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
    // 5 cm clear of the belt's own underside and ends, so no face of the two is one plane (#2251).
    const [lx, ly] = lift((rails.h - t) / 2 + 0.05);
    const [sx, sy] = [(0.05 * dx) / len, (0.05 * dy) / len];
    girder(root, `conveyor_rail_${side}`, rail, [a[0] + lx + sx, a[1] + ly + sy, z], [b[0] + lx - sx, b[1] + ly - sy, z], [rails.h, rails.w]);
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
 *   stands `off` from the keel, from the shoulder's after face, which it
 *   ends on and so shares no plane with (#2251), to inside the elbow;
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
 * Every other girder runs `lap` into the block it meets, and the rest is `sink`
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
    const upFore = sAft;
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
 *
 * With `z[0]` outboard of the flank the slab stands off the hull with open
 * water between: the Bulwark's skirt, a wall of plate on stays
 * (`deckKnees`). The builder lays no stay and checks no water; that hull's
 * script does both.
 *
 * `pockets` lets doors into the outboard face: `{ depth, spans }`, each span
 * `[x0, x1]` listed aft to fore along the face's straight run, cut `depth`
 * back from it for the slab's whole height, square-cornered. A door stood in
 * a pocket carries its hinge gear inside the slab's own outline (the
 * Freighter's hold galleries, #2030: a hinge rail proud of the face widens
 * the plan's rectangle and costs the fill band). Returns `floor` with them,
 * the pocket's back wall off the keel. With none the slab is as it was.
 *
 * `sides` draws the slab on the flanks it lists, `['s']` or `['p']`, and
 * on both without it: the Tender's work stage stands off the starboard bow
 * quarter alone (#2030), and a slab on one flank is the hull's accent, so
 * its script's header names it (docs/factions.md, "What every navy owes").
 */
export function flankSlabs(root, mat, opts) {
  const { name, x: [aft, fore], z: [inner, outer], y: [foot, top], chamfer = {}, beside, pockets, sides } = opts;
  const { fore: cf = 0, aft: ca = 0 } = chamfer;
  const floor = pockets ? outer - pockets.depth : outer;
  const cuts = (pockets?.spans ?? []).flatMap(([x0, x1]) => {
    if (x0 < aft + ca || x1 > fore - cf || x0 >= x1)
      throw new Error(`flankSlabs: ${name}'s pocket ${x0}..${x1} is off the face's straight run`);
    return [[x0, outer], [x0, floor], [x1, floor], [x1, outer]];
  });
  bothSides((side, sgn) => {
    if (sides && !sides.includes(side)) return;
    const outline = [
      [aft, inner],
      ...(ca ? [[aft, outer - ca], [aft + ca, outer]] : [[aft, outer]]),
      ...cuts,
      ...(cf ? [[fore - cf, outer], [fore, outer - cf]] : [[fore, outer]]),
      [fore, inner],
    ].map(([px, pz]) => [px, sgn * pz]);
    if (sgn < 0) outline.reverse();
    add(root, `${name}_${side}`, plan(outline, top - foot), mat, [0, (foot + top) / 2, 0]);
  });
  return pockets ? { clear: outer - beside, outer, floor } : { clear: outer - beside, outer };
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
