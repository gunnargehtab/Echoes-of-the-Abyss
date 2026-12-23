/**
 * A DOM panel's pane of glass — docs/ui-ux.md §12.5.
 *
 * The orders and the two logs float over the water as DOM, so each carries
 * its own pane as its first child, fitted to the panel's box as it grows,
 * folds and scrolls. Its backdrop is everything under the panel: the world's
 * canvas and the HUD's. `DressContext` says which glass; with none, the panel
 * keeps the plate VI card App.css gives it.
 */

import { createContext, useContext, useEffect, useRef } from 'react';
import type { HudDress } from './hudDress.ts';
import { floatingPanels, GlassPane, type PaneOpts } from './glassLayer.ts';

/** The seat's dress, for the DOM panels; null before a seat is assigned. */
export const DressContext = createContext<HudDress | null>(null);

export function GlassBacking({ small, log, noDrop }: Pick<PaneOpts, 'small' | 'log' | 'noDrop'>) {
  const dress = useContext(DressContext);
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = host.current;
    const panel = el?.parentElement;
    if (el === null || panel === null || panel === undefined) return;
    if (dress === null || dress.glass === null) return;
    const pane = new GlassPane(el);
    // The panel's own box, before its UI-scale transform: the pane scales
    // with the panel, as everything in it does.
    const fit = (): void =>
      pane.set(dress, 0, 0, panel.offsetWidth, panel.offsetHeight, 1, { small, log, noDrop });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(panel);
    floatingPanels.add(panel);
    return () => {
      floatingPanels.delete(panel);
      watch.disconnect();
      pane.dispose();
    };
  }, [dress, small, log, noDrop]);
  return <span ref={host} className="glass-backing" aria-hidden="true" />;
}
