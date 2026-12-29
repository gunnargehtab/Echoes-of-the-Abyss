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
import { PANEL_TYPE_FLOOR } from '../src/game/panelFit.ts';
import {
  CAPSULE_ROW_UNITS,
  CONSOLE_HEIGHT,
  heldUiScale,
  HINT_LINE_HEIGHT,
  MENU_RISE,
  PANEL_CAP_UNITS,
  panelType,
  READOUT_RISE,
  RIBBON_LABEL_ROOM,
  RIBBON_LABEL_X,
  RIBBON_UNITS,
} from '../src/game/uiScale.ts';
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

    // A UI-scale change: a CSS `zoom` moves the box, and an observer may not fire.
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
 * 1, since every offset here scales with the HUD, by the panel's `zoom`.
 * Anything else in the value throws rather than reading as a number.
 */
function footUnits(bottom: string): number {
  const units = bottom
    .replace(/var\(--ui-scale, 1\)/g, '1')
    .replace(/var\(--capsule-row-units\)/g, String(CAPSULE_ROW_UNITS))
    .replace(/var\(--console-units\)/g, String(CONSOLE_HEIGHT))
    .replace(/(\d)px/g, '$1')
    .replace(/calc/g, '');
  assert.match(units, /^[\d\s+*/().-]+$/, `a foot this reader can resolve: ${bottom}`);
  return Function(`return (${units});`)() as number;
}

describe("the floating panels' feet (docs/ui-ux.md §2, #1762)", () => {
  // §2 gives the hint line a row of its own between the panels over the water
  // and the console. A panel whose foot stood inside that row covered the
  // hint's last clause: the mission log's sat 8 units into it once. MENU stands
  // on that row now, and a panel over it would take the way out of the match
  // with it, so a foot clears both and the depth readout, with a breath.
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

  it('stands every floating panel above what stands over the console, with a breath', () => {
    const under = CONSOLE_HEIGHT + Math.max(HINT_LINE_HEIGHT, READOUT_RISE, MENU_RISE) + 4;
    for (const foot of feet) {
      assert.ok(
        footUnits(foot.value) >= under,
        `${foot.selector}${foot.condition === null ? '' : ` under ${foot.condition}`}: ` +
          `foot at ${footUnits(foot.value)}, below the capsules and their breath at ${under}`
      );
    }
  });
});

