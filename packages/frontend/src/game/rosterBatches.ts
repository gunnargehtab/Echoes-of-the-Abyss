/**
 * Own models drawn instanced — docs/graphics-standards.md gate 6, "The berth
 * ceiling" (#1027, #1079).
 *
 * A commander may hold forty berths, and `mergeByMaterial` leaves a model one
 * mesh per material, so a force drawn entity by entity spent a call per
 * material per hull: forty six-material Beacons were 240 calls of the 150 a
 * frame had then. That cost was the CPU's, not the GPU's (gate 6 has the
 * readings), so every own entity of one template — kind, navy, look and
 * palette — draws here as one `InstancedMesh` per material, however many of it
 * there are.
 *
 * An entity keeps its own `RosterModelInstance`. Its root is a transform the
 * view moves and this class reads, and its meshes, never drawn, stay where the
 * lamp halo, the lamp reading and the Dream Loop look for its lamps. What it no
 * longer owns is a lamp material: gate 3 still dims each hull's lamps by its
 * own live SIG, as the `instanceGlow` attribute (modelLighting.ts), and the
 * paint they light by the same one (#2309). The High
 * quality's cladding carries one more, its instance's id among the casters:
 * a searchlight's lamp draws that cladding into its shadow's map
 * (searchlightCast.ts, #1928), and a model knows its own shadow by the id.
 *
 * A lost hull's model is drawn two seconds more (#2259, hullWreck.ts): its
 * instance moves to its template's wreck batch, whose materials are copies that
 * discard by a hash, and how much of each instance is left is one more attribute.
 * Under High a kind's wreck batch stands by, empty and undrawn, from the kind's first
 * model, so its programs link with the kind's and never in the frame of a loss.
 *
 * A batch's bounds are recomputed after any of its slots moves, so a kind with
 * nothing on screen is still culled whole. The props and the ordnance turn
 * culling off instead (environmentLayer.ts, ordnanceLayer.ts); their instances
 * never move or are spent in seconds, and a hull's bounds are cheap to keep.
 */
import {
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
} from 'three';
import { WORLD_LAYER } from './highFrame.ts';
import { LEFT_ATTRIBUTE, thinAway } from './hullWreck.ts';
import { LAMP_ORDER, markLamp } from './lampHaloPass.ts';
import { readsInstanceGlow } from './modelLighting.ts';
import type { RosterModelInstance, Template } from './rosterModels.ts';
import { CAST_LAYER, CASTER_ATTRIBUTE } from './searchlightCast.ts';
import { CASTERS, NO_CASTER } from './searchlights.ts';

/** Slots a batch starts with; it doubles when a kind outgrows them. */
const FIRST_CAPACITY = 4;

const MATRIX = new Matrix4();

/** One template mesh, drawn for every instance of the batch. */
interface Part {
  readonly mesh: InstancedMesh;
  /** The slots it draws from, which it shares with every part at its transform. */
  readonly frame: Frame;
  /** Whether it draws a lamp. */
  readonly lit: boolean;
  /** Whether it is cladding the High world pass draws (`Template.world`). */
  readonly world: boolean;
  /** Whether its geometry is this batch's own shell over the template's buffers. */
  readonly shell: boolean;
}

/**
 * Every instance's matrix for the parts at one transform under the model's
 * root. `mergeByMaterial` leaves its merged parts at one transform, so a batch
 * usually holds a single frame however many materials it draws.
 */
interface Frame {
  /** The parts' transform under their model's root, the same for every instance. */
  readonly local: Matrix4;
  readonly matrices: InstancedBufferAttribute;
}

/** What `markLamps` marks in the canvas stencil (lampHaloPass.ts `markLamp`). */
export type LampMark = 'all' | 'none' | RosterModelInstance;

/**
 * Every instance of one template, one `InstancedMesh` a part. A solo batch
 * holds one instance with lamp materials of its own, so it can be marked
 * while its siblings are not (`RosterBatches.markLamps`).
 */
