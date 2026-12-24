/**
 * The seabed bake makes no named function per pixel.
 *
 * Counted rather than timed, for the reason `packages/backend/CLAUDE.md` gives: a
 * count is a property of the code and a stopwatch is a property of the runner. A
 * closure per pixel is invisible in review and cheap-looking in a profile of the
 * shipped build, and it was most of this suite's time: the test loader keeps the name
 * of every function bound to one (esbuild's `keepNames`, which tsx turns on), and
 * each is a call to `Object.defineProperty` as the function is made. That call is
 * what is counted here, so an inline callback, which has no name, is not seen.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Biome } from '@echoes/shared';
import type { TerrainPayload } from '../src/net/GameClient.ts';

// The loader's helper takes `Object.defineProperty` when a module loads, so the
// counter has to be in place before the bake is imported.
const define = Object.defineProperty;
let named = 0;
Object.defineProperty = ((target: object, key: PropertyKey, attributes: PropertyDescriptor) => {
  if (key === 'name' && typeof target === 'function') named += 1;
  return define(target, key, attributes);
}) as typeof Object.defineProperty;
const { seabedRange, seabedSeed, shadeSeabed } = await import('../src/game/seabed.ts');
Object.defineProperty = define;

/** Two biomes, so the band between them is drawn, and one rock cell for its rim. */
const terrain: TerrainPayload = {
  cols: 4,
  rows: 4,
  cellM: 250,
  biomes: Array.from({ length: 16 }, (_, i) => (i % 4 < 2 ? Biome.OpenWater : Biome.CoralRuins)),
  floor: Array.from({ length: 16 }, (_, i) => 900 + 40 * i),
  ceiling: Array.from({ length: 16 }, (_, i) => (i === 5 ? 2000 : 0)),
};

/** The functions made while shading `rows` of the map, at `pxPerCell`. */
function functionsMade(rows: number, pxPerCell: number): number {
  const seed = seabedSeed(terrain);
  const range = seabedRange(terrain);
  named = 0;
  shadeSeabed(terrain, seed, range, { row0: 0, col0: 0, row1: rows - 1, col1: 3 }, [], {
    pxPerCell,
  });
  return named;
}

test('shading makes the same few functions however many pixels it is asked for', () => {
  const small = functionsMade(1, 4);
  // The control: `shadeSeabed` makes its own helpers once a call, so a count of
  // none means the loader stopped naming functions and this test sees nothing.
  assert.ok(small > 0, 'the counter sees the functions shadeSeabed makes once a call');
  assert.equal(functionsMade(4, 32), small, 'and none more for 256 times the pixels');
});
