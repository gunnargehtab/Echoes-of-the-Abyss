/**
 * Production system — unit build queues, C&C style.
 *
 * Cost is paid up front at enqueue time (Match validates funds); this system
 * only burns the clock down and delivers the hull. A producing structure is
 * audibly producing — acoustics reads the queue to raise its sustained SIG,
 * because construction is loud (docs/systems-echo.md §2).
 */

import { hasComponent } from 'bitecs';
import { statsFor, structureStatsFor, type Faction, type StructureKind } from '@echoes/shared';
import { Health, MoveOrder, Owner, Position, Structure, UnderConstruction } from '../components.ts';
import { spawnUnit, type SimWorld } from '../world.ts';
import { powerRate } from './thermal.ts';
import { grantRefit } from './refit.ts';

/** Reused across deliveries: `Terrain.openPlace` writes here rather than allocating. */
const berth = { x: 0, y: 0 };

export function productionSystem(world: SimWorld): void {
  const dt = world.dt;

  for (const [eid, line] of world.production) {
    // The factory may have been destroyed since last tick.
    if (!hasComponent(world, Structure, eid) || Health.hp[eid]! <= 0) {
      world.production.delete(eid);
      continue;
    }
    if (line.queue.length === 0 && line.refit === undefined) continue;
    // A structure still being commissioned cannot run its line yet.
    if (hasComponent(world, UnderConstruction, eid)) continue;

    // A refit takes the line *instead of* a hull, on the same clock and with
    // the same starved-line rate (docs/systems-progression.md §2: "for its
    // build time the Slipway runs at 70 and launches nothing"). Checked
    // before the queue, so a hull mid-build is paused rather than delivered
    // early or thrown away: the yard is busy, and the decision the refit
    // exists to create is exactly that it is busy with this.
    if (line.refit !== undefined) {
      line.refit.remainingS -= dt * powerRate(world, Owner.slot[eid]!);
      if (line.refit.remainingS > 0) continue;
      grantRefit(world, Owner.slot[eid]!, line.refit.kind);
      line.refit = undefined;
      continue;
    }

    // The single consequence of a Thermal Draw deficit: a starved line runs
    // slower. Slower and never stopped — a frozen line is a spiral, because a
    // player cannot build the tap that would fix it (docs/economy.md §2).
    line.remainingS -= dt * powerRate(world, Owner.slot[eid]!);
    if (line.remainingS > 0) continue;

    const kind = line.queue.shift()!;
    const x = Position.x[eid]!;
    const y = Position.y[eid]!;
    const hull = spawnUnit(world, {
      kind,
      slot: Owner.slot[eid]!,
      faction: Owner.faction[eid]! as Faction,
      x,
      y,
      // Depth deliberately omitted: spawnUnit picks a band the hull's
      // pressure rating tolerates, whatever depth the factory sits at.
    });
    // Deliver just off the structure's apron, biased toward the map centre so
    // fresh hulls do not stack on the footprint, and no deeper than the yard's
    // own ground. Where rock shuts that spot (#2396), off the yard's far side: the
    // nearest open one is in the pocket between yard and wall, which one hull in
    // four sent to a rally point never left.
    const { terrain } = world;
    const depthM = Math.min(Position.depth[hull]!, terrain.floorAt(x, y));
    const offM = structureStatsFor(Structure.kind[eid] as StructureKind).radiusM + 60;
    const bearing = Math.atan2(terrain.heightM / 2 - y, terrain.widthM / 2 - x);
    const way = terrain.openPlace(x, y, offM, bearing, depthM, berth);
    if (way !== bearing && !Number.isNaN(way)) {
      terrain.openPlace(x, y, offM, bearing + Math.PI, depthM, berth);
    }
    Position.x[hull] = berth.x;
    Position.y[hull] = berth.y;
    Position.depth[hull] = depthM;
    // The yard's rally point (#435): a launched hull goes where the yard was
    // told to send it, on the tick it launches, as a plain move — it routes
    // like any other and is loud like any other.
    const rally = world.rallies.get(eid);
    if (rally !== undefined) {
      MoveOrder.x[hull] = rally.x;
      MoveOrder.y[hull] = rally.y;
      MoveOrder.active[hull] = 1;
    }

    line.remainingS = line.queue.length > 0 ? statsFor(line.queue[0]!).buildTimeS : 0;
  }
}
