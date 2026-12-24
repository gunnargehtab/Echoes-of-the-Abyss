/**
 * A UV layout in metres and the trim sheet it reads, for a model script
 * (#1005): every part's UV0 laid over its navy's plate, and the one grey
 * image that plate is drawn on.
 *
 *   const sheet = drawTrimSheet(navy.TRIM);           // the navy's image
 *   const laid = layoutTrim(root, sheet, navy.TRIM);  // UV0, before the export
 *
 * Until this, UV0 on a part said only that it merges (kit.mjs `uvAlike`):
 * a three constructor carried its own 0..1 parameterisation, an extruded
 * plate its outline's metres, a sweep zeros, and nothing sampled any of
 * them. A trim sheet needs a layout, and the layout is the kit's, written
 * at export the way occlusion.mjs writes `uv1`, so a script opts in with one
 * argument (kit.mjs `exportGlb`'s `trim`) and `check.mjs` rebuilds and
 * compares the layout on every machine.
 *
 * **The sheet is the navy's, and travels apart from the file.** One image
 * serves every model of a navy, so a GLB carries none: it carries the
 * layout on UV0 and, on each solid unlit material, `extras.trim` naming the
 * sheet it is laid out for (three's `userData`, which GLTFExporter writes
 * and GLTFLoader reads back). sheets.mjs draws every navy's sheet once into
 * packages/frontend/src/assets/trim/<name>.png, check.mjs holds that file
 * to the draw, and the conn view attaches it to the tagged materials at
 * load (rosterModels.ts, trimSheets.ts), as the chart's bake does for its
 * albedo pass (hull-intake bake.mjs `--trim`). Embedding it instead cost
 * 31 KB a model that gzip cannot shrink and a re-export of every model on
 * the sheet whenever a number in it moved.
 *
 * **The sheet is luminance only.** It multiplies the material's colour, and
 * the colour is the faction's ink, recoloured from the active palette at
 * load (rosterModels.ts, docs/graphics-standards.md gate 4), so the hue on
 * screen is still the palette's and the sheet says only where a plate ends.
 * It is written in linear light and encoded sRGB, as a base colour is read,
 * and held bright: its mean is reported, and the Consortium's reads
 * about 0.86 of white, so the register rosterModels.ts puts a navy on
 * (`CLADDING_CEILING`) moves by a seventh. Emissive is untouched, since
 * a base-colour map never reaches `emissive` (gate 3), and a lamp material
 * is not tagged at all: the layout lays every part, and the tag goes to the
 * solid, unlit materials (glb.mjs `occludes`). Sorrowgate's triplanar
 * surface (tutorialLook.ts) multiplies `diffuseColor` after three's
 * `map_fragment`, so on a Commune hull in the tutorial both apply, the
 * sheet under the laminate.
 *
 * **The layout is in metres, per part, per face, in the part's own frame.**
 * Each triangle is projected on the plane its face normal is most along, in
 * the world turned by the part's rotation off the nearest signed axis
 * permutation (`frameOf`, #1107, #1124): a part square to the axes, or a
 * quarter or half turn off them, is laid in the world frame as it always
 * was, and a box yawed 29° — the Sentinel Turret's — is laid as it would be
 * square, where the world plane ran its seams across its own edges. That
 * frame has the part's longer in-plane extent as the `along` axis — `u`
 * runs along it at one wrap of the sheet per `wrapM` metres from the
 * part's own edge, so a plate begins where the part does and a port part
 * lays out as its starboard twin — and the shorter as `cross`, spread over
 * one of the sheet's four bands. A band holds 1, 2, 4 or 8 strakes across its height,
 * and the face takes the band whose strakes come nearest `strakeM` over its
 * cross extent: a 60 m deck gets eight strakes of 7.5 m, a 14 m flank two
 * of 7, a rivet one. A round part — a three cylinder, lathe, sphere, torus
 * or capsule, read by its geometry's type, with more than `PRISM` facets
 * round its axis — is unrolled instead: the axis
 * is the local axis its vertices stay most evenly round, `u` is the arc at
 * whole plates round the mean girth, so the unroll's seam falls on a plate
 * seam along the even strakes and mid-plate along the staggered ones, and
 * `v` runs the length; its caps are projected flat. Four facets or fewer is
 * not a curve but plate cut and welded (factions/bathyarch.mjs
 * `squareWedge`), and is laid flat as the box it is (#1124): the unroll set
 * `u` by angle at each corner, so on a facet that tapers its two triangles
 * took two maps and a joint falling mid-facet zig-zagged at the diagonal —
 * 95 texels of the sheet on the Harvester's bow apron, which kept the one
 * Consortium model off its sheet — where a plane projected is one map and
 * the joint runs straight. The rule reads the count alone (`facetsOf`) and
 * not the taper, so a straight cable and a wedge of one section lay by one
 * rule and a taper added to a part does not move it between the two; a
 * tapering facet of more than four still kinks (#1447). Nothing moves: a
 * vertex whose corners want two UVs is split, as occlusion.mjs splits a
 * chart's edge, so an indexed box gains vertices and no triangle.
 *
 * **The sheet is drawn, not painted.** `drawTrimSheet` rasterises the bands
 * from the navy's numbers: `PLATES` plates a wrap, half a plate of stagger
 * on alternate strakes, a seam at `seam` of the plate's light with
 * weathering beside it — in texels of a 512² sheet, or in metres as a lap
 * with a lit lip (#1107; `drawTrimSheet` says why) — each plate at its own
 * tone from an integer hash, ramped along its length, under grime and a
 * grain. Every number is the navy's (factions/bathyarch.mjs `TRIM` is the
 * first, and its `name` is the sheet's file and tag), so the image is
 * reproduced wherever the script runs and compared texel by texel. The
 * Directorate's `tergite` pattern keeps the bands but curves their
 * transverse seams, without the stagger or longitudinal grid: shadow under
 * an overlap and growth along its curve. The Order's `facet` pattern (#1109)
 * keeps the bands and drops the stagger: an aligned grid of panels, each
 * joint a hairline with a lit chamfer on both sides, and the panel tones
 * mirrored about each band's middle, so a flat face laid port and
 * starboard reads the same from either beam once the table's `mirror` has
 * `u` along the beam measured from the centreline out (`layoutMesh`). A
 * round part mirrors at its corners too (#1375): a port part unrolls as
 * its starboard twin turned over, from the inboard line, and a part on
 * the keel from its crown, half a plate on. Between the corners it does
 * not quite: a joint that falls mid-facet where the facet tapers follows
 * the triangle diagonal and kinks — under a pixel at the conn view's
 * 3 px/m on 97 of 100 such facets, 6.75 px at most on the Bastion's dome
 * skirt — and the mirror of that diagonal is the other one. #1124 took a
 * four-facet part out of the unroll (`PRISM`); on the many-facet tapers the
 * kink is measured and left (#1447): one map per facet would step every
 * joint at every facet edge, and a facet cut into rings spends triangles
 * under gate 6. What #1447 did move is the unroll's seam: a facet's
 * triangles close the same way round the cut (`facetMids`), so the plate
 * between the two ways round falls on a facet edge and not down a
 * diagonal, on every laid model. Nothing on it
 * weathers, and `untagged` keeps the sheet off a cladding that is not
 * panelling (`layoutTrim`). The Commune's `grown` pattern (#1110, drawn
 * again for #2280) keeps the bands and drops the plate altogether: a grown
 * composite has no butt, lap or rivet, so it draws growth in zones along each
 * strake, each palest at its lip and falling away behind it to a dark groove,
 * the way a bracket fungus lays its year down. The layout runs `v` along a
 * round part's axis and across a flat part's shorter extent, so a zone is a
 * girdle round a pod or a stem, and a dome is banded fore and aft like the hull
 * beside it (`levelLine`). Nothing on it is a joint, so a plate of the sheet is
 * the period of what varies along `u` — the wander and the mottle, a whole
 * number of cells each a plate — which is what closes a round part's unroll at
 * any whole number of plates, one included, and the wrap is two of them.
 *
 * **A leaf brings its own layout.** A fin's veins run from its root to its tip
 * and out to its margin, which no strake does, so a navy whose table has a
 * `leaf` gives the upper half of its sheet to two leaves, and a script lays a
 * fin's face on one of them corner by corner (`leafUv`) and hands it in with
 * `keepLayout`. `layoutTrim` tags such a part and leaves its UV0 alone. One
 * image still serves the navy, and one material wears both halves.
 */
