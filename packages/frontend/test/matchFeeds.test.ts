/**
 * The two in-match feeds (#494) — docs/ui-ux.md §10 and
 * docs/mission-sorrowgate.md §12.
 *
 * They are two components rather than one because they are two different
 * records, and that is the design decision worth holding. The contact log is
 * what *this player heard*, and its value is that every row in it was earned;
 * a scripted line is not a detection, and interleaving the two would dilute
 * the one artefact the game asks a player to reason over afterwards. So they
 * are tested together, in one file, precisely because the interesting rules
 * are the ones they share and the ones they must not.
 *
 * What they share: one clock. §10's `T+mm:ss` sits on both, because the feeds
 * sit side by side and a player reads across them. `MissionLog` spells that
 * format out a second time instead of importing `clock.ts`, so the two can
 * drift, and nothing was watching. This file watches.
 *
 * Neither of these is a test of how a row looks — that is a screenshot's job.
 * They are tests of what a row is allowed to claim.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createElement, useLayoutEffect, type ReactElement } from 'react';
import type { ReactTestInstance } from 'react-test-renderer';
import { ResolutionTier, SIM, type MissionLine } from '@echoes/shared';
import { clearStorage, installStorage } from './support/headless.ts';
import { click, render, type FocusableNode, type Rendered } from './support/screen.ts';
import { ContactLog } from '../src/game/ContactLog.tsx';
import { MissionLog } from '../src/game/MissionLog.tsx';
import { stamp } from '../src/game/clock.ts';
import type { ContactLogEntry } from '../src/game/EchoRenderer.ts';

function entry(over: Partial<ContactLogEntry> = {}): ContactLogEntry {
  return {
    id: 'c-1',
    tick: 4 * 60 * SIM.TICK_HZ + 12 * SIM.TICK_HZ,
    tier: ResolutionTier.Contact,
    fresh: true,
    label: 'contact',
    ...over,
  };
}

function line(over: Partial<MissionLine> = {}): MissionLine {
  return {
    tick: 9 * 60 * SIM.TICK_HZ,
    speaker: 'Marr',
    text: 'They are still in the chamber.',
    voice: 'plateaus',
    speakerId: 'marr',
    ...over,
  };
}

interface Focused {
  at: Array<[number, number]>;
}

async function contactLog(
  entries: ContactLogEntry[]
): Promise<{ view: Rendered; focused: Focused }> {
  const focused: Focused = { at: [] };
  const view = await render(
    createElement(ContactLog, { entries, onFocus: (x, y) => focused.at.push([x, y]) })
  );
  return { view, focused };
}

/**
 * The text a cell renders, as a copied row would carry it. The detail is its
 * tokens in spans with the separator between them as text (#1893), so this
 * walks what was rendered and joins it with nothing: the separator is already
 * in the tree.
 */
function textOf(node: ReactTestInstance | string | undefined): string {
  if (node === undefined) return '';
  if (typeof node === 'string') return node;
  return node.children.map(textOf).join('');
}

/** The four columns of one row, in the order §10's sample prints them. */
function columns(view: Rendered, index = 0): string[] {
  const pick = (className: string): string => textOf(view.allByClass(className)[index]);
  return [
    pick('contact-log-time'),
    pick('contact-log-tier'),
    pick('contact-log-label'),
    pick('contact-log-detail'),
  ];
}

describe('the contact log: the accessible mirror of the audio channel', () => {
  it('is a live log region, because §11 owes a mute player every detection', async () => {
    const { view } = await contactLog([entry()]);
    try {
      const list = view.byClass('contact-log-entries');
      assert.equal(list.props.role, 'log', 'entries append; they are never rewritten');
      assert.equal(list.props['aria-live'], 'polite');
    } finally {
      await view.unmount();
    }
  });

  it('says it is empty rather than drawing nothing at all', async () => {
    const { view } = await contactLog([]);
    try {
      assert.ok(view.shows('no contacts'));
    } finally {
      await view.unmount();
    }
  });
});

