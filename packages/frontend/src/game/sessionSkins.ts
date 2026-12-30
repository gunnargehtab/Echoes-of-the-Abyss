/**
 * What a placed session's ground is drawn from, baked before its room is
 * joined (docs/world-map.md §7.6 step 2, #2402).
 *
 * A join shades two skins, the mission's and its ring's, about a second of
 * work between them, and shaded on the frame the ground arrives they hold the
 * page for all of it. Both are public ground on the session's own terms, so
 * the board can shade them while the briefing is read and the travel runs: a
 * few cells at a time, at the quality the session will draw at.
 *
 * Only the pixels are made here. The view stands them (`PerspectiveView.
 * prepareGround`, `setTerrain`), and bakes for itself whatever ground they
 * turn out not to be: a map its mission opened on another state of, or a
 * quality changed or refused since.
 */

import { detailGround, type WorldRegion } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { DETAIL_SLICE_CELLS } from './detailResidency.ts';
import { stoneSeats } from './environment.ts';
import { LIT_APRON_PX_PER_CELL, shadeLitApron } from './litApron.ts';
import { litGroundSurface, type LitGroundSurface, litSurface } from './litGround.ts';
import {
  bakeSeabedInSlices,
  ERODED_MAPS,
  seabedRange,
  seabedSeed,
  shadeInSlices,
} from './seabed.ts';
import { duneSource, SEABED_DETAIL_ON } from './seabedDetail.ts';
import type { WorldLook } from './tutorialLook.ts';
import { apronFrame, missionCells } from './worldBorder.ts';

/**
 * TUNABLE — how much of the last frame a slice may take when frames are slow:
 * a quarter of it, where that is more than `SLICED_BAKE_BUDGET_MS`. A launch
 * waits for these skins, and at 8 ms a frame a machine drawing two frames a
 * second would wait a minute for a second's work.
 */
export const SKIN_FRAME_SHARE = 0.25;

/** What a session is drawn on: its region, its mission's look, and the quality. */
export interface SkinTerms {
  region: WorldRegion;
  look: WorldLook;
  high: boolean;
}

export interface SessionSkins {
  terms: SkinTerms;
  /** The padded ground they were baked for, and the seed: a ground that differs bakes its own. */
  padded: TerrainPayload;
  seed: number;
  /** The mission's own skin, and at High the lit ground baked beside it. */
  canvas: HTMLCanvasElement;
  lit: LitGroundSurface | null;
  /** The ring's: a skin at Low, a lit ground at High. */
  ring: HTMLCanvasElement | LitGroundSurface;
}

/** Whether two sessions are drawn on the same terms. */
export function sameTerms(a: SkinTerms, b: SkinTerms): boolean {
  return a.region.id === b.region.id && a.look === b.look && a.high === b.high;
}

/**
 * Bake both skins, yielding between slices. Undefined for a region with no
 * authored ground, and for a map High draws on worn ground (`ERODED_MAPS`):
 * none of those is placed, and its bake reads the view's drawn floor. Throws
 * the signal's reason once it aborts, and holds nothing then.
 */
export async function bakeSessionSkins(
  terms: SkinTerms,
  anisotropy: number,
  yieldTask: () => Promise<void>,
  signal: AbortSignal
): Promise<SessionSkins | undefined> {
  const { region, look, high } = terms;
  // Off the frame that asked: a click on a slot opens its briefing first.
  await yieldTask();
  signal.throwIfAborted();
  const ground = ERODED_MAPS.has(region.mapId) ? undefined : detailGround(region);
  if (ground === undefined) return undefined;
  const padded: TerrainPayload = {
    cols: ground.cols,
    rows: ground.rows,
    cellM: ground.cellM,
    biomes: Array.from(ground.biomes),
    floor: Array.from(ground.floor),
    ceiling: Array.from(ground.ceiling),
  };
  const mission = missionCells(padded, apronFrame(region, padded.cellM).pads);
  const seed = seabedSeed(mission);
  const range = seabedRange(mission);
  // The seats the view finds for the same ground (`PerspectiveView.rebuildTerrain`).
  const stones =
    SEABED_DETAIL_ON && look === 'standard'
      ? stoneSeats(mission, duneSource(region.mapId, mission))
      : [];
  const pace = { signal, frameShare: SKIN_FRAME_SHARE };
  const lit = high ? litGroundSurface(mission, anisotropy) : null;
  const canvas = await bakeSeabedInSlices(
    mission,
    seed,
    range,
    lit === null ? {} : { lit: lit.bake },
    DETAIL_SLICE_CELLS,
    yieldTask,
    { ...pace, stones }
  );
  const skins = { terms, padded, seed, canvas, lit };
  if (!high) {
    const ring = await bakeSeabedInSlices(
      padded,
      seed,
      range,
      {},
      DETAIL_SLICE_CELLS,
      yieldTask,
      pace
    );
    return { ...skins, ring };
  }
  const ring = litSurface(
    padded.cols * LIT_APRON_PX_PER_CELL,
    padded.rows * LIT_APRON_PX_PER_CELL,
    anisotropy
  );
  await shadeInSlices(
    padded,
    DETAIL_SLICE_CELLS,
    yieldTask,
    (rect) => shadeLitApron(ring.bake, padded, seed, range, rect),
    pace
  );
  return { ...skins, ring };
}

/** Let go of skins no ground took. */
export function disposeSkins({ lit, ring }: SessionSkins): void {
  for (const surface of [lit, ring]) {
    if (surface === null || !('bake' in surface)) continue;
    surface.albedo.dispose();
    surface.relief.dispose();
  }
}
