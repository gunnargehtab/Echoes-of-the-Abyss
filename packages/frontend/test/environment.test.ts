/**
 * The environment prop scatter (docs/graphics-standards.md, "The environment
 * branch"). These are the promises that let instanced geometry near a
 * hidden-information game: placement is a pure function of the published
 * grid, a ground delta moves only the props beside it, eligibility follows
 * what a cell already declares, and the gate-6 reservation is enforced by
 * construction rather than by review. The InstancedMesh layer itself needs a
 * GL context and is reviewed by screenshot, per the graphics-standards
 * checklist.
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it, mock } from 'node:test';
import {
  ANHOLT_FURROW_GROUND,
  Biome,
  GARDEN_MAPS,
  MAP_HEADERS,
  paintGround,
  PLACED_GROUND,
  ResourceKind,
  type ResourceNodeInfo,
} from '@echoes/shared';
import { authoredFloorAtM } from '../src/game/authoredFloor.ts';
import {
  BED_CLUSTERS,
  BED_STANDS,
  BED_STEP_M,
  ENVIRONMENT_PROPS,
  FIELD_PROP_SLUG,
  FIELD_STAND,
  fieldRadiusM,
  GARDEN,
  LOOK_DENSITY,
  mapProps,
  OPEN_KELP_SHARE,
  placeProps,
  PROP_INSTANCE_CAP,
  PROP_TRI_RESERVATION,
  propSpec,
  scatterBeds,
  scatterFields,
  scatterProps,
  stoneSeats,
  swayWeight,
  type PropSpec,
} from '../src/game/environment.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import './support/headless.ts';

/** An 8×8 map: kelp centre, open ring, one rock block, one roofed cell, one
 * cliff-adjacent step. */
function demoTerrain() {
  const cols = 8;
  const rows = 8;
  const biomes = new Array(cols * rows).fill(Biome.OpenWater);
  const floor = new Array(cols * rows).fill(2000);
  const ceiling = new Array(cols * rows).fill(0);
  for (let r = 2; r <= 5; r++) {
    for (let c = 2; c <= 5; c++) biomes[r * cols + c] = Biome.KelpForest;
  }
  // Rock: 2×2 block at (5..6, 0..1).
  for (const i of [5, 6, 13, 14]) {
    ceiling[i] = 3000;
    floor[i] = 2000;
  }
  // A roofed passage cell.
  ceiling[7 * cols + 7] = 700;
  floor[7 * cols + 7] = 1800;
  // A sharp authored step, for the slope rule.
  floor[7 * cols + 0] = 900;
  return { cols, rows, cellM: 250, biomes, floor, ceiling };
}

const KELP: PropSpec = {
  slug: 'env-kelp-cluster',
  footprintM: 18,
  triBudget: 400,
  density: 1.4,
  stands: [Biome.KelpForest],
  nearRock: 'any',
  maxSlopeM: 400,
  excludeRoofed: true,
  scaleJitter: [0.7, 1.3],
  worldLight: 'flora',
  swayM: 4,
};

const CRAG: PropSpec = {
  slug: 'env-rock-crag-a',
  footprintM: 30,
  triBudget: 500,
  density: 0.6,
  stands: 'rock',
  nearRock: 'any',
  maxSlopeM: Number.POSITIVE_INFINITY,
  excludeRoofed: false,
  scaleJitter: [0.8, 1.2],
  worldLight: 'none',
  swayM: 0,
};

const BOULDER: PropSpec = {
  slug: 'env-open-boulder',
  footprintM: 12,
  triBudget: 300,
  density: 0.5,
  stands: [Biome.OpenWater],
  nearRock: 'exclude',
  maxSlopeM: 300,
  excludeRoofed: true,
  scaleJitter: [0.7, 1.3],
  worldLight: 'none',
  swayM: 0,
};

const SPECS = [KELP, CRAG, BOULDER];

