/**
 * The rock coming up where a landmark fell: the picture of the ground, catching
 * up with the ground (docs/sorrowgate-arch-study.md §12, "The fall of the
 * stones"; #2435).
 *
 * The ground itself changed on the tick it changed. An order goes by the new
 * one from that frame, and so does every depth the client tells
 * (`PerspectiveView.seabedDepthAt`, the grid). What lags is the drawn ground,
 * for the few seconds the arch takes to come down: without that the new rock
 * stands over the arch before a stone moves. That is its surface, its paint, the
 * light that lies on it and what is drawn on it, a hull's shadow (`drawnY`) and a
 * building and the camera's focus with the rest (`PerspectiveView.drawnYAt`).
 * The old floor keeps its own props and their light until the rock is over them
 * (`PerspectiveView.leave`). A hull the rock closes over is out from under it by the
 * time it starts (`cleared`).
 *
 * The rock heaps up out of the old floor, first beside the fallen landmark and
 * later further along, and in lumps rather than as one lid. Everything here is
 * a mix of two grounds the view has already built, so it ends on the new one to
 * the bit, and cutting it short is drawing its last frame. A frame writes the
 * vertices and the pixels the change moved, and hands the card no others.
 *
 * The new paint is not needed until the rock starts, and baking it at once held
 * the page for a quarter of a second as the arch fell (#2440). So it is baked
 * a few cells a frame until then, into pixels of its own, and so are the
 * heights a searchlight's shadow is cast by.
 *
 * Its numbers are SPEC with the fall it goes with: `HIGH_GRAPHICS.ARCH_FALL.ROCK`.
 */
import { RGBAFormat, type BufferAttribute, type BufferGeometry, type DataTexture } from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import type { HeightGrid } from './perspectiveTerrain.ts';

const SPEC = HIGH_GRAPHICS.ARCH_FALL.ROCK;

/** From 0 to 1 over a stretch of time, slow at both ends: `u` is the share of it gone. */
function eased(u: number): number {
  const at = Math.min(1, Math.max(0, u));
  return at * at * (3 - 2 * at);
}

/** How much of its rise the rock has made at a place that starts `laterS` after the first, 0 to 1. */
export function risen(s: number, laterS: number): number {
  return eased((s - SPEC.STARTS_S - laterS) / SPEC.RISES_S);
}

/** How much later than the first a place starts: the further along from `fromX`, and by its lump. */
export function laterS(xM: number, zM: number, fromX: number): number {
  const { ALONG, BEND, BENDS, ACROSS, SKEW } = SPEC.LUMP;
  const along = Math.min(1, Math.abs(xM - fromX) / SPEC.ALONG_M);
  const wave =
    Math.sin(xM * ALONG + BEND * Math.sin(zM * BENDS)) * Math.sin(zM * ACROSS + xM * SKEW);
  return SPEC.ALONG_S * along + SPEC.LUMP_S * (0.5 + 0.5 * wave);
}

/** The seconds after the ground change by which the last of the rock is up. */
export const ROCK_WHOLE_S = SPEC.STARTS_S + SPEC.RISES_S + SPEC.ALONG_S + SPEC.LUMP_S;

/** A mesh of the ground, in the map's metres, and how high its vertices stood before the change. */
export interface HeightsBefore {
  positions: BufferAttribute;
  y: Float32Array;
}

/** What a texture of the ground holds: bytes of paint, or half floats of its light or its heights. */
export type Pixels = Uint8Array | Uint16Array;

/**
 * A texture of the ground before the change, and the rows of it the change
 * writes. Half floats are mixed as the numbers they are written as, which run
 * in order: a light goes out evenly to the eye, and ends at none to the bit.
 */
export interface PaintBefore {
  texture: DataTexture;
  pixels: Pixels;
  firstRow: number;
  endRow: number;
}

/** All that a change is about to write over, kept by the view before it does. */
export interface GroundBefore {
  /** The cells the change leaves other than it found them: what stands on another keeps its place. */
  cells: ReadonlySet<number>;
  grid: HeightGrid;
  /** The ground's own height at a place, between those too. */
  heightAt: (xM: number, zM: number) => number;
  /** The map's own first, whose vertices are the grid's in the grid's order. */
  meshes: readonly HeightsBefore[];
  paints: readonly PaintBefore[];
}

/**
 * What a change has still to write of these textures. Each call writes some of
 * it into the pixels it is handed, one set a texture, and together they are
 * what one write of all of it is.
 */
export interface LateWrite {
  textures: readonly DataTexture[];
  calls: readonly ((pixels: readonly Pixels[]) => void)[];
}

export function heightsBefore(geometry: BufferGeometry): HeightsBefore {
  const positions = geometry.getAttribute('position') as BufferAttribute;
  return { positions, y: heightsOf(positions) };
}

