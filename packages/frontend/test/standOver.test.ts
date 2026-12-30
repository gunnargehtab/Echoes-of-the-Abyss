/**
 * What a dialog puts away under it — docs/ui-ux.md §12.5, "The menus' glass".
 *
 * The esc menu, a result and the notice of a display that cannot draw the match
 * are the only panes that stand over the HUD, and their field is frosted by a
 * pixel or so: a word left behind one prints through its own. So the canvas HUD
 * is cut to a dialog's outline and a floating panel it meets is hidden whole,
 * and both come back when it goes. A panel that stayed hidden, or a canvas that
 * stayed cut, is a HUD with a hole in it for the rest of the match, which is
 * what this file is for.
 *
 * The runner lays nothing out, so the boxes here are the test's own.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import './support/headless.ts';
import { outlinePath, shapeFor } from '../src/game/glassPane.ts';
import { HUD_DRESS } from '../src/game/hudDress.ts';
import { clipAround, putAway, standAgain, standOver, type Rect } from '../src/game/standOver.ts';

const SLATE = HUD_DRESS.slate.glass!;

const box = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });

describe('which of them are put away', () => {
  it('puts a panel away where a dialog meets it, and leaves the rest of the HUD be', () => {
    const { seen, away } = putAway(
      [box(400, 200, 400, 300)],
      [box(20, 80, 290, 200), box(700, 80, 290, 200), box(800, 200, 290, 200)]
    );
    assert.deepEqual(seen, [true]);
    assert.deepEqual(away, [false, true, false], 'a panel that only touches its edge is not met');
  });

  it('puts the lower of two dialogs away with what it hid, where they meet', () => {
    // The esc menu over a result (§9.5). A dialog nobody sees hides nothing.
    const result = box(400, 500, 400, 150);
    const menu = box(450, 150, 300, 420);
    const { seen, away } = putAway([result, menu], [box(420, 600, 40, 40), box(460, 160, 40, 40)]);
    assert.deepEqual(seen, [false, true]);
    assert.deepEqual(away, [false, true], "the result's own panel is back under neither");
  });

  it('leaves two dialogs that do not meet as they are', () => {
    assert.deepEqual(putAway([box(0, 0, 100, 100), box(200, 0, 100, 100)], []).seen, [true, true]);
  });
});

describe("what is cut from the HUD's canvas", () => {
  it('is the outline and not the box, and nothing at all with no dialog up', () => {
    assert.equal(clipAround(1280, 720, []), '', 'no clip, so the canvas is whole');
    const outline = outlinePath(shapeFor(SLATE, 300, 200, 1), 0, 40, 60);
    const clip = clipAround(1280, 720, [outline]);
    assert.match(clip, /^path\(evenodd, "M0,0 H1280 V720 H0 Z /, 'the whole canvas, less');
    assert.ok(clip.includes(outline), "the pane's own cut corners");
  });
});

/** An element with a box, as much of one as `standOver` reads and writes. */
class Boxed {
  static made = 0;
  readonly style = { visibility: '', clipPath: '' };
  readonly offsetWidth: number;
  /** Where it stands in the document: after every one made before it. */
  private readonly place = Boxed.made++;
  constructor(
    public at: Rect,
    scale = 1
  ) {
    this.offsetWidth = at.w / scale;
  }
  getBoundingClientRect() {
    const { x, y, w, h } = this.at;
    return { left: x, top: y, width: w, height: h };
  }
  /** `Node`'s own answer: 4 for one that follows this, 2 for one before it. */
  compareDocumentPosition(other: Boxed): number {
    return other.place > this.place ? 4 : 2;
  }
}

class Match extends Boxed {
  readonly canvas = new Boxed(box(0, 0, 1280, 720));
  constructor(readonly panels: Boxed[]) {
    super(box(0, 0, 1280, 720));
  }
  querySelector(selector: string): Boxed {
    assert.equal(selector, '.game-host', 'the canvas HUD is the only thing cut');
    return this.canvas;
  }
  querySelectorAll(): Boxed[] {
    return this.panels;
  }
}

