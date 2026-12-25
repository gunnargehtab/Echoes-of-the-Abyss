/**
 * How much of its navy's ink a cladding material wears: gate 4's recolour,
 * the half that decides chroma (docs/asset-prompts-3d.md, Block 2b, "Chroma
 * falls as value rises").
 *
 * Until #2151 every material wore the ink whole, so a navy was one hue at
 * several values and nothing on it could read as metal. The owner sent the
 * Knights' pale-alloy pass back for it on 13 December 2026: an alloy body
 * drawn in `#8B5CF6` at the top of the register is the most violet thing on
 * the hull, where the brief has it the least. The rule is the owner's, and
 * holds for every navy: the brightest parts fade toward neutral.
 *
 * One curve for both renderers: the conn view's `recolor` (rosterModels.ts)
 * and the chart's sprite (bake.ts), which stands in for a model until it has
 * decoded and for a structure through its construction. The mesh reads a
 * finish off its material; the sprite reads each pixel's off the finish map,
 * the albedo drawn without the navy's trim sheet, so a sheet moves neither's
 * share (bake.ts `inkModelAlbedo`, #2158).
 *
 * And how far over the register a pale finish is drawn (#2158, "A pale
 * finish stands over the register"): the conn view's alone, by the same
 * measure of pale. A pale metal that is matte stands a step under it instead,
 * by its own metalness and roughness (#2255, "The Knights' hull finish").
 *
 * Value cannot tell grey plate from plate in its navy's colour, so a finish's
 * authored saturation is read too (#2158, "Grey plate wears less of the
 * ink"): the second thing of a model's colour that survives the recolour.
 *
 * The owner accepted all three on 17 December 2026, at both qualities, on the
 * named GPU's frames (#2154), so their eight numbers below are SPEC: each
 * section of Block 2b prints its own as a table, and claddingInk.test.ts
 * holds the tables and these constants together. The matte metal's joined them
 * on 23 December 2026 with the Knights' hulls (#2255), but for two limits no
 * accepted frame shows.
 */
import type { Color } from 'three';

/**
 * SPEC — the share of its navy's ink a cladding wears, neutral at the same
 * luminance being the rest. Under 1 because the ink at full chroma is not a
 * surface: the recolour lifts every navy to one register (rosterModels.ts
 * `CLADDING_CEILING`), and a dark ink lifted there is a colour its palette
 * never held. The Directorate's wine `#7A1B2E` came out a signal red, which is
 * the owner's second remark of 13 December: every navy's strong colours read
 * too strong and somewhat artificial.
 */
export const INK_SHARE = 0.7;

/**
 * SPEC — the share a *pale* finish wears. Above 0 so a hull clad in alloy
 * alone still names its navy, and low enough that the Knights' alloy reads as
 * metal beside its crystal.
 */
export const INK_SHARE_PALE = 0.2;

/**
 * SPEC — where pale starts and where it is complete, as the linear
 * luminance of the finish's authored base colour. 0.55 sits just over the
 * Consortium's `hazard_amber` (0.510), the palest finish authored in its
 * navy's primary, so no navy's primary fades. 0.80 sits just under the palest any
 * navy carries, the Knights' alloy (0.815). claddingInk.test.ts holds both sentences
 * to the approved models. The Commune's bone (0.539) stands just under the first on
 * purpose (#2280): it is pale beside its navy's skin and takes no lift.
 *
 * The value is the finish's own and not its rank on the model, which is what
 * the register uses. The Directorate's brightest finish was its red at 0.051 on
 * every hull until #2248, and on all but one of its structures until #2258: a
 * fade by rank greyed every shell it had, and by its own value a name fades alike
 * on every model of its navy (Block 2b, rule 3).
 */
export const PALE_FROM = 0.55;
export const PALE_TO = 0.8;