describe('the contact log: a row claims exactly what was sent', () => {
  it('admits it has no bearing rather than inventing one', async () => {
    // §10's first sample row. Tier 1 carries the listener's own position, not
    // the emitter's, so there is no direction in the report.
    const { view } = await contactLog([entry({ tier: ResolutionTier.Contact })]);
    try {
      assert.deepEqual(columns(view), ['T+04:12', 'HEARD', 'contact', 'bearing unknown']);
    } finally {
      await view.unmount();
    }
  });

  it('gives the "you were pinged" row a direction and nothing else', async () => {
    // §10's third sample row: the server sent a bearing and no position, under
    // the `---` tier the log reserves for events that are not detections.
    const { view } = await contactLog([
      entry({ tier: ResolutionTier.Silent, label: 'you were pinged', bearingDeg: 70 }),
    ]);
    try {
      const [, tier, label, detail] = columns(view);
      assert.equal(tier, '---');
      assert.equal(label, 'you were pinged');
      assert.equal(detail, 'bearing 070°', 'zero-padded, so the digit count never shifts (§3)');
    } finally {
      await view.unmount();
    }
  });

  it('rounds a range to the nearest hundred metres, groups its thousands and tildes it', async () => {
    // Range is blurred at Tier 2 by design and exact at 3+. The tilde is on
    // both because a player should not have to remember which they are reading.
    // §10's sample rows group thousands, `~2,100 m`, as the depth readout
    // does (#1903); a range under a kilometre has no comma.
    const { view } = await contactLog([
      entry({ id: 'a', tier: ResolutionTier.Bearing, bearingDeg: 245, rangeM: 1437 }),
      entry({ id: 'b', tier: ResolutionTier.Classification, bearingDeg: 118, rangeM: 2149 }),
      entry({ id: 'c', tier: ResolutionTier.Bearing, bearingDeg: 9, rangeM: 640 }),
      entry({ id: 'd', tier: ResolutionTier.Bearing, bearingDeg: 300, rangeM: 12_480 }),
    ]);
    try {
      assert.equal(columns(view, 0)[3], 'bearing 245°   ~1,400 m');
      assert.equal(columns(view, 1)[3], 'bearing 118°   ~2,100 m');
      assert.equal(columns(view, 2)[3], 'bearing 009°   ~600 m');
      assert.equal(columns(view, 3)[3], 'bearing 300°   ~12,500 m');
    } finally {
      await view.unmount();
    }
  });

  it('keeps a mark off the tier ramp and spends its range column on the fade', async () => {
    // docs/ui-ux.md §10 and §5: a mark is the past rather than the present, so
    // it is not a worse Tier 1 — it is a different kind of thing, and "past and
    // present must never share an ink". How far away a stain is says little;
    // watching it fade is the whole reading.
    const { view } = await contactLog([
      entry({ label: 'industrial hum', bearingDeg: 310, rangeM: 900, mark: true }),
    ]);
    try {
      const [, tier, label, detail] = columns(view);
      assert.equal(tier, 'MARK', 'not HEARD, though it arrived carrying a tier');
      assert.equal(label, 'industrial hum', 'named in systems-echo.md §7’s own words');
      assert.equal(detail, 'bearing 310°   decaying', 'and never a distance');
      assert.match(
        String(view.byClass('contact-log-row').props.className),
        /\bmark\b/,
        'and it takes the residue layer’s ink rather than a rung of the ramp'
      );
    } finally {
      await view.unmount();
    }
  });

  it('names each tier in the player’s words, never by its number', async () => {
    // §10's tier column. A gloss asks for a contact "with a bearing" or counts
    // how long a hull "has been classified", and the exposure rows say `they
    // have you tracked`: the column has to be one a gloss can point at (#1886).
    const tiers = [
      ResolutionTier.Contact,
      ResolutionTier.Bearing,
      ResolutionTier.Classification,
      ResolutionTier.Track,
    ];
    const { view } = await contactLog(
      tiers.map((tier, i) => entry({ id: `t-${tier}`, tier, bearingDeg: i * 90 }))
    );
    try {
      const words = tiers.map((_, i) => columns(view, i)[1]);
      assert.deepEqual(words, ['HEARD', 'BEARING', 'CLASSIFIED', 'TRACKED']);
      for (const word of words) assert.doesNotMatch(word, /TIER|\d/, 'no number to decode');
    } finally {
      await view.unmount();
    }
  });
});

