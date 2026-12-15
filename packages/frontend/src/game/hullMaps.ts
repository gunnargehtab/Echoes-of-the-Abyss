/**
 * Model-derived hull maps — the geometry half of the sprite bake.
 *
 * These PNGs are rendered offline from the approved 3D models in
 * docs/concept-art/models by `node tools/hull-maps/build.mjs`, which is also
 * where the maps' meaning is defined:
 *   - albedo:   unlit base colour on a transparent ground. Its ALPHA is the
 *               hull mask and its LUMINANCE is the cladding shading; the hue
 *               is discarded — the colour a hull wears is the faction's
 *               business, not the model's (the models are dressed in one
 *               faction's palette; their shape and shading are shared).
 *   - height:   depth from directly above, bright = high. Replaces the
 *               distance-transform guess that stood in before there was any
 *               geometry to ask.
 *   - emissive: where the hull's lights actually are, which is what makes the
 *               glow budget a property of the model rather than of a hardcoded
 *               dot pattern in the renderer.
 *   - finish:   the albedo drawn without the navy's trim sheet: each
 *               material's authored base colour, which is what the recolour
 *               reads a finish's share of ink from (claddingInk.ts, #2158).
 *               Where a model wears no sheet its pixels are the albedo's.
 *
 * Lookup is two-level: a faction-specific variant model wins when one has
 * been approved for that faction; otherwise the kind's canonical model (the
 * one the hull was first designed in — Pelagia for the shared hulls, the
 * Directorate for the Abyssal Submersible) serves every faction, recoloured
 * by the bake. A unit with no entry at all keeps the procedural fallback in
 * hullTextures.ts. Both gaps are normal states for models not yet approved,
 * not errors.
 */

import { Faction, UnitKind } from '@echoes/shared';

