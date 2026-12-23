/**
 * The ground edge on the Knights' hulls (docs/art-direction.md, "A navy's
 * surface"; #2255). What that section promises: a line runs along every convex
 * crease of the alloy and the crystal over 25 degrees and along no other side; a
 * fragment knows how far it stands from its nearest edge in metres; the line
 * multiplies the material's own ink and is no lamp and no colour; and it is
 * High's alone, on the hulls and not on the navy's structures. The runner draws
 * nothing, so what is held is the geometry and who wears it. A frame through
 * run-game holds the program.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderLib,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Faction, StructureKind, UnitKind } from '@echoes/shared';
import { buildTemplate, slugFor, type RosterModelKey } from '../src/game/rosterModels.ts';
import { ACTIVE_PALETTE } from '../src/game/palette.ts';
import {
  GROUND_EDGE_ANCHORS,
  GROUND_EDGE_ATTRIBUTE,
  groundEdges,
  installGroundEdge,
  patchGroundEdge,
} from '../src/game/groundEdge.ts';
import { navyEdge } from '../src/game/navySurfaces.ts';
import { NAVY_EDGES } from '../src/game/navySurfaces.generated.ts';

const RULE = { halfM: 0.18, lift: 1.7, deg: 25 };
/** Farther than any corner of a model stands from a side. */
const FAR = 500;

