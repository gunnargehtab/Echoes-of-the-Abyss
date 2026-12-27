/**
 * Living coral at the foot of a kelp wall, High's alone
 * (docs/art-direction.md, "Environmental Shapes"; #2368).
 *
 * The Kelp Labyrinth's walls stand 1,100 and 1,350 m over its corridors, and
 * kelp grows on their level tops and nowhere below, so at High their faces
 * stood black. The owner took the walls with some light on those faces, from
 * something at their foot: a colony of the coral growth, whose tips glow there
 * as every growth's do, and which throws one wide light up the face
 * (worldLights.ts `reefLights`, `reefGlows`).
 *
 * One rule for every map, and no map by name. It says nothing a chart does
 * not: that kelp stands on a wall here. On plain ground it reads a cell and the
 * four beside it, so a ground delta moves only the reef next to it. On eroded
 * ground (`ReefOn.floorM`) the drawn foot answers to cells further off, and a
 * colony gives way to the ones before it, so a delta could move others; no map
 * drawn so has one (seabed.ts `ERODED_MAPS`).
 */
import { Biome, DEPTH_BANDS, DepthBand } from '@echoes/shared';
import type { ResourceNodeInfo } from '@echoes/shared';
import { ENVIRONMENT_PROPS, fieldRadiusM, meetsPlan, propHash } from './environment.ts';
import type { LandmarkStand, PropPlacement, PropSpec, TerrainGrid } from './environment.ts';

/**
 * Where a colony stands, and its shape. SPEC since the owner accepted it on 27 December 2026,
 * for what the doc gives: the deepest foot, the least wall, one cell in two, how many
 * growths, and how far out from a worn wall's foot the heart stands. How those stand to one another is TUNABLE, as a bed's groves are.
 */
export const REEF = {
  SLUG: 'env-coral-growth',
  /** The deepest floor one grows from, metres: under it the Abyssal keeps its dark. */
  FOOT_M: DEPTH_BANDS[DepthBand.MidWater].max,
  /** How far over that floor the kelp has to stand, metres: a wall, and no shelf's step. */
  STEP_M: 1000,
  /** One cell in this many along a wall has a colony, so a lit stretch follows a dark one. */
  EVERY: 2,
  /** A colony's size, which its light and its count of growths go by. */
  SIZE: [0.6, 1.25],
  /** Growths in a colony of size 1. */
  GROWTHS: 7,
  /** A growth's scale: the heart has the most, and the rest lie between. */
  SCALE: [0.9, 2.4],
  /** How far the heart stands from the slope's foot, metres in plan. */
  HEART_UP_M: [45, 75],
  /** How far along the wall from its cell's middle at most, metres. */
  JITTER_M: 60,
  /**
   * How far from the heart the others stand, metres: the least, and about the
   * most at size 1, which a growth's own lot takes to 58.
   */
  SPREAD_M: [14, 52],
  /** That spread up the slope against the spread along the wall. */
  SQUASH: 0.7,
  /**
   * On eroded ground (`ReefOn.floorM`), how far out from the drawn foot the
   * heart stands instead, metres. A face there is a scarp 80 m wide, too steep
   * to seat a colony on, and wanders either side of the cell edge: measured
   * from the cell's middle, 9 of the Kelp Labyrinth's 71 hearts hung on a
   * cliff over 60 degrees and others stood 100 m out from the wall (#2417).
   */
  FOOT_OUT_M: [10, 30],
  /** The rise that says the wall has begun, as a share of its step, and how finely it is looked for, metres. */
  FOOT_RISE: 0.02,
  FOOT_STEP_M: 4,
  /** How far along its wall a crowded colony is tried, nearest first, metres. */
  SLIDE_M: [15, -15, 30, -30, 45, -45, 60, -60, 75, -75],
  /** Which of many such layouts every map wears. */
  SALT: 7,
} as const;

/** What the rule reads: a map's cells, its fields, and everything already stood on them. */
export interface ReefOn {
  terrain: TerrainGrid;
  fields: readonly ResourceNodeInfo[];
  standing: readonly PropPlacement[];
  /** The ground each landmark on the map takes. */
  plans: readonly LandmarkStand['plan'][];
  /**
   * The floor as the view draws it between the cells, metres of depth and no
   * relief, where it draws them eroded (seabed.ts `erodedGroundAtM`, #2417). A
   * colony then stands at the drawn foot. Absent, the ground is the plain
   * blend, whose slope starts at the foot cell's middle.
   */
  floorM?: ((xM: number, yM: number) => number) | undefined;
}

