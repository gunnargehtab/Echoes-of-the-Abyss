/**
 * The rest of the glass HUD (docs/ui-ux.md §12.5): the tabs and MENU, the depth
 * ladder's marks, the Directorate's legend, and what the chart does round a pane.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import {
  CanvasTextMetrics,
  Container,
  Graphics,
  Text,
  type GraphicsPath,
  type TextDropShadow,
} from 'pixi.js';
import { DEPTH, Faction, StructureKind } from '@echoes/shared';
import { shapeFor, signedDistance } from '../src/game/glassPane.ts';
import { floatingPanels, type PaneRect } from '../src/game/glassLayer.ts';
import { dispatchWindow } from './support/headless.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';
import type { PanelRect } from '../src/game/EchoRenderer.ts';
import { menuBox } from '../src/game/consoleLayout.ts';
import {
  CAPSULE_ROW_UNITS,
  CONSOLE_HEIGHT,
  RIBBON_END,
  RIBBON_PANE_WIDTH,
  RIBBON_PANE_X,
  RIBBON_TOP,
  RIBBON_UNITS,
  RIBBON_WIDTH,
  RIBBON_X,
  STRIP_PANE,
} from '../src/game/uiScale.ts';
import { PALETTE_NAMES, PALETTES, sigColor, UI } from '../src/game/palette.ts';
import { CHROME, DRESS, HUD_DRESS } from '../src/game/hudDress.ts';
import { kitFor, type DressKit } from '../src/game/hudDressKit.ts';
import { type Booted, boot } from './support/rendererSmoke.ts';

describe('the tabs and MENU on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Rect = { x: number; y: number; w: number; h: number };
  type Button = Rect & {
    label: string;
    tab?: boolean;
    menu?: boolean;
    active: boolean;
    hover?: string;
  };
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    activeTab: string;
    activePage: StructureKind;
    pendingBuild: StructureKind | null;
    pendingAttackMove: boolean;
    navigating: boolean;
    marquee: object | null;
    barButtons: Button[];
    fleetButtons: Button[];
    yardButtons: Button[];
    minimapRect(): { x: number; y: number; size: number };
    sectionRect(): { x: number; y: number; size: number } | null;
    barTexts: Text[];
    barCapTexts: Text[];
    barGraphics: Graphics;
    glass: object | null;
    selectionLabel: Text;
    pointerOverWater: boolean;
    pointerClient: { x: number; y: number };
    pressBarButton(x: number, y: number): boolean;
    cancelGesture(): void;
    clickPreview(selected?: readonly unknown[]): object | null;
    selectedUnits(): readonly unknown[];
    previewPing: boolean;
    ribbonReadout: Text;
    readoutCapsule: Rect | null;
    consoleBlocks(): { y: number; h: number; commands: { x: number; w: number } };
    hudHeight(): number;
    kit: { inset: number; headH: number };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
  /** Every tab at once: a Bastion and a hull in hand (§9). */
  const ALL = ['BUILD', 'FOUNDRY', 'SLIPWAY', 'BASTION', 'SQUAD'];
  /** Windows at which the command card stands at its two widths. */
  const NARROW = 1440;
  const WIDE = 1920;

  async function match(
    width: number,
    faction = Faction.Bathyarch,
    five = false,
    study = false,
    studySlice = false
  ) {
    const world = await boot({ width, controlsStudy: study, studySlice });
    world.chart.setIdentity(0, faction);
    world.chart.applySnapshot(cannedSnapshot(301));
    const chart = chartOf(world);
    if (five) {
      chart.selected.add(21);
      chart.onSelectionChanged();
    }
    chart.selected.add(11);
    chart.onSelectionChanged();
    chart.activeTab = 'squad';
    world.frame(2);
    return world;
  }
  /** The controls as drawn: each tab with its word, and MENU with its word and its cap. */
  const row = (world: Booted) => {
    const chart = chartOf(world);
    const drawn = chart.barButtons.map((button, i) => ({
      button,
      word: chart.barTexts[i]!,
      cap: chart.barCapTexts[i]!,
    }));
    return {
      tabs: drawn.filter(({ button }) => button.tab === true && button.menu !== true),
      menu: drawn.find(({ button }) => button.menu === true)!,
    };
  };
  /** Rests the pointer on MENU and returns the hint line as drawn. */
  const hintOnMenu = (world: Booted): Text => {
    const chart = chartOf(world);
    const { x, y, w, h } = row(world).menu.button;
    chart.pointerOverWater = true;
    chart.pointerClient.x = x + w / 2;
    chart.pointerClient.y = y + h / 2;
    world.frame(1);
    return chart.selectionLabel;
  };
  /** Runs `body` with every glyph `factor` of the shim's 0.55 em wide. */
  const inFace = async (factor: number, body: () => Promise<void>): Promise<void> => {
    const measure = CanvasTextMetrics.measureText.bind(CanvasTextMetrics);
    const face = mock.method(CanvasTextMetrics, 'measureText', (...args: unknown[]) => {
      const metrics = (measure as (...a: unknown[]) => CanvasTextMetrics)(...args);
      return Object.assign(Object.create(metrics), { width: metrics.width * factor });
    });
    try {
      await body();
    } finally {
      face.mock.restore();
    }
  };
  const fills = (world: Booted) =>
    chartOf(world)
      .barGraphics.context.instructions.filter((each) => each.action === 'fill')
      .map((each) => each.data.style as { color?: number; alpha?: number });

  it('stands the tabs in the command card’s head and MENU alone on the water', async () => {
    for (const width of [NARROW, WIDE]) {
      const world = await match(width);
      try {
        const panes: Array<Rect & { key: string; round?: boolean }> = [];
        const chart = chartOf(world);
        chart.glass = {
          host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
          sync: (_dress: unknown, rects: typeof panes) => panes.splice(0, panes.length, ...rects),
          dispose: () => {},
        };
        world.frame(1);
        const top = chart.hudHeight() - CONSOLE_HEIGHT;
        const { y, commands: card } = chart.consoleBlocks();
        assert.equal(y, top, 'the blocks are the console, with no row over them');
        const { tabs, menu } = row(world);
        assert.deepEqual(
          tabs.map(({ button }) => button.label),
          ['BUILD', 'FOUNDRY', 'SLIPWAY', 'SQUAD']
        );
        let from = card.x + 12;
        for (const { button, word } of tabs) {
          // §11's floor each way, its foot on the first row of cells.
          assert.equal(button.x, from, `${button.label}: from the card's margin, side by side`);
          assert.ok(button.w >= 44, `${button.label}: ${button.w} wide`);
          assert.deepEqual([button.y, button.h], [y + 38 - 44, 44], button.label);
          from += button.w + 2;
          // The word on the titles' line: in the head's field, over its rule.
          assert.ok(word.y >= y + chart.kit.inset, `${button.label}: on the rim`);
          assert.ok(word.y + word.height <= y + chart.kit.headH, `${button.label}: on the rule`);
        }
        assert.ok(from - 2 <= card.x + card.w - 12, 'the tabs end inside the card');
        const rect = ({ x, y, w, h }: Rect) => [x, y, w, h];
        assert.deepEqual(rect(menu.button), [width - 148, top - 64, 140, 44]);
        assert.deepEqual(
          panes.filter(({ key }) => key === 'tabs' || key === 'menu').map(({ key }) => key),
          ['menu'],
          'MENU has a capsule of its own, and the tabs are on their card'
        );
        const pane = panes.find((each) => each.key === 'menu')!;
        assert.deepEqual(rect(pane), rect(menu.button));
        assert.ok(pane.round === true);
        chart.glass = null;
      } finally {
        world.teardown();
      }
    }
  });

  it('gives the water over the console back, and takes a press on each control whole', async () => {
    // docs/ui-ux.md §2: the row the tabs and MENU had took every left press on
    // it, water and all. What is not a control over the console is the world's.
    for (const [width, scale] of [
      [WIDE, 1],
      [NARROW, 1],
      [WIDE, 1.5],
    ] as const) {
      const world = await match(width * scale);
      try {
        world.app.resize(width * scale, 900 * scale);
        world.chart.setUiScale(scale);
        world.frame(1);
        const chart = chartOf(world);
        const press = (x: number, y: number): boolean => chart.pressBarButton(x * scale, y * scale);
        const opened = (): number =>
          world.log.names().filter((name) => name === 'onOpenMenu').length;
        const { y: top, commands: card } = chart.consoleBlocks();
        const { menu } = row(world);
        const { x, y } = menu.button;

        // MENU's far corners open the menu, and a px past each is the water's.
        for (const [dx, dy] of [
          [1, 1],
          [139, 43],
        ] as const) {
          const before = opened();
          assert.ok(press(x + dx, y + dy));
          assert.equal(opened() - before, 1, `MENU at ${dx}, ${dy}`);
        }
        const before = opened();
        for (const [px, py] of [
          [x - 1, y + 20],
          [x + 70, y - 1],
          [x + 70, y + 45],
          // Where the tabs' row was: over the scope, over the card and between.
          [90, top - 20],
          [card.x + card.w / 2, top - 20],
          [width / 2, top - 40],
          [width - 200, top - 5],
        ] as const) {
          assert.equal(press(px, py), false, `${px}, ${py} is water`);
          // So a left press there begins what it begins on any water.
          const at = { clientX: px * scale, clientY: py * scale };
          const left = { button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', ...at };
          world.app.canvas.dispatch('pointerdown', left);
          assert.notEqual(chart.marquee, null, `${px}, ${py}: a selection box`);
          chart.cancelGesture();
        }
        assert.equal(opened(), before);

        // A tab answers over the whole of its 44, the 6 over its card among them.
        const page = () => `${chart.activeTab} ${chart.activePage}`;
        const at = new Map(row(world).tabs.map(({ button }) => [button.label, button]));
        const build = at.get('BUILD')!;
        const foundry = at.get('FOUNDRY')!;
        assert.ok(press(build.x + 1, top - 5));
        assert.match(page(), /^build /);
        assert.ok(press(foundry.x + foundry.w - 1, top + 37));
        assert.equal(page(), `units ${StructureKind.Foundry}`);
        assert.equal(press(build.x + 1, top - 7), false, 'over a tab’s reach: water');
        // The console's own dead space is still the console's.
        assert.ok(press(width / 2, 899), 'the foot under the blocks');
        assert.equal(page(), `units ${StructureKind.Foundry}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('gives no order for a right click on the console, and one for a click beside it', async () => {
    // docs/ui-ux.md §9, "A right click on the console gives no order" (#2375):
    // only the left button asked whose the point was, so a right click on a cell
    // sent the hull in hand to the water drawn behind the glass.
    for (const [width, scale, study] of [
      [WIDE, 1, false],
      [NARROW, 1, false],
      [WIDE, 1.5, false],
      [WIDE, 1, true],
    ] as const) {
      const world = await match(width * scale, Faction.Bathyarch, false, study, study);
      try {
        world.app.resize(width * scale, 900 * scale);
        world.chart.setUiScale(scale);
        world.frame(1);
        const chart = chartOf(world);
        const canvas = world.app.canvas;
        const said = () => world.log.names();
        const send = (type: string, x: number, y: number, buttons: number, keys: object = {}) =>
          canvas.dispatch(type, {
            button: type === 'pointermove' ? -1 : 2,
            buttons,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: x * scale,
            clientY: y * scale,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
            ...keys,
          });
        const click = (x: number, y: number, keys: object = {}) => {
          send('pointerdown', x, y, 2, keys);
          send('pointerup', x, y, 0, keys);
        };
        const top = chart.hudHeight() - CONSOLE_HEIGHT;
        const at = `${width} at ${scale}${study ? ', the study' : ''}`;

        // Every control of the console, on each page of the command card, and
        // the points no control is on: the scope, its rim and the bare foot.
        const scope = chart.minimapRect();
        const points: Array<[string, number, number]> = [
          ['the scope', scope.x + scope.size / 2, scope.y + scope.size / 2],
          ['the scope\u2019s corner', scope.x + 1, scope.y + 1],
          ['the foot', width / 2, 899],
          ['the console\u2019s top edge', width / 2, top],
        ];
        const section = chart.sectionRect();
        assert.equal(section !== null, study, `${at}: the premise, a section in the study alone`);
        if (section !== null) {
          points.push(['the section', section.x + section.size / 2, section.y + section.size / 2]);
        }
        for (const tab of ['squad', 'build', 'units']) {
          chart.activeTab = tab;
          world.frame(1);
          for (const list of [chart.barButtons, chart.fleetButtons, chart.yardButtons]) {
            for (const { label, x, y, w, h } of list) {
              points.push([`${tab}: ${label}`, x + w / 2, y + h / 2]);
            }
          }
        }
        assert.ok(
          points.some(([name]) => name.endsWith('MENU')),
          `${at}: MENU is among them`
        );
        assert.ok(points.length > 20, `${at}: ${points.length} points`);

        const { x, y } = row(world).menu.button;
        const water = [x - 12, y + 20] as const;
        // A hull in hand, then a yard: its rally point is a right click too. The
        // hull's order beside MENU is an attack where a contact is in reach there.
        for (const [held, order] of [
          [11, /\bon(Move|Attack)Order\b/],
          [21, /\bonRallyOrder\b/],
        ] as const) {
          chart.selected.clear();
          chart.selected.add(held);
          chart.onSelectionChanged();
          world.frame(1);
          const before = said().length;
          for (const [name, px, py] of points) {
            for (const keys of [{}, { shiftKey: true }, { ctrlKey: true }]) {
              click(px, py, keys);
              const sent = said().slice(before);
              assert.deepEqual(sent, [], `${at}: ${name}, ${JSON.stringify(keys)}`);
            }
          }
          // §8's Alt preview prices the click under the cursor, so where there is
          // no click to give there is nothing to price.
          const priced = (px: number, py: number) => {
            send('pointermove', px, py, 0);
            return chart.clickPreview(chart.selectedUnits());
          };
          if (held === 11) {
            for (const [name, px, py] of points) {
              assert.equal(priced(px, py), null, `${at}: ${name}, priced`);
            }
            assert.notEqual(priced(...water), null, `${at}: the water beside MENU, priced`);
          }
          // The water beside MENU is the player's, and still takes the order.
          click(...water);
          assert.match(said().slice(before).join(' '), order, `${at}: beside MENU`);
        }

        // The press decides whose the click is, wherever inside the slop it ends.
        const given = said().length;
        send('pointerdown', x + 1, y + 20, 2);
        send('pointerup', x - 2, y + 20, 0);
        assert.equal(said().length, given, `${at}: pressed on MENU, let go beside it`);
        // And a right drag that begins on the console is still the camera's.
        const yaw = () => world.conn.frame.yawDeg;
        const from = yaw();
        send('pointerdown', width / 2, 899, 2);
        send('pointermove', width / 2 + 60, 899, 2);
        assert.notEqual(yaw(), from, `${at}: a right drag from the console orbits`);
        send('pointerup', width / 2 + 60, 899, 0);
        assert.equal(said().length, given, `${at}: and gives no order`);
      } finally {
        world.teardown();
      }
    }
  });

  it('stands clear of the depth readout, whose words step down in a narrow window', async () => {
    // The two share a row (docs/ui-ux.md §2), and the longest preview of a held
    // Alt runs the readout furthest: 29 glyphs, in the widest of the data faces,
    // 0.612 em for the shim's 0.55.
    const cost = { seconds: 0, dives: false, breaksSilence: false, level: false };
    const ground = { crushes: false, follows: false, stopsShort: false };
    const previews = [
      null,
      { depthM: 2600, ...cost, ...ground, breaksSilence: true, crushes: true },
      { depthM: 2600, ...cost, ...ground, dives: true, follows: true, stopsShort: true },
    ];
    await inFace(0.612 / 0.55, async () => {
      for (const faction of NAVIES) {
        const world = await match(1920, faction);
        const chart = chartOf(world);
        let preview: object | null = null;
        mock.method(chart, 'clickPreview', () => preview);
        chart.pointerOverWater = true;
        try {
          for (const width of [1920, 1280, 577, 576, 520, 450, 400]) {
            world.app.resize(width, 900);
            for (preview of previews) {
              chart.previewPing = preview !== null;
              world.frame(1);
              const { x, y, w } = chart.readoutCapsule!;
              const menu = row(world).menu.button;
              const words = chart.ribbonReadout;
              const at = `${faction} at ${width}: ${words.text}`;
              assert.ok(y < menu.y + menu.h && menu.y < y + 44, `${at}: the premise, one row`);
              assert.ok(x + w <= menu.x - 8, `${at}: to ${x + w}, MENU from ${menu.x}`);
              assert.ok(words.x + words.width <= x + w - 22 + 1e-6, `${at}: on the rim`);
              const px = Number(words.style.fontSize);
              if (width >= 577 || preview === null) assert.equal(px, 20, `${at}: the frames' size`);
              else assert.ok(px >= 9 && px < 20, `${at}: ${px} px`);
            }
          }
        } finally {
          world.teardown();
        }
      }
    });
  });

  it('sets each word as the frames do, and lights the page on show in no ink', async () => {
    for (const [faction, size] of [
      [Faction.Bathyarch, 13],
      [Faction.Pelagia, 12],
      [Faction.Directorate, 13],
      [Faction.Hadron, 12],
    ] as const) {
      const world = await match(1920, faction);
      try {
        const { tabs, menu } = row(world);
        for (const { button, word } of tabs) {
          assert.equal(word.style.fontFamily, DRESS.fontDisplay, button.label);
          assert.equal(word.style.fontWeight, DRESS.displayWeight);
          assert.equal(word.style.fontSize, size);
          assert.equal(word.style.fill, button.active ? CHROME.text : CHROME.textDim);
          assert.ok(!word.style.dropShadow, 'a place is not lit');
          const [left, right] = [word.x - button.x, button.x + button.w - word.x - word.width];
          assert.ok(Math.abs(left - right) <= 1, `${button.label}: ${left} and ${right}`);
        }
        assert.deepEqual(
          tabs.filter(({ button }) => button.active).map(({ button }) => button.label),
          ['SQUAD']
        );
        const pills = fills(world).filter((f) => f.color === 0xffffff && f.alpha === 0.13);
        assert.equal(pills.length, 1, 'one white pill, under the page on show');
        const lines = chartOf(world).barGraphics.context.instructions.filter((each) => {
          const style = each.data.style as { color?: number; alpha?: number };
          return each.action === 'stroke' && style.color === 0xffffff && style.alpha === 0.55;
        });
        assert.equal(lines.length, 1, 'and one white line along its top');
        assert.equal(menu.word.text, 'MENU');
        assert.equal(menu.word.style.fontFamily, DRESS.fontBody);
        assert.deepEqual([menu.word.style.fontSize, menu.word.style.fontWeight], [14, '600']);
        assert.equal(menu.word.style.fill, CHROME.text);
        assert.equal(menu.word.x, menu.button.x + 38, 'clear of its three lines');
        assert.equal(menu.cap.text, 'ESC');
        assert.equal(menu.cap.style.fontFamily, DRESS.fontData);
        assert.equal(menu.cap.style.fill, CHROME.textDim);
        assert.ok(menu.word.x + menu.word.width < menu.cap.x - 6, 'and of its cap');
        assert.equal(menu.cap.x + Math.ceil(menu.cap.width) + 6, menu.button.x + 140 - 14);
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * The tabs' words in the four title faces, em a word, as Chromium measured
   * them: the runner sets every face at one width, and which word crowds which
   * is the faces' own.
   */
  const WORD_EM: Record<string, Record<string, number>> = {
    Oxanium: { BUILD: 2.891, FOUNDRY: 4.678, SLIPWAY: 4.24, BASTION: 4.271, SQUAD: 3.345 },
    Audiowide: { BUILD: 3.475, FOUNDRY: 5.709, SLIPWAY: 5.209, BASTION: 5.125, SQUAD: 4.129 },
    'Saira Stencil One': {
      BUILD: 2.912,
      FOUNDRY: 4.649,
      SLIPWAY: 4.334,
      BASTION: 4.295,
      SQUAD: 3.366,
    },
    'Bruno Ace SC': { BUILD: 3.814, FOUNDRY: 6.44, SLIPWAY: 5.802, BASTION: 5.794, SQUAD: 4.668 },
  };
  /** Runs `body` with those words as wide as their navy's face sets them. */
  const inTitleFaces = async (body: () => Promise<void>): Promise<void> => {
    const measure = CanvasTextMetrics.measureText.bind(CanvasTextMetrics);
    const faces = mock.method(CanvasTextMetrics, 'measureText', (...args: unknown[]) => {
      const metrics = (measure as (...a: unknown[]) => CanvasTextMetrics)(...args);
      const [word, style] = args as [string, Text['style']];
      const face = Object.keys(WORD_EM).find((name) => String(style.fontFamily).includes(name));
      const em = face === undefined ? undefined : WORD_EM[face]![word];
      if (em === undefined) return metrics;
      const width = em * Number(style.fontSize) + style.letterSpacing * (word.length - 1);
      return Object.assign(Object.create(metrics), { width });
    });
    try {
      await body();
    } finally {
      faces.mock.restore();
    }
  };

  it('gives each word its own room, at the sizes §12.5 says, in every navy', async () => {
    await inTitleFaces(async () => {
      for (const [faction, narrow, wide] of [
        [Faction.Bathyarch, 13, 13],
        [Faction.Pelagia, 12, 12],
        [Faction.Directorate, 13, 13],
        [Faction.Hadron, 11, 12],
      ] as const) {
        for (const [width, size] of [
          [578, narrow],
          [NARROW, narrow],
          [WIDE, wide],
        ] as const) {
          const world = await match(width, faction, true);
          try {
            const { tabs, menu } = row(world);
            const at = `${DRESS.name} at ${width}`;
            assert.deepEqual(
              tabs.map(({ button }) => button.label),
              ALL
            );
            for (const { button, word } of tabs) {
              assert.equal(word.style.fontSize, size, `${at}: ${button.label}`);
              assert.ok(button.w >= 52, `${at}: ${button.label} is ${button.w} wide`);
              assert.ok(word.x - button.x >= 3.5, `${at}: ${button.label} at its pill's end`);
              assert.ok(button.x + button.w - word.x - word.width >= 3.5, `${at}: ${button.label}`);
            }
            const { commands: card } = chartOf(world).consoleBlocks();
            const last = tabs.at(-1)!.button;
            assert.ok(last.x + last.w <= card.x + card.w - 12, `${at}: off the card`);
            assert.ok(last.x + last.w <= width - 12, `${at}: off the screen`);
            assert.deepEqual([menu.button.x, menu.button.w], [width - 148, 140], `${at}: MENU`);
          } finally {
            world.teardown();
          }
        }
      }
    });
  });

  it('moves no tab for one that comes or goes after it', async () => {
    for (const width of [NARROW, WIDE]) {
      const world = await match(width, Faction.Hadron, true);
      try {
        const chart = chartOf(world);
        const places = () =>
          row(world).tabs.map(({ button }) => [button.label, button.x, button.w].join(' '));
        const five = places();
        assert.equal(five.length, 5, 'the premise');
        // The Bastion's page goes, and SQUAD stands where its tab was.
        chart.activePage = StructureKind.Foundry;
        world.frame(1);
        assert.deepEqual(places().slice(0, 3), five.slice(0, 3), `four at ${width}`);
        const [, x] = five[3]!.split(' ');
        assert.equal(places()[3]!.split(' ')[1], x);
        // And with nothing in hand SQUAD goes too.
        chart.selected.clear();
        chart.onSelectionChanged();
        world.frame(1);
        assert.deepEqual(places(), five.slice(0, 3), `three at ${width}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('closes the tabs up to what a window too narrow for the card shows of it', async () => {
    await inTitleFaces(async () => {
      for (const faction of NAVIES) {
        const world = await match(1280, faction, true);
        try {
          let last = Infinity;
          for (const width of [578, 560, 540, 520, 500, 480, 463]) {
            world.app.resize(width, 720);
            world.frame(1);
            const { tabs, menu } = row(world);
            const at = `${DRESS.name} at ${width}`;
            assert.equal(tabs.length, 5, at);
            const sizes = [...new Set(tabs.map(({ word }) => Number(word.style.fontSize)))];
            assert.equal(sizes.length, 1, `${at}: one row, one size`);
            assert.ok(sizes[0]! >= 9 && sizes[0]! <= last, `${at}: ${sizes[0]} px after ${last}`);
            last = sizes[0]!;
            for (const { button } of tabs) {
              assert.ok(button.w >= 44, `${at}: ${button.label} under §11's floor`);
              assert.ok(button.x + button.w <= width, `${at}: ${button.label} off the screen`);
            }
            // Which costs MENU nothing: they no longer share a line.
            assert.deepEqual([menu.button.w, menu.cap.visible], [140, true], at);
          }
          assert.equal(last, 9, 'down to the floor');
        } finally {
          world.teardown();
        }
      }
    });
  });

  it('names Esc in the drawn hint, second, so a narrow window keeps it', async () => {
    // 0.616 em a glyph, over the widest data face, Space Mono at 0.612.
    await inFace(1.12, async () => {
      for (const faction of NAVIES) {
        const world = await match(1280, faction, true);
        try {
          for (const width of [420, 480, 540, 578, 611, 612, 740, 1280]) {
            world.app.resize(width, 720);
            world.frame(1);
            const line = hintOnMenu(world);
            assert.ok(line.text.startsWith('MENU  ·  ESC key'), `at ${width}: ${line.text}`);
            const end = line.x + line.width;
            assert.ok(end <= width - 12, `at ${width}: ${end} px, off the screen`);
          }
        } finally {
          world.teardown();
        }
      }
    });
  });

  it('wears ESC exactly while Esc opens the menu, and moves nothing when it does not', async () => {
    const states: Array<[string, boolean, (world: Booted) => void]> = [
      ['nothing pending', true, () => {}],
      ['a placement', false, (w) => (chartOf(w).pendingBuild = StructureKind.Foundry)],
      ['an attack-move', false, (w) => (chartOf(w).pendingAttackMove = true)],
      ['a destination', false, (w) => w.chart.armDestination()],
      ['NAV', false, (w) => w.chart.toggleNavigation()],
    ];
    for (const [what, opens, arm] of states) {
      const world = await match(1920, Faction.Bathyarch, false, true);
      try {
        const rest = row(world).menu;
        const at = [rest.button.x, rest.button.w, rest.word.x];
        arm(world);
        world.frame(1);
        const { menu } = row(world);
        assert.equal(menu.cap.visible, opens, what);
        assert.deepEqual([menu.button.x, menu.button.w, menu.word.x], at, what);
        // The hint line names the key on the same terms.
        const does = 'settings and controls  ·  the way out of the match';
        const says = opens ? `MENU  ·  ESC key  ·  ${does}` : `MENU  ·  ${does}`;
        assert.equal(hintOnMenu(world).text, says, what);
        dispatchWindow('keydown', { code: 'Escape', preventDefault: () => {} });
        assert.equal(world.log.names().includes('onOpenMenu'), opens, `${what}: the key itself`);
        // Let go, the next press opens it, and the cap is back to say so.
        world.frame(1);
        assert.equal(row(world).menu.cap.visible, true, `${what}, let go`);
      } finally {
        world.teardown();
      }
    }
  });

  it('keeps the cap through a selection box, and one tab where there is no economy', async () => {
    const world = await match(1920);
    try {
      const chart = chartOf(world);
      chart.marquee = { x0: 10, y0: 10, x1: 90, y1: 90 };
      world.frame(1);
      assert.equal(row(world).menu.cap.visible, true);
      chart.marquee = null;
      world.chart.setMissionLocks([{ ability: 'construction', reason: 'withheld' }]);
      world.frame(1);
      const { tabs } = row(world);
      assert.deepEqual(
        tabs.map(({ button }) => [button.label, button.x]),
        [['SQUAD', chart.consoleBlocks().commands.x + 12]]
      );
    } finally {
      world.teardown();
    }
  });
});

