/**
 * The edge on the Knights' hulls and on the Consortium's plate (docs/art-direction.md,
 * "A navy's surface"; #2255, #2296). What that section promises: a line runs along every
 * convex crease of the finish over 25 degrees, whole, and along no other
 * side, a 5 cm step included; a fragment knows how far it stands from its nearest
 * edge in metres; it is no lamp and no colour, so the Knights' multiplies the material's own ink
 * and the Consortium's is the grey under its finish; and it is an own model's alone, on both navies' hulls
 * and yards (#2258), but on none of the Consortium's fittings. The runner draws nothing, so what is
 * held is the geometry and who wears it. A frame through run-game holds the program.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  Path,
  Plane,
  PlaneGeometry,
  ShaderLib,
  Shape,
  Triangle,
  Vector2,
  Vector3,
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
import { navyEdge, navySurface } from '../src/game/navySurfaces.ts';
import { NAVY_EDGES, type NavyEdge } from '../src/game/navySurfaces.generated.ts';

const RULE = { halfM: 0.18, lift: 1.7, deg: 25 };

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

/** A plate a metre thick over a plan, `[x, z]` points, its upper face at y 1: hadron.mjs lays them so. */
function plate(
  plan: readonly (readonly [number, number])[],
  well: typeof plan = []
): BufferGeometry {
  const shape = new Shape(plan.map(([x, z]) => new Vector2(x, z)));
  if (well.length > 0) shape.holes.push(new Path(well.map(([x, z]) => new Vector2(x, z))));
  // The plan's second axis comes out as -z, so a place is asked for at -z too.
  return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

/** How far a place on a part stands from its nearest edge line, as a fragment there reads it. */
function reads(geometry: BufferGeometry, place: readonly [number, number, number]): number {
  const at = geometry.getAttribute('position');
  const edge = geometry.getAttribute(GROUND_EDGE_ATTRIBUTE);
  const p = new Vector3(...place);
  const [triangle, weights] = [new Triangle(), new Vector3()];
  let nearest = Infinity;
  let on = 0;
  for (let i = 0; i < at.count; i += 3) {
    triangle.setFromAttributeAndIndices(at as BufferAttribute, i, i + 1, i + 2);
    if (triangle.getArea() < 1e-9 || !triangle.containsPoint(p)) continue;
    if (Math.abs(triangle.getPlane(new Plane()).distanceToPoint(p)) > 1e-5) continue;
    triangle.getBarycoord(p, weights);
    on++;
    for (let slot = 0; slot < edge.itemSize; slot++) {
      const read = [0, 1, 2].reduce(
        (sum, k) => sum + weights.getComponent(k) * edge.getComponent(i + k, slot),
        0
      );
      nearest = Math.min(nearest, read);
    }
  }
  assert.ok(on > 0, `no face at ${place}`);
  return nearest;
}
/** Past the line's half-width a fragment draws no line, so how far past it stands is nobody's business. */
const drawn = (distance: number): number => Math.min(distance, RULE.halfM);

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
async function template(key: RosterModelKey, own: boolean): Promise<Mesh[]> {
  const bytes = readFileSync(new URL(`${slugFor(key)}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene } = await new GLTFLoader().parseAsync(buffer as ArrayBuffer, '');
  const meshes: Mesh[] = [];
  buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, own).root.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  return meshes;
}
const named = (mesh: Mesh): string => (mesh.material as Material).name;

describe('where a ground edge runs', () => {
  it("is a box's twelve edges, read exactly over each face and never along a diagonal", () => {
    const [x, y, z] = [10, 2, 3];
    const box = groundEdges(new BoxGeometry(2 * x, 2 * y, 2 * z), RULE);
    // Right into the corners, where each face is split and one half once lost the other's line.
    for (const a of [-1, -0.99, -0.6, 0, 0.3, 0.97, 1])
      for (const b of [-1, -0.96, -0.5, 0, 0.5, 0.96, 1]) {
        const near = (half: number, t: number): number => half * (1 - Math.abs(t));
        const top = Math.min(near(x, a), near(z, b));
        assert.ok(Math.abs(drawn(reads(box, [a * x, y, b * z])) - drawn(top)) < 1e-5, `${a} ${b}`);
        const side = Math.min(near(x, a), near(y, b));
        assert.ok(Math.abs(drawn(reads(box, [a * x, b * y, z])) - drawn(side)) < 1e-5);
      }
  });

  it('is a fold outward of more than the rule, and no join and no shallow one', () => {
    // 5 cm from the fold and well clear of the shell's own rims.
    const line = (deg: number): boolean =>
      reads(groundEdges(fold(deg), RULE), [-0.05, 0, 1]) < RULE.halfM;
    assert.equal(line(24), false, 'a shallow fold');
    assert.equal(line(26), true, 'a fold past the rule');
    assert.equal(line(90), true, 'a corner');
    assert.equal(line(-90), false, 'an inward corner: a wing in its body');
    assert.equal(line(0), false, 'a flat plate');
  });

  it("is an open shell's rim and never the line across it", () => {
    const sheet = groundEdges(new PlaneGeometry(6, 4), RULE);
    assert.ok(Math.abs(reads(sheet, [2.95, 1.2, 0]) - 0.05) < 1e-5);
    assert.ok(Math.abs(reads(sheet, [-1, -1.9, 0]) - 0.1) < 1e-5);
    // The middle of the sheet is on its diagonal.
    assert.equal(drawn(reads(sheet, [0, 0, 0])), RULE.halfM);
  });

  it('is no step a plate makes to pass under its strip, and still the rim above it', () => {
    // A 10 by 4 m plate whose far rim steps in from x 3 to x 7, as `rebate` cuts it.
    const stepped = (deep: number): BufferGeometry =>
      groundEdges(
        plate([
          [0, 0],
          [10, 0],
          [10, 4],
          [7, 4],
          [7, 4 - deep],
          [3, 4 - deep],
          [3, 4],
          [0, 4],
        ]),
        RULE
      );
    const under = stepped(0.05);
    // On the rim's own face, half way up it: beside the step, and beside the plate's real corner.
    assert.equal(drawn(reads(under, [2.9, 0.5, -4])), RULE.halfM, 'the step is drawn');
    assert.ok(Math.abs(reads(under, [0.1, 0.5, -4]) - 0.1) < 1e-5, 'the corner is not');
    // And along its upper edge, beside the step as anywhere.
    assert.ok(Math.abs(reads(under, [2.9, 0.95, -4]) - 0.05) < 1e-5);
    assert.ok(Math.abs(reads(under, [5, 0.95, -3.95]) - 0.05) < 1e-5);
    // A deeper one is a notch, and a notch has edges.
    assert.ok(Math.abs(reads(stepped(0.3), [2.9, 0.5, -4]) - 0.1) < 1e-5);
  });

  it('stops where its crease does: a well in a deck throws no line across it', () => {
    const deck = groundEdges(
      plate(
        [
          [0, 0],
          [20, 0],
          [20, 10],
          [0, 10],
        ],
        [
          [8, 4],
          [8, 6],
          [12, 6],
          [12, 4],
        ]
      ),
      RULE
    );
    // Beside the well, on its own line; and in line with that, two metres past its end.
    assert.ok(Math.abs(reads(deck, [10, 1, -3.9]) - 0.1) < 1e-5);
    for (const along of [6, 5, 14, 15])
      for (const off of [3.95, 4.05, 5.95, 6.05])
        assert.equal(drawn(reads(deck, [along, 1, -off])), RULE.halfM, `${along} ${off}`);

    // An L, its two arms parted by a seam that runs on from the inside corner's own edge.
    const corner = new BufferGeometry();
    // prettier-ignore
    const faces = [
      [0, 0], [10, 4], [10, 0], [0, 0], [6, 4], [10, 4], [0, 0], [0, 4], [6, 4],
      [0, 4], [6, 10], [6, 4], [0, 4], [0, 10], [6, 10],
    ];
    const flat = new Float32Array(faces.flatMap(([x, z]) => [x!, 0, z!]));
    corner.setAttribute('position', new BufferAttribute(flat, 3));
    corner.computeVertexNormals();
    const ell = groundEdges(corner, RULE);
    assert.ok(Math.abs(reads(ell, [8, 0, 3.9]) - 0.1) < 1e-5, 'the inside edge has no line');
    assert.ok(Math.abs(reads(ell, [5.9, 0, 7]) - 0.1) < 1e-5, 'the other has none');
    for (const x of [1, 3, 5]) assert.equal(drawn(reads(ell, [x, 0, 3.95])), RULE.halfM, `${x}`);
  });

  it('comes back unshared, with every corner where it was and no triangle more', () => {
    const box = new BoxGeometry(20, 4, 6);
    const flat = box.toNonIndexed();
    const edged = groundEdges(box, RULE);
    assert.equal(edged.index, null);
    assert.deepEqual(edged.getAttribute('position').array, flat.getAttribute('position').array);
    assert.deepEqual(edged.getAttribute('normal').array, flat.getAttribute('normal').array);
    const edge = edged.getAttribute(GROUND_EDGE_ATTRIBUTE);
    assert.equal(edge.count, flat.getAttribute('position').count);
    // One vec4: a quad's four sides, and one varying.
    assert.equal(edge.itemSize, 4);
  });
});

describe('who wears an edge', () => {
  it("is three of the Knights' finishes, ground, and the Consortium's three plates, worn", () => {
    assert.deepEqual(Object.keys(NAVY_EDGES).sort(), ['bathyarch', 'hadron']);
    assert.deepEqual(Object.keys(NAVY_EDGES.hadron!).sort(), [
      'satin_alloy',
      'satin_crystal',
      'satin_table',
    ]);
    // The ring round a cut stone's table is the crystal's own line (#2272).
    assert.deepEqual(navyEdge('hadron', 'satin_table'), navyEdge('hadron', 'satin_crystal'));
    // The Consortium's painted gear has none: what wears off a hook is on the sheet, chip by chip.
    const plates = ['hull_black', 'iron_grey', 'oxide_rust'];
    assert.deepEqual(Object.keys(NAVY_EDGES.bathyarch!).sort(), plates);
    for (const { lift, worn } of Object.values(NAVY_EDGES.hadron!))
      assert.ok(lift! > 1 && worn === undefined);
    for (const { lift, worn } of Object.values(NAVY_EDGES.bathyarch!))
      assert.ok(worn !== undefined && lift === undefined);
    assert.equal(navyEdge('hadron', 'satin_alloy'), NAVY_EDGES.hadron!.satin_alloy);
    assert.equal(navyEdge('hadron', 'satin_indigo'), null);
    assert.equal(navyEdge('pelagia', 'chitin_hull'), null);
  });

  it('is on an own hull’s alloy, crystal and stone tables, on no lamp, no other finish and no contact', async () => {
    const key = { unit: UnitKind.Clarion, faction: Faction.Hadron };
    const [contact, own] = [await template(key, false), await template(key, true)];
    assert.deepEqual(own.map(named), contact.map(named), 'an edge split a material into two draws');
    const worn = own.filter((mesh) => mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE));
    assert.deepEqual(worn.map(named).sort(), ['satin_alloy', 'satin_crystal', 'satin_table']);
    own.forEach((mesh, i) => {
      const material = mesh.material as MeshStandardMaterial;
      const edged = worn.includes(mesh);
      assert.equal(material.userData.groundEdge, edged ? true : undefined, material.name);
      assert.equal(material.customProgramCacheKey().includes(':ground-edge'), edged, material.name);
      // Gate 4: the ink is the recolour's. Gate 3: so is the light.
      const plain = contact[i]!.material as MeshStandardMaterial;
      assert.deepEqual(material.color, plain.color, `${material.name} changed its ink`);
      assert.equal(material.emissiveIntensity, plain.emissiveIntensity);
      assert.equal(contact[i]!.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), false);
      assert.doesNotMatch(plain.customProgramCacheKey(), /ground-edge/);
      const triangles = (one: Mesh): number =>
        (one.geometry.index ?? one.geometry.getAttribute('position')).count / 3;
      assert.equal(triangles(mesh), triangles(contact[i]!), `${material.name} gained a triangle`);
    });
    assert.ok(own.some((mesh) => (mesh.material as MeshStandardMaterial).emissive.getHex() !== 0));
  });

  it("is a Knights yard's too, three and a third times as wide on the opening base (#2258)", async () => {
    // The Bastion's file carries a baked occlusion map, which nothing here can decode.
    for (const [structure, size] of [
      [StructureKind.Foundry, 10 / 3],
      [StructureKind.Refinery, 1],
    ] as const) {
      const key = { structure, faction: Faction.Hadron };
      const [contact, own] = [await template(key, false), await template(key, true)];
      assert.deepEqual(
        own.map(named),
        contact.map(named),
        'an edge split a material into two draws'
      );
      for (const mesh of contact)
        assert.equal(mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), false, named(mesh));
      for (const mesh of own) {
        const name = named(mesh);
        const edge = NAVY_EDGES.hadron![name];
        assert.equal(mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), edge !== undefined, name);
        if (edge === undefined) continue;
        const shader = {
          uniforms: {} as Record<string, { value: number[] }>,
          vertexShader: ShaderLib.physical.vertexShader,
          fragmentShader: ShaderLib.physical.fragmentShader,
        };
        (mesh.material as MeshStandardMaterial).onBeforeCompile(shader as never, null as never);
        const [halfM, lift] = shader.uniforms.uGroundEdge!.value;
        assert.ok(Math.abs(halfM! - edge.halfM * size) < 1e-9, `${slugFor(key)} ${name}: ${halfM}`);
        assert.equal(lift, edge.lift, 'a wider line came out brighter');
        // The plates go with the line: one tile over as many times the metres.
        const [tiles] = shader.uniforms.uNavyScale?.value ?? [];
        const { tileM } = navySurface('hadron', name) ? navySurface('hadron', name)!.scale : {};
        assert.ok(tileM === undefined || Math.abs(tiles! - 1 / (tileM * size)) < 1e-9, name);
      }
    }
  });

  it("is every plate of the Consortium's, hull or yard, and on no contact", async () => {
    for (const key of [
      { unit: UnitKind.Corvette, faction: Faction.Bathyarch },
      { structure: StructureKind.Foundry, faction: Faction.Bathyarch },
    ]) {
      const [contact, own] = [await template(key, false), await template(key, true)];
      assert.deepEqual(
        own.map(named),
        contact.map(named),
        'an edge split a material into two draws'
      );
      for (const mesh of contact)
        assert.equal(mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), false, named(mesh));
      for (const mesh of own) {
        const plate = NAVY_EDGES.bathyarch![named(mesh)] !== undefined;
        assert.equal(mesh.geometry.hasAttribute(GROUND_EDGE_ATTRIBUTE), plate, named(mesh));
        const program = (mesh.material as MeshStandardMaterial).customProgramCacheKey();
        assert.equal(program.includes(':worn-edge'), plate, named(mesh));
        assert.doesNotMatch(program, /ground-edge/);
      }
    }
  });

  it('is on no fitting: a small part, or a thin one, wears no worn line', () => {
    const lined = (rule: NavyEdge, ...size: [number, number, number]): boolean => {
      const { array } = groundEdges(new BoxGeometry(...size), rule).getAttribute(
        GROUND_EDGE_ATTRIBUTE
      );
      return Math.min(...array) < rule.halfM;
    };
    for (const [name, rule] of Object.entries(NAVY_EDGES.bathyarch!)) {
      const [long, across] = rule.worn!.leastM;
      assert.equal(lined(rule, long + 0.1, across + 0.1, 1), true, `${name}: a plate`);
      assert.equal(lined(rule, 1, across + 0.1, long + 0.1), true, `${name}: a plate, turned`);
      assert.equal(lined(rule, long - 0.1, across + 0.1, 1), false, `${name}: a box`);
      assert.equal(lined(rule, 30, across - 0.1, 1), false, `${name}: a rail`);
    }
    // The Knights' line is on every part they have, down to a fin.
    assert.equal(lined(RULE, 1, 1, 0.2), true);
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
    assert.equal(shader.uniforms.uGroundWorn, undefined);
  });
});

describe("the edge in three's own standard program", () => {
  const standard = () => ({
    vertexShader: ShaderLib.physical.vertexShader,
    fragmentShader: ShaderLib.physical.fragmentShader,
  });
  /** The lines of a patched program that write the colour, and name the edge. */
  const writes = ({ fragmentShader }: { fragmentShader: string }): string[] =>
    fragmentShader
      .split('\n')
      .filter(
        (line) => /[Ee]dge/.test(line) && /(diffuseColor|totalEmissive|gl_FragColor)/.test(line)
      );

  it('finds each anchor, and only multiplies the ink the material already has', () => {
    const shader = standard();
    for (const anchor of GROUND_EDGE_ANCHORS.vertex)
      assert.ok(shader.vertexShader.includes(anchor), `vertex: ${anchor}`);
    for (const anchor of GROUND_EDGE_ANCHORS.fragment)
      assert.ok(shader.fragmentShader.includes(anchor), `fragment: ${anchor}`);
    patchGroundEdge(shader);
    assert.match(shader.vertexShader, /vGroundEdge = groundEdge \* uGroundEdge\.z;/);
    const written = writes(shader);
    assert.equal(written.length, 1, 'the edge writes more than the ink');
    // One factor over all three channels, so the hue is the faction's still.
    assert.match(written[0]!, /diffuseColor\.rgb \*= mix\( 1\.0, uGroundEdge\.y, /);
    assert.doesNotMatch(
      shader.fragmentShader,
      /texture2D\([^)]*[Ee]dge/,
      'the edge reads a texture'
    );
  });

  it('shows a grey under a worn finish and no hue, and breaks by a noise fixed on the hull', () => {
    const shader = standard();
    patchGroundEdge(shader, true);
    assert.match(shader.vertexShader, /vGroundAt = position \* uGroundEdge\.z;/);
    const written = writes(shader);
    assert.equal(written.length, 1, 'the edge writes more than the ink');
    // One number in all three channels: metal, which no palette colours (gate 4).
    assert.match(written[0]!, /mix\( diffuseColor\.rgb, vec3\( uGroundEdge\.y \), /);
    assert.match(shader.fragmentShader, /edgeNoise\( vGroundAt \/ 0\.9 \)/);
    assert.doesNotMatch(shader.fragmentShader, /texture2D\([^)]*[Ee]dge/);

    const material = new MeshStandardMaterial();
    const rule = NAVY_EDGES.bathyarch!.iron_grey!;
    assert.equal(installGroundEdge(material, rule, 1), true);
    const installed = { uniforms: {} as Record<string, { value: unknown }>, ...standard() };
    material.onBeforeCompile(installed as never, null as never);
    assert.deepEqual(installed.uniforms.uGroundEdge!.value, [rule.halfM, rule.worn!.bare, 1]);
    assert.equal(installed.uniforms.uGroundWorn!.value, rule.worn!.share);
  });
});
