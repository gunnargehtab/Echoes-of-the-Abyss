/**
 * The terrain mesh's first hit along a ray, found by walking only the grid
 * squares the ray crosses (#2156).
 *
 * three's `Mesh.raycast` has no bounds tree, so asked of the terrain it tests
 * every triangle: a 64-cell map at four vertices a cell is 131k of them, and
 * the free-water study's eight a cell four times that. The ear asks once a
 * snapshot (`EchoRenderer.earPosition`), and in #2156's container drive the
 * raycast was most of a 44–49 ms task off the frame. The ground is a regular grid in x and z
 * (`buildHeightGrid`, the index loop in `PerspectiveView.rebuildTerrain`), so
 * the triangles a ray can meet are the ones in the squares its shadow on the
 * grid crosses — a few hundred, not a hundred thousand.
 *
 * The answer is three's own, not an approximation of it: the vertices and the
 * winding are read from the mesh's live buffers, each triangle goes through the
 * same `Ray.intersectTriangle` with the same culling `Mesh.raycast` applies for
 * the material's side, and the distance is measured the same way. So a click
 * on a ridge face still lands on the ridge, and the ear still lands on the
 * ground the player is looking at, not on a placed mission's exterior (#1461).
 * The test holds the two equal over seeded rays, to a millionth of the distance.
 */

import { BackSide, DoubleSide, Matrix4, Vector3 } from 'three';
import type { BufferAttribute, Material, Mesh, Object3D, Ray } from 'three';

/** What a caller reads off a ground hit: the subset of three's `Intersection` it uses. */
export interface GroundHit {
  distance: number;
  point: Vector3;
  object: Object3D;
}

/** The grid's shape, as `HeightGrid` carries it. */
export interface GridShape {
  vertsX: number;
  vertsZ: number;
  stepM: number;
}

/** Counted work, for the test: triangles tested by the last walk. */
export interface GroundRayWork {
  triangles: number;
}

const IDENTITY = new Matrix4();
const A = new Vector3();
const B = new Vector3();
const C = new Vector3();
const HIT = new Vector3();

/**
 * The first front-facing triangle of `mesh` along `ray`, or undefined. `null`
 * when the mesh is not the grid this walk assumes — moved off the origin, or
 * its index not six to a square — so the caller can fall back to three's
 * whole-mesh test rather than answer wrongly.
 */
export function intersectGroundGrid(
  ray: Ray,
  mesh: Mesh,
  grid: GridShape,
  work?: GroundRayWork
): GroundHit | undefined | null {
  const nx = grid.vertsX - 1;
  const nz = grid.vertsZ - 1;
  const index = mesh.geometry.getIndex();
  const position = mesh.geometry.getAttribute('position') as BufferAttribute | undefined;
  if (
    nx < 1 ||
    nz < 1 ||
    index === null ||
    position === undefined ||
    index.count !== nx * nz * 6 ||
    position.count !== grid.vertsX * grid.vertsZ ||
    !mesh.matrixWorld.equals(IDENTITY)
  ) {
    return null;
  }
  if (work !== undefined) work.triangles = 0;

  const s = grid.stepM;
  const widthM = nx * s;
  const depthM = nz * s;
  const { origin: o, direction: d } = ray;

  // Clip the ray (t ≥ 0) to the grid's rectangle in x and z. Height plays no
  // part: a square is tested whatever the ray's height over it, which costs a
  // few triangle tests and keeps the walk exact.
  let t0 = 0;
  let t1 = Infinity;
  for (const [oa, da, size] of [
    [o.x, d.x, widthM],
    [o.z, d.z, depthM],
  ] as const) {
    if (da === 0) {
      if (oa < 0 || oa > size) return undefined;
      continue;
    }
    const ta = (0 - oa) / da;
    const tb = (size - oa) / da;
    t0 = Math.max(t0, Math.min(ta, tb));
    t1 = Math.min(t1, Math.max(ta, tb));
  }
  if (t0 > t1) return undefined;

  let ix = Math.min(nx - 1, Math.max(0, Math.floor((o.x + d.x * t0) / s)));
  let iz = Math.min(nz - 1, Math.max(0, Math.floor((o.z + d.z * t0) / s)));
  const stepX = d.x > 0 ? 1 : d.x < 0 ? -1 : 0;
  const stepZ = d.z > 0 ? 1 : d.z < 0 ? -1 : 0;
  // Ray parameter at the next grid line in each axis. The direction is not
  // assumed normalised: t only orders the squares, and the distance a hit
  // reports is measured from the origin, as three measures it.
  let nextX = stepX > 0 ? ((ix + 1) * s - o.x) / d.x : stepX < 0 ? (ix * s - o.x) / d.x : Infinity;
  let nextZ = stepZ > 0 ? ((iz + 1) * s - o.z) / d.z : stepZ < 0 ? (iz * s - o.z) / d.z : Infinity;
  const deltaX = stepX !== 0 ? s / Math.abs(d.x) : Infinity;
  const deltaZ = stepZ !== 0 ? s / Math.abs(d.z) : Infinity;

  const material = mesh.material as Material;
  const side = material.side;
  const cull = side !== DoubleSide;
  const indices = index.array;
  let best: GroundHit | undefined;
  let bestT = Infinity;
  const length = Math.hypot(d.x, d.y, d.z);

  // Every square the ray's shadow crosses is at most nx + nz + 1 of them; the
  // bound only guards against a walk that float error would keep alive.
  for (let guard = nx + nz + 2; guard > 0; guard--) {
    const k = (iz * nx + ix) * 6;
    for (let tri = k; tri < k + 6; tri += 3) {
      A.fromBufferAttribute(position, indices[tri]!);
      B.fromBufferAttribute(position, indices[tri + 1]!);
      C.fromBufferAttribute(position, indices[tri + 2]!);
      if (work !== undefined) work.triangles++;
      // `Mesh.raycast`'s order: a back-side material is tested wound the other way.
      const hit =
        side === BackSide
          ? ray.intersectTriangle(C, B, A, cull, HIT)
          : ray.intersectTriangle(A, B, C, cull, HIT);
      if (hit === null) continue;
      const distance = o.distanceTo(hit);
      if (distance < (best?.distance ?? Infinity)) {
        best = { distance, point: hit.clone(), object: mesh };
        bestT = distance / length;
      }
    }
    const exit = Math.min(nextX, nextZ);
    // A hit inside this square lies before its exit; one found in an earlier
    // square can only be beaten by a hit before it, so the walk stops once
    // the squares start past it.
    if (best !== undefined && bestT <= exit) break;
    // A plumb ray's shadow is one square, and it never steps out of it.
    if (exit > t1 || (stepX === 0 && stepZ === 0)) break;
    if (nextX < nextZ) {
      ix += stepX;
      nextX += deltaX;
    } else {
      iz += stepZ;
      nextZ += deltaZ;
    }
    if (ix < 0 || ix >= nx || iz < 0 || iz >= nz) break;
  }
  return best;
}
