/**
 * The glass, in the page — docs/ui-ux.md §12.5, docs/style-neon-noir.md "The pane".
 *
 * A pane is four layers in its outline: two shadows, the lens, the field and
 * the rim. The lens and the field are the browser's backdrop filter, so they
 * are DOM, and they stand where the backdrop is the water: the canvas HUD's
 * panes in `.glass-host`, between the world's canvas and the HUD's, and each
 * DOM panel's in its own first child. The HUD's canvas draws only what stands
 * on the glass (`hudDressKit.ts`).
 *
 * The field's cap is a `darken` layer, the minimum of the water and a grey,
 * rather than a filter: every browser blends, so rule 3's floors hold where
 * the lens cannot run (rule 7), and the lens is the only part a browser
 * without an SVG backdrop filter loses.
 *
 * Nothing here moves. A pane is rebuilt only when its size, its glass or the
 * UI scale changes, and moved when its place does, so a frame that changes
 * neither touches no node (§12.5 rule 6: the glass adds no motion).
 */

import { GLASS_INK, LOG_FIELD, type GlassSpec, type PaneDress } from './hudDress.ts';
import { lensMap, outlinePath, shapeFor, type PaneShape, type ShapeOpts } from './glassPane.ts';

/** What a pane needs besides its box. */
export interface PaneOpts extends ShapeOpts {
  /** The contact log's field: a deeper veil and a thinner tint. */
  log?: boolean;
  /** No soft drop, only the contact line: a pane whose foot would drop into the centre box. */
  noDrop?: boolean;
  /** No ornament: a capsule. */
  plain?: boolean;
  /**
   * The rim's colour, where it is not the navy's: a capsule's
   * (`CAPSULE_RIM`). Every line the rim draws takes it.
   */
  rimInk?: number;
  /**
   * Lit in the asks ink, faintly, as a pane that holds a passing prompt is
   * (docs/ui-ux.md §2): the outline filled at `LIT_ALPHA` and its rim line
   * haloed.
   */
  lit?: boolean;
  /**
   * Shade everything round the pane, as a menu's does (docs/ui-ux.md §9.5), by
   * the `--pane-shade` it inherits. Cut away under the glass with the shadows,
   * for their reason: the pane shows what lies behind it, and would show its
   * own shade.
   */
  shade?: boolean;
}

/**
 * The capsules' rims (docs/ui-ux.md §2, style-neon-noir.md "Inks"): the depth
 * readout's and the hint's. Colours of the frames', and no ink: neither says
 * anything a word in the capsule does not.
 */
export const CAPSULE_RIM = { readout: 0x8cf0e1, hint: 0xffa0e6 } as const;

/** How strongly a lit pane's outline is filled in the asks ink. */
export const LIT_ALPHA = 0.1;

