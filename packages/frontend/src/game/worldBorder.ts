/**
 * The mission border in the continuous world — docs/world-map.md §7.3–§7.4
 * (#1461).
 *
 * Inside a placed mission the border is a fade into the water, not a wall: the
 * ground goes on past the edge, and the exterior falls away into the water it
 * stands in over §7.4's W by plan distance alone, whatever the eye is doing.
 * This module is the data half of that, with no three.js at runtime so it can
 * be tested under node: the exterior ground the fade acts on, and the GLSL that
 * states the fade (litApron.ts wears it).
 *
 * **The exterior is the region's authored surround** (#1457): §7.3's detail
 * ground from `@echoes/shared/rift`, the overview's cells under its last
 * 500 m and the surround cut into the rest, with the mission's live cells
 * pasted in the middle so the apron's relief and skin run continuously into
 * the mission's. It was an apron of the map's own base ground until #1457
 * authored it (the owner's call on #1461), and is still called the apron.
 *
 * Render-only, like every heightfield here. The simulation never reads the
 * apron, nothing out there can be detected, and a click on it is refused
 * (`PerspectiveView.refusesPick`).
 *
 * **Past the surround is the overview** (#1459, worldOverview.ts): the last
 * 500 m of a region's detail ease into it, heights on the vertex and, on the
 * board's chart, colour in the fragment (`installDetailShading`), so the two
 * meet on the seam with neither a crack nor a line.
 */

import {
  WORLD,
  detailRect,
  type GroundCells,
  type PlanRect,
  type WorldRegion,
} from '@echoes/shared';
import type { Material } from 'three';
import type { TerrainPayload } from '../net/GameClient.ts';
import { seabedDepthAtM, type HeightGrid } from './perspectiveTerrain.ts';
import { SEAM_WEIGHT_GLSL } from './worldOverview.ts';

/** How many cells the surround adds on each side of the mission. */
export interface ApronPads {
  west: number;
  north: number;
  east: number;
  south: number;
}

/**
 * §7.3's detail rectangle in the mission's own metres, and the cells it adds
 * on each side. The rectangle is grown to the overview grid, so the pads can
 * differ side to side; Sorrowgate's are ten cells all round.
 */
export function apronFrame(
  region: WorldRegion,
  cellM: number
): { rect: PlanRect; pads: ApronPads } {
  const detail = detailRect(region);
  const rect = {
    x: detail.x - region.x,
    y: detail.y - region.y,
    widthM: detail.widthM,
    heightM: detail.heightM,
  };
  return {
    rect,
    pads: {
      west: Math.round(-rect.x / cellM),
      north: Math.round(-rect.y / cellM),
      east: Math.round((rect.x + rect.widthM - region.widthM) / cellM),
      south: Math.round((rect.y + rect.heightM - region.heightM) / cellM),
    },
  };
}

/**
 * The mission's live cells pasted into the region's detail ground, `pads`
 * cells in from each side. A payload of the shape every ground function
 * already takes, so the apron is lit, relieved and skinned by the same code
 * as the mission. The live cells, not the baseline under them: after the arch
 * falls the session's ground is the one drawn (§7.1), and the surround is
 * never written to. Null when the two grids do not fit, which only a map
 * placed with the wrong size could cause.
 */
export function paddedTerrain(
  mission: TerrainPayload,
  pads: ApronPads,
  surround: GroundCells
): TerrainPayload | null {
  const cols = mission.cols + pads.west + pads.east;
  const rows = mission.rows + pads.north + pads.south;
  if (surround.cellM !== mission.cellM || surround.cols !== cols || surround.rows !== rows) {
    return null;
  }
  const biomes = Array.from(surround.biomes);
  const floor = Array.from(surround.floor);
  const ceiling = Array.from(surround.ceiling);
  for (let row = 0; row < mission.rows; row++) {
    for (let col = 0; col < mission.cols; col++) {
      const from = row * mission.cols + col;
      const to = (row + pads.north) * cols + col + pads.west;
      biomes[to] = mission.biomes[from]!;
      floor[to] = mission.floor[from]!;
      ceiling[to] = mission.ceiling[from]!;
    }
  }
  return { ...mission, cols, rows, biomes, floor, ceiling };
}

