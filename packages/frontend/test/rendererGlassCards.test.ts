/**
 * The glass HUD's cards (docs/ui-ux.md §12.5): doctrine marks, the selection, fleet,
 * command and production cards, and the refits on the Slipway's page.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { addComponent, removeEntity } from 'bitecs';
import { CanvasTextMetrics, Container, Graphics, Text, type GraphicsPath } from 'pixi.js';
import {
  Faction,
  HarvestIdleReason,
  LID,
  mineCapFor,
  MovementHoldReason,
  ORDNANCE,
  OrdnanceKind,
  priceOf,
  RefitKind,
  ResolutionTier,
  SIM,
  StructureKind,
  structureStatsFor,
  UnitKind,
  UNIT_STATS,
  refitLineTimeS,
  statsFor,
  type OwnOrdnance,
  type OwnStructure,
  type OwnUnit,
  type EchoSnapshot,
} from '@echoes/shared';
import { priceTag } from '../src/game/price.ts';
import { SCOPE_RIM } from '../src/game/glassPane.ts';
import { consoleBlocks, menuBox } from '../src/game/consoleLayout.ts';
import { dispatchWindow, textSaying } from './support/headless.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';
import { SILENT_WARN, UNIT_SHORT } from '../src/game/EchoRenderer.ts';
import { ONE_HANDED_BINDINGS } from '../src/input/bindings.ts';
import {
  CAPSULE_HEIGHT,
  CAPSULE_ROW_UNITS,
  CAPSULE_PAD,
  CAPSULE_RISE,
  CONSOLE_HEIGHT,
  HINT_CAPSULE_EDGE,
  HINT_LINE_HEIGHT,
  PANEL_CAP_UNITS,
  READOUT_MIN_WIDTH,
  RIBBON_TOP,
  RIBBON_UNITS,
} from '../src/game/uiScale.ts';
import { Match } from '../../backend/src/sim/match.ts';
import { missionMapById } from '../../backend/src/sim/maps/index.ts';
import { MISSIONS, missionById } from '../../backend/src/sim/missions/index.ts';
import { Terrain } from '../../backend/src/sim/terrain.ts';
import { Countermeasure, Craft, Laying, MineMagazine } from '../../backend/src/sim/components.ts';
import { liveMineCount } from '../../backend/src/sim/systems/ordnance.ts';
import { spawnUnit } from '../../backend/src/sim/world.ts';
import { FACTION_PALETTE, sigColor, UI } from '../src/game/palette.ts';
import { CHROME, contrast, DRESS, HUD_DRESS, laid } from '../src/game/hudDress.ts';
import { kitFor, type DressKit } from '../src/game/hudDressKit.ts';
import {
  barLabel,
  barNames,
  STRIP_WIDTH_PX,
  type Booted,
  boot,
  selectHull,
} from './support/rendererSmoke.ts';

/**
 * Doctrine marks — docs/ui-ux.md §12.5. The navy's glyph, in its console
 * accent, beside a number its doctrine bends, while the bend is live; the
 * selection and command cards' rules take the same ink as the legend.
 *
 * Read off the draw instructions: a mark is a stroke in the accent on the
 * selection card, and a rule is a 1 px fill in the accent across a block.
 */
/** The selection card's texts on the glass (docs/ui-ux.md §12.5, "The selection card"). */
type GlassCard = {
  cardGroup: Text;
  cardName: Text;
  cardPr: Text;
  cardTorp: Text;
  cardLabels: Text[];
  cardValues: Text[];
  cardDepthTag: Text;
  cardSpeedWord: Text;
  cardStateWords: Text;
  cardStateGloss: Text;
};
const glassOf = (world: Booted) => world.chart as unknown as GlassCard;
/** The value under `label`, one of the card's six cells. */
function cellOf(world: Booted, label: string): Text {
  const card = glassOf(world);
  const i = card.cardLabels.findIndex((text) => text.text === label);
  assert.ok(i >= 0, `the card has no ${label} cell`);
  return card.cardValues[i]!;
}
/** The top and foot of `text`'s em box, about the middle it is set by: what a row has to hold. */
const emBox = (text: Text): { top: number; foot: number } => {
  const mid = text.y + text.height / 2;
  const half = Number(text.style.fontSize) / 2;
  return { top: mid - half, foot: mid + half };
};
/** A line's place is rounded to a pixel. */
const ROUNDING = 0.5;
/** Whether a box spans some of `text`'s line. */
const onLineOf = (box: { minY: number; maxY: number }, text: Text): boolean =>
  box.maxY >= text.y && box.minY <= text.y + text.height;