class Batch {
  readonly instances: RosterModelInstance[] = [];
  /** The materials this batch draws its lamps with, which the stencil marks. */
  readonly lamps: readonly MeshStandardMaterial[];
  private parts: Part[] = [];
  private frames: Frame[] = [];
  /** Each instance's gate-3 factor, which every lamp part reads, and paint; null without either. */
  private glow: InstancedBufferAttribute | null = null;
  /**
   * Each instance's id among the casters, which every part with the High
   * quality's cladding reads (`CASTER_ATTRIBUTE`); null on Low's template,
   * which has none.
   */
  private casters: InstancedBufferAttribute | null = null;
  /** How much of each instance is left, which every part of a wreck batch reads; null on any other. */
  private left: InstancedBufferAttribute | null = null;
  private capacity = FIRST_CAPACITY;
  private readonly materials: Map<Material, Material>;
  /** A wreck batch's cladding: copies of the template's, which thin away as its lamps do. */
  private readonly clad = new Map<Material, Material>();

  constructor(
    readonly template: Template,
    private readonly group: Group,
    readonly solo: boolean,
    private worldPass: boolean,
    readonly wreck = false
  ) {
    this.materials = new Map(
      template.emissives.map(({ material }) => [
        material,
        solo || wreck ? copy(material) : material,
      ])
    );
    this.lamps = [...this.materials.values()] as MeshStandardMaterial[];
    if (wreck) {
      template.root.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const source = child.material as Material | Material[];
        for (const material of Array.isArray(source) ? source : [source]) {
          if (this.materials.has(material) || this.clad.has(material)) continue;
          this.clad.set(material, copy(material));
        }
      });
      for (const material of [...this.clad.values(), ...this.lamps]) thinAway(material);
    }
    this.build();
  }

  add(instance: RosterModelInstance): number {
    if (this.instances.length === this.capacity) {
      this.capacity *= 2;
      this.build();
    }
    this.instances.push(instance);
    this.setCount();
    return this.instances.length - 1;
  }

  /**
   * Take an instance out: the last one moves into its slot, so the drawn range
   * stays dense. Returns the instance that moved, if one did.
   */
  remove(index: number): RosterModelInstance | null {
    const last = this.instances.pop()!;
    let moved: RosterModelInstance | null = null;
    if (index < this.instances.length) {
      this.instances[index] = last;
      this.write(index);
      moved = last;
    }
    this.setCount();
    return moved;
  }

  /**
   * Write one slot from its instance's root and glow, uploading only what
   * changed. The view places every own hull every frame, and on the named GPU
   * the uploads are canvas-pass time (#1114): a whole buffer a part a hull,
   * every frame, read 0.13–0.20 ms over the per-entity frame at gate 6's close
   * camera. So a slot that holds its value is not written, a written one sends
   * its own bytes, and the parts at one transform share a buffer, so a hull
   * that moves is usually one upload a frame, not one a material.
   */
  write(index: number): void {
    const instance = this.instances[index]!;
    // The root has no parent, so this also brings its meshes' world matrices
    // up to date for the halo and the lamp reading, which read them after.
    instance.root.updateMatrixWorld(true);
    for (const frame of this.frames) {
      MATRIX.multiplyMatrices(instance.root.matrixWorld, frame.local);
      const { matrices } = frame;
      if (holds(matrices.array, index * 16, MATRIX.elements)) continue;
      MATRIX.toArray(matrices.array, index * 16);
      matrices.addUpdateRange(index * 16, 16);
      matrices.needsUpdate = true;
      for (const part of this.parts) if (part.frame === frame) part.mesh.boundingSphere = null;
    }
    const glow = this.glow;
    if (glow !== null && glow.getX(index) !== Math.fround(instance.glow)) {
      glow.setX(index, instance.glow);
      glow.addUpdateRange(index, 1);
      glow.needsUpdate = true;
    }
    const casters = this.casters;
    if (casters !== null && casters.getX(index) !== instance.caster) {
      casters.setX(index, instance.caster);
      casters.addUpdateRange(index, 1);
      casters.needsUpdate = true;
    }
    const left = this.left;
    if (left !== null && left.getX(index) !== Math.fround(instance.left)) {
      left.setX(index, instance.left);
      left.addUpdateRange(index, 1);
      left.needsUpdate = true;
    }
  }

  /** Whether a frame with a world pass draws this batch (`RosterBatches.setWorldPass`). */
  setWorldPass(on: boolean): void {
    this.worldPass = on;
    for (const { mesh, world } of this.parts) layer(mesh, world && on);
  }

  /**
   * Whether a lamp's pass draws this batch (`RosterBatches.casting`): its
   * cladding stays on the casters' layer when `sees` finds one of its
   * instances, and leaves it otherwise. A batch is drawn whole or not at all.
   */
  casting(sees: ((instance: RosterModelInstance) => boolean) | null): void {
    const on = sees === null || this.instances.some(sees);
    for (const { mesh, world } of this.parts) {
      if (!world || !this.worldPass) continue;
      if (on) mesh.layers.enable(CAST_LAYER);
      else mesh.layers.disable(CAST_LAYER);
    }
  }

  /** The gate-3 factor a slot's lamps draw at, or null without a lamp. */
  glowAt(index: number): number | null {
    return this.glow === null ? null : this.glow.getX(index);
  }

  dispose(): void {
    this.clear();
    // A shared batch's lamps are the template's and outlive it: they leave
    // unmarked, so a kind built again with the halo off writes no stencil.
    for (const lamp of this.lamps) markLamp(lamp, false);
    if (this.solo || this.wreck) for (const lamp of this.lamps) lamp.dispose();
    for (const material of this.clad.values()) material.dispose();
  }

  /** (Re)build every part at the current capacity, and write what it holds. */
  private build(): void {
    this.clear();
    const root = this.template.root;
    root.updateMatrixWorld(true);
    root.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const source = child.material as Material | Material[];
      const materials = Array.isArray(source) ? source : [source];
      const drawn = materials.map((m) => this.materials.get(m) ?? this.clad.get(m) ?? m);
      const lit = materials.some((m) => this.materials.has(m));
      // The paint its lamps light reads their factor too, off the one buffer (#2309).
      const glows = lit || materials.some(readsInstanceGlow);
      let geometry = child.geometry as BufferGeometry;
      // Cladding the world's light is patched into, wherever it draws: a part
      // that mixes it with a lamp stays on the canvas and still runs the patch.
      const clad = materials.some((m) => this.template.world.has(m));
      // The template's buffers, shared, and this batch's own beside them.
      const shell = glows || clad || this.wreck;
      if (shell) geometry = shareBuffers(geometry);
      if (this.wreck) {
        if (this.left === null) {
          this.left = new InstancedBufferAttribute(new Float32Array(this.capacity).fill(1), 1);
          this.left.setUsage(DynamicDrawUsage);
        }
        geometry.setAttribute(LEFT_ATTRIBUTE, this.left);
      }
      if (clad) {
        if (this.casters === null) {
          this.casters = new InstancedBufferAttribute(
            new Float32Array(this.capacity).fill(NO_CASTER),
            1
          );
          this.casters.setUsage(DynamicDrawUsage);
        }
        geometry.setAttribute(CASTER_ATTRIBUTE, this.casters);
      }
      if (glows) {
        if (this.glow === null) {
          this.glow = new InstancedBufferAttribute(new Float32Array(this.capacity).fill(1), 1);
          this.glow.setUsage(DynamicDrawUsage);
        }
        geometry.setAttribute('instanceGlow', this.glow);
      }
      const mesh = new InstancedMesh(
        geometry,
        Array.isArray(source) ? drawn : drawn[0]!,
        this.capacity
      );
      const frame = this.frameAt(localMatrix(root, child));
      mesh.instanceMatrix = frame.matrices;
      mesh.name = `own_${child.name || 'part'}_${this.parts.length}`;
      // The High quality's template names the cladding its world pass draws
      // (rosterModels.ts `Template.world`): those parts leave the canvas for
      // that pass, and a lamp never does (highFrame.ts; gate 3). Low's names
      // none, so every part of it stays where it was.
      const world = !lit && materials.every((m) => this.template.world.has(m));
      layer(mesh, world && this.worldPass);
      // An opaque lamp draws after everything opaque that could hide it. A part
      // is all lamp or all cladding, since a glTF primitive has one material. A
      // blended lamp, a spore haze or a heat shimmer, already draws after
      // everything opaque, and keeps its place among the blended.
      if (lit && !materials.some((m) => m.transparent)) mesh.renderOrder = LAMP_ORDER;
      this.parts.push({ mesh, frame, lit, world, shell });
      this.group.add(mesh);
    });
    for (let i = 0; i < this.instances.length; i++) this.write(i);
    // New buffers go up whole on their first draw, so these writes need no
    // ranges of their own; left, they would ride along with the next upload.
    for (const { matrices } of this.frames) matrices.clearUpdateRanges();
    this.glow?.clearUpdateRanges();
    this.casters?.clearUpdateRanges();
    this.left?.clearUpdateRanges();
    this.setCount();
  }

  /** The frame for parts at `local`, made the first time a part needs it. */
  private frameAt(local: Matrix4): Frame {
    let frame = this.frames.find((f) => f.local.equals(local));
    if (frame === undefined) {
      const matrices = new InstancedBufferAttribute(new Float32Array(this.capacity * 16), 16);
      matrices.setUsage(DynamicDrawUsage);
      frame = { local, matrices };
      this.frames.push(frame);
    }
    return frame;
  }

  private setCount(): void {
    const count = this.instances.length;
    for (const { mesh } of this.parts) {
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.boundingSphere = null;
    }
  }

  private clear(): void {
    for (const { mesh, shell } of this.parts) {
      this.group.remove(mesh);
      mesh.dispose();
      if (shell) {
        // Only the glow, the casters' ids and what is left of a wreck are this
        // batch's: let go of the shared buffers first, or disposing the
        // geometry would delete them under the template.
        const geometry = mesh.geometry;
        for (const name of Object.keys(geometry.attributes)) {
          if (name !== 'instanceGlow' && name !== CASTER_ATTRIBUTE && name !== LEFT_ATTRIBUTE) {
            geometry.deleteAttribute(name);
          }
        }
        geometry.setIndex(null);
        geometry.dispose();
      }
    }
    this.parts = [];
    this.frames = [];
    this.glow = null;
    this.casters = null;
    this.left = null;
  }
}

