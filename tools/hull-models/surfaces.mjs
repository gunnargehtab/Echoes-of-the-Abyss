/**
 * Every navy's surfaces, drawn once (#1811).
 *
 *   node tools/hull-models/surfaces.mjs   # writes packages/frontend/src/assets/surface/<navy>-<material>.png
 *                                         # and packages/frontend/src/game/navySurfaces.generated.ts
 *
 * A surface is a navy material's, so it is in no GLB: the client samples it
 * by a fragment's place on the model (packages/frontend/src/game/navySurface.ts)
 * and finds it by the navy and the material's own name, which every model of
 * the navy already carries. So no model is re-exported to wear one, and a
 * navy without a `SURFACE` export wears none.
 *
 * Each image is the committed output of one row of the navy's `SURFACE`
 * table in its faction module, drawn by surface.mjs `drawSurface` with no
 * random number in it. What the client must know to read an image is how
 * many metres it spans, what slope a full byte stands for and where its
 * height's mean lies, and those are the draw's own, so they are written
 * beside the images as a generated module rather than typed a second time.
 * check.mjs redraws every surface and holds both to the draw.
 *
 * A pattern that draws along `v` 0 has a second image,
 * `<navy>-<material>-abeam.png`, for a face that looks abeam (surface.mjs
 * `ABEAM`, #1844), and its mean is written with the first's. Three things a
 * row says are not drawn at all, and are carried across for the client.
 * `mirror` has it turn the image over to port of the keel, for a pattern whose
 * lines lean (#2255). `leaves` has it leave a leaf level, its face, whose
 * veins the trim sheet draws, and its rim. What crosses is the `v` a leaf is
 * laid out over (trim.mjs `UNDER_LEAVES`, #2280). `pigment` has the finish
 * pale with the height, and is the two heights and what the ink is multiplied
 * by at each (#2280). A row's `also` names other materials of the navy that
 * wear the same image: the Directorate's two shells are one skin in two
 * colours (#2248), and a second copy of the image would be a second download
 * and a second texture.
 *
 * A navy's `SURFACE` may name `edges` too: the edge a material wears along its
 * own creases, ground bright (#2255) or worn to the metal (#2296;
 * packages/frontend/src/game/groundEdge.ts), which is a few numbers and no image.
 * They are written to the same module. So are its `yards`: a model that lays both
 * larger than a ship does, by its file's name, and how many times (#2258).
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import prettier from 'prettier';
import { SURFACE_DIR, drawSurface } from './surface.mjs';
import { UNDER_LEAVES } from './trim.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const repo = resolve(here, '../..');

/** The module the client reads each surface's scale from. */
export const SURFACE_FILE = join(repo, 'packages/frontend/src/game/navySurfaces.generated.ts');

/** Each navy's `SURFACE`, by its name, read off the faction modules. */
export async function navySurfaces() {
  const out = new Map();
  for (const file of readdirSync(join(here, 'factions')).sort()) {
    if (!file.endsWith('.mjs')) continue;
    const mod = await import(pathToFileURL(join(here, 'factions', file)).href);
    if (mod.SURFACE) out.set(mod.SURFACE.name, mod.SURFACE);
  }
  return out;
}

/** The image a navy's material is committed as, by both names. */
export const surfaceName = (navy, material) => `${navy}-${material}`;

/** The second image of a surface, which a face that looks abeam reads. */
export const abeamName = (name) => `${name}-abeam`;

/** The committed path of a surface by its name. */
export const surfacePath = (name) => join(repo, SURFACE_DIR, `${name}.png`);

/**
 * Every image drawn: `{ name, navy, material, drawn }` rows, in table order.
 * A surface's second image follows it as a row of its own, `abeamOf` naming
 * the first, so whatever holds an image to its draw holds both alike.
 */
export async function drawAll() {
  const rows = [];
  for (const [navy, surface] of await navySurfaces())
    for (const [material, table] of Object.entries(surface.materials)) {
      const name = surfaceName(navy, material);
      const { abeam, ...drawn } = drawSurface(table);
      const { mirror = false, leaves = false, pigment = null, also = [] } = table;
      rows.push({ name, navy, material, drawn, mirror, leaves, pigment, also });
      if (abeam !== null)
        rows.push({
          name: abeamName(name),
          navy,
          material,
          abeamOf: name,
          drawn: { ...drawn, ...abeam },
        });
    }
  return rows;
}

