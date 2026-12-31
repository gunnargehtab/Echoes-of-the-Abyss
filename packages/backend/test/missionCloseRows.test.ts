/**
 * The rows a result card lists — docs/ui-ux.md §10.5, "The result card lists the
 * rows the panel last showed" (#2474).
 *
 * The close used to rebuild each row from its id, its sentence and its status,
 * and the kind of row and its counter fell off on the way. The card reads a row
 * with no kind as a task, so Item Nine's ungraded choice read OPEN or MET, and a
 * silence order went from KEPT to MET between the panel and the card.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ObjectiveForm,
  ObjectiveStatus,
  SIM,
  type EchoSnapshot,
  type ObjectiveView,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { missionMapById } from '../src/sim/maps/index.ts';
import {
  LEDGER_ASSET_RECOVERY,
  LEDGER_ITEM_NINE,
  MISSIONS,
  PROLOGUE_SORROWGATE,
} from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/types.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

interface Close {
  /** The rows on the result card. */
  card: ObjectiveView[];
  /** The rows of the orders panel's last view, which is the deciding tick's. */
  panel: ObjectiveView[];
}

function matchFor(mission: MissionDefinition): Match {
  const map = missionMapById(mission.mapId);
  assert.ok(map !== undefined, `${mission.id} has no map`);
  return new Match(map, { mission, fauna: false, seed: 73 });
}

function runToClose(match: Match, ticks: number): Close {
  for (let i = 0; i < ticks && match.missionOver === null; i++) {
    match.update(STEP_MS);
  }
  const over = match.missionOver;
  assert.ok(over !== null, 'the mission never closed');
  return { card: over.objectives, panel: match.missionView!.objectives };
}

/**
 * A mission closed within a second, by opening it on the tick of its last
 * authored close. Every beat due before then fires at once, which is no way to
 * play it and is enough to ask what the close does with the rows it is given.
 */
function closedAtOnce(mission: MissionDefinition): Close {
  const match = matchFor(mission);
  const closes = mission.beats.filter((beat) => beat.kind === 'resolve').map((b) => b.atTick);
  assert.ok(closes.length > 0, `${mission.id} authors no close`);
  match.world.tick = Math.max(...closes);
  return runToClose(match, SIM.TICK_HZ);
}

const rowOf = (rows: ObjectiveView[], id: string): ObjectiveView => {
  const row = rows.find((candidate) => candidate.id === id);
  assert.ok(row !== undefined, `no row ${id}`);
  return row;
};

describe('the rows a result card lists', () => {
  it('are the rows the orders panel showed on the deciding tick, in every mission', () => {
    const forms = new Set<ObjectiveForm>();
    let counted = 0;
    for (const mission of MISSIONS) {
      const { card, panel } = closedAtOnce(mission);
      assert.deepEqual(card, panel, mission.id);
      for (const row of card) {
        forms.add(row.form ?? ObjectiveForm.Task);
        if (row.progress !== undefined) counted++;
      }
    }
    // The control: rows of every kind closed here, and some of them counted.
    assert.equal(forms.size, 5, 'a kind of row no mission closed on');
    assert.ok(counted > 0, 'no row that closed had a counter');
  });

  it('leave out a row the mission closed before giving', () => {
    // Asset Recovery gives the column at 12:30 and closes when all three assets
    // are home, which can come first.
    const column = LEDGER_ASSET_RECOVERY.objectives.find((o) => o.id === 'column')!;
    const early: MissionDefinition = {
      ...LEDGER_ASSET_RECOVERY,
      beats: [{ atTick: T(0, 1), kind: 'resolve', note: 'closed before the column is given' }],
    };
    assert.ok(column.revealAtTick! > T(0, 1), 'the premise: the column is not given yet');
    const { card, panel } = runToClose(matchFor(early), T(0, 3));
    assert.deepEqual(card, panel);
    assert.equal(
      card.some((row) => row.id === column.id),
      false,
      'the card listed an order the player never had'
    );
  });
});

describe('Item Nine: one choice, read as a record either way — §8', () => {
  it('keeps the record and its 0 of 2 s when the chair says nothing', () => {
    const row = rowOf(runToClose(matchFor(LEDGER_ITEM_NINE), T(13, 30)).card, 'the-record');
    assert.equal(row.form, ObjectiveForm.Record);
    assert.equal(row.status, ObjectiveStatus.Pending);
    assert.deepEqual(row.progress, { done: 0, of: 2 });
  });

  it('keeps the record and its full count when one ping reads the item out', () => {
    const match = matchFor(LEDGER_ITEM_NINE);
    let own: EchoSnapshot | undefined;
    while (match.tick < T(1) || own === undefined) {
      own = match.update(STEP_MS)?.get(LEDGER_ITEM_NINE.playerSlot) ?? own;
    }
    match.activeSonar(LEDGER_ITEM_NINE.playerSlot, own.units[0]!.id);
    const { card, panel } = runToClose(match, T(13, 30));
    assert.match(match.missionOver!.epilogue, /Item Nine is unsealed/);
    const row = rowOf(card, 'the-record');
    assert.equal(row.form, ObjectiveForm.Record);
    assert.equal(row.status, ObjectiveStatus.Met);
    assert.deepEqual(row.progress, { done: 2, of: 2 });
    assert.deepEqual(row, rowOf(panel, 'the-record'));
  });
});

describe('Sorrowgate: a rule stays a rule at the close', () => {
  it('sends the silence order as the rule the panel showed', () => {
    const row = rowOf(closedAtOnce(PROLOGUE_SORROWGATE).card, 'silence');
    assert.equal(row.form, ObjectiveForm.Rule);
    assert.equal(row.status, ObjectiveStatus.Met, 'an idling flight keeps it');
  });
});
