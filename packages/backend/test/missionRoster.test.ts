/**
 * The spent roster — docs/campaign.md §7 row 3, "Every unit lost in this
 * mission is gone for the rest of the campaign", built for #380 and carried
 * by docs/mission-nineteen.md §13.
 *
 * Three things are held here, and the third is the mission:
 *
 * - **The bound at the door** (`validateSpent`). The record lives in the
 *   client's storage, so the room can never learn what a client *failed* to
 *   present; what it can do is refuse a shape the record never writes and
 *   keep only the names this mission could act on. That asymmetry is stated
 *   in `roster.ts` and tested rather than trusted here.
 * - **The derived definition** (`fieldDefinition`). A mission fielded short
 *   is a new object and the authored literal is untouched. The record moves
 *   hulls and never a rung (#612): no row is removed, no `terminal` or
 *   `keystone` flag changes, and the one count that is re-read is a `survive`
 *   count, which is a roll call of the party that sailed.
 * - **The acceptance, played.** A hull entered at the Rest is named at
 *   Nineteen's close, and *Conclave* seats five under that name; a hull lost
 *   on a tide that does not spend is named nowhere. Driven against the real
 *   `Match` rather than the runtime alone, because "the hull is not there" is
 *   a claim about the world and the seating order, not about a filter.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  MissionOutcome,
  ObjectiveStatus,
  SIM,
  briefingOrders,
  spentGloss,
  statsFor,
  type EchoSnapshot,
  type MissionView,
} from '@echoes/shared';
import { Health, Position } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { missionMapById } from '../src/sim/maps/index.ts';
import {
  CHORD_APTITUDE,
  CHORD_CONCLAVE,
  CHORD_NINETEEN,
  CHORD_RIM_DEPOSITS,
  CHORD_SECOND_CHORD,
  CHORD_THE_THREE,
  MISSIONS,
  fieldDefinition,
  validateSpent,
  type MissionDefinition,
  type MissionObjective,
  type MissionUnit,
} from '../src/sim/missions/index.ts';
import { CADRE_CALLSIGNS } from '../src/sim/missions/roster.ts';
import { OPEN_ROLL_ROW_ID, openRow } from '../src/sim/missions/view.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

/** The hulls a mission seats for the player. */
function playerUnits(mission: MissionDefinition): readonly MissionUnit[] {
  return mission.parties.find((p) => p.slot === mission.playerSlot)!.units;
}

/** Every cadre id a mission's player party authors. */
function cadreOf(mission: MissionDefinition): string[] {
  return playerUnits(mission)
    .map((unit) => unit.cadre)
    .filter((cadre): cadre is string => cadre !== undefined);
}

interface Run {
  outcome: MissionOutcome;
  spent: readonly string[];
  /** The player's hull count on the first snapshot — what was actually seated. */
  seated: number;
  /** The seated hulls' positions, so an absence can be named. */
  positions: readonly { x: number; y: number }[];
  /** The close as the player reads it — epilogue, then the objective readings. */
  epilogue: string;
}

/**
 * Play a mission with no orders, killing one authored hull at the first
 * snapshot, until it closes.
 *
 * The hull is found by its authored seat rather than by snapshot index, for
 * `missionAptitude.test.ts`' reason: it is the one mapping that cannot go
 * quietly wrong if the spawn order ever changes. Killed by writing its hull
 * points, which is what every weapon in the game does last; `reap` removes it
 * before the Echo tick the mission runs on, so the runtime sees it gone on the
 * same pass. The cap is the header's own long end plus a margin, and a mission
 * that has not closed by then fails the test rather than the process.
 */
function play(
  mission: MissionDefinition,
  kill: string | null,
  spent: ReadonlySet<string> = new Set()
): Run {
  const match = new Match(missionMapById(mission.mapId)!, {
    mission,
    fauna: false,
    seed: 4,
    spent,
  });
  const target = kill === null ? null : playerUnits(mission).find((u) => u.tag === kill)!;
  let seated = -1;
  let positions: { x: number; y: number }[] = [];
  let killed = kill === null;
  const cap = (mission.lengthBandS[1] + 120) * SIM.TICK_HZ;
  for (let tick = 0; tick < cap && match.missionOver === null; tick++) {
    const own = match.update(STEP_MS)?.get(mission.playerSlot) as EchoSnapshot | undefined;
    if (own === undefined) continue;
    if (seated < 0) {
      seated = own.units.length;
      positions = own.units.map((u) => ({ x: u.x, y: u.y }));
    }
    if (!killed && target !== null) {
      const hull = own.units.find((u) => Math.hypot(u.x - target.x, u.y - target.y) < 1);
      if (hull !== undefined) {
        Health.hp[hull.id] = 0;
        killed = true;
      }
    }
  }
  const over = match.missionOver;
  assert.ok(over !== null, `${mission.id} never closed`);
  assert.ok(killed, `${mission.id}: "${kill}" was never found to kill`);
  return { outcome: over.outcome, spent: over.spent, seated, positions, epilogue: over.epilogue };
}