import * as THREE from 'three';
import { occludes } from './glb.mjs';
import { encodeGray } from './png.mjs';
import { hash as scatter } from './surface.mjs';

/** The sheet's channel: glTF TEXCOORD_0, three's `uv`. */
export const TEXCOORD = 0;

/** Where sheets.mjs writes a navy's sheet, relative to the repository root. */
export const SHEET_DIR = 'packages/frontend/src/assets/trim';

/** Plates a wrap of the sheet: two, so a half-plate stagger tiles. */
export const PLATES = 2;

/**
 * The bands, in order up the sheet: strakes across, and the share of the
 * height each takes. Eight strakes want more texels than one, so the bands
 * grow with their rows.
 */
const BANDS = [
  { rows: 1, share: 1 / 8 },
  { rows: 2, share: 1 / 8 },
  { rows: 4, share: 1 / 4 },
  { rows: 8, share: 1 / 2 },
];

/**
 * How far along a round part's skin a height on its axis stands, metres from its
 * low end: the length of the least hull over the part's profile, `h` its corners'
 * heights and `r` their distances off the axis. A cylinder's skin is as long as it
 * is tall and a nose's is longer, so what a sheet draws every few metres up it is
 * as wide where the skin turns over to the tip as where it runs straight. The hull
 * and not the profile, since a hollow part has two walls at one height. Of corners at
 * one height the farthest out is kept, whichever of them the last bit of a double puts
 * first.
 */
function skinRun(h, r) {
  const order = [...h.keys()].sort((a, b) => h[a] - h[b] || r[b] - r[a]);
  const hull = [];
  for (const k of order) {
    const at = [h[k], r[k]];
    if (hull.length && at[0] - hull.at(-1)[0] < 1e-6) {
      if (at[1] <= hull.at(-1)[1]) continue;
      hull.pop();
    }
    while (hull.length > 1) {
      const [[x0, y0], [x1, y1]] = hull.slice(-2);
      if ((x1 - x0) * (at[1] - y0) - (y1 - y0) * (at[0] - x0) < 0) break;
      hull.pop();
    }
    hull.push(at);
  }
  const run = [0];
  for (let i = 1; i < hull.length; i++)
    run.push(run[i - 1] + Math.hypot(hull[i][0] - hull[i - 1][0], hull[i][1] - hull[i - 1][1]));
  return {
    length: run.at(-1),
    at: (x) => {
      let i = 1;
      while (i < hull.length - 1 && hull[i][0] < x) i++;
      if (hull.length < 2) return 0;
      const t = (x - hull[i - 1][0]) / (hull[i][0] - hull[i - 1][0]);
      return run[i - 1] + Math.min(1, Math.max(0, t)) * (run[i] - run[i - 1]);
    },
  };
}

/** Three's round constructors, by `geometry.type`; everything else is projected flat. */
const ROUND = new Set([
  'CylinderGeometry',
  'ConeGeometry',
  'LatheGeometry',
  'SphereGeometry',
  'TorusGeometry',
  'CapsuleGeometry',
]);

/** A side triangle of a round part is one whose face is this far off its axis. */
const SIDE = 0.7;

/**
 * The most facets round its axis a round geometry can have and still be
 * laid flat as plates (#1124): a square section is four planes, and three's
 * four-facet cylinder is a box stood on its corner.
 */
const PRISM = 4;

/**
 * Two face-normal components closer than this are a tie when the flat path
 * picks the plane to project a prism's facet on: a facet at exactly 45°
 * reads its dominant axis off rounding otherwise (`layoutMesh`).
 */
const TIE = 1e-6;

/**
 * The facets round a round geometry's axis, read from the `parameters` its
 * constructor kept (`clone` carries them; the exporter never writes them),
 * or null where the type has none to read. The count is the one the unroll
 * turns through: a torus's `tubularSegments` round the ring, not the tube's,
 * since `roundAxis` finds the ring's axis; a sphere's meridians; a capsule's
 * `radialSegments`, by its `capSegments` (kit.mjs's capsule is a plain
 * BufferGeometry, not a `ROUND` type, and is laid flat already).
 */
function facetsOf(g) {
  const p = g.parameters;
  if (!p) return null;
  if (p.capSegments !== undefined) return p.radialSegments;
  switch (g.type) {
    case 'CylinderGeometry':
    case 'ConeGeometry':
      return p.radialSegments;
    case 'SphereGeometry':
      return p.widthSegments;
    case 'LatheGeometry':
      return p.segments;
    case 'TorusGeometry':
      return p.tubularSegments;
    default:
      return null;
  }
}

/** Whether a part is unrolled and not laid flat: a round type of more than `PRISM` facets. */
export const unrolls = (g) => ROUND.has(g.type) && (facetsOf(g) ?? Infinity) > PRISM;

