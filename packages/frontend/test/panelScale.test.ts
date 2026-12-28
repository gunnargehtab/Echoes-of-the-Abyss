import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HUD_DRESS } from '../src/game/hudDress.ts';
import { CONSOLE_HEIGHT, heldUiScale } from '../src/game/uiScale.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';

/** Each top-level selector's declarations, every rule for it merged in order. */
function declarationsBySelector(): Map<string, Array<[string, string]>> {
  const out = new Map<string, Array<[string, string]>>();
  for (const rule of parseCss(APP_CSS)) {
    if (rule.condition !== null) continue;
    out.set(rule.selector, [...(out.get(rule.selector) ?? []), ...rule.declarations]);
  }
  return out;
}

const OFFSETS = new Set(['left', 'right', 'top', 'bottom']);
const scales = (value: string) => value.includes('var(--ui-scale');

/**
 * docs/ui-ux.md §11: the UI scale moves "every DOM panel" with the Pixi HUD.
 * A panel whose offsets follow the scale but whose type does not is anchored
 * at 200% and drawn at 100%, which is what #1969 found on MOVE 3D. Read off
 * every rule rather than a list of panels, so a new panel is held too.
 */
describe('DOM panels under the UI scale', () => {
  it('scales the type of every panel the UI scale anchors', () => {
    const anchored = [...declarationsBySelector()].filter(([, decls]) =>
      decls.some(([property, value]) => OFFSETS.has(property) && scales(value))
    );
    assert.ok(anchored.length >= 3, `the panels were found (${anchored.length})`);
    const unscaled = anchored
      .filter(
        ([, decls]) =>
          !decls.some(
            ([property, value]) =>
              (property === 'transform' || property === 'font-size' || property === 'font') &&
              scales(value)
          )
      )
      .map(([selector]) => selector);
    assert.deepEqual(unscaled, [], 'anchored by the scale, drawn at 100%');
  });

  it('zooms the three floating panels whole, and scales no length of theirs twice (#2344)', () => {
    // A `zoom` multiplies every length its element declares and every window
    // share with them, so an offset that named the scale would take it twice,
    // and a share of the window that did not divide by it would grow past it.
    const rules = parseCss(APP_CSS);
    for (const panel of ['.contact-log', '.objectives', '.mission-log']) {
      const own = rules.filter((rule) => rule.selector.split(',').some((s) => s.trim() === panel));
      const said = own.flatMap((rule) => rule.declarations);
      assert.deepEqual(
        said.filter(([property]) => property === 'zoom').map(([, value]) => value),
        ['var(--ui-scale, 1)'],
        `${panel} takes the scale, once`
      );
      const offsets = said.filter(([property]) => OFFSETS.has(property));
      assert.equal(offsets.length, 2, `${panel} is anchored to a corner`);
      for (const [property, value] of offsets) {
        assert.ok(!scales(value), `${panel} { ${property}: ${value} } takes the scale twice`);
      }
      for (const [property, value] of said) {
        if (!scales(value) || property === 'zoom') continue;
        assert.doesNotMatch(value, /\* var\(--ui-scale/, `${panel} { ${property}: ${value} }`);
      }
    }
  });
});

/**
 * A length App.css writes for the MOVE 3D panel, in px, at a UI scale and a
 * window height. Handles the `calc()` sums, products and quotients that rule
 * uses and throws on anything else, so a rewrite cannot pass by being unread.
 */
function lengthPx(value: string, uiScale: number, vh: number): number {
  const resolved = value
    .replace(/var\(--ui-scale(?:,\s*[^)]*)?\)/g, String(uiScale))
    .replace(/var\(--console-units\)/g, String(CONSOLE_HEIGHT))
    .replace(/(\d+(?:\.\d+)?)vh/g, (_, n: string) => String((Number(n) / 100) * vh))
    .replace(/(\d+(?:\.\d+)?)px/g, '$1');
  const body = /^calc\((.*)\)$/.exec(resolved)?.[1] ?? resolved;
  assert.match(body, /^[\d.\s+\-*/()]+$/, `\`${value}\` reads as arithmetic`);
  return Function(`return (${body});`)() as number;
}

