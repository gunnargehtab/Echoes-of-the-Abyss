/**
 * The Ledger 3 — docs/mission-baffle.md, against a live match.
 *
 * `missions.test.ts` reads the literal; this file lets the writ run out and
 * states the claims the table cannot:
 *
 * - **The ping is finally on the table** (§3): the first mission in the
 *   campaign whose locks do not name `activeSonar`.
 * - **And this road does not need it** (§4, §6, #2570): the moored stations
 *   listen, so the chart names both watches from the first pass, and while
 *   both stand a ping names nobody else. Once the northern one is gone it can.
 * - **The escort is armed, the barge is not, and the picket is** (§3, §5) —
 *   the campaign's first combat against another navy, seated as authored.
 * - **The northern station goes off the chart at 13:00** (§7): a `lose` beat
 *   on a player structure, the first in the campaign, landing on the clock.
 * - **An idle convoy reads as the yard going dark** — the keystone: twenty
 *   minutes of warning, ignored, and the file opens. The column's reading
 *   reads "at cost", because a column that never stood off the yard was
 *   never out of the corridor.
 * - **The ground, drawn in shapes** (§11, #1143): every seat, leg, pocket and
 *   the berth on the ground §11 gives it, and the trench the only road.
 * - **The pack runs the axis at 1,600 m** (§5, #1212): held there for its
 *   drive, under the layer to the whistle, and neither holed nor biting on the
 *   way in an idle run. The picket's guns open on it at 18:30, but a driven
 *   creature's hull does not give to a shell (`isDriven`, #349), and the drive
 *   leaves it no target to bite (`runtime.ts`, `holdCommitments`). Released at
 *   that depth, it bites an escort waiting there.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  ACTIVE_SONAR,
  Biome,
  Faction,
  FaunaSpecies,
  FOURTH_CLOSURE_CONVOY,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
  PROPAGATION_MODEL,
  ResolutionTier,
  SIM,
  STRUCTURE_AURAS,
  THERMOCLINE,
  TIER_THRESHOLD_MULTIPLIER,
  UnitKind,
  faunaStatsFor,
  maxAudibleRangeM,
  statsFor,
  type Contact,
  type EchoSnapshot,
} from '@echoes/shared';
import { defineQuery, hasComponent } from 'bitecs';
import { Fauna, Health, Owner, Position, Structure, Unit, Weapon } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import { LEDGER_BAFFLE } from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/types.ts';
import { shapeContains } from '../src/sim/terrain.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const hulls = defineQuery([Unit, Owner]);
const moored = defineQuery([Structure, Owner]);
const hounds = defineQuery([Fauna, Position, Health]);
const whole = defineQuery([Owner, Health]);

/** The tier of every picket hull a snapshot names, by gate: the two watches never meet. */
interface Named {
  first: ResolutionTier[];
  far: ResolutionTier[];
}
const named = (own: EchoSnapshot): Named => {
  const hulls = own.contacts.filter(({ kind }) => kind === UnitKind.AbyssalSubmersible);
  const at = (gate: (y: number) => boolean) => hulls.filter(({ y }) => gate(y));
  return {
    first: at((y) => y < 2000).map(({ tier }) => tier),
    far: at((y) => y >= 2000).map(({ tier }) => tier),
  };
};

interface Run {
  playerArmed: number;
  playerHulls: number;
  picketArmed: number;
  stationsBefore: number;
  stationsAfter: number;
  resolvedAtTick: number;
  outcome: MissionOutcome | null;
  epilogue: string | null;
  scenes: readonly string[];
  lines: { tick: number; text: string }[];
  /** Whom the chart names of the picket, at every Echo pass. */
  picket: (Named & { tick: number })[];
  /** Every hound, read every five seconds from the pack's arrival to the close. */
  pack: { tick: number; depths: number[]; driven: boolean[]; hp: number[] }[];
  /** Every hull, structure and emitter that lost hull, or was lost, from the pack's arrival on. */
  hurt: string[];
}

let memo: Run | null = null;

