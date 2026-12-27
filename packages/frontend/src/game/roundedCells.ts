/**
 * The free-water study's cells, rounded — docs/free-water-slice.md §9,
 * "Crater walls", and the study's clause in docs/map-visuals.md §4.
 *
 * A map is painted by cell centre, so an authored ellipse arrives as a
 * staircase of 250 m cells, and drawn on the cell edges it reads from the
 * survey dolly as squares (#1774). This rounds the staircase between the
 * centres and nowhere else. Each kind of ground — rock, or one biome at one
 * floor and ceiling — is blurred as a share of the map, the shares summing
 * to one everywhere, and the kind with the largest share holds a point. A
 * one-cell jog spreads into a curve, a corner rounds, and where three kinds
 * meet the junction settles into a Y rather than one kind spiking into the
 * gap the other two leave, which is what blurring each kind's distance on
 * its own did. Each kind's rounded edge is read back as a signed distance,
 * and how far it moved from the cell edges is bounded by `LICENCE_M`, under
 * half a cell. Every cell centre keeps its own kind with `CENTRE_MARGIN_M` to
 * spare: where the rounding would carry an edge nearer, the edge bends round
 * the centre instead, inside `CENTRE_BEND_M` of it (#1774). So the edge
 * follows the authored curve wherever no centre stands close to it.
 *
 * Rounded alone, a straight run of cells stays a ruled line, and the garden,
 * the wall and the pool read from the survey dolly as rounded boxes (#1774,
 * the owner's call in session on 10 November 2026). So the rounded field is
 * then wandered: read through a slow warp of the plan, its direction a
 * fixed field of position, so every kind's edge meanders together and a
 * junction stays one junction. The warp is cut back wherever the rounding has already
 * spent the licence, so the two together still move no edge as far as
 * `LICENCE_M`; it is nothing where a roof holds the cell edges; and the
 * centres' bend runs again after it, so every centre keeps its margin.
 *
 * The field holds each kind's rounded signed distance on the study mesh's
 * own grid (perspectiveTerrain.ts `ERODED_VERTS_PER_CELL`), every vertex and
 * every cell centre one of its samples, so a reader at a centre reads the
 * margin the bend gave it exactly
 * (`roundedDistances`). Between samples it reads them blended, which keeps
 * the edge the blur's own curve: adding the cells' exact distance to a
 * blended move instead put that distance's ridge back into the edge, a bend
 * on every staircase corner's bisector.
 *
 * Pure data, no three.js, and render-only like everything the bake and the
 * heightfield draw: the cells stay the truth the simulation plays on.
 * The study's look reads it, and at High the shipped maps named in seabed.ts
 * `ERODED_MAPS` (`erodedGroundAtM`).
 */

import type { TerrainPayload } from '../net/GameClient.ts';

