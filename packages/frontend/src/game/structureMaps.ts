/**
 * Model-derived structure maps — the structure counterpart of hullMaps.ts,
 * feeding the shared model bake in bake.ts. Rendered offline from the
 * approved models in docs/concept-art/models by `node tools/hull-maps/
 * build.mjs`; see hullMaps.ts for what each map carries.
 *
 * A structure with no entry here keeps the procedural architecture bake in
 * structureTextures.ts. Every current structure is model-backed; the
 * fallback remains for future structures and for decode failures.
 *
 * Lookup mirrors hullMaps.ts exactly: faction variant -> canonical model ->
 * procedural. The canonical models are Bathyarch-styled (they were built
 * first), so until a navy's variant lands its settlements are Consortium
 * architecture recoloured — which is the fallback working, not the goal.
 */

import { Faction, StructureKind } from '@echoes/shared';
import type { ModelMaps } from './bake.ts';

import bastionAlbedo from '../assets/structures/maps/bastion-albedo.png';
import bastionHeight from '../assets/structures/maps/bastion-height.png';
import bastionEmissive from '../assets/structures/maps/bastion-emissive.png';
import bastionFinish from '../assets/structures/maps/bastion-finish.png';
import refineryAlbedo from '../assets/structures/maps/refinery-albedo.png';
import refineryHeight from '../assets/structures/maps/refinery-height.png';
import refineryEmissive from '../assets/structures/maps/refinery-emissive.png';
import refineryFinish from '../assets/structures/maps/refinery-finish.png';
import foundryAlbedo from '../assets/structures/maps/foundry-albedo.png';
import foundryHeight from '../assets/structures/maps/foundry-height.png';
import foundryEmissive from '../assets/structures/maps/foundry-emissive.png';
import foundryFinish from '../assets/structures/maps/foundry-finish.png';
import turretAlbedo from '../assets/structures/maps/sentinel-turret-albedo.png';
import turretHeight from '../assets/structures/maps/sentinel-turret-height.png';
import turretEmissive from '../assets/structures/maps/sentinel-turret-emissive.png';
import turretFinish from '../assets/structures/maps/sentinel-turret-finish.png';
import bastionPelAlbedo from '../assets/structures/maps/bastion-pelagia-albedo.png';
import bastionPelHeight from '../assets/structures/maps/bastion-pelagia-height.png';
import bastionPelEmissive from '../assets/structures/maps/bastion-pelagia-emissive.png';
import bastionPelFinish from '../assets/structures/maps/bastion-pelagia-finish.png';
import refineryPelAlbedo from '../assets/structures/maps/refinery-pelagia-albedo.png';
import refineryPelHeight from '../assets/structures/maps/refinery-pelagia-height.png';
import refineryPelEmissive from '../assets/structures/maps/refinery-pelagia-emissive.png';
import refineryPelFinish from '../assets/structures/maps/refinery-pelagia-finish.png';
import foundryPelAlbedo from '../assets/structures/maps/foundry-pelagia-albedo.png';
import foundryPelHeight from '../assets/structures/maps/foundry-pelagia-height.png';
import foundryPelEmissive from '../assets/structures/maps/foundry-pelagia-emissive.png';
import foundryPelFinish from '../assets/structures/maps/foundry-pelagia-finish.png';
import turretPelAlbedo from '../assets/structures/maps/sentinel-turret-pelagia-albedo.png';
import turretPelHeight from '../assets/structures/maps/sentinel-turret-pelagia-height.png';
import turretPelEmissive from '../assets/structures/maps/sentinel-turret-pelagia-emissive.png';
import turretPelFinish from '../assets/structures/maps/sentinel-turret-pelagia-finish.png';
import bastionDirAlbedo from '../assets/structures/maps/bastion-directorate-albedo.png';
import bastionDirHeight from '../assets/structures/maps/bastion-directorate-height.png';
import bastionDirEmissive from '../assets/structures/maps/bastion-directorate-emissive.png';
import bastionDirFinish from '../assets/structures/maps/bastion-directorate-finish.png';
import refineryDirAlbedo from '../assets/structures/maps/refinery-directorate-albedo.png';
import refineryDirHeight from '../assets/structures/maps/refinery-directorate-height.png';
import refineryDirEmissive from '../assets/structures/maps/refinery-directorate-emissive.png';
import refineryDirFinish from '../assets/structures/maps/refinery-directorate-finish.png';
import foundryDirAlbedo from '../assets/structures/maps/foundry-directorate-albedo.png';
import foundryDirHeight from '../assets/structures/maps/foundry-directorate-height.png';
import foundryDirEmissive from '../assets/structures/maps/foundry-directorate-emissive.png';
import foundryDirFinish from '../assets/structures/maps/foundry-directorate-finish.png';
import turretDirAlbedo from '../assets/structures/maps/sentinel-turret-directorate-albedo.png';
import turretDirHeight from '../assets/structures/maps/sentinel-turret-directorate-height.png';
import turretDirEmissive from '../assets/structures/maps/sentinel-turret-directorate-emissive.png';
import turretDirFinish from '../assets/structures/maps/sentinel-turret-directorate-finish.png';
import bastionHadAlbedo from '../assets/structures/maps/bastion-hadron-albedo.png';
import bastionHadHeight from '../assets/structures/maps/bastion-hadron-height.png';
import bastionHadEmissive from '../assets/structures/maps/bastion-hadron-emissive.png';
import bastionHadFinish from '../assets/structures/maps/bastion-hadron-finish.png';
import refineryHadAlbedo from '../assets/structures/maps/refinery-hadron-albedo.png';
import refineryHadHeight from '../assets/structures/maps/refinery-hadron-height.png';
import refineryHadEmissive from '../assets/structures/maps/refinery-hadron-emissive.png';
import refineryHadFinish from '../assets/structures/maps/refinery-hadron-finish.png';
import foundryHadAlbedo from '../assets/structures/maps/foundry-hadron-albedo.png';
import foundryHadHeight from '../assets/structures/maps/foundry-hadron-height.png';
import foundryHadEmissive from '../assets/structures/maps/foundry-hadron-emissive.png';
import foundryHadFinish from '../assets/structures/maps/foundry-hadron-finish.png';
import turretHadAlbedo from '../assets/structures/maps/sentinel-turret-hadron-albedo.png';
import turretHadHeight from '../assets/structures/maps/sentinel-turret-hadron-height.png';
import turretHadEmissive from '../assets/structures/maps/sentinel-turret-hadron-emissive.png';
import turretHadFinish from '../assets/structures/maps/sentinel-turret-hadron-finish.png';
import bargeAlbedo from '../assets/structures/maps/baffle-barge-albedo.png';
import bargeHeight from '../assets/structures/maps/baffle-barge-height.png';
import bargeEmissive from '../assets/structures/maps/baffle-barge-emissive.png';
import bargeFinish from '../assets/structures/maps/baffle-barge-finish.png';
import cantorAlbedo from '../assets/structures/maps/cantor-albedo.png';
import cantorHeight from '../assets/structures/maps/cantor-height.png';
import cantorEmissive from '../assets/structures/maps/cantor-emissive.png';
import cantorFinish from '../assets/structures/maps/cantor-finish.png';
import spireAlbedo from '../assets/structures/maps/sounding-spire-albedo.png';
import spireHeight from '../assets/structures/maps/sounding-spire-height.png';
import spireEmissive from '../assets/structures/maps/sounding-spire-emissive.png';
import spireFinish from '../assets/structures/maps/sounding-spire-finish.png';
import veilAlbedo from '../assets/structures/maps/spore-veil-albedo.png';
import veilHeight from '../assets/structures/maps/spore-veil-height.png';
import veilEmissive from '../assets/structures/maps/spore-veil-emissive.png';
import veilFinish from '../assets/structures/maps/spore-veil-finish.png';
import slipwayAlbedo from '../assets/structures/maps/slipway-albedo.png';
import slipwayHeight from '../assets/structures/maps/slipway-height.png';
import slipwayEmissive from '../assets/structures/maps/slipway-emissive.png';
import slipwayFinish from '../assets/structures/maps/slipway-finish.png';
import slipwayPelAlbedo from '../assets/structures/maps/slipway-pelagia-albedo.png';
import slipwayPelHeight from '../assets/structures/maps/slipway-pelagia-height.png';
import slipwayPelEmissive from '../assets/structures/maps/slipway-pelagia-emissive.png';
import slipwayPelFinish from '../assets/structures/maps/slipway-pelagia-finish.png';
import slipwayDirAlbedo from '../assets/structures/maps/slipway-directorate-albedo.png';
import slipwayDirHeight from '../assets/structures/maps/slipway-directorate-height.png';
import slipwayDirEmissive from '../assets/structures/maps/slipway-directorate-emissive.png';
import slipwayDirFinish from '../assets/structures/maps/slipway-directorate-finish.png';
import slipwayHadAlbedo from '../assets/structures/maps/slipway-hadron-albedo.png';
import slipwayHadHeight from '../assets/structures/maps/slipway-hadron-height.png';
import slipwayHadEmissive from '../assets/structures/maps/slipway-hadron-emissive.png';
import slipwayHadFinish from '../assets/structures/maps/slipway-hadron-finish.png';
import ventTapAlbedo from '../assets/structures/maps/vent-tap-albedo.png';
import ventTapHeight from '../assets/structures/maps/vent-tap-height.png';
import ventTapEmissive from '../assets/structures/maps/vent-tap-emissive.png';
import ventTapFinish from '../assets/structures/maps/vent-tap-finish.png';
import ventTapPelAlbedo from '../assets/structures/maps/vent-tap-pelagia-albedo.png';
import ventTapPelHeight from '../assets/structures/maps/vent-tap-pelagia-height.png';
import ventTapPelEmissive from '../assets/structures/maps/vent-tap-pelagia-emissive.png';
import ventTapPelFinish from '../assets/structures/maps/vent-tap-pelagia-finish.png';
import ventTapDirAlbedo from '../assets/structures/maps/vent-tap-directorate-albedo.png';
import ventTapDirHeight from '../assets/structures/maps/vent-tap-directorate-height.png';
import ventTapDirEmissive from '../assets/structures/maps/vent-tap-directorate-emissive.png';
import ventTapDirFinish from '../assets/structures/maps/vent-tap-directorate-finish.png';
import ventTapHadAlbedo from '../assets/structures/maps/vent-tap-hadron-albedo.png';
import ventTapHadHeight from '../assets/structures/maps/vent-tap-hadron-height.png';
import ventTapHadEmissive from '../assets/structures/maps/vent-tap-hadron-emissive.png';
import ventTapHadFinish from '../assets/structures/maps/vent-tap-hadron-finish.png';
import reactorAlbedo from '../assets/structures/maps/bio-reactor-albedo.png';
import reactorHeight from '../assets/structures/maps/bio-reactor-height.png';
import reactorEmissive from '../assets/structures/maps/bio-reactor-emissive.png';
import reactorFinish from '../assets/structures/maps/bio-reactor-finish.png';
import reactorPelAlbedo from '../assets/structures/maps/bio-reactor-pelagia-albedo.png';
import reactorPelHeight from '../assets/structures/maps/bio-reactor-pelagia-height.png';
import reactorPelEmissive from '../assets/structures/maps/bio-reactor-pelagia-emissive.png';
import reactorPelFinish from '../assets/structures/maps/bio-reactor-pelagia-finish.png';
import reactorDirAlbedo from '../assets/structures/maps/bio-reactor-directorate-albedo.png';
import reactorDirHeight from '../assets/structures/maps/bio-reactor-directorate-height.png';
import reactorDirEmissive from '../assets/structures/maps/bio-reactor-directorate-emissive.png';
import reactorDirFinish from '../assets/structures/maps/bio-reactor-directorate-finish.png';
import reactorHadAlbedo from '../assets/structures/maps/bio-reactor-hadron-albedo.png';
import reactorHadHeight from '../assets/structures/maps/bio-reactor-hadron-height.png';
import reactorHadEmissive from '../assets/structures/maps/bio-reactor-hadron-emissive.png';
import reactorHadFinish from '../assets/structures/maps/bio-reactor-hadron-finish.png';

