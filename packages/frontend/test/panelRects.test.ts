/**
 * The floating panels' rects, as the shell hands them to the chart for a
 * mission marker's name to keep out from under (docs/ui-ux.md §10.5, #1662).
 *
 * The runner lays nothing out and has no `MutationObserver`, so the boxes and
 * both observers are modelled here: a box is whatever the test says it is,
 * and an observer fires when the test says the browser would have.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { FLOATING_PANELS, HINT_ROW_PANELS, watchPanels } from '../src/game/panelRects.ts';
import type { PanelRect } from '../src/game/EchoRenderer.ts';
import { CONSOLE_HEIGHT, HINT_ROW_UNITS } from '../src/game/uiScale.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';

type Rect = { left: number; top: number; width: number; height: number };

/** An element whose box the test lays out. */
class Boxed {
  constructor(public rect: Rect) {}
  getBoundingClientRect(): Rect {
    return this.rect;
  }
}

/**
 * The layer the panels float in, answering the two queries `watchPanels`
 * makes: the floating panels, and the panels on the hint line's row.
 */
class Layer {
  panels: Boxed[] = [];
  hintRow: Boxed[] = [];
  querySelectorAll(selector: string): Boxed[] {
    if (selector === FLOATING_PANELS) return this.panels;
    assert.equal(selector, HINT_ROW_PANELS);
    return this.hintRow;
  }
}

/** An observer that records what it watches and fires when told to. */
class Observer {
  static readonly live = new Set<Observer>();
  readonly watched = new Set<unknown>();
  constructor(private readonly callback: () => void) {}
  observe(target: unknown): void {
    this.watched.add(target);
    Observer.live.add(this);
  }
  disconnect(): void {
    this.watched.clear();
    Observer.live.delete(this);
  }
  fire(): void {
    this.callback();
  }
}
class ResizeStub extends Observer {}
class MutationStub extends Observer {}

const g = globalThis as unknown as Record<string, unknown>;
let saved: { resize: unknown; mutation: unknown };
beforeEach(() => {
  saved = { resize: g.ResizeObserver, mutation: g.MutationObserver };
  g.ResizeObserver = ResizeStub;
  g.MutationObserver = MutationStub;
});
afterEach(() => {
  g.ResizeObserver = saved.resize;
  g.MutationObserver = saved.mutation;
  Observer.live.clear();
});

/** A watch over a canvas at (10, 20), with every set it pushed, on each path. */
function watching(panels: Boxed[], hintRow: Boxed[] = []) {
  const layer = new Layer();
  layer.panels = panels;
  layer.hintRow = hintRow;
  const host = new Boxed({ left: 10, top: 20, width: 1280, height: 720 });
  const pushed: PanelRect[][] = [];
  const pushedHintRow: PanelRect[][] = [];
  const watch = watchPanels(
    layer as unknown as HTMLElement,
    host as unknown as HTMLElement,
    (rects) => pushed.push(rects),
    (rects) => pushedHintRow.push(rects)
  );
  const observer = <T extends Observer>(kind: new (cb: () => void) => T): T =>
    [...Observer.live].find((o) => o instanceof kind) as T;
  return {
    layer,
    host,
    pushed,
    pushedHintRow,
    watch,
    resize: observer(ResizeStub),
    mounts: observer(MutationStub),
  };
}

