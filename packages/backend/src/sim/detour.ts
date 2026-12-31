/**
 * The way round buildings for a hull one of them holds (#2399, #2405).
 *
 * A route (`Pathfinder`) knows ground and no buildings, in cells of 250 m. Put out of a
 * footprint, a hull slides round it to the side its course leans to, which is most of what
 * going round takes. Where rock, the map's edge, the next building or a craft's own carrier
 * shuts that side it stood there for good, though the other side was open.
 *
 * So once a hull stands, and only then, the water about it is searched in finer cells, with
 * every footprint in it, for a way to the farthest place on its route that is
 * within reach. What slides round by itself is not touched.
 *
 * Costs and ties are integers, as `Pathfinder`'s are, so a replay takes the same way.
 */

import { MOVEMENT } from '@echoes/shared';
import type { Terrain } from './terrain.ts';

/** Fine cells to a side of one of the terrain's. */
const FINE = 8;
/** Fine cells to a side of the water searched. */
const SIDE = (2 * MOVEMENT.DETOUR_CELLS + 1) * FINE;

/** Places a hull can set out by, 8 m apart and up to 128 m off, nearest first. */
const SET_OUT: readonly (readonly [number, number])[] = Array.from({ length: 33 * 33 }, (_, i) => {
  return [((i % 33) - 16) * 8, (Math.floor(i / 33) - 16) * 8] as const;
}).sort((a, b) => a[0] ** 2 + a[1] ** 2 - (b[0] ** 2 + b[1] ** 2) || a[1] - b[1] || a[0] - b[0]);
/** How far inside the edge of a work that has it the way out of a notch may lead, metres. */
const SET_OUT_SLACK_M = 1;
/** The cell a place is in, and those beside it. */
const BESIDE = [0, -1, 1].flatMap((y) => [0, -1, 1].map((x) => [x, y] as const));

const STRAIGHT = 10;
const DIAGONAL = 14;

/** Footprints about a hull, x, y and how far off each keeps its centre, one after another. */
export type Footprints = readonly number[];

/** What a fine cell holds: ground or a building, a hull that lies there, or nothing. */
const SHUT = 0;
const LAIN_ON = 1;
const FREE = 2;
/** Fewer free cells in a row than one of the terrain's holds are a gap between hulls, and no water. */
const OPEN_WATER = FINE * FINE;
/** How much farther off its place than the nearest free water a hull may come to lie, in cost. */
const AS_NEAR = 2 * STRAIGHT;

/**
 * What a search found: a way on; where others lie on the hull's place, a way to the free water
 * nearest it, or that the hull is there; a way that only hulls which lie about shut, and that
 * leads on through them; or none, because ground or buildings shut it.
 */
export type Way = 'on' | 'beside' | 'there' | 'through' | 'none';

export class Detour {
  /** The tick the last search was granted on. */
  private grantedAt = -1;
  /** When each hull last searched, and those that wait for their turn, longest first. */
  private readonly searchedAt = new Map<number, number>();
  private readonly waiting = new Map<number, number>();
  private readonly open = new Uint8Array(SIDE * SIDE);
  private readonly cost = new Int32Array(SIDE * SIDE);
  private readonly parent = new Int32Array(SIDE * SIDE);
  /** How far each cell is from the place the hull is bound for, by water, whoever lies in it. */
  private readonly away = new Int32Array(SIDE * SIDE);
  /** Fine cells by the cost they were reached at, in buckets a step apart. */
  private readonly buckets: number[][] = Array.from({ length: DIAGONAL + 1 }, () => []);
  /** The place each cell the search begins in is set out for by. */
  private readonly setOutFrom = new Map<number, readonly [number, number]>();
  private originX = 0;
  private originY = 0;
  private fineM = 0;

  /**
   * Whether hull `eid` may search on this tick. A search takes about a millisecond of a 60 Hz
   * step, and a whole fleet can be held at once, so there is one a tick, and one a hull in
   * `MOVEMENT.ROUTE_STALL_TICKS`. The hull that has waited longest goes first: with neither
   * rule a hauler in a notch, sent afresh every tick, had every search on the map (#2399).
   */
  grants(eid: number, tick: number): boolean {
    const { searchedAt, waiting } = this;
    if (tick - (searchedAt.get(eid) ?? -Infinity) < MOVEMENT.ROUTE_STALL_TICKS) return false;
    // Its place in the line is kept by the order it was first put in.
    waiting.set(eid, tick);
    if (this.grantedAt === tick) return false;
    for (const [first, askedAt] of waiting) {
      // One that did not ask on the last tick is held no more, or is gone.
      if (askedAt < tick - 1) {
        waiting.delete(first);
        continue;
      }
      if (first !== eid) return false;
      break;
    }
    waiting.delete(eid);
    this.grantedAt = tick;
    if (searchedAt.size > 256) {
      for (const [e, at] of searchedAt) {
        if (tick - at >= MOVEMENT.ROUTE_STALL_TICKS) searchedAt.delete(e);
      }
    }
    searchedAt.set(eid, tick);
    return true;
  }

