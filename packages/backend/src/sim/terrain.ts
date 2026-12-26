/**
 * Terrain biome grid.
 *
 * Terrain matters here for one reason above all others: it sets the
 * PropagationFactor, so the same army is a different army in a different biome
 * (docs/systems-echo.md §3). This is the map doing the work.
 *
 * Detection integrates PF along the emitter-to-listener path
 * (pathPropagation, issue #37): a unit gains cover from a kelp bed it is
 * hiding *behind*, and the Abyssal Trench carries sound far down its axis —
 * an along-path route accumulates PF 1.6 the whole way, while a crossing
 * only picks it up for the trench's width.
 *
 * The thermocline is *not* in this grid, and deliberately so. Its "0.3 across
 * / 1.2 along" (docs/systems-echo.md §3) is anisotropic in **depth**, not in
 * bearing: it depends on which side of 1,200 m each end of the path is on,
 * which is a property of the pair rather than of any cell the path crosses.
 * It is applied as a multiplier on this walk's result, in the Echo pass and
 * in the mark layer, where both depths are in hand.
 */

import {
  Biome,
  DEPTH,
  MAX_MODIFIED_PROPAGATION_FACTOR,
  MIN_PROPAGATION_FACTOR,
  PROPAGATION_FACTOR,
  SCATTERED_BIOME,
  SOLID_FLOOR_M,
  shapeContains,
  type Shape,
} from '@echoes/shared';
import { FNV_OFFSET, mixU32 } from './fnv.ts';

/**
 * One cell that changed after the match began.
 *
 * Cells rather than rectangles, deliberately. A rect delta would make the
 * client redo the metres-to-cells arithmetic and agree with the server about
 * every `Math.floor`; cells are what actually changed, and there is nothing
 * left to disagree about.
 *
 * The cell's whole state, not the fields that moved. A record that carried
 * only the changed fields would make the client's apply order load-bearing and
 * would need a way to spell "unchanged" that is not a valid depth; a full cell
 * is idempotent, and replaying the log from any cursor lands on the same grid.
 */
export interface TerrainCellChange {
  index: number;
  floorM: number;
  ceilingM: number;
  /**
   * What the water here sounds like, as of this write (#259). Carried on every
   * change rather than only on the writes that move it, because the record is
   * the cell rather than the diff.
   */
  biome: Biome;
}

/**
 * Ground that admits nothing at any depth — how solid rock is spelled.
 *
 * `admits` asks for a depth between the ceiling and the floor, so a ceiling
 * *below* the floor leaves an empty interval. Named rather than written out at
 * the call site because a ceiling one metre under its floor reads like a
 * mistake.
 *
 * The floor sits below the Lid rather than at the surface (#1271). A span that
 * closes over a hull leaves it deeper than the floor, and the seabed's veto
 * lifts it there: from a floor of 0 m that lift ran into the Lid and killed a
 * hull nothing in the mission meant to touch.
 */
export const SOLID = { floorM: SOLID_FLOOR_M, ceilingM: SOLID_FLOOR_M + 1 } as const;

/** What a cell is to a hull at one depth, in order of how much it stops it (`Terrain.stops`). */
const WATER = 0;
/** Shallower than the hull, which can climb over it. */
const GROUND = 1;
/** Water only below a roof that is deeper than the hull, which can dive under it. */
const ROOF = 2;
/** No water at any depth. */
const ROCK = 3;

/**
 * One area effect on the PF grid. Three kinds, composed in a fixed order
 * however the list is arranged: every `scale` multiplies the biome baseline
 * (Resonance Storms), then every `delta` is added (Tetherjelly fields, whose
 * −0.10 is absolute by design — docs/bestiary.md §4 says why a percentage
 * would be the wrong species), and then a `set` replaces whatever the first
 * two arrived at (a Standing Wave corridor, whose 2.0 is a figure and not a
 * factor — docs/systems-echo.md §7 says the corridor *raises PF to* 2.0, and a
 * multiplier would make the same corridor a different megaphone over kelp
 * than over a trench). A modifier may carry any of the three.
 *
 * A modifier is a disc, or a **capsule** when `x2`/`y2` name a second point:
 * every cell within `radiusM` of the segment from (x, y) to (x2, y2). The
 * capsule exists for the corridor and nothing else, since a corridor is the
 * one effect in the game that is a line between two things rather than a
 * place — docs/mission-standing-wave.md §13 records that the disc alone
 * "does not yet describe" it.
 */
export interface PropagationModifier {
  x: number;
  y: number;
  /** The segment's far end, when the effect is a line rather than a disc. */
  x2?: number;
  y2?: number;
  radiusM: number;
  scale?: number;
  delta?: number;
  /** An absolute figure for every cell covered. The loudest `set` wins overlap. */
  set?: number;
}

/** Squared distance from a point to the segment a–b — the capsule's test. */
function distanceToSegmentSquared(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  // A degenerate segment is its one point, which is the disc case.
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  const cx = ax + t * dx - px;
  const cy = ay + t * dy - py;
  return cx * cx + cy * cy;
}

/** Does a modifier — a disc, or a capsule when it has a far end — cover this point? */
function covers(mod: PropagationModifier, wx: number, wy: number): boolean {
  return mod.x2 === undefined || mod.y2 === undefined
    ? (wx - mod.x) * (wx - mod.x) + (wy - mod.y) * (wy - mod.y) <= mod.radiusM * mod.radiusM
    : distanceToSegmentSquared(wx, wy, mod.x, mod.y, mod.x2, mod.y2) <= mod.radiusM * mod.radiusM;
}

/**
 * A shape on the grid, in world metres: what a map region paints
 * (docs/maps.md, "How a map is written"), and the test of which cells it
 * claims. Declared in shared since #1456 and #1457, because placed ground is
 * painted there too, for the world renderer (`@echoes/shared/ground`): one
 * test on either side of the wire, so a drawn cell cannot disagree with the
 * cell the simulation plays on.
 */
export type { EllipseShape, PolygonShape, RectShape, Shape } from '@echoes/shared';
export { shapeContains } from '@echoes/shared';

/** The default for a place nobody else can have a claim on (`Terrain.openPlace`). */
const anywhere = (): boolean => true;
/** The rings `openPlace` looks round, in shares of the one asked for: from water, and from rock. */
const RINGS_IN_WATER = [1, 0.5];
const RINGS_IN_ROCK = [1, 1.5, 2];