describe('prop placement', () => {
  it('is deterministic: same grid, same props, with the shipped registry too', () => {
    const terrain = demoTerrain();
    assert.deepEqual(placeProps(terrain, SPECS), placeProps(terrain, SPECS));
    assert.ok(placeProps(terrain, SPECS).length > 0, 'the demo scatter placed nothing');
    // The shipped registry dresses the demo grid — kelp in the kelp block,
    // crags on the rock, a boulder or two on the open ring — identically
    // every time.
    assert.deepEqual(placeProps(terrain), placeProps(terrain));
    const slugs = new Set(placeProps(terrain).map((p) => p.slug));
    assert.ok(slugs.has('env-kelp-cluster'), 'the kelp block grew no kelp');
  });

  it('moves only the props beside a ground delta — the locality guard', () => {
    // This is the reason placement hashes the cell rather than seabedSeed():
    // one collapsed span must not shuffle every prop on the map. Eligibility
    // reads a cell and its ring (nearRock, slope), so a delta may move props
    // within one cell of the change and no further.
    const before = placeProps(demoTerrain(), SPECS);
    const changed = demoTerrain();
    // A kelp cell that stands something: most of a block's cells stand
    // nothing, since its props gather in four of them (`PLACES`).
    const target = before.find((p) => p.slug === KELP.slug)!.cellIndex;
    changed.floor[target] = 2600;
    changed.biomes[target] = Biome.AbyssalTrench;
    const after = placeProps(changed, SPECS);

    const nearTarget = (index: number) => {
      const row = Math.floor(index / changed.cols) - Math.floor(target / changed.cols);
      const col = (index % changed.cols) - (target % changed.cols);
      return Math.abs(row) <= 1 && Math.abs(col) <= 1;
    };
    const settle = (list: typeof before) =>
      JSON.stringify(list.filter((p) => !nearTarget(p.cellIndex)));
    assert.equal(settle(before), settle(after), 'a delta moved props far from the change');
    assert.notEqual(
      JSON.stringify(before.filter((p) => p.cellIndex === target)),
      JSON.stringify(after.filter((p) => p.cellIndex === target)),
      'the changed cell itself never re-dressed'
    );
  });

  it('dresses only what a cell declares', () => {
    const terrain = demoTerrain();
    const isRock = (i: number) => terrain.ceiling[i]! > terrain.floor[i]!;
    const placements = placeProps(terrain, SPECS);
    let crags = 0;
    for (const p of placements) {
      // Inside its own cell — a prop never leans over a biome boundary.
      const col = Math.floor(p.xM / terrain.cellM);
      const row = Math.floor(p.yM / terrain.cellM);
      assert.equal(row * terrain.cols + col, p.cellIndex, `${p.slug} left its cell`);
      if (p.slug === CRAG.slug) {
        crags++;
        assert.ok(isRock(p.cellIndex), 'a crag stood on open water');
      } else {
        assert.ok(!isRock(p.cellIndex), `${p.slug} stood on rock`);
      }
      if (p.slug === KELP.slug) {
        assert.equal(terrain.biomes[p.cellIndex], Biome.KelpForest, 'kelp outside its biome');
        assert.notEqual(p.cellIndex, 7 * terrain.cols + 7, 'kelp under a roof');
      }
      if (p.slug === BOULDER.slug) {
        // nearRock 'exclude': no placement in the ring around the rock block.
        const r = Math.floor(p.cellIndex / terrain.cols);
        const c = p.cellIndex % terrain.cols;
        const besideRock = [5, 6, 13, 14].some((i) => {
          const rr = Math.floor(i / terrain.cols);
          const rc = i % terrain.cols;
          return Math.abs(rr - r) <= 1 && Math.abs(rc - c) <= 1;
        });
        assert.ok(!besideRock, 'a boulder hugged the mesa it was told to avoid');
      }
      assert.ok(p.scale >= 0.7 && p.scale <= 1.3, 'scale left its jitter range');
      assert.ok(p.yawRad >= 0 && p.yawRad < Math.PI * 2);
    }
    assert.ok(crags > 0, 'the rock block grew no crags at all');
  });

  it('respects the slope rule', () => {
    // The 900 m step at (row 7, col 0) makes its open neighbours' worst step
    // 1,100 m — over every spec's maxSlopeM — so nothing tall stands there.
    const terrain = demoTerrain();
    const placements = placeProps(terrain, SPECS);
    for (const p of placements) {
      if (p.slug === CRAG.slug) continue; // rock ignores slope
      const r = Math.floor(p.cellIndex / terrain.cols);
      const c = p.cellIndex % terrain.cols;
      assert.ok(
        !(Math.abs(r - 7) + Math.abs(c - 0) <= 1),
        `${p.slug} stood on the cliff step at (${r},${c})`
      );
    }
  });

  it('never exceeds the gate-6 reservation, by construction', () => {
    // A pathological registry on a big map: the caps must cut, not overflow.
    const cols = 40;
    const rows = 40;
    const terrain = {
      cols,
      rows,
      cellM: 250,
      biomes: new Array(cols * rows).fill(Biome.OpenWater),
      floor: new Array(cols * rows).fill(2000),
      ceiling: new Array(cols * rows).fill(0),
    };
    const greedy: PropSpec = { ...BOULDER, nearRock: 'any', density: 3, triBudget: 799 };
    const placements = placeProps(terrain, [greedy]);
    assert.ok(placements.length <= PROP_INSTANCE_CAP, 'instance cap breached');
    const tris = placements.length * greedy.triBudget;
    assert.ok(tris <= PROP_TRI_RESERVATION, `${tris} triangles breach the reservation`);
    assert.ok(placements.length > 0, 'the caps cut everything');
  });

  it('holds every registry row to the documented contracts', () => {
    // The rows Block 4's table lets over 800: the kelp stand, by the owner's
    // decision on #1712, the manta, one body near the eye (#1867), and the
    // wreck and the rig, one to a quarter of the chart (#2371).
    const TRI_ALLOWANCE: Record<string, number> = {
      'env-kelp-stand': 9000,
      'env-rim-manta': 4000,
      'env-wreck-hauler': 2400,
      'env-mining-rig': 2000,
    };
    // And over 60 m: the stand again, the wreck and the pipe.
    const FOOTPRINT_ALLOWANCE: Record<string, number> = {
      'env-kelp-stand': 120,
      'env-wreck-hauler': 80,
      'env-dead-pipeline': 70,
    };
    // Block 4's table is the source: env- slugs, ≤ 800 triangles, sane
    // density and jitter (the field-stood bed aside), and one row per slug. The GLBs themselves are
    // checked by hull-intake; the backend's environmentBudget test sums
    // these rows over the shipped maps.
    assert.ok(ENVIRONMENT_PROPS.length >= 14, 'the Block 4 table has fourteen rows');
    const seen = new Set<string>();
    for (const spec of ENVIRONMENT_PROPS) {
      assert.match(spec.slug, /^env-[a-z0-9-]+$/, `${spec.slug} breaks the naming convention`);
      assert.ok(!seen.has(spec.slug), `${spec.slug} is registered twice`);
      seen.add(spec.slug);
      assert.ok(
        spec.triBudget > 0 && spec.triBudget <= (TRI_ALLOWANCE[spec.slug] ?? 800),
        `${spec.slug} triangle budget`
      );
      // A row stood by the fields alone names no biome and scatters at no
      // density (#1555); every other row must dress something.
      if (spec.stands !== 'rock' && spec.stands.length === 0) {
        assert.equal(spec.density, 0, `${spec.slug} stands in no biome yet scatters`);
      } else {
        assert.ok(spec.density > 0 && spec.density <= 3, `${spec.slug} density`);
      }
      assert.ok(
        spec.footprintM > 0 && spec.footprintM <= (FOOTPRINT_ALLOWANCE[spec.slug] ?? 60),
        `${spec.slug} footprint`
      );
      const [lo, hi] = spec.scaleJitter;
      assert.ok(lo > 0 && hi >= lo && hi <= 2, `${spec.slug} scale jitter`);
      assert.ok(spec.swayM >= 0 && spec.swayM <= 10, `${spec.slug} sway`);
      // Only flora bends: a swaying rock would read as an agent.
      if (spec.swayM > 0) assert.equal(spec.worldLight, 'flora', `${spec.slug} sways but is stone`);
    }
  });

  it('licenses light only where Block 4 does', () => {
    // The table's Light column, transcribed: the coral growth in the kelp's
    // family since #1532, the nodule bed in the ore family the owner licensed
    // on #1555, and the Knights' shrine in the crystal's, whose stone it holds
    // (#2371). Everything else is 'none', the dead works among them, so intake
    // fails a glowing rock and a wreck with a lamp.
    const lit = Object.fromEntries(
      ENVIRONMENT_PROPS.filter((s) => s.worldLight !== 'none').map((s) => [s.slug, s.worldLight])
    );
    assert.deepEqual(lit, {
      'env-vent-chimney': 'vent',
      'env-kelp-cluster': 'flora',
      'env-coral-growth': 'flora',
      'env-resonance-crystal': 'crystal',
      'env-nodule-bed': 'ore',
      'env-kelp-stand': 'flora',
      'env-crystal-shrine': 'crystal',
    });
  });
});

