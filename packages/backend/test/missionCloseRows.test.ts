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
  UnitKind,
  type EchoSnapshot,
  type ObjectiveView,
} from '@echoes/shared';
import { Position } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { missionMapById } from '../src/sim/maps/index.ts';
import {
  LEDGER_ASSET_RECOVERY,
  LEDGER_ITEM_NINE,
  MISSIONS,
  PROLOGUE_SORROWGATE,
} from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/types.ts';
import { OPEN_ROLL_ROW_ID } from '../src/sim/missions/view.ts';
import { economyFor } from '../src/sim/world.ts';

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

/**
 * The card as the panel shows it: a roll that holds is one row there, and so are the tasks of one that
 * are open yet, and every row of either is on the card, which has the room (docs/ui-ux.md §10.5, "Rows
 * that repeat", #2668, #2674).
 */
function asThePanel(mission: MissionDefinition, card: ObjectiveView[]): ObjectiveView[] {
  const named = new Set(
    mission.objectives.filter(({ inRoll }) => inRoll === true).map(({ id }) => id)
  );
  const open = card.filter(({ id, status }) => named.has(id) && status === ObjectiveStatus.Pending);
  if (mission.roll?.open !== undefined && open.length > 1) {
    const { markerId: _, ...first } = open[0]!;
    const { text, gloss } = mission.roll.open;
    const one: ObjectiveView = {
      ...first,
      id: OPEN_ROLL_ROW_ID,
      text,
      gloss,
      progress: { done: open.filter(({ progress }) => progress!.done > 0).length, of: open.length },
      alsoMarkerIds: open.map(({ markerId }) => markerId!),
    };
    return card.flatMap((row) => (row === open[0] ? [one] : open.includes(row) ? [] : [row]));
  }
  const kept = card.filter(({ id, status }) => named.has(id) && status === ObjectiveStatus.Met);
  if (mission.roll === undefined || kept.length < 2) return card;
  const words = kept.length === named.size ? mission.roll.all : mission.roll.some;
  const progress = { done: kept.length, of: kept.length };
  const one = { ...kept[0]!, id: 'the-roll', ...words, progress };
  return card.flatMap((row) => (row === kept[0] ? [one] : kept.includes(row) ? [] : [row]));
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
      assert.deepEqual(asThePanel(mission, card), panel, mission.id);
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

describe('a row that is met for good keeps the count that met it', () => {
  const THIN_WATER = MISSIONS.find((mission) => mission.id === 'seeding-thin-water')!;
  const TRENCH = MISSIONS.find((mission) => mission.id === 'attending-trench-awakening')!;
  const CLOSE = (mission: MissionDefinition): number =>
    Math.max(...mission.beats.filter((beat) => beat.kind === 'resolve').map((b) => b.atTick));

  /** The player's snapshot after one second of play. */
  function second(match: Match, slot: number): EchoSnapshot {
    let own: EchoSnapshot | undefined;
    for (let i = 0; i < SIM.TICK_HZ; i++) own = match.update(STEP_MS)?.get(slot) ?? own;
    assert.ok(own !== undefined);
    return own;
  }

  it('when the tender that crossed has left the gate again', () => {
    // Without the strike at 13:00, past which a column still out reads as failed (§8, #2591).
    const open = { ...THIN_WATER, beats: THIN_WATER.beats.filter(({ kind }) => kind !== 'strike') };
    const match = matchFor(open);
    const own = second(match, THIN_WATER.playerSlot);
    const tender = own.units.find((unit) => unit.kind === UnitKind.Harvester)!.id;
    const gate = THIN_WATER.regions.find((region) => region.id === 'holdfast-gate')!;
    Position.x[tender] = gate.x + gate.widthM / 2;
    Position.y[tender] = gate.y + gate.heightM / 2;
    second(match, THIN_WATER.playerSlot);
    Position.y[tender] = gate.y + gate.heightM + 1000;
    match.world.tick = CLOSE(THIN_WATER);
    const { card, panel } = runToClose(match, SIM.TICK_HZ);
    assert.deepEqual(card, panel);
    const crossing = rowOf(card, 'crossing');
    assert.equal(crossing.status, ObjectiveStatus.Met);
    assert.deepEqual(crossing.progress, { done: 1, of: 1 }, 'met, and nobody counted');
    // The control: a row still open counts who is there now, and that is nobody.
    const column = rowOf(card, 'column');
    assert.equal(column.status, ObjectiveStatus.Pending);
    assert.deepEqual(column.progress, { done: 0, of: 6 });
  });

  it('when the band that was banked has been spent', () => {
    const match = matchFor(TRENCH);
    const economy = economyFor(match.world, TRENCH.playerSlot);
    economy.biomass = 260;
    second(match, TRENCH.playerSlot);
    economy.biomass = 40;
    match.world.tick = CLOSE(TRENCH);
    const band = rowOf(runToClose(match, SIM.TICK_HZ).card, 'the-band');
    assert.equal(band.status, ObjectiveStatus.Met);
    assert.deepEqual(band.progress, { done: 260, of: 260 });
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