/**
 * Pixels per world metre the structure maps were baked at — the contract with
 * STRUCT_PPM in tools/hull-maps/build.mjs. Lower than the units' 4 px/m:
 * structures are an order of magnitude larger, and this keeps the Bastion's
 * maps in the same memory class as its procedural bake.
 */
export const STRUCT_MAP_PPM = 1.5;

interface MapUrls {
  albedo: string;
  height: string;
  emissive: string;
  finish: string;
}

/** Canonical model per kind — serves every faction until a variant lands. */
const MAP_URL: Partial<Record<StructureKind, MapUrls>> = {
  [StructureKind.Bastion]: {
    albedo: bastionAlbedo,
    height: bastionHeight,
    emissive: bastionEmissive,
    finish: bastionFinish,
  },
  [StructureKind.Refinery]: {
    albedo: refineryAlbedo,
    height: refineryHeight,
    emissive: refineryEmissive,
    finish: refineryFinish,
  },
  [StructureKind.Foundry]: {
    albedo: foundryAlbedo,
    height: foundryHeight,
    emissive: foundryEmissive,
    finish: foundryFinish,
  },
  [StructureKind.SentinelTurret]: {
    albedo: turretAlbedo,
    height: turretHeight,
    emissive: turretEmissive,
    finish: turretFinish,
  },
  // Faction signature structures are canonical, not variants: only one navy
  // ever builds each, so the kind-level entry IS the native model.
  [StructureKind.BaffleBarge]: {
    albedo: bargeAlbedo,
    height: bargeHeight,
    emissive: bargeEmissive,
    finish: bargeFinish,
  },
  [StructureKind.Cantor]: {
    albedo: cantorAlbedo,
    height: cantorHeight,
    emissive: cantorEmissive,
    finish: cantorFinish,
  },
  [StructureKind.SoundingSpire]: {
    albedo: spireAlbedo,
    height: spireHeight,
    emissive: spireEmissive,
    finish: spireFinish,
  },
  [StructureKind.SporeVeil]: {
    albedo: veilAlbedo,
    height: veilHeight,
    emissive: veilEmissive,
    finish: veilFinish,
  },
  // The Slipway (#466): every navy's, like the Foundry, so the Bathyarch
  // model is canonical and the other three navies carry variants below.
  [StructureKind.Slipway]: {
    albedo: slipwayAlbedo,
    height: slipwayHeight,
    emissive: slipwayEmissive,
    finish: slipwayFinish,
  },
  // The Vent Tap, on the same terms as the Slipway: Bathyarch canonical,
  // three variants below.
  [StructureKind.VentTap]: {
    albedo: ventTapAlbedo,
    height: ventTapHeight,
    emissive: ventTapEmissive,
    finish: ventTapFinish,
  },
  // The Bio-Reactor (#788), the last kind to get one, on the same terms
  // again. With it the Partial above covers every structure kind.
  [StructureKind.BioReactor]: {
    albedo: reactorAlbedo,
    height: reactorHeight,
    emissive: reactorEmissive,
    finish: reactorFinish,
  },
};