describe('seated stones', () => {
  it('seats loose stone on open ground only, never past half its height', () => {
    // docs/art-direction.md "Silt detail and seated stones — SPEC".
    const seated = ENVIRONMENT_PROPS.filter((s) => (s.buryFraction ?? 0) > 0);
    assert.deepEqual(Object.fromEntries(seated.map((s) => [s.slug, s.buryFraction])), {
      'env-vent-basalt': 0.15,
      'env-trench-slab': 0.3,
      'env-open-boulder': 0.3,
    });
    for (const spec of seated) {
      assert.ok(spec.buryFraction! <= 0.5, `${spec.slug} sinks past half its silhouette`);
      assert.notEqual(spec.stands, 'rock', `${spec.slug} would scour ground with no silt`);
      assert.equal(spec.swayM, 0, `${spec.slug} bends, so it is not stone`);
      assert.equal(spec.worldLight, 'none', `${spec.slug} is lit, so it is not loose stone`);
    }
  });

  it('are the stones the scatter stands, each at half its footprint and in its own cell', () => {
    const terrain = demoTerrain();
    terrain.biomes[0] = Biome.ThermalVein;
    terrain.biomes[1] = Biome.AbyssalTrench;
    const source = [-2000, 600] as const;
    const seats = stoneSeats(terrain, source);
    const stones = [...scatterProps(terrain)].filter(({ spec }) => (spec.buryFraction ?? 0) > 0);
    assert.ok(seats.length > 0, 'the demo map seats nothing');
    assert.equal(seats.length, stones.length);
    seats.forEach((seat, i) => {
      const { placement, spec } = stones[i]!;
      assert.equal(seat.xM, placement.xM);
      assert.equal(seat.yM, placement.yM);
      assert.equal(seat.cellIndex, placement.cellIndex);
      assert.equal(seat.radiusM, (spec.footprintM * placement.scale) / 2);
      const col = seat.cellIndex % terrain.cols;
      const row = Math.floor(seat.cellIndex / terrain.cols);
      assert.ok(seat.xM > col * terrain.cellM && seat.xM < (col + 1) * terrain.cellM);
      assert.ok(seat.yM > row * terrain.cellM && seat.yM < (row + 1) * terrain.cellM);
      // The current runs past it away from the source (#1573).
      const [fx, fy] = seat.flow;
      assert.ok(Math.abs(Math.hypot(fx, fy) - 1) < 1e-12, 'the flow is not a unit vector');
      const away = Math.atan2(seat.yM - source[1], seat.xM - source[0]);
      assert.ok(Math.abs(Math.atan2(fy, fx) - away) < 1e-12, 'the flow runs toward the source');
    });
  });

  it('move only beside a ground delta, as the props do', () => {
    const source = [-2000, 600] as const;
    const before = stoneSeats(demoTerrain(), source);
    const changed = demoTerrain();
    const target = 1 * changed.cols + 1; // an open cell
    changed.ceiling[target] = 3000; // collapses into rock
    const after = stoneSeats(changed, source);
    const near = (index: number) =>
      Math.abs(Math.floor(index / changed.cols) - 1) <= 1 &&
      Math.abs((index % changed.cols) - 1) <= 1;
    const settle = (list: typeof before) => JSON.stringify(list.filter((s) => !near(s.cellIndex)));
    assert.equal(settle(before), settle(after), 'a delta moved a stone far from the change');
    assert.equal(after.filter((s) => s.cellIndex === target).length, 0, 'rock seats no stone');
  });
});

