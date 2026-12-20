// Writes the four liquid-glass artboards from one layout and one table of navies.
//   node build.mjs            (writes artboards/<Navy>.dc.html for all four)
//
// One HUD, four tints. Everything a player reads sits where it sits in every navy; a
// navy changes the glass (tint, corner, rim, how hard it bends the water behind it), its
// title and data faces and its doctrine mark, and two navies engrave an unlit legend on
// the instrument their doctrine bends. Each glass is two layers. The rim is a clear lens:
// its backdrop is the world plate pushed through a displacement map cut from the panel's
// own outline, so the water bends there, with almost no blur and no veil. The field
// inside it, where type sits, is frosted and dimmed so type holds its floor. The map is
// computed in the page at load from the same radii and chamfers that cut both clip paths
// and draw the rim, so they never disagree.
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

// ---- information inks: the same hex in all four (palette.ts, standard) ----
const INK = {
  text: '#EEF4F7',
  label: '#B4C4CF',
  off: '#9AA8B2',
  sigLow: '#3FA86A',
  sigMid: '#F2B233',
  sigHigh: '#E0452F',
  threat: '#FF3B30',
  friendly: '#5FD0C0',
  t1: '#4A7A8C',
  t2: '#6FA8BF',
  t3: '#A8D0E0',
  t4: '#FF6B5B',
  nodule: '#F2B233',
  crystal: '#B98CFF',
  // Tells is 26 dE from friendly teal, Tier 2 and Tier 3, the nearest three; asks is
  // 43 dE from crystal, its nearest.
  tells: '#40E0FF',
  asks: '#FF4FD8',
};

// The body voice, one for all four: labels, key words and lines of prose. Saira's square
// shoulders read as engineered at 12 px, where a display face would not.
const BODY = "'Saira'";
const BODY_FONTS = 'family=Saira:wght@400;500;600;700';

// ---- the four navies: what each changes, and nothing else ----
const NAVIES = {
  Consortium: {
    title: 'The Klaxon — Bathyarch Consortium, liquid glass',
    fonts:
      'family=Oxanium:wght@600;700&family=Share+Tech+Mono',
    // Angular industrial, the brief this navy's face was first chosen to.
    titleFace: "'Oxanium', 'Saira', sans-serif",
    titleWeight: 700,
    titleSpacing: '.06em',
    titleScale: 1,
    mono: "'Share Tech Mono', ui-monospace, monospace",
    // Share Tech Mono has one weight: the numeral is drawn in it, never synthesised bold.
    bigWeight: 400,
    accent: '#8C8378',
    glyph: 'plate',
    // Smoked bronze: the brass of the dress, as a tint in the glass.
    tint: [150, 112, 66],
    tintA: 0.16,
    rim: [255, 228, 190],
    radius: [12, 12, 12, 12],
    chamfer: [0, 0, 0, 0],
    band: 9,
    bend: 60,
    blur: 9,
    rivets: true,
    rule: 'single',
  },
  Commune: {
    title: 'The Veil — Pelagia Commune, liquid glass',
    fonts:
      'family=Audiowide&family=Space+Mono:wght@400;700',
    // Soft rounded: wide round counters, one weight.
    titleFace: "'Audiowide', 'Saira', sans-serif",
    titleWeight: 400,
    titleSpacing: '.04em',
    titleScale: 0.94,
    mono: "'Space Mono', ui-monospace, monospace",
    bigWeight: 600,
    accent: '#8FE36B',
    glyph: 'leaf',
    // Sea glass: the most liquid of the four, rounder and bending harder.
    tint: [64, 158, 128],
    tintA: 0.15,
    rim: [214, 255, 236],
    radius: [24, 24, 40, 24],
    chamfer: [0, 0, 0, 0],
    band: 10,
    bend: 90,
    blur: 11,
    rule: 'single',
  },
  Directorate: {
    title: 'The Listening — Abyssal Directorate, liquid glass',
    fonts:
      'family=Saira+Stencil+One&family=Kode+Mono:wght@400;600',
    // Blocky military, still a stencil: the body face's own stencil cut.
    titleFace: "'Saira Stencil One', 'Saira', sans-serif",
    titleWeight: 400,
    titleSpacing: '.07em',
    titleScale: 1.03,
    mono: "'Kode Mono', ui-monospace, monospace",
    bigWeight: 600,
    accent: '#7A5A9E',
    glyph: 'chevrons',
    // Water glass in a gunmetal cut: two chamfered corners, one titanium edge.
    tint: [96, 98, 132],
    tintA: 0.17,
    rim: [226, 228, 255],
    radius: [5, 5, 5, 5],
    chamfer: [14, 0, 14, 0],
    band: 8,
    bend: 52,
    blur: 8,
    titanium: true,
    rule: 'single',
  },
  Knights: {
    title: 'The Score — Hadron Knights, liquid glass',
    fonts:
      'family=Bruno+Ace+SC&family=Geist+Mono:wght@400;600',
    // Sharp, as the brief asked, in small capitals with blade-cut joins.
    titleFace: "'Bruno Ace SC', 'Saira', sans-serif",
    titleWeight: 400,
    titleSpacing: '.04em',
    titleScale: 0.93,
    mono: "'Geist Mono', ui-monospace, monospace",
    bigWeight: 600,
    accent: '#C9A6FF',
    glyph: 'blade',
    // Cyanotype glass: the least frosted of the four, a ruled staff in the glass.
    tint: [52, 96, 170],
    tintA: 0.17,
    rim: [232, 240, 255],
    radius: [8, 8, 8, 8],
    chamfer: [0, 0, 0, 0],
    band: 7,
    bend: 46,
    blur: 6,
    staff: true,
    pins: true,
    rule: 'double',
  },
};

