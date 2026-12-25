/**
 * The lobby — docs/tech-stack.md "Match lifecycle", docs/ui-ux.md.
 *
 * DOM rather than Pixi, and deliberately: this is the one screen in the game
 * that is chrome rather than world. Buttons here want focus rings, keyboard
 * traversal and a screen reader, all of which a canvas would have to
 * reimplement badly.
 *
 * Nothing here is authoritative. Picking a navy sends a request; the roster
 * you see is whatever the server broadcast back, so a refused pick simply
 * never appears.
 */

import type { Faction, LobbyPlayerView } from '@echoes/shared';
import { AiDifficulty, LIFECYCLE } from '@echoes/shared';
import { FACTION_DOCTRINE, FACTION_FULL_NAME, FACTION_SUMMARY } from './factions.ts';
import { FactionGlyph } from '../menu/FactionGlyph.tsx';
import { GlassBacking } from './GlassBacking.tsx';
import { PORT_DRESS } from './hudDress.ts';
import { FACTION_PALETTE } from './palette.ts';

/** Pick order, and the order the cards are laid out in. docs/factions.md. */
const FACTIONS: Faction[] = [0, 1, 2, 3] as Faction[];

const hex = (value: number): string => `#${value.toString(16).padStart(6, '0')}`;

/** Difficulty labels, and the one sentence that says what changes. */
const DIFFICULTY_LABEL: Record<AiDifficulty, string> = {
  [AiDifficulty.Recruit]: 'Recruit',
  [AiDifficulty.Veteran]: 'Veteran',
};

/**
 * Both choices, in this order. A single chip that toggled gave no sign it was
 * a control, so a newcomer never found Recruit (#1587, docs/ui-ux.md §14).
 */
const DIFFICULTIES: AiDifficulty[] = [AiDifficulty.Recruit, AiDifficulty.Veteran];

/**
 * What an added opponent starts at: the one a first match should meet. It
 * knows exactly what a Veteran knows and decides worse (docs/tech-stack.md,
 * "Difficulty is decision quality").
 */
const FIRST_OPPONENT = AiDifficulty.Recruit;

export interface LobbyProps {
  mapName: string;
  players: LobbyPlayerView[];
  /** This client's own seat, or null before the room has assigned one. */
  sessionId: string | null;
  /**
   * The room's id, which is the code that reaches a private room
   * (docs/tech-stack.md, "Finding a match"). Shown here and nowhere else:
   * this is where a host is standing when they want to hand it over.
   */
  roomId: string | null;
  /** False when every slot on this map is taken. */
  canAddAi: boolean;
  onChooseFaction(faction: Faction): void;
  onReady(ready: boolean): void;
  onAddAi(difficulty: AiDifficulty): void;
  onRemoveAi(sessionId: string): void;
  onAiDifficulty(sessionId: string, difficulty: AiDifficulty): void;
  /**
   * Open the esc menu, whose Return to port is this room's way out (§9.5). The
   * console's own MENU is behind the room, where no pointer reaches it.
   */
  onMenu?(): void;
}

