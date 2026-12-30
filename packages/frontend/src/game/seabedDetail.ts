/**
 * Silt detail — docs/art-direction.md "Silt detail and seated stones — SPEC" (#1083)
 * and "Long ridges and cracked basalt" (#2227).
 *
 * The bake (seabed.ts) draws the ground at 7.8 m a pixel; at the home dolly a
 * pixel is about a metre, so a plain is one smooth wash. This layer gives a
 * match's ground a few long ridges over a low swell of dunes, with ripples,
 * scours and grain, and a Thermal Vein's floor the cracks between cooled plates
 * of basalt. It is in the lit ground's own fragment shader: no pass, no draw
 * call, no triangle, and five bytes a cell to say how much of each the ground
 * under it carries.
 *
 * The rules are the bake's, restated because a shader makes them easier to
 * forget than a canvas did:
 *
 * - **Render-only.** Nothing in the simulation reads it, and nothing here reads
 *   anything but the public cell grid: biome and rock.
 * - **Relief, and never lift.** Every shape is a hollow, handed to the light as
 *   how much of the water above it hides from the ground in it (`fragmentMain`).
 *   A row's strengths sum to at most `MAX_SUM`, and the hollows are held to it.
 * - **The grain is the silt's own colour**, centred, capped and hue-preserving
 *   (#1103): its mean holds the fill, the gain is cut at `DETAIL_LIFT`, the
 *   silt's share of `TERRAIN_LIFT`, and the three channels scale together, in
 *   encoded space as the bake's bytes do (surveyInk.ts's own transfer).
 * - **Deterministic.** The shader hashes nothing: its noise is a lattice of
 *   `propHash` bytes in one 128² texture, the same on every client. A shader
 *   hash such as `fract(sin(x) * k)` keeps few bits at map coordinates in
 *   single precision and differs between GPUs; an integer one cost the named
 *   GPU up to 1 ms a frame.
 * - **Quiet at distance.** Each octave fades as its wavelength nears a pixel,
 *   and the whole layer is gone by `FADE_M_PER_PX[1]`, so the survey dolly
 *   reads the bake and the ink and nothing else.
 *
 * In every match since #1103. A development build can turn it off with
 * `?seabed-detail=0`, for an on/off pair.
 */
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  type Material,
  type PixelFormat,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';
import { Biome, HIGH_GRAPHICS, SEABED_DETAIL, TERRAIN_LIFT } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { propHash } from './environment.ts';

/**
 * Whether this page draws the silt detail: always, but for a development build
 * opened with `?seabed-detail=0`, which is the off half of an on/off pair.
 * No shipped build can turn it off (docs/art-direction.md "Silt detail and
 * seated stones — SPEC", #1103).
 */
export function seabedDetailEnabled(dev: boolean, search: string): boolean {
  return !(dev && new URLSearchParams(search).get('seabed-detail') === '0');
}

/** The predicate is the only gate. */
export const SEABED_DETAIL_ON = seabedDetailEnabled(
  import.meta.env?.DEV === true,
  typeof window === 'undefined' ? '' : window.location.search
);

/**
 * The texel's byte range covers strengths up to this. Bytes round down, so a
 * stored row never sums above the table's own.
 */
export const STRENGTH_SCALE = 0.25;

/**
 * The most the detail lifts the bake's pixel, as a gain over 1: what the cap
 * leaves once the bake's own texture has taken its share, so the two together
 * never lift a pixel past `TERRAIN_LIFT.MAX` of its fill.
 */
export const DETAIL_LIFT = (1 + TERRAIN_LIFT.MAX) / (1 + TERRAIN_LIFT.BAKE) - 1;

/**
 * The lattice's mean byte in the grain's two channels, blue and alpha, as the
 * GPU reads it (n / 255): 0.4962 and 0.4991, rounded toward dark here. Value
 * noise over the lattice averages its lattice points, so this is the grain's
 * mean too, and centred on it the grain never lifts the ground's mean.
 */
export const GRAIN_MEAN: readonly [number, number] = [0.496, 0.499];