/**
 * docs/ui-ux.md §11: MOVE 3D magnifies whole, as the logs do, because it
 * scrolls, and its top stays where 100% puts it.
 */
describe('MOVE 3D preview under the UI scale', () => {
  const decls = new Map(declarationsBySelector().get('.move-preview'));

  it('magnifies whole from its bottom-left corner', () => {
    assert.equal(decls.get('transform'), 'scale(var(--ui-scale, 1))');
    assert.equal(decls.get('transform-origin'), 'bottom left');
    // Its controls ride the transform; a font size of its own would scale twice.
    assert.equal(decls.get('font'), 'inherit');
    assert.equal(decls.get('overflow'), 'auto', 'it scrolls, which is why it is the logs’ case');
  });

  it("stands its foot on the console's edge", () => {
    assert.equal(lengthPx(decls.get('bottom')!, 1.5, 900), CONSOLE_HEIGHT * 1.5);
  });

  for (const uiScale of [0.75, 1, 1.5, 2]) {
    it(`keeps its top 215 units down at ${uiScale * 100}%`, () => {
      for (const vh of [768, 900, 1200]) {
        const bottom = lengthPx(decls.get('bottom')!, uiScale, vh);
        // A transform draws the capped box at the scale, from its foot.
        const magnified = scales(decls.get('transform') ?? '') ? uiScale : 1;
        const drawn = lengthPx(decls.get('max-height')!, uiScale, vh) * magnified;
        const top = vh - bottom - drawn;
        assert.ok(Math.abs(top - 215 * uiScale) < 1e-9, `top at ${top} px of ${vh}`);
      }
    });
  }
});

/**
 * docs/ui-ux.md §12.5, "A menu fits its window": at the largest UI scale a
 * window holds, every face of the esc menu fits a window of 16:10 or wider.
 * `docs/screenshots/menu-glass/fit.mjs` measures that in a browser. What it
 * rests on is held here, since the scale's limit (§11) is what makes it so:
 * Settings fits as three columns there, and as two it ran up to 86 px over.
 */
describe('the esc menu at the largest UI scale', () => {
  it('keeps Settings on three columns in every window it promises to fit', () => {
    const rules = declarationsBySelector();
    const read = (selector: string, property: string): string => {
      const value = new Map(rules.get(selector)).get(property);
      assert.ok(value !== undefined, `${selector} sets ${property}`);
      return value;
    };
    const rem = (value: string): number => {
      const [, n] = /^([\d.]+)rem$/.exec(value) ?? [];
      assert.ok(n !== undefined, `\`${value}\` reads as rem`);
      return Number(n) * 16;
    };
    const tight = '.menu-panel.tight .menu-settings';
    const [count, least] = read(tight, 'columns').split(' ') as [string, string];
    const gap = rem(read(tight, 'column-gap'));
    const [, widest] = /^min\((\d+)px, 100%\)$/.exec(
      read('.menu-panel.tight.menu-panel-settings', 'width')
    )!;
    // Its sides' padding, past the navy's rim band.
    const [, side] = /calc\(var\(--dress-band\) \+ (\d+)px\)$/.exec(
      read('.menu-panel.tight', 'padding')
    )!;
    assert.equal(read('.esc-menu .menu-panel', 'zoom'), 'var(--ui-scale, 1)', 'the premise');
    assert.equal(count, '3');
    for (const { name, glass } of Object.values(HUD_DRESS)) {
      if (glass === null) continue;
      for (let height = 720; height <= 1600; height += 1) {
        const width = Math.max(1280, Math.ceil(1.6 * height));
        const pane = (width - 2 * rem(read('.menu-screen', 'padding'))) / heldUiScale(2, height);
        const inside = Math.min(Number(widest), pane) - 2 * (glass.band + Number(side));
        const fit = Math.floor((inside + gap) / (rem(least) + gap));
        assert.ok(fit >= 3, `${name}, ${width} by ${height}: ${fit} columns in ${inside}`);
      }
    }
  });
});
