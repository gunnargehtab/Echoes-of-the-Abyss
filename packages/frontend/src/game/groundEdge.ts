/**
 * The ground edge a navy's cladding wears along its own creases, at the High
 * graphics quality (#2255; docs/art-direction.md, "A navy's surface").
 *
 * A blade is known by its edge, and a matte plate has none: each facet is one
 * flat tone and the next one starts. So every convex crease of a part carries a
 * thin line of the part's own ink, raised, a hand's breadth either side. It is
 * no lamp and no colour. The line multiplies the ink the recolour gave the
 * material, so its hue stays the faction's (gate 4), and it takes the light the
 * plate takes, so it goes dark where the plate does (gate 3).
 *
 * Where a crease runs is geometry, found once a template from the part's own
 * triangles (`groundEdges`). Each corner of a triangle carries its distance to
 * the triangle's three sides, or a distance out of reach where a side is no
 * crease, and three straight-line distances interpolate exactly across a flat
 * triangle. So a fragment knows how far it stands from the nearest edge with
 * no texture, no second pass and no line drawn: the cost is one attribute and
 * nine operations.
 *
 * The line fades by its share of the pixel once it is thinner than one, so it
 * dims with range and does not crawl.
 *
 * Three-free of everything but the attribute it writes and free of the asset
 * glob, so the lit table bundles this file as it does navySurface.ts
 * (tools/hull-renders/surface.mjs).
 */
import { BufferAttribute, type BufferGeometry, type MeshStandardMaterial } from 'three';
import type { NavyEdge } from './navySurfaces.generated.ts';

/** The vertex attribute: a corner's distance to its triangle's three sides, in the file's units. */
export const GROUND_EDGE_ATTRIBUTE = 'groundEdge';

/** A distance no line reaches, for a side that is no crease: on all three corners, so across the face. */
const OUT_OF_REACH = 1e3;

/** Corners in one grain are one corner. This many grains a unit is half a millimetre on a hull. */
const WELD = 2000;

/** A triangle with less than this area has no plane to fold about: a lathe's point draws them. */
const NO_AREA = 1e-9;

/**
 * A part's geometry with `GROUND_EDGE_ATTRIBUTE` on it, unshared: the same
 * vertex stands at one distance in one triangle and at another in the next, so
 * the part comes back as a flat list of triangles.
 *
 * A side is ground where the face over it turns away by more than `rule.deg`
 * and folds outward. An inward fold is a join, a wing's root in its body, and
 * takes no edge. A side no other face of the part shares is the rim of an open
 * shell, and is ground. The part's other parts are not asked: an edge buried in
 * its neighbour is hidden by it.
 */
export function groundEdges(geometry: BufferGeometry, rule: NavyEdge): BufferGeometry {
  const soup = geometry.index === null ? geometry : geometry.toNonIndexed();
  const position = soup.getAttribute('position');
  const count = position.count;
  const out = new Float32Array(count * 3).fill(OUT_OF_REACH);

  const faces = Math.floor(count / 3);
  const at = (corner: number, axis: number): number => position.array[corner * 3 + axis]!;
  const key = (corner: number): string =>
    `${Math.round(at(corner, 0) * WELD)},${Math.round(at(corner, 1) * WELD)},${Math.round(at(corner, 2) * WELD)}`;
  const normals = new Float64Array(faces * 3);
  const middles = new Float64Array(faces * 3);
  const flat = new Uint8Array(faces);
  // Which faces meet at a side, by its two corners.
  const sides = new Map<string, number[]>();
  const names: string[] = [];
  for (let f = 0; f < faces; f++) {
    const [a, b, c] = [f * 3, f * 3 + 1, f * 3 + 2];
    const u = [0, 1, 2].map((k) => at(b, k) - at(a, k)) as [number, number, number];
    const v = [0, 1, 2].map((k) => at(c, k) - at(a, k)) as [number, number, number];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const size = Math.hypot(n[0]!, n[1]!, n[2]!);
    flat[f] = size < NO_AREA ? 1 : 0;
    const welded = [key(a), key(b), key(c)] as const;
    for (let k = 0; k < 3; k++) {
      normals[f * 3 + k] = size > 0 ? n[k]! / size : 0;
      middles[f * 3 + k] = (at(a, k) + at(b, k) + at(c, k)) / 3;
      const [p, q] = [welded[(k + 1) % 3]!, welded[(k + 2) % 3]!];
      const side = p < q ? `${p}|${q}` : `${q}|${p}`;
      names.push(p === q ? '' : side);
      if (flat[f] === 1 || p === q) continue;
      const met = sides.get(side);
      if (met === undefined) sides.set(side, [f]);
      else met.push(f);
    }
  }

  const alike = Math.cos((rule.deg * Math.PI) / 180);
  for (let f = 0; f < faces; f++)
    for (let k = 0; k < 3; k++) {
      const side = names[f * 3 + k]!;
      if (side === '') continue;
      const mates = (sides.get(side) ?? []).filter((g) => g !== f);
      const from = f * 3 + ((k + 1) % 3);
      const to = f * 3 + ((k + 2) % 3);
      const folds = (g: number): boolean => {
        let turn = 0;
        let below = 0;
        for (let axis = 0; axis < 3; axis++) {
          const n = normals[f * 3 + axis]!;
          turn += n * normals[g * 3 + axis]!;
          below += (middles[g * 3 + axis]! - at(from, axis)) * n;
        }
        return turn <= alike && below < -1e-5;
      };
      if (mates.length > 0 && !mates.some(folds)) continue;
      // The corner opposite stands its height off the side, and the side's own two stand on it.
      const along = [0, 1, 2].map((axis) => at(to, axis) - at(from, axis));
      const up = [0, 1, 2].map((axis) => at(f * 3 + k, axis) - at(from, axis));
      const area = Math.hypot(
        up[1]! * along[2]! - up[2]! * along[1]!,
        up[2]! * along[0]! - up[0]! * along[2]!,
        up[0]! * along[1]! - up[1]! * along[0]!
      );
      out[(f * 3 + k) * 3 + k] = area / Math.hypot(along[0]!, along[1]!, along[2]!);
      out[from * 3 + k] = 0;
      out[to * 3 + k] = 0;
    }
  soup.setAttribute(GROUND_EDGE_ATTRIBUTE, new BufferAttribute(out, 3));
  return soup;
}

