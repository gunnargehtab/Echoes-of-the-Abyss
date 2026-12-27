/**
 * The decorative life of a skirmish map at the High graphics quality (#2367) —
 * docs/map-visuals.md §8, "Decorative life on a skirmish map".
 *
 * The free-water crater's eight approved animals were licensed for the crater
 * alone and placed there slot by slot (freeWaterDecoration.ts). Here they
 * stand by one rule on any map: a place has the animal its ground feeds. Fry
 * wind through a marked kelp bed under one gliding ray, outer fish mill before
 * a vent field's light and round a ruin or a grove, deep fish and comb jellies
 * keep a trench, a manta grazes over each ore field, and a river of lanterns
 * drifts over each quarter's deepest water. A Resonance Field stays bare: nothing swims in that silence.
 *
 * What it must never be is information. A list here is a pure function of what
 * the room publishes with the map, its cells, its kelp beds and its fields, so
 * it is the same for every client and says nothing of who is in the water; and
 * where a body stands is a function of match time alone. No body is an entity,
 * a contact or a sound (docs/bestiary.md §3). Two of its lines keep it from
 * being read as an animal that is one: no school over the Shelf's 400 m, where a
 * Lampfry shoal's scatter is a tell, and nothing under 2,700 m, where the
 * bestiary says nothing lives.
 *
 * Three-free, like environment.ts, so the rule is tested under node.
 */

import { Biome, MAP_LIFE, ResourceKind } from '@echoes/shared';
import type { ResourceNodeInfo } from '@echoes/shared';
import { authoredFloorAtM } from './authoredFloor.ts';
import {
  bedGroves,
  PLACES,
  placeHeart,
  propHash,
  propSpec,
  type KelpBed,
  type PropPlacement,
  type TerrainGrid,
} from './environment.ts';

type Motion = NonNullable<PropPlacement['motion']>;
type Loop = Omit<Motion, 'phase' | 'depthM'>;
type Station = { readonly alongM: number; readonly acrossM: number; readonly depthM: number };
type Spot = { x: number; y: number };

const TURN = Math.PI * 2;