  /**
   * Turns of a way round `works`, and round `hulls` that lie about, for a hull at (px, py),
   * written to `out` x and y in turn: to the farthest place along `route` it can get to at
   * `depthM`. `route` is the turns still ahead, the order last.
   *
   * Where it gets no farther along, and others lie on the order's place, the way leads to the
   * free water nearest that place that `mayEnd` allows, and the move ends there. Not where the
   * place is free: sent to the nearest water to that, a hull whose order lay behind a shut gap
   * sailed to and fro along the wall for good (#2547). Where hulls alone shut it off, the way
   * it would have were they gone.
   *
   * `pastM` is how far along the route a place on it has to lie: past where the hull has been
   * held before, or it is sent back into the dead end it came out of.
   */
  find(
    terrain: Terrain,
    works: Footprints,
    hulls: Footprints,
    px: number,
    py: number,
    depthM: number,
    route: readonly number[],
    pastM: number,
    out: number[],
    mayEnd: ((x: number, y: number) => boolean) | null
  ): Way {
    out.length = 0;
    const { cellM } = terrain;
    this.fineM = cellM / FINE;
    this.originX = (Math.floor(px / cellM) - MOVEMENT.DETOUR_CELLS) * cellM;
    this.originY = (Math.floor(py / cellM) - MOVEMENT.DETOUR_CELLS) * cellM;
    this.chart(terrain, works, hulls, depthM);
    let inWay: Footprints = [...works, ...hulls];
    let way: Way = 'on';
    this.flood(this.cost, this.startsAt(terrain, inWay, px, py, depthM, FREE), FREE);
    let goal = this.farthestOn(inWay, px, py, route, pastM);
    if (goal === null && route.length > 0 && mayEnd !== null) {
      const beside = this.beside(hulls, route.at(-2)!, route.at(-1)!, mayEnd);
      if (beside !== -1) {
        goal = [this.xOf(beside), this.yOf(beside)];
        way = 'beside';
        if (Math.hypot(goal[0] - px, goal[1] - py) < MOVEMENT.DETOUR_FARTHER_M) return 'there';
      }
    }
    // Shut in or shut out by hulls alone, it leads on through them, and they make room (#2547).
    if (goal === null && hulls.length > 0) {
      inWay = works;
      way = 'through';
      this.flood(this.cost, this.startsAt(terrain, works, px, py, depthM, LAIN_ON), LAIN_ON);
      goal = this.farthestOn(works, px, py, route, pastM);
    }
    if (goal === null) return 'none';
    const [goalX, goalY] = goal;

    // The way in metres: out of the notch, then from cell to cell.
    const turns: number[] = [];
    let first = this.at(goalX, goalY);
    turns.push(goalY, goalX);
    for (let n = first; n !== -1; n = this.parent[n]!) {
      turns.push(this.yOf(n), this.xOf(n));
      first = n;
    }
    const [outX, outY] = this.setOutFrom.get(first)!;
    if (outX !== px || outY !== py) turns.push(outY, outX);
    turns.reverse();
    // Pulled taut, as a route is: straight to the farthest place in sight, and on from it.
    let x = px;
    let y = py;
    for (let i = 0; i < turns.length;) {
      let next = i;
      for (let j = turns.length - 2; j > i; j -= 2) {
        if (this.clear(terrain, inWay, x, y, turns[j]!, turns[j + 1]!, depthM)) {
          next = j;
          break;
        }
      }
      x = turns[next]!;
      y = turns[next + 1]!;
      out.push(x, y);
      i = next + 2;
    }
    return way;
  }

  /**
   * The farthest place along `route` that the hull at (px, py) can get to, or null where it
   * can get to none `pastM` along it.
   */
  private farthestOn(
    inWay: Footprints,
    px: number,
    py: number,
    route: readonly number[],
    pastM: number
  ): [number, number] | null {
    let goal: [number, number] | null = null;
    let fromX = px;
    let fromY = py;
    let alongM = 0;
    for (let i = 0; i < route.length; i += 2) {
      const toX = route[i]!;
      const toY = route[i + 1]!;
      const legM = Math.hypot(toX - fromX, toY - fromY);
      const samples = Math.max(1, Math.ceil(legM / this.fineM));
      for (let k = 1; k <= samples; k++) {
        const x = fromX + ((toX - fromX) * k) / samples;
        const y = fromY + ((toY - fromY) * k) / samples;
        const cell = this.at(x, y);
        if (cell === -1) break;
        if (alongM + (legM * k) / samples < pastM) continue;
        if (this.cost[cell]! < 0 || hits(inWay, x, y, x, y)) continue;
        if (Math.hypot(x - px, y - py) < MOVEMENT.DETOUR_FARTHER_M) continue;
        goal = [x, y];
      }
      if (this.at(toX, toY) === -1) break;
      alongM += legM;
      fromX = toX;
      fromY = toY;
    }
    return goal;
  }