export const ROUNDED_CELLS = {
  /** TUNABLE — field samples along a cell's side: one every 31.25 m at 250 m cells. */
  SAMPLES_PER_CELL: 8,
  /**
   * SPEC (docs/map-visuals.md §4) — the blur's standard deviation, metres. Seven tenths of a cell
   * spreads a one-cell jog over about three cells, which is what an
   * ellipse's staircase needs to read as its curve rather than as a stair
   * with its corners cut (#1774, after a first pass at half a cell left each
   * jog a chamfer). Wider, and a ring two cells thick — the bowl between the
   * rim and the pocket — loses its corners to the kinds either side of it.
   */
  SIGMA_M: 175,
  /**
   * SPEC (docs/map-visuals.md §4) — the most the rounding moves an edge, metres: a soft bound, so
   * a corner cut deeper than the licence eases into it rather than printing
   * the licence's own outline. Under half a cell, the study's clause in
   * docs/map-visuals.md §4. A move under `KNEE_M` passes untouched.
   */
  LICENCE_M: 115,
  KNEE_M: 80,
  /**
   * SPEC (docs/map-visuals.md §4) — how far inside its own rounded edge every cell centre stands,
   * metres, and so how far either side of an edge the drawn ground can ramp
   * (seabed.ts `erodedReachM`) with each centre still reading its own floor.
   */
  CENTRE_MARGIN_M: 40,
  /**
   * TUNABLE — how far round a centre an edge bends to keep that margin,
   * metres: under half the spacing of centres, so no two bends meet.
   */
  CENTRE_BEND_M: 110,
  /**
   * How far the field's distances look for an edge, in cells: past where a
   * kind's move is let go, and past any kind that can weigh at a point. A
   * kind further off reads as this far.
   */
  SEARCH_CELLS: 3,
  /**
   * How far off a kind may be and still be asked about at a point
   * (`RoundedCells.near`), metres. A kind weighs from 80 m outside its edge,
   * and its fill is gone 60 m from a drawn edge, which lies halfway between
   * two kinds: 120 m behind the nearest. The nearest is never more than a few
   * metres outside its own (roundedCells.test.ts), which the rest covers.
   */
  NEAR_M: 140,
  /**
   * TUNABLE — within half a cell of a roofed cell nothing rounds or wanders,
   * and the hold eases off over the next half. The roof over a passage stands
   * its curtains on the cell edges (passages.ts), so the ground under them
   * keeps them. The ease was a whole cell until the wander (#1774): it held
   * half the wall either side of the cut at or near its ruled edges.
   */
  ROOF_HOLD_CELLS: 0.5,
  ROOF_EASE_CELLS: 0.5,
  /**
   * SPEC (docs/map-visuals.md §4) — the most the wander moves an edge, metres, where the rounding
   * has moved it nowhere: a straight run of cells. A centre stands half a
   * cell from that run, so 75 m leaves it 50 m inside its kind, past the
   * margin. Where the rounding has moved an edge the wander has what the
   * licence has left, less `WANDER_SPARE_M` for the field's own sampling.
   */
  WANDER_M: 75,
  WANDER_SPARE_M: 5,
  /**
   * SPEC (docs/map-visuals.md §4) — the wander's two wavelengths, metres, and the finer one's share
   * of it. The slow one bows a run of several cells; the finer breaks the
   * bow, and is still four times a scarp's width (seabed.ts `erodedReachM`,
   * twice over) and ten of the study mesh's 31.25 m steps, so the mesh draws
   * it. Neither is a multiple of the cell, so no bow repeats on the grid.
   * Shorter, or driven harder, and the warp folds (roundedCells.test.ts):
   * 560 and 230 m at a gain of 3.2 cusped the garden's north edge.
   */
  WANDER_WAVELENGTH_M: 800,
  WANDER_FINE_WAVELENGTH_M: 340,
  WANDER_FINE_SHARE: 0.25,
  /**
   * How hard the warp's noise is driven before it is held to the unit disc:
   * value noise seldom nears its bounds. Undriven the warp is two fifths of
   * its amplitude long on average; driven, seven tenths.
   */
  WANDER_GAIN: 2.5,
  /**
   * TUNABLE — the warp's seed, picked for the study's own map. Value noise
   * has calm stretches, and a seed can lay one along a whole side: the first
   * field tried, under other salts, left the garden's south side within 12 m
   * of its line. Of 160 seeds this one bowed the study's eight long runs
   * furthest at its least: 43 m, the garden's east side, as
   * perspectiveTerrain.test.ts reads it, and that test holds 40.
   */
  WANDER_SEED: 0x9c41e68f,
} as const;

/** One kind of ground: what the drawn ground can tell apart across an edge. */
export interface GroundKind {
  rock: boolean;
  /** Open water under a ceiling: a roofed passage (passages.ts). */
  roofed: boolean;
  biome: number;
  floorM: number;
  ceilingM: number;
}

export interface RoundedCells {
  readonly cols: number;
  readonly rows: number;
  readonly cellM: number;
  readonly kinds: readonly GroundKind[];
  /** Per cell, the index of its kind. */
  readonly kindOf: Uint16Array;
  /** Samples along x and z: `cols * SAMPLES_PER_CELL + 1`, and the rows'. */
  readonly nx: number;
  readonly nz: number;
  readonly stepM: number;
  /**
   * Per kind, per sample: how far the rounding and the wander move that
   * kind's signed distance, metres.
   */
  readonly moves: readonly Float32Array[];
  /** Per kind, per sample: the rounded signed distance itself, the exact one plus its move. */
  readonly rounded: readonly Float32Array[];
  /** Per sample: the largest move over every kind, as a magnitude. */
  readonly most: Float32Array;
  /** Per sample: 0 where a roof holds the cell edges, 1 where nothing does. */
  readonly hold: Float32Array;
  /**
   * Per square between four samples, row-major over `nx - 1` columns: the kinds
   * whose rounded ground comes within `NEAR_M` of it. The rest are too far off
   * to weigh there, or to colour it (seabed.ts `erodedGroundAtM`).
   */
  readonly near: readonly Uint8Array[];
  /** Every kind, for a reader that asks them all. */
  readonly every: Uint8Array;
}

const isRockCell = (terrain: TerrainPayload, i: number) => terrain.ceiling[i]! > terrain.floor[i]!;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The kinds a map's cells fall into, and each cell's. Rock is one kind whatever its numbers. */
function groundKinds(terrain: TerrainPayload): { kinds: GroundKind[]; kindOf: Uint16Array } {
  const kinds: GroundKind[] = [];
  const index = new Map<string, number>();
  const kindOf = new Uint16Array(terrain.cols * terrain.rows);
  for (let i = 0; i < kindOf.length; i++) {
    const rock = isRockCell(terrain, i);
    const key = rock ? 'rock' : `${terrain.biomes[i]}|${terrain.floor[i]}|${terrain.ceiling[i]}`;
    let k = index.get(key);
    if (k === undefined) {
      k = kinds.length;
      index.set(key, k);
      kinds.push({
        rock,
        roofed: !rock && terrain.ceiling[i]! > 0,
        biome: terrain.biomes[i]!,
        floorM: terrain.floor[i]!,
        ceilingM: terrain.ceiling[i]!,
      });
    }
    kindOf[i] = k;
  }
  return { kinds, kindOf };
}

