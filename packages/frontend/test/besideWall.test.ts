/**
 * Where something in the water is drawn when a wall is drawn over it
 * (besideWall.ts; docs/art-direction.md, "Camera & Projection"; #2453).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEPTH_VISUAL_M_PER_M, FOLLOW_FLOOR } from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import { homeCellIndex, isRock } from '../src/game/authoredFloor.ts';
import { BESIDE_WALL, standBesideWall } from '../src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  onTriangles,
  type HeightGrid,
} from '../src/game/perspectiveTerrain.ts';
import { BIOME_RELIEF, ERODED_MAPS, ROCK_RELIEF } from '../src/game/seabed.ts';

type Terrain = Parameters<typeof buildHeightGrid>[0];
const { OVER_M, PER_M, REACH_M } = BESIDE_WALL;

/** A map on its authored steps, and as it is drawn worn where that is another ground. */
function grounds(): { name: string; terrain: Terrain; grid: HeightGrid }[] {
  return [...MAPS, ...MISSION_MAPS].flatMap((map) => {
    const terrain = terrainFor(map).serialize();
    const plain = { name: map.id, terrain, grid: buildHeightGrid(terrain) };
    if (!ERODED_MAPS.has(map.id)) return [plain];
    const worn = buildHeightGrid(terrain, undefined, undefined, true, false, true);
    return [plain, { name: `${map.id}, worn`, terrain, grid: worn }];
  });
}
const GROUNDS = grounds();

/** How far the ground is drawn over a keel there, with none of its bumps, metres as drawn. */
const over = (grid: HeightGrid, x: number, y: number, depthM: number) =>
  onTriangles(grid, grid.bare!, x, y) - depthToWorldY(depthM);

/** Where a hull there is drawn. */
function drawn({ grid }: { grid: HeightGrid }, x: number, y: number, depthM: number) {
  const at = { x, y };
  standBesideWall(grid, at, depthToWorldY(depthM));
  return at;
}

/**
 * Every place a hull may be, on a lattice, at each depth that says something: two in open
 * water, the one a hull sent along the floor keeps, and three set by the ground drawn there,
 * where a hull is about to be moved, and just has been.
 */
function* waters({ terrain, grid }: (typeof GROUNDS)[number], pitchM: number) {
  const { cols, rows, cellM, floor, ceiling } = terrain;
  for (let y = pitchM / 2; y < rows * cellM; y += pitchM) {
    for (let x = pitchM / 2; x < cols * cellM; x += pitchM) {
      const cell = homeCellIndex(terrain, x, y);
      if (isRock(terrain, cell)) continue;
      const top = ceiling[cell]!;
      const low = Math.max(top, floor[cell]! - FOLLOW_FLOOR.CLEARANCE_M);
      const under = (overM: number) =>
        (overM - onTriangles(grid, grid.bare!, x, y)) / DEPTH_VISUAL_M_PER_M;
      const depths = [top + (low - top) * 0.4, top + (low - top) * 0.8, low];
      for (const depthM of [...depths, under(OVER_M - 0.1), under(OVER_M + 2), under(OVER_M + 10)])
        if (depthM >= top && depthM <= low) yield { x, y, depthM, cell, low };
    }
  }
}

