/**
 * The console's geometry (docs/ui-ux.md §2, §12.5): how much of the window it
 * takes, and what the tabs take of the command card's head. The renderer's own
 * tests hold what is drawn from it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { consoleBlocks, menuBox, shareTabs } from '../src/game/consoleLayout.ts';
import { CONSOLE_HEIGHT } from '../src/game/uiScale.ts';

describe('the console’s height (docs/ui-ux.md §2)', () => {
  it('is a block and the 8 px under it, with no row of its own over the blocks', () => {
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ] as const) {
      const blocks = consoleBlocks(width, height);
      assert.equal(blocks.h, 188);
      assert.equal(blocks.y + blocks.h + 8, height);
      assert.equal(CONSOLE_HEIGHT, blocks.h + 8);
      // Three rows at §11's 44 px floor are what a block cannot be under.
      assert.ok(blocks.h >= 3 * 44);
    }
  });

  it('stands MENU over it, on the hint line’s row, at the screen’s right', () => {
    const menu = menuBox(1920, 1080);
    assert.deepEqual(menu, { x: 1772, y: 820, w: 140, h: 44 });
    assert.equal(menu.y + menu.h + 20, consoleBlocks(1920, 1080).y);
  });
});

describe('what each tab takes of the command card’s head (docs/ui-ux.md §12.5)', () => {
  const sum = (widths: readonly number[]): number => widths.reduce((all, w) => all + w, 0);

  it('shares what the words leave evenly, and leaves no share over', () => {
    for (const room of [356, 460, 700]) {
      const words = [40.7, 65.5, 59.8, 60.2, 46.6];
      const { pad, widths } = shareTabs(words, room);
      assert.deepEqual(
        widths,
        words.map((word) => Math.ceil(word) + pad)
      );
      assert.ok(sum(widths) <= room, `${sum(widths)} of ${room}`);
      assert.ok(sum(widths) + words.length > room, 'and a px more each would not fit');
    }
  });

  it('takes no tab under §11’s floor and its gap, whatever its word', () => {
    for (let room = 230; room <= 460; room += 1) {
      const { widths } = shareTabs([10, 61, 56, 56, 20], room);
      assert.ok(Math.min(...widths) >= 46, `${widths} in ${room}`);
      if (room >= 265) assert.ok(sum(widths) <= room, `${widths} past ${room}`);
    }
  });

  it('says so where the words do not fit at all', () => {
    const { pad, widths } = shareTabs([61, 61, 61], 100);
    assert.equal(pad, 0);
    assert.deepEqual(widths, [61, 61, 61]);
    assert.equal(shareTabs([61], -20).pad, 0);
  });
});