import lightScoutAlbedo from '../assets/hulls/maps/light-scout-albedo.png';
import lightScoutHeight from '../assets/hulls/maps/light-scout-height.png';
import lightScoutEmissive from '../assets/hulls/maps/light-scout-emissive.png';
import lightScoutFinish from '../assets/hulls/maps/light-scout-finish.png';
import corvetteAlbedo from '../assets/hulls/maps/corvette-albedo.png';
import corvetteHeight from '../assets/hulls/maps/corvette-height.png';
import corvetteEmissive from '../assets/hulls/maps/corvette-emissive.png';
import corvetteFinish from '../assets/hulls/maps/corvette-finish.png';
import cruiserAlbedo from '../assets/hulls/maps/cruiser-albedo.png';
import cruiserHeight from '../assets/hulls/maps/cruiser-height.png';
import cruiserEmissive from '../assets/hulls/maps/cruiser-emissive.png';
import cruiserFinish from '../assets/hulls/maps/cruiser-finish.png';
import harvesterAlbedo from '../assets/hulls/maps/harvester-albedo.png';
import harvesterHeight from '../assets/hulls/maps/harvester-height.png';
import harvesterEmissive from '../assets/hulls/maps/harvester-emissive.png';
import harvesterFinish from '../assets/hulls/maps/harvester-finish.png';
import abyssalAlbedo from '../assets/hulls/maps/abyssal-submersible-albedo.png';
import abyssalHeight from '../assets/hulls/maps/abyssal-submersible-height.png';
import abyssalEmissive from '../assets/hulls/maps/abyssal-submersible-emissive.png';
import abyssalFinish from '../assets/hulls/maps/abyssal-submersible-finish.png';
import lightScoutBathAlbedo from '../assets/hulls/maps/light-scout-bathyarch-albedo.png';
import lightScoutBathHeight from '../assets/hulls/maps/light-scout-bathyarch-height.png';
import lightScoutBathEmissive from '../assets/hulls/maps/light-scout-bathyarch-emissive.png';
import lightScoutBathFinish from '../assets/hulls/maps/light-scout-bathyarch-finish.png';
import corvetteBathAlbedo from '../assets/hulls/maps/corvette-bathyarch-albedo.png';
import corvetteBathHeight from '../assets/hulls/maps/corvette-bathyarch-height.png';
import corvetteBathEmissive from '../assets/hulls/maps/corvette-bathyarch-emissive.png';
import corvetteBathFinish from '../assets/hulls/maps/corvette-bathyarch-finish.png';
import harvesterBathAlbedo from '../assets/hulls/maps/harvester-bathyarch-albedo.png';
import harvesterBathHeight from '../assets/hulls/maps/harvester-bathyarch-height.png';
import harvesterBathEmissive from '../assets/hulls/maps/harvester-bathyarch-emissive.png';
import harvesterBathFinish from '../assets/hulls/maps/harvester-bathyarch-finish.png';
import cruiserBathAlbedo from '../assets/hulls/maps/cruiser-bathyarch-albedo.png';
import cruiserBathHeight from '../assets/hulls/maps/cruiser-bathyarch-height.png';
import cruiserBathEmissive from '../assets/hulls/maps/cruiser-bathyarch-emissive.png';
import cruiserBathFinish from '../assets/hulls/maps/cruiser-bathyarch-finish.png';
import lightScoutDirAlbedo from '../assets/hulls/maps/light-scout-directorate-albedo.png';
import lightScoutDirHeight from '../assets/hulls/maps/light-scout-directorate-height.png';
import lightScoutDirEmissive from '../assets/hulls/maps/light-scout-directorate-emissive.png';
import lightScoutDirFinish from '../assets/hulls/maps/light-scout-directorate-finish.png';
import abyssalPelAlbedo from '../assets/hulls/maps/abyssal-submersible-pelagia-albedo.png';
import abyssalPelHeight from '../assets/hulls/maps/abyssal-submersible-pelagia-height.png';
import abyssalPelEmissive from '../assets/hulls/maps/abyssal-submersible-pelagia-emissive.png';
import abyssalPelFinish from '../assets/hulls/maps/abyssal-submersible-pelagia-finish.png';
import abyssalBathAlbedo from '../assets/hulls/maps/abyssal-submersible-bathyarch-albedo.png';
import abyssalBathHeight from '../assets/hulls/maps/abyssal-submersible-bathyarch-height.png';
import abyssalBathEmissive from '../assets/hulls/maps/abyssal-submersible-bathyarch-emissive.png';
import abyssalBathFinish from '../assets/hulls/maps/abyssal-submersible-bathyarch-finish.png';
import corvetteDirAlbedo from '../assets/hulls/maps/corvette-directorate-albedo.png';
import corvetteDirHeight from '../assets/hulls/maps/corvette-directorate-height.png';
import corvetteDirEmissive from '../assets/hulls/maps/corvette-directorate-emissive.png';
import corvetteDirFinish from '../assets/hulls/maps/corvette-directorate-finish.png';
import harvesterDirAlbedo from '../assets/hulls/maps/harvester-directorate-albedo.png';
import harvesterDirHeight from '../assets/hulls/maps/harvester-directorate-height.png';
import harvesterDirEmissive from '../assets/hulls/maps/harvester-directorate-emissive.png';
import harvesterDirFinish from '../assets/hulls/maps/harvester-directorate-finish.png';
import cruiserDirAlbedo from '../assets/hulls/maps/cruiser-directorate-albedo.png';
import cruiserDirHeight from '../assets/hulls/maps/cruiser-directorate-height.png';
import cruiserDirEmissive from '../assets/hulls/maps/cruiser-directorate-emissive.png';
import cruiserDirFinish from '../assets/hulls/maps/cruiser-directorate-finish.png';
import lightScoutHadAlbedo from '../assets/hulls/maps/light-scout-hadron-albedo.png';
import lightScoutHadHeight from '../assets/hulls/maps/light-scout-hadron-height.png';
import lightScoutHadEmissive from '../assets/hulls/maps/light-scout-hadron-emissive.png';
import lightScoutHadFinish from '../assets/hulls/maps/light-scout-hadron-finish.png';
import corvetteHadAlbedo from '../assets/hulls/maps/corvette-hadron-albedo.png';
import corvetteHadHeight from '../assets/hulls/maps/corvette-hadron-height.png';
import corvetteHadEmissive from '../assets/hulls/maps/corvette-hadron-emissive.png';
import corvetteHadFinish from '../assets/hulls/maps/corvette-hadron-finish.png';
import cruiserHadAlbedo from '../assets/hulls/maps/cruiser-hadron-albedo.png';
import cruiserHadHeight from '../assets/hulls/maps/cruiser-hadron-height.png';
import cruiserHadEmissive from '../assets/hulls/maps/cruiser-hadron-emissive.png';
import cruiserHadFinish from '../assets/hulls/maps/cruiser-hadron-finish.png';
import harvesterHadAlbedo from '../assets/hulls/maps/harvester-hadron-albedo.png';
import harvesterHadHeight from '../assets/hulls/maps/harvester-hadron-height.png';
import harvesterHadEmissive from '../assets/hulls/maps/harvester-hadron-emissive.png';
import harvesterHadFinish from '../assets/hulls/maps/harvester-hadron-finish.png';
import abyssalHadAlbedo from '../assets/hulls/maps/abyssal-submersible-hadron-albedo.png';
import abyssalHadHeight from '../assets/hulls/maps/abyssal-submersible-hadron-height.png';
import abyssalHadEmissive from '../assets/hulls/maps/abyssal-submersible-hadron-emissive.png';
import abyssalHadFinish from '../assets/hulls/maps/abyssal-submersible-hadron-finish.png';
import choristerBathAlbedo from '../assets/hulls/maps/chorister-bathyarch-albedo.png';
import choristerBathHeight from '../assets/hulls/maps/chorister-bathyarch-height.png';
import choristerBathEmissive from '../assets/hulls/maps/chorister-bathyarch-emissive.png';
import choristerBathFinish from '../assets/hulls/maps/chorister-bathyarch-finish.png';
import choristerPelAlbedo from '../assets/hulls/maps/chorister-pelagia-albedo.png';
import choristerPelHeight from '../assets/hulls/maps/chorister-pelagia-height.png';
import choristerPelEmissive from '../assets/hulls/maps/chorister-pelagia-emissive.png';
import choristerPelFinish from '../assets/hulls/maps/chorister-pelagia-finish.png';
import choristerHadAlbedo from '../assets/hulls/maps/chorister-hadron-albedo.png';
import choristerHadHeight from '../assets/hulls/maps/chorister-hadron-height.png';
import choristerHadEmissive from '../assets/hulls/maps/chorister-hadron-emissive.png';
import choristerHadFinish from '../assets/hulls/maps/chorister-hadron-finish.png';
import choristerAlbedo from '../assets/hulls/maps/chorister-albedo.png';
import choristerHeight from '../assets/hulls/maps/chorister-height.png';
import choristerEmissive from '../assets/hulls/maps/chorister-emissive.png';
import choristerFinish from '../assets/hulls/maps/chorister-finish.png';
import clarionAlbedo from '../assets/hulls/maps/clarion-albedo.png';
import clarionHeight from '../assets/hulls/maps/clarion-height.png';
import clarionEmissive from '../assets/hulls/maps/clarion-emissive.png';
import clarionFinish from '../assets/hulls/maps/clarion-finish.png';
import tenderAlbedo from '../assets/hulls/maps/tender-albedo.png';
import tenderHeight from '../assets/hulls/maps/tender-height.png';
import tenderEmissive from '../assets/hulls/maps/tender-emissive.png';
import tenderFinish from '../assets/hulls/maps/tender-finish.png';
import bulwarkAlbedo from '../assets/hulls/maps/bulwark-albedo.png';
import bulwarkHeight from '../assets/hulls/maps/bulwark-height.png';
import bulwarkEmissive from '../assets/hulls/maps/bulwark-emissive.png';
import bulwarkFinish from '../assets/hulls/maps/bulwark-finish.png';
import spinnerAlbedo from '../assets/hulls/maps/spinner-albedo.png';
import spinnerHeight from '../assets/hulls/maps/spinner-height.png';
import spinnerEmissive from '../assets/hulls/maps/spinner-emissive.png';
import spinnerFinish from '../assets/hulls/maps/spinner-finish.png';
import sowerAlbedo from '../assets/hulls/maps/sower-albedo.png';
import sowerHeight from '../assets/hulls/maps/sower-height.png';
import sowerEmissive from '../assets/hulls/maps/sower-emissive.png';
import sowerFinish from '../assets/hulls/maps/sower-finish.png';
import precentorAlbedo from '../assets/hulls/maps/precentor-albedo.png';
import precentorHeight from '../assets/hulls/maps/precentor-height.png';
import precentorEmissive from '../assets/hulls/maps/precentor-emissive.png';
import precentorFinish from '../assets/hulls/maps/precentor-finish.png';
import dredgeAlbedo from '../assets/hulls/maps/dredge-albedo.png';
import dredgeHeight from '../assets/hulls/maps/dredge-height.png';
import dredgeEmissive from '../assets/hulls/maps/dredge-emissive.png';
import dredgeFinish from '../assets/hulls/maps/dredge-finish.png';
import cantusAlbedo from '../assets/hulls/maps/cantus-albedo.png';
import cantusHeight from '../assets/hulls/maps/cantus-height.png';
import cantusEmissive from '../assets/hulls/maps/cantus-emissive.png';
import cantusFinish from '../assets/hulls/maps/cantus-finish.png';
import reciterAlbedo from '../assets/hulls/maps/reciter-albedo.png';
import reciterHeight from '../assets/hulls/maps/reciter-height.png';
import reciterEmissive from '../assets/hulls/maps/reciter-emissive.png';
import reciterFinish from '../assets/hulls/maps/reciter-finish.png';
import derrickAlbedo from '../assets/hulls/maps/derrick-albedo.png';
import derrickHeight from '../assets/hulls/maps/derrick-height.png';
import derrickEmissive from '../assets/hulls/maps/derrick-emissive.png';
import derrickFinish from '../assets/hulls/maps/derrick-finish.png';
import responsoryAlbedo from '../assets/hulls/maps/responsory-albedo.png';
import responsoryHeight from '../assets/hulls/maps/responsory-height.png';
import responsoryEmissive from '../assets/hulls/maps/responsory-emissive.png';
import responsoryFinish from '../assets/hulls/maps/responsory-finish.png';
import freighterAlbedo from '../assets/hulls/maps/freighter-albedo.png';
import freighterHeight from '../assets/hulls/maps/freighter-height.png';
import freighterEmissive from '../assets/hulls/maps/freighter-emissive.png';
import freighterFinish from '../assets/hulls/maps/freighter-finish.png';
import drifterAlbedo from '../assets/hulls/maps/drifter-albedo.png';
import drifterHeight from '../assets/hulls/maps/drifter-height.png';
import drifterEmissive from '../assets/hulls/maps/drifter-emissive.png';
import drifterFinish from '../assets/hulls/maps/drifter-finish.png';
import vergerAlbedo from '../assets/hulls/maps/verger-albedo.png';
import vergerHeight from '../assets/hulls/maps/verger-height.png';
import vergerEmissive from '../assets/hulls/maps/verger-emissive.png';
import vergerFinish from '../assets/hulls/maps/verger-finish.png';
import vergerBathAlbedo from '../assets/hulls/maps/verger-bathyarch-albedo.png';
import vergerBathHeight from '../assets/hulls/maps/verger-bathyarch-height.png';
import vergerBathEmissive from '../assets/hulls/maps/verger-bathyarch-emissive.png';
import vergerBathFinish from '../assets/hulls/maps/verger-bathyarch-finish.png';
import vergerPelAlbedo from '../assets/hulls/maps/verger-pelagia-albedo.png';
import vergerPelHeight from '../assets/hulls/maps/verger-pelagia-height.png';
import vergerPelEmissive from '../assets/hulls/maps/verger-pelagia-emissive.png';
import vergerPelFinish from '../assets/hulls/maps/verger-pelagia-finish.png';
import vergerHadAlbedo from '../assets/hulls/maps/verger-hadron-albedo.png';
import vergerHadHeight from '../assets/hulls/maps/verger-hadron-height.png';
import vergerHadEmissive from '../assets/hulls/maps/verger-hadron-emissive.png';
import vergerHadFinish from '../assets/hulls/maps/verger-hadron-finish.png';
import antiphonAlbedo from '../assets/hulls/maps/antiphon-albedo.png';
import antiphonHeight from '../assets/hulls/maps/antiphon-height.png';
import antiphonEmissive from '../assets/hulls/maps/antiphon-emissive.png';
import antiphonFinish from '../assets/hulls/maps/antiphon-finish.png';
import beaconAlbedo from '../assets/hulls/maps/beacon-albedo.png';
import beaconHeight from '../assets/hulls/maps/beacon-height.png';
import beaconEmissive from '../assets/hulls/maps/beacon-emissive.png';
import beaconFinish from '../assets/hulls/maps/beacon-finish.png';
import gliderAlbedo from '../assets/hulls/maps/glider-albedo.png';
import gliderHeight from '../assets/hulls/maps/glider-height.png';
import gliderEmissive from '../assets/hulls/maps/glider-emissive.png';
import gliderFinish from '../assets/hulls/maps/glider-finish.png';
import acolyteAlbedo from '../assets/hulls/maps/acolyte-albedo.png';
import acolyteHeight from '../assets/hulls/maps/acolyte-height.png';
import acolyteEmissive from '../assets/hulls/maps/acolyte-emissive.png';
import acolyteFinish from '../assets/hulls/maps/acolyte-finish.png';
import acolyteBathAlbedo from '../assets/hulls/maps/acolyte-bathyarch-albedo.png';
import acolyteBathHeight from '../assets/hulls/maps/acolyte-bathyarch-height.png';
import acolyteBathEmissive from '../assets/hulls/maps/acolyte-bathyarch-emissive.png';
import acolyteBathFinish from '../assets/hulls/maps/acolyte-bathyarch-finish.png';
import acolytePelAlbedo from '../assets/hulls/maps/acolyte-pelagia-albedo.png';
import acolytePelHeight from '../assets/hulls/maps/acolyte-pelagia-height.png';
import acolytePelEmissive from '../assets/hulls/maps/acolyte-pelagia-emissive.png';
import acolytePelFinish from '../assets/hulls/maps/acolyte-pelagia-finish.png';
import acolyteHadAlbedo from '../assets/hulls/maps/acolyte-hadron-albedo.png';
import acolyteHadHeight from '../assets/hulls/maps/acolyte-hadron-height.png';
import acolyteHadEmissive from '../assets/hulls/maps/acolyte-hadron-emissive.png';
import acolyteHadFinish from '../assets/hulls/maps/acolyte-hadron-finish.png';
import heraldAlbedo from '../assets/hulls/maps/herald-albedo.png';
import heraldHeight from '../assets/hulls/maps/herald-height.png';
import heraldEmissive from '../assets/hulls/maps/herald-emissive.png';
import heraldFinish from '../assets/hulls/maps/herald-finish.png';
import broadsideAlbedo from '../assets/hulls/maps/broadside-albedo.png';
import broadsideHeight from '../assets/hulls/maps/broadside-height.png';
import broadsideEmissive from '../assets/hulls/maps/broadside-emissive.png';
import broadsideFinish from '../assets/hulls/maps/broadside-finish.png';
import weaverAlbedo from '../assets/hulls/maps/weaver-albedo.png';
import weaverHeight from '../assets/hulls/maps/weaver-height.png';
import weaverEmissive from '../assets/hulls/maps/weaver-emissive.png';
import weaverFinish from '../assets/hulls/maps/weaver-finish.png';
import thuribleAlbedo from '../assets/hulls/maps/thurible-albedo.png';
import thuribleHeight from '../assets/hulls/maps/thurible-height.png';
import thuribleEmissive from '../assets/hulls/maps/thurible-emissive.png';
import thuribleFinish from '../assets/hulls/maps/thurible-finish.png';
import thuribleBathAlbedo from '../assets/hulls/maps/thurible-bathyarch-albedo.png';
import thuribleBathHeight from '../assets/hulls/maps/thurible-bathyarch-height.png';
import thuribleBathEmissive from '../assets/hulls/maps/thurible-bathyarch-emissive.png';
import thuribleBathFinish from '../assets/hulls/maps/thurible-bathyarch-finish.png';
import thuriblePelAlbedo from '../assets/hulls/maps/thurible-pelagia-albedo.png';
import thuriblePelHeight from '../assets/hulls/maps/thurible-pelagia-height.png';
import thuriblePelEmissive from '../assets/hulls/maps/thurible-pelagia-emissive.png';
import thuriblePelFinish from '../assets/hulls/maps/thurible-pelagia-finish.png';
import thuribleHadAlbedo from '../assets/hulls/maps/thurible-hadron-albedo.png';
import thuribleHadHeight from '../assets/hulls/maps/thurible-hadron-height.png';
import thuribleHadEmissive from '../assets/hulls/maps/thurible-hadron-emissive.png';
import thuribleHadFinish from '../assets/hulls/maps/thurible-hadron-finish.png';
import lanceAlbedo from '../assets/hulls/maps/lance-albedo.png';
import lanceHeight from '../assets/hulls/maps/lance-height.png';
import lanceEmissive from '../assets/hulls/maps/lance-emissive.png';
import lanceFinish from '../assets/hulls/maps/lance-finish.png';
import furnaceAlbedo from '../assets/hulls/maps/furnace-albedo.png';
import furnaceHeight from '../assets/hulls/maps/furnace-height.png';
import furnaceEmissive from '../assets/hulls/maps/furnace-emissive.png';
import furnaceFinish from '../assets/hulls/maps/furnace-finish.png';
import blightAlbedo from '../assets/hulls/maps/blight-albedo.png';
import blightHeight from '../assets/hulls/maps/blight-height.png';
import blightEmissive from '../assets/hulls/maps/blight-emissive.png';
import blightFinish from '../assets/hulls/maps/blight-finish.png';
import lureAlbedo from '../assets/hulls/maps/lure-albedo.png';
import lureHeight from '../assets/hulls/maps/lure-height.png';
import lureEmissive from '../assets/hulls/maps/lure-emissive.png';
import lureFinish from '../assets/hulls/maps/lure-finish.png';
import lureBathAlbedo from '../assets/hulls/maps/lure-bathyarch-albedo.png';
import lureBathHeight from '../assets/hulls/maps/lure-bathyarch-height.png';
import lureBathEmissive from '../assets/hulls/maps/lure-bathyarch-emissive.png';
import lureBathFinish from '../assets/hulls/maps/lure-bathyarch-finish.png';
import lurePelAlbedo from '../assets/hulls/maps/lure-pelagia-albedo.png';
import lurePelHeight from '../assets/hulls/maps/lure-pelagia-height.png';
import lurePelEmissive from '../assets/hulls/maps/lure-pelagia-emissive.png';
import lurePelFinish from '../assets/hulls/maps/lure-pelagia-finish.png';
import lureHadAlbedo from '../assets/hulls/maps/lure-hadron-albedo.png';
import lureHadHeight from '../assets/hulls/maps/lure-hadron-height.png';
import lureHadEmissive from '../assets/hulls/maps/lure-hadron-emissive.png';
import lureHadFinish from '../assets/hulls/maps/lure-hadron-finish.png';
import tocsinAlbedo from '../assets/hulls/maps/tocsin-albedo.png';
import tocsinHeight from '../assets/hulls/maps/tocsin-height.png';
import tocsinEmissive from '../assets/hulls/maps/tocsin-emissive.png';
import tocsinFinish from '../assets/hulls/maps/tocsin-finish.png';
import caissonAlbedo from '../assets/hulls/maps/caisson-albedo.png';
import caissonHeight from '../assets/hulls/maps/caisson-height.png';
import caissonEmissive from '../assets/hulls/maps/caisson-emissive.png';
import caissonFinish from '../assets/hulls/maps/caisson-finish.png';
import reedAlbedo from '../assets/hulls/maps/reed-albedo.png';
import reedHeight from '../assets/hulls/maps/reed-height.png';
import reedEmissive from '../assets/hulls/maps/reed-emissive.png';
import reedFinish from '../assets/hulls/maps/reed-finish.png';
import bowerAlbedo from '../assets/hulls/maps/bower-albedo.png';
import bowerHeight from '../assets/hulls/maps/bower-height.png';
import bowerEmissive from '../assets/hulls/maps/bower-emissive.png';
import bowerFinish from '../assets/hulls/maps/bower-finish.png';
import gantryAlbedo from '../assets/hulls/maps/gantry-albedo.png';
import gantryHeight from '../assets/hulls/maps/gantry-height.png';
import gantryEmissive from '../assets/hulls/maps/gantry-emissive.png';
import gantryFinish from '../assets/hulls/maps/gantry-finish.png';
import rootstockAlbedo from '../assets/hulls/maps/rootstock-albedo.png';
import rootstockHeight from '../assets/hulls/maps/rootstock-height.png';
import rootstockEmissive from '../assets/hulls/maps/rootstock-emissive.png';
import rootstockFinish from '../assets/hulls/maps/rootstock-finish.png';
import succentorAlbedo from '../assets/hulls/maps/succentor-albedo.png';
import succentorHeight from '../assets/hulls/maps/succentor-height.png';
import succentorEmissive from '../assets/hulls/maps/succentor-emissive.png';
import succentorFinish from '../assets/hulls/maps/succentor-finish.png';
import offertoryAlbedo from '../assets/hulls/maps/offertory-albedo.png';
import offertoryHeight from '../assets/hulls/maps/offertory-height.png';
import offertoryEmissive from '../assets/hulls/maps/offertory-emissive.png';
import offertoryFinish from '../assets/hulls/maps/offertory-finish.png';
import sparkAlbedo from '../assets/hulls/maps/spark-albedo.png';
import sparkHeight from '../assets/hulls/maps/spark-height.png';
import sparkEmissive from '../assets/hulls/maps/spark-emissive.png';
import sparkFinish from '../assets/hulls/maps/spark-finish.png';
import runnerAlbedo from '../assets/hulls/maps/runner-albedo.png';
import runnerHeight from '../assets/hulls/maps/runner-height.png';
import runnerEmissive from '../assets/hulls/maps/runner-emissive.png';
import runnerFinish from '../assets/hulls/maps/runner-finish.png';
import trebleAlbedo from '../assets/hulls/maps/treble-albedo.png';
import trebleHeight from '../assets/hulls/maps/treble-height.png';
import trebleEmissive from '../assets/hulls/maps/treble-emissive.png';
import trebleFinish from '../assets/hulls/maps/treble-finish.png';
import versicleAlbedo from '../assets/hulls/maps/versicle-albedo.png';
import versicleHeight from '../assets/hulls/maps/versicle-height.png';
import versicleEmissive from '../assets/hulls/maps/versicle-emissive.png';
import versicleFinish from '../assets/hulls/maps/versicle-finish.png';

