/**
 * Tuning constants for the Echo Layer and Depth systems.
 *
 * Values marked SPEC are taken directly from the design docs and should only
 * change when the docs change. Values marked TUNABLE are prototype numbers the
 * docs do not pin down; they exist so the simulation can run and are expected
 * to move during playtesting (see docs/units.md "Playtest plan").
 */

import { Biome, DepthBand, Faction, HarvestThrottle, ResourceKind } from './types.js';
import { MEAN_RENDERED_BIOMASS } from './fauna.js';
import {
  ABYSSAL_RIFT_CORRIDOR_HEADER,
  KELP_LABYRINTH_HEADER,
  VENTFRONT_DIVIDE_HEADER,
} from './maps.js';

/** TUNABLE — docs/free-water-slice.md §6. Camera only, never hull movement. */
export const FLIGHT_CAMERA = {
  SPEED_M_S: 200,
  MIN_SPEED_M_S: 50,
  MAX_SPEED_M_S: 800,
  ROTATION_DEG_S: 60,
  CLEARANCE_M: 25,
  BUTTON_STEP_S: 0.25,
} as const;

/**
 * TUNABLE — docs/free-camera.md §4, "The camera's feel" (#1775, #2370). How the
 * orbit moves between the poses the player asks for, in every match. Camera
 * only, never hull movement.
 */
export const CAMERA_FEEL = {
  /** A step (wheel, arrows, edge) closes its gap by a factor of e in this time. */
  EASE_S: 0.1,
  /** A released drag's speed falls by a factor of e in this time. */
  COAST_S: 0.3,
  /** A pointer this still before its release does not coast. */
  COAST_STILL_MS: 80,
  /** The release speed's cap, screen pixels a second. */
  COAST_MAX_PX_S: 1200,
  /** A jump (Home, a scope press, a followed hull) travels this long, rest to rest. */
  GLIDE_S: 0.6,
} as const;

/** SPEC — docs/free-water-slice.md §5, public decoration only, never gameplay fauna. */
export const FREE_WATER_LIFE = {
  SEED: 1713,
  CRAB: { radiusM: 20, periodS: 240, depthM: null, depthSwingM: 0, axisM: 0 },
  FRY: { radiusM: 20, periodS: 90, depthM: 275, depthSwingM: 20, axisM: 0.06 },
  OUTER: { radiusM: 35, periodS: 180, depthM: 850, depthSwingM: 130, axisM: 0.78 },
  /** The outer fish that cross the garden clearing, where §9's garden close reads them (#1771). */
  GARDEN_OUTER: { radiusM: 35, periodS: 180, depthM: 250, depthSwingM: 35, axisM: 0.78 },
  DEEP: { radiusM: 20, periodS: 240, depthM: 2000, depthSwingM: 80, axisM: 0.28 },
  /**
   * The ray that glides over the outside rim south-east of the fleet's start,
   * where §9's opening reads it (#1777): one loop, 60 m round over 300 s, a
   * walking pace, at 250 ± 15 m beside the hulls' 300 m. It banks `bankDeg`
   * into its turn and stands `startDeg` round its loop when the match starts,
   * measured as the loop's own phase (0 east, 90 south), so the opening's first
   * minute sees its back (#1780). Its bank lifts the high wingtip 33 m of depth
   * over its axis, which is why the swing is half the level ray's ±30 m.
   */
  RAY: {
    radiusM: 60,
    periodS: 300,
    depthM: 250,
    depthSwingM: 15,
    axisM: 0.76,
    bankDeg: 30,
    startDeg: 300,
  },
  INNER_RADIUS_SHARE: 0.4,
  /**
   * How far a schooling fish keeps from its school's own point on the shared
   * loop: along it, across it and in metres of depth (#1771). A fry school is
   * then a knot a few metres across, and an outer school a loose group.
   */
  FRY_SCHOOL: { alongM: 1.5, acrossM: 1, depthM: 4 },
  OUTER_SCHOOL: { alongM: 12, acrossM: 6, depthM: 10 },
} as const;

/**
 * TUNABLE — docs/free-water-slice.md §5, "High's own life" (#1837): the life
 * the crater stands beside `FREE_WATER_LIFE`'s, where the target's three
 * cameras read a body. Placement, and TUNABLE even where the owner has
 * accepted the look it places: the manta (#1867), the backlit mill (#1856),
 * and the lanterns, the far bloom and the comb jellies (#1939). §5 writes the
 * bands a body keeps, not its slot, and a look's own numbers are SPEC in
 * `HIGH_GRAPHICS`.
 *
 * A stream is schools sharing one loop, `SCHOOLS` of them evenly round it, so
 * a still camera beside the loop sees fish pass at any match time rather than
 * once a lap. `at` is the loop's centre in map metres, `startDeg` where its
 * first school stands when the match starts, as the loop's own phase (0 east,
 * 90 south), and `STATION` how far a fish keeps from its school's own point,
 * as `FRY_SCHOOL` is.
 */
export const FREE_WATER_HIGH_LIFE = {
  /**
   * Fry past the Close camera's eye, 233 m deep at 178 / 2,168: the loop's
   * near side crosses its sight line 50 m out, where a 0.5 m body draws
   * fifteen pixels.
   */
  FRY_STREAM: {
    at: [299, 2098],
    startDeg: 159,
    SCHOOLS: 5,
    COUNT: 96,
    MOTION: { radiusM: 90, periodS: 380, depthM: 228, depthSwingM: 6, axisM: 0.06 },
    // A ribbon 14 m long, 3 m across and 2 m deep as drawn, a body about every
    // metre: looser, and a school reads from the Close eye as scattered points.
    STATION: { alongM: 7, acrossM: 1.6, depthM: 5 },
  },
  /**
   * Outer fish among the hulls and through the water the Corvette's beam
   * crosses at rest, between its lamp at 300 m and its pool on the 600 m rim:
   * a 4 m body draws nine to twelve pixels from the Close eye and six from
   * Home's. Its swing and its station together keep every fish under the
   * Shelf's 400 m line all lap (docs/free-water-slice.md §5, "Life by depth
   * band"; #1858): a stream that crossed the line would blur what the line tells.
   */
  OUTER_STREAM: {
    at: [760, 2050],
    startDeg: 90,
    SCHOOLS: 4,
    COUNT: 12,
    MOTION: { radiusM: 75, periodS: 300, depthM: 430, depthSwingM: 11, axisM: 0.78 },
    STATION: { alongM: 14, acrossM: 6, depthM: 14 },
  },
  /**
   * Outer fish milling between the Close eye and the vent stand's light
   * (#1856): a loop 300 m out on that eye's line to the stand, short of its
   * basalt, so every body on it stands before the light and reads dark
   * against it. An outer fish carries no light of its own. Its depth swings
   * with the lap's south side low, which leans the ring across the frame.
   */
  BACKLIT_STREAM: {
    at: [462, 2069],
    startDeg: 161,
    SCHOOLS: 4,
    COUNT: 30,
    MOTION: { radiusM: 34, periodS: 150, depthM: 355, depthSwingM: 25, axisM: 0.78 },
    // A ribbon 40 m long: four fill 160 m of the loop's 214 m.
    STATION: { alongM: 20, acrossM: 3, depthM: 12 },
  },
  /**
   * The drifting bodies: `env-drift-jelly`, five of them hanging over the
   * fleet's start, 160 to 200 m deep, where the Close camera has the water
   * above the hulls' rings. No loop centre is shallower than 160 m, so a 10 m
   * swing never lifts a bell's axis into the Lid's top 150 m (§5, "Life by
   * depth band"; #1858). A slot is a loop's centre in map metres, the
   * depth its bell hangs at and where it stands when the match starts, in
   * degrees round its loop. A jelly drifts: one lap of a loop 14 m in radius
   * in 280 s, about a fifth of a fry's pace, rising and sinking 10 m as it
   * goes, its bell leaning `bankDeg` into the turn as the target's leans.
   * Its `axisM` is the bell's mid-height over the model's origin, its lowest
   * lobe's tip.
   */
  JELLIES: {
    SLOTS: [
      [305, 2041, 190, 0],
      [416, 2062, 170, 70],
      [505, 2122, 200, 140],
      [509, 1909, 160, 210],
      [678, 2025, 180, 280],
    ],
    MOTION: { radiusM: 14, periodS: 280, depthSwingM: 10, axisM: 2.76, bankDeg: 12 },
  },
  /**
   * The manta (#1867): `env-rim-manta`, one body 18 m across on one loop
   * before the Close camera's eye, over the fry's stream. The eye is outside
   * the loop and under it, and a body banked into its turn shows the outside
   * of that turn its belly, so the loop's near side is where the eye has the
   * target's view: 95 m out and 14 m of drawn height over the eye, the belly
   * turned `bankDeg` toward it. `startDeg` stands it 16 degrees short of that
   * point when the match starts, coming on.
   */
  MANTA: {
    at: [315, 2075],
    startDeg: 130,
    MOTION: { radiusM: 70, periodS: 300, depthM: 165, depthSwingM: 8, axisM: 0.79, bankDeg: 40 },
  },
  /**
   * The far bloom (#1859): a slow river of lanterns far out over the bowl,
   * where Home's eye had empty water beyond the fleet. Each is a whole
   * `env-drift-jelly`, as the five by the fleet are, by the owner's call in
   * session on 22 November 2026. The river is carried round the eddy over the bowl:
   * a loop along the bowl's north half, `RADII_M` east-west and north-south
   * about `at`, and the one loop here that is no circle. `COUNT` lanterns
   * stand along it over `SPAN_DEG` of its phase, thickest at the middle and
   * thinning to both ends, so it is a river with a head and a tail and no
   * ring. `startDeg` is where its middle stands when the match starts, as
   * the loop's own phase (0 east, 90 south): the west end, the end nearer
   * Home's eye. `STATION` is how far a lantern keeps from the river's own
   * line, across it and in depth about `depthM`, over the hulls' 300 m. A
   * lap is `MOTION.periodS`, clockwise as every loop here, 0.32 m/s on the
   * average, where a drifting jelly makes 0.31 on its own loop. A lantern
   * keeps its depth as it goes, hangs by its bell's mid-height as the five
   * do, and leans up to `bankDeg` either way, each its own.
   *
   * `EDDY` is what makes the loop an eddy and no ring turning, by the
   * owner's call the same day to think of the ocean's currents and its
   * turbulence (freeWaterDecoration.ts `eddyPlan`). The reading taken: the
   * crater's one current runs east over the garden, along the bowl's north
   * side, the water over the bowl is slower, and the shear between them turns
   * clockwise. The eddy's north side, beside the stream, runs `SKEW` faster
   * than the lap's own pace and its south side as much slower. The south side
   * is `SPREAD` wider and the stream side as much narrower. And no
   * lantern holds a fixed station: each wanders across the flow, between the
   * two of `WANDER_M` either way, between the two of `WANDER_LAPS` times a
   * lap, which is once in 10 to 25 minutes.
   */
  BLOOM: {
    at: [2150, 1930],
    RADII_M: [950, 330],
    startDeg: 180,
    SPAN_DEG: 230,
    COUNT: 120,
    // The river's top kept under the Lid's line and its floor about where it
    // was, 230 m (§5, "Life by depth band"; #1858). Its old 60 m station moved
    // whole drew 7 bells across the staged Corvette's ring from Home's eye.
    depthM: 190,
    STATION: { acrossM: 60, depthM: 40 },
    MOTION: { periodS: 13500, depthSwingM: 0, axisM: 2.76, bankDeg: 12 },
    EDDY: { SKEW: 0.3, SPREAD: 0.4, WANDER_M: [8, 20], WANDER_LAPS: [9, 22] },
  },
  /**
   * The deep bodies (#1858): `env-comb-jelly`, six of them under the Shelf's
   * 400 m line over the outside rim, where the lanterns hang over it, so the
   * light beside a hull says which side of the line it is on: by its hue,
   * and under tritanopia by its lightness (§5, "Life by depth band"). A
   * slot is a loop's centre in map metres, the depth the
   * body's axis hangs at and where it stands when the match starts, in
   * degrees round its loop, as a jelly's slot is. Each stands in the water
   * the Close camera has under the hulls' rings, left of the vent stand,
   * 222 to 548 m from that eye. A comb jelly glides: one lap of a
   * loop 16 m in radius in 420 s, three quarters of a lantern's pace, rising
   * and sinking 8 m, leaning `bankDeg` into the turn. Its swing keeps every
   * axis between 432 and 558 m: under the line all lap, and its lowest point
   * 30 m of depth over the rim's 600 m floor. No two start at one phase, so
   * no two rise and sink together, and the starts spread the six across
   * that water in the frame reduced motion holds. `axisM` is the body's
   * mid-height over the model's origin, its lowest point.
   */
  COMBS: {
    SLOTS: [
      [340, 2000, 440, 225],
      [540, 1780, 460, 180],
      [480, 1920, 440, 315],
      [440, 1960, 520, 45],
      [400, 2040, 450, 0],
      [500, 1860, 550, 135],
    ],
    MOTION: { radiusM: 16, periodS: 420, depthSwingM: 8, axisM: 2.51, bankDeg: 8 },
  },
} as const;

/**
 * TUNABLE — docs/free-water-slice.md §5, "High's own vents" (#1837): the one
 * vent stand the crater stands, on the outside rim by the fleet's start, where
 * the target's Close camera has its chimneys. Props by authored slots, each a plan position in map metres and
 * a heading in degrees: the rim's cells stay Coral Ruins at 600 m, so no
 * floor, PF or route moves. Not SPEC until the owner accepts a frame of the
 * step.
 */
export const FREE_WATER_HIGH_VENTS = {
  // Both inside one 80 m cell of the vent family's lattice, so the stand is
  // one source and not two (worldLights.ts `worldLightsOf`).
  CHIMNEYS: [
    [562, 2018, 20],
    [582, 2042, -35],
  ],
  BASALT: [
    [544, 2036, 10],
    [598, 2016, -60],
    [570, 2064, 130],
  ],
} as const;

/**
 * SPEC — docs/map-visuals.md §8, "Decorative life on a skirmish map" (#2367,
 * accepted on 26 December 2026), for what its table gives. The rest, how many
 * swim together and how they move, is TUNABLE, as `FREE_WATER_HIGH_LIFE` is.
 *
 * The crater's approved animals on the three skirmish maps. The crater's are
 * slots an author placed; these stand by one rule from what the room publishes
 * about a map: its cells, its kelp beds and its resource fields (mapLife.ts).
 * Never from who stands where.
 *
 * A row is one habitat's animals. `OVER_FLOOR_M` is how far over the seabed a
 * school's loop runs, in metres of depth; `DEPTH_M` a depth in the water
 * instead, for what hangs and does not swim. A `MOTION` and a `STATION` read as
 * `FREE_WATER_HIGH_LIFE`'s do.
 */
export const MAP_LIFE = {
  SEED: 2367,
  /**
   * The lines no body's axis crosses, metres: the Lid's, the Shelf's and the
   * Mid-Water's floors (docs/systems-depth.md §1), and the one under which
   * nothing in the bestiary lives (docs/bestiary.md §4).
   */
  LINES_M: [150, 400, 1800, 2700],
  /** The least water under a loop, metres of depth: 24 drawn metres, over a vent field's 21 of relief. */
  CLEAR_M: 110,
  /**
   * Schooling fry round a marked bed's groves, one grove in two, under the
   * Shelf's 400 m line alone. The Lampfry, whose scatter is a tell, lives over
   * that line (docs/bestiary.md §4), so a shoal seen there is always theirs.
   */
  BED_FRY: {
    SCHOOLS: 3,
    COUNT: 40,
    OVER_FLOOR_M: 120,
    MOTION: { radiusM: 75, periodS: 320, depthSwingM: 8, axisM: 0.06 },
    STATION: { alongM: 7, acrossM: 1.6, depthM: 5 },
  },
  /**
   * One ray gliding round a marked bed, in the water the hulls work: the one
   * body of a bed a player sees from past a few hundred metres.
   */
  BED_RAY: {
    OVER_FLOOR_M: 190,
    MOTION: { radiusM: 150, periodS: 420, depthSwingM: 14, axisM: 0.76, bankDeg: 18 },
  },
  BED_CRABS: { COUNT: 4, MOTION: { radiusM: 20, periodS: 240, depthSwingM: 0, axisM: 0 } },
  /** Outer fish milling round a vent field's stacks, dark against their light. */
  VENT: {
    SCHOOLS: 3,
    COUNT: 9,
    OVER_FLOOR_M: 200,
    MOTION: { radiusM: 48, periodS: 170, depthSwingM: 25, axisM: 0.78 },
    STATION: { alongM: 20, acrossM: 3, depthM: 12 },
  },
  /** A looser school of them round a ruin, and round a grove no map marks as a bed. */
  SCHOOL: {
    SCHOOLS: 2,
    COUNT: 7,
    OVER_FLOOR_M: 170,
    MOTION: { radiusM: 85, periodS: 320, depthSwingM: 11, axisM: 0.78 },
    STATION: { alongM: 14, acrossM: 6, depthM: 14 },
  },
  /** Deep fish over a trench floor, each with its six seats of light. */
  TRENCH: {
    COUNT: 10,
    OVER_FLOOR_M: 160,
    MOTION: { radiusM: 44, periodS: 240, depthSwingM: 30, axisM: 0.28 },
  },
  /**
   * Comb jellies in the dark water over a trench, a loose column of them from
   * under the Shelf's line down to the one nothing lives under: the one thing in
   * the frame that says how far the drop goes, and the lights a hull at the
   * bottom has over it. A trench is pitch black (docs/environments.md §3), and
   * where the column ended at the Mid-Water's floor a low camera in one looked
   * at nothing.
   */
  COMBS: {
    COUNT: 16,
    DEPTH_M: [430, 1750],
    /** The rest of it, in the band under that line. */
    DEEP: { COUNT: 12, DEPTH_M: [1830, 2690] },
    SPREAD_M: 120,
    MOTION: { radiusM: 16, periodS: 420, depthSwingM: 8, axisM: 2.51, bankDeg: 8 },
  },
  /** Lanterns adrift over a kelp bed and over an ore field, on the Shelf. */
  LANTERNS: {
    BED: 5,
    FIELD: 3,
    DEPTH_M: [165, 215],
    SPREAD_M: 190,
    MOTION: { radiusM: 14, periodS: 280, depthSwingM: 10, axisM: 2.76, bankDeg: 12 },
  },
  /** One manta over each ore field, grazing what the field's haze feeds. */
  MANTA: {
    DEPTH_M: 185,
    MOTION: { radiusM: 95, periodS: 330, depthSwingM: 8, axisM: 0.79, bankDeg: 32 },
  },
  /**
   * A river of lanterns over each quarter of 16 by 16 cells, where its water is
   * deepest: the crater's far bloom (`FREE_WATER_HIGH_LIFE.BLOOM`), shorter and
   * half as many, on the same kind of eddy.
   */
  RIVER: {
    BLOCK: 16,
    COUNT: 60,
    RADII_M: [560, 260],
    SPAN_DEG: 230,
    DEPTH_M: 200,
    STATION: { acrossM: 55, depthM: 35 },
    MOTION: { periodS: 9000, depthSwingM: 0, axisM: 2.76, bankDeg: 12 },
    EDDY: { SKEW: 0.3, SPREAD: 0.4, WANDER_M: [8, 20], WANDER_LAPS: [9, 22] },
  },
} as const;

/**
 * docs/free-water-slice.md §9, Opening view: how the study's orbit opens on the
 * first sight of the force. SPEC: the heading toward mark A, 34 degrees east
 * of north; 15 degrees of pitch; the focus at the hulls' 300 m exercise depth.
 * TUNABLE, chosen against the opening frame (docs/screenshots/issue-1752): the
 * focus 300 m ahead of the fleet's centroid along that heading, which puts the
 * hulls in the lower third because the orbit aims at its focus, and a 1,200 m
 * dolly, which lets all three hulls into the frame under the strip and over
 * the console. Presentation only; Home still restores north, 55 degrees and
 * the seabed.
 */
export const FREE_WATER_OPENING = {
  YAW_DEG: -34,
  PITCH_DEG: 15,
  FOCUS_DEPTH_M: 300,
  AHEAD_M: 300,
  DOLLY_M: 1200,
} as const;

/**
 * What a frame of the campaign board's chart may count (docs/graphics-standards.md
 * gate 6, "The chart's counts"). The chart is drawn unlit, in one pass, and is
 * bounded by what it draws; a match is bounded by what its frame costs,
 * `HIGH_GRAPHICS.FRAME_GPU_MS`. Presentation only; never read by the simulation.
 *
 * SPEC, both: a gate's number, so the owner's call, and the doc first.
 */
export const CHART_GRAPHICS = {
  /** SPEC — the most draw calls a frame makes, every pass summed. */
  FRAME_CALLS: 300,
  /** SPEC — the most triangles a frame draws. */
  FRAME_TRIANGLES: 400_000,
} as const;

/**
 * The lit world layer every match is drawn with (docs/art-direction.md, "Two
 * layers, two laws"; docs/graphics-standards.md gate 6, "One graphics
 * standard"). Its name is High: a player could pick it over a plainer Low until
 * 30 December 2026. Presentation only; never read by the simulation.
 *
 * SPEC, step 1's numbers: the owner accepted its look on 19 November 2026
 * (#1801), and docs/art-direction.md, "Step 1's numbers — SPEC", prints each
 * (test/highSpec.test.ts in the frontend holds the two together). Change the
 * doc first, then the constant. That is every block here but the three at
 * the foot. Those three are SPEC as well, each accepted the same day (#1814,
 * #1811, #1836) and printed by the section of that doc that owns it, under
 * the same test and the same rule. A later step's block is TUNABLE until a
 * frame of it is accepted: a look's numbers are written into `docs/` from the
 * frame, not before it (the `dev-loop` skill, "Look work").
 */
