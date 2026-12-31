/**
 * The DOM panes' glass — docs/ui-ux.md §12.5: every menu's, and the match's
 * three floating panels', the orders and both logs (#2344).
 *
 * Three promises here break without a crash, and two of them without a frame
 * that looks wrong to anyone who has not seen the right one:
 *
 * - **Every one is a pane, laid under its own words.** The pane is a panel's
 *   first child and the words are positioned after it, so a screen that forgot
 *   it stands on nothing, and one that laid it last hides what it says.
 * - **Nothing from a pane out to the page makes a stacking context.** The
 *   field's cap is a blend, a blend makes its stacking context a group of its
 *   own, and Chromium hands a pane inside one an empty backdrop. The lens then
 *   bends nothing and the field is a flat grey card, with no error anywhere.
 * - **A menu's wells hold rule 3's floors.** The caps are solved for the HUD's
 *   keys (`floorsOn`). The menus' are drawn in App.css, brighter at the top and
 *   brighter again under the pointer, so they are measured here from the sheet.
 *
 * What the glass looks like is a screenshot's, and the owner's to accept.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createElement, type ReactElement } from 'react';
import type { ReactTestInstance } from 'react-test-renderer';
import {
  AiDifficulty,
  Faction,
  MissionOutcome,
  ObjectiveStatus,
  PROLOGUE_SORROWGATE_HEADER,
  type LobbyPlayerView,
} from '@echoes/shared';
import { clearStorage, installStorage } from './support/headless.ts';
import { click, render, type Rendered } from './support/screen.ts';
import { APP_CSS, parseCss, rulesTargeting, type CssRule, type Node } from './support/cssBox.ts';
import { TitleScreen } from '../src/menu/TitleScreen.tsx';
import { SetupScreen } from '../src/menu/SetupScreen.tsx';
import { BrowseScreen } from '../src/menu/BrowseScreen.tsx';
import { SettingsScreen } from '../src/menu/SettingsScreen.tsx';
import { ControlsScreen } from '../src/menu/ControlsScreen.tsx';
import { CreditsScreen } from '../src/menu/CreditsScreen.tsx';
import { CampaignScreen } from '../src/menu/CampaignScreen.tsx';
import { BriefingScreen } from '../src/menu/BriefingScreen.tsx';
import { RecordScreen } from '../src/menu/RecordScreen.tsx';
import { TravelScreen } from '../src/menu/TravelScreen.tsx';
import { MatchBoundary } from '../src/menu/MatchBoundary.tsx';
import { EscMenu } from '../src/game/EscMenu.tsx';
import { NoLight } from '../src/game/NoLight.tsx';
import { Lobby } from '../src/game/Lobby.tsx';
import { MatchResult } from '../src/game/MatchResult.tsx';
import { MissionResult } from '../src/game/MissionResult.tsx';
import { ContactLog } from '../src/game/ContactLog.tsx';
import { MissionLog } from '../src/game/MissionLog.tsx';
import { MissionPanel } from '../src/game/MissionPanel.tsx';
import { SkirmishOrders } from '../src/game/SkirmishOrders.tsx';
import {
  contrast,
  fieldOver,
  GLASS_INK,
  HUD_DRESS,
  laid,
  PORT_DRESS,
  TINT_STOPS,
  type GlassSpec,
} from '../src/game/hudDress.ts';
import { PALETTES } from '../src/game/palette.ts';

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  clearStorage();
});

const nothing = (): void => {};

const SEAT: LobbyPlayerView = {
  sessionId: 'seat-1',
  name: 'Marr',
  slot: 0,
  faction: Faction.Bathyarch,
  ready: false,
  connected: true,
  isAi: false,
  difficulty: AiDifficulty.Recruit,
};

/** A match screen that throws as it starts, which is what the boundary is for. */
function Broken(): never {
  throw new Error('no seabed');
}

