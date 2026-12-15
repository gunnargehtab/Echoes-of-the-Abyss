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
 * finish's value; the sprite reads each pixel's, trim sheet included, and
 * bake.ts says where that parts the two.
 *
 * And how far over the register a pale finish is drawn (#2158, "A pale
 * finish stands over the register"): the conn view's alone, by the same
 * measure of pale.
 */
import type { Color } from 'three';

/**
 * TUNABLE — the share of its navy's ink a cladding wears, neutral at the same
 * luminance being the rest. Under 1 because the ink at full chroma is not a
 * surface: the recolour lifts every navy to one register (rosterModels.ts
 * `CLADDING_CEILING`), and a dark ink lifted there is a colour its palette
 * never held. The Directorate's wine `#7A1B2E` came out a signal red, which is
 * the owner's second remark of 13 December: every navy's strong colours read
 * too strong and somewhat artificial. In development with #2151's look, as
 * the three numbers below are: the owner has accepted no frame of it.
 */
export const INK_SHARE = 0.7;

/**
 * TUNABLE — the share a *pale* finish wears. Above 0 so a hull clad in alloy
 * alone still names its navy, and low enough that the Knights' alloy reads as
 * metal beside its crystal.
 */
export const INK_SHARE_PALE = 0.2;

/**
 * TUNABLE — where pale starts and where it is complete, as the linear
 * luminance of the finish's authored base colour. 0.55 sits just over the
 * Consortium's `hazard_amber` (0.510), the palest finish authored in its
 * navy's primary, so no navy's primary fades. 0.80 sits just under the two palest any
 * navy carries: the Knights' alloy (0.815) and the Commune's `spore_pod`
 * (0.821). claddingInk.test.ts holds both sentences to the approved models.
 *
 * The value is the finish's own and not its rank on the model, which is what
 * the register uses. The Directorate's brightest finish is its red at 0.051,
 * and a fade by rank greyed every shell it has; by its own value a name fades
 * alike on every hull of its navy (Block 2b, rule 3).
 */
export const PALE_FROM = 0.55;
export const PALE_TO = 0.8;

/**
 * TUNABLE — how far over the register a pale finish is drawn. The recolour
 * puts each model's brightest finish on `CLADDING_CEILING` whatever value it
 * was authored at, so alloy authored at 0.815 drew as bright as the
 * Directorate's red authored at 0.051: mid-grey steel, where the brief has it
 * pale. The owner picked 1.5 on 15 December 2026, on software frames, beside
 * 1 and 2. In development with #2158's look: the owner has accepted no frame
 * of it.
 */
export const PALE_LIFT = 1.5;

/** Rec. 709 luminance of linear channels, the measure every number here is in. */
export function linearLuminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** An sRGB byte in linear light: the chart's albedo maps are encoded, a mesh's factors are not. */
const LINEAR_OF_BYTE = Float32Array.from({ length: 256 }, (_, byte) => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** The linear luminance of an sRGB pixel, so a map's pixel and a mesh's material fade alike. */
export function byteLuminance(r: number, g: number, b: number): number {
  return linearLuminance(LINEAR_OF_BYTE[r]!, LINEAR_OF_BYTE[g]!, LINEAR_OF_BYTE[b]!);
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

/** The share of ink a finish wears: `INK_SHARE`, falling to `INK_SHARE_PALE` as it pales. */
export function inkShare(authored: number): number {
  return INK_SHARE + (INK_SHARE_PALE - INK_SHARE) * paleness(authored);
}

/**
 * What a finish's place on the register is multiplied by: 1, rising to
 * `PALE_LIFT` as it pales. By the finish's own value, as its share is, so a
 * name is lifted alike on every hull of its navy; where the register puts it
 * is still its rank on the model (rosterModels.ts `recolor`).
 */
export function paleLift(authored: number): number {
  return 1 + (PALE_LIFT - 1) * paleness(authored);
}

/**
 * Write a cladding colour into `out`: `ink`'s chromaticity for
 * `inkShare(authored)` of it and neutral for the rest, at linear luminance
 * `target`. Both halves are scaled to the target before they mix, and
 * luminance is linear, so the fade moves chroma and leaves the register where
 * the caller put it. Dividing the ink out by its own luminance is what keeps a
 * dark ink from darkening a navy (rosterModels.ts `recolor`). An ink with no
 * luminance has no chromaticity to give, and the cladding is neutral.
 */
export function claddingInk(out: Color, ink: Color, authored: number, target: number): Color {
  const lum = linearLuminance(ink.r, ink.g, ink.b);
  if (lum <= 0) return out.setScalar(target);
  const share = inkShare(authored);
  const k = (share * target) / lum;
  const grey = (1 - share) * target;
  return out.setRGB(ink.r * k + grey, ink.g * k + grey, ink.b * k + grey);
}
