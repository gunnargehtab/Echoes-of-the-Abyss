/**
 * trim.mjs lays a model's UV0 out in metres and draws the sheet it reads
 * (#1005). What a reader of that file relies on: a flat face takes the band
 * whose strakes come nearest the navy's over its cross extent, and runs its
 * plates along its longer side from its own edge; a round part unrolls at
 * whole plates so its seam closes on a seam; every corner gets a UV and no
 * vertex moves; two layouts of one scene are one layout, since check.mjs
 * compares them; the sheet stays bright enough that the register the conn
 * view puts a navy on hardly moves; and the file comes back through glb.mjs
 * with the sheet on its solid unlit materials and the layout on every part,
 * and through images.mjs without it.
 *
 * And of the Commune's sheet, which is half leaves (#2280): its zones run
 * round a part and close on every unroll, an orb is banded fore and aft unless
 * its script says otherwise, a leaf is drawn whole and a script lays a fin's
 * face on it, and nothing else is laid over a leaf.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as THREE from 'three';
import {
  LEAVES,
  PLATES,
  UNDER_LEAVES,
  bandAthwart,
  bandsOf,
  drawTrimSheet,
  keepLayout,
  layoutTrim,
  leafRim,
  leafUv,
  sheetLayout,
} from '../trim.mjs';
import { readGlb, sceneParts } from '../glb.mjs';
import { stripImages } from '../images.mjs';
import { TRIM } from '../factions/bathyarch.mjs';
import { TRIM as DIRECTORATE } from '../factions/directorate.mjs';
import { TRIM as HADRON } from '../factions/hadron.mjs';
import { TRIM as PELAGIA } from '../factions/pelagia.mjs';
import { navyTrims, repo, sheetPath } from '../sheets.mjs';

/** The Klaxon's own sheet, as the navy draws it. */
const SPEC = TRIM;

const steel = () => {
  const m = new THREE.MeshStandardMaterial();
  m.name = 'steel';
  return m;
};

/** A slab, a drum standing on it, a lamp on the drum, and a haze over all. */
function yard() {
  const root = new THREE.Group();
  root.name = 'yard';
  const mat = steel();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 60), mat);
  slab.name = 'slab';
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 10, 12), mat);
  drum.name = 'drum';
  drum.position.set(0, 12, 0);
  const lampMat = new THREE.MeshStandardMaterial({ emissive: 0xffaa00 });
  lampMat.name = 'lamp';
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lampMat);
  lamp.name = 'lamp';
  lamp.position.set(0, 17.5, 0);
  const hazeMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.1 });
  hazeMat.name = 'haze';
  const haze = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 70), hazeMat);
  haze.name = 'haze';
  haze.position.y = 20;
  root.add(slab, drum, lamp, haze);
  return { root, slab, drum, lamp, haze };
}

/** The UVs at the corners of `mesh` whose world normal passes `where`. */
function uvsAt(mesh, where) {
  mesh.updateMatrixWorld(true);
  const g = mesh.geometry;
  const nrm = g.attributes.normal;
  const uv = g.attributes.uv;
  const idx = g.index;
  const count = idx ? idx.count : uv.count;
  const n = new THREE.Vector3();
  const out = [];
  for (let k = 0; k < count; k++) {
    const i = idx ? idx.getX(k) : k;
    n.fromBufferAttribute(nrm, i).transformDirection(mesh.matrixWorld);
    if (where(n)) out.push([uv.getX(i), uv.getY(i)]);
  }
  assert.ok(out.length > 0, 'no corner matched');
  return out;
}

const band = (rows) => bandsOf().find((b) => b.rows === rows);
const inBand = (uvs, rows) =>
  uvs.every(([, v]) => v >= band(rows).v0 - 1e-6 && v <= band(rows).v1 + 1e-6);

test('a flat face takes the band its cross extent asks for, plates along its longer side', () => {
  const { root, slab } = yard();
  const sheet = drawTrimSheet(SPEC);
  layoutTrim(root, sheet, SPEC);
  // The deck: 60 m along z, 24 m across x — four strakes of 6 m, and two
  // and a half wraps of 24 m from the deck's own edge.
  const deck = uvsAt(slab, (n) => n.y > 0.9);
  assert.ok(inBand(deck, 4), 'the deck is not on the four-strake band');
  const us = deck.map(([u]) => u);
  assert.ok(Math.min(...us) > -1e-6 && Math.abs(Math.max(...us) - 2.5) < 1e-6, `deck u ${us}`);
  // A flank: 60 m along z, 14 m up — two strakes of 7 m.
  const flank = uvsAt(slab, (n) => n.x > 0.9);
  assert.ok(inBand(flank, 2), 'the flank is not on the two-strake band');
  // The bow: 24 m across, 14 m up — two strakes again, one wrap along.
  const bow = uvsAt(slab, (n) => n.z > 0.9);
  assert.ok(inBand(bow, 2));
  assert.ok(Math.abs(Math.max(...bow.map(([u]) => u)) - 1) < 1e-6);
});

test('a round part unrolls at whole plates round its girth', () => {
  const { root, drum } = yard();
  const sheet = drawTrimSheet(SPEC);
  layoutTrim(root, sheet, SPEC);
  // A 2 m drum is 12.6 m round: one 12 m plate, half a wrap of the sheet.
  const side = uvsAt(drum, (n) => Math.abs(n.y) < 0.1);
  const us = side.map(([u]) => u);
  assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - 1 / PLATES) < 1e-6, `side u ${us}`);
  // Ten metres tall: two strakes along its length.
  assert.ok(inBand(side, 2), 'the side is not on the two-strake band');
  // Its caps lie flat: a 4 m disc on the one-strake band.
  const cap = uvsAt(drum, (n) => n.y > 0.9);
  assert.ok(inBand(cap, 1), 'the cap is not on the one-strake band');
});

/** Each triangle corner's UV, in index order, so a layout reads the same whatever it split. */
function cornerUvs(mesh) {
  const g = mesh.geometry;
  const uv = g.attributes.uv;
  const count = g.index ? g.index.count : uv.count;
  const out = [];
  for (let k = 0; k < count; k++) {
    const i = g.index ? g.index.getX(k) : k;
    out.push(uv.getX(i), uv.getY(i));
  }
  return out;
}

/** The yard's slab alone, turned by `rotation` and moved off the origin. */
function slabTurned([x, y, z]) {
  const root = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 60), steel());
  slab.rotation.set(x, y, z);
  slab.position.set(40, -3, 17);
  root.add(slab);
  layoutTrim(root, drawTrimSheet(SPEC), SPEC);
  return cornerUvs(slab);
}

const sameUvs = (a, b, what) => {
  assert.equal(a.length, b.length, what);
  const worst = Math.max(...a.map((u, i) => Math.abs(u - b[i])));
  assert.ok(worst < 1e-6, `${what}: corners differ by up to ${worst}`);
};

// #1107: a box yawed 29° on the Sentinel Turret took its seams along the
// world's axes, across its own edges. The frame is the world turned by the
// part's rotation off the nearest axis, so a part square to the axes, or a
// quarter turn off them, lays as it always did.
test('a flat part turned off the axes lays as it would square to them', () => {
  const square = slabTurned([0, 0, 0]);
  const quarter = slabTurned([0, Math.PI / 2, 0]);
  sameUvs(slabTurned([0, (29 * Math.PI) / 180, 0]), square, 'yawed 29°');
  sameUvs(slabTurned([0, -Math.PI / 6, 0]), square, 'yawed −30°');
  sameUvs(slabTurned([(20 * Math.PI) / 180, 0, (-12 * Math.PI) / 180]), square, 'tilted');
  // Past 45° the nearest axis is the next one, so 60° lays as the quarter turn.
  sameUvs(slabTurned([0, Math.PI / 3, 0]), quarter, 'yawed 60°');
  // The quarter turn is square to the axes: its deck still runs 2.5 wraps.
  const us = quarter.filter((_, i) => i % 2 === 0);
  assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - 2.5) < 1e-6, `quarter u ${us}`);
});

/**
 * The worst disagreement, in sheet units, between two triangles of one
 * plane that share an edge: the first's map from position to UV carried to
 * the second's far corner, against the UV that corner was given.
 */
