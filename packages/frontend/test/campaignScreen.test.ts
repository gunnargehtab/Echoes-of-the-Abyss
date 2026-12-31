/**
 * The campaign board (#494) — docs/ui-ux.md §14, "The campaign board".
 *
 * `campaignBoard.ts` decides what is on the board and `riftChart.ts` decides
 * where each slot stands; both have suites already, and neither can see the
 * screen wired to them. What is left for this file is everything §14 asks of
 * the *rendering*, and nearly all of it is accessibility rather than looks:
 *
 * - **`aria-disabled`, never `disabled`.** §14 is explicit that `disabled`
 *   would take a slot out of the tab order and out of most of what a screen
 *   reader will let a user do with it, which on a board is a slot that has
 *   vanished rather than one that is dimmed.
 * - **One tab stop for the whole board**, with a roving `tabindex` inside it,
 *   so Tab leaves for the back control rather than walking twenty-nine slots.
 * - **Entering lands on a door that opens**, and mounting does not steal the
 *   focus from the screen the player arrived from.
 * - **The chart is decorative** and loses nothing by it, because every fact on
 *   it is also in a slot's accessible name.
 *
 * And one thing that is not accessibility, held here because it is this
 * screen's words and this screen's rules together that keep it:
 *
 * - **Lighting a slot moves nothing.** The caption's words change with the slot
 *   that is lit, the pane is centred, and a caption that grew with them moved
 *   the whole board out from under the pointer (#2529).
 *
 * None of these is visible in a screenshot, which is why they are here. What a
 * slot looks like in its three treatments is `docs/graphics-standards.md`'s.
 *
 * **The drawing on this screen is deliberately not tested, and the gap is not
 * an oversight.** `RiftChart.tsx` and `FactionGlyph.tsx` — and `MouthMark.tsx`
 * on the title screen, and `main.tsx`, which is four lines of bootstrap — are
 * SVG whose geometry is already pinned where it matters, by `riftChart.test.ts`
 * and `glyph.test.ts`. A test that walked their paths would be a test of
 * markup, and this repository keeps screenshots for how things look. What is
 * checked of the chart here is only what the *board* promises about it: that it
 * is hidden from a screen reader, and that one mark is lit at a time.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement } from 'react';
import type { ReactTestInstance, ReactTestRendererJSON } from 'react-test-renderer';
import { MISSION_HEADERS, PROLOGUE_SORROWGATE_HEADER } from '@echoes/shared';
import './support/headless.ts';
import { APP_CSS, parseCss, rulesTargeting, type Node } from './support/cssBox.ts';
import { click, render, type Rendered } from './support/screen.ts';
import { CampaignScreen } from '../src/menu/CampaignScreen.tsx';
import { groundFor, groundLine } from '../src/menu/riftChart.ts';

/** The prologue's slot title, as docs/campaign.md §3 gives it. */
const PROLOGUE = 'Prologue — Sorrowgate';

interface Doors {
  selected: string[];
  records: number;
  backs: number;
}

/** The doors of a player who has not finished the prologue. */
const prologueOnly = (missionId: string) => missionId === PROLOGUE_SORROWGATE_HEADER.id;

/** The board, read against a history of finished missions, with every door open unless told. */
async function board(
  played: readonly string[] = [],
  isUnlocked: (missionId: string) => boolean = () => true
): Promise<{ view: Rendered; doors: Doors }> {
  const doors: Doors = { selected: [], records: 0, backs: 0 };
  const view = await render(
    createElement(CampaignScreen, {
      hasPlayed: (missionId: string) => played.includes(missionId),
      isUnlocked,
      onSelect: (missionId: string) => doors.selected.push(missionId),
      onRecord: () => doors.records++,
      onBack: () => doors.backs++,
    })
  );
  return { view, doors };
}

/** Every slot on the board, in document order. */
function slots(view: Rendered) {
  return view.allByClass('campaign-slot');
}

/** The title of the one slot holding the board's single tab stop. */
function tabStop(view: Rendered): string {
  const current = slots(view).filter((slot) => slot.props.tabIndex === 0);
  assert.equal(current.length, 1, 'exactly one slot is in the tab order');
  return String(current[0]!.findByProps({ className: 'campaign-slot-title' }).props.children);
}

