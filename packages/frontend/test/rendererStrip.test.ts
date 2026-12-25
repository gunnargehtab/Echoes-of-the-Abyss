/**
 * The permanent strip and the hint bar: what each readout explains, what yields when
 * the strip runs short of room, and which keys the bar names.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { CanvasTextMetrics, Container, Graphics, Text, type GraphicsPath } from 'pixi.js';
import { ResolutionTier, SIM, type EchoSnapshot } from '@echoes/shared';
import {
  dispatchWindow,
  fireResizeObservers,
  HeadlessApplication,
  textContents,
  textSaying,
} from './support/headless.ts';
import { cannedNodes, cannedSnapshot } from './support/cannedMatch.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';
import type { ReadoutBox } from '../src/game/readouts.ts';
import { opensLeft } from '../src/game/StripReadouts.tsx';
import { SELF_BANDS, selfMixFor } from '../src/audio/selfNoise.ts';
import { ONE_HANDED_BINDINGS } from '../src/input/bindings.ts';
import { CHROME, DRESS } from '../src/game/hudDress.ts';
import { barNames, STRIP_WIDTH_PX, boot } from './support/rendererSmoke.ts';

/**
 * Every visible `Text` the strip drew, in the CSS pixels the readout boxes are
 * reported in.
 *
 * The renderer lays the HUD out in unscaled units and `this.hud` carries §11's
 * scale, so a glyph's on-screen box is its global position and its local extent
 * times that scale. Invisible subtrees are skipped rather than measured: a
 * readout the strip dropped for want of room is not on screen, and a control
 * may sit wherever it was.
 */
function stripGlyphs(
  app: HeadlessApplication,
  scale: number
): Array<{ text: string; x: number; y: number; width: number; height: number }> {
  const found: Array<{ text: string; x: number; y: number; width: number; height: number }> = [];
  const walk = (node: Container): void => {
    for (const child of node.children) {
      if (!child.visible) continue;
      if (child instanceof Text) {
        const at = child.getGlobalPosition();
        if (at.y < TOP_BAR_HEIGHT_PX * scale && child.text.length > 0) {
          found.push({
            text: child.text,
            x: at.x,
            y: at.y,
            width: child.width * scale,
            height: child.height * scale,
          });
        }
      } else {
        walk(child as Container);
      }
    }
  };
  walk(app.stage as unknown as Container);
  return found;
}

/** `TOP_BAR_HEIGHT` in EchoRenderer, restated so a change to it fails here. */
const TOP_BAR_HEIGHT_PX = 66;

/**
 * The draw meter's segments, in the CSS pixels the readout boxes are reported
 * in (#757).
 *
 * The one part of the strip that is ink rather than a number: `drawHud` draws
 * the bar as `Graphics` rects, so no walk over `Text` can see it and the test
 * above — box against drawn glyph — is green while the bar prints through a
 * readout. Read off the queued draw instructions, which is this file's own
 * unit of evidence, rather than recomputed from the layout.
 *
 * Found by shape: `SEG` is the bar's own size in HUD units, and nothing else
 * on the strip is drawn at it. A rect of the same size is asserted to be one
 * of a run immediately right of the `DRAW` label before anything is concluded
 * from it, so a stray match cannot pass for the bar.
 */
const SEG = { width: 8, height: 8 };

function drawSegments(
  app: HeadlessApplication,
  scale: number
): Array<{ x: number; y: number; width: number; height: number }> {
  const found: Array<{ x: number; y: number; width: number; height: number }> = [];
  const walk = (node: Container): void => {
    for (const child of node.children) {
      if (!child.visible) continue;
      if (child instanceof Graphics) {
        const at = child.getGlobalPosition();
        for (const instruction of child.context.instructions) {
          if (instruction.action !== 'fill') continue;
          const path = (instruction.data as { path?: GraphicsPath }).path;
          for (const step of path?.instructions ?? []) {
            if (step.action !== 'rect') continue;
            const [x, y, width, height] = step.data as number[];
            if (width !== SEG.width || height !== SEG.height) continue;
            // Scoped by where the rect *is*, the way `stripGlyphs` scopes its
            // glyphs. A local y is a number inside whatever container drew it,
            // so ink far down the HUD has one under 66 as readily as the strip
            // does, and the shape filter above is then the only thing keeping
            // a stray rect out of the collision premise below.
            if (at.y + y! * scale >= TOP_BAR_HEIGHT_PX * scale) continue;
            found.push({
              x: at.x + x! * scale,
              y: at.y + y! * scale,
              width: width * scale,
              height: height * scale,
            });
          }
        }
      }
      walk(child as Container);
    }
  };
  walk(app.stage as unknown as Container);
  return found.sort((a, b) => a.x - b.x);
}

/**
 * A cell's value as drawn: the glyph under its word, in the same column
 * (docs/ui-ux.md §12.5, "What stands on the glass"). `CONTACTS` over `4`
 * stands right-aligned, so the column is read off whichever edge the two
 * share. Null when the word is not on the strip.
 */
function cellValue(
  app: HeadlessApplication,
  scale: number,
  word: string
): { text: string; x: number; y: number; width: number; height: number } | null {
  const glyphs = stripGlyphs(app, scale);
  const label = glyphs.find((glyph) => glyph.text === word);
  if (label === undefined) return null;
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1;
  return (
    glyphs.find(
      (glyph) =>
        glyph !== label &&
        glyph.y > label.y &&
        (near(glyph.x, label.x) || near(glyph.x + glyph.width, label.x + label.width))
    ) ?? null
  );
}

/**
 * Is `text` one of the glyphs `box` answers for? A cell's word and its value,
 * which its spoken name joins (`NODULES 1750`), and for §3's instrument its
 * scale, its second line and the Consortium's legend under that, which §3 and
 * §12.5 make parts of one instrument rather than readouts of their own.
 */
function ownGlyph(box: ReadoutBox, text: string): boolean {
  if (text === box.value) return true;
  if (` ${box.value} `.includes(` ${text} `)) return true;
  return (
    box.key === 'sig' &&
    (/ UNIT/.test(text) || text.startsWith('KLAXON') || ['0', '30', '65'].includes(text))
  );
}

/**
 * The top strip's explanations (#724) — docs/ui-ux.md §2, §7.
 *
 * The strip is Pixi text and its explanation is DOM, so the renderer's half of
 * the arrangement is reporting *where each readout is and what it says*. Two
 * properties matter and neither is visible from the component's side: that the
 * value a screen reader will speak is the string the strip actually drew, and
 * that reporting it does not cost a frame.
 *
 * The second is a counted assertion in this file's sense — calls made over a
 * known number of frames, never a stopwatch. A hover surface that republished
 * every frame would re-render the React shell at 60 Hz, which is the one thing
 * `GameCanvas`'s own header says it must never do.
 */
