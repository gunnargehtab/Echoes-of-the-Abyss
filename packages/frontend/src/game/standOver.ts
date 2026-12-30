/**
 * What a match puts away under a dialog — docs/ui-ux.md §12.5, rule 7: the
 * lens bends the world, and never a mark or a word.
 *
 * The esc menu, a result and the notice of a display that cannot draw the match
 * (`NoLight.tsx`) stand over the HUD, which no other pane does, and a field
 * frosts by a pixel or so: the HUD's words behind it would print through the
 * dialog's own. So the canvas HUD is cut to each dialog's outline, and a DOM
 * panel a dialog meets is hidden whole, since a clip on one would cut its own
 * pane off from the water behind it. The world stays, and so does the HUD's
 * glass, which has nothing in it to read.
 *
 * Dialogs stack in the order the page paints them, which is the order they
 * stand in the document, since no dialog has a `z-index`. The one on top puts
 * away the ones it meets with the rest, so no two outlines cut from the canvas
 * overlap.
 */

import { outlinePath, shapeFor } from './glassPane.ts';
import type { GlassSpec } from './hudDress.ts';

/** The DOM panels a match lays over the water, but for the dialogs themselves. */
const PANELS =
  '.objectives, .contact-log, .mission-log, .lobby, ' +
  '.flight-panel, .move-preview, .decorative-life';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const meets = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Which dialogs are still seen, bottom to top, and which panels are put away.
 * A dialog under another it meets is put away too, and then hides nothing.
 */
export function putAway(
  dialogs: readonly Rect[],
  panels: readonly Rect[]
): { seen: boolean[]; away: boolean[] } {
  const seen = dialogs.map(() => true);
  const away = panels.map(() => false);
  for (let top = dialogs.length - 1; top >= 0; top--) {
    if (!seen[top]) continue;
    const box = dialogs[top]!;
    for (let under = 0; under < top; under++) if (meets(box, dialogs[under]!)) seen[under] = false;
    panels.forEach((panel, i) => {
      if (meets(box, panel)) away[i] = true;
    });
  }
  return { seen, away };
}

/** A canvas `w` by `h` less each outline, as a `clip-path`: even-odd, so an outline is a hole. */
export function clipAround(w: number, h: number, outlines: readonly string[]): string {
  return outlines.length === 0
    ? ''
    : `path(evenodd, "M0,0 H${w} V${h} H0 Z ${outlines.join(' ')}")`;
}

interface Standing {
  dialog: HTMLElement;
  spec: GlassSpec;
}

/** The dialogs standing over each match, bottom to top. */
const standing = new Map<HTMLElement, Standing[]>();

/** `Node.DOCUMENT_POSITION_FOLLOWING`: the other of two nodes is the later one. */
const FOLLOWS = 4;

/**
 * Lay out what stands over `match` again: which dialogs and panels are seen,
 * and what is cut from its canvas. For a change no observer sees, a UI scale.
 */
export function standAgain(match: HTMLElement): void {
  if (!standing.has(match)) return;
  const origin = match.getBoundingClientRect();
  const boxOf = (el: HTMLElement): Rect => {
    const r = el.getBoundingClientRect();
    return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
  };
  const dialogs = standing.get(match) ?? [];
  const boxes = dialogs.map(({ dialog }) => boxOf(dialog));
  const panels = [...match.querySelectorAll<HTMLElement>(PANELS)];
  const { seen, away } = putAway(boxes, panels.map(boxOf));
  const show = (el: HTMLElement, shown: boolean): void => {
    el.style.visibility = shown ? '' : 'hidden';
  };
  dialogs.forEach(({ dialog }, i) => show(dialog, seen[i]!));
  panels.forEach((panel, i) => show(panel, !away[i]));
  const outlines = dialogs.flatMap(({ dialog, spec }, i) => {
    const box = boxes[i]!;
    if (!seen[i] || box.w < 1 || box.h < 1) return [];
    // The pane is drawn in the dialog's own px and scaled with it.
    const shape = shapeFor(spec, box.w, box.h, box.w / dialog.offsetWidth);
    return [outlinePath(shape, 0, box.x, box.y)];
  });
  const canvas = match.querySelector<HTMLElement>('.game-host');
  if (canvas !== null) canvas.style.clipPath = clipAround(origin.width, origin.height, outlines);
}

/**
 * Stand `dialog`, a pane of `spec`, over `match`, the element that holds the
 * HUD's canvas and its panels, until the returned function is called. Laid out
 * again whenever any of them changes size and whenever a panel comes or goes.
 */
export function standOver(match: HTMLElement, dialog: HTMLElement, spec: GlassSpec): () => void {
  // The headless test runner has no MutationObserver, and lays nothing out.
  if (typeof MutationObserver === 'undefined') return () => {};
  const list = standing.get(match) ?? [];
  standing.set(match, list);
  const mine = { dialog, spec };
  const over = list.findIndex(
    (other) => (dialog.compareDocumentPosition(other.dialog) & FOLLOWS) !== 0
  );
  list.splice(over < 0 ? list.length : over, 0, mine);
  const sizes = new ResizeObserver(() => standAgain(match));
  const watch = (): void => {
    sizes.disconnect();
    for (const el of [match, dialog, ...match.querySelectorAll<HTMLElement>(PANELS)]) {
      sizes.observe(el);
    }
  };
  const mounts = new MutationObserver(() => {
    watch();
    standAgain(match);
  });
  mounts.observe(match, { childList: true });
  watch();
  standAgain(match);
  return () => {
    sizes.disconnect();
    mounts.disconnect();
    dialog.style.visibility = '';
    list.splice(list.indexOf(mine), 1);
    standAgain(match);
    if (list.length === 0) standing.delete(match);
  };
}
