/**
 * The Graphics quality a player chooses: Low or High
 * (docs/graphics-standards.md gate 6, "Two graphics qualities";
 * docs/glossary.md, "Graphics quality").
 *
 * High is the lit world layer (docs/art-direction.md, "Two layers, two laws")
 * and the default since the owner accepted the High slice whole on 21 December
 * 2026 (#2175): production code behind this setting, never behind a development
 * URL flag. Low is the renderer on counted budgets, a player's choice.
 *
 * Three-free, like `lampHalo.ts`, so the settings store and its screen hold
 * it without a context. The view publishes what it is drawing the way the
 * lamp halo does (`lampHaloStatus.ts`): Settings is a shell screen with no
 * handle on the view.
 */

export type GraphicsQuality = 'low' | 'high';

/** SPEC: High, since the owner accepted the slice whole and moved the default (gate 6, #2175). */
export const GRAPHICS_QUALITY_DEFAULT: GraphicsQuality = 'high';

/** A stored value, or the default for anything else. */
export function graphicsQualityOf(raw: unknown): GraphicsQuality {
  return raw === 'high' || raw === 'low' ? raw : GRAPHICS_QUALITY_DEFAULT;
}

/**
 * Why High does not reach a view, or null where it does
 * (docs/graphics-standards.md gate 6, "High reaches every match on the standard
 * surface"). `board` is a view of the continuous world with no session's ground
 * in it: the campaign board and the flight to and from a mission, which draw the
 * Rift's overview unlit. A mission's own ground is lit wherever it is placed
 * (#2369). Sorrowgate's own surface and its arch are not yet (#2378), and the
 * Dream Loop study replaces the rig.
 */
export function highRefusal(view: {
  dreamStudy: boolean;
  board: boolean;
  look: string;
}): string | null {
  if (view.dreamStudy) return 'the Dream Loop study draws its own light';
  if (view.look === 'sorrowgate') return 'Sorrowgate is not lit yet';
  if (view.board) return 'the campaign map is a chart, and a mission is drawn lit when it opens';
  return null;
}

/**
 * What the view is drawing. `high` is the lit world layer; `low` is the
 * renderer on counted budgets, asked for or not; `unavailable: <reason>` is High asked
 * for and refused, by the display or by a view High does not reach yet.
 */
export type GraphicsQualityState = 'low' | 'high' | `unavailable: ${string}`;

type Listener = (state: GraphicsQualityState) => void;
const listeners = new Set<Listener>();
let current: GraphicsQualityState = 'low';

/** The state the view last published; `low` before any view has mounted. */
export function graphicsQualityStatus(): GraphicsQualityState {
  return current;
}

/** Published by the view after every change; the probe reads the same string. */
export function publishGraphicsQualityStatus(state: GraphicsQualityState): void {
  if (state === current) return;
  current = state;
  for (const listener of listeners) listener(state);
}

/** Subscribe to changes; returns the unsubscribe, `useSyncExternalStore`'s shape. */
export function subscribeGraphicsQualityStatus(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Why High was refused, or null while it is not. */
export function graphicsQualityUnavailableReason(
  state: GraphicsQualityState = current
): string | null {
  return state.startsWith('unavailable: ') ? state.slice('unavailable: '.length) : null;
}
