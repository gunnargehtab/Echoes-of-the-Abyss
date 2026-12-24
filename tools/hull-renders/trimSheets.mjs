/**
 * A navy's trim sheet on a model's laid-out materials, for every page that
 * draws a model outside the game (#1112): inspect.html's lit table, scene.html's
 * portrait, and hull-intake's page.html, whose albedo is the chart's sprite. Each
 * takes it bundled from its driver (bundle.mjs).
 *
 * A model script tags each material it laid out with its sheet's name
 * (`userData.trim`, which GLTFLoader reads back from the file's `extras`),
 * and no file carries the image: it is the navy's, drawn once by
 * tools/hull-models/sheets.mjs into packages/frontend/src/assets/trim/. This
 * attaches it the way packages/frontend/src/game/trimSheets.ts does at load —
 * as `map`, sRGB, repeating, v 0 on the sheet's first row — so a picture
 * carries the plates the conn view draws rather than the bare file. Without
 * it a reviewer judges a navy's sheet from everywhere but the two places
 * built for looking (docs/art-direction.md "UV layout and trim sheets").
 *
 * **A sheet of coats is no colour** (#2296), so a finish under one is mixed as
 * the client mixes it, by the client's own coats.ts, in the standard palette's
 * inks: the texture is the finish's whole colour and the material's is white. The
 * chart draws a navy in one ink and reads only how light its plate is, so for
 * `chart` a finish keeps the file's colour and wears the mix as a shade of it:
 * how light each texel is against that finish with nothing on it.
 *
 * A model with no tag is not touched, so it renders as it did before the
 * sheets. A tag the driver has no image for leaves its material bare, as
 * trimSheet's null does in the game, and is reported rather than thrown:
 * a picture is not a gate.
 */
import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  TextureLoader,
} from 'three';
import { Faction, TRIM_SHEET } from '@echoes/shared';
import { byteLight, linearLuminance } from '../../packages/frontend/src/game/claddingInk.ts';
import { coatInks, mixCoats } from '../../packages/frontend/src/game/coats.ts';
import { NAVY_COATS } from '../../packages/frontend/src/game/navyCoats.generated.ts';
import { PALETTES } from '../../packages/frontend/src/game/palette.ts';

/** The navy a sheet of coats is mixed for, by its name. */
const NAVY = { bathyarch: Faction.Bathyarch };

/**
 * Attach a sheet to every tagged material under `root`, `urlOf(name)` saying
 * where the driver serves it. One texture a name per call, or one a finish for
 * coats, shared by every material that names it, as the game shares one a navy.
 * `anisotropy` is the game's `TRIM_SHEET.ANISOTROPY` (#1107), which the lit table
 * and the portrait ask for and the bake, looking straight down, does not.
 */
export async function attachTrimSheets(root, urlOf, { anisotropy = 1, chart = false } = {}) {
  // Parts share materials, so each is counted and attached once.
  const tagged = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (typeof m?.userData?.trim === 'string') tagged.add(m);
    }
  });
  const asSheet = (texture, name) => {
    texture.name = name;
    // `u` runs past one wrap along a long part; `v` stays inside its band.
    texture.wrapS = texture.wrapT = RepeatWrapping;
    // The layout puts v 0 on the sheet's first row, as glTF reads a texture;
    // three's loader flips by default, which would hand every face the wrong
    // band. Read at upload, which is the first render, after this returns.
    texture.flipY = false;
    // Filtered as the conn view filters it, so an edge-on deck keeps its
    // plates here too; three clamps it to what the GPU offers at upload.
    texture.anisotropy = anisotropy;
    return texture;
  };
  const sheets = new Map();
  const missing = [];
  for (const name of new Set([...tagged].map((m) => m.userData.trim))) {
    const texture = await new TextureLoader().loadAsync(urlOf(name)).catch(() => null);
    if (texture === null) {
      missing.push(name);
      continue;
    }
    texture.colorSpace = SRGBColorSpace;
    sheets.set(name, asSheet(texture, `trim-${name}`));
  }
  const finishes = new Map();
  let materials = 0;
  for (const m of tagged) {
    const name = m.userData.trim;
    const sheet = sheets.get(name);
    if (sheet === undefined) continue;
    if (!isCoats(name, sheet.image)) {
      m.map = sheet;
      materials++;
      continue;
    }
    if (TRIM_SHEET.COATS[name].FINISH[m.name] === undefined) {
      missing.push(`${name} for ${m.name}`);
      continue;
    }
    const key = `${name}-${m.name}`;
    if (!finishes.has(key))
      finishes.set(key, asSheet(coatOf(name, m.name, sheet.image, chart), `coats-${key}`));
    m.map = finishes.get(key);
    materials++;
    // The mix is the whole colour, so nothing is left for the file's to say.
    if (!chart) {
      m.color.setScalar(1);
      m.userData.coats = true;
    }
  }
  return { sheets: [...sheets.keys()], materials, missing };
}

/**
 * Whether an image is its navy's sheet of coats, and not the grey sheet it had
 * at a revision before one, which inspect.mjs `--before` serves by the same name.
 */
function isCoats(name, { width, height }) {
  const coats = NAVY_COATS[name];
  return coats !== undefined && coats.width === width && coats.height === height;
}

/** One finish under a sheet of coats: its whole colour, or for the chart a shade of the file's. */
function coatOf(name, finish, image, chart) {
  const levels = TRIM_SHEET.COATS[name];
  const under = levels.FINISH[finish];
  const { width, height } = image;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height).data;
  const { figuresFrom } = NAVY_COATS[name];
  const inks = coatInks(PALETTES.standard.faction[NAVY[name]]);
  const mixed = mixCoats({ width, height, figuresFrom, pixels, stride: 4 }, levels, under, inks);
  const texture = chart
    ? new DataTexture(
        shadeOf(mixed, under.PAINTED ? levels.PAINT : under.LEVEL),
        width,
        height,
        RGBAFormat,
        HalfFloatType
      )
    : new DataTexture(mixed, width, height);
  texture.colorSpace = chart ? NoColorSpace : SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** How light each texel is against a finish of `clean` luminance, in half floats: a number on black plate is three times it. */
function shadeOf(mixed, clean) {
  const out = new Uint16Array(mixed.length).fill(DataUtils.toHalfFloat(1));
  for (let i = 0; i < mixed.length; i += 4) {
    const [r, g, b] = [byteLight(mixed[i]), byteLight(mixed[i + 1]), byteLight(mixed[i + 2])];
    out.fill(DataUtils.toHalfFloat(linearLuminance(r, g, b) / clean), i, i + 3);
  }
  return out;
}
