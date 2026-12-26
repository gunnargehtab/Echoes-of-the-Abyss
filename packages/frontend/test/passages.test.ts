/**
 * Roofed passages in the conn view (#1105): docs/three-layer-ocean.md §5 and
 * docs/art-direction.md "Reading the Sea Floor".
 *
 * What these hold is the shape the two sections promise, not how it looks:
 * a passage is one route mouth to mouth along its own axis, its roof is stone
 * clear of its ceiling, a mouth is a lintel stopping at the ceiling with the hole
 * beneath it, a side against shallower ground is closed down to the
 * heightfield, and only a hull under the ceiling opens a roof. The picture is
 * the run-game screenshot's to review.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome } from '@echoes/shared';
import {
  buildRoofGeometry,
  ERODED_BROW,
  isRoofed,
  roofedPassages,
  roofOver,
  roofSurfaceDepthM,
  roofTopDepthM,
  ROOF_OPEN_OPACITY,
} from '../src/game/passages.ts';
import {
  buildHeightGrid,
  DEPTH_VISUAL_M_PER_M,
  depthToWorldY,
  ERODED_VERTS_PER_CELL,
  rockSurfaceDepthM,
  ROCK_RISE_ABOVE_SHALLOWEST_M,
  rockTopDepthM,
  VERTS_PER_CELL,
} from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import { terrainFor } from '../../backend/src/sim/maps/index.ts';
import { FREE_WATER_SLICE } from '../../backend/src/sim/maps/freeWaterSlice.ts';

const CELL = 250;

/**
 * An 8×6 map shaped like the Ventfront's flanking slot: a shallow divider
 * (cols 3–5, floor 380) with an east–west tunnel bored through it (rows 2–3,
 * ceiling 520, floor 1400), open water at 1,800 m either side, and one rock
 * cell north of the divider.
 */
function slotTerrain(): TerrainPayload {
  const cols = 8;
  const rows = 6;
  const biomes = new Array(cols * rows).fill(Biome.OpenWater);
  const floor = new Array(cols * rows).fill(1800);
  const ceiling = new Array(cols * rows).fill(0);
  for (let row = 0; row < rows; row++) {
    for (let col = 3; col <= 5; col++) {
      const i = row * cols + col;
      biomes[i] = Biome.CoralRuins;
      floor[i] = 380;
      if (row === 2 || row === 3) {
        ceiling[i] = 520;
        floor[i] = 1400;
      }
    }
  }
  floor[0 * cols + 4] = 2000;
  ceiling[0 * cols + 4] = 3000; // rock
  return { cols, rows, cellM: CELL, biomes, floor, ceiling };
}

/** A north–south passage three cells wide and six long, like the Kelp Labyrinth's. */
function wallTerrain(): TerrainPayload {
  const cols = 6;
  const rows = 10;
  const biomes = new Array(cols * rows).fill(Biome.OpenWater);
  const floor = new Array(cols * rows).fill(2000);
  const ceiling = new Array(cols * rows).fill(0);
  for (let row = 2; row <= 7; row++) {
    for (let col = 1; col <= 3; col++) {
      ceiling[row * cols + col] = 700;
      floor[row * cols + col] = 1800;
    }
  }
  return { cols, rows, cellM: CELL, biomes, floor, ceiling };
}