/** The distance from a point to an axis-aligned segment. */
function segmentDistance(
  x: number,
  z: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number
): number {
  const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0;
  const dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
  // Square to the segment the root is the leg itself, and most reads are.
  return dx === 0 ? dz : dz === 0 ? dx : Math.hypot(dx, dz);
}

/**
 * Every edge between two cells of different kinds, the east and south edge
 * of each cell once. An edge on the map's own perimeter has no second cell
 * and is the rim's, not a change of ground.
 */
function kindEdges(
  cols: number,
  rows: number,
  cellM: number,
  kindOf: Uint16Array
): { edges: Float64Array; byCell: number[][] } {
  const list: number[] = [];
  const byCell: number[][] = Array.from({ length: cols * rows }, () => []);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = kindOf[r * cols + c]!;
      if (c + 1 < cols) {
        const b = kindOf[r * cols + c + 1]!;
        if (b !== a) {
          byCell[r * cols + c]!.push(list.length / 6);
          list.push((c + 1) * cellM, r * cellM, (c + 1) * cellM, (r + 1) * cellM, a, b);
        }
      }
      if (r + 1 < rows) {
        const b = kindOf[(r + 1) * cols + c]!;
        if (b !== a) {
          byCell[r * cols + c]!.push(list.length / 6);
          list.push(c * cellM, (r + 1) * cellM, (c + 1) * cellM, (r + 1) * cellM, a, b);
        }
      }
    }
  }
  return { edges: Float64Array.from(list), byCell };
}

/**
 * The edges owned by the cells within `reach` of a cell, Chebyshev, the nearer
 * cells' first: a reader that turns away an edge no nearer than one it has
 * (`exactDistances`) turns most of them away.
 */
function edgesNear(
  cols: number,
  rows: number,
  byCell: readonly number[][],
  col: number,
  row: number,
  reach: number
): Int32Array {
  const out: number[] = [];
  for (let ring = 0; ring <= reach; ring++) {
    for (let r = Math.max(0, row - ring); r <= Math.min(rows - 1, row + ring); r++) {
      const inner = Math.abs(r - row) < ring;
      for (let c = col - ring; c <= col + ring; c += inner ? 2 * ring : 1) {
        if (c < 0 || c >= cols) continue;
        for (const e of byCell[r * cols + c]!) out.push(e);
      }
    }
  }
  return Int32Array.from(out);
}

/**
 * The exact signed distance of each kind at a point, metres, capped at `capM`:
 * positive inside the kind's cells, negative outside, the distance being to
 * that kind's nearest edge with another kind. The edges given must be every
 * one within `capM` of the point; past the cap a kind reads `±capM`.
 */
function exactDistances(
  edges: Float64Array,
  near: ArrayLike<number>,
  home: number,
  x: number,
  z: number,
  capM: number,
  out: Float64Array
): void {
  out.fill(capM);
  for (let n = 0; n < near.length; n++) {
    const e = near[n]! * 6;
    const a = edges[e + 4]!;
    const b = edges[e + 5]!;
    // An edge no nearer along either axis is no nearer: most of a map's are
    // turned away here, before the root (#2417, a map of twelve kinds).
    const past = Math.max(out[a]!, out[b]!);
    if (edges[e]! - x >= past || x - edges[e + 2]! >= past) continue;
    if (edges[e + 1]! - z >= past || z - edges[e + 3]! >= past) continue;
    const d = segmentDistance(x, z, edges[e]!, edges[e + 1]!, edges[e + 2]!, edges[e + 3]!);
    if (d < out[a]!) out[a] = d;
    if (d < out[b]!) out[b] = d;
  }
  for (let k = 0; k < out.length; k++) if (k !== home) out[k] = -out[k]!;
}

/** One pass of a Gaussian along x or z, edge samples repeated past the grid. */
function blurPass(
  src: Float32Array,
  nx: number,
  nz: number,
  kernel: Float32Array,
  alongX: boolean
): Float32Array {
  const out = new Float32Array(src.length);
  const radius = (kernel.length - 1) / 2;
  // A kind blurs to none past the kernel's reach of its first and last share.
  const lines = alongX ? nz : nx;
  const length = alongX ? nx : nz;
  const step = alongX ? 1 : nx;
  for (let line = 0; line < lines; line++) {
    const from = alongX ? line * nx : line;
    let first = 0;
    while (first < length && src[from + first * step] === 0) first++;
    if (first === length) continue;
    let last = length - 1;
    while (src[from + last * step] === 0) last--;
    const end = Math.min(length - 1, last + radius);
    for (let i = Math.max(0, first - radius); i <= end; i++) {
      let sum = 0;
      for (let t = -radius; t <= radius; t++) {
        const j = i + t < 0 ? 0 : i + t >= length ? length - 1 : i + t;
        sum += kernel[t + radius]! * src[from + j * step]!;
      }
      out[from + i * step] = sum;
    }
  }
  return out;
}

