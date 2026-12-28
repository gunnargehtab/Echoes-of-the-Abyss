/**
 * Sorrowgate's arch falling apart when its ground turns to rock, at the High
 * graphics quality (docs/sorrowgate-arch-study.md §12, "The fall of the
 * stones"; #2435).
 *
 * The file holds two whole states and nothing between them, so the standing one
 * is broken here, once, when a session stands it. A solid of the file is a
 * stone. The ring is one solid, and is cut into voussoirs by the bearing round
 * its springing; a block wider than a stone is cut again, out of line with its
 * neighbours as bonded masonry is. Together the stones are the arch until one
 * lets go, so the frame of the change shows what the frame before it did.
 *
 * A vertex carries its stone's heart, when that stone lets go, how far it goes
 * over the floor and what it turns about. The vertex program does the rest, so
 * a frame of the fall writes one uniform. The crown drops out, the two sides
 * topple in over the opening after it, and the piers go last. However a stone
 * turns, no corner of it goes south of the ruin's own rubble, which lies short
 * of the water the flight is given to hold.
 *
 * The stones wear the standing arch's own materials with both faces drawn,
 * since a cut stone shows its inside. They stand ready and unseen with the
 * arch, so that their programs link long before the fall (PerspectiveView.ts
 * `precompile`), and are drawn for `END_S` seconds. Behind them the new rock is
 * drawn coming up (risingRock.ts), and the fall is over once that is whole.
 *
 * It answers one thing, the ground change every client receives, and never a
 * reload. What each stone does is a hash of its own number: nothing a match
 * does moves one. Its clock runs smoothly, since High releases the 5 Hz grid
 * for the world; reduced motion breaks nothing, and the view cuts to the ruin.
 * So does Low, by the owner's call.
 *
 * Its numbers are SPEC, accepted by the owner on 28 December 2026 on the named
 * GPU's frames: `HIGH_GRAPHICS.ARCH_FALL` in packages/shared/src/constants.ts.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  type Material,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import type { LandmarkSpec } from './environment.ts';
import type { LandmarkTemplate } from './landmarkModels.ts';
import { ROCK_WHOLE_S } from './risingRock.ts';

const SPEC = HIGH_GRAPHICS.ARCH_FALL;

/** The seconds a fall lasts: its stones are down by then, and all of its rock is up. */
export const ARCH_FALL_SECONDS = Math.max(SPEC.END_S, ROCK_WHOLE_S);

/** Attribute names a stone's vertices carry. */
export const STONE_HEART = 'aStoneHeart';
export const STONE_WAY = 'aStoneWay';
export const STONE_TURN = 'aStoneTurn';

type Corner = [number, number, number];
/** One convex piece of a triangle, and the name of the stone it is a face of. */
type Shard = readonly [face: Corner[], stone: string];

/** A stone, in the landmark's model metres: X along the span, Y up, Z toward the court. */
export interface Stone {
  heart: Corner;
  /** Each corner, from there. */
  corners: Corner[];
}

/** One material's stones: a geometry the standing part's own size, cut, and what each stone is. */
export interface StonePart {
  geometry: BufferGeometry;
  material: Material;
  stones: Stone[];
}

