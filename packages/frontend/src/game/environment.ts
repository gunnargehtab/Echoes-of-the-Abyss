/**
 * The environment prop registry and its deterministic scatter —
 * docs/graphics-standards.md "The environment branch", docs/art-direction.md
 * "Environmental Shapes".
 *
 * Pure data, like perspectiveTerrain.ts: no three.js in here, so placement is
 * testable under node and the scene layer (environmentLayer.ts) stays a dumb
 * consumer. A prop is dressing for what a cell already declares — a kelp
 * cluster stands only in kelp, a crag only on rock — so placement reads the
 * published terrain grid and nothing else.
 *
 * The hard boundaries, restated because props are the most tempting place to
 * break them:
 *
 * - **Render-only.** The simulation never reads where a prop stands. A prop
 *   never blocks, hides, or reveals anything; the cell grid stays what the
 *   game plays on.
 * - **Deterministic, per cell.** Placement is a pure hash of one cell's own
 *   published values — never `seabedSeed()`, which mixes every floor on the
 *   map and would shuffle every prop map-wide the moment one CoralRuins span
 *   collapses. With the per-cell hash, a ground delta moves only the props
 *   standing on (or beside) the changed cells, identically on every client —
 *   the same argument `ventEmbers` already makes.
 * - **Budgeted by construction.** `placeProps` stops at the instance and
 *   triangle reservations (graphics-standards gate 6) rather than trusting a
 *   review to notice, so no future map or density tune can exceed them.
 */

import {
  Biome,
  DEPTH_VISUAL_M_PER_M,
  ECONOMY,
  GARDEN_MAPS,
  landmarkState,
  PLACED_GROUND,
  paintGround,
  ResourceKind,
} from '@echoes/shared';
import type { LandmarkState, PublicLandmark, ResourceNodeInfo } from '@echoes/shared';
import { authoredFloorAtM } from './authoredFloor.ts';
import { leavings } from './leavings.ts';
import type { WorldLook } from './tutorialLook.ts';
import { wallReefs } from './wallReef.ts';

/**
 * The published grid, as placement reads it — the shape of the client's
 * `TerrainPayload` restated here so this module depends on nothing but
 * shared: the backend's environmentBudget test imports it beside the maps.
 */
export interface TerrainGrid {
  cols: number;
  rows: number;
  cellM: number;
  biomes: readonly number[];
  floor: readonly number[];
  ceiling: readonly number[];
}

export interface PropSpec {
  /** `env-<biome-word>-<thing>` — resolves `<slug>.glb` in the models dir. */
  slug: string;
  /** Canonical scale: the model's larger footprint axis is held to this,
   * exactly as hulls are held to HULL_LENGTH_M (`--footprint-m` at intake).
   * One measure, everywhere: three's loose `Box3.setFromObject` over the
   * parts as the file delivers them — each part's own box through its
   * transform — the larger of X and Z. Intake (page.html), the prop
   * scripts (seabed.mjs `stand`), the renders and the runtime
   * (environmentModels.ts `propFootprint`) all take it. A leaning part's
   * box overhangs its vertices, so the vertex extent is smaller: 9.77 m on
   * the boulder's 12 (#876). */
  footprintM: number;
  /** Triangles one instance costs — the count hull-intake reported for the
   * committed model, spent against the gate-6 reservation below. A heavier
   * replacement export must raise this row, and the backend's budget test
   * says whether the maps can afford it. */
  triBudget: number;
  /** Expected instances per eligible cell. Fractions are resolved by hash, so
   * 0.4 means roughly two cells in five carry one. */
  density: number;
  /** Where the prop stands: open water cells of these biomes, or rock. */
  stands: 'rock' | readonly Biome[];
  /** For open-ground props: whether a rock neighbour is required (crags at a
   * mesa base), forbidden (kelp keeps clear of walls), or irrelevant. */
  nearRock: 'require' | 'exclude' | 'any';
  /** Max authored-floor step to any open 4-neighbour, metres — tall props
   * avoid ground that is visibly mid-cliff. Infinity for don't-care. */
  maxSlopeM: number;
  /** Tall props skip roofed cells: kelp standing where the mesh cannot show
   * a roof would fight the route-line language. */
  excludeRoofed: boolean;
  /** Uniform scale jitter range; yaw is always randomised. */
  scaleJitter: readonly [number, number];
  /** The licensed world-light family (docs/style-neon-noir.md "World light").
   * 'none' means intake fails the model if it carries any emissive. 'civic'
   * is the arch study's licence (asset-prompts-3d.md Block 4b) and is
   * admitted for its one landmark, `env-ruin-transit-arch`, alone: intake
   * refuses the flag on any other slug, and no scattered row below takes it. */
  worldLight: 'none' | 'vent' | 'flora' | 'crystal' | 'ore' | 'civic';
  /** Current sway, metres of lateral displacement at the prop's top (0 for
   * everything that is stone). Vertex-only: the instance matrix never moves,
   * so placement, the probe and the budget are untouched by it. */
  swayM: number;
  /**
   * SPEC — the share of its own height a seated stone stands sunk in the
   * silt (docs/art-direction.md "Silt detail and seated stones — SPEC"): never
   * more than half, so the approved silhouette still stands. Absent for
   * everything that is not loose stone on open ground. Drawn only where the
   * silt detail is (seabedDetail.ts), with the scour the bake gives it.
   */
  buryFraction?: number;
  /**
   * Lies along the ground rather than standing on it: its plan, X by Z metres,
   * which the layer tilts to the slope the drawn seabed has under it. For what
   * is long or flat enough to show air under one end (#2371). Absent for
   * everything that stands plumb.
   */
  lies?: readonly [number, number];
  /**
   * Breathes steam from its mouth: docs/environments.md §1's Thermal Vein
   * plumes, drawn by ventPlume.ts in the vent world-light family. Absent on
   * everything that is not a stack — a basalt boulder has no mouth.
   */
  plume?: true;
  /**
   * A body of the free-water crater's decorative life
   * (docs/free-water-slice.md §5). At the High graphics quality its template
   * is lit as a body (lifeLight.ts, #1837), rather than a standing prop.
   */
  life?: true;
  /**
   * Carries light of its own at High. `axis` is one point on the body's
   * axis in `life-glint`, the schooling fry's (lifeGlow.ts). `seats` is the
   * deep fish's: a point of the same token on each photophore seat its file
   * marks, which at Low are the stipple channel's dots and at High are not
   * (#1857). `lantern` is the drifting jelly's: its file drawn as a lit
   * membrane, with its seats and its strands' beads as points, all in
   * `jelly-lantern` (jellyLight.ts). `comb` is the comb jelly's: its file
   * drawn as a fainter membrane, with the eight comb rows it marks as the
   * light and points hung along them, all in `comb-light` (combLight.ts,
   * #1858). Every other body emits nothing there.
   */
  glint?: 'axis' | 'seats' | 'lantern' | 'comb';
  /**
   * The manta's (#1867): at High its skin is one normal a vertex and its
   * wings stroke about the file's pose (mantaWing.ts). A body in the world's
   * light as a fish is, and it carries no light.
   */
  wing?: true;
}

/**
 * The registry — the scattered and authored-slot props in docs/concept-art/models/, the
 * contract rows of docs/asset-prompts-3d.md Block 4 with the triangle count
 * intake reported for each committed model (all well inside the table's
 * per-row caps; a replacement export is held to the same cap by intake).
 *
 * Densities are the one number the docs do not pin. They are set against the
 * gate-6 reservation summed over the shipped maps (the backend's
 * environmentBudget test): a density that would make `placeProps` cut is a
 * density that dresses the north of a map and not the south, because the
 * spend order is row-major. Tall props keep off cliffs and out of roofed
 * passages; low ones stand anywhere their biome does.
 */
