/**
 * Why a structure may not stand where the pointer is, in the hint bar's words (docs/ui-ux.md §7,
 * #2657). The rule is shared (`siteRefusal`), so the shell never refuses what the server would take.
 *
 * Two things can still keep one off a place with nothing said. A field is refused by the server
 * alone, since no client hears when one is mined out. And somebody else's structure is, since
 * the word for it would be a fix nobody earned.
 */

import { Biome, type SiteRefusal } from '@echoes/shared';

/** The one structure that stands on one ground alone is the Vent Tap (docs/economy.md §2). */
const GROUND_WORD: Partial<Record<Biome, string>> = { [Biome.ThermalVein]: 'a Thermal Vein' };

const metres = (m: number): string => `${m.toLocaleString('en-US')} m`;

/** The reason alone, for a prompt that has named the structure already. A mission's own, verbatim. */
export function siteReason(refusal: SiteRefusal): string {
  switch (refusal.why) {
    case 'order':
      return refusal.reason;
    case 'unattended':
      return `no hull of yours within ${metres(refusal.withinM)}: send one beside the place first`;
    case 'edge':
      return 'too near the edge of the chart';
    case 'ground':
      return `a structure stands at ${metres(refusal.depthM)}, and this water does not`;
    case 'biome':
      return `it stands on ${GROUND_WORD[refusal.needs] ?? 'other ground'} alone`;
    case 'reach':
      return `more than ${metres(refusal.withinM)} from the nearest structure of yours`;
    case 'crowded':
      return 'too close to another structure of yours';
    case 'field':
      return 'too close to a field';
  }
}