describe('the contact log: where a row may send the camera', () => {
  it('focuses only where a position was actually reported', async () => {
    const { view, focused } = await contactLog([
      entry({ id: 'placed', bearingDeg: 118, rangeM: 2100, focusX: 900, focusY: -240 }),
      entry({ id: 'bearing-only', tier: ResolutionTier.Contact }),
    ]);
    try {
      const rows = view.allByClass('contact-log-row');
      assert.equal((rows[1]!.props as { disabled?: boolean }).disabled, true, 'nowhere honest');
      await view.act(() => {
        (rows[0]!.props as { onClick?: () => void }).onClick?.();
      });
      assert.deepEqual(focused.at, [[900, -240]]);
    } finally {
      await view.unmount();
    }
  });

  it('sends the camera nowhere when only half a position arrived', async () => {
    // Defensive, and worth being: half a coordinate is not a place, and
    // `focus(x, undefined)` would recentre on the map's spine.
    const { view, focused } = await contactLog([entry({ focusX: 900 })]);
    try {
      await view.act(() => {
        (view.byClass('contact-log-row').props as { onClick?: () => void }).onClick?.();
      });
      assert.deepEqual(focused.at, []);
    } finally {
      await view.unmount();
    }
  });
});

describe('the two feeds: one clock, in one shape', () => {
  it('stamps the same tick identically, because a player reads across them', async () => {
    // `MissionLog` spells `T+mm:ss` out for itself rather than importing
    // `clock.ts`. Two feeds on one screen that disagreed about what time it is
    // would make the reading they exist for impossible, so the duplication is
    // pinned here rather than trusted.
    const tick = 10 * 60 * SIM.TICK_HZ + 41 * SIM.TICK_HZ;
    const heard = await contactLog([entry({ tick })]);
    const said = await render(createElement(MissionLog, { lines: [line({ tick })] }));
    try {
      assert.equal(stamp(tick), 'T+10:41');
      assert.equal(columns(heard.view)[0], stamp(tick));
      assert.equal(String(said.byClass('mission-log-time').props.children), stamp(tick));
    } finally {
      await heard.view.unmount();
      await said.unmount();
    }
  });
});

describe('the mission log: the say channel', () => {
  it('is its own live region, and never the record of what was heard', async () => {
    const view = await render(createElement(MissionLog, { lines: [line()] }));
    try {
      const section = view.byClass('mission-log');
      assert.equal(section.props['aria-label'], 'Mission log');
      assert.equal(view.byClass('mission-log-entries').props.role, 'log');
      assert.equal(
        view.allByClass('contact-log-row').length,
        0,
        'a scripted line is not a detection and never becomes a contact row'
      );
    } finally {
      await view.unmount();
    }
  });

  it('keeps both of two lines that share a tick and a speaker', async () => {
    // Nothing on the wire identifies a line, so position in the feed is the
    // identity. A feed that deduplicated on tick and speaker would silently
    // eat the second half of an exchange.
    const view = await render(
      createElement(MissionLog, {
        lines: [line({ text: 'Fourteen are behind it.' }), line({ text: 'The record is closed.' })],
      })
    );
    try {
      const texts = view.allByClass('mission-log-text').map((n) => String(n.props.children));
      assert.deepEqual(texts, ['Fourteen are behind it.', 'The record is closed.']);
    } finally {
      await view.unmount();
    }
  });
});

