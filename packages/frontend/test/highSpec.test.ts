/**
 * The world layer's accepted numbers (docs/art-direction.md, "Step
 * 1's numbers — SPEC"; #1801). The owner accepted step 1's look on 19 November
 * 2026, so its numbers are SPEC: the doc's two tables and `HIGH_GRAPHICS` say
 * the same thing, in both directions, and a number moved in one place alone
 * fails here.
 *
 * The same day the owner accepted an own model in the world's light (#1814),
 * a navy's surface (#1811) and an own hull's searchlight (#1836). Each of
 * those is one block, printed as a table by the section that owns it, and
 * held here the same way.
 *
 * On 24 November 2026 the owner accepted the manta (#1867), whose block sits
 * inside `LIFE` while the rest of `LIFE` stays TUNABLE, so a block is named
 * by its dotted path.
 *
 * On 13 December 2026 the owner accepted a hull's shadow on a hull (#1928)
 * and life by depth band (#1939): the jelly as a lantern, the far bloom and
 * the comb jelly. The lantern's block holds two that are not its own: the
 * far bloom's, which its own section prints, and the spill a lantern throws
 * (#1861). A block names those as `except`.
 *
 * On 17 December 2026 the owner accepted seven more on the named GPU's frames
 * (#2175, #2176): a structure's light, life in the world's light, the spill,
 * the vents, snow in a beam and the crater from above, and a searchlight on a
 * standing prop, which adds no number. `LIFE`'s own table prints a deep fish's
 * seat light too (#1857), SPEC since the owner accepted it on 21 December 2026
 * (#2202), with the prop's shadow (#1927), which adds no number either.
 *
 * On 20 December 2026 the owner accepted the searchlight look (#2177, #2186,
 * #2185, #2197): `LAMPS`, whose table prints the whole block. Three of its
 * cells stay TUNABLE, lamps no hull throws, so moving one moves the doc's cell.
 *
 * On 22 December 2026 the owner accepted light and shade round a hull (#2216):
 * three blocks, each printed by its own section. Two of `HULL_SHADOW`'s cells
 * stay TUNABLE, limits no accepted frame shows.
 *
 * On 23 December 2026 the owner accepted the lit silt's long ridges and the
 * vent floors' cracks (#2247): two blocks that one section prints in one table.
 *
 * On 25 December 2026 the owner took the width of the water's ease past the
 * map's edge (#2267), `WATER.EDGE_M`, a cell of step 1's own table, and had
 * far ground melt into the water behind a map (#2361), the three under it. One
 * of the three stays TUNABLE, `WATER.MURK_DEPTH_M`, which no accepted frame
 * shows.
 *
 * On 27 December 2026 the owner accepted the light of the reef at a kelp wall's
 * foot (#2368), a block that the reef's own paragraph prints.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { CHART_GRAPHICS, HIGH_GRAPHICS } from '@echoes/shared';

const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');

/** The doc's headings this file reads between, in the order the doc has them. */
const HEADINGS = {
  STEP_1: "#### Step 1's numbers — SPEC",
  HULL_LIGHT: "#### A model in the world's light",
  HULL_RIG: '#### The rig falls with depth',
  HULL_SOURCE: '#### A hull beside a source',
  HULL_SHADOW: "#### A hull's shadow on the ground",
  HULL_SURFACE: "#### A navy's surface",
  SEARCHLIGHT: "#### An own hull's searchlight",
  // searchlights.test.ts also holds its count to asset-prompts-3d.md's table.
  LAMPS: '#### A beam from each lamp',
  DRAWN_LAMP: '#### A beam starts at a drawn lamp',
  STRUCTURE: '#### A structure lights its approach',
  CAST: "#### A hull's shadow on a hull",
  LIFE: "#### Life in the world's light",
  JELLY: '#### A jelly is a lantern',
  FAR: '#### A far bloom of lanterns',
  SPILL: '#### A lantern lights what passes it',
  COMB: '#### A comb jelly is eight seams of light',
  MANTA: '#### A manta shows its belly',
  VENTS: '#### The vents at work',
  MOTES: '#### Snow in a beam',
  CRATER: '#### The crater from above',
  RIDGE: '#### Long ridges and cracked basalt',
  MARK: '#### A mark on the lit world',
  // A paragraph of "Environmental Shapes", which has no heading of its own.
  REEF: "**A reef grows at a kelp wall's foot**",
  NAVIES: '## Faction Art Styles',
} as const;