describe('renderer smoke test: the strip explains itself', () => {
  it('reports every readout the strip drew, with the strip’s own text', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();

    const published = booted.log.calls.filter((call) => call.name === 'onReadouts');
    assert.ok(published.length > 0, 'the strip is reported at all');
    const boxes = published.at(-1)!.args[0] as ReadoutBox[];
    const keys = boxes.map((box) => box.key);

    // Every account the canned snapshot carries, plus the two instruments and
    // the three right-hand readouts. Crystal and biomass are here because the
    // fixture has some of each; they are the two the strip hides at zero.
    for (const key of [
      'sig',
      'band',
      'tracked',
      'nodules',
      'crystal',
      'biomass',
      'berths',
      'draw',
      'contacts',
    ]) {
      assert.ok(keys.includes(key as ReadoutBox['key']), `${key} is explained`);
    }

    // The name a screen reader speaks is the cell's word and value as they
    // stand on the glass, not a second composition of the same numbers — so
    // the two cannot drift apart.
    const nodules = boxes.find((box) => box.key === 'nodules')!;
    const figure = cellValue(booted.app, 1, 'NODULES');
    assert.ok(figure !== null, 'the nodules cell has a value under its word');
    assert.equal(
      nodules.value,
      `NODULES ${figure.text}`,
      'the reported value is the cell the player is looking at'
    );
    assert.ok(nodules.width > 0 && nodules.height > 0, 'and it has a box to be hovered in');

    booted.teardown();
  });

  it('reports nothing further while the strip is unchanged', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    booted.frame();
    const settled = booted.log.calls.filter((call) => call.name === 'onReadouts').length;

    booted.frame(60);
    const after = booted.log.calls.filter((call) => call.name === 'onReadouts').length;
    // One second of frames at the rate the ticker runs, and not one republish:
    // the scratch is compared in place, so an unmoved strip costs no allocation
    // and no React render.
    assert.equal(after, settled, 'a strip that did not move is not reported again');

    booted.teardown();
  });

  it('never lays a control over a number that is not its own', async () => {
    const width = 1280;
    const booted = await boot({ width });
    booted.chart.setStatus('connected');
    // §11's ceiling on a window this wide, a HUD of 640 units, which is where
    // the strip collides with itself: it has given up all nine things it may
    // and still runs past its own count (§12.5, "What stands on the glass";
    // §13). What is held here is that the explanation surface refuses to point
    // at the wreckage.
    const scale = 2;
    booted.chart.setUiScale(scale);
    booted.frame(3);

    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];
    assert.ok(boxes.length > 0, 'the strip is still explained at the scale ceiling');

    // Against the glyphs the renderer actually drew, and deliberately not
    // against the other published boxes. A readout refused a control — for
    // running off the canvas, say — is still *drawn*, so a later control can
    // sit on top of it, and a boxes-against-boxes test is green in exactly that
    // case. It was: `BERTHS 6/24` was refused for overrunning the edge by two
    // pixels and the contact count's control was laid straight over it.
    const glyphs = stripGlyphs(booted.app, scale);
    assert.ok(
      glyphs.some((glyph) => glyph.x + glyph.width > width),
      'the premise: the strip runs off its own window'
    );
    assert.ok(glyphs.length > boxes.length, 'the strip drew more than it explained');

    for (const box of boxes) {
      for (const glyph of glyphs) {
        if (ownGlyph(box, glyph.text)) continue;
        const hits =
          box.x < glyph.x + glyph.width &&
          glyph.x < box.x + box.width &&
          box.y < glyph.y + glyph.height &&
          glyph.y < box.y + box.height;
        assert.ok(!hits, `the ${box.key} control covers "${glyph.text}", which is not its number`);
      }
    }

    booted.teardown();
  });

  it('gives the draw meter’s bar up before it reaches a readout, and covers it till then', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    // Unseen, so the draw is the last cell on the strip and its bar the ink
    // nearest the count: `TRACKED`'s well stands after it otherwise.
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
    });
    const { capacity, demand } = cannedSnapshot().draw;

    // The blind spot #757 was filed for. `recordStrip` reads the `Text`
    // objects the strip laid out, so the draw meter's bar — `Graphics`, and
    // the last thing on the row — was in no box at all, and a refusal that
    // compares readouts against readouts can refuse nothing for ink that
    // nothing recorded: the count kept a control over glyphs the bar printed
    // through. Two things hold it now. The bar is in its own readout's box,
    // the rule §3's meter and its two lines are under. And since 23 December
    // 2026 the strip gives the bar up before it reaches anything (§12.5).
    let barred = 0;
    let bare = 0;
    for (let step = 15; step <= 40; step++) {
      const scale = step / 20;
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const at = `${scale * 100}%`;
      const glyphs = stripGlyphs(booted.app, scale);
      const value = glyphs.find((glyph) => glyph.text === `${capacity}/${demand}`)!;
      assert.ok(value !== undefined, `${at}: the draw cell is on the strip`);
      const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
        .args[0] as ReadoutBox[];
      const draw = boxes.find((box) => box.key === 'draw')!;
      assert.ok(draw !== undefined, `${at}: the draw keeps its control`);
      assert.ok(
        boxes.some((box) => box.key === 'contacts'),
        `${at}: and so does the count`
      );

      const bar = drawSegments(booted.app, scale);
      const end = value.x + value.width;
      if (bar.length === 0) {
        bare += 1;
        // Nor is a bar that has gone left in the box it stood in.
        const past = (draw.x + draw.width - end) / scale;
        assert.ok(past < 10, `${at}: the control runs ${past} past a value with no bar`);
        continue;
      }
      barred += 1;
      // The rects are the bar and not some other ink of the same size: they
      // are a run that starts just right of the draw's value.
      assert.equal(bar.length, 12, at);
      assert.ok(bar[0]!.x > end && bar[0]!.x - end < 10 * scale, `${at}: not the draw's bar`);
      const last = bar.at(-1)!;
      assert.ok(draw.x + draw.width >= last.x + last.width, `${at}: its control stops short`);
      for (const glyph of glyphs) {
        if (glyph === value || glyph.text === 'DRAW') continue;
        assert.ok(
          !bar.some((seg) => seg.x < glyph.x + glyph.width && glyph.x < seg.x + seg.width),
          `${at}: the bar prints through "${glyph.text}"`
        );
      }
    }
    assert.ok(barred > 3 && bare > 3, `the premise: the bar stood at ${barred}, went at ${bare}`);

    booted.teardown();
  });

  it('quotes the same loud count as the label the line sits under', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();
    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];

    // `drawSigMeter` counts the hulls over SIG_BANDS.LOUD for §3's second line,
    // and the explanation quotes that count rather than filtering the set a
    // second time. The two sit one above the other on screen, so a second
    // filter is the "written twice" rule broken where it would be hardest to
    // notice — and nothing catches it unless the two are compared.
    const second = textSaying(booted.app.stage as unknown as Container, ' LOUD');
    assert.ok(second !== null, '§3’s second line is on the strip');
    const [, drawnLoud] = /(\d+) LOUD/.exec(second)!;
    const [, drawnUnits] = /(\d+) UNIT/.exec(second)!;
    const detail = boxes.find((box) => box.key === 'sig')!.detail;
    assert.match(
      detail,
      new RegExp(`\\b${drawnLoud} of ${drawnUnits} over `),
      `the line says "${detail}" while the label above it says "${second}"`
    );

    booted.teardown();
  });

  it('drops the economy a mission with nothing to build cannot move (#1586)', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const keys = (): string[] =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).map((box) => box.key);

    // Sorrowgate as the newcomer's walk met it: construction locked, no field
    // anywhere, six hulls against no grant and no draw either way. docs/ui-ux.md
    // §2 drops all three; the red `BERTHS 6/0` read as an error.
    booted.chart.setMissionLocks([
      { ability: 'construction', reason: "the court's water is not yours to build in" },
    ]);
    booted.chart.setNodes([]);
    const prologue = {
      ...cannedSnapshot(),
      nodules: 0,
      crystal: 0,
      biomass: 0,
      berths: { used: 6, granted: 0 },
      draw: { capacity: 0, demand: 0, satisfaction: 1 },
    };
    booted.chart.applySnapshot(prologue);
    booted.frame(2);
    for (const key of ['nodules', 'berths', 'draw']) {
      assert.ok(!keys().includes(key), `${key} stands on a strip with no economy`);
    }
    const stage = booted.app.stage as unknown as Container;
    for (const word of ['NODULES', 'BERTHS', 'DRAW']) {
      assert.equal(textSaying(stage, word), null, `${word} is still drawn`);
    }
    assert.ok(keys().includes('sig'), 'the permanent element stays');

    // Each comes back on its own cue under the same lock — a seen field (Shift
    // Change's quota is in Nodules), a grant, any draw made or asked for.
    booted.chart.setNodes(cannedNodes());
    booted.chart.applySnapshot({
      ...prologue,
      berths: { used: 2, granted: 6 },
      draw: { capacity: 4, demand: 0, satisfaction: 1 },
    });
    booted.frame(2);
    for (const key of ['nodules', 'berths', 'draw']) {
      assert.ok(keys().includes(key), `${key} stays dropped once it has something to say`);
    }

    // And with no lock the strip is the skirmish's, zeros and all.
    booted.chart.setMissionLocks([]);
    booted.chart.setNodes([]);
    booted.chart.applySnapshot(prologue);
    booted.frame(2);
    for (const key of ['nodules', 'berths', 'draw']) {
      assert.ok(keys().includes(key), `${key} is dropped from a strip with an economy`);
    }

    booted.teardown();
  });

  it('holds the economy back until a mission room’s first view lands (#1693)', async () => {
    // At the frames' width, where the cells keep their words: the words are
    // what is read for below.
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const stage = booted.app.stage as unknown as Container;
    const shown = (): string[] => textContents(stage).map((line) => line.trim());
    const tabs = (): string[] => barNames(booted).map((text) => text.text.trim());

    // A resumed Sorrowgate: the room's own state lands, the mission's view has
    // not, so nobody has said yet whether there is an economy. For 2.1 s that
    // read `NODULES 0 BERTHS 0/0 DRAW 0/0` and three build tabs over empty
    // water, then the court's lock arrived and took them all away.
    booted.chart.awaitMissionView();
    booted.chart.setNodes([]);
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      nodules: 0,
      crystal: 0,
      biomass: 0,
      berths: { used: 0, granted: 0 },
      draw: { capacity: 0, demand: 0, satisfaction: 1 },
    });
    booted.frame(2);
    for (const word of ['NODULES', 'BERTHS', 'DRAW']) {
      assert.equal(textSaying(stage, word), null, `${word} is drawn before the view says`);
    }
    for (const tab of ['BUILD', 'FOUNDRY', 'SLIPWAY']) {
      assert.ok(!tabs().includes(tab), `${tab} is on the tab strip before the view says`);
    }
    // The hint bar names no build key it would not honour (§7), pending or locked.
    const hinted = (): boolean => shown().some((line) => line.includes(' build  ·  '));
    assert.ok(!hinted(), 'the hint bar offers build keys before the view says');

    // A view that leaves construction open hands the strip and the tabs back:
    // unknown was the only bar.
    booted.chart.setMissionLocks([]);
    booted.frame(2);
    for (const word of ['NODULES', 'BERTHS', 'DRAW']) {
      // The strip's own word: the production card's column says two of the three.
      const onStrip = stripGlyphs(booted.app, 1).some((glyph) => glyph.text === word);
      assert.ok(onStrip, `${word} stays hidden once the view says`);
    }
    for (const tab of ['BUILD', 'FOUNDRY', 'SLIPWAY']) {
      assert.ok(tabs().includes(tab), `${tab} stays off the strip once the view says`);
    }
    assert.ok(hinted(), 'the hint bar keeps the build keys back once the view says');

    booted.teardown();
  });

  it('states no figure a snapshot carries before the first snapshot (#1719)', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    // Wide enough for the fleet block, whose `n HULLS · m STRUCTURES` line is
    // the console's one snapshot count; the strip carries every other.
    booted.chartHost.clientWidth = 1920;
    booted.chartHost.clientHeight = 1080;
    booted.connHost.clientWidth = 1920;
    booted.connHost.clientHeight = 1080;
    booted.app.resize(1920, 1080);
    fireResizeObservers();
    const stage = booted.app.stage as unknown as Container;
    // docs/ui-ux.md §2's list, each as the pattern its readout draws. The band
    // word is any line opening on one of the words the mix can print.
    const bands = [...SELF_BANDS.map((b) => b.label), selfMixFor(0, true).label].map((label) =>
      label.toUpperCase()
    );
    // A cell's figure is the glyph under its word (§12.5, "What stands on the
    // glass"), and §3's is the one after `SIG` on its line.
    const under = (word: string): string => cellValue(booted.app, 1, word)?.text ?? '';
    const afterSig = (): string => {
      const glyphs = stripGlyphs(booted.app, 1);
      const sig = glyphs.find((glyph) => glyph.text === 'SIG');
      if (sig === undefined) return '';
      const mid = sig.y + sig.height / 2;
      return (
        glyphs
          .filter((glyph) => glyph.x > sig.x && Math.abs(glyph.y + glyph.height / 2 - mid) < 12)
          .sort((a, b) => a.x - b.x)[0]?.text ?? ''
      );
    };
    const lines = (test: (line: string) => boolean): string[] => textContents(stage).filter(test);
    const figures: Array<[string, () => string[]]> = [
      ['the SIG figure', () => [afterSig()].filter((line) => /^\d+$/.test(line))],
      ['the band word', () => lines((line) => bands.some((band) => line.startsWith(band)))],
      [
        'a stockpile',
        () => ['NODULES', 'CRYSTAL', 'BIOMASS'].map(under).filter((line) => /^\d/.test(line)),
      ],
      ['BERTHS', () => [under('BERTHS')].filter((line) => /^\d+\/\d+$/.test(line))],
      ['DRAW', () => [under('DRAW')].filter((line) => /^\d+\/\d+$/.test(line))],
      ['the contact count', () => [under('CONTACTS')].filter((line) => /^\d+$/.test(line))],
      ['the clock', () => lines((line) => /^T\+\d/.test(line))],
      ['the unit count', () => lines((line) => / UNITS? \u00b7 \d+ LOUD$/.test(line))],
      ['the fleet count', () => lines((line) => /^\d+ HULLS? \u00b7 \d+ STRUCTURES?$/.test(line))],
      // The production card's title and column, at this width (§12.5).
      ['the yards running', () => lines((line) => /^\d+ YARDS? RUNNING$/.test(line))],
      ['the column', () => lines((line) => / covered$| banked$/.test(line))],
      ['a yard’s row', () => lines((line) => /^(building |idle$|withheld$|not built$)/.test(line))],
      // The fleet card's idle row says how many wait, or that none do (§12.5).
      ['the idle count', () => lines((line) => /^IDLE \u2014 /.test(line))],
    ];
    const drawn = (name: string): string[] => figures.find(([n]) => n === name)![1]();
    const keys = (): string[] =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).map((box) => box.key);

    // The positive control: with the boot's snapshot in hand, every figure is
    // drawn and the ones with a control offer it.
    booted.frame(2);
    for (const [name] of figures) {
      assert.notDeepEqual(drawn(name), [], `${name} is missing with a snapshot in hand`);
    }
    for (const key of ['sig', 'band', 'contacts']) {
      assert.ok(keys().includes(key), `no ${key} control with a snapshot in hand: ${keys()}`);
    }

    // Back to a room that has heard nothing, as a rematch or a resumed match
    // is. Every figure is then a default `resetForNewMatch` left, and the
    // canned map's Crystal field would keep `CRYSTAL 0` up on its own.
    booted.chart.resetForNewMatch();
    booted.frame(2);
    for (const [name] of figures) {
      assert.deepEqual(drawn(name), [], `${name} reads ${drawn(name)} before any snapshot`);
    }
    // What a hover or a screen reader is offered: the map name alone, which
    // the room sent with the map rather than with a snapshot.
    assert.deepEqual(keys(), ['map'], 'a readout control answers for a figure nobody sent');
    // §1.4 keeps the meter itself on screen, in §3's pre-snapshot form.
    assert.equal(afterSig(), '---', 'the SIG meter left the screen');
    assert.ok(textSaying(stage, 'connected'), 'the status stands in for the contact count');

    // The first snapshot hands them back, at the time it says.
    booted.chart.applySnapshot({ ...cannedSnapshot(), tick: 644 * SIM.TICK_HZ });
    booted.frame(2);
    for (const [name] of figures) {
      assert.notDeepEqual(drawn(name), [], `${name} stays hidden after a snapshot`);
    }
    for (const key of ['sig', 'band', 'contacts']) {
      assert.ok(keys().includes(key), `no ${key} control after a snapshot: ${keys()}`);
    }
    assert.ok(textSaying(stage, 'T+10:44'), `the clock does not read T+10:44`);

    booted.teardown();
  });

  it('says the meter counts every hull while an order is in force (#1586)', async () => {
    // At the frames' width: `ALL` lengthens the second line, and the canned
    // strip has no room for it at 1,280 px (§12.5).
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();
    const stage = booted.app.stage as unknown as Container;
    const sigBox = (): ReadoutBox =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).find((box) => box.key === 'sig')!;

    assert.doesNotMatch(textSaying(stage, ' LOUD')!, /^ALL /, 'no order, no second reading');
    assert.doesNotMatch(sigBox().detail, /orders panel/);

    // The orders panel's header reads `flight SIG 006 / 020` off this; the
    // meter goes on reading the peak over all six, tenders included (§3).
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      boundSig: { peak: 6, ceiling: 20, setName: 'flight' },
    });
    booted.frame(2);
    const second = textSaying(stage, ' LOUD')!;
    assert.match(second, /^ALL \d+ UNITS · \d+ LOUD$/, `§3's second line reads "${second}"`);
    assert.match(sigBox().detail, /the orders panel's figure reads only the flight$/);

    booted.teardown();
  });

  it('gives each readout a control taller than its glyphs, for a touch player', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    booted.frame();
    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];

    // §2 sets the console's height by §11's 44 px target floor — "a console row
    // is a pointer target" — and the strip's drawn glyphs are 12-30 px tall.
    // Since the glass a cell stands across the strip, so its control takes all
    // 66 px; the mix's word, the map's name and the clock share their column
    // with another line and take their own, 32 px at the least. The bar is in
    // CSS pixels, which is what a pointer target is measured in.
    const lines = ['band', 'map', 'clock'];
    for (const box of boxes) {
      const floor = lines.includes(box.key) ? 32 : 44;
      assert.ok(box.height >= floor, `${box.key} is ${box.height} px tall — not a pointer target`);
    }

    booted.teardown();
  });

  it('keeps the permanent element at every scale, and every box on the canvas', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const latest = () =>
      booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!.args[0] as ReadoutBox[];

    // §11's range, ends and middle. §3 makes the SIG meter the one permanent
    // element, so it is the readout that may never lose its control — and it
    // is the one most likely to, being the only readout taller than a line of
    // text. Its box runs a pixel or two past the strip's own bevel, so a bound
    // taken on TOP_BAR_HEIGHT rather than on the canvas drops it.
    //
    // This is the half of that a headless runner can hold. The half it cannot
    // is the trigger: the box cleared 52 px here and did not in Chromium,
    // because the fonts are not the same ones. A browser drive is what found
    // it (docs/screenshots/issue-724), and nothing in this file would have.
    for (const scale of [0.75, 1, 2]) {
      booted.chart.setUiScale(scale);
      booted.frame(2);
      const boxes = latest();
      assert.ok(
        boxes.some((box) => box.key === 'sig'),
        `the permanent element has no control at ${scale * 100}%`
      );
      for (const box of boxes) {
        assert.ok(box.x >= 0 && box.y >= 0, `${box.key} starts off the canvas at ${scale * 100}%`);
        assert.ok(
          box.x + box.width <= STRIP_WIDTH_PX && box.y + box.height <= 720,
          `${box.key} runs off the canvas at ${scale * 100}% — a tab stop nobody can see`
        );
      }
    }

    booted.teardown();
  });

  it('opens every readout’s line inside the window, wherever the strip laid it', async () => {
    // docs/ui-ux.md §7: the line is how the strip explains itself, and since
    // §12.5's ninth step the only place some of it is said, so none may run
    // off the glass. Its widths are read off the style sheet that sets them.
    const rule = parseCss(APP_CSS).find(({ selector }) =>
      /:hover \.readout-detail/.test(selector)
    )!;
    const declared = (name: string): string =>
      rule.declarations.find(([property]) => property === name)![1];
    const [, px, vw, less] =
      /^min\((\d+)px, calc\((\d+)vw \/ var\(--ui-scale, 1\) - (\d+)px\)\)$/.exec(
        declared('max-width')
      )!;
    const [, pad] = /^\d+px (\d+)px$/.exec(declared('padding'))!;
    const [, rim] = /^(\d+)px solid /.exec(declared('border'))!;
    const sides = 2 * (Number(pad) + Number(rim));
    let opened = 0;
    for (const width of [600, 800, 1024, 1280, 1366, 1440, 1920]) {
      const booted = await boot({ width });
      booted.chart.setStatus('connected');
      for (const scale of [0.75, 1, 1.12, 1.5, 2]) {
        booted.chart.setUiScale(scale);
        booted.frame(3);
        const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[];
        const line =
          Math.min(Number(px) * scale, (Number(vw) / 100) * width - Number(less) * scale) +
          sides * scale;
        for (const box of boxes) {
          const left = opensLeft(box, boxes);
          const from = left ? box.x + box.width - line : box.x;
          const at = `${box.key}'s line at ${width} px and ${scale * 100}%`;
          assert.ok(from >= 0 && from + line <= width, `${at} runs ${from} to ${from + line}`);
          if (left) opened += 1;
        }
      }
      booted.teardown();
    }
    assert.ok(opened > 30, `the premise: ${opened} lines open leftwards`);
  });

  it('republishes when §3’s second line moves under a held peak', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();

    const sigDetail = (): string =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).find((box) => box.key === 'sig')!.detail;
    const secondLine = (): string =>
      textSaying(booted.app.stage as unknown as Container, ' LOUD') ?? '';
    const before = secondLine();

    // One more hull, quieter than the loudest: `n units · m loud` moves and the
    // rounded peak does not. The instrument is drawn as two lines and its box
    // is named by the first, so watching only that string calls this frame
    // unchanged — and the explanation underneath goes on quoting the old count,
    // indefinitely. Two ordinary ways in: a hull launched while the loudest
    // holds, and a hull crossing 60 under a louder one.
    const snapshot = cannedSnapshot();
    booted.chart.applySnapshot({
      ...snapshot,
      units: [...snapshot.units, { ...snapshot.units[1]!, id: 99, sig: 3 }],
    });
    booted.frame(2);

    assert.notEqual(secondLine(), before, 'the strip’s own second line moved');
    const [, loud] = /(\d+) LOUD/.exec(secondLine())!;
    const [, units] = /(\d+) UNIT/.exec(secondLine())!;
    assert.match(
      sigDetail(),
      new RegExp(`\\b${loud} of ${units} over `),
      `the line says "${sigDetail()}" while the label above it says "${secondLine()}"`
    );

    booted.teardown();
  });

  it('drops the clock against the last cell, a lit well included', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');

    // 135% on the frames' 1,920 px, inside §11's range, with `TRACKED ×2` in
    // its well: the cells run up to where the clock would sit, once the strip
    // has given up the six things before it. The rule once measured a row
    // the clock could not collide with (#743), and since the glass `TRACKED`
    // stands on the row itself, the last thing before the clock, where it once
    // stood on a second row nothing here measured.
    const scale = 1.35;
    booted.chart.setUiScale(scale);
    booted.frame(3);
    const full = stripGlyphs(booted.app, scale).map((glyph) => glyph.text);
    assert.ok(full.includes('TRACKED \u00d72'), `the well is on the strip: ${full.join(' | ')}`);
    assert.ok(
      !full.some((text) => text.startsWith('T+')),
      `the clock was printed onto a full row: ${full.join(' | ')}`
    );
    // The owner's order (docs/ui-ux.md §12.5, "What stands on the glass"):
    // the map's name, the cells' words and `/ 100` are gone before the clock.
    for (const first of ['SMOKE BASIN', 'NODULES', '/ 100']) {
      assert.ok(!full.includes(first), `the clock went before ${first}: ${full.join(' | ')}`);
    }

    // The same scale and every other cell, unseen: the well is gone, and so
    // is the only thing between the draw's value and the clock. Nothing else has
    // moved, so a rule that did not count the well could not tell these two
    // frames apart — and the clock coming back is what says it does.
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
    });
    booted.frame(3);
    const light = stripGlyphs(booted.app, scale).map((glyph) => glyph.text);
    assert.ok(
      light.some((text) => text.startsWith('T+')),
      `the clock stayed dropped on a row with room for it: ${light.join(' | ')}`
    );

    booted.teardown();
  });

  it('stops measuring the clock while the strip has dropped it (#857)', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    // Counted at the call a label's size costs: `Text.updateBounds` asks
    // `CanvasTextMetrics.measureText` once for every changed string, and the
    // clock is the only label on the canvas whose text starts `T+`.
    const measure = mock.method(CanvasTextMetrics, 'measureText');
    const clockMeasures = (): number =>
      measure.mock.calls.filter((call) => String(call.arguments[0]).startsWith('T+')).length;
    const at = (second: number, snapshot = cannedSnapshot(second * SIM.TICK_HZ)): void => {
      booted.chart.applySnapshot(snapshot);
      booted.frame();
    };

    try {
      // The control, at 100% where the row has room: a drawn clock is measured
      // as it moves, so a probe that counts nothing cannot pass the rest.
      booted.frame(3);
      let before = clockMeasures();
      for (let second = 10; second < 20; second++) at(second);
      assert.ok(clockMeasures() - before >= 10, 'a drawn clock moved ten times unmeasured');
      assert.equal(textSaying(booted.app.stage, 'T+'), 'T+00:19', 'the drawn clock stopped');

      // Dropped, as the test above drops it: 135% on a full row. A minute of
      // match time on, nothing has been measured for it.
      booted.chart.setUiScale(1.35);
      booted.frame(3);
      assert.equal(textSaying(booted.app.stage, 'T+'), null, 'the clock was not dropped');
      before = clockMeasures();
      for (let second = 20; second < 80; second++) at(second);
      assert.equal(clockMeasures() - before, 0, 'a clock nothing draws went on measuring itself');

      // Its width is its length's, so a stamp that grows a digit is the one
      // change a dropped clock still pays for — once, and not every second.
      before = clockMeasures();
      for (let second = 5995; second < 6005; second++) at(second);
      assert.equal(clockMeasures() - before, 1, 'a hundredth minute was not measured once');

      // And back, when the row it is on has room again: it returns saying the
      // current second rather than the last one it was stamped with — on the
      // frame it returns, since the frame after would re-stamp it regardless.
      const unseen = { tier: ResolutionTier.Silent, trackedCount: 0 };
      at(6010, { ...cannedSnapshot(6010 * SIM.TICK_HZ), exposure: unseen });
      assert.equal(
        textSaying(booted.app.stage, 'T+'),
        'T+100:10',
        'the clock came back with a stale stamp'
      );
    } finally {
      measure.mock.restore();
      booted.teardown();
    }
  });

  it('gives up nine things in the owner’s order, each a step of its own', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const { nodules } = cannedSnapshot();

    // The owner's order of 21 and 23 December 2026 (docs/ui-ux.md §12.5, "What
    // stands on the glass"): each step keeps what the one before gave up, so
    // walking up §11's range none comes back and none goes before the one
    // ahead of it. Steps of 1%, since on the canned strip the first three come
    // a point apart: the fixture's mix word is near its slot's width, so the
    // word's held room is 14 units.
    const STEPS = [
      'the word’s held room',
      'the map’s name',
      'the cells’ words',
      'the count’s held room',
      'the draw’s segments',
      '/ 100',
      'the clock',
      'half the meter',
      'the second line',
    ];
    type Seen = { scale: number; gap: number; tube: number; given: boolean[] };
    const walk: Seen[] = [];
    let held = 0;
    for (let i = 0; i <= 105; i++) {
      const scale = Math.round((0.95 + i * 0.01) * 100) / 100;
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const glyphs = stripGlyphs(booted.app, scale).sort((a, b) => a.x - b.x);
      const says = (text: string): boolean => glyphs.some((glyph) => glyph.text === text);
      // The two held rooms are read off the glass, as the doc states them: the
      // empty run between the second line's end and the first cell's figure,
      // in HUD units. The mix's word gives its room back first, then the
      // count, which leaves the 20 between cells, the 38 an icon takes and the
      // part unit the column is rounded up by.
      const band = glyphs.find((glyph) => glyph.text.startsWith('MACHINERY'));
      const line = glyphs.some((glyph) => / LOUD$/.test(glyph.text));
      assert.equal(line, band !== undefined, `at ${scale * 100}% the line breaks in two`);
      const after = band && glyphs.find((glyph) => glyph.x > band.x + band.width)!;
      const gap = after ? (after.x - (band.x + band.width)) / scale : 0;
      if (i === 0) held = gap;
      // The tube is as long as its numerals run: `0` to the end of `100`.
      const zero = glyphs.find((glyph) => glyph.text === '0')!;
      const hundred = glyphs.find((glyph) => glyph.text === '100')!;
      const tube = Math.round((hundred.x + hundred.width - zero.x) / scale);
      assert.ok(tube === 240 || tube === 120, `at ${scale * 100}% the tube is ${tube} long`);
      walk.push({
        scale,
        gap,
        tube,
        given: [
          !line || gap < held - 1,
          !says('SMOKE BASIN'),
          !says('NODULES'),
          !line || gap < 20 + 38 + 1.01,
          drawSegments(booted.app, scale).length === 0,
          !says('/ 100'),
          !glyphs.some((glyph) => glyph.text.startsWith('T+')),
          tube === 120,
          !line,
        ],
      });
      // The count's word goes with the cells', and the peak never goes.
      assert.equal(says('CONTACTS'), says('NODULES'), `at ${scale * 100}% CONTACTS parts company`);
      assert.ok(says('SIG') && says('062'), `at ${scale * 100}% the peak left the strip`);
    }
    // The premise: the walk starts with nothing given up and ends with all
    // nine, or the order below is a property of an empty walk.
    const counts = walk.map(({ given }) => given.filter(Boolean).length);
    assert.equal(counts[0], 0, 'the walk starts short of room');
    assert.equal(counts.at(-1), 9, 'the walk never reaches the second line');
    walk.forEach(({ scale, given }, i) => {
      given.forEach((gone, k) => {
        const at = `at ${scale * 100}%, ${STEPS[k]}`;
        assert.ok(!gone || k === 0 || given[k - 1], `${at} went before ${STEPS[k - 1]}`);
        assert.ok(gone || i === 0 || !walk[i - 1]!.given[k], `${at} came back`);
      });
    });
    // Each step is a stage of its own: a scale gave up it and none after it.
    STEPS.forEach((step, k) => {
      assert.ok(counts.includes(k + 1), `no scale stops at ${step}`);
    });

    // A cell without its word: its icon and its value, the value on the
    // field's middle. Its control still speaks the word, and still stands
    // across the strip, since nothing else shares its column.
    const bare = walk[counts.indexOf(3)]!.scale;
    booted.chart.setUiScale(bare);
    booted.frame(3);
    const figure = stripGlyphs(booted.app, bare).find((glyph) => glyph.text === `${nodules}`)!;
    assert.ok(figure !== undefined, `the nodules figure is on the strip at ${bare * 100}%`);
    const middle = (figure.y + figure.height / 2) / bare;
    assert.ok(Math.abs(middle - 36) <= 1, `the bare value stands at ${middle}, off the middle`);
    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];
    const cell = boxes.find((box) => box.key === 'nodules')!;
    assert.equal(cell.value, `NODULES ${nodules}`, 'the spoken name lost its word');
    assert.equal(cell.height, TOP_BAR_HEIGHT_PX * bare, 'a bare cell takes a line, not the strip');
    // The clock, alone in its column once the name is gone, stands with the
    // values and has the column to itself.
    const clock = stripGlyphs(booted.app, bare).find((glyph) => glyph.text.startsWith('T+'))!;
    const clockMiddle = (clock.y + clock.height / 2) / bare;
    assert.ok(Math.abs(clockMiddle - middle) <= 1, `the bare clock stands at ${clockMiddle}`);
    const lone = boxes.find((box) => box.key === 'clock')!;
    assert.equal(lone.height, TOP_BAR_HEIGHT_PX * bare, 'a lone clock takes a line, not the strip');
    const count = boxes.find((box) => box.key === 'contacts')!;
    assert.match(count.value, /^CONTACTS \d+$/, 'the count’s spoken name lost its word');

    booted.teardown();
  });

  it('keeps the meter, the clock and the bar whatever the plant says, past the words', async () => {
    // docs/ui-ux.md §12.5, after its nine steps: from the fourth the strip is
    // measured with the mix's word at its longest. Measured with the word that
    // stands, `DRIVE HUM` left room `MACHINERY – masking` did not, so the tube
    // went to half its length as the peak passed 40 and a louder fleet showed
    // a shorter bar. Every form of the word, at every scale of the walk.
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const base = cannedSnapshot();
    const plants = [
      ...SELF_BANDS.map(({ maxSig }) => ({ ...base, peakSig: Math.min(maxSig, 100) })),
      // Quiet as well as told to be: a loud fleet is not mixed as silent whatever its
      // posture (docs/audio-direction.md §4).
      { ...base, units: base.units.map((unit) => ({ ...unit, silentRunning: true, sig: 5 })) },
    ];
    const said = new Set<string>();
    let worded = 0;
    try {
      for (let i = 0; i <= 52; i++) {
        const scale = Math.round((0.95 + i * 0.02) * 100) / 100;
        booted.chart.setUiScale(scale);
        const stood = plants.map((plant) => {
          booted.chart.applySnapshot(plant);
          booted.frame(2);
          const glyphs = stripGlyphs(booted.app, scale).sort((a, b) => a.x - b.x);
          // The scale's own `0` and `100`: a peak of 100 is drawn before both.
          const zero = glyphs.find((glyph) => glyph.text === '0')!;
          const hundred = glyphs.filter((glyph) => glyph.text === '100').at(-1)!;
          const count = glyphs.findIndex((glyph) => / LOUD$/.test(glyph.text));
          if (count >= 0) said.add(glyphs[count + 1]!.text);
          return {
            words: glyphs.some((glyph) => glyph.text === 'NODULES'),
            kept: {
              tube: [zero.x, hundred.x + hundred.width].map((x) => Math.round(x / scale)),
              hundred: glyphs.some((glyph) => glyph.text === '/ 100'),
              clock: glyphs.some((glyph) => glyph.text.startsWith('T+')),
              bar: drawSegments(booted.app, scale).length,
              line: count >= 0,
            },
          };
        });
        for (const { kept } of stood) {
          assert.deepEqual(
            kept,
            stood[0]!.kept,
            `at ${scale * 100}% what stands turns on the word`
          );
        }
        // The steps before it are the word's to cost, the owner's order.
        if (new Set(stood.map(({ words }) => words)).size > 1) worded += 1;
      }
      assert.equal(said.size, plants.length, `the premise: ${[...said].join(' | ')}`);
      assert.ok(worded > 0, 'the premise: no scale kept its words for a short word alone');
    } finally {
      booted.teardown();
    }
  });

  it('takes the same step from the fourth on, whatever the second line says', async () => {
    // The same rule over the whole second line (docs/ui-ux.md §12.5): with the
    // word held and the counts left as they stood, a tenth hull over SIG 60
    // took the digit's width, and with it the clock or half the tube. The gap
    // is a digit wide, too narrow for a walk by scale, so the strip is asked
    // for its step at every width it is drawn at. The cells read the same for
    // every fleet here: `BERTHS` and the rest take steps by their own figures.
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const base = cannedSnapshot();
    const fleet = (hulls: number, loud: number, quiet = 20): EchoSnapshot => ({
      ...base,
      peakSig: loud > 0 ? 70 : quiet,
      units: Array.from({ length: hulls }, (_, i) => ({
        ...base.units[i % base.units.length]!,
        id: 100 + i,
        sig: i < loud ? 70 : quiet,
        silentRunning: false,
      })),
    });
    const fleets: Array<[string, EchoSnapshot]> = [
      ['one hull', fleet(1, 0)],
      ['four, none loud', fleet(4, 0)],
      ['four, all loud', fleet(4, 4)],
      ['nine, all loud', fleet(9, 9)],
      ['ten, none loud', fleet(10, 0, 45)],
      ['twelve, nine loud', fleet(12, 9)],
      ['twelve, ten loud', fleet(12, 10)],
      ['forty, all loud', fleet(40, 40)],
    ];
    type Ask = (width: number, ...rest: unknown[]) => number;
    const strip = booted.chart as unknown as { stripStage: Ask; loudLabel: Text };
    const own: Ask = strip.stripStage.bind(booted.chart);
    let rest: unknown[] = [];
    strip.stripStage = (width, ...args) => {
      rest = args;
      return own(width, ...args);
    };
    try {
      for (const ordered of [false, true]) {
        const boundSig = ordered ? { peak: 6, ceiling: 20, setName: 'flight' } : undefined;
        const wide = new Set<number>();
        const steps = fleets.map(([, snapshot]) => {
          booted.chart.applySnapshot({ ...snapshot, boundSig });
          booted.frame(2);
          wide.add(strip.loudLabel.width);
          return Array.from({ length: 1500 }, (_, i) => own(600 + i, ...rest));
        });
        assert.equal(wide.size, 4, 'the premise: the count’s four lengths');
        const reached = new Set<number>();
        for (let i = 0; i < 1500; i++) {
          const took = steps.map((each) => each[i]!);
          if (Math.max(...took) < 4) continue;
          for (const step of took) reached.add(step);
          took.forEach((step, k) => {
            const at = `${600 + i} units, ${fleets[k]![0]}${ordered ? ', under an order' : ''}`;
            assert.equal(step, took[0], `${at}: step ${step}, and ${took[0]} for one hull`);
          });
        }
        // `ALL` stands in the room step 4 gives up, so under an order it is no
        // step of its own.
        const taken = ordered ? [5, 6, 7, 8, 9] : [4, 5, 6, 7, 8, 9];
        assert.deepEqual([...reached].sort(), taken, 'the premise: every step taken');
      }
    } finally {
      booted.teardown();
    }
  });

  it('says in the meter’s own line what the second line said, once that is given up', async () => {
    // docs/ui-ux.md §12.5's ninth step, and §11's table: the self-noise bed has
    // the meter and this word, and only the word says what the bed does to your
    // hearing. So it may leave the glass, and not the screen reader or the
    // hover. 1,280 px at 200%, 640 units.
    const booted = await boot({ width: 1280 });
    booted.chart.setStatus('connected');
    const latest = (): ReadoutBox[] =>
      booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!.args[0] as ReadoutBox[];
    const sig = (): ReadoutBox => latest().find((box) => box.key === 'sig')!;
    const glyphs = (scale: number) => stripGlyphs(booted.app, scale);
    try {
      // The control, where the line stands: the counts in both, the word and
      // the legend on the glass alone, each explained by its own control.
      booted.chart.setUiScale(0.75);
      booted.frame(3);
      assert.ok(glyphs(0.75).some((glyph) => glyph.text.startsWith('KLAXON')));
      assert.ok(latest().some((box) => box.key === 'band'));
      assert.match(sig().detail, / 1 of 4 over 60/);
      assert.doesNotMatch(sig().detail, /machinery|KLAXON/);

      const scale = 2;
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const drawn = glyphs(scale).map((glyph) => glyph.text);
      for (const gone of [/ LOUD$/, /^MACHINERY/, /^KLAXON/, /^\/ 100$/]) {
        assert.ok(!drawn.some((text) => gone.test(text)), `${gone} is on the glass: ${drawn}`);
      }
      const box = sig();
      assert.ok(box !== undefined, 'the permanent element lost its control');
      assert.equal(box.value, 'SIG 062 / 100', 'its spoken name lost a part');
      assert.match(box.detail, / 1 of 4 over 60/);
      assert.match(box.detail, /in words: machinery .* masking: /);
      assert.match(box.detail, /KLAXON · over 60: \+12% damage$/);
      assert.ok(!latest().some((each) => each.key === 'band'), 'a control over a word not drawn');
      // From `SIG` to the tube's end, `100` under it, and no further.
      const hundred = glyphs(scale).find((glyph) => glyph.text === '100')!;
      const past = (box.x + box.width - (hundred.x + hundred.width)) / scale;
      assert.ok(past >= 0 && past < 10, `the meter's control runs ${past} past its tube`);

      // The Klaxon's line stays on the tube at 60: it takes no room.
      const at60 = (hundred.x + hundred.width) / scale - 120 * 0.4;
      const { hudGraphics } = booted.chart as unknown as { hudGraphics: Graphics };
      const dashes = hudGraphics.context.instructions
        .flatMap(({ data }) => {
          const { style, path } = data as unknown as {
            style: { color: number; alpha: number };
            path: GraphicsPath;
          };
          return style.alpha === 0.6 && style.color === CHROME.frame ? path.instructions : [];
        })
        .filter(({ action, data }) => action === 'rect' && data[2] === 1 && data[3] === 2);
      assert.ok(dashes.length > 3, `${dashes.length} dashes`);
      for (const { data } of dashes) {
        assert.ok(Math.abs(Number(data[0]) - at60) <= 1.5, `a dash at ${data[0]}, not ${at60}`);
      }

      // Republished when the word alone moves: a fleet at rest goes silent under the
      // same peak and the same two counts. At rest, because a loud one is not mixed as
      // silent whatever its posture (docs/audio-direction.md §4).
      const rests = (tick: number, silentRunning: boolean): ReadoutBox => {
        const { units, ...rest } = cannedSnapshot(tick);
        booted.chart.applySnapshot({
          ...rest,
          peakSig: 12,
          units: units.map((unit) => ({ ...unit, sig: 12, silentRunning })),
        });
        booted.frame(2);
        return sig();
      };
      const [awake, silent] = [rests(301, false), rests(302, true)];
      assert.match(awake.detail, /in words: hull creak /);
      assert.equal(silent.value, awake.value, 'the premise: the peak held');
      const counts = / \d+ of 4 over 60/;
      assert.equal(
        silent.detail.match(counts)?.[0],
        awake.detail.match(counts)?.[0],
        'the premise: so did the counts'
      );
      assert.match(silent.detail, /in words: silent running .* open: /);
    } finally {
      booted.teardown();
    }
  });

  it('never prints a droppable readout over another number, across §11’s range', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');

    // §11's ends and middle, and the scales between where the canned strip on
    // the frames' 1,920 px goes quiet. The property is the one the owner's
    // order promises (docs/ui-ux.md §12.5, "What stands on the glass"): the
    // map name, the clock and the mix's word give way rather than being
    // printed over another cell. The strip is one row of cells, so an overlap
    // in x is a collision, save the two pairs that stand one over the other by
    // design: the name and the clock, and the word and the Klaxon's legend.
    //
    // What this pass can see is glyph against glyph. The draw meter's segments
    // are Graphics rather than Text and are not in the walk; the yield counts
    // them (`drops the clock against the last cell`).
    for (const scale of [0.75, 1, 1.05, 1.1, 1.25, 1.5, 2]) {
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const row = stripGlyphs(booted.app, scale);
      const stacked = [
        [/^SMOKE BASIN$/, /^T\+/],
        [/^MACHINERY/, /^KLAXON/],
      ];
      const droppable = row.filter((glyph) => /^(SMOKE BASIN$|T\+|MACHINERY)/.test(glyph.text));
      for (const one of droppable) {
        for (const other of row) {
          const pair = stacked.some((lines) =>
            [one, other].every(({ text }) => lines.some((line) => line.test(text)))
          );
          if (other === one || pair) continue;
          assert.ok(
            !(one.x < other.x + other.width && other.x < one.x + one.width),
            `at ${scale * 100}% "${one.text}" is printed over "${other.text}"`
          );
        }
      }
    }

    booted.teardown();
  });

  it('reports once more when a number actually moves', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    booted.frame(10);
    const before = booted.log.calls.filter((call) => call.name === 'onReadouts').length;

    booted.chart.applySnapshot({ ...cannedSnapshot(), nodules: 1751 });
    booted.frame(10);
    const published = booted.log.calls.filter((call) => call.name === 'onReadouts');
    assert.equal(published.length, before + 1, 'exactly one republish for one change');
    const boxes = published.at(-1)!.args[0] as ReadoutBox[];
    assert.match(
      boxes.find((box) => box.key === 'nodules')!.value,
      /1751/,
      'and it carries the new figure'
    );

    booted.teardown();
  });
});

