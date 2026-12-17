/**
 * Navy dress — docs/ui-ux.md §12.5, docs/style-neon-noir.md "Navy dress".
 *
 * What the section promises and a screenshot cannot hold: that every navy has
 * a dress of its own, that text and the information inks keep their contrast
 * on each dress's material (rule 3), that a dress draws inside the box the Console hands it (rule 1),
 * that the SIG housing marks the scale's two stops in every dress (rule 4),
 * and that the three places the tokens are written — the style guide's table,
 * `hudDress.ts`, and App.css — say the same hexes.
 *
 * How a dress looks is the screenshots' (docs/screenshots/issue-2178/).
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Graphics } from 'pixi.js';
import { Faction, SIG_BANDS } from '@echoes/shared';
import {
  CHROME,
  contrast,
  dressFor,
  FACTION_DRESS,
  HUD_DRESS,
  setHudDress,
  type DressInk,
  type HudDressName,
} from '../src/game/hudDress.ts';
import {
  FACTION_PALETTE,
  PALETTE_NAMES,
  RESOURCE_COLOR,
  setActivePalette,
  TIER_STYLE,
  UI,
} from '../src/game/palette.ts';
import { kitFor, type Box, type KeyState } from '../src/game/hudDressKit.ts';

const NAVY_DRESSES = ['brass', 'reef', 'cic', 'atlas'] as const;
const FACTIONS = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
const STOPS = [SIG_BANDS.AMBER / 100, SIG_BANDS.RED / 100];

const read = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

describe('navy dress (docs/ui-ux.md §12.5)', () => {
  it('gives every navy a dress of its own, and the port none of them', () => {
    const worn = FACTIONS.map((faction) => FACTION_DRESS[faction]);
    assert.equal(new Set(worn).size, FACTIONS.length, 'four navies, four dresses');
    assert.ok(!(worn as string[]).includes('plate'), 'no navy wears the port');
    assert.equal(dressFor(null).name, 'plate', 'an unseated HUD wears plate VI');
    for (const faction of FACTIONS) {
      assert.equal(dressFor(faction).name, FACTION_DRESS[faction]);
    }
  });

  it('pairs each navy with the dress the section names', () => {
    // §12.5's table, row for row: a re-pairing is a design call, not a refactor.
    assert.deepEqual(
      FACTIONS.map((faction) => HUD_DRESS[FACTION_DRESS[faction]].label),
      ['Brass Bathysphere', 'Living Reef', 'Abyssal CIC', 'Cyanotype Atlas']
    );
  });

  for (const name of NAVY_DRESSES) {
    it(`holds rule 3's contrast on ${name}'s own material`, () => {
      const ink = HUD_DRESS[name].ink;
      const floor = (label: string, a: number, b: number, least: number): void => {
        const got = contrast(a, b);
        assert.ok(got >= least, `${name} ${label}: ${got.toFixed(2)}:1 is under ${least}:1`);
      };
      floor('text on ground', ink.text, ink.ground, 7);
      floor('text on well', ink.text, ink.well, 7);
      floor('title on head', ink.title, ink.head, 7);
      floor('label on ground', ink.textDim, ink.ground, 4.5);
      floor('tells on ground', ink.tells, ink.ground, 3);
      floor('asks on ground', ink.asks, ink.ground, 3);
    });

    it(`keeps ${name}'s panel ground dark: under 15 % luma`, () => {
      // style-neon-noir.md "Why neon-noir": the darkness default is what a
      // material may not spend. concept-art/hud-materials/README.md says the
      // adopted dresses never broke it.
      const { ground, well } = HUD_DRESS[name].ink;
      for (const fill of [ground, well]) {
        const luma =
          (0.2126 * ((fill >> 16) & 0xff) +
            0.7152 * ((fill >> 8) & 0xff) +
            0.0722 * (fill & 0xff)) /
          255;
        assert.ok(luma < 0.15, `${hex(fill)} is ${(luma * 100).toFixed(1)} % luma`);
      }
    });

    it(`sets ${name}'s readouts in a monospaced face, vendored`, () => {
      const dress = HUD_DRESS[name];
      assert.match(dress.fontData, /Mono|Courier/, 'a tabular data face leads the stack');
      assert.match(dress.fontData, /monospace$/, 'and falls back to one');
      const css = read('packages/frontend/src/index.css');
      for (const face of dress.fontFaces) {
        const family = /"([^"]+)"/.exec(face)?.[1];
        assert.ok(family !== undefined, `${face} names a family`);
        assert.ok(
          css.includes(`font-family: '${family}';`),
          `${family} is declared in index.css, so it is served from this build`
        );
      }
    });
  }
});

describe('a dress owns no information ink (docs/ui-ux.md §12.5)', () => {
  it('leaves every colour-vision palette as it found it', () => {
    // "What no navy changes": the SIG bands, threat, friendly and tier inks are
    // the active palette's. Wearing a dress may not move one, in any palette.
    const before = PALETTE_NAMES.map((name) => {
      setActivePalette(name);
      return JSON.stringify(UI);
    });
    try {
      for (const dress of NAVY_DRESSES) {
        setHudDress(dress);
        PALETTE_NAMES.forEach((name, i) => {
          setActivePalette(name);
          assert.equal(JSON.stringify(UI), before[i], `${dress} moved an ink of ${name}`);
          assert.equal(CHROME, HUD_DRESS[dress].ink, `${name} moved ${dress}'s chrome`);
        });
      }
    } finally {
      setHudDress('plate');
      setActivePalette(PALETTE_NAMES[0]!);
    }
  });

  it('keeps four fifths of the contrast each information ink has on the plate VI card', () => {
    // Rule 3's last sentence. A dress may not move an information ink, so the
    // way one could still lose it is a fill pale enough to drown it: the faint
    // Tier-1 ink is the first to go. Measured in every colour-vision palette.
    const plate = HUD_DRESS.plate.ink.ground;
    try {
      for (const name of PALETTE_NAMES) {
        setActivePalette(name);
        const inks: Record<string, number> = {
          friendly: UI.friendly,
          sigLow: UI.sigLow,
          sigMid: UI.sigMid,
          sigHigh: UI.sigHigh,
          threat: UI.threat,
        };
        for (const [tier, style] of Object.entries(TIER_STYLE)) inks[`tier ${tier}`] = style.color;
        for (const [kind, color] of Object.entries(RESOURCE_COLOR))
          inks[`resource ${kind}`] = color;
        for (const dress of NAVY_DRESSES) {
          const ground = HUD_DRESS[dress].ink.ground;
          for (const [label, ink] of Object.entries(inks)) {
            const kept = contrast(ink, ground) / contrast(ink, plate);
            assert.ok(
              kept >= 0.8,
              `${name} ${label} keeps ${kept.toFixed(2)} of its contrast on ${dress}`
            );
          }
        }
      }
    } finally {
      setActivePalette(PALETTE_NAMES[0]!);
    }
  });

  it("never spends a navy's signal colour or a warning ink on a frame", () => {
    // style-neon-noir.md "Don'ts": no dress on information, and no dress's
    // material is a navy's signal colour. Red warns on every console.
    try {
      for (const name of PALETTE_NAMES) {
        setActivePalette(name);
        const reserved = new Set<number>([
          UI.threat,
          UI.friendly,
          UI.sigLow,
          UI.sigMid,
          UI.sigHigh,
        ]);
        for (const faction of FACTIONS) reserved.add(FACTION_PALETTE[faction].primary);
        for (const dress of NAVY_DRESSES) {
          for (const [role, color] of Object.entries(HUD_DRESS[dress].ink)) {
            assert.ok(!reserved.has(color), `${dress}.${role} is an information ink of ${name}`);
          }
        }
      }
    } finally {
      setActivePalette(PALETTE_NAMES[0]!);
    }
  });
});

describe("a dress's drawing (docs/ui-ux.md §12.5, rules 1 and 4)", () => {
  /** The bounds of what `draw` puts on a fresh Graphics. */
  const drawn = (draw: (g: Graphics) => void): { box: Box; steps: number } => {
    const g = new Graphics();
    draw(g);
    const b = g.bounds;
    const steps = g.context.instructions.length;
    g.destroy();
    return { box: { x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY }, steps };
  };

  /** Every colour `draw` fills or strokes with. */
  const inks = (draw: (g: Graphics) => void): Set<number> => {
    const g = new Graphics();
    draw(g);
    const out = new Set<number>();
    for (const step of g.context.instructions) {
      const color = (step.data as { style?: { color?: number } }).style?.color;
      if (color !== undefined) out.add(color);
    }
    g.destroy();
    return out;
  };

  /** `inner` lies within `outer`, to half a pixel of stroke. */
  const within = (inner: Box, outer: Box, what: string): void => {
    const slack = 0.51;
    assert.ok(
      inner.x >= outer.x - slack &&
        inner.y >= outer.y - slack &&
        inner.x + inner.w <= outer.x + outer.w + slack &&
        inner.y + inner.h <= outer.y + outer.h + slack,
      `${what} drew ${JSON.stringify(inner)} outside ${JSON.stringify(outer)}`
    );
  };

  for (const name of NAVY_DRESSES) {
    const kit = kitFor(name);

    it(`${name} draws every panel, band, key and chip inside its box`, () => {
      // The Console's own sizes: a block, the strip, a command cell, a tab, a chip.
      const block: Box = { x: 190, y: 902, w: 296, h: 168 };
      within(
        drawn((g) => kit.panel(g, block, { headerH: 22, quiet: true, titleW: 78 })).box,
        block,
        'a console block'
      );
      within(
        drawn((g) => kit.panel(g, block, { headerH: 22, quiet: true, titleW: 78, rule: 0xf2b233 }))
          .box,
        block,
        'a block under a doctrine rule'
      );
      const strip: Box = { x: -1, y: 0, w: 1922, h: 52 };
      within(drawn((g) => kit.band(g, strip, 'bottom')).box, strip, 'the top strip');
      const console_: Box = { x: -1, y: 872, w: 1922, h: 208 };
      within(drawn((g) => kit.band(g, console_, 'top')).box, console_, 'the console');
      const cell: Box = { x: 740, y: 928, w: 86, h: 44 };
      for (const active of [false, true]) {
        for (const enabled of [false, true]) {
          within(drawn((g) => kit.key(g, cell, { active, enabled })).box, cell, 'a command cell');
        }
      }
      const tab: Box = { x: 10, y: 874, w: 60, h: 20 };
      within(
        drawn((g) => kit.key(g, tab, { active: true, enabled: true, tab: true })).box,
        tab,
        'a tab'
      );
      const chip: Box = { x: 503, y: 928, w: 38, h: 44 };
      within(drawn((g) => kit.chip(g, chip, true, null)).box, chip, 'a fleet chip');
    });

    it(`${name} keeps the SIG housing on the strip and marks both stops`, () => {
      // §3's meter where `drawSigMeter` stands it: 240 by 12 at (12, 8), on a
      // strip 52 px tall. The housing is the dress's; it may not leave the strip.
      const bar: Box = { x: 12, y: 8, w: 240, h: 12 };
      const housing = (stops: readonly number[]) =>
        drawn((g) => {
          kit.housing(g, bar, stops);
          kit.housingOver(g, bar, stops);
        });
      const marked = housing(STOPS);
      within(marked.box, { x: 0, y: 0, w: 1920, h: 52 }, 'the SIG housing');
      assert.ok(
        marked.box.w >= bar.w && marked.box.h >= bar.h,
        'the housing surrounds the whole 0 to 100 bar, never a part of it'
      );
      assert.ok(
        marked.steps > housing([]).steps,
        'the two stops are drawn on the housing, beyond what a housing with none draws'
      );
    });

    it(`${name} frames each instrument within 7 px of it`, () => {
      // Rule 1's second half: a housing, a bezel and a tube stand round their
      // instrument, in the margin the Console already keeps there.
      const near = (drew: Box, instrument: Box, what: string): void =>
        within(
          drew,
          { x: instrument.x - 7, y: instrument.y - 7, w: instrument.w + 14, h: instrument.h + 14 },
          what
        );
      const bar: Box = { x: 12, y: 8, w: 240, h: 12 };
      near(
        drawn((g) => {
          kit.housing(g, bar, STOPS);
          kit.housingOver(g, bar, STOPS);
        }).box,
        bar,
        'the SIG housing'
      );
      const scope: Box = { x: 24, y: 928, w: 140, h: 140 };
      near(drawn((g) => kit.bezel(g, scope)).box, scope, "the scope's bezel");
      const ladder: Box = { x: 10, y: 68, w: 18, h: 790 };
      near(
        drawn((g) => {
          kit.tube(g, ladder);
          kit.tubeOver(g, ladder);
        }).box,
        ladder,
        "the ladder's tube"
      );
    });

    it(`${name} inks a greyed key's label apart from a live one`, () => {
      const live = kit.keyInk({ active: false, enabled: true });
      const dead = kit.keyInk({ active: false, enabled: false });
      assert.notEqual(live, dead, 'a refusal reads before it is pressed (§7)');
    });

    it(`lights ${name}'s armed key in what asks, and a toggled one in what does not`, () => {
      // §12.5, "Two chrome inks": a key that waits on the next click (ENGAGE
      // with a target to pick, a structure to place) is not a toggle.
      const asks = HUD_DRESS[name].ink.asks;
      const lit = (state: KeyState): Set<number> =>
        inks((g) => kitFor(name).key(g, { x: 0, y: 0, w: 90, h: 44 }, state));
      assert.ok(lit({ active: true, enabled: true, armed: true }).has(asks), 'armed asks');
      assert.ok(!lit({ active: true, enabled: true }).has(asks), 'a toggle does not ask');
      assert.ok(!lit({ active: false, enabled: true }).has(asks), 'nor does an idle key');
    });
  }

  for (const name of ['plate', ...NAVY_DRESSES] as const) {
    it(`holds rule 3 on ${name}'s key faces: 7:1 live, 4.5:1 greyed`, () => {
      const kit = kitFor(name);
      const states: KeyState[] = [
        { active: false, enabled: true },
        { active: true, enabled: true },
        { active: true, enabled: true, armed: true },
        { active: false, enabled: false },
        // A fitted refit: bought, so lit and no longer for sale.
        { active: true, enabled: false },
      ];
      for (const state of states) {
        const got = contrast(kit.keyInk(state), kit.keyFace(state));
        const least = state.enabled ? 7 : 4.5;
        assert.ok(
          got >= least,
          `${name} ${JSON.stringify(state)}: ${got.toFixed(2)}:1 is under ${least}:1`
        );
      }
    });
  }

  it('keeps the plate VI card for the port: glass, a bevel, a rule, eight ticks', () => {
    const kit = kitFor('plate');
    const plain = drawn((g) => kit.panel(g, { x: 0, y: 0, w: 100, h: 60 }));
    const headed = drawn((g) => kit.panel(g, { x: 0, y: 0, w: 100, h: 60 }, { headerH: 22 }));
    // Fill, halo, bevel and eight corner ticks; a header adds its one rule.
    assert.equal(plain.steps, 11);
    assert.equal(headed.steps, 12);
  });
});