describe('the two feeds: following the tail, but never yanking a reader back', () => {
  /** The two logs, each given `n` rows: §10 has them follow on the same terms. */
  const LOGS: Array<[host: string, log: (n: number) => ReactElement]> = [
    [
      'contact-log-entries',
      (n) =>
        createElement(ContactLog, {
          entries: Array.from({ length: n }, (_, i) => entry({ id: `c-${i}` })),
          onFocus: () => {},
        }),
    ],
    [
      'mission-log-entries',
      (n) => createElement(MissionLog, { lines: Array.from({ length: n }, () => line()) }),
    ],
  ];

  for (const [hostClass, log] of LOGS) {
    /** A log 900 px long in a 300 px box, so its foot is at 600. */
    const atItsFoot = async () => {
      const view = await render(log(1));
      const host = view.hosts.get(hostClass)!;
      host.scrollHeight = 900;
      host.clientHeight = 300;
      await view.update(log(2));
      /** The event a browser sends a frame after the list has moved. */
      const scrolled = () =>
        view.act(() => {
          const list = view.byClass(hostClass);
          (list.props as { onScroll?: (e: unknown) => void }).onScroll?.({ currentTarget: host });
        });
      return { view, host, scrolled };
    };

    describe(hostClass, () => {
      it('scrolls to the newest line while the player is at the bottom', async () => {
        const { view, host } = await atItsFoot();
        try {
          assert.equal(host.scrollTop, 600, 'a new detection is worth showing');
        } finally {
          await view.unmount();
        }
      });

      it('keeps following when two rows land in one frame (#2536)', async () => {
        const { view, host, scrolled } = await atItsFoot();
        try {
          // The second row is in the list when the first one's scroll is told.
          host.scrollHeight = 1000;
          await scrolled();
          await view.update(log(3));
          assert.equal(host.scrollTop, 700, 'nobody scrolled, so the newest row is in sight');
        } finally {
          await view.unmount();
        }
      });

      it('is at its foot before the browser can draw the row (#2536)', async () => {
        // A full contact log drops a row for each new one, and a browser that
        // draws before the log is at its foot moves the list up itself, which
        // reads as the player. Both logs follow through the one hook.
        // A parent's layout effect runs after the log's own and before a draw.
        let drawnAt = -1;
        let host: FocusableNode | undefined;
        const Page = ({ n }: { n: number }): ReactElement => {
          useLayoutEffect(() => {
            drawnAt = host?.scrollTop ?? -1;
          });
          return log(n);
        };
        const view = await render(createElement(Page, { n: 1 }));
        try {
          host = view.hosts.get(hostClass)!;
          host.scrollHeight = 900;
          host.clientHeight = 300;
          await view.update(createElement(Page, { n: 2 }));
          assert.equal(drawnAt, 600);
        } finally {
          await view.unmount();
        }
      });

      it('leaves the player where they scrolled to once they scroll up to read', async () => {
        // §10: post-match analysis of "when did they hear me" is a real activity,
        // and a log that yanked the reader back to the newest line mid-read would
        // be useless for exactly the thing it exists for.
        const { view, host, scrolled } = await atItsFoot();
        try {
          host.scrollTop = 120;
          await scrolled();
          await view.update(log(3));
          assert.equal(host.scrollTop, 120, 'still reading the line they scrolled up to');

          // Reading on downwards is not coming back, short of the foot.
          host.scrollTop = 300;
          await scrolled();
          await view.update(log(4));
          assert.equal(host.scrollTop, 300, 'and still reading further down');
        } finally {
          await view.unmount();
        }
      });

      it('re-pins to the tail once the player scrolls back down to it', async () => {
        const { view, host, scrolled } = await atItsFoot();
        try {
          host.scrollTop = 120;
          await scrolled();
          host.scrollTop = 590; // 900 - 590 - 300 = 10, inside the 24px slack.
          await scrolled();
          host.scrollHeight = 1000;
          await view.update(log(3));
          assert.equal(host.scrollTop, 700, 'back at the bottom is back to following');
        } finally {
          await view.unmount();
        }
      });
    });
  }
});

