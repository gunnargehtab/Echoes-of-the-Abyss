/**
 * The Foundry, Hadron Knights — 320 m of footprint (2 × `radiusM` 160,
 * tools/hull-maps/models.mjs), SIG 25 idle, 55 with the line running.
 *
 * "Unit production hall with a recessed launch bay and gantry cranes (SIG
 * 25 idle, 55 with the line running). Dim at rest: the forge light across
 * the bay and at its mouth, the bay's guide lights or rim strips, the
 * gantries' lamps, and the navy's own lamps on the halls and the mouth —
 * running lights, photophores, veins, seams, ridges or crystals; the same
 * forge light flooding from the bay when producing"
 * (docs/asset-prompts-3d.md, STRUCTURE — Foundry, as #893 amended it).
 * One prompt block, four scripts; the per-navy difference is
 * docs/art-direction.md's.
 *
 * The Order's is two wing halls either side of the bay — a six-facet drum
 * each, pointed at both ends, crested in indigo, ridged in crystal, three
 * port lights on its shoulder — the bay between them with its forge line,
 * an octahedron of a hull in progress, a lip either side and a rank of five
 * crystal guides along the floor inboard of each, two gantry cranes over it
 * with lit octahedral loads of crystal, a launch
 * gate of two pylons, a lit threshold, a crossbeam and a gate crystal, two
 * ballast tanks and two standpipes with flanges astern, and three mirrored
 * pairs of anchor blades raked out from the flanks.
 *
 * A port of the approved export (docs/concept-art/models/foundry-hadron.glb
 * at f7cce0f), part for part in its order, every number the export's own
 * (#652 round two). Sixty-six parts, 1,608 triangles. The bay, the cranes,
 * the tanks and the standpipes are the kit's Foundry vocabulary (kit.mjs
 * `foundryBay`, `gantryCrane`, `ballastTanks`, `flangedPipes`) at this
 * file's numbers; the wings, the gate and the blades are
 * `factions/hadron.mjs`'s works section (`hallWings`, `launchGate`,
 * `rakedBlades`). The kit's `launchMouth` does not reach the gate: it draws
 * a torus and a drum under fixed names, and the Order's gate is four other
 * shapes under four other names, so it is the module's. Nothing here is a
 * shape decision but #890's light placement and #893's grown loads (LIGHT,
 * below); where the export is odd the script is odd with it:
 *
 * - The lips and their guides are `_r` and `_l` (the kit's `sides`, named
 *   as the file names them), the trolleys sit on the centreline, the loads
 *   are octahedra pressed to [0.7, 0.9, 0.7] in the file — half again as
 *   large since #893, LIGHT below — and hang 1.1 apart, and the cable
 *   keeps the kit's 0.2 above each.
 * - The wings' 0.82 press is on their own z, which after the quarter turn
 *   is the world's height; the six port lights are six buffers where the
 *   pylons, the tanks and the standpipes share one a pair.
 * - The three blade pairs are one rake, (1, 0.55, 0.1), seated 0.65 from
 *   anchors at (7.2, 0.5, 4.2), (8, 0.5, −0.6) and (6.6, 0.5, −6), shadow,
 *   alloy, shadow.
 * - The two lamps burn at 2.118362294686672 and 3.7930280838563952, the
 *   file's floats; `forge_light` is `crystal_glow`'s finish under this
 *   file's name. The lit crystal is `resonance_crystal_dim`, the turret's
 *   fixture, since #888: the file lit it under the cladding's name
 *   `resonance_crystal`, over #2A1650 at metalness 0.1, and a name that is
 *   a cladding on one model and a lamp here is two names. Neither emissive
 *   moved, so the strengths are the file's.
 * - The claddings are the ships' own since #2258 (hadron.mjs `ink`). The
 *   halls and the gate's crossbeam are alloy under indigo crests, where the
 *   file had indigo halls crested in alloy.
 *
 * SIDES. Every pair is the export's `_r`/`_l` (`hadron.pair`), mirrored
 * across the export's x, the `_r` at +x. This is a Z-long export, so the
 * export's +x lands on the kit's −z through `drawn`, which is port (#642):
 * every `_r` — wing, lip, guide, pylon, tank, standpipe, blade — is on the
 * port side of the built file. That is the Sentinel Turret's case (#639),
 * whose `_r`/`_l` are the export's own and were carried, and not #642's
 * relabel case, whose rule names port and starboard; the names are carried
 * as the file has them, nothing relabelled, nothing mirrored. The bow is
 * the gate end, the export's +z, on the kit's +x.
 *
 * THE FRAME is the one the Light Scouts state for the shared kinds and the
 * Directorate's Foundry follows: the export is drawn along Z, 19.30 units
 * long for a 320 m footprint (hull-intake's `rawSize.z` on the approved
 * file, which yawed it onto X — Z-long by a hair, 19.30 against 19.07),
 * ground at y = 0; built here metre-true at 320 m along +X, centred on its
 * length, the ground kept at y = 0. Every placement goes through kit.mjs
 * `drawn` (the kit's `zLong` frame); the two crane frames through `group`;
 * the one scale and shift through `metreTrue`. `DRAWN` is the export's
 * length as intake measures it, so both consumers' own rescale is exactly 1
 * and the maps stay where the approved export put them; the built file is
 * X-long (320 × 316.2 m), so intake does not yaw it again — which the
 * script asserts after the fit, the plan being nearly square.
 *
 * `diff.mjs foundry-hadron f7cce0f`: unchanged beyond the root scale and
 * shift but for twenty-four parts — the eighteen lamps below, the two
 * ridges, the threshold and the two crane lights seated since #907 (the
 * last three bullets), and `gate_crystal` at 0.000 m, which is #888's
 * rename of the lit crystal from `resonance_crystal` to
 * `resonance_crystal_dim` (the materials bullet above) and no move; the
 * ten guides, the two loads and the two ridges carry the same rename
 * beside their moves. Every other part is where it was.
 *
 * LIGHT (#890, #893). When #890 placed the lamps the block's resting
 * clause was "dim at rest", which named none: the running lights on the
 * halls, the bay guides and the forge line were carried lit as this and
 * every approved Foundry lights them (#890, review rulings, rulings 2 and
 * 3 — one reading for all four), and the block naming its resting lamps
 * was left to #893, which settled it the other way — more lights, not
 * fewer. The clause now names them (quoted at the head of this file), and
 * every lamp on this file is the resting clause's: the forge line is
 * "the forge light across the bay" and the gate threshold that light "at
 * its mouth", the ten guides "the bay's guide lights", the two warning
 * lights and the two crystal loads "the gantries' lamps", and "the navy's
 * own lamps on the halls and the mouth — running lights, photophores,
 * veins, seams, ridges or crystals" the six port lights and the two wing
 * ridges on the halls and the gate crystal on the crossbeam, on the mouth
 * — all lit, and the working band is the same lamps brighter. Eighteen
 * lamps were hidden from above on
 * every build from #652 to #890, and models-plan.md §3.2 decides each:
 * - `wing_portlight_r_0..2` and `_l_0..2`, the running lights — kept lit.
 *   The file set them into each wing's outboard flank at x 5.75, y 2.3,
 *   under the shoulder facet that runs from (5.865, 2.925) up to the crown
 *   at (3.7, 3.95). Each moves onto that facet at x 5.4, y 3.2 — its centre
 *   a twentieth proud of the slope, outboard of the crest (3.33..5.07) —
 *   rule 5, and shows 7.8 m². `diff.mjs` lists the six (14.9 m at 320 m).
 * - `bay_guide_r_0..4` and `_l_0..4` — kept lit in `resonance_crystal_dim`.
 *   The file stood them on the lips at x ±1.65, y 1.62, inside the wing
 *   halls' plan (each hall's inboard face is at 1.535) and under the crane
 *   beams at z ±2.7. Each rank moves onto the bay floor at x ±0.75, y 0.62
 *   (set a fiftieth into the floor's top at 0.55), z −4.1 to 5.9 at the
 *   kit's pitch — the sibling Foundries' own station (kit.mjs `foundryBay`
 *   `guide.x`), inboard of the halls' bulge and clear of the forge line
 *   (±0.5), the hull in progress (±0.6) and both beams — rule 5, and shows
 *   5.1–5.4 m² each. `diff.mjs` lists the ten (16.6 m at 320 m).
 * - `gantry_load_0` and `_1`, the octahedra under the trolleys — lit in
 *   `resonance_crystal_dim`, the guides' and the ridges' fixture and the
 *   material the export gave them. #890 clad them in `dark_steel`, the
 *   cable's and the trolley's, as loads the block did not name; since
 *   #893 they are among "the gantries' lamps" and take the export's
 *   material back. Each hangs on the crane's centreline under its trolley
 *   (0.75 by 0.65 in plan) and the beam (0.55 across), where the file's
 *   crystal, 0.294 to a corner in plan, showed nothing from above; a load
 *   lifted out from under its crane is a different fixture (ruling 6), so
 *   each keeps its station and grows instead — [1.05, 1.35, 1.05] from
 *   [0.7, 0.9, 0.7] on the same octahedron, the file's proportions at
 *   half again the size, 0.441 to a corner — and its two corners across
 *   the beam show past the trolley's 0.325, rule 5: 7.5 m² each at 320 m,
 *   a tip 1.9 m tall on a 3.9 m base either side. Half again rather than
 *   the ×1.2 that would already clear the audit's 0.25 m²: at ×1.2 a tip
 *   is 0.028 units, 0.46 m, under one cell of the chart's 1.5 px/m, so
 *   the bake would draw nothing of it; at ×1.5 each tip is about 8 px.
 *   Load 0's tips lie over the forge line and take 7.5 m² from it, so the
 *   file's lit plan grows by 7.5 m² net, not 15. The cables end at 2.65
 *   and 3.75 (`cable.hang` 0.2 over each load's centre) and run 0.37 into
 *   the loads, whose tops are at 3.02 and 4.12 — the file's own loads
 *   swallowed 0.18 of cable the same way. Load 1's foot at 2.98 clears
 *   the hull in progress (1.66). `diff.mjs` lists the two, grown and
 *   relit, and nothing else.
 * - `gate_threshold` stays lit in `forge_light`, never hidden. It is the
 *   Order's reading of the kit's `launchMouth` drum — the forge light "at
 *   its mouth", which #893 relights on the Directorate's and the Commune's
 *   Foundries — under its own name and shape, a sill across the gate
 *   (#890 had clad the drum and left the threshold lit, and asked here
 *   whether the two were one fixture: they are, settled by #893). The
 *   file laid it at y 0.5, z 7, between the pylons and 0.7 beyond the
 *   floor's end at 6 with nothing under it — 3.59 m from the nearest part
 *   at 320 m, the resting measure found (#894, #907). It is centred on the
 *   floor's end now, z 6.0 at the same height, the drum's own station on
 *   the other two files (kit.mjs `launchMouth`, "centred on the floor's
 *   end at z 6.0 and y 0.5"): its after half in the floor's last 0.3 with
 *   its top 0.06 proud of the floor, its forward half beyond, the lips'
 *   ends over its outboard 0.45 a side and the fifth guides standing in
 *   it. A station rather than a seat — a sill rests by meeting the floor,
 *   as the drum does, and the measure reads 0 once they meet. 1.1 short of
 *   the pylons, and still the mouth's light — more of it: at z 7 the
 *   crossbeam covered two thirds of the sill from above and 218 m²
 *   showed; 474 m² does now. `diff.mjs` lists it.
 * - `wing_ridge_r` and `wing_ridge_l`, the crystal ridge along each hall's
 *   inboard edge, lit — hung level at x ±2.1, y 3.45 over the drum's
 *   inboard shoulder facet, which falls 25° from the crown at (3.7, 3.95)
 *   to (1.535, 2.925): 1.65 m off it at 320 m by the resting measure
 *   (#894, #907). Each lies on its own drum now, dropped from its station
 *   with its underside on the facet and rolled 25° with it (`hallWings`
 *   `ridge.on`, kit.mjs `seat`), 0.17 lower and 0.04 inboard; rolled, a
 *   ridge shows its top and its inboard side, 754 and 712 m² where the
 *   level pair showed 586 and 544. `diff.mjs` lists the two.
 * - `gantry_warnlight_0` and `_1` stood 0.8 m over their beams; each is
 *   on its beam's crown since #907, the kit's rule for all three navies'
 *   cranes (kit.mjs `gantryCrane`). `diff.mjs` lists both.
 *
 * FACETS (#919). The Order's rule (docs/asset-prompts-3d.md Block 2c;
 * hadron.mjs `cut`) re-cut the round parts the file had at the kit's
 * counts: the six port lights, the ten guides and the two warning lights
 * are orbs of four by two — octahedra at 1.5 to 1.8 m — where they were
 * six by five and five by four; the crane cables four-sided, where they
 * were five; the tanks twelve round, where they were eight; the standpipes
 * the navy's six-sided pipe, where they were seven, and their flanges
 * eight round on a tube of four, where they were ten on five. The wing
 * halls and their points are the Order's hexagon, as they were. 66 parts
 * and 1,608 triangles become 66 and 1,128.
 */
