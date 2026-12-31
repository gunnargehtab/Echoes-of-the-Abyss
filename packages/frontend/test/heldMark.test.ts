/**
 * The held mark's shape (#2476) — docs/mission-sorrowgate.md §8: two upright
 * bars on the hull, and inside its collar up to 150 % UI scale: the bars take
 * the scale and the collar does not, so at 200 % they pass it. Which hulls
 * wear it is the renderer's, and `rendererMarkers.test.ts` holds that on the
 * real chart.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UnitKind } from '@echoes/shared';
import { collarRadius, SELECTION_GAP_M } from '../src/game/EchoRenderer.ts';
import { HELD_MARK_PX, heldBars } from '../src/game/heldMark.ts';
import { HULL_LENGTH_M } from '../src/game/silhouettes.ts';

describe('the held mark', () => {
  it('is two equal upright bars, level and apart, centred over the hull', () => {
    const [left, right] = heldBars(20, 0.5);
    assert.equal(left[1], right[1], 'level');
    assert.deepEqual([left[2], left[3]], [right[2], right[3]], 'equal');
    assert.ok(left[3] > left[2], 'upright');
    assert.ok(right[0] > left[0] + left[2], 'with water between them');
    assert.equal(left[0] + left[2], -right[0], 'centred');
  });

  it('keeps its size on screen at any zoom, and takes the UI scale', () => {
    for (const pxPerM of [0.2, 0.45, 2]) {
      for (const scale of [1, 1.5]) {
        const [bar] = heldBars(50, scale / pxPerM);
        assert.ok(Math.abs(bar[3] * pxPerM - HELD_MARK_PX.height * scale) < 1e-9);
      }
    }
  });

  it('stays inside a Harvester’s own collar at the home view, so it never reads as a neighbour’s', () => {
    // Thin Water's opening frame at 1,440 x 900: a Harvester's 100 m pitch is
    // 48 px, so a neighbour's collar starts where this one ends.
    const pxPerM = 0.48;
    const radius = HULL_LENGTH_M[UnitKind.Harvester] / 2;
    for (const scale of [1, 1.5]) {
      const [left] = heldBars(radius, scale / pxPerM);
      const edge = (HELD_MARK_PX.edge * scale) / pxPerM;
      const corner = Math.hypot(left[0] - edge, left[1] - edge);
      assert.ok(corner < collarRadius(radius, SELECTION_GAP_M.HULL), `${corner} m at ${scale}`);
    }
  });
});