describe('roofed passages', () => {
  it('groups roofed cells by shared edges, never rock or open water', () => {
    const terrain = slotTerrain();
    const { list, of } = roofedPassages(terrain);
    assert.equal(list.length, 1, 'the slot is one passage');
    assert.deepEqual(list[0]!.cells, [19, 20, 21, 27, 28, 29]);
    assert.equal(of[4], -1, 'rock is not a passage');
    assert.equal(of[0], -1, 'open water is not a passage');
    assert.ok(!isRoofed(terrain, 4) && !isRoofed(terrain, 0) && isRoofed(terrain, 19));
  });

  it('splits two passages that only touch at a corner', () => {
    const terrain = slotTerrain();
    const ceiling = [...terrain.ceiling];
    const floor = [...terrain.floor];
    // A one-cell pocket diagonal to the slot's north-east corner.
    ceiling[1 * 8 + 6] = 600;
    floor[1 * 8 + 6] = 1800;
    const { list } = roofedPassages({ ...terrain, ceiling, floor });
    assert.equal(list.length, 2, 'a hull cannot cross a corner, so neither can a route');
  });

  it('runs the route mouth to mouth along the passage, whichever way it lies', () => {
    const slot = roofedPassages(slotTerrain()).list[0]!.route;
    assert.deepEqual(slot[0], { xM: 3 * CELL, yM: 3 * CELL }, 'west mouth, mid-slot');
    assert.deepEqual(slot.at(-1), { xM: 6 * CELL, yM: 3 * CELL }, 'east mouth, mid-slot');
    assert.ok(
      slot.every((p) => p.yM === 3 * CELL),
      'an east-west slot runs east-west'
    );

    // The defect #1105 names: the old line ran east-west over every roofed
    // cell, so a north-south passage read as hatching across itself.
    const wall = roofedPassages(wallTerrain()).list[0]!.route;
    assert.deepEqual(wall[0], { xM: 2.5 * CELL, yM: 2 * CELL }, 'north mouth');
    assert.deepEqual(wall.at(-1), { xM: 2.5 * CELL, yM: 8 * CELL }, 'south mouth');
    assert.ok(
      wall.every((p) => p.xM === 2.5 * CELL),
      'a north-south passage runs north-south'
    );
  });

  it('follows a passage that bends rather than chording it', () => {
    const terrain = wallTerrain();
    const ceiling = [...terrain.ceiling];
    const floor = [...terrain.floor];
    // Shift the southern half one column east.
    for (let row = 5; row <= 7; row++) {
      ceiling[row * 6 + 1] = 0;
      floor[row * 6 + 1] = 2000;
      ceiling[row * 6 + 4] = 700;
      floor[row * 6 + 4] = 1800;
    }
    const route = roofedPassages({ ...terrain, ceiling, floor }).list[0]!.route;
    assert.equal(route[0]!.xM, 2.5 * CELL, 'starts on the northern half');
    assert.equal(route.at(-1)!.xM, 3.5 * CELL, 'ends on the southern half');
  });

  // #1759: a square passage has no longer side, so its mouths say which way
  // it runs. The free-water cut is 2 × 2, walled east and west, and its only
  // route is north–south (docs/free-water-slice.md §3, D-E-F-H).
  it('runs a square passage between its mouths, not across its walls', () => {
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    const { list, of } = roofedPassages(terrain);
    const f = Math.floor(3125 / terrain.cellM) * terrain.cols + Math.floor(2125 / terrain.cellM);
    const cut = list[of[f]!]!.route;
    assert.deepEqual(cut[0], { xM: 2000, yM: 3000 }, 'north mouth, under E');
    assert.deepEqual(cut.at(-1), { xM: 2000, yM: 3500 }, 'south mouth, toward H');
    assert.ok(
      cut.every((p) => p.xM === 2000),
      'the cut runs north–south'
    );

    // The same square both ways round: the mouths decide, not a default.
    const square = (walled: 'east-west' | 'north-south'): TerrainPayload => {
      const cols = 6;
      const rows = 6;
      const biomes = new Array(cols * rows).fill(Biome.OpenWater);
      const floor = new Array(cols * rows).fill(2000);
      const ceiling = new Array(cols * rows).fill(0);
      for (let row = 2; row <= 3; row++) {
        for (let col = 2; col <= 3; col++) {
          ceiling[row * cols + col] = 700;
          floor[row * cols + col] = 1800;
        }
      }
      for (const k of [2, 3]) {
        const walls =
          walled === 'east-west' ? [k * cols + 1, k * cols + 4] : [1 * cols + k, 4 * cols + k];
        for (const i of walls) ceiling[i] = 3000; // rock: a ceiling below the floor
      }
      return { cols, rows, cellM: CELL, biomes, floor, ceiling };
    };
    const ns = roofedPassages(square('east-west')).list[0]!.route;
    assert.deepEqual(
      [ns[0], ns.at(-1)],
      [
        { xM: 3 * CELL, yM: 2 * CELL },
        { xM: 3 * CELL, yM: 4 * CELL },
      ]
    );
    const ew = roofedPassages(square('north-south')).list[0]!.route;
    assert.deepEqual(
      [ew[0], ew.at(-1)],
      [
        { xM: 2 * CELL, yM: 3 * CELL },
        { xM: 4 * CELL, yM: 3 * CELL },
      ]
    );
  });
});

