/**
 * kit.mjs `exportGlb` writes a flat face a facet for a finish that asks for it
 * (`flatShading`), since glTF has no word for it (#2255). What a reader of the
 * file relies on: each triangle's corners carry that triangle's own normal,
 * outward; no corner moved and no triangle was added, so the maps, outlines and
 * measures read the part they read before; a finish that does not ask is
 * written as three built it; and the scene the script built is handed back as
 * it was. And the Knights' hulls and yards, whose table asks, against their files.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as THREE from 'three';
import { MODELS } from '../coplanar.mjs';
import { readGlb } from '../glb.mjs';
import { faceNormals } from '../kit.mjs';

const finish = (name, flatShading = false) =>
  Object.assign(new THREE.MeshStandardMaterial({ flatShading }), { name });

/** A four-sided blade that tapers, by lathe: three shares its normals round the rim. */
const blade = () =>
  new THREE.LatheGeometry(
    [new THREE.Vector2(0, 0), new THREE.Vector2(2, 3), new THREE.Vector2(0, 9)],
    4
  );

/** The unit normal a triangle's winding gives it, or null for one of no area. */
function facing(positions, t) {
  const [a, b, c] = [0, 3, 6].map((k) => Array.from(positions.slice(t * 9 + k, t * 9 + k + 3)));
  const u = b.map((v, i) => v - a[i]);
  const w = c.map((v, i) => v - a[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const size = Math.hypot(...n);
  return size < 1e-6 ? null : n.map((v) => v / size);
}

/** The widest a corner's normal in a part stands off its own triangle's, degrees. */
function widestLean({ positions, normals, tris, mirrored }) {
  let least = 1;
  for (let t = 0; t < tris; t++) {
    const face = facing(positions, t);
    if (face === null) continue;
    for (let k = 0; k < 3; k++) {
      const n = Array.from(normals.slice(t * 9 + k * 3, t * 9 + k * 3 + 3));
      assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-3, 'a normal of no unit length');
      const dot = n[0] * face[0] + n[1] * face[1] + n[2] * face[2];
      least = Math.min(least, mirrored ? -dot : dot);
    }
  }
  return (Math.acos(Math.max(-1, Math.min(1, least))) * 180) / Math.PI;
}

test('a finish that asks is written a flat face a facet, and the scene is handed back', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'flat-'));
  const was = process.env.HULL_MODELS_OUT;
  process.env.HULL_MODELS_OUT = dir;
  try {
    const { exportGlb } = await import('../kit.mjs');
    const root = new THREE.Group();
    const flat = new THREE.Mesh(blade(), finish('satin', true));
    const round = new THREE.Mesh(blade(), finish('steel'));
    const port = new THREE.Mesh(blade(), finish('satin_port', true));
    [flat.name, round.name, port.name] = ['flat', 'round', 'port'];
    port.scale.z = -1;
    root.add(flat, round, port);
    const built = flat.geometry;
    const before = Array.from(built.attributes.normal.array);
    await exportGlb(root, 'blade.glb');
    assert.equal(flat.geometry, built, 'the scene kept the flattened part');
    assert.deepEqual(Array.from(built.attributes.normal.array), before);

    const parts = new Map(readGlb(join(dir, 'blade.glb')).parts.map((p) => [p.name, p]));
    assert.ok(widestLean(parts.get('flat')) < 0.1, `${widestLean(parts.get('flat'))}`);
    assert.ok(widestLean(parts.get('port')) < 0.1, `${widestLean(parts.get('port'))}`);
    // Three's own lathe leans: that is what the flag is for, and what a lamp keeps.
    assert.ok(widestLean(parts.get('round')) > 20, `${widestLean(parts.get('round'))}`);
    assert.equal(parts.get('flat').tris, parts.get('round').tris);
    assert.deepEqual(parts.get('flat').positions, parts.get('round').positions);
  } finally {
    if (was === undefined) delete process.env.HULL_MODELS_OUT;
    else process.env.HULL_MODELS_OUT = was;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a flat quad is four corners and not six, and a point keeps the normal it had', () => {
  const box = faceNormals(new THREE.BoxGeometry(2, 1, 4));
  assert.equal(box.attributes.position.count, 24);
  assert.equal(box.index.count, 36);
  // The lathe's two poles draw a triangle of no area a side: no normal there has no length.
  const { normal } = faceNormals(blade()).attributes;
  for (let i = 0; i < normal.count; i++)
    assert.ok(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > 0.99, `corner ${i}`);
});

test('every cladding on a Knights hull or yard is flat in its file', () => {
  const files = readdirSync(MODELS).filter((f) => f.endsWith('-hadron.glb'));
  // Twenty hulls, and since #2258 eight yards.
  assert.equal(files.length, 28);
  for (const file of files) {
    const { parts } = readGlb(join(MODELS, file));
    const satin = parts.filter((p) => p.material.startsWith('satin_'));
    assert.ok(satin.length > 0, `${file} wears none`);
    for (const part of satin) {
      const lean = widestLean(part);
      assert.ok(lean < 0.5, `${file} ${part.name} leans ${lean.toFixed(1)} degrees`);
    }
  }
});
