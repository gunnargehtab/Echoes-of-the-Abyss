/**
 * The console's block geometry (docs/art-direction.md "HUD Layout"), in HUD
 * px: what `EchoRenderer` draws the console's five blocks from, and what the
 * shell stands a DOM panel beside one of them with. One function for both,
 * so a panel placed "beside the command block" is beside the block the HUD
 * actually drew at this width, not beside a copy of the arithmetic.
 */
import { CAPSULE_HEIGHT, CONSOLE_HEIGHT, MENU_EDGE, MENU_RISE, MENU_WIDTH } from './uiScale.ts';

/** Between the blocks and the screen's foot, and at the console's two ends. */
export const CONSOLE_PAD = 8;
/** Between two blocks. Tight: the blocks are the instrument, the gaps are not. */
export const BLOCK_GAP = 8;

/**
 * What each block needs to say, in px.
 *
 * Four of the five are fixed because their content is: a scope is square, a
 * command card is four columns of keys at one of two widths, a selection card
 * holds six stats. Production takes whatever is left, because a queue is the one block
 * that reads better wider. Which blocks go when the width runs out, and in
 * what order, is decided in `consoleBlocks`.
 */
export const BLOCK_W = {
  scope: 170,
  /** The free-water study's section scope, a square beside the plan scope. */
  section: 170,
  /** The glass frames' card: six cells in three columns (docs/ui-ux.md §12.5). */
  selection: 340,
  /**
   * The glass frames' fleet card, 2 under their 260: five group keys keep
   * §11's 44 inside its margins, and the block still stands on a 1,440 px
   * window, which 260 would cost it (docs/ui-ux.md §12.5).
   */
  fleet: 258,
  /**
   * The command card, at one of two widths (docs/ui-ux.md §12.5, "The command
   * card"): the frames' 484 where every block stands beside it, else 380,
   * which is what a 1,440 px window has left once the fleet block stands.
   */
  commands: 380,
  commandsWide: 484,
  productionMin: 240,
} as const;

/**
 * MENU's capsule on a HUD `width` by `height` px (docs/ui-ux.md §12.5, "The tabs
 * and MENU"): on the water over the console's far end. It is off the
 * console's glass, as Home's key below is, so what draws or presses near it asks
 * here, and not where the console's top is.
 */
export function menuBox(
  width: number,
  height: number
): { x: number; y: number; w: number; h: number } {
  return {
    x: width - MENU_EDGE - MENU_WIDTH,
    y: height - CONSOLE_HEIGHT - MENU_RISE,
    w: MENU_WIDTH,
    h: CAPSULE_HEIGHT,
  };
}

/** Home's key: the disc it is drawn as, and the control round it, §11's floor each way. */
export const HOME_KEY = { size: 26, edge: 5, control: 44, over: 11 } as const;

/**
 * Where Home's key stands (docs/ui-ux.md §5, #2477): in the corner the round
 * scope leaves at the head of its block, which is the one place beside it that
 * holds nothing. `control` is what a press reaches. It ends at the next block
 * and short of the map's square in the scope, and starts a little over the
 * console, as a tab's does.
 */
export function homeKeyBox(blocks: Pick<ConsoleBlocks, 'y' | 'scope'>): {
  face: { x: number; y: number; w: number; h: number };
  control: { x: number; y: number; w: number; h: number };
} {
  const right = blocks.scope.x + blocks.scope.w + BLOCK_GAP;
  const { size, edge, control, over } = HOME_KEY;
  return {
    face: { x: right - edge - size, y: blocks.y, w: size, h: size },
    control: { x: right - control, y: blocks.y - over, w: control, h: control },
  };
}

/** A tab's control: §11's 44 px floor each way, and `TAB_GAP` more across. */
export const TAB_HEIGHT = 44;
/** What a tab's pill is drawn short of its tab, so that two never touch. */
export const TAB_GAP = 2;

/**
 * What each tab takes of `room` px in the command card's head, by its word's
 * width: the word and a pad, one pad for all and the widest that fits, and
 * never under §11's floor. An even split would set the widest navy's words at
 * 9 px where five tabs share the narrow card (docs/ui-ux.md §12.5).
 *
 * `pad` says how much each word has beside it. It is 0 where `room` does not
 * hold the words at all, and the tabs then run past it.
 */