describe('the roof over a passage', () => {
  const terrain = slotTerrain();
  const seed = seabedSeed(terrain);
  const rockTop = rockTopDepthM(terrain);
  const grid = buildHeightGrid(terrain, seed, rockTop);
  const passage = roofedPassages(terrain).list[0]!;
  const roof = buildRoofGeometry(terrain, passage, grid, seed, rockTop);
  const vertices = Array.from({ length: roof.positions.length / 3 }, (_, i) => ({
    x: roof.positions[i * 3]!,
    y: roof.positions[i * 3 + 1]!,
    z: roof.positions[i * 3 + 2]!,
  }));
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-3;

  it('stands its top on the rock surface, where a mesa beside it would', () => {
    // Every vertex of the top grid of the slot's first cell.
    const x0 = 3 * CELL;
    const z0 = 2 * CELL;
    const step = CELL / VERTS_PER_CELL;
    for (let iz = 0; iz <= VERTS_PER_CELL; iz++) {
      for (let ix = 0; ix <= VERTS_PER_CELL; ix++) {
        const x = x0 + ix * step;
        const z = z0 + iz * step;
        const want = depthToWorldY(rockSurfaceDepthM(seed, rockTop, x, z));
        assert.ok(
          vertices.some((v) => close(v.x, x) && close(v.z, z) && close(v.y, want)),
          `a top vertex at (${x}, ${z}) on the rock surface`
        );
      }
    }
    assert.ok(rockTop < 380, 'and the rock top is above the divider the slot is bored through');
  });

  it('opens a mouth under a lintel that stops at the ceiling', () => {
    // The west mouth: x = 750, the slot's two rows. Its lowest vertex is the
    // ceiling, and nothing of the roof reaches below it there.
    const mouth = vertices.filter((v) => close(v.x, 3 * CELL) && v.z > 2 * CELL && v.z < 4 * CELL);
    const lowest = Math.min(...mouth.map((v) => v.y));
    assert.ok(close(lowest, depthToWorldY(520)), 'the lintel ends at the ceiling depth');
    // The floor under it is deeper still: that gap is the hole.
    const floorY = grid.y[3 * VERTS_PER_CELL * grid.vertsX + 3 * VERTS_PER_CELL]!;
    assert.ok(floorY < lowest - 50, 'the heightfield under the lintel is well below it');
  });

  it('closes a side against ground shallower than its ceiling, down to the heightfield', () => {
    // The north side at z = 500 meets the divider at 380 m: a curtain whose
    // foot is the heightfield's own vertex, so no slit opens under it.
    const iz = 2 * VERTS_PER_CELL;
    for (let ix = 3 * VERTS_PER_CELL; ix <= 6 * VERTS_PER_CELL; ix++) {
      const x = ix * grid.stepM;
      const z = iz * grid.stepM;
      const footY = grid.y[iz * grid.vertsX + ix]!;
      assert.ok(
        vertices.some((v) => close(v.x, x) && close(v.z, z) && close(v.y, footY)),
        `the curtain reaches the ground at (${x}, ${z})`
      );
    }
  });

  it('closes a side against rock without rising above the roof', () => {
    const terrain2 = slotTerrain();
    const ceiling = [...terrain2.ceiling];
    const floor = [...terrain2.floor];
    for (const col of [3, 4, 5]) {
      ceiling[1 * 8 + col] = 3000;
      floor[1 * 8 + col] = 2000;
    }
    const rocky = { ...terrain2, ceiling, floor };
    const rockyRoof = buildRoofGeometry(
      rocky,
      roofedPassages(rocky).list[0]!,
      buildHeightGrid(rocky, seed, rockTop),
      seed,
      rockTop
    );
    const highest = Math.max(
      ...Array.from(
        { length: rockyRoof.positions.length / 3 },
        (_, i) => rockyRoof.positions[i * 3 + 1]!
      )
    );
    const topMax = Math.max(...vertices.map((v) => v.y));
    assert.ok(highest <= topMax + 1e-3, 'nothing of the roof stands above its own top');
  });

  it('stands above its ceiling when every open floor is deeper still (the Kelp Labyrinth before #2368)', () => {
    // The regression the first capture found: every floor at 1,800 m or more
    // put the rock top at 1,650 m, below the 700 m ceiling, and the roof lay
    // upside down on the passage floor with its route line under it.
    const kelp = wallTerrain();
    const kelpSeed = seabedSeed(kelp);
    const kelpRock = rockTopDepthM(kelp);
    assert.ok(kelpRock > 700, 'the premise: the map rock top is under the ceiling');
    const kelpPassage = roofedPassages(kelp).list[0]!;
    const roofTop = roofTopDepthM(kelp, kelpPassage, kelpRock);
    assert.equal(roofTop, 700 - ROCK_RISE_ABOVE_SHALLOWEST_M);
    const shape = buildRoofGeometry(
      kelp,
      kelpPassage,
      buildHeightGrid(kelp, kelpSeed, kelpRock),
      kelpSeed,
      kelpRock
    );
    const ceilingY = depthToWorldY(700);
    for (let i = 1; i < shape.positions.length; i += 3) {
      assert.ok(shape.positions[i]! >= ceilingY - 1e-3, 'no part of the roof below its ceiling');
    }
    const highest = Math.max(
      ...Array.from({ length: shape.positions.length / 3 }, (_, i) => shape.positions[i * 3 + 1]!)
    );
    assert.ok(highest > ceilingY + 20, 'and its top stands well clear of it');
  });

  it('never dips into the water it roofs, however shallow the ceiling', () => {
    // A 30 m ceiling is shallower than the 150 m rise and the 45 m crag: the top
    // clamps at the surface, and the crag would push it past the ceiling.
    const shallow = wallTerrain();
    const ceiling = shallow.ceiling.map((c) => (c === 700 ? 30 : c));
    const lid = { ...shallow, ceiling };
    const lidSeed = seabedSeed(lid);
    const lidRock = rockTopDepthM(lid);
    const shape = buildRoofGeometry(
      lid,
      roofedPassages(lid).list[0]!,
      buildHeightGrid(lid, lidSeed, lidRock),
      lidSeed,
      lidRock
    );
    const ceilingY = depthToWorldY(30);
    for (let i = 1; i < shape.positions.length; i += 3) {
      assert.ok(shape.positions[i]! >= ceilingY - 1e-3, 'no part of the roof below its ceiling');
    }
  });

  it('spends a few hundred triangles a cell, not thousands', () => {
    const triangles = roof.indices.length / 3;
    const cells = passage.cells.length;
    // Top 32, underside 2, and at most 8 per side over four sides.
    assert.ok(triangles <= cells * (32 + 2 + 4 * 8), `${triangles} triangles over ${cells} cells`);
    assert.equal(roof.colors.length, roof.positions.length, 'one colour per vertex');
  });

  it('is stone: the rock ramp, darker than any biome fill', () => {
    for (let i = 0; i < roof.colors.length; i += 3) {
      const [r, g, b] = [roof.colors[i]!, roof.colors[i + 1]!, roof.colors[i + 2]!];
      assert.ok(Math.max(r, g, b) < 0.12, `stone stays below the palest fill (${r}, ${g}, ${b})`);
    }
  });
});