import {
  THREE,
  octa,
  foundryBay,
  gantryCrane,
  ballastTanks,
  flangedPipes,
  metreTrue,
  exportGlb,
} from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 320;
const DRAWN = 19.300000047683717;
const DATUM = 0;

// The Order's facet rule at this file's scale (hadron.mjs `cut`, #919): the
// builders are handed the export's units and the rule is a chord in metres.
const cut = hadron.cut(L / DRAWN);

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
// The two strengths are the approved export's own floats (#639 review, N1).
const crystal = hadron.ink.resonanceCrystalDim(2.118362294686672);
const forge = hadron.ink.forgeLight(3.7930280838563952);
const steel = hadron.ink.satinSteel();

const root = new THREE.Group();
root.name = 'foundry_hadron';

// The two wing halls, `_r` then `_l`.
hadron.hallWings(
  root,
  { shadow, alloy, crystal, light: forge },
  {
    hull: { r: 2.5, length: 13, x: 3.7, y: 1.9, squash: 0.82 },
    crest: { size: [1.7, 0.35, 11.96], x: 4.2, y: 3.75, roll: -0.28 },
    // The ridge on the drum's inboard shoulder facet (LIGHT).
    ridge: { size: [0.2, 0.2, 11.18], x: 2.1, y: 3.45, on: true },
    ends: { r: 2.05, length: 3.2, z: 8.05 },
    lights: { r: 0.11, x: 5.4, y: 3.2, zs: [-3.6, 0, 3.6] },
    cut,
  }
);