function facetDisagreement(mesh) {
  mesh.updateMatrixWorld(true);
  const g = mesh.geometry;
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const count = g.index ? g.index.count : p.count;
  const tris = [];
  for (let k = 0; k < count; k += 3) {
    const corners = [0, 1, 2].map((c) => {
      const i = g.index ? g.index.getX(k + c) : k + c;
      return {
        p: new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld),
        uv: [uv.getX(i), uv.getY(i)],
      };
    });
    const n = new THREE.Vector3()
      .subVectors(corners[1].p, corners[0].p)
      .cross(new THREE.Vector3().subVectors(corners[2].p, corners[0].p));
    if (n.lengthSq() > 1e-12) tris.push({ corners, n: n.normalize() });
  }
  const at = (a, b) => a.p.distanceTo(b.p) < 1e-6;
  let worst = 0;
  for (const a of tris) {
    for (const b of tris) {
      if (a === b || a.n.dot(b.n) < 1 - 1e-9) continue;
      const far = b.corners.filter((c) => !a.corners.some((d) => at(c, d)));
      if (far.length !== 1) continue;
      // The far corner as p0 + s·e1 + t·e2 on a's plane, by the normal equations.
      const [c0, c1, c2] = a.corners;
      const e1 = new THREE.Vector3().subVectors(c1.p, c0.p);
      const e2 = new THREE.Vector3().subVectors(c2.p, c0.p);
      const d = new THREE.Vector3().subVectors(far[0].p, c0.p);
      const [a11, a12, a22] = [e1.dot(e1), e1.dot(e2), e2.dot(e2)];
      const det = a11 * a22 - a12 * a12;
      const s = (a22 * d.dot(e1) - a12 * d.dot(e2)) / det;
      const t = (a11 * d.dot(e2) - a12 * d.dot(e1)) / det;
      for (let j = 0; j < 2; j++) {
        const want = c0.uv[j] + s * (c1.uv[j] - c0.uv[j]) + t * (c2.uv[j] - c0.uv[j]);
        worst = Math.max(worst, Math.abs(want - far[0].uv[j]));
      }
    }
  }
  return worst;
}

/** One round part alone, laid on the sheet. */
function laidAlone(geometry, rotation = [0, 0, 0]) {
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, steel());
  mesh.rotation.set(...rotation);
  root.add(mesh);
  layoutTrim(root, drawTrimSheet(SPEC), SPEC);
  return mesh;
}

// #1124: a round part of four facets was unrolled by angle at each corner,
// so the two triangles of a tapering facet took two maps and a joint
// mid-facet zig-zagged at the diagonal — the Harvester's bow apron, a
// `squareWedge`. Laid flat, each facet is one plane projected, one map.
test('a round part of four facets lays each facet on one map', () => {
  const sheet = 1 / 512;
  // The bow apron's taper: a square section turned to stand on its faces.
  const wedge = laidAlone(new THREE.CylinderGeometry(1.4, 7.8, 5, 4, 1, false, Math.PI / 4), [
    Math.PI / 2,
    0,
    0,
  ]);
  assert.ok(facetDisagreement(wedge) < sheet, `wedge ${facetDisagreement(wedge)}`);
  // The Responsory's barrel: a diamond laid along x, every facet on the y/z tie.
  const diamond = laidAlone(new THREE.CylinderGeometry(0.85, 1.0, 22, 4), [0, 0, Math.PI / 2]);
  assert.ok(facetDisagreement(diamond) < sheet, `diamond ${facetDisagreement(diamond)}`);
  // Twelve facets are still a curve and still unrolled, kink and all (#1447):
  // a gentle taper, since one as steep as the wedge is all caps (`SIDE`).
  const cone = laidAlone(new THREE.CylinderGeometry(2, 3, 10, 12, 1));
  assert.ok(facetDisagreement(cone) > sheet, 'a twelve-facet taper is no longer unrolled');
});

// #1501: a squat drum read its own axis at 0.77 under three's repeated
// corners and unrolled about a side axis, its caps laid as sides. Each
// unrolled about its own: its side corners wrap whole plates, at every
// count, and turned in its geometry as a Thurible collar is.
test('a squat drum unrolls about its own axis, not across it', () => {
  const drums = [
    // The Spark's gun drum, six facets wider than it is tall.
    ['gun_drum', new THREE.CylinderGeometry(0.7, 0.8, 0.8, 6), new THREE.Vector3(0, 1, 0)],
    // The Lure's can_1, near a cube: its own axis wins only the tie-break.
    ['can_1', new THREE.CylinderGeometry(5.4, 5.4, 7.4, 14), new THREE.Vector3(0, 1, 0)],
    // A Thurible hub stood on x in its geometry, as a collar's lathe is.
    [
      'hub',
      new THREE.CylinderGeometry(0.3, 0.3, 0.4, 6).rotateZ(Math.PI / 2),
      new THREE.Vector3(1, 0, 0),
    ],
  ];
  for (const [name, geometry, axis] of drums) {
    const mesh = laidAlone(geometry);
    const us = uvsAt(mesh, (n) => Math.abs(n.dot(axis)) < 0.5).map(([u]) => u);
    const plates = (Math.max(...us) - Math.min(...us)) * PLATES;
    assert.ok(
      plates > 0.5 && Math.abs(plates - Math.round(plates)) < 1e-6,
      `${name}: its side wraps ${plates.toFixed(3)} plates`
    );
  }
});

test('every corner gets a UV, no vertex moves, and two layouts are one', () => {
  const { root, drum } = yard();
  // A quarter turn puts the unroll's cut on a vertex column two facets
  // share, which then wants a UV each side. Square to the axes, the cut
  // falls on the cylinder's own duplicate column and splits nothing; what
  // split there before #1447 was a facet laid half each way round.
  drum.rotation.y = Math.PI / 2;
  const before = sceneParts(root).parts.map((p) => Float32Array.from(p.positions));
  const sheet = drawTrimSheet(SPEC);
  const laid = layoutTrim(root, sheet, SPEC);
  const after = sceneParts(root).parts;
  after.forEach((p, i) => {
    assert.deepEqual(p.positions, before[i], `${p.name} moved`);
    assert.ok(p.uv0 && p.uv0.length === p.tris * 6, `${p.name} has no uv0`);
  });
  assert.ok(laid.split > 0, 'the drum seam splits no vertex');
  assert.deepEqual([...laid.materials], ['steel']);
  const next = yard();
  next.drum.rotation.y = Math.PI / 2;
  layoutTrim(next.root, drawTrimSheet(SPEC), SPEC);
  sceneParts(next.root).parts.forEach((p, i) => assert.deepEqual(p.uv0, after[i].uv0));
});

test('the sheet is bright, lapped, and the same twice', () => {
  const a = drawTrimSheet(SPEC);
  const b = drawTrimSheet(SPEC);
  assert.ok(a.mean >= 0.85, `mean ${a.mean}`);
  assert.deepEqual(a.pixels, b.pixels);
  assert.ok(a.png.equals(b.png));
  // The eight-strake band's first strake, down the middle of its first
  // plate: the seam's shadow falls on the strake's top, and its foot is the
  // lap's lit lip.
  const eight = band(8);
  const strakeH = ((eight.v1 - eight.v0) * a.size) / 8;
  const y0 = Math.floor(eight.v0 * a.size);
  const x = Math.floor(a.size / 4);
  const at = (row) => a.pixels[row * a.size + x];
  const mid = at(Math.floor(y0 + strakeH / 2));
  const top = at(y0 + strakeH - 1);
  const foot = at(y0);
  assert.ok(mid > top + 40, `strake middle ${mid}, top ${top}`);
  assert.ok(foot > mid, `lip ${foot}, middle ${mid}`);
});

