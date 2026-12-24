/**
 * The edge a navy's cladding wears along its own creases, at the High graphics
 * quality (#2255; docs/art-direction.md, "A navy's surface").
 *
 * A blade is known by its edge, and a matte plate has none: each facet is one
 * flat tone and the next one starts. So every convex crease of a part carries a
 * thin line of the part's own ink, raised, a hand's breadth either side. It is
 * no lamp and no colour. The line multiplies the ink the recolour gave the
 * material, so its hue stays the faction's (gate 4), and it takes the light the
 * plate takes, so it goes dark where the plate does (gate 3).
 *
 * That edge is **ground**, whole and straight, and is the Knights'. The
 * Consortium's is **worn** (#2296): the finish has rubbed off along the corner and
 * what shows is the metal under it. So it comes and goes along a crease and in
 * from it, by a noise fixed on the hull, it is grey and not the ink's, and a
 * fitting wears none, where a line round every patch would be an outline.
 *
 * Where a crease runs is geometry, found once a template from the part's own
 * triangles (`groundEdges`). Each corner of a triangle carries its distance to
 * up to four creases of the facet the triangle is part of, and a distance to a
 * straight line interpolates exactly across a flat triangle. So a fragment knows
 * how far it stands from the nearest edge with no texture, no second pass and no
 * line drawn: the cost is one attribute and a few sums.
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

/** The vertex attribute: a corner's distance to four of its facet's creases, in the file's units. */
export const GROUND_EDGE_ATTRIBUTE = 'groundEdge';

/** Creases a triangle carries: a quad's four sides, and one vec4. */
const SLOTS = 4;

/** A distance no line reaches, for a slot with no crease: on all three corners, so across the face. */
const OUT_OF_REACH = 1e3;

/** Corners in one grain are one corner. This many grains a unit is half a millimetre on a hull. */
const WELD = 2000;

/** A triangle with less than this area has no plane to fold about: a lathe's point draws them. */
const NO_AREA = 1e-9;

/** Faces that share a side and turn by less than this are one facet: a plate's quad is two. */
const COPLANAR = Math.cos(Math.PI / 180);

/**
 * A wall narrower than this between a fold outward and a fold inward is a step
 * and no edge, in metres. A plate steps in 5 cm under the strip laid along its
 * rim (tools/hull-models/factions/hadron.mjs `rebate`), and where the strip is
 * thinner than the plate the step shows.
 */
const STEP_M = 0.06;

type Vec = readonly [number, number, number];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const size = Math.hypot(...a);
  return [a[0] / size, a[1] / size, a[2] / size];
};

interface Face {
  readonly corners: readonly [Vec, Vec, Vec];
  readonly normal: Vec;
  /** Each side by its two corners, the one opposite corner `k` at `k`; empty for a side of no length. */
  readonly sides: readonly [string, string, string];
}

/** One crease of a facet: a stretch of straight line, and the way into the facet from it. */
interface Crease {
  readonly from: Vec;
  readonly along: Vec;
  readonly length: number;
  readonly into: Vec;
}

/**
 * A part's geometry with `GROUND_EDGE_ATTRIBUTE` on it, unshared: the same
 * vertex stands at one distance in one triangle and at another in the next, so
 * the part comes back as a flat list of triangles.
 *
 * A side is ground where the face over it turns away by more than `rule.deg`
 * and folds outward. An inward fold is a join, a wing's root in its body, and
 * takes no edge, and nor does a step (`STEP_M`). A side no other face of the
 * part shares is the rim of an open shell, and is ground. The part's other parts
 * are not asked: an edge buried in its neighbour is hidden by it.
 *
 * A triangle carries its whole facet's creases and not its own sides' alone. A
 * plate's quad is two triangles, and a line along the side of the one runs on
 * into the corner of the other: read by its own sides, each half cut the line
 * short at the seam, and a long thin rim lost a quarter of it.
 */