/** Everything the port shows, each as its own screen. */
const PORT: ReadonlyArray<readonly [string, () => ReactElement]> = [
  [
    'the title',
    () =>
      createElement(TitleScreen, {
        onResume: nothing,
        onSolo: nothing,
        onMultiplayer: nothing,
        onCampaign: nothing,
        onTutorial: nothing,
        onSettings: nothing,
        onCredits: nothing,
      }),
  ],
  [
    'match setup',
    () => createElement(SetupScreen, { mode: 'host', onEngage: nothing, onBack: nothing }),
  ],
  [
    'the browser',
    () =>
      createElement(BrowseScreen, {
        onJoin: nothing,
        onHost: nothing,
        onQuickMatch: nothing,
        onBack: nothing,
        listRooms: async () => [],
      }),
  ],
  ['settings', () => createElement(SettingsScreen, { onBack: nothing, onControls: nothing })],
  ['controls', () => createElement(ControlsScreen, { onBack: nothing })],
  ['the credits', () => createElement(CreditsScreen, { onBack: nothing })],
  [
    'the board',
    () =>
      createElement(CampaignScreen, {
        hasPlayed: () => false,
        isUnlocked: () => true,
        onSelect: nothing,
        onRecord: nothing,
        onBack: nothing,
      }),
  ],
  [
    'a briefing',
    () =>
      createElement(BriefingScreen, {
        missionId: PROLOGUE_SORROWGATE_HEADER.id,
        seenScenes: new Set<string>(),
        spent: new Set<string>(),
        onDescend: nothing,
        onBack: nothing,
      }),
  ],
  [
    'the record',
    () => createElement(RecordScreen, { hasPlayed: () => false, conclusions: [], onBack: nothing }),
  ],
  [
    'a travel',
    () =>
      createElement(TravelScreen, {
        missionId: PROLOGUE_SORROWGATE_HEADER.id,
        skipped: false,
        settled: false,
        onSkip: nothing,
        onCancel: nothing,
      }),
  ],
];

/** What a match shows over its water, and whether it stands in the HUD's own layer. */
const MATCH: ReadonlyArray<readonly [string, () => ReactElement]> = [
  [
    'the esc menu',
    () => createElement(EscMenu, { ended: false, onResume: nothing, onExit: nothing }),
  ],
  [
    'the ready room',
    () =>
      createElement(Lobby, {
        mapName: 'Smoke Basin',
        players: [SEAT],
        sessionId: 'seat-1',
        roomId: 'ROOM-1',
        canAddAi: true,
        onChooseFaction: nothing,
        onReady: nothing,
        onAddAi: nothing,
        onRemoveAi: nothing,
        onAiDifficulty: nothing,
        onMenu: nothing,
      }),
  ],
  [
    "a match's result",
    () =>
      createElement(MatchResult, {
        winnerSlot: 0,
        winner: SEAT,
        players: [SEAT],
        sessionId: 'seat-1',
        onRematch: nothing,
        onExitToMenu: nothing,
      }),
  ],
  [
    "a mission's result",
    () =>
      createElement(MissionResult, {
        result: {
          missionId: PROLOGUE_SORROWGATE_HEADER.id,
          outcome: MissionOutcome.Partial,
          epilogue: 'One tender is through.',
          objectives: [
            { id: 'quiet', text: 'The flight stays under twenty.', status: ObjectiveStatus.Met },
          ],
        },
        ready: false,
        onAgain: nothing,
        onExitToMenu: nothing,
        onRecord: nothing,
      }),
  ],
];