const g = globalThis as unknown as { MutationObserver?: unknown };

describe('a dialog over a match', () => {
  /** Told of every mount and unmount in the match, as the browser tells it. */
  let mounts: Array<() => void> = [];

  beforeEach(() => {
    mounts = [];
    g.MutationObserver = class {
      constructor(private readonly told: () => void) {}
      observe(): void {
        mounts.push(this.told);
      }
      disconnect(): void {
        mounts = mounts.filter((told) => told !== this.told);
      }
    };
  });

  afterEach(() => {
    delete g.MutationObserver;
  });

  const el = (boxed: Boxed): HTMLElement => boxed as unknown as HTMLElement;
  const orders = (): Boxed => new Boxed(box(300, 80, 290, 200));
  const log = (): Boxed => new Boxed(box(980, 80, 290, 200));
  const menu = (): Boxed => new Boxed(box(450, 150, 380, 420));

  it('cuts the canvas and hides what it meets, and gives both back as it goes', () => {
    const [met, clear] = [orders(), log()];
    const match = new Match([met, clear]);
    const down = standOver(el(match), el(menu()), SLATE);
    assert.equal(met.style.visibility, 'hidden');
    assert.equal(clear.style.visibility, '');
    const outline = outlinePath(shapeFor(SLATE, 380, 420, 1), 0, 450, 150);
    assert.equal(match.canvas.style.clipPath, clipAround(1280, 720, [outline]));
    down();
    assert.equal(met.style.visibility, '', 'the orders are back');
    assert.equal(match.canvas.style.clipPath, '', 'and the canvas is whole');
    assert.equal(mounts.length, 0, 'and nothing is left watching');
  });

  it("cuts a dialog's corners at the size it is drawn at (§11)", () => {
    // The pane is drawn in the dialog's own px and magnified with it.
    const match = new Match([]);
    const down = standOver(el(match), el(new Boxed(box(200, 100, 760, 600), 2)), SLATE);
    const outline = outlinePath(shapeFor(SLATE, 760, 600, 2), 0, 200, 100);
    assert.ok(match.canvas.style.clipPath.includes(outline));
    down();
  });

  it('hides a panel that mounts under it, and follows a scale no observer sees', () => {
    const late = orders();
    const match = new Match([]);
    const dialog = menu();
    const down = standOver(el(match), el(dialog), SLATE);
    match.panels.push(late);
    mounts.forEach((told) => told());
    assert.equal(late.style.visibility, 'hidden', 'a panel that arrives is met too');
    dialog.at = box(700, 150, 380, 420);
    standAgain(el(match));
    assert.equal(late.style.visibility, '', 'and is back once the dialog has moved off it');
    down();
  });

  it('ranks two dialogs as the page paints them, whichever of them opened first', () => {
    // No dialog has a z-index, so the one on top is the one that stands later
    // in the document. A result that opened under the menu was taken for the
    // one on top: it hid the menu, which went on holding it inert.
    const result = new Boxed(box(400, 500, 400, 150));
    const over = menu();
    const match = new Match([]);
    const menuDown = standOver(el(match), el(over), SLATE);
    const resultDown = standOver(el(match), el(result), SLATE);
    assert.equal(over.style.visibility, '', 'the menu is over the result, and is seen');
    assert.equal(result.style.visibility, 'hidden', 'and the result is what is put away');
    menuDown();
    assert.equal(result.style.visibility, '');
    resultDown();
  });

  it('gives the lower dialog back when the one over it goes', () => {
    const result = new Boxed(box(400, 500, 400, 150));
    const match = new Match([]);
    const resultDown = standOver(el(match), el(result), SLATE);
    const menuDown = standOver(el(match), el(menu()), SLATE);
    assert.equal(result.style.visibility, 'hidden');
    menuDown();
    assert.equal(result.style.visibility, '', 'the verdict is on screen again');
    const outline = outlinePath(shapeFor(SLATE, 400, 150, 1), 0, 400, 500);
    assert.equal(match.canvas.style.clipPath, clipAround(1280, 720, [outline]));
    resultDown();
  });
});