describe("the floating panels' boxes in a narrow window (docs/ui-ux.md §2, #2182, #2222, #2341)", () => {
  // At 900 px and under the log took the window's width. The glass pads it by
  // the navy's band outside that width, which took its left rim off the window:
  // 14 px of it at 100% in the Directorate's glass. Its magnification grows it
  // from its right-hand corner, which took the first letters of every line too.
  // And that width reached over the depth ladder's foot and its readout, so it
  // runs from the orders panel's left edge now.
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
  /** A window, the scale its HUD is drawn at, and a navy's band round a panel. */
  type At = {
    w: number;
    h: number;
    scale: number;
    pad: number;
    /** The orders panel's type, the scale's own where a test does not say. */
    type?: number;
    /** The orders panel's foot as `tellFoot` hands it over, 0 with no such panel. */
    foot?: number;
  };
  const px = (value: string, at: At): number => {
    const { w, h, scale, pad } = at;
    const sum = value
      .replace(/var\(--panel-type, 1\)/g, String(at.type ?? panelType(scale)))
      .replace(/var\(--orders-foot, 0px\)/g, String(at.foot ?? 0))
      .replace(/var\(--ui-scale, 1\)/g, String(scale))
      .replace(/var\(--dress-pad, 0px\)/g, String(pad))
      .replace(/var\(--capsule-row-units\)/g, String(CAPSULE_ROW_UNITS))
      .replace(/var\(--panel-cap-units(?:, \d+px)?\)/g, String(PANEL_CAP_UNITS))
      .replace(/var\(--ribbon-units(?:, \d+px)?\)/g, String(RIBBON_UNITS))
      .replace(/([\d.]+)vw/g, (_, n: string) => String((Number(n) / 100) * w))
      .replace(/([\d.]+)vh/g, (_, n: string) => String((Number(n) / 100) * h))
      .replace(/(\d)px/g, '$1')
      .replace(/calc/g, '')
      .replace(/(min|max)\(/g, 'Math.$1(');
    assert.match(
      sum,
      /^(?:Math\.(?:min|max)|[\d\s+*/().,-])+$/,
      `a length this reader can resolve: ${value}`
    );
    return Function(`return (${sum});`)() as number;
  };
  /** The same as it is drawn: a panel's `zoom` takes every length it declares (#2344). */
  const drawn = (panel: string, property: string, at: At): number =>
    px(last(panel, property, at.w <= 900), at) * px(last(panel, 'zoom', at.w <= 900), at);
  /** Each navy's band under a property, and 0 for a panel with no glass. */
  const bands = (property: string): number[] => [
    0,
    ...['bronze', 'seaglass', 'slate', 'cyanotype'].map((dress) =>
      Number.parseFloat(last(`[data-dress='${dress}']`, property, false))
    ),
  ];
  /** The log's box at its height's cap: content-box, its padding and 1 px border outside. */
  const logBox = (at: At): { left: number; right: number; top: number; foot: number } => {
    const narrow = at.w <= 900;
    const right = at.w - drawn('.mission-log', 'right', at);
    const foot = at.h - drawn('.mission-log', 'bottom', at);
    const width = px(last('.mission-log', 'width', narrow), at) + 2 * at.pad + 2;
    const height = px(last('.mission-log', 'max-height', narrow), at) + 2 * at.pad + 2;
    return { left: right - width * at.scale, right, top: foot - height * at.scale, foot };
  };
  /** The orders panel's sides, and its foot at its height's cap. */
  const ordersBox = (at: At): { left: number; right: number; foot: number } => {
    const narrow = at.w <= 900;
    const cap = px(last('.objectives', 'max-height', narrow), at) + 2 * at.pad + 2;
    const width = px(last('.objectives', 'width', narrow), at) + 2 * at.pad + 2;
    const left = drawn('.objectives', 'left', at);
    return {
      left,
      right: left + width * at.scale,
      foot: drawn('.objectives', 'top', at) + cap * at.scale,
    };
  };
  /** Every narrow window the game is drawn in, at the scale each setting is held to there. */
  const narrowWindows = function* (): Generator<At & { said: string }> {
    for (const setting of [0.75, 1, 1.25, 1.5, 1.75, 2]) {
      for (const h of [390, 420, 480, 600, 676, 768, 900, 1032, 1204, 1352, 1600, 2000]) {
        for (const w of [480, 560, 680, 800, 900]) {
          const scale = heldUiScale(setting, h);
          yield { w, h, scale, pad: 0, said: `${w} x ${h} at ${scale.toFixed(3)}` };
        }
      }
    }
  };

  it('stay in the window at every width, scale and navy', () => {
    assert.equal(last('[data-dress] .mission-log', 'padding', false), 'var(--dress-pad)');
    assert.equal(last('[data-dress] .mission-log', '--dress-pad', false), 'var(--dress-band)');
    for (const pad of bands('--dress-band')) {
      for (const scale of [0.75, 1, 1.3, 2]) {
        for (const w of [480, 680, 900, 901, 1280, 1920]) {
          const { left } = logBox({ w, h: 1000, scale, pad });
          assert.ok(left >= 0, `${w} px at ${scale}, padded by ${pad}: its left edge at ${left}`);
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
          const box = { w: window, h: 1000, scale, pad };
          const room = window - px(last('.mission-result', 'padding-right', false), box);
          const card = Math.min(Number(whole), (Number(share) / 100) * room);
          const right = (room + card) / 2;
          const log = logBox(box).left;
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
    // Where the log reaches across the window there is no side to stand clear on.
    assert.equal(last('.mission-result', 'padding-right', true), '0');
  });

  it('stays inside its share of the height, however large it is drawn', () => {
    // §2: at most 18% of the screen, padding and all, the border apart.
    for (const w of [900, 1280]) {
      for (const scale of [0.75, 1, 1.3, 2]) {
        for (const pad of [0, 13]) {
          const { top, foot } = logBox({ w, h: 1000, scale, pad });
          const height = foot - top - 2 * scale;
          assert.ok(height <= 180.01, `${w} px wide at ${scale}: ${height} of 1,000`);
        }
      }
    }
  });

  it('never stand one log on the other, at the largest scale a window draws', () => {
    // §11 holds the scale so that a window keeps 688 units of height. The chrome
    // is 314 of them, and the two logs take 48% of the window between them (§2).
    // Held to half the window by the console and the hint line alone, the scale
    // once grew until the mission log's head was over the contact log's foot.
    for (const h of [500, 516, 600, 688, 720, 768, 900, 1080, 1200, 1376, 1440, 2000]) {
      const scale = heldUiScale(2, h);
      for (const pad of bands('--dress-band')) {
        const at = { w: 1440, h, scale, pad };
        const { top } = logBox(at);
        const contacts = px(last('.contact-log', 'max-height', false), at) + 2 * pad + 2;
        const foot = drawn('.contact-log', 'top', at) + contacts * scale;
        assert.ok(top > foot, `${h} px at ${scale.toFixed(2)}, padded by ${pad}: ${top}, ${foot}`);
      }
    }
  });

  it('never meet the depth ladder, its names or its readout (#2222)', () => {
    // §8 wants the readout on screen whenever a hull is in hand, and it runs
    // right as far as its line does, so a panel over its columns has to end
    // above it whatever it says. The contact log is not drawn at these widths.
    assert.equal(last('.contact-log', 'display', true), 'none');
    assert.equal(last('[data-dress] .objectives', '--dress-pad', false), 'var(--dress-band-small)');
    const names = RIBBON_LABEL_X + RIBBON_LABEL_ROOM;
    for (const at of narrowWindows()) {
      const readout = at.h - (CONSOLE_HEIGHT + READOUT_RISE) * at.scale;
      for (const pad of bands('--dress-band')) {
        const log = logBox({ ...at, pad });
        assert.ok(log.left > names * at.scale, `${at.said}: the log's edge at ${log.left}`);
        assert.ok(log.foot < readout, `${at.said}: the log's foot at ${log.foot}, over ${readout}`);
        assert.ok(log.right - log.left > 100 * at.scale, `${at.said}: a column to read in`);
      }
      for (const pad of bands('--dress-band-small')) {
        const orders = ordersBox({ ...at, pad });
        assert.ok(orders.left > names * at.scale, `${at.said}: the orders' edge at ${orders.left}`);
        assert.ok(orders.foot < readout, `${at.said}: the orders end at ${orders.foot}`);
      }
    }
  });

  it("keep the log's head off the orders panel's foot, at every scale (#2222)", () => {
    // A row past the orders panel's cap can be scrolled to, and one under the
    // log cannot, so the log stands under that panel however tall it is drawn.
    const pad = Math.max(...bands('--dress-band'));
    for (const at of narrowWindows()) {
      if (at.h < 420) continue;
      const orders = ordersBox({ ...at, pad: Math.max(...bands('--dress-band-small')) });
      const head = drawn('.objectives', 'top', at);
      for (const share of [0.25, 0.5, 0.75, 1]) {
        const foot = head + share * (orders.foot - head);
        const log = logBox({ ...at, pad, foot });
        assert.ok(log.top > foot, `${at.said}, ${share} of its cap: ${log.top} over ${foot}`);
        // The title is 29 units, and a speaker over one line of speech 45 at most.
        const inside = (log.foot - log.top) / at.scale - 2 * pad - 2;
        assert.ok(inside >= 74 - 0.01, `${at.said}: ${inside} units inside the log`);
      }
    }
  });

  it('end inside the window, the orders panel at every type it steps down to (#2341)', () => {
    // Its width is magnified by the zoom, and grows as its type yields.
    for (const at of narrowWindows()) {
      const base = panelType(at.scale);
      const floor = Math.min(base, PANEL_TYPE_FLOOR / at.scale);
      for (const pad of bands('--dress-band-small')) {
        for (const type of [base, (base + floor) / 2, floor]) {
          const { left, right } = ordersBox({ ...at, pad, type });
          const said = `${at.said}, type ${type.toFixed(2)}, padded by ${pad}: ${right}`;
          assert.ok(right <= at.w - 10 * at.scale + 0.01, said);
          // And it is still a column to read in, not the share a scale divided twice.
          assert.ok(right - left > 100 * at.scale, said);
        }
      }
    }
    // The header's two parts do not fit side by side in the narrowest column.
    assert.equal(
      last('.objectives-title', 'flex-wrap', true),
      'wrap',
      'nor does its header run out'
    );
  });

  it('leave a status word and its counter room side by side in every window (#2341)', () => {
    // A row's track may go under its word (`min-width: 0`), so nothing but the
    // room keeps `12 of 30 s` off the end of `BUDGET`. Their advances are
    // Chromium's, in em, the widest of the four navies' faces; the row spends 16
    // on its padding, 14 on its icon and 8 at each of three gaps.
    const longest = 4.65 + 4.63;
    const size = (cell: string, at: At): number =>
      px(
        last(cell, 'font-size', true).replace(/([\d.]+)rem/g, (_, n) => `${Number(n) * 16}px`),
        at
      );
    for (const at of narrowWindows()) {
      const base = panelType(at.scale);
      for (const pad of bands('--dress-band-small')) {
        for (const type of [base, Math.min(base, PANEL_TYPE_FLOOR / at.scale)]) {
          const here = { ...at, pad, type };
          const room = px(last('.objectives', 'width', true), here) - 16 - 14 - 3 * 8;
          const word = size('.objectives-status', here);
          assert.equal(size('.objectives-progress', here), word, 'one size on one line');
          assert.equal(size('.objectives-clock', here), word, 'one size on one line');
          const said = `${at.said}, type ${type.toFixed(2)}, padded by ${pad}`;
          // What the tracks fall short by, the words take out of the gap between them.
          const gap = 8 - Math.max(0, longest * word - room);
          assert.ok(gap >= 4, `${said}: ${gap} between a word and its counter`);
        }
      }
    }
  });

  it('give the orders panel all the room but the least log (#2341)', () => {
    // §2: the window's height in HUD units less 426, and no share of the window.
    for (const at of narrowWindows()) {
      const cap = ordersBox(at).foot / at.scale - 74 - 2;
      const room = Math.max(100, at.h / at.scale - 426);
      assert.ok(Math.abs(cap - room) < 0.01, `${at.said}: ${cap}, not ${room}`);
    }
  });

  it('take no height from the log for orders that leave it room (#2341)', () => {
    // The log's own share is 18% (§2). A panel's foot at 200 of 1,000 is far over it.
    for (const scale of [0.75, 1, 1.25]) {
      const { top, foot } = logBox({ w: 800, h: 1000, scale, pad: 0, foot: 200 });
      assert.ok(Math.abs(foot - top - 2 * scale - 180) < 0.01, `at ${scale}: ${foot - top}`);
    }
  });

  it('keep an orders panel in a window too short for both (#2222)', () => {
    const at = { w: 844, h: 390, scale: heldUiScale(1, 390), pad: 0 };
    assert.ok(ordersBox(at).foot / at.scale - 74 - 2 >= 100, 'a title and a row');
  });
});
