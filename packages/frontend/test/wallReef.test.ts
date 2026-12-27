/**
 * Living coral at a kelp wall's foot (wallReef.ts; docs/art-direction.md,
 * "Environmental Shapes", #2368): where a reef grows, what a colony is, and
 * what it leaves alone.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, BLOOM_SHARE, CRYSTAL, ECONOMY, GARDEN_MAPS, ResourceKind } from '@echoes/shared';
import type { ResourceNodeInfo } from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import type { MapDefinition } from '../../backend/src/sim/maps/types.ts';
import {
  fieldRadiusM,
  kelpBeds,
  placeProps,
  propSpec,
  type PropPlacement,
  type TerrainGrid,
} from '../src/game/environment.ts';
import { REEF, wallReefs, type ReefOn } from '../src/game/wallReef.ts';
import { rockTopDepthM } from '../src/game/perspectiveTerrain.ts';
import { erodedGroundAtM } from '../src/game/seabed.ts';

const CELL_M = 250;
const COLS = 24;
/** The wall's rows, and the row of open cells along each face of it. */
const WALL = [10, 11, 12];
const FEET = [9, 13];

/** A grid a test may change. */
type Ground = {
  -readonly [K in keyof TerrainGrid]: K extends 'cols' | 'rows' | 'cellM' ? number : number[];
};

/** A kelp wall three cells thick, east to west across open water. */
function walled({ foot = 1800, top = 700 } = {}): Ground {
  const row = (i: number) => Math.floor(i / COLS);
  const cells = Array.from({ length: COLS * COLS }, (_, i) => WALL.includes(row(i)));
  return {
    cols: COLS,
    rows: COLS,
    cellM: CELL_M,
    biomes: cells.map((wall) => (wall ? Biome.KelpForest : Biome.OpenWater)),
    floor: cells.map((wall) => (wall ? top : foot)),
    ceiling: cells.map(() => 0),
  };
}

const grown = (terrain: TerrainGrid, on: Partial<Omit<ReefOn, 'terrain'>> = {}) =>
  wallReefs({ terrain, fields: [], standing: [], plans: [], ...on });
/** Every cell of these rows, by index. */
const cellsOf = (rows: readonly number[]) =>
  rows.flatMap((row) => Array.from({ length: COLS }, (_, col) => row * COLS + col));

/** A reef's growths a colony at a time: each colony's heart comes first. */
function colonies(growths: readonly PropPlacement[]): PropPlacement[][] {
  const found: PropPlacement[][] = [];
  for (const growth of growths) {
    if (growth.reef !== 0) found.push([]);
    found.at(-1)!.push(growth);
  }
  return found;
}