function run(): Run {
  if (memo !== null) return memo;
  const map = missionMapById(LEDGER_BAFFLE.mapId)!;
  const match = new Match(map, { mission: LEDGER_BAFFLE, fauna: false, seed: 31 });

  let playerArmed = 0;
  let playerHulls = 0;
  let picketArmed = 0;
  for (const eid of hulls(match.world)) {
    const armed = hasComponent(match.world, Weapon, eid);
    if (Owner.slot[eid] === LEDGER_BAFFLE.playerSlot) {
      playerHulls++;
      if (armed) playerArmed++;
    } else if (armed) {
      picketArmed++;
    }
  }

  const stations = (): number => {
    let count = 0;
    for (const eid of moored(match.world)) {
      if (Owner.slot[eid] === LEDGER_BAFFLE.playerSlot) count++;
    }
    return count;
  };

  const stationsBefore = stations();
  let stationsAfter = stationsBefore;
  let resolvedAtTick = 0;
  const lines: Run['lines'] = [];
  const picket: Run['picket'] = [];
  const pack: Run['pack'] = [];
  const arrival = new Map<number, number>();
  const hurt: string[] = [];
  for (let tick = 0; tick <= T(20, 30); tick++) {
    const own = match.update(STEP_MS)?.get(LEDGER_BAFFLE.playerSlot);
    if (own !== undefined) picket.push({ tick: match.world.tick, ...named(own) });
    lines.push(...match.takeMissionLines());
    if (tick === T(13, 10)) stationsAfter = stations();
    const now = match.world.tick;
    if (now === T(18, 30)) {
      for (const eid of whole(match.world)) {
        if (!hasComponent(match.world, Fauna, eid)) arrival.set(eid, Health.hp[eid]!);
      }
    }
    if (now >= T(18, 30) && (now - T(18, 30)) % (5 * SIM.TICK_HZ) === 0) {
      const alive = [...hounds(match.world)];
      pack.push({
        tick: now,
        depths: alive.map((eid) => Position.depth[eid]!),
        driven: alive.map((eid) => Fauna.driven[eid] === 1),
        hp: alive.map((eid) => Health.hp[eid]!),
      });
    }
    if (match.missionOver !== null) {
      resolvedAtTick = now;
      break;
    }
  }
  for (const [eid, hp] of arrival) {
    // A lost hull is reaped, so it is counted by its absence.
    const left = hasComponent(match.world, Health, eid) ? Health.hp[eid]! : 0;
    if (left < hp) hurt.push(`slot ${Owner.slot[eid]}'s ${eid}: ${hp} to ${left}`);
  }

  memo = {
    playerArmed,
    playerHulls,
    picketArmed,
    stationsBefore,
    stationsAfter,
    resolvedAtTick,
    outcome: match.missionOver?.outcome ?? null,
    epilogue: match.missionOver?.epilogue ?? null,
    scenes: match.missionOver?.scenes ?? [],
    lines,
    picket,
    pack,
    hurt,
  };
  return memo;
}

describe('the writ, run out — docs/mission-baffle.md §7, §8, §9', () => {
  it('distinguishes a recoverable hold from losing the last escort before the whistle', () => {
    const match = new Match(missionMapById(LEDGER_BAFFLE.mapId)!, {
      mission: LEDGER_BAFFLE,
      fauna: false,
      seed: 31,
    });
    const escorts = hulls(match.world).filter(
      (id) => Owner.slot[id] === LEDGER_BAFFLE.playerSlot && hasComponent(match.world, Weapon, id)
    );
    const pass = () => {
      for (let i = 0; i < SIM.TICK_HZ; i++) match.update(STEP_MS);
      return match.missionView!;
    };
    for (const id of escorts) Position.y[id] = 980;
    Health.hp[escorts[0]!] = 0;
    const away = pass();
    assert.equal(away.held.length, 1);
    assert.equal(away.objectives[0]!.status, ObjectiveStatus.Pending);
    assert.equal(away.objectives[1]!.status, ObjectiveStatus.Failed);
    for (const id of escorts.slice(1)) Health.hp[id] = 0;
    const stranded = pass();
    assert.equal(stranded.objectives[0]!.status, ObjectiveStatus.Failed);
    assert.match(stranded.objectives[0]!.gloss!, /relief cannot/);
    assert.equal(match.missionOver, null);
  });

  it('hands the ping over: the first campaign mission that does not lock it', () => {
    assert.ok(
      LEDGER_BAFFLE.locks.every((lock) => lock.ability !== 'activeSonar'),
      'campaign.md §10 hands the ping over at mission 3, and the locks still withhold it'
    );
  });

  it('arms the escort and the picket, and neither barge nor stations', () => {
    assert.equal(run().playerHulls, 4, 'the convoy is three escorts and the barge');
    assert.equal(run().playerArmed, 3, 'the writ arms the escorts, and only the escorts');
    assert.equal(run().picketArmed, 4, 'two standing watches of two, all armed');
  });

  it('takes the northern station off the chart at thirteen minutes', () => {
    assert.equal(run().stationsBefore, 2, 'two stations moored at the lay-bys');
    assert.equal(run().stationsAfter, 1, 'the correction landed on the clock');
  });

  it('reads an idle convoy as the yard going dark, at the whistle', () => {
    assert.equal(run().outcome, MissionOutcome.Lost, 'the keystone is the plant');
    assert.match(run().epilogue ?? '', /plant fails on schedule/);
    assert.match(run().epilogue ?? '', /entered at cost/);
    const closeS = run().resolvedAtTick / SIM.TICK_HZ;
    assert.ok(
      Math.abs(closeS - 20 * 60) <= 1,
      `the writ closed at ${closeS.toFixed(1)}s against the authored 1200s`
    );
  });

  it('carries the convoy hearing from the spoken closure even when the relief is lost', () => {
    assert.deepEqual(run().scenes, [FOURTH_CLOSURE_CONVOY]);
    const line = run().lines.find((line) => line.text.startsWith('The trench is closed'));
    assert.equal(line?.tick, T(4));
  });
});

