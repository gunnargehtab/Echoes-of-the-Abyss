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

/** A place on the chart a hull is sent to or through. */
interface ToneRest {
  x: number;
  y: number;
}

/** How finely the way in to a place is looked for: 10 m at a time, and a side every 15 degrees. */
const TONE_STEP_M = 10;
const TONE_SIDES = 24;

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
 *
 * `clear` says whether the last leg can be run and lain at. Where it cannot, the hull goes to the
 * nearest side that has room, and farther out only where no side has any: The Second Seeding has a bed
 * in the middle of its ring and the rest of its column round it, and a Sower shoved off either lay
 * with its bow turned and sowed nothing, in 25 plays of 60 (#2622).
 */
export function toneApproach(
  place: Pick<MissionSounding, 'x' | 'y' | 'radiusM'>,
  hull: { x: number; y: number; holds: boolean },
  clear: (out: ToneRest, rest: ToneRest) => boolean = () => true
): ToneRest[] {
  if (hull.holds) return [{ x: hull.x, y: hull.y }];
  const own = Math.atan2(hull.y - place.y, hull.x - place.x);
  const legs = (shortM: number, turnRad: number): [ToneRest, ToneRest] => {
    const at = (m: number): ToneRest => ({
      x: place.x + Math.cos(own + turnRad) * m,
      y: place.y + Math.sin(own + turnRad) * m,
    });
    return [at(Math.max(MISSION.TONE_OUT_M, shortM + MISSION.TONE_SHORT_M)), at(shortM)];
  };
  for (let m: number = MISSION.TONE_SHORT_M; m < place.radiusM; m += TONE_STEP_M) {
    for (let side = 0; side <= TONE_SIDES; side++) {
      // The hull's own side first, then one step either way of it, then two.
      const steps = Math.ceil(side / 2) * (side % 2 === 0 ? 1 : -1);
      const [out, rest] = legs(m, (steps * 2 * Math.PI) / TONE_SIDES);
      if (clear(out, rest)) return [out, rest];
    }
  }
  return legs(MISSION.TONE_SHORT_M, 0);
}

/** Whether a sounding's ring is where its hull is to lie, and not the place itself. */
export const isStand = (ring: { x: number; y: number }, place: { x: number; y: number }): boolean =>
  ring.x !== place.x || ring.y !== place.y;

/** How finely room is looked for to either side of a stand. */
const STAND_STEP_M = 30;

/**
 * The legs that bring a hull to rest in a ring that is a stand, with its bow on the place it is for —
 * docs/mission-nineteen.md §6, docs/ui-ux.md §10.5 (#2668): back from the place by `STAND_BACK_M`, and
 * in again to `STAND_IN_M` nearer than the middle of the ring.
 *
 * Short legs, and always from the stand's own side of the place, whatever side the hull came from:
 * `toneApproach` would take it through the middle of what the stand is there to keep it off.
 *
 * Where its own navy lies there, beside it, as near as there is room: the bow is laid the same way, and
 * the place is still in the cone over it.
 */
export function standApproach(
  place: Pick<MissionSounding, 'x' | 'y' | 'radiusM'>,
  ring: { x: number; y: number },
  hull: { x: number; y: number; holds: boolean },
  clear: (out: ToneRest, rest: ToneRest) => boolean = () => true
): ToneRest[] {
  if (hull.holds) return [{ x: hull.x, y: hull.y }];
  const away = Math.atan2(ring.y - place.y, ring.x - place.x);
  const at = (offM: number, asideM: number): ToneRest => ({
    x: ring.x + Math.cos(away) * offM - Math.sin(away) * asideM,
    y: ring.y + Math.sin(away) * offM + Math.cos(away) * asideM,
  });
  const legs = (asideM: number): [ToneRest, ToneRest] => [
    at(MISSION.STAND_BACK_M, asideM),
    at(-MISSION.STAND_IN_M, asideM),
  ];
  const offM = Math.hypot(ring.x - place.x, ring.y - place.y) - MISSION.STAND_IN_M;
  // Three quarters of the way to the edge of the cone, and never out of reach.
  const widest = Math.min(offM * 0.75, Math.sqrt(Math.max(0, place.radiusM ** 2 - offM ** 2)));
  for (let m = 0; m <= widest; m += STAND_STEP_M) {
    for (const asideM of m === 0 ? [0] : [m, -m]) {
      const [out, rest] = legs(asideM);
      if (clear(out, rest)) return [out, rest];
    }
  }
  return legs(0);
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
