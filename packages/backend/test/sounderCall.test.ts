/**
 * The Sounder's answering call, and who is sent it (#2231).
 *
 * docs/audio-direction.md §5: "the only sound in the game that means *you have
 * made a mistake that is now coming*". Two things about it are the server's to
 * hold. It goes to the player it is about and to nobody else, because a call told
 * to a whole table would announce that somebody had pinged. And it says that it was
 * made and not one thing more.
 *
 * Played against a live match, creature and all: who is called is a question about
 * what the ladder chose, twice a second, from everything it could hear.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DRIFT,
  Faction,
  FaunaSpecies,
  FaunaStage,
  MissionOutcome,
  ObjectiveStatus,
  SIM,
  StructureKind,
  UnitKind,
  faunaStatsFor,
  type EchoSnapshot,
} from '@echoes/shared';
import { Acoustic, Fauna, Health, Owner } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { VENTFRONT_DIVIDE, missionMapById } from '../src/sim/maps/index.ts';
import { PROLOGUE_SORROWGATE } from '../src/sim/missions/index.ts';
import type { MissionBeat, MissionDefinition } from '../src/sim/missions/index.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { spawnFauna, spawnStructure, spawnUnit } from '../src/sim/world.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const SOUNDER = faunaStatsFor(FaunaSpecies.Sounder);
const DEEP = SOUNDER.workingDepthM;

/** Two commanders in deep water with nothing alive in it but what a test puts there. */
function deepMatch(): Match {
  const match = new Match(
    { ...VENTFRONT_DIVIDE, id: 'test-sounder-call', regions: [], hazards: [] },
    { fauna: false, seed: 2231, terrain: new Terrain(8000, 8000, 250) }
  );
  match.addPlayer(0, Faction.Bathyarch);
  match.addPlayer(1, Faction.Bathyarch);
  return match;
}

/** A yard that is as loud as a working one, and does nothing else. */
function yard(match: Match, slot: number, x: number): number {
  return spawnStructure(match.world, {
    kind: StructureKind.Refinery,
    slot,
    faction: Faction.Bathyarch,
    x,
    y: 4000,
    prebuilt: true,
    depth: DEEP,
  });
}

interface Pass {
  atS: number;
  stage: FaunaStage;
  sig: number;
  snapshots: Map<number, EchoSnapshot>;
}

/** Every Echo pass over `seconds`, with what the creature was doing on it. */
function passes(match: Match, creature: number, seconds: number, each = (): void => {}): Pass[] {
  const out: Pass[] = [];
  for (let i = 0; i < seconds * SIM.TICK_HZ; i++) {
    each();
    const snapshots = match.update(STEP_MS);
    if (snapshots === null) continue;
    out.push({
      atS: match.world.tick / SIM.TICK_HZ,
      stage: Fauna.stage[creature] as FaunaStage,
      sig: Acoustic.sig[creature]!,
      snapshots,
    });
  }
  return out;
}

const called = (run: Pass[], slot: number): Pass[] =>
  run.filter(({ snapshots }) => snapshots.get(slot)?.sounderCall === true);

describe("the Sounder's answering call", () => {
  it('goes to whoever it has turned on, as it turns, and to nobody else', () => {
    const match = deepMatch();
    yard(match, 0, 4000);
    // Close enough to hear everything the creature does, and far too quiet to be what
    // it is answering.
    spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 1,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 4000,
      depth: DEEP,
    });
    const creature = spawnFauna(match.world, { species: FaunaSpecies.Sounder, x: 4500, y: 4000 });
    const run = passes(match, creature, 30);

    const turned = run.find(({ stage }) => stage !== FaunaStage.Ambient);
    assert.ok(turned !== undefined, 'the premise: a yard 500 m off wakes it');
    assert.equal(turned.stage, FaunaStage.Interested);
    const calls = called(run, 0);
    assert.equal(calls.length, 1, 'one mistake is one call');
    // docs/bestiary.md §2: it turns toward the source when it is Interested, which is
    // as long before the charge as the ladder allows. What it is ahead of is the
    // charge, and not the contact: a yard this near has heard it all along.
    assert.equal(calls[0]!.atS, turned.atS);
    assert.equal(turned.sig, SOUNDER.sigActive);
    const charge = run.find(({ stage }) => stage === FaunaStage.Committed);
    assert.ok(charge !== undefined, 'and it does come');
    assert.ok(charge.atS - calls[0]!.atS > 15, `${charge.atS - calls[0]!.atS} s of warning`);
    assert.deepEqual(called(run, 1), [], 'the other commander was told somebody was loud');
  });

  it('says that it was made, and nothing of where, how far or what', () => {
    const match = deepMatch();
    const target = yard(match, 0, 4000);
    const creature = spawnFauna(match.world, { species: FaunaSpecies.Sounder, x: 4500, y: 4000 });
    const [call] = called(passes(match, creature, 30), 0);
    const snapshot = call!.snapshots.get(0)!;
    assert.equal(snapshot.sounderCall, true, 'the whole of it is one bit');
    assert.ok(
      !snapshot.selfEvents.some(({ unitId }) => unitId === target),
      'and nothing beside it names the building it is coming for'
    );
  });

  it('is not made again while it is still after them, and is once it has let them be', () => {
    const match = deepMatch();
    const target = yard(match, 0, 4000);
    const creature = spawnFauna(match.world, { species: FaunaSpecies.Sounder, x: 4500, y: 4000 });
    // Kept whole, so it passes through, lets go and takes hold again as it does over
    // anything too big to die in one crossing.
    let letGo = 0;
    let before = FaunaStage.Ambient;
    const held = passes(match, creature, 60, () => {
      Health.hp[target] = Health.max[target]!;
      const stage = Fauna.stage[creature] as FaunaStage;
      if (stage === FaunaStage.Cooling && before === FaunaStage.Committed) letGo++;
      before = stage;
    });
    assert.ok(letGo > 10, `the premise: it let go of them and took hold again, ${letGo} times`);
    assert.equal(called(held, 0).length, 1);

    // Gone quiet for as long as it takes to lose interest, and then loud again.
    const slot = Owner.slot[target]!;
    Health.hp[target] = 0;
    assert.deepEqual(called(passes(match, creature, DRIFT.COOL_AFTER_S + 5), slot), []);
    yard(match, 0, 4000);
    assert.equal(called(passes(match, creature, 30), slot).length, 1, 'a new mistake');
  });

  it('is made to the next commander when it turns on them instead', () => {
    const match = deepMatch();
    yard(match, 0, 4000);
    const creature = spawnFauna(match.world, { species: FaunaSpecies.Sounder, x: 4500, y: 4000 });
    assert.equal(called(passes(match, creature, 10), 1).length, 0);
    // Nearer, so louder: the ladder's one rule.
    yard(match, 1, 4800);
    const run = passes(match, creature, 10);
    assert.equal(called(run, 1).length, 1);
    assert.equal(called(run, 0).length, 0, 'and the first is not told again');
  });
});

