/**
 * The ground's grid walk against three's whole-mesh raycast (#2156).
 *
 * `groundRay.ts` claims the same hit three's `Mesh.raycast` finds, for a few
 * hundred triangle tests instead of every triangle on the map. Both halves are
 * held here on the real terrain mesh a mounted view builds — a shipped map's
 * four vertices a cell, the free-water study's eight, and a placed mission —
 * over seeded rays from steep to grazing, including ones that leave the map.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { Raycaster, Vector3, type Mesh } from 'three';
import { SORROWGATE_REGION } from '@echoes/shared';
import { cannedTerrain } from './support/cannedMatch.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { intersectGroundGrid, type GroundRayWork } from '../src/game/groundRay.ts';
import type { HeightGrid } from '../src/game/perspectiveTerrain.ts';

const views: PerspectiveView[] = [];

afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
});

/** The ground a mounted view built, read off its privates. */
function mountGround(view: PerspectiveView): { mesh: Mesh; grid: HeightGrid } {
  views.push(view);
  const gl = new HeadlessWebGLRenderer();
  assert.equal(
    view.mount(
      createHost(1280, 720) as unknown as HTMLElement,
      () => gl.asRenderer(),
      gl.environment
    ),
    true
  );
  view.setTerrain(cannedTerrain());
  view.setActive(true);
  pumpAnimationFrames();
  const own = view as unknown as { terrainMesh: Mesh | null; terrainGrid: HeightGrid | null };
  assert.ok(own.terrainMesh !== null && own.terrainGrid !== null, 'the view built its ground');
  return { mesh: own.terrainMesh, grid: own.terrainGrid };
}

/** A small deterministic generator, so a failure names a ray that reproduces. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('the ground ray walks the grid, not the mesh (#2156)', () => {
  const grounds: [string, () => PerspectiveView][] = [
    ['a shipped map', () => new PerspectiveView()],
    ['the free-water study', () => new PerspectiveView('free-water')],
    ['a placed mission', () => new PerspectiveView('sorrowgate', SORROWGATE_REGION)],
  ];

  for (const [name, make] of grounds) {
    it(`finds three's own hit on ${name}, for a sliver of its triangles`, () => {
      const { mesh, grid } = mountGround(make());
      const raycaster = new Raycaster();
      // The ground is the world pass's, which a ray does not look at by default.
      raycaster.layers.enableAll();
      const random = seeded(2156);
      const triangles = (grid.vertsX - 1) * (grid.vertsZ - 1) * 2;
      const bound = 2 * (grid.vertsX - 1 + (grid.vertsZ - 1) + 2);
      const work: GroundRayWork = { triangles: 0 };
      let hits = 0;
      let misses = 0;
      for (let i = 0; i < 200; i++) {
        // An eye anywhere over the map and a little past it, from just over
        // the floor to far above it, aimed at a point that may be off the map:
        // steep, grazing, and ones that leave without touching the ground.
        const eye = new Vector3(
          (random() * 1.4 - 0.2) * grid.widthM,
          200 + random() * 6000,
          (random() * 1.4 - 0.2) * grid.heightM
        );
        const aim = new Vector3(
          (random() * 1.6 - 0.3) * grid.widthM,
          -random() * 3000,
          (random() * 1.6 - 0.3) * grid.heightM
        );
        raycaster.set(eye, aim.sub(eye).normalize());
        const three = raycaster.intersectObject(mesh, false)[0];
        const walked = intersectGroundGrid(raycaster.ray, mesh, grid, work);
        assert.notEqual(walked, null, 'the mesh is the grid the walk assumes');
        assert.ok(work.triangles <= bound, `ray ${i} tested ${work.triangles} of ${triangles}`);
        if (three === undefined) {
          assert.equal(
            walked,
            undefined,
            `ray ${i}: three finds no ground, and neither does the walk`
          );
          misses++;
          continue;
        }
        assert.ok(
          walked !== undefined && walked !== null,
          `ray ${i}: three hits at ${three.distance}`
        );
        assert.ok(
          Math.abs(walked.distance - three.distance) <= 1e-6 * three.distance,
          `ray ${i}: ${walked.distance} against ${three.distance}`
        );
        assert.ok(walked.point.distanceTo(three.point) < 1e-3, `ray ${i}: the same point`);
        assert.equal(walked.object, mesh);
        hits++;
      }
      // Both branches ran, or the comparison proved half of what it says.
      assert.ok(hits > 50 && misses > 10, `${hits} hits, ${misses} misses`);
      assert.ok(bound * 20 < triangles, `the walk's bound, ${bound}, is a sliver of ${triangles}`);
    });
  }

  it("never runs three's whole-mesh test on the terrain for a ground pick", () => {
    // The shipped path, not the module: `resolveGround` is what the ear asks
    // once a snapshot. On main every ask ran `Mesh.raycast` over every triangle.
    for (const make of [() => new PerspectiveView(), () => new PerspectiveView('free-water')]) {
      const view = make();
      const { mesh, grid } = mountGround(view);
      let wholeMesh = 0;
      const raycast = mesh.raycast.bind(mesh);
      mesh.raycast = (raycaster, intersects) => {
        wholeMesh++;
        raycast(raycaster, intersects);
      };
      let ground = 0;
      for (let i = 0; i < 9; i++) {
        const at = view.projectPoint(((i % 3) + 0.5) * (grid.widthM / 3), 0.5 * grid.heightM, null);
        const picked = view.resolveGround(at.x, at.y);
        if (picked.x > 0 || picked.y > 0) ground++;
      }
      assert.equal(ground, 9, 'every pick answered on the map');
      assert.equal(wholeMesh, 0, "the terrain's whole-mesh raycast ran");
    }
  });

  it('declines a mesh moved off the grid, so the caller falls back to three', () => {
    const { mesh, grid } = mountGround(new PerspectiveView());
    mesh.position.x = 10;
    mesh.updateMatrixWorld();
    const raycaster = new Raycaster(new Vector3(1000, 3000, 1000), new Vector3(0, -1, 0));
    assert.equal(intersectGroundGrid(raycaster.ray, mesh, grid), null);
    mesh.position.x = 0;
    mesh.updateMatrixWorld();
  });
});
