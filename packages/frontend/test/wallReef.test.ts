/**
 * What lights a wall from its foot (wallReef.ts; docs/art-direction.md,
 * "Environmental Shapes"): living coral (#2368), and vents along a rift
 * (#2455). Where it stands, what a group is, and what it leaves alone.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  Biome,
  BLOOM_SHARE,
  CRYSTAL,
  DEPTH_VISUAL_M_PER_M,
  ECONOMY,
  GARDEN_MAPS,
  ResourceKind,
  SEABED_DETAIL,
} from '@echoes/shared';
import type { ResourceNodeInfo } from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import type { MapDefinition } from '../../backend/src/sim/maps/types.ts';
import {
  fieldRadiusM,
  kelpBeds,
  placeProps,
  propSpec,
  stoneSeats,
  type PropPlacement,
  type TerrainGrid,
} from '../src/game/environment.ts';
import { REEF, wallReefs, type ReefOn } from '../src/game/wallReef.ts';
import { rockTopDepthM } from '../src/game/perspectiveTerrain.ts';
import { ERODED_MAPS, erodedGroundAtM, stoneScourGain } from '../src/game/seabed.ts';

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

describe('what stands at a wall’s foot on worn ground (#2455)', () => {
  /** A ground's floor as High draws a worn map's. */
  const drawnOf = (terrain: Ground) => {
    const top = rockTopDepthM(terrain);
    return (xM: number, yM: number) => erodedGroundAtM(terrain, top, xM, yM).floorM;
  };
  const worn = (terrain: Ground, plans: ReefOn['plans'] = []) =>
    grown(terrain, { floorM: drawnOf(terrain), plans });
  const over = (foot: number, floorM: number, wall = Biome.KelpForest) => {
    const terrain = walled({ foot: floorM, top: 700 });
    terrain.biomes = terrain.biomes.map((biome) => (biome === Biome.KelpForest ? wall : foot));
    return terrain;
  };
  const biomes = [
    Biome.OpenWater,
    Biome.ThermalVein,
    Biome.KelpForest,
    Biome.AbyssalTrench,
    Biome.ResonanceField,
    Biome.CoralRuins,
  ];

  it('is what the floor is: vents on a vein, coral on open water, nothing in a trench', () => {
    const stands = new Map<number, string>([
      [Biome.OpenWater, REEF.SLUG],
      [Biome.ThermalVein, REEF.VENT_SLUG],
    ]);
    for (const floorM of [1800, 2600, 4100]) {
      for (const foot of biomes) {
        const found = new Set(worn(over(foot, floorM)).map(({ slug }) => slug));
        const want = stands.get(foot);
        assert.deepEqual(
          [...found],
          want === undefined ? [] : [want],
          `at the foot of a wall on ${Biome[foot]} at ${floorM} m`
        );
      }
    }
  });

  it('stands under a wall of kelp or of coral, and under no other ground', () => {
    for (const wall of biomes) {
      const found = worn(over(Biome.ThermalVein, 2600, wall)).length;
      assert.equal(found > 0, wall === Biome.KelpForest || wall === Biome.CoralRuins, Biome[wall]);
    }
  });

  it('is two to five vents where a colony would stand, the tallest at its heart', () => {
    const vents = colonies(worn(over(Biome.ThermalVein, 2600)));
    const coral = colonies(worn(over(Biome.OpenWater, 2600)));
    const at = (groups: PropPlacement[][]) => groups.map(([heart]) => [heart!.xM, heart!.reef]);
    assert.deepEqual(at(vents), at(coral), 'the same places and the same sizes');
    for (const [heart, ...rest] of vents) {
      assert.ok(rest.length >= 1 && rest.length <= 4, `${rest.length + 1} vents`);
      assert.equal(heart!.scale, REEF.SCALE[1]);
      assert.ok(rest.every(({ scale, reef }) => scale < heart!.scale && reef === 0));
    }
    assert.ok(new Set(vents.map((group) => group.length)).size > 2, 'of several sizes');
  });

  it('gives way to a landmark by a vent’s own width', () => {
    const terrain = over(Biome.ThermalVein, 2600);
    const [heart] = worn(terrain);
    const { xM, yM, scale } = heart!;
    const half = (propSpec(REEF.VENT_SLUG)!.footprintM * scale) / 2;
    // Whether the tallest vent keeps its place with a landmark this far off it.
    const stays = (off: number) =>
      worn(terrain, [{ x0: xM - 1, x1: xM + 1, y0: yM + off, y1: yM + off + 1 }]).some(
        (vent) => vent.xM === xM && vent.yM === yM
      );
    assert.ok(stays(half + 1), 'clear of it');
    assert.ok(!stays(half - 1), 'and in it');
  });

  it('stands before every wall round it, and hangs on none', () => {
    // Wells two cells wide, so each foot lies in a corner of two walls.
    const wells = walled();
    for (let i = 0; i < COLS * COLS; i++) {
      const open = (i % COLS) % 4 < 2 && Math.floor(i / COLS) % 4 < 2;
      wells.biomes[i] = open ? Biome.ThermalVein : Biome.KelpForest;
      wells.floor[i] = open ? 2600 : 700;
    }
    const floorM = drawnOf(wells);
    const found = worn(wells);
    assert.ok(found.length > 100, `the premise: ${found.length} vents stand in the wells`);
    for (const { xM, yM } of found) {
      const up = 2600 - floorM(xM, yM);
      assert.ok(up <= (2600 - 700) * REEF.FOOT_RISE, `a vent hangs ${up.toFixed(0)} m up a face`);
    }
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
  const dressed = (map: MapDefinition, match: boolean, floorM?: ReefOn['floorM']) =>
    placeProps(
      terrainFor(map).serialize(),
      undefined,
      map.id === 'sorrowgate' ? 'sorrowgate' : 'standard',
      fieldsOf(map),
      [],
      { beds: bedsOf(map), garden: GARDEN_MAPS.has(map.id), match, floorM }
    );
  const labyrinth = MAPS.find(({ id }) => id === 'kelp-labyrinth')!;
  const ground = terrainFor(labyrinth).serialize();
  const rockTopM = rockTopDepthM(ground);
  /** The Labyrinth's floor as it is drawn (#2417). */
  const drawn = (xM: number, yM: number) => erodedGroundAtM(ground, rockTopM, xM, yM).floorM;
  const wornMaps = MAPS.filter(({ id }) => ERODED_MAPS.has(id)).map((map) => {
    const cells = terrainFor(map).serialize();
    const top = rockTopDepthM(cells);
    const floorM = (xM: number, yM: number) => erodedGroundAtM(cells, top, xM, yM).floorM;
    return { map, ground: cells, drawn: floorM };
  });

  it('stand on the two worn maps, in a match alone, as many as gate 6 counts', () => {
    // docs/graphics-standards.md gate 6: how many of each, and in how many groups.
    const counts: Record<string, [string, number, number][]> = {
      'kelp-labyrinth': [[REEF.SLUG, 464, 71]],
      'ventfront-divide': [
        [REEF.SLUG, 292, 44],
        [REEF.VENT_SLUG, 99, 28],
      ],
    };
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const floorM = wornMaps.find((worn) => worn.map === map)?.drawn;
      const found = dressed(map, true, floorM).filter(({ reef }) => reef !== undefined);
      const slugs = [...new Set(found.map(({ slug }) => slug))].sort();
      assert.deepEqual(
        slugs.map((slug) => {
          const of = found.filter((growth) => growth.slug === slug);
          return [slug, of.length, colonies(of).length];
        }),
        counts[map.id] ?? [],
        map.id
      );
      assert.ok(
        dressed(map, false).every(({ reef }) => reef === undefined),
        `${map.id} on the chart`
      );
    }
  });

  for (const { map, ground, drawn } of wornMaps) {
    it(`stand on the level in front of every wall, and in no trench, in ${map.id} (#2455)`, () => {
      const { cols, cellM, floor, biomes } = ground;
      const placed = dressed(map, true, drawn).filter(({ reef }) => reef !== undefined);
      for (const { slug, xM, yM, cellIndex } of placed) {
        // The foot it stands before is its own cell, or one beside it where the
        // drawn wall has given way into the wall's.
        const feet = [0, 1, -1, cols, -cols]
          .map((off) => cellIndex + off)
          .filter((cell) => biomes[cell] === Biome.OpenWater || biomes[cell] === Biome.ThermalVein);
        const off = Math.min(...feet.map((cell) => Math.abs(floor[cell]! - drawn(xM, yM))));
        const at = `${slug} at ${xM.toFixed(0)}, ${yM.toFixed(0)}`;
        // A fiftieth of the tallest wall here, 10 m as drawn.
        assert.ok(off <= 45, `${at} stands ${off.toFixed(0)} m off its floor`);
        assert.notEqual(biomes[cellIndex], Biome.AbyssalTrench, at);
        assert.equal(Math.floor(yM / cellM) * cols + Math.floor(xM / cellM), cellIndex);
      }
    });
  }

  it('stand at the drawn foot of an eroded wall, as many and as large as on a plain one (#2417)', () => {
    const reefs = (floorM?: ReefOn['floorM']) =>
      colonies(dressed(labyrinth, true, floorM).filter(({ reef }) => reef !== undefined));
    const [plain, found] = [reefs(), reefs(drawn)];
    const shape = (all: PropPlacement[][]) => all.map((colony) => [colony.length, colony[0]!.reef]);
    assert.deepEqual(shape(found), shape(plain));
    const { cellM } = ground;
    const step = 2;
    found.forEach((colony, i) => {
      // Which wall: the plain colony stands toward it from its cell's middle.
      const [was, heart] = [plain[i]![0]!, colony[0]!];
      const [dx, dy] = [was.xM, was.yM].map((v) => (v % cellM) - cellM / 2) as [number, number];
      const cell = was.cellIndex;
      const beside = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].filter(([c, r]) => {
        const wall = cell + r! * ground.cols + c!;
        return ground.floor[cell]! - ground.floor[wall]! >= REEF.STEP_M && dx * c! + dy * r! > 40;
      });
      const foot = ground.floor[cell]!;
      const risen = (x: number, y: number, by: number) => foot - drawn(x, y) > by;
      for (const { xM, yM } of colony) {
        assert.ok(!risen(xM, yM, foot * REEF.FOOT_RISE), 'a growth up the face');
      }
      // And the wall begins where the doc says, in front of the heart.
      const out = beside.map(([c, r]) => {
        const rise = (foot - ground.floor[cell + r! * ground.cols + c!]!) * REEF.FOOT_RISE;
        for (let off = 0; off < cellM; off += step) {
          if (risen(heart.xM + c! * off, heart.yM + r! * off, rise)) return off;
        }
        return Number.POSITIVE_INFINITY;
      });
      const nearest = Math.min(...out);
      const [least, most] = REEF.FOOT_OUT_M;
      assert.ok(
        nearest >= least - step && nearest <= most + REEF.FOOT_STEP_M + step,
        `colony ${i}'s heart stands ${nearest} m out from its wall`
      );
    });
  });

  for (const { map, ground, drawn } of wornMaps) {
    it(`leave nothing loose on an eroded wall’s face in ${map.id} (#2417, #2449)`, () => {
      // As steep as the view draws it, across a prop 24 m wide.
      const slope = ({ xM: x, yM: y }: PropPlacement) =>
        (Math.atan(
          (Math.hypot(drawn(x + 12, y) - drawn(x - 12, y), drawn(x, y + 12) - drawn(x, y - 12)) /
            24) *
            DEPTH_VISUAL_M_PER_M
        ) *
          180) /
        Math.PI;
      const steep = (prop: PropPlacement) => slope(prop) >= 35;
      const loose = (floorM?: ReefOn['floorM']) =>
        dressed(map, true, floorM).filter(({ reef }) => reef === undefined);
      const [before, after] = [loose(), loose(drawn)];
      assert.ok(before.filter(steep).length > 5, 'the premise: the plain places hang on it');
      assert.equal(after.filter(steep).length, 0);
      assert.deepEqual(
        after.map(({ slug, cellIndex }) => [slug, cellIndex]),
        before.map(({ slug, cellIndex }) => [slug, cellIndex])
      );
      const moved = after.filter(({ xM, yM }, i) => xM !== before[i]!.xM || yM !== before[i]!.yM);
      assert.equal(moved.length, before.filter(steep).length, 'and what stood level stays');
      // Where they land is level and free, and clear of the edge of the cell
      // each was scattered in, by its own radius.
      const radius = ({ slug, scale }: PropPlacement) => (propSpec(slug)!.footprintM * scale) / 2;
      const { cellM, cols } = ground;
      for (const prop of moved) {
        assert.ok(slope(prop) < 10, `${prop.slug} stands on ${slope(prop).toFixed(0)} degrees`);
        const cell = Math.floor(prop.yM / cellM) * cols + Math.floor(prop.xM / cellM);
        assert.equal(cell, prop.cellIndex);
        for (const at of [prop.xM % cellM, prop.yM % cellM]) {
          assert.ok(at >= radius(prop) && cellM - at >= radius(prop), `${prop.slug} over its edge`);
        }
        for (const other of after) {
          if (other === prop) continue;
          const off = Math.hypot(other.xM - prop.xM, other.yM - prop.yM);
          assert.ok(off >= radius(prop) + radius(other), `${prop.slug} stands in a ${other.slug}`);
        }
      }
      // A seated stone's scour is baked where the stone stands, and whole there,
      // on either ground.
      for (const floorM of [undefined, drawn]) {
        const seats = stoneSeats(ground, [-9000, -9000], floorM);
        const stones = loose(floorM).filter(({ slug }) => (propSpec(slug)!.buryFraction ?? 0) > 0);
        assert.ok(stones.length > 30, 'the premise: the map seats stones');
        assert.equal(seats.length, stones.length, 'and no hollow without its stone');
        for (const { slug, xM, yM } of stones) {
          const seat = seats.find((at) => at.xM === xM && at.yM === yM);
          assert.ok(seat !== undefined, `${slug} off its seat`);
          const [x0, y0] = [Math.floor(xM / cellM) * cellM, Math.floor(yM / cellM) * cellM];
          const cell = { x0, y0, x1: x0 + cellM, y1: y0 + cellM };
          const gain = stoneScourGain(xM, yM, seat, cell);
          assert.ok(gain <= SEABED_DETAIL.STONE_SCOUR_GAIN + 0.01, `${slug}'s scour is ${gain}`);
        }
      }
    });
  }

  it('stand clear of everything else on the ground', () => {
    const plain = { map: labyrinth, drawn: undefined };
    for (const { map, drawn } of [plain, ...wornMaps]) {
      const all = dressed(map, true, drawn);
      const radius = ({ slug, scale }: PropPlacement) => (propSpec(slug)!.footprintM * scale) / 2;
      const rest = all.filter(({ reef }) => reef === undefined);
      for (const growth of all.filter(({ reef }) => reef !== undefined)) {
        for (const prop of rest) {
          const off = Math.hypot(prop.xM - growth.xM, prop.yM - growth.yM);
          assert.ok(off >= radius(prop) + radius(growth), `${growth.slug} stands in ${prop.slug}`);
        }
      }
    }
  });
});
