/**
 * A DOM panel's pane of glass — docs/ui-ux.md §12.5.
 *
 * The orders and the two logs float over the water as DOM, and so do the
 * menus and the results over a match and every screen of the port, so each
 * carries its own pane as its first child, fitted to the panel's box as it
 * grows, folds and scrolls. Its backdrop is everything under the panel.
 * `DressContext` says which glass.
 */

import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { PORT_DRESS, type PaneDress } from './hudDress.ts';
import { floatingPanels, GlassPane, type PaneOpts } from './glassLayer.ts';
import { standOver } from './standOver.ts';

/**
 * The glass a DOM panel wears: the port's, unless a match says its seat's, or
 * null for a match with no seat yet, whose panels stand on none.
 */
export const DressContext = createContext<PaneDress | null>(PORT_DRESS);

export interface GlassBackingProps extends Pick<PaneOpts, 'small' | 'log' | 'noDrop' | 'shade'> {
  /** A dialog: the match it stands over puts its words away under it (standOver.ts). */
  dialog?: boolean;
}

export function GlassBacking({ small, log, noDrop, shade, dialog }: GlassBackingProps) {
  const dress = useContext(DressContext);
  const host = useRef<HTMLSpanElement>(null);
  // Before the paint, so a panel is never drawn for a frame with no glass
  // under its words.
  useLayoutEffect(() => {
    const el = host.current;
    const panel = el?.parentElement;
    if (el === null || panel === null || panel === undefined) return;
    if (dress === null || dress.glass === null) return;
    const pane = new GlassPane(el);
    // The panel's own box, before its UI-scale transform: the pane scales
    // with the panel, as everything in it does.
    const fit = (): void =>
      pane.set(dress, 0, 0, panel.offsetWidth, panel.offsetHeight, 1, {
        small,
        log,
        noDrop,
        shade,
      });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(panel);
    // A dialog cuts the whole HUD from under it, the chart's marks with the
    // rest; any other panel, the marks alone.
    const match = dialog
      ? panel.closest('.game-root')?.querySelector<HTMLElement>('.game-under')
      : undefined;
    const stepAway = match ? standOver(match, panel, dress.glass) : undefined;
    if (!dialog) floatingPanels.add(panel);
    return () => {
      stepAway?.();
      floatingPanels.delete(panel);
      watch.disconnect();
      pane.dispose();
    };
  }, [dress, small, log, noDrop, shade, dialog]);
  return <span ref={host} className="glass-backing" aria-hidden="true" />;
}