export interface PaneRect extends PaneOpts {
  /** Stable across frames, so a pane is moved rather than rebuilt. */
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** How far a shade reaches past its pane, px: over any window's edge from any place in it. */
const SHADE_REACH = 8000;

const SVG = 'http://www.w3.org/2000/svg';
let uid = 0;

const rgba = (c: number, a: number): string =>
  `rgba(${(c >> 16) & 0xff},${(c >> 8) & 0xff},${c & 0xff},${+a.toFixed(3)})`;

/** One map per shape: a console's blocks share a size, and a resize rebuilds few. */
const mapCache = new Map<string, string>();

/**
 * How large a pane is before its map is drawn at half size and stretched, px².
 * The browser hands the whole map over with every frame, so a menu's would cost
 * as much as every pane of the console together; its band is a dozen px wide
 * and its middle a plain ramp, so half the texels each way draw the same bend.
 */
const LARGE_PANE = 200_000;

/** How many px of a pane `w` by `h` one texel of its map stands for. */
export const mapStep = (w: number, h: number): number => (w * h > LARGE_PANE ? 2 : 1);

function mapUrl(s: PaneShape): string {
  const key = [s.w, s.h, ...s.radius, ...s.chamfer, s.band, s.bend, s.mag].join(',');
  let url = mapCache.get(key);
  if (url === undefined) {
    const { width, height, data } = lensMap(s, mapStep(s.w, s.h));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return '';
    const img = ctx.createImageData(width, height);
    img.data.set(data);
    ctx.putImageData(img, 0, 0);
    url = canvas.toDataURL();
    if (mapCache.size > 64) mapCache.clear();
    mapCache.set(key, url);
  }
  return url;
}

/**
 * Whether this browser runs an SVG filter as a backdrop filter. Where it does
 * not, the lens layer keeps its frost and tint and loses its bend (rule 7).
 */
export function bends(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#a)');
}

/**
 * The lens's bend over a pane `s`, as SVG markup: `map` displaces the water
 * behind the pane once, by the navy's bend (style-neon-noir.md "The pane").
 *
 * Once and no more. A displacement reads the whole pane's backdrop, and a
 * console has twelve panes. Three each, one a colour for a fringe at the rim,
 * held a match to 20 frames a second on the GTX 1070 (#2264).
 */
export function lensFilter(id: string, s: PaneShape, map: string): string {
  const box = `x="0" y="0" width="${s.w}" height="${s.h}"`;
  return (
    `<filter id="${id}-f" ${box} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feImage href="${map}" ${box} preserveAspectRatio="none" result="map"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${+s.bend.toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/></filter>`
  );
}

/**
 * The shade round a pane, as SVG markup: the window over, less the pane's own
 * outline, since the glass shows the water and not what dims it (rule 1).
 */
export function shadeMarkup(s: PaneShape): string {
  return (
    `<path class="glass-shade" fill-rule="evenodd" d="M${-SHADE_REACH},${-SHADE_REACH}` +
    `H${s.w + SHADE_REACH}V${s.h + SHADE_REACH}H${-SHADE_REACH}Z ${outlinePath(s)}"/>`
  );
}

/**
 * The rim and its ornament, as SVG markup over a pane `s` in `spec`.
 *
 * The sheen lies on the rim band and stops at the field's edge: an even-odd
 * fill of the outline less the field. Laid over the field, as the frames drew
 * it, no level of the cap held rule 3's floors under it, and the owner ended
 * it at the rim on 20 December 2026 (style-neon-noir.md "The pane", #2182).
 */
export function rimMarkup(id: string, s: PaneShape, spec: GlassSpec, opts: PaneOpts): string {
  const { w, h } = s;
  const rim = opts.rimInk ?? spec.rim;
  const d = outlinePath(s);
  const field = outlinePath(s, s.band);
  const run = Math.min(w, h * 2.2);
  const staff =
    spec.staff && !opts.plain && h > 80
      ? [0, 1, 2, 3, 4]
          .map(
            (k) =>
              `<line x1="14" x2="${w - 14}" y1="${h - 9 - k * 3}" y2="${h - 9 - k * 3}" stroke="${rgba(rim, 0.1)}" stroke-width=".8"/>`
          )
          .join('')
      : '';
  // Bolts and pins are reflections, not light (rule 2): a shaded disc and a
  // white glint at three quarters.
  const studs =
    spec.studs !== null && !opts.plain && w > 120 && h > 60
      ? [10, w - 10]
          .map(
            (bx) =>
              `<circle cx="${bx}" cy="10" r="2.6" fill="url(#${id}-stud)"/>` +
              `<circle cx="${bx - 0.8}" cy="9.1" r=".9" fill="rgba(255,255,255,.75)"/>`
          )
          .join('')
      : '';
  const stud =
    spec.studs === 'pins'
      ? '<stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#9DB3D6"/><stop offset="1" stop-color="#2A3A5A"/>'
      : '<stop offset="0" stop-color="#F3D9A4"/><stop offset=".55" stop-color="#9C7440"/><stop offset="1" stop-color="#3A2A16"/>';
  const [ctl, ctr] = s.chamfer;
  const [rtl, rtr] = s.radius;
  const titanium =
    spec.titanium && !opts.round
      ? `<path d="M${ctl || rtl},0.8 L${w - (ctr || rtr)},0.8" stroke="rgba(236,240,255,.85)" stroke-width="1.2" fill="none"/>`
      : '';
  const line = outlinePath(s, 0.6);
  return (
    `<defs>` +
    `<linearGradient id="${id}-rim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${run}" y2="${h}">` +
    `<stop offset="0" stop-color="${rgba(rim, 0.85)}"/><stop offset=".2" stop-color="${rgba(rim, 0.3)}"/>` +
    `<stop offset=".55" stop-color="${rgba(rim, 0.1)}"/><stop offset="1" stop-color="${rgba(rim, 0.16)}"/></linearGradient>` +
    `<linearGradient id="${id}-rim2" gradientUnits="userSpaceOnUse" x1="${w}" y1="${h}" x2="${w - run}" y2="0">` +
    `<stop offset="0" stop-color="${rgba(rim, 0.6)}"/><stop offset=".25" stop-color="${rgba(rim, 0.12)}"/><stop offset=".5" stop-color="${rgba(rim, 0)}"/></linearGradient>` +
    `<linearGradient id="${id}-sheen" x1="0" y1="0" x2=".35" y2="1">` +
    `<stop offset="0" stop-color="rgba(255,255,255,.13)"/><stop offset=".28" stop-color="rgba(255,255,255,.03)"/><stop offset=".5" stop-color="rgba(255,255,255,0)"/></linearGradient>` +
    `<linearGradient id="${id}-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,.5)"/><stop offset=".5" stop-color="rgba(0,0,0,.12)"/><stop offset="1" stop-color="${rgba(rim, 0.28)}"/></linearGradient>` +
    `<radialGradient id="${id}-stud" cx=".4" cy=".35" r=".7">${stud}</radialGradient>` +
    `<clipPath id="${id}-c"><path d="${d}"/></clipPath>` +
    (opts.lit
      ? `<filter id="${id}-halo" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="4"/></filter>`
      : '') +
    `</defs>` +
    (opts.lit ? `<path d="${d}" fill="${rgba(GLASS_INK.asks, LIT_ALPHA)}"/>` : '') +
    `<g clip-path="url(#${id}-c)"><path d="${d} ${field}" fill-rule="evenodd" fill="url(#${id}-sheen)"/>${staff}` +
    // The bevel's underside: a dark line one and a half pixels inside the rim.
    `<path d="${outlinePath(s, 1.5)}" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.6"/>` +
    `<path d="${outlinePath(s, 1.5)}" fill="none" stroke="${rgba(rim, 0.07)}" stroke-width="5" transform="translate(0,1.5)"/>` +
    `<path d="${field}" fill="none" stroke="url(#${id}-in)" stroke-width="1"/></g>` +
    `<path d="${line}" fill="none" stroke="url(#${id}-rim)" stroke-width="1.2"/>` +
    `<path d="${line}" fill="none" stroke="url(#${id}-rim2)" stroke-width="1.2"/>` +
    (opts.lit
      ? `<path d="${line}" fill="none" stroke="${rgba(GLASS_INK.asks, 0.85)}" stroke-width="1.4" filter="url(#${id}-halo)"/>`
      : '') +
    titanium +
    studs
  );
}

/**
 * One pane: its own node, its filter, its layers. `parent` holds it; for a DOM
 * panel that is the panel itself, so the pane scrolls and folds with it.
 */
export class GlassPane {
  readonly root: HTMLDivElement;
  private readonly id = `glass${++uid}`;
  private built = '';

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'glass-pane';
    this.root.setAttribute('aria-hidden', 'true');
    parent.insertBefore(this.root, parent.firstChild);
  }

