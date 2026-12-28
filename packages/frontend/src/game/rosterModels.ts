/**
 * The approved roster models, loaded for the conn view — Phase 2 of
 * docs/three-layer-ocean.md.
 *
 * The GLBs in docs/concept-art/models/ are the pipeline of record's approved
 * output (graphics-standards.md): hull-intake validated their metre scale and
 * length-on-X, and the offline map bake has been rendering the chart's sprites
 * from them all along. This module is the runtime door to the same files —
 * Vite serves them straight from the docs tree, so there is no second copy to
 * drift.
 *
 * Two gates are enforced here, at material level, because a mesh must obey the
 * same laws the sprite bake obeys:
 *
 * - **Gate 4 — hue belongs to the faction constant.** Models are dressed in a
 *   faction's palette for generation, so their hue is not shippable. Each
 *   material keeps only the *ratio* it holds to the model's brightest one
 *   (this hull's panel against its ridge) and is recoloured in the owning
 *   faction's primary, less of it where its finish was authored pale or
 *   grey (claddingInk.ts); lamps keep their placement and their approved strength
 *   and are recoloured to the faction glow — the same law bake.ts applies to
 *   the 2D maps, so the chart and the conn view cannot drift into
 *   different-looking navies. Recolouring reads the active palette, so the
 *   colour-vision palettes (ui-ux.md §11) reach the meshes too.
 *
 *   What the ink does *not* set is how bright a navy is. Hue is the faction's
 *   and brightness is the renderer's, and the register every model is put on
 *   is `CLADDING_CEILING` — without which a navy inked dark rendered dark. A
 *   finish authored pale stands off it: over it, or a step under where it is a
 *   matte metal (claddingInk.ts `paleLift`). One under a dark trim sheet stands
 *   over it by what the sheet takes (`TRIM_SHEET.LIFT`), and a yard's by what a
 *   base in its navy's dark paint needs (`YARD_LIFT`). The rock a yard stands on
 *   is drawn under the yard (`GROUND_LIFT`).
 * - **Gate 3 — glow encodes loudness.** A model's resting light budget was
 *   approved at intake against its SIG band; at runtime that resting strength
 *   is modulated by the hull's *live* SIG along the spec curve's exponent
 *   (E(SIG) = 0.45·e^(SIG/14), graphics-standards.md — the ratio needs only
 *   the e-folding, so 0.45 cancels). A hull running silent goes dark; a hull
 *   firing flares. The renderer showing it is new; the rule is not. The
 *   Consortium's paint wears its lamps' hue, so it is lit by them and dims
 *   with them under a hull's rest (#2309).
 *
 * What this module hands the view is a template and an instance of it; what
 * draws them is rosterBatches.ts, one `InstancedMesh` per template material
 * (#1079).
 */

import {
  Box3,
  BufferGeometry,
  Color,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  Faction,
  GROUND_LIFT,
  StructureKind,
  structureStatsFor,
  TRIM_SHEET,
  UnitKind,
  YARD_LIFT,
} from '@echoes/shared';
import { ACTIVE_PALETTE, type Palette } from './palette.ts';
import { HULL_LENGTH_M } from './silhouettes.ts';
import { glowFactor } from './glow.ts';
import { claddingInk, linearSaturation, paleLift } from './claddingInk.ts';
import { inkLamp } from './lampInk.ts';
import { DREAM_LOOP, installDreamLamp, installDreamSteel } from './dreamLoop.ts';
import { installHullSurface, type WorldLook } from './tutorialLook.ts';
import {
  installInstanceGlow,
  installLampLitPaint,
  keepGlowOutsideToneMapping,
} from './modelLighting.ts';
import { coatInks, paintFloor, paintLight } from './coats.ts';
import { coatSheet, trimSheet } from './trimSheets.ts';
import { installNavySurface, type NavySurface } from './navySurface.ts';
import { navyEdge, navySurface, navyYardSize } from './navySurfaces.ts';
import type { NavyEdge } from './navySurfaces.generated.ts';
import { groundEdges, installGroundEdge } from './groundEdge.ts';
import { installHullLight } from './hullLight.ts';
import { NO_CASTER } from './searchlights.ts';
import { bakeTransform } from './bakeTransform.ts';
import { structureLamp } from './structureLamp.ts';
import { hullLampSeats, type HullLampSeats } from './hullLampSeats.ts';

