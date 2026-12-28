/**
 * The world's own light sources at the High graphics quality
 * (docs/art-direction.md, "Two layers, two laws": "Carry light sources of its
 * own"; #1801).
 *
 * At Low a world light is a point or a seam and lights nothing
 * (docs/style-neon-noir.md "World light", rules 1 and 2). At High those rules
 * are released: the same families pool on the ground and scatter in the water
 * as a visible volume. This module turns what the map already stands (the vent
 * embers, the civic lamps and the props that carry a licensed family) into a
 * list of lights, and that list into the two things that draw them: a plan
 * texture of the light the ground takes (`litGround.ts`), and the instances
 * of the volumes the water shows (`highFrame.ts`).
 *
 * The limits that bind both qualities hold by construction. The list is a
 * pure function of the public ground and the props standing on it, so it is
 * identical for every client and answers no activity, occupancy or proximity
 * (limit 4); nothing of a contact or an enemy is in it (limit 2); and every
 * colour is its family's own token, away from the neons (limit 3). The token
 * is the active palette's (palette.ts `WORLD_LIGHT`, #1854), read as the list
 * is built, so the view stands the lights again when the palette changes.
 *
 * Every number is SPEC since the owner accepted step 1 (#1801;
 * docs/art-direction.md, "Step 1's numbers — SPEC"), and
 * `HIGH_GRAPHICS.WORLD_LIGHT` in packages/shared/src/constants.ts holds each.
 */

import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  DataUtils,
  FloatType,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  NearestFilter,
  RGBAFormat,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { WORLD_LIGHT, type WorldLightFamily } from './palette.ts';
import { GROUND_HEIGHT_PX_PER_CELL } from './searchlights.ts';

/** One world-owned source, in the scene's metres, with its family's linear colour. */
export interface WorldLight {
  family: WorldLightFamily;
  x: number;
  y: number;
  z: number;
  /** Linear RGB of the family's token, times the family's power. */
  r: number;
  g: number;
  b: number;
  /** How far its light reaches, metres: the pool's edge and the volume's. */
  radiusM: number;
  /** How high over the ground it stands, metres. */
  heightM: number;
}

/** A place a family's light stands: plan metres, and how many sources it is. */
export interface WorldLightSite {
  family: WorldLightFamily;
  xM: number;
  yM: number;
  /** The prop's scale, or 1: a larger stand is a brighter one. */
  scale?: number;
  /** The kelp bed it grows in, whose glow leaves the water while the bed lies open. */
  bed?: number;
  /** A growth of a wall's reef, `PropPlacement.reef`: lit by `reefLights` and `reefGlows`. */
  reef?: number;
}

/** How bright a light is, over its three channels. */
const energy = ({ r, g, b }: { r: number; g: number; b: number }): number => r + g + b;

/**
 * The lights of a ground: one a site, standing its family's height over the
 * drawn ground. Sites closer than half a family's radius would draw as one
 * light at twice the cost, so a family's sites are merged on a lattice of
 * that pitch, each cell's light at its sites' centroid with their summed
 * power, capped at `MAX` with a first share for each square of the map
 * (`FAIR_M`): deterministic, and the order of the sites does not matter. Listed
 * brightest first. A wall's reef is not among them: its colonies are lights of
 * their own (`reefLights`), and light no map by darkening another part of it.
 */