  /**
   * Fit the pane to a box `w` by `h` CSS px at `left`, `top` in its parent, in
   * `dress`'s glass at UI scale `scale`. Rebuilds only on a change of shape.
   */
  set(
    dress: PaneDress,
    left: number,
    top: number,
    w: number,
    h: number,
    scale: number,
    opts: PaneOpts = {}
  ): void {
    const style = this.root.style;
    const l = `${left}px`;
    const t = `${top}px`;
    if (style.left !== l) style.left = l;
    if (style.top !== t) style.top = t;
    const spec = dress.glass;
    const key = spec === null ? '' : [dress.name, w, h, scale, JSON.stringify(opts)].join('|');
    if (key === this.built) return;
    this.built = key;
    style.width = `${w}px`;
    style.height = `${h}px`;
    this.root.replaceChildren();
    if (spec === null || w < 4 || h < 4) return;
    this.build(spec, opts.log ? dress.logCap : dress.cap, shapeFor(spec, w, h, scale, opts), opts);
  }

  private build(spec: GlassSpec, cap: number, s: PaneShape, opts: PaneOpts): void {
    const id = this.id;
    const { w, h } = s;
    const d = outlinePath(s);
    const field = outlinePath(s, s.band);
    const lens = bends();
    const veil = opts.log ? LOG_FIELD.veil : spec.veil;
    const tintA = spec.tintAlpha * (opts.log ? LOG_FIELD.tintScale : 1);

    // Two shadows, both below the glass: a contact line and a soft drop, each
    // cut away under the pane's own outline.
    const shadow = document.createElementNS(SVG, 'svg');
    shadow.setAttribute('class', 'glass-shadow');
    shadow.setAttribute('width', `${w}`);
    shadow.setAttribute('height', `${h}`);
    shadow.setAttribute('viewBox', `0 0 ${w} ${h}`);
    shadow.innerHTML =
      `<defs><filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>` +
      `<filter id="${id}-tight" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="1"/></filter>` +
      `<mask id="${id}-sm" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}">` +
      `<rect x="-40" y="-40" width="${w + 80}" height="${h + 80}" fill="#fff"/><path d="${d}" fill="#000"/></mask>` +
      (lens ? lensFilter(id, s, mapUrl(s)) : '') +
      `</defs>` +
      (opts.shade ? shadeMarkup(s) : '') +
      `<g mask="url(#${id}-sm)">` +
      (opts.noDrop
        ? ''
        : `<path d="${outlinePath(s, 6)}" transform="translate(0,8)" fill="#000" opacity=".34" filter="url(#${id}-soft)"/>`) +
      `<path d="${d}" transform="translate(0,1.5)" fill="#000" opacity=".45" filter="url(#${id}-tight)"/></g>`;

    const lensLayer = document.createElement('div');
    lensLayer.className = 'glass-lens';
    lensLayer.style.clipPath = `path('${d}')`;
    lensLayer.style.backdropFilter = `${lens ? `url(#${id}-f) ` : ''}blur(.6px) saturate(1.7) brightness(1.08)`;
    lensLayer.style.background = rgba(spec.tint, tintA * 0.7);

    // The field: frosted and dimmed, then held under the cap, then veiled
    // under the tint's gradient. Every text in the pane stands on it. The cap
    // and the veil are the field's siblings, each cut to its outline: a child
    // of a backdrop-filtered node blends with nothing beneath it, and Chromium
    // paints a `darken` child there flat grey.
    const fieldClip = `path('${field}')`;
    const fieldLayer = document.createElement('div');
    fieldLayer.className = 'glass-field';
    fieldLayer.style.clipPath = fieldClip;
    fieldLayer.style.backdropFilter = `blur(${+spec.frost.toFixed(2)}px) saturate(1.5) brightness(.8)`;
    const capLayer = document.createElement('div');
    capLayer.className = 'glass-cap';
    capLayer.style.clipPath = fieldClip;
    const c = Math.round(cap * 255);
    capLayer.style.background = `rgb(${c},${c},${c})`;
    const veilLayer = document.createElement('div');
    veilLayer.className = 'glass-veil';
    veilLayer.style.clipPath = fieldClip;
    veilLayer.style.background =
      `linear-gradient(180deg,${rgba(spec.tint, tintA * 1.25)},${rgba(spec.tint, tintA * 0.7)} 60%,${rgba(spec.tint, tintA)}),` +
      `rgba(4,9,14,${veil})`;

    const rim = document.createElementNS(SVG, 'svg');
    rim.setAttribute('class', 'glass-rim');
    rim.setAttribute('width', `${w}`);
    rim.setAttribute('height', `${h}`);
    rim.setAttribute('viewBox', `0 0 ${w} ${h}`);
    rim.innerHTML = rimMarkup(id, s, spec, opts);

    this.root.append(shadow, lensLayer, fieldLayer, capLayer, veilLayer, rim);
  }

  dispose(): void {
    this.root.remove();
  }
}

/**
 * The DOM panels standing over the water in glass (`GlassBacking.tsx`). Their
 * backdrop is the HUD's canvas as well as the world's, so the renderer cuts
 * the chart's marks out under each, as it does under its own panes: the lens
 * bends the world and never a mark (§12.5 rule 7).
 */
export const floatingPanels = new Set<HTMLElement>();

/**
 * The canvas HUD's panes, in `.glass-host`. The renderer hands it the boxes it
 * drew this frame, in HUD px; a pane that is gone is removed.
 */
export class GlassLayer {
  private readonly panes = new Map<string, GlassPane>();

  constructor(readonly host: HTMLElement) {}

  /** Lay `rects` in `dress`'s glass; `scale` turns HUD px into CSS px. */
  sync(dress: PaneDress, rects: readonly PaneRect[], scale: number): void {
    const seen = new Set<string>();
    if (dress.glass !== null) {
      for (const r of rects) {
        seen.add(r.key);
        let pane = this.panes.get(r.key);
        if (pane === undefined) {
          pane = new GlassPane(this.host);
          this.panes.set(r.key, pane);
        }
        const { small, round, type, scope, log, noDrop, plain, rimInk, lit } = r;
        pane.set(dress, r.x * scale, r.y * scale, r.w * scale, r.h * scale, scale, {
          small,
          round,
          type,
          scope,
          log,
          noDrop,
          plain,
          rimInk,
          lit,
        });
      }
    }
    for (const [key, pane] of this.panes) {
      if (seen.has(key)) continue;
      pane.dispose();
      this.panes.delete(key);
    }
  }

  dispose(): void {
    for (const pane of this.panes.values()) pane.dispose();
    this.panes.clear();
  }
}