/**
 * The standard normal's quantile (Acklam's rational approximation, about
 * nine digits): the distance, in standard deviations, at which a straight
 * edge blurred by a Gaussian leaves a kind this share.
 */
function normalQuantile(p: number): number {
  const a = [
    -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716,
    2.506628277459239,
  ];
  const b = [
    -54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972,
    -13.28068155288572,
  ];
  const c = [
    -0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0]! * q + c[1]!) * q + c[2]!) * q + c[3]!) * q + c[4]!) * q + c[5]!) /
      ((((d[0]! * q + d[1]!) * q + d[2]!) * q + d[3]!) * q + 1)
    );
  }
  if (p > 1 - low) return -normalQuantile(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((a[0]! * r + a[1]!) * r + a[2]!) * r + a[3]!) * r + a[4]!) * r + a[5]!) * q) /
    (((((b[0]! * r + b[1]!) * r + b[2]!) * r + b[3]!) * r + b[4]!) * r + 1)
  );
}

/**
 * A move held under the licence: unchanged up to the knee, then easing
 * toward the licence and never reaching it. Unchanged, the rounded edge is
 * the blur's own smooth curve; a squeeze on every move, as a tanh from zero
 * puts on it, lets the cells' staircase distance back into the edge, and
 * bends it where each jog's curve meets a straight run.
 */
function withinLicence(move: number): number {
  const { KNEE_M, LICENCE_M } = ROUNDED_CELLS;
  const size = Math.abs(move);
  if (size <= KNEE_M) return move;
  return (
    Math.sign(move) *
    (KNEE_M + (LICENCE_M - KNEE_M) * Math.tanh((size - KNEE_M) / (LICENCE_M - KNEE_M)))
  );
}

/**
 * The roofed cells' hold at every sample: 0 within half a cell of one, easing
 * to 1 a cell further. Each roof writes the samples it reaches, since few of a
 * map's are near one.
 */
function roofHolds(
  cols: number,
  cellM: number,
  roofs: readonly number[],
  nx: number,
  nz: number,
  stepM: number
): Float32Array {
  const { ROOF_HOLD_CELLS, ROOF_EASE_CELLS } = ROUNDED_CELLS;
  const reachM = (ROOF_HOLD_CELLS + ROOF_EASE_CELLS) * cellM;
  const best = new Float64Array(nx * nz).fill(Number.POSITIVE_INFINITY);
  for (const roof of roofs) {
    const [x0, z0] = [(roof % cols) * cellM, Math.floor(roof / cols) * cellM];
    const from = (at: number) => Math.max(0, Math.ceil((at - reachM) / stepM));
    const to = (at: number, n: number) =>
      Math.min(n - 1, Math.floor((at + cellM + reachM) / stepM));
    for (let iz = from(z0); iz <= to(z0, nz); iz++) {
      for (let ix = from(x0); ix <= to(x0, nx); ix++) {
        const d = segmentDistance(ix * stepM, iz * stepM, x0, z0, x0 + cellM, z0 + cellM);
        const i = iz * nx + ix;
        if (d < best[i]!) best[i] = d;
      }
    }
  }
  return Float32Array.from(best, (d) =>
    smooth(clamp((d / cellM - ROOF_HOLD_CELLS) / ROOF_EASE_CELLS, 0, 1))
  );
}

/** The share of a sample's own square, one sample across, that each cell kind covers. */
function coverage(
  kindOf: Uint16Array,
  cols: number,
  rows: number,
  cellM: number,
  x: number,
  z: number,
  half: number,
  out: Float64Array
): void {
  out.fill(0);
  const area = 4 * half * half;
  const c0 = clamp(Math.floor((x - half) / cellM), 0, cols - 1);
  const c1 = clamp(Math.floor((x + half) / cellM), 0, cols - 1);
  const r0 = clamp(Math.floor((z - half) / cellM), 0, rows - 1);
  const r1 = clamp(Math.floor((z + half) / cellM), 0, rows - 1);
  for (let r = r0; r <= r1; r++) {
    // Past the map's edge a square reads its edge cell, as every reader does.
    const z0 = r === 0 ? z - half : Math.max(z - half, r * cellM);
    const z1 = r === rows - 1 ? z + half : Math.min(z + half, (r + 1) * cellM);
    for (let c = c0; c <= c1; c++) {
      const x0 = c === 0 ? x - half : Math.max(x - half, c * cellM);
      const x1 = c === cols - 1 ? x + half : Math.min(x + half, (c + 1) * cellM);
      if (x1 <= x0 || z1 <= z0) continue;
      out[kindOf[r * cols + c]!]! += ((x1 - x0) * (z1 - z0)) / area;
    }
  }
}

