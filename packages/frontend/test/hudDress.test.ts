/**
 * The glass — docs/ui-ux.md §12.5, docs/style-neon-noir.md "Navy dress".
 *
 * What the section promises and a screenshot cannot hold: that every navy has
 * a glass of its own; that the field holds rule 3's floors over any water,
 * because its cap is solved from them; that a dress draws inside the box the
 * Console hands it and keeps a block's words off the rim band (rules 1, 3 and
 * 4); and that the places the glass is written — the style guide's tables,
 * `hudDress.ts`, the kit, the glass layer and App.css — say the same values.
 *
 * How the glass looks is the frames' (docs/concept-art/hud-liquid-glass/), and
 * the owner's to accept.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Graphics } from 'pixi.js';
import { Faction, SIG_BANDS } from '@echoes/shared';
import {
  BEAD_WELL,
  capped,
  CHROME,
  contrast,
  dressFor,
  FACTION_DRESS,
  fieldOver,
  floorsOn,
  GLASS_INK,
  HUD_DRESS,
  informationFloor,
  informationInks,
  laid,
  LADDER_WATER,
  LOG_FIELD,
  PORT_DRESS,
  setHudDress,
  TINT_STOPS,
  TUBE,
  type GlassSpec,
  type PaneDress,
} from '../src/game/hudDress.ts';
import {
  FACTION_PALETTE,
  PALETTE_NAMES,
  PALETTES,
  setActivePalette,
  UI,
} from '../src/game/palette.ts';
import { kitFor, type Box, type KeyState } from '../src/game/hudDressKit.ts';
import { LADDER } from '../src/game/depthLadder.ts';
import { consoleBlocks } from '../src/game/consoleLayout.ts';
import { shapeFor } from '../src/game/glassPane.ts';
import { LIT_ALPHA } from '../src/game/glassLayer.ts';

const GLASSES = ['bronze', 'seaglass', 'slate', 'cyanotype'] as const;
const FACTIONS = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
/** The navy's name in the docs' tables, by glass. */
const NAVY = {
  bronze: 'Consortium',
  seaglass: 'Commune',
  slate: 'Directorate',
  cyanotype: 'Knights',
} as const;
const STOPS = [SIG_BANDS.AMBER / 100, SIG_BANDS.RED / 100];
/** Every glass a pane is cut from: the navies', and the port's, which is nobody's (rule 5). */
const PANES: readonly PaneDress[] = [...GLASSES.map((name) => HUD_DRESS[name]), PORT_DRESS];
/** A pane's row in the style guide's tables. */
const ROW: Record<string, string> = { ...NAVY, port: 'The port' };
/** §12.5's table of the four glasses follows this line. */
const GLASS_OWNS = "**What a navy's glass owns.**";

const read = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
const spec = (name: (typeof GLASSES)[number]): GlassSpec => HUD_DRESS[name].glass!;
const rgb = (c: number): [number, number, number] => [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];

/** The cells of the first table row after `from` whose first cell is `first`, in `doc`. */
const row = (doc: string, first: string, from: string): string[] => {
  const at = doc.indexOf(from);
  assert.ok(at >= 0, `the doc has ${from}`);
  const line = doc
    .slice(at)
    .split('\n')
    .find((l) => l.startsWith(`| ${first} |`));
  assert.ok(line !== undefined, `a row for ${first} after ${from}`);
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
};