export function worldLightsOf(
  sites: readonly WorldLightSite[],
  groundY: (xM: number, yM: number) => number
): WorldLight[] {
  const merged = new Map<string, { family: WorldLightFamily; x: number; z: number; n: number }>();
  for (const site of sites) {
    if (site.reef !== undefined) continue;
    const spec = HIGH_GRAPHICS.WORLD_LIGHT[site.family];
    const pitch = spec.RADIUS_M / 2;
    const key = `${site.family}:${Math.floor(site.xM / pitch)}:${Math.floor(site.yM / pitch)}`;
    const weight = site.scale ?? 1;
    const cell = merged.get(key);
    if (cell === undefined) {
      merged.set(key, { family: site.family, x: site.xM * weight, z: site.yM * weight, n: weight });
    } else {
      cell.x += site.xM * weight;
      cell.z += site.yM * weight;
      cell.n += weight;
    }
  }
  const color = new Color();
  const lights: WorldLight[] = [];
  for (const key of [...merged.keys()].sort()) {
    const cell = merged.get(key)!;
    const spec = HIGH_GRAPHICS.WORLD_LIGHT[cell.family];
    const x = cell.x / cell.n;
    const z = cell.z / cell.n;
    // Many sources in one cell are one brighter light, short of their sum:
    // a thicket glows more than a stand, not ten times more.
    const power = spec.POWER * Math.sqrt(cell.n);
    color.setHex(WORLD_LIGHT[cell.family]);
    lights.push({
      family: cell.family,
      x,
      y: groundY(x, z) + spec.HEIGHT_M,
      z,
      r: color.r * power,
      g: color.g * power,
      b: color.b * power,
      radiusM: spec.RADIUS_M,
      heightM: spec.HEIGHT_M,
    });
  }
  // Brightest first; ties hold the sorted order.
  const bright = lights
    .map((light, index) => ({ light, index }))
    .sort((a, b) => energy(b.light) - energy(a.light) || a.index - b.index)
    .map(({ light }) => light);
  const { MAX, FAIR_M } = HIGH_GRAPHICS.WORLD_LIGHT;
  if (bright.length <= MAX) return bright;
  // Past the cap, each square's best of each family first, so no ground goes
  // dark to light another a fifth time; the brightest of the rest fill it, so a
  // vent field keeps the fires that find it from across the map.
  const seen = new Set<string>();
  const first: WorldLight[] = [];
  const rest: WorldLight[] = [];
  for (const light of bright) {
    const square = `${light.family}:${Math.floor(light.x / FAIR_M)}:${Math.floor(light.z / FAIR_M)}`;
    (seen.has(square) ? rest : first).push(light);
    seen.add(square);
  }
  const kept = new Set([...first, ...rest].slice(0, MAX));
  return bright.filter((light) => kept.has(light));
}

/**
 * The light each colony, or group of vents, at a wall's foot throws on the
 * ground and on a hull (wallReef.ts, `WALL_REEF`): one, at its heart, in its own
 * family's colour, wide enough to climb the face. One a colony and not one a
 * growth, since a hull's fragment prices every light of its cell.
 */
export function reefLights(
  sites: readonly WorldLightSite[],
  groundY: (xM: number, yM: number) => number
): WorldLight[] {
  const { POWER, RADIUS_M, HEIGHT_M, STANDS_M } = HIGH_GRAPHICS.WALL_REEF;
  return sites
    .filter(({ reef }) => reef !== undefined && reef > 0)
    .map(({ family, xM, yM, reef }) => {
      const { r, g, b } = new Color(WORLD_LIGHT[family]).multiplyScalar(POWER * reef!);
      const y = groundY(xM, yM) + STANDS_M;
      return { family, x: xM, y, z: yM, r, g, b, radiusM: RADIUS_M, heightM: HEIGHT_M };
    });
}

/**
 * What a reef glows with in the water: a small light round the tips of every
 * growth, off the slope it leans with, and over the foot of a chimney, which
 * stands plumb. The colony's own wide light is not in the water, where it would
 * stand over the coral with nothing in it.
 */
export function reefGlows(
  sites: readonly WorldLightSite[],
  groundY: (xM: number, yM: number) => number
): WorldLight[] {
  const { TIP_RADIUS_M, TIP_UP_M } = HIGH_GRAPHICS.WALL_REEF;
  return sites
    .filter(({ reef }) => reef !== undefined)
    .map(({ family, xM, yM, scale = 1 }) => {
      const { POWER } = HIGH_GRAPHICS.WORLD_LIGHT[family];
      const { r, g, b } = new Color(WORLD_LIGHT[family]).multiplyScalar(POWER);
      const e = 10;
      const leans = family === 'vent' ? 0 : 1;
      const east = leans * (groundY(xM - e, yM) - groundY(xM + e, yM));
      const south = leans * (groundY(xM, yM - e) - groundY(xM, yM + e));
      const heightM = TIP_UP_M * scale;
      const up = heightM / Math.hypot(east, 2 * e, south);
      return {
        family,
        x: xM + east * up,
        y: groundY(xM, yM) + 2 * e * up,
        z: yM + south * up,
        r,
        g,
        b,
        radiusM: TIP_RADIUS_M * scale,
        heightM,
      };
    });
}

/**
 * The lights of a public landmark's lamps (environmentLayer.ts `lampPositions`): one a lamp,
 * where its glass hangs and not over the ground under it. Lamps near enough to be merged on
 * the ground (`worldLightsOf`) share the power that one would have: two on a pier give the
 * light of two lamps in one place.
 */
