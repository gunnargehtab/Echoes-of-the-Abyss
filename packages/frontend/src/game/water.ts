/**
 * The water as a medium — docs/art-direction.md "Reading the Water" (#836).
 *
 * Until this module the conn view had a *distance* fog over geometry and a
 * flat clear colour everywhere else, so the column between the camera and
 * what it was looking at was drawn by nothing at all. Under the old pinned
 * 55° that never showed, because the seabed filled the frame; the free camera
 * (docs/free-camera.md) put open water in most of it and the void became the
 * picture.
 *
 * Three terms, one rule. The rule is the seabed's — **depth is luminance**
 * (docs/art-direction.md "Reading the Sea Floor") — applied to the water
 * rather than to the ground, so the two agree instead of competing:
 *
 * 1. `WATER_RAMP`, depth to colour. One table, read by every term here.
 * 2. The fog over geometry, whose *colour* is that ramp sampled at the water
 *    the ray actually crossed rather than one constant for the whole map.
 * 3. The backdrop, which draws the same water where there is no geometry at
 *    all, graded from the focus by the ray. It dissolves the horizon wherever
 *    the far seabed is as deep as the water drawn behind it, because both
 *    terms read one ramp; far ground at another depth keeps an edge, and that
 *    edge is meant (#1023, docs/free-camera.md Phase 5).
 *
 * Marine snow rides along as the fourth: the medium you can *feel*, because
 * it is the only one of the four that parallaxes when the camera moves.
 *
 * **Texture, not information** (docs/art-direction.md, the same law the
 * seabed relief is under). The simulation never reads any of this, no
 * gameplay quantity derives from it, and the ramp carries no hue of its own:
 * hue belongs to the biome, and the biome is what the Echo Layer prices sound
 * by. The water is one blue that changes brightness, so it can never be
 * mistaken for a propagation factor.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ConstantAlphaFactor,
  CustomBlending,
  Matrix4,
  Mesh,
  NormalBlending,
  OneFactor,
  OneMinusConstantAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  ShaderChunk,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type Material,
} from 'three';
import { DEPTH, HIGH_GRAPHICS, LID, THERMOCLINE } from '@echoes/shared';
import { DEPTH_VISUAL_M_PER_M } from './perspectiveTerrain.ts';
import { DREAM_LOOP, dreamSnowNear } from './dreamLoop.ts';
import { EXTERIOR_FADE_GLSL } from './worldBorder.ts';

// -------------------------------------------------------------- the ramp

interface WaterStop {
  readonly depthM: number;
  /** Authored in sRGB, like every other colour in the palette. */
  readonly srgb: number;
}

/**
 * The column, top to bottom — SPEC by reference: docs/art-direction.md
 * "Reading the Water" names this table as the ramp it describes, the way it
 * names `seabed.ts` for the biome relief. The stops are TUNABLE; the shape is
 * not.
 *
 * Three of the six depths are the column's own rather than an artist's. The
 * **Lid** (150 m) is where the water turns sour, and is the brightest water a
 * hull can loiter in. The **thermocline** (1,200 m) is the column's one
 * physical boundary — it splits the map acoustically in two — and is where
 * the ramp puts its knee: below it the light story is over. **3,000 m** is the
 * map floor, and its colour is exactly `UI.background`, so the deep end of the
 * new ramp is the flat colour the game already had. Nothing about the abyss
 * changes; the whole change is in the water above it, which is where the void
 * was showing.
 *
 * Reading the two gameplay depths from the constants rather than copying them
 * is deliberate: the water's shape should agree with the column's physics
 * without asserting anything the physics does not (no line is drawn at the
 * thermocline — it is an inflection, not a boundary).
 *
 * The whole ramp is **dark**, and the first cut was not: a brighter top stop
 * put the loudest thing in a low-pitch frame above the horizon, where the
 * water became the picture and the seabed the backdrop. Terrain is already
 * held quieter than contacts (docs/art-direction.md, "Reading the Sea Floor");
 * the water is quieter than terrain, and the gradient rather than the
 * brightness is what does the reading.
 */
const WATER_RAMP: readonly WaterStop[] = [
  { depthM: 0, srgb: 0x0c2a34 },
  { depthM: LID.DEPTH_M, srgb: 0x0a2430 },
  { depthM: 600, srgb: 0x071a25 },
  { depthM: THERMOCLINE.DEPTH_M, srgb: 0x05121b },
  { depthM: 2000, srgb: 0x040c13 },
  { depthM: DEPTH.MAX_M, srgb: 0x03080e },
];

/** The ramp's depths, for a reader that carries its stops somewhere else
 * (waterMedium.ts, the High graphics quality's scene-referred levels). */
export const WATER_RAMP_DEPTHS_M: readonly number[] = WATER_RAMP.map((stop) => stop.depthM);

/** The renderer's working space is linear (`outputColorSpace = SRGBColorSpace`
 * converts on the way out, in `colorspace_fragment`), so every authored sRGB
 * stop is decoded once here rather than per fragment. The fog runs after that
 * conversion, so it encodes the water itself (`installWaterFog`). */
function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const LINEAR_STOPS: readonly Rgb[] = WATER_RAMP.map(({ srgb }) => ({
  r: srgbToLinear(((srgb >> 16) & 0xff) / 255),
  g: srgbToLinear(((srgb >> 8) & 0xff) / 255),
  b: srgbToLinear((srgb & 0xff) / 255),
}));