/** The writ under way, driven a stretch at a time and read off the player's own snapshot. */
function convoy(mission: MissionDefinition = LEDGER_BAFFLE, seed = 41) {
  const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed });
  let own: EchoSnapshot | undefined;
  const run = (seconds: number): EchoSnapshot => {
    for (let i = 0; i < seconds * SIM.TICK_HZ && match.missionOver === null; i++) {
      own = match.update(STEP_MS)?.get(mission.playerSlot) ?? own;
    }
    return own!;
  };
  const [flagship, one, two, plant] = run(1).units.map((unit) => unit.id);
  return { match, run, escorts: [flagship!, one!, two!], plant: plant! };
}

describe('the Deep Yard is where the writ goes, and nobody to shoot (#2567)', () => {
  const yard = LEDGER_BAFFLE.markers.find((marker) => marker.id === 'yard')!;
  /** The best the convoy holds the yard at over one whole period of its beat, 2 s in 8. */
  const listen = (run: (seconds: number) => EchoSnapshot): Contact => {
    let best: Contact | undefined;
    for (let i = 0; i < 40; i++) {
      const heard = run(0.2).contacts.find(({ x, y }) => x === yard.x && y === yard.y);
      if (heard !== undefined && heard.tier >= (best?.tier ?? 0)) best = heard;
    }
    assert.ok(best !== undefined, 'the premise: the yard is heard');
    return best;
  };

  it('is named by its marker once its failing plant is classified, with no hull to read', () => {
    const { match, run, escorts } = convoy();
    const far = listen(run);
    assert.equal(far.tier, ResolutionTier.Classification, 'the premise: the stations hear it');
    assert.equal(far.place, yard.name);
    // Close enough to hold it at Track, where a hull would carry its condition.
    for (const [i, id] of escorts.entries()) {
      Position.x[id] = 1300 + i * 200;
      Position.y[id] = 4300;
    }
    const near = listen(run);
    assert.equal(near.tier, ResolutionTier.Track);
    assert.equal(near.place, yard.name);
    assert.equal(near.hp, undefined, 'a place has no hull to shoot off');
    assert.equal(match.missionOver, null, 'the premise: the plant is still at muster');
    // The control: a picket hull at the same tier is a hull, and no place.
    const picket = run(1).contacts.filter((contact) => contact.kind !== undefined);
    assert.ok(picket.some((contact) => contact.hp !== undefined));
    assert.ok(picket.every((contact) => contact.place === undefined));
  });

  it('is an unnamed return below Classification, like anybody else', () => {
    // The plant's beat is the one sound left: no picket in the road, no station to hear it with.
    const alone: MissionDefinition = {
      ...LEDGER_BAFFLE,
      parties: LEDGER_BAFFLE.parties
        .filter(({ faction }) => faction !== Faction.Directorate)
        .map((party) => ({ ...party, structures: [] })),
      beats: [],
    };
    for (const [y, tier] of [
      [2600, ResolutionTier.Contact],
      [3000, ResolutionTier.Bearing],
    ] as const) {
      const { run, escorts, plant } = convoy(alone);
      for (const id of [...escorts, plant]) Position.y[id] = y;
      run(1);
      // Two whole periods of the beat, 2 s in 8.
      const heard = Array.from({ length: 80 }, () => run(0.2).contacts).flat();
      assert.deepEqual(
        [...new Set(heard.map((contact) => contact.tier))],
        [tier],
        `the premise: from y ${y} the beat is heard at tier ${tier}, and nothing else is`
      );
      for (const { place } of heard) assert.equal(place, undefined, `named at tier ${tier}`);
    }
  });
});

