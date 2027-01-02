/**
 * The command card as a set of orders: which cells it keeps when it is offered more
 * than it holds, and what each says under the pointer and when it refuses.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Container, Text } from 'pixi.js';
import {
  Faction,
  FaunaSpecies,
  FOLLOW_FLOOR,
  HarvestThrottle,
  LEDGER_ASSET_RECOVERY_HEADER,
  LEDGER_BAFFLE_HEADER,
  LEDGER_ITEM_NINE_HEADER,
  LEDGER_PROSPECT_HEADER,
  LEDGER_SHIFT_CHANGE_HEADER,
  LEDGER_TOLERANCE_HEADER,
  MovementHoldReason,
  ObjectiveForm,
  ObjectiveStatus,
  priceOf,
  PROLOGUE_SORROWGATE_HEADER,
  ResolutionTier,
  StructureKind,
  structureStatsFor,
  UNIT_STATS,
  UnitKind,
  type Contact,
  type EchoSnapshot,
  type MissionAbility,
  type MovementHold,
  type ObjectiveView,
  type MissionMarker,
  type OwnUnit,
  SIM,
  type MissionView,
} from '@echoes/shared';
import { priceWords } from '../src/game/price.ts';
import {
  dispatchWindow,
  fireResizeObservers,
  HeadlessApplication,
  textContents,
  textSaying,
} from './support/headless.ts';
import { cannedNodes, cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';
import { menuBox } from '../src/game/consoleLayout.ts';
import { UNIT_SHORT, YIELD, yieldToCells } from '../src/game/EchoRenderer.ts';
import { NO_DECOY_TEXT } from '../src/game/dredge.ts';
import { DRESS } from '../src/game/hudDress.ts';
import { kitFor } from '../src/game/hudDressKit.ts';
import { barLabel, barNames, type Booted, boot, selectHull } from './support/rendererSmoke.ts';

type Lift = NonNullable<ObjectiveView['lift']>;

/** Is a command-card cell drawn grey, as a cell that is not enabled is? */
function barGrey(app: HeadlessApplication, label: string): boolean {
  const found: Text[] = [];
  const walk = (node: Container): void => {
    for (const child of node.children) {
      if (!child.visible) continue;
      if (child instanceof Text) {
        if (child.text === label) found.push(child);
      } else {
        walk(child as Container);
      }
    }
  };
  walk(app.stage as unknown as Container);
  assert.equal(found.length, 1, `${label} is not on the command card exactly once`);
  // A greyed key's label is its dress's (docs/ui-ux.md §12.5), so the ink is
  // asked of the dress in force rather than restated here.
  return found[0]!.style.fill === kitFor(DRESS.name).keyInk({ active: false, enabled: false });
}

/**
 * #1589 — a cell reads `REF 300`, and a newcomer had nothing saying what it
 * builds or what a `c` suffix is. docs/ui-ux.md §9: with the pointer on a
 * priced cell, the hint line reads the whole name and the price in words.
 */
describe('a priced cell names what it makes under the pointer (#1589)', () => {
  it('puts the name and the price in words on the hint line, and only while hovered', async () => {
    const world = await boot();
    try {
      world.frame(2);
      const stats = structureStatsFor(StructureKind.Refinery);
      const price = priceOf(stats);
      const line = `${stats.name} — ${priceWords(price)}`;
      assert.equal(textSaying(world.app.stage, line), null, 'the premise: not said unhovered');

      const cell = barLabel(world, 'REF');
      const move = (clientX: number, clientY: number): void =>
        world.app.canvas.dispatch('pointermove', {
          pointerId: 1,
          pointerType: 'mouse',
          clientX,
          clientY,
        });
      move(cell.x, cell.y);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, line) !== null, `the bar never said "${line}"`);

      // Off the card, into the water: the line is the steady one again.
      move(cell.x, 200);
      world.frame(1);
      assert.equal(textSaying(world.app.stage, line), null, 'the line outlived the hover');
    } finally {
      world.teardown();
    }
  });

  it('gives a refusal the line first, with the pointer still on the cell', async () => {
    const world = await boot();
    try {
      // Nothing banked, so every priced cell is greyed and a press is refused.
      const broke = cannedSnapshot();
      broke.nodules = 0;
      world.chart.applySnapshot(broke);
      world.frame(2);
      const stats = structureStatsFor(StructureKind.Refinery);
      const price = priceOf(stats);
      const line = `${stats.name} — ${priceWords(price)}`;
      const cell = barLabel(world, 'REF');
      assert.ok(barGrey(world.app, 'REF'), 'the premise: the cell is greyed');
      const at = { pointerId: 1, pointerType: 'mouse', clientX: cell.x, clientY: cell.y };
      world.app.canvas.dispatch('pointermove', at);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, line) !== null, 'the control: hovered, it is named');

      world.app.canvas.dispatch('pointerdown', { ...at, button: 0 });
      world.frame(1);
      // §7's wording for a price, built by `shortfallLine`.
      const refusal = `${stats.name}: ${price.nodules} nodules short`;
      assert.ok(textSaying(world.app.stage, refusal) !== null, `no "${refusal}" on the bar`);
      assert.equal(textSaying(world.app.stage, line), null, 'the hover line covered the refusal');
    } finally {
      world.teardown();
    }
  });
});

/**
 * #1886 — a hull's code and name say what to call it and not what it is for.
 * docs/ui-ux.md §9: a hull's cell adds its role line from docs/units.md as a
 * clause after the price, the last one, so a window too narrow for it drops
 * what the hull does and keeps what it costs.
 */
describe('a hull cell says what the hull does under the pointer (#1886)', () => {
  // The Consortium's repair hull, on the Foundry page a fresh boot's navy opens.
  const tender = UNIT_STATS[UnitKind.Tender];
  const price = priceOf(tender);
  const named = `${tender.name} — ${priceWords(price)}`;
  const line = `${named}  ·  ${tender.role}`;

  const hoverTender = (world: Awaited<ReturnType<typeof boot>>): void => {
    const tab = barLabel(world, 'FOUNDRY');
    const press = { pointerId: 1, pointerType: 'mouse', button: 0 };
    world.app.canvas.dispatch('pointerdown', { ...press, clientX: tab.x, clientY: tab.y });
    world.app.canvas.dispatch('pointerup', { ...press, clientX: tab.x, clientY: tab.y });
    world.frame(1);
    const cell = barLabel(world, UNIT_SHORT[UnitKind.Tender]);
    world.app.canvas.dispatch('pointermove', {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: cell.x,
      clientY: cell.y,
    });
    world.frame(1);
  };

  it('reads the name, the price and the role line, in that order', async () => {
    const world = await boot();
    try {
      world.frame(2);
      assert.equal(textSaying(world.app.stage, line), null, 'the premise: not said unhovered');
      hoverTender(world);
      assert.ok(textSaying(world.app.stage, line) !== null, `the bar never said "${line}"`);
    } finally {
      world.teardown();
    }
  });

  it('drops the role before the price when the line has no room', async () => {
    const world = await boot();
    try {
      world.chartHost.clientWidth = 800;
      world.chartHost.clientHeight = 1200;
      world.app.resize(800, 1200);
      fireResizeObservers();
      world.chart.setUiScale(2);
      world.frame(2);
      hoverTender(world);
      assert.equal(
        textSaying(world.app.stage, line),
        null,
        'the premise: the whole line does not fit'
      );
      assert.ok(textSaying(world.app.stage, named) !== null, `the price went with the role`);
    } finally {
      world.teardown();
    }
  });
});

/**
 * #815 — the card is offered more than its twelve cells hold, and what went
 * used to be whatever `buildBarModel` pushed last. For any hull carrying
 * torpedoes — ten of them, the Corvette and the Cruiser among them — that was
 * the depth charge, and the card is the mouse's route to every order
 * (docs/ui-ux.md §2).
 *
 * The two halves of the fix are asserted together because either alone leaves
 * the Corvette one cell over: the torpedo count is a readout and leaves the
 * order grid, and what remains yields in the order §9 writes down.
 */