describe('sway weight', () => {
  it('roots the base and bends the tip', () => {
    // Quadratic in height: the holdfast never moves, the column bends rather
    // than leans, and nothing above the model's own height is asked for.
    assert.equal(swayWeight(0, 70), 0);
    assert.equal(swayWeight(70, 70), 1);
    assert.equal(swayWeight(35, 70), 0.25);
    assert.equal(swayWeight(140, 70), 1, 'weight saturates above the height');
    assert.equal(swayWeight(-5, 70), 0, 'a vertex below the base takes nothing');
    assert.equal(swayWeight(10, 0), 0, 'a flat prop has no sway at all');
  });
});

/** One biome on level ground, wide enough to hold several places. */
function plain(biome: Biome, cells = 30, floorM = 1600) {
  return {
    cols: cells,
    rows: cells,
    cellM: 250,
    biomes: new Array(cells * cells).fill(biome),
    floor: new Array(cells * cells).fill(floorM),
    ceiling: new Array(cells * cells).fill(0),
  };
}

/**
 * Props gather into places (#2373). Sorrowgate's look keeps the scatter that
 * rolls each cell alone, and names no density for a Thermal Vein, so on one it
 * is the control: the same registry, ungathered.
 */
describe('places', () => {
  const vein = plain(Biome.ThermalVein);
  const gathered = placeProps(vein);
  const even = placeProps(vein, ENVIRONMENT_PROPS, 'sorrowgate');
  const thirdNearest = (props: typeof gathered) => {
    const each = props.map(
      (a) =>
        props
          .filter((b) => b !== a)
          .map((b) => Math.hypot(a.xM - b.xM, a.yM - b.yM))
          .sort((x, y) => x - y)[2]!
    );
    return each.sort((x, y) => x - y)[Math.floor(each.length / 2)]!;
  };

  it('stands a prop among its neighbours, not a cell away from them', () => {
    assert.ok(
      thirdNearest(gathered) < thirdNearest(even) / 2,
      `${thirdNearest(gathered).toFixed(0)} m to a third neighbour, ${thirdNearest(even).toFixed(0)} m rolled evenly`
    );
  });

  it('stands as many as the even scatter did, so gathering costs nothing', () => {
    const share = gathered.length / even.length;
    assert.ok(share > 0.85 && share < 1.15, `${gathered.length} props against ${even.length}`);
  });

  it('keeps every prop inside its own cell', () => {
    for (const p of gathered) {
      const cell = Math.floor(p.yM / vein.cellM) * vein.cols + Math.floor(p.xM / vein.cellM);
      assert.equal(cell, p.cellIndex, `${p.slug} leaned over its cell's edge`);
    }
  });
});

/**
 * A marked kelp bed (#2366): stood where the room says a bed is, from the bed's
 * own values and the cells under it, whole on level kelp and inside its ring.
 */