describe("the depth ladder's marks (docs/ui-ux.md §12.5, #2182)", () => {
  type Rect = { x: number; y: number; w: number; h: number };
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    ladderNames: Record<'lid' | 'shelf' | 'mid' | 'abyss' | 'duct', Text>;
    orderedDepth: Text;
    ribbonReadout: Text;
    readoutCapsule: Rect | null;
    ribbonGraphics: Graphics;
    glass: object | null;
  };
  type Staged = { id: number; depth: number; depthOrder?: number; pressureRating?: number };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];

  /** The canned match as `faction`, the staged hulls in hand at their depths. */
  async function match(hulls: Staged[], faction = Faction.Directorate, height = 1080) {
    const world = await boot({ width: 1920 });
    world.app.resize(1920, height);
    world.chart.setIdentity(0, faction);
    stage(world, hulls);
    world.frame(2);
    return world;
  }
  let tick = 301;
  function stage(world: Booted, hulls: Staged[]): void {
    const base = cannedSnapshot(tick++);
    world.chart.applySnapshot({
      ...base,
      units: base.units.map((unit) => ({
        ...unit,
        pressureRating: 3,
        ...hulls.find(({ id }) => id === unit.id),
      })),
    });
    const chart = chartOf(world);
    chart.selected.clear();
    for (const { id } of hulls) chart.selected.add(id);
    chart.onSelectionChanged();
  }

  type Drawn = { how: string; color: number; alpha: number; width: number; steps: Step[] };
  type Step = { action: string; data: number[] };
  /** What the ladder's layer holds, in the order it is painted. */
  const drawn = (world: Booted): Drawn[] =>
    chartOf(world).ribbonGraphics.context.instructions.map((each) => {
      const { style, path } = each.data as unknown as {
        style: { color: number; alpha: number; width?: number };
        path: GraphicsPath;
      };
      return {
        how: each.action,
        color: style.color,
        alpha: style.alpha,
        width: style.width ?? 0,
        // A fill's own shapes: Pixi opens each path at the last one's end.
        steps: (path.instructions as unknown as Step[]).filter(
          ({ action }) => each.action === 'stroke' || action !== 'moveTo'
        ),
      };
    });
  /** The circles of radius `r`, filled or stroked, with where each falls in the painting. */
  const circles = (world: Booted, how: string, r: number) =>
    drawn(world).flatMap(({ how: did, color, alpha, width, steps }, at) =>
      did !== how
        ? []
        : steps
            .filter(({ action, data }) => action === 'circle' && data[2] === r)
            .map(({ data }) => ({ x: data[0]!, y: data[1]!, color, alpha, width, at }))
    );
  /** The tube at 1,920 by `height`, from the doc's own numbers. */
  const depthAt = (m: number, height = 1080): number => {
    const top = 74 + 14;
    const foot = height - CONSOLE_HEIGHT - 62 - 8 - 14;
    return top + ((foot - top) * m) / 3000;
  };
  const near = (a: number, b: number, by = 1e-6): boolean => Math.abs(a - b) <= by;
  const middle = (text: Text): number => text.y + text.height / 2;

  it("draws the frames' own case in all four navies", async () => {
    for (const faction of NAVIES) {
      const world = await match([{ id: 11, depth: 1140, depthOrder: 1200 }], faction);
      try {
        const chart = chartOf(world);
        const who = DRESS.name;
        const dots = circles(world, 'fill', 3.5);
        assert.equal(dots.length, 1, `${who}: one dot`);
        assert.ok(near(dots[0]!.y, depthAt(1140)) && dots[0]!.x === 23, `${who}: at its depth`);
        assert.equal(dots[0]!.color, UI.friendly);
        const rings = circles(world, 'stroke', 8.5).filter(({ width }) => width === 2);
        assert.equal(rings.length, 1, `${who}: one ring round it`);
        assert.ok(near(rings[0]!.y, depthAt(1140)) && rings[0]!.color === UI.friendly);
        assert.equal(circles(world, 'stroke', 8.5).length, 3, `${who}: and its light, twice`);

        // Its order: nine dashes round the depth ordered, and that depth
        // beside them, 12 under their middle.
        const order = drawn(world).filter(({ how, width }) => how === 'stroke' && width === 1.3);
        const arcs = order.flatMap(({ steps }) => steps.filter(({ action }) => action === 'arc'));
        assert.equal(arcs.length, 9, `${who}: a dashed ring`);
        for (const { data } of arcs) {
          assert.ok(data[0] === 23 && near(data[1]!, depthAt(1200)) && data[2] === 8);
        }
        assert.deepEqual([order[0]!.color, order[0]!.alpha], [UI.friendly, 0.9]);
        const figure = chart.orderedDepth;
        assert.ok(figure.visible);
        assert.equal(figure.text, '\u2192 1,200 m');
        assert.equal(figure.style.fill, UI.friendly);
        assert.equal(figure.style.fontFamily, DRESS.fontData, `${who}: in its data face`);
        assert.equal(figure.style.fontSize, 12);
        assert.equal(figure.x, 44);
        assert.ok(near(middle(figure), depthAt(1200) + 12, 0.5), `${who}: under its ring`);
      } finally {
        world.teardown();
      }
    }
  });

  it('shows every hull in hand, and a crushed one over the rest', async () => {
    const world = await match([
      { id: 11, depth: 900, depthOrder: 1700 },
      // Rated to 1,800 m, and under it: the water is crushing this one.
      { id: 12, depth: 2300, pressureRating: 2 },
      { id: 13, depth: 1000, depthOrder: 600 },
    ]);
    try {
      const chart = chartOf(world);
      const rings = circles(world, 'stroke', 8.5).filter(({ width }) => width === 2);
      const dots = circles(world, 'fill', 3.5);
      assert.deepEqual(
        dots.map(({ y }) => Math.round(y)),
        [900, 1000, 2300].map((m) => Math.round(depthAt(m))),
        'a dot for each, the crushed hull painted last'
      );
      assert.deepEqual(
        dots.map(({ color }) => color),
        [UI.friendly, UI.friendly, UI.threat]
      );
      assert.deepEqual(
        rings.map(({ color }) => color),
        [UI.friendly, UI.friendly, UI.threat]
      );
      assert.ok(
        Math.min(...dots.map(({ at }) => at)) > Math.max(...rings.map(({ at }) => at)),
        'every dot over every ring'
      );
      // The light is the lead hull's alone, whose depth the readout gives.
      const light = circles(world, 'stroke', 8.5).filter(({ width }) => width > 2);
      assert.equal(light.length, 2);
      for (const { y, color } of light)
        assert.ok(near(y, depthAt(900)) && color === UI.friendly, 'round the lead');
      assert.match(chart.ribbonReadout.text, /^900 m/, 'the premise: the lead is the readout');

      // Two orders, two dashed rings, a hairline to each and one figure.
      const strokes = drawn(world).filter(({ how, width }) => how === 'stroke' && width === 1.3);
      assert.deepEqual(
        strokes.map(({ steps }) =>
          Math.round(steps.find(({ action }) => action === 'arc')!.data[1]!)
        ),
        [1700, 600].map((m) => Math.round(depthAt(m)))
      );
      const ways = drawn(world).filter(({ how, alpha }) => how === 'fill' && alpha === 0.45);
      assert.equal(ways.length, 2, 'a hairline to each');
      for (const { steps } of ways) {
        const [x, y, w, h] = steps.find(({ action }) => action === 'rect')!.data;
        assert.deepEqual([x, w], [22.5, 1]);
        assert.ok(h! > 0);
        const ends = [depthAt(600) + 8, depthAt(1000) - 8.5, depthAt(900) + 8.5, depthAt(1700) - 8];
        assert.ok(
          (y! > ends[0]! && y! + h! < ends[1]!) || (y! > ends[2]! && y! + h! < ends[3]!),
          `${y} to ${y! + h!}: from ring to ring`
        );
      }
      assert.equal(chart.orderedDepth.text, '\u2192 1,700 m', "the first hull's that has one");
      stage(world, [
        { id: 11, depth: 900 },
        { id: 13, depth: 900, depthOrder: 600 },
      ]);
      world.frame(1);
      assert.equal(chart.orderedDepth.text, '\u2192 600 m');
      stage(world, [{ id: 11, depth: 900 }]);
      world.frame(1);
      assert.equal(chart.orderedDepth.visible, false, 'no order, no figure');
    } finally {
      world.teardown();
    }
  });

  it('lights the lead in the threat ink while the water crushes it', async () => {
    const world = await match([{ id: 11, depth: 2300, pressureRating: 2 }]);
    try {
      for (const { color } of circles(world, 'stroke', 8.5)) assert.equal(color, UI.threat);
    } finally {
      world.teardown();
    }
  });

  it('gives each band its water, and hatches the Lid and the duct', async () => {
    const world = await match([{ id: 11, depth: 700 }]);
    try {
      const fills = drawn(world).filter(({ how, steps }) => how === 'fill' && steps[0]);
      const span = (steps: Step[]): [number, number] => {
        const points = steps.find(({ action }) => action === 'poly')!.data[0] as unknown;
        const ys = (points as number[]).filter((_, i) => i % 2 === 1);
        return [Math.min(...ys), Math.max(...ys)];
      };
      const waters = [
        [UI.threat, 0.1, 0, 150],
        [0x4696aa, 0.42, 150, 400],
        [0x28608c, 0.46, 400, 1800],
        [0x162c56, 0.6, 1800, 3000],
      ] as const;
      for (const [color, alpha, from, to] of waters) {
        const water = fills.filter((each) => each.color === color && each.alpha === alpha);
        assert.equal(water.length, 1, `${from} m`);
        const [y0, y1] = span(water[0]!.steps);
        assert.ok(near(y0, depthAt(from)) && near(y1, depthAt(to)), `${from} to ${to} m`);
      }
      // The bounds, 4 past the tube each side.
      const bounds = fills.find(({ color, alpha }) => color === CHROME.frame && alpha === 0.65)!;
      assert.deepEqual(
        bounds.steps.map(({ data }) => [data[0], Math.round(data[1]! + 0.5), data[2]]),
        [150, 400, 1800].map((m) => [13, Math.round(depthAt(m)), 20])
      );

      const stripes = (width: number) =>
        drawn(world)
          .filter((each) => each.how === 'stroke' && each.width === width)
          .map(({ color, alpha, steps }) => {
            const ends = steps.map(({ data }) => data as [number, number]);
            const ys = ends.map(([, y]) => y);
            const fall = Math.sign(ends[1]![1] - ends[0]![1]);
            return { color, alpha, fall, from: Math.min(...ys), to: Math.max(...ys) };
          });
      const [lid] = stripes(1.8);
      assert.deepEqual([lid!.color, lid!.alpha, lid!.fall], [UI.threat, 0.85, -1], 'the Lid');
      assert.ok(lid!.from >= depthAt(0) && lid!.to <= depthAt(150) + 1e-6);
      const duct = stripes(1.4);
      assert.equal(duct.length, 2, 'the duct, in two halves round its line');
      for (const { color, alpha, fall } of duct)
        assert.deepEqual([color, alpha, fall], [CHROME.tells, 0.9, 1], 'the other way');
      assert.ok(duct[0]!.from >= depthAt(1100) - 1e-6 && duct[1]!.to <= depthAt(1300) + 1e-6);
      assert.ok(duct[0]!.to <= depthAt(1200) - 2.5 + 1e-6, 'clear of the thermocline over it');
      assert.ok(duct[1]!.from >= depthAt(1200) + 2.5 - 1e-6, 'and under it');

      // The thermocline: 16 across at 1,200 m, 3 on and 2 off.
      const layer = fills.find(({ color, alpha }) => color === CHROME.tells && alpha === 1)!;
      assert.deepEqual(
        layer.steps.map(({ data }) => [data[0], data[2]]),
        [
          [15, 3],
          [20, 3],
          [25, 3],
          [30, 1],
        ]
      );
      for (const { data } of layer.steps) assert.ok(near(data[1]! + data[3]! / 2, depthAt(1200)));
    } finally {
      world.teardown();
    }
  });

  it('names the waters beside it at 12 px in the body face, while a hull is in hand', async () => {
    const SAYS = { lid: 'LID', shelf: 'SHELF', mid: 'MID', abyss: 'ABYSS', duct: 'DUCT' };
    for (const faction of NAVIES) {
      const world = await match([{ id: 11, depth: 700 }], faction);
      try {
        const { ladderNames, orderedDepth } = chartOf(world);
        const at = { lid: 75, shelf: 275, mid: 800, abyss: 2400 };
        for (const [name, text] of Object.entries(ladderNames) as Array<
          [keyof typeof SAYS, Text]
        >) {
          assert.equal(text.text, SAYS[name]);
          assert.ok(text.visible);
          assert.equal(text.x, 44, '6 clear of the pane');
          assert.equal(text.style.fontFamily, DRESS.fontBody, DRESS.name);
          assert.deepEqual([text.style.fontSize, text.style.fontWeight], [12, '600']);
          const ink = { lid: UI.threat, duct: CHROME.tells }[name as string] ?? CHROME.textDim;
          assert.equal(text.style.fill, ink, name);
          const wanted = name === 'duct' ? depthAt(1200) - 16 : depthAt(at[name]);
          assert.ok(near(middle(text), wanted, 0.5), `${name} at ${middle(text)}, not ${wanted}`);
          const { color, alpha } = text.style.dropShadow as TextDropShadow;
          assert.deepEqual([color, alpha], [0x000000, 0.9], 'its dark shadow');
        }
        assert.ok(orderedDepth.style.dropShadow, 'and the depth ordered wears it');
        chartOf(world).selected.clear();
        chartOf(world).onSelectionChanged();
        world.frame(1);
        for (const text of Object.values(ladderNames)) assert.equal(text.visible, false);
        assert.equal(drawn(world).length, 0, 'nothing in hand, nothing drawn');
      } finally {
        world.teardown();
      }
    }
  });

  it("keeps the Lid's name in the threat ink of the palette in force", async () => {
    const world = await match([{ id: 11, depth: 700, depthOrder: 900 }]);
    try {
      for (const name of PALETTE_NAMES) {
        world.chart.setPalette(name);
        world.frame(1);
        assert.equal(chartOf(world).ladderNames.lid.style.fill, PALETTES[name].ui.threat, name);
        assert.equal(chartOf(world).orderedDepth.style.fill, PALETTES[name].ui.friendly, name);
      }
    } finally {
      world.chart.setPalette('standard');
      world.teardown();
    }
  });

  it('drops the figure\u2019s arrow under a panel, and nowhere else', async () => {
    const world = await match([{ id: 11, depth: 700, depthOrder: 1700 }]);
    const chart = chartOf(world);
    try {
      const y = depthAt(1700) + 12;
      const wide = chart.orderedDepth.width;
      const end = 44 + wide;
      assert.ok(end > RIBBON_UNITS, `the premise: ${end} runs past the orders panel's edge`);
      const cases: Array<[string, PanelRect, boolean]> = [
        ['the panel beside it', { x: RIBBON_UNITS, y: 74, width: 288, height: y - 74 }, true],
        ['ending over it', { x: RIBBON_UNITS, y: 74, width: 288, height: y - 6 - 74 }, false],
        ['starting past its end', { x: end + 1, y: 74, width: 288, height: 900 }, false],
      ];
      for (const [what, panel, covered] of cases) {
        for (let frame = 0; frame < 3; frame++) {
          world.chart.setPanelRects([panel]);
          world.frame(1);
          const says = covered ? '1,700 m' : '\u2192 1,700 m';
          assert.equal(chart.orderedDepth.text, says, `${what}, frame ${frame}`);
        }
        if (covered) {
          const { x, width } = chart.orderedDepth;
          assert.ok(x + width <= RIBBON_UNITS + 1, `${x + width}: clear of the panel`);
        }
      }
    } finally {
      world.teardown();
    }
  });

  it('gives up the hatch and the name of a duct too short to draw', async () => {
    const short = CONSOLE_HEIGHT + 62 + 8 + 28 + 74;
    for (const [tube, stands] of [
      [89, false],
      [91, true],
    ] as const) {
      const world = await match([{ id: 11, depth: 700 }], Faction.Directorate, short + tube);
      try {
        const hatch = drawn(world).filter((each) => each.how === 'stroke' && each.width === 1.4);
        assert.equal(chartOf(world).ladderNames.duct.visible, stands, `${tube} tall`);
        assert.equal(hatch.length > 0, stands, `${tube} tall`);
        const layer = drawn(world).filter(
          ({ color, alpha }) => color === CHROME.tells && alpha === 1
        );
        assert.equal(layer.length, 1, 'the thermocline stands');
      } finally {
        world.teardown();
      }
    }
  });

  it('is not drawn where its names could not stand apart', async () => {
    const short = CONSOLE_HEIGHT + 62 + 8 + 28 + 74;
    for (const [tube, stands] of [
      [74, false],
      [75, true],
    ] as const) {
      const world = await match([{ id: 11, depth: 700 }], Faction.Directorate, short + tube);
      try {
        const { ladderNames, ribbonReadout } = chartOf(world);
        assert.equal(drawn(world).length > 0, stands, `${tube} tall`);
        assert.equal(ladderNames.shelf.visible, stands, `${tube} tall`);
        assert.equal(ribbonReadout.visible, stands, `${tube} tall: and its readout with it`);
      } finally {
        world.teardown();
      }
    }
  });

  it("breaks the Directorate's 400 m line round a word that stands on it", async () => {
    for (const height of [626, 700, 768, 847]) {
      const world = await match([{ id: 11, depth: 1140 }], Faction.Directorate, height);
      try {
        const chart = chartOf(world);
        const y = depthAt(400, height);
        let struck = 0;
        for (let order = 0; order <= 500; order += 10) {
          stage(world, [{ id: 11, depth: 1140, depthOrder: order }]);
          world.frame(1);
          const where = `ordered to ${order} m, ${height} tall`;
          const dashes = drawn(world)
            .filter(
              ({ how, color, alpha }) => how === 'fill' && color === CHROME.frame && alpha === 0.55
            )
            .flatMap(({ steps }) => steps.map(({ data }) => data));
          assert.equal(dashes[0]?.[0], 29, `${where}: the line leaves the tube`);
          for (const word of [...Object.values(chart.ladderNames), chart.orderedDepth]) {
            if (!word.visible || Math.abs(middle(word) - y) >= 8) continue;
            struck += 1;
            for (const [x, , w] of dashes) {
              assert.ok(
                x! + w! <= word.x - 4 || x! >= word.x + word.width + 4,
                `${where}: a dash at ${x} runs into ${word.text}`
              );
            }
          }
          // On the bound it runs out of, whose middle is the depth.
          for (const [, top, , h] of dashes) assert.ok(near(top! + h! / 2, y), `${where}: ${top}`);
        }
        assert.ok(struck > 3, `the premise at ${height}: ${struck} orders stand on the line`);
        stage(world, [{ id: 11, depth: 1140, depthOrder: 1200 }]);
        world.frame(1);
        const whole = drawn(world).filter(
          ({ color, alpha }) => color === CHROME.frame && alpha === 0.55
        );
        const count = whole.reduce((sum, { steps }) => sum + steps.length, 0);
        assert.equal(count, 16, `${height}: whole again, 29 to 92 at 2 on and 2 off`);
      } finally {
        world.teardown();
      }
    }
  });

  it('writes a depth over that line, which stays whole, from 848 units of height up', async () => {
    for (const height of [848, 926, 944, 1080, 1440]) {
      const world = await match([{ id: 11, depth: 1140 }], Faction.Directorate, height);
      try {
        const chart = chartOf(world);
        const y = depthAt(400, height);
        let over = 0;
        for (let order = 0; order <= 600; order += 5) {
          stage(world, [{ id: 11, depth: 1140, depthOrder: order }]);
          world.frame(1);
          const where = `ordered to ${order} m, ${height} tall`;
          const line = drawn(world).filter(
            ({ how, color, alpha }) => how === 'fill' && color === CHROME.frame && alpha === 0.55
          );
          const dashes = line.reduce((sum, { steps }) => sum + steps.length, 0);
          assert.equal(dashes, 16, `${where}: 29 to 92 at 2 on and 2 off`);
          // As drawn, so the half unit a seat is rounded by is in it.
          const at = middle(chart.orderedDepth);
          assert.ok(Math.abs(at - y) >= 8 - 1e-6, `${where}: ${at} is on the line at ${y}`);
          assert.equal(at < y, order < 400, `${where}: its own side of the line`);
          if (order < 400 && depthAt(order, height) + 12 > y - 8) {
            over += 1;
            assert.ok(at > y - 9.01, `${where}: ${y - at} over the line, not 8`);
          }
        }
        assert.ok(over > 3, `the premise at ${height}: ${over} orders wanted the line's place`);
      } finally {
        world.teardown();
      }
    }
    // No other navy has the line, so none moves a depth for it.
    for (const faction of NAVIES.filter((navy) => navy !== Faction.Directorate)) {
      const world = await match([{ id: 11, depth: 1140, depthOrder: 380 }], faction);
      try {
        const at = middle(chartOf(world).orderedDepth);
        assert.ok(near(at, depthAt(380) + 12, 0.5), `${DRESS.name}: 12 under its ring`);
      } finally {
        world.teardown();
      }
    }
  });

  it('keeps the focus tick clear of a ring, and the click preview across the tube', async () => {
    const world = await match([{ id: 11, depth: 900 }]);
    try {
      const chart = chartOf(world) as unknown as {
        previewPing: boolean;
        pointerOverWater: boolean;
      };
      world.conn.raiseFocusBy(world.conn.focusDepth() - 900);
      world.frame(1);
      const y = depthAt(900);
      const tick = drawn(world).filter(({ color, alpha }) => color === UI.text && alpha === 0.85);
      assert.equal(tick.length, 1, 'one tick, in the text ink');
      const points = tick[0]!.steps[0]!.data[0] as unknown as number[];
      [33, y, 38, y - 4, 38, y + 4].forEach((at, i) => {
        assert.ok(near(points[i]!, at), `${points}: a chevron at the focus's depth`);
      });
      const ring = circles(world, 'stroke', 8.5).find(({ width }) => width === 2)!;
      assert.ok(near(ring.y, y), 'the premise: a hull at the depth the focus is at');
      assert.ok(points[0]! >= ring.x + 8.5 + 1, "its point is clear of that hull's ring");

      // The preview: a bar across the tube at the depth the click would order,
      // in the ink of its cost.
      const costs = [
        [{ crushes: true, dives: true }, UI.threat, 1],
        [{ crushes: false, dives: true }, sigColor(DEPTH.DESCENT_SIG), 0.8],
        [{ crushes: false, dives: false }, UI.accent, 0.8],
      ] as const;
      for (const [cost, ink, alpha] of costs) {
        const preview = mock.method(
          chart as unknown as { clickPreview(): unknown },
          'clickPreview',
          () => ({ depthM: 1500, seconds: 60, ...cost })
        );
        chart.previewPing = true;
        chart.pointerOverWater = true;
        world.frame(1);
        preview.mock.restore();
        const bars = drawn(world).filter(({ steps }) => {
          const [x, , w, h] = steps[0]!.data;
          return steps[0]!.action === 'rect' && x === 13 && w === 20 && h === 4;
        });
        assert.equal(bars.length, 1, 'one bar, 20 across');
        assert.deepEqual([bars[0]!.color, bars[0]!.alpha], [ink, alpha]);
        assert.ok(near(bars[0]!.steps[0]!.data[1]! + 2, depthAt(1500)));
      }
    } finally {
      world.teardown();
    }
  });

  it('stands in its pane, level with the orders panel, which ends at 384', async () => {
    const world = await match([{ id: 11, depth: 700 }]);
    try {
      const chart = chartOf(world);
      const panes: PaneRect[] = [];
      chart.glass = {
        host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
        sync: (_dress: unknown, rects: PaneRect[]) => panes.splice(0, panes.length, ...rects),
        dispose: () => {},
      };
      world.frame(1);
      const pane = panes.find(({ key }) => key === 'ribbon')!;
      assert.deepEqual([pane.x, pane.y, pane.w], [8, 74, 30]);
      assert.equal(pane.y + pane.h, chart.readoutCapsule!.y - 8, '8 over the capsule');
      assert.equal(depthAt(0), pane.y + 14);
      assert.ok(near(depthAt(3000), pane.y + pane.h - 14));
      assert.deepEqual(
        [RIBBON_PANE_X, RIBBON_PANE_WIDTH, RIBBON_TOP, RIBBON_END, RIBBON_X, RIBBON_WIDTH],
        [8, 30, 74, 14, 17, 12]
      );

      // The orders panel: rim to rim 288 in every navy, from the ladder's edge.
      const rules = parseCss(APP_CSS).filter((rule) => rule.condition === null);
      const declared = (selector: string, property: string): string =>
        rules
          .filter((rule) => rule.selector === selector)
          .flatMap((rule) => rule.declarations)
          .filter(([name]) => name === property)
          .at(-1)![1];
      assert.match(declared('.objectives', 'left'), /var\(--ribbon-units/);
      assert.equal(declared('.objectives', 'top'), '74px');
      for (const dress of ['bronze', 'seaglass', 'slate', 'cyanotype']) {
        const pad = Number.parseFloat(declared(`[data-dress='${dress}']`, '--dress-band-small'));
        const sum = declared('.objectives', 'width')
          .replace(/var\(--(?:ui-scale|panel-type)(?:,\s*[^)]*)?\)/g, '1')
          .replace(/var\(--dress-pad(?:,\s*[^)]*)?\)/g, String(pad))
          .replace(/(\d+(?:\.\d+)?)vw/g, (_, n: string) => String((Number(n) / 100) * 1920))
          .replace(/(\d+(?:\.\d+)?)px/g, '$1')
          .replace(/\bcalc\b/g, '')
          .replace(/\bmin\b/g, 'Math.min');
        const content = Function(`return (${sum});`)() as number;
        assert.equal(RIBBON_UNITS + content + 2 * pad + 2, 384, dress);
      }
    } finally {
      world.teardown();
    }
  });
});

