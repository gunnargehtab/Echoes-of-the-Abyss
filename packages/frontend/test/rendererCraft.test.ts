/**
 * A carrier's craft and the selection (docs/ui-ux.md §9, "A craft is ordered
 * through its carrier"; docs/systems-combat.md §15).
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the
 * stand-ins are. The fleet is a real match's, and so is the judge: an order is
 * right when the hulls it names are ones `Match.owns` serves.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addComponent } from 'bitecs';
import { Faction, SIM, UnitKind, type EchoSnapshot, type OwnUnit } from '@echoes/shared';
import { Match } from '../../backend/src/sim/match.ts';
import { Terrain } from '../../backend/src/sim/terrain.ts';
import { Craft } from '../../backend/src/sim/components.ts';
import { spawnUnit } from '../../backend/src/sim/world.ts';
import { dispatchWindow } from './support/headless.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { boot, type Booted } from './support/rendererSmoke.ts';

/** Every callback that carries an order for hulls, and so goes to `Match.owns`. */
const ORDERS = new Set([
  'onMoveOrder',
  'onAttackMoveOrder',
  'onStopOrder',
  'onDepthOffset',
  'onHoldOrder',
  'onEmbarkOrder',
  'onDisembarkOrder',
  'onToggleSilent',
  'onToggleEngineOff',
  'onLayDecoy',
  'onPing',
  'onAttackOrder',
  'onLaunchTorpedo',
  'onDeployNoisemaker',
  'onLayMine',
  'onDepthCharge',
  'onHarvestOrder',
  'onThrottle',
]);

interface Fleet {
  match: Match;
  units: OwnUnit[];
  /** Two decks of one class, each with its own craft beside the *other* one. */
  near: number;
  far: number;
  nearsCraft: number;
  farsCraft: number;
  escort: number;
}

function fleet(): Fleet {
  const match = new Match(undefined, {
    fauna: false,
    seed: 61,
    terrain: new Terrain(12000, 12000, 200),
  });
  match.addPlayer(0, Faction.Bathyarch);
  const seat = (kind: UnitKind, x: number, y: number): number =>
    spawnUnit(match.world, { kind, slot: 0, faction: Faction.Bathyarch, x, y, depth: 300 });
  const launch = (carrier: number, x: number, y: number): number => {
    const craft = seat(UnitKind.Spark, x, y);
    addComponent(match.world, Craft, craft);
    Craft.carrier[craft] = carrier;
    Craft.enduranceRemainingS[craft] = 60;
    return craft;
  };
  const near = seat(UnitKind.Gantry, 1800, 1500);
  const far = seat(UnitKind.Gantry, 2600, 1500);
  const farsCraft = launch(far, 2000, 1500);
  const nearsCraft = launch(near, 2400, 1500);
  const escort = seat(UnitKind.Corvette, 2200, 1700);
  let own: EchoSnapshot | undefined;
  while (own === undefined) own = match.update(1000 / SIM.TICK_HZ)?.get(0);
  const seated = new Set([near, far, farsCraft, nearsCraft, escort]);
  const units = own.units.filter((unit) => seated.has(unit.id));
  assert.equal(units.length, seated.size, 'the premise: every hull is its owner’s to see');
  return { match, units, near, far, nearsCraft, farsCraft, escort };
}

async function afloat(own: Fleet): Promise<Booted> {
  const world = await boot({ width: 1920 });
  // No canned structure or field: one may share an id with a hull seated here.
  const snapshot = { ...cannedSnapshot(302), units: own.units, structures: [] };
  // To both painters: the chart draws a hull where the world view's tracker has it.
  world.chart.applySnapshot(snapshot);
  world.conn.applySnapshot(snapshot);
  world.chart.focusOn(2200, 1500);
  world.frame(2);
  return world;
}

const inHand = (world: Booted): number[] =>
  [...(world.chart as unknown as { selected: Set<number> }).selected].sort((a, b) => a - b);
const sorted = (...ids: number[]): number[] => ids.sort((a, b) => a - b);

/** Where a hull is drawn, in the pixels a press is made in. */
function drawnAt(world: Booted, own: Fleet, id: number): { x: number; y: number } {
  const unit = own.units.find((each) => each.id === id)!;
  const at = world.conn.projectInWater(unit.x, unit.y, unit.depth);
  assert.ok(at.visible, `the camera is looking at hull ${id}`);
  return { x: at.x, y: at.y };
}

type Held = { shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean };
function pointer(
  world: Booted,
  type: string,
  at: { x: number; y: number },
  button: number,
  held: Held = {}
): void {
  const event = {
    button,
    buttons: type === 'pointerup' ? 0 : button === 2 ? 2 : 1,
    pointerId: 1,
    pointerType: 'mouse',
    clientX: at.x,
    clientY: at.y,
    ...held,
  };
  world.app.canvas.dispatch(type, event);
}
/** A press and a release. `frames` of 40 is past a double click's window, so the next is a click. */
function click(
  world: Booted,
  at: { x: number; y: number },
  held: Held = {},
  button = 0,
  frames = 40
): void {
  pointer(world, 'pointerdown', at, button, held);
  pointer(world, 'pointerup', at, button, held);
  world.frame(frames);
}

