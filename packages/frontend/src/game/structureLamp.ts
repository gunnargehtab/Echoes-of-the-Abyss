import { DARK } from './lampInk.ts';
import { Box3, Mesh, MeshStandardMaterial, Raycaster, Vector3, type Group } from 'three';
import { Faction, StructureKind } from '@echoes/shared';

/** The actual emissive mesh, not a station inferred from a building's box.
 * A port, a crown or a warning beacon is not a projector by default. */
const FIXTURES: Partial<Record<StructureKind, string | Record<Faction, string>>> = {
  [StructureKind.Bastion]: {
    [Faction.Bathyarch]: 'perimeter_lamp_1',
    [Faction.Pelagia]: 'docking_mouth_main',
    [Faction.Directorate]: 'dock_main_mouth',
    [Faction.Hadron]: 'dock_starboard_mouth',
  },
  [StructureKind.Foundry]: {
    [Faction.Bathyarch]: 'crane_fwd_floodpatch',
    [Faction.Pelagia]: 'launch_glow',
    [Faction.Directorate]: 'launch_glow',
    [Faction.Hadron]: 'gate_threshold',
  },
  [StructureKind.Refinery]: {
    [Faction.Bathyarch]: 'flood_apron_a_bank',
    [Faction.Pelagia]: 'flood_lamp_0',
    [Faction.Directorate]: 'lure_lamp_0',
    [Faction.Hadron]: 'flood_lamp_r',
  },
  [StructureKind.Slipway]: 'gantry_worklight_2',
  [StructureKind.VentTap]: 'wellhead_flood_0',
};

/** Measured once on the yawed High template before its named parts are merged.
 * Return the outboard lip in centred root-local coordinates; the instance's
 * own transform will scale and place it with the drawn fixture at every dolly. */
export function structureLamp(
  scene: Group,
  centre: Vector3,
  kind: StructureKind,
  faction: Faction
): Vector3 | null {
  const fixture = FIXTURES[kind];
  if (!fixture || DARK) return null;
  const mesh = scene.getObjectByName(typeof fixture === 'string' ? fixture : fixture[faction]);
  if (
    !(mesh instanceof Mesh) ||
    !(mesh.material instanceof MeshStandardMaterial) ||
    mesh.material.emissive.getHex() === 0
  ) {
    return null;
  }
  const box = new Box3().setFromObject(mesh, true);
  const middle = box.getCenter(new Vector3());
  const outward = middle.clone().sub(centre).setY(0);
  if (outward.lengthSq() === 0) return null;
  // From outside back through the middle: a 60 m gantry strip throws from
  // the middle of its face, not from a corner of the strip's world box.
  middle.addScaledVector(outward.normalize(), box.getSize(new Vector3()).length());
  const lip = new Raycaster(middle, outward.negate()).intersectObject(mesh, false)[0];
  return lip?.point.sub(centre) ?? null;
}
