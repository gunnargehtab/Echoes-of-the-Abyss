/**
 * What the vents and the storms have to do with the player — docs/audio-direction.md §4,
 * "An eruption" and "A storm".
 *
 * A vent goes off every minute and a half on a map that has one, and most of them are
 * nobody's business. Two are the player's: the one a hull of theirs stands over, and
 * the one that goes off where they are looking. This reads both off a snapshot, and
 * says what the log owes them. It keeps no clock: the phase and how far through it a
 * vent is are the server's, and a Knight is told of the warning six seconds before
 * anyone else (docs/hazards.md §1).
 *
 * A storm is read the same way and answered apart (#2262). It has no burst: it sets in,
 * and stands for thirty seconds and eight more. So what is said of it is how long it
 * lasts, and nothing is said of one with nobody in it. No other hazard takes hull (§4).
 *
 * Hulls only, and neither a building nor a deck's craft. What is said is *move it*,
 * which is not a thing that can be done with either.
 */

import {
  HAZARDS,
  HazardPhase,
  SIM,
  statsFor,
  type HazardState,
  type OwnUnit,
} from '@echoes/shared';
import { STIR_NEWS_S } from '../audio/eruption.ts';

/** The vent or the storm on a hull of the player's: the one to be heard, of several. */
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

/** One line for the log: the vent or storm, the hulls it is about, and what is said of them. */
export interface VentRow {
  x: number;
  y: number;
  hulls: OwnUnit[];
  what: string;
}

export interface VentReport {
  under?: VentUnder;
  /** The storm on a hull of the player's. */
  storm?: VentUnder;
  bursts: VentBurst[];
  rows: VentRow[];
}

interface Watched {
  phase: HazardPhase;
  remainingS: number;
  /** Hulls a row has named since the vent last slept: over it, and caught in it. */
  warned: Set<number>;
  caught: Set<number>;
  /** The reading that last had news of it, plus a vent's `first`. The latest is heard. */
  saidOn: number;
}

/**
 * Which of two vents told of on one reading is heard, as a part of a reading: one already
 * going off, then the one going off soonest. Less than one, so later news is always later,
 * and kept with the reading, so the choice holds for as long as there is no more of it.
 */
function first({ phase, remainingS }: HazardState): number {
  if (phase === HazardPhase.Active) return 0.9;
  return phase === HazardPhase.Warning ? 1 / (2 + remainingS) : 0.01;
}

/** What a row says of a hull in the ring: the seconds it has, or what it is in. */
function said({ kind, phase, remainingS }: HazardState): string {
  const seconds = (s: number): number => Math.max(1, Math.round(s));
  const storm = kind === 'resonance-storm';
  if (phase === HazardPhase.Warning) {
    return `${storm ? 'in a gathering storm' : 'over a waking vent'} — ${seconds(remainingS)} s to clear`;
  }
  if (!storm) return 'caught in an eruption';
  // To the end of what it does and not of the phase: it takes hull as it subsides too.
  const after = phase === HazardPhase.Active ? HAZARDS.STORM.DECAY_S : 0;
  return `caught in a storm — it lasts ${seconds(remainingS + after)} s`;
}

export class VentWatch {
  private readonly vents = new Map<number, Watched>();
  private readings = 0;

  /** Read one snapshot. */
  read(hazards: readonly HazardState[], units: readonly OwnUnit[]): VentReport {
    const report: VentReport = { bursts: [], rows: [] };
    let ventSaid = -Infinity;
    let stormSaid = -1;
    this.readings++;
    for (const vent of hazards) {
      const storm = vent.kind === 'resonance-storm';
      if (!storm && vent.kind !== 'geothermal-eruption') continue;
      const { id, phase, remainingS, x, y } = vent;
      const before = this.vents.get(id);
      const watched = before ?? {
        phase,
        remainingS,
        warned: new Set(),
        caught: new Set(),
        saidOn: 0,
      };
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
      if (goesOff && !storm) report.bursts.push({ x, y, caught: over.length > 0 });

      // A row where nobody in the ring has been named, and again where it goes off under
      // somebody. So a fleet sailing in is one row, and a hull weaving on the rim is the
      // same hull. One that joins another already named waits until it is the one left:
      // the player who moved the first has done all they were asked to.
      const told = phase === HazardPhase.Warning ? watched.warned : watched.caught;
      const unnamed = over.filter((unit) => !told.has(unit.id));
      const news = unnamed.length > 0 && (goesOff || unnamed.length === over.length);
      if (news) {
        for (const unit of over) told.add(unit.id);
        // A vent that goes off has its burst, so the breath is for another told of with it.
        watched.saidOn = this.readings + (storm || goesOff ? 0 : first(vent));
        report.rows.push({ x, y, hulls: over, what: said(vent) });
      }

      if (over.length === 0) continue;
      const under = { phase, progress: vent.progress, x, y, news };
      // The one last said, so that every row has its breath. Half a minute of a storm would
      // hide another's whole warning, and a hull may sail over the later of two vents.
      if (storm) {
        if (watched.saidOn <= stormSaid) continue;
        stormSaid = watched.saidOn;
        report.storm = under;
        continue;
      }
      // But one subsiding comes after any that is not, once its breath is over: the stir goes
      // to nothing with it, and that is the all-clear, which the other has not given.
      const sinceS = (this.readings - Math.floor(watched.saidOn)) / SIM.ECHO_HZ;
      const spent = phase === HazardPhase.Decay && sinceS >= STIR_NEWS_S;
      const turn = spent ? watched.saidOn - this.readings : watched.saidOn;
      if (turn <= ventSaid) continue;
      ventSaid = turn;
      // The burst is the news of a vent that goes off. A storm has none, and breathes.
      report.under = { ...under, news: news && !goesOff };
    }
    return report;
  }

  reset(): void {
    this.vents.clear();
  }
}