describe('a craft is ordered through its carrier (docs/ui-ux.md §9, #2495)', () => {
  it('picks the carrier that launched it, and not the nearest of its class', async () => {
    const own = fleet();
    const world = await afloat(own);
    try {
      const { near, far, nearsCraft, farsCraft, escort } = own;
      click(world, drawnAt(world, own, farsCraft));
      assert.deepEqual(inHand(world), [far], 'a click');
      click(world, drawnAt(world, own, nearsCraft));
      assert.deepEqual(inHand(world), [near], 'a click on the other deck’s');
      click(world, drawnAt(world, own, farsCraft), { shiftKey: true });
      assert.deepEqual(inHand(world), sorted(near, far), 'Shift adds its carrier');
      click(world, drawnAt(world, own, nearsCraft), { ctrlKey: true });
      assert.deepEqual(inHand(world), [far], 'Ctrl takes its carrier out');
      click(world, drawnAt(world, own, farsCraft), { altKey: true });
      assert.deepEqual(inHand(world), sorted(near, far), 'Alt takes the carriers, not the craft');
      click(world, drawnAt(world, own, escort));
      assert.deepEqual(inHand(world), [escort], 'and a hull still picks itself');
    } finally {
      world.teardown();
    }
  });

  it('takes the carrier by class when the carrier is off the screen', async () => {
    const own = fleet();
    own.units = own.units.map((unit) => (unit.id === own.far ? { ...unit, x: 200, y: 200 } : unit));
    const world = await afloat(own);
    try {
      click(world, drawnAt(world, own, own.farsCraft), { altKey: true });
      assert.ok(inHand(world).includes(own.far), 'its own carrier, out of view');
      assert.ok(!inHand(world).includes(own.farsCraft));
    } finally {
      world.teardown();
    }
  });

  it('passes over craft in a box and on 0', async () => {
    const own = fleet();
    const world = await afloat(own);
    try {
      const box = (ids: number[]): void => {
        const at = ids.map((id) => drawnAt(world, own, id));
        const low = {
          x: Math.min(...at.map((p) => p.x)) - 9,
          y: Math.min(...at.map((p) => p.y)) - 9,
        };
        const high = {
          x: Math.max(...at.map((p) => p.x)) + 9,
          y: Math.max(...at.map((p) => p.y)) + 9,
        };
        pointer(world, 'pointerdown', low, 0);
        pointer(world, 'pointermove', high, 0);
        pointer(world, 'pointerup', high, 0);
        world.frame(40);
      };
      box([own.farsCraft, own.nearsCraft, own.escort]);
      assert.deepEqual(inHand(world), [own.escort], 'the escort, and neither deck');
      box(own.units.map((unit) => unit.id));
      assert.deepEqual(inHand(world), sorted(own.near, own.far, own.escort), 'the whole fleet');
      click(world, drawnAt(world, own, own.escort));
      dispatchWindow('keydown', { code: 'Digit0' });
      assert.deepEqual(inHand(world), sorted(own.near, own.far, own.escort), 'the army');
    } finally {
      world.teardown();
    }
  });

  it('leaves out a craft launched on the id of a hull that sank', async () => {
    // The server hands freed ids out again, and a group keeps a sunk hull's id
    // until it is recalled.
    const own = fleet();
    const world = await afloat(own);
    try {
      const { escort, near, farsCraft } = own;
      click(world, drawnAt(world, own, escort));
      click(world, drawnAt(world, own, near), { shiftKey: true });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });
      const spark = own.units.find((unit) => unit.id === farsCraft)!;
      const units = own.units
        .filter((unit) => unit.id !== escort)
        .map((unit) => (unit === spark ? { ...spark, id: escort } : unit));
      world.chart.applySnapshot({ ...cannedSnapshot(303), units, structures: [] });
      assert.deepEqual(inHand(world), [near], 'the selection');
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(inHand(world), [near], 'the group, recalled');
    } finally {
      world.teardown();
    }
  });

  /**
   * The issue's own condition. `0` or a click, then a Shift-click, over every
   * pair of hulls and craft, a group assigned and recalled over each, then every
   * letter, `Space` and two right clicks: what is sent names only hulls the match
   * will serve (`Match.owns`).
   */
  it('sends no order for a craft from any key or right click, however it was picked', async () => {
    const own = fleet();
    const world = await afloat(own);
    const served = (id: number): boolean =>
      (own.match as unknown as { owns(slot: number, eid: number): boolean }).owns(0, id);
    assert.ok(!served(own.farsCraft) && served(own.far), 'the premise: the server refuses a craft');
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => `Key${letter}`);
    try {
      const everyone = own.units.map((unit) => unit.id);
      const seen = new Set<string>();
      for (const first of [null, ...everyone]) {
        for (const second of everyone) {
          if (first === null) dispatchWindow('keydown', { code: 'Digit0' });
          else click(world, drawnAt(world, own, first), {}, 0, 1);
          // On the same hull twice, this is the double click.
          click(world, drawnAt(world, own, second), { shiftKey: true }, 0, 1);
          dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });
          dispatchWindow('keydown', { code: 'Digit1' });
          world.log.calls.length = 0;
          for (const code of ['Space', ...letters]) {
            dispatchWindow('keydown', { code });
            dispatchWindow('keyup', { code });
            // Drops what a key armed, so the next one is read as itself.
            if (code === 'KeyW') dispatchWindow('keydown', { code: 'Escape' });
          }
          const open = drawnAt(world, own, own.escort);
          click(world, { x: open.x, y: open.y + 120 }, {}, 2, 1);
          click(world, drawnAt(world, own, own.farsCraft), {}, 2, 1);
          for (const { name, args } of world.log.calls) {
            if (!ORDERS.has(name)) continue;
            seen.add(name);
            const ids = Array.isArray(args[0]) ? (args[0] as number[]) : [args[0] as number];
            for (const id of ids) {
              assert.ok(served(id), `${name} for ${id}, with ${first} and ${second} picked`);
            }
          }
        }
      }
      for (const name of [
        'onMoveOrder',
        'onStopOrder',
        'onHoldOrder',
        'onToggleSilent',
        'onPing',
      ]) {
        assert.ok(seen.has(name), `${name} was never sent, so nothing was held of it`);
      }
    } finally {
      world.teardown();
    }
  });
});