/** From a cell to the one beside it, by column and row: a wall stands on that side. */
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Every reef a map stands, cell by cell, a colony at a time with its heart first. */
export function wallReefs(
  { terrain, fields, standing, plans, floorM }: ReefOn,
  specs: readonly PropSpec[] = ENVIRONMENT_PROPS
): PropPlacement[] {
  const { cols, rows, floor, ceiling, biomes } = terrain;
  const coral = specs.find(({ slug }) => slug === REEF.SLUG);
  if (coral === undefined) return [];
  const footprints = new Map(specs.map((spec) => [spec.slug, spec.footprintM]));
  const radius = ({ slug, scale }: PropPlacement) => ((footprints.get(slug) ?? 0) * scale) / 2;
  const near = new Map<number, PropPlacement[]>();
  for (const prop of standing) {
    const at = near.get(prop.cellIndex);
    if (at === undefined) near.set(prop.cellIndex, [prop]);
    else at.push(prop);
  }
  /** Whether nothing else stands where a growth would, a corner's other colony among it. */
  const bare = (growth: PropPlacement, corner: readonly PropPlacement[]): boolean => {
    const own = radius(growth);
    const off = (x: number, y: number) => Math.hypot(x - growth.xM, y - growth.yM);
    const clear = (prop: PropPlacement) => off(prop.xM, prop.yM) >= radius(prop) + own;
    if (fields.some((field) => off(field.x, field.y) < fieldRadiusM(field) + own)) return false;
    if (plans.some((plan) => meetsPlan(growth, coral, plan))) return false;
    return (
      corner.every(clear) &&
      [-1, 0, 1].every((dr) =>
        [-1, 0, 1].every((dc) => (near.get(growth.cellIndex + dr * cols + dc) ?? []).every(clear))
      )
    );
  };

  const reefs: PropPlacement[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const foot = row * cols + col;
      if (ceiling[foot] !== 0 || floor[foot]! > REEF.FOOT_M) continue;
      if (biomes[foot] === Biome.KelpForest) continue;
      // A corner has two walls, and may have a colony at the foot of each.
      const corner: PropPlacement[] = [];
      for (const [side, [dc, dr]] of SIDES.entries()) {
        const [c, r] = [col + dc, row + dr];
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const wall = r * cols + c;
        if (ceiling[wall] !== 0 || biomes[wall] !== Biome.KelpForest) continue;
        if (floor[foot]! - floor[wall]! < REEF.STEP_M) continue;
        // One of each `EVERY` cells along the wall, by the wall's own line.
        const [along, across] = dc === 0 ? [col, row] : [row, col];
        const lot = propHash([Math.floor(along / REEF.EVERY), across, side, REEF.SALT]);
        if (along % REEF.EVERY !== Math.floor(lot * REEF.EVERY)) continue;
        // What stands of a colony here: nothing, where its heart cannot.
        const stands = (slideM: number): PropPlacement[] => {
          const [heart, ...rest] = colony(terrain, col, row, side, floorM, slideM);
          // A drawn foot may lie past the cell edge, in the wall's own cell, and
          // so near another cell's colony round a corner of the wall.
          const beside = floorM === undefined ? corner : [...reefs, ...corner];
          if (heart === undefined || !bare(heart, beside)) return [];
          const own = ({ cellIndex }: PropPlacement) =>
            cellIndex === foot || (floorM !== undefined && cellIndex === wall);
          return [heart, ...rest.filter((growth) => own(growth) && bare(growth, beside))];
        };
        // On eroded ground a crowded one slides along its wall to the first
        // place that holds it whole, or the one that holds the most of it.
        let best = stands(0);
        if (floorM !== undefined) {
          const whole = colony(terrain, col, row, side, floorM).length;
          for (const slideM of REEF.SLIDE_M) {
            if (best.length === whole) break;
            const there = stands(slideM);
            if (there.length > best.length) best = there;
          }
        }
        corner.push(...best);
      }
      reefs.push(...corner);
    }
  }
  return reefs;
}

/** A colony's growths, the heart first, on the slope one cell raises toward its neighbour. */
function colony(
  { cols, cellM, floor }: TerrainGrid,
  col: number,
  row: number,
  side: number,
  floorM: ReefOn['floorM'],
  slideM = 0
): PropPlacement[] {
  const [dc, dr] = SIDES[side]!;
  const at = (up: number, along: number) => ({
    xM: (col + 0.5) * cellM + dc * up + (dc === 0 ? along : 0),
    yM: (row + 0.5) * cellM + dr * up + (dc === 0 ? 0 : along),
  });
  const lot = (n: number) => propHash([col, row, side, REEF.SALT, n]);
  const between = ([from, to]: readonly [number, number], at: number) => from + (to - from) * at;
  const size = between(REEF.SIZE, lot(2));
  const heartUp = between(REEF.HEART_UP_M, lot(3));
  const heartOut = between(REEF.FOOT_OUT_M, lot(3));
  const foot = floor[row * cols + col]!;
  const begun = foot - (foot - floor[(row + dr) * cols + col + dc]!) * REEF.FOOT_RISE;
  /** How far from the cell's middle the ground stays level before the drawn wall, short of the wall cell's own. */
  const footUp = (along: number): number => {
    let level = 0;
    for (let up = 0; up < cellM; up += REEF.FOOT_STEP_M) {
      const { xM, yM } = at(up, along);
      if (floorM!(xM, yM) < begun) break;
      level = up;
    }
    return level;
  };
  const heartAlong = REEF.JITTER_M * (lot(1) * 2 - 1) + slideM;
  const count = Math.round(REEF.GROWTHS * size);
  const [nearest, farthest] = REEF.SPREAD_M;
  return Array.from({ length: count }, (_, k) => {
    // The heart, then the rest spread evenly round it.
    const angle = lot(20 + k) * Math.PI * 2;
    const off =
      k === 0
        ? 0
        : nearest + (farthest * size - nearest) * Math.sqrt(k / count) * (0.75 + 0.5 * lot(40 + k));
    const climb = off * Math.sin(angle) * REEF.SQUASH;
    const along = heartAlong + off * Math.cos(angle);
    // The plain wall rises from the foot cell's middle to its neighbour's. An
    // eroded one rises from its own foot, which each growth keeps in front of.
    const up =
      floorM === undefined
        ? Math.max(4, heartUp + climb)
        : footUp(along) - Math.abs(heartOut - climb);
    const { xM, yM } = at(up, along);
    return {
      slug: REEF.SLUG,
      xM,
      yM,
      yawRad: lot(100 + k) * Math.PI * 2,
      scale: between(REEF.SCALE, k === 0 ? 1 : 0.65 * (1 - lot(120 + k))),
      cellIndex: Math.floor(yM / cellM) * cols + Math.floor(xM / cellM),
      reef: k === 0 ? size : 0,
    };
  });
}