/**
 * The console's drop order — docs/ui-ux.md §2 (#957).
 *
 * A block is dropped rather than squeezed, and §2 names the order: the fleet
 * block first, then production, then selection, while the scope and the
 * command card never go. Held as two properties over a sweep of widths rather
 * than as the thresholds, which are arithmetic on `BLOCK_W` and would only
 * restate it: a block is on the glass only while every block §2 drops after it
 * is too, and widening the window never takes a block away. The layout this
 * replaced broke both — selection went before production, and the fleet came
 * back once selection had gone.
 */
describe('the console drops its blocks in §2’s order', () => {
  /** §2's order, first to go first. */
  const DROP_ORDER = ['FLEET', 'PRODUCTION', 'SELECTION'] as const;
  const TITLES = new Set<string>(['SCOPE', 'COMMANDS', ...DROP_ORDER]);

  it('drops the fleet, then production, then selection, and never scope or commands', async () => {
    const world = await boot();
    try {
      const states = new Set<string>();
      let narrower: Set<string> | undefined;
      // 640 is a 1280 px window at §11's 200%; 1700 clears every block.
      for (let width = 640; width <= 1700; width += 2) {
        world.app.resize(width, 720);
        world.frame(1);
        const shown = new Set(textContents(world.app.stage).filter((line) => TITLES.has(line)));
        // The command card's title is its tabs (§12.5): it is on the console
        // while its first stands inside it.
        const chart = world.chart as unknown as {
          barButtons: Array<{ label: string; x: number; w: number }>;
          consoleBlocks(): { commands: { x: number; w: number } };
        };
        const build = chart.barButtons.find(({ label }) => label === 'BUILD');
        const card = chart.consoleBlocks().commands;
        if (build !== undefined && build.x >= card.x && build.x + build.w <= card.x + card.w) {
          shown.add('COMMANDS');
        }
        // Under the glass the scope is a round glass with no title (§5,
        // #2182): it is on the console while its map's square is on screen.
        const scope = (
          world.chart as unknown as { minimapRect(): { x: number; size: number } }
        ).minimapRect();
        if (DRESS.glass !== null && scope.size > 0 && scope.x + scope.size <= width) {
          shown.add('SCOPE');
        }

        for (const kept of ['SCOPE', 'COMMANDS']) {
          assert.ok(shown.has(kept), `at ${width} px the console dropped ${kept}`);
        }
        DROP_ORDER.forEach((title, at) => {
          if (!shown.has(title)) return;
          for (const later of DROP_ORDER.slice(at + 1)) {
            assert.ok(
              shown.has(later),
              `at ${width} px ${title} is on the glass and ${later} is not`
            );
          }
        });
        for (const title of narrower ?? []) {
          assert.ok(shown.has(title), `widening to ${width} px took ${title} away`);
        }
        narrower = shown;
        states.add(DROP_ORDER.filter((title) => shown.has(title)).join(' '));
      }

      // Every state the order allows turned up, so neither check above passed
      // on a sweep that never dropped anything.
      assert.deepEqual(
        [...states].sort(),
        ['', 'FLEET PRODUCTION SELECTION', 'PRODUCTION SELECTION', 'SELECTION'],
        'the sweep did not pass through every step of the drop order'
      );
    } finally {
      world.teardown();
    }
  });
});

