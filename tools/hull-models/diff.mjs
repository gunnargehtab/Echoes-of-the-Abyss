/**
 * What a port changed about a hull's shape — the one question `check.mjs`
 * cannot answer.
 *
 *   node tools/hull-models/diff.mjs <slug> [<rev>]
 *   node tools/hull-models/diff.mjs <before.glb> <after.glb>
 *
 * The round-trip check compares a script's build against the committed GLB.
 * After a port that comparison is a tautology: the port *replaces* the
 * hand-exported binary with the script's own output, so the script is being
 * checked against itself and any shape it moved moved in both halves at once.
 * The only witness left to what the hull used to be is the pre-port binary in
 * git history, which is what this reads.
 *
 * That gap is not theoretical. #594 shipped three shape decisions — a cradle
 * straightened to bilateral, wing lamps lifted half a metre, every Order wing
 * redrawn — green on every gate, because every gate it passed was reading the
 * file the port had already rewritten.
 *
 * Two subtleties this encodes so that a review does not have to re-derive
 * them, and get them wrong the way an eyeball diff does:
 *
 * - **Match by name, never by index.** A port may legitimately reorder parts
 *   (#546's Sower port moved `stem_keel` ahead of its caudal pair, put back
 *   in #639), and an
 *   index-matched diff reports that single reorder as three separate parts
 *   changing shape. Order is worth reporting — `check.mjs` compares in order,
 *   so it is load-bearing — but it is its own finding, not a reshape. A name
 *   a file uses more than once — the Vent Tap's draw arm repeats its eleven
 *   parts four times under the same names (#608) — is matched by occurrence,
 *   the k-th `anchor_foot` of one file to the k-th of the other.
 * - **Subtract the root scale before judging.** A port is metre-true where its
 *   approved model was not, so the whole hull is expected to move by one
 *   uniform factor (`hulls/sower.mjs` documents its 0.947). Reporting that as
 *   47 changed parts buries the one part that really moved. The factor is
 *   read two ways — the median of the parts' extent ratios, and the
 *   whole-model bounds — and the reading that leaves fewer parts moved is
 *   divided out (`frame`); what survives is shape. A `basis` line says when
 *   the bounds won, as they do across a facet pass (#1372).
 * - **Canonicalise as the bake and the runtime do, then subtract the one
 *   translation too.** Both yaw a Z-long export onto +X and centre it on its
 *   bounding box before anything reads it (`rosterModels.ts`,
 *   hull-intake's `page.html`), so a port that builds bow-on-X and centred —
 *   the four Light Scouts were drawn along Z, off-centre, at four arbitrary
 *   scales (#588) — has changed nothing either of them can see. Each file is
 *   yawed here the same way when its Z extent is the longer, and the
 *   whole-hull shift is measured off the same reading as the scale — the
 *   per-axis median of the parts' centre moves, or the difference of the two
 *   whole-model box centres — and divided out. Both are
 *   printed, because a yaw or a shift is still worth a sentence in the PR.
 *
 * - **Compare surface area as well as bounds.** A drum and a frustum of the
 *   same length and larger radius have the same axis-aligned bounds and the
 *   same triangle count, so a nose cone flattened into a cylinder passes
 *   every check above — the Tender's four ballast caps did (#587 review, F1).
 *   Area is the cheapest measure of a part's shape that bounds cannot stand
 *   in for; it is compared per part, the before part's triangles taken
 *   under the root scale per axis first (exact under a press on one axis,
 *   kit.mjs `holdCrown`, where area times a factor squared is not), and
 *   a change over a quarter of a percent is listed with the part.
 * - **A square plan is compared at whichever yaw agrees.** The bake yaws a
 *   file only when Z is the longer, and on a plan that is square to the
 *   bit — the Knights' Vent Tap — that rule is a coin toss the exporter's
 *   rounding decides. A port that has to carry the toss the approved export
 *   won (#608) would otherwise read as every part moved, so when either file
 *   is square to within a thousandth the other's yaw is tried as well and
 *   the orientation with fewer movers is reported, with a line saying so.
 *   Both of those are this tool's tolerant reading, made to compare shapes;
 *   what the bake will actually do with a given file is decided by its own
 *   strict `raw.z > raw.x`, and hull-intake's `rotatedZtoX` in `meta.json`
 *   is the only authority on that.
 * - **Compare the triangles themselves, and their winding.** Two files can
 *   agree in every vertex, every area and every centroid and still cut a
 *   quad along the other diagonal — the Order scout's `drive_prism`, written
 *   as a rotation where the export carries a reflection (#588 review), which
 *   moves nothing a bounds, area or centroid check reads and moves the
 *   normal map on every smooth-shaded facet it re-cuts. Each part's triangle
 *   multiset is compared after the scale and shift, and a triangle that
 *   survives with its vertices in the opposite cyclic order is counted as
 *   reversed. A re-cut of a flat cap is harmless (an extrusion's earcut is
 *   not stable across builds); a re-cut of a smooth-shaded face is not, and
 *   a reversed winding is a reflection swapped for a rotation. Both are
 *   reported as their own lines, for the reader to judge, rather than as
 *   moved parts. Two limits, and the failure direction of both is silence:
 *   vertices are merged at 5 mm, so two genuinely distinct vertices closer
 *   than that inside one part fuse and a re-cut or a reversal among them
 *   goes unreported (a triangle two of whose corners fused has no winding) —
 *   a part whose closest distinct vertices sit within four times that floor
 *   is named on a `fine` line so the silence is not read as a pass (the
 *   Order scout's guard edge is 10 mm from it); and triangles are read but
 *   normals are not, so a hand-written normal buffer over the same triangles
 *   — which only a table-built part like the Commune scout's hull could carry
 *   — is a reviewer's check, not this tool's.
 * - **Read a material's values, not only its name.** A port may keep every
 *   material name and move what is under it. The #553 turret ports did: the
 *   Knights' `shadow_indigo` went from #2C2244 at roughness 0.25 to #3B2E5A
 *   at 0.35, the Consortium claddings' metalness and roughness moved, and
 *   emissive strengths were written at 1 over files carrying 0.8, 0.9, 0.953,
 *   0.905 and 2.4. Every one of those is a visible change to how the hull
 *   renders, and this tool reported none of them, because a part carried its
 *   material's name and nothing else (#646). The reviewers found them by
 *   comparing the GLB material JSON by hand. Now each material both files
 *   share is compared on base colour, metalness, roughness, emissive colour
 *   and strength, opacity and double-sidedness, and gets its own line. It is
 *   a per-*material* finding rather than a per-part one: one material clads
 *   forty parts, and forty identical lines would bury the shape report.
 * - **Compare the surface centroid too.** A cone built the wrong way round
 *   has the bounds, the triangle count *and* the area of the right one; only
 *   where its surface sits inside that box changes. The Dredge's telson and
 *   both tail spines shipped reversed through two ports and one review that
 *   way (#630). The area-weighted centroid of each part's triangles moves by
 *   a third of the cone's length when it flips, so it is compared beside the
 *   bounds and listed when it moves more than the bounds did.
 *
 * Nothing here is a gate and nothing here exits non-zero on a difference: a
 * port is allowed to move a bound, and only a person reading the report can
 * say whether a given millimetre was a transcription or a decision. It exists
 * to make that reading possible, and to make it cost a minute.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb, boundsOf, finishFields } from './glb.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const models = 'docs/concept-art/models';

/**
 * The bake's yaw, applied when a file is longer along Z than X: `x' = z,
 * `z' = -x`, which is +π/2 about Y as `rosterModels.ts` and the intake page
 * apply it. Returns the parts rotated, and whether it had to.
 */
