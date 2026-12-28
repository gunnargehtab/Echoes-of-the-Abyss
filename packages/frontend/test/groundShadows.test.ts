/**
 * An own hull's shadow on the ground at High (docs/art-direction.md, "A hull's
 * shadow on the ground"; #2216): its shape is the model's plan, it lies on the
 * drawn ground's own quads straight under the hull, and it multiplies the
 * canvas so a glow keeps its hue.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  Euler,
  Group,
  type InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  OneFactor,
  type ShaderMaterial,
  SrcColorFactor,
  Vector3,
  ZeroFactor,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import {
  GroundShadows,
  type GroundShadow,
  planField,
  TILE_QUADS,
} from '../src/game/groundShadows.ts';
import { gridIndices, type HeightGrid } from '../src/game/perspectiveTerrain.ts';

/** A hull 80 m long and 10 across, with a boom 30 m out to starboard (+Z) at its bow. */
function hull(): Group {
  const root = new Group();
  root.add(new Mesh(new BoxGeometry(80, 8, 10), new MeshBasicMaterial()));
  const boom = new Mesh(new BoxGeometry(6, 2, 30), new MeshBasicMaterial());
  boom.position.set(30, 0, 15);
  root.add(boom);
  // Glass casts nothing.
  const glass = new Mesh(new BoxGeometry(6, 2, 60), new MeshBasicMaterial({ transparent: true }));
  glass.position.x = -30;
  root.add(glass);
  return root;
}

const grid = (verts = 101): HeightGrid =>
  ({
    vertsX: verts,
    vertsZ: verts,
    stepM: 10,
    y: new Float32Array(verts * verts).fill(-120),
  }) as unknown as HeightGrid;

const shadow = (over: Partial<GroundShadow> = {}): GroundShadow => ({
  x: 500,
  z: 500,
  yaw: 0,
  draw: 1,
  footY: -60,
  topY: -50,
  plan: { key: 'hull', root: hull(), lengthM: 80, beamM: 60 },
  ...over,
});

const instances = (shadows: GroundShadows) =>
  (shadows.mesh.geometry as InstancedBufferGeometry).instanceCount;