/**
 * Faction-specific variant models: a settlement re-designed in another
 * navy's architecture, not just recoloured. Added per approved model,
 * exactly like the unit variants in hullMaps.ts; slugs in build.mjs carry
 * the faction suffix (e.g. bastion-pelagia). Bathyarch needs no entries —
 * the canonical models are already its architecture.
 */
const VARIANT_MAP_URL: Partial<Record<Faction, Partial<Record<StructureKind, MapUrls>>>> = {
  [Faction.Pelagia]: {
    [StructureKind.Bastion]: {
      albedo: bastionPelAlbedo,
      height: bastionPelHeight,
      emissive: bastionPelEmissive,
      finish: bastionPelFinish,
    },
    [StructureKind.Refinery]: {
      albedo: refineryPelAlbedo,
      height: refineryPelHeight,
      emissive: refineryPelEmissive,
      finish: refineryPelFinish,
    },
    [StructureKind.Foundry]: {
      albedo: foundryPelAlbedo,
      height: foundryPelHeight,
      emissive: foundryPelEmissive,
      finish: foundryPelFinish,
    },
    [StructureKind.SentinelTurret]: {
      albedo: turretPelAlbedo,
      height: turretPelHeight,
      emissive: turretPelEmissive,
      finish: turretPelFinish,
    },
    [StructureKind.Slipway]: {
      albedo: slipwayPelAlbedo,
      height: slipwayPelHeight,
      emissive: slipwayPelEmissive,
      finish: slipwayPelFinish,
    },
    [StructureKind.VentTap]: {
      albedo: ventTapPelAlbedo,
      height: ventTapPelHeight,
      emissive: ventTapPelEmissive,
      finish: ventTapPelFinish,
    },
    [StructureKind.BioReactor]: {
      albedo: reactorPelAlbedo,
      height: reactorPelHeight,
      emissive: reactorPelEmissive,
      finish: reactorPelFinish,
    },
  },
  [Faction.Directorate]: {
    [StructureKind.Bastion]: {
      albedo: bastionDirAlbedo,
      height: bastionDirHeight,
      emissive: bastionDirEmissive,
      finish: bastionDirFinish,
    },
    [StructureKind.Refinery]: {
      albedo: refineryDirAlbedo,
      height: refineryDirHeight,
      emissive: refineryDirEmissive,
      finish: refineryDirFinish,
    },
    [StructureKind.Foundry]: {
      albedo: foundryDirAlbedo,
      height: foundryDirHeight,
      emissive: foundryDirEmissive,
      finish: foundryDirFinish,
    },
    [StructureKind.SentinelTurret]: {
      albedo: turretDirAlbedo,
      height: turretDirHeight,
      emissive: turretDirEmissive,
      finish: turretDirFinish,
    },
    [StructureKind.Slipway]: {
      albedo: slipwayDirAlbedo,
      height: slipwayDirHeight,
      emissive: slipwayDirEmissive,
      finish: slipwayDirFinish,
    },
    [StructureKind.VentTap]: {
      albedo: ventTapDirAlbedo,
      height: ventTapDirHeight,
      emissive: ventTapDirEmissive,
      finish: ventTapDirFinish,
    },
    [StructureKind.BioReactor]: {
      albedo: reactorDirAlbedo,
      height: reactorDirHeight,
      emissive: reactorDirEmissive,
      finish: reactorDirFinish,
    },
  },
  [Faction.Hadron]: {
    [StructureKind.Bastion]: {
      albedo: bastionHadAlbedo,
      height: bastionHadHeight,
      emissive: bastionHadEmissive,
      finish: bastionHadFinish,
    },
    [StructureKind.Refinery]: {
      albedo: refineryHadAlbedo,
      height: refineryHadHeight,
      emissive: refineryHadEmissive,
      finish: refineryHadFinish,
    },
    [StructureKind.Foundry]: {
      albedo: foundryHadAlbedo,
      height: foundryHadHeight,
      emissive: foundryHadEmissive,
      finish: foundryHadFinish,
    },
    [StructureKind.SentinelTurret]: {
      albedo: turretHadAlbedo,
      height: turretHadHeight,
      emissive: turretHadEmissive,
      finish: turretHadFinish,
    },
    [StructureKind.Slipway]: {
      albedo: slipwayHadAlbedo,
      height: slipwayHadHeight,
      emissive: slipwayHadEmissive,
      finish: slipwayHadFinish,
    },
    [StructureKind.VentTap]: {
      albedo: ventTapHadAlbedo,
      height: ventTapHadHeight,
      emissive: ventTapHadEmissive,
      finish: ventTapHadFinish,
    },
    [StructureKind.BioReactor]: {
      albedo: reactorHadAlbedo,
      height: reactorHadHeight,
      emissive: reactorHadEmissive,
      finish: reactorHadFinish,
    },
  },
};