/**
 * Bend each edge the rounding carried within `CENTRE_MARGIN_M` of a cell
 * centre back round it: at the centre, raise its own kind's rounded distance
 * to the margin and lower every other kind's below its negative, easing the
 * correction off over `CENTRE_BEND_M`. Centres are samples of the grid
 * (`SAMPLES_PER_CELL` is even), so a reader at a centre reads the corrected
 * value exactly. No two bends meet, so each centre's is its own.
 */
function bendRoundCentres(
  cols: number,
  rows: number,
  per: number,
  nx: number,
  nz: number,
  stepM: number,
  kindOf: Uint16Array,
  exact: readonly Float32Array[],
  moves: Float32Array[]
): void {
  const margin = ROUNDED_CELLS.CENTRE_MARGIN_M;
  const bend = ROUNDED_CELLS.CENTRE_BEND_M / stepM;
  const reach = Math.ceil(bend);
  const need = new Float64Array(moves.length);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * per + per / 2;
      const cz = r * per + per / 2;
      const at = cz * nx + cx;
      const own = kindOf[r * cols + c]!;
      let any = false;
      for (let k = 0; k < moves.length; k++) {
        const s = exact[k]![at]! + moves[k]![at]!;
        need[k] = k === own ? Math.max(0, margin - s) : -Math.max(0, s + margin);
        if (need[k] !== 0) any = true;
      }
      if (!any) continue;
      for (let dz = -reach; dz <= reach; dz++) {
        for (let dx = -reach; dx <= reach; dx++) {
          const ix = cx + dx;
          const iz = cz + dz;
          if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
          const d = Math.hypot(dx, dz) / bend;
          if (d >= 1) continue;
          const b = smooth(1 - d);
          for (let k = 0; k < moves.length; k++) moves[k]![iz * nx + ix] += need[k]! * b;
        }
      }
    }
  }
}

/** Integer-lattice hash to [-1, 1], as seabed.ts `latticeNoise`: stateless, identical everywhere. */
function latticeNoise(ix: number, iz: number, salt: number): number {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ salt;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 0x7fffffff - 1;
}

/**
 * Value noise in [-1, 1] on a lattice turned `turn` radians off the plan's
 * axes: a lattice square with the cells would bow every run of cells along
 * its own lines, and put the grid back in the ground's edges.
 */
function turnedNoise(x: number, z: number, wavelengthM: number, turn: number, salt: number) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const u = (x * c + z * s) / wavelengthM;
  const v = (z * c - x * s) / wavelengthM;
  const iu = Math.floor(u);
  const iv = Math.floor(v);
  const fu = smooth(u - iu);
  const fv = smooth(v - iv);
  const a = latticeNoise(iu, iv, salt);
  const b = latticeNoise(iu + 1, iv, salt);
  const d = latticeNoise(iu, iv + 1, salt);
  const e = latticeNoise(iu + 1, iv + 1, salt);
  return a + (b - a) * fu + (d + (e - d) * fu - a - (b - a) * fu) * fv;
}

/** The z component's salt beside the x component's, so each is a field of its own. */
const WANDER_SALT_Z = 0x1f83d9ab;

/**
 * The wander's direction and share at a point, into `out`: a vector inside
 * the unit disc, a fixed field of position that reads no cell. How far the
 * warp then reaches is read from the public cells (`wanderRoom`, and the
 * roof's hold), so the wander tells nothing the cells do not
 * (docs/map-visuals.md §4, rule 2).
 */
export function wanderAt(x: number, z: number, out: Float64Array): void {
  const R = ROUNDED_CELLS;
  const part = (salt: number) =>
    (1 - R.WANDER_FINE_SHARE) * turnedNoise(x, z, R.WANDER_WAVELENGTH_M, 0.52, salt) +
    R.WANDER_FINE_SHARE * turnedNoise(x, z, R.WANDER_FINE_WAVELENGTH_M, 1.13, salt ^ 0x9e3779b9);
  const wx = R.WANDER_GAIN * part(R.WANDER_SEED);
  const wz = R.WANDER_GAIN * part(R.WANDER_SEED ^ WANDER_SALT_Z);
  const length = Math.hypot(wx, wz);
  const held = length > 0 ? Math.tanh(length) / length : 0;
  out[0] = wx * held;
  out[1] = wz * held;
}

