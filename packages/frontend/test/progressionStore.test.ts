/**
 * The progression record (#371).
 *
 * Two promises are defended here. The first is the settings store's: storage
 * can be absent, hostile or stale, and the shell still boots — a player whose
 * `localStorage` holds a foreign record gets an empty history, not a blank
 * screen. The second is this store's own, and is the reason it exists in the
 * shape it does: the write is **idempotent**, because `MatchRoom` re-sends
 * `missionOver` to a client that reconnects into an already-ended room, so one
 * conclusion can arrive twice.
 */
import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DRIFT,
  DRIFT_REGION_COUNT,
  MARR_PLATEAU_FILED,
  MissionOutcome,
  type DriftCarry,
  type MissionResultPayload,
} from '@echoes/shared';
import {
  driftCarryFor,
  emptyProgression,
  forgetUnsaved,
  hasPlayed,
  isMissionUnlocked,
  loadProgression,
  missionRecord,
  PROLOGUE_MISSION_ID,
  recordMissionResult,
  seenScenes,
  spentCadre,
  spentForMission,
  witnessedConclusions,
} from '../src/progression/store.ts';

const STORAGE_KEY = 'echoes.progression';
/** The only mission that spends (docs/mission-nineteen.md §13), and one that fields what it spent. */
const NINETEEN = 'chord-nineteen';
const CONCLAVE = 'chord-conclave';

/** A minimal in-memory localStorage, installed per test. */
function installStorage(): Map<string, string> {
  const backing = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => void backing.set(key, value),
    removeItem: (key: string) => void backing.delete(key),
  };
  return backing;
}

/** A `missionOver` payload, with only the fields this store reads populated. */
function result(
  missionId: string,
  outcome: MissionOutcome,
  scenes?: readonly string[],
  driftCarry?: DriftCarry
): MissionResultPayload {
  return {
    missionId,
    outcome,
    epilogue: 'The court adjourns.',
    objectives: [],
    scenes,
    driftCarry,
  };
}

/** A plateau as a match left it: one region dead, the rest merely worn. */
function grid(dead = 1): number[] {
  const health = new Array<number>(DRIFT_REGION_COUNT).fill(DRIFT.HEALTH_START - 9);
  for (let i = 0; i < dead; i++) health[i] = 0;
  return health;
}

/** A spending conclusion — `result` with the cadre ids a mission with attrition reports. */
function spending(
  missionId: string,
  outcome: MissionOutcome,
  spent: readonly string[]
): MissionResultPayload {
  return { ...result(missionId, outcome), spent };
}