/** Put the pointer on a slot, or take it off. */
async function point(view: Rendered, slot: ReactTestInstance, on: boolean): Promise<void> {
  const { onMouseEnter, onMouseLeave } = slot.props as Record<string, (() => void) | undefined>;
  await view.act(() => (on ? onMouseEnter : onMouseLeave)?.());
}

/** The words of one reading in the chart's caption, by the class each part is set in. */
function words(reading: ReactTestInstance, part: string): string {
  return [reading.findByProps({ className: `campaign-chart-${part}` }).props.children]
    .flat()
    .join('');
}

/** The one reading the caption draws: the lit slot's. */
const drawn = (view: Rendered) => view.byClass('campaign-chart-reading-lit');

/** Press a key on the grid, as a player traversing the board would. */
async function arrow(view: Rendered, key: string): Promise<void> {
  const grid = view.byClass('campaign-board');
  await view.act(() => {
    (grid.props as { onKeyDown?: (event: unknown) => void }).onKeyDown?.({
      key,
      preventDefault() {},
    });
  });
}

describe('the campaign board: what is on it', () => {
  it('draws campaign.md §1’s count, with the prologue once rather than four times', async () => {
    // §14: "The prologue is one slot spanning the four rather than a first
    // slot repeated in each … drawing it four times would draw a mission that
    // does not exist three times."
    const { view } = await board();
    try {
      assert.equal(slots(view).length, 29, 'one prologue and four columns of seven');
      const prologues = view
        .allByClass('campaign-slot-title')
        .filter((title) => String(title.props.children) === PROLOGUE);
      assert.equal(prologues.length, 1);
      assert.equal(view.allByClass('campaign-cell-lane').length, 1, 'and it spans the four');
    } finally {
      await view.unmount();
    }
  });

  it('names four campaigns whose heads open nothing', async () => {
    // §14, "Keyboard": "A column head is not a stop — it names a campaign, it
    // does not open one." So it carries its commander line and no control.
    const { view } = await board();
    try {
      const heads = view.allByClass('campaign-head');
      assert.equal(heads.length, 4);
      for (const head of heads) {
        assert.equal(head.props.role, 'columnheader');
        assert.equal(head.findAll((node) => node.type === 'button').length, 0);
      }
    } finally {
      await view.unmount();
    }
  });
});