export class Terrain {
  readonly widthM: number;
  readonly heightM: number;
  readonly cellM: number;
  private readonly cols_: number;
  private readonly rows_: number;
  private readonly biomes: Uint8Array;
  /**
   * PF per cell, maintained alongside `biomes`. The Echo pass walks tens of
   * thousands of path samples per tick; a flat Float32Array read is the
   * difference between that walk fitting the 2 ms budget and not.
   */
  private readonly pf: Float32Array;
  /**
   * The loudest cell on the grid right now — the live ceiling every broadphase
   * sizes from, and what `pathPropagation`'s early-out assumes no cell exceeds.
   *
   * A field rather than the static `MAX_PROPAGATION_FACTOR` because of the
   * Standing Wave (#372): a corridor writes PF 2.0, above every biome, and a
   * static ceiling raised to carry it would widen every search in every match
   * for one faction's structure. Tracked here instead, it is the biome ceiling
   * until a corridor stands and the corridor's figure only while one does.
   * Maintained by every writer of `pf`, never read back from the array on the
   * hot path — the walk hoists it once per call.
   */
  private peak: number;
  /**
   * Scattered water, per cell — docs/systems-echo.md §3 "Scattered water".
   *
   * 1 where a contact resolved through this cell is reported on a bearing that
   * lies, 0 elsewhere. A third array beside `biomes` and `pf` rather than a
   * bit read off the biome, because it is not the biome's alone: a Standing
   * Wave corridor written through the Fields *un-scatters* the cells it sets
   * (crystal ringing at one interval is the opposite of scatter,
   * docs/mission-standing-wave.md §7), and the biome under it is still the
   * Fields. Maintained by every writer of `pf`, exactly as `peak` is.
   */
  private readonly scatter: Uint8Array;
  /**
   * How many cells scatter right now. The Echo pass reads this before it
   * walks anything: a map with no crystal on it — every skirmish map but one,
   * most missions — pays nothing for the feature, which is the same bargain
   * `peak` strikes for the corridor.
   */
  private scatteredCells = 0;
  /**
   * The water column, per cell: how deep the water goes and what is above it
   * (docs/systems-depth.md §1). Integer metres, so a comparison against a band
   * boundary is exact rather than nearly so.
   *
   * Two arrays rather than one seabed depth because a single number draws a
   * tunnel as an open ditch. `ceiling` is 0 almost everywhere — open water from
   * the surface down — and non-zero only for a roofed passage.
   *
   * Uint16 caps a map at 65,535 m, which is twenty times the deepest water the
   * ruleset will currently order a hull into.
   */
  private readonly floor: Uint16Array;
  private readonly ceiling: Uint16Array;
  /** The cells `cross` found last. Sized once, since a walk runs in the 60 Hz step. */
  private readonly crossed: Int32Array;
  /**
   * Every cell write since the baseline, in order — the ground's own history.
   *
   * Kept because two consumers need to know what changed rather than what the
   * grid now holds: the wire, which sent every client a full grid once and can
   * only send the difference after that, and `hashWorld`, which would
   * otherwise let a replay diverge on ground alone while every entity agreed.
   *
   * Reset by `markBaseline` when the match starts, so this holds mid-match
   * change and never the map's own construction — the join payload already
   * carries that, as the opening grid this list is replayed over (#1496).
   *
   * It grows without bound, and that is a deliberate bet rather than an
   * oversight: ground is authored by mission beats, and a beat fires once. A
   * future system that rewrote ground on a cadence — a tide, a collapsing
   * biome — would need this compacted, and would notice, because the client's
   * cursor is an index into exactly this list.
   */
  private changes: TerrainCellChange[] = [];
  /**
   * `changes`, folded into one number as it is written — what `hashWorld`
   * mixes in place of walking the list. Every field of every change goes in,
   * in order, so two grounds with the same history digest alike and a beat
   * that wrote a different cell, a different depth, or only a different biome
   * (#259) reads as the divergence it is.
   */
  private digest = FNV_OFFSET;
  /**
   * The grid as `markBaseline` found it: the ground the match opened on, which
   * a join is sent with `changes` to replay over it (#1496). Null before the
   * baseline, when the live grid is the opening one.
   */
  private opening: { biomes: Uint8Array; floor: Uint16Array; ceiling: Uint16Array } | null = null;
  /**
   * The PF modifiers currently in force — the last set `applyPropagationModifiers`
   * was handed.
   *
   * Kept because a mid-match biome write has to compose with them. PF is
   * recomputed from the biome and never inverted, so a write that set a cell to
   * its new biome's bare baseline would silently cancel a storm standing over
   * it, and the storm would only come back at its next phase boundary — which
   * is a few times a minute, not a tick. Holding the set makes the biome write
   * exact at the tick it happens.
   */
  private mods: readonly PropagationModifier[] = [];

  /**
   * `floorM` is the seabed the whole map starts at, before any region carves
   * into it. An options object rather than a fourth positional number: the two
   * are both depths in metres and would be silently interchangeable.
   */
  constructor(widthM: number, heightM: number, cellM: number, options: { floorM?: number } = {}) {
    this.widthM = widthM;
    this.heightM = heightM;
    this.cellM = cellM;
    this.cols_ = Math.ceil(widthM / cellM);
    this.rows_ = Math.ceil(heightM / cellM);
    this.biomes = new Uint8Array(this.cols_ * this.rows_).fill(Biome.OpenWater);
    this.pf = new Float32Array(this.cols_ * this.rows_).fill(PROPAGATION_FACTOR[Biome.OpenWater]);
    // `Math.fround` wherever the peak is set from a double: the grid is a
    // Float32Array, and the rounded value it stores can sit a few ulps above
    // the double it was given. The peak has to bound what is *stored*.
    this.peak = Math.fround(PROPAGATION_FACTOR[Biome.OpenWater]);
    this.scatter = new Uint8Array(this.cols_ * this.rows_);
    // Defaults to the ruleset's deepest orderable depth, which is exactly the
    // flat 3,000 m every map had before floors existed. A map that authors
    // nothing therefore behaves as it always did.
    this.floor = new Uint16Array(this.cols_ * this.rows_).fill(options.floorM ?? DEPTH.MAX_M);
    this.ceiling = new Uint16Array(this.cols_ * this.rows_);
    this.crossed = new Int32Array(this.cols_ + this.rows_ + 1);
  }