/** One pass of a three-sample window along x or z: each sample's largest, least or mean. */
function windowPass(
  src: Float32Array,
  nx: number,
  nz: number,
  alongX: boolean,
  take: 'most' | 'least' | 'mean'
): Float32Array {
  const out = new Float32Array(src.length);
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const i = iz * nx + ix;
      const b = src[i]!;
      const a = alongX ? (ix > 0 ? src[i - 1]! : b) : iz > 0 ? src[i - nx]! : b;
      const c = alongX ? (ix < nx - 1 ? src[i + 1]! : b) : iz < nz - 1 ? src[i + nx]! : b;
      out[i] =
        take === 'most'
          ? Math.max(a, b, c)
          : take === 'least'
            ? Math.min(a, b, c)
            : (a + b + c) / 3;
    }
  }
  return out;
}

/** A three-by-three window over a grid: each sample's largest, least or mean with its eight neighbours. */
function window(src: Float32Array, nx: number, nz: number, take: 'most' | 'least' | 'mean') {
  return windowPass(windowPass(src, nx, nz, true, take), nx, nz, false, take);
}

/**
 * How far the wander may read at each sample, metres: the furthest a read
 * can reach with the licence still unspent everywhere it could land. A read
 * `r - 1` samples off blends samples within `r` of its own, so with the most
 * the rounding spent within `r` samples known, a reach of `r - 1` samples is
 * good while that much and the spend stay inside the licence; the amplitude
 * is the best such reach. It is then eased, to its least over two samples
 * and that averaged over two, which never raises it and leaves no step in
 * it for the warp to tear an edge on.
 */
function wanderRoom(
  spent: Float32Array,
  nx: number,
  nz: number,
  stepM: number,
  wanderM: number
): Float32Array {
  const R = ROUNDED_CELLS;
  let room: Float32Array = new Float32Array(nx * nz);
  let within: Float32Array = spent;
  for (let r = 1; (r - 2) * stepM < wanderM; r++) {
    within = window(within, nx, nz, 'most');
    const reach = Math.min(wanderM, (r - 1) * stepM);
    for (let i = 0; i < room.length; i++) {
      const left = R.LICENCE_M - R.WANDER_SPARE_M - within[i]!;
      room[i] = Math.max(room[i]!, Math.min(reach, left));
    }
  }
  for (let pass = 0; pass < 2; pass++) room = window(room, nx, nz, 'least');
  for (let pass = 0; pass < 2; pass++) room = window(room, nx, nz, 'mean');
  return room;
}

/** A sample grid read bilinearly at a point, the grid's edge repeated past it. */
function sampleSamples(
  grid: Float32Array,
  nx: number,
  nz: number,
  stepM: number,
  x: number,
  z: number
): number {
  const gx = clamp(x / stepM, 0, nx - 1);
  const gz = clamp(z / stepM, 0, nz - 1);
  const ix = Math.min(nx - 2, Math.floor(gx));
  const iz = Math.min(nz - 2, Math.floor(gz));
  const fx = gx - ix;
  const fz = gz - iz;
  const a = grid[iz * nx + ix]!;
  const b = grid[iz * nx + ix + 1]!;
  const c = grid[(iz + 1) * nx + ix]!;
  const d = grid[(iz + 1) * nx + ix + 1]!;
  return a + (b - a) * fx + (c + (d - c) * fx - a - (b - a) * fx) * fz;
}

/**
 * Wander the rounded edges: each kind's rounded distance is read `wanderM`
 * at most from where it stood, along the warp (`wanderAt`), so its edge
 * meanders about the rounded line. Every kind reads through the one warp, so
 * two kinds' edge moves as one line and a junction of three stays a
 * junction. The amplitude at a sample is what the licence has left there
 * (`wanderRoom`): no read lands where the rounding and the read together
 * would pass `LICENCE_M`, and none is made where a roof holds the cell edges.
 * A sample the warp leaves alone keeps its distance to the bit.
 */
function wanderEdges(
  nx: number,
  nz: number,
  stepM: number,
  wanderM: number,
  exact: readonly Float32Array[],
  hold: Float32Array,
  moves: Float32Array[]
): void {
  const rounded = exact.map((s, k) => s.map((v, i) => v + moves[k]![i]!));
  // What the rounding has spent of the licence at a sample: the largest move
  // among the kinds whose rounded edge runs by it. A kind counts whole with
  // its edge within two samples, and for nothing past four: it has no edge
  // here for the warp to carry, whatever its distance moved by.
  const spent = new Float32Array(nx * nz);
  for (let i = 0; i < nx * nz; i++) {
    for (let k = 0; k < moves.length; k++) {
      const off = Math.abs(rounded[k]![i]!) / stepM;
      const by = 1 - smooth(clamp((off - 2) / 2, 0, 1));
      spent[i] = Math.max(spent[i]!, Math.abs(moves[k]![i]!) * by);
    }
  }
  const room = wanderRoom(spent, nx, nz, stepM, wanderM);
  const w = new Float64Array(2);
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const i = iz * nx + ix;
      const amplitude = room[i]! * hold[i]!;
      if (amplitude === 0) continue;
      const x = ix * stepM;
      const z = iz * stepM;
      wanderAt(x, z, w);
      const px = x + amplitude * w[0]!;
      const pz = z + amplitude * w[1]!;
      for (let k = 0; k < moves.length; k++) {
        moves[k]![i] = sampleSamples(rounded[k]!, nx, nz, stepM, px, pz) - exact[k]![i]!;
      }
    }
  }
}