/**
 * TUNABLE — the linear diffuse luminance a model's *brightest* cladding
 * material renders at under the shared light rig. Every other material on the
 * model keeps its ratio to that one, floored at `CLADDING_FLOOR`.
 *
 * Normalising rather than lifting is the argument environmentModels.ts already
 * makes for props, and it repairs two faults the old ×1.5 lift could not.
 *
 * An export's *absolute* darkness is arbitrary: across the approved roster the
 * brightest cladding material spanned 0.05 linear (the Directorate's red, the
 * last of it on its structures until #2258) to 0.82 (the Knights' `satin_alloy`),
 * because each design brief was honoured on its own terms and nothing ever
 * compared two of them.
 * Lifting all of them by one factor keeps that spread; normalising deletes it.
 *
 * Worse, the faction ink's own luminance used to multiply straight into the
 * result — `primary × value` — so a navy inked in a dark colour rendered dark.
 * The Directorate's `#7A1B2E` is 0.051 linear against the Consortium's
 * `#F2B233` at 0.510, and its hulls came out at 0.0002–0.004: a tenth of the
 * seabed they sat on, and a black smudge at every zoom. Hue is the ink's
 * (gate 4); brightness never was. Both navies now land on this number, which
 * is also what makes the colour-vision palettes safe — `DEUTERANOPIA` re-inks
 * the Directorate to `#5E3A0F`, a different luminance again.
 *
 * The value sits above `ENV_LUMINANCE_CEILING` by exactly the floor below —
 * 0.16 × 0.42 = 0.067 against the props' 0.06 — which is the ordering
 * environmentModels.ts documents and could not previously satisfy.
 *
 * Three kinds of finish are drawn over it. One authored pale and polished is, by
 * `paleLift` (#2158). A register that lands every model's brightest finish on
 * one number cannot tell alloy from a dark navy's best red, and the Knights'
 * alloy drew as mid-grey steel. A matte one needs no lift to read as pale, and
 * stands a step under it (#2255). One under a trim sheet that is mostly shade
 * is, by what its navy says the sheet takes back (`TRIM_SHEET.LIFT`, #2280).
 * And a yard's is, where its navy's ships are too dark for a base (`YARD_LIFT`,
 * #2258).
 */
export const CLADDING_CEILING = 0.16;

/**
 * TUNABLE — how far below the ceiling a model's *darkest* cladding may sit, as
 * a fraction of it. Transcribes the compression bake.ts applies to the 2D maps
 * (`v = 0.22 + 0.3·luma`, a range that bottoms out at 0.42 of its top).
 *
 * There is one lighting model in this game and the conn view does not get a
 * second: without the floor a 50:1 spread inside a single export — the Hadron
 * foundry's `satin_alloy` against its `satin_steel` — renders half a structure
 * as a hole, which is what a ratio-preserving normalisation alone would do.
 *
 * One finish is drawn under it, and under the props, the rock the Directorate's
 * Vent Tap stands on (`GROUND_LIFT`, #2258). It reads as ground, on a contact's
 * yard as on an own one, and the shells, pipes and lamps on it are over both.
 */
const CLADDING_FLOOR = 0.42;

/**
 * Every approved model, keyed by its docs filename. Lazy URLs: the build
 * carries all of them, a match fetches only the hulls it actually shows.
 * The pattern also matches the `env-*.glb` environment props, harmlessly —
 * lookup is by roster slug, so those files are simply never asked for here;
 * environmentModels.ts holds its own prefix-filtered glob.
 */
const MODEL_URLS = import.meta.glob<string>('../../../../docs/concept-art/models/*.glb', {
  query: '?url',
  import: 'default',
});

/** The glob keyed by filename, so lookup does not depend on how the bundler
 * spells the rest of the path. */
const MODEL_BY_FILE = new Map<string, () => Promise<string>>(
  Object.entries(MODEL_URLS).map(([path, load]) => [path.slice(path.lastIndexOf('/') + 1), load])
);