/** [0, 1) from integers, the same on every machine. */
export function hash(...ints) {
  let h = 2166136261;
  for (const n of ints) {
    h ^= (n + 0x9e3779b9) | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  return (h >>> 0) / 4294967296;
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

/** The share of a sheet's height its bands keep where its upper part is leaves: a leaf's `v` is over it. */
export const UNDER_LEAVES = 1 / 2;
/** Leaves on a sheet that has them, one over the other: two, so a pair need not wear one. */
export const LEAVES = 2;

/**
 * The bands laid over a sheet: `{ rows, v0, v1 }` each, v up the image, over
 * the whole of it or, on a sheet with leaves, its lower half.
 */
export function bandsOf(leaves = false) {
  const height = leaves ? UNDER_LEAVES : 1;
  let v = 0;
  return BANDS.map((b) => {
    const band = { rows: b.rows, v0: v, v1: v + b.share * height };
    v = band.v1;
    return band;
  });
}

/**
 * A place on leaf `which` of a sheet, as UV0: `s` its run, 0 at the root and 1
 * at the tip, and `t` across it, -1 to 1 from margin to margin with the midrib
 * at 0.
 */
export function leafUv(which, s, t) {
  const tall = (1 - UNDER_LEAVES) / LEAVES;
  return [s, UNDER_LEAVES + tall * (which + (t + 1) / 2)];
}

/** Geometries that carry a layout of their own, which `layoutTrim` leaves alone. */
const placed = new WeakSet();

/** Mark a geometry's `uv` as laid out by the script: a leaf's face, by `leafUv`. */
export function keepLayout(geometry) {
  placed.add(geometry);
  return geometry;
}

/** Orbs whose zones follow one another athwart the keel on the grown sheet (`levelLine`). */
const athwart = new WeakSet();

/** Band an orb athwart, port to starboard, where the grown sheet's rule is fore and aft. */
export function bandAthwart(geometry) {
  athwart.add(geometry);
  return geometry;
}

/**
 * A leaf's rim: a whole part laid out on one point of a leaf's own margin, so
 * whatever tells a leaf by its layout tells its rim by it too (the client leaves
 * both level, packages/frontend/src/game/navySurface.ts).
 */
export function leafRim(geometry) {
  const uv = geometry.getAttribute('uv');
  const [u, v] = leafUv(0, 0, 1);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  return keepLayout(geometry);
}

/**
 * What `layoutTrim` reads of a sheet — its bands and its wrap — without
 * drawing the pixels, which at sixteen samples a texel take a second and a
 * half that an export never looks at.
 */
export function sheetLayout({ plateM = 12, leaf = null } = {}) {
  return { bands: bandsOf(leaf !== null), wrapM: PLATES * plateM, leaves: leaf !== null };
}

/**
 * Smooth noise in [0, 1) on a lattice that wraps every `cells` cells in u
 * — a wrap for the plate pattern's grime, so it tiles the sheet as the
 * plates do, and a plate for the grown pattern's fields, so a one-plate
 * unroll closes; `seed` picks the field.
 */
function valueNoise(xm, ym, cellM, cells, seed) {
  return between(xm / cellM, ym / cellM, (i, j) => hash(seed, ((i % cells) + cells) % cells, j));
}

/** The value at a place on a lattice, eased between its cell's four corners, `at(i, j)` a corner's. */
function between(gx, gy, at) {
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const sx = smoothstep(0, 1, gx - ix);
  const sy = smoothstep(0, 1, gy - iy);
  const lo = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
  const hi = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
  return lo + (hi - lo) * sy;
}

/**
 * Where a band's zones end, foot to head, in metres of its strakes: each
 * between 0.62 and 1.47 of `zoneM` on from the last by an integer hash, and
 * the last on the band's own head. A jig spaces its rings evenly; a grown
 * thing does not.
 */
function zoneStations(rows, strakeM, zoneM) {
  const total = rows * strakeM;
  const out = [0];
  for (let i = 0, at = 0; at < total - 0.6 * zoneM; i++) {
    at += zoneM * (0.62 + 0.85 * hash(rows, i, 41));
    out.push(at);
  }
  out[out.length - 1] = total;
  return out;
}

/** A soft ridge: 1 on its line, 0 from `half` off it. */
const ridge = (d, half) => (d >= half ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / half));

/**
 * One leaf's light at `s` of its run, 0 at the root, and `t` across it, -1 to
 * 1 (`leafUv`). `runM` by `acrossM` is the leaf a metre is read on. A midrib
 * runs root to tip and `laterals[which]` veins a side leave it, swept toward
 * the tip and a half step apart between the sides, since a leaf alternates.
 * Between two of them the ground climbs to the vein ahead of it, a net of
 * veinlets crosses it, and the root lies in the shade of what it grew from.
 *
 * Its fields are drawn on surface.mjs's hash. This file's walks its integers
 * in order, and the smooth ground of a leaf shows the comb that leaves.
 */
function leafShade(s, t, which, table) {
  const { runM, acrossM, laterals, ground, climb, climbPow, shade, vein, net, mottle } = table;
  const a = Math.abs(t);
  const side = t < 0 ? 0 : 1;
  const seed = 50 * which + 7 * side;
  const field = (x, y, off) => between(x, y, (i, j) => scatter(seed + off, i + 64, j + 64));
  const count = laterals[which];
  // How far along the run a lateral left the midrib, the wander a hand's breadth.
  const left = s - 0.19 * a - 0.07 * a * a + 0.036 * (field(s * 7, t * 3 + 9, 1) - 0.5);
  const at = left * count + side / 2;
  const cell = Math.floor(at);
  const f = at - cell;
  const strong = 0.55 + 0.45 * scatter(seed, cell + 40, 3);
  let L = ground + climb * strong * f ** climbPow * (1 - 0.32 * a);
  L *= 1 - shade * (1 - smoothstep(0.02, 0.32, s));
  // Each vein thins as it goes out, the midrib as it nears the tip.
  const off = (Math.min(f, 1 - f) / count) * runM;
  const lateral = ridge(off, vein * (1 - 0.45 * a)) * (1 - 0.35 * a);
  const wave = (a * 6 + 0.9 * field(s * 26, a * 4, 5)) % 1;
  L += net * ridge(0.9 * (1 - 2 * Math.abs(wave - 0.5)), 0.42) * (1 - lateral);
  const midrib = ridge((a * acrossM) / 2, vein * (1.12 - 0.75 * s));
  L += (1 - L) * Math.max(0.8 * lateral, midrib);
  return Math.max(0.02, L * (1 - mottle * field(s * 11, t * 5, 9)));
}

/**
 * Draw the sheet. `{ size, width, pixels, png, bands, wrapM, mean }`: `pixels`
 * sRGB bytes, row 0 at v 0; `mean` the linear mean over the whole image.
 *
 * `size` is the texels up the sheet and `width` the texels along it, `size`
 * again unless a navy says. What a sheet draws across its strakes wants the
 * rows and what it draws along them the columns, so one that gives half its
 * height to leaves is drawn twice as tall and half as wide, and costs a frame
 * what a square one does.
 *
 * A seam is given one of two ways. `seamPx` and `weatherPx` are texels of a
 * 512 sheet, a seam both sides of the joint — but a texel is 4.7 cm along a
 * plate and 19 cm across a strake of every band but the one-strake band, so
 * a seam in texels is four times wider across those strakes than along them.
 * `seamM` and `weatherM`, when a navy gives them, are metres on both axes
 * (#1107), with the lap: a seam's shadow falls on the plate's far end and
 * the strake's top, and `lip`, when given, is the light the overlapping edge
 * catches on the near side. `ramp`, `grime` and `rivet` are off at 0
 * (`rivetM` is a rivet's radius), so a table that names none of the metre
 * keys draws what it drew before them, texel for texel.
 *
 * The `facet` pattern reads `seamM` as a hairline centred on the joint,
 * half each side, and `chamferM` as a flat band of `chamfer` light beyond
 * it on both sides (#1109): a plane's edge catches the key wherever the
 * plane is, so no side is the shadow side. It reads no lap, lip, weather,
 * ramp, grime, rivet, arch or growth, and its tone is keyed on the
 * strake's distance from the band's middle rather than the strake, so the
 * sheet is the same under v → v0 + v1 − v within every band — which is how
 * `layoutMesh` lays the port face of a keel-centred part against its
 * starboard face, and a port part against its twin — and the table's
 * `mirror` makes `u` along the beam the same on both sides, a flat face's
 * and a round part's alike (#1375), though a joint mid-facet on a
 * tapering facet of more than `PRISM` facets still kinks (#1447 measured
 * and left it; four or fewer lay flat since #1124). The plate and tergite patterns do not
 * read the chamfer keys.
 *
 * The `grown` pattern (#1110, #2280) draws no joint on either axis. Down each
 * band it lays growth zones about `zoneM` wide, no two alike (`zoneStations`),
 * and a zone climbs from `groove` of the light at its foot to its lip by the
 * power `climb` of the way up. Each lip stands up to `fade` short of full
 * light by an integer hash, and a line `grooveM` wide under the last lip is
 * darker still. Every lip wanders `wanderM` either way as it goes round, on a
 * noise of `wanderCellM` cells and a finer one, so it is a grown edge and not a
 * ruled one. Inside a zone fine increments dip by `fine` every `fineM`, and a
 * `mottle` in two octaves from `mottleM` is the slow variation that reads at
 * range. Every field repeats each plate and not each wrap: a round part unrolls
 * at whole plates and a one-plate part spans half a wrap, so a field with the
 * wrap's period met itself at the unroll's seam half a field out of phase (the
 * #1110 review's 51 levels down the Reed's port beam). It reads none of the
 * plate's seam, lap, lip, weather, tone, ramp, grime, rivet, arch, growth or
 * chamfer keys, and the other three patterns read none of these.
 *
 * `leaf`, a table, draws `LEAVES` leaves over the sheet's upper half, root at
 * `u` 0 and tip at `u` 1 (`leafShade`).
 */
export function drawTrimSheet({
  pattern = 'plate',
  size = 512,
  width = size,
  plateM = 12,
  strakeM = 6,
  seamPx = 3,
  weatherPx = 8,
  seamM = 0,
  weatherM = 0,
  light = 0.98,
  seam = 0.35,
  weather = 0.08,
  lip = 0,
  chamferM = 0,
  chamfer = 0,
  tone = 0.08,
  ramp = 0,
  grime = 0,
  grimeM = 8,
  rivet = 0,
  rivetM = 0.07,
  rivetPitchM = 0.6,
  rivetInM = 0.35,
  samples = 1,
  grain = 0.015,
  archPx = 0,
  growth = 0,
  growthRings = 5,
  zoneM = 6,
  groove = 0.3,
  climb = 1.5,
  fade = 0.5,
  grooveM = 0.6,
  fineM = 1.5,
  fine: fineDip = 0,
  wanderM = 0.5,
  wanderCellM = 4,
  mottle = 0,
  mottleM = 4,
  leaf = null,
} = {}) {
  const bands = bandsOf(leaf !== null);
  const pixels = new Uint8Array(width * size);
  const plateW = width / PLATES;
  const wrapM = PLATES * plateM;
  // The seam and its weathering are given in texels of a 512 sheet, so a
  // sheet drawn smaller keeps the same plate.
  const seamT = (seamPx * size) / 512;
  const weatherT = (weatherPx * size) / 512;
  // A metre seam is never thinner than a texel on either axis, or a band
  // would lose it between two texel centres.
  const texU = wrapM / width;
  const seamU = Math.max(seamM, texU);
  // Grime's two octaves, each a whole number of cells a wrap so it tiles.
  const coarse = Math.max(1, Math.round(wrapM / grimeM));
  const fine = Math.max(1, Math.round((8 * wrapM) / (3 * grimeM)));

  // The grown pattern's lips, a row a band, and the cells its wander takes a plate.
  const zones = new Map(bands.map(({ rows }) => [rows, zoneStations(rows, strakeM, zoneM)]));
  const cells = Math.max(1, Math.round(plateM / wanderCellM));

  /** The plate's light at (u, v), before the grain. */
  const shade = (u, v) => {
    if (leaf && v >= UNDER_LEAVES) {
      const at = ((v - UNDER_LEAVES) / (1 - UNDER_LEAVES)) * LEAVES;
      const which = Math.min(LEAVES - 1, Math.floor(at));
      return leafShade(u, 2 * (at - which) - 1, which, leaf);
    }
    const bi = bands.findIndex((b) => v < b.v1);
    const band = bands[bi === -1 ? bands.length - 1 : bi];
    const span = (v - band.v0) / (band.v1 - band.v0);
    const s = Math.min(band.rows - 1, Math.floor(span * band.rows));
    const t = span * band.rows - s;
    const strakeH = ((band.v1 - band.v0) * size) / band.rows;
    if (pattern === 'grown') {
      // The band is one growth, foot to head: a zone runs on over the edge of
      // a strake, and what names it is its band and its place in the row.
      const total = band.rows * strakeM;
      const y = span * total;
      const xm = u * wrapM;
      const lips = zones.get(band.rows);
      const lip = (k) => {
        const seed = 300 + 40 * band.rows + k;
        const wide = valueNoise(xm, 0, plateM / cells, cells, seed);
        const close = valueNoise(xm, 0, plateM / (3 * cells), 3 * cells, 900 + k);
        return lips[k] + 2 * wanderM * (wide - 0.5 + 0.35 * (close - 0.5));
      };
      // The sheet's own ends are straight, since nothing stands past them.
      const last = lips.length - 1;
      let k = 0;
      while (k < last - 1 && y >= lip(k + 1)) k++;
      const foot = k === 0 ? 0 : lip(k);
      const head = k === last - 1 ? total : lip(k + 1);
      const up = Math.min(1, Math.max(0, (y - foot) / Math.max(0.2, head - foot)));
      const strong = 1 - fade * hash(band.rows, k, 5);
      let L = groove + (1 - groove) * strong * up ** climb;
      const under = (y - foot) / grooveM;
      if (k > 0 && under < 1) L = Math.min(L, groove * (0.5 + 0.5 * under));
      L *= 1 - fineDip * (0.5 + 0.5 * Math.cos((2 * Math.PI * (y - foot)) / fineM)) ** 6;
      if (mottle) {
        const coarseN = Math.max(1, Math.round(plateM / mottleM));
        const fineN = Math.max(1, Math.round((9 * plateM) / (4 * mottleM)));
        const n =
          0.6 * valueNoise(xm, y, plateM / coarseN, coarseN, 17) +
          0.4 * valueNoise(xm, y, plateM / fineN, fineN, 19);
        L *= 1 - mottle * (1 - n);
      }
      return L * light;
    }
    // A tergite overlaps across the shell, not in staggered rectangular
    // patches. The arch meets its neighbour at both strake edges; only
    // the transverse seam is inked, never a grid around each patch.
    const chitin = pattern === 'tergite';
    // A facet grid is aligned: no stagger, and no arch.
    const facet = pattern === 'facet';
    const arch = chitin ? (archPx / 512) * PLATES * 4 * t * (1 - t) : 0;
    const up = u * PLATES + (facet ? 0 : chitin ? arch : s % 2 ? 0.5 : 0);
    const p = Math.floor(up) % PLATES;
    const a = up - Math.floor(up);
    // A facet's tone is keyed on the strake's distance from the band's
    // middle, so the strake at v and the strake at v0 + v1 − v are one tone:
    // port and starboard land on the sheet as each other's reverse (the
    // function's comment), and the Order mirrors or it is not the Order.
    const row = facet ? Math.min(s, band.rows - 1 - s) : chitin ? 0 : s;
    let L = light * (1 - tone * hash(band.rows, row, p));
    if (facet) {
      // The hairline is centred on the joint, half its width each side, and
      // held to a texel on either axis as the lap is. It is a gap and not a
      // plane, so it takes the sheet's light and not the panel's tone: the
      // two halves of a butt are one value, and the wrap closes to the
      // level. The chamfer runs on from it at its own light, the same on
      // both sides, since a plane's edge catches the key from wherever the
      // plane faces. Nothing ramps, grimes or rivets a polished plane, so
      // the keys below are not read.
      const texV = strakeM / strakeH;
      const seamV = Math.max(seamM, texV);
      const du = Math.min(a, 1 - a) * plateM;
      const dv = Math.min(t, 1 - t) * strakeM;
      if (du < seamU / 2 || dv < seamV / 2) return light * seam;
      if (du < seamU / 2 + chamferM || dv < seamV / 2 + chamferM) return Math.max(L, chamfer);
      return L;
    }
    // A plate is never quite flat: a slow ramp along it, its sign the plate's.
    if (ramp) L *= 1 + ramp * (hash(7, band.rows, s, p) < 0.5 ? -1 : 1) * (2 * a - 1);
    if (grime) {
      const xm = u * wrapM;
      const ym = (s + t) * strakeM;
      const n =
        0.65 * valueNoise(xm, ym, wrapM / coarse, coarse, 11) +
        0.35 * valueNoise(xm, ym, wrapM / fine, fine, 13);
      L *= 1 - grime * smoothstep(0.35, 0.8, n);
    }
    // Texel seams, the plate's or a tergite's; the metre keys below are the
    // plate pattern's alone.
    if (!(seamM > 0)) {
      const du = Math.min(a, 1 - a) * plateW;
      const d = chitin ? du : Math.min(du, Math.min(t, 1 - t) * strakeH);
      if (d < seamT) return L * seam;
      const wear = 1 - smoothstep(seamT, seamT + weatherT, d);
      // Shadow under the overlapping lip, a clean edge above it. Growth
      // follows that same curve and fades at the lip instead of crossing it.
      L *= 1 - weather * wear * (chitin && a > 0.5 ? 0 : 1);
      if (chitin)
        L -= growth * (0.5 + 0.5 * Math.cos(a * growthRings * Math.PI * 2)) * Math.sin(a * Math.PI);
      return L;
    }
    const texV = strakeM / strakeH;
    const seamV = Math.max(seamM, texV);
    const near = Math.min((a * plateM) / seamU, (t * strakeM) / seamV);
    const far = Math.min(((1 - a) * plateM) / seamU, ((1 - t) * strakeM) / seamV);
    if (far < 1 || (!lip && near < 1)) return L * seam;
    if (near < 1) return Math.max(L, lip);
    const past = Math.min(
      Math.min(a, 1 - a) * plateM - seamU,
      Math.min(t, 1 - t) * strakeM - seamV
    );
    L *= 1 - weather * (1 - smoothstep(0, weatherM, past));
    // A row of rivets in from each strake edge, along the strake, stopping
    // short of a butt: a disc of radius `rivetM` in metres, which the
    // samples take at its coverage of the texel rather than grown to fill it.
    if (rivet && Math.min(a, 1 - a) * plateM > rivetInM) {
      const along = (((u * wrapM) % rivetPitchM) + rivetPitchM) % rivetPitchM;
      const rv = Math.min(Math.abs(t * strakeM - rivetInM), Math.abs((1 - t) * strakeM - rivetInM));
      if (Math.hypot(along - rivetPitchM / 2, rv) < rivetM) L *= rivet;
    }
    return L;
  };

  let sum = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < width; x++) {
      // `samples` a side inside the texel, averaged in linear light, so a
      // rivet finer than a texel is drawn at its coverage (a metre seam is
      // held to a texel above, so it never is).
      let L = 0;
      for (let j = 0; j < samples; j++)
        for (let i = 0; i < samples; i++)
          L += shade((x + (i + 0.5) / samples) / width, (y + (j + 0.5) / samples) / size);
      L /= samples * samples;
      // A leaf's ground is smooth between its veins, and takes no tooth.
      if (!(leaf && y >= size * UNDER_LEAVES)) L += grain * (hash(x, y) - 0.5);
      L = Math.min(1, Math.max(0, L));
      sum += L;
      pixels[y * width + x] = Math.round(255 * toSrgb(L));
    }
  }
  return {
    size,
    width,
    pixels,
    png: encodeGray(width, size, pixels),
    bands,
    wrapM: PLATES * plateM,
    mean: sum / (width * size),
  };
}