describe('the glass (docs/ui-ux.md §12.5)', () => {
  it('gives every navy a glass of its own, and a HUD with no seat none', () => {
    const worn = FACTIONS.map((faction) => FACTION_DRESS[faction]);
    assert.equal(new Set(worn).size, FACTIONS.length, 'four navies, four glasses');
    assert.ok(!(worn as string[]).includes('plate'), 'no navy wears the plate');
    assert.equal(dressFor(null).name, 'plate', 'an unseated HUD wears plate VI');
    assert.equal(HUD_DRESS.plate.glass, null, 'the plate VI card is opaque');
    for (const faction of FACTIONS) {
      assert.equal(dressFor(faction).name, FACTION_DRESS[faction]);
      assert.notEqual(dressFor(faction).glass, null);
    }
  });

  it("gives the port a fifth glass that is nobody's (rule 5)", () => {
    assert.ok(!(PORT_DRESS.name in HUD_DRESS), 'the canvas HUD never stands in the port');
    for (const name of GLASSES) {
      assert.notEqual(PORT_DRESS.glass.tint, spec(name).tint, `the port is not ${name}`);
      assert.notEqual(PORT_DRESS.glass.rim, spec(name).rim, `nor rimmed as ${name}`);
    }
    // Ornament is a navy's.
    const { studs, titanium, staff, doubleRule, chamfer } = PORT_DRESS.glass;
    assert.deepEqual([studs, titanium, staff, doubleRule], [null, false, false, false]);
    assert.deepEqual([...chamfer], [0, 0, 0, 0]);
  });

  it('pairs each navy with the glass the section names', () => {
    // §12.5's table, row for row: a re-pairing is a design call, not a refactor.
    const doc = read('docs/ui-ux.md');
    for (const faction of FACTIONS) {
      const name = FACTION_DRESS[faction];
      const glass = row(doc, NAVY[name], GLASS_OWNS)[1]!;
      assert.ok(
        glass.startsWith(HUD_DRESS[name].label),
        `§12.5 names ${NAVY[name]}'s glass "${glass}", not ${HUD_DRESS[name].label}`
      );
    }
  });
});

