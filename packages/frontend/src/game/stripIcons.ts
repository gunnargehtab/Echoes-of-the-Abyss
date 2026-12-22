/**
 * The strip's icons (docs/ui-ux.md §12.5, "What stands on the glass", #2182).
 *
 * Marks on a 16-unit square, transcribed from the glass frames' own SVG paths
 * (`docs/concept-art/hud-liquid-glass/build.mjs`, `IC`) into Graphics calls,
 * so the HUD draws them into its one Graphics every frame with no texture, no
 * parse and no allocation beyond the path itself. A smooth curve in the frames
 * (`S`) is written here as the cubic it expands to. The first seven are the
 * strip's, and the rest stand on the console: the frames' hull (`IC.sub`), their
 * yard (`IC.yard`) for a structure, the command and production cards' marks and
 * MENU's three lines.
 */
import type { Graphics } from 'pixi.js';

export type StripIcon =
  | 'nodule'
  | 'crystal'
  | 'biomass'
  | 'berths'
  | 'draw'
  | 'eye'
  | 'clock'
  | 'hull'
  | 'structure'
  | 'cross'
  | 'foundry'
  | 'slipway'
  | 'rally'
  | 'menu';

/** The frames' stroke on the 16-unit square. */
const STROKE = 1.5;

/**
 * Draws `icon` with its top-left at `x, y`, `size` units square, in `color`.
 * The stroke scales with the square, as the frames' viewBox scales it.
 */
export function drawStripIcon(
  g: Graphics,
  icon: StripIcon,
  x: number,
  y: number,
  size: number,
  color: number
): void {
  const k = size / 16;
  const X = (u: number): number => x + u * k;
  const Y = (v: number): number => y + v * k;
  const line = { width: STROKE * k, color, cap: 'round', join: 'round' } as const;
  switch (icon) {
    case 'nodule':
      g.circle(X(8), Y(8), 4.2 * k).fill({ color });
      g.circle(X(8), Y(8), 6.2 * k).stroke(line);
      return;
    case 'crystal':
      g.poly([X(8), Y(1.5), X(12), Y(8), X(8), Y(14.5), X(4), Y(8)])
        .fill({ color, alpha: 0.35 })
        .stroke(line);
      return;
    case 'biomass':
      g.moveTo(X(3), Y(13))
        .bezierCurveTo(X(3), Y(7), X(7), Y(3), X(13), Y(3))
        .bezierCurveTo(X(13), Y(9), X(9), Y(13), X(3), Y(13))
        .closePath()
        .moveTo(X(3), Y(13))
        .lineTo(X(9), Y(7))
        .stroke(line);
      return;
    case 'berths':
      g.moveTo(X(2), Y(12))
        .lineTo(X(2), Y(7))
        .lineTo(X(8), Y(3))
        .lineTo(X(14), Y(7))
        .lineTo(X(14), Y(12))
        .moveTo(X(5), Y(12))
        .lineTo(X(5), Y(9))
        .lineTo(X(11), Y(9))
        .lineTo(X(11), Y(12))
        .stroke(line);
      return;
    case 'draw':
      g.poly([X(9), Y(1.5), X(4), Y(9), X(8), Y(9), X(7), Y(14.5), X(12), Y(7), X(8), Y(7)]).stroke(
        line
      );
      return;
    case 'eye':
      g.moveTo(X(1.5), Y(8))
        .bezierCurveTo(X(1.5), Y(8), X(4), Y(3.5), X(8), Y(3.5))
        .bezierCurveTo(X(12), Y(3.5), X(14.5), Y(8), X(14.5), Y(8))
        .bezierCurveTo(X(14.5), Y(8), X(12), Y(12.5), X(8), Y(12.5))
        .bezierCurveTo(X(4), Y(12.5), X(1.5), Y(8), X(1.5), Y(8))
        .closePath()
        .stroke(line);
      g.circle(X(8), Y(8), 2 * k).stroke(line);
      return;
    case 'clock':
      g.circle(X(8), Y(8), 6 * k).stroke(line);
      g.moveTo(X(8), Y(4.5)).lineTo(X(8), Y(8)).lineTo(X(10.5), Y(9.5)).stroke(line);
      return;
    case 'foundry':
      g.moveTo(X(2), Y(13))
        .lineTo(X(14), Y(13))
        .moveTo(X(3), Y(13))
        .lineTo(X(3), Y(7))
        .lineTo(X(6), Y(9))
        .lineTo(X(6), Y(7))
        .lineTo(X(9), Y(9))
        .lineTo(X(9), Y(4))
        .lineTo(X(12), Y(4))
        .lineTo(X(12), Y(13))
        .stroke(line);
      return;
    case 'slipway':
      g.moveTo(X(2), Y(11))
        .lineTo(X(14), Y(11))
        .moveTo(X(4), Y(11))
        .lineTo(X(6), Y(6))
        .lineTo(X(10), Y(6))
        .lineTo(X(12), Y(11))
        .moveTo(X(3), Y(14))
        .lineTo(X(13), Y(14))
        .stroke(line);
      return;
    case 'rally':
      g.moveTo(X(4), Y(14))
        .lineTo(X(4), Y(2))
        .moveTo(X(4), Y(2.5))
        .lineTo(X(12), Y(2.5))
        .lineTo(X(10), Y(5.5))
        .lineTo(X(12), Y(8.5))
        .lineTo(X(4), Y(8.5))
        .stroke(line);
      return;
    case 'menu':
      for (const v of [4.5, 8, 11.5]) g.moveTo(X(2.5), Y(v)).lineTo(X(13.5), Y(v));
      g.stroke(line);
      return;
    case 'cross':
      g.moveTo(X(4), Y(4))
        .lineTo(X(12), Y(12))
        .moveTo(X(12), Y(4))
        .lineTo(X(4), Y(12))
        .stroke(line);
      return;
    case 'hull':
      g.moveTo(X(2), Y(9.5))
        .bezierCurveTo(X(3.5), Y(7), X(6), Y(6), X(9), Y(6))
        .lineTo(X(11), Y(6))
        .lineTo(X(14), Y(8))
        .lineTo(X(11), Y(10))
        .lineTo(X(5), Y(10))
        .bezierCurveTo(X(3.5), Y(10), X(2.5), Y(9.8), X(2), Y(9.5))
        .closePath()
        .moveTo(X(8), Y(6))
        .lineTo(X(8), Y(4))
        .lineTo(X(10), Y(4))
        .stroke(line);
      return;
    case 'structure':
      g.moveTo(X(2), Y(13))
        .lineTo(X(14), Y(13))
        .moveTo(X(3), Y(13))
        .lineTo(X(3), Y(6))
        .lineTo(X(8), Y(3))
        .lineTo(X(13), Y(6))
        .lineTo(X(13), Y(13))
        .moveTo(X(6), Y(13))
        .lineTo(X(6), Y(9))
        .lineTo(X(10), Y(9))
        .lineTo(X(10), Y(13))
        .stroke(line);
      return;
  }
}