/** The panels that float over a match's water (§2), which wear its glass too. */
const FLOATING: ReadonlyArray<readonly [string, () => ReactElement]> = [
  ['the contact log', () => createElement(ContactLog, { entries: [], onFocus: nothing })],
  ["a skirmish's orders", () => createElement(SkirmishOrders, { seated: 2 })],
  [
    "a mission's orders",
    () =>
      createElement(MissionPanel, {
        view: {
          missionId: PROLOGUE_SORROWGATE_HEADER.id,
          tick: 1200,
          objectives: [
            {
              id: 'quiet',
              text: 'The flight stays under twenty.',
              status: ObjectiveStatus.Pending,
            },
          ],
          markers: [],
          locks: [],
          held: [],
          sigBudget: 20,
          debtS: 0,
        },
        onFocus: nothing,
        onCommanderAbility: nothing,
      }),
  ],
  ['the mission log', () => createElement(MissionLog, { lines: [] })],
];

const classesOf = (node: ReactTestInstance): string[] =>
  String((node.props as { className?: string }).className ?? '')
    .split(/\s+/)
    .filter(Boolean);

/** The host elements over `node`, outermost first. */
function above(node: ReactTestInstance): ReactTestInstance[] {
  const out: ReactTestInstance[] = [];
  for (let up = node.parent; up !== null; up = up.parent) {
    if (typeof up.type === 'string') out.unshift(up);
  }
  return out;
}

const panes = (view: Rendered): ReactTestInstance[] =>
  view.allByClass('glass-backing').filter((node) => typeof node.type === 'string');

describe('every menu is a pane (docs/ui-ux.md §12.5, "The menus\' glass")', () => {
  /** Each pane on screen, and what has to be true of where it is laid. */
  const holds = (view: Rendered, what: string): void => {
    const all = panes(view);
    assert.ok(all.length > 0, `${what} stands on no glass`);
    for (const pane of all) {
      const panel = above(pane).at(-1)!;
      const first = panel.findAll((node) => node !== panel && typeof node.type === 'string', {
        deep: false,
      })[0];
      // A plain true or false: a failure that carried the two instances would
      // have the runner print the whole tree they hang from.
      assert.ok(first === pane, `${what}: the pane is laid before its panel's words`);
      assert.equal((pane.props as { 'aria-hidden'?: string })['aria-hidden'], 'true');
    }
  };

  it('stands every menu on one, laid before its words', async () => {
    for (const [what, screen] of [...PORT, ...MATCH]) {
      const view = await render(screen());
      try {
        holds(view, what);
      } finally {
        await view.unmount();
      }
    }
  });

  it('stands the orders and both logs on one, laid before their words', async () => {
    for (const [what, panel] of FLOATING) {
      const view = await render(panel());
      try {
        holds(view, what);
      } finally {
        await view.unmount();
      }
    }
  });

  it("stands the esc menu's Settings and Controls on one each", async () => {
    // The port's own screens over a live match (§9.5), so the same panel.
    const view = await render(MATCH[0]![1]());
    try {
      await click(view, 'Settings');
      holds(view, "the menu's settings");
      await click(view, 'Controls');
      holds(view, "the menu's controls");
    } finally {
      await view.unmount();
    }
  });

  it('stands a match that stopped on one', async () => {
    const { error } = console;
    console.error = nothing;
    const view = await render(
      createElement(MatchBoundary, { onRetry: nothing, onBack: nothing }, createElement(Broken))
    );
    try {
      assert.ok(view.shows('The match stopped'));
      holds(view, 'a match that stopped');
    } finally {
      console.error = error;
      await view.unmount();
    }
  });

  it('stands a match that cannot be drawn on one, before a seat and over a match', async () => {
    for (const seated of [false, true]) {
      const view = await render(
        createElement(NoLight, { seated, decides: false, onExit: nothing })
      );
      try {
        holds(view, `no light, ${seated ? 'over a match' : 'with no seat'}`);
      } finally {
        await view.unmount();
      }
    }
  });

  it('positions the words after it, so they paint over it', () => {
    const words = parseCss(APP_CSS).filter((rule) => rule.selector === '.glass-backing ~ *');
    assert.equal(words.length, 1);
    assert.deepEqual(words[0]!.declarations, [['position', 'relative']]);
  });
});

