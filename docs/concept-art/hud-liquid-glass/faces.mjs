// Sets each navy's frame in other faces and renders the four side by side, so faces are
// judged in their seats and not in a type specimen. Per navy: round two's faces (its
// display and data faces at style-neon-noir.md "Type"'s weights, and the body its Hero
// artboard set), the faces the frames carry, and two more futuristic pairings; then one
// sheet of body faces. The Knights' B keeps the sharp serif their brief asked for.
//   node faces.mjs               writes faces/<Navy>.jpg and faces/body.jpg
// Each pairing keeps its data face monospaced (style-neon-noir.md "Typography"). Wide
// monos, Martian Mono and Azeret Mono, were tried and dropped: the log's columns collide.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = dirname(fileURLToPath(import.meta.url));
const ARTBOARDS = join(HERE, 'artboards');
const OUT = join(HERE, 'faces');
const TMP = join(OUT, '.tmp');
mkdirSync(TMP, { recursive: true });

const INTER = { body: "'Inter'", bq: 'family=Inter:wght@400;500;600;700' };
const SAIRA = { body: "'Saira'", bq: 'family=Saira:wght@400;500;600;700' };
// scale: the title scale, as build.mjs's titleScale; wide faces run smaller. bw: the
// SIG numeral's weight, 400 where the data face has one weight, so it is never faux bold.
const face = (label, q, title, w, sp, scale, mono, body = SAIRA, bw = 600) => ({ label, q, title, w, sp, scale, mono, bw, ...body });
const body = (name, q) => ({ body: `'${name}'`, bq: q });
const SETS = {
  Consortium: [
    face("Round two's: Federo + IBM Plex Mono, body IBM Plex Sans Condensed", 'family=Federo&family=IBM+Plex+Mono:wght@400;500;600', "'Federo'", 400, '.08em', 1, "'IBM Plex Mono'", body('IBM Plex Sans Condensed', 'family=IBM+Plex+Sans+Condensed:wght@400;500;600;700')),
    face('As drawn: Oxanium + Share Tech Mono', 'family=Oxanium:wght@600;700&family=Share+Tech+Mono', "'Oxanium'", 700, '.06em', 1, "'Share Tech Mono'", SAIRA, 400),
    face('B: Chakra Petch + Kode Mono', 'family=Chakra+Petch:wght@600;700&family=Kode+Mono:wght@400;600', "'Chakra Petch'", 700, '.06em', 1, "'Kode Mono'"),
    face('C: Michroma + Share Tech Mono', 'family=Michroma&family=Share+Tech+Mono', "'Michroma'", 400, '.04em', 0.8, "'Share Tech Mono'", SAIRA, 400),
  ],
  Commune: [
    face("Round two's: Fraunces + DM Mono, body Quicksand", 'family=Fraunces:opsz,wght@9..144,500;9..144,600&family=DM+Mono:wght@400;500', "'Fraunces'", 600, '.04em', 1.04, "'DM Mono'", body('Quicksand', 'family=Quicksand:wght@400;500;600;700'), 500),
    face('As drawn: Audiowide + Space Mono', 'family=Audiowide&family=Space+Mono:wght@400;700', "'Audiowide'", 400, '.04em', 0.94, "'Space Mono'"),
    face('B: Jura + Red Hat Mono', 'family=Jura:wght@600;700&family=Red+Hat+Mono:wght@400;600', "'Jura'", 700, '.06em', 1.1, "'Red Hat Mono'"),
    face('C: Exo 2 + Geist Mono', 'family=Exo+2:wght@600;700&family=Geist+Mono:wght@400;600', "'Exo 2'", 700, '.04em', 1.04, "'Geist Mono'"),
  ],
  Directorate: [
    face("Round two's: Big Shoulders Stencil + JetBrains Mono, body Saira Semi Condensed", 'family=Big+Shoulders+Stencil+Display:wght@700;800&family=JetBrains+Mono:wght@400;500;700', "'Big Shoulders Stencil Display'", 700, '.1em', 1.12, "'JetBrains Mono'", body('Saira Semi Condensed', 'family=Saira+Semi+Condensed:wght@400;500;600;700')),
    face('As drawn: Saira Stencil One + Kode Mono', 'family=Saira+Stencil+One&family=Kode+Mono:wght@400;600', "'Saira Stencil One'", 400, '.07em', 1.03, "'Kode Mono'"),
    face('B: Orbitron + Share Tech Mono', 'family=Orbitron:wght@700;800&family=Share+Tech+Mono', "'Orbitron'", 800, '.07em', 0.94, "'Share Tech Mono'", SAIRA, 400),
    face('C: Teko + JetBrains Mono', 'family=Teko:wght@500;600&family=JetBrains+Mono:wght@400;500;700', "'Teko'", 600, '.08em', 1.37, "'JetBrains Mono'"),
  ],
  Knights: [
    face("Round two's: IM Fell English SC + Courier Prime, body IM Fell English", 'family=IM+Fell+English+SC&family=Courier+Prime:wght@400;700', "'IM Fell English SC'", 400, '.07em', 1.08, "'Courier Prime'", body('IM Fell English', 'family=IM+Fell+English')),
    face('As drawn: Bruno Ace SC + Geist Mono, sharp with no serif', 'family=Bruno+Ace+SC&family=Geist+Mono:wght@400;600', "'Bruno Ace SC'", 400, '.04em', 0.93, "'Geist Mono'"),
    face('B: Cinzel + Red Hat Mono, a sharp serif', 'family=Cinzel:wght@600;700&family=Red+Hat+Mono:wght@400;600', "'Cinzel'", 700, '.06em', 1, "'Red Hat Mono'"),
    face('C: Tektur + Kode Mono', 'family=Tektur:wght@600;700&family=Kode+Mono:wght@400;600', "'Tektur'", 700, '.05em', 1.08, "'Kode Mono'"),
  ],
};
// The frames' own title scale, read back so a pairing's scale is absolute.
const DRAWN = { Consortium: 1, Commune: 0.94, Directorate: 1.03, Knights: 0.93 };
// The body sheet: the Directorate's faces as drawn, under four body faces.
const BODIES = [
  ['Body Inter, the client shell', INTER],
  ['Body Saira, as drawn', SAIRA],
  ['Body Exo 2', { body: "'Exo 2'", bq: 'family=Exo+2:wght@400;500;600;700' }],
  ['Body Chakra Petch', { body: "'Chakra Petch'", bq: 'family=Chakra+Petch:wght@400;500;600;700' }],
];