/** Every animal a skirmish map stands: the lanterns by a place first, then the rivers' last. */
export function mapLife(
  terrain: TerrainGrid,
  beds: readonly KelpBed[],
  fields: readonly ResourceNodeInfo[]
): PropPlacement[] {
  const out: PropPlacement[] = [];
  const add = (slug: string, at: Spot, motion: Motion, far = false) =>
    out.push({
      slug,
      xM: at.x,
      yM: at.y,
      yawRad: 0,
      scale: 1,
      cellIndex: cellOf(terrain, at.x, at.y),
      ...(far ? { far: true } : {}),
      motion,
    });

  /** Schools sharing one loop, evenly round it, each fish keeping its station. */
  const schools = (
    slug: string,
    at: Spot,
    spec: { SCHOOLS: number; COUNT: number; OVER_FLOOR_M: number; MOTION: Loop; STATION: Station },
    // A school over the Shelf's line is a Lampfry's, and its scatter is a tell
    // (docs/bestiary.md §3), so no decorative one swims there. A lone ray may.
    shallowestM = SHELF_FLOOR_M
  ) => {
    const { MOTION, STATION } = spec;
    const spread = MOTION.depthSwingM + STATION.depthM;
    const reach = MOTION.radiusM + STATION.acrossM + (propSpec(slug)?.footprintM ?? 0) / 2;
    const depthM = loopDepth(terrain, at, reach, spec.OVER_FLOOR_M, spread);
    if (depthM === null || depthM - spread < shallowestM) return;
    const start = lot(at, 0, 0) * TURN;
    for (let s = 0; s < spec.SCHOOLS; s++) {
      for (let i = 0; i < spec.COUNT; i++) {
        const offset = (axis: number) => lot(at, s * spec.COUNT + i + 1, axis) * 2 - 1;
        add(slug, at, {
          ...MOTION,
          radiusM: MOTION.radiusM + offset(1) * STATION.acrossM,
          phase: start + (s * TURN) / spec.SCHOOLS + (offset(2) * STATION.alongM) / MOTION.radiusM,
          depthM: depthM + offset(3) * STATION.depthM,
        });
      }
    }
  };

  /** Bodies hung each alone round a spot, between two depths in the water. */
  const hang = (
    slug: string,
    at: Spot,
    count: number,
    [shallowM, deepM]: readonly [number, number],
    spreadM: number,
    loop: Loop,
    salt: number
  ) => {
    for (let i = 0; i < count; i++) {
      const own = (axis: number) => lot(at, i + 1, axis + salt);
      const angle = own(1) * TURN;
      const r = spreadM * Math.sqrt(own(2));
      const spot = { x: at.x + Math.cos(angle) * r, y: at.y + Math.sin(angle) * r };
      const depthM = shallowM + (deepM - shallowM) * own(3);
      if (!clearUnder(terrain, spot, loop.radiusM + 10, depthM + loop.depthSwingM)) continue;
      add(slug, spot, { ...loop, depthM, phase: own(4) * TURN });
    }
  };

  const { BED_FRY, BED_CRABS, BED_RAY, VENT, SCHOOL, TRENCH, COMBS, LANTERNS, MANTA } = MAP_LIFE;
  for (const bed of beds) {
    bedGroves(terrain, bed).forEach((grove, i) => {
      if (i % 2 === 0) schools('env-shoal-fry', grove, BED_FRY);
    });
    const alone = { alongM: 0, acrossM: 0, depthM: 0 };
    schools('env-rim-ray', bed, { ...BED_RAY, SCHOOLS: 1, COUNT: 1, STATION: alone }, 0);
    if (level(terrain, bed, BED_CRABS.MOTION.radiusM)) {
      const start = lot(bed, 0, 9) * TURN;
      for (let i = 0; i < BED_CRABS.COUNT; i++) {
        add('env-rim-crab', bed, {
          ...BED_CRABS.MOTION,
          radiusM: BED_CRABS.MOTION.radiusM * (0.4 + (0.6 * (i + 1)) / BED_CRABS.COUNT),
          depthM: null,
          phase: start + (i * TURN) / BED_CRABS.COUNT,
        });
      }
    }
    hang(
      'env-drift-jelly',
      bed,
      LANTERNS.BED,
      LANTERNS.DEPTH_M,
      LANTERNS.SPREAD_M,
      LANTERNS.MOTION,
      20
    );
  }
  for (const field of fields) {
    if (field.kind === ResourceKind.ResonanceCrystal) continue;
    const { DEPTH_M, MOTION } = MANTA;
    if (clearUnder(terrain, field, MOTION.radiusM + 9, DEPTH_M + MOTION.depthSwingM)) {
      add('env-rim-manta', field, { ...MOTION, depthM: DEPTH_M, phase: lot(field, 0, 30) * TURN });
    }
    hang(
      'env-drift-jelly',
      field,
      LANTERNS.FIELD,
      LANTERNS.DEPTH_M,
      LANTERNS.SPREAD_M,
      LANTERNS.MOTION,
      40
    );
  }
  for (const at of places(terrain)) {
    if (at.biome === Biome.ThermalVein) schools('env-outer-fish', at, VENT);
    if (at.biome === Biome.CoralRuins || at.biome === Biome.KelpForest) {
      schools('env-outer-fish', at, SCHOOL);
    }
    if (at.biome === Biome.AbyssalTrench) {
      schools('env-deep-fish', at, {
        ...TRENCH,
        SCHOOLS: 1,
        // No school: ten bodies each on its own ring, all round the lap.
        STATION: { alongM: Math.PI * TRENCH.MOTION.radiusM, acrossM: 14, depthM: 0 },
      });
      hang('env-comb-jelly', at, COMBS.COUNT, COMBS.DEPTH_M, COMBS.SPREAD_M, COMBS.MOTION, 60);
      const { COUNT, DEPTH_M } = COMBS.DEEP;
      hang('env-comb-jelly', at, COUNT, DEPTH_M, COMBS.SPREAD_M, COMBS.MOTION, 100);
    }
  }
  for (const at of riverSpots(terrain)) river(at, add);
  return out;
}

/** The Shelf's floor, the Lampfry's line. */
const SHELF_FLOOR_M = 400;