describe('the hint bar names the keys the player has (#1340)', () => {
  it('names the bound keys, not the defaults, after a layout change', async () => {
    // docs/ui-ux.md §9: "Every key in that table is a default, not a fact."
    // The bar named the defaults whatever the bindings, and on the one-handed
    // layout told the player `X stop` where `X` lays a mine.
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'X stop') !== null, 'the premise: the defaults');

      world.chart.setBindings(ONE_HANDED_BINDINGS);
      world.frame(1);
      const army = '`' + ' stop  ·  TAB hold  ·  CTRL+RMB torpedo  ·  SPACE silent  ·  Q ping';
      assert.ok(textSaying(world.app.stage, army) !== null, 'the army line named the defaults');
      assert.equal(textSaying(world.app.stage, 'X stop'), null, 'and still offered X as stop');
      // The one-handed layout leaves `W` and `Space` where they are, so those
      // two names are read off a rebind of their own.
      world.chart.setBindings({
        ...ONE_HANDED_BINDINGS,
        attackMove: 'KeyK',
        silentRunning: 'KeyL',
      });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'K attack-move') !== null, 'attack-move named W');
      assert.ok(textSaying(world.app.stage, 'L silent') !== null, 'silent named SPACE');
      assert.equal(textSaying(world.app.stage, 'W attack-move'), null, 'and still offered W');

      // A harvester's line names its throttle key too.
      const harvester = cannedSnapshot().units.find((unit) => unit.throttle !== undefined)!;
      world.chart.focusOn(harvester.x, harvester.y);
      world.frame(2);
      const at = world.conn.projectPoint(harvester.x, harvester.y, harvester.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'E throttle') !== null, 'the throttle named V');
    } finally {
      world.teardown();
    }
  });
});

