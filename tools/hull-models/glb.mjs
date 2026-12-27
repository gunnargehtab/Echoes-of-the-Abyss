/**
 * Read a committed GLB back as what it is: named parts, each with its
 * material and its triangles in world space.
 *
 * Two things want this and neither can use three's GLTFLoader, which reads
 * through `fetch`, `self` and an image decoder Node does not have: the
 * round-trip check (check.mjs) compares a script's build against the file
 * it last wrote, and the outline step (tools/hull-maps/outlines.mjs) takes a
 * hull's plan section off the model that clads it. Every approved model is
 * GLTFExporter output — one buffer, float32 positions, indexed triangles,
 * no skins or morphs — so the parser is short, and it says so when handed
 * anything else rather than guessing. The one texture a model can carry,
 * the occlusion map kit.mjs `exportGlb` embeds (#1002), is read back too:
 * a part's `uv1` beside its positions, and the map itself decoded through
 * png.mjs, since the image is the one thing GLTFLoader could not have done
 * here either; so is a part's `uv0` and the trim sheet its materials are
 * tagged for (#1005), whose image lives apart from the file.
 *
 * `sceneParts` produces the same shape from a live three.js scene, which is
 * what makes a build and its file comparable at all.
 */
import { readFileSync } from 'node:fs';
import { decodeGray } from './png.mjs';

const MAGIC = 0x46546c67; // 'glTF'
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

/**
 * A material's *values*, as glTF carries them and with glTF's own defaults
 * filled in — an omitted `metallicFactor` is 1, not absent. The occlusion
 * map is not among them: it is baked per model from where that model's
 * parts stand, so one name carries it on the Bastion and not on the Turret
 * without being two finishes (finishes.mjs), and `readGlb` reports it on the
 * model instead. A name is not a
 * finish: #553's turret ports kept every material name and moved the values
 * under them (the Knights' `shadow_indigo` from #2C2244/0.25 to #3B2E5A/0.35,
 * emissive strengths written at 1 over files carrying 0.8 to 2.4), and every
 * tool that compared materials by name alone read that as no change (#646).
 * Colour is linear here, as the file has it; `diff.mjs` renders it sRGB.
 */
function finishOf(m) {
  const pbr = m.pbrMetallicRoughness ?? {};
  const base = pbr.baseColorFactor ?? [1, 1, 1, 1];
  return {
    colour: base.slice(0, 3),
    opacity: base[3] ?? 1,
    metalness: pbr.metallicFactor ?? 1,
    roughness: pbr.roughnessFactor ?? 1,
    emissive: m.emissiveFactor ?? [0, 0, 0],
    strength: m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
    doubleSided: m.doubleSided === true,
    alpha: m.alphaMode ?? 'OPAQUE',
  };
}

/**
 * Whether a finish hides what is under it. A part alpha-blended at under
 * half opacity is more see-through than not — the Sounding Spire's
 * `heat_shimmer_sheath` at six percent, the Spore Veil's gill haze at
 * sixteen — and a top-down reading that counts it solid reports the lamp
 * under it as hidden when the chart shows the lamp through it (#894: the
 * Spire's `crystal_core`, its largest light in the conn view, read as 0 m²
 * from above). The bake blends such a part at its own opacity; this is the
 * same rule for the readers that cannot blend, `topDown` and the resting
 * measure in kit.mjs `lightAudit`, and it lives here so the two agree. A
 * MASK cutout is solid where it is drawn, so only BLEND is read.
 */
const TRANSLUCENT = 0.5;
export const occludes = (finish) =>
  !(finish && finish.alpha === 'BLEND' && finish.opacity < TRANSLUCENT);

/**
 * A part: `{ name, material, finish, tris, positions, normals, mirrored }` —
 * `material` the name, `finish` the values behind it — positions 9 floats a
 * triangle, world space; `normals` the file's own normal at each of those
 * corners, world space and unit length, or null when a primitive carries
 * none; `mirrored` when the node's transform has a negative determinant (a
 * reflection, the Spire's `frame_blade_l`), which turns every triangle's
 * winding round, so a reader taking a normal off the winding has to turn it
 * back; `uv1` the second UV set at each corner, 2 floats a corner, or null
 * where the primitive carries none — the occlusion map's layout (#1002);
 * `uv0` the first the same way — the trim sheet's layout where a script
 * laid one (#1005), and whatever the primitive carried otherwise.
 *
 * The model is `{ name, parts, occlusion, trim }`: `occlusion` null, or the
 * map decoded — `{ width, height, pixels, texCoord, strength, materials }`,
 * `materials` the names that carry it; `trim` null, or `{ sheet, materials }`,
 * the navy's sheet the tagged materials are laid out for (the image itself
 * is not in the file; sheets.mjs). Two occlusion images, or an image that
 * is not an embedded PNG, is refused: kit.mjs writes one, and a reader
 * guessing at another tool's file is how a drift goes unread.
 *
 * The stored normals are what the conn view lights a hull by
 * (`rosterModels.ts` keeps the file's own), and a buffer can change under
 * triangles that do not. check.mjs compares them since #911; until then it
 * read positions only.
 */
