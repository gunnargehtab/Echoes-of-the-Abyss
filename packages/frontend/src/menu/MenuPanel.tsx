/**
 * A menu's panel — docs/ui-ux.md §12.5, §9.5, §14.
 *
 * One pane of the glass `DressContext` names, the seat's navy's over a match
 * and the port's everywhere else, with what lies round it shaded. Every screen
 * of the shell and every face of the esc menu stands in one, so a screen says
 * what it holds and never what it is made of.
 *
 * A panel fits what it holds (§2), so one that has run out of window is set
 * `tight`: App.css draws that closer, its title and its line on one row and its
 * lists in more columns. Measured rather than asked of a media query,
 * because over a match the panel is magnified with the HUD (§11), and a query
 * sees the window and not the scale.
 */

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { GlassBacking } from '../game/GlassBacking.tsx';

export interface MenuPanelProps {
  /** The panel's own class, for its width: `menu-panel-settings` and its like. */
  className?: string;
  children: ReactNode;
}

export function MenuPanel({ className, children }: MenuPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = ref.current;
    const screen = panel?.closest?.('.menu-screen');
    if (!panel || !screen) return;
    // Loose first, so a window that grew gives the room back.
    const fit = (): void => {
      panel.classList.remove('tight');
      panel.classList.toggle('tight', screen.scrollHeight > screen.clientHeight);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(screen);
    watch.observe(panel);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={ref} className={className === undefined ? 'menu-panel' : `menu-panel ${className}`}>
      <GlassBacking shade dialog />
      {children}
    </div>
  );
}