describe('the convoy is told how to get through (#2568)', () => {
  const plantRow = (match: Match) => match.missionView!.objectives[0]!;

  it('points at the next station on the way, and never at one that is gone', () => {
    const { match, run, escorts, plant } = convoy();
    const at = (y: number) => {
      for (const id of [...escorts, plant]) Position.y[id] = y;
      run(1);
      const row = plantRow(match);
      const via = match.missionView!.markers.find((marker) => marker.id === row.viaMarkerId);
      // A place the row names is one its plain line names too.
      if (via !== undefined)
        assert.ok(row.gloss!.includes(via.name!.replace('The ', '')), row.gloss);
      return via?.id;
    };
    // The picket stands in the road being measured and is not what this asks about.
    for (const id of hulls(match.world)) {
      if (Owner.slot[id] !== LEDGER_BAFFLE.playerSlot) Health.hp[id] = 0;
    }
    assert.equal(at(420), 'north-station');
    assert.equal(at(1700), 'north-station');
    assert.equal(at(1800), 'south-station', 'there, so the next one');
    assert.equal(at(2900), 'south-station');
    assert.equal(at(3100), 'south-station', 'the last quiet water, while it is in it');
    assert.match(plantRow(match).gloss!, /^From the south station.*to the Deep Yard/);
    assert.equal(at(3500), undefined, 'past both, the yard is the only place left');
    assert.equal(at(1700), 'north-station', 'and back again');
    // §7: at 13:00 the northern mooring is corrected. Nothing sends the convoy to it after.
    match.world.tick = T(13, 1);
    assert.equal(at(1700), 'south-station');
    assert.ok(
      match.missionView!.markers.every((marker) => marker.id !== 'north-station'),
      'its ring leaves the chart with it'
    );
  });

  it('rings each station at the reach of its bubble', () => {
    for (const [marker, tag] of [
      ['north-station', 'baffle-north'],
      ['south-station', 'baffle-south'],
    ]) {
      const place = LEDGER_BAFFLE.markers.find(({ id }) => id === marker)!;
      const station = LEDGER_BAFFLE.parties
        .flatMap((party) => party.structures ?? [])
        .find((structure) => structure.tag === tag)!;
      assert.deepEqual([place.x, place.y], [station.x, station.y]);
      assert.equal(place.radiusM, STRUCTURE_AURAS.BAFFLE_BARGE.RADIUS_M);
    }
  });

  it('is told the truth about a plain move: guns under way do not fire back', () => {
    // The gloss and the hint both say so, so the simulation is held to it here.
    const picketHull = (match: Match) =>
      [...hulls(match.world)]
        .filter((id) => Owner.slot[id] !== LEDGER_BAFFLE.playerSlot && Position.y[id]! < 2000)
        .reduce((sum, id) => sum + Health.hp[id]!, 0);
    const plain = convoy();
    const before = picketHull(plain.match);
    plain.match.orderMoves(0, [...plain.escorts, plain.plant], 1500, 2300, false, 1700);
    let hurtUnderWay = false;
    for (let s = 0; s < 20; s++) {
      const own = plain.run(1);
      hurtUnderWay ||= own.units.some((unit) => unit.hp < unit.maxHp);
    }
    assert.ok(hurtUnderWay, 'the premise: the watch is firing on the convoy');
    assert.equal(picketHull(plain.match), before, 'and nothing under way answers it');

    const engaged = convoy();
    for (const id of engaged.escorts) engaged.match.orderAttackMove(0, id, 1500, 1500, false, 1700);
    engaged.run(45);
    assert.equal(picketHull(engaged.match), 0, 'ENGAGE clears the first watch');
    assert.deepEqual(
      engaged.run(1).units.map((unit) => unit.id),
      [...engaged.escorts, engaged.plant],
      'and brings every hull out of it'
    );
  });

  it('closes on the plant, so the column has to be in before it', () => {
    const { match, run, escorts, plant } = convoy();
    for (const id of hulls(match.world)) {
      if (Owner.slot[id] !== LEDGER_BAFFLE.playerSlot) Health.hp[id] = 0;
    }
    for (const id of [escorts[0]!, plant]) Position.y[id] = 4300;
    for (const id of escorts.slice(1)) Position.y[id] = 3300;
    run(1);
    assert.ok(match.missionOver !== null, 'the berth ends the mission');
    assert.equal(match.missionOver.outcome, MissionOutcome.Complete);
    assert.match(match.missionOver.epilogue, /entered at cost/);
    const [, column] = LEDGER_BAFFLE.objectives;
    assert.match(column!.gloss!, /before the plant.*ends the mission/);
  });
});

