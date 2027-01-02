/**
 * The mission result — docs/mission-sorrowgate.md §8, docs/campaign.md §2.
 *
 * A sibling of `MatchResult` rather than a mode of it, because it reports a
 * different kind of thing. A match resolves a winner; a mission concludes. No
 * `winnerSlot` is consulted anywhere on this path — nobody was beaten — and
 * the outcome is the mission's own reading of what happened.
 *
 * **Partial is a result, not a failure.** The doc is explicit: a mission that
 * ends with some of it done ends, is read out, and does not ask to be
 * replayed. So the heading for it says *partial* in so many words (#1883), or
 * that ending's own name where the mission has given it one (#2577), and is
 * drawn in the colour that tells rather than the colour that warns. Calling
 * it a loss on screen would be the UI overruling the fiction about the one
 * thing the fiction is for. The heading is the outcome's only line: the canvas
 * writes a match's verdict and never a mission's (docs/ui-ux.md §12.5).
 *
 * `MatchResult`'s rule carries over unchanged: what the player knew, never
 * what was true. The objectives listed below are the ones they were shown
 * while playing, frozen at the close — not a reveal of the water, not a tally
 * of the other five parties, and not a score.
 */

import { useEffect, useRef } from 'react';
import { MissionOutcome, missionHeaderById, type MissionResultPayload } from '@echoes/shared';
import { GlassBacking } from './GlassBacking.tsx';
import { progressWords, statusClass, statusWord } from './objectiveWords.ts';

/**
 * Chrome, not register. The authored words are the epilogue; this line only
 * names which of the three readings the player got, so a mission's own voice
 * is never competing with a heading written by the client. One mission writes
 * its own: no order completes Tolerance, so its partial result is the best it
 * has, and is headed by that ending's name (`partialHeading`, #2577).
 */
const OUTCOME_HEADING: Record<MissionOutcome, string> = {
  [MissionOutcome.Complete]: 'Mission complete',
  [MissionOutcome.Partial]: 'Partial result',
  [MissionOutcome.Lost]: 'Mission lost',
};

const OUTCOME_CLASS: Record<MissionOutcome, string> = {
  [MissionOutcome.Complete]: 'mission-result-complete',
  [MissionOutcome.Partial]: 'mission-result-partial',
  [MissionOutcome.Lost]: 'mission-result-lost',
};

export interface MissionResultProps {
  result: MissionResultPayload;
  /** Whether this seat has already asked for another run. */
  ready: boolean;
  onAgain(ready: boolean): void;
  /** Leave the room for the shell. Abandons the seat — another run needs it. */
  onExitToMenu(): void;
  /**
   * Leave the room for the record — docs/ui-ux.md §14, "The record". The
   * same leaving as "Return to port" with a different screen at the end of
   * it: the record is what sits between two missions, and this is between.
   */
  onRecord(): void;
}

export function MissionResult({
  result,
  ready,
  onAgain,
  onExitToMenu,
  onRecord,
}: MissionResultProps) {
  const report = useRef<HTMLDivElement>(null);
  const named =
    result.outcome === MissionOutcome.Partial
      ? missionHeaderById(result.missionId)?.partialHeading
      : undefined;
  // Start at the verdict, not a live log row or a button Enter could restart.
  useEffect(() => {
    report.current?.focus();
  }, []);
  return (
    <div className="mission-result" role="dialog" aria-label="Mission result">
      <div className="mission-result-card">
        <GlassBacking dialog />
        <div
          className="mission-result-panel"
          ref={report}
          tabIndex={0}
          role="region"
          aria-label="Mission report"
        >
          <h2 className={OUTCOME_CLASS[result.outcome]}>
            {named ?? OUTCOME_HEADING[result.outcome]}
          </h2>
          {/* The authored reading, verbatim. It is the whole report. */}
          <p className="mission-result-line">{result.epilogue}</p>

          <ul className="mission-result-objectives">
            {result.objectives.map((objective) => {
              const progress = progressWords(objective);
              const lost = result.outcome === MissionOutcome.Lost;
              return (
                <li
                  key={objective.id}
                  className={`mission-result-objective ${statusClass(objective, true, lost)}`}
                >
                  <span className="mission-result-status">{statusWord(objective, true, lost)}</span>
                  <span className="mission-result-text">{objective.text}</span>
                  {progress !== undefined && (
                    <span className="mission-result-progress">{progress}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mission-result-actions">
          <button type="button" className="mission-result-again" onClick={() => onAgain(!ready)}>
            {ready ? 'Waiting…' : 'Again'}
          </button>
          <button type="button" className="mission-result-exit" onClick={onRecord}>
            The record
          </button>
          <button type="button" className="mission-result-exit" onClick={onExitToMenu}>
            Return to port
          </button>
        </div>
        <p className="mission-result-hint">Again restarts this mission from the beginning.</p>
      </div>
    </div>
  );
}