describe('a hull beside a wall that is drawn over it (#2453)', () => {
  it('goes by the ground the mesh draws, rock and all, with only its bumps left out', () => {
    // What a bump may be, metres as drawn: the roughest ground's, or a crag's on rock.
    const bumpM = depthToWorldY(
      -Math.max(...Object.values(BIOME_RELIEF).map((r) => r.amplitudeM), ROCK_RELIEF.amplitudeM)
    );
    for (const { name, grid } of GROUNDS) {
      let [sum, most] = [0, 0];
      grid.y.forEach((y, i) => {
        const bump = y - grid.bare![i]!;
        sum += bump;
        most = Math.max(most, Math.abs(bump));
      });
      const mean = sum / grid.y.length;
      assert.ok(most <= bumpM + 0.01, `${name}: a bump of ${most.toFixed(1)} m, for ${bumpM}`);
      assert.ok(Math.abs(mean) < 3, `${name}: its bumps come to ${mean.toFixed(1)} m`);
    }
  });

  it('is drawn beside the wall, near its own place, on every shipped map', () => {
    // A hull is slid as far as its lift is worth, so it may be left this much of it.
    const worthM = OVER_M + REACH_M / PER_M;
    let [moved, stayed] = [0, 0];
    for (const ground of GROUNDS) {
      const { name, grid } = ground;
      for (const { x, y, depthM } of waters(ground, 35)) {
        const at = drawn(ground, x, y, depthM);
        const where = `${name} at ${x}, ${y}, ${depthM.toFixed(0)} m deep`;
        const was = over(grid, x, y, depthM);
        if (was <= OVER_M) {
          stayed++;
          assert.deepEqual([at.x, at.y], [x, y], `${where}: in clear water, and moved`);
          continue;
        }
        moved++;
        const left = over(grid, at.x, at.y, depthM);
        const most = was > worthM ? OVER_M : worthM;
        assert.ok(left <= most + 0.01, `${where}: ${left.toFixed(0)} m under the ground`);
        const off = Math.hypot(at.x - x, at.y - y);
        assert.ok(off <= REACH_M, `${where}: drawn ${off.toFixed(0)} m off`);
        const inside = at.x >= 0 && at.y >= 0 && at.x <= grid.widthM && at.y <= grid.heightM;
        assert.ok(inside, `${where}: drawn off the map`);
        if (left > OVER_M) continue;
        // So a ring asked for from where its hull is drawn is laid there too.
        const again = drawn(ground, at.x, at.y, depthM);
        const slid = Math.hypot(again.x - at.x, again.y - at.y);
        assert.ok(slid < 0.2, `${where}: moved ${slid.toFixed(1)} m again`);
      }
    }
    assert.ok(moved > 20_000 && stayed > moved, `the premise: ${moved} moved, ${stayed} did not`);
  });

  it('slides beside the wall as its hull sails and dives, and is not thrown there', () => {
    // What cannot be smooth is where one clear water gives way to another, round a corner.
    let [steps, thrown] = [0, 0];
    for (const ground of GROUNDS) {
      for (const { x, y, depthM, cell, low } of waters(ground, 35)) {
        const from = drawn(ground, x, y, depthM);
        // 2 m of its way: a sixtieth of a second for the fastest hull, and a sixth of one diving.
        for (const [dx, dy, down] of [
          [2, 0, 0],
          [0, 2, 0],
          [0, 0, 2],
        ] as const) {
          if (homeCellIndex(ground.terrain, x + dx, y + dy) !== cell) continue;
          if (depthM + down > low) continue;
          const to = drawn(ground, x + dx, y + dy, depthM + down);
          const [was, is] = [
            { x: from.x - x, y: from.y - y },
            { x: to.x - x - dx, y: to.y - y - dy },
          ];
          if (Math.hypot(was.x, was.y) + Math.hypot(is.x, is.y) === 0) continue;
          steps++;
          if (Math.hypot(is.x - was.x, is.y - was.y) > 10) thrown++;
        }
      }
    }
    assert.ok(steps > 200_000, `the premise: ${steps} steps in water a wall is drawn over`);
    assert.ok(thrown < steps / 10_000, `${thrown} of ${steps} steps threw a hull over 10 m aside`);
  });

  it('is brought out of ground that it is in, to the water beside it, on every shipped map', () => {
    // A vent's blast throws a hull there, and the ground closes over one (docs/systems-depth.md
    // §2). It is raised out at its ascent rate, which takes a minute and more in deep water.
    const PLACES = [20, 80].flatMap((intoM) => [-60, 60].map((alongM) => ({ intoM, alongM })));
    let [caught, inRock, kept] = [0, 0, 0];
    for (const ground of GROUNDS) {
      const { name, terrain, grid } = ground;
      const { cols, rows, cellM, floor, ceiling } = terrain;
      for (let cell = 0; cell < cols * rows; cell++) {
        const [col, row] = [cell % cols, Math.floor(cell / cols)];
        const rock = isRock(terrain, cell);
        const middle = { x: (col + 0.5) * cellM, y: (row + 0.5) * cellM };
        const topM = -onTriangles(grid, grid.bare!, middle.x, middle.y) / DEPTH_VISUAL_M_PER_M;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const beside = (row + dy) * cols + col + dx;
          if (col + dx < 0 || col + dx >= cols || row + dy < 0 || row + dy >= rows) continue;
          if (isRock(terrain, beside)) continue;
          // As deep as the water beside it has one that sails its floor, and halfway.
          const low = floor[beside]! - FOLLOW_FLOOR.CLEARANCE_M;
          for (const depthM of [(ceiling[beside]! + low) / 2, low]) {
            // Far enough under that ground's top to be worth the whole way.
            if ((depthM - topM) * DEPTH_VISUAL_M_PER_M < 25) continue;
            for (const { intoM, alongM } of PLACES) {
              const x = middle.x + dx * (cellM / 2 - intoM) + (dx === 0 ? alongM : 0);
              const y = middle.y + dy * (cellM / 2 - intoM) + (dy === 0 ? alongM : 0);
              const at = drawn(ground, x, y, depthM);
              caught++;
              if (rock) inRock++;
              // The view stands what is over rock's own cell on its top, on a plain ground.
              const plain = grid.turned === undefined;
              const still = plain && isRock(terrain, homeCellIndex(terrain, at.x, at.y));
              const where = `${name} at ${x}, ${y}, ${depthM.toFixed(0)} m deep`;
              assert.ok(!still, `${where}: in the rock still, at ${at.x}, ${at.y}`);
              if (over(grid, at.x, at.y, depthM) > OVER_M + 0.01) kept++;
            }
          }
        }
      }
    }
    assert.ok(caught > 10_000 && inRock > 300, `the premise: ${caught} caught, ${inRock} in rock`);
    assert.ok(kept < caught / 100, `${kept} of ${caught} left under the ground`);
  });

  it('is drawn in the middle of a pit one cell wide, under a wall on every side', () => {
    const [cols, cellM] = [9, 250];
    const floor = Array.from({ length: cols * cols }, (_, i) => (i === 40 ? 2600 : 700));
    const terrain: Terrain = {
      cols,
      rows: cols,
      cellM,
      floor,
      ceiling: floor.map(() => 0),
      biomes: floor.map(() => 0),
    };
    const pit = { grid: buildHeightGrid(terrain) };
    const middle = 4.5 * cellM;
    for (const [dx, dy] of [
      [100, 0],
      [-110, 30],
      [60, -90],
    ] as const) {
      const at = drawn(pit, middle + dx, middle + dy, 2600 - FOLLOW_FLOOR.CLEARANCE_M);
      const off = Math.hypot(at.x - middle, at.y - middle);
      assert.ok(off < 6, `drawn ${off.toFixed(0)} m off its middle`);
    }
  });
});
