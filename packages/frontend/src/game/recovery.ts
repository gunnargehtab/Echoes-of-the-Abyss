/** Face Six's manifest, not the resource hold a Harvester normally carries. */
import type { ObjectiveView, OwnUnit } from '@echoes/shared';

type Lift = NonNullable<ObjectiveView['lift']>;

export function liftGloss(lift: Lift, opening: string | undefined): string | undefined {
  const name = lift.callsign;
  switch (lift.phase) {
    case 'waiting':
      return opening;
    case 'cutting':
      return `${name} loading at SIG ${lift.sig} — stay on the Working Edge.`;
    case 'paused':
      return `${name} paused (${lift.remainingS} s left) — resume on the Working Edge with drive on and Silent Running off.`;
    case 'loaded':
      return `${name} loaded — bring it to the Rail Head.`;
    case 'delivered':
      return `${name} delivered to the Rail Head.`;
    case 'lost':
      return `${name} lost — the Board reads the count at T+18:00.`;
  }
}

export function liftCard(lift: Lift): [string, string] {
  switch (lift.phase) {
    case 'waiting':
      return ['EMPTY', 'move to Working Edge'];
    case 'cutting':
      return ['LOADING', 'see Orders for time'];
    case 'paused':
      return ['PAUSED', `${lift.remainingS} s left`];
    case 'loaded':
      return ['LOADED', 'return to Rail Head'];
    case 'delivered':
      return ['DELIVERED', 'Rail Head'];
    case 'lost':
      return ['LOST', ''];
  }
}

export function liftHint(
  crew: readonly OwnUnit[],
  lifts: readonly Lift[],
  cruiser: boolean
): string {
  const who = lifts.length === 1 ? lifts[0]!.callsign : `${lifts.length} Harvesters`;
  const loaded = lifts.filter((lift) => lift.phase === 'loaded').length;
  const working = lifts.filter((lift) => lift.phase === 'cutting').length;
  const home = lifts.filter((lift) => lift.phase === 'delivered').length;
  const missing = lifts.length - loaded - working - home;
  if (home === lifts.length) return `${who} delivered  ·  Check Orders for the remaining watch`;
  if (loaded === lifts.length)
    return `${who} loaded  ·  Orders shows Rail Head  ·  RMB there to deliver`;
  if (
    crew.some(
      (u) =>
        lifts.some(
          (lift) =>
            lift.callsign === u.callsign && (lift.phase === 'waiting' || lift.phase === 'paused')
        ) &&
        (u.engineOff || u.silentRunning)
    )
  ) {
    return `${who}  ·  Loading needs drive on and Silent Running off  ·  Check Orders`;
  }
  if (missing === lifts.length)
    return `${who}  ·  Orders shows Working Edge  ·  RMB inside the ring to load`;
  if (working === lifts.length)
    return `${who} loading  ·  Stay in the ring${cruiser ? '  ·  Keep the Cruiser moving nearby to draw attacks' : ''}`;
  const counts = [
    working && `${working} loading`,
    loaded && `${loaded} loaded`,
    home && `${home} delivered`,
    missing && `${missing} not loading`,
  ];
  return `${counts.filter(Boolean).join(' · ')}  ·  Select lifts separately`;
}