export function lampLights(places: readonly { x: number; y: number; z: number }[]): WorldLight[] {
  const { POWER, RADIUS_M, HEIGHT_M } = HIGH_GRAPHICS.WORLD_LIGHT.civic;
  return places.map(({ x, y, z }) => {
    const near = places.filter((at) => Math.hypot(at.x - x, at.z - z) < RADIUS_M / 2).length;
    const { r, g, b } = new Color(WORLD_LIGHT.civic).multiplyScalar(POWER / Math.sqrt(near));
    return { family: 'civic', x, y, z, r, g, b, radiusM: RADIUS_M, heightM: HEIGHT_M };
  });
}

/** The compact window a light's reach is cut by: 1 at the source, 0 at its radius. */
export function lightWindow(distanceM: number, radiusM: number): number {
  const t = distanceM / radiusM;
  return t >= 1 ? 0 : (1 - t * t) ** 2;
}

/**
 * The light level ground takes from one source at plan distance `dM`: a
 * point's irradiance on a plane it stands `heightM` over, cut by its window.
 */
export function poolIrradiance(light: WorldLight, dM: number): number {
  const h = light.heightM;
  return (h / Math.pow(dM * dM + h * h, 1.5)) * h * h * lightWindow(dM, light.radiusM);
}

/**
 * Plan pixels a cell of the pool texture: 15.6 m a pixel on a 250 m cell,
 * under the narrowest family's pool. Half-float RGBA, so 2 MB for a
 * 32 × 32-cell map. The same pixels the ground's heights are read at.
 */
export const POOL_PX_PER_CELL = GROUND_HEIGHT_PX_PER_CELL;

/**
 * The light the ground takes from every source, as a plan texture: linear
 * half-float RGB, row 0 the north edge as the skin's is, filtered. Static,
 * as the sources are: a ground delta rebuilds it with the dressing.
 *
 * Alpha is the drawn ground's height at the pixel, where `heights` are given:
 * a hull over the ground takes the pool under it by how far over it hangs
 * (hullLight.ts). The ground itself never reads it. They are the half floats of
 * the searchlights' own texture (`groundHeightTexture`), taken as they lie:
 * reading the ground for them again took as long as the first time (#2440).
 */
export function poolTexture(
  terrain: TerrainPayload,
  lights: readonly WorldLight[],
  heights: ArrayLike<number> | null = null
): DataTexture {
  const width = terrain.cols * POOL_PX_PER_CELL;
  const height = terrain.rows * POOL_PX_PER_CELL;
  const mPerPx = terrain.cellM / POOL_PX_PER_CELL;
  const sum = new Float32Array(width * height * 3);
  for (const light of lights) {
    const reach = Math.ceil(light.radiusM / mPerPx);
    const cx = Math.floor(light.x / mPerPx);
    const cy = Math.floor(light.z / mPerPx);
    for (let py = Math.max(0, cy - reach); py <= Math.min(height - 1, cy + reach); py++) {
      for (let px = Math.max(0, cx - reach); px <= Math.min(width - 1, cx + reach); px++) {
        const d = Math.hypot((px + 0.5) * mPerPx - light.x, (py + 0.5) * mPerPx - light.z);
        const e = poolIrradiance(light, d);
        if (e <= 0) continue;
        const i = (py * width + px) * 3;
        sum[i] += light.r * e;
        sum[i + 1] += light.g * e;
        sum[i + 2] += light.b * e;
      }
    }
  }
  const data = new Uint16Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    // Most of a map lies in no pool, and its zeros are zero already (#2440).
    for (let k = 0; k < 3; k++) {
      const light = sum[i * 3 + k]!;
      if (light !== 0) data[i * 4 + k] = DataUtils.toHalfFloat(light);
    }
  }
  layPoolHeights(data, heights ?? new Uint16Array(width * height).fill(DataUtils.toHalfFloat(1)));
  const texture = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  texture.name = 'world-light-pools';
  texture.flipY = false;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** The pools as they lie in memory: `poolTexture`'s own, or a copy of them. */
export interface PoolImage {
  data: Uint16Array;
  width: number;
  height: number;
}

/** Hand every pixel the ground's height there, as `poolTexture` takes it. */
export function layPoolHeights(data: Uint16Array, heights: ArrayLike<number>): void {
  for (let i = 0; i < heights.length; i++) data[i * 4 + 3] = heights[i]!;
}

/**
 * Lay the pools again under other lights, on the pixels that a light which came
 * or went reaches: what `poolTexture` lays there, to the bit. A ground delta
 * changes a few of a map's hundred, and laying them all again took most of the
 * frame it arrives in (#2440). The caller uploads it.
 */