describe('kelp beds', () => {
  const bed = { x: 2000, y: 2000, radiusM: 400 };
  const own = (terrain: ReturnType<typeof plain>, stand = BED_CLUSTERS, at = bed) =>
    [...scatterBeds(terrain, [at], stand)].map((s) => s.placement);

  it('fills a 400 m bed with clusters, and in a match with the crater’s stands too', () => {
    const terrain = plain(Biome.KelpForest, 16, 700);
    const chart = placeProps(terrain, ENVIRONMENT_PROPS, 'standard', [], [], { beds: [bed] });
    const match = placeProps(terrain, ENVIRONMENT_PROPS, 'standard', [], [], {
      beds: [bed],
      match: true,
    });
    const inBed = (slug: string, list: typeof chart) =>
      list.filter((p) => p.bed === 0 && p.slug === slug).length;
    assert.equal(inBed(BED_CLUSTERS.slug, chart), 14);
    assert.equal(inBed(BED_STANDS.slug, chart), 0, 'the chart stands none of the crater’s stands');
    assert.equal(inBed(BED_STANDS.slug, match), 13);
    assert.deepEqual(match.slice(0, chart.length), chart, 'a match moved a slot of the baseline’s');
    // Few of them light the water, or a near frame is all glow: a heart a grove.
    const lit = match.filter((p) => p.bed === 0 && p.glow !== 0);
    assert.ok(lit.length >= 3 && lit.length <= 6, `${lit.length} plants light the bed`);
    assert.ok(lit.every((p) => p.slug === BED_CLUSTERS.slug));
  });

  it('stands none of the forest’s own plants in a marked bed, on the chart or in a match', () => {
    // A bed lies down and goes dark when it opens (docs/hazards.md §4). One of
    // the forest's plants left upright and lit in its ring would say it grips.
    const terrain = plain(Biome.KelpForest, 24, 700);
    const [reach] = BED_CLUSTERS.planM;
    for (const match of [false, true]) {
      const all = placeProps(terrain, ENVIRONMENT_PROPS, 'standard', [], [], {
        beds: [bed],
        match,
      });
      const forest = all.filter((p) => p.slug === BED_CLUSTERS.slug && p.bed === undefined);
      assert.ok(forest.length > 20, `the premise: a forest round it, ${forest.length} plants`);
      const strays = forest.filter(
        (p) => Math.hypot(p.xM - bed.x, p.yM - bed.y) < bed.radiusM + reach / 2
      );
      assert.equal(strays.length, 0, `${strays.length} of the forest's stand in the bed`);
    }
  });

  it('thins the open kelp for its beds, and gives a match the rest back as single plants', () => {
    // The scatter itself, unbudgeted: a map this wide would spend past the
    // reservation, and the cut would be what the test read.
    const terrain = plain(Biome.KelpForest, 40, 700);
    const open = (openKelp: 'whole' | 'thinned' | 'returned') =>
      [...scatterProps(terrain, ENVIRONMENT_PROPS, 'standard', openKelp)].map((s) => s.placement);
    const kelp = (list: ReturnType<typeof open>) =>
      list.filter((p) => p.slug === BED_CLUSTERS.slug);
    const [whole, thinned, returned] = [open('whole'), open('thinned'), open('returned')];
    const share = kelp(thinned).length / kelp(whole).length;
    assert.ok(Math.abs(share - OPEN_KELP_SHARE) < 0.06, `it keeps ${share.toFixed(2)} of it`);
    const match = (kelp(thinned).length + returned.length) / kelp(whole).length;
    assert.ok(Math.abs(match - 1) < 0.1, `a match stands ${match.toFixed(2)} of it`);
    assert.equal(kelp(returned).length, returned.length, 'something other than kelp came back');
    // One to a cell over the whole forest, and not in its places again.
    assert.equal(new Set(returned.map((p) => p.cellIndex)).size, returned.length);
    const hearts = new Set(kelp(thinned).map((p) => p.cellIndex));
    const inPlaces = returned.filter((p) => hearts.has(p.cellIndex)).length / returned.length;
    assert.ok(inPlaces < 0.25, `${inPlaces.toFixed(2)} of it stands where the thinned does`);
    assert.ok(
      returned.every((p) => p.glow === undefined),
      'and each carries its own light'
    );
    const stone = (list: typeof whole) => list.filter((p) => p.slug !== BED_CLUSTERS.slug);
    assert.deepEqual(stone(thinned), stone(whole), 'the beds moved a prop that is not kelp');
  });

  it('grows kelp on the level part of a cell at a cliff, and never on the cliff (#2368)', () => {
    // A wall three cells wide, 1,300 m over the floor on both sides: the slope
    // rule refused every cell of it, and the Kelp Labyrinth's walls stood bare.
    const cols = 40;
    const wall = plain(Biome.OpenWater, cols, 1800);
    const top = (index: number) => {
      const col = index % cols;
      return col >= 18 && col <= 20;
    };
    for (let i = 0; i < cols * cols; i++) {
      if (!top(i)) continue;
      wall.biomes[i] = Biome.KelpForest;
      wall.floor[i] = 500;
    }
    const plants = [...scatterProps(wall)]
      .map((s) => s.placement)
      .filter((p) => p.slug === BED_CLUSTERS.slug);
    assert.ok(plants.length > 20, `${plants.length} plants on 10 km of wall`);
    assert.ok(new Set(plants.map((p) => p.cellIndex % cols)).size === 3, 'its rims as its middle');
    for (const p of plants) {
      for (const [dx, dy] of [
        [0, 0],
        [9, 0],
        [-9, 0],
        [0, 9],
        [0, -9],
      ]) {
        const floor = authoredFloorAtM(wall, p.xM + dx!, p.yM + dy!);
        assert.ok(Math.abs(floor - 500) <= BED_STEP_M, `a plant stands at ${floor.toFixed(0)} m`);
      }
    }
  });

  it('stands every plant whole on level kelp, inside the ring and clear of the next', () => {
    // A garden: a 500 m shelf with 1,300 m of water round it, so level ground
    // is the 250 m between its four cells' centres.
    const garden = plain(Biome.OpenWater, 16, 1700);
    for (const i of [7 * 16 + 7, 7 * 16 + 8, 8 * 16 + 7, 8 * 16 + 8]) {
      garden.biomes[i] = Biome.KelpForest;
      garden.floor[i] = 380;
    }
    for (const stand of [BED_CLUSTERS, BED_STANDS]) {
      const plants = own(garden, stand);
      assert.ok(plants.length >= 3, `${plants.length} ${stand.slug} on a garden`);
      for (const [i, p] of plants.entries()) {
        const [long, across] = stand.planM;
        assert.ok(Math.hypot(p.xM - bed.x, p.yM - bed.y) + long / 2 <= bed.radiusM);
        for (const other of plants.slice(i + 1)) {
          assert.ok(Math.hypot(p.xM - other.xM, p.yM - other.yM) >= stand.apartM);
        }
        const floors = [-1, 1].flatMap((u) =>
          [-1, 1].map((v) => {
            const cos = Math.cos(p.yawRad);
            const sin = Math.sin(p.yawRad);
            return authoredFloorAtM(
              garden,
              p.xM + (u * long * cos + v * across * sin) / 2,
              p.yM + (v * across * cos - u * long * sin) / 2
            );
          })
        );
        assert.ok(Math.max(...floors) - Math.min(...floors) <= BED_STEP_M, 'over the edge');
      }
    }
  });

  it('grows nothing where the bed has no kelp ground, and answers its own place alone', () => {
    assert.equal(own(plain(Biome.ThermalVein, 16)).length, 0, 'kelp grew on a vent field');
    const roofed = plain(Biome.KelpForest, 16, 700);
    roofed.ceiling.fill(300);
    assert.equal(own(roofed).length, 0, 'kelp grew under a roof');
    const terrain = plain(Biome.KelpForest, 16, 700);
    assert.deepEqual(own(terrain), own(terrain));
    const away = plain(Biome.KelpForest, 16, 700);
    away.floor[0] = 900;
    away.biomes[0] = Biome.AbyssalTrench;
    assert.deepEqual(own(away), own(terrain), 'a change outside the bed moved it');
  });
});