export const ENVIRONMENT_PROPS: readonly PropSpec[] = [
  // Thermal Veins — basalt and magma glass, the chimney ember-lit at the mouth.
  {
    slug: 'env-vent-chimney',
    footprintM: 12,
    triBudget: 434,
    density: 0.22,
    stands: [Biome.ThermalVein],
    nearRock: 'any',
    maxSlopeM: 250,
    excludeRoofed: true,
    scaleJitter: [0.8, 1.25],
    worldLight: 'vent',
    swayM: 0,
    plume: true,
  },
  {
    slug: 'env-vent-basalt',
    footprintM: 15,
    triBudget: 270,
    density: 0.3,
    stands: [Biome.ThermalVein],
    nearRock: 'any',
    maxSlopeM: Number.POSITIVE_INFINITY,
    excludeRoofed: false,
    scaleJitter: [0.7, 1.3],
    worldLight: 'none',
    swayM: 0,
    buryFraction: 0.15,
  },
  // Kelp Forest — the forty-metre columns, and living coral stone between them.
  {
    slug: 'env-kelp-cluster',
    footprintM: 18,
    triBudget: 388,
    density: 0.55,
    stands: [Biome.KelpForest],
    nearRock: 'exclude',
    maxSlopeM: 300,
    excludeRoofed: true,
    scaleJitter: [0.75, 1.25],
    worldLight: 'flora',
    swayM: 4,
  },
  {
    slug: 'env-coral-tower',
    footprintM: 15,
    triBudget: 588,
    density: 0.12,
    stands: [Biome.KelpForest],
    nearRock: 'any',
    maxSlopeM: 250,
    excludeRoofed: true,
    scaleJitter: [0.8, 1.2],
    worldLight: 'none',
    swayM: 0,
  },
  // Abyssal Trench — blackened, pressure-eroded, knife-edged.
  {
    slug: 'env-trench-spire',
    footprintM: 20,
    triBudget: 146,
    density: 0.18,
    stands: [Biome.AbyssalTrench],
    nearRock: 'any',
    maxSlopeM: 400,
    excludeRoofed: true,
    scaleJitter: [0.7, 1.3],
    worldLight: 'none',
    swayM: 0,
  },
  {
    slug: 'env-trench-slab',
    footprintM: 25,
    triBudget: 72,
    density: 0.25,
    stands: [Biome.AbyssalTrench],
    nearRock: 'any',
    maxSlopeM: Number.POSITIVE_INFINITY,
    excludeRoofed: false,
    scaleJitter: [0.7, 1.3],
    worldLight: 'none',
    swayM: 0,
    buryFraction: 0.3,
  },
  // Resonance Field — faceted crystal, and the toppled remains of instruments.
  {
    slug: 'env-resonance-crystal',
    footprintM: 12,
    triBudget: 330,
    density: 0.3,
    stands: [Biome.ResonanceField],
    nearRock: 'any',
    maxSlopeM: 300,
    excludeRoofed: true,
    scaleJitter: [0.7, 1.35],
    worldLight: 'crystal',
    swayM: 0,
  },
  {
    slug: 'env-resonance-pylon',
    footprintM: 10,
    triBudget: 484,
    density: 0.1,
    stands: [Biome.ResonanceField],
    nearRock: 'any',
    maxSlopeM: 250,
    excludeRoofed: true,
    scaleJitter: [0.85, 1.15],
    worldLight: 'none',
    swayM: 0,
  },
  // Coral Ruins — right angles and terraces under a civilisation's worth of
  // coral. The ruins ring is the largest biome on two of the three skirmish
  // maps, so these densities are the low ones.
  {
    slug: 'env-ruin-block',
    footprintM: 25,
    triBudget: 376,
    density: 0.08,
    stands: [Biome.CoralRuins],
    nearRock: 'any',
    maxSlopeM: 300,
    excludeRoofed: true,
    scaleJitter: [0.8, 1.2],
    worldLight: 'none',
    swayM: 0,
  },
  {
    slug: 'env-ruin-dome-shard',
    footprintM: 40,
    triBudget: 508,
    density: 0.03,
    stands: [Biome.CoralRuins],
    nearRock: 'any',
    maxSlopeM: 200,
    excludeRoofed: true,
    scaleJitter: [0.85, 1.15],
    worldLight: 'none',
    swayM: 0,
  },
  {
    slug: 'env-coral-growth',
    footprintM: 12,
    triBudget: 196,
    density: 0.12,
    stands: [Biome.CoralRuins, Biome.KelpForest],
    nearRock: 'any',
    maxSlopeM: Number.POSITIVE_INFINITY,
    excludeRoofed: false,
    scaleJitter: [0.7, 1.3],
    worldLight: 'flora',
    swayM: 0,
  },
  // Rock, any biome — the jagged-rock vocabulary for mesa edges.
  {
    slug: 'env-rock-crag-a',
    footprintM: 30,
    triBudget: 228,
    density: 0.25,
    stands: 'rock',
    nearRock: 'any',
    maxSlopeM: Number.POSITIVE_INFINITY,
    excludeRoofed: false,
    scaleJitter: [0.8, 1.2],
    worldLight: 'none',
    swayM: 0,
  },
  {
    slug: 'env-rock-crag-b',
    footprintM: 30,
    triBudget: 148,
    density: 0.25,
    stands: 'rock',
    nearRock: 'any',
    maxSlopeM: Number.POSITIVE_INFINITY,
    excludeRoofed: false,
    scaleJitter: [0.8, 1.2],
    worldLight: 'none',
    swayM: 0,
  },
  // Open Water — a boulder now and then, so the plain is not a void.
  {
    slug: 'env-open-boulder',
    footprintM: 12,
    triBudget: 160,
    density: 0.1,
    stands: [Biome.OpenWater],
    nearRock: 'any',
    maxSlopeM: 300,
    excludeRoofed: false,
    scaleJitter: [0.7, 1.3],
    worldLight: 'none',
    swayM: 0,
    buryFraction: 0.3,
  },
  // Resource field, any biome — the ore a nodule field is made of (#1555).
  // Stood by `scatterFields` at the fields the room publishes, never by the
  // biome scatter: `stands` names no biome and the density is zero, so the
  // row is a template and a triangle price, and a field is its only caller.
  {
    slug: 'env-nodule-bed',
    footprintM: 12,
    triBudget: 230,
    density: 0,
    stands: [],
    nearRock: 'any',
    maxSlopeM: Number.POSITIVE_INFINITY,
    excludeRoofed: false,
    scaleJitter: [0.8, 1.25],
    worldLight: 'ore',
    swayM: 0,
  },
  {
    slug: 'env-kelp-stand',
    footprintM: 120,
    triBudget: 8928,
    density: 0,
    stands: [],
    nearRock: 'any',
    maxSlopeM: 0,
    excludeRoofed: true,
    scaleJitter: [1, 1],
    worldLight: 'flora',
    swayM: 4,
  },
  ...(
    [
      ['env-rim-crab', 2, 316],
      ['env-shoal-fry', 0.5, 150],
      ['env-outer-fish', 4, 342],
      ['env-deep-fish', 2, 304],
      ['env-rim-ray', 18, 586],
      ['env-drift-jelly', 6, 594],
      ['env-rim-manta', 18, 2689],
      ['env-comb-jelly', 3.5, 674],
    ] as const
  ).map(([slug, footprintM, triBudget]): PropSpec => ({
    slug,
    footprintM,
    triBudget,
    density: 0,
    stands: [],
    nearRock: 'any',
    maxSlopeM: 0,
    excludeRoofed: true,
    scaleJitter: [1, 1],
    worldLight: 'none',
    swayM: 0,
    life: true,
    ...(slug === 'env-shoal-fry' ? { glint: 'axis' as const } : {}),
    ...(slug === 'env-deep-fish' ? { glint: 'seats' as const } : {}),
    ...(slug === 'env-drift-jelly' ? { glint: 'lantern' as const } : {}),
    ...(slug === 'env-comb-jelly' ? { glint: 'comb' as const } : {}),
    ...(slug === 'env-rim-manta' ? { wing: true as const } : {}),
  })),
  // What people left (#2371): stood by leavings.ts, a story to a quarter of the
  // chart, and never by the scatter. Last, since a spec's place in this list is
  // in the scatter's hash.
  ...(
    [
      ['env-wreck-hauler', 80, 1398, [80, 37]],
      ['env-dead-pipeline', 70, 660, [70, 17]],
      ['env-mining-rig', 36, 900, [35, 36]],
      ['env-chitin-growth', 22, 663, [22, 22]],
      ['env-crystal-shrine', 24, 470, [24, 24]],
    ] as const
  ).map(([slug, footprintM, triBudget, lies]): PropSpec => ({
    slug,
    footprintM,
    triBudget,
    density: 0,
    stands: [],
    nearRock: 'any',
    maxSlopeM: 0,
    excludeRoofed: true,
    scaleJitter: [1, 1],
    worldLight: slug === 'env-crystal-shrine' ? 'crystal' : 'none',
    swayM: 0,
    lies,
  })),
];