const T = (seconds: number): number => seconds * SIM.TICK_HZ;
const beat = (over: Partial<Extract<MissionBeat, { kind: 'creature' }>>): MissionBeat => ({
  atTick: 0,
  kind: 'creature',
  tag: 'colossus',
  driveTo: { x: 1700, y: 3500 },
  untilTick: T(30),
  loud: true,
  note: '',
  ...over,
});

/** Sorrowgate's water and its player, with these beats and no other. */
function mission(beats: MissionBeat[]): MissionDefinition {
  return {
    ...PROLOGUE_SORROWGATE,
    id: 'test-sounder-call',
    fauna: false,
    runsItsLength: true,
    regions: [],
    lifts: [],
    markers: [],
    locks: [],
    arrayTag: undefined,
    silenceCeilingSig: 100,
    debtCapS: 0,
    escortRadiusM: 0,
    parties: PROLOGUE_SORROWGATE.parties
      .filter(({ slot }) => slot === PROLOGUE_SORROWGATE.playerSlot)
      .map((party) => ({ ...party, structures: undefined })),
    objectives: [
      {
        id: 'stood',
        text: 'Stand.',
        initial: ObjectiveStatus.Pending,
        terminal: true,
        predicate: { kind: 'survive', role: 'tender', count: 1 },
      },
    ],
    conditionalBeats: [],
    beats: [...beats, { atTick: T(60), kind: 'resolve', note: '' }],
    epilogue: {
      [MissionOutcome.Complete]: '',
      [MissionOutcome.Partial]: '',
      [MissionOutcome.Lost]: '',
    },
  };
}

describe('a mission that drives one', () => {
  /** Ticks on which the player was called, over the whole of `beats`. */
  function calledOn(beats: MissionBeat[]): { calls: number[]; seen: number | undefined } {
    const match = new Match(missionMapById(PROLOGUE_SORROWGATE.mapId)!, {
      mission: mission(beats),
      fauna: false,
      seed: 41,
    });
    const calls: number[] = [];
    let seen: number | undefined;
    for (let i = 0; i < T(40); i++) {
      const own = match.update(STEP_MS)?.get(PROLOGUE_SORROWGATE.playerSlot);
      match.takeMissionView();
      if (own === undefined) continue;
      if (own.sounderCall === true) calls.push(match.world.tick);
      if (own.contacts.length > 0) seen ??= match.world.tick;
    }
    return { calls, seen };
  }
  const spawnAt = { x: 1600, y: 3400, depthM: 2200 };

  it('calls the player on the beat, ahead of the contact when the beat brings the creature in', () => {
    const { calls, seen } = calledOn([
      beat({ atTick: T(10), species: FaunaSpecies.Sounder, spawnAt }),
    ]);
    assert.deepEqual(calls, [T(10)]);
    assert.ok(seen !== undefined && seen > T(10), `on the chart at ${seen}, called at ${calls[0]}`);
  });

  it('calls again when a later beat turns it round, and not when one sends it away', () => {
    // Sorrowgate's three: it comes at 09:20, leaves at 10:40 and turns at 14:30.
    const { calls } = calledOn([
      beat({ atTick: T(5), species: FaunaSpecies.Sounder, spawnAt, untilTick: T(15) }),
      beat({ atTick: T(15), loud: false, driveTo: { x: 1500, y: 3300 }, untilTick: T(25) }),
      beat({ atTick: T(25), untilTick: T(35) }),
    ]);
    assert.deepEqual(calls, [T(5), T(25)]);
  });

  it('is silent for any other animal, however loud the beat', () => {
    const { calls } = calledOn([beat({ atTick: T(10), species: FaunaSpecies.Draymaw, spawnAt })]);
    assert.deepEqual(calls, []);
  });
});