export const HIGH_GRAPHICS = {
  /**
   * SPEC — docs/graphics-standards.md gate 6, "One graphics standard": GPU
   * milliseconds over every pass of the frame, at 1920 × 1080 and pixel ratio 1
   * on the named GPU, read queued and unpaced. The probe reports it beside the
   * reading.
   */
  FRAME_GPU_MS: 8,
  /** MSAA samples of the world pass's target: the canvas's own four. */
  SAMPLES: 4,
  /** The exposure the world layer's light is tone-mapped at, before the curve. */
  EXPOSURE: 1,
  /**
   * The Lid's glow (`lid-glow`, docs/style-neon-noir.md "World light"): the
   * light the ground takes from the whole water above it, with no direction
   * and no shadow (docs/art-direction.md, limit 1). `IRRADIANCE` is what level
   * ground takes at the Lid, in the renderer's linear units; it is held where
   * the palest ground it lights is no paler than the palest ground the
   * loudness ladder weighs, so a mark, which stands bare on the lit world,
   * reads over ground the Lid alone lights as the ladder holds it
   * (test/litGround.test.ts), and where no ground it lights reaches the
   * bloom's knee, so only a source blooms (test/highChain.test.ts). The
   * second binds first: at 3.3 the palest ground stands within a tenth of the
   * ladder's, and little of what the bounds leave is given away. `FALLOFF_M` is
   * the depth over which the water above takes it to 1/e, so depth still
   * darkens. `HORIZON` is what a vertical face keeps of it.
   */
  LID: { IRRADIANCE: 3.3, FALLOFF_M: 3000, HORIZON: 0.3 },
  /**
   * The lit ground. `ALBEDO_LUMINANCE` is the linear luminance the palest
   * biome fill is lifted to as an albedo; every fill and the stone take the
   * same gain, so their hues and their order hold. `ALBEDO_SATURATION` is how
   * much of a fill's chroma the albedo keeps: a fill authored at 5 to 10%
   * luminance reads as paint when it is lifted whole. `RELIEF_GAIN` steepens
   * the baked slope the light reads: the column is drawn at 0.22, and light
   * from straight above shades a true slope by a hundredth. `HOLLOW` is how
   * fast the silt detail's hollows lose the water above them: a hollow of
   * strength s keeps exp(-HOLLOW × s) of its light, so the foot of a Coral
   * Ruins ridge, 0.1, keeps half.
   */
  GROUND: { ALBEDO_LUMINANCE: 0.2, ALBEDO_SATURATION: 0.6, RELIEF_GAIN: 8, HOLLOW: 7 },
  /**
   * The water. `HUE_REACH` is how far along a sight line, in reaches, the
   * water whose hue a pixel wears stands: most of the light the water adds
   * comes from within one reach of where the line enters it. `EDGE_M` is
   * how far past the map's edge the edge's hue takes to ease out to open
   * water's: one of a map's 250 m cells, as between two biomes. The owner
   * took it of three widths on 25 December 2026 (#2267). At three cells, from
   * straight above, a stub of the edge's own hue still showed beside it.
   *
   * The other three are the water behind the map's ground (#2361), into which
   * the owner had far ground melt the same day. `FAR_LOST` is the share of its
   * own light the swim has taken from ground where its hue starts to ease to
   * that water's; the ease ends where all of that light is gone. At 0.7 the
   * crown of the crater's far garden went blue, and at 0.9 a ridge veiled in a
   * vent field's red still stood on the skyline. An eye under the surface
   * looks through the map's water before that. `MURK_RISE` is how far off
   * level that murk reaches, as the sine of the angle, and `MURK_DEPTH_M` how
   * deep the eye stands before it is whole, so that it comes in with the dive.
   * `MURK_DEPTH_M` stays TUNABLE: every eye of the accepted frames is over the
   * surface or deeper than it.
   */
  WATER: { HUE_REACH: 0.8, EDGE_M: 250, FAR_LOST: 0.8, MURK_DEPTH_M: 150, MURK_RISE: 0.25 },
  /**
   * Ambient occlusion: how much of the world's own light, the Lid's glow and
   * the pools on the ground with it, the ground round a point hides from it.
   * `RADIUS_M` is how far that ground is looked for, in the world's metres.
   * `FALLOFF` is where, in radii, ground stops counting: all of it inside the
   * first, none past the second, so the far wall of a bowl does not darken
   * its near rim. `GAIN` scales what the taps found hidden into the share
   * that is dark, since eight taps on a spiral see about half of what stands
   * over a crease, and `STRENGTH` is how much of that share is taken.
   */
  AO: { RADIUS_M: 45, FALLOFF: [0.6, 1.4], GAIN: 2, STRENGTH: 0.7 },
  /**
   * Bloom, on the world layer's light alone. Light under `THRESHOLD` less
   * `KNEE` spreads nothing, and the brightest ground the Lid's glow lights
   * stands under that, so only a source blooms: a pool, a volume, a stand's
   * lit tips. `INTENSITY` is how much of the spread light is added back.
   */
  BLOOM: { THRESHOLD: 0.15, KNEE: 0.05, INTENSITY: 0.6 },
  /**
   * The grade, before the curve: slope, offset and power a channel (ASC CDL),
   * then saturation about the luminance. A little weight into the darks, red
   * most, and a little chroma back: the curve's toe takes both from a frame
   * this dark.
   */
  GRADE: {
    SLOPE: [1, 1, 1],
    OFFSET: [0, 0, 0],
    POWER: [1.06, 1.03, 1],
    SATURATION: 1.12,
  },
  /**
   * The world's own sources (docs/style-neon-noir.md "World light"), a family
   * a row: `POWER` is the light level ground takes directly under one source,
   * in the renderer's linear units, as the rig's key gives 1.8 face on;
   * `RADIUS_M` how far its pool and its volume reach; `HEIGHT_M` how high over
   * the ground its light stands, which is also how wide its pool is: a kelp
   * stand's tips and a chimney's column are tens of metres up. `MAX` caps the
   * sources a ground draws: past it, each `FAIR_M` square of the map keeps its
   * brightest source of each family, and the brightest of the rest fill it
   * (#2373). Brightest first alone spent the cap on the vent field and
   * the groves, and left the ore and a seat's own shelf dark. `VOLUME`
   * scales the light a
   * source scatters in the water against the light it puts on the ground.
   * `VOLUME_FALLOFF` is how fast that light dies from the source out: at a
   * fifth of the radius it has halved. `VOLUME_HOLD` is what the volumes
   * gathered at one source are held to, in sources of its family: a garden's
   * grove added up to a pale cloud, 178 of 255 at its brightest, and the owner
   * took it held, at 86 (#2366). It holds the water alone, never a pool or what
   * a hull takes, and never a field's ore. `EMBER_SHARE` is how much of a
   * source one vent ember is: a field stands scores of sparks, and five are one
   * chimney's weight.
   */
  WORLD_LIGHT: {
    vent: { POWER: 8, RADIUS_M: 160, HEIGHT_M: 25 },
    flora: { POWER: 4, RADIUS_M: 120, HEIGHT_M: 35 },
    crystal: { POWER: 4, RADIUS_M: 110, HEIGHT_M: 20 },
    ore: { POWER: 1.5, RADIUS_M: 70, HEIGHT_M: 12 },
    civic: { POWER: 6, RADIUS_M: 140, HEIGHT_M: 15 },
    MAX: 192,
    FAIR_M: 750,
    VOLUME: 0.2,
    VOLUME_FALLOFF: 24,
    VOLUME_HOLD: 1.5,
    EMBER_SHARE: 0.2,
  },
  /**
   * SPEC — docs/art-direction.md, "Environmental Shapes" (#2368, accepted on
   * 27 December 2026): the light of what stands at a wall's foot
   * (wallReef.ts), in its own family's token: living coral, and a group of
   * vents on worn ground (#2455, accepted the day after). A colony is one light
   * outside `WORLD_LIGHT.MAX`, for the ground and for a hull, and its numbers
   * mean what a family's do: `POWER` at size 1, against a plant's 4;
   * `RADIUS_M` past the wall's top, 175 to 205 m from the heart in plan on the
   * Kelp Labyrinth; `HEIGHT_M` how wide its pool is. A hull takes it from
   * `STANDS_M` over the heart. In the water each growth glows by itself with
   * its family's own `POWER`, `TIP_RADIUS_M` wide round its tips `TIP_UP_M` up,
   * both at a scale of 1, and a colony's glows are held as a family's are
   * (`VOLUME_HOLD`).
   */
  WALL_REEF: {
    POWER: 12,
    RADIUS_M: 320,
    HEIGHT_M: 110,
    STANDS_M: 45,
    TIP_RADIUS_M: 26,
    TIP_UP_M: 9.5,
  },
  /**
   * SPEC — docs/art-direction.md, "A navy's surface" (#1811, accepted on
   * 19 November 2026). A navy material's surface on a hull's cladding
   * (tools/hull-models/surface.mjs draws it, navySurface.ts reads it). `RELIEF`
   * scales the drawn slopes, 1 being the relief as its table gives it in
   * metres: a vein 8 cm proud is under a pixel at every conn camera, so the
   * skin leans further than it stands. `CAVITY` is how far the rig's
   * indirect light falls in the deepest hollow and rises on the highest
   * crest, about the surface's own mean. `ANISOTROPY` is the trim sheets'
   * four taps, for the same low camera.
   */
  HULL_SURFACE: { RELIEF: 2.5, CAVITY: 0.5, ANISOTROPY: 4 },
  /**
   * SPEC — docs/art-direction.md, "A model in the world's light" (#1814,
   * accepted on 19 November 2026). The world's light on a model's cladding
   * (hullLight.ts), added to the rig's. `LID` is how much of the Lid's glow
   * a face takes of what level ground takes at its depth. `POOL` is how much
   * of a pool's light a face
   * looking straight down takes, on a hull resting on the ground, of what
   * that ground takes: well short of it, since a hull that outshone the
   * ground beside it would read as loud (gate 3). `POOL_REACH_M` is the
   * height over the ground, in the world's drawn metres, at which that has
   * halved: the sources stand tens of metres up, and a hull at 300 m hangs
   * 66 drawn metres over a 600 m floor.
   */
  HULL_LIGHT: { LID: 1, POOL: 0.3, POOL_REACH_M: 80 },
  /**
   * SPEC since 22 December 2026 (docs/art-direction.md, "A hull
   * beside a source"; #2216). The world's own sources as lights with a place,
   * on own cladding (hullLight.ts). What lights a hull is the glow a source
   * stands in the water round it, not a point, so it is a body of light
   * `GLOW` of the family's radius wide: 60 m for a vent. `SHARE` is how much
   * of the family's `POWER` a face square to it takes inside that glow, and
   * past it the light falls by the square of the distance. `REACH` is how
   * many of the family's radii off it has all gone: a pool ends where level
   * ground shows no more of it, and a flank square to the glow still does.
   * A navy's ink is dark and often the complement of the light: the first
   * look, through the surface's response alone, moved 556 pixels of a teal
   * Corvette 109 m from a vent, along its edges, and none of its flank. So
   * it lands twice, as a lantern's does
   * (`LIFE.JELLY.SPILL`): a share is the lit water's own scatter at the
   * skin, never multiplied by the ink, wrapped `WRAP` past the terminator,
   * since the glow is wider than the hull it lights. `THROUGH` is that share
   * on a face turned to the eye and `EDGE` on one seen edge on, where the
   * eye looks through the most of that water: one share for both turned a
   * Corvette's whole flank the vent's colour and took its navy's (gate 4).
   * `CELLS` is how many cells of the list the shader reads stand along one
   * cell of terrain: 62.5 m at 250.
   */
  HULL_SOURCE: { SHARE: 0.5, GLOW: 0.375, REACH: 2, WRAP: 0.8, THROUGH: 0.02, EDGE: 0.2, CELLS: 4 },
  /**
   * SPEC since 22 December 2026 (docs/art-direction.md, "The rig
   * falls with depth"; #2216). How the shared rig's two directional lights
   * fall on an own model's cladding (hullLight.ts). Under `d` metres of water
   * a light keeps floor + (1 - floor) * exp(-d / FALLOFF_M) of itself, in
   * true metres. The rim's floor stands over the key's, so the silhouette
   * holds. A model takes one share, at its own depth. The floors stand where
   * an own hull's darkest cladding still out-reads the palest standing prop,
   * which keeps the whole rig and takes none of the Lid's glow: on a level
   * back to about 1,950 m, and on an upright flank on the key's side, the
   * first face to go under, to about 1,300 m (test/hullLight.test.ts). The
   * rock one yard stands on is drawn under that prop (`GROUND_LIFT`), and the
   * glow alone holds an own one's level top over it, to about 700 m.
   */
  HULL_RIG: { KEY_FLOOR: 0.55, RIM_FLOOR: 0.85, FALLOFF_M: 1500 },
  /**
   * SPEC since 22 December 2026 (docs/art-direction.md, "A hull's
   * shadow on the ground"; #2216). An own hull's and structure's shadow on
   * the ground under it (groundShadows.ts). `LEFT` is the share of the
   * canvas's colour left in the middle of it, on the ground and high over
   * it: the disc it stands in for left 0.7 at every height.
   * `HALF_M` is the height, in drawn metres, at which it is half way from the
   * one to the other. `SOFT_M` is how far its edge spreads each side of the
   * outline, the same two ways, in the hull's own metres. `CORE` is how much
   * of the plan's half-width that edge may eat, so a slim hull keeps a
   * shadow. `MIN_HALF_PX` is the half-width in pixels it is held to at the
   * far dollies, `GROW_M` the most a plan is widened to reach it, in the
   * hull's own metres, and `PLAN_PX` the side of the field each model's plan
   * is read into. Ground that stands over the hull's top takes no shadow, and
   * `OVERHEAD_M` is how many drawn metres that takes to happen in. `GROW_M`
   * and `OVERHEAD_M` stay TUNABLE: with either taken off, the accepted
   * frames look the same.
   */
  HULL_SHADOW: {
    LEFT: [0.45, 0.6],
    HALF_M: 120,
    SOFT_M: [2, 14],
    CORE: 0.6,
    MIN_HALF_PX: 3,
    GROW_M: 5,
    OVERHEAD_M: 4,
    PLAN_PX: 128,
  },
  /**
   * SPEC — docs/art-direction.md, "An own hull's searchlight" (#1836, accepted
   * on 19 November 2026). An own hull's searchlight (searchlights.ts).
   * `MAX` is how many beams a frame draws, nearest the camera's focus first.
   * `POWER` is the light
   * a face square to the beam takes at `REF_M` along it, at the halo's gain
   * of 1, which is SIG 35, before the two terms after this soften it: in the
   * renderer's linear units, as the rig's key gives 1.8. It falls by the
   * square of the distance, softened inside `CORE_M` so the lamp itself is
   * finite, and is cut off by a window that closes at `REACH_M`.
   * `GAIN_SIG_CAP` is the live SIG past which a beam no longer brightens: the
   * halo climbs to 80, but a pool is ground a mark stands on (limit 6).
   * `INNER_DEG` and `OUTER_DEG` are the half-angles the cone is whole inside
   * and gone outside. A beam looks at the ground `THROW_M` ahead of its lamp,
   * so its pool leads the hull at any height, between the two angles under
   * the level `DEPRESSION_DEG` holds it to: a hull skimming the floor still
   * rakes it, and one high over the bowl does not look straight down.
   * The beam starts at a lamp the hull's model draws (hullLampSeats.ts): as
   * accepted it hung `CLEAR_M` off the bow and `KEEL` beams under the keel
   * line, in open water, and the owner retired both on 17 December 2026
   * (#2177). `LAMP_CLEAR_M` is the least a beam starts over the
   * ground, since a hull is drawn larger than life at the far dollies. `HULL`
   * is how much of a beam an own hull's cladding takes of what ground would,
   * the thrower's included (#2185). `VOLUME` is the share of a beam's
   * light a metre of water scatters to the eye, and `VOLUME_STEPS` the steps
   * a sight line takes through the cone. `SHADOW`: `STEPS` and `VOLUME_STEPS`
   * are the reads of the ground's heights between a point and the lamp, on a
   * surface and in the water, a surface's started at its pixel's own place in
   * the first step (searchlights.ts `searchFirst`, #1888, accepted on 17 December 2026);
   * `LIFT_M` carries the line that far over the
   * ground, so level ground never shadows itself; and `SOFT_M` is the
   * half-width of a shadow's soft edge, in metres of clearance. As accepted
   * the block held two more, `OCCLUDERS` and `SHADOW.HULL_EDGE`, for a hull
   * read as its keel line and half its beam: the owner retired both on
   * 29 November 2026 for a hull's shadow drawn (`CAST`, below; #1928).
   */
  SEARCHLIGHT: {
    MAX: 6,
    POWER: 40,
    REF_M: 100,
    CORE_M: 45,
    REACH_M: 520,
    GAIN_SIG_CAP: 45,
    INNER_DEG: 10,
    OUTER_DEG: 17,
    THROW_M: 130,
    DEPRESSION_DEG: [8, 50],
    LAMP_CLEAR_M: 4,
    HULL: 0.5,
    VOLUME: 0.0001,
    VOLUME_STEPS: 16,
    SHADOW: { STEPS: 12, VOLUME_STEPS: 4, LIFT_M: 1.5, SOFT_M: 2 },
  },
  /**
   * SPEC: a hull's and a structure's shadow in a beam, drawn
   * (docs/art-direction.md, "A hull's shadow on a hull"; #1928), accepted by
   * the owner on 13 December 2026 on the named GPU's frames, so the doc's
   * table moves first and highSpec.test.ts holds the two together. Each beam's lamp looks down its own cone and
   * draws the nearest own model's distance and id into a tile `SIZE` pixels
   * square (searchlightCast.ts), and every reader of a beam asks its tile.
   * `SHARE` is what a shadow leaves of the beam, on every reader. A caster
   * shadows a point it stands `BIAS_M` nearer the lamp than. A surface takes
   * the mean of five taps, four of them `SOFT_TEXELS` round its own. `NEAR_M`
   * is the nearest its lamp a caster is drawn, and `MARGIN_DEG` how far the
   * map's view opens past the cone's outer angle, so a tap at the cone's
   * edge still lands in its tile.
   */
  CAST: { SIZE: 512, SHARE: 0.25, BIAS_M: 0.75, SOFT_TEXELS: 1.5, NEAR_M: 0.5, MARGIN_DEG: 1 },
  /**
   * SPEC: how many beams an own hull throws, and where each lamp looks
   * (docs/art-direction.md, "A beam from each lamp"; #1845), accepted at one
   * beam a hull by the owner on 20 December 2026 on the named GPU's frames,
   * with the rest of the searchlight look (#2177, #2186, #2185, #2197), so the
   * doc's table moves first and highSpec.test.ts holds the two together.
   * `MAST` and `FLOOD.SHARE` stay TUNABLE: no hull throws those lamps, so no
   * frame has shown them. `FLOOD`'s throw and pitch are a yard's too (#1929).
   * The first beam is the bow lamp's, which is `SEARCHLIGHT`
   * above, and nothing here moves it but `WORK`, a Harvester's.
   * `BANDS` is how many a class
   * throws by its idle SIG, each pair a glow band's top SIG and its count,
   * and `CRAFT` is a carrier's craft's, whatever its SIG:
   * docs/asset-prompts-3d.md, "Searchlights a hull class throws", writes
   * both a class at a time, and that table moves first. Every count is one by
   * the owner's call of 18 December 2026, for now (#2186): the bands stay so
   * one can take its lamps back. They were 1, 2 and 4, the second the mast
   * lamp's and the third and fourth a flood's to port and to starboard. A
   * hull whose model draws no bow lamp throws none, and `MAST` waits for a
   * second beam. `FLOOD` is still a yard's throw.
   *
   * Each beam starts at a lamp the hull's model draws, named a class and a
   * navy in docs/asset-prompts-3d.md, "The lamp each beam starts at"
   * (hullLampSeats.ts; the owner's call of 17 December 2026, #2177). Until
   * then each hung at a point beside the model, and that call retired the
   * three numbers that placed them: `MAST.AHEAD`, `MAST.CLEAR_M` and
   * `FLOOD.OUT_M`.
   *
   * `MAST`: the beam looks along the heading `RISE_DEG` over the level. The
   * rise is in the world's drawn metres, where depth is drawn at 0.22 of
   * plan: 10 degrees climbs from a hull at 300 m to the manta's 165 m in
   * 170 m of plan. `FLOOD`: the beam looks abeam at the ground `THROW_M`
   * out, between the two angles under the level `DEPRESSION_DEG` holds it
   * to. `SHARE` is a lamp's light of
   * what the bow's is at the same live SIG: 1 is the lamp halo's gain, whole
   * (docs/art-direction.md, limit 5).
   *
   * `FITTING_M`: a lamp stands on its hull, and the hull takes and shadows
   * its own beams ("A hull stands in its own beam"; #2185). Its plate this
   * near the lamp, metres at the class's design length, is the lamp's own
   * housing, and shadows nothing: it would shut the whole cone.
   *
   * `WORK`: a Harvester's one beam leaves the work lamp at its bow and
   * looks at the floor below it ("A Harvester's work light"; the owner's pick
   * of 20 December 2026, #2197): the ground `THROW_M` ahead of the lamp,
   * between the two angles of `DEPRESSION_DEG`, so a hull on station looks at
   * the steeper. It stops brightening at `GAIN_SIG_CAP`, under the bow beam's
   * own, since that floor is near enough to burn white.
   */
  LAMPS: {
    BANDS: [
      [15, 1],
      [35, 1],
      [100, 1],
    ],
    CRAFT: 1,
    FITTING_M: 2,
    MAST: { RISE_DEG: 10, SHARE: 1 },
    FLOOD: { THROW_M: 80, DEPRESSION_DEG: [15, 60], SHARE: 1 },
    WORK: { THROW_M: 12, DEPRESSION_DEG: [8, 78], GAIN_SIG_CAP: 28 },
  },
  /** SPEC: a structure fixture's share of a bow beam at the same live SIG
   * (docs/art-direction.md, "A structure lights its approach"; #1929),
   * accepted by the owner on 17 December 2026 on the named GPU's frames (#2175, #2176).
   * Its throw and pitch are `LAMPS.FLOOD`'s, SPEC with the searchlight look
   * since 20 December 2026. */
  STRUCTURE_BEAM_SHARE: 0.25,
  /**
   * SPEC: life in the world's light (docs/art-direction.md, "Life in the
   * world's light"; #1837), accepted by the owner on 17 December 2026 on the named GPU's frames (#2175, #2176),
   * so the doc's table moves first and highSpec.test.ts holds the two
   * together. `GLOW.SEAT` is #1857's, accepted on 21 December 2026 on the named
   * GPU's frames of #2202, and SPEC with it. The world's
   * light on a decorative body (lifeLight.ts), added to the rig's as a hull's
   * is. `LID` is how much of the Lid's glow a face takes of what level ground
   * takes at its depth, `POOL` how much of a pool a face looking straight
   * down takes on a body at the ground, and `POOL_REACH_M` the drawn height
   * over the ground at which that has halved: knobs of a body's own, set to
   * a hull's three (`HULL_LIGHT`) since a fish beside a hull stands in the
   * same light, and free to leave them. `BEAM` is how much of an own
   * hull's searchlight a body takes of what ground would. `ALBEDO` is the
   * diffuse luminance a body's brightest material is lifted to there, over
   * the props' 0.06: a body a metre long is a few pixels, and at the props'
   * register it reads as a hole in the water. It is an own hull's cladding
   * ceiling and no higher (rosterModels.ts `CLADDING_CEILING`), so scenery
   * still never out-reads a vessel, but for the manta's belly (`MANTA.BELLY`
   * below).
   *
   * `GLOW` is the light a body carries of its own, as points of the world
   * pass (lifeGlow.ts): a schooling fry's one, in `life-glint`; `SEAT`, the
   * point on each of the deep fish's six photophore seats, in the fry's
   * token and cloud (#1857); and
   * `LANTERN`, the point on each of a drifting jelly's six seats, in the
   * jelly's own token and cloud (`JELLY` below). `LEVEL` is a fry's radiance
   * at the point's centre, in the
   * renderer's linear units, at the bloom's threshold so a near light
   * spreads a little and no more, and under the lamps of a hull loud enough
   * to throw a beam (gate 3; a quiet hull's lamp is dimmer than a fry, which
   * the doc leaves to the owner's glance); `SIZE_M` the soft disc's width; `MIN_PX` the least a
   * point is drawn, in pixels, its level cut by the area that floor adds; and
   * `LIFT_M` how far toward the eye a light is drawn from where it stands,
   * so the body's own flank does not cut a light on its axis; a seat's
   * stands 2 cm off the flank already, and the lift carries a far flank's
   * toward the near one, which is why a seat's light is hidden by the way
   * it faces and not by the body (`SEAT.FACE`).
   */
  LIFE: {
    LID: 1,
    POOL: 0.3,
    POOL_REACH_M: 80,
    BEAM: 0.5,
    ALBEDO: 0.16,
    GLOW: {
      LEVEL: 0.3,
      SIZE_M: 0.22,
      MIN_PX: 1.6,
      LIFT_M: 0.15,
      // SPEC since #1857 was accepted on 21 December 2026. A deep fish's seat: a fry's width, since its seats stand 0.22 to
      // 0.24 m apart and a wider disc merges a flank's three into one lit
      // patch, at twice a fry's level, since from 250 m, the orbit's least
      // dolly from a focus on the pocket's fish, a fry's own is a faint dash.
      // `FACE` is how a seat's light answers the way its seat faces (#1876):
      // the cosine between that and the sight line at which it is dark, and
      // the one from which it is whole. A seat turned from the eye gives none,
      // so a far flank's light is never drawn through the body.
      SEAT: { LEVEL: 0.6, SIZE_M: 0.22, FACE: [0, 0.5] },
      // A jelly's seat: wider than a fry's light and no brighter.
      LANTERN: { LEVEL: 0.3, SIZE_M: 0.55 },
    },
    /**
     * SPEC: a drifting jelly as a lantern (jellyLight.ts; docs/art-direction.md,
     * "A jelly is a lantern"), in `jelly-lantern`, accepted by the owner on
     * 13 December 2026 on the named GPU's frames (#1939), so the doc's table
     * moves first and highSpec.test.ts holds the two together. `FAR` is the far
     * bloom's, and `SPILL` the next section's, each SPEC by its own. The owner's
     * target shows a translucent bell lit from within over long strands of
     * beads of light.
     *
     * `BELL` is the membrane: `LEVEL` the light a face square to the eye
     * gives, in the renderer's linear units, `RIM` what a face edge-on adds
     * and `RIM_POWER` how fast that falls toward the face; `RIBS` the radial
     * canals round the bell, `RIB` what one adds on its line and
     * `RIB_POWER` how thin that line is, the exponent on its cosine; `MARGIN`
     * what the band at the bell's lip adds and `LIP_M` that band's
     * half-width, and `CORE` the level of the short lobes under it. `STRANDS` hang from the lip: `COUNT` of them,
     * `BEADS` a strand, the longest `LENGTH_M` and the shortest that times
     * `SHORTEST`, each hung at `ROOT` of the lip's radius and gathered in by
     * `GATHER` of it at the tip; a bead is `SIZE_M` wide at the lip, less
     * `TAPER` of that at the tip, at `LEVEL`, fading to the tip by the
     * exponent `FADE`; a strand waves `SWAY_M` at its tip, once a `SWAY_PERIOD_S`,
     * and trails `TRAIL_M` behind the way its jelly drifts. `HALO` is the glow in the water round
     * the bell, one soft disc. `SWIM` is the bell's stroke: one a
     * `PERIOD_S`, the lip drawn in by `SQUEEZE` of its radius. `PULSE` is a
     * wave of light that runs from the crown down the bell and out along the
     * strands: one a `PERIOD_S`, `SPEED_MPS` along the body, `WIDTH_M` wide,
     * starting `LEAD` of its widths over the crown so it enters and is not
     * switched on, and adding `GAIN` of the level it passes. Each jelly's
     * clock runs `STAGGER_S` ahead of the last's, which leaves every pair of
     * the crater's five at least 1 s apart in the stroke, 1.75 s in the wave
     * and 1.25 s in the sway. Reduced motion holds all three.
     */
    JELLY: {
      BELL: {
        LEVEL: 0.04,
        RIM: 0.2,
        RIM_POWER: 2.2,
        RIBS: 16,
        RIB: 0.04,
        RIB_POWER: 12,
        MARGIN: 0.07,
        LIP_M: 0.3,
        CORE: 0.08,
      },
      STRANDS: {
        COUNT: 18,
        BEADS: 18,
        LENGTH_M: 12,
        SHORTEST: 0.6,
        ROOT: 0.94,
        GATHER: 0.3,
        SIZE_M: 0.45,
        TAPER: 0.45,
        LEVEL: 0.38,
        FADE: 0.4,
        SWAY_M: 1.8,
        SWAY_PERIOD_S: 7,
        TRAIL_M: 5,
      },
      HALO: { SIZE_M: 15, LEVEL: 0.03 },
      SWIM: { PERIOD_S: 5.5, SQUEEZE: 0.16 },
      PULSE: { PERIOD_S: 9, SPEED_MPS: 5, WIDTH_M: 3.5, LEAD: 2, GAIN: 0.6 },
      STAGGER_S: 19.75,
      /**
       * SPEC: a lantern of the far bloom (docs/art-direction.md, "A far bloom
       * of lanterns"; #1859), accepted on 13 December 2026 (#1939): a whole
       * lantern, with one thing its own.
       * `PULSE_GAIN` is what the wave of light adds as it passes one, in
       * place of `PULSE.GAIN`: a third of it, by the owner's call in session
       * on 22 November 2026, since 120 whole waves out of step are about 13
       * flashes a second along the river.
       */
      FAR: { PULSE_GAIN: 0.2 },
      /**
       * A lantern's light on what passes it (lanternSpill.ts;
       * docs/art-direction.md, "A lantern lights what passes it"; #1861).
       * SPEC, accepted by the owner on 17 December 2026 on the named GPU's frames (#2175, #2176).
       * `REACH_M` and `CORE_M` are
       * true metres: the receiver unstretches the drawn depth axis
       * (`DEPTH_VISUAL_M_PER_M`) before the falloff, so the fleet at rest at
       * 300 m, 70 true metres under the deepest lantern, takes nothing by
       * construction. `LEVEL` is the renderer's linear units square to the
       * bell at no distance, breathing with the bell's wave; `HULL`, `BODY`
       * and `MEMBRANE` are each receiver's share of it. The cladding's ink
       * is dark and a bell is often behind the plate, so a hull's and a
       * body's wash lands in two terms: a lit one through the surface's own
       * response, wrapped `WRAP` past the terminator, and `THROUGH` of the
       * wash as the water's own scatter at the skin, never multiplied by
       * the ink — a first look at LEVEL 2, CORE_M 6 and plain Lambert
       * measured 0.13 of 255 mean on a scout 13.2 m from a bell, light by
       * arithmetic and invisible by eye.
       */
      SPILL: {
        REACH_M: 30,
        CORE_M: 10,
        LEVEL: 4,
        HULL: 0.6,
        BODY: 1,
        MEMBRANE: 0.3,
        WRAP: 0.6,
        THROUGH: 0.35,
      },
    },
    /**
     * SPEC: a comb jelly as eight seams of light (combLight.ts;
     * docs/art-direction.md, "A comb jelly is eight seams of light"; #1858),
     * in `comb-light`, accepted by the owner on 13 December 2026 on the named
     * GPU's frames (#1939), so the doc's table moves first and
     * highSpec.test.ts holds the two together: the deep body, and a dimmer
     * one than a lantern.
     *
     * `SKIN` is the membrane of its body: `LEVEL` the light a face square to
     * the eye gives, in the renderer's linear units, `RIM` what a face
     * edge-on adds, both under half the lantern bell's, and `RIM_POWER` how
     * fast that falls toward the face, the bell's own. `ROWS` are the eight
     * comb rows its file marks: `LEVEL` the light a ridge's own membrane
     * gives, eight times the skin's and over the bell's, and `BEADS`
     * points of light hung evenly along each row, `SIZE_M` wide at `BEAD`.
     * `HALO` is the glow in the water round the body, one soft disc. `WAVE`
     * is what moves: crests of light `LENGTH_M` apart run down the rows, one
     * passing a point each `PERIOD_S`, `SHARP` the exponent that narrows a
     * crest, each adding `GAIN` of the level it passes. Each body's clock
     * runs `STAGGER_S` ahead of the last's, which spreads the crater's six
     * evenly through a period, 0.75 s apart in the wave. Reduced motion holds
     * it.
     */
    COMB: {
      SKIN: { LEVEL: 0.012, RIM: 0.07, RIM_POWER: 2.2 },
      ROWS: { LEVEL: 0.1, BEADS: 8, SIZE_M: 0.34, BEAD: 0.12 },
      HALO: { SIZE_M: 9, LEVEL: 0.014 },
      WAVE: { LENGTH_M: 2.6, PERIOD_S: 4.5, SHARP: 3, GAIN: 0.9 },
      STAGGER_S: 5.25,
    },
    /**
     * SPEC: the manta (mantaWing.ts; docs/art-direction.md, "A manta shows its
     * belly"; #1867), accepted by the owner on 24 November 2026 on the named
     * GPU's Close frame, so the doc's table moves first and highSpec.test.ts
     * holds the two together. `JELLY` but its `SPILL` and `COMB` are SPEC too
     * (#1939), and the rest of `LIFE` since 17 and 21 December 2026 (#2175). The owner's
     * target is one seen from below, a smooth
     * pale belly on wings at work. `STROKE` is the wings' beat about the
     * file's still pose: one a `PERIOD_S`, a wave from the body's edge,
     * `ROOT_M` from the centreline, out to the tip, lifting the tip `LIFT_M`
     * either way, growing as `POWER` of the way out, the tip `LAG` radians
     * behind the root. `CREASE_DEG` is the sharpest edge its skin is smoothed
     * across: two faces that meet at more keep their own normals, which
     * keeps the wing's thin trailing edge an edge. Reduced motion holds the
     * stroke.
     *
     * `BELLY` is what makes the underside pale. `ALBEDO` is the linear
     * luminance the belly's material is lifted to, over every other body's
     * `ALBEDO` above: the target's belly is the palest thing in its frame,
     * and a face that looks down takes only the Lid's `HORIZON` share. The
     * back and the marks keep the file's ratio to it. `THROUGH` is the share
     * of the Lid's glow on the back that a skin of no thickness lets through
     * to a face looking straight down, and `THROUGH_M` the thickness of body
     * at which that has fallen to 1/e: the wing's thin margin is the palest
     * of the belly, which is the target's backlit edge and the reverse of
     * its grey, deepest at the margin and the tips.
     */
    MANTA: {
      STROKE: { PERIOD_S: 7, LIFT_M: 1.6, ROOT_M: 2.3, POWER: 1.7, LAG: 1.2 },
      CREASE_DEG: 60,
      BELLY: { ALBEDO: 0.7, THROUGH: 1, THROUGH_M: 0.5 },
    },
  },
  /**
   * SPEC: a vent at work (docs/art-direction.md, "The vents at work";
   * #1837, #1853), accepted by the owner on 17 December 2026 on the named GPU's frames (#2175, #2176). What a chimney breathes,
   * drawn as matter that shows by the light on it (ventSmoke.ts). A column is
   * `PUFFS` puffs, each `LIFE_S` from the mouth to gone, climbing `RISE_M`
   * from a mouth `MOUTH_M` in radius and opening `SPREAD_M` about its axis by
   * the top; a puff is `SIZE_M` across at the mouth and at the top. `ALBEDO`
   * is the share of the light on a puff it sends to the eye. `GLOW` is the
   * vent's own light on a puff at the mouth, in `vent-ember` and the
   * renderer's linear units, and `GLOW_REACH_M` the height over the mouth at
   * which it has halved: the column is amber where it leaves the stack and
   * the Lid's colour above.
   */
  VENT: {
    PUFFS: 30,
    LIFE_S: 18,
    RISE_M: 130,
    MOUTH_M: 2.5,
    SPREAD_M: 16,
    SIZE_M: [5, 24],
    ALBEDO: 0.07,
    GLOW: 6,
    GLOW_REACH_M: 14,
  },
  /**
   * SPEC (docs/sorrowgate-arch-study.md §12, "The dust of the fall"; #2429),
   * accepted by the owner on 28 December 2026 on the named GPU's frames: the
   * dust Sorrowgate's arch raises when it falls (fallDust.ts).
   * `PUFFS` balls of silt, half of them each kind, and `ALBEDO` the share of
   * the light on one that it sends to the eye through its heart, in the silt's
   * colour. `FACING` is how far up a puff looks for the Lid's glow, 1 being
   * level ground: it is matter all round. `SPREAD` is a puff's own size, of
   * its kind's radius, `SHOWS_S` the seconds one takes to come up to its whole
   * light, and `TURN_DEG` how far to either side of straight out from the wall
   * it goes. Of a pair, a puff's own is by chance between the two.
   *
   * Heights are drawn metres over the arch's foot. `HANG` stands where the
   * arch stood, up to `TOP_M` in the middle and `PIER` of that at the ends,
   * falling away between them by the power `CURVE`, and comes down by `SUNK`
   * of its height. The higher a puff hangs, the later it forms: the last at
   * `LAG_S`, of which `CHANCE` is luck and the rest its height. So the arch's
   * outline fills from its foot, the owner's pick of 27 December 2026 over
   * filling it at once. `ROLL` starts within `FROM_M` of the foot and climbs
   * by `RISE_M`, and sets off between the two of `LAG_S`. Both go `OUT_M` out
   * from the wall, over `ALONG` of the arch's length, open from the first of
   * `RADIUS_M` to the second, and are gone `LIFE_S` after they set off. The
   * doc prints every number, and fallDust.test.ts holds the two together.
   */
  FALL_DUST: {
    PUFFS: 384,
    ALBEDO: 0.045,
    FACING: 0.7,
    SPREAD: [0.6, 1.4],
    SHOWS_S: 0.8,
    TURN_DEG: 31.5,
    HANG: {
      ALONG: 1.05,
      TOP_M: 290,
      PIER: 0.35,
      CURVE: 1.6,
      SUNK: 0.8,
      OUT_M: [12, 80],
      RADIUS_M: [55, 100],
      LAG_S: 2.5,
      CHANCE: 0.35,
      LIFE_S: [12.6, 18],
    },
    ROLL: {
      ALONG: 1.1,
      FROM_M: 10,
      RISE_M: [15, 75],
      OUT_M: [45, 300],
      RADIUS_M: [30, 90],
      LAG_S: [1.2, 3.7],
      LIFE_S: [9.8, 14],
    },
  },
  /**
   * SPEC (docs/sorrowgate-arch-study.md §12, "The fall of the stones"; #2435),
   * accepted by the owner on 28 December 2026 on the named GPU's frames: the
   * arch of Sorrowgate coming down in its own stones (archFall.ts).
   * Metres are the model's, the arch's foot at 0: along the span, up, and out
   * toward the court. Of a pair, a stone's own is by chance between the two.
   *
   * The stones: a solid over `RING.SPANS_M` long is the ring, cut every
   * `EVERY_DEG` round a point `ABOUT_Y_M` up, by turns `OFF_DEG` before and
   * after its place, and once through its depth. A solid under `BLOCK.UNDER_M`
   * high is cut into lumps `ALONG_M` by `DEEP_M`, each cut up to half of `OFF`
   * of a lump out of line.
   *
   * The crown, `CROWN` of the way round to the springing, lets go at once.
   * `LETS_GO_S` gives the sides, the higher the earlier, and the piers, all
   * that stands under `PIER_TOP_M`, from their tops down; each stone waits up
   * to `LUCK` more. It is pulled down at `PULL_M_S2` and held by the water to
   * `SINK_M_S`, turns about an axis along the span, up and out, and by `END_S`
   * is under the floor. `OVER` is how far it goes over the floor: the sides in
   * over the opening by up to `IN_M`, reached `1 / IN_BY` of the way round, the
   * piers out by `PIERS_M`, and what stood `HIGH_M` up to within `SHORT_M` of
   * the new wall's face. What stood lower goes less far, `LOW` of that at the
   * least, and what stood north of `NEAR_Z_M`, `FAR` of it.
   *
   * `DEBRIS_S`: when the ruin's own last pieces come down the face. `RUBBLE`:
   * how far under its place the ruin's heap waits, and how much later than the
   * rock it comes up. `ROCK` is the picture of the new ground (risingRock.ts):
   * it starts at `STARTS_S` and takes `RISES_S`, up to `ALONG_S` later
   * `ALONG_M` along the span and up to `LUMP_S` later by its lump, whose waves
   * `LUMP` gives in radians a metre. Its paint goes over `PAINT_AHEAD_S` ahead
   * of it, and what stands on it is buried by `BURIES` of what is still to
   * come. The doc prints every number, and archFall.test.ts holds the two
   * together.
   */
  ARCH_FALL: {
    END_S: 4,
    RING: { SPANS_M: 300, ABOUT_Y_M: 20, EVERY_DEG: 10, OFF_DEG: 1.6, THROUGH_Z_M: [-25, 9] },
    BLOCK: { UNDER_M: 60, ALONG_M: 48, DEEP_M: 64, OFF: 0.36 },
    CROWN: 0.2,
    PIER_TOP_M: 110,
    LETS_GO_S: { SIDES: [0.84, 1.44], PIERS: [1.52, 1.84], LUCK: 0.16 },
    PULL_M_S2: 95,
    SINK_M_S: 175,
    TURN: { RAD_S: [0.34, 1.105], EASE_PER_S: 1.8, ALONG: [0.1, 1.3], UP: [-0.3, 0.3], OUT: 0.9 },
    OVER: {
      EASE_PER_S2: 1.1,
      IN_M: 75,
      IN_BY: 2.2,
      PIERS_M: 22.5,
      SHARE: [0.6, 1],
      SHORT_M: 20,
      HIGH_M: 200,
      LOW: 0.12,
      NEAR_Z_M: -10,
      FAR: 0.55,
    },
    DEBRIS_S: [0.9, 4],
    RUBBLE: { UNDER_M: 75, LATER_S: 0.3 },
    ROCK: {
      STARTS_S: 1.6,
      RISES_S: 2.5,
      ALONG_M: 2500,
      ALONG_S: 0.6,
      LUMP_S: 0.35,
      LUMP: { ALONG: 0.021, BEND: 1.3, BENDS: 0.013, ACROSS: 0.031, SKEW: 0.007 },
      PAINT_AHEAD_S: 0.1,
      BURIES: 0.29,
    },
  },
  /**
   * TUNABLE, in development (docs/art-direction.md, "UI FX"; #2512): an own
   * mine or depth charge going off (ownBlast.ts). The owner picked it
   * on 30 December 2026 from a software rasteriser's mock-up and has not seen
   * it on the named GPU. Lights are in the renderer's linear units and a
   * mine's, SIG 90; a quieter bang's are less by gate 3's curve. Heights and
   * the gas are drawn metres, and the front's reach is the blast's own.
   *
   * `MAX` is how many are drawn at once, the newest: as many as the mines any
   * navy may hold armed, which is the Commune's (`mineCapFor`). `WHITES_PER_S` is
   * docs/ui-ux.md §11's limit on white flashes, for all of them together.
   *
   * `FLASH`: the light it throws on the `GROUND` and scatters in the `WATER`,
   * white, and the navy's glow at `GLOW` of that. They fall to 1/e in `WHITE_S`
   * and `GLOW_S`, and the gas keeps an `EMBER` that takes `EMBER_S`; all are out
   * by `OUT_S`. On ground it falls by the square of the distance past `CORE_M`,
   * and to nothing at `REACH_M`; in the water it is a core and a veil at `VEIL` of
   * it, each falling to 1/e in its own of `WATER_M`. One the limit holds back, and
   * any under reduced motion, has no white and `HELD` of its glow.
   *
   * `FRONT`: the pressure front runs to the blast's reach in `RUNS_S` and
   * stands there `STANDS_S`, or under reduced motion stands there from the
   * first and fades over `STILL_S`. Its lip is `THICK_M` through, churned water
   * trails `WAKE_M` behind it, and it bends what is behind it by `BEND_M`.
   * `LIGHT`, `HAZE` and `GROUND` are what the lip, that water and its wash over
   * the floor show by, in the navy's glow made `PALE` that much of the way to
   * white, as the gas's edge is.
   *
   * `GAS`: it swells to `RADIUS_M`, falls in, swells again and falls in, then
   * tears, by the three `SWELLS_S`, each to its share in `SWELLS`, and over
   * `TEARS_S`, climbing `RISE_M`. `SKIN` and `HEART` are what its edge and its
   * inside show by. Each of its two falls gives light back: `AGAIN` of glow and
   * `AGAIN_WHITE` of white, against the flash's own, falling to 1/e in the two of
   * `AGAIN_S`, the white first.
   *
   * `COLUMN`: `BUBBLES` leave the gas, `AT_FALLS` of them as it falls in and the
   * rest as it tears and for `LETS_GO_S` after. They live for between the two of
   * `LIFE_S` and climb up to `CLIMBS_M`, the column opening to `SPREADS_M`.
   * `KINDS` are the great, the middling and the fine: what `SHARE` each is, how
   * `WIDE_M`, how much of that climb and that spread it makes, how many times that
   * life it `LASTS` and how far it `WOBBLES_M`. `LIGHT` is what one shows by, at
   * the first of `LIT` in the dark and the second more for all of a flash's light.
   * `MILK` soft balls of gas too fine to see hang among them and show by
   * `MILK_LIGHT`, and by `MILK_FLASH` times what a flash throws there.
   *
   * `SILT`: from `LAG_S` it runs out over the floor to `OUT` of the blast's
   * reach, closing on it at `RUNS_PER_S`, stands up to `HEIGHT_M` at its lip and
   * is gone by `LIFE_S`. It starts as clods, at `STARTS` of its full strength,
   * that join into one cloud by `THICKENS_S`. It rolls on a little past the blast:
   * all of it lies on ground up to the first of `LIES` of the blast's reach away,
   * with depth at its true length, and none on ground past the second.
   *
   * It sends on `ALBEDO` of the light on it, `WHITE` of the flash's white and
   * `INK` of the navy's glow. `PER_M` is how close its noise is: two that heap it
   * and one that roughens the heaps. Where the noise is under the first of `HEAPS`
   * there is no heap: clear water at first, and a thin layer once the clods have
   * joined. Over the second a heap stands whole, and from the one to the other it
   * goes from the first of `STANDS` of its height to the second. `CLODS` is how
   * much higher that bar stands before they join.
   *
   * A line through it is read about every `STEP_M`, no fewer and no more times
   * than the two of `STEPS`. A blast over ground that others have just stirred
   * throws less, by `STIRRED` for each that stands whole over the same ground.
   * `WARMTH` is what of the silt colour's red, green and blue it keeps
   * (docs/style-neon-noir.md, "Suspended matter is not light").
   */
  BLAST: {
    MAX: 18,
    WHITES_PER_S: 3,
    FLASH: {
      GROUND: 9,
      WATER: 3,
      WHITE_S: 0.07,
      GLOW: 0.34,
      GLOW_S: 0.45,
      EMBER: 0.3,
      EMBER_S: 1.1,
      OUT_S: 2.8,
      CORE_M: 90,
      REACH_M: 460,
      WATER_M: [55, 240],
      VEIL: 0.22,
      HELD: 0.25,
    },
    FRONT: {
      RUNS_S: 0.42,
      STANDS_S: 0.45,
      STILL_S: 1.5,
      THICK_M: 9,
      WAKE_M: 50,
      BEND_M: 9,
      LIGHT: 0.2,
      HAZE: 0.06,
      GROUND: 0.35,
      PALE: 0.45,
    },
    GAS: {
      RADIUS_M: 30,
      SWELLS_S: [0.55, 0.4, 0.36],
      SWELLS: [1, 0.66, 0.5],
      TEARS_S: 0.75,
      RISE_M: 26,
      SKIN: 0.71,
      HEART: 1.6,
      AGAIN: [0.55, 0.275],
      AGAIN_WHITE: [0.275, 0.1375],
      AGAIN_S: [0.035, 0.16],
    },
    COLUMN: {
      BUBBLES: 1500,
      MILK: 44,
      AT_FALLS: [0.12, 0.14],
      LETS_GO_S: 1.1,
      LIFE_S: [1.5, 3.2],
      CLIMBS_M: 100,
      SPREADS_M: 20,
      KINDS: [
        {
          SHARE: 0.012,
          WIDE_M: [1.8, 3],
          CLIMBS: [0.8, 1],
          SPREADS: 0.35,
          LASTS: 0.85,
          WOBBLES_M: 1.6,
        },
        {
          SHARE: 0.128,
          WIDE_M: [0.8, 1.5],
          CLIMBS: [0.6, 1],
          SPREADS: 0.7,
          LASTS: 1,
          WOBBLES_M: 0.6,
        },
        {
          SHARE: 0.86,
          WIDE_M: [0.3, 0.75],
          CLIMBS: [0.3, 0.9],
          SPREADS: 1,
          LASTS: 1.15,
          WOBBLES_M: 0.25,
        },
      ],
      LIGHT: 0.8,
      LIT: [0.5, 2],
      MILK_LIGHT: 0.32,
      MILK_FLASH: 2.4,
    },
    SILT: {
      OUT: 0.95,
      RUNS_PER_S: 3.2,
      LAG_S: 0.03,
      THICKENS_S: 2.2,
      LIES: [1.1, 1.3],
      STARTS: 0.5,
      LIFE_S: 8,
      HEIGHT_M: 20,
      ALBEDO: 0.8,
      WHITE: 0.25,
      INK: 0.2,
      PER_M: [0.042, 0.083, 0.16],
      HEAPS: [0.34, 0.62],
      STANDS: [0.33, 1.5],
      CLODS: 0.12,
      STEP_M: 14,
      STEPS: [12, 32],
      STIRRED: 2,
      WARMTH: [1, 0.8, 0.55],
    },
  },
  /**
   * TUNABLE, in development (docs/art-direction.md, "A storm"; #2643): a
   * resonance storm in the lit world (storms.ts). The owner picked it on
   * 2 January 2027 from a software rasteriser's films of three, and has not seen
   * it on the named GPU. Its clock and what it does to a hull are
   * `HAZARDS.STORM`'s, its radius is the map's, and how often it strikes is its
   * sound's (audio/storm.ts `RATE_HZ`): none of them is the look's to move. Lights
   * are in the renderer's linear units, in the `crystal-seam` token's hue at full.
   * Plan lengths are metres, and what `_UP` or `CLIMBS` names is drawn metres.
   *
   * `MAX` is how many are drawn at once: as many as any map stands.
   *
   * `HOME_PX_PER_M` is how large a storm is from home in a window 760 px high, pixels of the
   * page to a metre. What does not ask the limit on white flashes (docs/ui-ux.md section 11) is
   * drawn no larger than that from nearer or in a higher one, or it would be a wide flash there
   * that nothing counts: a snap's light covers no more of the page, no bolt but one that may
   * flash is wider, and a ring of sound has no longer a wave.
   *
   * `CHARGE`: the veins it lays on its floor run out from each crystal stand, from
   * the first of `RUNS_M` to the second by `EARLY_S` before it sets in, and draw
   * back as it dies. `LIGHT` is a vein's. `PER_M` and `PER_S` are how close its
   * noise is and how fast it turns over where it lies: a warp, the veins, the fine
   * ones and the patches they come up in. `HALF` is how much of them there is
   * until it sets in. The band at its edge, `BAND` in shares of its radius, closes
   * in the seconds of `CLOSES_S` round its setting in, from `OPEN` of itself, and
   * goes in `GOES_S` of its dying. None lies on what stands the second of `UP_M`
   * over its floor. Each stand keeps a pool: `POOL` of light to 1/e at `POOL_M`,
   * whole once the charge has run `POOL_BY_M`, and it beats by `BEATS` at between the
   * two of `BEATS_RAD_S`.
   *
   * `STRIKE`: one arc in `GREAT_EVERY` is a great strike, which flashes white where the limit
   * leaves it one of a second's. `ANSWERS` snaps off other stands answer it. An arc comes up to
   * `LATE` of a turn after its own, so no two keep a beat; with one great in 4, that is two of
   * those in a second at the most. `LASTS_S` is how long a snap, a great strike, one that floods
   * and a snap that answers each last, the least of it and the spread. `LIGHT` and `REACH_M` are
   * what a snap and a great strike throw on what is round them, and `WATER` what of it the water
   * shows. `FLOODS` is how many of the great ones, while it stands, light the field to 1/e at
   * `FLOOD_M`. A bolt is `WIDE_M` at its heart to either side of its line, never under `THIN_PX`
   * of the canvas, and one that may flash is never drawn larger than at `PX_PER_M` of the page.
   * A great one climbs up to `CLIMBS`, and it wakes the veins it lands on by `WAKES`.
   *
   * `OFF_STANDS` of the arcs leave a crystal stand, and the rest the open floor. By a number of
   * its own, 0–1, a great one goes up into the water under the first of `WAYS`, over to another
   * stand under the second, and along the floor past it. `LONG_M` is how far from its start each
   * kind comes down, in plan; one that goes over ends where the other stand is.
   *
   * `SPARK`: every stand crackles besides. On each of `BEATS_HZ` beats it throws a spark at
   * the first of `CHANCE` with no storm in it and at the second with the whole, `LIGHT` as
   * bright as a snap and `LONG_M` long, which lights nothing but itself.
   *
   * `RING`: a ring of sound leaves each great strike and runs between the two of
   * `RUNS_M` in `RUNS_S`, a wave `WAVE_M` long. It bends the floor by `BEND_M` and
   * shows by `LIGHT`, over the floor alone, and dies between the two of `DIES`, in
   * shares of the storm's radius.
   *
   * `BANK`: silt stands up along the edge, whole from the second of `FROM` and gone
   * between the two of `ENDS`, in shares of the radius. Its tops are about
   * `HIGH_UP` over its floor. `THICK` is how fast it takes light, and it always
   * lets `THROUGH` by. `PER_M`, `UP_PER_M` and `PER_S` are three noises: how close
   * they are, and how fast they climb through it. It shows by `LID` of the water's
   * own light at its tops, `UNDER` of the charge below, falling to 1/e in
   * `UNDER_UP`, `STRUCK` of a great strike and `FLOODED` of a flood. `ALBEDO` is its silt's.
   * A line through it is read `STEPS` times, at half the frame's size.
   *
   * `SHARDS`: `EACH` storm has so many pieces of debris, `SIZE_M` across, hanging
   * within `ROUND_M` of the stands at between the two of `HANGS_UP`, the biggest the
   * lowest. They start by up to `STARTS_M` and go nowhere.
   *
   * `SHAKE_M` is how far a crystal's tip shakes. `STILL_S` is the moment of its own
   * clock that a storm is drawn at under reduced motion.
   */
  STORM: {
    MAX: 4,
    HOME_PX_PER_M: 0.9,
    CHARGE: {
      LIGHT: 1,
      RUNS_M: [60, 1160],
      EARLY_S: 1,
      HALF: 0.5,
      PER_M: [0.006, 0.011, 0.037, 0.0042],
      PER_S: [0.12, 0.16, 0.4, 0.55],
      BAND: [0.9, 0.995],
      OPEN: 0.12,
      CLOSES_S: [-0.5, 0.4],
      GOES_S: 5,
      UP_M: [6, 22],
      POOL: 0.5,
      POOL_M: 60,
      POOL_BY_M: 300,
      BEATS: 0.4,
      BEATS_RAD_S: [5, 11],
    },
    STRIKE: {
      GREAT_EVERY: 4,
      ANSWERS: 2,
      LATE: 0.8,
      LASTS_S: [
        [0.1, 0.16],
        [0.45, 0.3],
        [0.6, 0.25],
        [0.1, 0.12],
      ],
      LIGHT: [2, 10],
      REACH_M: [170, 620],
      WATER: 0.12,
      FLOODS: 0.45,
      FLOOD_M: 460,
      WIDE_M: 2.4,
      THIN_PX: 1.5,
      PX_PER_M: 2,
      CLIMBS: 210,
      WAKES: 2.5,
      OFF_STANDS: 0.8,
      WAYS: [0.5, 0.82],
      LONG_M: { SNAP: [30, 140], UP: [15, 120], ALONG: [220, 460], ANSWER: [20, 90] },
    },
    SPARK: { BEATS_HZ: 12, CHANCE: [0.2, 0.7], LIGHT: 0.3, LONG_M: [12, 60] },
    RING: {
      RUNS_S: 1.5,
      RUNS_M: [30, 460],
      WAVE_M: 22,
      BEND_M: 30,
      LIGHT: 1.6,
      DIES: [0.8, 0.94],
    },
    BANK: {
      FROM: [0.78, 0.93],
      ENDS: [0.965, 1],
      HIGH_UP: 105,
      THICK: 0.035,
      THROUGH: 0.4,
      PER_M: [0.0085, 0.027, 0.071],
      UP_PER_M: [0.016, 0.05, 0.11],
      PER_S: [0.2, 0.5, 0.9],
      LID: 3.2,
      UNDER: 1.5,
      UNDER_UP: 22,
      STRUCK: 0.9,
      FLOODED: 2.2,
      ALBEDO: [0.34, 0.33, 0.38],
      STEPS: 32,
    },
    SHARDS: {
      EACH: 70,
      SIZE_M: [6, 20],
      ROUND_M: [35, 225],
      HANGS_UP: [22, 150],
      STARTS_M: 2.5,
    },
    SHAKE_M: 1.2,
    STILL_S: 20,
  },
  /**
   * SPEC: marine snow in a searchlight (docs/art-direction.md, "Snow in a
   * beam"; #1855), accepted by the owner on 17 December 2026 on the named GPU's frames (#2175, #2176). The fine snow an own
   * hull's beam shows, drawn as matter that sends on the beam's light
   * (beamMotes.ts). The snow is one lattice, fixed in the world: `COUNT`
   * motes a cell `CELL_M` on a side, and a beam draws the copy of each
   * nearest a point `AHEAD_M` along its axis. A mote is whole within
   * `FADE_M[0]` of that point and gone by `FADE_M[1]`, which is no more than
   * half a cell, so none is lit where it wraps. It is `SIZE_M` across, the
   * least and the most, never drawn narrower than `MIN_PX` nor wider than
   * `MAX_PX` (#1989): a mote near the eye drew as a disc tens of pixels
   * across, and one past the ceiling keeps the ceiling's width and loses the
   * light of the area it was not given. The coarsest sends on `ALBEDO` of
   * the light on it, and the finest `FINE_SHARE` of that.
   */
  MOTES: {
    COUNT: 36000,
    CELL_M: 240,
    AHEAD_M: 86,
    FADE_M: [96, 120],
    SIZE_M: [0.5, 1.4],
    MIN_PX: 1.5,
    MAX_PX: 6,
    ALBEDO: 0.07,
    FINE_SHARE: 0.4,
  },
  /**
   * SPEC: the free-water crater from above (docs/art-direction.md, "The
   * crater from above"; #1891), accepted by the owner on 17 December 2026 on the named GPU's frames (#2175, #2176). Two things
   * that work at the crater's own scale, where the light and the water of
   * step 1 work a pixel at a time.
   *
   * The water over a floor (water.ts `waterColumnDensity`): past the dolly at
   * which the eye has left the water, a fragment loses light to the column
   * over it as well as to the swim from the eye. `COLUMN_REACH_M` is the
   * depth of water that leaves 1/e of a floor's light, so the rim's 600 m
   * keeps 0.92 of it, the bowl's 1,500 m 0.60 and the pocket's 2,400 m 0.27.
   * `COLUMN_KNEE_M` is the dolly the term comes in over: none at or under the
   * first, where the frame is a scene and the eye's own swim hides distance,
   * and whole from the second, where the study's reach stands at three times
   * the map's width and hides nothing on it (water.ts `waterReachM`). Eased
   * out to that reach's own knee at 8,000 m, the pocket stayed a hole for
   * most of the way up to the survey dolly.
   *
   * The Lid's glow a wall hides (lidShade.ts): how much of the water above a
   * point the ground round it leaves open, read off the drawn heights at
   * their true scale. `SHADE_REACH_M` is how far that ground is looked for,
   * `SHADE_RAYS` the bearings it is looked for along, and `SHADE` the share
   * of what they find hidden that is taken: at the whole of it the bowl's
   * ring, 250 to 500 m wide under a 900 m wall, drew as dark as the pocket
   * beside it, and depth is luminance.
   */
  CRATER: {
    COLUMN_REACH_M: 2100,
    COLUMN_KNEE_M: [2000, 5000],
    SHADE_REACH_M: 800,
    SHADE_RAYS: 16,
    SHADE: 0.6,
    /**
     * The ground past the map's edge (outerGround.ts): the edge's own drawn
     * ground, read on past it and falling away to the map's floor, so the
     * ground does not stop on the map's square. `REACH_M` is how far out it
     * is drawn, and where it has fallen to that floor: under the column above
     * it then keeps 0.13 of its light, and the rest is the water's.
     * `RELIEF_M` is how far past the edge the relief stands whole, and where
     * it has eased out. `RINGS_M` are the distances past the edge its mesh
     * has vertices at: a shipped ground's 62.5 m while the relief stands, and
     * wider where the fall has smoothed it. `BAKE_PX` is the side of its lit
     * bake, which spans the map and the reach round it: on the study's
     * 4,000 m map that is the map's own 7.8125 m a pixel. The veil drains
     * across the same fall, from the edge's shade to its floor by `REACH_M`
     * (#1949), as a placed exterior's drains along its fade
     * (docs/world-map.md §7.4): nothing out there can be heard.
     */
    OUTER: {
      REACH_M: 2000,
      RELIEF_M: [250, 1000],
      RINGS_M: [62.5, 125, 187.5, 250, 312.5, 375, 437.5, 500, 625, 750, 1000, 1250, 1500, 2000],
      BAKE_PX: 1024,
    },
  },
  /**
   * SPEC since the owner accepted it on 23 December 2026 (#2247;
   * docs/art-direction.md, "Long ridges and cracked basalt"): the shape the lit ground's silt takes,
   * after the seabed the owner named (docs/screenshots/issue-2227). The ridges
   * take `SEABED_DETAIL`'s strengths and current, and stand over its dunes
   * (seabedDetail.ts).
   *
   * `SPACING_M` is how far apart the crests stand on average, and `LEE` the
   * lee's share of it. `MEANDER` is by how many spacings they wander, on
   * `SEABED_DETAIL`'s coarse lattice and on its fine one: held to where its
   * dunes stand, short of a crest bending back on itself and closing into a
   * ring (test/seabedDetail.test.ts). Each ridge fades in and out on a field
   * of its own: `RUN_M` is how far along the ridge that field takes to change,
   * and `FADE` where on it the ridge starts and stands whole, so most run
   * past a kilometre before they are gone. The lee is short, so the shade at
   * its foot starts at the crest: `LIP` is the power it dies away by, up the
   * next slope, and `SKIRT` the share of it that reaches further. `SCOUR` is
   * how much of a scour silt and basalt keep, so the ground between is quiet;
   * rock keeps it all. `DEPTH` is the share of a floor's dune strength a ridge
   * takes, and `DUNES` the share the dunes between the ridges do (#2247): the
   * owner asked for both designs in one.
   */
  RIDGE: {
    SPACING_M: 300,
    LEE: 0.1,
    MEANDER: [0.5, 0.06],
    RUN_M: 900,
    FADE: [0.3, 0.5],
    DEPTH: 0.75,
    LIP: 40,
    SKIRT: 0.06,
    DUNES: 0.45,
    SCOUR: 0.25,
  },
  /**
   * SPEC, with `RIDGE`: the cracks between a Thermal Vein's cooled plates.
   * `PLATE_M` is a plate's width, near a Corvette's 80 m, and `JITTER` how far
   * a plate's middle strays in its cell of the lattice. At 0.55 the two plates
   * either side of a crack are always among the nine the shader reads, and
   * much past it a crack could break off on a line of the lattice
   * (test/seabedDetail.test.ts). `BEND` is how far a crack's line strays, in
   * plates, over some 40 m and some 17. `HALF_M` is half a crack's width, the
   * finest and the widest: each has its own, most of them fine, and `MEET` is
   * how near another crack comes, in plates, before their widths draw
   * together. `DEPTH` is a crack's strength as a hollow and `EDGE` the
   * strength of the shade beside it, which is gone `EDGE_M` off. With the
   * scour the floor keeps and its grain they stay under
   * `SEABED_DETAIL.MAX_SUM`.
   */
  CRACK: {
    PLATE_M: 95,
    JITTER: 0.55,
    BEND: [0.1, 0.15],
    HALF_M: [0.8, 7],
    MEET: 0.3,
    DEPTH: 0.1,
    EDGE: 0.02,
    EDGE_M: 24,
  },
} as const;