/** Gate-6 reservation, both halves (docs/graphics-standards.md): instancing
 * keeps draw calls flat per slug×material, so the caps that need enforcing
 * are bodies and triangles. `placeProps` spends against both and stops.
 *
 * SPEC — graphics-standards.md gate 6, re-baselined at 105 k once the Block 4
 * Claude Design batch (#321) replaced the generated props: the densities above
 * were tuned to the generator's triangle counts, the design models run heavier
 * per instance, and the batch cut eight densities to stay under the original
 * 80 k. That figure restored those densities, and the tightest shipped map
 * (Ventfront Divide) dressed at ~101 k of it. Raised to 120 k on #1555, when
 * the resource fields' ore joined the layer: seven fields on Ventfront stand
 * about 14.8 k more, and the whole layer still sits well inside the conn view's
 * 400 k on-screen budget. */
export const PROP_INSTANCE_CAP = 600;

/**
 * TUNABLE — a look's density over the registry's, per biome: docs/visual-reboot.md
 * §4. The registry's Coral Ruins rows are the low ones because the ruins ring is
 * the largest biome on two of the three skirmish maps; on Sorrowgate they left
 * the court two props and the Concourse one, so the most human ground in the
 * setting read as the barest (#1532). The look raises them, and the Commit's
 * trench kit with them, on the prologue's ground alone: no skirmish map and no
 * other mission is drawn in this look. Dressing only — a prop reads the cells
 * and never writes one — and spent inside the same reservation below.
 */
export const LOOK_DENSITY: Record<WorldLook, Partial<Record<Biome, number>>> = {
  standard: {},
  sorrowgate: { [Biome.CoralRuins]: 3, [Biome.AbyssalTrench]: 2 },
  'free-water': {},
};
export const PROP_TRI_RESERVATION = 120_000;

export interface PropPlacement {
  slug: string;
  xM: number;
  yM: number;
  yawRad: number;
  /** Uniform scale on top of the template's canonical footprint. */
  scale: number;
  /** The cell the placement belongs to — the delta-locality unit. */
  cellIndex: number;
  /**
   * The kelp bed it grows in, by its index in the beds the room publishes:
   * what lies down while that bed grips nothing (environmentLayer.ts).
   */
  bed?: number;
  /** How many plants' light it throws at High, 0 where a neighbour carries it (`GROVE_LIT`). */
  glow?: number;
  /**
   * A growth of the reef at a wall's foot (wallReef.ts), which leans with the
   * slope it stands on, or a chimney of the vents there, which stands plumb: its
   * group's size at the heart, which carries the group's light, and 0 at the rest.
   */
  reef?: number;
  /** A fixture retains its slot when public ground no longer admits it. */
  disabled?: boolean;
  /**
   * A lantern of the free-water crater's far bloom (#1859): a whole drifting
   * jelly, whose wave of light is the softer one (jellyLight.ts).
   */
  far?: boolean;
  /** Public, fixture-authored motion only; never an entity or a fauna contact. */
  motion?: {
    radiusM: number;
    /**
     * The far bloom's alone (#1859): its loop is the eddy over the bowl and no
     * circle (freeWaterDecoration.ts `eddyPlan`). `radiusNsM` is the loop's
     * north-south radius, `radiusM` then its east-west. `acrossM` is where
     * the body keeps station across the flow, outside the loop's line. `skew`
     * is how much faster than the lap's own pace the side beside the stream
     * runs, and slower the far side; `spread` how much wider the far
     * side is, and narrower the stream side. `wanderM` is how far the body
     * wanders across the flow, `wanderLaps` times a lap, from `wanderPhase`.
     */
    eddy?: {
      radiusNsM: number;
      acrossM: number;
      skew: number;
      spread: number;
      wanderM: number;
      wanderLaps: number;
      wanderPhase: number;
    };
    periodS: number;
    phase: number;
    depthM: number | null;
    depthSwingM: number;
    axisM: number;
    /** Degrees the body rolls into its turn, about its own axis; level when absent. */
    bankDeg?: number;
  };
}

/** Registry lookup for the scene layer. */
export function propSpec(slug: string): PropSpec | undefined {
  return ENVIRONMENT_PROPS.find((spec) => spec.slug === slug);
}

/**
 * FNV-1a over the given words, avalanched to [0, 1). The inputs are one
 * cell's own published values plus per-use salts — nothing map-global, which
 * is the whole delta-locality argument above.
 */