/**
 * Pixels per world metre the maps were baked at. The maps carry no metadata,
 * so their pixel dimensions divided by this ARE the hull's metre extents —
 * this constant is the contract with tools/hull-maps/build.mjs and must match
 * the MAP_PPM there.
 */
export const MAP_PPM = 4;

interface MapUrls {
  albedo: string;
  height: string;
  emissive: string;
  finish: string;
}

/** Canonical model per kind — serves every faction until a variant lands. */
const KIND_MAP_URL: Partial<Record<UnitKind, MapUrls>> = {
  [UnitKind.LightScout]: {
    albedo: lightScoutAlbedo,
    height: lightScoutHeight,
    emissive: lightScoutEmissive,
    finish: lightScoutFinish,
  },
  [UnitKind.Corvette]: {
    albedo: corvetteAlbedo,
    height: corvetteHeight,
    emissive: corvetteEmissive,
    finish: corvetteFinish,
  },
  [UnitKind.Cruiser]: {
    albedo: cruiserAlbedo,
    height: cruiserHeight,
    emissive: cruiserEmissive,
    finish: cruiserFinish,
  },
  [UnitKind.Harvester]: {
    albedo: harvesterAlbedo,
    height: harvesterHeight,
    emissive: harvesterEmissive,
    finish: harvesterFinish,
  },
  [UnitKind.AbyssalSubmersible]: {
    albedo: abyssalAlbedo,
    height: abyssalHeight,
    emissive: abyssalEmissive,
    finish: abyssalFinish,
  },
  // The cohort hull and the Order's line hull: the Chorister's canonical
  // model is the Directorate's (it carries no lock, like the Submersible);
  // the Clarion is the Knights' alone.
  [UnitKind.Chorister]: {
    albedo: choristerAlbedo,
    height: choristerHeight,
    emissive: choristerEmissive,
    finish: choristerFinish,
  },
  [UnitKind.Clarion]: {
    albedo: clarionAlbedo,
    height: clarionHeight,
    emissive: clarionEmissive,
    finish: clarionFinish,
  },
  // The rung's roster (#466): each hull is one navy's, so its model is the
  // kind's canonical one and no variant dimension exists — the signature
  // structures' rule in structureMaps.ts, applied to hulls.
  [UnitKind.Tender]: {
    albedo: tenderAlbedo,
    height: tenderHeight,
    emissive: tenderEmissive,
    finish: tenderFinish,
  },
  [UnitKind.Bulwark]: {
    albedo: bulwarkAlbedo,
    height: bulwarkHeight,
    emissive: bulwarkEmissive,
    finish: bulwarkFinish,
  },
  [UnitKind.Spinner]: {
    albedo: spinnerAlbedo,
    height: spinnerHeight,
    emissive: spinnerEmissive,
    finish: spinnerFinish,
  },
  [UnitKind.Sower]: {
    albedo: sowerAlbedo,
    height: sowerHeight,
    emissive: sowerEmissive,
    finish: sowerFinish,
  },
  [UnitKind.Precentor]: {
    albedo: precentorAlbedo,
    height: precentorHeight,
    emissive: precentorEmissive,
    finish: precentorFinish,
  },
  [UnitKind.Dredge]: {
    albedo: dredgeAlbedo,
    height: dredgeHeight,
    emissive: dredgeEmissive,
    finish: dredgeFinish,
  },
  [UnitKind.Cantus]: {
    albedo: cantusAlbedo,
    height: cantusHeight,
    emissive: cantusEmissive,
    finish: cantusFinish,
  },
  [UnitKind.Reciter]: {
    albedo: reciterAlbedo,
    height: reciterHeight,
    emissive: reciterEmissive,
    finish: reciterFinish,
  },
  // The mid-tier (#531), on the rung's rule: one navy's hull, so the kind's
  // canonical model and no variant dimension.
  [UnitKind.Derrick]: {
    albedo: derrickAlbedo,
    height: derrickHeight,
    emissive: derrickEmissive,
    finish: derrickFinish,
  },
  [UnitKind.Responsory]: {
    albedo: responsoryAlbedo,
    height: responsoryHeight,
    emissive: responsoryEmissive,
    finish: responsoryFinish,
  },
  // The transports (#783), on the rung's rule: one navy's hull each, so the
  // kind's canonical model. The Verger's Directorate model is the canonical
  // one; the other three navies' variants (#1438) are dormant since #1582
  // locked it (docs/models-plan.md §3.4).
  [UnitKind.Freighter]: {
    albedo: freighterAlbedo,
    height: freighterHeight,
    emissive: freighterEmissive,
    finish: freighterFinish,
  },
  [UnitKind.Drifter]: {
    albedo: drifterAlbedo,
    height: drifterHeight,
    emissive: drifterEmissive,
    finish: drifterFinish,
  },
  [UnitKind.Verger]: {
    albedo: vergerAlbedo,
    height: vergerHeight,
    emissive: vergerEmissive,
    finish: vergerFinish,
  },
  [UnitKind.Antiphon]: {
    albedo: antiphonAlbedo,
    height: antiphonHeight,
    emissive: antiphonEmissive,
    finish: antiphonFinish,
  },
  // The scouts (#784), on the same rule: one navy's hull each, so the kind's
  // canonical model. The Acolyte's Directorate model is the canonical one;
  // VARIANT_MAP_URL's other-navy entries (#1439) are dormant, as the
  // Verger's are.
  [UnitKind.Beacon]: {
    albedo: beaconAlbedo,
    height: beaconHeight,
    emissive: beaconEmissive,
    finish: beaconFinish,
  },
  [UnitKind.Glider]: {
    albedo: gliderAlbedo,
    height: gliderHeight,
    emissive: gliderEmissive,
    finish: gliderFinish,
  },
  [UnitKind.Acolyte]: {
    albedo: acolyteAlbedo,
    height: acolyteHeight,
    emissive: acolyteEmissive,
    finish: acolyteFinish,
  },
  [UnitKind.Herald]: {
    albedo: heraldAlbedo,
    height: heraldHeight,
    emissive: heraldEmissive,
    finish: heraldFinish,
  },
  // The ordnance hulls (#785), on the same rule: one navy's hull each, so
  // the kind's canonical model. The Thurible's Directorate model is the
  // canonical one; VARIANT_MAP_URL's other-navy entries (#1440) are dormant,
  // as the Verger's are.
  [UnitKind.Broadside]: {
    albedo: broadsideAlbedo,
    height: broadsideHeight,
    emissive: broadsideEmissive,
    finish: broadsideFinish,
  },
  [UnitKind.Weaver]: {
    albedo: weaverAlbedo,
    height: weaverHeight,
    emissive: weaverEmissive,
    finish: weaverFinish,
  },
  [UnitKind.Thurible]: {
    albedo: thuribleAlbedo,
    height: thuribleHeight,
    emissive: thuribleEmissive,
    finish: thuribleFinish,
  },
  [UnitKind.Lance]: {
    albedo: lanceAlbedo,
    height: lanceHeight,
    emissive: lanceEmissive,
    finish: lanceFinish,
  },
  // The siege hulls (#786), on the same rule: one navy's hull each, so the
  // kind's canonical model, and three of the four baked in their working
  // state — ladders run out, fan spread, bell braced. The Lure's Directorate
  // model is the canonical one; VARIANT_MAP_URL's other-navy entries (#1441)
  // are dormant, as the Verger's are.
  [UnitKind.Furnace]: {
    albedo: furnaceAlbedo,
    height: furnaceHeight,
    emissive: furnaceEmissive,
    finish: furnaceFinish,
  },
  [UnitKind.Blight]: {
    albedo: blightAlbedo,
    height: blightHeight,
    emissive: blightEmissive,
    finish: blightFinish,
  },
  [UnitKind.Lure]: {
    albedo: lureAlbedo,
    height: lureHeight,
    emissive: lureEmissive,
    finish: lureFinish,
  },
  [UnitKind.Tocsin]: {
    albedo: tocsinAlbedo,
    height: tocsinHeight,
    emissive: tocsinEmissive,
    finish: tocsinFinish,
  },
  // The line hulls and the anchor (#787): the Consortium's line hull and the
  // Commune's line hull and its anchor, all three faction-locked, so each
  // model is the kind's canonical one and none takes the Chorister's rule.
  // The Bower is baked grown out, the state it anchors in; its cloud is drawn
  // around the hull by the renderer and is not in the model.
  [UnitKind.Caisson]: {
    albedo: caissonAlbedo,
    height: caissonHeight,
    emissive: caissonEmissive,
    finish: caissonFinish,
  },
  [UnitKind.Reed]: {
    albedo: reedAlbedo,
    height: reedHeight,
    emissive: reedEmissive,
    finish: reedFinish,
  },
  [UnitKind.Bower]: {
    albedo: bowerAlbedo,
    height: bowerHeight,
    emissive: bowerEmissive,
    finish: bowerFinish,
  },
  // The carriers and their craft (#840): one pair a navy, all eight
  // faction-locked, so each model is the kind's canonical one and none takes
  // the Chorister's rule. Every deck is baked empty; a craft is drawn as
  // itself, from its own maps, wherever it is in the water.
  [UnitKind.Gantry]: {
    albedo: gantryAlbedo,
    height: gantryHeight,
    emissive: gantryEmissive,
    finish: gantryFinish,
  },
  [UnitKind.Rootstock]: {
    albedo: rootstockAlbedo,
    height: rootstockHeight,
    emissive: rootstockEmissive,
    finish: rootstockFinish,
  },
  [UnitKind.Succentor]: {
    albedo: succentorAlbedo,
    height: succentorHeight,
    emissive: succentorEmissive,
    finish: succentorFinish,
  },
  [UnitKind.Offertory]: {
    albedo: offertoryAlbedo,
    height: offertoryHeight,
    emissive: offertoryEmissive,
    finish: offertoryFinish,
  },
  [UnitKind.Spark]: {
    albedo: sparkAlbedo,
    height: sparkHeight,
    emissive: sparkEmissive,
    finish: sparkFinish,
  },
  [UnitKind.Runner]: {
    albedo: runnerAlbedo,
    height: runnerHeight,
    emissive: runnerEmissive,
    finish: runnerFinish,
  },
  [UnitKind.Treble]: {
    albedo: trebleAlbedo,
    height: trebleHeight,
    emissive: trebleEmissive,
    finish: trebleFinish,
  },
  [UnitKind.Versicle]: {
    albedo: versicleAlbedo,
    height: versicleHeight,
    emissive: versicleEmissive,
    finish: versicleFinish,
  },
};

