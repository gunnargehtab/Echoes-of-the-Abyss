/**
 * The ground round a placed mission, lit: High's half of the mission border
 * (docs/world-map.md §7.4; docs/art-direction.md, "What is built at High";
 * #2369).
 *
 * A placed mission is a rectangle of the Rift, and what lies past its edge is
 * the region's own authored ground, fading out over 2 km. At Low that ring is
 * an unlit skin faded to the backdrop's colour (worldBorder.ts). At High it is
 * the mission's own lit ground carried on: one bake over the padded cells, the
 * same light, and the same silt, each cell's by its own biome. What fades it is
 * the border's own curve, and what it fades into is the water it stands in.
 *
 * Nothing past the edge is heard, so the ring takes the veil at the edge it
 * runs out from and drains to the floor across the fade, as the crater's outer
 * ground does (outerGround.ts `drainOuterShade`).
 */
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  type Material,
  RGBAFormat,
  UnsignedByteType,
} from 'three';
import type { TerrainPayload } from '../net/GameClient.ts';
import { litSurface, type LitGroundSurface } from './litGround.ts';
import { type CellRect, type LitBake, type SeabedRange, shadeSeabed } from './seabed.ts';
import {
  groundBasaltCells,
  groundBasaltTexture,
  groundDetailCells,
  groundDetailTexture,
  type GroundDetailUniforms,
  patchGroundBasaltCells,
  patchGroundDetailCells,
} from './seabedDetail.ts';
import { DISPLAY_VEIL_GLSL } from './veilShading.ts';
import { type BorderUniforms, EXTERIOR_FADE_GLSL } from './worldBorder.ts';
import type { WorldLight } from './worldLights.ts';

/**
 * TUNABLE — the ring's bake, in pixels a cell: half the mission's own 32. It
 * starts at the edge and is gone in 2 km, its silt is the shader's at any
 * density, and a quarter of the pixels is a quarter of the wait at a join.
 */
export const LIT_APRON_PX_PER_CELL = 16;

/** What the lit ring holds beside its mesh. */
export interface LitApron {
  surface: LitGroundSurface;
  detail: GroundDetailUniforms | null;
  silt: ApronSilt | null;
  /** The veil along the mission's edge, a texel a cell (`rimShadeTexture`). */
  rim: DataTexture;
}

/**
 * The ring's own cells for the silt detail: how strongly each takes it, and
 * which are basalt. The ring's, and not the mission's edge cells read on, as the
 * crater's outer ground reads its edge: the crater has no cell out there, and a
 * ring does. Read on, a Thermal Vein's cracks ran out over the open silt beside
 * it, where they end within half a cell of the biome's edge
 * (docs/art-direction.md, "Long ridges and cracked basalt").
 */
export interface ApronSilt {
  strength: Uint8Array<ArrayBuffer>;
  strengthTexture: DataTexture;
  basalt: Uint8Array<ArrayBuffer>;
  basaltTexture: DataTexture;
  /** Where the padded cells lie, in the mission's metres. */
  cells: { fromM: [number, number]; sizeM: [number, number] };
  /** Whether its Coral Ruins are paved, as the prologue's are (seabedDetail.ts). */
  paved: boolean;
}

export function apronSilt(
  padded: TerrainPayload,
  pads: { west: number; north: number },
  paved = false
): ApronSilt {
  const { cols, rows, cellM } = padded;
  const strength = groundDetailCells(padded, paved);
  const basalt = groundBasaltCells(padded);
  return {
    strength,
    strengthTexture: groundDetailTexture(padded, strength),
    basalt,
    basaltTexture: groundBasaltTexture(padded, basalt),
    cells: {
      fromM: [-pads.west * cellM, -pads.north * cellM],
      sizeM: [cols * cellM, rows * cellM],
    },
    paved,
  };
}

/** Rewrite the cells a ground delta at the edge touched, in the padded ground's own indices. */
export function patchApronSilt(silt: ApronSilt, padded: TerrainPayload, touched: CellRect): void {
  patchGroundDetailCells(silt.strength, padded, touched, silt.paved);
  patchGroundBasaltCells(silt.basalt, padded, touched);
  silt.strengthTexture.needsUpdate = true;
  silt.basaltTexture.needsUpdate = true;
}

/** Allocate the ring's lit pixels, and bake every cell of them. */
export function litApronSurface(
  padded: TerrainPayload,
  seed: number,
  range: SeabedRange,
  anisotropy: number
): LitGroundSurface {
  const surface = litSurface(
    padded.cols * LIT_APRON_PX_PER_CELL,
    padded.rows * LIT_APRON_PX_PER_CELL,
    anisotropy
  );
  bakeLitApron(surface, padded, seed, range, {
    col0: 0,
    row0: 0,
    col1: padded.cols - 1,
    row1: padded.rows - 1,
  });
  return surface;
}

/** Bake a rectangle of its cells into the pixels it is handed. */
export function shadeLitApron(
  lit: LitBake,
  padded: TerrainPayload,
  seed: number,
  range: SeabedRange,
  rect: CellRect
): void {
  shadeSeabed(padded, seed, range, rect, [], { pxPerCell: LIT_APRON_PX_PER_CELL, lit });
}

