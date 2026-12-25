/**
 * The lamp each of an own hull's searchlights starts at (docs/art-direction.md,
 * "A beam starts at a drawn lamp"; #2177).
 *
 * Through #1845 a beam started at a point searchlights.ts worked out beside
 * the model: 3 m off the bow, over the hull's back, 3 m off a beam end. No
 * lamp stood at any of them, on any of the 62 hull models, so every cone
 * began in open water, and the owner sent the step back on 17 December 2026.
 * Their call the same day: each beam starts at a lamp the model already
 * draws, as a yard's starts at its fixture (structureLamp.ts). No model
 * gains a lamp for it and no lamp head is drawn at the old points.
 *
 * So this file is a list and a measure. The list names, a navy's class at a
 * time, the lit part of the committed model each beam starts at:
 * docs/asset-prompts-3d.md, "The lamp each beam starts at", writes it first
 * and test/hullLampSeats.test.mjs holds the two together, a cell a beam,
 * every name to a lit part of its file, and each mast lamp to the highest
 * its model draws. A beam the list leaves out is one
 * the model draws no lamp for, and the hull throws none of that kind. A hull
 * throws one beam for now, from its bow lamp, so every mast lamp and flood
 * here is listed and not thrown (#2186; searchlights.ts). The measure finds
 * where on that part the beam leaves it, once a High template.
 *
 * One class did gain a lamp. A Harvester's beam works the floor under its bow,
 * so each navy's draws a `work_lamp` at its bow, facing down ("A Harvester's work
 * light"; #2197).
 */
import { Box3, Mesh, MeshStandardMaterial, Raycaster, Vector3, type Group } from 'three';
import { DARK } from './lampInk.ts';
import type { HullLamp } from './searchlights.ts';

/** The lit part a beam starts at, by the name its model's file gives it. */
export type HullLampParts = Readonly<Partial<Record<HullLamp, string>>>;

/** The lamp under a Harvester's bow, by the one name all four models give it (#2197). */
export const WORK_LAMP = 'work_lamp';

/**
 * Every hull model a navy fields, by its file's slug, in the order of
 * docs/asset-prompts-3d.md's table. The list was written to #1845's counts,
 * by glow band: one names the bow lamp, two the mast lamp too, four the flood
 * pair. How many of them a hull throws is `hullLamps`.
 */