/** SPEC — docs/art-direction.md, Shared model lighting. Presentation only. */
export const MODEL_LIGHTING = {
  AMBIENT: 0.75,
  KEY: 1.8,
  RIM: 1.6,
  AMBIENT_COLOR: 0x5a6b80,
  KEY_COLOR: 0xdfe8f0,
  RIM_COLOR: 0x9fd8ff,
  EXPOSURE: 1,
  ENVIRONMENT_INTENSITY: 0.35,
  ENVIRONMENT_WIDTH: 128,
  ENVIRONMENT_HEIGHT: 64,
} as const;

/** SPEC — docs/visual-reboot.md §5. Presentation only; never read by simulation. */
export const SORROWGATE_LOOK = {
  TEXTURE_SIZE: 128,
  HULL_TILE_M: 12,
  STONE_TILE_M: 48,
  LAMINATE_M: 7,
  PAVING_M: 24,
  HULL_DIFFUSE_FLOOR: 0.72,
  STONE_DIFFUSE_FLOOR: 0.62,
  HULL_FADE_M_PER_PX: [1, 6],
  GROUND_FADE_M_PER_PX: [3, 18],
  HULL_HEIGHT_M: 0.12,
  STONE_HEIGHT_M: 0.3,
  ROUGHNESS_VARIATION: 0.12,
  ANISOTROPY: 4,
} as const;

/**
 * The continuous Rift world — docs/world-map.md §7 (#1449). Presentation only:
 * the atlas is public ground nobody simulates, and no simulation number reads
 * any of it. The frame runs x east and y south from the north-west corner.
 */
export const WORLD = {
  /** SPEC — docs/world-map.md §1: forty kilometres at the widest. */
  ATLAS_WIDTH_M: 40_000,
  /** SPEC — docs/world-map.md §1: ninety kilometres end to end. */
  ATLAS_HEIGHT_M: 90_000,
  /** SPEC — docs/maps.md, "How a map is written": the 250 m cell grid. */
  DETAIL_CELL_M: 250,
  /**
   * TUNABLE — §7's own presentation numbers ("TUNABLE unless it is a fact this
   * document already gives"). The doc states each value, so moving one edits
   * its line too: §7.2's overview cell, §7.3's surround, §7.4's fade width W.
   */
  ATLAS_CELL_M: 1_000,
  DETAIL_SURROUND_M: 2_500,
  FADE_M: 2_000,
  /**
   * TUNABLE — §7.5's residency, presentation numbers the doc states: detail
   * regions held at once (the one arriving and the one left, a session's own
   * among them), and region requests building at once.
   */
  DETAIL_RESIDENT: 2,
  DETAIL_IN_FLIGHT: 2,
  /**
   * TUNABLE — §7.6's board and travel, presentation numbers the doc states:
   * how far the campaign board's fixed camera stands from the middle of
   * Sorrowgate's map, and how long a launch's travel home takes. Moving either edits §7.6 too.
   */
  BOARD_DOLLY_M: 24_000,
  TRAVEL_S: 2.5,
} as const;

/**
 * SPEC — what a yard's claddings are drawn at, as a multiple of what its navy's ships are
 * drawn at in the same finishes, and 1 for a navy with no entry (#2258;
 * docs/asset-prompts-3d.md, "The yards in their ships' finish"). In its ships' paint alone the
 * Directorate's opening base stood less over the ground at Survey than the two navies' the owner
 * had accepted. They picked a quarter on 25 December 2026, on software frames, and accepted it the
 * same day on the named GPU's. Presentation only.
 */
export const YARD_LIFT: Readonly<Partial<Record<Faction, number>>> = {
  [Faction.Directorate]: 1.25,
};

/**
 * SPEC — what the rock a yard stands on is drawn at, by its finish's name, as a multiple of where
 * the yard's own claddings stand, and 1 for a finish with no entry (#2258; the same section). The
 * Directorate's Vent Tap throws its flood on its own apron, and in the yard's black the pool of
 * light came out brighter than the lit mouth beside it. The owner took this level on 25 December
 * 2026, from a trial on the named GPU. Presentation only.
 */
export const GROUND_LIFT: Readonly<Record<string, number>> = { ground_black: 0.65 };

/**
 * SPEC — docs/art-direction.md "UV layout and trim sheets — SPEC" (#1107).
 * A navy's sheet is filtered at four taps, Sorrowgate's number, so a deck
 * seen from the low camera keeps its plates. Presentation only.
 */
