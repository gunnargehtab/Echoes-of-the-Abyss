/**
 * The places a mission wants a tone held at, each by one hull of the player's — docs/ui-ux.md
 * §10.5 (#2581): which are whose, and why a hull that has come to one is holding nothing.
 *
 * The rule is the server's (`soundingHolds` and `holdingSounding`), asked here of what the
 * snapshot already carries: the player's own hull, and a place ringed for it on their chart.
 *
 * Most are tones. Where the mission has its own word for the work, *sowing*, the card, the hint and
 * the meter say that one (`doing`, #2600).
 */
import {
  DIRECTIONAL_SIGNATURE,
  directionalFactor,
  statsFor,
  type MissionMarker,
  type OwnUnit,
} from '@echoes/shared';

/** What stops the tone: the water between them, a posture, or the way the hull lies. */
type Stop = 'over' | 'under' | 'silent' | 'drive' | 'bow';

const placesOf = (unit: OwnUnit, marks: readonly MissionMarker[]): MissionMarker[] =>
  marks.filter((mark) => mark.taker?.unitId === unit.id);

const apartM = (unit: { x: number; y: number }, mark: MissionMarker): number =>
  Math.hypot(mark.x - unit.x, mark.y - unit.y);

/** The place a click there sends this hull to hold its tone at (§10.5), or undefined for a move. */
export const toneRingAt = (
  unit: OwnUnit,
  marks: readonly MissionMarker[],
  click: { x: number; y: number }
): MissionMarker | undefined =>
  placesOf(unit, marks)
    .filter((mark) => apartM(click, mark) <= mark.radiusM)
    .sort((a, b) => apartM(click, a) - apartM(click, b))[0];

/**
 * Whether a click there is the order into a ring, whatever sounds beside it (§10.5): one that waits
 * for a hull in hand (#2668), or one the mission asks a hull into under guns (`into`, #2674).
 */
export const ringTakes = (
  crew: readonly OwnUnit[],
  marks: readonly MissionMarker[],
  click: { x: number; y: number }
): boolean =>
  crew.some((unit) => toneRingAt(unit, marks, click) !== undefined) ||
  marks.some((mark) => mark.into === true && apartM(click, mark) <= mark.radiusM);

/** How far over the place the hull is, less than nothing under it, where it has a depth of its own. */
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
  // The water first: a silence put away a thousand metres over the place starts nothing.
  if (Math.hypot(apartM(unit, place), overM(unit, place)) > place.radiusM) {
    return { place, stop: overM(unit, place) > 0 ? 'over' : 'under' };
  }
  if (unit.silentRunning) return { place, stop: 'silent' };
  if (unit.engineOff) return { place, stop: 'drive' };
  // What the bow has to be on is the place itself, where the ring is only where to stand (#2668).
  const { x, y } = place.taker?.faces ?? place;
  const aimed = directionalFactor(unit.heading, unit.x, unit.y, x, y);
  return aimed === DIRECTIONAL_SIGNATURE.CONE ? null : { place, stop: 'bow' };
}

/** The work under its own name, as the meter and the card print it: `TONE`, or `SOWING`. */
export const toneWord = (doing: string | undefined): string => (doing ?? 'tone').toUpperCase();

/** The same undone: `NO TONE`, `NOT SOWING`. */
const undone = (mark: MissionMarker): string =>
  mark.taker?.doing === undefined ? 'No tone' : `Not ${mark.taker.doing}`;

/** The card's state line for a hull that is at a place of its own and holding no tone there. */
export function toneCard(
  unit: OwnUnit,
  marks: readonly MissionMarker[],
  metres: (m: number) => string
): [string, string] | null {
  const at = stoppedAt(unit, marks);
  if (at === null) return null;
  const offM = metres(Math.abs(overM(unit, at.place)));
  const why: Record<Stop, string> = {
    silent: 'Silent Running stops it',
    drive: 'its drive is off',
    over: `${offM} over ${at.place.name}`,
    under: `${offM} under ${at.place.name}`,
    bow: `turn the bow to ${at.place.name}`,
  };
  return [undone(at.place).toUpperCase(), why[at.stop]];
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
    const stops = takers.flatMap((unit) => stoppedAt(unit, marks) ?? []);
    for (const posture of ['silent', 'drive'] as const) {
      const at = stops.find(({ stop }) => stop === posture);
      if (at !== undefined) return `${undone(at.place)} ${POSTURE[posture]}`;
    }
    if (takers.every((unit) => unit.sounding !== undefined)) {
      return 'Holding their tones  ·  Turning away breaks them';
    }
    return 'Each has rings of its own  ·  Select one and send it to one of them';
  }
  const [unit] = takers;
  if (unit === undefined) return null;
  const who = unit.callsign ?? statsFor(unit.kind).name;
  if (unit.sounding !== undefined) {
    const { ofS, heldS, doing = 'holding its tone' } = unit.sounding;
    return `${who} ${doing}  ·  ${Math.ceil(ofS - heldS)} s to go  ·  Turning away breaks it`;
  }
  const at = stoppedAt(unit, marks);
  if (at === null) {
    const places = placesOf(unit, marks);
    const names = places.map((mark) => mark.name);
    const list =
      names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0];
    const doing = places[0]?.taker?.doing;
    const what = doing === undefined ? 'hold its tone there' : `start ${doing}`;
    return `${who}  ·  RMB inside the ring of ${list} to ${what}`;
  }
  // One click inside the ring is the cure for all three: the server brings the hull to rest there
  // with its bow on the place (docs/ui-ux.md §10.5).
  const { name, radiusM, taker } = at.place;
  switch (at.stop) {
    case 'silent':
    case 'drive':
      return `${who} at ${name}  ·  ${undone(at.place)} ${POSTURE[at.stop]}`;
    case 'over':
      return (unit.depthOrder ?? 0) > unit.depth
        ? `${who} diving to ${name}  ·  ${taker?.doing === undefined ? 'Its tone starts' : `It starts ${taker.doing}`} within ${radiusM} m`
        : `${who} over ${name}  ·  RMB inside its ring to dive to it`;
    case 'under':
      return `${who} under ${name}  ·  RMB inside its ring to come up to it`;
    case 'bow':
      return `${who} at ${name}  ·  RMB inside its ring to turn the bow to it`;
  }
}
