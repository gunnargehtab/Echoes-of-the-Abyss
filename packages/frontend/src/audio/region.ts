/**
 * Whose water it is — docs/audio-direction.md §9, "The regions".
 *
 * "A place is its sound" (docs/world-map.md), and a biome is not a place: mixed by biome
 * alone, the Holding's wall and a vent in nobody's water were one water (#2239). This says
 * which places are heard, as what, and from how far. `waterBed.ts` is what plays it.
 *
 * Read off the atlas and the ground, which are public and the same for everyone
 * (docs/world-map.md §7.1), so the mix says no more here than the chart does.
 */

import {
  Biome,
  PLACED_GROUND,
  RIFT_PLACES,
  WORLD_REGIONS,
  localToAtlas,
  shapeContains,
  type PlanPoint,
} from '@echoes/shared';

/** How much of each a listener has round them, 0-1. */
export interface RegionMix {
  /** The West Wall's hum: a city's worth of pumps, and none by itself. */
  works: number;
  /** A settlement that keeps its quiet, heard as the water standing back. */
  hush: number;
  /** Standing walls between the ear and the sea. */
  shadow: number;
  /** What the Mouth does to the water near it. It is described here and not explained. */
  indraught: number;
}

export const NOBODYS: Readonly<RegionMix> = { works: 0, hush: 0, shadow: 0, indraught: 0 };

/** A map's ground, as much of it as is asked for here. */
interface Ground {
  cols: number;
  rows: number;
  cellM: number;
  biomes: ArrayLike<number>;
}

interface PlaceSound {
  as: keyof RegionMix;
  /** `RIFT_PLACES` ids. */
  places: readonly string[];
  /** The ground it is over, where it is the ground that makes it and the place says whose. */
  over?: Biome;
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
  // there is. Neither Sector Kell, which is sealed, nor Halvard ("Sound: none") is one of them.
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
  // "Maintenance. The band is heard as work that does not stop, and nobody in it is loud." The
  // Wall's pumps, and faint: it is "the one posting in the Directorate that resembles the
  // debt-berth they despise" (docs/habitats.md §6).
  { as: 'works', places: ['the-row'], level: 0.4, fullM: 500, goneM: 2_500 },
  // "The quietest inhabited water in the setting", and "kelp absorption eats what little that
  // carries". So it is over the rows and not off them: at a terrace's edge "the bare slope
  // carries" (docs/habitats.md §2), and it is the watch there that is quiet. It has a garden
  // quiet beside the bare cleft it is in, and ground go quiet on the tick it is sown. With less
  // taken from it than from the Directorate's it comes to as quiet, for kelp is quiet water.
  {
    as: 'hush',
    places: ['marr', 'teel', 'anholt', 'kell-plateau', 'the-enclosure', 'the-furrow'],
    over: Biome.KelpForest,
    level: 0.7,
    fullM: 4_500,
    goneM: 6_000,
  },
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
  // "The return." More of it the nearer, and none so far off as the galleries' map.
  { as: 'indraught', places: ['the-lip', 'the-mouth'], level: 1, fullM: 2_500, goneM: 7_400 },
];

const placeById = new Map(RIFT_PLACES.map((place) => [place.id, place]));

/** How far off ground still counts as what the ear is over, metres: the next cell. */
const OVER_M = 250;

/** The share of the ground under and beside `at` that is `biome`, 0-1. */
function shareOver(ground: Ground, at: PlanPoint, biome: Biome): number {
  const reach = Math.max(1, Math.round(OVER_M / ground.cellM));
  const [col, row] = [Math.floor(at.x / ground.cellM), Math.floor(at.y / ground.cellM)];
  let [cells, its] = [0, 0];
  for (let r = Math.max(0, row - reach); r <= Math.min(ground.rows - 1, row + reach); r++) {
    for (let c = Math.max(0, col - reach); c <= Math.min(ground.cols - 1, col + reach); c++) {
      cells++;
      if (ground.biomes[r * ground.cols + c] === biome) its++;
    }
  }
  return cells === 0 ? 0 : its / cells;
}

/**
 * What a listener on a map hears of the places round them, `at` and the ground both in the
 * map's own metres. A map the atlas does not place, which every skirmish map is, is nobody's
 * water.
 *
 * By map and not by mission, which is how it is drawn (docs/world-map.md §7.1): two missions
 * on one ground may look as they like, and they are in the same place.
 */
export function regionOnMap(mapId: string | undefined, at: PlanPoint, ground: Ground): RegionMix {
  const mix = { ...NOBODYS };
  const placed = WORLD_REGIONS.find((region) => region.mapId === mapId);
  if (placed === undefined) return mix;
  const { x, y } = localToAtlas(placed, at);
  for (const { as, places, over, level, fullM, goneM } of PLACE_SOUNDS) {
    const away = Math.min(
      ...places.map((id) => {
        const place = placeById.get(id);
        return place === undefined ? Infinity : Math.hypot(place.x - x, place.y - y);
      })
    );
    const near = Math.min(1, Math.max(0, (goneM - away) / (goneM - fullM)));
    if (near === 0) continue;
    const share = over === undefined ? 1 : shareOver(ground, at, over);
    mix[as] = Math.max(mix[as], level * share * near * near * (3 - 2 * near));
  }
  return mix;
}

/**
 * Whether `at` is in the chapter-house its map names, for the chord (`tunedBed.ts`). Undefined
 * where the map names none, and the chord goes by how far the ground rises (§9, #2466).
 *
 * The room is the one that painted the cell under `at`: the last region to hold its centre, as
 * `paintRegions` has it. So a room cut into by something else ends where the picture says it does.
 */
export function houseOnMap(mapId: string | undefined, at: PlanPoint): boolean | undefined {
  const ground = mapId === undefined ? undefined : PLACED_GROUND[mapId];
  if (ground === undefined || !ground.regions.some((region) => region.chapterHouse)) {
    return undefined;
  }
  const [x, y] = [at.x, at.y].map((m) => (Math.floor(m / ground.cellM) + 0.5) * ground.cellM);
  const painted = ground.regions.filter((region) => shapeContains(region, x!, y!)).pop();
  return painted?.chapterHouse === true;
}
