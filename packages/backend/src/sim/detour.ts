/**
 * The way round buildings and hulls at rest for a hull they hold (#2399, #2405, #2545).
 *
 * A route (`Pathfinder`) knows ground and no buildings, in cells of 250 m. Put out of a
 * footprint, a hull slides round it to the side its course leans to, which is most of what
 * going round takes. Where rock, the map's edge, the next building or a craft's own carrier
 * shuts that side it stood there for good, though the other side was open.
 *
 * So once a hull stands, or one it was not sent with lies on its place, the water about it is
 * searched in finer cells, with every footprint in it that its navy knows of (`inWayAbout`), for
 * a way to the farthest place on its route that is within reach. What slides round by itself is
 * not touched.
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
/** A line that passes a corner of the map's cells this near runs through all that meet there, metres. */
const HAIR_M = 0.01;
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
/** Fewer free cells than these joined together are a gap, and no water. */
const OPEN_WATER = MOVEMENT.OPEN_WATER_CELLS * FINE * FINE;
/** From a cell to those that share a side with it. */
const STEPS = [-SIDE, -1, 1, SIDE];
/** The cells at the edge of the water searched. */
const EDGE = Array.from({ length: SIDE }, (_, i) => {
  return [i, (SIDE - 1) * SIDE + i, i * SIDE, i * SIDE + SIDE - 1];
}).flat();

/**
 * What a search found: a way on; a way to water beside the hull's place, where its move ends, others
 * lying on that, or where its order can be done, or beside a turn at which it climbs or dives; that
 * the hull is there; a way that only hulls which lie about shut, and that leads on through them;
 * or none, because ground or buildings shut it.
 */
export type Way = 'on' | 'beside' | 'there' | 'through' | 'none';
/** Where a way leads, and how many turns of the hull's route lie before that on it. */
type Goal = readonly [x: number, y: number, passes?: number];

/** A hull that looks for a way. */
export interface Seeker {
  x: number;
  y: number;
  depthM: number;
  /** The turns still ahead of it, x and y in turn, the order last. */
  route: readonly number[];
  /** Whether it is the order that is last, and not a turn at which its route climbs or dives. */
  toPlace: boolean;
  /** How deep its route goes on from such a turn. */
  nextM: number;
  /**
   * How far along that route a place on it has to lie to be a way on: past where it leads by a
   * place the hull has been held at, or that is sent back into the dead end it came out of.
   */
  pastM: number;
  /** Whether a move to its order may end at a place beside that, or null where none may. */
  mayEnd: ((x: number, y: number) => boolean) | null;
  /** The buildings its order lies in: it goes to them, and can lie in none. */
  within: Footprints;
  /** How far from it the fleet sent there lies once it is packed, metres, and 0 for one alone. */
  packedM: number;
  /** From how far off its order that can be done, metres, or 0 where it has to come to it. */
  doneM: number;
  /** Whether it has asked for a way from about here again and again, and has not got on it yet. */
  stuck: boolean;
  /** Whether those at rest make room for it, where they alone shut it in or out. */
  givenRoom: boolean;
}

export class Detour {
  /** How many turns of its route the hull has passed at the end of the way found last. */
  passes = 0;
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
  /** The free cells `shutGaps` has been over, or those at the edge that a search got to (`gains`). */
  private readonly seen = new Uint8Array(SIDE * SIDE);
  /** Fine cells by the cost they were reached at, in buckets a step apart. */
  private readonly buckets: number[][] = Array.from({ length: DIAGONAL + 1 }, () => []);
  /** The place each cell the search begins in is set out for by. */
  private readonly setOutFrom = new Map<number, readonly [number, number]>();
  private originX = 0;
  private originY = 0;
  private fineM = 0;
  /** Whether the last place in sight of the hull's route is shut off (`wayOn`). */
  private endShut = false;

