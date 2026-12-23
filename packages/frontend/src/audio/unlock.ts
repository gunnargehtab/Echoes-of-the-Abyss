/**
 * Getting the device open, and getting it back — docs/audio-direction.md §12.
 *
 * A browser opens an AudioContext only for a page its player has touched, and
 * the first event of a touch is not the one that counts. With a mouse the
 * press does. With a finger it is the *release* — `pointerup`, `touchend`,
 * `click` — because until then the finger may only be scrolling. Both engines
 * listened for one press and then stopped listening, which works at a desk and
 * never on a phone: the port was silent for the whole of a first visit, and a
 * match opened from it was silent until something else woke it (#2229).
 *
 * So every gesture is offered, and goes on being offered. A running context
 * can also be taken away again — a call, another app, a headset pulled out —
 * and nothing announces that it may be had back except the player's next touch.
 */

/** Everything a browser may count as the player touching the page. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

/** What this needs of an engine: whether it sounds, and how to ask that it does. */
export interface Unlockable {
  readonly state: string;
  unlock(): Promise<void>;
}

/**
 * Keep `engine` open for as long as the page will allow it. Returns the undo.
 *
 * Asked at once where the page has already been touched. The click that opened
 * this screen has been and gone by the time the screen mounts, and waiting for
 * the next one left a player who sat and listened to a mission with nothing to
 * listen to.
 */
export function keepUnlocked(engine: Unlockable): () => void {
  const page = typeof navigator === 'undefined' ? undefined : navigator.userActivation;
  const ask = (): void => {
    // Where the browser says no gesture has counted yet, one more ask is a
    // refusal and a line in the console, and the finger has still to lift.
    if (page?.hasBeenActive === false || engine.state === 'running') return;
    void engine.unlock();
  };
  if (page?.hasBeenActive === true) ask();
  for (const gesture of GESTURES) window.addEventListener(gesture, ask);
  return () => {
    for (const gesture of GESTURES) window.removeEventListener(gesture, ask);
  };
}