/**
 * #1701 — Sorrowgate's court locks `weapons`, `torpedoes` and `activeSonar`,
 * and the bar over a selected scout still offered `W attack-move`,
 * `CTRL+RMB torpedo` and `P ping`. docs/ui-ux.md §7: an action that will not
 * happen is never offered silently, and the build keys already left the bar
 * under the `construction` lock for that reason.
 */
describe('the hint bar offers no key the mission locks (#1701)', () => {
  it('drops attack-move, torpedo and ping under their locks and keeps the rest', async () => {
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      // The control: unlocked, the generic line names all three.
      for (const key of ['W attack-move', 'CTRL+RMB torpedo', 'P ping']) {
        assert.ok(textSaying(world.app.stage, key) !== null, `the premise: ${key} is offered`);
      }

      const reason = 'disabled — silence order';
      world.chart.setMissionLocks([
        { ability: 'weapons', reason },
        { ability: 'torpedoes', reason },
        { ability: 'activeSonar', reason },
      ]);
      world.frame(1);
      const bar = textSaying(world.app.stage, 'selected  ·  RMB move');
      assert.ok(bar !== null, 'the generic selection line is the one on the bar');
      for (const key of ['attack-move', 'torpedo', 'ping']) {
        assert.ok(!bar.includes(key), `the bar still offered ${key}: ${bar}`);
      }
      // What the locks do not refuse stays: a bar that hides a working key is
      // the same fault inverted (the hold's comment in `hintLine`).
      for (const key of ['X stop', 'H hold', 'SPACE silent', 'L+R drag depth']) {
        assert.ok(bar.includes(key), `the bar dropped ${key}: ${bar}`);
      }

      // One lock removes its own key only.
      world.chart.setMissionLocks([{ ability: 'activeSonar', reason }]);
      world.frame(1);
      const sonarOnly = textSaying(world.app.stage, 'selected  ·  RMB move');
      assert.ok(sonarOnly !== null && !sonarOnly.includes('ping'), 'ping survived its lock');
      assert.ok(sonarOnly.includes('W attack-move'), 'attack-move went with the sonar lock');
      assert.ok(sonarOnly.includes('CTRL+RMB torpedo'), 'torpedo went with the sonar lock');
    } finally {
      world.teardown();
    }
  });
});