describe('a reef at a kelp wall’s foot (#2368)', () => {
  it('grows along both faces of the wall, one cell in two', () => {
    const hearts = colonies(grown(walled())).map(([heart]) => heart!);
    for (const foot of FEET) {
      const cols = hearts
        .filter((heart) => Math.floor(heart.yM / CELL_M) === foot)
        .map((heart) => Math.floor(heart.xM / CELL_M));
      assert.equal(cols.length, COLS / REEF.EVERY, `${cols.length} colonies along row ${foot}`);
      assert.equal(new Set(cols.map((col) => Math.floor(col / REEF.EVERY))).size, cols.length);
    }
    assert.equal(hearts.length, COLS, 'and nowhere else');
  });

  it('grows at a wall’s foot alone: no step, no deeper foot, no roof, and only under kelp', () => {
    const none = (what: string, terrain: TerrainGrid) =>
      assert.equal(grown(terrain).length, 0, `coral grew ${what}`);
    assert.ok(grown(walled({ top: 1800 - REEF.STEP_M })).length > 0, 'the premise: the least wall');
    none('at a step short of a wall', walled({ top: 1801 - REEF.STEP_M }));
    none('on a foot in the Abyssal', walled({ foot: 1801, top: 450 }));
    const set = (rows: readonly number[], change: (terrain: Ground, i: number) => void) => {
      const terrain = walled();
      for (const i of cellsOf(rows)) change(terrain, i);
      return terrain;
    };
    none(
      'under a roof',
      set(FEET, ({ ceiling }, i) => (ceiling[i] = 900))
    );
    none(
      'under a roofed wall',
      set(WALL, ({ ceiling }, i) => (ceiling[i] = 200))
    );
    none(
      'in kelp',
      set(FEET, ({ biomes }, i) => (biomes[i] = Biome.KelpForest))
    );
    none(
      'under bare stone',
      set(WALL, ({ biomes }, i) => (biomes[i] = Biome.CoralRuins))
    );
  });

  it('is four to nine growths, the largest at its heart, on the slope’s lower half', () => {
    const found = colonies(grown(walled()));
    for (const colony of found) {
      const [heart, ...rest] = colony;
      assert.ok(colony.length >= 4 && colony.length <= 9, `${colony.length} growths`);
      assert.ok(heart!.reef! >= REEF.SIZE[0] && heart!.reef! <= REEF.SIZE[1]);
      assert.equal(heart!.scale, REEF.SCALE[1]);
      assert.ok(rest.every(({ scale, reef }) => scale < heart!.scale && reef === 0));
      // The drawn wall runs from the foot cell's middle to the rim cell's.
      const north = heart!.yM < WALL[0]! * CELL_M;
      const from = (north ? FEET[0]! + 0.5 : FEET[1]! + 0.5) * CELL_M;
      for (const { yM, slug } of colony) {
        const up = north ? yM - from : from - yM;
        assert.ok(up > 0 && up < CELL_M / 2, `a growth stands ${up.toFixed(0)} m up`);
        assert.equal(slug, REEF.SLUG);
      }
    }
    assert.equal(new Set(found.map((colony) => colony.length)).size > 2, true, 'of several sizes');
  });

  it('is the same on every client, and answers the ground beside it alone', () => {
    const before = grown(walled());
    assert.deepEqual(grown(walled()), before);
    // The wall comes down over one cell: only that cell's own reef goes.
    const heart = before.find(({ reef, yM }) => reef !== 0 && yM < WALL[0]! * CELL_M)!;
    const col = Math.floor(heart.xM / CELL_M);
    const changed = walled();
    changed.floor[WALL[0]! * COLS + col] = 1800;
    const near = ({ xM, yM }: PropPlacement) =>
      Math.abs(xM / CELL_M - col - 0.5) < 1.5 && Math.abs(yM / CELL_M - WALL[0]!) < 1.5;
    const after = grown(changed);
    assert.deepEqual(
      after.filter((growth) => !near(growth)),
      before.filter((growth) => !near(growth))
    );
    assert.ok(after.length < before.length);
  });

  it('gives way to whatever stands there, and a colony with no heart does not stand', () => {
    const terrain = walled();
    const [first] = colonies(grown(terrain));
    const [heart, other] = first!;
    const boulder = (at: PropPlacement): PropPlacement => ({
      slug: 'env-open-boulder',
      xM: at.xM,
      yM: at.yM,
      yawRad: 0,
      scale: 1,
      cellIndex: at.cellIndex,
    });
    const stood = (at: PropPlacement) => grown(terrain, { standing: [boulder(at)] });
    assert.ok(!stood(other!).some(({ xM, yM }) => xM === other!.xM && yM === other!.yM));
    assert.ok(stood(other!).some(({ xM, yM }) => xM === heart!.xM && yM === heart!.yM));
    assert.equal(colonies(stood(heart!)).length, colonies(grown(terrain)).length - 1);
    const field: ResourceNodeInfo = {
      id: 1,
      x: heart!.xM,
      y: heart!.yM,
      depth: 0,
      kind: ResourceKind.Nodule,
      initialAmount: ECONOMY.NODE_STARTING_AMOUNT,
    };
    const clear = fieldRadiusM(field);
    for (const growth of grown(terrain, { fields: [field] })) {
      assert.ok(Math.hypot(growth.xM - field.x, growth.yM - field.y) > clear);
    }
  });

  it('keeps the colonies of one corner out of each other', () => {
    // Wells a cell wide, each with a wall on all four sides of its foot.
    const wells = walled();
    for (let i = 0; i < COLS * COLS; i++) {
      const open = (i % COLS) % 2 === 1 && Math.floor(i / COLS) % 2 === 1;
      wells.biomes[i] = open ? Biome.OpenWater : Biome.KelpForest;
      wells.floor[i] = open ? 1800 : 700;
    }
    const { footprintM } = propSpec(REEF.SLUG)!;
    const found = colonies(grown(wells));
    let pairs = 0;
    found.forEach((colony, i) => {
      for (const other of found.slice(i + 1)) {
        if (other[0]!.cellIndex !== colony[0]!.cellIndex) continue;
        pairs++;
        for (const a of colony) {
          for (const b of other) {
            const apart = Math.hypot(a.xM - b.xM, a.yM - b.yM);
            assert.ok(apart >= (footprintM * (a.scale + b.scale)) / 2, `${apart} m apart`);
          }
        }
      }
    });
    assert.ok(pairs > 40, `the premise: ${pairs} pairs of colonies share a foot`);
  });

  it('gives way to a landmark over the whole of the ground it takes', () => {
    const terrain = walled();
    // An arch across the wall's north foot, over a third of its length.
    const plan = { x0: 8 * CELL_M, x1: 16 * CELL_M, y0: 9 * CELL_M, y1: 10.4 * CELL_M };
    const { footprintM } = propSpec(REEF.SLUG)!;
    const meets = ({ xM, yM, scale }: PropPlacement) =>
      Math.hypot(Math.max(plan.x0 - xM, 0, xM - plan.x1), Math.max(plan.y0 - yM, 0, yM - plan.y1)) <
      (footprintM * scale) / 2;
    const open = grown(terrain);
    assert.ok(open.filter(meets).length > 20, 'the premise: coral grew there');
    const under = grown(terrain, { plans: [plan] });
    assert.equal(under.filter(meets).length, 0);
    const beyond = ({ xM }: PropPlacement) => xM < plan.x0 - CELL_M || xM > plan.x1 + CELL_M;
    assert.deepEqual(under.filter(beyond), open.filter(beyond));
  });
});