describe('a hull’s shadow on the ground (#2216)', () => {
  it('reads a plan as metres to the model’s own outline', () => {
    const { field, halfM, inradiusM } = planField(hull(), 80, 60);
    const n = HIGH_GRAPHICS.HULL_SHADOW.PLAN_PX;
    const at = (x: number, z: number) => {
      const px = (v: number) => Math.round(((v + halfM) / (2 * halfM)) * n - 0.5);
      return field[px(z) * n + px(x)]!;
    };
    const texelM = (2 * halfM) / n;
    const near = (got: number, want: number, what: string) =>
      assert.ok(Math.abs(got - want) <= texelM, `${what}: ${got} for ${want}`);
    near(at(0, 0), -5, 'the middle of the hull');
    near(at(0, -15), 10, 'water off its port side');
    near(at(30, 25), -3, 'the middle of the boom');
    assert.ok(at(30, -25) > 15, 'the boom is to starboard alone');
    assert.ok(at(-30, 25) > 15, 'glass casts nothing');
    near(inradiusM, 5, 'the deepest a point stands inside');
  });

  it('lays only the ground’s own tiles under each shadow, straight below the hull', () => {
    const shadows = new GroundShadows();
    shadows.lay([shadow()]);
    assert.equal(shadows.mesh.visible, false, 'no ground, no shadow');
    shadows.setGround(grid());
    shadows.lay([shadow()]);
    const one = instances(shadows);
    assert.ok(one > 0 && one <= 16, `${one} tiles under an 80 m hull`);
    const at = shadows.mesh.geometry.getAttribute('aAt');
    for (let i = 0; i < one; i++) assert.deepEqual([at.getX(i), at.getY(i)], [500, 500]);
    // Its height is what softens it, and never where it lies.
    shadows.lay([shadow({ footY: 60, topY: 70 })]);
    assert.equal(instances(shadows), one);
    assert.deepEqual([at.getX(0), at.getY(0)], [500, 500]);
    // A fleet past the first buffer grows it and loses nobody.
    shadows.lay(Array.from({ length: 400 }, () => shadow()));
    assert.equal(instances(shadows), one * 400);
    // One off the map's edge lies on what ground there is.
    shadows.lay([shadow({ x: -30, z: 1010 })]);
    assert.ok(instances(shadows) >= 1);
    shadows.lay([]);
    assert.equal(shadows.mesh.visible, false, 'and an empty fleet draws nothing');
    shadows.dispose();
  });

  it('lies on the ground’s own two triangles, whichever way a square is split (#2449)', () => {
    // An eroded ground splits each square its own way (`HeightGrid.turned`),
    // and a tile split otherwise would sink in it or stand off it.
    const shadows = new GroundShadows();
    const { vertexShader, uniforms } = shadows.mesh.material as ShaderMaterial;
    const verts = TILE_QUADS * 2 + 1;
    const own = (index: ArrayLike<number>, vertex: (i: number) => number) =>
      Array.from({ length: index.length / 3 }, (_, t) => {
        const three = [0, 1, 2].map((k) => vertex(index[t * 3 + k]!));
        // From its lowest corner on, so the winding counts and the start does not.
        const from = three.indexOf(Math.min(...three));
        return [0, 1, 2].map((k) => three[(from + k) % 3]).join(' ');
      }).sort();
    // What the shader does with a tile's vertices, which are four to a square and share none.
    for (const line of [
      'vec2 square = min( aTile + position.xz, uLast );',
      'vec2 corner = vec2( mod( position.y, 2.0 ), floor( position.y / 2.0 ) );',
      'if ( texelFetch( tTurned, ivec2( square + 0.5 ), 0 ).r > 0.0 )',
      'corner = vec2( corner.y, 1.0 - corner.x );',
      'vec2 at = min( square + corner, uLast );',
      'float y = texelFetch( tGroundY, ivec2( at + 0.5 ), 0 ).r;',
    ]) {
      assert.ok(vertexShader.includes(line), line);
    }
    const mixed = Uint8Array.from({ length: verts * verts }, (_, i) => ((i * 7) % 5 > 2 ? 1 : 0));
    for (const turned of [undefined, mixed]) {
      const ground = { ...grid(verts), ...(turned === undefined ? {} : { turned }) };
      shadows.setGround(ground);
      const { data } = uniforms.tTurned!.value.image as { data: Uint8Array };
      const position = shadows.mesh.geometry.getAttribute('position');
      const drawn: string[] = [];
      for (const [col, row] of [0, 1].flatMap((r) => [0, 1].map((c) => [c, r] as const))) {
        const index = shadows.mesh.geometry.getIndex()!.array;
        const vertex = (i: number) => {
          const [x, z] = [col * TILE_QUADS + position.getX(i), row * TILE_QUADS + position.getZ(i)];
          let corner = [position.getY(i) % 2, Math.floor(position.getY(i) / 2)] as const;
          if (data[z * verts + x]! > 0) corner = [corner[1], 1 - corner[0]];
          return (z + corner[1]) * verts + x + corner[0];
        };
        drawn.push(...own(index, vertex));
      }
      assert.deepEqual(
        drawn.sort(),
        own(gridIndices(ground), (i) => i)
      );
    }
    // A ground written on sends both again.
    const versions = () => [uniforms.tGroundY!.value.version, uniforms.tTurned!.value.version];
    const before = versions();
    shadows.patched();
    assert.deepEqual(
      versions(),
      before.map((v) => v + 1)
    );
    shadows.dispose();
  });

  it('softens and pales with height over the ground, and never goes', () => {
    const { LEFT, SOFT_M, HALF_M } = HIGH_GRAPHICS.HULL_SHADOW;
    assert.ok(0 < LEFT[0] && LEFT[0] < LEFT[1] && LEFT[1] < 1, 'paler high up, and still there');
    assert.ok(0 < SOFT_M[0] && SOFT_M[0] < SOFT_M[1], 'softer high up');
    const shadows = new GroundShadows();
    shadows.setGround(grid());
    shadows.lay([shadow({ footY: -40, topY: -30 })]);
    const span = shadows.mesh.geometry.getAttribute('aSpan');
    assert.deepEqual([span.getX(0), span.getY(0)], [-40, -30], 'its foot and its top');
    // The one height both ends read: the foot over the ground at this point.
    const text = (shadows.mesh.material as ShaderMaterial).fragmentShader;
    const n = (v: number) => v.toFixed(6);
    assert.ok(text.includes('float over = max( 0.0, vSpan.x - vGroundY );'));
    assert.ok(text.includes(`float t = over / ( over + ${n(HALF_M)} );`));
    assert.ok(text.includes(`mix( ${n(SOFT_M[0])}, ${n(SOFT_M[1])}, t )`));
    assert.ok(text.includes(`mix( ${n(LEFT[0])}, ${n(LEFT[1])}, t )`));
    shadows.dispose();
  });

  it('turns the plan with the hull', () => {
    const shadows = new GroundShadows();
    shadows.setGround(grid());
    const yaw = 0.9;
    shadows.lay([shadow({ yaw })]);
    const at = shadows.mesh.geometry.getAttribute('aAt');
    // The bow of a model drawn at this yaw (`placeHandle`: rotation.y = -yaw).
    const bow = new Vector3(1, 0, 0).applyEuler(new Euler(0, -yaw, 0));
    const [cos, sin] = [at.getZ(0), at.getW(0)];
    // As the vertex stage turns a place on the ground into the plan.
    const plan = [cos * bow.x + sin * bow.z, cos * bow.z - sin * bow.x];
    assert.ok(Math.hypot(plan[0]! - 1, plan[1]!) < 1e-6, `the bow lands at ${plan}`);
    const text = (shadows.mesh.material as ShaderMaterial).vertexShader;
    assert.ok(
      text.includes('vec2( aAt.z * off.x + aAt.w * off.y, aAt.z * off.y - aAt.w * off.x )')
    );
    shadows.dispose();
  });

  it('multiplies the canvas, so a glow under it keeps its hue', () => {
    const shadows = new GroundShadows();
    const material = shadows.mesh.material as ShaderMaterial;
    assert.deepEqual(
      [material.blendSrc, material.blendDst, material.blendSrcAlpha, material.blendDstAlpha],
      [ZeroFactor, SrcColorFactor, ZeroFactor, OneFactor]
    );
    assert.equal(material.depthWrite, false);
    // One value for all three channels: it has no colour of its own.
    assert.match(material.fragmentShader, /gl_FragColor = vec4\( vec3\( mix\( 1\.0,/);
    // Drawn on the canvas: the world pass's layer never takes it.
    assert.equal(shadows.mesh.layers.mask, 1);
    shadows.dispose();
  });
});
