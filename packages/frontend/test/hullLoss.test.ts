/**
 * The path from the server's `Lost` to what the conn view shows (#2259,
 * docs/art-direction.md "UI FX"), on the real view.
 *
 * What it must hold: at High a lost hull or building whose model is drawn becomes one
 * wreck, from where it was, and is gone 2.2 s later; no hit's spray is thrown for it; a
 * flat sprite has nothing to keep and leaves; Low draws nothing for a loss, by the owner's
 * call; only the server's word starts any of it; and a wreck's programs are asked for with
 * its kind's first model, so a loss asks for none.
 *
 * The runner's model manifest is empty, so a committed model is handed to its handle as
 * the loader would hand it (collarAnchor.test.ts). The wreck's shape in time and the batch
 * that draws it are hullWreck.test.mjs's.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';
import type { Material, Mesh, PerspectiveCamera } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Biome,
  type EchoSnapshot,
  Faction,
  FOLLOW_FLOOR,
  SelfEventKind,
  StructureKind,
  UnitKind,
} from '@echoes/shared';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import { HIT_LIFE_MS } from '../src/game/hullHit.ts';
import { LEFT_ATTRIBUTE, WRECK_LIFE_MS } from '../src/game/hullWreck.ts';
import { ACTIVE_PALETTE } from '../src/game/palette.ts';
import { onTriangles, type HeightGrid } from '../src/game/perspectiveTerrain.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import type { RosterBatches } from '../src/game/rosterBatches.ts';
import {
  buildTemplate,
  instantiate,
  slugFor,
  type RosterModelInstance,
  type RosterModelKey,
} from '../src/game/rosterModels.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';
import { cannedSnapshot, cannedTerrain, CELL_M, COLS } from './support/cannedMatch.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const CAISSON: RosterModelKey = { unit: UnitKind.Caisson, faction: Faction.Bathyarch };
const FOUNDRY: RosterModelKey = { structure: StructureKind.Foundry, faction: Faction.Bathyarch };

interface Probe {
  hits: number;
  hitParticles: number;
  wrecks: number;
  lossAt: { x: number; z: number; depthM: number } | null;
  graphicsQuality: { drawn: 'low' | 'high' };
}

interface Handle {
  model: RosterModelInstance | null;
  modelKey: string;
}

/** The view's own parts a test reaches past its public face for, as the loader does. */
interface Inside {
  unitHandles: Map<number, Handle>;
  structureHandles: Map<number, Handle>;
  models: RosterBatches;
  /** Set by the view when a model joins the scene: its programs are asked for (#1495). */
  sceneGrew: boolean;
  camera: PerspectiveCamera;
}