export function propHash(values: readonly number[]): number {
  let h = 0x811c9dc5;
  for (const value of values) {
    const v = value | 0;
    h ^= v & 0xff;
    h = Math.imul(h, 0x01000193);
    h ^= (v >>> 8) & 0xff;
    h = Math.imul(h, 0x01000193);
    h ^= (v >>> 16) & 0xff;
    h = Math.imul(h, 0x01000193);
    h ^= (v >>> 24) & 0xff;
    h = Math.imul(h, 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
}

/**
 * Every prop placement for a terrain, deterministic and budget-capped.
 *
 * The fields first, then row-major cells in registry-order specs — a fixed
 * spend order, so the caps cut identically on every client, and a cut, should
 * one ever come, falls on the biome scatter and never on a field (below).
 * Normal play always passes the registry.
 */
export function placeProps(
  terrain: TerrainGrid,
  specs: readonly PropSpec[] = ENVIRONMENT_PROPS,
  look: WorldLook = 'standard',
  fields: readonly ResourceNodeInfo[] = [],
  landmarks: readonly PublicLandmark[] = [],
  own: MapDressing = {}
): PropPlacement[] {
  return placeAll(terrain, specs, look, fields, landmarks, own).placements;
}

/** What a map's dressing reads beside its cells, its fields and its landmarks. */
export interface MapDressing {
  /** The kelp beds the room publishes with the map (`scatterBeds`). */
  beds?: readonly KelpBed[];
  /** Whether the view draws a world pass: the High graphics quality's own stands. */
  high?: boolean;
  /** Whether its open kelp is a garden's (`GARDEN_MAPS`), and stands in lines. */
  garden?: boolean;
  /**
   * The floor as drawn, where the view erodes the cells: a wall's reef stands
   * at its foot (wallReef.ts), and nothing loose on its face (`offScarp`).
   */
  floorM?: ((xM: number, yM: number) => number) | undefined;
}

/**
 * Every placement and every public landmark a terrain stands, through one
 * spend: the fields first, then each landmark in the state its cells give
 * (gate 1, rule 3: one instance from the reservation, after the fields and
 * before the scatter, at its row's triangles for the state drawn), then the
 * scatter, which keeps off the plan of each landmark admitted (rule 4).
 * A landmark the caps refuse is not stood — `landmarks` lists the admitted
 * ones alone — so the layer never draws past the reservation. Normal play
 * never reaches a refusal: the fields and the arch together stand about a
 * twentieth of it.
 */
export function placeAll(
  terrain: TerrainGrid,
  specs: readonly PropSpec[] = ENVIRONMENT_PROPS,
  look: WorldLook = 'standard',
  fields: readonly ResourceNodeInfo[] = [],
  landmarks: readonly PublicLandmark[] = [],
  { beds = [], high = false, garden = false, floorM }: MapDressing = {}
): { placements: PropPlacement[]; landmarks: LandmarkStand[] } {
  const placements: PropPlacement[] = [];
  const admitted: LandmarkStand[] = [];
  let trisSpent = 0;
  let instances = 0;
  const admit = (tris: number): boolean => {
    if (instances >= PROP_INSTANCE_CAP) return false;
    if (trisSpent + tris > PROP_TRI_RESERVATION) return false;
    trisSpent += tris;
    instances++;
    return true;
  };
  const spend = (placement: PropPlacement, spec: PropSpec): boolean => {
    if (!admit(spec.triBudget)) return false;
    placements.push(placement);
    return true;
  };
  for (const { placement, spec } of scatterFields(terrain, fields, specs)) {
    if (!spend(placement, spec)) return { placements, landmarks: admitted };
  }
  for (const stand of standLandmarks(terrain, landmarks)) {
    if (admit(stand.spec.triBudget[stand.state])) admitted.push(stand);
  }
  for (const { placement, spec } of scatterBeds(terrain, beds, BED_CLUSTERS, specs)) {
    if (!spend(placement, spec)) return { placements, landmarks: admitted };
  }
  // A marked bed stands its own plants and no others. They lie down when it
  // opens, so one of the forest's left upright and lit inside it would say the
  // bed still grips.
  const open = (kelp: OpenKelp) =>
    [...scatterProps(terrain, specs, look, kelp)].filter(
      ({ placement }) =>
        placement.slug !== BED_CLUSTERS.slug ||
        !beds.some(
          (bed) =>
            Math.hypot(placement.xM - bed.x, placement.yM - bed.y) <
            bed.radiusM + BED_CLUSTERS.planM[0] / 2
        )
    );
  const scattered = open(garden ? 'lines' : beds.length > 0 ? 'thinned' : 'whole');
  const returned = beds.length > 0 && !garden ? open('returned') : [];
  // What people left: the first of each story here, and the other quarters'
  // at High, below. Sorrowgate's look keeps the dressing it was accepted in.
  const stories =
    look !== 'standard'
      ? []
      : leavings(
          {
            terrain,
            fields,
            beds,
            garden,
            always: scattered,
            standing: [...scattered, ...returned],
          },
          specs
        );
  const leave = (placement: PropPlacement) => {
    const spec = specs.find((candidate) => candidate.slug === placement.slug);
    return spec !== undefined && spend(placement, spec);
  };
  if (!stories.flatMap((quarters) => quarters[0] ?? []).every(leave)) {
    return { placements, landmarks: admitted };
  }
  for (const { placement, spec } of scattered) {
    // The scatter makes room (gate 1, rule 4): nothing on open ground whose
    // footprint meets the plan of the state drawn. A prop that stands on rock
    // is not on open ground, so a crag on the wall's top keeps its place
    // (study §7, "Scatter").
    if (
      spec.stands !== 'rock' &&
      admitted.some((stand) => meetsPlan(placement, spec, stand.plan))
    ) {
      continue;
    }
    if (!spend(placement, spec)) break;
  }
  // High's own, after every slot Low stands and outside its reservation, which
  // is Low's: the frame Low draws does not move, and High's bound is a frame's
  // time (gate 6).
  if (high) {
    for (const { placement } of scatterBeds(terrain, beds, BED_STANDS, specs)) {
      placements.push(placement);
    }
    for (const { placement } of returned) placements.push(placement);
    for (const quarters of stories) placements.push(...quarters.slice(1).flat());
    if (floorM !== undefined) {
      placements.forEach((placement, i) => {
        const spec = specs.find(({ slug }) => slug === placement.slug);
        if (placement.bed !== undefined || spec === undefined) return;
        const radiusM = (spec.footprintM * placement.scale) / 2;
        placements[i] = offScarp(terrain, placement, radiusM, floorM);
      });
    }
    // Last, since a growth gives way to whatever stands where it would.
    const plans = admitted.map(({ plan }) => plan);
    placements.push(...wallReefs({ terrain, fields, standing: placements, plans, floorM }, specs));
  }
  return { placements, landmarks: admitted };
}

/** SPEC (docs/map-visuals.md §4) — the drawn slope a loose prop stands on at most, degrees. */
export const FACE_DEG = 35;
/** TUNABLE — the slope that counts as level when one is moved off a steeper, degrees. */
const LEVEL_DEG = 10;

/**
 * A prop off an eroded wall's face (#2417): stood on the nearest level of its
 * own cell, clear of the cell's edge by its own radius, so that a stone's
 * scour, which fades toward that edge, is whole (seabed.ts `stoneScourGain`).
 * The level may be the ground at the face's foot, whose biome is another
 * cell's. A cell with no level left gives the gentlest place looked at. One on
 * less than a face does not move.
 */
function offScarp(
  { cellM }: TerrainGrid,
  placement: PropPlacement,
  radiusM: number,
  floorM: (xM: number, yM: number) => number
): PropPlacement {
  // The drawn slope across a prop 24 m wide, as a tangent.
  const slope = (x: number, y: number) =>
    (Math.hypot(floorM(x + 12, y) - floorM(x - 12, y), floorM(x, y + 12) - floorM(x, y - 12)) *
      DEPTH_VISUAL_M_PER_M) /
    24;
  const tan = (degrees: number) => Math.tan((degrees * Math.PI) / 180);
  const { xM, yM } = placement;
  let least = slope(xM, yM);
  if (least < tan(FACE_DEG)) return placement;
  const [x0, y0] = [Math.floor(xM / cellM) * cellM, Math.floor(yM / cellM) * cellM];
  const clear = (at: number, from: number) => at - from >= radiusM && from + cellM - at >= radiusM;
  let best = placement;
  for (let off = 5; off < cellM; off += 5) {
    for (let turn = 0; turn < 24; turn++) {
      const x = xM + off * Math.cos((turn * Math.PI) / 12);
      const y = yM + off * Math.sin((turn * Math.PI) / 12);
      if (!clear(x, x0) || !clear(y, y0)) continue;
      const there = slope(x, y);
      if (there >= least) continue;
      [best, least] = [{ ...placement, xM: x, yM: y }, there];
      if (there < tan(LEVEL_DEG)) return best;
    }
  }
  return best;
}

// ----------------------------------------------------------- public landmarks

/**
 * A public landmark's registry row — docs/asset-prompts-3d.md Block 4b, and
 * docs/graphics-standards.md gate 1, "Public landmarks". The table of where
 * one stands is the shared `PUBLIC_LANDMARKS` (public map data); this row is
 * what it costs and what it covers, which the client alone needs.
 */
export interface LandmarkSpec {
  slug: string;
  /** Canonical scale: the model's larger horizontal axis, held as a prop's is. */
  footprintM: number;
  /** Draw calls standing: one a material (gate 6's study line). */
  calls: number;
  /**
   * Triangles standing in each state — the count hull-intake reported for
   * the committed model's state groups, spent against the prop reservation.
   * Block 4b caps either at `LANDMARK_TRI_CAP`.
   */
  triBudget: Record<LandmarkState, number>;
  /**
   * Each state's plan in model metres (X along the span, Z toward +Z), the
   * study's §6: what the scatter keeps clear of.
   */
  plan: Record<LandmarkState, { x: readonly [number, number]; z: readonly [number, number] }>;
  /**
   * Where the ruined state's wall meets the floor, model metres along +Z:
   * the study's §6 face foot, which the collapse's dust rolls out from.
   */
  faceFootZ: number;
}

/** Block 4b's row: at most 12,000 triangles a state. */
export const LANDMARK_TRI_CAP = 12_000;

/**
 * Block 4b's one row, the Sorrowgate transit arch: 570 m along X, four
 * materials, 2,630 triangles intact and 732 ruined by intake's count, its
 * plans the study's §6 (intact X ±285, Z ±80; ruined X ±285, Z +115 to +150).
 */
export const PUBLIC_LANDMARK_SPECS: readonly LandmarkSpec[] = [
  {
    slug: 'env-ruin-transit-arch',
    footprintM: 570,
    calls: 4,
    triBudget: { intact: 2630, ruined: 732 },
    plan: {
      intact: { x: [-285, 285], z: [-80, 80] },
      ruined: { x: [-285, 285], z: [115, 150] },
    },
    faceFootZ: 125,
  },
];

export function landmarkSpec(slug: string): LandmarkSpec | undefined {
  return PUBLIC_LANDMARK_SPECS.find((spec) => spec.slug === slug);
}

/** A landmark as a terrain stands it: which state, and the plan it covers in map metres. */
export interface LandmarkStand {
  landmark: PublicLandmark;
  spec: LandmarkSpec;
  state: LandmarkState;
  /** The drawn state's plan on the map, metres: `x0..x1` east, `y0..y1` south. */
  plan: { x0: number; x1: number; y0: number; y1: number };
}

/**
 * Every landmark a terrain stands, in the state its own cells give it (gate 1,
 * rule 1): a pure function of the published grid and the shared table, so
 * every client and every layer stands the same thing, and a grid that already
 * holds the collapse stands the ruin from its first frame. A landmark with no
 * registry row stands nothing.
 *
 * The plan is the model's plan turned by the anchor's yaw and boxed: exact at
 * yaw 0, which is the one landmark there is, and the box of the turned
 * rectangle otherwise, so the scatter keeps clear of all of it.
 */
export function standLandmarks(
  terrain: TerrainGrid,
  landmarks: readonly PublicLandmark[],
  specs: readonly LandmarkSpec[] = PUBLIC_LANDMARK_SPECS
): LandmarkStand[] {
  const stands: LandmarkStand[] = [];
  for (const landmark of landmarks) {
    const spec = specs.find((candidate) => candidate.slug === landmark.slug);
    if (spec === undefined) continue;
    const state = landmarkState(landmark, terrain);
    const { x, z } = spec.plan[state];
    const cos = Math.cos(landmark.yawRad);
    const sin = Math.sin(landmark.yawRad);
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const cx of x) {
      for (const cz of z) {
        // Model +X east and +Z south turn about +Y as three.js turns them.
        const px = landmark.anchorXM + cx * cos + cz * sin;
        const py = landmark.anchorYM - cx * sin + cz * cos;
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
      }
    }
    stands.push({ landmark, spec, state, plan: { x0, x1, y0, y1 } });
  }
  return stands;
}

/** Whether a placement's footprint circle meets a plan rectangle. */
export function meetsPlan(
  placement: PropPlacement,
  spec: PropSpec,
  plan: LandmarkStand['plan']
): boolean {
  const radius = (spec.footprintM * placement.scale) / 2;
  const dx = Math.max(plan.x0 - placement.xM, 0, placement.xM - plan.x1);
  const dy = Math.max(plan.y0 - placement.yM, 0, placement.yM - plan.y1);
  return dx * dx + dy * dy < radius * radius;
}

// ------------------------------------------------------------ resource fields

/**
 * A resource field's bed on the ground (#1555) — docs/graphics-standards.md
 * "The environment branch", docs/map-visuals.md §5.
 *
 * Node positions are map data, published once per match and never updated,
 * exactly as the terrain is (`ResourceNodeInfo`), so a field can stand on the seabed the way a vent or
 * a kelp bed does, under the same rules: deterministic from what every client
 * holds, render-only, spent inside the gate-6 reservation. What is *not* map
 * data is depletion — how much a field has left is heard, never shown — and a
 * bed reads nothing the field does not publish: its position, its kind and
 * its starting stock, which also sets its radius on the chart. A field looks
 * the same full and mined out, by construction.
 */

/**
 * What a field stands. A nodule field is beds of the ore itself; the crystal
 * field stands the Resonance Field's own shard, since the field and the biome
 * are one substance and a second model would say otherwise.
 */
export const FIELD_PROP_SLUG: Record<ResourceKind, string> = {
  [ResourceKind.Nodule]: 'env-nodule-bed',
  [ResourceKind.ResonanceCrystal]: 'env-resonance-crystal',
};

/**
 * TUNABLE — what stands in one field: how many, the band of the field's
 * radius they stand in (a share of `fieldRadiusM`, so the ore keeps inside
 * the rim the chart draws) and their scale jitter. Beds enough that a field
 * reads as a patch of ore from the survey dolly rather than a boulder or two
 * (ten, up to 1.45× their 12 m, since the owner asked for more field after
 * #1563's eight at 1.25); shards few, since each is 27 m tall and the field
 * is one place on the map.
 */
export const FIELD_STAND: Record<
  ResourceKind,
  { count: number; band: readonly [number, number]; scale: readonly [number, number] }
> = {
  [ResourceKind.Nodule]: { count: 10, band: [0.1, 0.8], scale: [0.95, 1.45] },
  [ResourceKind.ResonanceCrystal]: { count: 3, band: [0.15, 0.55], scale: [0.7, 1] },
};

/**
 * A field's radius, metres, on the chart and on the ground alike: 60 m, and
 * 40 m more for every starting stock the size of a home field's. Starting
 * stock is published once with the field; nothing that happens to the field
 * afterwards moves it.
 */
export function fieldRadiusM(field: Pick<ResourceNodeInfo, 'initialAmount'>): number {
  return 60 + (field.initialAmount / ECONOMY.NODE_STARTING_AMOUNT) * 40;
}

/**
 * Every field's instances, deterministic from the field's own published
 * values — position, kind, stock — and nothing map-global, so a field
 * stands the same on every client, in every match on the map, and a ground
 * delta elsewhere never moves it. Not its id: that is the match's entity
 * number, which depends on what the server spawned before it, and a bed
 * keyed on it would rearrange from one match to the next. An instance that would land on rock or off the map is skipped: a field
 * seated in a wall is a map bug, and ore drawn inside one would be a second.
 */
export function* scatterFields(
  terrain: TerrainGrid,
  fields: readonly ResourceNodeInfo[],
  specs: readonly PropSpec[] = ENVIRONMENT_PROPS
): Generator<{ placement: PropPlacement; spec: PropSpec }> {
  const { cols, rows, cellM } = terrain;
  for (const field of fields) {
    const slug = FIELD_PROP_SLUG[field.kind];
    const spec = specs.find((candidate) => candidate.slug === slug);
    if (spec === undefined) continue;
    const stand = FIELD_STAND[field.kind];
    const radius = fieldRadiusM(field);
    // The field's identity, as the hash sees it: integers, since propHash
    // reads its words as such.
    const seed = [
      Math.round(field.x),
      Math.round(field.y),
      field.kind,
      Math.round(field.initialAmount),
    ];
    for (let k = 0; k < stand.count; k++) {
      const angle = propHash([...seed, k, 0x1b873593]) * Math.PI * 2;
      const [near, far] = stand.band;
      const r = radius * (near + (far - near) * propHash([...seed, k, 0x85ebca6b]));
      const xM = field.x + Math.cos(angle) * r;
      const yM = field.y + Math.sin(angle) * r;
      const col = Math.floor(xM / cellM);
      const row = Math.floor(yM / cellM);
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      const index = row * cols + col;
      if (terrain.ceiling[index]! > terrain.floor[index]!) continue;
      const [lo, hi] = stand.scale;
      yield {
        placement: {
          slug,
          xM,
          yM,
          yawRad: propHash([...seed, k, 0x27d4eb2d]) * Math.PI * 2,
          scale: lo + (hi - lo) * propHash([...seed, k, 0x9e3779b9]),
          cellIndex: index,
        },
        spec,
      };
    }
  }
}

// ---------------------------------------------------------------- kelp beds

/**
 * A marked kelp bed, as the room publishes it with the map (#2366): an authored
 * kelp field (docs/hazards.md §4) or a garden grown into one
 * (docs/systems-flora.md §2). A bed drags a hull, hides it and pays, so it is
 * the one piece of kelp a player must be able to find, and until #2366 nothing
 * read it: Ventfront's four beds held 2 to 5 plants by luck and its two
 * gardens none, on shelves the scatter's slope rule refuses.
 *
 * Map data, like a field's position, and under its rules: named by the room and
 * not before, deterministic from what every client then holds, render-only. What a bed has *left* is not map
 * data, and nothing here reads it: the wire says only whether a bed grips
 * (docs/hazards.md §1), and the layer lays its kelp down while it does not.
 */
export interface KelpBed {
  x: number;
  y: number;
  radiusM: number;
}

/** The hazard kind a kelp bed is, on the wire and in the simulation. */
const BED_KIND = 'kelp-entanglement';

/** The beds of a map as the room publishes it, gardens among them. */
export function kelpBeds(sites: readonly (KelpBed & { kind: string })[]): KelpBed[] {
  return sites
    .filter((site) => site.kind === BED_KIND)
    .map(({ x, y, radiusM }) => ({ x, y, radiusM }));
}

/** How one kind of plant fills a bed. */
export interface BedStand {
  slug: string;
  /** One plant for so much of the bed's disc, square metres. */
  areaM2: number;
  /** The most one bed stands, however wide: a maze core is nine times a garden. */
  most: number;
  /** How near two of them may stand, centre to centre, metres. */
  apartM: number;
  /** How far from its grove's heart one stands, metres. */
  reachM: number;
  /** The plant's plan, long and across, metres: what must lie on level kelp. */
  planM: readonly [number, number];
}

/**
 * TUNABLE — the kelp of a bed. Clusters at both qualities: 14 in a 400 m bed,
 * where four held 2 to 5. Stands at High alone, the free-water crater's own
 * plant (docs/free-water-slice.md §5): 13 in the same bed, as the target frame
 * has it (docs/screenshots/issue-2366/), and the three a garden's flat top has
 * room for. A stand is 120 by 69 m and two may stand 90 m apart, so a grove's
 * canopies meet.
 */
export const BED_CLUSTERS: BedStand = {
  slug: 'env-kelp-cluster',
  areaM2: 36_000,
  most: 28,
  apartM: 45,
  reachM: 110,
  planM: [20, 20],
};
export const BED_STANDS: BedStand = {
  slug: 'env-kelp-stand',
  areaM2: 38_000,
  most: 28,
  apartM: 90,
  reachM: 135,
  planM: [120, 69],
};

/**
 * TUNABLE — a bed grows in groves with water between them, never as a carpet:
 * how far apart two groves' hearts are, and how many stands one grove holds.
 * The same hearts serve both plants, so the lit columns stand among High's
 * stands.
 */
export const BED_GROVE = { APART_M: 260, STANDS: 5 } as const;

/**
 * TUNABLE — how kelp that stands together lights the water at High: one cluster
 * in `EACH` of a bed's grove and one a cell of any other, each carrying
 * `PLANTS` clusters' light, the ones it stands for, and the rest none. A stand
 * is dark. Fourteen separate lights in 400 m flood a near frame, and a mark has
 * to read over it, so a grove has a few glowing hearts among dark plants. A
 * heart is brighter than a lone cluster because the cap on a map's sources
 * (`WORLD_LIGHT.MAX`) keeps the brightest, and a grove's glow is what finds it
 * from across the map. Every plant keeps its own lit tips.
 */
export const GROVE_LIT = { EACH: 3, PLANTS: 3 } as const;

/**
 * TUNABLE — the most the ground may change across one plant's plan, metres of
 * depth: 60 m is 13 drawn metres over a 120 m stand. The drawn ground runs
 * straight between cell centres, so a garden's flat top is the 250 m between
 * its four.
 */
export const BED_STEP_M = 60;

/**
 * Every bed's plants of one kind, a grove at a time, deterministic from the
 * bed's own published values and the cells it lies on. A plant stands whole on
 * level Kelp Forest inside the bed's ring, or it does not stand: never over a
 * shelf's edge, in rock, or under a roof.
 */
export function* scatterBeds(
  terrain: TerrainGrid,
  beds: readonly KelpBed[],
  stand: BedStand,
  specs: readonly PropSpec[] = ENVIRONMENT_PROPS
): Generator<{ placement: PropPlacement; spec: PropSpec }> {
  const spec = specs.find((candidate) => candidate.slug === stand.slug);
  if (spec === undefined) return;
  // Across every bed, since a garden's ring may lie over its neighbour's.
  const all: { x: number; y: number }[] = [];
  for (const [bed, at] of beds.entries()) {
    const seed = [Math.round(at.x), Math.round(at.y), Math.round(at.radiusM)];
    const discM2 = Math.PI * at.radiusM * at.radiusM;
    const want = Math.min(stand.most, Math.max(1, Math.round(discM2 / stand.areaM2)));
    const hearts = bedGroves(terrain, at);
    if (hearts.length === 0) continue;
    let stood = 0;
    const inGrove = hearts.map(() => 0);
    const [long, across] = stand.planM;
    for (let k = 0; stood < want && k < want * BED_TRIES; k++) {
      const heart = hearts[k % hearts.length]!;
      const salt = [...seed, long, k];
      const angle = propHash([...salt, 0x1b873593]) * Math.PI * 2;
      const r = stand.reachM * Math.sqrt(propHash([...salt, 0x85ebca6b]));
      const x = heart.x + Math.cos(angle) * r;
      const y = heart.y + Math.sin(angle) * r;
      // Down-current is east (docs/free-water-slice.md §5), so a stand leans
      // with it, up to an eighth of a turn either way; a cluster has no side.
      const turn = propHash([...salt, 0x27d4eb2d]);
      const yawRad = long === across ? turn * Math.PI * 2 : ((turn * 2 - 1) * Math.PI) / 4;
      if (Math.hypot(x - at.x, y - at.y) + long / 2 > at.radiusM) continue;
      if (all.some((o) => Math.hypot(o.x - x, o.y - y) < stand.apartM)) continue;
      if (!levelKelp(terrain, x, y, long, across, yawRad)) continue;
      const lit = stand === BED_CLUSTERS && inGrove[k % hearts.length]!++ % GROVE_LIT.EACH === 0;
      stood++;
      all.push({ x, y });
      const [lo, hi] = spec.scaleJitter;
      yield {
        placement: {
          slug: stand.slug,
          xM: x,
          yM: y,
          yawRad,
          scale: lo + (hi - lo) * propHash([...salt, 0x9e3779b9]),
          cellIndex: Math.floor(y / terrain.cellM) * terrain.cols + Math.floor(x / terrain.cellM),
          bed,
          glow: lit ? GROVE_LIT.PLANTS : 0,
        },
        spec,
      };
    }
  }
}

/** Places tried a plant wanted, before a bed is called full. */
const BED_TRIES = 40;

/** The hearts of a bed's groves: spots of level kelp, `APART_M` from each other. */
export function bedGroves(terrain: TerrainGrid, bed: KelpBed): { x: number; y: number }[] {
  const seed = [Math.round(bed.x), Math.round(bed.y), Math.round(bed.radiusM)];
  const discM2 = Math.PI * bed.radiusM * bed.radiusM;
  const stands = Math.min(BED_STANDS.most, Math.max(1, Math.round(discM2 / BED_STANDS.areaM2)));
  const want = Math.ceil(stands / BED_GROVE.STANDS);
  const hearts: { x: number; y: number }[] = [];
  const [long, across] = BED_STANDS.planM;
  for (let k = 0; hearts.length < want && k < want * BED_TRIES; k++) {
    const angle = propHash([...seed, k, 0x2545f491]) * Math.PI * 2;
    const r = (bed.radiusM - long / 2) * Math.sqrt(propHash([...seed, k, 0x9e3779b1]));
    const x = bed.x + Math.cos(angle) * r;
    const y = bed.y + Math.sin(angle) * r;
    if (hearts.some((o) => Math.hypot(o.x - x, o.y - y) < BED_GROVE.APART_M)) continue;
    if (levelKelp(terrain, x, y, long, across, 0)) hearts.push({ x, y });
  }
  return hearts;
}

/** Whether a turned plan lies whole on open, unroofed Kelp Forest with no step across it. */
function levelKelp(
  terrain: TerrainGrid,
  x: number,
  y: number,
  long: number,
  across: number,
  yawRad: number
): boolean {
  const { cols, rows, cellM } = terrain;
  const cos = Math.cos(yawRad);
  const sin = Math.sin(yawRad);
  let shallowest = Number.POSITIVE_INFINITY;
  let deepest = 0;
  for (const u of [-0.5, 0, 0.5]) {
    for (const v of [-0.5, 0, 0.5]) {
      // three's yaw turns +x toward -z, which is north on the map.
      const px = x + u * long * cos + v * across * sin;
      const py = y - u * long * sin + v * across * cos;
      const col = Math.floor(px / cellM);
      const row = Math.floor(py / cellM);
      if (col < 0 || row < 0 || col >= cols || row >= rows) return false;
      const i = row * cols + col;
      if (terrain.biomes[i] !== Biome.KelpForest || terrain.ceiling[i] !== 0) return false;
      const floor = authoredFloorAtM(terrain, px, py);
      shallowest = Math.min(shallowest, floor);
      deepest = Math.max(deepest, floor);
    }
  }
  return deepest - shallowest <= BED_STEP_M;
}

/**
 * The props a placed region's map ground stands at its baseline, in the map's
 * own metres (docs/world-map.md §7.6): the models a travel loads, and what the
 * region's baseline detail stands (#1488). The scatter reads the map's cells
 * alone, so these are the placements the session's layer stands on the room's
 * first ground, and the join and the return's swap trade like for like. What
 * the room alone names stands on the join: a map's ore, and on Marr Plateau
 * its kelp beds, for which the session thins the open kelp round them.
 */
export function mapProps(
  mapId: string,
  look: WorldLook = 'standard',
  landmarks: readonly PublicLandmark[] = []
): PropPlacement[] {
  return mapPlacements(mapId, look, landmarks).placements;
}

/**
 * `mapProps` and the landmarks it admitted, together: what a region's
 * baseline detail stands (PerspectiveView.ts `loadRegionDetail`).
 */
export function mapPlacements(
  mapId: string,
  look: WorldLook = 'standard',
  landmarks: readonly PublicLandmark[] = []
): { placements: PropPlacement[]; landmarks: LandmarkStand[] } {
  const ground = PLACED_GROUND[mapId];
  if (ground === undefined) return { placements: [], landmarks: [] };
  const cells = paintGround(ground);
  const terrain = {
    cols: cells.cols,
    rows: cells.rows,
    cellM: cells.cellM,
    biomes: Array.from(cells.biomes),
    floor: Array.from(cells.floor),
    ceiling: Array.from(cells.ceiling),
  };
  // Its kelp beds are not here, as its ore is not: where a garden pays is the
  // room's to say (packages/shared/test/world.test.ts, "the public boundary"),
  // so they stand when it names them, on the join.
  return placeAll(terrain, ENVIRONMENT_PROPS, look, [], landmarks, {
    garden: GARDEN_MAPS.has(mapId),
  });
}

// ------------------------------------------------------------------ places

/**
 * TUNABLE — where a biome's props gather (#2373). Each cell rolled its own
 * props alone and stood them anywhere in its 250 m, so the nearest prop to
 * any point was the same 200-odd metres away and no spot looked like a place:
 * a vent field was one chimney here and another over there.
 *
 * Every block of `BLOCK` by `BLOCK` cells has one heart, a corner where four
 * of its cells meet. Those four stand `GATHERED` of the block's props between
 * them, inside `REACH_M` of the corner, and the rest of its cells share what
 * is left, one here and there, so a place has bare ground round it. The same
 * number stands on average: the two shares sum to the block.
 *
 * A heart is a hash of its block's own column and row and nothing else. It
 * never reads a floor, so a collapse moves only what stood on the ground that
 * fell, as it did before (the locality guard above). `SALT` is which of the
 * many such layouts every map wears: the best of 1,260 tried at putting light
 * in each skirmish seat's opening frame, counted after the cap on a map's
 * sources, and few props under its buildings. The backend's environmentBudget
 * test holds both.
 */
export const PLACES = { BLOCK: 5, GATHERED: 0.68, REACH_M: 125, SALT: -1555323985 } as const;

/** The corner a block's place stands round: the column and row it opens, in cells. */
export function placeHeart(blockCol: number, blockRow: number): [number, number] {
  const { BLOCK, SALT } = PLACES;
  const along = (block: number, salt: number) =>
    block * BLOCK + 1 + Math.floor(propHash([blockCol, blockRow, salt]) * (BLOCK - 1));
  return [along(blockCol, SALT), along(blockRow, SALT + 1)];
}

/** A cell's part in its block's place: its share of the density, and the corner it leans to. */
function placeOf(col: number, row: number): { share: number; corner: [number, number] | null } {
  const { BLOCK, GATHERED } = PLACES;
  const corner = placeHeart(Math.floor(col / BLOCK), Math.floor(row / BLOCK));
  const [cx, cy] = corner;
  const cells = BLOCK * BLOCK;
  return col >= cx - 1 && col <= cx && row >= cy - 1 && row <= cy
    ? { share: (GATHERED * cells) / 4, corner }
    : { share: ((1 - GATHERED) * cells) / (cells - 4), corner: null };
}

/**
 * TUNABLE — the share of its density the open kelp keeps on a map with marked
 * beds: what the beds stand, the ground between them gives up, so a bed reads
 * as the kelp there and the map costs what it did (gate 6). High's bound is a
 * frame's time and its stands mark a bed, so there the open kelp has the rest
 * back, after every slot Low stands and singly: a forest between its groves,
 * which left the ground between them dark.
 */
export const OPEN_KELP_SHARE = 0.2;

/**
 * TUNABLE — the share of its density the plainest stone of two grounds keeps in
 * the standard look (#2371). What people left (leavings.ts) stands inside gate
 * 6's reservation, which the tightest map was already at, so the vein's boulders
 * pay for the rig and its pipe, and the trench's spires for the growths. Not on
 * Sorrowgate, which stands neither.
 */
export const PLAIN_SHARE: Readonly<Record<string, number>> = {
  'env-vent-basalt': 0.73,
  'env-trench-spire': 0.83,
};

/**
 * Spots tried for a kelp plant in a cell whose neighbour drops away or rises
 * past the row's `maxSlopeM`, before the cell stands without it. A cell at a
 * cliff is level up to its own edge of it, and the slope rule refused it whole:
 * 136 of the Kelp Labyrinth's 160 kelp cells once its walls stood (#2368), so
 * its kelp walls stood bare.
 */
const LEVEL_TRIES = 12;

/** The draw a lone plant of High's takes, past any a cell's own plants reach. */
const LONE_KELP = 97;

/**
 * TUNABLE — how a garden stands its kelp (#2381). The Commune's sown ground is
 * farm rows (docs/habitats.md §2), and the Furrow "a green terrace on bare
 * rock, lit from its own pigment" (docs/mission-deep-furrow.md §1). By the
 * scatter it stood two plants, since a garden is smaller than the block its
 * place is drawn in. So each of its cells stands `PLANTS` down its own middle,
 * north to south, and one cell's line runs on into the next. A plant strays
 * `STRAY_M` from its place, so a line reads as planted and not as ruled. Each
 * carries its own light, where one in three of a grove carries them all: lit
 * by thirds, the lights stood as far apart down a line as from one line to
 * the next, and a garden read as a lattice of lamps. It reads its own cell and
 * no heart, so ground a mission sows stands its kelp as it turns and moves no
 * other plant.
 */
export const GARDEN = { PLANTS: 3, STRAY_M: 9 } as const;

/**
 * What a scatter stands of the open kelp: all of it, `OPEN_KELP_SHARE` of it,
 * with nothing else the plants that share left out, or a garden's lines.
 */
export type OpenKelp = 'whole' | 'thinned' | 'returned' | 'lines';

/** Unbudgeted candidates, shared with the opt-in view-bounded material study.
 * Consumers must apply both reservations before creating instances. */
export function* scatterProps(
  terrain: TerrainGrid,
  specs: readonly PropSpec[] = ENVIRONMENT_PROPS,
  look: WorldLook = 'standard',
  openKelp: OpenKelp = 'whole'
): Generator<{ placement: PropPlacement; spec: PropSpec }> {
  const { cols, rows, cellM } = terrain;
  if (specs.length === 0) return;
  const lookDensity = LOOK_DENSITY[look];

  const isRock = (i: number) => terrain.ceiling[i]! > terrain.floor[i]!;
  const isRoofed = (i: number) => terrain.ceiling[i]! !== 0 && !isRock(i);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const index = row * cols + col;
      const rock = isRock(index);
      // Sorrowgate's look was accepted frame by frame on its own scatter
      // (docs/sorrowgate-arch-study.md), so its props stay where they stood.
      const place = look === 'standard' && !rock ? placeOf(col, row) : null;

      // Neighbour facts, computed once per cell: adjacency for nearRock, and
      // the worst open-to-open floor step for maxSlopeM.
      let hasRockNeighbour = false;
      let worstSlopeM = 0;
      for (let r = row - 1; r <= row + 1; r++) {
        for (let c = col - 1; c <= col + 1; c++) {
          if ((r === row && c === col) || r < 0 || r >= rows || c < 0 || c >= cols) continue;
          const n = r * cols + c;
          if (isRock(n)) {
            hasRockNeighbour = true;
          } else if (!rock && (r === row || c === col)) {
            worstSlopeM = Math.max(
              worstSlopeM,
              Math.abs(terrain.floor[n]! - terrain.floor[index]!)
            );
          }
        }
      }

      for (let s = 0; s < specs.length; s++) {
        const spec = specs[s]!;
        const isKelp = spec.slug === BED_CLUSTERS.slug;
        const planted = isKelp && openKelp === 'lines';
        if (spec.stands === 'rock') {
          if (!rock) continue;
        } else {
          if (rock) continue;
          if (!spec.stands.includes(terrain.biomes[index] as Biome)) continue;
          if (spec.nearRock === 'require' && !hasRockNeighbour) continue;
          if (spec.nearRock === 'exclude' && hasRockNeighbour && !planted) continue;
          // Kelp stands on the level part of a cell at a cliff, below.
          if (worstSlopeM > spec.maxSlopeM && !isKelp) continue;
        }
        if (spec.excludeRoofed && isRoofed(index)) continue;

        // The cell's identity, as the hash sees it. Includes ceiling so a
        // collapse (rock <-> water) moves this cell's props even when the
        // floor number survives it.
        const cell = [
          col,
          row,
          cols,
          rows,
          terrain.biomes[index]!,
          terrain.floor[index]!,
          terrain.ceiling[index]!,
          s,
        ];
        if (planted) {
          for (const placement of gardenLine(terrain, spec, col, row, cell)) {
            yield { placement, spec };
          }
          continue;
        }
        const density =
          spec.density *
          (lookDensity[terrain.biomes[index] as Biome] ?? 1) *
          (place === null ? 1 : place.share * (PLAIN_SHARE[spec.slug] ?? 1));
        const lot = propHash([...cell, 0x1b873593]);
        const countAt = (share: number) => {
          const whole = Math.floor(density * share);
          return whole + (lot < density * share - whole ? 1 : 0);
        };
        // What High has back stands singly, one here and there over the whole
        // biome, and in no place: a forest between its groves.
        const lone = openKelp === 'returned';
        if (lone && !isKelp) continue;
        const count = lone
          ? Number(propHash([...cell, 0x5bd1e995]) < spec.density * (1 - OPEN_KELP_SHARE))
          : countAt(isKelp && openKelp === 'thinned' ? OPEN_KELP_SHARE : 1);
        const corner = lone ? null : (place?.corner ?? null);

        for (let n = 0; n < count; n++) {
          const k = lone ? LONE_KELP : n;
          // Inside its own cell, like an ember: a prop that leaned over a
          // boundary would dress ground of a different identity.
          const margin = Math.min(0.45, spec.footprintM / 2 / cellM);
          // Over the whole cell, or in the corner its place stands round.
          const span = corner === null ? 1 - 2 * margin : PLACES.REACH_M / cellM - margin;
          const inset = (at: number, corner: number | undefined, lot: number) =>
            corner !== undefined && corner > at ? 1 - margin - span * lot : margin + span * lot;
          let fx = inset(col, corner?.[0], propHash([...cell, k, 0x85ebca6b]));
          let fy = inset(row, corner?.[1], propHash([...cell, k, 0xc2b2ae35]));
          const [lo, hi] = spec.scaleJitter;
          if (isKelp && worstSlopeM > spec.maxSlopeM) {
            const tall = spec.footprintM * hi;
            const level = () =>
              levelKelp(terrain, (col + fx) * cellM, (row + fy) * cellM, tall, tall, 0);
            for (let t = 0; t < LEVEL_TRIES && !level(); t++) {
              fx = margin + (1 - 2 * margin) * propHash([...cell, k, t, 0x2f0b4c47]);
              fy = margin + (1 - 2 * margin) * propHash([...cell, k, t, 0x6c8e9cf5]);
            }
            if (!level()) continue;
          }
          yield {
            placement: {
              slug: spec.slug,
              xM: (col + fx) * cellM,
              yM: (row + fy) * cellM,
              yawRad: propHash([...cell, k, 0x27d4eb2d]) * Math.PI * 2,
              scale: lo + (hi - lo) * propHash([...cell, k, 0x9e3779b9]),
              cellIndex: index,
              ...(isKelp && corner !== null ? { glow: k === 0 ? GROVE_LIT.PLANTS : 0 } : {}),
            },
            spec,
          };
        }
      }
    }
  }
}