/** 0 to 1 for a stone and a question about it: the same on every client, and in every match. */
function stoneHash(stone: number, salt: number): number {
  let h = Math.imul((stone + 1) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
}

/** How finely two corners are told apart: 2 cm, which no gap between two solids of the file is under. */
const CORNER_PER_M = 50;

/** The part of a face on the side of a plane where `over` is not negative. */
function clip(face: readonly Corner[], over: (p: Corner) => number): Corner[] {
  const out: Corner[] = [];
  face.forEach((a, i) => {
    const b = face[(i + 1) % face.length]!;
    const [at, next] = [over(a), over(b)];
    if (at >= 0) out.push(a);
    if (at >= 0 === next >= 0) return;
    const t = at / (at - next);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  });
  return out;
}

/** Every shard cut at `cuts`, ascending, of what `along` reads off a corner: each side is another stone. */
function split(shards: readonly Shard[], cuts: readonly number[], along: (p: Corner) => number) {
  const out: Shard[] = [];
  for (const [face, stone] of shards) {
    for (let i = 0; i <= cuts.length; i++) {
      let part: Corner[] = [...face];
      if (i > 0) part = clip(part, (p) => along(p) - cuts[i - 1]!);
      if (i < cuts.length) part = clip(part, (p) => cuts[i]! - along(p));
      if (part.length > 2) out.push([part, `${stone}/${i}`]);
    }
  }
  return out;
}

/** The solid each triangle belongs to, by its first triangle: solids share no corner. */
function solidsOf(position: BufferAttribute): Int32Array {
  const parent = Int32Array.from({ length: position.count / 3 }, (_, i) => i);
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const seen = new Map<string, number>();
  for (let v = 0; v < position.count; v++) {
    const at = [position.getX(v), position.getY(v), position.getZ(v)];
    const corner = at.map((m) => Math.round(m * CORNER_PER_M)).join();
    const triangle = Math.floor(v / 3);
    const other = seen.get(corner);
    if (other === undefined) seen.set(corner, triangle);
    else parent[root(triangle)] = root(other);
  }
  return parent.map((_, i) => root(i));
}

/** Where a solid from `from` to `to` is cut into lumps of about `size`, each cut out of line with the last. */
function lumps(from: number, to: number, size: number, solid: number, salt: number): number[] {
  const count = Math.max(1, Math.round((to - from) / size));
  return Array.from({ length: count - 1 }, (_, i) => {
    const off = SPEC.BLOCK.OFF * (stoneHash(solid + i, salt) - 0.5);
    return from + ((to - from) * (i + 1 + off)) / count;
  });
}

/** A corner's bearing round the ring's middle, degrees, 90 at the crown. */
const bearing = (p: Corner): number =>
  (Math.atan2(p[1] - SPEC.RING.ABOUT_Y_M, p[0]) * 180) / Math.PI;

/**
 * One material's part of the standing arch, cut into stones: the same faces in
 * the same planes, more of them, each carrying what its source's corner did,
 * and which stone each triangle is of.
 */
function cut(source: BufferGeometry): { geometry: BufferGeometry; of: number[]; stones: Stone[] } {
  const position = source.getAttribute('position') as BufferAttribute;
  const solid = solidsOf(position);
  const corner = (v: number): Corner => [position.getX(v), position.getY(v), position.getZ(v)];
  const box = new Map<number, { lo: Corner; hi: Corner }>();
  for (let v = 0; v < position.count; v++) {
    const at = corner(v);
    const name = solid[Math.floor(v / 3)]!;
    const now = box.get(name) ?? { lo: [...at], hi: [...at] };
    for (const k of [0, 1, 2] as const) {
      now.lo[k] = Math.min(now.lo[k], at[k]);
      now.hi[k] = Math.max(now.hi[k], at[k]);
    }
    box.set(name, now);
  }
  const names = Object.keys(source.attributes);
  const laid = names.map((): number[] => []);
  const of: number[] = [];
  const ids = new Map<string, number>();
  for (let t = 0; t < position.count / 3; t++) {
    const name = solid[t]!;
    const { lo, hi } = box.get(name)!;
    let shards: Shard[] = [[[corner(t * 3), corner(t * 3 + 1), corner(t * 3 + 2)], String(name)]];
    if (hi[0] - lo[0] > SPEC.RING.SPANS_M) {
      const { EVERY_DEG, OFF_DEG, THROUGH_Z_M } = SPEC.RING;
      const count = Math.ceil(180 / EVERY_DEG) - 1;
      const at = Array.from(
        { length: count },
        (_, i) => EVERY_DEG * (i + 1) + (i % 2 === 0 ? -OFF_DEG : OFF_DEG)
      );
      shards = split(shards, at, bearing).flatMap((shard) => {
        const voussoir = Number(shard[1].split('/')[1]);
        const [north, south] = THROUGH_Z_M;
        return split([shard], [north + (south - north) * stoneHash(voussoir, 11)], (p) => p[2]);
      });
    } else if (hi[1] - lo[1] < SPEC.BLOCK.UNDER_M) {
      shards = split(shards, lumps(lo[0], hi[0], SPEC.BLOCK.ALONG_M, name, 12), (p) => p[0]);
      shards = split(shards, lumps(lo[2], hi[2], SPEC.BLOCK.DEEP_M, name, 13), (p) => p[2]);
    }
    for (const [face, stone] of shards) {
      let id = ids.get(stone);
      if (id === undefined) ids.set(stone, (id = ids.size));
      for (let i = 1; i + 1 < face.length; i++) {
        for (const [k, p] of [face[0]!, face[i]!, face[i + 1]!].entries()) {
          names.forEach((attribute, n) => {
            if (attribute === 'position') return void laid[n]!.push(...p);
            const from = source.getAttribute(attribute) as BufferAttribute;
            for (let c = 0; c < from.itemSize; c++) laid[n]!.push(from.getComponent(t * 3 + k, c));
          });
        }
        of.push(id);
      }
    }
  }
  const geometry = new BufferGeometry();
  names.forEach((attribute, n) => {
    const { itemSize } = source.getAttribute(attribute);
    geometry.setAttribute(attribute, new Float32BufferAttribute(laid[n]!, itemSize));
  });
  return { geometry, of, stones: heartsOf(geometry, of, ids.size) };
}

/** Each stone's heart, the mean of its corners, and the corners from there. */
function heartsOf(geometry: BufferGeometry, of: readonly number[], count: number): Stone[] {
  const position = geometry.getAttribute('position');
  const stones = Array.from({ length: count }, (): Stone => ({ heart: [0, 0, 0], corners: [] }));
  for (let v = 0; v < position.count; v++) {
    const { corners } = stones[of[Math.floor(v / 3)]!]!;
    corners.push([position.getX(v), position.getY(v), position.getZ(v)]);
  }
  for (const { heart, corners } of stones) {
    for (const k of [0, 1, 2] as const) {
      heart[k] = corners.reduce((sum, corner) => sum + corner[k], 0) / corners.length;
      for (const corner of corners) corner[k] -= heart[k];
    }
  }
  return stones;
}

/** How far south of its heart a stone reaches at the most, turned about an axis by any angle. */
function reachSouth(corners: readonly Corner[], axis: Corner): number {
  const long = Math.hypot(...axis);
  const south = axis[2] / long;
  return corners.reduce((most, corner) => {
    // The part of it along the axis stays, and the rest swings all the way round.
    const along = corner.reduce((sum, m, k) => sum + (m * axis[k]!) / long, 0);
    const off = Math.sqrt(Math.max(0, Math.hypot(...corner) ** 2 - along ** 2));
    return Math.max(most, along * south + off * Math.sqrt(1 - south ** 2));
  }, 0);
}

/** What a stone does: when it lets go, how far it goes east and south, what it turns about and how fast. */
export interface StoneWay {
  startS: number;
  over: [east: number, south: number];
  axis: Corner;
  spin: number;
}

/**
 * The crown drops out first, the two sides topple in over the opening after
 * it, and the piers go last, their tops before their feet. What falls from
 * high goes south, to the new wall's face, where it is seen against the rock
 * coming up; what stood low, and the ring's far half, stays nearer its place.
 * However a stone turns, no corner of it passes the ruin's own rubble.
 */
export function wayOf(stone: Stone, n: number, spec: LandmarkSpec): StoneWay {
  const [x, y, z] = stone.heart;
  const { LETS_GO_S, TURN, OVER } = SPEC;
  const chance = (salt: number): number => stoneHash(n, salt);
  const between = ([from, to]: readonly [number, number], t: number): number =>
    from + (to - from) * t;
  // How far round from the top, 0 to 1 at the level the ring is cut about.
  const round = Math.min(1, Math.abs(Math.atan2(x, y - SPEC.RING.ABOUT_Y_M)) / (Math.PI / 2));
  const pier = y <= SPEC.PIER_TOP_M;
  let startS = LETS_GO_S.LUCK * chance(1);
  if (pier) startS += between(LETS_GO_S.PIERS, 1 - y / SPEC.PIER_TOP_M);
  else if (round >= SPEC.CROWN) startS += between(LETS_GO_S.SIDES, round);
  // Forward and in for the sides, forward and out for the piers.
  const out = Math.sign(x || chance(7) - 0.5) * (pier ? -1 : 1);
  const axis: Corner = [
    between(TURN.ALONG, chance(4)),
    between(TURN.UP, chance(5)),
    TURN.OUT * out,
  ];
  const side = Math.sign(x) * (pier ? OVER.PIERS_M : -OVER.IN_M * Math.min(1, round * OVER.IN_BY));
  const face = spec.faceFootZ - OVER.SHORT_M * chance(3) - z;
  const rubble = spec.plan.ruined.z[1] - reachSouth(stone.corners, axis) - z;
  const share =
    Math.min(1, Math.max(OVER.LOW, y / OVER.HIGH_M)) * (z > OVER.NEAR_Z_M ? 1 : OVER.FAR);
  return {
    startS,
    over: [side * between(OVER.SHARE, chance(2)), Math.max(0, Math.min(face, rubble)) * share],
    axis,
    spin: between(TURN.RAD_S, chance(6)),
  };
}

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** The program's own part: what a stone's vertex reads, and how far its stone has gone. */
export const STONE_FALL_GLSL = `
attribute vec3 ${STONE_HEART};
attribute vec3 ${STONE_WAY};
attribute vec4 ${STONE_TURN};
uniform float uBreakS;
float stoneAge() {
	return max( 0.0, uBreakS - ${STONE_WAY}.x );
}
vec3 stoneTurned( vec3 v ) {
	// Slow to start, as a block does that still leans on its neighbours.
	float age = stoneAge();
	float angle = ${STONE_TURN}.w * age * ( 1.0 - exp( - ${glsl(SPEC.TURN.EASE_PER_S)} * age ) );
	vec3 axis = normalize( ${STONE_TURN}.xyz );
	return v * cos( angle ) + cross( axis, v ) * sin( angle ) + axis * ( dot( axis, v ) * ( 1.0 - cos( angle ) ) );
}
vec3 stoneAt( vec3 v ) {
	float age = stoneAge();
	// Pulled down, and held by the water to a speed of its own.
	float sunk = ${glsl(SPEC.SINK_M_S)} * age - ${glsl(SPEC.SINK_M_S ** 2 / SPEC.PULL_M_S2)} * ( 1.0 - exp( - ${glsl(SPEC.PULL_M_S2 / SPEC.SINK_M_S)} * age ) );
	float gone = 1.0 - exp( - ${glsl(SPEC.OVER.EASE_PER_S2)} * age * age );
	return ${STONE_HEART} + stoneTurned( v - ${STONE_HEART} ) + vec3( ${STONE_WAY}.y * gone, - sunk, ${STONE_WAY}.z * gone );
}`;

/** A standing part's material, for its stones: the same hooks on the same uniforms, and the fall over them. */
function loosened(worn: Material, uBreakS: { value: number }): Material {
  const material = worn.clone();
  // `clone` leaves these behind too, and the court's light on the arch is compiled in by one.
  material.defines = { ...worn.defines };
  // A cut stone shows its inside.
  material.side = DoubleSide;
  // `clone` leaves the hooks behind: the pools, the court's bounce, the beams and the veil.
  material.onBeforeCompile = (shader, renderer) => {
    worn.onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.uBreakS = uBreakS;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${STONE_FALL_GLSL}`)
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal = stoneTurned( objectNormal );'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed = stoneAt( transformed );'
      );
  };
  material.customProgramCacheKey = () => `${worn.customProgramCacheKey.call(worn)}:arch-fall-1`;
  return material;
}

/**
 * How far the ruin's last pieces are down the new wall's face at High
 * (landmarkLight.ts `installFallDrop`), 1 at rest. Under 0 none is drawn yet:
 * they are the ruin's, and the arch they are pieces of still stands.
 */
export function debrisT(s: number): number {
  const [from, to] = SPEC.DEBRIS_S;
  return s <= from ? -1 : Math.min(1, (s - from) / (to - from));
}

/** The stones of one standing landmark, and the clock of its fall. */
export class ArchFall {
  private readonly uBreakS = { value: 0 };
  private readonly broken = new Map<LandmarkTemplate, StonePart[]>();
  /** How many stones the last landmark cut comes apart into. */
  count = 0;
  private falls = false;
  private startedMs: number | null = null;

  /**
   * The stones a template's standing state comes apart into, a part a material.
   * Its lamps' glass is none: the lamps go out with the change. Cut once a
   * template, and High's is another than Low's.
   */
  of(template: LandmarkTemplate, spec: LandmarkSpec): readonly StonePart[] {
    const known = this.broken.get(template);
    if (known !== undefined) return known;
    let first = 0;
    const parts = template.states.intact.parts
      .filter(({ material }) => material.name !== 'civic_lamp')
      .map(({ geometry: source, material }): StonePart => {
        const { geometry, of, stones } = cut(source);
        const ways = stones.map((stone, id) => wayOf(stone, first + id, spec));
        const corners = of.flatMap((id) => [id, id, id]);
        const lay = (name: string, size: number, read: (id: number) => readonly number[]): void => {
          geometry.setAttribute(name, new Float32BufferAttribute(corners.flatMap(read), size));
        };
        lay(STONE_HEART, 3, (id) => stones[id]!.heart);
        lay(STONE_WAY, 3, (id) => [ways[id]!.startS, ...ways[id]!.over]);
        lay(STONE_TURN, 4, (id) => [...ways[id]!.axis, ways[id]!.spin]);
        first += stones.length;
        return { geometry, material: loosened(material, this.uBreakS), stones };
      });
    this.broken.set(template, parts);
    this.count = first;
    return parts;
  }

  /** Seconds since the ground changed, or null with no fall under way. */
  get seconds(): number | null {
    return this.falls ? this.uBreakS.value : null;
  }

  /** The ground has turned to rock under a landmark that stood: its clock starts on the next frame. */
  start(): void {
    this.falls = true;
    this.startedMs = null;
    this.uBreakS.value = 0;
  }

  /** The ruin at once: a fall that is over, or cut short. */
  stop(): void {
    this.falls = false;
    this.uBreakS.value = 0;
  }

  /** Move the clock on; `heldS` holds it, for a camera. Whether any stone is still to be seen. */
  tick(nowMs: number, heldS: number | null = null): boolean {
    if (!this.falls) return false;
    this.startedMs ??= nowMs;
    const s = heldS ?? (nowMs - this.startedMs) / 1000;
    this.uBreakS.value = s;
    // A held clock can be turned back: only the running one ends the fall.
    if (heldS === null && s >= ARCH_FALL_SECONDS) this.stop();
    return s < SPEC.END_S;
  }

  dispose(): void {
    this.stop();
    for (const parts of this.broken.values()) {
      for (const { geometry, material } of parts) {
        geometry.dispose();
        material.dispose();
      }
    }
    this.broken.clear();
  }
}