async function template(key: RosterModelKey, high: boolean) {
  const bytes = readFileSync(new URL(`${slugFor(key)}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const raw = (await new GLTFLoader().parseAsync(buffer, '')).scene;
  return buildTemplate(raw, key, 'standard', ACTIVE_PALETTE, high);
}

async function model(key: RosterModelKey, high: boolean): Promise<RosterModelInstance> {
  return instantiate(await template(key, high));
}

describe('the conn view on a Lost', () => {
  const realNow = performance.now;
  const views: PerspectiveView[] = [];
  let clock = 1000;
  afterEach(() => {
    performance.now = realNow;
    for (const view of views.splice(0)) view.destroy();
  });

  const probe = () =>
    (
      globalThis as unknown as { window: { __perspectiveProbe: () => Probe } }
    ).window.__perspectiveProbe();

  let gl = new HeadlessWebGLRenderer();
  const boot = (quality: 'low' | 'high', parallelLinks = false) => {
    clock = 1000;
    performance.now = () => clock;
    gl = new HeadlessWebGLRenderer();
    if (parallelLinks) gl.extensionNames.add('KHR_parallel_shader_compile');
    const view = new PerspectiveView();
    views.push(view);
    view.mount(
      createHost(1280, 720) as unknown as HTMLElement,
      () => gl.asRenderer(),
      gl.environment
    );
    view.setGraphicsQuality(quality);
    view.setTerrain(cannedTerrain());
    view.setIdentity(0, Faction.Bathyarch);
    view.setActive(true);
    view.applySnapshot({ ...cannedSnapshot(300), selfEvents: [] });
    pumpAnimationFrames();
    assert.equal(probe().graphicsQuality.drawn, quality);
    return view;
  };

  /** Hand an entity its model as the loader would, and stand it. */
  const stand = (
    view: PerspectiveView,
    handle: Handle,
    instance: RosterModelInstance,
    snapshot: EchoSnapshot = { ...cannedSnapshot(300), selfEvents: [] }
  ) => {
    handle.model = instance;
    handle.modelKey = 'test';
    (view as unknown as Inside).models.attach(instance);
    (view as unknown as Inside).sceneGrew = true;
    view.applySnapshot(snapshot);
    pumpAnimationFrames();
  };

  /** The snapshot after a hull is gone, with or without the server's word for it. */
  const withoutUnit = (tick: number, said: boolean) => {
    const before = cannedSnapshot(tick);
    const gone = before.units[0]!;
    return {
      gone,
      snapshot: {
        ...before,
        units: before.units.slice(1),
        selfEvents: said
          ? [
              {
                kind: SelfEventKind.Lost,
                unitId: gone.id,
                loss: { kind: gone.kind, x: gone.x, y: gone.y },
              },
            ]
          : [],
      },
    };
  };

  /** Parts of a wreck batch that hold an instance, which is what is drawn of a wreck. */
  const wreckParts = (view: PerspectiveView) =>
    (view as unknown as Inside).models.group.children.filter(
      (part) => part.visible && (part as Mesh).geometry.hasAttribute(LEFT_ATTRIBUTE)
    ).length;

  it('keeps a lost hull’s model as one wreck at High, from where it was, for 2.2 s', async () => {
    const view = boot('high');
    const { gone, snapshot } = withoutUnit(301, true);
    const instance = await model(CAISSON, true);
    stand(view, (view as unknown as Inside).unitHandles.get(gone.id)!, instance);
    assert.equal(wreckParts(view), 0, 'a living hull is no wreck');
    const drawnAt = instance.root.position.clone();

    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 1);
    assert.ok(wreckParts(view) > 0, 'drawn from its kind’s wreck batch');
    assert.equal(probe().hits, 0, 'no hit’s spray: the hull going dark is what was picked');
    assert.ok(probe().hitParticles > 0, 'its trail of bubbles');
    // A sixtieth of a second in, it has barely left where the view last drew it.
    assert.ok(instance.root.position.distanceTo(drawnAt) < 5, 'from where it was drawn');
    const at = probe().lossAt;
    assert.ok(at !== null);
    assert.ok(Math.hypot(at.x - gone.x, at.z - gone.y) < 60, 'which is where the hull was');
    assert.ok(Math.abs(at.depthM - gone.depth) < 30, 'at its depth');
    assert.equal(instance.left, 1, 'whole at first');

    clock += WRECK_LIFE_MS / 2;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 1);
    assert.ok(instance.left < 1, 'thinning');
    assert.ok(instance.root.position.y < drawnAt.y, 'and sinking');

    clock += WRECK_LIFE_MS / 2;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 0);
    assert.equal(wreckParts(view), 0, 'nothing of it is drawn');
    clock += HIT_LIFE_MS;
    pumpAnimationFrames();
    assert.equal(probe().hitParticles, 0);
  });

  it('sinks a hull lost at the foot of a worn cliff no lower than the ground drawn there', async () => {
    // The smooth ground a worn cliff is of stands metres off its mesh, which is what is drawn
    // and what a living hull is held over (#2453).
    const view = boot('high');
    view.setMap('ventfront-divide');
    const floor = cannedTerrain().floor.map((_, i) => (i % COLS < 8 ? 700 : 2600));
    view.setTerrain({
      ...cannedTerrain(),
      floor,
      ceiling: floor.map(() => 0),
      biomes: floor.map(() => Biome.OpenWater),
    });
    const canned = cannedSnapshot(300);
    const units = Array.from({ length: 40 }, (_, i) => ({
      ...canned.units[0]!,
      id: 200 + i,
      x: 8 * CELL_M + 5 + 10 * (i % 10),
      y: 300 + 85 * i,
      depth: 2600 - FOLLOW_FLOOR.CLEARANCE_M,
    }));
    const alive = { ...canned, structures: [], ordnance: [], contacts: [], units, selfEvents: [] };
    view.applySnapshot(alive);
    const inside = view as unknown as Inside & { terrainGrid: HeightGrid };
    const kind = await template(CAISSON, true);
    const instances = units.map(({ id }) => {
      const instance = instantiate(kind);
      stand(view, inside.unitHandles.get(id)!, instance, alive);
      return instance;
    });
    view.applySnapshot({
      ...alive,
      tick: 301,
      units: [],
      selfEvents: units.map(({ id, kind, x, y }) => ({
        kind: SelfEventKind.Lost,
        unitId: id,
        loss: { kind, x, y },
      })),
    });
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, units.length);
    clock += WRECK_LIFE_MS / 2;
    pumpAnimationFrames();
    const { terrainGrid } = inside;
    for (const { root } of instances) {
      const { x, y, z } = root.position;
      const over = y - onTriangles(terrainGrid, terrainGrid.y, x, z);
      assert.ok(over > 0, `${over.toFixed(1)} m over the ground at ${x.toFixed(0)}, ${z}`);
    }
  });

  it('asks for a wreck’s programs with its kind’s first model, and for none at the loss', async () => {
    const view = boot('high', true);
    gl.finishLinking();
    pumpAnimationFrames();
    const { gone, snapshot } = withoutUnit(301, true);
    const asked = gl.compiles.length;
    const cameraLayers = (view as unknown as Inside).camera.layers.mask;
    // The boot asked once already: a mask left on the world layer would only match itself below.
    assert.equal(cameraLayers, 1, 'the camera’s own layer, after the boot’s ask');
    stand(view, (view as unknown as Inside).unitHandles.get(gone.id)!, await model(CAISSON, true));
    assert.ok(gl.compiles.length > asked, 'the model’s arrival asks');
    // The world pass's own are asked for on the layer it draws: a program is keyed by the
    // lights its camera's layers see, and asked for with the canvas's work lights counted
    // it is one nothing draws, so the wreck's cladding linked in the loss's frame.
    const asks = gl.compileAsks.slice(asked);
    const world = asks.filter((ask) => ask.target);
    assert.ok(world.length > 0, 'High asks for its target’s programs');
    for (const ask of world) assert.equal(ask.layers, 1 << WORLD_LAYER);
    const canvas = asks.filter((ask) => !ask.target);
    assert.ok(canvas.length > 0);
    for (const ask of canvas) assert.equal(ask.layers, cameraLayers, 'the canvas’s as it draws');
    assert.equal((view as unknown as Inside).camera.layers.mask, cameraLayers, 'and put back');
    // Every material a wreck of the kind will draw with is in that ask, undrawn as it is.
    const thinning = (view as unknown as Inside).models.group.children
      .filter((part) => (part as Mesh).geometry.hasAttribute(LEFT_ATTRIBUTE))
      .map((part) => (part as Mesh).material as Material);
    assert.ok(thinning.length > 0);
    const program = (material: Material) =>
      (gl.properties.get(material) as { currentProgram?: { isReady(): boolean } }).currentProgram;
    for (const material of thinning) assert.ok(program(material), 'asked for before any loss');
    gl.finishLinking();
    pumpAnimationFrames();

    const before = gl.compiles.length;
    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 1);
    assert.equal(gl.compiles.length, before, 'the loss asks for nothing');
    const drawn = (view as unknown as Inside).models.group.children
      .filter((part) => part.visible && (part as Mesh).geometry.hasAttribute(LEFT_ATTRIBUTE))
      .map((part) => (part as Mesh).material as Material);
    assert.ok(drawn.length > 0);
    for (const material of drawn) {
      assert.ok(thinning.includes(material), 'drawn with what was asked for');
      assert.equal(program(material)?.isReady(), true, 'and linked');
    }
  });

  it('keeps a lost building where it stands, and lets it go', async () => {
    const view = boot('high');
    const before = cannedSnapshot(301);
    const gone = before.structures[0]!;
    const instance = await model(FOUNDRY, true);
    stand(view, (view as unknown as Inside).structureHandles.get(gone.id)!, instance);
    const stoodAt = instance.root.position.clone();

    view.applySnapshot({
      ...before,
      structures: before.structures.slice(1),
      selfEvents: [
        {
          kind: SelfEventKind.Lost,
          unitId: gone.id,
          loss: { structure: gone.kind, x: gone.x, y: gone.y },
        },
      ],
    });
    clock += WRECK_LIFE_MS / 2;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 1);
    assert.ok(instance.left < 1, 'thinning');
    assert.ok(instance.root.position.distanceTo(stoodAt) < 1e-6, 'where it stood');
    assert.equal(instance.root.rotation.x, 0, 'no list');

    clock += WRECK_LIFE_MS / 2;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 0);
  });

  it('draws nothing for a loss at Low, model or not, and still says where it was', async () => {
    const view = boot('low');
    const { gone, snapshot } = withoutUnit(301, true);
    const instance = await model(CAISSON, false);
    stand(view, (view as unknown as Inside).unitHandles.get(gone.id)!, instance);
    const drawn = (view as unknown as Inside).models.stats().instances;

    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 0, 'no wreck');
    assert.equal(probe().hits, 0, 'no spray');
    assert.equal(probe().hitParticles, 0, 'no bubbles');
    assert.equal((view as unknown as Inside).models.stats().instances, drawn - 1, 'it has left');
    const at = probe().lossAt;
    assert.ok(at !== null);
    assert.ok(Math.hypot(at.x - gone.x, at.z - gone.y) < 60, 'where the hull was');
  });

  it('lets a wreck go when the quality falls to Low under it', async () => {
    const view = boot('high');
    const { gone, snapshot } = withoutUnit(301, true);
    stand(view, (view as unknown as Inside).unitHandles.get(gone.id)!, await model(CAISSON, true));
    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 1);
    view.setGraphicsQuality('low');
    pumpAnimationFrames();
    assert.equal(probe().graphicsQuality.drawn, 'low');
    assert.equal(probe().wrecks, 0, 'Low draws none, one already going included');
    assert.equal(wreckParts(view), 0);
  });

  it('lets a hull still drawn as its flat sprite leave, at High too', () => {
    const view = boot('high');
    const { gone, snapshot } = withoutUnit(301, true);
    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 0, 'a sprite leaves no wreck');
    assert.equal(probe().hits, 0);
    assert.equal(probe().hitParticles, 0);
    assert.ok(probe().lossAt !== null);
    assert.ok(Math.hypot(probe().lossAt!.x - gone.x, probe().lossAt!.z - gone.y) < 60);
  });

  it('shows nothing for a hull that leaves the lists with no Lost', async () => {
    const view = boot('high');
    const { gone, snapshot } = withoutUnit(301, false);
    stand(view, (view as unknown as Inside).unitHandles.get(gone.id)!, await model(CAISSON, true));
    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 0, 'the server said nothing was lost');
    assert.equal(probe().hitParticles, 0);
    assert.equal(probe().lossAt, null);
  });

  it('does not keep a loss named a tick ago for a hull that leaves later', async () => {
    const view = boot('high');
    const before = cannedSnapshot(301);
    const named = before.units[0]!;
    stand(view, (view as unknown as Inside).unitHandles.get(named.id)!, await model(CAISSON, true));
    // The event comes while the hull is still listed: nothing has left yet.
    view.applySnapshot({
      ...before,
      selfEvents: [
        {
          kind: SelfEventKind.Lost,
          unitId: named.id,
          loss: { kind: named.kind, x: named.x, y: named.y },
        },
      ],
    });
    view.applySnapshot(withoutUnit(302, false).snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 0);
    assert.equal(probe().lossAt, null);
  });

  it('forgets its wrecks and where the last loss was with the match', async () => {
    const view = boot('high');
    const { gone, snapshot } = withoutUnit(301, true);
    stand(view, (view as unknown as Inside).unitHandles.get(gone.id)!, await model(CAISSON, true));
    view.applySnapshot(snapshot);
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().wrecks, 1);
    assert.ok(probe().lossAt !== null);
    view.resetForNewMatch();
    assert.equal(probe().wrecks, 0);
    assert.equal(probe().lossAt, null);
  });
});