/**
 * docs/ui-ux.md §2's four rules for a fold, and §10's two rows: a real button
 * in the title strip that says which way it stands, folded only by a press,
 * never hiding a row the moment it arrives, and never taking a row out of the
 * live region.
 */
describe('the two feeds: a fold the player takes, never a row the log loses', () => {
  afterEach(() => clearStorage());

  /** Which rows are folded out of sight — `hidden`, which a browser and a screen reader both read. */
  const hiddenRows = (view: Rendered, rowClass: string): boolean[] =>
    view.allByClass(rowClass).map((row) => row.props.hidden === true);

  const three = [entry({ id: 'a' }), entry({ id: 'b' }), entry({ id: 'c' })];

  it('makes the title strip a button that says which way it stands', async () => {
    const { view } = await contactLog(three);
    try {
      const toggle = view.button('CONTACT LOG');
      assert.equal(toggle.props.type, 'button', 'a real button, so it is in the tab order');
      assert.equal(toggle.props['aria-expanded'], true, 'open until the player folds it');
      assert.equal(
        toggle.props['aria-controls'],
        view.byClass('contact-log-entries').props.id,
        'it names the region it folds'
      );
      assert.deepEqual(hiddenRows(view, 'contact-log-row'), [false, false, false]);

      await click(view, 'CONTACT LOG');
      assert.equal(view.button('CONTACT LOG').props['aria-expanded'], false);

      await click(view, 'CONTACT LOG');
      assert.equal(view.button('CONTACT LOG').props['aria-expanded'], true, 'and opens again');
      assert.deepEqual(hiddenRows(view, 'contact-log-row'), [false, false, false]);
    } finally {
      await view.unmount();
    }
  });

  it('folds to the newest two rows and keeps every row in the live log', async () => {
    const { view } = await contactLog(three);
    try {
      await click(view, 'CONTACT LOG');
      assert.equal(view.allByClass('contact-log-row').length, 3, 'hidden, never unmounted');
      assert.deepEqual(hiddenRows(view, 'contact-log-row'), [true, false, false]);
      const list = view.byClass('contact-log-entries');
      assert.equal(list.props.role, 'log', 'still the one live region §11 relies on');
      assert.equal(list.props['aria-live'], 'polite');
    } finally {
      await view.unmount();
    }
  });

  it('shows a detection that lands while folded, and lets only an older row go', async () => {
    const { view } = await contactLog(three);
    try {
      await click(view, 'CONTACT LOG');
      await view.update(
        createElement(ContactLog, {
          entries: [...three, entry({ id: 'd', label: 'just heard' })],
          onFocus: () => {},
        })
      );
      assert.deepEqual(hiddenRows(view, 'contact-log-row'), [true, true, false, false]);
      const newest = view.allByClass('contact-log-row').at(-1)!;
      assert.equal(newest.props.hidden, false, 'the row that just arrived is on screen');
    } finally {
      await view.unmount();
    }
  });

  it('folds the mission log on the same terms, so a line is never folded away as it is said', async () => {
    const lines = [line({ text: 'one' }), line({ text: 'two' }), line({ text: 'three' })];
    const view = await render(createElement(MissionLog, { lines }));
    try {
      const toggle = view.button('IN THE WATER');
      assert.equal(toggle.props['aria-expanded'], true);
      assert.equal(toggle.props['aria-controls'], view.byClass('mission-log-entries').props.id);

      await click(view, 'IN THE WATER');
      assert.equal(view.button('IN THE WATER').props['aria-expanded'], false);
      assert.deepEqual(hiddenRows(view, 'mission-log-row'), [true, false, false]);

      await view.update(createElement(MissionLog, { lines: [...lines, line({ text: 'four' })] }));
      assert.deepEqual(hiddenRows(view, 'mission-log-row'), [true, true, false, false]);
      assert.equal(view.byClass('mission-log-entries').props.role, 'log');
      const texts = view.allByClass('mission-log-text').map((n) => String(n.props.children));
      assert.deepEqual(texts, ['one', 'two', 'three', 'four'], 'every line still in the feed');
    } finally {
      await view.unmount();
    }
  });

  it('remembers a log’s fold on the device, as a convenience and nothing more', async () => {
    installStorage();
    const first = await contactLog(three);
    try {
      await click(first.view, 'CONTACT LOG');
    } finally {
      await first.view.unmount();
    }
    const second = await contactLog(three);
    try {
      assert.equal(second.view.button('CONTACT LOG').props['aria-expanded'], false);
    } finally {
      await second.view.unmount();
    }
    // Each log's fold is its own: folding one does not fold the other.
    const mission = await render(createElement(MissionLog, { lines: [line()] }));
    try {
      assert.equal(mission.button('IN THE WATER').props['aria-expanded'], true);
    } finally {
      await mission.unmount();
    }
  });

  it('renders open, and still folds, where storage refuses to be read or written', async () => {
    const g = globalThis as Record<string, unknown>;
    g.localStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const { view } = await contactLog(three);
    try {
      assert.equal(view.button('CONTACT LOG').props['aria-expanded'], true);
      await click(view, 'CONTACT LOG');
      assert.equal(view.button('CONTACT LOG').props['aria-expanded'], false);
    } finally {
      await view.unmount();
      delete g.localStorage;
    }
  });
});