/** The band whose strakes over `crossM` come nearest `strakeM`. */
function bandFor(bands, crossM, strakeM) {
  if (!(crossM > 0)) return bands[0];
  let best = bands[0];
  let bestD = Infinity;
  for (const b of bands) {
    const d = Math.abs(Math.log(crossM / (b.rows * strakeM)));
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

/**
 * The local axis a round geometry turns about: the one its vertices,
 * projected across it, spread most evenly — a ring is as wide as it is
 * tall, and a tall drum seen along its length is a bar. Read as the ratio
 * of the projection's covariance eigenvalues; between two axes within a
 * fiftieth of each other (a sphere, a cube-like drum) the one whose radial
 * distances vary least decides. Each position counts once (#1501): three's
 * ring repeats its θ 0 column at 2π, a cap repeats the side's ring, and a
 * cap's fan has a centre per facet, and those weights skew a regular
 * ring's projection along its own axis to 0.77 for six facets, under a
 * squat drum's side view. Counted once, any regular ring reads 1. The key
 * rounds to the hundredth of a millimetre, and `${-0}` is "0", so the 2π
 * column's −2e-16 lands on θ 0's key. The tie-break leaves out the corners
 * on the axis: a cap's centre has no angle to unroll, and at r 0 it alone
 * gave a cube-like drum's own axis the larger spread (the Lure's `can_1`,
 * 0.994 against 1).
 */
export function roundAxis(g) {
  const p = g.attributes.position;
  const corners = new Map();
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)];
    corners.set(c.map((v) => Math.round(v * 1e5)).join(','), c);
  }
  let best = 1;
  let bestIso = -Infinity;
  let bestCv = Infinity;
  for (let axis = 0; axis < 3; axis++) {
    const a = (axis + 1) % 3;
    const b = (axis + 2) % 3;
    let sa = 0;
    let sb = 0;
    let saa = 0;
    let sbb = 0;
    let sab = 0;
    let sr = 0;
    let srr = 0;
    let rn = 0;
    for (const c of corners.values()) {
      sa += c[a];
      sb += c[b];
      saa += c[a] * c[a];
      sbb += c[b] * c[b];
      sab += c[a] * c[b];
      const r = Math.hypot(c[a], c[b]);
      if (r < 1e-5) continue;
      sr += r;
      srr += r * r;
      rn++;
    }
    const n = corners.size;
    const vaa = saa / n - (sa / n) ** 2;
    const vbb = sbb / n - (sb / n) ** 2;
    const vab = sab / n - (sa / n) * (sb / n);
    const half = (vaa + vbb) / 2;
    const spread = Math.sqrt(Math.max(0, ((vaa - vbb) / 2) ** 2 + vab * vab));
    const iso = half + spread > 0 ? (half - spread) / (half + spread) : 0;
    const mean = rn > 0 ? sr / rn : 0;
    const cv = mean > 0 ? Math.sqrt(Math.max(0, srr / rn - mean * mean)) / mean : Infinity;
    if (iso > bestIso + 0.02 || (Math.abs(iso - bestIso) <= 0.02 && cv < bestCv)) {
      bestIso = Math.max(iso, bestIso);
      bestCv = cv;
      best = axis;
    }
  }
  return best;
}