describe('the campaign board: dimmed is not unreachable', () => {
  it('never puts a slot on a DOM `disabled`, whatever state it is in', async () => {
    // §14: "On the board a slot is `aria-disabled=\"true\"` and never
    // `disabled`" — focusable, announced with its reason, inert on activation.
    //
    // Read before the prologue, where twenty-eight of them do not open: a
    // `disabled` appearing on this screen is one keystroke away in the JSX and
    // would silently delete those twenty-eight for a keyboard.
    const { view } = await board([], prologueOnly);
    try {
      assert.deepEqual(
        slots(view).map((slot) => slot.props['aria-disabled']),
        [undefined, ...Array<boolean>(28).fill(true)]
      );
      for (const slot of slots(view)) {
        assert.equal(
          (slot.props as { disabled?: boolean }).disabled,
          undefined,
          'every slot stays reachable, dimmed or not'
        );
      }
      assert.equal(
        view.root.findAll((node) => node.type === 'button' && node.props.disabled === true).length,
        0
      );
    } finally {
      await view.unmount();
    }
  });

  it('reads the state and the ground into every slot’s accessible name', async () => {
    // §14, "The chart": "Every fact on it is also in the slot's accessible
    // name, after the state: *Available · The Kell Shoulder · 340 m · the
    // plateaus' water*." That sentence is what lets the chart be `aria-hidden`
    // without costing anybody a fact, so it is checked here rather than
    // assumed.
    const { view } = await board([PROLOGUE_SORROWGATE_HEADER.id]);
    try {
      const ground = groundFor(PROLOGUE_SORROWGATE_HEADER.mapId);
      assert.ok(ground !== undefined, 'the prologue stands on a ground the chart knows');
      const name = String(view.allByClass('campaign-slot-state')[0]!.props.children);
      assert.equal(name, `Played · ${groundLine(ground)}`);

      const states = view
        .allByClass('campaign-slot-state')
        .map((node) => String(node.props.children).split(' · ')[0]);
      assert.equal(states.length, 29, 'every slot says what it is, not only the dimmed ones');
      assert.deepEqual(
        [...new Set(states.slice(1))],
        ['Available'],
        'and one played mission does not change what the others are'
      );
    } finally {
      await view.unmount();
    }
  });

  it('says what opens a locked slot, to the pointer, to a key and to a reader (#2473)', async () => {
    // §14, "The four states a slot can be in": a locked slot stays on the
    // board and says what it waits for. Nothing it says may need a click.
    const { view, doors } = await board([], prologueOnly);
    try {
      const reason = 'Locked. Finish the prologue, Sorrowgate, to open it. Any result counts.';
      const locks = () => drawn(view).findAllByProps({ className: 'campaign-chart-lock' });
      assert.equal(locks().length, 0, 'the prologue waits for nothing');

      const [, ...locked] = slots(view);
      for (const slot of locked) {
        const state = slot.findByProps({ className: 'campaign-slot-state' }).props.children;
        assert.ok(String(state).startsWith(`${reason} · `), String(state));
        await point(view, slot, true);
        assert.equal(words(drawn(view), 'lock'), reason, 'under the pointer');
        await point(view, slot, false);
        await view.act(() => (slot.props as { onClick?: () => void }).onClick?.());
      }
      assert.deepEqual(doors.selected, [], 'and no press opened one');

      await arrow(view, 'ArrowDown');
      assert.equal(words(drawn(view), 'lock'), reason, 'and under a key');
    } finally {
      await view.unmount();
    }
  });

  it('carries every slot’s line in its name, and draws only the lit one’s', async () => {
    // §14 since #720: the board stopped *drawing* a slot's line, because
    // twenty-nine of them is 1,117 px against an 852 px screen and §2 does not
    // let a board scroll. What it may not do is stop *carrying* it — the line
    // is inside the button either way, so a reader's name is unchanged and the
    // chart stays `aria-hidden` honestly. This is the half a screenshot cannot
    // check and the half most likely to be lost in a later tidy-up.
    const { view } = await board([]);
    try {
      const lines = view.allByClass('campaign-slot-line');
      assert.equal(lines.length, 29, 'every slot still carries its line');
      for (const line of lines)
        assert.ok(String(line.props.children).length > 0, 'and none of them is empty');

      // Drawn exactly once, in the caption, for whichever slot is lit.
      const lit = words(drawn(view), 'line');
      assert.ok(
        lines.some((line) => String(line.props.children) === lit),
        'and the line the caption draws is a slot’s own, not a sentence written for it'
      );
    } finally {
      await view.unmount();
    }
  });

  it('keeps a played mission playable, with the tick added rather than substituted', async () => {
    // §14's state table: "Available's treatment, plus one cyan registration
    // tick in the corner. Cyan tells you; a played mission stays playable, so
    // it keeps the ask as well."
    const { view, doors } = await board([PROLOGUE_SORROWGATE_HEADER.id]);
    try {
      const prologue = slots(view)[0]!;
      assert.match(String(prologue.props.className), /campaign-slot-played/);
      const tick = prologue.findByProps({ className: 'campaign-slot-tick' });
      assert.equal(tick.props['aria-hidden'], 'true', 'the tick is ink, and the word carries it');

      await view.act(() => {
        (prologue.props as { onClick?: () => void }).onClick?.();
      });
      assert.deepEqual(doors.selected, [PROLOGUE_SORROWGATE_HEADER.id], 'and it still opens');
    } finally {
      await view.unmount();
    }
  });
});