/**
 * A material of a batch's own. It takes the template's shader hooks by reference, since
 * clone() drops them and they are pure string patches of the program.
 */
function copy<M extends Material>(material: M): M {
  const own = material.clone();
  own.onBeforeCompile = material.onBeforeCompile;
  own.customProgramCacheKey = material.customProgramCacheKey;
  return own;
}

/**
 * A part's layers: the world pass's, or the canvas's. What the world pass
 * draws of an own model is what a searchlight's lamp draws into its shadow's
 * map, so that cladding is on the casters' layer too (searchlightCast.ts).
 */
function layer(mesh: InstancedMesh, world: boolean): void {
  mesh.layers.set(world ? WORLD_LAYER : 0);
  if (world) mesh.layers.enable(CAST_LAYER);
}

/** Whether `array` holds `matrix` at `offset`, compared as the buffer stores it. */
function holds(array: ArrayLike<number>, offset: number, matrix: ArrayLike<number>): boolean {
  for (let i = 0; i < 16; i++) if (array[offset + i] !== Math.fround(matrix[i]!)) return false;
  return true;
}

/** A geometry over another's index and attributes, for one more attribute. */
export function shareBuffers(source: BufferGeometry): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setIndex(source.index);
  for (const [name, attribute] of Object.entries(source.attributes)) {
    geometry.setAttribute(name, attribute);
  }
  for (const { start, count, materialIndex } of source.groups) {
    geometry.addGroup(start, count, materialIndex);
  }
  geometry.boundingSphere = source.boundingSphere?.clone() ?? null;
  geometry.boundingBox = source.boundingBox?.clone() ?? null;
  return geometry;
}