/**
 * Build the field for a map's cells as they stand. `wanderM` is the wander's
 * amplitude: the study's unless a reader asks for the rounding alone, as a
 * test of the rounding does.
 */
export function buildRoundedCells(
  terrain: TerrainPayload,
  wanderM: number = ROUNDED_CELLS.WANDER_M
): RoundedCells {
  const { cols, rows, cellM } = terrain;
  const { kinds, kindOf } = groundKinds(terrain);
  const { edges, byCell } = kindEdges(cols, rows, cellM, kindOf);
  const per = ROUNDED_CELLS.SAMPLES_PER_CELL;
  const nx = cols * per + 1;
  const nz = rows * per + 1;
  const stepM = cellM / per;
  const roofs: number[] = [];
  for (let i = 0; i < kindOf.length; i++) if (kinds[kindOf[i]!]!.roofed) roofs.push(i);

  // Per kind on the grid: its exact signed distance, and its share of each
  // sample's square.
  const searchNear = new Map<number, Int32Array>();
  const exact = kinds.map(() => new Float32Array(nx * nz));
  const shares = kinds.map(() => new Float32Array(nx * nz));
  const hold = roofHolds(cols, cellM, roofs, nx, nz, stepM);
  const at = new Float64Array(kinds.length);
  const searchM = ROUNDED_CELLS.SEARCH_CELLS * cellM;
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = ix * stepM;
      const z = iz * stepM;
      const i = iz * nx + ix;
      const col = clamp(Math.floor(x / cellM), 0, cols - 1);
      const row = clamp(Math.floor(z / cellM), 0, rows - 1);
      const cell = row * cols + col;
      let near = searchNear.get(cell);
      if (near === undefined) {
        near = edgesNear(cols, rows, byCell, col, row, ROUNDED_CELLS.SEARCH_CELLS);
        searchNear.set(cell, near);
      }
      exactDistances(edges, near, kindOf[cell]!, x, z, searchM, at);
      for (let k = 0; k < kinds.length; k++) exact[k]![i] = at[k]!;
      coverage(kindOf, cols, rows, cellM, x, z, stepM / 2, at);
      for (let k = 0; k < kinds.length; k++) shares[k]![i] = at[k]!;
    }
  }

  // Blur every kind's share. The shares still sum to one at each sample, so
  // the kind with the most is the one rounded ground, junctions and all.
  const sigma = ROUNDED_CELLS.SIGMA_M / stepM;
  const radius = Math.ceil(3 * sigma);
  const kernel = new Float32Array(2 * radius + 1);
  let total = 0;
  for (let t = -radius; t <= radius; t++) {
    const w = Math.exp(-(t * t) / (2 * sigma * sigma));
    kernel[t + radius] = w;
    total += w;
  }
  for (let t = 0; t < kernel.length; t++) kernel[t] = kernel[t]! / total;
  const blurred = shares.map((s) =>
    blurPass(blurPass(s, nx, nz, kernel, true), nx, nz, kernel, false)
  );

  // Each kind's rounded edge, read back as a signed distance: its share less
  // the strongest other's, through the blurred straight edge's own profile,
  // so a straight edge reads exactly its distance and moves nowhere. The move
  // is that less the exact distance, bounded by the licence, held off the
  // roofs' edges, and let go a cell from the kind, where no reader weighs it.
  const from = cellM;
  const to = 1.5 * cellM;
  const most = new Float32Array(nx * nz);
  const moves = kinds.map(() => new Float32Array(nx * nz));
  for (let i = 0; i < nx * nz; i++) {
    let first = -1;
    let second = -1;
    for (let k = 0; k < kinds.length; k++) {
      const v = blurred[k]![i]!;
      if (v > first) {
        second = first;
        first = v;
      } else if (v > second) second = v;
    }
    for (let k = 0; k < kinds.length; k++) {
      const s = exact[k]![i]!;
      // Let go whole: most kinds, at most samples of a map with many.
      if (Math.abs(s) >= to) continue;
      const share = blurred[k]![i]!;
      const margin = share - (share === first ? second : first);
      const rounded =
        ROUNDED_CELLS.SIGMA_M * normalQuantile(clamp((1 + margin) / 2, 1e-6, 1 - 1e-6));
      const letGo = 1 - smooth(clamp((Math.abs(s) - from) / (to - from), 0, 1));
      moves[k]![i] = withinLicence(rounded - s) * hold[i]! * letGo;
    }
  }
  bendRoundCentres(cols, rows, per, nx, nz, stepM, kindOf, exact, moves);
  if (wanderM > 0) {
    wanderEdges(nx, nz, stepM, wanderM, exact, hold, moves);
    // The warp may carry an edge toward a centre the rounding left alone.
    bendRoundCentres(cols, rows, per, nx, nz, stepM, kindOf, exact, moves);
  }
  for (let i = 0; i < nx * nz; i++) {
    for (const m of moves) most[i] = Math.max(most[i]!, Math.abs(m[i]!));
  }

  const rounded = exact.map((s, k) => s.map((v, i) => v + moves[k]![i]!));
  return {
    cols,
    rows,
    cellM,
    kinds,
    kindOf,
    nx,
    nz,
    stepM,
    moves,
    rounded,
    most,
    hold,
    near: nearKinds(rounded, nx, nz),
    every: Uint8Array.from(kinds.keys()),
  };
}