describe('a garden’s kelp (#2381)', () => {
  /** The Furrow's ground, as the room sends it: the garden of two missions. */
  const furrow = () => {
    const cells = paintGround(ANHOLT_FURROW_GROUND);
    return {
      cols: cells.cols,
      rows: cells.rows,
      cellM: cells.cellM,
      biomes: Array.from(cells.biomes),
      floor: Array.from(cells.floor),
      ceiling: Array.from(cells.ceiling),
    };
  };
  const dressed = (terrain: ReturnType<typeof furrow>, match = false) =>
    placeProps(terrain, ENVIRONMENT_PROPS, 'standard', [], [], { garden: true, match });
  const kelp = (list: ReturnType<typeof dressed>) =>
    list.filter((p) => p.slug === BED_CLUSTERS.slug);

  it('stands in lines down its cells, each plant level and with its own light', () => {
    const terrain = furrow();
    const garden = [...terrain.biomes.keys()].filter((i) => terrain.biomes[i] === Biome.KelpForest);
    assert.equal(garden.length, 12, 'the premise: the furrow is twelve cells');
    for (const match of [false, true]) {
      const plants = kelp(dressed(terrain, match));
      // The scatter stood two: a garden is smaller than the block its place is drawn in.
      assert.equal(plants.length, garden.length * GARDEN.PLANTS, match ? 'a match' : 'the chart');
      for (const p of plants) {
        const off = Math.abs(p.xM / terrain.cellM - Math.floor(p.xM / terrain.cellM) - 0.5);
        assert.ok(off * terrain.cellM <= GARDEN.STRAY_M, `${p.xM.toFixed(0)} is off its line`);
        assert.equal(p.glow, 1, 'a line is lit all along it');
        const floors = [-9, 0, 9].map((d) => authoredFloorAtM(terrain, p.xM + d, p.yM));
        assert.ok(Math.max(...floors) - Math.min(...floors) <= BED_STEP_M, 'a plant on the wall');
      }
    }
  });

  it('stands no plant over a step or under a roof', () => {
    const terrain = furrow();
    const at = (col: number, row: number) => row * terrain.cols + col;
    // A shelf 1,400 m over the garden in its middle, and a roof over one cell.
    terrain.floor[at(6, 8)] = 800;
    terrain.ceiling[at(8, 8)] = 1000;
    assert.equal(terrain.biomes[at(6, 8)], Biome.KelpForest, 'the premise: garden cells');
    assert.equal(terrain.biomes[at(8, 8)], Biome.KelpForest, 'the premise: garden cells');
    const plants = kelp(dressed(terrain));
    assert.ok(plants.length > 12 && plants.length < 34, `${plants.length} of 36 stand`);
    for (const p of plants) {
      assert.notEqual(p.cellIndex, at(8, 8), 'a plant under the roof');
      const floors = [-11, 0, 11].flatMap((dx) =>
        [-11, 0, 11].map((dy) => authoredFloorAtM(terrain, p.xM + dx, p.yM + dy))
      );
      const step = Math.max(...floors) - Math.min(...floors);
      assert.ok(step <= BED_STEP_M, `a plant stands over a ${step.toFixed(0)} m step`);
    }
  });

  it('reaches the layer by the map’s own name, for those two and no other', () => {
    const handed = mock.method(EnvironmentLayer.prototype, 'setGarden');
    const view = new PerspectiveView('standard');
    try {
      const maps = [...Object.keys(PLACED_GROUND), ...MAP_HEADERS.map((header) => header.id)];
      for (const mapId of maps) {
        view.setMap(mapId);
        assert.equal(handed.mock.calls.at(-1)!.arguments[0], GARDEN_MAPS.has(mapId), mapId);
      }
    } finally {
      view.destroy();
      handed.mock.restore();
    }
  });

  it('stands a furrow a mission sows as it turns, and moves no other plant', () => {
    const before = furrow();
    const after = furrow();
    // docs/mission-deep-furrow.md §11, the Second Furrow: x 2,250 to 2,750.
    const sown = (p: { xM: number }) => p.xM >= 2250;
    for (let row = 7; row < 10; row++) {
      for (let col = 9; col < 11; col++) {
        assert.equal(before.biomes[row * before.cols + col], Biome.AbyssalTrench, 'the premise');
        after.biomes[row * after.cols + col] = Biome.KelpForest;
      }
    }
    assert.equal(kelp(dressed(before)).filter(sown).length, 0);
    assert.equal(kelp(dressed(after)).filter(sown).length, 6 * GARDEN.PLANTS);
    assert.deepEqual(
      kelp(dressed(after)).filter((p) => !sown(p)),
      kelp(dressed(before)),
      'the sowing moved the first furrow'
    );
  });

  it('is two shipped maps’ by name, and nobody’s wreck lies in one', () => {
    assert.deepEqual([...GARDEN_MAPS].sort(), ['anholt-furrow', 'kell-shoulder']);
    for (const id of GARDEN_MAPS) {
      const cells = paintGround(PLACED_GROUND[id]!);
      const stood = mapProps(id);
      const lines = stood.filter((p) => p.slug === BED_CLUSTERS.slug);
      assert.ok(lines.length >= 36, `${id} stands ${lines.length} plants`);
      for (const p of stood.filter((left) => propSpec(left.slug)?.lies !== undefined)) {
        assert.notEqual(cells.biomes[p.cellIndex], Biome.KelpForest, `${id}: ${p.slug} in a line`);
      }
    }
  });
});