const UNIT_SLUG: Record<UnitKind, string> = {
  [UnitKind.LightScout]: 'light-scout',
  [UnitKind.Corvette]: 'corvette',
  [UnitKind.Cruiser]: 'cruiser',
  [UnitKind.AbyssalSubmersible]: 'abyssal-submersible',
  // The Chorister carries no faction lock, so a navy rendering for one
  // resolves chorister-<its faction>.glb — the Submersible's rule. All four
  // variants exist. A navy whose variant is missing stays on the recoloured
  // sprite (graphics-standards.md, gate 1), and rosterScale.test.mjs lists
  // every such pair with its issue (#1442).
  [UnitKind.Chorister]: 'chorister',
  [UnitKind.Clarion]: 'clarion',
  [UnitKind.Harvester]: 'harvester',
  // The rung's roster (#461), approved in #466 — one model per hull, since
  // each is one navy's and never another's.
  [UnitKind.Tender]: 'tender',
  [UnitKind.Bulwark]: 'bulwark',
  [UnitKind.Spinner]: 'spinner',
  [UnitKind.Sower]: 'sower',
  [UnitKind.Precentor]: 'precentor',
  [UnitKind.Dredge]: 'dredge',
  [UnitKind.Cantus]: 'cantus',
  [UnitKind.Reciter]: 'reciter',
  // The transports (#501), script-built in #783: one model a navy. The
  // Verger's three other-navy variants (#1438) are dormant since #1582 locked
  // it to the Directorate (docs/models-plan.md §3.4).
  [UnitKind.Freighter]: 'freighter',
  [UnitKind.Drifter]: 'drifter',
  [UnitKind.Verger]: 'verger',
  [UnitKind.Antiphon]: 'antiphon',
  // The scouts (#506), script-built in #784: one model a navy. The Acolyte's
  // other-navy variants (#1439) are dormant, as the Verger's are.
  [UnitKind.Beacon]: 'beacon',
  [UnitKind.Glider]: 'glider',
  [UnitKind.Acolyte]: 'acolyte',
  [UnitKind.Herald]: 'herald',
  // The ordnance hulls (#507), script-built in #785: one model a navy. The
  // Thurible's other-navy variants (#1440) are dormant, as the Verger's are.
  [UnitKind.Broadside]: 'broadside',
  [UnitKind.Weaver]: 'weaver',
  [UnitKind.Thurible]: 'thurible',
  [UnitKind.Lance]: 'lance',
  // The siege hulls (#508), script-built in #786: one model a navy. The
  // Lure's other-navy variants (#1441) are dormant, as the Verger's are.
  [UnitKind.Furnace]: 'furnace',
  [UnitKind.Blight]: 'blight',
  [UnitKind.Lure]: 'lure',
  [UnitKind.Tocsin]: 'tocsin',
  // The line hulls and the anchor (#509), script-built in #787: one model a
  // kind, all three faction-locked, so none takes the Chorister's rule and no
  // navy resolves a variant that does not exist.
  [UnitKind.Caisson]: 'caisson',
  [UnitKind.Reed]: 'reed',
  [UnitKind.Bower]: 'bower',
  // The mid-tier (#531): one model a kind, both faction-locked, so no navy
  // resolves a variant that does not exist.
  [UnitKind.Derrick]: 'derrick',
  [UnitKind.Responsory]: 'responsory',
  // The carriers and their craft (#838), script-built in #840: one pair a
  // navy. All eight are faction-locked, so none takes the Chorister's rule and
  // no navy resolves a variant that does not exist.
  [UnitKind.Gantry]: 'gantry',
  [UnitKind.Rootstock]: 'rootstock',
  [UnitKind.Succentor]: 'succentor',
  [UnitKind.Offertory]: 'offertory',
  [UnitKind.Spark]: 'spark',
  [UnitKind.Runner]: 'runner',
  [UnitKind.Treble]: 'treble',
  [UnitKind.Versicle]: 'versicle',
};

/** Every structure kind has an approved model since the Bio-Reactor (#788),
 * so this is a total map and not a Partial: a structure kind added without a
 * slug is a compile error here rather than a silent fall through to the
 * procedural architecture bake in `structureTextures.ts`, which stays as the
 * loading fallback. */
const STRUCTURE_SLUG: Record<StructureKind, string> = {
  [StructureKind.Bastion]: 'bastion',
  [StructureKind.Refinery]: 'refinery',
  [StructureKind.Foundry]: 'foundry',
  [StructureKind.SentinelTurret]: 'sentinel-turret',
  [StructureKind.BaffleBarge]: 'baffle-barge',
  [StructureKind.Cantor]: 'cantor',
  [StructureKind.SoundingSpire]: 'sounding-spire',
  [StructureKind.SporeVeil]: 'spore-veil',
  [StructureKind.Slipway]: 'slipway',
  [StructureKind.VentTap]: 'vent-tap',
  [StructureKind.BioReactor]: 'bio-reactor',
};

const FACTION_SLUG: Record<Faction, string> = {
  [Faction.Bathyarch]: 'bathyarch',
  [Faction.Pelagia]: 'pelagia',
  [Faction.Directorate]: 'directorate',
  [Faction.Hadron]: 'hadron',
};

export type RosterModelKey =
  { unit: UnitKind; faction: Faction } | { structure: StructureKind; faction: Faction };

/** The committed file a key resolves, without its `.glb`. Exported for the
 * test that holds every roster model to intake's scale. */
export function slugFor(key: RosterModelKey): string {
  const base = 'unit' in key ? UNIT_SLUG[key.unit] : STRUCTURE_SLUG[key.structure];
  return `${base}-${FACTION_SLUG[key.faction]}`;
}

/** A lamp material and the resting strength intake approved for it. */
export interface Emissive {
  material: MeshStandardMaterial;
  restIntensity: number;
}

/**
 * One entity's own copy of a model. Its `root` is a transform the view moves
 * and rosterBatches.ts reads, never added to a scene: the batch draws it, and
 * its meshes are where the lamp halo and the lamp reading find its lamps.
 */