describe('the progression record', () => {
  let backing: Map<string, string>;

  beforeEach(() => {
    backing = installStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('reads as empty from empty storage, and with no storage at all', () => {
    assert.deepEqual(loadProgression(), emptyProgression());
    delete (globalThis as { localStorage?: unknown }).localStorage;
    assert.deepEqual(loadProgression(), emptyProgression());
  });

  it('remembers a finished mission across a reload', () => {
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Complete));
    // A reload is a fresh read of the same backing store, which is what every
    // one of these helpers does — nothing is cached in module state.
    assert.equal(hasPlayed(PROLOGUE_MISSION_ID), true);
    assert.equal(missionRecord(PROLOGUE_MISSION_ID)?.outcome, MissionOutcome.Complete);
  });

  it('reports an unplayed mission as unplayed rather than as lost', () => {
    assert.equal(hasPlayed('ledger-asset-recovery'), false);
    assert.equal(missionRecord('ledger-asset-recovery'), undefined);
  });

  it('keeps contradictory endings with the same outcome across reloads and reconnects', () => {
    const id = 'ledger-item-nine';
    const concealed = {
      ...result(id, MissionOutcome.Complete),
      epilogue: 'The continuance carried.\n\nA gap is entered.',
    };
    const disclosed = { ...concealed, epilogue: 'Item Nine is unsealed.\nThe seat is spent.' };
    recordMissionResult(concealed);
    recordMissionResult(disclosed);
    recordMissionResult(concealed);
    recordMissionResult(disclosed);
    assert.deepEqual(witnessedConclusions(), [
      { missionId: id, readings: [concealed.epilogue, disclosed.epilogue] },
    ]);
    assert.equal(missionRecord(id)?.outcome, MissionOutcome.Complete);
  });

  it('keeps lost and partial readings in received order, independently of best outcome', () => {
    const id = 'chord-second-chord';
    for (const [outcome, epilogue] of [
      [MissionOutcome.Lost, 'Nothing is set.'],
      [MissionOutcome.Complete, 'The crystal is set.'],
      [MissionOutcome.Partial, 'The Order is short.'],
    ] as const) {
      recordMissionResult({ ...result(id, outcome), epilogue });
    }
    assert.deepEqual(loadProgression().conclusions[id], [
      'Nothing is set.',
      'The crystal is set.',
      'The Order is short.',
    ]);
    assert.equal(missionRecord(id)?.outcome, MissionOutcome.Complete);
  });

  it('collects by mission and preserves readings of missions removed from the catalogue', () => {
    recordMissionResult(result('retired-mission', MissionOutcome.Partial));
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Complete));
    assert.deepEqual(witnessedConclusions(), [
      { missionId: 'retired-mission', readings: ['The court adjourns.'] },
      { missionId: PROLOGUE_MISSION_ID, readings: ['The court adjourns.'] },
    ]);
  });

  it('does not reconstruct a conclusion from an older completion outcome', () => {
    backing.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: { 'ledger-item-nine': { outcome: MissionOutcome.Complete } },
      })
    );
    assert.deepEqual(witnessedConclusions(), []);
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Complete));
    assert.equal(missionRecord('ledger-item-nine')?.outcome, MissionOutcome.Complete);
    assert.equal(witnessedConclusions().length, 1);
  });

  it('drops malformed readings individually without trimming or rewriting valid text', () => {
    backing.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        conclusions: {
          'ledger-item-nine': [
            null,
            12,
            {},
            '',
            '   ',
            ' A reading.\n\nAnother. ',
            ' A reading.\n\nAnother. ',
          ],
          broken: 'not an array',
          empty: [],
        },
      })
    );
    assert.deepEqual(witnessedConclusions(), [
      { missionId: 'ledger-item-nine', readings: [' A reading.\n\nAnother. '] },
    ]);
    for (const invalid of [null, [], 7, 'bad']) {
      backing.set(STORAGE_KEY, JSON.stringify({ version: 1, conclusions: invalid }));
      assert.deepEqual(witnessedConclusions(), []);
    }
  });

  it('handles unusual mission keys without treating inherited properties as readings', () => {
    for (const id of ['__proto__', 'constructor', 'toString']) {
      recordMissionResult(result(id, MissionOutcome.Complete));
    }
    assert.deepEqual(
      witnessedConclusions().map(({ missionId }) => missionId),
      ['__proto__', 'constructor', 'toString']
    );
  });

  it('ignores blank epilogues without losing prior conclusions or the new outcome', () => {
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Lost));
    for (const epilogue of ['', ' \n\t ']) {
      recordMissionResult({
        ...result(PROLOGUE_MISSION_ID, MissionOutcome.Complete),
        epilogue,
      });
    }
    assert.deepEqual(loadProgression().conclusions[PROLOGUE_MISSION_ID], ['The court adjourns.']);
    assert.equal(missionRecord(PROLOGUE_MISSION_ID)?.outcome, MissionOutcome.Complete);
  });

  it('counts all three readings as played — Partial is a result, not a failure', () => {
    recordMissionResult(result('ledger-baffle', MissionOutcome.Partial));
    recordMissionResult(result('ledger-exposure', MissionOutcome.Lost));
    assert.equal(hasPlayed('ledger-baffle'), true);
    assert.equal(hasPlayed('ledger-exposure'), true);
  });

  it('keeps the best reading, so a replay never un-completes a mission', () => {
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete));
    recordMissionResult(result('seeding-tend', MissionOutcome.Lost));
    assert.equal(missionRecord('seeding-tend')?.outcome, MissionOutcome.Complete);
  });

  it('improves the reading when a replay goes better', () => {
    recordMissionResult(result('seeding-tend', MissionOutcome.Lost));
    recordMissionResult(result('seeding-tend', MissionOutcome.Partial));
    assert.equal(missionRecord('seeding-tend')?.outcome, MissionOutcome.Partial);
  });

  it('is idempotent, because a reconnection re-sends the same conclusion', () => {
    const payload = result('attending-attendance', MissionOutcome.Partial);
    recordMissionResult(payload);
    const after = recordMissionResult(payload);
    assert.deepEqual(after.missions['attending-attendance'], { outcome: MissionOutcome.Partial });
  });

  it('does not lose one mission when another mission is finished', () => {
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Complete));
    recordMissionResult(result('ledger-baffle', MissionOutcome.Partial));
    const loaded = loadProgression();
    assert.equal(loaded.missions[PROLOGUE_MISSION_ID]?.outcome, MissionOutcome.Complete);
    assert.equal(loaded.missions['ledger-baffle']?.outcome, MissionOutcome.Partial);
  });

  it('treats corrupt JSON as an empty history, not as an error', () => {
    backing.set(STORAGE_KEY, '{not json');
    assert.deepEqual(loadProgression(), emptyProgression());
  });

  it('treats a foreign version as an empty history', () => {
    backing.set(STORAGE_KEY, JSON.stringify({ version: 99, missions: { x: { outcome: 0 } } }));
    assert.deepEqual(loadProgression(), emptyProgression());
  });

  it('drops an unreadable entry without dropping its neighbours', () => {
    backing.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: {
          good: { outcome: MissionOutcome.Complete },
          noOutcome: {},
          notAnObject: 7,
          outOfRange: { outcome: 42 },
        },
      })
    );
    const loaded = loadProgression();
    assert.deepEqual(Object.keys(loaded.missions), ['good']);
  });

  it('carries through fields a later build added, rather than deleting them', () => {
    // The three systems queued behind this record add keys beside `missions`
    // and fields beside `outcome`. A build that has not learned about them
    // must not be the build that erases them on the next mission it writes.
    backing.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        driftHealth: { 'marr-plateau': 0.4 },
        missions: { 'seeding-tend': { outcome: MissionOutcome.Complete, seenScenes: ['a'] } },
      })
    );
    recordMissionResult(result('ledger-baffle', MissionOutcome.Partial));

    const raw = JSON.parse(backing.get(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
    assert.deepEqual(raw.driftHealth, { 'marr-plateau': 0.4 });
    const missions = raw.missions as Record<string, Record<string, unknown>>;
    assert.deepEqual(missions['seeding-tend'].seenScenes, ['a']);
  });

  it('survives storage that throws on write', () => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    // The result still stands on screen; only the memory of it is lost.
    assert.doesNotThrow(() => recordMissionResult(result('ledger-baffle', MissionOutcome.Lost)));
    forgetUnsaved();
  });
});

