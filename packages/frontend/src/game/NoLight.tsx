/**
 * "No light in the water" — docs/ui-ux.md §14, "When something fails": the
 * notice of a display that cannot draw a match (docs/graphics-standards.md
 * gate 6).
 *
 * Before a match there is nothing to lose, so its one exit is plain. A display
 * that fails in a match is another thing: the match goes on, and the room holds
 * the seat for a page that comes back for it, as it holds none in the ready room
 * (`MatchRoom.onDrop`). So there the notice offers a fresh page first, which may
 * have its graphics again, and Return to port is armed in the esc menu's words
 * (§9.5), because the seat it gives up is a live one.
 *
 * A solo page holds no seat (#2515): its match is in the page, and a fresh page
 * has none. So there the notice says that, and offers the exit alone.
 */

import { useEffect, useRef, useState } from 'react';
import { LIFECYCLE } from '@echoes/shared';
import { reloadForRetry } from '../menu/launch.ts';
import { soloPage } from '../net/soloPage.ts';
import { LEAVING } from './EscMenu.tsx';
import { GlassBacking } from './GlassBacking.tsx';

export interface NoLightProps {
  /**
   * The player has a seat in a match under way: a reload keeps it where a server
   * holds it, and leaving gives it up.
   */
  seated: boolean;
  /** Leaving decides that match, as resigning would: two commanders are seated. */
  decides: boolean;
  /** Return to port. The caller leaves the room, if one was joined, and clears its token. */
  onExit(): void;
}

export function NoLight({ seated, decides, onExit }: NoLightProps) {
  /** The exit's first press names the cost, and the second pays it (§1.5, §9.5). */
  const [arming, setArming] = useState(false);
  const armed = seated && arming;
  const solo = soloPage();
  const firstRef = useRef<HTMLButtonElement>(null);
  const stayRef = useRef<HTMLButtonElement>(null);

  // Focus stands on a press that costs nothing, as the esc menu's does: Stay
  // while the exit is armed, so the Enter that armed it cannot leave, and
  // otherwise Reload, or the exit's first press where there is no Reload.
  useEffect(() => {
    (armed ? stayRef : firstRef).current?.focus();
  }, [armed, seated]);

  // Esc backs out of a cost, and of nothing else here: the water cannot hear it.
  useEffect(() => {
    if (!armed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Escape') return;
      event.preventDefault();
      setArming(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [armed]);

  if (!seated) {
    return (
      <div className="game-overlay">
        <GlassBacking dialog shade small />
        <h2>No light in the water</h2>
        <p>
          Your browser could not start the 3D view the game draws the water with. Turning on
          hardware acceleration in the browser&apos;s settings, or opening the game in another
          browser, usually fixes it.
        </p>
        <button type="button" className="game-overlay-back" onClick={onExit}>
          Return to port
        </button>
      </div>
    );
  }

  return (
    <div
      className="game-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="no-light"
      aria-describedby="no-light-why"
    >
      <GlassBacking dialog shade small />
      <h2 id="no-light">No light in the water</h2>
      <p id="no-light-why">
        Your browser lost the 3D view the game draws the water with, and could not start it again.{' '}
        {solo
          ? 'This page runs the match itself, so reloading ends it. Return to port, then reload before you play again: that may bring the view back.'
          : `The match goes on without you. Reloading the page may bring the view back. Your seat is held for ${LIFECYCLE.RECONNECT_GRACE_S} seconds while it reloads.`}
      </p>
      {armed ? (
        <div className="esc-menu-confirm" role="group" aria-label="Return to port">
          {/* Announced, since focus goes to Stay and would read past it (§11). */}
          <p className="esc-menu-warning" role="alert">
            {decides ? LEAVING.DECIDES : LEAVING.OTHERWISE}
          </p>
          <div className="game-overlay-controls">
            <button
              type="button"
              ref={stayRef}
              className="game-overlay-back"
              onClick={() => setArming(false)}
            >
              Stay
            </button>
            <button type="button" className="game-overlay-back esc-menu-abandon" onClick={onExit}>
              Abandon the water
            </button>
          </div>
        </div>
      ) : (
        <div className="game-overlay-controls">
          {!solo && (
            <button
              type="button"
              ref={firstRef}
              className="game-overlay-back"
              // No note of the board: the title offers the held seat first (§14, "Resume").
              onClick={() => reloadForRetry(undefined)}
            >
              Reload
            </button>
          )}
          <button
            type="button"
            ref={solo ? firstRef : undefined}
            className="game-overlay-back"
            onClick={() => setArming(true)}
          >
            Return to port
          </button>
        </div>
      )}
    </div>
  );
}