export const HULL_LAMP_PARTS: Readonly<Record<string, HullLampParts>> = {
  'light-scout-bathyarch': { bow: 'nav_dome_mast' },
  'corvette-bathyarch': { bow: 'bowlight', mast: 'mast_lamp' },
  'cruiser-bathyarch': {
    bow: 'tower_fwd_floodlight',
    mast: 'mast_lamp',
    port: 'lightline_low_p',
    starboard: 'lightline_low_s',
  },
  'abyssal-submersible-bathyarch': { bow: 'nose-viewport', mast: 'tower-dome-light' },
  'harvester-bathyarch': { bow: WORK_LAMP, mast: 'mast_lamp' },
  'chorister-bathyarch': { bow: 'bow_lamp', mast: 'port_b' },
  'tender-bathyarch': {
    bow: 'weld_bay_f',
    mast: 'roof_skylight',
    port: 'port_p4',
    starboard: 'weld_bay_a',
  },
  'bulwark-bathyarch': {
    bow: 'bow_lamp',
    mast: 'sail_port_s3',
    port: 'flood_lamp_p4',
    starboard: 'flood_lamp_s4',
  },
  'freighter-bathyarch': { bow: 'bow_lamp', mast: 'sail_port_s4' },
  'beacon-bathyarch': { bow: 'runlight_s0', mast: 'mast_lamp' },
  'broadside-bathyarch': {
    bow: 'bow_lamp',
    mast: 'sail_port_s2',
    port: 'hoop_lamp_p0',
    starboard: 'hoop_lamp_s0',
  },
  'furnace-bathyarch': {
    bow: 'bow_lamp',
    mast: 'sail_port_s2',
    port: 'bank_lamp_p0',
    starboard: 'bank_lamp_s0',
  },
  'caisson-bathyarch': {
    bow: 'bow_lamp',
    mast: 'sail_port_s1',
    port: 'flood_lamp_p0',
    starboard: 'flood_lamp_s0',
  },
  'derrick-bathyarch': {
    bow: 'crown_flood_0',
    mast: 'sail_port_s1',
    port: 'work_flood_p1',
    starboard: 'work_flood_s1',
  },
  'gantry-bathyarch': {
    bow: 'bow_lamp',
    mast: 'gantry_worklight',
    port: 'line_light_p',
    starboard: 'line_light_s',
  },
  'spark-bathyarch': { bow: 'bow_lamp' },

  'light-scout-pelagia': { bow: 'nav_bow' },
  'corvette-pelagia': { bow: 'bow_light', mast: 'hullline_port_1' },
  'cruiser-pelagia': {
    bow: 'bow_light',
    mast: 'hydrophone_mast_main_tip',
    port: 'lit_port_p1',
    starboard: 'lit_port_s1',
  },
  'abyssal-submersible-pelagia': { bow: 'rostrum_mark', mast: 'photophore_1' },
  'harvester-pelagia': { bow: WORK_LAMP, mast: 'cargo_light' },
  'chorister-pelagia': { bow: 'photophore_p0', mast: 'photophore_p1' },
  'spinner-pelagia': { bow: 'nav_bow' },
  'sower-pelagia': { bow: 'rib_vein_0', mast: 'bud' },
  'drifter-pelagia': { bow: 'nav_bow' },
  'glider-pelagia': { bow: 'nav_bow' },
  'weaver-pelagia': { bow: 'nav_bow' },
  'blight-pelagia': { bow: 'nav_bow' },
  'reed-pelagia': { bow: 'nav_bow' },
  'bower-pelagia': { bow: 'nav_bow' },
  'rootstock-pelagia': { bow: 'nav_bow' },
  'runner-pelagia': { bow: 'nav_crown' },

  'light-scout-directorate': { bow: 'photophore_dome_head' },
  'corvette-directorate': { bow: 'photophore_s0', mast: 'photophore_p0' },
  'cruiser-directorate': {
    bow: 'photophore_head',
    mast: 'dome_s0',
    port: 'light_band_p',
    starboard: 'light_band_s',
  },
  'abyssal-submersible-directorate': { bow: 'photophore_head', mast: 'photophore_s1' },
  'harvester-directorate': { bow: WORK_LAMP, mast: 'dome_bow' },
  'chorister-directorate': { bow: 'photophore_s3', mast: 'photophore_s2' },
  'precentor-directorate': { bow: 'photophore_0' },
  'dredge-directorate': {
    bow: 'gullet',
    mast: 'photophore_dorsal_4',
    port: 'photophore_p_21',
    starboard: 'photophore_s_22',
  },
  'verger-directorate': { bow: 'photophore_3' },
  'acolyte-directorate': { bow: 'photophore_s0' },
  'thurible-directorate': { bow: 'photophore_s0', mast: 'photophore_p0' },
  'lure-directorate': { bow: 'photophore_s0' },
  'succentor-directorate': { bow: 'photophore_rim_s0', mast: 'cradle_p0_sill' },
  'treble-directorate': { bow: 'photophore_p0' },

  // The Knights' Light Scout draws its three marks abaft amidships.
  'light-scout-hadron': {},
  'corvette-hadron': { bow: 'seam_fore', mast: 'seam_aft' },
  'cruiser-hadron': {
    bow: 'crystal_spine_bow',
    mast: 'mast_finial_s',
    port: 'port_2_p',
    starboard: 'port_2_s',
  },
  // One lit part, the seam down its back: a lamp throws one beam.
  'abyssal-submersible-hadron': { bow: 'core_seam' },
  'harvester-hadron': { bow: WORK_LAMP, mast: 'seam_aft' },
  'chorister-hadron': { bow: 'nav_bow', mast: 'rail_seam' },
  // Its lit parts are the horn at its stem and a stern mark: none on a flank.
  'clarion-hadron': { bow: 'emitter_core', mast: 'horn_seam_1' },
  'cantus-hadron': { bow: 'nav_bow' },
  'reciter-hadron': {
    bow: 'muzzle',
    mast: 'lance_rail',
    port: 'wing_lamp_p',
    starboard: 'wing_lamp_s',
  },
  'antiphon-hadron': { bow: 'nav_bow' },
  'herald-hadron': { bow: 'emitter_crystal' },
  'lance-hadron': { bow: 'muzzle_collar', mast: 'stern_mark' },
  'tocsin-hadron': { bow: 'muzzle_collar', mast: 'stern_mark' },
  'responsory-hadron': {
    bow: 'emitter_core',
    mast: 'array_ridge',
    port: 'nav_mark_p',
    starboard: 'nav_mark_s',
  },
  'offertory-hadron': { bow: 'nav_bow', mast: 'launch_sill_s' },
  'versicle-hadron': { bow: 'emitter_crystal' },
};