/** One of a spot's own draws, 0 to 1. */
function lot(at: Spot, k: number, axis: number): number {
  return propHash([MAP_LIFE.SEED, Math.round(at.x), Math.round(at.y), k, axis]);
}

function cellOf(terrain: TerrainGrid, x: number, y: number): number {
  return Math.floor(y / terrain.cellM) * terrain.cols + Math.floor(x / terrain.cellM);
}

/** The seabed under a point of open, unroofed water, or null: off the map, rock, or a roof. */
function openFloor(terrain: TerrainGrid, x: number, y: number): number | null {
  const { cols, rows, cellM } = terrain;
  if (x < 0 || y < 0 || x >= cols * cellM || y >= rows * cellM) return null;
  if (terrain.ceiling[cellOf(terrain, x, y)] !== 0) return null;
  return authoredFloorAtM(terrain, x, y);
}

/** The shallowest seabed under a disc, or null where any of it is not open water. */
function shallowestUnder(terrain: TerrainGrid, at: Spot, reachM: number): number | null {
  let shallowest = Number.POSITIVE_INFINITY;
  for (const share of [0, 0.5, 1]) {
    for (let k = 0; k < 16; k++) {
      const angle = (k / 16) * TURN;
      const floor = openFloor(
        terrain,
        at.x + Math.cos(angle) * reachM * share,
        at.y + Math.sin(angle) * reachM * share
      );
      if (floor === null) return null;
      shallowest = Math.min(shallowest, floor);
    }
  }
  return shallowest;
}

function clearUnder(terrain: TerrainGrid, at: Spot, reachM: number, deepestM: number): boolean {
  const floor = shallowestUnder(terrain, at, reachM);
  return floor !== null && floor - deepestM >= MAP_LIFE.CLEAR_M;
}

/** Whether a crab's patch is level ground: a 2 m body on a slope reads as a fault in the ground. */
function level(terrain: TerrainGrid, at: Spot, reachM: number): boolean {
  const shallowest = shallowestUnder(terrain, at, reachM);
  const own = openFloor(terrain, at.x, at.y);
  return shallowest !== null && own !== null && own - shallowest < 20;
}

/**
 * The depth a school's axis keeps over a spot: so far over the shallowest
 * ground its loop crosses, moved up out of any line it would swim through
 * (`LINES_M`), or null where there is no room for it.
 */
function loopDepth(
  terrain: TerrainGrid,
  at: Spot,
  reachM: number,
  overFloorM: number,
  spreadM: number
): number | null {
  const floor = shallowestUnder(terrain, at, reachM);
  if (floor === null) return null;
  let depthM = Math.min(
    floor - Math.max(overFloorM, MAP_LIFE.CLEAR_M + spreadM),
    MAP_LIFE.LINES_M.at(-1)! - spreadM - 1
  );
  for (const line of MAP_LIFE.LINES_M) {
    if (Math.abs(depthM - line) <= spreadM) depthM = line - spreadM - 1;
  }
  return depthM - spreadM > MAP_LIFE.LINES_M[0] ? depthM : null;
}

/** Every block's heart that lies on one biome of open water: where the props gather (`PLACES`). */
export function places(terrain: TerrainGrid): (Spot & { biome: Biome })[] {
  const { cols, rows, cellM } = terrain;
  const found: (Spot & { biome: Biome })[] = [];
  for (let br = 0; br * PLACES.BLOCK < rows; br++) {
    for (let bc = 0; bc * PLACES.BLOCK < cols; bc++) {
      const [cx, cy] = placeHeart(bc, br);
      if (cx >= cols || cy >= rows) continue;
      const cells = [
        (cy - 1) * cols + cx - 1,
        (cy - 1) * cols + cx,
        cy * cols + cx - 1,
        cy * cols + cx,
      ];
      const biome = terrain.biomes[cells[0]!] as Biome;
      const whole = cells.every((i) => terrain.biomes[i] === biome && terrain.ceiling[i] === 0);
      if (whole) found.push({ x: cx * cellM, y: cy * cellM, biome });
    }
  }
  return found;
}

/**
 * Where each quarter's river turns: the spot over the deepest water its loop
 * has room for, in the middle half of the quarter, so two rivers never meet and
 * each hangs where a player looks into nothing.
 */