/** A section's text, from its heading to the next one this file names. */
function sectionOf(heading: string, next: string): string {
  const from = doc.indexOf(heading);
  assert.ok(from >= 0, `docs/art-direction.md lost "${heading}"`);
  const to = doc.indexOf(next, from);
  assert.ok(to > from, `docs/art-direction.md lost "${next}" after "${heading}"`);
  return doc.slice(from, to);
}

const start = doc.indexOf(HEADINGS.STEP_1);
const section = doc.slice(start, doc.indexOf(HEADINGS.HULL_LIGHT, start));

/** A table's body rows as trimmed cells, found by its header's first cell. */
function rows(header: string, within: string = section): string[][] {
  const lines = within.split('\n');
  const at = lines.findIndex((line) => line.startsWith(`| ${header} |`));
  assert.ok(at >= 0, `the SPEC section has no table headed "${header}"`);
  const body: string[][] = [];
  for (const line of lines.slice(at + 2)) {
    if (!line.startsWith('|')) break;
    body.push(
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim())
    );
  }
  return body;
}

/** `LID.IRRADIANCE` read off the constant, as the doc's cell names it. */
function constant(path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], HIGH_GRAPHICS);
}

/** Every number under one node of `HIGH_GRAPHICS`, as the dotted path a cell names. */
function leaves(at: unknown, path: string): string[] {
  return typeof at === 'object' && at !== null && !Array.isArray(at)
    ? Object.entries(at).flatMap(([key, value]) => leaves(value, `${path}.${key}`))
    : [path];
}

