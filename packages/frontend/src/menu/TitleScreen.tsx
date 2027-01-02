/**
 * The title screen — docs/ui-ux.md §14, "The listening room".
 *
 * A strip of the port's glass with a readable statement of what the port's
 * state actually is, the logo lockup, and a pane with the doors in it. What
 * runs behind them is the shell's hydrophone on an empty channel
 * (`Hydrophone.tsx`), which is decoration; this screen only tells it which
 * entry the player's hand is on.
 *
 * Two rules from §14 still shape the list itself: a disabled entry is visible
 * with the reason attached (Multiplayer is one on a page with no server, and
 * nothing is anywhere else), and a held seat is offered back first, autofocused,
 * because the commonest reason to be here with a live seat is a reload mid-match.
 */

import type { MutableRefObject } from 'react';
import { hasStoredSession } from '../net/GameClient.ts';
import { soloPage } from '../net/soloPage.ts';
import { GlassBacking } from '../game/GlassBacking.tsx';
import { MenuPanel } from './MenuPanel.tsx';
import { MouthMark } from './MouthMark.tsx';
import { BINS } from './waterfall.ts';

export interface TitleScreenProps {
  onResume(): void;
  onSolo(): void;
  onMultiplayer(): void;
  /** The campaign board. Live now that there is a board to open. */
  onCampaign(): void;
  /** The prologue. Live now that a mission runtime exists to run it. */
  onTutorial(): void;
  onSettings(): void;
  onCredits(): void;
  /**
   * The bin of the shell's fall an entry marks while the pointer or the focus
   * is on it. A ref rather than a callback into state: hovering an entry must
   * not re-render the shell. Absent where nothing is falling behind the screen.
   */
  mark?: MutableRefObject<number | null>;
}

interface Entry {
  id: string;
  label: string;
  note?: string;
  open(): void;
  /** A held seat asks, so it takes the ink that asks. */
  resume?: boolean;
  /** Not open on this page. The note then says why (§14). */
  closed?: boolean;
}

/**
 * Where an entry drops its mark on the fall.
 *
 * Spread across the array rather than crowded, and bounded by construction:
 * seven entries land a tenth to nine tenths of the way across. The mark is not
 * a bearing and does not claim to be one — §14 is explicit that it is your hand
 * on the console.
 */
function markFor(index: number): number {
  return Math.round(BINS * (0.1 + index * 0.133));
}

/**
 * Campaign is open, and so is every other entry on a page with a server.
 *
 * Campaign was the last one, and dimming it was always a statement about the
 * build rather than about the game: it waited first on a mission runtime and
 * then on the missions themselves. Neither is what a board waits on. The board
 * exists, it renders twenty-nine slots, and the twenty-eight that do not open
 * say so on their own faces (docs/ui-ux.md §14) — which is the same rule
 * "visible, with the reason attached" was always making, moved one screen in to
 * where the reasons are specific. The line below is docs/campaign.md's own
 * subtitle rather than a promise about what is finished.
 */
const CAMPAIGN_ENTRY = { label: 'Campaign', note: 'Four wars, one question' };

export function TitleScreen({
  onResume,
  onSolo,
  onMultiplayer,
  onCampaign,
  onTutorial,
  onSettings,
  onCredits,
  mark,
}: TitleScreenProps) {
  const held = hasStoredSession();
  const point = (bin: number | null) => {
    if (mark !== undefined) mark.current = bin;
  };

  const entries: Entry[] = [
    ...(held
      ? [
          {
            id: 'resume',
            label: 'Resume match',
            note: 'Your fleet is still in the water',
            open: onResume,
            resume: true,
          },
        ]
      : []),
    // Tutorial leads, above Campaign — docs/ui-ux.md §14. The prologue is the
    // authored teaching this game opens with, and Solo game and Multiplayer
    // below it both assume a player who has already had it. A held seat still
    // outranks it: that is a match still in the water.
    {
      id: 'tutorial',
      label: 'Tutorial',
      note: 'Prologue: Sorrowgate — four hulls, no guns, and an order to be quiet',
      open: onTutorial,
    },
    { id: 'campaign', label: CAMPAIGN_ENTRY.label, note: CAMPAIGN_ENTRY.note, open: onCampaign },
    {
      id: 'solo',
      label: 'Solo game',
      note: 'You, and a commander that hears what you hear',
      open: onSolo,
    },
    {
      id: 'multiplayer',
      label: 'Multiplayer',
      note: soloPage()
        ? 'Closed here: this page has no game server to meet anyone on'
        : 'Join whoever is listening on the same water',
      open: onMultiplayer,
      closed: soloPage(),
    },
    { id: 'settings', label: 'Settings', note: 'Volumes, mono, visual-first', open: onSettings },
    { id: 'credits', label: 'Credits', open: onCredits },
  ];

  return (
    <div className="menu-screen menu-screen-title" role="dialog" aria-label="Main menu">
      {/* The instrument's strip, where the match has its own. The fall under it
          is hidden from assistive technology, so what it is saying has to be
          said here in words — and what it is saying is that there is nothing
          out there. Its gain and its band are the instrument's own, and say
          nothing. */}
      <div className="title-strip">
        <GlassBacking small />
        <p className="title-strip-name">Hydrophone</p>
        <dl className="title-state">
          <div>
            <dt>Channel</dt>
            <dd>Open</dd>
          </div>
          <div className="title-state-set" aria-hidden="true">
            <dt>Gain</dt>
            <dd>+6 dB</dd>
          </div>
          <div className="title-state-set" aria-hidden="true">
            <dt>Band</dt>
            <dd>20 to 2k Hz</dd>
          </div>
          <div>
            <dt>Room</dt>
            <dd>None joined</dd>
          </div>
          <div>
            <dt>Contacts</dt>
            <dd>None</dd>
          </div>
        </dl>
      </div>

      {/* The vertical lockup from docs/naming.md: mark, wordmark split into
          its two lines, tagline in the data voice. The h1 keeps the full
          name in one element for the accessibility tree; the split is
          presentation. */}
      <header className="menu-masthead">
        <MouthMark width={132} />
        <h1 className="menu-wordmark">
          <span className="menu-wordmark-name">Echoes</span>
          <span className="menu-wordmark-sub">of the Abyss</span>
        </h1>
        <p className="menu-tagline">In the abyss, every echo is a warning.</p>
      </header>

      <MenuPanel className="menu-panel-title">
        <nav className="title-entries" aria-label="Main menu">
          {entries.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              className={`menu-entry title-entry${entry.resume === true ? ' menu-resume' : ''}`}
              // Autofocus goes to the held seat when there is one, because a
              // reload mid-match lands here and getting back should cost one
              // keypress inside the grace window. Otherwise to Tutorial, where
              // the list points: a first run's Enter on Solo game put a
              // newcomer in a skirmish nothing had taught (#1587).
              autoFocus={entry.resume === true || (!held && entry.id === 'tutorial')}
              disabled={entry.closed === true}
              // A door taken leaves its entry with no blur to take the mark off.
              onClick={() => {
                point(null);
                entry.open();
              }}
              onPointerEnter={() => point(markFor(index))}
              onPointerLeave={() => point(null)}
              onFocus={() => point(markFor(index))}
              onBlur={() => point(null)}
            >
              <span className="menu-entry-label">{entry.label}</span>
              {entry.note !== undefined && <span className="menu-entry-note">{entry.note}</span>}
            </button>
          ))}
        </nav>
      </MenuPanel>
    </div>
  );
}