test('a seam is as wide in metres along a plate as across a strake', () => {
  const a = drawTrimSheet(SPEC);
  const eight = band(8);
  const strakeH = ((eight.v1 - eight.v0) * a.size) / 8;
  const y0 = Math.floor(eight.v0 * a.size);
  const texU = (PLATES * SPEC.plateM) / a.size;
  const texV = SPEC.strakeM / strakeH;
  // Texels darker than halfway between the plate and its seam, counted
  // back from a joint: along the strake's middle row from the butt at
  // u 0.5, and up the first plate's middle from the strake's top.
  const plate = a.pixels[Math.floor(y0 + strakeH / 2) * a.size + Math.floor(a.size / 4)];
  const dark = (v) => v < plate - 40;
  let along = 0;
  for (let x = a.size / 2 - 1; dark(a.pixels[Math.floor(y0 + strakeH / 2) * a.size + x]); x--)
    along++;
  let across = 0;
  for (let y = y0 + strakeH - 1; dark(a.pixels[y * a.size + Math.floor(a.size / 4)]); y--) across++;
  for (const [n, tex] of [
    [along, texU],
    [across, texV],
  ])
    assert.ok(Math.abs(n * tex - SPEC.seamM) <= tex, `${n} texels of ${tex} m for ${SPEC.seamM} m`);
});

