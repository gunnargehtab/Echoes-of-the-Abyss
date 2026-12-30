/**
 * The partial seabed rebake (#434): a shaded rectangle of cells is, pixel for
 * pixel, the same rectangle of a full bake. The view stands on this — a ground
 * delta re-shades the touched cells and a ring onto the canvas the full bake
 * made, and if the two ever disagreed the seam would show.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, SEABED_DETAIL } from '@echoes/shared';
import {
  lightSeabed,
  SEABED_PX_PER_CELL,
  seabedRange,
  seabedSeed,
  shadeSeabed,
  stoneScourGain,
  type CellRect,
} from '../src/game/seabed.ts';
import { stoneSeats, type StoneSeat } from '../src/game/environment.ts';
import { litGroundSurface } from '../src/game/litGround.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';

/** A 6×5 map with a plateau, a trench, rock, and two biomes. */
function demoTerrain(): TerrainPayload {
  const cols = 6;
  const rows = 5;
  const biomes = new Array(cols * rows).fill(Biome.OpenWater);
  const floor = new Array(cols * rows).fill(1800);
  const ceiling = new Array(cols * rows).fill(0);
  floor[0] = 500;
  floor[7] = 2400;
  floor[8] = 2600;
  ceiling[15] = 3000; // rock
  floor[15] = 1800;
  ceiling[16] = 3000;
  floor[16] = 1800;
  biomes[20] = Biome.ThermalVein;
  biomes[21] = Biome.ThermalVein;
  biomes[27] = Biome.AbyssalTrench;
  return { cols, rows, cellM: 250, biomes, floor, ceiling };
}

/**
 * Ground that seats a stone whatever the layout: the same 6×5 cells, the east
 * half trench. The demo map seated one by luck, and a new layout
 * (environment.ts `PLACES.SALT`) left it none; this seats four or more in every
 * one of 600 layouts tried.
 */
function stonyTerrain(): TerrainPayload {
  const terrain = { ...demoTerrain(), ceiling: new Array(30).fill(0) };
  const east = (i: number) => i % terrain.cols >= terrain.cols / 2;
  return {
    ...terrain,
    biomes: terrain.biomes.map((_, i) => (east(i) ? Biome.AbyssalTrench : Biome.OpenWater)),
    floor: terrain.floor.map((_, i) => (east(i) ? 2600 : 1800)),
  };
}

function sliceOf(
  full: Uint8ClampedArray | Uint8Array,
  fullW: number,
  rect: CellRect
): Uint8ClampedArray {
  const P = SEABED_PX_PER_CELL;
  const x0 = rect.col0 * P;
  const y0 = rect.row0 * P;
  const w = (rect.col1 - rect.col0 + 1) * P;
  const h = (rect.row1 - rect.row0 + 1) * P;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    out.set(full.subarray(((y0 + y) * fullW + x0) * 4, ((y0 + y) * fullW + x0 + w) * 4), y * w * 4);
  }
  return out;
}

describe('seabed region shading', () => {
  const terrain = demoTerrain();
  const seed = seabedSeed(terrain);
  const range = seabedRange(terrain);
  const whole = { col0: 0, row0: 0, col1: terrain.cols - 1, row1: terrain.rows - 1 };
  const full = shadeSeabed(terrain, seed, range, whole);

  it('covers the whole canvas when asked for every cell', () => {
    assert.equal(full.x, 0);
    assert.equal(full.y, 0);
    assert.equal(full.w, terrain.cols * SEABED_PX_PER_CELL);
    assert.equal(full.h, terrain.rows * SEABED_PX_PER_CELL);
    assert.equal(full.data.length, full.w * full.h * 4);
  });

  it('shades an interior rectangle exactly as the full bake does', () => {
    const rect = { col0: 1, row0: 1, col1: 3, row1: 2 };
    const part = shadeSeabed(terrain, seed, range, rect);
    assert.equal(part.x, SEABED_PX_PER_CELL);
    assert.equal(part.y, SEABED_PX_PER_CELL);
    assert.deepEqual(part.data, sliceOf(full.data, full.w, rect));
  });

  it('shades a rectangle on the map edge, rock included, exactly as the full bake does', () => {
    // Rock at cells 15 and 16 (row 2, cols 3–4); the rectangle runs off the
    // east edge, where the clamp has to read the edge pixel as itself.
    const rect = { col0: 3, row0: 2, col1: 5, row1: 4 };
    const part = shadeSeabed(terrain, seed, range, rect);
    assert.deepEqual(part.data, sliceOf(full.data, full.w, rect));
  });

  it('clamps a rectangle that reaches past the map to the map', () => {
    const part = shadeSeabed(terrain, seed, range, { col0: -1, row0: -1, col1: 0, row1: 0 });
    assert.equal(part.x, 0);
    assert.equal(part.y, 0);
    assert.equal(part.w, SEABED_PX_PER_CELL);
    assert.equal(part.h, SEABED_PX_PER_CELL);
    assert.deepEqual(part.data, sliceOf(full.data, full.w, { col0: 0, row0: 0, col1: 0, row1: 0 }));
  });

  it('a delta re-shaded with the join range and seed matches a full bake on the same terms', () => {
    const changed = demoTerrain();
    changed.floor[9] = 2700;
    changed.ceiling[10] = 3000; // a span collapses into rock
    const after = shadeSeabed(changed, seed, range, whole);
    const touched = { col0: 3, row0: 1, col1: 4, row1: 1 };
    const ring = {
      col0: touched.col0 - 1,
      row0: touched.row0 - 1,
      col1: touched.col1 + 1,
      row1: touched.row1 + 1,
    };
    const part = shadeSeabed(changed, seed, range, ring);
    assert.deepEqual(part.data, sliceOf(after.data, after.w, ring));
    // And outside the ring nothing moved, which is why the ring is enough.
    const far = { col0: 0, row0: 3, col1: 5, row1: 4 };
    assert.deepEqual(sliceOf(after.data, after.w, far), sliceOf(full.data, full.w, far));
  });
});