/**
 * The mission's cells cut back out of a padded ground: `paddedTerrain`'s
 * inverse. Cut from a region's detail ground it is the map's baseline, the
 * ground a session opens on (`detailGround` pastes it whole), so its seed,
 * rock top and depth range are the session's too (#1491).
 */
export function missionCells(padded: TerrainPayload, pads: ApronPads): TerrainPayload {
  const cols = padded.cols - pads.west - pads.east;
  const rows = padded.rows - pads.north - pads.south;
  const biomes: number[] = [];
  const floor: number[] = [];
  const ceiling: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const from = (row + pads.north) * padded.cols + col + pads.west;
      biomes.push(padded.biomes[from]!);
      floor.push(padded.floor[from]!);
      ceiling.push(padded.ceiling[from]!);
    }
  }
  return { ...padded, cols, rows, biomes, floor, ceiling };
}

/**
 * Whether two grounds are the same cells, cell for cell. Two padded grounds
 * this calls the same, cut at the same pads, hold the same mission, whose
 * cells give the seed and depth range a skin is baked on — so they bake the
 * same skin (#1495).
 */
export function sameGround(a: TerrainPayload, b: TerrainPayload): boolean {
  if (a.cols !== b.cols || a.rows !== b.rows || a.cellM !== b.cellM) return false;
  if (a.floor.length !== b.floor.length) return false;
  for (let i = 0; i < a.floor.length; i++) {
    if (a.floor[i] !== b.floor[i] || a.ceiling[i] !== b.ceiling[i]) return false;
    if (a.biomes[i] !== b.biomes[i]) return false;
  }
  return true;
}

/**
 * Lay the mission grid's vertices over the padded grid's, in place: a
 * region's baseline detail drawn as a session draws the same ground, the
 * mission mesh inside and the apron round it, which take their relief from
 * different frames (#1491). The vertices `apronVertexY` gives the mission's,
 * edge included, so the two cannot differ anywhere a session draws.
 */
export function pasteMissionGrid(
  padded: HeightGrid,
  mission: HeightGrid,
  pads: ApronPads,
  cellM: number
): void {
  const perCell = Math.round(cellM / padded.stepM);
  const ox = pads.west * perCell;
  const oz = pads.north * perCell;
  for (let mz = 0; mz < mission.vertsZ; mz++) {
    for (let mx = 0; mx < mission.vertsX; mx++) {
      const to = (mz + oz) * padded.vertsX + mx + ox;
      padded.y[to] = mission.y[mz * mission.vertsX + mx]!;
      padded.floor[to] = mission.floor[mz * mission.vertsX + mx]!;
    }
  }
}

/**
 * The seabed depth `pasteMissionGrid`'s ground stands for, at a point in the
 * mission's metres: the mission's own sample on and inside its rectangle, the
 * padded ground's past it, each in its own frame and on one seed — the rule
 * `PerspectiveView.seabedDepthAt` reads a session's by, taken from the same
 * point so the two agree to the last bit.
 */
export function baselineDepthAtM(
  padded: TerrainPayload,
  mission: TerrainPayload,
  pads: ApronPads,
  seed: number,
  rockTopM: number,
  xM: number,
  yM: number
): number {
  const inside =
    xM >= 0 && yM >= 0 && xM <= mission.cols * mission.cellM && yM <= mission.rows * mission.cellM;
  return inside
    ? seabedDepthAtM(mission, seed, rockTopM, xM, yM)
    : seabedDepthAtM(
        padded,
        seed,
        rockTopM,
        xM + pads.west * padded.cellM,
        yM + pads.north * padded.cellM
      );
}

/**
 * Where the seam band puts an apron vertex: from its own world Y toward the
 * overview's drawn surface by `seamWeight`, at a point in the mission's
 * metres. The view builds it from worldOverview.ts.
 */
export type SeamHeight = (xM: number, zM: number, y: number) => number;

/**
 * One apron vertex's world Y. On the mission's edge, the mission grid's — the
 * padded grid sees the surround past the edge where the mission grid saw its
 * own edge cells again — so the two meshes share that line exactly and the
 * seam cannot crack. Everywhere else the padded grid's, eased by the seam.
 */