describe('the campaign board: one tab stop, and the arrows inside it', () => {
  it('lands on a door that opens without taking focus from the screen behind', async () => {
    // Two rules at once, and they pull against each other: §14 wants the
    // board's first stop to be an openable slot, and mounting must not move
    // the player's focus — the board is a screen they arrived at, not a dialog
    // that interrupted them. The roving tabindex says where, `armed` says
    // whether to pull.
    const { view } = await board();
    try {
      assert.equal(tabStop(view), PROLOGUE, '§14: "the prologue, today"');
      assert.deepEqual(view.focuses(), [], 'and nothing was focused by rendering');
    } finally {
      await view.unmount();
    }
  });

  it('moves the stop with the arrows, and pulls focus once a key has been pressed', async () => {
    const { view } = await board();
    try {
      await arrow(view, 'ArrowDown');
      assert.notEqual(tabStop(view), PROLOGUE, 'Down left the lane for the first column');
      // Exactly one, and it is the slot the stop moved to. A roving tabindex
      // that moved the stop without the focus leaves a keyboard on the slot
      // the player just left; one that pulled focus more than once has taken
      // it somewhere they did not steer.
      assert.equal(view.focuses().length, 1, 'the first arrow pulled focus once');
      assert.ok(
        view.focused()?.name.includes(tabStop(view)),
        'and onto the slot it moved the stop to'
      );

      const first = tabStop(view);
      await arrow(view, 'ArrowRight');
      assert.notEqual(tabStop(view), first, 'Right crossed to the next campaign');
      assert.ok(view.focused()?.name.includes(tabStop(view)), 'focus followed it across');

      await arrow(view, 'Home');
      assert.equal(tabStop(view), PROLOGUE, 'Home is the prologue, the top of every column');
      assert.ok(view.focused()?.name.includes(PROLOGUE), 'and focus came back with it');
    } finally {
      await view.unmount();
    }
  });

  it('leaves a key the board does not claim to the browser', async () => {
    // `moveFocus` returns null for those, and the handler has to leave the
    // event alone rather than swallow it — Tab is how the player reaches the
    // back control, and a board that preventDefault'd it would trap them.
    const { view } = await board();
    let defaults = 0;
    try {
      const grid = view.byClass('campaign-board');
      await view.act(() => {
        (grid.props as { onKeyDown?: (event: unknown) => void }).onKeyDown?.({
          key: 'Tab',
          preventDefault: () => defaults++,
        });
      });
      assert.equal(defaults, 0);
      assert.equal(tabStop(view), PROLOGUE, 'and the stop did not move');
    } finally {
      await view.unmount();
    }
  });
});

describe('the campaign board: the chart beside it', () => {
  it('is decorative, because the slots already say everything on it', async () => {
    const { view } = await board();
    try {
      assert.equal(view.byClass('campaign-chart').props['aria-hidden'], 'true');
    } finally {
      await view.unmount();
    }
  });

  it('lights the hovered slot, else the focused one', async () => {
    // §14: "One mark is lit at a time — the hovered slot, else the focused one
    // … so the keyboard and the mouse read the same chart and the pointer's
    // last position never pins it."
    const { view } = await board();
    try {
      assert.equal(words(drawn(view), 'title'), PROLOGUE, 'the focused slot, with nothing hovered');

      const other = slots(view).at(-1)!;
      const title = String(other.findByProps({ className: 'campaign-slot-title' }).props.children);
      await point(view, other, true);
      assert.equal(words(drawn(view), 'title'), title);

      await point(view, other, false);
      assert.equal(
        words(drawn(view), 'title'),
        PROLOGUE,
        'and the pointer leaving gives the chart back to the keyboard'
      );
    } finally {
      await view.unmount();
    }
  });

  it('reads the lit slot’s ground at a reading size, in the chart’s own words', async () => {
    const { view } = await board();
    try {
      const ground = groundFor(PROLOGUE_SORROWGATE_HEADER.mapId)!;
      assert.equal(words(drawn(view), 'ground'), ground.name);
      assert.match(
        words(drawn(view), 'facts'),
        new RegExp(`m · ${ground.whose}$`),
        'the depth and whose water, as world-map.md §3 gives them'
      );
    } finally {
      await view.unmount();
    }
  });
});

/**
 * docs/ui-ux.md §14, "The caption keeps room for the longest line".
 *
 * Nothing here lays a page out, and a height worked out for one window would
 * say nothing of the next, since the caption's lines wrap by the window's
 * width. So the promise is held in what every layout is worked out *from*:
 * whichever slot is lit, the screen holds the same elements and the same words,
 * and all that changes is a class whose rules set no size. Then no layout of it
 * can differ, at any width, type size or UI scale, tight or loose.
 *
 * The pixels are read in a browser: docs/screenshots/issue-2529/still.mjs.
 */