describe('opening a roof', () => {
  const terrain = slotTerrain();
  const passages = roofedPassages(terrain);

  it('answers for a hull inside the passage at or below its ceiling', () => {
    assert.equal(roofOver(terrain, passages, 4.5 * CELL, 2.5 * CELL, 900), 0);
    assert.equal(roofOver(terrain, passages, 4.5 * CELL, 2.5 * CELL, 520), 0, 'at the ceiling');
  });

  it('answers -1 above the ceiling, beside the passage and off the map', () => {
    assert.equal(roofOver(terrain, passages, 4.5 * CELL, 2.5 * CELL, 300), -1);
    assert.equal(roofOver(terrain, passages, 1.5 * CELL, 2.5 * CELL, 900), -1);
    assert.equal(roofOver(terrain, passages, -10, 2.5 * CELL, 900), -1);
  });

  it('turns a roof to glass rather than removing it', () => {
    assert.ok(ROOF_OPEN_OPACITY > 0 && ROOF_OPEN_OPACITY < 1);
  });
});

/**
 * The free-water study's eroded brow over a mouth (docs/free-water-slice.md
 * §9, "Crater walls"; `ERODED_BROW`). The promises: the top slopes down to a
 * lip over each mouth and nowhere else, nothing moves at a cell's centre, the
 * hole under the lintel is still the ceiling, and a shipped map's roof is
 * the plain one to the bit.
 */