export function shareTabs(
  words: readonly number[],
  room: number
): { pad: number; widths: number[] } {
  const least = TAB_HEIGHT + TAB_GAP;
  for (let pad = Math.max(0, Math.floor(room / words.length)); ; pad--) {
    const widths = words.map((word) => Math.max(least, Math.ceil(word) + pad));
    if (pad === 0 || widths.reduce((sum, w) => sum + w, 0) <= room) return { pad, widths };
  }
}

export interface ConsoleBlocks {
  y: number;
  h: number;
  scope: { x: number; w: number };
  /** Beside the scope, in the free-water study only (verticalCommand.ts). */
  section?: { x: number; w: number };
  commands: { x: number; w: number };
  selection?: { x: number; w: number };
  fleet?: { x: number; w: number };
  production?: { x: number; w: number };
}

/**
 * The blocks a HUD `width` by `height` px holds, and where each stands: the
 * whole of the console, from its top to `CONSOLE_PAD` over the screen's foot.
 * `section` adds the free-water study's section scope beside the plan scope
 * (docs/free-water-slice.md §9, "Vertical command"): a second instrument that
 * never goes, so at a given width it costs the blocks that do.
 */
export function consoleBlocks(width: number, height: number, section = false): ConsoleBlocks {
  const y = height - CONSOLE_HEIGHT;
  const h = CONSOLE_HEIGHT - CONSOLE_PAD;
  const left = CONSOLE_PAD + 2;
  const right = width - CONSOLE_PAD - 2;

  // Blocks are dropped rather than squeezed when the width runs out, because
  // a block narrower than its content is a block that lies about holding it.
  // The order is what each one costs to lose:
  //
  // - **Fleet first.** Its facts have somewhere else to be — the hulls in
  //   hand are also the selection card's, and the groups are also the
  //   digits. It is the block that makes them quick, not the only one that
  //   makes them reachable.
  // - **Production next**, and reluctantly: production being visible without
  //   a tab is this console's whole argument.
  // - **Selection after that**, because the world view carries a hull's state
  //   on the hull itself.
  //
  // Scope and commands never go. One is the only view of the whole map, and
  // the other is the mouse's route to every order.
  //
  // So a block is kept only when every block that outlasts it fits too: each
  // test below adds its own cost to theirs. Testing a block against the room
  // left after the others let the fleet come back once selection had gone
  // (#957), and gave production the longest life of the three.
  const fixed =
    BLOCK_W.scope + BLOCK_GAP + BLOCK_W.commands + (section ? BLOCK_GAP + BLOCK_W.section : 0);
  const room = right - left - fixed;
  const selectionCost = BLOCK_GAP + BLOCK_W.selection;
  const productionCost = BLOCK_GAP + BLOCK_W.productionMin;
  const fleetCost = BLOCK_GAP + BLOCK_W.fleet;
  const wantsSelection = room >= selectionCost;
  const wantsProduction = room >= selectionCost + productionCost;
  const wantsFleet = room >= selectionCost + productionCost + fleetCost;

  let x = left;
  const scope = { x, w: BLOCK_W.scope };
  x += scope.w + BLOCK_GAP;

  const sectionBlock = section ? { x, w: BLOCK_W.section } : undefined;
  if (sectionBlock !== undefined) x += sectionBlock.w + BLOCK_GAP;

  const selection = wantsSelection ? { x, w: BLOCK_W.selection } : undefined;
  if (selection !== undefined) x += selection.w + BLOCK_GAP;

  const fleet = wantsFleet ? { x, w: BLOCK_W.fleet } : undefined;
  if (fleet !== undefined) x += fleet.w + BLOCK_GAP;

  // Only once every block stands, so that widening the window never takes one
  // away nor narrows a key: two widths, and a key drawn for each.
  const allCost = selectionCost + productionCost + fleetCost;
  const wide = room >= allCost + BLOCK_W.commandsWide - BLOCK_W.commands;
  const commands = { x, w: wide ? BLOCK_W.commandsWide : BLOCK_W.commands };
  x += commands.w + BLOCK_GAP;

  // At least `productionMin` wide by `wantsProduction`, and wider whenever
  // the room is. Once production has gone, what it held stays bare glass on
  // purpose: the other four blocks are as wide as their content (`BLOCK_W`),
  // and giving the room to one would only pad it.
  const production = wantsProduction ? { x, w: right - x } : undefined;
  return { y, h, scope, section: sectionBlock, commands, selection, fleet, production };
}