function apronVertexY(
  padded: HeightGrid,
  mission: HeightGrid,
  ox: number,
  oz: number,
  ix: number,
  iz: number,
  seam: SeamHeight | undefined
): number {
  const mx = ix - ox;
  const mz = iz - oz;
  if (mx >= 0 && mx < mission.vertsX && mz >= 0 && mz < mission.vertsZ) {
    return mission.y[mz * mission.vertsX + mx]!;
  }
  const y = padded.y[iz * padded.vertsX + ix]!;
  return seam === undefined ? y : seam(mx * padded.stepM, mz * padded.stepM, y);
}

/**
 * The apron's mesh: the padded grid's vertices in the mission's metres, with
 * every quad inside the mission left out, since the mission's own mesh draws
 * those. Heights by `apronVertexY`: the mission's on its edge, the seam's
 * toward the overview on the outer one.
 */
export function apronMesh(
  padded: HeightGrid,
  mission: HeightGrid,
  pads: ApronPads,
  cellM: number,
  seam?: SeamHeight
): { positions: Float32Array; uvs: Float32Array; indices: Uint32Array; triangles: number } {
  const { vertsX, vertsZ, stepM } = padded;
  const perCell = Math.round(cellM / stepM);
  const ox = pads.west * perCell;
  const oz = pads.north * perCell;
  const positions = new Float32Array(vertsX * vertsZ * 3);
  const uvs = new Float32Array(vertsX * vertsZ * 2);
  for (let iz = 0; iz < vertsZ; iz++) {
    for (let ix = 0; ix < vertsX; ix++) {
      const i = iz * vertsX + ix;
      positions[i * 3] = (ix - ox) * stepM;
      positions[i * 3 + 1] = apronVertexY(padded, mission, ox, oz, ix, iz, seam);
      positions[i * 3 + 2] = (iz - oz) * stepM;
      uvs[i * 2] = (ix * stepM) / padded.widthM;
      uvs[i * 2 + 1] = (iz * stepM) / padded.heightM;
    }
  }
  const quads: number[] = [];
  for (let iz = 0; iz < vertsZ - 1; iz++) {
    for (let ix = 0; ix < vertsX - 1; ix++) {
      const mx = ix - ox;
      const mz = iz - oz;
      const inside = mx >= 0 && mx < mission.vertsX - 1 && mz >= 0 && mz < mission.vertsZ - 1;
      if (inside) continue;
      const a = iz * vertsX + ix;
      const b = a + 1;
      const c = a + vertsX;
      const d = c + 1;
      quads.push(a, c, b, b, c, d);
    }
  }
  return {
    positions,
    uvs,
    indices: Uint32Array.from(quads),
    triangles: quads.length / 3,
  };
}

/**
 * A whole grid as a mesh, every quad drawn: a region's detail where no
 * session holds it (#1459), eased into the overview by the seam as the
 * apron is. Vertices in the grid's own metres, from its north-west corner.
 */