// ---- geometry: one outline per panel, used for clip, rim, shadow and the map ----
function outline(w, h, r, ch, inset = 0) {
  const [rtl, rtr, rbr, rbl] = r.map((v) => Math.max(0, v - inset));
  const [ctl, ctr, cbr, cbl] = ch.map((v) => (v ? Math.max(0, v - inset * 0.6) : 0));
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const f = (n) => +n.toFixed(2);
  const p = [];
  // top-left
  if (ctl) p.push(`M${f(x0)},${f(y0 + ctl)} L${f(x0 + ctl)},${f(y0)}`);
  else p.push(`M${f(x0)},${f(y0 + rtl)} A${rtl},${rtl} 0 0 1 ${f(x0 + rtl)},${f(y0)}`);
  // top-right
  if (ctr) p.push(`L${f(x1 - ctr)},${f(y0)} L${f(x1)},${f(y0 + ctr)}`);
  else p.push(`L${f(x1 - rtr)},${f(y0)} A${rtr},${rtr} 0 0 1 ${f(x1)},${f(y0 + rtr)}`);
  // bottom-right
  if (cbr) p.push(`L${f(x1)},${f(y1 - cbr)} L${f(x1 - cbr)},${f(y1)}`);
  else p.push(`L${f(x1)},${f(y1 - rbr)} A${rbr},${rbr} 0 0 1 ${f(x1 - rbr)},${f(y1)}`);
  // bottom-left
  if (cbl) p.push(`L${f(x0 + cbl)},${f(y1)} L${f(x0)},${f(y1 - cbl)}`);
  else p.push(`L${f(x0 + rbl)},${f(y1)} A${rbl},${rbl} 0 0 1 ${f(x0)},${f(y1 - rbl)}`);
  p.push('Z');
  return p.join(' ');
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---- the page ----
function page(name, N) {
  let uid = 0;
  const shadows = [];
  const filters = [];
  const panels = [];

  // A glass body: shadow, backdrop, rim, then whatever is inside.
  // opts: radius/chamfer override, shape 'circle', tint override, lit (an information ink
  // that owns this glass: a toggle that is on, an alert), dim (a greyed key), bend scale.
  function glass(x, y, w, h, inner, opts = {}) {
    const id = `g${++uid}`;
    const circle = opts.shape === 'circle';
    const r = circle ? [w / 2, w / 2, w / 2, w / 2] : (opts.radius ?? N.radius);
    const ch = circle || opts.round ? [0, 0, 0, 0] : (opts.chamfer ?? N.chamfer);
    const rr = opts.round ? r.map(() => Math.min(w, h) / 2) : r;
    const d = outline(w, h, rr, ch);
    const din = outline(w, h, rr, ch, 1.5);
    const band = opts.band ?? (circle ? 16 : N.band);
    const bezel = band + 3;
    const df = outline(w, h, rr, ch, band);
    const bend = opts.bend ?? N.bend;
    const blur = opts.blur ?? N.blur;
    const tint = opts.tint ?? N.tint;
    const tintA = opts.tintA ?? N.tintA;
    const dark = opts.dark ?? 0.36;
    const rim = opts.rimInk ?? N.rim;
    const rimA = opts.rimA ?? 1;

    // Two shadows, both below the glass and never above it: a contact line and a soft
    // drop. Their offset is larger than their blur's reach upward, so a bottom-row
    // panel's shadow stays out of the centre box.
    shadows.push(
      `<svg class="sh" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}">` +
        `<path d="${outline(w, h, rr, ch, 6)}" transform="translate(0,8)" fill="#000" opacity=".34" filter="url(#soft)"/>` +
        `<path d="${d}" transform="translate(0,1.5)" fill="#000" opacity=".45" filter="url(#tight)"/></svg>`
    );

    // The lens: R and G of the map steer the backdrop, a little more for blue than for
    // red, so a bright thing seen through the rim fringes the way a real lens does.
    filters.push(
      `<filter id="${id}-f" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
        `<feImage id="${id}-m" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${bend}" xChannelSelector="R" yChannelSelector="G" result="dr"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(bend * 1.08).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="dg"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(bend * 1.16).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="db"/>` +
        `<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cr"/>` +
        `<feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cg"/>` +
        `<feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cb"/>` +
        `<feComposite in="cr" in2="cg" operator="arithmetic" k2="1" k3="1" result="rg"/>` +
        `<feComposite in="rg" in2="cb" operator="arithmetic" k2="1" k3="1"/>` +
        `</filter>`
    );

    const lit = opts.lit;
    const litLayer = lit
      ? `<path d="${d}" fill="${lit}" opacity="${opts.litA ?? 0.2}"/>`
      : '';
    const staff =
      N.staff && !circle && !opts.noStaff && h > 80
        ? [0, 1, 2, 3, 4]
            .map(
              (k) =>
                `<line x1="${14}" x2="${w - 14}" y1="${h - 9 - k * 3}" y2="${h - 9 - k * 3}" stroke="${rgba(N.rim, 0.1)}" stroke-width=".8"/>`
            )
            .join('')
        : '';
    const bolts =
      (N.rivets || N.pins) && !circle && !opts.noBolts && w > 120 && h > 60
        ? [
            [10, 10],
            [w - 10, 10],
          ]
            .map(
              ([bx, by]) =>
                `<circle cx="${bx}" cy="${by}" r="2.6" fill="url(#${N.pins ? 'pin' : 'bolt'})"/>` +
                `<circle cx="${bx - 0.8}" cy="${by - 0.9}" r=".9" fill="rgba(255,255,255,.75)"/>`
            )
            .join('')
        : '';
    const titanium = N.titanium && !circle && !opts.round
      ? `<path d="M${ch[0] ? ch[0] : r[0]},0.8 L${w - (ch[1] ? ch[1] : r[1])},0.8" stroke="rgba(236,240,255,.85)" stroke-width="1.2" fill="none"/>`
      : '';

    panels.push(
      `<div class="g" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" ${opts.ctl ? `data-ctl="${opts.ctl}"` : ''}>` +
        `<div class="gb" data-glass="${id}" data-w="${w}" data-h="${h}" data-r="${rr.join(',')}" data-ch="${ch.join(',')}" data-bezel="${bezel}" ` +
        `style="clip-path:path('${d}');backdrop-filter:url(#${id}-f) blur(.6px) saturate(1.7) brightness(1.08);` +
        `background:${rgba(tint, tintA * 0.7)}"></div>` +
        // The field: frosted, dimmed and veiled so type holds its floor. Its backdrop is
        // the rim's output, so the bend carries a little way into it before the blur.
        `<div class="gb" style="clip-path:path('${df}');backdrop-filter:blur(${blur}px) saturate(1.5) brightness(.8);` +
        `background:linear-gradient(180deg,${rgba(tint, tintA * 1.25)},${rgba(tint, tintA * 0.7)} 60%,${rgba(tint, tintA)}),rgba(4,9,14,${dark})"></div>` +
        `<svg class="gr" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
        `<defs><linearGradient id="${id}-rim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${Math.min(w, h * 2.2)}" y2="${h}" spreadMethod="pad">` +
        `<stop offset="0" stop-color="${rgba(rim, 0.85 * rimA)}"/><stop offset=".2" stop-color="${rgba(rim, 0.3 * rimA)}"/>` +
        `<stop offset=".55" stop-color="${rgba(rim, 0.1 * rimA)}"/><stop offset="1" stop-color="${rgba(rim, 0.16 * rimA)}"/></linearGradient>` +
        `<linearGradient id="${id}-rim2" gradientUnits="userSpaceOnUse" x1="${w}" y1="${h}" x2="${w - Math.min(w, h * 2.2)}" y2="0">` +
        `<stop offset="0" stop-color="${rgba(rim, 0.6 * rimA)}"/><stop offset=".25" stop-color="${rgba(rim, 0.12 * rimA)}"/><stop offset=".5" stop-color="${rgba(rim, 0)}"/></linearGradient>` +
        `<linearGradient id="${id}-sheen" x1="0" y1="0" x2=".35" y2="1">` +
        `<stop offset="0" stop-color="rgba(255,255,255,.13)"/><stop offset=".28" stop-color="rgba(255,255,255,.03)"/><stop offset=".5" stop-color="rgba(255,255,255,0)"/></linearGradient>` +
        `<linearGradient id="${id}-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,.5)"/><stop offset=".5" stop-color="rgba(0,0,0,.12)"/><stop offset="1" stop-color="${rgba(rim, 0.28 * rimA)}"/></linearGradient>` +
        `<clipPath id="${id}-c"><path d="${d}"/></clipPath></defs>` +
        litLayer +
        `<g clip-path="url(#${id}-c)"><path d="${d}" fill="url(#${id}-sheen)"/>${staff}` +
        // The bevel's underside: a dark line one and a half pixels inside the rim.
        `<path d="${din}" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.6"/>` +
        `<path d="${din}" fill="none" stroke="${rgba(rim, 0.07 * rimA)}" stroke-width="5" transform="translate(0,1.5)"/>` +
        `<path d="${df}" fill="none" stroke="url(#${id}-in)" stroke-width="1"/></g>` +
        `<path d="${outline(w, h, rr, ch, 0.6)}" fill="none" stroke="url(#${id}-rim)" stroke-width="1.2"/>` +
        `<path d="${outline(w, h, rr, ch, 0.6)}" fill="none" stroke="url(#${id}-rim2)" stroke-width="1.2"/>` +
        (lit
          ? `<path d="${outline(w, h, rr, ch, 0.6)}" fill="none" stroke="${lit}" stroke-opacity=".85" stroke-width="1.4" filter="url(#halo)"/>`
          : '') +
        titanium +
        bolts +
        `</svg>` +
        inner +
        `</div>`
    );
  }

  // ---- text helpers (positions inside a panel) ----
  const T = (x, y, s, cls, extra = '') =>
    `<span class="t ${cls}" style="left:${x}px;top:${y}px;${extra}">${s}</span>`;
  const TR = (x, y, s, cls, extra = '') =>
    `<span class="t ${cls}" style="right:${x}px;top:${y}px;${extra}">${s}</span>`;
  const title = (x, y, s, size = 15) =>
    T(x, y, esc(s), 'ti tt', `font-size:${(size * N.titleScale).toFixed(1)}px`);
  const label = (x, y, s, extra = '') => T(x, y, s, 'u12 lb', extra);

  const glyph = (size = 11, color = N.accent) => {
    const s = size;
    const g = {
      plate: `<rect x="1" y="${s * 0.2}" width="${s * 1.6}" height="${s * 0.95}" fill="none" stroke="${color}" stroke-width="1.5"/>`,
      leaf: `<path d="M1,${s * 0.65} Q${s * 0.9},${-s * 0.15} ${s * 1.8},${s * 0.65} Q${s * 0.9},${s * 1.45} 1,${s * 0.65} Z" fill="none" stroke="${color}" stroke-width="1.5"/>`,
      chevrons: [0, 1, 2]
        .map(
          (k) =>
            `<path d="M1,${s * 0.45 + k * s * 0.42} L${s * 0.8},${k * s * 0.42 + s * 0.05} L${s * 1.6},${s * 0.45 + k * s * 0.42}" fill="none" stroke="${color}" stroke-width="1.4"/>`
        )
        .join(''),
      blade: `<path d="M${s * 0.5},0 L${s},${s * 0.65} L${s * 0.5},${s * 1.3} L0,${s * 0.65} Z" fill="none" stroke="${color}" stroke-width="1.5" transform="translate(${s * 0.3},0)"/>`,
    }[N.glyph];
    return `<svg class="mark" width="${s * 1.9}" height="${s * 1.35}" viewBox="0 0 ${s * 1.9} ${s * 1.35}" style="vertical-align:-2px;margin-left:.5ch;overflow:visible">${g}</svg>`;
  };

  // The rule line, in the navy's accent: the marks' legend (ui-ux.md §12.5).
  const rule = (x, y, w) =>
    N.rule === 'double'
      ? `<i class="rule" style="left:${x}px;top:${y}px;width:${w}px;border-top:1px solid ${N.accent}"></i>` +
        `<i class="rule" style="left:${x}px;top:${y + 3}px;width:${w}px;border-top:1px solid ${N.accent};opacity:.55"></i>`
      : `<i class="rule" style="left:${x}px;top:${y}px;width:${w}px;border-top:1px solid ${N.accent}"></i>`;

  // ---- icons (16 px, stroked in the text's own ink) ----
  const ico = (p, size = 16) =>
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const IC = {
    silent: '<path d="M2 6c2-2 4 2 6 0s4-2 6 0M2 10c2-2 4 2 6 0s4-2 6 0"/><path d="M3 14 13 2"/>',
    drive: '<path d="M8 2v6"/><path d="M4.6 4.4a5 5 0 1 0 6.8 0"/>',
    ping: '<circle cx="8" cy="8" r="1.4"/><path d="M5 5a4.2 4.2 0 0 0 0 6M11 5a4.2 4.2 0 0 1 0 6M2.8 2.8a7.3 7.3 0 0 0 0 10.4M13.2 2.8a7.3 7.3 0 0 1 0 10.4"/>',
    engage: '<circle cx="8" cy="8" r="5"/><path d="M8 1v4M8 11v4M1 8h4M11 8h4"/>',
    stop: '<rect x="3.5" y="3.5" width="9" height="9" rx="1.5"/>',
    hold: '<circle cx="8" cy="3.5" r="1.6"/><path d="M8 5v9M4 8h8M3 11c1 2 3 3 5 3s4-1 5-3"/>',
    decoy: '<path d="M8 2l5 6-5 6-5-6z"/><path d="M8 5.5l2 2.5-2 2.5-2-2.5z"/>',
    mine: '<circle cx="8" cy="8" r="3.6"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>',
    charge: '<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    nodule: '<circle cx="8" cy="8" r="4.2" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="6.2"/>',
    crystal: '<path d="M8 1.5l4 6.5-4 6.5-4-6.5z" fill="currentColor" fill-opacity=".35"/>',
    biomass: '<path d="M3 13C3 7 7 3 13 3c0 6-4 10-10 10z"/><path d="M3 13 9 7"/>',
    berths: '<path d="M2 12V7l6-4 6 4v5"/><path d="M5 12V9h6v3"/>',
    eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
    menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
    clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    sub: '<path d="M2 9.5c1.5-2.5 4-3.5 7-3.5h2l3 2-3 2H5c-1.5 0-2.5-.2-3-.5z"/><path d="M8 6V4h2"/>',
    yard: '<path d="M2 13h12M3 13V6l5-3 5 3v7"/><path d="M6 13V9h4v4"/>',
    foundry: '<path d="M2 13h12M3 13V7l3 2V7l3 2V4h3v9"/>',
    slip: '<path d="M2 11h12M4 11l2-5h4l2 5"/><path d="M3 14h10"/>',
    rally: '<path d="M4 14V2M4 2.5h8l-2 3 2 3H4"/>',
    draw: '<path d="M9 1.5 4 9h4l-1 5.5L12 7H8z"/>',
    check: '<circle cx="8" cy="8" r="6"/><path d="M5 8.2 7.2 10.4 11 6"/>',
    live: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/>',
    pend: '<circle cx="8" cy="8" r="6" stroke-dasharray="2 2.4"/>',
  };

  const W = 1920;

  // =================================================================================
  // TOP: SIG (hero), the strip, the alert, the map and clock, the menu
  // =================================================================================
  {
    const x = 16;
    const y = 16;
    const w = 476;
    const h = 164;
    const tx = 32; // tube left, inside the panel
    const tw = w - 64; // tube length
    const ty = 104;
    const th = 24;
    const at = (v) => tx + (tw * v) / 100;
    const fill = at(42) - tx;
    const ticks = [];
    for (let v = 0; v <= 100; v += 5) {
      const major = v % 10 === 0;
      ticks.push(
        `<line x1="${at(v)}" x2="${at(v)}" y1="${ty - (major ? 9 : 5)}" y2="${ty - 2}" stroke="${rgba([200, 214, 224], major ? 0.55 : 0.3)}" stroke-width="1"/>`
      );
    }
    const klaxon =
      name === 'Consortium'
        ? // The Klaxon's line, engraved and unlit: a legend of where the bend starts. The
          // mark itself stands beside the selection's SIG only while it reads over 60.
          `<line x1="${at(60)}" x2="${at(60)}" y1="${ty - 12}" y2="${ty + th + 4}" stroke="${rgba(N.rim, 0.6)}" stroke-width="1" stroke-dasharray="2 2"/>`
        : '';
    const svg =
      `<svg class="abs" style="left:0;top:0" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
      `<defs><linearGradient id="sigfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD98A"/><stop offset=".35" stop-color="${INK.sigMid}"/><stop offset="1" stop-color="#B9800F"/></linearGradient>` +
      `<linearGradient id="tubeglass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.10)"/><stop offset=".5" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(255,255,255,.06)"/></linearGradient>` +
      `<linearGradient id="menisc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(255,240,200,0)"/><stop offset="1" stop-color="rgba(255,246,220,.9)"/></linearGradient>` +
      `<clipPath id="tubec"><rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${th / 2}"/></clipPath></defs>` +
      ticks.join('') +
      // The tube: dark glass, the liquid, its meniscus, the specular streak.
      `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${th / 2}" fill="rgba(2,6,10,.55)"/>` +
      `<g clip-path="url(#tubec)">` +
      `<rect x="${tx}" y="${ty}" width="${fill}" height="${th}" fill="url(#sigfill)" filter="url(#halo)" opacity=".55"/>` +
      `<rect x="${tx}" y="${ty}" width="${fill}" height="${th}" fill="url(#sigfill)"/>` +
      `<rect x="${tx + fill - 16}" y="${ty}" width="16" height="${th}" fill="url(#menisc)" opacity=".55"/>` +
      `<path d="M${tx + fill},${ty} q-5,${th / 2} 0,${th}" stroke="rgba(255,250,230,.9)" stroke-width="1.6" fill="none"/>` +
      `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="url(#tubeglass)"/>` +
      `<rect x="${tx + 10}" y="${ty + 4}" width="${tw - 20}" height="4" rx="2" fill="rgba(255,255,255,.22)"/>` +
      // The two stops, cut through the glass full height.
      `<rect x="${at(30) - 1}" y="${ty}" width="2" height="${th}" fill="rgba(0,0,0,.65)"/>` +
      `<rect x="${at(65) - 1}" y="${ty}" width="2" height="${th}" fill="rgba(0,0,0,.65)"/>` +
      `</g>` +
      `<rect x="${tx + 0.5}" y="${ty + 0.5}" width="${tw - 1}" height="${th - 1}" rx="${th / 2}" fill="none" stroke="${rgba(N.rim, 0.45)}" stroke-width="1"/>` +
      // Stop notches above and below the tube.
      [30, 65]
        .map(
          (v) =>
            `<path d="M${at(v) - 5},${ty - 12} L${at(v) + 5},${ty - 12} L${at(v)},${ty - 4} Z" fill="${rgba(N.rim, 0.75)}"/>` +
            `<line x1="${at(v)}" x2="${at(v)}" y1="${ty + th}" y2="${ty + th + 7}" stroke="${rgba(N.rim, 0.75)}" stroke-width="1.5"/>`
        )
        .join('') +
      // The band legend under the tube: unlit enamel, one bead per band.
      `<rect x="${tx}" y="${ty + th + 6}" width="${at(30) - tx - 3}" height="3" rx="1.5" fill="${INK.sigLow}" opacity=".3"/>` +
            `<rect x="${at(65) + 3}" y="${ty + th + 6}" width="${tx + tw - at(65) - 3}" height="3" rx="1.5" fill="${INK.sigHigh}" opacity=".3"/>` +
      klaxon +
      `</svg>`;
    const inner =
      svg +
      title(20, 18, 'SIG', 16) +
      // One line, so `/ 100` follows the numeral's own width in every navy's data face.
      // Inline blocks, so each box is its line and not the face's taller content area,
      // which reaches down over the lit tube; measure.mjs reads the ground in that box.
      `<span class="t" style="left:20px;top:30px"><span class="big am sg ib" style="text-shadow:0 0 18px rgba(242,178,51,.35)">042</span><span class="m20 lb ib" style="margin-left:16px">/ 100</span></span>` +
      `<span class="t u12 lb" data-role="label" style="right:20px;top:22px;text-align:right">3 UNITS · 0 LOUD · DRIVE HUM</span>` +
      T(tx - 3, ty + th + 14, '0', 'm12 lb', '') +
      T(at(30) - 7, ty + th + 14, '30', 'm12 lb', '') +
      T(at(65) - 7, ty + th + 14, '65', 'm12 lb', '') +
      T(tx + tw - 22, ty + th + 14, '100', 'm12 lb', '') +
      (name === 'Consortium'
        ? `<span class="t u12 lb" data-role="label" style="right:20px;top:72px;text-align:right"><span style="letter-spacing:.06em">KLAXON</span> · over <span class="mono">60</span>: <span class="mono">+12%</span> damage</span>`
        : '');
    glass(x, y, w, h, inner.replace(/class="t (m12|u12|m20) lb"/g, 'class="t $1 lb" data-role="label"'));
  }

  // The strip: four readouts in one capsule.
  {
    const w = 560;
    const x = Math.round((W - w) / 2);
    const y = 16;
    const h = 56;
    const cells = [
      ['NODULES', '600', IC.nodule, INK.nodule],
      ['CRYSTAL', '0', IC.crystal, INK.crystal],
      ['BIOMASS', '—', IC.biomass, INK.label],
      ['BERTHS', '6/24', IC.berths, INK.label],
    ];
    const cw = w / 4;
    let inner = '';
    cells.forEach(([k, v, icon, ink], i) => {
      const cx = i * cw;
      inner +=
        `<i class="ctl" data-ctl="strip-${k.toLowerCase()}" style="left:${cx + 4}px;top:6px;width:${cw - 8}px;height:44px"></i>` +
        `<span class="t" style="left:${cx + 18}px;top:20px;color:${ink}">${ico(icon, 17)}</span>` +
        T(cx + 44, 12, k, 'u12 lb', 'letter-spacing:.08em') +
        T(cx + 44, 28, v, 'm18 ink');
      if (i) inner += `<i class="sep" style="left:${cx}px;top:14px;height:28px"></i>`;
    });
    glass(x, y, w, h, inner.replace(/class="t u12 lb"/g, 'class="t u12 lb" data-role="label"'), {
      round: true,
    });
  }

  // The alert: threat ink owns this glass, so it is lit.
  glass(
    1322,
    16,
    150,
    56,
    `<span class="t" style="left:20px;top:20px;color:${INK.threat}">${ico(IC.eye, 17)}</span>` +
      `<span class="t u15 b rd sg" data-role="signal" style="left:46px;top:21px">TRACKED <span class="mono">×1</span></span>` +
      `<i class="ctl" data-ctl="alert-tracked" style="left:0;top:0;width:150px;height:56px"></i>`,
    { round: true, lit: INK.threat, litA: 0.16 }
  );

  // The map and the clock.
  glass(
    1484,
    16,
    276,
    56,
    `<span class="t lb" style="left:20px;top:20px">${ico(IC.clock, 16)}</span>` +
      T(46, 12, esc('THE VENTFRONT DIVIDE'), 'ti lb', `font-size:${(13 * N.titleScale).toFixed(1)}px`) +
      T(46, 30, 'T+06:12', 'm18 ink'),
    { round: true }
  );

  // The menu.
  glass(
    1772,
    16,
    132,
    56,
    `<span class="t ink" style="left:18px;top:13px">${ico(IC.menu, 16)}</span>` +
      T(42, 12, 'MENU', 'u15 b ink') +
      `<span class="t key" data-role="label" style="left:92px;top:11px">ESC</span>` +
      T(18, 34, 'the water runs', 'u12 lb', 'font-style:italic') +
      `<i class="ctl" data-ctl="menu" style="left:0;top:0;width:132px;height:56px"></i>`,
    { round: true }
  );

  // =================================================================================
  // LEFT: depth (hero), a column of glass with its marker and its readout lens
  // =================================================================================
  const depth = { x: 104, y: 214, w: 54, h: 560 };
  {
    const { x, y, w, h } = depth;
    const c0 = 20; // column top inside
    const ch = h - 40; // column height = 3,000 m
    const at = (m) => c0 + (ch * m) / 3000;
    const cx = w / 2;
    const cw = 22;
    const bands = [
      [0, 150, 'rgba(255,59,48,.10)'],
      [150, 400, 'rgba(70,150,170,.42)'],
      [400, 1800, 'rgba(40,96,140,.46)'],
      [1800, 3000, 'rgba(22,44,86,.6)'],
    ];
    let col = `<defs><pattern id="lidh" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="6" fill="${INK.threat}" opacity=".85"/></pattern>` +
      `<pattern id="ducth" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.6" height="5" fill="${INK.tells}" opacity=".9"/></pattern>` +
      `<linearGradient id="colglass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(255,255,255,.16)"/><stop offset=".3" stop-color="rgba(255,255,255,0)"/><stop offset=".75" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(255,255,255,.08)"/></linearGradient>` +
      `<clipPath id="colc"><rect x="${cx - cw / 2}" y="${c0}" width="${cw}" height="${ch}" rx="${cw / 2}"/></clipPath></defs>`;
    col += `<g clip-path="url(#colc)">`;
    for (const [a, b, f] of bands) {
      col += `<rect x="${cx - cw / 2}" y="${at(a)}" width="${cw}" height="${at(b) - at(a)}" fill="${f}"/>`;
    }
    col += `<rect x="${cx - cw / 2}" y="${at(0)}" width="${cw}" height="${at(150) - at(0)}" fill="url(#lidh)"/>`;
    // The duct, in tells: shaded, not a band.
    col += `<rect x="${cx - cw / 2}" y="${at(1120)}" width="${cw}" height="${at(1290) - at(1120)}" fill="url(#ducth)"/>`;
    col += `<rect x="${cx - cw / 2}" y="${c0}" width="${cw}" height="${ch}" fill="url(#colglass)"/>`;
    col += `<rect x="${cx - cw / 2 + 4}" y="${c0 + 8}" width="3" height="${ch - 16}" rx="1.5" fill="rgba(255,255,255,.28)"/>`;
    col += `</g>`;
    // Band edges: hairlines across the column and a tick out each side.
    for (const m of [150, 400, 1800]) {
      col += `<line x1="${cx - cw / 2 - 6}" x2="${cx + cw / 2 + 6}" y1="${at(m)}" y2="${at(m)}" stroke="${rgba(N.rim, 0.6)}" stroke-width="1"/>`;
    }
    // Fine ticks every 100 m on the left edge, longer every 500 m.
    for (let m = 0; m <= 3000; m += 100) {
      const major = m % 500 === 0;
      col += `<line x1="${cx - cw / 2 - (major ? 8 : 4)}" x2="${cx - cw / 2 - 1}" y1="${at(m)}" y2="${at(m)}" stroke="${rgba([200, 214, 224], major ? 0.55 : 0.28)}" stroke-width="1"/>`;
    }
    // The thermocline at 1,200 m.
    col += `<line x1="${cx - cw / 2 - 2}" x2="${cx + cw / 2 + 2}" y1="${at(1200)}" y2="${at(1200)}" stroke="${INK.tells}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    // Ghost marker at the ordered 1,200 m, then the selection's marker at 1,140 m: a
    // bead of friendly teal with its own lens.
    col += `<circle cx="${cx}" cy="${at(1200)}" r="10" fill="none" stroke="${INK.friendly}" stroke-width="1.4" stroke-dasharray="3 2.4" opacity=".9"/>`;
    col += `<circle cx="${cx}" cy="${at(1140)}" r="11" fill="rgba(6,20,24,.7)" stroke="${INK.friendly}" stroke-width="2" filter="url(#halo)"/>`;
    col += `<circle cx="${cx}" cy="${at(1140)}" r="11" fill="rgba(6,20,24,.55)" stroke="${INK.friendly}" stroke-width="2"/>`;
    col += `<circle cx="${cx}" cy="${at(1140)}" r="4.5" fill="${INK.friendly}"/>`;
    col += `<path d="M${cx - 7},${at(1140) - 5} a8,8 0 0 1 9,-4" stroke="rgba(255,255,255,.7)" stroke-width="1.4" fill="none"/>`;
    // A leader from the marker to its readout lens.
    col += `<line x1="${cx + 11}" x2="${w + 10}" y1="${at(1140)}" y2="${at(1140)}" stroke="${INK.friendly}" stroke-width="1.2"/>`;
    // The Directorate's bend, engraved and unlit: a line at 400 m that runs out of the
    // column, with what it costs beside it. Its mark stands beside the selection's depth
    // only while that depth is above 400 m; at 1,140 m it is gone.
    if (name === 'Directorate') {
      col += `<line x1="${cx + cw / 2}" x2="${w + 120}" y1="${at(400)}" y2="${at(400)}" stroke="${rgba(N.rim, 0.5)}" stroke-width="1" stroke-dasharray="2 2"/>`;
    }

    const inner = `<svg class="abs" style="left:0;top:0;overflow:visible" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${col}</svg>`;
    glass(x, y, w, h, inner, { radius: [w / 2, w / 2, w / 2, w / 2], chamfer: [0, 0, 0, 0], band: 9, noBolts: true, noStaff: true });

    // Labels on the water, left (metres) and right (bands). Each holds its floor on the
    // dark water of the left edge, which the contrast pass reads behind it.
    const L = [];
    const mtxt = (m, s, cls = 'm12 lb', role = 'label') =>
      L.push(
        `<span class="t ${cls} water" data-role="${role}" style="right:${W - x + 10}px;top:${y + at(m) - 7}px;text-align:right">${s}</span>`
      );
    mtxt(0, '0');
    mtxt(150, '150', 'm12 rd', 'signal');
    mtxt(400, '400');
    mtxt(1200, '1,200');
    mtxt(1800, '1,800');
    mtxt(3000, '3,000 m');
    L.push(
      `<span class="t u12 b water" data-role="signal" style="right:${W - x + 10}px;top:${y + at(1200) + 8}px;color:${INK.tells};letter-spacing:.08em">DUCT</span>`
    );
    const band = (m, s, extra = '') =>
      L.push(
        `<span class="t ti lb water" data-role="label" style="left:${x + w + 12}px;top:${y + at(m) - 8}px;font-size:${(13 * N.titleScale).toFixed(1)}px;${extra}">${s}</span>`
      );
    band(60, 'LID', `color:${INK.threat}`);
    band(265, 'SHELF');
    band(820, 'MID');
    band(2350, 'ABYSS');
    if (name === 'Directorate') {
      L.push(
        `<span class="t u12 lb water" data-role="label" style="left:${x + w + 12}px;top:${y + at(400) + 6}px">above <span class="mono">400 m</span>: <span class="mono">−20%</span> speed</span>` +
        `<span class="t u12 lb water" data-role="label" style="left:${x + w + 12}px;top:${y + at(400) + 22}px">hull bleeds to <span class="mono">85%</span></span>`
      );
    }
    // The ordered depth, beside its ghost.
    L.push(
      `<span class="t m12 water" data-role="signal" style="left:${x + w + 12}px;top:${y + at(1200) + 14}px;color:${INK.friendly}">→ 1,200 m</span>`
    );
    panels.push(L.join(''));

    // The readout lens: a capsule of glass the marker's leader runs into.
    glass(
      x + w + 10,
      y + at(1140) - 22,
      118,
      44,
      T(16, 11, '1,140 m', 'm20 ink'),
      { round: true, rimInk: [140, 240, 225], rimA: 1 }
    );
  }

  // =================================================================================
  // LEFT, LOW: the scope, a round lens
  // =================================================================================
  {
    const R = 138;
    const x = 16;
    const y = 1080 - 16 - 2 * R;
    const c = R;
    const Ri = R - 16; // the scope's own glass inside the bezel
    const pxm = Ri / 2800;
    const pol = (deg, m) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return [c + Math.cos(a) * m * pxm, c + Math.sin(a) * m * pxm];
    };
    let s = `<defs><radialGradient id="scopeg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(10,40,48,.55)"/><stop offset=".8" stop-color="rgba(4,14,20,.55)"/><stop offset="1" stop-color="rgba(0,0,0,.7)"/></radialGradient>` +
      `<radialGradient id="blob" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${INK.t2}" stop-opacity=".85"/><stop offset="1" stop-color="${INK.t2}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${INK.friendly}" stop-opacity="0"/><stop offset="1" stop-color="${INK.friendly}" stop-opacity=".16"/></linearGradient></defs>`;
    s += `<circle cx="${c}" cy="${c}" r="${Ri}" fill="url(#scopeg)"/>`;
    // Bearing ticks round the inside of the bezel.
    for (let b = 0; b < 360; b += 10) {
      const major = b % 30 === 0;
      const a = ((b - 90) * Math.PI) / 180;
      const r0 = Ri - (major ? 9 : 5);
      s += `<line x1="${c + Math.cos(a) * r0}" y1="${c + Math.sin(a) * r0}" x2="${c + Math.cos(a) * Ri}" y2="${c + Math.sin(a) * Ri}" stroke="${rgba([200, 214, 224], major ? 0.6 : 0.3)}" stroke-width="1"/>`;
    }
    // Cross hairs, the 900 m ring, the ping preview at 2,400 m in asks.
    s += `<line x1="${c - Ri + 12}" x2="${c + Ri - 12}" y1="${c}" y2="${c}" stroke="rgba(200,214,224,.12)"/><line y1="${c - Ri + 12}" y2="${c + Ri - 12}" x1="${c}" x2="${c}" stroke="rgba(200,214,224,.12)"/>`;
    s += `<circle cx="${c}" cy="${c}" r="${900 * pxm}" fill="none" stroke="rgba(200,214,224,.35)" stroke-width="1"/>`;
    s += `<circle cx="${c}" cy="${c}" r="${2400 * pxm}" fill="none" stroke="${INK.asks}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
    // The sweep's wedge, still: the frame is a moment of it.
    {
      const a0 = ((40 - 90) * Math.PI) / 180;
      const a1 = ((52 - 90) * Math.PI) / 180;
      s += `<path d="M${c},${c} L${c + Math.cos(a0) * (Ri - 10)},${c + Math.sin(a0) * (Ri - 10)} A${Ri - 10},${Ri - 10} 0 0 1 ${c + Math.cos(a1) * (Ri - 10)},${c + Math.sin(a1) * (Ri - 10)} Z" fill="${INK.friendly}" opacity=".08"/>`;
      s += `<line x1="${c}" y1="${c}" x2="${c + Math.cos(a1) * (Ri - 10)}" y2="${c + Math.sin(a1) * (Ri - 10)}" stroke="${INK.friendly}" stroke-opacity=".42" stroke-width="1"/>`;
    }
    // The camera's view: a trapezoid around the base.
    s += `<path d="M${c - 30},${c - 22} L${c + 30},${c - 22} L${c + 40},${c + 20} L${c - 40},${c + 20} Z" fill="rgba(238,244,247,.05)" stroke="rgba(238,244,247,.55)" stroke-width="1"/>`;
    // Own hulls and structures, friendly teal.
    for (const [dx, dy, r] of [
      [-4, -2, 3.2],
      [-12, 2, 2.6],
      [8, 6, 2.2],
      [14, 10, 2.2],
      [34, 10, 2.2],
    ]) {
      s += `<circle cx="${c + dx}" cy="${c + dy}" r="${r}" fill="${INK.friendly}"/>`;
    }
    // Contacts, no more precise than their tier. Tier 1 has no bearing and is not drawn.
    {
      const [bx, by] = pol(245, 1400);
      s += `<circle cx="${bx}" cy="${by}" r="13" fill="url(#blob)"/>`;
      const [cx3, cy3] = pol(118, 2100);
      s += `<circle cx="${cx3}" cy="${cy3}" r="6" fill="none" stroke="${INK.t3}" stroke-width="1.6"/><circle cx="${cx3}" cy="${cy3}" r="2.4" fill="${INK.t3}"/>`;
      const [tx4, ty4] = pol(302, 1180);
      s += `<path d="M${tx4},${ty4 - 6} L${tx4 + 6},${ty4} L${tx4},${ty4 + 6} L${tx4 - 6},${ty4} Z" fill="${INK.t4}"/><line x1="${tx4}" y1="${ty4}" x2="${tx4 + 9}" y2="${ty4 - 8}" stroke="${INK.t4}" stroke-width="1.4"/>`;
    }
    const [lx3, ly3] = pol(118, 2100);
    const inner =
      `<svg class="abs" style="left:0;top:0" width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}">${s}</svg>` +
      `<span class="t m12 lb" data-role="label" style="left:${c}px;top:${c - Ri + 12}px;transform:translateX(-50%)">000</span>` +
      `<span class="t m12 lb" data-role="label" style="right:${2 * R - c - Ri + 13}px;top:${c - 6}px">090</span>` +
      `<span class="t m12 lb" data-role="label" style="left:${c}px;top:${c + Ri - 25}px;transform:translateX(-50%)">180</span>` +
      `<span class="t m12 lb" data-role="label" style="left:${c - Ri + 13}px;top:${c - 6}px">270</span>` +
      `<span class="t m12 lb" data-role="label" style="left:${c + 900 * pxm * 0.72 + 3}px;top:${c - 900 * pxm * 0.72 - 13}px">900 m</span>` +
      `<span class="t m12 ak sg" data-role="signal" style="left:${c - 2400 * pxm * 0.5}px;top:${c + 2400 * pxm * 0.86 - 19}px;transform:translateX(-50%)">2,400 m</span>` +
      `<span class="t m12" data-role="signal" style="left:${lx3 - 8}px;top:${ly3 + 9}px;color:${INK.t3}">~3</span>`;
    glass(x, y, 2 * R, 2 * R, inner, { shape: 'circle', band: 16, bend: N.bend * 1.3 });
  }

  // =================================================================================
  // RIGHT: the contact log, the orders, production
  // =================================================================================
  const RX = 1540;
  const RW = 364;
  {
    const y = 88;
    const rows = [
      ['T+06:12', 'TIER 1', INK.t1, 'contact', 'bearing unknown', true],
      ['T+06:09', 'TIER 3', INK.t3, '~3 Hadron Knights', '118° ~2,100 m'],
      ['T+06:07', '---', INK.label, 'you were pinged', '070°'],
      ['T+05:58', 'TIER 4', INK.t4, 'Chorister', '302° 1,180 m'],
      ['T+05:51', 'MARK', INK.label, 'industrial hum', 'decaying', true],
      ['T+05:44', '---', INK.label, 'Harvester idle', 'mined out', true],
      ['T+05:30', 'TIER 2', INK.t2, 'contact', '245° ~1,400 m'],
    ];
    const top = 46;
    const pitch = 25;
    const h = top + rows.length * pitch + 10;
    let inner = title(16, 16, 'CONTACT LOG') + `<span class="t u12 lb" data-role="label" style="right:16px;top:18px;letter-spacing:.08em"><span class="mono">4</span> HEARD</span>`;
    inner += `<i class="hair" style="left:16px;right:16px;top:${top - 7}px"></i>`;
    rows.forEach(([t, tier, tink, nm, right, soft], i) => {
      const yy = top + i * pitch + 4;
      inner +=
        T(16, yy + 1, t, 'm12 lb', 'font-size:12px') +
        `<span class="t u12 b" data-role="${tink === INK.label ? 'label' : 'signal'}" style="left:76px;top:${yy + 1}px;color:${tink};letter-spacing:.04em">${tier}</span>` +
        T(126, yy, esc(nm), 'u13 ink') +
        `<span class="t ${/[0-9]/.test(right) ? 'm12' : 'u12'} lb" data-role="label" style="right:16px;top:${yy + 1}px;text-align:right${soft ? ';font-style:italic' : ''}">${right}</span>`;
    });
    glass(RX, y, RW, h, inner.replace(/class="t m12 lb"/g, 'class="t m12 lb" data-role="label"'));
  }
  {
    // The orders stand low, under the water where the heard Tier 3 contact sits
    // (about x 1600-1650, y 600-672): no chrome covers a contact.
    const y = 690;
    const rows = [
      ['MET', IC.check, INK.friendly, 'Bring both tenders through the service lock.'],
      ['LIVE', IC.live, INK.tells, 'The flight stays under twenty.'],
      ['PENDING', IC.pend, INK.label, 'Leave the Concourse standing when you go.'],
    ];
    const h = 168;
    let inner =
      title(16, 16, 'THE SORROWGATE') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:18px">flight SIG <span class="mono" style="color:${INK.sigLow}">006</span> <span class="mono">/ 020</span></span>` +
      `<i class="hair" style="left:16px;right:16px;top:39px"></i>`;
    rows.forEach(([w, icon, ink, s], i) => {
      const yy = 48 + i * 39;
      inner +=
        `<span class="t" style="left:16px;top:${yy + 1}px;color:${ink}">${ico(icon, 15)}</span>` +
        `<span class="t u12 b" data-role="${ink === INK.label ? 'label' : 'signal'}" style="left:40px;top:${yy + 2}px;color:${ink};letter-spacing:.08em">${w}</span>` +
        T(40, yy + 19, esc(s), `u13 ${i === 2 ? 'lb' : 'ink'}`);
    });
    glass(RX, y, RW, h, inner.replace(/class="t u13 lb"/g, 'class="t u13 lb" data-role="label"'));
  }
  {
    const h = 254;
    const y = 330;
    const yards = [
      ['BASTION', IC.yard, 'HARVESTER', 0.62, '14s', ['CORVETTE']],
      ['FOUNDRY', IC.foundry, 'CORVETTE', 0.31, '38s', ['CORVETTE', 'MINE ×2']],
    ];
    let inner =
      title(16, 16, 'PRODUCTION') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:18px;letter-spacing:.06em"><span class="mono">2</span> YARDS RUNNING</span>` +
      `<i class="hair" style="left:16px;right:16px;top:39px"></i>`;
    yards.forEach(([yd, icon, building, p, eta, queue], i) => {
      const yy = 46 + i * 52;
      inner +=
        `<i class="ctl well" data-ctl="yard-${yd.toLowerCase()}" style="left:10px;top:${yy}px;width:${RW - 20}px;height:48px"></i>` +
        `<span class="t lb" style="left:22px;top:${yy + 7}px">${ico(icon, 16)}</span>` +
        T(46, yy + 7, yd, 'u13 b ink', 'letter-spacing:.06em') +
        T(122, yy + 8, `building <span style="color:${INK.text}">${building}</span>`, 'u12 lb') +
        `<span class="t m18 ink" style="right:22px;top:${yy + 5}px">${eta}</span>` +
        `<i class="bar" style="left:46px;top:${yy + 30}px;width:96px"><b style="width:${p * 100}%;background:${INK.friendly}"></b></i>` +
        T(152, yy + 27, 'queue', 'u12 lb', 'font-style:italic') +
        queue
          .map(
            (q, k) =>
              `<span class="t chip" style="left:${192 + k * 84}px;top:${yy + 24}px">${q.replace('×', '<span class="mono">×</span>')}</span>`
          )
          .join('');
    });
    {
      const yy = 46 + 2 * 52 + 4;
      inner +=
        `<span class="t of" style="left:22px;top:${yy}px">${ico(IC.slip, 16)}</span>` +
        T(46, yy + 1, 'SLIPWAY', 'u13 b of', 'letter-spacing:.06em') +
        T(122, yy + 2, 'not built', 'u12 of', 'font-style:italic');
    }
    const gy = 46 + 2 * 52 + 30;
    inner += `<i class="hair" style="left:16px;right:16px;top:${gy - 4}px"></i>`;
    [
      ['BERTHS', IC.berths, '<span class="mono">6 / 24</span> — <span class="mono">2</span> queued'],
      ['DRAW', IC.draw, '<span class="mono">6 / 4</span> covered'],
      ['CRYSTAL', IC.crystal, 'no refinery'],
      ['RALLY', IC.rally, 'the vent shelf'],
    ].forEach(([k, icon, v], i) => {
      const gx = 16 + (i % 2) * 186;
      const yy = gy + 4 + Math.floor(i / 2) * 33;
      inner +=
        `<span class="t lb" style="left:${gx}px;top:${yy + 2}px">${ico(icon, 14)}</span>` +
        T(gx + 22, yy, k, 'u12 lb', 'letter-spacing:.08em') +
        T(gx + 22, yy + 15, v, 'u13 ink');
    });
    glass(
      RX,
      y,
      RW,
      h,
      inner
        .replace(/class="t u12 lb"/g, 'class="t u12 lb" data-role="label"')
        .replace(/class="t (u13 b of|u12 of)"/g, 'class="t $1" data-role="off"')
    );
  }

  // =================================================================================
  // BOTTOM: selection, fleet, the command keys
  // =================================================================================
  const BY = 884;
  const BH = 184;
  {
    const x = 330;
    const w = 356;
    const commune = name === 'Commune';
    const speed = commune ? '−20%' : '−45%';
    let inner =
      title(16, 14, 'SELECTION') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:16px;letter-spacing:.08em">GROUP <span class="mono">1</span></span>` +
      rule(16, 37, w - 32) +
      `<span class="t lb" style="left:16px;top:49px">${ico(IC.sub, 20)}</span>` +
      T(44, 46, '<span class="mono">2</span> × CORVETTE', 'u20 b ink') +
      `<span class="t chip" style="left:${w - 60}px;top:47px">PR2</span>` +
      // The hull bar: friendly teal to 742 of 840, the last sliver hatched.
      `<svg class="abs" style="left:16px;top:76px" width="${w - 32}" height="10" viewBox="0 0 ${w - 32} 10">` +
      `<defs><pattern id="keep" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.5" height="4" fill="${INK.label}"/></pattern></defs>` +
      `<rect width="${w - 32}" height="10" rx="5" fill="rgba(0,0,0,.45)"/>` +
      `<rect width="${((w - 32) * 742) / 840}" height="10" rx="5" fill="${INK.friendly}"/>` +
      `<rect x="${(w - 32) * 0.955}" width="${(w - 32) * 0.045}" height="10" fill="url(#keep)"/>` +
      `<rect x="2" y="1.5" width="${((w - 32) * 742) / 840 - 4}" height="2.5" rx="1.2" fill="rgba(255,255,255,.4)"/></svg>`;
    const cols = [16, 128, 224];
    const cell = (cx, cy, k, v) => T(cx, cy, k, 'u12 lb', 'letter-spacing:.08em') + T(cx, cy + 15, v, 'm14 ink');
    inner += cell(cols[0], 94, 'HULL', '742 / 840');
    inner += cell(cols[1], 94, 'SIG', '8');
    inner += cell(cols[2], 94, 'DEPTH', `1,140 m · <span style="color:${INK.tells}" data-role="signal">DUCT</span>`);
    inner +=
      T(cols[0], 128, 'SPEED', 'u12 lb', 'letter-spacing:.08em') +
      T(
        cols[0],
        143,
        `${speed}${commune ? glyph(10) : ''} <span class="u12" style="font-family:${BODY}">silent</span>`,
        'm14 ink'
      );
    inner += cell(cols[1], 128, 'ORDERED', '1,200 m');
    inner += cell(cols[2], 128, 'QUEUE', 'move → field');
    inner += T(
      16,
      161,
      `<span style="color:${INK.tells}" data-role="signal">SILENT RUNNING</span> — open · the world got louder`,
      'u12 lb'
    );
    glass(x, BY, w, BH, inner.replace(/class="t u12 lb"/g, 'class="t u12 lb" data-role="label"'));
  }
  {
    const x = 698;
    const w = 282;
    let inner =
      title(16, 10, 'FLEET') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:12px;letter-spacing:.08em"><span class="mono">2</span> SELECTED</span>`;
    // Two hull chips, each its own control.
    [
      [0.96, INK.friendly],
      [0.38, INK.sigHigh],
    ].forEach(([p, ink], k) => {
      const cx = 12 + k * 132;
      inner +=
        `<i class="ctl pill" data-ctl="hull-${k + 1}" style="left:${cx}px;top:30px;width:126px;height:44px"></i>` +
        `<span class="t lb" style="left:${cx + 12}px;top:39px">${ico(IC.sub, 16)}</span>` +
        T(cx + 34, 38, 'CORV', 'u13 b ink', 'letter-spacing:.06em') +
        `<span class="t s-badge" data-role="signal" style="left:${cx + 94}px;top:38px">S</span>` +
        `<i class="bar" style="left:${cx + 34}px;top:59px;width:84px"><b style="width:${p * 100}%;background:${ink}"></b></i>`;
    });
    // Control groups: five keys.
    [
      ['1', '×2'],
      ['2', '×1'],
      ['3', '–'],
      ['4', '–'],
      ['5', '–'],
    ].forEach(([n, c], k) => {
      const cx = 12 + k * 52;
      const has = c !== '–';
      inner +=
        `<i class="ctl pill${has ? '' : ' empty'}" data-ctl="group-${n}" style="left:${cx}px;top:79px;width:46px;height:44px"></i>` +
        T(cx + 10, 91, n, `m18 ${has ? 'ink' : 'lb'}`) +
        `<span class="t m12 lb" data-role="label" style="left:${cx + 25}px;top:96px">${c}</span>`;
    });
    inner +=
      `<i class="ctl pill ask" data-ctl="idle" style="left:12px;top:128px;width:${w - 24}px;height:44px"></i>` +
      T(22, 143, `IDLE — <span class="mono">1</span> WAITING · TAP OR <span class="key2">I</span> TO GO`, 'u12 b ak sg', 'letter-spacing:.01em');
    glass(x, BY, w, BH, inner.replace(/class="t m18 lb"/g, 'class="t m18 lb" data-role="label"').replace(/class="t u12 b ak sg"/, 'class="t u12 b ak sg" data-role="signal"'));
  }

  // The command keys: no backing card. Tabs as one segmented capsule, the rule in the
  // navy's accent, ten keys of glass.
  const CX = 992;
  const CW = 912;
  {
    const tabs = ['BUILD', 'FOUNDRY', 'SLIPWAY', 'SQUAD'];
    const tw = 110;
    let inner = '';
    tabs.forEach((t, i) => {
      const on = t === 'SQUAD';
      inner +=
        `<i class="ctl${on ? ' tab-on' : ''}" data-ctl="tab-${t.toLowerCase()}" style="left:${6 + i * tw}px;top:3px;width:${tw - 4}px;height:44px"></i>` +
        `<span class="t ti ${on ? 'ink' : 'lb'}" ${on ? '' : 'data-role="label"'} style="left:${6 + i * tw + (tw - 4) / 2}px;top:17px;transform:translateX(-50%);font-size:${(14 * N.titleScale).toFixed(1)}px">${t}</span>`;
    });
    glass(CX, BY, 4 * tw + 8, 50, inner, { round: true });
  }
  panels.push(rule(CX + 4, BY + 56, CW - 8));
  {
    const keys = [
      ['SILENT', 'SPC', 'ON — open', IC.silent, 'on'],
      ['DRIVE OFF', 'Q', 'cut the drive', IC.drive],
      ['PING', 'P', `<span class="mono" data-role="signal" style="color:${INK.asks}">2,400 m</span> cost`, IC.ping],
      ['ENGAGE', 'W', 'fight en route', IC.engage, 'engage'],
      ['STOP', 'X', 'drop the plan', IC.stop],
      ['HOLD', 'H', 'fire, go nowhere', IC.hold],
      ['DECOY', 'N', `<span class="mono" style="color:${INK.nodule}">25</span>`, IC.decoy],
      ['MINE <span class="mono">40</span>', 'M', 'disabled — silent running', IC.mine, 'off'],
      ['CHARGE <span class="mono">60</span>', 'C', 'disabled — silent running', IC.charge, 'off'],
      ['deselect', '', '', IC.x, 'x'],
    ];
    const kw = (CW - 4 * 10) / 5;
    const kh = 52;
    keys.forEach(([k, hot, sub, icon, mode], i) => {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = CX + col * (kw + 10);
      const y = BY + 64 + row * (kh + 8);
      const on = mode === 'on';
      const off = mode === 'off';
      const ink = on ? 'tl sg' : off ? 'of' : 'ink';
      const role = on ? 'data-role="signal"' : off ? 'data-role="off"' : '';
      let inner = '';
      if (mode === 'x') {
        inner =
          `<span class="t ink" style="left:${kw / 2 - 44}px;top:18px">${ico(icon, 16)}</span>` +
          T(kw / 2 - 20, 18, k, 'u15 ink');
      } else {
        inner =
          `<span class="t ${ink}" style="left:14px;top:10px">${ico(icon, 16)}</span>` +
          `<span class="t u15 b ${ink}" ${role} style="left:38px;top:10px;letter-spacing:.04em">${k}</span>` +
          (hot ? `<span class="t key${off ? ' key-off' : ''}" ${off ? 'data-role="off"' : 'data-role="label"'} style="right:12px;top:8px">${hot}</span>` : '') +
          `<span class="t u12 ${on ? 'tl sg' : off ? 'of' : 'lb'}" ${on ? 'data-role="signal"' : off ? 'data-role="off"' : 'data-role="label"'} style="left:14px;top:32px">${sub}</span>`;
        if (mode === 'engage') {
          const knights = name === 'Knights';
          // The price is a cost in loudness, not in nodules (§9), so it is plain key
          // text, as the live client draws it: never the nodule amber.
          inner += `<span class="t u12 b ink" style="right:${knights ? 10 : 12}px;top:32px"><span class="mono">${knights ? '+10' : '+25'}</span> SIG${knights ? glyph(7) : ''}</span>`;
        }
      }
      glass(x, y, kw, kh, inner, {
        ctl: `key-${k.replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/\s+/g, '-')}`,
        radius: N.radius.map((v) => Math.min(v, 18)),
        lit: on ? INK.tells : undefined,
        litA: 0.18,
        dark: off ? 0.5 : 0.36,
        tintA: off ? N.tintA * 0.5 : N.tintA,
        noBolts: true,
        noStaff: true,
      });
    });
  }

  // The fleet's census, on a small glass of its own beside the tabs: on bare water its
  // contrast would hold for this plate only.
  glass(
    CX + 4 * 110 + 20,
    BY + 8,
    288,
    34,
    `<span class="t u12 lb" data-role="label" style="left:16px;top:11px"><span class="mono">2</span> CORVETTE · <span class="mono">1</span> HARVESTER · <span class="mono">2</span> STRUCTURES</span>`,
    { round: true, band: 6 }
  );

  // The hint: transient, in asks, close to the keys, on its own small glass.
  const hint =
    `<div data-transient>` +
    (() => {
      const before = panels.length;
      const sh = shadows.length;
      glass(
        CX,
        BY - 58,
        452,
        44,
        `<span class="t u14 ak sg" data-role="signal" style="left:20px;top:14px">Break silence to fire? <b class="mono">+40 SIG</b> on the hull that shoots</span>`,
        { round: true, rimInk: [255, 160, 230], lit: INK.asks, litA: 0.1 }
      );
      const out = shadows.splice(sh).join('') + panels.splice(before).join('');
      return out;
    })() +
    `</div>`;

  const fontsHref = `https://fonts.googleapis.com/css2?${N.fonts}&${BODY_FONTS}&display=swap`.replace(/&/g, '&amp;');

  // A percent sign anywhere on the HUD, readouts included, is set in the body face in all
  // four: Kode Mono's reads as "/." at 12 to 14 px, on the very numbers a doctrine is
  // stated in.
  const pct = (html) => html.replace(/%(?=[ <])/g, '<span class="pct">%</span>');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(N.title)}</title>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="${fontsHref}">
