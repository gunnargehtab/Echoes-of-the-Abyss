/**
 * "No light in the water" — docs/ui-ux.md §14, "When something fails", and §9.5.
 *
 * With no match under way the notice costs nothing to leave. Over one it has two
 * promises to keep, and each fails as a lost seat: it says what to try and the
 * try is a button, a reload that keeps the seat; and Return to port is armed,
 * never instant, since the seat it gives up is one a reload would have saved.
 * When it stands, and what outranks it, is the shell's: `gameCanvas.test.ts`.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createElement } from 'react';
import { LIFECYCLE } from '@echoes/shared';
import { clearStorage, dispatchWindow, installStorage } from './support/headless.ts';
import { click, render, type Rendered } from './support/screen.ts';
import { NoLight, type NoLightProps } from '../src/game/NoLight.tsx';

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  clearStorage();
});

async function notice(
  match: Partial<NoLightProps> = {}
): Promise<{ view: Rendered; doors: { exits: number } }> {
  const doors = { exits: 0 };
  const view = await render(
    createElement(NoLight, {
      seated: true,
      decides: false,
      onExit: () => doors.exits++,
      ...match,
    })
  );
  return { view, doors };
}

const escape = (view: Rendered): Promise<void> =>
  view.act(() => {
    dispatchWindow('keydown', { code: 'Escape', preventDefault() {} });
  });

describe('no light in the water, with no match under way', () => {
  it('names the usual fixes, and lets the player go at one press', async () => {
    const { view, doors } = await notice({ seated: false });
    try {
      assert.ok(view.shows('No light in the water'));
      assert.ok(view.shows('hardware acceleration'));
      assert.deepEqual(view.buttonNames(), ['Return to port'], 'there is no seat to come back to');
      await click(view, 'Return to port');
      assert.equal(doors.exits, 1);
    } finally {
      await view.unmount();
    }
  });
});

describe('no light in the water, over a match', () => {
  it('offers the page again first, which keeps the seat', async () => {
    const g = globalThis as unknown as { window: { location: { reload?: () => void } } };
    let reloads = 0;
    g.window.location.reload = () => void (reloads += 1);
    const { view, doors } = await notice();
    try {
      assert.ok(view.shows('The match goes on without you.'));
      assert.ok(view.shows(`${LIFECYCLE.RECONNECT_GRACE_S}`), 'how long the room holds the seat');
      assert.equal(view.focused()?.name, 'Reload', 'focus stands on the press that costs nothing');
      await click(view, 'Reload');
      assert.equal(reloads, 1);
      assert.equal(doors.exits, 0, 'and it is no way out: the teardown would let the seat go');
    } finally {
      delete g.window.location.reload;
      await view.unmount();
    }
  });

  it('arms Return to port, and leaves only on the press after its cost is named (§9.5)', async () => {
    const { view, doors } = await notice();
    try {
      await click(view, 'Return to port');
      assert.equal(doors.exits, 0, 'nothing has been spent yet');
      const cost = 'A seat left on purpose is not held, and you will not see how the match ends.';
      assert.ok(view.shows(cost));
      assert.equal(view.byClass('esc-menu-warning').props.role, 'alert', 'announced: §11');
      assert.equal(view.focused()?.name, 'Stay', 'so the Enter that armed it cannot leave');
      await click(view, 'Abandon the water');
      assert.equal(doors.exits, 1);
    } finally {
      await view.unmount();
    }
  });

  it('names the loss where leaving decides the match, as the menu does (§9.5)', async () => {
    const { view } = await notice({ decides: true });
    try {
      await click(view, 'Return to port');
      assert.ok(
        view.shows('Leaving ends the match as your loss, and you will not see the result.')
      );
      assert.equal(view.shows('Resign'), false, 'which is not offered here');
    } finally {
      await view.unmount();
    }
  });

  it('backs out of the cost by the two nearest exits', async () => {
    for (const back of ['Stay', 'escape'] as const) {
      const { view, doors } = await notice();
      try {
        await click(view, 'Return to port');
        if (back === 'Stay') await click(view, 'Stay');
        else await escape(view);
        assert.deepEqual(view.buttonNames(), ['Reload', 'Return to port'], `${back} disarmed it`);
        assert.equal(view.focused()?.name, 'Reload');
        assert.equal(doors.exits, 0);
      } finally {
        await view.unmount();
      }
    }
  });
});

/** A page with no server behind it (#2515): the match is in the page, and a reload takes both. */
describe('no light in the water, over a match the page runs itself', () => {
  beforeEach(() => {
    process.env.VITE_SOLO_PAGE = 'true';
  });
  afterEach(() => {
    delete process.env.VITE_SOLO_PAGE;
  });

  it('offers no reload, since there is no seat held for one, and says what a reload does', async () => {
    const { view, doors } = await notice();
    try {
      assert.ok(view.shows('reloading ends it'));
      assert.equal(view.shows(`${LIFECYCLE.RECONNECT_GRACE_S}`), false, 'no seat is promised');
      assert.deepEqual(view.buttonNames(), ['Return to port']);
      assert.equal(view.focused()?.name, 'Return to port', 'whose first press costs nothing');
      await click(view, 'Return to port');
      assert.equal(doors.exits, 0);
      assert.equal(view.focused()?.name, 'Stay');
      await click(view, 'Abandon the water');
      assert.equal(doors.exits, 1);
    } finally {
      await view.unmount();
    }
  });
});