function yawOntoX(parts, force = false) {
  const { min, max } = boundsOf(parts);
  if (!force && max[2] - min[2] <= (max[0] - min[0]) * (1 + 1e-6)) return { parts, yawed: false };
  return {
    yawed: true,
    parts: parts.map((p) => {
      const a = Float32Array.from(p.positions);
      for (let i = 0; i < a.length; i += 3) {
        const x = a[i];
        a[i] = a[i + 2];
        a[i + 2] = -x;
      }
      return { ...p, positions: a };
    }),
  };
}

/** Per-axis median of `values` (an array of `[x, y, z]`), or zeros when empty. */
function medianAxis(values) {
  return [0, 1, 2].map((axis) => {
    const v = values.map((r) => r[axis]).sort((x, y) => x - y);
    if (!v.length) return 0;
    const m = v.length >> 1;
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  });
}

/**
 * Surface area of a part, from its triangles, in the file's own units
 * squared — and the area-weighted centroid of that surface — with the
 * triangles taken under a per-axis `scale` first. Under a uniform root
 * scale that is the area times its square; under a press on one axis
 * (kit.mjs `holdCrown`, #960) neither the area nor the centroid follows a
 * closed form, and scaling the triangles is the exact answer to both.
 */
function surface(part, scale = [1, 1, 1]) {
  const a = Array.from(part.positions, (v, i) => v * scale[i % 3]);
  let sum = 0;
  const c = [0, 0, 0];
  for (let t = 0; t < a.length; t += 9) {
    const ux = a[t + 3] - a[t], uy = a[t + 4] - a[t + 1], uz = a[t + 5] - a[t + 2];
    const vx = a[t + 6] - a[t], vy = a[t + 7] - a[t + 1], vz = a[t + 8] - a[t + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const tri = Math.sqrt(cx * cx + cy * cy + cz * cz) / 2;
    sum += tri;
    for (let d = 0; d < 3; d++) c[d] += (tri * (a[t + d] + a[t + 3 + d] + a[t + 6 + d])) / 3;
  }
  return { area: sum, centroid: sum > 0 ? c.map((v) => v / sum) : c };
}

/**
 * How `after`'s triangles differ from `before`'s once the root scale and
 * shift are divided out: triangles whose vertex set exists in neither file
 * (`recut`) and triangles whose vertex set survives with the opposite cyclic
 * order (`reversed`). Vertices are matched to their nearest counterpart
 * within 5 mm through a 1 cm spatial hash, not by rounding — a part
 * reproduced to a tenth of a millimetre must not read as re-cut because one
 * vertex sat on a grid line.
 *
 * One vertex set can carry more than one triangle: a zero-thickness slab
 * (the arch's ground heaps, a pier's cap) is the same triangle in both
 * windings, back to back. So each set keeps a count per winding, and an
 * `after` triangle takes one of its own winding before it may take one of
 * the other. Keeping one winding per set read the arch against itself as
 * five reversed parts (#2035), and that false line would hide a true one.
 */
export function triangleDiff(p, q, scale = [1, 1, 1], shift = [0, 0, 0]) {
  const TOL = 0.005;
  const CELL = 0.01;
  const cellKey = (x, y, z) =>
    `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
  // Unique vertices of the before part, after the scale and shift, in a hash.
  const verts = [];
  const grid = new Map();
  const a = p.positions;
  for (let i = 0; i < a.length; i += 3) {
    const v = [a[i] * scale[0] + shift[0], a[i + 1] * scale[1] + shift[1], a[i + 2] * scale[2] + shift[2]];
    const id = nearest(v);
    if (id !== -1) continue;
    const n = verts.push(v) - 1;
    const k = cellKey(...v);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(n);
  }
  function nearest([x, y, z]) {
    let best = -1;
    let bestD = TOL;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
          if (!bucket) continue;
          for (const id of bucket) {
            const w = verts[id];
            const d = Math.hypot(w[0] - x, w[1] - y, w[2] - z);
            if (d < bestD) {
              bestD = d;
              best = id;
            }
          }
        }
    return best;
  }
  // The closest two distinct merged vertices, off the same grid: the margin
  // the 5 mm merge floor has on this part.
  let minSep = Infinity;
  for (let id = 0; id < verts.length; id++) {
    const [x, y, z] = verts[id];
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++)
        for (let dz = -2; dz <= 2; dz++)
          for (const other of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
            if (other === id) continue;
            const w = verts[other];
            const d = Math.hypot(w[0] - x, w[1] - y, w[2] - z);
            if (d < minSep) minSep = d;
          }
  }
  const tri = (ids) => {
    const sorted = [...ids].sort((u, v) => u - v);
    const [v0, v1] = ids;
    // The parity of the cyclic order relative to the sorted order tells the
    // winding. A triangle two of whose corners merged has none: [5, 5, 7] and
    // [5, 7, 5] are one cycle but read as opposite parities, so it is matched
    // by its set alone and never counted reversed.
    if (sorted[0] === sorted[1] || sorted[1] === sorted[2]) return { set: sorted.join('|'), w: 2 };
    const even = v0 === sorted[0] ? v1 === sorted[1] : v0 === sorted[1] ? v1 === sorted[2] : v1 === sorted[0];
    return { set: sorted.join('|'), w: even ? 0 : 1 };
  };
  // Per vertex set, how many before-triangles carry each winding: [even, odd, none].
  const beforeTris = new Map();
  for (let i = 0; i < a.length; i += 9) {
    const ids = [0, 1, 2].map((k) =>
      nearest([a[i + 3 * k] * scale[0] + shift[0], a[i + 3 * k + 1] * scale[1] + shift[1], a[i + 3 * k + 2] * scale[2] + shift[2]])
    );
    const t = tri(ids);
    if (!beforeTris.has(t.set)) beforeTris.set(t.set, [0, 0, 0]);
    beforeTris.get(t.set)[t.w]++;
  }
  let recut = 0;
  let reversed = 0;
  const b = q.positions;
  // A copy to consume from, so a set's triangles each answer one after-triangle;
  // the original still says which windings the set carried once a copy runs out.
  const left = new Map([...beforeTris].map(([k, n]) => [k, [...n]]));
  for (let i = 0; i < b.length; i += 9) {
    const ids = [0, 1, 2].map((k) => nearest([b[i + 3 * k], b[i + 3 * k + 1], b[i + 3 * k + 2]]));
    if (ids.includes(-1)) {
      recut++;
      continue;
    }
    const t = tri(ids);
    const had = beforeTris.get(t.set);
    if (!had) {
      recut++;
      continue;
    }
    const n = left.get(t.set);
    if (t.w === 2) {
      // No winding to compare; take any triangle of the set.
      const w = [2, 0, 1].find((k) => n[k] > 0);
      if (w !== undefined) n[w]--;
    } else if (n[t.w] > 0) n[t.w]--;
    else if (n[1 - t.w] > 0) {
      n[1 - t.w]--;
      reversed++;
    } else if (!had[t.w] && had[1 - t.w]) reversed++;
    // An extra copy of a set already used up reads as before did: reversed
    // only when the set never carried this winding.
  }
  return { recut, reversed, total: b.length / 9, minSep, floor: TOL };
}

/**
 * The finishes a file carries, by material name. A name is the key because a
 * name is what `check.mjs`, the bake and every part here match on; when one
 * file gives one name two different finishes that is itself the finding, so
 * it is recorded rather than silently resolved to the first. Strength is
 * not part of a value — it is the fixture's loudness, and since #891 a file
 * carries one name at two loudnesses (the Bastion's `amber_lamp` at 2.4 and
 * 1.1) — so it is left out of the one-name-two-finishes check, as
 * finishes.mjs leaves it out, and compared as the set of loudnesses the name
 * carries, so a lamp banked or raised still shows as a change in value.
 */
function finishesByName(parts) {
  const byName = new Map();
  const split = new Set();
  for (const p of parts) {
    if (!p.material || !p.finish) continue;
    const { strength, ...fields } = finishFields(p.finish);
    const seen = byName.get(p.material);
    if (!seen) byName.set(p.material, { ...fields, strengths: new Set([strength]) });
    else {
      if (Object.keys(fields).some((k) => seen[k] !== fields[k])) split.add(p.material);
      seen.strengths.add(strength);
    }
  }
  // A name's strengths as one printed value, so the comparison below reads
  // the Bastion's `amber_lamp` at 2.4 and 1.1 as what it is rather than as
  // whichever of the two a part happened to carry first.
  for (const fields of byName.values()) {
    fields.strength = [...fields.strengths].sort().join('/');
    delete fields.strengths;
  }
  return { byName, split };
}

/** Extents and centre of a part or a whole model, in the file's own units. */
function box(parts) {
  const { min, max } = boundsOf(parts);
  return {
    extent: [0, 1, 2].map((i) => max[i] - min[i]),
    centre: [0, 1, 2].map((i) => (max[i] + min[i]) / 2),
  };
}

/**
 * A part's key: its name, and which occurrence of that name it is in the
 * file — so that a repeated arm's fourth `valve_block` matches the fourth.
 */
function keyed(parts) {
  const seen = new Map();
  return parts.map((p) => {
    const n = (seen.get(p.name) ?? 0) + 1;
    seen.set(p.name, n);
    return { ...p, key: n === 1 ? p.name : `${p.name}#${n}` };
  });
}

