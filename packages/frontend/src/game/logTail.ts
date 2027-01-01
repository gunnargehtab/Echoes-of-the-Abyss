/**
 * Following a log's newest row — docs/ui-ux.md §10, for both in-match logs.
 *
 * A log follows its tail while the player has not scrolled up to read
 * something. Yanking them back to the newest line mid-read would make it
 * useless for the analysis it exists to support; letting go when nobody
 * scrolled leaves a muted player with rows landing out of sight (#2536).
 *
 * The hard part is telling the player's scroll from the browser's, since both
 * arrive as the same event, a frame late. Two rules do it, and neither is
 * enough alone:
 *
 * - **The log is put at its foot before the browser draws**, in a layout
 *   effect. A full contact log drops its oldest row for each new one, and
 *   scroll anchoring then moves the list up by that row's height with nobody's
 *   hand on it. Put at its foot after the draw, it took that for the player.
 * - **Only a place higher than the last one lets go.** A box that shrinks just
 *   after a row lands stands short of its foot when the log's own event
 *   arrives, and the log's own scroll never goes up.
 */

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/** How far off its foot a log still counts as at its tail, in px: about one row. */
const TAIL_SLACK_PX = 24;

export interface LogTail {
  /** For the element that scrolls. */
  listRef: RefObject<HTMLDivElement>;
  onScroll(): void;
}

/** Keep a scrolling log at its newest row. `rows` and `folded` are what change its height. */
export function useLogTail(rows: readonly unknown[], folded: boolean): LogTail {
  const listRef = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  /** Where the list last stood, by our hand or the player's. */
  const lastTop = useRef(0);

  const follow = (): void => {
    const list = listRef.current;
    if (list === null || !following.current) return;
    list.scrollTop = list.scrollHeight;
    // Read back: the browser clamps it to the foot.
    lastTop.current = list.scrollTop;
  };

  // Opening a fold counts as new content: the rows that come back are above
  // the tail, not below it.
  useLayoutEffect(follow, [rows, folded]);

  // And follow when the box itself changes. In a narrow window the orders
  // panel takes height from the mission log as it grows (docs/ui-ux.md §2,
  // #2341), and a box that shrinks keeps its `scrollTop`, so its newest line,
  // the one a mute player is reading, went under the foot until the next.
  useEffect(() => {
    const list = listRef.current;
    // The headless test runner may have no ResizeObserver, and lays nothing out.
    if (list === null || typeof ResizeObserver === 'undefined') return;
    const size = new ResizeObserver(follow);
    size.observe(list);
    return () => size.disconnect();
    // `follow` reads only refs, so the first render's copy never goes stale.
  }, []);

  return {
    listRef,
    onScroll: () => {
      const list = listRef.current;
      if (list === null) return;
      const top = list.scrollTop;
      if (list.scrollHeight - top - list.clientHeight < TAIL_SLACK_PX) following.current = true;
      else if (top < lastTop.current) following.current = false;
      lastTop.current = top;
    },
  };
}