describe('the places the glass is written agree', () => {
  it("style-neon-noir.md's pane table is hudDress.ts's", () => {
    const doc = read('docs/style-neon-noir.md');
    for (const { name, glass } of PANES) {
      const s = glass!;
      const [, tint, alpha, rim, corners, band, bend, mag, frost] = row(
        doc,
        ROW[name]!,
        '### The pane'
      );
      assert.equal(tint!.replace(/`/g, '').toLowerCase(), hex(s.tint), `${name} tint`);
      assert.equal(Number(alpha), s.tintAlpha, `${name} tint alpha`);
      assert.equal(rim!.replace(/`/g, '').toLowerCase(), hex(s.rim), `${name} rim`);
      for (const r of new Set([...s.radius, ...s.chamfer].filter((v) => v > 0))) {
        assert.match(corners!, new RegExp(`\\b${r} px`), `${name}'s corners name ${r} px`);
      }
      assert.equal(band, `${s.band} px`, `${name} rim band`);
      assert.equal(Number(bend), s.bend, `${name} bend`);
      assert.equal(Number(mag), s.mag, `${name} magnified`);
      assert.equal(frost, `${s.frost} px`, `${name} frost`);
    }
  });

  it("§12.5's table gives the same rim, magnification and frost", () => {
    const doc = read('docs/ui-ux.md');
    for (const name of GLASSES) {
      const s = spec(name);
      const [, , , band, mag, frost] = row(doc, NAVY[name], GLASS_OWNS);
      assert.equal(band, `${s.band} px`, `${name} rim`);
      assert.equal(mag, `${s.mag} times`, `${name} magnified`);
      assert.equal(frost, `${s.frost} px`, `${name} frost`);
    }
  });

  it("its inks table is the glass's seven", () => {
    const doc = read('docs/style-neon-noir.md');
    for (const [role, color] of Object.entries(GLASS_INK)) {
      const cells = row(doc, `\`${role}\``, '### Inks');
      assert.equal(cells[2]!.replace(/`/g, '').toLowerCase(), hex(color), `the ${role} row`);
    }
    assert.equal(Object.keys(GLASS_INK).length, 7);
  });

  it('both type tables name the faces hudDress.ts loads, each vendored', () => {
    const style = read('docs/style-neon-noir.md');
    const spec125 = read('docs/ui-ux.md');
    const css = read('packages/frontend/src/index.css');
    const first = (stack: string): string => /'([^']+)'/.exec(stack)![1]!;
    for (const name of GLASSES) {
      const dress = HUD_DRESS[name];
      const display = first(dress.fontDisplay);
      const data = first(dress.fontData);
      const [, styleDisplay, styleData] = row(style, NAVY[name], '### Type');
      const titles = row(spec125, NAVY[name], GLASS_OWNS).at(-2)!;
      const dataCol = row(spec125, NAVY[name], GLASS_OWNS).at(-1)!;
      for (const cell of [styleDisplay!, titles]) {
        assert.ok(cell.startsWith(display), `${name}'s titles are ${display}, not ${cell}`);
      }
      assert.equal(styleData, data);
      assert.equal(dataCol, data);
      if (dress.displayWeight !== '400') assert.ok(titles.endsWith(dress.displayWeight));
      assert.match(dress.fontData, /monospace$/, 'a data face falls back to a monospace');
      for (const face of [...dress.fontFaces]) {
        const family = /"([^"]+)"/.exec(face)![1]!;
        const weight = face.split(' ')[0]!;
        assert.ok(
          css.includes(
            `font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight};`
          ),
          `${family} ${weight} is declared in index.css, so it is served from this build`
        );
      }
    }
  });

  it("sets the port in the logo's face and its own monospace", () => {
    // docs/naming.md gives the port's titles their face; the type table's
    // `plate` row is the port's too.
    assert.equal(PORT_DRESS.fontDisplay, HUD_DRESS.plate.fontDisplay);
    assert.equal(PORT_DRESS.fontData, HUD_DRESS.plate.fontData);
    assert.equal(PORT_DRESS.displayWeight, HUD_DRESS.plate.displayWeight);
    assert.equal(PORT_DRESS.fontBody, HUD_DRESS.bronze.fontBody, 'and prose as every glass is');
    const [, display, data] = row(read('docs/style-neon-noir.md'), '`plate`', '### Type');
    assert.equal(display, 'Big Shoulders Display 600');
    assert.equal(data, 'the system monospace');
    const css = read('packages/frontend/src/index.css');
    assert.ok(css.includes(`--font-display: ${PORT_DRESS.fontDisplay};`), 'as index.css sets it');
    assert.ok(css.includes(`--font-data: ${PORT_DRESS.fontData};`));
  });

  it("a menu's tokens are its glass's", () => {
    // docs/ui-ux.md §12.5, "The menus' glass": a menu is cut from the seat's
    // glass or the port's, and App.css has that glass as custom properties.
    const css = read('packages/frontend/src/App.css');
    const inks = read('packages/frontend/src/index.css');
    const value = (block: string, property: string): string =>
      new RegExp(`${property}:\\s*([^;]+);`).exec(block)?.[1]?.replace(/\s+/g, ' ').trim() ?? '';
    for (const [role, color] of Object.entries(GLASS_INK)) {
      assert.ok(inks.includes(`--glass-${role}: ${hex(color)};`), `index.css has the ${role} ink`);
    }
    for (const { name, glass } of PANES) {
      const s = glass!;
      const block = new RegExp(`\\[data-dress='${name}'\\] \\{([^}]*)\\}`).exec(css)?.[1];
      assert.ok(block !== undefined, `App.css dresses ${name}`);
      assert.equal(value(block, '--dress-rim'), hex(s.rim), `${name}'s rim`);
      assert.equal(value(block, '--dress-rule'), `rgba(${rgb(s.rim).join(', ')}, 0.35)`);
      assert.equal(value(block, '--dress-band'), `${s.band}px`);
      assert.equal(
        value(block, '--dress-band-small'),
        `${shapeFor(s, 288, 300, 1, { small: true }).band}px`
      );
      // A key has its navy's corners, up to 14 px (style-neon-noir.md "The pane").
      assert.equal(value(block, '--dress-key'), `${Math.min(14, Math.max(...s.radius))}px`);
    }
    // The menus have the port's until a seat's navy is laid over it.
    assert.match(css, /\.app,\n\[data-dress='port'\] \{/);
  });

  it("App.css's panels wear the same inks and faces", () => {
    const css = read('packages/frontend/src/App.css');
    const value = (block: string, property: string): string =>
      new RegExp(`${property}:\\s*([^;]+);`).exec(block)?.[1]?.replace(/\s+/g, ' ').trim() ?? '';
    const shared = /\[data-dress\] \.mission-log \{([^}]*)\}/.exec(css)?.[1];
    assert.ok(shared !== undefined, 'App.css dresses the panels');
    assert.equal(value(shared, '--text-bright'), hex(GLASS_INK.text));
    assert.equal(value(shared, '--text-dim'), hex(GLASS_INK.label));
    assert.equal(value(shared, '--text-cyan'), hex(GLASS_INK.tells));
    const titles = /\[data-dress\] \.mission-log-title \{([^}]*)\}/.exec(css)?.[1] ?? '';
    assert.equal(value(titles, 'color'), hex(GLASS_INK.title));
    const body = /\[data-dress\] \{([^}]*)\}/.exec(css)?.[1] ?? '';
    for (const name of GLASSES) {
      const dress = HUD_DRESS[name];
      assert.equal(value(body, '--dress-font-body'), dress.fontBody);
      const block = new RegExp(`\\[data-dress='${name}'\\] \\{([^}]*)\\}`).exec(css)?.[1];
      assert.ok(block !== undefined, `App.css dresses ${name}`);
      assert.equal(value(block, '--dress-font-display'), dress.fontDisplay);
      assert.equal(value(block, '--dress-font-data'), dress.fontData);
      assert.equal(value(block, '--dress-display-weight'), dress.displayWeight);
      // Rule 3: a panel's words keep off its rim band, the orders' a short pane's.
      assert.equal(value(block, '--dress-band'), `${spec(name).band}px`);
      assert.equal(
        value(block, '--dress-band-small'),
        `${shapeFor(spec(name), 288, 300, 1, { small: true }).band}px`
      );
      assert.equal(value(block, '--dress-rule'), `rgba(${rgb(spec(name).rim).join(', ')}, 0.35)`);
    }
  });

  it('draws no colour the style guide does not list (gate 4)', () => {
    // docs/graphics-standards.md gate 4: a colour the glass draws that is not
    // in the style guide is unlisted. Black and white are a well's and a
    // reflection's, never an ink.
    const doc = read('docs/style-neon-noir.md').toLowerCase();
    const listed = (c: number): boolean =>
      c === 0x000000 ||
      c === 0xffffff ||
      doc.includes(hex(c)) ||
      doc.includes(`rgba(${rgb(c).join(', ')},`);
    const drawn = new Set<number>();
    const kit = read('packages/frontend/src/game/hudDressKit.ts');
    const layer = read('packages/frontend/src/game/glassLayer.ts');
    for (const m of kit.matchAll(/0x([0-9a-f]{6})\b/gi)) drawn.add(parseInt(m[1]!, 16));
    for (const m of layer.matchAll(/#([0-9a-f]{6})\b/gi)) drawn.add(parseInt(m[1]!, 16));
    // The capsules' rims are numbers (`CAPSULE_RIM`), as the kit's inks are.
    for (const m of layer.matchAll(/0x([0-9a-f]{6})\b/gi)) drawn.add(parseInt(m[1]!, 16));
    for (const m of layer.matchAll(/rgba\((\d+),(\d+),(\d+),/g)) {
      drawn.add((Number(m[1]) << 16) | (Number(m[2]) << 8) | Number(m[3]));
    }
    for (const { glass } of PANES) drawn.add(glass!.tint).add(glass!.rim);
    for (const name of GLASSES)
      for (const ink of Object.values(HUD_DRESS[name].ink)) drawn.add(ink);
    assert.ok(drawn.size >= 20, 'the scan finds the glass layer and the tokens');
    for (const c of drawn) assert.ok(listed(c), `${hex(c)} is drawn and listed nowhere`);
  });
});

describe('rule 3: the field holds every floor over any water', () => {
  const field = (log: boolean) => (log ? LOG_FIELD : undefined);
  const waters = [
    0xffffff, 0x000000, 0x808080, 0xffd98a, 0x40e0ff, 0xff3b30, 0x8fe36b, 0xf2b233, 0x35e0ff,
  ];

  for (const dress of PANES) {
    const { name } = dress;
    const glass = dress.glass!;
    for (const log of [false, true]) {
      const where = log ? `${name}'s contact log` : name;
      const cap = log ? dress.logCap : dress.cap;

      it(`holds on ${where} over a lamp, the dark and the inks`, () => {
        const info = informationInks();
        for (const water of waters) {
          for (const stop of TINT_STOPS) {
            const ground = fieldOver(glass, cap, water, stop, field(log));
            for (const [what, ink, on, floor] of floorsOn(ground)) {
              const got = contrast(ink, on);
              assert.ok(got >= floor, `${where} ${what} over ${hex(water)}: ${got.toFixed(2)}:1`);
            }
            for (const ink of info) {
              const got = contrast(ink, ground);
              assert.ok(
                got >= informationFloor(ink),
                `${where} ${hex(ink)} over ${hex(water)}: ${got.toFixed(2)}:1`
              );
            }
          }
        }
      });

      it(`caps ${where} at the brightest grey that holds, and no brighter`, () => {
        const level = Math.round(cap * 255);
        assert.ok(level > 0 && level < 255, `${where}'s cap is ${level}`);
        const over = (level + 1) * 0x010101;
        const info = informationInks();
        const breaks = TINT_STOPS.some((stop) => {
          const ground = fieldOver(glass, 1, over, stop, field(log));
          return (
            floorsOn(ground).some(([, ink, on, floor]) => contrast(ink, on) < floor) ||
            info.some((ink) => contrast(ink, ground) < informationFloor(ink))
          );
        });
        assert.ok(breaks, `a grey of ${level + 1} breaks a floor, so ${level} is solved`);
      });
    }

    it(`leaves water darker than ${name}'s cap as it is`, () => {
      const level = Math.round(dress.cap * 255);
      const dark = level * 0x010000 + (level >> 1) * 0x0100 + 3;
      assert.equal(capped(dark, dress.cap), dark);
      assert.equal(capped(0xffffff, dress.cap), level * 0x010101);
    });
  }

  it("holds the ladder's marks on each band's own water (§12.5, #2182)", () => {
    // The tube's dark glass and each band's water lie over the field, which
    // the solve did not count. A mark is measured as it is drawn, thinned by
    // its own alpha over the water it stands in.
    const floor = 3;
    let least = Infinity;
    for (const name of GLASSES) {
      const dress = HUD_DRESS[name];
      for (const palette of PALETTE_NAMES) {
        const { ui } = PALETTES[palette];
        for (const water of waters) {
          for (const stop of TINT_STOPS) {
            const glass = laid(
              fieldOver(spec(name), dress.cap, water, stop),
              TUBE.color,
              TUBE.alpha
            );
            const check = (what: string, ink: number, alpha: number, on: number): void => {
              const got = contrast(laid(on, ink, alpha), on);
              least = Math.min(least, got);
              assert.ok(
                got >= floor,
                `${name} ${palette} ${what} over ${hex(water)}: ${got.toFixed(2)}:1`
              );
            };
            check('the Lid', ui.threat, LADDER.lid.alpha, laid(glass, ui.threat, LADDER_WATER.lid));
            for (const band of ['shelf', 'mid', 'abyss'] as const) {
              const on = laid(glass, LADDER_WATER[band].color, LADDER_WATER[band].alpha);
              check(`a bound on ${band}`, dress.ink.frame, LADDER.bound.alpha, on);
              check(`an order on ${band}`, ui.friendly, LADDER.order.alpha, on);
              const well = laid(on, BEAD_WELL.color, LADDER.bead.well);
              check(`a hull on ${band}`, ui.friendly, 1, well);
              // No hull is rated for less than the Shelf, so none is crushed on it.
              if (band !== 'shelf') check(`a crushed hull on ${band}`, ui.threat, 1, well);
              if (band === 'mid') check('the duct', dress.ink.tells, LADDER.duct.alpha, on);
            }
          }
        }
      }
    }
    assert.ok(least < 3.1, `the premise: the Lid's hatch is the near one, ${least.toFixed(2)}:1`);
  });

  it("holds the hint's words on its capsule, lit faintly in asks (§2, #2182)", () => {
    // The hint's capsule fills its outline in asks at `LIT_ALPHA` over the
    // field; its words are the asks ink (`CHROME.asks`), as the frames draw
    // them and the owner took on 21 December 2026, so their floor is §12.5
    // rule 3's for that ink, 3:1. The solve did not count the light, so the
    // floor is held here over the same water.
    for (const name of GLASSES) {
      assert.equal(HUD_DRESS[name].ink.asks, GLASS_INK.asks, `${name}'s hint is the asks ink`);
      for (const water of [0xffffff, 0xffd98a, 0x40e0ff, 0x808080, 0x000000]) {
        for (const stop of TINT_STOPS) {
          const lit = laid(
            fieldOver(spec(name), HUD_DRESS[name].cap, water, stop),
            GLASS_INK.asks,
            LIT_ALPHA
          );
          const got = contrast(GLASS_INK.asks, lit);
          assert.ok(got >= 3, `${name}'s hint over ${hex(water)}: ${got.toFixed(2)}:1`);
        }
      }
    }
  });

  it('states the levels the solve gives', () => {
    const doc = read('docs/style-neon-noir.md').replace(/\s+/g, ' ');
    const m =
      /the level is (\d+) to (\d+) of 255 by navy, and the contact log's, on its deeper veil, (\d+) to (\d+)/.exec(
        doc
      );
    assert.ok(m !== null, 'the style guide states the levels');
    const levels = (key: 'cap' | 'logCap') =>
      GLASSES.map((n) => Math.round(HUD_DRESS[n][key] * 255));
    assert.deepEqual(m.slice(1).map(Number), [
      Math.min(...levels('cap')),
      Math.max(...levels('cap')),
      Math.min(...levels('logCap')),
      Math.max(...levels('logCap')),
    ]);
    const port = /The port's is (\d+)\./.exec(doc);
    assert.ok(port !== null, "and the port's");
    assert.equal(Number(port[1]), Math.round(PORT_DRESS.cap * 255));
  });

  it('gives an information ink 3:1, or four fifths of the plate card', () => {
    for (const ink of informationInks()) {
      const floor = informationFloor(ink);
      assert.ok(floor <= 3);
      assert.ok(floor >= Math.min(3, 0.8 * contrast(ink, HUD_DRESS.plate.ink.ground)) - 1e-9);
    }
  });
});