export interface RosterModelInstance {
  root: Group;
  /** The template it was cloned from, which is the batch that draws it. */
  template: Template;
  /** Every lamp material, shared with the template, with its resting strength. */
  emissives: readonly Emissive[];
  /**
   * Gate 3's factor on every lamp's resting strength at this hull's live SIG
   * (`applyLiveGlow`), which the batch hands the lamp shader per instance, and
   * the paint those lamps light (`installLampLitPaint`).
   */
  glow: number;
  /**
   * Its id among the casters while a batch draws it, or `NO_CASTER`
   * (`RosterBatches.attach` names it). The batch hands it to the High
   * quality's cladding (`CASTER_ATTRIBUTE`), and a searchlight's shadow map
   * holds it, so a model's own shadow never falls on itself (#1928).
   */
  caster: number;
  /**
   * How much of it is drawn, 1 whole and 0 gone. Only a wreck's batch reads it
   * (`RosterBatches.wreck`, hullWreck.ts): a living model is always whole.
   */
  left: number;
  /** Extents of the recoloured template, metres, after centring. */
  lengthM: number;
  beamM: number;
  heightM: number;
  /** How far from `root` its farthest part can stand, metres at `baseScale` (`Template.boundM`). */
  boundM: number;
  /**
   * The canonicalisation's own scale, already applied to `root`. A caller that
   * wants to draw the hull off true scale — the far-zoom readability factor
   * (readability.ts) is the only one — must multiply *this*, not read
   * `root.scale`, which it is itself about to overwrite.
   */
  baseScale: number;
  /**
   * How far the model's ground, its own y 0, sits under `root`'s origin,
   * metres at `baseScale`. Intake centres a model on its box, which is where a
   * hull hangs; a structure stands on its ground instead (`standingY`, #955).
   */
  groundM: number;
}

/** A slug's recoloured, canonicalised model, which every instance clones. */
export interface Template {
  root: Group;
  /**
   * Its lamp materials, shaded once for every instance: the curve keeps off
   * their glow, and each instance's own factor scales it (modelLighting.ts).
   */
  emissives: readonly Emissive[];
  /**
   * The cladding the High quality's world pass draws and lights
   * (`highVariant`): every opaque material that is no lamp. Empty on the
   * template Low draws, whose every part stays on the canvas.
   */
  world: ReadonlySet<Material>;
  /** Outboard lip of a named approach light, in root-local space, on High only. */
  structureLamp: Vector3 | null;
  /**
   * Where each searchlight of a hull leaves the lamp its model draws for it,
   * in root-local space, on High only (hullLampSeats.ts; #2177). Null on a
   * structure and on the template Low draws, which throws no beam.
   */
  hullLamps: HullLampSeats | null;
  lengthM: number;
  beamM: number;
  heightM: number;
  /**
   * The point of the merged geometry that stands at the entity's own depth: a
   * hull's middle, a structure's foot. High's rig falls with the water over it
   * (hullLight.ts).
   */
  seat: Vector3;
  /**
   * A sphere about `root` that holds every vertex, metres at `baseScale`:
   * half the diagonal of the box the model is centred on, which is the loose
   * box of its parts and so holds the tighter one its extents measure. Half
   * the extents' own diagonal fell 1.25 m short on one committed model.
   */
  boundM: number;
  baseScale: number;
  groundM: number;
}

/**
 * Where a structure's `root` goes so the model stands on its depth
 * (docs/art-direction.md "A structure stands on its depth"): its own y 0 at
 * `depthY`, or on the seabed where the seabed is higher, rising from there at
 * whatever scale it is drawn. A hull is a point in the water and hangs by its
 * centre. Hung the same way, a 133 m Refinery reached 300 m of drawn depth
 * under the depth it was built at, since depth draws at 0.22 and the model
 * true, and on a floor shallower than about 900 m its lower half was
 * underground (#955).
 *
 * The y 0 and not the lowest vertex: 24 of the 32 committed structures sink
 * an anchor, a root or a footing under their y 0 on purpose, the Baffle
 * Barge's anchor blocks 76 m of it, and a model stood on its lowest point
 * would hang all of them clear of the floor they grip.
 */
export function standingY(
  groundM: number,
  drawScale: number,
  depthY: number,
  groundY: number
): number {
  return Math.max(depthY, groundY) + groundM * drawScale;
}

const loader = new GLTFLoader();
/** Parsed scenes per URL — fetched and decoded once, whatever the palette. */
const parsed = new Map<string, Promise<Group>>();
/** Recoloured templates per slug + palette; null marks "still loading". */
const templates = new Map<string, Template | null>();

function luminance(color: Color): number {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
}

