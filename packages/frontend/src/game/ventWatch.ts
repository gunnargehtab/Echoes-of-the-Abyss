/**
 * What the vents have to do with the player — docs/audio-direction.md §4, "An eruption".
 *
 * A vent goes off every minute and a half on a map that has one, and most of them are
 * nobody's business. Two are the player's: the one a hull of theirs stands over, and
 * the one that goes off where they are looking. This reads both off a snapshot, and
 * says what the log owes them. It keeps no clock: the phase and how far through it a
 * vent is are the server's, and a Knight is told of the warning six seconds before
 * anyone else (docs/hazards.md §1).
 *
 * Eruptions only. A storm, a current and a kelp bed are conditions to route round, and
 * an eruption is an event to be fled.
 *
 * Hulls only, and neither a building nor a deck's craft. What is said is *move it*,
 * which is not a thing that can be done with either, and a Vent Tap stands on a vent
 * for the whole of a match.
 */

import { HazardPhase, statsFor, type HazardState, type OwnUnit } from '@echoes/shared';

/** The vent under a hull of the player's: the one with most to answer for, of several. */
export interface VentUnder {
  phase: HazardPhase.Warning | HazardPhase.Active | HazardPhase.Decay;
  /** 0-1 through that phase. */
  progress: number;
  x: number;
  y: number;
  /** Whether this is the first the player hears of it — a row is written with it. */
  news: boolean;
}

/** A vent going off on this snapshot. */
export interface VentBurst {
  x: number;
  y: number;
  /** Whether a hull of the player's was over it. */
  caught: boolean;
}

/** One line for the log: the vent, the hulls it is about, and what is said of them. */
export interface VentRow {
  x: number;
  y: number;
  hulls: OwnUnit[];
  what: string;
}

export interface VentReport {
  under?: VentUnder;
  bursts: VentBurst[];
  rows: VentRow[];
}

interface Watched {
  phase: HazardPhase;
  /** Hulls the player has been told of since the vent last slept: over it, and caught in it. */
  warned: Set<number>;
  caught: Set<number>;
  occupied: boolean;
}

/** Which of two vents under two hulls is the one to be heard: going off, then going off soonest. */
function urgency({ phase, remainingS }: HazardState): number {
  if (phase === HazardPhase.Active) return Infinity;
  return phase === HazardPhase.Warning ? 1000 - remainingS : 0;
}

export class VentWatch {
  private readonly vents = new Map<number, Watched>();

  /** Read one snapshot. */
  read(hazards: readonly HazardState[], units: readonly OwnUnit[]): VentReport {
    const report: VentReport = { bursts: [], rows: [] };
    let loudest = -1;
    for (const vent of hazards) {
      if (vent.kind !== 'geothermal-eruption') continue;
      const { id, phase, x, y } = vent;
      const before = this.vents.get(id);
      const watched = before ?? { phase, warned: new Set(), caught: new Set(), occupied: false };
      this.vents.set(id, watched);
      const goesOff =
        before !== undefined && before.phase !== phase && phase === HazardPhase.Active;
      watched.phase = phase;
      if (phase === HazardPhase.Dormant) {
        watched.warned.clear();
        watched.caught.clear();
        watched.occupied = false;
        continue;
      }

      const over = units.filter(
        (unit) =>
          unit.aboard === undefined &&
          statsFor(unit.kind).launchedFrom === undefined &&
          Math.hypot(unit.x - x, unit.y - y) <= vent.radiusM
      );
      if (goesOff) report.bursts.push({ x, y, caught: over.length > 0 });

      // A row where the ring goes from empty to occupied, and again where it goes off
      // under somebody. A fleet sailing through is one thing that happened, and a hull
      // weaving on the rim is the same hull.
      const told = phase === HazardPhase.Warning ? watched.warned : watched.caught;
      const news =
        (goesOff || !watched.occupied) && over.length > 0 && over.some(({ id }) => !told.has(id));
      if (news) {
        report.rows.push({
          x,
          y,
          hulls: over,
          what:
            phase === HazardPhase.Warning
              ? `over a waking vent — ${Math.max(1, Math.round(vent.remainingS))} s to clear`
              : 'caught in an eruption',
        });
      }
      for (const { id: hull } of over) told.add(hull);
      watched.occupied = over.length > 0;

      if (over.length > 0 && urgency(vent) > loudest) {
        loudest = urgency(vent);
        // The burst is the news of a vent that goes off under a hull already warned.
        report.under = { phase, progress: vent.progress, x, y, news: news && !goesOff };
      }
    }
    return report;
  }

  reset(): void {
    this.vents.clear();
  }
}