function heightsOf({ array, count }: BufferAttribute): Float32Array {
  const y = new Float32Array(count);
  for (let v = 0; v < count; v++) y[v] = array[v * 3 + 1]!;
  return y;
}

const pixelsOf = ({ image }: DataTexture): Pixels => image.data as Pixels;

export function paintBefore(texture: DataTexture, firstRow: number, endRow: number): PaintBefore {
  return {
    texture,
    pixels: pixelsOf(texture).slice(),
    firstRow: Math.max(0, firstRow),
    endRow: Math.min(texture.image.height, endRow),
  };
}

/** A paint between two grounds: `after` is the new one's, and `runs` the bytes that differ, one a row. */
interface Repaint extends PaintBefore {
  after: Pixels;
  runs: { start: number; count: number }[];
}

function runsOf({ texture, pixels, firstRow, endRow, after }: Omit<Repaint, 'runs'>) {
  const runs: Repaint['runs'] = [];
  const row = after.length / texture.image.height;
  for (let at = firstRow * row; at < endRow * row; at += row) {
    let first = at;
    let last = at + row - 1;
    while (first <= last && pixels[first] === after[first]) first++;
    if (first > last) continue;
    while (pixels[last] === after[last]) last--;
    // Whole pixels, as the upload takes them.
    const start = first - (first % 4);
    runs.push({ start, count: last - (last % 4) + 4 - start });
  }
  return runs;
}

/**
 * A mesh between two grounds, and its heights as they are drawn: the vertices
 * that move, and how much later than the first each starts.
 */
interface Rise extends HeightsBefore {
  after: Float32Array;
  drawn: Float32Array;
  moved: number[];
  later: number[];
}

export class RisingRock {
  private readonly rises: Rise[];
  /** The paints with nothing left to bake: the cells' amounts at once, the rest with the last call. */
  private readonly repaints: Repaint[];
  private readonly calls: (() => void)[];
  /** How many of those are still to make. */
  waiting: number;
  /** The second last drawn, and the share the paint had: a frame that changes neither writes nothing. */
  private s = -1;
  private share = -1;

  /**
   * `now` is the grid's own array, on the new ground; `fromX`, where along the
   * map the landmark stood; `late`, the paint not baked yet.
   */
  constructor(
    readonly before: GroundBefore,
    private readonly now: Float32Array,
    private readonly fromX: number,
    late: readonly LateWrite[] = []
  ) {
    this.rises = before.meshes.map(({ positions, y }): Rise => {
      const after = heightsOf(positions);
      const [moved, later]: [number[], number[]] = [[], []];
      for (let v = 0; v < y.length; v++) {
        if (after[v] === y[v]) continue;
        moved.push(v);
        later.push(laterS(positions.getX(v), positions.getZ(v), fromX));
      }
      return { positions, y, after, drawn: y.slice(), moved, later };
    });
    // The late calls write beside the drawn pixels, which stay the old ground's.
    const written = new Map<DataTexture, Pixels>();
    this.calls = late.flatMap(({ textures, calls }) => {
      const pixels = textures.map((texture) => pixelsOf(texture).slice());
      textures.forEach((texture, i) => written.set(texture, pixels[i]!));
      return calls.map((write) => () => write(pixels));
    });
    const repaint = (paint: PaintBefore, after: Pixels): Repaint => ({
      ...paint,
      after,
      runs: runsOf({ ...paint, after }),
    });
    this.repaints = before.paints
      .filter(({ texture }) => !written.has(texture))
      .map((paint) => repaint(paint, pixelsOf(paint.texture).slice()));
    const compare = (): void => {
      for (const paint of before.paints) {
        const after = written.get(paint.texture);
        if (after !== undefined) this.repaints.push(repaint(paint, after));
      }
    };
    if (this.calls.length > 0) this.calls.push(compare);
    this.waiting = this.calls.length;
    this.draw(0);
    // Whole, the first time: the change wrote more of them than the rock will,
    // as where the arch's lamps went out.
    for (const { texture } of before.paints) texture.clearUpdateRanges();
  }

  /** Bake what the paint needs by the time it starts over: an even share a second. */
  private bake(s: number): void {
    const due = this.calls.length * Math.min(1, s / (SPEC.STARTS_S - SPEC.PAINT_AHEAD_S));
    for (; this.calls.length - this.waiting < due; this.waiting--) {
      this.calls[this.calls.length - this.waiting]!();
    }
  }