describe('the stations name the picket, so nobody has to ping it (§4, §6, #2570)', () => {
  const { Classification, Track } = ResolutionTier;
  /** The same writ with nothing moored: what the convoy hears for itself. */
  const unmoored: MissionDefinition = {
    ...LEDGER_BAFFLE,
    parties: LEDGER_BAFFLE.parties.map((party) => ({ ...party, structures: [] })),
  };

  it('names both watches from the first pass, and the first only while its station stands', () => {
    const passes = run().picket;
    const [opening] = passes;
    assert.equal(opening?.tick, SIM.TICK_HZ / SIM.ECHO_HZ, 'the premise: read from 00:00');
    assert.equal(passes.at(-1)?.tick, T(20), 'the premise: read to the whistle');
    assert.deepEqual([opening.first, opening.far], [Array(2).fill(Track), Array(2).fill(Track)]);
    for (const { tick, first, far } of passes) {
      const at = `at ${(tick / SIM.TICK_HZ).toFixed(1)} s`;
      assert.equal(far.length, 2, `the far watch ${at}, by the southern station`);
      // §7: the 13:00 correction takes the northern ears with the mooring.
      assert.equal(first.length, tick <= T(13) ? 2 : 0, `the first watch ${at}`);
      // What a name takes, said here because §4 says it in tiers.
      for (const tier of [...first, ...far]) assert.ok(tier >= Classification, at);
    }
    // The control: it is the stations that name them, and not the convoy at muster.
    assert.deepEqual(named(convoy(unmoored).run(1)), { first: [], far: [] });
  });

  it('leaves the picket no need of a ping either: it holds the flagship from muster', () => {
    const { match, escorts } = convoy();
    const picket = LEDGER_BAFFLE.parties.find(({ faction }) => faction === Faction.Directorate)!;
    assert.equal(match.echo.tierFor(picket.slot, escorts[0]!), Track);
  });

  it('gains nobody by a ping while both stations stand, and the first watch after', () => {
    /** Hulls a ping from the flagship names that the chart did not, with the convoy set down. */
    const gained = (
      mission: MissionDefinition,
      x: number,
      y: number,
      depthM: number,
      afterS = 0
    ): number => {
      const { match, run, escorts, plant } = convoy(mission);
      run(afterS);
      for (const [i, id] of [...escorts, plant].entries()) {
        Position.x[id] = x + 40 * i;
        Position.y[id] = y;
        Position.depth[id] = depthM;
      }
      const hullsIn = (own: EchoSnapshot) =>
        own.contacts.filter(({ kind }) => kind !== undefined).map(({ id }) => id);
      const before = new Set(hullsIn(run(1)));
      match.activeSonar(mission.playerSlot, escorts[0]!);
      const lit = new Set<number>();
      for (let pass = 0; pass < ACTIVE_SONAR.REVEAL_DURATION_S * SIM.ECHO_HZ; pass++) {
        for (const id of hullsIn(run(1 / SIM.ECHO_HZ))) if (!before.has(id)) lit.add(id);
      }
      return lit.size;
    };
    const muster = [1500, 330, 1000] as const;
    assert.equal(gained(LEDGER_BAFFLE, ...muster), 0, 'a ping from muster');
    // The control: the same ping finds a hull where no station has heard one.
    assert.ok(gained(unmoored, ...muster) > 0, 'the premise: this can see a ping that works');
    for (const [where, x, y] of [
      ['the head of the trench', 1440, 900],
      ['the north station', 1060, 1875],
      ['the middle of the second leg', 1440, 2500],
      ['the south station', 1800, 3125],
      ['the mouth', 1440, 3400],
    ] as const) {
      assert.equal(gained(LEDGER_BAFFLE, x, y, 1650), 0, `a ping from ${where}`);
      // §6: past the staging the escorts' own ears reach further than a ping does.
      assert.equal(gained(unmoored, x, y, 1650), 0, `a ping from ${where}, with nothing moored`);
    }
    // §7: the live case of the writ's "for what it does not". From 13:00 no station names the
    // first watch, a convoy this far up the staging cannot either, and a ping names both hulls.
    assert.equal(gained(LEDGER_BAFFLE, 1500, 400, 1000, 13 * 60 + 5), 2, 'a ping after 13:00');
  });

  it('hears a watch at rest further off than a ping reaches, in clean trench (§6)', () => {
    /** The model solved for distance: where a hull at rest in PF 1.6 is still held at Track. */
    const trackTo = (listener: UnitKind): number =>
      Math.round(
        maxAudibleRangeM(
          statsFor(UnitKind.AbyssalSubmersible).sigIdle,
          PROPAGATION_FACTOR[Biome.AbyssalTrench],
          statsFor(listener).hyd
        ) *
          TIER_THRESHOLD_MULTIPLIER.TRACK ** (-1 / PROPAGATION_MODEL.ATTENUATION_EXPONENT)
      );
    assert.equal(trackTo(UnitKind.Corvette), 1290);
    assert.equal(trackTo(UnitKind.Cruiser), 1520);
    assert.equal(ACTIVE_SONAR.REVEAL_RADIUS_M, 900);
  });

  it('is told so by the writ, which is §12’s text in both its readings', () => {
    const doc = readFileSync(new URL('../../../docs/mission-baffle.md', import.meta.url), 'utf8');
    const quote = doc.split('\n## 12. The Briefing\n')[1]?.split('\n### ')[0];
    assert.ok(quote !== undefined, '§12 no longer opens with the writ');
    const writ = quote
      .split('\n')
      .filter((line) => line.startsWith('>'))
      .map((line) => line.slice(2))
      .join('\n')
      .split('\n\n')
      .map((paragraph) => paragraph.replace(/\n/g, ' '));
    const plain = (text: string) => text.replace(/’/g, "'");
    assert.deepEqual(LEDGER_BAFFLE.briefing?.map(plain), writ, '§12 and the literal have drifted');
    for (const briefing of [
      LEDGER_BAFFLE.briefing!,
      ...LEDGER_BAFFLE.briefingVariants!.map((variant) => variant.briefing),
    ]) {
      const stations = briefing[2]!;
      assert.match(stations, /your chart names the picket because they have heard it/);
      assert.match(stations, /Do not transmit for what the chart already names\./);
      // The order it used to give, on a road where a ping returns nothing new.
      assert.doesNotMatch(stations, /\. Transmit/);
    }
  });
});