test('a rivet is drawn at its area in metres, not grown to fill its texels', () => {
  const a = drawTrimSheet(SPEC);
  const bare = drawTrimSheet({ ...SPEC, rivet: 0 });
  const eight = band(8);
  const strakeH = ((eight.v1 - eight.v0) * a.size) / 8;
  const y0 = Math.floor(eight.v0 * a.size);
  const texU = (PLATES * SPEC.plateM) / a.size;
  const texV = SPEC.strakeM / strakeH;
  const lin = (b) => {
    const c = b / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  // One rivet of the first strake's foot row, near its first plate's middle:
  // the texels it darkens, each by the share of it the disc covers.
  const pitch = SPEC.rivetPitchM;
  const centre = (Math.floor(SPEC.plateM / 2 / pitch) - 0.5) * pitch;
  let covered = 0;
  const rows = new Set();
  const cols = new Set();
  for (let y = y0; y < y0 + strakeH / 2; y++)
    for (let x = Math.floor((centre - pitch / 2) / texU); x < (centre + pitch / 2) / texU; x++) {
      const i = y * a.size + x;
      const dark = lin(bare.pixels[i]) - lin(a.pixels[i]);
      if (dark <= 0) continue;
      covered += dark / (lin(bare.pixels[i]) * (1 - SPEC.rivet));
      rows.add(y);
      cols.add(x);
    }
  const disc = Math.PI * SPEC.rivetM ** 2;
  const area = covered * texU * texV;
  assert.ok(
    Math.abs(area - disc) <= 0.25 * disc,
    `${area.toFixed(4)} m² for a ${disc.toFixed(4)} m² disc`
  );
  // No wider than the disc on either axis, plus the texel it starts in.
  assert.ok(rows.size <= Math.ceil((2 * SPEC.rivetM) / texV) + 1, `${rows.size} rows`);
  assert.ok(cols.size <= Math.ceil((2 * SPEC.rivetM) / texU) + 1, `${cols.size} columns`);
});

test('a table with no metre keys draws what it drew before them', async () => {
  // The Consortium's table as #1005 shipped it, and the sha of the sheet it drew.
  const { createHash } = await import('node:crypto');
  const before = { size: 512, strakeM: 6, plateM: 12, seamPx: 1.5, weatherPx: 6 };
  const sheet = drawTrimSheet({ ...before, light: 0.98, seam: 0.45, weather: 0.1, tone: 0.08 });
  assert.equal(
    createHash('sha256').update(sheet.png).digest('hex'),
    '1a28249729f5caf96a5f8f4e1b24d2108ee9ba292e2a9dbebe3e40b9ec7818a7'
  );
});

test('the Directorate draws repeatable grey chitin without changing the Consortium sheet', async () => {
  const trims = await navyTrims();
  assert.equal(trims.get('directorate'), DIRECTORATE);
  const sheet = drawTrimSheet(DIRECTORATE);
  assert.deepEqual(sheet.png, drawTrimSheet(DIRECTORATE).png);
  assert.equal(sheet.png[25], 0, 'PNG must have one grey channel, not faction colour');
  assert.ok(sheet.mean >= 0.85 && sheet.mean < 0.98, `mean ${sheet.mean}`);
  assert.equal(sheet.wrapM, 16);
  assert.notDeepEqual(sheet.pixels, drawTrimSheet(SPEC).pixels);
  assert.deepEqual(drawTrimSheet(SPEC).png, readFileSync(sheetPath('bathyarch')));
});

test('tergite seams arch across strakes, with an overlap shadow rather than a rectangular grid', () => {
  const sheet = drawTrimSheet({ ...DIRECTORATE, tone: 0, grain: 0, growth: 0 });
  const four = band(4);
  const h = ((four.v1 - four.v0) * sheet.size) / four.rows;
  const y = Math.floor(four.v0 * sheet.size + h / 2);
  const seamX = sheet.size / 2 - DIRECTORATE.archPx;
  const at = (x, row = y) => sheet.pixels[row * sheet.size + x];
  assert.ok(at(seamX) < at(sheet.size / 2) - 40, 'the seam did not bow off the plate grid');
  assert.ok(at(seamX + 5) < at(seamX - 5) - 5, 'the overlap has no directional shadow');
  assert.ok(at(128, four.v0 * sheet.size) > 240, 'a longitudinal strake seam draws a grid');
  assert.ok(Math.abs(at(0) - at(sheet.size - 1)) <= 2, 'the horizontal wrap does not close');
  const grown = drawTrimSheet({ ...DIRECTORATE, tone: 0, grain: 0 });
  assert.ok(grown.mean < sheet.mean, 'growth lines have no luminance');
});

test('the Directorate layout changes only UVs and tags, never shape, finish or lamps', () => {
  const { root, lamp, haze } = yard();
  const before = sceneParts(root).parts;
  const finishes = root.children.map((m) => m.material.toJSON());
  const laid = layoutTrim(root, drawTrimSheet(DIRECTORATE), DIRECTORATE);
  sceneParts(root).parts.forEach((p, i) => {
    assert.deepEqual(p.positions, before[i].positions, `${p.name} moved`);
    assert.deepEqual(p.normals, before[i].normals, `${p.name} normals changed`);
    assert.equal(p.tris, before[i].tris);
    assert.ok(p.uv0 && p.uv0.length === p.tris * 6, `${p.name} has no UV0`);
  });
  assert.deepEqual([...laid.materials], ['steel']);
  assert.equal(root.children[0].material.userData.trim, 'directorate');
  assert.equal(lamp.material.userData.trim, undefined);
  assert.equal(haze.material.userData.trim, undefined);
  root.children.forEach((m, i) => {
    const finish = m.material.toJSON();
    delete finish.userData;
    assert.deepEqual(finish, finishes[i], `${m.name} finish changed`);
  });
});

test('the Knights draw a grey facet sheet, bright, and the same twice', async () => {
  const trims = await navyTrims();
  assert.equal(trims.get('hadron'), HADRON);
  const sheet = drawTrimSheet(HADRON);
  assert.deepEqual(sheet.png, drawTrimSheet(HADRON).png);
  assert.deepEqual(sheet.png, readFileSync(sheetPath('hadron')));
  assert.equal(sheet.png[25], 0, 'PNG must have one grey channel, not faction colour');
  // Held bright for the register the conn view puts a navy on: a polished
  // navy no darker than riveted plate.
  assert.ok(sheet.mean >= drawTrimSheet(SPEC).mean && sheet.mean < 0.98, `mean ${sheet.mean}`);
  assert.equal(sheet.wrapM, PLATES * HADRON.plateM);
});

test('a facet grid is aligned, and every band turned over is itself', () => {
  const sheet = drawTrimSheet(HADRON);
  const n = sheet.size;
  const at = (x, y) => sheet.pixels[y * n + x];
  for (const b of bandsOf()) {
    // v -> v0 + v1 - v, which is how the layout lands port against starboard.
    const y0 = b.v0 * n;
    const y1 = b.v1 * n;
    let worst = 0;
    for (let y = y0; y < (y0 + y1) / 2; y++)
      for (let x = 0; x < n; x++)
        worst = Math.max(worst, Math.abs(at(x, y) - at(x, y0 + y1 - 1 - y)));
    assert.ok(worst <= 1, `the ${b.rows}-strake band differs from itself turned over by ${worst}`);
    // No stagger: every strake's butts are at the wrap's halves (u 0 and ½), none at its
    // quarters.
    const h = (y1 - y0) / b.rows;
    for (let s = 0; s < b.rows; s++) {
      const y = Math.floor(y0 + h * s + h / 2);
      for (const x of [0, n / 2]) assert.ok(at(x, y) < 200, `no butt at ${x} on strake ${s}`);
      for (const x of [n / 4, (3 * n) / 4]) assert.ok(at(x, y) > 240, `a butt at ${x}, ${s}`);
    }
  }
  const mid = Math.floor(band(8).v0 * n + n / 32);
  assert.ok(Math.abs(at(0, mid) - at(n - 1, mid)) <= 1, 'the horizontal wrap does not close');
});

test('a facet joint is a hairline lit on both sides, as wide in metres both ways', () => {
  const sheet = drawTrimSheet(HADRON);
  const n = sheet.size;
  const at = (x, y) => sheet.pixels[y * n + x];
  const eight = band(8);
  const strakeH = ((eight.v1 - eight.v0) * n) / 8;
  const y0 = eight.v0 * n;
  const texU = sheet.wrapM / n;
  const texV = HADRON.strakeM / strakeH;
  const row = Math.floor(y0 + strakeH / 2);
  const panel = at(n / 4, row);
  const dark = (v) => v < panel - 40;
  // Out from the butt at u 0.5 both ways along the strake's middle, and out
  // from the first strake's top both ways down the first plate's middle.
  const run = (x, y, dx, dy) => {
    let k = 0;
    while (dark(at(x + k * dx, y + k * dy))) k++;
    return { k, past: at(x + k * dx, y + k * dy) };
  };
  const left = run(n / 2 - 1, row, -1, 0);
  const right = run(n / 2, row, 1, 0);
  const below = run(n / 4, y0 + strakeH - 1, 0, -1);
  const above = run(n / 4, y0 + strakeH, 0, 1);
  assert.ok(Math.abs(left.k - right.k) <= 1, `butt ${left.k} texels one side, ${right.k} other`);
  assert.ok(Math.abs(below.k - above.k) <= 1, `strake seam ${below.k} below, ${above.k} above`);
  for (const [k, tex] of [
    [left.k + right.k, texU],
    [below.k + above.k, texV],
  ])
    assert.ok(
      Math.abs(k * tex - HADRON.seamM) <= tex,
      `${k} texels of ${tex} m for ${HADRON.seamM}`
    );
  // The chamfer: past the hairline on every side, lighter than the panel.
  for (const side of [left, right, below, above])
    assert.ok(side.past > panel, `${side.past} past the seam, the panel ${panel}`);
  // Between its chamfers a panel is one value: no grain, grime, ramp or rivet.
  const inU = Math.ceil((HADRON.seamM / 2 + HADRON.chamferM) / texU) + 1;
  const inV = Math.ceil((HADRON.seamM / 2 + HADRON.chamferM) / texV) + 1;
  const values = new Set();
  for (let y = y0 + inV; y < y0 + strakeH - inV; y++)
    for (let x = inU; x < n / 2 - inU; x++) values.add(at(x, y));
  assert.deepEqual([...values], [panel]);
});

test('the facet layout lays port as starboard turned over, not shifted', () => {
  // Plates whose long side runs across the beam, where a layout measured
  // from each part's own lowest z puts the port twin's joints at other
  // distances from the keel (#1109): a starboard plate, its port twin, and
  // one plate across the keel, 4 m wide so its face takes the one-strake
  // band, the one band whose two plates differ in tone. There a joint on
  // the centreline would swap the plates either side of it, and show.
  const root = new THREE.Group();
  const mat = steel();
  const plate = (name, z0, z1, wide = 10) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, 0.5, z1 - z0), mat);
    m.name = name;
    m.position.set(0, 0, (z0 + z1) / 2);
    root.add(m);
    return m;
  };
  const star = plate('seam_s', 3.5, 14.6);
  const port = plate('seam_p', -14.6, -3.5);
  const keel = plate('seam_0', -7.3, 7.3, 4);
  const sheet = drawTrimSheet(HADRON);
  layoutTrim(root, sheet, HADRON);
  // A flat face's UV is affine in position, so one top triangle gives the
  // whole top face's map.
  const topMap = (mesh) => {
    mesh.updateMatrixWorld(true);
    const g = mesh.geometry;
    const tri = [];
    for (let k = 0; k < g.index.count && tri.length < 3; k += 3) {
      const ids = [0, 1, 2].map((c) => g.index.getX(k + c));
      if (ids.every((i) => g.attributes.normal.getY(i) > 0.9)) tri.push(...ids);
    }
    const p = tri.map((i) =>
      new THREE.Vector3()
        .fromBufferAttribute(g.attributes.position, i)
        .applyMatrix4(mesh.matrixWorld)
    );
    const uv = tri.map((i) => [g.attributes.uv.getX(i), g.attributes.uv.getY(i)]);
    // Solve [x z 1] · [a b c] = uv for each channel.
    const m = new THREE.Matrix3().set(p[0].x, p[0].z, 1, p[1].x, p[1].z, 1, p[2].x, p[2].z, 1);
    const inv = m.clone().invert();
    const coef = (ch) => new THREE.Vector3(uv[0][ch], uv[1][ch], uv[2][ch]).applyMatrix3(inv);
    const [cu, cv] = [coef(0), coef(1)];
    return (x, z) => [cu.x * x + cu.y * z + cu.z, cv.x * x + cv.y * z + cv.z];
  };
  const texel = ([u, v]) => {
    const n = sheet.size;
    const x = Math.floor((((u % 1) + 1) % 1) * n);
    const y = Math.min(n - 1, Math.max(0, Math.floor(v * n)));
    return sheet.pixels[y * n + x];
  };
  const [s, p, k] = [star, port, keel].map(topMap);
  let worst = 0;
  let joints = 0;
  const tones = new Set();
  // An irrational step, so no sample sits on a texel's edge, and every
  // sample on its plate: the twins' 10 by 11.1 m, the keel's 4 by 14.6.
  for (let i = 0; i < 400; i++) {
    const a = (i * 0.6180339887) % 1;
    const b = (i * 0.7548776662) % 1;
    const [x, z] = [-4.9 + a * 9.8, 3.6 + b * 10.9];
    const [xk, zk] = [-1.95 + a * 3.9, 0.05 + b * 7.2];
    const pair = [
      [texel(s(x, z)), texel(p(x, -z))],
      [texel(k(xk, zk)), texel(k(xk, -zk))],
    ];
    for (const [one, other] of pair) worst = Math.max(worst, Math.abs(one - other));
    if (texel(s(x, z)) < 200) joints++;
    const t = texel(k(xk, zk));
    if (t > 230 && t < 255) tones.add(t);
  }
  assert.ok(joints > 0, 'no sample fell on a joint, so the pairs prove nothing');
  assert.ok(tones.size > 1, `the keel plate's panels are one tone, ${[...tones]}: parity hides`);
  assert.ok(worst <= 1, `a point and its mirror differ by ${worst} grey levels`);
});