describe('doctrine marks (docs/ui-ux.md §12.5)', () => {
  type Chart = { selected: Set<number>; infoGraphics: Graphics; hudGraphics: Graphics };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const accentOf = (faction: Faction) => FACTION_PALETTE[faction].consoleAccent;

  /** Every stroke on the selection card in `color`, by the rect or path it bounds. */
  const marksIn = (world: Booted, color: number) =>
    chartOf(world).infoGraphics.context.instructions.filter(
      (instruction) =>
        instruction.action === 'stroke' &&
        (instruction.data.style as { color: number }).color === color
    );

  /** The 1 px block rules filled in `color`. */
  const rulesIn = (world: Booted, color: number) =>
    chartOf(world)
      .hudGraphics.context.instructions.filter(
        (instruction) =>
          instruction.action === 'fill' &&
          (instruction.data.style as { color: number }).color === color
      )
      .flatMap((instruction) =>
        ((instruction.data as { path?: GraphicsPath }).path?.instructions ?? []).filter(
          (step) => step.action === 'rect' && (step.data as number[])[3] === 1
        )
      );

  /** The canned match with the Corvette selected, as `faction`, with `patch` on it. */
  async function selected(faction: Faction, patch: Partial<OwnUnit>): Promise<Booted> {
    const world = await boot();
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({
      ...base,
      units: base.units.map((unit) => (unit.id === 11 ? { ...unit, ...patch } : unit)),
    });
    chartOf(world).selected.add(11);
    world.frame(2);
    return world;
  }

  it("wears the seat's navy from the seat on, its figures come or not", async () => {
    // docs/ui-ux.md §12.5, rule 5: a match opens in its navy's glass, with §3's
    // pre-snapshot form in it, so no player sees the plate VI card. A seat
    // re-assigned in the ready room re-dresses a HUD the shell has put away.
    type Dressed = {
      blockTitles: Text[];
      sigLabel: Text;
      cellWords: Record<'nodules', Text>;
      loudLabel: Text;
      klaxonLegend: Text;
      exposureLabel: Text;
    };
    const world = await boot();
    // The strip's words are the body face's in every dress (§12.5, "What
    // stands on the glass"). Plate VI's body and data faces are one string,
    // so a label moved by its face alone takes the navy's data face here.
    const words = (hud: Dressed): Text[] => [
      hud.cellWords.nodules,
      hud.loudLabel,
      hud.klaxonLegend,
      hud.exposureLabel,
    ];
    try {
      // `boot` seats the Consortium and applies a snapshot: a match under way.
      world.frame(2);
      assert.equal(DRESS.name, 'bronze', 'the Consortium\u2019s glass, in its match');
      const hud = world.chart as unknown as Dressed;
      assert.equal(hud.blockTitles[0]!.style.fontFamily, HUD_DRESS.bronze.fontDisplay);
      for (const word of words(hud)) {
        assert.equal(word.style.fontFamily, HUD_DRESS.bronze.fontBody, `"${word.text}" face`);
      }

      // The shell shows the HUD on the first frame it draws in a navy's glass,
      // and is told once: no later seat puts it back in the card of a HUD with none.
      const told = () => world.log.calls.filter((call) => call.name === 'onDressed').length;
      assert.equal(told(), 1);

      // A rematch or a resumed match: seated, and nothing heard yet.
      world.chart.resetForNewMatch();
      world.chart.setIdentity(0, Faction.Hadron);
      world.frame(2);
      const knights = (when: string): void => {
        assert.equal(DRESS.name, 'cyanotype', `the Knights\u2019 glass ${when}`);
        assert.equal(CHROME, HUD_DRESS.cyanotype.ink);
        // Every label built in another glass's faces is moved, not only new ones.
        assert.equal(hud.blockTitles[0]!.style.fontFamily, HUD_DRESS.cyanotype.fontDisplay);
        assert.equal(hud.sigLabel.style.fontFamily, HUD_DRESS.cyanotype.fontData);
        for (const word of words(hud)) {
          assert.equal(word.style.fontFamily, HUD_DRESS.cyanotype.fontBody, `"${word.text}" face`);
        }
      };
      knights('before the room has spoken');
      assert.equal(hud.sigLabel.text, '---', 'with no figure in it yet (§3)');

      world.chart.applySnapshot(cannedSnapshot(301));
      world.frame(2);
      knights('and once it has');
      assert.notEqual(hud.sigLabel.text, '---');
      assert.equal(told(), 1);
    } finally {
      world.teardown();
    }
  });

  it('lays the build page for the seat it has, before a snapshot can', async () => {
    // docs/ui-ux.md §9: a navy's own structure is on its build page. The bar is
    // laid again when what it reads changes, and before the first snapshot a
    // seat re-assigned in the ready room is all of it that does.
    const world = await boot({ width: STRIP_WIDTH_PX });
    try {
      world.chart.resetForNewMatch();
      const pages = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron].map(
        (faction) => {
          world.chart.setIdentity(0, faction);
          world.frame(1);
          return barNames(world)
            .map((text) => text.text)
            .join(' ');
        }
      );
      assert.equal(new Set(pages).size, 4, `four navies, four pages: ${pages.join(' | ')}`);
    } finally {
      world.teardown();
    }
  });

  it("stands the Klaxon's legend on the Consortium's strip alone, from its first snapshot", async () => {
    // docs/ui-ux.md §12.5, "Two legends": the Consortium's glass carries one
    // engraved legend, whether or not its bend is live, so under the Klaxon's
    // 60 here. Before the first snapshot the meter has no second line (§3), and
    // the legend stands in it. At the frames' width, where the strip has room
    // for it.
    const world = await boot({ width: STRIP_WIDTH_PX });
    const stage = world.app.stage as unknown as Container;
    try {
      for (const faction of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        world.chart.resetForNewMatch();
        world.chart.setIdentity(0, faction);
        world.frame(2);
        assert.equal(textSaying(stage, 'KLAXON'), null, `unheard, seated as ${faction}`);
        world.chart.applySnapshot({ ...cannedSnapshot(301), peakSig: 42 });
        world.frame(2);
        assert.equal(
          textSaying(stage, 'KLAXON') !== null,
          faction === Faction.Bathyarch,
          `the legend, heard as ${faction}`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('lights the peak and the alert on the glass, and nothing before the first snapshot', async () => {
    // docs/ui-ux.md §12.5, "What stands on the glass": the peak glows in its
    // band's ink, 14 soft at 35%, the alert's words in threat, 10 soft, and the
    // well takes the recipe's second stroke, 3 wide at 18%. A shadow at no
    // offset, so the strip's widths are the unlit ones.
    type Strip = { sigLabel: Text; exposureLabel: Text };
    const world = await boot();
    const strip = world.chart as unknown as Strip;
    const stage = world.app.stage as unknown as Container;
    const glow = (text: Text) => {
      const shadow = text.style.dropShadow;
      return shadow ? { ...shadow, padding: text.style.padding } : null;
    };
    const halos = (): number => {
      let found = 0;
      const walk = (node: Container): void => {
        for (const child of node.children) {
          if (!child.visible) continue;
          if (child instanceof Graphics) {
            for (const instruction of child.context.instructions) {
              if (instruction.action !== 'stroke') continue;
              const style = (
                instruction.data as { style: { width: number; color: number; alpha: number } }
              ).style;
              if (
                style.width === 3 &&
                style.color === UI.threat &&
                Math.abs(style.alpha - 0.18) < 1e-9
              )
                found++;
            }
          }
          walk(child as Container);
        }
      };
      walk(stage);
      return found;
    };
    try {
      world.chart.resetForNewMatch();
      world.chart.setIdentity(0, Faction.Directorate);
      world.frame(2);
      assert.equal(glow(strip.sigLabel), null, 'no peak, no glow');
      assert.equal(glow(strip.exposureLabel), null, 'no alert, no glow');
      assert.equal(halos(), 0, 'no well, no halo');

      world.chart.applySnapshot({ ...cannedSnapshot(301), peakSig: 42 });
      world.frame(2);
      const peak = glow(strip.sigLabel);
      assert.ok(peak, 'the peak glows');
      assert.deepEqual(
        [peak.color, peak.alpha, peak.blur, peak.distance, peak.padding],
        [sigColor(42), 0.35, 14, 0, 14],
        'the peak: its band, 14 soft at 35%, no offset'
      );
      const alert = glow(strip.exposureLabel);
      assert.ok(strip.exposureLabel.visible && alert, 'the premise: tracked, and lit');
      assert.deepEqual(
        [alert.color, alert.alpha, alert.blur, alert.distance],
        [UI.threat, 1, 10, 0],
        "the alert's words: threat, 10 soft"
      );
      assert.equal(halos(), 1, "the well's one halo");

      // The peak changes band and the glow follows it; the alert goes out.
      world.chart.applySnapshot({
        ...cannedSnapshot(302),
        peakSig: 72,
        exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
      });
      world.frame(2);
      assert.equal(glow(strip.sigLabel)?.color, sigColor(72), 'the peak in its new band');
      assert.equal(glow(strip.exposureLabel), null, 'untracked, the words go out');
      assert.equal(halos(), 0, 'and the well with them');
    } finally {
      world.teardown();
    }
  });

  /**
   * docs/ui-ux.md §5 (#2182): under the glass the scope's block is a disc, and
   * the whole map's square is inscribed in its field, about 29 % smaller than
   * a square that fills it; the plate VI card keeps the square and its title.
   * The disc's band is its navy's and 4 more, as the frames draw it.
   */
  it("inscribes the whole map in the scope's round glass, and keeps the plate's square", async () => {
    type Scope = {
      minimapRect(): { x: number; y: number; size: number };
      scopeDisc(): { cx: number; cy: number; d: number; band: number } | null;
      consoleBlocks(): { y: number; h: number; scope: { x: number; w: number } };
      blockTitles: Text[];
    };
    const world = await selected(Faction.Bathyarch, {});
    try {
      const chart = world.chart as unknown as Scope;
      const titled = (): boolean => chart.blockTitles.some((t) => t.visible && t.text === 'SCOPE');
      const blocks = chart.consoleBlocks();
      const disc = chart.scopeDisc();
      assert.ok(disc !== null, "the Consortium's glass draws the round scope");
      assert.equal(disc.d, Math.min(blocks.scope.w, blocks.h), 'as wide as its block');
      assert.equal(
        disc.band,
        HUD_DRESS.bronze.glass!.band + SCOPE_RIM.band,
        "the navy's full band and the frames' 4 more"
      );
      assert.equal(disc.cx, blocks.scope.x + blocks.scope.w / 2);
      assert.equal(disc.cy, blocks.y + blocks.h / 2);
      const square = chart.minimapRect();
      const field = disc.d / 2 - disc.band;
      const corner = (square.size * Math.SQRT2) / 2;
      assert.ok(
        corner <= field && corner > field - 1,
        `inscribed: corners ${corner.toFixed(2)} from the centre, the field's edge ${field}`
      );
      assert.equal(square.x + square.size / 2, disc.cx, 'centred on the disc');
      assert.equal(square.y + square.size / 2, disc.cy, 'centred on the disc');
      const smaller = 1 - square.size / (2 * field);
      assert.ok(
        Math.abs(smaller - 0.29) < 0.01,
        `about 29 % smaller: ${(smaller * 100).toFixed(1)} %`
      );
      assert.ok(!titled(), 'the round glass carries no title');

      // The plate VI card, a HUD's with no seat: no disc, the square under its
      // title.
      (world.chart as unknown as { navyKit: DressKit }).navyKit = kitFor('plate');
      world.frame(2);
      assert.equal(DRESS.name, 'plate');
      assert.equal(chart.scopeDisc(), null);
      assert.ok(chart.minimapRect().size > square.size, 'the square block holds a larger map');
      assert.ok(titled(), 'the plate keeps the SCOPE title');
    } finally {
      world.teardown();
    }
  });

  /**
   * docs/ui-ux.md §2 (#2182): the depth readout stands in a capsule 44 units
   * tall, 18 clear of the console, its depth at 20 px in the text ink, and the
   * hint takes a capsule of its own, 8 clear of the console, only while it
   * carries a refusal or an armed key's prompt, centred and clear of MENU and
   * of the readout's capsule, its words in the asks ink. The rest of the time
   * it stands bare on its row, past the readout's capsule, in the label's ink.
   */
  it('stands the readout in its capsule, and the hint in one only while it refuses or prompts', async () => {
    type Box = { x: number; y: number; w: number; h: number };
    type Capsules = {
      readoutCapsule: Box | null;
      hintCapsule: Box | null;
      ribbonReadout: Text;
      selectionLabel: Text;
      pendingBuild: StructureKind | null;
      pendingAttackMove: boolean;
      refuse(reason: string): void;
      refusal: { reason: string; atMs: number } | null;
      attackMovePrompt(): string | null;
      hudWidth(): number;
      hudHeight(): number;
    };
    const inside = (t: Text, b: Box): boolean =>
      t.x >= b.x && t.x + t.width <= b.x + b.w && t.y >= b.y && t.y + t.height <= b.y + b.h;
    const world = await selected(Faction.Bathyarch, {});
    try {
      const chart = world.chart as unknown as Capsules;
      const consoleTop = chart.hudHeight() - CONSOLE_HEIGHT;
      const mid = chart.hudWidth() / 2;
      const menu = menuBox(chart.hudWidth(), chart.hudHeight());
      const readout = chart.readoutCapsule;
      assert.ok(readout !== null, 'a selection draws the readout in its capsule');
      assert.equal(readout.h, CAPSULE_HEIGHT);
      assert.equal(readout.y + readout.h, consoleTop - 18, '18 clear of the console');
      assert.ok(readout.w >= READOUT_MIN_WIDTH);
      assert.ok(inside(chart.ribbonReadout, readout), 'its words inside it');
      assert.equal(chart.ribbonReadout.style.fontSize, 20);
      assert.equal(chart.ribbonReadout.style.fill, HUD_DRESS.bronze.ink.text);
      assert.match(chart.ribbonReadout.text, /^[\d,]+ m/, 'the depth and its unit, spaced');

      // The hint, bare: no capsule, on its row, past the readout's capsule.
      assert.equal(chart.hintCapsule, null, 'a selection line is no refusal and no prompt');
      assert.equal(chart.selectionLabel.y, consoleTop - HINT_LINE_HEIGHT);
      assert.ok(chart.selectionLabel.x >= readout.x + readout.w);
      assert.equal(chart.selectionLabel.style.fill, HUD_DRESS.bronze.ink.textDim, 'bare: label');

      // A refusal: its capsule, centred over the console and 8 clear of it.
      chart.refuse('Abyssal Submersible: 80 crystal short');
      world.frame(1);
      // Read through a call: the assertion above narrowed the field to null.
      const hintOf = (): Box | null => chart.hintCapsule;
      const readoutOf = (): Box => chart.readoutCapsule!;
      const refused = hintOf();
      assert.ok(refused !== null, 'a refusal stands in the capsule');
      assert.equal(refused.h, CAPSULE_HEIGHT);
      assert.equal(refused.y + refused.h, consoleTop - (CAPSULE_RISE - CAPSULE_HEIGHT), '8 clear');
      assert.equal(chart.selectionLabel.style.fill, HUD_DRESS.bronze.ink.asks, 'a refusal: asks');
      assert.ok(Math.abs(refused.x + refused.w / 2 - mid) < 1e-6, 'centred');
      assert.ok(refused.x >= HINT_CAPSULE_EDGE, 'clear of the left edge');
      assert.ok(refused.x + refused.w + 8 <= menu.x, 'clear of MENU');
      assert.ok(inside(chart.selectionLabel, refused), 'the refusal inside it');

      // A refusal has no clause to drop. One too long for the capsule's room
      // (860 wide: 2 × (430 − 156) − 2 × 22 = 504) stands bare, never on the
      // band or past the capsule (§12.5 rule 3).
      const long =
        'closed water under a standing claim \u2014 the writ moves one plant and builds nothing';
      world.app.resize(860, 720);
      chart.refuse(long);
      world.frame(1);
      assert.equal(chart.selectionLabel.text, long, 'the whole refusal');
      assert.ok(
        chart.selectionLabel.width > 2 * (430 - HINT_CAPSULE_EDGE - CAPSULE_PAD),
        'the premise'
      );
      assert.equal(hintOf(), null, 'too long for the capsule: bare');
      assert.equal(chart.selectionLabel.y, consoleTop - HINT_LINE_HEIGHT, 'on its row');
      assert.equal(chart.selectionLabel.style.fill, HUD_DRESS.bronze.ink.textDim, 'bare again');
      world.app.resize(1280, 720);

      // A preview at 20 px runs the readout's capsule further in than MENU
      // stands, and the hint's keeps 8 clear of it: a refusal that would fit
      // by the edges, centred over the readout's capsule, stands bare.
      const previewing = chart as unknown as { previewPing: boolean; pointerOverWater: boolean };
      const preview = mock.method(
        chart as unknown as { clickPreview(): unknown },
        'clickPreview',
        () => ({
          depthM: 2600,
          seconds: 0,
          dives: false,
          breaksSilence: true,
          level: false,
          crushes: true,
          follows: false,
          stopsShort: false,
        })
      );
      previewing.previewPing = true;
      previewing.pointerOverWater = true;
      const between = 'Abyssal Submersible: 80 crystal and 120 nodules short, and no berth free';
      chart.refuse(between);
      world.frame(1);
      try {
        assert.match(chart.ribbonReadout.text, /BREAKS SILENCE · CRUSH/, 'the premise: a preview');
        const reach = readoutOf().x + readoutOf().w;
        const edge = mid - HINT_CAPSULE_EDGE;
        const wide = chart.selectionLabel.width + 2 * CAPSULE_PAD;
        assert.ok(reach > HINT_CAPSULE_EDGE, `the premise: the readout reaches ${reach}`);
        assert.ok(wide <= 2 * edge, 'the premise: it would fit by the edges alone');
        assert.ok(mid - wide / 2 < reach + 8, 'the premise: centred, it would reach the readout');
        assert.equal(hintOf(), null, "clear of the readout's capsule: bare");
      } finally {
        preview.mock.restore();
        previewing.previewPing = false;
      }

      // An attack-move armed is a prompt too: the key that armed it is lit in asks.
      chart.refusal = null;
      chart.pendingAttackMove = true;
      world.frame(1);
      const armed = hintOf();
      assert.ok(armed !== null, 'an armed attack-move stands in the capsule');
      assert.match(chart.selectionLabel.text, /ATTACK-MOVE armed/);
      assert.ok(inside(chart.selectionLabel, armed));
      // The capsule holds the whole prompt at 1,280. In a narrow window it is
      // trimmed, and what it keeps is what the next click does: at 800 wide
      // the room is 2 × (400 − 160) − 2 × 22 = 436, by the readout's capsule.
      for (const [width, whole] of [
        [1280, true],
        [800, false],
      ] as const) {
        world.app.resize(width, 720);
        world.frame(1);
        const capsule = hintOf();
        assert.ok(capsule !== null, `${width}: in the capsule`);
        assert.match(
          chart.selectionLabel.text,
          /^ATTACK-MOVE armed: click the water/,
          `${width}: the instruction kept`
        );
        const prompt = chart.attackMovePrompt();
        assert.equal(chart.selectionLabel.text === prompt, whole, `${width}: ${prompt}`);
        assert.ok(inside(chart.selectionLabel, capsule), `${width}: inside it`);
      }
      world.app.resize(1280, 720);
      chart.pendingAttackMove = false;
      world.frame(1);
      assert.equal(hintOf(), null, 'and leaves it once disarmed');
    } finally {
      world.teardown();
    }

    // The placement prompt takes it too, and nothing selected draws no readout.
    const placing = await boot();
    try {
      const chart = placing.chart as unknown as Capsules;
      placing.frame(2);
      assert.equal(chart.readoutCapsule, null, 'no selection, no readout');
      assert.equal(chart.hintCapsule, null);
      chart.pendingBuild = StructureKind.Foundry;
      placing.frame(1);
      assert.ok(chart.hintCapsule !== null, 'the placement prompt stands in the capsule');
      assert.ok(chart.selectionLabel.text.startsWith('placing '));
      assert.ok(inside(chart.selectionLabel, chart.hintCapsule));
    } finally {
      placing.teardown();
    }
  });

  /**
   * docs/ui-ux.md §2 (#2219): a refusal is never shortened, and it ends on the
   * screen. Over every reason a mission greys a key with, in each navy's dress,
   * at 1,280 px and each UI scale, with the mission log up and without it, beside
   * the readout at the widest it stands at rest, `· UNDER`, and beside the longest
   * preview Alt shows. That preview leaves some refusals no room at 200%, between
   * it and MENU, which §2 says. The runner sets every face at one width;
   * `HINT_ROWS_MAX` was read off the real ones in Chromium.
   */
  it('ends every mission refusal on the screen, at every scale on 1,280 px', async () => {
    const reasons = [
      ...new Set(MISSIONS.flatMap((mission) => mission.locks.map((lock) => lock.reason))),
    ];
    assert.ok(reasons.length >= 30, `the premise: ${reasons.length} reasons`);
    // The mission log's box below is App.css's: 340 wide, 10 in from the right.
    const sheet = parseCss(APP_CSS)
      .filter((rule) => rule.condition === null && rule.selector === '.mission-log')
      .flatMap((rule) => rule.declarations);
    const said = (name: string) => sheet.filter(([n]) => n === name).at(-1)?.[1] ?? '';
    assert.match(said('width'), /^min\(340px, calc\(32vw \//);
    assert.equal(said('right'), '10px');
    assert.equal(said('zoom'), 'var(--ui-scale, 1)', 'and the scale takes both');
    type Chart = {
      selectionLabel: Text;
      hintCapsule: object | null;
      readoutCapsule: { x: number; y: number; w: number; h: number };
      ribbonReadout: Text;
      shallowsLegend: Text[];
      previewPing: boolean;
      pointerOverWater: boolean;
      clickPreview(): unknown;
      drawHintLine(): void;
      drawShallowsLegend(): void;
      refuse(reason: string): void;
    };
    let wrapped = 0;
    for (const faction of [
      Faction.Bathyarch,
      Faction.Pelagia,
      Faction.Directorate,
      Faction.Hadron,
    ]) {
      const world = await selected(faction, { depth: 1900 });
      const chart = world.chart as unknown as Chart;
      assert.match(chart.ribbonReadout.text, /UNDER$/, 'the premise: the widest at rest');
      const label = chart.selectionLabel;
      const height = 1376;
      mock.method(chart, 'clickPreview', () => ({
        depthM: 2600,
        seconds: 0,
        dives: false,
        breaksSilence: true,
        level: false,
        crushes: true,
        follows: false,
        stopsShort: false,
      }));
      chart.pointerOverWater = true;
      try {
        world.app.resize(1280, height);
        for (const scale of [1, 1.25, 1.5, 1.75, 2]) {
          world.chart.setUiScale(scale);
          const consoleTop = height / scale - CONSOLE_HEIGHT;
          const menu = menuBox(1280 / scale, height / scale);
          // App.css: the log is `32vw` wide here at the most, its navy's band
          // outside that, 18% of the height, and its foot is over MENU.
          const logH = (0.18 * height) / scale;
          const logW = Math.min(340, (0.32 * 1280) / scale) + 24;
          const log = {
            x: 1280 / scale - 10 - logW,
            y: height / scale - CAPSULE_ROW_UNITS - logH,
            w: logW,
            h: logH,
          };
          // The orders panel at its cap, which stands whether the log does or not.
          const orders = { x: RIBBON_UNITS, y: RIBBON_TOP, w: 288, h: 0 };
          orders.h = height / scale - PANEL_CAP_UNITS;
          const px = (b: typeof log) => ({
            x: b.x * scale,
            y: b.y * scale,
            width: b.w * scale,
            height: b.h * scale,
          });
          for (const [up, preview] of [
            [false, false],
            [true, false],
            [false, true],
            [true, true],
          ] as const) {
            if (preview && scale === 2) continue;
            world.chart.setPanelRects([orders, ...(up ? [log] : [])].map(px));
            chart.previewPing = preview;
            world.frame(1);
            assert.match(chart.ribbonReadout.text, preview ? /SILENCE · CRUSH$/ : /UNDER$/);
            for (const reason of reasons) {
              // The two passes a refusal moves, over the frame already drawn.
              chart.refuse(reason);
              chart.drawHintLine();
              chart.drawShallowsLegend();
              const beside = `${up ? 'a' : 'no'} log, ${chart.ribbonReadout.text}`;
              const at = `${faction} at ${scale}, ${beside}: ${reason}`;
              assert.equal(label.text.split('\n').join(' '), reason, `${at}: whole`);
              assert.ok(label.x + label.width <= 1280 / scale, `${at}: off the screen`);
              if (!label.text.includes('\n')) continue;
              wrapped += 1;
              assert.equal(chart.hintCapsule, null, `${at}: bare`);
              assert.ok(label.y + label.height <= consoleTop, `${at}: over the console`);
              const readout = chart.readoutCapsule;
              assert.ok(label.x >= readout.x + readout.w, `${at}: on the readout`);
              assert.ok(label.y >= orders.y + orders.h, `${at}: under the orders panel`);
              // The legend beside the readout stands where the upper rows do.
              assert.ok(!chart.shallowsLegend.some((line) => line.visible), `${at}: the legend`);
              const { lineHeight } = CanvasTextMetrics.measureText(label.text, label.style);
              label.text.split('\n').forEach((row, i) => {
                const { width } = CanvasTextMetrics.measureText(row, label.style);
                const top = label.y + i * lineHeight;
                const clear =
                  !up ||
                  label.x + width <= log.x ||
                  top >= log.y + log.h ||
                  top + lineHeight <= log.y;
                assert.ok(clear, `${at}: "${row}" is under the log`);
                const off =
                  label.x + width <= menu.x || top >= menu.y + menu.h || top + lineHeight <= menu.y;
                assert.ok(off, `${at}: "${row}" is under MENU`);
              });
            }
          }
        }
      } finally {
        world.teardown();
      }
    }
    assert.ok(wrapped > 0, 'the premise: some refusal is longer than its row');
  });

  /**
   * docs/ui-ux.md §7 (#2182): the server serves a silent hull's ping, shot,
   * dive, mine and charge and ends the silence, so those keys stay live and
   * warn, and only for the hulls the press sends. A grown magazine lays
   * silently; a climb, a decoy and a screen keep the silence.
   */
  it('keeps the keys that end silent running live, each warning, and only those', async () => {
    type Cell = {
      label: string;
      enabled: boolean;
      does?: string;
      warn?: string;
      hover?: string;
      refusal?: string;
    };
    const cells = (world: Booted): Map<string, Cell> => {
      (world.chart as unknown as { activeTab: string }).activeTab = 'squad';
      world.frame(1);
      const model = (world.chart as unknown as { buildBarModel(): Cell[] }).buildBarModel();
      return new Map(model.map((cell) => [cell.label.split(' ')[0]!, cell]));
    };
    const rack = { pressureRating: 3, decoys: 3 };
    const quiet = await selected(Faction.Bathyarch, rack);
    const loud = await selected(Faction.Bathyarch, { ...rack, silentRunning: true });
    const grown = await selected(Faction.Bathyarch, { ...rack, silentRunning: true, mines: 4 });
    // Rated for no band below its own, so its charge implodes on the way.
    const shallow = await selected(Faction.Bathyarch, {
      ...rack,
      silentRunning: true,
      pressureRating: 0,
    });
    try {
      const calm = cells(quiet);
      const silent = cells(loud);
      assert.deepEqual(
        [...calm.values()].filter((cell) => cell.warn !== undefined),
        [],
        'a hull not running silent warns on nothing'
      );
      const warned = [...silent.values()].filter((cell) => cell.warn !== undefined);
      assert.deepEqual(warned.map((cell) => cell.label.split(' ')[0]).sort(), [
        'CHARGE',
        'DIVE',
        'ENGAGE',
        'HOLD',
        'MINE',
        'PING',
      ]);
      for (const cell of warned) {
        const label = cell.label.split(' ')[0]!;
        assert.equal(cell.enabled, calm.get(label)!.enabled, `${label}: silence greys nothing`);
        // ENGAGE and HOLD end no silence: neither is an order to shoot, and a silent hull never
        // fires on its own (docs/systems-combat.md §4, #2619, #2627).
        if (label === 'ENGAGE' || label === 'HOLD') continue;
        assert.equal(cell.warn, 'silent running');
        assert.match(cell.hover ?? '', /breaks silent running/, `${label}'s hint says the cost`);
      }
      assert.match(silent.get('CHARGE')!.hover!, /\+40 SIG/, 'CHARGE names the spike');
      const engage = silent.get('ENGAGE')!;
      assert.equal(engage.warn, 'holds fire');
      assert.match(engage.hover!, /silent hulls go and hold their fire.*end SILENT first/);
      assert.doesNotMatch(engage.hover!, /breaks|\+40/);
      // Every key that promises a shot, and not the one that was found out first (#2627).
      const promises = [...calm.values()].filter((cell) =>
        /\bfire\b|\bfight\b/.test(`${cell.does} ${cell.hover}`)
      );
      assert.deepEqual(promises.map((cell) => cell.label).sort(), ['ENGAGE', 'HOLD']);
      for (const { label } of promises) {
        const cell = silent.get(label)!;
        assert.equal(cell.warn, 'holds fire', `${label} over a silent hull`);
        assert.match(cell.hover!, /silent hulls .* hold their fire.*end SILENT first/, label);
      }
      assert.ok(
        textSaying(loud.app.stage, 'silent running') !== null,
        'a warned key draws its line'
      );
      assert.equal(cells(grown).get('MINE')!.warn, undefined, 'a grown mine keeps the silence');

      // A key greyed by its own rule sends nothing, so it warns of nothing:
      // its line is its own and so is its hint.
      const greyed = (cell: Cell | undefined, label: string): void => {
        assert.ok(cell !== undefined, `${label} is on the card`);
        assert.equal(cell.enabled, false, `${label} is greyed, the premise`);
        assert.equal(cell.warn, undefined, `${label} greyed carries no warning`);
        assert.doesNotMatch(cell.hover ?? '', /breaks silent running/, `${label}'s hint`);
      };
      loud.chart.setMissionLocks([
        { ability: 'activeSonar', reason: 'the array is struck' },
        { ability: 'weapons', reason: 'hold fire' },
        { ability: 'mines', reason: 'no mines here' },
        { ability: 'depthCharges', reason: 'no charges here' },
      ]);
      const locked = cells(loud);
      for (const label of ['PING', 'ENGAGE', 'MINE', 'CHARGE']) greyed(locked.get(label), label);
      // DIVE greys on a hull the mission holds.
      loud.chart.setMissionHolds([{ unitId: 11, reason: MovementHoldReason.Unreleased }]);
      greyed(cells(loud).get('DIVE'), 'DIVE');
      // CHARGE greyed by its band, as the frames show it, warns of nothing either.
      const imploding = cells(shallow).get('CHARGE');
      greyed(imploding, 'CHARGE out of its band');
      assert.match(imploding!.refusal ?? '', /implodes/, 'greyed by the band, the premise');
    } finally {
      quiet.teardown();
      loud.teardown();
      grown.teardown();
      shallow.teardown();
    }
  });

  /**
   * docs/ui-ux.md §9: a key's code stands over its price. A key's label and
   * its second line stand 4 px inside the key they are drawn on, on every card
   * a navy shows: the squad card warned, the build page, each yard's page, and
   * a structure armed, whose CANCEL key named the structure and its price on
   * one line and ran past its edge at 1,920 px. The stub measures every face
   * at 0.55 em, so each line is scaled to its navy's data face as Chromium
   * measured it at 1,920 px, and the fit and this check read the same width.
   */
  it("keeps every key's words inside its cell, in all four navies", async () => {
    type Cell = { label: string; x: number; y: number; w: number; h: number; tab?: boolean };
    type Bar = {
      barButtons: Cell[];
      barTexts: Text[];
      barPriceTexts: Text[];
      barCapTexts: Text[];
      activeTab: string;
      activePage: StructureKind;
      pendingBuild: StructureKind | null;
    };
    const RIM = 4;
    const ADVANCE: Record<string, number> = {
      'Share Tech Mono': 0.54,
      'Space Mono': 0.612,
      'Kode Mono': 0.6,
      'Geist Mono': 0.6,
    };
    const stub = CanvasTextMetrics._measureText.bind(CanvasTextMetrics);
    const faced = mock.method(
      CanvasTextMetrics,
      '_measureText',
      (...args: Parameters<typeof stub>) => {
        const face = Object.keys(ADVANCE).find((name) => args[2].font.includes(name));
        return stub(...args) * (face === undefined ? 1 : ADVANCE[face]! / 0.55);
      }
    );
    // Pixi keeps a width per string and style, so a width from before the
    // mock, or from it, would cross into another test.
    const cache = (CanvasTextMetrics as unknown as { _measurementCache: { clear(): void } })
      ._measurementCache;
    cache.clear();
    try {
      for (const faction of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        const world = await selected(faction, {
          silentRunning: true,
          pressureRating: 3,
          decoys: 3,
        });
        // §12.5's two keys: the narrow one, then the frames' own width.
        for (const width of [1440, 1920]) {
          world.app.resize(width, 900);
          const bar = world.chart as unknown as Bar;
          const overruns: string[] = [];
          const check = (card: string): void => {
            world.frame(1);
            bar.barButtons.forEach((cell, i) => {
              if (cell.tab === true) return;
              const name = bar.barTexts[i]!;
              const cap = bar.barCapTexts[i]!;
              for (const text of [name, bar.barPriceTexts[i]!, cap]) {
                if (!text.visible || text.text === '') continue;
                if (
                  text.x < cell.x + RIM ||
                  text.x + text.width > cell.x + cell.w - RIM + 0.5 ||
                  text.y < cell.y ||
                  text.y + text.height > cell.y + cell.h
                ) {
                  overruns.push(`${card}: "${text.text}" ${text.width.toFixed(0)} of ${cell.w}`);
                }
              }
              if (cap.visible && name.x + name.width > cap.x) {
                overruns.push(`${card}: "${name.text}" runs into its cap "${cap.text}"`);
              }
            });
          };
          bar.activeTab = 'squad';
          check('squad');
          bar.activeTab = 'build';
          check('build');
          for (const page of [
            StructureKind.Bastion,
            StructureKind.Foundry,
            StructureKind.Slipway,
          ]) {
            bar.activeTab = 'units';
            bar.activePage = page;
            check(`page ${page}`);
          }
          for (const kind of Object.values(StructureKind).filter(
            (k): k is StructureKind => typeof k === 'number'
          )) {
            bar.pendingBuild = kind;
            check(`placing ${kind}`);
          }
          bar.pendingBuild = null;
          assert.deepEqual(overruns, [], `navy ${faction} at ${width} px`);
        }
        world.teardown();
      }
    } finally {
      faced.mock.restore();
      cache.clear();
    }
  });

  it('lights ENGAGE in what asks while it waits on a target, and not before', async () => {
    // §12.5: a toggle tells; a key waiting on the next click asks. Read off
    // the command bar's own draw, in the Directorate's glass, where no other
    // part of a key is drawn in the asks ink.
    type Bar = { barGraphics: Graphics; pendingAttackMove: boolean; activeTab: string };
    const world = await selected(Faction.Directorate, {});
    try {
      const bar = world.chart as unknown as Bar;
      const asks = HUD_DRESS.slate.ink.asks;
      // ENGAGE stands on the squad card.
      bar.activeTab = 'squad';
      world.frame(2);
      const asking = () =>
        bar.barGraphics.context.instructions.filter(
          (instruction) => (instruction.data.style as { color?: number }).color === asks
        ).length;
      assert.equal(asking(), 0, 'nothing on the bar asks while no order is armed');
      bar.pendingAttackMove = true;
      world.frame(2);
      assert.ok(asking() > 0, 'an armed ENGAGE is lit in the asks ink');
    } finally {
      world.teardown();
    }
  });

  it('inks the selection and command rules, and only those two', async () => {
    const world = await selected(Faction.Bathyarch, {});
    try {
      assert.equal(rulesIn(world, accentOf(Faction.Bathyarch)).length, 2);
      // The other blocks' rules are in the glass's rim colour, which is no
      // navy's accent (docs/ui-ux.md §12.5).
      assert.ok(
        rulesIn(world, HUD_DRESS.bronze.ink.frame).length > 0,
        "the other blocks keep their dress's own rule"
      );
    } finally {
      world.teardown();
    }
  });

  it("leads the card with a mission's name for the hull, and keeps it off the chips", async () => {
    // docs/ui-ux.md §9, "The card names a mission's hull" (#1886): the name the
    // own-force list carries, before the class, and nothing added without one.
    // On the glass the chips stand at the name row's right (§12.5).
    const plain = await selected(Faction.Hadron, {});
    let className: string;
    try {
      className = glassOf(plain).cardName.text;
      assert.ok(!className.includes('·'), `a skirmish hull reads its class alone: ${className}`);
    } finally {
      plain.teardown();
    }
    // The longest name a mission authors, on purpose.
    const named = await selected(Faction.Hadron, { callsign: 'Tender Three' });
    try {
      const { cardName, cardPr, cardTorp } = glassOf(named);
      // Whole where it fits; past 14 px the class is cut before the name.
      const whole = `TENDER THREE · ${className}`;
      assert.ok(
        cardName.text === whole ||
          (cardName.text.endsWith('…') && whole.startsWith(cardName.text.slice(0, -1))),
        `the name, then the class: ${cardName.text}`
      );
      assert.ok(cardName.text.startsWith('TENDER THREE · '), 'the mission name keeps its place');
      assert.ok(cardPr.visible && cardTorp.visible, 'the premise: PR and TORP chips');
      // A capsule's words stand in from its edge by the frames' 8-unit padding.
      const chipsLeft = Math.min(cardPr.x, cardTorp.x) - 8;
      assert.ok(
        cardName.x + cardName.width < chipsLeft,
        `the name runs into the chips (${cardName.x + cardName.width} >= ${chipsLeft})`
      );
      assert.ok(Number(cardName.style.fontSize) >= 14, 'and is set no smaller than 14 px');
    } finally {
      named.teardown();
    }
  });

  it('lights the Klaxon beside SIG only while the SIG is over 60', async () => {
    const ink = accentOf(Faction.Bathyarch);
    for (const [sig, lit] of [
      [48, false],
      [60, false],
      [61, true],
    ] as const) {
      const world = await selected(Faction.Bathyarch, { sig });
      try {
        assert.equal(marksIn(world, ink).length > 0, lit, `SIG ${sig}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('stands the Klaxon mark between the SIG it marks and the next cell', async () => {
    const world = await selected(Faction.Bathyarch, { sig: 72 });
    try {
      const sig = cellOf(world, 'SIG');
      const next = cellOf(world, 'DEPTH');
      assert.equal(sig.text, '72', 'the premise');
      // The mark's own strokes, not the card's bounds: the hull bar alone
      // spans most of the card and would pass any test of the whole.
      const marks = marksIn(world, accentOf(Faction.Bathyarch));
      assert.ok(marks.length > 0, 'the premise: a mark');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        const sigEnd = sig.x + sig.width;
        assert.ok(box.minX >= sigEnd, `the mark starts past SIG 72 (${box.minX} < ${sigEnd})`);
        assert.ok(box.maxX <= next.x, `the mark ends before DEPTH (${box.maxX} > ${next.x})`);
        assert.ok(onLineOf(box, sig), 'the mark shares the line it marks');
      }
    } finally {
      world.teardown();
    }
  });

  it("prints Silent Running's speed penalty in SPEED, and marks the Commune's alone", async () => {
    // docs/ui-ux.md §7: the live penalty as a number in the card's SPEED cell,
    // then its word, and the Commune's the same number with its mark between
    // the two. SIG 8 keeps the Klaxon out.
    const commune = await selected(Faction.Pelagia, { silentRunning: true, sig: 8 });
    try {
      const speed = cellOf(commune, 'SPEED');
      const word = glassOf(commune).cardSpeedWord;
      assert.equal(speed.text, '−20%', 'the Commune pays −20%');
      assert.ok(word.visible && word.text === 'silent', 'then the word');
      const marks = marksIn(commune, accentOf(Faction.Pelagia));
      assert.ok(marks.length > 0, 'the Commune penalty wears its mark');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        const end = speed.x + speed.width;
        assert.ok(box.minX >= end, `the mark stands past the penalty (${box.minX} < ${end})`);
        assert.ok(box.maxX <= word.x, `and before its word (${box.maxX} > ${word.x})`);
        assert.ok(onLineOf(box, speed), 'on the line it marks');
      }
    } finally {
      commune.teardown();
    }
    const consortium = await selected(Faction.Bathyarch, { silentRunning: true, sig: 8 });
    try {
      const speed = cellOf(consortium, 'SPEED');
      assert.equal(speed.text, '−45%', 'everybody else pays −45%');
      const word = glassOf(consortium).cardSpeedWord;
      assert.ok(word.visible && word.x >= speed.x + speed.width, 'its word after it');
      assert.equal(marksIn(consortium, accentOf(Faction.Bathyarch)).length, 0, 'unbent: no mark');
    } finally {
      consortium.teardown();
    }
    const loud = await selected(Faction.Pelagia, { silentRunning: false, sig: 30 });
    try {
      assert.equal(cellOf(loud, 'SPEED').text, '—', 'no penalty while not silent');
      assert.equal(glassOf(loud).cardSpeedWord.visible, false);
      assert.equal(marksIn(loud, accentOf(Faction.Pelagia)).length, 0);
    } finally {
      loud.teardown();
    }
  });

  it('prints no speed penalty for a hull with its engine off', async () => {
    const world = await selected(Faction.Pelagia, { silentRunning: true, engineOff: true, sig: 4 });
    try {
      const speed = cellOf(world, 'SPEED');
      assert.equal(speed.text, 'drive off', `an engine-off hull is not moving: ${speed.text}`);
      assert.equal(glassOf(world).cardSpeedWord.visible, false);
      assert.equal(marksIn(world, accentOf(Faction.Pelagia)).length, 0);
    } finally {
      world.teardown();
    }
  });

  /**
   * The canned match as `faction`, with `ids` clicked on the conn view the way
   * a player selects them, shift adding — the click is what opens the SQUAD
   * page the ENGAGE cell lives on, and a bare `selected.add` never does.
   */
  async function selecting(faction: Faction, ids: number[]): Promise<Booted> {
    const world = await boot();
    world.chart.setIdentity(0, faction);
    world.frame(2);
    ids.forEach((id, i) => {
      const unit = cannedSnapshot().units.find((u) => u.id === id)!;
      world.chart.focusOn(unit.x, unit.y);
      world.frame(2);
      const at = world.conn.projectPoint(unit.x, unit.y, unit.depth);
      assert.ok(at.visible, `the camera is looking at hull ${id}`);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
          shiftKey: i > 0,
        });
      }
      world.frame(1);
    });
    assert.deepEqual([...chartOf(world).selected].sort(), [...ids].sort(), 'the premise');
    world.frame(2);
    return world;
  }

  type Bar = {
    barButtons: Array<{
      label: string;
      price?: string;
      state?: string;
      warn?: string;
      x: number;
      w: number;
    }>;
    barGraphics: Graphics;
    barPriceTexts: Text[];
  };
  const barOf = (world: Booted) => world.chart as unknown as Bar;
  const engage = (world: Booted) => barOf(world).barButtons.find((b) => b.label === 'ENGAGE');

  it('prices ENGAGE in loudness: the loudest shot in the selection (§9)', async () => {
    for (const [ids, price] of [
      [[11], '+25 SIG'],
      [[12], '+15 SIG'],
      [[11, 12], '+25 SIG'],
      [[13], undefined],
    ] as const) {
      const world = await selecting(Faction.Bathyarch, [...ids]);
      try {
        assert.equal(engage(world)?.price, price, `selection ${ids.join(', ')}`);
        const shown = barOf(world)
          .barPriceTexts.filter((t) => t.visible)
          .map((t) => t.text)
          // CHARGE's line is where it sets a charge (#1754) and PING's how far
          // off a ping is heard: distances, not prices; SILENT's is its state,
          // a count where only some of the hulls are (#2573);
          // and §7's warning stands in a price's place while a hull the press
          // sends runs silent (#2182). The canned Light Scout, 12, does.
          .filter(
            (text) =>
              !/ m( SHELF| MID| ABYSS)?$/.test(text) &&
              !text.startsWith('ON') &&
              !/^\d+ of \d+ silent$/.test(text) &&
              text !== 'standard' &&
              text !== SILENT_WARN &&
              !/^(holds|\d+ of \d+ hold) fire$/.test(text)
          );
        const silent = ids.some(
          (id) => cannedSnapshot().units.find((u) => u.id === id)!.silentRunning === true
        );
        assert.deepEqual(
          shown,
          price === undefined || silent ? [] : [price],
          'only ENGAGE prints a price, and not over a silent hull that would hold its fire'
        );
      } finally {
        world.teardown();
      }
    }
  });

  it('counts the hulls that would hold their fire, while the rest would not (#2619)', async () => {
    // The canned Light Scout, 12, runs silent, and the Corvette, 11, does not.
    const mixed = await selecting(Faction.Bathyarch, [11, 12]);
    const alone = await selecting(Faction.Bathyarch, [12]);
    const hauler = await selecting(Faction.Bathyarch, [11, 13]);
    const withHauler = await selecting(Faction.Bathyarch, [11, 12, 13]);
    const hold = (world: Booted) => barOf(world).barButtons.find((b) => b.label === 'HOLD');
    try {
      assert.equal(engage(mixed)?.warn, '1 of 2 hold fire');
      assert.equal(engage(alone)?.warn, 'holds fire');
      // The Light Scout is holding as well, so its key is on and says both (#2627).
      assert.equal(hold(mixed)?.warn, '1 of 2 hold fire');
      assert.equal(hold(alone)?.state, 'ON — holds fire');
      assert.equal(hold(alone)?.warn, undefined);
      // One of the two holds and is silent, and the other would fire: lit, it promises nobody's fire.
      assert.equal(hold(mixed)?.state, 'ON — in place');
      // A silent Harvester, 13, has no gun to hold: it is counted neither among those that hold their
      // fire nor among those that would fire.
      const quiet = cannedSnapshot();
      quiet.units.find(({ id }) => id === 13)!.silentRunning = true;
      for (const [world, said] of [
        [hauler, undefined],
        [withHauler, '1 of 2 hold fire'],
      ] as const) {
        world.chart.applySnapshot(quiet);
        world.frame(2);
        for (const key of [engage(world), hold(world)]) assert.equal(key?.warn, said, key?.label);
      }
    } finally {
      for (const world of [mixed, alone, hauler, withHauler]) world.teardown();
    }
  });

  it("marks the Knights' +10 beside the price, inside its cell, and no one else's", async () => {
    const strokesIn = (world: Booted, color: number) =>
      barOf(world).barGraphics.context.instructions.filter(
        (instruction) =>
          instruction.action === 'stroke' &&
          (instruction.data.style as { color: number }).color === color
      );
    const knights = await selecting(Faction.Hadron, [11]);
    try {
      const cell = engage(knights)!;
      assert.equal(cell.price, '+10 SIG', 'the energy shot');
      const price = barOf(knights).barPriceTexts.find((t) => t.visible && t.text === '+10 SIG')!;
      const priceEnd = price.x + price.width;
      const marks = strokesIn(knights, accentOf(Faction.Hadron));
      assert.ok(marks.length > 0, "the Knights' price wears its mark");
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        assert.ok(box.minX >= priceEnd, `past the price (${box.minX} < ${priceEnd})`);
        assert.ok(box.maxX <= cell.x + cell.w, 'inside the cell');
      }
    } finally {
      knights.teardown();
    }
    const consortium = await selecting(Faction.Bathyarch, [11]);
    try {
      assert.equal(
        strokesIn(consortium, accentOf(Faction.Bathyarch)).length,
        0,
        'kinetic: no mark'
      );
    } finally {
      consortium.teardown();
    }
  });

  it('never lights the Klaxon on a loud hull with no gun', async () => {
    // The canned Harvester runs at SIG 62: over the line, and no gun to pay.
    const world = await boot();
    try {
      world.chart.setIdentity(0, Faction.Bathyarch);
      chartOf(world).selected.add(13);
      world.frame(2);
      const sig = cellOf(world, 'SIG');
      assert.equal(sig.text, '62', 'the premise: the card reads SIG 62');
      assert.equal(marksIn(world, accentOf(Faction.Bathyarch)).length, 0);
    } finally {
      world.teardown();
    }
  });

  it('lights the Klaxon on a loud turret, and never on a structure with no gun', async () => {
    const structureAt = async (kind: StructureKind): Promise<Booted> => {
      const world = await boot();
      world.chart.setIdentity(0, Faction.Bathyarch);
      const base = cannedSnapshot(301);
      world.chart.applySnapshot({
        ...base,
        structures: base.structures.map((s) => (s.id === 22 ? { ...s, kind, sig: 70 } : s)),
      });
      chartOf(world).selected.add(22);
      world.frame(2);
      return world;
    };
    const ink = accentOf(Faction.Bathyarch);
    for (const [kind, lit] of [
      [StructureKind.SentinelTurret, true],
      [StructureKind.Refinery, false],
    ] as const) {
      const world = await structureAt(kind);
      try {
        const sig = cellOf(world, 'SIG');
        assert.equal(sig.text, '70', 'the premise: the card reads SIG 70');
        assert.equal(marksIn(world, ink).length > 0, lit, `${kind} at SIG 70`);
      } finally {
        world.teardown();
      }
    }
  });

  it("marks the hull's depth on the SOUR line, never the Lid's depth in its words", async () => {
    // `SOUR — bleeding · dive below 150 m` names the Lid's depth, which is not
    // where the hull is: the mark stands beside DEPTH's `50 m` alone (§12.5).
    const world = await selected(Faction.Directorate, {
      depth: 50,
      sourS: LID.GRACE_S + 5,
      pressureRating: 3,
    });
    try {
      const { cardStateWords, cardStateGloss } = glassOf(world);
      assert.equal(cardStateWords.text, 'SOUR', 'the premise: the SOUR line');
      assert.ok(cardStateGloss.text.includes('150 m'), `the premise: ${cardStateGloss.text}`);
      const depth = cellOf(world, 'DEPTH');
      assert.equal(depth.text, '50 m');
      const marks = marksIn(world, accentOf(Faction.Directorate));
      assert.ok(marks.length > 0, 'the premise: a mark');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        assert.ok(box.minX >= depth.x + depth.width, 'past the depth it marks');
        assert.ok(onLineOf(box, depth), 'on its line');
        assert.ok(!onLineOf(box, cardStateWords), 'and nowhere on the state line');
      }
    } finally {
      world.teardown();
    }
  });

  it('marks a Directorate depth above 400 m, and not below it', async () => {
    const ink = accentOf(Faction.Directorate);
    for (const [depth, lit] of [
      [300, true],
      [1200, false],
    ] as const) {
      const world = await selected(Faction.Directorate, { depth, pressureRating: 3 });
      try {
        assert.equal(marksIn(world, ink).length > 0, lit, `${depth} m`);
      } finally {
        world.teardown();
      }
    }
  });

  it('marks the depth the hull is at, never the one it is ordered to', async () => {
    // Diving out of the shallows, DEPTH prints where the hull is and ORDERED
    // where it is going (§12.5), and the mark stands beside the first. Rising
    // into them, nothing is marked until the hull is there. A target of
    // 1,300 m carries `300 m` inside its own text, the case a search for the
    // token alone would mark.
    const diving = await selected(Faction.Directorate, {
      depth: 300,
      depthOrder: 1300,
      pressureRating: 3,
    });
    try {
      const depth = cellOf(diving, 'DEPTH');
      const ordered = cellOf(diving, 'ORDERED');
      assert.equal(depth.text, '300 m', 'the premise');
      assert.equal(ordered.text, '1,300 m', 'the premise');
      const marks = marksIn(diving, accentOf(Faction.Directorate));
      assert.ok(marks.length > 0, 'the depth the hull is at is marked');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        assert.ok(onLineOf(box, depth) && box.minX >= depth.x + depth.width, 'beside DEPTH');
        assert.ok(!onLineOf(box, ordered), 'and not on the order');
      }
    } finally {
      diving.teardown();
    }
    const rising = await selected(Faction.Directorate, {
      depth: 1300,
      depthOrder: 300,
      pressureRating: 3,
    });
    try {
      assert.equal(cellOf(rising, 'ORDERED').text, '300 m', 'the premise');
      assert.equal(marksIn(rising, accentOf(Faction.Directorate)).length, 0);
    } finally {
      rising.teardown();
    }
  });

  it("marks only the player's own navy's doctrine", async () => {
    // A Consortium hull in the shallows is not poisoned by them, so it wears
    // no Directorate mark, nor a Consortium one at a quiet SIG.
    const world = await selected(Faction.Bathyarch, { depth: 300, sig: 20 });
    try {
      assert.equal(marksIn(world, accentOf(Faction.Directorate)).length, 0);
      assert.equal(marksIn(world, accentOf(Faction.Bathyarch)).length, 0);
    } finally {
      world.teardown();
    }
  });
});

describe('the selection card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Chart = {
    selected: Set<number>;
    controlGroups: Map<number, number[]>;
    pendingOrders: Map<number, Array<{ kind: string; x: number; y: number; queued: boolean }>>;
    consoleBlocks(): { selection?: { x: number; w: number } };
    kit: { titleAt: { x: number } };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  /** The card's right margin: what stands in it stands on the field, not the rim. */
  const marginOf = (world: Booted): number => {
    const slot = chartOf(world).consoleBlocks().selection!;
    return slot.x + slot.w - chartOf(world).kit.titleAt.x;
  };

  /** The canned match as `faction`, the Knights unless named, `ids` selected, `patch` on each. */
  async function card(
    ids: number[],
    patch: (unit: OwnUnit) => OwnUnit = (unit) => unit,
    extra: OwnUnit[] = [],
    faction = Faction.Hadron
  ): Promise<Booted> {
    const world = await boot();
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({ ...base, units: [...base.units, ...extra].map(patch) });
    for (const id of ids) chartOf(world).selected.add(id);
    world.frame(2);
    return world;
  }
  const corvette = (): OwnUnit => cannedSnapshot().units.find((unit) => unit.id === 11)!;

  it('counts one class as a number of it, sums HULL and reads the loudest SIG', async () => {
    // The frames' `2 × CORVETTE` over `742 / 840`: two Corvettes summed.
    const second: OwnUnit = { ...corvette(), id: 61, hp: 300, sig: 55, depth: 600 };
    const world = await card([11, 61], (unit) => unit, [second]);
    try {
      const first = corvette();
      const className = UNIT_STATS[UnitKind.Corvette].name.toUpperCase();
      assert.equal(glassOf(world).cardName.text, `2 × ${className}`);
      const sum = (n: number) => n.toLocaleString('en-US');
      assert.equal(
        cellOf(world, 'HULL').text,
        `${sum(first.hp + second.hp)} / ${sum(first.maxHp + second.maxHp)}`
      );
      assert.equal(cellOf(world, 'SIG').text, '55', 'the loudest of the two');
      assert.equal(cellOf(world, 'DEPTH').text, '1,200 m', "the rest is the first's");
    } finally {
      world.teardown();
    }
    const mixed = await card([11, 12]);
    try {
      assert.ok(!glassOf(mixed).cardName.text.includes('×'), 'two classes are not a count');
    } finally {
      mixed.teardown();
    }
  });

  it('stands each value nearer its own label than the next row’s, every line on the field', async () => {
    // docs/ui-ux.md §2, §12.5: a block 24 px lower than the frames' holds the same lines.
    for (const faction of [
      Faction.Bathyarch,
      Faction.Pelagia,
      Faction.Directorate,
      Faction.Hadron,
    ]) {
      const world = await card([11], undefined, [], faction);
      try {
        const chart = world.chart as unknown as {
          consoleBlocks(): { y: number; h: number };
          kit: { inset: number; headH: number };
        };
        const { y, h } = chart.consoleBlocks();
        const { cardName, cardLabels, cardValues, cardStateWords } = glassOf(world);
        const lines = [
          cardName,
          cardLabels[0]!,
          cardValues[0]!,
          cardLabels[3]!,
          cardValues[3]!,
          cardStateWords,
        ].map(emBox);
        const [name, hull, sum, speed, cost, state] = lines as [(typeof lines)[0], ...typeof lines];
        assert.ok(name!.top >= y + chart.kit.headH - ROUNDING, `${faction}: the name on the rule`);
        lines.slice(1).forEach((line, i) => {
          assert.ok(line.top >= lines[i]!.foot - ROUNDING, `${faction}: line ${i + 1} on the last`);
        });
        assert.ok(speed!.top - sum!.foot > sum!.top - hull!.foot, `${faction}: HULL's own value`);
        assert.ok(state!.top - cost!.foot > cost!.top - speed!.foot, `${faction}: SPEED's`);
        assert.ok(state!.foot <= y + h - chart.kit.inset, `${faction}: the state on the rim`);
      } finally {
        world.teardown();
      }
    }
  });

  it('stands the chips between the rule and the hull bar', async () => {
    for (const faction of [
      Faction.Bathyarch,
      Faction.Pelagia,
      Faction.Directorate,
      Faction.Hadron,
    ]) {
      const world = await card([11], undefined, [], faction);
      try {
        const chart = world.chart as unknown as {
          infoGraphics: Graphics;
          consoleBlocks(): { y: number };
          kit: { headH: number };
        };
        // The boxes filled on the card, by their height: a chip's well, and the bar's.
        const filled = (high: number): number[][] =>
          chart.infoGraphics.context.instructions
            .filter((instruction) => instruction.action === 'fill')
            .flatMap(
              (instruction) =>
                (instruction.data as { path?: GraphicsPath }).path?.instructions ?? []
            )
            .filter((step) => (step.action as string) === 'roundRect')
            .map((step) => step.data as number[])
            .filter(([, , , h]) => h === high);
        const chips = filled(19);
        const [bar] = filled(8);
        assert.equal(chips.length, 2, 'the premise: a rating and its torpedoes');
        for (const [, y, , h] of chips) {
          assert.ok(y! > chart.consoleBlocks().y + chart.kit.headH, `${faction}: on the rule`);
          assert.ok(y! + h! < bar![1]!, `${faction}: on the hull bar`);
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('fits a sum of four or five digits in HULL, clear of SIG', async () => {
    // Decision 1's sums make a big number the common case: three Corvettes
    // are four digits a side, a fleet five, which reads in thousands.
    const fleet = (n: number, maxHp: number): OwnUnit[] =>
      Array.from({ length: n }, (_, i) => ({ ...corvette(), id: 70 + i, hp: maxHp, maxHp }));
    for (const [extra, words] of [
      [
        fleet(2, 420),
        (hp: number, max: number) =>
          `${hp.toLocaleString('en-US')} / ${max.toLocaleString('en-US')}`,
      ],
      [
        fleet(30, 420),
        (hp: number, max: number) => `${(hp / 1000).toFixed(1)}k / ${(max / 1000).toFixed(1)}k`,
      ],
    ] as const) {
      const ids = [11, ...extra.map((unit) => unit.id)];
      const world = await card(ids, (unit) => unit, [...extra]);
      try {
        const first = corvette();
        const hp = first.hp + extra.reduce((sum, unit) => sum + unit.hp, 0);
        const max = first.maxHp + extra.reduce((sum, unit) => sum + unit.maxHp, 0);
        const value = cellOf(world, 'HULL');
        assert.equal(value.text, words(hp, max));
        assert.ok(Number(value.style.fontSize) >= 12, 'set no smaller than 12 px');
        const sig = cellOf(world, 'SIG');
        assert.ok(
          value.x + value.width <= sig.x - 8,
          `${value.text} runs into SIG (${value.x + value.width} > ${sig.x - 8})`
        );
      } finally {
        world.teardown();
      }
    }
  });

  it('cuts the class before a mission name, and never the count, the same in every navy', async () => {
    // §9's own example beside two chips: `THE FIRST · CORVETTE +2` is wider
    // than the room at 14 px, and HULL's sum reads as one hull's without the
    // count. The words are fitted to the narrowest navy's room, so the four
    // read one name where their rooms differ by their rims. The second case
    // is the one that tells: beside the rating alone, the four rooms straddle
    // a letter at 14 px, so fitting each navy to its own room would cut the
    // Directorate's and the Knights' a letter later than the others'.
    const escorts = [62, 63].map((id) => ({ ...corvette(), id }));
    for (const [callsign, torpedoes] of [
      ['The First', corvette().torpedoes],
      ['The Patient Listener', undefined],
    ] as const) {
      const first = (unit: OwnUnit): OwnUnit =>
        unit.id === 11 ? { ...unit, callsign, torpedoes } : unit;
      const names = new Set<string>();
      for (const faction of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        const world = await card([11, 62, 63], first, escorts, faction);
        try {
          const { cardName, cardPr, cardTorp } = glassOf(world);
          assert.equal(cardTorp.visible, torpedoes !== undefined, 'TORP as the case has it');
          assert.ok(
            cardName.text.startsWith(`${callsign.toUpperCase()} · `),
            `the name keeps its place: ${cardName.text}`
          );
          assert.ok(cardName.text.includes('…'), `cut short: ${cardName.text}`);
          assert.ok(cardName.text.endsWith(' +2'), `and the count: ${cardName.text}`);
          assert.ok(Number(cardName.style.fontSize) >= 14, 'set no smaller than 14 px');
          const chipsLeft = Math.min(cardPr.x, cardTorp.visible ? cardTorp.x : Infinity) - 8;
          assert.ok(cardName.x + cardName.width <= chipsLeft, 'clear of the chips');
          names.add(cardName.text);
        } finally {
          world.teardown();
        }
      }
      assert.equal(names.size, 1, `one name in every navy: ${[...names].join(' | ')}`);
    }
  });

  it("cuts a mission's name too long even so, keeping its count", async () => {
    const escort = { ...corvette(), id: 62 };
    const world = await card(
      [11, 62],
      (unit) => (unit.id === 11 ? { ...unit, callsign: 'The Long Patient Listener' } : unit),
      [escort]
    );
    try {
      const { cardName, cardPr, cardTorp } = glassOf(world);
      assert.equal(Number(cardName.style.fontSize), 14, 'set at the floor');
      assert.match(
        cardName.text,
        /^THE LONG.*… \+1$/,
        `the class gone, the name cut: ${cardName.text}`
      );
      const chipsLeft = Math.min(cardPr.x, cardTorp.x) - 8;
      assert.ok(cardName.x + cardName.width <= chipsLeft, 'and clear of the chips');
    } finally {
      world.teardown();
    }
  });

  it('says GROUP n while the selection is the whole of a control group, the lowest', async () => {
    const world = await card([11]);
    try {
      const { cardGroup } = glassOf(world);
      assert.equal(cardGroup.visible, false, 'no group, no word');
      chartOf(world).controlGroups.set(4, [11]);
      chartOf(world).controlGroups.set(2, [11]);
      world.frame(1);
      assert.ok(cardGroup.visible && cardGroup.text === 'GROUP 2', `the lowest: ${cardGroup.text}`);
      assert.ok(cardGroup.x + cardGroup.width <= marginOf(world), 'inside its margin');
      chartOf(world).selected.add(12);
      world.frame(1);
      assert.equal(cardGroup.visible, false, 'a group and one more is not the group');
      // A group is its living members, as its key on the fleet card counts it.
      chartOf(world).controlGroups.set(1, [11, 12, 14]);
      const base = cannedSnapshot(400);
      world.chart.applySnapshot({ ...base, units: base.units.filter((unit) => unit.id !== 14) });
      world.frame(1);
      assert.equal(cardGroup.visible, true, 'the group still, less its dead');
      assert.match(cardGroup.text, /^GROUP 1$/);
    } finally {
      world.teardown();
    }
  });

  it('reads the plan in QUEUE, two legs and a count, and a yard’s line by short name', async () => {
    const legs = (kinds: Array<'move' | 'attackMove' | 'attack' | 'harvest'>) =>
      kinds.map((kind, i) => ({ kind, x: 1000 + i * 100, y: 1000 }));
    for (const [engaging, queued, words] of [
      [false, [], '—'],
      [false, ['move'], 'move'],
      [false, ['move', 'harvest', 'attack', 'move'], 'move → field +2'],
      [true, ['attack'], 'engage → attack'],
      // 18 characters: past the budget every navy shares, one leg and a count.
      [true, ['attack', 'move'], 'engage +2'],
    ] as const) {
      const world = await card([11], (unit) => {
        if (unit.id !== 11) return unit;
        const next: OwnUnit = { ...unit, queuedOrders: legs([...queued]) };
        if (engaging) next.engaging = { x: 3000, y: 3000 };
        else delete next.engaging;
        return next;
      });
      try {
        const queue = cellOf(world, 'QUEUE');
        assert.equal(queue.text, words);
        assert.ok(queue.x + queue.width <= marginOf(world), `${words} runs past its margin`);
      } finally {
        world.teardown();
      }
    }
    // The plan the chart draws includes an order given and not yet echoed.
    const given = await card([11], (unit) => {
      if (unit.id !== 11) return unit;
      const next: OwnUnit = { ...unit, queuedOrders: legs(['move']) };
      delete next.engaging;
      return next;
    });
    try {
      chartOf(given).pendingOrders.set(11, [{ kind: 'harvest', x: 900, y: 900, queued: true }]);
      given.frame(1);
      assert.equal(cellOf(given, 'QUEUE').text, 'move → field', 'the queued order after the plan');
      chartOf(given).pendingOrders.set(11, [{ kind: 'attack', x: 900, y: 900, queued: false }]);
      given.frame(1);
      assert.equal(cellOf(given, 'QUEUE').text, 'attack', 'an unqueued one in its place');
    } finally {
      given.teardown();
    }
    // The Bastion builds a Corvette, then a Light Scout.
    const yard = await card([21]);
    try {
      assert.equal(
        cellOf(yard, 'QUEUE').text,
        `${UNIT_SHORT[UnitKind.Corvette]} → ${UNIT_SHORT[UnitKind.LightScout]}`
      );
      // A structure has no speed, order or rating (§12.5).
      assert.equal(cellOf(yard, 'SPEED').text, '—');
      assert.equal(cellOf(yard, 'ORDERED').text, '—');
      assert.equal(glassOf(yard).cardPr.visible, false, 'no chips');
      assert.equal(glassOf(yard).cardTorp.visible, false, 'no chips');
      assert.equal(glassOf(yard).cardStateWords.text, 'PRODUCING');
      assert.equal(glassOf(yard).cardStateGloss.text, ' — 2 queued');
    } finally {
      yard.teardown();
    }
  });

  it('says the first true state, a dive in threat with its clock', async () => {
    const at = (depth: number, depthOrder?: number) =>
      card([11], (unit) => (unit.id === 11 ? { ...unit, depth, depthOrder } : unit));
    const diving = await at(600, 1200);
    try {
      const { cardStateWords, cardStateGloss } = glassOf(diving);
      assert.equal(cardStateWords.text, 'DIVING');
      assert.equal(cardStateWords.style.fill, UI.threat, 'a dive is loud');
      assert.match(cardStateGloss.text, /^ — to 1,200 m · \d+ s · loud$/);
      assert.equal(cellOf(diving, 'ORDERED').text, '1,200 m');
      assert.ok(cardStateWords.y > cellOf(diving, 'QUEUE').y, 'under the cells');
    } finally {
      diving.teardown();
    }
    const rising = await at(1200, 600);
    try {
      const { cardStateWords, cardStateGloss } = glassOf(rising);
      assert.equal(cardStateWords.text, 'RISING');
      assert.equal(cardStateWords.style.fill, CHROME.tells);
      assert.match(cardStateGloss.text, /^ — to 600 m · \d+ s$/);
    } finally {
      rising.teardown();
    }
    // §8: the grace counts down in amber, and bleeding is threat.
    for (const [sourS, fill, gloss] of [
      [LID.GRACE_S - 12, UI.sigMid, ' — 12 s of grace'],
      [LID.GRACE_S + 5, UI.threat, ` — bleeding · dive below ${LID.DEPTH_M} m`],
    ] as const) {
      const sour = await card([11], (unit) =>
        unit.id === 11 ? { ...unit, depth: 60, sourS, pressureRating: 3 } : unit
      );
      try {
        const { cardStateWords, cardStateGloss } = glassOf(sour);
        assert.equal(cardStateWords.text, 'SOUR');
        assert.equal(cardStateWords.style.fill, fill, `SOUR at ${sourS} s`);
        assert.equal(cardStateGloss.text, gloss);
      } finally {
        sour.teardown();
      }
    }
    const level = await at(1200);
    try {
      assert.equal(glassOf(level).cardStateWords.text, 'SYSTEMS LIVE');
      assert.equal(cellOf(level, 'ORDERED').text, '—');
    } finally {
      level.teardown();
    }
  });

  it('tags DEPTH with DUCT or UNDER after a dot, as the depth readout says it', async () => {
    for (const [depth, tag] of [
      [600, null],
      [1200, '· DUCT'],
      [2000, '· UNDER'],
    ] as const) {
      const world = await card([11], (unit) => (unit.id === 11 ? { ...unit, depth } : unit));
      try {
        const value = cellOf(world, 'DEPTH');
        const { cardDepthTag } = glassOf(world);
        if (tag === null) {
          assert.equal(cardDepthTag.visible, false, `${depth} m is over the layer`);
          continue;
        }
        assert.ok(cardDepthTag.visible && cardDepthTag.text === tag, `${depth} m: ${tag}`);
        assert.equal(cardDepthTag.style.fill, CHROME.tells);
        assert.ok(cardDepthTag.x >= value.x + value.width, 'after the depth');
        assert.ok(cardDepthTag.x + cardDepthTag.width <= marginOf(world), 'inside its margin');
        assert.equal(cardDepthTag.y, value.y, 'on its line');
      } finally {
        world.teardown();
      }
    }
  });
});

describe('the fleet card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Button = {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    enabled: boolean;
    hover?: string;
    refusal?: string;
  };
  type Chart = {
    selected: Set<number>;
    controlGroups: Map<number, number[]>;
    fleetTexts: Text[];
    fleetButtons: Button[];
    hintEntry(): { text: string };
    pressBarButton(x: number, y: number): boolean;
    consoleBlocks(): {
      y: number;
      h: number;
      selection?: { x: number; w: number };
      fleet?: { x: number; w: number };
    };
    kit: { titleAt: { x: number; y: number } };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const words = (world: Booted): string[] =>
    chartOf(world)
      .fleetTexts.filter((text) => text.visible)
      .map((text) => text.text);
  const button = (world: Booted, label: string): Button => {
    const found = chartOf(world).fleetButtons.find((each) => each.label === label);
    assert.ok(found !== undefined, `a ${label} control on the card`);
    return found;
  };
  /** A press at the middle of `label`'s control, through the console's own hit test. */
  const press = (world: Booted, label: string): void => {
    const at = button(world, label);
    assert.ok(
      chartOf(world).pressBarButton(at.x + at.w / 2, at.y + at.h / 2),
      'the press is the card’s'
    );
    world.frame(1);
  };
  const ids = (world: Booted): number[] => [...chartOf(world).selected].sort((a, b) => a - b);

  /** The canned match as `faction` at 1,920 px, `ids` selected, `patch` on each hull. */
  async function fleet(
    selected: number[],
    patch: (unit: OwnUnit) => OwnUnit = (unit) => unit,
    extra: OwnUnit[] = [],
    faction = Faction.Bathyarch,
    width = 1920
  ): Promise<Booted> {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({ ...base, units: [...base.units, ...extra].map(patch) });
    for (const id of selected) chartOf(world).selected.add(id);
    world.frame(2);
    return world;
  }
  const harvester = (): OwnUnit => cannedSnapshot().units.find((unit) => unit.id === 13)!;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];

  it('stands at 258 units on a 1,440 px window, every control 36 units tall and 44 wide', async () => {
    const waiting = (unit: OwnUnit): OwnUnit =>
      unit.id === 13 ? { ...unit, idle: HarvestIdleReason.MinedOut } : unit;
    for (const faction of NAVIES) {
      const world = await fleet([11, 12], waiting, [], faction, 1440);
      try {
        const blocks = chartOf(world).consoleBlocks();
        const slot = blocks.fleet;
        assert.ok(slot !== undefined, 'the fleet block stands at 1,440 px');
        assert.equal(slot.w, 258);
        const controls = chartOf(world).fleetButtons;
        // Two hull chips, five keys and the idle row.
        assert.equal(controls.length, 8);
        // No rule stands under this title, where SELECTION's does (§12.5).
        const { hudGraphics, kit } = world.chart as unknown as {
          hudGraphics: Graphics;
          kit: { headH: number };
        };
        const rules = hudGraphics.context.instructions.flatMap((instruction) =>
          instruction.action !== 'fill'
            ? []
            : ((instruction.data as { path?: GraphicsPath }).path?.instructions ?? [])
                .filter((step) => step.action === 'rect')
                .map((step) => step.data as number[])
                .filter(([, y, , high]) => y === blocks.y + kit.headH && high === 1)
        );
        const under = (block: { x: number; w: number }) =>
          rules.filter(([x]) => x! >= block.x && x! < block.x + block.w).length;
        assert.ok(under(blocks.selection!) > 0, 'the premise: SELECTION has its rule');
        assert.equal(under(slot), 0, 'FLEET has none');
        for (const control of controls) {
          assert.equal(control.h, 36, `${control.label} is a console row (§11)`);
          assert.ok(control.w >= 44, `${control.label} keeps §11's 44 across`);
          assert.ok(control.hover, `${control.label} says what a press does`);
          assert.ok(control.x >= slot.x + 11 - 1e-6, `${control.label} inside the left margin`);
          assert.ok(
            control.x + control.w <= slot.x + slot.w - 11 + 1e-6,
            `${control.label} inside the right margin`
          );
          assert.ok(
            control.y + control.h <= blocks.y + blocks.h,
            `${control.label} inside the block`
          );
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('holds each control’s lines inside it, one clear of the next', async () => {
    for (const faction of NAVIES) {
      const world = await fleet(
        [11, 12],
        (unit) => ({ ...unit, silentRunning: true }),
        [],
        faction
      );
      try {
        chartOf(world).controlGroups.set(1, [11, 12]);
        world.frame(1);
        const lines = chartOf(world).fleetTexts.filter((text) => text.visible);
        for (const control of chartOf(world).fleetButtons) {
          const inside = lines
            .filter((text) => text.x >= control.x && text.x < control.x + control.w)
            .map((text) => ({ text, ...emBox(text) }))
            .filter(({ top, foot }) => foot > control.y && top < control.y + control.h);
          assert.ok(inside.length > 0, `${control.label}: the premise, it says something`);
          for (const { text, top, foot } of inside) {
            const at = `${faction}, ${control.label}: ${text.text}`;
            assert.ok(top >= control.y + 2 && foot <= control.y + control.h - 2, `${at} inside`);
          }
        }
        // A group's digit over its count.
        const [digit, count] = ['1', '×2'].map((says) =>
          emBox(lines.find((text) => text.text === says)!)
        );
        assert.ok(count!.top >= digit!.foot - ROUNDING, `${faction}: the count on its digit`);
      } finally {
        world.teardown();
      }
    }
  });

  it('takes its controls with it when the window drops the block', async () => {
    const world = await fleet([11]);
    try {
      chartOf(world).controlGroups.set(1, [12]);
      world.frame(1);
      const key = button(world, '1');
      world.app.resize(1438, 1080);
      world.frame(1);
      assert.equal(chartOf(world).consoleBlocks().fleet, undefined);
      assert.deepEqual(chartOf(world).fleetButtons, []);
      chartOf(world).pressBarButton(key.x + key.w / 2, key.y + key.h / 2);
      assert.deepEqual(ids(world), [11], 'bare glass recalls nothing');
    } finally {
      world.teardown();
    }
  });

  it('counts own hulls and structures in the title row, and only after the first snapshot', async () => {
    const world = await boot({ width: 1920 });
    try {
      // Back to a room that has heard nothing, as a rematch or a resumed match is.
      world.chart.resetForNewMatch();
      world.frame(2);
      assert.ok(
        !words(world).some((line) => / HULLS? · /.test(line)),
        'no census before the room has said'
      );
      assert.ok(!words(world).some((line) => line.startsWith('IDLE')), 'nor the idle row’s words');
      assert.deepEqual(
        words(world).filter((line) => /^\d$/.test(line)),
        ['1', '2', '3', '4', '5'],
        'the keys stand from the start'
      );
      const snapshot = cannedSnapshot(301);
      world.chart.applySnapshot(snapshot);
      world.frame(2);
      const census = chartOf(world).fleetTexts.find((text) => / HULLS? · /.test(text.text));
      assert.ok(census?.visible);
      const structures = snapshot.structures.length;
      assert.equal(
        census.text,
        `${snapshot.units.length} HULLS · ${structures} STRUCTURE${structures === 1 ? '' : 'S'}`
      );
      const slot = chartOf(world).consoleBlocks().fleet!;
      const right = slot.x + slot.w - chartOf(world).kit.titleAt.x;
      assert.ok(census.x + census.width <= right + 0.5, 'at the title’s right, in its margin');
    } finally {
      world.teardown();
    }
  });

  it('shows the lead and the next, or the lead and the rest counted', async () => {
    const short = (id: number) => UNIT_SHORT[cannedSnapshot().units.find((u) => u.id === id)!.kind];
    const none = await fleet([]);
    try {
      assert.ok(words(none).includes('NO HULL SELECTED'));
      assert.ok(!chartOf(none).fleetButtons.some((each) => each.y < button(none, '1').y));
    } finally {
      none.teardown();
    }
    const one = await fleet([11]);
    try {
      assert.ok(words(one).includes(short(11)));
      assert.ok(!words(one).includes('S'), 'the Corvette runs loud');
    } finally {
      one.teardown();
    }
    // The Light Scout runs silent in the canned match.
    const two = await fleet([11, 12]);
    try {
      assert.ok(words(two).includes(short(11)) && words(two).includes(short(12)));
      assert.deepEqual(
        words(two).filter((line) => line === 'S'),
        ['S'],
        'the silent one wears its S'
      );
      press(two, short(12));
      assert.deepEqual(ids(two), [12], 'a press selects that hull alone');
    } finally {
      two.teardown();
    }
    const three = await fleet([11, 12, 14]);
    try {
      assert.ok(words(three).includes('+2'), 'the rest counted');
      assert.ok(!words(three).includes('S'), 'not every one of the rest runs silent');
      assert.ok(
        !chartOf(three).fleetButtons.some((each) => each.label === short(12)),
        'the rest’s chip is a well'
      );
    } finally {
      three.teardown();
    }
    const quiet = await fleet([11, 12, 14], (unit) =>
      unit.id === 14 ? { ...unit, silentRunning: true } : unit
    );
    try {
      assert.ok(words(quiet).includes('S'), 'every one of the rest runs silent');
    } finally {
      quiet.teardown();
    }
  });

  it('fills a chip’s bar to the hull’s share, in threat ink under half of it', async () => {
    // The rounded boxes filled on the HUD, by where they stand and their ink.
    const fills = (world: Booted) =>
      (
        world.chart as unknown as { hudGraphics: Graphics }
      ).hudGraphics.context.instructions.flatMap((instruction) => {
        if (instruction.action !== 'fill') return [];
        const { style, path } = instruction.data as {
          style: { color: number; alpha: number };
          path?: GraphicsPath;
        };
        return (path?.instructions ?? [])
          .filter((step) => (step.action as string) === 'roundRect')
          .map((step) => {
            const [x, y, w, h] = step.data as number[];
            return { x: x!, y: y!, w: w!, h: h!, color: style.color, alpha: style.alpha };
          });
      });
    const patch = (unit: OwnUnit): OwnUnit =>
      unit.id === 11
        ? { ...unit, hp: unit.maxHp * 0.49 }
        : unit.id === 12
          ? { ...unit, hp: unit.maxHp * 0.5 }
          : unit;
    const world = await fleet([11, 12], patch);
    try {
      const short = (id: number) =>
        UNIT_SHORT[cannedSnapshot().units.find((u) => u.id === id)!.kind];
      for (const [id, share, ink] of [
        [11, 0.49, UI.threat],
        [12, 0.5, UI.friendly],
      ] as const) {
        const chip = button(world, short(id));
        const bars = fills(world).filter(
          (box) => box.h === 6 && box.x > chip.x && box.x + box.w < chip.x + chip.w
        );
        const [well, fill] = bars;
        assert.equal(bars.length, 2, 'a well and the share in it');
        assert.equal(fill!.color, ink, `hull ${id} at ${share}`);
        assert.ok(Math.abs(fill!.w / well!.w - share) < 1e-6);
      }
    } finally {
      world.teardown();
    }
    // A chip that is no control is drawn as an empty key is, not as a live one.
    // The rest's bar is their hull together, so one hurt among them shows.
    const hurt = (unit: OwnUnit): OwnUnit =>
      unit.id === 14 ? { ...unit, hp: unit.maxHp * 0.25 } : unit;
    const three = await fleet([11, 12, 14], hurt);
    try {
      const rest = cannedSnapshot()
        .units.map(hurt)
        .filter((unit) => unit.id === 12 || unit.id === 14);
      const sum = (of: (unit: OwnUnit) => number) => rest.reduce((all, unit) => all + of(unit), 0);
      const share = sum((unit) => unit.hp) / sum((unit) => unit.maxHp);
      const card = (three.chart as unknown as Chart).consoleBlocks().fleet!;
      const bars = fills(three).filter(
        (box) => box.h === 6 && box.x > card.x && box.x < card.x + card.w
      );
      assert.equal(bars.length, 4, 'two wells and two shares');
      assert.ok(Math.abs(bars[3]!.w / bars[2]!.w - share) < 1e-6, 'the rest summed');
      const face = (x: number, y: number) =>
        fills(three).find((box) => Math.abs(box.x - x) < 0.5 && box.y === y && box.h === 36)!.alpha;
      const lead = button(three, UNIT_SHORT[UnitKind.Corvette]);
      const empty = button(three, '3');
      assert.equal(face(lead.x + lead.w + 6, lead.y), face(empty.x, empty.y));
      assert.notEqual(face(lead.x, lead.y), face(empty.x, empty.y));
    } finally {
      three.teardown();
    }
  });

  it('recalls a group by its key, and says how to fill an empty one', async () => {
    const world = await fleet([]);
    try {
      chartOf(world).controlGroups.set(1, [11, 12]);
      world.frame(1);
      assert.ok(words(world).includes('×2'));
      assert.equal(button(world, '1').enabled, true);
      press(world, '1');
      assert.deepEqual(ids(world), [11, 12], 'the key recalls group 1');
      const empty = button(world, '3');
      assert.equal(empty.enabled, false);
      press(world, '3');
      assert.deepEqual(ids(world), [11, 12], 'an empty key recalls nothing');
      assert.match(chartOf(world).hintEntry().text, /Group 3 is empty: Ctrl and 3/);
    } finally {
      world.teardown();
    }
  });

  it('centres on a group on a second quick press, and not on a first', async () => {
    const world = await fleet([]);
    const centred = mock.method(world.conn, 'focusWorld');
    try {
      chartOf(world).controlGroups.set(1, [11, 12]);
      world.frame(1);
      press(world, '1');
      assert.equal(centred.mock.callCount(), 0, 'one press moves no camera');
      press(world, '1');
      const at = (id: number) => cannedSnapshot().units.find((unit) => unit.id === id)!;
      assert.deepEqual(
        centred.mock.calls.map((call) => call.arguments.slice(0, 2)),
        [[(at(11).x + at(12).x) / 2, (at(11).y + at(12).y) / 2]],
        'the second goes to the group'
      );
    } finally {
      centred.mock.restore();
      world.teardown();
    }
  });

  it('counts a group’s living members, and empties the key with the last of them', async () => {
    // The group forgets its dead only on a recall, so the key asks for itself:
    // a key live over a sunk group would take a press and answer nothing (§7).
    const world = await fleet([]);
    try {
      chartOf(world).controlGroups.set(1, [11, 12]);
      world.frame(1);
      const without = (...sunk: number[]) => {
        const base = cannedSnapshot(400 + sunk.length);
        world.chart.applySnapshot({
          ...base,
          units: base.units.filter((unit) => !sunk.includes(unit.id)),
        });
        world.frame(1);
      };
      without(12);
      assert.ok(words(world).includes('×1'), words(world).join('|'));
      assert.match(
        button(world, '1').hover!,
        /^Group 1: press to select the one in it, twice to go to it$/
      );
      without(11, 12);
      assert.ok(!words(world).some((line) => line.startsWith('×')), words(world).join('|'));
      assert.equal(button(world, '1').enabled, false, 'nobody left to recall');
      press(world, '1');
      assert.match(chartOf(world).hintEntry().text, /Group 1 is empty/);
      // A hull in a hold is in its group still, and counts on its key (#1337).
      const base = cannedSnapshot(410);
      world.chart.applySnapshot({
        ...base,
        units: base.units.map((unit) => (unit.id === 11 ? { ...unit, aboard: 14 } : unit)),
      });
      world.frame(1);
      assert.ok(words(world).includes('×2'), words(world).join('|'));
    } finally {
      world.teardown();
    }
  });

  it('lights the idle row while a Harvester waits, and goes to each in turn', async () => {
    const second: OwnUnit = { ...harvester(), id: 15 };
    const waiting = (unit: OwnUnit): OwnUnit =>
      unit.kind === UnitKind.Harvester ? { ...unit, idle: HarvestIdleReason.MinedOut } : unit;
    const world = await fleet([11], waiting, [second]);
    try {
      assert.ok(words(world).includes('IDLE — 2 WAITING'));
      // Lit words are the waiting row's alone, and go out with it (rule 2).
      const lit = (of: Booted) =>
        chartOf(of)
          .fleetTexts.filter((text) => text.visible && text.style.dropShadow)
          .map((text) => text.text);
      assert.deepEqual(lit(world), ['IDLE — 2 WAITING']);
      world.chart.applySnapshot(cannedSnapshot(302));
      world.frame(1);
      assert.deepEqual(lit(world), []);
      const again = cannedSnapshot(303);
      world.chart.applySnapshot({ ...again, units: [...again.units, second].map(waiting) });
      world.frame(1);
      press(world, 'IDLE');
      assert.deepEqual(ids(world), [13]);
      press(world, 'IDLE');
      assert.deepEqual(ids(world), [15], 'the next one');
      press(world, 'IDLE');
      assert.deepEqual(ids(world), [13], 'round them all in turn');
    } finally {
      world.teardown();
    }
    // Three waiting at three places; the second goes back to work after its turn.
    const third: OwnUnit = { ...harvester(), id: 16, x: harvester().x + 900 };
    const many = await fleet([], waiting, [second, third]);
    const centred = mock.method(many.conn, 'focusWorld');
    try {
      press(many, 'IDLE');
      press(many, 'IDLE');
      assert.deepEqual(ids(many), [15]);
      const base = cannedSnapshot(500);
      many.chart.applySnapshot({
        ...base,
        units: [...[...base.units, third].map(waiting), second],
      });
      many.frame(1);
      press(many, 'IDLE');
      assert.deepEqual(ids(many), [16], 'on to the next, not back to the first');
      assert.deepEqual(
        centred.mock.calls.at(-1)!.arguments.slice(0, 2),
        [third.x, third.y],
        'and the camera goes with it'
      );
      assert.equal(centred.mock.callCount(), 3, 'at every press');
    } finally {
      centred.mock.restore();
      many.teardown();
    }
    const calm = await fleet([11]);
    try {
      assert.ok(words(calm).includes('IDLE — NONE'));
      assert.ok(!chartOf(calm).fleetButtons.some((each) => each.label === 'IDLE'), 'a well');
    } finally {
      calm.teardown();
    }
  });

  it('reads the same words in every navy, at the same sizes', async () => {
    const waiting = (unit: OwnUnit): OwnUnit =>
      unit.id === 13 ? { ...unit, idle: HarvestIdleReason.NoDepot } : unit;
    const seen = new Set<string>();
    const sizes = new Set<string>();
    for (const faction of NAVIES) {
      const world = await fleet([11, 12, 14], waiting, [], faction);
      try {
        seen.add(words(world).join('|'));
        sizes.add(
          chartOf(world)
            .fleetButtons.map((each) => `${each.w}x${each.h}`)
            .join(',')
        );
      } finally {
        world.teardown();
      }
    }
    assert.equal(seen.size, 1, [...seen].join('\n'));
    assert.equal(sizes.size, 1, [...sizes].join('\n'));
  });
});

describe('the command card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Cell = {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    enabled: boolean;
    active: boolean;
    tab?: boolean;
    hover?: string;
    refusal?: string;
  };
  type Chart = {
    selected: Set<number>;
    activeTab: string;
    activePage: StructureKind;
    navigating: boolean;
    barButtons: Cell[];
    barTexts: Text[];
    barPriceTexts: Text[];
    barCapTexts: Text[];
    blockTitles: Text[];
    barGraphics: Graphics;
    pointerOverWater: boolean;
    pointerClient: { x: number; y: number };
    hintEntry(): { text: string };
    hintCapsule: object | null;
    selectionLabel: Text;
    consoleBlocks(): {
      y: number;
      fleet?: { x: number; w: number };
      commands: { x: number; w: number };
    };
    kit: { titleAt: { x: number } };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
  /** Windows at which the card stands at its two widths. */
  const NARROW = 1440;
  const WIDE = 1920;

  /** The canned match as `faction`, `ids` selected on the squad page, `patch` on each hull. */
  async function squad(
    ids: number[],
    width: number,
    patch: (unit: OwnUnit) => OwnUnit = (unit) => unit,
    faction = Faction.Bathyarch,
    extra: OwnUnit[] = []
  ): Promise<Booted> {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({ ...base, units: [...base.units, ...extra].map(patch) });
    for (const id of ids) chartOf(world).selected.add(id);
    chartOf(world).activeTab = 'squad';
    world.frame(2);
    return world;
  }
  /** What one key prints: its name, its cap and its line, null where it has none. */
  const key = (world: Booted, label: string) => {
    const chart = chartOf(world);
    const i = chart.barButtons.findIndex((cell) => cell.tab !== true && cell.label === label);
    assert.ok(i >= 0, `${label} is on the card`);
    const read = (text: Text | undefined) => (text?.visible === true ? text : null);
    return {
      cell: chart.barButtons[i]!,
      name: chart.barTexts[i]!,
      cap: read(chart.barCapTexts[i]),
      line: read(chart.barPriceTexts[i]),
    };
  };
  const said = (world: Booted, label: string): [string | null, string | null] => {
    const { cap, line } = key(world, label);
    return [cap?.text ?? null, line?.text ?? null];
  };

  it('stands at 380 units or 484, and widens only once every block stands', () => {
    let last = 0;
    for (let width = 640; width <= 2400; width++) {
      const blocks = consoleBlocks(width, 900);
      const w = blocks.commands.w;
      assert.ok(w === 380 || w === 484, `${w} at ${width}`);
      assert.ok(w >= last, `widening to ${width} px narrowed the card`);
      last = w;
      if (w === 484) assert.ok(blocks.fleet && blocks.production && blocks.selection);
    }
    assert.equal(consoleBlocks(1543, 900).commands.w, 380);
    assert.equal(consoleBlocks(1544, 900).commands.w, 484);
  });

  it('stands each cell in one place in every navy, 36 units tall and 44 wide at the least', async () => {
    for (const width of [NARROW, WIDE]) {
      const places = new Set<string>();
      for (const faction of NAVIES) {
        const world = await squad([11], width, undefined, faction);
        try {
          const cells = chartOf(world).barButtons.filter((cell) => cell.tab !== true);
          assert.equal(cells.length, 12);
          for (const cell of cells) assert.ok(cell.h === 36 && cell.w >= 44, cell.label);
          places.add(cells.map((cell) => [cell.x, cell.y, cell.w, cell.h].join()).join(' '));
        } finally {
          world.teardown();
        }
      }
      assert.equal(places.size, 1, `one grid at ${width} px`);
    }
  });

  it('holds a key’s name, cap and line inside it, the line clear of the other two', async () => {
    for (const faction of NAVIES) {
      const world = await squad([11], WIDE, undefined, faction);
      try {
        const chart = world.chart as unknown as {
          barButtons: Array<{ y: number; h: number; tab?: boolean; label: string }>;
          barTexts: Text[];
          barPriceTexts: Text[];
          barCapTexts: Text[];
        };
        let lines = 0;
        chart.barButtons.forEach((key, i) => {
          if (key.tab === true || !chart.barPriceTexts[i]!.visible) return;
          lines += 1;
          const [name, line] = [emBox(chart.barTexts[i]!), emBox(chart.barPriceTexts[i]!)];
          const at = `${faction}, ${key.label}`;
          assert.ok(name.top >= key.y + 2 && line.foot <= key.y + key.h - 2, `${at}: inside`);
          assert.ok(line.top >= name.foot - ROUNDING, `${at}: the line on the name`);
          // The cap's well is 16 units, about its letter's middle.
          const cap = chart.barCapTexts[i]!;
          const foot = cap.y + cap.height / 2 + 8;
          if (cap.visible) assert.ok(line.top >= foot - ROUNDING, `${at}: the line on the cap`);
        });
        assert.ok(lines > 6, `the premise: ${lines} keys say a line`);
      } finally {
        world.teardown();
      }
    }
  });

  it('says on a wide key which key it is and what a press does, costs or breaks', async () => {
    const world = await squad([11], WIDE);
    try {
      assert.deepEqual(
        Object.fromEntries(
          [
            'SILENT',
            'DRIVE OFF',
            'PING',
            'RISE',
            'DIVE',
            'ENGAGE',
            'STOP',
            'HOLD',
            'DECOY',
            'MINE',
          ].map((label) => [label, said(world, label)])
        ),
        {
          SILENT: ['SPC', 'quiet, slower'],
          'DRIVE OFF': ['Q', 'cut the drive'],
          PING: ['P', '2,400 m'],
          RISE: ['S', 'up 150 m'],
          DIVE: ['D', 'down 150 m'],
          ENGAGE: ['W', '+25 SIG'],
          STOP: ['X', 'drop the plan'],
          HOLD: ['H', 'fire, go nowhere'],
          DECOY: ['N', 'SIG 70 for 8 s'],
          MINE: ['M', 'laid at the hull'],
        }
      );
      const { cap, line } = key(world, 'deselect');
      assert.deepEqual([cap, line], [null, null], 'the cross has its word alone');
      // A price, a reach and a depth in the data face; every other line in the body.
      for (const [label, face] of [
        ['PING', DRESS.fontData],
        ['ENGAGE', DRESS.fontData],
        ['CHARGE', DRESS.fontData],
        ['STOP', DRESS.fontBody],
        ['DECOY', DRESS.fontBody],
      ] as const) {
        assert.equal(key(world, label).line!.style.fontFamily, face, label);
      }
    } finally {
      world.teardown();
    }
    // A greyed key never says what a press does: it would do nothing (§7).
    const harvester = await squad([13], WIDE);
    try {
      assert.equal(key(harvester, 'DECOY').cell.enabled, false, 'the premise');
      assert.equal(said(harvester, 'DECOY')[1], null);
      assert.deepEqual(said(harvester, 'THR'), ['V', 'standard']);
    } finally {
      harvester.teardown();
    }
  });

  it('holds a greyed key’s line to 4.5:1 beside its name, in all five dresses', async () => {
    // §12.5 rule 3. The line says what the order needs, so it is what a greyed
    // key is read for (§7), and it was once drawn in the label's own ink at
    // 35 % (#2181). Measured on what is drawn, the alpha of every layer above it
    // included, since the ink alone cannot show that.
    const seen = (text: Text): number => {
      let alpha = 1;
      for (let node: Container | null = text; node !== null; node = node.parent)
        alpha *= node.alpha;
      return alpha;
    };
    for (const dress of ['plate', 'bronze', 'seaglass', 'slate', 'cyanotype'] as const) {
      const world = await boot({ width: WIDE });
      try {
        // By dress and not by seat: no seat wears the plate VI card.
        (world.chart as unknown as { navyKit: DressKit }).navyKit = kitFor(dress);
        const base = cannedSnapshot(301);
        // A price out of reach, a depth its hull cannot carry a charge to, a
        // suite recharging and a lock.
        world.chart.applySnapshot({
          ...base,
          nodules: 0,
          units: base.units.map((unit) => (unit.id === 11 ? { ...unit, decoyCooldownS: 9 } : unit)),
        });
        world.chart.setMissionLocks([
          { ability: 'activeSonar', reason: 'withheld by the mission' },
        ]);
        const chart = chartOf(world);
        chart.selected.add(11);
        const lines: string[] = [];
        for (const page of ['squad', 'build']) {
          chart.activeTab = page;
          world.frame(2);
          for (const cell of chart.barButtons) {
            if (cell.tab === true || cell.enabled) continue;
            const { name, line } = key(world, cell.label);
            const face = kitFor(DRESS.name).keyFace({ active: cell.active, enabled: false });
            for (const text of line === null ? [name] : [name, line]) {
              const ink = laid(face, text.style.fill as number, seen(text));
              const got = contrast(ink, face);
              assert.ok(got >= 4.5, `${DRESS.name}: "${text.text}" stands at ${got.toFixed(2)}:1`);
            }
            if (line !== null) lines.push(`${cell.label}: ${line.text}`);
          }
        }
        assert.equal(DRESS.name, dress, 'the premise: the dress is worn');
        for (const said of ['PING: withheld', 'DECOY: ready in 9 s', 'CHARGE: 2,400 m ABYSS']) {
          assert.ok(lines.includes(said), `the premise, "${said}": ${lines.join(' | ')}`);
        }
        const price = priceTag(priceOf(structureStatsFor(StructureKind.Refinery)));
        assert.ok(lines.includes(`REF: ${price}`), `the premise, a price: ${lines.join(' | ')}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('gives up on a narrow key its cap and what a press does, and nothing else', async () => {
    const silent = (unit: OwnUnit): OwnUnit =>
      unit.id === 11 ? { ...unit, silentRunning: true, decoyCooldownS: 11.4 } : unit;
    for (const [patch, lines] of [
      [
        (unit: OwnUnit) => unit,
        { SILENT: null, STOP: null, RISE: null, MINE: null, PING: '2,400 m', ENGAGE: '+25 SIG' },
      ],
      [
        silent,
        {
          // The rest of the fleet runs loud, and covers what this hull would hear.
          SILENT: 'ON — masking',
          STOP: null,
          DIVE: SILENT_WARN,
          PING: SILENT_WARN,
          ENGAGE: 'holds fire',
          DECOY: 'ready in 12 s',
        },
      ],
    ] as const) {
      const world = await squad([11], NARROW, patch);
      try {
        for (const [label, line] of Object.entries(lines)) {
          assert.deepEqual(said(world, label), [null, line], label);
        }
        // Alone, the name stands on the key's middle.
        const { cell, name } = key(world, 'STOP');
        assert.ok(Math.abs(name.y + name.height / 2 - (cell.y + cell.h / 2)) <= 1);
      } finally {
        world.teardown();
      }
    }
  });

  it('lights a key that is on, and says so, in its own ink', async () => {
    const on = (unit: OwnUnit): OwnUnit => ({
      ...unit,
      silentRunning: true,
      holding: unit.id === 11,
      sig: 8,
    });
    const world = await squad([11], WIDE, on);
    try {
      // The mix's word, as the selection card's state line has it beside it.
      const state = (world.chart as unknown as { cardStateGloss: Text }).cardStateGloss.text;
      assert.match(state, /open/);
      assert.equal(said(world, 'SILENT')[1], 'ON — open');
      // Lit, and honest about it: the hull it holds is silent (#2627).
      assert.equal(said(world, 'HOLD')[1], 'ON — holds fire');
      for (const label of ['SILENT', 'HOLD']) {
        const { name, line } = key(world, label);
        for (const text of [name, line!]) {
          assert.equal(text.style.fill, DRESS.ink.tells, `${text.text} in the tells ink`);
          assert.ok(text.style.dropShadow, `${text.text} is lit`);
        }
      }
      const { name } = key(world, 'STOP');
      assert.ok(!name.style.dropShadow, 'a key that is off carries no light (rule 2)');
    } finally {
      world.teardown();
    }
    const stopped = await squad([11], WIDE, (unit) =>
      unit.id === 11 ? { ...unit, engineOff: true } : unit
    );
    try {
      assert.equal(said(stopped, 'DRIVE OFF')[1], 'ON — stopped');
    } finally {
      stopped.teardown();
    }
  });

  it('counts a selection that is only partly quiet, and a press brings the rest in (#2573)', async () => {
    // docs/ui-ux.md §7. The two posture keys read the first hull alone: a squad with one loud
    // hull in it said ON, and a press took the silence off the others.
    for (const [label, code, call, on, line] of [
      ['SILENT', 'Space', 'onToggleSilent', { silentRunning: true }, '1 of 2 silent'],
      ['DRIVE OFF', 'KeyQ', 'onToggleEngineOff', { engineOff: true }, '1 of 2 off'],
    ] as const) {
      for (const quiet of [[11], [12], [11, 12]]) {
        const world = await squad([11, 12], WIDE, (unit) =>
          Object.assign(
            { ...unit, silentRunning: false, engineOff: false },
            quiet.includes(unit.id) ? on : {}
          )
        );
        const what = `${label}, with ${quiet.join(' and ')} on`;
        const all = quiet.length === 2;
        try {
          assert.equal(key(world, label).cell.active, all, `${what}: lit when every hull is`);
          if (all) assert.match(said(world, label)[1]!, /^ON/, what);
          else assert.equal(said(world, label)[1], line, what);
          dispatchWindow('keydown', { code, repeat: false });
          dispatchWindow('keyup', { code });
          assert.deepEqual(world.log.first(call), [[11, 12], !all], what);
        } finally {
          world.teardown();
        }
      }
    }
  });

  it('keeps the armed prompt in its capsule while the pointer rests on ENGAGE', async () => {
    // The press that arms it leaves the pointer on the key, so the key's own
    // hint would hide the one line that says to click the water (§2).
    for (const width of [NARROW, WIDE]) {
      const world = await squad([11], width);
      try {
        const chart = chartOf(world);
        const { cell } = key(world, 'ENGAGE');
        const at = { clientX: cell.x + cell.w / 2, clientY: cell.y + cell.h / 2 };
        const mouse = { button: 0, pointerId: 1, pointerType: 'mouse', ...at };
        world.app.canvas.dispatch('pointermove', mouse);
        world.frame(1);
        assert.match(chart.hintEntry().text, /^ENGAGE: /, 'at rest it says what a press does');
        world.app.canvas.dispatch('pointerdown', mouse);
        // The hint is drawn before the card is laid out again: a frame later.
        world.frame(2);
        assert.match(chart.hintEntry().text, /^ATTACK-MOVE armed: click the water/);
        assert.ok(chart.hintCapsule !== null, 'in the capsule');
      } finally {
        world.teardown();
      }
    }
  });

  it('says a Glider with its drive cut is gliding, and no other hull', async () => {
    // docs/units.md: the one hull still under way with its drive off.
    for (const [kind, line, hint] of [
      [UnitKind.Glider, 'ON — gliding', /glides on at a third of its speed/],
      [UnitKind.Corvette, 'ON — stopped', /cut the drive, and stop/],
    ] as const) {
      const world = await squad([11], WIDE, (unit) =>
        unit.id === 11 ? { ...unit, kind, engineOff: true } : unit
      );
      try {
        assert.equal(said(world, 'DRIVE OFF')[1], line);
        assert.match(key(world, 'DRIVE OFF').cell.hover!, hint);
      } finally {
        world.teardown();
      }
    }
  });

  it('greys MINE for a selection that can lay none, and says why', async () => {
    const spinner = (mines: number) => (unit: OwnUnit) =>
      unit.id === 11 ? { ...unit, kind: UnitKind.Spinner, mines } : unit;
    for (const [ids, patch, live, refusal] of [
      [[13], (unit: OwnUnit) => unit, false, /^MINE: no hull selected carries mines/],
      [[11], spinner(0), false, /^MINE: magazine empty/],
      [[11], spinner(2), true, null],
      [[11, 13], (unit: OwnUnit) => unit, true, null],
    ] as const) {
      const world = await squad([...ids], WIDE, patch);
      try {
        const { cell, line } = key(world, 'MINE');
        assert.equal(cell.enabled, live, `${ids.join()}: ${cell.refusal}`);
        assert.equal(line?.text ?? null, live ? 'laid at the hull' : null);
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyM' });
        dispatchWindow('keyup', { code: 'KeyM' });
        world.frame(1);
        const sent = world.log.calls.some((call) => call.name === 'onLayMine');
        assert.equal(sent, live, 'M sends what the key would, and nothing where it is grey');
        if (refusal !== null) {
          assert.match(cell.refusal ?? '', refusal);
          assert.match(chartOf(world).hintEntry().text, refusal, 'and M says why');
        }
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * #2218. A mission's weapons-cold hull has no countermeasure suite, so the
   * server drops its decoy and its mine without a word, and by class it reads
   * as armed. Held against the real match: each key is lit exactly where the
   * server takes its order, in a fleet that is all cold and in one that is not.
   */
  it('greys DECOY and MINE for a mission’s weapons-cold hulls, and says why', async () => {
    for (const id of ['ledger-exposure', 'seeding-thin-water']) {
      const mission = missionById(id)!;
      const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 7 });
      let own: EchoSnapshot | undefined;
      while (own === undefined) own = match.update(1000 / SIM.TICK_HZ)?.get(mission.playerSlot);
      const guns = own.units.filter((unit) => statsFor(unit.kind).attackDamage > 0);
      const world = await squad([], WIDE);
      try {
        world.chart.applySnapshot({ ...cannedSnapshot(302), units: own.units });
        const select = (units: OwnUnit[]) => {
          const chart = world.chart as unknown as {
            selected: Set<number>;
            onSelectionChanged(): void;
          };
          chart.selected.clear();
          for (const unit of units) chart.selected.add(unit.id);
          chart.onSelectionChanged();
          world.frame(1);
        };
        const taken: OwnUnit[] = [];
        const dropped: OwnUnit[] = [];
        for (const unit of guns) {
          select([unit]);
          for (const [label, code, order, served] of [
            [
              'DECOY',
              'KeyN',
              'onDeployNoisemaker',
              match.deployNoisemaker(mission.playerSlot, unit.id),
            ],
            ['MINE', 'KeyM', 'onLayMine', match.layMine(mission.playerSlot, unit.id)],
          ] as const) {
            const where = `${id}, ${unit.id}: ${label}`;
            const { cell } = key(world, label);
            assert.equal(cell.enabled, served !== 0, `${where} is lit where the server drops it`);
            world.log.calls.length = 0;
            dispatchWindow('keydown', { code });
            dispatchWindow('keyup', { code });
            world.frame(1);
            assert.equal(world.log.first(order) !== undefined, served !== 0, where);
            if (served === 0) {
              const why = `${label}: no hull selected is armed in this mission`;
              assert.equal(cell.refusal, why);
              assert.equal(chartOf(world).hintEntry().text, why, 'and the key says why');
            }
            if (label === 'DECOY') (served === 0 ? dropped : taken).push(unit);
          }
        }
        assert.ok(dropped.length > 0, `${id} seats a cold hull`);
        if (id === 'ledger-exposure') {
          assert.equal(taken.length, 0, 'and no other kind');
          continue;
        }
        // Armed and cold together: lit, and only the hull with a suite is sent.
        assert.ok(taken.length > 0, `${id} seats an armed hull`);
        select([dropped[0]!, taken[0]!]);
        assert.equal(key(world, 'DECOY').cell.enabled, true);
        assert.equal(key(world, 'MINE').cell.enabled, true);
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyN' });
        dispatchWindow('keyup', { code: 'KeyN' });
        assert.deepEqual(world.log.first('onDeployNoisemaker')?.[0], [taken[0]!.id]);
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * #2283. A charge comes off the countermeasure suite, so the server drops the
   * order of a hull with none and of one whose suite is recharging, and CHARGE
   * asked about neither. It drops a deck's craft's too, which has a suite and
   * takes no order (`Match.owns`). Held against the real match over every selection from a
   * fleet that has each kind, in both orders, since the first hull with a suite
   * sets the depth: `C` sends exactly the hulls the server serves at the depth
   * on the key, and the key is lit exactly when that is one or more.
   */
  it('lights CHARGE exactly where the server drops one, and sends only the hulls that can', async () => {
    const match = new Match(undefined, {
      fauna: false,
      seed: 61,
      terrain: new Terrain(12000, 12000, 200),
    });
    match.addPlayer(0, Faction.Bathyarch);
    const seat = (kind: UnitKind, depth: number, more: { weaponsCold?: boolean } = {}): number =>
      spawnUnit(match.world, {
        kind,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 6000,
        y: 6000,
        depth,
        ...more,
      });
    // Where a charge from each is set: the station of the band under it.
    const station = new Map<number, number | null>([
      [seat(UnitKind.Harvester, 900), null],
      [seat(UnitKind.Corvette, 300, { weaponsCold: true }), null],
      [seat(UnitKind.Corvette, 300), 1000],
      [seat(UnitKind.Corvette, 900), 2400],
      [seat(UnitKind.AbyssalSubmersible, 900), 2400],
    ]);
    const cooling = [seat(UnitKind.Corvette, 300), seat(UnitKind.AbyssalSubmersible, 900)];
    station.set(cooling[0]!, 1000).set(cooling[1]!, 2400);
    for (const id of cooling) Countermeasure.cooldownRemainingS[id] = 9;
    // A carrier, and a craft off its deck as `flightSystem` launches one. Last,
    // so that it leads the selection in the order that is reversed.
    const gantry = seat(UnitKind.Gantry, 300);
    const spark = seat(UnitKind.Spark, 300);
    addComponent(match.world, Craft, spark);
    Craft.carrier[spark] = gantry;
    Craft.enduranceRemainingS[spark] = 60;
    station.set(gantry, null).set(spark, null);
    let own: EchoSnapshot | undefined;
    while (own === undefined) own = match.update(1000 / SIM.TICK_HZ)?.get(0);
    const fleet = own.units.filter((unit) => station.has(unit.id));
    assert.equal(fleet.length, station.size, 'the premise: every hull is its owner’s to order');

    /** What the server serves, its suites as they stood before it was asked. */
    const served = (id: number, depth: number): boolean => {
      const before = Countermeasure.cooldownRemainingS[id]!;
      const took = match.orderDepthCharge(0, id, depth) !== 0;
      Countermeasure.cooldownRemainingS[id] = before;
      return took;
    };
    const world = await squad([], WIDE);
    try {
      const chart = world.chart as unknown as {
        selected: Set<number>;
        onSelectionChanged(): void;
      };
      const seen = { lit: 0, grey: 0, passedOver: 0 };
      for (const units of [fleet, [...fleet].reverse()]) {
        // No canned structure: one shares an id with a hull seated here, and
        // selecting the hull would open its yard's page.
        world.chart.applySnapshot({ ...cannedSnapshot(302), units, structures: [] });
        for (let pick = 1; pick < 1 << units.length; pick++) {
          const picked = units.filter((_, i) => (pick >> i) & 1).map((unit) => unit.id);
          chart.selected.clear();
          for (const id of picked) chart.selected.add(id);
          chart.onSelectionChanged();
          world.log.calls.length = 0;
          dispatchWindow('keydown', { code: 'KeyC' });
          dispatchWindow('keyup', { code: 'KeyC' });
          world.frame(1);
          const lead = picked.find((id) => station.get(id) !== null);
          const depth = lead === undefined ? null : station.get(lead)!;
          const takes = depth === null ? [] : picked.filter((id) => served(id, depth));
          const where = `${picked.join(', ')} at ${depth} m`;
          const order = world.log.first('onDepthCharge');
          assert.deepEqual(order?.[0] ?? [], takes, `sent: ${where}`);
          if (takes.length > 0) assert.equal(order?.[1], depth, `set to: ${where}`);
          const { cell } = key(world, 'CHARGE');
          assert.equal(cell.enabled, takes.length > 0, `lit: ${where}`);
          if (takes.length === 0) {
            assert.ok(cell.refusal, `a reason: ${where}`);
            assert.equal(chartOf(world).hintEntry().text, cell.refusal, `said by C: ${where}`);
          }
          seen[takes.length > 0 ? 'lit' : 'grey'] += 1;
          if (takes.length > 0 && takes.length < picked.length) seen.passedOver += 1;
        }
      }
      for (const [what, count] of Object.entries(seen)) assert.ok(count > 0, `none ${what}`);
    } finally {
      world.teardown();
    }
  });

  /** The words of the above (docs/ui-ux.md §7, §9): the reason is the hull's own. */
  it('says why CHARGE is grey: no gun, a cold hull, a suite recharging', async () => {
    const depth = 300;
    const as = (patch: Partial<OwnUnit>) => (unit: OwnUnit) =>
      unit.id === 11 ? { ...unit, depth, depthOrder: undefined, ...patch } : unit;
    const unarmed = 'CHARGE: no armed hull selected — only a gun carries the suite';
    const cold = 'CHARGE: no hull selected is armed in this mission';
    const recharging = 'CHARGE: the suite is recharging — ready in 9 s';
    for (const [ids, patch, refusal, line] of [
      [[13], {}, unarmed, null],
      [[11], { weaponsCold: true }, cold, null],
      [[11, 13], { weaponsCold: true }, cold, null],
      [[11], { decoyCooldownS: 8.2 }, recharging, 'ready in 9 s'],
      // No wait would light it, so the reason is the one that stays.
      [
        [11],
        { depth: 900, decoyCooldownS: 8.2 },
        'CHARGE: a PR-2 charge implodes before 2,400 m',
        '2,400 m ABYSS',
      ],
      [[11], {}, undefined, '1,000 m MID'],
      // A Harvester in the Mid-Water beside it sets no charge, first or not.
      [[13, 11], {}, undefined, '1,000 m MID'],
    ] as const) {
      const world = await squad([...ids], WIDE, as(patch));
      try {
        const where = `${ids.join(', ')} ${JSON.stringify(patch)}`;
        assert.equal(key(world, 'CHARGE').cell.refusal, refusal, where);
        assert.equal(said(world, 'CHARGE')[1], line, where);
        // One predicate for the suite's keys, so DECOY and MINE say it as well.
        if (refusal === cold) {
          for (const label of ['DECOY', 'MINE']) {
            const { cell } = key(world, label);
            assert.equal(cell.enabled, false, `${label}: ${where}`);
            assert.equal(cell.refusal, cold.replace('CHARGE', label), where);
          }
        }
      } finally {
        world.teardown();
      }
    }
    // The key warns for the hulls its press sends (§7): not for a silent hull
    // whose suite is recharging, beside a loud one that drops.
    const beside = (silent: number) => (unit: OwnUnit) => {
      if (unit.id !== 11 && unit.id !== 12) return unit;
      const drops = unit.id === 12;
      return {
        ...unit,
        depth,
        depthOrder: undefined,
        silentRunning: unit.id === silent,
        decoyCooldownS: drops ? undefined : 8.2,
      };
    };
    for (const [silent, line] of [
      [11, '1,000 m MID'],
      [12, SILENT_WARN],
    ] as const) {
      const world = await squad([11, 12], WIDE, beside(silent));
      try {
        assert.equal(said(world, 'CHARGE')[1], line, `${silent} silent`);
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * #2494. The server lays nothing for a hull still laying its last mine, or
   * past the navy's cap, and MINE asked about neither. Held against the real
   * match over every selection from a fleet of each kind, with the cap far off,
   * one mine away and met: `M` sends exactly the hulls the server lays for, in
   * the order it is asked, and the key is lit exactly when that is one or more.
   */
  it('lights MINE exactly where the server lays one, and sends only the hulls that can', async () => {
    const navy = Faction.Pelagia;
    const match = new Match(undefined, {
      fauna: false,
      seed: 61,
      terrain: new Terrain(12000, 12000, 200),
    });
    match.addPlayer(0, navy);
    const seat = (kind: UnitKind, more: { weaponsCold?: boolean } = {}): number =>
      spawnUnit(match.world, {
        kind,
        slot: 0,
        faction: navy,
        x: 6000,
        y: 6000,
        depth: 300,
        ...more,
      });
    const layingRack = seat(UnitKind.Corvette);
    const layingGrown = seat(UnitKind.Spinner);
    const fleetIds = [
      seat(UnitKind.Harvester),
      seat(UnitKind.Corvette, { weaponsCold: true }),
      layingRack,
      seat(UnitKind.Corvette),
      layingGrown,
      seat(UnitKind.Spinner),
      seat(UnitKind.Spinner),
    ];
    MineMagazine.mines[fleetIds[6]!] = 0;
    const gantry = seat(UnitKind.Gantry);
    const spark = seat(UnitKind.Spark);
    addComponent(match.world, Craft, spark);
    Craft.carrier[spark] = gantry;
    Craft.enduranceRemainingS[spark] = 60;
    fleetIds.push(spark);

    /** The hulls the server lays for, asked in this order, and all put back. */
    const served = (ids: readonly number[]): number[] => {
      const laid: Array<{ id: number; mine: number; mines: number; laying: number }> = [];
      for (const id of ids) {
        const mines = MineMagazine.mines[id]!;
        const laying = Laying.remainingS[id]!;
        const mine = match.layMine(0, id);
        if (mine !== 0) laid.push({ id, mine, mines, laying });
      }
      for (const { id, mine, mines, laying } of laid) {
        removeEntity(match.world, mine);
        MineMagazine.mines[id] = mines;
        Laying.remainingS[id] = laying;
      }
      return laid.map(({ id }) => id);
    };

    const world = await squad([], WIDE, undefined, navy);
    try {
      const chart = world.chart as unknown as {
        selected: Set<number>;
        onSelectionChanged(): void;
      };
      const seen = { lit: 0, grey: 0, passedOver: 0, cutByTheCap: 0 };
      const layers = [layingRack, layingGrown];
      for (const id of layers)
        assert.notEqual(match.layMine(0, id), 0, 'the premise: it is laying');
      const cap = mineCapFor(navy);
      for (const room of [cap - layers.length, 1, 0]) {
        // The rest of the field comes off another rack, whose clock is put back.
        const other = fleetIds[3]!;
        while (liveMineCount(match.world, 0) < cap - room) {
          assert.notEqual(match.layMine(0, other), 0, 'the premise: the field is laid');
          Laying.remainingS[other] = 0;
        }
        for (const id of layers) Laying.remainingS[id] = ORDNANCE.MINE.ARMING_S;
        let own: EchoSnapshot | undefined;
        while (own === undefined) own = match.update(1000 / SIM.TICK_HZ)?.get(0);
        const fleet = own.units.filter((unit) => fleetIds.includes(unit.id));
        assert.equal(fleet.length, fleetIds.length, 'the premise: every hull is its owner’s');
        const units = room === 1 ? fleet.reverse() : fleet;
        world.chart.applySnapshot({
          ...cannedSnapshot(302 + match.world.tick),
          units,
          ordnance: own.ordnance,
          structures: [],
        });
        for (let pick = 1; pick < 1 << units.length; pick++) {
          const picked = units.filter((_, i) => (pick >> i) & 1).map((unit) => unit.id);
          chart.selected.clear();
          for (const id of picked) chart.selected.add(id);
          chart.onSelectionChanged();
          world.log.calls.length = 0;
          dispatchWindow('keydown', { code: 'KeyM' });
          dispatchWindow('keyup', { code: 'KeyM' });
          world.frame(1);
          const takes = served(picked);
          const where = `${picked.join(', ')} with room for ${room}`;
          assert.deepEqual(world.log.first('onLayMine')?.[0] ?? [], takes, `sent: ${where}`);
          const { cell } = key(world, 'MINE');
          assert.equal(cell.enabled, takes.length > 0, `lit: ${where}`);
          if (takes.length === 0) {
            assert.ok(cell.refusal, `a reason: ${where}`);
            assert.equal(chartOf(world).hintEntry().text, cell.refusal, `said by M: ${where}`);
          }
          seen[takes.length > 0 ? 'lit' : 'grey'] += 1;
          if (takes.length > 0 && takes.length < picked.length) seen.passedOver += 1;
          if (room === 1 && takes.length === 1 && picked.length > 1) seen.cutByTheCap += 1;
        }
      }
      for (const [what, count] of Object.entries(seen)) assert.ok(count > 0, `none ${what}`);
    } finally {
      world.teardown();
    }
  });

  /** So many of the player's own mines in the water, as a snapshot sends them. */
  const field = (count: number): OwnOrdnance[] =>
    Array.from({ length: count }, (_, i) => ({
      id: 900 + i,
      kind: OrdnanceKind.Mine,
      x: 5000,
      y: 5000,
      depth: 300,
      heading: 0,
      sig: ORDNANCE.MINE.SIG_ARMED,
      remainingS: 200,
    }));

  /** The words of the above (docs/ui-ux.md §7): the reason is the one that stays. */
  it('says why MINE is grey: still laying, the cap met, and the magazine before either', async () => {
    const laying = 'MINE: still laying the last one — ready in 3 s';
    const capped = (cap: number) =>
      `MINE: at your limit of ${cap} mines — one must go off or run out first`;
    const empty = 'MINE: magazine empty — a veil, Bastion or Bower regrows it';
    const grown = { kind: UnitKind.Spinner, mines: 2 };
    for (const [navy, ids, patch, mines, refusal, line] of [
      [Faction.Bathyarch, [11], {}, 11, undefined, 'laid at the hull'],
      [Faction.Bathyarch, [11], {}, 12, capped(12), null],
      [Faction.Pelagia, [11], {}, 12, undefined, 'laid at the hull'],
      [Faction.Pelagia, [11], {}, 18, capped(18), null],
      [Faction.Bathyarch, [11], { layingS: 2.2 }, 0, laying, 'ready in 3 s'],
      [Faction.Pelagia, [11], { ...grown, layingS: 2.2 }, 0, laying, 'ready in 3 s'],
      // No wait would light it, so the reason is the one that stays.
      [Faction.Bathyarch, [11], { layingS: 2.2 }, 12, capped(12), null],
      [Faction.Pelagia, [11], { ...grown, mines: 0, layingS: 2.2 }, 18, empty, null],
      // A hull beside it that can lay does.
      [Faction.Bathyarch, [11, 12], { layingS: 2.2 }, 0, undefined, 'laid at the hull'],
    ] as const) {
      const world = await squad([...ids], WIDE, undefined, navy);
      try {
        const base = cannedSnapshot(302);
        world.chart.applySnapshot({
          ...base,
          units: base.units.map((unit) => ({
            ...unit,
            silentRunning: false,
            ...(unit.id === 11 ? patch : {}),
          })),
          ordnance: field(mines),
        });
        world.frame(1);
        const where = `${ids.join(', ')} ${JSON.stringify(patch)}, ${mines} out`;
        assert.equal(key(world, 'MINE').cell.refusal, refusal, where);
        assert.equal(said(world, 'MINE')[1], line, where);
      } finally {
        world.teardown();
      }
    }
    // The key warns for the hulls its press sends (§7): not for a silent hull
    // still laying, beside a loud one that lays.
    for (const [silent, line] of [
      [11, 'laid at the hull'],
      [12, SILENT_WARN],
    ] as const) {
      const world = await squad([11, 12], WIDE, (unit) => ({
        ...unit,
        silentRunning: unit.id === silent,
        ...(unit.id === 11 ? { layingS: 2.2 } : {}),
      }));
      try {
        assert.equal(said(world, 'MINE')[1], line, `${silent} silent`);
      } finally {
        world.teardown();
      }
    }
  });

  it('stands MINE’s refusal whole, at 100% and 200% on the narrowest window', async () => {
    // A refusal is never shortened (§2), and MINE's ends on the remedy. Read off
    // the drawn line, since what is cut there is whole in `hintEntry`.
    const empty = (unit: OwnUnit): OwnUnit =>
      unit.id === 11 ? { ...unit, kind: UnitKind.Spinner, mines: 0 } : unit;
    const cold = (unit: OwnUnit): OwnUnit =>
      unit.id === 11 ? { ...unit, weaponsCold: true } : unit;
    for (const scale of [1, 2]) {
      for (const [id, patch, mines] of [
        [11, empty, 0],
        [11, cold, 0],
        [13, (unit: OwnUnit) => unit, 0],
        [11, (unit: OwnUnit) => unit, 18],
        [11, (unit: OwnUnit): OwnUnit => ({ ...unit, layingS: 2.2 }), 0],
      ] as const) {
        const world = await squad([id], 1280, patch, Faction.Pelagia);
        try {
          const base = cannedSnapshot(302);
          world.chart.applySnapshot({
            ...base,
            units: base.units.map(patch),
            ordnance: field(mines),
          });
          world.chart.setUiScale(scale);
          world.frame(1);
          const { refusal } = key(world, 'MINE').cell;
          dispatchWindow('keydown', { code: 'KeyM' });
          dispatchWindow('keyup', { code: 'KeyM' });
          world.frame(1);
          const { selectionLabel: line } = chartOf(world);
          assert.ok(refusal, 'the premise: it is greyed');
          assert.equal(line.text, refusal, `whole at ${scale * 100}%`);
          assert.ok(line.x + line.width <= 1280 / scale, 'and on the screen');
        } finally {
          world.teardown();
        }
      }
    }
  });

  it('says what SCREEN lays and what LAND puts ashore, and that a hold is empty', async () => {
    const laden = (used: number) => (unit: OwnUnit) =>
      unit.id === 11 ? { ...unit, decoys: 3, hold: { used, berths: 4 } } : unit;
    const full = await squad([11], WIDE, laden(2));
    try {
      assert.equal(said(full, 'SCREEN 3')[1], 'lay a decoy');
      const { cell, name, line } = key(full, 'LAND 2/4');
      assert.equal(line!.text, 'unload here');
      assert.ok(cell.enabled && !cell.active, 'live, and neither on nor waiting on a click');
      assert.ok(!name.style.dropShadow, 'so it carries no light');
    } finally {
      full.teardown();
    }
    const empty = await squad([11], NARROW, laden(0));
    try {
      assert.equal(key(empty, 'LAND 0/4').cell.enabled, false);
      assert.equal(said(empty, 'LAND 0/4')[1], 'hold is empty', 'a reason stays on a narrow key');
    } finally {
      empty.teardown();
    }
  });

  it('caps a key with the live binding, and with none where it has no room or no key', async () => {
    const world = await squad([11], WIDE);
    try {
      world.chart.setBindings({
        ...ONE_HANDED_BINDINGS,
        engineOff: 'ArrowRight',
        noisemaker: '',
      });
      world.frame(1);
      assert.equal(said(world, 'PING')[0], 'Q');
      assert.equal(said(world, 'HOLD')[0], 'TAB');
      assert.equal(said(world, 'DRIVE OFF')[0], null, 'RIGHT ARROW has no room beside it');
      assert.equal(said(world, 'DECOY')[0], null, 'unbound');
      assert.equal(said(world, 'DECOY')[1], 'SIG 70 for 8 s', 'and still says what it does');
      // The study's NAV flies on the keyboard: a press there moves the camera.
      chartOf(world).navigating = true;
      world.frame(1);
      assert.equal(said(world, 'PING')[0], null);
    } finally {
      world.teardown();
    }
  });

  it('reads every order out in the hint line, with its key, at either width', async () => {
    for (const width of [NARROW, WIDE]) {
      const world = await squad([11], width);
      try {
        const chart = chartOf(world);
        chart.pointerOverWater = true;
        for (const cell of chart.barButtons.filter((each) => each.tab !== true)) {
          chart.pointerClient.x = cell.x + cell.w / 2;
          chart.pointerClient.y = cell.y + cell.h / 2;
          const hint = chart.hintEntry().text;
          if (cell.label === 'deselect') assert.equal(hint, 'Clear the selection');
          else if (cell.label === 'STOP') {
            assert.equal(hint, 'STOP: drop the plan, the route and the chase, and stand  ·  X key');
          } else assert.match(hint, / {2}· {2}[A-Z]+ key$/, `${cell.label}: ${hint}`);
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('fits every order’s hint on the screen at 200%, clause by clause', async () => {
    // §2: the line drops its last clause until it fits, so a hint is written in
    // clauses, and its first must stand alone in the narrowest window (§11).
    const kinds: Array<(unit: OwnUnit) => OwnUnit> = [
      (unit) => unit,
      (unit) => ({ ...unit, silentRunning: true }),
      (unit) => ({ ...unit, kind: UnitKind.Glider, engineOff: true }),
      (unit) => ({ ...unit, decoys: 3, hold: { used: 2, berths: 4 } }),
    ];
    const over: string[] = [];
    for (const width of [1280, 1440]) {
      for (const patch of kinds) {
        for (const id of [11, 13]) {
          const world = await squad([id], width, (unit) => (unit.id === id ? patch(unit) : unit));
          try {
            world.chart.setUiScale(2);
            const chart = chartOf(world);
            chart.pointerOverWater = true;
            world.frame(1);
            for (const cell of chart.barButtons.filter((each) => each.tab !== true)) {
              chart.pointerClient.x = (cell.x + cell.w / 2) * 2;
              chart.pointerClient.y = (cell.y + cell.h / 2) * 2;
              world.frame(1);
              const { selectionLabel: line } = chart;
              const said = chart.hintEntry().text.split('  ·  ')[0]!;
              assert.ok(line.text.startsWith(said), `${cell.label}: ${line.text}`);
              const past = line.x + line.width - width / 2;
              if (past > 0) over.push(`${width}: +${past.toFixed(0)} ${line.text}`);
            }
          } finally {
            world.teardown();
          }
        }
      }
    }
    assert.deepEqual([...new Set(over)], []);
  });

  it('names its page by the tab that is lit, and by nothing else', async () => {
    // docs/ui-ux.md §2: its title and the line that named the page went when the
    // tabs took their place, and what the orders go to is the selection card's.
    for (const width of [NARROW, WIDE]) {
      const world = await squad([11], width);
      try {
        const chart = chartOf(world);
        const lit = (): string[] =>
          chart.barButtons.filter((cell) => cell.tab && cell.active).map((cell) => cell.label);
        const head = (): string[] => {
          const { y, commands: card } = chart.consoleBlocks();
          const found: string[] = [];
          const walk = (node: Container): void => {
            if (!node.visible) return;
            if (node instanceof Text && node.text !== '') {
              const inside = node.x >= card.x && node.x + node.width <= card.x + card.w;
              if (inside && node.y >= y && node.y + node.height <= y + 38) found.push(node.text);
            }
            for (const child of node.children) walk(child as Container);
          };
          walk(world.app.stage as unknown as Container);
          return found;
        };
        assert.deepEqual(lit(), ['SQUAD']);
        assert.deepEqual(head(), ['BUILD', 'FOUNDRY', 'SLIPWAY', 'SQUAD'], 'the tabs alone');
        chart.activeTab = 'build';
        world.frame(1);
        assert.deepEqual(lit(), ['BUILD']);
        chart.activeTab = 'units';
        chart.activePage = StructureKind.Foundry;
        world.frame(1);
        assert.deepEqual(lit(), ['FOUNDRY']);
      } finally {
        world.teardown();
      }
    }
  });

  it('keeps the grid’s shape: a cell no order fills is a faint well', async () => {
    const world = await squad([], WIDE);
    try {
      const chart = chartOf(world);
      chart.activeTab = 'build';
      world.frame(1);
      const filled = chart.barButtons.filter((cell) => cell.tab !== true).length;
      assert.ok(filled > 0 && filled < 12, `the premise: ${filled} orders`);
      const wells = chart.barGraphics.context.instructions.filter((instruction) => {
        const style = instruction.data.style as { color?: number; alpha?: number };
        return instruction.action === 'fill' && style.color === 0 && style.alpha === 0.12;
      });
      assert.equal(wells.length, 12 - filled);
    } finally {
      world.teardown();
    }
  });
});

describe('the production card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Button = { x: number; y: number; w: number; h: number; label: string; hover?: string };
  type Chart = {
    selected: Set<number>;
    activeTab: string;
    activePage: StructureKind;
    pendingBuild: StructureKind | null;
    onSelectionChanged(): void;
    productionTexts: Text[];
    yardButtons: Button[];
    hudGraphics: Graphics;
    pressBarButton(x: number, y: number): boolean;
    consoleBlocks(): { y: number; h: number; production?: { x: number; w: number } };
  };
  type Yard = OwnStructure;
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
  /** Windows at which the block takes its three forms: 240, 456 and 616 units. */
  const [CODES, WORDS, COLUMN] = [1440, 1760, 1920];

  const bastion = (): Yard => cannedSnapshot().structures.find((st) => st.id === 21)!;
  const yard = (id: number, kind: StructureKind, patch: Partial<Yard> = {}): Yard => {
    const { rally: _rally, ...base } = bastion();
    return { ...base, id, kind, queue: [], queueProgress: 0, ...patch };
  };
  const [C, S, H] = [UnitKind.Corvette, UnitKind.LightScout, UnitKind.Harvester];

  async function production(
    yards: Yard[],
    width: number,
    patch: Partial<EchoSnapshot> = {},
    faction = Faction.Bathyarch
  ): Promise<Booted> {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    world.chart.applySnapshot({ ...cannedSnapshot(301), structures: yards, ...patch });
    world.frame(2);
    return world;
  }
  const visible = (world: Booted): Text[] =>
    chartOf(world).productionTexts.filter((text) => text.visible && text.text !== '');
  /** The words standing in row `row`, left to right along its upper line, then its lower. */
  const rowWords = (world: Booted, row: number): string[] => {
    const { y, production: slot } = chartOf(world).consoleBlocks();
    const top = y + 38 + row * 38;
    const edge = slot!.w >= 580 ? slot!.x + 382 : slot!.x + slot!.w;
    const mid = (text: Text) => text.y + text.height / 2;
    return visible(world)
      .filter((text) => text.x < edge && mid(text) > top && mid(text) < top + 36)
      .sort((a, b) => Number(mid(a) > top + 18) - Number(mid(b) > top + 18) || a.x - b.x)
      .map((text) => text.text.trim());
  };
  const column = (world: Booted): Record<string, string> => {
    const slot = chartOf(world).consoleBlocks().production!;
    const all = visible(world)
      .filter((text) => text.x >= slot.x + 398 && text.y > chartOf(world).consoleBlocks().y + 32)
      .sort((a, b) => a.y - b.y)
      .map((text) => text.text);
    return Object.fromEntries(
      Array.from({ length: all.length / 2 }, (_, i) => [all[i * 2]!, all[i * 2 + 1]!])
    );
  };

  it('says what each line does: a hull, a refit, nothing, or not yet a yard', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, { queue: [H, C, C], queueProgress: 0.5 }),
      yard(2, StructureKind.Foundry),
      yard(3, StructureKind.Slipway, {
        queue: [C],
        refit: { kind: RefitKind.Pressure, progress: 0.25 },
      }),
    ];
    const harvesterS = Math.ceil(statsFor(H).buildTimeS / 2);
    const refitS = Math.ceil(refitLineTimeS(RefitKind.Pressure, Faction.Bathyarch) * 0.75);
    const clock = (s: number) =>
      s <= 99 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const wide = await production(yards, COLUMN);
    try {
      const made = `${harvesterS}s`;
      assert.deepEqual(rowWords(wide, 0), [
        'BASTION',
        'building',
        'HARVESTER',
        made,
        'queue',
        'CORVETTE ×2',
      ]);
      assert.deepEqual(rowWords(wide, 1), ['FOUNDRY', 'idle', '—']);
      assert.deepEqual(rowWords(wide, 2), [
        'SLIPWAY',
        'fitting',
        'PRESSURE REFIT',
        clock(refitS),
        'queue',
        'CORVETTE',
      ]);
      assert.ok(visible(wide).some((text) => text.text === '2 YARDS RUNNING'));
    } finally {
      wide.teardown();
    }
    const narrow = await production(yards, CODES);
    try {
      assert.deepEqual(rowWords(narrow, 0), ['BASTION', UNIT_SHORT[H], `${harvesterS}s`, 'CRV ×2']);
      assert.equal(rowWords(narrow, 2)[0], 'SLIPWAY');
      assert.ok(!rowWords(narrow, 2).includes('idle'), 'a yard fitting a refit is not idle');
      assert.ok(visible(narrow).some((text) => text.text === '2 RUNNING'));
    } finally {
      narrow.teardown();
    }
    const site = [
      yard(1, StructureKind.Bastion),
      yard(2, StructureKind.Foundry, { buildProgress: 0.648 }),
    ];
    for (const [width, says] of [
      [COLUMN, 'under construction'],
      [CODES, 'going up'],
    ] as const) {
      const world = await production(site, width);
      try {
        assert.deepEqual(rowWords(world, 1), ['FOUNDRY', says, '64%']);
      } finally {
        world.teardown();
      }
    }
  });

  it('divides the time by a short draw, and says it in threat ink', async () => {
    const yards = [yard(1, StructureKind.Bastion, { queue: [H], queueProgress: 0 })];
    const total = statsFor(H).buildTimeS;
    for (const [satisfaction, ink, words] of [
      [1, DRESS.ink.text, `${total}s`],
      [0.5, UI.threat, `${total * 2}s`],
      [total / 98.5, UI.threat, '99s'],
      [total / 99.5, UI.threat, '1:40'],
    ] as const) {
      const world = await production(yards, COLUMN, {
        draw: { capacity: 3, demand: 6, satisfaction },
      });
      try {
        const time = visible(world).find((text) => text.text === words);
        assert.ok(time !== undefined, `${words} in ${rowWords(world, 0).join('|')}`);
        assert.equal(time.style.fill, ink);
      } finally {
        world.teardown();
      }
    }
  });

  it('prints a queue whole while it fits, then in codes, then counts the rest', async () => {
    const queue = (kinds: UnitKind[]) => [
      yard(1, StructureKind.Foundry, { queue: [H, ...kinds], queueProgress: 0.1 }),
    ];
    for (const [width, kinds, chips] of [
      [COLUMN, [C, UnitKind.Tender, C], ['CORVETTE ×2', 'TENDER']],
      [COLUMN, [C, S, C], ['CRV ×2', 'SCT']],
      [COLUMN, [C, S, UnitKind.Cruiser], ['CRV', 'SCT', 'CRZ']],
      [CODES, [C, S, C], ['CRV ×2', 'SCT']],
      // Hulls, not classes: two scouts and a cruiser are the three left out.
      [CODES, [C, S, UnitKind.Cruiser, S, C], ['CRV ×2', '+3']],
    ] as const) {
      const world = await production(queue([...kinds]), width);
      try {
        const words = rowWords(world, 0);
        assert.deepEqual(words.slice(-chips.length), [...chips], words.join('|'));
      } finally {
        world.teardown();
      }
    }
  });

  it('counts the yards past its rows in the last one, and a press takes each in turn', async () => {
    const yards = [
      yard(1, StructureKind.Bastion),
      yard(9, StructureKind.Slipway, { queue: [C], queueProgress: 0.5 }),
      yard(4, StructureKind.Foundry, { queue: [H], queueProgress: 0 }),
      yard(5, StructureKind.Foundry),
      yard(6, StructureKind.Foundry, { buildProgress: 0.2 }),
    ];
    const world = await production(yards, COLUMN);
    try {
      assert.equal(rowWords(world, 0)[0], 'BASTION');
      assert.equal(rowWords(world, 1)[0], 'FOUNDRY');
      const soonest = `${Math.ceil(statsFor(C).buildTimeS / 2)}s`;
      assert.deepEqual(rowWords(world, 2), [
        '+3 YARDS',
        soonest,
        '1 running, 1 idle, 1 under construction',
      ]);
      const chart = chartOf(world);
      const last = chart.yardButtons.at(-1)!;
      const taken = [0, 1, 2, 3].map(() => {
        chart.pressBarButton(last.x + 20, last.y + 20);
        return [...chart.selected];
      });
      assert.deepEqual(taken, [[5], [6], [9], [5]], 'round the rest in turn');
    } finally {
      world.teardown();
    }
  });

  it('lists what is not built while a row is spare and the mission lets the player build', async () => {
    const world = await production([yard(1, StructureKind.Bastion)], CODES);
    try {
      assert.deepEqual(rowWords(world, 1), ['FOUNDRY', 'not built']);
      assert.deepEqual(rowWords(world, 2), ['SLIPWAY', 'not built']);
      assert.equal(chartOf(world).yardButtons.length, 1, 'what is not built is no control');
      // And where it withholds the base alone: nothing a yard makes is offered there (#2657).
      for (const ability of ['construction', 'base'] as const) {
        world.chart.setMissionLocks([{ ability, reason: 'withheld' }]);
        world.frame(1);
        assert.deepEqual(rowWords(world, 1), [], ability);
        assert.deepEqual(rowWords(world, 0), ['BASTION', 'withheld', '—'], 'and is not idle');
        assert.doesNotMatch(chartOf(world).yardButtons[0]!.hover!, /page/);
      }
    } finally {
      world.teardown();
    }
    const none = await production([], COLUMN);
    try {
      none.chart.setMissionLocks([{ ability: 'construction', reason: 'withheld' }]);
      none.frame(1);
      assert.deepEqual(rowWords(none, 0), ['NO YARD']);
      assert.deepEqual(column(none), {}, 'and nothing that could not move');
      assert.ok(!visible(none).some((text) => / RUNNING$/.test(text.text)), 'nor a count');
    } finally {
      none.teardown();
    }
  });

  it('selects a yard from its row, which opens the yard’s page, and says so', async () => {
    const world = await production(
      [yard(1, StructureKind.Bastion), yard(2, StructureKind.Foundry)],
      CODES
    );
    try {
      const chart = chartOf(world);
      const row = chart.yardButtons.find((each) => each.label === 'FOUNDRY')!;
      assert.ok(row.h === 36 && row.w >= 44);
      assert.match(row.hover!, /^FOUNDRY: press to select it and open its page/);
      assert.ok(chart.pressBarButton(row.x + row.w / 2, row.y + row.h / 2));
      assert.deepEqual([...chart.selected], [2]);
      assert.equal(chart.activeTab, 'units');
      assert.equal(chart.activePage, StructureKind.Foundry);
      // A placement armed holds the card on its CANCEL key, so the press drops it.
      chart.pendingBuild = StructureKind.Refinery;
      world.frame(1);
      const bastion = chart.yardButtons.find((each) => each.label === 'BASTION')!;
      chart.pressBarButton(bastion.x + 20, bastion.y + 20);
      world.frame(1);
      assert.equal(chart.pendingBuild, null);
      assert.ok(
        barNames(world).some((text) => text.text === UNIT_SHORT[H]),
        'its page is open'
      );
      world.app.resize(1100, 720);
      world.frame(1);
      assert.equal(chart.consoleBlocks().production, undefined);
      assert.deepEqual(chart.yardButtons, [], 'a dropped block takes its controls with it');
    } finally {
      world.teardown();
    }
  });

  it('says what production runs on, where the block has room for the column', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, { queue: [H, H], rally: { x: 600, y: 1600 } }),
      yard(2, StructureKind.Foundry, { x: 600, y: 600, rally: { x: 1600, y: 600 } }),
      yard(3, StructureKind.Slipway),
    ];
    const world = await production(yards, COLUMN, { crystal: 1240 });
    try {
      assert.deepEqual(column(world), {
        BERTHS: '4 / 12 — 2 queued',
        DRAW: '40 / 34 covered',
        CRYSTAL: '1,240 banked',
        RALLY: '2 of 3 yards',
      });
      for (const [id, words] of [
        [1, '1,000 m at 180°'],
        [2, '1,000 m at 090°'],
        [3, 'none set'],
      ] as const) {
        chartOf(world).selected.clear();
        chartOf(world).selected.add(id);
        world.frame(1);
        assert.equal(column(world).RALLY, words, `yard ${id}`);
      }
      // Two yards in hand: the one selected last, whose page is the one open (§9).
      for (const [ids, words, page] of [
        [[1, 2], '1,000 m at 090°', StructureKind.Foundry],
        [[2, 1], '1,000 m at 180°', StructureKind.Bastion],
      ] as const) {
        const chart = chartOf(world);
        chart.selected.clear();
        for (const id of ids) chart.selected.add(id);
        chart.onSelectionChanged();
        world.frame(1);
        assert.equal(chart.activePage, page);
        assert.equal(column(world).RALLY, words, `yards ${ids}`);
      }
      world.chart.applySnapshot({
        ...cannedSnapshot(400),
        structures: yards,
        berths: { used: 12, granted: 12 },
        draw: { capacity: 4, demand: 6, satisfaction: 4 / 6 },
        crystal: 0,
      });
      world.frame(1);
      const short = column(world);
      assert.equal(short.BERTHS, '12 / 12 — full');
      assert.equal(short.DRAW, '4 / 6 short, lines at 67%');
      assert.equal(short.CRYSTAL, 'none banked');
    } finally {
      world.teardown();
    }
    const middle = await production(yards, WORDS);
    try {
      const slot = chartOf(middle).consoleBlocks().production!;
      assert.ok(slot.w >= 392 && slot.w < 580, `${slot.w}`);
      assert.ok(!visible(middle).some((text) => text.text === 'BERTHS'));
      assert.ok(rowWords(middle, 0).includes('building'), 'and still reads in words');
    } finally {
      middle.teardown();
    }
  });

  it('stands a line’s time clear of the queue under it, and both inside the row', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, { queue: [H, H], queueProgress: 0.5 }),
      yard(2, StructureKind.Foundry, { queue: [C, C, S, UnitKind.Cruiser], queueProgress: 0.3 }),
    ];
    for (const width of [CODES, WORDS, COLUMN]) {
      for (const faction of NAVIES) {
        const world = await production(yards, width, {}, faction);
        try {
          const chart = chartOf(world);
          // The capsules, by the box each is filled in.
          const wells = chart.hudGraphics.context.instructions
            .filter((instruction) => instruction.action === 'fill')
            .flatMap(
              (instruction) =>
                (instruction.data as { path?: GraphicsPath }).path?.instructions ?? []
            )
            .filter((step) => (step.action as string) === 'roundRect')
            .map((step) => step.data as number[])
            .filter(([, , , h]) => h === 16);
          chart.yardButtons.forEach((row) => {
            const inRow = ([, y]: number[]): boolean => y! > row.y && y! < row.y + row.h;
            const time = visible(world).find(
              (text) => /^[\d:]+s?$/.test(text.text) && inRow([0, text.y + text.height / 2])
            )!;
            const at = `${faction} at ${width}, ${row.label}`;
            const { top, foot } = emBox(time);
            assert.ok(top >= row.y + 1, `${at}: the time over the row`);
            const queue = wells.filter((box) => inRow(box) && box[0]! >= row.x);
            assert.ok(queue.length > 0, `${at}: the premise, something waits`);
            for (const [, y, , h] of queue) {
              assert.ok(foot <= y! + ROUNDING, `${at}: the time on a capsule`);
              assert.ok(y! + h! <= row.y + row.h - 1, `${at}: a capsule under the row`);
            }
          });
        } finally {
          world.teardown();
        }
      }
    }
  });

  it('stands the column’s eight lines apart, between the rule and the rim', async () => {
    const yards = [yard(1, StructureKind.Bastion, { queue: [H, H] })];
    for (const faction of NAVIES) {
      const world = await production(yards, COLUMN, {}, faction);
      try {
        const { y, h, production: slot } = chartOf(world).consoleBlocks();
        const { kit } = world.chart as unknown as { kit: { inset: number; headH: number } };
        const lines = visible(world)
          .filter((text) => text.x >= slot!.x + 398 && text.y > y + 32)
          .map(emBox)
          .sort((a, b) => a.top - b.top);
        assert.equal(lines.length, 8, 'the premise: four labels, each over its value');
        assert.ok(lines[0]!.top > y + kit.headH, `${faction}: BERTHS on the rule`);
        lines.slice(1).forEach((line, i) => {
          assert.ok(line.top >= lines[i]!.foot - ROUNDING, `${faction}: line ${i + 1} on the last`);
        });
        assert.ok(lines[7]!.foot <= y + h - kit.inset, `${faction}: RALLY's value on the rim`);
      } finally {
        world.teardown();
      }
    }
  });

  it('reads the same words in every navy, each inside its row and clear of the next', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, {
        queue: [UnitKind.AbyssalSubmersible, C, C, S],
        queueProgress: 0.1,
      }),
      yard(2, StructureKind.Foundry, { refit: { kind: RefitKind.Magazine, progress: 0 } }),
      yard(3, StructureKind.Slipway, { buildProgress: 0.5 }),
    ];
    for (const width of [CODES, WORDS, COLUMN]) {
      const seen = new Set<string>();
      for (const faction of NAVIES) {
        const draw = { capacity: 4, demand: 60, satisfaction: 0.07 };
        const world = await production(yards, width, { draw }, faction);
        try {
          const slot = chartOf(world).consoleBlocks().production!;
          const texts = visible(world);
          for (const text of texts) {
            assert.ok(text.x >= slot.x + 10, `${text.text} at ${width}`);
            assert.ok(text.x + text.width <= slot.x + slot.w - 9, `${text.text} at ${width}`);
            for (const other of texts) {
              if (other === text || Math.abs(other.y - text.y) > 6) continue;
              const apart =
                other.x >= text.x + text.width - 1 || text.x >= other.x + other.width - 1;
              assert.ok(apart, `${text.text} over ${other.text} at ${width}`);
            }
          }
          // A refit's line time is its navy's own (docs/systems-progression.md §2).
          const words = [0, 1, 2].map((row) => rowWords(world, row).join('|')).join('\n');
          seen.add(words.replace(/\d+:\d\d/g, 'm:ss'));
        } finally {
          world.teardown();
        }
      }
      assert.equal(seen.size, 1, [...seen].join('\n--\n'));
    }
  });
});

describe('the refits on the Slipway’s page (#1785)', () => {
  /**
   * docs/systems-progression.md §2, the Order's row: "standard on the line —
   * except the one below". So one navy's five cells go to two yards — its
   * Pressure Refit struck at the Bastion, the other four on a Slipway's line —
   * and a refit already running on one line is greyed on every other.
   */
  it('sends each refit to the yard its navy buys it at, and greys one already on a line', async () => {
    type Cell = { label: string; enabled: boolean; refusal?: string };
    const world = await boot();
    try {
      world.chart.setIdentity(0, Faction.Hadron);
      world.conn.setIdentity(0, Faction.Hadron);
      const snapshot = cannedSnapshot();
      snapshot.nodules = 5000;
      snapshot.crystal = 500;
      const bastion = snapshot.structures.find((s) => s.kind === StructureKind.Bastion)!;
      const slipway = {
        ...bastion,
        id: 51,
        kind: StructureKind.Slipway,
        y: bastion.y + 800,
        queue: [],
        queueProgress: 0,
      };
      delete (slipway as { rally?: unknown }).rally;
      snapshot.structures.push(slipway);
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      // A page opens by selection (docs/ui-ux.md §9).
      selectHull(world, slipway);

      const cells = (): Cell[] => (world.chart as unknown as { barButtons: Cell[] }).barButtons;
      const cell = (short: string): Cell => {
        const found = cells().find((c) => c.label === short);
        assert.ok(found !== undefined, `${short} is not on the Slipway's page`);
        return found;
      };
      const press = (short: string): unknown[][] => {
        world.log.calls.length = 0;
        const at = barLabel(world, cell(short).label);
        world.app.canvas.dispatch('pointerdown', {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
        world.frame(1);
        return world.log.calls.filter((c) => c.name === 'onRefit').map((c) => c.args);
      };

      assert.deepEqual(
        press('PRS'),
        [[bastion.id, RefitKind.Pressure]],
        'the chord, at the Bastion'
      );
      const LINE: Array<[string, RefitKind]> = [
        ['PLT', RefitKind.Plate],
        ['DRV', RefitKind.Drive],
        ['MAG', RefitKind.Magazine],
        ['HLD', RefitKind.Hold],
      ];
      for (const [short, kind] of LINE) {
        assert.deepEqual(press(short), [[slipway.id, kind]], `${short}, on the Slipway's line`);
      }

      // A second yard running the Plate: one copy a navy, so PLT greys on the
      // free yard too, with the reason, and the other refits do not.
      snapshot.structures.push({
        ...slipway,
        id: 52,
        x: slipway.x + 600,
        refit: { kind: RefitKind.Plate, progress: 0.3 },
      });
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      assert.equal(cell('PLT').enabled, false, 'the Plate is already on a line');
      assert.equal(
        cell('PLT').refusal,
        'Plate Refit: already on a line — a refit is fleet-wide and bought once'
      );
      assert.equal(cell('DRV').enabled, true, 'and the Drive is still for sale on the free yard');
    } finally {
      world.teardown();
    }
  });
});