  /**
   * Clamp a horizontal coordinate onto the map.
   *
   * The one bounds authority. Position is written by movement, separation and
   * hazard knockback, and only movement was ever bounded — by accident, in
   * that it steers toward a target rather than displacing. Knockback and
   * separation both push a hull along an axis they did not choose, which at
   * the map edge pushed it off the map entirely: still simulated, still
   * audible, and unreachable by an order the player could give.
   *
   * Terrain owns this because Terrain owns widthM/heightM, and every system
   * that writes a position already holds the world's terrain.
   */
  clampXM(x: number): number {
    return x < 0 ? 0 : x > this.widthM ? this.widthM : x;
  }

  clampYM(y: number): number {
    return y < 0 ? 0 : y > this.heightM ? this.heightM : y;
  }

  private index(x: number, y: number): number {
    const cx = Math.min(this.cols_ - 1, Math.max(0, Math.floor(x / this.cellM)));
    const cy = Math.min(this.rows_ - 1, Math.max(0, Math.floor(y / this.cellM)));
    return cy * this.cols_ + cx;
  }

  biomeAt(x: number, y: number): Biome {
    return this.biomes[this.index(x, y)] as Biome;
  }

  /**
   * PropagationFactor at a point, hazards included.
   *
   * Reads the `pf` array rather than deriving from the biome, so it agrees
   * with `pathPropagation` — which has always read `pf`. While nothing wrote
   * that array except `fillRect` the two were identical; the moment a hazard
   * could modify PF they diverged, and a Resonance Storm was invisible to
   * every caller of this method while being fully visible to detection.
   */
  propagationAt(x: number, y: number): number {
    return this.pf[this.index(x, y)]!;
  }

  /**
   * The loudest PF of any cell on the grid, modifiers included. Every bound
   * of the form "could this be audible through the loudest water on the map"
   * reads this rather than `MAX_PROPAGATION_FACTOR`, so the bound is exact for
   * the map as it stands and a corridor above the biome ceiling is searched
   * for rather than silently missed. Never below the biome table's loudest
   * cell actually painted, never above `MAX_MODIFIED_PROPAGATION_FACTOR`.
   */
  get peakPf(): number {
    return this.peak;
  }

  /** Does any cell on the grid scatter? The Echo pass's gate on the whole feature. */
  get hasScatter(): boolean {
    return this.scatteredCells > 0;
  }

  /**
   * Is the water here scattered — docs/systems-echo.md §3.
   *
   * Asked of a *pinger's* position: a ping transmitted from a scattered cell
   * returns phantoms, and one transmitted from a corridor cut through the
   * Fields does not. What a contact's bearing does is a question about the
   * path, which is `scatteredFraction` below.
   */
  scatterAt(x: number, y: number): boolean {
    return this.scatter[this.index(x, y)] === 1;
  }

  /**
   * The share of the path from (x0, y0) to (x1, y1) that crosses scattered
   * cells, in [0, 1] — what a resolved contact's bearing lie scales by.
   *
   * The same sampling as `pathPropagation`, one sample per cell of length at
   * the sample midpoints, so the two walks agree about which cells a path
   * crosses. It is not folded *into* that walk on purpose: the propagation
   * walk runs for every candidate pair and aborts early, while this one runs
   * once per resolved contact per observer — dozens against tens of
   * thousands — and only on a grid that has scatter to find.
   */
  scatteredFraction(x0: number, y0: number, x1: number, y1: number): number {
    if (this.scatteredCells === 0) return 0;
    const distance = Math.hypot(x1 - x0, y1 - y0);
    const samples = Math.max(1, Math.ceil(distance / this.cellM));
    const { cols, rows, cellM, scatter } = this;
    const maxCx = cols - 1;
    const maxCy = rows - 1;
    const sx = (x1 - x0) / samples;
    const sy = (y1 - y0) / samples;
    let px = x0 + sx * 0.5;
    let py = y0 + sy * 0.5;
    let hits = 0;
    for (let i = 0; i < samples; i++) {
      let cx = (px / cellM) | 0;
      let cy = (py / cellM) | 0;
      if (cx < 0) cx = 0;
      else if (cx > maxCx) cx = maxCx;
      if (cy < 0) cy = 0;
      else if (cy > maxCy) cy = maxCy;
      hits += scatter[cy * cols + cx]!;
      px += sx;
      py += sy;
    }
    return hits / samples;
  }

  /** How deep the water goes here, in metres. */
  floorAt(x: number, y: number): number {
    return this.floor[this.index(x, y)]!;
  }

  /** Rock above the water here, in metres. 0 is open to the surface. */
  ceilingAt(x: number, y: number): number {
    return this.ceiling[this.index(x, y)]!;
  }

  /**
   * Does the ground here admit a hull at this depth?
   *
   * **The only question gameplay should ask of the water column.** Callers that
   * reach for `floorAt` directly bake in the assumption that water runs from
   * the surface to the seabed, which is exactly the assumption a tunnel breaks
   * — and it is the assumption that would have to be found and unpicked in
   * every call site the day roofed ground is authored. Ask this instead and the
   * ceiling costs nothing to add.
   *
   * Ground with its ceiling below its floor admits nothing at any depth, which
   * is how solid rock is spelled (docs/systems-depth.md §1).
   */
  admits(x: number, y: number, depthM: number): boolean {
    const index = this.index(x, y);
    return depthM >= this.ceiling[index]! && depthM <= this.floor[index]!;
  }

  /** Grid width in cells — the pathfinder's row stride (#431). */
  get cols(): number {
    return this.cols_;
  }

  get rows(): number {
    return this.rows_;
  }

  /** The cell a point falls in, as an index into the flat grids. */
  cellIndexAt(x: number, y: number): number {
    return this.index(x, y);
  }

  /** `admits`, asked of a cell by coordinate rather than of a point in metres. */
  admitsCell(cx: number, cy: number, depthM: number): boolean {
    const index = cy * this.cols_ + cx;
    return depthM >= this.ceiling[index]! && depthM <= this.floor[index]!;
  }

  /**
   * A cell's water interval by index, for the volumetric route
   * (`Pathfinder.findPath3d`), which asks where two cells' water overlaps
   * rather than whether one depth fits. Every other caller asks `admits`.
   */
  floorOfCell(index: number): number {
    return this.floor[index]!;
  }

  ceilingOfCell(index: number): number {
    return this.ceiling[index]!;
  }

  cellCentreX(cx: number): number {
    return (cx + 0.5) * this.cellM;
  }

  cellCentreY(cy: number): number {
    return (cy + 0.5) * this.cellM;
  }

