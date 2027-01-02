/**
 * Where a structure may stand, as far as its own commander can know — docs/units.md's
 * construction rules, and a mission's own on top of them (docs/mission-standing-wave.md §8).
 *
 * Shared for `economy.ts`' reason: the server refuses a site by this and the client words it by
 * this, before the press, so neither refuses what the other would take. Until #2657 only the server
 * asked, and answered nobody: a Spire placed with no hull beside it left the hand, and nothing said
 * why (docs/ui-ux.md §7).
 *
 * **Every fact it asks for is the commander's own or the chart's.** What the server knows besides,
 * that somebody else's structure stands there, is not asked here and stays unsaid. Naming it would
 * be a fix nobody earned.
 */

import { CONSTRUCTION } from './constants.js';
import { structureStatsFor } from './structures.js';
import type { Biome, StructureKind } from './types.js';

interface Place {
  x: number;
  y: number;
}

/**
 * A mission's own rules for what is built in it, and the player's to read: the rows say the same in
 * words (docs/mission-standing-wave.md §12).
 */
export interface WorksRule {
  /** A site needs one of the commander's own hulls this near, metres. */
  hullRadiusM?: number;
  /** Where the order is for. Absent is anywhere. */
  sites?: {
    /** Each takes one structure. */
    places: readonly WorksPlace[];
    /** Said of anywhere else, and of a place that has its own already. */
    reason: string;
  };
}

/** A rectangle of the chart, metres. */
export interface WorksPlace extends Place {
  widthM: number;
  heightM: number;
  /** Only once every place listed before it has its own. */
  inTurn?: true;
}

export interface SiteAsk extends Place {
  kind: StructureKind;
  /** The chart's size, and what the ground is there. Absent is not asked. */
  chart?: { widthM: number; heightM: number; biome: Biome; admits: boolean };
  /** The commander's own hulls, and structures, one still rising among them. */
  hulls: readonly Place[];
  structures: readonly (Place & { kind: StructureKind })[];
  /** The fields not yet mined out. Absent from a client's ask, which is not told when one is. */
  nodes?: readonly Place[];
  works?: WorksRule;
}

/** Why a structure may not stand there. Worded by the client, but for a mission's own `reason`. */
export type SiteRefusal =
  /** The mission's works are for somewhere else. */
  | { why: 'order'; reason: string }
  /** No hull of the commander's is near enough to raise it. */
  | { why: 'unattended'; withinM: number }
  /** Its footprint runs off the chart. */
  | { why: 'edge' }
  /** The water there does not reach the depth a structure stands at. */
  | { why: 'ground'; depthM: number }
  /** It stands on one kind of ground alone, and this is another. */
  | { why: 'biome'; needs: Biome }
  /** Too far from everything the commander has raised. */
  | { why: 'reach'; withinM: number }
  /** In the way of one of the commander's own, or of a field. */
  | { why: 'crowded' }
  | { why: 'field' };

const far = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.y - b.y);

const within = (place: WorksPlace, at: Place): boolean =>
  at.x >= place.x &&
  at.y >= place.y &&
  at.x <= place.x + place.widthM &&
  at.y <= place.y + place.heightM;

/** The first reason a structure may not stand there, or null where its commander knows of none. */
export function siteRefusal(ask: SiteAsk): SiteRefusal | null {
  const stats = structureStatsFor(ask.kind);
  const { chart, works } = ask;
  const sites = works?.sites;
  // The mission's first, since the rest can be true of a place the order was never for.
  if (sites !== undefined) {
    const taken = sites.places.map((place) => ask.structures.some((each) => within(place, each)));
    const open = sites.places.some(
      (place, i) =>
        within(place, ask) &&
        !taken[i] &&
        (place.inTurn !== true || taken.slice(0, i).every(Boolean))
    );
    if (!open) return { why: 'order', reason: sites.reason };
  }
  const nearest = works?.hullRadiusM;
  if (nearest !== undefined && !ask.hulls.some((hull) => far(hull, ask) <= nearest)) {
    return { why: 'unattended', withinM: nearest };
  }
  if (chart !== undefined) {
    const { radiusM } = stats;
    if (
      ask.x < radiusM ||
      ask.y < radiusM ||
      ask.x > chart.widthM - radiusM ||
      ask.y > chart.heightM - radiusM
    ) {
      return { why: 'edge' };
    }
    if (!chart.admits) return { why: 'ground', depthM: CONSTRUCTION.WORKING_DEPTH_M };
    if (stats.requiresBiome !== undefined && stats.requiresBiome !== chart.biome) {
      return { why: 'biome', needs: stats.requiresBiome };
    }
  }
  if (!ask.structures.some((each) => far(each, ask) <= CONSTRUCTION.BUILD_RADIUS_M)) {
    return { why: 'reach', withinM: CONSTRUCTION.BUILD_RADIUS_M };
  }
  const clear = stats.radiusM + CONSTRUCTION.CLEARANCE_M;
  if (ask.structures.some((e) => far(e, ask) < clear + structureStatsFor(e.kind).radiusM)) {
    return { why: 'crowded' };
  }
  return ask.nodes?.some((node) => far(node, ask) < clear) ? { why: 'field' } : null;
}
