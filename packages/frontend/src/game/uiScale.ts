/**
 * §11's UI scale, as the HUD draws it — docs/ui-ux.md §2 and §11.
 *
 * The setting is what the player asked for (`settings/store.ts`). This file
 * says what the screen draws from it: how big the orders panel's and the
 * camera panel's type is against the scale, and how far a short window holds
 * the scale.
 * GameCanvas, the orders panel's fit and the settings screen all read it here,
 * so the three cannot disagree about the factor.
 */

import { UI_SCALE_MIN } from '../settings/store.ts';

/**
 * How much smaller the orders panel's own type is set than the panel it sits
 * in. The free-water camera panel takes the same square root; it has no
 * transform, so App.css multiplies this by the scale itself. The two logs do
 * not take it: each magnifies whole (§11).
 *
 * The panels scale by a transform, so at 200% each one covers four times the
 * area while the screen between the top strip and the console stays the size
 * it was. The orders panel lost that argument outright: at 200% on a 900 px
 * screen it had about 182 panel units of room for 444 units of rows, which is
 * not a layout to be tuned but arithmetic, and §2 does not let it scroll.
 *
 * So above 100% the type inside the orders panel grows by the square root of
 * the scale rather than by the scale. At 200% the reader still gets type about 1.4x the
 * size it was — magnification that is worth asking for — while the panel holds
 * roughly twice the rows it otherwise would. Below 100% it is 1: shrinking the
 * HUD is a request for more room and the panels already give it.
 */
export const panelType = (uiScale: number) => (uiScale <= 1 ? 1 : Math.sqrt(uiScale) / uiScale);

/**
 * What stands down a console block, from its top (docs/ui-ux.md §2): the head,
 * rim band and title; three rows of controls `gap` apart; and the foot, whose
 * rim no control stands on. `under` is the water between the block and the
 * screen's foot. The command card's cells, the yards' rows and the fleet's
 * chips are all a `row` tall.
 *
 * `row` is SPEC, §11: 36, under that section's own 44 px floor, by the owner's
 * call of 25 December 2026 for a lower console. The UI scale gives the 44 back,
 * in a window 841 px tall or more.
 */
export const CONSOLE_GRID = { head: 38, row: 36, gap: 2, rows: 3, foot: 14, under: 8 } as const;

/**
 * The console, from docs/concept-art/hud-mockups/ — the direction chosen for
 * the in-match interface: 172 units, by `CONSOLE_GRID`.
 *
 * It replaces an 80 px bar of one button row under a tab strip with a console
 * of fixed blocks, which is a real cost in ocean and is paid for by what the
 * blocks hold: nothing sits behind a tab, so production stops being something
 * a commander has to go and look for.
 *
 * It is a *pixel* height rather than a fraction, like the bar it replaces, so
 * a short window gives up proportionally more of itself — 16% of a 1080p frame
 * and 19% of a 900px one. That is inherent to a console whose rows have a
 * minimum size, and `uiScale` is the knob for wanting it bigger rather than the
 * window height. It was 246 while its rows were 44 and the tabs had a row of
 * their own over the blocks, which held them and MENU and was otherwise water
 * that lost every left click (docs/ui-ux.md §2).
 */
export const CONSOLE_HEIGHT =
  CONSOLE_GRID.head +
  CONSOLE_GRID.rows * CONSOLE_GRID.row +
  (CONSOLE_GRID.rows - 1) * CONSOLE_GRID.gap +
  CONSOLE_GRID.foot +
  CONSOLE_GRID.under;

/**
 * The strip's pane: 60 units tall, 6 under the screen's top and 8 in from
 * each side, as the glass frames draw it (docs/ui-ux.md §12.5, "What stands on
 * the glass", #2182). Each readout is an icon and a label over its value, and
 * the two lines need the 60.
 */
export const STRIP_PANE = { top: 6, side: 8, height: 60 } as const;

/** The strip's whole claim on the screen's top: its pane and the gap above it. */
export const TOP_BAR_HEIGHT = STRIP_PANE.top + STRIP_PANE.height;

/** The hint line over the console — why a press did nothing (§2). */
export const HINT_LINE_HEIGHT = 20;