// The bay: floor, forge line, the hull in progress — an octahedron — and a
// lip either side with five lit crystal guides along the floor inboard of it
// (see LIGHT), `_r` then `_l`.
foundryBay(
  root,
  { floor: steel, forge, hull: alloy, guide: crystal },
  {
    floor: { size: [3.2, 0.4, 12], at: [0, 0.35, 0] },
    forge: { size: [1.0, 0.18, 10.6], at: [0, 0.58, 0] },
    hull: { geo: octa(0.85), at: [0, 1.15, 1.6], scale: [0.7, 0.6, 2.2] },
    lip: { size: [0.45, 1.4, 12.2], x: 1.65, y: 0.85 },
    guide: { r: 0.09, facets: cut.orb, x: 0.75, y: 0.62, from: -4.1, pitch: 2.5, count: 5 },
    sides: [
      { lip: 'r', guides: 'r', sgn: 1 },
      { lip: 'l', guides: 'l', sgn: -1 },
    ],
  }
);

// Two cranes over the bay, smaller than the Directorate's in every
// dimension, trolleys on the centreline, lit crystal loads (see LIGHT) 1.1
// apart, each grown by half so its corners show past the trolley.
const crane = {
  steel: alloy,
  finial: shadow,
  trolley: steel,
  cable: steel,
  load: crystal,
  warnlight: forge,
};
const order = {
  legs: { x: 2.45, y: 2.7, size: [0.32, 5.4, 0.32] },
  beam: { y: 5.6, size: [5.6, 0.42, 0.55] },
  finials: { x: 2.8, y: 6.3, r: 0.11, h: 1.0, facets: 4 },
  trolley: { x: 0, y: 5.15, size: [0.75, 0.48, 0.65] },
  cable: { r: 0.05, facets: cut.round, hang: 0.2 },
  warnlight: { y: 5.95, r: 0.09, facets: cut.orb },
};
const load = (y) => ({ y, geo: octa(0.42), scale: [1.05, 1.35, 1.05] });
gantryCrane(root, crane, { ...order, n: 0, at: [0, 0, -2.7], load: load(2.45) });
gantryCrane(root, crane, { ...order, n: 1, at: [0, 0, 2.7], load: load(3.55) });