export function relightPools(
  { data, width, height }: PoolImage,
  cellM: number,
  was: readonly WorldLight[],
  now: readonly WorldLight[]
): void {
  const mPerPx = cellM / POOL_PX_PER_CELL;
  const key = ({ x, z, r, g, b }: WorldLight): string => [x, z, r, g, b].join();
  const [had, has] = [was, now].map((lights) => new Set(lights.map(key)));
  const laid = new Uint8Array(width * height);
  for (const { x, z, radiusM } of [
    ...was.filter((light) => !has!.has(key(light))),
    ...now.filter((light) => !had!.has(key(light))),
  ]) {
    const near = now.filter(
      (light) => Math.hypot(light.x - x, light.z - z) < light.radiusM + radiusM + 3 * mPerPx
    );
    const reach = Math.ceil(radiusM / mPerPx);
    const [cx, cy] = [Math.floor(x / mPerPx), Math.floor(z / mPerPx)];
    for (let py = Math.max(0, cy - reach); py <= Math.min(height - 1, cy + reach); py++) {
      for (let px = Math.max(0, cx - reach); px <= Math.min(width - 1, cx + reach); px++) {
        const i = py * width + px;
        if (laid[i] === 1) continue;
        laid[i] = 1;
        let [r, g, b] = [0, 0, 0];
        for (const light of near) {
          const d = Math.hypot((px + 0.5) * mPerPx - light.x, (py + 0.5) * mPerPx - light.z);
          const e = poolIrradiance(light, d);
          if (e <= 0) continue;
          // Rounded at each step, as the sums of the whole texture are.
          r = Math.fround(r + light.r * e);
          g = Math.fround(g + light.g * e);
          b = Math.fround(b + light.b * e);
        }
        data[i * 4] = DataUtils.toHalfFloat(r);
        data[i * 4 + 1] = DataUtils.toHalfFloat(g);
        data[i * 4 + 2] = DataUtils.toHalfFloat(b);
      }
    }
  }
}

/** How far a source lights a hull, metres (`HULL_SOURCE.REACH`). */
export function sourceReachM(light: WorldLight): number {
  return light.radiusM * HIGH_GRAPHICS.HULL_SOURCE.REACH;
}

/**
 * The share of a source's power a hull's face square to it takes `dM` away,
 * metres of the drawn world: level inside the glow it stands in the water,
 * the inverse square past that, and cut by its reach's window. A reference for
 * the tests: the shader's own copy of it is in hullLight.ts, and
 * hullLight.test.ts holds the two to the same terms.
 */
export function sourceIrradiance(light: WorldLight, dM: number): number {
  const { SHARE, GLOW } = HIGH_GRAPHICS.HULL_SOURCE;
  const glowM = light.radiusM * GLOW;
  return (SHARE * lightWindow(dM, sourceReachM(light))) / Math.hypot(1, (dM / glowM) ** 2);
}

/** Texels a row of the source list: hullLight.ts folds an index by the same number. */
export const SOURCE_TEXELS_WIDE = 512;

/** The sources that can light each plan cell, as the cladding reads them. */
export interface SourceCells {
  texture: DataTexture;
  cols: number;
  rows: number;
  cellM: number;
  /** The most sources one cell holds: what a fragment there prices. */
  most: number;
  /** Where in the texture each light's power lies: a place for every cell it reaches. */
  places: ReadonlyMap<WorldLight, readonly number[]>;
}

/**
 * Every source that can light a hull over each plan cell. A texel a cell
 * first, where its run starts and how many sources are in it, then the runs,
 * two texels a source: its place and reach, then its light and its glow's
 * width squared. The sources never move, so a fragment reads its own cell's
 * whole list and nothing is picked for it: picking by the hull would drop a
 * source its bow still stands in, and a hull is drawn up to four times its
 * size (readability.ts). Full floats, since a half holds a place 8 km out to
 * 4 m.
 */