  /**
   * The free water a hull can get to that is nearest the place at (tx, ty), where others lie
   * on that: -1 where none does, and where there is water nearer it that the hull is shut
   * off from.
   *
   * Nearest by water, so that it is not over a wall. Gaps in the pack that lies there are
   * passed over: no hull gets into one without shoving the pack apart. Of what is about as
   * near, the hull's own side.
   */
  private beside(
    hulls: Footprints,
    tx: number,
    ty: number,
    mayEnd: (x: number, y: number) => boolean
  ): number {
    const { open, cost, away } = this;
    const place = this.at(tx, ty);
    if (place === -1 || !hits(hulls, tx, ty, tx, ty)) return -1;
    this.flood(away, [place], LAIN_ON);
    const suits = (cell: number) =>
      open[cell] === FREE && away[cell]! >= 0 && mayEnd(this.xOf(cell), this.yOf(cell));
    for (;;) {
      let near = -1;
      for (let cell = 0; cell < open.length; cell++) {
        if (near !== -1 && away[cell]! >= away[near]!) continue;
        if (suits(cell)) near = cell;
      }
      if (near === -1) return -1;
      if (cost[near]! < 0) {
        if (this.opensOut(near)) return -1;
        continue;
      }
      const farthest = away[near]! + AS_NEAR;
      for (let cell = 0; cell < open.length; cell++) {
        if (cost[cell]! < 0 || cost[cell]! >= cost[near]! || away[cell]! > farthest) continue;
        if (suits(cell)) near = cell;
      }
      return near;
    }
  }