/**
 * The line an orb is ringed about on the grown sheet where its own axis stands up
 * (#2280): `{ axis, up, centre }`, or null where it keeps its axis. A dome's pole faces
 * the camera, and zones that ring it closed on it there in a star, their waves squeezed
 * to saw teeth. Ringed about a level line fore and aft it is banded as the hull beside it
 * is, with both its poles at its outline. They are on a dome's foot, so the line runs at
 * the height of its widest corners and not through the middle of it.
 *
 * Fore and aft whichever way it is longer: the last husk of a row is broader than it is
 * long, and would lie across its neighbours. A script may say athwart (`bandAthwart`). A
 * spindle, an orb over a tenth taller than it is wide, keeps the axis it stands on. It is
 * a tenth and not any, since a sphere cut eleven sides by five comes out 6 % taller than
 * it is wide, and one cut sixteen by eight as tall as it is wide to the last bit of a
 * double, which is not the same on every machine. The angle is measured from the crown for
 * the same reason: `least` picks between two axes a level line has nothing along.
 */
function levelLine(g, own, pos, count) {
  if (g.type !== 'SphereGeometry' || Math.abs(own.y) < SIDE) return null;
  const up = own.y < 0 ? own.clone().negate() : own;
  const axis = athwart.has(g) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  axis.addScaledVector(up, -axis.dot(up)).normalize();
  const across = new THREE.Vector3().crossVectors(up, axis);
  const v = new THREE.Vector3();
  const span = (way, reach = null, over = 0) => {
    let [lo, hi] = [Infinity, -Infinity];
    for (let k = 0; k < count; k++) {
      v.fromArray(pos, k * 3);
      if (reach && v.dot(reach) < over - 1e-6) continue;
      lo = Math.min(lo, v.dot(way));
      hi = Math.max(hi, v.dot(way));
    }
    return [lo, hi];
  };
  const [aft, fore] = span(axis);
  const [port, starboard] = span(across);
  const [foot, crown] = span(up);
  if (crown - foot > 1.1 * Math.max(fore - aft, starboard - port)) return null;
  const mid = ([lo, hi]) => (lo + hi) / 2;
  const centre = new THREE.Vector3()
    .addScaledVector(axis, mid([aft, fore]))
    .addScaledVector(across, mid([port, starboard]))
    .addScaledVector(up, mid(span(up, axis, fore)));
  return { axis, up, centre };
}

/** The world axis least along `a`, as occlusion.mjs seeds a chart's basis. */
function least(a) {
  const ax = Math.abs(a.x);
  const ay = Math.abs(a.y);
  const az = Math.abs(a.z);
  return ax <= ay && ax <= az
    ? new THREE.Vector3(1, 0, 0)
    : ay <= az
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(0, 0, 1);
}