/**
 * The single factor the whole hull moved by, per axis — the **median** of the
 * per-part extent ratios, not the ratio of the whole-model extents.
 *
 * Whole-model extents are set by whichever part reaches furthest, so one
 * antenna moved outward rescales the entire prediction and every other part
 * then reads as displaced. The Dredge is the case that showed it: measured off
 * the bounding box its port looks like a 1.6% reproportion with all 62 parts
 * moved, and measured off the parts it is one uniform squeeze with a handful of
 * genuine movers. A median ignores the outliers, which is the whole job.
 *
 * Parts thinner than a hundredth of the hull on an axis are skipped for that
 * axis: a 4 cm seam that lands 1 cm thicker is a 25% ratio and pure noise.
 * The threshold is a fraction of the model's own longest extent rather than a
 * metre, because the file's units are the thing in question — the approved
 * turrets were drawn ten times under scale and the Light Scouts up to
 * eleven, and against a fixed metre no part of theirs qualifies, the scale
 * silently defaults to 1 and every part reads as moved.
 */
function rootScale(before, after) {
  const afterByName = new Map(after.map((p) => [p.key, p]));
  const floor = Math.max(...box(before).extent) / 100;
  return [0, 1, 2].map((axis) => {
    const ratios = [];
    for (const p of before) {
      const q = afterByName.get(p.key);
      if (!q) continue;
      const a = box(p).extent[axis];
      const b = box(q).extent[axis];
      if (a >= floor) ratios.push(b / a);
    }
    if (!ratios.length) return 1;
    ratios.sort((x, y) => x - y);
    const m = ratios.length >> 1;
    return ratios.length % 2 ? ratios[m] : (ratios[m - 1] + ratios[m]) / 2;
  });
}