describe('the scour round a seated stone', () => {
  const cell = { x0: 0, y0: 0, x1: 250, y1: 250 };
  const seat: StoneSeat = { xM: 125, yM: 125, radiusM: 6, cellIndex: 0, flow: [0, 1] };
  const reach = SEABED_DETAIL.STONE_SCOUR_REACH;
  const lee = SEABED_DETAIL.STONE_SCOUR_LEE;

  it('darkens only, deepest at and under the stone, and recovers by its reach', () => {
    const deepest = SEABED_DETAIL.STONE_SCOUR_GAIN;
    assert.ok(Math.abs(stoneScourGain(125, 125, seat, cell) - deepest) < 1e-12);
    assert.ok(Math.abs(stoneScourGain(125 + 6, 125, seat, cell) - deepest) < 1e-12);
    assert.equal(stoneScourGain(125 + 6 * reach, 125, seat, cell), 1);
    assert.equal(stoneScourGain(125, 125 - 6 * reach, seat, cell), 1, 'up-current');
    for (let i = 0; i < 2000; i++) {
      const g = stoneScourGain((i * 7.31) % 250, (i * 13.7) % 250, seat, cell);
      assert.ok(g >= deepest - 1e-12 && g <= 1, `gain ${g} leaves [${deepest}, 1]`);
    }
    // A full-strength authored face darkens to 0.58; a scour is a shallower dip.
    assert.ok(deepest > 0.58);
  });

  it('trails down its own current, the same scour turned (#1573)', () => {
    // A current running east-north-east turns the south-running scour with it:
    // each point keeps its distance down and across the flow, and its gain.
    const [fx, fy] = [Math.cos(-0.4), Math.sin(-0.4)];
    const turned: StoneSeat = { ...seat, flow: [fx, fy] };
    for (let i = 0; i < 400; i++) {
      const across = ((i * 7.31) % 30) - 15;
      const down = ((i * 13.7) % 40) - 15;
      const south = stoneScourGain(125 + across, 125 + down, seat, cell);
      const x = 125 + down * fx + across * fy;
      const y = 125 + down * fy - across * fx;
      assert.ok(
        Math.abs(stoneScourGain(x, y, turned, cell) - south) < 1e-9,
        `at ${across}, ${down}`
      );
    }
  });

  it('runs further on the lee, here the south side, where the current drops its silt', () => {
    const across = 6 * (1 + (reach - 1) / 2);
    assert.ok(
      stoneScourGain(125, 125 + across, seat, cell) < stoneScourGain(125, 125 - across, seat, cell)
    );
    assert.ok(stoneScourGain(125, 125 + 6 * reach * lee * 0.95, seat, cell) < 1);
    assert.equal(stoneScourGain(125, 125 + 6 * reach * lee, seat, cell), 1);
  });

  it('never leaves its own cell, fading to nothing at the edge', () => {
    const edge: StoneSeat = { xM: 4, yM: 125, radiusM: 6, cellIndex: 0, flow: [0, 1] };
    assert.equal(stoneScourGain(0, 125, edge, cell), 1);
    assert.equal(stoneScourGain(-3, 125, edge, cell), 1);
    assert.ok(stoneScourGain(4, 125, edge, cell) < 1, 'the stone itself still scours');
  });
});

/** The pixels a lit bake hands the light, and a bake of any rectangle over them. */
function litBake(terrain: TerrainPayload) {
  const { bake } = litGroundSurface(terrain, 1);
  const seed = seabedSeed(terrain);
  const range = seabedRange(terrain);
  const whole = { col0: 0, row0: 0, col1: terrain.cols - 1, row1: terrain.rows - 1 };
  return {
    bake,
    w: terrain.cols * SEABED_PX_PER_CELL,
    h: terrain.rows * SEABED_PX_PER_CELL,
    light: (
      ground: TerrainPayload,
      stones: readonly StoneSeat[] = [],
      eroded?: { rockTopM: number },
      rect: CellRect = whole
    ) => lightSeabed(bake, ground, seed, range, rect, stones, { eroded }),
  };
}

