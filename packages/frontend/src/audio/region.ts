/**
 * Whose water it is — docs/audio-direction.md §9, "The regions".
 *
 * "A place is its sound" (docs/world-map.md), and a biome is not a place: mixed by biome
 * alone, the Holding's wall and a vent in nobody's water were one water (#2239). This says
 * which places are heard, as what, and from how far. `waterBed.ts` is what plays it.
 *
 * Read off the atlas, which is public ground and the same for everyone (docs/world-map.md
 * §7.1), so the mix says no more here than the chart does.
 */

import { RIFT_PLACES, WORLD_REGIONS, localToAtlas, type PlanPoint } from '@echoes/shared';

/** How much of each a listener has round them, 0-1. */
export interface RegionMix {
  /** The West Wall's hum: vents, pumps and freight, a city's worth of them and none by itself. */
  works: number;
  /** A settlement that keeps its quiet, heard as the water standing back. */
  hush: number;
  /** Standing walls between the ear and the sea. */
  shadow: number;
  /** What the Mouth does to a sound. It is described here and not explained. */
  returned: number;
}

export const NOBODYS: Readonly<RegionMix> = { works: 0, hush: 0, shadow: 0, returned: 0 };

interface PlaceSound {
  as: keyof RegionMix;
  /** `RIFT_PLACES` ids. */
  places: readonly string[];
  /** How much of it there is at the place itself, 0-1. */
  level: number;
  /** Metres from a place to where it starts to fall away, and to where it is gone. */
  fullM: number;
  goneM: number;
}

/** docs/world-map.md §3's *Sound* lines. The words are SPEC, the metres TUNABLE. */
export const PLACE_SOUNDS: readonly PlaceSound[] = [
  // "The loudest region in the setting, permanently. The wall hums." It is "heard four minutes
  // before it is reached" (docs/habitats.md §8), which is seven kilometres to the slowest hull
  // there is. Not Sector Kell, which is sealed, nor Halvard: "Sound: none."
  {
    as: 'works',
    places: [
      'holding-one',
      'the-underway',
      'sector-vayle',
      'the-underworks',
      'fivewell',
      'ninefold-vein',
    ],
    level: 1,
    fullM: 2_000,
    goneM: 7_000,
  },
  // "Maintenance. The band is heard as work that does not stop, and nobody in it is loud."
  { as: 'works', places: ['the-row'], level: 0.4, fullM: 500, goneM: 2_500 },
  // "The quietest inhabited water in the setting", and as quiet as the Directorate's with less
  // taken from it, because kelp is quiet water to begin with. The Kell Shoulder between two of
  // them is open water, and says so itself.
  {
    as: 'hush',
    places: ['marr', 'teel', 'anholt', 'kell-plateau', 'the-enclosure'],
    level: 0.7,
    fullM: 1_000,
    goneM: 2_500,
  },
  // "The quietest garden in the Rift stands in the loudest water under the plateaus."
  { as: 'hush', places: ['the-furrow'], level: 0.7, fullM: 300, goneM: 1_200 },
  // "Quieter than the water around them ... the ambient hush deepens." Heard on the way in,
  // from the axis and from the halls above it.
  {
    as: 'hush',
    places: ['the-undermarshalcy', 'sufficiency', 'attending-galleries'],
    level: 1,
    fullM: 700,
    goneM: 2_800,
  },
  // "Occluded and untrustworthy."
  { as: 'shadow', places: ['sorrowgate'], level: 1, fullM: 3_500, goneM: 5_000 },
  // "The return." From the edge of it, and more of it the nearer.
  { as: 'returned', places: ['the-lip', 'the-mouth'], level: 1, fullM: 2_500, goneM: 8_500 },
];

const placeById = new Map(RIFT_PLACES.map((place) => [place.id, place]));

/** What is heard of the places round `at`, in atlas metres. */
export function regionAt(at: PlanPoint): RegionMix {
  const mix = { ...NOBODYS };
  for (const { as, places, level, fullM, goneM } of PLACE_SOUNDS) {
    for (const id of places) {
      const place = placeById.get(id);
      if (place === undefined) continue;
      const away = Math.hypot(place.x - at.x, place.y - at.y);
      const near = Math.min(1, Math.max(0, (goneM - away) / (goneM - fullM)));
      mix[as] = Math.max(mix[as], level * near * near * (3 - 2 * near));
    }
  }
  return mix;
}

/**
 * The same for a listener on a map, in its own metres. A map the atlas does not place, which
 * every skirmish map is, is nobody's water.
 *
 * By map and not by mission, which is how it is drawn (docs/world-map.md §7.1): two missions
 * on one ground may look as they like, and they are in the same place.
 */
export function regionOnMap(mapId: string | undefined, local: PlanPoint): RegionMix {
  const placed = WORLD_REGIONS.find((region) => region.mapId === mapId);
  return placed === undefined ? { ...NOBODYS } : regionAt(localToAtlas(placed, local));
}