/** The last commit that touched a path, so the default `rev` needs no lookup. */
function lastRevTouching(path) {
  const out = execFileSync('git', ['log', '-1', '--format=%H', '--', path], {
    cwd: repo,
    encoding: 'utf8',
  }).trim();
  if (!out) throw new Error(`${path}: no commit in history touches it`);
  return `${out}~1`;
}

/** A blob out of git history, written where glb.mjs can read it as a file. */
function extract(rev, path, dir) {
  const buf = execFileSync('git', ['show', `${rev}:${path}`], {
    cwd: repo,
    encoding: 'buffer',
    maxBuffer: 64 * 1024 * 1024,
  });
  const out = join(dir, `${rev.replace(/[^\w]/g, '_')}.glb`);
  writeFileSync(out, buf);
  return out;
}

/** Whether a plan is square to within a thousandth — where the bake's yaw rule is a coin toss. */
function isSquare(parts) {
  const { min, max } = boundsOf(parts);
  const x = max[0] - min[0];
  const z = max[2] - min[2];
  return Math.abs(x - z) <= 1e-3 * Math.max(x, z);
}

/** How many parts of `after` differ from `before` beyond a given scale and shift. */
function moverCount(before, after, scale, shift) {
  const afterByName = new Map(after.map((p) => [p.key, p]));
  let n = 0;
  for (const p of before) {
    const q = afterByName.get(p.key);
    if (!q) continue;
    const a = box(p);
    const b = box(q);
    const d = Math.max(
      ...[0, 1, 2].map((i) => Math.abs(b.extent[i] - a.extent[i] * scale[i])),
      ...[0, 1, 2].map((i) => Math.abs(b.centre[i] - shift[i] - a.centre[i] * scale[i]))
    );
    if (d > 0.005) n++;
  }
  return n;
}