describe('the three places a dress is written agree', () => {
  const ROLES: ReadonlyArray<keyof DressInk> = [
    'ground',
    'well',
    'frame',
    'frameHi',
    'frameLo',
    'head',
    'title',
    'text',
    'textDim',
    'tells',
    'asks',
    'off',
  ];
  const COLUMNS: readonly HudDressName[] = ['plate', 'brass', 'reef', 'cic', 'atlas'];

  it("docs/style-neon-noir.md's role table is hudDress.ts's", () => {
    const doc = read('docs/style-neon-noir.md');
    for (const role of ROLES) {
      const row = new RegExp(`^\\| \`${role}\` \\|[^|]*\\|(.*)\\|$`, 'm').exec(doc);
      assert.ok(row !== null, `the style guide has a row for ${role}`);
      const cells = row[1]!.split('|').map((cell) => cell.trim().replace(/`/g, '').toLowerCase());
      assert.deepEqual(
        cells,
        COLUMNS.map((name) => hex(HUD_DRESS[name].ink[role])),
        `the ${role} row`
      );
    }
  });

  it('hudDressKit.ts draws no hex the style guide does not list (gate 4)', () => {
    // docs/graphics-standards.md gate 4: a hex a dress draws that is not in the
    // style guide's tables is unlisted. Black is the well of plate VI.
    const doc = read('docs/style-neon-noir.md').toLowerCase();
    const kit = read('packages/frontend/src/game/hudDressKit.ts');
    const drawnHexes = new Set([...kit.matchAll(/0x([0-9a-f]{6})\b/g)].map((m) => m[1]!));
    assert.ok(drawnHexes.size >= 16, 'the kit names its ramps as hex literals');
    for (const value of drawnHexes) {
      assert.ok(doc.includes(`#${value}`), `#${value} is drawn by a kit and listed nowhere`);
    }
  });

  it("App.css's panel dress reads the same inks and faces", () => {
    const css = read('packages/frontend/src/App.css');
    for (const name of NAVY_DRESSES) {
      const block = new RegExp(`\\[data-dress='${name}'\\] \\{([^}]*)\\}`).exec(css)?.[1];
      assert.ok(block !== undefined, `App.css dresses ${name}`);
      const value = (property: string): string =>
        new RegExp(`${property}:\\s*([^;]+);`).exec(block)?.[1]?.replace(/\s+/g, ' ').trim() ?? '';
      const dress = HUD_DRESS[name];
      assert.equal(value('--dress-text'), hex(dress.ink.text));
      assert.equal(value('--dress-text-dim'), hex(dress.ink.textDim));
      assert.equal(value('--dress-title'), hex(dress.ink.title));
      assert.equal(value('--dress-tells'), hex(dress.ink.tells));
      assert.equal(value('--dress-font-display'), dress.fontDisplay);
      assert.equal(value('--dress-font-data'), dress.fontData);
      assert.equal(value('--dress-display-weight'), dress.displayWeight);
      const ground = dress.ink.ground;
      assert.equal(
        value('--dress-ground'),
        `rgba(${(ground >> 16) & 0xff}, ${(ground >> 8) & 0xff}, ${ground & 0xff}, ${dress.fillAlpha})`,
        'the panel fill, at the dress\u2019s own opacity'
      );
    }
  });
});