describe('validateSpent — the bound the room puts on a client’s record', () => {
  it('refuses a set that is not an array', () => {
    // The record writes an array and nothing else; anything else on the wire
    // is a client the room should not be guessing for.
    assert.equal(validateSpent(undefined, CHORD_CONCLAVE), null);
    assert.equal(validateSpent(null, CHORD_CONCLAVE), null);
    assert.equal(validateSpent('third', CHORD_CONCLAVE), null);
    assert.equal(validateSpent({ third: true }, CHORD_CONCLAVE), null);
  });

  it('refuses the whole set on one entry that is not a string', () => {
    // Whole, not entry-by-entry: a set with a number in it was not written by
    // `progression/store.ts`, so nothing else in it is trusted either.
    assert.equal(validateSpent(['voice', 7], CHORD_CONCLAVE), null);
    assert.equal(validateSpent([null], CHORD_CONCLAVE), null);
    assert.equal(validateSpent([['voice']], CHORD_CONCLAVE), null);
  });

  it('accepts the empty array as nothing spent', () => {
    assert.deepEqual([...validateSpent([], CHORD_CONCLAVE)!], []);
  });

  it('keeps every id this mission fields and drops nothing that is valid', () => {
    const all = cadreOf(CHORD_CONCLAVE);
    assert.equal(all.length, 6, 'Conclave seats the six');
    assert.deepEqual([...validateSpent(all, CHORD_CONCLAVE)!].sort(), [...all].sort());
  });

  it('drops an id no player-party hull of this mission authors, rather than refusing', () => {
    // Not a tamper, and the normal case: the client presents the campaign's
    // whole set to every mission of the campaign, and The Three fields three
    // of Nineteen's six. A name a mission cannot act on is a name it has no
    // reason to keep — and a name nobody authors filters nothing either way.
    const kept = validateSpent(['third', 'voice', 'nobody'], CHORD_SECOND_CHORD)!;
    assert.deepEqual([...kept], ['voice']);
  });

  it('gives a mission that fields none of the presented ids an empty set', () => {
    // Aptitude names no cadre at all — mission 1 has nothing to have spent —
    // and a Knights player reaching it with a full set is still seated whole.
    assert.deepEqual([...validateSpent(cadreOf(CHORD_NINETEEN), CHORD_APTITUDE)!], []);
  });

  it('never invents an id, whatever it is handed', () => {
    for (const mission of MISSIONS) {
      const fielded = new Set(cadreOf(mission));
      const kept = validateSpent(['voice', 'first', 'x', ''], mission);
      assert.ok(kept !== null, `${mission.id}: a well-formed array was refused`);
      for (const id of kept) assert.ok(fielded.has(id), `${mission.id}: kept "${id}"`);
    }
  });
});