describe('the pack, as docs/mission-baffle.md §5 drives it (#1212)', () => {
  const pack = LEDGER_BAFFLE.beats.flatMap((beat) => (beat.kind === 'creature' ? [beat] : []));

  it("drives every hound at 1,600 m rather than at the species' own, to 19:30", () => {
    // The trap `types.ts` names: a drive without a depth holds the species'
    // working depth, and a Draymaw's is 900 m, above the layer.
    assert.equal(faunaStatsFor(FaunaSpecies.Draymaw).workingDepthM, 900);
    assert.equal(pack.length, 3, '§5: one pack');
    for (const beat of pack) {
      assert.equal(beat.species, FaunaSpecies.Draymaw);
      assert.equal(beat.atTick, T(18, 30), '§9: the pack arrives at 18:30');
      assert.equal(beat.spawnAt?.depthM, 1600, `${beat.tag}, spawned on the axis`);
      assert.equal(beat.driveTo.depthM, 1600, `${beat.tag}, and held there`);
      // Released before the whistle, because §9's pack commits to the loudest
      // hull in reach, and a driven creature never listens (`runtime.ts`).
      assert.equal(beat.untilTick, T(19, 30), `${beat.tag}, released at 19:30`);
      assert.equal(beat.loud, true, '§8: the telegraph');
    }
  });

  it('holds the axis under the layer to the whistle, and is neither holed nor bites', () => {
    // An idle convoy, read every five seconds. Before #1212 the pack climbed
    // toward 900 m from the moment it was driven, and crossed the layer at
    // 19:03.3. The picket fires 14 rounds on it from 18:30.0 to 18:46.3, so
    // this asks hull, not a fight (#1356).
    const { pack: samples, hurt } = run();
    assert.equal(samples.at(0)?.tick, T(18, 30), 'the premise: read from the arrival');
    assert.equal(samples.at(-1)?.tick, T(20), 'the premise: read to the whistle');
    for (const { tick, depths, driven, hp } of samples) {
      const s = tick / SIM.TICK_HZ;
      const at = `at ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      assert.equal(depths.length, 3, `every hound alive ${at}`);
      assert.ok(
        hp.every((left) => left === faunaStatsFor(FaunaSpecies.Draymaw).maxHp),
        `a hound took hull ${at}`
      );
      if (tick <= T(19, 30)) {
        assert.deepEqual(depths, [1600, 1600, 1600], `the pack's depth ${at}`);
      } else {
        // Released: the rider's climb home, still under the layer.
        assert.ok(
          driven.every((held) => !held),
          `the pack is still driven ${at}`
        );
        for (const depth of depths) {
          assert.ok(depth < 1600 && depth > THERMOCLINE.DEPTH_M, `a hound at ${depth} m ${at}`);
        }
      }
    }
    assert.deepEqual(hurt, [], 'a hull lost hull between the pack arriving and the whistle');
  });

  it('bites an escort waiting where it is released, and only once it is released', () => {
    // The price of releasing it at depth. Driven, the pack never listens;
    // released at 1,600 m beside hulls at 1,650 m, it bites them until its
    // climb home carries it out of a Draymaw's 160 m reach, about ten seconds.
    // Climbing toward 900 m, as before #1212, it could not reach them at all.
    const seats = new Map([
      ['flagship', { x: 1500, y: 2620 }],
      ['corvette-1', { x: 1450, y: 2600 }],
      ['corvette-2', { x: 1550, y: 2600 }],
    ]);
    const mission = {
      ...LEDGER_BAFFLE,
      parties: LEDGER_BAFFLE.parties.map((party) => ({
        ...party,
        units: party.units.map((unit) => {
          const seat = seats.get(unit.tag);
          return seat === undefined ? unit : { ...unit, ...seat, depthM: 1650 };
        }),
      })),
    };
    const map = missionMapById(mission.mapId)!;
    const match = new Match(map, { mission, fauna: false, seed: 31 });
    const armed = () =>
      [...hulls(match.world)].filter(
        (eid) => Owner.slot[eid] === mission.playerSlot && hasComponent(match.world, Weapon, eid)
      );
    const escort = () => armed().reduce((sum, eid) => sum + Health.hp[eid]!, 0);
    const reach = faunaStatsFor(FaunaSpecies.Draymaw).attackRangeM;
    const apart = (a: number, b: number) =>
      Math.hypot(
        Position.x[a]! - Position.x[b]!,
        Position.y[a]! - Position.y[b]!,
        Position.depth[a]! - Position.depth[b]!
      );
    const full = escort();
    let released = 0;
    let inReachDriven = false;
    let climbing: number[] = [];
    let outOfReach = false;
    while (match.missionOver === null) {
      match.update(STEP_MS);
      match.takeMissionView();
      if (match.world.tick === T(19, 29)) {
        inReachDriven = [...hounds(match.world)].some((hound) =>
          armed().some((eid) => apart(hound, eid) <= reach)
        );
      }
      if (match.world.tick === T(19, 30)) released = escort();
      if (match.world.tick === T(19, 41)) {
        climbing = [...hounds(match.world)];
        outOfReach = climbing.every((hound) => armed().every((eid) => apart(hound, eid) > reach));
      }
    }
    assert.ok(inReachDriven, 'the premise: the driven pack sat within a bite of the escort');
    assert.equal(released, full, 'the driven pack, or the picket, took hull before 19:30');
    assert.ok(escort() < released, 'the released pack never bit the escort beside it');
    // Bounded by the climb: eleven seconds up at 12 m/s, a hound still alive
    // is out of a bite of hulls at 1,650 m, and a released pack pursues
    // nothing below its band (`fauna.ts`). Released, it can also be shot, and
    // here the escort finishes it a few seconds later.
    assert.ok(climbing.length > 0, 'the premise: a hound still alive at 19:41');
    assert.ok(outOfReach, 'by 19:41 the climb home had not carried the pack out of reach');
    assert.equal(armed().length, 3, 'the released pack took an escort hull');
  });
});

