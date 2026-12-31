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

export class Detour {
  /** The tick the last search was granted on. */
  private grantedAt = -1;
  /** When each hull last searched, and those that wait for their turn, longest first. */
  private readonly searchedAt = new Map<number, number>();
  private readonly waiting = new Map<number, number>();
  private readonly open = new Uint8Array(SIDE * SIDE);
  private readonly cost = new Int32Array(SIDE * SIDE);
  private readonly parent = new Int32Array(SIDE * SIDE);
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
   * Turns of a way round `works` for a hull at (px, py), written to `out` x and y in turn:
   * to the farthest place along `route` it can get to at `depthM`, and false where that is
   * no farther along than the hull is. `route` is the turns still ahead, the order last.
   */
  find(
    terrain: Terrain,
    works: Footprints,
    px: number,
    py: number,
    depthM: number,
    route: readonly number[],
    out: number[],
    followFloor: boolean
  ): boolean {
    out.length = 0;
    const { cellM } = terrain;
    this.fineM = cellM / FINE;
    this.originX = (Math.floor(px / cellM) - MOVEMENT.DETOUR_CELLS) * cellM;
    this.originY = (Math.floor(py / cellM) - MOVEMENT.DETOUR_CELLS) * cellM;
    this.chart(terrain, works, depthM);
    this.flood(this.startsAt(terrain, works, px, py, depthM));

    // The farthest place on the route the hull can get to, past where it stands.
    let goal = -1;
    let goalX = 0;
    let goalY = 0;
    let fromX = px;
    let fromY = py;
    for (let i = 0; i < route.length; i += 2) {
      const toX = route[i]!;
      const toY = route[i + 1]!;
      const samples = Math.max(1, Math.ceil(Math.hypot(toX - fromX, toY - fromY) / this.fineM));
      for (let k = 1; k <= samples; k++) {
        const x = fromX + ((toX - fromX) * k) / samples;
        const y = fromY + ((toY - fromY) * k) / samples;
        const cell = this.at(x, y);
        if (cell === -1) break;
        if (this.cost[cell]! < 0 || hits(works, x, y, x, y)) continue;
        if (Math.hypot(x - px, y - py) < MOVEMENT.DETOUR_FARTHER_M) continue;
        goal = cell;
        goalX = x;
        goalY = y;
      }
      if (this.at(toX, toY) === -1) break;
      fromX = toX;
      fromY = toY;
    }
    // A fleet can block every sample on the line even where the order itself
    // is clear. Park on the near side of an occupied point unless following
    // the floor: the far side may be the only room left on the right terrace.
    if (goal === -1 && route.length > 0) {
      const tx = route[route.length - 2]!;
      const ty = route[route.length - 1]!;
      if (this.at(tx, ty) !== -1) {
        const floor = terrain.floorAt(tx, ty);
        const parking = !followFloor && hits(works, tx, ty, tx, ty);
        let nearest =
          followFloor && terrain.floorAt(px, py) !== floor
            ? Infinity
            : Math.hypot(px - tx, py - ty);
        for (let cell = 0; cell < this.cost.length; cell++) {
          if (this.cost[cell]! < 0) continue;
          const x = this.xOf(cell);
          const y = this.yOf(cell);
          if (parking && (x - tx) * (px - tx) + (y - ty) * (py - ty) < 0) continue;
          const d = Math.hypot(x - tx, y - ty);
          if (d >= nearest || (followFloor && terrain.floorAt(x, y) !== floor)) continue;
          nearest = d;
          goal = cell;
          goalX = x;
          goalY = y;
        }
        if (Math.hypot(goalX - px, goalY - py) < MOVEMENT.DETOUR_FARTHER_M) return false;
      }
    }
    if (goal === -1) return false;

    // The way in metres: out of the notch, then from cell to cell.
    const way: number[] = [];
    let first = goal;
    way.push(goalY, goalX);
    for (let n = goal; n !== -1; n = this.parent[n]!) {
      way.push(this.yOf(n), this.xOf(n));
      first = n;
    }
    const [outX, outY] = this.setOutFrom.get(first)!;
    if (outX !== px || outY !== py) way.push(outY, outX);
    way.reverse();
    // Pulled taut, as a route is: straight to the farthest place in sight, and on from it.
    let x = px;
    let y = py;
    for (let i = 0; i < way.length;) {
      let next = i;
      for (let j = way.length - 2; j > i; j -= 2) {
        if (this.clear(terrain, works, x, y, way[j]!, way[j + 1]!, depthM)) {
          next = j;
          break;
        }
      }
      x = way[next]!;
      y = way[next + 1]!;
      out.push(x, y);
      i = next + 2;
    }
    return true;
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

  /** Mark the fine cells whose middle a hull at `depthM` can be at. */
  private chart(terrain: Terrain, works: Footprints, depthM: number): void {
    const { open, fineM } = this;
    const left = Math.round(this.originX / terrain.cellM);
    const top = Math.round(this.originY / terrain.cellM);
    for (let cy = 0; cy < SIDE; cy++) {
      const row = top + Math.floor(cy / FINE);
      for (let cx = 0; cx < SIDE; cx++) {
        const col = left + Math.floor(cx / FINE);
        const inside = col >= 0 && row >= 0 && col < terrain.cols && row < terrain.rows;
        open[cy * SIDE + cx] = inside && terrain.admitsCell(col, row, depthM) ? 1 : 0;
      }
    }
    for (let i = 0; i < works.length; i += 3) {
      const [x, y, keepM] = [works[i]!, works[i + 1]!, works[i + 2]!];
      const first = (from: number) => Math.max(0, Math.floor(from / fineM));
      const lastX = Math.min(SIDE - 1, Math.floor((x + keepM - this.originX) / fineM));
      const lastY = Math.min(SIDE - 1, Math.floor((y + keepM - this.originY) / fineM));
      for (let cy = first(y - keepM - this.originY); cy <= lastY; cy++) {
        for (let cx = first(x - keepM - this.originX); cx <= lastX; cx++) {
          const cell = cy * SIDE + cx;
          if (Math.hypot(this.xOf(cell) - x, this.yOf(cell) - y) < keepM) open[cell] = 0;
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
    depthM: number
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
        if (cell === -1 || open[cell] === 0 || setOutFrom.has(cell)) continue;
        if (!this.clear(terrain, works, x, y, this.xOf(cell), this.yOf(cell), depthM)) continue;
        setOutFrom.set(cell, [x, y]);
      }
    }
    return [...setOutFrom.keys()];
  }

  /** What every open cell costs to get to from the `starts`, -1 where there is no way. */
  private flood(starts: readonly number[]): void {
    const { open, cost, parent, buckets } = this;
    cost.fill(-1);
    for (const bucket of buckets) bucket.length = 0;
    for (const start of starts) {
      cost[start] = 0;
      parent[start] = -1;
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
            if (open[next] === 0) continue;
            const diagonal = dx !== 0 && dy !== 0;
            // No corner is cut, as in a route.
            if (diagonal && (open[cy * SIDE + nx] === 0 || open[ny * SIDE + cx] === 0)) continue;
            const c = at + (diagonal ? DIAGONAL : STRAIGHT);
            if (cost[next]! >= 0 && cost[next]! <= c) continue;
            cost[next] = c;
            parent[next] = n;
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
