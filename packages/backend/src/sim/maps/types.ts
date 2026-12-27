/**
 * The authored map format — docs/maps.md.
 *
 * Every match in this build until now has been played on `Terrain.demo()`, one
 * hand-placed grid. PF is the game's main lever — changing a biome's PF changes
 * which factions thrive there — so with one map there was exactly one PF
 * landscape, and faction balance could not meaningfully be assessed at all.
 *
 * **Authored, never generated.** `Terrain.demo()`'s own comment makes the case:
 * "an RTS simulation must be reproducible, and a seeded generator is one
 * refactor away from not being." A map here is a data literal — regions,
 * spawns, resources, hazard sites — with no procedural step anywhere in it.
 *
 * They are TypeScript modules rather than JSON files, which is a deliberate
 * reading of "data, not code": the requirement is that a map contains no
 * *logic*, and these contain none. What a typed literal buys over JSON is that
 * a mistyped biome or a spawn outside the map fails at build time rather than
 * at match start, and it costs no loader and no schema validator to get that.
 */

import type {
  AmbientBand,
  EllipseShape,
  FaunaSpecies,
  HazardKind,
  MapHeader,
  PolygonShape,
  RectShape,
  RegionGround,
  ResourceKind,
  UnitKind,
} from '@echoes/shared';

/**
 * A painted region: a rectangle, an ellipse or a polygon (`Shape` in
 * `terrain.ts` says how each is written).
 *
 * Rectangles were the whole vocabulary until #1106, on the argument that every
 * layout in docs/maps.md is corridors, plateaus, bands and quadrants. That held
 * for the layouts and failed for the map: from the survey dolly, ground drawn
 * only in rectangles reads as a checkerboard, its plateaus, trenches and vent
 * lines as authoring boxes rather than places. A shape is still data, and the
 * simulation keeps its 250 m grid: a cell belongs to the region whose shape
 * holds its centre, so an ellipse's edge steps at the cell like a rectangle's,
 * and the plateau it draws is round all the same.
 *
 * Painted in array order, so a later region overwrites an earlier one where
 * they overlap. That is what makes a trench cutting *through* a vent line
 * expressible as two lines of data rather than four.
 */
export type MapRegion = MapRect | MapEllipse | MapPolygon;

export interface MapRect extends RectShape, RegionGround {}
export interface MapEllipse extends EllipseShape, RegionGround {}
export interface MapPolygon extends PolygonShape, RegionGround {}

/**
 * What a region paints — biome, floor, ceiling, note — is `RegionGround` in
 * `@echoes/shared/ground` since #1456, where a placed map's ground is authored
 * once for both the simulation and the world renderer (docs/world-map.md §7).
 */

/**
 * Where a player starts.
 *
 * Slots take spawns in order, so a map's spawn list *is* its player count and
 * its symmetry. This replaces `Match.spawnStartingBase`'s corner arithmetic,
 * which assumed every map is a square with four usable corners — false for the
 * Rift Corridor the moment it exists.
 */
export interface MapSpawn {
  x: number;
  y: number;
  /**
   * Where the pre-built Foundry sits relative to the Bastion, in metres.
   * Authored because "toward the middle" is a different direction on a corridor
   * map than on a quadrant map.
   */
  foundryOffsetX: number;
  foundryOffsetY: number;
}

export interface MapResource {
  x: number;
  y: number;
  kind: ResourceKind;
  /** Omitted takes the default field size for the kind. */
  amount?: number;
  /**
   * Where the field lies in the column, metres. Omitted takes the kind's
   * default (`ECONOMY.NODULE_FIELD_DEPTH_M`, `CRYSTAL.FIELD_DEPTH_M`), so no
   * map moves unless it says so. A map that places its economy against the
   * layer seats it here rather than fighting the default (#1282); `maps.test.ts`
   * refuses a field below its own floor.
   */
  depthM?: number;
  note?: string;
}

/**
 * A bloom-share node — docs/systems-flora.md §2, docs/economy.md §6.
 *
 * A position, and what `Match.seedBlooms` grows on it is a **kelp bed**: a
 * full-canopy field at `BLOOM_SHARE.TEND_RADIUS_M`, which is what the node
 * has been since the flora economy folded bloom-share onto the crop. So an
 * author writes one fact and the map gets all three readings of it — the
 * garden masks, it grips, and it pays.
 *
 * Ground, not a stockpile: it carries no `kind` and no `amount`, and tending
 * it takes nothing off it. It pays the Commune the bed's own regrowth while a
 * live Pelagia hull, neither silent nor engine-off, stands inside the same
 * radius (`bloomShare.ts`), and pays nothing otherwise.
 *
 * Authored on *surface plateau* ground only — Shelf band, per the balance
 * guard-rail (docs/systems-echo.md §10): the exposure is the mechanic, and
 * `maps.test.ts` refuses a bloom over deeper water. Public map data like every
 * region and resource here, which is the spec's own point — the quietest
 * faction earns its living where everyone can see them.
 */
export interface MapBloom {
  x: number;
  y: number;
  note?: string;
}