  /** Whether a free cell is in open water, and not in a gap between hulls, which it then marks. */
  private opensOut(cell: number): boolean {
    const { open } = this;
    const gap = [cell];
    const seen = new Set(gap);
    for (let i = 0; i < gap.length; i++) {
      if (gap.length >= OPEN_WATER) return true;
      const cx = gap[i]! % SIDE;
      const cy = (gap[i]! - cx) / SIDE;
      for (const [dx, dy] of BESIDE) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) continue;
        const next = ny * SIDE + nx;
        if (open[next] !== FREE || seen.has(next)) continue;
        seen.add(next);
        gap.push(next);
      }
    }
    for (const n of gap) open[n] = LAIN_ON;
    return false;
  }

  /** The fine cell a place is in, or -1 outside the water searched. */
  private at(x: number, y: number): number {
    const cx = Math.floor((x - this.originX) / this.fineM);
    const cy = Math.floor((y - this.originY) / this.fineM);
    return cx < 0 || cy < 0 || cx >= SIDE || cy >= SIDE ? -1 : cy * SIDE + cx;
  }

  private xOf(cell: number): number {
    return this.originX + ((cell % SIDE) + 0.5) * this.fineM;
  }

  private yOf(cell: number): number {
    return this.originY + (Math.floor(cell / SIDE) + 0.5) * this.fineM;
  }

  /** Mark the fine cells whose middle a hull at `depthM` can be at, and those others lie on. */
  private chart(terrain: Terrain, works: Footprints, hulls: Footprints, depthM: number): void {
    const { open } = this;
    const left = Math.round(this.originX / terrain.cellM);
    const top = Math.round(this.originY / terrain.cellM);
    for (let cy = 0; cy < SIDE; cy++) {
      const row = top + Math.floor(cy / FINE);
      for (let cx = 0; cx < SIDE; cx++) {
        const col = left + Math.floor(cx / FINE);
        const inside = col >= 0 && row >= 0 && col < terrain.cols && row < terrain.rows;
        open[cy * SIDE + cx] = inside && terrain.admitsCell(col, row, depthM) ? FREE : SHUT;
      }
    }
    this.mark(hulls, LAIN_ON);
    this.mark(works, SHUT);
  }

  /** Mark every cell whose middle one of `footprints` keeps a hull off. */
  private mark(footprints: Footprints, as: number): void {
    const { open, fineM } = this;
    for (let i = 0; i < footprints.length; i += 3) {
      const [x, y, keepM] = [footprints[i]!, footprints[i + 1]!, footprints[i + 2]!];
      const first = (from: number) => Math.max(0, Math.floor(from / fineM));
      const lastX = Math.min(SIDE - 1, Math.floor((x + keepM - this.originX) / fineM));
      const lastY = Math.min(SIDE - 1, Math.floor((y + keepM - this.originY) / fineM));
      for (let cy = first(y - keepM - this.originY); cy <= lastY; cy++) {
        for (let cx = first(x - keepM - this.originX); cx <= lastX; cx++) {
          const cell = cy * SIDE + cx;
          if (open[cell] === SHUT) continue;
          if (Math.hypot(this.xOf(cell) - x, this.yOf(cell) - y) < keepM) open[cell] = as;
        }
      }
    }
  }

  /**
   * The open cells a hull at (px, py) can set out for.
   *
   * In a notch between two works the hull is on the edge of both, and what is open there is
   * a wedge that begins with no width at all. So it is taken straight out of it first, to
   * any place of a lattice about it (`setOutFrom`), past works that keep it off no farther
   * than it is already, and on from there.
   */
  private startsAt(
    terrain: Terrain,
    works: Footprints,
    px: number,
    py: number,
    depthM: number,
    least: number
  ): number[] {
    const { setOutFrom, open } = this;
    const asNear: number[] = [];
    for (let i = 0; i < works.length; i += 3) {
      const [x, y] = [works[i]!, works[i + 1]!];
      asNear.push(x, y, Math.min(works[i + 2]!, Math.hypot(px - x, py - y)) - SET_OUT_SLACK_M);
    }
    setOutFrom.clear();
    // Nearest first, so that each cell is set out for by its shortest way.
    for (const [dx, dy] of SET_OUT) {
      const x = px + dx;
      const y = py + dy;
      if (this.at(x, y) === -1 || !this.clear(terrain, asNear, px, py, x, y, depthM)) continue;
      for (const [ex, ey] of BESIDE) {
        const cell = this.at(x + ex * this.fineM, y + ey * this.fineM);
        if (cell === -1 || open[cell]! < least || setOutFrom.has(cell)) continue;
        if (!this.clear(terrain, works, x, y, this.xOf(cell), this.yOf(cell), depthM)) continue;
        setOutFrom.set(cell, [x, y]);
      }
    }
    return [...setOutFrom.keys()];
  }

  /**
   * What it costs to get to every cell from the `starts` through cells of kind `least` or more
   * open, -1 where there is no way. Only the hull's own search needs to know the way back.
   */
  private flood(cost: Int32Array, starts: readonly number[], least: number): void {
    const { open, buckets } = this;
    const parent = cost === this.cost ? this.parent : null;
    cost.fill(-1);
    for (const bucket of buckets) bucket.length = 0;
    for (const start of starts) {
      cost[start] = 0;
      if (parent !== null) parent[start] = -1;
      buckets[0]!.push(start);
    }
    let waiting = starts.length;
    for (let at = 0; waiting > 0; at++) {
      const bucket = buckets[at % buckets.length]!;
      for (let i = 0; i < bucket.length; i++) {
        const n = bucket[i]!;
        waiting--;
        if (cost[n] !== at) continue;
        const cx = n % SIDE;
        const cy = (n - cx) / SIDE;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) continue;
            const next = ny * SIDE + nx;
            if (open[next]! < least) continue;
            const diagonal = dx !== 0 && dy !== 0;
            // No corner is cut, as in a route.
            if (diagonal && Math.min(open[cy * SIDE + nx]!, open[ny * SIDE + cx]!) < least)
              continue;
            const c = at + (diagonal ? DIAGONAL : STRAIGHT);
            if (cost[next]! >= 0 && cost[next]! <= c) continue;
            cost[next] = c;
            if (parent !== null) parent[next] = n;
            buckets[c % buckets.length]!.push(next);
            waiting++;
          }
        }
      }
      bucket.length = 0;
    }
  }

  /**
   * Whether a hull can steer straight from one place to another. Rock is asked for every few
   * metres: a leg of a route may cut a corner of it (`Terrain.segmentAdmits`), since the hull
   * slides off, but here it can have a building on its other side.
   */
  private clear(
    terrain: Terrain,
    works: Footprints,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    depthM: number
  ): boolean {
    if (hits(works, x0, y0, x1, y1)) return false;
    const samples = Math.ceil((4 * Math.hypot(x1 - x0, y1 - y0)) / this.fineM);
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      if (!terrain.admits(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, depthM)) return false;
    }
    return true;
  }
}

/** Whether a line comes nearer one of `works` than it lets a hull, and nearer than it begins. */
function hits(works: Footprints, x0: number, y0: number, x1: number, y1: number): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  for (let i = 0; i < works.length; i += 3) {
    const wx = works[i]! - x0;
    const wy = works[i + 1]! - y0;
    const keepM = works[i + 2]!;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, (wx * dx + wy * dy) / len2));
    if (t === 0 && len2 > 0) continue;
    if (Math.hypot(wx - dx * t, wy - dy * t) < keepM) return true;
  }
  return false;
}