export function groundEdges(geometry: BufferGeometry, rule: NavyEdge): BufferGeometry {
  const soup = geometry.index === null ? geometry : geometry.toNonIndexed();
  if (rule.worn !== undefined && isFitting(soup, rule.worn.leastM)) {
    const none = new Float32Array(soup.getAttribute('position').count * SLOTS).fill(OUT_OF_REACH);
    soup.setAttribute(GROUND_EDGE_ATTRIBUTE, new BufferAttribute(none, SLOTS));
    return soup;
  }
  const faces = facesOf(soup);
  const { facetOf, creasesOf } = facetCreases(faces, Math.cos((rule.deg * Math.PI) / 180));

  const out = new Float32Array(faces.length * 3 * SLOTS).fill(OUT_OF_REACH);
  faces.forEach((face, f) => {
    if (face === null) return;
    creasesOf(facetOf(f))
      .map((crease) => reach(face, crease, rule.halfM))
      .filter((one) => one !== null)
      .sort((a, b) => b.area - a.area)
      .slice(0, SLOTS)
      .forEach(({ distances }, slot) =>
        distances.forEach((d, corner) => {
          out[(f * 3 + corner) * SLOTS + slot] = d;
        })
      );
  });
  soup.setAttribute(GROUND_EDGE_ATTRIBUTE, new BufferAttribute(out, SLOTS));
  return soup;
}

/** Whether a part is under `leastM` metres on its longest side, or on the next. */
function isFitting(geometry: BufferGeometry, [long, across]: readonly [number, number]): boolean {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const spans = [max.x - min.x, max.y - min.y, max.z - min.z].sort((a, b) => b - a);
  return spans[0]! < long || spans[1]! < across;
}

/** A flat list of triangles as faces, null for one of no area. */
function facesOf(soup: BufferGeometry): (Face | null)[] {
  const { array, count } = soup.getAttribute('position');
  const at = (corner: number): Vec => [
    array[corner * 3]!,
    array[corner * 3 + 1]!,
    array[corner * 3 + 2]!,
  ];
  const key = (p: Vec): string => p.map((v) => Math.round(v * WELD)).join(',');
  return Array.from({ length: Math.floor(count / 3) }, (_, f) => {
    const corners = [at(f * 3), at(f * 3 + 1), at(f * 3 + 2)] as const;
    const n = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
    if (Math.hypot(...n) < NO_AREA) return null;
    const [a, b, c] = corners.map(key) as [string, string, string];
    const side = (p: string, q: string): string =>
      p === q ? '' : p < q ? `${p}|${q}` : `${q}|${p}`;
    return { corners, normal: unit(n), sides: [side(b, c), side(c, a), side(a, b)] as const };
  });
}

/** Which facet each face is part of, and each facet's creases. */
function facetCreases(
  faces: readonly (Face | null)[],
  alike: number
): { facetOf: (f: number) => number; creasesOf: (facet: number) => readonly Crease[] } {
  const met = new Map<string, number[]>();
  faces.forEach((face, f) =>
    face?.sides.forEach((side) => {
      if (side === '') return;
      const there = met.get(side);
      if (there === undefined) met.set(side, [f]);
      else there.push(f);
    })
  );
  const normal = (f: number): Vec => faces[f]!.normal;

  const parent = faces.map((_, f) => f);
  const facetOf = (f: number): number => {
    let top = f;
    while (parent[top] !== top) top = parent[top]!;
    return top;
  };
  for (const there of met.values())
    for (const f of there)
      for (const g of there)
        if (dot(normal(f), normal(g)) > COPLANAR) parent[facetOf(g)] = facetOf(f);
  const members = new Map<number, number[]>();
  faces.forEach((face, f) => {
    if (face === null) return;
    const facet = facetOf(f);
    members.set(facet, [...(members.get(facet) ?? []), f]);
  });

  /** Which way the part turns from face `f` to face `g` over a corner they share: out, in or neither. */
  const fold = (f: number, g: number, over: Vec): 'out' | 'in' | null => {
    if (dot(normal(f), normal(g)) > alike) return null;
    const [a, b, c] = faces[g]!.corners;
    const middle: Vec = [0, 1, 2].map((k) => (a[k]! + b[k]! + c[k]!) / 3) as never;
    return dot(sub(middle, over), normal(f)) < 0 ? 'out' : 'in';
  };
  const each = (facet: number, visit: (f: number, k: number, mates: number[]) => void): void => {
    for (const f of members.get(facet)!)
      faces[f]!.sides.forEach((side, k) => {
        if (side !== '')
          visit(
            f,
            k,
            met.get(side)!.filter((g) => g !== f)
          );
      });
  };
  const crease = (f: number, k: number): Crease => {
    const { corners } = faces[f]!;
    const [from, to] = [corners[(k + 1) % 3]!, corners[(k + 2) % 3]!];
    const along = unit(sub(to, from));
    // Corners run anticlockwise about the normal, so the face lies to the left of each side.
    const into = cross(normal(f), along);
    return { from, along, length: Math.hypot(...sub(to, from)), into };
  };
  /** Whether a facet is the wall of a step about one of its sides: narrow, and folding in beyond. */
  const step = (facet: number, from: Vec, along: Vec): boolean => {
    let widest = 0;
    let inward = false;
    each(facet, (f, k, mates) => {
      const corner = faces[f]!.corners[k]!;
      widest = Math.max(widest, Math.hypot(...cross(sub(corner, from), along)));
      const over = faces[f]!.corners[(k + 1) % 3]!;
      inward ||= mates.some((g) => fold(f, g, over) === 'in');
    });
    return inward && widest < STEP_M;
  };

  const found = new Map<number, Crease[]>();
  const creasesOf = (facet: number): readonly Crease[] => {
    const known = found.get(facet);
    if (known !== undefined) return known;
    const creases: Crease[] = [];
    each(facet, (f, k, mates) => {
      const line = crease(f, k);
      const over = mates.filter((g) => fold(f, g, line.from) === 'out');
      if (mates.length > 0 && over.length === 0) return;
      const steps = [f, ...over].some((one) => step(facetOf(one), line.from, line.along));
      if (!steps) creases.push(line);
    });
    found.set(facet, creases);
    return creases;
  };
  return { facetOf, creasesOf };
}