/** One garden cell's plants, each where it is level: on no wall, over no step and under no roof. */
function* gardenLine(
  terrain: TerrainGrid,
  spec: PropSpec,
  col: number,
  row: number,
  cell: readonly number[]
): Generator<PropPlacement> {
  const { cols, cellM } = terrain;
  const [lo, hi] = spec.scaleJitter;
  const tall = spec.footprintM * hi;
  for (let k = 0; k < GARDEN.PLANTS; k++) {
    const lot = (salt: number) => propHash([...cell, k, salt]);
    const stray = (salt: number) => (lot(salt) * 2 - 1) * GARDEN.STRAY_M;
    const xM = (col + 0.5) * cellM + stray(0x85ebca6b);
    const yM = (row + (k + 0.5) / GARDEN.PLANTS) * cellM + stray(0xc2b2ae35);
    if (!levelKelp(terrain, xM, yM, tall, tall, 0)) continue;
    yield {
      slug: spec.slug,
      xM,
      yM,
      yawRad: lot(0x27d4eb2d) * Math.PI * 2,
      scale: lo + (hi - lo) * lot(0x9e3779b9),
      cellIndex: row * cols + col,
      glow: 1,
    };
  }
}

/** A seated stone, as the bake's scour reads it. World metres. */
export interface StoneSeat {
  xM: number;
  yM: number;
  /** Half its footprint at its own scale. */
  radiusM: number;
  /** Its own cell: the scour never leaves it. */
  cellIndex: number;
  /**
   * Which way the current runs past it, a unit vector, map x east and y
   * south: away from the map's current source (#1573), so its scour trails
   * down-current as the dunes' lee faces do.
   */
  flow: readonly [number, number];
}