/**
 * docs/campaign.md §11: a browser that refuses storage keeps the record for the
 * session. Without that, a finished prologue would leave all twenty-eight doors
 * shut and nothing the player did could open them (#2473).
 */
describe('a record storage will not keep', () => {
  afterEach(() => {
    forgetUnsaved();
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  const refusals: readonly [string, () => void][] = [
    ['has no storage at all', () => delete (globalThis as { localStorage?: unknown }).localStorage],
    [
      'throws on every touch',
      () => {
        const refuse = () => {
          throw new Error('denied');
        };
        (globalThis as { localStorage?: unknown }).localStorage = {
          getItem: refuse,
          setItem: refuse,
          removeItem: refuse,
        };
      },
    ],
    [
      'reads and will not write',
      () => {
        installStorage();
        (globalThis.localStorage as { setItem: unknown }).setItem = () => {
          throw new Error('quota');
        };
      },
    ],
  ];

  for (const [name, refuse] of refusals) {
    it(`opens the campaigns for the session in a browser that ${name}`, () => {
      refuse();
      assert.equal(isMissionUnlocked('ledger-baffle'), false);
      recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Lost));
      assert.equal(isMissionUnlocked('ledger-baffle'), true);
      // And a second result joins the first rather than replacing it.
      recordMissionResult(result('ledger-baffle', MissionOutcome.Partial));
      assert.ok(hasPlayed(PROLOGUE_MISSION_ID) && hasPlayed('ledger-baffle'));
    });
  }

  it('writes what it held as soon as storage takes a write, over what is there', () => {
    const backing = installStorage();
    const storage = globalThis.localStorage as { setItem: unknown };
    const write = storage.setItem;
    storage.setItem = () => {
      throw new Error('quota');
    };
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Partial));
    // Another tab finishes a mission meanwhile, and must not lose it.
    const other = { version: 1, missions: { 'seeding-tend': { outcome: 0 } } };
    backing.set(STORAGE_KEY, JSON.stringify(other));

    storage.setItem = write;
    recordMissionResult(result('ledger-baffle', MissionOutcome.Partial));
    const kept = JSON.parse(backing.get(STORAGE_KEY)!) as { missions: object };
    assert.deepEqual(Object.keys(kept.missions).sort(), [
      'ledger-baffle',
      PROLOGUE_MISSION_ID,
      'seeding-tend',
    ]);
  });
});

