/**
 * MOCK-UP for #2258, never merged: a navy's yards in the finish its ships wear.
 *
 *   node tools/hull-models/mock-yards.mjs <kind>-<navy> [...]
 *   VARIANT=alloy node tools/hull-models/mock-yards.mjs <kind>-hadron [...]     # into /mock/alloy/
 *
 * Runs the yard's own script, takes the scene off it before anything is written, hands every part
 * the finish the table below gives its name, and writes the model under the client's `/mock/models/`.
 * No shape, lamp or number moves.
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { exportGlb, tapExport } from './kit.mjs';
import * as directorate from './factions/directorate.mjs';
import * as hadron from './factions/hadron.mjs';

const VARIANT = process.env.VARIANT ?? 'models';
const OUT = resolve('packages/frontend/public/mock', VARIANT);
mkdirSync(OUT, { recursive: true });

/** The Knights' polished names go to the matte twin a ship wears: finish for finish. */
const KNIGHTS = {
  alloy_white: 'satinAlloy',
  pale_alloy: 'satinAlloy',
  alloy_dim: 'satinAlloy',
  shadow_indigo: 'satinIndigo',
  dark_steel: 'satinSteel',
  resonance_crystal: 'satinCrystal',
  crystal_seam_unlit: 'satinSeam',
};

/**
 * The Knights' second look: a yard's broad bodies in alloy as a ship's are, and what lay over them in
 * alloy goes to the indigo, so the accent stays. Seen from above a ship is 61 to 89 % alloy and the
 * Foundry 28.
 */
const ALLOY = {
  bastion: [
    [/^plinth$/, 'satinAlloy'],
    [/^plinth_band$|^equator_band$/, 'satinIndigo'],
  ],
  foundry: [
    [/^wing_hull_|^gate_crossbeam$/, 'satinAlloy'],
    [/^wing_crest_/, 'satinIndigo'],
  ],
  refinery: [
    [/^silo_?\d+_[clr]$|^crusher_house$|^intake_hopper_/, 'satinAlloy'],
    [/^silo_tip|^crusher_cowl$/, 'satinIndigo'],
  ],
  'sounding-spire': [[/^plinth$/, 'satinAlloy']],
  slipway: [
    [/^foundation_slab$|blade_hall$/, 'satinAlloy'],
    [/blade_crest$/, 'satinIndigo'],
  ],
  'bio-reactor': [
    [/^reactor_vessel$|^vessel_plinth$|^outflow_cistern$/, 'satinAlloy'],
    [/^dome_collar|^core_collar$|^cistern_cap$/, 'satinIndigo'],
  ],
};

/**
 * The Directorate's, by the ships' own roles (directorate.mjs `hullSkins`): plates turn about violet
 * and black, `horn` is a plate's trailing lip and what bites, `black` the spines and limbs, `steel`
 * what was fitted. The first row whose pattern a part's name answers, then the finish it wore.
 */
const LIP = 'hornPale';
const WORN = {
  chitin_red: 'shellViolet',
  chitin_red_dark: 'shellViolet',
  chitin_violet: 'shellBlack',
  chitin_violet_open: 'shellBlack',
  trench_black: 'shellBlack',
  weld_steel: 'dullSteel',
};
const DIRECTORATE = {
  bastion: [
    [/^seam_ring_|^dock_\w+_(lip|mandible_\d)$|^anchor_claw_/, LIP],
    [/^dock_\w+_throat$|^rib_plate_\d_1$/, 'shellViolet'],
  ],
  foundry: [
    [/^tergite_seam_|^stern_seam$|^launch_mandible_|^anchor_claw_/, LIP],
    [/^hull_in_progress$|^outrigger_pod_big$/, 'shellViolet'],
    [/^stern_carapace$|^outrigger_pod_small$/, 'shellBlack'],
  ],
  refinery: [
    [/^tergite_ridge|^maw_tooth|^mandible_|^intake_tooth|^eye/, LIP],
    [/^conveyor_rail_|^conveyor_rib/, 'dullSteel'],
    [/^crusher_maw_throat$|^intake_throat$/, 'shellBlack'],
  ],
  'sentinel-turret': [
    [/^barrel_barb|^stinger_tip$|^claw_grip/, LIP],
    [/^base_mound$|^head_pod$/, 'shellViolet'],
  ],
  cantor: [
    [/^weld_collar$|^hydrophone_spine|^skirt_claw/, LIP],
    [/^shell_plate|^base_tier_high$/, 'shellBlack'],
    [/^base_tier_low$/, 'shellViolet'],
  ],
  slipway: [
    [/^tergite_seam|^gantry_claw_|^anchor_claw|^launch_mandible$/, LIP],
    [/^gantry_(trolley|cable)$/, 'dullSteel'],
  ],
  'vent-tap': [
    [/^carapace_seam$|^anchor_claw/, LIP],
    // The rock the yard stands on is no shell: the black with no ribs.
    [/^vent_chimney$|^basalt_lobe|^apron$/, 'brimBlack'],
    [/^clamp_ring$|^valve_/, 'dullSteel'],
  ],
  'bio-reactor': [
    [/^slab_kerb$|^mound_collar$|^rake_tine|^anchor_foot/, LIP],
    [/^holdfast_mat$/, 'brimBlack'],
    [/^reactor_vessel$|^outflow_gullet$/, 'shellViolet'],
  ],
};

for (const slug of process.argv.slice(2)) {
  const navy = slug.endsWith('-hadron') ? hadron : directorate;
  const kind = slug.replace(/-(hadron|directorate)$/, '');
  let taken = null;
  const untap = tapExport((root, filename) => {
    taken = { root, filename };
  });
  await import(`./structures/${slug}.mjs`);
  untap();
  const made = new Map();
  const finish = (name) => {
    if (!made.has(name)) made.set(name, navy.ink[name]());
    return made.get(name);
  };
  const count = {};
  taken.root.traverse((o) => {
    if (!o.isMesh) return;
    const was = o.material.name;
    // A lamp keeps its own.
    if (o.material.emissive.getHex() !== 0) {
      count[was] = (count[was] ?? 0) + 1;
      return;
    }
    const to =
      navy === hadron
        ? (VARIANT === 'alloy' && ALLOY[kind]?.find(([name]) => name.test(o.name))?.[1]) ||
          KNIGHTS[was]
        : (DIRECTORATE[kind]?.find(([name]) => name.test(o.name))?.[1] ?? WORN[was]);
    if (to) o.material = finish(to);
    count[o.material.name] = (count[o.material.name] ?? 0) + 1;
  });
  process.env.HULL_MODELS_OUT = OUT;
  // The one yard whose script bakes an occlusion map: the tap does not pass its options on.
  const occlusion = slug === 'bastion-hadron' ? { size: 512 } : null;
  await exportGlb(taken.root, taken.filename, { occlusion });
  console.log(slug, JSON.stringify(count));
}