export function detailMesh(
  grid: HeightGrid,
  seam?: SeamHeight
): { positions: Float32Array; uvs: Float32Array; indices: Uint32Array } {
  const { vertsX, vertsZ, stepM } = grid;
  const positions = new Float32Array(vertsX * vertsZ * 3);
  const uvs = new Float32Array(vertsX * vertsZ * 2);
  for (let iz = 0; iz < vertsZ; iz++) {
    for (let ix = 0; ix < vertsX; ix++) {
      const i = iz * vertsX + ix;
      const y = grid.y[i]!;
      positions[i * 3] = ix * stepM;
      positions[i * 3 + 1] = seam === undefined ? y : seam(ix * stepM, iz * stepM, y);
      positions[i * 3 + 2] = iz * stepM;
      uvs[i * 2] = (ix * stepM) / grid.widthM;
      uvs[i * 2 + 1] = (iz * stepM) / grid.heightM;
    }
  }
  const indices = new Uint32Array((vertsX - 1) * (vertsZ - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < vertsZ - 1; iz++) {
    for (let ix = 0; ix < vertsX - 1; ix++) {
      const a = iz * vertsX + ix;
      const b = a + 1;
      const c = a + vertsX;
      const d = c + 1;
      indices.set([a, c, b, b, c, d], k);
      k += 6;
    }
  }
  return { positions, uvs, indices };
}

/**
 * Re-take the apron's heights over a vertex span of the padded grid, into its
 * position array in place, by the rule `apronMesh` built them with. A ground
 * delta patches the mission grid and then the padded one (`patchHeightGrid`
 * on each); this carries both into the apron, so the seam on the mission's
 * edge holds after the delta exactly as a rebuild would draw it, and nothing
 * past the span moves (#1459).
 */
export function patchApronMesh(
  positions: Float32Array,
  padded: HeightGrid,
  mission: HeightGrid,
  pads: ApronPads,
  cellM: number,
  span: { first: number; last: number },
  seam?: SeamHeight
): void {
  const perCell = Math.round(cellM / padded.stepM);
  const ox = pads.west * perCell;
  const oz = pads.north * perCell;
  for (let i = span.first; i <= span.last; i++) {
    const ix = i % padded.vertsX;
    const iz = Math.floor(i / padded.vertsX);
    positions[i * 3 + 1] = apronVertexY(padded, mission, ox, oz, ix, iz, seam);
  }
}

const glslFloat = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

/** What the fade round a placed mission reads, as uniform objects. */
export interface BorderUniforms {
  /** The mission rectangle in plan metres: x, y, width, height. */
  uBorderRect: { value: number[] };
  /**
   * The veil's floor, in display terms (`veilShade` at no clarity), that the
   * exterior drains toward as it fades: white while nobody listens.
   */
  uExteriorFloor: { value: number[] };
}

/** The uniforms that place a region's detail in the view's metres (`installDetailShading`). */
export interface DetailFrameUniforms {
  uOverviewFrame: { value: number[] };
  uDetailRect: { value: number[] };
}

/** What a detail's seam band blends toward: the overview's skin, and where it lies. */
export interface SeamBlend {
  /**
   * The overview's skin, the texture its own mesh is drawn with: a uniform
   * object the view sets when the bake is done, before any detail is drawn.
   */
  map: { value: unknown };
  /** Mission metres to atlas metres, x then y: the region's origin. */
  originM: [number, number];
  /** The atlas's size in metres, which the skin spans. */
  sizeM: [number, number];
  /** The detail rectangle in mission metres: x, y, width, height. */
  detailRect: [number, number, number, number];
  /** The other drawn detail, whose cells this one does not draw (#1528). */
  rival: DetailRival;
}

/**
 * The one other region whose detail is drawn with this mesh, as the shader
 * reads it (§7.3, #1528): §7.5 holds two resident, so a detail has at most one
 * rival. Rectangles are x, y, width, height in this view's scene metres.
 */
export interface DetailRival {
  /** This mesh's own map rectangle. */
  uOwnMapRect: { value: number[] };
  /** The rival's map rectangle, and its detail rectangle, where it draws. */
  uRivalMapRect: { value: number[] };
  uRivalDetailRect: { value: number[] };
  /** 0 with no rival drawn; 1 drawn and losing a tie; 2 drawn and winning one. */
  uRival: { value: number };
}

/** A rival slot with nobody in it, for a mesh to hold from its first frame. */
export function detailRival(): DetailRival {
  return {
    uOwnMapRect: { value: [0, 0, 0, 0] },
    uRivalMapRect: { value: [0, 0, 0, 0] },
    uRivalDetailRect: { value: [0, 0, 0, 0] },
    uRival: { value: 0 },
  };
}

/** One drawn detail, as `assignRivals` reads it: its region, and the slot its mesh reads. */
export interface DrawnDetail {
  region: WorldRegion;
  rival: DetailRival;
}

/**
 * Point each drawn detail at the other one (#1528), in the order
 * `detailOwner` takes them: the first listed wins a tie.
 * `home` is the region whose origin is the scene's. A detail drawn alone, or
 * past the two §7.5 allows, has no rival and draws all of its cells.
 */
export function assignRivals(drawn: readonly DrawnDetail[], home: PlanRect): void {
  const scene = (rect: PlanRect) => [rect.x - home.x, rect.y - home.y, rect.widthM, rect.heightM];
  for (const [i, detail] of drawn.entries()) {
    const other = drawn.length === 2 ? drawn[1 - i]! : undefined;
    detail.rival.uOwnMapRect.value = scene(detail.region);
    detail.rival.uRival.value = other === undefined ? 0 : i === 0 ? 1 : 2;
    if (other === undefined) continue;
    detail.rival.uRivalMapRect.value = scene(other.region);
    detail.rival.uRivalDetailRect.value = scene(detailRect(other.region));
  }
}

/**
 * `detailOwner` in GLSL, from one mesh's side: does the rival own the 250 m
 * cell under `p`? Only where the rival's detail draws, and only when its map
 * rectangle is nearer the cell's centre, or as near and it wins the tie. The
 * scene's origin is a region's, a whole cell (§7.2), so cells in scene metres
 * are the atlas's.
 */
export const DETAIL_OWNER_GLSL = `
uniform vec4 uOwnMapRect;
uniform vec4 uRivalMapRect;
uniform vec4 uRivalDetailRect;
uniform float uRival;
float echoesRectDistance(vec4 r, vec2 p) {
  return length(max(max(r.xy - p, p - (r.xy + r.zw)), vec2(0.0)));
}
bool echoesRivalOwns(vec2 p) {
  if (uRival < 0.5) return false;
  vec2 c = (floor(p / ${glslFloat(WORLD.DETAIL_CELL_M)}) + 0.5) * ${glslFloat(WORLD.DETAIL_CELL_M)};
  if (any(lessThan(c, uRivalDetailRect.xy))) return false;
  if (any(greaterThanEqual(c, uRivalDetailRect.xy + uRivalDetailRect.zw))) return false;
  float own = echoesRectDistance(uOwnMapRect, c);
  float rival = echoesRectDistance(uRivalMapRect, c);
  return rival < own || (rival == own && uRival > 1.5);
}
`;

/**
 * Ease a region's detail into the overview, on the board's chart: over its last
 * 500 m its colour goes to the overview's skin at the same point by the vertex
 * blend's weight, so on the seam the two are one colour. Where another drawn
 * detail owns a cell, this one leaves it (#1528).
 *
 * Returns the uniforms that say where the mesh stands in the view's metres,
 * so a view moved to another region (`PerspectiveView.rehome`) can move a
 * detail it keeps without building it again.
 */
export function installDetailShading(material: Material, seam: SeamBlend): DetailFrameUniforms {
  const uniforms = {
    uOverviewMap: seam.map,
    uOverviewFrame: { value: [...seam.originM, ...seam.sizeM] },
    uDetailRect: { value: seam.detailRect },
    ...seam.rival,
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDetailXZ;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vDetailXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vDetailXZ;
        uniform sampler2D uOverviewMap;
        uniform vec4 uOverviewFrame;
        ${SEAM_WEIGHT_GLSL}
        ${DETAIL_OWNER_GLSL}`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if ( echoesRivalOwns( vDetailXZ ) ) discard;`
      )
      .replace(
        '#include <opaque_fragment>',
        `vec2 seamUV = ( vDetailXZ + uOverviewFrame.xy ) / uOverviewFrame.zw;
        vec3 seamOverview = texture2D( uOverviewMap, seamUV ).rgb * diffuse;
        outgoingLight = mix( outgoingLight, seamOverview, echoesSeamWeight( vDetailXZ ) );
        #include <opaque_fragment>`
      );
  };
  material.customProgramCacheKey = () => 'echoes-region-detail-1';
  material.needsUpdate = true;
  return uniforms;
}

/**
 * §7.4's curve in GLSL, the shader twin of `exteriorFade` in shared: *d* from
 * the mission rectangle (`uBorderRect` = x, y, width, height in metres), and
 * 1 − smoothstep(0, W, d). GLSL's smoothstep is the same cubic 3t² − 2t³.
 */
export const EXTERIOR_FADE_GLSL = `
uniform vec4 uBorderRect;
float echoesExteriorDistance(vec2 p) {
  vec2 lo = uBorderRect.xy;
  vec2 hi = uBorderRect.xy + uBorderRect.zw;
  return length(max(max(lo - p, p - hi), vec2(0.0)));
}
float echoesExteriorFade(vec2 p) {
  return 1.0 - smoothstep(0.0, ${glslFloat(WORLD.FADE_M)}, echoesExteriorDistance(p));
}
`;