test('the facet layout unrolls a round twin as its mirror, and a keel drum onto itself', () => {
  // #1375: a stay rolled one way to starboard and the other way to port, as
  // the Responsory's ring stays are, one plate round, and a drum on the keel
  // at four plates. Before, the twins unrolled from bases the mirror turns
  // over and the drum's mirror sent a plate to its neighbour.
  const root = new THREE.Group();
  const mat = steel();
  const stay = (name, sgn) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4, 6), mat);
    m.name = name;
    m.position.set(3, 2, sgn * 9);
    m.rotation.set(sgn * 0.3, 0, 0);
    root.add(m);
    return m;
  };
  const star = stay('stay_s', 1);
  const port = stay('stay_p', -1);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 20, 8), mat);
  drum.rotation.z = Math.PI / 2;
  root.add(drum);
  const { round } = layoutTrim(root, drawTrimSheet(HADRON), HADRON);
  assert.ok(round > 0, 'nothing unrolled');
  // Every UV a corner takes, by where it stands, z turned over on request.
  const corners = (mesh, flip, side) => {
    mesh.updateMatrixWorld(true);
    const g = mesh.geometry;
    const out = new Map();
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < g.attributes.position.count; i++) {
      n.fromBufferAttribute(g.attributes.normal, i).transformDirection(mesh.matrixWorld);
      if (side && Math.abs(n.x) > 0.5) continue;
      v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrixWorld);
      const key = [v.x, v.y, flip ? -v.z : v.z].map((c) => Math.round(c * 1000) + 0).join(',');
      if (!out.has(key)) out.set(key, []);
      out.get(key).push([g.attributes.uv.getX(i), g.attributes.uv.getY(i)]);
    }
    return out;
  };
  const s = corners(star, false);
  const p = corners(port, true);
  assert.equal(s.size, p.size, 'the twins do not stand on each other');
  for (const [key, uvs] of s) {
    const set = (list) => [...new Set(list.map((uv) => uv.map((c) => c.toFixed(4)).join('/')))];
    const [own, twin] = [set(uvs).sort(), set(p.get(key) ?? []).sort()];
    assert.deepEqual(own, twin, `the twins' corner at ${key}`);
  }
  // On the keel the mirror sends u to 0.5 − u, a plate to itself, mod a wrap.
  const k = corners(drum, false, true);
  const m = corners(drum, true, true);
  const off = (x) => Math.abs(x - Math.round(x));
  for (const [key, uvs] of k) {
    const other = m.get(key);
    assert.ok(other, `no mirror corner for ${key}`);
    for (const [u, v] of uvs)
      assert.ok(
        other.some(([u2, v2]) => Math.abs(v - v2) < 1e-6 && off(u + u2 - 0.5) < 1e-5),
        `the drum's corner at ${key}: u ${u} against ${other.map(([x]) => x)}`
      );
  }
});

test("both triangles of a facet across the unroll's cut close the same way round", () => {
  // #1447: a lathe numbers a facet's two triangles from either edge, so
  // closed toward their first corners they took the cut's two sides on any
  // facet it ran through; closed toward their own middles, they did so on a
  // facet centred on it. Either way the plate between the two ways round
  // ran down the diagonal, a tone apart at an odd count. Each facet must
  // now span a facet's worth of `u`, never the whole girth.
  // A frustum of two coplanar rows: three profile points in a line, so a
  // flood across coplanar edges reads one facet where one edge out read a
  // triangle's own neighbours, and the two rows' triangles leaned apart.
  // Tall, so `roundAxis` cannot take a side for a cap (#1501).
  const frustum = (phiStart) =>
    new THREE.LatheGeometry(
      [new THREE.Vector2(1.8, -3), new THREE.Vector2(1.2, 0), new THREE.Vector2(0.6, 3)],
      5,
      phiStart
    );
  const place = (root, mesh, name, x, z) => {
    mesh.name = name;
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set(x, 2, z);
    root.add(mesh);
    return mesh;
  };
  /** Each coplanar pair's `u` span against its part's, over every side facet. */
  const facets = (mesh) => {
    mesh.updateMatrixWorld(true);
    const g = mesh.geometry;
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const idx = g.index;
    const tris = idx.count / 3;
    const at = (t, c) => idx.getX(t * 3 + c);
    const key = (i) => [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v.toFixed(4)).join(',');
    const normal = (t) => {
      const [a, b, c] = [0, 1, 2].map((k) =>
        new THREE.Vector3().fromBufferAttribute(pos, at(t, k))
      );
      return new THREE.Vector3().crossVectors(b.sub(a), c.sub(a)).normalize();
    };
    const edges = new Map();
    for (let t = 0; t < tris; t++)
      for (let c = 0; c < 3; c++) {
        const e = [key(at(t, c)), key(at(t, (c + 1) % 3))].sort().join('|');
        edges.set(e, [...(edges.get(e) ?? []), t]);
      }
    let partMin = Infinity;
    let partMax = -Infinity;
    for (let i = 0; i < uv.count; i++) {
      partMin = Math.min(partMin, uv.getX(i));
      partMax = Math.max(partMax, uv.getX(i));
    }
    const out = [];
    for (const pair of edges.values()) {
      if (pair.length !== 2 || normal(pair[0]).dot(normal(pair[1])) < 0.9999) continue;
      const us = pair.flatMap((t) => [0, 1, 2].map((c) => uv.getX(at(t, c))));
      out.push((Math.max(...us) - Math.min(...us)) / (partMax - partMin));
    }
    return out;
  };
  const mat = steel();
  const consortium = new THREE.Group();
  const cap = place(consortium, new THREE.Mesh(frustum(0.32), mat), 'cap', 10, 0);
  layoutTrim(consortium, drawTrimSheet(SPEC), SPEC);
  const knights = new THREE.Group();
  // A fifth of a turn centres a facet on the cut, the case a triangle's own
  // middle split; the sine clamp that settles its side is not under test.
  const star = place(knights, new THREE.Mesh(frustum(Math.PI / 5), mat), 'cap_s', 10, 9);
  // Turned a quarter about z, a lathe's angle mirrors in z to π − φ, so the
  // port twin starts there to stand on the starboard's corners.
  const port = place(knights, new THREE.Mesh(frustum(Math.PI - Math.PI / 5), mat), 'cap_p', 10, -9);
  const keel = place(knights, new THREE.Mesh(frustum(0), mat), 'keel', -10, 0);
  layoutTrim(knights, drawTrimSheet(HADRON), HADRON);
  for (const mesh of [cap, star, port, keel]) {
    const spans = facets(mesh);
    assert.ok(spans.length >= 5, `${mesh.name}: ${spans.length} facets found`);
    for (const s of spans)
      assert.ok(s < 0.5, `${mesh.name}: a facet spans ${s.toFixed(2)} of the girth`);
  }
  // The twins lay corner for corner, port turned over, as #1375 holds of a
  // cylinder.
  const corners = (mesh, flip) => {
    const g = mesh.geometry;
    const v = new THREE.Vector3();
    const out = new Map();
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrixWorld);
      // A decimetre: a corner is a stride apart from the next, and a
      // millimetre key splits a mirrored value that lands on a half.
      const key = [v.x, v.y, flip ? -v.z : v.z].map((c) => Math.round(c * 10) + 0).join(',');
      out.set(key, [...(out.get(key) ?? []), g.attributes.uv.getX(i).toFixed(4)].sort());
    }
    return out;
  };
  const s = corners(star, false);
  const p = corners(port, true);
  assert.equal(s.size, p.size, 'the twins do not stand on each other');
  for (const [key, us] of s) assert.deepEqual(us, p.get(key), `the twins' corner at ${key}`);
});

/** The Commune's sheet as it ships, drawn once: nine samples a texel take seconds. */
let grownSheet = null;
const grown = () => (grownSheet ??= drawTrimSheet(PELAGIA));

/** The zones alone, with nothing fine to blur what runs which way, and the leaves' half cut off. */
let zonesAlone = null;
const zones = () => {
  zonesAlone ??= drawTrimSheet({ ...PELAGIA, fine: 0, mottle: 0, grain: 0, samples: 2 });
  const { width: w, size: n, pixels } = zonesAlone;
  return { w, n, rows: n * UNDER_LEAVES, at: (x, y) => pixels[y * w + x] };
};

