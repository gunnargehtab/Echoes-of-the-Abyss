/**
 * A navy's finishes, mixed from its sheet of coats (#2296; docs/art-direction.md,
 * "The Consortium's coats").
 *
 * The sheet (tools/hull-models/coats.mjs) holds no colour. Its three channels are shares: red the
 * light a plate keeps, green how far it has rusted, blue where its paint has worn off. A finish
 * is what lies under them: a steel, a black plate or an old oxide at a level of its own
 * (`TRIM_SHEET.COATS`), painted or bare. This lays the coats on, in the order a yard did: the
 * plate, the paint where it holds, the rust that got in, and the light over all of it.
 *
 * It is mixed once a finish, into a texture three reads as any other colour map, and not in the
 * shader. So the mips are of the colour and not of the shares, which paint chips would alias in,
 * and whatever draws a model — the conn view, the lit table, the portraits, the chart's bake — is
 * handed one picture and cannot mix another.
 *
 * The one thing a hull still says of its own is how brightly its lamps burn, and they light its
 * paint (#2309). A painted finish dims with them whole. On a plate only a number is paint, so the
 * alpha a plate has no other use for holds the light that paint gives, and the program takes off what
 * the lamps no longer do (modelLighting.ts `installLampLitPaint`). The light and not a share of the
 * texel, since light is what a mip averages: a worn number, and one far off, dim by the right amount.
 *
 * Hue is still the palette's (docs/graphics-standards.md gate 4): the navy's ink, and its rust,
 * which is a second ink where the palette holds one (palette.ts) and the first where it does not.
 *
 * Free of three and of the asset glob, so a tool bundles this file (tools/hull-renders,
 * hull-intake) as it does navySurface.ts.
 */
import type { CoatFinish, NavyCoatLevels } from '@echoes/shared';
import { byteLight, linearLuminance } from './claddingInk.ts';

/** A colour in linear light. */
export type Linear = readonly [number, number, number];

/** A sheet of coats as its file holds it: `stride` bytes a texel, a share of 255 a coat. */
export interface CoatsImage {
  readonly width: number;
  readonly height: number;
  /** The row its stencilled figures start at: from there on every finish wears the paint. */
  readonly figuresFrom: number;
  readonly pixels: Uint8Array | Uint8ClampedArray;
  readonly stride: 3 | 4;
}

/** The two inks a navy's coats are mixed in, at any brightness: only their hue is read. */
export interface CoatInks {
  readonly ink: Linear;
  readonly rust: Linear;
}

/** A navy's two inks off its palette row: a navy with no second one rusts in its first. */
export function coatInks({
  primary,
  rust = primary,
}: {
  primary: number;
  rust?: number;
}): CoatInks {
  const linear = (hex: number): Linear => [
    byteLight((hex >> 16) & 255),
    byteLight((hex >> 8) & 255),
    byteLight(hex & 255),
  ];
  return { ink: linear(primary), rust: linear(rust) };
}

/** Linear light as an sRGB byte, by a table: a sheet is 1.5 million of them a finish. */
const STEPS = 8192;
const BYTE_OF = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => {
  const c = i / STEPS;
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
});
const byteOf = (light: number): number => BYTE_OF[Math.round(light * STEPS)]!;

/** An ink's hue at a luminance of 1, neutral where it has none. */
function hueOf([r, g, b]: Linear): Linear {
  const light = linearLuminance(r, g, b);
  return light > 0 ? [r / light, g / light, b / light] : [1, 1, 1];
}

/** A finish's bare plate in linear light, before any coat. */
export function barePlate({ LEVEL, INK, STAIN }: CoatFinish, inks: CoatInks): Linear {
  const [ink, rust] = [hueOf(inks.ink), hueOf(inks.rust)];
  const channel = (c: 0 | 1 | 2) => LEVEL * (1 + INK * (ink[c] - 1) + STAIN * (rust[c] - 1));
  return [channel(0), channel(1), channel(2)];
}

/**
 * What the paint keeps of its light with its hull's lamps out (#2309): enough to stand level with
 * the navy's black plate, the darkest it has, which is lit by the water and not by them.
 */
export const paintFloor = ({ PAINT, PANEL, FINISH }: NavyCoatLevels): number =>
  FINISH[PANEL]!.LEVEL / PAINT;

/** Fresh paint in full light, which a texel's alpha is a share of on a plate that holds a number. */
export const paintLight = ({ PAINT }: NavyCoatLevels, { ink }: CoatInks): Linear => {
  const [r, g, b] = hueOf(ink);
  return [r * PAINT, g * PAINT, b * PAINT];
};

/** Fill a finish's texture with its bare plate, for the frames before its sheet is read. */
export function layBare(finish: CoatFinish, inks: CoatInks, out: Uint8Array): void {
  const texel = Uint8Array.of(...barePlate(finish, inks).map(byteOf), finish.PAINTED ? 255 : 0);
  new Uint32Array(out.buffer, out.byteOffset, out.length / 4).fill(
    new Uint32Array(texel.buffer)[0]!
  );
}

/**
 * One finish under a sheet of coats, four bytes a texel, the sheet's first row first: its colour in
 * sRGB, and in the alpha what a number's paint gives of that, as a share of `paintLight`. A painted
 * finish is paint whole, and its alpha says so. Written into `out` where one is handed in, so a
 * texture already on the GPU keeps its buffer.
 */
export function mixCoats(
  image: CoatsImage,
  levels: NavyCoatLevels,
  finish: CoatFinish,
  inks: CoatInks,
  out: Uint8Array = new Uint8Array(image.width * image.height * 4)
): Uint8Array {
  const { width, height, figuresFrom, pixels, stride } = image;
  const bare = barePlate(finish, inks);
  const paint = paintLight(levels, inks);
  const rust = hueOf(inks.rust).map((c) => c * levels.RUST);
  const panel = barePlate(levels.FINISH[levels.PANEL]!, inks);
  const texels = width * height;
  for (let i = 0; i < texels; i++) {
    const figures = i >= figuresFrom * width;
    const light = (pixels[i * stride]! / 255) * STEPS;
    const holds = finish.PAINTED || figures ? 1 - pixels[i * stride + 2]! / 255 : 0;
    const rusted = Math.max(
      (pixels[i * stride + 1]! / 255) * finish.RUST,
      // The lip of a chip goes first, where the paint is lifting.
      levels.LIP * 4 * holds * (1 - holds)
    );
    const plate = figures && finish.PANELLED ? panel : bare;
    for (let c = 0; c < 3; c++) {
      const painted = plate[c]! + (paint[c]! - plate[c]!) * holds;
      out[i * 4 + c] = BYTE_OF[(light * (painted + (rust[c]! - painted) * rusted) + 0.5) | 0]!;
    }
    out[i * 4 + 3] = finish.PAINTED ? 255 : (255 * light * holds * (1 - rusted)) / STEPS + 0.5;
  }
  return out;
}
