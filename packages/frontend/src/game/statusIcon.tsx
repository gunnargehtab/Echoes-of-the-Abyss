/**
 * A row's status icon in the orders panel — docs/ui-ux.md §10.5 (#2182).
 *
 * 14 px, drawn in `currentColor` so it takes the status word's ink from the
 * same rule, and hidden from the accessibility tree: the word beside it says
 * the same thing, and a screen reader that read both would say it twice.
 * Called rather than mounted as a component, so the `svg` is the row's own
 * child and the grid rules that place each cell of a row reach it.
 */

import type { StatusMark } from './objectiveWords.ts';

export function statusIcon(mark: StatusMark) {
  return (
    <svg
      className="objectives-icon"
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      {mark === 'open' ? (
        <circle cx="7" cy="7" r="5.5" strokeDasharray="2.2 1.6" />
      ) : (
        <circle cx="7" cy="7" r="5.5" />
      )}
      {mark === 'held' && <circle cx="7" cy="7" r="2.2" fill="currentColor" stroke="none" />}
      {mark === 'lost' && <path d="M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4" strokeLinecap="round" />}
    </svg>
  );
}