test('the Commune draws a grey grown sheet, mostly shade, and the one sheets.mjs wrote', async () => {
  const trims = await navyTrims();
  assert.equal(trims.get('pelagia'), PELAGIA);
  const sheet = grown();
  // The committed file is an earlier draw, so this is the same sheet twice.
  assert.deepEqual(sheet.png, readFileSync(sheetPath('pelagia')));
  assert.equal(sheet.png[25], 0, 'PNG must have one grey channel, not faction colour');
  // A zone is the shade behind a lip, so this sheet takes most of the light
  // where the others take a tenth. The recolour gives it back by name
  // (packages/shared/src/constants.ts TRIM_SHEET.LIFT), so a sheet that lands
  // somewhere else wants that number read again.
  assert.ok(sheet.mean > 0.34 && sheet.mean < 0.38, `mean ${sheet.mean}`);
  assert.equal(sheet.wrapM, PLATES * PELAGIA.plateM);
  // Tall, so a zone keeps the rows the leaves would have had of it, and no dearer to a
  // frame than the square sheet gate 6 allows a navy (docs/graphics-standards.md).
  assert.equal(sheet.width * sheet.size, 512 * 512);
  assert.ok(sheet.size > sheet.width, 'the bands have the rows of half a square sheet');
  // One sheet a navy, bands and leaves both: the bands keep their shares of the
  // lower part, and the leaves have the rest.
  assert.deepEqual(sheet.bands, bandsOf(true));
  assert.equal(sheet.bands.at(-1).v1, UNDER_LEAVES);
  for (const [i, b] of bandsOf().entries())
    assert.ok(Math.abs(sheet.bands[i].v1 - UNDER_LEAVES * b.v1) < 1e-12, `${b.rows} strakes`);
});

test('grown zones run round a part, no joint crosses them, and every plate repeats', () => {
  const { w, n, rows, at } = zones();
  let along = 0;
  let across = 0;
  for (let y = 0; y < rows - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      along += Math.abs(at(x + 1, y) - at(x, y));
      across += Math.abs(at(x, y + 1) - at(x, y));
    }
  // A column is an eighth of a metre and a row about as much, so the two sums compare.
  assert.ok(across > 5 * along, `zones change ${across} across the strake, ${along} along it`);
  // A butt is a column dark through its strake, about a hundred levels under
  // its neighbours; here a column stands off the next by what a lip wanders.
  for (const b of bandsOf(true)) {
    const means = [];
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = b.v0 * n; y < b.v1 * n; y++) sum += at(x, y);
      means.push(sum / ((b.v1 - b.v0) * n));
    }
    const spread = Math.max(...means) - Math.min(...means);
    assert.ok(spread <= 8, `a column of the ${b.rows}-strake band stands ${spread} levels out`);
  }
  // A round part unrolls at whole plates, one plate being half a wrap, so
  // its unroll's two edges meet a plate apart in `u`: everything that varies
  // along the strake repeats every plate, or a one-plate stem wears a seam
  // down one beam (#1110, at review).
  const plate = w / PLATES;
  let apart = 0;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < plate; x++) apart = Math.max(apart, Math.abs(at(x, y) - at(x + plate, y)));
  assert.ok(apart <= 1, `a plate along, the sheet differs by ${apart} levels`);
  // As shipped, the wrap closes: the step from the last column to the first is
  // no bigger than the steps inside the sheet.
  const { pixels } = grown();
  let wrap = 0;
  let inside = 0;
  for (let y = 0; y < rows; y++) {
    wrap = Math.max(wrap, Math.abs(pixels[y * w] - pixels[y * w + w - 1]));
    for (let x = 0; x < w - 1; x++)
      inside = Math.max(inside, Math.abs(pixels[y * w + x] - pixels[y * w + x + 1]));
  }
  assert.ok(wrap <= inside, `the horizontal wrap opens by ${wrap} levels, ${inside} inside`);
});

test('grown lips wander, space themselves unevenly, and stand at heights of their own', () => {
  const { w, n, at } = zones();
  /** Each lip down column `x` of a band: the row it falls from and its light there. */
  const lips = (x, b) => {
    const out = [];
    for (let y = b.v0 * n + 2; y < b.v1 * n - 1; y++) {
      if (at(x, y - 1) - at(x, y + 1) < 45) continue;
      const top = Math.max(at(x, y), at(x, y - 1), at(x, y - 2));
      if (!out.length || y - out.at(-1).y > 3) out.push({ y, top });
    }
    return out;
  };
  const eight = bandsOf(true).find((b) => b.rows === 8);
  const here = lips(0, eight);
  const there = lips(w / (4 * PLATES), eight);
  // 48 m of strakes at about 6.5 m a zone.
  assert.ok(here.length >= 5 && here.length <= 9, `${here.length} zones`);
  assert.equal(there.length, here.length, 'a lip closes on the next as it goes round');
  // A quarter of a plate along, a ruled ring would sit on the same row.
  const moved = here.filter((lip, i) => Math.abs(lip.y - there[i].y) > 1);
  assert.ok(moved.length >= 3, `the lips hardly wander: ${moved.length} of ${here.length}`);
  // A jig spaces its rings evenly; a grown thing does not.
  const gaps = here.slice(1).map((lip, i) => lip.y - here[i].y);
  assert.ok(Math.max(...gaps) > 1.4 * Math.min(...gaps), `even gaps ${gaps}`);
  // And a few strong lips read where a ladder of them would not.
  const tops = here.map((lip) => lip.top);
  assert.ok(Math.max(...tops) - Math.min(...tops) > 30, `lips alike at ${tops}`);
});

test('a leaf has a midrib, laterals that alternate and sweep to its tip, and a shaded root', () => {
  // The veins alone, on a ground of one level.
  const {
    width: w,
    size: n,
    pixels,
  } = drawTrimSheet({
    ...PELAGIA,
    leaf: { ...PELAGIA.leaf, climb: 0, shade: 0, net: 0, mottle: 0 },
    samples: 2,
  });
  const shipped = grown().pixels;
  const read = (from, which, s, t) => {
    const [u, v] = leafUv(which, s, t);
    return from[Math.min(n - 1, Math.floor(v * n)) * w + Math.min(w - 1, Math.floor(u * w))];
  };
  /** Where a run at `t` crosses a vein, as shares of the leaf's run. */
  const veins = (which, t) => {
    const row = Array.from({ length: w }, (_, x) => read(pixels, which, (x + 0.5) / w, t));
    const floor = Math.min(...row);
    const out = [];
    let start = -1;
    row.forEach((at, x) => {
      const on = at > floor + 40;
      if (on && start < 0) start = x;
      if (start >= 0 && (!on || x === w - 1)) {
        // A vein cut by the leaf's own root or tip is not one to count.
        if (start > 0 && x < w - 1) out.push((start + x - 1) / 2 / w);
        start = -1;
      }
    });
    return out;
  };
  for (let which = 0; which < LEAVES; which++) {
    const count = PELAGIA.leaf.laterals[which];
    const [port, starboard] = [veins(which, -0.45), veins(which, 0.45)];
    for (const side of [port, starboard])
      assert.ok(Math.abs(side.length - count) <= 1, `leaf ${which}: ${side.length} of ${count}`);
    // Alternate: no vein of one side stands on one of the other's.
    const step = 1 / count;
    for (const s of port) {
      const near = Math.min(...starboard.map((at) => Math.abs(at - s)));
      assert.ok(near > 0.2 * step, `leaf ${which}: a pair of laterals at ${s.toFixed(2)}`);
    }
    // Swept: a step out from the midrib, each vein is a little farther along.
    const out = veins(which, 0.4);
    const swept = veins(which, 0.3).filter((s) => {
      const same = out.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a));
      return same - s > 0.005;
    });
    assert.ok(swept.length >= count - 2, `leaf ${which}: ${swept.length} of ${count} swept`);
    // As shipped, the midrib is the palest line and the root lies in shade.
    const mean = (t, from, to) => {
      let sum = 0;
      for (let i = 0; i < 64; i++) sum += read(shipped, which, from + ((to - from) * i) / 64, t);
      return sum / 64;
    };
    assert.ok(mean(0, 0.1, 0.9) > mean(0.3, 0.1, 0.9) + 60, `leaf ${which}: no midrib`);
    assert.ok(mean(0.5, 0, 0.12) < mean(0.5, 0.5, 0.9) - 20, `leaf ${which}: a lit root`);
  }
  // Two leaves and not one twice: the Commune refuses a mirrored pair.
  let apart = 0;
  for (let i = 0; i < 400; i++) {
    const [s, t] = [((i * 37) % 97) / 97, (((i * 61) % 89) / 89) * 1.8 - 0.9];
    apart += Math.abs(read(shipped, 0, s, t) - read(shipped, 1, s, t));
  }
  assert.ok(apart / 400 > 20, `the two leaves differ by ${apart / 400} levels`);
});