describe('the bake with seated stones', () => {
  const terrain = stonyTerrain();
  const bare = litBake(terrain);
  bare.light(terrain);
  // A current from the west, so the scours trail east, off the map's axes.
  const source = [-2000, 600] as const;
  const stones = stoneSeats(terrain, source);
  const seated = litBake(terrain);
  seated.light(terrain, stones);
  const P = SEABED_PX_PER_CELL;

  it('hides light only in the cells a stone stands in, and only ever hides it', () => {
    assert.ok(stones.length > 0, 'the stony ground seats no stone');
    const holding = new Set(stones.map((s) => s.cellIndex));
    // The relief's second byte is what the light keeps there (litGround.ts).
    let scoured = 0;
    for (let py = 0; py < bare.h; py++) {
      for (let px = 0; px < bare.w; px++) {
        const index = Math.floor(py / P) * terrain.cols + Math.floor(px / P);
        const kept = (py * bare.w + px) * 4 + 1;
        const [with_, without] = [seated.bake.relief[kept]!, bare.bake.relief[kept]!];
        if (!holding.has(index)) assert.equal(with_, without);
        else assert.ok(with_ <= without, 'a scour brightened the ground');
        if (with_ < without) scoured++;
      }
    }
    assert.ok(scoured > 0, 'no stone scoured anything');
    assert.deepEqual(seated.bake.albedo, bare.bake.albedo, 'the fill is what it was');
  });

  it('rebakes a delta and its ring exactly as a full bake with the new stones would', () => {
    // Collapse the cell a stone stands in: its seat goes, and with it the
    // scour. The ring's rebake must equal a full bake on the new seats, and
    // every cell outside the ring must be the old seated bake's.
    const seatedCell = stones[0]!.cellIndex;
    const changed = stonyTerrain();
    changed.ceiling[seatedCell] = 3000;
    const after = stoneSeats(changed, source);
    assert.ok(
      !after.some((s) => s.cellIndex === seatedCell),
      'the delta left the stone standing, so it tests nothing'
    );
    const full = litBake(terrain);
    full.light(changed, after);
    const col = seatedCell % terrain.cols;
    const row = Math.floor(seatedCell / terrain.cols);
    const ring = {
      col0: Math.max(0, col - 1),
      row0: Math.max(0, row - 1),
      col1: Math.min(terrain.cols - 1, col + 1),
      row1: Math.min(terrain.rows - 1, row + 1),
    };
    const part = litBake(terrain);
    part.light(changed, after, undefined, ring);
    for (const of of ['albedo', 'relief'] as const) {
      assert.deepEqual(sliceOf(part.bake[of], part.w, ring), sliceOf(full.bake[of], full.w, ring));
      for (let r = 0; r < terrain.rows; r++) {
        for (let c = 0; c < terrain.cols; c++) {
          if (c >= ring.col0 && c <= ring.col1 && r >= ring.row0 && r <= ring.row1) continue;
          const cell = { col0: c, row0: r, col1: c, row1: r };
          assert.deepEqual(
            sliceOf(full.bake[of], full.w, cell),
            sliceOf(seated.bake[of], seated.w, cell),
            `cell ${r * terrain.cols + c} moved outside the ring`
          );
        }
      }
    }
  });
});

/**
 * The free-water study's eroded edges in the bake (docs/free-water-slice.md
 * §9, "Crater walls"): the light finds the surface the heightfield stands
 * on, and a rectangle of it is still the full bake's rectangle, so a ground
 * delta under the study rebakes without a seam.
 */
describe('the eroded bake', () => {
  const terrain = demoTerrain();
  const eroded = { rockTopM: Math.max(0, seabedRange(terrain).shallowest - 150) };

  it('lights a rectangle, rock included, exactly as the full eroded bake does', () => {
    const [full, part] = [litBake(terrain), litBake(terrain)];
    const rect = { col0: 2, row0: 1, col1: 5, row1: 3 };
    full.light(terrain, [], eroded);
    part.light(terrain, [], eroded, rect);
    for (const of of ['albedo', 'relief'] as const) {
      assert.deepEqual(sliceOf(part.bake[of], part.w, rect), sliceOf(full.bake[of], full.w, rect));
    }
  });

  it('is a different ground from the authored step', () => {
    const [plain, study] = [litBake(terrain), litBake(terrain)];
    plain.light(terrain);
    study.light(terrain, [], eroded);
    let differ = 0;
    for (let i = 0; i < plain.bake.relief.length; i += 4) {
      const at = (k: number) => plain.bake.relief[i + k] !== study.bake.relief[i + k];
      if (at(0) || at(1) || at(2)) differ++;
    }
    assert.ok(differ > 1000, `${differ} pixels differ under the study`);
  });
});