/** Keyed 'kind' for canonical models, 'faction:kind' for variants. */
const maps = new Map<string, ModelMaps>();
/** One decode per key, shared and never retried — hullMaps.ts says why. */
const decodes = new Map<string, Promise<void>>();

function decodeInto(key: string, urls: MapUrls): Promise<void> {
  let job = decodes.get(key);
  if (job === undefined) {
    job = (async () => {
      const decode = async (src: string): Promise<HTMLImageElement> => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return img;
      };
      try {
        const [albedo, height, emissive, finish] = await Promise.all([
          decode(urls.albedo),
          decode(urls.height),
          decode(urls.emissive),
          decode(urls.finish),
        ]);
        maps.set(key, {
          albedo,
          height,
          emissive,
          finish,
          widthPx: albedo.naturalWidth,
          heightPx: albedo.naturalHeight,
        });
      } catch {
        // Absent map => next fallback level. Not fatal.
      }
    })();
    decodes.set(key, job);
  }
  return job;
}

/**
 * Decode the maps one structure needs as one faction builds it, and only
 * those (#442) — the same per-hull discipline as `loadHullMap`, with the
 * same chain: variant, then canonical if the variant is absent or fails,
 * then nothing, which is the procedural bake in structureTextures.ts.
 */
export async function loadStructureMap(kind: StructureKind, faction: Faction): Promise<void> {
  const variant = VARIANT_MAP_URL[faction]?.[kind];
  if (variant !== undefined) {
    const key = `${faction}:${kind}`;
    await decodeInto(key, variant);
    if (maps.has(key)) return;
  }
  const canonical = MAP_URL[kind];
  if (canonical !== undefined) await decodeInto(String(kind), canonical);
}

/** The decoded maps for a structure as this faction builds it, or null when
 * it has none (or none yet — `loadStructureMap` is what fills this in). */
export function structureMap(kind: StructureKind, faction: Faction): ModelMaps | null {
  return maps.get(`${faction}:${kind}`) ?? maps.get(String(kind)) ?? null;
}