describe('the reefs of the shipped maps (#2368)', () => {
  const fieldsOf = (map: MapDefinition) =>
    map.resources.map((node, i): ResourceNodeInfo => ({
      id: i + 1,
      x: node.x,
      y: node.y,
      depth: 0,
      kind: node.kind,
      initialAmount:
        node.amount ??
        (node.kind === ResourceKind.ResonanceCrystal
          ? CRYSTAL.FIELD_STARTING_AMOUNT
          : ECONOMY.NODE_STARTING_AMOUNT),
    }));
  const bedsOf = (map: MapDefinition) =>
    kelpBeds([
      ...map.hazards,
      ...(map.blooms ?? []).map(({ x, y }) => ({
        x,
        y,
        radiusM: BLOOM_SHARE.TEND_RADIUS_M,
        kind: 'kelp-entanglement',
      })),
    ]);
  const dressed = (map: MapDefinition, high: boolean, floorM?: ReefOn['floorM']) =>
    placeProps(
      terrainFor(map).serialize(),
      undefined,
      map.id === 'sorrowgate' ? 'sorrowgate' : 'standard',
      fieldsOf(map),
      [],
      { beds: bedsOf(map), garden: GARDEN_MAPS.has(map.id), high, floorM }
    );
  const labyrinth = MAPS.find(({ id }) => id === 'kelp-labyrinth')!;
  const ground = terrainFor(labyrinth).serialize();
  const rockTopM = rockTopDepthM(ground);
  /** The Labyrinth's floor as High draws it (#2417). */
  const drawn = (xM: number, yM: number) => erodedGroundAtM(ground, rockTopM, xM, yM).floorM;

  it('grow in the Kelp Labyrinth, at High alone', () => {
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const growths = dressed(map, true).filter(({ reef }) => reef !== undefined);
      if (map.id === 'kelp-labyrinth') {
        // docs/graphics-standards.md gate 6 gives the count.
        assert.deepEqual([growths.length, colonies(growths).length], [464, 71]);
        assert.ok(dressed(map, false).every(({ reef }) => reef === undefined));
      } else assert.equal(growths.length, 0, `${map.id} grew ${growths.length}`);
    }
  });

  it('stand at the drawn foot of an eroded wall, as many and as large as on a plain one (#2417)', () => {
    const plain = colonies(dressed(labyrinth, true).filter(({ reef }) => reef !== undefined));
    const found = colonies(
      dressed(labyrinth, true, drawn).filter(({ reef }) => reef !== undefined)
    );
    assert.deepEqual(
      found.map(([heart]) => [heart!.cellIndex, heart!.reef]),
      plain.map(([heart]) => [heart!.cellIndex, heart!.reef])
    );
    assert.equal(found.flat().length, plain.flat().length);
    for (const [heart, ...rest] of found) {
      // Level ground under it, and the wall begun within a colony's reach.
      const foot = ground.floor[heart!.cellIndex]!;
      const rise = foot - drawn(heart!.xM, heart!.yM);
      assert.ok(rise <= foot * REEF.FOOT_RISE, `a heart ${rise.toFixed(0)} m up the face`);
      for (const { xM, yM } of rest) {
        assert.ok(foot - drawn(xM, yM) <= foot * REEF.FOOT_RISE, 'and no growth on the cliff');
      }
    }
  });

  it('stand clear of everything else on the ground', () => {
    for (const floorM of [undefined, drawn]) {
      const all = dressed(labyrinth, true, floorM);
      const radius = ({ slug, scale }: PropPlacement) => (propSpec(slug)!.footprintM * scale) / 2;
      const rest = all.filter(({ reef }) => reef === undefined);
      for (const growth of all.filter(({ reef }) => reef !== undefined)) {
        for (const prop of rest) {
          const off = Math.hypot(prop.xM - growth.xM, prop.yM - growth.yM);
          assert.ok(off >= radius(prop) + radius(growth), `coral stands in a ${prop.slug}`);
        }
      }
    }
  });
});