  /**
   * Whether hull `eid` may search on this tick. A search takes one or two milliseconds of a
   * 60 Hz step, and up to five where it looks through the hulls that shut a way as well. A
   * whole fleet can be held at once, so there is one a tick, and one a hull in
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
   * Turns of a way for `hull` round `works`, and round `hulls` that lie about, written to `out`
   * x and y in turn: to the farthest place along its route it can get to.
   *
   * Where others lie on its place, the way leads to the free water nearest that instead, and the
   * move ends there: shown a way on from there, along a route that led back, it went to and fro.
   * Not where the place is free: sent to the nearest water to that, a hull whose order lay behind
   * a shut gap sailed along the wall and back for good (#2547). Where hulls alone shut it off, the
   * way it would have were they gone.
   */
  find(terrain: Terrain, works: Footprints, hulls: Footprints, hull: Seeker, out: number[]): Way {
    out.length = 0;
    const { x: px, y: py, depthM } = hull;
    const { cellM } = terrain;
    this.fineM = cellM / FINE;
    this.originX = (Math.floor(px / cellM) - MOVEMENT.DETOUR_CELLS) * cellM;
    this.originY = (Math.floor(py / cellM) - MOVEMENT.DETOUR_CELLS) * cellM;
    this.chart(terrain, works, hulls, depthM);
    let way: Way = 'beside';
    let goal: Goal | null = null;
    if (this.isTaken(hulls, hull)) {
      works = [...works, ...hull.within];
      this.mark(hull.within, SHUT);
      this.reach(terrain, [...works, ...hulls], hull, FREE);
      goal = this.beside(hull);
      const nearM = goal === null ? Infinity : Math.hypot(goal[0] - px, goal[1] - py);
      if (nearM < MOVEMENT.DETOUR_FARTHER_M && hull.mayEnd!(px, py)) return 'there';
      // Shut in where its own fleet lies packed, it is as near as it gets: let through, the last of
      // one pushed the first off their place (#2547). But not where it would lie at another depth.
      const offM = Math.hypot(hull.route.at(-2)! - px, hull.route.at(-1)! - py);
      if (goal === null && offM <= hull.packedM && hull.mayEnd!(px, py)) return 'none';
    }
    let inWay: Footprints = [...works, ...hulls];
    if (goal === null) {
      this.reach(terrain, inWay, hull, FREE);
      goal = this.doneFrom(terrain, inWay, hull, FREE);
    }
    if (goal === null) {
      way = 'on';
      goal = this.wayOn(inWay, hull);
    }
    if (goal === null && !hull.toPlace && !hull.stuck) {
      way = 'beside';
      goal = this.byTurn(terrain, hull);
      if (goal !== null && Math.hypot(goal[0] - px, goal[1] - py) < MOVEMENT.DETOUR_FARTHER_M) {
        return 'there';
      }
    }
    // Shut in or shut out by hulls alone, it leads on through them, and they make room (#2547).
    if (goal === null && hulls.length > 0 && hull.givenRoom) {
      inWay = works;
      way = 'through';
      for (const cell of EDGE) this.seen[cell] = this.cost[cell]! < 0 ? 0 : 1;
      this.reach(terrain, inWay, hull, LAIN_ON);
      goal = this.wayOn(inWay, hull);
      // To no avail where a building or the ground shuts it behind them, unless the water it gets
      // to goes on out of sight: there may be another way from there.
      const gains = EDGE.some((cell) => this.cost[cell]! >= 0 && this.seen[cell] === 0);
      if (this.endShut && !gains) goal = null;
      // What it came for can lie on ground that shuts it out, and be done from beside that.
      goal ??= this.doneFrom(terrain, inWay, hull, LAIN_ON);
    }
    if (goal === null) return 'none';
    const [goalX, goalY, passes = 0] = goal;
    this.passes = passes;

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
   * The farthest place along its route that a hull can get to (`reach`), or null where it can get
   * to none that is far enough on (`Seeker.pastM`). Where that is out of the search's sight, one
   * before it will do: no way there could ever be found. Whether it cannot get to the last place in
   * sight goes into `endShut`.
   */
  private wayOn(inWay: Footprints, hull: Seeker): Goal | null {
    const { x: px, y: py, route } = hull;
    let goal: Goal | null = null;
    let before: Goal | null = null;
    let inSight = false;
    this.endShut = false;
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
        const past = alongM + (legM * k) / samples >= hull.pastM;
        inSight ||= past;
        this.endShut = this.cost[cell]! < 0;
        if (this.endShut || hits(inWay, x, y)) continue;
        // To its end a way may lead however near that is.
        const end = i + 2 === route.length && k === samples;
        if (!end && Math.hypot(x - px, y - py) < MOVEMENT.DETOUR_FARTHER_M) continue;
        if (past) goal = [x, y, i / 2];
        else before = [x, y, i / 2];
      }
      if (this.at(toX, toY) === -1) break;
      alongM += legM;
      fromX = toX;
      fromY = toY;
    }
    return inSight ? goal : before;
  }

  /**
   * The water nearest the turn at which a route climbs or dives, of what the hull can get to and
   * can do that in as well, or null where there is none about that turn. Shut in by its fleet 2 km
   * off, a hull would climb there, and be heard all the way (#2547). Its own place counts: held at
   * a building it can be nearer than the middle of any cell it can get to. Not asked for again and
   * again from one spot (`Seeker.stuck`): in its berth on the crater a hull climbed to its next leg,
   * sank back to the ground under it, and climbed again, for good.
   */
  private byTurn(terrain: Terrain, hull: Seeker): Goal | null {
    const [toX, toY] = [hull.route.at(-2)!, hull.route.at(-1)!];
    let best: Goal | null = null;
    let nearestM: number = MOVEMENT.BESIDE_TURN_M;
    const asks = (x: number, y: number): void => {
      const offM = Math.hypot(x - toX, y - toY);
      if (offM < nearestM && terrain.admits(x, y, hull.nextM)) [best, nearestM] = [[x, y], offM];
    };
    asks(hull.x, hull.y);
    for (let cell = 0; cell < this.cost.length; cell++) {
      if (this.cost[cell]! >= 0) asks(this.xOf(cell), this.yOf(cell));
    }
    return best;
  }

  /**
   * The nearest water of kind `least` or more open that a hull can get to (`reach`) and from which
   * its order can be done, or null where that is done at its place alone. Asked of its route and no
   * more, a hauler shoved off a ship that lay on its own side of its field (#2547). Places 8 m
   * apart, and not the middles of cells, of which some twenty lie within reach of a field.
   */
  private doneFrom(terrain: Terrain, inWay: Footprints, hull: Seeker, least: number): Goal | null {
    const [toX, toY] = [hull.route.at(-2)!, hull.route.at(-1)!];
    let best: Goal | null = null;
    let bestAt = -1;
    let bestFrom = -1;
    let bestCost = Infinity;
    for (const [dx, dy] of SET_OUT) {
      // A metre inside, since the hull steers right up to it.
      if (Math.hypot(dx, dy) > hull.doneM - 1) break;
      const [x, y] = [toX + dx, toY + dy];
      const [from, cost] = this.fromBeside(terrain, inWay, hull, least, x, y);
      if (cost >= bestCost) continue;
      [best, bestAt, bestFrom, bestCost] = [[x, y], this.at(x, y), from, cost];
    }
    if (best !== null) this.join(bestAt, bestFrom, bestCost);
    return best;
  }

  /**
   * The cell from which a hull gets to a place at the least cost, and that cost: the place's own,
   * where its middle is open, or one beside it from which it is a straight way. At a building's
   * edge a hull was stopped short, or pushed one that was parked there along (#2547).
   */
  private fromBeside(
    terrain: Terrain,
    inWay: Footprints,
    { depthM }: Seeker,
    least: number,
    x: number,
    y: number
  ): readonly [cell: number, cost: number] {
    const { open, cost } = this;
    const own = this.at(x, y);
    if (own === -1 || hits(inWay, x, y, x, y)) return [-1, Infinity];
    if (cost[own]! >= 0 && open[own]! >= least) return [own, cost[own]!];
    let [beside, leastCost] = [-1, Infinity];
    for (const [ex, ey] of BESIDE) {
      const from = this.at(x + ex * this.fineM, y + ey * this.fineM);
      if (from === -1 || from === own || cost[from]! < 0) continue;
      const c = cost[from]! + DIAGONAL;
      if (c >= leastCost) continue;
      if (!this.clear(terrain, inWay, this.xOf(from), this.yOf(from), x, y, depthM)) continue;
      [beside, leastCost] = [from, c];
    }
    return [beside, leastCost];
  }

  /** Let the way to a place in cell `at` lead by the cell `from` (`fromBeside`). */
  private join(at: number, from: number, cost: number): void {
    if (from === -1 || from === at) return;
    this.cost[at] = cost;
    this.parent[at] = from;
  }

  /**
   * What a hull can get to through cells of kind `least` or more open, into `cost` and `parent`,
   * its place among it.
   */
  private reach(terrain: Terrain, inWay: Footprints, hull: Seeker, least: number): void {
    this.flood(this.cost, this.startsAt(terrain, inWay, hull, least), least);
    const [x, y] = [hull.route.at(-2)!, hull.route.at(-1)!];
    this.join(this.at(x, y), ...this.fromBeside(terrain, inWay, hull, least, x, y));
  }

  /**
   * Whether others lie on a hull's place, and its move may end beside that: then how far off it
   * each cell is by water goes into `away`.
   */
  private isTaken(hulls: Footprints, { route, mayEnd }: Seeker): boolean {
    if (mayEnd === null || route.length === 0) return false;
    const [x, y] = [route.at(-2)!, route.at(-1)!];
    const place = this.at(x, y);
    if (place === -1 || !hits(hulls, x, y, x, y)) return false;
    this.flood(this.away, [place], LAIN_ON);
    return true;
  }

  /**
   * The free water nearest a hull's place that others lie on, or null where it can get to none
   * about as near. Nearest by water, so that it is not over a wall, and none of the gaps in the
   * pack: no hull gets into one without shoving the pack apart. Of what is about as near, the
   * hull's own side, and so of what lies in the disk its fleet fills (`Seeker.packedM`), where any
   * will do.
   */
  private beside(hull: Seeker): Goal | null {
    const { open, cost, away } = this;
    const suits = (cell: number) =>
      open[cell] === FREE && away[cell]! >= 0 && hull.mayEnd!(this.xOf(cell), this.yOf(cell));
    this.shutGaps();
    let nearest = Infinity;
    for (let cell = 0; cell < open.length; cell++) {
      if (away[cell]! < nearest && suits(cell)) nearest = away[cell]!;
    }
    const perCost = this.fineM / STRAIGHT;
    const packed = hull.packedM / perCost;
    const farthest = nearest <= packed ? packed : nearest + MOVEMENT.BESIDE_PLACE_M / perCost;
    // By the way there and how far off its place that is. What it can set out for at once has no cost
    // (`startsAt`), so its way is as far as it lies off: counted as none, the nearest to the place
    // was always the best, and it went half round who lies there (#2547).
    let [best, leastM] = [-1, Infinity];
    let [other, otherM] = [-1, Infinity];
    const beyond = Math.max(farthest, 2 * packed);
    for (let cell = 0; cell < open.length; cell++) {
      if (cost[cell]! < 0 || away[cell]! > beyond || !suits(cell)) continue;
      const offM = Math.hypot(this.xOf(cell) - hull.x, this.yOf(cell) - hull.y);
      const wayM = Math.max(offM, cost[cell]! * perCost);
      const byM = wayM + MOVEMENT.WAY_PER_M_NEARER * away[cell]! * perCost;
      const near = away[cell]! <= farthest;
      if (near && byM < leastM) [best, leastM] = [cell, byM];
      if (!near && byM < otherM) [other, otherM] = [cell, byM];
    }
    // For one beside its fleet, to come in among that is worth a way once round it, and no more:
    // with walls about the place the last of eleven sailed 5 km round them, to lie 90 m nearer
    // (#2547). Nor does it push in where there is no way.
    if (leastM > otherM + 2 * Math.PI * hull.packedM) best = other;
    return best === -1 ? null : [this.xOf(best), this.yOf(best)];
  }

  /** Take every gap between hulls that the hull cannot get to for lain on, and not for water. */
  private shutGaps(): void {
    const { open, cost, seen } = this;
    seen.fill(0);
    for (let first = 0; first < open.length; first++) {
      if (open[first] !== FREE || cost[first]! >= 0 || seen[first] === 1) continue;
      const gap = [first];
      seen[first] = 1;
      for (let i = 0; i < gap.length; i++) {
        const column = gap[i]! % SIDE;
        for (const step of STEPS) {
          const next = gap[i]! + step;
          if (next < 0 || next >= open.length || Math.abs((next % SIDE) - column) > 1) continue;
          if (open[next] !== FREE || seen[next] === 1) continue;
          seen[next] = 1;
          gap.push(next);
        }
      }
      if (gap.length < OPEN_WATER) for (const cell of gap) open[cell] = LAIN_ON;
    }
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
   * The cells of kind `least` or more open that a hull can set out for.
   *
   * In a notch between two works the hull is on the edge of both, and what is open there is
   * a wedge that begins with no width at all. So it is taken straight out of it first, to
   * any place of a lattice about it (`setOutFrom`), past works that keep it off no farther
   * than it is already, and on from there. Not by a little nearer where it is stuck: between two
   * parked hulls in a gap 2 m too narrow for it, one pressed on for five minutes (#2547).
   */
  private startsAt(terrain: Terrain, works: Footprints, hull: Seeker, least: number): number[] {
    const { x: px, y: py, depthM } = hull;
    const { setOutFrom, open } = this;
    const slackM = hull.stuck ? 0 : SET_OUT_SLACK_M;
    const asNear: number[] = [];
    for (let i = 0; i < works.length; i += 3) {
      const [x, y] = [works[i]!, works[i + 1]!];
      asNear.push(x, y, Math.min(works[i + 2]!, Math.hypot(px - x, py - y)) - slackM);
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
   * Whether a hull can steer straight from one place to another. No corner of rock is cut: a leg
   * of a route may (`Terrain.segmentAdmits`), since the hull slides off, but here it can have a
   * building or a hull on its other side.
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
    return !hits(works, x0, y0, x1, y1) && allWater(terrain, x0, y0, x1, y1, depthM);
  }
}

/** Whether a line has water for a hull at `depthM` in every cell of the map's that it enters. */
export function allWater(
  terrain: Terrain,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  depthM: number
): boolean {
  const { cellM } = terrain;
  return (
    terrain.hasWater(x1, y1, depthM) &&
    enters(cellM, x0, y0, x1, y1, (x, y) => terrain.admits(x, y, depthM)) &&
    enters(cellM, y0, x0, y1, x1, (y, x) => terrain.admits(x, y, depthM))
  );
}

/** Whether the rest of a way, from (x, y) by its turns, has water for a hull at `depthM`. */
export function wayAdmits(
  terrain: Terrain,
  turns: readonly number[],
  x: number,
  y: number,
  depthM: number
): boolean {
  let [fromX, fromY] = [x, y];
  for (let i = 0; i < turns.length; i += 2) {
    const [toX, toY] = [turns[i]!, turns[i + 1]!];
    if (!allWater(terrain, fromX, fromY, toX, toY, depthM)) return false;
    [fromX, fromY] = [toX, toY];
  }
  return true;
}

/** Whether `admits` has a line in each column of cells along `a` that it enters, where it does. */
function enters(
  cellM: number,
  a0: number,
  b0: number,
  a1: number,
  b1: number,
  admits: (a: number, b: number) => boolean
): boolean {
  const last = Math.floor(a1 / cellM);
  let col = Math.floor(a0 / cellM);
  const step = Math.sign(last - col);
  for (; col !== last; col += step) {
    const edge = (step > 0 ? col + 1 : col) * cellM;
    const b = b0 + ((b1 - b0) * (edge - a0)) / (a1 - a0);
    const a = (col + step + 0.5) * cellM;
    if (!admits(a, b - HAIR_M) || !admits(a, b + HAIR_M)) return false;
  }
  return true;
}

/**
 * Whether a line comes nearer one of `works` than it lets a hull, and nearer than it begins; or,
 * with no second end to it, whether that place lies in one of them.
 */
export function hits(
  works: Footprints,
  x0: number,
  y0: number,
  x1: number = x0,
  y1: number = y0
): boolean {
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
