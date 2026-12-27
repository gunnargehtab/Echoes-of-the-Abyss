/**
 * The light a map's sources scatter in the water at High (lightVolumes.ts):
 * how many of them a frame draws. What one looks like is a screenshot's.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DepthTexture, PerspectiveCamera } from 'three';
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
});
