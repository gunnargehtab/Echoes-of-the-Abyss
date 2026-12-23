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
 * Eruptions, and no other hazard yet (§4). A storm takes hull too, and warns the eye
 * alone (#2262).
 *
 * Hulls only, and neither a building nor a deck's craft. What is said is *move it*,
 * which is not a thing that can be done with either.
 */

import { HazardPhase, statsFor, type HazardState, type OwnUnit } from '@echoes/shared';

/** The vent under a hull of the player's: the one with most to answer for, of several. */
export interface VentUnder {
  phase: HazardPhase.Warning | HazardPhase.Active | HazardPhase.Decay;
  /** 0-1 through that phase. */
  progress: number;
  x: number;
  y: number;
  /** Whether there is a hull there no row had named — one is written with it. */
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
  remainingS: number;
  /** Hulls a row has named since the vent last slept: over it, and caught in it. */
  warned: Set<number>;
  caught: Set<number>;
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
      const { id, phase, remainingS, x, y } = vent;
      const before = this.vents.get(id);
      const watched = before ?? { phase, remainingS, warned: new Set(), caught: new Set() };
      this.vents.set(id, watched);
      const goesOff =
        before !== undefined && before.phase !== phase && phase === HazardPhase.Active;
      // It has slept, whether or not a snapshot ever said so: a signal can be lost for all
      // of the fifty-five seconds that takes, and is back in the next one with the last
      // one's names. A vent only ever goes forward, so one that has gone back is another.
      const slept =
        phase === HazardPhase.Dormant ||
        phase < watched.phase ||
        (phase === watched.phase && remainingS > watched.remainingS);
      watched.phase = phase;
      watched.remainingS = remainingS;
      if (slept) {
        watched.warned.clear();
        watched.caught.clear();
      }
      if (phase === HazardPhase.Dormant) continue;

      const over = units.filter(
        (unit) =>
          unit.aboard === undefined &&
          statsFor(unit.kind).launchedFrom === undefined &&
          Math.hypot(unit.x - x, unit.y - y) <= vent.radiusM
      );
      if (goesOff) report.bursts.push({ x, y, caught: over.length > 0 });

      // A row where nobody in the ring has been named, and again where it goes off under
      // somebody. So a fleet sailing in is one row, and a hull weaving on the rim is the
      // same hull. One that joins another already named waits until it is the one left:
      // the player who moved the first has done all they were asked to.
      const told = phase === HazardPhase.Warning ? watched.warned : watched.caught;
      const unnamed = over.filter((unit) => !told.has(unit.id));
      const news = unnamed.length > 0 && (goesOff || unnamed.length === over.length);
      if (news) {
        for (const unit of over) told.add(unit.id);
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