/**
 * Gate 4, applied in place: keep the *ratio* between the model's materials,
 * replace their hue with the faction's inks from the active palette, and set
 * the absolute register here rather than inheriting the export's or the ink's.
 * Metalness and roughness are the designed surface and stay the model's own.
 *
 * Both passes divide the ink out by its own luminance before scaling to the
 * target, so what the ink contributes is its chromaticity and nothing else. A
 * dark ink no longer darkens a navy — see `CLADDING_CEILING`. How much of
 * that chromaticity a cladding wears is `claddingInk`'s, by the value and
 * the saturation the finish was authored at: a navy's pale finishes fade
 * toward neutral (#2151) and stand off the register by `paleLift`, and its
 * grey plate wears less of the ink than its coloured plate (#2158).
 *
 * Emissive is treated differently from cladding on purpose. A lamp's resting
 * strength was approved at intake against the hull's SIG band (gate 3), so it
 * is preserved exactly up to white: the correction goes into
 * `emissiveIntensity`, which is where `applyLiveGlow` already reads the
 * resting value from, and the emitted luminance comes out as the model's own.
 * Past white, gate 3's lamp core holds the rest at white along the ink
 * (`lampCoreRest`, through lampInk.ts), worked out here because the ink is this palette's; the
 * export's own value stays on `userData.exportIntensity` for the lamp reading.
 * Recolouring it to the glow ink's chromaticity keeps the emissive colour
 * inside gamut, which writing the scaled ink straight into `emissive` would
 * not — the Directorate's `#C2465E` normalised to unit luminance clips its red
 * channel past 3.
 */
function recolor(
  root: Group,
  faction: Faction,
  look: WorldLook,
  palette: Palette,
  yard: boolean
): void {
  const ink = palette.faction[faction];
  const primary = new Color(ink.primary);
  const glow = new Color(ink.glow);

  // Deduplicated: parts that shared a glTF material share one clone, and a
  // per-mesh walk would otherwise recolour that clone once per part — each
  // pass reading the value the pass before it wrote.
  const materials = new Set<MeshStandardMaterial>();
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      if (material instanceof MeshStandardMaterial) materials.add(material);
    }
  });

  const brightest = Math.max(0, ...[...materials].map((material) => luminance(material.color)));
  for (const material of materials) {
    const sheet: unknown = material.userData.trim;
    // Under a sheet of coats a finish is mixed whole, plate, paint and rust, at a level of its own
    // (#2296): the texture is its colour, and nothing is left for `color` to say.
    const coats =
      typeof sheet === 'string' ? coatSheet(sheet, material.name, faction, palette) : null;
    if (coats !== null) {
      material.color.setScalar(1);
      material.map = coats;
      if (DREAM_LOOP && look === 'standard') installDreamSteel(material);
      // Painted gear, and a number on any plate, is lit by the hull's own lamps (#2309). After the
      // Dream Loop's hook, which replaces rather than chains.
      const levels = TRIM_SHEET.COATS[sheet as string]!;
      const gear = levels.FINISH[material.name]!.PAINTED;
      installLampLitPaint(
        material,
        paintFloor(levels),
        gear ? undefined : paintLight(levels, coatInks(ink))
      );
      continue;
    }
    // A flat-coloured export has no ratios to keep, so every material takes
    // the ceiling rather than collapsing onto the floor. The register is by
    // rank on this model; the fade and the pale lift are by the finish's own
    // value, and grey plate's share by its own saturation.
    const authored = luminance(material.color);
    const { r, g, b } = material.color;
    const ratio = brightest > 0 ? authored / brightest : 1;
    const register = CLADDING_CEILING * (CLADDING_FLOOR + (1 - CLADDING_FLOOR) * ratio);
    // A dark sheet takes the finish down, so the finish stands over the
    // register by what its navy says the sheet takes (#2280).
    const lift = typeof sheet === 'string' ? (TRIM_SHEET.LIFT[sheet] ?? 1) : 1;
    // A yard's cladding stands over its ships' by what its navy says a base needs (#2258), and
    // glass the block lights only later is cladding here. Its lit lamps do not: a lamp is a
    // loudness, and its glass is the ships'. The rock it stands on is drawn darker than the yard,
    // so that the pool its own flood throws there stands about level with its lit mouth.
    const level = (YARD_LIFT[faction] ?? 1) * (GROUND_LIFT[material.name] ?? 1);
    const base = yard && !isLamp(material) ? level : 1;
    claddingInk(
      material.color,
      primary,
      authored,
      linearSaturation(r, g, b),
      register * paleLift(authored, material.metalness, material.roughness) * lift * base
    );
    inkLamp(material, glow);
    // A material the script laid out for its navy's trim sheet takes the
    // sheet here, under the ink: grey, so hue stays the palette's (#1005).
    if (typeof sheet === 'string') material.map = trimSheet(sheet);
    if (DREAM_LOOP && look === 'standard') installDreamSteel(material);
  }
}

