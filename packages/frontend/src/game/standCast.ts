import {
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  NormalBlending,
  ShaderMaterial,
  Sphere,
} from 'three';
import { MAX_SWAY_REACH, patchSway, type EnvTemplate } from './environmentModels.ts';
import { shareBuffers } from './rosterBatches.ts';
import {
  castSees,
  CASTER_ATTRIBUTE,
  CASTER_FRAGMENT,
  CASTER_VERTEX,
  CAST_FITTING,
  CAST_LAYER,
  CAST_THROWER,
} from './searchlightCast.ts';
import { CASTERS, type Searchlight } from './searchlights.ts';

/** Only stands in the lamp's cone are submitted: one kelp blade must not draw the forest. */
export class StandCasters {
  readonly group = new Group();
  private batches: Array<{
    parts: InstancedMesh[];
    poses: Matrix4[];
    bounds: Sphere[];
    ids: InstancedBufferAttribute;
    release: () => void;
  }> = [];
  private count = 0;
  /**
   * One material for each template that sways and one for all that stand
   * still, kept from one dressing of the ground to the next. Let go with the
   * stands, it took its program along, and where a beam lay on a prop the next
   * one linked inside the cast pass, in the frame a ground delta arrives in
   * (#2440).
   */
  private readonly materials = new Map<EnvTemplate['sway'], ShaderMaterial>();

  add(meshes: readonly InstancedMesh[], template: Pick<EnvTemplate, 'sway'>): void {
    const solids = meshes.filter(
      ({ material }) =>
        !Array.isArray(material) && !material.transparent && material.blending === NormalBlending
    );
    const first = solids[0];
    if (!first) return;
    const ids = new InstancedBufferAttribute(new Float32Array(first.count), 1);
    const material = this.materialOf(template.sway);
    const local = new Sphere();
    const parts = solids.map((mesh) => {
      const source = mesh.geometry;
      if (!source.boundingSphere) source.computeBoundingSphere();
      local.union(source.boundingSphere!);
      const shell = shareBuffers(source);
      shell.setAttribute(CASTER_ATTRIBUTE, ids);
      mesh.geometry = shell;
      const caster = new InstancedMesh(source, material, mesh.count);
      // `aim` writes the ids here. three keys a program by whether a mesh has the
      // buffer, so one that came with the first beam linked another program in that
      // beam's draw (#2456).
      caster.instanceColor = new InstancedBufferAttribute(new Float32Array(mesh.count * 3), 3);
      caster.layers.set(CAST_LAYER);
      caster.frustumCulled = false;
      caster.count = 0;
      caster.visible = false;
      this.group.add(caster);
      return caster;
    });
    local.radius += (template.sway?.uSwayAmpM.value ?? 0) * MAX_SWAY_REACH;
    const poses: Matrix4[] = [],
      bounds: Sphere[] = [];
    for (let i = 0; i < first.count; i++) {
      const pose = new Matrix4();
      first.getMatrixAt(i, pose);
      // Zero-scale fixture slots stand nothing. Negative ids leave the own fleet its whole namespace.
      if (pose.getMaxScaleOnAxis() > 0 && this.count < CASTERS) ids.setX(i, -++this.count);
      poses.push(pose);
      bounds.push(local.clone().applyMatrix4(pose));
    }
    this.batches.push({
      parts,
      poses,
      bounds,
      ids,
      release: () => {
        solids.forEach((mesh, i) => {
          const shell = mesh.geometry;
          mesh.geometry = parts[i]!.geometry;
          for (const name of Object.keys(mesh.geometry.attributes)) shell.deleteAttribute(name);
          shell.setIndex(null);
          shell.dispose();
        });
      },
    });
  }

  private materialOf(sway: EnvTemplate['sway']): ShaderMaterial {
    const kept = this.materials.get(sway);
    if (kept !== undefined) return kept;
    const material = new ShaderMaterial({
      defines: { STAND_CAST: 1 },
      // The shared fragment asks whose beam it is; a stand is never a thrower.
      uniforms: { uCastThrower: CAST_THROWER, uCastFitting: CAST_FITTING },
      vertexShader: CASTER_VERTEX,
      fragmentShader: CASTER_FRAGMENT,
      side: DoubleSide,
      toneMapped: false,
    });
    // The scene override draws rigid hulls. A stand's own distance material also bends its blades.
    material.allowOverride = false;
    if (sway) patchSway(material, sway);
    this.materials.set(sway, material);
    return material;
  }

  aim(light: Searchlight): void {
    for (const { parts, poses, bounds, ids } of this.batches) {
      let n = 0;
      for (const [i, bound] of bounds.entries()) {
        if (!ids.getX(i) || !castSees(light, bound.center, bound.radius)) continue;
        ID.setRGB(ids.getX(i), 0, 0);
        for (const mesh of parts) {
          mesh.setMatrixAt(n, poses[i]!);
          mesh.setColorAt(n, ID);
        }
        n++;
      }
      for (const mesh of parts) {
        mesh.count = n;
        mesh.visible = n > 0;
        if (!n) continue;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    }
  }

  /** Let the stands go, for the next dressing's. */
  clear(): void {
    for (const { parts, release } of this.batches) {
      release();
      for (const mesh of parts) mesh.dispose();
    }
    this.group.clear();
    this.batches = [];
    this.count = 0;
  }

  /** And their materials, with the layer. */
  dispose(): void {
    this.clear();
    for (const material of this.materials.values()) material.dispose();
    this.materials.clear();
  }
}

const ID = new Color();