// The launch gate: pylons, lit threshold, crossbeam, gate crystal. The
// threshold is centred on the bay floor's end, z 6.0, as the kit's drum is
// on the other two files — the file had it at 7, in the water (LIGHT).
hadron.launchGate(
  root,
  { alloy, glow: forge, crystal },
  {
    pylon: { r: 0.35, length: 3.4, at: [2, 2.6, 7.1] },
    threshold: { size: [3.8, 0.22, 0.6], at: [0, 0.5, 6] },
    crossbeam: { size: [4.4, 0.35, 0.4], at: [0, 4.15, 7.1] },
    crystal: { r: 0.45, at: [0, 4.75, 7.1], scale: [0.6, 1.4, 0.6] },
  }
);

// Ballast tanks and standpipes with flanges astern, a pair on one buffer
// each, the pipes before the flanges.
ballastTanks(root, steel, {
  r: 0.65,
  length: 1.7,
  facets: cut.capsule,
  share: true,
  tanks: [
    { n: 'r', at: [5.4, 1, -5.6], rot: [Math.PI / 2, 0, 0] },
    { n: 'l', at: [-5.4, 1, -5.6], rot: [Math.PI / 2, 0, 0] },
  ],
});
flangedPipes(
  root,
  { pipe: steel, flange: alloy },
  {
    stems: { pipe: 'standpipe', flange: 'standpipe_flange' },
    pipe: { radii: [0.15, 0.19], facets: hadron.PIPE_FACETS },
    flange: { R: 0.2, tube: 0.05, facets: [cut.round, cut.round] },
    order: 'kind',
    share: true,
    pipes: [
      {
        n: 'r',
        length: 2.4,
        at: [5.9, 1.4, -3.9],
        rot: [0.08, 0, -0.1],
        flange: { at: [5.9, 2.1, -3.9], rot: [Math.PI / 2, 0, 0] },
      },
      {
        n: 'l',
        length: 2.4,
        at: [-5.9, 1.4, -3.9],
        rot: [0.08, 0, 0.1],
        flange: { at: [-5.9, 2.1, -3.9], rot: [Math.PI / 2, 0, 0] },
      },
    ],
  }
);

// Three pairs of anchor blades on one rake down the flanks.
const RAKE = [1, 0.55, 0.1];
hadron.rakedBlades(
  root,
  { shadow, alloy },
  {
    r: 0.26,
    length: 1.9,
    seat: 0.65,
    blades: [
      { anchor: [7.2, 0.5, 4.2], axis: RAKE },
      { anchor: [8.0, 0.5, -0.6], axis: RAKE },
      { anchor: [6.6, 0.5, -6.0], axis: RAKE },
    ],
  }
);

metreTrue(root, L, { drawn: DRAWN, datum: DATUM });
{
  root.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  if (size.z >= size.x)
    throw new Error(
      `${root.name}: built ${size.x.toFixed(3)} × ${size.z.toFixed(3)}; intake would yaw it`
    );
}
await exportGlb(root, 'foundry-hadron.glb');