/** Bake a rectangle of its cells, as a ground delta that reaches the edge does. */
export function bakeLitApron(
  surface: LitGroundSurface,
  padded: TerrainPayload,
  seed: number,
  range: SeabedRange,
  rect: CellRect
): void {
  shadeLitApron(surface.bake, padded, seed, range, rect);
  surface.albedo.needsUpdate = true;
  surface.relief.needsUpdate = true;
}

/**
 * The world's lights in the padded ground's own metres, those whose pool
 * reaches past the mission's edge: the ones the ring takes. A vent's glow by
 * the edge would otherwise end on the rim in a straight line.
 */
export function lightsPastEdge(
  lights: readonly WorldLight[],
  mission: { widthM: number; heightM: number },
  offset: { xM: number; zM: number }
): WorldLight[] {
  return lights
    .filter(
      ({ x, z, radiusM }) =>
        x < radiusM || z < radiusM || x > mission.widthM - radiusM || z > mission.heightM - radiusM
    )
    .map((light) => ({ ...light, x: light.x + offset.xM, z: light.z + offset.zM }));
}

/** The mission's veil at its edge, a texel a cell: only the rim's texels are ever read. */
export function rimShadeTexture(cols: number, rows: number): DataTexture {
  const texture = new DataTexture(
    new Uint8Array(cols * rows * 4).fill(255),
    cols,
    rows,
    RGBAFormat,
    UnsignedByteType
  );
  texture.name = 'mission-rim-shade';
  // Clamped: a point off the mission reads the edge cell nearest it.
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** Write the veil's display-space shade at each cell of the mission's edge. */
export function writeRimShade(
  texture: DataTexture,
  cellM: number,
  shadeAt: (xM: number, yM: number) => { r: number; g: number; b: number }
): void {
  const {
    width: cols,
    height: rows,
    data,
  } = texture.image as {
    width: number;
    height: number;
    data: Uint8Array;
  };
  for (let row = 0; row < rows; row++) {
    const edge = row === 0 || row === rows - 1;
    for (let col = 0; col < cols; col += edge || cols < 2 ? 1 : cols - 1) {
      const shade = shadeAt((col + 0.5) * cellM, (row + 0.5) * cellM);
      const i = (row * cols + col) * 4;
      data[i] = Math.round(255 * shade.r);
      data[i + 1] = Math.round(255 * shade.g);
      data[i + 2] = Math.round(255 * shade.b);
    }
  }
  texture.needsUpdate = true;
}

/**
 * The veil and the fade, on the ring's lit material. The veil drains the
 * albedo in display terms, from the shade at the nearest edge to the
 * exterior's floor across the fade. The fade lands what is left on the water
 * after the fog: in the world pass the fog chunk only takes light and writes
 * what survived into alpha, and the composite adds the water by what alpha
 * lost, so scaling both by the curve reads `mix( water, ground, f )`
 * (outerGround.ts `OUTER_FALL_FRAGMENT`).
 */
export const LIT_BORDER_VEIL = `
{
  float gLeft = mix( 1.0, echoesExteriorFade( vLitWorld.xz ), uBorderStrength );
  vec3 gRim = texture2D( uRimShade, ( vLitWorld.xz - uBorderRect.xy ) / uBorderRect.zw ).rgb;
  diffuseColor.rgb = echoesDisplayVeil( diffuseColor.rgb, mix( uExteriorFloor, gRim, gLeft ) );
}`;
export const LIT_BORDER_FADE = [
  '#include <fog_fragment>',
  '#ifdef USE_FOG',
  '  if ( fogColor.r < 0.0 ) gl_FragColor *= mix( 1.0, echoesExteriorFade( vLitWorld.xz ), uBorderStrength );',
  '#endif',
].join('\n');

const LIT_BORDER_KEY = ':lit-border-1';

/**
 * Install both, last in the ring's chain: they read `vLitWorld`, which
 * litGround.ts `installLitGround` declares. The ring carries no per-vertex
 * veil: its shade is one read of the edge's.
 */
export function installLitBorder(
  material: Material,
  border: BorderUniforms,
  rim: DataTexture
): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, {
      uBorderRect: border.uBorderRect,
      uBorderStrength: border.uBorderStrength,
      uExteriorFloor: border.uExteriorFloor,
      uRimShade: { value: rim },
    });
    shader.fragmentShader = shader.fragmentShader
      // After the lit ground's own declarations, whose varying these read.
      .replace(
        'void main() {',
        `uniform float uBorderStrength;
uniform vec3 uExteriorFloor;
uniform sampler2D uRimShade;
${EXTERIOR_FADE_GLSL}${DISPLAY_VEIL_GLSL}
void main() {`
      )
      .replace('#include <color_fragment>', `#include <color_fragment>${LIT_BORDER_VEIL}`)
      .replace('#include <fog_fragment>', LIT_BORDER_FADE);
  };
  material.customProgramCacheKey = () => `${key}${LIT_BORDER_KEY}`;
  material.needsUpdate = true;
}