describe("the Directorate's legend on the water (docs/ui-ux.md §12.5, #2182)", () => {
  type Rect = { x: number; y: number; w: number; h: number };
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    pendingAttackMove: boolean;
    previewPing: boolean;
    pointerOverWater: boolean;
    refuse(reason: string): void;
    refusal: object | null;
    shallowsLegend: Text[];
    readoutCapsule: Rect | null;
    hintCapsule: Rect | null;
    selectionLabel: Text;
    ribbonReadout: Text;
    ribbonGraphics: Graphics;
    hudWidth(): number;
    hudHeight(): number;
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const SAYS = ['above 400 m: \u221220% speed', 'hull bleeds to 85%'];
  const RIM = HUD_DRESS.slate.ink.frame;

  /** The canned match as `faction`, its Corvette at `depth` and in hand. */
  async function match(width: number, faction = Faction.Directorate, depth = 1140) {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({
      ...base,
      units: base.units.map((unit) =>
        unit.id === 11 ? { ...unit, depth, pressureRating: 3 } : unit
      ),
    });
    chartOf(world).selected.add(11);
    chartOf(world).onSelectionChanged();
    world.frame(2);
    return world;
  }
  /** The legend's words on screen, as drawn anywhere on the stage. */
  const words = (world: Booted): string[] => {
    const found: string[] = [];
    const walk = (node: Container): void => {
      if (!node.visible) return;
      if (node instanceof Text && SAYS.includes(node.text)) found.push(node.text);
      for (const child of node.children) walk(child as Container);
    };
    walk(world.app.stage as unknown as Container);
    return found;
  };
  /** The 2-unit dashes on the ribbon's layer at `alpha`, left to right. */
  const dashes = (world: Booted, alpha: number): Rect[] =>
    chartOf(world)
      .ribbonGraphics.context.instructions.filter((each) => {
        const style = each.data.style as { color?: number; alpha?: number };
        return each.action === 'fill' && style.color === RIM && style.alpha === alpha;
      })
      .flatMap((each) => (each.data as { path: GraphicsPath }).path.instructions)
      .map((step) => {
        const [x, y, w, h] = step.data as number[];
        return { x: x!, y: y!, w: w!, h: h! };
      })
      .filter(({ w }) => w <= 2);
  const line = (world: Booted) => dashes(world, 0.55);
  const key = (world: Booted) => dashes(world, 0.7);
  /** Where the words end. */
  const reach = (world: Booted): number =>
    Math.max(...chartOf(world).shallowsLegend.map((text) => text.x + text.width));

  it('stands for the Directorate alone, with a hull in hand, at any depth', async () => {
    // "A legend stands whether or not the bend is live": above the line, on
    // it, and far under it.
    for (const depth of [300, 400, 1140, 2600]) {
      const world = await match(1920, Faction.Directorate, depth);
      try {
        assert.deepEqual(words(world), SAYS, `${depth} m`);
        assert.ok(line(world).length > 0 && key(world).length > 0, `${depth} m: both dashes`);
        for (const text of chartOf(world).shallowsLegend) {
          assert.equal(text.style.fill, HUD_DRESS.slate.ink.textDim, 'the label ink, never lit');
          assert.equal(text.style.fontFamily, HUD_DRESS.slate.fontBody);
          assert.equal(text.style.fontSize, 12);
          const { color, alpha, blur, distance } = text.style.dropShadow as TextDropShadow;
          assert.deepEqual(
            [color, alpha, blur, distance],
            [0x000000, 0.9, 2, 1],
            'its dark shadow'
          );
        }
        // No hull in hand, no ladder, so nothing to stand beside.
        chartOf(world).selected.clear();
        chartOf(world).onSelectionChanged();
        world.frame(1);
        assert.deepEqual(words(world), [], 'nothing in hand');
        assert.equal(line(world).length + key(world).length, 0, 'nothing in hand');
      } finally {
        world.teardown();
      }
    }
    for (const faction of [Faction.Bathyarch, Faction.Pelagia, Faction.Hadron]) {
      const world = await match(1920, faction, 300);
      try {
        assert.notEqual(chartOf(world).readoutCapsule, null, 'the premise: the ladder stands');
        assert.deepEqual(words(world), [], `${faction}`);
        // Each navy's own rim, so by the dash's shape and not by the ink.
        const short = chartOf(world)
          .ribbonGraphics.context.instructions.filter((each) => each.action === 'fill')
          .flatMap((each) => (each.data as { path: GraphicsPath }).path.instructions)
          .filter((step) => {
            const [, , w, h] = step.data as number[];
            return step.action === 'rect' && w === 2 && h === 1;
          });
        assert.equal(short.length, 0, `${faction}: no dash`);
      } finally {
        world.teardown();
      }
    }
  });

  it('runs its line from the ladder at 400 m to 4 short of the orders panel', async () => {
    const world = await match(1920);
    try {
      const drawn = line(world);
      const top = RIBBON_TOP + RIBBON_END;
      const foot = chartOf(world).readoutCapsule!.y - 8 - RIBBON_END;
      const at = top + ((foot - top) * 400) / 3000;
      assert.equal(drawn[0]!.x, RIBBON_X + RIBBON_WIDTH, 'from the tube');
      const end = drawn.at(-1)!;
      const edge = RIBBON_UNITS - 4;
      assert.ok(end.x + end.w <= edge && end.x + end.w > edge - 4, `ends at ${end.x + end.w}`);
      drawn.forEach((dash, i) => {
        assert.ok(Math.abs(dash.y + dash.h / 2 - at) < 1e-6, `${dash.y}, not centred on ${at}`);
        assert.equal(dash.h, 1);
        if (i > 0) assert.equal(dash.x - drawn[i - 1]!.x, 4, '2 on and 2 off');
      });
    } finally {
      world.teardown();
    }
  });

  it('stands its words beside the readout, and out with it as it widens', async () => {
    // 1,140 m reads ` · DUCT`, 1,900 m ` · UNDER`, 300 m neither.
    const starts: number[] = [];
    for (const depth of [300, 1140, 1900]) {
      const world = await match(1920, Faction.Directorate, depth);
      try {
        const chart = chartOf(world);
        const capsule = chart.readoutCapsule!;
        const short = key(world);
        assert.equal(short[0]!.x, capsule.x + capsule.w + 10, `${depth} m: 10 clear`);
        const end = short.at(-1)!;
        assert.equal(end.x + end.w, short[0]!.x + 18, 'its last dash whole');
        const [speed, hull] = chart.shallowsLegend as [Text, Text];
        const middle = capsule.y + capsule.h / 2;
        assert.equal(short[0]!.y, middle, 'level with the depth');
        for (const [text, by] of [
          [speed, -8],
          [hull, 8],
        ] as const) {
          assert.equal(text.x, short[0]!.x + 18 + 6);
          assert.ok(Math.abs(text.y + text.height / 2 - (middle + by)) <= 0.5, text.text);
        }
        // Over the bare hint's row, by the type and not its line's box.
        const foot = middle + 8 + 12 / 2;
        assert.ok(foot < chart.selectionLabel.y, 'clear of the hint under it');
        starts.push(speed.x);
        if (depth !== 300) continue;
        // An `Alt` preview widens it too, and that is when a climb over the
        // line is being priced: the words move out and stay.
        const preview = mock.method(
          chart as unknown as { clickPreview(): unknown },
          'clickPreview',
          () => ({ depthM: 2600, seconds: 0, breaksSilence: true, crushes: true })
        );
        chart.previewPing = true;
        chart.pointerOverWater = true;
        world.frame(1);
        preview.mock.restore();
        assert.match(chart.ribbonReadout.text, /BREAKS SILENCE · CRUSH/, 'the premise: a preview');
        assert.deepEqual(words(world), SAYS, 'the words stand through a preview');
        const wide = chart.readoutCapsule!;
        assert.ok(wide.w > capsule.w, 'the premise: wider');
        assert.equal(speed.x, wide.x + wide.w + 10 + 18 + 6, 'and out with it');
      } finally {
        world.teardown();
      }
    }
    assert.ok(starts[0]! < starts[1]! && starts[1]! < starts[2]!, `${starts}`);
  });

  it('gives its words up to a passing hint, and takes them back', async () => {
    const world = await match(1920);
    try {
      const chart = chartOf(world);
      // A capsule well clear of the words leaves them standing.
      chart.refuse('Corvette: 40 nodules short');
      world.frame(1);
      assert.ok(chart.hintCapsule!.x >= reach(world) + 8, 'the premise: clear');
      assert.deepEqual(words(world), SAYS, 'clear of it: both stand');
      // Longer a character at a time, until it comes within 8 units of them.
      const end = reach(world);
      const gaps: number[] = [];
      for (let n = 60; chart.hintCapsule !== null; n++) {
        chart.refuse('x'.repeat(n));
        world.frame(1);
        if (chart.hintCapsule === null) break;
        const gap = chart.hintCapsule.x - end;
        gaps.push(gap);
        assert.deepEqual(words(world), gap >= 8 ? SAYS : [], `${n} characters, ${gap} clear`);
        assert.equal(key(world).length > 0, gap >= 8, 'the short dash stands with them');
        assert.ok(line(world).length > 0, 'the line stays on the ladder');
      }
      assert.ok(
        gaps.some((gap) => gap >= 8) &&
          gaps.some((gap) => gap > 0 && gap < 8) &&
          gaps.some((gap) => gap < 0),
        'the premise: clear, close and over them'
      );
      chart.refusal = null;
      world.frame(1);
      assert.deepEqual(words(world), SAYS, 'and back');
    } finally {
      world.teardown();
    }
  });

  it('flips its words only when they come or go, never on a frame that keeps them', async () => {
    // Pixi rebuilds a layer whenever a child's `visible` changes, so a word
    // cleared and set again each frame costs a rebuild each frame.
    const world = await match(1920);
    try {
      const chart = chartOf(world);
      let flips = 0;
      const undo = chart.shallowsLegend.map((text) => {
        const own = Object.getOwnPropertyDescriptor(Container.prototype, 'visible')!;
        Object.defineProperty(text, 'visible', {
          configurable: true,
          get: () => own.get!.call(text) as boolean,
          set: (to: boolean) => {
            if (to !== own.get!.call(text)) flips++;
            own.set!.call(text, to);
          },
        });
        return () => delete (text as unknown as { visible?: boolean }).visible;
      });
      world.frame(5);
      assert.equal(flips, 0, 'five frames of the same legend');
      chart.selected.clear();
      chart.onSelectionChanged();
      world.frame(5);
      assert.equal(flips, 2, 'both go once');
      undo.forEach((each) => each());
    } finally {
      world.teardown();
    }
  });

  /**
   * The mission log's box in canvas px, as App.css lays it and zooms it in
   * its corner: content-box, so the slate's band of 11 and the border stand
   * outside a wide window's 340. In a narrow one the sheet takes both back
   * out, and the log runs from the ladder's names. Its foot is over MENU and
   * the readout in both (#2222).
   */
  const logBox = (width: number, height: number, scale: number): PanelRect => {
    const narrow = width <= 900;
    const laid = narrow
      ? width / scale - RIBBON_UNITS - 10
      : Math.min(340, (0.32 * width) / scale) + 24;
    const right = width - 10 * scale;
    const foot = height - CAPSULE_ROW_UNITS * scale;
    return { x: right - laid * scale, y: foot - 120, width: laid * scale, height: 120 };
  };

  it('never stands under a panel, the hint or the screen edge, at any width, nor the hint under the log', async () => {
    const said = (property: string): Array<[string | null, string]> =>
      parseCss(APP_CSS)
        .filter((rule) => rule.selector === '.mission-log')
        .flatMap((rule) =>
          rule.declarations
            .filter(([name]) => name === property)
            .map(([, value]): [string | null, string] => [
              rule.condition,
              value.replace(/\s+/g, ' '),
            ])
        );
    const narrow = '@media (max-width: 900px)';
    assert.deepEqual(
      [said('width'), said('right'), said('bottom'), said('zoom')],
      [
        [
          [null, 'min(340px, calc(32vw / var(--ui-scale, 1)))'],
          [
            narrow,
            'calc( 100vw / var(--ui-scale, 1) - var(--ribbon-units) - 12px - 2 * var(--dress-pad, 0px) )',
          ],
        ],
        [[null, '10px']],
        [[null, 'var(--capsule-row-units)']],
        // Which multiplies all three by the scale.
        [[null, 'var(--ui-scale, 1)']],
      ],
      'the premise: the box above is the sheet\u2019s own'
    );

    const world = await match(1920, Faction.Directorate, 300);
    const chart = chartOf(world);
    const seen = { stood: 0, went: 0, stoodBare: 0, stoodUnder: 0 };
    // How often the hint's capsule reaches the log's columns, by the sheet's two widths.
    const below = { wide: 0, narrow: 0 };
    try {
      for (const scale of [1, 1.3]) {
        world.chart.setUiScale(scale);
        for (let width = 1920; width >= 360; width -= 60) {
          world.app.resize(width, 1000);
          for (const log of [true, false]) {
            const panel = logBox(width, 1000, scale);
            world.chart.setPanelRects(log ? [panel] : []);
            for (const armed of [false, true]) {
              chart.pendingAttackMove = armed;
              world.frame(1);
              const at = `${width} px at ${scale}, ${log ? 'a' : 'no'} log, ${armed ? 'armed' : 'at rest'}`;
              const stands = words(world).length > 0;
              seen[stands ? 'stood' : 'went'] += 1;
              assert.equal(key(world).length > 0, stands, `${at}: one legend, not half of it`);
              assert.ok(line(world).length > 0, `${at}: the line stands with the ladder`);
              const end = reach(world);
              const capsule = chart.hintCapsule;
              // A prompt a narrow window wraps stands on the words' rows (§2, #2219).
              const wraps = chart.selectionLabel.text.includes('\n');
              const clearOfHint = capsule === null ? !wraps : end + 8 <= capsule.x;
              if (log && capsule !== null && (capsule.x + capsule.w) * scale > panel.x) {
                below[width <= 900 ? 'narrow' : 'wide'] += 1;
                // Only its row keeps it clear there: over the console, under the log's foot (#2223).
                const foot = panel.y + panel.height;
                assert.ok(capsule.y * scale >= foot, `${at}: the hint's capsule is under the log`);
              }
              const clearOfMenu = end + 8 <= menuBox(width / scale, 1000 / scale).x;
              // Given up for one of those and for nothing else: the log's foot
              // stands over the words in every window (#2222).
              assert.equal(stands, clearOfHint && clearOfMenu, at);
              if (stands) seen[log ? 'stoodUnder' : 'stoodBare'] += 1;
            }
          }
        }
      }
      assert.ok(seen.stood > 40 && seen.went > 10, `the premise: ${JSON.stringify(seen)}`);
      assert.equal(seen.stoodUnder, seen.stoodBare, 'as often with the log up as without it');
      assert.ok(below.wide > 0 && below.narrow > 0, `the premise: ${JSON.stringify(below)}`);
    } finally {
      world.teardown();
    }
  });

  it('gives way to a panel by where it stands, and not to one above or beside', async () => {
    const world = await match(1920);
    const chart = chartOf(world);
    try {
      const capsule = chart.readoutCapsule!;
      const middle = capsule.y + capsule.h / 2;
      const end = reach(world);
      const start = capsule.x + capsule.w + 10;
      // The orders panel at its cap ends over the readout's capsule (§2, #1668).
      const orders = { x: RIBBON_UNITS, y: 74, width: 288, height: capsule.y - 74 };
      // The words' type runs 14 either side of the middle.
      const cases: Array<[string, PanelRect, boolean]> = [
        ['the orders panel at its cap', orders, true],
        ['8 past their end', { x: end + 8, y: middle - 60, width: 340, height: 100 }, true],
        ['7 past their end', { x: end + 7, y: middle - 60, width: 340, height: 100 }, false],
        ['over them', { x: 10, y: middle - 100, width: 900, height: 100 }, false],
        ['8 over them', { x: 10, y: middle - 62, width: 900, height: 40 }, true],
        ['7 over them', { x: 10, y: middle - 61, width: 900, height: 40 }, false],
        ['8 under them', { x: 10, y: middle + 22, width: 900, height: 40 }, true],
        ['7 under them', { x: 10, y: middle + 21, width: 900, height: 40 }, false],
        ['8 before the dash', { x: start - 58, y: middle, width: 50, height: 9 }, true],
        ['7 before the dash', { x: start - 57, y: middle, width: 50, height: 9 }, false],
      ];
      for (const [what, panel, stands] of cases) {
        world.chart.setPanelRects([panel]);
        world.frame(1);
        assert.equal(words(world).length > 0, stands, what);
      }
      world.chart.setPanelRects([]);
      world.frame(1);
      assert.deepEqual(words(world), SAYS, 'and back when it goes');
    } finally {
      world.teardown();
    }
  });
});

