/**
 * The light a map's sources scatter in the water at High (lightVolumes.ts):
 * how many of them a frame draws. What one looks like is a screenshot's.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DepthTexture,
  PerspectiveCamera,
  type BufferGeometry,
  type InterleavedBufferAttribute,
} from 'three';
import { LightVolumes } from '../src/game/lightVolumes.ts';
import { VOLUME_STRIDE } from '../src/game/worldLights.ts';
import { HeadlessWebGLRenderer } from './support/headless.ts';

describe('the glow of a map’s sources in the water', () => {
  it('draws every source of a ground that stands more than the last one drawn (#2381)', () => {
    // A furrow a mission sows adds its lights to a ground already drawn, and the
    // campaign's next mission may stand more than its last, through one view.
    const volumes = new LightVolumes();
    const renderer = new HeadlessWebGLRenderer();
    const camera = new PerspectiveCamera();
    const depth = new DepthTexture(64, 64);
    const drawn = (sources: number): number => {
      volumes.setLights(new Float32Array(sources * VOLUME_STRIDE).fill(1));
      volumes.render(renderer.asRenderer(), camera, depth, 64, 64, 0);
      // One quad a source.
      return renderer.info.render.triangles / 2;
    };
    try {
      for (const sources of [36, 54, 10, 129, 0, 12]) assert.equal(drawn(sources), sources);
    } finally {
      volumes.dispose();
    }
  });

  it('writes as many as it drew where they lie, for lights that go out frame by frame (#2435)', () => {
    const volumes = new LightVolumes();
    const laid = () => {
      const { geometry } = volumes as unknown as { geometry: BufferGeometry };
      const { data } = geometry.getAttribute('aColour') as InterleavedBufferAttribute;
      return { geometry, colour: data.array[4], uploads: data.version };
    };
    try {
      volumes.setLights(new Float32Array(3 * VOLUME_STRIDE).fill(1));
      const first = laid();
      volumes.setLights(new Float32Array(3 * VOLUME_STRIDE).fill(0.5));
      const next = laid();
      assert.equal(next.geometry, first.geometry);
      assert.deepEqual([next.colour, next.uploads], [0.5, first.uploads + 1]);
      volumes.setLights(new Float32Array(2 * VOLUME_STRIDE).fill(1));
      assert.notEqual(laid().geometry, first.geometry, 'and another number of them anew');
    } finally {
      volumes.dispose();
    }
  });
});