export function readGlb(path) {
  const buf = readFileSync(path);
  if (buf.readUInt32LE(0) !== MAGIC || buf.readUInt32LE(4) !== 2)
    throw new Error(`${path}: not a glTF 2 binary`);
  let off = 12;
  let json = null;
  let bin = null;
  while (off < buf.length) {
    const len = buf.readUInt32LE(off);
    const type = buf.readUInt32LE(off + 4);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (type === CHUNK_JSON) json = JSON.parse(body.toString('utf8'));
    else if (type === CHUNK_BIN) bin = body;
    off += 8 + len;
  }
  if (!json || !bin) throw new Error(`${path}: missing JSON or BIN chunk`);

  const accessor = (i) => {
    const a = json.accessors[i];
    const bv = json.bufferViews[a.bufferView];
    const start = bin.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const Ctor = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[
      a.componentType
    ];
    if (!Ctor) throw new Error(`${path}: accessor ${i} has component type ${a.componentType}`);
    if (bv.byteStride && bv.byteStride !== n * Ctor.BYTES_PER_ELEMENT)
      throw new Error(`${path}: interleaved accessor ${i} — not GLTFExporter output`);
    return { data: new Ctor(bin.buffer, start, a.count * n), n, count: a.count };
  };

  // Node world matrices, column-major like glTF and three.
  const world = new Array(json.nodes.length);
  const compose = (n) => {
    if (n.matrix) return n.matrix.slice();
    const [tx, ty, tz] = n.translation ?? [0, 0, 0];
    const [qx, qy, qz, qw] = n.rotation ?? [0, 0, 0, 1];
    const [sx, sy, sz] = n.scale ?? [1, 1, 1];
    const xx = qx * qx,
      yy = qy * qy,
      zz = qz * qz;
    const xy = qx * qy,
      xz = qx * qz,
      yz = qy * qz,
      wx = qw * qx,
      wy = qw * qy,
      wz = qw * qz;
    return [
      (1 - 2 * (yy + zz)) * sx,
      2 * (xy + wz) * sx,
      2 * (xz - wy) * sx,
      0,
      2 * (xy - wz) * sy,
      (1 - 2 * (xx + zz)) * sy,
      2 * (yz + wx) * sy,
      0,
      2 * (xz + wy) * sz,
      2 * (yz - wx) * sz,
      (1 - 2 * (xx + yy)) * sz,
      0,
      tx,
      ty,
      tz,
      1,
    ];
  };
  const mul = (a, b) => {
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  };
  const walk = (i, parent) => {
    const m = compose(json.nodes[i]);
    world[i] = parent ? mul(parent, m) : m;
    for (const c of json.nodes[i].children ?? []) walk(c, world[i]);
  };
  for (const i of json.scenes[json.scene ?? 0].nodes) walk(i, null);

  const parts = [];
  json.nodes.forEach((node, i) => {
    if (node.mesh === undefined) return;
    const m = world[i];
    const nm = normalMatrix(m);
    const mesh = json.meshes[node.mesh];
    const out = [];
    let normals = [];
    let uv1 = [];
    let uv0 = [];
    let material = null;
    let finish = null;
    for (const prim of mesh.primitives) {
      if (prim.mode !== undefined && prim.mode !== 4)
        throw new Error(`${path}: ${node.name} is not a triangle list`);
      const pos = accessor(prim.attributes.POSITION);
      const nrm = prim.attributes.NORMAL !== undefined ? accessor(prim.attributes.NORMAL) : null;
      if (!nrm) normals = null;
      const uvs =
        prim.attributes.TEXCOORD_1 !== undefined ? accessor(prim.attributes.TEXCOORD_1) : null;
      if (!uvs) uv1 = null;
      const uvs0 =
        prim.attributes.TEXCOORD_0 !== undefined ? accessor(prim.attributes.TEXCOORD_0) : null;
      if (!uvs0) uv0 = null;
      const idx = prim.indices !== undefined ? accessor(prim.indices).data : null;
      const count = idx ? idx.length : pos.count;
      for (let k = 0; k < count; k++) {
        const v = idx ? idx[k] : k;
        const x = pos.data[v * 3],
          y = pos.data[v * 3 + 1],
          z = pos.data[v * 3 + 2];
        out.push(
          m[0] * x + m[4] * y + m[8] * z + m[12],
          m[1] * x + m[5] * y + m[9] * z + m[13],
          m[2] * x + m[6] * y + m[10] * z + m[14]
        );
        if (uv1) uv1.push(uvs.data[v * 2], uvs.data[v * 2 + 1]);
        if (uv0) uv0.push(uvs0.data[v * 2], uvs0.data[v * 2 + 1]);
        if (normals) {
          const nx = nrm.data[v * 3],
            ny = nrm.data[v * 3 + 1],
            nz = nrm.data[v * 3 + 2];
          const wx = nm[0] * nx + nm[3] * ny + nm[6] * nz;
          const wy = nm[1] * nx + nm[4] * ny + nm[7] * nz;
          const wz = nm[2] * nx + nm[5] * ny + nm[8] * nz;
          const len = Math.hypot(wx, wy, wz) || 1;
          normals.push(wx / len, wy / len, wz / len);
        }
      }
      if (material === null && prim.material !== undefined) {
        material = json.materials[prim.material].name;
        finish = finishOf(json.materials[prim.material]);
      }
    }
    parts.push({
      name: node.name,
      material,
      finish,
      tris: out.length / 9,
      positions: Float32Array.from(out),
      normals: normals && Float32Array.from(normals),
      uv1: uv1 && Float32Array.from(uv1),
      uv0: uv0 && Float32Array.from(uv0),
      mirrored: det3(m) < 0,
    });
  });
  // Every node, mesh or not, in the file's order: where it stands in the
  // world and the extras it carries. A part's shape is in `parts`; this is
  // the rest of what a runtime reads off a node — an empty node that marks
  // where silt falls from, a pivot a fitting sways about, a start height
  // written in `userData` (the arch's `sift_*`, `hang_*` and `fall_*`,
  // asset-prompts-3d.md Block 4b). Nothing in `parts` holds those, so
  // check.mjs compares this list too (#1637).
  const nodes = json.nodes.map((node, i) => ({
    name: node.name ?? null,
    at: [world[i][12], world[i][13], world[i][14]],
    extras: node.extras ?? null,
  }));
  return {
    name: json.nodes[json.scenes[json.scene ?? 0].nodes[0]]?.name ?? null,
    parts,
    nodes,
    occlusion: mapOf(json, bin, path, 'occlusion', (m) => m.occlusionTexture),
    trim: trimOf(
      (json.materials ?? []).map((m) => [m.name, m.extras?.trim]),
      path
    ),
  };
}

