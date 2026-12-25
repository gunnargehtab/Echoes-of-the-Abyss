/**
 * One pane of the glass, as geometry — docs/style-neon-noir.md "The pane".
 *
 * The outline every layer of a pane is cut from, its signed distance, and the
 * lens's displacement map. Pure arithmetic over numbers, so `glassLayer.ts`
 * builds the DOM from it and `glass.test.ts` measures it without a browser.
 * Ported from the frames' builder (docs/concept-art/hud-liquid-glass/build.mjs),
 * which is what the owner took on 20 December 2026 (#2182).
 */

import type { Corners, GlassSpec } from './hudDress.ts';

/** A pane's shape in CSS px: the spec at a UI scale, fitted to its box. */
export interface PaneShape {
  w: number;
  h: number;
  radius: Corners;
  chamfer: Corners;
  /** The rim band, where the water bends; the field is the outline inset by it. */
  band: number;
  /** The displacement's scale, px: half of it at full swing. */
  bend: number;
  mag: number;
}

export interface ShapeOpts {
  /**
   * A short pane: the strip, the orders, a capsule. It takes three quarters of
   * the navy's rim band, since a short pane with a full rim has no field left
   * for its type.
   */
  small?: boolean;
  /** A capsule: every corner half the pane's short side, and no chamfer. */
  round?: boolean;
  /**
   * The tallest line of type the pane must hold, px at 100 %. The band narrows
   * until the field has room for it, so no text stands on the bent band
   * (§12.5 rule 3). The tab row passes it, but at 44 px it binds no navy's
   * band: it guards a capsule shorter than its type and two bands.
   */
  type?: number;
  /**
   * The scope's disc: its band `SCOPE_RIM.band` px wider than the navy's and
   * its bend `SCOPE_RIM.bend` times as hard (docs/ui-ux.md §5).
   */
  scope?: boolean;
}

/** The fraction of a navy's rim band a short pane takes. */
export const SMALL_BAND = 0.75;

/**
 * The scope disc's heavier glass, as the frames draw it: 4 px more band and
 * 1.2 times the bend. The owner took it on 21 December 2026 over each navy's
 * own, which left the map 6 px wider on the Consortium (#2182). In
 * development, with the rest of the glass.
 */
export const SCOPE_RIM = { band: 4, bend: 1.2 } as const;

/** A pane of `w` by `h` CSS px in `spec`'s glass, at UI scale `scale`. */
export function shapeFor(
  spec: GlassSpec,
  w: number,
  h: number,
  scale: number,
  opts: ShapeOpts = {}
): PaneShape {
  const short = Math.min(w, h);
  const radius: Corners = opts.round
    ? [short / 2, short / 2, short / 2, short / 2]
    : (spec.radius.map((r) => Math.min(r * scale, short / 2)) as unknown as Corners);
  const chamfer: Corners = opts.round
    ? [0, 0, 0, 0]
    : (spec.chamfer.map((c) => Math.min(c * scale, short / 2)) as unknown as Corners);
  let band = (opts.small ? Math.round(spec.band * SMALL_BAND) : spec.band) * scale;
  if (opts.scope) band += SCOPE_RIM.band * scale;
  if (opts.type !== undefined) band = Math.min(band, Math.max(2, (h - opts.type * scale) / 2));
  const bend = spec.bend * (opts.scope ? SCOPE_RIM.bend : 1) * scale;
  return { w, h, radius, chamfer, band, bend, mag: spec.mag };
}

const f = (n: number): number => +n.toFixed(2);

/**
 * The pane's outline, `inset` px in, as an SVG path. A chamfer is a straight
 * cut; any other corner an arc. The field is this at the rim band's inset, the
 * dark inner line at 1.5 px and the rim line at 0.6. `left` and `top` say where
 * the pane stands, for an outline drawn in what it stands on.
 */
export function outlinePath(s: PaneShape, inset = 0, left = 0, top = 0): string {
  const [rtl, rtr, rbr, rbl] = s.radius.map((v) => Math.max(0, v - inset));
  const [ctl, ctr, cbr, cbl] = s.chamfer.map((v) => (v ? Math.max(0, v - inset * 0.6) : 0));
  const x0 = left + inset;
  const y0 = top + inset;
  const x1 = left + s.w - inset;
  const y1 = top + s.h - inset;
  const p: string[] = [];
  if (ctl) p.push(`M${f(x0)},${f(y0 + ctl)} L${f(x0 + ctl)},${f(y0)}`);
  else p.push(`M${f(x0)},${f(y0 + rtl)} A${f(rtl)},${f(rtl)} 0 0 1 ${f(x0 + rtl)},${f(y0)}`);
  if (ctr) p.push(`L${f(x1 - ctr)},${f(y0)} L${f(x1)},${f(y0 + ctr)}`);
  else p.push(`L${f(x1 - rtr)},${f(y0)} A${f(rtr)},${f(rtr)} 0 0 1 ${f(x1)},${f(y0 + rtr)}`);
  if (cbr) p.push(`L${f(x1)},${f(y1 - cbr)} L${f(x1 - cbr)},${f(y1)}`);
  else p.push(`L${f(x1)},${f(y1 - rbr)} A${f(rbr)},${f(rbr)} 0 0 1 ${f(x1 - rbr)},${f(y1)}`);
  if (cbl) p.push(`L${f(x0 + cbl)},${f(y1)} L${f(x0)},${f(y1 - cbl)}`);
  else p.push(`L${f(x0 + rbl)},${f(y1)} A${f(rbl)},${f(rbl)} 0 0 1 ${f(x0)},${f(y1 - rbl)}`);
  p.push('Z');
  return p.join(' ');
}