<style>
body{margin:0;background:#06101a}
.frame{font-family:${BODY},system-ui,sans-serif;color:${INK.text};-webkit-font-smoothing:antialiased}
.frame *{box-sizing:border-box}
.world{display:block}
.sh{position:absolute;overflow:visible;pointer-events:none}
.g{position:absolute}
.gb{position:absolute;inset:0}
.gr{position:absolute;left:0;top:0;overflow:visible}
.abs{position:absolute;overflow:visible}
.t{position:absolute;white-space:nowrap;line-height:1}
.ti{font-family:${N.titleFace};letter-spacing:${N.titleSpacing};font-weight:${N.titleWeight}}
.u12{font-size:12px}.u13{font-size:13px}.u14{font-size:14px}.u15{font-size:15px}.u20{font-size:20px}
.m12,.m14,.m18,.m20,.big,.mono,.key,.key2{font-family:${N.mono};font-variant-numeric:tabular-nums}
.m12{font-size:12.5px}.m14{font-size:14px}.m18{font-size:18px}.m20{font-size:21px}
.ib{display:inline-block}
.big{font-size:64px;font-weight:${N.bigWeight};letter-spacing:-.02em}
.b{font-weight:600}
.ink{color:${INK.text}}.tt{color:#DCE6EC}.lb{color:${INK.label}}.of{color:${INK.off}}
.am{color:${INK.sigMid}}.rd{color:${INK.threat}}.tl{color:${INK.tells}}.ak{color:${INK.asks}}
.sg{text-shadow:0 0 10px currentColor}
.water{text-shadow:0 1px 2px rgba(0,0,0,.9)}
.ctl{position:absolute;display:block}
.hair{position:absolute;display:block;height:0;border-top:1px solid ${rgba(N.rim, 0.16)}}
.rule{position:absolute;display:block;height:0}
.sep{position:absolute;display:block;width:0;border-left:1px solid ${rgba(N.rim, 0.18)}}
.key,.key2{display:inline-block;font-size:12px;font-weight:600;padding:3px 6px 2px;border-radius:5px;color:${INK.label};background:rgba(255,255,255,.07);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 rgba(0,0,0,.4)}
.key2{padding:1px 5px;color:${INK.asks}}
.key-off{color:${INK.off};background:rgba(255,255,255,.04)}
.chip{font-size:12px;font-weight:600;letter-spacing:.05em;padding:4px 8px 3px;border-radius:999px;color:#F7FAFC;background:rgba(255,255,255,.045);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.2)},inset 0 1px 0 rgba(255,255,255,.14)}
.s-badge{font-family:${N.mono};font-size:12px;font-weight:600;color:${INK.tells};padding:3px 6px 2px;border-radius:5px;background:rgba(64,224,255,.10)}
.bar{position:absolute;display:block;height:6px;border-radius:3px;background:rgba(0,0,0,.45);box-shadow:inset 0 1px 1px rgba(0,0,0,.5)}
.bar b{display:block;height:100%;border-radius:3px;box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.well{border-radius:${Math.min(N.radius[0], 14)}px;background:rgba(255,255,255,.035);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.1)},inset 0 1px 0 rgba(255,255,255,.06)}
.pill{border-radius:${Math.min(N.radius[0], 14)}px;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.025));box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.16)},inset 0 1px 0 rgba(255,255,255,.2),0 2px 6px rgba(0,0,0,.35)}
.pill.empty{background:rgba(255,255,255,.02);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.09)}}
.pill.ask{background:rgba(255,79,216,.07);box-shadow:inset 0 0 0 1px rgba(255,79,216,.45),inset 0 1px 0 rgba(255,255,255,.14)}
.tab-on{border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.06));box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(0,0,0,.35),0 3px 10px rgba(0,0,0,.45)}
.ic{display:block}
.pct{font-family:${BODY},sans-serif}
</style>
</helmet>
<div class="frame" style="width:1920px;height:1080px;position:relative;overflow:hidden">
<img class="world" src="../../hud-materials/world/world.png" alt="" style="position:absolute;inset:0;width:1920px;height:1080px">
<svg width="0" height="0" style="position:absolute">
<defs>
<filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="tight" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="1"/></filter>
<filter id="halo" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="4"/></filter>
<radialGradient id="bolt" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#F3D9A4"/><stop offset=".55" stop-color="#9C7440"/><stop offset="1" stop-color="#3A2A16"/></radialGradient>
<radialGradient id="pin" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#9DB3D6"/><stop offset="1" stop-color="#2A3A5A"/></radialGradient>
${filters.join('\n')}
</defs>
</svg>
${shadows.join('\n')}
${pct(panels.join('\n'))}
${pct(hint)}
</div>
</x-dc>
<script>
// The lens maps: one per glass, cut from the glass's own outline. Inside the bezel the
// water is pulled in from the rim, hardest at the edge, so the water behind bends.
for (const el of document.querySelectorAll('[data-glass]')) {
  const w = +el.dataset.w, h = +el.dataset.h, bezel = +el.dataset.bezel;
  const [rtl, rtr, rbr, rbl] = el.dataset.r.split(',').map(Number);
  const [ctl, ctr, cbr, cbl] = el.dataset.ch.split(',').map(Number);
  const sd = (x, y) => {
    const r = y < h / 2 ? (x < w / 2 ? rtl : rtr) : (x < w / 2 ? rbl : rbr);
    const px = Math.abs(x - w / 2) - (w / 2 - r), py = Math.abs(y - h / 2) - (h / 2 - r);
    let d = Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0) - r;
    if (ctl) d = Math.max(d, (ctl - x - y) / Math.SQRT2);
    if (ctr) d = Math.max(d, (ctr - (w - x) - y) / Math.SQRT2);
    if (cbr) d = Math.max(d, (cbr - (w - x) - (h - y)) / Math.SQRT2);
    if (cbl) d = Math.max(d, (cbl - x - (h - y)) / Math.SQRT2);
    return d;
  };
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + 0.5, Y = y + 0.5;
    const d = sd(X, Y);
    let vx = 0, vy = 0;
    if (d < 0 && -d < bezel) {
      const nx = sd(X + 1, Y) - sd(X - 1, Y), ny = sd(X, Y + 1) - sd(X, Y - 1);
      const n = Math.hypot(nx, ny) || 1;
      const t = 1 - -d / bezel;
      const m = t * t * (3 - 2 * t);
      vx = (nx / n) * m; vy = (ny / n) * m;
    }
    const i = (y * w + x) * 4;
    img.data[i] = 128 + vx * 127; img.data[i + 1] = 128 + vy * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  document.getElementById(el.dataset.glass + '-m').setAttribute('href', c.toDataURL());
}
</script>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1920,"height":1080}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`;
}

for (const [name, N] of Object.entries(NAVIES)) {
  const out = resolve(here, 'artboards', `${name}.dc.html`);
  writeFileSync(out, page(name, N));
  console.log(`wrote ${out}`);
}
