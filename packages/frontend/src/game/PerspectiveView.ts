/**
 * The conn view — the world half of the shipped renderer, Phases 1–5 of
 * docs/three-layer-ocean.md.
 *
 * Since Phase 5 this is not a toggle beside the chart; it IS the world. The
 * authored ground renders as a real heightfield (perspectiveTerrain.ts)
 * wearing the seabed bake as its skin, roofed passages as stone over a hole
 * with their route drawn on top (passages.ts), the map edge as a rim and a
 * skirt of deep water; the player's own force sails as the approved
 * roster models (rosterModels.ts) at true depth, with the flat baked sprites
 * as the loading fallback. A live Tier-4 enemy hull or structure track is
 * drawn the same way (#1531, #1539): EchoRenderer hands it over with
 * `setTracks`, and nothing else about the enemy ever reaches this class.
 * Bounded orbit is the default; the development flight study shares its projection.
 *
 * Everything else on screen — contacts, rings, hazards, marks, bars, the whole
 * HUD — is drawn by EchoRenderer on the transparent Pixi canvas composited
 * above this one, *through* this class's camera: `resolveGround` turns a
 * pointer into water, `projectPoint` turns water into pixels, and the pan /
 * zoom / focus verbs move the one camera both canvases share. One projection,
 * two painters, no second opinion about where anything is.
 *
 * Rules carried over intact, because a renderer change must never be a rules
 * change: server-authoritative fidelity (this class draws own-force payloads
 * and the live Tier-4 tracks the chart passes it, which carry nothing a
 * track did not already earn), texture-not-information
 * (the detail relief is render-only), and glow-is-loudness (model lamps swing
 * with live SIG on the gate-3 curve).
 */

import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Frustum,
  Group,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
  type WebGLRenderTarget,
} from 'three';
import {
  CAMERA_FEEL,
  DEPTH,
  Faction,
  FLIGHT_CAMERA,
  GARDEN_MAPS,
  HIGH_GRAPHICS,
  LOW_GRAPHICS,
  MODEL_LIGHTING,
  MOVEMENT,
  SelfEventKind,
  SIM,
  WORLD,
  WORLD_REGIONS,
  clampToRect,
  detailGround,
  detailOwner,
  detailRect,
  exteriorDistanceM,
  statsFor,
  structureStatsFor,
  surroundFor,
  worldRegionById,
  type EchoSnapshot,
  type GroundCells,
  type PlanRect,
  type WorldRegion,
  type OwnStructure,
  type OwnOrdnance,
  type OwnUnit,
  type PublicLandmark,
  type ResourceNodeInfo,
  type StructureKind,
  type UnitKind,
} from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { FACTION_PALETTE, sigColor, UI, WORLD_LIGHT, type PaletteName } from './palette.ts';
import { DepthCues } from './depthCues.ts';
import {
  bakeSeabed,
  bakeSeabedInSlices,
  CIVIC_LAMP_LEVEL,
  civicLamps,
  EMBER_GAIN,
  emberFlicker,
  ERODED_MAPS,
  erodedGroundAtM,
  LIT_ALBEDO_GAIN,
  bakeSeabedRect,
  columnsOf,
  rebakeRect,
  rebakeSeabedCells,
  SEABED_PX_PER_CELL,
  seabedRange,
  seabedSeed,
  ventEmbers,
  type BakeOptions,
  type CellRect,
  type CivicLamp,
  type LitBake,
  type SeabedRange,
  type VentEmber,
} from './seabed.ts';
import {
  BIOME_FIELDS,
  buildHeightGrid,
  edgeRing,
  type EdgePoint,
  gridIndices,
  patchHeightGrid,
  type HeightGrid,
  DEPTH_VISUAL_M_PER_M,
  depthToWorldY,
  onTriangles,
  rockTopDepthM,
  seabedDepthAtM,
} from './perspectiveTerrain.ts';
import { CONN_FOV_DEG as FOV_DEG, groundPxPerM, hullReadabilityScale } from './readability.ts';
import { hullSpriteCanvas, hullSpriteSizeM, primeHullArt } from './hullTextures.ts';
import {
  primeStructureArt,
  structureSpriteCanvas,
  structureSpriteSizeM,
} from './structureTextures.ts';
import { ACTIVE_PALETTE } from './palette.ts';
import {
  applyLiveGlow,
  rosterModelInstance,
  slugFor,
  highVariant,
  standingY,
  type RosterModelInstance,
  type RosterModelKey,
} from './rosterModels.ts';
import { RosterBatches } from './rosterBatches.ts';
import { standBesideWall } from './besideWall.ts';
import {
  buildRoofGeometry,
  roofedPassages,
  roofOver,
  roofSurfaceDepthM,
  ROOF_OPEN_OPACITY,
  type Passages,
} from './passages.ts';
import { installRoofStone, ROOF_GRAIN_ATTRIBUTE } from './roofStone.ts';
import { OwnMotion, type Attitude } from './ownMotion.ts';
import { OrdnanceLayer } from './ordnanceLayer.ts';
import { HullWake, wakeStrength, type WakeSource } from './hullWake.ts';
import { HullHits, flashedGlow, hitStrength } from './hullHit.ts';
import { Wrecks } from './hullWreck.ts';
import { GunFire, isSiegeHull } from './gunFire.ts';
import { hasGoneOff, OwnBlasts } from './ownBlast.ts';
import { SiltPlume, plumeStrength, type PlumeSource } from './siltPlume.ts';
import { WorkLights } from './workLight.ts';
import { EnvironmentLayer, type StudySwitches } from './environmentLayer.ts';
import { createWaterEnvironment, keepsGlowOutsideToneMapping } from './modelLighting.ts';
import { BeamMotes } from './beamMotes.ts';
import { GroundShadows, type GroundShadow } from './groundShadows.ts';
import { HighFrame, openWaterSurface, WORLD_LAYER } from './highFrame.ts';
import {
  heightsBefore,
  paintBefore,
  RisingRock,
  type GroundBefore,
  type LateWrite,
  type Pixels,
  type PaintBefore,
} from './risingRock.ts';
import { setHullPools, setHullSources } from './hullLight.ts';
import { writeLanternSpill } from './lanternSpill.ts';
import {
  installLitGround,
  installLitRoof,
  LID_SHADE_UNIFORMS,
  litGroundBytes,
  litGroundSurface,
  litSurface,
  type LitGroundSurface,
} from './litGround.ts';
import {
  bakeSessionSkins,
  disposeSkins,
  sameTerms,
  type SessionSkins,
  type SkinTerms,
} from './sessionSkins.ts';
import {
  apronSilt,
  type ApronSilt,
  bakeLitApron,
  installLitBorder,
  LIT_APRON_PX_PER_CELL,
  type LitApron,
  litApronSurface,
  lightsPastEdge,
  patchApronSilt,
  shadeLitApron,
  rimShadeTexture,
  writeRimShade,
} from './litApron.ts';
import { lidShadeWeight, lidVisibility, writeLidShade } from './lidShade.ts';
import {
  bakeOuterLit,
  drainOuterShade,
  installOuterFall,
  OUTER_FALL_ATTRIBUTE,
  outerMesh,
} from './outerGround.ts';
import {
  highRefusal,
  publishGraphicsQualityStatus,
  type GraphicsQuality,
  type GraphicsQualityState,
} from './graphicsQuality.ts';
import { repaintWaterHue, waterHueTexture } from './waterMedium.ts';
import {
  layPoolHeights,
  POOL_PX_PER_CELL,
  poolTexture,
  reefGlows,
  reefLights,
  relightPools,
  dimSource,
  sourceCells,
  volumeInstances,
  lampLights,
  worldLightsOf,
  type PoolImage,
  type SourceCells,
  type WorldLight,
  type WorldLightSite,
} from './worldLights.ts';
import {
  GROUND_HEIGHT_PX_PER_CELL,
  groundHeightTexture,
  patchGroundHeights,
  hullLamps,
  isWorkLit,
  NO_GROUND,
  searchlightCount,
  searchlightsOf,
  setSearchlights,
  type Searchlight,
  type SearchlightHull,
  type SearchlightStructure,
} from './searchlights.ts';
import { castSees, SearchlightCast } from './searchlightCast.ts';
import { HULL_LAMPS } from './hullLampSeats.ts';
import { GLOW_FACTOR_MAX, GLOW_FACTOR_MIN, SIG_GLOW_EFOLD } from './glow.ts';
import { VeilField, VEIL_FLOOR_RGB, veilShade, type VeilListener } from './acousticVeil.ts';
import {
  installSurveyInk,
  patchSurveyCellClasses,
  surveyCellClasses,
  surveyCellTexture,
} from './surveyInk.ts';
import { forgetRoundedCells } from './roundedCells.ts';
import {
  BACKDROP_SPAN_M,
  installWaterFog,
  MarineSnow,
  STUDY_SNOW_NEAR,
  STUDY_SNOW_NEAR_COUNT,
  STUDY_SNOW_NEAR_SEABED_FOCUS_M,
  STUDY_SNOW_NEAR_SPREAD_PER_ENTRY_M,
  waterColorAt,
  WaterBackdrop,
  fogDensityFor,
  waterColumnDensity,
  waterReachM,
  waterTransmittance,
  blendSwimByCoverage,
} from './water.ts';
import { FrameCost, FrameParts, ms, type FrameAdds } from './frameCost.ts';
import { GpuTimer } from './gpuTimer.ts';
import { GpuQueueLoad } from './gpuQueueLoad.ts';
import { lampScreen } from './lampScreen.ts';
import { coverLamps, LampHaloPass, type HaloSplat } from './lampHaloPass.ts';
import { LAMP_HALO } from './lampHalo.ts';
import { publishLampHaloStatus } from './lampHaloStatus.ts';
import { gatherHaloSplats } from './haloSource.ts';
import { ChromaticSplit } from './chromaticSplit.ts';
import { columnsFor, glassSpan, InkOcclusion } from './inkOcclusion.ts';
import { FURNITURE_OUTLINE_ALPHA } from './ladder.ts';
import { FaunaStipple } from './faunaStipple.ts';
import { DREAM_LOOP } from './dreamLoop.ts';
import { ARCH_STUDY_ON, landmarksFor } from './archStudy.ts';
import { maskTarget, readMaterialMask, type MaskPixels } from './archMask.ts';
import { installDistanceGrade, setDistanceGrade } from './distanceGrade.ts';
import {
  duneSource,
  groundBasaltCells,
  groundBasaltTexture,
  groundDetailCells,
  groundDetailTexture,
  installGroundDetail,
  patchGroundBasaltCells,
  patchGroundDetailCells,
  SEABED_DETAIL_ON,
  type GroundDetailUniforms,
} from './seabedDetail.ts';
import {
  mapPlacements,
  stoneSeats,
  type MapDressing,
  type KelpBed,
  type LandmarkStand,
  type PropPlacement,
  type StoneSeat,
} from './environment.ts';
import { installGroundSurface, type WorldLook } from './tutorialLook.ts';
import {
  apronFrame,
  apronMesh,
  baselineDepthAtM,
  assignRivals,
  detailMesh,
  detailRival,
  installApronShading,
  installOverviewShading,
  missionCells,
  paddedTerrain,
  pasteMissionGrid,
  patchApronMesh,
  sameGround,
  stepBorderStrength,
  type ApronFrameUniforms,
  type ApronPads,
  type BorderUniforms,
  type DetailRival,
  type DrawnDetail,
  type SeamHeight,
} from './worldBorder.ts';
import {
  overviewDepthAtM,
  overviewGrid,
  overviewIndices,
  overviewSkin,
  overviewVertices,
  seamHeightFor,
  seamWeight,
} from './worldOverview.ts';
import {
  DETAIL_SLICE_CELLS,
  DetailResidency,
  type DetailCandidate,
  projectedCellPx,
  wantedDetail,
} from './detailResidency.ts';
import { DreamGroundCover } from './dreamGroundCover.ts';
import { DreamLightHalos } from './dreamLightHalos.ts';
import { swayAt, type SwayOffset } from './cameraSway.ts';
import { installDisplayVeil, VEIL_SHADE_ATTRIBUTE } from './veilShading.ts';
import { flightInterval, rotateFlight, sweepFlight, type FlightReading } from './flightCamera.ts';
import { glideShare, OrbitFeel, type OrbitPart, type OrbitPose } from './cameraFeel.ts';
import { intersectGroundGrid, type GroundHit } from './groundRay.ts';

/**
 * SPEC — docs/art-direction.md "Camera & Projection": 55° below horizontal,
 * settled by the Phase-1 screenshot comparison and pinned at Phase 5.
 *
 * Since docs/free-camera.md this is where the camera *opens* and what `home()`
 * restores, not where it is held. The distinction is the whole revision: the
 * frame the old no-rotation rule made permanent is still one press away, which
 * is what lets the rest of the rig be free without stranding anyone.
 */
export const HOME_PITCH_DEG = 55;

/**
 * The dolly a commander's first sight of their own force opens at, centred on
 * it (`EchoRenderer`, "a commander starts at home"), and the dolly a launch's
 * travel ends at, on the spawn. TUNABLE; docs/world-map.md §7.6 states it, so
 * moving it edits §7.6 too. Here rather than in shared: only this package
 * reads it.
 */
export const HOME_DOLLY_M = 2_600;

/** A camera stance: its focus on the ground in the view's metres, dolly and angles. */
export interface CameraFrame {
  xM: number;
  yM: number;
  distanceM: number;
  yawDeg: number;
  pitchDeg: number;
}

/**
 * A map `widthM` by `heightM` framed whole: its middle, all of it in frame,
 * north, at the home pitch — what `fitToMap` stands on, before the first sight
 * of the force recentres on it.
 */
export function openingFrame(widthM: number, heightM: number): CameraFrame {
  return {
    xM: widthM / 2,
    yM: heightM / 2,
    distanceM: Math.max(widthM, heightM) * 1.05,
    yawDeg: 0,
    pitchDeg: HOME_PITCH_DEG,
  };
}

/**
 * SPEC — docs/free-camera.md §4: how far the orbit's pitch goes, degrees. Below
 * level it looks up at the water over the fleet, from a focus off the seabed and
 * only as far as the eye clears the ground under it: there the tilt stops
 * (`clearTilt`), and the dolly is never shortened. At exactly 90° the up vector
 * degenerates and takes the yaw with it, so the ceiling stops short: two degrees
 * of plan view is a cheaper thing to lose than the heading.
 */
const PITCH_MIN_DEG = -60;
const PITCH_MAX_DEG = 88;
/**
 * SPEC — docs/free-camera.md §4: the pitch under which the ground stops being
 * what the view looks at. A range ring is unreadable edge-on from there down,
 * so it is the band's floor while the focus is on the seabed. A focus off it,
 * raised by hand or on a followed hull, may look up past it (#2370), and a click
 * there that meets neither ground nor the focus plane is refused rather than
 * sent to the map's edge (`refusesPick`).
 */
const LEVEL_PITCH_DEG = 10;
const LEVEL_PITCH = (LEVEL_PITCH_DEG * Math.PI) / 180;

/**
 * SPEC — docs/free-camera.md §4, the one hard clamp on the rig: metres of
 * water the eye keeps above the local floor. A camera below the seabed renders
 * the inside of the terrain shell, which reads as a bug in every case and a
 * feature in none. TUNABLE.
 */
const EYE_CLEARANCE_M = 25;

/**
 * TUNABLE — docs/free-camera.md §4: metres of column one focus notch moves.
 * Exported so the input layer and the doc's table cannot drift apart.
 */
export const FOCUS_STEP_M = 150;

/**
 * TUNABLE — docs/free-camera.md §4: metres of column a pixel of the left +
 * right drag moves the focus (#1132). Fixed rather than scaled by the dolly,
 * because the drag is how a commander picks the depth of the next order, and
 * the same hand movement should mean the same depth at every zoom: 600 px is
 * the whole column, and the 100 m that tells the ground from open water is
 * twenty of them.
 */
export const FOCUS_DRAG_M_PER_PX = 5;

/** Radians per pixel of orbit drag. TUNABLE — a full turn in about 640 px of
 * yaw, and level to straight down in about 280 px. */
const ORBIT_YAW_PER_PX = (Math.PI * 2) / 640;
const ORBIT_PITCH_PER_PX = ((PITCH_MAX_DEG - LEVEL_PITCH_DEG) * Math.PI) / 180 / 280;

/**
 * TUNABLE — the gain the flat baked sprite is drawn through, so the fallback
 * and the modelled roster share one register.
 *
 * A sprite is an unlit `MeshBasicMaterial` showing the bake's own composite,
 * and that composite is already lit: `lightAndCompose` gives it a diffuse
 * term, a specular of up to 235 and a rim, because on the 2D chart nothing
 * else ever will. Drawn unlit in a scene that *does* light its meshes, it
 * simply arrives brighter than everything around it — measured over a mid
 * zoom, a Caisson's sprite ran a mean of 0.299 against a modelled hull's
 * 0.165, and clipped to pure white, which the style guide reserves for a core
 * that stays nowhere (the ping's moving front, the commit flash) and denies any
 * steady element.
 *
 * Gate 1 sanctions the procedural fallback for a hull with no approved model
 * — the Caisson, the transports, three navies' Choristers. It does not
 * sanction that hull outshining the modelled roster, which under gate 3 reads
 * as the loudest thing on the field rather than as the quietest.
 *
 * The gain is what closes that gap, and it is a *linear* one — a
 * `MeshBasicMaterial`'s colour multiplies the decoded map in working space,
 * so the 0.55 ratio those encoded means describe is this number, not 0.55.
 * It lives here, on the conn view's own material, rather than in `bake.ts`:
 * the chart is a scope and keeps the register it was drawn for. Measured back
 * over the same frame, the sprite lands at 0.145 against the two modelled
 * hulls beside it at 0.107 and 0.175, and peaks at 0.525 rather than clipping.
 */
const SPRITE_REGISTER = 0.24;

/** Pixel-ratio cap: a little sharpness traded for headroom on the low-spec
 * floor (graphics-standards.md gate 6). */
const MAX_PIXEL_RATIO = 1.5;

/**
 * TUNABLE — the longest the canvas waits on programs still linking
 * (`precompile`, #1495) before it draws anyway and waits on them in the draw,
 * as it did before. The GTX 1070 linked a board launch's first ground in about
 * 800 ms; a lost context, which never finishes a link, must not hold for good.
 */
const PROGRAM_HOLD_MAX_MS = 2_000;

/** What `projectPoint` hands the overlay painter: a screen position, the
 * local scale (for symbol sizing and stroke parity), and visibility. */
export interface ProjectedPoint {
  x: number;
  y: number;
  /** Screen pixels per world metre at this point's distance. */
  pxPerM: number;
  /** False when the point is behind the camera; skip drawing. */
  visible: boolean;
  /**
   * The world height it was projected at: the ground under it for a null
   * depth. What the chart's occlusion walk interpolates between two of them
   * rather than reading the ground again (`projectHeight`, #1692).
   */
  worldY: number;
}

/** What the lit ground reads where no source of the world's pools on it. */
const NO_POOLS = new DataTexture(new Uint8Array(4), 1, 1);
NO_POOLS.needsUpdate = true;

/** No cell whose ground the lights have still to be told of (`rebuildDressing`). */
const NO_CELLS: CellRect = { col0: 0, row0: 0, col1: -1, row1: -1 };

/**
 * What shone on a floor that rock is still to come over, each with where it is:
 * the lights of its props and embers, and the embers and lamps as points
 * (`PerspectiveView.leave`). Its props are the environment's to keep.
 */
interface LeftBehind {
  lights: readonly WorldLight[];
  embers: (VentEmber & { floorY?: number })[];
  lamps: (CivicLamp & { floorY?: number })[];
}

/**
 * Scratch for `projectPoint`. The overlay painter projects every vertex of
 * every ring through here each frame; a fresh Vector3 per call would make the
 * GC part of the frame budget.
 */
const PROJECT_TMP = new Vector3();
/** The two ends of a chart line's segment (`inkSpan`), consumed at once. */
const SPAN_A = new Vector3();
const SPAN_B = new Vector3();
/**
 * More scratch, for the same reason (#432): `resolveGround` runs per pointer
 * event, `groundQuad` and `applyCamera` per frame, and each used to allocate
 * a Raycaster, a Vector2 and a cloned Vector3 or four on the way.
 */
const RAY_TMP = new Raycaster();
// The High quality moves the ground onto the world pass's layer (highFrame.ts);
// a pointer still lands on it.
RAY_TMP.layers.enableAll();
const NDC_TMP = new Vector2();
const LOOK_TMP = new Vector3();
const DIR_TMP = new Vector3();
/** The frame's view volume and a region's box, for the detail's choice (`syncDetail`). */
const FRUSTUM_TMP = new Frustum();
const FRUSTUM_MATRIX_TMP = new Matrix4();
const BOX_TMP = new Box3();
const SWAY_TMP: SwayOffset = { right: 0, up: 0 };
const SWAY_RIGHT = new Vector3();
const SWAY_UP = new Vector3();
/** The new mode's own eye and turn while a change of mode blends into them. */
const BLEND_EYE = new Vector3();
const BLEND_TURN = new Quaternion();
/** One followed hull's drawn place, written per frame (`followedFocus`). */
const FOLLOW_AT = { x: 0, y: 0, depth: 0 };
/** Something in the water on its way to where it is drawn (`drawnInWater`), written per call. */
const WATER_AT = { x: 0, y: 0 };
/** And where the old floor had it, while rock is coming up out of that. */
const BEFORE_AT = { x: 0, y: 0 };
/** The lamp reading's box and corner; a capture reads it once a frame at most. */
const LAMP_BOX = new Box3();

/** One frame's conn canvas around the halo, for #1001's frame reading. */
interface HaloFramePixels {
  width: number;
  height: number;
  state: string;
  /** After the canvas pass, before the halo. */
  before: Uint8Array;
  /** After the halo's composite. */
  after: Uint8Array;
  /** White where an own lamp marked the stencil, black elsewhere. */
  mask: Uint8Array;
}

/** One frame's conn canvas around the chromatic split, for #1003's frame reading. */
interface SplitFramePixels {
  width: number;
  height: number;
  /** After the canvas pass and the halo, before the split. */
  before: Uint8Array;
  /** After the split. */
  after: Uint8Array;
}

/** Three's live programs, textures and geometries: a frame that adds one linked or uploaded it. */
function rendererCounts(renderer: WebGLRenderer): FrameAdds {
  const { info } = renderer;
  return {
    programs: info.programs?.length ?? 0,
    textures: info.memory.textures,
    geometries: info.memory.geometries,
  };
}

/** The canvas's drawing buffer as RGBA bytes, rows bottom-up. */
function readCanvasPixels(renderer: WebGLRenderer): Uint8Array {
  renderer.setRenderTarget(null);
  const gl = renderer.getContext();
  const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
  gl.readPixels(
    0,
    0,
    gl.drawingBufferWidth,
    gl.drawingBufferHeight,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    pixels
  );
  return pixels;
}
const LAMP_CORNER = new Vector3();

/** Every mesh one lamp material draws, measured together (lampScreen.ts). */
function lampMeshesScreen(
  root: Object3D,
  material: Material,
  camera: PerspectiveCamera,
  rect: { width: number; height: number }
): { sitesPx: number[]; areaPx: number } {
  const sitesPx: number[] = [];
  let areaPx = 0;
  root.traverse((child) => {
    if (!(child instanceof Mesh) || !child.visible) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    if (!materials.includes(material)) return;
    const reading = lampScreen(child, camera, rect);
    sitesPx.push(...reading.sitesPx.map((px) => Number(px.toFixed(2))));
    areaPx += reading.areaPx;
  });
  return { sitesPx, areaPx: Number(areaPx.toFixed(1)) };
}
/** Scratch for the ember cloud's two tokens, set from the active palette each bucket. */
const EMBER_COLOR = new Color();
const LAMP_COLOR = new Color();
/** Screen corners in NDC, the order `groundQuad` has always returned them in. */
const QUAD_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [-1, 1],
  [1, 1],
  [1, -1],
  [-1, -1],
];

/**
 * How far along a ray the ground plane is — or, when it is not there at all,
 * far enough that the caller's own cut to the map answers instead.
 *
 * A freely pitched camera can point a corner ray *above* the horizon, where
 * the ground plane lies behind the eye and the intersection is negative. The
 * honest answer is "this corner sees past the map", and the honest way to say
 * it is a point far out along the ray's own heading, which the scope cuts at
 * the map's edge (scopeBox.ts) and the culling bounds clamp to it. Answering
 * with the eye's own position instead — what `Math.max(1, t)` used to do —
 * drew a scope box collapsed to a dot at exactly the moment the player most
 * needed to know where they were looking. A level met from under it, by an eye
 * down in a trench that looks up, is no ground either: taken for one it drew the
 * box beside the eye with its far edge nearest.
 */
function groundPlaneT(originY: number, directionY: number, groundY: number): number {
  if (directionY > -1e-6) return HORIZON_T;
  const t = (groundY - originY) / directionY;
  return t > 1 ? t : HORIZON_T;
}

/** Far enough to leave any map, near enough to stay in single precision. */
const HORIZON_T = 1e6;

/**
 * How far inside the roof's own cell a click on a roof wall is drawn, metres.
 * Derived, not tuned: a hull can end its move anywhere within
 * `MOVEMENT.ARRIVAL_EPSILON_M` of its point, and following the floor reads the
 * cell the hull stopped in (`followTheFloor`). It is carried on to its point's
 * ground, but not where something holds it off, nor where the floor beyond the wall
 * is as deep and only the roof differs (#2428). Twice that keeps a hull coming
 * from the open side of a lintel stopping under the roof, so it holds over the
 * roof's floor rather than the one beyond the wall (#1227). A hull pressed
 * against a curtain it cannot pass under never arrives, which is how any move
 * to water out of reach at its depth already ends.
 */
const ROOF_INSET_M = 2 * MOVEMENT.ARRIVAL_EPSILON_M;

interface EntityHandle {
  mesh: Mesh;
  /** Its slot in the batched depth cues — the plumb line and ground shadow
   * that make band membership readable (depthCues.ts). */
  cue: number;
  /** The shadow's drawn radius, recomputed by the sync and applied per place. */
  shadowRadius: number;
  /** The player's own, and not a track: what High shadows on the ground (limit 2). */
  own: boolean;
  /** Its model's slug, which its plan is kept by (groundShadows.ts); '' with no model. */
  planKey: string;
  /** Cache key of the sprite canvas currently on the mesh. */
  spriteKey: string;
  widthM: number;
  heightM: number;
  /** The approved model, once loaded. Sprite hides while it shows. */
  model: RosterModelInstance | null;
  modelKey: string;
  /** A structure stands on its depth; a hull hangs by its centre (#955). */
  stands: boolean;
  /** Where it was last placed in the world, clearance included and beside a wall
   * drawn over it: where its wake starts (hullWake.ts), so the wake never re-reads
   * the ground. */
  drawnX: number;
  drawnY: number;
  drawnZ: number;
  /** Gate 3's lamp factor as the sync last set it, which a hit's flash lifts
   * from and returns to (hullHit.ts). */
  restGlow: number;
  /** Whether the far-zoom readability factor applies. Own entities only: a
   * track is drawn at true metres (`hullDrawScale`), so its model agrees with
   * the footprint the chart takes for it from the sprite's box. */
  scaled: boolean;
}

/**
 * A live Tier-4 enemy track, as the chart hands it to the conn view: a hull
 * (#1531) or a structure (#1539). Every field is one the server attached at
 * Tier 4: the kind or structure and the faction from Tier 3, the depth
 * floored to whole metres, and a hull's heading, which only a Track carries
 * (`Contact`, packages/shared/src/types.ts).
 */
export interface Track {
  /** The contact's opaque per-observer handle, never an entity id. */
  id: number;
  /** Exactly one of `kind` and `structure`, as on a `Contact`. */
  kind?: UnitKind;
  structure?: StructureKind;
  faction: Faction;
  x: number;
  y: number;
  depth: number;
  heading: number;
}

/** Everything one entity's sync needs, sprite path and model path alike. */
interface EntitySpec {
  spriteKey: string;
  canvas: HTMLCanvasElement | null;
  sizeM: { widthM: number; heightM: number };
  x: number;
  z: number;
  depthM: number;
  yaw: number;
  /** An own hull's bank and pitch (#1507); everything else sits level. */
  attitude?: Attitude;
  dimmed: boolean;
  /** null keeps the entity on the sprite path (construction sites, VentTap). */
  modelDesc: RosterModelKey | null;
  modelCacheKey: string;
  liveSig: number;
  restSig: number;
  /** True for a structure, whose model stands on its depth (`standingY`). */
  stands: boolean;
  /** False for a track, which takes no readability factor (`EntityHandle.scaled`). */
  scaled?: boolean;
  /**
   * True for a track. A contact's model stays whole on the canvas at both
   * qualities (rosterModels.ts `highVariant`; the owner's call on #1814).
   */
  contact?: boolean;
}

/**
 * The real rasteriser. A named function only so `mount` has a default to
 * declare — production has no other renderer, and this is the whole of it.
 */
function glRenderer(): WebGLRenderer {
  // The stencil is the lamp halo's lamp mask (art-direction.md, "Lamp halo —
  // SPEC"): asked for always, so the setting can turn the halo on mid-match.
  return new WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' });
}

/** Skins being baked for a session not yet joined, and what they become (`prepareGround`). */
interface SkinsAhead {
  terms: SkinTerms;
  abort: AbortController;
  skins: SessionSkins | null;
  done: Promise<void>;
}

/**
 * A placed region's detail drawn where no session holds it (#1459,
 * `PerspectiveView.loadRegionDetail`): its mesh and the ground it stands for,
 * so a projection or an eye over it reads what is drawn.
 */
interface RegionDetail {
  mesh: Mesh;
  cells: DataTexture;
  terrain: TerrainPayload;
  /** The map's baseline cut from `terrain`, and its pads: drawn in its own frame (#1491). */
  mission: TerrainPayload;
  pads: ApronPads;
  /** The mission's seed and rock top, as a session opening on it takes them (#1491). */
  seed: number;
  rockTopM: number;
  /** Its detail rectangle in this view's scene metres. */
  rect: PlanRect;
  /** The apron uniforms that place it in this view's metres, which `rehome` moves. */
  frame: ApronFrameUniforms;
  /** The props its map's ground stands, a child of the mesh (#1488). */
  props: EnvironmentLayer;
  /** Its region, and the other drawn detail whose cells it leaves (#1528). */
  region: WorldRegion;
  rival: DetailRival;
  /** Every prop its map stands, and the drawn set its layer last stood them for. */
  placements: readonly PropPlacement[];
  /** The public landmarks admitted beside them, stood in the literal's state (#1637). */
  landmarks: readonly LandmarkStand[];
  propsFor: string;
}

export class PerspectiveView {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV_DEG, 1, 10, 60_000);
  private host: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  /**
   * Camera rig — docs/free-camera.md §4: a focus in the water, a yaw, a pitch
   * and a dolly distance.
   *
   * Only `x` and `z` of `target` are the focus's; its height is `focusY()`,
   * because "on the seabed" has to keep meaning that as the focus pans over
   * ground that changes under it.
   */
  private readonly target = new Vector3();
  private distance = 4000;
  /** Radians. 0 puts the eye south of the focus looking north — the home
   * frame, and the only one the rig had before the camera was freed. */
  private yaw = 0;
  /** Radians below horizontal, always inside the spec'd band. */
  private pitch = (HOME_PITCH_DEG * Math.PI) / 180;
  /**
   * Where the focus sits in the column, metres, or `null` for "the seabed
   * here" — the home state, and the one that has to track the ground rather
   * than sample it once.
   */
  private focusDepthM: number | null = null;
  private flight = false;
  private readonly flightEye = new Vector3();
  private readonly flightOrientation = new Quaternion();
  private flightBlocked = false;
  /**
   * The camera's feel (docs/free-camera.md §4, "The camera's feel", #1775):
   * where the orbit is going, beside the drawn rig above, which is where it is.
   * Null for a view with no hand on it, whose camera stays instant;
   * `setCameraFeel` is the one switch.
   */
  private feel: OrbitFeel | null = null;
  /**
   * The plane a click orders at, while a follow has the camera's depth: where
   * the hand last left it, null for the seabed. Undefined while the two are one
   * (`orderDepthM`). A follow raises the camera to the hull and never the plane:
   * a double-click used to turn every later order on the ground into a depth
   * hold at that hull's depth (docs/free-camera.md §4, #2370).
   */
  private handPlaneM: number | null | undefined = undefined;
  /** Own hulls the focus is following, by id; null when it follows nothing. */
  private followIds: readonly number[] | null = null;
  /** When the feel last stepped, `performance.now()` ms; negative before the first. */
  private feelSteppedAt = -1;
  /**
   * Entering or leaving NAV's flight: the camera the last mode drew, blended
   * into the new mode's own over a glide (rule 4), `t` running 0..1. Null when
   * nothing is blending.
   */
  private modeBlend: { position: Vector3; quaternion: Quaternion; t: number } | null = null;
  /**
   * The sway's clock (cameraSway.ts): the frame's own time, set once a frame
   * before the camera is applied. A pan between frames re-applies the camera
   * at this phase rather than at its own, so the sway never jumps.
   */
  private swayClockMs = 0;
  /** Reduced motion holds the sway at rest (docs/ui-ux.md §11). */
  private swayHeld = false;
  /**
   * How much larger than true metre scale the fleet is currently drawn
   * (readability.ts). 1 at close zoom, and re-applied only when it actually
   * moves — a wheel tick is cheap, a per-frame walk of every handle is not.
   */
  private drawScale = 1;

  private terrain: TerrainPayload | null = null;
  /**
   * Whether the room named this view's region as the ground's (#1460): the
   * one condition, beside the grids fitting, under which the session's ground
   * is pasted into the region's surround.
   */
  private placed = false;
  /**
   * The two whole-map scans `seabedDepthAtM` needs, cached per terrain.
   *
   * Both are O(cells), and `projectPoint` reaches the ground on every
   * null-depth vertex — every range-ring segment, every hazard site, and now
   * every unresolved contact's column. Recomputing them per vertex put a
   * full terrain scan inside the 60 Hz path; they only change when the ground
   * does, which is `setTerrain` and `applyGround` and nowhere else.
   */
  private groundSeed = 0;
  private groundRockTopM = 0;
  /** The bake's depth ramp, taken with the seed and held with it. */
  private seabedRange: SeabedRange = { shallowest: 0, deepest: 0 };
  private terrainMesh: Mesh | null = null;
  /**
   * The exterior ground a placed mission's border fades over (worldBorder.ts,
   * #1461): the mission's live cells pasted into the region's authored detail
   * ground (#1457), its mesh, and how many cells it adds per side. Null for a
   * mission drawn alone.
   */
  private apron: {
    terrain: TerrainPayload;
    pads: ApronPads;
    mesh: Mesh | null;
    cells: DataTexture | null;
    /** Held with the mesh so a ground delta can patch the apron in place (#1459). */
    grid: HeightGrid | null;
    canvas: HTMLCanvasElement | null;
    texture: CanvasTexture | null;
    classes: Uint8Array<ArrayBuffer> | null;
    /** At High, the ring's lit pixels and what they read (litApron.ts, #2369). */
    lit: LitApron | null;
  } | null = null;
  /** The world's light on the lit ring, past the edge of the mission's own pools. */
  private readonly apronPools: { value: Texture } = { value: NO_POOLS };
  /**
   * The Rift at overview detail round a placed mission (worldOverview.ts,
   * #1459): one mesh in atlas metres, placed by its transform, built once for
   * the view's life. A session changes the hole the drawn detail cuts in it
   * (`holes`, the key of the last cut), never its ground. Null for a mission
   * drawn alone.
   */
  private overview: { mesh: Mesh; holes: string; ready: boolean } | null = null;
  /** The overview's skin and whether it has landed, as the apron's seam band reads them. */
  private readonly seamMap: { value: CanvasTexture | null } = { value: null };
  private readonly seamOn = { value: 0 };
  /** The detail drawn with the apron, whose cells it leaves (#1528); kept across rebuilds. */
  private readonly apronRival = detailRival();
  /**
   * Every other placed region's detail this view may draw (§7.5): held by
   * projected size, two regions at most with the session's own among them,
   * each built by a request that can be cancelled (detailResidency.ts). Null
   * for a mission drawn alone.
   */
  private readonly residency: DetailResidency<RegionDetail> | null;
  /** The placed regions with authored ground: the residency's candidates. */
  private readonly detailRegions: readonly WorldRegion[];
  /**
   * §7.4's ramp: how far the border fade has come in, and where it is going.
   * In once a session's first state arrives, out when the session lets go; the
   * apron and the snow read the strength through `border`.
   */
  private borderStrength = 0;
  private borderTarget: 0 | 1 = 0;
  private borderAt: number | null = null;
  private border: BorderUniforms | null = null;
  /**
   * A return to the board is under way (§7.6 step 4, `releaseGround`): the
   * session's ground is still drawn, and goes once the region's baseline
   * detail is built and the fade has ramped out.
   */
  private groundLeaving = false;
  /**
   * Called in the frame a return's ground gives way, before that frame is
   * drawn: the board cuts a reduced-motion return there, so the swap and the
   * cut are one change (§7.6 step 4).
   */
  onGroundGone: (() => void) | null = null;
  /**
   * The roofed passages and the stone over each (#1105), rebuilt with the
   * dressing. Each roof's stone is its vertex colour, and the veil its own
   * attribute beside it, so a veil pass never compounds on its own output.
   */
  private passages: Passages | null = null;
  private roofs: { mesh: Mesh; material: MeshBasicMaterial }[] = [];
  /**
   * What `rebuildTerrain` made, kept so `applyGround` can patch it (#434): the
   * vertex grid the mesh's positions came from, and the canvas its texture
   * is. A collapsed span used to rebuild all 16k vertices and re-bake every
   * pixel of the seabed; now it moves the vertices within a cell of the
   * change and re-shades those cells and a ring.
   */
  private terrainGrid: HeightGrid | null = null;
  private seabedCanvas: HTMLCanvasElement | null = null;
  private seabedTexture: CanvasTexture | null = null;
  /**
   * The survey ink's cell classes (surveyInk.ts): the bytes, and the texture
   * the terrain shader reads them through. Patched with the ground, like the
   * canvas above.
   */
  private surveyClasses: Uint8Array<ArrayBuffer> | null = null;
  private surveyCells: DataTexture | null = null;
  /**
   * The silt detail (seabedDetail.ts, docs/art-direction.md "Silt detail and
   * seated stones — SPEC"): its per-cell strengths, the texture the terrain
   * shader reads them through, and the seated stones the bake scours. Patched
   * with the ground; all null on Sorrowgate's surface, or in a development
   * build opened with `?seabed-detail=0`.
   */
  private seabedDetail: boolean;
  /**
   * Whether the High graphics quality's lit ground carries the silt detail,
   * as relief (seabedDetail.ts, `reliefTail`): wherever Low's skin does, on the
   * free-water study's ground and round Sorrowgate's court (#2378). Those are
   * without it at Low, and stay so, since Low is High's control and does not
   * move (docs/art-direction.md, "What is built at High"). No stone is seated for
   * it: the dressing of both is their own.
   */
  private get litDetail(): boolean {
    return SEABED_DETAIL_ON;
  }
  /** Whether the ground's Coral Ruins are paved, and carry no silt: the prologue's look. */
  private get paved(): boolean {
    return this.look === 'sorrowgate';
  }
  private detailCells: Uint8Array<ArrayBuffer> | null = null;
  private detailTexture: DataTexture | null = null;
  private detailUniforms: GroundDetailUniforms | null = null;
  /** Where the lit ground's floor is basalt, which cracks (seabedDetail.ts). High's alone. */
  private basaltCells: Uint8Array<ArrayBuffer> | null = null;
  private basaltTexture: DataTexture | null = null;
  /**
   * The map the room named (`setMap`), which says where its dunes' current
   * comes from (#1560). The room names it before it sends the ground
   * (#1573), so the bake's stone scours trail the right way from the first
   * frame; the shader's source is a uniform all the same.
   */
  private mapId: string | null = null;
  /** The map the ground standing was built for: its stones' scours trail from that map's current. */
  private groundMapId: string | null = null;
  /**
   * Whether `applyGraphicsQuality` last stood the ground, roofs and props for
   * High. Losing the context turns `high` off and leaves them standing, so the
   * two part until it next runs (#2427).
   */
  private groundHigh = false;
  /** The skins of the session a launch is on its way to (`prepareGround`), or null. */
  private ahead: SkinsAhead | null = null;
  /** Skins this view shaded whole on a held frame since it was built, for the probe. */
  private skinsBaked = 0;
  private stones: StoneSeat[] = [];
  private readonly terrainDressing = new Group();
  private readonly dreamStudy: boolean;
  private readonly dreamCover: DreamGroundCover | null;
  private readonly dreamLights: DreamLightHalos | null;
  /** Environment props (environmentLayer.ts) — rebuilt on the terrain cadence. */
  private environment: EnvironmentLayer;
  private lightingEnvironment: WebGLRenderTarget | null = null;
  /** Vent embers, then civic lamps: the ground's point lights in one cloud. */
  private embers: Points | null = null;
  /** One phase per ember; the lamps after them have none, being steady. */
  private emberPhases: number[] = [];
  private emberBucket = -1;
  /** Where each point stands, embers then lamps, for the veil's reshade. */
  private emberPositions: Array<{ xM: number; yM: number }> = [];

  /**
   * The acoustic veil (acousticVeil.ts, docs/ui-ux.md §4.5, issue #472): the
   * ground goes cold where no listener of the player's reaches.
   *
   * It lives on the conn view because it is a statement about the *world*,
   * not about the instrument: the scope stays unveiled, where §5's promise is
   * own force at full clarity and a mark's own size already carries how much
   * to trust it.
   */
  private readonly veil = new VeilField();
  private veilIntensity = 1;
  /** Whether anything on the ground currently carries a veil shade. */
  private veilDrawn = false;
  /** Scratch for the shade callbacks, consumed before the next call. */
  private readonly veilColor = new Color();
  /** Handed to the prop layer, which owns when its instances are re-coloured. */
  private readonly propShade = (xM: number, yM: number, out: Color): void => {
    this.displayShadeAt(xM, yM, out);
  };

  /**
   * The water itself (water.ts, docs/art-direction.md "Reading the Water",
   * issue #836) — two draw calls between them, and the fog they share is a
   * shader-chunk patch that costs none.
   *
   * `backdrop` draws the medium where there is no geometry, which is most of
   * a low-pitch frame and was flat void before it. `snow` is the particulate
   * that gives the medium something to parallax.
   *
   * `nearSnow` is the free-water study's second cloud, wrapped on the eye
   * (water.ts `STUDY_SNOW_NEAR`; docs/free-water-slice.md §9, "Water
   * medium"): one more draw call under that look and nothing under any other.
   * The study's reach curve rides the same look (`waterStudy`).
   */
  private readonly backdrop = new WaterBackdrop();
  private readonly snow: MarineSnow;
  private nearSnow: MarineSnow | null = null;
  /**
   * The eye before the sway (cameraSway.ts), as `applyCamera` placed it. The
   * near cloud's slab is sized from here rather than from the drawn eye: its
   * motes sit on a lattice the slab's side scales, so a side that breathed
   * with the heave would slide every mote sideways while the camera rests,
   * which states a current (`MarineSnow`, "It sinks, and it only sinks").
   */
  private readonly restEye = new Vector3();
  /**
   * The depth the player last asked the focus to hold, for the near slab's
   * side alone (`nearSnowSpreadFloor`). `focusDepthM` is not that number:
   * `clampTarget` writes the seabed over it whenever a pan climbs onto ground
   * shallower than the pin, so the side would follow the ground through it.
   * Set by the depth verbs, nulled where `focusDepthM` is nulled, and never
   * written by the clamp.
   */
  private nearSnowDepthM: number | null = null;
  /**
   * Tetherjelly fields and Lampfry shoals as stipple in the water column
   * (faunaStipple.ts, docs/map-visuals.md §8): two draw calls, the pulse on
   * the GPU. Public chart data, so it takes the snapshot's public layers and
   * nothing the Echo Layer resolved.
   */
  private readonly life = new FaunaStipple();
  private decorationTickMs = 0;
  private decorationArrivedMs = 0;
  /** The player's setting, 0-1 (docs/ui-ux.md §11). Scales how far the water
   * hides, never what colour it is. */
  private waterDensity = 1;
  /** How far the water reaches this frame, in world units — one number, read
   * by the fog, the backdrop, the snow and the embers, so the four cannot
   * disagree about where the visible world ends. */
  private waterReach = waterReachM(4000);
  /**
   * The density of the water over a floor this frame, per metre of its depth
   * (water.ts `waterColumnDensity`): the High world pass's, and the survey
   * ink's over it. 0 on every shipped map and at every dolly a player
   * commands from.
   */
  private waterColumn = 0;

  private readonly unitGroup = new Group();
  private readonly structureGroup = new Group();
  /** The sprites a live track's model replaces while it loads (#1531). */
  private readonly trackGroup = new Group();
  /** Every own model, one draw a template material (rosterBatches.ts, #1079):
   * the two groups above hold the sprites a model replaces, never the model. */
  private readonly models = new RosterBatches();
  /** The arch study's mask target (archMask.ts), made on its first development read. */
  private archMask: WebGLRenderTarget | null = null;
  /** The models the chart's ground ink passes behind this frame (`beginInk`). */
  private readonly ink = new InkOcclusion();
  /** Every plumb and every shadow, two draw calls in all (#434); the
   * free-water study draws the shadows alone (`plumbsDrawn`). */
  private readonly cues = new DepthCues(UI.accent);
  /** The player's own ordnance, instanced (ordnanceLayer.ts); shares the cues. */
  private readonly ordnanceLayer = new OrdnanceLayer(this.cues);
  private ordnance: OwnOrdnance[] = [];
  /** Own ordnance glides between ticks as own hulls do (ownMotion.ts). */
  readonly ordnanceMotion = new OwnMotion();
  /** Own mines and depth charges going off, at High (ownBlast.ts, #2512). */
  private readonly blasts = new OwnBlasts();
  /** Every own hull's cavitation wake, one draw call (hullWake.ts, #1508). */
  private readonly wake = new HullWake();
  /** The wake's per-hull inputs, reused frame to frame: nothing allocated. */
  private readonly wakeSources: WakeSource[] = [];
  /** The flash and spray on an own hull or structure hit (hullHit.ts, #1510). */
  private readonly hits = new HullHits();
  /**
   * What a lost hull or building shows (hullWreck.ts, #2259): the way each
   * entity this snapshot's `Lost` names had on, read before the motion forgets it, and
   * every wreck still drawn.
   */
  private readonly lostNow = new Map<number, { speed: number; heading: number }>();
  private readonly wrecks = new Wrecks(this.models, this.hits);
  private lastLossAt: { x: number; z: number; depthM: number } | null = null;
  private reducedMotion = false;
  /** The silt plume under every own harvester while it dredges (siltPlume.ts, #1512). */
  private readonly plume = new SiltPlume();
  /** The plume's per-hull inputs, reused frame to frame: nothing allocated. */
  private readonly plumeSources: PlumeSource[] = [];
  /** The work-light and cutter sparks under the same hulls (workLight.ts, #1555). */
  private readonly workLights = new WorkLights();
  /** Each harvester whose cargo rose at the last tick, and its plume strength. */
  private readonly dredging = new Map<number, number>();
  /** Where the last hit was thrown, world metres, so a drive can frame it. */
  private lastHitAt: { x: number; z: number; depthM: number } | null = null;
  /** The muzzle flash, pressure ring and siege recoil of own guns (gunFire.ts, #1511). */
  private readonly gunFire = new GunFire();
  /** Where the last shot was fired from, world metres, so a drive can frame it. */
  private lastShotAt: { x: number; z: number; depthM: number } | null = null;

  private faction: Faction = Faction.Bathyarch;
  /** The player's own hulls in the water: none in a hold (`applySnapshot`). */
  private units: OwnUnit[] = [];
  private structures: OwnStructure[] = [];
  private readonly headings = new Map<number, number>();
  /**
   * Where own hulls are drawn between Echo ticks (#429; docs/ui-ux.md §12).
   * Public so the chart's ink about a hull — its ring, its bar, its route —
   * reads the same answer and never drifts off the hull it captions.
   */
  readonly motion = new OwnMotion({ leans: true });
  /** Scratch for `motion.at`, consumed before the next call. */
  private readonly drawn = { x: 0, y: 0, depth: 0 };
  /** Scratch for `motion.attitude`, the same way. */
  private readonly lean: Attitude = { roll: 0, pitch: 0 };
  /** `groundQuad`'s four corners, rewritten in place per frame. */
  private readonly quadScratch = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];

  private readonly unitHandles = new Map<number, EntityHandle>();
  private readonly structureHandles = new Map<number, EntityHandle>();
  /** Live Tier-4 tracks, keyed by contact handle (#1531, #1539). */
  private readonly trackHandles = new Map<number, EntityHandle>();
  private tracks: Track[] = [];
  private readonly spriteTextures = new Map<string, CanvasTexture>();

  /** Canvas CSS size, cached in resize(): projectPoint runs too hot to ask
   * the DOM for a rect on every vertex. */
  private viewWidth = 1;
  private viewHeight = 1;

  /**
   * Bumped whenever the camera or the viewport changes (#432), so the chart
   * can tell a frame that moved the world from one that did not and leave
   * its static layers alone.
   */
  private cameraRevision = 0;
  /**
   * What the revision last counted: the applied camera and the CSS size
   * `projectPoint` scales by. Compared rather than trusted, because every
   * frame re-applies the camera for the sway's clock, and a bump per call
   * repainted the chart's ground and nodes on every frame of a still camera
   * (#1032). The width starts below any real one, so the first apply counts.
   */
  private readonly appliedWorld = new Matrix4();
  private readonly appliedProjection = new Matrix4();
  private appliedWidth = 0;
  private appliedHeight = 0;
  private active = false;
  private frameHandle = 0;
  /**
   * The materials whose programs the driver may still be linking, and when the
   * hold on them ends whatever they do (`precompile`). Null when none is.
   */
  private linking: { materials: Set<Material>; until: number } | null = null;
  /** Frames the canvas held for linking programs, for the probe. */
  private heldFrames = 0;
  /**
   * Whether the scene needs a program since the last `precompile`: a ground, a
   * handle or a model it gained, or under High a roof turned to glass or back.
   */
  private sceneGrew = false;
  private lastFrameAt = 0;
  /**
   * Whether the page went hidden at any point since the last frame. A hidden
   * tab fires no `requestAnimationFrame`, so the interval spanning one is the
   * tab and not a frame; every other long interval *is* a frame, and is the
   * stall gate 6 exists to price.
   */
  private hiddenSinceFrame = false;
  private readonly onVisibility = (): void => {
    if (document.hidden) this.hiddenSinceFrame = true;
  };
  /**
   * A lost context takes the halo's targets with it, and a restored one may
   * not pass what the lost one did: the SPEC re-runs the capability check
   * after a restore. three's own listeners, added first, have rebuilt its
   * state by the time these run.
   */
  private readonly onContextLost = (): void => {
    this.queueLoad.set(0);
    this.split.disable();
    // The world pass's target went with the context; the choice is kept.
    if (this.high.on) this.high.disable();
    // So did the shadows' buffers. A mesh left standing would draw its last
    // tiles beside the one the restore builds, and at Low as well.
    this.dropGroundShadows();
    if (!this.halo.on) return;
    this.halo.disable();
    this.markLamps(false);
    publishLampHaloStatus(this.halo.state);
  };
  private readonly onContextRestored = (): void => {
    if (this.renderer === null) return;
    const gl = this.renderer.getContext();
    this.canvasStencilBits = (gl.getParameter?.(gl.STENCIL_BITS) as number | undefined) ?? 0;
    if (this.haloWanted) this.setLampHalos(true, true);
    this.setChromaticSplit(this.splitWanted);
    this.applyGraphicsQuality();
  };

  /**
   * Frame-cost telemetry for the gate-6 measurement drive, as three series
   * rather than one (#286).
   *
   * The shipped frame is composited from two painters on separate loops — this
   * view's `requestAnimationFrame` and the overlay's Pixi ticker — so the
   * interval between consecutive `renderFrame` calls already prices both
   * halves. What it cannot do is say *which* half spent the time, and every
   * remedy the drive might reach for (quantising ring redraws to the 5 Hz
   * sonar grid, dropping `CIRCLE_SEGMENTS` at far zoom, culling marks before
   * projecting) acts on the overlay half alone. A single number would be real
   * and still could not choose among them.
   */
  private readonly frameCost = new FrameCost();
  /** Time inside `renderFrame`: entity sync plus the GL submit. */
  private readonly connCost = new FrameCost();
  /** The station's worst conn frame, split by section (#2150). */
  private readonly connParts = new FrameParts();
  /**
   * Three's counts at the last frame's end, so what a frame added includes a
   * program `precompile` began between frames and this frame then waited on.
   */
  private connCounts: FrameAdds = { programs: 0, textures: 0, geometries: 0 };
  /** Time inside the overlay painter's `draw`, reported by `EchoRenderer`. */
  private readonly overlayCost = new FrameCost();
  /** The lamp halo, drawn after the canvas pass while on (lampHaloPass.ts). */
  private readonly halo = new LampHaloPass();
  /** Whether the halo was asked on: a context restore turns it back on. */
  private haloWanted = false;
  /** The halo pass's own calls and triangles in the last frame. */
  private haloCost = { calls: 0, triangles: 0 };
  /** The chromatic split, drawn after the halo while on (chromaticSplit.ts):
   * on wherever its check passes, and off only by the development switch. */
  private readonly split = new ChromaticSplit();
  private splitWanted = true;
  /**
   * The Graphics quality (docs/graphics-standards.md gate 6): what the player
   * asked for, and the High frame that draws it where it can (highFrame.ts).
   * Low is `high.on` false, and is the frame every build before #1801 drew.
   */
  private qualityAsked: GraphicsQuality = 'low';
  private readonly high = new HighFrame();
  /** The focus's depth this frame, as the backdrop is anchored (`syncWater`). */
  private focusDepthNowM = 0;
  /**
   * The lit ground (litGround.ts), under High alone: the bake's lit pixels
   * and their textures, the material that lights them, and the survey ink as
   * a layer of its own over it. Built with the ground and gone with it.
   */
  private litSurface: LitGroundSurface | null = null;
  /**
   * The rock coming up where Sorrowgate's arch falls, at High (risingRock.ts,
   * #2435): the drawn ground for a few seconds behind the ground, which the
   * grid holds. Null at every other time.
   */
  private rising: RisingRock | null = null;
  /** What shone on the old floor there, which goes on until the rock is over it (`leave`). */
  private left: LeftBehind | null = null;
  /** The map's rim and skirt, which hang on the drawn ground's edge, with their own heights. */
  private edges: { positions: BufferAttribute; y: Float32Array }[] = [];
  private litMaterial: MeshBasicMaterial | null = null;
  private groundSkin: MeshBasicMaterial | null = null;
  private inkOverlay: Mesh | null = null;
  /** The ink overlay's column uniform (surveyInk.ts), written once a frame. */
  private inkColumn: { value: number } | null = null;
  /**
   * The ground past the map's edge (outerGround.ts): the free-water study's,
   * at High alone. Its mesh, its lit bake, its triangles for the probe, and
   * its own outer boundary, which the skirt hangs from while it stands.
   */
  private outer: {
    mesh: Mesh;
    surface: LitGroundSurface;
    triangles: number;
    rim: EdgePoint[];
    edgeVertex: Uint32Array;
    drain: Float32Array;
    /** Its silt's uniforms, so the current's source lands on it as on the map's (`setMap`). */
    detail: GroundDetailUniforms | null;
  } | null = null;
  /**
   * The water's hue over this ground, a plan texture (waterMedium.ts), and
   * the light the world's own sources pool on it (worldLights.ts), under
   * High alone. `litPools` is the uniform the lit ground reads the pools
   * through, so the dressing hands over a new texture without a new program.
   */
  private waterHue: DataTexture | null = null;
  private pools: DataTexture | null = null;
  /** The own hulls' and structures' shadows on this ground, under High alone (#2216). */
  private groundShadows: GroundShadows | null = null;
  private readonly laidShadows: GroundShadow[] = [];
  /** The same sources as an own hull reads them, each from where it stands (#2216). */
  private sources: SourceCells | null = null;
  private readonly litPools: { value: Texture } = { value: NO_POOLS };
  /** Every light the ground takes, as last stood. */
  private worldLights: readonly WorldLight[] = [];
  /** Where every source stands, as last stood: what the volumes are built from. */
  private lightSites: WorldLightSite[] = [];
  /** A public landmark's lamps, as last stood: none before its model lands, nor on a ruin. */
  private landmarkLamps: readonly Vector3[] = [];
  /**
   * The palette the standing pools and volumes were built in. They bake each
   * family's token, so the frame stands them again when the active one moves.
   */
  private worldLightPalette: PaletteName = ACTIVE_PALETTE.name;
  /**
   * The drawn ground's heights under High, which an own hull's searchlight
   * reads for what stands between a point and its lamp (searchlights.ts):
   * the ground's, so made and dropped with the pools.
   */
  private searchGround: DataTexture | null = null;
  /** Own sources only. A contact, even one whose class is known, never enters either list. */
  private readonly searchHulls: SearchlightHull[] = [];
  private readonly searchStructures: SearchlightStructure[] = [];
  /** The last frame's beams, for the development readout. */
  private searchReading: ReturnType<typeof searchlightsOf> = { lights: [] };
  /** Off only for a capture's control (`__perspectiveGroundShadow`); no player reaches it. */
  private searchGroundShadow = true;
  /**
   * What the own models cast in those beams, drawn a tile a beam before the
   * world pass (searchlightCast.ts, #1928).
   */
  private readonly cast = new SearchlightCast();
  /** Off only for a capture's control (`__perspectiveCastShadow`); no player reaches it. */
  private searchCastShadow = true;
  /**
   * Off only for a capture's control (`__perspectiveParticles`); no player
   * reaches it. Off, a frame draws no `Points`: the snow, the sift and every
   * other mote lie over a surface and differ between two sessions, so a hull's
   * pixels are compared without them (docs/sorrowgate-arch-study.md §9, #1683).
   */
  private particlesDrawn = true;
  /**
   * The fine snow those beams show (beamMotes.ts, #1855). The world pass's
   * for good, by its layer: the canvas pass never draws it, so Low has none.
   */
  private readonly beamMotes = new BeamMotes();
  /** Stencil bits the canvas got, read once at mount (the halo needs 8). */
  private canvasStencilBits = 0;
  /** The renders that made the last frame, in order (gate 6's pass list). */
  private framePasses: readonly string[] = [];
  /** The frame's GPU time, every pass summed (gate 6); set up with the renderer. */
  private gpuTimer: GpuTimer | null = null;
  /** Gate 6's queued reading: a load before the frame's bracket, and its own
   * timer, so a capture can check it outlasted the handover (gpuQueueLoad.ts). */
  private readonly queueLoad = new GpuQueueLoad();
  /** Captures waiting on the next frame's halo pixels (`__perspectiveHaloFrame`). */
  private haloFrameWaiters: ((frame: HaloFramePixels | null) => void)[] = [];
  /** Captures waiting on the next frame's split pixels (`__perspectiveSplitFrame`). */
  private splitFrameWaiters: ((frame: SplitFramePixels | null) => void)[] = [];
  /** Development only: draw one entity's halo alone (`__perspectiveHaloOnly`). */
  private haloOnly: string | null = null;
  private queueTimer: GpuTimer | null = null;
  /** The station these three are measuring, or null before one is named. */
  private stationLabel: string | null = null;
  /** The placed region's detail ground (§7.3), or null for a mission drawn alone. */
  private surround: GroundCells | null;
  /** Set at construction so a probe read before the first frame still divides
   * by an elapsed time that means something. */
  private stationStartedAt = performance.now();

  /**
   * `worldRegion` places this view's mission in the continuous world
   * (docs/world-map.md §7, `worldRegionForMission`): its exterior is drawn and
   * faded, its skirt is gone, and a click past its edge is refused. Null — every
   * view but the persistent one — draws the mission alone, as before.
   */
  constructor(
    private look: WorldLook = 'standard',
    private worldRegion: WorldRegion | null = null
  ) {
    // Painted once per region the view stands in (`rehome`): public ground,
    // the same every session, which a live ground delta is pasted over and
    // never written to.
    this.surround = worldRegion === null ? null : (detailGround(worldRegion) ?? null);
    this.detailRegions =
      worldRegion === null ? [] : WORLD_REGIONS.filter((r) => surroundFor(r) !== undefined);
    this.residency =
      worldRegion === null
        ? null
        : new DetailResidency(
            (id, signal) => this.loadRegionDetail(id, signal),
            (_id, detail) => this.releaseRegionDetail(detail)
          );
    // Sorrowgate keeps its own mission surface (docs/visual-reboot.md §5).
    this.seabedDetail = SEABED_DETAIL_ON && look === 'standard';
    this.environment = new EnvironmentLayer(look, this.seabedDetail);
    this.dreamStudy = DREAM_LOOP && look === 'standard';
    this.dreamCover = this.dreamStudy ? new DreamGroundCover() : null;
    this.dreamLights = this.dreamStudy ? new DreamLightHalos() : null;
    this.snow = new MarineSnow(this.dreamStudy ? 1200 : undefined, this.dreamStudy);
    if (look === 'free-water') {
      this.nearSnow = new MarineSnow(STUDY_SNOW_NEAR_COUNT, false, STUDY_SNOW_NEAR);
    }
    this.cues.plumbsShown = this.plumbsDrawn;
    // Before the first material compiles: the water's fog is a patch on
    // three's global shader chunks, so a material built ahead of it would
    // carry the old distance fog for the life of the scene (water.ts).
    installWaterFog();
    // Each group's rung on the loudness ladder (docs/map-visuals.md §5):
    // - the backdrop and the snow: rung 1, the water.
    // - the terrain dressing: rung 5's tunnel routes and map rim, and the
    //   skirt, which §5 does not name: placed on rung 1 because it is drawn
    //   as the deep water the map ends in.
    // - the environment props: rung 3, ground.
    // - the fauna stipple: rung 5, the public fields and shoals (§8).
    // - units, ordnance and structures: rung 7, the player's own agents,
    //   their models drawn by the batches beside them (rosterBatches.ts).
    //   Their depth cues are not named in §5; they are placed with them,
    //   because a hull's plumb and shadow are how its figure says its depth
    //   (docs/art-direction.md, "Depth is drawn, not implied").
    // The seabed mesh (rungs 2 to 4) and the embers (world light, outside
    // the ladder) join the scene with the terrain.
    this.scene.add(
      this.backdrop.mesh,
      this.terrainDressing,
      this.environment.group,
      this.environment.casters.group,
      this.life.group,
      this.unitGroup,
      this.ordnanceLayer.group,
      this.wake.points,
      this.hits.points,
      this.gunFire.points,
      this.blasts.matter.bubbles,
      this.plume.points,
      this.workLights.group,
      this.structureGroup,
      this.trackGroup,
      this.models.group,
      this.cues.group,
      this.snow.points
    );
    if (this.nearSnow !== null) this.scene.add(this.nearSnow.points);
    this.beamMotes.points.layers.set(WORLD_LAYER);
    this.scene.add(this.beamMotes.points);
    if (this.dreamLights !== null) this.scene.add(this.dreamLights.group);
    // The clear colour under the backdrop, and the deepest water there is —
    // the ramp's bottom stop is `UI.background` exactly, so the abyss is the
    // colour it always was and the change is all in the water above it.
    const deepest = waterColorAt(DEPTH.MAX_M);
    this.scene.background = new Color().setRGB(deepest.r, deepest.g, deepest.b);

    // Sorrowgate's rig is the production baseline for all lit models.
    // Baked ground/sprites and instrument ink keep their authored register.
    const ambient = new AmbientLight(MODEL_LIGHTING.AMBIENT_COLOR, MODEL_LIGHTING.AMBIENT);
    this.scene.add(ambient);
    const key = new DirectionalLight(
      MODEL_LIGHTING.KEY_COLOR,
      this.dreamStudy ? 1.2 : MODEL_LIGHTING.KEY
    );
    key.position.set(-1400, 2600, -900);
    this.scene.add(key, key.target);
    const rim = new DirectionalLight(
      this.dreamStudy ? UI.accent : MODEL_LIGHTING.RIM_COLOR,
      this.dreamStudy ? 1.3 : MODEL_LIGHTING.RIM
    );
    rim.position.set(0, 900, -3000);
    this.scene.add(rim, rim.target);
    // The High quality's world pass draws another layer of this scene under
    // the same rig (highFrame.ts): three takes a light by the camera's layers.
    for (const light of [ambient, key, rim]) light.layers.enable(WORLD_LAYER);
  }

  /**
   * Create the GL surface. Returns false when WebGL is unavailable.
   *
   * `makeRenderer` is a seam with one non-default caller: the headless smoke
   * test (#443) hands in a stand-in that walks the scene and counts what a
   * frame asked for instead of rasterising it, so the terrain build, the
   * entity sync and the frame path are all verified on a runner with no GPU.
   * Production calls this with one argument.
   */
  mount(
    host: HTMLElement,
    makeRenderer: () => WebGLRenderer = glRenderer,
    makeEnvironment: typeof createWaterEnvironment = createWaterEnvironment
  ): boolean {
    if (this.renderer !== null) {
      // Already built: a persistent view (worldView.ts) moves its one
      // renderer into the new host rather than making a second.
      if (this.host !== host) this.attach(host);
      return true;
    }
    try {
      this.renderer = makeRenderer();
    } catch {
      return false;
    }
    this.renderer.outputColorSpace = SRGBColorSpace;
    if (!this.dreamStudy) {
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = MODEL_LIGHTING.EXPOSURE;
      try {
        this.lightingEnvironment = makeEnvironment(this.renderer);
      } catch (error) {
        this.renderer.dispose();
        this.renderer = null;
        console.error('Could not initialise model environment lighting', error);
        return false;
      }
      this.scene.environment = this.lightingEnvironment.texture;
      this.scene.environmentIntensity = MODEL_LIGHTING.ENVIRONMENT_INTENSITY;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    // Gate 6 counts a frame whole, every pass summed. three zeroes info on
    // every render() by default, which would leave the probe the last pass
    // alone; renderFrame resets it once instead, before the frame's first.
    this.renderer.info.autoReset = false;
    const gl = this.renderer.getContext();
    this.canvasStencilBits = (gl.getParameter?.(gl.STENCIL_BITS) as number | undefined) ?? 0;
    // three has drawn only through WebGL 2 since r163; its typing predates that.
    // One context, two timers: they share each read of the disjoint flag,
    // which resets when read (gpuTimer.ts).
    const timers: GpuTimer[] = [];
    this.gpuTimer = new GpuTimer(
      this.renderer.getContext() as WebGL2RenderingContext,
      import.meta.env?.PROD !== true,
      timers
    );
    this.halo.marker = (pass) => this.gpuTimer?.mark(pass);
    this.split.marker = (pass) => this.gpuTimer?.mark(pass);
    this.high.marker = (pass) => this.gpuTimer?.mark(pass);
    this.queueTimer = new GpuTimer(
      this.renderer.getContext() as WebGL2RenderingContext,
      import.meta.env?.PROD !== true,
      timers
    );
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
    host.appendChild(this.renderer.domElement);
    this.host = host;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
    this.setChromaticSplit(this.splitWanted);
    this.applyGraphicsQuality();
    this.ensureOverview();
    this.rebuildTerrain();
    this.exposeProbe();
    document.addEventListener('visibilitychange', this.onVisibility);
    return true;
  }

  /**
   * Leave the host this view draws in, keeping the renderer, scene, camera and
   * water environment for the next session to adopt (docs/world-map.md §7.6,
   * #1458). The loop stops and the canvas leaves the page; nothing is
   * disposed, and `attach` or `mount` puts it back.
   *
   * A ramp under way lands, since nothing is drawn to show it — unless
   * `landRamp` is false: a return hands the view straight to the board, which
   * draws the ramp-out where the session left it (§7.6 step 4). The pause
   * between the two is not counted as ramp time.
   */
  detach(landRamp = true): void {
    this.setActive(false);
    if (landRamp) this.borderStrength = this.borderTarget;
    this.borderAt = null;
    this.resizeObserver?.disconnect();
    this.renderer?.domElement.remove();
    this.host = null;
  }

  /** Draw into `host` with the renderer this view already has. */
  attach(host: HTMLElement): void {
    if (this.renderer === null) return;
    if (this.host !== null) this.detach();
    host.appendChild(this.renderer.domElement);
    this.host = host;
    this.resizeObserver?.observe(host);
    this.resize();
  }

  setActive(active: boolean): void {
    if (active === this.active) return;
    this.active = active;
    if (active) {
      this.lastFrameAt = performance.now();
      // Nothing measured while the view was dark belongs to the station that
      // starts now.
      this.beginStation(this.stationLabel);
      const loop = () => {
        if (!this.active) return;
        this.frameHandle = requestAnimationFrame(loop);
        this.renderFrame();
      };
      this.frameHandle = requestAnimationFrame(loop);
    } else {
      cancelAnimationFrame(this.frameHandle);
    }
  }

  /**
   * ui-ux.md §11: hold the world's decoration — the kelp current, the snow's
   * sink, the stipple's pulse, the camera's sway and the hulls' lean (#1507)
   * — and skip the launch bubbles, which only move. Re-applied now, so the
   * camera settles before the overlay's next projection and every hull is
   * level, not a frame later.
   */
  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.environment.setReducedMotion(reduced);
    for (const id of this.residency?.residentIds() ?? []) {
      this.residency!.get(id)!.props.setReducedMotion(reduced);
    }
    this.snow.setReducedMotion(reduced);
    this.nearSnow?.setReducedMotion(reduced);
    this.beamMotes.setReducedMotion(reduced);
    this.ordnanceLayer.setReducedMotion(reduced);
    this.wake.setReducedMotion(reduced);
    this.hits.setReducedMotion(reduced);
    this.gunFire.setReducedMotion(reduced);
    this.blasts.setReducedMotion(reduced);
    this.plume.setReducedMotion(reduced);
    this.workLights.setReducedMotion(reduced);
    this.life.setReducedMotion(reduced);
    this.swayHeld = reduced;
    this.motion.levelHeld = reduced;
    if (this.renderer !== null) this.syncEntities();
    this.applyCamera();
  }

  /**
   * How much the water hides, 0-1 (docs/ui-ux.md §11, docs/art-direction.md
   * "Reading the Water").
   *
   * A setting for the reason the acoustic veil is one: distance fog reduces
   * contrast, and §11 makes that a control rather than a preference. And it
   * can be one without argument for the same reason — turning it down can
   * only ever *reveal* more of the player's own force, never less, so a
   * player at 0 has every bit of information a player at 1 has. What it does
   * not touch is the ramp: the water is the same colour at the same depth at
   * every setting, because "depth is luminance" is a reading and not an
   * effect.
   */
  setWaterDensity(density: number): void {
    const clamped = density < 0 ? 0 : density > 1 ? 1 : density;
    if (clamped === this.waterDensity) return;
    this.waterDensity = clamped;
    if (this.scene.fog instanceof FogExp2) {
      this.scene.fog.density = fogDensityFor(this.distance, clamped, this.waterStudy);
    }
  }

  /**
   * Whether the water is the free-water study's (docs/free-water-slice.md §9,
   * "Water medium"): its reach curve and its near cloud, development-only and
   * off on every shipped map. The look is the switch, as it is for the
   * fixture's props, so the two can never disagree.
   */
  private get waterStudy(): boolean {
    return this.look === 'free-water';
  }

  /**
   * Whether the ground's cell transitions are drawn eroded
   * (docs/free-water-slice.md §9, "Crater walls"; seabed.ts
   * `erodedGroundAtM`): the free-water study's, on the same switch as its
   * water, and at High the maps `ERODED_MAPS` names (#2417). The heightfield,
   * the bake and every ground read of the view's own take it, so what the eye
   * clears and what the props stand on is what is drawn. It follows the map's
   * id and the quality, so whatever changes either builds the ground again
   * (`setMap`, `applyGraphicsQuality`).
   */
  private get erodedGround(): boolean {
    return this.look === 'free-water' || this.wornMap;
  }

  /**
   * Whether that ground is a shipped map's, at High: its walls are carved in
   * ribs, in the lit ground alone (wallRibs.ts; #2424), and its mesh is split
   * along each square's flatter diagonal (perspectiveTerrain.ts `turnSquares`,
   * #2449). The study's stays as accepted, at both qualities.
   */
  private get wornMap(): boolean {
    if (this.look === 'free-water' || this.mapId === null) return false;
    return this.high.on && ERODED_MAPS.has(this.mapId);
  }

  /** That ground's floor with no relief, for what stands by it (environment.ts `MapDressing.floorM`); none drawn plain. */
  private drawnFloor(terrain: TerrainPayload): MapDressing['floorM'] {
    if (!this.erodedGround) return undefined;
    return (xM, yM) => erodedGroundAtM(terrain, this.groundRockTopM, xM, yM, true).floorM;
  }

  /** Whether that ground cuts coral in benches: the study's alone (perspectiveTerrain.ts `seabedDepthAtM`). */
  private get benchedCoral(): boolean {
    return this.look === 'free-water';
  }

  /**
   * Whether hulls, structures, shots and live tracks hang on plumb lines
   * (docs/art-direction.md, "Depth is drawn, not implied"): on every look but
   * the free-water study's, which takes the altitude lines off the hulls and
   * leaves depth to the shadows and the section scope
   * (docs/free-water-slice.md §9, "Vertical command", #1772).
   * The same switch as its water, so a shipped map keeps its
   * plumbs.
   */
  private get plumbsDrawn(): boolean {
    return this.look !== 'free-water';
  }

  /** The bake's options under this view's look: the eroded edges, or none. */
  private bakeOptions(): BakeOptions {
    return {
      ...(this.erodedGround
        ? {
            eroded: {
              rockTopM: this.groundRockTopM,
              benched: this.benchedCoral,
              ribbed: this.wornMap,
            },
          }
        : {}),
      // Under High the bake writes the lit ground's pixels beside the skin.
      ...(this.litSurface !== null ? { lit: this.litSurface.bake } : {}),
    };
  }

  /**
   * Stand the ground past the map's edge (outerGround.ts; docs/art-direction.md,
   * "The crater from above"): the free-water study's, at High alone, on the
   * same switch as its water and its eroded ground. One more draw of the
   * world pass, lit as the map's ground is from a bake of its own, with no
   * pool on it and no ink: the chart ends at the rim, which stays where it
   * was. It takes the veil at the edge it runs out from (`shadeOuterGround`).
   * Low, and every shipped map, stand none and keep the skirt at the edge.
   * `cells` is the survey's cell texture, which the ink's carrier needs and
   * draws nothing from.
   */
  private buildOuterGround(grid: HeightGrid, cells: DataTexture | null): void {
    this.disposeOuterGround();
    const terrain = this.terrain;
    if (terrain === null || this.renderer === null || !this.high.on || !this.waterStudy) return;
    const data = outerMesh(terrain, grid, this.groundSeed, this.groundRockTopM);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(data.uvs, 2));
    geometry.setAttribute(
      VEIL_SHADE_ATTRIBUTE,
      new BufferAttribute(new Float32Array(data.positions.length).fill(1), 3)
    );
    // How far each vertex has fallen, which lands it on the water (#2017).
    geometry.setAttribute(OUTER_FALL_ATTRIBUTE, new BufferAttribute(data.drain, 1));
    geometry.setIndex(new BufferAttribute(data.indices, 1));
    const side = HIGH_GRAPHICS.CRATER.OUTER.BAKE_PX;
    const surface = litSurface(
      side,
      side,
      Math.min(4, this.renderer.capabilities.getMaxAnisotropy())
    );
    bakeOuterLit(terrain, this.groundSeed, this.groundRockTopM, surface.bake, side);
    const material = new MeshBasicMaterial({ map: surface.albedo, toneMapped: false });
    // The silt runs on past the edge as the ground does (#1904), in the lit
    // ground's own chain and order. The ink's carrier hands the detail its
    // plan position and the ink's transfer and draws no stroke, since the
    // chart ends at the rim. The detail's cell texture clamps at its edge,
    // so a point past it reads the edge cell's silt, as its fill does.
    let detail: GroundDetailUniforms | null = null;
    if (cells !== null && this.detailTexture !== null && this.basaltTexture !== null) {
      installSurveyInk(material, terrain, cells, false, 'carrier');
      installDisplayVeil(material);
      detail = installGroundDetail(
        material,
        terrain,
        this.detailTexture,
        duneSource(this.mapId, terrain),
        this.basaltTexture
      );
    } else {
      installDisplayVeil(material);
    }
    installLitGround(material, surface.relief, { value: NO_POOLS });
    // Last, after the fog the lit chain leaves where it was.
    installOuterFall(material);
    const mesh = new Mesh(geometry, material);
    mesh.layers.set(WORLD_LAYER);
    this.scene.add(mesh);
    this.outer = {
      mesh,
      surface,
      detail,
      triangles: data.triangles,
      rim: data.rim,
      edgeVertex: data.edgeVertex,
      drain: data.drain,
    };
    this.shadeOuterGround();
  }

  private disposeOuterGround(): void {
    const outer = this.outer;
    if (outer === null) return;
    this.scene.remove(outer.mesh);
    outer.mesh.geometry.dispose();
    (outer.mesh.material as MeshBasicMaterial).dispose();
    outer.surface.albedo.dispose();
    outer.surface.relief.dispose();
    this.outer = null;
  }

  /**
   * The veil on the ground past the edge (#1949): each vertex starts from the
   * shade the map's ground holds at the edge vertex nearest it
   * (`OuterMesh.edgeVertex`), so the two grounds agree on the line they share,
   * and drains to the floor a placed exterior takes (`shadeExterior`) across
   * the fall, so a heard rim does not stay heard out to the reach. Built from
   * what `shadeGround` just wrote, never a second read of the veil: 8,520
   * vertices an Echo tick would be half the ground's own again.
   */
  private shadeOuterGround(): void {
    const outer = this.outer;
    const ground = this.terrainMesh?.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as
      BufferAttribute | undefined;
    if (outer === null || ground === undefined) return;
    const colors = outer.mesh.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
    drainOuterShade(colors.array as Float32Array, ground.array, outer, this.veilFloor());
    colors.needsUpdate = true;
  }

  /**
   * Shade the lit ground by the Lid's glow its own walls hide (lidShade.ts;
   * docs/art-direction.md, "The crater from above"): the free-water study's
   * alone, on the same switch as its water and its eroded ground. Read off
   * the whole grid and written over every pixel each time, so a ground delta
   * leaves what a rebuild would, at a rebuild's cost (`patchTerrain`). Every
   * other ground keeps the bake's own alpha, which shades nothing.
   */
  private shadeLid(grid: HeightGrid): void {
    const terrain = this.terrain;
    if (this.litSurface === null || terrain === null || !this.waterStudy) return;
    writeLidShade(
      this.litSurface.bake.relief,
      terrain.cols * SEABED_PX_PER_CELL,
      terrain.rows * SEABED_PX_PER_CELL,
      grid,
      lidVisibility(grid)
    );
    this.litSurface.relief.needsUpdate = true;
  }

  /**
   * The Graphics quality the player chose (docs/graphics-standards.md gate 6;
   * docs/ui-ux.md §14). High draws the world layer lit (highFrame.ts) where
   * this view can; where it cannot, the frame stays Low, the choice is kept,
   * and the status says why, as the lamp halo's does.
   */
  setGraphicsQuality(quality: GraphicsQuality): void {
    if (quality === this.qualityAsked) return;
    this.qualityAsked = quality;
    this.applyGraphicsQuality();
  }

  /** What the view draws, as Settings and the probe read it. */
  private get qualityState(): GraphicsQualityState {
    const state = this.high.state;
    return state === 'on' ? 'high' : state === 'off' ? 'low' : state;
  }

  /** Bring the frame to the asked quality, and rebuild the ground it lights. */
  private applyGraphicsQuality({ rebuild = true }: { rebuild?: boolean } = {}): void {
    const renderer = this.renderer;
    if (renderer === null) return;
    const was = this.high.on;
    if (this.qualityAsked === 'high') {
      const refusal = highRefusal({
        dreamStudy: this.dreamStudy,
        // High is a session's: it comes on with a mission's ground and goes
        // with it, and the board and its flights draw the chart as Low does
        // (docs/world-map.md §7.6, #2369).
        board: this.worldRegion !== null && this.terrain === null,
      });
      if (refusal !== null) this.high.disable(refusal);
      else this.high.enable(renderer);
    } else {
      this.high.disable();
    }
    publishGraphicsQualityStatus(this.qualityState);
    // At Low the water is the backdrop's; at High the composite adds it.
    this.backdrop.mesh.visible = !this.high.on;
    // Two reasons to stand the scene again: High has just gone on or off, as it
    // comes on at a restore, after a loss that took its targets; or the scene is
    // still High's, because a lost context had turned High off already.
    if (this.high.on === was && this.high.on === this.groundHigh) return;
    this.groundHigh = this.high.on;
    // A wreck is drawn from the template of the quality it was lost at, and goes with it.
    this.wrecks.clear();
    // And a blast is High's alone.
    this.blasts.clear();
    this.models.setWorldPass(this.high.on);
    this.environment.setWorldPass(this.high.on);
    if (this.high.on) {
      this.groundShadows = new GroundShadows();
      this.scene.add(this.groundShadows.mesh);
      this.sceneGrew = true;
    } else {
      this.dropGroundShadows();
    }
    if (!this.high.on) {
      this.leaveWorldLayer();
      this.beamMotes.hide();
      // The loader may keep a High template on the canvas until Low's is
      // ready. Its cladding must not read the previous frame's yard lights.
      this.searchReading = { lights: [] };
      setSearchlights([], null);
      // Nor the sources of a ground about to be let go.
      setHullPools(null);
      setHullSources(null);
      // Low holds nothing of High's: the casters' target goes with it.
      this.cast.free();
    }
    // The ground is another material under High, over another bake, and so is
    // the ring round a placed mission.
    this.dropApronMesh();
    if (rebuild && this.terrain !== null) this.rebuildTerrain();
  }

  private dropGroundShadows(): void {
    if (this.groundShadows === null) return;
    this.scene.remove(this.groundShadows.mesh);
    this.groundShadows.dispose();
    this.groundShadows = null;
  }

  /**
   * Lay the shadow of every own hull and structure as it stands this frame
   * (groundShadows.ts). It reads what was last placed, so a glide, a recoil
   * and a model landing over its sprite need no hook of their own. The tracks
   * are never walked: a contact casts nothing (limit 2).
   */
  private layGroundShadows(): void {
    const laid = this.laidShadows;
    laid.length = 0;
    for (const handles of [this.unitHandles, this.structureHandles]) {
      for (const handle of handles.values()) {
        if (!handle.own || handle.shadowRadius <= 0) continue;
        const draw = handle.scaled ? this.drawScale : 1;
        const model = handle.mesh.visible ? null : handle.model;
        const { x, y, z } = (model?.root ?? handle.mesh).position;
        // How far its underside is below that point: a structure's is its
        // foot, and a hull's is taken at true size, as its depth is.
        const down = model === null ? 0 : handle.stands ? model.groundM * draw : model.heightM / 2;
        laid.push({
          x,
          z,
          yaw: -(model?.root ?? handle.mesh).rotation.y,
          draw,
          footY: y - down,
          topY: model === null ? y : y + (model.heightM / 2) * draw,
          plan:
            model === null
              ? { discM: handle.shadowRadius / draw }
              : {
                  key: handle.planKey,
                  root: model.template.root,
                  lengthM: model.lengthM,
                  beamM: model.beamM,
                },
        });
      }
    }
    this.groundShadows?.lay(laid);
  }

  /**
   * Which of the prop layer's draws the world pass takes: its opaque models.
   * Its additive clouds (steam, haze, sift) stay on the canvas as Low draws
   * them. Read each frame under High, since models land as they decode.
   */
  private enterWorldLayer(): void {
    this.environment.group.traverse((object) => {
      // A world light drawn as points names itself (lifeGlow.ts).
      if (object.userData.worldLayer === true) {
        object.layers.set(WORLD_LAYER);
        return;
      }
      const mesh = object as Mesh;
      if (mesh.isMesh !== true) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const opaque = materials.every((m) => !m.transparent && m.blending === NormalBlending);
      mesh.layers.set(opaque ? WORLD_LAYER : 0);
    });
  }

  /** Everything back on the one layer Low draws. */
  private leaveWorldLayer(): void {
    this.environment.group.traverse((object) => object.layers.set(0));
  }

  /**
   * The acoustic veil's strength, 0-1 (docs/ui-ux.md §4.5 and §11).
   *
   * A setting because the veil is a contrast-reduced overlay and §11 makes
   * accessibility a correctness requirement — and it can be one without
   * argument precisely because it is presentation only: the veil hides no
   * information, so turning it off costs the player nothing and gains them
   * nothing. Compare the colour-vision palettes, which change the ink and
   * never the encoding.
   */
  setVeilIntensity(intensity: number): void {
    const clamped = intensity < 0 ? 0 : intensity > 1 ? 1 : intensity;
    if (clamped === this.veilIntensity) return;
    this.veilIntensity = clamped;
    this.applyVeil();
  }

  /**
   * Which map the room says this is: where its dunes' current comes from,
   * and which public landmarks its ground stands (gate 1). The landmarks
   * are the layer's to stand on the next rebuild, so a map named after the
   * ground arrived rebuilds the dressing now. Its kelp beds come with it and
   * are dressed the same way (environment.ts `scatterBeds`, #2366), and a map
   * that is a garden stands its open kelp in lines (`GARDEN`, #2381). `skirmish`
   * says whether its places hold decorative animals (mapLife.ts, #2367): a
   * mission's water holds what its author put in it.
   */
  setMap(mapId: string, beds: readonly KelpBed[] = [], skirmish = false): void {
    const eroded = this.erodedGround;
    this.mapId = mapId;
    this.environment.setBeds(beds);
    this.environment.setGarden(GARDEN_MAPS.has(mapId));
    this.environment.setLife(skirmish);
    if (this.detailUniforms !== null && this.terrain !== null) {
      this.detailUniforms.uDuneSource.value = duneSource(mapId, this.terrain);
    }
    for (const detail of [this.outer?.detail, this.apron?.lit?.detail]) {
      if (detail != null && this.terrain !== null) {
        detail.uDuneSource.value = duneSource(mapId, this.terrain);
      }
    }
    this.environment.setLandmarks(this.studyLandmarks(mapId));
    if (this.terrain === null) return;
    // The room names the map before it sends the ground, so this is a room
    // that did not: the ground standing is another map's drawing of it.
    if (this.erodedGround !== eroded) this.rebuildTerrain();
    else this.rebuildDressing();
  }

  /** The public landmarks a layer draws on a map, in this view's look (archStudy.ts). */
  private studyLandmarks(mapId: string | null): readonly PublicLandmark[] {
    return landmarksFor(mapId, this.look);
  }

  setIdentity(_slot: number, faction: Faction): void {
    this.faction = faction;
    // The seat is the first moment the client knows which navy's art it will
    // draw, so this is where that navy's plates and maps start decoding —
    // and only that navy's (#442). A hull asked for before its art lands
    // draws as vectors and starts its own load, so a rematch in another seat
    // is covered either way; this is what keeps the first hull from popping.
    primeHullArt(faction);
    primeStructureArt(faction);
  }

  /**
   * Replace the ground. `fit` frames the whole map as well, which is what a
   * view built for one match wants on every terrain message; a persistent
   * view (#1458) frames once per session itself, so a reconnection's re-sent
   * ground does not throw the player's camera back to the opening shot.
   *
   * `region` is the world region the room says this ground stands in
   * (`TerrainMessage.region`, docs/world-map.md §7.1, #1460). A placed view
   * pastes the ground into its region's surround only when the room names
   * that region; a room naming none, or another, draws no surround.
   */
  setTerrain(
    { region, ...terrain }: TerrainPayload & { region?: string },
    { fit = true }: { fit?: boolean } = {}
  ): void {
    // A room's ground is a session's own, never one a return is letting go.
    this.groundLeaving = false;
    this.environment.forgetShown();
    const placed = this.worldRegion !== null && region === this.worldRegion.id;
    // A room sends its ground on the join and again as the match starts, and
    // building it holds the page for seconds: the one standing is kept.
    if (placed === this.placed && this.stands(terrain)) {
      if (fit) this.fitToMap();
      return;
    }
    // A defensive copy: the chart-side handlers mutate their payload in place
    // on ground deltas, and two consumers double-applying deltas to one
    // shared object is the bug this copy exists to make impossible.
    this.terrain = {
      ...terrain,
      biomes: [...terrain.biomes],
      floor: [...terrain.floor],
      ceiling: [...terrain.ceiling],
    };
    this.placed = placed;
    // A placed view turns High on with its session's ground, before that
    // ground is built, so it is built once and lit (#2369).
    this.applyGraphicsQuality({ rebuild: false });
    this.refreshGroundCache();
    if (fit) this.fitToMap();
    this.rebuildTerrain(this.takeSkins());
    this.refreshVeil();
  }

  /**
   * Whether this ground is the one standing, cell for cell, on the seed it was
   * built on, for the map it was built for. A change of quality builds it itself
   * (`applyGraphicsQuality`). A ground a mission has written
   * since the join is built again, on the seed the room's opening ground gives
   * (`refreshGroundCache`). A placed view's surround is its region's, which
   * moves only with no ground standing (`rehome`), so the cells answer for the
   * ring too (#2402).
   */
  private stands(terrain: TerrainPayload): boolean {
    const now = this.terrain;
    if (now === null || this.terrainMesh === null) return false;
    const same = (a: readonly number[], b: readonly number[]) =>
      a.length === b.length && a.every((v, i) => v === b[i]);
    return (
      this.groundMapId === this.mapId &&
      now.cols === terrain.cols &&
      now.cellM === terrain.cellM &&
      same(now.floor, terrain.floor) &&
      same(now.ceiling, terrain.ceiling) &&
      same(now.biomes, terrain.biomes) &&
      seabedSeed(terrain) === this.groundSeed
    );
  }

  /**
   * Bake the skins a session placed in `region` will open on, before its room
   * is joined (docs/world-map.md §7.6 step 2; sessionSkins.ts, #2402): in
   * slices between frames, so nothing on screen waits for them. Settles once
   * they are held or have failed, never throwing, so a launch is not held on
   * it. Asked again on the same terms it answers with the same bake; on others
   * it lets the first go, so at most one session's skins are held. The next
   * ground takes them (`takeSkins`).
   */
  prepareGround(asked: SkinTerms): Promise<void> {
    const renderer = this.renderer;
    if (renderer === null) return Promise.resolve();
    // A display that refuses High draws the session at Low, so it takes Low's.
    const terms = { ...asked, high: asked.high && this.high.refusal(renderer) === null };
    if (this.ahead !== null && sameTerms(this.ahead.terms, terms)) return this.ahead.done;
    this.dropPrepared();
    const abort = new AbortController();
    const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const yieldTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
    const ahead: SkinsAhead = { terms, abort, skins: null, done: Promise.resolve() };
    ahead.done = bakeSessionSkins(terms, anisotropy, yieldTask, abort.signal).then(
      (skins) => {
        if (skins === undefined) return;
        if (this.ahead === ahead) ahead.skins = skins;
        else disposeSkins(skins);
      },
      () => {
        // Let go or failed: nothing is held, the join bakes its own, and a
        // later launch asks again.
        if (this.ahead === ahead) this.ahead = null;
      }
    );
    this.ahead = ahead;
    return ahead.done;
  }

  /** Let go of the skins baked ahead, or of their bake: the launch they were for is off. */
  dropPrepared(): void {
    const ahead = this.ahead;
    if (ahead === null) return;
    this.ahead = null;
    ahead.abort.abort();
    if (ahead.skins !== null) disposeSkins(ahead.skins);
  }

  /**
   * The skins baked ahead, for the ground just handed over, or null when they
   * are not that ground's: another region, look or quality, or cells that are
   * not the region's baseline. Either way none is held after, since a session
   * has begun.
   */
  private takeSkins(): SessionSkins | null {
    const skins = this.ahead?.skins ?? null;
    const region = this.worldRegion;
    if (
      skins === null ||
      region === null ||
      this.apron === null ||
      this.mapId !== region.mapId ||
      !sameTerms(skins.terms, { region, look: this.look, high: this.high.on }) ||
      skins.seed !== this.groundSeed ||
      !sameGround(skins.padded, this.apron.terrain)
    ) {
      this.dropPrepared();
      return null;
    }
    this.ahead = null;
    return skins;
  }

  applyGround(
    cells: readonly { index: number; floorM: number; ceilingM: number; biome: number }[]
  ): void {
    const terrain = this.terrain;
    if (terrain === null || cells.length === 0) return;
    let touched: CellRect | null = null;
    // Each cell as the delta leaves it: Sorrowgate's shuts the lock and opens it
    // again in one tick, which is no change.
    const last = new Map<number, (typeof cells)[number]>();
    for (const cell of cells) {
      if (cell.index < 0 || cell.index >= terrain.floor.length) continue;
      last.set(cell.index, cell);
      const col = cell.index % terrain.cols;
      const row = Math.floor(cell.index / terrain.cols);
      if (touched === null) touched = { col0: col, row0: row, col1: col, row1: row };
      else {
        touched.col0 = Math.min(touched.col0, col);
        touched.row0 = Math.min(touched.row0, row);
        touched.col1 = Math.max(touched.col1, col);
        touched.row1 = Math.max(touched.row1, row);
      }
    }
    if (touched === null) return;
    const changed = [...last.values()].filter(
      ({ index, floorM, ceilingM, biome }) =>
        terrain.floor[index] !== floorM ||
        terrain.ceiling[index] !== ceilingM ||
        terrain.biomes[index] !== biome
    );
    const before = this.groundBefore(new Set(changed.map(({ index }) => index)), touched);
    for (const { index, floorM, ceilingM, biome } of changed) {
      terrain.floor[index] = floorM;
      terrain.ceiling[index] = ceilingM;
      terrain.biomes[index] = biome;
    }
    // The study's rounded ground was read off the cells these replaced
    // (roundedCells.ts), so it is read again; no other ground keeps one.
    forgetRoundedCells(terrain);
    // The seed, the rock top and the depth ramp stay what the join set them
    // to: a delta changes the cells it names, and re-deriving any of the
    // three from the new ground would move every cell on the map to change a
    // few (seabed.ts, `seabedSeed`). The apron is patched after the mission,
    // whose edge it takes; the overview is public ground and never moves.
    const waits = before !== null;
    const late = [...this.patchTerrain(touched, waits), ...this.patchApron(cells, touched, waits)];
    if (before !== null) this.raiseRock(before, late);
  }

  applySnapshot(snapshot: EchoSnapshot): void {
    // The session's first state: a placed mission's border fades in (§7.4).
    if (this.worldRegion !== null) this.borderTarget = 1;
    // What each struck entity held before this tick, read before the arrays
    // are replaced: the blow's size is the difference (hullHit.ts).
    const struck = this.hpBeforeHits(snapshot);
    this.markLost(snapshot);
    // A hull in a hold is not in the water, and hears nothing from there
    // (docs/systems-echo.md §3). The snapshot still lists it, at its carrier,
    // for the cards. Left out here, once, it is no second model on the carrier,
    // no ear in the veil and nothing the camera follows (#2337).
    const afloat = snapshot.units.filter((unit) => unit.aboard === undefined);
    // Which harvesters' cargo rose since the last tick, read before the
    // arrays are replaced: that rise is the dredge biting (siltPlume.ts).
    this.markDredging(afloat);
    this.units = afloat;
    this.structures = snapshot.structures;
    this.ordnance = snapshot.ordnance;
    // Rewritten only when a public layer changed: a field or shoal was born or
    // died, or a shoal scattered or reformed. A still sea costs nothing here.
    this.life.setLife(snapshot.jellies, snapshot.shoals);
    // A bed that has stopped gripping lies down, and its glow leaves the water.
    if (this.environment.setBedPhases(snapshot.hazards)) this.standVolumes();
    const arrivedAt = performance.now();
    this.decorationTickMs = (snapshot.tick * 1000) / SIM.TICK_HZ;
    this.decorationArrivedMs = arrivedAt;
    this.motion.record(afloat, arrivedAt);
    this.ordnanceMotion.record(snapshot.ordnance, arrivedAt);
    // The bow the server holds (`OwnUnit.heading`, #839), never one read off
    // the last metre moved (#1840). Separation shoves a resting hull a few
    // metres when another passes, and the water carries an engine-off one; a
    // heading taken from motion swung the hull, and at High its searchlight,
    // to face the shove. A stopped hull holds the last course it had
    // (docs/systems-echo.md §8), so the drawn bow does too.
    this.headings.clear();
    for (const unit of afloat) this.headings.set(unit.id, unit.heading);
    if (this.renderer !== null) this.syncEntities();
    if (struck !== null) this.throwHits(struck);
    this.fireGuns(snapshot);
    this.hearBlasts(snapshot.ordnance, arrivedAt);
    // The veil is a 5 Hz fact about where the fleet's ears are, so it moves
    // with the snapshot rather than with the frame (docs/ui-ux.md §4.5).
    this.refreshVeil();
  }

  resetForNewMatch(): void {
    // The mission's state is gone, so its border fades back out (§7.4).
    this.borderTarget = 0;
    this.units = [];
    this.structures = [];
    this.ordnance = [];
    this.tracks = [];
    this.life.setLife([], []);
    this.headings.clear();
    this.motion.reset();
    this.ordnanceMotion.reset();
    this.ordnanceLayer.reset();
    this.wake.reset();
    this.hits.reset();
    this.wrecks.clear();
    this.lostNow.clear();
    this.lastLossAt = null;
    this.plume.reset();
    this.workLights.reset();
    this.dredging.clear();
    this.lastHitAt = null;
    this.gunFire.reset();
    this.lastShotAt = null;
    this.blasts.reset();
    // A force of nobody is not a dark map (acousticVeil.ts): the veil comes
    // off with the fleet rather than closing over the whole chart.
    this.veil.clear();
    this.applyVeil();
    if (this.renderer !== null) this.syncEntities();
  }

  /**
   * Let go of the session's ground (docs/world-map.md §7.3, #1460): the
   * mission's mesh, its apron and everything standing on them. The view is
   * left as it was before any session's ground arrived — the overview, with
   * the region's public baseline drawn as detail once it is wanted — so a past
   * run's ground, a fallen arch included, is never drawn as the atlas. The
   * next room's `terrain` puts a session's ground back.
   */
  clearTerrain(): void {
    this.groundLeaving = false;
    if (this.terrain === null) return;
    if (this.high.on && this.worldRegion !== null) this.openBorder();
    this.terrain = null;
    this.placed = false;
    this.disposeApron();
    this.disposeGround();
    this.passages = null;
    this.stones = [];
    this.environment.reset();
    this.cutOverview();
    // The session is gone, and its light with it: the board is a chart.
    this.applyGraphicsQuality();
  }

  /**
   * Let the border go whole in this frame, as Low has ramped it out by now:
   * High holds it until the session's ground does, and the overview has to be
   * there in the frame that ground is not (#2369).
   */
  private openBorder(): void {
    this.borderStrength = 0;
    if (this.border !== null) this.border.uBorderStrength.value = 0;
    const rect = this.missionRect();
    if (rect !== null) this.snow.setBorder(rect, 0);
    if (this.overview !== null) this.overview.mesh.visible = this.overview.ready;
  }

  /**
   * Let go of the session's ground on a return to the board (§7.6 step 4):
   * not now, as `clearTerrain` does, but once the region's baseline detail is
   * built and the fade has ramped out, so the swap falls under the travel's
   * motion rather than standing the arch back up in front of the player. The
   * baseline is built hidden meanwhile (`syncDetail`). A new room's ground,
   * or `clearTerrain`, ends the wait.
   */
  releaseGround(): void {
    if (this.terrain !== null) this.groundLeaving = true;
  }

  /** Whether a return's ground is still drawn, waiting on its baseline (`releaseGround`). */
  get leavingGround(): boolean {
    return this.groundLeaving && this.terrainMesh !== null;
  }

  /** Whether §7.4's ramp has reached its target, or there is no border to ramp. */
  get borderSettled(): boolean {
    return this.missionRect() === null || this.borderStrength === this.borderTarget;
  }

  /**
   * The region whose metres this view's scene is in: a placed view's, the one
   * its latest session was placed in or the pilot's before any. Frames are
   * set and read in these metres. Null for a view outside the world.
   */
  get region(): WorldRegion | null {
    return this.worldRegion;
  }

  /**
   * Stand the view in another region's metres, so a session placed there
   * (docs/world-map.md §7.9, #1598) is drawn in the page's one world, as the
   * pilot's is. Only between sessions, with no session's ground drawn: the
   * scene's origin is the session's, since its ground, force and orders are
   * in its own map's metres. Nothing moves on screen. The camera, the
   * overview and every detail held are moved by the difference between the
   * two origins, which is whole cells, so each stands on the atlas where it
   * stood. False, and nothing changed, for a view outside the world or with
   * a session's ground still drawn.
   */
  rehome(region: WorldRegion): boolean {
    const from = this.worldRegion;
    if (from === null || this.terrain !== null) return false;
    if (from.id === region.id) return true;
    const dx = region.x - from.x;
    const dy = region.y - from.y;
    this.worldRegion = region;
    this.surround = detailGround(region) ?? null;
    if (this.overview !== null) {
      this.overview.mesh.position.set(-region.x, 0, -region.y);
      this.overview.mesh.updateMatrixWorld();
    }
    for (const id of this.residency?.residentIds() ?? []) {
      const detail = this.residency!.get(id)!;
      const { rect, frame, mesh } = detail;
      rect.x -= dx;
      rect.y -= dy;
      mesh.position.set(rect.x, 0, rect.y);
      mesh.updateMatrixWorld(true);
      frame.uApronPad.value = [
        Math.round(-rect.x / detail.terrain.cellM),
        Math.round(-rect.y / detail.terrain.cellM),
      ];
      frame.uOverviewFrame.value = [region.x, region.y, WORLD.ATLAS_WIDTH_M, WORLD.ATLAS_HEIGHT_M];
      frame.uDetailRect.value = [rect.x, rect.y, rect.widthM, rect.heightM];
    }
    this.target.x -= dx;
    this.target.z -= dy;
    this.frameInstantly();
    this.cutOverview();
    return true;
  }

  /**
   * Draw in another mission's surfaces (docs/visual-reboot.md §2: the look is
   * the mission's, never the map's or the world's), so a session whose look
   * differs from the last one's keeps the page's world rather than a new one.
   * Between sessions only, as `rehome` is: the props layer is built again in
   * the new look, and so are the props of every detail held. False, and
   * nothing changed, with a session's ground drawn or under the development
   * Dream Loop study, whose layers are chosen at construction: the host then
   * builds a view for the look.
   */
  setLook(look: WorldLook): boolean {
    if (look === this.look) return true;
    if (this.terrain !== null || DREAM_LOOP) return false;
    const old = this.environment;
    const index = this.scene.children.indexOf(old.group);
    old.destroy();
    this.scene.remove(old.group, old.casters.group);
    this.look = look;
    this.seabedDetail = SEABED_DETAIL_ON && look === 'standard';
    this.environment = new EnvironmentLayer(look, this.seabedDetail);
    this.environment.setReducedMotion(this.swayHeld);
    // The plumbs and the study's near cloud come and go with the look, as the
    // props do.
    this.cues.plumbsShown = this.plumbsDrawn;
    if (this.nearSnow !== null && !this.waterStudy) {
      this.scene.remove(this.nearSnow.points);
      this.nearSnow.dispose();
      this.nearSnow = null;
    } else if (this.nearSnow === null && this.waterStudy) {
      this.nearSnow = new MarineSnow(STUDY_SNOW_NEAR_COUNT, false, STUDY_SNOW_NEAR);
      this.nearSnow.setReducedMotion(this.swayHeld);
      this.scene.add(this.nearSnow.points);
    }
    this.environment.setLandmarks(this.studyLandmarks(this.mapId));
    this.scene.add(this.environment.casters.group);
    // Back in its place among the scene's groups, which the ladder orders.
    this.scene.add(this.environment.group);
    if (index >= 0) {
      this.scene.children.pop();
      this.scene.children.splice(index, 0, this.environment.group);
    }
    for (const id of this.residency?.residentIds() ?? []) {
      this.restandDetailProps(this.residency!.get(id)!);
    }
    // Whether High reaches the view is the look's to say (graphicsQuality.ts `highRefusal`).
    this.applyGraphicsQuality();
    return true;
  }

  destroy(): void {
    this.setActive(false);
    this.dropPrepared();
    this.disposeApron();
    this.residency?.dispose();
    this.disposeOverview();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.resizeObserver?.disconnect();
    this.environment.destroy();
    this.ordnanceLayer.dispose();
    this.wake.dispose();
    this.hits.dispose();
    this.gunFire.dispose();
    this.blasts.dispose();
    this.plume.dispose();
    this.workLights.dispose();
    this.models.dispose();
    this.cues.dispose();
    this.dropGroundShadows();
    this.high.dispose();
    publishGraphicsQualityStatus('low');
    this.backdrop.dispose();
    this.snow.dispose();
    this.nearSnow?.dispose();
    this.beamMotes.dispose();
    this.cast.dispose();
    this.dreamLights?.dispose();
    this.life.dispose();
    for (const texture of this.spriteTextures.values()) texture.dispose();
    this.scene.environment = null;
    this.lightingEnvironment?.dispose();
    this.lightingEnvironment = null;
    this.gpuTimer?.dispose();
    this.gpuTimer = null;
    this.queueTimer?.dispose();
    this.queueTimer = null;
    this.queueLoad.dispose();
    this.halo.dispose();
    this.split.dispose();
    // The SPEC binds a refusal to a view; one that is gone has refused
    // nothing, so Settings in the shell afterwards shows no stale note.
    publishLampHaloStatus('off');
    this.renderer?.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer?.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
    delete (window as unknown as { __perspectiveProbe?: unknown }).__perspectiveProbe;
    delete (window as unknown as { __archStudy?: unknown }).__archStudy;
    delete (window as unknown as { __perspectiveStation?: unknown }).__perspectiveStation;
    delete (window as unknown as { __perspectiveCamera?: unknown }).__perspectiveCamera;
    delete (window as unknown as { __perspectiveLamps?: unknown }).__perspectiveLamps;
    delete (window as unknown as { __perspectiveSearchlights?: unknown }).__perspectiveSearchlights;
    delete (window as unknown as { __perspectiveGroundShadow?: unknown }).__perspectiveGroundShadow;
    delete (window as unknown as { __perspectiveCastShadow?: unknown }).__perspectiveCastShadow;
    delete (window as unknown as { __perspectiveParticles?: unknown }).__perspectiveParticles;
    delete (window as unknown as { __freeWaterDecoration?: unknown }).__freeWaterDecoration;
    delete (window as unknown as { __perspectiveHalo?: unknown }).__perspectiveHalo;
    delete (window as unknown as { __perspectiveSplit?: unknown }).__perspectiveSplit;
    delete (window as unknown as { __perspectiveSplitFrame?: unknown }).__perspectiveSplitFrame;
    delete (window as unknown as { __perspectiveGpuSplit?: unknown }).__perspectiveGpuSplit;
    delete (window as unknown as { __perspectiveGpuQueue?: unknown }).__perspectiveGpuQueue;
    delete (window as unknown as { __perspectiveHaloFrame?: unknown }).__perspectiveHaloFrame;
    delete (window as unknown as { __perspectiveHaloOnly?: unknown }).__perspectiveHaloOnly;
    delete (window as unknown as { __perspectiveSeabedM?: unknown }).__perspectiveSeabedM;
    delete (window as unknown as { __archStudyPoints?: unknown }).__archStudyPoints;
    delete (window as unknown as { __archStudyMask?: unknown }).__archStudyMask;
    delete (window as unknown as { __archStudyShade?: unknown }).__archStudyShade;
    this.archMask?.dispose();
    this.archMask = null;
    for (const resolve of this.haloFrameWaiters) resolve(null);
    this.haloFrameWaiters = [];
    for (const resolve of this.splitFrameWaiters) resolve(null);
    this.splitFrameWaiters = [];
  }

  // ---------------------------------------------------------------- camera
  //
  // The one camera both canvases share. The overlay painter above asks these
  // five questions and nothing else, which is what keeps the two renderers
  // from ever disagreeing about where the water is.

  /**
   * Aim `RAY_TMP` through a pointer from this camera. False before the
   * renderer exists, when there is no canvas to measure the pointer against.
   */
  private castPointer(clientX: number, clientY: number): boolean {
    const canvas = this.renderer?.domElement;
    if (canvas === undefined || canvas === null) return false;
    const rect = canvas.getBoundingClientRect();
    const ndc = NDC_TMP.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    RAY_TMP.setFromCamera(ndc, this.camera);
    return true;
  }

  /**
   * The first ground `RAY_TMP` meets: the terrain mesh, or a closed roof. A
   * closed roof is what the pointer is on, so it answers first; an open one
   * is glass, and the click means the water it shows.
   */
  private groundHit(): GroundHit | undefined {
    const mesh = this.terrainMesh;
    if (mesh === null) return undefined;
    // The terrain by its grid, not by three's test of every triangle, which was
    // most of a 44–49 ms task in #2156's container drive. Three's own hit
    // (groundRay.ts).
    const walked =
      this.terrainGrid === null ? null : intersectGroundGrid(RAY_TMP.ray, mesh, this.terrainGrid);
    const targets: Mesh[] = walked === null ? [mesh] : [];
    for (const roof of this.roofs) if (roof.material.opacity === 1) targets.push(roof.mesh);
    const other = targets.length === 0 ? undefined : RAY_TMP.intersectObjects(targets, false)[0];
    if (walked === null || walked === undefined) return other;
    return other !== undefined && other.distance < walked.distance ? other : walked;
  }

  /**
   * The water under a pointer. Raycast against the real terrain mesh, so a
   * click on a ridge face lands on the ridge; a ray that misses the mesh
   * (over the void past the map edge) falls back to the target's ground
   * plane. Always answers, clamped onto the map — a click is an intent, and
   * "nowhere" is not an answer an order can use.
   */
  resolveGround(clientX: number, clientY: number): { x: number; y: number } {
    const terrain = this.terrain;
    if (terrain === null || !this.castPointer(clientX, clientY)) return { x: 0, y: 0 };
    const raycaster = RAY_TMP;
    const hit = this.groundHit();
    if (hit !== undefined) {
      return {
        x: Math.min(terrain.cols * terrain.cellM, Math.max(0, hit.point.x)),
        y: Math.min(terrain.rows * terrain.cellM, Math.max(0, hit.point.z)),
      };
    }
    const groundY = this.drawnYAt(this.target.x, this.target.z);
    const direction = raycaster.ray.direction;
    const point = DIR_TMP.copy(raycaster.ray.origin).addScaledVector(
      direction,
      groundPlaneT(raycaster.ray.origin.y, direction.y, groundY)
    );
    return {
      x: Math.min(terrain.cols * terrain.cellM, Math.max(0, point.x)),
      y: Math.min(terrain.rows * terrain.cellM, Math.max(0, point.z)),
    };
  }

  /**
   * A click as a point in the water — docs/ui-ux.md §9, "A click is a point
   * in the water" (#1132).
   *
   * The ray is followed to the first thing it meets: the ground — the terrain
   * mesh, or a closed roof, as `resolveGround` reads it — or the horizontal
   * plane at the focus depth, which is the depth the camera is working at
   * (docs/free-camera.md §4). So a click on a ridge face is on the ridge, and a
   * click past it, over deeper water, hangs at the focus depth rather than
   * falling through to the floor of the trench.
   *
   * The plane is there only while the focus is raised. Attached to the seabed
   * (`focusDepthM` null: the home frame, a fit to the map, or a focus sunk back
   * to it) a plane at the seabed under the screen's centre would catch every
   * click over deeper ground and hang it at the centre's depth, so there the
   * click is the ground pick alone: a move onto the seabed follows the floor
   * wherever the cursor points, and one on a closed roof holds under it. A
   * raised focus a pan has clamped onto shallower ground keeps its plane.
   *
   * The depth is then held to the water at the point, read off the cell grid
   * the server's floor test reads (`onTheGround`) rather than the drawn relief:
   * no shallower than the cell's ceiling or the surface, no deeper than its
   * floor or `DEPTH.MAX_M`. A floor hit orders the floor itself; a roof hit,
   * the water just under the roof. Always answers, clamped onto the map, for
   * `resolveGround`'s reason.
   */
  resolveWater(clientX: number, clientY: number): { x: number; y: number; depthM: number } {
    const terrain = this.terrain;
    if (terrain === null || !this.castPointer(clientX, clientY)) {
      return { x: 0, y: 0, depthM: 0 };
    }
    const { origin, direction } = RAY_TMP.ray;
    // How far along the ray the focus plane is; not positive when there is
    // no plane, when it lies behind the eye, or when the ray runs level with it.
    // The plane is where the focus depth is going, not where the picture has
    // got to (`orderDepthM`).
    const planeDepthM = this.orderDepthM();
    const planeless = planeDepthM === null;
    const toPlane =
      planeless || Math.abs(direction.y) < 1e-6
        ? -1
        : (depthToWorldY(planeDepthM) - origin.y) / direction.y;

    let ground: 'floor' | 'roof' | null = null;
    let x: number;
    let z: number;
    const hit = this.groundHit();
    if (hit !== undefined && (toPlane <= 0 || hit.distance <= toPlane)) {
      ground = hit.object === this.terrainMesh ? 'floor' : 'roof';
      x = hit.point.x;
      z = hit.point.z;
    } else if (planeless) {
      // No ground under the ray and no plane to catch it: `resolveGround`'s own
      // fallback, the ground plane under the focus or a point far out along the
      // ray, and still a click on the ground once the clamp below has placed it.
      // Under the focus, and not at its depth: a follow lifts the focus to the
      // hull with no plane there, and a click past the rim has to land where a
      // rally would.
      ground = 'floor';
      const focusGroundY = this.drawnYAt(this.target.x, this.target.z);
      const along = groundPlaneT(origin.y, direction.y, focusGroundY);
      x = origin.x + direction.x * along;
      z = origin.z + direction.z * along;
    } else {
      // The plane, or — where the ray never meets it — a point far out along
      // the ray's heading, which the map clamp below brings to the edge.
      const along = toPlane > 0 ? toPlane : HORIZON_T;
      x = origin.x + direction.x * along;
      z = origin.z + direction.z * along;
    }
    x = Math.min(terrain.cols * terrain.cellM, Math.max(0, x));
    z = Math.min(terrain.rows * terrain.cellM, Math.max(0, z));

    const col = Math.min(terrain.cols - 1, Math.max(0, Math.floor(x / terrain.cellM)));
    const row = Math.min(terrain.rows - 1, Math.max(0, Math.floor(z / terrain.cellM)));
    let cell = row * terrain.cols + col;
    // A roof's sides stand on cell edges, so a hit on one floors into the water
    // across the edge as often as into the roof's own cell. That water is not
    // what was pointed at: its ceiling is the surface, and its floor is not
    // the passage's, so read there a click on a lintel ordered the hull up to
    // `DEPTH.MIN_M`, and the server's follow test judged the wrong floor. The
    // roof that was hit answers for the whole order: its cell gives the depth,
    // and the point is drawn `ROOF_INSET_M` inside that cell, so the server,
    // the station it holds on arrival and the Alt preview all read the same
    // water (§9).
    if (ground === 'roof' && hit !== undefined) {
      cell = this.roofCellNear(hit.object, x, z, cell);
      const x0 = (cell % terrain.cols) * terrain.cellM;
      const z0 = Math.floor(cell / terrain.cols) * terrain.cellM;
      x = Math.min(x0 + terrain.cellM - ROOF_INSET_M, Math.max(x0 + ROOF_INSET_M, x));
      z = Math.min(z0 + terrain.cellM - ROOF_INSET_M, Math.max(z0 + ROOF_INSET_M, z));
    }
    const deepest = Math.min(terrain.floor[cell]!, DEPTH.MAX_M);
    const shallowest = Math.max(DEPTH.MIN_M, terrain.ceiling[cell]!);
    // Solid rock has no water between the two, and the floor is the answer:
    // the order is on the ground, which is what the click was on.
    const depthM =
      ground === 'floor'
        ? deepest
        : ground === 'roof'
          ? Math.min(shallowest, deepest)
          : Math.min(deepest, Math.max(shallowest, this.focusDepth()));
    return { x, y: z, depthM };
  }

  /**
   * The cell of the roof `object` nearest a point on it: `cell` itself when it
   * is one of that roof's, else whichever of the roof's cells lies closest.
   * `this.roofs` is built in `passages.list` order, so a roof's index is its
   * passage's.
   */
  private roofCellNear(object: Object3D, x: number, z: number, cell: number): number {
    const terrain = this.terrain;
    const passages = this.passages;
    const id = this.roofs.findIndex((roof) => roof.mesh === object);
    if (terrain === null || passages === null || id < 0 || passages.of[cell] === id) return cell;
    const { cols, cellM } = terrain;
    let nearest = cell;
    let nearestD = Infinity;
    for (const index of passages.list[id]!.cells) {
      const x0 = (index % cols) * cellM;
      const z0 = Math.floor(index / cols) * cellM;
      const dx = Math.max(x0 - x, 0, x - (x0 + cellM));
      const dz = Math.max(z0 - z, 0, z - (z0 + cellM));
      if (dx * dx + dz * dz < nearestD) {
        nearestD = dx * dx + dz * dz;
        nearest = index;
      }
    }
    return nearest;
  }

  /**
   * Water to pixels. `depthM` places the point in the column; null means "on
   * the seabed here", which is what chart-flat geometry (blocked cells, node
   * fields, hazard sites) projects through. `pxPerM` is the local scale, so
   * a symbol drawn at this point can size itself the way the old chart's
   * zoom did.
   */
  projectPoint(
    xM: number,
    yM: number,
    depthM: number | null,
    out: ProjectedPoint = { x: 0, y: 0, pxPerM: 1, visible: false, worldY: 0 }
  ): ProjectedPoint {
    // Written into `out` when the caller hands one over (#432): the chart
    // projects a few thousand points a frame at survey zoom, and an object
    // per point was most of the frame's garbage.
    if (this.renderer === null) {
      out.x = 0;
      out.y = 0;
      out.pxPerM = 1;
      out.visible = false;
      out.worldY = 0;
      return out;
    }
    const y = depthM === null ? this.drawnYAt(xM, yM) : depthToWorldY(depthM);
    return this.projectWorld(PROJECT_TMP.set(xM, y, yM), out);
  }

  /**
   * Where a thing in the water is drawn in plan: its own place, or beside a wall
   * that is drawn over it (besideWall.ts, #2453). Every hull, contact and shot
   * here stands by it and so does the chart's ink about one, so a ring never
   * comes off its hull. What rock has just closed over goes there from where the
   * old floor had it, by degrees and before that rock is drawn (risingRock.ts).
   * Written into `out`, which may be the point handed in.
   */
  drawnInWater<T extends { x: number; y: number }>(
    xM: number,
    yM: number,
    depthM: number,
    out: T
  ): T {
    out.x = xM;
    out.y = yM;
    if (this.terrainGrid === null) return out;
    const worldY = depthToWorldY(depthM);
    standBesideWall(this.terrainGrid, out, worldY);
    if (this.rising === null) return out;
    const { before, cleared } = this.rising;
    BEFORE_AT.x = xM;
    BEFORE_AT.y = yM;
    standBesideWall(before.grid, BEFORE_AT, worldY);
    out.x = BEFORE_AT.x + (out.x - BEFORE_AT.x) * cleared;
    out.y = BEFORE_AT.y + (out.y - BEFORE_AT.y) * cleared;
    return out;
  }

  /**
   * A thing in the water to pixels, where it is drawn. For ink about a thing: a
   * hull's ring, a contact's mark, an order's. Whatever measures the water, a
   * range ring first, asks `projectPoint`, which moves nothing.
   */
  projectInWater(xM: number, yM: number, depthM: number, out?: ProjectedPoint): ProjectedPoint {
    const at = this.drawnInWater(xM, yM, depthM, WATER_AT);
    return this.projectPoint(at.x, at.y, depthM, out);
  }

  /**
   * A plan point at a world height to pixels, as `projectPoint` reports it,
   * with no read of the ground. For a point on the straight line between two
   * projected points, at the height interpolated between theirs: that line is
   * what the chart strokes between two vertices, and the ground under it is
   * not (#1692).
   */
  projectHeight(xM: number, worldY: number, yM: number, out: ProjectedPoint): ProjectedPoint {
    if (this.renderer === null) {
      out.x = 0;
      out.y = 0;
      out.pxPerM = 1;
      out.visible = false;
      out.worldY = worldY;
      return out;
    }
    return this.projectWorld(PROJECT_TMP.set(xM, worldY, yM), out);
  }

  /** A point in world space to pixels, as `projectPoint` reports it. Consumes `point`. */
  private projectWorld(point: Vector3, out: ProjectedPoint): ProjectedPoint {
    out.worldY = point.y;
    const viewDistance = point.distanceTo(this.camera.position);
    point.project(this.camera);
    const pxPerM =
      this.viewHeight / 2 / (Math.tan(((FOV_DEG / 2) * Math.PI) / 180) * Math.max(1, viewDistance));
    out.x = ((point.x + 1) / 2) * this.viewWidth;
    out.y = ((1 - point.y) / 2) * this.viewHeight;
    out.pxPerM = pxPerM;
    out.visible = point.z < 1 && point.z > -1;
    return out;
  }

  /**
   * The plan rectangle ground-lying chart ink may stand on, or null where it
   * may stand anywhere. A mission drawn alone ends at its rim, past which is
   * the skirt and then nothing: `projectPoint` would still answer there, at
   * the edge cell's depth, so the chart cuts its rings and lines here first
   * (rimClip.ts, #1556). A placed mission's exterior is ground
   * (docs/world-map.md §7.4), so ink past its edge lands on it, as before.
   * The free-water study's ground past its edge at High is not that
   * (outerGround.ts): no cell lies under it, so the chart still ends at the
   * rim, by a call written in docs/map-visuals.md §5.
   */
  inkBounds(): PlanRect | null {
    return this.worldRegion === null ? this.missionRect() : null;
  }

  /**
   * Gather the models ground-lying chart ink passes behind (inkOcclusion.ts,
   * docs/map-visuals.md §5, #1557): every own hull and structure and every
   * live track drawn as its model, where it was last placed. A sprite is flat
   * on the chart and hides nothing. The chart calls this once a frame before
   * it traces; the answer is a revision that moves when any of them moved, for
   * a layer the chart caches.
   */
  beginInk(): number {
    const ink = this.ink;
    ink.begin(this.camera, this.viewWidth, this.viewHeight);
    if (this.renderer !== null) {
      for (const handles of [this.unitHandles, this.structureHandles, this.trackHandles]) {
        // Own models first, and the boundary marked: a marker's name keeps
        // off own models at once and off a track only once its mark arrives.
        if (handles === this.trackHandles) ink.markOwn();
        for (const [id, handle] of handles) {
          // The sync hides the sprite exactly when the model is showing.
          const model = handle.mesh.visible ? null : handle.model;
          if (model === null) continue;
          model.root.updateMatrix();
          ink.add(columnsFor(model.template), model.root.matrix, id);
        }
      }
    }
    return ink.end();
  }

  /** Whether the screen segment between two projected points crosses a model's screen box. */
  inkCrosses(ax: number, ay: number, bx: number, by: number): boolean {
    return this.ink.size > 0 && this.ink.crosses(ax, ay, bx, by);
  }

  /**
   * The part of a world segment drawn on the glass, as `glassSpan` has it: the
   * part the chart's occlusion walk need look at. Heights are world heights.
   */
  inkSpan(
    x0: number,
    worldY0: number,
    y0: number,
    x1: number,
    worldY1: number,
    y1: number,
    out: [number, number]
  ): boolean {
    return glassSpan(
      this.camera,
      this.viewWidth,
      this.viewHeight,
      SPAN_A.set(x0, worldY0, y0),
      SPAN_B.set(x1, worldY1, y1),
      out
    );
  }

  /**
   * Whether a screen box meets an own model's or an arrived track's, as
   * `InkOcclusion.crossesHulls` has it.
   */
  inkCrossesHulls(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    tracks: ReadonlySet<number>
  ): boolean {
    return this.ink.crossesHulls(x0, y0, x1, y1, tracks);
  }

  /**
   * Whether a model stands between the eye and a point in the water, given
   * the pixel it was projected to and the world height it was projected at
   * (`ProjectedPoint.worldY`). The height is taken, not read off the ground
   * again: the ground was most of the chart's occlusion walk, read twice a
   * sample, every 2 px, wherever a traced line crossed a model's screen box
   * (#1692).
   */
  inkHidden(xM: number, worldY: number, yM: number, sx: number, sy: number): boolean {
    if (this.ink.size === 0 || !this.ink.covers(sx, sy)) return false;
    return this.ink.hides(sx, sy, xM, worldY, yM);
  }

  /**
   * Where an own structure's model is drawn, as pixels: the centre of its
   * solid, not the footing `projectPoint` gives for its plan position.
   * docs/ui-ux.md §3.5 rings the figure as drawn, and a structure stands on
   * its depth, so at the 55° home frame its roof rises well above the footing
   * on screen and a ring about the footing crosses it (#1583). A hull hangs by
   * its centre, so its plan position already is its drawn centre. Null while
   * the structure is a sprite, or not yet synced, and the caller keeps the
   * footing.
   */
  structureCentre(id: number, out: ProjectedPoint): ProjectedPoint | null {
    if (this.renderer === null) return null;
    const handle = this.structureHandles.get(id);
    // The sync hides the sprite exactly when the model is showing.
    const model = handle === undefined || handle.mesh.visible ? null : handle.model;
    if (model === null) return null;
    model.root.updateMatrix();
    const centre = columnsFor(model.template).box.getCenter(PROJECT_TMP);
    return this.projectWorld(centre.applyMatrix4(model.root.matrix), out);
  }

  /**
   * How much larger than true metre scale own hulls and structures are being
   * drawn right now (docs/art-direction.md "Far-zoom readability scale").
   *
   * For the overlay painter only, and only for ink drawn *about* a hull —
   * selection ring, loudness ring, bars — which has to track the figure it
   * captions. Nothing that measures water may read this: range rings, aim
   * reach, the simulation and collision all stay on true metres.
   */
  hullDrawScale(): number {
    return this.drawScale;
  }

  /**
   * Pan by a screen delta, WC3-hand: the ground follows the pointer.
   *
   * Yaw-aware since docs/free-camera.md — the feel is unchanged and the maths
   * is not. A drag is resolved against the camera's own screen axes rather
   * than against world X and Z, so "drag right, the water goes right" stays
   * true at every heading. With yaw 0 the two are the same expression, which
   * is why the locked rig could get away with the simpler one.
   */
  panBy(dxPx: number, dyPx: number): void {
    if (this.flight) {
      this.flyLocal(-dxPx, dyPx, 0);
      return;
    }
    // A drag (rule 1): the drawn rig and the goal move together,
    // so the ground stays under the hand. It stops a coast, takes the place out
    // of a glide (rule 5) and lets go of a followed hull.
    this.takeHold();
    this.followIds = null;
    this.dragPan(dxPx, dyPx);
  }

  /**
   * The ground's motion under a screen delta, world metres: `panBy`'s mapping,
   * read through the drawn camera, for a drag, a step and a coast alike.
   */
  private panDelta(dxPx: number, dyPx: number): { x: number; z: number } {
    const canvas = this.renderer?.domElement;
    const height = canvas?.clientHeight ?? 900;
    const worldPerPx = (2 * this.distance * Math.tan(((FOV_DEG / 2) * Math.PI) / 180)) / height;
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);
    // Screen-vertical motion maps onto the ground plane through the pitch, and
    // the floor on the divisor is what stops a near-horizontal drag from
    // flinging the focus across the map on a few pixels of travel.
    const intoScreen = dyPx / Math.max(0.2, Math.sin(this.pitch));
    // Screen right is (cos yaw, -sin yaw); screen "down the ground" is
    // (-sin yaw, -cos yaw). Both negated, because the ground follows the hand.
    return {
      x: -(dxPx * cosYaw * worldPerPx + intoScreen * sinYaw * worldPerPx),
      z: -(-dxPx * sinYaw * worldPerPx + intoScreen * cosYaw * worldPerPx),
    };
  }

  /** Move the drawn focus, and the goal with it, by a screen delta. */
  private dragPan(dxPx: number, dyPx: number): void {
    const d = this.panDelta(dxPx, dyPx);
    this.target.x += d.x;
    this.target.z += d.z;
    this.clampTarget();
    if (this.feel !== null) {
      // Added to the goal, so an ease under way (a zoom about the cursor) keeps
      // its course; taken out of a glide, so the hand owns the place (rule 5).
      this.feel.goal.x += d.x;
      this.feel.goal.z += d.z;
      this.clampGoal();
      this.takeParts(['x', 'z']);
    }
    // Applied now, not at the next frame: the overlay painter projects
    // through this camera on its own ticker, and a camera that moved between
    // the two draws would smear the HUD marks off the hulls they annotate.
    this.applyCamera();
  }

  /**
   * A pan that says where the camera is going rather than moving it: the
   * arrows and the screen edge, per frame. The drawn camera eases
   * after it (rule 3), so the pan gathers speed and settles; with no feel, and
   * under reduced motion, it is `panBy`.
   */
  panStep(dxPx: number, dyPx: number): void {
    const feel = this.easing();
    if (feel === null) {
      this.panBy(dxPx, dyPx);
      return;
    }
    this.followIds = null;
    feel.beforeStep(['x', 'z']);
    const d = this.panDelta(dxPx, dyPx);
    feel.goal.x += d.x;
    feel.goal.z += d.z;
    this.clampGoal();
  }

  /**
   * Turn and tilt the camera about its focus — docs/free-camera.md §4.
   *
   * Horizontal drag yaws, vertical yaws nothing and pitches instead. Yaw wraps
   * because a heading has no ends; pitch clamps because its band has two, and
   * both of them are spec'd rather than chosen here.
   */
  orbitBy(dxPx: number, dyPx: number): void {
    if (this.flight) {
      this.turnFlight(-dxPx * ORBIT_YAW_PER_PX, -dyPx * ORBIT_PITCH_PER_PX, 0);
      return;
    }
    // A drag (rule 1): it stops a coast and takes the angles out of a glide
    // (rule 5), so a glide to a followed hull still lands on it. The hull stays
    // followed: turning about it is what following is for.
    this.takeHold();
    this.dragOrbit(dxPx, dyPx);
  }

  /**
   * Turn the drawn rig, and the goal with it, by a screen delta. Returns
   * whether the pitch met an end of its band, which stops a coast's tilt.
   */
  private dragOrbit(dxPx: number, dyPx: number): boolean {
    const dYaw = dxPx * ORBIT_YAW_PER_PX;
    this.yaw = (this.yaw + dYaw) % (Math.PI * 2);
    const asked = this.pitch + dyPx * ORBIT_PITCH_PER_PX;
    // setPitch re-applies, so the yaw above rides along and the camera moves
    // once per event rather than twice.
    this.setPitch(asked, this.pitch);
    if (this.feel !== null) {
      this.takeParts(['yaw', 'pitch']);
      this.feel.goal.yaw = this.yaw;
      // Where the hand left it; and to level, by its ease, under a focus that is
      // on its way down to the seabed (`levelOff`).
      this.feel.goal.pitch =
        this.feel.goal.depthM === null ? Math.max(LEVEL_PITCH, this.pitch) : this.pitch;
    }
    return this.pitch !== asked;
  }

  /**
   * Raise or sink the focus through the water column — docs/free-camera.md §4.
   * Positive rises (toward the surface), because that is what a wheel pushed
   * away from the player should do to a thing in front of them.
   *
   * The first call is what takes the focus off the seabed: until then it is
   * `null`, and the step has to start from where the ground actually is or the
   * focus would jump to 0 m on the first notch.
   *
   * Sunk to the seabed, it lands there: `null` again, following the ground
   * under a pan as it does from `home()` (#1132). Without that the drag could
   * never give back the frame where a click on the ground below the focus is a
   * click on the ground, short of `Home` taking the angles with it.
   *
   * A zero step changes nothing. A pan onto shallower ground clamps a raised
   * focus to exactly the seabed (`clampTarget`), and read as a landing, a
   * still step there would drop the plane the docs say that focus keeps
   * (docs/ui-ux.md §9) — which the left + right drag did on every sideways
   * move across a plateau.
   */
  raiseFocusBy(metres: number): void {
    if (metres === 0) return;
    if (this.flight) {
      this.moveFlight(new Vector3(0, metres * DEPTH_VISUAL_M_PER_M, 0));
      return;
    }
    // A drag: the depth moves with the hand and never after it
    // (rule 2), and moving it lets go of a followed hull.
    this.takeHold();
    this.followIds = null;
    const seabed = this.drawnDepthAt(this.target.x, this.target.z);
    const next = (this.focusDepthM ?? seabed) - metres;
    this.focusDepthM = next >= seabed ? null : next;
    this.handPlaneM = undefined;
    this.nearSnowDepthM = this.focusDepthM;
    this.clampTarget();
    if (this.feel !== null) {
      this.feel.goal.depthM = this.focusDepthM;
      this.takeParts(['depthM']);
      // The place may still be gliding, to shallower ground than this depth: where a click
      // lands stays over the ground it arrives over (#2388).
      this.clampGoal();
    }
    if (this.focusDepthM === null) this.levelOff();
    this.applyCamera();
  }

  /**
   * Raise or sink the focus one notch: `Shift` + wheel. With the feel the
   * notch moves where the focus is going and the drawn focus eases after it
   * (rule 3); with none, and under reduced motion, it is `raiseFocusBy`.
   */
  stepFocusBy(metres: number): void {
    const feel = this.easing();
    if (feel === null) {
      this.raiseFocusBy(metres);
      return;
    }
    if (metres === 0) return;
    this.followIds = null;
    feel.beforeStep(['depthM']);
    const goal = feel.goal;
    const seabed = this.drawnDepthAt(goal.x, goal.z);
    const next = (goal.depthM ?? seabed) - metres;
    goal.depthM = next >= seabed ? null : Math.max(0, next);
    this.handPlaneM = undefined;
    if (goal.depthM === null) this.levelOff();
  }

  /**
   * A focus set back on the seabed takes the tilt back up to level with it: there
   * is nothing under level to look up from there (`setPitch`). Eased with the
   * feel, as the notch that landed it is, and on top of a glide that carries the
   * tilt (rule 3 inside rule 4). The drawn tilt and the one it is going to are
   * each raised on their own: `Home` pressed a moment before is on its way to
   * 55°, and a tilt the ground has pushed up may still be asked for under level.
   */
  private levelOff(): void {
    if (this.feel !== null) {
      this.feel.beforeStep(['pitch']);
      this.feel.goal.pitch = Math.max(LEVEL_PITCH, this.feel.goal.pitch);
    }
    if (this.easing() === null) this.pitch = Math.max(LEVEL_PITCH, this.pitch);
  }

  /**
   * The depth the focus sits at, metres: where a click into open water lands
   * (docs/ui-ux.md §9), and what the depth ribbon's focus tick reads (§8). On
   * the seabed, the drawn seabed under it. With the feel, where the depth is
   * going (`orderDepthM`).
   */
  focusDepth(): number {
    const goal = this.feel?.goal;
    return (
      this.orderDepthM() ?? this.seabedDepthAt(goal?.x ?? this.target.x, goal?.z ?? this.target.z)
    );
  }

  /**
   * The focus's depth only while it is raised into the column, metres: the
   * command plane with nothing selected (verticalCommand.ts). Null on the
   * seabed, where there is no plane (docs/free-camera.md §4). With the feel,
   * where the depth is going (`orderDepthM`).
   */
  raisedFocusDepthM(): number | null {
    return this.orderDepthM();
  }

  /**
   * The focus depth every order reads (docs/free-camera.md §4, "The camera's
   * feel", decision 5): where the hand has sent it. The drawn depth eases after
   * a notch, and a click in that window must land at the depth it is going to
   * and not at one on the way. A follow moves the picture alone, so the plane
   * stays where the hand left it (`handPlaneM`); in the free-water study, whose
   * owner chose that a click lands at the followed hull's depth, it goes with
   * the hull. Null on the seabed.
   */
  private orderDepthM(): number | null {
    const goal = this.feel?.goal;
    if (this.handPlaneM === undefined) return goal === undefined ? this.focusDepthM : goal.depthM;
    if (this.handPlaneM === null) return null;
    // Held to the ground under the focus, as a focus the hand left there is.
    const at = goal ?? this.target;
    return Math.min(this.handPlaneM, this.seabedDepthAt(at.x, at.z));
  }

  /**
   * Home — docs/free-camera.md §4: north, 55°, focus back on the seabed.
   *
   * The dolly and the plan position are deliberately left alone. A player who
   * presses this is lost in *angle*, and throwing away the zoom and the place
   * they had navigated to would answer a question they did not ask.
   */
  home(): void {
    this.leaveFlight();
    this.followIds = null;
    this.handPlaneM = undefined;
    const feel = this.easing();
    if (feel !== null) {
      // A jump (rule 4): from where the camera is drawn to the home angles,
      // by the glide. The place and the dolly are not its to move, and go on
      // to where they were going (rule 5).
      const seabed = this.drawnDepthAt(this.target.x, this.target.z);
      feel.jump(this.drawnPose(), seabed, ['yaw', 'pitch', 'depthM']);
      feel.goal.yaw = 0;
      feel.goal.pitch = (HOME_PITCH_DEG * Math.PI) / 180;
      feel.goal.depthM = null;
      return;
    }
    this.squareUp();
  }

  /**
   * Home at once, with nothing to glide from: how a session opens on a view it
   * did not build. A rematch swinging round from where the last one was left
   * would be a jump the player never made (docs/free-camera.md §4, rule 6).
   */
  squareUp(): void {
    this.leaveFlight();
    this.modeBlend = null;
    this.followIds = null;
    this.handPlaneM = undefined;
    this.yaw = 0;
    this.pitch = (HOME_PITCH_DEG * Math.PI) / 180;
    this.focusDepthM = null;
    this.nearSnowDepthM = null;
    this.feel?.settle(this.drawnPose());
    this.applyCamera();
  }

  /**
   * The camera's turn about its focus, radians anticlockwise from north seen
   * from above: at 0 the eye is south of the focus, and in general at
   * (sin yaw, cos yaw) from it. Read by the mix, which turns the ear with the
   * picture (`audio/screenPan.ts`, #1324).
   */
  get headingRad(): number {
    if (this.flight) {
      const direction = new Vector3(0, 0, -1).applyQuaternion(this.flightOrientation);
      return Math.hypot(direction.x, direction.z) < 1e-6
        ? 0
        : Math.atan2(-direction.x, -direction.z);
    }
    return this.yaw;
  }

  get flying(): boolean {
    return this.flight;
  }

  /** How far the camera stands from its focus, metres. The mix raises the ear by a share of it. */
  get distanceM(): number {
    return this.distance;
  }

  /**
   * Enter flight where the camera is drawn (docs/free-water-slice.md §6): its
   * orientation kept, the eye moved only if it is out of legal water. Since
   * #1775 NAV is the only way in. False, and NO CAMERA CLEARANCE, when there
   * is no clear water at the eye or the focus.
   */
  enterFlight(): boolean {
    if (this.flight) return true;
    const terrain = this.terrain;
    const grid = this.terrainGrid;
    if (terrain === null || grid === null) return false;
    const eye = this.camera.position;
    let interval = flightInterval(terrain, grid, eye.x, eye.z);
    this.flightEye.copy(eye);
    if (interval === null || eye.y < interval.minY || eye.y > interval.maxY) {
      this.flightEye.set(this.target.x, this.focusY(), this.target.z);
      interval = flightInterval(terrain, grid, this.target.x, this.target.z);
      if (interval === null) {
        this.flightBlocked = true;
        return false;
      }
      this.flightEye.y = Math.min(interval.maxY, Math.max(interval.minY, this.flightEye.y));
    }
    this.flightOrientation.copy(this.camera.quaternion);
    // The orbit waits where it is drawn, for the way back out; nothing it was
    // easing toward or following carries into flight (docs/free-camera.md §4).
    this.followIds = null;
    this.feel?.settle(this.drawnPose());
    // From where the camera is drawn to where flight puts the eye, which
    // differ where the orbit's eye was out of the water (rule 4).
    this.blendFromDrawn();
    this.flight = true;
    this.flightBlocked = false;
    this.applyCamera();
    return true;
  }

  /**
   * Leave flight for the orbit it left, untouched while flying. With the feel
   * the camera blends from the flight's eye and turn into the orbit's over a
   * glide (rule 4); under reduced motion it cuts.
   */
  leaveFlight(): void {
    if (!this.flight) return;
    this.blendFromDrawn();
    this.flight = false;
    this.flightBlocked = false;
    this.applyCamera();
  }

  /**
   * Start a change of mode's blend from the camera as drawn this moment,
   * mid-blend included, so a quick NAV in and out never jumps. With the feel
   * outside reduced motion only; elsewhere the change cuts, as it always has.
   */
  private blendFromDrawn(): void {
    this.modeBlend =
      this.feel !== null && !this.swayHeld
        ? {
            position: this.camera.position.clone(),
            quaternion: this.camera.quaternion.clone(),
            t: 0,
          }
        : null;
  }

  /**
   * A change of camera mode (docs/free-camera.md §4, rule 4): the camera the
   * last mode drew blends into the one this mode just placed, rest to rest,
   * the eye held over the floor on every frame as the orbit's own is.
   */
  private blendModes(): void {
    const blend = this.modeBlend;
    if (blend === null) return;
    const s = glideShare(blend.t);
    BLEND_EYE.copy(this.camera.position);
    BLEND_TURN.copy(this.camera.quaternion);
    const eye = this.camera.position.lerpVectors(blend.position, BLEND_EYE, s);
    this.camera.quaternion.slerpQuaternions(blend.quaternion, BLEND_TURN, s);
    const floor = this.drawnYAt(eye.x, eye.z) + EYE_CLEARANCE_M * DEPTH_VISUAL_M_PER_M;
    if (eye.y < floor) eye.y = floor;
  }

  turnFlight(yaw: number, pitch: number, roll: number): void {
    if (!this.flight) return;
    rotateFlight(this.flightOrientation, yaw, pitch, roll);
    this.applyCamera();
  }

  flyLocal(right: number, up: number, forward: number): void {
    if (!this.flight) return;
    this.moveFlight(new Vector3(right, up, -forward).applyQuaternion(this.flightOrientation));
  }

  private moveFlight(delta: Vector3): void {
    if (!this.flight || this.terrain === null || this.terrainGrid === null) return;
    this.flightBlocked = !sweepFlight(this.flightEye, delta, this.terrain, this.terrainGrid);
    this.applyCamera();
  }

  flightReading(navigating = false): FlightReading {
    const q = this.camera.quaternion;
    const forward = new Vector3(0, 0, -1).applyQuaternion(q);
    const up = new Vector3(0, 1, 0).applyQuaternion(q);
    const right = new Vector3(1, 0, 0).applyQuaternion(q);
    return {
      flying: this.flight,
      navigating,
      depthM: Math.round(-this.camera.position.y / DEPTH_VISUAL_M_PER_M),
      bearingDeg:
        Math.hypot(forward.x, forward.z) < 1e-4
          ? null
          : ((Math.atan2(forward.x, -forward.z) * 180) / Math.PI + 360) % 360,
      upX: right.y,
      upY: -up.y,
      inverted: up.y < 0,
      blocked: this.flightBlocked,
    };
  }

  /** Final screen-right basis, including roll; bearings need no invented depth. */
  get audioRight(): { x: number; y: number; z: number } {
    return new Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
  }

  screenDirection(bearing: number): { x: number; y: number } {
    const direction = new Vector3(Math.cos(bearing), 0, Math.sin(bearing)).applyQuaternion(
      this.camera.quaternion.clone().invert()
    );
    return { x: direction.x, y: -direction.y };
  }

  get eyePosition(): { x: number; y: number; depthM: number } {
    return {
      x: this.camera.position.x,
      y: this.camera.position.z,
      depthM: -this.camera.position.y / DEPTH_VISUAL_M_PER_M,
    };
  }

  /** A finite forward plane pick. No horizon fallback or map-edge clamp. */
  pickPlane(clientX: number, clientY: number, depthM: number): { x: number; y: number } | null {
    if (!this.castPointer(clientX, clientY) || this.terrain === null) return null;
    const { origin, direction } = RAY_TMP.ray;
    if (Math.abs(direction.y) < 1e-8) return null;
    const t = (depthToWorldY(depthM) - origin.y) / direction.y;
    if (t <= this.camera.near || t > this.camera.far) return null;
    const x = origin.x + direction.x * t;
    const y = origin.z + direction.z * t;
    const { cols, rows, cellM } = this.terrain;
    return x >= 0 && y >= 0 && x < cols * cellM && y < rows * cellM ? { x, y } : null;
  }

  /**
   * The hand's tilt, held to its band. Under level only from a focus off the
   * seabed (docs/free-camera.md §4, "Looking up"): from one on it the eye would
   * be under the ground, and the clearance clamp slid it along the floor toward
   * the focus while the tilt ran on, into black rock on the opening frame.
   *
   * By where the focus is drawn, since the hand moves what is drawn. By where
   * it was going, `Home` pressed mid-turn put the next pixel of the turn at
   * level in one event (rule 5); `dragOrbit` sends the tilt there instead. For
   * the same reason a tilt still on its way up to level as the focus lands is
   * not put there by the hand: `drawnPitch` is as low as it may pull.
   */
  private setPitch(radians: number, drawnPitch = LEVEL_PITCH): void {
    const min =
      this.focusDepthM === null
        ? Math.min(LEVEL_PITCH, drawnPitch)
        : (PITCH_MIN_DEG * Math.PI) / 180;
    const max = (PITCH_MAX_DEG * Math.PI) / 180;
    this.pitch = Math.min(max, this.clearTilt(Math.max(min, radians)));
    this.applyCamera();
  }

  /**
   * The tilt the eye can take: the one asked for, or under level the lowest one
   * that leaves the eye its clearance over the ground at its full dolly. So
   * looking up stops where the eye comes down to the ground, and turning back
   * moves the picture at once. From level up the asked one stands and the eye is
   * raised over a ridge, as it always was (`applyCamera`).
   */
  private clearTilt(pitch: number): number {
    if (pitch >= LEVEL_PITCH || this.eyeClears(pitch)) return pitch;
    let [low, high] = [pitch, LEVEL_PITCH];
    for (let i = 0; i < 14; i++) {
      const middle = (low + high) / 2;
      if (this.eyeClears(middle)) high = middle;
      else low = middle;
    }
    return high;
  }

  /** Whether an eye at this tilt, on this turn and dolly, clears the ground under it. */
  private eyeClears(pitch: number): boolean {
    const reach = Math.cos(pitch) * this.distance;
    const x = this.target.x + Math.sin(this.yaw) * reach;
    const z = this.target.z + Math.cos(this.yaw) * reach;
    const y = this.focusY() + Math.sin(pitch) * this.distance;
    return y >= this.drawnYAt(x, z) + EYE_CLEARANCE_M * DEPTH_VISUAL_M_PER_M;
  }

  /**
   * Whether this view may hold no ground at all: flight, whose eye turns any
   * way, and the orbit pitched under `LEVEL_PITCH_DEG`. A click there has to
   * meet something (`refusesPick`).
   */
  get looksPastGround(): boolean {
    return this.flight || this.pitch < LEVEL_PITCH - 1e-9;
  }

  /**
   * What a zoom holds under the cursor: the ground there. A view past the ground
   * holds the water a click there would order, the focus plane from below among
   * it, or the focus where the cursor is over nothing.
   */
  private zoomAnchor(
    clientX: number,
    clientY: number,
    focus: { x: number; z: number }
  ): { x: number; y: number } {
    if (!this.looksPastGround) return this.resolveGround(clientX, clientY);
    return this.refusesPick(clientX, clientY)
      ? { x: focus.x, y: focus.z }
      : this.resolveWater(clientX, clientY);
  }

  /** Dolly about the cursor: the water under the pointer stays under it. */
  zoomAt(clientX: number, clientY: number, factor: number): void {
    if (this.flight) {
      this.flyLocal(0, 0, Math.log(factor) * FLIGHT_CAMERA.SPEED_M_S);
      return;
    }
    const diagonal = this.mapDiagonal();
    const feel = this.easing();
    if (feel !== null) {
      // A step (rule 3): the notch moves where the dolly is going, and the
      // drawn one eases after it. Notches add to the goal, so a fast scroll is
      // one zoom. Following, the wheel dollies toward the hull rather than
      // the cursor, which would pull the focus off it.
      const goal = feel.goal;
      feel.beforeStep(this.followIds === null ? ['distance', 'x', 'z'] : ['distance']);
      const next = Math.min(diagonal * 2.2, Math.max(250, goal.distance / factor));
      if (this.followIds === null) {
        const cursor = this.zoomAnchor(clientX, clientY, goal);
        const k = 1 - next / goal.distance;
        goal.x += (cursor.x - goal.x) * k;
        goal.z += (cursor.y - goal.z) * k;
        this.clampGoal();
      }
      goal.distance = next;
      return;
    }
    const next = Math.min(diagonal * 2.2, Math.max(250, this.distance / factor));
    const cursor = this.zoomAnchor(clientX, clientY, this.target);
    const k = 1 - next / this.distance;
    this.target.x += (cursor.x - this.target.x) * k;
    this.target.z += (cursor.y - this.target.z) * k;
    this.clampTarget();
    this.distance = next;
    // The tilt asked for, and not the one the ground has pushed it to, so it
    // comes back as the eye rises clear, as an eased notch's does.
    if (this.feel !== null) {
      this.feel.settle({ ...this.drawnPose(), pitch: this.feel.goal.pitch });
    }
    this.applyCamera();
  }

  /**
   * Centre the camera on a world point; optionally set the dolly too. Instant
   * always: it is the scope's scrub, a drag (rule 1), which stops a coast, takes
   * the place out of a glide and lets go of a followed hull.
   */
  focusWorld(xM: number, yM: number, distanceM?: number): void {
    if (this.flight) {
      this.moveFlight(new Vector3(xM - this.flightEye.x, 0, yM - this.flightEye.z));
      return;
    }
    this.takeHold();
    this.followIds = null;
    this.target.x = xM;
    this.target.z = yM;
    this.clampTarget();
    if (distanceM !== undefined) {
      this.distance = Math.min(this.mapDiagonal() * 2.2, Math.max(250, distanceM));
    }
    if (this.feel !== null) {
      const goal = this.feel.goal;
      goal.x = this.target.x;
      goal.z = this.target.z;
      goal.distance = this.distance;
      // Shallower ground raises where a raised focus is going too, as under a pan.
      this.clampGoal();
      this.takeParts(distanceM === undefined ? ['x', 'z'] : ['x', 'z', 'distance']);
    }
    this.applyCamera();
  }

  /**
   * Travel to a world point (rule 4): a press on the scope or a log entry. The
   * focus glides there, and under reduced motion it is `focusWorld`'s cut.
   */
  glideTo(xM: number, yM: number): void {
    const feel = this.easing();
    if (feel === null) {
      this.focusWorld(xM, yM);
      return;
    }
    this.followIds = null;
    // A press says where and not how deep, so the depth goes on to where it was
    // going, the seabed as well (rule 5). Taken from where a glide under way had
    // drawn it, a second press left a click plane hanging in the water.
    const { depthM, pitch } = feel.goal;
    // From the seabed it arrives level, though it was still on its way there. The turn, and
    // a tilt that needs no such help, go on to where they were going.
    const levels = depthM === null && pitch < LEVEL_PITCH;
    const seabed = this.drawnDepthAt(this.target.x, this.target.z);
    feel.jump(this.drawnPose(), seabed, [
      'x',
      'z',
      'depthM',
      ...(levels ? ['pitch' as const] : []),
    ]);
    feel.goal.x = xM;
    feel.goal.z = yM;
    feel.goal.depthM = depthM;
    if (levels) feel.goal.pitch = LEVEL_PITCH;
    this.clampGoal();
  }

  /**
   * Follow own hulls (docs/free-camera.md §4, "Focus and follow"): the focus
   * glides to their drawn centre and stays on it, at its depth, until a pan,
   * a focus step, Home or NAV lets go, or the last of them leaves the water,
   * lost or into a hold. Ids of no hull in the water are ignored, and with none
   * left nothing moves.
   */
  follow(ids: readonly number[]): void {
    if (this.flight) return;
    const held = ids.filter((id) => this.units.some((unit) => unit.id === id));
    if (held.length === 0) return;
    const at = this.followedFocus(held, performance.now());
    if (at === null) return;
    if (this.feel === null) {
      this.focusWorld(at.x, at.y);
      return;
    }
    // The picture follows and the plane does not, outside the study, whose
    // owner chose that a click there lands at the hull's depth (#1775).
    if (this.look !== 'free-water') this.handPlaneM = this.orderDepthM();
    this.followIds = held;
    const feel = this.feel;
    const glides = this.easing() !== null;
    if (glides) {
      const seabed = this.drawnDepthAt(this.target.x, this.target.z);
      feel.jump(this.drawnPose(), seabed, ['x', 'z', 'depthM']);
    }
    feel.goal.x = at.x;
    feel.goal.z = at.y;
    feel.goal.depthM = at.depth;
    this.clampGoal();
    if (glides) return;
    // Reduced motion: held from the frame it is chosen, with no glide to it.
    this.setDrawnPose({ ...this.drawnPose(), x: feel.goal.x, z: feel.goal.z, depthM: at.depth });
    this.clampTarget();
    feel.settle(this.drawnPose());
    this.applyCamera();
  }

  /** What the focus is following, by id: empty when it follows nothing. */
  get following(): readonly number[] {
    return this.followIds ?? [];
  }

  /**
   * Let a released pan carry on (rule 2), at the speed the drag was let go
   * at, screen pixels a second. Not under reduced motion.
   */
  coastPan(vxPx: number, vyPx: number): void {
    const feel = this.easing();
    if (feel === null) return;
    feel.panCoast.x = vxPx;
    feel.panCoast.y = vyPx;
  }

  /** Let a released orbit carry on (rule 2), as `coastPan` does a pan. */
  coastOrbit(vxPx: number, vyPx: number): void {
    const feel = this.easing();
    if (feel === null) return;
    feel.orbitCoast.x = vxPx;
    feel.orbitCoast.y = vyPx;
  }

  /**
   * The camera, for the pose recording #1775's evidence takes: the pose drawn
   * this frame, where it is going, and what is carrying it there. Null while
   * the feel is off.
   */
  get feelReading(): {
    goal: OrbitPose;
    gliding: boolean;
    coasting: boolean;
    following: readonly number[];
  } | null {
    const feel = this.feel;
    if (feel === null) return null;
    return {
      goal: { ...feel.goal },
      gliding: feel.gliding,
      coasting: feel.coasting,
      following: this.following,
    };
  }

  /** Frame the whole map — the opening shot, and the scope's double-tap out. */
  fitToMap(): void {
    if (this.flight) this.home();
    const terrain = this.terrain;
    if (terrain === null) return;
    const opening = openingFrame(terrain.cols * terrain.cellM, terrain.rows * terrain.cellM);
    this.target.set(opening.xM, 0, opening.yM);
    // Framing the map means framing the ground, so a focus the player had
    // lifted into the column comes back down. The angles are theirs and are
    // left alone — `home()` is the verb that takes those back.
    this.focusDepthM = null;
    this.nearSnowDepthM = null;
    this.handPlaneM = undefined;
    this.pitch = Math.max(LEVEL_PITCH, this.pitch);
    this.distance = opening.distanceM;
    this.frameInstantly();
  }

  /** Where the camera stands: its focus on the ground, dolly and angles. */
  get frame(): CameraFrame {
    return {
      xM: this.target.x,
      yM: this.target.z,
      distanceM: this.distance,
      yawDeg: (this.yaw * 180) / Math.PI,
      pitchDeg: (this.pitch * 180) / Math.PI,
    };
  }

  /**
   * Stand the camera on a frame, focus on the ground: the board's fixed frame
   * and each step of a travel (docs/world-map.md §7.6). The focus is held to
   * its rectangle as every verb's is; the dolly is the frame's own, since the
   * board stands farther back than a player may zoom.
   */
  setFrame(frame: CameraFrame): void {
    this.standFrame(frame, null);
  }

  private standFrame(frame: CameraFrame, focusDepthM: number | null): void {
    this.flight = false;
    this.modeBlend = null;
    this.target.x = frame.xM;
    this.target.z = frame.yM;
    this.focusDepthM = focusDepthM;
    this.nearSnowDepthM = focusDepthM;
    this.handPlaneM = undefined;
    this.clampTarget();
    this.distance = Math.max(250, frame.distanceM);
    this.yaw = (frame.yawDeg * Math.PI) / 180;
    const lowest = focusDepthM === null ? LEVEL_PITCH_DEG : PITCH_MIN_DEG;
    const pitch = Math.min(PITCH_MAX_DEG, Math.max(lowest, frame.pitchDeg));
    this.pitch = (pitch * Math.PI) / 180;
    this.frameInstantly();
  }

  /**
   * Stand the camera on a frame with its focus in the water column rather
   * than on the ground: the free-water study's opening (docs/free-water-slice.md
   * §9), whose focus sits at the hulls' depth. The same clamps as every verb's:
   * the focus to its rectangle and the column under it, the pitch to the band.
   */
  aimFrame(frame: CameraFrame, focusDepthM: number | null): void {
    this.standFrame(frame, focusDepthM);
  }

  /**
   * Switch the camera's feel on or off (docs/free-camera.md §4, "The camera's
   * feel"). The renderer turns it on for every match. A view with no hand on it,
   * the campaign board's and a travel's, keeps the instant camera.
   */
  setCameraFeel(on: boolean): void {
    if (on === (this.feel !== null)) return;
    this.feel = on ? new OrbitFeel(this.drawnPose()) : null;
    this.followIds = null;
    this.modeBlend = null;
  }

  /**
   * The feel while it is easing: outside flight and reduced motion
   * (docs/ui-ux.md §11), which keep every input and take the motion out. Null
   * means a verb acts at once.
   */
  private easing(): OrbitFeel | null {
    return this.feel !== null && !this.flight && !this.swayHeld ? this.feel : null;
  }

  /**
   * Rule 5's first half: the hand closes on the camera, so nothing it let go
   * of still carries. Each drag then takes what it moves (`takeParts`).
   */
  private takeHold(): void {
    this.feel?.stopCoasts();
  }

  /** Rule 5: the parts a drag moved, out of any glide, as they are drawn. */
  private takeParts(parts: readonly OrbitPart[]): void {
    this.feel?.take(this.drawnPose(), parts);
  }

  /** A verb that frames the camera outright: nothing eases toward it or away. */
  private frameInstantly(): void {
    this.followIds = null;
    this.feel?.settle(this.drawnPose());
    this.applyCamera();
  }

  private drawnPose(): OrbitPose {
    return {
      x: this.target.x,
      z: this.target.z,
      depthM: this.focusDepthM,
      yaw: this.yaw,
      pitch: this.pitch,
      distance: this.distance,
    };
  }

  private setDrawnPose(pose: OrbitPose): void {
    this.target.x = pose.x;
    this.target.z = pose.z;
    if (pose.depthM !== this.focusDepthM) this.nearSnowDepthM = pose.depthM;
    this.focusDepthM = pose.depthM;
    this.yaw = pose.yaw;
    this.pitch = pose.pitch;
    this.distance = pose.distance;
  }

  /** The goal held to the focus's own clamps: the focus rectangle and the column. */
  private clampGoal(): void {
    const goal = this.feel?.goal;
    if (goal === undefined) return;
    const rect = this.focusRect();
    if (rect !== null) {
      const held = clampToRect(rect, { x: goal.x, y: goal.z });
      goal.x = held.x;
      goal.z = held.y;
    }
    if (goal.depthM !== null) {
      goal.depthM = Math.min(this.drawnDepthAt(goal.x, goal.z), Math.max(0, goal.depthM));
    }
    const diagonal = this.mapDiagonal();
    goal.distance = Math.min(diagonal * 2.2, Math.max(250, goal.distance));
  }

  /** The drawn centre of the followed hulls now, with their mean depth, or null with none left. */
  private followedFocus(
    ids: readonly number[],
    nowMs: number
  ): { x: number; y: number; depth: number } | null {
    let x = 0;
    let y = 0;
    let depth = 0;
    let n = 0;
    for (const id of ids) {
      const unit = this.units.find((own) => own.id === id);
      if (unit === undefined) continue;
      const at = this.motion.at(unit, nowMs, FOLLOW_AT);
      this.drawnInWater(at.x, at.y, at.depth, at);
      x += at.x;
      y += at.y;
      depth += at.depth;
      n++;
    }
    return n === 0 ? null : { x: x / n, y: y / n, depth: depth / n };
  }

  /**
   * One frame of the eased camera (docs/free-camera.md §4, "The camera's
   * feel"): coasts carried, a followed hull read where it is drawn, and the
   * drawn rig moved toward its goal. Run at the top of this view's
   * frame, which `requestAnimationFrame` runs before the overlay's ticker
   * (both painters boot in that order, `GameCanvas`), so both draw one pose.
   */
  private stepCamera(nowMs: number): void {
    const dtS =
      this.feelSteppedAt < 0 ? 0 : Math.min(0.1, Math.max(0, (nowMs - this.feelSteppedAt) / 1000));
    this.feelSteppedAt = nowMs;
    const blend = this.modeBlend;
    if (blend !== null) {
      blend.t = this.swayHeld ? 1 : blend.t + dtS / CAMERA_FEEL.GLIDE_S;
      if (blend.t >= 1) this.modeBlend = null;
    }
    const feel = this.feel;
    if (feel === null || this.flight) return;
    // Reduced motion takes the motion out (docs/ui-ux.md §11): whatever was
    // under way arrives this frame, and nothing coasts.
    const instant = this.swayHeld;
    if (instant) feel.stopCoasts();
    if (feel.coasting && dtS > 0) {
      const coast = feel.takeCoast(dtS);
      if (coast.pan.x !== 0 || coast.pan.y !== 0) this.dragPan(coast.pan.x, coast.pan.y);
      if (coast.orbit.x !== 0 || coast.orbit.y !== 0) {
        // A coast that tilts into an end of the band stops tilting there.
        if (this.dragOrbit(coast.orbit.x, coast.orbit.y)) feel.orbitCoast.y = 0;
      }
    }
    if (this.followIds !== null) {
      const at = this.followedFocus(this.followIds, nowMs);
      if (at === null) this.followIds = null;
      else {
        feel.goal.x = at.x;
        feel.goal.z = at.y;
        feel.goal.depthM = at.depth;
        this.clampGoal();
      }
    }
    const drawn = this.drawnPose();
    feel.step(
      drawn,
      instant ? Number.POSITIVE_INFINITY : dtS,
      (x, z) => this.drawnDepthAt(x, z),
      this.followIds !== null
    );
    this.setDrawnPose(drawn);
    this.clampTarget();
    this.applyCamera();
  }

  /**
   * The view's footprint on the ground, for the sonar scope's camera box and
   * the overlay painter's culling bounds: the four screen corners dropped
   * onto the target's ground plane. A trapezoid, not a rect — that is what a
   * tilted camera honestly sees. Analytic on purpose: this runs every frame,
   * and four terrain-mesh raycasts per frame would spend real budget buying
   * ridge-accurate corners a 170 px scope box cannot show. Pointer intents
   * keep the precise `resolveGround`. Corners past the map's edge stay where
   * they are: clamped one by one they slid along the rim and the scope drew
   * the box as a slash (#1558), so each caller bounds them to the map itself.
   */
  groundQuad(): Array<{ x: number; y: number }> {
    const terrain = this.terrain;
    if (terrain === null || this.renderer === null) return [];
    const groundY = this.drawnYAt(this.target.x, this.target.z);
    if (this.flight) {
      const frustum = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
      );
      let polygon = [
        new Vector3(0, groundY, 0),
        new Vector3(terrain.cols * terrain.cellM, groundY, 0),
        new Vector3(terrain.cols * terrain.cellM, groundY, terrain.rows * terrain.cellM),
        new Vector3(0, groundY, terrain.rows * terrain.cellM),
      ];
      for (const plane of frustum.planes) {
        const clipped: Vector3[] = [];
        for (let i = 0; i < polygon.length; i++) {
          const a = polygon[i]!;
          const b = polygon[(i + 1) % polygon.length]!;
          const da = plane.distanceToPoint(a);
          const db = plane.distanceToPoint(b);
          if (da >= 0) clipped.push(a);
          if (da >= 0 !== db >= 0) clipped.push(a.clone().lerp(b, da / (da - db)));
        }
        polygon = clipped;
      }
      return polygon.map((point) => ({ x: point.x, y: point.z }));
    }
    // The same four objects every frame, rewritten in place (#432): each
    // caller reads them and keeps nothing. A perspective camera's ray from a
    // screen corner is the unprojected corner minus the eye, which needs no
    // Raycaster to say.
    const out = this.quadScratch;
    const origin = this.camera.position;
    for (let i = 0; i < 4; i++) {
      const [nx, ny] = QUAD_CORNERS[i]!;
      const direction = DIR_TMP.set(nx, ny, 0.5).unproject(this.camera).sub(origin).normalize();
      const scale = groundPlaneT(origin.y, direction.y, groundY);
      const corner = out[i]!;
      corner.x = origin.x + direction.x * scale;
      corner.y = origin.z + direction.z * scale;
    }
    return out;
  }

  // ----------------------------------------------------------------- scene

  /**
   * Take the session's ground mesh and what stands on it out of the scene:
   * the mesh and its textures, the embers, the dressing and the roofs in it.
   * A rebuild puts them back; `clearTerrain` does not.
   */
  private disposeGround(): void {
    // A fall under way ends with the ground it is on, and its ruin stands on the next.
    this.settleGround();
    if (this.terrainMesh !== null) {
      this.scene.remove(this.terrainMesh);
      this.terrainMesh.geometry.dispose();
      // The skin, whichever material the mesh wears: under High it wears the
      // lit one, and its ink is a mesh of its own on the same geometry.
      this.groundSkin?.map?.dispose();
      this.groundSkin?.dispose();
      this.groundSkin = null;
      if (this.inkOverlay !== null) {
        this.scene.remove(this.inkOverlay);
        (this.inkOverlay.material as MeshBasicMaterial).dispose();
        this.inkOverlay = null;
        this.inkColumn = null;
      }
      this.disposeOuterGround();
      this.litMaterial?.dispose();
      this.litMaterial = null;
      this.litSurface?.albedo.dispose();
      this.litSurface?.relief.dispose();
      this.litSurface = null;
      this.waterHue?.dispose();
      this.waterHue = null;
      this.high.setWater(null);
      this.pools?.dispose();
      this.pools = null;
      this.sources?.texture.dispose();
      this.sources = null;
      this.litPools.value = NO_POOLS;
      this.searchGround?.dispose();
      this.searchGround = null;
      this.terrainMesh = null;
      this.surveyCells?.dispose();
      this.detailTexture?.dispose();
      this.basaltTexture?.dispose();
      this.terrainGrid = null;
      this.groundShadows?.setGround(null);
      this.seabedCanvas = null;
      this.seabedTexture = null;
      this.surveyClasses = null;
      this.surveyCells = null;
      this.detailCells = null;
      this.detailTexture = null;
      this.detailUniforms = null;
      this.basaltCells = null;
      this.basaltTexture = null;
    }
    this.dropEmbers()?.dispose();
    for (const material of this.dropRoofs()) material.dispose();
    this.terrainDressing.clear();
  }

  /** Take the ember cloud out of the scene, and hand back its material.
   * Every dressing rebuild stands a new one, and the fields and the map each
   * rebuild after the ground in every match: a cloud left in the scene adds on
   * top of the live one, frozen at its last bucket, in the palette it was last
   * written in (#1906).
   *
   * The next cloud on the same ground wears the material again, as the roofs
   * do theirs. Disposed with nothing else in its program, it takes that along,
   * and the new one links in the frame it is first drawn: the frame a ground
   * delta arrives in (#2440). */
  private dropEmbers(): PointsMaterial | null {
    const { embers } = this;
    if (embers === null) return null;
    this.scene.remove(embers);
    embers.geometry.dispose();
    this.embers = null;
    return embers.material as PointsMaterial;
  }

  /** Let go of the roofs, and hand back their materials in the roofs' order (`dropEmbers`). */
  private dropRoofs(): MeshBasicMaterial[] {
    const worn = this.roofs.map(({ mesh, material }) => {
      mesh.geometry.dispose();
      return material;
    });
    this.roofs = [];
    return worn;
  }

  private rebuildTerrain(skins: SessionSkins | null = null): void {
    if (this.renderer === null || this.terrain === null) return;
    const terrain = this.terrain;
    this.disposeGround();
    this.groundMapId = this.mapId;

    // The grid gives the ground its shape; the seabed bake gives it its skin.
    // One texture, one geometry, one draw call — the lighting is already in
    // the bake, so the material is deliberately unlit.
    //
    // Three rungs in one mesh (docs/map-visuals.md §5): the bake's rock faces
    // and cliff shadows are rung 2, its biome fills, relief and mottle rung
    // 3, and the survey ink its shader draws rung 4. The veil below is a
    // drain on this ground, not a mark on it.
    const grid = buildHeightGrid(
      terrain,
      this.groundSeed,
      this.groundRockTopM,
      this.erodedGround,
      this.benchedCoral,
      this.wornMap
    );
    const positions = new Float32Array(grid.vertsX * grid.vertsZ * 3);
    const uvs = new Float32Array(grid.vertsX * grid.vertsZ * 2);
    for (let iz = 0; iz < grid.vertsZ; iz++) {
      for (let ix = 0; ix < grid.vertsX; ix++) {
        const i = iz * grid.vertsX + ix;
        positions[i * 3] = ix * grid.stepM;
        positions[i * 3 + 1] = grid.y[i]!;
        positions[i * 3 + 2] = iz * grid.stepM;
        uvs[i * 2] = (ix * grid.stepM) / grid.widthM;
        uvs[i * 2 + 1] = (iz * grid.stepM) / grid.heightM;
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
    // The acoustic veil rides the ground as a vertex attribute, so it costs
    // the frame no draw call and no triangle (gate 6): the terrain is already
    // one unlit mesh with a baked map. In display terms, multiplied after the
    // output transform (veilShading.ts, #1536). White until a field exists —
    // a chart with nothing shading it is a chart, not a black tile.
    const shades = new Float32Array(grid.vertsX * grid.vertsZ * 3).fill(1);
    geometry.setAttribute(VEIL_SHADE_ATTRIBUTE, new BufferAttribute(shades, 3));
    // The free-water study's coastlines, on its rounded ground's own edges
    // (docs/map-visuals.md §4, the study's clause), shared with the grid
    // rather than copied, so a ground delta that patches the grid has
    // patched the attributes too: the rock coast's field, and the six
    // biomes' three to an attribute.
    if (grid.coast !== undefined && grid.biomes !== undefined) {
      geometry.setAttribute('surveyCoast', new BufferAttribute(grid.coast, 1));
      const biomes = new InterleavedBuffer(grid.biomes, BIOME_FIELDS);
      geometry.setAttribute('surveyBiomeA', new InterleavedBufferAttribute(biomes, 3, 0));
      geometry.setAttribute('surveyBiomeB', new InterleavedBufferAttribute(biomes, 3, 3));
    }
    geometry.setIndex(new BufferAttribute(gridIndices(grid), 1));

    // Seated stones scour the bake (seabed.ts `stoneScourGain`) only where
    // the layer seats them: a hollow with no stone in it would be a lie.
    this.stones = this.seabedDetail
      ? stoneSeats(terrain, duneSource(this.mapId, terrain), this.drawnFloor(terrain))
      : [];
    // Under High the bake below also writes the lit ground's pixels
    // (`bakeOptions`), so they are allocated before it. A board launch's are
    // baked already, and its skin with them (`prepareGround`).
    if (this.high.on) {
      this.litSurface =
        skins?.lit ??
        litGroundSurface(terrain, Math.min(4, this.renderer.capabilities.getMaxAnisotropy()));
    }
    let canvas = skins?.canvas;
    if (canvas === undefined) {
      this.skinsBaked++;
      canvas = bakeSeabed(
        terrain,
        this.groundSeed,
        this.seabedRange,
        this.stones,
        this.bakeOptions()
      );
    }
    const texture = new CanvasTexture(canvas);
    // The bake's row 0 is the map's north edge, and so is the grid's iz 0;
    // an unflipped texture keeps the two aligned without inverting the v axis.
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
    // The survey: coastlines drawn in this material's own fragment shader,
    // so the ground's silhouette costs no draw call.
    const classes = surveyCellClasses(terrain);
    const cells = surveyCellTexture(terrain, classes);
    this.surveyClasses = classes;
    this.surveyCells = cells;
    const drawnSurvey = grid.coast !== undefined;
    installSurveyInk(material, terrain, cells, drawnSurvey);
    // Between the two: the veil drains the finished ground, surface and
    // detail and all, and the ink goes over it (veilShading.ts).
    installDisplayVeil(material);
    // The arch study's distance grade (§11): the prologue's ground beyond the
    // focus fades further into its water, after the fog it extends.
    if (this.look === 'sorrowgate' && ARCH_STUDY_ON) installDistanceGrade(material);
    if (this.look === 'sorrowgate') installGroundSurface(material);
    else if (this.seabedDetail) {
      // After the ink, whose world position it reads and whose hook it chains.
      this.detailCells = groundDetailCells(terrain);
      this.detailTexture = groundDetailTexture(terrain, this.detailCells);
      this.detailUniforms = installGroundDetail(
        material,
        terrain,
        this.detailTexture,
        duneSource(this.mapId, terrain)
      );
    }
    this.groundSkin = material;
    if (this.litSurface !== null) {
      // High: the mesh wears the lit ground and joins the world pass, and the
      // survey is drawn over it by the tactical pass, as a layer of its own.
      // The lit chain is the skin's, in the skin's order, with the light last.
      const lit = new MeshBasicMaterial({ map: this.litSurface.albedo, toneMapped: false });
      installSurveyInk(lit, terrain, cells, drawnSurvey, 'carrier');
      installDisplayVeil(lit);
      if (this.look === 'sorrowgate') installGroundSurface(lit);
      // The lit ground carries the silt detail on the free-water study's
      // ground too, where Low's skin draws none (`litDetail`).
      if (this.detailTexture === null && this.litDetail) {
        this.detailCells = groundDetailCells(terrain, this.paved);
        this.detailTexture = groundDetailTexture(terrain, this.detailCells);
      }
      if (this.detailTexture !== null) {
        // As relief the Lid's glow lights, not as Low's painted hillshade.
        this.basaltCells = groundBasaltCells(terrain);
        this.basaltTexture = groundBasaltTexture(terrain, this.basaltCells);
        this.detailUniforms = installGroundDetail(
          lit,
          terrain,
          this.detailTexture,
          duneSource(this.mapId, terrain),
          this.basaltTexture
        );
      }
      installLitGround(lit, this.litSurface.relief, this.litPools, this.wornMap);
      this.shadeLid(grid);
      this.litMaterial = lit;
      // The water over this ground wears its biomes' hues (waterMedium.ts).
      this.waterHue = waterHueTexture(terrain);
      this.high.setWater(this.waterHue, terrain.cols * terrain.cellM, terrain.rows * terrain.cellM);
      this.terrainMesh = new Mesh(geometry, lit);
      this.terrainMesh.layers.set(WORLD_LAYER);
      const ink = new MeshBasicMaterial({
        toneMapped: false,
        transparent: true,
        depthWrite: false,
        // The composite lays the world's depth a pixel at a time, and this
        // mesh rasterises a sample at a time: without the offset the ink
        // fights the ground it lies on.
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      this.inkColumn = installSurveyInk(ink, terrain, cells, drawnSurvey, 'overlay').uSurveyColumn;
      this.inkColumn.value = this.waterColumn;
      this.inkOverlay = new Mesh(geometry, ink);
      // Before every other blended draw of the tactical pass: at Low the ink
      // is part of the opaque ground, under all of them.
      this.inkOverlay.renderOrder = -2;
      this.scene.add(this.inkOverlay);
    } else {
      this.terrainMesh = new Mesh(geometry, material);
    }
    this.scene.add(this.terrainMesh);
    this.buildOuterGround(grid, cells);
    if (this.apron !== null && this.apron.mesh === null) this.buildApron(grid, skins?.ring);
    this.cutOverview();
    this.terrainGrid = grid;
    this.groundShadows?.setGround(grid);
    this.seabedCanvas = canvas;
    this.seabedTexture = texture;

    // The fog is the water (water.ts). Exponential rather than linear, and
    // its density follows the dolly rather than the map: the colour is what
    // the depth ramp says and the reach is what the frame needs, which is the
    // split "Reading the Water" argues for. `colour` is unused by the patched
    // chunk — the ramp supersedes it — but a scene whose fog reports a colour
    // nothing draws would be a trap for the next reader, so it is the
    // deepest water rather than an arbitrary one.
    const deepest = waterColorAt(DEPTH.MAX_M);
    const fog = new FogExp2(
      0x000000,
      fogDensityFor(this.distance, this.waterDensity, this.waterStudy)
    );
    fog.color.setRGB(deepest.r, deepest.g, deepest.b);
    this.scene.fog = fog;

    this.rebuildDressing();
    this.sceneGrew = true;
    this.syncEntities();
  }

  /**
   * Link the programs the scene's materials need on the driver's threads
   * rather than in the next draw (#1495), and hold the canvas pass until they
   * have: a session's ground and everything standing on it, and each handle
   * and hull model as it lands. A draw that met a program still linking
   * waited on it on this thread, which held the whole page, HUD included —
   * 800 ms at a board launch's first join on the GTX 1070. Held, the canvas
   * keeps the frame it last presented, at the join the frame §7.6 holds
   * anyway, while the page answers. Only where the driver links in parallel
   * (KHR_parallel_shader_compile); without it a program is ready the moment
   * it is made, and there is nothing to wait for. A later call takes over the
   * hold, since `compile` hands back every material in the scene.
   *
   * Mid-match too, the owner's call on #1495: the first hull or structure of
   * a kind not yet drawn holds the canvas the same way, and under High a roof
   * turning to glass or back, which changes its program (`openRoofs`, #1829).
   * The HUD keeps drawing through the camera meanwhile, so its symbols slide
   * over a still world during a pan, and a resize leaves the canvas cleared
   * until the hold ends; before, the whole page hitched instead.
   *
   * Not `compileAsync`: its poll reads the program of every material it
   * compiled, and a material disposed meanwhile has none, so the poll throws
   * in a timer and its promise never settles: four times in one GPU drive.
   * `linkingPrograms` polls on the frame instead, and counts a disposed
   * material as done.
   */
  private precompile(): void {
    const renderer = this.renderer;
    if (renderer === null || !renderer.extensions.has('KHR_parallel_shader_compile')) return;
    const materials = renderer.compile(this.scene, this.camera);
    // A program is keyed by where it draws, and under High the world layer
    // draws into a target: those programs link on the driver's threads too.
    if (this.high.on) {
      const worlds = [this.scene];
      // Lamps burn on a landmark that still stands, and may fall. Its dust is a
      // scene of its own, and links here rather than in the frame of the fall,
      // or of a switch to High while it is aloft.
      const { dust } = this.environment;
      if (this.landmarkLamps.length > 0 || dust.puffs > 0) worlds.push(dust.scene);
      // Nor may the first blast of a match link its silt in its own frame.
      worlds.push(this.blasts.matter.scene);
      for (const world of worlds) {
        for (const material of this.high.compile(renderer, world, this.camera)) {
          materials.add(material);
        }
      }
      this.high.compileBlasts(renderer);
    }
    this.linking = { materials, until: performance.now() + PROGRAM_HOLD_MAX_MS };
  }

  /** Whether a program `precompile` started is still linking, inside the cap. */
  private linkingPrograms(now: number): boolean {
    const job = this.linking;
    const renderer = this.renderer;
    if (job === null || renderer === null) return false;
    if (now < job.until) {
      for (const material of job.materials) {
        const { currentProgram: program } = renderer.properties.get(material) as {
          currentProgram?: { isReady(): boolean };
        };
        if (program === undefined || program.isReady()) job.materials.delete(material);
      }
      if (job.materials.size > 0) return true;
    }
    this.linking = null;
    return false;
  }

  /**
   * Everything that stands on the ground and reads its heights: the chart
   * register, the embers, the props. Cheap next to the mesh and the bake —
   * a few hundred instance matrices and a handful of lines — and every one
   * of them is placed by rules that look at the cells around a change
   * (environment.ts, the locality guard), so a delta rebuilds them whole and
   * they land exactly where a full rebuild would have put them.
   */
  private rebuildDressing(moved?: CellRect): void {
    const terrain = this.terrain;
    const grid = this.terrainGrid;
    if (terrain === null || grid === null) return;
    this.terrainDressing.clear();
    this.buildTerrainDressing(terrain, grid);
    this.buildEmbers(terrain);
    // Props stand on the drawn ground — the same heights the mesh has, crag
    // included. Normal play rebuilds only here; the opt-in study also selects
    // its budgeted instances when the camera changes. Rung 3, ground.
    const groundY = (xM: number, yM: number) => this.groundYAt(xM, yM);
    this.environment.setDrawnFloor(this.drawnFloor(terrain));
    if (this.dreamCover !== null) {
      this.dreamCover.setTerrain(terrain, groundY);
      this.environment.rebuild(terrain, groundY, this.dreamCover.update(this.camera) ?? []);
    } else {
      this.environment.rebuild(terrain, groundY);
    }
    this.standWorldLights(terrain, moved);
    this.life.setGround(groundY);
  }

  /**
   * The world's own light at High (worldLights.ts): the vent embers, the
   * civic lamps and the props that carry a licensed family, as the pools the
   * lit ground takes and the volumes the water shows. Stood with the dressing
   * from the same public ground, so it answers nothing a match does
   * (docs/art-direction.md, "Two layers, two laws", limit 4).
   */
  private standWorldLights(terrain: TerrainPayload, moved?: CellRect): void {
    const was = this.worldLights;
    this.worldLightPalette = ACTIVE_PALETTE.name;
    this.sources?.texture.dispose();
    this.sources = null;
    this.worldLights = [];
    this.lightSites = [];
    if (!this.high.on) {
      this.dropPools();
      this.searchGround?.dispose();
      this.searchGround = null;
      this.high.setLights(new Float32Array(0));
      return;
    }
    const groundY = (xM: number, yM: number) => this.groundYAt(xM, yM);
    // Whether or not the map stands a source: a searchlight is a hull's. A
    // delta moves the cells round it and no others, and the rest are the dearest
    // thing here to read (#2440).
    const { searchGround, pools } = this;
    if (moved !== undefined && searchGround !== null) {
      patchGroundHeights(searchGround.image.data as Uint16Array, terrain, moved, groundY);
      searchGround.needsUpdate = true;
    } else {
      searchGround?.dispose();
      this.searchGround = groundHeightTexture(terrain, groundY);
    }
    const heights = this.searchGround!.image.data as Uint16Array;
    this.lightSites = [
      ...ventEmbers(terrain, this.groundSeed).map((ember) => ({
        family: 'vent' as const,
        xM: ember.xM,
        yM: ember.yM,
        scale: HIGH_GRAPHICS.WORLD_LIGHT.EMBER_SHARE,
      })),
      ...civicLamps(terrain, this.groundSeed).map((lamp) => ({
        family: 'civic' as const,
        xM: lamp.xM,
        yM: lamp.yM,
      })),
      ...this.environment.worldLightSites(terrain),
    ];
    this.landmarkLamps = this.environment.lampPositions();
    const lights = [...this.siteLights(), ...lampLights(this.landmarkLamps)];
    this.worldLights = lights;
    this.standVolumes();
    if (moved !== undefined && pools !== null) {
      const image = pools.image as PoolImage;
      relightPools(image, terrain.cellM, was, lights);
      layPoolHeights(image.data, heights);
      pools.needsUpdate = true;
      const [had, has] = [this.pastEdge(was), this.pastEdge(lights)];
      const beyond = this.apronPools.value;
      if (beyond === NO_POOLS) this.layPastEdge(has);
      else {
        relightPools(beyond.image as PoolImage, terrain.cellM, had, has);
        beyond.needsUpdate = true;
      }
    } else {
      this.dropPools();
      if (lights.length === 0) return;
      this.pools = poolTexture(terrain, lights, heights);
      this.litPools.value = this.pools;
      this.layPastEdge(this.pastEdge(lights));
    }
    // As a hull beside one takes them (hullLight.ts), what was left on the old floor too.
    this.sources = sourceCells(terrain, [...lights, ...(this.left?.lights ?? [])]);
  }

  private layPastEdge(lights: readonly WorldLight[]): void {
    if (lights.length > 0) this.apronPools.value = poolTexture(this.apron!.terrain, lights);
  }

  private dropPools(): void {
    this.pools?.dispose();
    this.pools = null;
    this.litPools.value = NO_POOLS;
    if (this.apronPools.value !== NO_POOLS) this.apronPools.value.dispose();
    this.apronPools.value = NO_POOLS;
  }

  /** The light of every source but a landmark's lamps, from where it stands on the ground. */
  private siteLights(): WorldLight[] {
    const groundY = (xM: number, yM: number) => this.groundYAt(xM, yM);
    return [...worldLightsOf(this.lightSites, groundY), ...reefLights(this.lightSites, groundY)];
  }

  /** The lights whose pools reach past the map's edge, in the padded ground's own metres. */
  private pastEdge(lights: readonly WorldLight[]): WorldLight[] {
    if (this.apron === null) return [];
    const { cols, rows, cellM } = this.terrain!;
    const { west, north } = this.apron.pads;
    return lightsPastEdge(
      lights,
      { widthM: cols * cellM, heightM: rows * cellM },
      { xM: west * cellM, zM: north * cellM }
    );
  }

  /**
   * The light every source scatters in the water, less the glow of each kelp
   * bed that lies open: its tips are on the ground, where its pool stays.
   */
  private standVolumes(): void {
    if (!this.high.on) return;
    const standing = this.lightSites.filter(
      ({ bed }) => bed === undefined || !this.environment.bedOpen(bed)
    );
    const groundY = (xM: number, yM: number) => this.groundYAt(xM, yM);
    // Each light left on the old floor, as far gone out as the rock has come over it.
    const left = (this.left?.lights ?? []).map((light): WorldLight => {
      const still = this.rising?.toCome(light.x, light.z) ?? 1;
      return { ...light, r: light.r * still, g: light.g * still, b: light.b * still };
    });
    this.high.setLights(
      volumeInstances(
        [...worldLightsOf(standing, groundY), ...left],
        reefGlows(standing, groundY),
        lampLights(this.landmarkLamps)
      )
    );
  }

  /**
   * The drawn ground a landmark may be about to fall on, kept before a delta
   * writes over it: the heights, and the rows of each paint the rebakes will
   * touch, of the map and of the ring round a placed one. With it goes what
   * stands and shines on the cells the delta changes, which stays till the rock
   * is over it. Null wherever no landmark stands that could fall, which is every
   * map but one.
   *
   * A change that comes while rock is still going up joins the one it is of,
   * from the same old ground. The new one is put back first, since the rebakes
   * write into the pixels they find.
   */
  private groundBefore(cells: ReadonlySet<number>, touched: CellRect): GroundBefore | null {
    const { litSurface, terrainMesh, terrainGrid: grid, rising, apron } = this;
    if (litSurface === null || terrainMesh === null || grid === null) return null;
    if (rising === null && !this.environment.mayFall) return null;
    if (rising === null) this.leave(cells);
    rising?.draw(Infinity);
    const paint = (texture: DataTexture | null, perCell: number, north = 0): PaintBefore[] => {
      if (texture === null) return [];
      const [first, end] = [touched.row0 + north - 1, touched.row1 + north + 2];
      const now = paintBefore(texture, first * perCell, end * perCell);
      const kept = rising?.before.paints.find((of) => of.texture === texture);
      if (kept === undefined) return [now];
      const firstRow = Math.min(now.firstRow, kept.firstRow);
      return [{ ...kept, firstRow, endRow: Math.max(now.endRow, kept.endRow) }];
    };
    // The pools of light as they lie once the landmark's lamps are out, which is at once.
    const unlit = (
      pools: DataTexture | null,
      reaching: (lights: readonly WorldLight[]) => readonly WorldLight[],
      padded = 0
    ): PaintBefore[] => {
      const kept = paint(pools, POOL_PX_PER_CELL, padded);
      const [was, now] = [reaching(this.worldLights), reaching(this.siteLights())];
      for (const { pixels } of rising === null ? kept : []) {
        const { width, height } = pools!.image;
        const image = { data: pixels as Uint16Array, width, height };
        relightPools(image, this.terrain!.cellM, was, now);
      }
      return kept;
    };
    const ring = apron?.lit ?? null;
    const north = apron?.pads.north ?? 0;
    const past = this.apronPools.value;
    const beyond = past === NO_POOLS ? null : (past as DataTexture);
    return {
      cells: new Set([...(rising?.before.cells ?? []), ...cells]),
      grid: rising?.before.grid ?? structuredClone(grid),
      heightAt: rising?.before.heightAt ?? this.heightsNow(),
      meshes:
        rising?.before.meshes ??
        [terrainMesh, apron?.mesh ?? null].flatMap((mesh) =>
          mesh === null ? [] : [heightsBefore(mesh.geometry)]
        ),
      paints: [
        ...paint(litSurface.albedo, SEABED_PX_PER_CELL),
        ...paint(litSurface.relief, SEABED_PX_PER_CELL),
        ...paint(this.detailTexture, 1),
        ...paint(this.basaltTexture, 1),
        ...paint(ring?.surface.albedo ?? null, LIT_APRON_PX_PER_CELL, north),
        ...paint(ring?.surface.relief ?? null, LIT_APRON_PX_PER_CELL, north),
        ...paint(ring?.silt?.strengthTexture ?? null, 1, north),
        ...paint(ring?.silt?.basaltTexture ?? null, 1, north),
        // What a beam is cut by, and what a hull hangs over: the ground as drawn.
        ...paint(this.searchGround, GROUND_HEIGHT_PX_PER_CELL),
        ...unlit(this.pools, (lights) => lights),
        ...unlit(beyond, (lights) => this.pastEdge(lights), north),
      ],
    };
  }

  /** Keep what stands and shines on these cells, as it is, for as long as their old floor is drawn. */
  private leave(cells: ReadonlySet<number>): void {
    const terrain = this.terrain!;
    const { cols, cellM } = terrain;
    const on = (xM: number, zM: number): boolean =>
      cells.has(Math.floor(zM / cellM) * cols + Math.floor(xM / cellM));
    const standing = <T extends { xM: number; yM: number }>(sites: readonly T[]) =>
      sites
        .filter(({ xM, yM }) => on(xM, yM))
        .map((site) => ({ ...site, floorY: this.groundYAt(site.xM, site.yM) }));
    this.environment.leave(cells);
    this.left = {
      lights: this.siteLights().filter(({ x, z }) => on(x, z)),
      embers: standing(ventEmbers(terrain, this.groundSeed)),
      lamps: standing(civicLamps(terrain, this.groundSeed)),
    };
  }

  /** Draw a landmark's rock coming up out of the ground that was there before the delta. */
  private raiseRock(before: GroundBefore, late: readonly LateWrite[]): void {
    // A ray must find the old floor while it is still drawn (`resolveGround`).
    const { geometry } = this.terrainMesh!;
    const lowest = before.grid.y.reduce((low, y) => Math.min(low, y), Infinity);
    geometry.boundingBox!.min.y = Math.min(geometry.boundingBox!.min.y, lowest);
    geometry.boundingBox!.getBoundingSphere(geometry.boundingSphere!);
    const fromX = this.environment.fall?.xM ?? 0;
    const grid = this.terrainGrid!;
    this.rising = new RisingRock(before, grid.y, fromX, late);
    // A hull's shadow lies on the drawn ground, which is not the grid's until the rock is whole.
    this.groundShadows?.setGround({ ...grid, y: this.rising.drawnY });
    this.syncRock();
  }

  /** A line or a wall along the map's edge goes with the drawn ground there (`syncRock`). */
  private hangOnEdge(geometry: BufferGeometry): void {
    const positions = geometry.getAttribute('position') as BufferAttribute;
    const y = Float32Array.from({ length: positions.count }, (_, v) => positions.getY(v));
    this.edges.push({ positions, y });
  }

  /**
   * The rising rock on the fall's own clock, and what stands on it. Once that
   * has run out the ground is drawn as it is, and dressed again without what
   * was left on the old floor, which is under the rock by then.
   */
  private syncRock(): void {
    const rock = this.rising;
    if (rock === null) return;
    const fall = this.environment.fall;
    const moved = rock.draw(fall?.s ?? Infinity);
    if (moved) this.groundShadows?.patched();
    for (const { positions, y } of this.edges) {
      for (let v = 0; v < y.length; v++) {
        positions.setY(v, y[v]! - rock.lagAt(positions.getX(v), positions.getZ(v)));
      }
      positions.needsUpdate = true;
    }
    if (fall !== null) {
      this.environment.sink(rock);
      if (moved) {
        this.standVolumes();
        for (const light of this.left?.lights ?? []) {
          if (this.sources !== null) dimSource(this.sources, light, rock.toCome(light.x, light.z));
        }
      }
      return;
    }
    this.settleGround();
    this.rebuildDressing(NO_CELLS);
    this.syncEntities();
  }

  /** The ground is drawn as it is from here on, and nothing is left on what it was. */
  private settleGround(): void {
    if (this.rising !== null) this.groundShadows?.setGround(this.terrainGrid);
    this.rising = null;
    this.left = null;
    this.environment.cutFall();
    this.environment.leave(null);
  }

  /**
   * The ground delta path (#434): move the vertices within a cell of the
   * change, re-shade those cells and their ring on the existing canvas, and
   * leave the other sixteen thousand vertices and million pixels alone.
   *
   * The free-water study is outside that bargain, and was before #1891: its
   * rounding reads cells several away, so `patchHeightGrid` re-reads its
   * whole grid. At High its delta now also reads the wall shade over the
   * whole grid again (`shadeLid`) and stands the ground past the edge again
   * (`buildOuterGround`), inside the frame the delta arrives in. Its fixture
   * authors no delta, which is why neither is made local to the change. The
   * shipped maps drawn eroded (seabed.ts `ERODED_MAPS`) would pay the whole
   * grid's re-read alone, and see no delta: a mission alone writes ground.
   */
  private patchTerrain(touched: CellRect, waits: boolean): LateWrite[] {
    const terrain = this.terrain;
    const mesh = this.terrainMesh;
    const grid = this.terrainGrid;
    const canvas = this.seabedCanvas;
    const texture = this.seabedTexture;
    if (terrain === null || mesh === null || grid === null || canvas === null || texture === null) {
      this.rebuildTerrain();
      return [];
    }
    const span = patchHeightGrid(
      grid,
      terrain,
      this.groundSeed,
      this.groundRockTopM,
      touched,
      this.erodedGround,
      this.benchedCoral
    );
    const positions = mesh.geometry.getAttribute('position') as BufferAttribute;
    for (let i = span.first; i <= span.last; i++) positions.setY(i, grid.y[i]!);
    positions.needsUpdate = true;
    if (grid.turned !== undefined) {
      const index = mesh.geometry.getIndex()!;
      index.copyArray(gridIndices(grid));
      index.needsUpdate = true;
    }
    this.groundShadows?.patched();
    // A delta can turn water to rock or change a biome, which moves a
    // coastline. The study's coast fields are the grid's own arrays, already
    // patched; they only need re-uploading.
    if (grid.coast !== undefined) {
      (mesh.geometry.getAttribute('surveyCoast') as BufferAttribute).needsUpdate = true;
      (mesh.geometry.getAttribute('surveyBiomeA') as InterleavedBufferAttribute).data.needsUpdate =
        true;
    }
    if (this.surveyClasses !== null && this.surveyCells !== null) {
      patchSurveyCellClasses(this.surveyClasses, terrain, touched);
      this.surveyCells.needsUpdate = true;
    }
    // The raycast `resolveGround` runs reads the mesh's bounds; a cut deeper
    // than the old floor would otherwise fall outside them.
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();

    if (this.detailCells !== null && this.detailTexture !== null) {
      patchGroundDetailCells(this.detailCells, terrain, touched, this.paved);
      this.detailTexture.needsUpdate = true;
      // Seats read their cell and its ring, which the rebake below covers.
      // The lit ground's detail alone seats none (`litDetail`).
      if (this.seabedDetail) {
        this.stones = stoneSeats(
          terrain,
          duneSource(this.mapId, terrain),
          this.drawnFloor(terrain)
        );
      }
    }
    if (this.basaltCells !== null && this.basaltTexture !== null) {
      patchGroundBasaltCells(this.basaltCells, terrain, touched);
      this.basaltTexture.needsUpdate = true;
    }
    // While a landmark comes down its new ground is not drawn yet, so its paint
    // and the heights a beam is cut by wait (`raiseRock`), a column of cells to
    // a call.
    const options = this.bakeOptions();
    const { groundSeed: seed, seabedRange: range, stones, litSurface, searchGround } = this;
    const cells = rebakeRect(terrain, touched, this.erodedGround);
    const late: LateWrite[] = [];
    if (waits && litSurface !== null && searchGround !== null) {
      const columns = columnsOf(cells, 1);
      const paint = columns.map((rect) => ([albedo, relief]: readonly Pixels[]) => {
        const lit = { ...litSurface.bake, albedo, relief } as LitBake;
        bakeSeabedRect(canvas, terrain, seed, range, rect, stones, { ...options, lit });
        texture.needsUpdate = true;
      });
      const groundY = (xM: number, yM: number) => this.groundYAt(xM, yM);
      const heights = columns.map(
        (rect) =>
          ([pixels]: readonly Pixels[]) =>
            patchGroundHeights(pixels as Uint16Array, terrain, rect, groundY)
      );
      late.push(
        { textures: [litSurface.albedo, litSurface.relief], calls: paint },
        { textures: [searchGround], calls: heights }
      );
    } else {
      rebakeSeabedCells(canvas, terrain, seed, range, touched, stones, options);
      texture.needsUpdate = true;
    }
    if (this.litSurface !== null) {
      // The rebake wrote the touched pixels' shade back to none.
      this.shadeLid(grid);
      // The ground past the edge is the edge's, read on: built again whole.
      this.buildOuterGround(grid, this.surveyCells);
      this.litSurface.albedo.needsUpdate = true;
      this.litSurface.relief.needsUpdate = true;
    }
    // A delta can change a cell's biome, and the water's hue is its biome's.
    if (this.waterHue !== null) repaintWaterHue(this.waterHue, terrain);

    this.rebuildDressing(late.length > 0 ? NO_CELLS : cells);
    // A ground delta can change a cell's biome, and the biome is the water's
    // propagation factor — so the field this shades from moved, not just the
    // heights it is written onto.
    this.refreshVeil();
    // What stands on a ground still to be drawn is where it was (`syncRock`).
    if (late.length === 0) this.syncEntities();
    return late;
  }

  /**
   * The chart register the ground itself carries: roofed passages as stone
   * with their routes drawn on it (public map data — everyone sees the
   * passage, nobody sees who is in it), the map border as a rim line, and a
   * skirt falling away from the edge, so the world ends in deep water rather
   * than in a void the fog never explains: a dark wall at Low, and at High
   * the open water behind it.
   */
  private buildTerrainDressing(terrain: TerrainPayload, grid: HeightGrid): void {
    this.edges = [];
    // The roofs (#1105): stone over each passage, risen clear of its ceiling,
    // a lintel over every mouth (passages.ts). Unlit like the ground they
    // stand in, and translucent-capable, because a roof over one of your own
    // hulls turns to glass (`openRoofs`). Rung 2, the stone.
    const worn = this.dropRoofs();
    const passages = roofedPassages(terrain);
    this.passages = passages;
    const linear = new Color();
    for (const passage of passages.list) {
      const shape = buildRoofGeometry(
        terrain,
        passage,
        grid,
        this.groundSeed,
        this.groundRockTopM,
        this.erodedGround
      );
      const base = new Float32Array(shape.colors.length);
      for (let i = 0; i < base.length; i += 3) {
        linear.setRGB(shape.colors[i]!, shape.colors[i + 1]!, shape.colors[i + 2]!, SRGBColorSpace);
        base[i] = linear.r;
        base[i + 1] = linear.g;
        base[i + 2] = linear.b;
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(shape.positions, 3));
      geometry.setAttribute('color', new BufferAttribute(base, 3));
      geometry.setAttribute(
        VEIL_SHADE_ATTRIBUTE,
        new BufferAttribute(new Float32Array(base.length).fill(1), 3)
      );
      geometry.setAttribute(ROOF_GRAIN_ATTRIBUTE, new BufferAttribute(shape.grain, 3));
      geometry.setIndex(new BufferAttribute(shape.indices, 1));
      const material = worn.shift() ?? this.roofMaterial();
      const mesh = new Mesh(geometry, material);
      // Under High the stone takes the rig's light, in the world pass.
      if (this.high.on) mesh.layers.set(WORLD_LAYER);
      this.terrainDressing.add(mesh);
      this.roofs.push({ mesh, material });
    }
    for (const spare of worn) spare.dispose();
    this.shadeRoofs();

    // Tunnel routes: one line per passage, mouth to mouth along it, drawn on
    // the ridge — the floor it used to sit on is under the roof now
    // (docs/art-direction.md, "Reading the Sea Floor"). Sampled at the
    // heightfield's step so it rides the crag rather than cutting through it.
    // Rung 5, map furniture (docs/map-visuals.md §5), at the ladder's alpha.
    const routePoints: number[] = [];
    for (const passage of passages.list) {
      const roofY = (xM: number, yM: number) =>
        depthToWorldY(
          roofSurfaceDepthM(
            terrain,
            passage,
            this.groundSeed,
            this.groundRockTopM,
            xM,
            yM,
            this.erodedGround
          )
        ) + 12;
      const route = passage.route;
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1]!;
        const b = route[i]!;
        const steps = Math.max(1, Math.ceil(Math.hypot(b.xM - a.xM, b.yM - a.yM) / grid.stepM));
        for (let k = 0; k < steps; k++) {
          const x0 = a.xM + ((b.xM - a.xM) * k) / steps;
          const y0 = a.yM + ((b.yM - a.yM) * k) / steps;
          const x1 = a.xM + ((b.xM - a.xM) * (k + 1)) / steps;
          const y1 = a.yM + ((b.yM - a.yM) * (k + 1)) / steps;
          routePoints.push(x0, roofY(x0, y0), y0, x1, roofY(x1, y1), y1);
        }
      }
    }
    if (routePoints.length > 0) {
      const routeGeometry = new BufferGeometry();
      routeGeometry.setAttribute('position', new BufferAttribute(new Float32Array(routePoints), 3));
      this.terrainDressing.add(
        new LineSegments(
          routeGeometry,
          new LineBasicMaterial({
            toneMapped: false,
            color: UI.accent,
            transparent: true,
            opacity: FURNITURE_OUTLINE_ALPHA.tunnelRoute,
          })
        )
      );
    }

    // The rim and the skirt share one perimeter walk: the mesh's own edge
    // vertices, so both follow the drawn floor rather than chords across it.
    const perimeter = edgeRing(grid);

    // The rim is rung 5 too, at the ladder's alpha. The skirt below it is
    // unnamed in §5 and placed on rung 1, the deep water the world ends in.
    if (!this.dreamStudy) {
      const rim = new BufferGeometry().setFromPoints(
        perimeter.map((p) => new Vector3(p.x, p.y + 4, p.z))
      );
      this.hangOnEdge(rim);
      this.terrainDressing.add(
        new LineLoop(
          rim,
          new LineBasicMaterial({
            toneMapped: false,
            color: UI.glassStroke,
            transparent: true,
            opacity: FURNITURE_OUTLINE_ALPHA.mapRim,
          })
        )
      );
    }

    // A placed mission has no wall: its exterior is ground that fades
    // (docs/world-map.md §7.4). The rim above stays, as chart ink.
    if (this.worldRegion !== null) return;
    // Where ground is drawn past the edge, the world ends at that ground's
    // own boundary, and the skirt hangs from there (outerGround.ts).
    const brink = this.outer?.rim ?? perimeter;
    const skirtBottom = depthToWorldY(DEPTH.MAX_M) - 250;
    const skirtPositions: number[] = [];
    const skirtIndices: number[] = [];
    for (let i = 0; i < brink.length; i++) {
      const p = brink[i]!;
      skirtPositions.push(p.x, p.y, p.z, p.x, skirtBottom, p.z);
      const j = (i + 1) % brink.length;
      skirtIndices.push(i * 2, j * 2, i * 2 + 1, j * 2, j * 2 + 1, i * 2 + 1);
    }
    const skirtGeometry = new BufferGeometry();
    skirtGeometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(skirtPositions), 3)
    );
    skirtGeometry.setIndex(skirtIndices);
    this.hangOnEdge(skirtGeometry);
    // Fogged, unlike before the water landed (#836): the skirt is the wall
    // the world ends at, and a wall that stays crisp while the seabed in
    // front of it dissolves is the hard edge this whole change exists to
    // remove. It falls away into the same water everything else does. The
    // wall the lit world ends at belongs to its pass, and is that water
    // itself (#2374).
    const lit = this.high.on;
    const skirt = new Mesh(
      skirtGeometry,
      lit
        ? openWaterSurface()
        : new MeshBasicMaterial({ color: 0x040a12, side: DoubleSide, toneMapped: false })
    );
    if (lit) skirt.layers.set(WORLD_LAYER);
    this.terrainDressing.add(skirt);
  }

  private roofMaterial(): MeshBasicMaterial {
    // Double-sided: the underside is seen from inside a mouth, and the
    // sides from either hand. Under High, opaque until it turns to glass:
    // the world pass writes what survived the swim into alpha only for an
    // opaque program (water.ts `installWaterFog`), and a blended stone there
    // took no water at all and drew flat black at range (#1829). Low blends
    // it always, as it did, so opening a roof never changes its program.
    const material = new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      side: DoubleSide,
      transparent: !this.high.on,
    });
    // Blended, it draws after the lamps it can hide, so it takes back their
    // marks, and the halo falls on the stone and not round them (#2321).
    coverLamps(material, !this.high.on);
    installDisplayVeil(material);
    // Sorrowgate's Low frames were accepted on a plain roof, so its look keeps one (#2373).
    if (this.look !== 'sorrowgate' || this.high.on) {
      installRoofStone(material, this.high.on ? 'relief' : 'paint');
    }
    if (this.high.on) installLitRoof(material, LIT_ALBEDO_GAIN);
    return material;
  }

  /** Vent embers as one Points cloud: per-ember flicker rides the colour
   * attribute under additive blending, so 400 embers stay one draw call.
   * The 5 Hz step and the SPEC ember hue are seabed.ts's, unchanged.
   *
   * World light, which stands outside the loudness ladder by design
   * (docs/map-visuals.md §5) and answers to its own five rules instead. The
   * civic lamps ride the same cloud after the embers (#1533): one more family
   * is a few more points, not another draw call, and it takes the veil and
   * the swim the same way. */
  private buildEmbers(terrain: TerrainPayload): void {
    const worn = this.dropEmbers();
    const embers: LeftBehind['embers'] = [
      ...ventEmbers(terrain, this.groundSeed),
      ...(this.left?.embers ?? []),
    ];
    const lamps: LeftBehind['lamps'] = [
      ...civicLamps(terrain, this.groundSeed),
      ...(this.left?.lamps ?? []),
    ];
    this.emberPhases = embers.map((e) => e.phase);
    const all = [...embers, ...lamps];
    this.emberPositions = all.map((e) => ({ xM: e.xM, yM: e.yM }));
    const count = this.emberPositions.length;
    if (count === 0) {
      worn?.dispose();
      return;
    }
    const emberPositions = new Float32Array(count * 3);
    const emberColors = new Float32Array(count * 3);
    all.forEach((at, i) => {
      emberPositions[i * 3] = at.xM;
      // A lamp stands lower than an ember's glow: "few, low"
      // (docs/habitats-art-brief.md, Sorrowgate).
      const floorY = at.floorY ?? this.groundYAt(at.xM, at.yM);
      emberPositions[i * 3 + 1] = floorY + (i < embers.length ? 6 : 3);
      emberPositions[i * 3 + 2] = at.yM;
    });
    const emberGeometry = new BufferGeometry();
    emberGeometry.setAttribute('position', new BufferAttribute(emberPositions, 3));
    emberGeometry.setAttribute('color', new BufferAttribute(emberColors, 3));
    emberGeometry.setAttribute(
      VEIL_SHADE_ATTRIBUTE,
      new BufferAttribute(new Float32Array(count * 3).fill(1), 3)
    );
    this.embers = new Points(emberGeometry, worn ?? this.emberMaterial());
    this.embers.name = 'vent_embers';
    this.embers.renderOrder = 1;
    this.scene.add(this.embers);
    this.emberBucket = -1;
  }

  private emberMaterial(): PointsMaterial {
    const material = new PointsMaterial({
      toneMapped: false,
      size: 55,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      // Out of the fog chunk on purpose: mixing an *additive* fragment
      // toward the water colour makes a distant vent brighter the murkier
      // the water gets. An emitter loses light to the swim and gains none,
      // so the 5 Hz flicker multiplies by `waterTransmittance` instead
      // (water.ts).
      fog: false,
      // A point without a map rasterises as a square; an ember is a glow.
      map: this.emberSpriteTexture(),
    });
    installDisplayVeil(material);
    return material;
  }

  /**
   * Rebuild the veil field from the fleet, then re-shade everything on the
   * ground with it.
   *
   * Everything the player *earned* is deliberately absent from this list.
   * Contacts, Echo Marks, acquisition brackets, the own force itself, its
   * depth cues, the hazard countdowns and every line of the HUD draw at full
   * strength over whatever the veil has done to the seabed. Dimming a mark
   * would price the same information twice, and §4 and §12 already forbid the
   * renderer editing what the server resolved.
   *
   * The chart register is absent for the other reason: the tunnel routes and
   * the map rim are public chart furniture and the skirt is the water the map
   * ends in, drawn on the water rather than standing in it, and a chart does
   * not go quiet because you stopped listening.
   */
  private refreshVeil(): void {
    const terrain = this.terrain;
    if (terrain === null) return;
    const listeners: VeilListener[] = [];
    // Silent Running and a cut drive are postures of the *emitter*: a hull
    // that has gone quiet still has its hydrophones, and holds its water.
    for (const unit of this.units) {
      listeners.push({ xM: unit.x, yM: unit.y, hyd: statsFor(unit.kind).hyd });
    }
    // Structures are anchored hydrophone arrays (shared/structures.ts), which
    // is why a base with nothing left in the water still hears its own yard.
    for (const structure of this.structures) {
      listeners.push({
        xM: structure.x,
        yM: structure.y,
        hyd: structureStatsFor(structure.kind).hyd,
      });
    }
    this.veil.build(terrain, listeners);
    this.applyVeil();
  }

  /**
   * Push the current field onto the ground, the embers and the props.
   *
   * With the veil off this runs exactly once — the pass that puts the colour
   * back — and then stops, so a player who turned it off is not paying for a
   * 16k-vertex write of white at 5 Hz for the rest of the match.
   */
  private applyVeil(): void {
    const wanted = this.veilIntensity > 0;
    if (!wanted && !this.veilDrawn) return;
    this.veilDrawn = wanted;
    this.shadeGround();
    this.shadeEmbers();
    this.environment.setShade(wanted ? this.propShade : null);
  }

  /**
   * The veil's multiplier at a point, in display terms, as `veilShade` gives
   * it: what the ground, the roofs, the embers and the props drain their
   * colour by in the shader, encoded (veilShading.ts, #1536).
   */
  private displayShadeAt(xM: number, yM: number, out: Color): void {
    // `veilShade` inlined: this runs per vertex per Echo tick, and the
    // function returns a fresh object.
    const k = (1 - this.veil.at(xM, yM)) * this.veilIntensity;
    const c = k < 0 ? 0 : k > 1 ? 1 : k;
    out.setRGB(
      1 + (VEIL_FLOOR_RGB.r - 1) * c,
      1 + (VEIL_FLOOR_RGB.g - 1) * c,
      1 + (VEIL_FLOOR_RGB.b - 1) * c
    );
  }

  private shadeGround(): void {
    const mesh = this.terrainMesh;
    const grid = this.terrainGrid;
    if (mesh === null || grid === null) return;
    const colors = mesh.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute | undefined;
    if (colors === undefined) return;
    const shade = this.veilColor;
    for (let iz = 0; iz < grid.vertsZ; iz++) {
      const z = iz * grid.stepM;
      const row = iz * grid.vertsX;
      for (let ix = 0; ix < grid.vertsX; ix++) {
        this.displayShadeAt(ix * grid.stepM, z, shade);
        colors.setXYZ(row + ix, shade.r, shade.g, shade.b);
      }
    }
    colors.needsUpdate = true;
    this.shadeRoofs();
  }

  /**
   * The roofs take the ground's veil: they are ground, and stone nobody is
   * listening to goes as cold as the floor under it. So does the exterior,
   * at the floor (`shadeExterior`).
   */
  private shadeRoofs(): void {
    this.shadeExterior();
    this.shadeOuterGround();
    this.shadeLitApron();
    const shade = this.veilColor;
    for (const roof of this.roofs) {
      const positions = roof.mesh.geometry.getAttribute('position') as BufferAttribute;
      const colors = roof.mesh.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
      for (let i = 0; i < positions.count; i++) {
        this.displayShadeAt(positions.getX(i), positions.getZ(i), shade);
        colors.setXYZ(i, shade.r, shade.g, shade.b);
      }
      colors.needsUpdate = true;
    }
  }

  /**
   * Turn to glass every roof over one of your own hulls, and only those
   * (docs/art-direction.md, "Reading the Sea Floor"). Asked of the own force
   * alone: this view holds no other hull's position, and a roof that cleared
   * for a contact would be a detection drawn in stone. Last snapshot's
   * positions, while the drawn hull runs one Echo interval behind them
   * (ownMotion.ts): a roof opens up to a tick before the hull is drawn
   * inside, and closes up to a tick before it is drawn out — at worst a fifth
   * of a second of hull under stone, at the exit.
   */
  private openRoofs(): void {
    const terrain = this.terrain;
    const passages = this.passages;
    if (terrain === null || passages === null || this.roofs.length === 0) return;
    const open = new Set<number>();
    for (const unit of this.units) {
      const id = roofOver(terrain, passages, unit.x, unit.y, unit.depth);
      if (id !== -1) open.add(id);
    }
    for (let id = 0; id < this.roofs.length; id++) {
      const material = this.roofs[id]!.material;
      const opacity = open.has(id) ? ROOF_OPEN_OPACITY : 1;
      if (material.opacity === opacity) continue;
      material.opacity = opacity;
      // Glass writes no depth, so what is under it draws as well as shows, and
      // a lamp under it keeps its mark.
      material.depthWrite = opacity === 1;
      coverLamps(material, opacity === 1 && !this.high.on);
      // Under High only glass blends, and stone stays opaque for the world
      // pass's fog (#1829). The switch is a program change, so the next
      // `precompile` links it off the frame, as a new hull's kind is.
      const glass = !this.high.on || opacity < 1;
      if (material.transparent !== glass) {
        material.transparent = glass;
        material.needsUpdate = true;
        this.sceneGrew = true;
      }
      // And High's glass blends by its opacity as a constant, so its alpha
      // carries what of it survived the swim and the composite gives the
      // water back what it took of the glass (#1832). Low's blend is Low's.
      if (this.high.on) blendSwimByCoverage(material, opacity < 1 ? opacity : null);
    }
  }

  /**
   * Embers and lamps take a plain drain rather than the cold tint the ground
   * takes. A vent is a light, and deafness is not a filter over a light — it
   * dims it. Recolouring the seabed's warm lights towards blue would be
   * inventing a hue nobody specified (gate 4). The mean of the ground's
   * display shade, in all three channels, drained in display terms
   * (veilShading.ts), so the flicker's colours never carry it.
   */
  private shadeEmbers(): void {
    if (this.embers === null) return;
    const veils = this.embers.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
    const shade = this.veilColor;
    for (let i = 0; i < this.emberPositions.length; i++) {
      const at = this.emberPositions[i]!;
      this.displayShadeAt(at.xM, at.yM, shade);
      const veil = (shade.r + shade.g + shade.b) / 3;
      veils.setXYZ(i, veil, veil, veil);
    }
    veils.needsUpdate = true;
  }

  private refreshGroundCache(): void {
    const terrain = this.terrain;
    if (terrain === null) return;
    this.groundSeed = seabedSeed(terrain);
    this.groundRockTopM = rockTopDepthM(terrain);
    this.seabedRange = seabedRange(terrain);
    this.disposeApron();
    if (this.worldRegion !== null && this.surround !== null && this.placed) {
      const { pads } = apronFrame(this.worldRegion, terrain.cellM);
      const padded = paddedTerrain(terrain, pads, this.surround);
      if (padded !== null) {
        this.apron = {
          terrain: padded,
          pads,
          mesh: null,
          cells: null,
          grid: null,
          canvas: null,
          texture: null,
          classes: null,
          lit: null,
        };
      }
    }
  }

  /** The mission's own rectangle in its metres: what the focus and the fade are bounded by. */
  private missionRect(): PlanRect | null {
    const terrain = this.terrain;
    if (terrain === null) return null;
    return {
      x: 0,
      y: 0,
      widthM: terrain.cols * terrain.cellM,
      heightM: terrain.rows * terrain.cellM,
    };
  }

  private disposeApron(): void {
    this.dropApronMesh();
    this.apron = null;
  }

  /** Let the ring's mesh go and keep its cells, for the next ground to stand it again. */
  private dropApronMesh(): void {
    const apron = this.apron;
    if (apron === null || apron.mesh === null) return;
    this.scene.remove(apron.mesh);
    apron.mesh.geometry.dispose();
    (apron.mesh.material as MeshBasicMaterial).map?.dispose();
    (apron.mesh.material as MeshBasicMaterial).dispose();
    apron.cells?.dispose();
    apron.lit?.surface.relief.dispose();
    apron.lit?.rim.dispose();
    apron.lit?.silt?.strengthTexture.dispose();
    apron.lit?.silt?.basaltTexture.dispose();
    this.apron = {
      terrain: apron.terrain,
      pads: apron.pads,
      mesh: null,
      cells: null,
      grid: null,
      canvas: null,
      texture: null,
      classes: null,
      lit: null,
    };
  }

  /**
   * The apron's mesh and skin (docs/world-map.md §7.3–§7.4). Its skin is the
   * mission's bake run over the padded ground on the mission's own terms —
   * seed, rock top, depth range — so the colours meet at the edge; or the
   * `ring` a board launch baked ahead, which is that bake (sessionSkins.ts).
   * Unlit, like the mission mesh, and fogged like everything; then faded by
   * plan distance from the mission, after the fog, to the deepest water the
   * ramp has, which is the backdrop's darkness and the scene's clear colour.
   */
  private buildApron(missionGrid: HeightGrid, ring?: SessionSkins['ring']): void {
    const apron = this.apron;
    const terrain = this.terrain;
    const region = this.worldRegion;
    if (apron === null || terrain === null || region === null || this.renderer === null) return;
    this.ensureOverview();
    const overview = this.overview;
    if (overview === null) return;
    const grid = buildHeightGrid(apron.terrain, this.groundSeed, this.groundRockTopM);
    const data = apronMesh(grid, missionGrid, apron.pads, terrain.cellM, this.seamHeight());
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(data.uvs, 2));
    geometry.setIndex(new BufferAttribute(data.indices, 1));
    if (this.high.on) {
      this.standLitApron(geometry, grid, ring !== undefined && 'bake' in ring ? ring : undefined);
      return;
    }
    let canvas = ring !== undefined && !('bake' in ring) ? ring : undefined;
    if (canvas === undefined) {
      this.skinsBaked++;
      canvas = bakeSeabed(apron.terrain, this.groundSeed, this.seabedRange);
    }
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
    // Shaded the way the mission's ground is (worldBorder.ts): its cells for
    // the surface hook, the veil's shade on `color` (`shadeExterior`), the
    // seam band into the overview's skin, and the fade to the backdrop behind
    // it, ramped by §7.4's strength.
    const border = this.borderUniforms();
    const classes = surveyCellClasses(apron.terrain);
    const cells = surveyCellTexture(apron.terrain, classes);
    const detail = apronFrame(region, terrain.cellM).rect;
    installApronShading(
      material,
      border,
      {
        cells,
        cols: apron.terrain.cols,
        rows: apron.terrain.rows,
        cellM: apron.terrain.cellM,
        padCols: apron.pads.west,
        padRows: apron.pads.north,
      },
      BACKDROP_SPAN_M,
      {
        map: this.seamMap,
        on: this.seamOn,
        originM: [region.x, region.y],
        sizeM: [WORLD.ATLAS_WIDTH_M, WORLD.ATLAS_HEIGHT_M],
        detailRect: [detail.x, detail.y, detail.widthM, detail.heightM],
        rival: this.apronRival,
      }
    );
    if (this.look === 'sorrowgate') installGroundSurface(material);
    // The arch study's distance grade (§11) reaches the apron's ground too.
    if (this.look === 'sorrowgate' && ARCH_STUDY_ON) installDistanceGrade(material);
    const mesh = new Mesh(geometry, material);
    this.scene.add(mesh);
    apron.mesh = mesh;
    apron.cells = cells;
    apron.grid = grid;
    apron.canvas = canvas;
    apron.texture = texture;
    apron.classes = classes;
    this.shadeExterior();
  }

  /**
   * The apron at High (litApron.ts; docs/world-map.md §7.4, #2369): the same
   * mesh under the mission's own light, in the lit ground's own chain and
   * order, and its silt by its own cells on the mission's own pattern.
   * One more draw of the world pass, in place of the one Low makes. The seam
   * into the overview and the cells another region's detail owns are Low's
   * alone: the overview and every other detail are not drawn at full strength,
   * which is all High draws (`syncWater`).
   */
  private standLitApron(
    geometry: BufferGeometry,
    grid: HeightGrid,
    baked?: LitGroundSurface
  ): void {
    const apron = this.apron;
    const terrain = this.terrain;
    if (apron === null || terrain === null || this.renderer === null) return;
    if (baked === undefined) this.skinsBaked++;
    const surface =
      baked ??
      litApronSurface(
        apron.terrain,
        this.groundSeed,
        this.seabedRange,
        Math.min(4, this.renderer.capabilities.getMaxAnisotropy())
      );
    const material = new MeshBasicMaterial({ map: surface.albedo, toneMapped: false });
    // The ink's carrier hands on the plan position and draws no stroke, so it
    // reads no cell: the mission's own texture, which a ground delta patches.
    installSurveyInk(material, terrain, this.surveyCells!, false, 'carrier');
    if (this.look === 'sorrowgate') installGroundSurface(material);
    let detail: GroundDetailUniforms | null = null;
    let silt: ApronSilt | null = null;
    if (this.detailTexture !== null && this.basaltTexture !== null) {
      silt = apronSilt(apron.terrain, apron.pads, this.paved);
      detail = installGroundDetail(
        material,
        terrain,
        silt.strengthTexture,
        duneSource(this.mapId, terrain),
        silt.basaltTexture,
        silt.cells
      );
    }
    installLitGround(material, surface.relief, this.apronPools);
    const rim = rimShadeTexture(terrain.cols, terrain.rows);
    installLitBorder(material, this.borderUniforms(), rim);
    const mesh = new Mesh(geometry, material);
    mesh.layers.set(WORLD_LAYER);
    this.scene.add(mesh);
    apron.mesh = mesh;
    apron.grid = grid;
    apron.lit = { surface, detail, silt, rim };
    this.shadeExterior();
    this.shadeLitApron();
  }

  /** The veil along the mission's edge, which the lit ring runs out from. */
  private shadeLitApron(): void {
    const lit = this.apron?.lit ?? null;
    if (lit === null || this.terrain === null) return;
    writeRimShade(lit.rim, this.terrain.cellM, (xM, yM) => {
      this.displayShadeAt(xM, yM, this.veilColor);
      return this.veilColor;
    });
  }

  /**
   * The fade's uniforms, one set for every exterior mesh: the mission
   * rectangle once a session's ground has given it one, and nothing to fade
   * before (strength 0 draws the whole world unfaded).
   */
  private borderUniforms(): BorderUniforms {
    const rect = this.missionRect() ?? { x: 0, y: 0, widthM: 0, heightM: 0 };
    this.border ??= {
      uBorderRect: { value: [] },
      uBorderStrength: { value: this.borderStrength },
      uFocusDepthM: this.backdrop.focusDepthUniform,
      uExteriorFloor: { value: [1, 1, 1] },
    };
    this.border.uBorderRect.value = [rect.x, rect.y, rect.widthM, rect.heightM];
    return this.border;
  }

  /** The seam band's heights for this view's region (`seamHeightFor`). */
  private seamHeight(): SeamHeight | undefined {
    const region = this.worldRegion;
    const terrain = this.terrain;
    if (region === null || terrain === null) return undefined;
    return seamHeightFor(region, apronFrame(region, terrain.cellM).rect);
  }

  /**
   * The overview's mesh (worldOverview.ts, docs/world-map.md §7.3), once for
   * the view's life: the atlas grid in atlas metres under a transform that
   * puts the region's origin at the scene's, its skin, and the apron's fade
   * from the same uniforms. Unlit, like the mission's ground. Shown once its
   * skin has landed (`overviewSkin` bakes it between frames) and only while
   * the fade is below full (`syncWater`): all of it lies past W, so at full
   * strength every fragment would be the backdrop's colour, and where an
   * overview rise stood between an orbited-out eye and the mission it would
   * paint that colour over ground in play. Hidden, it takes no clicks either
   * (`refusesPick`).
   */
  private ensureOverview(): void {
    const region = this.worldRegion;
    if (this.overview !== null || region === null || this.renderer === null) return;
    const grid = overviewGrid();
    const { positions, uvs } = overviewVertices(grid);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
    const indices = new Uint32Array((grid.vertsX - 1) * (grid.vertsZ - 1) * 6);
    geometry.setIndex(new BufferAttribute(indices, 1));
    geometry.setDrawRange(0, overviewIndices(grid, [], indices));
    const material = new MeshBasicMaterial({ toneMapped: false });
    installOverviewShading(material, this.borderUniforms(), BACKDROP_SPAN_M);
    const mesh = new Mesh(geometry, material);
    // Render transform only: the data stays in atlas metres (§7.2).
    mesh.position.set(-region.x, 0, -region.y);
    mesh.updateMatrixWorld();
    mesh.visible = false;
    this.scene.add(mesh);
    const overview = { mesh, holes: '', ready: false };
    this.overview = overview;
    this.shadeExterior();
    overviewSkin().then(
      (canvas) => {
        // A view torn down while the bake ran has nothing to put it on.
        if (this.overview !== overview) return;
        const texture = new CanvasTexture(canvas);
        texture.flipY = false;
        texture.colorSpace = SRGBColorSpace;
        material.map = texture;
        material.needsUpdate = true;
        this.seamMap.value = texture;
        this.seamOn.value = 1;
        overview.ready = true;
      },
      () => {
        // No skin, no overview: the apron keeps its own colour, its last
        // 500 m feathered to the backdrop as on #1461 (uSeamOn stays 0).
      }
    );
  }

  /**
   * Cut the drawn detail out of the overview, so no surface overlaps another
   * (§7.3, "Seam"): the session's detail rectangle once its ground is drawn,
   * and every other region's whose detail is drawn (`syncDetail`). One index
   * buffer, rewritten in place and drawn to the kept length, so a cut leaves
   * no buffer behind; only a change re-cuts.
   */
  private cutOverview(): void {
    const overview = this.overview;
    const region = this.worldRegion;
    if (overview === null || region === null) return;
    const holes = this.terrainMesh !== null ? [detailRect(region)] : [];
    for (const detail of this.drawnDetails()) {
      holes.push({
        x: detail.rect.x + region.x,
        y: detail.rect.y + region.y,
        widthM: detail.rect.widthM,
        heightM: detail.rect.heightM,
      });
    }
    const key = JSON.stringify(holes);
    if (key === overview.holes) return;
    const geometry = overview.mesh.geometry;
    const index = geometry.getIndex()!;
    geometry.setDrawRange(0, overviewIndices(overviewGrid(), holes, index.array as Uint32Array));
    index.needsUpdate = true;
    overview.holes = key;
  }

  /**
   * The props standing on the detail drawn this frame, their triangles (#1488),
   * and the steam columns over its chimneys (#1514): each drawn region with a
   * chimney costs one more plume draw, as its props cost their own.
   */
  private detailPropStats(): {
    detailProps: number;
    detailPropTris: number;
    detailVentPlumes: number;
    detailLandmarks: number;
    detailLandmarkTris: number;
  } {
    let detailProps = 0;
    let detailPropTris = 0;
    let detailVentPlumes = 0;
    let detailLandmarks = 0;
    let detailLandmarkTris = 0;
    for (const detail of this.drawnDetails()) {
      if (!detail.mesh.visible) continue;
      const { props, propTris, ventPlumes, landmarks, landmarkTris } = detail.props.stats();
      detailProps += props;
      detailPropTris += propTris;
      detailVentPlumes += ventPlumes;
      // The landmark on its own, as gate 6's study line asks of every probe
      // that reports the props (#1637).
      detailLandmarks += landmarks;
      detailLandmarkTris += landmarkTris;
    }
    return { detailProps, detailPropTris, detailVentPlumes, detailLandmarks, detailLandmarkTris };
  }

  /** The other regions' detail drawn this frame (`syncDetail`). */
  private drawnDetails(): RegionDetail[] {
    const residency = this.residency;
    if (residency === null) return [];
    return residency.drawn().map((id) => residency.get(id)!);
  }

  /**
   * Choose which other regions are drawn in detail this frame (§7.5,
   * detailResidency.ts), and show them: every placed region but the
   * session's, by how wide one of its overview cells projects at its nearest
   * point, and whether its box is in view. Only while the overview is drawn:
   * detail is cut into it, so none is wanted before its skin lands or at full
   * strength, where all of it would be the backdrop's colour. A region let go
   * is hidden and kept until a third would make it one too many. The overview
   * is then cut where detail is drawn.
   *
   * On a return (`releaseGround`) the session's own region is asked for
   * first whatever the camera, and built hidden under the session's ground,
   * which still takes its slot. The first frame after the ramp-out that it
   * is built — or has failed, when the overview takes its place — the
   * session's ground goes and the baseline is drawn in the same frame.
   */
  private syncDetail(): void {
    const residency = this.residency;
    const home = this.worldRegion;
    if (residency === null || home === null) return;
    const leaving = this.groundLeaving && this.terrainMesh !== null;
    if (
      leaving &&
      // High's ring is lit and the board is not, so a return at High holds the
      // session's frame whole until the board's ground can take its place: one
      // cut, and no lit ground under an unlit world (§7.6 step 4, #2369).
      (this.high.on || this.borderStrength === 0) &&
      (residency.get(home.id) !== undefined || residency.hasFailed(home.id))
    ) {
      this.clearTerrain();
      this.onGroundGone?.();
      this.syncDetail();
      return;
    }
    const session = this.terrainMesh !== null && !leaving ? home.id : null;
    // A session holds its own region: a copy built before its ground arrived
    // would hold the session's ground twice, hidden, until another region
    // pushed it out.
    if (session !== null) residency.drop(session);
    const candidates: DetailCandidate[] = [];
    if (this.overview?.mesh.visible === true) {
      FRUSTUM_TMP.setFromProjectionMatrix(
        FRUSTUM_MATRIX_TMP.multiplyMatrices(
          this.camera.projectionMatrix,
          this.camera.matrixWorldInverse
        )
      );
      const eye = this.camera.position;
      const grid = overviewGrid();
      for (const region of this.detailRegions) {
        if (region.id === home.id && this.terrainMesh !== null) continue;
        const atlas = detailRect(region);
        const x0 = atlas.x - home.x;
        const z0 = atlas.y - home.y;
        // The region's nearest point to the eye, on the overview's ground.
        const nx = Math.min(x0 + atlas.widthM, Math.max(x0, eye.x));
        const nz = Math.min(z0 + atlas.heightM, Math.max(z0, eye.z));
        const ground = depthToWorldY(overviewDepthAtM(grid, nx + home.x, nz + home.y));
        BOX_TMP.min.set(x0, depthToWorldY(DEPTH.MAX_M * 2), z0);
        BOX_TMP.max.set(x0 + atlas.widthM, 0, z0 + atlas.heightM);
        const distanceM = Math.hypot(eye.x - nx, eye.y - ground, eye.z - nz);
        candidates.push({
          id: region.id,
          px: projectedCellPx(distanceM, this.viewHeight, FOV_DEG),
          visible: FRUSTUM_TMP.intersectsBox(BOX_TMP),
        });
      }
    }
    const reserved = this.terrainMesh === null ? 0 : 1;
    const asked = wantedDetail(
      candidates,
      residency.keptIds(),
      residency.maxResident - reserved - (leaving ? 1 : 0)
    );
    residency.want(leaving ? [home.id, ...asked] : asked, reserved);
    const drawn = new Set(residency.drawn());
    // Built under the session's ground, never drawn with it.
    if (leaving) drawn.delete(home.id);
    for (const id of residency.residentIds()) residency.get(id)!.mesh.visible = drawn.has(id);
    // Where two drawn details share cells, each draws only the cells it owns
    // by place (§7.3, #1528). The session's apron is listed first, so it wins
    // a tie; it is drawn until its ground goes, the ramp-out included. The
    // others follow by id, so on the board a tie never turns on which region
    // arrived first.
    const details = [...drawn]
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      .map((id) => residency.get(id)!);
    const sharing: DrawnDetail[] =
      (this.apron?.mesh ?? null) === null ? [] : [{ region: home, rival: this.apronRival }];
    for (const detail of details) sharing.push({ region: detail.region, rival: detail.rival });
    assignRivals(sharing, home);
    const regions = sharing.map((d) => d.region);
    for (const detail of details) this.standOwnedProps(detail, regions);
    this.cutOverview();
  }

  /**
   * Build one region's detail where no session holds it, a step at a time
   * (§7.5's request): its authored ground with the map's baseline in the
   * middle, its grid eased into the overview by the seam as the apron is, its
   * skin baked in slices between frames, then its mesh, shaded and faded as
   * the apron is and placed by its transform, with its map's props standing
   * on it (#1488). It gives up between steps when
   * the residency lets the region go, and holds nothing then. No look's
   * surface hook is chained (`installGroundSurface`, which the apron takes
   * under Sorrowgate's look): a region drawn without its session is the
   * board's, and how it looks there is #1462's.
   */
  private async loadRegionDetail(id: string, signal: AbortSignal): Promise<RegionDetail> {
    const region = worldRegionById(id);
    const cells = region === undefined ? undefined : detailGround(region);
    if (region === undefined || this.worldRegion === null || cells === undefined) {
      throw new Error(`no authored detail for ${id}`);
    }
    const terrain: TerrainPayload = {
      cols: cells.cols,
      rows: cells.rows,
      cellM: cells.cellM,
      biomes: Array.from(cells.biomes),
      floor: Array.from(cells.floor),
      ceiling: Array.from(cells.ceiling),
    };
    // Drawn on the session's terms, so the join and the return's swap trade
    // like for like (#1491): the map's patch in the map's own frame, the rest
    // in the padded ground's, all on the seed, rock top and depth range a
    // session opening on the map takes — `refreshGroundCache` and `buildApron`.
    const { pads } = apronFrame(region, terrain.cellM);
    const mission = missionCells(terrain, pads);
    const seed = seabedSeed(mission);
    const rockTopM = rockTopDepthM(mission);
    const range = seabedRange(mission);
    const atlas = detailRect(region);
    const yieldTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
    const grid = buildHeightGrid(terrain, seed, rockTopM);
    pasteMissionGrid(grid, buildHeightGrid(mission, seed, rockTopM), pads, terrain.cellM);
    await yieldTask();
    signal.throwIfAborted();
    const canvas = await bakeSeabedInSlices(
      terrain,
      seed,
      range,
      {},
      DETAIL_SLICE_CELLS,
      yieldTask,
      { signal }
    );
    // No stone is seated here, so the mission's skin bakes no scour.
    await bakeSeabedInSlices(mission, seed, range, {}, DETAIL_SLICE_CELLS, yieldTask, {
      signal,
      into: { canvas, col: pads.west, row: pads.north },
    });
    if (this.renderer === null) throw new Error('the view has no renderer to draw it with');
    // Read after the bake: the view may have moved to another region while it
    // ran (`rehome`), and the mesh stands in the metres it is in now.
    const home = this.worldRegion;
    if (home === null) throw new Error('the view left the world while the detail baked');
    const own = { x: 0, y: 0, widthM: atlas.widthM, heightM: atlas.heightM };
    const data = detailMesh(grid, seamHeightFor({ x: atlas.x, y: atlas.y }, own));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(data.uvs, 2));
    geometry.setIndex(new BufferAttribute(data.indices, 1));
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
    const rect = {
      x: atlas.x - home.x,
      y: atlas.y - home.y,
      widthM: atlas.widthM,
      heightM: atlas.heightM,
    };
    const cellsTexture = surveyCellTexture(terrain, surveyCellClasses(terrain));
    const rival = detailRival();
    const frame = installApronShading(
      material,
      this.borderUniforms(),
      {
        cells: cellsTexture,
        cols: terrain.cols,
        rows: terrain.rows,
        cellM: terrain.cellM,
        padCols: Math.round(-rect.x / terrain.cellM),
        padRows: Math.round(-rect.y / terrain.cellM),
      },
      BACKDROP_SPAN_M,
      {
        map: this.seamMap,
        on: this.seamOn,
        originM: [home.x, home.y],
        sizeM: [WORLD.ATLAS_WIDTH_M, WORLD.ATLAS_HEIGHT_M],
        detailRect: [rect.x, rect.y, rect.widthM, rect.heightM],
        rival,
      }
    );
    const mesh = new Mesh(geometry, material);
    // Render transform only, as the overview's: the data stays in its own metres.
    mesh.position.set(rect.x, 0, rect.y);
    mesh.updateMatrixWorld();
    mesh.visible = false;
    this.scene.add(mesh);
    // Under the veil's shade from its first frame: it is not resident yet, so
    // `shadeExterior` would pass it by.
    this.tintExterior(material);
    // The props the map's ground stands, on the map's own heights, which this
    // detail draws: the placements and the ground the session's layer stands
    // on the room's first ground, so the join and the return's swap trade like
    // for like (#1488, #1491). A child of the
    // mesh, so they are drawn, hidden and let go with it. No stone is seated:
    // this skin bakes no scour round one. Nothing fades them, since they stand
    // on their own map alone, and no placed map lies within W of another's
    // (the pilot's and the Banding Ground's stand 17.5 km apart); nor shades
    // them, since the veil is cleared before a return lets go.
    const props = new EnvironmentLayer(this.look);
    const patchX = region.x - atlas.x;
    const patchY = region.y - atlas.y;
    props.group.position.set(patchX, 0, patchY);
    props.setReducedMotion(this.swayHeld);
    // The map's public landmarks too, in the state the literal gives them —
    // intact — so the join and the swap trade the landmark like for like
    // (docs/world-map.md §7.6; gate 1, rule 1).
    const landmarks = this.studyLandmarks(region.mapId);
    props.setLandmarks(landmarks);
    const stood = mapPlacements(region.mapId, this.look, landmarks);
    const placements = stood.placements;
    props.rebuild(
      mission,
      this.detailPropGround(mission, seed, rockTopM),
      placements,
      stood.landmarks
    );
    mesh.add(props.group);
    return {
      mesh,
      cells: cellsTexture,
      terrain,
      mission,
      pads,
      seed,
      rockTopM,
      rect,
      frame,
      props,
      region,
      rival,
      placements,
      landmarks: stood.landmarks,
      propsFor: region.id,
    };
  }

  /**
   * A held detail's props, stood again in the view's look (`setLook`): the
   * placements the look gives its map, re-owned against the drawn set on the
   * next frame (`standOwnedProps`).
   */
  private restandDetailProps(detail: RegionDetail): void {
    detail.mesh.remove(detail.props.group);
    detail.props.destroy();
    const props = new EnvironmentLayer(this.look);
    const atlas = detailRect(detail.region);
    props.group.position.set(detail.region.x - atlas.x, 0, detail.region.y - atlas.y);
    props.setReducedMotion(this.swayHeld);
    const landmarks = this.studyLandmarks(detail.region.mapId);
    props.setLandmarks(landmarks);
    const stood = mapPlacements(detail.region.mapId, this.look, landmarks);
    detail.placements = stood.placements;
    detail.landmarks = stood.landmarks;
    props.rebuild(
      detail.mission,
      this.detailPropGround(detail.mission, detail.seed, detail.rockTopM),
      detail.placements,
      detail.landmarks
    );
    detail.mesh.add(props.group);
    detail.props = props;
    detail.propsFor = detail.region.id;
  }

  /** The heights a region's detail stands its props on: the map's own (#1491). */
  private detailPropGround(
    mission: TerrainPayload,
    seed: number,
    rockTopM: number
  ): (xM: number, yM: number) => number {
    return (xM, yM) => depthToWorldY(seabedDepthAtM(mission, seed, rockTopM, xM, yM));
  }

  /**
   * Stand a drawn region's props only on the cells it draws (#1528): a prop
   * follows its ground, so where its patch loses a tie to another's, the
   * other's props stand there and its own do not. Re-stood only when the
   * drawn set changes.
   */
  private standOwnedProps(detail: RegionDetail, sharing: readonly WorldRegion[]): void {
    const key = sharing.map((r) => r.id).join(' ');
    if (key === detail.propsFor) return;
    detail.propsFor = key;
    const { region } = detail;
    const owned = detail.placements.filter(
      (p) => detailOwner(sharing, { x: region.x + p.xM, y: region.y + p.yM }) === region
    );
    detail.props.rebuild(
      detail.mission,
      this.detailPropGround(detail.mission, detail.seed, detail.rockTopM),
      owned,
      detail.landmarks
    );
  }

  /** Free what `loadRegionDetail` built: the residency let its region go. */
  private releaseRegionDetail(detail: RegionDetail): void {
    detail.props.destroy();
    this.scene.remove(detail.mesh);
    detail.mesh.geometry.dispose();
    (detail.mesh.material as MeshBasicMaterial).map?.dispose();
    (detail.mesh.material as MeshBasicMaterial).dispose();
    detail.cells.dispose();
  }

  private disposeOverview(): void {
    const mesh = this.overview?.mesh ?? null;
    if (mesh === null) return;
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as MeshBasicMaterial).map?.dispose();
    (mesh.material as MeshBasicMaterial).dispose();
    this.overview = null;
    this.seamMap.value = null;
    this.seamOn.value = 0;
  }

  /**
   * Carry a ground delta into the apron, which holds the mission's live cells
   * in its middle and takes the mission's heights along its edge (#1459): the
   * cells are pasted into its padded copy, and where the delta reaches the
   * edge — the heights and the bake reach one cell past a change — its
   * vertices and skin are patched in place. Nothing past one cell moves, and
   * the overview is never touched.
   */
  private patchApron(
    cells: readonly { index: number; floorM: number; ceilingM: number; biome: number }[],
    touched: CellRect,
    waits: boolean
  ): LateWrite[] {
    const apron = this.apron;
    const terrain = this.terrain;
    const missionGrid = this.terrainGrid;
    if (apron === null || terrain === null) return [];
    const { west, north } = apron.pads;
    for (const cell of cells) {
      if (cell.index < 0 || cell.index >= terrain.floor.length) continue;
      const col = cell.index % terrain.cols;
      const row = Math.floor(cell.index / terrain.cols);
      const to = (row + north) * apron.terrain.cols + col + west;
      apron.terrain.floor[to] = cell.floorM;
      apron.terrain.ceiling[to] = cell.ceilingM;
      apron.terrain.biomes[to] = cell.biome;
    }
    const reachesEdge =
      touched.col0 <= 1 ||
      touched.row0 <= 1 ||
      touched.col1 >= terrain.cols - 2 ||
      touched.row1 >= terrain.rows - 2;
    const { mesh, grid, canvas, texture } = apron;
    if (!reachesEdge || mesh === null || grid === null || missionGrid === null) return [];
    const shifted: CellRect = {
      col0: touched.col0 + west,
      row0: touched.row0 + north,
      col1: touched.col1 + west,
      row1: touched.row1 + north,
    };
    const span = patchHeightGrid(
      grid,
      apron.terrain,
      this.groundSeed,
      this.groundRockTopM,
      shifted
    );
    const positions = mesh.geometry.getAttribute('position') as BufferAttribute;
    patchApronMesh(
      positions.array as Float32Array,
      grid,
      missionGrid,
      apron.pads,
      terrain.cellM,
      span,
      this.seamHeight()
    );
    positions.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
    if (apron.classes !== null && apron.cells !== null) {
      patchSurveyCellClasses(apron.classes, apron.terrain, shifted);
      apron.cells.needsUpdate = true;
    }
    if (canvas !== null && texture !== null) {
      rebakeSeabedCells(canvas, apron.terrain, this.groundSeed, this.seabedRange, shifted);
      texture.needsUpdate = true;
    }
    if (apron.lit === null) return [];
    const { surface, silt } = apron.lit;
    if (silt !== null) patchApronSilt(silt, apron.terrain, shifted);
    // The cells and the ring round them, as the mission's own rebake takes.
    const { groundSeed: seed, seabedRange: range } = this;
    const { terrain: padded } = apron;
    const rect = rebakeRect(padded, shifted);
    if (!waits) {
      bakeLitApron(surface, padded, seed, range, rect);
      return [];
    }
    // As many pixels to a call as a column of the mission's.
    const calls = columnsOf(rect, (SEABED_PX_PER_CELL / LIT_APRON_PX_PER_CELL) ** 2).map(
      (part) =>
        ([albedo, relief]: readonly Pixels[]) =>
          shadeLitApron({ ...surface.bake, albedo, relief } as LitBake, padded, seed, range, part)
    );
    return [{ textures: [surface.albedo, surface.relief], calls }];
  }

  /**
   * The veil over the exterior, the apron and the overview alike: its floor,
   * the shade of ground nobody hears, while anyone in the mission is
   * listening (docs/ui-ux.md §4.5) — nothing outside a placed mission can be
   * heard (docs/world-map.md §7.1) — and clear while nobody is, when the
   * mission's own field is clear everywhere too. One uniform for every
   * exterior mesh, in display terms, which the fade drains the exterior
   * toward as it darkens (worldBorder.ts `borderFadeFragment`), so it costs no
   * vertex walk and the apron's seam band and the overview share it.
   */
  private shadeExterior(): void {
    const floor = this.veilFloor();
    this.borderUniforms().uExteriorFloor.value = [floor.r, floor.g, floor.b];
  }

  /** The shade of ground nobody hears: a placed exterior's, and the outer ground's at its reach. */
  private veilFloor(): { r: number; g: number; b: number } {
    const k = this.veil.listening ? Math.min(1, Math.max(0, this.veilIntensity)) : 0;
    return veilShade(0, k);
  }

  /**
   * An exterior material's own colour stays white: the veil reaches it through
   * the fade's uniform (`shadeExterior`), never through a linear tint.
   */
  private tintExterior(material: MeshBasicMaterial): void {
    material.color.setRGB(1, 1, 1);
    this.shadeExterior();
  }

  /**
   * Whether a click here falls outside a placed mission — §7.4 rule 3: the
   * exterior takes no orders. The ray's first ground decides it: the mission's
   * mesh or a roof is the mission's; the apron, the overview, or the ground
   * plane past an edge, is not. False for a mission drawn alone, which keeps
   * clamping a click onto the map as it did, but for a view that looks past the
   * ground altogether: there a click on open water overhead would be a point at
   * the map's edge, and a fleet sent to it (docs/free-camera.md §4, #2370). It
   * has to meet the ground or, for an order that is water and not a `place`, the
   * focus plane. The server's movement bounds stay the authority either way.
   */
  refusesPick(clientX: number, clientY: number, place = false): boolean {
    const past = this.looksPastGround;
    const placed = this.worldRegion === null ? null : this.missionRect();
    if (!past && placed === null) return false;
    if (!this.castPointer(clientX, clientY)) return past;
    const mission = this.groundHit();
    if (placed === null) return mission === undefined && this.meetsNoPlane(clientX, clientY, place);
    const exterior: Mesh[] = this.drawnDetails().map((detail) => detail.mesh);
    if (this.apron?.mesh != null) exterior.push(this.apron.mesh);
    // Only while it is drawn: the raycaster tests hidden meshes too, and a
    // hidden overview rise would refuse a click on mission ground in view.
    if (this.overview?.mesh.visible === true) exterior.push(this.overview.mesh);
    const outside = RAY_TMP.intersectObjects(exterior, false)[0];
    if (mission !== undefined) return outside !== undefined && outside.distance < mission.distance;
    if (outside !== undefined) return true;
    if (past) return this.meetsNoPlane(clientX, clientY, place);
    const { origin, direction } = RAY_TMP.ray;
    const along = groundPlaneT(origin.y, direction.y, this.drawnYAt(this.target.x, this.target.z));
    return (
      exteriorDistanceM(placed, {
        x: origin.x + direction.x * along,
        y: origin.z + direction.z * along,
      }) > 0
    );
  }

  /** Whether a click that meets no ground meets no focus plane either, inside the map. */
  private meetsNoPlane(clientX: number, clientY: number, place: boolean): boolean {
    if (place || this.orderDepthM() === null) return true;
    return this.pickPlane(clientX, clientY, this.focusDepth()) === null;
  }

  /** How much water stands over this patch of ground, in metres. 0 before a terrain arrives. */
  seabedDepthAt(xM: number, yM: number): number {
    return this.depthOn(this.terrain, this.apron, xM, yM);
  }

  private depthOn(
    terrain: TerrainPayload | null,
    apron: typeof this.apron,
    xM: number,
    yM: number
  ): number {
    // A placed view with no session's ground — the board, a travel — stands
    // on the atlas as it is drawn (docs/world-map.md §7.6).
    if (terrain === null) return this.worldRegion === null ? 0 : this.atlasGroundAt(xM, yM);
    // Past a placed mission's edge the ground is the apron's, eased into the
    // overview's across the seam band, and past the detail the overview's, as
    // each is drawn: so an eye that orbits out keeps its clearance over what
    // is under it (§7.4 rule 1), and a point projected there lands on it.
    const region = this.worldRegion;
    const rect = this.missionRect();
    if (
      apron !== null &&
      region !== null &&
      rect !== null &&
      exteriorDistanceM(rect, { x: xM, y: yM }) > 0
    ) {
      const w = seamWeight(apronFrame(region, terrain.cellM).rect, xM, yM);
      if (w < 1) {
        const overview = overviewDepthAtM(overviewGrid(), xM + region.x, yM + region.y);
        const own = seabedDepthAtM(
          apron.terrain,
          this.groundSeed,
          this.groundRockTopM,
          xM + apron.pads.west * terrain.cellM,
          yM + apron.pads.north * terrain.cellM
        );
        return own + (overview - own) * w;
      }
      return this.atlasGroundAt(xM, yM);
    }
    return seabedDepthAtM(
      terrain,
      this.groundSeed,
      this.groundRockTopM,
      xM,
      yM,
      this.erodedGround,
      this.benchedCoral
    );
  }

  /**
   * The public ground at a point as it is drawn where no session's ground is:
   * another region's detail eased into the overview by its seam, where one is
   * drawn, else the overview. In this view's metres; a placed view only.
   */
  private atlasGroundAt(xM: number, yM: number): number {
    const region = this.worldRegion!;
    const overview = overviewDepthAtM(overviewGrid(), xM + region.x, yM + region.y);
    for (const detail of this.drawnDetails()) {
      const v = seamWeight(detail.rect, xM, yM);
      if (v === 1) continue;
      const own = baselineDepthAtM(
        detail.terrain,
        detail.mission,
        detail.pads,
        detail.seed,
        detail.rockTopM,
        xM - (detail.rect.x + detail.pads.west * detail.terrain.cellM),
        yM - (detail.rect.y + detail.pads.north * detail.terrain.cellM)
      );
      return own + (overview - own) * v;
    }
    return overview;
  }

  private groundYAt(xM: number, zM: number): number {
    if (this.terrain === null && this.worldRegion === null) return 0;
    return depthToWorldY(this.seabedDepthAt(xM, zM));
  }

  /**
   * The height the ground is drawn at: its own, but where rock is still coming
   * up out of the old floor (risingRock.ts, #2435). What is drawn on the ground
   * stands here, a building, a beam's aim and the foot of a mark, and so does the
   * camera's focus. A shadow lies on the mesh itself (`RisingRock.drawnY`). What
   * an order or a readout says is the ground's own.
   */
  private drawnYAt(xM: number, zM: number): number {
    const y = this.groundYAt(xM, zM);
    return y - (this.rising?.underAt(xM, zM, y) ?? 0);
  }

  /**
   * The same as a depth, metres: how deep the camera's focus may go, and where
   * the column under a contact of no known depth ends.
   *
   * The conn view owns the ground, so the overlay painter asks it rather than
   * running the heightfield a second time — the same rule `projectPoint` and
   * `resolveGround` follow. 0 before a terrain arrives, which reads as "no
   * column here" to that caller.
   */
  drawnDepthAt(xM: number, zM: number): number {
    const depthM = this.seabedDepthAt(xM, zM);
    const under = this.rising?.underAt(xM, zM, depthToWorldY(depthM)) ?? 0;
    return depthM + under / DEPTH_VISUAL_M_PER_M;
  }

  /** The ground's height at a place as it is now, for whoever asks once a delta has written over it. */
  private heightsNow(): (xM: number, zM: number) => number {
    const kept = (terrain: TerrainPayload): TerrainPayload => ({
      ...terrain,
      floor: [...terrain.floor],
      ceiling: [...terrain.ceiling],
      biomes: [...terrain.biomes],
    });
    const terrain = kept(this.terrain!);
    const apron = this.apron === null ? null : { ...this.apron, terrain: kept(this.apron.terrain) };
    return (xM, zM) => depthToWorldY(this.depthOn(terrain, apron, xM, zM));
  }

  /**
   * The ground under something in the water: what its hull rises over and its wreck
   * sinks to, and its plumb and shadow meet. On eroded ground that is the mesh
   * itself, since the smooth ground it is of stands tens of metres off it on a scarp
   * and a hull beside one hung in the water over what is drawn (#2453). Rock still
   * coming up is where it is drawn by now, either way.
   */
  private groundUnderY(xM: number, zM: number): number {
    const grid = this.erodedGround ? this.terrainGrid : null;
    if (grid === null) return this.drawnYAt(xM, zM);
    return onTriangles(grid, this.rising?.drawnY ?? grid.y, xM, zM);
  }

  private spriteTexture(key: string, canvas: HTMLCanvasElement): CanvasTexture {
    let texture = this.spriteTextures.get(key);
    if (texture === undefined) {
      texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      this.spriteTextures.set(key, texture);
    }
    return texture;
  }

  /** The ember point's shape: a white radial glow the colour attribute tints. */
  private emberSprite: CanvasTexture | null = null;

  private emberSpriteTexture(): CanvasTexture {
    if (this.emberSprite !== null) return this.emberSprite;
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.3, '#ffffffb0');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    this.emberSprite = new CanvasTexture(canvas);
    return this.emberSprite;
  }

  /**
   * The entities this snapshot's `Lost` events name, each with the way it had on: read
   * before the arrays are replaced, since the motion forgets a hull the tick it leaves
   * them. At both qualities, since the quality may change before the hull leaves.
   */
  private markLost(snapshot: EchoSnapshot): void {
    this.lostNow.clear();
    for (const event of snapshot.selfEvents) {
      if (event.kind !== SelfEventKind.Lost) continue;
      this.lostNow.set(event.unitId, {
        speed: this.unitHandles.has(event.unitId) ? this.motion.speedOf(event.unitId) : 0,
        heading: this.headings.get(event.unitId) ?? 0,
      });
    }
  }

  /**
   * An own entity has left the lists. One the server says was lost stays as a wreck, its
   * model drawn two seconds more from where it was (hullWreck.ts, #2259). One that merely
   * left is dropped as before, and so is a site or a hull whose model is not built yet: a
   * flat sprite has nothing to keep. No hit's spray is thrown for a loss: the owner picked
   * the hull going dark over the spray, and the frames picked from show only its trail.
   *
   * At High alone, by the owner's call of 28 December 2026: the look is in development, and
   * Low does not move for one. There a lost entity leaves between two frames, as it always
   * did, and the probe still says where.
   */
  private loseHandle(group: Group, handle: EntityHandle, id: number): void {
    const way = this.lostNow.get(id);
    const model = handle.mesh.visible ? null : handle.model;
    if (way !== undefined) {
      const at = model === null ? handle.mesh.position : model.root.position;
      this.lastLossAt = { x: at.x, z: at.z, depthM: -at.y / DEPTH_VISUAL_M_PER_M };
    }
    if (way === undefined || model === null || !this.high.on) {
      this.dropHandle(group, handle);
      return;
    }
    // Its sprite, plumb line and shadow go now; the model is the wreck's until it is gone.
    group.remove(handle.mesh);
    this.cues.release(handle.cue);
    const at = model.root.position;
    this.hits.setPalette(FACTION_PALETTE[this.faction].glow);
    this.wrecks.start(
      {
        model,
        x: at.x,
        y: at.y,
        z: at.z,
        // As drawn, which for a hull is the bow the server held and for a building none.
        yaw: -model.root.rotation.y,
        roll: model.root.rotation.x,
        pitch: -model.root.rotation.z,
        vx: Math.cos(way.heading) * way.speed,
        vz: Math.sin(way.heading) * way.speed,
        radiusM: 0.5 * this.drawScale * model.lengthM,
        scale: this.drawScale,
        stands: handle.stands,
        rest: handle.restGlow,
        side: id % 2 === 0 ? 1 : -1,
      },
      performance.now()
    );
  }

  /** Remove everything one entity put in the scene. */
  private dropHandle(group: Group, handle: EntityHandle): void {
    group.remove(handle.mesh);
    this.cues.release(handle.cue);
    if (handle.model !== null) this.models.detach(handle.model);
  }

  /**
   * Build or update one own entity: the approved model once it is loaded, the
   * flat baked sprite until then (and for kinds that have none), plus the
   * plumb line and ground shadow either way.
   *
   * Rung 7, agents (docs/map-visuals.md §5): own hulls and structures, with
   * the cues placed alongside them. A lit model, or its baked sprite, lands on
   * a pixel by the lights, the texture and the view, so the ladder cannot
   * weigh it without a GPU; §10 says so.
   */
  private syncEntity(
    handles: Map<number, EntityHandle>,
    group: Group,
    id: number,
    spec: EntitySpec
  ): void {
    if (spec.canvas === null && spec.modelDesc === null) return;
    let handle = handles.get(id);
    if (handle === undefined) {
      const mesh = new Mesh(
        new PlaneGeometry(1, 1),
        new MeshBasicMaterial({
          toneMapped: false,
          transparent: true,
          side: DoubleSide,
          depthWrite: false,
          // The clear margin round the hull draws nothing, so that it takes no
          // lamp's mark back either (`coverLamps`, below). A harder cut would
          // spare the lamps seen through the soft rim, and would move the rim.
          alphaTest: 1 / 255,
          // Multiplies the baked map down onto the lit scene's register.
          color: new Color().setScalar(SPRITE_REGISTER),
        })
      );
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = -Math.PI / 2;
      group.add(mesh);
      handle = {
        mesh,
        cue: this.cues.allocate(),
        shadowRadius: 0,
        own: spec.contact !== true,
        planKey: '',
        spriteKey: '',
        widthM: 0,
        heightM: 0,
        model: null,
        modelKey: '',
        stands: spec.stands,
        drawnX: 0,
        drawnY: 0,
        drawnZ: 0,
        restGlow: 1,
        scaled: spec.scaled ?? true,
      };
      handles.set(id, handle);
      this.sceneGrew = true;
    }

    // The model path: swap in the approved mesh the moment its template is
    // ready. A construction site passes modelDesc null and stays schematic
    // (gate 1's scaffold register) until commissioned.
    // At High an own model draws from a template of its own, whose cladding
    // the world pass lights (rosterModels.ts `highVariant`), so that is part
    // of the key: a quality switch swaps a model the next time it is placed,
    // and the one it had keeps drawing until the other is built. A contact's
    // keeps Low's template (`EntitySpec.contact`).
    const lit = spec.modelDesc !== null && highVariant(this.high.on, spec.contact !== true);
    const modelKey = lit ? `${spec.modelCacheKey}:high` : spec.modelCacheKey;
    if (spec.modelDesc !== null && handle.modelKey !== modelKey) {
      const instance = rosterModelInstance(spec.modelDesc, this.look, lit);
      if (instance !== null) {
        if (handle.model !== null) this.models.detach(handle.model);
        handle.model = instance;
        handle.modelKey = modelKey;
        handle.planKey = slugFor(spec.modelDesc);
        this.models.attach(instance);
        this.sceneGrew = true;
      }
    } else if (spec.modelDesc === null && handle.model !== null) {
      this.models.detach(handle.model);
      handle.model = null;
      handle.modelKey = '';
    }
    const model = spec.modelDesc === null ? null : handle.model;
    handle.mesh.visible = model === null;

    if (handle.spriteKey !== spec.spriteKey && spec.canvas !== null) {
      const material = handle.mesh.material as MeshBasicMaterial;
      material.map = this.spriteTexture(spec.spriteKey, spec.canvas);
      material.needsUpdate = true;
      handle.spriteKey = spec.spriteKey;
      handle.widthM = spec.sizeM.widthM;
      handle.heightM = spec.sizeM.heightM;
    }

    // The far-zoom readability scale (readability.ts, docs/art-direction.md).
    // Render-only: it multiplies what draws the hull and nothing that measures
    // it. Applied here rather than at texture-swap time because it moves with
    // the dolly, not with the entity.
    const draw = handle.scaled ? this.drawScale : 1;
    handle.mesh.scale.set(handle.widthM * draw, handle.heightM * draw, 1);

    if (model !== null) {
      model.root.scale.setScalar(model.baseScale * draw);
      // Loudness is the lights, not how solid a hull is drawn: live SIG swings
      // the lamps around the intake-approved resting strength (gate 3), and
      // the Consortium's paint they light with them (#2309), so a hull running
      // silent goes dark instead of translucent.
      applyLiveGlow(model, spec.liveSig, spec.restSig);
      handle.restGlow = model.glow;
    } else {
      const material = handle.mesh.material as MeshBasicMaterial;
      material.opacity = spec.dimmed ? 0.45 : 1;
      // At full strength a sprite hides the lamps behind it, and it blends, so
      // it draws after them and takes their marks back, as a closed roof does.
      coverLamps(material, !spec.dimmed);
    }
    handle.shadowRadius =
      draw *
      (model !== null
        ? Math.max(model.lengthM, model.beamM) * 0.4
        : Math.max(handle.widthM, handle.heightM) * 0.35);

    this.placeHandle(handle, spec.x, spec.z, spec.depthM, spec.yaw, spec.attitude);
  }

  /**
   * Put an entity's hull, plumb and shadow where it is. Split from the sync
   * because own hulls move between snapshots (#429): this runs per frame for
   * a hull with ground still to cover, and it must cost only what a move costs
   * — no texture lookups, no glow, nothing allocated.
   */
  private placeHandle(
    handle: EntityHandle,
    xM: number,
    zM: number,
    depthM: number,
    yaw: number,
    attitude?: Attitude
  ): void {
    // A hull stands beside a wall drawn over it, with everything here (#2453). A
    // structure stands on its ground, where its marks are laid too.
    WATER_AT.x = xM;
    WATER_AT.y = zM;
    if (!handle.stands) this.drawnInWater(xM, zM, depthM, WATER_AT);
    const { x, y: z } = WATER_AT;
    handle.drawnX = x;
    handle.drawnZ = z;
    const draw = handle.scaled ? this.drawScale : 1;
    // The sync hides the sprite exactly when the model is showing.
    const model = handle.mesh.visible ? null : handle.model;
    const y = depthToWorldY(depthM);
    const groundY = handle.stands ? this.drawnYAt(x, z) : this.groundUnderY(x, z);
    // The clearance rides the scale: a bottomed hull drawn four times over
    // would otherwise bury half its own height in the seabed at survey zoom.
    const hullY = Math.max(y, groundY + 4 * draw);
    if (model !== null) {
      const modelY = handle.stands ? standingY(model.groundM, draw, y, groundY) : hullY;
      model.root.position.set(x, modelY, z);
      handle.drawnY = modelY;
      // Yaw outermost, then pitch about the beam, then roll about the keel:
      // the bow is the root's +X, so +Z rotation would lift it and a dive's
      // positive pitch is negated (#1507). A sprite stays flat on the chart.
      model.root.rotation.set(attitude?.roll ?? 0, -yaw, -(attitude?.pitch ?? 0), 'YZX');
      // Its slot in the batch, scale and glow included: the sync sets those
      // before it places, so this is the one write either path needs.
      this.models.place(model);
    } else {
      handle.mesh.position.set(x, hullY, z);
      handle.mesh.rotation.y = -yaw;
      handle.drawnY = hullY;
    }

    // The plumb line and ground shadow are what make the water column
    // readable: a hull's height above its own shadow *is* its depth. The
    // interface voice (cyan), because depth here is information, not threat.
    // The plumb is never scaled — its length is the depth, and a scaled plumb
    // would be the one place this factor told a lie. The shadow is, because a
    // true-scale shadow under an exaggerated hull reads as the wrong depth.
    // Both are placed on every look; the study's plumbs are kept undrawn.
    this.cues.setPlumb(handle.cue, x, y, groundY + 1, z);
    // At High an own entity's shadow is its hull's own shape, laid from what is
    // placed here (`layGroundShadows`), so its disc draws nothing.
    const disc = this.groundShadows !== null && handle.own ? 0 : handle.shadowRadius;
    this.cues.setShadow(handle.cue, x, groundY + 2, z, disc);
  }

  /**
   * The per-frame half of the sync: own hulls only, positions only. Runs
   * while any hull still has ground to cover before the next Echo tick.
   */
  private placeUnits(nowMs: number): void {
    for (const unit of this.units) {
      const handle = this.unitHandles.get(unit.id);
      if (handle === undefined) continue;
      const at = this.motion.at(unit, nowMs, this.drawn);
      const lean = this.motion.attitude(unit.id, nowMs, this.lean);
      this.placeHandle(handle, at.x, at.y, at.depth, this.headings.get(unit.id) ?? 0, lean);
    }
    this.syncWakes(nowMs);
  }

  /**
   * Every own hull's wake, from where its hull was just placed: runs after
   * the entity sync and after each per-frame placement, so a hull sheds its
   * bubbles from the stern it is drawn with. Strength is live SIG on gate 3's
   * curve, zero for a hull holding still or with its engine cut (hullWake.ts).
   */
  private syncWakes(nowMs: number): void {
    const draw = this.drawScale;
    let n = 0;
    for (const unit of this.units) {
      const handle = this.unitHandles.get(unit.id);
      if (handle === undefined) continue;
      const speedMps = this.motion.speedOf(unit.id);
      const strength = wakeStrength(unit.sig, speedMps, unit.engineOff);
      if (strength <= 0) continue;
      const source = (this.wakeSources[n] ??= {
        id: 0,
        x: 0,
        y: 0,
        z: 0,
        heading: 0,
        speedMps: 0,
        sternM: 0,
        strength: 0,
      });
      source.id = unit.id;
      source.x = handle.drawnX;
      source.y = handle.drawnY;
      source.z = handle.drawnZ;
      source.heading = this.headings.get(unit.id) ?? 0;
      source.speedMps = speedMps;
      source.sternM = 0.5 * draw * (handle.model?.lengthM ?? handle.widthM);
      source.strength = strength;
      n++;
    }
    this.wake.setPalette(FACTION_PALETTE[this.faction].glow);
    this.wake.sync(this.wakeSources, n, draw, nowMs);
  }

  /**
   * Record which own harvesters dredged over the last tick: cargo up between
   * the readings before and after it. Held until the next snapshot, so the
   * plume runs for the whole tick the dredge bit in.
   */
  private markDredging(next: readonly OwnUnit[]): void {
    this.dredging.clear();
    for (const unit of next) {
      if (unit.cargo === undefined) continue;
      const was = this.units.find((u) => u.id === unit.id);
      const strength = plumeStrength(was?.cargo, unit);
      if (strength > 0) this.dredging.set(unit.id, strength);
    }
  }

  /**
   * Every standing chimney's mouth on the session's map, world metres, in
   * placement order: the probe's. A capture picks the one its target names,
   * since the first is not the nearest to anything (#2211). It follows the
   * public terrain, the graphics quality and which models have loaded, never
   * the match, so the list tells a player nothing.
   */
  private ventPlumeSites(): { x: number; z: number; depthM: number }[] {
    return this.environment.ventSites.map((site) => ({
      x: site.xM,
      z: site.yM,
      depthM: -site.y / DEPTH_VISUAL_M_PER_M,
    }));
  }

  /**
   * This frame's searchlights, from model-backed own hulls and the drawn
   * fixtures of commissioned own structures. A track's model is never
   * read here (docs/art-direction.md, limit 2).
   * Per frame, before the world pass, since a hull glides between snapshots.
   */
  private aimSearchlights(): void {
    const terrain = this.terrain;
    const hulls = this.searchHulls;
    hulls.length = 0;
    const structures = this.searchStructures;
    structures.length = 0;
    if (terrain === null || this.searchGround === null) {
      this.searchReading = { lights: [] };
      setSearchlights([], null);
      return;
    }
    for (const unit of this.units) {
      const handle = this.unitHandles.get(unit.id);
      const model = handle?.model ?? null;
      // A hull still drawn as its sprite has no lamp to throw a beam from
      // yet, and neither has one on the template Low draws.
      if (handle === undefined || model === null || handle.mesh.visible) continue;
      const drawn = model.template.hullLamps;
      if (drawn === null) continue;
      // Each lamp where its instance draws it: the root holds the model's
      // canonical scale, the dolly's readability scale and its heading.
      const seats: SearchlightHull['seats'] = {};
      for (const lamp of HULL_LAMPS) {
        const seat = drawn[lamp];
        if (seat !== undefined) seats[lamp] = model.root.localToWorld(seat.clone());
      }
      hulls.push({
        id: unit.id,
        x: model.root.position.x,
        z: model.root.position.z,
        heading: this.headings.get(unit.id) ?? 0,
        sig: unit.sig,
        lamps: hullLamps(unit.kind),
        work: isWorkLit(unit.kind),
        seats,
        caster: model.caster,
        // The housing is drawn at the model's scale, so it is measured there.
        fittingM: (HIGH_GRAPHICS.LAMPS.FITTING_M * model.root.scale.x) / model.baseScale,
      });
    }
    for (const structure of this.structures) {
      const handle = this.structureHandles.get(structure.id);
      if (!handle || handle.mesh.visible || !handle.model || structure.buildProgress < 1) continue;
      const model = handle.model;
      const seat = model.template.structureLamp;
      if (!seat) continue;
      // Copy the template seat: the root includes its canonical scale, the
      // dolly's readability scale and the height on which this instance stands.
      const at = model.root.localToWorld(seat.clone());
      structures.push({
        id: structure.id,
        sig: structure.sig,
        x: model.root.position.x,
        z: model.root.position.z,
        at,
      });
    }
    const { lights } = searchlightsOf(
      hulls,
      FACTION_PALETTE[this.faction].glow,
      { x: this.target.x, z: this.target.z },
      (x, z) => this.drawnYAt(x, z),
      structures
    );
    this.searchReading = { lights };
    setSearchlights(
      lights,
      this.searchGroundShadow ? this.searchGround : NO_GROUND,
      terrain.cols * terrain.cellM,
      terrain.rows * terrain.cellM
    );
  }

  /**
   * Leave on the casters' layer what one beam's lamp can see: every own
   * model with a part in its cone, by a sphere about the model as it is
   * drawn. The hull that throws the beam is one, since its lamp stands on it
   * (#2185), and so is a yard whose gantry or dock lip stands before its
   * lamp. A pass then costs the triangles of what can shadow something, and
   * nothing of the rest of the fleet.
   */
  private castersFor(light: Searchlight): void {
    this.environment.casters.aim(light);
    this.models.casting((instance) => {
      // A model is centred on its box, a structure too, and its template
      // holds the sphere about its root that box fits in (`Template.boundM`).
      const scale = instance.root.scale.x / instance.baseScale;
      return castSees(light, instance.root.position, instance.boundM * scale);
    });
  }

  /** The first dredging harvester's position, world metres, or null: the probe's. */
  private plumeAt(): { x: number; z: number; depthM: number } | null {
    for (const id of this.dredging.keys()) {
      const unit = this.units.find((u) => u.id === id);
      if (unit !== undefined) return { x: unit.x, z: unit.y, depthM: unit.depth };
    }
    return null;
  }

  /**
   * Every dredging harvester's plume, stirred at the keel it is drawn with:
   * per frame, after every placement, since a harvester holding over its
   * node is not gliding and nothing else would place it (siltPlume.ts).
   */
  private syncPlumes(nowMs: number): void {
    const draw = this.drawScale;
    let n = 0;
    for (const [id, strength] of this.dredging) {
      const handle = this.unitHandles.get(id);
      if (handle === undefined) continue;
      const source = (this.plumeSources[n] ??= { id: 0, x: 0, y: 0, z: 0, strength: 0 });
      source.id = id;
      source.x = handle.drawnX;
      source.y = handle.drawnY - 0.5 * draw * (handle.model?.heightM ?? 0);
      source.z = handle.drawnZ;
      source.strength = strength;
      n++;
    }
    this.plume.sync(this.plumeSources, n, draw, nowMs);
    this.workLights.setPalette(FACTION_PALETTE[this.faction].glow);
    this.workLights.sync(this.plumeSources, n, draw, nowMs);
  }

  /**
   * The HP each entity named by a `Damaged` held before this snapshot, or
   * null when nothing was hit. Own entities only: the event names nothing
   * else, and an id the old arrays do not hold reads NaN (nothing measured).
   */
  private hpBeforeHits(snapshot: EchoSnapshot): Map<number, number> | null {
    let struck: Map<number, number> | null = null;
    for (const event of snapshot.selfEvents) {
      if (event.kind !== SelfEventKind.Damaged) continue;
      struck ??= new Map();
      if (struck.has(event.unitId)) continue;
      const was =
        this.units.find((u) => u.id === event.unitId) ??
        this.structures.find((s) => s.id === event.unitId);
      struck.set(event.unitId, was?.hp ?? NaN);
    }
    return struck;
  }

  /**
   * One hit per struck entity this tick, however many blows landed in it:
   * the HP lost is one number a tick, so it cannot be split between them.
   * Thrown from where the entity is drawn, so the spray leaves the hull the
   * player sees. An entity gone with the blow gets none: what a loss shows is
   * `loseHandle`'s.
   */
  private throwHits(struck: Map<number, number>): void {
    const now = performance.now();
    this.hits.setPalette(FACTION_PALETTE[this.faction].glow);
    for (const [id, was] of struck) {
      const entity =
        this.units.find((u) => u.id === id) ?? this.structures.find((s) => s.id === id);
      const handle = this.unitHandles.get(id) ?? this.structureHandles.get(id);
      if (entity === undefined || handle === undefined) continue;
      const at = handle.mesh.visible ? handle.mesh.position : handle.model!.root.position;
      const strength = hitStrength(was - entity.hp, entity.maxHp);
      // A structure has no way on; a hull's is its glide and its heading.
      const speed = this.unitHandles.has(id) ? this.motion.speedOf(id) : 0;
      const heading = this.headings.get(id) ?? 0;
      this.hits.hit(
        id,
        at.x,
        at.y,
        at.z,
        strength,
        0.5 * this.drawScale * (handle.model?.lengthM ?? handle.widthM),
        now,
        Math.cos(heading) * speed,
        Math.sin(heading) * speed
      );
      this.lastHitAt = { x: at.x, z: at.z, depthM: entity.depth };
    }
  }

  /**
   * A hit's flash on the struck entity's lamps: gate 3's factor lifted toward
   * its ceiling and back (hullHit.ts). A flash that has run out writes the
   * resting factor once, so the lamps land where the sync left them.
   */
  private flashLamps(nowMs: number): void {
    this.hits.eachFlash(nowMs, (id, level) => {
      const handle = this.unitHandles.get(id) ?? this.structureHandles.get(id);
      const model = handle?.model;
      if (handle === undefined || model == null || handle.mesh.visible) return;
      model.glow = flashedGlow(handle.restGlow, level);
      this.models.place(model);
    });
  }

  /**
   * One muzzle effect per `Fired`, from where the gun is drawn, on the
   * bearing the server says it fired (gunFire.ts). A siege hull also kicks.
   * A gun gone with the tick is not drawn, and gets none. A shot at a target
   * shown at less than Bearing carries no bearing (#1511): a hull's flash
   * then leaves along its own heading, and a turret, which has none, flashes
   * all round.
   */
  private fireGuns(snapshot: EchoSnapshot): void {
    let now = -1;
    for (const event of snapshot.selfEvents) {
      if (event.kind !== SelfEventKind.Fired) continue;
      const unit = this.units.find((u) => u.id === event.unitId);
      const entity = unit ?? this.structures.find((s) => s.id === event.unitId);
      const handle = this.unitHandles.get(event.unitId) ?? this.structureHandles.get(event.unitId);
      if (entity === undefined || handle === undefined) continue;
      if (now < 0) {
        now = performance.now();
        this.gunFire.setPalette(FACTION_PALETTE[this.faction].glow);
      }
      const at = handle.mesh.visible ? handle.mesh.position : handle.model!.root.position;
      const bearing =
        event.bearing ?? (unit !== undefined ? (this.headings.get(unit.id) ?? 0) : null);
      this.gunFire.fire(
        event.unitId,
        at.x,
        at.y,
        at.z,
        bearing,
        0.5 * this.drawScale * (handle.model?.lengthM ?? handle.widthM),
        now,
        unit !== undefined && isSiegeHull(unit.kind)
      );
      this.lastShotAt = { x: at.x, z: at.z, depthM: entity.depth };
    }
  }

  /**
   * A siege hull's recoil: placed where its glide puts it, thrown astern of
   * the bearing it fired on (gunFire.ts). After every other placement this
   * frame, so the kick is not overwritten, and once more at zero when it has
   * settled, so the hull lands where the glide left it.
   */
  private kickRecoils(nowMs: number): void {
    this.gunFire.eachRecoil(nowMs, (id, dx, dz) => {
      const unit = this.units.find((u) => u.id === id);
      const handle = this.unitHandles.get(id);
      if (unit === undefined || handle === undefined) return;
      const at = this.motion.at(unit, nowMs, this.drawn);
      const lean = this.motion.attitude(id, nowMs, this.lean);
      this.placeHandle(handle, at.x + dx, at.y + dz, at.depth, this.headings.get(id) ?? 0, lean);
    });
  }

  /**
   * The room's resource fields, stood as ore on the ground (#1555). They
   * arrive on their own message after the terrain, so a ground already
   * standing is re-dressed now; one not yet standing picks them up when it
   * is. The opt-in study chooses its own placements and stands no field
   * and raises no haze.
   */
  setNodes(nodes: readonly ResourceNodeInfo[]): void {
    this.environment.setFields(nodes);
    if (this.terrain !== null && this.dreamCover === null) this.rebuildDressing();
  }

  /**
   * The live Tier-4 tracks this frame, from the chart (#1531, #1539). A track
   * earns its hull — "full resolution: exact unit, health, facing"
   * (docs/systems-echo.md §4) — and here that is the roster model, as an own
   * hull's or structure's is. The chart decides which contacts qualify
   * (`contactFidelity`) and calls this every frame; an unchanged set costs
   * one comparison.
   */
  setTracks(tracks: readonly Track[]): void {
    if (sameTracks(this.tracks, tracks)) return;
    this.tracks = tracks.map((t) => ({ ...t }));
    if (this.renderer === null || this.terrain === null) return;
    this.syncTracks();
    this.linkGrown();
  }

  /** Link what a sync has grown the scene by before any frame draws it (`precompile`). */
  private linkGrown(): void {
    if (!this.sceneGrew) return;
    this.sceneGrew = false;
    this.precompile();
  }

  /**
   * Each track's model, where the track says it is. No glide: a track moves
   * when the Echo Layer resolves it again, exactly as the chart's mark does,
   * so the model never claims a position between two returns. Lamps at their
   * intake-approved rest: a Tier-4 payload carries no SIG, and glow is
   * loudness (gate 3), so the hull shows no loudness it was not heard at.
   *
   * A structure stands on its depth, unrotated, as an own one does. The
   * payload says nothing of its build progress, so a site at Tier 4 stands as
   * the finished model: it claims a building, never a fact the Echo Layer
   * did not send.
   */
  private syncTracks(): void {
    const live = new Set(this.tracks.map((t) => t.id));
    for (const [id, handle] of this.trackHandles) {
      if (!live.has(id)) {
        this.dropHandle(this.trackGroup, handle);
        this.trackHandles.delete(id);
      }
    }
    for (const track of this.tracks) {
      const where = {
        x: track.x,
        z: track.y,
        depthM: track.depth,
        dimmed: false,
        scaled: false,
        contact: true,
      };
      if (track.kind !== undefined) {
        const key = `unit:${track.kind}:${track.faction}:${ACTIVE_PALETTE.name}`;
        const restSig = statsFor(track.kind).sigIdle;
        this.syncEntity(this.trackHandles, this.trackGroup, track.id, {
          ...where,
          spriteKey: key,
          canvas: hullSpriteCanvas(track.kind, track.faction),
          sizeM: hullSpriteSizeM(track.kind, track.faction),
          yaw: track.heading,
          modelDesc: { unit: track.kind, faction: track.faction },
          modelCacheKey: key,
          liveSig: restSig,
          restSig,
          stands: false,
        });
      } else if (track.structure !== undefined) {
        const key = `structure:${track.structure}:${track.faction}:${ACTIVE_PALETTE.name}`;
        const restSig = structureStatsFor(track.structure).sigIdle;
        this.syncEntity(this.trackHandles, this.trackGroup, track.id, {
          ...where,
          spriteKey: key,
          canvas: structureSpriteCanvas(track.structure, track.faction),
          sizeM: structureSpriteSizeM(track.structure, track.faction),
          yaw: 0,
          modelDesc: { structure: track.structure, faction: track.faction },
          modelCacheKey: key,
          liveSig: restSig,
          restSig,
          stands: true,
        });
      }
    }
  }

  private syncEntities(): void {
    if (this.terrain === null) return;
    this.openRoofs();

    // Liveness by set, not by scan (#432): `some` per handle was quadratic.
    const liveUnits = new Set(this.units.map((u) => u.id));
    for (const [id, handle] of this.unitHandles) {
      if (!liveUnits.has(id)) {
        this.loseHandle(this.unitGroup, handle, id);
        this.unitHandles.delete(id);
      }
    }
    const now = performance.now();
    for (const unit of this.units) {
      // Between ticks, not at the last one (#429): a sync that lands mid-glide
      // — a zoom, a snapshot — must not yank the hull to the newest sample
      // and back.
      const at = this.motion.at(unit, now, this.drawn);
      this.syncEntity(this.unitHandles, this.unitGroup, unit.id, {
        spriteKey: `unit:${unit.kind}:${this.faction}:${ACTIVE_PALETTE.name}`,
        canvas: hullSpriteCanvas(unit.kind, this.faction),
        sizeM: hullSpriteSizeM(unit.kind, this.faction),
        x: at.x,
        z: at.y,
        depthM: at.depth,
        yaw: this.headings.get(unit.id) ?? 0,
        attitude: this.motion.attitude(unit.id, now, this.lean),
        dimmed: unit.silentRunning,
        modelDesc: { unit: unit.kind, faction: this.faction },
        modelCacheKey: `unit:${unit.kind}:${this.faction}:${ACTIVE_PALETTE.name}`,
        liveSig: unit.sig,
        restSig: statsFor(unit.kind).sigIdle,
        stands: false,
      });
    }
    this.syncWakes(now);

    const liveStructures = new Set(this.structures.map((s) => s.id));
    for (const [id, handle] of this.structureHandles) {
      if (!liveStructures.has(id)) {
        this.loseHandle(this.structureGroup, handle, id);
        this.structureHandles.delete(id);
      }
    }
    for (const structure of this.structures) {
      // A construction site keeps the schematic sprite until commissioned —
      // gate 1's scaffold register — and takes its approved model only at
      // buildProgress 1, exactly when the chart swapped in its baked sprite.
      const commissioned = structure.buildProgress >= 1;
      this.syncEntity(this.structureHandles, this.structureGroup, structure.id, {
        spriteKey: `structure:${structure.kind}:${this.faction}:${ACTIVE_PALETTE.name}`,
        canvas: structureSpriteCanvas(structure.kind, this.faction),
        sizeM: structureSpriteSizeM(structure.kind, this.faction),
        x: structure.x,
        z: structure.y,
        depthM: structure.depth,
        yaw: 0,
        dimmed: !commissioned,
        modelDesc: commissioned ? { structure: structure.kind, faction: this.faction } : null,
        modelCacheKey: commissioned
          ? `structure:${structure.kind}:${this.faction}:${ACTIVE_PALETTE.name}`
          : '',
        liveSig: structure.sig,
        restSig: structureStatsFor(structure.kind).sigIdle,
        stands: true,
      });
    }
    this.syncTracks();
    this.syncOrdnance(now);
    this.linkGrown();
  }

  /**
   * The player's own ordnance, drawn where it is between ticks. Runs with
   * the entity sync (a zoom, a snapshot) and per frame while anything moves.
   * Rung 7, agents (docs/map-visuals.md §5). A lit body with a lamp, so the
   * ladder cannot weigh it without a GPU; §10 says so.
   */
  private syncOrdnance(nowMs: number): void {
    const ink = FACTION_PALETTE[this.faction];
    this.ordnanceLayer.setPalette(ink.primary, ink.glow);
    this.ordnanceLayer.sync(
      // At High a piece that has gone off gives way to its blast (ownBlast.ts).
      // Low goes on drawing it, its lamp at full, for as long as it is listed.
      this.high.on ? this.ordnance.filter((item) => !hasGoneOff(item)) : this.ordnance,
      (item) => {
        const at = this.ordnanceMotion.at(item, nowMs, this.drawn);
        this.drawnInWater(at.x, at.y, at.depth, at);
        return {
          x: at.x,
          z: at.y,
          worldY: depthToWorldY(at.depth),
          groundY: this.groundUnderY(at.x, at.y),
        };
      },
      this.drawScale,
      nowMs
    );
  }

  /**
   * Start a blast for each own mine and depth charge that has gone off since the
   * last snapshot (ownBlast.ts), at High alone. Where the piece itself would be
   * drawn, so it goes off out of the mesh the player was watching: beside a wall
   * that is drawn over it, and clear of the ground.
   */
  private hearBlasts(ordnance: readonly OwnOrdnance[], nowMs: number): void {
    const place = (item: OwnOrdnance) => {
      const at = this.drawnInWater(item.x, item.y, item.depth, { x: 0, y: 0 });
      this.displayShadeAt(at.x, at.y, this.veilColor);
      return {
        x: at.x,
        y: Math.max(depthToWorldY(item.depth), this.groundUnderY(at.x, at.y) + 2 * this.drawScale),
        z: at.y,
        shade: (this.veilColor.r + this.veilColor.g + this.veilColor.b) / 3,
      };
    };
    this.blasts.hear(ordnance, nowMs, this.high.on ? place : null, (x, z) =>
      this.groundUnderY(x, z)
    );
  }

  private mapDiagonal(): number {
    const terrain = this.terrain;
    if (terrain === null) return 8000;
    return Math.hypot(terrain.cols * terrain.cellM, terrain.rows * terrain.cellM);
  }

  /**
   * The rectangle the focus is held in: the mission's, or, in a placed view
   * holding no session's ground, the atlas frame in this view's metres (§7.4
   * rule 1, "on the campaign overview"). A return's ground is still drawn
   * while the board travels back (§7.6 step 4), but the session is over, so
   * the atlas holds the focus then too: the board's frame lies off every map
   * but the pilot's, and the mission's rectangle would stop the travel at its
   * edge (#1598). Null for a view drawn alone with no ground yet.
   */
  private focusRect(): PlanRect | null {
    const rect = this.missionRect();
    if (this.worldRegion === null) return rect;
    if (rect !== null && !this.groundLeaving) return rect;
    return {
      x: -this.worldRegion.x,
      y: -this.worldRegion.y,
      widthM: WORLD.ATLAS_WIDTH_M,
      heightM: WORLD.ATLAS_HEIGHT_M,
    };
  }

  private clampTarget(): void {
    const rect = this.focusRect();
    if (rect === null) return;
    // §7.4 rule 1, the one rectangle the focus, the fade and a refused click
    // share: every verb that moves the focus ends here.
    const held = clampToRect(rect, { x: this.target.x, y: this.target.z });
    this.target.x = held.x;
    this.target.z = held.y;
    // The focus stays in water (docs/free-camera.md §4). Re-clamped on every
    // pan, not only when the player moves it: a focus held at 900 m that pans
    // onto a 400 m plateau is asking to sit inside rock, and the answer is the
    // same one terrain gives a hull — the ground raises it.
    if (this.focusDepthM !== null) {
      const seabed = this.drawnDepthAt(this.target.x, this.target.z);
      this.focusDepthM = Math.min(seabed, Math.max(0, this.focusDepthM));
    }
  }

  /**
   * The focus's world height: the seabed under it, or the depth it was moved
   * to. `null` means the ground, and has to be resolved per read rather than
   * cached, because the ground moves under a pan.
   */
  private focusY(): number {
    return this.focusDepthM === null
      ? this.drawnYAt(this.target.x, this.target.z)
      : depthToWorldY(this.focusDepthM);
  }

  // ----------------------------------------------------------------- frame

  private applyCamera(): void {
    if (this.flight) {
      this.camera.position.copy(this.flightEye);
      this.camera.quaternion.copy(this.flightOrientation);
      this.blendModes();
      this.restEye.copy(this.camera.position);
    } else {
      // A dolly out, a pan or a turn can bring a low eye down to the ground too.
      this.pitch = this.clearTilt(this.pitch);
      const look = LOOK_TMP.set(this.target.x, this.focusY(), this.target.z);
      const reach = Math.cos(this.pitch) * this.distance;
      // yaw 0 puts the eye south of the focus looking north. That was the whole
      // rig once (the viewport and the scope had to agree on north); it is now
      // just where the dial starts, and the scope's camera box carries the
      // agreement instead — docs/free-camera.md §5.
      const eyeX = look.x + Math.sin(this.yaw) * reach;
      const eyeZ = look.z + Math.cos(this.yaw) * reach;
      let eyeY = look.y + Math.sin(this.pitch) * this.distance;

      // The rig's one hard clamp (§4). The eye is raised rather than the dolly
      // shortened: the player keeps the framing they asked for, and the camera
      // keeps looking at the thing they pointed it at — a shortened dolly would
      // silently zoom them in every time they swung past a ridge.
      const floorY = this.drawnYAt(eyeX, eyeZ) + EYE_CLEARANCE_M * DEPTH_VISUAL_M_PER_M;
      if (eyeY < floorY) eyeY = floorY;

      this.camera.position.set(eyeX, eyeY, eyeZ);
      this.camera.lookAt(look);
      this.blendModes();
      this.restEye.copy(this.camera.position);
      this.applySway();
    }
    this.camera.updateMatrixWorld();
    const camera = this.camera;
    if (
      camera.matrixWorld.equals(this.appliedWorld) &&
      camera.projectionMatrix.equals(this.appliedProjection) &&
      this.viewWidth === this.appliedWidth &&
      this.viewHeight === this.appliedHeight
    ) {
      return;
    }
    this.appliedWorld.copy(camera.matrixWorld);
    this.appliedProjection.copy(camera.projectionMatrix);
    this.appliedWidth = this.viewWidth;
    this.appliedHeight = this.viewHeight;
    this.cameraRevision++;
  }

  /**
   * The slow sway (cameraSway.ts), after the aim and never instead of it.
   * `lookAt` has fixed the orientation, and moving the position afterwards
   * leaves it alone, so the sway can only translate: gate 8's rule that an
   * effect may not turn the camera holds by construction.
   *
   * Held in the Dream Loop study too: its ground cover rebuilds whenever the
   * view matrix moves, and a sway that moved it every frame would rebuild
   * every frame and change what the study measures.
   */
  private applySway(): void {
    if (this.swayHeld || this.dreamStudy) return;
    swayAt(this.swayClockMs, SWAY_TMP);
    const frameM = 2 * this.distance * Math.tan(((FOV_DEG / 2) * Math.PI) / 180);
    const quaternion = this.camera.quaternion;
    const right = SWAY_RIGHT.set(1, 0, 0).applyQuaternion(quaternion);
    const up = SWAY_UP.set(0, 1, 0).applyQuaternion(quaternion);
    const eye = this.camera.position;
    eye.addScaledVector(right, SWAY_TMP.right * frameM).addScaledVector(up, SWAY_TMP.up * frameM);
    // A heave that would dip the eye under its clearance is lifted straight
    // up rather than re-aimed: still a translation, and still clear of rock.
    const floorY = this.drawnYAt(eye.x, eye.z) + EYE_CLEARANCE_M * DEPTH_VISUAL_M_PER_M;
    if (eye.y < floorY) eye.y = floorY;
  }

  /**
   * The two water layers that need to know where the camera ended up.
   *
   * Split from the reach at the top of the frame because these need the
   * *applied* camera — the backdrop unprojects through it and the snow wraps
   * its box around the eye — and the eye is not final until the floor clamp
   * in `applyCamera` has had its say.
   *
   * Rung 1, the water: the depth ramp and marine snow (docs/map-visuals.md §5).
   */
  private syncWater(now: number): void {
    // The focus, in metres of depth: the one anchor in the frame that is
    // always in water. `focusY` resolves "on the seabed" against the ground
    // under the focus, so this follows a pan across a trench the way the
    // camera does.
    const focusDepthM = this.flight
      ? -this.camera.position.y / DEPTH_VISUAL_M_PER_M
      : -this.focusY() / DEPTH_VISUAL_M_PER_M;
    this.backdrop.update(this.camera, focusDepthM);
    this.focusDepthNowM = focusDepthM;
    const rect = this.worldRegion === null ? null : this.missionRect();
    if (rect !== null) {
      // Whole at once at High, and until the session's ground goes: the world
      // past the ring is a chart, and is never drawn beside lit water (#2369).
      this.borderStrength = this.high.on
        ? 1
        : stepBorderStrength(
            this.borderStrength,
            this.borderTarget,
            this.borderAt === null ? 0 : now - this.borderAt,
            this.swayHeld
          );
      this.borderAt = now;
      if (this.border !== null) this.border.uBorderStrength.value = this.borderStrength;
      this.snow.setBorder(rect, this.borderStrength);
      if (this.high.on) {
        this.high.setBorder([rect.x, rect.y, rect.widthM, rect.heightM], this.borderStrength);
      }
    }
    // At full strength every overview fragment is the backdrop behind it, so
    // it is not drawn: a mission's frame pays for the world only while the
    // fade is coming in or going out, or before there is one (#1459).
    if (this.overview !== null) {
      this.overview.mesh.visible = this.overview.ready && this.borderStrength < 1;
    }
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const projectionScalePx =
      (this.viewHeight * pixelRatio) / (2 * Math.tan(((FOV_DEG / 2) * Math.PI) / 180));
    this.snow.update(
      now,
      this.camera.position,
      this.flight ? this.camera.position.x : this.target.x,
      this.flight ? this.camera.position.z : this.target.z,
      this.waterReach,
      this.waterDensity,
      projectionScalePx,
      pixelRatio
    );
    // The study's near cloud wraps on the nearest water the eye looks into,
    // in orbit and flight alike (`nearSnowAnchor`): the parallax it is for
    // is the eye's, wherever the focus is.
    if (this.nearSnow !== null) {
      const anchor = this.nearSnowAnchor();
      this.nearSnow.update(
        now,
        this.camera.position,
        anchor.x,
        anchor.z,
        this.waterReach,
        this.waterDensity,
        projectionScalePx,
        pixelRatio,
        this.nearSnowSpreadFloor()
      );
    }
    // Not the water, but it swims in it: the stipple fades with the same
    // reach and sizes its dots on the same projection scale as the snow.
    this.life.update({
      now,
      eye: this.camera.position,
      reachM: this.waterReach,
      waterDensity: this.waterDensity,
      projectionScalePx,
      pixelRatio,
    });
    this.environment.setDecorationFrame({
      now,
      eye: this.camera.position,
      reachM: this.waterReach,
      waterDensity: this.waterDensity,
      projectionScalePx,
      pixelRatio,
    });
  }

  /**
   * Where the study's near cloud wraps, on the plan: the eye itself while it
   * is in the water, and otherwise the point where its sight line enters the
   * water (docs/free-water-slice.md §9, "Water medium", change 2).
   *
   * The column is drawn at 0.22, so the orbit's eye is in the air at every
   * dolly past a few hundred units: at the low pose it is about 680 m up,
   * and a slab wrapped on its plan lies under the frame's lower edge, behind
   * the HUD, where nobody sees it. The nearest water the eye *looks into* is
   * where the sight line crosses the surface, so the cloud wraps there
   * instead, and the two anchors meet as the eye sinks through the surface.
   * It is a world point, not a screen one: between wraps a mote holds still
   * under a pan and the sway, while a zoom, a pitch or a depth change re-sizes
   * the slab (`nearSnowSpreadFloor`), and nothing turns with the projection
   * (docs/free-camera.md §5). A camera in the air looking level or up has no
   * entry and keeps the eye. Worked from `restEye`, the eye before the sway,
   * for the reason given there; the sway translates the eye and never turns
   * it, so the camera's own forward is the rest forward too. The anchor only
   * picks which copies of the lattice are drawn, so it may follow the ground;
   * the slab's side may not (`nearSnowSpreadFloor`).
   */
  private nearSnowAnchor(): { x: number; z: number } {
    const eye = this.restEye;
    if (eye.y <= 0) return { x: eye.x, z: eye.z };
    const forward = this.camera.getWorldDirection(DIR_TMP);
    if (forward.y >= -1e-3) return { x: eye.x, z: eye.z };
    const t = eye.y / -forward.y;
    return { x: eye.x + forward.x * t, z: eye.z + forward.z * t };
  }

  /**
   * The floor on the near slab's side, in world units: the entry distance the
   * sight line would have from the orbit's geometry alone, times
   * `STUDY_SNOW_NEAR_SPREAD_PER_ENTRY_M`.
   *
   * The motes sit on a lattice the side scales about the origin, so every
   * change of side slides every mote, and the side may change only with the
   * player's own zoom, pitch and pinned depth: the far cloud's side follows
   * the dolly the same way, and a frame already moving under the player's
   * hand hides it. The ground may not move it. With the focus on the seabed,
   * `focusY()` is the ground under the focus, so an ordinary pan over relief
   * would re-lattice the cloud mid-pan, radially from the map origin, which
   * states a current; the side is worked out at `STUDY_SNOW_NEAR_SEABED_FOCUS_M`
   * instead, and the anchor alone follows the real entry. A pinned depth is
   * read from `nearSnowDepthM`, the one the player asked for, since the clamp
   * writes the seabed over `focusDepthM` on a pan onto shallower ground. The
   * reference has a cost: off its depth the slab is sized for the wrong
   * height, so over the 1,500 m bowl or the 2,400 m pocket, where the eye is
   * at or under the surface, the cloud at the eye is sparser than the at-eye
   * slab's 420 m side would make it, though still several times the far
   * cloud's density. In flight the side follows the eye's own height, which
   * only the player's hand moves, and is nought while the eye is in the water.
   */
  private nearSnowSpreadFloor(): number {
    let eyeY: number;
    let cot: number;
    if (this.flight) {
      const eye = this.restEye;
      const forward = this.camera.getWorldDirection(DIR_TMP);
      if (eye.y <= 0 || forward.y >= -1e-3) return 0;
      eyeY = eye.y;
      cot = Math.hypot(forward.x, forward.z) / -forward.y;
    } else {
      const focusDepthM = this.nearSnowDepthM ?? STUDY_SNOW_NEAR_SEABED_FOCUS_M;
      eyeY = -focusDepthM * DEPTH_VISUAL_M_PER_M + Math.sin(this.pitch) * this.distance;
      // Level or looking up, the sight line never enters the water from the
      // air: the band reaches below level (#1753).
      if (eyeY <= 0 || this.pitch <= 0) return 0;
      cot = 1 / Math.tan(this.pitch);
    }
    return eyeY * cot * STUDY_SNOW_NEAR_SPREAD_PER_ENTRY_M;
  }

  /** See `cameraRevision`. */
  get viewRevision(): number {
    return this.cameraRevision;
  }

  private resize(): void {
    if (this.renderer === null || this.host === null) return;
    const width = this.host.clientWidth || 1;
    const height = this.host.clientHeight || 1;
    this.viewWidth = width;
    this.viewHeight = height;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.applyCamera();
  }

  private renderFrame(): void {
    const renderer = this.renderer;
    if (renderer === null) return;
    renderer.info.reset();
    const passes: string[] = [];
    const now = performance.now();
    this.connParts.begin(now);
    const frameMs = now - this.lastFrameAt;
    this.lastFrameAt = now;
    // Ignore tab-hidden gaps; a 4-second "frame" is not a frame. The guard
    // asks whether the page actually went hidden, never how long the gap was:
    // it used to drop anything past 500 ms, and on the first real-GPU drive
    // that swallowed a three-second stall in plain view and reported the
    // station's worst frame as 17.7 ms (#286). The two duration series below
    // are measured inside a call a hidden tab never makes, so they need none.
    const hidden = this.hiddenSinceFrame || document.hidden;
    this.hiddenSinceFrame = false;
    if (!hidden) this.frameCost.add(frameMs);

    // How far the water reaches, before anything asks. It follows the dolly
    // (water.ts), so a wheel notch moves it and it is cheapest to settle once
    // a frame rather than to recompute it in each of the four places that
    // read it. The eased camera moves first, so the dolly read here
    // is this frame's.
    this.stepCamera(now);
    this.waterReach = waterReachM(this.distance, this.waterStudy);
    if (this.scene.fog instanceof FogExp2) {
      this.scene.fog.density = fogDensityFor(this.distance, this.waterDensity, this.waterStudy);
    }
    // The column is High's alone (docs/art-direction.md, "The crater from
    // above"): Low's ground and its ink never read it.
    this.waterColumn = this.high.on
      ? waterColumnDensity(this.distance, this.waterDensity, this.waterStudy)
      : 0;
    if (this.inkColumn !== null) this.inkColumn.value = this.waterColumn;
    // The walls' shade comes in on the same knee, by the owner's call (#1950):
    // baked at every camera, it is taken only past the dolly the column is.
    LID_SHADE_UNIFORMS.uLidShade.value =
      this.high.on && this.waterStudy ? lidShadeWeight(this.distance) : 0;
    // The arch study's distance grade breathes with the same dolly (§11).
    if (ARCH_STUDY_ON) setDistanceGrade(this.distance, this.waterDensity);

    // High's pools and volumes hold each family's token in a texture and in
    // instances, so a palette changed mid-match stands them again, once
    // (docs/style-neon-noir.md "Rule 5 in the colour-vision palettes"). Low
    // holds none: its embers read the token on their bucket below, and the
    // layer lays its props' own (environmentLayer.ts `wearWorldLight`).
    // So does a landmark whose model lands, whose lamps are read off it.
    const lampsLanded =
      this.high.on && this.environment.landmarkLamps !== this.landmarkLamps.length;
    if ((lampsLanded || this.worldLightPalette !== ACTIVE_PALETTE.name) && this.terrain !== null) {
      this.standWorldLights(this.terrain);
      this.emberBucket = -1;
    }

    // Ember flicker steps on the 5 Hz sonar bucket, never smoothly — the
    // seabed's one light keeps the register (docs/art-direction.md).
    if (this.embers !== null) {
      const bucket = Math.floor(now / 200);
      if (bucket !== this.emberBucket) {
        this.emberBucket = bucket;
        const colors = this.embers.geometry.getAttribute('color') as BufferAttribute;
        // The active palette's tokens, read on the bucket as a mark's ink is
        // read on its draw (palette.ts): this cloud follows a palette changed
        // mid-match within one step of its own flicker. There is one cloud:
        // a rebuild disposes the last (`dropEmbers`, #1906).
        const ember = EMBER_COLOR.setHex(WORLD_LIGHT.vent);
        LAMP_COLOR.setHex(WORLD_LIGHT.civic);
        const eye = this.camera.position;
        const reach = this.waterReach;
        for (let i = 0; i < this.emberPositions.length; i++) {
          // A vent seen through water nobody is listening to is still a vent,
          // and still the seabed's one light — it just goes as cold as the
          // ground it burns on. An unveiled ember over veiled ground would be
          // the layer that got forgotten (docs/ui-ux.md §4.5).
          //
          // Then the swim: the far vent field fades out with everything else
          // on the seabed rather than staying the one crisp thing at the map
          // edge. Priced here, at 5 Hz, because the ember material is the one
          // thing in the scene the fog chunk must not touch — see
          // `buildEmbers`. The camera moves between buckets and the level does
          // not, which is the same 200 ms the flicker already steps on.
          const at = this.emberPositions[i]!;
          const dx = at.xM - eye.x;
          const dz = at.yM - eye.z;
          const swim = waterTransmittance(Math.hypot(dx, dz), reach);
          // A lamp holds steady (rule 3) at a level under the ember's mean.
          const isEmber = i < this.emberPhases.length;
          const light = isEmber ? ember : LAMP_COLOR;
          const gain = isEmber
            ? EMBER_GAIN * emberFlicker(i, bucket, this.emberPhases[i]!)
            : CIVIC_LAMP_LEVEL;
          const level = gain * swim;
          colors.setXYZ(i, light.r * level, light.g * level, light.b * level);
        }
        colors.needsUpdate = true;
      }
    }

    this.connParts.mark('setup', performance.now());
    // The kelp current: one uniform per bending template, nothing per prop.
    // The chimneys' steam rides the same tick, with the water's reach so a
    // far column swims out as the embers do (ventPlume.ts).
    this.environment.tick(
      now,
      this.waterReach,
      this.decorationTickMs +
        Math.min(1000 / SIM.ECHO_HZ, Math.max(0, now - this.decorationArrivedMs)),
      this.camera.position
    );
    this.syncRock();
    for (const detail of this.drawnDetails()) detail.props.tick(now, this.waterReach);
    this.connParts.mark('decor', performance.now());

    this.swayClockMs = now;
    this.applyCamera();
    if (this.dreamCover !== null && this.terrain !== null) {
      const placements = this.dreamCover.update(this.camera);
      if (placements !== null) {
        this.environment.rebuild(this.terrain, (xM, yM) => this.groundYAt(xM, yM), placements);
      }
    }
    this.syncWater(now);
    this.syncDetail();
    // The readability factor follows the dolly, so it is recomputed on the
    // frame rather than on the 5 Hz snapshot: a wheel zoom must not wait up to
    // 200 ms for the fleet to reach its drawn size. Re-syncing only on an
    // actual change keeps a still camera free.
    const scale = this.flight
      ? 1
      : hullReadabilityScale(groundPxPerM(this.viewHeight, FOV_DEG, this.distance));
    if (Math.abs(scale - this.drawScale) > 1e-3) {
      this.drawScale = scale;
      this.syncEntities();
    } else if (
      this.motion.animating(now) ||
      this.ordnanceMotion.animating(now) ||
      this.rising !== null
    ) {
      // Own hulls and own ordnance glide between Echo ticks (docs/ui-ux.md
      // §12); contacts do not, and the chart owns those. A still fleet costs
      // the frame nothing.
      this.placeUnits(now);
      this.syncOrdnance(now);
      // Nor does a track, but where its place is drawn does while rock comes up
      // over it, and its mark goes there with every frame (`drawnInWater`).
      if (this.rising !== null) {
        this.syncTracks();
        this.linkGrown();
      }
    } else {
      // A launch burst outlives a torpedo that hits inside its 1.5 s, and a
      // wake outlives the run that shed it.
      this.ordnanceLayer.tick(now);
      this.wake.tick(now);
    }
    // After every placement this frame, so a flash lifts the glow the hull
    // was just written with rather than one a placement then overwrites.
    this.flashLamps(now);
    // Before the hits' tick, which places the bubbles a wreck throws this frame.
    this.wrecks.tick(
      now,
      this.drawScale,
      (x, z) => this.groundUnderY(x, z) + 4 * this.drawScale,
      this.reducedMotion
    );
    this.hits.tick(now);
    this.kickRecoils(now);
    this.gunFire.tick(now);
    this.blasts.tick(now, {
      camera: this.camera,
      heightPx: renderer.getContext().drawingBufferHeight,
      scale: this.drawScale,
      reachM:
        this.scene.fog instanceof FogExp2 && this.scene.fog.density > 0
          ? 1 / this.scene.fog.density
          : 0,
      glow: FACTION_PALETTE[this.faction].glow,
    });
    this.syncPlumes(now);
    if (this.dreamLights !== null) {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      this.dreamLights.update(
        this.shownModels(),
        this.camera,
        this.waterReach,
        this.waterDensity,
        (this.viewHeight * pixelRatio) / (2 * Math.tan((FOV_DEG * Math.PI) / 360)),
        pixelRatio,
        this.drawScale
      );
    }
    // Programs still linking (`precompile`): no pass draws, so none waits on
    // them, and the canvas keeps its last frame until they are ready.
    if (this.linkingPrograms(now)) {
      this.heldFrames++;
      this.framePasses = [];
      this.endConnFrame(renderer, now, 'scene');
      return;
    }
    // Every pass of the frame goes inside this bracket, so a pass added later
    // is timed with the rest (gate 6). Ended even if a pass throws: a query
    // left open would stop every later frame from starting its own.
    this.connParts.mark('scene', performance.now());
    if (this.halo.on) this.markLamps(true);
    if (this.queueLoad.steps > 0) {
      // Outside the bracket, and the ledger starts again after it, since
      // nothing else draws before the canvas pass: the load is none of the
      // frame's calls, triangles, passes or GPU time.
      this.queueTimer?.begin();
      this.queueLoad.draw(renderer, this.camera);
      this.queueTimer?.end();
      renderer.info.reset();
    }
    // High's beams are aimed before the frame's clock starts, since whether
    // a lamp looks at all names the frame's first pass.
    let casting = false;
    if (this.high.on) {
      // High: the world layer lit and composited, then the tactical layer
      // over it on the canvas, as Low draws it (highFrame.ts).
      this.enterWorldLayer();
      // The pools are this ground's, and a model's template is the page's.
      const terrain = this.terrain;
      if (this.pools === null || terrain === null) setHullPools(null);
      else setHullPools(this.pools, terrain.cols * terrain.cellM, terrain.rows * terrain.cellM);
      setHullSources(this.sources);
      // The lanterns the layer offered this frame, every one in its slot
      // (lanternSpill.ts; #1861), for the cladding, the bodies and the
      // membranes the world pass is about to draw. The write consumes the
      // frame's list, so a frame that offered none writes the table empty.
      writeLanternSpill();
      this.aimSearchlights();
      this.layGroundShadows();
      this.beamMotes.update(now, searchlightCount());
      casting = this.searchCastShadow && searchlightCount() > 0;
      if (!casting) this.cast.release();
    }
    this.connParts.mark('prep', performance.now());
    // Hidden for the frame's passes only and shown again after them, since
    // each cloud's own update decides whether it stands.
    const hiddenPoints: Points[] = [];
    if (!this.particlesDrawn) {
      this.scene.traverse((node) => {
        if (node instanceof Points && node.visible) {
          node.visible = false;
          hiddenPoints.push(node);
        }
      });
    }
    this.gpuTimer?.begin(!this.high.on ? 'canvas' : casting ? 'high-cast' : 'high-world');
    try {
      if (this.high.on) {
        // What stands in each beam, drawn from its lamp, before anything
        // the beams light is drawn (searchlightCast.ts).
        if (casting) {
          this.cast.render(renderer, this.scene, this.searchReading.lights, (light) =>
            this.castersFor(light)
          );
          this.models.casting(null);
          this.connParts.mark('cast', performance.now());
          passes.push('high-cast');
          this.gpuTimer?.mark('high-world');
        }
        passes.push(
          ...this.high.render(renderer, this.scene, this.camera, {
            focusDepthM: this.focusDepthNowM,
            // The fog's own reach: the dolly's, over the player's density.
            reachM:
              this.scene.fog instanceof FogExp2 && this.scene.fog.density > 0
                ? 1 / this.scene.fog.density
                : 0,
            columnDensity: this.waterColumn,
            dust: this.environment.dust,
            blasts: this.blasts.matter,
          })
        );
      } else {
        renderer.render(this.scene, this.camera);
        passes.push('canvas');
      }
      this.connParts.mark('world', performance.now());
      // A capture reads the canvas before the halo, inside this frame.
      const captured =
        this.haloFrameWaiters.length > 0 && this.halo.on ? readCanvasPixels(renderer) : null;
      this.haloCost = { calls: 0, triangles: 0 };
      if (this.halo.on) {
        // Split, the CPU's gather of the splats is a part of its own: GPU
        // time read there is the GPU waiting on it.
        this.gpuTimer?.mark('halo-gather');
        const before = {
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        };
        const { splats, dropped } = this.haloSplats(renderer);
        passes.push(
          ...this.halo.render(
            renderer,
            this.camera,
            splats,
            dropped,
            this.scene.fog instanceof FogExp2 ? this.scene.fog.density : 0,
            renderer.getPixelRatio(),
            LAMP_HALO.BIAS_M * this.drawScale
          )
        );
        this.haloCost = {
          calls: renderer.info.render.calls - before.calls,
          triangles: renderer.info.render.triangles - before.triangles,
        };
      }
      if (this.haloFrameWaiters.length > 0) this.resolveHaloFrame(renderer, captured);
      this.connParts.mark('halo', performance.now());
      // Last, over the frame as drawn, halo included (art-direction.md,
      // "Atmosphere rides on top"). After the halo capture too, which reads
      // the frame without it and then overwrites it with the lamp mask.
      const splitBefore =
        this.splitFrameWaiters.length > 0 && this.split.on ? readCanvasPixels(renderer) : null;
      passes.push(...this.split.render(renderer, this.camera));
      if (this.splitFrameWaiters.length > 0) this.resolveSplitFrame(renderer, splitBefore);
    } finally {
      this.gpuTimer?.end();
      for (const points of hiddenPoints) points.visible = true;
    }
    this.framePasses = passes;
    this.endConnFrame(renderer, now, 'split');
  }

  /** The frame's CPU time, and its split if it is the station's worst. */
  private endConnFrame(renderer: WebGLRenderer, startedAt: number, last: string): void {
    const end = performance.now();
    this.connCost.add(end - startedAt);
    const counts = rendererCounts(renderer);
    this.connParts.end(last, end, {
      programs: counts.programs - this.connCounts.programs,
      textures: counts.textures - this.connCounts.textures,
      geometries: counts.geometries - this.connCounts.geometries,
    });
    this.connCounts = counts;
  }

  /**
   * The overlay painter's per-frame CPU cost, handed over by `EchoRenderer`
   * once per Pixi tick.
   *
   * It is the half of the composited frame that re-projects every ring vertex,
   * symbol and route through this view's camera, and it is timed here rather
   * than over there so the drive reads one probe and gets both halves of the
   * frame it is standing in front of. What it covers is the overlay's
   * scene-graph work — the projection and the re-issue of the draw
   * instructions — because that is what the gate-6 remedies would act on; Pixi
   * rasterises after its ticker callbacks return, and that cost lands in the
   * composited interval like any other GPU work.
   */
  recordOverlayCost(costMs: number): void {
    if (!this.active) return;
    this.overlayCost.add(costMs);
  }

  /**
   * Start a new measurement station, zeroing all three series.
   *
   * Gate 6's drive is five stations on one page load, and a worst case that
   * survives a station boundary reports the loading hitch at every one of
   * them.
   */
  private beginStation(label: string | null): void {
    this.stationLabel = label;
    this.stationStartedAt = performance.now();
    this.frameCost.reset();
    this.connCost.reset();
    this.connParts.reset();
    this.overlayCost.reset();
    this.gpuTimer?.reset();
    this.queueTimer?.reset();
  }

  /** Read-only telemetry for the harness, like the audio and hazard probes. */
  private exposeProbe(): void {
    (window as unknown as { __perspectiveProbe?: () => unknown }).__perspectiveProbe = () =>
      this.probeReading();
    // The arch study's switches (environmentLayer.ts `setStudySwitches`),
    // for the §9 readings that need the pools or the glass alone (#1637).
    (
      window as unknown as {
        __archStudy?: (s: Partial<StudySwitches>) => unknown;
      }
    ).__archStudy = (switches) => this.environment.setStudySwitches(switches ?? {});

    // The station boundary gate 6's drive walks. It closes the station being
    // measured, hands back its reading, and opens the next one — one call
    // rather than a read and a reset, so the frames between the two cannot go
    // missing or, worse, land in the wrong station's average.
    (
      window as unknown as { __perspectiveStation?: (label?: string) => unknown }
    ).__perspectiveStation = (label?: string) => {
      const closed = this.probeReading();
      this.beginStation(label ?? null);
      return closed;
    };

    // The harness's tripod: point the camera, nothing else. It moves only
    // the view over the player's own resolved data — the same pan, zoom, orbit
    // and focus the pointer already commands — and can neither read nor order
    // anything. The aim went on it with the free camera (docs/free-camera.md
    // §8): gates 6 and 7 are now judged across the pitch band, and a band a
    // screenshot harness cannot reach is a band nobody reviews.
    (
      window as unknown as {
        __perspectiveCamera?: (
          x: number,
          z: number,
          distance?: number,
          aim?: { yawDeg?: number; pitchDeg?: number; focusDepthM?: number | null }
        ) => void;
      }
    ).__perspectiveCamera = (x, z, distance, aim) => {
      this.focusWorld(x, z, distance);
      if (aim === undefined) return;
      if (aim.yawDeg !== undefined) this.yaw = (aim.yawDeg * Math.PI) / 180;
      if (aim.focusDepthM !== undefined) {
        this.focusDepthM = aim.focusDepthM;
        this.nearSnowDepthM = aim.focusDepthM;
        this.handPlaneM = undefined;
        if (this.feel !== null) this.feel.goal.depthM = aim.focusDepthM;
      }
      // Last, because it clamps and re-applies — and because the clamp has to
      // see the focus the other two just set.
      this.setPitch(aim.pitchDeg === undefined ? this.pitch : (aim.pitchDeg * Math.PI) / 180);
      this.clampTarget();
      // A tripod frames outright: the eased camera must not ease back
      // to where it was going before the harness pointed it.
      this.frameInstantly();
    };

    // Gate 3's quiet-and-loud reading (tools/render-stack/lamps.mjs). Kept
    // out of production builds: only a capture against the dev server reads it.
    if (import.meta.env?.PROD !== true) {
      if (this.look === 'free-water') {
        (window as unknown as { __freeWaterDecoration?: () => unknown }).__freeWaterDecoration =
          () => ({
            terrain: this.terrain,
            positions: this.environment.decorationReading(),
          });
      }
      (window as unknown as { __perspectiveLamps?: () => unknown }).__perspectiveLamps = () =>
        this.lampReading();
      // The drawn beams, empty at Low (docs/screenshots/issue-1836):
      // what a capture reads a shadow by.
      (
        window as unknown as { __perspectiveSearchlights?: () => unknown }
      ).__perspectiveSearchlights = () => this.searchReading;
      // What the own models cast off and on again, for a drawn shadow's
      // control (docs/screenshots/issue-1928): every beam stays as it is, and
      // its readers are handed no tile.
      (
        window as unknown as { __perspectiveCastShadow?: (on: boolean) => boolean }
      ).__perspectiveCastShadow = (on: boolean) => {
        this.searchCastShadow = on;
        return this.searchCastShadow;
      };
      // Every `Points` cloud off and on again, for a pair that compares a
      // hull's pixels between two sessions (docs/screenshots/issue-1683,
      // "The escorts' pixels"). Nothing else in the frame changes.
      (
        window as unknown as { __perspectiveParticles?: (on: boolean) => boolean }
      ).__perspectiveParticles = (on: boolean) => {
        this.particlesDrawn = on;
        return this.particlesDrawn;
      };
      // The ground's shadow off and on again, for a cast edge's control
      // (docs/screenshots/issue-1836, #1842). Every beam stays as it is and
      // the walk finds no ground, so the pair differs by what the walk cuts.
      (
        window as unknown as { __perspectiveGroundShadow?: (on: boolean) => boolean }
      ).__perspectiveGroundShadow = (on: boolean) => {
        this.searchGroundShadow = on;
        return this.searchGroundShadow;
      };
      // The capture switch (tools/render-stack/capture.mjs, HALO=on): an
      // on/off pair on one page, beside the setting a player uses.
      (window as unknown as { __perspectiveHalo?: (on: boolean) => unknown }).__perspectiveHalo = (
        on: boolean
      ) => {
        this.setLampHalos(on);
        return this.halo.state;
      };
      // The Graphics quality's capture switch (docs/screenshots/issue-1801):
      // a Low and High pair on one page, beside the setting a player uses.
      (
        window as unknown as { __perspectiveQuality?: (quality: GraphicsQuality) => unknown }
      ).__perspectiveQuality = (quality: GraphicsQuality) => {
        this.setGraphicsQuality(quality);
        return this.qualityState;
      };
      // The chromatic split's capture switch (tools/render-stack/split-cost.mjs):
      // its on/off pair for gate 6. Players have no setting (art-direction.md).
      (window as unknown as { __perspectiveSplit?: (on: boolean) => unknown }).__perspectiveSplit =
        (on: boolean) => {
          this.setChromaticSplit(on);
          return this.split.state;
        };
      // #1003's frame reading (tools/render-stack/split-frames.mjs): the next
      // frame's canvas before the split and after it, as RGBA rows bottom-up.
      // Null when the split is off.
      (
        window as unknown as { __perspectiveSplitFrame?: () => Promise<SplitFramePixels | null> }
      ).__perspectiveSplitFrame = () =>
        new Promise((resolve) => {
          this.splitFrameWaiters.push(resolve);
        });
      // #1001's frame reading (tools/render-stack/halo-frames.mjs): the next
      // frame's canvas before the halo, after it, and the lamp mask, as RGBA
      // rows bottom-up. Null when the halo is off.
      (
        window as unknown as { __perspectiveHaloFrame?: () => Promise<HaloFramePixels | null> }
      ).__perspectiveHaloFrame = () =>
        new Promise((resolve) => {
          this.haloFrameWaiters.push(resolve);
        });
      // One entity's halo alone, by `unit:<id>` or `structure:<id>`, so a
      // capture reads each one's light exactly; null draws them all.
      (
        window as unknown as { __perspectiveHaloOnly?: (key: string | null) => void }
      ).__perspectiveHaloOnly = (key: string | null) => {
        this.haloOnly = key;
      };
      // The seabed's depth under a point, for #1001's ridge case: a capture
      // that finds a lamp hidden at the low camera has to tell relief from a
      // structure, and the map's ground is no hidden information.
      (
        window as unknown as { __perspectiveSeabedM?: (x: number, z: number) => number }
      ).__perspectiveSeabedM = (x: number, z: number) => this.seabedDepthAt(x, z);
      // Each pass timed on its own as well as the frame (gpuTimer.ts), for
      // #1001's question of where the halo's GPU time lands.
      (
        window as unknown as { __perspectiveGpuSplit?: (on: boolean) => unknown }
      ).__perspectiveGpuSplit = (on: boolean) => {
        this.gpuTimer?.setSplit(on);
        return this.gpuTimer?.split ?? false;
      };
      // Gate 6's queued reading (gpuQueueLoad.ts): a fixed load of `steps`
      // before the frame's bracket, 0 to take it away. The series start over.
      (
        window as unknown as { __perspectiveGpuQueue?: (steps: number) => unknown }
      ).__perspectiveGpuQueue = (steps: number) => {
        this.queueLoad.set(steps);
        this.gpuTimer?.reset();
        this.queueTimer?.reset();
        return this.queueLoad.steps;
      };
      // The arch study's §11 readings (docs/sorrowgate-arch-study.md, #1683):
      // model-space points of the landmark standing, in CSS pixels as the
      // lamps are, and the per-material mask (archMask.ts). Both read what
      // the view already draws and change nothing in it.
      (
        window as unknown as {
          __archStudyPoints?: (points: [number, number, number][]) => unknown;
        }
      ).__archStudyPoints = (points) =>
        this.environment.landmarkPoints(points)?.map((at) => {
          const out: ProjectedPoint = { x: 0, y: 0, pxPerM: 0, visible: false, worldY: 0 };
          this.projectWorld(at, out);
          return { x: out.x, y: out.y, pxPerM: out.pxPerM, visible: out.visible };
        }) ?? null;
      (window as unknown as { __archStudyShade?: () => unknown }).__archStudyShade = () =>
        this.environment.landmarkShade();
      (window as unknown as { __archStudyMask?: () => MaskPixels | null }).__archStudyMask = () => {
        if (this.renderer === null) return null;
        this.archMask ??= maskTarget();
        return readMaterialMask(
          this.renderer,
          this.scene,
          this.camera,
          { landmarkParts: this.environment.maskParts(), hulls: this.models.group },
          this.archMask
        );
      };
    }
  }

  /**
   * One reading of the probe: the geometry ledger gates 6 already counted, and
   * the composited frame as three numbers rather than one.
   *
   * `frameMs` is the interval between shipped frames — the thing a player
   * feels. `connMs` and `overlayMs` split it into the two painters that fill
   * it. They do not sum to it and are not meant to: the gap between them is
   * Pixi's own rasterisation, the browser's compositing, and whatever idle a
   * frame finished early enough to have. `fps` is counted over the whole
   * station rather than inverted from `avgFrameMs`, so on a station longer
   * than the average's window the two are different questions and may
   * legitimately disagree.
   */
  private probeReading() {
    const info = this.renderer?.info;
    const gl = this.renderer?.getContext();
    const elapsed = performance.now() - this.stationStartedAt;
    const gpu = this.gpuTimer;
    // No reading is null, never a zero that would be quoted as free.
    const gpuReads = gpu !== null && gpu.state === 'timing' && gpu.cost.count > 0;
    return {
      active: this.active,
      look: this.look,
      // The canvas held for programs still linking (`precompile`, #1495):
      // whether it holds now, and the frames it has held in the view's life.
      programHold: { holding: this.linking !== null, heldFrames: this.heldFrames },
      // The rig's whole state (docs/free-camera.md §4). `pitchDeg` was a
      // constant when the camera was locked; a screenshot review that has to
      // judge gates 6 and 7 across the pitch band needs it to be a reading.
      pitchDeg: Number(((this.pitch * 180) / Math.PI).toFixed(1)),
      yawDeg: Number((((this.yaw * 180) / Math.PI + 360) % 360).toFixed(1)),
      // Whether `eye` below includes the sway (cameraSway.ts): a capture
      // compared pixel for pixel across two revisions wants it held.
      sway: this.swayHeld || this.dreamStudy || this.flight ? 'held' : 'on',
      flight: this.flightReading(),
      orientation: this.camera.quaternion.toArray(),
      // Where the camera is looking, and from where. A screenshot review
      // judging gates 6 and 7 across the pitch band has to be able to caption
      // the shot with the frame it was taken in; before the camera was freed
      // there was only one frame and nothing to say.
      focus: {
        xM: Math.round(this.target.x),
        zM: Math.round(this.target.z),
        depthM: this.focusDepthM === null ? null : Math.round(this.focusDepthM),
      },
      eye: {
        xM: Math.round(this.camera.position.x),
        zM: Math.round(this.camera.position.z),
        depthM: Math.round(-this.camera.position.y / DEPTH_VISUAL_M_PER_M),
      },
      distance: Math.round(this.distance),
      // The eased camera (#1775): where the rig above is going, and
      // what carries it there. Null with no feel.
      feel: this.feelReading,
      // The water this frame (#836). A gate-6 or gate-7 shot judged across
      // the pitch band has to be able to say how far the medium was reaching
      // when it was taken, because the reach follows the dolly and two shots
      // at different zooms are two different waters.
      waterReachM: Math.round(this.waterReach),
      waterDensity: Number(this.waterDensity.toFixed(2)),
      // The depth of water that leaves 1/e of a floor's light this frame, or
      // 0 where the column over a floor takes none: every shipped map, the
      // Low quality, and the study's High under its knee (#1891).
      waterColumnM: this.waterColumn > 0 ? Math.round(1 / this.waterColumn) : 0,
      // How much of the walls' baked shade the lit ground takes this frame, 0
      // to 1: none under the column's knee, so the cameras a player commands
      // from draw as they did before it (#1950).
      lidShade: Number(LID_SHADE_UNIFORMS.uLidShade.value.toFixed(3)),
      // The particulate this frame: the motes each cloud is drawing, zero for
      // a cloud the eye has climbed out of. The study's near cloud is `near`;
      // a shipped map reports none (docs/free-water-slice.md §9).
      snow: {
        far: this.snow.motes,
        near: this.nearSnow?.motes ?? 0,
        nearAnchor:
          this.nearSnow === null
            ? null
            : (({ x, z }) => ({ xM: Math.round(x), zM: Math.round(z) }))(this.nearSnowAnchor()),
        // The near slab's side as drawn: a strip whose frames pan or rest
        // must read one value here, or the lattice slid between them.
        nearSpreadM: this.nearSnow === null ? null : Math.round(this.nearSnow.spreadM),
      },
      // The ground as drawn: whether its cell transitions are the study's
      // eroded ones (docs/free-water-slice.md §9, "Crater walls").
      // `skinsBaked` counts the skins shaded whole on the frame that needed them,
      // the mission's and its ring's each one (`prepareGround`, #2402).
      ground: { eroded: this.erodedGround, skinsBaked: this.skinsBaked },
      hullScale: Number(this.drawScale.toFixed(2)),
      // The whole last frame's, every pass summed: info is reset once a frame
      // (renderFrame), not on every render(). `passes` names the renders.
      drawCalls: info?.render.calls ?? 0,
      triangles: info?.render.triangles ?? 0,
      passes: this.framePasses,
      // The continuous world (docs/world-map.md §7): how far the fade has
      // come in, and whether the overview was in the frame (#1459).
      world:
        this.worldRegion === null
          ? null
          : {
              borderStrength: Number(this.borderStrength.toFixed(3)),
              overviewDrawn: this.overview?.mesh.visible === true,
              // A session's ground, and whether a return is letting it go (§7.6 step 4).
              sessionGround: this.terrainMesh !== null,
              groundLeaving: this.groundLeaving,
              frame: this.frame,
              // §7.5's other regions: drawn, held, and asked for.
              detailDrawn: this.residency?.drawn() ?? [],
              detailResident: [...(this.residency?.residentIds() ?? [])],
              detailPending: this.residency?.pending ?? 0,
              // What the drawn detail's props cost (#1488), beside the session's
              // `props` below. A return's baseline, built hidden, is not drawn.
              ...this.detailPropStats(),
            },
      // The lamp halo (art-direction.md, "Lamp halo — SPEC"): its state, what
      // it drew last frame, and what it holds (gate 6).
      halo: this.halo.state,
      haloSites: this.halo.sites,
      haloDropped: this.halo.dropped,
      haloCalls: this.haloCost.calls,
      haloTriangles: this.haloCost.triangles,
      haloBytes: this.halo.bytes,
      // The chromatic split (art-direction.md, "Atmosphere rides on top"):
      // its state and the copy it holds (gate 6).
      split: this.split.state,
      splitBytes: this.split.bytes,
      canvasStencilBits: this.canvasStencilBits,
      // The Graphics quality (gate 6): what was asked, what is drawn, what
      // the High frame holds, and the GPU time High is bounded by.
      graphicsQuality: {
        asked: this.qualityAsked,
        drawn: this.qualityState,
        targetBytes: this.high.bytes,
        groundBytes: this.litSurface === null ? 0 : litGroundBytes(this.litSurface),
        // The ground past the map's edge, where one stands (outerGround.ts):
        // its triangles, and its own lit bake's bytes.
        outerGround:
          this.outer === null
            ? null
            : { triangles: this.outer.triangles, bytes: litGroundBytes(this.outer.surface) },
        // The world's own sources lighting this ground and its water.
        worldLights: this.worldLights.length,
        // Own hulls throwing a searchlight this frame (searchlights.ts).
        searchlights: this.high.on ? searchlightCount() : 0,
        // The casters' target, once a beam was thrown (searchlightCast.ts).
        castBytes: this.cast.bytes,
        // The fine snow those beams hand the GPU, a cell a beam (beamMotes.ts).
        beamMotes: this.high.on ? this.beamMotes.motes : 0,
        // The own shadows on the ground: tiles laid, and what they hold (groundShadows.ts).
        groundShadowTiles: this.groundShadows?.tiled ?? 0,
        groundShadowBytes: this.groundShadows?.bytes ?? 0,
        frameGpuBudgetMs: HIGH_GRAPHICS.FRAME_GPU_MS,
        // And the counts Low is bounded by, which capture.mjs holds a frame to.
        frameCallBudget: LOW_GRAPHICS.FRAME_CALLS,
        frameTriangleBudget: LOW_GRAPHICS.FRAME_TRIANGLES,
      },
      textures: info?.memory.textures ?? 0,
      // What the GPU shades: the capped pixel ratio, and the drawing buffer
      // it gives. Gate 6 reads GPU time at 1 and 1.5, and the same camera at
      // 1.5 is 2.25 times the fragments.
      pixelRatio: this.renderer?.getPixelRatio() ?? 0,
      drawingBuffer: { width: gl?.drawingBufferWidth ?? 0, height: gl?.drawingBufferHeight ?? 0 },
      toneMapping: this.renderer?.toneMapping,
      environmentIntensity: this.scene.environmentIntensity,
      environmentBytes:
        this.lightingEnvironment === null
          ? 0
          : this.lightingEnvironment.width * this.lightingEnvironment.height * 8,
      // The station these frame numbers belong to, and the two counts that say
      // whether to believe them: `stationFrames` is every frame since the
      // boundary, `avgFrames` the window the average actually covers. Equal
      // means the average blends nothing; `avgFrames` short of `stationFrames`
      // means the station outran the window, which is fine, and the reverse
      // never happens.
      station: this.stationLabel,
      stationMs: ms(elapsed),
      stationFrames: this.frameCost.count,
      avgFrames: this.frameCost.frames,
      fps: elapsed <= 0 ? 0 : Number(((this.frameCost.count * 1000) / elapsed).toFixed(1)),
      avgFrameMs: ms(this.frameCost.avg),
      worstFrameMs: ms(this.frameCost.worst),
      avgConnMs: ms(this.connCost.avg),
      worstConnMs: ms(this.connCost.worst),
      // Where the worst conn frame went, by section, and the programs,
      // textures and geometries it added (frameCost.ts `FrameParts`, #2150).
      worstConn: this.connParts.worst,
      avgOverlayMs: ms(this.overlayCost.avg),
      worstOverlayMs: ms(this.overlayCost.worst),
      // Zero here means the overlay never reported, not that it was free —
      // the two painters run on separate loops and only one of them is this
      // class's.
      overlayFrames: this.overlayCost.count,
      // The frame's GPU time, every pass summed (gpuTimer.ts), and why there
      // is none when there is none: `off` in a production build, `software`
      // on a software rasteriser, `unavailable` without the timer extension.
      // Results land frames late, so `gpuFrames` trails `stationFrames`;
      // `gpuDropped` counts the ones a disjoint event voided.
      gpuTimer: gpu?.state ?? 'unavailable',
      avgGpuMs: gpuReads ? ms(gpu.cost.avg) : null,
      worstGpuMs: gpuReads ? ms(gpu.cost.worst) : null,
      gpuFrames: gpu?.cost.count ?? 0,
      gpuDropped: gpu?.dropped ?? 0,
      // Each pass's own GPU time, while the development split is on
      // (`__perspectiveGpuSplit`); the frame above is then their sum.
      // The load gate 6's queued reading draws first, and what it took: it
      // must outlast the frame's unqueued bracket to have queued anything.
      gpuQueue:
        this.queueLoad.steps === 0
          ? null
          : {
              steps: this.queueLoad.steps,
              avgMs: ms(this.queueTimer?.cost.avg ?? 0),
              frames: this.queueTimer?.cost.count ?? 0,
              dropped: this.queueTimer?.dropped ?? 0,
            },
      gpuSplit: gpu?.split ?? false,
      gpuParts:
        gpu === null || !gpu.split
          ? null
          : Object.fromEntries(
              [...gpu.parts].map(([part, cost]) => [
                part,
                { avgMs: ms(cost.avg), worstMs: ms(cost.worst), frames: cost.count },
              ])
            ),
      units: this.unitHandles.size,
      structures: this.structureHandles.size,
      // Live Tier-4 tracks the chart handed over (#1531, #1539), and nothing else of the enemy.
      tracks: this.trackHandles.size,
      // How many of them are structures (#1539).
      structureTracks: this.tracks.filter((t) => t.structure !== undefined).length,
      // Where the first of them is, world metres, so a drive can frame it.
      trackAt:
        this.tracks.length === 0
          ? null
          : { x: this.tracks[0]!.x, z: this.tracks[0]!.y, depthM: this.tracks[0]!.depth },
      // Own ordnance in the water, drawn by the instanced layer (gate 6).
      ordnance: this.ordnanceLayer.count,
      // Wake bubbles alive this frame, every hull's one draw (#1508).
      wakeBubbles: this.wake.count,
      // Hits alive on own hulls and structures, and their spray (#1510).
      hits: this.hits.count,
      hitParticles: this.hits.particles,
      // Silt motes alive under dredging harvesters, one draw (#1512).
      plumeMotes: this.plume.count,
      // The work-lights lit and the sparks alive under the same hulls (#1555).
      workLightsLit: this.workLights.lit,
      sparks: this.workLights.sparks,
      // Where the first dredging harvester stands, world metres, so a drive can frame it.
      plumeAt: this.plumeAt(),
      // The first vent chimney's mouth, world metres, so a drive can frame its steam (#1514).
      ventPlumeAt: this.ventPlumeSites()[0] ?? null,
      // Every chimney's mouth, so a drive can frame the one it means (#2211).
      ventPlumeSites: this.ventPlumeSites(),
      hitAt: this.lastHitAt,
      // Lost hulls and buildings still drawn, and where the last went down (#2259).
      wrecks: this.wrecks.count,
      lossAt: this.lastLossAt,
      // Programs the renderer holds after the last frame: a loss that links one in the
      // frame that draws it shows here as a step (#2259, graphics-standards.md gate 6).
      programs: this.connCounts.programs,
      // Own guns' shots since the view was made, their flash and ring, and
      // the siege hulls still kicking back (#1511).
      shots: this.gunFire.shotCount,
      shotParticles: this.gunFire.particles,
      recoiling: this.gunFire.recoiling,
      shotAt: this.lastShotAt,
      // Own mines and charges going off, still drawn, and where the last one went (#2512).
      blasts: this.blasts.count,
      blastAt: this.blasts.lastAt,
      // The prop layer's own ledger (gate 6): a prop regression is a
      // number, not an impression.
      ...this.environment.stats(),
      // The arch study's own rows (#1637): whether its debris is still coming
      // down, and its lamps' screen positions, so a capture can read the lamp
      // glass and the lit stone round each one.
      collapsing: this.environment.collapsing,
      landmarkLampsPx: this.environment.lampPositions().map((at) => {
        const out: ProjectedPoint = { x: 0, y: 0, pxPerM: 0, visible: false, worldY: 0 };
        this.projectWorld(PROJECT_TMP.copy(at), out);
        return { x: out.x, y: out.y };
      }),
      modelBacked:
        [...this.unitHandles.values()].filter((h) => h.model !== null).length +
        [...this.structureHandles.values()].filter((h) => h.model !== null).length,
      // The instanced meshes those models draw from, before culling: one a
      // template material, however many entities share it (#1079).
      modelMeshes: this.models.stats().meshes,
      ownCentre: this.ownCentre(),
    };
  }

  /** Centroid of the player's own force — their own information, screenshot
   * framing only. */
  private ownCentre(): { x: number; z: number } | null {
    let x = 0;
    let z = 0;
    let count = 0;
    for (const unit of this.units) {
      x += unit.x;
      z += unit.y;
      count += 1;
    }
    for (const structure of this.structures) {
      x += structure.x;
      z += structure.y;
      count += 1;
    }
    if (count === 0) return null;
    return { x: x / count, z: z / count };
  }

  /**
   * Turn the lamp halo on or off (docs/art-direction.md, "Lamp halo — SPEC").
   * On runs its capability check first; a view that fails it draws the frame
   * without the halo and says why on the probe. Never on while the Dream
   * Loop study is, which has lamp halos of its own.
   */
  setLampHalos(on: boolean, recheck = false): void {
    const refused = this.halo.state.startsWith('unavailable');
    const asked = this.haloWanted;
    this.haloWanted = on;
    if (this.renderer === null || this.dreamStudy) return;
    if (on) {
      if (this.halo.on) return;
      // A refused display is asked again after a context restore (SPEC) and
      // not on every settings write: the subscription applies the whole
      // store on each write, so without this a volume-slider step would
      // allocate the halo's targets, read them back and dispose them again.
      if (refused && asked && !recheck) return;
      this.halo.enable(this.renderer);
    } else {
      if (!this.halo.on && !refused) return;
      this.halo.disable();
      this.markLamps(false);
    }
    // Settings reads the outcome here, not the choice: a refused display
    // keeps the choice and says "Not available on this display" (SPEC).
    publishLampHaloStatus(this.halo.state);
  }

  /**
   * Turn the chromatic split on or off (docs/art-direction.md, "Atmosphere
   * rides on top"). On runs its check, at mount, after a context restore and
   * at the development switch; a display that fails it draws the frame
   * without the split and says why on the probe.
   */
  private setChromaticSplit(on: boolean): void {
    this.splitWanted = on;
    if (this.renderer === null) return;
    if (on && !this.split.on) this.split.enable(this.renderer);
    else if (!on) this.split.disable();
  }

  /** Every own lamp marks its pixels in the canvas stencil while the halo is
   * on, so the composite skips them; state only, no recompile. */
  private markLamps(on: boolean): void {
    // Under `__perspectiveHaloOnly` only that entity marks, so a capture's
    // lamp mask is its lamps alone (development only).
    const only = this.haloOnly;
    if (!on) this.models.markLamps('none');
    else if (only === null) this.models.markLamps('all');
    else this.models.markLamps(this.shownModel(only) ?? 'none');
  }

  /** One own entity's model, by `unit:<id>` or `structure:<id>`, if it shows. */
  private shownModel(key: string): RosterModelInstance | null {
    const [kind, id] = key.split(':');
    const handles = kind === 'unit' ? this.unitHandles : this.structureHandles;
    const handle = handles.get(Number(id));
    return handle === undefined || handle.mesh.visible ? null : handle.model;
  }

  /** Every own model showing, units then structures. */
  private shownModels(): RosterModelInstance[] {
    const shown: RosterModelInstance[] = [];
    for (const handles of [this.unitHandles, this.structureHandles]) {
      for (const handle of handles.values()) {
        if (!handle.mesh.visible && handle.model !== null) shown.push(handle.model);
      }
    }
    return shown;
  }

  /**
   * Development only (#1001's frame reading): the canvas read after the
   * halo, then the lamp mask drawn and read, all in the frame whose canvas
   * pass `before` was read from. Null when the halo is off.
   */
  private resolveHaloFrame(renderer: WebGLRenderer, before: Uint8Array | null): void {
    const waiters = this.haloFrameWaiters;
    this.haloFrameWaiters = [];
    let frame: HaloFramePixels | null = null;
    if (before !== null) {
      const after = readCanvasPixels(renderer);
      this.halo.drawLampMask(renderer, this.camera);
      const gl = renderer.getContext();
      frame = {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        state: this.halo.state,
        before,
        after,
        mask: readCanvasPixels(renderer),
      };
    }
    for (const resolve of waiters) resolve(frame);
  }

  /** Hand the split's capture this frame's canvas before the split and after
   * it. Null when the split is off. */
  private resolveSplitFrame(renderer: WebGLRenderer, before: Uint8Array | null): void {
    const waiters = this.splitFrameWaiters;
    this.splitFrameWaiters = [];
    const gl = renderer.getContext();
    const frame =
      before === null
        ? null
        : {
            width: gl.drawingBufferWidth,
            height: gl.drawingBufferHeight,
            before,
            after: readCanvasPixels(renderer),
          };
    for (const resolve of waiters) resolve(frame);
  }

  /** This frame's splats, from every own entity with its model showing (haloSource.ts). */
  private haloSplats(renderer: WebGLRenderer): { splats: HaloSplat[]; dropped: number } {
    const gl = renderer.getContext();
    const entities: { sig: number; model: RosterModelInstance }[] = [];
    const only = this.haloOnly;
    const add = (key: string, sig: number, handle: EntityHandle | undefined) => {
      if (only !== null && key !== only) return;
      const model = handle === undefined || handle.mesh.visible ? null : handle.model;
      if (model !== null) entities.push({ sig, model });
    };
    for (const unit of this.units) add(`unit:${unit.id}`, unit.sig, this.unitHandles.get(unit.id));
    for (const structure of this.structures) {
      add(`structure:${structure.id}`, structure.sig, this.structureHandles.get(structure.id));
    }
    return gatherHaloSplats({
      entities,
      camera: this.camera,
      bufferWidth: gl.drawingBufferWidth,
      bufferHeight: gl.drawingBufferHeight,
      drawScale: this.drawScale,
      fogDensity: this.scene.fog instanceof FogExp2 ? this.scene.fog.density : 0,
      pixelRatio: renderer.getPixelRatio(),
    });
  }

  /**
   * Gate 3's reading: each own hull and structure with its live and resting
   * SIG, every lamp's export, resting and applied strength, whether the lamp
   * adds its glow after the tone curve, each lamp's sites and area on screen
   * (#1001's halo readings), and the model's box on screen in CSS pixels,
   * beside the curve the strengths follow. Own entities only, which the HUD
   * already draws; it changes and orders nothing.
   */
  private lampReading() {
    const rect = this.renderer?.domElement.getBoundingClientRect() ?? null;
    const shown = (handle: EntityHandle | undefined) => {
      const model = handle === undefined || handle.mesh.visible ? null : handle.model;
      if (model === null || rect === null) return { lamps: [], screen: null };
      const box = LAMP_BOX.setFromObject(model.root);
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        LAMP_CORNER.set(
          i & 1 ? box.max.x : box.min.x,
          i & 2 ? box.max.y : box.min.y,
          i & 4 ? box.max.z : box.min.z
        ).project(this.camera);
        const x = rect.left + ((LAMP_CORNER.x + 1) / 2) * rect.width;
        const y = rect.top + ((1 - LAMP_CORNER.y) / 2) * rect.height;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      return {
        lamps: model.emissives.map(({ material, restIntensity }) => ({
          // Its size on screen, for #1001's halo readings (lampScreen.ts).
          ...lampMeshesScreen(model.root, material, this.camera, rect),
          hex: `#${material.emissive.getHexString()}`,
          // The export's own resting strength, beside the one gate 3's lamp
          // core holds at white (rosterModels.ts); equal under white.
          exportIntensity:
            (material.userData.exportIntensity as number | undefined) ?? restIntensity,
          restIntensity,
          // The strength it draws at: the material rests, and the factor is
          // read back from the hull's slot in its batch (rosterBatches.ts).
          intensity: restIntensity * (this.models.glowAt(model) ?? 0),
          afterToneMapping: keepsGlowOutsideToneMapping(material),
        })),
        screen: { x0: Math.floor(x0), y0: Math.floor(y0), x1: Math.ceil(x1), y1: Math.ceil(y1) },
      };
    };
    return {
      faction: this.faction,
      palette: ACTIVE_PALETTE.name,
      curve: { efold: SIG_GLOW_EFOLD, min: GLOW_FACTOR_MIN, max: GLOW_FACTOR_MAX },
      units: this.units.map((unit) => ({
        id: unit.id,
        kind: unit.kind,
        name: statsFor(unit.kind).name,
        sig: unit.sig,
        // The collar's ink at this SIG (palette.ts), for #1001's frame reading.
        ink: `#${sigColor(unit.sig).toString(16).padStart(6, '0')}`,
        restSig: statsFor(unit.kind).sigIdle,
        silentRunning: unit.silentRunning,
        engineOff: unit.engineOff,
        xM: unit.x,
        zM: unit.y,
        depthM: unit.depth,
        hp: unit.hp,
        maxHp: unit.maxHp,
        unhealableDamage: unit.unhealableDamage,
        depthOrder: unit.depthOrder,
        queuedOrders: unit.queuedOrders,
        ...shown(this.unitHandles.get(unit.id)),
      })),
      structures: this.structures.map((structure) => ({
        id: structure.id,
        kind: structure.kind,
        name: structureStatsFor(structure.kind).name,
        sig: structure.sig,
        ink: `#${sigColor(structure.sig).toString(16).padStart(6, '0')}`,
        restSig: structureStatsFor(structure.kind).sigIdle,
        xM: structure.x,
        zM: structure.y,
        depthM: structure.depth,
        ...shown(this.structureHandles.get(structure.id)),
      })),
    };
  }
}

/** Whether two track lists say the same thing, so a still frame syncs nothing. */
function sameTracks(a: readonly Track[], b: readonly Track[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const p = a[i]!;
    const q = b[i]!;
    if (
      p.id !== q.id ||
      p.kind !== q.kind ||
      p.structure !== q.structure ||
      p.faction !== q.faction ||
      p.x !== q.x ||
      p.y !== q.y ||
      p.depth !== q.depth ||
      p.heading !== q.heading
    ) {
      return false;
    }
  }
  return true;
}
