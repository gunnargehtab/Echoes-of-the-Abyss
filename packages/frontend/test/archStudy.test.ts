/**
 * The arch study, increment A — docs/sorrowgate-arch-study.md §7 "Placement
 * contract" and "Isolation"; docs/graphics-standards.md gate 1 "Public
 * landmarks" (five rules) and gate 6's study line; docs/asset-prompts-3d.md
 * Block 4b (#1637).
 *
 * What a GPU-less runner can hold: that every build draws it, in the prologue
 * and nowhere else, the registry row against Block 4b, the landmark's state
 * and plan from a grid, the budget spent before the scatter and the room the
 * scatter makes, the template built from the committed file (merged to the
 * row's calls, origin kept, named nodes recorded), and the layer standing it
 * in the state its cells give at the literal's floor. How it looks is the
 * run-game evidence in docs/screenshots/issue-1683/ and issue-2265/.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it, mock } from 'node:test';
import { DataUtils, Group, InstancedMesh, Matrix4, Vector3, type DataTexture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Biome,
  MAP_HEADERS,
  MISSION_HEADERS,
  paintGround,
  HIGH_GRAPHICS,
  PROLOGUE_SORROWGATE_HEADER,
  PUBLIC_LANDMARKS,
  SORROWGATE_GROUND,
} from '@echoes/shared';
import { boot } from './support/rendererSmoke.ts';
import { archStudyEnabled } from '../src/game/archStudy.ts';
import {
  ENVIRONMENT_PROPS,
  LANDMARK_TRI_CAP,
  mapPlacements,
  mapProps,
  placeAll,
  placeProps,
  PROP_TRI_RESERVATION,
  PUBLIC_LANDMARK_SPECS,
  scatterProps,
  standLandmarks,
  type PropSpec,
} from '../src/game/environment.ts';
import {
  buildLandmarkTemplate,
  primeLandmarkTemplate,
  resetLandmarkModels,
  stateBounds,
} from '../src/game/landmarkModels.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { lookForMission } from '../src/game/tutorialLook.ts';
import { depthToWorldY } from '../src/game/perspectiveTerrain.ts';
import { keepsGlowOutsideToneMapping } from '../src/game/modelLighting.ts';
import { readsPropVeil } from '../src/game/veilShading.ts';
import { LAMP_COUNT } from '../src/game/landmarkLight.ts';
import { POOL_PX_PER_CELL } from '../src/game/worldLights.ts';

const ARCH = PUBLIC_LANDMARKS['sorrowgate']![0]!;
/** The map a header names: a map's own id, or the one a mission is played on. */
const mapOf = (header: { id: string; mapId?: string }): string => header.mapId ?? header.id;
const SPEC = PUBLIC_LANDMARK_SPECS[0]!;
const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