/**
 * A property that makes a stacking context, and the values at which it makes
 * none. `position: absolute` is on the list of the harmless because it needs a
 * `z-index` beside it, which is listed.
 */
const STACKS: Record<string, RegExp> = {
  'z-index': /^auto$/,
  position: /^(static|relative|absolute)$/,
  opacity: /^1$/,
  transform: /^none$/,
  translate: /^none$/,
  rotate: /^none$/,
  scale: /^none$/,
  perspective: /^none$/,
  filter: /^none$/,
  'backdrop-filter': /^none$/,
  '-webkit-backdrop-filter': /^none$/,
  'clip-path': /^none$/,
  mask: /^none$/,
  '-webkit-mask': /^none$/,
  'mask-image': /^none$/,
  '-webkit-mask-image': /^none$/,
  'mix-blend-mode': /^normal$/,
  isolation: /^auto$/,
  contain: /^none$/,
  'container-type': /^normal$/,
  'will-change': /^auto$/,
  animation: /^none$/,
  'view-transition-name': /^none$/,
};

/** The rules of a stylesheet that would make a stacking context of what they style. */
const stacking = (css: string): CssRule[] =>
  parseCss(css).flatMap((rule) => {
    const declarations = rule.declarations.filter(
      ([property, value]) => STACKS[property] !== undefined && !STACKS[property].test(value)
    );
    return declarations.length === 0 ? [] : [{ ...rule, declarations }];
  });