/**
 * Collapse a model's part tree into one mesh per material. The design exports
 * carry each greeble as its own node — the scout alone is 32 primitives over
 * five materials — and a per-part draw call across a whole navy is where the
 * frame budget would go. Bucketing by material keeps the recoloured look
 * identical while a hull costs as many draws as it has materials. A bucket
 * whose geometries refuse to merge (mismatched attributes) keeps its parts —
 * correctness over the draw count. Exported for environmentModels.ts, whose
 * props obey the same law before they are instanced.
 *
 * `eachPart` sees every part's own geometry once its transform is baked and
 * before it is merged away, which is the last moment a part can be told from
 * its neighbours: the High template finds its creases there (#2255). It answers
 * the geometry to merge, the one it was given or another in its place.
 */
export type EachPart = (geometry: BufferGeometry, material: Material) => BufferGeometry;
export function mergeByMaterial(root: Group, eachPart?: EachPart): Group {
  root.updateMatrixWorld(true);
  const buckets = new Map<Material, BufferGeometry[]>();
  const unmergeable: Mesh[] = [];
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    if (Array.isArray(child.material)) {
      // Multi-material meshes use geometry groups the merge would discard.
      unmergeable.push(child);
      return;
    }
    const baked = (child.geometry as BufferGeometry).clone();
    bakeTransform(baked, child.matrixWorld);
    const geometry = eachPart?.(baked, child.material) ?? baked;
    const bucket = buckets.get(child.material);
    if (bucket === undefined) buckets.set(child.material, [geometry]);
    else bucket.push(geometry);
  });
  const merged = new Group();
  for (const [material, geometries] of buckets) {
    // Claude Design's exporter indexes the primitives it built from three's
    // parametric geometries and leaves the hand-built ones flat, and
    // mergeGeometries refuses a bucket that mixes the two. Flattening the
    // indexed minority costs a little vertex memory once per template;
    // keeping the parts would cost a draw call per part per instance batch.
    if (geometries.some((g) => g.index !== null) && geometries.some((g) => g.index === null)) {
      for (let i = 0; i < geometries.length; i++) {
        if (geometries[i]!.index !== null) geometries[i] = geometries[i]!.toNonIndexed();
      }
    }
    const geometry = geometries.length === 1 ? geometries[0]! : mergeGeometries(geometries);
    if (geometry === null) {
      for (const g of geometries) merged.add(new Mesh(g, material));
    } else {
      merged.add(new Mesh(geometry, material));
    }
  }
  for (const mesh of unmergeable) {
    const kept = new Mesh(mesh.geometry, mesh.material);
    kept.applyMatrix4(mesh.matrixWorld);
    merged.add(kept);
  }
  return merged;
}

/** The design length a model is held to, exactly as the offline bake holds
 * it (tools/hull-maps/build.mjs): hulls to HULL_LENGTH_M, structures to their
 * footprint diameter. */
function designLengthM(key: RosterModelKey): number {
  return 'unit' in key ? HULL_LENGTH_M[key.unit] : structureStatsFor(key.structure).radiusM * 2;
}

/**
 * The intake harness's canonicalisation, replicated exactly
 * (.claude/skills/hull-intake/scripts/page.html): length runs along X, and an
 * export whose Z footprint is longer gets yawed onto X; then the model is
 * scaled so its length IS the design length — the exports are not metre-true
 * (the Bastion arrives fifty times under scale), and the offline maps were
 * always rendered through this same correction, which is why the chart never
 * showed it. Centre last, so yaw and scale are inside the measurement.
 *
 * Every measure is intake's: three's loose `Box3.setFromObject`, each part's
 * own box through its transform, over the parts as the file delivers them. So
 * it is taken before `mergeByMaterial`, which bakes those transforms into the
 * vertices and turns the same call into the vertex extent — tighter wherever a
 * part is yawed or leaned. Until #882 that drew the Pelagia Spore Veil 1.145×
 * the size intake reviewed, as environmentModels.ts `propFootprint` found for
 * props (#876). The extents returned are the merged vertices', which is what
 * draws. `groundM` is where the file's own y 0 lands after the same yaw, scale
 * and centring; a yaw is about Y, so it leaves the ground where it was.
 */