  /**
   * Does every cell along the segment admit a hull at `depthM`?
   *
   * The line-of-sight test routing is built on: a hull whose order it can
   * reach in a straight line never plans, and a planned route is pulled taut
   * across every cell this says yes to. Sampled at a quarter of a cell, which
   * is close enough that a segment can only enter a refusing cell for a
   * fraction of a cell's width between samples — a graze `resolveStep` slides
   * off in a tick, not a leg through rock. A corner shut on both sides is no
   * graze, and refuses the hull (`cross`).
   */
  segmentAdmits(x0: number, y0: number, x1: number, y1: number, depthM: number): boolean {
    const count = this.cross(x0, y0, x1, y1, depthM);
    return this.stops(this.crossed[count - 1]!, depthM) === WATER;
  }

  /**
   * The cells a hull at `depthM` goes through steering straight from (x0, y0) at (x1, y1),
   * in order and as far as the first that stops it, into `crossed`: how many there are.
   *
   * Two samples can lie in cells that touch only at a corner, with none in the two cells
   * beside it. The hull slides off the one that stops it and gets by through the other, so
   * that other counts. Without it a leg led through a corner that rock shuts on both sides,
   * and a sill that meets a wall at a corner was no part of the way over it: a hull dived
   * for the one, and before the other, climbed again, and dived again, for good (#2391).
   */
  private cross(x0: number, y0: number, x1: number, y1: number, depthM: number): number {
    const { cols_: cols, crossed } = this;
    const samples = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (this.cellM * 0.25)));
    let count = 0;
    let last = -1;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const index = this.index(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
      if (index === last) continue;
      const cx = index % cols;
      const lastCx = last % cols;
      if (last >= 0 && cx !== lastCx && index - cx !== last - lastCx) {
        const beside = this.easier(last - lastCx + cx, index - cx + lastCx, depthM);
        if (this.stops(beside, depthM) === WATER) crossed[count++] = beside;
        else if (this.stops(index, depthM) === WATER) {
          // A corner shut on both sides. Where the cell past it stops the hull as well, the
          // climb or the dive that one asks for gets it round the corner too.
          crossed[count++] = beside;
          return count;
        }
      }
      crossed[count++] = index;
      if (this.stops(index, depthM) !== WATER) return count;
      last = index;
    }
    return count;
  }

  /** What a cell is to a hull at `depthM`: `WATER`, `GROUND`, `ROOF` or `ROCK`. */
  private stops(index: number, depthM: number): number {
    const floorM = this.floor[index]!;
    const ceilingM = this.ceiling[index]!;
    if (ceilingM >= floorM) return ROCK;
    if (depthM < ceilingM) return ROOF;
    return depthM > floorM ? GROUND : WATER;
  }

  /** The one of two cells that stops a hull at `depthM` less; of two alike the less roofed, then the deeper. */
  private easier(a: number, b: number, depthM: number): number {
    const { floor, ceiling } = this;
    const by = this.stops(a, depthM) - this.stops(b, depthM) || ceiling[a]! - ceiling[b]!;
    return by < 0 || (by === 0 && floor[a]! >= floor[b]!) ? a : b;
  }

  /** The shallowest floor a hull at `depthM` crosses on the way straight from (x0, y0) to (x1, y1). */
  shallowestAlong(x0: number, y0: number, x1: number, y1: number, depthM: number): number {
    const count = this.cross(x0, y0, x1, y1, depthM);
    let floorM = Infinity;
    for (let i = 0; i < count; i++) floorM = Math.min(floorM, this.floor[this.crossed[i]!]!);
    return floorM;
  }

  /**
   * Whether a hull at `depthM`, steering straight from (x0, y0) at (x1, y1) and rising to
   * `risesToM` at the shallowest, gets on from there (#2394). A follower of the floor rises
   * as far as the ground asks, 0 here. What decides is the first cell that stops it:
   *
   * - ground, unless a roof before it is deeper than that ground;
   * - a roof to dive under, where the water before it is as deep as that roof, unless the
   *   hull is held at a roof already, where it neither climbs nor dives;
   * - not rock.
   *
   * True as well for a hull that gains nothing by another place: one that keeps its depth,
   * and one that rises to an ordered depth, where rock, a roof to dive under or ground
   * shallower than that depth is in the way.
   */
  canRiseOver(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    depthM: number,
    risesToM: number
  ): boolean {
    if (risesToM >= depthM) return true;
    const count = this.cross(x0, y0, x1, y1, depthM);
    const last = this.crossed[count - 1]!;
    const roofM = this.roofBefore(count);
    const floorM = this.floor[last]!;
    const stop = this.stops(last, depthM);
    if (stop === GROUND) return roofM <= floorM || risesToM > floorM;
    if (stop === ROOF) {
      const deepEnough = this.floor[this.crossed[count - 2]!]! >= this.ceiling[last]!;
      return roofM < depthM && (deepEnough || risesToM > 0);
    }
    return stop === WATER || risesToM > 0;
  }

  /**
   * The first ground that stops a hull at `depthM` steering straight from (x0, y0) at
   * (x1, y1), as `canRiseOver` finds it: its floor, for the hull to climb over. Infinity
   * where nothing stops it, or where rock or a roof is in the way of the climb.
   */
  groundAhead(x0: number, y0: number, x1: number, y1: number, depthM: number): number {
    const count = this.cross(x0, y0, x1, y1, depthM);
    const last = this.crossed[count - 1]!;
    const floorM = this.floor[last]!;
    return this.stops(last, depthM) === GROUND && this.roofBefore(count) <= floorM
      ? floorM
      : Infinity;
  }

  /** The deepest roof over the first `count` cells `cross` found, but for the last. */
  private roofBefore(count: number): number {
    let roofM = 0;
    for (let i = 0; i < count - 1; i++) roofM = Math.max(roofM, this.ceiling[this.crossed[i]!]!);
    return roofM;
  }

  /**
   * The next ground up from `depthM`: the deepest floor on the map shallower than
   * it, NaN where there is none. A hull rising past it can cross ground it could
   * not, so this is where a route sealed below may open.
   */
  nextGroundUp(depthM: number): number {
    let levelM = NaN;
    for (const floorM of this.floor) {
      if (floorM < depthM && !(floorM <= levelM)) levelM = floorM;
    }
    return levelM;
  }

  /**
   * Where a hull at `depthM` actually ends up when it tries to move from
   * (fromX, fromY) to (toX, toY).
   *
   * Ground stops a step; it does not stop a hull. A move refused outright
   * would pin a fleet against every ridge it grazed, so a blocked step is
   * retried on each axis alone and the hull slides along the obstacle instead
   * — which is also what the map edge has wanted since the bounds clamp
   * landed, and what separation's structure pass left as this issue's problem.
   *
   * The axes are tried in a fixed order, so this is a pure function of its
   * arguments and the map. It has no opinion about *which* way is better,
   * because an opinion would need a tie-break, and a tie-break is where
   * determinism goes to die in this codebase.
   */
  resolveStep(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    depthM: number,
    out: { x: number; y: number }
  ): void {
    // Rounded as `Position` stores them, an f32, before anything is tested. A step
    // ending a hair short of a cell's edge was admitted and then stored on the
    // edge, which is the next cell's: in rock, where a hull may step anywhere, so
    // it sailed through until the ground had lifted it out (#2389).
    const x = Math.fround(this.clampXM(toX));
    const y = Math.fround(this.clampYM(toY));
    // Written into a caller-owned scratch rather than returned: this runs once
    // per moving hull per 60 Hz tick, and a fresh object each time is garbage
    // the tick budget should not be generating.
    if (this.admits(x, y, depthM)) {
      out.x = x;
      out.y = y;
    } else if (this.admits(x, fromY, depthM)) {
      out.x = x;
      out.y = fromY;
    } else if (this.admits(fromX, y, depthM)) {
      out.x = fromX;
      out.y = y;
    } else if (!this.admits(fromX, fromY, depthM)) {
      // Ground stops a hull entering; it does not hold one that is already
      // inside. That distinction only started mattering when ground became
      // writable mid-match (#197): a span that closes over a hull would
      // otherwise entomb it for the rest of the match, because every branch
      // above tests the *destination* and a hull in rock has no admitting
      // neighbour to step to. It cannot be walked deeper into rock from
      // outside, because reaching this branch at all requires already being in
      // it, and the cheap `admits` is only paid on a step that was blocked.
      out.x = x;
      out.y = y;
    } else {
      out.x = fromX;
      out.y = fromY;
    }
  }

  /**
   * A place in the water round (x, y) for a hull put out from there at this depth: a
   * landing off a transport, a craft off a deck and on station, a hull out of a yard.
   * It is the one `ringM` off at `bearing`, or, where rock or the map's edge is on the
   * way to that, the nearest round the ring with water all the way (#2390). Where the
   * ring has none it is drawn in by half, which clears the side of any cell of water.
   *
   * It looks a sixteenth of the way round at a time, the higher bearing first: a
   * fixed choice, and either would do. A place `free` refuses, one a hull or a
   * building has, is passed over while there is another. From a place that is in the
   * rock itself, a yard under a roof its hull's depth is above, any water up to twice
   * as far off will do.
   *
   * Returns the bearing it took, or NaN where there was no water: `out` is then the
   * place asked for, whatever is there.
   */
  openPlace(
    x: number,
    y: number,
    ringM: number,
    bearing: number,
    depthM: number,
    out: { x: number; y: number },
    free: (x: number, y: number) => boolean = anywhere
  ): number {
    const inWater = this.admits(x, y, depthM);
    let taken = NaN;
    for (const share of inWater ? RINGS_IN_WATER : RINGS_IN_ROCK) {
      const wayM = ringM * share;
      for (let turn = 0; turn < 16; turn++) {
        // 0, 1, -1, 2, -2 and so on, to 8.
        const sixteenths = turn % 2 === 1 ? (turn + 1) / 2 : -turn / 2;
        const angle = bearing + (sixteenths * Math.PI) / 8;
        // As `Position` stores it, before it is tested (#2389).
        const px = Math.fround(x + Math.cos(angle) * wayM);
        const py = Math.fround(y + Math.sin(angle) * wayM);
        if (px < 0 || py < 0 || px > this.widthM || py > this.heightM) continue;
        if (inWater ? !this.segmentAdmits(x, y, px, py, depthM) : !this.admits(px, py, depthM)) {
          continue;
        }
        const unclaimed = free(px, py);
        if (!unclaimed && !Number.isNaN(taken)) continue;
        out.x = px;
        out.y = py;
        if (unclaimed) return angle;
        taken = angle;
      }
    }
    if (!Number.isNaN(taken)) return taken;
    out.x = Math.fround(this.clampXM(x + Math.cos(bearing) * ringM));
    out.y = Math.fround(this.clampYM(y + Math.sin(bearing) * ringM));
    return NaN;
  }

  /**
   * Mean PropagationFactor along the segment from (x0,y0) to (x1,y1) —
   * the path integral the Echo Layer prices sound with (issue #37).
   *
   * Midpoint Riemann sum over sub-segments no longer than a grid cell:
   * every cell the path crosses contributes in proportion to the length
   * crossed, so masking is cumulative (a thin kelp band buys a little
   * cover, a deep one buys a lot) rather than best/worst-case. Degenerate
   * paths (same cell, zero length) reduce exactly to propagationAt.
   *
   * `abortBelow`: when the caller only cares whether the mean reaches a
   * bar (the Echo pass knows the exact PF a pair needs to be audible), the
   * walk stops as soon as even all-trench water for the remaining samples
   * could not lift the mean that high. The return value is then some value
   * below the bar, not the true mean — callers comparing against the bar
   * see the same decision either way.
   */
  pathPropagation(x0: number, y0: number, x1: number, y1: number, abortBelow = 0): number {
    const distance = Math.hypot(x1 - x0, y1 - y0);
    const samples = Math.max(1, Math.ceil(distance / this.cellM));
    // Hoisted to locals: this walk runs tens of thousands of times per Echo
    // tick, and property/record lookups in the loop are what it cannot afford.
    const { cols, rows, cellM, pf } = this;
    const maxCx = cols - 1;
    const maxCy = rows - 1;
    const sx = (x1 - x0) / samples;
    const sy = (y1 - y0) / samples;
    let px = x0 + sx * 0.5;
    let py = y0 + sy * 0.5;
    const abortSum = abortBelow * samples;
    // The live ceiling, not the static one: a corridor cell at 2.0 would
    // otherwise sit above the headroom this early-out assumes, and a walk
    // through it could give up on a pair the exact test accepts.
    const peak = this.peak;
    let headroom = peak * samples;
    let sum = 0;
    for (let i = 0; i < samples; i++) {
      let cx = (px / cellM) | 0;
      let cy = (py / cellM) | 0;
      if (cx < 0) cx = 0;
      else if (cx > maxCx) cx = maxCx;
      if (cy < 0) cy = 0;
      else if (cy > maxCy) cy = maxCy;
      sum += pf[cy * cols + cx]!;
      headroom -= peak;
      // Even all-trench water for the rest cannot reach the caller's bar.
      if (sum + headroom < abortSum) return (sum + headroom) / samples;
      px += sx;
      py += sy;
    }
    return sum / samples;
  }

  /**
   * The cells a shape claims, row by row: a cell belongs to a shape when its
   * **centre** is inside it, `shapeContains` deciding the centres that land on
   * an outline. Every paint on this grid obeys it (issue #157, docs/maps.md
   * "How a map is written").
   *
   * The alternative, painting every cell the shape so much as grazes, was
   * what this grid did until #157 and it was not a rounding detail: a band
   * authored 1,600 m wide on a 250 m grid painted 2,000 m of cells, a 25%
   * over-paint. Biome *is* PropagationFactor, so those cells carried sound at
   * a rate the map file did not describe, and every one of them was priced
   * into `pathPropagation` — the walk detection is built on.
   *
   * Centres also make adjacent rectangles tile. Two bands meeting at 3,000 m
   * each claim the cell they share under the touch rule, so which biome wins
   * depends on paint order rather than on the geometry; under this rule the
   * boundary is a boundary, and a rectangle authored on cell boundaries paints
   * exactly the metres it asks for. A curve or a slant cannot: its edge steps
   * at the cell, and the shape is still a shape rather than a box.
   *
   * A shape thinner than a cell can fall between two centres and paint
   * *nothing* — which is a real authoring hazard and why `maps.test.ts`
   * refuses a region that paints no cells at all.
   */
  private cellsIn(shape: Shape): number[] {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    if (shape.shape === 'polygon') {
      for (const [px, py] of shape.points) {
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
        maxX = Math.max(maxX, px);
        maxY = Math.max(maxY, py);
      }
    } else {
      minX = shape.x;
      minY = shape.y;
      maxX = shape.x + shape.widthM;
      maxY = shape.y + shape.heightM;
    }
    // A cell wider than the bounds each way: membership is a comparison in
    // metres, so a float-dusted division can widen the search but never move
    // a boundary.
    const x0 = Math.max(0, Math.floor(minX / this.cellM) - 1);
    const y0 = Math.max(0, Math.floor(minY / this.cellM) - 1);
    const x1 = Math.min(this.cols_ - 1, Math.floor(maxX / this.cellM) + 1);
    const y1 = Math.min(this.rows_ - 1, Math.floor(maxY / this.cellM) + 1);
    const cells: number[] = [];
    for (let cy = y0; cy <= y1; cy++) {
      const wy = (cy + 0.5) * this.cellM;
      for (let cx = x0; cx <= x1; cx++) {
        if (shapeContains(shape, (cx + 0.5) * this.cellM, wy)) cells.push(cy * this.cols_ + cx);
      }
    }
    return cells;
  }

  /** Paint an axis-aligned rectangle of biome, in world metres. */
  fillRect(x: number, y: number, w: number, h: number, biome: Biome): void {
    this.fillShape({ x, y, widthM: w, heightM: h }, biome);
  }

  /** Paint a shape of biome, in world metres: the authoring call a map region makes. */
  fillShape(shape: Shape, biome: Biome): void {
    for (const index of this.cellsIn(shape)) {
      const cx = index % this.cols_;
      this.biomes[index] = biome;
      this.pf[index] = PROPAGATION_FACTOR[biome];
      this.writeScatter(index, this.scatterAtCell(cx, (index - cx) / this.cols_, biome));
    }
    // Monotone rather than rescanned: this is authoring, a repaint that lowers
    // the loudest cell only leaves the bound conservative, and no biome can
    // reach the corridor figure that makes the exact value worth paying for.
    const stored = Math.fround(PROPAGATION_FACTOR[biome]);
    if (stored > this.peak) this.peak = stored;
  }

  /**
   * Shape the water column over an axis-aligned rectangle, in world metres:
   * `fillGroundShape` for the rectangle a mission beat names.
   */
  fillGround(
    x: number,
    y: number,
    w: number,
    h: number,
    ground: { floorM?: number; ceilingM?: number; biome?: Biome }
  ): void {
    this.fillGroundShape({ x, y, widthM: w, heightM: h }, ground);
  }

  /**
   * Shape the water column over a shape, in world metres.
   *
   * Separate from `fillShape` because biome and ground are independent: a kelp
   * bed is kelp whether it stands on a plateau or in a trench, and a tunnel is
   * cut through whatever biome it passes under. Painting them together would
   * force an author to restate one every time the other changed.
   *
   * Painted in call order, later over earlier, exactly like `fillShape` — which
   * is what lets a tunnel be authored as a narrow strip laid across a plateau
   * rather than as four rectangles around it. It claims cells by the same
   * centre rule, so a region's biome and its ground always cover the same
   * cells: a floor that reached a row the biome did not would be a shelf with
   * no biome to explain it.
   *
   * **`biome` is the mid-match twin of `fillShape`** (#259). Every field here is
   * optional and they stay independent — the argument above holds, and a caller
   * that only lowers a floor still says nothing about the water. What this is
   * not is a second call: a dome coming down and the water behind it turning to
   * ruins are one event at one tick, and writing them together costs one change
   * record per cell rather than two. `fillShape` remains the *authoring* call,
   * because at build time there is no client to tell and no log worth keeping.
   */
  fillGroundShape(
    shape: Shape,
    ground: { floorM?: number; ceilingM?: number; biome?: Biome }
  ): void {
    if (ground.floorM === undefined && ground.ceilingM === undefined && ground.biome === undefined)
      return;
    for (const index of this.cellsIn(shape)) {
      const cx = index % this.cols_;
      const cy = (index - cx) / this.cols_;
      const beforeFloor = this.floor[index]!;
      const beforeCeiling = this.ceiling[index]!;
      const beforeBiome = this.biomes[index]!;
      if (ground.floorM !== undefined) this.floor[index] = ground.floorM;
      if (ground.ceilingM !== undefined) this.ceiling[index] = ground.ceilingM;
      if (ground.biome !== undefined) {
        this.biomes[index] = ground.biome;
        // Written here rather than left to the hazard pass. `pathPropagation`
        // reads `pf`, and the only other writer of it runs on storm phase
        // boundaries — so a ruin coming down on a map with no weather would
        // keep its old PF indefinitely, and `propagationAt` would disagree
        // with the biome the client is already drawing.
        this.pf[index] = this.propagationAtCell(cx, cy, ground.biome);
        this.writeScatter(index, this.scatterAtCell(cx, cy, ground.biome));
      }
      // Recorded only when the cell actually moved. A mission that repaints
      // ground it has already painted — Sorrowgate re-cuts the service lock
      // straight after collapsing the span across it — should cost the wire
      // nothing for the cells that did not change.
      if (
        this.floor[index] !== beforeFloor ||
        this.ceiling[index] !== beforeCeiling ||
        this.biomes[index] !== beforeBiome
      ) {
        this.changes.push({
          index,
          floorM: this.floor[index]!,
          ceilingM: this.ceiling[index]!,
          biome: this.biomes[index] as Biome,
        });
        let digest = mixU32(this.digest, index);
        digest = mixU32(digest, this.floor[index]!);
        digest = mixU32(digest, this.ceiling[index]!);
        digest = mixU32(digest, this.biomes[index]!);
        this.digest = digest;
      }
    }
    // A repaint can lower the cell that *was* the peak — a trench cut into
    // ruins — and a stale-high peak would only be conservative, but a
    // stale-high peak on a map with a corridor down is exactly the tax #372
    // exists to avoid. Rare enough that a scan is the honest answer.
    if (ground.biome !== undefined) this.rescanPeak();
  }

  /**
   * Apply the PropagationFactor modifiers currently in force.
   *
   * The issue that asked for this put it well: "a hazard that changes PF is a
   * write to that array, not a new code path". The Echo Layer already reads a
   * per-cell PF array on every path integral, so a Resonance Storm degrading
   * resolution inside its area needs nothing new in detection at all — biome
   * and hazard compose for free.
   *
   * **Recomputed from the biome, never inverted.** Every cell is reset to its
   * biome's baseline and then multiplied by each modifier covering it. That
   * matters more than it looks: an "undo" that divided by the multiplier would
   * accumulate float error over a long match and would give the wrong answer
   * outright when two hazards overlapped the same cell. Recomputing is exact,
   * order-independent, and cannot drift.
   *
   * Clamped to MAX_MODIFIED_PROPAGATION_FACTOR — the loudest anything is
   * specified to make a cell — and the grid's live peak is re-read on the way
   * through, because the Echo pass sizes its broadphase from that peak: a cell
   * louder than the peak claims would make units audible beyond the radius the
   * pass is willing to search for them, which reads as detection silently
   * failing. The two together are what let a Standing Wave corridor at PF 2.0
   * be carried rather than truncated (#372) without the static biome ceiling
   * moving: the corridor raises `peakPf` while it stands and nothing else.
   *
   * The clamp bounds a **cell**, which is not the same number as the bound on
   * a **pair**: the thermocline multiplies this walk's result afterwards, so a
   * pair's ceiling is the peak times the layer's factor, never the peak alone.
   * Keep them distinct — collapsing them would either shrink the duct's reach
   * or let a hazard write cells the walk's headroom early-out assumes cannot
   * exist.
   */
  applyPropagationModifiers(mods: readonly PropagationModifier[]): void {
    // Copied, not aliased. The caller builds this list fresh each phase
    // boundary today, but a caller that reused and mutated its array would
    // change what a later biome write composes with, at a distance and without
    // touching this file. The list is a handful of storms a few times a minute.
    this.mods = mods.slice();
    // The peak is exact after a full recompute: this loop visits every cell,
    // so folding the maximum in costs nothing and a storm passing or a
    // corridor coming down lowers the bound the same tick.
    let peak = MIN_PROPAGATION_FACTOR;
    for (let cy = 0; cy < this.rows_; cy++) {
      for (let cx = 0; cx < this.cols_; cx++) {
        const index = cy * this.cols_ + cx;
        const biome = this.biomes[index] as Biome;
        const value = Math.fround(this.propagationAtCell(cx, cy, biome));
        this.pf[index] = value;
        if (value > peak) peak = value;
        // A corridor coming down re-scatters the cells it stood on, on the
        // same tick and by the same recompute that lowers their PF.
        this.writeScatter(index, this.scatterAtCell(cx, cy, biome));
      }
    }
    this.peak = peak;
  }

  /** Write one cell's scatter flag, keeping the count exact. */
  private writeScatter(index: number, value: 0 | 1): void {
    this.scatteredCells += value - this.scatter[index]!;
    this.scatter[index] = value;
  }

  /**
   * Whether a cell scatters, given the biome it now holds — the twin of
   * `propagationAtCell`, and the one place the corridor's exception lives.
   *
   * An absolute `set` is water that has been *tuned*: today only a Standing
   * Wave corridor writes one, and crystal ringing at one interval is the
   * opposite of scatter (docs/mission-standing-wave.md §7). A `scale` or a
   * `delta` — a storm, a jelly cluster — changes how loud the water is and
   * leaves what it lies about alone; a Resonance Storm over the Fields is
   * still the Fields.
   */
  private scatterAtCell(cx: number, cy: number, biome: Biome): 0 | 1 {
    if (!SCATTERED_BIOME[biome]) return 0;
    if (this.mods.length > 0) {
      const wx = (cx + 0.5) * this.cellM;
      const wy = (cy + 0.5) * this.cellM;
      for (let m = 0; m < this.mods.length; m++) {
        const mod = this.mods[m]!;
        if (mod.set !== undefined && covers(mod, wx, wy)) return 0;
      }
    }
    return 1;
  }

  /**
   * Recompute the peak from the grid. For the rare writers that touch a
   * handful of cells — a mission repainting ground — where a cell that *was*
   * the peak may just have been lowered and a scan is cheaper than reasoning
   * about it. A few thousand reads, a few times a match.
   */
  private rescanPeak(): void {
    let peak = MIN_PROPAGATION_FACTOR;
    const { pf } = this;
    for (let i = 0; i < pf.length; i++) if (pf[i]! > peak) peak = pf[i]!;
    this.peak = peak;
  }

  /**
   * What a cell's PF should be, given the biome it now holds.
   *
   * The one place the composition lives, so the hazard pass and a mid-match
   * biome write cannot drift apart: a storm standing over a cell whose biome
   * changed prices the **new** biome's baseline by the storm's multiplier,
   * which is the same answer the next `applyPropagationModifiers` will reach
   * for that cell. Recomputed from the biome and never inverted, for the
   * reasons that method's comment gives.
   */
  private propagationAtCell(cx: number, cy: number, biome: Biome): number {
    let value = PROPAGATION_FACTOR[biome];
    if (this.mods.length > 0) {
      const wx = (cx + 0.5) * this.cellM;
      const wy = (cy + 0.5) * this.cellM;
      // Multiplicative scales fold into the baseline, additive deltas are
      // summed and applied after — docs/bestiary.md §4 (Tetherjelly): a
      // cell's PF is "biome baseline, times any hazard multipliers, minus any
      // jelly deltas". Accumulating the delta separately keeps the answer
      // order-independent within one list, which is the property the method
      // comment above promises about overlap.
      let delta = 0;
      // A `set` is remembered rather than applied in place so that it wins
      // over a scale or a delta listed *after* it: the corridor's figure is
      // absolute, and a storm standing over a corridor still hears the
      // corridor. Where two lines cross, the louder figure stands.
      let forced = -Infinity;
      for (let m = 0; m < this.mods.length; m++) {
        const mod = this.mods[m]!;
        if (!covers(mod, wx, wy)) continue;
        if (mod.scale !== undefined) value *= mod.scale;
        if (mod.delta !== undefined) delta += mod.delta;
        if (mod.set !== undefined && mod.set > forced) forced = mod.set;
      }
      value += delta;
      if (forced !== -Infinity) value = forced;
    }
    // Clamped on the argument `applyPropagationModifiers` makes: the ceiling
    // is the loudest anything is *specified* to make water — the corridor's
    // 2.0, above every biome — and the broadphase reads the grid's live peak,
    // so a cell past this bound would be one no search radius accounts for.
    // No biome's baseline can breach it, since the ceiling is derived from the
    // same table the corridor figure sits beside; the clamp is here so the day
    // a hazard multiplier meets a louder biome is not the day it is discovered.
    //
    // Floored as well as capped, now that deltas exist: stacked negative
    // deltas must never cut a hole in the propagation model (§4's "sound
    // never stops entirely"), and a zero or negative PF would put a division
    // the detection maths never guarded against into every path that crosses
    // the cell.
    return Math.min(Math.max(value, MIN_PROPAGATION_FACTOR), MAX_MODIFIED_PROPAGATION_FACTOR);
  }

  /**
   * How many cell writes this ground has taken since the baseline.
   *
   * Doubles as the client's cursor: a client holding revision *n* has seen the
   * first *n* changes, and `changesSince(n)` is exactly what it is missing.
   */
  get revision(): number {
    return this.changes.length;
  }

  /**
   * Forget the construction history. Called once, when the match takes the
   * terrain, so "changed" means "changed during play".
   */
  markBaseline(): void {
    this.changes = [];
    this.digest = FNV_OFFSET;
    this.opening = {
      biomes: this.biomes.slice(),
      floor: this.floor.slice(),
      ceiling: this.ceiling.slice(),
    };
  }

  /** The cell writes a client at `revision` has not seen. */
  changesSince(revision: number): TerrainCellChange[] {
    return this.changes.slice(Math.max(0, revision));
  }

  /**
   * Every write since the baseline, without copying. For the state hash, which
   * runs at every checkpoint and wants to read the list rather than own one.
   */
  get groundHistory(): readonly TerrainCellChange[] {
    return this.changes;
  }

  /** `groundHistory` as one number, kept up to date by every write. */
  get historyDigest(): number {
    return this.digest;
  }

  /** Flat copy of the live grid. Terrain is public. */
  serialize(): {
    cols: number;
    rows: number;
    cellM: number;
    biomes: number[];
    floor: number[];
    ceiling: number[];
  } {
    return {
      cols: this.cols_,
      rows: this.rows_,
      cellM: this.cellM,
      biomes: Array.from(this.biomes),
      floor: Array.from(this.floor),
      ceiling: Array.from(this.ceiling),
    };
  }

  /**
   * Flat copy of the grid the match opened on, for shipping to a joining
   * client with `changesSince(0)` (#1496). The client derives its noise seed,
   * rock top and depth ramp from the ground it is sent, and every client must
   * derive them from the same one, whenever it joined.
   */
  serializeOpening(): ReturnType<Terrain['serialize']> {
    const opening = this.opening;
    if (opening === null) return this.serialize();
    return {
      cols: this.cols_,
      rows: this.rows_,
      cellM: this.cellM,
      biomes: Array.from(opening.biomes),
      floor: Array.from(opening.floor),
      ceiling: Array.from(opening.ceiling),
    };
  }

  /**
   * **Test fixture.** Not a playable map.
   *
   * The scratch grid every match ran on before `sim/maps/` existed, kept
   * because a good deal of the test suite is written against its geometry and
   * because a hand-built grid is sometimes exactly what a test wants — one
   * whose PF landscape is not also under test.
   *
   * Playable maps live in `sim/maps/` and are selected by id. This is not one
   * of them: it has no spawns, no resource fields and no hazards, and nothing
   * outside tests should reach for it.
   *
   * Deliberately hand-placed rather than generated — an RTS simulation must be
   * reproducible, and a seeded generator is one refactor away from not being.
   *
   * Every rectangle here lands on the 250 m grid, so each paints exactly the
   * metres it reads. They were re-stated that way when the centre rule landed
   * (#157) — the cells are unchanged, and deliberately so, because the tests
   * written against this fixture know its geometry rather than its literal.
   */
  static demo(): Terrain {
    const t = new Terrain(8000, 8000, 250);
    // Thermal vents across the middle: ambush terrain, PF 0.45.
    t.fillRect(0, 3500, 8000, 1000, Biome.ThermalVein);
    // Kelp on the west flank: the quiet approach, PF 0.55. Painted over the
    // vent band's western end, which is the fixture's one overlap.
    t.fillRect(0, 0, 2250, 3750, Biome.KelpForest);
    // A trench running north-south: PF 1.6, no secrets down here.
    t.fillRect(3750, 0, 750, 8000, Biome.AbyssalTrench);
    // Resonance field east: bearings lie, PF 0.7 scattered.
    t.fillRect(5750, 4500, 2250, 2750, Biome.ResonanceField);
    // Coral ruins south-west: hard acoustic shadows, PF 0.8.
    t.fillRect(750, 5000, 2000, 2000, Biome.CoralRuins);
    return t;
  }
}
