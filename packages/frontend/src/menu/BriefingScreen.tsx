/**
 * The briefing — docs/ui-ux.md §14, docs/mission-sorrowgate.md §12.
 *
 * Its own screen rather than an overlay on the match, and that is not a layout
 * preference. `GameCanvas` opens an AudioContext the moment it mounts, and a
 * browser caps how many a page may hold open; a briefing drawn over a live
 * canvas would mean the device handle was already taken while the player was
 * still reading. The shell mounts one screen at a time, so this one has to be
 * finished with before the next one exists.
 *
 * Every word of the mission's is authored. The premise, the orders and the
 * paragraphs come from the mission header in `@echoes/shared` — the same
 * compiled-in public catalogue the setup screen reads its maps from — and this
 * component adds no prose of its own to the court's register. Its own words
 * are shell labels, never the register's.
 */

import type { CSSProperties } from 'react';
import {
  Faction,
  missionBriefing,
  missionHeaderById,
  registerName,
  registerOf,
  spentGloss,
  type MissionVoice,
} from '@echoes/shared';
import { FACTION_PALETTE } from '../game/palette.ts';
import { FactionGlyph } from './FactionGlyph.tsx';
import { orderWords } from '../game/objectiveWords.ts';
import { MenuPanel } from './MenuPanel.tsx';

export interface BriefingScreenProps {
  missionId: string;
  /**
   * The scenes this player has already witnessed — docs/campaign.md §1.
   *
   * Passed in rather than read from the store inside this component, for the
   * reason the campaign board's `hasPlayed` is passed in: what a screen reads
   * of the player's history should be visible from the shell that mounts it.
   * An empty set is the honest default and the only one a caller with no
   * record can give, and it selects the authored briefing.
   */
  seenScenes: ReadonlySet<string>;
  /**
   * The hulls this campaign has lost, as the join will present them to the
   * room (`GameCanvas`) — so the orders here are the ones the panel opens
   * with, and a loss is read before the descent (docs/ui-ux.md §14).
   */
  spent: ReadonlySet<string>;
  /** Commit: join the room and play it. */
  onDescend(): void;
  onBack(): void;
}

/** The length band, as the two minute figures a player reads it as. */
function minutes([lowS, highS]: readonly [number, number]): string {
  return `${Math.round(lowS / 60)}–${Math.round(highS / 60)} min`;
}

/**
 * The navy a register belongs to, for its ink and glyph — §12.5's licensed
 * dress on a screen that is not the instrument. The court has none: it is the
 * one voice in the Rift that is not heard through water, and it takes chrome.
 */
function navyOf(voice: MissionVoice): Faction | null {
  switch (voice) {
    case 'concern':
      return Faction.Bathyarch;
    case 'plateaus':
      return Faction.Pelagia;
    case 'cohorts':
      return Faction.Directorate;
    case 'order':
      return Faction.Hadron;
    case 'court':
      return null;
  }
}

const hex = (value: number): string => `#${value.toString(16).padStart(6, '0')}`;

export function BriefingScreen({
  missionId,
  seenScenes,
  spent,
  onDescend,
  onBack,
}: BriefingScreenProps) {
  const mission = missionHeaderById(missionId);

  // A mission id that resolves to nothing is a broken link, not a mission with
  // no briefing: say so and offer the way back, rather than joining a room for
  // something that does not exist.
  if (mission === undefined) {
    return (
      <div className="menu-screen" role="dialog" aria-label="Briefing">
        <MenuPanel>
          <header className="menu-head">
            <h2>No such mission</h2>
            <p className="menu-subtitle">No mission answers to “{missionId}”.</p>
          </header>
          <footer className="menu-foot">
            <button type="button" className="menu-back" onClick={onBack} autoFocus>
              Back
            </button>
          </footer>
        </MenuPanel>
      </div>
    );
  }

  // The variant, if this player has already seen the scene one is written for
  // (docs/campaign.md §1). The screen does not say which it is showing and
  // there is no marking on it: a briefing the player has earned a different
  // reading of should read as the briefing, not as an unlockable.
  const briefing = missionBriefing(mission, seenScenes);

  // Who is speaking, and in which register — docs/ui-ux.md §14, "Who is
  // speaking". On the header, so a player is told whose voice this is before
  // the first paragraph; the same attribution for a variant, because the
  // reader does not change with what the player has already seen.
  const voice = registerOf(mission.speaker);
  const navy = navyOf(voice);

  return (
    <div className="menu-screen" role="dialog" aria-label="Briefing">
      <MenuPanel>
        <header className="menu-head">
          <h2>{mission.name}</h2>
          <p className="menu-subtitle">{mission.premise}</p>
          <p className="briefing-meta">
            mission {mission.ordinal} · {minutes(mission.lengthBandS)}
          </p>
        </header>

        <section className="briefing" aria-label="Briefing">
          {mission.orders !== null && mission.orders.length > 0 && (
            // The orders — docs/ui-ux.md §14, "The orders". First, so a
            // stranger is told what to do before the reading starts, and inside
            // the text box rather than beside it so the screen around it still
            // never scrolls. The rows the panel opens with and no others: a
            // later row listed here would be the mission's next beat, read
            // before the drop. The same list whichever variant is read.
            <section className="briefing-orders" aria-label="Orders">
              <h3 className="briefing-title">Orders</h3>
              <ol className="briefing-order-list">
                {mission.orders.map((order, index) => {
                  // The row's weight, and its form where it is no order at
                  // all, in the panel's own words: a gloss alone cannot say
                  // whether a row decides the result (§10.5).
                  const words = orderWords(order);
                  return (
                    // Authored order, and two rows may share a sentence in
                    // principle, so the index is the key.
                    <li className="briefing-order" key={index}>
                      <span className="briefing-order-gloss">
                        {spentGloss(order.spentGlosses, spent) ?? order.gloss}
                      </span>
                      {words.map((word) => (
                        <span key={word} className={`objectives-weight ${word}`}>
                          {' '}
                          {word}
                        </span>
                      ))}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          <header
            className="briefing-speaker"
            style={
              (navy === null
                ? {}
                : { '--faction': hex(FACTION_PALETTE[navy].glow) }) as CSSProperties
            }
          >
            <span className="briefing-register">
              {navy !== null && <FactionGlyph faction={navy} size={16} />}
              {registerName(voice)}
            </span>
            <span className="briefing-speaker-line">{mission.spokenBy}</span>
          </header>
          {briefing === null ? (
            // A withheld briefing is a per-mission decision, not an omission —
            // for a mission that is only winnable as an evacuation, the
            // briefing can itself be the leak. The room reads it on arrival.
            <p className="briefing-withheld">This briefing is read on arrival.</p>
          ) : (
            briefing.map((paragraph, index) => (
              // Paragraph order is the authored order and paragraphs are not
              // otherwise identified, so the index is genuinely the key here.
              <p className="briefing-line" key={index}>
                {paragraph}
              </p>
            ))
          )}
        </section>

        <footer className="menu-foot">
          <button type="button" className="menu-commit" onClick={onDescend} autoFocus>
            Descend
          </button>
          <button type="button" className="menu-back" onClick={onBack}>
            Back
          </button>
        </footer>
      </MenuPanel>
    </div>
  );
}