/** A mesh's transform under `root`, root's own excluded. */
function localMatrix(root: Object3D, mesh: Object3D): Matrix4 {
  const local = mesh.matrix.clone();
  for (let node = mesh.parent; node !== null && node !== root; node = node.parent) {
    local.premultiply(node.matrix);
  }
  return local;
}

/**
 * The view's own models, batched by template. The view attaches an instance
 * when its model is ready, places it whenever it moves its root or its glow,
 * and detaches it when the entity goes.
 */
export class RosterBatches {
  /** Added to the scene once by the view. */
  readonly group = new Group();
  private readonly shared = new Map<Template, Batch>();
  private readonly slots = new Map<RosterModelInstance, { batch: Batch; index: number }>();
  private solo: Batch | null = null;
  /** Every lost model still drawn, one batch a template (`wreck`). */
  private readonly wrecks = new Map<Template, Batch>();
  private worldPass = true;
  /** The ids in use among the casters, and where the next is looked for. */
  private readonly named = new Set<number>();
  private nextCaster = 1;

  /**
   * Whether the frame has a world pass to draw a High template's cladding in.
   * A view that leaves High says no: a model keeps the template it has until
   * the other is built (PerspectiveView `syncEntity`), and for those frames
   * its cladding draws on the canvas with the rest of it, not nowhere.
   */
  setWorldPass(on: boolean): void {
    this.worldPass = on;
    for (const batch of this.batches()) batch.setWorldPass(on);
    // Wrecks are High's: each kind already drawn gets its batch as High comes on, in the
    // same hold that links High's other programs, and an empty one goes as High leaves.
    for (const template of this.shared.keys()) {
      if (this.wrecksAhead(template)) this.wreckBatch(template);
    }
    if (on) return;
    for (const [template, batch] of this.wrecks) {
      if (batch.instances.length > 0) continue;
      batch.dispose();
      this.wrecks.delete(template);
    }
  }