/**
 * The scale and shift to divide out, and which reading gave them.
 *
 * Two readings, and the one with fewer movers is taken. The parts' median
 * (`rootScale`) survives one part reaching further, which the whole-model
 * bounds do not. The whole-model bounds survive a change to every round
 * part's extents, which the median does not: a facet pass re-cuts each drum
 * at a new count, so its box grows or shrinks on the axes the cut reaches
 * while the hull's own bounds hold to the millimetre. The Commune Corvette
 * across #1044 read 0.8883 1.0000 0.9848 off its parts and moved all 33 of
 * them; off its bounds it is 1 1 1 and only the re-cut parts move (#1372).
 * A tie keeps the median, the reading this tool has always printed.
 */
function frame(before, after) {
  const afterByName = new Map(after.map((p) => [p.key, p]));
  const shared = before.filter((p) => afterByName.has(p.key));
  const medianScale = rootScale(before, after);
  const medianShift = medianAxis(
    shared.map((p) => {
      const a = box(p).centre;
      const b = box(afterByName.get(p.key)).centre;
      return [0, 1, 2].map((i) => b[i] - a[i] * medianScale[i]);
    })
  );
  const median = { basis: 'parts', scale: medianScale, shift: medianShift };
  median.n = moverCount(before, after, median.scale, median.shift);
  const wa = box(before);
  const wb = box(after);
  const wholeScale = [0, 1, 2].map((i) => (wa.extent[i] > 0 ? wb.extent[i] / wa.extent[i] : 1));
  const whole = {
    basis: 'bounds',
    scale: wholeScale,
    shift: [0, 1, 2].map((i) => wb.centre[i] - wa.centre[i] * wholeScale[i]),
  };
  whole.n = moverCount(before, after, whole.scale, whole.shift);
  return whole.n < median.n ? { ...whole, other: median } : { ...median, other: whole };
}