/** Two faces that meet along z at the origin, each `run` across, the second turned `deg` down from the first. */
function fold(deg: number, run = 4): BufferGeometry {
  const turn = (deg * Math.PI) / 180;
  const far = [run * Math.cos(turn), -run * Math.sin(turn)] as const;
  // prettier-ignore
  const corners = [
    [-run, 0, 5], [0, 0, 5], [0, 0, -5], [-run, 0, 5], [0, 0, -5], [-run, 0, -5],
    [0, 0, 5], [far[0], far[1], 5], [far[0], far[1], -5], [0, 0, 5], [far[0], far[1], -5], [0, 0, -5],
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners.flat()), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** The sides of each triangle that carry a line, as the midpoints of the sides, "x y z". */
function ground(geometry: BufferGeometry): string[] {
  const at = geometry.getAttribute('position');
  const edge = geometry.getAttribute(GROUND_EDGE_ATTRIBUTE);
  const out: string[] = [];
  for (let corner = 0; corner < at.count; corner += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [corner + k, corner + ((k + 1) % 3), corner + ((k + 2) % 3)];
      if (edge.getComponent(a, k) > FAR) continue;
      // The side's own two corners stand on it, and the one opposite stands off it.
      assert.equal(edge.getComponent(b, k), 0);
      assert.equal(edge.getComponent(c, k), 0);
      assert.ok(edge.getComponent(a, k) > 0);
      out.push([0, 1, 2].map((i) => (at.getComponent(b, i) + at.getComponent(c, i)) / 2).join(' '));
    }
  return out;
}

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
async function template(key: RosterModelKey, high: boolean): Promise<Mesh[]> {
  const bytes = readFileSync(new URL(`${slugFor(key)}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene } = await new GLTFLoader().parseAsync(buffer as ArrayBuffer, '');
  const meshes: Mesh[] = [];
  buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, high).root.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  return meshes;
}
const named = (mesh: Mesh): string => (mesh.material as Material).name;

describe('where a ground edge runs', () => {
  it("is a box's twelve edges, each from both its faces, and none of its diagonals", () => {
    const box = groundEdges(new BoxGeometry(20, 4, 6), RULE);
    const sides = ground(box);
    assert.equal(sides.length, 24);
    const edges = new Set(sides);
    assert.equal(edges.size, 12);
    // An edge's middle stands on two of the box's six planes. A diagonal's stands on one.
    for (const middle of edges) {
      const [x, y, z] = middle.split(' ').map(Number) as [number, number, number];
      const on = [Math.abs(x) === 10, Math.abs(y) === 2, Math.abs(z) === 3];
      assert.equal(on.filter(Boolean).length, 2, middle);
    }
  });

  it('is a fold outward of more than the rule, and no join and no shallow one', () => {
    // The two outer rims and the four ends of each strip are the rim of an open
    // shell, which is ground too, so the crease is asked for by its place.
    const crease = (deg: number): boolean => ground(groundEdges(fold(deg), RULE)).includes('0 0 0');
    assert.equal(crease(24), false, 'a shallow fold');
    assert.equal(crease(26), true, 'a fold past the rule');
    assert.equal(crease(90), true, 'a corner');
    assert.equal(crease(-90), false, 'an inward corner: a wing in its body');
    assert.equal(crease(0), false, 'a flat plate');
  });

  it("is an open shell's rim and never the line across it", () => {
    const sides = ground(groundEdges(new PlaneGeometry(6, 4), RULE));
    assert.deepEqual(sides.sort(), ['-3 0 0', '0 -2 0', '0 2 0', '3 0 0']);
  });

  it('says how far a place stands from it, exactly across a face', () => {
    // On the box's top face, 20 by 6: a place 1 m in from the near long side.
    const box = groundEdges(new BoxGeometry(20, 4, 6), RULE);
    const at = box.getAttribute('position');
    const edge = box.getAttribute(GROUND_EDGE_ATTRIBUTE);
    let read = 0;
    for (let i = 0; i < at.count; i += 3) {
      if (![0, 1, 2].every((k) => at.getY(i + k) === 2)) continue;
      // Barycentric weights of (x, z) in the triangle, then the three distances by them.
      const [ax, az, bx, bz, cx, cz] = [0, 1, 2].flatMap((k) => [at.getX(i + k), at.getZ(i + k)]);
      const whole = (bx! - ax!) * (cz! - az!) - (cx! - ax!) * (bz! - az!);
      const [x, z] = [3, 2];
      const w1 = ((x - ax!) * (cz! - az!) - (cx! - ax!) * (z - az!)) / whole;
      const w2 = ((bx! - ax!) * (z - az!) - (x - ax!) * (bz! - az!)) / whole;
      const weights = [1 - w1 - w2, w1, w2];
      if (weights.some((w) => w < 0)) continue;
      const near = [0, 1, 2].map((k) =>
        weights.reduce((sum, w, corner) => sum + w * edge.getComponent(i + corner, k), 0)
      );
      assert.ok(Math.abs(Math.min(...near) - 1) < 1e-5, `${near}`);
      read++;
    }
    assert.equal(read, 1);
  });

  it('comes back unshared, with every corner where it was and no triangle more', () => {
    const box = new BoxGeometry(20, 4, 6);
    const flat = box.toNonIndexed();
    const edged = groundEdges(box, RULE);
    assert.equal(edged.index, null);
    assert.deepEqual(edged.getAttribute('position').array, flat.getAttribute('position').array);
    assert.deepEqual(edged.getAttribute('normal').array, flat.getAttribute('normal').array);
    assert.equal(
      edged.getAttribute(GROUND_EDGE_ATTRIBUTE).count,
      flat.getAttribute('position').count
    );
  });
});

describe('who wears a ground edge', () => {
  it("is the Knights' two hull finishes and nothing else of any navy", () => {
    assert.deepEqual(Object.keys(NAVY_EDGES), ['hadron']);
    assert.deepEqual(Object.keys(NAVY_EDGES.hadron!).sort(), ['satin_alloy', 'satin_crystal']);
    assert.equal(navyEdge('hadron', 'satin_alloy'), NAVY_EDGES.hadron!.satin_alloy);
    assert.equal(navyEdge('hadron', 'pale_alloy'), null);
    assert.equal(navyEdge('pelagia', 'chitin_hull'), null);
  });

  it('is a hull at High: its alloy and its crystal, no lamp, no other finish, and Low untouched', async () => {
    const key = { unit: UnitKind.Clarion, faction: Faction.Hadron };
    const [low, high] = [await template(key, false), await template(key, true)];
    assert.deepEqual(high.map(named), low.map(named), 'an edge split a material into two draws');
    const worn = high.filter((mesh) => mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE));
    assert.deepEqual(worn.map(named).sort(), ['satin_alloy', 'satin_crystal']);
    high.forEach((mesh, i) => {
      const material = mesh.material as MeshStandardMaterial;
      const edged = worn.includes(mesh);
      assert.equal(material.userData.groundEdge, edged ? true : undefined, material.name);
      assert.equal(material.customProgramCacheKey().includes(':ground-edge'), edged, material.name);
      // Gate 4: the ink is the recolour's. Gate 3: so is the light.
      const plain = low[i]!.material as MeshStandardMaterial;
      assert.deepEqual(material.color, plain.color, `${material.name} changed its ink`);
      assert.equal(material.emissiveIntensity, plain.emissiveIntensity);
      assert.equal(low[i]!.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), false);
      assert.doesNotMatch(plain.customProgramCacheKey(), /ground-edge/);
      const triangles = (one: Mesh): number =>
        (one.geometry.index ?? one.geometry.getAttribute('position')).count / 3;
      assert.equal(triangles(mesh), triangles(low[i]!), `${material.name} gained a triangle`);
    });
    assert.ok(high.some((mesh) => (mesh.material as MeshStandardMaterial).emissive.getHex() !== 0));
  });

  it("is none of the Knights' structures, which keep the finish they had", async () => {
    // The Bastion's file carries a baked occlusion map, which nothing here can decode.
    const yard = { structure: StructureKind.Foundry, faction: Faction.Hadron };
    for (const mesh of await template(yard, true))
      assert.equal(mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), false, named(mesh));
  });

  it('refuses a lamp, and chains onto the hook a material already carries', () => {
    const lamp = new MeshStandardMaterial({ emissive: 0xc9a6ff });
    assert.equal(installGroundEdge(lamp, RULE, 1), false);
    assert.equal(lamp.onBeforeCompile, Material.prototype.onBeforeCompile);

    const plate = new MeshStandardMaterial();
    let earlier = 0;
    plate.onBeforeCompile = () => {
      earlier++;
    };
    plate.customProgramCacheKey = () => 'earlier';
    assert.equal(installGroundEdge(plate, RULE, 2), true);
    assert.equal(plate.customProgramCacheKey(), 'earlier:ground-edge');
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    };
    plate.onBeforeCompile(shader as never, null as never);
    assert.equal(earlier, 1, 'the earlier hook did not run');
    assert.deepEqual(shader.uniforms.uGroundEdge!.value, [0.18, 1.7, 2]);
  });
});

describe("the edge in three's own standard program", () => {
  it('finds each anchor, and only multiplies the ink the material already has', () => {
    const shader = {
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    };
    for (const anchor of GROUND_EDGE_ANCHORS.vertex)
      assert.ok(shader.vertexShader.includes(anchor), `vertex: ${anchor}`);
    for (const anchor of GROUND_EDGE_ANCHORS.fragment)
      assert.ok(shader.fragmentShader.includes(anchor), `fragment: ${anchor}`);
    patchGroundEdge(shader);
    assert.match(shader.vertexShader, /vGroundEdge = groundEdge \* uGroundEdge\.z;/);
    const written = shader.fragmentShader
      .split('\n')
      .filter(
        (line) => /[Ee]dge/.test(line) && /(diffuseColor|totalEmissive|gl_FragColor)/.test(line)
      );
    assert.equal(written.length, 1, 'the edge writes more than the ink');
    // One factor over all three channels, so the hue is the faction's still.
    assert.match(written[0]!, /diffuseColor\.rgb \*= mix\( 1\.0, uGroundEdge\.y, /);
    assert.doesNotMatch(
      shader.fragmentShader,
      /texture2D\([^)]*[Ee]dge/,
      'the edge reads a texture'
    );
  });
});