describe('fieldDefinition — the mission as it is fielded once the record has spoken', () => {
  it('returns the same object when nothing is spent', () => {
    // Identity, not equality: every caller that compares a definition to a
    // catalogue entry keeps meaning what it meant.
    assert.equal(fieldDefinition(CHORD_CONCLAVE, new Set()), CHORD_CONCLAVE);
    // And when the set names nobody this mission seats — the Three fields
    // three of the six, and a spent Fifth changes nothing there.
    assert.equal(fieldDefinition(CHORD_CONCLAVE, new Set(['nobody'])), CHORD_CONCLAVE);
  });

  it('seats one fewer under the spent name and touches no scripted party', () => {
    const fielded = fieldDefinition(CHORD_CONCLAVE, new Set(['voice']));
    assert.notEqual(fielded, CHORD_CONCLAVE);
    const party = playerUnits(fielded);
    assert.equal(party.length, playerUnits(CHORD_CONCLAVE).length - 1);
    assert.ok(
      party.every((u) => u.tag !== 'the-voice'),
      'the Voice is not seated'
    );
    assert.ok(party.every((u) => u.cadre !== 'voice'));
    // The scripted parties are the very same objects, not copies: a spent set
    // names the player's own hulls and the opposition is not theirs to lose.
    for (const party of CHORD_CONCLAVE.parties) {
      if (party.slot === CHORD_CONCLAVE.playerSlot) continue;
      assert.ok(fielded.parties.includes(party), `slot ${party.slot} was rebuilt`);
    }
    // Everything the literal authored that is not a party, a predicate or a
    // conditional beat rides through by reference too.
    assert.equal(fielded.beats, CHORD_CONCLAVE.beats);
    assert.equal(fielded.soundings, CHORD_CONCLAVE.soundings);
    assert.equal(fielded.markers, CHORD_CONCLAVE.markers);
  });

  it('clamps a survive count to what was fielded, and leaves the other roles alone', () => {
    // Rim Deposits: three cutters, `survive cutter count 3`. With the First
    // entered at the Rest, `cutter-a` is not seated and the row asks for the
    // two that came — a count of three over two hulls would read Lost at
    // tick zero on a raid that has lost nobody yet.
    const fielded = fieldDefinition(CHORD_RIM_DEPOSITS, new Set(['first']));
    const cutters = fielded.objectives.find((o) => o.id === 'the-cutters')!;
    assert.deepEqual(cutters.predicate, { kind: 'survive', role: 'cutter', count: 2 });
    // The escort row is untouched — its three all came — and is the authored
    // object rather than a copy.
    const escort = fielded.objectives.find((o) => o.id === 'the-escort')!;
    assert.equal(
      escort,
      CHORD_RIM_DEPOSITS.objectives.find((o) => o.id === 'the-escort')
    );
    // The keystone asks two loaded cutters home and always will: an `extract`
    // count is a fact about the water, not a roll call of the party, and the
    // Chord is two carriers because the rim's crystal takes two (#612). It is
    // the authored object rather than a copy, at any spend.
    for (const spent of [['first'], ['first', 'second'], ['first', 'second', 'third']]) {
      const short = fieldDefinition(CHORD_RIM_DEPOSITS, new Set(spent));
      const keystone = short.objectives.find((o) => o.keystone === true)!;
      assert.equal(
        keystone,
        CHORD_RIM_DEPOSITS.objectives.find((o) => o.keystone === true),
        `[${spent.join(',')}] rewrote the keystone`
      );
      assert.deepEqual(keystone.predicate, {
        kind: 'extract',
        role: 'cutter',
        region: 'staging',
        count: 2,
        loaded: true,
      });
    }
  });

  it('leaves a conditional beat’s extract count where the author put it', () => {
    // Rim's "both loads home" announcement fires on two loaded cutters at the
    // Staging. Two of the three cutters spent leaves one — and the beat still
    // asks two, because two loads home is the thing being announced and one
    // load home is not it. The announcement simply never fires, which is the
    // truth about a raid that brought one cutter (#612).
    const fielded = fieldDefinition(CHORD_RIM_DEPOSITS, new Set(['first', 'second']));
    const both = fielded.conditionalBeats!.filter(
      (b) => b.when.kind === 'extract' && b.when.role === 'cutter'
    );
    assert.ok(both.length >= 2, 'the two announcements over the cutters are still there');
    const authored = CHORD_RIM_DEPOSITS.conditionalBeats!.filter(
      (b) => b.when.kind === 'extract' && b.when.role === 'cutter'
    );
    // Identity, not equality: an extract predicate is never rewritten, so the
    // derived definition hands back the authored objects themselves.
    assert.deepEqual(both, authored);
    for (const beat of both) assert.ok(authored.includes(beat), `${beat.kind} was rebuilt`);
  });

  it('keeps an objective whose role has nobody left, at its authored count', () => {
    // The Second Chord's escort is the Voice and the raid's two escort hulls,
    // all three of them named. Spend all three and `the-escort` — "three of
    // the escort answer" — stays on the ladder and reads unmet, because the
    // Order counting three and getting none is the truth and is the sentence
    // its author already wrote. Removing it took a *terminal* rung off the
    // ladder the close is graded against; clamping it to zero would have read
    // met-with-nothing (#612).
    const fielded = fieldDefinition(CHORD_SECOND_CHORD, new Set(['voice', 'fourth', 'fifth']));
    assert.equal(playerUnits(fielded).length, playerUnits(CHORD_SECOND_CHORD).length - 3);
    const escort = fielded.objectives.find((o) => o.id === 'the-escort');
    assert.ok(escort !== undefined, 'a row over an empty role is kept');
    assert.equal(escort.terminal, true, 'and it is still a rung');
    assert.deepEqual(escort.predicate, { kind: 'survive', role: 'escort', count: 3 });
    assert.equal(
      escort,
      CHORD_SECOND_CHORD.objectives.find((o) => o.id === 'the-escort'),
      'and it is the authored object, not a copy'
    );
    // Rows over roles that still have hulls are kept: the tender's, and the
    // carriers', neither of which is named at all.
    assert.ok(
      fielded.objectives.some(
        (o) => o.predicate.kind === 'survive' && o.predicate.role === 'carrier'
      ),
      'the carriers’ row stays'
    );
    assert.ok(
      fielded.objectives.some(
        (o) => o.predicate.kind === 'survive' && o.predicate.role === 'tender'
      ),
      'the tender’s row stays'
    );
  });

  it('moves hulls and never a rung, for every mission and every spent set', () => {
    // The class rather than the four cases (#612). Driven off `MISSIONS`, so a
    // fifth mission that authors cadres is covered the day it lands rather
    // than the day somebody remembers to add it here.
    //
    // What a derived definition is allowed to differ in is exactly one thing:
    // a `survive` count re-read against the party that sailed. Everything
    // else — which rows exist, which are terminal, which are keystones, and
    // every `extract` count — is the document's, and this walks the whole
    // cross-product to say so.
    const spendable = MISSIONS.filter((m) => cadreOf(m).length > 0);
    assert.ok(spendable.length > 0, 'some mission authors cadres');

    for (const mission of spendable) {
      const cadres = [...new Set(cadreOf(mission))];
      assert.ok(cadres.length <= 8, `${mission.id}: ${cadres.length} cadres is too many to walk`);

      for (let mask = 0; mask < 1 << cadres.length; mask++) {
        const spent = new Set(cadres.filter((_, i) => (mask >> i) & 1));
        const where = `${mission.id} [${[...spent].join(',') || 'nothing spent'}]`;
        const fielded = fieldDefinition(mission, spent);

        // The seated party, by role, is what a `survive` count may be re-read
        // against — and the only thing the record is allowed to have moved.
        const seats = new Map<string, number>();
        for (const unit of playerUnits(fielded)) {
          if (unit.role !== undefined) seats.set(unit.role, (seats.get(unit.role) ?? 0) + 1);
        }

        assert.deepEqual(
          fielded.objectives.map((o) => o.id),
          mission.objectives.map((o) => o.id),
          `${where}: the ladder's rows moved`
        );

        let terminal = 0;
        for (const [i, objective] of fielded.objectives.entries()) {
          const authored = mission.objectives[i]!;
          assert.equal(objective.terminal, authored.terminal, `${where}: ${objective.id} terminal`);
          assert.equal(objective.keystone, authored.keystone, `${where}: ${objective.id} keystone`);
          if (objective.terminal === true) terminal++;

          const now = objective.predicate as { kind: string; role?: string; count?: number };
          const was = authored.predicate as { kind: string; role?: string; count?: number };
          if (now.count !== undefined) {
            assert.ok(now.count >= 1, `${where}: ${objective.id} counts nobody`);
          }
          if (now.kind !== 'survive') {
            assert.equal(
              objective.predicate,
              authored.predicate,
              `${where}: ${objective.id} is a ${now.kind} and was rewritten`
            );
            continue;
          }
          const seated = seats.get(now.role!) ?? 0;
          const expected = seated === 0 ? was.count : Math.min(was.count!, seated);
          assert.equal(now.count, expected, `${where}: ${objective.id} count`);
        }

        assert.ok(terminal > 0, `${where}: the terminal ladder is empty`);
      }
    }
  });

  it('never mutates the authored literal', () => {
    // Deep-compared before and after, because a filter that spliced the
    // literal's own arrays would pass every test above and poison the next
    // match in the same process.
    for (const mission of [CHORD_CONCLAVE, CHORD_RIM_DEPOSITS, CHORD_SECOND_CHORD]) {
      const before = JSON.stringify(mission);
      fieldDefinition(mission, new Set(cadreOf(mission)));
      assert.equal(JSON.stringify(mission), before, `${mission.id} was mutated`);
    }
  });
});

/** Every set of a mission's own cadre the campaign could have lost, the empty one included. */
function everySpend(mission: MissionDefinition): ReadonlySet<string>[] {
  const cadres = [...new Set(cadreOf(mission))];
  return Array.from(
    { length: 1 << cadres.length },
    (_, mask) => new Set(cadres.filter((_, i) => (mask >> i) & 1))
  );
}

