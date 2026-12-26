/**
 * Where a yard puts the hull it has built (#2396).
 *
 * Just off its apron, toward the middle of the map. Beside a wall that spot was in the
 * rock, where a hull may step anywhere, and it sailed through until the ground had lifted
 * it out. So there it comes out on the yard's far side, in water.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defineQuery } from 'bitecs';
import { Faction, SIM, StructureKind, UnitKind, structureStatsFor } from '@echoes/shared';
import { mapById } from '../src/sim/maps/index.ts';
import { Match } from '../src/sim/match.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { spawnStructure } from '../src/sim/world.ts';
import { Position, Unit } from '../src/sim/components.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const APART_M = structureStatsFor(StructureKind.Foundry).radiusM + 60;
const hulls = defineQuery([Position, Unit]);

/** The hull a Foundry standing here launches, on the tick it does, and where it is rallied. */
function launched(
  match: Match,
  x: number,
  y: number,
  faction = Faction.Bathyarch,
  kind = UnitKind.Corvette,
  rally?: readonly [number, number]
): number {
  match.addPlayer(0, faction);
  const foundry = { kind: StructureKind.Foundry, slot: 0, faction, prebuilt: true };
  const yard = spawnStructure(match.world, { ...foundry, x, y });
  if (rally !== undefined) match.setRally(0, yard, ...rally);
  const before = new Set(hulls(match.world));
  assert.ok(match.produce(0, yard, kind), 'the opening bank buys a hull');
  for (let t = 0; t < 120; t += 1 / SIM.TICK_HZ) {
    match.update(STEP_MS);
    const made = [...hulls(match.world)].find((eid) => !before.has(eid));
    if (made !== undefined) return made;
  }
  throw new Error('no hull came out in 120 s');
}

describe('a yard delivers its hulls in open water (#2396)', () => {
  for (const [mapId, x, y, rallyX] of [
    ['ventfront-divide', 3750, 1625, 5250],
    ['abyssal-rift-corridor', 3375, 1875, 1875],
    ['kelp-labyrinth', 2500, 1625, 4000],
  ] as const) {
    it(`beside a wall it comes out on the yard’s far side, and sails for its rally: ${mapId}`, () => {
      const match = new Match(mapById(mapId), { fauna: false, seed: 2396 });
      const { terrain } = match.world;
      const [cx, cy] = [terrain.widthM / 2 - x, terrain.heightM / 2 - y];
      const off = APART_M / Math.hypot(cx, cy);
      const rally = [rallyX, y] as const;
      const hull = launched(match, x, y, Faction.Bathyarch, UnitKind.Corvette, rally);
      const [hx, hy, depth] = [Position.x[hull]!, Position.y[hull]!, Position.depth[hull]!];
      assert.ok(!terrain.admits(x + cx * off, y + cy * off, depth), 'the premise: rock ahead');
      const spot = `at ${hx.toFixed(0)}, ${hy.toFixed(0)}, ${depth} m`;
      assert.ok(terrain.segmentAdmits(x, y, hx, hy, depth), `${spot} it is in the rock or past it`);
      assert.ok(Math.hypot(hx - x, hy - y) > APART_M / 2, `${spot} it is inside its yard`);
      // At the open spot nearest the one it had, it stood in the pocket between yard and
      // wall, and one in four never left it.
      assert.ok((hx - x) * cx + (hy - y) * cy < 0, `${spot} it is on the wall's side`);
      for (let i = 0; i < 60 * SIM.TICK_HZ; i++) match.update(STEP_MS);
      const leftM = Math.hypot(Position.x[hull]! - rallyX, Position.y[hull]! - y);
      assert.ok(leftM < 50, `a minute on it is ${leftM.toFixed(0)} m from its rally point`);
    });
  }

  it('from the middle of a tunnel a hull the roof refuses comes out beyond it', () => {
    // A Pelagia scout is rated for 300 m, and the Ventfront's tunnels are roofed at 520.
    const match = new Match(mapById('ventfront-divide'), { fauna: false, seed: 2396 });
    const { terrain } = match.world;
    const hull = launched(match, 2625, 4000, Faction.Pelagia, UnitKind.LightScout);
    const [x, y, depth] = [Position.x[hull]!, Position.y[hull]!, Position.depth[hull]!];
    assert.ok(!terrain.admits(2625, 4000, depth), 'the premise: the roof refuses its depth');
    assert.ok(terrain.admits(x, y, depth), `at ${x.toFixed(0)}, ${y.toFixed(0)} it is in the rock`);
  });

  for (const [where, floorM, depthM] of [
    ['in open water', 2600, 600],
    ['on a plateau shallower than it works at, with deep water behind the yard', 300, 300],
  ] as const) {
    it(`${where} it comes out toward the middle of the map, as ever`, () => {
      const terrain = new Terrain(12000, 12000, 250, { floorM });
      terrain.fillGround(2000, 9250, 1000, 1000, { floorM: 2600 });
      const match = new Match(undefined, { fauna: false, seed: 2396, terrain });
      const hull = launched(match, 3000, 9000);
      const off = APART_M / Math.SQRT2;
      assert.ok(Math.abs(Position.x[hull]! - (3000 + off)) < 1, `x ${Position.x[hull]}`);
      assert.ok(Math.abs(Position.y[hull]! - (9000 - off)) < 1, `y ${Position.y[hull]}`);
      assert.equal(Position.depth[hull], depthM);
    });
  }
});
