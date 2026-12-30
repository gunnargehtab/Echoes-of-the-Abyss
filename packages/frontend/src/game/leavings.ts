/**
 * What people left on the seabed: where the five storytelling props stand
 * (docs/environments.md, "Where they stand"; #2371).
 *
 * The scatter dresses a biome in what grows and breaks there. These five say
 * somebody was here, and each has a kind of ground its story is about, so they
 * are stood by a rule of their own: one of each story to a quarter of the
 * chart, beside something that glows where the ground has it, since a dead
 * thing carries no light and unlit rust at 2,600 m is not there to be seen.
 * Never by hand, and from nothing but the published map, so they stand the same
 * on every client and say nothing a chart does not.
 *
 * Every piece lies on level cells of the story's ground and keeps clear of what
 * the scatter stands, so nothing else moves for it.
 */
import { Biome } from '@echoes/shared';
import type { ResourceNodeInfo } from '@echoes/shared';
import { fieldRadiusM, propHash } from './environment.ts';
import type { KelpBed, PropPlacement, PropSpec, TerrainGrid } from './environment.ts';

/** TUNABLE, all of them: the rule's distances. */
export const LEAVINGS = {
  /** Cells along a quarter's side: 4 km, so a skirmish map has four or six. */
  QUARTER: 16,
  /** The most a neighbour's floor may differ, metres of depth: ground a wreck can lie on. */
  STEP_M: 60,
  /** What stays bare between a piece and the scatter's nearest prop, metres. */
  CLEAR_M: 10,
  /** How far a story keeps from the rim of a live field and of a marked bed, metres. */
  FIELD_CLEAR_M: 120,
  /** Ways tried round one light, or in one cell, before the next. */
  TRIES: 10,
  /**
   * Which of many such layouts every map wears, as `PLACES.SALT` is: of 990
   * tried, one that puts nothing within 330 m of a seat's buildings, which the
   * backend's environmentBudget test holds, and a story in the opening frame of
   * two skirmish seats and six missions.
   */
  SALT: 493053230,
} as const;

/** One prop of a story: metres along and across its heading from the first, and its own turn. */
interface Piece {
  slug: string;
  alongM: number;
  acrossM: number;
  turnRad: number;
  scale: number;
}

/** A kind of ground a story stands on, and the glowing thing it stands beside there. */
interface Ground {
  biome: Biome;
  /** The lit prop, and how far from it the first piece stands, metres. */
  beside?: { slug: string; nearM: number; farM: number };
}

interface Story {
  /** The ground it stands on, the best first. */
  grounds: readonly Ground[];
  /** `lot(n)` is the story's own nth draw, in [0, 1). */
  pieces(lot: (n: number) => number): Piece[];
}

const alone = (slug: string) => (): Piece[] => [
  { slug, alongM: 0, acrossM: 0, turnRad: 0, scale: 1 },
];

const STACK = 'env-vent-chimney';
/** Metres between a dead pipe's two lengths: their joint, parted. */
const JOINT_M = 3;
const PIPE_M = 70;
/** From the rig's middle to its pipe's open mouth, metres. */
const RIG_M = 26;

/** The four stories, in the order they are stood. */
export const STORIES: readonly Story[] = [
  // Dead works. "A field is worked until it is finished and then left on the
  // registry" (docs/world-map.md §3): the rig, beside the vent it was sunk for,
  // and two lengths of its pipe on one line away from it. The model begins on
  // an open mouth and ends under silt, so the second takes up the line where
  // the first went down, a few degrees off it.
  {
    grounds: [
      { biome: Biome.ThermalVein, beside: { slug: STACK, nearM: 38, farM: 62 } },
      { biome: Biome.ThermalVein },
      { biome: Biome.OpenWater },
    ],
    pieces: (lot) => {
      const bend = (lot(1) < 0.5 ? -1 : 1) * (0.08 + 0.1 * lot(2));
      const joint = RIG_M + PIPE_M + JOINT_M;
      return [
        {
          slug: 'env-mining-rig',
          alongM: 0,
          acrossM: 0,
          turnRad: lot(3) * Math.PI * 2,
          scale: 1,
        },
        {
          slug: 'env-dead-pipeline',
          alongM: RIG_M + PIPE_M / 2,
          acrossM: 0,
          turnRad: 0,
          scale: 1,
        },
        {
          slug: 'env-dead-pipeline',
          alongM: joint + (Math.cos(bend) * PIPE_M) / 2,
          acrossM: (Math.sin(bend) * PIPE_M) / 2,
          turnRad: bend,
          scale: 1,
        },
      ];
    },
  },
  // A wreck lies wherever it stopped: in the open kelp, by the light of a
  // plant, or on the plain.
  {
    grounds: [
      { biome: Biome.KelpForest, beside: { slug: 'env-kelp-cluster', nearM: 40, farM: 70 } },
      { biome: Biome.OpenWater },
    ],
    pieces: alone('env-wreck-hauler'),
  },
  // A colony, not a specimen: two growths and a smaller third, on the heat of a
  // stack, or at the foot of a trench.
  {
    grounds: [
      { biome: Biome.ThermalVein, beside: { slug: STACK, nearM: 26, farM: 38 } },
      { biome: Biome.AbyssalTrench },
    ],
    pieces: (lot) =>
      [1, 0.85, 0.65].map((scale, k) => ({
        slug: 'env-chitin-growth',
        alongM: k === 0 ? 0 : 26 + 6 * lot(k),
        acrossM: k === 0 ? 0 : (k === 1 ? 1 : -1) * (14 + 5 * lot(k + 2)),
        turnRad: lot(k + 7) * Math.PI * 2,
        scale,
      })),
  },
  // The one that carries a light of its own.
  { grounds: [{ biome: Biome.ResonanceField }], pieces: alone('env-crystal-shrine') },
];

