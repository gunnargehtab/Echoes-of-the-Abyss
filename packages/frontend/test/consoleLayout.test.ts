/**
 * The console's geometry (docs/ui-ux.md §2, §12.5): how much of the window it
 * takes, and what the tabs take of the command card's head. The renderer's own
 * tests hold what is drawn from it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { consoleBlocks, homeKeyBox, menuBox, shareTabs } from '../src/game/consoleLayout.ts';
import { CONSOLE_GRID, CONSOLE_HEIGHT, heldUiScale } from '../src/game/uiScale.ts';

describe('the console’s height (docs/ui-ux.md §2)', () => {
  it('is a block and the 8 px under it, with no row of its own over the blocks', () => {
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ] as const) {
      const blocks = consoleBlocks(width, height);
      // The head, three rows of 36 px 2 apart, and the foot.
      assert.equal(blocks.h, 38 + 3 * 36 + 2 * 2 + 14);
      assert.equal(blocks.y + blocks.h + 8, height);
      assert.equal(CONSOLE_HEIGHT, 172);
    }
  });

  it('gives a row §11’s 44 px back by the UI scale, from a window 841 px tall', () => {
    // docs/ui-ux.md §11: the owner took a row under the floor for a lower console.
    const drawn = (setting: number, window: number): number =>
      CONSOLE_GRID.row * heldUiScale(setting, window);
    assert.equal(drawn(1, 1080), 36);
    assert.equal(drawn(1.25, 860), 45, '125% is whole in a window 860 px tall');
    for (let window = 841; window <= 1600; window += 1) {
      assert.ok(drawn(2, window) >= 44, `${window} px draws a row at ${drawn(2, window)}`);
    }
    assert.ok(drawn(2, 840) < 44);
    assert.equal(drawn(2, 768).toFixed(1), '40.2', 'what §11 says a 768 px window is held to');
  });

  it('stands MENU over it, on the hint line’s row, at the screen’s right', () => {
    const menu = menuBox(1920, 1080);
    assert.deepEqual(menu, { x: 1772, y: 844, w: 140, h: 44 });
    assert.equal(menu.y + menu.h + 20, consoleBlocks(1920, 1080).y);
  });
});

describe('Home’s key beside the scope (docs/ui-ux.md §5, #2477)', () => {
  it('stands in the corner the disc leaves, off the disc and the next block', () => {
    for (const width of [560, 1280, 1920]) {
      const blocks = consoleBlocks(width, 900);
      const { face, control } = homeKeyBox(blocks);
      const r = blocks.h / 2;
      const [dx, dy] = [
        face.x + face.w / 2 - (blocks.scope.x + blocks.scope.w / 2),
        face.y + face.h / 2 - (blocks.y + r),
      ];
      assert.ok(Math.hypot(dx, dy) > r + face.w / 2 + 4, 'clear of the round glass');
      const next = (blocks.selection ?? blocks.commands).x;
      assert.ok(face.x + face.w + 4 < next, 'and of the block beside it');
      assert.ok(control.x + control.w <= next, 'whose controls it never takes');
      assert.ok(control.x <= face.x && control.x + control.w >= face.x + face.w);
      assert.ok(control.y <= face.y && control.y + control.h >= face.y + face.h);
    }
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
