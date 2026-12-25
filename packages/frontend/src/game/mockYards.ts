/**
 * MOCK-UP for #2258, never merged: a navy's yards in their ships' finish, swapped in a running match.
 *
 * `window.__mockLook(look)` stands a look up and drops every built template, so the next frames draw
 * it. `{}` is today's. `MOCK.models` are the yards `tools/hull-models/mock-yards.mjs` wrote.
 */
import type { MeshStandardMaterial } from 'three';
import { Faction } from '@echoes/shared';
import type { NavySurface } from './navySurface.ts';
import type { NavyEdge } from './navySurfaces.generated.ts';

export interface MockLook {
  /** Names the look in the caches. */
  id?: string;
  /** Whether the yards wear the ships' finish, from /mock/models/, or from the folder named. */
  finish?: boolean;
  models?: string;
  /** The relief's size on a yard, as a multiple of a ship's: 0 is none. */
  relief?: number;
  /** The same for the Knights' ground edge. Falls back to `relief`. */
  edges?: number;
  /** What a yard's cladding is drawn at, as a multiple of a ship's. */
  lift?: number;
  /** The same for a ship's, to find its pixels by. */
  ships?: number;
}
export const MOCK: { look: MockLook; version: number } = { look: {}, version: 0 };

if (typeof window !== 'undefined')
  (window as unknown as { __mockLook: (look: MockLook) => void }).__mockLook = (look) => {
    MOCK.look = look;
    MOCK.version++;
  };

/** What a cache key carries for the look standing, so that no template outlives its look. */
export const mockKey = (): string => `:mock-${MOCK.look.id ?? 'today'}-${MOCK.version}`;

/** The yard's file in the look standing, or null where it is the committed one. */
export const mockModel = (slug: string, structure: boolean): string | null =>
  structure && MOCK.look.finish === true && /-(directorate|hadron)$/.test(slug)
    ? `/mock/${MOCK.look.models ?? 'models'}/${slug}.glb`
    : null;

/** The surface a yard wears: a ship's, laid larger or left off. */
export function mockSurface(surface: NavySurface | null, structure: boolean): NavySurface | null {
  if (surface === null || !structure || MOCK.look.finish !== true) return surface;
  const by = MOCK.look.relief ?? 1;
  if (by === 0) return null;
  return { ...surface, scale: { ...surface.scale, tileM: surface.scale.tileM * by } };
}

export function mockEdge(edge: NavyEdge | null, structure: boolean): NavyEdge | null {
  if (edge === null || !structure || MOCK.look.finish !== true) return edge;
  const by = MOCK.look.edges ?? MOCK.look.relief ?? 1;
  return by === 0 ? null : { ...edge, halfM: edge.halfM * by };
}

/** The register a yard stands at, and #2329's duller glass on every Directorate lamp, today's too. */
export function mockCoat(
  material: MeshStandardMaterial,
  faction: Faction,
  structure: boolean
): void {
  const lamp = material.emissive.getHex() !== 0;
  if (lamp && faction === Faction.Directorate) material.roughness = 0.9;
  if (!lamp) material.color.multiplyScalar((structure ? MOCK.look.lift : MOCK.look.ships) ?? 1);
}