describe('the eroded brow over a mouth', () => {
  const terrain = slotTerrain();
  const seed = seabedSeed(terrain);
  const rockTop = rockTopDepthM(terrain);
  const grid = buildHeightGrid(terrain, seed, rockTop);
  const passage = roofedPassages(terrain).list[0]!;
  const plain = buildRoofGeometry(terrain, passage, grid, seed, rockTop);
  const eroded = buildRoofGeometry(terrain, passage, grid, seed, rockTop, true);
  const step = CELL / VERTS_PER_CELL;
  const topAt = (shape: typeof plain, x: number, z: number) => {
    let best = -Infinity;
    for (let i = 0; i < shape.positions.length; i += 3) {
      if (
        Math.abs(shape.positions[i]! - x) < 1e-3 &&
        Math.abs(shape.positions[i + 2]! - z) < 1e-3
      ) {
        best = Math.max(best, shape.positions[i + 1]!);
      }
    }
    return best;
  };

  it("walks the study's finer grid, a curtain's foot on each of its vertices", () => {
    // The free-water study draws its ground at `ERODED_VERTS_PER_CELL` a cell
    // (docs/free-water-slice.md §9, "Crater walls"), and a curtain ends on the
    // heightfield's own vertices, so the roof walks the study's grid: no slit
    // opens under a side between them. The cut's west side, x = 1,750, rows
    // 12 and 13, stands against the wall's rock.
    const study = terrainFor(FREE_WATER_SLICE).serialize();
    const studySeed = seabedSeed(study);
    const studyTop = rockTopDepthM(study);
    const fine = buildHeightGrid(study, studySeed, studyTop, true);
    const cut = roofedPassages(study).list[0]!;
    const roof = buildRoofGeometry(study, cut, fine, studySeed, studyTop, true);
    assert.equal(fine.stepM, study.cellM / ERODED_VERTS_PER_CELL);
    const ix = 1750 / fine.stepM;
    let feet = 0;
    for (let iz = 3000 / fine.stepM; iz <= 3500 / fine.stepM; iz++) {
      const footY = fine.y[iz * fine.vertsX + ix]!;
      let found = false;
      for (let i = 0; i < roof.positions.length && !found; i += 3) {
        found =
          Math.abs(roof.positions[i]! - ix * fine.stepM) < 1e-3 &&
          Math.abs(roof.positions[i + 2]! - iz * fine.stepM) < 1e-3 &&
          Math.abs(roof.positions[i + 1]! - footY) < 1e-3;
      }
      assert.ok(found, `the curtain's foot at (1750, ${iz * fine.stepM})`);
      feet++;
    }
    assert.equal(feet, 2 * ERODED_VERTS_PER_CELL + 1);
  });

  it('is off unless asked', () => {
    const again = buildRoofGeometry(terrain, passage, grid, seed, rockTop, false);
    assert.deepEqual([...again.positions], [...plain.positions]);
    assert.equal(
      roofSurfaceDepthM(terrain, passage, seed, rockTop, 3.5 * CELL, 2.5 * CELL),
      roofSurfaceDepthM(terrain, passage, seed, rockTop, 3.5 * CELL, 2.5 * CELL, false)
    );
  });

  it('moves nothing at a roofed cell centre', () => {
    for (const index of passage.cells) {
      const x = ((index % 8) + 0.5) * CELL;
      const z = (Math.floor(index / 8) + 0.5) * CELL;
      assert.equal(topAt(eroded, x, z), topAt(plain, x, z), `cell ${index}`);
      assert.equal(
        roofSurfaceDepthM(terrain, passage, seed, rockTop, x, z, true),
        roofSurfaceDepthM(terrain, passage, seed, rockTop, x, z)
      );
    }
  });

  it('slopes the top down to a lip over each mouth, clear of the ceiling', () => {
    // The west mouth, x = 750, rows 2–3; the east mouth, x = 1,500.
    const ceilingY = depthToWorldY(520);
    let dipped = 0;
    for (const x of [3 * CELL, 6 * CELL]) {
      for (let iz = 2 * VERTS_PER_CELL; iz <= 4 * VERTS_PER_CELL; iz++) {
        const z = iz * step;
        const top = topAt(eroded, x, z);
        assert.ok(top < topAt(plain, x, z), `the brow at (${x}, ${z}) is below the plain top`);
        assert.ok(top >= ceilingY + ERODED_BROW.LIP_MIN_M * DEPTH_VISUAL_M_PER_M - 1e-6);
        dipped++;
      }
    }
    assert.ok(dipped > 0);
    // The lip's height wanders along the mouth.
    const lips = new Set<number>();
    for (let iz = 2 * VERTS_PER_CELL; iz <= 4 * VERTS_PER_CELL; iz++) {
      lips.add(Math.round(topAt(eroded, 3 * CELL, iz * step) * 100));
    }
    assert.ok(lips.size > 2, 'one lip height along the whole mouth would be a box again');
  });

  it('keeps the hole under the lintel at the ceiling', () => {
    const mouth: number[] = [];
    for (let i = 0; i < eroded.positions.length; i += 3) {
      const z = eroded.positions[i + 2]!;
      if (Math.abs(eroded.positions[i]! - 3 * CELL) < 1e-3 && z > 2 * CELL && z < 4 * CELL) {
        mouth.push(eroded.positions[i + 1]!);
      }
    }
    assert.ok(Math.abs(Math.min(...mouth) - depthToWorldY(520)) < 1e-3);
  });

  it('leaves a side against ground, and the top beyond the brow, where the stone was', () => {
    // The north side at z = 500 is a curtain; its mid-edge top is half a
    // cell from either mouth, past the brow's reach, so it is the rock
    // surface still: the roof merges with the ridge it stands in.
    const z = 2 * CELL;
    for (const x of [3.5 * CELL, 4.5 * CELL, 5.5 * CELL]) {
      assert.equal(topAt(eroded, x, z), topAt(plain, x, z), `the curtain's top at x=${x}`);
    }
    // And the interior cell's top, which has no mouth, is untouched.
    for (let iz = 2 * VERTS_PER_CELL; iz <= 4 * VERTS_PER_CELL; iz++) {
      for (let ix = 4 * VERTS_PER_CELL; ix <= 5 * VERTS_PER_CELL; ix++) {
        assert.equal(topAt(eroded, ix * step, iz * step), topAt(plain, ix * step, iz * step));
      }
    }
  });

  it('never dips into the water it roofs, however shallow the ceiling', () => {
    const shallow = wallTerrain();
    const ceiling = shallow.ceiling.map((c) => (c === 700 ? 30 : c));
    const lid = { ...shallow, ceiling };
    const lidSeed = seabedSeed(lid);
    const lidRock = rockTopDepthM(lid);
    const shape = buildRoofGeometry(
      lid,
      roofedPassages(lid).list[0]!,
      buildHeightGrid(lid, lidSeed, lidRock),
      lidSeed,
      lidRock,
      true
    );
    const ceilingY = depthToWorldY(30);
    for (let i = 1; i < shape.positions.length; i += 3) {
      assert.ok(shape.positions[i]! >= ceilingY - 1e-3, 'no part of the roof below its ceiling');
    }
  });
});