function report(beforePath, afterPath, label) {
  const rawBefore = readGlb(beforePath).parts;
  const rawAfter = readGlb(afterPath).parts;
  let b0 = yawOntoX(rawBefore);
  let a0 = yawOntoX(rawAfter);
  // What the bake's own rule did, before any square-plan search below.
  const autoYaw = { before: b0.yawed, after: a0.yawed };
  let before = keyed(b0.parts);
  let after = keyed(a0.parts);
  let squareNote = null;
  if (isSquare(rawBefore) || isSquare(rawAfter)) {
    // Every relative orientation the bake's coin toss can produce: either
    // file as it stands or turned the quarter the bake would have added.
    const alts = (raw, cur) => [cur, cur.yawed ? { parts: raw, yawed: false } : yawOntoX(raw, true)];
    let best = null;
    for (const b of alts(rawBefore, b0))
      for (const a of alts(rawAfter, a0)) {
        const kb = keyed(b.parts);
        const ka = keyed(a.parts);
        const { n } = frame(kb, ka);
        if (!best || n < best.n) best = { n, b, a, kb, ka };
      }
    const asIs = frame(before, after).n;
    if (best.n < asIs) {
      b0 = best.b;
      a0 = best.a;
      before = best.kb;
      after = best.ka;
      const turned = [b0.yawed ? 'before' : null, a0.yawed ? 'after' : null].filter(Boolean);
      squareNote = `square plan — the ${turned.join(' and ')} file turned a quarter, which agrees (${best.n} movers against ${asIs})`;
    } else {
      squareNote = `square plan — no other yaw agrees better (${asIs} movers as compared)`;
    }
  }
  const { scale, shift, basis, n: movers, other } = frame(before, after);
  const uniform = Math.max(...scale) / Math.min(...scale) - 1;

  console.log(label);
  console.log(`  parts   ${before.length} → ${after.length}`);
  console.log(
    `  tris    ${before.reduce((s, p) => s + p.tris, 0)} → ${after.reduce((s, p) => s + p.tris, 0)}`
  );
  if (autoYaw.before || autoYaw.after)
    console.log(
      `  yaw     ${autoYaw.before ? 'before' : ''}${autoYaw.before && autoYaw.after ? ' and ' : ''}${autoYaw.after ? 'after' : ''}` +
        ' drawn along Z — yawed onto +X as the bake does, before comparing'
    );
  if (squareNote) console.log(`  yaw     ${squareNote}`);
  const scaleNote =
    uniform < 1e-3
      ? '(uniform — divided out below)'
      : `⚠ not uniform, ${(uniform * 100).toFixed(2)}% apart: reproportioned, not rescaled`;
  console.log(`  scale   ${scale.map((v) => v.toFixed(4)).join('  ')}  ${scaleNote}`);
  if (basis === 'bounds')
    console.log(
      `  basis   whole-model bounds (${movers} movers); the parts' median read` +
        ` ${other.scale.map((v) => v.toFixed(4)).join('  ')} (${other.n} movers)`
    );

  const beforeByName = new Map(before.map((p) => [p.key, p]));
  const afterByName = new Map(after.map((p) => [p.key, p]));

  // The one translation the whole hull moved by — a port that centres a hull
  // the approved export left off-centre moves every part by the same vector,
  // which the bake and the runtime undo and which is therefore not shape.
  // `frame` measured it beside the scale, off the same basis.
  if (shift.some((v) => Math.abs(v) > 0.005))
    console.log(
      `  shift   ${shift.map((v) => v.toFixed(3)).join('  ')}  (whole hull, m — divided out below)`
    );

  // Material values, per material: a whole-file property, so it is reported
  // once here rather than repeated on every part a material happens to clad.
  const fb = finishesByName(before);
  const fa = finishesByName(after);
  const finishLines = [];
  for (const [name, was] of fb.byName) {
    const now = fa.byName.get(name);
    if (!now) continue; // gone or renamed — the part census below says so
    const moved = Object.keys(now)
      .filter((k) => was[k] !== now[k])
      .map((k) => `${k} ${was[k]}→${now[k]}`);
    if (moved.length) finishLines.push(`${name.padEnd(22)} ${moved.join(', ')}`);
  }
  for (const name of new Set([...fb.split, ...fa.split]))
    finishLines.push(
      `${name.padEnd(22)} ⚠ one name, two finishes in the ${fb.split.has(name) ? 'before' : 'after'} file`
    );
  if (finishLines.length)
    console.log(
      `  material ${finishLines.length} changed in value — the name matched, what it renders as did not:` +
        `\n    ${finishLines.join('\n    ')}`
    );

  const gone = before.filter((p) => !afterByName.has(p.key)).map((p) => p.key);
  const added = after.filter((p) => !beforeByName.has(p.key)).map((p) => p.key);
  if (gone.length) console.log(`  removed ${gone.length}: ${gone.join(' ')}`);
  if (added.length) console.log(`  added   ${added.length}: ${added.join(' ')}`);

  // Order is its own finding: check.mjs compares in order, so a reorder is a
  // real change to the file even when every part kept its shape.
  const beforeNames = before.map((p) => p.key);
  const afterNames = after.map((p) => p.key);
  const reordered = [];
  if (gone.length === 0 && added.length === 0) {
    beforeNames.forEach((n, i) => {
      if (afterNames[i] !== n) reordered.push(`[${i}] ${n} → ${afterNames[i]}`);
    });
  }
  if (reordered.length)
    console.log(`  reordered ${reordered.length}:\n    ${reordered.join('\n    ')}`);

  // What survives the root scale is shape. Reported in metres of the *after*
  // file, because that is the hull the reviewer is looking at.
  const moved = [];
  const recut = [];
  const reversed = [];
  const fine = [];
  for (const p of before) {
    const q = afterByName.get(p.key);
    if (!q) continue;
    const a = box(p);
    const b = box(q);
    const d = Math.max(
      ...[0, 1, 2].map((i) => Math.abs(b.extent[i] - a.extent[i] * scale[i])),
      ...[0, 1, 2].map((i) => Math.abs(b.centre[i] - shift[i] - a.centre[i] * scale[i]))
    );
    const note = [];
    if (p.tris !== q.tris) note.push(`tris ${p.tris}→${q.tris}`);
    if (p.material !== q.material) note.push(`material ${p.material}→${q.material}`);
    // The before part's surface under the root scale, per axis, so a press on
    // one axis (flagged above) reads as the root scale it is and not as every
    // part's area and centroid moving.
    const sa = surface(p, scale);
    const sb = surface(q);
    const areaA = sa.area;
    const areaPct = areaA > 0 ? ((sb.area - areaA) / areaA) * 100 : 0;
    if (Math.abs(areaPct) > 0.25)
      note.push(`area ${areaPct > 0 ? '+' : ''}${areaPct.toFixed(1)}%`);
    // The surface centroid, under the same scale and shift as the bounds. A
    // move here beyond what the bounds moved is a part re-laid inside its box.
    const cd = Math.max(...[0, 1, 2].map((i) => Math.abs(sb.centroid[i] - shift[i] - sa.centroid[i])));
    if (cd > 0.005 && cd > d + 0.005) note.push(`centroid ${cd.toFixed(3)} m`);
    // Only a part that has not moved is worth reading at the triangle: a moved
    // part's triangles are all elsewhere, and the move is the finding.
    if (p.tris === q.tris && d <= 0.005 && cd <= 0.005) {
      const t = triangleDiff(p, q, scale, shift);
      if (t.recut) recut.push(`${p.key} ${t.recut}/${t.total}`);
      if (t.reversed) reversed.push(`${p.key} ${t.reversed}/${t.total}`);
      if (t.minSep < 4 * t.floor) fine.push(`${p.key} ${(t.minSep * 1000).toFixed(1)} mm`);
    }
    if (d > 0.005 || note.length) moved.push({ name: p.key, d: Math.max(d, cd), note: note.join(', ') });
  }
  moved.sort((x, y) => y.d - x.d);

  if (recut.length)
    console.log(
      `  re-cut  ${recut.length} part${recut.length > 1 ? 's' : ''} triangulated differently at the same vertices` +
        ` (harmless on a flat cap, a normal-map change on a smooth face):\n    ${recut.join('  ')}`
    );
  if (reversed.length)
    console.log(
      `  winding ${reversed.length} part${reversed.length > 1 ? 's' : ''} with triangles in the opposite order` +
        ` — a reflection swapped for a rotation, or the reverse:\n    ${reversed.join('  ')}`
    );
  if (fine.length)
    console.log(
      `  fine    ${fine.length} part${fine.length > 1 ? 's' : ''} with distinct vertices within 20 mm of each other` +
        ` — the 5 mm merge behind the re-cut check has little margin there:\n    ${fine.join('  ')}`
    );
  if (!moved.length) {
    console.log('  shape   unchanged beyond the root scale and shift — every part is where it was');
    return;
  }
  console.log(`  shape   ${moved.length} of ${before.length} parts differ beyond the root scale and shift:`);
  for (const m of moved)
    console.log(`    ${m.name.padEnd(22)} ${m.d.toFixed(3)} m${m.note ? `  ${m.note}` : ''}`);
  console.log(
    '\n  A port transcribes; it does not decide. Every line above is a shape\n' +
      '  decision somebody made, and each one needs a reason in the PR or a fix.'
  );
}

// The command runs only when invoked; a test imports `triangleDiff` alone.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error('usage: node tools/hull-models/diff.mjs <slug> [<rev>]');
    console.error('       node tools/hull-models/diff.mjs <before.glb> <after.glb>');
    process.exit(2);
  }

  const scratch = mkdtempSync(join(tmpdir(), 'hull-diff-'));
  try {
    if (args.length === 2 && args.every((a) => a.endsWith('.glb') && existsSync(a))) {
      report(args[0], args[1], `${args[0]} → ${args[1]}`);
    } else {
      const slug = args[0].replace(/\.glb$/, '');
      const path = `${models}/${slug}.glb`;
      if (!existsSync(join(repo, path))) throw new Error(`${path}: no such model`);
      const rev = args[1] ?? lastRevTouching(path);
      report(extract(rev, path, scratch), join(repo, path), `${slug}: ${rev} → working tree`);
    }
  } catch (err) {
    // A reviewer runs this; a stack trace tells them nothing they can act on.
    console.error(`diff.mjs: ${err.message.trim().split('\n')[0]}`);
    process.exit(2);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