/**
 * Lay every mesh of `root` out on the sheet, writing `uv`, and tag each
 * solid unlit material with the sheet's `name` (`userData.trim`, the file's
 * `extras.trim`) — but for the names in `untagged`, which are laid out and
 * left bare (#1109): a navy's sheet is its panelling, and a solid unlit
 * cladding that is not panelling — the Order's violet crystal — would wear
 * ceramic seams under it otherwise. The layout still lands on those parts,
 * so tagging one later is a table edit and not a re-layout. A flat part is
 * laid in its own frame — the world turned back by the part's rotation off
 * the nearest signed axis permutation (`frameOf`, #1107, #1124) — which is
 * the world itself for every part square to the axes or a whole number of
 * quarter turns off them, so the Bulwark and the Reed lay byte for byte as
 * before, and the Responsory's tagged plate does — only the UVs of its three
 * turned lamp boxes move, which nothing samples — and for a box yawed 29° is
 * the box's own axes, since on the world plane it took its seams across its
 * own edges. A round part finds its own axis already and is not turned.
 * Returns `{ parts, materials, flat, round, own, split, bands }`: `materials`
 * the names tagged, `flat` and `round` the triangles laid each way, `own`
 * those a part brought laid (`keepLayout`), `split` the vertices added,
 * `bands` how many faces took each band's rows.
 */
export function layoutTrim(root, sheet, { strakeM = 6, name, untagged = [], mirror = false } = {}) {
  if (!name) throw new Error("layoutTrim: the sheet needs a name (the navy's TRIM.name)");
  const bare = new Set(untagged);
  root.updateMatrixWorld(true);
  const { bands } = sheet;
  const seen = new Set();
  const meshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    // A geometry two meshes share stands in two places, so the second gets
    // its own copy, as occlusion.mjs gives it one. One that brings its layout
    // reads the same wherever it stands.
    if (seen.has(o.geometry) && !placed.has(o.geometry)) {
      const own = o.geometry.clone();
      o.geometry = athwart.has(o.geometry) ? bandAthwart(own) : own;
    }
    seen.add(o.geometry);
    meshes.push(o);
  });
  if (meshes.length === 0) throw new Error('layoutTrim: no meshes');

  const materials = new Set();
  const used = new Map(bands.map((b) => [b.rows, 0]));
  let flat = 0;
  let round = 0;
  let split = 0;
  let own = 0;
  for (const mesh of meshes) {
    if (placed.has(mesh.geometry)) {
      const { index, attributes } = mesh.geometry;
      own += (index ?? attributes.position).count / 3;
    } else {
      const stats = layoutMesh(mesh, sheet, strakeM, mirror);
      flat += stats.flat;
      round += stats.round;
      split += stats.split;
      for (const [rows, n] of stats.bands) used.set(rows, used.get(rows) + n);
    }
    const m = mesh.material;
    const unlit = !m.emissive || m.emissive.getHex() === 0;
    const solid = occludes({
      alpha: m.transparent ? 'BLEND' : m.alphaTest > 0 ? 'MASK' : 'OPAQUE',
      opacity: m.opacity ?? 1,
    });
    if (unlit && solid && !bare.has(m.name)) {
      materials.add(m.name);
      m.userData.trim = name;
    }
  }
  return { parts: meshes.length, materials, flat, round, own, split, bands: used };
}

/**
 * The turn that lays a flat part in its own frame (#1107, #1124), or null
 * where the world frame is that already. The part's rotation R is read off
 * `matrixWorld` (three's `decompose`, so a scale on the part or its root is
 * not in it) and snapped to the signed axis permutation P nearest it: each
 * local axis to the world axis it is most along, with its sign, assigned
 * greedily by magnitude so P is a true permutation, a tie to the lower
 * axis — two magnitudes within 1e-9 are a tie, since on a part turned
 * exactly 45° the cosine and the sine of π/4 differ in their last bit and a
 * diagonal part's frame would otherwise hinge on it. The residual Q = R·Pᵀ
 * is what the part is turned off the axes by. For a part square to them, or
 * a whole number of quarter turns off, Q is the identity to the rounding in
 * a cosine of π/2 and nothing is done, so every such part — the Bulwark's
 * and the Reed's whole files — lays byte for byte as before; otherwise the
 * corners are turned by Qᵀ, about the part's own centre so that under
 * `mirror` it stays on its side of the keel and `beamU` reads its z there.
 * A box yawed 29° on the world plane took its seams across its own edges;
 * turned back it lays as it would square, and past 45° it lays as the next
 * quarter turn.
 */
export function frameOf(m) {
  const q = new THREE.Quaternion();
  m.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  const R = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
  const r = R.elements; // column-major: r[col * 3 + row]
  const cells = [];
  for (let col = 0; col < 3; col++)
    for (let row = 0; row < 3; row++) cells.push({ col, row, mag: Math.abs(r[col * 3 + row]) });
  cells.sort((a, b) =>
    Math.abs(a.mag - b.mag) < 1e-9 ? a.row - b.row || a.col - b.col : b.mag - a.mag
  );
  const P = new THREE.Matrix3().set(0, 0, 0, 0, 0, 0, 0, 0, 0);
  const colTaken = [false, false, false];
  const rowTaken = [false, false, false];
  for (const { col, row } of cells) {
    if (colTaken[col] || rowTaken[row]) continue;
    colTaken[col] = rowTaken[row] = true;
    P.elements[col * 3 + row] = r[col * 3 + row] < 0 ? -1 : 1;
  }
  const Q = R.clone().multiply(P.clone().transpose());
  let off = 0;
  for (let i = 0; i < 9; i++) off = Math.max(off, Math.abs(Q.elements[i] - (i % 4 === 0 ? 1 : 0)));
  return off < 1e-9 ? null : Q.transpose();
}

/** The per-axis bounds of `count` corners in `pos`. */
function extentsOf(pos, count) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < count; k++)
    for (let a = 0; a < 3; a++) {
      const c = pos[k * 3 + a];
      if (c < min[a]) min[a] = c;
      if (c > max[a]) max[a] = c;
    }
  return { min, max };
}

/**
 * The angle each side triangle of a round part closes toward when the
 * unroll's cut at ±π runs through it: the circular mean of its facet's
 * corners, the facet being every side triangle joined to it across
 * coplanar edges, a flood from the triangle (#1447), so stacked coplanar
 * rows — a cylinder of more than one height segment, a lathe profile with
 * three points in a line — are one facet too. `angle` is only known
 * modulo a turn, so a corner past the cut from the rest of its triangle is
 * brought round by one, and that choice is where the unroll's seam lands —
 * a whole number of plates, a tone's swap at an odd count. Closed toward
 * its first corner, as every navy did until #1375 and the three without
 * `mirror` did until this, a facet's two triangles agreed on a cylinder,
 * where three numbers both from the same corner, and disagreed on a lathe
 * or a sphere, where it numbers them from either edge, so the seam ran
 * down a diagonal of the Acolyte's dome; and on an edge exactly on the cut,
 * read as +π on one ring and −π on the other by rounding, the two first
 * corners took the two sides, a plate apart across 2,335/4,096 of the
 * sheet on the Harvester's ballast caps and 2,101 on the Light Scout's
 * `hull_cap_aft`. Closed toward each triangle's own middle, as `mirror`
 * did, they disagreed on a facet centred on the cut. The facet's middle is
 * the shape's, so every triangle of it takes one side and the seam falls
 * on the facet's edge — a cap's fan too, where `roundAxis` took a squat
 * drum's cap for its side and unrolled it as one facet, until #1501.
 *
 * The corners are summed in one order, by position, so the triangles of
 * one facet add the same numbers the same way and agree to the bit; a
 * twin turned over adds them to rounding, and a sine sum under 1e-9 is
 * held to +0, so a facet centred on the cut closes toward +π on both twins
 * and every machine, not by the sign of a rounding error. The cosine's is
 * held too: a facet square across the axis has no middle, and reads 0 and
 * not a half turn. A triangle with
 * no coplanar neighbour — a cone's or a dome's apex — is its own facet.
 * Caps and anything not a side triangle are left at 0: nothing reads them.
 */