type Stood = readonly { placement: PropPlacement; spec: PropSpec }[];

/** What the rule reads of a map: its cells, and what the room and the scatter put on them. */
export interface LeftOn {
  terrain: TerrainGrid;
  fields: readonly ResourceNodeInfo[];
  beds: readonly KelpBed[];
  /** Whether its kelp is a garden's, where nobody leaves a wreck lying. */
  garden?: boolean;
  /** Everything the scatter stands in a match, which a story gives way to. */
  standing: Stood;
  /** What of it stands on the chart too, and so may light a story there as here. */
  always: Stood;
}

/**
 * Every story a map's quarters hold, a story at a time, quarters in reading
 * order: the Rift's chart stands the first of each list, and a match the whole
 * (environment.ts `placeAll`).
 */
export function leavings(map: LeftOn, specs: readonly PropSpec[]): PropPlacement[][][] {
  const { cols, rows, cellM } = map.terrain;
  const bySlug = new Map(specs.map((spec) => [spec.slug, spec]));
  const near = new Map<number, { placement: PropPlacement; spec: PropSpec }[]>();
  for (const stood of map.standing) {
    const at = near.get(stood.placement.cellIndex);
    if (at === undefined) near.set(stood.placement.cellIndex, [stood]);
    else at.push(stood);
  }
  const taken = new Set<number>();

  /** Whether a story's pieces, all of them, lie on level bare ground of its own. */
  const fits = (pieces: readonly PropPlacement[], biome: Biome): boolean => {
    const held = new Set<number>();
    for (const piece of pieces) {
      for (const [x, y] of planCorners(piece, bySlug.get(piece.slug)?.lies ?? [0, 0])) {
        const [col, row] = [Math.floor(x / cellM), Math.floor(y / cellM)];
        held.add(col < 0 || col >= cols ? -1 : row * cols + col);
      }
      if (!bare(piece, bySlug, near, cols)) return false;
      const off = (at: { x: number; y: number }, radiusM: number) =>
        Math.hypot(at.x - piece.xM, at.y - piece.yM) > radiusM + LEAVINGS.FIELD_CLEAR_M;
      if (!map.fields.every((field) => off(field, fieldRadiusM(field)))) return false;
      if (!map.beds.every((bed) => off(bed, bed.radiusM))) return false;
    }
    for (const i of held) {
      if (map.terrain.biomes[i] !== biome || taken.has(i)) return false;
      if (!levelCell(map.terrain, i)) return false;
    }
    for (const i of held) taken.add(i);
    return true;
  };

  return STORIES.map((story, s) => {
    const stood: PropPlacement[][] = [];
    for (let row0 = 0; row0 < rows; row0 += LEAVINGS.QUARTER) {
      for (let col0 = 0; col0 < cols; col0 += LEAVINGS.QUARTER) {
        const found = inQuarter(map, story, s, col0, row0, fits);
        if (found !== null) stood.push(found);
      }
    }
    return stood;
  });
}

