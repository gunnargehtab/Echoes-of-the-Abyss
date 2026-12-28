/**
 * `SelfEventKind.Lost` (#2233) — docs/ui-ux.md §5, "A loss is said once and named".
 *
 * A hull that dies is told to its owner, once, whatever killed it, with a cause
 * where the water or the depth did it. What is held here is who is told, what is
 * not a loss, and that no two of them fold into one.
 */
import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';
import {
  Faction,
  FaunaSpecies,
  HazardPhase,
  LossCause,
  MatchPhase,
  OrdnanceKind,
  SERVER_MSG,
  SIM,
  SelfEventKind,
  StructureKind,
  UnitKind,
  statsFor,
  type EchoSnapshot,
  type SelfEvent,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { Terrain } from '../src/sim/terrain.ts';
import {
  raiseSelfEvent,
  spawnFauna,
  spawnOrdnance,
  spawnStructure,
  spawnUnit,
} from '../src/sim/world.ts';
import { Carried, Health, Owner, Structure } from '../src/sim/components.ts';
import { VENTFRONT_DIVIDE, type MapDefinition } from '../src/sim/maps/index.ts';
import { bootRoom, internals, shutdown, startPlaying } from './support/room.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const PLAIN: MapDefinition = { ...VENTFRONT_DIVIDE, id: 'test-loss', regions: [], hazards: [] };

function plainMatch(map: MapDefinition = PLAIN): Match {
  const terrain = new Terrain(12000, 12000, 250);
  const match = new Match(map, { fauna: false, seed: 2233, terrain });
  match.addPlayer(0, Faction.Bathyarch);
  match.addPlayer(1, Faction.Pelagia);
  return match;
}

function hull(match: Match, kind: UnitKind, over: Partial<Parameters<typeof spawnUnit>[1]> = {}) {
  return spawnUnit(match.world, {
    kind,
    slot: 0,
    faction: Faction.Bathyarch,
    x: 6000,
    y: 6000,
    ...over,
  });
}

function building(match: Match, kind: StructureKind, x = 6000, y = 6000): number {
  return spawnStructure(match.world, {
    kind,
    slot: 0,
    faction: Faction.Bathyarch,
    x,
    y,
    prebuilt: true,
  });
}

/** Every loss slot 0 is told of over `seconds`, and that nobody else is told of one. */
function lossesOver(match: Match, seconds: number): SelfEvent[] {
  const lost = (snapshot: EchoSnapshot | undefined) =>
    (snapshot?.selfEvents ?? []).filter((event) => event.kind === SelfEventKind.Lost);
  const out: SelfEvent[] = [];
  for (let i = 0; i < Math.round(seconds * SIM.TICK_HZ); i++) {
    const snapshots = match.update(STEP_MS);
    if (snapshots === null) continue;
    assert.deepEqual(lost(snapshots.get(1)), [], 'the enemy is told nothing');
    out.push(...lost(snapshots.get(0)));
  }
  return out;
}

describe('the lost event', () => {
  it('tells the owner of a hull and of a building, once each, with no cause for a blow', () => {
    const match = plainMatch();
    const ship = hull(match, UnitKind.Corvette);
    const yard = building(match, StructureKind.Refinery, 7000);
    lossesOver(match, 0.5);
    Health.hp[ship] = 0;
    Health.hp[yard] = 0;
    // Whole, because by now neither is in any list the client could look it up in.
    assert.deepEqual(lossesOver(match, 2), [
      {
        kind: SelfEventKind.Lost,
        unitId: ship,
        loss: { kind: UnitKind.Corvette, x: 6000, y: 6000 },
      },
      {
        kind: SelfEventKind.Lost,
        unitId: yard,
        loss: { structure: StructureKind.Refinery, x: 7000, y: 6000 },
      },
    ]);
  });

  it('tells of every hull and building there is, once, by what it was', () => {
    const all = (kinds: object): number[] =>
      Object.values(kinds).filter((kind) => typeof kind === 'number');
    const hulls = all(UnitKind).filter((kind) => statsFor(kind).launchedFrom === undefined);
    // The Bastion has a test of its own: what falls with it is scuttled.
    const buildings = all(StructureKind).filter((kind) => kind !== StructureKind.Bastion);
    const match = plainMatch();
    const names = new Map([
      ...hulls.map((kind, i): [number, string] => [
        hull(match, kind, { x: 1000 + 200 * i, y: 9000 }),
        `hull ${UnitKind[kind]}`,
      ]),
      ...buildings.map((kind, i): [number, string] => [
        building(match, kind, 1000 + 400 * i, 3000),
        `building ${StructureKind[kind]}`,
      ]),
    ]);
    lossesOver(match, 0.5);
    for (const eid of names.keys()) Health.hp[eid] = 0;
    const told = lossesOver(match, 2).map(({ unitId, loss }) => [
      unitId,
      loss?.kind !== undefined
        ? `hull ${UnitKind[loss.kind]}`
        : `building ${StructureKind[loss!.structure!]}`,
    ]);
    assert.deepEqual(told.sort(), [...names].sort());
  });

  it('says it was the depth, and that it was the Lid', () => {
    for (const [depth, cause] of [
      [2600, LossCause.Crush],
      [50, LossCause.Sour],
    ] as const) {
      const match = plainMatch();
      const ship = hull(match, UnitKind.Corvette, { depth });
      Health.hp[ship] = 1;
      const [loss, ...rest] = lossesOver(match, 40);
      assert.equal(rest.length, 0);
      assert.equal(loss?.unitId, ship);
      assert.equal(loss.loss?.cause, cause, `at ${depth} m`);
    }
  });

  it('says it was a vent, and that it was a storm', () => {
    for (const [kind, cause] of [
      ['geothermal-eruption', LossCause.Eruption],
      ['resonance-storm', LossCause.Storm],
    ] as const) {
      const match = plainMatch({ ...PLAIN, hazards: [{ kind, x: 6000, y: 6000, radiusM: 600 }] });
      const ship = hull(match, UnitKind.Harvester);
      Health.hp[ship] = 1;
      const hazard = match.world.hazards[0]!;
      hazard.phase = HazardPhase.Active;
      hazard.elapsedS = 0;
      const [loss] = lossesOver(match, 2);
      assert.equal(loss?.unitId, ship, kind);
      assert.equal(loss.loss?.cause, cause, kind);
    }
  });

  it('gives a gun its due in the middle of a vent, and keeps no cause past the step', () => {
    // An id is handed on to another hull, and it would be handed what took the last one.
    const match = plainMatch({
      ...PLAIN,
      hazards: [{ kind: 'geothermal-eruption', x: 6000, y: 6000, radiusM: 600 }],
    });
    const [shot, burnt] = [hull(match, UnitKind.Harvester), hull(match, UnitKind.Harvester)];
    Health.hp[shot] = 0;
    Health.hp[burnt] = 1;
    const hazard = match.world.hazards[0]!;
    hazard.phase = HazardPhase.Active;
    hazard.elapsedS = 0;
    const causes = new Map(lossesOver(match, 2).map(({ unitId, loss }) => [unitId, loss?.cause]));
    assert.deepEqual([...causes.keys()].sort(), [shot, burnt].sort());
    assert.equal(causes.get(shot), undefined);
    assert.equal(causes.get(burnt), LossCause.Eruption);
    assert.equal(match.world.lossCauses.size, 0);
  });

  it('tells nobody of a torpedo that is spent, or of a creature that is killed', () => {
    const match = plainMatch();
    const torpedo = spawnOrdnance(match.world, {
      kind: OrdnanceKind.Torpedo,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 3000,
      y: 3000,
      depth: 300,
      pressureRating: 1,
    });
    const grazer = spawnFauna(match.world, { species: FaunaSpecies.Ashgrazer, x: 9000, y: 9000 });
    lossesOver(match, 0.2);
    for (const eid of [torpedo, grazer]) {
      assert.ok(hasComponent(match.world, Health, eid), 'the premise: it is alive');
      Health.hp[eid] = 0;
    }
    assert.deepEqual(lossesOver(match, 2), []);
    for (const eid of [torpedo, grazer]) assert.ok(!hasComponent(match.world, Health, eid));
  });

  it('tells of every hull in a hold that goes down, as aboard', () => {
    const match = plainMatch();
    const freighter = hull(match, UnitKind.Freighter);
    const inside = [0, 1].map(() => hull(match, UnitKind.LightScout));
    for (const each of inside) match.orderEmbark(0, each, freighter);
    lossesOver(match, 15);
    assert.ok(inside.every((each) => Carried.carrier[each] === freighter));
    Health.hp[freighter] = 0;
    const told = lossesOver(match, 1);
    assert.deepEqual(
      new Map(told.map((event) => [event.unitId, event.loss?.cause])),
      new Map([[freighter, undefined], ...inside.map((each) => [each, LossCause.Aboard] as const)])
    );
    // A hull in a hold has no place of its own, and it went down somewhere.
    const [first] = told;
    for (const { loss } of told)
      assert.deepEqual([loss!.x, loss!.y], [first!.loss!.x, first!.loss!.y]);
  });

  it('tells of a carrier and not of the craft it takes with it', () => {
    const match = plainMatch();
    const carrier = hull(match, UnitKind.Gantry);
    // Something for the deck to launch at, which cannot shoot any of it down.
    hull(match, UnitKind.Cruiser, {
      slot: 1,
      faction: Faction.Pelagia,
      x: 7000,
      weaponsCold: true,
    });
    assert.deepEqual(lossesOver(match, 10), []);
    const [first, second] = match.world.flights.get(carrier) ?? [];
    assert.ok(first !== undefined && second !== undefined, 'two craft in the water');
    // One by itself, as when its cell runs out, and the other with its carrier.
    Health.hp[first] = 0;
    assert.deepEqual(lossesOver(match, 1), []);
    Health.hp[carrier] = 0;
    assert.deepEqual(
      lossesOver(match, 1).map((loss) => loss.unitId),
      [carrier]
    );
  });

  it('tells of a building that was gone before its owner had ever been shown it', () => {
    // One of the 592 losses in nine counted matches: begun and gone inside a fifth of a
    // second, so it was in no snapshot at all.
    const match = plainMatch();
    lossesOver(match, 0.5);
    Health.hp[building(match, StructureKind.SentinelTurret, 5000)] = 0;
    assert.deepEqual(
      lossesOver(match, 1).map((event) => event.loss),
      [{ structure: StructureKind.SentinelTurret, x: 5000, y: 6000 }]
    );
  });

  it('tells of the Bastion, and not of all that is scuttled with it', () => {
    const match = plainMatch();
    const bastion = building(match, StructureKind.Bastion);
    hull(match, UnitKind.Corvette, { x: 7000 });
    lossesOver(match, 0.5);
    Health.hp[bastion] = 0;
    assert.deepEqual(
      lossesOver(match, 1).map((loss) => loss.unitId),
      [bastion]
    );
  });

  it('never folds a loss into another event on the next entity along', () => {
    // The drain keyed an event by three bits of kind, so the ninth kind on one
    // entity and the first on the entity after it had one key between them.
    const match = plainMatch();
    const ids = [0, 1, 2, 3].map((i) => hull(match, UnitKind.Corvette, { x: 5000 + i * 400 }));
    const kinds = Object.values(SelfEventKind).filter(
      (each): each is SelfEventKind => typeof each === 'number'
    );
    for (const eid of ids) for (const kind of kinds) raiseSelfEvent(match.world, { kind, eid });
    let told: SelfEvent[] = [];
    while (told.length === 0) told = match.update(STEP_MS)?.get(0)?.selfEvents ?? [];
    for (const eid of ids) {
      const heard = told.filter((event) => event.unitId === eid).map((event) => event.kind);
      assert.deepEqual(new Set(heard), new Set(kinds), `all of ${eid}'s own`);
    }
  });
});

describe('the loss that decides a match', () => {
  /**
   * A skirmish through the room that serves it, every update after the first second
   * `steps` fixed steps long. The Bastion of each slot in `fallen` falls on step `at` of
   * the first update to begin `phase` steps past an Echo pass. Everything sent from that
   * update on is read.
   */
  async function decided(
    steps: number,
    phase: number,
    at: number,
    fallen: readonly number[] = [0],
    winnerSlot = 1
  ): Promise<void> {
    const every = SIM.TICK_HZ / SIM.ECHO_HZ;
    const where = `updates of ${steps}, ${fallen.length} falling ${phase} + ${at} steps past a pass`;
    const room = await bootRoom();
    try {
      const seats = startPlaying(room);
      room.setTimestep();
      room.clients.push(...(seats as never[]));
      mock.method(room, 'broadcast', (type: string, payload: unknown) => {
        for (const seat of seats) seat.sent.push({ type, payload });
      });
      const match = internals(room).match as unknown as Match;
      const update = (length: number): void =>
        (room as unknown as { update(ms: number): void }).update(length * STEP_MS + 1e-6);
      while (match.tick < 60 || match.tick % every !== phase) update(1);

      const { world } = match;
      const bastions = Array.from({ length: world.maxEid }, (_, i) => i + 1).filter(
        (eid) =>
          hasComponent(world, Structure, eid) &&
          Structure.kind[eid] === StructureKind.Bastion &&
          fallen.includes(Owner.slot[eid]!)
      );
      assert.equal(bastions.length, fallen.length, 'the premise: one Bastion each');
      const falls = match.tick + at;
      const inner = match as unknown as { step(): void };
      const step = inner.step.bind(match);
      mock.method(inner, 'step', () => {
        if (match.tick === falls) for (const bastion of bastions) Health.hp[bastion] = 0;
        step();
      });
      for (const seat of seats) seat.sent.length = 0;
      for (let i = 0; i < 3 * every; i++) update(steps);

      const lost = (to: (typeof seats)[number]): unknown[] =>
        to.sent.flatMap(({ type, payload }) =>
          type !== SERVER_MSG.echo
            ? []
            : (payload as EchoSnapshot).selfEvents
                .filter((event) => event.kind === SelfEventKind.Lost)
                .map((event) => event.loss?.structure)
        );
      seats.forEach((seat, slot) => {
        const own = fallen.includes(slot) ? [StructureKind.Bastion] : [];
        assert.deepEqual(lost(seat), own, `slot ${slot}: ${where}`);
        const results = seat.sent.filter(({ type }) => type === SERVER_MSG.gameOver);
        assert.deepEqual(
          results.map(({ payload }) => payload),
          [{ winnerSlot }],
          where
        );
        assert.equal(seat.sent.at(-1), results[0], `the result is the last of it: ${where}`);
      });
      assert.equal(room.state.phase, MatchPhase.Ended, where);
      assert.equal(room.state.winnerSlot, winnerSlot, where);
      const late = match.tick - falls;
      assert.ok(late < every + steps, `the result came ${late} steps later: ${where}`);
    } finally {
      room.clients.length = 0;
      await shutdown(room);
    }
  }

  it('is sent to its owner before the result, whatever step the Bastion falls on', async () => {
    // The room sends on one step in twelve and nothing once a match is over. Told the
    // result on the step of the fall, a player heard of the Bastion one time in twelve.
    // And a server that is late runs up to five steps in one update, so the fall can come
    // after the pass whose snapshots that same update is about to send.
    for (const steps of [1, 5])
      for (let phase = 0; phase < SIM.TICK_HZ / SIM.ECHO_HZ; phase++)
        for (let at = 0; at < steps; at++) await decided(steps, phase, at);
  });

  it('ends with no winner when the last Bastions fall on one step (#2276)', async () => {
    // Only a commander left alone was ever named, and here nobody is: the room played
    // on over an empty map, and a resignation could not end it, both being out already.
    for (const steps of [1, 5])
      for (const phase of [0, SIM.TICK_HZ / SIM.ECHO_HZ - 1])
        for (let at = 0; at < steps; at++) await decided(steps, phase, at, [0, 1], -1);
  });

  it('is won by the one commander left and by nobody where none is, of two, three or four', () => {
    // Every split of a table into those out before, those whose Bastions fall together,
    // and those left standing after.
    const navies = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
    for (let seats = 2; seats <= 4; seats++)
      for (let split = 0; split < 3 ** seats; split++) {
        const fate = (slot: number): number => Math.floor(split / 3 ** slot) % 3;
        const slots = navies.slice(0, seats).map((_, slot) => slot);
        const [before, together, after] = [0, 1, 2].map((each) =>
          slots.filter((slot) => fate(slot) === each)
        ) as [number[], number[], number[]];
        // A match already decided before the fall is not one this can ask about.
        if (together.length === 0 || seats - before.length < 2) continue;
        const match = new Match(PLAIN, {
          fauna: false,
          seed: 2276,
          terrain: new Terrain(12000, 12000, 250),
        });
        for (const slot of slots) match.addPlayer(slot, navies[slot]!);
        for (const slot of before) match.resign(slot);
        assert.equal(match.result, null, 'the premise: two or more are standing');
        const { world } = match;
        for (let eid = 1; eid <= world.maxEid; eid++)
          if (
            hasComponent(world, Structure, eid) &&
            Structure.kind[eid] === StructureKind.Bastion &&
            together.includes(Owner.slot[eid]!)
          )
            Health.hp[eid] = 0;
        match.update(STEP_MS);
        const expected = after.length > 1 ? null : { winnerSlot: after[0] ?? -1 };
        assert.deepEqual(match.result, expected, `out ${before}; ${together} fall; ${after} left`);
      }
  });
});