/**
 * The trim sheet a file's materials are laid out for (#1005): `{ sheet,
 * materials }` from each material's `extras.trim`, or null when none is
 * tagged. One sheet a file: a navy has one, and a model is one navy's.
 */
function trimOf(tags, path) {
  const tagged = tags.filter(([, tag]) => tag);
  if (tagged.length === 0) return null;
  const sheets = new Set(tagged.map(([, tag]) => tag));
  if (sheets.size !== 1)
    throw new Error(`${path}: materials tagged for ${sheets.size} trim sheets — a model has one`);
  return { sheet: [...sheets][0], materials: tagged.map(([name]) => name) };
}

/**
 * The map the file's materials name in one slot, decoded, or null when none
 * does: `ref` reads a material's reference in that slot (`occlusionTexture`,
 * or `baseColorTexture` under `pbrMetallicRoughness`).
 */
function mapOf(json, bin, path, kind, ref) {
  const carrying = (json.materials ?? []).filter((m) => ref(m));
  if (carrying.length === 0) return null;
  const refs = new Set(carrying.map((m) => ref(m).index));
  if (refs.size !== 1)
    throw new Error(`${path}: ${refs.size} ${kind} textures — kit.mjs writes one`);
  const texture = json.textures[[...refs][0]];
  const image = json.images[texture.source];
  if (image.bufferView === undefined || image.mimeType !== 'image/png')
    throw new Error(`${path}: the ${kind} image is not an embedded PNG`);
  const bv = json.bufferViews[image.bufferView];
  const start = bin.byteOffset + (bv.byteOffset ?? 0);
  const { width, height, pixels } = decodeGray(Buffer.from(bin.buffer, start, bv.byteLength));
  const texCoords = new Set(carrying.map((m) => ref(m).texCoord ?? 0));
  const strengths = new Set(carrying.map((m) => ref(m).strength ?? 1));
  if (texCoords.size !== 1 || strengths.size !== 1)
    throw new Error(`${path}: the ${kind} map is named at more than one texCoord or strength`);
  return {
    width,
    height,
    pixels,
    texCoord: [...texCoords][0],
    strength: [...strengths][0],
    materials: carrying.map((m) => m.name),
  };
}

/** The determinant of a column-major 4×4's upper 3×3: the sign of its handedness. */
const det3 = (m) =>
  m[0] * (m[5] * m[10] - m[9] * m[6]) -
  m[4] * (m[1] * m[10] - m[9] * m[2]) +
  m[8] * (m[1] * m[6] - m[5] * m[2]);

/**
 * The inverse transpose of a column-major 4×4's upper 3×3, column-major 3×3,
 * as three's `Matrix3.getNormalMatrix` takes it: a normal goes through the
 * cofactors, not the matrix, or a non-uniform scale tilts it off its face.
 * The division by the determinant is kept for its sign — a reflection's
 * normals come out reflected, as the renderer draws them, rather than
 * turned inside out; the caller normalises, so the magnitude does not matter.
 */
function normalMatrix(m) {
  const d = det3(m) || 1;
  return [
    (m[5] * m[10] - m[9] * m[6]) / d,
    (m[8] * m[6] - m[4] * m[10]) / d,
    (m[4] * m[9] - m[8] * m[5]) / d,
    (m[9] * m[2] - m[1] * m[10]) / d,
    (m[0] * m[10] - m[8] * m[2]) / d,
    (m[8] * m[1] - m[0] * m[9]) / d,
    (m[1] * m[6] - m[5] * m[2]) / d,
    (m[4] * m[2] - m[0] * m[6]) / d,
    (m[0] * m[5] - m[4] * m[1]) / d,
  ];
}

/**
 * A linear colour as the sRGB hex a person authored. glTF carries colour
 * linear, `kit.mjs`'s `hex()` converts on the way in, and a reviewer holding
 * the design doc is looking for `#2C2244` — so the report converts back
 * rather than printing five decimals of linear.
 */