export function Lobby({
  mapName,
  players,
  sessionId,
  roomId,
  canAddAi,
  onChooseFaction,
  onReady,
  onAddAi,
  onRemoveAi,
  onAiDifficulty,
  onMenu,
}: LobbyProps) {
  const self = players.find((player) => player.sessionId === sessionId) ?? null;
  const takenBy = new Map<Faction, LobbyPlayerView>();
  for (const player of players) takenBy.set(player.faction as Faction, player);

  const present = players.filter((player) => player.connected);
  // Split "you have not readied" from "somebody else has not": they are
  // different sentences, and rolling them together produces the memorable
  // absurdity of a solo lobby announcing it is waiting on one commander.
  const others = present.filter((player) => player.sessionId !== sessionId && !player.ready).length;
  const shortHanded = present.length < LIFECYCLE.MIN_PLAYERS;
  const needed = LIFECYCLE.MIN_PLAYERS - present.length;
  // Nobody else holds a seat. `MIN_PLAYERS` is 1, so Ready alone starts an
  // empty match; the room says so and offers an opponent first rather than
  // refusing, because a host may want to try the water before anyone joins
  // (docs/ui-ux.md §14, "The ready room"). Offered by emphasis and focus, never
  // by moving the buttons: swapped back once an opponent sat, Ready landed
  // under the second click meant for another opponent.
  const alone = self !== null && players.every((player) => player.sessionId === sessionId);

  const ready = (
    <button
      type="button"
      className="lobby-ready"
      onClick={() => onReady(!(self?.ready ?? false))}
      disabled={self === null}
    >
      {self?.ready === true ? 'Stand down' : 'Ready'}
    </button>
  );
  const addOpponent = (
    <button
      type="button"
      className={`lobby-add-ai${alone ? ' lead' : ''}`}
      onClick={() => onAddAi(FIRST_OPPONENT)}
      disabled={!canAddAi}
      // Focus is placed once, at mount, which is when a solo room is alone.
      autoFocus={alone && canAddAi}
    >
      Add opponent
    </button>
  );

  return (
    // The port's glass and not the seat's: the seat changes with every card a
    // commander tries (docs/ui-ux.md §12.5, rule 5).
    <div className="lobby" role="dialog" aria-label="Match lobby" data-dress={PORT_DRESS.name}>
      <div className="lobby-panel">
        <GlassBacking shade />
        <header className="lobby-head">
          <h2>Standing by</h2>
          <p className="lobby-map">{mapName}</p>
          {roomId !== null && (
            <p className="lobby-code">
              <span className="lobby-code-label">Room code</span>
              <code className="lobby-code-value">{roomId}</code>
              {/* Selectable rather than a copy button: clipboard access is a
                  permission prompt in some browsers and a silent no-op in
                  others, and a code you can read is a code you can send. */}
            </p>
          )}
        </header>

        <ul className="lobby-factions">
          {FACTIONS.map((faction) => {
            const holder = takenBy.get(faction);
            const mine = holder !== undefined && holder.sessionId === sessionId;
            const taken = holder !== undefined && !mine;
            return (
              <li key={faction}>
                <button
                  type="button"
                  className={`lobby-faction${mine ? ' mine' : ''}${taken ? ' taken' : ''}`}
                  style={{ '--faction': hex(FACTION_PALETTE[faction].glow) } as React.CSSProperties}
                  // A navy someone else holds is refused server-side anyway;
                  // disabling it says so before the click rather than after.
                  disabled={taken}
                  aria-pressed={mine}
                  onClick={() => onChooseFaction(faction)}
                >
                  <span className="lobby-faction-name">
                    <FactionGlyph faction={faction} />
                    {FACTION_FULL_NAME[faction]}
                  </span>
                  <span className="lobby-faction-doctrine">{FACTION_DOCTRINE[faction]}</span>
                  <span className="lobby-faction-summary">{FACTION_SUMMARY[faction]}</span>
                  {taken && <span className="lobby-faction-holder">{holder.name}</span>}
                </button>
              </li>
            );
          })}
        </ul>

        <ul className="lobby-roster">
          {players.map((player) => (
            <li
              key={player.sessionId}
              className={`lobby-roster-row${player.ready ? ' ready' : ''}${
                player.connected ? '' : ' dropped'
              }${player.isAi ? ' ai' : ''}`}
            >
              <span className="lobby-roster-name">
                {player.name}
                {player.sessionId === sessionId ? ' (you)' : ''}
              </span>
              <span className="lobby-roster-faction">{FACTION_FULL_NAME[player.faction]}</span>
              {player.isAi ? (
                <span className="lobby-roster-ai">
                  {/* Difficulty is shown, and shown as controls, because it is
                      a term of the game both commanders agreed to. */}
                  <span
                    className="lobby-difficulty"
                    role="group"
                    aria-label={`${player.name}'s difficulty`}
                  >
                    {DIFFICULTIES.map((difficulty) => (
                      <button
                        key={difficulty}
                        type="button"
                        className="lobby-chip"
                        aria-pressed={player.difficulty === difficulty}
                        onClick={() => {
                          if (player.difficulty !== difficulty) {
                            onAiDifficulty(player.sessionId, difficulty);
                          }
                        }}
                      >
                        {DIFFICULTY_LABEL[difficulty]}
                      </button>
                    ))}
                  </span>
                  <button
                    type="button"
                    className="lobby-chip"
                    aria-label={`Remove ${player.name}`}
                    onClick={() => onRemoveAi(player.sessionId)}
                  >
                    ×
                  </button>
                </span>
              ) : (
                <span className="lobby-roster-state">
                  {!player.connected ? 'dropped' : player.ready ? 'ready' : 'choosing'}
                </span>
              )}
            </li>
          ))}
        </ul>

        <p className="lobby-ai-note">
          A commander hears exactly what you hear: its own resolved contacts, and nothing else.
          Difficulty changes how well it plays, never how much it knows.
        </p>

        <footer className="lobby-foot">
          {ready}
          {addOpponent}
          <p className="lobby-hint">
            {shortHanded
              ? `Waiting for ${needed} more ${needed === 1 ? 'commander' : 'commanders'}.`
              : alone && self?.ready !== true
                ? 'Nobody else is here. Add an opponent, or ready to go into the water alone.'
                : self?.ready !== true
                  ? 'Ready when you are.'
                  : others > 0
                    ? `Waiting on ${others} ${others === 1 ? 'commander' : 'commanders'}.`
                    : 'Starting…'}
          </p>
          {onMenu !== undefined && (
            <button type="button" className="menu-back lobby-menu" onClick={onMenu}>
              Menu
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
