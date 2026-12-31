import { SHIFT_PASSES, THERMOCLINE, type OwnUnit, type WatchView } from '@echoes/shared';
import { stamp } from './clock.ts';

/** The transit plan is public. It says nothing about what the audit actually heard. */
export function auditPlan(tick: number): string {
  const passes = SHIFT_PASSES.map(({ fromTick, untilTick }) => {
    const window = `${stamp(fromTick).slice(2)}–${stamp(untilTick).slice(2)}`;
    return tick >= fromTick && tick <= untilTick ? `${window} NOW` : window;
  });
  return `Audit: ${passes.join(' / ')}. A crossing heard above ${THERMOCLINE.DEPTH_M.toLocaleString('en-US')} m risks pool rate.`;
}

const muster: Record<string, string> = {
  'Barge One': 'middle',
  'Barge Two': 'bottom',
  'Barge Three': 'top',
};

export function watchOrder(watch: WatchView): string {
  const place = watch.phase === 'held' && muster[watch.callsign];
  return `${watch.callsign}${place ? ` (${place})` : ''} · ${watchLine(watch)}`;
}

export function watchLine(watch: WatchView): string {
  switch (watch.phase) {
    case 'held':
      return `held to ${stamp(watch.releaseTick)}`;
    case 'berthed':
      return 'berthed';
    case 'lost':
      return 'lost';
    case 'ready':
      return 'released';
  }
}

export function shiftHint(
  units: readonly OwnUnit[],
  watches: readonly WatchView[],
  throttle: string,
  silent: string
): string {
  const selected = watches.filter((w) => units.some((u) => u.callsign === w.callsign));
  const miners = units.filter((u) => u.throttle !== undefined).length;
  if (miners) {
    const free = selected.filter((w) => w.phase !== 'held').length;
    const crew =
      selected.length === 0
        ? ''
        : ` · ${selected.length} barge${selected.length === 1 ? '' : 's'} (${free} free to move)`;
    return `${miners} miner${miners === 1 ? '' : 's'}${crew}  ·  RMB gold seam to mine  ·  ${throttle} throttle`;
  }
  if (selected.length === 1) {
    const watch = selected[0]!;
    if (watch.phase === 'held')
      return `${watch.callsign} ${watchLine(watch)}  ·  Order again after release`;
    if (watch.phase === 'berthed')
      return `${watch.callsign} berthed  ·  Stay at the rail until T+16:00`;
    return `${watch.callsign} released  ·  Orders shows rail transfer  ·  RMB in ring to move  ·  ${silent} silent`;
  }
  return selected.map((watch) => `${watch.callsign} ${watchLine(watch)}`).join('  ·  ');
}