export function facetMids(pos, count, angle, normals, side) {
  const tris = count / 3;
  const keys = new Array(count);
  for (let k = 0; k < count; k++)
    keys[k] = `${pos[k * 3].toFixed(4)},${pos[k * 3 + 1].toFixed(4)},${pos[k * 3 + 2].toFixed(4)}`;
  const edgeKey = (t, c) => {
    const a = keys[t * 3 + c];
    const b = keys[t * 3 + ((c + 1) % 3)];
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  };
  const edges = new Map();
  for (let t = 0; t < tris; t++) {
    if (!side[t]) continue;
    for (let c = 0; c < 3; c++) {
      const e = edgeKey(t, c);
      let list = edges.get(e);
      if (!list) edges.set(e, (list = []));
      list.push(t);
    }
  }
  const mids = new Float64Array(tris);
  const done = new Uint8Array(tris);
  for (let t0 = 0; t0 < tris; t0++) {
    if (!side[t0] || done[t0]) continue;
    const facet = [t0];
    done[t0] = 1;
    for (let i = 0; i < facet.length; i++) {
      const t = facet[i];
      for (let c = 0; c < 3; c++)
        for (const s of edges.get(edgeKey(t, c))) {
          if (done[s] || normals[s].dot(normals[t]) < 1 - 1e-6) continue;
          done[s] = 1;
          facet.push(s);
        }
    }
    const corners = new Map();
    for (const t of facet)
      for (let c = 0; c < 3; c++) corners.set(keys[t * 3 + c], angle[t * 3 + c]);
    let sin = 0;
    let cos = 0;
    for (const k of [...corners.keys()].sort()) {
      sin += Math.sin(corners.get(k));
      cos += Math.cos(corners.get(k));
    }
    if (Math.abs(sin) < 1e-9) sin = 0;
    if (Math.abs(cos) < 1e-9) cos = 0;
    const mid = Math.atan2(sin, cos);
    for (const t of facet) mids[t] = mid;
  }
  return mids;
}