/**
 * SPEC — the share a *grey* finish wears. The Consortium's `iron_grey` is
 * plate, and at `INK_SHARE` it drew as amber as `hazard_amber` beside it: the
 * finding #2157 merged with. The owner picked 0.45 on 15 December 2026, on
 * software frames, beside 0.70 and 0.20; at 0.20 the Consortium's dome went
 * blue-grey, near the Knights' alloy.
 */
export const INK_SHARE_GREY = 0.45;

/**
 * SPEC — where grey starts and where it is complete, as the saturation of
 * the finish's authored base colour, (max − min) / max of its linear
 * channels. 0.40 sits just over every finish authored as a grey, the
 * Directorate's two steels (0.382) the most saturated of them. 0.65 sits
 * under every finish authored as a colour, the Commune's `bio_vein_unlit`
 * (0.699) the least saturated. claddingInk.test.ts holds both sentences to
 * the approved models, and the steels and near-blacks between the two.
 */
export const GREY_FROM = 0.65;
export const GREY_TO = 0.4;

/**
 * SPEC — how far over the register a pale finish is drawn. The recolour
 * puts each model's brightest finish on `CLADDING_CEILING` whatever value it
 * was authored at, so alloy authored at 0.815 drew as bright as the
 * Directorate's red authored at 0.051: mid-grey steel, where the brief has it
 * pale. The owner picked 1.5 on 15 December 2026, on software frames, beside
 * 1 and 2. No cladding is pale and polished since the Knights' yards took their
 * ships' finish (#2258), so what is left on it is a lamp's base, the Veil's haze.
 */
export const PALE_LIFT = 1.5;

/**
 * SPEC — where a pale *metal* stands once it is matte (#2255;
 * docs/asset-prompts-3d.md, "The Knights' hull finish"). `PALE_LIFT` is a mirror's: a polished alloy shows its value only
 * where it mirrors a light, so it was lifted to read as pale at all. A matte
 * plate shows its value from every side, and at 1.5 it glows all over, which
 * here is a noise no hull made. So it stands a step under the register, and the
 * edge ground along it stands where the mirror did (groundEdge.ts).
 */
export const MATTE_LIFT = 0.9;

/**
 * SPEC — the roughness at which a metal has stopped hiding its value in what
 * it mirrors: 0.74, the Knights' `satin_alloy`.
 */
export const MATTE_TO = 0.74;

/**
 * TUNABLE — the roughness up to which a metal still hides it, and the metalness
 * a finish is a metal from. What is no metal hid nothing, so the haze the
 * Commune's Veil wears keeps the lift the owner accepted, as rough as it is. No
 * approved model carries a pale finish near either limit, so no accepted frame
 * shows one: claddingInk.test.ts holds every pale finish to one side or the
 * other.
 */
export const MATTE_FROM = 0.5;
export const METAL_FROM = 0.2;

/** Rec. 709 luminance of linear channels, the measure every number here is in. */
export function linearLuminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** An sRGB byte in linear light: the chart's albedo maps are encoded, a mesh's factors are not. */
const LINEAR_OF_BYTE = Float32Array.from({ length: 256 }, (_, byte) => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** One sRGB byte in linear light. */
export const byteLight = (byte: number): number => LINEAR_OF_BYTE[byte]!;

/** The linear luminance of an sRGB pixel, so a map's pixel and a mesh's material fade alike. */
export function byteLuminance(r: number, g: number, b: number): number {
  return linearLuminance(LINEAR_OF_BYTE[r]!, LINEAR_OF_BYTE[g]!, LINEAR_OF_BYTE[b]!);
}

/**
 * How far linear channels stand off grey: (max − min) / max, 0 for a grey
 * and for black, which has no hue to keep. A ratio, so a grey trim sheet
 * multiplied over a finish leaves it where it was, as it does not leave the
 * value, until the product is rounded to a byte: on a dark finish that moves
 * it. So the chart's sprite reads both off the finish map, where no sheet is
 * drawn (bake.ts).
 */
export function linearSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  return max > 0 ? (max - Math.min(r, g, b)) / max : 0;
}

