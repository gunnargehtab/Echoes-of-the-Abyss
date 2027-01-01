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
    case 'aboard': {
      const where = load.there === true ? 'at' : 'for';
      const at = load.to === undefined ? '' : `${where} ${placed(load.to)}`;
      return [load.done.toUpperCase(), at, false];
    }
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

/** *Both Corvettes*, *All 3 Harvesters*, or the ones that are left, and the pronoun that follows. */
function names(loads: readonly LoadView[], all: boolean): [string, string] {
  if (loads.length === 1) return [nameOf(loads[0]!), 'it'];
  if (!all) return [loads.map(nameOf).join(' and '), 'them'];
  const [kind, other] = new Set(loads.map((load) => statsFor(load.kind).name));
  const hulls = other === undefined ? `${kind}s` : 'hulls';
  return [`${loads.length === 2 ? 'Both' : `All ${loads.length}`} ${hulls}`, 'them'];
}

/**
 * The row's plain line while any of its loads is under way; undefined leaves the row its own,
 * which is the one that says where a place is when no ring of the chart's does.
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
  if (first.alone !== true) {
    if (own.every(({ phase }) => phase === 'aboard')) {
      const out = own.filter(({ there }) => there !== true);
      if (to === undefined || out.length === 0) return undefined;
      const [who, them] = names(out, out.length === own.length);
      return `${who} ${done.toLowerCase()}: bring ${them} to ${placed(to)}.`;
    }
    if (at === undefined || own.some((load) => load.at !== at)) return undefined;
    return `${doing} at ${placed(at)}: ${own.map(clause).join(', ')}.`;
  }
  const name = nameOf(first);
  const ring = at === undefined ? undefined : `inside the ring at ${placed(at)}`;
  switch (first.phase) {
    case 'waiting':
      return undefined;
    case 'working':
      return ring && `${name} \u2014 ${doing.toLowerCase()}: keep it ${ring}.`;
    case 'stopped':
      return `${name} has stopped with ${first.leftS} s left: the work needs drive on and Silent Running off.`;
    case 'away':
      return ring && `${name} left with ${first.leftS} s to go: bring it back ${ring}.`;
    case 'aboard':
      return to === undefined || first.there === true
        ? undefined
        : `${name} \u2014 ${done.toLowerCase()}: take it to ${placed(to)}.`;
  }
}

/**
 * The hint's first clauses for hulls in hand with a load to speak of, or null for none. A ring is
 * named only where it is right for every one of them.
 */
export function loadHint(
  crew: readonly OwnUnit[],
  loads: readonly LoadView[],
  tick: number
): string | null {
  const own = crew
    .flatMap((unit) => foremostLoad(unit, loads) ?? [])
    .filter(({ there }) => there !== true);
  const [first] = own;
  if (first === undefined) return null;
  const who = (some: readonly LoadView[]): string =>
    some.length === 1 ? nameOf(some[0]!) : `${some.length} hulls`;
  const stopped = own.filter(({ phase }) => phase === 'stopped');
  if (stopped.length > 0) {
    return `${who(stopped)} stopped  \u00b7  A load needs drive on and Silent Running off`;
  }
  const phased = (phase: LoadView['phase']): LoadView[] => own.filter((l) => l.phase === phase);
  const [working, aboard, away] = [phased('working'), phased('aboard'), phased('away')];
  const ring = (place: string | undefined): string => `inside the ring at ${placed(place ?? '')}`;
  const shared = (of: 'at' | 'to'): boolean => own.every((load) => load[of] === first[of]);
  if (working.length === own.length) {
    const left = Math.max(...own.map((load) => secondsTo(load, tick)));
    const stay = first.at !== undefined && shared('at') ? `Stay ${ring(first.at)}` : 'Stay put';
    return `${who(own)}  \u00b7  ${first.doing}, ${left} s to go  \u00b7  ${stay}`;
  }
  if (aboard.length === own.length) {
    return first.to === undefined || !shared('to')
      ? null
      : `${who(own)}  \u00b7  ${first.done}  \u00b7  RMB ${ring(first.to)}`;
  }
  if (working.length + aboard.length === 0) {
    if (own.some(({ at }) => at === undefined)) return null;
    if (!shared('at')) {
      return `${who(own)}  \u00b7  Their loads are in different rings  \u00b7  Select one`;
    }
    const to = away.length === own.length ? 'to go on' : 'to begin';
    return `${who(own)}  \u00b7  RMB ${ring(first.at)} ${to}`;
  }
  const waiting = own.length - working.length - aboard.length - away.length;
  const counts = [
    working.length > 0 && `${working.length} at work`,
    aboard.length > 0 && `${aboard.length} done`,
    away.length > 0 && `${away.length} part done`,
    waiting > 0 && `${waiting} to begin`,
  ];
  return `${who(own)}  \u00b7  ${counts.filter(Boolean).join('  \u00b7  ')}`;
}