export function srgbHex(rgb) {
  const channel = (c) => {
    const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${rgb.map(channel).join('').toUpperCase()}`;
}

/**
 * A finish rendered the way it is reported — and compared in exactly that
 * form, so that every line printed shows a difference the reader can see and
 * nothing below the printed precision is reported at all. A float that
 * survived a JSON round-trip a bit-width apart is not a material change.
 * `diff.mjs` reports in it and `check.mjs` compares in it, so the round-trip
 * check and the reader agree on what counts as a finish moving (#888).
 */
export function finishFields(f) {
  return {
    colour: srgbHex(f.colour),
    metalness: f.metalness.toFixed(3),
    roughness: f.roughness.toFixed(3),
    emissive: srgbHex(f.emissive),
    strength: f.strength.toFixed(3),
    opacity: f.opacity.toFixed(3),
    'two-sided': String(f.doubleSided),
    alpha: f.alpha,
  };
}

/** The same shape from a live three.js scene, in the order the meshes were added. */
export function sceneParts(root) {
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const pos = g.attributes.position;
    const nrm = g.attributes.normal ?? null;
    const uvs = g.attributes.uv1 ?? null;
    const uvs0 = g.attributes.uv ?? null;
    const idx = g.index;
    const count = idx ? idx.count : pos.count;
    const out = new Float32Array(count * 3);
    const normals = nrm ? new Float32Array(count * 3) : null;
    const uv1 = uvs ? new Float32Array(count * 2) : null;
    const uv0 = uvs0 ? new Float32Array(count * 2) : null;
    const m = o.matrixWorld.elements;
    const nm = normalMatrix(m);
    for (let k = 0; k < count; k++) {
      const v = idx ? idx.getX(k) : k;
      const x = pos.getX(v),
        y = pos.getY(v),
        z = pos.getZ(v);
      out[k * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
      out[k * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      out[k * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      if (normals) {
        const nx = nrm.getX(v),
          ny = nrm.getY(v),
          nz = nrm.getZ(v);
        const wx = nm[0] * nx + nm[3] * ny + nm[6] * nz;
        const wy = nm[1] * nx + nm[4] * ny + nm[7] * nz;
        const wz = nm[2] * nx + nm[5] * ny + nm[8] * nz;
        const len = Math.hypot(wx, wy, wz) || 1;
        normals[k * 3] = wx / len;
        normals[k * 3 + 1] = wy / len;
        normals[k * 3 + 2] = wz / len;
      }
      if (uv1) {
        uv1[k * 2] = uvs.getX(v);
        uv1[k * 2 + 1] = uvs.getY(v);
      }
      if (uv0) {
        uv0[k * 2] = uvs0.getX(v);
        uv0[k * 2 + 1] = uvs0.getY(v);
      }
    }
    const mat = o.material;
    parts.push({
      name: o.name,
      material: mat?.name ?? null,
      // The same record the file side reads, off the live material — three's
      // own defaults, and `side === 2` is THREE.DoubleSide without importing
      // three into a parser that deliberately has no dependency on it.
      finish: mat
        ? {
            colour: mat.color?.toArray() ?? [1, 1, 1],
            opacity: mat.opacity ?? 1,
            metalness: mat.metalness ?? 1,
            roughness: mat.roughness ?? 1,
            emissive: mat.emissive?.toArray() ?? [0, 0, 0],
            strength: mat.emissiveIntensity ?? 1,
            doubleSided: mat.side === 2,
            // GLTFExporter's own mapping: transparent is BLEND, a cutout MASK.
            alpha: mat.transparent ? 'BLEND' : mat.alphaTest > 0 ? 'MASK' : 'OPAQUE',
          }
        : null,
      tris: count / 3,
      positions: out,
      normals,
      uv1,
      uv0,
      mirrored: o.matrixWorld.determinant() < 0,
    });
  });
  // A live scene carries no map: the bake is the export's, so `occlusion`
  // is a file's field and null here. The trim tag is on the live materials
  // once trim.mjs has laid the scene out, and read the way the file's is.
  const tags = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material])
      tags.push([m?.name ?? null, m?.userData?.trim]);
  });
  return { name: root.name, parts, occlusion: null, trim: trimOf(tags, root.name) };
}

/**
 * The nearest point on any of `parts` to `point`: `{ point, normal,
 * distance, part }`, the normal the triangle's own by its winding, turned
 * back on a mirrored part, so it faces out of a closed primitive whatever
 * side of the surface `point` is on. A part `occludes` reads false on is
 * skipped, as `topDown` skips it: a bud cannot rest on a haze.
 *
 * Ericson, *Real-Time Collision Detection* §5.1.5, region by region. Every
 * triangle is tried; a lamp's fifty vertices against a hull's ten
 * thousand triangles is a few million tests and well under a second, and a
 * builder seating one lamp asks once.
 */
export function closestPoint(parts, [px, py, pz], { skip = null } = {}) {
  let best = Infinity;
  let hit = null;
  for (const part of Array.isArray(parts) ? parts : [parts]) {
    if (part === skip || !occludes(part.finish)) continue;
    const a = part.positions;
    for (let t = 0; t < a.length; t += 9) {
      // The triangle's box first: a corner further than the best so far on
      // any axis cannot hold a nearer point.
      const r = Math.sqrt(best);
      if (
        Math.min(a[t], a[t + 3], a[t + 6]) > px + r ||
        Math.max(a[t], a[t + 3], a[t + 6]) < px - r ||
        Math.min(a[t + 1], a[t + 4], a[t + 7]) > py + r ||
        Math.max(a[t + 1], a[t + 4], a[t + 7]) < py - r ||
        Math.min(a[t + 2], a[t + 5], a[t + 8]) > pz + r ||
        Math.max(a[t + 2], a[t + 5], a[t + 8]) < pz - r
      )
        continue;
      const q = closestOnTriangle(px, py, pz, a, t);
      const d = (px - q[0]) ** 2 + (py - q[1]) ** 2 + (pz - q[2]) ** 2;
      if (d < best) {
        best = d;
        hit = { point: q, part, t };
      }
    }
  }
  if (!hit) return null;
  const { part, t } = hit;
  return { point: hit.point, normal: windingNormal(part, t), distance: Math.sqrt(best), part };
}

/**
 * The highest point of any of `parts` straight under (x, z), as `topDown`
 * would read the cell — `{ point, normal, part }` with the triangle's
 * outward normal as `closestPoint` gives it — or null when nothing lies at
 * that station. What a lamp laid on a plate rests on: the plate's facet
 * under its own station, not the nearest facet, which from a station a
 * metre over a slope is downhill of it.
 */
export function topAt(parts, x, z) {
  let best = -Infinity;
  let hit = null;
  for (const part of Array.isArray(parts) ? parts : [parts]) {
    if (!occludes(part.finish)) continue;
    const a = part.positions;
    for (let t = 0; t < a.length; t += 9) {
      const x0 = a[t],
        y0 = a[t + 1],
        z0 = a[t + 2];
      const x1 = a[t + 3],
        y1 = a[t + 4],
        z1 = a[t + 5];
      const x2 = a[t + 6],
        y2 = a[t + 7],
        z2 = a[t + 8];
      const det = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0);
      if (Math.abs(det) < 1e-12) continue;
      const l1 = ((x - x0) * (z2 - z0) - (x2 - x0) * (z - z0)) / det;
      const l2 = ((x1 - x0) * (z - z0) - (x - x0) * (z1 - z0)) / det;
      const l0 = 1 - l1 - l2;
      if (l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9) continue;
      const y = l0 * y0 + l1 * y1 + l2 * y2;
      if (y > best) {
        best = y;
        hit = { part, t, point: [x, y, z] };
      }
    }
  }
  if (!hit) return null;
  return { point: hit.point, normal: windingNormal(hit.part, hit.t), part: hit.part };
}

/**
 * The outermost solid point of `parts` on the beam line through `(x, y)`,
 * on the side `sgn` (+1 starboard, -1 port), or null when the line passes
 * none of them: `topAt` turned on its side. What a fixture hung on a flank
 * rests on — a rivet, a plate-edge lamp — keeping its station on the row
 * where the nearest facet would slide it along the pitch (#1369). A hit at
 * or across the centreline is not on that side and does not count, so a
 * port plate handed to a starboard call is never seated on from inside.
 */
export function beamAt(parts, x, y, sgn) {
  let best = 0;
  let hit = null;
  for (const part of Array.isArray(parts) ? parts : [parts]) {
    if (!occludes(part.finish)) continue;
    const a = part.positions;
    for (let t = 0; t < a.length; t += 9) {
      const x0 = a[t],
        y0 = a[t + 1],
        z0 = a[t + 2];
      const x1 = a[t + 3],
        y1 = a[t + 4],
        z1 = a[t + 5];
      const x2 = a[t + 6],
        y2 = a[t + 7],
        z2 = a[t + 8];
      const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(det) < 1e-12) continue;
      const l1 = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / det;
      const l2 = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / det;
      const l0 = 1 - l1 - l2;
      if (l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9) continue;
      const z = l0 * z0 + l1 * z1 + l2 * z2;
      if (sgn * z > best) {
        best = sgn * z;
        hit = { part, t, point: [x, y, z] };
      }
    }
  }
  if (!hit) return null;
  return { point: hit.point, normal: windingNormal(hit.part, hit.t), part: hit.part };
}

/** A triangle's unit normal by its winding, turned back on a mirrored part. */
function windingNormal(part, t) {
  const a = part.positions;
  const ux = a[t + 3] - a[t],
    uy = a[t + 4] - a[t + 1],
    uz = a[t + 5] - a[t + 2];
  const vx = a[t + 6] - a[t],
    vy = a[t + 7] - a[t + 1],
    vz = a[t + 8] - a[t + 2];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const len = Math.hypot(...n) || 1;
  const sgn = part.mirrored ? -1 : 1;
  return n.map((c) => (sgn * c) / len);
}

/**
 * How far `part` stands from the rest of the model: the least distance
 * between its surface and any other solid part's, and nothing at all when
 * the two meet — an edge of one crossing a face of the other, or a vertex
 * of `part` inside the other (a throat sealed in a crystal, a cone's base
 * sunk in its horn). The distance between two triangle meshes that do not
 * meet is taken at a vertex against a face, either way round; the
 * edge-against-edge case a box corner over a plate's rim can make is not
 * tried, so a gap can read a little long there and never short, which is
 * the safe way round for a warning.
 *
 * The inside test is ray parity straight up, which is right for a closed
 * primitive and undefined for an open shell — a cowl, an open rim — where
 * a vertex under it counts as inside and its lamp as resting. That is the
 * lamp-under-a-deck case, which `topDown` already names. `closedOnly` skips
 * the test against a part that is not closed (`isClosed`), so an open shell
 * is measured by its surface alone: contacts.mjs asks it, since a dome under
 * a curved plate read as meeting the plate 0.44 m above it (#1373).
 */
export function gapBetween(part, parts, { skip = part, closedOnly = false } = {}) {
  const { min, max } = boundsOf(part);
  const a = part.positions;
  let best = Infinity;
  for (const q of Array.isArray(parts) ? parts : [parts]) {
    if (q === skip || !occludes(q.finish)) continue;
    const qb = boundsOf(q);
    const r = Math.sqrt(best);
    if (qb.min.some((c, i) => c > max[i] + r) || qb.max.some((c, i) => c < min[i] - r)) continue;
    const b = q.positions;
    // A vertex of the part inside the other: the part is sunk in it.
    for (let i = 0; i < a.length; i += 3)
      if (
        a[i] >= qb.min[0] &&
        a[i] <= qb.max[0] &&
        a[i + 2] >= qb.min[2] &&
        a[i + 2] <= qb.max[2] &&
        a[i + 1] >= qb.min[1] &&
        a[i + 1] <= qb.max[1] &&
        (!closedOnly || isClosed(q)) &&
        inside(b, a[i], a[i + 1], a[i + 2])
      )
        return 0;
    // An edge of either crossing a face of the other: the two meet.
    for (let t = 0; t < a.length; t += 9)
      for (let u = 0; u < b.length; u += 9)
        if (
          Math.min(a[t], a[t + 3], a[t + 6]) <= Math.max(b[u], b[u + 3], b[u + 6]) &&
          Math.max(a[t], a[t + 3], a[t + 6]) >= Math.min(b[u], b[u + 3], b[u + 6]) &&
          Math.min(a[t + 1], a[t + 4], a[t + 7]) <= Math.max(b[u + 1], b[u + 4], b[u + 7]) &&
          Math.max(a[t + 1], a[t + 4], a[t + 7]) >= Math.min(b[u + 1], b[u + 4], b[u + 7]) &&
          Math.min(a[t + 2], a[t + 5], a[t + 8]) <= Math.max(b[u + 2], b[u + 5], b[u + 8]) &&
          Math.max(a[t + 2], a[t + 5], a[t + 8]) >= Math.min(b[u + 2], b[u + 5], b[u + 8]) &&
          (edgesCross(a, t, b, u) || edgesCross(b, u, a, t))
        )
          return 0;
    // Apart: the nearest vertex to a face, either way round.
    const near = (from, to) => {
      for (let i = 0; i < from.length; i += 3) {
        const hit = closestPoint({ positions: to, finish: null, mirrored: false }, [
          from[i],
          from[i + 1],
          from[i + 2],
        ]);
        if (hit && hit.distance ** 2 < best) best = hit.distance ** 2;
      }
    };
    near(a, b);
    near(b, a);
  }
  return Math.sqrt(best);
}

/** Whether any edge of triangle `t` of `a` passes through triangle `u` of `b`. */
function edgesCross(a, t, b, u) {
  for (let e = 0; e < 3; e++) {
    const i = t + e * 3;
    const j = t + ((e + 1) % 3) * 3;
    if (segmentHits(a[i], a[i + 1], a[i + 2], a[j], a[j + 1], a[j + 2], b, u)) return true;
  }
  return false;
}

/** Möller–Trumbore, the segment from p to q against triangle `u` of `b`. */
function segmentHits(px, py, pz, qx, qy, qz, b, u) {
  const dx = qx - px,
    dy = qy - py,
    dz = qz - pz;
  const e1x = b[u + 3] - b[u],
    e1y = b[u + 4] - b[u + 1],
    e1z = b[u + 5] - b[u + 2];
  const e2x = b[u + 6] - b[u],
    e2y = b[u + 7] - b[u + 1],
    e2z = b[u + 8] - b[u + 2];
  const hx = dy * e2z - dz * e2y,
    hy = dz * e2x - dx * e2z,
    hz = dx * e2y - dy * e2x;
  const det = e1x * hx + e1y * hy + e1z * hz;
  if (Math.abs(det) < 1e-12) return false;
  const inv = 1 / det;
  const sx = px - b[u],
    sy = py - b[u + 1],
    sz = pz - b[u + 2];
  const v = (sx * hx + sy * hy + sz * hz) * inv;
  if (v < 0 || v > 1) return false;
  const cx = sy * e1z - sz * e1y,
    cy = sz * e1x - sx * e1z,
    cz = sx * e1y - sy * e1x;
  const w = (dx * cx + dy * cy + dz * cz) * inv;
  if (w < 0 || v + w > 1) return false;
  const s = (e2x * cx + e2y * cy + e2z * cz) * inv;
  return s >= 0 && s <= 1;
}

const closedCache = new WeakMap();

/**
 * Whether a part's surface is closed: every edge, its ends welded to a
 * hundredth of a millimetre, shared by exactly two triangles. A primitive's
 * seams and cap rims repeat a vertex at one place, so the weld is by
 * position, not index; an open-ended tube, a shell or a ring reads open.
 */
export function isClosed(part) {
  const a = part.positions;
  if (closedCache.has(a)) return closedCache.get(a);
  const key = (i) =>
    `${Math.round(a[i] * 1e5)},${Math.round(a[i + 1] * 1e5)},${Math.round(a[i + 2] * 1e5)}`;
  const edges = new Map();
  for (let t = 0; t < a.length; t += 9) {
    const ks = [key(t), key(t + 3), key(t + 6)];
    // A pole's triangle collapses to a line: its two live edges lie on a
    // real one, and counted they would read every capsule and lathe open.
    if (ks[0] === ks[1] || ks[1] === ks[2] || ks[2] === ks[0]) continue;
    for (let e = 0; e < 3; e++) {
      const [u, v] = [ks[e], ks[(e + 1) % 3]];
      const k = u < v ? `${u}|${v}` : `${v}|${u}`;
      edges.set(k, (edges.get(k) ?? 0) + 1);
    }
  }
  let yes = edges.size > 0;
  for (const n of edges.values()) if (n !== 2) yes = false;
  closedCache.set(a, yes);
  return yes;
}

/**
 * What is wrong with a closed part's winding, or null when it faces out:
 * every edge run once each way, and the volume each of its shells encloses
 * positive once a mirrored node's flip is counted, as three counts it (a
 * world matrix with a negative determinant culls the other face).
 * seabed.mjs `closedOutward` is the same rule on a live geometry, run by
 * the drift jelly on its own parts (#1837); this runs it on every committed
 * file (#2187).
 *
 * `isClosed` counts an edge's triangles and not their direction, so a facet
 * turned inward still reads closed, and so does a part wound inside out
 * whole. Both cost a single-sided material its outer face: the wells of
 * `factions/hadron.mjs` `wellPlate` lost their far walls to three's
 * `ExtrudeGeometry`, which rights a hole's winding only when it reverses the
 * outline, and the Verger's swept keel faced in from end to end. The sign is
 * taken shell by shell, since one part can hold several (a comb jelly's
 * twelve combs), and a small shell inside out beside a large one facing out
 * would leave the part's sum positive. A shell facing in is a fault even as
 * a cavity, which nothing ever sees from inside. An open part has no inside
 * to face away from, so it is not judged: null.
 */
export function windingFault(part) {
  if (!isClosed(part)) return null;
  const a = part.positions;
  const key = (i) =>
    `${Math.round(a[i] * 1e5)},${Math.round(a[i + 1] * 1e5)},${Math.round(a[i + 2] * 1e5)}`;
  const ids = new Map();
  const id = (k) => {
    if (!ids.has(k)) ids.set(k, ids.size);
    return ids.get(k);
  };
  const runs = new Map();
  const parent = [];
  const root = (v) => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  const kept = [];
  for (let t = 0; t < a.length; t += 9) {
    const ks = [key(t), key(t + 3), key(t + 6)];
    // A pole's collapsed triangle, skipped as `isClosed` skips it.
    if (ks[0] === ks[1] || ks[1] === ks[2] || ks[2] === ks[0]) continue;
    for (let e = 0; e < 3; e++) {
      const run = `${ks[e]}|${ks[(e + 1) % 3]}`;
      runs.set(run, (runs.get(run) ?? 0) + 1);
    }
    const [u, v, w] = ks.map(id);
    for (const x of [u, v, w]) if (parent[x] === undefined) parent[x] = x;
    parent[root(u)] = root(v);
    parent[root(v)] = root(w);
    kept.push([t, u]);
  }
  // Closed means two triangles an edge, so an edge run twice one way is run
  // no times the other: one entry here per edge two facets disagree on.
  let twice = 0;
  for (const n of runs.values()) if (n !== 1) twice++;
  if (twice) return `${twice} edge${twice > 1 ? 's' : ''} run twice the same way: a facet faces in`;
  const shells = new Map();
  for (const [t, u] of kept) {
    const shell = root(u);
    const six =
      a[t] * (a[t + 4] * a[t + 8] - a[t + 5] * a[t + 7]) -
      a[t + 1] * (a[t + 3] * a[t + 8] - a[t + 5] * a[t + 6]) +
      a[t + 2] * (a[t + 3] * a[t + 7] - a[t + 4] * a[t + 6]);
    const s = shells.get(shell) ?? { six: 0, tris: 0 };
    s.six += six;
    s.tris++;
    shells.set(shell, s);
  }
  const sign = part.mirrored ? -1 : 1;
  const inward = [...shells.values()].filter(({ six }) => !(sign * six > 0));
  if (!inward.length) return null;
  const volume = (sign * inward[0].six) / 6;
  if (shells.size === 1) return `wound inside out, enclosing ${volume.toFixed(3)} m³`;
  return (
    `${inward.length} of ${shells.size} shells wound inside out, the first of ` +
    `${inward[0].tris} triangles enclosing ${volume.toFixed(3)} m³`
  );
}

/**
 * Which side of the plan line from a to b the point p lies on: positive to
 * one side, negative to the other, never zero. A point on the line takes the
 * side a step toward +x would land it on, and toward +z when the line runs
 * along x, so one point has one answer at every edge. The ends are put in one
 * order first: the two triangles that share an edge then work the same
 * floats, and cannot both claim the point or both refuse it.
 */
function planSide(ax, az, bx, bz, px, pz) {
  const turned = ax > bx || (ax === bx && az > bz);
  if (turned) [ax, az, bx, bz] = [bx, bz, ax, az];
  const e = (bx - ax) * (pz - az) - (bz - az) * (px - ax) || az - bz || bx - ax;
  return turned ? -e : e;
}

/**
 * Ray parity straight up from (x, y, z) through the triangles of `b`.
 *
 * A triangle's plan is half-open (`planSide`), so a ray up an edge crosses
 * one of the two triangles that share it, and a ray up a vertex one of the
 * fan round it. With the bounds taken inclusively each counted the
 * crossing: one crossing read as two, and a vertex outside a part read as
 * inside it or one inside as outside. contacts.mjs listed twelve pairs that
 * way that stand 0.23 to 9.7 m apart, three of them on the Reed and the
 * Sower (#2193).
 *
 * Not held where three writes one place as two floats: a full turn's seam,
 * one copy at x 0 and the other 1.5e-14 m off it at r 60; one pole of a
 * sphere and both of a capsule, each a ring 1e-16 m across. The two
 * triangles there do not work the same floats, a ray between the copies
 * can count neither, or several at a capsule's lower pole, and a vertex on
 * it can read wrong. The library's 15,166
 * pairs are the same with the ray moved 2e-6 m to one side, so no pair
 * turns on such a vertex today.
 */
function inside(b, x, y, z) {
  let crossings = 0;
  for (let u = 0; u < b.length; u += 9) {
    const x0 = b[u],
      y0 = b[u + 1],
      z0 = b[u + 2];
    const x1 = b[u + 3],
      y1 = b[u + 4],
      z1 = b[u + 5];
    const x2 = b[u + 6],
      y2 = b[u + 7],
      z2 = b[u + 8];
    const det = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0);
    if (Math.abs(det) < 1e-12) continue;
    const s0 = planSide(x0, z0, x1, z1, x, z);
    const s1 = planSide(x1, z1, x2, z2, x, z);
    const s2 = planSide(x2, z2, x0, z0, x, z);
    if (det > 0 ? s0 < 0 || s1 < 0 || s2 < 0 : s0 > 0 || s1 > 0 || s2 > 0) continue;
    // Barycentrics in plan, as `topDown` takes them, for the height alone.
    const l1 = ((x - x0) * (z2 - z0) - (x2 - x0) * (z - z0)) / det;
    const l2 = ((x1 - x0) * (z - z0) - (x - x0) * (z1 - z0)) / det;
    const l0 = 1 - l1 - l2;
    if (l0 * y0 + l1 * y1 + l2 * y2 > y) crossings++;
  }
  return crossings % 2 === 1;
}

function closestOnTriangle(px, py, pz, a, t) {
  const A = [a[t], a[t + 1], a[t + 2]];
  const B = [a[t + 3], a[t + 4], a[t + 5]];
  const C = [a[t + 6], a[t + 7], a[t + 8]];
  const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const along = (P, e, s) => [P[0] + e[0] * s, P[1] + e[1] * s, P[2] + e[2] * s];
  const ap = [px - A[0], py - A[1], pz - A[2]];
  const d1 = dot(ab, ap),
    d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return A;
  const bp = [px - B[0], py - B[1], pz - B[2]];
  const d3 = dot(ab, bp),
    d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return B;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return along(A, ab, d1 / (d1 - d3));
  const cp = [px - C[0], py - C[1], pz - C[2]];
  const d5 = dot(ab, cp),
    d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return C;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return along(A, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0)
    return along(B, [C[0] - B[0], C[1] - B[1], C[2] - B[2]], (d4 - d3) / (d4 - d3 + (d5 - d6)));
  const denom = 1 / (va + vb + vc);
  return along(along(A, ab, vb * denom), ac, vc * denom);
}

/** Axis-aligned bounds of a part or a whole model, `{ min: [x,y,z], max: [x,y,z] }`. */
export function boundsOf(parts) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of Array.isArray(parts) ? parts : [parts]) {
    const a = p.positions;
    for (let i = 0; i < a.length; i += 3)
      for (let d = 0; d < 3; d++) {
        if (a[i + d] < min[d]) min[d] = a[i + d];
        if (a[i + d] > max[d]) max[d] = a[i + d];
      }
  }
  return { min, max };
}

/**
 * Rasterise a model from above at `ppm` cells a metre: which part is on top
 * at every cell, and how high. This is the bake's camera without the
 * browser — a top-down orthographic view where a vertical face has no area
 * and a lamp under a deck does not exist — and it is what the light audit
 * reads off. A part `occludes` reads false on owns no cell: the bake draws
 * the Spire's sheath at six percent over its core, so the core is what is
 * on top here too (#894).
 */
export function topDown(parts, ppm = 4) {
  const { min, max } = boundsOf(parts);
  const w = Math.max(1, Math.ceil((max[0] - min[0]) * ppm) + 1);
  const h = Math.max(1, Math.ceil((max[2] - min[2]) * ppm) + 1);
  const height = new Float32Array(w * h).fill(-Infinity);
  const owner = new Int32Array(w * h).fill(-1);
  parts.forEach((part, pi) => {
    if (!occludes(part.finish)) return;
    const a = part.positions;
    for (let t = 0; t < a.length; t += 9) {
      const x0 = a[t],
        y0 = a[t + 1],
        z0 = a[t + 2];
      const x1 = a[t + 3],
        y1 = a[t + 4],
        z1 = a[t + 5];
      const x2 = a[t + 6],
        y2 = a[t + 7],
        z2 = a[t + 8];
      const det = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0);
      if (Math.abs(det) < 1e-9) continue; // edge-on from above: no plan area
      const cx0 = Math.max(0, Math.floor((Math.min(x0, x1, x2) - min[0]) * ppm));
      const cx1 = Math.min(w - 1, Math.ceil((Math.max(x0, x1, x2) - min[0]) * ppm));
      const cz0 = Math.max(0, Math.floor((Math.min(z0, z1, z2) - min[2]) * ppm));
      const cz1 = Math.min(h - 1, Math.ceil((Math.max(z0, z1, z2) - min[2]) * ppm));
      for (let cz = cz0; cz <= cz1; cz++) {
        const pz = min[2] + (cz + 0.5) / ppm;
        for (let cx = cx0; cx <= cx1; cx++) {
          const px = min[0] + (cx + 0.5) / ppm;
          // Barycentrics from the two edge cross products: the weight on
          // vertex 1 is cross(P - P0, P2 - P0) / det and the weight on
          // vertex 2 is cross(P1 - P0, P - P0) / det; inside when the third
          // weight is also non-negative. The first cut had the two
          // exchanged. The inside test is symmetric and never noticed, but
          // the height read off a sloped face was weighted towards its wrong
          // corner, so a lamp beside a frustum's wall could be told the wall
          // stood over it (#639, the Knights' turret's `nav_mark_fore_r`).
          const l1 = ((px - x0) * (z2 - z0) - (x2 - x0) * (pz - z0)) / det;
          const l2 = ((x1 - x0) * (pz - z0) - (px - x0) * (z1 - z0)) / det;
          const l0 = 1 - l1 - l2;
          if (l0 < -1e-6 || l1 < -1e-6 || l2 < -1e-6) continue;
          const y = l0 * y0 + l1 * y1 + l2 * y2;
          const i = cz * w + cx;
          if (y > height[i]) {
            height[i] = y;
            owner[i] = pi;
          }
        }
      }
    }
  });
  return { w, h, ppm, min, max, height, owner, cellArea: 1 / (ppm * ppm) };
}

/**
 * How far a node may stand from the committed file's place, in metres per
 * axis. A node's world position is a double composed through the script's
 * trigonometry, and another platform's floating point moves its last bits
 * (the cause was not traced further): on Windows
 * `edge_lobe_s_4` (bower) read 3.6e-15 m and `silo_2_crown`
 * (refinery-directorate) 1.4e-14 m off unchanged files (#1742). A
 * micrometre is eight orders above that and a ten-thousandth of the
 * centimetre check.mjs holds a part's bounds to, so a move anyone could see
 * still fails. Regenerating an approved GLB to absorb the rounding would
 * only move the failure to the other platform.
 */
const NODE_SLACK_M = 1e-6;
const sameAt = (a, b) =>
  a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) <= NODE_SLACK_M);

/**
 * Lines describing how the built file's nodes differ from the committed
 * one's: a node's name, where it stands, and its extras. `diffParts` reads
 * only nodes with a mesh, so an empty node and a node's extras — what the
 * runtime reads off the arch's `sift_*` and `fall_*` (Block 4b) — would
 * otherwise drift unheld (#1637). It lives here rather than in check.mjs
 * because check.mjs runs on import, and the test needs the function alone. A mesh node's position is read here too,
 * since a part built in world space under an identity node and the same
 * part under a moved node read alike in `diffParts`.
 *
 * A place is held to `NODE_SLACK_M` on each axis, not exactly (`sameAt`).
 */
export function diffNodes(built, committed) {
  const out = [];
  if (built.length !== committed.length)
    out.push(`${committed.length} nodes committed, ${built.length} built`);
  const n = Math.max(built.length, committed.length);
  for (let i = 0; i < n && out.length < 12; i++) {
    const a = built[i];
    const b = committed[i];
    if (!a || !b) {
      out.push(
        `node ${i}: ${b ? `\`${b.name}\` missing from build` : `\`${a.name}\` not in file`}`
      );
      continue;
    }
    if (a.name !== b.name) out.push(`node ${i}: \`${b.name}\` is now \`${a.name}\``);
    else if (!sameAt(a.at, b.at)) out.push(`\`${a.name}\`: stands at [${b.at}] → [${a.at}]`);
    else if (JSON.stringify(a.extras) !== JSON.stringify(b.extras))
      out.push(`\`${a.name}\`: extras ${JSON.stringify(b.extras)} → ${JSON.stringify(a.extras)}`);
  }
  return out;
}