/** A paved cell's: Sorrowgate's masonry stands there in place of the silt (tutorialLook.ts). */
const PAVED: readonly [number, number, number, number] = [0, 0, 0, 0];

/**
 * The strengths a cell's ground carries: dunes, ripples, scours, grain. `paved` is the
 * prologue's look, whose Coral Ruins are a city's floor and carry none (#2378).
 */
export function detailStrengths(
  terrain: Pick<TerrainPayload, 'biomes' | 'floor' | 'ceiling'>,
  index: number,
  paved = false
): readonly [number, number, number, number] {
  if (terrain.ceiling[index]! > terrain.floor[index]!) return SEABED_DETAIL.ROCK_STRENGTH;
  if (paved && terrain.biomes[index] === Biome.CoralRuins) return PAVED;
  return (
    SEABED_DETAIL.STRENGTH[terrain.biomes[index] as Biome] ??
    SEABED_DETAIL.STRENGTH[Biome.OpenWater]
  );
}

function writeCell(
  out: Uint8Array,
  terrain: Pick<TerrainPayload, 'biomes' | 'floor' | 'ceiling'>,
  index: number,
  paved: boolean
): void {
  const strengths = detailStrengths(terrain, index, paved);
  for (let k = 0; k < 4; k++) {
    out[index * 4 + k] = Math.min(255, Math.floor((strengths[k]! / STRENGTH_SCALE) * 255));
  }
}

/** One RGBA texel a cell, row 0 the map's north edge, as the bake and the survey lay it. */
export function groundDetailCells(terrain: TerrainPayload, paved = false): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(terrain.cols * terrain.rows * 4);
  for (let i = 0; i < terrain.cols * terrain.rows; i++) writeCell(out, terrain, i, paved);
  return out;
}

/** Every cell of a ground delta's rectangle, held to the map. */
function forTouched(
  terrain: Pick<TerrainPayload, 'cols' | 'rows'>,
  touched: { col0: number; row0: number; col1: number; row1: number },
  visit: (index: number) => void
): void {
  const col0 = Math.max(0, touched.col0);
  const row0 = Math.max(0, touched.row0);
  const col1 = Math.min(terrain.cols - 1, touched.col1);
  const row1 = Math.min(terrain.rows - 1, touched.row1);
  for (let row = row0; row <= row1; row++) {
    for (let col = col0; col <= col1; col++) visit(row * terrain.cols + col);
  }
}

/**
 * Rewrite the cells a ground delta touched, in place (#434). A cell's
 * strengths read nothing but the cell itself, so the touched rectangle is all
 * that moves: the filter blends neighbours on the GPU, not here.
 */
export function patchGroundDetailCells(
  cells: Uint8Array,
  terrain: TerrainPayload,
  touched: { col0: number; row0: number; col1: number; row1: number },
  paved = false
): void {
  forTouched(terrain, touched, (index) => writeCell(cells, terrain, index, paved));
}

/**
 * A byte a cell: whole where its floor is basalt, which is a Thermal Vein's
 * open to the water, and none anywhere else. The ground cracks by it
 * (`fragmentMain`). It is a texture of its own because the strengths' four
 * channels are all taken.
 */
export function groundBasaltCells(terrain: TerrainPayload): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(terrain.cols * terrain.rows);
  for (let i = 0; i < out.length; i++) out[i] = basaltByte(terrain, i);
  return out;
}

function basaltByte(
  terrain: Pick<TerrainPayload, 'biomes' | 'floor' | 'ceiling'>,
  index: number
): number {
  const open = terrain.ceiling[index]! <= terrain.floor[index]!;
  return open && terrain.biomes[index] === Biome.ThermalVein ? 255 : 0;
}

/** `patchGroundDetailCells`, for the basalt. */
export function patchGroundBasaltCells(
  cells: Uint8Array,
  terrain: TerrainPayload,
  touched: { col0: number; row0: number; col1: number; row1: number }
): void {
  forTouched(terrain, touched, (index) => {
    cells[index] = basaltByte(terrain, index);
  });
}