test('a leaf keeps the layout its script gave it, and its rim lies on one point of a leaf', () => {
  const root = new THREE.Group();
  const mat = steel();
  const face = new THREE.PlaneGeometry(4, 2);
  const uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...leafUv(1, uv.getX(i), 2 * uv.getY(i) - 1));
  const given = [...uv.array];
  const rim = leafRim(new THREE.BoxGeometry(5, 0.3, 3));
  // One face on two fins is one geometry still: it reads the same on both.
  const one = new THREE.Mesh(keepLayout(face), mat);
  const two = new THREE.Mesh(face, mat);
  two.position.set(30, 0, 9);
  const body = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 8), mat);
  root.add(one, two, new THREE.Mesh(rim, mat), body);
  const laid = layoutTrim(root, sheetLayout(PELAGIA), PELAGIA);
  assert.equal(two.geometry, one.geometry);
  assert.deepEqual([...one.geometry.attributes.uv.array], given);
  assert.equal(laid.own, 2 * 2 + 12, 'the triangles its script laid');
  assert.equal(laid.flat, 12, 'and the body, laid here');
  assert.equal(mat.userData.trim, 'pelagia');
  // `leafUv` puts a whole leaf over the bands, and the rim on its margin.
  for (const which of [0, 1])
    for (const [s, t] of [
      [0, -1],
      [1, 1],
      [0.5, 0],
    ]) {
      const [u, v] = leafUv(which, s, t);
      assert.ok(u === s && v >= UNDER_LEAVES && v <= 1, `leaf ${which} at ${s}, ${t}: ${u}, ${v}`);
    }
  const on = new Set(
    Array.from({ length: rim.attributes.uv.count }, (_, i) => rim.attributes.uv.getY(i))
  );
  assert.equal(on.size, 1);
  assert.ok([...on][0] > UNDER_LEAVES);
  for (let i = 0; i < body.geometry.attributes.uv.count; i++)
    assert.ok(body.geometry.attributes.uv.getY(i) <= UNDER_LEAVES + 1e-6);
});

test('a rounded end is growth like the rest of its part, as far as the pole', () => {
  // A seed with a blunt nose, its stations a metre and a half apart along the skin.
  const stations = Array.from({ length: 13 }, (_, i) => {
    const a = (Math.PI * i) / 12;
    return new THREE.Vector2(i % 12 ? 5 * Math.sin(a) : 0, -5 * Math.cos(a));
  });
  const lay = (table) => {
    const seed = new THREE.Mesh(new THREE.LatheGeometry(stations, 12), steel());
    const root = new THREE.Group();
    root.add(seed);
    const laid = layoutTrim(root, sheetLayout(table), table);
    return { laid, uv: seed.geometry.attributes.uv, at: seed.geometry.attributes.position };
  };
  const { laid, uv, at } = lay(PELAGIA);
  // The other navies' sheets lay what turns past `SIDE` flat, as a plate has a flat end.
  assert.ok(lay(SPEC).laid.flat > 0, 'mended for every navy: drop the condition');
  assert.equal(laid.flat, 0, 'a nose laid flat shows a hard edge round it from ahead');
  // As far along the sheet a station as along the skin, where up the axis the last two
  // stations at either end are a tenth of the step amidships.
  const rows = stations.map(({ y }) => {
    const v = [];
    for (let i = 0; i < uv.count; i++) if (Math.abs(at.getY(i) - y) < 1e-4) v.push(uv.getY(i));
    assert.ok(Math.max(...v) - Math.min(...v) < 1e-5, `the ring at ${y.toFixed(1)} is not level`);
    return v[0];
  });
  const steps = rows.slice(1).map((v, i) => v - rows[i]);
  assert.ok(Math.max(...steps) < 1.02 * Math.min(...steps), `uneven steps ${steps}`);
  // The pole closes each facet at its own middle and not at one angle for all twelve.
  const poles = new Set();
  for (let i = 0; i < uv.count; i++)
    if (Math.hypot(at.getX(i), at.getZ(i)) < 1e-6) poles.add(uv.getX(i).toFixed(3));
  assert.ok(poles.size >= 12, `${poles.size} places round a pole`);
});

test('an orb is banded fore and aft, and no pole of it faces the camera', () => {
  const lay = (geometry, [x, y, z], { table = PELAGIA, at = [0, 0, 0] } = {}) => {
    const orb = new THREE.Mesh(geometry, steel());
    orb.scale.set(x, y, z);
    orb.position.set(...at);
    const root = new THREE.Group();
    root.add(orb);
    layoutTrim(root, sheetLayout(table), table);
    const { position, uv } = orb.geometry.attributes;
    return Array.from({ length: uv.count }, (_, i) => ({
      at: [position.getX(i), position.getY(i), position.getZ(i)],
      u: uv.getX(i),
      v: uv.getY(i),
    }));
  };
  /** Whether every corner at one station along an axis stands at one height on the sheet. */
  const banded = (corners, axis) => {
    const rows = new Map();
    for (const { at, v } of corners) {
      const [lo, hi] = rows.get(at[axis].toFixed(4)) ?? [Infinity, -Infinity];
      rows.set(at[axis].toFixed(4), [Math.min(lo, v), Math.max(hi, v)]);
    }
    return [...rows.values()].every(([lo, hi]) => hi - lo < 1e-5);
  };
  const [X, Y, Z] = [0, 1, 2];
  const dome = () => new THREE.SphereGeometry(1, 16, 8, 0, 2 * Math.PI, 0, Math.PI / 2);
  const place = ({ u, v }) => `${u.toFixed(4)},${v.toFixed(4)}`;
  // Whichever way it is longer: a row of husks is one row, though the last is broader than long.
  for (const scale of [
    [180, 96, 161],
    [161, 96, 180],
    [9, 4, 9],
  ]) {
    const laid = lay(dome(), scale);
    assert.ok(banded(laid, X), `${scale}: not banded fore and aft`);
    assert.ok(!banded(laid, Y), `${scale}: ringed about its pole`);
    // Its crown is one place on the sheet, where a pole there was a ring of sixteen, and the
    // angle starts there, so the cut the unroll closes on is under it.
    const crown = laid.filter(({ at }) => at[Y] > 1 - 1e-6);
    assert.equal(new Set(crown.map(place)).size, 1);
    assert.ok(Math.abs(crown[0].u) < 1e-6, `${scale}: its crown is at ${crown[0].u}`);
  }
  // The line runs on a dome's foot, where its poles are, and not through the middle of its
  // height: a half sphere's skin is a half circle, so half way round to the pole is half way.
  const { v0, v1 } = bandsOf(true).find(({ rows }) => rows === 8);
  const half = lay(dome(), [20, 20, 20]).filter(({ at }) => Math.abs(at[X] - Math.SQRT1_2) < 1e-6);
  assert.ok(half.length > 0 && half.every(({ v }) => Math.abs((v - v0) / (v1 - v0) - 0.75) < 1e-3));
  // Past eight strakes it is drawn to its own size, waves and zones alike: a dome a quarter
  // of the size is the same picture, where at a nominal plate the great one's waves were teeth.
  assert.deepEqual(
    lay(dome(), [161, 96, 180]).map(place),
    lay(dome(), [161 / 4, 24, 45]).map(place)
  );
  // Its script may say athwart, as the Bastion's dome does. A dome two parts share is copied
  // for the second, and the script's word goes with the copy.
  assert.ok(banded(lay(bandAthwart(dome()), [161, 96, 180]), Z));
  const shared = bandAthwart(dome());
  const pair = [0, 1].map(() => new THREE.Mesh(shared, steel()));
  const both = new THREE.Group();
  both.add(...pair);
  layoutTrim(both, sheetLayout(PELAGIA), PELAGIA);
  assert.notEqual(pair[1].geometry, shared);
  for (const { geometry } of pair) {
    const { position, uv } = geometry.attributes;
    const corners = Array.from({ length: uv.count }, (_, i) => ({
      at: [position.getX(i), position.getY(i), position.getZ(i)],
      v: uv.getY(i),
    }));
    assert.ok(banded(corners, Z), 'a shared dome lost its script\'s word');
  }
  // A spindle keeps the axis it stands on, and so does every orb of another navy's sheet.
  const orb = () => new THREE.SphereGeometry(1, 16, 16);
  assert.ok(banded(lay(orb(), [6, 28, 6]), Y));
  assert.ok(!banded(lay(dome(), [161, 96, 180], { table: SPEC }), X));
  // A sphere is no spindle, though cut coarse it stands a little taller than it is wide.
  for (const cut of [
    [16, 8],
    [13, 7],
    [11, 5],
  ])
    assert.ok(banded(lay(new THREE.SphereGeometry(1, ...cut), [3, 3, 3]), X), `${cut}`);
});

