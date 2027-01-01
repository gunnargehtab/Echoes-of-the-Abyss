/**
 * A sounding's geometry — docs/mission-aptitude.md §4, "taken from within 400 m
 * of a formation, bow on it, held for twenty seconds at SIG 80".
 *
 * Pure, and separate from the runtime that spends it, for `peakSigOf`'s reason:
 * the rule the mission enforces and the rule a test can state are the same one,
 * written once. The runtime adds what needs a world — whose hull, whether it is
 * running silent, and the ledger — and nothing else.
 *
 * The facing half delegates to `directionalFactor` rather than restating the
 * sector arithmetic, because docs/mission-aptitude.md §13 asks a sounding to be
 * "that shape with a bearing added" and a second cone test would be a second
 * place for §8's 45° to drift. What it does *not* borrow is `hasBow`'s faction
 * clause: that one answers "is this hull's SIG directional", which is one
 * navy's doctrine, and this one answers "is the hull pointed at the formation",
 * which is a hand on a wheel. A Consortium barge taking a sounding still has to
 * aim it.
 */

import { Biome, DIRECTIONAL_SIGNATURE, MISSION, directionalFactor } from '@echoes/shared';

import type { Terrain } from '../terrain.ts';
import type { MissionSounding } from './types.ts';

/**
 * Whether this hull, here, on this bow, is taking the sounding this instant.
 *
 * Both halves of §4's clause: inside the radius **and** with the formation in
 * the hull's own cone — the 45° either side of the bow that `DIRECTIONAL_CONE`
 * covers, so a hull inside the radius pointed away holds nothing. That case is
 * the mechanism rather than an edge of it: a sounding aimed at the survey is
 * heard from most of the map and the same sounding aimed away is heard from six
 * hundred metres, which is only a decision if pointing it the short way fails
 * to take it.
 *
 * A hull sitting exactly on the point is bow-on whatever its heading — the
 * sector arithmetic answers CONE for a zero vector — which is the right answer
 * to a degenerate question and never one an authored 400 m radius asks.
 *
 * The radius is asked in plan, and through the water where the place authors a
 * depth of its own: a survey's faces lie on a floor, and a hull 1,200 m over one
 * is not within four hundred metres of it (docs/mission-prospect.md §6, #2581).
 */
export function soundingHolds(
  sounding: MissionSounding,
  headingRad: number,
  hullX: number,
  hullY: number,
  hullDepthM: number
): boolean {
  const overM = sounding.depthM === undefined ? 0 : sounding.depthM - hullDepthM;
  if (Math.hypot(sounding.x - hullX, sounding.y - hullY, overM) > sounding.radiusM) return false;
  return (
    directionalFactor(headingRad, hullX, hullY, sounding.x, sounding.y) ===
    DIRECTIONAL_SIGNATURE.CONE
  );
}

/**
 * A leg of the way in to hold a tone. One that `dives` takes the hull down to the place, where
 * following the floor would stop at the hull's rating (docs/mission-deep-furrow.md §4, #2600).
 */
export interface ToneLeg {
  x: number;
  y: number;
  dives: boolean;
}

/**
 * The legs that bring a hull to rest in reach of a ringed place with its bow on it —
 * docs/ui-ux.md §10.5, "A right click inside such a ring is the order to hold the tone there"
 * (#2581).
 *
 * A hull lies the way it last travelled and no order turns one, so a move to the place, or past
 * it, or beside it, ends with the place anywhere but ahead. The last leg is what turns it: in from
 * `TONE_OUT_M` on the hull's own side to `TONE_SHORT_M`, straight at the middle. It is a leg of its
 * own however far off the hull starts, because a route is laid round the ground and may come in on
 * any bearing: up from a lip, one leg straight to the place left the bow off it two times in five.
 *
 * A hull that already `holds` the tone stays where it is. The same click a second time used to
 * send it out and in again, and the twenty seconds began again with it.
 */
export function toneApproach(
  place: Pick<MissionSounding, 'x' | 'y'>,
  hull: { x: number; y: number; holds: boolean }
): { x: number; y: number }[] {
  if (hull.holds) return [{ x: hull.x, y: hull.y }];
  const bearing = Math.atan2(hull.y - place.y, hull.x - place.x);
  return [MISSION.TONE_OUT_M, MISSION.TONE_SHORT_M].map((m) => ({
    x: place.x + Math.cos(bearing) * m,
    y: place.y + Math.sin(bearing) * m,
  }));
}

/**
 * One Echo interval of the hold, and the one decision this mechanism makes that
 * `MissionLift` does not: **a broken hold resets.**
 *
 * The lift's ledger is monotone because a cut is work done to rock and leaving
 * does not undo it (`applyLifts`). A sounding is not work done to rock. §4 says
 * it is *held* for twenty seconds, and a held tone assembled out of four broken
 * five-second fragments would teach the opposite of the lesson the mission is
 * built to teach — that the twenty seconds are twenty seconds of standing in
 * somebody's cone, and that what is behind the formation is in that cone for
 * all of them. Pausing instead of resetting would let a player spend the whole
 * exposure in slices small enough that the survey never files a tier, which is
 * exactly the trade §5's tolerance exists to price.
 */
export function accrueSounding(held: number, holding: boolean, intervalTicks: number): number {
  return holding ? held + intervalTicks : 0;
}

/**
 * Whether what is sounded answers once the hold is finished — docs/audio-direction.md §4,
 * "Only crystal answers".
 *
 * Read off the ground and not authored, because it is the ground that replies: a tuning's
 * formations and a survey's faces are crystal, and a grave on a trench floor, a furrow and
 * the Mouth are not.
 */
export function soundingAnswers(terrain: Terrain, sounding: MissionSounding): boolean {
  return terrain.biomeAt(sounding.x, sounding.y) === Biome.ResonanceField;
}