  attach(instance: RosterModelInstance): void {
    if (this.slots.has(instance)) return;
    this.name(instance);
    let batch = this.shared.get(instance.template);
    if (batch === undefined) {
      batch = new Batch(instance.template, this.group, false, this.worldPass);
      this.shared.set(instance.template, batch);
      // Its wreck batch stands by, empty and undrawn, from the kind's first model on:
      // the view links a new kind's programs off the frame (`precompile`, #1495), and a
      // wreck's are its own. Built at the loss, they linked inside the frame that drew
      // it, about 200 ms each time.
      if (this.wrecksAhead(instance.template)) this.wreckBatch(instance.template);
    }
    this.slots.set(instance, { batch, index: batch.add(instance) });
    this.place(instance);
  }

  detach(instance: RosterModelInstance): void {
    if (!this.slots.has(instance)) return;
    const { template } = instance;
    this.leave(instance);
    this.named.delete(instance.caster);
    instance.caster = NO_CASTER;
    // A kind with nothing left, living or lost, keeps no meshes and no materials.
    const wrecks = this.wrecks.get(template);
    if (wrecks !== undefined && wrecks.instances.length === 0 && !this.shared.has(template)) {
      wrecks.dispose();
      this.wrecks.delete(template);
    }
  }

  /**
   * Draw an attached instance as a wreck from here on (#2259): from its template's wreck
   * batch, whose materials discard what `instance.left` says is gone. It keeps its id
   * among the casters, so a beam still falls on it and not through it, and `detach`
   * lets it go as it does any other.
   */
  wreck(instance: RosterModelInstance): void {
    const slot = this.slots.get(instance);
    if (slot === undefined || slot.batch.wreck) return;
    this.leave(instance);
    const batch = this.wreckBatch(instance.template);
    this.slots.set(instance, { batch, index: batch.add(instance) });
    this.place(instance);
  }

  /**
   * Whether a template's wreck batch is built before any loss: under High, where a wreck
   * is drawn (#2259), for a template High built, which is an own model's. A contact keeps
   * Low's template there and is never a wreck, so its kind links nothing more.
   */
  private wrecksAhead(template: Template): boolean {
    return this.worldPass && template.world.size > 0;
  }

  /** A template's wreck batch, made the first time it is asked for and kept while the kind is. */
  private wreckBatch(template: Template): Batch {
    let batch = this.wrecks.get(template);
    if (batch === undefined) {
      batch = new Batch(template, this.group, false, this.worldPass, true);
      this.wrecks.set(template, batch);
    }
    return batch;
  }

  /** Write an instance's slot from its root, its glow and what is left of it, after any changed. */
  place(instance: RosterModelInstance): void {
    const slot = this.slots.get(instance);
    if (slot !== undefined) slot.batch.write(slot.index);
  }

  /**
   * Leave on the casters' layer the batches a searchlight's lamp can see:
   * those with an instance `sees` accepts. `null` puts every batch's cladding
   * back, which is how they stand between frames. A lamp draws a kind whole
   * or not at all, so a pass costs no triangle of a kind that stands wholly
   * out of its cone (searchlightCast.ts `castSees`).
   */
  casting(sees: ((instance: RosterModelInstance) => boolean) | null): void {
    for (const batch of this.batches()) batch.casting(sees);
  }