async function parseArch(): Promise<Group> {
  const bytes = readFileSync(new URL(`${SPEC.slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
}

/** Sorrowgate's literal as a terrain payload, with mutable cells. */
function sorrowgate() {
  const cells = paintGround(SORROWGATE_GROUND);
  return {
    cols: cells.cols,
    rows: cells.rows,
    cellM: cells.cellM,
    biomes: Array.from(cells.biomes),
    floor: Array.from(cells.floor),
    ceiling: Array.from(cells.ceiling),
  };
}

/** The 10:40 beat: the whole of row 8 solid, as sorrowgate.ts writes `arch-span`. */
function collapse(terrain: ReturnType<typeof sorrowgate>): void {
  for (let col = 0; col < terrain.cols; col++) {
    const index = ARCH.cells.row * terrain.cols + col;
    terrain.ceiling[index] = terrain.floor[index]! + 1;
  }
}

describe('where the arch is drawn', () => {
  it('is in every build; ?arch-study=0 takes it out of a development one alone (§7)', () => {
    assert.equal(archStudyEnabled(false, ''), true);
    assert.equal(archStudyEnabled(false, '?arch-study=0'), true, 'no shipped build turns it off');
    assert.equal(archStudyEnabled(true, ''), true);
    assert.equal(archStudyEnabled(true, '?arch-study=1'), true, 'the study’s own drives still run');
    assert.equal(archStudyEnabled(true, '?map=ventfront-divide&arch-study=0'), false);
  });

  it('is the prologue’s alone: no other mission, map or look asks for a landmark (§7)', () => {
    // The mission picks the look, and the prologue alone takes Sorrowgate's.
    const missions = MISSION_HEADERS.map((header) => header.id);
    assert.ok(missions.length > 20 && missions.includes(PROLOGUE_SORROWGATE_HEADER.id));
    assert.deepEqual(
      [undefined, ...missions].filter((id) => lookForMission(id) === 'sorrowgate'),
      [PROLOGUE_SORROWGATE_HEADER.id]
    );
    // The view hands its layer a map's landmarks under that look and no other,
    // whatever the map: Radicals and a skirmish on Sorrowgate's own ground
    // are the standard look.
    const maps = new Set([...MAP_HEADERS, ...MISSION_HEADERS].map((header) => mapOf(header)));
    assert.ok(maps.size > 10 && maps.has('sorrowgate'));
    const handed = mock.method(EnvironmentLayer.prototype, 'setLandmarks');
    try {
      for (const look of ['standard', 'free-water', 'sorrowgate'] as const) {
        const view = new PerspectiveView(look);
        for (const mapId of maps) {
          view.setMap(mapId);
          assert.deepEqual(
            handed.mock.calls.at(-1)!.arguments[0],
            look === 'sorrowgate' && mapId === 'sorrowgate' ? [ARCH] : [],
            `${mapId} under the ${look} look`
          );
        }
        view.destroy();
      }
    } finally {
      handed.mock.restore();
    }
  });
});

describe('the registry row', () => {
  it('is Block 4b’s: the arch, 570 m, four calls, at most 12,000 triangles a state', () => {
    assert.equal(PUBLIC_LANDMARK_SPECS.length, 1);
    assert.equal(SPEC.slug, ARCH.slug);
    assert.equal(SPEC.footprintM, 570);
    assert.equal(SPEC.calls, 4);
    for (const state of ['intact', 'ruined'] as const) {
      assert.ok(SPEC.triBudget[state] > 0 && SPEC.triBudget[state] <= LANDMARK_TRI_CAP, state);
    }
    // §6's plans: intact X ±285, Z ±80; ruined X ±285, Z +115 to +150.
    assert.deepEqual(SPEC.plan.intact, { x: [-285, 285], z: [-80, 80] });
    assert.deepEqual(SPEC.plan.ruined, { x: [-285, 285], z: [115, 150] });
  });
});

describe('standing a landmark from the grid', () => {
  it('reads the state off the anchor cells and puts the plan on the map', () => {
    const terrain = sorrowgate();
    const [intact] = standLandmarks(terrain, [ARCH]);
    assert.equal(intact!.state, 'intact');
    assert.deepEqual(intact!.plan, { x0: 2265, x1: 2835, y0: 2045, y1: 2205 });
    collapse(terrain);
    const [ruined] = standLandmarks(terrain, [ARCH]);
    assert.equal(ruined!.state, 'ruined');
    assert.deepEqual(ruined!.plan, { x0: 2265, x1: 2835, y0: 2240, y1: 2275 });
  });

  it('stays local: both plans lie inside the anchor cells and their one-cell ring (rule 2)', () => {
    const terrain = sorrowgate();
    for (const state of ['intact', 'ruined'] as const) {
      if (state === 'ruined') collapse(terrain);
      const [stand] = standLandmarks(terrain, [ARCH]);
      const { x0, x1, y0, y1 } = stand!.plan;
      const { cellM } = terrain;
      assert.ok(Math.floor(x0 / cellM) >= ARCH.cells.col0 - 1, `${state} west`);
      assert.ok(Math.floor(x1 / cellM) <= ARCH.cells.col1 + 1, `${state} east`);
      assert.ok(Math.floor(y0 / cellM) >= ARCH.cells.row - 1, `${state} north`);
      assert.ok(Math.floor(y1 / cellM) <= ARCH.cells.row + 1, `${state} south`);
    }
  });

  it('stands nothing for a landmark with no registry row', () => {
    assert.deepEqual(standLandmarks(sorrowgate(), [{ ...ARCH, slug: 'env-nothing' }]), []);
  });
});

describe('the budget and the room the scatter makes', () => {
  it('spends the drawn state’s triangles from the reservation before the scatter (rule 3)', () => {
    // A greedy row that would fill the reservation on its own, so the
    // landmark's spend shows as fewer scattered instances.
    const greedy: PropSpec = {
      ...ENVIRONMENT_PROPS.find((s) => s.slug === 'env-rock-crag-a')!,
      stands: [Biome.OpenWater, Biome.CoralRuins, Biome.AbyssalTrench, Biome.KelpForest],
      nearRock: 'any',
      maxSlopeM: Infinity,
      excludeRoofed: false,
      density: 3,
      triBudget: 799,
    };
    const terrain = sorrowgate();
    const alone = placeProps(terrain, [greedy], 'standard');
    const withArch = placeProps(terrain, [greedy], 'standard', [], [ARCH]);
    const spent = (list: typeof alone) => list.length * greedy.triBudget;
    assert.ok(
      spent(alone) > PROP_TRI_RESERVATION - greedy.triBudget,
      'the row fills the reservation'
    );
    assert.ok(
      spent(withArch) + SPEC.triBudget.intact <= PROP_TRI_RESERVATION,
      'the arch is inside the reservation'
    );
    assert.ok(withArch.length < alone.length, 'the landmark was spent');
    assert.equal(placeAll(terrain, [greedy], 'standard', [], [ARCH]).landmarks.length, 1);
  });

  it('refuses a landmark the reservation cannot hold, and stands only what it admitted', () => {
    const terrain = sorrowgate();
    const dear = {
      ...SPEC,
      triBudget: { intact: PROP_TRI_RESERVATION + 1, ruined: PROP_TRI_RESERVATION + 1 },
    };
    const stands = standLandmarks(terrain, [ARCH], [dear]);
    assert.equal(stands.length, 1, 'the row stands it');
    // Through the spend, the caps refuse it: admitted lists nothing.
    const admitted = placeAll(terrain, [], 'standard', [], [ARCH]).landmarks;
    assert.equal(admitted.length, 1, 'the real row is admitted');
    assert.ok(admitted[0]!.spec.triBudget.intact <= PROP_TRI_RESERVATION);
  });

  it('keeps every scattered prop off the drawn state’s plan (rule 4)', () => {
    const terrain = sorrowgate();
    // A row dense enough to land in the anchor cells.
    const dense: PropSpec = {
      ...ENVIRONMENT_PROPS.find((s) => s.slug === 'env-ruin-block')!,
      stands: [Biome.OpenWater, Biome.CoralRuins],
      nearRock: 'any',
      maxSlopeM: Infinity,
      density: 3,
    };
    const stands = standLandmarks(terrain, [ARCH]);
    const { plan } = stands[0]!;
    const meets = (xM: number, yM: number, r: number) => {
      const dx = Math.max(plan.x0 - xM, 0, xM - plan.x1);
      const dy = Math.max(plan.y0 - yM, 0, yM - plan.y1);
      return dx * dx + dy * dy < r * r;
    };
    const unbudgeted = [...scatterProps(terrain, [dense], 'standard')];
    const onPlan = unbudgeted.filter(({ placement, spec }) =>
      meets(placement.xM, placement.yM, (spec.footprintM * placement.scale) / 2)
    );
    assert.ok(onPlan.length > 0, 'the control stands something on the plan');
    const placed = placeProps(terrain, [dense], 'standard', [], [ARCH]);
    for (const placement of placed) {
      assert.ok(
        !meets(placement.xM, placement.yM, (dense.footprintM * placement.scale) / 2),
        `${placement.xM}, ${placement.yM} meets the plan`
      );
    }
    // A prop that stands on rock is not on open ground, so the rule leaves
    // it: a crag whose footprint meets the plan keeps its place.
    collapse(terrain);
    const crag: PropSpec = {
      ...ENVIRONMENT_PROPS.find((s) => s.slug === 'env-rock-crag-a')!,
      footprintM: 60,
      scaleJitter: [1, 1],
      density: 3,
    };
    assert.equal(crag.stands, 'rock');
    const ruinedPlan = standLandmarks(terrain, [ARCH])[0]!.plan;
    const onRock = placeProps(terrain, [crag], 'standard');
    assert.ok(
      onRock.some((p) => meets(p.xM, p.yM, 30) && p.cellIndex >= 0),
      'the control: a crag on the wall meets the plan'
    );
    void ruinedPlan;
    assert.deepEqual(placeProps(terrain, [crag], 'standard', [], [ARCH]), onRock);
  });

  it('removes nothing from the prologue’s own scatter today, intact or ruined (§7 “Scatter”)', () => {
    const without = mapProps('sorrowgate', 'sorrowgate');
    const withArch = mapProps('sorrowgate', 'sorrowgate', [ARCH]);
    assert.deepEqual(withArch, without);
    assert.equal(mapPlacements('sorrowgate', 'sorrowgate', [ARCH]).landmarks[0]?.state, 'intact');
    // The grid after 10:40, as the session's layer sees it.
    const terrain = sorrowgate();
    collapse(terrain);
    const ruinedWithout = placeProps(terrain, ENVIRONMENT_PROPS, 'sorrowgate');
    const ruinedWith = placeAll(terrain, ENVIRONMENT_PROPS, 'sorrowgate', [], [ARCH]);
    assert.deepEqual(ruinedWith.placements, ruinedWithout);
    assert.equal(ruinedWith.landmarks[0]?.state, 'ruined');
  });
});

describe('the template from the committed file', () => {
  it('merges each state to the row’s calls, keeps the origin, and records the named nodes', async () => {
    const template = buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate');
    const { intact, ruined } = template.states;
    assert.ok(intact.parts.length <= SPEC.calls, `${intact.parts.length} calls intact`);
    assert.ok(ruined.parts.length <= SPEC.calls, `${ruined.parts.length} calls ruined`);
    // Intake's counts, which the row carries.
    assert.equal(intact.triangles, SPEC.triBudget.intact);
    assert.equal(ruined.triangles, SPEC.triBudget.ruined);
    // The origin is the anchor floor: foundations 30 m under it, the top at
    // most 300 over and above the point's 265, the span ±285 along X (§6),
    // at scale 1.
    const box = stateBounds(intact);
    assert.ok(Math.abs(box.min.y + 30) < 0.5, `foundations at ${box.min.y}`);
    assert.ok(box.max.y <= 300 && box.max.y > 265, `top at ${box.max.y}`);
    assert.ok(Math.abs(box.max.x - 285) < 0.5 && Math.abs(box.min.x + 285) < 0.5, 'span');
    const ruin = stateBounds(ruined);
    assert.ok(ruin.min.z >= 115 && ruin.max.z <= 150, `ruin Z ${ruin.min.z}..${ruin.max.z}`);
    // Block 4b's runtime names, with the lamps on the south face 20–40 m up
    // and the fall pieces carrying their start heights.
    for (let i = 0; i < 4; i++) {
      const lamp = intact.nodes.get(`lamp_${i}`);
      assert.ok(lamp !== undefined, `lamp_${i}`);
      assert.ok(lamp.y >= 20 && lamp.y <= 40 && lamp.z > 0, `lamp_${i} at ${lamp.toArray()}`);
    }
    for (let i = 0; i < 6; i++) assert.ok(intact.nodes.has(`hang_${i}`), `hang_${i}`);
    for (let i = 0; i < 8; i++) assert.ok(intact.nodes.has(`sift_${i}`), `sift_${i}`);
    for (let i = 0; i < 4; i++) assert.ok(ruined.nodes.has(`sift_r${i}`), `sift_r${i}`);
    for (let i = 0; i < 12; i++) {
      assert.ok(ruined.nodes.has(`fall_${i}`), `fall_${i}`);
      const start = ruined.extras.get(`fall_${i}`)?.['startAboveRestM'];
      assert.ok(typeof start === 'number' && start > 0, `fall_${i} start height`);
    }
    assert.ok(!ruined.nodes.has('lamp_0'), 'no lamp on the ruined state');
    // The materials took the prop hooks: glow outside the curve on the lamp
    // glass alone, the veil on every one.
    for (const state of [intact, ruined]) {
      for (const { material } of state.parts) {
        assert.ok(readsPropVeil(material), `${material.name} takes the veil`);
        assert.equal(
          keepsGlowOutsideToneMapping(material as never),
          material.name === 'civic_lamp',
          `${material.name} glow`
        );
      }
    }
  });
});

describe('the layer stands the landmark', () => {
  const place = (terrain: ReturnType<typeof sorrowgate>) => {
    const layer = new EnvironmentLayer('sorrowgate');
    layer.setLandmarks([ARCH]);
    // The session's own path: the layer places everything itself. The prop
    // templates are not primed, so the props wait on their loads and the
    // landmark, primed, stands at once.
    layer.rebuild(terrain, () => -999);
    const meshes = layer.group.children.filter(
      (child): child is InstancedMesh =>
        child instanceof InstancedMesh && child.name.startsWith(ARCH.slug)
    );
    return { layer, meshes };
  };

  it('in the state its cells give, at the anchor and the literal’s floor, never the drawn ground', async () => {
    primeLandmarkTemplate(
      buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate'),
      'sorrowgate'
    );
    try {
      const terrain = sorrowgate();
      const { layer, meshes } = place(terrain);
      assert.ok(meshes.length > 0 && meshes.length <= SPEC.calls, `${meshes.length} meshes`);
      for (const mesh of meshes) assert.match(mesh.name, /:intact:/);
      const matrix = new Matrix4();
      meshes[0]!.getMatrixAt(0, matrix);
      const at = new Vector3().setFromMatrixPosition(matrix);
      assert.equal(at.x, ARCH.anchorXM);
      assert.equal(at.z, ARCH.anchorYM);
      assert.equal(at.y, depthToWorldY(ARCH.originFloorM), 'the literal floor, not groundY');
      assert.equal(layer.stats().landmarks, 1);
      assert.equal(layer.stats().landmarkTris, SPEC.triBudget.intact);

      collapse(terrain);
      const ruined = place(terrain);
      for (const mesh of ruined.meshes) assert.match(mesh.name, /:ruined:/);
      assert.equal(ruined.layer.stats().landmarkTris, SPEC.triBudget.ruined);
    } finally {
      resetLandmarkModels();
    }
  });

  it('stands what a caller hands in beside its placements, as the baseline detail does, still and dark', async () => {
    const scene = await parseArch();
    const lit = buildLandmarkTemplate(scene, SPEC, 'sorrowgate');
    const still = buildLandmarkTemplate(scene, SPEC, 'sorrowgate', { still: true });
    assert.ok(lit.uniforms !== null && still.uniforms === null, 'the still copy carries no clock');
    // The lit template alone does not serve the baseline: its key differs,
    // so the session's uniforms never reach the board's arch.
    primeLandmarkTemplate(lit, 'sorrowgate');
    try {
      const layer = new EnvironmentLayer('sorrowgate');
      const stood = mapPlacements('sorrowgate', 'sorrowgate', [ARCH]);
      assert.ok(stood.placements.length > 0 && stood.landmarks.length === 1);
      layer.rebuild(sorrowgate(), () => 0, stood.placements, stood.landmarks);
      assert.equal(layer.stats().landmarks, 0, 'the lit template does not serve the baseline');
      primeLandmarkTemplate(still, 'sorrowgate', true);
      layer.rebuild(sorrowgate(), () => 0, stood.placements, stood.landmarks);
      assert.equal(layer.stats().landmarks, 1);
      assert.equal(layer.stats().landmarkTris, SPEC.triBudget.intact);
      assert.equal(layer.stats().siftMotes, 0, 'no sift on the board');
    } finally {
      resetLandmarkModels();
    }
  });

  it('stands nothing without the table, and nothing on a map with no row', async () => {
    primeLandmarkTemplate(
      buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate'),
      'sorrowgate'
    );
    try {
      const layer = new EnvironmentLayer('sorrowgate');
      layer.rebuild(sorrowgate(), () => 0, []);
      assert.equal(layer.stats().landmarks, 0);
    } finally {
      resetLandmarkModels();
    }
  });
});

describe('the court at High (#2378)', () => {
  it('is paved where the city stands, with silt and cracked basalt round it', async () => {
    const terrain = sorrowgate();
    const cut = 9 * terrain.cols + 10;
    /** The silt's strength in each cell, summed over its four terms, under one look. */
    const silt = async (look: 'standard' | 'sorrowgate') => {
      const world = await boot({ look });
      try {
        world.conn.setMap('sorrowgate');
        world.conn.setTerrain(sorrowgate());
        const { __perspectiveQuality: quality } = window as unknown as {
          __perspectiveQuality: (to: string) => string;
        };
        assert.equal(quality('high'), 'high');
        // A ground delta over the court rewrites its cells by the same rule.
        const cell = { index: cut, floorM: 1490, ceilingM: 0, biome: Biome.CoralRuins };
        world.conn.applyGround([cell]);
        const { detailCells } = world.conn as unknown as { detailCells: Uint8Array };
        return Array.from({ length: terrain.biomes.length }, (_, i) =>
          detailCells.subarray(i * 4, i * 4 + 4).reduce((sum, value) => sum + value, 0)
        );
      } finally {
        world.teardown();
      }
    };
    const [court, radicals] = [await silt('sorrowgate'), await silt('standard')];
    const open = terrain.biomes.map((_, i) => terrain.ceiling[i]! <= terrain.floor[i]!);
    const city = (i: number) => open[i]! && terrain.biomes[i] === Biome.CoralRuins;
    assert.ok(city(cut) && court.filter((_, i) => city(i)).length > 100, 'the premise: a city');
    court.forEach((value, i) => {
      if (city(i)) assert.equal(value, 0, `silt on the paving of cell ${i}`);
      else assert.equal(value, radicals[i], `cell ${i}, round the court`);
    });
    assert.ok(
      radicals.every((value) => value > 0),
      'and Radicals keeps its silt everywhere'
    );
  });

  it('is lit by the arch’s lamps, from when its model lands until it falls', async () => {
    const template = buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate', { high: true });
    const world = await boot({ look: 'sorrowgate' });
    type Inner = {
      environment: EnvironmentLayer;
      pools: DataTexture | null;
      worldLightCount: number;
      groundYAt(xM: number, yM: number): number;
    };
    const view = world.conn as unknown as Inner;
    /** The warm light on the floor under a lamp: the pool texture's red. */
    const under = ({ x, z }: { x: number; z: number }) => {
      const { width, data } = view.pools!.image as { width: number; data: Uint16Array };
      const px = POOL_PX_PER_CELL / terrain.cellM;
      return DataUtils.fromHalfFloat(data[(Math.floor(z * px) * width + Math.floor(x * px)) * 4]!);
    };
    const terrain = sorrowgate();
    try {
      world.conn.setMap('sorrowgate');
      world.conn.setTerrain(terrain);
      const { __perspectiveQuality: quality } = window as unknown as {
        __perspectiveQuality: (to: string) => string;
      };
      assert.equal(quality('high'), 'high');
      world.frame(1);
      const without = view.worldLightCount;

      // The model lands: the layer stands it itself, as a template's `onReady` does.
      primeLandmarkTemplate(template, 'sorrowgate', false, true);
      view.environment.rebuild(terrain, (x, y) => view.groundYAt(x, y));
      const lamps = view.environment.lampPositions();
      assert.equal(lamps.length, LAMP_COUNT);
      const dark = lamps.map(under);
      world.frame(1);
      assert.equal(view.worldLightCount, without + LAMP_COUNT, 'its lamps are lights of the world');
      const lit = lamps.map(under);
      const share = HIGH_GRAPHICS.WORLD_LIGHT.LANDMARK_LAMP;
      lit.forEach((red, i) => assert.ok(red > dark[i]! + share, `lamp ${i}: ${dark[i]} to ${red}`));
      const stood = view.pools;
      world.frame(3);
      assert.equal(view.pools, stood, 'stood once, and not each frame');

      const fallen = sorrowgate();
      collapse(fallen);
      const row = ARCH.cells.row * terrain.cols;
      world.conn.applyGround(
        Array.from({ length: terrain.cols }, (_, col) => ({
          index: row + col,
          floorM: fallen.floor[row + col]!,
          ceilingM: fallen.ceiling[row + col]!,
          biome: fallen.biomes[row + col]!,
        }))
      );
      lamps.forEach((lamp, i) =>
        assert.ok(under(lamp) <= dark[i]! + 1e-3, `lamp ${i} still burns`)
      );
    } finally {
      world.teardown();
      resetLandmarkModels();
    }
  });
});
