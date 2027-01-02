/**
 * A mission's rules for what is built in it, as the shared rule asks them and the view ships them:
 * `MissionWorks` with each region written out (docs/mission-standing-wave.md §8, #2657).
 */

import type { WorksRule } from '@echoes/shared';
import type { MissionDefinition } from './types.ts';

/** Undefined where the mission has no rule a site could break. */
export function worksRuleOf({
  works,
  regions,
}: Pick<MissionDefinition, 'works' | 'regions'>): WorksRule | undefined {
  if (works?.hullRadiusM === undefined && works?.sites === undefined) return undefined;
  const { hullRadiusM, sites } = works;
  return {
    ...(hullRadiusM === undefined ? {} : { hullRadiusM }),
    ...(sites === undefined
      ? {}
      : {
          sites: {
            reason: sites.reason,
            places: sites.places.map(({ region, inTurn }) => {
              const { x, y, widthM, heightM } = regions.find(({ id }) => id === region)!;
              return { x, y, widthM, heightM, ...(inTurn === undefined ? {} : { inTurn }) };
            }),
          },
        }),
  };
}