export const TRIM_SHEET = {
  ANISOTROPY: 4,
  /**
   * SPEC — what a finish's place on the register is multiplied by where it wears a
   * sheet, by the sheet's name, and 1 for a sheet with no entry (#2280;
   * docs/asset-prompts-3d.md, "The Commune's hull finish"). A sheet multiplies the
   * ink, so it can only darken it.
   * A sheet of plates takes back a tenth and no one misses it. The Commune's zones
   * take back two thirds, and without this its hulls are black by the thermocline.
   */
  LIFT: { pelagia: 1.9 } as Readonly<Record<string, number>>,
  /**
   * SPEC — what stands under a sheet of coats, by the sheet's name (#2296;
   * docs/asset-prompts-3d.md, "The Consortium's hull finish"). Such a sheet says how much light a
   * plate keeps, how far it has rusted and where its paint has worn off, and the client mixes a
   * finish from it (the frontend's coats.ts). So a finish here has a brightness of its own, the
   * same on every model, where any other has its rank among its model's.
   *
   * Every level is a linear luminance in full light, and the sheet takes a quarter back. RUST and
   * PAINT are the two that lie over a plate, and PANEL names the finish a number stands on where
   * its own plate is pale: the black one, so a number that runs from black plate on to a pale
   * patch stands on one tone. LIP is the rust at the edge of a chip, where half the paint is left.
   *
   * Fresh paint is held under a lamp at rest, since a lamp is a loudness: at 0.30 a silent
   * Harvester's paint matched its own dimmed lamps, and it read as a ship that had not gone dark.
   * At 0.24 a louder hull gone silent still did, so a hull's lamps light its paint now and it dims
   * with them (#2309, the owner's call of 24 December 2026). It stops at PANEL's LEVEL over PAINT,
   * 0.3 (coats.ts `paintFloor`), so moving either also moves how dark a silent hull's paint goes.
   */
  COATS: {
    bathyarch: {
      RUST: 0.145,
      PAINT: 0.24,
      PANEL: 'hull_black',
      LIP: 0.48,
      FINISH: {
        iron_grey: { LEVEL: 0.2, INK: 0.45, STAIN: 0, RUST: 1, PAINTED: false, PANELLED: true },
        hull_black: {
          LEVEL: 0.072,
          INK: 0.45,
          STAIN: 0,
          RUST: 0.9,
          PAINTED: false,
          PANELLED: false,
        },
        oxide_rust: {
          LEVEL: 0.07,
          INK: 0.18,
          STAIN: 0.47,
          RUST: 1,
          PAINTED: false,
          PANELLED: false,
        },
        hazard_amber: { LEVEL: 0.2, INK: 0.45, STAIN: 0, RUST: 1, PAINTED: true, PANELLED: false },
      },
    },
  } as Readonly<Record<string, NavyCoatLevels>>,
} as const;

/** What a navy's finishes are under its sheet of coats: `TRIM_SHEET.COATS`. */
export interface NavyCoatLevels {
  readonly RUST: number;
  readonly PAINT: number;
  readonly PANEL: string;
  readonly LIP: number;
  readonly FINISH: Readonly<Record<string, CoatFinish>>;
}

/** One finish under a sheet of coats, by its material's own name. */
export interface CoatFinish {
  /** Its bare plate's linear luminance in full light. */
  readonly LEVEL: number;
  /** The share of the navy's ink that plate wears, and of its rust for good. Neutral is the rest. */
  readonly INK: number;
  readonly STAIN: number;
  /** What the sheet's rust is multiplied by on it. */
  readonly RUST: number;
  /** Whether it is painted, but where the sheet's paint has worn off. */
  readonly PAINTED: boolean;
  /** Whether a number on it stands on a panel of `PANEL`'s plate and not on its own. */
  readonly PANELLED: boolean;
}

/**
 * Silt detail and seated stones — docs/art-direction.md "Silt detail and seated
 * stones — SPEC" (#1083). Every number of this block the section prints is
 * SPEC, and the frontend's seabedDetail test holds the prose to it; the rest
 * are TUNABLE.
 * Presentation only: the simulation never reads any of it, and no floor,
 * collision, PF or detection derives from it.
 */
export const SEABED_DETAIL = {
  /**
   * SPEC — how strong each term is, by biome: dunes, ripples, scours, grain. The
   * first three are hollows, which lose their light by `HIGH_GRAPHICS.GROUND.HOLLOW`.
   * The grain is the silt's own colour, an encoded-space gain like the bake's. No
   * row's sum may exceed `MAX_SUM`.
   */
  STRENGTH: {
    [Biome.OpenWater]: [0.25, 0.07, 0.05, 0.03],
    [Biome.KelpForest]: [0.18, 0.04, 0.1, 0.06],
    [Biome.ThermalVein]: [0, 0, 0.16, 0.1],
    [Biome.AbyssalTrench]: [0.14, 0, 0.08, 0.04],
    [Biome.ResonanceField]: [0.18, 0.04, 0.08, 0.06],
    [Biome.CoralRuins]: [0.1, 0.05, 0.08, 0.08],
  } as Record<Biome, readonly [number, number, number, number]>,
  /** SPEC — rock admits no water, so it has no silt to drift or ripple. */
  ROCK_STRENGTH: [0, 0, 0.12, 0.1] as readonly [number, number, number, number],
  /**
   * SPEC — the most a row may sum to, which the frontend's seabedDetail test
   * holds. It was set in paint, where the darkest silt, 0.60 of the fill, stayed
   * lighter than a full-strength authored face, 0.58. In light it does not bound
   * that: docs/art-direction.md, "Long ridges and cracked basalt", says how dark
   * a hollow stands.
   */
  MAX_SUM: 0.4,
  /** SPEC — metres per pixel: whole through the first, gone by the second. */
  FADE_M_PER_PX: [2, 8] as readonly [number, number],
  /**
   * SPEC — where each map's current comes from (#1560), in map metres, x east
   * and y south: a point off the map that the dune crests arc about, so they
   * keep their spacing and still turn across the map. Render-only, like the
   * rest of the block: no simulated current reads it, and where a map has
   * authored currents the backend's maps test holds the dunes to them.
   */
  DUNE_SOURCE: {
    [VENTFRONT_DIVIDE_HEADER.id]: [4000, -2500],
    [ABYSSAL_RIFT_CORRIDOR_HEADER.id]: [-2500, 3000],
    [KELP_LABYRINTH_HEADER.id]: [4000, -12000],
  } as Readonly<Record<string, readonly [number, number]>>,
  /**
   * SPEC — how far north of its centre a map with no source of its own has
   * one: far enough that across 10 km of map its crests stay within 6° of
   * east–west, near enough that single precision keeps the ripples' phase.
   */
  DUNE_SOURCE_NORTH_M: 60000,
  /** SPEC — dune crest spacing, metres, and the lee face's share of it. */
  DUNE_M: 110,
  DUNE_LEE: 0.3,
  /** SPEC — the meander's lattice, metres, which also carries the field that fades the dunes. */
  MEANDER_M: 420,
  /** TUNABLE — by how many crest spacings the crests meander, and a finer meander. */
  MEANDER_CYCLES: 1,
  MEANDER_FINE_M: 130,
  MEANDER_FINE_CYCLES: 0.3,
  /** SPEC — the least of their strength the fading field leaves the dunes: a quarter. */
  PATCH_FLOOR: 0.25,
  /** SPEC — ripple spacing, metres; drawn from 8 pixels a ripple, gone at 3. */
  RIPPLE_M: 7,
  RIPPLE_PX: [3, 8] as readonly [number, number],
  /** TUNABLE — the ripple's lee share. */
  RIPPLE_LEE: 0.35,
  /** SPEC — the scour field, metres across, and how many times longer north–south. */
  SCOUR_M: 38,
  SCOUR_STRETCH: 1.8,
  /** SPEC — the grain's two octaves, metres; each whole from 6 pixels, gone at 3. */
  GRAIN_M: 3,
  GRAIN_FINE_M: 1.3,
  GRAIN_PX: [3, 6] as readonly [number, number],
  /** SPEC — the stone scour: deepest gain, reach in radii, and the lee's stretch. */
  STONE_SCOUR_GAIN: 0.7,
  STONE_SCOUR_REACH: 2.2,
  STONE_SCOUR_LEE: 1.6,
  /**
   * SPEC — the noise lattice's side, in lattice points. It repeats every 128:
   * 54 km of meander, 4.9 km of scour field before the second octave's offset,
   * and 384 m of grain, which reads as grain.
   */
  NOISE_SIZE: 128,
} as const;

/**
 * SPEC — docs/art-direction.md "Reading the Sea Floor" (#1103): how far terrain
 * texture may lift a pixel above its fill, as an encoded-space gain. Texture is
 * centred on the fill, so these bound its lit half only; nothing that is not
 * texture lifts at all.
 */
export const TERRAIN_LIFT = {
  /**
   * The whole cap. Set by the loudness ladder (docs/map-visuals.md §5): over the
   * palest fill lifted by 0.19, tritanopia's unselected ring falls under rung
   * 5's floor. The frontend's ladder tests weigh every rung over the lifted
   * palest fill.
   */
  MAX: 0.15,
  /** The bake's share: its relief texture and mottle, together. The silt detail takes the rest. */
  BAKE: 0.05,
} as const;

/** SPEC — docs/systems-depth.md §1. Metres. */
export const DEPTH_BANDS: Record<DepthBand, { min: number; max: number }> = {
  [DepthBand.Shelf]: { min: 0, max: 400 },
  [DepthBand.MidWater]: { min: 400, max: 1800 },
  [DepthBand.Abyssal]: { min: 1800, max: Number.POSITIVE_INFINITY },
};

/**
 * SPEC — docs/systems-echo.md §3. Multiplied into SIG when resolving detection.
 * Below 1.0 masks the emitter; above 1.0 carries them further than open water.
 */
export const PROPAGATION_FACTOR: Record<Biome, number> = {
  [Biome.OpenWater]: 1.0,
  [Biome.ThermalVein]: 0.45,
  [Biome.KelpForest]: 0.55,
  [Biome.AbyssalTrench]: 1.6,
  [Biome.ResonanceField]: 0.7,
  [Biome.CoralRuins]: 0.8,
};

/**
 * Derived — the loudest water on the map. The Echo Layer's broadphase must
 * bound the audible range of a path it has not walked yet, and the only safe
 * bound is "the whole path is trench". Derived so a new biome cannot
 * silently break the bound.
 */
export const MAX_PROPAGATION_FACTOR = Math.max(...Object.values(PROPAGATION_FACTOR));

/**
 * SPEC — docs/systems-echo.md §3 "Scattered water". The one row of the PF
 * table that is not a scalar: Resonance Fields are "0.7, scattered". The 0.7
 * prices *how loud* a path is exactly as any other biome's factor does; this
 * marks the water that also lies about *where* the sound came from.
 *
 * A flag beside the factor rather than a second factor, because scatter is
 * not a loudness. It never moves a tier — a hull in the Fields is heard from
 * precisely as far as PF 0.7 says — it moves the bearing a resolved contact is
 * reported on, and a ping transmitted from inside it returns phantoms. Both
 * are priced in `SCATTER`.
 */
export const SCATTERED_BIOME: Record<Biome, boolean> = {
  [Biome.OpenWater]: false,
  [Biome.ThermalVein]: false,
  [Biome.KelpForest]: false,
  [Biome.AbyssalTrench]: false,
  [Biome.ResonanceField]: true,
  [Biome.CoralRuins]: false,
};

/**
 * SPEC — Standing Wave (docs/systems-echo.md §7, Hadron Knights; docs/factions.md).
 * The Order's unique: two Sounding Spires that pair into a corridor.
 */
export const STANDING_WAVE = {
  /**
   * A second node placed within this range of the first pairs with it.
   * Deliberately the same number as `CONSTRUCTION.BUILD_RADIUS_M` (#372): a
   * node a commander can site off its partner is a node that pairs, so the
   * longest corridor the doctrine describes is also the longest one that can
   * be built. Two constants rather than one alias because the docs state them
   * separately and each can be cited on its own.
   */
  PAIR_RANGE_M: 1500,
  /**
   * PF inside a standing corridor — above every biome's baseline on purpose,
   * the trench axis included. The corridor is a megaphone, not a place, and
   * the whole lesson of Knights mission 2 (docs/mission-standing-wave.md §7)
   * is that it out-carries the loudest water on the map.
   */
  CORRIDOR_PF: 2.0,
  /**
   * Half the corridor's width — how far either side of the line between two
   * paired nodes the PF write and the damage reach.
   *
   * TUNABLE. Half a cell, so the line is one cell of water wide, which is the
   * finest thing the PF grid can draw and the coarsest thing the mission that
   * teaches it can afford: docs/mission-standing-wave.md §11's "nodes set in
   * from the walls leave a gap, and a gap is a road" needs the gap to be at
   * least a cell for the road to exist.
   */
  CORRIDOR_HALF_WIDTH_M: 125,
  /**
   * Hull lost per second by anything standing in a standing corridor.
   *
   * TUNABLE — docs/systems-echo.md §7 and docs/factions.md specify "a line of
   * sonic damage" and price it nowhere. Chosen against the roster's TTK bands
   * (docs/systems-combat.md §9): a Corvette crossing one cell of it at cruise
   * pays about six per cent of its hull, a Corvette that stands in it is gone
   * inside a minute, and a Cruiser inside three. A kill-line is a place you
   * do not stop, not a wall you cannot cross. Applied to every hull and every
   * creature, whoever raised the line — "harming everyone equally, including
   * them" is the mechanic and not a flavour note.
   */
  CORRIDOR_DAMAGE_PER_S: 8,
  /**
   * SPEC — docs/mission-standing-wave.md §8: a node under fire "detunes below
   * 40% of its HP". A paired node under this fraction of its hull reads as
   * sour on the panel; the `build` predicate's `detuned` flag counts them.
   */
  DETUNE_HP_FRACTION: 0.4,
} as const;

/**
 * Derived — the loudest any *cell* can be made, corridor included: the
 * loudest biome or the corridor, whichever is louder. This is the clamp on a
 * modified cell; `MAX_PROPAGATION_FACTOR` stays the biome table's own ceiling
 * and is not raised to meet it.
 *
 * Nothing sizes a search from this number (#372). The Echo pass and every
 * other broadphase bound from `Terrain.peakPf` — the loudest cell actually on
 * the grid right now — so a match with no corridor standing pays nothing for
 * the corridor existing, and one with a corridor pays only while it stands.
 */
export const MAX_MODIFIED_PROPAGATION_FACTOR = Math.max(
  MAX_PROPAGATION_FACTOR,
  STANDING_WAVE.CORRIDOR_PF
);

/**
 * Floor for a modified cell's PF — docs/bestiary.md §4 (Tetherjelly):
 * "floored at 0.05 — sound never stops entirely." Only additive modifiers can
 * reach it; no biome baseline is anywhere near, and a floor of zero would let
 * stacked jelly fields cut holes in the propagation model that the detection
 * maths (a division by perceived loudness) was never asked to survive.
 */
export const MIN_PROPAGATION_FACTOR = 0.05;

/**
 * SPEC (the factors) / TUNABLE (the depth) — docs/systems-echo.md §3.
 *
 * The one row in §3's PropagationFactor table that is not a biome. A biome is a
 * footprint on the sea floor, so it lives in the terrain grid; the thermocline
 * is a horizontal surface in the water column, and that grid has no vertical
 * axis to put it in. It is priced per emitter-listener *pair* from the two
 * endpoint depths — which is the honest model anyway, because a crossing is a
 * property of the pair's vertical geometry and not of the water in any cell.
 *
 * §3 spec'd the factors and never spec'd where the layer sits; see its "Where
 * the layer sits" for why 1,200 m, and why nothing the game seats by default
 * begins a match split across it.
 */
export const THERMOCLINE = {
  DEPTH_M: 1200,
  DUCT_HALF_WIDTH_M: 100,
  ACROSS: 0.3,
  ALONG: 1.2,
} as const;

/** Derived, so the zone test compares against numbers rather than expressions. */
export const THERMOCLINE_DUCT_TOP_M = THERMOCLINE.DEPTH_M - THERMOCLINE.DUCT_HALF_WIDTH_M;
export const THERMOCLINE_DUCT_BOTTOM_M = THERMOCLINE.DEPTH_M + THERMOCLINE.DUCT_HALF_WIDTH_M;

/**
 * The pair factor, indexed `zoneA * 3 + zoneB`.
 *
 * Symmetric by construction: a path is a property of the pair, so the layer
 * hides them from you exactly as much as it hides you from them. Duct-to-
 * outside is 1.0 rather than ALONG, because a sound channel needs both ends
 * inside it — a duct that made you louder to everyone would be a trap rather
 * than a decision.
 */
const THERMOCLINE_ROWS: readonly (readonly number[])[] = [
  // Rows are the emitter's zone, columns the listener's, both in the order of
  // ThermoclineZone: Above, Duct, Below.
  /* Above */ [1, 1, THERMOCLINE.ACROSS],
  /* Duct  */ [1, THERMOCLINE.ALONG, 1],
  /* Below */ [THERMOCLINE.ACROSS, 1, 1],
];

export const THERMOCLINE_PAIR_FACTOR = Float64Array.from(THERMOCLINE_ROWS.flat());

/**
 * Derived — the loudest a path *from* each zone can be, over every listener
 * zone. Row maxima, so a new entry in the table above cannot silently outgrow
 * the broadphase bounds that read this.
 */
export const THERMOCLINE_ZONE_MAX = Float64Array.from(
  THERMOCLINE_ROWS.map((row) => Math.max(...row))
);

/**
 * Derived — the loudest an emitter-listener *pair* can be: the loudest cell
 * times the loudest pair multiplier.
 *
 * **A different question from MAX_PROPAGATION_FACTOR, with a different answer**
 * (1.92 against 1.6). That one bounds a *cell*: it keeps the path walk's
 * early-out honest and clamps hazard-modified PF, and raising it would tax
 * every walk in the match to fix a bound that matters for one depth band. This
 * one bounds a *path*, and is what a broadphase reaching for "the loudest this
 * could possibly be" wants. Conflating them is how contacts go quietly missing.
 *
 * Static, and a bound on unmodified water. The passes themselves read
 * `Terrain.peakPf` in place of the cell ceiling — the live counterpart that
 * rises above it only while a Standing Wave corridor stands (#372).
 */
export const MAX_PATH_PROPAGATION_FACTOR =
  MAX_PROPAGATION_FACTOR * Math.max(...THERMOCLINE_ZONE_MAX);

/**
 * SPEC — docs/systems-echo.md §8. The Hadron Knights' doctrine, as a term in
 * the detection formula.
 *
 * A Knight hull's SIG is multiplied by where the listener stands relative to
 * that hull's own **bow**, and the circle divides into quarters: one ahead, one
 * either beam, one astern. It multiplies into the same product as biome PF and
 * the thermocline pair factor — a fourth term in the arithmetic the game
 * already has, not a second kind of it.
 *
 * **WAKE is derived, not chosen.** docs/audio-direction.md once placed Knight
 * emissions off-axis at *up to −20 dB*, and 0.10 is that figure as a factor.
 * FLANK is the level between, −9.1 dB, which nothing had named. The decibels
 * are arithmetic on the model and nothing the mix renders: a contact carries
 * its tier and never its loudness, so the cone is heard as the tier it earns
 * (docs/audio-direction.md §8, #2238).
 *
 * **The compass average is 0.45** — one quarter at 1.00, two at 0.35, one at
 * 0.10 — which is §8's balance clause. A Knight is an ordinary hull with its
 * loudness *moved*, not a quiet one, and a Knight roster (which does not exist
 * yet) is expected to carry roughly 2.2× a comparable hull's SIG so the two
 * land at parity.
 *
 * **Emitter-side only.** Unlike the thermocline, which is symmetric because a
 * path is a property of the pair, this belongs to the emitter alone: a Knight
 * showing its wake to a listener is quiet to that listener and hears it exactly
 * as well as before. Applying it to the listener's side by symmetry with
 * `thermoclineFactor` is the natural mistake and would be wrong.
 */
export const DIRECTIONAL_SIGNATURE = {
  /** Within 45° either side of the bow. The SIG the hull lists. 0 dB. */
  CONE: 1.0,
  /** 45° to 135°, either beam. −9.1 dB. */
  FLANK: 0.35,
  /** Beyond 135°. −20 dB exactly, and the figure the whole table is solved from. */
  WAKE: 0.1,
  /** Half-angle of the cone, degrees — a quarter of the circle ahead. */
  CONE_HALF_ANGLE_DEG: 45,
  /** Where the flank ends and the wake begins, degrees off the bow. */
  WAKE_HALF_ANGLE_DEG: 135,
} as const;

/**
 * Derived — the sector boundaries as cosines, so the hot loop compares a dot
 * product instead of calling `Math.acos` per pair.
 *
 * Derived from the degrees above rather than written as 0.7071 so the two
 * cannot drift apart, which is the same reason `THERMOCLINE_DUCT_TOP_M` is
 * derived from the layer depth.
 */
export const DIRECTIONAL_CONE_COS = Math.cos(
  (DIRECTIONAL_SIGNATURE.CONE_HALF_ANGLE_DEG * Math.PI) / 180
);
export const DIRECTIONAL_WAKE_COS = Math.cos(
  (DIRECTIONAL_SIGNATURE.WAKE_HALF_ANGLE_DEG * Math.PI) / 180
);

/**
 * Derived — the term averaged over the compass: one quarter of the circle at
 * the cone factor, two at the flank, one at the wake.
 *
 * docs/systems-echo.md §8 states it as 0.45 and calls it the balance clause:
 * "a Knight hull is an ordinary hull with its loudness moved, not a quiet
 * one", so a Knight entry's listed *cone* SIG runs 1/this — about 2.2× — of a
 * comparable generic hull's, and the two land at parity averaged over the
 * compass. The Clarion is solved from it (docs/units.md), and `units.test.ts`
 * holds the roster to it, so it is computed from the sector table rather than
 * transcribed: a table edit that moved the average would otherwise leave the
 * roster quietly out of balance with the model it was solved from.
 */
export const DIRECTIONAL_COMPASS_AVERAGE =
  (DIRECTIONAL_SIGNATURE.CONE + 2 * DIRECTIONAL_SIGNATURE.FLANK + DIRECTIONAL_SIGNATURE.WAKE) / 4;

/**
 * SPEC — docs/systems-echo.md §4. A contact resolves to a tier when the
 * perceived loudness reaches this multiple of the listener's threshold.
 */
export const TIER_THRESHOLD_MULTIPLIER = {
  CONTACT: 1.0,
  BEARING: 1.5,
  CLASSIFICATION: 2.5,
  TRACK: 4.0,
} as const;

/** SPEC — docs/systems-echo.md §5. The big red button. */
export const ACTIVE_SONAR = {
  /** Instant Tier-4 resolution inside this radius, in metres. */
  REVEAL_RADIUS_M: 900,
  /** ...and every enemy listener this far away resolves YOU to Tier 4. */
  SELF_REVEAL_RADIUS_M: 2400,
  /** Omnidirectional SIG emitted by the pinger. */
  EMITTER_SIG: 95,
  /**
   * How long the reveal lasts, seconds — and the SIG with it: one timer,
   * `ActivePing.remainingS`, holds both, so the pinger is loud for exactly
   * as long as its reveal lasts.
   */
  REVEAL_DURATION_S: 3,
  /** SIG contribution to fauna aggro is tripled for a ping. */
  FAUNA_AGGRO_MULTIPLIER: 3,
  /** Offensive incentive so the button is worth pressing. */
  ALLY_ACCURACY_BONUS: 0.2,
} as const;

/**
 * TUNABLE — world-metres the conn view draws per metre of depth
 * (docs/three-layer-ocean.md, Phase 1). 0.22 keeps a full Shelf-to-Abyssal map
 * (~2,600 m of span) inside ~570 world metres of relief: deep trenches read as
 * deep, and the far wall of one still fits under a 55° camera.
 *
 * A look, and on most maps nothing measures through it. In shared for one
 * reader besides the view: on volumetric ground, which is the crater and the
 * Kelp Labyrinth (#2370), separation measures hulls and structures as the view
 * draws them, so what the player sees clear is clear (docs/systems-depth.md §2).
 */
export const DEPTH_VISUAL_M_PER_M = 0.22;

/**
 * Depth as an ordered state. docs/systems-depth.md §2.
 *
 * The *asymmetry* is SPEC and load-bearing — "descent is fast and deafening,
 * ascent is slow and silent" — because it is what makes depth the axis of
 * commitment (§5): a raid that goes deep arrives announced and cannot leave in
 * a hurry. The numbers realising it are TUNABLE; the doc pins the shape only.
 *
 * DESCENT_SIG is a *floor* rather than a replacement value: blowing ballast is
 * the loudest thing a hull does short of an active ping, and it must never
 * make a unit that was already louder somehow quieter. It sits above every
 * cruise SIG in the roster (loudest: Cruiser, 65) and below the ping's 95.
 */
export const DEPTH = {
  /** TUNABLE — direct rise/dive target offset, docs/ui-ux.md §9. */
  CONTROL_STEP_M: 150,
  /** Metres per second while diving. */
  DESCENT_RATE_MPS: 45,
  /** Metres per second while rising — deliberately a third of the descent. */
  ASCENT_RATE_MPS: 15,
  /** Sustained SIG floor while descending. Ascent adds nothing at all. */
  DESCENT_SIG: 72,
  /** Close enough to the ordered depth to count as arrived, metres. */
  ARRIVAL_EPSILON_M: 2,
  /** Shallowest orderable depth: the surface. */
  MIN_M: 0,
  /**
   * Deepest orderable depth — the map floor. TUNABLE, and temporary: it
   * belongs to the map rather than to the ruleset, and moves into map data
   * when authored maps land (see docs/ROADMAP.md, Phase 3).
   */
  MAX_M: 3000,
  /**
   * TUNABLE — docs/systems-echo.md §3, which quotes both figures twice: the
   * phantom paragraph and "Where the layer sits". The depth a hull is
   * delivered at when its spawn names none, by `deliveryDepthM`: the Shelf for
   * a hull rated only for the Shelf, so a PR-1 scout is not born crushing, and
   * Mid-Water for anything rated deeper. A phantom return claims the same
   * figure (#1294), so it lives here once; a retune moves §3's quotes with it.
   */
  DELIVERED_SHELF_M: 300,
  DELIVERED_M: 600,
} as const;

/**
 * SPEC — docs/systems-depth.md §3, the "Baseline PR" column.
 *
 * The depth each navy is born rated for, before it buys, projects or
 * terraforms a single metre. A **floor**, not an override: a hull whose own
 * rating is higher keeps it, because the baseline is where a faction starts
 * rather than where it stops.
 *
 * §3 has published this table since the doc existed and nothing read it, which
 * made four documented depth identities into prose. It is also what makes the
 * Directorate's weakness coherent at all: their PR-3 baseline is the other
 * half of "shallow water poisons them". Without it a Directorate Light Scout
 * is a PR-1 hull that crushes below 400 m and is poisoned above it — a unit
 * with no depth in the entire water column where it is neither dying nor
 * bleeding, which is not a trade-off, it is a hole.
 */
export const FACTION_PRESSURE_BASELINE: Record<Faction, number> = {
  // "Buys access — cheapest refits in the game, but pays for every metre."
  [Faction.Bathyarch]: 2,
  // "Terraforms access — poor refits; they don't survive the deep, they change it."
  [Faction.Pelagia]: 1,
  // "Born to it — no refit needed, free access to the map's richest third."
  [Faction.Directorate]: 3,
  // "Projects access — instant refits paid in Resonance."
  [Faction.Hadron]: 2,
};

/**
 * SPEC (the penalties) / TUNABLE (how fast the hull half lands) — docs/factions.md
 * "Abyssal Directorate → Weakness", docs/systems-depth.md §3.
 *
 * "Shallow water poisons them": −20% speed and −15% HP above 400 m. The speed
 * half is a straight multiplier. The hull half is a **bleed with a floor**
 * rather than a max-HP debuff, because a hull that loses 15% the instant it
 * crosses a line gives the player nothing to read — a bar draining while a
 * fleet loiters shallow says *leave* in a way a step change does not. It is
 * also the only reading of "poisons" that is a poison.
 *
 * The 400 m line is deliberately not restated here. It is DEPTH_BANDS' Shelf /
 * Mid-Water boundary, and the test is `depthBandFor() === Shelf`, so moving the
 * band moves the penalty with it.
 */
export const DIRECTORATE_SHALLOW = {
  /** Movement speed multiplier while above the Shelf line (-20%). */
  SPEED_MULTIPLIER: 0.8,
  /**
   * Hull floor as a fraction of max. The bleed stops here, which is what makes
   * the penalty a cost rather than a countdown: shallow water can take 15% of a
   * Directorate hull and never the sixteenth percent, so it can never kill.
   */
  HULL_FLOOR: 0.85,
  /**
   * TUNABLE — seconds a full hull takes to reach the floor. Sized so a raid
   * above the line feels it and survives it: the Directorate can strike shallow
   * and pull out having paid, which is the trade the doc describes. Fast enough
   * that loitering is punished, slow enough that crossing is not.
   */
  BLEED_S: 20,
} as const;

/**
 * Derived, so the rate and the floor cannot drift apart — a fraction of max
 * hull per second. Retuning BLEED_S retunes the rate and nothing else.
 */
export const DIRECTORATE_SHALLOW_BLEED_PER_S =
  (1 - DIRECTORATE_SHALLOW.HULL_FLOOR) / DIRECTORATE_SHALLOW.BLEED_S;

/**
 * SPEC — docs/systems-depth.md §2 "The other end of the column", docs/world.md
 * "The Lid". The sour top of the ocean: universal, faction-blind, and — unlike
 * the Directorate's shallows — allowed to kill, because the Salinity Collapse
 * was not a tax. The boundary depth is the world's (~150 m, stable for two
 * centuries); grace, rate and recovery are TUNABLE, and the doc pins the
 * mirror-with-crush design rather than the numbers.
 */
export const LID = {
  /** Depth of the sour boundary, metres. Shallower than this is the Lid. */
  DEPTH_M: 150,
  /** TUNABLE — seconds a hull may hold in the Lid before the water bites. */
  GRACE_S: 20,
  /** TUNABLE — unhealable bleed past the grace: fraction of max hull per second. */
  BLEED_FRACTION_PER_S: 0.01,
  /** TUNABLE — seconds of clean water below the Lid to win the full grace back. */
  RECOVERY_S: 30,
} as const;