/**
 * Every seated stone on the map, from the registry's own scatter, each with
 * the current from `source` (seabedDetail.ts `duneSource`) — the same
 * placements the prop layer stands, since the shipped maps dress without a
 * cut (the backend's environmentBudget test). The scatter runs over the whole
 * registry and is filtered after, because a spec's index is in its hash.
 *
 * Local like the scatter: a stone reads its own cell and the eight around it,
 * so a ground delta moves only the seats a rebake of the touched cells and
 * their ring redraws. On eroded ground, where `floorM` is the floor as drawn,
 * a stone moved off a wall's face takes its seat with it (`offScarp`).
 */
export function stoneSeats(
  terrain: TerrainGrid,
  source: readonly [number, number],
  floorM?: MapDressing['floorM']
): StoneSeat[] {
  const seats: StoneSeat[] = [];
  for (const { placement: scattered, spec } of scatterProps(terrain)) {
    if ((spec.buryFraction ?? 0) <= 0) continue;
    const radiusM = (spec.footprintM * scattered.scale) / 2;
    const placement =
      floorM === undefined ? scattered : offScarp(terrain, scattered, radiusM, floorM);
    // The source stands off the map, so no stone sits on it.
    const fx = placement.xM - source[0];
    const fy = placement.yM - source[1];
    const length = Math.hypot(fx, fy);
    seats.push({
      xM: placement.xM,
      yM: placement.yM,
      radiusM,
      cellIndex: placement.cellIndex,
      flow: [fx / length, fy / length],
    });
  }
  return seats;
}

/**
 * How much of a prop's sway a vertex at `yM` takes, for a prop `heightM`
 * tall: zero at the holdfast, all of it at the tip, quadratic between so the
 * base stays rooted and the column bends rather than leans (kelp sway,
 * epic #308 PR-3). Pure, so the shader's weight attribute is testable here.
 */
export function swayWeight(yM: number, heightM: number): number {
  if (heightM <= 0) return 0;
  const t = Math.min(1, Math.max(0, yM / heightM));
  return t * t;
}