/**
 * Between the strip's foot and a floating panel's head. App.css restates the
 * strip and this as the `74px` in `.objectives`' and the contact log's `top`.
 * Also the gap between the ribbon's label column and the orders panel.
 */
const PANEL_GAP = 8;

/**
 * The most rows a bare refusal or prompt wraps onto, its own included
 * (docs/ui-ux.md §2, #2219). Four hold every reason a mission authors at 200%
 * on 1,280 px, beside a readout saying `· UNDER` and a mission log. At the
 * widest pitch of the four data faces, 15, they stand 65 over the console,
 * under the 68 a floating panel's foot leaves (`CAPSULE_ROW_UNITS`).
 */
export const HINT_ROWS_MAX = 4;

/** Between a floating panel's foot and what stands under it: the hint line, MENU or a capsule. */
const HINT_BREATH = 4;

/** The depth ribbon's pane (§12.5, "The depth ladder"): in from the window's edge, and its width. */
export const RIBBON_PANE_X = 8;
export const RIBBON_PANE_WIDTH = 30;

/** The tube's width, down the pane's middle. */
export const RIBBON_WIDTH = 12;

/** The tube's left edge. */
export const RIBBON_X = RIBBON_PANE_X + (RIBBON_PANE_WIDTH - RIBBON_WIDTH) / 2;

/** Between the pane's top and foot and the tube's round ends. */
export const RIBBON_END = 14;

/** Where the ladder's names start: 6 clear of the pane. */
export const RIBBON_LABEL_X = RIBBON_PANE_X + RIBBON_PANE_WIDTH + 6;

/**
 * The names' column: `ABYSS`, the widest, is 43 in Saira at 12 px and weight
 * 600, spaced 0.96. The frames' (docs/ui-ux.md §12.5, "The depth ladder"); the
 * renderer smoke test measures the labels it draws against it.
 */
export const RIBBON_LABEL_ROOM = 44;

/**
 * The left edge the depth ribbon claims, names included, plus a panel's gap:
 * 96 today, the frames' orders panel's. GameCanvas hands it to CSS as
 * `--ribbon-units`, which the orders panel's `left` takes, so §2's "clear of
 * the depth ribbon" reads the ribbon's own geometry. The panel sat at 40 once,
 * clear of the strip but over its labels: `SHELF` was under it in every match
 * (#1650).
 */
export const RIBBON_UNITS = RIBBON_LABEL_X + RIBBON_LABEL_ROOM + PANEL_GAP;

/** The ribbon's pane's top, level with the orders panel's. */
export const RIBBON_TOP = TOP_BAR_HEIGHT + PANEL_GAP;

/**
 * The depth readout's capsule and the hint's (docs/ui-ux.md §2, #2182): 44
 * units tall, the console's tab height. The readout's stands at the ribbon's
 * foot always, 18 clear of the console; the hint's, centred, 8 clear of it,
 * only while the hint carries a refusal or an armed key's prompt. The frames
 * draw them on those two rows, which the owner took on 21 December 2026.
 */
export const CAPSULE_HEIGHT = 44;

/** Between the hint capsule's foot and the console, and between the ribbon's foot and the readout's. */
export const CAPSULE_GAP = 8;

/** The hint capsule's top above the console's: 52. */
export const CAPSULE_RISE = CAPSULE_GAP + CAPSULE_HEIGHT;

/** Between the readout capsule's foot and the console: the frames' 18. */
export const READOUT_GAP = 18;

/** The readout capsule's top above the console's: 62. */
export const READOUT_RISE = READOUT_GAP + CAPSULE_HEIGHT;

/**
 * MENU's capsule (docs/ui-ux.md §12.5, "The tabs and MENU"): on the water over
 * the console's far end, this wide and this far in from the screen's right. It
 * stands on the hint line's row and not in it, so that the hint keeps the whole
 * of its row, 2 off the readout's at the near end. `menuBox` (consoleLayout.ts)
 * is where.
 */
export const MENU_WIDTH = 140;
export const MENU_EDGE = 8;

/** MENU's top above the console's: 64. */
export const MENU_RISE = HINT_LINE_HEIGHT + CAPSULE_HEIGHT;