describe('the two feeds: a box that shrinks keeps its newest line (docs/ui-ux.md §2, #2341)', () => {
  /** What the browser does when the log's box changes: fire what watches it. */
  let fire: () => void = () => {};
  let watching = 0;
  const g = globalThis as unknown as Record<string, unknown>;
  let saved: unknown;
  beforeEach(() => {
    saved = g.ResizeObserver;
    g.ResizeObserver = class {
      constructor(callback: () => void) {
        fire = callback;
      }
      observe(): void {
        watching += 1;
      }
      disconnect(): void {
        watching -= 1;
      }
    };
  });
  afterEach(() => {
    g.ResizeObserver = saved;
  });

  // The orders panel takes height from the mission log in a narrow window, and
  // the contact log is a share of the window's own height.
  const logs: Array<[host: string, log: () => ReactElement]> = [
    ['mission-log-entries', () => createElement(MissionLog, { lines: [line()] })],
    [
      'contact-log-entries',
      () => createElement(ContactLog, { entries: [entry()], onFocus: () => {} }),
    ],
  ];
  for (const [hostClass, log] of logs) {
    it(`follows the tail as its box changes, unless the player scrolled up: ${hostClass}`, async () => {
      const view = await render(log());
      try {
        const host = view.hosts.get(hostClass)!;
        const list = view.byClass(hostClass);
        host.scrollHeight = 400;
        host.clientHeight = 60;
        fire();
        assert.equal(host.scrollTop, 340, 'the newest line stays in sight');

        // A browser sends a line's own scroll event before it says the box shrank,
        // and in the smaller box that place reads as well short of the tail.
        const scrolled = () =>
          view.act(() => {
            (list.props as { onScroll?: (e: unknown) => void }).onScroll?.({ currentTarget: host });
          });
        host.clientHeight = 30;
        await scrolled();
        fire();
        assert.equal(host.scrollTop, 370, 'a shrink is not the player scrolling up');

        host.scrollTop = 40;
        await scrolled();
        fire();
        assert.equal(host.scrollTop, 40, 'and a reader is left where they scrolled to');
      } finally {
        await view.unmount();
      }
      assert.equal(watching, 0, 'and the watch goes with the log');
    });
  }
});