/**
 * Faction-specific variant models: a hull re-designed in another faction's
 * shape language, not just recoloured. Added per approved model, exactly like
 * KIND_MAP_URL entries; slugs in build.mjs carry the faction suffix
 * (e.g. corvette-bathyarch).
 */
const VARIANT_MAP_URL: Partial<Record<Faction, Partial<Record<UnitKind, MapUrls>>>> = {
  // Pelagia is the canonical navy for most hulls, so its variants are the
  // kinds whose canonical model belongs to another faction.
  [Faction.Pelagia]: {
    [UnitKind.AbyssalSubmersible]: {
      albedo: abyssalPelAlbedo,
      height: abyssalPelHeight,
      emissive: abyssalPelEmissive,
      finish: abyssalPelFinish,
    },
    [UnitKind.Chorister]: {
      albedo: choristerPelAlbedo,
      height: choristerPelHeight,
      emissive: choristerPelEmissive,
      finish: choristerPelFinish,
    },
    [UnitKind.Verger]: {
      albedo: vergerPelAlbedo,
      height: vergerPelHeight,
      emissive: vergerPelEmissive,
      finish: vergerPelFinish,
    },
    [UnitKind.Acolyte]: {
      albedo: acolytePelAlbedo,
      height: acolytePelHeight,
      emissive: acolytePelEmissive,
      finish: acolytePelFinish,
    },
    [UnitKind.Thurible]: {
      albedo: thuriblePelAlbedo,
      height: thuriblePelHeight,
      emissive: thuriblePelEmissive,
      finish: thuriblePelFinish,
    },
    [UnitKind.Lure]: {
      albedo: lurePelAlbedo,
      height: lurePelHeight,
      emissive: lurePelEmissive,
      finish: lurePelFinish,
    },
  },
  [Faction.Bathyarch]: {
    [UnitKind.LightScout]: {
      albedo: lightScoutBathAlbedo,
      height: lightScoutBathHeight,
      emissive: lightScoutBathEmissive,
      finish: lightScoutBathFinish,
    },
    [UnitKind.Corvette]: {
      albedo: corvetteBathAlbedo,
      height: corvetteBathHeight,
      emissive: corvetteBathEmissive,
      finish: corvetteBathFinish,
    },
    [UnitKind.Harvester]: {
      albedo: harvesterBathAlbedo,
      height: harvesterBathHeight,
      emissive: harvesterBathEmissive,
      finish: harvesterBathFinish,
    },
    [UnitKind.Cruiser]: {
      albedo: cruiserBathAlbedo,
      height: cruiserBathHeight,
      emissive: cruiserBathEmissive,
      finish: cruiserBathFinish,
    },
    [UnitKind.AbyssalSubmersible]: {
      albedo: abyssalBathAlbedo,
      height: abyssalBathHeight,
      emissive: abyssalBathEmissive,
      finish: abyssalBathFinish,
    },
    [UnitKind.Chorister]: {
      albedo: choristerBathAlbedo,
      height: choristerBathHeight,
      emissive: choristerBathEmissive,
      finish: choristerBathFinish,
    },
    [UnitKind.Verger]: {
      albedo: vergerBathAlbedo,
      height: vergerBathHeight,
      emissive: vergerBathEmissive,
      finish: vergerBathFinish,
    },
    [UnitKind.Acolyte]: {
      albedo: acolyteBathAlbedo,
      height: acolyteBathHeight,
      emissive: acolyteBathEmissive,
      finish: acolyteBathFinish,
    },
    [UnitKind.Thurible]: {
      albedo: thuribleBathAlbedo,
      height: thuribleBathHeight,
      emissive: thuribleBathEmissive,
      finish: thuribleBathFinish,
    },
    [UnitKind.Lure]: {
      albedo: lureBathAlbedo,
      height: lureBathHeight,
      emissive: lureBathEmissive,
      finish: lureBathFinish,
    },
  },
  [Faction.Directorate]: {
    [UnitKind.LightScout]: {
      albedo: lightScoutDirAlbedo,
      height: lightScoutDirHeight,
      emissive: lightScoutDirEmissive,
      finish: lightScoutDirFinish,
    },
    [UnitKind.Corvette]: {
      albedo: corvetteDirAlbedo,
      height: corvetteDirHeight,
      emissive: corvetteDirEmissive,
      finish: corvetteDirFinish,
    },
    [UnitKind.Harvester]: {
      albedo: harvesterDirAlbedo,
      height: harvesterDirHeight,
      emissive: harvesterDirEmissive,
      finish: harvesterDirFinish,
    },
    [UnitKind.Cruiser]: {
      albedo: cruiserDirAlbedo,
      height: cruiserDirHeight,
      emissive: cruiserDirEmissive,
      finish: cruiserDirFinish,
    },
  },
  [Faction.Hadron]: {
    [UnitKind.LightScout]: {
      albedo: lightScoutHadAlbedo,
      height: lightScoutHadHeight,
      emissive: lightScoutHadEmissive,
      finish: lightScoutHadFinish,
    },
    [UnitKind.Corvette]: {
      albedo: corvetteHadAlbedo,
      height: corvetteHadHeight,
      emissive: corvetteHadEmissive,
      finish: corvetteHadFinish,
    },
    [UnitKind.Cruiser]: {
      albedo: cruiserHadAlbedo,
      height: cruiserHadHeight,
      emissive: cruiserHadEmissive,
      finish: cruiserHadFinish,
    },
    [UnitKind.Harvester]: {
      albedo: harvesterHadAlbedo,
      height: harvesterHadHeight,
      emissive: harvesterHadEmissive,
      finish: harvesterHadFinish,
    },
    [UnitKind.AbyssalSubmersible]: {
      albedo: abyssalHadAlbedo,
      height: abyssalHadHeight,
      emissive: abyssalHadEmissive,
      finish: abyssalHadFinish,
    },
    [UnitKind.Chorister]: {
      albedo: choristerHadAlbedo,
      height: choristerHadHeight,
      emissive: choristerHadEmissive,
      finish: choristerHadFinish,
    },
    [UnitKind.Verger]: {
      albedo: vergerHadAlbedo,
      height: vergerHadHeight,
      emissive: vergerHadEmissive,
      finish: vergerHadFinish,
    },
    [UnitKind.Acolyte]: {
      albedo: acolyteHadAlbedo,
      height: acolyteHadHeight,
      emissive: acolyteHadEmissive,
      finish: acolyteHadFinish,
    },
    [UnitKind.Thurible]: {
      albedo: thuribleHadAlbedo,
      height: thuribleHadHeight,
      emissive: thuribleHadEmissive,
      finish: thuribleHadFinish,
    },
    [UnitKind.Lure]: {
      albedo: lureHadAlbedo,
      height: lureHadHeight,
      emissive: lureHadEmissive,
      finish: lureHadFinish,
    },
  },
};