describe("a look's density (docs/visual-reboot.md §4)", () => {
  // Sorrowgate's regions, as docs/mission-sorrowgate.md §11 draws them.
  const inConcourse = (p: { xM: number; yM: number }) => p.xM >= 1500 && p.xM < 3500 && p.yM < 750;
  const inCourt = (p: { xM: number; yM: number }) =>
    ((p.xM - 1750) / 750) ** 2 + ((p.yM - 2250) / 500) ** 2 <= 1 && p.yM < 3000;

  it('dresses the prologue ground past the bare court and Concourse (#1532)', () => {
    const standard = mapProps('sorrowgate');
    const prologue = mapProps('sorrowgate', 'sorrowgate');
    assert.ok(prologue.filter(inConcourse).length >= 5, 'the terminus carries ruins');
    assert.ok(prologue.filter(inCourt).length > standard.filter(inCourt).length);
    const tris = prologue.reduce((sum, p) => sum + propSpecTris(p.slug), 0);
    assert.ok(prologue.length < PROP_INSTANCE_CAP && tris < PROP_TRI_RESERVATION, `${tris} tris`);
  });

  it('keeps every standard placement where it was', () => {
    assert.deepEqual(LOOK_DENSITY.standard, {});
    const terrain = {
      cols: 4,
      rows: 1,
      cellM: 250,
      biomes: [Biome.CoralRuins, Biome.ThermalVein, Biome.AbyssalTrench, Biome.KelpForest],
      floor: [1600, 1600, 2400, 600],
      ceiling: [0, 0, 0, 0],
    };
    assert.deepEqual(placeProps(terrain, ENVIRONMENT_PROPS, 'standard'), placeProps(terrain));
  });

  it('leaves the ground the look was accepted on where it stood', () => {
    // Sorrowgate's frames were accepted camera by camera on this scatter
    // (docs/sorrowgate-arch-study.md), so the places every other map gathers
    // into (`PLACES`) are not for it. The digest is of the scatter as #1532
    // left it: a change to it moves a frame the owner has accepted.
    assert.deepEqual(Object.keys(LOOK_DENSITY.sorrowgate).map(Number).sort(), [
      Biome.AbyssalTrench,
      Biome.CoralRuins,
    ]);
    const scatter = mapProps('sorrowgate', 'sorrowgate')
      .map(
        (p) =>
          `${p.slug} ${p.xM.toFixed(2)} ${p.yM.toFixed(2)} ${p.yawRad.toFixed(4)} ${p.scale.toFixed(4)}`
      )
      .join('\n');
    assert.equal(
      createHash('sha256').update(scatter).digest('hex'),
      '06a57ee4e59adeb16c8effb0f3080e4899bea9f7e5c174945d597c050a1491d6'
    );
  });
});