function riverSpots(terrain: TerrainGrid): Spot[] {
  const { BLOCK, RADII_M, STATION, EDDY, DEPTH_M } = MAP_LIFE.RIVER;
  const { cols, rows, cellM } = terrain;
  const wide = STATION.acrossM * (1 + EDDY.SPREAD) + EDDY.WANDER_M[1] + 3;
  const [rx, ry] = [RADII_M[0] + wide, RADII_M[1] + wide];
  /** The mean depth under the river's outline, or null where it has no room. */
  const under = (x: number, y: number): number | null => {
    let sum = 0;
    for (let k = 0; k < 24; k++) {
      const angle = (k / 24) * TURN;
      const floor = openFloor(terrain, x + Math.cos(angle) * rx, y + Math.sin(angle) * ry);
      if (floor === null || floor - DEPTH_M - STATION.depthM < MAP_LIFE.CLEAR_M) return null;
      sum += floor / 24;
    }
    return sum;
  };
  const spots: Spot[] = [];
  // A quarter the map cuts short of half its cells is its neighbour's edge, not a quarter.
  const quarters = (cells: number) => Math.max(1, Math.round(cells / BLOCK));
  for (let qr = 0; qr < quarters(rows); qr++) {
    for (let qc = 0; qc < quarters(cols); qc++) {
      const span = (q: number, cells: number) => {
        const each = cells / quarters(cells);
        return [Math.floor((q + 0.25) * each), Math.ceil((q + 0.75) * each)] as const;
      };
      const [r0, r1] = span(qr, rows);
      const [c0, c1] = span(qc, cols);
      let best: Spot | null = null;
      let deepest = 0;
      for (let r = r0; r < r1; r++) {
        for (let c = c0; c < c1; c++) {
          const [x, y] = [(c + 0.5) * cellM, (r + 0.5) * cellM];
          const depth = under(x, y);
          if (depth === null || depth <= deepest + 1) continue;
          best = { x, y };
          deepest = depth;
        }
      }
      if (best !== null) spots.push(best);
    }
  }
  return spots;
}

/** One river of lanterns round its eddy, drawn as the crater's far bloom is (freeWaterDecoration.ts). */
function river(at: Spot, add: (slug: string, at: Spot, motion: Motion, far?: boolean) => void) {
  const { COUNT, RADII_M, SPAN_DEG, DEPTH_M, STATION, MOTION, EDDY } = MAP_LIFE.RIVER;
  const between = ([least, most]: readonly [number, number], share: number) =>
    least + (most - least) * share;
  const start = lot(at, 0, 80) * TURN;
  for (let i = 0; i < COUNT; i++) {
    const draw = (axis: number) => lot(at, i + 1, axis + 80);
    const along = draw(1) + draw(2) - 1;
    add(
      'env-drift-jelly',
      at,
      {
        ...MOTION,
        radiusM: RADII_M[0],
        phase: start + (along * SPAN_DEG * Math.PI) / 360,
        depthM: DEPTH_M + (draw(4) * 2 - 1) * STATION.depthM,
        bankDeg: (draw(5) * 2 - 1) * MOTION.bankDeg,
        eddy: {
          radiusNsM: RADII_M[1],
          acrossM: (draw(3) * 2 - 1) * STATION.acrossM,
          skew: EDDY.SKEW,
          spread: EDDY.SPREAD,
          wanderM: between(EDDY.WANDER_M, draw(6)),
          wanderLaps: Math.round(between(EDDY.WANDER_LAPS, draw(7))),
          wanderPhase: draw(8) * TURN,
        },
      },
      true
    );
  }
}

/**
 * How far off an animal is drawn, metres from the eye. There its body is one to
 * six pixels long at 1080 rows, a speck and no longer an animal, and a match
 * keeps a thousand of them moving. A lantern and a manta read across a quarter,
 * so neither has a limit. Where a body *is* never depends on it: only whether
 * this frame spends anything on it.
 */
export const LIFE_SEEN_M: Record<string, number> = {
  'env-rim-crab': 500,
  'env-shoal-fry': 700,
  'env-deep-fish': 1400,
  'env-outer-fish': 1700,
  'env-comb-jelly': 3500,
};