/**
 * A texel a cell. Linear filtering does the bake's `lerp2`: with
 * texel centres on cell centres, a fragment between four cells gets their
 * bilinear blend, so the amount of texture fades across a biome edge while
 * the field itself stays continuous. Linear data, no mipmaps: the layer is
 * gone long before a cell shrinks under a pixel.
 */
function cellTexture(
  terrain: Pick<TerrainPayload, 'cols' | 'rows'>,
  cells: Uint8Array<ArrayBuffer>,
  format: PixelFormat
): DataTexture {
  const texture = new DataTexture(cells, terrain.cols, terrain.rows, format, UnsignedByteType);
  // Clamped, never repeated: past the map's edge the study's outer ground
  // reads the edge cell's silt (#1904), not the opposite edge's.
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** The strengths as a texture. */
export function groundDetailTexture(terrain: TerrainPayload, cells: Uint8Array<ArrayBuffer>) {
  return cellTexture(terrain, cells, RGBAFormat);
}

/** The basalt as a texture: one channel, 1 KiB on a 32 × 32 map. */
export function groundBasaltTexture(terrain: TerrainPayload, cells: Uint8Array<ArrayBuffer>) {
  return cellTexture(terrain, cells, RedFormat);
}

const f = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

/**
 * Where the map's current comes from (`SEABED_DETAIL.DUNE_SOURCE`, #1560): the
 * point the dune crests arc about, in map metres. A map with no source of its
 * own, and a view that has not heard which map it is, takes one far north of
 * the map's centre, so its crests run east–west as every map's once did.
 */
export function duneSource(
  mapId: string | null,
  terrain: Pick<TerrainPayload, 'cols' | 'rows' | 'cellM'>
): [number, number] {
  const authored = mapId === null ? undefined : SEABED_DETAIL.DUNE_SOURCE[mapId];
  if (authored !== undefined) return [authored[0], authored[1]];
  return [
    (terrain.cols * terrain.cellM) / 2,
    (terrain.rows * terrain.cellM) / 2 - SEABED_DETAIL.DUNE_SOURCE_NORTH_M,
  ];
}

/** The noise lattice's side, in lattice points (`SEABED_DETAIL.NOISE_SIZE`). */
export const NOISE_SIZE = SEABED_DETAIL.NOISE_SIZE;

/**
 * Four independent lattices, one byte a point a channel, from `propHash`: the
 * same bytes on every client. The shader interpolates them as value noise, so
 * the GPU never hashes. The first cut hashed in the shader, pcg2d, nine noises
 * of four lattice points a fragment: 32-bit integer multiplies, which the named
 * GPU runs at a fraction of its float rate, cost up to 1 ms a frame at ratio 1.5.
 */
export function groundNoisePixels(): Uint8Array<ArrayBuffer> {
  const pixels = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  for (let y = 0; y < NOISE_SIZE; y++) {
    for (let x = 0; x < NOISE_SIZE; x++) {
      for (let c = 0; c < 4; c++) {
        pixels[(y * NOISE_SIZE + x) * 4 + c] = Math.floor(propHash([x, y, c, 0x51d7]) * 256);
      }
    }
  }
  return pixels;
}

let noise: DataTexture | null = null;

/**
 * Page-lifetime and shared, like the Sorrowgate surface: 64 KiB, never per
 * match. Linear, repeating, no mipmaps — the shader's smoothstep-shifted
 * coordinates step at every lattice line, which would throw a mip chain's
 * level choice, and the layer is gone before a lattice cell shrinks to a pixel.
 */
export function groundNoiseTexture(): DataTexture {
  if (noise !== null) return noise;
  noise = new DataTexture(
    groundNoisePixels(),
    NOISE_SIZE,
    NOISE_SIZE,
    RGBAFormat,
    UnsignedByteType
  );
  noise.name = 'seabed-detail-noise';
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.magFilter = LinearFilter;
  noise.minFilter = LinearFilter;
  noise.generateMipmaps = false;
  noise.needsUpdate = true;
  return noise;
}

/**
 * The GLSL, as text so a test can read what the GPU will run. `groundNoise`
 * is value noise in all four channels from one fetch: the lattice is the
 * texture, and shifting the coordinate by the smoothstep of its fraction makes
 * the bilinear filter interpolate it as value noise does.
 */
function fragmentPars(window: boolean): string {
  return `
uniform sampler2D uGroundDetail;
uniform sampler2D uGroundNoise;
uniform vec2 uGroundDetailSize;
uniform vec2 uDuneSource;
vec4 groundNoise(vec2 x) {
  vec2 i = floor(x);
  vec2 t = x - i;
  return texture2D(uGroundNoise, (i + t * t * (3.0 - 2.0 * t) + 0.5) / ${f(NOISE_SIZE)});
}
${window ? 'uniform vec4 uGroundCells;\n' : ''}${basaltPars()}`;
}

/**
 * The cooled plates (`HIGH_GRAPHICS.CRACK`): one middle to a cell of a square
 * lattice, off the noise texture's bytes, and a crack where two plates' middles
 * stand as far off. Read at `x`, in plates, it gives how far the nearest crack
 * is, in plates, and a number in [0, 1) that its width goes by. Each crack has
 * a number of its own, the same from either side of it. `x` takes the numbers
 * of the cracks within `MEET` of it, the nearer by far the most: on a crack
 * that is the crack's own, and where cracks meet it is between theirs, so a
 * wide crack narrows into a fine one and no width jumps.
 *
 * Nine fetches, the cell and its eight neighbours, are enough: `JITTER` holds
 * every plate that borders a crack inside them. The second loop fetches
 * nothing. It asks each neighbour rather than the second nearest alone, whose
 * border is not always the nearest one away from a crack.
 */
function basaltPars(): string {
  const { JITTER, MEET } = HIGH_GRAPHICS.CRACK;
  return `uniform sampler2D uGroundBasalt;
vec2 basaltCrack(vec2 x) {
  vec2 cell = floor(x);
  vec2 at = x - cell;
  vec3 plates[9];
  vec3 home = vec3(9.0);
  float least = 99.0;
  for (int k = 0; k < 9; k++) {
    vec2 beside = vec2(float(k % 3), float(k / 3)) - 1.0;
    vec3 byte = texelFetch(uGroundNoise, ivec2(mod(cell + beside, ${f(NOISE_SIZE)})), 0).rgb;
    plates[k] = vec3(beside + ${f((1 - JITTER) / 2)} + ${f(JITTER)} * byte.xy - at, byte.z);
    float off = dot(plates[k].xy, plates[k].xy);
    if (off < least) {
      least = off;
      home = plates[k];
    }
  }
  float nearest = 99.0;
  vec2 numbers = vec2(0.0);
  for (int k = 0; k < 9; k++) {
    vec2 across = plates[k].xy - home.xy;
    float apart = length(across);
    if (apart > 1e-3) {
      float away = 0.5 * dot(plates[k].xy + home.xy, across) / apart;
      float say = max(1.0 / max(away, 1e-4) - ${f(1 / MEET)}, 0.0);
      numbers += say * say * vec2(fract(plates[k].z + home.z), 1.0);
      nearest = min(nearest, away);
    }
  }
  return vec2(nearest, numbers.x / max(numbers.y, 1e-6));
}
`;
}

/**
 * The layer's one walk: the shapes, then what the light takes of them
 * (litGround.ts; docs/art-direction.md, "What is built at High"). A hillshade is
 * a light standing in a quarter, and there is no sun below the Lid (limit 1):
 * the Lid's glow comes from the whole water above. So the silt is handed over as
 * relief instead: how much of that water each hollow hides from the ground in
 * it, which the lit sum takes off the Lid's glow and off the pools alike.
 * Nothing here lifts: a crest and the middle of a plate take the light level
 * ground takes, so the brightest ground the Lid lights is the bake's
 * (test/litGround.test.ts).
 *
 * Its shape is the seabed the owner named (#2227; docs/art-direction.md,
 * "Long ridges and cracked basalt"). A ridge's lee is short, so its shade
 * starts at the crest and dies away up the next slope, over silt that keeps
 * its ripples, a low swell of dunes (#2247) and little of its scours. A
 * Thermal Vein's floor cracks between cooled plates, and rock has its scours
 * and its grain alone.
 */
function fragmentMain(window: boolean): string {
  const d = SEABED_DETAIL;
  const {
    SPACING_M,
    LEE,
    MEANDER,
    RUN_M,
    FADE,
    DEPTH: RIDGE_DEPTH,
    LIP,
    SKIRT,
    DUNES,
    SCOUR,
  } = HIGH_GRAPHICS.RIDGE;
  const { PLATE_M, BEND, HALF_M, DEPTH, EDGE, EDGE_M } = HIGH_GRAPHICS.CRACK;
  const cellUv = window ? '(gp - uGroundCells.xy) / uGroundCells.zw' : 'gp / uGroundDetailSize';
  const stoss = 1 - LEE;
  const duneStoss = 1 - d.DUNE_LEE;
  const rippleStoss = 1 - d.RIPPLE_LEE;
  // The least any silt drifts, so a floor drifting that much or more is silt whole.
  const leastDrift = Math.min(
    ...Object.values(d.STRENGTH)
      .map((row) => row[0])
      .filter((dunes) => dunes > 0)
  );
  return `
{
  vec2 gp = vSurveyXZ;
  vec4 gStrength = texture2D(uGroundDetail, ${cellUv}) * ${f(STRENGTH_SCALE)};
  // Derivatives first, outside every branch.
  vec2 gDx = dFdx(gp);
  vec2 gDy = dFdy(gp);
  float gMpp = max(max(length(gDx), length(gDy)), 1e-4);
  float gFade = 1.0 - smoothstep(${f(d.FADE_M_PER_PX[0])}, ${f(d.FADE_M_PER_PX[1])}, gMpp);

  // The meander ridges, dunes and ripples share, so their crests lie nearly
  // side by side; the coarse fetch's second channel is the patch field that
  // fades the dunes.
  vec4 gN1 = groundNoise(gp / ${f(d.MEANDER_M)});
  vec4 gN2 = groundNoise(gp / ${f(d.MEANDER_FINE_M)} + 37.0);
  float gWarp = ${f(MEANDER[0]!)} * gN1.r + ${f(MEANDER[1]!)} * gN2.r;
  float gPatch = mix(${f(d.PATCH_FLOOR)}, 1.0, gN1.g);

  // Ridges: crests in arcs about the current's source, the lee the far share
  // of each, down-current. A distance from a point keeps its gradient a unit
  // vector, so the crests turn across the map at their one spacing.
  float gReach = length(gp - uDuneSource);
  float gCycle = gReach / ${f(SPACING_M)} + gWarp;
  float gT = fract(gCycle);
  float gRise = clamp(gT / ${f(stoss)}, 0.0, 1.0);
  float gFall = clamp((gT - ${f(stoss)}) / ${f(LEE)}, 0.0, 1.0);
  float gProfile = gT >= ${f(stoss)} ? 1.0 - gFall * gFall * (3.0 - 2.0 * gFall) : gRise * gRise * (3.0 - 2.0 * gRise);

  // Scours: hollows the current took, drawn out along it (#1573). One
  // frame a map, the flow at its centre: a turn that varied with position
  // would shear the field, the further the more. Taken into that frame
  // first, then stretched, so the noise stays isotropic in the stretched
  // frame and the hollows lie down-current; the turn after it sets the
  // lattice off the frame's axes, so no square of it shows. The first
  // fetch's last channel wobbles the ripples.
  vec2 gFlow = normalize(0.5 * uGroundDetailSize - uDuneSource);
  vec2 gDown = vec2(gp.x * gFlow.y - gp.y * gFlow.x, dot(gp, gFlow));
  vec2 gQ = mat2(0.866, -0.5, 0.5, 0.866) *
            (gDown / vec2(${f(d.SCOUR_M)}, ${f(d.SCOUR_M * d.SCOUR_STRETCH)}));
  vec4 gS1 = groundNoise(gQ + gN1.b * 1.7);
  vec4 gS2 = groundNoise(gQ * 2.3 + 11.0);
  float gScour = smoothstep(0.52, 0.78, 0.65 * gS1.r + 0.35 * gS2.g);

  // Grain, two octaves, each centred on the lattice's mean and gone before it
  // can alias.
  float gGrain =
      1.2 * (groundNoise(gp / ${f(d.GRAIN_M)} + 71.0).b - ${f(GRAIN_MEAN[0])}) *
          smoothstep(${f(d.GRAIN_PX[0])}, ${f(d.GRAIN_PX[1])}, ${f(d.GRAIN_M)} / gMpp) +
      0.8 * (groundNoise(gp / ${f(d.GRAIN_FINE_M)} + 19.0).a - ${f(GRAIN_MEAN[1])}) *
          smoothstep(${f(d.GRAIN_PX[0])}, ${f(d.GRAIN_PX[1])}, ${f(d.GRAIN_FINE_M)} / gMpp);

  // A ridge's hollow: deepest at the foot of its lee. It fades in and out
  // on a row of the lattice that is its own, read across the current, so
  // most run a long way and neighbours seldom end together. The count of
  // ridges steps at a crest, where there is no hollow to show the step.
  float gFoot = clamp(1.0 - gProfile, 0.0, 1.0);
  float gRun = groundNoise(vec2(gDown.x / ${f(RUN_M)}, floor(gCycle + ${f(LEE)}))).g;
  float gRidgeHollow = ${f(RIDGE_DEPTH)} * smoothstep(${f(FADE[0])}, ${f(FADE[1])}, gRun) *
                       mix(pow(gFoot, ${f(LIP)}), gFoot * gFoot, ${f(SKIRT)});
  // Dunes between them, on their own spacing and by their own wander. Both
  // waves read one field, so a dune runs nearly beside a ridge, at a
  // different place between each two of them. The ridge takes its hollow
  // first and the dune a share of what is left, so the two together never
  // reach a whole one.
  float gDuneT = fract(gReach / ${f(d.DUNE_M)} + ${f(d.MEANDER_CYCLES)} * gN1.r + ${f(d.MEANDER_FINE_CYCLES)} * gN2.r);
  float gDuneFoot = 1.0 - (gDuneT < ${f(duneStoss)}
      ? smoothstep(0.0, ${f(duneStoss)}, gDuneT)
      : 1.0 - smoothstep(${f(duneStoss)}, 1.0, gDuneT));
  float gDuneHollow = ${f(DUNES)} * gPatch * gDuneFoot * gDuneFoot;
  float gSiltHollow = gRidgeHollow + (1.0 - gRidgeHollow) * gDuneHollow;
  // A ripple's is its lee, in a ridge's trough and on the ridges' own meander,
  // at every heading: no face is turned from a light that stands nowhere.
  float gR = fract((gReach + gWarp * ${f(SPACING_M)}) / ${f(d.RIPPLE_M)} + 0.6 * gS1.a);
  float gRippleHollow =
      (gR >= ${f(rippleStoss)} ? sin(PI * (gR - ${f(rippleStoss)}) / ${f(d.RIPPLE_LEE)}) : 0.0) *
      (1.0 - gProfile) *
      smoothstep(${f(d.RIPPLE_PX[0])}, ${f(d.RIPPLE_PX[1])}, ${f(d.RIPPLE_M)} / gMpp);
  // Silt and basalt keep a share of their scours, and rock, which has little
  // else, the whole.
  float gBasalt = texture2D(uGroundBasalt, ${cellUv}).r;
  float gQuiet = min(1.0, gStrength.r / ${f(leastDrift)} + gBasalt);
  float gScourHollow = mix(1.0, ${f(SCOUR)}, gQuiet) * gScour;
  // The cracks, where the floor is basalt. Turned off the lattice's axes, and
  // bent by what the scours' two fetches have left over. As the basalt gives
  // out toward the silt they end one by one, each at a share of its own. One
  // narrower than a pixel keeps its share of the pixel rather than its depth.
  float gCrackHollow = 0.0;
  if (gBasalt * gFade > 0.0) {
    vec2 gCrack = basaltCrack(mat2(0.825, 0.565, -0.565, 0.825) * gp / ${f(PLATE_M)} +
                              ${f(BEND[0])} * (gS1.gb - 0.5) + ${f(BEND[1])} * (gS2.rb - 0.5));
    float gOffM = ${f(PLATE_M)} * gCrack.x;
    float gHalfM = mix(${f(HALF_M[0])}, ${f(HALF_M[1])}, gCrack.y * gCrack.y);
    float gSeam = (1.0 - smoothstep(0.5 * gHalfM, gHalfM + gMpp, gOffM)) *
                  gHalfM / (gHalfM + 0.5 * gMpp);
    gCrackHollow = smoothstep(0.0, 0.3, gBasalt - 0.6 * gCrack.y) *
                   (${f(DEPTH)} * gSeam + ${f(EDGE)} * (1.0 - smoothstep(0.0, ${f(EDGE_M)}, gOffM)));
  }
  // Held to the layer's cap: a crack stands whole on basalt the silt still
  // half covers, where a ridge may run through it.
  float gHollow = min(
      dot(gStrength.rgb, vec3(gSiltHollow, gRippleHollow, gScourHollow)) + gCrackHollow,
      ${f(d.MAX_SUM)} - gStrength.a);
  echoesLitSky = exp(-${f(HIGH_GRAPHICS.GROUND.HOLLOW)} * gFade * gHollow);
  // The grain is painted, as a gain in encoded space: the bake scales its bytes
  // there. The clamp and the min are what bound it, whatever a later edit does.
  float gGain = min(1.0 - gFade * gStrength.a * clamp(gGrain, -1.0, 1.0), ${f(1 + DETAIL_LIFT)});
  diffuseColor.rgb = surveyDecode(surveyEncode(diffuseColor.rgb) * gGain);
}
`;
}

export interface GroundDetailUniforms {
  uGroundDetail: { value: DataTexture };
  uGroundNoise: { value: DataTexture };
  uGroundDetailSize: { value: [number, number] };
  /** The current's source (`duneSource`): a uniform, so the map's id may land after its ground. */
  uDuneSource: { value: [number, number] };
}

/**
 * Patch a lit ground's material to shade the silt detail. Install after the
 * survey ink's `carrier` (surveyInk.ts): it reads the carrier's world position
 * (`vSurveyXZ`) and sRGB transfer, chains its hook and key, and lands right
 * after the bake's colour, before the veil (veilShading.ts) and the fog. The
 * light goes on after it, and declares the `echoesLitSky` it writes
 * (litGround.ts `installLitGround`). `basalt` says where the floor cracks
 * (`groundBasaltTexture`).
 *
 * `cells` is where the two textures lie on the map, when they are not the
 * map's own: the ring round a placed mission reads its own cells, which start
 * its pads to the north-west of the mission's (litApron.ts, #2369). The pattern
 * is still the mission's, by its metres and its current, so it runs on.
 */
export function installGroundDetail(
  material: Material,
  terrain: TerrainPayload,
  texture: DataTexture,
  source: [number, number],
  basalt: DataTexture,
  cells: { fromM: [number, number]; sizeM: [number, number] } | null = null
): GroundDetailUniforms {
  const uniforms: GroundDetailUniforms = {
    uGroundDetail: { value: texture },
    uGroundNoise: { value: groundNoiseTexture() },
    uGroundDetailSize: { value: [terrain.cols * terrain.cellM, terrain.rows * terrain.cellM] },
    uDuneSource: { value: source },
  };
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.uniforms.uGroundBasalt = { value: basalt };
    if (cells !== null) {
      shader.uniforms.uGroundCells = { value: [...cells.fromM, ...cells.sizeM] };
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fragmentPars(cells !== null)}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${fragmentMain(cells !== null)}`
      );
  };
  material.customProgramCacheKey = () => `${key}:seabed-detail-6${cells === null ? '' : '-window'}`;
  material.needsUpdate = true;
  return uniforms;
}