function normalise(
  scene: Group,
  key: RosterModelKey,
  high: boolean,
  eachPart?: EachPart
): Omit<Template, 'emissives' | 'world'> {
  const raw = new Box3().setFromObject(scene).getSize(new Vector3());
  if (raw.z > raw.x) scene.rotation.y = Math.PI / 2;

  const yawed = new Group();
  yawed.add(scene);
  const parts = new Box3().setFromObject(yawed);
  const partsSize = parts.getSize(new Vector3());
  const scale = partsSize.x > 0 ? designLengthM(key) / partsSize.x : 1;
  const centre = parts.getCenter(new Vector3());
  const lamp =
    high && 'structure' in key ? structureLamp(yawed, centre, key.structure, key.faction) : null;
  const hullLamps = high && 'unit' in key ? hullLampSeats(yawed, centre, slugFor(key)) : null;

  const merged = mergeByMaterial(yawed, eachPart);
  const drawn = new Box3().setFromObject(merged, true).getSize(new Vector3());
  merged.position.sub(centre);

  const root = new Group();
  root.add(merged);
  root.scale.setScalar(scale);
  return {
    root,
    structureLamp: lamp,
    hullLamps,
    lengthM: drawn.x * scale,
    beamM: drawn.z * scale,
    heightM: drawn.y * scale,
    seat: 'structure' in key ? new Vector3(centre.x, 0, centre.z) : centre.clone(),
    boundM: (partsSize.length() / 2) * scale,
    baseScale: scale,
    groundM: centre.y * scale,
  };
}

/**
 * One slug's template from its parsed file, in the active palette. Exported for
 * the test that holds every committed roster model to intake's scale; the
 * parsed scene itself is left untouched.
 */
export function buildTemplate(
  raw: Group,
  key: RosterModelKey,
  look: WorldLook = 'standard',
  palette: Palette = ACTIVE_PALETTE,
  high = false
): Template {
  // Clone before recolouring: the parse cache stays hue-neutral so a
  // palette switch can recolour fresh rather than compounding tints.
  const copy = raw.clone(true);
  // Clone materials through an identity map: parts sharing a glTF
  // material must keep sharing its clone, or mergeByMaterial sees one
  // bucket per part and the whole draw-call collapse silently fails.
  const materialClones = new Map<Material, Material>();
  const cloneOf = (material: Material): Material => {
    let clone = materialClones.get(material);
    if (clone === undefined) {
      clone = material.clone();
      materialClones.set(material, clone);
    }
    return clone;
  };
  copy.traverse((child) => {
    if (child instanceof Mesh) {
      child.material = Array.isArray(child.material)
        ? child.material.map(cloneOf)
        : cloneOf(child.material);
    }
  });
  recolor(copy, key.faction, look, palette, 'structure' in key);
  // The High quality's template alone: which cladding wears which surface, and
  // which wears a ground edge. That one is found before the parts are merged,
  // since a part knows its own creases and a merged buffer does not (#2255).
  // A yard as broad as the Bastion lays both larger than a ship does (#2258).
  // Low passes nothing, and its geometry is what it always was.
  const surfaces = new Map<Material, NavySurface>();
  const edges = new Map<Material, NavyEdge>();
  if (high) {
    const navy = FACTION_SLUG[key.faction];
    const size = navyYardSize(slugFor(key));
    for (const material of materialClones.values()) {
      if (!isCladding(material)) continue;
      const edge = navyEdge(navy, material.name, size);
      if (edge !== null) edges.set(material, edge);
      if (material.normalMap !== null) continue;
      const surface = navySurface(navy, material.name, size);
      if (surface !== null) surfaces.set(material, surface);
    }
  }
  const template = normalise(
    copy,
    key,
    high,
    edges.size === 0
      ? undefined
      : (geometry, material) => {
          const edge = edges.get(material);
          return edge === undefined ? geometry : groundEdges(geometry, edge);
        }
  );
  if (look === 'sorrowgate' && !high) {
    for (const material of materialClones.values()) {
      installHullSurface(material, key.faction, template.baseScale);
    }
  }
  // The High quality's template alone (`highVariant`). Its cladding, every
  // opaque material that is no lamp, is the world layer's: the world pass
  // draws it, in the world's light (hullLight.ts, #1814), and each material
  // its navy has drawn a surface for wears it, by the material's own name
  // (#1811). Low's template is built without this block and stays the object
  // it always was. A material that brings a normal map of its own keeps that
  // one: a hull with a surface baked into its file (#1802's spike) is not
  // given a second over it. A blended material stays on the canvas, as a
  // prop's cloud does: the world pass's alpha is what the water left.
  const world = new Set<Material>();
  if (high) {
    for (const material of materialClones.values()) {
      if (!isCladding(material)) continue;
      const surface = surfaces.get(material);
      if (surface !== undefined) installNavySurface(material, surface, template.baseScale);
      const edge = edges.get(material);
      if (edge !== undefined) installGroundEdge(material, edge, template.baseScale);
      installHullLight(material, template.seat);
      world.add(material);
    }
  }
  const emissives: Emissive[] = [];
  for (const material of materialClones.values()) {
    if (!isLamp(material)) continue;
    // The Dream Loop's hook replaces rather than chains, so it goes first.
    if (DREAM_LOOP && look === 'standard') installDreamLamp(material);
    installInstanceGlow(material);
    keepGlowOutsideToneMapping(material);
    emissives.push({ material, restIntensity: material.emissiveIntensity });
  }
  return { ...template, emissives, world };
}

