/**
 * Every hull a mission gives its player can leave its seat by itself (docs/invariants.md, #2665).
 *
 * A hull at rest does not give way to one that moves (docs/systems-combat.md; #2621), so a seat with
 * neighbours on every side is a cage. Seven hulls of four missions were in one, some of them only
 * toward one side: three of *Standing Wave*'s beside its Bastion, two Submersibles in the middle of
 * *Intake*'s year, and in *In Writing* and *Convocation*. Sent alone each pressed on its neighbours for some seconds and stayed for good, and nothing said why.
 *
 * So each is sent alone, with the rest at rest in theirs, every way the water is open for 500 m. A
 * hull with fewer than two neighbours nearer than its own beam has a way round, and is not asked.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { SIM, UnitKind, structureStatsFor, unitRadiusM, type EchoSnapshot } from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { Position } from '../src/sim/components.ts';
import { missionMapById } from '../src/sim/maps/index.ts';
import { MISSIONS } from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/types.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
/** Clear of its seat: farther than any one neighbour is wide. */
const GONE_M = 100;
/** The slowest of them covers that in 8 s on open water. */
const WITHIN_S = 20;
const WAYS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];

/** The mission with its clock stopped: everybody in their seats, nobody held, and nothing to end it. */
function seatsOf(mission: MissionDefinition): MissionDefinition {
  const still: MissionDefinition = {
    ...mission,
    objectives: [],
    beats: [],
    conditionalBeats: [],
    soundings: [],
    lifts: [],
    runsItsLength: true,
    escortRadiusM: 0,
    parties: mission.parties.map((party) => ({
      ...party,
      units: party.units.map((unit) => ({ ...unit, releaseTick: 0 })),
    })),
  };
  for (const rule of ['walk', 'holds', 'sweep', 'lastCall', 'overCall', 'metCall'] as const) {
    delete still[rule];
  }
  return still;
}

describe('the seats the missions give (#2665)', () => {
  it('lets every hull leave its seat by itself, any way the water is open', () => {
    const caged: string[] = [];
    let asked = 0;
    for (const mission of MISSIONS) {
      const match = new Match(missionMapById(mission.mapId)!, {
        mission: seatsOf(mission),
        fauna: false,
        seed: 5,
      });
      const slot = mission.playerSlot;
      let own: EchoSnapshot | undefined;
      while (own === undefined) own = match.update(STEP_MS)?.get(slot);
      const { terrain } = match.world;
      const hulls = own.units.map(({ id, kind, x, y, depth }) => ({
        id,
        kind,
        x,
        y,
        depth,
        radiusM: unitRadiusM(kind),
      }));
      const around = [
        ...hulls,
        ...mission.parties.flatMap((party) => [
          ...(party.slot === slot ? [] : party.units).map(({ kind, x, y }) => ({
            id: -1,
            x,
            y,
            radiusM: unitRadiusM(kind),
          })),
          ...(party.structures ?? []).map(({ kind, x, y }) => ({
            id: -1,
            x,
            y,
            radiusM: structureStatsFor(kind).radiusM,
          })),
        ]),
      ];
      for (const hull of hulls) {
        const near = around.filter(
          ({ id, x, y, radiusM }) =>
            id !== hull.id &&
            Math.hypot(x - hull.x, y - hull.y) - radiusM - hull.radiusM < 2 * hull.radiusM
        );
        if (near.length < 2) continue;
        // In the rock no way is open, and it would be asked nothing.
        const inWater = terrain.admits(hull.x, hull.y, hull.depth);
        assert.ok(inWater, `${mission.id}: a seat at ${hull.x}, ${hull.y} is in the rock`);
        WAYS.forEach((way, i) => {
          const x = hull.x + 500 * Math.cos((i * Math.PI) / 4);
          const y = hull.y + 500 * Math.sin((i * Math.PI) / 4);
          const inside = x > 80 && y > 80 && x < terrain.widthM - 80 && y < terrain.heightM - 80;
          if (!inside || !terrain.segmentAdmits(hull.x, hull.y, x, y, hull.depth)) return;
          asked++;
          // Everybody back in their own seat and at rest, and this one sent.
          for (const each of hulls) {
            Position.x[each.id] = each.x;
            Position.y[each.id] = each.y;
            Position.depth[each.id] = each.depth;
            match.orderStop(slot, each.id);
          }
          match.update(STEP_MS);
          match.orderMoves(slot, [hull.id], x, y, false, hull.depth);
          let wentM = 0;
          for (let tick = 0; tick < WITHIN_S * SIM.TICK_HZ && wentM < GONE_M; tick++) {
            match.update(STEP_MS);
            wentM = Math.hypot(Position.x[hull.id]! - hull.x, Position.y[hull.id]! - hull.y);
          }
          if (wentM < GONE_M) {
            const what = `${UnitKind[hull.kind]} at ${Math.round(hull.x)}, ${Math.round(hull.y)}`;
            caged.push(`${mission.id}: the ${what} went ${Math.round(wentM)} m ${way}`);
          }
        });
      }
    }
    assert.deepEqual(caged, []);
    assert.ok(asked > 200, `only ${asked} were sent, so the seats were not read`);
  });
});