describe('the command card when it is offered more than it holds', () => {
  /** Click a hull on the conn view, the way the attack-move tests do. */
  it('keeps every order a torpedo hull can give, and the count on the selection card', async () => {
    const world = await boot();
    try {
      const corvette = cannedSnapshot().units.find((unit) => unit.torpedoes !== undefined);
      assert.ok(corvette !== undefined, 'the canned match has no hull carrying torpedoes');
      selectHull(world, corvette);

      const lines = textContents(world.app.stage);
      // Eleven orders and the deselect fill the squad page. CHARGE is the
      // order #815 lost; direct rise and dive use the two spare cells.
      for (const label of [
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
        'CHARGE',
        'deselect',
      ]) {
        assert.ok(
          lines.some((line) => line.includes(label)),
          `${label} is not on the card — the yield order dropped an order`
        );
      }

      // The count is still readable, on the block that already carries this
      // hull's numbers rather than on one of twelve order cells: a chip
      // beside its rating on the glass card (docs/ui-ux.md §12.5).
      const torp = (world.chart as unknown as { cardTorp: Text }).cardTorp;
      assert.ok(torp.visible && torp.text === 'TORP 2', 'the count is not on the selection card');
      const cells = (world.chart as unknown as { barButtons: Array<{ label: string }> }).barButtons;
      assert.ok(
        !cells.some((cell) => cell.label.startsWith('TORP')),
        'TORP is still holding a command cell'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1260. CHARGE drops into the band below the hull's own depth — the test
   * `Match.orderDepthCharge` makes — not one rung down from where the hull is
   * headed. A Mid-Water hull's charge went to the duct's 1,200 m, inside its
   * own band, and the server refused it; mid-dive, the rung came off the
   * ordered depth.
   */
  it('sets a charge to the station of the band under the hull, wherever it is headed', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      // Refitted to PR-3, so the rating carries every charge below and this
      // test asks only where the charge is set; #1268's case is the next one.
      corvette.pressureRating = 3;
      const charge = (depth: number, depthOrder?: number): unknown => {
        corvette.depth = depth;
        corvette.depthOrder = depthOrder;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        return world.log.first('onDepthCharge')?.[1];
      };
      assert.equal(charge(900), 2400, "a Mid-Water hull's charge is set to 2,400 m, not the duct");
      assert.equal(charge(300), 1000, "a Shelf hull's charge is set to Mid-Water's 1,000 m");
      assert.equal(charge(900, 2400), 2400, 'mid-dive, from the band the hull is in');
      assert.equal(charge(2400), undefined, 'and from the Abyssal there is no band below');

      // And the cell prints that depth and its band before the press (#1754):
      // the band a charge must cross, read off the instrument.
      const printed = (depth: number): string | undefined => {
        corvette.depth = depth;
        corvette.depthOrder = undefined;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.frame(1);
        return textContents(world.app.stage).find((line) => / m (SHELF|MID|ABYSS)$/.test(line));
      };
      assert.equal(printed(300), '1,000 m MID', 'from the Shelf, Mid-Water at 1,000 m');
      assert.equal(printed(900), '2,400 m ABYSS', 'from Mid-Water, the Abyssal at 2,400 m');
      assert.equal(printed(2400), undefined, 'and from the Abyssal, nothing');

      // The button greys on the same test: lit mid-dive, where a press fires,
      // and grey from the Abyssal, where a press does nothing.
      const pressed = (depth: number, depthOrder?: number): { grey: boolean; set: unknown } => {
        corvette.depth = depth;
        corvette.depthOrder = depthOrder;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.log.calls.length = 0;
        const grey = barGrey(world.app, 'CHARGE');
        const cell = barLabel(world, 'CHARGE');
        world.app.canvas.dispatch('pointerdown', {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: cell.x,
          clientY: cell.y,
        });
        world.frame(1);
        return { grey, set: world.log.first('onDepthCharge')?.[1] };
      };
      assert.deepEqual(
        pressed(900, 2400),
        { grey: false, set: 2400 },
        'the button is lit and fires mid-dive, from the band the hull is in'
      );
      assert.deepEqual(
        pressed(2400),
        { grey: true, set: undefined },
        'and is grey from the Abyssal, where a press does nothing'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1268. A charge carries its dropper's rating, and the server refuses one
   * set past it, so CHARGE greys on the same shared test (`depthChargeCarries`)
   * and says why. The rating is the server's, refits counted: the same hull
   * refitted to PR-3 drops.
   */
  it("greys CHARGE where the hull's rating cannot carry the charge, and says why", async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      assert.equal(corvette.pressureRating, 2, 'the canned Corvette is PR-2');
      const pressed = (depth: number, rating: number): { grey: boolean; set: unknown } => {
        corvette.depth = depth;
        corvette.pressureRating = rating;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.log.calls.length = 0;
        const grey = barGrey(world.app, 'CHARGE');
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        world.frame(1);
        return { grey, set: world.log.first('onDepthCharge')?.[1] };
      };

      assert.deepEqual(
        pressed(900, 2),
        { grey: true, set: undefined },
        "a PR-2 hull's charge into the Abyssal is greyed, and the key sends nothing"
      );
      assert.ok(
        textContents(world.app.stage).some((line) =>
          line.includes('CHARGE: a PR-2 charge implodes before 2,400 m')
        ),
        'the refusal names the rating and the depth'
      );
      assert.deepEqual(
        pressed(300, 2),
        { grey: false, set: 1000 },
        'the same hull on the Shelf still drops into Mid-Water, which it is rated for'
      );
      assert.deepEqual(
        pressed(900, 3),
        { grey: false, set: 2400 },
        'and refitted to PR-3 it drops into the Abyssal'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1994. `C` with the pointer on a classified hull or structure sets the
   * charge to that contact's depth, since a structure on a 1,500 m floor sits
   * under no band station; off a contact, on fauna, and from the button the
   * station holds. The server's two tests still decide (`Match.orderDepthCharge`),
   * so a contact in the dropper's own band is refused with the reason, and
   * CHARGE's second line prints the depth the key would set.
   */
  it("sets a charge to the depth of the contact under the pointer, on the server's tests", async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      corvette.pressureRating = 3;
      // Alone, so the click that selects it can land on no other hull.
      snapshot.units = [corvette];
      const byId = (id: number) => snapshot.contacts.find((c) => c.id === id)!;
      const hull = byId(104); // a Tier 4 Corvette at 2,400 m
      const turret = byId(105); // a Tier 3 Sentinel Turret at 1,100 m
      const draymaw = byId(106); // a Tier 3 fauna contact at 2,600 m
      const bearing = byId(102); // a Tier 2 return, which earns no depth
      hull.depth = 2200;

      const aimAt = (
        depth: number,
        on: { x: number; y: number; depth?: number } | null
      ): { set: unknown; line: string | undefined; grey: boolean } => {
        corvette.depth = depth;
        corvette.depthOrder = undefined;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        const target = on ?? { x: corvette.x + 900, y: corvette.y + 900, depth };
        world.chart.focusOn(target.x, target.y);
        world.frame(2);
        const at = world.conn.projectPoint(target.x, target.y, target.depth ?? null);
        assert.ok(at.visible, 'the camera is looking at the point the pointer rests on');
        world.app.canvas.dispatch('pointermove', { clientX: at.x, clientY: at.y, buttons: 0 });
        world.frame(1);
        const grey = barGrey(world.app, 'CHARGE');
        const line = textContents(world.app.stage).find((text) =>
          / m (SHELF|MID|ABYSS)$/.test(text)
        );
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        world.frame(1);
        return { set: world.log.first('onDepthCharge')?.[1], line, grey };
      };

      assert.deepEqual(
        aimAt(300, hull),
        { set: 2200, line: '2,200 m ABYSS', grey: false },
        "from the Shelf, on a hull at 2,200 m, the charge is set to the hull's depth"
      );
      assert.deepEqual(
        aimAt(300, turret),
        { set: 1100, line: '1,100 m MID', grey: false },
        'on a structure, to the structure'
      );
      assert.deepEqual(
        aimAt(300, null),
        { set: 1000, line: '1,000 m MID', grey: false },
        'off any contact, the station of the band below'
      );
      assert.deepEqual(
        aimAt(300, draymaw),
        { set: 1000, line: '1,000 m MID', grey: false },
        'and on fauna too: a charge is never spent on a fish'
      );
      assert.deepEqual(
        aimAt(300, bearing),
        { set: 1000, line: '1,000 m MID', grey: false },
        'and on a Tier 2 return, which carries no earned depth'
      );

      const inBand = aimAt(900, turret);
      assert.deepEqual(
        inBand,
        { set: undefined, line: '1,100 m MID', grey: true },
        "a Mid-Water hull's charge on a Mid-Water turret is refused, and the cell greys"
      );
      assert.ok(
        textContents(world.app.stage).some((text) =>
          text.includes("CHARGE: contact at 1,100 m is in this hull's band")
        ),
        'the refusal says the contact shares the band'
      );

      corvette.pressureRating = 2;
      assert.deepEqual(
        aimAt(300, hull),
        { set: undefined, line: '2,200 m ABYSS', grey: true },
        'a PR-2 charge set to a hull at 2,200 m is refused on its rating'
      );
      assert.ok(
        textContents(world.app.stage).some((text) =>
          text.includes('CHARGE: a PR-2 charge implodes before 2,200 m')
        ),
        'and the refusal names the rating and the depth'
      );

      // MENU stands on the water (docs/ui-ux.md §12.5), and no aim goes through
      // it: the pointer on it is on the console, so the station holds. The hull
      // is drawn on MENU's own left edge, in reach from either side of it.
      corvette.pressureRating = 3;
      aimAt(300, hull);
      const menu = menuBox(1280, 720);
      const chart = world.chart as unknown as { project(x: number, y: number): object | null };
      const drawn = mock.method(chart, 'project', (x: number, y: number) =>
        x === hull.x && y === hull.y
          ? { x: menu.x, y: menu.y + 22, visible: true, pxPerM: 1 }
          : null
      );
      try {
        const setFrom = (x: number): unknown => {
          const at = { clientX: x, clientY: menu.y + 22, buttons: 0 };
          world.app.canvas.dispatch('pointermove', at);
          world.log.calls.length = 0;
          dispatchWindow('keydown', { code: 'KeyC' });
          dispatchWindow('keyup', { code: 'KeyC' });
          return world.log.first('onDepthCharge')?.[1];
        };
        assert.equal(setFrom(menu.x - 3), 2200, 'beside MENU, the hull');
        assert.equal(setFrom(menu.x + 3), 1000, 'on MENU, the station');
      } finally {
        drawn.mock.restore();
      }
    } finally {
      world.teardown();
    }
  });

  /**
   * #1363. Only a hull with a gun carries the noisemaker suite (`spawnUnit`'s
   * `attackDamage > 0`), and a missing `decoyCooldownS` read as "ready" for a
   * hull without one, so DECOY lit for a Harvester or a Weaver and the press
   * sent what the server drops without a word. §7 wants it greyed with a
   * reason; the Corvette is the control, and a mixed selection sends only the
   * hull that has the suite.
   */
  it('greys DECOY with a reason when no selected hull carries the suite', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const [corvette, weaver, harvester] = [11, 12, 13].map((id) =>
        snapshot.units.find((unit) => unit.id === id)!
      );
      weaver!.kind = UnitKind.Weaver;
      weaver!.silentRunning = false;
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);

      const pressed = (
        hulls: Array<{ x: number; y: number; depth: number }>
      ): { grey: boolean; sent: unknown; said: boolean } => {
        hulls.forEach((hull, i) => selectHull(world, hull, i > 0));
        world.log.calls.length = 0;
        const grey = barGrey(world.app, 'DECOY');
        const cell = barLabel(world, 'DECOY');
        world.app.canvas.dispatch('pointerdown', {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: cell.x,
          clientY: cell.y,
        });
        world.frame(1);
        const said = textSaying(world.app.stage, NO_DECOY_TEXT) !== null;
        const sent = world.log.first('onDeployNoisemaker')?.[0];
        return { grey, sent, said };
      };

      for (const [name, hull] of [
        ['a Harvester', harvester!],
        ['a Weaver', weaver!],
      ] as const) {
        assert.deepEqual(
          pressed([hull]),
          { grey: true, sent: undefined, said: true },
          `DECOY is live for ${name}, or its press said nothing`
        );
        // The key is the same refusal, not a second route around it.
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyN' });
        dispatchWindow('keyup', { code: 'KeyN' });
        assert.equal(world.log.first('onDeployNoisemaker'), undefined, `N sent ${name}'s decoy`);
      }
      // The hint bar holds a refusal for a few seconds of wall clock, so the
      // lit presses below are read by what they send, not by what it says.
      assert.deepEqual(
        { ...pressed([corvette!]), said: undefined },
        { grey: false, sent: [11], said: undefined },
        "the Corvette's suite is ready, and the press drops it"
      );
      assert.deepEqual(
        { ...pressed([harvester!, corvette!]), said: undefined },
        { grey: false, sent: [11], said: undefined },
        'a mixed selection lights DECOY and sends only the hull with the suite'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * docs/ui-ux.md §7: an action a mission withholds greys "with a reason
   * attached", never silently. ENGAGE took that fix alone (#989), and PING
   * was still greyed with nothing to say when pressed (#1721), with MINE and
   * SCREEN as silent beside it. So the property is held over every ability
   * and every cell rather than one more case: a cell a lock greys refuses
   * with that lock's reason, and a press says it and sends nothing.
   *
   * Two pages, because a lock can only grey what is drawn: the squad page of
   * a PR-3 Corvette given a magazine of decoys (so SCREEN is on it), and the
   * build page with nothing selected. The record lists every ability, so a new one
   * fails type-check here until it is added.
   */
  it('says the lock when a cell a mission lock greys is pressed', async () => {
    const abilities = Object.keys({
      weapons: true,
      torpedoes: true,
      mines: true,
      depthCharges: true,
      noisemakers: true,
      activeSonar: true,
      construction: true,
      base: true,
    } satisfies Record<MissionAbility, true>) as MissionAbility[];
    type Cell = { label: string; enabled: boolean; refusal?: string; reason?: string };
    const model = (world: Booted): Cell[] =>
      (world.chart as unknown as { buildBarModel(): Cell[] }).buildBarModel();

    const greyed: Record<string, string[]> = {};
    for (const ability of abilities) {
      for (const page of ['squad', 'build'] as const) {
        const world = await boot();
        try {
          const snapshot = cannedSnapshot();
          const corvette = snapshot.units.find((unit) => unit.id === 11)!;
          corvette.decoys = 3;
          // PR-3, so a charge reaches the band below and CHARGE is live
          // until the lock greys it, not greyed already by the rating.
          corvette.pressureRating = 3;
          world.chart.applySnapshot(snapshot);
          world.conn.applySnapshot(snapshot);
          world.frame(1);
          if (page === 'squad') selectHull(world, corvette);

          const open = new Map(model(world).map((cell) => [cell.label, cell.enabled]));
          const reason = `withheld by the mission — ${ability}`;
          world.chart.setMissionLocks([{ ability, reason }]);
          world.frame(1);
          const dead = model(world).filter(
            (cell) => open.get(cell.label) === true && !cell.enabled
          );
          for (const cell of dead) {
            assert.equal(
              cell.refusal,
              reason,
              `${cell.label} greys under ${ability} with no reason`
            );
            // §7's key line (#2182): the key says `withheld`, the word the
            // panel's list uses, and the press says the lock's own words.
            assert.equal(cell.reason, 'withheld', `${cell.label} greys under ${ability} unsaid`);
          }
          if (dead.length > 0) {
            assert.ok(
              textSaying(world.app.stage, 'withheld') !== null,
              `no greyed key under ${ability} draws its line`
            );
          }

          // Each press through the pointer, with its own words, so a reason
          // still standing from the cell before cannot answer for this one.
          for (const cell of dead) {
            const words = `${reason} (${cell.label})`;
            world.chart.setMissionLocks([{ ability, reason: words }]);
            world.frame(1);
            world.log.calls.length = 0;
            const at = barLabel(world, cell.label);
            world.app.canvas.dispatch('pointerdown', {
              button: 0,
              pointerId: 1,
              pointerType: 'mouse',
              clientX: at.x,
              clientY: at.y,
            });
            world.frame(1);
            assert.ok(
              textSaying(world.app.stage, words) !== null,
              `a press on ${cell.label} under ${ability} said nothing`
            );
            assert.deepEqual(
              world.log.calls.map((call) => call.name),
              ['onInterfaceCue'],
              `a press on ${cell.label} under ${ability} sent an order, or no refusal cue`
            );
          }
          if (dead.length > 0) greyed[`${ability} · ${page}`] = dead.map((cell) => cell.label);
        } finally {
          world.teardown();
        }
      }
    }
    // The premise: the locks reached the cells this test is about, so a
    // property that held only because nothing greyed is not mistaken for one.
    assert.deepEqual(greyed, {
      'weapons · squad': ['ENGAGE'],
      'mines · squad': ['MINE'],
      'depthCharges · squad': ['CHARGE'],
      'noisemakers · squad': ['DECOY', 'SCREEN 3'],
      'activeSonar · squad': ['PING'],
    });
  });

  /**
   * docs/ui-ux.md §7 again, over every cause rather than the mission's: a cell
   * greys "with a reason attached", never silently. The locks were fixed twice
   * (#989, #1721) and SCREEN still greyed between decoys with nothing to say
   * (#1732), beside an empty magazine, a recharging DECOY, ENGAGE over
   * harvesters and a squad page with nothing selected. So every drawn cell
   * that greys, in each state below, carries a refusal, and a press says it
   * and sends no order.
   *
   * The states are the causes the card greys on: nothing selected on the
   * squad page (a mission that withholds construction leaves only that page),
   * a Harvester, a Corvette whose suite recharges with its magazine empty,
   * and one between decoys.
   */
  it('says why when any greyed command-card cell is pressed', async () => {
    type Cell = { label: string; enabled: boolean; refusal?: string };
    const states: Array<{
      name: string;
      setup(world: Booted, units: Map<number, OwnUnit>): void;
    }> = [
      {
        name: 'nothing selected, construction withheld',
        setup: (world) => {
          world.chart.setMissionLocks([
            { ability: 'construction', reason: 'withheld by the mission' },
          ]);
        },
      },
      { name: 'a Harvester', setup: (world, units) => selectHull(world, units.get(13)!) },
      {
        name: 'a Corvette recharging, magazine empty',
        setup: (world, units) => selectHull(world, units.get(11)!),
      },
      {
        name: 'a Corvette between decoys',
        setup: (world, units) => selectHull(world, units.get(11)!),
      },
    ];

    const greyed: Record<string, string[]> = {};
    for (const state of states) {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        const corvette = snapshot.units.find((unit) => unit.id === 11)!;
        if (state.name === 'a Corvette recharging, magazine empty') {
          corvette.decoyCooldownS = 7.2;
          corvette.decoys = 0;
        } else if (state.name === 'a Corvette between decoys') {
          corvette.decoys = 3;
          corvette.decoyLayCooldownS = 2.1;
        }
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        state.setup(world, new Map(snapshot.units.map((unit) => [unit.id, unit])));
        world.frame(1);

        // The drawn cells, not the model: a cell the card yielded cannot be
        // pressed, and the tab strip's are always lit.
        const drawn = (world.chart as unknown as { barButtons: Cell[] }).barButtons;
        const dead = drawn.filter((cell) => !cell.enabled);
        for (const cell of dead) {
          assert.ok(
            (cell.refusal ?? '').length > 0,
            `${cell.label} greys with no reason (${state.name})`
          );
        }
        for (const cell of dead) {
          world.log.calls.length = 0;
          const at = barLabel(world, cell.label);
          world.app.canvas.dispatch('pointerdown', {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
          world.frame(1);
          assert.ok(
            textSaying(world.app.stage, cell.refusal!) !== null,
            `a press on ${cell.label} said nothing (${state.name})`
          );
          assert.deepEqual(
            world.log.calls.map((call) => [call.name, ...call.args]),
            [['onInterfaceCue', 'refused']],
            `a press on ${cell.label} sent an order, or no refusal cue (${state.name})`
          );
        }
        if (state.name === 'a Corvette recharging, magazine empty') {
          // `N` is the same refusal as the cell, not a silent drop beside it.
          world.log.calls.length = 0;
          dispatchWindow('keydown', { code: 'KeyN' });
          dispatchWindow('keyup', { code: 'KeyN' });
          world.frame(1);
          assert.ok(
            textSaying(world.app.stage, 'DECOY: the suite is recharging — ready in 8 s') !== null,
            'N refused a recharging decoy without its words'
          );
          assert.deepEqual(
            world.log.calls.map((call) => [call.name, ...call.args]),
            [['onInterfaceCue', 'refused']],
            'N sent a recharging decoy, or refused without a cue'
          );
        }
        greyed[state.name] = dead.map((cell) => cell.label);
      } finally {
        world.teardown();
      }
    }
    // The premise: each state greys the cells it is here for, so the property
    // is not held by a card that greyed nothing.
    assert.deepEqual(greyed, {
      'nothing selected, construction withheld': [
        'SILENT',
        'DRIVE OFF',
        'PING',
        'RISE',
        'DIVE',
        'ENGAGE',
        'STOP',
        'HOLD',
      ],
      // A lone Harvester carries no gun, so it has no suite, no mine, no charge
      // and no shot. The Corvettes' CHARGE is their PR-2 charge's implosion.
      'a Harvester': ['ENGAGE', 'DECOY', 'MINE', 'CHARGE'],
      'a Corvette recharging, magazine empty': ['DECOY', 'SCREEN 0', 'CHARGE'],
      'a Corvette between decoys': ['SCREEN 3', 'CHARGE'],
    });
  });

  /**
   * docs/invariants.md row 51. The grey is a promise about the press: a lit
   * ordnance cell sends its order and a grey one sends none. DECOY and SCREEN
   * once read the first hull while their orders searched the whole selection
   * (#1735), so a recharging Corvette selected beside a ready hull greyed a
   * cell whose order would have worked. The states are mixed selections, the
   * input that tells "the first hull" from "the hulls the order uses".
   */
  it('lights an ordnance cell exactly when a press sends its order, over a mixed selection', async () => {
    type Cell = { label: string; enabled: boolean; refusal?: string; action(): void };
    const ORDERS = ['onDeployNoisemaker', 'onLayDecoy', 'onLayMine', 'onDepthCharge'];
    const ORDNANCE = /^(DECOY|SCREEN|MINE|CHARGE)\b/;
    type Hull = Pick<OwnUnit, 'decoyCooldownS' | 'decoys' | 'decoyLayCooldownS'>;
    // Hull 11, a Corvette, comes first in the snapshot and so first in the
    // selection; hull 14, an Abyssal Submersible, carries the suite too.
    const states: Array<{ name: string; corvette: Hull; sub: Hull; expect: unknown }> = [
      {
        name: 'a recharging, empty Corvette beside a ready Submersible',
        corvette: { decoyCooldownS: 7.2, decoys: 0 },
        sub: { decoys: 3 },
        expect: {
          DECOY: { enabled: true, sent: [[14]] },
          'SCREEN 3': { enabled: true, sent: [14] },
        },
      },
      {
        name: 'a rack on the second hull only',
        corvette: {},
        sub: { decoys: 2 },
        expect: {
          DECOY: { enabled: true, sent: [[11, 14]] },
          'SCREEN 2': { enabled: true, sent: [14] },
        },
      },
      {
        name: 'both recharging, both between decoys',
        corvette: { decoyCooldownS: 7.2, decoys: 2, decoyLayCooldownS: 4 },
        sub: { decoyCooldownS: 3.1, decoys: 3, decoyLayCooldownS: 1.2 },
        expect: {
          DECOY: {
            enabled: false,
            refusal: 'DECOY: the suite is recharging — ready in 4 s',
          },
          'SCREEN 3': { enabled: false, refusal: 'SCREEN: next decoy in 2 s' },
        },
      },
      {
        name: 'both magazines empty',
        corvette: { decoys: 0 },
        sub: { decoys: 0, decoyLayCooldownS: 1.2 },
        expect: {
          DECOY: { enabled: true, sent: [[11, 14]] },
          'SCREEN 0': {
            enabled: false,
            refusal: 'SCREEN: magazine empty — rearm at a Bastion or a Foundry',
          },
        },
      },
    ];

    for (const state of states) {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        const corvette = snapshot.units.find((unit) => unit.id === 11)!;
        const sub = snapshot.units.find((unit) => unit.id === 14)!;
        Object.assign(corvette, state.corvette);
        Object.assign(sub, state.sub);
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        selectHull(world, sub, true);

        const drawn = (world.chart as unknown as { barButtons: Cell[] }).barButtons.filter((cell) =>
          ORDNANCE.test(cell.label)
        );
        const seen: Record<string, unknown> = {};
        for (const cell of drawn) {
          world.log.calls.length = 0;
          const at = barLabel(world, cell.label);
          world.app.canvas.dispatch('pointerdown', {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
          world.frame(1);
          const orders = world.log.calls.filter((call) => ORDERS.includes(call.name));
          // The property, over every ordnance cell the card drew.
          assert.equal(
            orders.length > 0,
            cell.enabled,
            `${cell.label} is ${cell.enabled ? 'lit' : 'grey'} but a press ` +
              `${orders.length > 0 ? 'sent' : 'sent nothing'} (${state.name})`
          );
          if (!cell.enabled) {
            assert.ok(
              textSaying(world.app.stage, cell.refusal ?? '\u0000') !== null,
              `a press on ${cell.label} did not say why (${state.name})`
            );
            // A grey press never reaches the order, so the press alone cannot
            // tell a true grey from a false one. Run the order past the grey:
            // it must find no hull to send either.
            world.log.calls.length = 0;
            cell.action();
            assert.deepEqual(
              world.log.calls.filter((call) => ORDERS.includes(call.name)),
              [],
              `${cell.label} greys, but its order sends (${state.name})`
            );
          }
          if (/^(DECOY|SCREEN)/.test(cell.label)) {
            seen[cell.label] = cell.enabled
              ? { enabled: true, sent: orders[0]!.args }
              : { enabled: false, refusal: cell.refusal };
          }
        }
        assert.deepEqual(seen, state.expect, state.name);
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * The selection §9 names, offering more than the card holds: a screen hull,
   * a transport and a harvester make fifteen entries, so three have to yield —
   * and it is the deselect, the one entry whose loss costs nothing (a click on
   * empty water does the same), while `SCREEN` and `LAND`, which nothing but
   * the card reaches, both stay. Since Dive, Rise and Follow left the page
   * (#1132) a torpedo hull alone fits with room, so this is the case that
   * still makes the yield order decide anything. The restored depth shortcuts
   * yield before these existing mouse routes.
   */
  it('yields deselect and depth shortcuts before existing mixed-selection orders', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const [screen, transport, harvester] = [11, 12, 13].map((id) =>
        snapshot.units.find((unit) => unit.id === id)!
      );
      // The Corvette carries a magazine of decoys, the scout a hold: the two
      // only-route entries, on the canned match's own hulls.
      screen!.decoys = 3;
      transport!.hold = { used: 0, berths: 4 };
      transport!.holding = false;
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      selectHull(world, screen!);
      selectHull(world, transport!, true);
      selectHull(world, harvester!, true);

      const lines = textContents(world.app.stage);
      for (const label of ['SCREEN 3', 'LAND 0/4', 'THR', 'DECOY', 'MINE', 'CHARGE']) {
        assert.ok(
          lines.some((line) => line.includes(label)),
          `${label} is not on the card — the yield order dropped the wrong entry`
        );
      }
      assert.ok(
        !lines.some((line) => line.trim() === 'deselect'),
        'the deselect is still on a card that was offered fifteen'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * The mixed-selection page now has a push order that disagrees with its
   * ranks. Keep the property pinned independently of that page: fourteen
   * offers with the two only-route entries pushed last, so keeping whatever
   * was pushed first would drop both.
   */
  it('yields lowest rank first, and the later of two equals, whatever the push order', () => {
    const entry = (label: string, yieldRank?: number) => ({ label, yieldRank });
    const model = [
      entry('situational, first', YIELD.SITUATIONAL),
      ...Array.from({ length: 9 }, (_, i) => entry(`core ${i}`)),
      entry('deselect', YIELD.DESELECT),
      entry('situational, second', YIELD.SITUATIONAL),
      entry('screen', YIELD.ONLY_ROUTE),
      entry('land', YIELD.ONLY_ROUTE),
    ];
    assert.deepEqual(
      yieldToCells(model, 12).map((kept) => kept.label),
      model
        .map((offered) => offered.label)
        .filter((label) => label !== 'deselect' && label !== 'situational, second'),
      'the deselect goes first, then the later situational entry, and the rest keep their order'
    );
    assert.equal(
      yieldToCells(model.slice(0, 12), 12).length,
      12,
      'a card that fits yields nothing'
    );
  });

  /**
   * The other half of the same argument, and the half #776 and #820 report:
   * a navy's roster is nineteen offers against twelve cells, so yielding by
   * rank is not enough — three of the four navies lost every Slipway hull.
   * §9's answer is the page, and the strip is where a page is reached.
   */
  it('gives each yard a tab, and the Harvester the Bastion’s page', async () => {
    const world = await boot();
    try {
      // Trimmed, because the assertions below match a tab exactly. Retired
      // tabs are already out: `textContents` walks visibility since #826,
      // which is the rule this test copied by hand before it did.
      const strip = (): string[] => barNames(world).map((text) => text.text.trim());
      world.frame(2);

      // FOUNDRY and SLIPWAY are the tabs, in place of the one UNITS tab,
      // because they are the two yards a commander may not have.
      for (const tab of ['BUILD', 'FOUNDRY', 'SLIPWAY']) {
        assert.ok(strip().includes(tab), `${tab} is not on the tab strip`);
      }
      assert.ok(!strip().includes('UNITS'), 'the single UNITS tab is still there');

      // The canned base is a Bastion and a half-built Refinery, so no yard
      // stands: the Bastion's page is the one with anything live on it, and
      // reaching it is what selecting the Bastion does (§9, "A page opens by
      // selection").
      const bastion = cannedSnapshot().structures.find(
        (structure) => structure.kind === StructureKind.Bastion
      );
      assert.ok(bastion !== undefined, 'the canned match has no Bastion to select');
      selectHull(world, bastion);

      assert.ok(
        strip().includes('HRV'),
        'selecting the Bastion did not open the page its Harvester sits on'
      );
      assert.ok(
        strip().includes('BASTION'),
        'the open page has no tab lit for it — the strip is lying about what the card shows'
      );

      // The page really is one line's rather than the flat roster. The shared
      // suite pins §9's figures against `productionPageFor`; this pins the
      // card against the renderer's own `pageRoster`, so the two cannot drift
      // apart in silence.
      // Foundry hulls that survived the old flat roster's yield, which is what
      // makes them the ones worth asserting: a regression to flat puts them
      // back on this card. A Slipway hull or the Derrick would be absent under
      // that regression too, so they would prove nothing here.
      for (const elsewhere of ['SCT', 'CRV']) {
        assert.ok(
          !strip().includes(elsewhere),
          `${elsewhere} is on the Bastion's page — the card is not paging`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('opens the page of the production structure selected last', async () => {
    const world = await boot();
    try {
      const strip = (): string[] => barNames(world).map((text) => text.text.trim());
      const snapshot = cannedSnapshot();
      const bastion = snapshot.structures.find(
        (structure) => structure.kind === StructureKind.Bastion
      );
      assert.ok(bastion !== undefined, 'the canned match has no Bastion to select');
      const foundry = {
        ...bastion,
        id: 999_001,
        kind: StructureKind.Foundry,
        x: bastion.x + 100,
      };
      const withFoundry = { ...snapshot, structures: [...snapshot.structures, foundry] };
      world.chart.applySnapshot(withFoundry);
      world.conn.applySnapshot(withFoundry);
      world.frame(2);

      selectHull(world, bastion);
      selectHull(world, foundry, true);

      assert.ok(
        strip().includes('SCT'),
        'shift-selecting a Foundry after a Bastion did not open the Foundry page'
      );
      assert.ok(
        !strip().includes('HRV'),
        'the Bastion page stayed open after a later production structure was selected'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * The strip grew from three tabs to as many as five, and it stands in the
   * command card's head, which is no wider for it ("the tabs and MENU on the
   * glass" holds how they share it). §11's 200% is where a HUD unit is most
   * expensive.
   *
   * Five is the real worst case and it takes a mixed selection to reach: the
   * structure branch of the auto-open wins, so a Bastion *and* a hull gives
   * BUILD, both yards, the Bastion's own tab, and SQUAD.
   */
  it('keeps the widest tab strip inside its card at 200%', async () => {
    const world = await boot();
    try {
      // Select at 100%, where the projection the click relies on is the one
      // the other tests use, then scale — the strip is laid out per frame, so
      // the scale is what is under test rather than the click.
      const bastion = cannedSnapshot().structures.find(
        (structure) => structure.kind === StructureKind.Bastion
      );
      assert.ok(bastion !== undefined, 'the canned match has no Bastion to select');
      const hull = cannedSnapshot().units.find((unit) => unit.torpedoes !== undefined);
      assert.ok(hull !== undefined, 'the canned match has no hull to add to the selection');
      selectHull(world, bastion);
      selectHull(world, hull, true);
      world.chart.setUiScale(2);
      world.frame(2);

      const spans = new Map<string, { left: number; right: number }>();
      // Not `textContents`: this one wants each label's span, not its string.
      // It prunes for the same reason (#826) — a hidden panel's labels are not
      // on the bar, and checking only `node.visible` would walk into one.
      const walk = (node: Container): void => {
        if (!node.visible) return;
        if (node instanceof Text) {
          spans.set(node.text, { left: node.x, right: node.x + node.width });
        }
        for (const child of node.children) walk(child as Container);
      };
      walk(world.app.stage as unknown as Container);

      assert.ok(spans.has('MENU'), 'the MENU door is not on screen');
      const card = (
        world.chart as unknown as { consoleBlocks(): { commands: { x: number; w: number } } }
      ).consoleBlocks().commands;
      let end = card.x;
      for (const name of ['BUILD', 'FOUNDRY', 'SLIPWAY', 'BASTION', 'SQUAD']) {
        const span = spans.get(name);
        assert.ok(span !== undefined, `${name} is not on the tab strip`);
        assert.ok(span.left > end, `${name} runs into what stands before it at 200%`);
        end = span.right;
      }
      assert.ok(end < card.x + card.w, 'the strip has outgrown its card at 200%');
    } finally {
      world.teardown();
    }
  });
});

it('shows a selected lift’s work instead of mineral cargo, including in a mixed column', async () => {
  const world = await boot();
  try {
    const snapshot = cannedSnapshot();
    const barge = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
    barge.callsign = 'Lift Two';
    world.chart.applySnapshot(snapshot);
    selectHull(world, barge);
    const show = (phase: 'waiting' | 'loaded') => {
      world.chart.setMissionMarkers({
        missionId: LEDGER_ASSET_RECOVERY_HEADER.id,
        tick: snapshot.tick,
        markers: [],
        objectives: [
          {
            id: 'asset-181',
            text: 'Recover the frame.',
            status: ObjectiveStatus.Pending,
            lift: { callsign: 'Lift Two', phase },
          },
        ],
        locks: [],
        held: [],
        sigBudget: 65,
        debtS: 0,
      });
      world.frame(1);
    };
    show('waiting');
    assert.ok(textSaying(world.app.stage, 'Working Edge'));
    assert.equal(textSaying(world.app.stage, 'cargo 220'), null);
    show('loaded');
    assert.ok(textSaying(world.app.stage, 'LOADED'));
    selectHull(
      world,
      snapshot.units.find((u) => u.kind === UnitKind.LightScout)!,
      true
    );
    assert.match(textSaying(world.app.stage, 'Rail Head') ?? '', /Lift Two.*Rail Head/);
    assert.equal(textSaying(world.app.stage, 'node/move'), null);
  } finally {
    world.teardown();
  }
});

describe('the casting on the hint line and the card (#2576)', () => {
  it('says how the pour stands, then where the casting goes, and never what a miner carries', async () => {
    // docs/mission-tolerance.md §3. The barge read `harvester [standard] 0 cargo · RMB
    // node/move` through the pour and with the casting aboard.
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const barge = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
      barge.callsign = 'Casting Barge';
      const hint = () => (world.chart as unknown as { hintLine(): string }).hintLine();
      const state = () => {
        const card = world.chart as unknown as { cardStateWords: Text; cardStateGloss: Text };
        return `${card.cardStateWords.text} ${card.cardStateGloss.text}`;
      };
      const show = (lift: Partial<Lift>, set = ObjectiveStatus.Pending) => {
        world.chart.applySnapshot(snapshot);
        world.chart.setMissionMarkers({
          missionId: LEDGER_TOLERANCE_HEADER.id,
          tick: snapshot.tick,
          markers: [],
          objectives: [
            {
              id: 'the-casting',
              text: 'Pour the casting.',
              status: lift.phase === 'delivered' ? ObjectiveStatus.Met : ObjectiveStatus.Pending,
              lift: { callsign: 'Casting Barge', phase: 'waiting', ...lift } as Lift,
            },
            { id: 'the-root', text: 'The root is the habitat.', status: set },
          ],
          locks: [],
          held: [],
          sigBudget: 70,
          debtS: 0,
        });
        world.frame(1);
        assert.doesNotMatch(`${hint()} ${state()}`, /node|cargo|throttle|Working Edge|Rail Head/i);
      };
      world.chart.applySnapshot(snapshot);
      selectHull(world, barge);
      for (const [lift, set, said, card] of [
        [{ phase: 'waiting' }, false, /RMB inside the casting yard to pour/, /^NOT POURED /],
        [
          { phase: 'cutting', sig: 70 },
          false,
          /pouring .*Keep it in the casting yard/,
          /^POURING /,
        ],
        [
          { phase: 'paused', remainingS: 45 },
          false,
          /45 s left.*casting yard/,
          /^PAUSED .*45 s left/,
        ],
        [
          { phase: 'delivered' },
          false,
          /aboard .*RMB inside the ring at the root aperture or Sector Vayle's frame$/,
          /^ABOARD /,
        ],
        [{ phase: 'delivered' }, true, /set .*Nothing left to carry/, /^SET /],
      ] as const) {
        show(lift, set ? ObjectiveStatus.Met : ObjectiveStatus.Pending);
        assert.match(hint(), said);
        assert.match(state(), card);
      }
      // The pour stops for a silent barge or a cut drive, and the line says which to undo.
      barge.silentRunning = true;
      show({ phase: 'paused', remainingS: 45 });
      assert.match(hint(), /drive on and Silent Running off/);
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/ui-ux.md §10.5, "A load says where it stands" (#2587). Three tenders stood ninety seconds in
 * Tend's Gardens as `FOLLOWING FLOOR`, and one in Silent Running stood there for nothing.
 */
describe('a mission’s loads on the card, the hint and the keys that stop them (#2587)', () => {
  type Load = NonNullable<MissionView['loads']>[number];
  async function gardens() {
    const world = await boot();
    const snapshot = cannedSnapshot();
    world.chart.setNodes([]);
    world.chart.applySnapshot(snapshot);
    world.conn.applySnapshot(snapshot);
    const tender = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
    const watch = snapshot.units.find((unit) => unit.kind === UnitKind.LightScout)!;
    Object.assign(tender, { callsign: 'Tender One', followFloor: true });
    Object.assign(watch, { callsign: 'Watch One' });
    const load = (over: Partial<Load>): Load => ({
      unitId: tender.id,
      kind: UnitKind.Harvester,
      callsign: 'Tender One',
      objectiveId: 'share',
      doing: 'Loading',
      done: 'Loaded',
      at: 'The Gardens',
      to: 'The Holdfast',
      phase: 'waiting',
      ...over,
    });
    const show = (...loads: Load[]) => {
      world.chart.applySnapshot(snapshot);
      world.chart.setMissionMarkers({
        missionId: 'seeding-tend',
        tick: snapshot.tick,
        markers: [],
        objectives: [],
        locks: [],
        held: [],
        loads,
        sigBudget: 20,
        debtS: 0,
      });
      world.frame(1);
      const chart = world.chart as unknown as {
        hintLine(): string;
        cardStateWords: Text;
        cardStateGloss: Text;
        barButtons: { label: string; warn?: string }[];
      };
      return {
        hint: chart.hintLine(),
        card: `${chart.cardStateWords.text}${chart.cardStateGloss.text}`,
        stops: chart.barButtons
          .filter(({ warn }) => warn === 'stops the load')
          .map(({ label }) => label),
      };
    };
    return { world, snapshot, tender, watch, load, show };
  }

  it('says what starts it, how long is left, what stopped it and where to take it', async () => {
    const { world, snapshot, tender, load, show } = await gardens();
    try {
      selectHull(world, tender);
      const at74 = snapshot.tick + 74 * SIM.TICK_HZ;
      for (const [stands, card, hint] of [
        [
          {},
          /^FOLLOWING FLOOR/,
          /^Tender One {2}· {2}RMB inside the ring at the Gardens to begin {2}·/,
        ],
        [
          { phase: 'working', endsAtTick: at74 },
          /^LOADING — 74 s to go$/,
          /^Tender One {2}· {2}Loading, 74 s to go {2}· {2}Stay inside the ring at the Gardens {2}·/,
        ],
        [
          { phase: 'stopped', by: 'silent', leftS: 66 },
          /^STOPPED — Silent Running stops a load, 66 s left$/,
          /^Tender One stopped {2}· {2}A load needs drive on and Silent Running off {2}·/,
        ],
        [
          { phase: 'stopped', by: 'drive', leftS: 66 },
          /^STOPPED — its drive is off, 66 s left$/,
          /^Tender One stopped {2}· {2}A load needs drive on/,
        ],
        [
          { phase: 'away', leftS: 66 },
          /^PAUSED — 66 s left at the Gardens$/,
          /^Tender One {2}· {2}RMB inside the ring at the Gardens to go on {2}·/,
        ],
        [
          { phase: 'aboard' },
          /^LOADED — for the Holdfast$/,
          /^Tender One {2}· {2}Loaded {2}· {2}RMB inside the ring at the Holdfast {2}·/,
        ],
      ] as const) {
        const said = show(load(stands));
        assert.match(said.card, card);
        assert.match(said.hint, hint);
        // The silence is the work's price, so the two keys that spend it say so, and only then.
        const working = 'phase' in stands && stands.phase === 'working';
        assert.deepEqual(said.stops, working ? ['SILENT', 'DRIVE OFF'] : []);
      }
    } finally {
      world.teardown();
    }
  });

  it('names a ring only where one marks the place, and one place only for hulls it is right for', async () => {
    // Rim Deposits' one ring by its faces crosses all three, and a cutter loads on its own: at its
    // middle, under *RMB inside the ring to begin*, one of them loaded nothing.
    const { world, tender, watch, load, show } = await gardens();
    try {
      selectHull(world, tender);
      const unringed = { at: undefined, to: undefined };
      for (const [stands, hint] of [
        [{}, /^1 selected {2}·/],
        [{ phase: 'away', leftS: 66 }, /^1 selected {2}·/],
        [{ phase: 'aboard' }, /^1 selected {2}·/],
        [
          { phase: 'working', endsAtTick: 0 },
          /^Tender One {2}· {2}Loading, 0 s to go {2}· {2}Stay put {2}·/,
        ],
      ] as const) {
        const said = show(load({ ...stands, ...unringed }));
        assert.match(said.hint, hint);
        assert.doesNotMatch(said.hint, /\bring\b/);
      }
      // One that is home with its load is not told to go there, on the hint or on its card.
      const home = show(load({ phase: 'aboard', there: true }));
      assert.match(home.hint, /^1 selected {2}·/);
      assert.match(home.card, /^LOADED — at the Holdfast$/);
      selectHull(world, watch, true);
      const jellies = load({ unitId: watch.id, callsign: 'Watch One', at: 'The West Lane' });
      assert.match(
        show(load({}), jellies).hint,
        /^2 hulls {2}· {2}Their loads are in different rings {2}· {2}Select one {2}·/
      );
    } finally {
      world.teardown();
    }
  });

  it('counts a squad’s, and speaks of the load a hull is at before the one it carries', async () => {
    const { world, tender, watch, load, show } = await gardens();
    try {
      const bread = load({ objectiveId: 'gift', done: 'Bread aboard', to: "Teel's landing" });
      const jellies = load({
        unitId: watch.id,
        kind: UnitKind.LightScout,
        callsign: 'Watch One',
        doing: 'Moving the jellies',
        phase: 'working',
        endsAtTick: 0,
      });
      selectHull(world, tender);
      const both = show(
        { ...bread, phase: 'aboard' },
        load({ phase: 'stopped', by: 'silent', leftS: 9 })
      );
      assert.match(both.card, /^STOPPED/);
      assert.match(show({ ...bread, phase: 'aboard' }).card, /^BREAD ABOARD — for Teel's landing$/);
      selectHull(world, watch, true);
      const squad = show({ ...bread, phase: 'aboard' }, jellies);
      assert.match(squad.hint, /^2 hulls {2}· {2}1 at work {2}· {2}1 done {2}·/);
      assert.deepEqual(squad.stops, ['SILENT', 'DRIVE OFF'], 'one hull at work is enough');
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/mission-item-nine.md §3: "this is the one mission in the campaign where the ping must
 * never, ever be an accident". Nothing on the key or in the hint said what it does there, and
 * the chair's barge read `harvester [standard] 0 cargo · RMB node/move` (#2585).
 */
describe('the chair’s barge, and the one key that is the mission (#2585)', () => {
  async function sitting(silent = false) {
    const world = await boot();
    const snapshot = cannedSnapshot();
    const barge = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
    world.chart.setNodes([]);
    world.chart.applySnapshot(snapshot);
    world.conn.applySnapshot(snapshot);
    selectHull(world, barge);
    Object.assign(barge, { callsign: "Chair's barge", silentRunning: silent, cargo: 0 });
    const show = (status: ObjectiveStatus, fromRailM = 0) => {
      world.chart.applySnapshot(snapshot);
      world.chart.setMissionMarkers({
        missionId: LEDGER_ITEM_NINE_HEADER.id,
        tick: snapshot.tick,
        markers: [
          {
            id: 'the-rail',
            label: 'The rail of the chamber.',
            name: 'The rail of the chamber',
            x: barge.x - fromRailM,
            y: barge.y,
            radiusM: 400,
          },
        ],
        objectives: [
          {
            id: 'the-session',
            text: 'Hold the flight at the rail.',
            status: ObjectiveStatus.Pending,
            markerId: 'the-rail',
          },
          { id: 'the-record', text: 'Item Nine.', status, form: ObjectiveForm.Record },
        ],
        locks: [],
        held: [],
        sigBudget: 30,
        debtS: 0,
      });
      world.frame(1);
      const chart = world.chart as unknown as {
        hintLine(): string;
        cardStateWords: Text;
        cardStateGloss: Text;
        barButtons: { label: string; price?: string; warn?: string; hover?: string }[];
      };
      const ping = chart.barButtons.find((button) => button.label === 'PING')!;
      const card = `${chart.cardStateWords.text}${chart.cardStateGloss.text}`;
      const throttle = chart.barButtons.some((button) => button.label === 'THR');
      return { hint: chart.hintLine(), ping, card, throttle };
    };
    return { world, show };
  }

  it('says on the key and in the hint what the ping does, until it is done', async () => {
    for (const silent of [false, true]) {
      const { world, show } = await sitting(silent);
      try {
        const open = show(ObjectiveStatus.Pending);
        // First, since a narrow window trims the line from its end.
        assert.match(open.hint, /^P ping reads Item Nine into the open record {2}· {2}1 selected/);
        assert.doesNotMatch(open.hint, /P ping$/, 'and it is said once');
        assert.equal(open.ping.warn ?? open.ping.price, 'reads Item Nine');
        assert.match(open.ping.hover!, /^PING: reads Item Nine into the open record/);
        // Off the rail the chamber may or may not hear it, and nothing takes one back: 600 m west
        // of the rail a ping made the choice, on a key that said `2,400 m`.
        const off = show(ObjectiveStatus.Pending, 401);
        assert.match(
          off.hint,
          /^P ping may read Item Nine into the open record {2}· {2}1 selected/
        );
        assert.equal(off.ping.warn, 'may read it in');
        assert.match(off.ping.hover!, /^PING: may read Item Nine into the open record/);
        const made = show(ObjectiveStatus.Met);
        assert.match(made.hint, /^1 selected .*P ping$/);
        assert.equal(made.ping.warn ?? made.ping.price, silent ? 'silent running' : '2,400 m');
      } finally {
        world.teardown();
      }
    }
  });

  it('speaks of no field and no cargo on a map with nothing to mine', async () => {
    const { world, show } = await sitting();
    try {
      const { hint, card, throttle } = show(ObjectiveStatus.Pending);
      assert.match(hint, /1 selected {2}· {2}RMB move/);
      assert.doesNotMatch(`${hint} ${card}`, /harvester|node|cargo|throttle/i);
      assert.equal(throttle, false, 'a key for a harvest nobody can start');
      // The positive control: the same hull where there is a field to send it to.
      world.chart.setNodes(cannedNodes());
      const mining = show(ObjectiveStatus.Pending);
      assert.match(mining.hint, /^harvester \[standard\] 0 cargo {2}· {2}RMB node\/move/);
      assert.match(mining.card, /^THROTTLE STANDARD — cargo 0/);
      assert.equal(mining.throttle, true);
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/ui-ux.md §10.5 (#2581): a mission's sounding is held at a place, by one hull, with the
 * bow on it. Nothing said which place was whose, and a reader parked 139 m from its face with
 * the bow away read nothing for fifty seconds, unsaid.
 */
describe('a hull with a tone to hold at a place of its own (#2581)', () => {
  async function reader() {
    const world = await boot();
    const snapshot = cannedSnapshot();
    const hull = snapshot.units.find((unit) => unit.kind === UnitKind.Corvette)!;
    const other = snapshot.units.find((unit) => unit.kind === UnitKind.LightScout)!;
    world.chart.applySnapshot(snapshot);
    world.conn.applySnapshot(snapshot);
    selectHull(world, hull);
    const open = {
      silentRunning: false,
      engineOff: false,
      depth: 2570,
      heading: 0,
      pressureRating: 3,
    };
    hull.callsign = 'West reader';
    const face = (n: number, x: number, unitId = hull.id) => ({
      id: `face-${n}`,
      label: 'A face.',
      name: `West face ${n}`,
      x,
      y: hull.y,
      radiusM: 400,
      taker: { unitId, depthM: 2600 },
    });
    const say = (patch: Partial<OwnUnit>, markers: MissionMarker[]) => {
      Object.assign(hull, open, { sounding: undefined, depthOrder: undefined }, patch);
      world.chart.applySnapshot(snapshot);
      world.chart.setMissionMarkers({
        missionId: LEDGER_PROSPECT_HEADER.id,
        tick: snapshot.tick,
        markers,
        objectives: [],
        locks: [],
        held: [],
        sigBudget: 72,
        debtS: 0,
      });
      world.frame(1);
      const chart = world.chart as unknown as {
        hintLine(): string;
        cardStateWords: Text;
        cardStateGloss: Text;
      };
      return {
        hint: chart.hintLine(),
        card: `${chart.cardStateWords.text}${chart.cardStateGloss.text}`,
      };
    };
    return { world, hull, other, face, say };
  }

  it('says which rings are its, and what stops the tone at one it has come to', async () => {
    const { world, hull, face, say } = await reader();
    try {
      const away = say({}, [face(1, hull.x + 900), face(2, hull.x + 1800), face(3, hull.x + 2700)]);
      assert.match(
        away.hint,
        /^West reader {2}· {2}RMB inside the ring of West face 1, West face 2 or West face 3 to hold its tone there {2}·/
      );
      assert.doesNotMatch(away.card, /TONE/);
      // 140 m short of the face, and then each thing that can be wrong with that.
      const here = [face(3, hull.x + 140), face(2, hull.x - 900)];
      for (const [patch, hint, card] of [
        [
          { heading: Math.PI },
          /^West reader at West face 3 {2}· {2}RMB inside its ring to turn the bow to it/,
          'NO TONE — turn the bow to West face 3',
        ],
        [
          { silentRunning: true },
          /West reader at West face 3 {2}· {2}No tone in Silent Running: switch it off/,
          'NO TONE — Silent Running stops it',
        ],
        [
          { engineOff: true },
          /^West reader at West face 3 {2}· {2}No tone with the drive off: switch it on/,
          'NO TONE — its drive is off',
        ],
        [
          { depth: 1400 },
          /^West reader over West face 3 {2}· {2}RMB inside its ring to dive to it/,
          'NO TONE — 1,200 m over West face 3',
        ],
        // The water before the posture: switching silence off up here starts nothing.
        [
          { depth: 1400, silentRunning: true },
          /West reader over West face 3 {2}· {2}RMB inside its ring to dive to it/,
          'NO TONE — 1,200 m over West face 3',
        ],
        [
          { depth: 3000 },
          /^West reader under West face 3 {2}· {2}RMB inside its ring to come up to it/,
          'NO TONE — 400 m under West face 3',
        ],
      ] as const) {
        const said = say(patch, here);
        assert.match(said.hint, hint);
        assert.equal(said.card, card);
      }
      assert.match(
        say({ depth: 1400, depthOrder: 2570 }, here).hint,
        /^West reader diving to West face 3 {2}· {2}Its tone starts within 400 m/
      );
      const held = say({ sounding: { heldS: 8, ofS: 20, sig: 80 } }, here);
      assert.match(
        held.hint,
        /^West reader holding its tone {2}· {2}12 s to go {2}· {2}Turning away breaks it/
      );
      assert.match(held.card, /^TONE — 12 s to go/);
      assert.match(say({}, []).hint, /^1 selected/, 'and with none left it is any other hull');
    } finally {
      world.teardown();
    }
  });

  it('wants the bow on the place, where the ring is only where to stand (#2668)', async () => {
    // docs/mission-nineteen.md §6: the ring is in the middle of the trench, and the name 250 m off it
    // under a wall. A hull in the ring with its bow on the ring's middle plays nothing.
    const { world, hull, face, say } = await reader();
    try {
      const faces = { x: hull.x + 20, y: hull.y - 230 };
      const stand = { ...face(1, hull.x + 20), name: 'Sera Tessaly', radiusM: 100 };
      const here = [{ ...stand, taker: { unitId: hull.id, faces } }];
      const off = say({ heading: 0 }, here);
      assert.match(
        off.hint,
        /^West reader at Sera Tessaly {2}· {2}RMB inside its ring to turn the bow to it/
      );
      assert.equal(off.card, 'NO TONE — turn the bow to Sera Tessaly');
      const on = say({ heading: -Math.PI / 2 }, here);
      assert.doesNotMatch(on.hint, /turn the bow/);
      assert.doesNotMatch(on.card, /NO TONE/);
    } finally {
      world.teardown();
    }
  });

  it('puts the work and both clocks on the card of a hull it is costing (#2600)', async () => {
    // docs/ui-ux.md §12.5. Deep Furrow sows on rock a tender lasts 75 s on, for 60 s. The card said
    // *rise or lose the hull* over an order to stay, and neither number.
    const { world, hull, face, say } = await reader();
    try {
      const furrow = { ...face(1, hull.x + 140), name: 'The second furrow' };
      const here = [{ ...furrow, taker: { unitId: hull.id, doing: 'sowing' } }];
      const rock = { depth: 2170, pressureRating: 2, hp: 224 };
      const sounding = { heldS: 15, ofS: 60, sig: 45, doing: 'sowing' };
      const sowing = say({ ...rock, sounding }, here);
      assert.equal(sowing.card, 'SOWING — 45 s to go · hull for 56 s');
      assert.match(sowing.hint, /^West reader sowing {2}· {2}45 s to go {2}· {2}Turning away/);
      const quiet = say({ ...rock, silentRunning: true }, here);
      assert.equal(quiet.card, 'NOT SOWING — Silent Running stops it · hull for 56 s');
      assert.match(quiet.hint, /at The second furrow {2}· {2}Not sowing in Silent Running: switch/);
      assert.equal(say(rock, []).card, 'CRUSHING — rise or lose the hull', 'and for no reason');
      assert.match(
        say({}, [{ ...here[0]!, x: hull.x + 900 }]).hint,
        /RMB inside the ring of The second furrow to start sowing/
      );
    } finally {
      world.teardown();
    }
  });

  it('says to send two readers apart, and nothing to a hull with no ring of its own', async () => {
    const { world, hull, other, face, say } = await reader();
    try {
      const both = [face(1, hull.x + 900), face(2, hull.x + 900, other.id)];
      say({}, both);
      selectHull(world, other, true);
      assert.match(
        say({}, both).hint,
        /^Each has rings of its own {2}· {2}Select one and send it to one of them/
      );
      // Both at their rings, and quiet: the one thing to do is the same for either.
      const at = [face(1, hull.x), face(2, hull.x + 900, other.id)];
      const quiet = say({ silentRunning: true }, at).hint;
      assert.match(quiet, /No tone in Silent Running: switch it off/);
      other.sounding = { heldS: 2, ofS: 20, sig: 80 };
      const tones = { sounding: { heldS: 8, ofS: 20, sig: 80 } };
      assert.match(say(tones, both).hint, /^Holding their tones {2}· {2}Turning away breaks them/);
      assert.match(say({}, [face(2, hull.x + 900, 99_999)]).hint, /^2 selected/);
    } finally {
      world.teardown();
    }
  });
});

describe('the Sorrowgate rescue on the hint line', () => {
  it('teaches one joint move only for a released tender and a nearby selected scout', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const tender = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
      const scout = snapshot.units.find((unit) => unit.kind === UnitKind.LightScout)!;
      const hint = () => textSaying(world.app.stage, 'V throttle') ?? '';
      selectHull(world, tender);
      assert.match(hint(), /RMB node/, 'ordinary miners still get the field gesture');

      const mission = (reason?: MovementHoldReason) => {
        const held = reason === undefined ? [] : [{ unitId: tender.id, reason }];
        world.chart.setMissionHolds(held);
        world.chart.setMissionMarkers({
          missionId: PROLOGUE_SORROWGATE_HEADER.id,
          tick: snapshot.tick,
          markers: [],
          objectives: [],
          locks: [],
          sigBudget: 20,
          debtS: 0,
          held,
          ...(reason === MovementHoldReason.Unreleased
            ? {}
            : { ears: { radiusM: 400, unitIds: [tender.id] } }),
        });
        world.frame(1);
        assert.doesNotMatch(hint(), /node|cargo/);
      };
      mission(MovementHoldReason.Unreleased);
      assert.match(hint(), /not released yet/);
      mission(MovementHoldReason.Unescorted);
      assert.match(hint(), /no ears in range.*400 m/);
      mission();
      assert.match(hint(), /Shift-click.*Light Scout/i);
      assert.ok(textSaying(world.app.stage, 'escort in range'));
      assert.equal(textSaying(world.app.stage, 'cargo 220'), null);
      selectHull(world, scout, true);
      assert.doesNotMatch(hint(), /together/i, 'a different scout could be providing the ears');

      scout.x = tender.x + 400;
      scout.y = tender.y;
      world.chart.applySnapshot(snapshot);
      world.frame(2);
      assert.match(hint(), /RMB.*together/i);
      mission(MovementHoldReason.Unescorted);
      assert.match(hint(), /no ears in range/);
      assert.match(hint(), /RMB moves free hulls/);
      assert.doesNotMatch(hint(), /together/i);
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/ui-ux.md §7: a party its mission spares holds its fire, and every gun of the player's holds
 * on it. An attack-move came to rest beside one and did nothing, and the click that ends it for
 * all of them read `RMB move` (#2596).
 */
describe('a right click that opens fire on a party that has held its own (#2596)', () => {
  /** What the line says with the pointer on a contact, and these hulls in hand. */
  async function over(
    contact: Partial<Contact>,
    kind: UnitKind,
    patch: Partial<OwnUnit> = {},
    with_: (world: Booted) => void = () => {}
  ): Promise<string> {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const hull = snapshot.units.find((unit) => unit.kind === kind)!;
      Object.assign(hull, patch);
      const at = { x: hull.x + 250, y: hull.y, depth: hull.depth };
      snapshot.contacts = [
        {
          id: 900,
          tier: ResolutionTier.Track,
          kind: UnitKind.Corvette,
          faction: Faction.Bathyarch,
          tick: snapshot.tick,
          ...at,
          ...contact,
        },
      ];
      const show = () => {
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
      };
      show();
      selectHull(world, hull);
      with_(world);
      world.conn.setReducedMotion(true);
      world.chart.focusOn(at.x, at.y);
      world.frame(2);
      show();
      const point = world.conn.projectInWater(at.x, at.y, at.depth);
      world.app.canvas.dispatch('pointermove', {
        clientX: point.x,
        clientY: point.y,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
      });
      world.frame(1);
      return (world.chart as unknown as { hintLine(): string }).hintLine();
    } finally {
      world.teardown();
    }
  }
  const OPENS =
    /^RMB opens fire and ends the truce with all of theirs {2}\u00b7 {2}your guns hold until you do {2}\u00b7 {2}1 selected/;

  it('is said over the hull, before the press', async () => {
    const line = await over({ gunsHold: true }, UnitKind.Corvette);
    assert.match(line, OPENS);
    assert.doesNotMatch(line, /RMB move/, 'one click, and two things it does');
  });

  it('says of an animal that it answers, for it has no side to end a truce with (#2668)', async () => {
    const coil = { gunsHold: true, kind: undefined, fauna: FaunaSpecies.Hollow } as const;
    const line = await over(coil, UnitKind.Corvette);
    assert.match(line, /^RMB opens fire, and it answers {2}\u00b7 {2}your guns hold until you do/);
    assert.doesNotMatch(line, /truce|RMB move/);
  });

  it('and not over a hull the guns fire on by themselves, nor with no gun in hand', async () => {
    for (const [why, contact, kind, patch] of [
      ['anybody’s hull in a skirmish', {}, UnitKind.Corvette, {}],
      ['a hull with no gun', { gunsHold: true }, UnitKind.Harvester, {}],
      ['a hull seated cold', { gunsHold: true }, UnitKind.Corvette, { weaponsCold: true }],
    ] as const) {
      assert.doesNotMatch(await over(contact, kind, patch), /opens fire/, why);
    }
  });

  it('is said in the prompt of an armed ENGAGE, which passes such a hull by', async () => {
    const armed = async (contact: Partial<Contact>) => {
      const line = await over(contact, UnitKind.Corvette, {}, () =>
        dispatchWindow('keydown', { code: 'KeyW' })
      );
      dispatchWindow('keyup', { code: 'KeyW' });
      return line;
    };
    assert.match(
      await armed({ gunsHold: true }),
      /^ATTACK-MOVE armed: click the water {2}\u00b7 {2}your guns hold on this hull: RMB opens fire on it/
    );
    assert.match(await armed({}), /^ATTACK-MOVE armed: click the water {2}\u00b7 {2}SHIFT queues/);
  });
});

/**
 * docs/ui-ux.md §7: an action that would end the silence says so before the press. The keys
 * do, and the dive a player gives most has no key: a right click on ground below the hull.
 * *Exposure*'s silent survey went from SIG 5 to 72 on the line `RMB move` (#2573).
 */
describe('a right click that dives a silent hull (#2573)', () => {
  const WARNING = /^RMB here is a dive: breaks silent running {2}\u00b7/;

  /**
   * One silent scout in hand and the pointer on the ground so far beside it, the hull that much
   * above the station the ground there asks for. It is rated for all of it unless it says not.
   */
  async function pointing(
    under: number,
    patch: Partial<OwnUnit>,
    { aside = 250, with_ = () => {}, at }: Partial<PointingAt> = {}
  ): Promise<string> {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      snapshot.contacts = [];
      const hull = snapshot.units.find((unit) => unit.kind === UnitKind.LightScout)!;
      const show = () => {
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
      };
      show();
      selectHull(world, hull);
      world.conn.setReducedMotion(true);
      world.chart.focusOn(hull.x + aside, hull.y);
      world.frame(2);
      const ground = world.conn.projectPoint(hull.x + aside, hull.y, null);
      const floorM = world.conn.resolveWater(ground.x, ground.y).depthM;
      assert.ok(floorM > 1000, 'the premise: the pointer is on the ground');
      const depth = floorM - FOLLOW_FLOOR.CLEARANCE_M - under;
      Object.assign(hull, { silentRunning: true, pressureRating: 3, depth }, patch);
      with_(world, hull, snapshot);
      show();
      const point = at === undefined ? ground : at(world, hull);
      world.app.canvas.dispatch('pointermove', {
        clientX: point.x,
        clientY: point.y,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
      });
      world.frame(1);
      return (world.chart as unknown as { hintLine(): string }).hintLine();
    } finally {
      world.teardown();
    }
  }
  interface PointingAt {
    aside: number;
    with_: (world: Booted, hull: OwnUnit, snapshot: EchoSnapshot) => void;
    at: (world: Booted, hull: OwnUnit) => { x: number; y: number };
  }
  /** The pointer on something that lies in the water there, at the hull's own depth. */
  const level = (world: Booted, hull: OwnUnit) =>
    world.conn.projectInWater(hull.x + 250, hull.y, hull.depth);

  it('is said before the press, ahead of the line it stands on', async () => {
    const line = await pointing(200, {});
    assert.match(line, WARNING);
    assert.match(line, /1 selected .*RMB move \(SHIFT queue\)/, 'the line itself is still there');
    // A new click is newer than the silence, on a hull already on its way down too.
    assert.match(await pointing(200, { followFloor: true, depthOrder: 3000 }), WARNING);
  });

  it('judges a ring that waits for the hull by its own ground, where the click sends it', async () => {
    // docs/ui-ux.md §10.5: a click anywhere in such a ring goes to hold the tone at its middle.
    const ringed = (aside: number, holding = false, deep = false): Partial<PointingAt> => ({
      // Asked again on the ground as it is laid here, which the view stands on.
      at: (world, hull) => world.conn.projectPoint(hull.x + 250, hull.y, null),
      with_: (world, hull) => {
        const ring = { x: hull.x + 250 + aside, y: hull.y };
        // All of the ground at the hull's own station, and the ring's middle 600 m below it.
        const terrain = cannedTerrain();
        const level = hull.depth + FOLLOW_FLOOR.CLEARANCE_M;
        terrain.floor.fill(level);
        const [col, row] = [ring.x, ring.y].map((m) => Math.floor(m / terrain.cellM));
        terrain.floor[row! * terrain.cols + col!] = level + 600;
        world.chart.setTerrain(terrain);
        world.conn.setTerrain(terrain);
        if (holding) hull.sounding = { heldS: 4, ofS: 20, sig: 80 };
        world.chart.setMissionMarkers({
          missionId: LEDGER_PROSPECT_HEADER.id,
          tick: 0,
          markers: [
            {
              id: 'face',
              label: 'A face.',
              name: 'West face 3',
              ...ring,
              radiusM: 400,
              taker: { unitId: hull.id, ...(deep ? { depthM: level + 600 } : {}) },
            },
          ],
          objectives: [],
          locks: [],
          held: [],
          sigBudget: 30,
          debtS: 0,
        });
      },
    });
    assert.match(
      await pointing(0, {}, ringed(350)),
      WARNING,
      'level under the pointer, deep there'
    );
    assert.doesNotMatch(await pointing(0, {}, ringed(600)), WARNING, 'outside it, a plain move');
    assert.doesNotMatch(await pointing(0, {}, ringed(350, true)), WARNING, 'holding, it stays');
    // Past its rating too, where the place has a depth of its own: following the floor would stop
    // short of it, and the order is to be at it (docs/mission-deep-furrow.md §4, #2600).
    const unrated = { pressureRating: 1 };
    assert.doesNotMatch(await pointing(0, unrated, ringed(350)), WARNING, 'the control');
    assert.match(await pointing(0, unrated, ringed(350, false, true)), WARNING);
  });

  it('and not where the click dives nobody silent', async () => {
    for (const [why, under, patch] of [
      ['the hull is loud already', 200, { silentRunning: false }],
      ['the click is level', 0, {}],
      ['the click is a climb', -200, {}],
      // docs/systems-depth.md §2: following the floor stops at the hull's rating.
      ['the ground is past its rating all the way', 200, { pressureRating: 1 }],
    ] as const) {
      assert.match(await pointing(under, patch), /^1 selected/, why);
    }
    // A held hull goes nowhere.
    const held = await pointing(
      200,
      {},
      {
        with_: (world, { id: unitId }) =>
          world.chart.setMissionHolds([{ unitId, reason: MovementHoldReason.Unreleased }]),
      }
    );
    assert.match(held, /^1 selected {2}\u00b7 {2}held/);
  });

  it('is said in the prompt of an armed ENGAGE, whose click is a move there too', async () => {
    const armed = async (under: number) => {
      const line = await pointing(
        under,
        {},
        { with_: () => dispatchWindow('keydown', { code: 'KeyW' }) }
      );
      dispatchWindow('keyup', { code: 'KeyW' });
      return line;
    };
    const prompt = /^ATTACK-MOVE armed: click the water {2}\u00b7 {2}/;
    assert.match(
      await armed(200),
      new RegExp(`${prompt.source}a dive here: breaks silent running`)
    );
    // A click that dives nobody ends no silence, and a silent hull sent by it holds its fire all
    // the way: two in The Dome were shot down under this prompt without a shot (#2619).
    const held = new RegExp(
      `${prompt.source}silent hulls hold their fire {2}\u00b7 {2}SHIFT queues`
    );
    assert.match(await armed(0), held, 'a level one');
    assert.match(await armed(-200), held, 'a climb');
    assert.match(
      await pointing(
        0,
        { silentRunning: false },
        { with_: () => dispatchWindow('keydown', { code: 'KeyW' }) }
      ),
      new RegExp(`${prompt.source}SHIFT queues`),
      'the control: a loud hull fires on the way'
    );
    dispatchWindow('keyup', { code: 'KeyW' });
  });

  it('says so of a place past the rating where the way there dives it all the same', async () => {
    // It goes down as far as it may: a PR-2 hull at 1,400 m sent over a shelf at 1,600 m.
    const shelf: Partial<PointingAt> = {
      aside: 1000,
      with_: (world, hull) => {
        const terrain = cannedTerrain();
        const [col, row] = [hull.x, hull.y].map((v) => Math.floor(v / terrain.cellM));
        for (let c = col!; c < terrain.cols; c++) {
          terrain.floor[row! * terrain.cols + c] = c <= col! + 2 ? 1600 : 2400;
        }
        world.chart.setTerrain(terrain);
        world.conn.setTerrain(terrain);
      },
    };
    const patch = { pressureRating: 2, depth: 1400 };
    assert.match(await pointing(200, patch, shelf), WARNING);
    assert.match(await pointing(200, { ...patch, depth: 1570 }, shelf), /^1 selected/, 'on it');
  });

  it('reads the click as the press does: a boarding, an attack and a harvest are no such move', async () => {
    const beside = (extra: (hull: OwnUnit, snapshot: EchoSnapshot) => void) => ({
      at: level,
      with_: (_: Booted, hull: OwnUnit, snapshot: EchoSnapshot) => extra(hull, snapshot),
    });
    const carrier = (deeper: number) =>
      beside((hull, snapshot) =>
        snapshot.units.push({
          ...hull,
          id: 977,
          kind: UnitKind.Freighter,
          x: hull.x + 250,
          silentRunning: false,
          depth: hull.depth + deeper,
          hold: { used: 0, berths: 8, unitIds: [] },
        } as unknown as OwnUnit)
      );
    assert.match(await pointing(600, {}, carrier(0)), /^1 selected/, 'a carrier level with it');
    assert.match(
      await pointing(
        600,
        {},
        { ...carrier(300), at: (w, h) => w.conn.projectInWater(h.x + 250, h.y, h.depth + 300) }
      ),
      WARNING,
      'one it dives to'
    );
    const enemy = beside((hull, snapshot) =>
      snapshot.contacts.push({
        id: 978,
        tier: ResolutionTier.Classification,
        x: hull.x + 250,
        y: hull.y,
        depth: hull.depth,
        kind: UnitKind.Cruiser,
        faction: Faction.Directorate,
        tick: snapshot.tick,
      } as unknown as EchoSnapshot['contacts'][number])
    );
    assert.match(await pointing(600, {}, enemy), /^1 selected/, 'an attack keeps its depth');
    // With the weapons struck, as in *Exposure*, the same click is a move, and so a dive.
    const struck: Partial<PointingAt> = {
      ...enemy,
      with_: (world, hull, snapshot) => {
        enemy.with_(world, hull, snapshot);
        world.chart.setMissionLocks([{ ability: 'weapons', reason: 'struck for the survey' }]);
      },
    };
    assert.match(await pointing(600, {}, struck), WARNING, 'no attack to keep a depth by');
    // The harvest loop's descents leave the posture as it was (`systems/harvest.ts`).
    const field = (world: Booted, { x, y }: OwnUnit) =>
      world.chart.setNodes([{ ...cannedNodes()[0]!, id: 979, x: x + 250, y }]);
    const barge = { throttle: HarvestThrottle.Standard, cargo: 0 };
    assert.match(await pointing(200, barge), WARNING, 'the premise: a plain move of a barge');
    assert.match(await pointing(200, barge, { with_: field }), /^harvester \[/, 'a harvest');
  });
});

/**
 * docs/mission-item-nine.md §4: a dive is a shove, and two seconds of one is the chair's choice
 * made. The flight is seated 70 m over its station, so the first click on the ground is one (#2585).
 */
it('says at Item Nine’s sitting that a click is a loud dive, while the choice is open', async () => {
  for (const [why, status, missionId, under, said, silent = false] of [
    ['a dive', ObjectiveStatus.Pending, LEDGER_ITEM_NINE_HEADER.id, 70, true],
    ['a silent dive', ObjectiveStatus.Pending, LEDGER_ITEM_NINE_HEADER.id, 70, true, true],
    ['a level move', ObjectiveStatus.Pending, LEDGER_ITEM_NINE_HEADER.id, 0, false],
    ['the choice is made', ObjectiveStatus.Met, LEDGER_ITEM_NINE_HEADER.id, 70, false],
    ['another mission', ObjectiveStatus.Pending, LEDGER_PROSPECT_HEADER.id, 70, false],
  ] as const) {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      snapshot.contacts = [];
      const hull = snapshot.units.find((unit) => unit.kind === UnitKind.Corvette)!;
      const show = () => {
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
      };
      show();
      selectHull(world, hull);
      world.conn.setReducedMotion(true);
      world.chart.focusOn(hull.x + 250, hull.y);
      world.frame(2);
      const ground = world.conn.projectPoint(hull.x + 250, hull.y, null);
      const floorM = world.conn.resolveWater(ground.x, ground.y).depthM;
      const depth = floorM - FOLLOW_FLOOR.CLEARANCE_M - under;
      Object.assign(hull, { silentRunning: silent, pressureRating: 3, depth });
      world.chart.setMissionMarkers({
        missionId,
        tick: snapshot.tick,
        markers: [],
        objectives: [{ id: 'the-record', text: 'Item Nine.', status, form: ObjectiveForm.Record }],
        locks: [],
        held: [],
        sigBudget: 30,
        debtS: 0,
      });
      show();
      world.app.canvas.dispatch('pointermove', {
        clientX: ground.x,
        clientY: ground.y,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
      });
      world.frame(1);
      const chart = world.chart as unknown as {
        hintLine(): string;
        barButtons: { label: string; warn?: string; hover?: string }[];
      };
      const warning = silent
        ? /^RMB here is a loud dive: it breaks silent running and counts toward the 2 s {2}· {2}P ping/
        : /^RMB here is a loud dive: it counts toward the 2 s {2}· {2}P ping/;
      assert.equal(warning.test(chart.hintLine()), said, `${why}: ${chart.hintLine()}`);
      // The key is a dive wherever the pointer is, so it says so while the choice is open.
      const sitting =
        status === ObjectiveStatus.Pending && missionId === LEDGER_ITEM_NINE_HEADER.id;
      const dive = chart.barButtons.find(({ label }) => label === 'DIVE')!;
      assert.equal(dive.warn, sitting ? 'may read it in' : undefined, why);
      const both = silent
        ? /breaks silent running, may read Item Nine in/
        : /may read Item Nine in/;
      assert.equal(both.test(dive.hover!), sitting, `${why}: ${dive.hover}`);
    } finally {
      world.teardown();
    }
  }
});

/**
 * Baffle's convoy (docs/mission-baffle.md §8, #2568). The line used to say only "RMB to
 * move together", and a hull on a plain move does not fire back: that order into the first
 * watch loses the flagship and the plant.
 */
describe('Baffle’s convoy on the hint line (#2568)', () => {
  async function convoy() {
    const world = await boot();
    const snapshot = cannedSnapshot();
    const plant = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
    const gun = snapshot.units.find((unit) => unit.kind === UnitKind.Corvette)!;
    plant.callsign = 'Plant';
    assert.ok(Math.hypot(gun.x - plant.x, gun.y - plant.y) <= 450, 'the premise: in cover');
    world.chart.applySnapshot(snapshot);
    world.conn.applySnapshot(snapshot);
    const show = (held: MovementHold[] = []) => {
      world.chart.setMissionHolds(held);
      world.chart.setMissionMarkers({
        missionId: LEDGER_BAFFLE_HEADER.id,
        tick: snapshot.tick,
        markers: [],
        objectives: [],
        locks: [],
        sigBudget: 65,
        debtS: 0,
        held,
        ears: { radiusM: 450, unitIds: [plant.id] },
      });
      world.frame(1);
    };
    show();
    const hint = () => (world.chart as unknown as { hintLine(): string }).hintLine();
    return { world, plant, gun, show, hint };
  }

  it('tells the escorts which order fires back and which does not, before they are sent', async () => {
    const { world, gun, hint } = await convoy();
    try {
      selectHull(world, gun);
      const line = hint();
      assert.match(line, /^1 escort {2}· {2}W, then click: advance and fight {2}·/);
      assert.match(line, /RMB move does not fire back/);
      // The keys the generic line taught are still there behind it.
      for (const key of ['stop', 'hold', 'torpedo', 'silent', 'ping'])
        assert.ok(line.includes(key));
      dispatchWindow('keydown', { code: 'KeyW' });
      world.frame(1);
      assert.match(hint(), /ATTACK-MOVE armed/, 'an armed key still says what the click does');
    } finally {
      dispatchWindow('keyup', { code: 'KeyW' });
      world.teardown();
    }
  });

  it('sends the plant with an escort, and the escorts ahead of it first', async () => {
    const { world, plant, gun, hint } = await convoy();
    try {
      selectHull(world, plant);
      assert.match(hint(), /Shift-click a Cruiser or Corvette within 450 m/);
      selectHull(world, gun, true);
      // In this order: a narrow bar is trimmed from its end, and what is left must not be
      // the move that loses the plant. The attack-move is for the escorts by themselves.
      assert.match(
        hint(),
        /Escorts first: select them alone, W, then click {2}· {2}RMB moves all together, no return fire$/
      );
    } finally {
      world.teardown();
    }
  });

  it('says whether a held plant has a route to go on with', async () => {
    const { world, plant, show, hint } = await convoy();
    try {
      selectHull(world, plant);
      const reason = MovementHoldReason.Unescorted;
      show([{ unitId: plant.id, reason, resumes: true }]);
      assert.match(hint(), /within 450 m.*its route goes on/i);
      assert.doesNotMatch(hint(), /order/i);
      show([{ unitId: plant.id, reason }]);
      assert.match(hint(), /within 450 m.*then order both/i);
      assert.doesNotMatch(hint(), /route/i, 'there is none to promise');
    } finally {
      world.teardown();
    }
  });
});

/**
 * A Harvester hull with its dredge struck — *Shift Change*'s crew barges
 * (docs/mission-shift-change.md §3, #1283). The server seats them without the
 * harvest loop, so they arrive with no throttle, and the shell used to read
 * "no throttle" as "a hull that fights": `0` gathered the crew into the army.
 * Driven through the real renderer, on the canned match with its one
 * harvester's dredge struck, against the same gestures a player makes.
 */
describe('a hull with its dredge struck (#1283)', () => {
  it('distinguishes the released watch from a held barge and a working miner', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const miner = snapshot.units.find((u) => u.kind === UnitKind.Harvester)!;
      const { throttle: _t, cargo: _c, ...hull } = miner;
      const barge = { ...hull, id: 778, x: hull.x + 150, callsign: 'Barge One' };
      snapshot.units.push(barge);
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      const show = (held: boolean) => {
        const holds = held ? [{ unitId: barge.id, reason: MovementHoldReason.Unreleased }] : [];
        world.chart.setMissionHolds(holds);
        world.chart.setMissionMarkers({
          missionId: LEDGER_SHIFT_CHANGE_HEADER.id,
          tick: snapshot.tick,
          markers: [],
          locks: [],
          held: holds,
          debtS: 0,
          sigBudget: 50,
          objectives: [
            {
              id: 'the-watches',
              text: 'Watches',
              status: ObjectiveStatus.Pending,
              watches: [
                {
                  callsign: 'Barge One',
                  souls: 26,
                  releaseTick: 10800,
                  phase: held ? 'held' : 'ready',
                },
              ],
            },
          ],
        });
        world.frame(2);
      };
      show(true);
      selectHull(world, barge);
      assert.ok(textSaying(world.app.stage, 'T+03:00'));
      selectHull(world, miner, true);
      assert.ok(textSaying(world.app.stage, '1 miner'));
      const node = cannedNodes()[0]!;
      const at = world.conn.projectPoint(node.x, node.y, node.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.ok(world.log.first('onHarvestOrder'));
      assert.ok(textSaying(world.app.stage, '1 free'));
      assert.ok(!world.log.first('onMoveOrder'));
    } finally {
      world.teardown();
    }
  });

  it('says so before the press, takes a field click as a move, and is no part of `0`', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const harvesters = snapshot.units.filter((unit) => unit.kind === UnitKind.Harvester);
      assert.equal(harvesters.length, 1, 'the premise: the canned match fields one harvester');
      const { throttle: _t, cargo: _c, cargoKind: _k, ...barge } = harvesters[0]!;
      const struck = {
        ...snapshot,
        units: snapshot.units.map((unit) => (unit.id === barge.id ? barge : unit)),
      };
      world.chart.applySnapshot(struck);
      world.conn.applySnapshot(struck);
      world.chart.focusOn(barge.x, barge.y);
      world.frame(2);

      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(barge.x, barge.y, barge.depth);
      assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      const bar = textSaying(world.app.stage, 'dredge struck');
      assert.ok(bar !== null, 'nothing on screen says the dredge is struck');
      assert.ok(!bar.includes('RMB node'), `the bar still offers the field: ${bar}`);
      assert.ok(!bar.includes('torpedo'), `the bar offers a gunless hull a torpedo: ${bar}`);
      // Its ping asks the sonar lock as the generic line's does (#1701).
      assert.ok(bar.includes('P ping'), `the premise: the struck line offers ping: ${bar}`);
      world.chart.setMissionLocks([{ ability: 'activeSonar', reason: 'disabled — silence order' }]);
      world.frame(1);
      const locked = textSaying(world.app.stage, 'dredge struck');
      assert.ok(locked !== null && !locked.includes('ping'), `ping survived its lock: ${locked}`);
      assert.ok(locked.includes('SPACE silent'), `the lock took silent with it: ${locked}`);
      world.chart.setMissionLocks([]);
      world.frame(1);

      // A right click on the field is a move for it, never a harvest order.
      const node = cannedNodes()[0]!;
      const onField = world.conn.projectPoint(node.x, node.y, node.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: onField.x,
          clientY: onField.y,
          shiftKey: false,
          ctrlKey: false,
          metaKey: false,
        });
      }
      const sent = world.log.names();
      assert.ok(!sent.includes('onHarvestOrder'), 'a struck dredge was sent to work a field');
      assert.ok(
        sent.includes('onMoveOrder'),
        `the field click went nowhere, saw ${sent.join(', ')}`
      );

      // `0`: every hull that fights, which is every hull here but the barge.
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      const army = `${struck.units.length - 1} selected`;
      assert.ok(
        textSaying(world.app.stage, army) !== null,
        `\`0\` took the barge into the army, or left a fighter out: wanted ${army}`
      );
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/ui-ux.md §7 (#2657): a refused site used to take the structure out of the hand and say
 * nothing. Standing Wave's works were the case, with no hull beside the place, and the rule is every
 * placement's: what its commander knows is said before the press and after it, and it stays armed.
 */
describe('a site that would be refused says why, and the structure stays in the hand (#2657)', () => {
  const AT = { clientX: 700, clientY: 400 };
  const REFINERY = structureStatsFor(StructureKind.Refinery).name;
  const hand = (world: Booted): StructureKind | null =>
    (world.chart as unknown as { pendingBuild: StructureKind | null }).pendingBuild;
  const over = (world: Booted): void => {
    world.app.canvas.dispatch('pointermove', { pointerId: 1, pointerType: 'mouse', ...AT });
    world.frame(1);
  };
  const click = (world: Booted): void => {
    for (const type of ['pointerdown', 'pointerup']) {
      world.app.canvas.dispatch(type, { button: 0, pointerId: 1, pointerType: 'mouse', ...AT });
    }
    world.frame(1);
  };
  const cues = (world: Booted): unknown[] =>
    world.log.calls.filter((call) => call.name === 'onInterfaceCue').map((call) => call.args[0]);

  it('asks for a hull beside the place, in a mission that does', async () => {
    const world = await boot();
    try {
      world.frame(2);
      world.chart.setMissionWorks({ hullRadiusM: 1 });
      dispatchWindow('keydown', { code: 'KeyR' });
      over(world);
      const why = 'no hull of yours within 1 m: send one beside the place first';
      const prompt = textSaying(world.app.stage, `${why}  ·  placing ${REFINERY}`);
      assert.ok(prompt !== null, 'the prompt promised the click');
      assert.equal(textSaying(world.app.stage, 'LMB place'), null);

      click(world);
      assert.equal(world.log.first('onBuild'), undefined, 'an order the server would drop');
      assert.ok(textSaying(world.app.stage, `${REFINERY}: ${why}`) !== null, 'and said nothing');
      assert.deepEqual(cues(world), ['refused']);
      assert.equal(hand(world), StructureKind.Refinery, 'and it is still in the hand');

      // The same click on the same place, once nothing is against it.
      world.chart.setMissionWorks(undefined);
      click(world);
      assert.equal(world.log.first('onBuild')?.[0], StructureKind.Refinery);
      assert.equal(hand(world), null);
    } finally {
      world.teardown();
    }
  });

  it("says a mission's own reason in its own words", async () => {
    const world = await boot();
    try {
      world.frame(2);
      const reason = 'Place it in a ring: one Spire on each wall of the Fifth.';
      const places = [{ x: 0, y: 0, widthM: 1, heightM: 1 }];
      world.chart.setMissionWorks({ sites: { places, reason } });
      dispatchWindow('keydown', { code: 'KeyR' });
      over(world);
      assert.ok(textSaying(world.app.stage, reason) !== null);
      // First on the line, which a narrow window trims from its end.
      assert.ok(textSaying(world.app.stage, `${reason}  ·  placing`) !== null);
      click(world);
      assert.equal(world.log.first('onBuild'), undefined);
      assert.ok(textSaying(world.app.stage, `${REFINERY}: ${reason}`) !== null);
    } finally {
      world.teardown();
    }
  });

  it('says it in a skirmish too: too far from everything raised, and too close to it', async () => {
    const world = await boot();
    try {
      world.frame(2);
      const chart = world.chart as unknown as {
        screenToWorld(x: number, y: number): { x: number; y: number } | null;
        refusal: unknown;
      };
      const water = chart.screenToWorld(AT.clientX, AT.clientY)!;
      const standing = (x: number, y: number): void => {
        const snapshot = cannedSnapshot();
        snapshot.structures = [{ ...snapshot.structures[0]!, x, y }];
        world.chart.applySnapshot(snapshot);
        world.frame(1);
      };
      for (const [offM, why] of [
        [1600, 'more than 1,500 m from the nearest structure of yours'],
        [100, 'too close to another structure of yours'],
      ] as const) {
        standing(water.x + offM, water.y);
        // The reason of the click before stands on the line for its few seconds.
        chart.refusal = null;
        dispatchWindow('keydown', { code: 'KeyR' });
        over(world);
        assert.ok(textSaying(world.app.stage, why) !== null, why);
        click(world);
        assert.equal(world.log.first('onBuild'), undefined, why);
      }
    } finally {
      world.teardown();
    }
  });

  it("leaves a works order one entry on the page, the navy's own, and every key an answer", async () => {
    // docs/mission-standing-wave.md §3: "the build pages open on exactly one entry". The page held
    // seven, and a Refinery went up in a canyon with nothing to refine.
    const world = await boot();
    try {
      world.frame(2);
      world.chart.setIdentity(0, Faction.Hadron);
      // A press on nothing leaves the card on its build page (§9).
      world.frame(1);
      const model = (): string[] =>
        (world.chart as unknown as { buildBarModel(): { label: string }[] })
          .buildBarModel()
          .map(({ label }) => label);
      assert.deepEqual(model(), ['REF', 'FND', 'TUR', 'TAP', 'BIO', 'SLP', 'SPI'], 'the premise');
      const reason = 'the works order is for Sounding Spires alone';
      world.chart.setMissionLocks([{ ability: 'base', reason }]);
      world.frame(1);
      assert.deepEqual(model(), ['SPI']);
      const named = barNames(world).map(({ text }) => text);
      assert.ok(!named.includes('FOUNDRY') && !named.includes('SLIPWAY'), named.join(' '));
      assert.ok(textSaying(world.app.stage, 'R/F/T') === null, 'nor the keys for them');

      dispatchWindow('keydown', { code: 'KeyF' });
      world.frame(1);
      assert.equal(hand(world), null, 'F armed a Foundry');
      assert.ok(textSaying(world.app.stage, reason) !== null, 'and said nothing');
      // The Bastion's page is its Harvester, and there is none to make here either.
      const bastion = cannedSnapshot().structures[0]!;
      (world.chart as unknown as { selected: Set<number> }).selected.add(bastion.id);
      (world.chart as unknown as { onSelectionChanged(): void }).onSelectionChanged();
      world.frame(1);
      assert.deepEqual(
        model().filter((label) => label !== 'deselect'),
        ['SPI']
      );
      const produce = 'produce on the card';
      // The refusal of F stands on the line for its few seconds, ahead of any hint.
      (world.chart as unknown as { refusal: unknown }).refusal = null;
      world.frame(1);
      assert.equal(textSaying(world.app.stage, produce), null, 'the hint said there was');
      world.chart.setMissionLocks([]);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, produce) !== null, 'the premise: a Bastion does');
    } finally {
      world.teardown();
    }
  });
});
