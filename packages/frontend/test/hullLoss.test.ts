/**
 * The path from the server's `Lost` to what the conn view shows (#2259,
 * docs/art-direction.md "UI FX"), on the real view. The runner has no model files, so an
 * own hull is its flat sprite here: it throws the spray and goes, and the wreck a model
 * leaves is held over committed models in hullWreck.test.mjs.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { Faction, SelfEventKind } from '@echoes/shared';
import { HIT_LIFE_MS, HIT_PARTICLES_MAX } from '../src/game/hullHit.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';
import { cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';

interface Probe {
  hits: number;
  hitParticles: number;
  wrecks: number;
  lossAt: { x: number; z: number; depthM: number } | null;
}

describe('the conn view on a Lost', () => {
  const realNow = performance.now;
  const views: PerspectiveView[] = [];
  afterEach(() => {
    performance.now = realNow;
    for (const view of views.splice(0)) view.destroy();
  });

  const probe = () =>
    (
      globalThis as unknown as { window: { __perspectiveProbe: () => Probe } }
    ).window.__perspectiveProbe();

  const boot = (quality: 'low' | 'high') => {
    const gl = new HeadlessWebGLRenderer();
    const view = new PerspectiveView();
    views.push(view);
    view.mount(
      createHost(1280, 720) as unknown as HTMLElement,
      () => gl.asRenderer(),
      gl.environment
    );
    view.setGraphicsQuality(quality);
    view.setTerrain(cannedTerrain());
    view.setIdentity(0, Faction.Bathyarch);
    view.setActive(true);
    view.applySnapshot({ ...cannedSnapshot(300), selfEvents: [] });
    pumpAnimationFrames();
    return view;
  };

  for (const quality of ['low', 'high'] as const) {
    it(`throws a full hit's spray from where the hull was, at ${quality}, and lets it go`, () => {
      let clock = 1000;
      performance.now = () => clock;
      const view = boot(quality);
      assert.equal(probe().hits, 0);
      assert.equal(probe().lossAt, null);

      const before = cannedSnapshot(301);
      const gone = before.units[0]!;
      view.applySnapshot({
        ...before,
        units: before.units.slice(1),
        selfEvents: [
          {
            kind: SelfEventKind.Lost,
            unitId: gone.id,
            loss: { kind: gone.kind, x: gone.x, y: gone.y },
          },
        ],
      });
      clock += 16;
      pumpAnimationFrames();
      assert.equal(probe().hits, 1, 'one loss, one effect');
      assert.equal(probe().hitParticles, HIT_PARTICLES_MAX, 'at full strength');
      const at = probe().lossAt;
      assert.ok(at !== null);
      // Where it was drawn, which between two ticks is within a tick's way of the last.
      assert.ok(Math.hypot(at.x - gone.x, at.z - gone.y) < 60, 'from where the hull was');
      assert.ok(Math.abs(at.depthM - gone.depth) < 30, 'at its depth');
      assert.equal(probe().wrecks, 0, 'a sprite leaves no wreck');

      view.applySnapshot({ ...cannedSnapshot(302), units: before.units.slice(1), selfEvents: [] });
      clock += HIT_LIFE_MS;
      pumpAnimationFrames();
      assert.equal(probe().hits, 0);
      assert.equal(probe().hitParticles, 0);
    });
  }

  it('shows nothing for an entity that leaves the lists with no Lost', () => {
    let clock = 1000;
    performance.now = () => clock;
    const view = boot('high');
    const before = cannedSnapshot(301);
    view.applySnapshot({ ...before, units: before.units.slice(1), selfEvents: [] });
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().hits, 0, 'the server said nothing was lost');
    assert.equal(probe().lossAt, null);
  });

  it('does not keep a loss named a tick ago for a hull that leaves later', () => {
    let clock = 1000;
    performance.now = () => clock;
    const view = boot('high');
    const before = cannedSnapshot(301);
    const named = before.units[0]!;
    // The event comes while the hull is still listed: nothing has left yet.
    view.applySnapshot({
      ...before,
      selfEvents: [
        {
          kind: SelfEventKind.Lost,
          unitId: named.id,
          loss: { kind: named.kind, x: named.x, y: named.y },
        },
      ],
    });
    view.applySnapshot({ ...cannedSnapshot(302), units: before.units.slice(1), selfEvents: [] });
    clock += 16;
    pumpAnimationFrames();
    assert.equal(probe().hits, 0);
  });

  it('forgets where the last loss was with the match', () => {
    let clock = 1000;
    performance.now = () => clock;
    const view = boot('high');
    const before = cannedSnapshot(301);
    const gone = before.units[0]!;
    view.applySnapshot({
      ...before,
      units: before.units.slice(1),
      selfEvents: [
        {
          kind: SelfEventKind.Lost,
          unitId: gone.id,
          loss: { kind: gone.kind, x: gone.x, y: gone.y },
        },
      ],
    });
    clock += 16;
    pumpAnimationFrames();
    assert.ok(probe().lossAt !== null);
    view.resetForNewMatch();
    pumpAnimationFrames();
    assert.equal(probe().lossAt, null);
    assert.equal(probe().hits, 0);
  });
});