/**
 * How a crease of its facet reaches a face: the three corners' distances to it,
 * and how much of the face lies within `halfM`. Null where none does.
 *
 * What a fragment reads is the distance to the whole line, and a crease is a
 * stretch of one. So a face the line only runs on through, past the crease's
 * end or behind it, as round a well in a deck, is not reached.
 */
function reach(
  { corners }: Face,
  { from, along, length, into }: Crease,
  halfM: number
): { distances: readonly number[]; area: number } | null {
  const distances = corners.map((corner) => dot(sub(corner, from), into));
  if (Math.min(...distances) < -1e-3 || Math.min(...distances) >= halfM) return null;
  // The face cut off at `halfM`: along the crease, off it, one corner after another.
  const near: [number, number][] = [];
  corners.forEach((corner, i) => {
    const next = (i + 1) % 3;
    const [d, e] = [distances[i]!, distances[next]!];
    const [s, t] = [dot(sub(corner, from), along), dot(sub(corners[next]!, from), along)];
    if (d <= halfM) near.push([s, d]);
    if (d <= halfM !== e <= halfM) near.push([s + ((t - s) * (halfM - d)) / (e - d), halfM]);
  });
  let area = 0;
  let middle = 0;
  near.forEach(([s, d], i) => {
    const [t, e] = near[(i + 1) % near.length]!;
    area += (s * e - t * d) / 2;
    middle += ((s + t) * (s * e - t * d)) / 6;
  });
  if (Math.abs(area) < NO_AREA) return null;
  middle /= area;
  if (middle < -halfM || middle > length + halfM) return null;
  return { distances: distances.map((d) => Math.max(0, d)), area: Math.abs(area) };
}

const VERTEX_HEAD = `
attribute vec4 ${GROUND_EDGE_ATTRIBUTE};
uniform vec3 uGroundEdge;
varying vec4 vGroundEdge;`;

const VERTEX_BODY = `
vGroundEdge = ${GROUND_EDGE_ATTRIBUTE} * uGroundEdge.z;`;

const FRAGMENT_HEAD = `
uniform vec3 uGroundEdge;
varying vec4 vGroundEdge;`;

// Where a worn edge stands on the model, in metres, for the noise that breaks it.
const WORN_VERTEX_HEAD = `
varying vec3 vGroundAt;`;

const WORN_VERTEX_BODY = `
vGroundAt = position * uGroundEdge.z;`;