/**
 * Derived — grace seconds recovered per second below the Lid, so bobbing along
 * the boundary spends more grace than it buys. Retuning RECOVERY_S retunes
 * this and nothing else.
 */
export const LID_GRACE_RECOVERY_PER_S = LID.GRACE_S / LID.RECOVERY_S;

/**
 * SPEC — docs/systems-depth.md §2, docs/mission-sorrowgate.md §9 (#1271): how
 * far below the Lid closing rock keeps its floor, metres. Rock is a ceiling
 * below its floor, and a hull inside it deeper than the floor is lifted at the
 * ascent rate; with the floor at the surface that lift carried a hull caught
 * under a closing span into the Lid and killed it.
 */
export const SOLID_LID_MARGIN_M = 50;

/** Derived — the floor closing rock keeps: 200 m, below the Lid's 150 m. */
export const SOLID_FLOOR_M = LID.DEPTH_M + SOLID_LID_MARGIN_M;

/**
 * SPEC — docs/systems-depth.md §2 "Steering along the ground". Floor-following
 * is engaged by a move that ends on the ground (#1132): how near the floor its
 * depth must be to count, and the clearance held above the local floor once it
 * does. The clearance sits comfortably above DEPTH.ARRIVAL_EPSILON_M so station
 * keeping cannot chatter against the arrival snap.
 */
export const FOLLOW_FLOOR = {
  /** TUNABLE — metres held above the seabed while following. */
  CLEARANCE_M: 30,
  /**
   * TUNABLE — a move whose depth is within this many metres of the floor at
   * its point is a move onto the ground, and follows it. A click on the ground
   * orders the floor itself; this is what lets a click on the focus plane just
   * above it mean the same thing.
   */
  ENGAGE_WITHIN_M: 100,
  /**
   * TUNABLE — how much shallower water has to be to cost a follower's route twice as much, metres
   * (docs/systems-depth.md §2, "It climbs as late and as little as it can"; #2409).
   */
  SHALLOW_DOUBLES_M: 250,
} as const;

/**
 * The SIG meter's colour stops — SPEC, docs/ui-ux.md §3, "Colour stops".
 *
 * Here rather than in the client because the *red* stop stopped being a
 * drawing decision the moment the server had to raise a crossing event on it
 * (#623): §3's "when a unit crosses into the red band, the meter flashes once
 * and the contact log records it" is one sentence about one threshold, and the
 * flash is drawn on the client while the record is a fact only the simulation
 * can state. Two literal 65s, one per package, is the arrangement CLAUDE.md
 * names as belonging in shared.
 *
 * The values are §3's and are unchanged by the move. What the stops are
 * measured *against* was the open design call on #623 and is settled: **the
 * SIG meter is a fleet instrument with §3's fixed 30/65 stops.** It does not
 * recolour against a mission's `silenceCeilingSig` and it is not measured
 * against anything but the 0-100 scale, so §3's "Value shown" and "Colour
 * stops" rows stand exactly as written.
 *
 * A mission's own ceiling is a different instrument and lives in a different
 * place: `EchoSnapshot.boundSig` carries what a silence order reads and what
 * it holds that reading to, and the objectives panel draws it beside the
 * order. The two measure different sets on purpose — the meter everything the
 * player owns, the order the one role it binds — which is why neither is
 * expressible as a recolouring of the other.
 */
export const SIG_BANDS = {
  /** Below this a hull is green: quiet enough that nothing is listening hard. */
  AMBER: 30,
  /** At or above this a hull is red, and crossing into it is an event. */
  RED: 65,
  /**
   * The meter's second line counts hulls *over* this — §3's "`n units · m
   * loud` where loud means SIG > 60 — the number that predicts trouble".
   *
   * Five below the red stop, and strictly greater rather than at-or-above, so
   * the count leads the colour: a hull at 61 is already in the tally while the
   * bar is still amber, which is what makes the line a prediction rather than
   * a second reading of the bar.
   */
  LOUD: 60,
} as const;

/** SPEC — docs/systems-echo.md §6. */
export const SILENT_RUNNING = {
  /** Movement speed multiplier while silent (-45%). */
  SPEED_MULTIPLIER: 0.55,
  /** Pelagia pay only -20%. See docs/factions.md. */
  PELAGIA_SPEED_MULTIPLIER: 0.8,
  SIG_MIN: 3,
  SIG_MAX: 8,
  /** Breaking silence to fire is the loudest moment of an ambush. */
  BREAK_SILENCE_SIG_SPIKE: 40,
  BREAK_SILENCE_DURATION_S: 2,
} as const;

/**
 * Engine off — the state below Silent Running. docs/systems-echo.md §6.
 *
 * Silent Running trades weapons for quiet; this trades *movement* for it. A
 * third posture rather than a second flag on the first: it is read by movement
 * and by acoustics, and it is the one state in which a hull is not under power
 * at all.
 *
 * **SIG_FACTOR is a factor on the Silent Running figure, not on idle**, and
 * that is the whole reason the state is coherent. Derived from the quieter of
 * the two postures a hull can already reach, "below silence" holds for every
 * hull in the roster by construction — a Cruiser's engine-off figure is 3.8
 * against the 7.6 it runs silent at, and stays below it whatever the roster
 * does to idle SIG later. A factor on *idle* would have put the same Cruiser
 * at 13.8, louder than the silence it is supposed to sit under, and the bug
 * would have been four correct numbers and one wrong hull.
 */
export const ENGINE_OFF = {
  /** Half of what the hull manages with its drive still turning. */
  SIG_FACTOR: 0.5,
  /** Nothing in the water is truly silent; a hull at rest is still a shape. */
  SIG_FLOOR: 1,
} as const;

/**
 * A commander's one authored act — docs/characters.md, the seven *Commander
 * ability* entries (Varr-Kest, Osk, Marr, Anholt, Korrin, Adze, Sull), of which
 * Marr's is the only one with a mechanism behind it. These are campaign
 * abilities — the act a mission hands its commander — and not hero-unit kit:
 * skirmish picks a navy, never a commander, and characters.md stopped claiming
 * otherwise in #416.
 *
 * Here rather than in a mission literal for the rule `CLAUDE.md` states about
 * both: a mission's authored figures (a sounding's 400 m, a row's ceiling) live
 * in the literal because they are one mission's arithmetic, and these are not —
 * `characters.md` states Convocation's radius, its bonus and its duration as
 * facts about *Ysolde Marr*, which every mission she commands would have to
 * agree with. A second Commune mission that authored 2,100 m would not be a
 * tuning decision; it would be a different woman.
 *
 * What is *not* here is the SIG the act broadcasts. That figure is
 * docs/mission-convocation.md §4's — "every bell at once is authored at SIG 70",
 * and the word is the document's — because what a convocation costs is a fact
 * about the terrace it is rung on, and the same bell on a plateau with three
 * rows is a different invoice. It stays in the literal, beside the walk it
 * rings.
 */
export const COMMANDER_ABILITY = {
  /**
   * SPEC — docs/characters.md, Marr: "All Commune units within 2,000 m gain
   * +25% speed and immunity to Silent Running penalties for 15 s. Usable once
   * per match."
   */
  CONVOCATION_RADIUS_M: 2000,
  CONVOCATION_SPEED_MULTIPLIER: 1.25,
  CONVOCATION_DURATION_S: 15,
} as const;

/**
 * Ordnance — docs/systems-combat.md.
 *
 * The combat doc's §3 table is the acoustic contract for everything a weapon
 * puts in the water, and it is SPEC: a weapon in this game is differentiated by
 * *loudness, direction and delivery* rather than by a damage type, so these
 * numbers are the mechanic and not a tuning of it.
 *
 * The rule the whole group answers to is §1's second: **nothing lethal is
 * inaudible**. A torpedo runs at SIG 60 for its entire twenty seconds, which is
 * louder than every cruise SIG in the roster — that is what makes a short
 * time-to-kill survivable rather than arbitrary, and it is asserted by test
 * rather than left as an intention. §9.5 goes one step further and prices the
 * seconds: every band is also a count of Echo snapshots, and the verbs a
 * player can use inside them are listed against it. `combatBeat.test.ts`
 * measures those counts by playing the fights out.
 */
export const ORDNANCE = {
  /** SPEC — §5. The alpha-strike weapon, and the reason silence is a defence. */
  TORPEDO: {
    /** Sustained SIG of a running torpedo. §3. */
    SIG_RUNNING: 60,
    /** Burst added at the launcher on release. §3. */
    LAUNCH_SIG: 25,
    /** Metres per second — faster than every hull in the roster. §5. */
    SPEED_MPS: 160,
    /** Seconds before it goes inert. 20 s x 160 m/s is the 3,200 m run. §5. */
    RUN_TIME_S: 20,
    /** Full angle of the seeker's forward cone, degrees. §5. */
    SEEKER_CONE_DEG: 60,
    /** Baseline seeker sensitivity. Factions differ — §11. */
    SEEKER_HYD: 50,
    /**
     * §5, and §9's band: a Corvette survives one, wounded, and dies to two; a
     * Cruiser survives three and dies to four.
     *
     * Was 700 — one hit on a Corvette — until #463 asked what a player could
     * *do* between hearing a torpedo and losing the hull to it. A one-hit
     * kill gave the defender verbs (decoy, dive, silence, a mine astern) and
     * no reason to learn them: get one wrong and the fight was over before the
     * next snapshot. Half the damage keeps the torpedo the alpha-strike weapon
     * — two of a magazine of two still delete a Corvette — and makes the first
     * hit a lesson rather than an obituary.
     */
    DAMAGE: 350,
    /** §5 — one or two gun cycles kill it, if the gun is free. */
    MAX_HP: 40,
    /** Torpedoes aboard a launcher. Scarcity is the class identity. §5. */
    MAGAZINE: 2,
    /** TUNABLE — §5 puts rearm at a Bastion or Foundry, at this reach. */
    REARM_RANGE_M: 300,
    /** TUNABLE — seconds per torpedo taken aboard. §5. */
    REARM_TIME_S: 15,
    /**
     * TUNABLE — how sharply it can turn, degrees per second.
     *
     * Not decoration: at 160 m/s this is a turn radius of about 150 m, so a
     * hull that breaks across the seeker's nose late can make it overshoot.
     * A torpedo that turned instantly would be a hitscan weapon with travel
     * time, and §2's counter cycle needs it to be dodgeable as well as
     * decoyable.
     */
    TURN_RATE_DEG_S: 60,
    /** TUNABLE — metres per second it changes depth to follow a target. */
    DEPTH_RATE_MPS: 60,
    /** TUNABLE — proximity fuse margin beyond the target's own hull radius. */
    FUSE_MARGIN_M: 25,
    /**
     * Seconds between seeker re-evaluations.
     *
     * Deliberately the Echo Layer's own beat (1 / SIM.ECHO_HZ): a seeker is a
     * detection pass, detection is the expensive thing in this simulation, and
     * a torpedo has no more right to resolve the world at 60 Hz than a player
     * does. It also means a decoy deployed now is heard by the seeker within
     * the same 200 ms window a listener would have taken to notice it.
     */
    SEEKER_INTERVAL_S: 0.2,
    /** TUNABLE — seconds between wake marks laid along the run. */
    WAKE_MARK_INTERVAL_S: 1,
    /** TUNABLE — intensity each of those adds. A wake is faint by design. */
    WAKE_MARK_INTENSITY: 0.05,
  },

  /**
   * SPEC — §5. The decoy, and the reason a seeker re-acquires every pass.
   *
   * A noisemaker works by being **louder than the hull it protects** — SIG 70
   * against a Cruiser's 65 — which is also its whole cost: it is real noise at
   * your real position, so saving the hull spends the formation's quiet. Every
   * other listener on the map hears it too.
   */
  NOISEMAKER: {
    /** Sustained SIG for its short life. §3. */
    SIG: 70,
    /** Seconds it stays loud. §5. */
    DURATION_S: 8,
    /** Seconds before the same hull can deploy another. TUNABLE. */
    COOLDOWN_S: 20,
    /** TUNABLE — how far behind the hull it is released, metres. */
    DEPLOY_OFFSET_M: 60,
  },

  /**
   * SPEC — §5, "A screen, laid". The same emitter used as a weapon.
   *
   * Not a second `OrdnanceKind`: a laid decoy *is* a noisemaker, and has to be,
   * or a seeker would have to learn which decoys to believe. What differs is
   * who fires it and what it is asked to pretend, and both figures follow from
   * that.
   *
   * **Quieter and longer than the countermeasure**, which reads backwards until
   * you ask what each lie is for. A countermeasure must out-shout its own hull
   * for a few seconds to break a lock, so it is 70 for 8. A laid decoy must be
   * mistaken for a *hull* for as long as an approach takes, so it is 45 for 25
   * — 45 being the roster's cruise band, between a Corvette's 28 and a
   * Cruiser's 65. A decoy at 70 would announce itself as ordnance; one at 12
   * would be beneath notice. The lie has to be plausible, not loud.
   */
  LAID_DECOY: {
    /** Sustained SIG — inside the roster's cruise band, on purpose. */
    SIG: 45,
    /** Seconds it stays loud. Long enough to cover an approach. */
    LIFETIME_S: 25,
    /** Decoys aboard a Weaver (docs/units.md). */
    MAGAZINE: 3,
    /**
     * Seconds between lays, so a magazine strings out along the track rather
     * than arriving as one event. Three lays take 6 s, which at the Weaver's
     * 75 m/s is 450 m of screen — a front, not a point.
     */
    INTERVAL_S: 3,
  },

  /**
   * SPEC — §5. Point defence: a gun choosing to shoot at ordnance.
   *
   * "Not a shield; a gun *choosing*" — every cycle spent on a torpedo is a
   * cycle not spent on the hull that launched it, which is what keeps a
   * saturation volley a real answer to it.
   *
   * §5 also carries the rule about orders, and §11.5 the carve-out that makes
   * it consistent: inside this radius a standing attack order does not switch
   * point defence off, because §11.5's "an ordered target still overrides" is
   * about acquisition and a running torpedo is not an acquisition (#617).
   */
  POINT_DEFENCE: {
    /** Terminal range at which a gun may engage inbound ordnance. §5, §11.5. */
    RANGE_M: 250,
  },

  /**
   * SPEC — §6. The detection formula pointed backwards.
   *
   * A mine does not emit and then wait to be found; it **listens, and waits for
   * you to be loud**. That inversion is the third pole of the weapon triangle:
   * silence walks through a minefield and a committed push does not. A
   * running torpedo is the loudest committed thing in the water, so it trips
   * mines too (§6, #463) — which is what makes a mine dropped astern the
   * hull-sized answer to the alpha strike.
   *
   * See `MINE_TRIGGER_LOUDNESS` below for the derivation, which is the
   * interesting part — the trigger is *solved* from two behaviours the doc
   * fixes, not chosen and hoped over.
   */
  MINE: {
    /** SIG while armed — the powered-down band. §3. */
    SIG_ARMED: 2,
    /** Burst on detonation. §3. */
    SIG_DETONATION: 90,
    /** Sustained SIG at the layer while a mine arms. Construction-grade. §6. */
    SIG_LAYING: 55,
    /**
     * Seconds a mine takes to arm, and that the laying hull broadcasts for. §6.
     *
     * Was 10 s. Shortened (#463) so a mine dropped astern is an answer to a
     * torpedo: a seeker passes the drop point `distance / 160` seconds after
     * the drop, so at 10 s nothing launched from inside 1,600 m — every
     * launch that can actually catch a running hull — met an armed mine. At
     * 3 s the drop works against anything still 480 m or more astern, which
     * is the read §9.5 asks the defender to make. A field of twelve is now laid
     * in 36 s of construction-grade broadcast rather than 120, which is the
     * price §6 pays for it and says so.
     */
    ARMING_S: 3,
    /** It hears out to here, and no further. §6. */
    TRIGGER_RADIUS_M: 150,
    /** Damage at the centre of the blast. §6. */
    DAMAGE: 300,
    /** ...falling linearly to zero at this radius. §6. */
    BLAST_RADIUS_M: 200,
    /** Live mines one player may hold. §6. */
    CAP_PER_PLAYER: 12,
    /** Seconds an armed mine survives before it is scuttled. §6. */
    LIFETIME_S: 300,
    /** Seconds between a mine re-checking what it can hear. TUNABLE. */
    SENSE_INTERVAL_S: 0.2,
    /**
     * Seconds a detonation keeps ringing, TUNABLE.
     *
     * Long enough for the Echo Layer to resolve it at least once: the pass runs
     * at SIM.ECHO_HZ, so an event that existed for a single 60 Hz tick would
     * carry a SPEC'd SIG of 90 that no listener in the game could ever hear.
     * The bang outliving the bomb by half a second is also simply true.
     */
    DETONATION_ECHO_S: 0.6,
    /**
     * The SIG the trigger is calibrated against — a Corvette at cruise.
     *
     * Written here rather than imported from the roster so this module stays
     * dependency-free, and guarded by a test that fails if the roster moves:
     * a trigger calibrated against a hull that no longer emits this much would
     * be a derivation from a number nobody could find.
     */
    TRIGGER_REFERENCE_SIG: 28,
  },

  /**
   * §8. The weapon that crosses depth bands.
   *
   * The cross-band *role* is SPEC and the numbers are TUNABLE, per §8. It
   * travels only in depth — it is dropped, not thrown — at the standard
   * descent and ascent rates from `DEPTH`, which are deliberately not
   * re-authored here: that asymmetry is docs/systems-depth.md's to own, and a
   * second copy of it would eventually disagree.
   *
   * This is the shallow factions' answer to the PR-3 sanctuary: a Directorate
   * hull below you is safe from guns and not from ordnance that falls.
   */
  DEPTH_CHARGE: {
    /** §8. */
    DAMAGE: 200,
    /** §8 — and the blast is measured in three dimensions, unlike a mine's. */
    BLAST_RADIUS_M: 180,
    /** Burst at detonation depth. §3. */
    SIG_DETONATION: 85,
    /** Sustained while it falls. Audible: the defender hears it coming down. */
    SIG_FALLING: 30,
    /**
     * Seconds before an un-detonated charge is scuttled — a fuse-failure
     * backstop, and **derived so it can never be shorter than the fall**.
     *
     * Sized against the **ascent** rate, which is the slow direction and
     * therefore the worst case. §8 says a charge is "dropped (or floated) into
     * the band above or below", and floating is the half that nearly did not
     * work: two drafts of this number were too short. A flat 30 s could not
     * reach the Abyssal band going down; deriving it from the descent rate gave
     * 91 s, which is still two seconds less than the 93 s a charge needs to
     * float up one band. Both failures looked identical from the outside — the
     * charge simply never arrived.
     *
     * Long, and harmlessly so: this is a fuse-failure backstop, not a travel
     * budget. A charge that reaches its set depth detonates there, and one that
     * cannot is imploding rather than idling.
     */
    LIFETIME_S: Math.ceil((DEPTH.MAX_M / DEPTH.ASCENT_RATE_MPS) * 1.35),
    /** Burst at the launcher on release. TUNABLE. */
    LAUNCH_SIG: 20,
    /** Seconds the detonation keeps ringing — see the mine's note. */
    DETONATION_ECHO_S: 0.6,
    /** Seconds before the same hull can drop another. TUNABLE. */
    COOLDOWN_S: 12,
  },
} as const;

/**
 * Per-faction combat doctrine — docs/systems-combat.md §11, docs/factions.md.
 *
 * Four traits, one per navy, and each is an argument about sound rather than a
 * stat bonus wearing a faction's colours. That is the bar `CLAUDE.md` sets for
 * a faction trait existing at all, and it is why these are here rather than in
 * the roster: they are doctrine, and doctrine belongs beside the rules it bends.
 *
 * Everything absent from a table below falls back to the general case, so a
 * faction with no entry is not penalised — it simply has no opinion.
 */
export const FACTION_COMBAT = {
  /**
   * SPEC — §11 and docs/factions.md: "+12% damage while SIG > 60."
   *
   * Reads the hull's *live* signature rather than a stat, so the Consortium
   * turns this on by being loud — descending, firing, working, or standing in a
   * storm. It is the one damage bonus in the design that a player switches on
   * by accepting a cost, which is the whole of the Klaxon doctrine: they win by
   * being found and being fine about it.
   */
  KLAXON: {
    FACTION: Faction.Bathyarch,
    SIG_THRESHOLD: 60,
    DAMAGE_MULTIPLIER: 1.12,
  },

  /**
   * SPEC — §3 and §11. The Knights fight with energy weapons, and an energy
   * discharge is the quiet class: +10 burst against the kinetic +25.
   *
   * A faction modifier rather than a per-hull stat because it *is* a faction
   * fact — the Order builds resonance weapons, whatever it hangs them on, and
   * a Knight-rigged Corvette discharges exactly as the Order's own Clarion
   * does. It replaces the hull's
   * own firing burst rather than scaling it, so a Knight discharge is quiet in
   * absolute terms and not merely quieter than it would have been.
   */
  ENERGY: {
    FACTION: Faction.Hadron,
    FIRING_SIG: 10,
  },

  /**
   * SPEC — §11: the Directorate's torpedoes carry "the best mobile ears in the
   * game, miniaturised".
   */
  SEEKER_HYD: {
    [Faction.Directorate]: 70,
  } as Partial<Record<Faction, number>>,

  /**
   * TUNABLE — §11 makes the Commune the mine faction: "grown, living mines,
   * cheaper and more of them".
   */
  MINE_CAP: {
    [Faction.Pelagia]: 18,
  } as Partial<Record<Faction, number>>,
} as const;

/**
 * TUNABLE — how loud a piece of acoustic residue is, and how it merges.
 *
 * Echo Marks are priced through the same propagation model as everything else
 * (docs/systems-echo.md §7): a mark is an emitter whose SIG is its intensity
 * times the figure below, so a mark in a Thermal Vein is as hard to find as a
 * unit in one. Anything else would make residue a second, parallel detection
 * system that biomes did not apply to.
 *
 * The SIG figures are low on purpose, and the rule behind them is that
 * **residue is always quieter than the thing that made it**. An idle Corvette
 * is audible to a Light Scout at roughly 3.3 km; the echo of a destroyed
 * building reaches about 2.5 km, and a battle site under 2 km. A mark must be
 * findable by a scout that *goes there* and invisible to one that does not —
 * the doc calls this "the scouting economy", and it stops being one if the map
 * announces every fight to every base.
 *
 * The first draft had these at 32/46, which made the echo of a fight carry
 * further than the ships that fought it. That is not faint residue; that is a
 * second, louder detection system.
 */
export const ECHO_MARKS = {
  /** SIG a fresh battle site radiates at full intensity. ~1.9 km to HYD 70. */
  BATTLE_SIG: 12,
  /** A destroyed structure: bigger event, longer memory, ~2.5 km. */
  DESTROYED_STRUCTURE_SIG: 18,
  /**
   * Ceiling for the industrial hum.
   *
   * docs/economy.md §5 wants a listener to "estimate income within roughly
   * ±20% without ever seeing a structure", so the hum has to be loud enough to
   * find and its intensity has to mean something. It is capped below a
   * destroyed structure because an economy is a state, not an event.
   */
  HUM_SIG: 14,
  /**
   * A torpedo wake — the faintest residue there is, ~1.2 km to HYD 70.
   *
   * Quieter than a battle site because a wake is disturbed water rather than an
   * event: it should be readable by a scout that crosses the track and
   * invisible to one a kilometre off it, or the map would draw every torpedo
   * run for everybody and §12's inference stops being work.
   */
  TORPEDO_WAKE_SIG: 8,
  /**
   * Intensity one delivered cargo adds to the hum, as a fraction of full.
   *
   * Throughput, not existence: a refinery nobody hauls to is quiet, and
   * throttling to Trickle collapses the hum within seconds because the
   * deposits stop arriving. That is the counter-play docs/economy.md §5
   * promises, and it falls out of hooking this to the deposit rather than to
   * the building.
   */
  HUM_PER_DELIVERY: 0.5,
  /**
   * Seconds an unreinforced hum survives before the mark is dropped, and — at
   * a third of that — the time constant its level bleeds away on.
   *
   * The two together are what make the hum a measurement of a *rate*. It is a
   * leaky integrator: deliveries push the level up, time bleeds it down, and
   * where it settles is throughput. With the tau at 15 s, one harvester on a
   * forty-second round trip rests near 0.2 and four on a ten-second one rest
   * near 0.75, which is the spread §5 needs for "estimate income within
   * roughly ±20% without ever seeing a structure".
   */
  HUM_DECAY_S: 45,
  /**
   * Below this, a mark is dropped rather than kept as an inaudible entry.
   *
   * The residue read walks a path integral per mark per listener inside the
   * 2 ms Echo budget (#90, #106), so a mark radiating 0.3 SIG is pure cost.
   */
  MIN_AUDIBLE_INTENSITY: 0.02,
  /**
   * Marks of one kind within this radius reinforce rather than accumulate.
   *
   * Without it a long fight leaves hundreds of overlapping marks and the
   * residue layer becomes both a performance problem and an unreadable smear.
   */
  MERGE_RADIUS_M: 320,
  /** Hard cap on live marks, so a pathological match cannot unbound the pass. */
  MAX_MARKS: 256,
} as const;

/**
 * The Hadron tithe — docs/economy.md §6.
 *
 * "Knights take a tithe: fixed periodic income from each chapter-house,
 * independent of extraction, plus crystal cut at unmatched efficiency."
 *
 * **Flat, not per-structure**, and that is forced rather than chosen. §6's next
 * sentence is that they are "the only faction whose economy does not scale
 * with map control", and an income paid per Sounding Spire would scale with
 * exactly that. The chapter-houses are the Order's nine home institutions in
 * Resonance Fields (docs/factions.md), not battlefield buildings: they tithe to
 * the Order, the Order funds the expedition, and taking ground does not change
 * the stipend. It stops when the Bastion falls, because that is the expedition
 * ending rather than the Order's income drying up.
 */
export const HADRON = {
  /**
   * Nodules per second, paid while a Knight commander's Bastion stands.
   *
   * TUNABLE, and set by measurement rather than by taste. §6 makes their
   * economy "the thinnest in the game" and §9 makes their ceiling low and
   * their win condition early, so this has to be a floor that does not fall
   * rather than an income that competes.
   *
   * Swept against a Consortium opponent, three seeds each, reading gross
   * income per minute (Hadron against Consortium):
   *
   *     0.0/s ->  29 v 275      1.5/s -> 165-181 v ~276
   *     0.5/s ->  59 v ~280     2.0/s -> 148-176 v ~275
   *     1.0/s ->  89 v 283
   *
   * 1.5 looked like the knee there and was wrong, for a reason worth keeping:
   * **a flat income is proportionally larger in a poorer game.** That sweep is
   * a duel, where the field earns about 275 a minute. The four-faction
   * baseline earns 165, so the same 90-a-minute tithe took the Knights to 177
   * — the *richest* faction on the map, which flatly contradicts §6's
   * "thinnest economy in the game". Calibrating a flat number against a single
   * matchup is how you ship that mistake.
   *
   * At 1.0 they land on 108 in the four-faction baseline: the poorest of the
   * four (against 191, 178 and 145) and well clear of the 65 they starved at,
   * which is what §6's "thinnest economy in the game" should look like. Their
   * win rate comes out level with the two richest factions, and the guard-rail
   * reads held at 66% of the field's income across long matches — a floor,
   * not a competitor.
   *
   * The step from 0.5 to 1.0 is superlinear, and that is the mechanism §6
   * describes: it is the point where the budget covers a hull, and a hull
   * earns. "Their economy is really a budget, spent once."
   */
  TITHE_PER_S: 1,
  /**
   * SPEC — §6: crystal "cut at unmatched efficiency (2.2x everyone else's
   * yield per node)".
   *
   * Per *node*, so the field depletes by what was cut and the Knights bank
   * 2.2x the value of it. A better cut, not faster mining — which also keeps
   * the Abyssal round trip exactly as expensive for them as for anybody, and
   * that trip is the whole reason crystal is worth having.
   */
  CRYSTAL_YIELD_MULTIPLIER: 2.2,
  /**
   * SPEC — §6: the haulers are not an industry. Nodules are banked at half
   * the field's yield per load, applied at the deposit exactly as the crystal
   * premium is, so the field depletes by the full cut and the Order keeps
   * half. The tithe was calibrated in a baseline where nobody's haulers lived
   * long enough to matter (#440); once matches decided, tithe plus a full
   * extraction economy made the Knights the richest navy on the map and an
   * 80–100% duel winner against every other (#454). This is where "30,000
   * people cannot run an industrial base" becomes a number.
   */
  NODULE_YIELD_MULTIPLIER: 0.5,
} as const;

/**
 * Bloom-share — docs/systems-flora.md §2, docs/economy.md §6.
 *
 * "Plateau blooms yield continuously, without a harvester loop, provided the
 * plateau is theirs." The tithe's idea anchored to ground
 * (docs/mission-tend.md §13): no drive-mine-haul-deposit cycle, no throttle,
 * no cargo — a bed pays while a live Commune hull *tends* it, and stops the
 * tick it is untended. "Held" is tended, not possessed (docs/mission-tend.md
 * §4): a hull driven off, killed, running silent or with its drive cut stops
 * the share, because either posture stops the work (docs/systems-echo.md §6;
 * for silence, docs/mission-tend.md §3: "SIG falls to single digits, the
 * share stops accruing").
 *
 * **There is no rate here, and that is the point of the fold.** Bloom-share
 * paid a flat 0.8 nodules a second out of authored map data with no supply
 * behind it — a tap. §2 re-founds it: a bloom node *is* a kelp bed, what it
 * yields is Biomass, and what it yields is the **interest, never the
 * principal** — up to what the bed regrows and no more, so it never depletes
 * and never thins its own cover. The number therefore lives in
 * `FLORA.REGROWTH_PER_MIN` where the regrowth does, and a second copy of it
 * here would be the one thing this file exists to prevent. In Healthy water
 * that is 9.6 Biomass a minute per tended bed.
 *
 * The balance guard-rail (docs/systems-echo.md §10) prices the exposure
 * rather than the rate: bloom beds are *surface plateau* ground — Shelf band,
 * where everyone can see them and almost anyone can reach them — so the
 * quietest faction earns its living on the most reachable ground on the map.
 * maps.test.ts holds authored nodes to that band, because the exposure is the
 * mechanic. Folded onto the crop, that guard-rail gets sharper: the ground
 * they earn on is now also the cover they hide in, so a raid on a Commune
 * plateau takes their income and their concealment in the same act.
 */