describe('the ground the writ stands on — §11, drawn in shapes (#1143)', () => {
  // Asked of the cell, never the point: a point inside a polygon can stand in
  // a cell the polygon does not claim (terrain.ts, `shapeContains`).
  const map = missionMapById(LEDGER_BAFFLE.mapId)!;
  const terrain = terrainFor(map);
  const cellM = map.cellM;
  const centre = (m: number) => (Math.floor(m / cellM) + 0.5) * cellM;
  /** The region that painted the cell under a point: the last whose shape holds its centre. */
  const regionAt = (x: number, y: number): string => {
    let name = '';
    for (const region of map.regions) {
      if (shapeContains(region, centre(x), centre(y))) name = region.note!.split(' — ')[0]!;
    }
    return name;
  };
  const groundAt = (x: number, y: number) => [regionAt(x, y), terrain.floorAt(x, y)];
  const party = (slot: number) => LEDGER_BAFFLE.parties.find((p) => p.slot === slot)!;
  const convoy = party(LEDGER_BAFFLE.playerSlot);
  const picket = LEDGER_BAFFLE.parties.find((p) =>
    p.units.some((u) => u.tag.startsWith('picket'))
  )!;
  const moves = LEDGER_BAFFLE.beats.flatMap((b) => (b.kind === 'move' ? [b] : []));
  const pack = LEDGER_BAFFLE.beats.flatMap((b) => (b.kind === 'creature' ? [b] : []));

  it('musters the convoy on the staging and moors the stations in the pockets', () => {
    const spawn = map.spawns[0]!;
    assert.deepEqual(groundAt(spawn.x, spawn.y), ['The Staging', 1100], 'the spawn');
    for (const unit of convoy.units) {
      assert.deepEqual(groundAt(unit.x, unit.y), ['The Staging', 1100], unit.tag);
    }
    const [north, south] = convoy.structures!;
    assert.deepEqual(groundAt(north!.x, north!.y), ['Lay-by One', 1700], north!.tag);
    assert.deepEqual(groundAt(south!.x, south!.y), ['Lay-by Two', 1700], south!.tag);
    for (const station of [north!, south!]) {
      assert.ok(terrain.admits(station.x, station.y, station.depthM), station.tag);
    }
  });

  it('stands the picket, its legs and the pack in the trench, in both its columns', () => {
    // §11: the trench is a box because every cell of it is the road — both
    // watches' legs and the pack's drive run in both columns.
    const columns = new Set<number>();
    for (const at of [...picket.units, ...moves, ...pack.flatMap((b) => [b.spawnAt!, b.driveTo])]) {
      assert.deepEqual(groundAt(at.x, at.y), ['The Trench', 1700], `${at.x},${at.y}`);
      columns.add(Math.floor(at.x / cellM));
    }
    assert.deepEqual([...columns].sort(), [5, 6], 'the road is two columns wide');
    assert.equal(moves.length, 16, "the watches' filed legs grew or shrank");
    for (const beat of pack) {
      // The pack's drive is a straight line up the axis; every cell of it is
      // trench water at the depth it was given.
      const { spawnAt, driveTo } = beat;
      for (let i = 0; i <= 100; i++) {
        const x = spawnAt!.x + ((driveTo.x - spawnAt!.x) * i) / 100;
        const y = spawnAt!.y + ((driveTo.y - spawnAt!.y) * i) / 100;
        assert.equal(regionAt(x, y), 'The Trench', `${beat.tag} leaves the trench at ${x},${y}`);
        assert.ok(terrain.admits(x, y, driveTo.depthM!), `${beat.tag} at ${x},${y}`);
      }
    }
  });

  it("delivers to exactly the cells the Deep Yard paints, where the plant's sound is", () => {
    const berth = LEDGER_BAFFLE.regions.find((r) => r.id === 'yard-berth')!;
    for (let y = cellM / 2; y < map.heightM; y += cellM) {
      for (let x = cellM / 2; x < map.widthM; x += cellM) {
        assert.equal(
          shapeContains(berth, x, y),
          regionAt(x, y) === 'The Deep Yard',
          `the cell at ${x},${y} is on one of the two and not the other`
        );
      }
    }
    const plant = LEDGER_BAFFLE.parties.flatMap((p) => p.emitters ?? [])[0]!;
    assert.deepEqual(groundAt(plant.x, plant.y), ['The Deep Yard', 1650], plant.tag);
  });

  it('runs the road from the staging down the trench to the yard, the pockets off it in order', () => {
    // Down either column of the trench the ground is the staging, the trench,
    // the yard and the margin's last row, in that order and nothing between.
    for (const x of [1375, 1625]) {
      const order: string[] = [];
      for (let y = cellM / 2; y < map.heightM; y += cellM) {
        const region = regionAt(x, y);
        if (order.at(-1) !== region) order.push(region);
      }
      assert.deepEqual(
        order,
        ['The Staging', 'The Trench', 'The Deep Yard', 'The Margin'],
        `x=${x}`
      );
    }
    // Lay-by One opens off the west column at y 1,750–2,000, and Lay-by Two
    // off the east at 3,000–3,250.
    assert.deepEqual(groundAt(1125, 1875), ['Lay-by One', 1700]);
    assert.deepEqual(groundAt(1875, 3125), ['Lay-by Two', 1700]);
  });

  it('walls the trench, so it is the only road from the staging south', () => {
    // Rock beside both columns on every row from the apron to the yard but
    // the two pockets, which have rock on their other three sides.
    const solid = (x: number, y: number) =>
      [0, 1000, 1450, 1600, 1700].every((d) => !terrain.admits(x, y, d));
    for (let y = 875; y < 4250; y += cellM) {
      for (const x of [1125, 1875]) {
        const pocket = (x === 1125 && y === 1875) || (x === 1875 && y === 3125);
        assert.equal(solid(x, y), !pocket, `the trench's wall at ${x},${y}`);
      }
    }
    for (const [x, y, out] of [
      [1125, 1875, 875],
      [1875, 3125, 2125],
    ] as const) {
      for (const [nx, ny] of [
        [out, y],
        [x, y - cellM],
        [x, y + cellM],
      ] as const) {
        assert.ok(solid(nx, ny), `the pocket at ${x},${y} opens at ${nx},${ny}`);
      }
    }
    // At every depth, water reached from the staging without entering the
    // trench never leaves the staging's three rows.
    for (let depth = 0; depth <= 3000; depth += 50) {
      const seen = new Set<string>();
      const queue: [number, number][] = [];
      for (let x = cellM / 2; x < map.widthM; x += cellM) {
        if (!terrain.admits(x, cellM / 2, depth)) continue;
        seen.add(`${x},${cellM / 2}`);
        queue.push([x, cellM / 2]);
      }
      while (queue.length > 0) {
        const [x, y] = queue.shift()!;
        assert.ok(y < 750, `the staging leaks south at ${x},${y} at ${depth} m`);
        for (const [nx, ny] of [
          [x + cellM, y],
          [x - cellM, y],
          [x, y + cellM],
          [x, y - cellM],
        ] as const) {
          if (nx < 0 || ny < 0 || nx >= map.widthM || ny >= map.heightM) continue;
          if (seen.has(`${nx},${ny}`) || regionAt(nx, ny) === 'The Trench') continue;
          if (!terrain.admits(nx, ny, depth)) continue;
          seen.add(`${nx},${ny}`);
          queue.push([nx, ny]);
        }
      }
    }
  });

  it("opens the walls' feet to the margin's 1,450 m and no deeper", () => {
    // §11: twelve cells at the walls' seaward ends are the margin's open water
    // at 1,450 m, the same Open Water the rock is painted in, so no cell's PF
    // moved. They admit a hull at 1,450 m and nothing deeper, and they climb
    // no higher up the walls than y 3,500.
    const feet: string[] = [];
    for (let y = 875; y < 4250; y += cellM) {
      for (let x = cellM / 2; x < map.widthM; x += cellM) {
        if (regionAt(x, y) !== 'The Margin') continue;
        feet.push(`${x},${y}`);
        assert.equal(terrain.biomeAt(x, y), Biome.OpenWater);
        assert.ok(terrain.admits(x, y, 1450) && !terrain.admits(x, y, 1451), `${x},${y}`);
        assert.ok(y >= 3500, `the margin climbs the wall to ${x},${y}`);
      }
    }
    assert.equal(feet.length, 12, '§11: six at the foot of each wall');
  });
});