/** Signed distance to the outline: negative inside, in px. */
export function signedDistance(s: PaneShape): (x: number, y: number) => number {
  const { w, h } = s;
  const [rtl, rtr, rbr, rbl] = s.radius;
  const [ctl, ctr, cbr, cbl] = s.chamfer;
  return (x, y) => {
    const r = y < h / 2 ? (x < w / 2 ? rtl : rtr) : x < w / 2 ? rbl : rbr;
    const px = Math.abs(x - w / 2) - (w / 2 - r);
    const py = Math.abs(y - h / 2) - (h / 2 - r);
    let d = Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0) - r;
    if (ctl) d = Math.max(d, (ctl - x - y) / Math.SQRT2);
    if (ctr) d = Math.max(d, (ctr - (w - x) - y) / Math.SQRT2);
    if (cbr) d = Math.max(d, (cbr - (w - x) - (h - y)) / Math.SQRT2);
    if (cbl) d = Math.max(d, (cbl - x - (h - y)) / Math.SQRT2);
    return d;
  };
}

/**
 * The lens's displacement map, RGBA, `w` by `h` (rounded up to whole px), or a
 * texel every `step` px of it.
 *
 * Red steers x and green y, 128 for none. Across the pane the water is
 * magnified about its centre, so where a line of the world crosses the edge
 * it jumps; inside the bezel (the rim band and 3 px more) it is also pulled in
 * from beyond the rim, hardest at the edge, eased by a smoothstep, so the
 * water behind bends outward. One unit of the map is half the bend, in px.
 */
export function lensMap(
  s: PaneShape,
  step = 1
): { width: number; height: number; data: Uint8ClampedArray } {
  const width = Math.max(1, Math.ceil(s.w / step));
  const height = Math.max(1, Math.ceil(s.h / step));
  const data = new Uint8ClampedArray(width * height * 4);
  const sd = signedDistance(s);
  const bezel = s.band + 3;
  const k = (1 - 1 / s.mag) / (s.bend / 2);
  const byte = (v: number): number => 128 + Math.max(-1, Math.min(1, v)) * 127;
  // What the magnification alone writes, a column and a row at a time: past
  // the bezel nothing else is added, and most of a menu's pane is past it.
  const at = (texel: number): number => (texel + 0.5) * step;
  const across = Float64Array.from({ length: width }, (_, x) => byte(-(at(x) - s.w / 2) * k));
  const down = Float64Array.from({ length: height }, (_, y) => byte(-(at(y) - s.h / 2) * k));
  // This far in from every edge a point is past the bezel, whatever the
  // corners are cut to.
  const past = Math.max(
    bezel,
    ...s.radius,
    ...s.chamfer.map((c) => (c === 0 ? 0 : (c + bezel * Math.SQRT2) / 2))
  );
  for (let y = 0; y < height; y++) {
    const Y = at(y);
    const within = Y > past && Y < s.h - past;
    for (let x = 0; x < width; x++) {
      const X = at(x);
      const i = (y * width + x) * 4;
      data[i + 2] = 128;
      data[i + 3] = 255;
      if (within && X > past && X < s.w - past) {
        data[i] = across[x]!;
        data[i + 1] = down[y]!;
        continue;
      }
      const d = sd(X, Y);
      let vx = 0;
      let vy = 0;
      if (d < 0) {
        vx = -(X - s.w / 2) * k;
        vy = -(Y - s.h / 2) * k;
        if (-d < bezel) {
          const nx = sd(X + 1, Y) - sd(X - 1, Y);
          const ny = sd(X, Y + 1) - sd(X, Y - 1);
          const n = Math.hypot(nx, ny) || 1;
          const t = 1 - -d / bezel;
          const m = t * t * (3 - 2 * t);
          vx += (nx / n) * m;
          vy += (ny / n) * m;
        }
      }
      data[i] = byte(vx);
      data[i + 1] = byte(vy);
    }
  }
  return { width, height, data };
}