/**
 * Hazards in docs/maps.md, as sites.
 *
 * A site is where a hazard *lives*; its phase and timers are match state and
 * belong to the simulation. Two kinds are simulated — geothermal eruptions and
 * resonance storms — and the rest are sites only, drawn and telegraphed but
 * inert until their behaviour is written. `docs/hazards.md` carries the
 * status of all eight.
 */
export type { HazardKind } from '@echoes/shared';

export interface MapHazardSite {
  x: number;
  y: number;
  radiusM: number;
  kind: HazardKind;
  /**
   * Which way a current flows, in degrees, for `cold-shock` sites.
   *
   * Measured exactly as `Math.atan2(dy, dx)` measures — 0 is +X, 90 is +Y,
   * which is south on screen — so it matches `contact.heading` and every other
   * angle in the simulation. Authored rather than derived: docs/hazards.md §8
   * makes the direction a published, learnable property of the map, and a
   * bearing computed from the site's own coordinates would be stable but
   * arbitrary, which reads as the map being random rather than dangerous.
   *
   * Ignored by every other kind. A `cold-shock` site without one does not
   * flow, which is a map bug rather than a valid still current — `maps.test.ts`
   * refuses it.
   */
  flowDeg?: number;
  /**
   * The match second one of this site's Active phases begins on, for a site
   * with a cycle — to within a tick per phase change before it, since
   * `hazardsSystem` starts each phase's clock at zero.
   *
   * For a mission whose timeline hangs a beat on an eruption (#1312): the
   * site is phased so that eruption lands on the beat, and keeps its interval
   * either side of it. Without one, `Match.seedHazards` staggers the site by
   * its position, which moves whenever a cycle constant does.
   */
  activeAtS?: number;
  note?: string;
}

/**
 * The header half — id, name, idealUse, seats, dimensions — is the shared
 * `MapHeader` from `@echoes/shared/maps`, spread into each literal so the
 * shell's catalogue and the authored map cannot drift apart. `seats` is
 * authored there and asserted against `spawns.length` in `maps.test.ts`,
 * because the spawn list is the ground truth for player count.
 */
export interface MapDefinition<Region extends MapRegion = MapRegion> extends MapHeader {
  /** The docs/maps.md section this transcribes, cited so drift is findable. */
  doc: string;
  cellM: number;
  /**
   * The seabed this map starts at, before any region carves into it. Omitted
   * keeps the flat 3,000 m every map had before floors were authorable.
   */
  floorM?: number;
  /**
   * `Region` narrows what these may be. A map drawn only in rectangles can
   * say so with `MapDefinition<MapRect>`, and the two mission maps #1139 left
   * in rectangles do — `outer-formations` and `kell-shoulder`, whose every
   * region is the base or a rectangle its missions restate (#1150, #1151). A
   * test may then read a region's corner and size without asking its shape,
   * and reshaping one is a type error until the table and its tests change
   * with it.
   */
  regions: readonly Region[];
  spawns: MapSpawn[];
  /**
   * Which of docs/systems-depth.md §2's planar limits this ground lifts.
   * `'hulls'`: separation and structure footprints read depth, so hulls pass
   * over and under each other and over a roof, and a route stays in the plane
   * at the depth its hull holds. `'routes'`: those, and a route may climb and
   * dive round ground on its own. The Kelp Labyrinth takes the first (#2370) and
   * the development crater the second (docs/free-water-slice.md §9, #1754);
   * another shipped map that wants either amends systems-depth.md first.
   */
  volumetric?: 'hulls' | 'routes';
  /** A development fixture's exact fleet instead of the normal starting base. */
  openingFleet?: readonly {
    kind: UnitKind;
    x: number;
    y: number;
    depth: number;
    heading: number;
    /** The seat this hull opens for; omitted opens it for every seat. */
    seat?: number;
  }[];
  /**
   * With `openingFleet`: each seat also opens on a pre-built Bastion at its
   * spawn, standing on the floor there rather than at the working depth, so
   * losing it is elimination as in a skirmish (docs/free-water-slice.md §9).
   */
  openingBastion?: true;
  resources: MapResource[];
  /** Bloom-share nodes — see `MapBloom`. Omitted is none, and no map is owed any. */
  blooms?: MapBloom[];
  hazards: MapHazardSite[];
  /**
   * Where this map re-homes an ambient species — docs/bestiary.md §4, "One
   * species, two waters".
   *
   * A species carries one working depth and the Tetherjelly is documented
   * with two homes; §4 settled that as one animal re-homed per map rather
   * than a second species. A map that wants the Kelp Forest population names
   * `TETHERJELLY_KELP_BAND` here and every cluster on it — seeded, placed by
   * a mission, or released from a beat — rests in that band instead of the
   * duct. Omitted is the profile's own band, which is what every map wants
   * unless its kelp is shallower than 1,100 m. Only bands §4 documents are
   * admissible (`ambientBandsFor`), and `maps.test.ts` refuses any other.
   */
  ambientBands?: Partial<Record<FaunaSpecies, AmbientBand>>;
}