describe('a glass owns no information ink (docs/ui-ux.md §12.5)', () => {
  it('leaves every colour-vision palette as it found it', () => {
    const before = PALETTE_NAMES.map((name) => {
      setActivePalette(name);
      return JSON.stringify(UI);
    });
    try {
      for (const dress of GLASSES) {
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

  it("never spends a navy's signal colour or a warning ink on the glass", () => {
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
        for (const dress of GLASSES) {
          const s = spec(dress);
          for (const [role, color] of [
            ...Object.entries(HUD_DRESS[dress].ink),
            ['tint', s.tint] as const,
            ['rim', s.rim] as const,
          ]) {
            assert.ok(!reserved.has(color), `${dress}.${role} is an information ink of ${name}`);
          }
        }
        for (const color of [PORT_DRESS.glass.tint, PORT_DRESS.glass.rim]) {
          assert.ok(
            !reserved.has(color),
            `the port's ${hex(color)} is an information ink of ${name}`
          );
        }
      }
    } finally {
      setActivePalette(PALETTE_NAMES[0]!);
    }
  });
});

describe("the kit's drawing (docs/ui-ux.md §12.5, rules 1, 3 and 4)", () => {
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

  const blocks = consoleBlocks(1920, 1080);

  // The plate VI card's halo has always overhung its box by its own width, as
  // the glow recipe draws it; the glass draws inside.
  for (const name of GLASSES) {
    const kit = kitFor(name);

    it(`${name} draws every panel, band, key and chip inside its box`, () => {
      const block: Box = { x: 190, y: blocks.y, w: 296, h: blocks.h };
      within(
        drawn((g) => kit.panel(g, block, { headerH: kit.headH, quiet: true, titleW: 78 })).box,
        block,
        'a console block'
      );
      within(
        drawn((g) => kit.panel(g, block, { headerH: kit.headH, quiet: true, rule: 0xf2b233 })).box,
        block,
        'a block under a doctrine rule'
      );
      const strip: Box = { x: -1, y: 0, w: 1922, h: 52 };
      within(drawn((g) => kit.band(g, strip, 'bottom')).box, strip, 'the top strip');
      const cell: Box = { x: 740, y: 928, w: 86, h: 44 };
      for (const active of [false, true]) {
        for (const enabled of [false, true]) {
          within(drawn((g) => kit.key(g, cell, { active, enabled })).box, cell, 'a command cell');
        }
      }
      const tab: Box = { x: 10, y: 840, w: 60, h: 44 };
      within(
        drawn((g) => kit.key(g, tab, { active: true, enabled: true, tab: true })).box,
        tab,
        'a tab'
      );
      const chip: Box = { x: 503, y: 928, w: 38, h: 44 };
      within(drawn((g) => kit.chip(g, chip, true, null)).box, chip, 'a fleet chip');
      within(drawn((g) => kit.slot(g, cell)).box, cell, 'an empty cell');
    });

    it(`${name} keeps the SIG housing on the strip and marks both stops`, () => {
      // §3's meter, 240 by 12 at (12, 8), on a strip 52 px tall.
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
      assert.ok(marked.steps > housing([]).steps, 'the two stops are drawn on the housing');
    });

    it(`${name} frames each instrument within 7 px of it`, () => {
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
  }

  for (const name of ['plate', ...GLASSES] as const) {
    const kit = kitFor(name);

    it(`${name} inks a greyed key's label apart from a live one`, () => {
      const live = kit.keyInk({ active: false, enabled: true });
      const dead = kit.keyInk({ active: false, enabled: false });
      assert.notEqual(live, dead, 'a refusal reads before it is pressed (§7)');
    });

    it(`holds rule 3 on ${name}'s key faces`, () => {
      const states: KeyState[] = [
        { active: false, enabled: true },
        { active: true, enabled: true },
        { active: true, enabled: true, armed: true },
        { active: false, enabled: false },
        // A fitted refit: bought, so lit and no longer for sale.
        { active: true, enabled: false },
        // The page on show, and one off it, which is a label.
        { active: true, enabled: true, tab: true },
        { active: false, enabled: true, tab: true },
      ];
      const glass = HUD_DRESS[name].glass !== null;
      for (const state of states) {
        const got = contrast(kit.keyInk(state), kit.keyFace(state));
        // On glass a lit or armed key's words are in tells or asks, which rule
        // 3 holds at 3:1; the plate card's are its text.
        const least =
          !state.enabled || (state.tab === true && !state.active)
            ? 4.5
            : glass && state.active && state.tab !== true
              ? 3
              : 7;
        assert.ok(
          got >= least,
          `${name} ${JSON.stringify(state)}: ${got.toFixed(2)}:1 is under ${least}:1`
        );
      }
    });
  }

  for (const name of GLASSES) {
    const kit = kitFor(name);

    it(`lights ${name}'s armed key in what asks, and a toggled one in what does not`, () => {
      const asks = HUD_DRESS[name].ink.asks;
      const lit = (state: KeyState): Set<number> =>
        inks((g) => kit.key(g, { x: 0, y: 0, w: 90, h: 44 }, state));
      assert.ok(lit({ active: true, enabled: true, armed: true }).has(asks), 'armed asks');
      assert.ok(!lit({ active: true, enabled: true }).has(asks), 'a toggle does not ask');
      assert.ok(!lit({ active: false, enabled: true }).has(asks), 'nor does an idle key');
    });

    it(`keeps ${name}'s block words off its rim band`, () => {
      // Rule 3: no text stands on the rim's bent band. A title is 13 px type.
      const band = spec(name).band;
      assert.ok(kit.inset >= band, 'content keeps the band clear');
      assert.ok(kit.titleAt.x >= band && kit.titleAt.y >= band, 'the title stands on the field');
      assert.ok(kit.headH >= kit.titleAt.y + 16, 'and its rule under it');
    });

    it(`fits ${name}'s three rows of command cells inside the field, at 44 px`, () => {
      // §2: a block holds its rim band, its title and three rows of cells.
      const gridY = kit.headH + 4;
      const gridH = blocks.h - kit.inset - gridY;
      assert.ok((gridH - 2 * 2) / 3 >= 44, `${name}: ${gridH} px for three rows`);
    });
  }

  it('keeps the plate VI card until a match is heard: a fill, a bevel, a rule, eight ticks', () => {
    const kit = kitFor('plate');
    const plain = drawn((g) => kit.panel(g, { x: 0, y: 0, w: 100, h: 60 }));
    const headed = drawn((g) => kit.panel(g, { x: 0, y: 0, w: 100, h: 60 }, { headerH: 22 }));
    // Fill, halo, bevel and eight corner ticks; a header adds its one rule.
    assert.equal(plain.steps, 11);
    assert.equal(headed.steps, 12);
  });
});