describe('the floating panels, measured for the chart (#1662)', () => {
  it("hands over each panel's box in the canvas's pixels, and skips a hidden one", () => {
    const orders = new Boxed({ left: 77, top: 80, width: 340, height: 300 });
    // The contact log under 900 px wide: `display: none`, so a zero box.
    const hidden = new Boxed({ left: 0, top: 0, width: 0, height: 0 });
    const { pushed } = watching([orders, hidden]);
    assert.deepEqual(pushed.at(-1), [{ x: 67, y: 60, width: 340, height: 300 }]);
  });

  it('measures again when a panel mounts, when one resizes, and when asked', () => {
    const orders = new Boxed({ left: 77, top: 80, width: 340, height: 300 });
    const { layer, host, pushed, watch, resize, mounts } = watching([orders]);
    assert.ok(resize.watched.has(host) && resize.watched.has(orders), 'the host and the panel');

    const log = new Boxed({ left: 940, top: 80, width: 340, height: 216 });
    layer.panels = [orders, log];
    mounts.fire();
    assert.equal(pushed.at(-1)!.length, 2, 'a mounted panel is measured');
    assert.ok(resize.watched.has(log), 'and watched from then on');

    orders.rect = { ...orders.rect, height: 120 };
    resize.fire();
    assert.equal(pushed.at(-1)![0]!.height, 120, 'a fold is measured');

    // A UI-scale change: a CSS transform moves the box and no observer fires.
    log.rect = { left: 855, top: 95, width: 425, height: 270 };
    watch.measure();
    assert.deepEqual(pushed.at(-1)![1], { x: 845, y: 75, width: 425, height: 270 });
  });

  it("hands the hint row's panel over on its own path, and watches it too", () => {
    // The free-water legend (docs/free-water-slice.md §9): the hint line yields
    // to it, and a marker's name has no business with it, so it never joins
    // the floating panels' set.
    const orders = new Boxed({ left: 77, top: 80, width: 340, height: 300 });
    const legend = new Boxed({ left: 1142, top: 691, width: 296, height: 18 });
    const { pushed, pushedHintRow, resize } = watching([orders], [legend]);
    assert.deepEqual(pushed.at(-1), [{ x: 67, y: 60, width: 340, height: 300 }]);
    assert.deepEqual(pushedHintRow.at(-1), [{ x: 1132, y: 671, width: 296, height: 18 }]);
    assert.ok(resize.watched.has(legend), 'watched like any panel');
  });

  it('stops watching when stopped', () => {
    const { watch } = watching([new Boxed({ left: 77, top: 80, width: 340, height: 300 })]);
    assert.equal(Observer.live.size, 2);
    watch.stop();
    assert.equal(Observer.live.size, 0);
  });

  it('does nothing where the runner has no MutationObserver', () => {
    g.MutationObserver = undefined;
    const { pushed, watch } = watching([new Boxed({ left: 77, top: 80, width: 340, height: 300 })]);
    watch.measure();
    watch.stop();
    assert.deepEqual(pushed, []);
  });
});

/**
 * A floating panel's foot, in HUD units from the window's foot, as the shipped
 * sheet sets it: the custom properties GameCanvas hands CSS put in, at scale
 * 1, since every offset here scales with the HUD (`* var(--ui-scale, 1)`).
 * Anything else in the value throws rather than reading as a number.
 */
function footUnits(bottom: string): number {
  const units = bottom
    .replace(/var\(--ui-scale, 1\)/g, '1')
    .replace(/var\(--hint-row-units\)/g, String(HINT_ROW_UNITS))
    .replace(/var\(--console-units\)/g, String(CONSOLE_HEIGHT))
    .replace(/(\d)px/g, '$1')
    .replace(/calc/g, '');
  assert.match(units, /^[\d\s+*/().-]+$/, `a foot this reader can resolve: ${bottom}`);
  return Function(`return (${units});`)() as number;
}

describe("the floating panels' feet (docs/ui-ux.md §2, #1762)", () => {
  // §2 gives the hint line a row of its own between the panels over the water
  // and the console. A panel whose foot stood inside that row covered the
  // hint's last clause: the mission log's sat at 220, 8 units into a row whose
  // top is 228, and HINT_ROW_UNITS adds the 4-unit breath above it.
  const floating = new Set(FLOATING_PANELS.split(',').map((s) => s.trim()));
  const feet = parseCss(APP_CSS).flatMap((rule) => {
    if (!floating.has(rule.selector)) return [];
    return rule.declarations
      .filter(([property]) => property === 'bottom')
      .map(([, value]) => ({ selector: rule.selector, condition: rule.condition, value }));
  });

  it('finds the mission log standing on its foot', () => {
    assert.ok(
      feet.some((foot) => foot.selector === '.mission-log'),
      'the premise: the mission log is anchored at the bottom'
    );
  });

  it('stands every floating panel above the hint line, with its breath', () => {
    for (const foot of feet) {
      assert.ok(
        footUnits(foot.value) >= HINT_ROW_UNITS,
        `${foot.selector}${foot.condition === null ? '' : ` under ${foot.condition}`}: ` +
          `foot at ${footUnits(foot.value)}, below the hint row and its breath at ${HINT_ROW_UNITS}`
      );
    }
  });
});