export function sourceCells(terrain: TerrainPayload, lights: readonly WorldLight[]): SourceCells {
  const { SHARE, GLOW, CELLS } = HIGH_GRAPHICS.HULL_SOURCE;
  const cols = terrain.cols * CELLS;
  const rows = terrain.rows * CELLS;
  const cellM = terrain.cellM / CELLS;
  const runs: WorldLight[][] = Array.from({ length: cols * rows }, () => []);
  /** How far `v` stands outside a cell along one axis; 0 inside it. */
  const outside = (v: number, cell: number): number =>
    Math.max(cell * cellM - v, 0, v - (cell + 1) * cellM);
  let held = 0;
  let most = 0;
  for (const light of lights) {
    const reach = sourceReachM(light);
    const lastCol = Math.min(cols - 1, Math.floor((light.x + reach) / cellM));
    const lastRow = Math.min(rows - 1, Math.floor((light.z + reach) / cellM));
    for (let row = Math.max(0, Math.floor((light.z - reach) / cellM)); row <= lastRow; row++) {
      for (let col = Math.max(0, Math.floor((light.x - reach) / cellM)); col <= lastCol; col++) {
        if (Math.hypot(outside(light.x, col), outside(light.z, row)) >= reach) continue;
        const run = runs[row * cols + col]!;
        run.push(light);
        held++;
        most = Math.max(most, run.length);
      }
    }
  }
  const height = Math.ceil((runs.length + 2 * held) / SOURCE_TEXELS_WIDE);
  const data = new Float32Array(SOURCE_TEXELS_WIDE * height * 4);
  const places = new Map(lights.map((light): [WorldLight, number[]] => [light, []]));
  let next = runs.length;
  runs.forEach((run, cell) => {
    data.set([next, run.length], cell * 4);
    for (const light of run) {
      places.get(light)!.push((next + 1) * 4);
      data.set([light.x, light.y, light.z, sourceReachM(light)], next * 4);
      data.set(
        [light.r * SHARE, light.g * SHARE, light.b * SHARE, (light.radiusM * GLOW) ** 2],
        (next + 1) * 4
      );
      next += 2;
    }
  });
  const texture = new DataTexture(data, SOURCE_TEXELS_WIDE, height, RGBAFormat, FloatType);
  texture.name = 'world-light-sources';
  texture.flipY = false;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return { texture, cols, rows, cellM, most, places };
}

/** Leave a light this much of its power, 0 to 1, for every hull that reads it. */
export function dimSource({ texture, places }: SourceCells, light: WorldLight, left: number): void {
  const power = left * HIGH_GRAPHICS.HULL_SOURCE.SHARE;
  for (const at of places.get(light) ?? []) {
    (texture.image.data as Float32Array).set(
      [light.r * power, light.g * power, light.b * power],
      at
    );
  }
  texture.needsUpdate = true;
}

/** Floats a light is, as the volume pass's instances take it. */
export const VOLUME_STRIDE = 8;

/**
 * The share of its glow a light keeps in the water (`VOLUME_HOLD`, #2366): all
 * of it, until what it and the others of its family would give at its place is
 * more than that many of the family's sources. Glows add up where they overlap,
 * so a grove's hearts, or a garden's row, stood in one pale cloud. A resource
 * field keeps its whole glow: its beds are one source, each too dim to find the
 * field by.
 */
function heldShare(light: WorldLight, lights: readonly WorldLight[]): number {
  if (light.family === 'ore') return 1;
  const { VOLUME_HOLD, [light.family]: spec } = HIGH_GRAPHICS.WORLD_LIGHT;
  let gathered = 0;
  for (const other of lights) {
    if (other.family !== light.family) continue;
    // What the other gives here ends at its own reach, which a reef's growths do not share. Out of
    // reach first: a maze's reefs are 464 glows, and a bed that opens lays them all again.
    const awaySq = (other.x - light.x) ** 2 + (other.y - light.y) ** 2 + (other.z - light.z) ** 2;
    if (awaySq >= other.radiusM ** 2) continue;
    gathered += energy(other) * lightWindow(Math.sqrt(awaySq), other.radiusM);
  }
  const one = energy(new Color(WORLD_LIGHT[light.family])) * spec.POWER;
  return Math.min(1, (VOLUME_HOLD * one) / gathered);
}

/**
 * The lights as instance data: centre and radius, then colour and a spare. The
 * colour is the light's held one, which the water alone takes: the pools and
 * the hulls read the lights themselves. Each group is held within itself, so a
 * plant's wide glow is not counted against a reef's small ones under it.
 */
export function volumeInstances(...groups: readonly (readonly WorldLight[])[]): Float32Array {
  return Float32Array.from(
    groups.flatMap((lights) =>
      lights.flatMap((light) => {
        const { x, y, z, radiusM, r, g, b } = light;
        const held = heldShare(light, lights);
        return [x, y, z, radiusM, r * held, g * held, b * held, 0];
      })
    )
  );
}
