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
  Group,
  type InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  OneFactor,
  type ShaderMaterial,
  SrcColorFactor,
  ZeroFactor,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { GroundShadows, type GroundShadow, planField } from '../src/game/groundShadows.ts';
import type { HeightGrid } from '../src/game/perspectiveTerrain.ts';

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