const WORN_FRAGMENT_HEAD = `
uniform float uGroundWorn;
varying vec3 vGroundAt;
float edgeHash( vec3 p ) {
  p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
  p += dot( p, p.yxz + 33.33 );
  return fract( ( p.x + p.y ) * p.z );
}
float edgeNoise( vec3 p ) {
  vec3 i = floor( p );
  vec3 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  vec2 o = vec2( 0.0, 1.0 );
  vec4 low = vec4( edgeHash( i ), edgeHash( i + o.yxx ), edgeHash( i + o.xyx ), edgeHash( i + o.yyx ) );
  vec4 high = vec4( edgeHash( i + o.xxy ), edgeHash( i + o.yxy ), edgeHash( i + o.xyy ), edgeHash( i + o.yyy ) );
  vec4 deep = mix( low, high, f.z );
  vec2 up = mix( deep.xy, deep.zw, f.y );
  return mix( up.x, up.y, f.x );
}`;

// uGroundEdge: the line's half-width in metres, its lift, and metres a unit of
// the file. Straight after the material's own colour, so the light, the relief
// and the water read the edge as they read the plate.
const FRAGMENT_BODY = `
{
  vec4 edgePixel = max( fwidth( vGroundEdge ), vec4( 1e-4 ) );
  vec4 edgeOn = clamp( ( vec4( uGroundEdge.x ) - vGroundEdge ) / edgePixel + 0.5, 0.0, 1.0 );
  edgeOn *= min( vec4( 1.0 ), vec4( 2.0 * uGroundEdge.x ) / edgePixel );
  edgeOn.xy = max( edgeOn.xy, edgeOn.zw );
  diffuseColor.rgb *= mix( 1.0, uGroundEdge.y, max( edgeOn.x, edgeOn.y ) );
}`;

// The same line with its reach drawn in by the noise, to nothing where the finish holds, and what
// is under the finish in place of a lift: uGroundEdge.y is its luminance and uGroundWorn how far
// to it the edge has gone.
const WORN_FRAGMENT_BODY = `
{
  vec4 edgePixel = max( fwidth( vGroundEdge ), vec4( 1e-4 ) );
  float edgeRub = 0.6 * edgeNoise( vGroundAt / 0.9 ) + 0.4 * edgeNoise( vGroundAt / 0.3 );
  float edgeReach = uGroundEdge.x * smoothstep( 0.46, 0.8, edgeRub );
  vec4 edgeOn = clamp( ( vec4( edgeReach ) - vGroundEdge ) / edgePixel + 0.5, 0.0, 1.0 );
  edgeOn *= min( vec4( 1.0 ), vec4( uGroundEdge.x ) / edgePixel );
  edgeOn.xy = max( edgeOn.xy, edgeOn.zw );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( uGroundEdge.y ), max( edgeOn.x, edgeOn.y ) * uGroundWorn );
}`;

/** The anchors the patch needs of three's standard program, vertex then fragment. */
export const GROUND_EDGE_ANCHORS = {
  vertex: ['#include <common>', '#include <begin_vertex>'],
  fragment: ['#include <common>', '#include <map_fragment>'],
} as const;

/** The program with the edge read into it, ground or worn. Exported for the test that holds the anchors. */
export function patchGroundEdge(
  shader: { vertexShader: string; fragmentShader: string },
  worn = false
): void {
  const [vCommon, vBegin] = GROUND_EDGE_ANCHORS.vertex;
  const [fCommon, fMap] = GROUND_EDGE_ANCHORS.fragment;
  const only = (text: string): string => (worn ? text : '');
  shader.vertexShader = shader.vertexShader
    .replace(vCommon, `${vCommon}${VERTEX_HEAD}${only(WORN_VERTEX_HEAD)}`)
    .replace(vBegin, `${vBegin}${VERTEX_BODY}${only(WORN_VERTEX_BODY)}`);
  shader.fragmentShader = shader.fragmentShader
    .replace(fCommon, `${fCommon}${FRAGMENT_HEAD}${only(WORN_FRAGMENT_HEAD)}`)
    .replace(fMap, `${fMap}${worn ? WORN_FRAGMENT_BODY : FRAGMENT_BODY}`);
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
  const { halfM, lift = 1, worn } = edge;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uGroundEdge = { value: [halfM, worn?.bare ?? lift, metresPerUnit] };
    if (worn !== undefined) shader.uniforms.uGroundWorn = { value: worn.share };
    patchGroundEdge(shader, worn !== undefined);
  };
  material.customProgramCacheKey = () => `${key}:${worn === undefined ? 'ground' : 'worn'}-edge`;
  material.userData.groundEdge = true;
  material.needsUpdate = true;
  return true;
}