/** Every mission that seats a hull the campaign can have lost. */
const SHORTABLE = MISSIONS.filter((mission) => cadreOf(mission).length > 0);

const openings = new Map<string, MissionView>();

/** The mission view on the first Echo pass: what the panel opens with. */
function openingView(mission: MissionDefinition, spent: ReadonlySet<string>): MissionView {
  const key = [mission.id, ...[...spent].sort()].join(' ');
  const seen = openings.get(key);
  if (seen !== undefined) return seen;
  const match = new Match(missionMapById(mission.mapId)!, {
    mission,
    fauna: false,
    seed: 4,
    spent,
  });
  for (let tick = 0; tick < SIM.TICK_HZ / SIM.ECHO_HZ; tick++) match.update(STEP_MS);
  const view = match.takeMissionView();
  assert.ok(view, `${mission.id}: the first Echo pass carries the orders`);
  openings.set(key, view);
  return view;
}

/** What a row says to the party that sails: its sentence for what is lost, or else its own. */
function lineFor(objective: MissionObjective, spent: ReadonlySet<string>): string {
  return spentGloss(objective.spentGlosses, spent) ?? objective.gloss!;
}

/** A hull's name as a plain line writes it: the card's, without the article. */
function bareName(cadre: string): string {
  return CADRE_CALLSIGNS[cadre]!.replace(/^The /, '');
}

/** Whether a line says a word, plural, possessive or as *escorted* says escort. */
function says(line: string, word: string): boolean {
  return new RegExp(`\\b${word}(?:'s|s|ed)?\\b`).test(line);
}

/** A plain line in two: the clause that says who is lost, and the rest, which is what it asks. */
function halves(line: string): { lost: string; asks: string } {
  const clause =
    /(?:^|[:;.] |, and )([^:;.]*?\blost in (?:an earlier run(?: of Nineteen)?|Nineteen))/.exec(
      line
    );
  const lost = clause?.[1] ?? '';
  return { lost, asks: line.replace(lost, '') };
}

/**
 * What a row's own sentence counts on that a short party has not got, or null.
 *
 * Read off the literal, so a mission nobody has written yet is held as these are. A count of
 * seconds is exempt: it asks nothing of a hull.
 */
function countsOn(
  mission: MissionDefinition,
  { gloss = '', predicate }: MissionObjective,
  spent: ReadonlySet<string>
): string | null {
  if (predicate.kind === 'tolerance') return null;
  const units = playerUnits(mission);
  const sails = (unit: MissionUnit): boolean => unit.cadre === undefined || !spent.has(unit.cadre);
  // A hull by its name, and a class, a role or any hull at all with none of them left.
  for (const id of spent) if (says(gloss, bareName(id))) return CADRE_CALLSIGNS[id]!;
  for (const unit of units) {
    for (const [noun, alike] of [
      [statsFor(unit.kind).name, units.filter(({ kind }) => kind === unit.kind)],
      [unit.role ?? 'hull', units.filter(({ role }) => role === unit.role)],
      ['hull', units],
    ] as const) {
      if (says(gloss, noun) && !alike.some(sails)) return `a ${noun}`;
    }
  }
  // A roll call that came short, and a ceiling over *the three*, which are two.
  if (predicate.kind === 'survive' || predicate.kind === 'quiet') {
    const counted = units.filter(({ role }) => role === predicate.role);
    const number = /\b(?:both|two|three|four|five|six)\b/.test(gloss);
    if ((predicate.kind === 'survive' || number) && !counted.every(sails)) return 'the whole count';
  }
  // Tones, each of which one hull can play and no other.
  if (predicate.kind === 'sound') {
    const played = new Set(units.filter(sails).map(({ tag }) => tag));
    const left = (mission.soundings ?? []).filter(({ tag }) => played.has(tag)).length;
    if (left < predicate.count) return `${predicate.count} tones of the ${left} left`;
  }
  return null;
}