/** A `What | Constant | Value` table's rows, each held to the constant it names. */
function assertPrinted(table: string[][]): void {
  for (const [, cell, value] of table) {
    const path = cell!.replace(/`/g, '');
    const held = constant(path);
    const printed = value!.split(',').map((part) => Number(part.trim()));
    // A table of pairs (`LAMPS.BANDS`) is printed flat, a pair after a pair.
    assert.deepEqual(
      printed,
      Array.isArray(held) ? held.flat() : [held],
      `${path}: the doc and the constant disagree`
    );
  }
}

/** The blocks of `HIGH_GRAPHICS` step 1 owns, and the ones other sections do. */
const STEP_1 = ['SAMPLES', 'EXPOSURE', 'LID', 'GROUND', 'WATER', 'AO', 'BLOOM', 'GRADE'] as const;
const FAMILIES = ['vent', 'flora', 'crystal', 'ore', 'civic'] as const;

/**
 * The steps accepted after step 1 (#1814, #1811, #1836, #1867, #1928, #1939, #2175, the
 * searchlight look's, #2216, #2247 and #2368): a
 * block each, printed by the section that owns it, which ends where the next of
 * the doc's begins. `except` names the blocks inside one that it does not print,
 * and `beside` the other block its table prints as well.
 */
const LATER_STEPS: readonly {
  block: string;
  heading: string;
  next: string;
  except?: string[];
  beside?: string;
}[] = [
  { block: 'HULL_LIGHT', heading: HEADINGS.HULL_LIGHT, next: HEADINGS.HULL_RIG },
  { block: 'HULL_RIG', heading: HEADINGS.HULL_RIG, next: HEADINGS.HULL_SOURCE },
  { block: 'HULL_SOURCE', heading: HEADINGS.HULL_SOURCE, next: HEADINGS.HULL_SHADOW },
  { block: 'HULL_SHADOW', heading: HEADINGS.HULL_SHADOW, next: HEADINGS.HULL_SURFACE },
  { block: 'HULL_SURFACE', heading: HEADINGS.HULL_SURFACE, next: HEADINGS.SEARCHLIGHT },
  { block: 'SEARCHLIGHT', heading: HEADINGS.SEARCHLIGHT, next: HEADINGS.LAMPS },
  { block: 'LAMPS', heading: HEADINGS.LAMPS, next: HEADINGS.DRAWN_LAMP },
  { block: 'STRUCTURE_BEAM_SHARE', heading: HEADINGS.STRUCTURE, next: HEADINGS.CAST },
  { block: 'CAST', heading: HEADINGS.CAST, next: HEADINGS.LIFE },
  {
    block: 'LIFE',
    heading: HEADINGS.LIFE,
    next: HEADINGS.JELLY,
    except: ['LIFE.JELLY', 'LIFE.COMB', 'LIFE.MANTA'],
  },
  {
    block: 'LIFE.JELLY',
    heading: HEADINGS.JELLY,
    next: HEADINGS.FAR,
    except: ['LIFE.JELLY.FAR', 'LIFE.JELLY.SPILL'],
  },
  { block: 'LIFE.JELLY.FAR', heading: HEADINGS.FAR, next: HEADINGS.SPILL },
  { block: 'LIFE.JELLY.SPILL', heading: HEADINGS.SPILL, next: HEADINGS.COMB },
  { block: 'LIFE.COMB', heading: HEADINGS.COMB, next: HEADINGS.MANTA },
  { block: 'LIFE.MANTA', heading: HEADINGS.MANTA, next: HEADINGS.VENTS },
  { block: 'VENT', heading: HEADINGS.VENTS, next: HEADINGS.MOTES },
  { block: 'MOTES', heading: HEADINGS.MOTES, next: HEADINGS.CRATER },
  { block: 'CRATER', heading: HEADINGS.CRATER, next: HEADINGS.RIDGE },
  { block: 'RIDGE', beside: 'CRACK', heading: HEADINGS.RIDGE, next: HEADINGS.MARK },
  { block: 'WALL_REEF', heading: HEADINGS.REEF, next: HEADINGS.NAVIES },
];

describe("gate 6's two budgets, as SPEC", () => {
  // docs/graphics-standards.md gate 6: a match by what its frame costs, and the
  // campaign board's chart by what it draws.
  const gate = readFileSync(
    new URL('../../../docs/graphics-standards.md', import.meta.url),
    'utf8'
  );
  const section = (heading: string) => {
    const from = gate.indexOf(`\n${heading}\n`);
    assert.ok(from >= 0, `gate 6 lost "${heading}"`);
    return gate.slice(from, gate.indexOf('\n#### ', from + 1));
  };

  it('prints the frame time a match may cost', () => {
    const [, ms] = /At most (\d+) ms of GPU time/.exec(section('#### One graphics standard')) ?? [];
    assert.equal(Number(ms), HIGH_GRAPHICS.FRAME_GPU_MS);
  });

  it('prints the calls and triangles a frame of the chart may count', () => {
    const [, calls, thousands] =
      /≤ (\d+) draw calls\*\* and \*\*≤ (\d+) k triangles/.exec(
        section("#### The chart's counts")
      ) ?? [];
    assert.deepEqual(
      [Number(calls), Number(thousands) * 1000],
      [CHART_GRAPHICS.FRAME_CALLS, CHART_GRAPHICS.FRAME_TRIANGLES]
    );
  });
});

describe("High's step 1, as SPEC", () => {
  it('has its section', () => {
    assert.ok(start >= 0, 'docs/art-direction.md lost "Step 1\'s numbers — SPEC"');
  });

  it('prints every value the constants hold', () => {
    assertPrinted(rows('What'));
  });

  it('leaves no number of step 1 out of the table', () => {
    const printed = new Set(rows('What').map(([, cell]) => cell!.replace(/`/g, '')));
    const owed = [
      ...STEP_1.flatMap((block) => leaves(HIGH_GRAPHICS[block], block)),
      ...Object.keys(HIGH_GRAPHICS.WORLD_LIGHT)
        .filter((key) => !(FAMILIES as readonly string[]).includes(key))
        .map((key) => `WORLD_LIGHT.${key}`),
    ];
    assert.deepEqual([...printed].sort(), [...owed].sort());
  });

  it("prints the world's sources, a family a row", () => {
    const table = rows('Family');
    assert.deepEqual(
      table.map(([family]) => family!.replace(/`/g, '')),
      [...FAMILIES]
    );
    for (const [cell, power, radius, height] of table) {
      const family = cell!.replace(/`/g, '') as (typeof FAMILIES)[number];
      const spec = HIGH_GRAPHICS.WORLD_LIGHT[family];
      assert.deepEqual(
        [Number(power), Number(radius), Number(height)],
        [spec.POWER, spec.RADIUS_M, spec.HEIGHT_M],
        `${family}: the doc and the constant disagree`
      );
    }
  });
});

for (const { block, beside, heading, next, except = [] } of LATER_STEPS) {
  const blocks = beside === undefined ? [block] : [block, beside];
  describe(`High's ${blocks.join(' and ')}, as SPEC`, () => {
    it('prints every value the constant holds', () => {
      assertPrinted(rows('What', sectionOf(heading, next)));
    });

    it('prints the whole block and no other', () => {
      const printed = rows('What', sectionOf(heading, next)).map(([, cell]) =>
        cell!.replace(/`/g, '')
      );
      const owned = blocks
        .flatMap((name) => leaves(constant(name), name))
        .filter((path) => !except.some((inner) => path === inner || path.startsWith(`${inner}.`)));
      assert.deepEqual([...printed].sort(), owned.sort());
    });
  });
}
