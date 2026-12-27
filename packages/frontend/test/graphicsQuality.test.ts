/**
 * The Graphics quality's predicates and status (docs/graphics-standards.md
 * gate 6, "Two graphics qualities"; docs/ui-ux.md §14). The setting's route
 * through the store is settingsStore.test.ts, its control settingsScreen.test.ts,
 * and what the view draws for it rendererConnView.test.ts.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { HIGH_GRAPHICS } from '@echoes/shared';
import {
  GRAPHICS_QUALITY_DEFAULT,
  graphicsQualityOf,
  graphicsQualityStatus,
  graphicsQualityUnavailableReason,
  highRefusal,
  publishGraphicsQualityStatus,
  subscribeGraphicsQualityStatus,
} from '../src/game/graphicsQuality.ts';

describe('the Graphics quality', () => {
  afterEach(() => publishGraphicsQualityStatus('low'));

  it('defaults to High, and reads anything it does not know as the default', () => {
    // Gate 6: on 21 December 2026 the owner accepted the slice whole, "and
    // that the default moves" (#2175).
    assert.equal(GRAPHICS_QUALITY_DEFAULT, 'high');
    assert.equal(graphicsQualityOf('high'), 'high');
    assert.equal(graphicsQualityOf('low'), 'low');
    for (const raw of [undefined, null, true, 1, 'ultra', {}]) {
      assert.equal(graphicsQualityOf(raw), 'high');
    }
  });

  it('publishes what the view draws, and why High was refused', () => {
    const seen: string[] = [];
    const unsubscribe = subscribeGraphicsQualityStatus((state) => seen.push(state));
    assert.equal(graphicsQualityStatus(), 'low', 'low before any view has mounted');
    assert.equal(graphicsQualityUnavailableReason(), null);
    publishGraphicsQualityStatus('high');
    publishGraphicsQualityStatus('high');
    publishGraphicsQualityStatus('unavailable: no EXT_color_buffer_float');
    assert.deepEqual(seen, ['high', 'unavailable: no EXT_color_buffer_float'], 'a change, once');
    assert.equal(graphicsQualityUnavailableReason(), 'no EXT_color_buffer_float');
    unsubscribe();
    publishGraphicsQualityStatus('low');
    assert.equal(seen.length, 2, 'an unsubscribed listener hears nothing more');
  });

  it('reaches every match on the standard surface, and says why not elsewhere', () => {
    // graphics-standards.md gate 6: "High reaches every match on the standard
    // surface ... Sorrowgate's own surface draws Low, and Settings says so".
    const match = { dreamStudy: false, board: false };
    assert.equal(highRefusal({ ...match, look: 'standard' }), null);
    assert.equal(highRefusal({ ...match, look: 'free-water' }), null, 'the crater it is judged in');
    assert.equal(highRefusal({ ...match, look: 'sorrowgate' }), 'Sorrowgate is not lit yet');
    // The board and its flights are a chart: no session's ground to light.
    assert.match(
      highRefusal({ dreamStudy: false, board: true, look: 'standard' }) ?? '',
      /a mission is drawn lit when it opens/
    );
    assert.equal(
      highRefusal({ dreamStudy: true, board: false, look: 'standard' }),
      'the Dream Loop study draws its own light'
    );
  });

  it("holds gate 6's frame time as the constant its table tags", () => {
    // graphics-standards.md gate 6: "At most 8 ms of GPU time over every pass
    // of the frame", SPEC since step 1's frame was accepted on 19 November 2026.
    assert.equal(HIGH_GRAPHICS.FRAME_GPU_MS, 8);
  });
});