export interface HullMap {
  /** Alpha is the hull mask; RGB is the model's own (faction-specific) livery. */
  albedo: HTMLImageElement;
  height: HTMLImageElement;
  emissive: HTMLImageElement;
  /** The albedo without the navy's trim sheet: what a pixel's share of ink is read from. */
  finish: HTMLImageElement;
  /** Hull extents in pixels — metres × MAP_PPM. */
  widthPx: number;
  heightPx: number;
}

/** Keyed 'kind' for canonical models, 'faction:kind' for variants. */
const maps = new Map<string, HullMap>();
/**
 * One decode per key, however many hulls ask. A canonical model serves every
 * faction, so two navies asking for the same kind must share the job rather
 * than decode it twice; and a key that failed stays failed — its lookup drops
 * a level, and a retry per frame would only repeat the miss.
 */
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
 * Decode the maps one hull needs as one faction fields it — and only those
 * (#442). A match touches one navy's hulls, so decoding every model on the
 * disk at match start spent most of its work on navies not in the water.
 *
 * The lookup chain `hullMap` reads is built here in the same order: the
 * faction's variant when one is approved, falling to the kind's canonical
 * model if the variant is absent or fails to decode, and to nothing — the
 * procedural bake in hullTextures.ts — when the kind has no model at all.
 * A map that fails to decode is simply absent rather than an error, the same
 * failure posture as the concept-art plates.
 */
export async function loadHullMap(kind: UnitKind, faction: Faction): Promise<void> {
  const variant = VARIANT_MAP_URL[faction]?.[kind];
  if (variant !== undefined) {
    const key = `${faction}:${kind}`;
    await decodeInto(key, variant);
    if (maps.has(key)) return;
  }
  const canonical = KIND_MAP_URL[kind];
  if (canonical !== undefined) await decodeInto(`${kind}`, canonical);
}

/**
 * The decoded maps for a hull as a faction fields it: the faction's own
 * variant when one is approved, the kind's canonical model otherwise, null
 * when the kind has no model at all — or none decoded yet; `loadHullMap` is
 * what makes this answer.
 */
export function hullMap(kind: UnitKind, faction: Faction): HullMap | null {
  return maps.get(`${faction}:${kind}`) ?? maps.get(`${kind}`) ?? null;
}