/** The generated module's text for the rows `drawAll` returns. */
export async function renderSource(rows) {
  const navies = new Map();
  for (const row of rows) {
    const { name, navy, material, drawn, mirror, leaves, pigment, also = [], abeamOf } = row;
    if (abeamOf !== undefined) continue;
    if (!navies.has(navy)) navies.set(navy, []);
    const abeam = rows.find((row) => row.abeamOf === name);
    const scale =
      `tileM: ${drawn.tileM}, slope: ${drawn.slope}, ` +
      `reliefM: ${drawn.reliefM.toFixed(4)}, mean: ${drawn.mean.toFixed(4)}` +
      (abeam ? `, abeamMean: ${abeam.drawn.mean.toFixed(4)}` : '') +
      (mirror ? ', mirror: true' : '') +
      (leaves ? `, leafV: ${UNDER_LEAVES}` : '') +
      (pigment
        ? `, pigment: { fromM: ${pigment.fromM}, toM: ${pigment.toM}, ` +
          `ground: ${pigment.ground}, vein: ${pigment.vein} }`
        : '');
    navies
      .get(navy)
      .push(
        `${material}: { ${scale} }`,
        ...also.map((other) => `${other}: { ${scale}, image: '${material}' }`)
      );
  }
  const edged = [...(await navySurfaces())].flatMap(([navy, { edges = {} }]) => {
    const lines = Object.entries(edges).map(
      ([material, edge]) => `${material}: ${JSON.stringify(edge)}`
    );
    return lines.length ? [[navy, lines]] : [];
  });
  const yards = [...(await navySurfaces()).values()].flatMap((surface) =>
    Object.entries(surface.yards ?? {}).map(([slug, times]) => `'${slug}': ${times}`)
  );
  const byNavy = (entries) =>
    entries.map(([navy, lines]) => `  ${navy}: {\n    ${lines.join(',\n    ')},\n  },`).join('\n');
  const src = `/**
 * GENERATED by tools/hull-models/surfaces.mjs from each navy's \`SURFACE\`
 * table (tools/hull-models/factions/). Do not edit: redraw, and
 * tools/hull-models/check.mjs holds this file and the images to the draw.
 *
 * What the conn view must know to read a navy material's surface image
 * (navySurface.ts): \`tileM\` the metres one image spans, \`slope\` the rise
 * a full byte of its red and green stands for, \`reliefM\` the height its
 * blue spans and \`mean\` where that blue's mean lies, 0 to 1.
 *
 * \`abeamMean\` is there when the pattern drew a second image for a face
 * that looks abeam, \`<navy>-<material>-abeam.png\`, and is that image's
 * mean on the first one's scale (#1844).
 * \`mirror\` is there when the pattern leans, and port reads starboard's
 * image turned over (#2255).
 * \`leafV\` is there when a part laid out over that \`v\` is a leaf, and reads
 * no relief: its veins are the navy's trim sheet's (#2280).
 * \`pigment\` is there when the finish pales with the height: the ink is
 * multiplied by \`ground\` up to \`fromM\` metres over the image's mean and
 * by \`vein\` from \`toM\` (#2280).
 * \`image\` is there when the material wears another's image, and names it
 * (#2248).
 */
export interface NavySurfaceScale {
  readonly tileM: number;
  readonly slope: number;
  readonly reliefM: number;
  readonly mean: number;
  readonly abeamMean?: number;
  readonly mirror?: true;
  readonly leafV?: number;
  readonly pigment?: {
    readonly fromM: number;
    readonly toM: number;
    readonly ground: number;
    readonly vein: number;
  };
  readonly image?: string;
}

/** Each navy's surfaces by sheet name, then by the material's own name. */
export const NAVY_SURFACE_SCALES: Readonly<Record<string, Readonly<Record<string, NavySurfaceScale>>>> = {
${byNavy([...navies])}
};

/**
 * The edge a material wears along its creases (groundEdge.ts): the line reaches
 * \`halfM\` metres either side of a convex edge sharper than \`deg\` degrees.
 * Ground (#2255), it is whole and stands at \`lift\` times the material's own ink.
 * Worn (#2296), it is broken and shows the metal under the finish, at a linear
 * luminance of \`bare\` and \`share\` of the way there, on a part no smaller than
 * \`leastM\` metres long and across.
 */
export interface NavyEdge {
  readonly halfM: number;
  readonly deg: number;
  readonly lift?: number;
  readonly worn?: {
    readonly bare: number;
    readonly share: number;
    readonly leastM: readonly [number, number];
  };
}

/** Each navy's edges, by the material's own name. */
export const NAVY_EDGES: Readonly<Record<string, Readonly<Record<string, NavyEdge>>>> = {
${byNavy(edged)}
};

/**
 * How many times a ship's size a model lays its navy's surface and edges, by its
 * file's name without the extension (#2258). A model it leaves out lays them at
 * a ship's size.
 */
export const NAVY_YARD_SIZES: Readonly<Record<string, number>> = {
  ${yards.join(',\n  ')},
};
`;
  const options = (await prettier.resolveConfig(SURFACE_FILE)) ?? {};
  return prettier.format(src, { ...options, filepath: SURFACE_FILE });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(repo, SURFACE_DIR), { recursive: true });
  const rows = await drawAll();
  for (const { name, drawn } of rows) {
    writeFileSync(surfacePath(name), drawn.png);
    console.log(
      `${name}.png: ${drawn.size}² over ${drawn.tileM} m, ${drawn.png.length} bytes, ` +
        `${(drawn.reliefM * 100).toFixed(1)} cm of relief, mean ${drawn.mean.toFixed(3)}` +
        (drawn.clipped ? `, ${drawn.clipped} slopes CLIPPED at ${drawn.slope}` : '')
    );
  }
  writeFileSync(SURFACE_FILE, await renderSource(rows));
}