export const BLOOM_SHARE = {
  /**
   * How close a hull must stand to tend a bed, metres — and, since the fold,
   * the bed's own radius. TUNABLE.
   *
   * One circle rather than two: a garden is the ground you stand in, and a
   * tend radius that did not match the bed would mean either kelp nobody can
   * reach or income from outside the field paying it.
   *
   * The circle is horizontal, like the Echo Layer's own geometry, but the
   * *share* is not: `bloomShare.ts` also requires the tender to be in the
   * Shelf band. This radius used to carry the argument that it did not need
   * to — the Shelf is 400 m of water at most, so a column check would price
   * nothing the ground already priced — and #577 found the hole in it. A bed
   * is 400 m of radius; a plateau is whatever the map authored, and the
   * Ventfront Divide's gardens are 500 m shelves over a 2,600 m gap. Half of
   * each bed is deep water, and a hull hanging in it was paid the same share
   * as one standing in the open on the plateau.
   */
  TEND_RADIUS_M: 400,
} as const;

/**
 * Scuttling — docs/game-identity.md "Match Structure".
 *
 * The second way a commander leaves a match. Killing a Bastion is the first
 * and the one the game is about; this is the rule that stops a commander who
 * has already lost — no harvester, no queue, no bank, no income — from
 * standing in the water for the rest of the clock because nobody has got
 * around to finishing them.
 *
 * The doc states the window and states why it is a window rather than an
 * instant: the position has to be a state, not a frame. Everything else the
 * rule reads is the simulation's own (a harvester is alive or it is not), so
 * this is the only number the rule needs.
 */
export const CONCESSION = {
  /**
   * SPEC — docs/game-identity.md: the position must hold continuously for
   * sixty seconds of match time before the crew scuttles.
   */
  WINDOW_S: 60,
} as const;

/**
 * Match lifecycle — docs/tech-stack.md.
 *
 * TUNABLE. The one number with an argument behind it is the reconnection
 * grace window: long enough to survive a dropped connection or a browser
 * refresh, short enough that a match is not held hostage by someone who has
 * closed the tab and gone to lunch.
 */
export const LIFECYCLE = {
  /** Seconds a dropped player keeps their slot and their fleet. */
  RECONNECT_GRACE_S: 90,
  /**
   * Seconds without a snapshot, in a live match, before the client says the
   * signal is lost (#2242). Snapshots come at `SIM.ECHO_HZ`, so this is twenty
   * of them missed: past the second or two a phone's link stalls for.
   */
  STALL_NOTICE_S: 4,
  /**
   * Seconds without a snapshot before the client lets go of a socket that still
   * claims to be open, and reconnects to its seat.
   *
   * Over the notice, so a link that was only slow keeps its socket. And over
   * the six to nine seconds the server's own pings take to end a socket that
   * does not answer (every 3 s, two missed): until then it still seats the old
   * one and holds a retry waiting. That is also when the grace above starts, so
   * this stays far inside it, and a client that has lost its signal tries for
   * its seat this much longer than the grace (#2538).
   */
  STALL_DROP_S: 10,
  /**
   * Players a lobby needs before it will start.
   *
   * One, not two, and deliberately. It was written when there was no AI
   * opponent and a solo lobby was the only way to exercise the game at all;
   * a skirmish commander exists now, and one seat is still right, because a
   * mission seats exactly one player and concludes on its own authored terms
   * (docs/campaign.md). Raising this to 2 would refuse the campaign.
   */
  MIN_PLAYERS: 1,
  /**
   * Seconds a resolved match lingers before the room closes itself.
   *
   * Long enough to read the result and call a rematch; short enough that an
   * abandoned room does not hold a slot on the server forever.
   */
  POST_MATCH_S: 180,
} as const;

/**
 * Mission conventions — docs/campaign.md §10.
 *
 * The conventions the doc states for *every* mission, so a mission literal is
 * held to them at build time rather than remembered by whoever writes the next
 * one. `missions.test.ts` reads these; nothing at runtime does.
 */
export const MISSION = {
  /**
   * SPEC — §10: "no mission fails on a timer alone; every failure state is
   * something the player can hear coming for at least sixty seconds". The test
   * asserts the gap between a mission's resolving beat and the loud beat before
   * it, which is the only way a prose rule of this shape can be enforced.
   */
  FAILURE_TELEGRAPH_S: 60,
  /** SPEC — §10: 12–25 minutes, the two authored sieges excepted. */
  LENGTH_MIN_S: 720,
  LENGTH_MAX_S: 1500,
  /**
   * SPEC — docs/mission-tend.md §6: a sweep that hears something on its lane
   * files it, "and the pair's course bends a few degrees toward what it heard".
   *
   * A few degrees, and not a re-aim. The runtime used to answer a filing by
   * ordering the sweeping hulls to the position they heard, which is a
   * different mechanic wearing the same word: on docs/mission-nineteen.md's map
   * it flew both watch hulls off their chart, across the north wall's coils and
   * into six armed Knight hulls, so a run in which the player gave no order at
   * all had no watch left by 02:30 — and the watch is that mission's only
   * observer, so §8's count could never be met.
   *
   * The bend is what the design asks for and is also the safe shape: it shows
   * the player they were heard without handing a mission's scripted transit to
   * whoever is loudest.
   */
  SWEEP_BEND_DEG: 5,
  /**
   * SPEC — docs/ui-ux.md §10.5: a right click inside a ring that waits for a hull sends it to
   * hold its tone there. It comes to rest this far short of the middle, on the side it came from,
   * so the way it travelled last is the way its bow has to lie.
   */
  TONE_SHORT_M: 60,
  /** SPEC — the same: where that last leg begins, whatever way the hull came to it. */
  TONE_OUT_M: 200,
  /**
   * SPEC — docs/ui-ux.md §10.5: a hull at rest counts where it was sent while it lies this near
   * the point. Hulls sent to one point push each other off it, the furthest of fourteen by 225 m.
   */
  SENT_REACH_M: 250,
} as const;

/**
 * The Drift — docs/bestiary.md §2, §5, §6.
 *
 * The aggro ladder's durations are SPEC (§2's table); the population and yield
 * figures are TUNABLE prototype numbers.
 */
export const DRIFT = {
  /** SPEC — §2. Seconds at or above Interest before a creature turns toward you. */
  INTEREST_DWELL_S: 4,
  /** SPEC — §2. An Interested creature commits after this long regardless. */
  COMMIT_AFTER_INTERESTED_S: 20,
  /** SPEC — §2. Below Interest for this long and it starts to disengage. */
  COOL_AFTER_S: 30,
  /** SPEC — §2. How long disengaging takes. */
  COOLING_S: 45,
  /** SPEC — §2. An Interested creature closes to about here. */
  INTEREST_APPROACH_M: 1200,
  /** SPEC — §2. "Fresh kill or wreck within 800 m: +15 flat." */
  WRECK_RADIUS_M: 800,
  WRECK_AGGRO_BONUS: 15,
  /** SPEC — §2. "Target is anything the Directorate puts in the water: ×0.4." */
  DIRECTORATE_AGGRO_MULTIPLIER: 0.4,

  /**
   * How fast a creature changes depth while chasing, in metres per second.
   *
   * Slower than any hull's descent (45 m/s): a fish repositions, it does not
   * blow ballast. Fast enough that a pack closing horizontally arrives at the
   * right depth around the same time it arrives at all.
   */
  VERTICAL_SPEED_MPS: 12,

  /*
   * Transit damage is deliberately *not* a constant of its own: a Sounder
   * grinding through a building does what a Sounder does, at its own
   * `damagePerS`, and the only difference from a bite is that transit needs no
   * aggro. Applied per tick while overlapping, so how badly a structure fares
   * is how long the colossus spends inside it — which is its radius, and
   * therefore how big a thing you built in its way.
   *
   * At 220/s and 30 m/s of swim, a centre-line pass gives roughly: Sentinel
   * Turret 6.5 s (destroyed), Refinery 11.8 s (destroyed), Foundry 13.2 s
   * (destroyed), Bastion 17.2 s for 3,784 of 5,000 — badly hurt, still
   * standing. A glancing pass costs less. That is docs/bestiary.md §4's
   * "destroys structures by transit" with the elimination condition surviving
   * one crossing, which is the line between dread and a coin nobody flipped.
   */
  /**
   * Hull length at or above which a hull is in the Sounder's way at all.
   *
   * "Ignores small units" (§4). Set so the Cruiser and the Abyssal Submersible
   * are hit and nothing else is — the same reading of "large" that kelp uses,
   * and for the same reason: it is the roster's own break point.
   */
  TRANSIT_MIN_HULL_M: 95,
  /**
   * SIG spike on something a Sounder just ground through.
   *
   * A building coming apart under a colossus is the loudest thing that can
   * happen to it, and the map should hear it — the same argument the eruption
   * makes with CAUGHT_SIG, one step louder because this is structural failure
   * rather than a battering.
   */
  TRANSIT_SIG: 70,

  /**
   * Hard cap on live fauna.
   *
   * Fauna are entities in the Echo pass, which owns a 2 ms budget that #90
   * already had to fight for. The issue that asked for the Drift was explicit:
   * do not merge a population that pushes a normal match over budget. The cap
   * is what makes that a guarantee rather than a hope, and the PR reports the
   * measured cost at the cap.
   */
  MAX_POPULATION: 48,
  /** How often a creature re-evaluates what it can hear, in seconds. */
  SENSE_INTERVAL_S: 0.5,

  /**
   * No creature is seeded within this of a starting position.
   *
   * A creature that begins the match on top of a base was not *drawn* to
   * anything — it was placed there, and the opening becomes a siege nobody
   * chose. §5's proposition is that fauna answer your noise, which needs them
   * to start somewhere else and come to you.
   *
   * Measured: without this, a Draymaw pack had the Ventfront Divide's opening
   * Bastion down to 3,051 of 5,000 hull inside a minute of a fresh match.
   */
  SPAWN_EXCLUSION_M: 2600,

  /**
   * TUNABLE — how often the Drift replaces one creature it has lost, in
   * seconds of Healthy water.
   *
   * docs/bestiary.md §6's band table is written as a *rate* — "full spawns",
   * "spawn rate −40%", "no new spawns" — and the doc names no figure for the
   * top row, because until #554 there was no spawning at all to put a number
   * on. This is that number, and it is sized against the seeding rather than
   * against the clock: at one creature every 45 s a match replaces roughly
   * two thirds of a full map's 48 over its length, so a region that is worked
   * recovers within a match while the map's whole population is still bounded
   * by what it was seeded to hold.
   *
   * Refilling *toward the seeded complement* is what keeps this an income
   * rather than a spring: the Drift replaces losses and never exceeds the
   * ground's own carrying capacity.
   */
  RESPAWN_INTERVAL_S: 45,
  /**
   * SPEC — docs/bestiary.md §6, the Strained row: "Spawn rate −40%".
   *
   * The one figure the table states outright, and it is read twice: it scales
   * fauna respawn here and kelp regrowth in `FLORA` (docs/systems-flora.md
   * §3), because the band that stops breeding animals is the band that stops
   * growing the crop that feeds them. One instrument, both halves of the
   * Drift.
   */
  SPAWN_RATE_STRAINED: 0.6,

  /** SPEC — §5. Non-Directorate players sell remains through rendering contracts. */
  RENDERING_CONTRACT_RATE: 0.3,

  /**
   * How far a Rasp swarm smells residue, in metres — docs/bestiary.md §4.
   *
   * A proximity test like WRECK_RADIUS_M above, and for the same reason: being
   * drawn to a wreck is scent, not hearing, so the thermocline and terrain do
   * not gate it. TUNABLE, but sized against the swarm's speed so §4's "arrive
   * at battle sites roughly 40 s after the battle" is distance over speed
   * (2,000 m at 48 m/s) rather than a timer pretending to be behaviour.
   */
  SCAVENGE_RANGE_M: 2000,
  /** Close enough to feed. Inside this the swarm stops travelling and strips. */
  SCAVENGE_FEED_RADIUS_M: 150,
  /**
   * How many times faster a fed-on mark decays than one left alone.
   *
   * SPEC in shape — docs/bestiary.md §4 resolves the swarm's salvage-stripping
   * as an acoustic act: the residue is eaten "roughly four times faster" while
   * the feeding SIG stands in its place. The figure itself is TUNABLE.
   */
  SCAVENGE_STRIP_FACTOR: 4,

  /**
   * SPEC — §4. "Lampfry scatter from any entity within 300 m regardless of
   * SIG, including a silent-running scout."
   *
   * A proximity test in three dimensions, and deliberately **not** routed
   * through the Echo Layer: the trigger exists precisely so that silence
   * cannot suppress it, and a SIG gate anywhere in this path would quietly
   * reintroduce the thing it answers.
   */
  LAMPFRY_SCATTER_RADIUS_M: 300,
  /** SPEC — §4. "Scattered shoals reform 25 s after the last intruder leaves." */
  LAMPFRY_REFORM_S: 25,

  /** SPEC — §4. "A Tetherjelly cluster lowers local PF by 0.10 in a 250 m radius." */
  JELLY_PF_DELTA: 0.1,
  JELLY_RADIUS_M: 250,
  /**
   * Hull points a cluster loses per second in Failing water — §6's
   * "Tetherjelly fields thinning: local PF rises toward baseline", as a rate.
   * TUNABLE: at 40 hp a cluster survives ~40 s of failing water, so a field
   * thins over a minute or two rather than vanishing on a threshold tick.
   */
  JELLY_WITHER_HP_PER_S: 1,

  /**
   * SPEC — §4. A Hollow "does not move until something loud passes within
   * 500 m." Measured in three dimensions, like a bite: a convoy 500 m
   * horizontally *and* 400 m vertically from the ambush is not passing it.
   */
  HOLLOW_TRIGGER_RANGE_M: 500,

  /**
   * Drift Health — §6. "The map can be killed."
   *
   * A coarse region grid rather than per-biome, because health is a thing that
   * happens to *places*: you can strip one vent field bare while the trench a
   * kilometre away is untouched.
   */
  HEALTH_REGIONS: 4,
  HEALTH_START: 88,
  /** Health lost per fauna kill in a region — a kill somebody rendered. */
  HEALTH_PER_KILL: 4,
  /**
   * SPEC — docs/bestiary.md §6: what a creature the *map* killed costs the
   * region, as a fraction of a rendered one.
   *
   * The guard-rail in §8 is that Drift Health "degrades from things players
   * already want to do", and an eruption boiling an Ashgrazer is nobody doing
   * anything. Charging both at the same rate turned the guard-rail into a
   * clock: on *Ventfront Divide*, ten of the fourteen creatures that died in a
   * twelve-minute match were killed by the map's own plumes, and health fell
   * 88 → 16 — past Failing, so nothing respawned, and into Collapsing, so what
   * little was rendered paid a quarter of it (#520).
   *
   * Not zero, because §6 does name hazard damage among the things that wear a
   * region down and the region has genuinely lost the creature. A quarter.
   */
  HEALTH_PER_ENVIRONMENTAL_KILL_FACTOR: 0.25,
  /** The summed SIG a region carries before it starts wearing down. */
  HEALTH_SIG_THRESHOLD: 60,
  /**
   * Health lost per second per unit of SIG above the threshold, in a region.
   *
   * TUNABLE, and calibrated against the *sum* the region actually carries
   * rather than against the 0–100 scale the threshold is written on — which is
   * what went wrong. `driftTick` sums every emitter in a region, so a spawn
   * carrying a Bastion, a Foundry, a Refinery and its haulers reads about 280
   * against a threshold of 60. At the previous 0.02 that is 4.4 health a
   * second: measured, all four spawn regions on *Ventfront Divide* hit zero
   * between **20 and 27 seconds** into the match and stayed there, because
   * dead is permanent (§6). Every region on the map was dead by 997 s. Nobody
   * had ever earned Biomass in a skirmish, because `yieldMultiplier` is zero
   * at zero health and every base stands in a region it had already killed
   * (#520).
   *
   * 0.00025 is set from the pacing docs/bestiary.md §6 now states: at that
   * same excess of 220 a base takes its own ground from 88 to Failing in about
   * eleven minutes and to Collapsing in nineteen, so a match is spent wearing
   * the ground rather than having already lost it, and quiet water — an excess
   * of 40 — survives any match at all. It stays *faster than recovery*, which
   * needs about thirty-two minutes for the same distance: wearing a region
   * down is quicker than healing one, and neither is instant.
   */
  HEALTH_SIG_DRAIN_PER_S: 0.00025,
  /**
   * Recovery, per second, for a cell whose SIG sum is under the threshold.
   *
   * TUNABLE, but bounded by the design: §6 says the map "recovers slowly — far
   * more slowly than a match lasts", and campaign.md §2 rule 5 carries Drift
   * Health between missions on the same map, so what a match does to the
   * ground has to outlast the match. 0.02 puts Dead-to-Failing at about 42
   * minutes and Dead-to-Healthy past an hour against `MISSION.LENGTH_MAX_S`'s
   * 25, and heals a kill's 4 in about three and a half. The previous 0.06 had
   * a stripped cell Healthy before a long mission ended (#365).
   *
   * Recovery and drain never apply in the same tick — a cell over the
   * threshold wears and one under it heals — so the threshold is exactly the
   * 60 the documents state, not 60 plus whatever recovery would cancel.
   */
  HEALTH_RECOVERY_PER_S: 0.02,
  /**
   * How much a region heals in the gap between two campaign missions on the
   * same map — TUNABLE, and **zero on purpose**.
   *
   * campaign.md §2 rule 5 wants the return to be a *reading*: "a quieter,
   * deader, more legible version of it, and nobody tells them why". The
   * cheapest way to break that is to heal the ground behind the player's back,
   * because they cannot see the heal either.
   *
   * Zero rather than a small number, for two reasons that are not about taste.
   * There is no clock between missions — the board has no calendar and the
   * campaign has no elapsed time (§1: the prologue first, then the order is
   * free), so a rate has nothing to integrate against. And the record is held
   * *client-side*, so any elapsed-time input to a recovery would be a number
   * the client chooses: "wait a week and the map comes back" is a lever, and a
   * lever is the one thing the seeding validation exists to refuse.
   *
   * So the carry is exact and this constant is the lever if that is ever
   * wrong. Applied only to a region still living, because §6's table makes
   * Dead permanent and `DriftHealth.tick` already honours that within a match.
   */
  HEALTH_CARRY_RECOVERY: 0,
  /** §6's table, as thresholds. */
  HEALTH_STRAINED: 75,
  HEALTH_FAILING: 50,
  HEALTH_COLLAPSING: 25,
} as const;

/**
 * Thermal Draw — docs/economy.md §2.
 *
 * The only resource in the design that is a **rate**. SPEC fixes the tap's
 * sustained signature at 55-75; everything else here is TUNABLE.
 *
 * The numbers are sized so a player who builds nothing but a Bastion never has
 * a deficit, and a player running a Foundry and a Refinery needs one tap.
 * Power should be a thing you plan for, not a tax you pay for existing.
 */
export const THERMAL_DRAW = {
  /** Capacity one working tap provides. */
  CAPACITY_PER_TAP: 6,
  /**
   * Floor on how slowly a starved consumer runs.
   *
   * Not zero. A deficit has to be a setback the player can trade their way out
   * of, and a production line frozen solid is a spiral: you cannot build the
   * tap that would fix it.
   */
  MIN_SATISFACTION: 0.25,
  /**
   * Bonus capacity a Bathyarch hull earns by stabilising a vent.
   *
   * docs/hazards.md §1: "Bathyarch can stabilize vents for energy boosts."
   * *Energy* — so the boost is draw capacity, which is the power resource,
   * rather than the nodule trickle the first implementation paid out before
   * Thermal Draw existed.
   */
  STABILISE_CAPACITY: 4,
} as const;

/**
 * Environmental hazards — docs/hazards.md §1 and §5.
 *
 * TUNABLE throughout: the doc specifies behaviour and faction interactions,
 * not numbers. The one figure that is a *design* constraint rather than a
 * tuning knob is the warning duration, and it is long on purpose — `CLAUDE.md`
 * makes the target emotion dread rather than confusion, and a hazard the
 * player cannot walk out of is confusion.
 */
export const HAZARDS = {
  ERUPTION: {
    /** Quiet between eruptions. */
    DORMANT_S: 55,
    /**
     * Telegraph.
     *
     * Sized against the *slowest* hull in the roster clearing the *largest*
     * authored plume: a Bulwark at 30 m/s needs 23.3 s to cross 700 m from
     * the centre (it was 20 s for the Harvester's 40 m/s, until the rung's
     * roster brought a slower hull, #461). The first draft was 9 s, which
     * meant a Harvester parked on a vent could not escape however early it
     * started — a warning nobody can act on is not a warning, and `CLAUDE.md`
     * calls that confusion rather than dread. There is a test that keeps this
     * honest, against whichever hull is slowest.
     */
    WARNING_S: 25,
    /** Erupting. */
    ACTIVE_S: 4,
    /** Subsiding: damage tapers rather than stopping dead. */
    DECAY_S: 5,
    /**
     * Hull damage per second at the centre, falling off linearly to the rim.
     *
     * Solved rather than picked, from the rule the number should express: **one
     * full pass at the centre of a plume is lethal to the most fragile hull in
     * the roster.** A pass is ACTIVE_S at full rate plus DECAY_S at half, so
     * `damage x (4 + 5/2) = damage x 6.5`, and a Harvester is 300 HP —
     * 300 / 6.5 = 46.2, rounded up so the centre actually kills.
     *
     * It was 90, which is 585 at the centre: not "lethal to a Harvester" but
     * lethal to nearly everything, twice over. That surfaced as a map problem
     * rather than a tuning one (#179). On Ventfront Divide the Resonance
     * Crystal field sits 500 m inside *both* authored plumes, where the falloff
     * is 0.286 — and 90 put a combined pass at 334 HP against a 300 HP hull, so
     * the resource that gates the tech tree could not be worked at all by a
     * standing order. At this figure the same combined pass is 175, which
     * wounds badly and leaves the trip possible.
     *
     * TUNABLE, like the rest of this group: docs/hazards.md fixes the
     * behaviour and the faction interactions, never the figures. What it does
     * fix is that the warning must be actionable (§ "the warning phase is a
     * design constraint"), and this is the other half of that bargain — acting
     * on the warning saves you, ignoring it costs you the hull.
     *
     * `hazards.test.ts` pins the derivation, so a change to the roster's
     * frailest hull or to the phase durations fails loudly instead of quietly
     * making eruptions toothless.
     */
    DAMAGE_PER_S: 47,
    /** Structures "take reduced damage (but still vulnerable)" — doc §1. */
    STRUCTURE_DAMAGE_MULTIPLIER: 0.35,
    /** Metres per second a caught hull is pushed outward. */
    KNOCKBACK_MPS: 110,
    /**
     * SIG added to a hull caught in the plume.
     *
     * The reason an eruption is an *acoustic* event and not just damage: a
     * unit battered by a vent rings like a struck bell, and the whole map can
     * hear it. Being hurt and being found are the same moment.
     */
    CAUGHT_SIG: 55,
    /** Pelagia "suffers extra damage (organic hulls)" — doc §1. */
    PELAGIA_DAMAGE_MULTIPLIER: 1.5,
    /** Directorate "units resist knockback" — doc §1. */
    DIRECTORATE_KNOCKBACK_MULTIPLIER: 0.25,
    /**
     * Hadron "can predict eruptions via resonance sensors" — doc §1. How early a
     * Hadron listener's own telegraph turns to warning; the vent erupts on the
     * same tick for everyone (#1303).
     */
    HADRON_WARNING_BONUS_S: 6,
    /** Bathyarch "can stabilize vents for energy boosts" — doc §1. */
    BATHYARCH_STABILISE_S: 30,
    BATHYARCH_ENERGY_PER_S: 1.5,
  },
  STORM: {
    DORMANT_S: 100,
    WARNING_S: 12,
    ACTIVE_S: 30,
    DECAY_S: 8,
    /**
     * What the storm multiplies PropagationFactor by inside its area.
     *
     * Below 1, so sound scatters and resolution collapses: the storm is an
     * attack on *information* before hulls, which is what makes it a
     * different shape of hazard from an eruption. It reaches the Echo Layer as
     * a write to the per-cell PF array rather than as a new code path, so
     * biome and storm compose for free.
     */
    PF_MULTIPLIER: 0.35,
    /** Light damage from "random sonic shockwaves" — doc §5. */
    DAMAGE_PER_S: 12,
    STRUCTURE_DAMAGE_MULTIPLIER: 0.35,
    /** Hadron Knights "gain temporary buffs" — doc §5. Added HYD. */
    HADRON_HYD_BONUS: 25,
    /** Pelagia "organic tech becomes unstable" — doc §5. Added SIG. */
    PELAGIA_SIG_PENALTY: 20,
    /** Bathyarch "machinery malfunctions" — doc §5. Speed multiplier. */
    BATHYARCH_SPEED_MULTIPLIER: 0.7,
  },
  COLD_SHOCK: {
    DORMANT_S: 70,
    /**
     * Telegraph, sized the way the eruption's is: the *slowest* hull clearing
     * the *largest* authored current from its centre. A Bulwark at 30 m/s
     * covers 660 m in this window against a 600 m site (18 s was enough for
     * the Harvester's 40 m/s, until #461), so leaving is always possible for a
     * player who starts when told. A current does no damage, so this is not a
     * matter of survival — but doc "Readability" asks every hazard to
     * telegraph, and a current you cannot see coming is one you can only
     * discover by having already lost your line.
     */
    WARNING_S: 22,
    /**
     * Long, and that is the design. An eruption is an event you flee; a
     * current is a condition you route around, and it has to outlast a
     * crossing for routing to mean anything.
     */
    ACTIVE_S: 40,
    DECAY_S: 8,
    /**
     * Metres per second the water carries a hull along the site's bearing.
     *
     * A quarter of the slowest hull's speed (Harvester, 40 m/s): enough that
     * riding the flow is visibly faster and driving into it is visibly slower,
     * without a current ever being a wall. Applied as displacement per tick,
     * never as momentum — see the note in hazards.ts.
     */
    DRIFT_MPS: 10,
    /** "Sudden movement speed reduction" — doc §8. Everyone but Hadron. */
    SPEED_MULTIPLIER: 0.8,
    /** "Pelagia slows dramatically" — doc §8. */
    PELAGIA_SPEED_MULTIPLIER: 0.55,
    /**
     * SIG added to a hull driving *straight into* the flow, tapering to zero
     * as its heading comes round to the current's.
     *
     * The sound argument, and the reason a current is a decision rather than a
     * toll (doc §8, "Holding station against a current is loud"). Pitched
     * between a storm's Pelagia penalty (20) and nothing: loud enough that a
     * scout crossing head-on gives away a bearing it would rather keep, quiet
     * enough that it is not an eruption's klaxon at 55.
     */
    FIGHTING_SIG: 18,
  },
  KELP: {
    /**
     * "Bathyarch can burn kelp with thermal cutters" — doc §4, and note that
     * cutting is *all* they get: the Consortium answer to kelp is to destroy
     * it, not to swim better, so their own drag is the plain one.
     *
     * There is no faction without an opinion about kelp — §4 gives all four an
     * interaction — so there is no neutral multiplier to fall back on.
     */
    BATHYARCH_SPEED_MULTIPLIER: 0.7,
    /**
     * Hull length at or above which "large units" begins — docs/hazards.md §4.
     *
     * Catches the Cruiser (130 m) and the Abyssal Submersible (95 m) and
     * nothing else, which is the roster reading of "large". The Submersible is
     * Directorate, and the Directorate tear through kelp anyway, so in practice
     * this is the Cruiser's problem and the doc's "big things do badly in kelp"
     * lands on exactly the hull it should.
     */
    LARGE_HULL_M: 95,
    /**
     * The floor a large hull drags at. Deliberately a floor and not a stop:
     * §4 declines to model immobilisation, and something that never quite
     * halts is the honest version of what that clause is for.
     */
    LARGE_SPEED_MULTIPLIER: 0.4,
    /** "Pelagia moves freely" — doc §4. Untouched, and so also unheard. */
    PELAGIA_SPEED_MULTIPLIER: 1,
    /** "Abyssal bio-units tear through kelp" — doc §4. */
    DIRECTORATE_SPEED_MULTIPLIER: 0.9,
    /**
     * "Hadron units get stuck more easily (sharp fins)" — doc §4.
     *
     * With immobilisation unmodelled, "stuck more easily" is the worst drag in
     * the game rather than a seizure: sharp fins catch, and catching costs both
     * speed and quiet.
     */
    HADRON_SPEED_MULTIPLIER: 0.5,
    /**
     * SIG added to a hull *moving* in a gripping field, scaled by how hard the
     * field is actually dragging on it (1 - its own multiplier).
     *
     * The sound argument, and the trade the biome exists for: kelp is PF 0.55
     * and hides you, but pushing through it is work and work is noise. A hull
     * that stops is silent. Pelagia pay nothing because nothing drags on them.
     */
    DRAG_SIG: 30,
    /** How long a blast holds the canopy open — doc §4. */
    BLAST_CLEAR_S: 12,
    /**
     * Seconds of continuous Bathyarch presence needed to open a field, and the
     * seconds it takes to close again once they leave.
     *
     * Cutting is deliberately *not* instant. Presence-suppression made a lone
     * scout switch off a twelve-hundred-metre field by passing through it, and
     * left the Consortium better in kelp than the faction whose doctrine is
     * kelp. Charging up means burning a path is what §4 says it is: a
     * commitment to stand in the quietest biome on the map, being loud, while
     * the canopy comes apart.
     *
     * Being loud is a condition of it since #653, rather than a thing the
     * charge-up was assumed to imply: the seconds are counted only while a
     * hull with its cutters running stands there, so a silent scout no longer
     * opens a field by waiting in it and a building no longer opens one at all.
     */
    BATHYARCH_BURN_S: 6,
    /**
     * SIG added to a Bathyarch hull inside a field, cutters running.
     *
     * The sound argument for their interaction, and what stops burning being a
     * free counter to the map: thermal cutters are industrial machinery in the
     * one biome built for hiding, so clearing the maze core announces that you
     * are clearing the maze core. Paid whether the hull is moving or not —
     * unlike drag, cutting is work you are doing on purpose.
     *
     * "Cutters running" is a condition and not a description (#653): Silent
     * Running turns them off, and a hull that has turned them off pays none of
     * this and takes no crop. It is the one way a Consortium hull is quiet in
     * kelp.
     */
    CUTTER_SIG: 40,
  },
} as const;