/** `RoundedCells.near`. A blend of four samples is no more than the most of them. */
function nearKinds(rounded: readonly Float32Array[], nx: number, nz: number): Uint8Array[] {
  const lists = new Map<string, Uint8Array>();
  const out: Uint8Array[] = [];
  const found: number[] = [];
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const i = iz * nx + ix;
      found.length = 0;
      for (let k = 0; k < rounded.length; k++) {
        const s = rounded[k]!;
        if (Math.max(s[i]!, s[i + 1]!, s[i + nx]!, s[i + nx + 1]!) > -ROUNDED_CELLS.NEAR_M) {
          found.push(k);
        }
      }
      // Few lists differ, so the squares share them.
      const key = found.join();
      let list = lists.get(key);
      if (list === undefined) lists.set(key, (list = Uint8Array.from(found)));
      out.push(list);
    }
  }
  return out;
}

/** The kinds near a point (`RoundedCells.near`). */
export function kindsNear({ near, nx, nz, stepM }: RoundedCells, x: number, z: number): Uint8Array {
  const ix = clamp(Math.floor(x / stepM), 0, nx - 2);
  const iz = clamp(Math.floor(z / stepM), 0, nz - 2);
  return near[iz * (nx - 1) + ix]!;
}

const fields = new WeakMap<TerrainPayload, RoundedCells>();

/**
 * The field for a terrain, built once per terrain object. A terrain changed
 * in place — a ground delta (PerspectiveView `applyGround`) — must be
 * forgotten first, or its readers would round the cells it used to have.
 */
export function roundedCellsOf(terrain: TerrainPayload): RoundedCells {
  let field = fields.get(terrain);
  if (field === undefined) {
    field = buildRoundedCells(terrain);
    fields.set(terrain, field);
  }
  return field;
}

/** Drop a terrain's field, after its cells changed in place. */
export function forgetRoundedCells(terrain: TerrainPayload): void {
  fields.delete(terrain);
}

/** A field's sample grid read bilinearly at a point. */
function sampleGrid(field: RoundedCells, grid: Float32Array, x: number, z: number): number {
  return sampleSamples(grid, field.nx, field.nz, field.stepM, x, z);
}

/**
 * The rounded signed distance of every kind at a point, metres, into `out`:
 * positive inside the kind's rounded ground, negative outside, its samples
 * blended. At a cell centre, a sample, it is exact. Returns the largest move
 * at the point.
 */
export function roundedDistances(
  field: RoundedCells,
  x: number,
  z: number,
  out: Float64Array
): number {
  for (let k = 0; k < field.kinds.length; k++) {
    out[k] = sampleGrid(field, field.rounded[k]!, x, z);
  }
  return sampleGrid(field, field.most, x, z);
}

/** The same distance for the kinds in `near` alone, each at its own index; the rest are left as they were. */
export function nearDistances(
  { rounded, nx, nz, stepM }: RoundedCells,
  near: Uint8Array,
  x: number,
  z: number,
  out: Float64Array
): void {
  const gx = clamp(x / stepM, 0, nx - 1);
  const gz = clamp(z / stepM, 0, nz - 1);
  const ix = Math.min(nx - 2, Math.floor(gx));
  const iz = Math.min(nz - 2, Math.floor(gz));
  const fx = gx - ix;
  const fz = gz - iz;
  const i = iz * nx + ix;
  // As `sampleSamples` blends, the square found once for them all.
  for (let n = 0; n < near.length; n++) {
    const grid = rounded[near[n]!]!;
    const a = grid[i]!;
    const b = grid[i + 1]!;
    const c = grid[i + nx]!;
    const d = grid[i + nx + 1]!;
    out[near[n]!] = a + (b - a) * fx + (c + (d - c) * fx - a - (b - a) * fx) * fz;
  }
}