describe("the mission log's box in a narrow window (docs/ui-ux.md §2, #2182)", () => {
  // At 900 px and under the log takes the window's width. The glass pads it by
  // the navy's band outside that width, which took its left rim off the window:
  // 14 px of it at 100% in the Directorate's glass. Its magnification grows it
  // from its right-hand corner, which took the first letters of every line too.
  const rules = parseCss(APP_CSS);
  const last = (selector: string, property: string, narrow: boolean): string => {
    const found = rules
      .filter(
        (rule) =>
          rule.selector.split(',').some((one) => one.trim() === selector) &&
          (rule.condition === null || (narrow && rule.condition.includes('max-width: 900px')))
      )
      .flatMap((rule) => rule.declarations)
      .filter(([name]) => name === property);
    assert.ok(found.length > 0, `App.css gives ${selector} a ${property}`);
    return found.at(-1)![1];
  };
  const px = (value: string, window: number, scale: number, pad: number): number => {
    const sum = value
      .replace(/var\(--ui-scale, 1\)/g, String(scale))
      .replace(/var\(--dress-pad, 0px\)/g, String(pad))
      .replace(/([\d.]+)vw/g, (_, n: string) => String((Number(n) / 100) * window))
      .replace(/(\d)px/g, '$1')
      .replace(/calc/g, '')
      .replace(/(min|max)\(/g, 'Math.$1(');
    assert.match(
      sum,
      /^(?:Math\.(?:min|max)|[\d\s+*/().,-])+$/,
      `a width this reader can resolve: ${value}`
    );
    return Function(`return (${sum});`)() as number;
  };

  it('stay in the window at every width, scale and navy', () => {
    const pads = ['bronze', 'seaglass', 'slate', 'cyanotype'].map((dress) =>
      Number.parseFloat(last(`[data-dress='${dress}']`, '--dress-band', false))
    );
    assert.equal(last('[data-dress] .mission-log', 'padding', false), 'var(--dress-pad)');
    assert.equal(last('[data-dress] .mission-log', '--dress-pad', false), 'var(--dress-band)');
    for (const pad of [0, ...pads]) {
      for (const scale of [0.75, 1, 1.3, 2]) {
        for (const window of [480, 680, 900, 901, 1280, 1920]) {
          const narrow = window <= 900;
          const at = `${window} px at ${scale}, padded by ${pad}`;
          const right = window - px(last('.mission-log', 'right', narrow), window, scale, pad);
          // Content-box: the padding and the 1 px border stand outside the width.
          const width = px(last('.mission-log', 'width', narrow), window, scale, pad);
          const left = right - (width + 2 * pad + 2) * scale;
          assert.ok(left >= 0, `${at}: its left edge at ${left}`);
          if (!narrow) continue;
          const offset = px(last('.mission-log', 'right', narrow), window, scale, pad);
          assert.ok(
            Math.abs(left - offset) < 0.01,
            `${at}: ${left} from the left, ${offset} right`
          );
        }
      }
    }
  });

  it("leaves a mission's result a place clear of it, wherever it is a panel", () => {
    // docs/audio-direction.md §13: captions are the log, and the last of them is
    // the line that decided the run. A dialog hides a panel it meets
    // (docs/ui-ux.md §12.5), so the card may not meet this one.
    const cardWidth = last('.mission-result-card', 'width', false);
    const [, whole, share] = /^min\((\d+)px, (\d+)%\)$/.exec(cardWidth)!;
    const pads = ['bronze', 'seaglass', 'slate', 'cyanotype'].map((dress) =>
      Number.parseFloat(last(`[data-dress='${dress}']`, '--dress-band', false))
    );
    for (const pad of pads) {
      for (const scale of [0.75, 1, 1.12, 1.3, 1.57]) {
        for (const window of [901, 1024, 1280, 1366, 1440, 1536, 1920]) {
          const at = `${window} px at ${scale}, padded by ${pad}`;
          const room =
            window - px(last('.mission-result', 'padding-right', false), window, scale, pad);
          const card = Math.min(Number(whole), (Number(share) / 100) * room);
          const right = (room + card) / 2;
          const width = px(last('.mission-log', 'width', false), window, scale, pad);
          const edge = px(last('.mission-log', 'right', false), window, scale, pad);
          const log = window - edge - (width + 2 * pad + 2) * scale;
          assert.ok(
            right <= log - 7.9,
            `${at}: the card ends at ${right}, the log starts at ${log}`
          );
          assert.ok(card >= 380, `${at}: and the card keeps a measure to be read at, not ${card}`);
          if (window >= 1440 && scale === 1)
            assert.equal(right, (window + 610) / 2, `${at}: centred`);
        }
      }
    }
    // Where the log takes the whole width there is no side to stand clear on.
    assert.equal(last('.mission-result', 'padding-right', true), '0');
  });

  it('stays inside its share of the height, however large it is drawn', () => {
    // §2: at most 18% of the screen, padding and all, the border apart.
    for (const window of [900, 1280]) {
      for (const scale of [0.75, 1, 1.3, 2]) {
        for (const pad of [0, 13]) {
          const cap = last('.mission-log', 'max-height', window <= 900).replace(/vh/g, 'vw');
          const height = (px(cap, 1000, scale, pad) + 2 * pad) * scale;
          assert.ok(height <= 180.01, `${window} px wide at ${scale}: ${height} of 1,000`);
        }
      }
    }
  });
});