describe('nothing from a pane out to the page is a stacking context (§12.5)', () => {
  const sheet = stacking(
    APP_CSS + readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  );
  /** The pane itself: the box a panel gives it, and the one `GlassPane` builds its layers in. */
  const pane: Node[] = [
    { tag: 'span', classes: ['glass-backing'] },
    { tag: 'div', classes: ['glass-pane'] },
  ];
  /** What stands over every screen of the port, and over every dialog of a match. */
  const page: Node[] = [
    { tag: 'html', classes: [] },
    { tag: 'body', classes: [] },
    { tag: 'div', classes: [] },
    { tag: 'div', classes: ['app', 'app-over-world'] },
  ];
  /** A match's root in each state `GameCanvas` puts it in: under way, waiting, and travelled. */
  const roots: Node[] = [[], ['game-root-ashore'], ['game-root-held']].map((state) => ({
    tag: 'div',
    classes: ['game-root', ...state],
  }));

  /** Fail on the first rule that would cut a pane standing in `outside` off from the page. */
  const clear = (outside: readonly Node[], what: string): void => {
    const over = [...outside, ...pane];
    // The reader settles a rule's subject before what stands round it, and
    // refuses a pseudo it cannot read. So a rule standing under a class that is
    // nowhere here is left out first: it styles nothing in this pane's line. One
    // that names a neighbour is kept, since a neighbour is not in the line.
    const here = new Set(over.flatMap((node) => node.classes));
    const near = sheet.filter((rule) =>
      rule.selector
        .split(',')
        .some(
          (one) =>
            /[+~]|:(is|where|has)\(/.test(one) ||
            [...one.replace(/:not\([^)]*\)/g, '').matchAll(/\.([\w-]+)/g)].every((m) =>
              here.has(m[1]!)
            )
        )
    );
    over.forEach((node, i) => {
      const found = rulesTargeting(
        near,
        { ...node, ancestors: over.slice(0, i) },
        new Set(Object.keys(STACKS))
      );
      assert.deepEqual(
        found.map((rule) => `${rule.selector} { ${rule.declarations.join('; ')} }`),
        [],
        `${what}: this cuts its glass off from the water behind it`
      );
    });
  };

  /** The same of every pane in `view`, which stands in `outside`. */
  const open = (view: Rendered, outside: readonly Node[], what: string): void => {
    for (const pane of panes(view)) {
      const inside = above(pane).map((node) => {
        const classes = classesOf(node);
        // What `MenuPanel` adds to one that has run out of window.
        if (classes.includes('menu-panel')) classes.push('tight');
        return { tag: String(node.type), classes };
      });
      clear([...outside, ...inside], what);
    }
  };

  it('finds one where there is one, or it would hold over anything', () => {
    // MOVE 3D is no pane: an opaque card, which still scales by a transform.
    const found = rulesTargeting(
      sheet,
      { tag: 'div', classes: ['move-preview'], ancestors: [] },
      new Set(['transform'])
    );
    assert.ok(found.some((rule) => rule.declarations.some(([p]) => p === 'transform')));
  });

  it('leaves every screen of the port open to the page', async () => {
    for (const [what, screen] of PORT) {
      const view = await render(screen());
      try {
        open(view, page, what);
      } finally {
        await view.unmount();
      }
    }
  });

  it('leaves every menu over a match open to the match', async () => {
    for (const root of roots) {
      const match = [...page, root, { tag: 'div', classes: ['game-under'] }];
      for (const [what, screen] of MATCH) {
        const view = await render(screen());
        try {
          open(view, match, what);
          if (what === 'the esc menu') {
            await click(view, 'Settings');
            open(view, match, "the menu's settings");
            await click(view, 'Controls');
            open(view, match, "the menu's controls");
          }
        } finally {
          await view.unmount();
        }
      }
    }
  });

  it('leaves every notice open to the match, in the middle or held at its foot', () => {
    // A wait, a failure and a match that stopped are one box, directly in the
    // match's root: `gameCanvas.test.ts` holds it to that place.
    for (const root of roots) {
      for (const place of [[], ['game-overlay-held']]) {
        const notice = { tag: 'div', classes: ['game-overlay', ...place] };
        clear([...page, root, notice], `a notice in ${root.classes.join('.')}`);
      }
    }
  });

  it('leaves the orders and both logs open to the match, folded or not (#2344)', async () => {
    // A pane sent under its words by a `z-index`, or a panel scaled by a
    // transform, paints right and bends nothing.
    for (const root of roots) {
      const match = [...page, root, { tag: 'div', classes: ['game-under'] }];
      for (const [what, panel] of FLOATING) {
        const view = await render(panel());
        try {
          open(view, match, what);
          if (view.allByClass('panel-fold').length > 0) {
            await click(view, what === 'the contact log' ? 'CONTACT LOG' : 'IN THE WATER');
            assert.ok(view.allByClass('folded').length > 0, `${what} folds`);
            open(view, match, `${what}, folded`);
            clearStorage();
            installStorage();
          }
        } finally {
          await view.unmount();
        }
      }
    }
  });
});