/** The beams a hull can throw, in the order a frame shares them out. */
export const HULL_LAMPS: readonly HullLamp[] = ['bow', 'mast', 'port', 'starboard'];

/**
 * A lit part that is no lamp, by a word of its name: an engine's vent, a
 * stack's throat, a drive's glow, a hopper's throat, an antenna's tip. No
 * beam starts at one, and a mast lamp is the highest lit part of its model
 * once these and the bow's are set aside. Nothing drawn reads this: the list
 * above is written by hand, and test/hullLampSeats.test.mjs holds it to this
 * rule over every committed model.
 */
export const NOT_A_LAMP = /engine|vent|stack|throat|drive|hopper|antenna/;

/**
 * The light a lit part belongs to. A Directorate hull draws one light as a rank
 * of three points (#2248; tools/hull-models/factions/directorate.mjs
 * `pointRank`): the foremost under the light's own name, the two behind it under
 * that name with `_mid` and `_aft`. A beam starts at a light and not at a point,
 * so the bow's other two are set aside with it when the mast lamp is looked for.
 * Nothing drawn reads this either.
 */
export const lightOf = (part: string): string => part.replace(/_(mid|aft)$/, '');

/** Where each named beam leaves its lamp, in a template's centred root-local frame. */
export type HullLampSeats = Readonly<Partial<Record<HullLamp, Vector3>>>;

/**
 * The way each beam leaves its lamp, in the kit's frame: bow on +x, up +y,
 * starboard +z. The bow lamp's face ahead and a flood's face outboard are
 * where each looks. The mast lamp's is its top: a second beam would look ahead
 * and up from it, a player looks down on it, and the top of a lamp is the face
 * the light audit holds open (tools/hull-models/kit.mjs `lightAudit`). A work
 * lamp's is its underside, since it looks at the floor below it.
 */
const FACES: Readonly<Record<HullLamp, Vector3>> = {
  bow: new Vector3(1, 0, 0),
  mast: new Vector3(0, 1, 0),
  port: new Vector3(0, 0, -1),
  starboard: new Vector3(0, 0, 1),
};
const UNDERSIDE = new Vector3(0, -1, 0);

/**
 * The point of `mesh` a beam leaves along `face`: where a line from outside,
 * back through the middle of the part's box, first meets it. So a 76 m light
 * line throws from the middle of its outboard face and not from an end. A
 * hoop's middle is open water and the line meets nothing: then the vertex
 * that stands furthest that way, the nearest the line of those that tie.
 */
function faceOf(mesh: Mesh, face: Vector3): Vector3 {
  const box = new Box3().setFromObject(mesh, true);
  const middle = box.getCenter(new Vector3());
  const from = middle.clone().addScaledVector(face, box.getSize(new Vector3()).length());
  const hit = new Raycaster(from, face.clone().negate()).intersectObject(mesh, false)[0];
  if (hit !== undefined) return hit.point;
  const position = mesh.geometry.getAttribute('position');
  const vertex = new Vector3();
  const best = new Vector3().copy(middle);
  let furthest = -Infinity;
  let off = Infinity;
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    const along = vertex.dot(face);
    const across = vertex.clone().sub(middle).projectOnPlane(face).lengthSq();
    if (along > furthest + 1e-4 || (along > furthest - 1e-4 && across < off)) {
      furthest = Math.max(furthest, along);
      off = across;
      best.copy(vertex);
    }
  }
  return best;
}

/**
 * Measured once on the yawed High template before its named parts are
 * merged, as a yard's fixture is (structureLamp.ts). Each seat is in centred
 * root-local coordinates: the instance's own transform scales, turns and
 * places it with the drawn lamp at every dolly. A name the file does not
 * hold, or a part that emits nothing, seats no beam.
 */
export function hullLampSeats(scene: Group, centre: Vector3, slug: string): HullLampSeats {
  const parts = HULL_LAMP_PARTS[slug];
  const seats: Partial<Record<HullLamp, Vector3>> = {};
  if (parts === undefined || DARK) return seats;
  scene.updateMatrixWorld(true);
  for (const lamp of HULL_LAMPS) {
    const name = parts[lamp];
    if (name === undefined) continue;
    const mesh = scene.getObjectByName(name);
    if (
      !(mesh instanceof Mesh) ||
      !(mesh.material instanceof MeshStandardMaterial) ||
      mesh.material.emissive.getHex() === 0
    ) {
      continue;
    }
    seats[lamp] = faceOf(mesh, name === WORK_LAMP ? UNDERSIDE : FACES[lamp]).sub(centre);
  }
  return seats;
}
