/**
 * The places a mission wants a tone held at, each by one hull of the player's — docs/ui-ux.md
 * §10.5 (#2581): which are whose, and why a hull that has come to one is holding nothing.
 *
 * The rule is the server's (`soundingHolds` and `holdingSounding`), asked here of what the
 * snapshot already carries: the player's own hull, and a place ringed for it on their chart.
 */
import {
  DIRECTIONAL_SIGNATURE,
  directionalFactor,
  statsFor,
  type MissionMarker,
  type OwnUnit,
} from '@echoes/shared';

/** What stops the tone: a posture, the water between them, or the way the hull lies. */
type Stop = 'silent' | 'drive' | 'over' | 'bow';

const placesOf = (unit: OwnUnit, marks: readonly MissionMarker[]): MissionMarker[] =>
  marks.filter((mark) => mark.taker?.unitId === unit.id);

const apartM = (unit: OwnUnit, mark: MissionMarker): number =>
  Math.hypot(mark.x - unit.x, mark.y - unit.y);

/** How far over the place the hull is, where the place has a depth of its own. */
const overM = (unit: OwnUnit, { taker }: MissionMarker): number =>
  taker?.depthM === undefined ? 0 : taker.depthM - unit.depth;

/** What stops this hull's tone at the nearest place of its own it is inside, or null. */
function stoppedAt(
  unit: OwnUnit,
  marks: readonly MissionMarker[]
): { place: MissionMarker; stop: Stop } | null {
  if (unit.sounding !== undefined) return null;
  const [place] = placesOf(unit, marks)
    .filter((mark) => apartM(unit, mark) <= mark.radiusM)
    .sort((a, b) => apartM(unit, a) - apartM(unit, b));
  if (place === undefined) return null;
  if (unit.silentRunning) return { place, stop: 'silent' };
  if (unit.engineOff) return { place, stop: 'drive' };
  if (Math.hypot(apartM(unit, place), overM(unit, place)) > place.radiusM) {
    return { place, stop: 'over' };
  }
  const aimed = directionalFactor(unit.heading, unit.x, unit.y, place.x, place.y);
  return aimed === DIRECTIONAL_SIGNATURE.CONE ? null : { place, stop: 'bow' };
}

/** The card's state line for a hull that is at a place of its own and holding no tone there. */
export function toneCard(
  unit: OwnUnit,
  marks: readonly MissionMarker[],
  metres: (m: number) => string
): [string, string] | null {
  const at = stoppedAt(unit, marks);
  if (at === null) return null;
  const why: Record<Stop, string> = {
    silent: 'Silent Running stops it',
    drive: 'its drive is off',
    over: `${metres(overM(unit, at.place))} over ${at.place.name}`,
    bow: `turn the bow to ${at.place.name}`,
  };
  return ['NO TONE', why[at.stop]];
}

/** The two postures that stop the work, and what to do about each (docs/systems-echo.md §6). */
const POSTURE = {
  silent: 'in Silent Running: switch it off',
  drive: 'with the drive off: switch it on',
} as const;

/** The hint's first clauses for hulls in hand with a tone still to hold, or null for none. */
export function toneHint(crew: readonly OwnUnit[], marks: readonly MissionMarker[]): string | null {
  const takers = crew.filter((unit) => placesOf(unit, marks).length > 0);
  if (takers.length > 1) {
    const stops = takers.map((unit) => stoppedAt(unit, marks)?.stop);
    if (stops.includes('silent')) return `No tone ${POSTURE.silent}`;
    if (stops.includes('drive')) return `No tone ${POSTURE.drive}`;
    if (takers.every((unit) => unit.sounding !== undefined)) {
      return 'Holding their tones  ·  Turning away breaks them';
    }
    return 'Each has rings of its own  ·  Send them one at a time';
  }
  const [unit] = takers;
  if (unit === undefined) return null;
  const who = unit.callsign ?? statsFor(unit.kind).name;
  if (unit.sounding !== undefined) {
    const left = Math.ceil(unit.sounding.ofS - unit.sounding.heldS);
    return `${who} holding its tone  ·  ${left} s to go  ·  Turning away breaks it`;
  }
  const at = stoppedAt(unit, marks);
  if (at === null) {
    const names = placesOf(unit, marks).map((mark) => mark.name);
    const list =
      names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0];
    return `${who}  ·  RMB the centre of ${list} to hold its tone there`;
  }
  const { name, radiusM } = at.place;
  switch (at.stop) {
    case 'silent':
    case 'drive':
      return `${who} at ${name}  ·  No tone ${POSTURE[at.stop]}`;
    case 'over':
      return (unit.depthOrder ?? 0) > unit.depth
        ? `${who} diving to ${name}  ·  Its tone starts within ${radiusM} m`
        : `${who} over ${name}  ·  RMB the ground at its centre to dive to it`;
    case 'bow':
      return `${who} at ${name}  ·  RMB its centre to turn the bow to it`;
  }
}