/**
 * Where a panel over the water puts its foot, from the window's: 240 today, the
 * console, the taller of the two capsules that stand over it all match, MENU's
 * and the depth readout's, and a breath. That clears the hint line's row and the
 * hint's own capsule as well, which stand no higher.
 *
 * GameCanvas hands it to CSS as `--capsule-row-units`, which `.mission-log`'s and
 * `.flight-panel`'s `bottom` take. The orders panel hangs from the top, so its
 * cap ends on the same line (`PANEL_CAP_UNITS`).
 */
export const CAPSULE_ROW_UNITS = CONSOLE_HEIGHT + Math.max(READOUT_RISE, MENU_RISE) + HINT_BREATH;

/** Between the ribbon's pane's foot and the console's top: its readout's capsule, its gap and one more. */
export const RIBBON_BOTTOM_PAD = READOUT_RISE + CAPSULE_GAP;

/** The readout capsule's left edge, the ribbon's pane's. */
export const READOUT_X = RIBBON_PANE_X;

/** The readout capsule's least width, the frames' (docs/ui-ux.md §2). */
export const READOUT_MIN_WIDTH = 144;

/** Between a capsule's rim and its words, each side: the frames' 22. */
export const CAPSULE_PAD = 22;

/**
 * How far the hint's capsule keeps from each edge of the screen: MENU's, which
 * stands beside it at the right, and a gap. Centred, it keeps the same from the
 * left, where the readout's is.
 */
export const HINT_CAPSULE_EDGE = MENU_EDGE + MENU_WIDTH + CAPSULE_GAP;

/**
 * The chrome above and below the water, in HUD units: 314 today, what stands
 * over a floating panel's head and what stands under its foot. The held scale
 * reads it, for §11's share of the window.
 *
 * MENU and the depth readout are in it, though they are drawn over the water:
 * they are there all match, and no panel may reach past them.
 */
export const CHROME_UNITS = TOP_BAR_HEIGHT + PANEL_GAP + CAPSULE_ROW_UNITS;

/**
 * The height the orders panel's cap takes off the screen, in HUD units: the
 * chrome, since the panel hangs from the strip and ends on the capsules' row.
 * GameCanvas hands it to CSS as `--panel-cap-units`, which `.objectives`'
 * max-height takes.
 *
 * A preview such as `DIVE · BREAKS SILENCE` runs the depth readout's capsule
 * right under the panel, so a cap read off the hint line alone let the panel's
 * foot, border and all, cover the readout's top (#1668).
 */
export const PANEL_CAP_UNITS = CHROME_UNITS;

/** SPEC — docs/ui-ux.md §11: the most of the window's height chrome may take. */
const CHROME_SHARE_MAX = 0.5;

/**
 * SPEC — docs/ui-ux.md §11: the height a window keeps, in HUD units, at the
 * largest scale it draws. It is what one kept before the console came down, and
 * the esc menu's Settings needs 681 of it to stand on three columns in a 16:10
 * window (§12.5, "A menu fits its window").
 */
const HELD_HEIGHT_UNITS = 688;

/**
 * The UI scale the HUD draws at: the player's setting, held where the window
 * is too short to carry it (#1634).
 *
 * The strip and the console grow with the scale while the window does not, so
 * at 200% on a 1366x768 screen they left 92 units of water between them, and
 * no legible type fits the orders panel in that. Held so that the window keeps
 * `HELD_HEIGHT_UNITS`, the scale reaches 200% only in one 1,376 px tall. The
 * chrome's share is the looser bound while the console is this low, and it is
 * no reason to draw the HUD larger: what the console gives up is the water's.
 * The setting itself is kept, so a taller window draws what was asked for.
 * Never below the setting's own minimum, which the renderer clamps to anyway.
 *
 * One factor for everything the setting moves: the Pixi HUD, the pointer hits
 * divided back through it, and every DOM rule that reads `--ui-scale`. A panel
 * held at one scale over a console drawn at another would not line up.
 */
export const heldUiScale = (setting: number, windowHeight: number) =>
  Math.min(
    setting,
    Math.max(
      UI_SCALE_MIN,
      windowHeight / Math.max(HELD_HEIGHT_UNITS, CHROME_UNITS / CHROME_SHARE_MAX)
    )
  );