test('the last bit of a corner moves nothing on the grown sheet', () => {
  // Sines and powers differ in that bit from one machine to another (#1742), and check.mjs
  // compares layouts to 1/4,096 of the sheet. Three kinds of tie turned on it here: a sphere's
  // height against its width, two corners at one height (a cap's rim and its centre), and a
  // facet square across the end of an orb, whose corners' angles have no middle.
  const shapes = {
    sphere: () => new THREE.SphereGeometry(11, 16, 8),
    'odd sphere': () => new THREE.SphereGeometry(5, 11, 5),
    dome: () => new THREE.SphereGeometry(40, 16, 8, 0, 2 * Math.PI, 0, Math.PI / 2),
    drum: () => new THREE.CylinderGeometry(6, 6, 20, 12),
    cone: () => new THREE.ConeGeometry(4, 9, 10),
    torus: () => new THREE.TorusGeometry(9, 2, 6, 16),
  };
  const lay = (geometry, turn) => {
    const mesh = new THREE.Mesh(geometry, steel());
    mesh.rotation.set(...turn);
    mesh.position.set(31.7, 4.1, -118.3);
    const root = new THREE.Group();
    root.add(mesh);
    layoutTrim(root, sheetLayout(PELAGIA), PELAGIA);
    const { index, attributes } = mesh.geometry;
    const uv = attributes.uv;
    // By triangle corner, since a nudge may split a vertex the plain shape did not.
    return Array.from({ length: index ? index.count : uv.count }, (_, k) => {
      const i = index ? index.getX(k) : k;
      return [uv.getX(i), uv.getY(i)];
    });
  };
  for (const [name, shape] of Object.entries(shapes))
    for (const turn of [
      [0, 0, 0],
      [0, 0, Math.PI / 2],
    ]) {
      const plain = lay(shape(), turn);
      for (let seed = 1; seed <= 24; seed++) {
        const geometry = shape();
        const { array } = geometry.attributes.position;
        const nudged = new Float64Array(array.length);
        let n = seed * 7919;
        for (let i = 0; i < array.length; i++) {
          n = (Math.imul(n, 1103515245) + 12345) >>> 0;
          nudged[i] = array[i] + (((n >>> 16) % 3) - 1) * 1e-13;
        }
        geometry.setAttribute('position', new THREE.BufferAttribute(nudged, 3));
        lay(geometry, turn).forEach(([u, v], k) => {
          const off = Math.hypot(u - plain[k][0], v - plain[k][1]);
          assert.ok(off < 1 / 4096, `${name}, corner ${k} moved ${off} of the sheet`);
        });
      }
    }
});

test('a cap stays in its band under the leaves, wherever its part stands', () => {
  // A drum off the keel. Its caps were measured from the world's origin, and on
  // a sheet of bands alone they still are: they land on another band of plates.
  const off = (table) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 10, 12), steel());
    drum.position.set(40, 6, -31);
    const root = new THREE.Group();
    root.add(drum);
    layoutTrim(root, sheetLayout(table), table);
    const { uv } = drum.geometry.attributes;
    return Array.from({ length: uv.count }, (_, i) => uv.getY(i));
  };
  assert.ok(off(PELAGIA).every((v) => v >= -1e-6 && v <= UNDER_LEAVES + 1e-6));
  assert.ok(
    off(SPEC).some((v) => v < 0 || v > 1),
    'mended for every navy: drop the condition'
  );
});

test('`untagged` lays a cladding out and leaves it bare', () => {
  const { root, slab, drum } = yard();
  const stone = new THREE.MeshStandardMaterial();
  stone.name = HADRON.untagged[0];
  drum.material = stone;
  const laid = layoutTrim(root, drawTrimSheet(HADRON), HADRON);
  assert.deepEqual([...laid.materials], ['steel']);
  assert.equal(slab.material.userData.trim, 'hadron');
  assert.equal(stone.userData.trim, undefined);
  const part = sceneParts(root).parts.find((p) => p.name === 'drum');
  assert.ok(part.uv0 && part.uv0.length === part.tris * 6, 'the drum was not laid out');
});

test('the Responsory is on the Knights sheet with its crystal bare', () => {
  const file = readGlb(join(repo, 'docs/concept-art/models/responsory-hadron.glb'));
  assert.equal(file.trim.sheet, HADRON.name);
  assert.deepEqual([...file.trim.materials].sort(), ['satin_alloy', 'satin_indigo']);
  assert.ok(file.parts.some((p) => p.material === 'satin_crystal'), 'no crystal to keep bare');
  for (const p of file.parts) assert.ok(p.uv0 && p.uv0.length === p.tris * 6, `${p.name} uv0`);
});

test('every model of the Commune is on its sheet, with the pale, the steel and the vein bare', () => {
  const models = join(repo, 'docs/concept-art/models');
  const files = readdirSync(models).filter((f) => f.endsWith('-pelagia.glb'));
  assert.equal(files.length, 28);
  const bare = new Set();
  for (const name of files) {
    const file = readGlb(join(models, name));
    assert.equal(file.trim.sheet, PELAGIA.name, name);
    const worn = new Set(file.trim.materials);
    for (const p of file.parts) {
      assert.ok(p.uv0 && p.uv0.length === p.tris * 6, `${name} ${p.name} uv0`);
      if (PELAGIA.untagged.includes(p.material)) {
        assert.ok(!worn.has(p.material), `${name} ${p.material}`);
        bare.add(p.material);
      }
    }
    assert.ok(worn.has('chitin_hull') || worn.has('deep_chlorophyll'), `${name} has a bare skin`);
  }
  assert.deepEqual([...bare].sort(), [...PELAGIA.untagged].sort());
});

test('the export tags the solid unlit materials for the sheet, and glb.mjs reads it back', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'trim-'));
  process.env.HULL_MODELS_OUT = dir;
  try {
    const { exportGlb } = await import('../kit.mjs');
    const { root } = yard();
    await exportGlb(root, 'yard.glb', { trim: SPEC });
    const file = readGlb(join(dir, 'yard.glb'));
    assert.deepEqual(file.trim, { sheet: SPEC.name, materials: ['steel'] });
    assert.equal(file.occlusion, null);
    assert.equal(file.parts.length, 4);
    for (const p of file.parts) assert.ok(p.uv0 && p.uv0.length === p.tris * 6, `${p.name} uv0`);
    // The sheet itself is not in the file: no image at all.
    const { readFileSync, writeFileSync } = await import('node:fs');
    const bytes = readFileSync(join(dir, 'yard.glb'));
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
    assert.equal(json.images, undefined);
    assert.equal(json.materials.find((m) => m.name === 'steel').extras.trim, SPEC.name);
    // Beside an occlusion map, the tag and the map both land.
    await exportGlb(yard().root, 'both.glb', { trim: SPEC, occlusion: { size: 64, reach: 6 } });
    const both = readGlb(join(dir, 'both.glb'));
    assert.ok(both.trim && both.occlusion);
    assert.equal(both.occlusion.texCoord, 1);
    // Stripped of its image, the file keeps the layout and the tag.
    writeFileSync(
      join(dir, 'bare.glb'),
      Buffer.from(stripImages(readFileSync(join(dir, 'both.glb'))))
    );
    const bare = readGlb(join(dir, 'bare.glb'));
    assert.deepEqual(bare.trim, both.trim);
    assert.equal(bare.occlusion, null);
    assert.equal(bare.parts.length, 4);
  } finally {
    delete process.env.HULL_MODELS_OUT;
    rmSync(dir, { recursive: true, force: true });
  }
});