function smoothstepAt(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * The water's colour at a depth, in the renderer's linear working space.
 *
 * Chained `smoothstep` mixes rather than a linear piecewise lerp: the ramp is
 * then C1-continuous, so a camera sinking through a stop sees no crease. The
 * GLSL below is generated from the same table by the same algorithm, which is
 * what keeps the CPU-side callers (the ember fade, the scene's clear colour)
 * and the shaders from ever disagreeing about what colour the water is.
 */
export function waterColorAt(depthM: number): Rgb {
  const d = Math.min(DEPTH.MAX_M, Math.max(0, depthM));
  let { r, g, b } = LINEAR_STOPS[0]!;
  for (let i = 1; i < LINEAR_STOPS.length; i++) {
    const t = smoothstepAt(WATER_RAMP[i - 1]!.depthM, WATER_RAMP[i]!.depthM, d);
    const stop = LINEAR_STOPS[i]!;
    r += (stop.r - r) * t;
    g += (stop.g - g) * t;
    b += (stop.b - b) * t;
  }
  return { r, g, b };
}

/** Relative luminance, the coefficients the palette's contrast work uses. */
export function waterLuminanceAt(depthM: number): number {
  const { r, g, b } = waterColorAt(depthM);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const f = (value: number): string => {
  const text = value.toFixed(6);
  // GLSL has no implicit int-to-float, so every literal keeps its point.
  return text.includes('.') ? text : `${text}.0`;
};

/**
 * `WATER_RAMP` as GLSL, compiled in as literals rather than uploaded as
 * uniforms.
 *
 * The ramp is static — it is the column, not a setting — and a uniform added
 * to a *global* shader chunk is a uniform three.js does not know to bind, so
 * every fogged material in the scene would have to be wired by hand. Baking
 * the one table into the source keeps a single source of truth and adds no
 * binding surface at all.
 */
function rampGlsl(): string {
  const lines = [
    'float echoesWaterDepthM( const in float worldY ) {',
    `  return -worldY / ${f(DEPTH_VISUAL_M_PER_M)};`,
    '}',
    'vec3 echoesWaterColor( const in float depthM ) {',
    `  float d = clamp( depthM, 0.0, ${f(DEPTH.MAX_M)} );`,
    `  vec3 c = vec3( ${f(LINEAR_STOPS[0]!.r)}, ${f(LINEAR_STOPS[0]!.g)}, ${f(LINEAR_STOPS[0]!.b)} );`,
  ];
  for (let i = 1; i < LINEAR_STOPS.length; i++) {
    const stop = LINEAR_STOPS[i]!;
    lines.push(
      `  c = mix( c, vec3( ${f(stop.r)}, ${f(stop.g)}, ${f(stop.b)} ), ` +
        `smoothstep( ${f(WATER_RAMP[i - 1]!.depthM)}, ${f(WATER_RAMP[i]!.depthM)}, d ) );`
    );
  }
  lines.push('  return c;', '}');
  return lines.join('\n');
}

/** Exposed for the test that holds the generated GLSL to the same table the
 * TypeScript ramp reads. */
export const WATER_RAMP_GLSL = rampGlsl();

// ---------------------------------------------------------------- reach

/**
 * How far the water lets you see, in world units, at a given dolly — TUNABLE.
 *
 * **The colour is absolute and the reach is relative**, and the split is the
 * whole of this module's honesty. A metre of depth is always the same colour,
 * at every zoom, so "depth is luminance" is never scaled or lied about. How
 * far the medium reaches *does* follow the frame, because the alternative
 * fails gate 7: a true clear-water visibility of a couple of kilometres makes
 * the strategic dolly — which puts the eye twenty kilometres out — a uniform
 * black wash with the player's own base inside it, and a chart nobody can read
 * is not a view. Readability outranks richness
 * (docs/graphics-standards.md gate 7), so the reach breathes and the ramp does
 * not.
 *
 * `WATER_REACH_DOLLIES` is picked so the thing the camera is *pointed at*
 * stays crisp: with exp² falloff, a subject one dolly away sits at
 * 1 - exp(-(1/3.2)²) ≈ 9% fog, and the frame dissolves from about three
 * dollies out. The floor stops a player who dollies all the way in from
 * losing the hull they dollied in to see.
 */
export const WATER_REACH_DOLLIES = 3.2;
export const WATER_REACH_MIN_M = 900;

/**
 * The free-water study's reach — TUNABLE, development-only
 * (docs/free-water-slice.md §9, "Water medium", change 1).
 *
 * The owner's frame of the crater showed no water between the eye and the
 * floor, and the shipped curve is why: at the low pose's 1,600 m dolly it
 * reaches 5,120 m, so the bowl floor a dolly away sits at 10% fog. The study
 * shortens the reach where the frame is a scene and keeps it where the frame
 * is a chart. At a short dolly a subject one dolly out sits at
 * 1 - exp(-(1/1.5)²) ≈ 36% fog, two dollies at 83%, three at 98%; past
 * `STUDY_REACH_KNEE_M` the multiplier eases back up to the shipped 3.2, so the
 * survey pose reads exactly as it did and gate 7's chart is never a wash
 * (docs/graphics-standards.md). The floor is lower than the shipped one for
 * the garden close: with stands 300 to 600 m off at a 250 m dolly, 600 m of
 * reach parts near stands from far ones instead of drawing them as one wall.
 *
 * Only the reach moves. The ramp's stops and its single hue are the column's
 * (`WATER_RAMP`), and the study reads them unchanged.
 */
export const STUDY_REACH_NEAR_DOLLIES = 1.5;
export const STUDY_REACH_MIN_M = 600;
export const STUDY_REACH_KNEE_M: readonly [number, number] = [1000, 8000];

/**
 * How far the water lets you see, in world units, at a given dolly. `study`
 * selects the free-water curve above; every shipped map reads the first.
 */
export function waterReachM(dollyM: number, study = false): number {
  if (!study) return Math.max(WATER_REACH_MIN_M, dollyM * WATER_REACH_DOLLIES);
  const [from, to] = STUDY_REACH_KNEE_M;
  const dollies =
    STUDY_REACH_NEAR_DOLLIES +
    (WATER_REACH_DOLLIES - STUDY_REACH_NEAR_DOLLIES) * smoothstepAt(from, to, dollyM);
  return Math.max(STUDY_REACH_MIN_M, dollyM * dollies);
}

/**
 * The `FogExp2` density the geometry fog runs at: `1 - exp(-(d/reach)²)`, so
 * density is one over the reach.
 *
 * `waterDensity` is the player's setting (0-1) and is a different quantity
 * from the `FogExp2.density` this returns: it divides into the *reach* rather
 * than scaling the result, so turning the water down makes it **clearer** —
 * the medium stops hiding distance — instead of leaving a uniform half-fog
 * over everything. At 0 there is no distance term at all.
 */
export function fogDensityFor(dollyM: number, waterDensity: number, study = false): number {
  if (waterDensity <= 0) return 0;
  return Math.min(1, waterDensity) / waterReachM(dollyM, study);
}

/**
 * Transmittance through `distanceM` of water — the fraction of an emitter's
 * light that survives the swim.
 *
 * The CPU half of the fog, for the one thing the shader must not do to: an
 * *additive* light. Mixing a vent ember toward the water colour would have a
 * distant vent glowing brighter the murkier the water got, so the embers opt
 * out of the fog chunk and multiply by this instead. Extinction without
 * inscatter is what an emitter seen through water actually does.
 */
export function waterTransmittance(distanceM: number, reachM: number): number {
  const t = distanceM / Math.max(1, reachM);
  return Math.exp(-t * t);
}

/**
 * The water over a floor, at the High graphics quality — SPEC since
 * 17 December 2026 (#2175), development-only (docs/art-direction.md, "The
 * crater from above"; #1891).
 *
 * The reach above follows the dolly, so that a chart is never a wash. At the
 * free-water study's survey dolly it stands at 32 km, and every floor keeps
 * 0.91 of its light whatever lies over it: the pocket's 2,400 m of water hid
 * as little as the rim's 600 m, and the pocket's bare trench floor drew at an
 * eighth of the open water beside the map. An eye that far out is not in the
 * water at all. What it looks through is the column over each floor, so past
 * `COLUMN_KNEE_M` a fragment of the world pass also loses light by its own
 * depth, and the composite gives the water that share back at that depth
 * (highFrame.ts). Depth is luminance, in the medium as on the ground.
 *
 * This returns the term's density, one over the depth that leaves 1/e of a
 * floor's light, eased in by the dolly: 0 at or under the knee's first
 * figure, so the cameras a player commands from draw exactly as they did.
 * `waterDensity` is the player's setting, as `fogDensityFor` takes it: at 0
 * the water hides nothing, the column included. `study` is the free-water
 * curve's switch, and every shipped map reads 0.
 */
export function waterColumnDensity(dollyM: number, waterDensity: number, study = false): number {
  if (!study || waterDensity <= 0) return 0;
  const [from, to] = HIGH_GRAPHICS.CRATER.COLUMN_KNEE_M;
  const eased = smoothstepAt(from, to, dollyM);
  return (eased * Math.min(1, waterDensity)) / HIGH_GRAPHICS.CRATER.COLUMN_REACH_M;
}

/** What the column over a point at `depthM` leaves of its light (`waterColumnDensity`). */
export function waterColumnTransmittance(depthM: number, columnDensity: number): number {
  const t = Math.max(0, depthM) * columnDensity;
  return Math.exp(-t * t);
}

// ------------------------------------------------------------- the fog

let fogInstalled = false;

/** What `blendSwimByCoverage` tells the fog chunk: this draw's alpha is its own. */
export const SWIM_COVERAGE_DEFINE = 'ECHOES_SWIM_COVERAGE';
/** What `swimAsLight` tells the fog chunk: this draw is added to the frame. */
const SWIM_LIGHT_DEFINE = 'ECHOES_SWIM_LIGHT';

/**
 * Teach three.js's fog that water has a depth.
 *
 * Patched on the global `ShaderChunk` rather than per material, because the
 * fog has to reach everything the scene draws — terrain, roster models,
 * instanced props, ordnance, depth cues, chart lines — and patching each of
 * those is a list that goes stale the first time something is added. It is
 * also why there are no new uniforms here: a global chunk can only use what
 * three.js already binds, which is `fogDensity`, `viewMatrix` and
 * `cameraPosition`.
 *
 * three runs `fog_fragment` after `colorspace_fragment`, so the fragment it
 * mixes is already in the output space, sRGB on the canvas, and three encodes
 * its own fog colour to match. The water is encoded the same way, by three's
 * `linearToOutputTexel`, which every program that fogs declares. Mixed in raw,
 * the linear ramp faded the far seabed toward black, eight to twelve times
 * darker than the backdrop at the same depth (#1016). Behind a render target
 * three outputs linear, and the encode is the identity.
 *
 * Idempotent, and called before the first material compiles.
 */
export function installWaterFog(): void {
  if (fogInstalled) return;
  fogInstalled = true;

  ShaderChunk.fog_pars_vertex = [
    ShaderChunk.fog_pars_vertex,
    '#ifdef USE_FOG',
    '  varying float vWaterWorldY;',
    '#endif',
  ].join('\n');

  ShaderChunk.fog_vertex = [
    ShaderChunk.fog_vertex,
    '#ifdef USE_FOG',
    // World height with no new uniform and no assumption about how the vertex
    // got where it is — which matters, because `transformed` is pre-instance
    // and half this scene is instanced. The view matrix is rigid, so
    // world = (viewPos - t) * R; in GLSL `v * M` is `transpose(M) * v`, so the
    // y component is one dot against the matrix's second column.
    '  vWaterWorldY = dot( viewMatrix[ 1 ].xyz, mvPosition.xyz - viewMatrix[ 3 ].xyz );',
    '#endif',
  ].join('\n');

  ShaderChunk.fog_pars_fragment = [
    ShaderChunk.fog_pars_fragment,
    '#ifdef USE_FOG',
    '  varying float vWaterWorldY;',
    WATER_RAMP_GLSL,
    '#endif',
  ].join('\n');

  ShaderChunk.fog_fragment = [
    '#ifdef USE_FOG',
    '  #ifdef FOG_EXP2',
    '    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    '  #else',
    '    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
    '  #endif',
    // The fragment fades into the water it is *standing in*, which is the one
    // anchor in the frame that is always a real depth. The eye's is not: the
    // column is drawn at 0.22 world-metres per metre, so any dolly past a few
    // hundred units lifts the camera clear of the surface and its world height
    // stops being a depth at all (docs/free-camera.md §9). Reading it as one
    // faded the far seabed toward *surface* colour, which is the brightest
    // thing the ramp has.
    //
    // What this buys, beyond correctness: a trench and the shelf beside it are
    // at the same distance and fade to different darknesses, so "depth is
    // luminance" now governs the air between the camera and the ground as well
    // as the ground itself.
    //
    // The High graphics quality's world pass asks for the other half
    // (highFrame.ts): `fogColor`, which the ramp left unused, carries a
    // negative red as its sign. There the fragment only loses light to the
    // swim, and an opaque one writes what survives into alpha, so the pass
    // that follows adds the water's own light by how much of each pixel the
    // water took, per sample. A blended fragment leaves alpha to its blend,
    // unless it blends by a constant (`blendSwimByCoverage`): then its alpha
    // is free to carry its own coverage's survivors.
    //
    // Its green is the column's density (`waterColumnDensity`): the water
    // over the fragment takes light too, by the fragment's own depth, and 0
    // takes none. One number for the swim and the column, so alpha still
    // holds what survived both.
    '  if ( fogColor.r < 0.0 ) {',
    '    float echoesColumn = fogColor.g * max( 0.0, echoesWaterDepthM( vWaterWorldY ) );',
    '    float echoesSwim = ( 1.0 - fogFactor ) * exp( - echoesColumn * echoesColumn );',
    '    gl_FragColor.rgb *= echoesSwim;',
    '    #ifdef OPAQUE',
    '      gl_FragColor.a = echoesSwim;',
    `    #elif defined( ${SWIM_COVERAGE_DEFINE} )`,
    '      gl_FragColor.a *= echoesSwim;',
    '    #endif',
    '  } else {',
    // A draw that is added hides none of the water behind it, so it is owed
    // none of the water's colour back (`swimAsLight`).
    `    #ifdef ${SWIM_LIGHT_DEFINE}`,
    '      gl_FragColor.rgb *= 1.0 - fogFactor;',
    '    #else',
    '      vec3 waterAtFragment = echoesWaterColor( echoesWaterDepthM( vWaterWorldY ) );',
    '      waterAtFragment = linearToOutputTexel( vec4( waterAtFragment, 1.0 ) ).rgb;',
    '      gl_FragColor.rgb = mix( gl_FragColor.rgb, waterAtFragment, fogFactor );',
    '    #endif',
    '  }',
    '#endif',
  ].join('\n');
}

/**
 * Blend a world-pass draw by its coverage as a constant, so the water still
 * reaches what it covers (#1832). Under High the composite adds the water by
 * what alpha lost (highFrame.ts), and a draw blended the usual way writes its
 * coverage there, never what of it survived the swim: the water took a glass
 * roof's share of the pixel and the composite gave none of it back.
 *
 * Blended by the constant instead, the colour still covers by `coverage`,
 * while alpha takes what the fog chunk leaves it, `coverage` times what
 * survived, over what was behind by the same `1 - coverage`. So the pixel's
 * alpha is the sum of what each layer kept, and the composite returns each
 * layer's swim to the water. Exact only while the draw's coverage is the one
 * number, as a roof's opacity is: no texture or vertex alpha. `null` puts
 * the draw back on three's usual blend, for an opaque program.
 */
export function blendSwimByCoverage(material: Material, coverage: number | null): void {
  const defines: Record<string, unknown> = { ...(material.defines ?? {}) };
  const was = SWIM_COVERAGE_DEFINE in defines;
  if (coverage === null) {
    material.blending = NormalBlending;
    delete defines[SWIM_COVERAGE_DEFINE];
  } else {
    material.blending = CustomBlending;
    material.blendSrc = ConstantAlphaFactor;
    material.blendDst = OneMinusConstantAlphaFactor;
    material.blendSrcAlpha = OneFactor;
    material.blendDstAlpha = OneMinusConstantAlphaFactor;
    material.blendAlpha = coverage;
    defines[SWIM_COVERAGE_DEFINE] = '';
  }
  material.defines = defines;
  if (was !== (coverage !== null)) material.needsUpdate = true;
}

/**
 * Let the fog chunk only take light from an *additive* draw. Every fogged
 * material drawn on the canvas with `AdditiveBlending` owes this call, or the
 * opt-out the embers take (`waterTransmittance`). The High world pass owes
 * nothing: its half of the chunk only takes light from any draw.
 *
 * Mixed toward the water, an additive fragment adds the water's colour to
 * water already drawn, so a far one brightens as the water thickens and a
 * spent one, black by design, lights up. A particle ring keeps its unused
 * slots at one point: the wake's few hundred summed to white there (#2403).
 *
 * Set before the material first compiles.
 */
export function swimAsLight(material: Material): void {
  material.defines = { ...(material.defines ?? {}), [SWIM_LIGHT_DEFINE]: '' };
}

/**
 * The sign the High world pass sets on `scene.fog.color` while it draws
 * (`installWaterFog`): any negative red. Its green carries the column's
 * density beside it. The pass restores the colour after.
 */
export const HIGH_WORLD_FOG_SIGN = -1;

// --------------------------------------------------------- the backdrop

/**
 * How much depth the backdrop spends over a full quarter-turn of ray — the
 * metres between a ray pointing level and one pointing straight up. TUNABLE.
 *
 * It is a *presentation* rate rather than a distance, and it has to be,
 * because the column is drawn at 0.22 world-metres per metre. Grading the
 * backdrop by the water a ray physically crosses — the first cut here — spends
 * the entire ramp within about a degree of the horizon: over one reach of
 * 8,000 units even a 2° ray climbs 1,300 m of depth, so the frame gets a hard
 * line and a flat wash above it instead of a gradient. Choosing the rate
 * directly spreads the ramp across the frame the pitch band actually shows.
 *
 * It still turns with the world and not with the screen — `ray` is a
 * world-space direction, so looking down darkens at any yaw and the
 * projection is never rotated by an effect (docs/free-camera.md §5).
 */
export const BACKDROP_SPAN_M = 2200;

/**
 * The water where there is no geometry.
 *
 * One screen-filling triangle pair, one draw call, no depth. Every pixel
 * unprojects to a world-space ray and asks the ramp for the water at the focus
 * depth, moved by where the ray points. `fog_fragment` asks the same ramp
 * about the fragment's own depth instead, so the horizon stops existing where
 * the two depths meet: the far seabed fades toward the colour the water behind
 * it already is. Where they differ, a far trench stays darker than the water
 * behind it, and that edge is the depth, kept on purpose (#1023,
 * docs/free-camera.md Phase 5). Looking down darkens, looking up brightens
 * toward the Lid, and both happen because the ray goes there, not because the
 * screen has a top and a bottom.
 *
 * That last part is the reason this is a world-ray shader rather than a
 * vertical screen gradient, which would have been a third of the code: a
 * screen gradient is an atmosphere pass that rotates with the projection, and
 * docs/free-camera.md §5 keeps that prohibition verbatim — the player may turn
 * the camera, an effect may not.
 */
export class WaterBackdrop {
  readonly mesh: Mesh;
  private readonly uniforms = {
    uInvViewProj: { value: new Matrix4() },
    uFocusDepthM: { value: 0 },
  };

  constructor() {
    const material = new ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      // Off the tone curve (docs/art-direction.md): the stops are authored
      // sRGB, and the fog and the clear colour show them unmapped. Left true,
      // the flag would still hand this source three's `toneMapping()`, so it
      // is the off switch.
      toneMapped: false,
      vertexShader: [
        'uniform mat4 uInvViewProj;',
        'varying vec4 vFarPoint;',
        'void main() {',
        // The quad's corners are already NDC, so no projection is wanted. The
        // unprojected far-plane point is passed *before* its perspective
        // divide: the homogeneous vector is linear in screen space and the
        // divided one is not, so dividing in the fragment is what makes the
        // interpolation exact rather than merely close.
        '  vFarPoint = uInvViewProj * vec4( position.xy, 1.0, 1.0 );',
        '  gl_Position = vec4( position.xy, 1.0, 1.0 );',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uFocusDepthM;',
        'varying vec4 vFarPoint;',
        WATER_RAMP_GLSL,
        'void main() {',
        '  vec3 ray = normalize( vFarPoint.xyz / vFarPoint.w - cameraPosition );',
        // Anchored to the focus, and graded by which way the ray points. The
        // focus is the one depth in the frame that is both the player's own
        // statement and always in water (docs/free-camera.md §4 clamps it to
        // the column); the eye is neither, for the reason `fog_fragment`
        // above gives.
        `  float depthM = uFocusDepthM - ray.y * ${f(BACKDROP_SPAN_M)};`,
        '  gl_FragColor = vec4( echoesWaterColor( depthM ), 1.0 );',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    });
    this.mesh = new Mesh(new PlaneGeometry(2, 2), material);
    // No bounds to cull against: the quad lives in clip space, so its object
    // space says nothing about where it lands.
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
  }

  /**
   * The focus depth the backdrop is anchored to, as the uniform object itself:
   * a placed mission's exterior fades to the colour this quad draws behind it
   * (worldBorder.ts), and sharing the object rather than copying its value is
   * what keeps the two from ever reading different frames.
   */
  get focusDepthUniform(): { value: number } {
    return this.uniforms.uFocusDepthM;
  }

  update(camera: PerspectiveCamera, focusDepthM: number): void {
    this.uniforms.uInvViewProj.value.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse
    );
    this.uniforms.uFocusDepthM.value = focusDepthM;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}

// ------------------------------------------------------- marine snow

/** TUNABLE — motes in the cloud. One draw call whatever this says; the cost
 * is a few thousand vertices and about as many pixels. */
export const MARINE_SNOW_COUNT = 7000;
/** The column, in world units: the cloud's height is the ocean's, always. */
const COLUMN_HEIGHT = DEPTH.MAX_M * DEPTH_VISUAL_M_PER_M;
/** TUNABLE — how much brighter than its own water a mote is. A ratio rather
 * than a brightness: the backdrop behind it darkens by the same ramp, so one
 * number keeps the snow equally readable at 200 m and at 2,800 m, and equally
 * quiet. */
const SNOW_GAIN = 3.4;
/** TUNABLE — mote diameter in world units before perspective, and the widest
 * it is allowed to rasterise. The cap is what stops a mote that drifts close
 * to the lens from becoming a blob over the fleet. */
const SNOW_MOTE_M = 2.6;
const SNOW_MAX_PX = 2.6;

/**
 * Where the cloud fades out: metres of the eye *above* the surface — TUNABLE.
 *
 * Marine snow is a near-field cue, and at the home dolly the camera is nine
 * kilometres of drawn column above the water looking down at the seabed. Every
 * mote there lands in front of lit ground and brightens it, which is the
 * failure gate 7 names: terrain may not shout, and the water may not shout
 * over terrain. Fading the cloud out as the camera leaves the column costs the
 * overview nothing and makes descending into the water feel like something,
 * which is the whole argument of docs/free-camera.md §7 — the low shot is the
 * cheapest dread available, and this is part of what it buys.
 */
const SNOW_FADE_FROM_M = 800;
const SNOW_FADE_TO_M = 5000;

/**
 * What one cloud is: how wide its wrapped slab is for the water's reach, where
 * it fades as the eye climbs out of the column, and the widest a mote may
 * rasterise. The shipped water draws one cloud, `SNOW_FAR`; the free-water
 * study adds a second, nearer one. Every number is TUNABLE.
 */
export interface SnowProfile {
  /** The wrapped slab's side on the plan, as a multiple of the water's reach,
   * so the snow fills the water the player can see through and no more. */
  readonly spreadReaches: number;
  readonly spreadMinM: number;
  readonly spreadMaxM: number;
  /** Where the cloud fades out: metres of the eye above the surface, see
   * `SNOW_FADE_FROM_M`. */
  readonly fadeFromM: number;
  readonly fadeToM: number;
  /** The narrowest and widest a mote may rasterise, CSS pixels. */
  readonly minPx: number;
  readonly maxPx: number;
  /** How much brighter than its own water a mote is, see `SNOW_GAIN`. */
  readonly gain: number;
}

/** The shipped cloud: the water the player is looking at, wrapped on the focus. */
export const SNOW_FAR: SnowProfile = {
  spreadReaches: 0.6,
  spreadMinM: 500,
  spreadMaxM: 20_000,
  fadeFromM: SNOW_FADE_FROM_M,
  fadeToM: SNOW_FADE_TO_M,
  minPx: 1,
  maxPx: SNOW_MAX_PX,
  gain: SNOW_GAIN,
};

/**
 * The free-water study's near cloud — development-only
 * (docs/free-water-slice.md §9, "Water medium", change 2: "denser, nearer
 * marine snow with parallax at the eye, in flight and orbit alike").
 *
 * The shipped cloud wraps on the focus, and at the low pose the eye is a
 * dolly from it, at the slab's fade edge: the motes nearest the lens are the
 * faintest, and the water reads as a few stars over the floor. This cloud
 * wraps on the nearest water the eye looks into instead — the eye itself
 * under water, the point its sight line enters the water from the air
 * (`PerspectiveView.nearSnowAnchor`) — with a slab a quarter of the reach
 * across and `STUDY_SNOW_NEAR_COUNT` motes in it, so a pan carries the near
 * motes across more of the frame than the floor behind them: the parallax
 * that reads as a medium. From the air the slab widens with the distance to
 * that water (`STUDY_SNOW_NEAR_SPREAD_PER_ENTRY_M`), so it fills the frustum
 * where the sight line meets the surface instead of sitting in it as a
 * patch, at the depth the player pinned or a fixed reference while the focus
 * rests on the seabed. Its motes sit on a lattice the side scales, so the side
 * follows only the player's own zoom, pitch and depth verbs, as the far
 * cloud's follows the dolly, and never the sway or the ground under a pan. Its motes may rasterise wider than the far cloud's, so the nearest
 * read nearer by size as well as by speed, and it fades later than the far
 * cloud as the eye climbs: whole at a low orbit, gone by the home orbit.
 *
 * The column is the same column: the slab's height is the ocean's and never
 * wraps against the eye, so an eye above the surface sees the cloud below it
 * and nothing in the air. One more draw call and 24,000 points; no pass, no
 * target, no texture (docs/free-water-slice.md §4).
 */
export const STUDY_SNOW_NEAR_COUNT = 24_000;
/** TUNABLE — the near slab's side per world unit between the eye and the
 * water its sight line enters, when the eye is in the air. */
export const STUDY_SNOW_NEAR_SPREAD_PER_ENTRY_M = 1.6;
/** TUNABLE — the focus depth the slab's side is worked out at while the
 * focus rests on the seabed: §9's low row, mid-column. The side may follow
 * the dolly, the pitch and a depth the player pinned, never the ground under
 * a pan (`PerspectiveView.nearSnowSpreadFloor`). */
export const STUDY_SNOW_NEAR_SEABED_FOCUS_M = 850;
export const STUDY_SNOW_NEAR: SnowProfile = {
  spreadReaches: 0.25,
  spreadMinM: 420,
  spreadMaxM: 4000,
  // Gone by the 55° home orbit, 9,100 m up, where its motes would be two
  // pixels of dust over lit ground; still whole at the low pose's 680 m.
  fadeFromM: 1500,
  fadeToM: 9000,
  // Wider and dimmer than the far cloud's: a mote near the lens is a soft
  // disc rather than a star, and it must not shout over what it drifts past.
  // The floor keeps the farthest of them a disc too, not a one-pixel grain
  // the eye reads as noise on the ground.
  minPx: 2,
  maxPx: 6,
  gain: 2.2,
};
/** TUNABLE — the sink, as a fraction of the whole column per second: a mote
 * takes about eight minutes to fall three kilometres. Slow enough to be a
 * suspicion rather than weather, and against the column rather than the dolly
 * so a zoom never changes how fast the water is falling. */
const SNOW_SINK_PER_S = 0.002;
/**
 * The snow's sink, world units a second: the column's height a second at
 * `SNOW_SINK_PER_S`. Exported for the arch study's sift, which §8 bounds to
 * at most twice the snow's rate (landmarkSift.ts).
 */
export const SNOW_SINK_WORLD_PER_S = COLUMN_HEIGHT * SNOW_SINK_PER_S;

/**
 * Marine snow: detritus in the near column.
 *
 * The term that does what no fog can, because it is the only one with
 * structure to parallax — a camera sliding past motes that hold still is what
 * a brain reads as "inside a medium", and it is most of why the low shot feels
 * like water rather than like a gradient.
 *
 * **It sinks, and it only sinks.** A lateral drift would have been prettier
 * and is not available: a current is a real mechanic with an *authored
 * bearing* published to the client (docs/hazards.md, "How a current works"),
 * so moving particulate sideways states a direction — and would state the
 * wrong one everywhere outside a current site. Falling states nothing, because
 * everything falls. The same reasoning is why the motes take their colour from
 * the water rather than from a biome.
 *
 * Wrapping, sinking, fading and sizing all happen in the vertex shader, so a
 * frame costs three uniform writes rather than three thousand — which is what
 * keeps this off the CPU budget gate 6 prices.
 */
export class MarineSnow {
  readonly points: Points;
  private readonly uniforms = {
    uEye: { value: new Vector3() },
    /** Plan centre of the slab: the focus, not the eye. */
    uFocus: { value: new Vector2() },
    uSpreadM: { value: 1200 },
    uSinkM: { value: 0 },
    uStrength: { value: 1 },
    uReachM: { value: 4000 },
    uPixelScale: { value: 600 },
    uSizePx: { value: new Vector2(1, 3.5) },
    uGain: { value: SNOW_GAIN },
    /**
     * A placed mission's rectangle and how far its border fade has ramped in
     * (worldBorder.ts): the snow is water, and §7.4 fades exterior water as it
     * fades exterior ground. Strength 0 — every view but the pilot's — leaves
     * every mote as it was.
     */
    uBorderRect: { value: new Vector4(0, 0, 0, 0) },
    uBorderStrength: { value: 0 },
  };
  private reducedMotion = false;
  private sunkM = 0;
  private lastTickAt: number | null = null;
  /** Motes in the cloud, for the probe's count. */
  private readonly count: number;

  constructor(
    count: number = MARINE_SNOW_COUNT,
    private readonly dreamStudy = DREAM_LOOP,
    private readonly profile: SnowProfile = SNOW_FAR
  ) {
    this.count = count;
    this.uniforms.uGain.value = profile.gain;
    // Positions are the unit cube; the shader scales them to whatever the box
    // is this frame, so a dolly never rebuilds the buffer.
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    // A fixed generator, not Math.random: two clients showing the same water
    // is worth more than a per-session cloud, and a deterministic field is one
    // fewer thing a screenshot review has to hold still.
    let seed = 0x9e3779b9;
    const next = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x1_0000_0000;
    };
    for (let i = 0; i < count; i++) {
      positions[i * 3] = next();
      positions[i * 3 + 1] = next();
      positions[i * 3 + 2] = next();
      sizes[i] = 0.55 + next() * 0.9;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('snowSize', new BufferAttribute(sizes, 1));

    const material = new ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      // Depth-tested so a mote behind the seabed stays behind it, and
      // depth-*write* off so motes never occlude each other.
      depthWrite: false,
      blending: AdditiveBlending,
      // Off the tone curve, as the backdrop is: both draw the one water ramp.
      toneMapped: false,
      vertexShader: [
        'uniform vec3 uEye;',
        'uniform vec2 uFocus;',
        'uniform float uSpreadM;',
        'uniform float uSinkM;',
        'uniform float uStrength;',
        'uniform float uReachM;',
        'uniform float uPixelScale;',
        'uniform vec2 uSizePx;',
        'attribute float snowSize;',
        'uniform float uBorderStrength;',
        'varying vec3 vMote;',
        'varying float vAlpha;',
        WATER_RAMP_GLSL,
        EXTERIOR_FADE_GLSL,
        'void main() {',
        // A slab, not a cube. The ocean is 3,000 m deep and drawn at 0.22, so
        // the water is 660 world units thick against a map eight thousand
        // across: a cube big enough to fill the frame would put most of its
        // motes above the surface or under the seabed. Height is the column's,
        // fixed and never wrapped against the camera — the ocean does not move
        // when the eye does.
        `  float yy = mod( position.y * ${f(COLUMN_HEIGHT)} + uSinkM, ${f(COLUMN_HEIGHT)} );`,
        // The plan wraps around `uFocus`: the **focus** rather than the eye
        // for the shipped cloud, for the reason the backdrop anchors there —
        // at a long dolly the eye is out of the water entirely, and the snow
        // belongs in the water the player is looking at. The study's near
        // cloud hands in the eye instead (`STUDY_SNOW_NEAR`). The wrap is in
        // world space, which is the whole point — between wraps a mote holds
        // still while the camera moves past it, and that stillness is the
        // parallax that reads as a medium.
        '  vec2 plan = mod( position.xz * uSpreadM - uFocus + 0.5 * uSpreadM, uSpreadM )',
        '    - 0.5 * uSpreadM;',
        '  vec3 world = vec3( uFocus.x + plan.x, -yy, uFocus.y + plan.y );',
        '  float dist = distance( world, uEye );',
        '  vec3 water = echoesWaterColor( echoesWaterDepthM( world.y ) );',
        '  float trans = exp( - ( dist / uReachM ) * ( dist / uReachM ) );',
        // Two fades, each closing a way the trick could show: the slab's plan
        // edge, so a wrap is never a pop, and the water itself, so the far
        // cloud goes where the far seabed goes.
        '  float edge = 1.0 - smoothstep( 0.34 * uSpreadM, 0.5 * uSpreadM, length( plan ) );',
        // `snowSize` pays twice — diameter and brightness — because the point
        // size clamps within a couple of pixels at any distance a mote is
        // visible at, so on its own it varies nothing a player can see and the
        // cloud reads as a starfield. Brightness is what breaks the rank.
        '  vAlpha = uStrength * edge * trans * snowSize;',
        '  vAlpha *= mix( 1.0, echoesExteriorFade( world.xz ), uBorderStrength );',
        '  vMote = water;',
        '  vec4 mvPosition = modelViewMatrix * vec4( world, 1.0 );',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  gl_PointSize = clamp( uPixelScale * snowSize / max( dist, 1.0 ), uSizePx.x, uSizePx.y );',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uGain;',
        'varying vec3 vMote;',
        'varying float vAlpha;',
        'void main() {',
        '  if ( vAlpha <= 0.002 ) discard;',
        // A point rasterises square; a mote is a speck. Soften the rim rather
        // than clipping it, or the cloud reads as pixel dust.
        '  float r = length( gl_PointCoord - vec2( 0.5 ) );',
        `  float sprite = smoothstep( 0.5, 0.08, r );`,
        '  gl_FragColor = vec4( vMote * uGain * vAlpha * sprite, 1.0 );',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    });

    this.points = new Points(geometry, material);
    // The cloud is placed by the shader from a unit cube, so its object-space
    // bounds are a 1 m box at the origin and every cull would be wrong.
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
  }

  /** A placed mission's border, in plan metres, and its fade's ramp (0 is none). */
  setBorder(
    rect: { x: number; y: number; widthM: number; heightM: number },
    strength: number
  ): void {
    this.uniforms.uBorderRect.value.set(rect.x, rect.y, rect.widthM, rect.heightM);
    this.uniforms.uBorderStrength.value = strength;
  }

  /** Reduced motion (docs/ui-ux.md §11) stops the sink and keeps the cloud:
   * the parallax is the part that reads as water, and it belongs to the
   * camera the player is moving rather than to an animation. */
  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  /**
   * Per frame: where the eye is, how far the water reaches, how strong the
   * player asked for it, and the viewport's projection scale —
   * `drawingBufferHeight / (2 tan(fov/2))`, the pixels a world unit spans at
   * one unit out, which is what turns a mote's world size into a point size.
   */
  update(
    now: number,
    eye: Vector3,
    focusX: number,
    focusZ: number,
    reachM: number,
    strength: number,
    projectionScalePx: number,
    pixelRatio: number,
    spreadFloorM = 0
  ): void {
    const { profile } = this;
    // `spreadFloorM` widens the slab past the reach's share of it: the
    // study's near cloud hands in a multiple of how far off its anchor is,
    // so a cloud wrapped on water ahead of the eye fills the frustum there
    // rather than sitting in it as a patch (PerspectiveView.ts `syncWater`).
    const spreadM = Math.min(
      profile.spreadMaxM,
      Math.max(profile.spreadMinM, reachM * profile.spreadReaches, spreadFloorM)
    );
    if (this.lastTickAt !== null && !this.reducedMotion) {
      // Clamped so a tab that was hidden, or a first frame after a stall, does
      // not teleport the whole cloud.
      const dt = Math.min(0.25, Math.max(0, (now - this.lastTickAt) / 1000));
      this.sunkM += dt * COLUMN_HEIGHT * SNOW_SINK_PER_S;
      // Wrapped on the CPU too, or the uniform grows without bound over a long
      // match and takes the float's precision with it.
      this.sunkM %= COLUMN_HEIGHT;
    }
    this.lastTickAt = now;
    this.uniforms.uEye.value.copy(eye);
    this.uniforms.uFocus.value.set(focusX, focusZ);
    this.uniforms.uSpreadM.value = spreadM;
    this.uniforms.uSinkM.value = this.sunkM;
    // The eye's height above the surface, in metres of column, is how far
    // out of the water the camera has climbed — see `SNOW_FADE_FROM_M`.
    const aboveM = Math.max(0, eye.y) / DEPTH_VISUAL_M_PER_M;
    const near = this.dreamStudy
      ? dreamSnowNear(aboveM)
      : 1 - smoothstepAt(profile.fadeFromM, profile.fadeToM, aboveM);
    this.uniforms.uStrength.value = near * Math.min(1, Math.max(0, strength));
    this.uniforms.uReachM.value = reachM;
    this.uniforms.uPixelScale.value = (this.dreamStudy ? 4.5 : SNOW_MOTE_M) * projectionScalePx;
    // `gl_PointSize` is device pixels, so the clamp is too — a mote must not
    // shrink to a sub-pixel flicker on a 3× phone screen.
    this.uniforms.uSizePx.value.set(
      profile.minPx * pixelRatio,
      (this.dreamStudy ? 4 : profile.maxPx) * pixelRatio
    );
    this.points.visible = strength > 0 && near > 0.002;
  }

  /** The motes this frame draws: the cloud's count, or none once the eye has
   * climbed out of it or the player turned the water off. */
  get motes(): number {
    return this.points.visible ? this.count : 0;
  }

  /** The slab's side as last drawn, world units, for the probe. */
  get spreadM(): number {
    return this.uniforms.uSpreadM.value;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as ShaderMaterial).dispose();
  }
}