/** The saturation of an sRGB pixel in linear light, as the mesh reads its material's. */
export function byteSaturation(r: number, g: number, b: number): number {
  return linearSaturation(LINEAR_OF_BYTE[r]!, LINEAR_OF_BYTE[g]!, LINEAR_OF_BYTE[b]!);
}

/**
 * How pale a finish is, by the linear luminance it was authored at: 0 up to
 * `PALE_FROM`, 1 from `PALE_TO`, and a smoothstep between so no finish sits
 * on a kink. One measure for the ink a finish gives up and the value it
 * gains, so the two cannot part.
 */
function paleness(authored: number): number {
  const t = Math.min(1, Math.max(0, (authored - PALE_FROM) / (PALE_TO - PALE_FROM)));
  return t * t * (3 - 2 * t);
}

/** How grey a finish is, by its authored saturation: 0 from `GREY_FROM`, 1 up to `GREY_TO`. */
function greyness(saturation: number): number {
  const t = Math.min(1, Math.max(0, (GREY_FROM - saturation) / (GREY_FROM - GREY_TO)));
  return t * t * (3 - 2 * t);
}

/**
 * The share of ink a finish wears, by the linear luminance and the
 * saturation it was authored at: `INK_SHARE`, falling to `INK_SHARE_PALE` as
 * it pales and to `INK_SHARE_GREY` as it greys, and the lesser of the two
 * where it is both. The lesser and not their product: pale alloy is a grey
 * too, and the product would take it under the 0.20 the owner picked for it.
 */
export function inkShare(authored: number, saturation: number): number {
  const pale = INK_SHARE + (INK_SHARE_PALE - INK_SHARE) * paleness(authored);
  const grey = INK_SHARE + (INK_SHARE_GREY - INK_SHARE) * greyness(saturation);
  return Math.min(pale, grey);
}

/** How matte a metal is: 0 up to `MATTE_FROM` of roughness, 1 from `MATTE_TO`, eased between, and 0 for what is no metal. */
function matteness(metalness: number, roughness: number): number {
  if (metalness < METAL_FROM) return 0;
  const t = Math.min(1, Math.max(0, (roughness - MATTE_FROM) / (MATTE_TO - MATTE_FROM)));
  return t * t * (3 - 2 * t);
}

/**
 * What a finish's place on the register is multiplied by: 1, going to
 * `PALE_LIFT` as it pales, or to `MATTE_LIFT` where it is a matte metal. By the
 * finish's own value, metalness and roughness, so a name is lifted alike on
 * every hull of its navy; where the register puts it is still its rank on the
 * model (rosterModels.ts `recolor`).
 */
export function paleLift(authored: number, metalness: number, roughness: number): number {
  const lift = PALE_LIFT + (MATTE_LIFT - PALE_LIFT) * matteness(metalness, roughness);
  return 1 + (lift - 1) * paleness(authored);
}

/**
 * Write a cladding colour into `out`: `ink`'s chromaticity for
 * `inkShare(authored, saturation)` of it and neutral for the rest, at linear
 * luminance `target`. Both halves are scaled to the target before they mix, and
 * luminance is linear, so the fade moves chroma and leaves the register where
 * the caller put it. Dividing the ink out by its own luminance is what keeps a
 * dark ink from darkening a navy (rosterModels.ts `recolor`). An ink with no
 * luminance has no chromaticity to give, and the cladding is neutral.
 */
export function claddingInk(
  out: Color,
  ink: Color,
  authored: number,
  saturation: number,
  target: number
): Color {
  const lum = linearLuminance(ink.r, ink.g, ink.b);
  if (lum <= 0) return out.setScalar(target);
  const share = inkShare(authored, saturation);
  const k = (share * target) / lum;
  const grey = (1 - share) * target;
  return out.setRGB(ink.r * k + grey, ink.g * k + grey, ink.b * k + grey);
}