describe("the chart's marks round a pane of glass (docs/ui-ux.md §12.5 rule 7, #2182)", () => {
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    pendingAttackMove: boolean;
    glass: object | null;
    glassMask: Graphics;
    overlay: Container & { _maskOptions?: { inverse: boolean } };
  };
  /** Whether the cut is in force: on the overlay, inverse, and drawn at all. */
  const cuts = (chart: Chart): boolean =>
    chart.overlay.mask === chart.glassMask &&
    chart.overlay._maskOptions?.inverse === true &&
    chart.glassMask.visible;

  it('are cut out to each outline, and stand in the corners outside it', async () => {
    // The GTX 1070 showed it (#2225): a box cut for a capsule takes the
    // overlay's tint out of its corners, and each stood in a dark rectangle.
    for (const [faction, scale] of [
      [Faction.Bathyarch, 1],
      [Faction.Pelagia, 1],
      [Faction.Directorate, 1],
      [Faction.Hadron, 1],
      [Faction.Directorate, 1.5],
    ] as const) {
      const world = await boot({ width: 1920 * scale });
      // A window that carries the scale, as `heldUiScale` keeps it: a HUD 720
      // tall at each, where `boot`'s 720 px alone is 480 units at 150%, too
      // short for the ladder's pane.
      world.app.resize(1920 * scale, 720 * scale);
      // The orders' place: a DOM panel's glass, whose marks are cut out too.
      const box = { left: 900, top: 90, width: 288, height: 200 };
      const panel = {
        getBoundingClientRect: () => ({
          left: box.left * scale,
          top: box.top * scale,
          width: box.width * scale,
          height: box.height * scale,
        }),
      } as unknown as HTMLElement;
      try {
        world.chart.setUiScale(scale);
        world.chart.setIdentity(0, faction);
        world.chart.applySnapshot(cannedSnapshot(301));
        const chart = world.chart as unknown as Chart;
        chart.selected.add(11);
        chart.onSelectionChanged();
        chart.pendingAttackMove = true;
        const panes: PaneRect[] = [];
        chart.glass = {
          host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
          sync: (_dress: unknown, rects: PaneRect[]) => panes.splice(0, panes.length, ...rects),
          dispose: () => {},
        };
        floatingPanels.add(panel);
        world.frame(2);
        const keys = panes.map(({ key }) => key);
        for (const key of ['strip', 'ribbon', 'menu', 'readout', 'hint', 'scope', 'commands'])
          assert.ok(keys.includes(key), `the premise: ${key} among ${keys.join(' ')}`);

        // How far a point is inside or outside the nearest outline, HUD px, as
        // `GlassLayer.sync` builds each: at the UI's scale, in CSS px.
        const drawn = [...panes, { x: box.left, y: box.top, w: box.width, h: box.height }].map(
          (pane) => {
            const { x, y, w, h, ...opts } = pane;
            const shape = shapeFor(DRESS.glass!, w * scale, h * scale, scale, opts);
            const away = signedDistance(shape);
            return { x, y, w, h, away: (px: number, py: number) => away(px * scale, py * scale) };
          }
        );
        let corners = 0;
        const wrong: string[] = [];
        for (const { x, y, w, h } of drawn) {
          const reach = Math.min(w, h, 60);
          const near = Array.from({ length: reach / 2 }, (_, i) => i + 0.5);
          for (const cx of [...near, ...near.map((each) => w - each)]) {
            for (const cy of [...near, ...near.map((each) => h - each)]) {
              const at = { x: x + cx, y: y + cy };
              const away = Math.min(...drawn.map((d) => d.away(at.x - d.x, at.y - d.y)));
              // Within a px of a line the arc's own segments decide.
              if (Math.abs(away) < 1) continue;
              if (away > 0) corners += 1;
              if (chart.glassMask.context.containsPoint(at as never) !== away < 0)
                wrong.push(`${at.x},${at.y} at ${away.toFixed(1)}`);
            }
          }
        }
        assert.ok(cuts(chart), 'the cut is in force');
        assert.ok(corners > 200, `the premise: ${corners} points outside a rounded corner`);
        assert.equal(wrong.length, 0, `${DRESS.name} at ${scale}: ${wrong.slice(0, 4).join('; ')}`);
        chart.glass = null;
      } finally {
        floatingPanels.delete(panel);
        world.teardown();
      }
    }
  });

  it('are cut from the first pane on, and anew when only the outline changes', async () => {
    const world = await boot({ width: 1920 });
    try {
      const chart = world.chart as unknown as Chart;
      chart.glass = {
        host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
        sync: () => {},
        dispose: () => {},
      };
      // Until the client has a seat no glass stands, and nothing is cut. Such a
      // frame hides the mask, which has to come back with the first pane.
      (world.chart as unknown as { navyKit: DressKit }).navyKit = kitFor('plate');
      world.frame(1);
      assert.equal(DRESS.glass, null, 'the premise: no glass yet');
      assert.ok(!cuts(chart), 'no glass, no cut');
      world.chart.applySnapshot(cannedSnapshot(301));
      // Then the same boxes in two navies' glass. At the strip's top left
      // corner the Knights' 8 px arc leaves this point inside, and the
      // Directorate's 14 px chamfer cuts it off.
      const corner = { x: STRIP_PANE.side + 4, y: STRIP_PANE.top + 4 } as never;
      for (const [faction, inside] of [
        [Faction.Hadron, true],
        [Faction.Directorate, false],
      ] as const) {
        world.chart.setIdentity(0, faction);
        world.frame(1);
        assert.ok(cuts(chart), `${DRESS.name}: the cut is in force`);
        assert.equal(chart.glassMask.context.containsPoint(corner), inside, DRESS.name);
      }
      chart.glass = null;
    } finally {
      world.teardown();
    }
  });
});
