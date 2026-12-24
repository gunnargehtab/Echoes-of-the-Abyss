/**
 * The navies' trim sheets, one image each, attached to a model's laid-out
 * materials at load (#1005; docs/art-direction.md "UV layout and trim
 * sheets — SPEC").
 *
 * A model script lays its parts' UV0 out in metres and tags each solid
 * unlit material with the sheet's name (`userData.trim`, which GLTFLoader
 * reads back from the file's `extras`); the image itself is the navy's,
 * drawn once by tools/hull-models/sheets.mjs into src/assets/trim/, so a
 * fleet of twenty-four models shares one 512² upload rather than carrying
 * twenty-four copies in their files. The sheet is grey: it multiplies the
 * ink the recolour puts in `color` (rosterModels.ts, gate 4), so hue stays
 * the palette's, and it never reaches `emissive` (gate 3). Page-lifetime
 * cache, shared by every template and palette, never per entity: a texture
 * is a GPU object, and two of one sheet would be two uploads.
 *
 * The Consortium's sheet is not grey but coats (#2296): shares of light, rust
 * and worn paint, which no program reads. `coatSheet` mixes a finish from them,
 * in a palette's inks, and that texture is the finish's own colour (coats.ts). So
 * a finish has one texture a palette, and four of them serve the navy.
 *
 * Without a DOM — the frontend tests — the texture is made and cached but
 * its image never loads; what those tests hold is ownership, not pixels.
 */
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three';
import { TRIM_SHEET, type Faction } from '@echoes/shared';
import { coatInks, layBare, mixCoats } from './coats.ts';
import { NAVY_COATS } from './navyCoats.generated.ts';
import type { Palette } from './palette.ts';

/** Every sheet the build carries, by its file name without the extension. */
const SHEET_URLS = import.meta.glob<string>('../assets/trim/*.png', {
  query: '?url',
  import: 'default',
  eager: true,
});

const SHEET_BY_NAME = new Map<string, string>(
  Object.entries(SHEET_URLS).map(([path, url]) => [
    path.slice(path.lastIndexOf('/') + 1).replace(/\.png$/, ''),
    url,
  ])
);

const sheets = new Map<string, Texture>();

/** A sheet's texture as every one is read: colour, repeating, `v` 0 on its first row. */
function asSheet<T extends Texture>(texture: T, name: string): T {
  texture.name = name;
  texture.colorSpace = SRGBColorSpace;
  // `u` runs past one wrap along a long part; `v` stays inside its band.
  texture.wrapS = texture.wrapT = RepeatWrapping;
  // A deck at the low camera is seen edge-on, where a mip chosen for its
  // depth smears a plate into its neighbours (#1107). three clamps this to
  // what the GPU offers when it uploads the texture.
  texture.anisotropy = TRIM_SHEET.ANISOTROPY;
  // The layout puts v 0 on the sheet's first row, as glTF reads a texture
  // and as GLTFLoader sets a file's own; three's loader flips by default,
  // which would hand every face the wrong band.
  texture.flipY = false;
  return texture;
}

/**
 * The sheet a material is tagged for, or null when the build has none by that name. A sheet of
 * coats is no colour and is null here: `coatSheet` is what a finish wears of it.
 */
export function trimSheet(name: string): Texture | null {
  const cached = sheets.get(name);
  if (cached !== undefined) return cached;
  const url = SHEET_BY_NAME.get(name);
  if (url === undefined || NAVY_COATS[name] !== undefined) return null;
  // The loader needs an <img>; where there is none the texture stays empty.
  const texture = typeof document === 'undefined' ? new Texture() : new TextureLoader().load(url);
  sheets.set(name, asSheet(texture, `trim-${name}`));
  return texture;
}

/** Each sheet of coats as bytes, read once whatever finishes and palettes are mixed from it. */
const coats = new Map<string, Promise<Uint8ClampedArray>>();

/**
 * The mixes under way, one after another and a task apart. One takes about a frame of the CPU, and a
 * navy's four fall due together when its sheet decodes, which can be the moment a player first
 * meets it.
 */
let mixing: Promise<unknown> = Promise.resolve();

async function readCoats(url: string, width: number, height: number): Promise<Uint8ClampedArray> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  // Shares and no colour: opaque, so the canvas hands back the bytes the file holds.
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, width, height).data;
}

/**
 * A finish under its navy's coats, mixed in `palette`'s inks (#2296), or null for a sheet that is
 * no coats and for a finish no coat is laid on. Its whole plate is one bare tone until the file is
 * read, so a hull that shows first is plain and not black.
 */
export function coatSheet(
  name: string,
  finish: string,
  faction: Faction,
  palette: Palette
): Texture | null {
  const [sheet, levels, url] = [NAVY_COATS[name], TRIM_SHEET.COATS[name], SHEET_BY_NAME.get(name)];
  const under = levels?.FINISH[finish];
  if (sheet === undefined || under === undefined || url === undefined) return null;
  const key = `${name}-${finish}-${palette.name}`;
  const cached = sheets.get(key);
  if (cached !== undefined) return cached;

  const { width, height, figuresFrom } = sheet;
  const inks = coatInks(palette.faction[faction]);
  const mixed = new Uint8Array(width * height * 4);
  const texture = asSheet(new DataTexture(mixed, width, height), `coats-${key}`);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  layBare(under, inks, mixed);
  texture.needsUpdate = true;
  sheets.set(key, texture);
  if (typeof document === 'undefined') return texture;
  if (!coats.has(name)) coats.set(name, readCoats(url, width, height));
  const file = coats.get(name)!;
  mixing = mixing
    .then(() => file)
    .then((pixels) => {
      mixCoats({ width, height, figuresFrom, pixels, stride: 4 }, levels!, under, inks, mixed);
      texture.needsUpdate = true;
      return new Promise((next) => setTimeout(next));
    })
    // A sheet that will not decode leaves the plate bare, as a missing sheet does.
    .catch(() => undefined);
  return texture;
}

/** Which sheets the build carries, for a test that asks. */
export const TRIM_SHEET_NAMES: readonly string[] = [...SHEET_BY_NAME.keys()];