describe('the plain orders of a party that sails short — docs/ui-ux.md §10.5, #2475, #2566', () => {
  it('has a sentence for every loss that makes a row’s own one wrong', () => {
    // #2475 mended The Rim Deposits, and the other four went on giving orders to hulls that were
    // not there. So every mission that seats a hull the campaign can have lost is walked, over
    // every set of its hulls.
    assert.ok(SHORTABLE.length >= 5, 'Nineteen, and the four missions after it');
    for (const mission of SHORTABLE) {
      for (const spent of everySpend(mission)) {
        for (const objective of mission.objectives) {
          const missing = countsOn(mission, objective, spent);
          if (missing === null) continue;
          assert.ok(
            spentGloss(objective.spentGlosses, spent) !== undefined,
            `${mission.id} ${objective.id} [${[...spent].join(',')}] counts on ${missing}: ` +
              `"${objective.gloss}"`
          );
        }
      }
    }
  });

  it('never sends a lost hull, whatever Nineteen kept', () => {
    // The issue's own fault, over every row and every roster: *Keep all 3 cutter Corvettes*
    // beside `KEPT 2 of 2`, and two loads ordered of a hull that is not there. A set nobody wrote
    // a sentence for falls through to one that names a hull it forgot, and that shows here too.
    for (const mission of SHORTABLE) {
      const units = playerUnits(mission);
      for (const spent of everySpend(mission)) {
        const sailing = units.filter(({ cadre }) => cadre === undefined || !spent.has(cadre));
        const gone = units.filter((unit) => !sailing.includes(unit)).map(({ kind }) => kind);
        const none = gone.filter((kind) => !sailing.some((unit) => unit.kind === kind));
        for (const objective of mission.objectives) {
          const line = lineFor(objective, spent);
          const where = `${mission.id} ${objective.id} [${[...spent].join(',')}]: "${line}"`;
          if (spent.size === 0) assert.equal(line, objective.gloss, `${where}: nobody is lost`);
          const { lost, asks } = halves(line);
          for (const id of cadreOf(mission)) {
            const wrong = spent.has(id) ? asks : lost;
            assert.ok(!says(wrong, bareName(id)), `${where} and ${CADRE_CALLSIGNS[id]}`);
          }
          for (const kind of none) {
            const noun = statsFor(kind).name;
            assert.ok(!says(asks, noun), `${where} and no ${noun} sails`);
          }
        }
      }
    }
  });

  it('names in each sentence the hulls it is for, and has none that can never show', () => {
    // First match wins, so a heavier loss listed under a lighter one would never show.
    for (const mission of SHORTABLE) {
      const fielded = cadreOf(mission);
      for (const { id, spentGlosses = [] } of mission.objectives) {
        for (const [i, { spent, gloss }] of spentGlosses.entries()) {
          const where = `${mission.id} ${id} [${spent.join(',')}]: "${gloss}"`;
          for (const hull of spent)
            assert.ok(fielded.includes(hull), `${where}: who is "${hull}"?`);
          for (const earlier of spentGlosses.slice(0, i)) {
            assert.ok(!earlier.spent.every((hull) => spent.includes(hull)), `${where} never shows`);
          }
          const { lost } = halves(gloss);
          const named = fielded.filter((hull) => says(lost, bareName(hull)));
          if (/\ball six\b/.test(lost)) {
            assert.equal(spent.length, 6, where);
          } else if (/\ba hull\b/.test(lost)) {
            // Any one of them, where a row of its own names each (docs/mission-nineteen.md §12).
            assert.equal(spent.length, 1, where);
            const own = mission.objectives.flatMap((row) => row.spentGlosses ?? []);
            assert.ok(
              own.some(
                (row) =>
                  row.spent.join() === spent.join() &&
                  says(halves(row.gloss).lost, bareName(spent[0]!))
              ),
              `${where}: and no row says it was ${CADRE_CALLSIGNS[spent[0]!]}`
            );
          } else {
            assert.deepEqual(named.sort(), [...spent].sort(), where);
          }
        }
      }
    }
  });

  it('says what its document’s table says, for each loss the table names', () => {
    // §12 is where each sentence is written, and `missions.test.ts` holds that the literal has no
    // other. This is the way back. A sentence the literal drops leaves the row its own, or the one
    // for a lighter loss, and either can ask nothing of a lost hull and still mislead: *bring
    // another within 600 m*, to a party with no escort left.
    for (const mission of SHORTABLE) {
      const doc = readFileSync(new URL(`../../../${mission.doc}`, import.meta.url), 'utf8');
      const table = /^### Plain lines when .* kept a hull$([^]*?)^---$/m.exec(doc)?.[1] ?? '';
      const rows = [...table.matchAll(/^\| `([^`]+)` \| ([^|]+) \| ([^|]+) \|$/gm)];
      const fielded = cadreOf(mission);
      for (const [, id, loss, gloss] of rows) {
        const objective = mission.objectives.find((row) => row.id === id)!;
        const named = fielded.filter((hull) => says(loss!, bareName(hull)));
        const losses = {
          'all six': [fielded],
          'any of the six': fielded.map((hull) => [hull]),
        }[loss!] ?? [named];
        for (const lost of losses) {
          const where = `${mission.id} ${id} [${lost.join(',')}]`;
          assert.ok(lost.length > 0, `${where}: who is "${loss}"?`);
          assert.equal(lineFor(objective, new Set(lost)), gloss, where);
        }
      }
      const written = mission.objectives.flatMap((row) =>
        (row.spentGlosses ?? []).map(({ gloss }) => `${row.id}: ${gloss}`)
      );
      const tabled = rows.map(([, id, , gloss]) => `${id}: ${gloss}`);
      assert.deepEqual([...new Set(written)].sort(), tabled.sort(), mission.doc);
    }
  });

  it('opens the panel with the sentences the briefing read, and moves nothing else', () => {
    // The briefing reads the client's record and the panel the set the room
    // was given, so the two are compared rather than trusted.
    //
    // Two rows of Nineteen's are read otherwise since #2668. The roll is one row in both while it
    // holds (`briefingOrders`), so a hull that is lost has one of its own in both. And a row whose
    // readings say what to do next opens with the first of them, where the briefing says the whole:
    // that one is compared by its place, and missionNineteen.test.ts holds what it says.
    for (const mission of SHORTABLE) {
      const rows = new Map(mission.objectives.map((row) => [row.id, row]));
      const inSteps = (id: string): boolean =>
        rows.get(id)?.statesWhileOpen === true || id === OPEN_ROLL_ROW_ID;
      const rest = (view: MissionView) =>
        view.objectives
          .filter(({ id }) => rows.get(id)?.inRoll !== true && rows.has(id) && !inSteps(id))
          .map(({ id, text, form, weight, markerId, viaMarkerId }) => ({
            id,
            text,
            form,
            weight,
            markerId,
            viaMarkerId,
          }));
      const whole = openingView(mission, new Set());
      for (const spent of everySpend(mission)) {
        const view = openingView(mission, spent);
        const where = `${mission.id} [${[...spent].join(',')}]`;
        const opening = mission.objectives.filter(({ revealAtTick }) => revealAtTick === undefined);
        assert.deepEqual(
          mission.orders!.map((o) => spentGloss(o.spentGlosses, spent) ?? o.gloss),
          opening.map((objective) => lineFor(objective, spent)),
          where
        );
        const open = openRow(mission);
        const steps = new Map(
          [...opening, ...(open === undefined ? [] : [open])]
            .filter(({ id }) => inSteps(id))
            .map((row) => [lineFor(row, spent), row.id])
        );
        // With nobody left to play, the minute before the day is read has a row of its own.
        const shown = view.objectives.filter(({ id }) => id !== 'last-call');
        assert.deepEqual(
          shown.map(({ id, gloss }) => (inSteps(id) ? id : gloss)),
          briefingOrders(mission, spent).map(({ gloss }) => steps.get(gloss) ?? gloss),
          where
        );
        assert.deepEqual(rest(view), rest(whole), `${where}: a row moved`);
      }
    }
  });

  it('says a mission can only end lost exactly when it can', () => {
    // Before the descent, so on a row the briefing lists, which Conclave's critical marker is not.
    const lost: Record<string, (sails: readonly string[]) => boolean> = {
      [CHORD_RIM_DEPOSITS.id]: (sails) =>
        ['first', 'second', 'third'].filter((id) => sails.includes(id)).length < 2,
      [CHORD_CONCLAVE.id]: (sails) => sails.length === 0,
      [CHORD_NINETEEN.id]: (sails) => sails.length === 0,
    };
    for (const mission of SHORTABLE) {
      for (const spent of everySpend(mission)) {
        const sails = cadreOf(mission).filter((id) => !spent.has(id));
        const said = openingView(mission, spent).objectives.map((row) => row.gloss ?? '');
        assert.equal(
          said.some((gloss) => gloss.startsWith('This mission can only end lost')),
          lost[mission.id]?.(sails) ?? false,
          `${mission.id}, with [${sails.join(',')}]: ${JSON.stringify(said)}`
        );
      }
    }
    // And it is so. Nobody left loses Nineteen here, and Conclave below. One Corvette can still
    // be inside the Drone's marker as Conclave closes.
    const nobody = play(CHORD_NINETEEN, null, new Set(cadreOf(CHORD_NINETEEN)));
    assert.equal(nobody.seated, 0);
    assert.equal(nobody.outcome, MissionOutcome.Lost);
    assert.equal(loneCorvette().over?.outcome, MissionOutcome.Partial);
  });

  it('says of a row nobody is left to break what it asks, and that nobody can', () => {
    // Such a row is kept by itself. *Nothing can play the tone* was true of Conclave without the
    // Voice, and beside CRITICAL and a countdown it read as the thing that had gone wrong.
    for (const mission of SHORTABLE) {
      for (const spent of everySpend(mission)) {
        for (const objective of mission.objectives) {
          const { predicate } = objective;
          if (predicate.kind !== 'quiet') continue;
          const under = playerUnits(mission).filter(({ role }) => role === predicate.role);
          if (!under.every(({ cadre }) => cadre !== undefined && spent.has(cadre))) continue;
          assert.match(lineFor(objective, spent), /^Nothing to keep (?:quiet|silent): /);
        }
      }
    }
    const { gloss, over } = loneCorvette();
    assert.match(
      gloss('the-rest')!,
      /^The tone must not play before T\+14:30, and nothing can play it: /
    );
    const rest = CHORD_CONCLAVE.objectives.find(({ id }) => id === 'the-rest')!;
    assert.ok(over!.epilogue.includes(rest.reading!.met!), 'and it was kept to the close');
  });

  it('closes Lost on one cutter that did everything it could', () => {
    // The sentence above is the runtime's too. A raid given no orders is Lost
    // with a whole party, so the First is sent: it cuts the fourth face at the
    // Staging's own depth, off the node's grant and so off the crush, and
    // brings both loads home.
    const match = new Match(missionMapById(CHORD_RIM_DEPOSITS.mapId)!, {
      mission: CHORD_RIM_DEPOSITS,
      fauna: false,
      seed: 4,
      spent: new Set(['second', 'third']),
    });
    const slot = CHORD_RIM_DEPOSITS.playerSlot;
    const seat = playerUnits(CHORD_RIM_DEPOSITS).find((u) => u.cadre === 'first')!;
    const face = CHORD_RIM_DEPOSITS.regions.find((r) => r.id === 'face-four')!;
    let first = 0;
    let sent: 'out' | 'home' | null = null;
    const met = new Set<string>();
    const cap = (CHORD_RIM_DEPOSITS.lengthBandS[1] + 120) * SIM.TICK_HZ;
    for (let tick = 0; tick < cap && match.missionOver === null; tick++) {
      const own = match.update(STEP_MS)?.get(slot) as EchoSnapshot | undefined;
      for (const row of match.takeMissionView()?.objectives ?? []) {
        if (row.status === ObjectiveStatus.Met) met.add(row.id);
      }
      if (own === undefined) continue;
      if (sent === null) {
        assert.equal(own.units.length, 4, 'the raid still sails, with what is left');
        first = own.units.find((u) => Math.hypot(u.x - seat.x, u.y - seat.y) < 1)!.id;
        match.orderMove(slot, first, face.x + face.widthM / 2, face.y + face.heightM / 2);
        sent = 'out';
      } else if (sent === 'out' && tick > 6 * 60 * SIM.TICK_HZ) {
        match.orderMove(slot, first, seat.x, seat.y);
        sent = 'home';
      }
    }
    assert.ok(met.has('load-one-home') && met.has('load-two-home'), 'both its loads came home');
    assert.ok(!met.has('the-chord'), 'one carrier is not two');
    assert.equal(match.missionOver?.outcome, MissionOutcome.Lost);
  });

  /** Play a short party to a second of the mission's clock, or to its close, under orders. */
  function sail(
    mission: MissionDefinition,
    lost: readonly string[],
    untilS: number,
    orders: (match: Match, atS: number, hull: (tag: string) => number) => void
  ) {
    const match = new Match(missionMapById(mission.mapId)!, {
      mission,
      fauna: false,
      seed: 4,
      spent: new Set(lost),
    });
    const tags = new Map<string, number>();
    let own: EchoSnapshot | undefined;
    let view: MissionView | undefined;
    for (let tick = 0; tick < untilS * SIM.TICK_HZ && match.missionOver === null; tick++) {
      own = (match.update(STEP_MS)?.get(mission.playerSlot) as EchoSnapshot | undefined) ?? own;
      view = match.takeMissionView() ?? view;
      if (own === undefined) continue;
      if (tags.size === 0) {
        for (const { tag, x, y } of playerUnits(mission)) {
          const seated = own.units.find((unit) => Math.hypot(unit.x - x, unit.y - y) < 1);
          if (seated !== undefined) tags.set(tag, seated.id);
        }
      }
      if (tick % SIM.TICK_HZ === 0) orders(match, tick / SIM.TICK_HZ, (tag) => tags.get(tag)!);
    }
    const at = (tag: string) => own!.units.find(({ id }) => id === tags.get(tag))!;
    const gloss = (id: string) => view!.objectives.find((row) => row.id === id)?.gloss;
    return { at, gloss, view: view!, over: match.missionOver };
  }

  /** Conclave with the First alone, sent in where only a Cruiser's gun bears: played once. */
  const loneCorvette = (() => {
    let run: ReturnType<typeof sail> | undefined;
    const way: Record<number, readonly [number, number]> = {
      700: [400, 1500],
      790: [420, 2520],
      865: [770, 2770],
    };
    return () =>
      (run ??= sail(
        CHORD_CONCLAVE,
        cadreOf(CHORD_CONCLAVE).filter((id) => id !== 'first'),
        CHORD_CONCLAVE.lengthBandS[1],
        (match, atS, hull) => {
          const to = way[atS];
          if (to) match.orderMove(CHORD_CONCLAVE.playerSlot, hull('first'), to[0], to[1]);
        }
      ));
  })();

  it('leaves the First’s tender where it began, and deaf, with no escort to move it', () => {
    // What The Three's three lines say of that party. Sent to the room and down to it every
    // second, the tender never moves, neither sound is heard, and a silence nobody can break is
    // kept: the tide closes on its middle reading.
    const { at, gloss, view, over } = sail(
      CHORD_THE_THREE,
      ['voice', 'first', 'second'],
      CHORD_THE_THREE.lengthBandS[1],
      (match, _, hull) => {
        match.orderMove(CHORD_THE_THREE.playerSlot, hull('the-choirmaster'), 2750, 2250);
        match.orderDepth(CHORD_THE_THREE.playerSlot, hull('the-choirmaster'), 2900);
      }
    );
    const tender = at('the-choirmaster');
    assert.deepEqual([tender.x, tender.y, tender.depth], [2000, 300, 2300]);
    const row = (id: string) => view.objectives.find((objective) => objective.id === id)!;
    assert.equal(row('the-room').status, ObjectiveStatus.Pending);
    assert.match(gloss('the-room')!, /cannot reach the sealed room/);
    assert.equal(row('the-house-hears').progress?.done, 0);
    assert.match(gloss('the-house-hears')!, /cannot go near enough to hear/);
    assert.equal(row('the-hush').status, ObjectiveStatus.Met);
    assert.equal(over?.outcome, MissionOutcome.Partial);
  });

  it('moves the Second Chord’s Cruiser only with an escort, and the Fifth was the one beside it', () => {
    // The Fifth waits with it to the release, so with the Fifth lost a player who kept every other
    // line had nobody there at 15:30, and no tone (docs/mission-second-chord.md §3). Released from
    // the first tick here, which is all that is changed: the rule is the same at any hour.
    const released: MissionDefinition = {
      ...CHORD_SECOND_CHORD,
      parties: CHORD_SECOND_CHORD.parties.map((party) => ({
        ...party,
        units: party.units.map((unit) => {
          const free = { ...unit };
          delete free.releaseTick;
          return free;
        }),
      })),
    };
    const slot = released.playerSlot;
    const gone = { alone: Number.NaN, fetched: Number.NaN };
    const { gloss } = sail(released, ['fifth'], 130, (match, atS, hull) => {
      const cruiser = hull('the-choirmaster');
      const offM = Math.hypot(Position.x[cruiser]! - 3000, Position.y[cruiser]! - 300);
      // The other two are at the Chord, as the orders have them, and then one is sent for.
      if (atS === 1)
        for (const tag of ['the-voice', 'escort-a']) match.orderMove(slot, hull(tag), 4750, 3150);
      if (atS === 60 || atS === 115) match.orderMove(slot, cruiser, 4800, 3200);
      if (atS === 70) {
        gone.alone = offM;
        match.orderMove(slot, hull('escort-a'), 3000, 500);
      }
      gone.fetched = offM;
    });
    assert.equal(gone.alone, 0, 'ordered, and nobody within 600 m of it');
    assert.ok(gone.fetched > 300, `fetched, it has gone ${gone.fetched.toFixed(0)} m`);
    assert.match(gloss('the-choirmaster')!, /bring another within 600 m/);

    const none = sail(released, ['voice', 'fourth', 'fifth'], 60, (match, _, hull) =>
      match.orderMove(slot, hull('the-choirmaster'), 4800, 3200)
    );
    const { x, y } = none.at('the-choirmaster');
    assert.deepEqual([x, y], [3000, 300], 'and with none left it stays where it is');
    assert.match(none.gloss('the-choirmaster')!, /cannot move without an escort/);
  });

  it('says it on a row that comes later too', () => {
    // Conclave gives its ceiling at 13:30, so no briefing lists the row and the opening panel has
    // not got it: its sentence is the literal's alone (docs/ui-ux.md §14).
    const { gloss } = sail(CHORD_CONCLAVE, ['voice'], 13 * 60 + 31, () => {});
    const ceiling = CHORD_CONCLAVE.objectives.find(({ id }) => id === 'the-quiet')!;
    assert.ok(spentGloss(ceiling.spentGlosses, new Set(['voice'])) !== undefined);
    assert.equal(gloss('the-quiet'), lineFor(ceiling, new Set(['voice'])));
  });

  it('has one hull for every tone it says is lost with it', () => {
    // *No other hull can* is Conclave's, and *not all 19 can be played* is Nineteen's for
    // whichever of the six is gone.
    assert.deepEqual([...new Set(CHORD_CONCLAVE.soundings!.map(({ tag }) => tag))], ['the-voice']);
    const carriers = new Set(CHORD_NINETEEN.soundings!.map(({ tag }) => tag));
    assert.deepEqual(
      playerUnits(CHORD_NINETEEN).map(({ tag }) => carriers.has(tag)),
      Array.from({ length: 6 }, () => true)
    );
  });
});

describe('the acceptance, played — docs/campaign.md §7 row 3', () => {
  it('names the hull entered at the Rest, and Conclave seats five under that name', () => {
    // Nineteen, with the Third killed at the first snapshot and no other
    // order given: eighteen minutes to the resolve beat, and the close names
    // exactly the one cadre id that was not answering.
    const nineteen = play(CHORD_NINETEEN, 'the-third');
    assert.equal(nineteen.seated, 6, '§3: six hulls at the Head');
    assert.deepEqual(nineteen.spent, ['third']);
    assert.equal(nineteen.outcome, MissionOutcome.Partial, '§8: five home is the middle rung');

    // Conclave, fielded through what Nineteen reported. The player party in
    // the *match* — not the literal — is one hull short, and the hull that is
    // missing is the one seated under the Third's name.
    const third = playerUnits(CHORD_CONCLAVE).find((u) => u.cadre === 'third')!;
    const whole = new Match(missionMapById(CHORD_CONCLAVE.mapId)!, {
      mission: CHORD_CONCLAVE,
      fauna: false,
      seed: 4,
      spent: new Set(nineteen.spent),
    });
    let own: EchoSnapshot | undefined;
    while (own === undefined) {
      own = whole.update(STEP_MS)?.get(CHORD_CONCLAVE.playerSlot) as EchoSnapshot | undefined;
    }
    assert.equal(own.units.length, playerUnits(CHORD_CONCLAVE).length - 1);
    assert.ok(
      own.units.every((u) => Math.hypot(u.x - third.x, u.y - third.y) >= 1),
      `nothing is seated at the Third's place (${third.x}, ${third.y})`
    );
    // And with nothing spent, the same water seats all six — the literal is
    // what it always was, and the record is the only thing that shortens it.
    const full = new Match(missionMapById(CHORD_CONCLAVE.mapId)!, {
      mission: CHORD_CONCLAVE,
      fauna: false,
      seed: 4,
    });
    let all: EchoSnapshot | undefined;
    while (all === undefined) {
      all = full.update(STEP_MS)?.get(CHORD_CONCLAVE.playerSlot) as EchoSnapshot | undefined;
    }
    assert.equal(all.units.length, playerUnits(CHORD_CONCLAVE).length);
  });

  it('names nobody from a tide that does not spend', () => {
    // Aptitude: a hull killed at the first snapshot, sixteen minutes to the
    // close, and the resolution's own list is empty — there is no cadre to
    // name, and the room would not attach the field to the payload anyway
    // (`MatchRoom.endMission`, keyed on `attrition`).
    const aptitude = play(CHORD_APTITUDE, playerUnits(CHORD_APTITUDE)[0]!.tag);
    assert.equal(aptitude.seated, 6);
    assert.deepEqual(aptitude.spent, []);
    assert.equal(CHORD_APTITUDE.attrition, undefined);
  });

  it('spends on Nineteen and on no other mission', () => {
    // The opt-in is the whole of docs/mission-standing-wave.md §10's argument
    // as data: a mission that authors `attrition` is a mission whose lesson
    // is the loss. Conclave, The Three, the rim tides all *field* the cadre
    // and none of them spends it — a hull lost there returns.
    const spending = MISSIONS.filter((m) => m.attrition === true).map((m) => m.id);
    assert.deepEqual(spending, [CHORD_NINETEEN.id]);
    for (const mission of MISSIONS) {
      if (mission.attrition !== true) continue;
      assert.ok(cadreOf(mission).length > 0, `${mission.id} spends and names nobody to spend`);
    }
  });

  it('does not certify a chord the Order sent nobody to stand', () => {
    // #612's first close. Conclave's six voice rows are `extract role: party`,
    // and removing them left only `the-rest` — an `endure` meaning *nothing is
    // struck*, which an empty map keeps for free — so the mission read every
    // terminal row met and closed **Complete** over a party of nobody, on the
    // epilogue "Six stood, nothing struck."
    const run = play(CHORD_CONCLAVE, null, new Set(cadreOf(CHORD_CONCLAVE)));
    assert.equal(run.seated, 0, 'the whole cadre is spent, so nobody sails');
    assert.equal(run.outcome, MissionOutcome.Lost, 'a chord nobody stood is not certified');
    // And the close is the one its author wrote for a chord that did not
    // happen, read voice by voice rather than passed over in silence.
    for (const voice of ['Descant', 'Tenor', 'Treble', 'Alto', 'Bass', 'The Drone']) {
      assert.ok(
        run.epilogue.includes(`${voice} was not stood.`),
        `the close does not say what became of ${voice}`
      );
    }
  });

  it('reads the rim out cut by cut when the cutters are gone', () => {
    // #612's second close. Every terminal row at the Rim is an `extract` over
    // `cutter`, so spending the three cutters emptied the whole ladder: the
    // verdict survived, because the Lost epilogue is authored per outcome, but
    // the six readings underneath it that say *which* cuts are still on the
    // rim went with the rows. The account is what the player is owed.
    const cutters = ['first', 'second', 'third'];
    const run = play(CHORD_RIM_DEPOSITS, null, new Set(cutters));
    assert.equal(run.seated, playerUnits(CHORD_RIM_DEPOSITS).length - cutters.length);
    assert.ok(
      run.epilogue.includes('Fewer than two cutters came off the rim loaded.'),
      'the keystone does not say why the Chord does not exist'
    );
    for (const cut of ['first cut of the fourth', 'cut of the sixth']) {
      assert.ok(run.epilogue.includes(cut), `the close does not account for the ${cut} face`);
    }
  });
});