describe('the unlock rule', () => {
  beforeEach(() => {
    installStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('offers the prologue on a first boot', () => {
    assert.equal(isMissionUnlocked(PROLOGUE_MISSION_ID), true);
  });

  it('withholds the faction campaigns until the prologue is finished', () => {
    assert.equal(isMissionUnlocked('ledger-asset-recovery'), false);
    assert.equal(isMissionUnlocked('chord-aptitude'), false);
  });

  it('frees every campaign at once, in no order — campaign.md §1', () => {
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Lost));
    // A fourth mission is open without its first three, because §1 refuses to
    // have an ordering inside a campaign.
    assert.equal(isMissionUnlocked('ledger-exposure'), true);
    assert.equal(isMissionUnlocked('attending-intake'), true);
    assert.equal(isMissionUnlocked('seeding-thin-water'), true);
  });

  it('opens on any reading of the prologue, including a lost one', () => {
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Lost));
    assert.equal(isMissionUnlocked('ledger-asset-recovery'), true);
  });
});

describe('the seen-scene set (#378)', () => {
  beforeEach(() => {
    installStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('remembers nothing on a first boot', () => {
    assert.deepEqual(emptyProgression().scenes, {});
    assert.equal(seenScenes().size, 0);
  });

  it('records the scenes a conclusion names', () => {
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete, [MARR_PLATEAU_FILED]));
    assert.equal(seenScenes().has(MARR_PLATEAU_FILED), true);
  });

  it('records nothing for a mission that witnessed nothing', () => {
    // A quiet, unfiled Tend is a completed Tend that saw no scene — which is
    // the whole reason the set is keyed by scene and not by mission id.
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete, []));
    assert.equal(seenScenes().size, 0);
  });

  it('takes a payload from a build that sends no scenes at all', () => {
    recordMissionResult(result('ledger-baffle', MissionOutcome.Complete));
    assert.equal(seenScenes().size, 0);
  });

  it('unions rather than replaces, so a replayed conclusion is a no-op', () => {
    // The reconnect case: `MatchRoom` re-sends `missionOver` to a client that
    // rejoins an ended room, and the same scene arriving twice must not differ
    // from it arriving once.
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete, [MARR_PLATEAU_FILED]));
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete, [MARR_PLATEAU_FILED]));
    assert.deepEqual([...seenScenes()], [MARR_PLATEAU_FILED]);
  });

  it('never un-witnesses a scene a later, quieter run did not repeat', () => {
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete, [MARR_PLATEAU_FILED]));
    recordMissionResult(result('seeding-tend', MissionOutcome.Complete, []));
    assert.equal(seenScenes().has(MARR_PLATEAU_FILED), true);
  });

  it('reads a record written before this key existed as an empty set', () => {
    // #371's promise, tested rather than trusted: the first sibling key added
    // to the record needs no migration.
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: { 'seeding-tend': { outcome: MissionOutcome.Complete } },
      })
    );
    assert.deepEqual(loadProgression().scenes, {});
    assert.equal(hasPlayed('seeding-tend'), true);
  });

  it('drops one nonsense entry rather than the whole set', () => {
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: {},
        scenes: { [MARR_PLATEAU_FILED]: true, 'half-written': 'yes', broken: null },
      })
    );
    assert.deepEqual(loadProgression().scenes, { [MARR_PLATEAU_FILED]: true });
  });
});