function propSpecTris(slug: string): number {
  return ENVIRONMENT_PROPS.find((spec) => spec.slug === slug)!.triBudget;
}

/**
 * A resource field's ore (#1555): stood at the fields the room publishes,
 * from the field's own values alone, inside its rim, first in the spend. The
 * bed model is a GLB and is reviewed by screenshot; this holds the placement.
 */
describe('field placement', () => {
  const fields: ResourceNodeInfo[] = [
    { id: 1, x: 900, y: 900, kind: ResourceKind.Nodule, depth: 600, initialAmount: 3000 },
    {
      id: 2,
      x: 1200,
      y: 1700,
      kind: ResourceKind.ResonanceCrystal,
      depth: 2400,
      initialAmount: 900,
    },
  ];

  it('stands each kind its own prop, inside the rim the chart draws, deterministically', () => {
    const terrain = demoTerrain();
    const placed = [...scatterFields(terrain, fields)].map((f) => f.placement);
    assert.deepEqual(
      placed,
      [...scatterFields(terrain, fields)].map((f) => f.placement)
    );
    for (const field of fields) {
      const own = placed.filter(
        (p) => Math.hypot(p.xM - field.x, p.yM - field.y) <= fieldRadiusM(field)
      );
      assert.equal(own.length, FIELD_STAND[field.kind].count, `field ${field.id} stands short`);
      for (const p of own) assert.equal(p.slug, FIELD_PROP_SLUG[field.kind]);
    }
    assert.equal(
      placed.length,
      fields.reduce((n, f) => n + FIELD_STAND[f.kind].count, 0)
    );
  });

  it('reads the map and not the match: another place is another pattern, another id the same', () => {
    const terrain = demoTerrain();
    const [a] = fields;
    // An entity id is the match's; a field keyed on it would rearrange from
    // one match to the next on the same map.
    const otherId = { ...a!, id: 9 };
    const moved = { ...a!, x: a!.x + 40 };
    const pattern = (field: ResourceNodeInfo) =>
      JSON.stringify([...scatterFields(terrain, [field])].map((f) => f.placement));
    assert.equal(pattern(a!), pattern(otherId));
    assert.notEqual(pattern(a!), pattern(moved));
  });

  it('skips ore that would stand on rock or off the map', () => {
    const terrain = demoTerrain();
    // The 2×2 rock block at (5..6, 0..1): x 1250–1750, y 0–500.
    const onRock: ResourceNodeInfo = { ...fields[0]!, id: 3, x: 1500, y: 250, initialAmount: 1500 };
    const offMap: ResourceNodeInfo = { ...fields[0]!, id: 4, x: -400, y: -400 };
    assert.equal([...scatterFields(terrain, [onRock])].length, 0, 'ore stood in a wall');
    assert.equal([...scatterFields(terrain, [offMap])].length, 0, 'ore stood off the map');
  });

  it('spends the reservation on the fields first, then the biome scatter', () => {
    const terrain = demoTerrain();
    const fieldCount = fields.reduce((n, f) => n + FIELD_STAND[f.kind].count, 0);
    const placements = placeProps(terrain, ENVIRONMENT_PROPS, 'standard', fields);
    const slugs = new Set(Object.values(FIELD_PROP_SLUG));
    assert.ok(
      placements.slice(0, fieldCount).every((p) => slugs.has(p.slug)),
      'a field was not first'
    );
    assert.ok(placements.length > fieldCount, 'the scatter stood nothing after the fields');
    // The bed is never scattered by biome: without a field, none stands.
    assert.ok(
      placeProps(terrain).every((p) => p.slug !== FIELD_PROP_SLUG[ResourceKind.Nodule]),
      'a bed stood with no field to stand in'
    );
  });
});