describe('the campaign board: lighting a slot moves nothing', () => {
  const sheet = parseCss(APP_CSS);

  /**
   * What lighting a slot may set. Closed on purpose: a property that is not
   * here fails until somebody has said that it takes no room.
   */
  const PAINT = new Set([
    'visibility',
    'color',
    'opacity',
    'background',
    'border-color',
    'box-shadow',
    'outline',
    'outline-offset',
  ]);

  /** What takes a reading out of the caption's cell, or holds the cell to a height of its own. */
  const OUT_OF_ROOM = [
    'position',
    'float',
    'contain',
    'height',
    'min-height',
    'max-height',
    'block-size',
    'min-block-size',
    'max-block-size',
    'grid',
    'grid-template',
    'grid-template-rows',
    'grid-auto-rows',
    'grid-row',
    'grid-row-start',
    'grid-row-end',
    'grid-column',
    'grid-column-start',
    'grid-column-end',
  ];

  /** The classes a selector names. */
  const named = (selector: string): string[] =>
    [...selector.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((match) => match[1]!);

  /**
   * Every element and every word on the screen, in order, with the classes
   * beside them. Handlers and the roving `tabIndex` take no room and are left
   * out. So is what the chart draws: its box is its `viewBox`'s, however its
   * marks are lit.
   */
  function layout(view: Rendered): { holds: string[]; classes: string[][] } {
    const holds: string[] = [];
    const classes: string[][] = [];
    const walk = (node: ReactTestRendererJSON | string): void => {
      if (typeof node === 'string') {
        holds.push(node);
        classes.push([]);
        return;
      }
      const { className = '', tabIndex: _, ...props } = node.props as Record<string, unknown>;
      holds.push(`<${node.type}> ${JSON.stringify(props)}`);
      classes.push(String(className).split(' '));
      if (node.type !== 'svg') node.children?.forEach(walk);
    };
    walk(view.tree.toJSON() as ReactTestRendererJSON);
    return { holds, classes };
  }

  it('takes the same room whichever of the twenty-nine is lit (#2529)', async () => {
    // Before the prologue and after it: a locked slot's reading says one thing more.
    for (const isUnlocked of [undefined, prologueOnly]) await takesOneRoom(isUnlocked);
  });

  async function takesOneRoom(isUnlocked?: (missionId: string) => boolean): Promise<void> {
    const { view } = await board([], isUnlocked);
    try {
      const rest = layout(view);
      /** Each way the screen has stood lit, by its classes: one a slot, or a light did nothing. */
      const lit = new Set<string>();
      /** Every class that has come or gone with the light. */
      const changed = new Set<string>();
      const still = (title: string, by: string): void => {
        const now = layout(view);
        const at = now.holds.findIndex((held, i) => held !== rest.holds[i]);
        const where = `“${now.holds[at]}” where “${rest.holds[at]}” stood`;
        assert.equal(at, -1, `${title}, lit by ${by}, puts ${where}`);
        assert.equal(now.holds.length, rest.holds.length, `${title}, lit by ${by}`);
        now.classes.forEach((classes, i) => {
          for (const one of new Set([...classes, ...rest.classes[i]!])) {
            if (!classes.includes(one) || !rest.classes[i]!.includes(one)) changed.add(one);
          }
        });
        lit.add(`${by}: ${JSON.stringify(now.classes)}`);
      };

      for (const slot of slots(view)) {
        await point(view, slot, true);
        const title = slot.findByProps({ className: 'campaign-slot-title' }).props.children;
        still(String(title), 'the pointer');
        await point(view, slot, false);
      }
      // Down one column and up the next, so a key lights every slot too.
      still(tabStop(view), 'a key');
      const down = Array<string>(6).fill('ArrowDown');
      const up = Array<string>(6).fill('ArrowUp');
      const over = 'ArrowRight';
      for (const key of ['ArrowDown', ...down, over, ...up, over, ...down, over, ...up]) {
        await arrow(view, key);
        still(tabStop(view), 'a key');
      }
      assert.equal(lit.size, 2 * 29, 'the pointer and a key each lit every one');

      // The classes that changed only paint, and so does what a browser adds of
      // its own to anything on this screen the pointer or a key is on.
      const here = new Set(rest.classes.flat());
      for (const { selector, declarations } of sheet) {
        const lights = selector.split(',').filter((one) => {
          const names = named(one);
          const touched =
            /:(hover|active|focus)/.test(one) && names.every((name) => here.has(name));
          return touched || names.some((name) => changed.has(name));
        });
        if (lights.length === 0) continue;
        for (const [property] of declarations) {
          assert.ok(PAINT.has(property), `${lights.join().trim()} sets ${property}`);
        }
      }
    } finally {
      await view.unmount();
    }
  }

  it('keeps room in the caption for every reading, and draws only the lit one (#2529)', async () => {
    const { view } = await board();
    try {
      // One reading a slot, in the slot's own words, beside the one for a slot
      // that stands on no ground.
      const readings = view.allByClass('campaign-chart-reading');
      const both = (at: ReactTestInstance, title: string, line: string): string =>
        [title, line].map((className) => at.findByProps({ className }).props.children).join(': ');
      assert.equal(readings.length, 1 + 29, 'what stands in the caption at once');
      assert.deepEqual(
        readings
          .filter((one) => one.findAllByProps({ className: 'campaign-chart-line' }).length > 0)
          .map((one) => both(one, 'campaign-chart-title', 'campaign-chart-line'))
          .sort(),
        slots(view)
          .map((one) => both(one, 'campaign-slot-title', 'campaign-slot-line'))
          .sort()
      );

      // `position: relative` leaves an element its room, and the one rule that
      // could give it here names a sibling, which the reader cannot settle.
      const rules = sheet.map((rule) => ({
        ...rule,
        declarations: rule.declarations.filter((one) => one.join() !== 'position,relative'),
      }));
      const asked = new Set(['display', 'grid-area', 'visibility', ...OUT_OF_ROOM]);
      for (const tight of [false, true]) {
        /** Every value the sheet gives an element here, under a media query or not. */
        const given = (of: ReactTestInstance): ((...properties: string[]) => string[]) => {
          const line: Node[] = [];
          for (let node: ReactTestInstance | null = of; node !== null; node = node.parent) {
            if (typeof node.type !== 'string') continue;
            const classes = String((node.props as { className?: string }).className).split(' ');
            if (tight && classes.includes('menu-panel')) classes.push('tight');
            line.unshift({ tag: node.type, classes });
          }
          const element = { ...line.pop()!, ancestors: line };
          const set = rulesTargeting(rules, element, asked).flatMap((rule) => rule.declarations);
          return (...properties) =>
            set.filter(([name]) => properties.includes(name)).map((one) => one.join(': '));
        };

        const what = tight ? 'in the tight layout' : 'in the loose layout';
        const caption = given(view.byClass('campaign-chart-caption'));
        assert.deepEqual(caption('display'), ['display: grid'], what);
        assert.deepEqual(
          caption(...OUT_OF_ROOM),
          [],
          `the caption's height is its cell's, ${what}`
        );
        for (const one of readings) {
          const reading = given(one);
          assert.deepEqual(reading('grid-area'), ['grid-area: 1 / 1'], `one cell, ${what}`);
          assert.deepEqual(reading('display'), ['display: flex'], `and laid out in it, ${what}`);
          assert.deepEqual(reading(...OUT_OF_ROOM), [], `a reading keeps its room, ${what}`);
          assert.equal(
            reading('visibility').at(-1),
            `visibility: ${one === drawn(view) ? 'visible' : 'hidden'}`,
            `the lit reading is drawn and it alone, ${what}`
          );
        }
      }
    } finally {
      await view.unmount();
    }
  });
});

describe('the campaign board: what commits, and what comes back', () => {
  it('opens the briefing rather than a match', async () => {
    // §14, "What commits, and what comes back": activating a slot commits to
    // the briefing, never to a match. The board hands over a mission id and
    // nothing else — no map, no room, no seat.
    const { view, doors } = await board();
    try {
      const ledger = slots(view)[1]!;
      await view.act(() => {
        (ledger.props as { onClick?: () => void }).onClick?.();
      });
      assert.equal(doors.selected.length, 1);
      assert.ok(
        MISSION_HEADERS.some((header) => header.id === doors.selected[0]),
        'and it is a mission the catalogue actually holds'
      );
    } finally {
      await view.unmount();
    }
  });

  it('carries the two doors out: the record between missions, and back', async () => {
    const { view, doors } = await board();
    try {
      await click(view, 'The record');
      assert.deepEqual([doors.records, doors.backs, doors.selected.length], [1, 0, 0]);
      await click(view, 'Back');
      assert.deepEqual([doors.records, doors.backs], [1, 1]);
    } finally {
      await view.unmount();
    }
  });
});