describe("a menu's wells hold rule 3's floors (docs/ui-ux.md §12.5)", () => {
  const rules = parseCss(APP_CSS);

  /** The `background` the sheet gives `selector`: the last rule that names it. */
  const ground = (selector: string): string => {
    const value = rules
      .filter((rule) => rule.condition === null)
      .filter((rule) => rule.selector.split(',').some((one) => one.trim() === selector))
      .flatMap((rule) => rule.declarations)
      .filter(([property]) => property === 'background')
      .at(-1)?.[1];
    assert.ok(value !== undefined, `App.css gives ${selector} a ground`);
    return value;
  };

  /** White at its brightest in `selector`'s gradient, and at the middle of it. */
  const white = (selector: string): { top: number; middle: number } => {
    const stops = [...ground(selector).matchAll(/rgb\(255 255 255 \/ ([\d.]+)%\)/g)].map(
      (m) => Number(m[1]) / 100
    );
    assert.ok(stops.length > 0, `${selector} is lit in white`);
    return { top: Math.max(...stops), middle: stops.reduce((a, b) => a + b, 0) / stops.length };
  };

  /** How much of an ink `selector` is lit with. */
  const lit = (selector: string, token: string): number => {
    const m = new RegExp(`var\\(--${token}\\) ([\\d.]+)%, transparent\\)`).exec(ground(selector));
    assert.ok(m !== null, `${selector} is lit in ${token}: ${ground(selector)}`);
    return Number(m[1]) / 100;
  };

  /** Every glass a menu is cut from. */
  const glasses: Array<[string, GlassSpec, number]> = [
    ['the port', PORT_DRESS.glass, PORT_DRESS.cap],
    ...(['bronze', 'seaglass', 'slate', 'cyanotype'] as const).map(
      (name): [string, GlassSpec, number] => [name, HUD_DRESS[name].glass!, HUD_DRESS[name].cap]
    ),
  ];

  /** Rule 3 over the brightest water, `well` laid on the field and `ink` read on it. */
  const reads = (what: string, ink: number, floor: number, well: (on: number) => number): void => {
    for (const [name, spec, cap] of glasses) {
      for (const stop of TINT_STOPS) {
        const got = contrast(ink, well(fieldOver(spec, cap, 0xffffff, stop)));
        assert.ok(got >= floor, `${what} on ${name}: ${got.toFixed(2)}:1, under ${floor}:1`);
      }
    }
  };
  const inWhite = (alpha: number) => (on: number) => laid(on, 0xffffff, alpha);

  it('on a key, live and under the pointer', () => {
    for (const key of ['.menu-entry', '.menu-entry:hover:not(:disabled)']) {
      const { top } = white(key);
      reads(`${key}'s words`, GLASS_INK.text, 7, inWhite(top));
      reads(`${key}'s note`, GLASS_INK.label, 4.5, inWhite(top));
    }
  });

  it('on a key that is on, or that waits on the player', () => {
    for (const key of ['.menu-commit', '.menu-commit:hover:not(:disabled)']) {
      const alpha = lit(key, 'glass-tells');
      reads(key, GLASS_INK.tells, 3, (on) => laid(on, GLASS_INK.tells, alpha));
    }
    for (const well of ['.menu-resume', '.menu-refusal', '.menu-binding-key.capturing']) {
      const alpha = lit(well, 'glass-asks');
      reads(well, GLASS_INK.asks, 3, (on) => laid(on, GLASS_INK.asks, alpha));
    }
  });

  it('on the line a strip readout opens, which stands on no glass', () => {
    // It opens over another panel's words, so its ground is the veil's ink whole
    // (§12.5, "What stands on the glass").
    assert.equal(ground('.readout-slot:hover .readout-detail'), 'rgb(4 9 14)');
    assert.ok(contrast(GLASS_INK.label, 0x04090e) >= 4.5);
  });

  it('on a greyed key, whose words say what it needs', () => {
    const { top } = white('.menu-entry:disabled');
    reads('a greyed key', GLASS_INK.off, 4.5, inWhite(top));
  });

  it("on the pill under the choice on show, where its words stand: the pill's middle", () => {
    const { middle } = white('.menu-choice-option.active');
    reads('the choice on show', GLASS_INK.text, 7, inWhite(middle));
    reads("the layout on show's note", GLASS_INK.label, 4.5, inWhite(middle));
  });

  it('on the cost of leaving, in every colour-vision palette', () => {
    // §9.5: it is the one line in the menu that has to be read, so the red
    // lights the well and the words stay in the text ink.
    const cost = lit('.esc-menu-confirm', 'neon-red');
    for (const { ui } of Object.values(PALETTES)) {
      const well = (on: number): number => laid(on, ui.threat, cost);
      reads("the cost's words", GLASS_INK.text, 7, well);
      for (const key of ['.esc-menu-abandon', '.esc-menu-abandon:hover:not(:disabled)']) {
        const alpha = lit(key, 'neon-red');
        reads(key, GLASS_INK.text, 4.5, (on) => laid(well(on), ui.threat, alpha));
      }
    }
  });
});