/**
 * Cross-mission Drift Health — docs/campaign.md §2 rule 5, the record's half
 * of it. The rule is about *ground*, so everything here is keyed by map.
 */
describe('the ground a mission left behind', () => {
  beforeEach(() => {
    installStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('remembers it by map, so the next mission on that water finds it', () => {
    const health = grid();
    recordMissionResult(
      result('seeding-tend', MissionOutcome.Complete, undefined, {
        mapId: 'marr-plateau',
        health,
      })
    );
    // Keyed by map and not by mission: the pair §2 rule 5 was written for
    // share `marr-plateau`, and *Convocation* is the one that has to find it.
    assert.deepEqual(driftCarryFor('seeding-convocation', 'marr-plateau'), health);
    assert.equal(
      driftCarryFor('attending-intake', 'banding-ground'),
      undefined,
      'other water is untouched'
    );
  });

  it('takes the latest reading rather than the kindest one', () => {
    recordMissionResult(
      result('seeding-tend', MissionOutcome.Complete, undefined, {
        mapId: 'marr-plateau',
        health: grid(4),
      })
    );
    recordMissionResult(
      result('seeding-convocation', MissionOutcome.Lost, undefined, {
        mapId: 'marr-plateau',
        health: grid(1),
      })
    );
    // The outcome ladder keeps the best; the ground keeps the last. A "best
    // of" here would let a replay launder a map the player had wrecked.
    assert.deepEqual(driftCarryFor('seeding-tend', 'marr-plateau'), grid(1));
    assert.equal(missionRecord('seeding-tend')?.outcome, MissionOutcome.Complete);
  });

  it('is a no-op when the same conclusion arrives twice', () => {
    const payload = result('seeding-tend', MissionOutcome.Partial, undefined, {
      mapId: 'marr-plateau',
      health: grid(2),
    });
    recordMissionResult(payload);
    const after = loadProgression();
    recordMissionResult(payload);
    assert.deepEqual(loadProgression(), after);
  });

  it('records nothing for a result that carries no ground', () => {
    recordMissionResult(result('prologue-sorrowgate', MissionOutcome.Complete));
    assert.deepEqual(loadProgression().drift, {});
  });

  it('drops a stored grid that no room would accept, and only that one', () => {
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: {},
        scenes: {},
        drift: {
          'marr-plateau': grid(),
          // Well-formed and healthier than the ground opens at — the shape a
          // hand-edited record takes when someone wants an easier mission.
          'ventfront-divide': new Array<number>(DRIFT_REGION_COUNT).fill(100),
          'kelp-labyrinth': [0, 0],
          'thermal-vein': 'wrecked',
        },
      })
    );
    assert.deepEqual(loadProgression().drift, { 'marr-plateau': grid() });
  });

  it('reads as no carry at all from a record written before it existed', () => {
    installStorage().set(STORAGE_KEY, JSON.stringify({ version: 1, missions: {}, scenes: {} }));
    assert.deepEqual(loadProgression().drift, {});
    assert.equal(driftCarryFor('seeding-convocation', 'marr-plateau'), undefined);
  });

  /** One concluded attempt, and the ground it left. */
  const attempt = (missionId: string, mapId: string, health: number[]) =>
    recordMissionResult(result(missionId, MissionOutcome.Lost, undefined, { mapId, health }));

  it('opens every attempt at one mission where the first one opened (#2637)', () => {
    // docs/bestiary.md §6. Each attempt at *Intake* opened on what the one before had worn out, and
    // from the third or fourth on its band could not be met by a player who hunted every animal.
    for (const dead of [2, 5, 9]) {
      attempt('attending-intake', 'banding-ground', grid(dead));
      assert.equal(driftCarryFor('attending-intake', 'banding-ground'), undefined, 'whole ground');
      assert.deepEqual(loadProgression().drift['banding-ground'], grid(dead), 'as it was left');
    }
  });

  it('opens it on what the mission before it left, and leaves the next one its own', () => {
    const open = (missionId: string) => driftCarryFor(missionId, 'marr-plateau');
    attempt('seeding-tend', 'marr-plateau', grid(2));
    for (const dead of [4, 6]) {
      attempt('seeding-convocation', 'marr-plateau', grid(dead));
      assert.deepEqual(
        open('seeding-convocation'),
        grid(2),
        'another attempt: where the first did'
      );
      assert.deepEqual(open('seeding-tend'), grid(dead), 'a return: what the last attempt left');
    }
    // And back again: a return is an attempt of its own, and opens its own run of them.
    attempt('seeding-tend', 'marr-plateau', grid(8));
    assert.deepEqual(open('seeding-tend'), grid(6));
    assert.deepEqual(open('seeding-convocation'), grid(8));
  });

  it('reads an older record by who can have worn the map', () => {
    // A build before #2637 kept the grid and not who left it. Intake stands on its map alone, so
    // every mark on it is an attempt's; the plateau's may be either mission's, and is read as before.
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: {},
        drift: { 'banding-ground': grid(9), 'marr-plateau': grid(3) },
      })
    );
    assert.deepEqual(loadProgression().opened, {});
    assert.equal(driftCarryFor('attending-intake', 'banding-ground'), undefined);
    assert.deepEqual(driftCarryFor('seeding-convocation', 'marr-plateau'), grid(3));
    attempt('attending-intake', 'banding-ground', grid(9));
    assert.equal(driftCarryFor('attending-intake', 'banding-ground'), undefined);
  });

  it('drops an opening that names no mission or no ground a room would take, and only that one', () => {
    const kept = { missionId: 'seeding-convocation', health: grid(2) };
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: {},
        drift: { 'marr-plateau': grid(4) },
        opened: {
          'marr-plateau': kept,
          'banding-ground': { missionId: 'attending-intake' },
          'shallow-band': { missionId: 7 },
          'the-rest': { missionId: 'chord-aptitude', health: [0, 0] },
          'the-fifth': 'wrecked',
          'the-first': null,
        },
      })
    );
    assert.deepEqual(loadProgression().opened, {
      'marr-plateau': kept,
      'banding-ground': { missionId: 'attending-intake' },
    });
    assert.deepEqual(driftCarryFor('seeding-convocation', 'marr-plateau'), grid(2));
  });
});

