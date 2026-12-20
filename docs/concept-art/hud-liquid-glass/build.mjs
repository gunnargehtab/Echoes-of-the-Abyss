// Writes the four liquid-glass artboards from one layout and one table of navies.
//   node build.mjs            (writes artboards/<Navy>.dc.html for all four)
//
// One HUD, four tints, in the Console's seats (ui-ux.md §2). Everything a player reads
// sits where it sits in every navy; a navy changes the glass (tint, corner, rim, how hard
// it bends and magnifies the water behind it), its title and data faces and its doctrine
// mark, and two navies engrave an unlit legend beside the instrument their doctrine bends.
// Each glass is a lens in two layers. The first takes the world plate through a
// displacement map cut from the pane's own outline: across the pane it magnifies about
// the centre, and in the rim it pulls the water in from beyond the edge, hardest at the
// edge, with almost no blur. The second, the field inside the rim where type sits, is
// barely frosted and veiled just enough for type to hold its floor. The map is computed in
// the page at load from the same radii and chamfers that cut both clip paths and draw the
// rim, so they never disagree.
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
    band: 12,
    bend: 210,
    blur: 1.2,
    mag: 1.16,
    dark: 0.18,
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
    band: 13,
    bend: 300,
    blur: 1.5,
    mag: 1.22,
    dark: 0.18,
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
    band: 11,
    bend: 180,
    blur: 1,
    mag: 1.14,
    dark: 0.18,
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
    band: 10,
    bend: 160,
    blur: 0.6,
    mag: 1.12,
    dark: 0.18,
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
    const dark = opts.dark ?? N.dark;
    const mag = opts.mag ?? N.mag;
    const rim = opts.rimInk ?? N.rim;
    const rimA = opts.rimA ?? 1;

    // Two shadows, both below the glass and never above it: a contact line and a soft
    // drop. Their offset is larger than their blur's reach upward, so a bottom-row
    // panel's shadow stays out of the centre box. Each is cut away under its own glass:
    // the glass sees what lies behind it, and a shadow left there dimmed the water under
    // every pane to about a third before the lens could bend it.
    shadows.push(
      `<svg class="sh" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}">` +
        `<defs><mask id="${id}-sm" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}">` +
        // A pane whose edge is the centre box's edge keeps its shadow on its own side.
        `<rect x="-40" y="-40" width="${w + (opts.clearRight ? 40 : 80)}" height="${h + 80}" fill="#fff"/><path d="${d}" fill="#000"/></mask></defs>` +
        `<g mask="url(#${id}-sm)">` +
        (opts.drop === false
          ? ''
          : `<path d="${outline(w, h, rr, ch, 6)}" transform="translate(0,8)" fill="#000" opacity=".34" filter="url(#soft)"/>`) +
        `<path d="${d}" transform="translate(0,1.5)" fill="#000" opacity=".45" filter="url(#tight)"/></g></svg>`
    );

    // The lens: R and G of the map steer the backdrop, a little more for blue than for
    // red, so a bright thing seen through the rim fringes the way a real lens does.
    filters.push(
      `<filter id="${id}-f" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
        `<feImage id="${id}-m" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${bend}" xChannelSelector="R" yChannelSelector="G" result="dr"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(bend * 1.03).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="dg"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(bend * 1.06).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="db"/>` +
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
        `<div class="gb" data-glass="${id}" data-w="${w}" data-h="${h}" data-r="${rr.join(',')}" data-ch="${ch.join(',')}" data-bezel="${bezel}" data-bend="${bend}" data-mag="${mag}" ` +
        `style="clip-path:path('${d}');backdrop-filter:url(#${id}-f) blur(.6px) saturate(1.7) brightness(1.08);` +
        `background:${rgba(tint, tintA * 0.7)}"></div>` +
        // The field: barely frosted, dimmed and veiled so type holds its floor. Its
        // backdrop is the lens layer's output, so the pane's magnification shows through.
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

  // ---- the seats: the Console's own (ui-ux.md §2), each rectangle a glass ----
  // The rim scales with the pane: the five console blocks and the two logs take the
  // navy's full rim, and the strip, the orders, the ribbon and the capsules three
  // quarters of it, since a short pane with a full rim has no field left for its type.
  const M = 8;
  const small = Math.round(N.band * 0.75);
  const TOP = 72; // under the strip
  const CY = 884; // the console's top
  const CH = 188;
  const TABY = 834; // the tabs and the menu, one row above the console
  const LOGX = W - M - 340;

  // =================================================================================
  // THE STRIP: SIG, the stockpiles, the alert, the map, the clock, the contact count
  // =================================================================================
  {
    const x = M;
    const y = 6;
    const w = W - 2 * M;
    const h = 60;
    const tx = 178; // the SIG tube, §3's 240 px
    const tw = 240;
    const ty = 18;
    const th = 12;
    const at = (v) => tx + (tw * v) / 100;
    const fill = at(42) - tx;
    const ticks = [];
    for (let v = 0; v <= 100; v += 5) {
      const major = v % 10 === 0;
      ticks.push(
        `<line x1="${at(v)}" x2="${at(v)}" y1="${ty - (major ? 6 : 3)}" y2="${ty - 1}" stroke="${rgba([200, 214, 224], major ? 0.55 : 0.3)}" stroke-width="1"/>`
      );
    }
    const klaxon =
      name === 'Consortium'
        ? // The Klaxon's line, engraved and unlit: a legend of where the bend starts. The
          // mark itself stands beside the selection's SIG only while it reads over 60.
          `<line x1="${at(60)}" x2="${at(60)}" y1="${ty - 6}" y2="${ty + th + 3}" stroke="${rgba(N.rim, 0.6)}" stroke-width="1" stroke-dasharray="2 2"/>`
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
      `<rect x="${tx + fill - 12}" y="${ty}" width="12" height="${th}" fill="url(#menisc)" opacity=".55"/>` +
      `<path d="M${tx + fill},${ty} q-3,${th / 2} 0,${th}" stroke="rgba(255,250,230,.9)" stroke-width="1.4" fill="none"/>` +
      `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="url(#tubeglass)"/>` +
      `<rect x="${tx + 8}" y="${ty + 2}" width="${tw - 16}" height="2.5" rx="1.2" fill="rgba(255,255,255,.22)"/>` +
      // The two stops, cut through the glass full height.
      `<rect x="${at(30) - 1}" y="${ty}" width="2" height="${th}" fill="rgba(0,0,0,.65)"/>` +
      `<rect x="${at(65) - 1}" y="${ty}" width="2" height="${th}" fill="rgba(0,0,0,.65)"/>` +
      `</g>` +
      `<rect x="${tx + 0.5}" y="${ty + 0.5}" width="${tw - 1}" height="${th - 1}" rx="${th / 2}" fill="none" stroke="${rgba(N.rim, 0.45)}" stroke-width="1"/>` +
      [30, 65]
        .map(
          (v) =>
            `<path d="M${at(v) - 4},${ty - 8} L${at(v) + 4},${ty - 8} L${at(v)},${ty - 2} Z" fill="${rgba(N.rim, 0.75)}"/>`
        )
        .join('') +
      // The band legend under the tube: unlit enamel, the two bands the liquid is not in.
      `<rect x="${tx}" y="${ty + th + 3}" width="${at(30) - tx - 3}" height="2.5" rx="1.2" fill="${INK.sigLow}" opacity=".35"/>` +
      `<rect x="${at(65) + 3}" y="${ty + th + 3}" width="${tx + tw - at(65) - 3}" height="2.5" rx="1.2" fill="${INK.sigHigh}" opacity=".35"/>` +
      klaxon +
      `</svg>`;
    let inner =
      svg +
      title(20, 23, 'SIG', 15) +
      // Inline blocks, so each box is its line and not the face's taller content area;
      // measure.mjs reads the ground in that box.
      `<span class="t" style="left:58px;top:15px"><span class="sig am sg ib" style="text-shadow:0 0 14px rgba(242,178,51,.35)">042</span><span class="m14 lb ib" data-role="label" style="margin-left:8px">/ 100</span></span>` +
      T(tx - 3, ty + th + 7, '0', 'm12 lb') +
      T(at(30) - 7, ty + th + 7, '30', 'm12 lb') +
      T(at(65) - 7, ty + th + 7, '65', 'm12 lb') +
      T(tx + tw - 22, ty + th + 7, '100', 'm12 lb') +
      T(438, 15, '<span class="mono">3</span> UNITS · <span class="mono">0</span> LOUD · DRIVE HUM', 'u12 lb', 'letter-spacing:.06em') +
      (name === 'Consortium'
        ? T(438, 33, '<span style="letter-spacing:.06em">KLAXON</span> · over <span class="mono">60</span>: <span class="mono">+12%</span> damage', 'u12 lb')
        : '');
    // The stockpiles, then DRAW while draw is made or asked for (§2): five readouts,
    // each a control.
    const cells = [
      ['NODULES', '600', IC.nodule, INK.nodule],
      ['CRYSTAL', '0', IC.crystal, INK.crystal],
      ['BIOMASS', '—', IC.biomass, INK.label],
      ['BERTHS', '6/24', IC.berths, INK.label],
      ['DRAW', '6/4', IC.draw, INK.label],
    ];
    const cx0 = 664;
    const cw = 124;
    inner += `<i class="sep" style="left:${cx0 - 12}px;top:16px;height:28px"></i>`;
    cells.forEach(([k, v, icon, ink], i) => {
      const cx = cx0 + i * cw;
      inner +=
        `<i class="ctl" data-ctl="strip-${k.toLowerCase()}" style="left:${cx}px;top:8px;width:${cw - 8}px;height:44px"></i>` +
        `<span class="t" style="left:${cx + 6}px;top:22px;color:${ink}">${ico(icon, 17)}</span>` +
        T(cx + 32, 14, k, 'u12 lb', 'letter-spacing:.08em') +
        T(cx + 32, 30, v, 'm18 ink');
      // DRAW's segmented bar, as the client draws it beside the rate: four segments asked
      // for, all four covered, so all four in the friendly ink.
      if (k === 'DRAW') {
        inner += [0, 1, 2, 3]
          .map(
            (j) =>
              `<i class="abs" style="left:${cx + 74 + j * 10}px;top:37px;width:8px;height:6px;border-radius:1.5px;background:${INK.friendly}"></i>`
          )
          .join('');
      }
      if (i) inner += `<i class="sep" style="left:${cx - 6}px;top:16px;height:28px"></i>`;
    });
    // The alert: threat ink owns it, so its well is lit.
    const ax = 1300;
    inner +=
      `<i class="ctl alert" data-ctl="alert-tracked" style="left:${ax}px;top:8px;width:150px;height:44px"></i>` +
      `<span class="t" style="left:${ax + 16}px;top:22px;color:${INK.threat}">${ico(IC.eye, 17)}</span>` +
      `<span class="t u15 b rd sg" data-role="signal" style="left:${ax + 42}px;top:23px">TRACKED <span class="mono">×1</span></span>`;
    // The map and the clock, then the contact count.
    const mx = 1484;
    inner +=
      `<i class="sep" style="left:${mx - 14}px;top:16px;height:28px"></i>` +
      `<span class="t lb" style="left:${mx}px;top:22px">${ico(IC.clock, 16)}</span>` +
      T(mx + 26, 14, esc('THE VENTFRONT DIVIDE'), 'ti lb', `font-size:${(13 * N.titleScale).toFixed(1)}px`) +
      T(mx + 26, 32, 'T+06:24', 'm18 ink') +
      `<i class="sep" style="left:${w - 132}px;top:16px;height:28px"></i>` +
      `<span class="t u12 lb" style="right:22px;top:14px;letter-spacing:.08em">CONTACTS</span>` +
      `<span class="t m18 ink" style="right:22px;top:32px">4</span>`;
    glass(x, y, w, h, inner.replace(/class="t (m12|u12|m14) lb"/g, 'class="t $1 lb" data-role="label"').replace(/class="t ti lb"/g, 'class="t ti lb" data-role="label"'), {
      band: small,
    });
  }

  // =================================================================================
  // LEFT EDGE: the depth ribbon, its readout at its foot
  // =================================================================================
  {
    const x = M;
    const y = TOP;
    const w = 30;
    const h = 692;
    const c0 = 14;
    const ch = h - 2 * c0; // 0 to 3,000 m
    const at = (m) => c0 + (ch * m) / 3000;
    const cx = w / 2;
    const cw = 12;
    const bands = [
      [0, 150, 'rgba(255,59,48,.10)'],
      [150, 400, 'rgba(70,150,170,.42)'],
      [400, 1800, 'rgba(40,96,140,.46)'],
      [1800, 3000, 'rgba(22,44,86,.6)'],
    ];
    let col =
      `<defs><pattern id="lidh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.8" height="5" fill="${INK.threat}" opacity=".85"/></pattern>` +
      `<pattern id="ducth" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.4" height="4" fill="${INK.tells}" opacity=".9"/></pattern>` +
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
    col += `</g>`;
    for (const m of [150, 400, 1800]) {
      col += `<line x1="${cx - cw / 2 - 4}" x2="${cx + cw / 2 + 4}" y1="${at(m)}" y2="${at(m)}" stroke="${rgba(N.rim, 0.65)}" stroke-width="1"/>`;
    }
    // The thermocline at 1,200 m.
    col += `<line x1="${cx - cw / 2 - 2}" x2="${cx + cw / 2 + 2}" y1="${at(1200)}" y2="${at(1200)}" stroke="${INK.tells}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    // The ordered 1,200 m as a dashed ghost, then the selection's bead at 1,140 m.
    col += `<circle cx="${cx}" cy="${at(1200)}" r="8" fill="none" stroke="${INK.friendly}" stroke-width="1.3" stroke-dasharray="3 2.4" opacity=".9"/>`;
    col += `<circle cx="${cx}" cy="${at(1140)}" r="8.5" fill="rgba(6,20,24,.7)" stroke="${INK.friendly}" stroke-width="2" filter="url(#halo)"/>`;
    col += `<circle cx="${cx}" cy="${at(1140)}" r="8.5" fill="rgba(6,20,24,.55)" stroke="${INK.friendly}" stroke-width="2"/>`;
    col += `<circle cx="${cx}" cy="${at(1140)}" r="3.5" fill="${INK.friendly}"/>`;
    // The Directorate's bend, engraved and unlit: the 400 m line run out of the ribbon
    // to the orders panel's edge. Its two lines of cost stand beside the readout below,
    // and its mark beside the selection's depth only while that is above 400 m.
    if (name === 'Directorate') {
      col += `<line x1="${cx + cw / 2}" x2="${84}" y1="${at(400)}" y2="${at(400)}" stroke="${rgba(N.rim, 0.55)}" stroke-width="1" stroke-dasharray="2 2"/>`;
    }
    const inner = `<svg class="abs" style="left:0;top:0;overflow:visible" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${col}</svg>`;
    glass(x, y, w, h, inner, { round: true, band: small, noBolts: true, noStaff: true });

    // The band labels on the water beside the ribbon, clear of the orders panel: in the
    // body face, since the widest title face runs SHELF into the panel at 12 px.
    const L = [];
    const band = (m, s, extra = '') =>
      L.push(
        `<span class="t u12 b lb water" data-role="label" style="left:${x + w + 6}px;top:${y + at(m) - 7}px;letter-spacing:.08em;${extra}">${s}</span>`
      );
    band(75, 'LID', `color:${INK.threat}`);
    band(275, 'SHELF');
    band(800, 'MID');
    band(2400, 'ABYSS');
    L.push(
      `<span class="t u12 b water" data-role="signal" style="left:${x + w + 6}px;top:${y + at(1200) - 22}px;color:${INK.tells};letter-spacing:.08em">DUCT</span>` +
        `<span class="t m12 water" data-role="signal" style="left:${x + w + 6}px;top:${y + at(1200) + 6}px;color:${INK.friendly}">→ 1,200 m</span>`
    );
    panels.push(L.join(''));

    // The readout at the ribbon's foot: the selection's depth, keyed by its bead.
    glass(
      x,
      y + h + 8,
      144,
      44,
      `<svg class="abs" style="left:14px;top:15px" width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.5" fill="rgba(6,20,24,.6)" stroke="${INK.friendly}" stroke-width="1.6"/><circle cx="7" cy="7" r="2.2" fill="${INK.friendly}"/></svg>` +
        T(36, 12, '1,140 m', 'm20 ink'),
      { round: true, band: small, rimInk: [140, 240, 225] }
    );
    if (name === 'Directorate') {
      panels.push(
        `<svg class="abs" style="left:${x + 154}px;top:${y + h + 30}px" width="18" height="2"><line x1="0" x2="18" y1="1" y2="1" stroke="${rgba(N.rim, 0.7)}" stroke-dasharray="2 2"/></svg>` +
          `<span class="t u12 lb water" data-role="label" style="left:${x + 178}px;top:${y + h + 16}px">above <span class="mono">400 m</span>: <span class="mono">−20%</span> speed</span>` +
          `<span class="t u12 lb water" data-role="label" style="left:${x + 178}px;top:${y + h + 32}px">hull bleeds to <span class="mono">85%</span></span>`
      );
    }
  }

  // =================================================================================
  // TOP LEFT: the orders. TOP RIGHT: the contact log. LOW RIGHT: the mission log.
  // =================================================================================
  {
    // The orders as the Sorrowgate's panel holds them at T+06:24: two rows, each the
    // court's reading over its plain gloss, word for word from the mission's literal; the
    // station's countdown to the arch's fall at T+10:40; and the withheld list folded to
    // its count. The tender rows are not revealed until T+11:20. The panel is 288 px wide,
    // not §2's other 340, so its edge stops at x 384 and it stays out of the centre box
    // whatever it holds: the owner's call of 20 Dec (#2182). Its lines wrap to that width.
    const x = 96;
    const w = 288;
    const b = small;
    const p = b + 4;
    const rows = [
      [
        'OPEN',
        IC.pend,
        INK.label,
        'The flight holds at the arch.',
        'Hold under the arch until it falls, then go to the two Harvester hulls: the tenders.',
        1,
        2,
        '04:16',
      ],
      [
        'KEPT',
        IC.live,
        INK.tells,
        'The flight stays under twenty.',
        'Keep every escort under SIG 20 — the reading in the orders panel’s header. Diving goes over.',
        2,
        3,
      ],
    ];
    let inner =
      title(16, p, 'ORDERS') +
      // 006 is SIG's band ink, an information ink, so it owes 3:1 and its words 4.5:1.
      `<span class="t u12 lb" data-role="label" style="right:16px;top:${p + 2}px">flight SIG <span class="mono" data-role="signal" style="color:${INK.sigLow}">006</span> <span class="mono">/ 020</span></span>` +
      `<i class="hair" style="left:16px;right:16px;top:${p + 20}px"></i>`;
    let yy = p + 27;
    // Each row's line counts are what its words wrap to at 234 px (glossh.mjs checks them).
    rows.forEach(([word, icon, ink, reading, gloss, readLines, lines, clock]) => {
      inner +=
        `<span class="t" style="left:16px;top:${yy}px;color:${ink}">${ico(icon, 14)}</span>` +
        `<span class="t u12 b" data-role="${ink === INK.label ? 'label' : 'signal'}" style="left:38px;top:${yy + 1}px;color:${ink};letter-spacing:.08em">${word}</span>` +
        (clock
          ? `<span class="t m12 tl" data-role="signal" style="left:86px;top:${yy + 1}px">${clock}</span>`
          : '') +
        // Neither row is a keystone or terminal, so the result does not count it and it
        // carries OPTIONAL at its reading's foot (§10.5), as the client's weight word.
        `<span class="t u13 ink reading" style="left:38px;top:${yy + 16}px;width:${w - 38 - 16}px">${esc(reading)} <span class="u12 lb" data-role="label" style="letter-spacing:.08em">OPTIONAL</span></span>` +
        `<span class="t lb gloss" data-role="label" style="left:38px;top:${yy + 17 + readLines * 16}px;width:${w - 38 - 16}px">${esc(gloss)}</span>`;
      yy += 17 + readLines * 16 + lines * 15 + 9;
    });
    // The withheld list, folded by the player to its count: a control, so 44 px.
    inner +=
      `<i class="hair" style="left:16px;right:16px;top:${yy - 3}px"></i>` +
      `<i class="ctl" data-ctl="fold-withheld" style="left:12px;top:${yy}px;width:${w - 24}px;height:44px"></i>` +
      `<span class="t u12 lb" data-role="label" style="left:38px;top:${yy + 14}px"><span class="mono">7</span> actions withheld <span class="chev">▸</span></span>`;
    const h = yy + 44 + b;
    // What the panel holds sets its height (ui-ux.md §2). It casts its contact line and no
    // drop, as it did when its foot reached into the centre box.
    glass(x, TOP, w, h, inner.replace(/class="t u13 lb"/g, 'class="t u13 lb" data-role="label"'), {
      band: b,
      drop: false,
      clearRight: true,
    });
  }
  {
    const b = N.band;
    const p = b + 4;
    const rows = [
      ['T+06:12', 'TIER 1', INK.t1, 'contact', 'bearing unknown', true],
      ['T+06:09', 'TIER 3', INK.t3, '~3 Hadron Knights', '118° ~2,100 m'],
      ['T+06:07', '---', INK.label, 'you were pinged', '070°'],
      ['T+05:58', 'TIER 4', INK.t4, 'Chorister', '302° 1,180 m'],
      ['T+05:51', 'MARK', INK.label, 'industrial hum', 'decaying', true],
      ['T+05:44', '---', INK.label, 'Harvester idle', 'mined out', true],
      ['T+05:30', 'TIER 2', INK.t2, 'contact', '245° ~1,400 m'],
    ];
    const top = p + 28;
    const pitch = 25;
    const h = top + rows.length * pitch + b;
    let inner =
      title(16, p, 'CONTACT LOG') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:${p + 2}px;letter-spacing:.08em"><span class="mono">4</span> HEARD <span class="chev">▾</span></span>` +
      // The fold: a real button in the title strip (§2, "A panel may fold").
      `<i class="ctl" data-ctl="fold-contact-log" style="right:${b}px;top:${b - 4}px;width:96px;height:44px"></i>` +
      `<i class="hair" style="left:16px;right:16px;top:${top - 7}px"></i>`;
    rows.forEach(([t, tier, tink, nm, right, soft], i) => {
      const yy = top + i * pitch + 2;
      inner +=
        T(14, yy + 1, t, 'm12 lb', 'font-size:12px') +
        `<span class="t u12 b" data-role="${tink === INK.label ? 'label' : 'signal'}" style="left:72px;top:${yy + 1}px;color:${tink};letter-spacing:.02em">${tier}</span>` +
        T(116, yy, esc(nm), 'u13 ink', 'font-size:12.5px') +
        `<span class="t ${/[0-9]/.test(right) ? 'm12' : 'u12'} lb" data-role="label" style="right:14px;top:${yy + 1}px;text-align:right;font-size:12px${soft ? ';font-style:italic' : ''}">${right}</span>`;
    });
    // Tier 1's ink is the dimmest of the four tiers, and this pane stands over the light
    // shaft the plate draws at about x 1430-1720: its veil is deeper and its tint thinner
    // than the rest, since a tint lifts the ground it lies on.
    glass(LOGX, TOP, 340, h, inner.replace(/class="t m12 lb"/g, 'class="t m12 lb" data-role="label"'), {
      dark: N.dark + 0.08,
      tintA: N.tintA * 0.6,
    });
  }
  {
    // The mission log stands low on the right, clear of the heard Tier 3 contact the
    // plate draws at about x 1595-1650 by y 600-674: no chrome covers a contact. It is
    // a text box, scrolled to its tail, so its newest line is the one on screen.
    const b = N.band;
    const p = b + 4;
    const y = 678;
    const h = TABY - 6 - y;
    const w = 340;
    const line =
      'I have not been invited and I have not been refused. I will hold the interval at the arch and take no part. If the court would rather I were elsewhere, the court has only to say so, and I am elsewhere within the tide.';
    const inner =
      title(16, p, 'IN THE WATER') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:${p + 2}px;letter-spacing:.08em"><span class="mono">5</span> LINES <span class="chev">▾</span></span>` +
      `<i class="ctl" data-ctl="fold-mission-log" style="right:${b}px;top:${b - 4}px;width:96px;height:44px"></i>` +
      `<i class="hair" style="left:16px;right:16px;top:${p + 21}px"></i>` +
      // The scroll thumb: older lines stand above, in the box, not under the fold.
      `<i class="thumb" style="right:${b - 2}px;top:${p + 30}px;height:${h - p - b - 36}px"><b style="top:62%;height:38%"></b></i>` +
      T(16, p + 27, 'T+06:20', 'm12 lb') +
      `<span class="t u12 b" style="left:78px;top:${p + 27}px;color:${INK.text};letter-spacing:.1em">VOICE REN KALLISO</span>` +
      `<span class="t ink prose" style="left:16px;top:${p + 44}px;width:${w - 40}px">${esc(line)}</span>`;
    glass(LOGX, y, w, h, inner.replace(/class="t m12 lb"/g, 'class="t m12 lb" data-role="label"'));
  }

  // =================================================================================
  // THE CONSOLE: tabs and menu above it; scope, selection, fleet, commands, production
  // =================================================================================
  {
    const tabs = ['BUILD', 'FOUNDRY', 'SLIPWAY', 'SQUAD'];
    const tw = 88;
    let inner = '';
    tabs.forEach((t, i) => {
      const on = t === 'SQUAD';
      inner +=
        `<i class="ctl${on ? ' tab-on' : ''}" data-ctl="tab-${t.toLowerCase()}" style="left:${4 + i * tw}px;top:0;width:${tw - 2}px;height:44px"></i>` +
        `<span class="t ti ${on ? 'ink' : 'lb'}" ${on ? '' : 'data-role="label"'} style="left:${4 + i * tw + (tw - 2) / 2}px;top:15px;transform:translateX(-50%);font-size:${(13 * N.titleScale).toFixed(1)}px">${t}</span>`;
    });
    glass(M, TABY, 4 * tw + 8, 44, inner, { round: true, band: small });
    glass(
      W - M - 140,
      TABY,
      140,
      44,
      `<span class="t ink" style="left:16px;top:14px">${ico(IC.menu, 16)}</span>` +
        T(38, 15, 'MENU', 'u14 b ink', 'letter-spacing:.06em') +
        `<span class="t key" data-role="label" style="right:14px;top:12px">ESC</span>` +
        `<i class="ctl" data-ctl="menu" style="left:0;top:0;width:140px;height:44px"></i>`,
      { round: true, band: small }
    );
  }

  // The scope: the console's first block, a round lens.
  {
    const R = CH / 2;
    const x = M;
    const y = CY;
    const c = R;
    const Ri = R - 14;
    const pxm = (Ri - 6) / 2800;
    const pol = (deg, m) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return [c + Math.cos(a) * m * pxm, c + Math.sin(a) * m * pxm];
    };
    let s =
      `<defs><radialGradient id="scopeg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(10,40,48,.55)"/><stop offset=".8" stop-color="rgba(4,14,20,.55)"/><stop offset="1" stop-color="rgba(0,0,0,.7)"/></radialGradient>` +
      `<radialGradient id="blob" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${INK.t2}" stop-opacity=".85"/><stop offset="1" stop-color="${INK.t2}" stop-opacity="0"/></radialGradient></defs>`;
    s += `<circle cx="${c}" cy="${c}" r="${Ri}" fill="url(#scopeg)"/>`;
    for (let bb = 0; bb < 360; bb += 10) {
      const major = bb % 30 === 0;
      const a = ((bb - 90) * Math.PI) / 180;
      const r0 = Ri - (major ? 7 : 4);
      s += `<line x1="${c + Math.cos(a) * r0}" y1="${c + Math.sin(a) * r0}" x2="${c + Math.cos(a) * Ri}" y2="${c + Math.sin(a) * Ri}" stroke="${rgba([200, 214, 224], major ? 0.6 : 0.3)}" stroke-width="1"/>`;
    }
    s += `<line x1="${c - Ri + 10}" x2="${c + Ri - 10}" y1="${c}" y2="${c}" stroke="rgba(200,214,224,.12)"/><line y1="${c - Ri + 10}" y2="${c + Ri - 10}" x1="${c}" x2="${c}" stroke="rgba(200,214,224,.12)"/>`;
    s += `<circle cx="${c}" cy="${c}" r="${900 * pxm}" fill="none" stroke="rgba(200,214,224,.35)" stroke-width="1"/>`;
    s += `<circle cx="${c}" cy="${c}" r="${2400 * pxm}" fill="none" stroke="${INK.asks}" stroke-width="1.3" stroke-dasharray="4 3"/>`;
    {
      const a0 = ((40 - 90) * Math.PI) / 180;
      const a1 = ((52 - 90) * Math.PI) / 180;
      const rr = Ri - 8;
      s += `<path d="M${c},${c} L${c + Math.cos(a0) * rr},${c + Math.sin(a0) * rr} A${rr},${rr} 0 0 1 ${c + Math.cos(a1) * rr},${c + Math.sin(a1) * rr} Z" fill="${INK.friendly}" opacity=".08"/>`;
      s += `<line x1="${c}" y1="${c}" x2="${c + Math.cos(a1) * rr}" y2="${c + Math.sin(a1) * rr}" stroke="${INK.friendly}" stroke-opacity=".42" stroke-width="1"/>`;
    }
    // The camera's view, then own hulls and structures in friendly teal.
    s += `<path d="M${c - 19},${c - 14} L${c + 19},${c - 14} L${c + 25},${c + 12} L${c - 25},${c + 12} Z" fill="rgba(238,244,247,.05)" stroke="rgba(238,244,247,.55)" stroke-width="1"/>`;
    for (const [dx, dy, r] of [
      [-3, -1, 2.4],
      [-8, 1, 2],
      [5, 4, 1.7],
      [9, 6, 1.7],
      [21, 6, 1.7],
    ]) {
      s += `<circle cx="${c + dx}" cy="${c + dy}" r="${r}" fill="${INK.friendly}"/>`;
    }
    // Contacts, no more precise than their tier. Tier 1 has no bearing and is not drawn.
    {
      const [bx, by] = pol(245, 1400);
      s += `<circle cx="${bx}" cy="${by}" r="9" fill="url(#blob)"/>`;
      const [cx3, cy3] = pol(118, 2100);
      s += `<circle cx="${cx3}" cy="${cy3}" r="4.5" fill="none" stroke="${INK.t3}" stroke-width="1.4"/><circle cx="${cx3}" cy="${cy3}" r="1.8" fill="${INK.t3}"/>`;
      const [tx4, ty4] = pol(302, 1180);
      s += `<path d="M${tx4},${ty4 - 4.5} L${tx4 + 4.5},${ty4} L${tx4},${ty4 + 4.5} L${tx4 - 4.5},${ty4} Z" fill="${INK.t4}"/><line x1="${tx4}" y1="${ty4}" x2="${tx4 + 7}" y2="${ty4 - 6}" stroke="${INK.t4}" stroke-width="1.2"/>`;
    }
    const [lx3, ly3] = pol(118, 2100);
    const inner =
      `<svg class="abs" style="left:0;top:0" width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}">${s}</svg>` +
      `<span class="t m12 lb" data-role="label" style="left:${c}px;top:${c - Ri + 9}px;transform:translateX(-50%)">000</span>` +
      `<span class="t m12 lb" data-role="label" style="right:${2 * R - c - Ri + 10}px;top:${c - 6}px">090</span>` +
      `<span class="t m12 lb" data-role="label" style="left:${c}px;top:${c + Ri - 21}px;transform:translateX(-50%)">180</span>` +
      `<span class="t m12 lb" data-role="label" style="left:${c - Ri + 10}px;top:${c - 6}px">270</span>` +
      `<span class="t m12 ak sg" data-role="signal" style="left:${c - 2400 * pxm * 0.52}px;top:${c + 2400 * pxm * 0.84 - 15}px;transform:translateX(-50%)">2,400 m</span>` +
      `<span class="t m12" data-role="signal" style="left:${lx3 - 6}px;top:${ly3 + 6}px;color:${INK.t3}">~3</span>`;
    glass(x, y, 2 * R, 2 * R, inner, { shape: 'circle', band: N.band + 4, bend: N.bend * 1.2 });
  }

  // The blocks: selection, fleet, commands, production, each its own glass.
  const SX = M + CH + 10;
  const SW = 340;
  const FX = SX + SW + 10;
  const FW = 260;
  const KX = FX + FW + 10;
  const KW = 484;
  const PX = KX + KW + 10;
  const PW = W - M - PX;
  const p = N.band + 3; // the console's padding, inside its rim
  {
    const x = SX;
    const w = SW;
    const commune = name === 'Commune';
    const speed = commune ? '−20%' : '−45%';
    let inner =
      title(16, p, 'SELECTION') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:${p + 2}px;letter-spacing:.08em">GROUP <span class="mono">1</span></span>` +
      rule(16, p + 21, w - 32) +
      `<span class="t lb" style="left:16px;top:${p + 31}px">${ico(IC.sub, 20)}</span>` +
      T(44, p + 28, '<span class="mono">2</span> × CORVETTE', 'u20 b ink') +
      `<span class="t chip" style="left:${w - 58}px;top:${p + 29}px">PR2</span>` +
      // The hull bar: friendly teal to 742 of 840, the last sliver hatched.
      `<svg class="abs" style="left:16px;top:${p + 56}px" width="${w - 32}" height="8" viewBox="0 0 ${w - 32} 8">` +
      `<defs><pattern id="keep" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.5" height="4" fill="${INK.label}"/></pattern></defs>` +
      `<rect width="${w - 32}" height="8" rx="4" fill="rgba(0,0,0,.45)"/>` +
      `<rect width="${((w - 32) * 742) / 840}" height="8" rx="4" fill="${INK.friendly}"/>` +
      `<rect x="${(w - 32) * 0.955}" width="${(w - 32) * 0.045}" height="8" fill="url(#keep)"/>` +
      `<rect x="2" y="1.2" width="${((w - 32) * 742) / 840 - 4}" height="2" rx="1" fill="rgba(255,255,255,.4)"/></svg>`;
    const cols = [16, 124, 204];
    const cell = (cx, cy, k, v) => T(cx, cy, k, 'u12 lb', 'letter-spacing:.08em') + T(cx, cy + 15, v, 'm14 ink');
    inner += cell(cols[0], p + 71, 'HULL', '742 / 840');
    inner += cell(cols[1], p + 71, 'SIG', '8');
    inner += cell(cols[2], p + 71, 'DEPTH', `1,140 m · <span style="color:${INK.tells}" data-role="signal">DUCT</span>`);
    inner +=
      T(cols[0], p + 103, 'SPEED', 'u12 lb', 'letter-spacing:.08em') +
      T(cols[0], p + 118, `${speed}${commune ? glyph(10) : ''} <span class="u12" style="font-family:${BODY}">silent</span>`, 'm14 ink');
    inner += cell(cols[1], p + 103, 'ORDERED', '1,200 m');
    inner += cell(cols[2], p + 103, 'QUEUE', 'move → field');
    inner += T(
      16,
      p + 140,
      `<span style="color:${INK.tells}" data-role="signal">SILENT RUNNING</span> — open · the world got louder`,
      'u12 lb'
    );
    glass(x, CY, w, CH, inner.replace(/class="t u12 lb"/g, 'class="t u12 lb" data-role="label"'));
  }
  {
    const x = FX;
    const w = FW;
    let inner =
      title(16, p, 'FLEET') +
      `<span class="t u12 lb" data-role="label" style="right:14px;top:${p + 2}px;letter-spacing:.02em"><span class="mono">3</span> HULLS · <span class="mono">2</span> STRUCTURES</span>`;
    const ix = 12;
    const iw = w - 24;
    // Two hull chips, each its own control.
    [
      [0.96, INK.friendly],
      [0.38, INK.sigHigh],
    ].forEach(([pp, ink], k) => {
      const cw = (iw - 6) / 2;
      const cx = ix + k * (cw + 6);
      inner +=
        `<i class="ctl pill" data-ctl="hull-${k + 1}" style="left:${cx}px;top:${p + 20}px;width:${cw}px;height:44px"></i>` +
        `<span class="t lb" style="left:${cx + 10}px;top:${p + 29}px">${ico(IC.sub, 16)}</span>` +
        T(cx + 32, p + 28, 'CORV', 'u13 b ink', 'letter-spacing:.06em') +
        `<span class="t s-badge" data-role="signal" style="left:${cx + cw - 30}px;top:${p + 27}px">S</span>` +
        `<i class="bar" style="left:${cx + 32}px;top:${p + 48}px;width:${cw - 44}px"><b style="width:${pp * 100}%;background:${ink}"></b></i>`;
    });
    // Control groups: five keys.
    const gw = (iw - 4 * 4) / 5;
    [
      ['1', '×2'],
      ['2', '×1'],
      ['3', '–'],
      ['4', '–'],
      ['5', '–'],
    ].forEach(([n, cc], k) => {
      const cx = ix + k * (gw + 4);
      const has = cc !== '–';
      inner +=
        `<i class="ctl pill${has ? '' : ' empty'}" data-ctl="group-${n}" style="left:${cx}px;top:${p + 68}px;width:${gw}px;height:44px"></i>` +
        `<span class="t m18 ${has ? 'ink' : 'lb'}" style="left:${cx + gw / 2}px;top:${p + 73}px;transform:translateX(-50%)">${n}</span>` +
        `<span class="t m12 lb" data-role="label" style="left:${cx + gw / 2}px;top:${p + 93}px;transform:translateX(-50%)">${cc}</span>`;
    });
    inner +=
      `<i class="ctl pill ask" data-ctl="idle" style="left:${ix}px;top:${p + 116}px;width:${iw}px;height:44px"></i>` +
      T(ix + 12, p + 131, `IDLE — <span class="mono">1</span> WAITING · <span class="key2">I</span> TO GO`, 'u12 b ak sg', 'letter-spacing:.02em');
    glass(
      x,
      CY,
      w,
      CH,
      inner
        .replace(/class="t m18 lb"/g, 'class="t m18 lb" data-role="label"')
        .replace(/class="t u12 b ak sg"/, 'class="t u12 b ak sg" data-role="signal"')
    );
  }
  {
    // The command card: a grid of four by three, every cell 44 px tall (§2), its keys
    // wells in the card's own glass.
    const x = KX;
    const w = KW;
    const keys = [
      ['SILENT', 'SPC', 'ON — open', 'on'],
      ['DRIVE OFF', 'Q', 'cut the drive'],
      ['PING', 'P', `<span class="mono" data-role="signal" style="color:${INK.asks}">2,400 m</span>`],
      ['ENGAGE', 'W', '', 'engage'],
      ['STOP', 'X', 'drop the plan'],
      ['HOLD', 'H', 'fire, go nowhere'],
      ['DECOY', 'N', `<span class="mono" style="color:${INK.nodule}">25</span>`],
      ['deselect', '', '', 'x'],
      // Greyed, with §7's reason in the words that fit a key: the grey says disabled.
      ['MINE', 'M', 'silent running', 'off'],
      ['CHARGE', 'C', 'silent running', 'off'],
    ];
    const gap = 5;
    const kw = (w - 24 - 3 * gap) / 4;
    const kh = 44;
    // The card's rule line, under its title as the selection's is: the two are the
    // legend the doctrine marks are read against (§12.5). Rows sit 2 px apart so the
    // grid still stands inside the field.
    const ky = p + 23;
    const rowGap = 2;
    let inner =
      title(16, p, 'COMMANDS', 14) +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:${p + 1}px;letter-spacing:.06em">SQUAD · <span class="mono">2</span> CORVETTE</span>` +
      rule(16, p + 18, w - 32);
    for (let i = 0; i < 12; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const kx = 12 + col * (kw + gap);
      const yy = ky + row * (kh + rowGap);
      const key = keys[i];
      if (!key) {
        inner += `<i class="well empty" style="left:${kx}px;top:${yy}px;width:${kw}px;height:${kh}px"></i>`;
        continue;
      }
      const [k, hot, sub, mode] = key;
      const on = mode === 'on';
      const off = mode === 'off';
      const ink = on ? 'tl sg' : off ? 'of' : 'ink';
      const role = on ? 'data-role="signal"' : off ? 'data-role="off"' : '';
      const ctl = `key-${k.replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/\s+/g, '-')}`;
      inner += `<i class="ctl pill${on ? ' lit' : off ? ' dim' : ''}" data-ctl="${ctl}" style="left:${kx}px;top:${yy}px;width:${kw}px;height:${kh}px"></i>`;
      if (mode === 'x') {
        inner +=
          `<span class="t ink" style="left:${kx + 14}px;top:${yy + 14}px">${ico(IC.x, 16)}</span>` +
          T(kx + 36, yy + 14, k, 'u14 ink');
        continue;
      }
      inner +=
        `<span class="t u13 b ${ink}" ${role} style="left:${kx + 10}px;top:${yy + 8}px;letter-spacing:.04em">${k}</span>` +
        (hot
          ? `<span class="t key${off ? ' key-off' : ''}" ${off ? 'data-role="off"' : 'data-role="label"'} style="right:${w - kx - kw + 6}px;top:${yy + 5}px">${hot}</span>`
          : '');
      if (mode === 'engage') {
        const knights = name === 'Knights';
        // The price is a cost in loudness, not in nodules (§9), so it is plain key
        // text, as the live client draws it: never the nodule amber.
        inner += `<span class="t u12 b ink" style="left:${kx + 10}px;top:${yy + 26}px"><span class="mono">${knights ? '+10' : '+25'}</span> SIG${knights ? glyph(7) : ''}</span>`;
      } else {
        inner += `<span class="t u12 ${on ? 'tl sg' : off ? 'of' : 'lb'}" ${on ? 'data-role="signal"' : off ? 'data-role="off"' : 'data-role="label"'} style="left:${kx + 10}px;top:${yy + 26}px">${sub}</span>`;
      }
    }
    glass(x, CY, w, CH, inner);
  }
  {
    const x = PX;
    const w = PW;
    const LW = 372; // the yards; the berths and their kin stand right of them
    const yards = [
      ['BASTION', IC.yard, 'HARVESTER', 0.62, '14s', ['CORVETTE']],
      ['FOUNDRY', IC.foundry, 'CORVETTE', 0.31, '38s', ['CORVETTE', 'MINE ×2']],
    ];
    let inner =
      title(16, p, 'PRODUCTION') +
      `<span class="t u12 lb" data-role="label" style="right:16px;top:${p + 2}px;letter-spacing:.06em"><span class="mono">2</span> YARDS RUNNING</span>` +
      `<i class="hair" style="left:16px;right:16px;top:${p + 21}px"></i>`;
    yards.forEach(([yd, icon, building, pr, eta, queue], i) => {
      const yy = p + 27 + i * 48;
      inner +=
        `<i class="ctl well" data-ctl="yard-${yd.toLowerCase()}" style="left:10px;top:${yy}px;width:${LW}px;height:44px"></i>` +
        `<span class="t lb" style="left:22px;top:${yy + 6}px">${ico(icon, 16)}</span>` +
        T(46, yy + 6, yd, 'u13 b ink', 'letter-spacing:.06em') +
        T(122, yy + 7, `building <span style="color:${INK.text}">${building}</span>`, 'u12 lb') +
        `<span class="t m18 ink" style="left:${LW - 30}px;top:${yy + 5}px">${eta}</span>` +
        `<i class="bar" style="left:46px;top:${yy + 28}px;width:96px"><b style="width:${pr * 100}%;background:${INK.friendly}"></b></i>` +
        T(152, yy + 25, 'queue', 'u12 lb', 'font-style:italic') +
        queue
          .map(
            (q, k) =>
              `<span class="t chip" style="left:${190 + k * 82}px;top:${yy + 22}px">${q.replace('×', '<span class="mono">×</span>')}</span>`
          )
          .join('');
    });
    {
      const yy = p + 27 + 2 * 48 + 6;
      inner +=
        `<span class="t of" style="left:22px;top:${yy}px">${ico(IC.slip, 16)}</span>` +
        T(46, yy + 1, 'SLIPWAY', 'u13 b of', 'letter-spacing:.06em') +
        T(122, yy + 2, 'not built', 'u12 of', 'font-style:italic');
    }
    const gx = LW + 26;
    inner += `<i class="sep" style="left:${gx - 8}px;top:${p + 30}px;height:${CH - p * 2 - 36}px"></i>`;
    [
      ['BERTHS', IC.berths, '<span class="mono">6 / 24</span> — <span class="mono">2</span> queued'],
      ['DRAW', IC.draw, '<span class="mono">6 / 4</span> covered'],
      ['CRYSTAL', IC.crystal, 'no refinery'],
      ['RALLY', IC.rally, 'the vent shelf'],
    ].forEach(([k, icon, v], i) => {
      const yy = p + 31 + i * 31;
      inner +=
        `<span class="t lb" style="left:${gx}px;top:${yy + 1}px">${ico(icon, 14)}</span>` +
        T(gx + 22, yy, k, 'u12 lb', 'letter-spacing:.08em') +
        T(gx + 22, yy + 14, v, 'u13 ink');
    });
    glass(
      x,
      CY,
      w,
      CH,
      inner
        .replace(/class="t u12 lb"/g, 'class="t u12 lb" data-role="label"')
        .replace(/class="t (u13 b of|u12 of)"/g, 'class="t $1" data-role="off"')
    );
  }

  // The hint line: transient, in asks, centred above the console on its own glass.
  const hint =
    `<div data-transient>` +
    (() => {
      const before = panels.length;
      const sh = shadows.length;
      const hw = 452;
      glass(
        Math.round((W - hw) / 2),
        TABY - 52,
        hw,
        44,
        `<span class="t u14 ak sg" data-role="signal" style="left:22px;top:14px">Break silence to fire? <b class="mono">+40 SIG</b> on the hull that shoots</span>`,
        { round: true, band: small, rimInk: [255, 160, 230], lit: INK.asks, litA: 0.1 }
      );
      return shadows.splice(sh).join('') + panels.splice(before).join('');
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
.m12,.m14,.m18,.m20,.big,.sig,.mono,.key,.key2{font-family:${N.mono};font-variant-numeric:tabular-nums}
.m12{font-size:12.5px}.m14{font-size:14px}.m18{font-size:18px}.m20{font-size:21px}
.ib{display:inline-block}
.big{font-size:64px;font-weight:${N.bigWeight};letter-spacing:-.02em}
.sig{font-size:30px;font-weight:${N.bigWeight};letter-spacing:-.01em}
.prose{white-space:normal;font-size:12.5px;line-height:15px}
.gloss{white-space:normal;font-size:12px;line-height:15px}.reading{white-space:normal;line-height:16px}
.b{font-weight:600}
.ink{color:${INK.text}}.tt{color:#DCE6EC}.lb{color:${INK.label}}.of{color:${INK.off}}
.am{color:${INK.sigMid}}.rd{color:${INK.threat}}.tl{color:${INK.tells}}.ak{color:${INK.asks}}
.sg{text-shadow:0 0 10px currentColor}
.water{text-shadow:0 1px 2px rgba(0,0,0,.9)}
.ctl{position:absolute;display:block}
.hair{position:absolute;display:block;height:0;border-top:1px solid ${rgba(N.rim, 0.16)}}
.rule{position:absolute;display:block;height:0}
.sep{position:absolute;display:block;width:0;border-left:1px solid ${rgba(N.rim, 0.18)}}
.key,.key2{display:inline-block;font-size:12px;font-weight:600;padding:3px 6px 2px;border-radius:5px;color:${INK.label};background:rgba(0,0,0,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 rgba(0,0,0,.4)}
.key2{padding:1px 5px;color:${INK.asks}}
.key-off{color:${INK.off};background:rgba(255,255,255,.04)}
.chip{font-size:12px;font-weight:600;letter-spacing:.05em;padding:4px 8px 3px;border-radius:999px;color:#F7FAFC;background:rgba(0,0,0,.2);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.2)},inset 0 1px 0 rgba(255,255,255,.14)}
.s-badge{font-family:${N.mono};font-size:12px;font-weight:600;color:${INK.tells};padding:3px 6px 2px;border-radius:5px;background:rgba(64,224,255,.10)}
.bar{position:absolute;display:block;height:6px;border-radius:3px;background:rgba(0,0,0,.45);box-shadow:inset 0 1px 1px rgba(0,0,0,.5)}
.bar b{display:block;height:100%;border-radius:3px;box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.well{border-radius:${Math.min(N.radius[0], 14)}px;background:rgba(255,255,255,.035);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.1)},inset 0 1px 0 rgba(255,255,255,.06)}
.pill{border-radius:${Math.min(N.radius[0], 14)}px;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.025));box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.16)},inset 0 1px 0 rgba(255,255,255,.2),0 2px 6px rgba(0,0,0,.35)}
.pill.empty{background:rgba(255,255,255,.02);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.09)}}
.pill.ask{background:rgba(255,79,216,.07);box-shadow:inset 0 0 0 1px rgba(255,79,216,.45),inset 0 1px 0 rgba(255,255,255,.14)}
.pill.lit{background:rgba(64,224,255,.11);box-shadow:inset 0 0 0 1px rgba(64,224,255,.62),inset 0 1px 0 rgba(255,255,255,.18),0 0 12px rgba(64,224,255,.22)}
.pill.dim{background:rgba(255,255,255,.02);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.08)}}
.well.empty{position:absolute;display:block;background:rgba(0,0,0,.12);box-shadow:inset 0 0 0 1px ${rgba(N.rim, 0.06)}}
.alert{border-radius:999px;background:rgba(255,59,48,.12);box-shadow:inset 0 0 0 1px rgba(255,59,48,.7),0 0 12px rgba(255,59,48,.3)}
.thumb{position:absolute;display:block;width:3px;border-radius:2px;background:rgba(255,255,255,.06)}
.thumb b{position:absolute;left:0;width:3px;border-radius:2px;background:${rgba(N.rim, 0.35)}}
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
// The lens maps: one per glass, cut from the glass's own outline. Across the pane the
// water is magnified about its centre; inside the bezel it is also pulled in from beyond
// the rim, hardest at the edge, so the water behind bends.
for (const el of document.querySelectorAll('[data-glass]')) {
  const w = +el.dataset.w, h = +el.dataset.h, bezel = +el.dataset.bezel;
  // The pane magnifies what is under it about its centre, so where a line of the world
  // crosses the glass's edge it jumps. In map units: one unit is half the bend, in px.
  const k = (1 - 1 / +el.dataset.mag) / (+el.dataset.bend / 2);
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
    if (d < 0) { vx = -(X - w / 2) * k; vy = -(Y - h / 2) * k; }
    if (d < 0 && -d < bezel) {
      const nx = sd(X + 1, Y) - sd(X - 1, Y), ny = sd(X, Y + 1) - sd(X, Y - 1);
      const n = Math.hypot(nx, ny) || 1;
      const t = 1 - -d / bezel;
      const m = t * t * (3 - 2 * t);
      vx += (nx / n) * m; vy += (ny / n) * m;
    }
    const i = (y * w + x) * 4;
    vx = Math.max(-1, Math.min(1, vx)); vy = Math.max(-1, Math.min(1, vy));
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