/**
 * The flora economy — docs/systems-flora.md §1 and §7.
 *
 * A kelp field is a **bed**, and a bed carries one number: its **standing
 * crop**, 0 to 1 of the canopy it started with. Crop is not an inventory
 * hidden inside the field; it *is* the canopy, so the same number says what
 * the field masks, what it grips, and (from wave 3 on) what it pays. That is
 * the sentence the whole design hangs on — the crop is the cover — and it is
 * why there is one figure here rather than three that can drift apart.
 *
 * Wave 1 of #547: nothing consumes crop yet, so every field stands full and
 * the simulation behaves exactly as it did.
 */
export const FLORA = {
  /**
   * SPEC — docs/systems-flora.md §1. What a full bed masks at.
   *
   * Derived, not authored: it is the Kelp Forest biome's own figure, because a
   * full canopy *is* the biome as docs/environments.md describes it. Writing
   * 0.55 twice would let the bed and the ground it stands on disagree.
   */
  FULL_CROP_PF: PROPAGATION_FACTOR[Biome.KelpForest],
  /**
   * SPEC — docs/systems-flora.md §1. What a bare bed masks at.
   *
   * A stripped plateau, not open water (1.0): the ground is still a plateau
   * with rock and stubble on it, and §7 marks this and FULL_CROP_PF as the two
   * figures in the design that are *not* free to move, since together they
   * decide which navies thrive on the shelf.
   */
  BARE_CROP_PF: 0.9,
  /**
   * TUNABLE — how finely crop is quantised before it reaches the PF grid.
   *
   * PF is a whole-grid recompute on the 60 Hz path, and from wave 3 a reactor
   * eats crop every tick. Rebuilding for a hundredth of a per cent of canopy
   * would put a per-tick grid walk on the step budget for a change no listener
   * could hear: one step is 5% of a bed, or 0.0175 PF, spread over a 250 m
   * cell. Quantising bounds the rebuilds a bed can cause across a whole match
   * at this many, and the grid is written from the *quantised* figure so that
   * a rebuild triggered by something else — a storm boundary — writes the same
   * PF the crop step did.
   */
  CROP_PF_STEPS: 20,
  /**
   * TUNABLE — how much canopy a bed puts back per minute in Healthy water,
   * as a fraction of a full field (docs/systems-flora.md §3 and §7).
   *
   * Sized so a field stripped bare and left alone is whole again in about
   * twenty-five minutes — one match. That is the whole argument for the
   * number: regrowth has to be real, or the map is shaved bare by minute ten
   * and every match ends in open water; and it has to be slower than a match,
   * or a bed is a tap rather than a claim worth defending.
   *
   * Scaled by the region's Drift Health band, exactly as fauna spawns are:
   * `DRIFT.SPAWN_RATE_STRAINED` in Strained water, nothing at Failing and
   * below. A region worked past Strained neither breeds animals nor grows the
   * crop that feeds them.
   */
  REGROWTH_PER_MIN: 0.04,
  /**
   * SPEC — docs/systems-flora.md §1 and §7. What a full field's canopy is
   * worth, rendered.
   *
   * Deliberately of the order of a whole map's fauna seeding (916) rather
   * than a fraction of it: four beds are 960 and they grow back, which is
   * what turns Biomass from a curiosity into an account a navy can be priced
   * against — the thing #520 and #530 both ran aground on.
   */
  FULL_CROP_BIOMASS: 240,
  /**
   * SPEC — docs/systems-flora.md §2 and §7. What a bio-reactor reaches.
   *
   * Smaller than the Refinery's claim: a reactor covers a bed, not a plateau.
   */
  REACTOR_RADIUS_M: 400,
  /**
   * SPEC — docs/systems-flora.md §7. What a bio-reactor renders, per minute.
   *
   * A *flat* rate while there is crop in reach, not one that tapers with the
   * canopy: §7's own arithmetic is "a full bed is 20 minutes of one reactor —
   * a match", and 240 ÷ 12 is that number only if the last of a bed pays what
   * the first did. A rate that thinned with the crop would take an hour to
   * finish a field and would quietly turn a claim back into a tap.
   */
  REACTOR_BIOMASS_PER_MIN: 12,
  /**
   * Drift Health a region loses per Biomass of crop rendered out of it —
   * docs/systems-flora.md §3, "harvesting wears the region, the way a
   * rendering does".
   *
   * **Derived, not chosen.** The doc prices it at "the rendered-fauna rate",
   * and that rate is a creature's `DRIFT.HEALTH_PER_KILL` over what a
   * creature pays: about 19 Biomass across the map's own seeding
   * (`MEAN_RENDERED_BIOMASS`). Stripping a full 240-Biomass bed therefore
   * costs its region about 50 health — from the opening 88 that is 38, which
   * is Failing, and Failing is where §3 says a stripped field lands: "the
   * crop grows back at less than half speed and the animals stop arriving".
   *
   * Do not replace this with the number it currently evaluates to. It moves
   * when the roster or the per-kill cost moves, and it should.
   */
  HEALTH_PER_BIOMASS: DRIFT.HEALTH_PER_KILL / MEAN_RENDERED_BIOMASS,
  /**
   * TUNABLE — Biomass of crop a thermal cutter takes out of a bed per minute,
   * docs/systems-flora.md §2.
   *
   * Pinned between §2's own three clauses rather than chosen freely. The
   * cutter "eats it quickest", so this is above the reactor's 12; it is
   * "worst-paid", so 40% of it is below the reactor's 12; and "the point is
   * rarely the money", so a run is worth making for the hole rather than the
   * account. Twenty satisfies all three: a bed loses 20 a minute and the hull
   * banks 8.
   */
  CUTTER_CROP_PER_MIN: 20,
  /**
   * SPEC — docs/systems-flora.md §2 and §7: "thermal cutters bank 40% of what
   * they cut".
   *
   * Raw cut mass, unprocessed. The other 60% is the difference between
   * *harvesting* a bed and *destroying* it, and it is why the region is
   * charged for the whole cut while the hull is paid for this share — a
   * cutter wrecks the water two and a half times as fast per Biomass earned
   * as a reactor does, which is the word §2 uses for it arriving as a number.
   */
  CUTTER_YIELD: 0.4,
  /**
   * SPEC — §2 and §7: "45 seconds on station". Seconds a Commune hull must
   * hold station before a sowing takes.
   *
   * Served in full or not at all. Nothing is credited on a sowing that moved,
   * went silent or died at forty-four seconds, which is what makes it a
   * commitment to a piece of water rather than a button — the same shape the
   * cutter's six-second burn has, at seven times the length and a third of
   * the noise.
   */
  SOW_TIME_S: 45,
  /**
   * SPEC — §2 and §7: "restoring 25% crop", a quarter of a field per act.
   *
   * A fraction of a *full* canopy rather than of what is standing, so sowing
   * a stripped bed is worth exactly what sowing a half-cut one is. The act is
   * a quantity of seed, not a percentage recovery.
   */
  SOW_RESTORE: 0.25,
  /**
   * SPEC — §2: "over the two minutes that follow". Seconds the restoration is
   * laid down across, once the sowing itself is served.
   *
   * The gap between the act and its effect is the mechanic: a sower is gone
   * before the cover it bought arrives, so sowing is never an escape and
   * never a defence. It is a thing done for the next fight.
   */
  SOW_SPREAD_S: 120,
} as const;

/** SPEC — docs/systems-echo.md §4 and §7. Seconds. */
export const PERSISTENCE = {
  /** Tier 1-2 contacts linger as ghost markers, then fade. */
  GHOST_MARKER_DECAY_S: 20,
  /**
   * TUNABLE — how long after its last resolution a Tier-4 track still counts
   * as *live*, and so still renders the hull's sprite rather than falling back
   * to its outline (docs/graphics-standards.md gate 5, #834).
   *
   * Two Echo passes at SIM.ECHO_HZ 5, not a number picked for feel. One pass
   * is the floor — a track is re-resolved every 200 ms — and sitting exactly
   * on the floor would strobe the sprite off and on every time a snapshot
   * arrived late, which is the same flicker the acquisition one-shot in
   * EchoRenderer already guards the lock tone against. Two rides out a single
   * dropped or jittered snapshot and still drops the sprite two orders of
   * magnitude inside the ghost decay above, so a stale track is never lit.
   *
   * A literal rather than `2 / SIM.ECHO_HZ`: SIM is declared further down this
   * file, and PERSISTENCE would read it in its own temporal dead zone. Same
   * bargain EXPOSURE_SETTLE_S makes below — the derivation lives in the
   * comment, and moving ECHO_HZ means revisiting both.
   */
  LIVE_TRACK_S: 0.4,
  /**
   * SPEC — docs/ui-ux.md §5: "a hull hit again within ten seconds is the same
   * fight". What one "engagement" is, for the under-fire alert (§5, §11), and
   * since #1785 for rank too: docs/systems-progression.md §3 pays a survived
   * hit once the fight is over, by this clock (`RANK.QUIET_S`). Both docs say
   * ten seconds, so moving this moves both docs first. A hull hit again within
   * this many seconds is the same fight, and raises nothing new. The log
   * records the first blow of an engagement rather than every round of it, and
   * the cue and the log share this number so the ear and the record cannot
   * disagree.
   */
  UNDER_FIRE_REARM_S: 10,
  /** Echo Marks: acoustic residue left on the terrain layer. */
  BATTLE_SITE_S: 90,
  DESTROYED_STRUCTURE_S: 180,
  /**
   * A torpedo wake — TUNABLE, and the shortest memory the layer keeps.
   *
   * Half a battle site: a wake is water that was pushed aside and is already
   * closing again, and a track that outlived the fight it belonged to would
   * tell a scout where ordnance flew long after that stopped being news.
   */
  TORPEDO_WAKE_S: 45,
  /** Minimum HYD required to read Echo Marks at all. */
  ECHO_MARK_MIN_HYD: 40,
  /**
   * TUNABLE — how long an exposure tier has to hold before the contact log
   * believes it (docs/ui-ux.md §10, #623).
   *
   * The passive record is an edge detector on a number that is recomputed
   * from scratch at SIM.ECHO_HZ, so a hull parked on a detection threshold
   * crosses it back and forth every 200 ms and would otherwise write ten rows
   * a second saying nothing. A settle window costs the record the exposures
   * that did not last a second — which is the right thing to lose, because
   * the row is for "when did they hear me" after the fact and an exposure
   * shorter than this was never the answer. A ping is not affected: it has its
   * own event and its own row, and arrives whether or not the tier holds.
   */
  EXPOSURE_SETTLE_S: 1,
} as const;

/**
 * TUNABLE — the propagation model itself.
 *
 * docs/systems-echo.md gives the detection *relationship*
 * (`SIG x PF >= Threshold(distance, HYD)`) and the tier multipliers, but never
 * defines Threshold(). This is our prototype implementation of it; see echo.ts
 * for the formula.
 */
const REFERENCE_DISTANCE_M = 100;
const ATTENUATION_EXPONENT = 1.6;
const BASELINE_HYD = 50;

/**
 * The model's single free parameter — the perceived loudness a baseline
 * listener needs to register Tier 1.
 *
 * Rather than picking a number and hoping, it is *derived* from a figure the
 * design docs do pin down: active sonar reveals the pinger at Tier 4 to
 * listeners exactly 2,400 m away (docs/systems-echo.md §5). Solving the
 * propagation formula for that case fixes the threshold and makes the spec'd
 * ping radii fall out of the general model instead of being special-cased.
 *
 * Consequence: changing REFERENCE_DISTANCE_M or ATTENUATION_EXPONENT
 * automatically recalibrates the whole detection curve to keep the ping honest.
 */
const BASE_THRESHOLD =
  (ACTIVE_SONAR.EMITTER_SIG *
    Math.pow(REFERENCE_DISTANCE_M / ACTIVE_SONAR.SELF_REVEAL_RADIUS_M, ATTENUATION_EXPONENT)) /
  TIER_THRESHOLD_MULTIPLIER.TRACK;

/**
 * The picket's ping — a second set of figures for the same mechanism, and
 * **derived from the first rather than authored beside it**.
 * docs/systems-echo.md §5, "A ping a hull fires itself".
 *
 * One number is chosen: the emitter SIG, which docs/units.md fixes at 80 for
 * the Beacon against the 95 a commander's button costs. Everything else falls
 * out of the propagation model at that loudness. The range scale is the
 * attenuation curve solved for the ratio of the two emitters, so:
 *
 *   - the Tier-4 reveal drops from 900 m to about 808 m, and
 *   - the self-reveal from 2,400 m to about 2,156 m.
 *
 * The self-reveal figure is *not* applied anywhere in code, and that is the
 * point: a quieter emitter is heard less far by the general detection pass,
 * with no rule of its own. It is stated here because the doc quotes it, and
 * there is a test that the model actually produces it.
 *
 * Consequence, and the reason for deriving: move ATTENUATION_EXPONENT or the
 * spec'd 2,400 m and the cheap ping recalibrates with the expensive one,
 * instead of quietly becoming the better button.
 */
const CADENCE_EMITTER_SIG = 80;

const CADENCE_RANGE_SCALE = Math.pow(
  CADENCE_EMITTER_SIG / ACTIVE_SONAR.EMITTER_SIG,
  1 / ATTENUATION_EXPONENT
);

export const CADENCE_PING = {
  /** SPEC — docs/units.md, Beacon. The one chosen number. */
  EMITTER_SIG: CADENCE_EMITTER_SIG,
  /** Derived: the hard Tier-4 radius, scaled by the attenuation curve. */
  REVEAL_RADIUS_M: ACTIVE_SONAR.REVEAL_RADIUS_M * CADENCE_RANGE_SCALE,
  /**
   * Derived, and documentation rather than a rule — the general pass produces
   * this radius on its own from EMITTER_SIG. Held by a test.
   */
  SELF_REVEAL_RADIUS_M: ACTIVE_SONAR.SELF_REVEAL_RADIUS_M * CADENCE_RANGE_SCALE,
  /** The transmission is the same length; only its reach and cost differ. */
  REVEAL_DURATION_S: ACTIVE_SONAR.REVEAL_DURATION_S,
} as const;

/**
 * The loudness a mine triggers at — **derived, not chosen**.
 *
 * docs/systems-combat.md §6 fixes two behaviours and leaves the number to fall
 * out of them, exactly as `BASE_THRESHOLD` is solved from the spec'd 2,400 m
 * self-reveal rather than picked:
 *
 *   1. a mine must **never** trigger on a Silent Running hull, at any range;
 *   2. a mine **must** trigger on a cruising Corvette inside its 150 m radius.
 *
 * Solving (2) at exactly the trigger radius fixes the bar, and (1) then holds
 * as a consequence rather than as a second rule: `perceivedLoudness` clamps
 * distance at the reference distance, so the loudest a SIG-8 hull can ever read
 * is 8 — and the bar lands at 14.7. There is a test that asserts that margin,
 * because it is the whole reason silence is a way through a minefield.
 *
 * Consequence, and the point of deriving rather than choosing: widen the
 * trigger radius or change the attenuation exponent and the bar recalibrates
 * itself, instead of silently starting to eat scouts.
 */
export const MINE_TRIGGER_LOUDNESS =
  ORDNANCE.MINE.TRIGGER_REFERENCE_SIG *
  Math.pow(REFERENCE_DISTANCE_M / ORDNANCE.MINE.TRIGGER_RADIUS_M, ATTENUATION_EXPONENT);

/**
 * SPEC — the top of the HYD scale (docs/units.md: "HYD: Hydrophone Rating,
 * 0–100"). Every hull's built HYD meets it, in `auras.ts`, whatever lifted it
 * there: a Resonance Storm alone would lift a parked Acolyte's 85 to 110
 * (#1240). Structures and creatures are rated at or below it and nothing lifts
 * theirs.
 */
export const HYD_MAX = 100;

export const PROPAGATION_MODEL = {
  /** Distance at which SIG is taken at face value, metres. */
  REFERENCE_DISTANCE_M,
  /** Attenuation exponent. 2.0 is inverse-square; water carries sound better. */
  ATTENUATION_EXPONENT,
  /** Derived — see above. */
  BASE_THRESHOLD,
  /** HYD at which BASE_THRESHOLD applies; higher HYD lowers the threshold. */
  BASELINE_HYD,
  /**
   * Ceiling used to size broadphase queries conservatively (#1222). It is
   * `HYD_MAX`, the top of the scale: no listener's built HYD is above it, and
   * the Echo pass's per-HYD tables are indexed up to it and clamp to it, so a
   * square sized at it covers every listener. The roster's best ears and the
   * Cantor and Precentor dome caps reach 95, and a Resonance Storm lifts some
   * Hadron hulls to the cap (#1240). Not a detection rule: a listener's true
   * range is the radius times `(hyd / ceiling)^(1/exponent)`, so the ceiling
   * cancels out of every pair's answer.
   */
  MAX_EXPECTED_HYD: HYD_MAX,
} as const;

/**
 * The acoustic veil — how far the conn view draws the water as *live*
 * (docs/ui-ux.md §4.5).
 *
 * Both anchors are read off the game rather than picked, because a veil that
 * needed a reference SIG invented for it would be a lie the player could
 * learn. The client evaluates `minAudibleSigAt` over the map against its own
 * listeners and shades between these two numbers:
 *
 * - at `CLEAR_SIG` the water is drawn whole, because a hull running silent
 *   could not cross it without being heard;
 * - at `DEAF_SIG` it is drawn at the veil's floor, because nothing in this
 *   game is loud enough to reach you there.
 *
 * Presentation only. Nothing here changes what the server resolves or what
 * crosses the wire, and no mark the player earned is dimmed by it.
 */
export const ACOUSTIC_VEIL = {
  /**
   * SPEC-derived — `SILENT_RUNNING.SIG_MAX`. The loudest a hull that is
   * *trying* not to be heard can be, so it is the right definition of water
   * you genuinely hold: nothing can sneak through it.
   */
  CLEAR_SIG: SILENT_RUNNING.SIG_MAX,
  /**
   * SPEC — the top of the SIG scale (docs/systems-echo.md §2). Water where
   * only a 100 would register is water you do not have an ear in at all.
   */
  DEAF_SIG: 100,
} as const;

/** SPEC — docs/tech-stack.md "Echo Layer Implementation Notes". */
export const SIM = {
  /** Fixed simulation step. */
  TICK_HZ: 60,
  /** The Echo Layer runs far slower than the sim; detection is not per-frame. */
  ECHO_HZ: 5,
  /** Hard budget for a full detection pass, milliseconds. */
  ECHO_BUDGET_MS: 2,
  /** Spatial hash cell size, metres. TUNABLE. */
  SPATIAL_CELL_M: 600,
} as const;

/**
 * Horizontal movement.
 *
 * TUNABLE. Deliberately not shared with DEPTH.ARRIVAL_EPSILON_M: the two axes
 * move at different speeds and answer to different orders, so one number
 * serving both would couple two tunings that have no reason to agree.
 */
export const MOVEMENT = {
  /**
   * Close enough to a move target to count as arrived, in metres. A hull that follows the
   * floor has to be over its target's own ground as well (docs/systems-depth.md §2, #2428).
   */
  ARRIVAL_EPSILON_M: 5,
  /**
   * Routing around ground (#431) — TUNABLE throughout. The docs specify what
   * ground does to a hull (docs/systems-depth.md §2), not how a hull finds
   * its way round it; these are the prototype's numbers for that.
   */
  /** A route waypoint counts as reached inside this radius, in metres. */
  WAYPOINT_REACH_M: 40,
  /**
   * A move target that shifts by less than this keeps its route. A pursued
   * hull creeps a couple of metres a tick; re-searching for every creep would
   * make a chase the most expensive thing on the 60 Hz path.
   */
  ROUTE_RETARGET_M: 125,
  /**
   * Ticks between route checks — the Echo beat, so a hull re-reads the ground
   * no more often than the world it steers through is redrawn.
   */
  ROUTE_REVALIDATE_TICKS: 12,
  /** Depth change that invalidates a route: passability is a function of depth. */
  ROUTE_DEPTH_TOLERANCE_M: 50,
  /**
   * How long a hull under way may get no nearer the turn it steers at, in ticks, before
   * a route nothing else would search again is searched from where it is (#2395). Longer
   * than a hull in open water takes to close a metre. Also how often the route of a hull
   * that rises is searched again while it is held at a roof (#2394).
   */
  ROUTE_STALL_TICKS: 60,
  /**
   * How many searches in a row, a second apart, find no way round what holds a hull before its
   * move ends there (docs/systems-depth.md §2, "Round buildings, and into a crowd"; #2399).
   * After as many from one spot, a gap by which it fits in but for a metre is none (#2547).
   */
  NO_WAY_TRIES: 5,
  /**
   * How many it makes while one under way touches it, since that may yet sail on (the same
   * section, #2547). Of 1,600 pairs of fleets that met in one gap 42 ships gave up short of their
   * orders at five, and none at this or with no such limit.
   */
  WAIT_TRIES: 60,
  /**
   * After how many of those, wherever on its way it made them, hulls at rest make room for the two
   * (the same section, #2547). Of 800 such pairs with others parked in the gap 64 ships gave up at
   * five, 43 at this and 142 where none made room. Of 1,586 fleets on any way 60 moved a parked
   * hull at five, and 44 at this.
   */
  ROOM_TRIES: 15,
  /**
   * For how many ticks more than the way it has left takes it a hull comes no nearer its order
   * before its move ends, once something has put it out, whatever its searches found (the same
   * section, #2547): two that turned back for each other in a lane met there again for good. In
   * line at a gap the last of a fleet has waited for 92 seconds.
   */
  NO_NEARER_TICKS: 300 * SIM.TICK_HZ,
  /**
   * The share of a disk that a fleet of hulls fills once it has settled in it: a move ends
   * short of its place inside the disk its group fills at this, and not outside it (the
   * same section; #2400). Hulls press each other a little closer than they come to lie.
   */
  CROWD_PACKED: 0.6,
  /**
   * How many times `ROUTE_STALL_TICKS` a hull that follows the floor presses on before its
   * move ends in a crowd, while part of it is off the ground its place is on. One that is
   * sent alone gets as long to cross its last metres onto that ground, besides the time it
   * climbs or dives there (#2428).
   */
  CROWD_EDGE_STALLS: 5,
  /**
   * For how many ticks a hull jostled clear of its crowd is still in it, and one that slides along
   * another on its place may get no nearer that before it looks for the water beside (#2547).
   */
  CROWD_JOSTLE_TICKS: 10,
  /**
   * How many cells of the map past its own a hull that a building holds looks for a way
   * round, each way: 1,500 m on a 250 m grid (sim/detour.ts; the same section, #2399).
   */
  DETOUR_CELLS: 6,
  /**
   * How far from the hull a place on its route has to be for a way round to lead there, metres,
   * but for its order and a turn at which it climbs or dives.
   */
  DETOUR_FARTHER_M: 60,
  /**
   * How far from a turn that is shut, at which its route climbs or dives, a hull may do that
   * instead, metres: two cells of the map (#2547). Farther off those that lie in its way make room
   * first, since it climbs as late as it can (docs/systems-depth.md §2).
   */
  BESIDE_TURN_M: 500,
  /**
   * TUNABLE — how much farther off a place that others lie on than the free water nearest it a
   * hull may come to lie, metres, where that is its own side of them: two cells of the search
   * (sim/detour.ts; docs/systems-depth.md §2, "Where others lie on its place"; #2547).
   */
  BESIDE_PLACE_M: 62.5,
  /**
   * TUNABLE — how many metres of way it is worth to come to lie a metre nearer such a place: fewer
   * than it takes to go half round the one that lies there (the same paragraph, #2547).
   */
  WAY_PER_M_NEARER: 2,
  /**
   * TUNABLE — how much free water joined together is one that a hull may end its move in, in cells
   * of the map: less, which it cannot get to, is a gap between those that lie about such a place,
   * and it would have to shove them apart for it (sim/detour.ts, #2547).
   */
  OPEN_WATER_CELLS: 1,
  /** A turn of such a way is passed inside this, metres: a third of what it is searched at. */
  DETOUR_TURN_M: 10,
  /** How far a held hull is jostled about one spot, metres. */
  HELD_SPOT_M: 25,
  /**
   * How near where another navy's ship lay that it ran into a hull has to come to see that it has
   * left, past the distance at which the two touch, metres: as far as the water beside a taken
   * place can be from the one that lies there (sim/systems/separation.ts, #2547).
   */
  MET_BESIDE_M: 120,
  /**
   * How far a carrier may have moved, jostled by its fleet, and still stand where it did for
   * a craft on its way round it, metres (docs/systems-combat.md §15, #2408).
   */
  CARRIER_STANDS_M: 10,
} as const;

/**
 * Keeping hulls out of each other's water.
 *
 * TUNABLE throughout — the docs never specify collision, and they would not,
 * because this is not a mechanic. What it protects *is* spec'd, though: a
 * stack of hulls at one coordinate is one acoustic position, which would let
 * the renderer and the Echo Layer disagree with each other about how large a
 * force is (docs/systems-echo.md §4).
 */
export const SEPARATION = {
  /**
   * Fraction of an overlap resolved per tick. Below 1 so a crowd settles
   * instead of oscillating; high enough that a fleet spreads within a second.
   */
  STIFFNESS: 0.45,
  /** Closer than this counts as exactly stacked, with no axis to push along. */
  COINCIDENT_EPSILON_M: 0.01,
  /** Spatial-hash cell for the separation query. A few hull lengths. */
  CELL_M: 200,
  /**
   * How fast a hull drawn clear over or under a work is moved out beside it,
   * metres a second, when its depth order ends inside the work
   * (docs/systems-depth.md §2, #2370). A hull inside a work is put out in one
   * step, since the player can see that state is wrong. This one is not in it
   * yet, and one step threw a hauler rising to its depot up to 173 m sideways.
   * Faster than any hull that takes a depth order, so none presses back in.
   *
   * And how fast a hull that sets out from inside one at rest draws clear of it, or the two part
   * where that one makes room for it. One step sprang it 104 m (#2547).
   */
  EASE_OUT_MPS: 150,
  /**
   * On volumetric ground, how far one hull may come to lie in another by its climb or its dive
   * before the two give way alike, as a share of the distance that keeps them apart at one depth
   * (docs/systems-depth.md §2, #2547).
   */
  DEEP_IN: 0.25,
  /**
   * How far off dead opposite a hull the edge point it is sent to is kept,
   * radians (#1214). A move to a point inside a footprint is sent to the edge
   * nearest it; with the hull on the far side, straight through the centre,
   * the push out and the course cancel and the hull never turns. A point
   * closer than this to dead opposite is turned until it is this far off,
   * further to the side it already leans and counter-clockwise on an exact
   * tie, so the hull has a side to slide to. An arc along the edge of 17 m for
   * a Light Scout at a Refinery, and 30 m for a Bulwark at a Bastion. A point
   * beyond the footprint is not moved; a course this close to dead through the
   * centre is slid along the edge as if it were this far off instead (#1413).
   */
  OPPOSITE_TIE_RAD: 0.1,
} as const;

/** TUNABLE — Tier 2 reports position blurred by this fraction. SPEC says 15%. */
export const BEARING_BLUR_FRACTION = 0.15;

/**
 * Scattered water — docs/systems-echo.md §3 "Scattered water".
 *
 * A contact resolved through Resonance Field cells is reported on a bearing
 * that lies and at a range that reads long, at every tier that carries a
 * bearing — Classification names the hull, the Fields still misplace it. Both
 * errors scale with the fraction of the listener-to-emitter path that crosses
 * scattered cells, so a hull one cell into the Fields is barely misplaced and
 * one heard across a kilometre of crystal is misplaced by the full figure.
 *
 * The lie is hashed off the match seed, the pair and the tick — never drawn
 * from `world.rng` — so a replay and both clients agree and adding a contact
 * shifts nobody else's dice. See `scatterContact` for the shape of it.
 *
 * One listener cannot solve it and two can (§3 "Two ears"): a player holding
 * the emitter from two hulls on a cross bearing is told the truth. That is
 * what makes the Fields a rule rather than dice — the lie is bounded, and the
 * way out costs a second hull committed to the water.
 */
export const SCATTER = {
  /** SPEC — §3: up to ±30° on a path that is all crystal. */
  MAX_BEARING_ERROR_RAD: (30 * Math.PI) / 180,
  /**
   * SPEC — §3: range reads up to 15% long, and never short. A scattered
   * return is a multipath return — it arrived late and from the wrong side —
   * so the lie is outward only. It is also what makes the bearing lie a wall
   * rather than a puzzle: with the range exact, a program that knew which of
   * its hulls listened could intersect two range circles from a moving
   * listener and recover a stationary target in two Echo ticks.
   *
   * Deliberately its own constant beside `BEARING_BLUR_FRACTION`'s 15%: that
   * one is symmetric and this one is not, and a shared number would invite a
   * shared sign.
   */
  MAX_RANGE_STRETCH: 0.15,
  /**
   * TUNABLE — the share of the lie that stands for the whole match, per
   * observer-and-emitter pair. The rest drifts. Neither half is enough on its
   * own: a lie that only stood could be solved from two Echo ticks of a
   * moving listener, and one that only drifted would average back to the
   * truth over a long enough watch. Together, no number of samples from one
   * listener recovers the truth; `CROSS_BEARING_RAD` below is the way out.
   */
  STANDING_FRACTION: 0.5,
  /**
   * TUNABLE — seconds between the drift's re-rolls. The reported bearing
   * eases from one hashed value to the next over this interval
   * (docs/audio-direction.md §9: "slow phase drift"), so a contact in the
   * Fields slides rather than jumps. A jump every Echo tick would read as
   * noise; the target emotion is dread, not confusion.
   */
  DRIFT_PERIOD_S: 2,
  /**
   * SPEC — §3 "Two ears": the Fields cannot lie to a player who holds a
   * bearing on the emitter from two listeners at least this far apart, seen
   * from the emitter. Deliberately the same figure as the bearing bound, so
   * the rule a player carries is one number — the Fields lie by up to 30°,
   * and two ears 30° apart tell the truth. Two hulls in convoy are one ear:
   * a pair 100 m apart hearing something 1,000 m away are 6° apart.
   */
  CROSS_BEARING_RAD: (30 * Math.PI) / 180,
  /**
   * SPEC — docs/audio-direction.md §5: on a ping in a Resonance Field "one to
   * three of them are false". Per transmission, from a pinger standing in a
   * scattered cell.
   */
  PHANTOMS_MIN: 1,
  PHANTOMS_MAX: 3,
  /** TUNABLE — a phantom is never nearer the pinger than this, metres. */
  PHANTOM_MIN_RANGE_M: 200,
  /**
   * TUNABLE — nor this near anything real inside the reveal, metres. A
   * phantom on top of a true return would be a true return with a second
   * marker, which is a rendering bug and not a lie.
   */
  PHANTOM_CLEARANCE_M: 150,
  /** TUNABLE — placements tried before a phantom is given up on. */
  PHANTOM_PLACEMENT_TRIES: 8,
} as const;