  /**
   * The gate-3 factor an instance's lamps are drawn at: what its slot holds,
   * which is its `glow` as of the last `place`. Null when it is not attached
   * or has no lamp. The lamp reading reports this, not the instance's own.
   */
  glowAt(instance: RosterModelInstance): number | null {
    const slot = this.slots.get(instance);
    return slot === undefined ? null : slot.batch.glowAt(slot.index);
  }

  /**
   * Mark lamps in the canvas stencil while the halo is on (lampHaloPass.ts):
   * every batch's, none, or one instance's alone. That one draws from a solo
   * batch with lamp materials of its own, so the same-kind siblings sharing
   * its batch stay unmarked (`__perspectiveHaloOnly`, development only).
   */
  markLamps(mark: LampMark): void {
    const alone = typeof mark === 'object' && this.slots.has(mark) ? mark : null;
    this.isolate(alone);
    for (const batch of this.batches()) {
      const on = mark === 'all' || (alone !== null && batch.solo);
      for (const lamp of batch.lamps) markLamp(lamp, on);
    }
  }

  /** Instances attached, and the meshes that draw them (gate 6's probe). */
  stats(): { instances: number; meshes: number } {
    let meshes = 0;
    for (const child of this.group.children) if (child.visible) meshes++;
    return { instances: this.slots.size, meshes };
  }

  dispose(): void {
    for (const batch of this.batches()) batch.dispose();
    this.shared.clear();
    this.wrecks.clear();
    for (const instance of this.slots.keys()) instance.caster = NO_CASTER;
    this.slots.clear();
    this.named.clear();
    this.solo = null;
  }

  /**
   * Give an instance an id no other attached instance holds: a whole number
   * a half-float keeps, so `CASTERS` of them at most. Past that an instance
   * goes unnamed and carries `NO_CASTER`, the id a point on no model reads
   * with: every named model still shadows it, and its own shadow falls on
   * nothing that reads with that id, the ground and the water among them.
   */
  private name(instance: RosterModelInstance): void {
    if (instance.caster !== NO_CASTER) return;
    for (let tried = 0; tried < CASTERS; tried++) {
      const id = this.nextCaster;
      this.nextCaster = (id % CASTERS) + 1;
      if (this.named.has(id)) continue;
      this.named.add(id);
      instance.caster = id;
      return;
    }
  }

  private *batches(): Generator<Batch> {
    yield* this.shared.values();
    yield* this.wrecks.values();
    if (this.solo !== null) yield this.solo;
  }

  /** Take an instance out of the batch that draws it, and let an emptied batch go. */
  private leave(instance: RosterModelInstance): void {
    const slot = this.slots.get(instance)!;
    this.slots.delete(instance);
    const moved = slot.batch.remove(slot.index);
    if (moved !== null) this.slots.get(moved)!.index = slot.index;
    // A wreck batch outlives its last wreck: its materials are copies, and a program goes
    // with the last material that uses it, so one let go here is linked again at the next
    // loss of the kind. `detach` lets it go with the kind.
    if (slot.batch.instances.length > 0 || slot.batch.wreck) return;
    // An empty batch is let go: a kind with nothing left keeps no meshes.
    slot.batch.dispose();
    if (slot.batch === this.solo) this.solo = null;
    else this.shared.delete(slot.batch.template);
  }

  /** Draw one instance from a solo batch, or none; the rest from their own. */
  private isolate(instance: RosterModelInstance | null): void {
    const current = this.solo?.instances[0] ?? null;
    // A wreck stays in its batch: it has two seconds left, and its lamps are going out.
    if (instance !== null && this.slots.get(instance)?.batch.wreck === true) instance = null;
    if (current === instance) return;
    if (current !== null) {
      this.detach(current);
      this.attach(current);
    }
    if (instance === null) return;
    this.detach(instance);
    this.name(instance);
    this.solo = new Batch(instance.template, this.group, true, this.worldPass);
    this.slots.set(instance, { batch: this.solo, index: this.solo.add(instance) });
    this.place(instance);
  }
}
