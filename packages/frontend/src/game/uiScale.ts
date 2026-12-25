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
 * The console, from docs/concept-art/hud-mockups/ — the direction chosen for
 * the in-match interface.
 *
 * It replaces an 80 px bar of one button row under a tab strip with a 208 px
 * console of fixed blocks, which is a real cost in ocean and is paid for by
 * what the blocks hold: nothing sits behind a tab, so production stops being
 * something a commander has to go and look for.
 *
 * 246 is a *pixel* height rather than a fraction, like the bar it replaces, so
 * a short window gives up proportionally more of itself — 23% of a 1080p frame
 * and 27% of a 900px one. That is inherent to a console whose rows have a
 * minimum size (§11's 44 px target floor is what sets it), and `uiScale` is the
 * knob for wanting it bigger rather than the window height. It was 208 until
 * the glass (§2, #2182): a block holds its rim band, its title and three rows
 * of 44 px cells, none of them on the band, and the tabs over it are 44 px.
 */
export const CONSOLE_HEIGHT = 246;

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
 * under the 66 the orders panel's cap leaves (`PANEL_CAP_UNITS`).
 */
export const HINT_ROWS_MAX = 4;

/** Between a floating panel's foot and the hint line. */
const HINT_BREATH = 4;

/**
 * The hint line's row and the console under it, from the window's foot: where
 * a panel standing on the console's edge puts its foot. GameCanvas hands it and
 * `CONSOLE_HEIGHT` to CSS as `--hint-row-units` and `--console-units`:
 * `.flight-panel`'s and `.mission-log`'s `bottom` take the first, the log's in
 * a window over 900 px (`READOUT_ROW_UNITS`), and `.decorative-life`'s, on the
 * row itself, the second.
 */
export const HINT_ROW_UNITS = CONSOLE_HEIGHT + HINT_LINE_HEIGHT + HINT_BREATH;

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
 * The readout capsule's row and the console under it, from the window's foot,
 * with a floating panel's breath: 312 today. In a window of 900 px and under the
 * mission log reaches across to the depth ladder, over the readout's own
 * columns, so its foot stands here and not on the hint row. GameCanvas hands it
 * to CSS as `--readout-row-units`. The orders panel's cap ends on the same line
 * (`PANEL_CAP_UNITS`).
 */
export const READOUT_ROW_UNITS = CONSOLE_HEIGHT + READOUT_RISE + HINT_BREATH;

/** Between the ribbon's pane's foot and the console's top: its readout's capsule, its gap and one more. */
export const RIBBON_BOTTOM_PAD = READOUT_RISE + CAPSULE_GAP;

/** The readout capsule's left edge, the ribbon's pane's. */
export const READOUT_X = RIBBON_PANE_X;

/** The readout capsule's least width, the frames' (docs/ui-ux.md §2). */
export const READOUT_MIN_WIDTH = 144;

/** Between a capsule's rim and its words, each side: the frames' 22. */
export const CAPSULE_PAD = 22;

/**
 * The mission log's widest and its offset from the window's right edge, in
 * HUD units: App.css's `.mission-log` `width` and `right`, which
 * `rendererGlassCards.test.ts` reads back so the two cannot drift apart.
 */
export const MISSION_LOG_WIDTH = 340;
export const MISSION_LOG_RIGHT = 10;

/**
 * How far the hint's capsule keeps from each edge of the screen: the mission
 * log's width and its offset, and a capsule's gap. In a window over 900 px the
 * log's foot stands on the hint row (`HINT_ROW_UNITS`), 24 over the console, and
 * the capsule rises to 52, so a capsule wider than this would run under the log.
 * Centred, it keeps the same from the left, where the readout's capsule is.
 */
export const HINT_CAPSULE_EDGE = MISSION_LOG_WIDTH + MISSION_LOG_RIGHT + CAPSULE_GAP;

/**
 * The chrome above and below the water, in HUD units: 344 today. The held
 * scale reads it, so the strip, console, hint line and breath take at most
 * §11's share of the window.
 */
export const CHROME_UNITS =
  TOP_BAR_HEIGHT + PANEL_GAP + CONSOLE_HEIGHT + HINT_LINE_HEIGHT + HINT_BREATH;

/**
 * The height the orders panel's cap takes off the screen, in HUD units: 386
 * today. GameCanvas hands it to CSS as `--panel-cap-units`, which
 * `.objectives`' max-height takes.
 *
 * It is the chrome less the hint line, plus whichever stands taller over the
 * console: the hint line, or the capsules, the depth readout's at the ribbon's
 * foot and the hint's while it carries a refusal or a prompt. The readout's top
 * is 62 units above the console, the hint capsule's 52 and the hint line's 20, and a preview such as
 * `DIVE · BREAKS SILENCE` runs right under the panel, so a cap read off the
 * hint line alone let the panel's foot, border and all, cover the readout's top
 * (#1668). Not folded into `CHROME_UNITS`: the capsules are drawn over the
 * water rather than taken from it, so the held scale does not spend them.
 */
export const PANEL_CAP_UNITS =
  TOP_BAR_HEIGHT +
  PANEL_GAP +
  CONSOLE_HEIGHT +
  Math.max(HINT_LINE_HEIGHT, CAPSULE_RISE, READOUT_RISE) +
  HINT_BREATH;

/** SPEC — docs/ui-ux.md §11: the most of the window's height chrome may take. */
const CHROME_SHARE_MAX = 0.5;

/**
 * The UI scale the HUD draws at: the player's setting, held where the window
 * is too short to carry it (#1634).
 *
 * The strip and the console grow with the scale while the window does not, so
 * at 200% on a 1366x768 screen they left 92 units of water between them, and
 * no legible type fits the orders panel in that. Held so the chrome takes at
 * most half the height, the scale reaches 200% only in a window 1,376 px tall.
 * The setting itself is kept, so a taller window draws what was asked for.
 * Never below the setting's own minimum, which the renderer clamps to anyway.
 *
 * One factor for everything the setting moves: the Pixi HUD, the pointer hits
 * divided back through it, and every DOM rule that reads `--ui-scale`. A panel
 * held at one scale over a console drawn at another would not line up.
 */
export const heldUiScale = (setting: number, windowHeight: number) =>
  Math.min(setting, Math.max(UI_SCALE_MIN, (windowHeight * CHROME_SHARE_MAX) / CHROME_UNITS));