  /**
   * Draw the ground as it is `s` seconds after the change: itself from
   * `ROCK_WHOLE_S` on. False where that is as it was drawn last.
   */
  draw(s: number): boolean {
    const still = this.s >= 0 && Math.max(s, this.s) <= SPEC.STARTS_S;
    this.s = s;
    this.bake(s);
    for (const { positions, y, after, drawn, moved, later } of this.rises) {
      if (still || moved.length === 0) continue;
      moved.forEach((v, i) => {
        drawn[v] = y[v]! + (after[v]! - y[v]!) * risen(s, later[i]!);
        positions.setY(v, drawn[v]!);
      });
      const first = moved[0]!;
      positions.addUpdateRange(first * 3, (moved.at(-1)! + 1 - first) * 3);
      positions.needsUpdate = true;
    }
    // One share for all of the paint: it goes over a little ahead of the rock.
    const share = risen(s, -SPEC.PAINT_AHEAD_S);
    if (share === this.share) return !still;
    this.share = share;
    for (const { texture, pixels, after, runs } of this.repaints) {
      if (runs.length === 0) continue;
      const drawn = pixelsOf(texture);
      for (const { start, count } of runs) {
        for (let i = start; i < start + count; i++) {
          drawn[i] = pixels[i]! + (after[i]! - pixels[i]!) * share;
        }
        // three uploads a part of a texture of four channels alone.
        if (texture.format === RGBAFormat) texture.addUpdateRange(start, count);
      }
      texture.needsUpdate = true;
    }
    return true;
  }

  /** The heights the map's mesh is drawn at, for what lies on its triangles (groundShadows.ts). */
  get drawnY(): Float32Array {
    return this.rises[0]!.drawn;
  }

  /**
   * How far a hull the rock closed over has got, 0 to 1, from where the old floor
   * had it to where it is drawn beside the new wall (besideWall.ts, #2453): all of
   * the way as the first of the rock starts. So none is in the rock as it comes up,
   * or carried up on it, a cliff's height over its own depth, to drop off its edge.
   */
  get cleared(): number {
    return eased(this.s / SPEC.STARTS_S);
  }

  /** How far under its ground's surface a place is drawn, for what hangs on that surface's edge. */
  lagAt(xM: number, zM: number): number {
    const under = this.heightAt(this.now, xM, zM) - this.heightAt(this.before.grid.y, xM, zM);
    return under * this.toCome(xM, zM);
  }

  /**
   * How far under the ground's own height `y` at a place the ground is drawn
   * there: what a building and the camera stand on. Not `lagAt`, since the drawn
   * rock slopes down from where it ends and the ground does not.
   */
  underAt(xM: number, zM: number, y: number): number {
    return (y - this.before.heightAt(xM, zM)) * this.toCome(xM, zM);
  }

  /**
   * How far under its place a prop on one of the change's cells is drawn, that
   * stands at `y`: buried in the old floor at first, and up with the rock.
   */
  sunkAt(xM: number, zM: number, y: number): number {
    return Math.max(0, this.underAt(xM, zM, y)) * (1 + SPEC.BURIES);
  }

  /**
   * How much of its rise the rock has still to make at a place, 1 to 0: what
   * the corners of the ground's triangle there have. A lump is about as long as
   * two squares of the grid, and read at the place itself this was up to 21 m
   * off the rock as drawn.
   */
  toCome(xM: number, zM: number): number {
    const { stepM } = this.before.grid;
    const [ix, iz] = [Math.floor(xM / stepM), Math.floor(zM / stepM)];
    const [u, w] = [xM / stepM - ix, zM / stepM - iz];
    const at = (x: number, z: number): number =>
      1 - risen(this.s, laterS((ix + x) * stepM, (iz + z) * stepM, this.fromX));
    // A square is cut from its corner east to its corner south (`rebuildTerrain`).
    const [east, south] = [at(1, 0), at(0, 1)];
    if (u + w <= 1) return at(0, 0) * (1 - u - w) + east * u + south * w;
    return at(1, 1) * (u + w - 1) + east * (1 - w) + south * (1 - u);
  }

  /** What a grid of heights says between its vertices. */
  private heightAt(y: Float32Array, xM: number, zM: number): number {
    const { vertsX, stepM } = this.before.grid;
    const within = (m: number, count: number): number =>
      Math.min(count - 1, Math.max(0, m / stepM));
    const [x, z] = [within(xM, vertsX), within(zM, y.length / vertsX)];
    // The square of four vertices it lies in, whose far edge may be the map's.
    const ix = Math.min(vertsX - 2, Math.floor(x));
    const iz = Math.min(y.length / vertsX - 2, Math.floor(z));
    const v = iz * vertsX + ix;
    const [u, w] = [x - ix, z - iz];
    const north = y[v]! + (y[v + 1]! - y[v]!) * u;
    const south = y[v + vertsX]! + (y[v + vertsX + 1]! - y[v + vertsX]!) * u;
    return north + (south - north) * w;
  }
}
