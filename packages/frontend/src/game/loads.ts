/**
 * A mission's loads, in the shell's words — docs/ui-ux.md §10.5, "A load says where it stands"
 * (#2587): for the row that counts them, the card of the hull that works one, and the hint.
 *
 * The server says where each one stands, and the mission authors its two verbs and the names of
 * its places. Asset Recovery's and Tolerance's loads are reported on their rows instead, and have
 * words of their own (`recovery.ts`, `casting.ts`).
 */
import { SIM, statsFor, type LoadView, type ObjectiveView, type OwnUnit } from '@echoes/shared';
import { stamp } from './clock.ts';

const nameOf = (load: LoadView): string => load.callsign ?? statsFor(load.kind).name;

/** A marker's name inside a sentence: *the Gardens*, where the chart prints *The Gardens*. */
const placed = (place: string): string => place.replace(/^The /, 'the ');

const ringAt = (place: string | undefined): string =>
  place === undefined ? 'the ring' : `the ring at ${placed(place)}`;

/** The load a hull is asked about first: the one running, then one stopped, then one to deliver. */
const RANK: Record<LoadView['phase'], number> = {
  working: 0,
  stopped: 1,
  aboard: 2,
  away: 3,
  waiting: 4,
};

/** The one load a hull's card and the hint speak of, out of the several it may have. */
export function foremostLoad(
  unit: Pick<OwnUnit, 'id'>,
  loads: readonly LoadView[]
): LoadView | undefined {
  const own = loads.filter(({ unitId }) => unitId === unit.id);
  return own.sort((a, b) => RANK[a.phase] - RANK[b.phase])[0];
}

const secondsTo = (load: LoadView, tick: number): number =>
  Math.max(0, Math.ceil(((load.endsAtTick ?? tick) - tick) / SIM.TICK_HZ));

/** The card's state line, and whether it warns; null for a load nobody has begun. */
export function loadCard(load: LoadView, tick: number): [string, string, boolean] | null {
  switch (load.phase) {
    case 'waiting':
      return null;
    case 'working':
      return [load.doing.toUpperCase(), `${secondsTo(load, tick)} s to go`, false];
    case 'stopped': {
      const why = load.by === 'silent' ? 'Silent Running stops a load' : 'its drive is off';
      return ['STOPPED', `${why}, ${load.leftS} s left`, true];
    }
    case 'away':
      return [
        'PAUSED',
        `${load.leftS} s left${load.at === undefined ? '' : ` at ${placed(load.at)}`}`,
        false,
      ];
    case 'aboard':
      return [
        load.done.toUpperCase(),
        load.to === undefined ? '' : `for ${placed(load.to)}`,
        false,
      ];
  }
}

/** Where one of a row's several loads stands, as a clause of the row's sentence. */
function clause(load: LoadView): string {
  const name = nameOf(load);
  switch (load.phase) {
    case 'waiting':
      return `${name} not begun`;
    case 'working':
      return `${name} until ${stamp(load.endsAtTick ?? 0)}`;
    case 'stopped':
      return load.by === 'silent'
        ? `${name} stopped by Silent Running`
        : `${name} stopped with its drive off`;
    case 'away':
      return `${name} ${load.leftS} s short`;
    case 'aboard':
      return `${name} ${load.done.toLowerCase()}`;
  }
}

/**
 * The row's plain line while any of its loads is under way; undefined leaves the row its own.
 * Stamps and no countdown: the panel is a live region, and a figure that moved would be read out
 * every second.
 */
export function loadsGloss(
  { id }: Pick<ObjectiveView, 'id'>,
  loads: readonly LoadView[] | undefined
): string | undefined {
  const own = (loads ?? []).filter(({ objectiveId }) => objectiveId === id);
  const [first] = own;
  if (first === undefined || own.every(({ phase }) => phase === 'waiting')) return undefined;
  const { at, to, doing, done } = first;
  if (own.length > 1) {
    if (own.every(({ phase }) => phase === 'aboard')) {
      return `All ${own.length} ${done.toLowerCase()}: bring them to ${placed(to ?? 'the ring')}.`;
    }
    const where = at === undefined ? '' : ` at ${placed(at)}`;
    return `${doing}${where}: ${own.map(clause).join(', ')}.`;
  }
  const name = nameOf(first);
  switch (first.phase) {
    case 'waiting':
      return undefined;
    case 'working':
      return `${name} \u2014 ${doing.toLowerCase()}: keep it inside ${ringAt(at)}.`;
    case 'stopped':
      return `${name} has stopped with ${first.leftS} s left: the work needs drive on and Silent Running off.`;
    case 'away':
      return `${name} left with ${first.leftS} s to go: bring it back inside ${ringAt(at)}.`;
    case 'aboard':
      return `${name} \u2014 ${done.toLowerCase()}: take it to ${placed(to ?? 'the ring')}.`;
  }
}

/** The hint's first clauses for hulls in hand with a load to speak of, or null for none. */
export function loadHint(
  crew: readonly OwnUnit[],
  loads: readonly LoadView[],
  tick: number
): string | null {
  const own = crew.flatMap((unit) => foremostLoad(unit, loads) ?? []);
  const [first] = own;
  if (first === undefined) return null;
  const who = (some: readonly LoadView[]): string =>
    some.length === 1 ? nameOf(some[0]!) : `${some.length} hulls`;
  const stopped = own.filter(({ phase }) => phase === 'stopped');
  if (stopped.length > 0) {
    return `${who(stopped)} stopped  \u00b7  A load needs drive on and Silent Running off`;
  }
  const still = (phase: LoadView['phase']): number =>
    own.filter((load) => load.phase === phase).length;
  const [working, aboard] = [still('working'), still('aboard')];
  if (working === own.length) {
    const left = Math.max(...own.map((load) => secondsTo(load, tick)));
    return `${who(own)}  \u00b7  ${first.doing}, ${left} s to go  \u00b7  Stay inside ${ringAt(first.at)}`;
  }
  if (aboard === own.length) {
    return `${who(own)}  \u00b7  ${first.done}  \u00b7  RMB inside ${ringAt(first.to)}`;
  }
  if (working + aboard === 0) {
    return `${who(own)}  \u00b7  RMB inside ${ringAt(first.at)} to begin`;
  }
  const counts = [
    working > 0 && `${working} at work`,
    aboard > 0 && `${aboard} done`,
    own.length > working + aboard && `${own.length - working - aboard} to begin`,
  ];
  return `${who(own)}  \u00b7  ${counts.filter(Boolean).join('  \u00b7  ')}`;
}