/**
 * The classic RTS economic loop: node -> mine (loudly) -> haul home -> deposit.
 * All TUNABLE except where noted; the *shape* — that income is a continuous
 * noise source — is SPEC (docs/economy.md §1).
 */
export const ECONOMY = {
  /** Nodules each player holds at match start. */
  STARTING_NODULES: 600,
  /** Nodules a harvester carries per trip at Standard throttle. */
  CARGO_CAPACITY_NODULES: 50,
  /** Fill rate on the node, nodules per second. Throttle-independent. */
  MINING_RATE_PER_S: 10,
  /** Close enough to a node to mine it, metres. */
  MINING_RANGE_M: 80,
  /** Extra reach beyond a depot structure's footprint to dock and deposit. */
  DEPOSIT_RANGE_M: 60,
  /** Nodules in a field at match start. */
  NODE_STARTING_AMOUNT: 3000,
  /**
   * Working depth of a nodule field a map does not seat itself: Mid-Water,
   * where docs/economy.md §2 puts the density and a PR-2 hull is at home. A
   * map's `depthM` overrides it — Shift Change's fields lie at the working
   * level below the layer (docs/mission-shift-change.md §11, #1282).
   */
  NODULE_FIELD_DEPTH_M: 600,
} as const;

/**
 * Per-resource extraction character. docs/economy.md §2 and §7.
 *
 * The crystal's whole argument is depth: it is worth having only because
 * reaching it costs a commitment. So it is slower to cut, louder to cut, and
 * lives in water that bills you for standing in it — SPEC in shape, TUNABLE in
 * number.
 *
 * `miningSigPremium` is added to whatever the throttle is already emitting
 * (§3), which lands Standard-throttle crystal work at 65 SIG — the middle of
 * the doc's 60-70 band — while keeping the throttle a live decision surface
 * rather than something the resource overrides.
 */
export const RESOURCE: Record<
  ResourceKind,
  { name: string; miningSigPremium: number; rateMultiplier: number }
> = {
  [ResourceKind.Nodule]: { name: 'Nodule', miningSigPremium: 0, rateMultiplier: 1 },
  [ResourceKind.ResonanceCrystal]: {
    name: 'Resonance Crystal',
    miningSigPremium: 20,
    rateMultiplier: 0.45,
  },
};

/**
 * The Abyssal crystal economy. docs/economy.md §7 — "a round trip with a clock
 * on it", run as raids rather than expansions by everyone but the Directorate.
 */
export const CRYSTAL = {
  /** Working depth of a crystal field. Abyssal band, so PR-3 or crush. */
  FIELD_DEPTH_M: 2400,
  /** Units in a crystal field at match start. Scarcity is the match clock. */
  FIELD_STARTING_AMOUNT: 900,
  /** A hold carries less crystal than nodules — it is dense, awkward cargo. */
  CARGO_CAPACITY: 20,
  /** Crystal nodes ignore the depth check within this tolerance, metres. */
  WORKING_DEPTH_TOLERANCE_M: 60,
} as const;

/**
 * SPEC — docs/economy.md §3, the noise curve: yield and SIG are tied, and a
 * harvester that takes less is quieter. SIG values are the mid-points of the
 * doc's bands.
 *
 * The multiplier scales *how much a trip brings home*, not how fast the hold
 * fills. Scaling the fill rate was the obvious reading and was measurably
 * wrong: cargo is capped per trip and a round trip is dominated by travel, so
 * Overburden saved about a second out of forty-five and earned Standard's
 * income for Standard-plus-23 SIG — strictly dominated, with no upside at all.
 * Against cargo the lever bites directly, and the time cost survives too: the
 * fill rate is fixed, so a bigger hold means longer on the node at the louder
 * setting.
 */
export const HARVEST_THROTTLE: Record<HarvestThrottle, { cargoMultiplier: number; sig: number }> = {
  [HarvestThrottle.Idle]: { cargoMultiplier: 0, sig: 12 },
  [HarvestThrottle.Trickle]: { cargoMultiplier: 0.4, sig: 25 },
  [HarvestThrottle.Standard]: { cargoMultiplier: 1.0, sig: 45 },
  [HarvestThrottle.Overburden]: { cargoMultiplier: 1.4, sig: 68 },
};

/**
 * The Commune's quiet economy — docs/economy.md §6.
 *
 * §6 opens their section with two numbers the simulation has never had:
 * "Harvest SIG 18 where others sit at 50, and organic refineries that run at
 * 30–40 instead of 55–75." Everything else about the Commune was built — the
 * kelp they move freely through, the bloom-share anchored to exposed ground,
 * the bed it is paid out of — while the one figure that makes them *the quiet
 * navy while working* was the roster's, same as anybody's.
 *
 * It is a doctrine number rather than a hull stat on purpose, and
 * docs/mission-tend.md §3 says why: their answer to "how loud should the work
 * be" is not a lever, it is "a number they bred into the equipment". So it
 * scales what the gear emits and leaves the throttle a decision surface —
 * see `harvestSigFor`.
 */
export const COMMUNE_ECONOMY = {
  /**
   * SPEC — §6's 18, the figure everyone else harvests at fifty against
   * (docs/mission-tend.md §3). What a Commune hull working a node at Standard
   * emits, and the anchor the whole curve is scaled to.
   */
  HARVEST_SIG: 18,
  /**
   * SPEC — §6's "organic refineries that run at 30–40", at the mid-point the
   * roster's own Refinery takes from its 55–75 band. One figure rather than
   * two because the Refinery is 65 idle *and* active: "a refinery hums
   * forever; that is its identity" (docs/economy.md §4).
   */
  REFINERY_SIG: 35,
} as const;

/**
 * What a hull working a node emits — docs/economy.md §3 and §6.
 *
 * The one statement of it, read by acoustics and by the AI commander's model
 * of its own haulers, because a commander that mis-hears itself throttles at
 * the wrong moments.
 *
 * Two things compose here and only one of them is the navy's:
 *
 * - **The throttle** is the gear running, and the Commune's gear is quieter.
 *   Scaled rather than replaced, so Trickle stays quieter than Standard and
 *   Overburden louder: their doctrine moves the whole curve down, it does not
 *   flatten it into one figure.
 * - **The resource premium** is the rock coming apart, and rock does not care
 *   whose dredge is on it. Added after the scale, so a Commune hull cutting
 *   crystal at Standard is 18 + 20 rather than a quieter 26 — quieter gear,
 *   same loud rock.
 *
 * The ratio is derived at the call rather than stored, because the balance
 * CLI can `--set HARVEST_THROTTLE.Standard.sig` and a cached multiplier would
 * quietly stop meaning "the Commune's 18".
 */
export function harvestSigFor(
  faction: Faction,
  throttle: HarvestThrottle,
  kind: ResourceKind
): number {
  const gear = HARVEST_THROTTLE[throttle].sig;
  const scaled =
    faction === Faction.Pelagia
      ? gear * (COMMUNE_ECONOMY.HARVEST_SIG / HARVEST_THROTTLE[HarvestThrottle.Standard].sig)
      : gear;
  return scaled + RESOURCE[kind].miningSigPremium;
}

/** Base building. Construction is loud — SPEC in kind (docs/systems-echo.md §2), TUNABLE in number. */
/**
 * Berths — the population cap (docs/economy.md §10). SPEC throughout.
 *
 * A hull occupies `UnitStats.berths` from the moment it is queued; the grant
 * is what the commander's standing Bastion and commissioned Foundries add up
 * to, capped at the ceiling. Capacity is loud: the only way to raise the
 * grant is a Foundry, and a Foundry hums. The ceiling is also the engine's
 * promise — at forty berths a four-commander match is at most 160 hulls, the
 * entity count the Echo pass is budgeted against (docs/tech-stack.md).
 */
export const BERTHS = {
  /** Berths the Bastion grants by standing. */
  BASTION: 16,
  /** Berths each commissioned Foundry adds. A site under construction adds none. */
  FOUNDRY: 8,
  /**
   * SPEC — docs/units.md, the Slipway: "+8 berths while commissioned, to the
   * ceiling of 40". The Foundry's grant, so the ceiling is a Bastion, two
   * Foundries and a Slipway.
   */
  SLIPWAY: 8,
  /** The most any commander may hold, however many Foundries stand. */
  CEILING: 40,
} as const;

export const CONSTRUCTION = {
  /**
   * The depth a structure sits at, and the depth the ground must admit it at.
   *
   * Mid-Water, where a PR-2 hull is at home. Lives here because three places
   * need to agree about it now that ground can refuse: the spawn that seats a
   * structure, the placement rule that rejects one over shallow ground, and the
   * map tests that hold authored maps to the same bar. A structure cannot rise
   * the way a hull can, so a disagreement here is a building inside a plateau.
   */
  WORKING_DEPTH_M: 600,
  /** Sustained SIG at the site while a structure is being commissioned. */
  SITE_SIG: 70,
  /**
   * New structures must rise within this range of an existing own structure.
   *
   * SPEC — docs/economy.md ("Reaching a tap is a commitment") and docs/units.md
   * (construction rules). 1,500 m rather than the 1,200 m it started at, and
   * the same number as `STANDING_WAVE.PAIR_RANGE_M` by decision rather than
   * coincidence (#372): a Spire chained off its partner always pairs.
   */
  BUILD_RADIUS_M: 1500,
  /** Fraction of max HP a structure has the moment the site is placed. */
  INITIAL_HP_FRACTION: 0.1,
} as const;

/**
 * Faction signature structure auras (docs/units.md, faction structures).
 * Each is an argument about sound or depth: the Barge bends propagation, the
 * Cantor sharpens ears, the Spire rents out depth. All apply to completed,
 * allied structures only — a construction site projects nothing.
 */
export const STRUCTURE_AURAS = {
  /** SPEC — Baffle Barge: allied units inside emit through PF × this. */
  BAFFLE_BARGE: {
    RADIUS_M: 400,
    PF_FACTOR: 0.6,
  },
  /** SPEC — Cantor: allied units inside listen at HYD + bonus, capped. */
  CANTOR: {
    RADIUS_M: 1200,
    HYD_BONUS: 25,
    HYD_CAP: 95,
  },
  /** SPEC — Sounding Spire: allied units inside operate at PR + 1. */
  SOUNDING_SPIRE: {
    RADIUS_M: 600,
    PR_BONUS: 1,
  },
  /**
   * SPEC — Spore Veil (docs/systems-echo.md §8): SYMMETRIC, unlike the other
   * three — everything inside, friend or foe, emits at SIG_FACTOR and
   * listens at BLIND_HYD. It hides them from you and you from them.
   */
  SPORE_VEIL: {
    /** TUNABLE — the cloud's reach; the doc pins the effect, not the size. */
    RADIUS_M: 350,
    SIG_FACTOR: 0.4,
    /** Hydrophone-blind: threshold 10× baseline; deaf past point blank. */
    BLIND_HYD: 5,
  },
} as const;

/**
 * The reach of a nursery — a Bastion's, and the Bower's for the same reason.
 *
 * One number with two readers (docs/units.md: the Spinner "regrows one every
 * 40 s while inside a Spore Veil or within 300 m of a Bastion", and the Bower
 * "is a nursery within 300 m"), so the hull and the building cannot drift into
 * disagreeing about how far a mine grows from its source.
 */
const NURSERY_RADIUS_M = 300;

/**
 * The effect hulls of docs/units.md's rung roster (#461) — each the mechanism
 * one of the signature structures already has, on a hull: the Precentor's
 * dome is the Cantor's, the Cantus's and the Sower's grant is the Spire's, the
 * Spinner's magazine is the mine cap's, and the Tender is the one mechanism
 * the simulation did not have. All SPEC, cited to the hull's stat block.
 */
export const HULL_EFFECTS = {
  /** SPEC — Tender: "15 HP/s to one allied hull within 300 m, nearest first". */
  TENDER: {
    REPAIR_HP_PER_S: 15,
    RADIUS_M: 300,
  },
  /**
   * SPEC — Spinner: "carries 4 mines against the roster's one, and regrows one
   * every 40 s while inside a Spore Veil or within 300 m of a Bastion".
   */
  SPINNER: {
    MAGAZINE: 4,
    REGROW_S: 40,
    BASTION_RADIUS_M: NURSERY_RADIUS_M,
  },
  /**
   * SPEC — Precentor: "+10 HYD within 500 m to allied hulls, capped at 95". The
   * cap is the Cantor's: under a dome as well it adds nothing.
   */
  PRECENTOR: {
    RADIUS_M: 500,
    HYD_BONUS: 10,
  },
  /**
   * SPEC — Cantus: "Stationary for 10 s it sings: +1 PR within 300 m, and SIG
   * 80 in every quarter. Moving, it is silent and grants nothing."
   */
  CANTUS: {
    RADIUS_M: 300,
    PR_BONUS: 1,
    STATIONARY_S: 10,
  },
  /**
   * SPEC — Sower: "After 20 s stationary it is seeded, and grants +1 PR within
   * 400 m to allied hulls for as long as it stands there." The grant does not
   * stack with the Spire's, exactly as the Spire's does not with itself.
   */
  SOWER: {
    RADIUS_M: 400,
    PR_BONUS: 1,
    STATIONARY_S: 20,
  },
  /**
   * The Blight's spore — docs/systems-combat.md §9, "A weapon that is not a
   * weapon". A Deepbloom strain seeded on a structure.
   *
   * A percentage of *maximum* hull rather than of current, so it is linear and
   * finite: 1% a second for 60 s is 60% of the wall and never the last of it.
   * A percentage of current hull would decay asymptotically and never finish,
   * which reads as the same sentence and is a different weapon — one that can
   * be left running instead of followed up.
   *
   * The silence is the design claim (§9): a structure under a spore emits
   * exactly what it emitted before, so the first sign is the hull falling.
   * There is a test that the target's SIG does not move while it dies.
   */
  BLIGHT: {
    /** Fraction of maximum hull taken each second. */
    PER_S: 0.01,
    /** Seconds the strain lives. 60% of the wall, and then nothing. */
    DURATION_S: 60,
    /** How close the Blight must be to seed one, metres. */
    RANGE_M: 350,
    /** Seconds before the same hull can seed another. */
    COOLDOWN_S: 45,
  },

  /**
   * The Lure's song — docs/systems-combat.md §9, and docs/bestiary.md §2's
   * modifier table with a source, a radius and a clock.
   *
   * The Directorate does not knock a wall down; it tells the Drift where the
   * wall is. Worth nothing against a base nothing lives near, which is what a
   * Biomass price should buy.
   */
  LURE: {
    /** Seconds the song runs. */
    SONG_S: 60,
    /** What fauna hear from anything inside the radius, multiplied. */
    AGGRO_MULTIPLIER: 2,
    /** How far from the sung point the weighting reaches, metres. */
    RADIUS_M: 500,
    /** Seconds before the same hull can sing again. */
    COOLDOWN_S: 90,
  },

  /**
   * SPEC — Antiphon: "Every hull it disembarks carries +1 PR for 20 s, the
   * Spire's grant on a clock. It does not stack with a Spire, a Cantus or a
   * Sower — one band rented, never two — and it does not renew."
   */
  ANTIPHON: {
    PR_BONUS: 1,
    GRANT_S: 20,
  },

  /**
   * The Bower's cloud and its nursery — docs/units.md, "The line hulls, and
   * the anchor". Nothing here is new: a Spore Veil at half the size, carried
   * by a hull that can be killed, plus the Bastion's nursery reach.
   *
   * The radius is **derived** from the structure's rather than written down,
   * because the claim the entry makes is "half a Spore Veil" and not "175 m".
   * A cloud retuned on the building has to take the hull with it, or the
   * sentence in the doc quietly stops being true.
   */
  BOWER: {
    /** Half the structure's cloud. Everything else about it is identical. */
    VEIL_RADIUS_M: STRUCTURE_AURAS.SPORE_VEIL.RADIUS_M / 2,
    /**
     * How far a Spinner may be and still regrow beside it. Deliberately wider
     * than the cloud, so a swarm can rearm without also going deaf.
     */
    NURSERY_RADIUS_M,
    /**
     * Seconds stationary before the cloud is grown out — the longest clock in
     * the roster, against the Cantus's 10 and the Sower's 20. An anchor is a
     * decision to stop, and half a minute is what makes it one.
     */
    STATIONARY_S: 30,
  },
} as const;

/**
 * A hull in a hold — docs/systems-echo.md §3, docs/units.md "The transports".
 *
 * A transport carries hulls; a carried hull is not in the water and is heard
 * only as the load on its carrier. The load is the one SPEC figure here. The
 * boarding distances are the doc's too, but as a description of the
 * mechanism rather than a balance number — TUNABLE, expected to move.
 */
export const HOLD = {
  /**
   * SPEC — systems-echo.md §3: "+3 per berth carried, at every posture,
   * Silent Running included". Added after the posture chain, so a hold
   * cannot be hushed, and before the veil's cut, so a cloud still muffles it.
   */
  SIG_PER_BERTH: 3,
  /**
   * TUNABLE — a hull boards its carrier with this much water or less between the two hulls.
   * From hull to hull and not from middle to middle: a Bulwark and a Freighter lie 155 m
   * apart, middle to middle, when they touch, so a range from the middle kept them apart...
   */
  BOARD_RANGE_M: 150,
  /** ...and this close to its depth. A Freighter loads shallow or not at all. */
  BOARD_DEPTH_M: 100,
  /**
   * TUNABLE — the ring a disembarking hold lands in, as a multiple of the
   * carrier's own radius. Wide enough that separation does not have to
   * untangle a Bulwark from the hull that brought it.
   */
  LANDING_RING_RADII: 2.5,
} as const;

/**
 * A flight, and the deck that builds it — docs/systems-combat.md §15,
 * docs/units.md "The carriers" (wave 8 of docs/roster-plan.md, #838).
 *
 * The figures a *hull* owns — how many craft its deck holds, how long one
 * takes to rebuild, and which craft it is — are in the stat block, because
 * they are what the four carriers differ in. What is here is what they share,
 * and what a flight is bounded by.
 *
 * The opposite of `HOLD` in every respect that matters: a hold takes hulls out
 * of the water and a deck puts them in. The one rule the two share is the last
 * one, and it is shared on purpose — the load dies with the carrier, and so
 * does the flight, for the same reason and in the same place in `Match.reap`.
 */
export const FLIGHT = {
  /**
   * SPEC — §15: "a live enemy within the tether, 1,200 m of the carrier", and
   * "a craft beyond 1,200 m of its carrier drops what it is doing and comes
   * back". One figure doing both jobs, deliberately: the reach a deck launches
   * over is the reach its craft may operate at, so a carrier can never put a
   * craft somewhere it could not have launched at.
   *
   * A Cruiser's gun is 900 m and the Tocsin's is 1,400; a carrier is therefore
   * inside the reach of the fight it is having, which is the whole of what
   * stops a flight being a raid.
   */
  TETHER_M: 1200,
  /**
   * SPEC — §15: "a +35 SIG transient for the standard spike length — the deck
   * opening, the craft clearing it — on the hull, never on the craft".
   *
   * Put through `applyFiringSpike`, which is what makes an ordered launch out
   * of silence break that silence at the usual +40: a launch is the loudest
   * thing a carrier does, and it is the only thing a carrier does at all.
   */
  LAUNCH_SIG: 35,
  /** SPEC — §15: "at most one every 4 s". A deck is not a volley. */
  LAUNCH_INTERVAL_S: 4,
  /**
   * SPEC — §15: "endurance is 120 s for every craft in the game".
   *
   * The bound that stops a carrier accumulating a fleet out of a deck that
   * rebuilds for free, and it is sized against the rebuild figures rather than
   * chosen: 120 s against a 24–60 s rebuild is a deck that can just sustain its
   * own capacity. A craft that runs out is not killed — nothing is credited, no
   * residue is laid, and the cell simply stops.
   */
  ENDURANCE_S: 120,
  /**
   * TUNABLE — the ring a craft is launched onto, as a multiple of the
   * carrier's own radius. `HOLD.LANDING_RING_RADII`'s figure and its reason:
   * far enough out that separation does not have to untangle the craft from
   * the hull that launched it.
   */
  LAUNCH_RING_RADII: 2.5,
  /**
   * TUNABLE — how far off its carrier a craft with nothing to do stations.
   *
   * Well inside the tether, so ordinary station-keeping never trips the recall
   * above, and outside the launch ring, so a flight reads as a screen around
   * its carrier rather than as a stack on top of it.
   */
  STATION_RING_M: 260,
} as const;

/**
 * Rank — docs/systems-progression.md §3, the veterancy half of the rung.
 *
 * Per hull, three ranks, earned and never bought. Every figure is §3's table
 * or one of its four rulings (#1785), so all of it is SPEC. The readers are in
 * `rank.ts`; the server credits experience in `sim/systems/rank.ts`.
 */
export const RANK = {
  /**
   * SPEC — §3: the third rank "is the ceiling".
   */
  MAX: 3,
  /**
   * SPEC — §3's table, the experience each rank needs, in multiples of the
   * hull's *listed* maximum hull (ruling 3: neither a Plate Refit nor an
   * earlier rank raises the bar). Indexed by rank, so rank 0 needs nothing.
   */
  THRESHOLDS: [0, 1.0, 3.0, 6.0],
  /**
   * SPEC — §3's table: +10% max hull a rank, from rank 0. Multiplied with the
   * Plate's 1.15 rather than added to it (ruling 4), so a purchase and a rank
   * compound in whichever order they came.
   */
  HULL_FACTOR: [1, 1.1, 1.2, 1.3],
  /**
   * SPEC — §3's table: +5% gun damage a rank. Guns only: "torpedo damage is
   * untouched", so a rank multiplies the endless weapon and not the decisive one.
   */
  GUN_FACTOR: [1, 1.05, 1.1, 1.15],
  /**
   * SPEC — §3: experience is "damage dealt, plus half the damage taken and
   * survived". The share of a survived hit that counts.
   */
  TAKEN_SHARE: 0.5,
  /**
   * SPEC — §3's second ruling: survived means survived the *fight*, so a
   * survived hit is banked and credited once the hull has gone this long
   * without another. The fight is the under-fire alert's engagement, the one
   * number the game already uses for "the same fight" (#1785), so the ear, the
   * log and the ledger agree about when a fight ends.
   *
   * It is why a fresh duel stays inside docs/systems-combat.md §9's band:
   * credited as it landed, half of each hit taken ranked both Corvettes on
   * their sixth exchange and healed them into a tenth shot, 16.2 s.
   */
  QUIET_S: PERSISTENCE.UNDER_FIRE_REARM_S,
} as const;

/**
 * What the room will accept off the socket, before anything reads it — #628.
 *
 * Both numbers are bounds rather than balance: they say how much a *client*
 * may ask the room to do in one message and in one second, which is a
 * property of the socket and not of the game. They live here because
 * `wire.ts` declares the shape that spends them and `MatchRoom` enforces it,
 * and a constant that has to exist in two packages will eventually disagree
 * with itself.
 *
 * Neither is a balance number, so neither is inside `CLAUDE.md`'s freeze.
 */
export const WIRE = {
  /**
   * TUNABLE — the most ids one message may carry in an array field.
   *
   * Every `unitIds` handler loops the array synchronously, on the thread that
   * runs the 60 Hz step, so before this the cost of one message was whatever
   * the sender chose to make it. Nothing caps a player's fleet, so this is a
   * bound on the *selection* rather than on the roster — but the roster is
   * what a select-all can name, and `tools/balance/baselines/
   * four-faction-baseline.md` puts the busiest navy's whole match at about
   * forty hulls built against as many lost. 256 is several times the largest
   * fleet that has ever existed in a measured match, which is what makes it a
   * bound on abuse rather than on play. A message that exceeds it is refused
   * whole rather than truncated — a half-applied order is a worse answer than
   * no order.
   */
  MAX_IDS: 256,
  /**
   * TUNABLE — the most messages one client may send inside `BUDGET_WINDOW_MS`.
   *
   * Declared rather than implicit, which is the point: before this the
   * frequency a client could order at was unbounded and nothing said so.
   * Sized for a person rather than for the wire — a drag-select and a burst of
   * orders is a few messages a second, and the client's own UI cannot emit
   * near this — so the budget binds a script and not a player.
   */
  MAX_MESSAGES_PER_WINDOW: 240,
  /** TUNABLE — the window the count above is spent in. */
  BUDGET_WINDOW_MS: 1000,
} as const;

/**
 * What the error-report route will take from a hosted client (#1576).
 *
 * Bounds, like `WIRE`: the route is public and anonymous, so these say how much
 * one stranger may write into the owner's log, not anything about the game.
 * Here because the client trims a report to fit them and the server refuses one
 * that does not, and the two must not disagree.
 *
 * None is a balance number, so none is inside `CLAUDE.md`'s freeze.
 */
export const REPORTS = {
  /**
   * TUNABLE — the largest body the route reads, in bytes. A stack of the
   * length below, a message and the tags fit with room to spare; anything
   * larger is answered 413 before it is parsed.
   */
  MAX_BODY_BYTES: 8192,
  /** TUNABLE — characters of an error's message kept, client and server alike. */
  MAX_MESSAGE_CHARS: 500,
  /**
   * TUNABLE — characters of a stack kept. A production bundle ships without
   * source maps (`vite.config.ts`), so a frame is a chunk name and an offset,
   * and the first few dozen frames are the ones that say where.
   */
  MAX_STACK_CHARS: 4000,
  /**
   * TUNABLE — reports one address may send inside `WINDOW_MS`. A broken frame
   * loop throws sixty times a second; the client sends each distinct error once,
   * so this binds a script, not a player whose session is falling apart.
   */
  MAX_PER_WINDOW: 30,
  /** TUNABLE — the window the count above is spent in. */
  WINDOW_MS: 60_000,
  /**
   * TUNABLE — reports the route takes from every address together inside
   * `WINDOW_MS` (`docs/threat-model.md`, TM-004). The count per address binds one
   * script; this binds a flood from many addresses, which that count cannot.
   * Four addresses' full rate, while a playtest's whole group sends a handful.
   */
  MAX_PER_WINDOW_ALL: 120,
  /**
   * TUNABLE — reports one page load sends at most. A session that has thrown
   * this many distinct errors has said what it can; the rest is noise.
   */
  MAX_PER_PAGE: 20,
  /**
   * TUNABLE — addresses the server's limiter remembers. Past it, expired
   * windows are dropped, and if every one is live the table starts over: a
   * flood from that many addresses is not something a per-address count can
   * stop anyway, and an unbounded table is a second way to fill the box.
   */
  MAX_TRACKED_ADDRESSES: 10_000,
} as const;

/**
 * How many rooms one address may ask the matchmaker to make (#1960).
 *
 * Bounds, like `REPORTS`: `POST /matchmake/create` needs no account, and every
 * room it makes is work on the one thread that steps every match
 * (`docs/threat-model.md`, TM-002). Every matchmaking POST is counted except
 * a seat in a room that already exists — `join`, `joinById`, `reconnect` — and
 * only when both paths Colyseus reads agree on it (`src/http/matchmaking.ts`
 * in the backend): a flaky connection must never be refused its way back into
 * its own match.
 *
 * None is a balance number, so none is inside `CLAUDE.md`'s freeze.
 */
export const MATCHMAKING = {
  /**
   * TUNABLE — counted requests one address may send inside `WINDOW_MS`. A
   * player makes one per lobby, mission or study they open, so this binds a
   * script; it is generous because a household or an office shares one address.
   */
  MAX_CREATES_PER_WINDOW: 30,
  /** TUNABLE — the window the count above is spent in. */
  WINDOW_MS: 60_000,
  /** TUNABLE — addresses the limiter remembers, for `REPORTS`' reason. */
  MAX_TRACKED_ADDRESSES: 10_000,
} as const;

/**
 * How much of the one thread that steps every match a stranger may hold (#1961).
 *
 * `MATCHMAKING` bounds how fast rooms are made; this bounds how many run. A
 * socket that joins a room it made, seats three Veteran commanders and readies
 * holds a 60 Hz match with nobody watching, and four such seats cost 13 to 15 ms
 * of the thread per match second (`docs/threat-model.md`, TM-003). A room is
 * *held* from the first seat a socket takes in it until its last such seat is
 * released, and that is what the first two count (`src/rooms/admission.ts` in
 * the backend); an unjoined room holds nothing, and Colyseus disposes it when
 * its seat reservation lapses (15 s).
 *
 * A full server refuses a new room rather than lag the ones running: the
 * refusal is the cost, paid by whoever arrives last.
 *
 * None is a balance number, so none is inside `CLAUDE.md`'s freeze.
 */
export const ADMISSION = {
  /**
   * TUNABLE — rooms held at once, across every address. Twenty-four at the
   * measured worst, four Veteran seats each, is about 360 ms of every second:
   * a third of the thread, which leaves the rest for the Echo pass's spikes.
   */
  MAX_LIVE_ROOMS: 24,
  /**
   * TUNABLE — rooms one address may hold at once. Two, because a household or
   * an office shares one address and may run two matches; a lobby of four
   * players behind one address is one room, and costs one.
   */
  MAX_ROOMS_PER_ADDRESS: 2,
  /**
   * TUNABLE — WebSocket connections one address may hold open, counted at the
   * upgrade, before Colyseus sees the socket (`src/http/sockets.ts` in the
   * backend). Eight is that lobby of four with a spare tab each.
   */
  MAX_SOCKETS_PER_ADDRESS: 8,
} as const;