function layoutMesh(mesh, { bands, wrapM, leaves = false }, strakeM, mirror) {
  const g = mesh.geometry;
  const p = g.attributes.position;
  const idx = g.index;
  const count = idx ? idx.count : p.count;
  const m = mesh.matrixWorld;
  // A round type of `PRISM` facets or fewer is plates, and takes the flat
  // path below with the boxes (#1124; the header says why the count alone).
  const isRound = unrolls(g);
  const prism = ROUND.has(g.type) && !isRound;
  const corner = new Uint32Array(count);
  const pos = new Float64Array(count * 3);
  const v = new THREE.Vector3();
  for (let k = 0; k < count; k++) {
    const i = idx ? idx.getX(k) : k;
    corner[k] = i;
    v.fromBufferAttribute(p, i).applyMatrix4(m);
    pos[k * 3] = v.x;
    pos[k * 3 + 1] = v.y;
    pos[k * 3 + 2] = v.z;
  }
  let { min, max } = extentsOf(pos, count);
  // A flat part turned off the axes is laid in its own frame (`frameOf`):
  // its corners are turned square about its centre before anything below
  // reads them — a prism of `PRISM` facets among them. A round part finds
  // its own axis and is left where it is.
  const turn = isRound ? null : frameOf(m);
  if (turn) {
    const c = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    for (let k = 0; k < count; k++) {
      v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]).sub(c).applyMatrix3(turn).add(c);
      pos[k * 3] = v.x;
      pos[k * 3 + 1] = v.y;
      pos[k * 3 + 2] = v.z;
    }
    ({ min, max } = extentsOf(pos, count));
  }
  const extent = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  // Under `mirror`, a flat face laid along the beam measures `u` from the
  // centreline out instead of from the part's own low edge (#1109, at
  // review): from the inboard edge on a part wholly to one side, so a port
  // part's joints land at its starboard twin's |z| where the low edge was
  // inboard on one and outboard on the other, and from z 0 on a part across
  // the keel, set half a plate out so the centreline is mid-plate — under
  // u → 0.5 − u a plate's index keeps its parity (⌊1 − 2u⌋ ≡ ⌊2u⌋ mod 2),
  // so the tones keyed on it mirror too, where a joint on the centreline
  // would swap them. Along x or y a face's `u` is already the same on both
  // sides, and `v` across the beam is the sheet's own symmetry to keep.
  const beamU = (z) =>
    min[2] >= 0
      ? (z - min[2]) / wrapM
      : max[2] <= 0
        ? (max[2] - z) / wrapM
        : z / wrapM + 0.5 / PLATES;
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const face = new THREE.Vector3();
  const faceOf = (t) => {
    const o = t * 9;
    e1.set(pos[o + 3] - pos[o], pos[o + 4] - pos[o + 1], pos[o + 5] - pos[o + 2]);
    e2.set(pos[o + 6] - pos[o], pos[o + 7] - pos[o + 1], pos[o + 8] - pos[o + 2]);
    face.crossVectors(e1, e2);
    if (face.lengthSq() > 0) face.normalize();
    return face;
  };

  const uv = new Float32Array(count * 2);
  const used = new Map(bands.map((b) => [b.rows, 0]));
  let flat = 0;
  let round = 0;

  // A round part: its axis, centre and basis, and every corner's height
  // and angle about it.
  let axis = null;
  let basis = null;
  let centre = null;
  let height = null;
  let angle = null;
  let hMin = Infinity;
  let hMax = -Infinity;
  let rMax = 0;
  let girth = 0;
  let plates = 1;
  let origin = 0;
  let radius = null;
  let local = 0;
  let lying = null;
  if (isRound) {
    local = roundAxis(g);
    axis = new THREE.Vector3().setFromMatrixColumn(m, local).normalize();
    lying = leaves ? levelLine(g, axis, pos, count) : null;
    if (lying) axis = lying.axis;
    let u;
    // Under `mirror` a round part to one side of the keel is unrolled as its
    // starboard self (#1375): a port part's corners are turned over z → −z
    // first, so it and its twin are one set of corners and lay to the same
    // UVs, butt for butt, whatever their rotations did to the basis. The
    // axis then takes its sign from the shape rather than the matrix, since
    // a twin rolled the other way about x has its column reversed and would
    // run `v` backwards, and the angle starts inboard (−z), the centreline,
    // where `least` picked a world axis the mirror could turn over. A part
    // on the keel is its own twin: it unrolls from its crown, half a plate
    // on, so the mirror sends u to 0.5 − u and each plate to itself, as
    // `beamU` sets a flat part across the keel.
    const cz = (min[2] + max[2]) / 2;
    if (mirror && Math.abs(cz) > 1e-6) {
      if (cz < 0) {
        for (let k = 0; k < count; k++) pos[k * 3 + 2] = -pos[k * 3 + 2];
        ({ min, max } = extentsOf(pos, count));
        axis.z = -axis.z;
      }
      const lead = [axis.x, axis.y, axis.z].reduce(
        (b, c) => (Math.abs(c) > Math.abs(b) + 1e-9 ? c : b),
        0
      );
      if (lead < 0) axis.negate();
      const from = (r) => r.addScaledVector(axis, -r.dot(axis));
      u = from(new THREE.Vector3(0, 0, -1));
      if (u.lengthSq() < 1e-12) u = from(new THREE.Vector3(0, 1, 0));
      u.normalize();
    } else if (mirror) {
      const from = (r) => r.addScaledVector(axis, -r.dot(axis));
      u = from(new THREE.Vector3(0, 1, 0));
      if (u.lengthSq() < 1e-12) u = from(new THREE.Vector3(1, 0, 0));
      u.normalize();
      origin = 0.5 / PLATES;
    } else {
      u = lying?.up ?? new THREE.Vector3().crossVectors(axis, least(axis)).normalize();
    }
    const w = new THREE.Vector3().crossVectors(axis, u);
    basis = [u, w];
    centre =
      lying?.centre ??
      new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    height = new Float64Array(count);
    angle = new Float64Array(count);
    radius = new Float64Array(count);
    const d = new THREE.Vector3();
    let rSum = 0;
    for (let k = 0; k < count; k++) {
      d.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]).sub(centre);
      const h = d.dot(axis);
      height[k] = h;
      if (h < hMin) hMin = h;
      if (h > hMax) hMax = h;
      d.addScaledVector(axis, -h);
      const r = d.length();
      rSum += r;
      radius[k] = r;
      if (r > rMax) rMax = r;
      angle[k] = Math.atan2(d.dot(w), d.dot(u));
    }
    girth = 2 * Math.PI * (rSum / count);
    plates = Math.max(1, Math.round(girth / (wrapM / PLATES)));
  }

  // On the grown sheet a round part's ends are growth like the rest of it
  // (#2280). `v` runs along the skin and not up the axis, so a zone is as wide on
  // a blunt nose as on the flank behind it, and only a face cut square across the
  // part is a cap: a nose turned over past `SIDE` was laid flat on a plate of its
  // own, and showed a hard edge round it from ahead. A pole has no angle, so it
  // takes the middle of the facet it closes.
  const skin = axis && leaves ? skinRun(height, radius) : null;
  // The bands stop at eight strakes, so on the Bastion's dome, 359 m long, a strake is over
  // three times its nominal, and a wave of a nominal plate across it was a saw tooth. An
  // orb's plate is stretched as its strake is, and a wave keeps its shape.
  if (lying) {
    const stretch = skin.length / (bandFor(bands, skin.length, strakeM).rows * strakeM);
    plates = Math.max(1, Math.round(girth / ((wrapM / PLATES) * stretch)));
  }
  const square = (t) => {
    if (lying) return false;
    const at = [0, 1, 2].map((c) => p.getComponent(corner[t * 3 + c], local));
    return Math.max(...at) - Math.min(...at) < 1e-6;
  };
  if (skin)
    for (let k = 0; k < count; k++) {
      if (radius[k] > 1e-6 * rMax) continue;
      const [a, b] = [1, 2].map((n) => angle[k - (k % 3) + ((k + n) % 3)]);
      angle[k] = Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b));
    }

  // Where each side triangle closes its angles toward, read once for the
  // part so the two triangles of one facet read the same (`facetMids`).
  let mids = null;
  let side = null;
  if (axis) {
    const normals = [];
    side = new Uint8Array(count / 3);
    for (let t = 0; t < count / 3; t++) {
      const n = faceOf(t).clone();
      normals.push(n);
      side[t] = Math.abs(n.dot(axis)) < SIDE || (skin && !square(t)) ? 1 : 0;
    }
    mids = facetMids(pos, count, angle, normals, side);
  }

  for (let t = 0; t < count / 3; t++) {
    const n = faceOf(t);
    if (side && side[t]) {
      // Unrolled: whole plates round the girth, strakes along the length.
      round++;
      const long = skin ? skin.length : hMax - hMin;
      const band = bandFor(bands, long, strakeM);
      used.set(band.rows, used.get(band.rows) + 1);
      // A triangle across the unroll's cut is closed toward its facet's
      // middle (`facetMids`, #1447), so the plate the cut puts between the
      // two ways round lands on a facet edge rather than a diagonal.
      const mid = mids[t];
      for (let c = 0; c < 3; c++) {
        const k = t * 3 + c;
        let th = angle[k];
        if (th - mid > Math.PI) th -= 2 * Math.PI;
        else if (th - mid < -Math.PI) th += 2 * Math.PI;
        const up = skin ? skin.at(height[k]) : height[k] - hMin;
        uv[k * 2] = (th / (2 * Math.PI)) * (plates / PLATES) + origin;
        uv[k * 2 + 1] = band.v0 + (long > 0 ? up / long : 0.5) * (band.v1 - band.v0);
      }
      continue;
    }
    flat++;
    if (axis) {
      // A cap, flat on the plane across the axis, and measured from the world's
      // origin rather than its part's centre: a cap off the keel runs on past its
      // band. Bands fill most sheets, so it lands on other bands and reads as
      // plate. Over the grown sheet's bands are its leaves (#2280), so there it is
      // measured from the centre and stays where it was put.
      const band = bandFor(bands, 2 * rMax, strakeM);
      used.set(band.rows, used.get(band.rows) + 1);
      const d = new THREE.Vector3();
      for (let c = 0; c < 3; c++) {
        const k = t * 3 + c;
        d.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
        if (leaves) d.sub(centre);
        const s = d.dot(basis[0]);
        const w = d.dot(basis[1]);
        uv[k * 2] = (s + rMax) / wrapM;
        uv[k * 2 + 1] = band.v0 + (rMax > 0 ? (w + rMax) / (2 * rMax) : 0.5) * (band.v1 - band.v0);
      }
      continue;
    }
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    // On a prism, two components within `TIE` are a tie, to the earlier axis
    // as the comparison reads an exact one: a diamond-section prism's facets
    // — the Responsory's barrel, its ridge on the crown — sit exactly on the
    // y/z tie, and the two triangles of one facet, their normals from
    // different edges, landed either side of it by rounding, one laid on xz
    // and one on xy, 32 texels apart at the diagonal (#1124). A box's faces
    // are square to its frame once `frameOf` has turned it, so its only ties
    // are a bevel's, which rounding has sent each way on the Bulwark's and
    // the slipways' slabs — the same way for both triangles of a bevel, so
    // nothing kinks — and a tolerance there would move them; they keep the
    // exact comparison.
    const tol = prism ? TIE : 0;
    const dominant = ax >= ay - tol && ax >= az - tol ? 0 : ay >= az - tol ? 1 : 2;
    const a1 = (dominant + 1) % 3;
    const a2 = (dominant + 2) % 3;
    const along = extent[a1] >= extent[a2] ? a1 : a2;
    const cross = along === a1 ? a2 : a1;
    const band = bandFor(bands, extent[cross], strakeM);
    used.set(band.rows, used.get(band.rows) + 1);
    for (let c = 0; c < 3; c++) {
      const k = t * 3 + c;
      uv[k * 2] =
        mirror && along === 2
          ? beamU(pos[k * 3 + 2])
          : (pos[k * 3 + along] - min[along]) / wrapM;
      uv[k * 2 + 1] =
        band.v0 +
        (extent[cross] > 0 ? (pos[k * 3 + cross] - min[cross]) / extent[cross] : 0.5) *
          (band.v1 - band.v0);
    }
  }

  const split = writeUv(g, uv, corner);
  return { flat, round, split, bands: used };
}

/**
 * Write each corner's `uv` and, on an indexed geometry, split the vertices
 * whose corners disagree, so one index holds one UV. Nothing moves: a
 * split copies a vertex's every attribute as it was. Returns the vertices
 * added.
 */
export function writeUv(g, uv, corner) {
  if (!g.index) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return 0;
  }
  const vertices = g.attributes.position.count;
  const remap = new Map();
  const newIndex = [];
  const sources = [];
  for (let k = 0; k < corner.length; k++) {
    const key = `${corner[k]}:${uv[k * 2].toFixed(5)}:${uv[k * 2 + 1].toFixed(5)}`;
    let v = remap.get(key);
    if (v === undefined) {
      v = sources.length;
      remap.set(key, v);
      sources.push(k);
    }
    newIndex.push(v);
  }
  for (const [name, attr] of Object.entries(g.attributes)) {
    if (name === 'uv') continue;
    const out = new Float32Array(sources.length * attr.itemSize);
    for (let v = 0; v < sources.length; v++) {
      const i = corner[sources[v]];
      for (let j = 0; j < attr.itemSize; j++)
        out[v * attr.itemSize + j] = attr.array[i * attr.itemSize + j];
    }
    g.setAttribute(name, new THREE.Float32BufferAttribute(out, attr.itemSize, attr.normalized));
  }
  const laid = new Float32Array(sources.length * 2);
  for (let v = 0; v < sources.length; v++) {
    laid[v * 2] = uv[sources[v] * 2];
    laid[v * 2 + 1] = uv[sources[v] * 2 + 1];
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(laid, 2));
  g.setIndex(newIndex);
  return sources.length - vertices;
}
