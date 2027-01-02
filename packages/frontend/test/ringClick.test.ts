/**
 * A right click in a ring that asks for the hull in hand is the order into it, whatever sounds beside
 * it — docs/ui-ux.md §10.5, through the real renderer.
 *
 * A contact takes every right click within 160 m of it. A ring of *Nineteen*'s is 100 m across and the
 * animals of its walls and the watch of its second half are heard beside it, so eight hulls were sent at
 * one of them by who did what the hint said (#2668). In *Conclave* a cutter stands 98 m from the middle of
 * the Alto's ring, and the two that were to run into it stopped short to fire (#2674).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ObjectiveStatus,
  ResolutionTier,
  UnitKind,
  type Contact,
  type MissionMarker,
  type MissionView,
  type OwnUnit,
} from '@echoes/shared';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { boot, selectHull } from './support/rendererSmoke.ts';

const ID = 960;
const RING = { x: 2000, y: 2000, radiusM: 100 };

/** One Corvette in hand, something heard `off` m east of the ring's middle, and a right click on the ground. */
async function clicked(
  mark: (hull: OwnUnit) => Partial<MissionMarker>,
  { heardM = 120, clickM = 40, contact = {} as Partial<Contact> } = {}
) {
  const world = await boot();
  try {
    const snapshot = cannedSnapshot();
    const hull = snapshot.units.find((unit) => unit.kind === UnitKind.Corvette)!;
    snapshot.contacts = [
      {
        id: ID,
        tier: ResolutionTier.Track,
        kind: UnitKind.Corvette,
        tick: snapshot.tick,
        x: RING.x + heardM,
        y: RING.y,
        depth: hull.depth,
        ...contact,
      },
    ];
    world.chart.setMissionMarkers({
      missionId: 'a-mission',
      tick: snapshot.tick,
      objectives: [
        { id: 'the-row', text: '', status: ObjectiveStatus.Pending, markerId: 'the-ring' },
      ],
      markers: [{ id: 'the-ring', label: '', name: 'The ring', ...RING, ...mark(hull) }],
      locks: [],
      held: [],
      debtS: 0,
    } as unknown as MissionView);
    const show = () => {
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
    };
    show();
    selectHull(world, hull);
    world.conn.setReducedMotion(true);
    world.chart.focusOn(RING.x + clickM, RING.y);
    world.frame(2);
    show();
    const at = world.conn.projectPoint(RING.x + clickM, RING.y, null);
    const press = (type: string, button: number, buttons: number): void =>
      world.app.canvas.dispatch(type, {
        button,
        buttons,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: at.x,
        clientY: at.y,
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
      });
    press('pointermove', 0, 0);
    world.frame(1);
    const hint = (world.chart as unknown as { hintLine(): string }).hintLine();
    world.log.calls.length = 0;
    press('pointerdown', 2, 2);
    press('pointerup', 2, 0);
    return {
      hint,
      moved:
        (world.log.first('onMoveOrder')?.[0] as number[] | undefined)?.includes(hull.id) ?? false,
      attacked: world.log.first('onAttackOrder')?.[1],
    };
  } finally {
    world.teardown();
  }
}

describe('a right click in a ring that asks for the hull in hand (#2668, #2674)', () => {
  const its = (hull: OwnUnit) => ({ taker: { unitId: hull.id } });

  it('is the order into it, with a contact as near as its own reach', async () => {
    for (const [why, mark] of [
      ['its own ring for a tone', its],
      ['one that any hull is asked into under guns', () => ({ into: true as const })],
    ] as const) {
      const { moved, attacked } = await clicked(mark);
      assert.deepEqual([moved, attacked], [true, undefined], why);
    }
  });

  it('and no warning stands over it that the click opens fire', async () => {
    const { hint, attacked } = await clicked(its, { contact: { gunsHold: true } });
    assert.doesNotMatch(hint, /opens fire/);
    assert.equal(attacked, undefined);
  });

  it('is an attack as ever beside the ring, and in a ring that is not for this hull', async () => {
    assert.equal((await clicked(its, { heardM: 170, clickM: 120 })).attacked, ID, 'outside it');
    const other = (hull: OwnUnit) => ({ taker: { unitId: hull.id + 1 } });
    assert.equal((await clicked(other)).attacked, ID, 'another hull’s');
    assert.equal((await clicked(() => ({}))).attacked, ID, 'a place, and nobody is asked into it');
    const { hint } = await clicked(() => ({}), { contact: { gunsHold: true } });
    assert.match(hint, /opens fire/, 'and there it is said');
  });
});