describe('the spent roster (#380)', () => {
  beforeEach(() => {
    installStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('remembers nothing on a first boot', () => {
    assert.deepEqual(emptyProgression().spent, {});
    assert.equal(spentCadre('chord').size, 0);
  });

  it('keeps the hulls a spending conclusion names, under the mission’s campaign', () => {
    recordMissionResult(spending(NINETEEN, MissionOutcome.Partial, ['third']));
    assert.deepEqual([...spentCadre('chord')], ['third']);
    // And by mission, as the briefing asks (#2475): every mission of the
    // campaign, nobody else's, and nothing for an id no build has.
    assert.deepEqual([...spentForMission('chord-rim-deposits')], ['third']);
    assert.equal(spentForMission('ledger-prospect').size, 0);
    assert.equal(spentForMission('no-such-mission').size, 0);
    // Keyed by campaign: the Order's Third is nobody else's.
    assert.equal(spentCadre('ledger').size, 0);
    assert.equal(spentCadre('prologue').size, 0);
  });

  it('unions rather than replaces — a spent hull is never un-spent', () => {
    recordMissionResult(spending(NINETEEN, MissionOutcome.Partial, ['third']));
    // A second, worse run of the same tide spends another and gives none back.
    recordMissionResult(spending(NINETEEN, MissionOutcome.Lost, ['fifth']));
    assert.deepEqual([...spentCadre('chord')].sort(), ['fifth', 'third']);
    // And a perfect run afterwards returns nothing either.
    recordMissionResult(spending(NINETEEN, MissionOutcome.Complete, []));
    assert.deepEqual([...spentCadre('chord')].sort(), ['fifth', 'third']);
  });

  it('takes a replayed conclusion as a no-op', () => {
    // The reconnect case: `MatchRoom` re-sends `missionOver` into an ended
    // room, and the same loss arriving twice is one loss.
    const payload = spending(NINETEEN, MissionOutcome.Partial, ['third']);
    recordMissionResult(payload);
    const after = recordMissionResult(payload);
    assert.deepEqual(after.spent, { chord: { third: true } });
  });

  it('changes nothing on a payload that carries no spent field', () => {
    // Every mission that does not author attrition sends none — Conclave
    // fields the Third and loses it and says nothing, and the Third returns.
    recordMissionResult(spending(NINETEEN, MissionOutcome.Partial, ['third']));
    const after = recordMissionResult(result(CONCLAVE, MissionOutcome.Lost));
    assert.deepEqual(after.spent, { chord: { third: true } });
    assert.deepEqual(after.missions[CONCLAVE], { outcome: MissionOutcome.Lost });
  });

  it('spends nothing for a mission this build cannot place in a campaign', () => {
    // The outcome is still stored — the id is the player's history — but
    // there is no campaign to charge the hulls to.
    const after = recordMissionResult(spending('gone-mission', MissionOutcome.Lost, ['x']));
    assert.equal(hasPlayed('gone-mission'), true);
    assert.deepEqual(after.spent, {});
  });

  it('reads a record written before this key existed as nothing spent', () => {
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: { [NINETEEN]: { outcome: MissionOutcome.Partial } },
        scenes: {},
      })
    );
    assert.deepEqual(loadProgression().spent, {});
    assert.equal(spentCadre('chord').size, 0);
    assert.equal(hasPlayed(NINETEEN), true);
  });

  it('drops one corrupt entry rather than the set, at either level', () => {
    installStorage().set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        missions: {},
        spent: {
          chord: { third: true, 'half-written': 'yes', broken: null, fifth: true },
          ledger: 7,
          seeding: null,
        },
      })
    );
    assert.deepEqual(loadProgression().spent, { chord: { third: true, fifth: true } });
    assert.deepEqual([...spentCadre('chord')].sort(), ['fifth', 'third']);
    assert.equal(spentCadre('ledger').size, 0);
  });

  it('carries the set through a write from a build that learned about it', () => {
    // The sibling-key promise, the other way round: writing a mission record
    // must not lose the roster beside it.
    const backing = installStorage();
    recordMissionResult(spending(NINETEEN, MissionOutcome.Partial, ['third']));
    recordMissionResult(result(PROLOGUE_MISSION_ID, MissionOutcome.Complete));
    const raw = JSON.parse(backing.get(STORAGE_KEY) ?? '{}') as { spent: unknown };
    assert.deepEqual(raw.spent, { chord: { third: true } });
  });
});
