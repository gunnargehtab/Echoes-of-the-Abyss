/**
 * `SelfEventKind.Lost` (#2233) — docs/ui-ux.md §5, "A loss is said once and named".
 *
 * A hull that dies is told to its owner, once, whatever killed it, with a cause
 * where the water or the depth did it. What is held here is who is told, what is
 * not a loss, and that no two of them fold into one.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Faction,
  HazardPhase,
  LossCause,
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
import { raiseSelfEvent, spawnStructure, spawnUnit } from '../src/sim/world.ts';
import { Carried, Health } from '../src/sim/components.ts';
import { VENTFRONT_DIVIDE, type MapDefinition } from '../src/sim/maps/index.ts';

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
    // One of the 590 losses in nine counted matches: begun and gone inside a fifth of a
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