/** A lamp, as gate 3 dims one: a standard material whose emission has a colour. */
function isLamp(material: Material): material is MeshStandardMaterial {
  return material instanceof MeshStandardMaterial && material.emissive.getHex() !== 0;
}

/** Cladding, as the High template takes it: opaque, standard, and no lamp. */
function isCladding(material: Material): material is MeshStandardMaterial {
  return (
    material instanceof MeshStandardMaterial &&
    // No lamp, as `isLamp` tells one: its guard would narrow this to nothing.
    material.emissive.getHex() === 0 &&
    !material.transparent &&
    material.blending === NormalBlending
  );
}

function loadTemplate(
  templateKey: string,
  file: string,
  load: () => Promise<string>,
  key: RosterModelKey,
  look: WorldLook,
  high: boolean
): void {
  templates.set(templateKey, null);
  // The user can switch palettes before decoding finishes. Keep the ink
  // paired with the cache key that requested it, not the completion time.
  const palette = ACTIVE_PALETTE;
  let scene = parsed.get(file);
  if (scene === undefined) {
    scene = load()
      .then((resolved) => loader.loadAsync(resolved))
      .then((gltf) => gltf.scene);
    parsed.set(file, scene);
  }
  scene
    .then((raw) => {
      templates.set(templateKey, buildTemplate(raw, key, look, palette, high));
    })
    .catch(() => {
      // A model that fails to decode is a missing model: the entry stays
      // null, the sprite fallback carries the entity permanently, and no
      // snapshot-cadence retry loop hammers the failed fetch.
    });
}

/**
 * Whether a view drawing `high` takes a template of its own for a model: the
 * High quality's, whose cladding the world pass draws and lights (#1814) and
 * which wears its navy's surface where one is drawn (#1811). Only for a model
 * of the player's `own`: a contact's keeps the template Low draws, whole on
 * the canvas, since in the world pass its body would hide the Lid's glow from
 * the ground beside it and feed the bloom, and a contact casts neither shadow
 * nor light (docs/art-direction.md, "Two layers, two laws", limit 2).
 * Whatever the look: Sorrowgate's laminate is Low's stand-in for a surface
 * High draws. At Low the template is the one every
 * build before High drew, so nothing a Low frame draws is built, patched or
 * keyed differently for High existing. `own` has no default: a caller that
 * forgot it would put a contact in the world pass.
 */
export function highVariant(high: boolean, own: boolean): boolean {
  return high && own;
}

/**
 * A per-entity instance of the approved model, or null while it loads (or
 * when none exists — a kind whose navy has no variant, a failed decode).
 * Callers fall back to the Phase-1 sprite until this returns something, so a
 * null is never a hole on screen. `high` asks for the High quality's template,
 * which the caller has already decided this model takes (`highVariant`).
 */
export function rosterModelInstance(
  key: RosterModelKey,
  look: WorldLook = 'standard',
  high = false
): RosterModelInstance | null {
  const slug = slugFor(key);
  const load = MODEL_BY_FILE.get(`${slug}.glb`);
  if (load === undefined) return null;
  const lit = highVariant(high, true);
  const templateKey = `${slug}:${ACTIVE_PALETTE.name}:${look}${lit ? ':high' : ''}`;
  const template = templates.get(templateKey);
  if (template === undefined) {
    loadTemplate(templateKey, `${slug}.glb`, load, key, look, lit);
    return null;
  }
  if (template === null) return null;
  return instantiate(template);
}

/**
 * An instance of a built template. Geometry and materials, lamps included,
 * stay the template's: the batch draws every instance in one call a material,
 * and a hull's live SIG reaches its lamps as its own `glow`, not as a material
 * of its own. Exported for the tests that hold real templates.
 */
export function instantiate(template: Template): RosterModelInstance {
  return {
    root: template.root.clone(true),
    template,
    emissives: template.emissives,
    glow: 1,
    caster: NO_CASTER,
    left: 1,
    lengthM: template.lengthM,
    beamM: template.beamM,
    heightM: template.heightM,
    boundM: template.boundM,
    baseScale: template.baseScale,
    groundM: template.groundM,
  };
}

/**
 * Gate 3's live modulation: every lamp's approved resting strength scales by
 * where the hull's live SIG sits against its resting SIG. The batch writes it
 * when the view next places the hull (`RosterBatches.place`).
 */
export function applyLiveGlow(
  instance: RosterModelInstance,
  liveSig: number,
  restSig: number
): void {
  instance.glow = glowFactor(liveSig, restSig);
}

/** For tests and teardown: forget every cached parse and template. */
export function resetRosterModels(): void {
  parsed.clear();
  templates.clear();
}

/** Exported for the pick proxy: an Object3D's world-space box extents. */
export function objectExtents(object: Object3D): Vector3 {
  return new Box3().setFromObject(object).getSize(new Vector3());
}