/** The first place in a quarter's own order a story fits, stood; null where none does. */
function inQuarter(
  { terrain, always, garden = false }: LeftOn,
  story: Story,
  s: number,
  col0: number,
  row0: number,
  fits: (pieces: readonly PropPlacement[], biome: Biome) => boolean
): PropPlacement[] | null {
  const { cols, rows, cellM } = terrain;
  const inside = (index: number) => {
    const [col, row] = [index % cols, Math.floor(index / cols)];
    return (
      col >= col0 && row >= row0 && col < col0 + LEAVINGS.QUARTER && row < row0 + LEAVINGS.QUARTER
    );
  };
  for (const [g, { biome, beside }] of story.grounds.entries()) {
    if (garden && biome === Biome.KelpForest) continue;
    // Where to look: round each light of the quarter, or in each of its cells.
    const spots = (
      beside === undefined
        ? Array.from({ length: cols * rows }, (_, index) => ({
            index,
            xM: ((index % cols) + 0.5) * cellM,
            yM: (Math.floor(index / cols) + 0.5) * cellM,
          }))
        : always
            .filter(({ placement }) => placement.slug === beside.slug && placement.glow !== 0)
            .map(({ placement }) => ({
              index: placement.cellIndex,
              xM: placement.xM,
              yM: placement.yM,
            }))
    )
      .filter(({ index }) => inside(index) && terrain.biomes[index] === biome)
      .map((spot) => ({
        ...spot,
        seed: [Math.round(spot.xM), Math.round(spot.yM), cols, rows, s, g, LEAVINGS.SALT],
      }));
    const order = spots
      .map((spot) => ({ spot, lot: propHash(spot.seed) }))
      .sort((a, b) => a.lot - b.lot);
    for (const { spot } of order) {
      for (let k = 0; k < LEAVINGS.TRIES; k++) {
        const lot = (n: number) => propHash([...spot.seed, k, n]);
        const way = lot(20) * Math.PI * 2;
        const [nearM, farM] =
          beside === undefined ? [0, 0.35 * cellM] : [beside.nearM, beside.farM];
        const r = nearM + (farM - nearM) * lot(21);
        // Away from its light, up to a sixth of a turn either way, so the light
        // falls on the first piece and the rest leads off into the dark.
        const heading = -way + (lot(22) - 0.5) * (beside === undefined ? 2 : 2 / 3) * Math.PI;
        const pieces = story
          .pieces(lot)
          .map((piece) =>
            lay(piece, spot.xM + r * Math.cos(way), spot.yM + r * Math.sin(way), heading, terrain)
          );
        if (fits(pieces, biome)) return pieces;
      }
    }
  }
  return null;
}

/** A piece where a story's heading puts it: three's yaw turns +x toward -z, north on the map. */
function lay(
  piece: Piece,
  xM: number,
  yM: number,
  heading: number,
  { cols, cellM }: TerrainGrid
): PropPlacement {
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const x = xM + piece.alongM * cos + piece.acrossM * sin;
  const y = yM - piece.alongM * sin + piece.acrossM * cos;
  const full = Math.PI * 2;
  return {
    slug: piece.slug,
    xM: x,
    yM: y,
    yawRad: (((heading - piece.turnRad) % full) + full) % full,
    scale: piece.scale,
    cellIndex: Math.floor(y / cellM) * cols + Math.floor(x / cellM),
  };
}

/** The four corners of a turned plan on the map, metres. */
export function planCorners(
  { xM, yM, yawRad, scale }: PropPlacement,
  [longM, acrossM]: readonly [number, number]
): [number, number][] {
  const [cos, sin] = [Math.cos(yawRad), Math.sin(yawRad)];
  return [-0.5, 0.5].flatMap((u) =>
    [-0.5, 0.5].map((v): [number, number] => {
      const [x, z] = [u * longM * scale, v * acrossM * scale];
      return [xM + x * cos + z * sin, yM - x * sin + z * cos];
    })
  );
}

/** Whether a cell is open, unroofed, off the map's edge, and as level as its eight neighbours. */
function levelCell({ cols, rows, floor, ceiling }: TerrainGrid, own: number): boolean {
  const [col, row] = [own % cols, Math.floor(own / cols)];
  if (own < 0 || col < 1 || row < 1 || col > cols - 2 || row > rows - 2) return false;
  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      const i = r * cols + c;
      if (ceiling[i] !== 0) return false;
      if (Math.abs(floor[i]! - floor[own]!) > LEAVINGS.STEP_M) return false;
    }
  }
  return true;
}

/** Whether nothing the scatter stands meets a piece's own plan, with `CLEAR_M` round it. */
function bare(
  piece: PropPlacement,
  specs: ReadonlyMap<string, PropSpec>,
  near: ReadonlyMap<number, { placement: PropPlacement; spec: PropSpec }[]>,
  cols: number
): boolean {
  const lies = specs.get(piece.slug)?.lies;
  // A registry without the row stands none of its story.
  if (lies === undefined) return false;
  const [cos, sin] = [Math.cos(piece.yawRad), Math.sin(piece.yawRad)];
  for (const dr of [-1, 0, 1]) {
    for (const dc of [-1, 0, 1]) {
      for (const { placement, spec } of near.get(piece.cellIndex + dr * cols + dc) ?? []) {
        const dx = placement.xM - piece.xM;
        const dy = placement.yM - piece.yM;
        const along = Math.max(0, Math.abs(dx * cos - dy * sin) - (lies[0] * piece.scale) / 2);
        const across = Math.max(0, Math.abs(dx * sin + dy * cos) - (lies[1] * piece.scale) / 2);
        const reach = (spec.footprintM * placement.scale) / 2 + LEAVINGS.CLEAR_M;
        if (along * along + across * across < reach * reach) return false;
      }
    }
  }
  return true;
}