const VERTEX_HEAD = `
attribute vec3 ${GROUND_EDGE_ATTRIBUTE};
uniform vec3 uGroundEdge;
varying vec3 vGroundEdge;`;

const VERTEX_BODY = `
vGroundEdge = ${GROUND_EDGE_ATTRIBUTE} * uGroundEdge.z;`;

const FRAGMENT_HEAD = `
uniform vec3 uGroundEdge;
varying vec3 vGroundEdge;`;

// uGroundEdge: the line's half-width in metres, its lift, and metres a unit of
// the file. Straight after the material's own colour, so the light, the relief
// and the water read the edge as they read the plate.
const FRAGMENT_BODY = `
{
  vec3 edgePixel = max( fwidth( vGroundEdge ), vec3( 1e-4 ) );
  vec3 edgeOn = clamp( ( vec3( uGroundEdge.x ) - vGroundEdge ) / edgePixel + 0.5, 0.0, 1.0 );
  edgeOn *= min( vec3( 1.0 ), vec3( 2.0 * uGroundEdge.x ) / edgePixel );
  diffuseColor.rgb *= mix( 1.0, uGroundEdge.y, max( edgeOn.x, max( edgeOn.y, edgeOn.z ) ) );
}`;

/** The anchors the patch needs of three's standard program, vertex then fragment. */
export const GROUND_EDGE_ANCHORS = {
  vertex: ['#include <common>', '#include <begin_vertex>'],
  fragment: ['#include <common>', '#include <map_fragment>'],
} as const;

/** The program with the edge read into it. Exported for the test that holds the anchors. */
export function patchGroundEdge(shader: { vertexShader: string; fragmentShader: string }): void {
  const [vCommon, vBegin] = GROUND_EDGE_ANCHORS.vertex;
  const [fCommon, fMap] = GROUND_EDGE_ANCHORS.fragment;
  shader.vertexShader = shader.vertexShader
    .replace(vCommon, `${vCommon}${VERTEX_HEAD}`)
    .replace(vBegin, `${vBegin}${VERTEX_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace(fCommon, `${fCommon}${FRAGMENT_HEAD}`)
    .replace(fMap, `${fMap}${FRAGMENT_BODY}`);
}

/**
 * Put a ground edge on one cladding material, every part of which carries
 * `GROUND_EDGE_ATTRIBUTE`, at `metresPerUnit` metres a unit of its file. A lamp
 * is left as it is. Chained onto whatever hook the material already carries and
 * keyed after it, as a navy's surface is.
 */
export function installGroundEdge(
  material: MeshStandardMaterial,
  edge: NavyEdge,
  metresPerUnit: number
): boolean {
  if (material.emissive.getHex() !== 0) return false;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uGroundEdge = { value: [edge.halfM, edge.lift, metresPerUnit] };
    patchGroundEdge(shader);
  };
  material.customProgramCacheKey = () => `${key}:ground-edge`;
  material.userData.groundEdge = true;
  material.needsUpdate = true;
  return true;
}