const CROPS = [
  { x: 0, y: 0, w: 500, h: 190 }, // SIG
  { x: 1532, y: 80, w: 380, h: 190 }, // contact log
  { x: 322, y: 876, w: 1000, h: 196 }, // selection, fleet, tabs, first keys
];

function swap(html, c, drawn) {
  html = html.replace(
    /<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*">/,
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${`${c.q}&${c.bq}`.replace(/&/g, '&amp;')}&amp;display=swap">`
  );
  html = html.replace(/\.ti\{font-family:[^}]*\}/, `.ti{font-family:${c.title},${c.body},sans-serif;letter-spacing:${c.sp};font-weight:${c.w}}`);
  html = html.replace(/(\.m12,\.m14,\.m18,\.m20,\.big,\.mono,\.key,\.key2\{font-family:)[^;]*;/, `$1${c.mono},ui-monospace,monospace;`);
  html = html.replace(/(\.s-badge\{font-family:)[^;]*;/, `$1${c.mono},ui-monospace,monospace;`);
  html = html.replace(/(\.frame\{font-family:)[^,]*,/, `$1${c.body},`);
  html = html.replace(/style="font-family:'Saira'"/g, `style="font-family:${c.body.replace(/'/g, '')}"`);
  html = html.replace(/\.pct\{font-family:[^,]*,/, `.pct{font-family:${c.body},`);
  html = html.replace(/(\.big\{font-size:64px;font-weight:)\d+/, `$1${c.bw}`);
  const k = c.scale / drawn;
  return html.replace(/(class="t ti[^"]*"[^>]*?font-size:)([\d.]+)px/g, (m, a, s) => `${a}${(Number(s) * k).toFixed(1)}px`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });

async function shoot(navy, c, tag) {
  const src = readFileSync(join(ARTBOARDS, `${navy}.dc.html`), 'utf8');
  const base = `<head><base href="${pathToFileURL(`${ARTBOARDS}/`).href}">`;
  const file = join(TMP, `${tag}.html`);
  writeFileSync(file, swap(src, c, DRAWN[navy]).replace('<head>', base));
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  const shots = [];
  for (const [j, r] of CROPS.entries()) {
    const out = join(TMP, `${tag}-${j}.png`);
    await page.screenshot({ path: out, clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
    shots.push(out);
  }
  return shots;
}

async function sheet(name, heading, blocks) {
  const img = (s, w, h) => `<img src="${pathToFileURL(s).href}" style="width:${w}px;height:${h}px;display:block">`;
  const html = `<!doctype html><html><head><style>
body{margin:0;background:#05080c;font:600 22px system-ui,sans-serif;color:#E8EEF2}
.grid{display:grid;grid-template-columns:1000px 1000px;gap:28px 32px;padding:24px}
.lab{margin:0 0 8px}.lab.was{color:#9FB0BC}
.row{display:flex;gap:16px;margin-bottom:10px}
h1{font-size:28px;margin:20px 24px 0}
</style></head><body><h1>${heading}</h1><div class="grid">${blocks
    .map(
      (b) =>
        `<div><p class="lab${b.was ? ' was' : ''}">${b.label}</p><div class="row">${img(b.shots[0], 500, 190)}${img(b.shots[1], 380, 190)}</div>${img(b.shots[2], 1000, 196)}</div>`
    )
    .join('')}</div></body></html>`;
  const file = join(TMP, `${name}-sheet.html`);
  writeFileSync(file, html);
  const p = await browser.newPage({ viewport: { width: 2080, height: 1010 }, deviceScaleFactor: 2 });
  await p.goto(pathToFileURL(file).href);
  await p.waitForTimeout(500);
  await p.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 86, fullPage: true });
  await p.close();
  console.log(`wrote faces/${name}.jpg`);
}

for (const [navy, list] of Object.entries(SETS)) {
  const blocks = [];
  for (const [i, c] of list.entries())
    blocks.push({ label: c.label, was: i === 0, shots: await shoot(navy, c, `${navy}-${i}`) });
  await sheet(navy, `${navy}: title and data faces`, blocks);
}
const drawnDirectorate = SETS.Directorate[1];
const blocks = [];
for (const [i, [label, b]] of BODIES.entries())
  blocks.push({ label, was: i === 0, shots: await shoot('Directorate', { ...drawnDirectorate, ...b }, `body-${i}`) });
await sheet('body', 'The body face, shared by all four (Directorate shown)', blocks);

await browser.close();
rmSync(TMP, { recursive: true, force: true });
