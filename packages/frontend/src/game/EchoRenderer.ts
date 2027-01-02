/**
 * PixiJS v8 renderer for the Echo Layer — since Phase 5 of
 * docs/three-layer-ocean.md, the HUD-and-marks half of the shipped picture.
 *
 * The world itself — terrain, water light, the player's own hulls — is the
 * three.js conn view (PerspectiveView.ts) on the canvas *under* this one.
 * This canvas is transparent and draws everything the chart language still
 * owes the player on top of it: contacts at earned fidelity, detection rings,
 * hazards, residue, routes, bars, and the whole screen-space HUD. Every
 * world-anchored mark is projected through the conn's one camera
 * (`projectPoint` / `resolveGround`), so the two painters can never disagree
 * about where the water is.
 *
 * Rendering principle, from docs/art-direction.md: the visual fidelity of a
 * contact must match the informational fidelity the player earned. A Tier-1
 * return is a directionless haze because that is genuinely all the server told
 * us; a Tier-4 track is crisp because it is genuinely exact. The renderer must
 * never make a low tier look more certain than it is.
 *
 * Scene graph is split into fixed layers so draw order is structural rather
 * than emergent from insertion order:
 *
 *   stage
 *   +- overlay      (screen space, redrawn per frame through the conn camera)
 *   |  +- ground    (cells the selection cannot enter)
 *   |  +- nodes     (survey-chart nodule fields)
 *   |  +- rings     (own units' detection radii, queued routes)
 *   |  +- symbols   (pooled per-entity marks: structures, contacts, units)
 *   +- hud          (screen space, never transformed)
 *
 * Two idioms inside the overlay, and the split is deliberate. *Measurements*
 * — range rings, hazard sites, residue, blocked ground — are facts about the
 * water, so they are projected vertex by vertex and lie on the terrain like
 * paint. *Symbols* — contact marks, bars, glyphs, selection rings — are facts
 * about the interface, so each lives in a pooled Graphics billboarded at its
 * entity's projected position and scaled by the local pixels-per-metre: the
 * old chart draw bodies port with the entity at the local origin and
 * `inverseScale = 1 / pxPerM`.
 */

import {
  Application,
  CanvasTextMetrics,
  Container,
  Graphics,
  GraphicsPath,
  Sprite,
  Text,
  TextStyle,
  type GraphicsContext,
} from 'pixi.js';
import {
  ECHO_MARKS,
  FREE_WATER_OPENING,
  ACTIVE_SONAR,
  affords,
  crushAttritionPerSecond,
  BERTHS,
  BellCall,
  Biome,
  CONSTRUCTION,
  damageMultiplierFor,
  DEPTH,
  DEPTH_BANDS,
  DepthBand,
  depthBandFor,
  depthChargeCarries,
  DIRECTORATE_SHALLOW,
  DRIFT,
  EchoMarkKind,
  Faction,
  FACTION_COMBAT,
  FACTION_STRUCTURE,
  firesEnergy,
  firingSigFor,
  FOLLOW_FLOOR,
  FLIGHT_CAMERA,
  faunaStatsFor,
  HarvestIdleReason,
  LossCause,
  HarvestThrottle,
  HazardPhase,
  HOLD,
  inDirectorateShallows,
  inLid,
  LID,
  maxAudibleRangeM,
  mineCapFor,
  MovementHoldReason,
  ObjectiveForm,
  ObjectiveStatus,
  onTheGround,
  ORDNANCE,
  OrdnanceKind,
  ordnanceStatsFor,
  PERSISTENCE,
  priceOf,
  PRODUCIBLE,
  productionPage,
  PROLOGUE_SORROWGATE_HEADER,
  LEDGER_BAFFLE_HEADER,
  LEDGER_ITEM_NINE_HEADER,
  LEDGER_TOLERANCE_HEADER,
  REFIT_KINDS,
  REFIT_STATS,
  refitTermsFor,
  refitSpeedFactor,
  RefitKind,
  refitOfferedTo,
  refitPriceFor,
  PROPAGATION_FACTOR,
  PROPAGATION_MODEL,
  requiredPressureRating,
  ResolutionTier,
  ResourceKind,
  SelfEventKind,
  SIG_BANDS,
  SILENT_RUNNING,
  PRODUCTION_LINES,
  refitLineTimeS,
  silentSpeedMultiplierFor,
  SIM,
  siteRefusal,
  statsFor,
  StructureKind,
  structureStatsFor,
  THERMOCLINE,
  THERMOCLINE_DUCT_BOTTOM_M,
  THERMOCLINE_DUCT_TOP_M,
  THERMOCLINE_ZONE_MAX,
  ThermoclineZone,
  thermoclineFactor,
  thermoclineZone,
  UnitKind,
  YARDS,
  type AbilityLock,
  type BerthReport,
  type BellsRung,
  type BoundSig,
  type Contact,
  type DrawReport,
  type EchoMarkInfo,
  type EchoSnapshot,
  type ExposureReport,
  type GameOverPayload,
  type HazardState,
  type JellyCluster,
  type EscortEars,
  type MissionAbility,
  type MissionMarker,
  type LoadView,
  type MissionView,
  type MovementHold,
  type OwnOrdnance,
  type OwnStructure,
  type ObjectiveView,
  type OwnUnit,
  type PlanRect,
  type Price,
  type QueuedOrderView,
  type ResourceNodeInfo,
  type SelfEvent,
  type ShoalTell,
  type SiteRefusal,
  type Stockpile,
  type WatchView,
  type WorksRule,
} from '@echoes/shared';
import {
  ACTIVE_PALETTE,
  BIOME_COLOR,
  FACTION_PALETTE,
  FAUNA_COLOR,
  RESOURCE_COLOR,
  setActivePalette,
  TIER_STYLE,
  UI,
  sigColor,
  type PaletteName,
} from './palette.ts';
import { PING_CORE, PING_HALO_SHARE, PING_WAVE_PX, pingWaveAt } from './pingWave.ts';
import {
  BEAD_WELL,
  CHROME,
  DRESS,
  FACTION_DRESS,
  HUD_DRESS,
  LADDER_WATER,
  setHudDress,
  TAG_WELL,
  type HudDress,
  type HudDressName,
} from './hudDress.ts';
import {
  figureMiddle,
  LADDER,
  LADDER_NAMES,
  ladderY,
  lineParts,
  nameMiddles,
  ringDashes,
  tubeHatch,
  tubeSlice,
  wayBetween,
  type LadderName,
  type Tube,
} from './depthLadder.ts';
import { kitFor, type Box, type DressKit, type KeyState } from './hudDressKit.ts';
import { CAPSULE_RIM, floatingPanels, GlassLayer, type PaneRect } from './glassLayer.ts';
import { outlinePath, shapeFor } from './glassPane.ts';
import {
  AGENT_OUTLINE_ALPHA,
  FURNITURE_OUTLINE_ALPHA,
  INSTRUMENT_OUTLINE_ALPHA,
} from './ladder.ts';
import { fieldRadiusM } from './environment.ts';
import { roofedPassages } from './passages.ts';
import { drawHeldMark } from './heldMark.ts';
import { drawRankChevrons, rankChevronReachPx } from './rankChevrons.ts';
import { drawHackles, hacklesReachM, hasTurned, ROUSED_ROW } from './roused.ts';
import {
  actionFor,
  BUILD_ACTION_KIND,
  DEFAULT_BINDINGS,
  keyLabel,
  type BindableAction,
  isFlightAction,
  type FlightAction,
  type Bindings,
} from '../input/bindings.ts';
import { FREE_WATER_CONTROLS, FREE_WATER_SLICE } from './freeWaterControls.ts';
import {
  commandPlaneM,
  edgeMark,
  edgeMarkText,
  sectionAlongM,
  sectionDepthAt,
  sectionProfile,
  sectionX,
  sectionY,
  waterIntervalAt,
  type SectionFrame,
} from './verticalCommand.ts';
import {
  consoleBlocks,
  homeKeyBox,
  menuBox,
  shareTabs,
  TAB_GAP,
  TAB_HEIGHT,
  type ConsoleBlocks,
} from './consoleLayout.ts';
import type { FlightReading } from './flightCamera.ts';
import { DragSpeed } from './cameraFeel.ts';
import { readMovePreview, type MovePreview, type MovePreviewReading } from './movePreview.ts';
import { DEPTH_VISUAL_M_PER_M } from './perspectiveTerrain.ts';
import { FACTION_NAME } from './factions.ts';
import {
  DREDGE_STRUCK_TEXT,
  NO_CHARGE_TEXT,
  NO_DECOY_TEXT,
  carriesDecoy,
  dredgeStruck,
  fights,
  gunRefusal,
  isCraft,
} from './dredge.ts';
import { cardTitleParts } from './cardTitle.ts';
import { castingCard, castingFate, castingHint, type CastingFate } from './casting.ts';
import { convoyHint, heldWholly, missionLineFor, movableIn, rescueHint } from './movementHolds.ts';
import { foremostLoad, loadCard, loadHint } from './loads.ts';
import { liftCard, liftHint } from './recovery.ts';
import { shiftHint, watchLine } from './shiftWatch.ts';
import { hoverLine, priceTag, priceWords, shortfallLine } from './price.ts';
import { siteReason } from './siteWords.ts';
import {
  drawScopeEchoMarks,
  markRadiusM,
  MARK_LABEL,
  MARK_STYLE,
  newlyAudibleMarks,
} from './echoMarks.ts';
import {
  drawScopeRings,
  drawScopeSweep,
  RING_FAR_ALPHA,
  RING_LABEL_FONT_PX,
  RING_NEAR_ALPHA,
  ringLabelsInFrame,
} from './scopeSweep.ts';
import {
  LOCK_GAP_S,
  type ContactAudioEntry,
  type ContactAudioFrame,
} from '../audio/contactMixer.ts';
import { ROUSED_WAIT } from '../audio/contactVoice.ts';
import {
  engagementOf,
  returnDelayS,
  type PingReturn,
  type SelfAudioFrame,
} from '../audio/selfMixer.ts';
import { bellsFrom } from '../audio/bells.ts';
import { BANG_FAR_M } from '../audio/chargeBang.ts';
import { toneGainFor, type ToneHeard } from '../audio/tone.ts';
import { BURST_EARSHOT_M, type BurstHeard } from '../audio/eruption.ts';
import type { InterfaceCue } from '../audio/interfaceCue.ts';
import {
  TUNED,
  corridorFrom,
  worthHearing,
  type PanAt,
  type TunedInputs,
  type TunedNode,
} from '../audio/tunedBed.ts';
import { NOBODYS, houseOnMap, regionOnMap } from '../audio/region.ts';
import { EAR_HEIGHT_SHARE, screenBearing, screenPan } from '../audio/screenPan.ts';
import {
  PRECEDENCE_MS,
  markOpacity,
  precedenceTiming,
  type PrecedenceMode,
  type PrecedenceTiming,
} from '../audio/precedence.ts';
import { SELF_BANDS, isQuiet, selfMixFor } from '../audio/selfNoise.ts';
import {
  bandDetail,
  toneDetail,
  berthsDetail,
  biomassDetail,
  clockDetail,
  contactsDetail,
  crystalDetail,
  drawDetail,
  mapDetail,
  nodulesDetail,
  sigDetail,
  trackedDetail,
  type ReadoutBox,
  type ReadoutKey,
} from './readouts.ts';
import { stamp } from './clock.ts';
import { drawStripIcon, type StripIcon } from './stripIcons.ts';
import { drawFactionGlyph, drawStructureSilhouette, HULL_LENGTH_M } from './silhouettes.ts';
import { destroyHullTextures, hullSpriteSizeM, hullTexture, loadHullArt } from './hullTextures.ts';
import {
  destroyStructureTextures,
  loadStructureArt,
  structureSpriteSizeM,
  structureTexture,
} from './structureTextures.ts';
import { ringTakes, toneCard, toneHint, toneRingAt, toneWord } from './tonePlaces.ts';
import { contactFidelity, ghostedHullTrack, LIVE_TRACK_MS } from './trackFidelity.ts';
import { LayerWatch } from './layerWatch.ts';
import { GoneOff } from './ownBlast.ts';
import { VentWatch, type VentBurst } from './ventWatch.ts';
import {
  TRACK_HIT_DOT_PX,
  TRACK_HIT_FLASH_ALPHA,
  TRACK_HIT_SMALL_RADIUS_M,
  TrackHits,
} from './trackHit.ts';
import {
  agentStippleContext,
  agentStippleGraphics,
  destroyAgentStippleContexts,
  paintAgentStipple,
} from './faunaAgentStipple.ts';
import type { MapPayload, TerrainPayload } from '../net/GameClient.ts';
import { FOCUS_DRAG_M_PER_PX, FOCUS_STEP_M, HOME_DOLLY_M } from './PerspectiveView.ts';
import type { PerspectiveView, ProjectedPoint, Track } from './PerspectiveView.ts';
import {
  COLUMN_RIBBONS,
  columnDepthsM,
  columnLayout,
  columnRibbon,
  distanceToColumn,
  type ColumnLayout,
  type ColumnPoint,
} from './contactColumn.ts';
import { clipPolygon, clipSegment } from './rimClip.ts';
import { scopeBox } from './scopeBox.ts';
import {
  CAPSULE_HEIGHT,
  CAPSULE_PAD,
  CAPSULE_GAP,
  CAPSULE_RISE,
  CONSOLE_GRID,
  CONSOLE_HEIGHT,
  HINT_CAPSULE_EDGE,
  HINT_LINE_HEIGHT,
  HINT_ROWS_MAX,
  READOUT_MIN_WIDTH,
  READOUT_RISE,
  READOUT_X,
  RIBBON_BOTTOM_PAD,
  RIBBON_END,
  RIBBON_LABEL_X,
  RIBBON_PANE_WIDTH,
  RIBBON_PANE_X,
  RIBBON_TOP,
  RIBBON_UNITS,
  RIBBON_WIDTH,
  RIBBON_X,
  STRIP_PANE,
  TOP_BAR_HEIGHT,
} from './uiScale.ts';

/** Where a sound comes from. `depth` is in metres, for what has one on the wire. */
interface Placed {
  x: number;
  y: number;
  depth?: number;
}

/**
 * An order the player gave that the server has not yet echoed back
 * (docs/ui-ux.md §12). Drawn as the route it asked for until the snapshot
 * carries the server's own plan, and dropped after two snapshots whether or
 * not it does — by then the order was either taken or refused.
 */
interface PendingOrder {
  kind: QueuedOrderView['kind'];
  x: number;
  y: number;
  /** The depth the click gave it (#1132); absent for an order on a contact or a field. */
  depth?: number;
  queued: boolean;
  /** The snapshot count when the order was given. */
  seq: number;
}

/**
 * Where a marker's name stood last pass (`placeMarkName`, #1662): how it was
 * placed (`MARK_FAR`, `MARK_HEAD`, `MARK_NEAR`), and where — the point's
 * position along the ring in vertices, or the head slot's index.
 */
interface MarkHold {
  mode: number;
  at: number;
}

/** A floating DOM panel, in the chart's canvas pixels — off the water a name may stand on. */
export interface PanelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The ring painted at the point ordered, the instant it was ordered. */
interface OrderMarker {
  kind: QueuedOrderView['kind'];
  x: number;
  y: number;
  /** Where in the column the point is; absent, the ring sits on the ground. */
  depth?: number;
  atMs: number;
}

const ORDER_MARKER_MS = 600;
/** How far outside its ring a marker's name stands, in screen px. */
const MARK_NAME_GAP_PX = 4;
/**
 * Between the points along a ring's drawn line a marker's name is tried at, in
 * screen px (`placeMarkName`, #1662). The ring's own vertices are about 155 px
 * apart on a 2,500 m ring at the home dolly, too coarse to step past a hull.
 */
const MARK_NAME_STEP_PX = 24;
/**
 * About the most points a name is tried at per side of its ring: a longer
 * line spaces them wider. Each segment on the water adds its own two ends.
 */
const MARK_NAME_POINTS_MAX = 64;
/**
 * How much higher, in screen px, another point must stand before a name leaves
 * the one it holds. Two points level on the screen trade places as the camera
 * sways, and a name that followed them would hop along its ring for nothing.
 */
const MARK_NAME_HOLD_PX = 6;
/**
 * How far clear of a hull a name must be to move to a new point, in screen px;
 * the point it holds needs only to be clear. Without it a hull gliding along
 * the edge of a name's box would push it off and let it back every snapshot.
 */
const MARK_NAME_CLEAR_PX = 3;
/** Places along the head of the water for the name of a ring the view stands inside. */
const MARK_HEAD_SLOTS = 7;
/** The ways a name can be placed (`MarkHold.mode`), in the order they are tried. */
const MARK_FAR = 0;
const MARK_HEAD = 1;
const MARK_NEAR = 2;
/**
 * Whether any of `boxes` — four numbers each, x0, y0, x1, y1 — overlaps the
 * box from (x0, y0) to (x1, y1). A mission marker's name against what it keeps
 * off (#1662).
 */
function boxesMeet(boxes: readonly number[], x0: number, y0: number, x1: number, y1: number) {
  for (let i = 0; i < boxes.length; i += 4) {
    if (x1 > boxes[i]! && x0 < boxes[i + 2]! && y1 > boxes[i + 1]! && y0 < boxes[i + 3]!) {
      return true;
    }
  }
  return false;
}
/** Projected-point scratch depth; see `project`. */
const PROJECT_RING = 16;
/** The strip of screen, in px, that counts as its edge for scrolling (§9). */
const EDGE_SCROLL_PX = 14;
const EDGE_SCROLL_PX_PER_S = 900;
/** Snapshots a pending order outlives before the server's plan is trusted to carry it. */
const PENDING_ORDER_SNAPSHOTS = 2;

/** A contact plus when we last actually heard it, for ghost decay. */
interface TrackedContact {
  contact: Contact;
  lastSeenMs: number;
  /**
   * When this contact first appeared, for the Precedence Law's fade-in.
   *
   * Distinct from `lastSeenMs` on purpose: the fade-in is a budget spent once,
   * when a mark *arrives*, so that the ear beats the eye (docs/audio-direction.md
   * §2). Keying it to the last refresh instead would re-fade a contact five
   * times a second and leave it invisible.
   */
  firstSeenMs: number;
  /** The last server tick it was held at Tier 4, or null while it never has been or its lock was called off. */
  trackTick: number | null;
  /** The last server tick it was a creature after something, or null while it never has been. */
  rousedTick: number | null;
  /**
   * What its hackles' fade-in is counted from, `firstSeenMs` being too old for it: the
   * snapshot they last came up on, or `ROUSED_WAIT.LEAST_S` after it for a creature
   * roused again, which is no news and whose thump may be that far off.
   */
  hacklesMs: number;
}

export interface RendererCallbacks {
  onFlight?(reading: FlightReading): void;
  onDestination?(reading: MovePreviewReading | null): void;
  /**
   * Go there. `depth` is the click's (#1132): a click is a point in the water
   * (docs/ui-ux.md §9), and absent only where the order is a place alone.
   */
  onMoveOrder(
    unitIds: number[],
    x: number,
    y: number,
    queued: boolean,
    depth?: number,
    fixedDepth?: boolean
  ): void;
  /** Attack-move (§9, #435): go there and fight what you meet on the way. */
  onAttackMoveOrder(unitIds: number[], x: number, y: number, queued: boolean, depth?: number): void;
  onStopOrder(unitIds: number[]): void;
  onDepthOffset(unitIds: number[], metres: number): void;
  onHoldOrder(unitIds: number[], active: boolean): void;
  /** Board a friendly transport (docs/systems-echo.md §3): the hulls close on the carrier. */
  onEmbarkOrder(unitIds: number[], carrierId: number): void;
  /** Land the whole hold of each selected transport where it stands. */
  onDisembarkOrder(unitIds: number[]): void;
  /** Where a selected yard sends the hulls it launches. */
  onRallyOrder(structureIds: number[], x: number, y: number): void;
  onToggleSilent(unitIds: number[], active: boolean): void;
  onToggleEngineOff(unitIds: number[], active: boolean): void;
  onLayDecoy(unitId: number): void;
  onPing(unitId: number): void;
  onAttackOrder(unitIds: number[], contactId: number, queued: boolean): void;
  /** docs/systems-combat.md §5 — launch at a contact this player has resolved. */
  onLaunchTorpedo(unitIds: number[], contactId: number): void;
  /** §5 — a decoy, aimed at nothing. */
  onDeployNoisemaker(unitIds: number[]): void;
  /** §6 — lay a mine where the hull is standing. */
  onLayMine(unitIds: number[]): void;
  /** §8 — drop a charge set to detonate at a depth. */
  onDepthCharge(unitIds: number[], depth: number): void;
  onHarvestOrder(unitIds: number[], nodeId: number, queued: boolean): void;
  onThrottle(unitIds: number[], throttle: HarvestThrottle): void;
  onBuild(kind: StructureKind, x: number, y: number): void;
  onProduce(structureId: number, kind: UnitKind): void;
  /** Buy a fleet-wide refit at a yard (docs/systems-progression.md §2). */
  onRefit(structureId: number, kind: RefitKind): void;
  /** A new detection event, for the contact log. */
  onContactEvent(entry: ContactLogEntry): void;
  /**
   * An `Escape` with nothing left to cancel (docs/ui-ux.md §9.5). The menu is
   * DOM, so the renderer only reports the press; the shell owns what a menu
   * is, and tells the renderer to stop listening via `setMenuOpen`.
   */
  onOpenMenu(): void;
  /**
   * The contact picture, reduced to what the mix may know, once per Echo tick.
   *
   * Emitted from here rather than assembled in the audio layer because this is
   * where the tracked-contact map, the terrain and the camera already live —
   * and because withholding Tier-1 bearing has to happen at the source, not at
   * the consumer.
   */
  onContactAudio(frame: ContactAudioFrame): void;
  /** What is true of the player's own force, once per Echo tick. */
  onSelfAudio(frame: SelfAudioFrame): void;
  /**
   * The interface took a click — docs/audio-direction.md §12 (#1600). Emitted
   * where the thing it says is drawn: an order where its marker is painted, a
   * placement where it is sent, a refusal where the hint bar is handed its
   * reason. Whether it sounds is the audio layer's setting, not this one's.
   */
  onInterfaceCue(cue: InterfaceCue): void;
  /** How much residue of each kind the player can hear (§6). */
  onMarkAudio(intensityByKind: Map<EchoMarkKind, number>): void;
  /**
   * The water the player is in, and the interval standing in it (§9).
   *
   * Assembled here for `onContactAudio`'s reason and one more: the corridor is
   * an *inference* over what the wire carries, and an inference belongs where
   * the tracked contacts and the terrain already are rather than in a bed that
   * would have to be handed both.
   */
  onTunedAudio(inputs: TunedInputs): void;
  /** Live hazards, once per Echo tick. Public to every player by design. */
  onHazards(hazards: HazardState[]): void;
  /**
   * Where the top strip's readouts are, and what each one means (§2, §7, #724).
   *
   * The strip is Pixi text, so it is neither selectable nor reachable by a
   * screen reader — the same fact that made the contact log and the objectives
   * panel DOM (§10, §11). This is that route applied to a readout that cannot
   * move out of the canvas: the renderer says where each number *is*, and the
   * shell lays a DOM control over it carrying the explanation.
   *
   * Emitted only when the strip changes, never per frame.
   */
  onReadouts(boxes: ReadoutBox[]): void;
  /**
   * This frame is the HUD's first in its seat's glass (docs/ui-ux.md §12.5,
   * rule 5). The shell keeps its wait up until then: every frame before it was
   * drawn in the card of a HUD with no seat, and the canvas holds the last one
   * until this one is done.
   */
  onDressed?(): void;
}

/**
 * One line of the contact log (docs/ui-ux.md §10).
 *
 * Carries only what the tier earned. Bearing and range are absent at Tier 1
 * by construction, not by omission: a Tier-1 report *is* the listener's own
 * position, so there is no bearing in it to show.
 */
export interface ContactLogEntry {
  id: string;
  tick: number;
  tier: ResolutionTier;
  /** True when this contact had never been resolved before. */
  fresh: boolean;
  label: string;
  bearingDeg?: number;
  rangeM?: number;
  /** Where to send the camera, when the entry carries a real position. */
  focusX?: number;
  focusY?: number;
  /**
   * Residue heard rather than a contact detected — the `MARK` row of
   * docs/ui-ux.md §10.
   *
   * A separate flag rather than a fifth resolution tier because a mark is not
   * a *worse* detection than Tier 1, it is a different kind of thing: the past
   * rather than the present. The tier ramp is an ordered scale of how much a
   * player earned about a live emitter, and putting residue on it would invite
   * every consumer to compare the two.
   */
  mark?: boolean;
  /**
   * A row about the player's own force (docs/ui-ux.md §5, §10): `under fire`,
   * `went loud`. Its range is the player's own hull measured from the scope
   * anchor, so the log prints it exact and untilded — nothing about it was
   * resolved, and a tilde would claim an uncertainty that does not exist
   * (#1937).
   */
  own?: boolean;
  /**
   * A row about what the rest of the map holds on the player (docs/ui-ux.md
   * §10): `you were heard` to `they lost you`. The report is a tier and a
   * count, so there is no bearing to be unknown, and §10 prints the detail
   * column empty. A flag rather than a missing bearing because a Tier-1
   * contact also lacks one, and it prints `bearing unknown` (#1966).
   */
  exposure?: boolean;
}

/** A world-frame bearing in radians, as the log's compass-north degrees. */
function compassDeg(bearing: number): number {
  return (((bearing * 180) / Math.PI + 450) % 360) | 0;
}

/**
 * How long the Tier-4 acquisition brackets stay on screen, milliseconds.
 *
 * The visual half of §3's lock tone. docs/audio-direction.md §11 makes
 * audio-only information a bug, and the lock tone is the one genuinely *new*
 * audible event this layer introduces — every other cue restates something
 * already drawn. So it gets a mark of its own, on the same one-shot rule: it
 * fires once per acquisition and never sustains.
 */
const LOCK_FLASH_MS = 700;

/**
 * How long a contact has to have been less than a track before holding it again
 * is another acquisition, seconds. TUNABLE.
 *
 * A contact at the edge of Tier 4 goes over it and back for as long as it is
 * there. Counted in six skirmishes, five rises in eight were of contacts already
 * acquired and a third of those came inside three seconds, so the brackets
 * strobed; the tone, which sounded once for each voice the contact was given,
 * agreed with them half the time (#2229). One rule now, kept here, and one clock:
 * the mix is told when the brackets close (`ContactAudioEntry.lockInS`).
 */
const REACQUIRE_S = 10;

/** How far off a strike's bearing a contact may stand and still be who pinged, metres. */
const ON_BEARING_M = 5;

/** Where a track hit landed (trackHit.ts), for the harness's probe. */
interface TrackHitAt {
  x: number;
  y: number;
  depthM: number | null;
  /** When it fired, on `performance.now()`'s clock. */
  atMs: number;
}

/**
 * How each hazard phase is drawn.
 *
 * Dormant is faint but never invisible: a hazard the player forgets is a
 * hazard that will surprise them, and surprise is the failure mode the warning
 * phase exists to prevent.
 *
 * Rung 5 in every phase, because a hazard site is map furniture
 * (docs/map-visuals.md §5); the alphas are the ladder's.
 */
const HAZARD_STYLE: Record<HazardPhase, { width: number; alpha: number }> = {
  [HazardPhase.Dormant]: { width: 2, alpha: FURNITURE_OUTLINE_ALPHA.hazardRimDormant },
  [HazardPhase.Warning]: { width: 3, alpha: FURNITURE_OUTLINE_ALPHA.hazardRimWarning },
  [HazardPhase.Active]: { width: 4, alpha: FURNITURE_OUTLINE_ALPHA.hazardRimActive },
  [HazardPhase.Decay]: { width: 3, alpha: FURNITURE_OUTLINE_ALPHA.hazardRimDecay },
};

/**
 * How long the screen-edge exposure flash lasts, milliseconds.
 *
 * Matched to the audio tail (§5's two seconds) rather than chosen: the flash
 * and the strike are one event, and a flash that outlived the sound would keep
 * claiming the player is being lit after they have stopped being lit.
 */
const EXPOSURE_FLASH_MS = 2000;

/** How long a broken-silence ring stays on the hull that broke it. */
const BREAK_SILENCE_FLASH_MS = 2000;

/**
 * How long the under-fire pulse rings on the scope, milliseconds (§5).
 *
 * The pulse is news and lives two seconds like the other transients; the
 * engagement *window* is `PERSISTENCE.UNDER_FIRE_REARM_S` and lives on the
 * same timestamp — one clock, two readers.
 */
const UNDER_FIRE_PULSE_MS = 2000;

/**
 * How long the cross stands on the scope where a hull or a building was lost,
 * milliseconds (§5). TUNABLE.
 *
 * Longer than the pulses, which stand on something that is still there to be
 * looked at afterwards. This is a place and nothing in it, and the player who
 * hears of it is usually looking at another one.
 */
const LOSS_MARK_MS = 8000;

/** What took a hull, as its log row ends (docs/ui-ux.md §10). */
const LOSS_CAUSE_WORDS: Record<LossCause, string> = {
  [LossCause.Crush]: 'crushed',
  [LossCause.Sour]: 'sour water',
  [LossCause.Eruption]: 'eruption',
  [LossCause.Storm]: 'storm',
  [LossCause.Aboard]: 'still aboard',
  [LossCause.OwnLine]: 'your own line',
};

/** What the plateau's bells rang for, as their log row ends (docs/ui-ux.md §5). */
const BELL_CALL_WORDS: Record<BellCall, string> = {
  [BellCall.Convened]: 'work stops',
  [BellCall.Altered]: 'the walk starts over',
  [BellCall.Every]: 'every row at once',
};

/** Something of the player's own, as a log row speaks of it. */
interface OwnSubject {
  x: number;
  y: number;
  name: string;
}

/**
 * The faction glyph's smallest half-extent on screen, pixels.
 *
 * TUNABLE. Sized so the four glyphs stay apart at the zoom a player surveys
 * a fight from: below this the Directorate's chevrons merge into the
 * Bathyarch's plate and the shape stops carrying what §11 asks it to carry.
 */
const GLYPH_MIN_PX = 7;

/**
 * Vertices per projected circle. Rings are facts about the water, so they lie
 * on the terrain — sampled and projected point by point rather than drawn as
 * screen ellipses. 48 keeps a 2,400 m detection ring visibly smooth at survey
 * zoom while staying far under the budget the old per-cell terrain pass spent.
 */
const CIRCLE_SEGMENTS = 48;

/**
 * Where a traced segment crosses a model's screen box, the screen pixels
 * between the points it is re-sampled at, so the break behind a model lands
 * within this of its silhouette (#1557). A 2,400 m ring's vertices stand 314 m
 * apart, wider than any hull, so testing the vertices alone would miss it.
 */
const OCCLUSION_STEP_PX = 2;
/** The most samples one segment is cut into, however long it runs on screen. */
const OCCLUSION_STEPS_MAX = 256;

/**
 * A pool of per-entity symbol Graphics.
 *
 * Symbols — contact marks, bars, glyphs, selection rings — billboard at their
 * entity's projected position with `scale = pxPerM`, so their draw bodies stay
 * in world metres with the entity at the local origin, exactly as the flat
 * chart wrote them. Pooled by entity id so a mark keeps its Graphics across
 * frames instead of churning display objects at 60 Hz.
 */
class SymbolPool {
  readonly layer = new Container();
  private readonly held = new Map<number, Graphics>();
  /**
   * The optional sprite body for a symbol — a Tier-4 track's baked hull
   * (#834), and nothing else so far.
   *
   * A child of the symbol's own Graphics rather than a parallel pool, so it
   * inherits the billboard position and the pixels-per-metre scale the caller
   * has already set and cannot drift a frame away from the outline drawn
   * around it.
   */
  private readonly sprites = new Map<number, Sprite>();
  /**
   * The optional stipple body for a symbol — a classified creature's dots
   * (faunaAgentStipple.ts, #868), and nothing else. A child for the same
   * reason the sprite is.
   */
  private readonly stipples = new Map<number, Graphics>();
  /**
   * Stipple bodies whose symbol was swept, kept for the next creature rather
   * than destroyed. A body draws a *shared* context, and Pixi's `destroy`
   * leaves a Graphics subscribed to its context's events, so every destroyed
   * body would stay reachable from a pattern that lives all match. Recycled,
   * they number the most creatures ever on the chart at once.
   */
  private readonly spareStipples: Graphics[] = [];
  private readonly used = new Set<number>();

  /** A cleared Graphics for this entity, positioned by the caller. */
  acquire(key: number): Graphics {
    let g = this.held.get(key);
    if (g === undefined) {
      g = new Graphics();
      this.held.set(key, g);
      this.layer.addChild(g);
    }
    g.clear();
    g.visible = true;
    // `clear()` empties the vector instructions but a child survives it, so a
    // sprite is opt-in *per frame*: a caller that wants one says so by asking
    // again, rather than every other caller having to remember to hide it.
    const sprite = this.sprites.get(key);
    if (sprite !== undefined) sprite.visible = false;
    // The stipple likewise, which is what keeps a contact demoted below
    // Tier 3 from wearing last frame's species (docs/bestiary.md §3).
    const stipple = this.stipples.get(key);
    if (stipple !== undefined) stipple.visible = false;
    this.used.add(key);
    return g;
  }

  /**
   * The pooled sprite body for this entity, created on first ask and shown by
   * it. `acquire` must have run for this key in this frame — it is what
   * anchors the Graphics this rides on.
   */
  sprite(key: number): Sprite {
    let sprite = this.sprites.get(key);
    if (sprite === undefined) {
      sprite = new Sprite();
      sprite.anchor.set(0.5);
      this.sprites.set(key, sprite);
      this.held.get(key)?.addChild(sprite);
    }
    sprite.visible = true;
    return sprite;
  }

  /**
   * The pooled stipple body for this entity, drawing `context` and shown by
   * this call. `acquire` must have run for this key in this frame. The
   * context is shared and never owned here: swapping it is a pointer write,
   * and the body is recycled rather than destroyed (`spareStipples`).
   */
  stipple(key: number, context: GraphicsContext): Graphics {
    let dots = this.stipples.get(key);
    if (dots === undefined) {
      dots = this.spareStipples.pop() ?? agentStippleGraphics(context);
      this.stipples.set(key, dots);
      this.held.get(key)?.addChild(dots);
    }
    // A no-op when it is already this one (Pixi's setter checks).
    dots.context = context;
    dots.visible = true;
    return dots;
  }

  /** Drop every symbol not acquired since the last sweep. */
  sweep(): void {
    for (const [key, g] of this.held) {
      if (!this.used.has(key)) {
        // The stipple body comes off first and waits for the next creature,
        // so the destroy below never reaches it.
        const dots = this.stipples.get(key);
        if (dots !== undefined) {
          g.removeChild(dots);
          dots.visible = false;
          this.spareStipples.push(dots);
          this.stipples.delete(key);
        }
        // The sprite rides as a child, so it goes with its Graphics. Its
        // *texture* does not: that is owned by the bake caches and freed by
        // destroyHullTextures / destroyStructureTextures at teardown.
        g.destroy({ children: true });
        this.held.delete(key);
        this.sprites.delete(key);
      }
    }
    this.used.clear();
  }

  destroy(): void {
    this.held.clear();
    this.sprites.clear();
    this.stipples.clear();
    this.used.clear();
    // A body drew a shared context and never owned it, so this leaves the
    // patterns alone: destroyAgentStippleContexts frees them at teardown.
    // Nothing calls this today (nor on the tree before #868): EchoRenderer's
    // own destroy drops the whole stage instead. The spares are off that
    // stage, so what releases them is the context destroy, whose
    // removeAllListeners cuts the only reference a pattern kept to them.
    for (const dots of this.spareStipples) dots.destroy();
    this.spareStipples.length = 0;
    this.layer.destroy({ children: true });
  }
}

/**
 * How long one engagement lasts, in simulation ticks (docs/ui-ux.md §5).
 * The mixer derives the same number from the same constant, which is what
 * lets the log and the cue agree about what one fight is.
 */
const UNDER_FIRE_REARM_TICKS = PERSISTENCE.UNDER_FIRE_REARM_S * SIM.TICK_HZ;

/**
 * How long an exposure tier must hold before the log claims it, in simulation
 * ticks (docs/ui-ux.md §10, #623).
 */
const EXPOSURE_SETTLE_TICKS = PERSISTENCE.EXPOSURE_SETTLE_S * SIM.TICK_HZ;

/**
 * What the log says the rest of the map holds on you, per tier.
 *
 * Second person and no subject, because that is the whole fidelity available:
 * `ExposureReport` is a tier and a count, so the row can say what is known
 * about you and can never say by whom — which is §10.5's rule holding on the
 * one channel that points the other way. The count is deliberately left out
 * too; the `TRACKED xn` label carries it live, and a *historical* row saying
 * how many of your hulls were resolved at 04:12 is a fact about your own force
 * that the player already has on their own cards.
 */
function exposureRow(tier: ResolutionTier): string {
  switch (tier) {
    case ResolutionTier.Silent:
      return 'they lost you';
    case ResolutionTier.Contact:
      return 'you were heard';
    case ResolutionTier.Bearing:
      return 'they have your bearing';
    case ResolutionTier.Classification:
      return 'they have you classified';
    case ResolutionTier.Track:
      return 'they have you tracked';
  }
}

/**
 * When a world-space contact mark fades in, milliseconds after it arrives.
 *
 * §2 fixes the start at 250 ms but names no end for the world layer, so the
 * ramp is given the same 250 ms width the minimap's is (150 -> 400). Derived
 * rather than invented: the two layers should feel like one rule.
 *
 * A function of the timing table in effect rather than a module constant,
 * because the visual-first preset (§11) swaps the whole table at runtime.
 */
function worldFadeMs(timing: PrecedenceTiming): { start: number; full: number } {
  return {
    start: timing.WORLD_FADE_START,
    full: timing.WORLD_FADE_START + (timing.MINIMAP_FADE_FULL - timing.MINIMAP_FADE_START),
  };
}

/**
 * Ground that admits nothing at any depth — how solid rock is spelled
 * (packages/backend/src/sim/terrain.ts).
 *
 * `admits` wants a depth between the ceiling and the floor, so a ceiling below
 * the floor leaves an empty interval. Read rather than sent as a flag: the
 * client already has both numbers, and a third field could disagree with them.
 */
function isRock(terrain: TerrainPayload, index: number): boolean {
  return terrain.ceiling[index]! > terrain.floor[index]!;
}

const SELECT_RADIUS_M = 140;
/** How close a right-click must land to a contact or node to mean it. */
const TARGET_RADIUS_M = 160;
/**
 * Aim floor in screen pixels. The two radii above are world metres and shrink
 * with the camera's pull-back; below this floor the screen distance wins, so
 * a survey-zoom click never has to be pixel-perfect.
 */
const AIM_FLOOR_PX = 18;

/**
 * How long the hint bar holds the reason a press did nothing — a locked key,
 * or a price the player could not cover.
 */
const REFUSAL_MS = 4000;

/**
 * A live key's second line where its press would end a selected hull's
 * silence (docs/ui-ux.md §7, #2182): the mode's name, whole, as a warning.
 */
export const SILENT_WARN = 'silent running';
/**
 * And `ENGAGE`'s and `HOLD`'s, which end no silence: a silent hull goes or stands, and shoots at
 * nothing (#2619, #2627). It counts them as `SILENT` does, while the others in hand would fire.
 */
const holdsFire = (holding: number, armed: number): string =>
  holding === armed ? 'holds fire' : `${holding} of ${armed} hold fire`;

/** The same warning for the dive no key gives: a right click under a silent hull (§7, #2573). */
const DIVE_CLICK_WARN = 'RMB here is a dive: breaks silent running';
/** And over a hull whose side has held its fire, as every gun of the player's has (#2596). */
const FIRE_CLICK_WARN =
  'RMB opens fire and ends the truce with all of theirs  \u00b7  your guns hold until you do';
/** An animal has no side to end a truce with, and it answers a shot (#2668). */
const FIRE_ANIMAL_WARN = 'RMB opens fire, and it answers  \u00b7  your guns hold until you do';

/**
 * A posture key's light and its line, read over the whole selection (docs/ui-ux.md §7, #2573):
 * on when every hull is, and a count while only some are.
 */
function postureOf(
  on: number,
  of: number,
  word: string,
  short: string
): { active: boolean; state: string | undefined } {
  if (on === 0) return { active: false, state: undefined };
  return on === of
    ? { active: true, state: word }
    : { active: false, state: `${on} of ${of} ${short}` };
}

/** Digit codes to control-group numbers. docs/ui-ux.md §9. */
const DIGIT_KEYS: Record<string, number> = {
  Digit1: 1,
  Digit2: 2,
  Digit3: 3,
  Digit4: 4,
  Digit5: 5,
  Digit6: 6,
  Digit7: 7,
  Digit8: 8,
  Digit9: 9,
};

// Build hotkeys used to live here as an `e.code` table. They are bindings now
// (`input/bindings.ts`), because §11 commits to full rebinding and a literal
// in a key handler is a binding no screen can edit. `BUILD_ACTION_KIND` maps
// the four build actions onto the structures they arm.

const THROTTLE_LABEL: Record<HarvestThrottle, string> = {
  [HarvestThrottle.Idle]: 'idle',
  [HarvestThrottle.Trickle]: 'trickle',
  [HarvestThrottle.Standard]: 'standard',
  [HarvestThrottle.Overburden]: 'OVERBURDEN',
};

/**
 * The harvest throttle's code on the squad page. Named so the uniqueness test
 * can count it beside the tables below (docs/ui-ux.md §9, "A code names one
 * thing"): the Thurible held `THR` until #1886.
 */
export const THROTTLE_CODE = 'THR';

/**
 * Compact unit names for command-bar buttons on narrow screens. Every code here,
 * in REFIT_SHORT, in STRUCTURE_SHORT and THROTTLE_CODE is unique across all four
 * (docs/ui-ux.md §9): a code sits beside any other its navy fields, and one rule
 * over every navy is simpler to hold than one per navy.
 */
export const UNIT_SHORT: Record<UnitKind, string> = {
  [UnitKind.LightScout]: 'SCT',
  [UnitKind.Corvette]: 'CRV',
  [UnitKind.Cruiser]: 'CRZ',
  [UnitKind.AbyssalSubmersible]: 'SUB',
  [UnitKind.Chorister]: 'CHR',
  [UnitKind.Clarion]: 'CLR',
  [UnitKind.Harvester]: 'HRV',
  [UnitKind.Tender]: 'TND',
  [UnitKind.Bulwark]: 'BLW',
  [UnitKind.Spinner]: 'SPN',
  [UnitKind.Sower]: 'SOW',
  [UnitKind.Precentor]: 'PRC',
  [UnitKind.Dredge]: 'DRG',
  [UnitKind.Cantus]: 'CNT',
  [UnitKind.Reciter]: 'RCT',
  [UnitKind.Freighter]: 'FRT',
  [UnitKind.Drifter]: 'DRF',
  [UnitKind.Verger]: 'VRG',
  [UnitKind.Antiphon]: 'ANT',
  // The scouts (#506). 'BCN' rather than 'BEA' so no two codes in the roster
  // share their first two letters at a glance on a narrow bar.
  [UnitKind.Beacon]: 'BCN',
  [UnitKind.Glider]: 'GLD',
  [UnitKind.Acolyte]: 'ACO',
  // 'HER' rather than 'HLD', which is the Hold refit (#1886).
  [UnitKind.Herald]: 'HER',
  // The ordnance hulls (#507).
  [UnitKind.Broadside]: 'BRD',
  [UnitKind.Weaver]: 'WVR',
  // 'THU' rather than 'THR', which is the harvest throttle (#1886).
  [UnitKind.Thurible]: 'THU',
  [UnitKind.Lance]: 'LNC',
  // The siege hulls (#508).
  [UnitKind.Furnace]: 'FRN',
  [UnitKind.Blight]: 'BLT',
  [UnitKind.Lure]: 'LUR',
  [UnitKind.Tocsin]: 'TCS',
  // The line hulls and the anchor (#509). 'REE' rather than 'RED', which is
  // a colour word on a bar where colour already means something; 'BWR'
  // rather than 'BOW', which is the end of a ship.
  [UnitKind.Caisson]: 'CSN',
  [UnitKind.Reed]: 'REE',
  [UnitKind.Bower]: 'BWR',
  // The mid-tier (#531). 'DRK' rather than 'DER', which reads as a fragment;
  // 'RSP' rather than 'RES', which is the crystal's own three letters on a
  // bar where a resource abbreviation already means something else.
  [UnitKind.Derrick]: 'DRK',
  [UnitKind.Responsory]: 'RSP',
  // The carriers (#838). The craft have codes for the own-force readouts and
  // for nothing else: no craft is ever a button, because no commander builds
  // one (docs/units.md, "The craft").
  [UnitKind.Gantry]: 'GTY',
  [UnitKind.Rootstock]: 'RTS',
  [UnitKind.Succentor]: 'SUC',
  [UnitKind.Offertory]: 'OFF',
  [UnitKind.Spark]: 'SPK',
  [UnitKind.Runner]: 'RNR',
  [UnitKind.Treble]: 'TRB',
  [UnitKind.Versicle]: 'VRS',
};

/**
 * The refits, as the bar abbreviates them (docs/systems-progression.md §2).
 * Same three-letter register as the hulls and the structures beside them.
 */
export const REFIT_SHORT: Record<RefitKind, string> = {
  [RefitKind.Pressure]: 'PRS',
  [RefitKind.Plate]: 'PLT',
  [RefitKind.Drive]: 'DRV',
  [RefitKind.Magazine]: 'MAG',
  [RefitKind.Hold]: 'HLD',
};

/** Compact structure names for the build buttons. */
export const STRUCTURE_SHORT: Record<StructureKind, string> = {
  [StructureKind.Bastion]: 'BAS',
  [StructureKind.Refinery]: 'REF',
  [StructureKind.Foundry]: 'FND',
  [StructureKind.SentinelTurret]: 'TUR',
  [StructureKind.BaffleBarge]: 'BAF',
  [StructureKind.Cantor]: 'CAN',
  [StructureKind.VentTap]: 'TAP',
  [StructureKind.SoundingSpire]: 'SPI',
  [StructureKind.SporeVeil]: 'VEI',
  [StructureKind.Slipway]: 'SLP',
  [StructureKind.BioReactor]: 'BIO',
};

/** What a cell waiting on a clock of its own prints in its line's place. */
function readyIn(seconds: number): string {
  return `ready in ${Math.ceil(seconds)} s`;
}

/**
 * The refusal of a DECOY or a CHARGE whose suite is recharging (docs/ui-ux.md
 * §7), on the cell and on its key. One suite serves both, on one clock.
 */
function rechargeText(order: 'DECOY' | 'CHARGE', seconds: number): string {
  return `${order}: the suite is recharging — ${readyIn(seconds)}`;
}

/** SCREEN with its magazine spent: where it refills (docs/systems-combat.md §5). */
const SCREEN_EMPTY_TEXT = 'SCREEN: magazine empty — rearm at a Bastion or a Foundry';

/**
 * The hulls a DECOY press sends, or why it sends none. The cell and its order
 * both read this, so the grey cannot name a hull the order does not use: the
 * cell once read the first armed hull while `N` sent every ready one (#1735).
 */
function decoyOrder(units: readonly OwnUnit[]): {
  ready: OwnUnit[];
  /** The soonest recharge, when every suite is recharging. */
  coolingS?: number;
  refusal: string | null;
} {
  const armed = units.filter(carriesDecoy);
  if (armed.length === 0) {
    return { ready: [], refusal: gunRefusal('DECOY', units) ?? NO_DECOY_TEXT };
  }
  const ready = armed.filter((u) => u.decoyCooldownS === undefined);
  if (ready.length > 0) return { ready, refusal: null };
  const coolingS = Math.min(...armed.map((u) => u.decoyCooldownS!));
  return { ready, coolingS, refusal: rechargeText('DECOY', coolingS) };
}

/**
 * The hulls a MINE press sends, or why it sends none. The cell and `M` both
 * read this, as DECOY's do `decoyOrder`.
 *
 * The server's own tests (`layMine`): a hull with a gun lays from its rack, and
 * a grown magazine while it has a mine left; neither lays while it is still
 * laying the last one; and the navy holds `cap` mines at most, of which `live`
 * are in the water. A mission's weapons-cold hull has no rack, and says so
 * (#2218). The cell once asked only who carries mines, so it stayed lit at the
 * cap and while a hull was laying, and the server dropped the order without a
 * word (#2494).
 *
 * The server takes the hulls in the order sent, so near the cap the first ones
 * lay and the rest are not sent. The reason is the one that stays longest: an
 * empty magazine, then the cap, then the three seconds of a lay. No separators,
 * as in every refusal: the line is never shortened.
 */
function mineOrder(
  units: readonly OwnUnit[],
  live: number,
  cap: number
): {
  ready: OwnUnit[];
  /** The soonest to finish, when every hull that could lay is laying. */
  layingS?: number;
  refusal: string | null;
} {
  const stocked = units.filter((u) => (u.mines === undefined ? carriesDecoy(u) : u.mines > 0));
  if (stocked.length === 0) {
    const refusal = units.some((u) => u.mines !== undefined)
      ? 'MINE: magazine empty — a veil, Bastion or Bower regrows it'
      : (gunRefusal('MINE', units) ??
        'MINE: no hull selected carries mines — a hull with a gun does');
    return { ready: [], refusal };
  }
  const room = Math.max(0, cap - live);
  if (room === 0) {
    return {
      ready: [],
      refusal: `MINE: at your limit of ${cap} mines — one must go off or run out first`,
    };
  }
  const ready = stocked.filter((u) => u.layingS === undefined).slice(0, room);
  if (ready.length > 0) return { ready, refusal: null };
  const layingS = Math.min(...stocked.map((u) => u.layingS!));
  return { ready, layingS, refusal: `MINE: still laying the last one — ${readyIn(layingS)}` };
}

/**
 * The hulls a CHARGE press sends and the depth it sets, or why it sends none.
 * The cell and `C` both read this, as DECOY's do `decoyOrder`.
 *
 * The server's own tests, asked per hull (`Match.orderDepthCharge`,
 * `dropDepthCharge`): the set depth lies outside the dropper's band, its rating
 * carries a charge there (`depthChargeCarries`, refits counted, #1268), and it
 * has a suite that is ready. The cell once asked only the first two, so it lit
 * for a Harvester, a cold hull, a craft and a recharging one, and the server
 * dropped the order without a word (#2283).
 *
 * `depth` is the station of the band under the first hull that has a suite, or
 * null from the Abyssal and where none has one. That hull's depth rather than
 * the one it is headed for, and a band rather than a rung, because that is the
 * test the server makes: rung to rung from the ordered depth sent a Mid-Water
 * hull's charge to the duct's 1,200 m, inside its own band (#1260). One hull
 * decides, so a mixed-depth squad drops one pattern rather than fanning it out.
 * Ready or not, so the depth on the key does not jump as a suite recharges.
 * With an aimed contact (`chargeContact`), its depth instead (#1994), already
 * resolved for this listener since a contact only carries one at Tier 3+.
 *
 * The reason is the one that stays: a hull no wait would let drop there says
 * its band or its rating, and one that would says how long the wait is.
 */
function chargeOrder(
  units: readonly OwnUnit[],
  aimed: Contact | null
): {
  ready: OwnUnit[];
  depth: number | null;
  /** The soonest recharge, when every hull that could drop there is recharging. */
  coolingS?: number;
  refusal: string | null;
} {
  const armed = units.filter(carriesDecoy);
  const lead = armed[0];
  if (lead === undefined) {
    return { ready: [], depth: null, refusal: gunRefusal('CHARGE', units) ?? NO_CHARGE_TEXT };
  }
  const below = BAND_BELOW[depthBandFor(lead.depth)];
  const depth = aimed?.depth ?? (below === undefined ? null : BAND_STATION_DEPTH_M[below]);
  if (depth === null) return { ready: [], depth, refusal: 'CHARGE: no band below the Abyssal' };
  const band = depthBandFor(depth);
  const crossing = armed.filter((u) => depthBandFor(u.depth) !== band);
  const able = crossing.filter((u) => depthChargeCarries(u.pressureRating, u.depth, depth));
  const ready = able.filter((u) => u.decoyCooldownS === undefined);
  if (ready.length > 0) return { ready, depth, refusal: null };
  if (able.length > 0) {
    const coolingS = Math.min(...able.map((u) => u.decoyCooldownS!));
    return { ready, depth, coolingS, refusal: rechargeText('CHARGE', coolingS) };
  }
  const metres = depth.toLocaleString('en-US');
  return {
    ready,
    depth,
    refusal:
      crossing.length === 0
        ? `CHARGE: contact at ${metres} m is in this hull's band`
        : `CHARGE: a PR-${crossing[0]!.pressureRating} charge implodes before ${metres} m`,
  };
}

/**
 * The hull a SCREEN press lays from, or the rack it waits on and why;
 * undefined when no selected hull has a rack, and the cell is not drawn.
 *
 * The cell's count is this hull's magazine. One hull lays (`commandLayDecoy`
 * says why), so the cell shows the hull that would, not the first selected:
 * that once greyed SCREEN over a ready rack behind an empty one (#1735).
 */
function screenOrder(
  units: readonly OwnUnit[]
): { hull: OwnUnit; refusal: string | null } | undefined {
  const racks = units.filter((u) => u.decoys !== undefined);
  if (racks.length === 0) return undefined;
  const stocked = racks.filter((u) => u.decoys! > 0);
  const layer = stocked.find((u) => u.decoyLayCooldownS === undefined);
  if (layer !== undefined) return { hull: layer, refusal: null };
  if (stocked.length === 0) return { hull: racks[0]!, refusal: SCREEN_EMPTY_TEXT };
  // Every stocked rack is between decoys: the one that is ready soonest.
  const soonest = stocked.reduce((a, b) => (b.decoyLayCooldownS! < a.decoyLayCooldownS! ? b : a));
  return {
    hull: soonest,
    refusal: `SCREEN: next decoy in ${Math.ceil(soonest.decoyLayCooldownS!)} s`,
  };
}

/**
 * A command key, from the glass frames (docs/ui-ux.md §12.5, "The command
 * card"), in units from its own corner; a `mid` is where a line's middle
 * stands, closer than the frames', whose key is 44 tall (§11). The margins are
 * one figure for every navy, so a cell stands in one place in all four.
 *
 * A word too long for its room steps down a pixel at a time to its floor (§9):
 * the navies' data faces run 0.54 to 0.61 em, so a figure that fits one navy's
 * key can overrun the next one's.
 */
const KEY = {
  /** `top` is from the block's own top, the Consortium's figure in the frames. */
  grid: {
    margin: 12,
    gap: 5,
    rowGap: CONSOLE_GRID.gap,
    top: CONSOLE_GRID.head,
    h: CONSOLE_GRID.row,
    cols: 4,
    rows: CONSOLE_GRID.rows,
  },
  /** A key this wide or wider wears its cap and says what its press does. */
  wide: 100,
  name: { x: 10, mid: 11, px: 13, floor: 10, spacing: 0.52 },
  line: { mid: 25.5, px: 12, floor: 9 },
  /** The room a word keeps clear of the key's right edge. */
  right: 6,
  /** Under `wide`: closer to the edge, and the name alone on the middle. */
  narrow: { x: 8, right: 4 },
  cap: { right: 6, top: 3, h: 16, padX: 6, px: 12, gap: 4 },
  cross: { x: 14, size: 16, wordX: 36, px: 14 },
  narrowCross: { x: 10, size: 12, wordX: 28, px: 12 },
} as const;

/**
 * The tabs and MENU (docs/ui-ux.md §12.5, "The tabs and MENU"). The tabs are the
 * command card's head, on the line where every other block has its title.
 * `shareTabs` (consoleLayout.ts) says what each takes of it, and `menuBox` where
 * MENU stands. The words step down a pixel at a time, all five together, until
 * each has `pad` beside it.
 */
const TABS = { pad: 10, floor: 9 } as const;

/** What stands in MENU's capsule, from its left end; the cap, from its right. */
const MENU = {
  icon: { x: 16, size: 16 },
  word: { x: 38, px: 14, spacing: 0.84 },
  capRight: 14,
} as const;

/** The needle in Home's key, from its middle to a point and to a side, HUD px. */
const HOME_NEEDLE = { long: 8, wide: 3.5 } as const;

/** What a press on Home's key does, for the hint line, its key second as MENU's is. */
const HOME_KEY_HINT = [
  'HOME',
  'Home key',
  'turns the view back to north and 55°, its focus on the seabed',
  'keeps your place and zoom',
].join('  \u00b7  ');

/** How a pooled word is set: its face, size, weight, letter-spacing and ink. */
interface WordLook {
  /** The title face has one weight a navy, its dress's, so `weight` is the other two's. */
  face: 'body' | 'data' | 'title';
  size: number;
  fill: number;
  weight?: '400' | '600';
  spacing?: number;
  italic?: boolean;
  /** Lit in its own ink by the glow recipe, 10 px soft (§12.5, rule 2). */
  lit?: boolean;
}

/** One command-bar button: screen-space bounds plus what pressing it does. */
interface BarButton {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  enabled: boolean;
  /** Rendered highlighted (e.g. Silent Running currently on). */
  active: boolean;
  /**
   * Highlighted because it waits on the player's next click: ENGAGE with a
   * target still to pick, a structure still to place. Lit in the dress's
   * *asks* ink, where a toggle is lit in what *tells* (docs/ui-ux.md §12.5).
   */
  armed?: boolean;
  action: () => void;
  /**
   * What the hint bar says when the button is pressed while disabled — the
   * reason attached to the grey-out that docs/ui-ux.md §7 asks for. A priced
   * button names the account it fell short in. Absent, the press is
   * swallowed, which is what it was before anything carried a reason.
   */
  refusal?: string;
  /**
   * What the hint bar says while the pointer rests on the button: the whole
   * name of what a code like `SUB` over `260+80c` makes, and the price in words, so
   * the `c` and `b` suffixes are spelled out where they are met (#1589). A
   * priced button carries one; the orders' own words are their names.
   */
  hover?: string;
  /**
   * Where this entry stands when the card is offered more than it holds
   * (docs/ui-ux.md §9, "What yields when the card is full"). Lower yields
   * first; `YIELD.CORE` when absent.
   */
  yieldRank?: number;
  /**
   * A second line under the label: what pressing costs, as `260+80c` under a
   * hull's or a structure's code (docs/ui-ux.md §9) and `+25 SIG` on ENGAGE
   * ("What a shot costs"), or where it sends what it drops, as `1,000 m MID`
   * on CHARGE. A code and its price shared one line until the navies' faces
   * ran `DRG 450+40c+60b` past its key's rim (#2182).
   */
  price?: string;
  /** Wear the player's doctrine mark beside `price` (§12.5) — the Knights' shot. */
  priceMark?: boolean;
  /**
   * How `price` is set (§12.5, "The command card"): a shot's in the text ink at
   * weight 600, a ping's reach in the asks ink, since both are what the press
   * costs in being heard. A price in nodules, and a depth, in the label ink.
   */
  priceInk?: 'shot' | 'asks';
  /** Drawn as a cross and its word: the key that clears the selection. */
  cross?: boolean;
  /** The door to §9.5's menu, over the console's far end: `paintMenu` draws it. */
  menu?: boolean;
  /** The state the order is in, `ON — open`, where it has no price. */
  state?: string;
  /** What the press does, on a live key with room to say it (`KEY.wide`). */
  does?: string;
  /** The order the key gives, for its cap and the hint line to name its key. */
  bound?: BindableAction;
  /**
   * The greyed key's own line, said in place of `price` while the key is
   * disabled: `withheld` where a mission's rule holds it (docs/ui-ux.md §7,
   * #2182). The press still puts the lock's whole authored reason in the hint
   * bar, through `refusal`; the grey already says disabled.
   */
  reason?: string;
  /**
   * A live key's warning, said in place of `price` in the asks ink:
   * `silent running` where the press would end a selected hull's silence
   * (docs/ui-ux.md §7, #2182). The server serves the order and ends the
   * silence rather than refusing it, so the key stays live and says so, and
   * its `hover` says what the press costs.
   */
  warn?: string;
  /** A tab in the command card's head, or MENU: no cell, and drawn apart from one. */
  tab?: boolean;
}

/**
 * The card's yield order — §2's block-drop order applied one level down, and
 * for its reason: "the order is what each costs to lose".
 *
 * A key is not what makes an entry cheap to lose. §2 makes the command card
 * the mouse's route to every order, and a hand on the mouse is not on the
 * keys, so the thing that decides rank is whether the *card* is the only
 * route — not whether a keyboard has a second one.
 */
export const YIELD = {
  /** A click on empty water does the same thing (`resolveSelection`). */
  DESELECT: 0,
  /** Direct depth shortcuts retain their keys and the existing click route. */
  DEPTH_SHORTCUT: 1,
  /** Reached for occasionally, and never in the same breath as a move order. */
  SITUATIONAL: 2,
  /** The orders a player gives all match. The default. */
  CORE: 3,
  /** Nothing but this button reaches it. Yields only to another of its own. */
  ONLY_ROUTE: 4,
} as const;

/**
 * The entries a card shows when it is offered more than `cells` — §9, "What
 * yields when the card is full". Lowest rank goes first, and within a rank the
 * later entry goes, so the authored order still decides among equals; the
 * survivors keep that order, so a cell moves only when something above it
 * actually left. Exported so the order can be held over a list whose push
 * order disagrees with its ranks, which no page the card is offered today does.
 */
export function yieldToCells<T extends { yieldRank?: number }>(
  model: readonly T[],
  cells: number
): readonly T[] {
  if (model.length <= cells) return model;
  return model
    .map((entry, i) => ({ entry, i, rank: entry.yieldRank ?? YIELD.CORE }))
    .sort((a, b) => b.rank - a.rank || a.i - b.i)
    .slice(0, cells)
    .sort((a, b) => a.i - b.i)
    .map((held) => held.entry);
}

// The console's block geometry — the pad, the gap, each block's width, the
// tabs' shares and where MENU stands — lives in consoleLayout.ts, which the
// shell reads too to stand the free-water camera panel beside the command block.

/**
 * How far a readout's control reaches past its glyphs, each side (#724).
 *
 * Six rather than eight because §2's strip leaves 16 px between readouts, and
 * two controls that met in the middle would have no gap at all — a pointer
 * crossing the strip would then never be over nothing, and every readout's
 * line would hand straight over to the next one's.
 */
const TARGET_PAD_PX = 6;

/**
 * The SIG meter, to docs/ui-ux.md §3 — "240 x 12 px at 1080p, above a two-line
 * readout". §1.4 makes it the one element that is never a submenu and never a
 * toggle, and it had been drawn as a 40-120 px offcut squeezed between the
 * stockpiles and whatever width was left.
 */
/**
 * The two stops the SIG scale snaps at, as fractions of the bar: what a
 * dress's housing marks (docs/ui-ux.md §12.5, rule 4). From the bands
 * `sigColor` reads, so a mark and a colour change cannot disagree.
 */
const SIG_STOPS: readonly number[] = [SIG_BANDS.AMBER / 100, SIG_BANDS.RED / 100];

/**
 * Ask the page for a dress's vendored faces. Never rejects and never waits on
 * a runner with no font set: the dress's fallback stack carries a miss.
 */
async function loadDressFaces(dress: HudDress): Promise<void> {
  if (typeof document === 'undefined' || document.fonts === undefined) return;
  try {
    await Promise.all(dress.fontFaces.map((face) => document.fonts.load(face)));
  } catch {
    /* the fallback stack in the dress's font tokens carries it */
  }
}

const SIG_METER = {
  W: 240,
  H: 12,
  /**
   * How long a full-scale transient takes to fall back to the baseline. The
   * hold only falls once the burst is over — a ping holds 95 for its whole 3 s
   * (docs/systems-echo.md §5) — so the overlay outlives it by at most this:
   * enough to be read and not so long that it reads as a second baseline.
   */
  SPIKE_DECAY_MS: 2200,
  /** The single flash when a hull crosses into the red band (§3). */
  FLASH_MS: 320,
} as const;

/** Seconds left of a hold, as the strip and the card both say them: never 0 while it stands. */
function toneLeft({ heldS, ofS }: NonNullable<OwnUnit['sounding']>): number {
  return Math.ceil(ofS - heldS);
}

/** Between `/ 100` and §3's tube, and between the tube and its second line. */
const SIG_ROW_GAP = 20;
/** The second line at its widest common form, the slot `sigRowWidth` holds. */
const SIG_CENSUS_SLOT = 'ALL 00 UNITS \u00b7 00 LOUD';
/**
 * That line's count at its widest, bare and under an order: two figures each,
 * which the 40 berths hold a fleet to, in the widest figure of the body face.
 */
const SIG_COUNT_WIDEST = ['88 UNITS \u00b7 88 LOUD', 'ALL 88 UNITS \u00b7 88 LOUD'] as const;

/**
 * The mix's word as §3's second line prints it: the band's name, and what
 * the plant is doing to your hearing. While a hull holds a tone it is the tone and the
 * seconds left of it, `tone`, since the tone is in the plant's place (§5, #2465).
 */
function mixWord(mix: { label: string; worldGain: number }, tone: string | null = null): string {
  const deaf = mix.worldGain < 1 ? '  \u2013 masking' : mix.worldGain > 1 ? '  \u2013 open' : '';
  return `${tone ?? mix.label.toUpperCase()}${deaf}`;
}

/**
 * Every form the mix's word takes, so its slot after the census is held at
 * the widest: a word that changes with the plant would otherwise move every
 * cell after it. Read off the bands themselves, so a renamed one cannot leave
 * the slot short.
 */
const SIG_BAND_SLOTS = [
  ...[...SELF_BANDS, selfMixFor(0, true)].map((mix) => mixWord(mix)),
  // The longest word a mission has for a hold: `missions.test.ts` holds `doing` to it.
  mixWord(selfMixFor(100, false), 'SOWING 88 s'),
];

/**
 * The strip's cells — docs/ui-ux.md §12.5, "What stands on the glass" (#2182).
 *
 * In HUD units from the screen's top-left; the pane is `STRIP_PANE`, 60 tall
 * from 6. `label` and `value` are the tops of a cell's two lines, `icon` the
 * top of its 17-unit mark, which a cell sets `iconX` after its rule and its
 * lines `textX` after it, as the frames do. A cell is as wide as its longer
 * line, never the frames' 124: they were drawn at 1,920 px, and a fixed cell
 * runs a 1,440 px window off its edge at 100%.
 */
const STRIP = {
  /** From the pane's left edge to `SIG`. */
  lead: 20,
  label: 19,
  value: 34,
  /** Where §3's value, `SIG` and the tube centre: the field's middle. */
  mid: 36,
  icon: 28,
  iconSize: 17,
  iconX: 12,
  textX: 38,
  /** From a cell's longer line to the next cell's rule. */
  gap: 20,
  /** The rules between cells: 28 tall, centred on the pane. */
  ruleH: 28,
  /** The tube's top, under the scale's ticks and over its numerals. */
  tube: 24,
  /** `0`, `30`, `65` and `100`: their boxes' top, under the band legend. */
  numerals: 41,
  /** Between `SIG` and the value, and the value and `/ 100`. */
  ofGap: 8,
  /** Either side of the dot between the census and the mix's word. */
  dot: 7,
  /** From the second line's top to the Consortium's legend's. */
  legendDrop: 18,
  /** The draw's segments: one per unit asked, at most 12. */
  seg: { step: 10, w: 8, h: 8 },
  /** The lit well `TRACKED` stands in. */
  well: { top: 16, h: 40, padL: 14, textX: 40, padR: 16 },
  /**
   * The two lit things, by the glow recipe: the peak 14 soft at 35% and the
   * alert's words 10 soft in full ink, as the frames light them, and the
   * alert's well the recipe's second stroke, since a drawn shape has no blur.
   */
  glow: {
    peak: { blur: 14, alpha: 0.35 },
    alert: { blur: 10, alpha: 1 },
    well: { width: 3, alpha: 0.18 },
  },
  /** The count's right edge, in from the pane's. */
  countRight: 22,
} as const;

/**
 * What the strip gives up when it runs short, each by the step that takes it:
 * docs/ui-ux.md §12.5's list ("What stands on the glass"), in the order the
 * owner set on 21 and 23 December 2026 (#2182). A step keeps what the ones
 * before it gave up, so a thing stands at every stage under its own number.
 */
const STRIP_GIVES = {
  /** The room held for the mix's word. */
  wordRoom: 1,
  /** The map's name. */
  name: 2,
  /** Every cell's word, `CONTACTS` among them. */
  words: 3,
  /** The room held for the count on §3's second line. */
  countRoom: 4,
  /** The draw's segments. */
  segments: 5,
  /** `/ 100`. */
  hundred: 6,
  clock: 7,
  /** Half the tube's length. */
  half: 8,
  /** §3's second line, and the Consortium's legend under it. */
  line: 9,
} as const;

/** §3's tube, as long as the strip has room for at `stage` (`STRIP_GIVES`). */
function sigTubeWidth(stage: number): number {
  return stage < STRIP_GIVES.half ? SIG_METER.W : SIG_METER.W / 2;
}

/**
 * The selection card on the glass — docs/ui-ux.md §12.5, "The selection card"
 * (#2182). In HUD units, down from the block's title, which the kit sets
 * where the frames set theirs, and across from the title's left edge: the
 * frames' columns at 16, 124 and 204 less the 16 the title stands in by.
 * A `mid` is where a line's middle stands: the frames' boxes are one line tall,
 * and a canvas text's is taller. Its lines stand closer than theirs, in a block
 * 24 lower (§2), and a value nearer its own label than the next row's.
 */
const CARD = {
  group: 8,
  icon: { top: 22, size: 20 },
  name: { x: 28, mid: 32, size: 20, least: 14 },
  chip: { top: 23, h: 19, padX: 8, gap: 6 },
  bar: { top: 47, h: 8 },
  /** Each row's label and value middles. */
  rows: [
    { label: 64, value: 77 },
    { label: 94, value: 107 },
  ],
  cols: [0, 108, 188],
  /** A value's size, and the least it is set at to fit its cell (§12.5). */
  value: { size: 14, least: 12 },
  /** What a value keeps clear of the next column. */
  gap: 8,
  /**
   * QUEUE's words, in characters, the same in every navy: the narrowest
   * cell, the Commune's 118 units, holds 16 characters of its own Space Mono,
   * the widest data face at 0.612 em, at the 12 px floor.
   */
  queueChars: 15,
  state: 124,
} as const;

/**
 * The fleet card's geometry, from the glass frames (docs/ui-ux.md §12.5,
 * "The fleet card"), in units from the block's edge and from where its title
 * stands. Three rows of controls 4 apart, a console row tall where the frames'
 * are 44 (§11), so what stands in one is closer than theirs.
 */
const FLEET = {
  /**
   * The frames' 12 needs a block of 260; at 11 the five keys keep §11's 44
   * units in the 258 that still stands on a 1,440 px window (consoleLayout.ts).
   */
  margin: 11,
  census: 8,
  rows: { hulls: 20, groups: 24 + CONSOLE_GRID.row, idle: 28 + 2 * CONSOLE_GRID.row },
  h: CONSOLE_GRID.row,
  chip: {
    gap: 6,
    icon: { x: 10, top: 5, size: 16 },
    word: { x: 32, mid: 13, size: 13 },
    badge: { right: 11, mid: 13, padX: 6, h: 17 },
    bar: { x: 32, top: 25, h: 6, right: 12 },
  },
  key: { count: 5, gap: 4, digit: { mid: 12, px: 16 }, tally: 27 },
  idle: { x: 12, mid: 17.5 },
} as const;

/**
 * The widest inset a glass card's title stands at, the Commune's. A name's
 * words are fitted to the room it leaves, so every navy reads the same name
 * (docs/ui-ux.md §12.5, "What no navy changes"): the four share one body
 * face, and only the size is fitted to a navy's own room.
 */
const NAME_CUT_INSET = Math.max(
  ...(Object.keys(HUD_DRESS) as HudDressName[])
    .filter((name) => HUD_DRESS[name].glass !== null)
    .map((name) => kitFor(name).titleAt.x)
);

/**
 * The production card's geometry, from the glass frames (docs/ui-ux.md §12.5,
 * "The production card"): one row a yard on the command card's own grid, and a
 * column at its right where the block is wide enough for both.
 */
const PROD = {
  /** The block's width from which the column stands, and the rows read in words. */
  column: 580,
  words: 392,
  margin: 10,
  /** A row's width beside the column. */
  rowW: 372,
  top: KEY.grid.top,
  h: KEY.grid.h,
  pitch: KEY.grid.h + KEY.grid.rowGap,
  rows: 3,
  icon: { x: 12, top: 3, size: 16 },
  /** The name and the bar's left; the frames' column for what the line does. */
  text: 36,
  does: 112,
  /** The upper line's middle, and the one that sets 12 px on its 13 px baseline. */
  upper: 11,
  small: 12,
  lower: 26,
  right: 8,
  /**
   * What a row keeps for its time, so every navy fits the same words beside it.
   * It stands clear of a capsule that runs under it on a narrow row.
   */
  time: { px: 16, floor: 14, room: 50, mid: 10 },
  bar: { top: 23, h: 6, words: 96, codes: 60 },
  queue: { word: 142, from: 180, codesFrom: 104, h: 16, padX: 8, gap: 4 },
  side: { hair: 18, x: 26, top: 38, pitch: 28, icon: 14, text: 22, value: 13, right: 12 },
} as const;

/** What one yard's line is doing, as the production card reads it (§12.5). */
interface YardLine {
  does: 'building' | 'fitting' | 'idle' | 'rising' | 'withheld';
  /** What it makes, whole and as its code; absent on a line that makes nothing. */
  subject?: string;
  code?: string;
  /** 0 to 1: of what it makes, or of the yard's own hull while that goes up. */
  progress: number;
  /** Seconds left at the draw's present rate; present exactly while it runs. */
  leftS?: number;
  waiting: readonly UnitKind[];
}

const YARD_ICON: Partial<Record<StructureKind, StripIcon>> = {
  [StructureKind.Bastion]: 'structure',
  [StructureKind.Foundry]: 'foundry',
  [StructureKind.Slipway]: 'slipway',
};

/** `14s`, and past 99 of them `1:40`: a line's time in the row's few figures. */
function clockLeft(seconds: number): string {
  const s = Math.ceil(seconds);
  return s <= 99 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** What a leg of a hull's plan is called in its QUEUE cell. */
const LEG_WORD: Record<QueuedOrderView['kind'], string> = {
  move: 'move',
  attackMove: 'engage',
  attack: 'attack',
  harvest: 'field',
};

/**
 * How far down a box in one face its baseline sits, as a share of the box:
 * near enough for every data face here to set `/ 100` on §3's value's line.
 */
const BASELINE_SHARE = 0.8;

/** §3's scale under the glass tube: the stops and its two ends. */
const SIG_NUMERALS = [0, SIG_BANDS.AMBER, SIG_BANDS.RED, 100] as const;

/**
 * The loudness collar — docs/ui-ux.md §3.5.
 *
 * §3's meter is a fleet instrument: it reports a peak, and a max cannot say
 * which hull it is reading. The collar is that reading, per hull, on the hull.
 *
 * A *sweep* and not a radius, which is the whole of what changed from the tick
 * it replaces. That tick grew a circle by 0.35 m per SIG point — a distance
 * invented for a quantity that is not a distance, in a view where every other
 * radius on the ground is a real measurement (the detection ring, the ping
 * preview, §4.5's veil). What loudness actually reaches is the ring's to draw
 * and the water's to price; what belongs on the hull is the number.
 *
 * Read as an arc length before it is read as a colour, which is what carries
 * it through §11's palettes rather than leaving it dependent on them.
 */
const LOUDNESS_COLLAR = {
  /**
   * How far the collar clears the selection ring, as a share of the figure it
   * captions — never a flat metre count, which is what this replaces.
   *
   * The renderer draws figures from a **7 m** half-extent (a 14 m craft, #838)
   * to a **220 m** one (a Bastion's footprint), a range of 31x, and a flat gap
   * cannot serve both ends of it. At +6 and +8 two lanes are 29% of a craft
   * apart and **1.8% of a Bastion**, so on everything large the collar and the
   * selection ring were the same circle: a selected structure lost its dial
   * outright and its sweep read as a partly-coloured selection ring.
   *
   * A share holds the separation constant instead. The floor is for the other
   * end — on a 7 m craft 12% is under a metre, and a mark still needs room a
   * figure that small cannot give it proportionally.
   */
  CLEAR_SHARE: 0.12,
  /** Metres, for the figures too small for the share to clear. */
  CLEAR_FLOOR_M: 4,
  /**
   * The dial the sweep is read against. Without it a sweep is a stray arc.
   * Rung 6's, so the ladder holds it (ladder.ts).
   */
  TRACK_ALPHA: INSTRUMENT_OUTLINE_ALPHA.collarTrack,
  /** Screen pixels, like every stroke on an instrument (§11's UI scale). */
  TRACK_PX: 1,
  /**
   * The glow recipe — docs/style-neon-noir.md, "The glow recipe": a core at
   * full opacity under two halo layers, which is that section's hard cap.
   *
   * Widths are screen pixels rather than metres for the reason every stroke on
   * this HUD is: a halo is a property of the instrument, not of the water.
   */
  HALO_OUTER_PX: 10,
  HALO_OUTER_ALPHA: 0.11,
  HALO_INNER_PX: 5,
  HALO_INNER_ALPHA: 0.36,
  CORE_PX: 1.6,
  /**
   * What is left of the halo at SIG 0, as a share of the widths above.
   *
   * The halo rides SIG like the crackle does, for a reason that section states
   * outright: "bloom-everything is the failure mode of this style; when in
   * doubt, **darken the neighbourhood instead of brightening the subject**."
   * A halo of the same weight on every emitter is that failure — with a base
   * and a handful of hulls on screen the chart became a light show, and the
   * loudest hull was no easier to find for it. Gating the glow darkens the
   * neighbourhood by itself: a fleet running silent is nearly dark, so the one
   * hull that opened its drives is the only thing burning.
   *
   * The core is not gated. It is the reading, and a reading may not fade.
   */
  GLOW_FLOOR_SHARE: 0.15,
  /**
   * The crackle — docs/style-neon-noir.md, "Motion and FX timing".
   *
   * Radial noise on the sweep, re-seeded on the 200 ms Echo grid like every
   * other HUD animation. Its amplitude rides SIG, which is what earns it a
   * place at all: a silent hull's sliver sits nearly still and a pinged hull
   * is the most electric thing on the chart, so the effect reports loudness
   * rather than decorating it. Deliberately sub-pixel at rest — the sweep's
   * *end* is the reading, and noise on it is noise on the number.
   */
  CRACKLE_STEP_RAD: 0.13,
  CRACKLE_PX: 0.55,
  /** What is left of the amplitude at SIG 0, as a share of the above. */
  CRACKLE_FLOOR_SHARE: 0.15,
} as const;

/**
 * The selection ring's lane, per kind of figure — named because the collar has
 * to clear it (docs/ui-ux.md §3.5) and a lane spelled out in two places is a
 * collision waiting for the next figure that is bigger than both.
 */
export const SELECTION_GAP_M = { HULL: 8, STRUCTURE: 14 } as const;

/**
 * Where a figure's loudness collar sits: outside everything else about it.
 *
 * Outside rather than between, and that is the load-bearing half. A collar
 * that crossed the selection ring as the figure grew would be exactly
 * coincident with it at the size where it crossed — a rule that guarantees the
 * collision it was written to remove.
 *
 * Pure and exported for the reason `contactVoice.ts` exports `panFor`: this is
 * the whole of the rule, it is the rule that was wrong, and a separation is
 * assertable over every figure the game draws without booting a renderer to
 * ask about the two the fixture happens to carry.
 */
export function collarRadius(figureRadius: number, selectionGapM: number): number {
  const clear = Math.max(LOUDNESS_COLLAR.CLEAR_FLOOR_M, figureRadius * LOUDNESS_COLLAR.CLEAR_SHARE);
  return figureRadius + selectionGapM + clear;
}

/**
 * One own emitter's audible reach, as the ground sees it.
 *
 * The centre is the hull's *drawn* position and the radius its `maxAudibleRangeM`
 * at the local propagation factor, so a disc is exactly the water that hull can
 * be heard in — the same figure §3.5's ring has always been.
 */
export interface ReachDisc {
  x: number;
  y: number;
  radiusM: number;
}

/**
 * Two rings whose edges coincide, in metres, are not taken to cover each other.
 *
 * Without it a pair of identical discs each erase the other and the fleet's
 * envelope disappears at the one arrangement it most needs to be right about.
 * A strict `<` against the radius less this makes the test antisymmetric for
 * free, so no tie-break by id is needed.
 */
const REACH_MERGE_EPSILON_M = 2;

/**
 * Is this point already inside some *other* hull's reach?
 *
 * The whole of §3.5's envelope rule, and pure so it can be held exactly. Drawn
 * per vertex it turns N overlapping circles into the boundary of their union:
 * an arc survives only where it bounds water no other own hull can already
 * hear into, so **a ring is drawn exactly where it adds exposure** and a hull
 * whose reach sits wholly inside another's draws nothing at all.
 *
 * That is not a rare case, which is why this exists. Reach is kilometres — a
 * hull at SIG 62 carries 4.4 km through open water — and a fleet's spacing is
 * hundreds of metres, so hulls near each other have nested reach almost
 * always. On the renderer's own fixture two of three rings are fully inside
 * the third. Drawn in full that is twenty circles for a twenty-hull squad, of
 * which one or two bound anything; drawn as an envelope it is one shape, and
 * the shape is the answer to the question the mark asks.
 */
export function insideAnotherReach(
  x: number,
  y: number,
  discs: readonly ReachDisc[],
  self: number
): boolean {
  for (let i = 0; i < discs.length; i++) {
    if (i === self) continue;
    const disc = discs[i]!;
    const limit = disc.radiusM - REACH_MERGE_EPSILON_M;
    if (limit <= 0) continue;
    const dx = x - disc.x;
    const dy = y - disc.y;
    if (dx * dx + dy * dy < limit * limit) return true;
  }
  return false;
}

/**
 * Does the fleet hear the whole of the map?
 *
 * The chart cuts its rings at the rim (rimClip.ts, #1556), so a fleet whose
 * reach holds every metre of the map has no arc left on it and would draw
 * what a silent fleet draws — the one under-drawing docs/systems-echo.md §9
 * forbids. The rim is then where the heard water ends, and `drawRings`
 * strokes it in the reach's ink (docs/map-visuals.md §5).
 *
 * Answered from the envelope itself: walk the same polygon `traceCircle`
 * draws, a side kept when neither end is inside another reach. If no kept
 * side reaches the map, no boundary of the union lies on it, so the map is
 * wholly heard or wholly unheard, and its middle says which.
 */
export function hearsWholeMap(discs: readonly ReachDisc[], bounds: PlanRect): boolean {
  const span: [number, number] = [0, 0];
  for (let i = 0; i < discs.length; i++) {
    const { x, y, radiusM } = discs[i]!;
    let ax = x + radiusM;
    let ay = y;
    let aKept = !insideAnotherReach(ax, ay, discs, i);
    for (let k = 1; k <= CIRCLE_SEGMENTS; k++) {
      const angle = (k / CIRCLE_SEGMENTS) * Math.PI * 2;
      const bx = x + Math.cos(angle) * radiusM;
      const by = y + Math.sin(angle) * radiusM;
      const bKept = !insideAnotherReach(bx, by, discs, i);
      if (aKept && bKept && clipSegment(bounds, ax, ay, bx, by, span)) return false;
      ax = bx;
      ay = by;
      aKept = bKept;
    }
  }
  const mx = bounds.x + bounds.widthM / 2;
  const my = bounds.y + bounds.heightM / 2;
  return discs.some((d) => (mx - d.x) ** 2 + (my - d.y) ** 2 < d.radiusM ** 2);
}

/**
 * Alpha of a detection ring the player did not ask for by selecting its hull
 * (docs/ui-ux.md §3.5).
 *
 * Under the selected ring's, so selection still reads as selection: the gate
 * puts the ring on screen and selection is still what makes it the subject.
 * It is rung 6's floor where §3.5's mid-SIG colour is dark, and came up from
 * 0.18 to 0.27 on #866 to clear rung 5's (ladder.ts).
 */
const LOUD_RING_ALPHA = INSTRUMENT_OUTLINE_ALPHA.unselectedRing;

/**
 * The one curve both of the collar's effects ride — docs/ui-ux.md §3.5.
 *
 * `floor` at SIG 0 rising to 1 at SIG 100, so an effect built on it is a
 * second reading of loudness rather than a decoration laid over the first.
 * Shared rather than written twice because the glow and the crackle make the
 * same claim, and two copies of a curve are two chances for them to stop
 * agreeing about what "loud" looks like.
 */
export function sigShare(sig: number, floor: number): number {
  const fraction = Math.min(1, Math.max(0, sig / 100));
  return floor + (1 - floor) * fraction;
}

/** How much halo an emitter of `sig` gets, as a share of the full weight. */
export function glowShare(sig: number): number {
  return sigShare(sig, LOUDNESS_COLLAR.GLOW_FLOOR_SHARE);
}

/**
 * How wide the sweep's crackle runs at a given SIG, in screen pixels.
 *
 * Pure and exported for `collarRadius`'s reason: this is the whole of what
 * earns the effect a place in docs/style-neon-noir.md — that it reports
 * loudness rather than decorating it — and a rule that matters that much
 * should be assertable exactly. It cannot be read back off the drawn path,
 * because what a *sample* of the noise happens to catch is not its amplitude:
 * a short sweep carries eight samples of a signal several cycles long, so the
 * measured maximum is luck. The rendering wants that aliasing — it is what
 * makes the sweep look struck rather than waved — and a test must not depend
 * on it.
 */
export function crackleAmplitude(sig: number): number {
  return LOUDNESS_COLLAR.CRACKLE_PX * sigShare(sig, LOUDNESS_COLLAR.CRACKLE_FLOOR_SHARE);
}

/**
 * One loudness collar, in local hull-space — docs/ui-ux.md §3.5.
 *
 * Shared between hulls and structures because it is the same mark answering
 * the same question about the same scale, and two copies of it would be two
 * chances for the HUD to say loudness two ways.
 *
 * `inverseScale` puts the strokes in screen pixels while the radius stays in
 * the metres the caller drew its figure at: a line on an instrument takes
 * §11's UI scale, and what it captions does not. `cx` and `cy` are the
 * figure's drawn centre in the same local space, which for a structure is
 * not the symbol's origin (`drawStructures`).
 */
function drawLoudnessCollar(
  g: Graphics,
  radius: number,
  sig: number,
  inverseScale: number,
  nowMs: number,
  still: boolean,
  cx = 0,
  cy = 0
): void {
  const px = inverseScale;
  // The dial first, so the sweep is read as a proportion rather than as a
  // stray arc — and so an emitter at SIG 0 still shows where its gauge is.
  g.circle(cx, cy, radius).stroke({
    width: LOUDNESS_COLLAR.TRACK_PX * px,
    color: UI.text,
    alpha: LOUDNESS_COLLAR.TRACK_ALPHA,
  });
  // Against `100` rather than a constant for the same reason `drawSigMeter`
  // is: 100 is the definition of §3's scale — `SIG 042 / 100` — rather than a
  // number anything is free to move.
  const fraction = Math.min(1, Math.max(0, sig / 100));
  const sweep = fraction * Math.PI * 2;
  if (sweep <= 0) return;

  const ink = sigColor(sig);
  const start = -Math.PI / 2;
  // Quantised to the 200 ms Echo grid, and frozen outright under reduced
  // motion. Frozen rather than removed: §11 asks for a static equivalent that
  // carries the same information, and all of the information is in the
  // *amplitude* rather than in the movement — a still crackle is as wide as a
  // moving one, so the loud hull still reads as the ragged one.
  const seed = still ? 0 : Math.floor(nowMs / (1000 / SIM.ECHO_HZ));
  const amplitude = crackleAmplitude(sig);
  const steps = Math.max(8, Math.ceil(sweep / LOUDNESS_COLLAR.CRACKLE_STEP_RAD));
  const glow = glowShare(sig);

  // Traced three times rather than traced once and stroked three times: a Pixi
  // path is consumed by the stroke that closes it, so each layer needs its own.
  const trace = (): void => {
    for (let i = 0; i <= steps; i++) {
      const angle = start + (i / steps) * sweep;
      // Both ends are pinned to the true radius. The first is 12 o'clock and
      // the last is the reading itself, and neither may wander: a gauge whose
      // needle jitters is a gauge that cannot be read to the stop.
      const pinned = i === 0 || i === steps ? 0 : 1;
      const noise =
        Math.sin(angle * 23.7 + seed * 1.9) * Math.sin(angle * 11.3 - seed * 0.7) * pinned;
      const r = radius + noise * amplitude * px;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
  };

  // Both halo layers narrow *and* dim with the gate, rather than only dimming:
  // a wide halo held at low alpha still occupies its width, and width is what
  // makes two neighbouring emitters bleed into one another.
  trace();
  g.stroke({
    width: LOUDNESS_COLLAR.HALO_OUTER_PX * px * glow,
    color: ink,
    alpha: LOUDNESS_COLLAR.HALO_OUTER_ALPHA * glow,
  });
  trace();
  g.stroke({
    width: LOUDNESS_COLLAR.HALO_INNER_PX * px * glow,
    color: ink,
    alpha: LOUDNESS_COLLAR.HALO_INNER_ALPHA * glow,
  });
  trace();
  g.stroke({
    width: LOUDNESS_COLLAR.CORE_PX * px,
    color: ink,
    alpha: INSTRUMENT_OUTLINE_ALPHA.collarCore,
  });
}

/**
 * Rule 5 — one diagonal texture across the HUD's plates, never per-panel, at
 * no more than 4%. Spacing and angle are chosen to read as a scanline at
 * 1080p rather than as moiré. It covers the strip and the console and stops
 * at the playfield (#1559): over the lit ground it read as a second diagonal
 * pattern against the dunes and the survey ink, the same slope as the hazard
 * hatch #1554 took out.
 */
const GRAIN = { SPACING_PX: 5 } as const;

/**
 * TUNABLE — an inert hazard site's fill. A soft fill under the site's rim,
 * between the kelp field's idle 0.02 and gripping 0.05: it is permanent chart
 * data like the kelp, and threat ink is the louder colour, so it needs no
 * more than the kelp does to read as ground.
 */
const INERT_SITE_FILL_ALPHA = 0.04;

/** Past this much pointer travel, a left drag is a marquee rather than a click. */
const DRAG_SLOP_PX = 6;
/** Two clicks inside this window on the same spot select all of that class. */
const DOUBLE_CLICK_MS = 320;
/** Recalling the same control group twice this fast centres the camera on it. */
const DOUBLE_TAP_MS = 400;

/**
 * Scope return sizes by tier, in scope pixels.
 *
 * Inverted on purpose: a Tier-1 return is the *largest* mark on the scope and
 * the softest, because its size is the uncertainty rather than the contact. A
 * Tier-4 track is a tight point, because that is what the player earned.
 */
const SCOPE_RETURN_RADIUS_PX: Record<1 | 2 | 3 | 4, number> = { 1: 7, 2: 4.5, 3: 2.5, 4: 2 };

/** One sweep revolution. Deliberately not a multiple of the 5 Hz Echo tick. */
const SCOPE_SWEEP_MS = 4000;

/**
 * The free-water study's vertical instruments (verticalCommand.ts, #1753).
 * The section scope shows each hull against the command plane at any camera
 * angle; the world draws no foot ring on the plane (#1993) and no line to it
 * (#1772). The edge chevron is screen-sized, as symbols are (gate 8).
 */
/** The section's range ticks, metres apart along the heading. */
const SECTION_TICK_M = 500;
/** A Tier 2 contact's tick down the section's water column. */
const SECTION_TICK_ALPHA = 0.35;
/** An edge mark stands this far inside the world view's frame. */
const EDGE_MARK_INSET_PX = 16;
const EDGE_MARK_PX = 7;

/**
 * The depth readout's capsule as the frames draw it (docs/ui-ux.md §2, #2182):
 * the lead hull's bead, a ring round a dot centred `x` in from the capsule's
 * left, over `BEAD_WELL`, then the depth at `textPx` from `textX`. The owner
 * took it wholly as drawn on 21 December 2026. The plate VI card draws the
 * same, though it never shows a selection.
 */
const READOUT_BEAD = {
  x: 21,
  ring: 5.5,
  stroke: 1.6,
  dot: 2.2,
  textX: 36,
  textPx: 20,
} as const;

/** The soft dark shadow a word wears on the open water, where no pane is under it (§12.5). */
const WATER_SHADOW = {
  color: 0x000000,
  alpha: 0.9,
  blur: 2,
  distance: 1,
  angle: Math.PI / 2,
} as const;

/**
 * The Directorate's legend as the frames draw it (docs/ui-ux.md §12.5, "The
 * Directorate's legend", #2182), in HUD units. `line` is its line out of the
 * ladder at 400 m, ending `line.short` of the orders panel's edge. `key` is the
 * same line again beside the readout, `key.gap` clear of its capsule. The words
 * start `wordGap` past that, their two lines' middles `rise` either side of the
 * readout's.
 */
const SHALLOWS_LEGEND = {
  line: { short: 4, alpha: 0.55 },
  key: { gap: 10, w: 18, alpha: 0.7 },
  wordGap: 6,
  rise: 8,
  px: 12,
} as const;
/**
 * Below this, the duct is drawn as its centre line alone.
 *
 * The duct is a fixed fraction of the strip, so its height falls out of the
 * window: about 49 units on a 1080p screen and 5 in the least tube the ribbon
 * draws at all (`LADDER.least`). Five units of hatch under a one-unit line is
 * not a band a player can see — it is a thicker line that lies about having
 * width.
 */
const RIBBON_DUCT_MIN_PX = 6;

/**
 * The depth a depth charge is set to in each band (docs/ui-ux.md §9 states the
 * 1,000 m and 2,400 m): the band's working depth, kept clear of its boundaries
 * so the set depth is never ambiguously in two bands at once. CHARGE is its one
 * reader since a click took depth orders over from the band steps (#1132), and
 * prints it under its label.
 */
const BAND_STATION_DEPTH_M: Record<DepthBand, number> = {
  [DepthBand.Shelf]: 200,
  [DepthBand.MidWater]: 1000,
  [DepthBand.Abyssal]: 2400,
};

/**
 * The band CHARGE sets a depth charge into from each band — docs/ui-ux.md §9's
 * "the band below", one of docs/systems-combat.md §8's "band above or below".
 * `Match.orderDepthCharge` accepts any band but its dropper's own that its
 * rating carries; the button offers the one below. The Abyssal has none.
 */
const BAND_BELOW: Partial<Record<DepthBand, DepthBand>> = {
  [DepthBand.Shelf]: DepthBand.MidWater,
  [DepthBand.MidWater]: DepthBand.Abyssal,
};

const BAND_LABEL: Record<DepthBand, string> = {
  [DepthBand.Shelf]: 'SHELF',
  [DepthBand.MidWater]: 'MID',
  [DepthBand.Abyssal]: 'ABYSS',
};

/** The ladder's names (§12.5, "The depth ladder"); the bands' are the client's one set. */
const LADDER_NAME: Record<LadderName, string> = {
  lid: 'LID',
  shelf: BAND_LABEL[DepthBand.Shelf],
  mid: BAND_LABEL[DepthBand.MidWater],
  abyss: BAND_LABEL[DepthBand.Abyssal],
  duct: 'DUCT',
};

/**
 * The command panel's pages. 'squad' appears only while units are selected,
 * and 'units' is not one page but one per yard — `activePage` says which
 * (docs/ui-ux.md §9, "The production card is a page per yard").
 */
type CommandTab = 'build' | 'units' | 'squad';

/**
 * The tabs' two fixed labels. A production page's label is its own yard's
 * name, read from the structure rather than repeated here, so a navy that
 * gained a third line would gain its tab without an edit in this file.
 */
const TAB_LABEL: Record<Exclude<CommandTab, 'units'>, string> = {
  build: 'BUILD',
  squad: 'SQUAD',
};

/**
 * The charts holding a Pixi application now, from `init` to `dropApp`. The last one
 * out empties what they share.
 */
const liveRenderers = new Set<EchoRenderer>();

export class EchoRenderer {
  /**
   * The Pixi application. Injectable, with exactly one non-default caller:
   * the headless smoke test (#443) hands in a stand-in whose stage, ticker and
   * canvas are real and whose GPU is not. That is how a renderer ending in a
   * GL context gets verified on a runner that has none — the scene graph, the
   * HUD build and the frame path all run for real, and only the rasteriser is
   * absent. Production calls the constructor with one argument.
   */
  private readonly app: Application;
  /**
   * The conn camera — the three.js world under this canvas. Every world
   * coordinate this renderer draws or interprets goes through it; there is
   * one projection and it lives there (PerspectiveView.ts).
   */
  private conn: PerspectiveView | null = null;
  /**
   * World-anchored marks, drawn per frame in screen space through the conn
   * camera, under the HUD. The world itself is the GL canvas below.
   */
  private readonly overlay = new Container();
  /** Ground the current selection cannot enter. Dynamic: it depends on who is selected. */
  private readonly groundLayer = new Graphics();
  private readonly nodeLayer = new Graphics();
  private readonly ringLayer = new Graphics();
  private readonly contactLayer = new Graphics();
  /** Pooled per-entity symbol marks — see SymbolPool. */
  private readonly structureSymbols = new SymbolPool();
  private readonly contactSymbols = new SymbolPool();
  private readonly unitSymbols = new SymbolPool();
  /** The player's own ordnance: a mark per shot, over the conn view's mesh. */
  private readonly ordnanceSymbols = new SymbolPool();
  private readonly hud = new Container();
  private readonly hudGraphics = new Graphics();
  /** Rule 5's single diagonal texture over the whole HUD — see `buildGrain`. */
  private readonly grainGraphics = new Graphics();
  /** What the grain was last built for: viewport and palette, its two inputs. */
  private grainKey = '';
  private readonly barGraphics = new Graphics();
  /**
   * The glass under this canvas (§12.5), and what hides a chart mark under a
   * pane: the panes are DOM below this canvas, so a mark would otherwise lie
   * on the glass, crisp over the water the lens has moved. An opaque console
   * hid it the same way.
   */
  private glass: GlassLayer | null = null;
  private readonly glassMask = new Graphics();
  private glassMaskKey = '';
  /** The size of the tabs' words and what each tab takes of the card's head (`fitTabs`). */
  private readonly tabFit = { key: '', px: 0, widths: new Map<string, number>() };
  /** Pooled Text objects for bar labels — button count varies per context. */
  private readonly barTexts: Text[] = [];
  /** The cells' second lines, pooled like `barTexts`. */
  private readonly barPriceTexts: Text[] = [];
  /** The keys' caps, pooled like `barTexts`. */
  private readonly barCapTexts: Text[] = [];
  /** One pooled header label per console block — see `blockTitle`. */
  private readonly blockTitles: Text[] = [];
  /** Two pooled labels per production row: what it is making, and how long. */
  private readonly productionTexts: Text[] = [];
  /** Pooled labels for the fleet block's chips and its census line. */
  private readonly fleetTexts: Text[] = [];
  /**
   * The fleet card's controls (docs/ui-ux.md §12.5): hit-tested with the
   * command card's, so a press and a hover take one route. Rebuilt only when
   * what they act on changes (`fleetSignature`).
   */
  private fleetButtons: BarButton[] = [];
  private fleetSignature = '';
  /** The production card's rows as controls, as `fleetButtons` are the fleet's. */
  private yardButtons: BarButton[] = [];
  private yardSignature = '';
  /** The queue's capsules by their words, measured in the face they were last set in. */
  private readonly capsuleWidths = {
    faces: '',
    style: null as TextStyle | null,
    at: new Map<string, number>(),
  };
  /** The yard the card's last row took last, when it stands for several. */
  private lastYardTaken = -1;
  /** The waiting hull the idle row took last, so the next press takes the next. */
  private lastIdleTaken = -1;
  /**
   * The transient half of the SIG meter (§3).
   *
   * `sigHold` follows peak SIG up instantly and decays back down, so the bar
   * can draw the baseline solid and the burst it just came off as a lighter
   * overlay. It is a *drawing* of a number the server already sent rather than
   * a second source of truth: at rest it converges on peak SIG and says
   * nothing the solid bar does not.
   */
  private sigHold = 0;
  private sigHoldAt = 0;
  /** Which band the meter was in last frame, for §3's one flash on entry. */
  private sigBandWasRed = false;
  private sigFlashAt = 0;
  /**
   * True while a drag is orbiting rather than panning: a middle drag's is
   * decided at press, because a modifier picked up mid-drag would swap the
   * gesture under the player's hand. A field, and not `attachInput`'s own as
   * the pan and the chord are, since the hint line says how to stop it (#2477).
   */
  private orbiting = false;
  /** Last frame's button layout, hit-tested by pressBarButton. */
  private barButtons: BarButton[] = [];
  /** Home's key beside the scope (`drawHomeKey`), hit-tested with them. */
  private scopeButtons: BarButton[] = [];
  private activeTab: CommandTab = 'build';
  /**
   * Which yard's page the production side of the card is showing. Flat, a
   * navy's roster does not fit the card's twelve cells — the Consortium
   * offers nineteen — and seven entries yielded, every Slipway hull among
   * them (#776, #820). A page per yard is what makes each one fit.
   */
  private activePage: StructureKind = YARDS[0] ?? StructureKind.Foundry;

  /** Sonar scope. Terrain cached; overlay redrawn per frame. */
  private readonly minimapTerrainG = new Graphics();
  private readonly minimapOverlayG = new Graphics();
  /** Home's needle: a layer of its own, since all the overlay's ink stays inside the scope (#1086). */
  private readonly homeKeyG = new Graphics();
  private minimapCachedSize = 0;
  /**
   * The study's section scope beside it (#1753): the slice's ground and
   * scale, cached on the focus, heading and size as the scope caches its
   * terrain; the marks over it, redrawn per frame; and its labels.
   */
  private readonly sectionTerrainG = new Graphics();
  private sectionProfileKey = '';
  private readonly sectionG = new Graphics();
  private readonly sectionTexts: Text[] = [];
  /** The heading the section last drew, held through a vertical gaze. */
  private sectionHeadingRad = 0;
  /** Edge marks for earned contacts off the frame, and their labels. */
  private readonly edgeMarkG = new Graphics();
  private readonly edgeTexts: Text[] = [];

  /** Selected-entity panel (wide screens). */
  private readonly ribbonGraphics = new Graphics();
  /** `LID`, `SHELF`, `MID`, `ABYSS` and `DUCT` on the water beside the tube. */
  private ladderNames!: Record<LadderName, Text>;
  /** The depth ordered, beside its ring: `→ 1,200 m`. */
  private orderedDepth!: Text;
  private ribbonReadout!: Text;
  /** The depth readout's capsule this frame, in HUD px; null while it is not drawn. */
  private readoutCapsule: { x: number; y: number; w: number; h: number } | null = null;
  /**
   * The hint's capsule this frame, in HUD px: only while the hint carries a
   * refusal or an armed key's prompt (docs/ui-ux.md §2, #2182).
   */
  private hintCapsule: { x: number; y: number; w: number; h: number } | null = null;
  /** Whether the bare hint wrapped onto rows above its own this frame (docs/ui-ux.md §2, #2219). */
  private hintWrapped = false;
  /** The scope's two range-ring numbers, 900 m then 2,400 m (#1096). */
  private scopeRingLabels: Text[] = [];

  private readonly infoGraphics = new Graphics();
  // The selection card is the glass frames' (docs/ui-ux.md §12.5, "The
  // selection card"): these, drawn by `drawSelectionCard`.
  private cardGroup!: Text;
  private cardName!: Text;
  private cardPr!: Text;
  private cardTorp!: Text;
  /** HULL, SIG and DEPTH, then SPEED, ORDERED and QUEUE: the frames' six cells. */
  private readonly cardLabels: Text[] = [];
  private readonly cardValues: Text[] = [];
  /** `· DUCT` or `· UNDER` after DEPTH's value, in the tells ink. */
  private cardDepthTag!: Text;
  /** `silent` after SPEED's penalty, in the body face as the frames set it. */
  private cardSpeedWord!: Text;
  private cardStateWords!: Text;
  private cardStateGloss!: Text;
  /** Every text above, to hide the card in one pass. */
  private readonly cardTexts: Text[] = [];
  /** The name as set at its room, kept until either changes (`drawSelectionCard`). */
  private cardNameFit = { name: '', room: 0, epoch: -1, text: '', size: 20 };
  /** The data face's advance at a value's size, kept per face (`cardAdvance`). */
  private cardAdvanceFor = { face: '', epoch: -1, w: 0 };

  /** §3's value alone, `042`: the strip's largest figure (§12.5, #2182). */
  private sigLabel!: Text;
  /** `SIG` before the value, in the title face. */
  private sigWord!: Text;
  /** `/ 100` after it, in the label ink. */
  private sigOf!: Text;
  /** `0`, `30`, `65` and `100` under the tube, in `SIG_NUMERALS`' order. */
  private sigNumerals: Text[] = [];
  /** The Consortium's legend under the second line (§12.5, "Two legends"). */
  private klaxonLegend!: Text;
  /** The Directorate's two lines beside the depth readout, speed over hull. */
  private shallowsLegend: Text[] = [];
  /** Each cell's word over its value: `NODULES` over `600`. */
  private cellWords!: Record<
    'nodules' | 'crystal' | 'biomass' | 'berths' | 'draw' | 'contacts',
    Text
  >;
  /**
   * What each cell's control speaks: its word and its value, `NODULES 600`, as
   * the strip drew them. Composed where the value is set, so the name is read
   * off the same strings the player sees.
   */
  private readonly spoken = {
    sig: '',
    nodules: '',
    crystal: '',
    biomass: '',
    berths: '',
    draw: '',
    contacts: '',
  };
  /** §3's second line: `n UNITS · m LOUD`, the count that predicts trouble. */
  private loudLabel!: Text;
  /**
   * §4's band, in words.
   *
   * The visual equivalent of the self-noise bed: the bed says "you are hard
   * to hear past" and the meter alone does not, because the meter is a number
   * about the *world's* view of you while the bed is about your own hearing.
   * docs/audio-direction.md §11 makes an audible fact with no visible one a
   * bug, and "the world just got quieter" is very much an audible fact.
   */
  private bandLabel!: Text;
  /** "TRACKED" — the continuous half of the exposure report. */
  private exposureLabel!: Text;
  /** Thermal Draw, as capacity over demand. */
  private drawLabel!: Text;
  /** Biomass stockpile, shown only once a player has any. */
  private biomassLabel!: Text;
  private berthsLabel!: Text;
  /** The map's name, so a player can tell which ground they are on. */
  private mapLabel!: Text;
  /**
   * The match clock (#208) — the log's T+ axis, live. Fed by the server tick
   * through the same formatter the log's rows use, so the clock and the log
   * cannot disagree about what time it is.
   */
  private clockLabel!: Text;
  /** The newest snapshot's tick, which is the only time this HUD believes in. */
  private lastTick = 0;
  private readonly readClock = (): number => this.lastTick;
  /**
   * Whether the map has told us its name yet. Kept apart from the label's own
   * `visible`, which `drawHud` reclaims each frame as the first thing to drop
   * when the top strip runs out of room.
   */
  private mapNamed = false;
  private resourceLabel!: Text;
  private crystalLabel!: Text;
  private statusLabel!: Text;
  private selectionLabel!: Text;
  private bannerLabel!: Text;

  private readonly callbacks: RendererCallbacks;

  private terrain: TerrainPayload | null = null;
  /**
   * The deepest floor among the map's crystal cells, metres — the datum the
   * chapter-house chord is measured from (docs/audio-direction.md §9).
   *
   * Cached because it is a sweep of the whole grid and the grid almost never
   * changes; `null` means "not yet computed", and both `setTerrain` and
   * `applyGround` clear it rather than recomputing, so a ground delta costs one
   * sweep on the next Echo tick instead of one on the frame it arrived.
   */
  private crystalFloorDatum: number | null = null;
  /**
   * The map this match is on.
   *
   * Kept for its name in the HUD and its hazard sites, which docs/maps.md
   * requires be *telegraphed*: "players must see danger before entering."
   * They carry no behaviour yet — the hazard framework is separate work — so
   * they are drawn as ground, not as threats.
   */
  private map: MapPayload | null = null;
  private units: OwnUnit[] = [];
  /**
   * Own hulls aboard a carrier (docs/systems-echo.md §3). Kept apart from
   * `units`: they are not in the water, so nothing draws them and no order
   * reaches them — the carrier's inspector says what it holds, and that is the
   * whole of their presence on the scope. The selection and a control group
   * keep them, so they are in hand again when they land (#1337).
   */
  private cargo: OwnUnit[] = [];
  private ordnance: OwnOrdnance[] = [];
  private structures: OwnStructure[] = [];
  private nodes: readonly ResourceNodeInfo[] = [];
  private readonly tracked = new Map<number, TrackedContact>();
  /** This frame's live Tier-4 tracks, for the conn view's models (#1531, #1539). */
  private readonly modelTracks: Track[] = [];
  /** Orders given and not yet echoed back, by unit (docs/ui-ux.md §12). */
  private readonly pendingOrders = new Map<number, PendingOrder[]>();
  /** Attack-move is armed: the next click on the water is where to go (§9). */
  private pendingAttackMove = false;
  /** Screen-edge scrolling (§9), a setting; the arrows pan regardless. */
  private edgeScroll = true;
  private readonly pointerClient = { x: 0, y: 0 };
  private pointerOverWater = false;
  private readonly arrowsDown = new Set<string>();
  /** The button of the page a pointer pressed last, which does not keep the keys (#2633). */
  private pressed: Element | null = null;
  private readonly flightKeys = new Set<FlightAction>();
  private navigating = false;
  private flightSpeed: number = FLIGHT_CAMERA.SPEED_M_S;
  private cancelGesture = (): void => {};
  private flightPublishedAt = -Infinity;
  private destination: MovePreview | null = null;
  /** The previous frame's clock, for the pan's dt. */
  private lastFrameMs = 0;
  private readonly orderMarkers: OrderMarker[] = [];
  /** Snapshots received this match; what a pending order's age is measured in. */
  private snapshotSeq = 0;
  /** `performance.now()` at the top of the frame, one clock for every pass in it. */
  private frameNowMs = 0;
  /** Scratch for `drawnPosition`, consumed before the next call. */
  private readonly drawnScratch = { x: 0, y: 0, depth: 0 };
  /** Scratch for `inWater`, the same way. */
  private readonly inWaterScratch = { x: 0, y: 0 };
  /** Scratch for a structure's drawn centre (`drawStructures`), consumed at once. */
  private readonly centreScratch: ProjectedPoint = {
    x: 0,
    y: 0,
    pxPerM: 1,
    visible: false,
    worldY: 0,
  };
  /** Scratch for one sample of `penTo`'s occlusion walk, consumed at once. */
  private readonly walkScratch: ProjectedPoint = {
    x: 0,
    y: 0,
    pxPerM: 1,
    visible: false,
    worldY: 0,
  };
  private readonly projectRing: ProjectedPoint[] = Array.from({ length: PROJECT_RING }, () => ({
    x: 0,
    y: 0,
    pxPerM: 1,
    visible: false,
    worldY: 0,
  }));
  private projectNext = 0;
  /** Scratch for `clipSegment`'s two parameters, consumed at once. */
  private readonly clipSpan: [number, number] = [0, 0];
  /** Scratch for `penTo`'s stretch on the glass: `clipSpan` is in use around it. */
  private readonly walkSpan: [number, number] = [0, 0];
  /**
   * The pen a ground-lying run is traced with (`penTo`): whether a line is
   * open, whether the last point projected (so the next segment is tested
   * from it), and where that point was, in world metres and on screen.
   */
  private readonly pen = {
    open: false,
    held: false,
    any: false,
    x: 0,
    y: 0,
    /** The world height the held point was projected at. */
    wy: 0,
    sx: 0,
    sy: 0,
  };
  /** The conn view's occluder revision as of this frame (`beginInk`). */
  private inkRevision = 0;
  /**
   * The command bar's model and layout, rebuilt only when something it
   * reads has changed (#432): it used to be rebuilt, closures and all,
   * every frame. `barSignature` is the concatenation of those inputs.
   */
  private barSignature = '';
  /** What each key word was last fitted to, so an idle frame measures nothing. */
  private readonly wordFits = new Map<Text, { fit: string; px: number }>();
  /** Bumped when a dress's faces arrive, so a word fitted on the fallback is fitted again. */
  private faceEpoch = 0;
  /** `chargeContact`'s last answer and what it was asked at (#1994). */
  private readonly chargeAim = {
    x: Number.NaN,
    y: Number.NaN,
    snapshot: -1,
    view: -1,
    over: false,
    menu: false,
    contact: null as Contact | null,
  };
  private barLayout: BarButton[] = [];
  /** Bumped by `onSelectionChanged`, so the bar and the selection cache notice. */
  private selectionSeq = 0;
  /**
   * The per-layer repaint gate (#432). A static layer — ground, nodes, the
   * ring/route layer, own hulls and structures — is repainted only when a
   * signature of what it reads changes: the snapshot, the selection, the
   * camera, the world (map, ground, nodes, palette, scale, identity), the
   * orders, or an animation it carries. Contacts, the HUD, the ribbon, the
   * scope and the panels keep the frame cadence, because freshness fades and
   * the sweep move by rule (docs/ui-ux.md §4, §11).
   */
  private readonly layerStamps = new Map<string, string>();
  /** Bumped by every setter that changes what the static layers read. */
  private worldRev = 0;
  /** Bumped when a local order or marker is added or dropped. */
  private ordersSeq = 0;
  private selectedUnitsCache: { seq: string; units: OwnUnit[] } = { seq: '', units: [] };
  private selected = new Set<number>();
  /**
   * Loudest SIG across the player's own units, server-sent (docs/ui-ux.md §3).
   *
   * There used to be a second private beside this one, `fleetSig`, recomputed
   * over `this.units` because the server folded structures into `peakSig` and
   * the bar and the band label eight pixels apart therefore measured different
   * sets of hulls. #623 took the structures out at the source, so there is one
   * number again and this is it.
   */
  private peakSig = 0;
  /**
   * The mission order's narrower reading, when one is in force — the orders
   * panel's header (docs/ui-ux.md §10.5). The meter does not read it; it only
   * says, beside it, that its own count is every hull (§3, #1586).
   */
  private boundSig: BoundSig | null = null;
  private fleetSilent = false;
  /**
   * The last tick on which a hull's SIG may still be that of a tone it has stopped holding.
   * It is on the snapshot the hold ends on, and on the next as well where it was finished,
   * and the bed would take it for full plant (docs/audio-direction.md §4).
   */
  private readonly toneSigUntil = new Map<number, number>();
  /** What the rest of the map currently holds on the player, server-sent. */
  private exposure: ExposureReport = { tier: ResolutionTier.Silent, trackedCount: 0 };
  /**
   * The passive half of the exposure record — §10's "post-match analysis of
   * *when did they hear me* is a real activity this game should support".
   *
   * Two fields rather than one because the row is written on a tier that has
   * *settled*, not on one that has merely arrived: `loggedTier` is the last
   * tier the log actually claimed, `settling` the candidate and the tick it
   * was first seen. §10 already asks for exactly this discipline on the other
   * side of the glass — "an entry is written when a contact is first heard and
   * again whenever its tier changes — not every 5 Hz tick, which would bury
   * the events that matter" — and a hull parked on a detection threshold
   * flickers at precisely that rate.
   */
  private loggedTier: ResolutionTier = ResolutionTier.Silent;
  private settling: { tier: ResolutionTier; tick: number } | null = null;
  /**
   * Acoustic residue this player can read (docs/systems-echo.md §7).
   *
   * Server-resolved: a client only ever holds marks its own units could
   * actually hear, so drawing all of them is correct by construction.
   */
  private marks: EchoMarkInfo[] = [];
  /**
   * Live hazards, public to every player.
   *
   * docs/maps.md makes hazard telegraphing a core principle — "players must
   * see danger before entering" — so this is the one channel in the game that
   * is deliberately not resolved per player. A telegraph only one side can
   * read is not a telegraph.
   */
  private hazards: HazardState[] = [];
  /**
   * Lampfry shoals, once per Echo tick. Public to every player by design —
   * the glow is light, not sound (docs/bestiary.md §4), and the scatter is
   * the one tell a silent hull cannot suppress.
   */
  private shoals: ShoalTell[] = [];
  /** Tetherjelly clusters — living terrain, public chart data (§4). */
  private jellies: JellyCluster[] = [];
  /**
   * Thermal Draw. A rate, so it is drawn as one — see `drawHud`.
   */
  private drawReport: DrawReport = { capacity: 0, demand: 0, satisfaction: 1 };
  private biomass = 0;
  /** Hulls afloat and queued against the base's grant (docs/economy.md §10). */
  private berths: BerthReport = { used: 0, granted: 0 };

  /** The fleet-wide refits this navy owns (docs/systems-progression.md §2). */
  private refits: readonly RefitKind[] = [];
  /** Drift Health per region — docs/bestiary.md §6. Public, like terrain. */
  private driftHealth: number[] = [];
  private nodules = 0;
  private crystal = 0;
  /** Hulls over `SIG_BANDS.LOUD`, as `wordSig` counted them this frame. */
  private loudCount = 0;
  /** Where `drawSigMeter` stood the tube this frame, for `recordStrip`. */
  private readonly sigTube = { x: 0, y: 0, w: 0 };
  /**
   * The strip's readouts, flat and reused (#724).
   *
   * Four numbers per readout — x, y, width and height — beside its key and its
   * text in a parallel string array. Flat and reused rather than an array of
   * objects because these are filled on the draw path: a frame on which the
   * strip has not changed must allocate nothing, or the explanation surface
   * would be paid for at 60 Hz by every player who never hovers anything.
   *
   * Two of them, because a control is refused by where the *drawn* numbers are
   * and not by where the accepted controls are. `drawn*` is every readout the
   * strip laid out this frame, in HUD units; `strip*` is the subset that earned
   * a control, in CSS pixels. See `acceptStrip`.
   *
   * Four numbers and **three** strings rather than four and two, because the
   * third is a **watch**: a figure the explanation quotes that its own
   * readout's drawn text does not carry, so `stripMoved` would otherwise call
   * the frame unchanged and leave a stale line on screen.
   *
   * One readout has one. The SIG instrument is drawn as two lines and its box
   * is named by the first, so `4 units · 2 loud` becoming `5 units · 2 loud`
   * moves nothing the scratch was watching — and that was live: a quiet hull
   * launched under a louder one republished nothing and the line went on
   * quoting the old count, indefinitely.
   *
   * The draw rate looks like a second case and is not, which is worth writing
   * down because the first attempt at this added a watch for it. Its line
   * quotes a percentage the rounded label does not print — but `capacity` and
   * `demand` are sums of integer constants (`structures.ts`, `THERMAL_DRAW`),
   * so `toFixed(0)` prints them exactly and `satisfaction` is a pure function
   * of the two. `DRAW c/d` is a complete key for that line, branch included.
   *
   * A stored string rather than a composed key, because composing one would
   * allocate on the draw path every frame — the cost this scratch exists to
   * avoid. The one exception is a strip that has given up §3's second line
   * (docs/ui-ux.md §12.5), whose explanation quotes both of that line's halves.
   */
  private readonly drawnNums: number[] = [];
  private readonly drawnStrs: string[] = [];
  private drawnN = 0;
  /**
   * The draw meter's bar, in HUD units: its right edge and its bottom, written
   * by `drawSegments` (#757), and nothing where the strip has given the bar up.
   *
   * `recordStrip` reads the `Text` objects the strip just laid out, which is
   * what keeps it from holding a second copy of the layout — and it is also
   * why, on its own, it can only ever record a *number*. The segments are
   * `Graphics`, they are the last thing on the first row, and they run past
   * the `DRAW` label they belong to. Nothing recorded them, so `acceptStrip`
   * could refuse nothing for them: at 200% UI scale on the 1,440 px canvas the
   * browser drive opens they printed through the contact count, which kept a
   * control over glyphs reading `███ontacts` —
   * the surface wrong about a number rather than silent about it, which is the
   * one thing ui-ux.md §13 promises it will not be.
   */
  private drawMeterRight = 0;
  private drawMeterBottom = 0;
  /** `TRACKED`'s lit well, kept for `recordStrip` as the draw meter's is. */
  private trackedWellX = 0;
  private trackedWellW = 0;
  /** `measureSlots`' face, and the widths it measured in it. */
  private slotFace = '';
  private censusSlotW = 0;
  private bandSlotW = 0;
  /** `SIG_COUNT_WIDEST`'s two. */
  private readonly countWidestW: [number, number] = [0, 0];
  /**
   * The strip's words in the body face, re-faced by name in `wearDress`:
   * plate VI's body and data faces are one string, so a label's face alone
   * cannot say which of the two it was built in.
   */
  private readonly bodyFaced: Text[] = [];
  /** The glow each lit text wears now, as its colour; -1 for none. */
  private readonly textGlow = new Map<Text, number>();
  private readonly stripNums: number[] = [];
  private readonly stripStrs: string[] = [];
  private stripN = 0;
  private readonly lastStripNums: number[] = [];
  private readonly lastStripStrs: string[] = [];
  /** -1 until the first record, so the first strip always publishes. */
  private lastStripN = -1;
  private status = 'connecting';
  private slot = 0;
  private faction: Faction = Faction.Bathyarch;
  /**
   * The navy's dress — docs/ui-ux.md §12.5 — from the seat on, and until then
   * the plate VI card. `wearDress` puts it on at the next frame.
   */
  private navyKit: DressKit = kitFor('plate');
  /** The dress this frame draws in: the seat's navy's, or the plate VI card with no seat. */
  private kit: DressKit = kitFor('plate');
  /** The dress the HUD's labels were last inked and set in; see `wearDress`. */
  private wornDress: HudDress = HUD_DRESS.plate;
  /** Whether the shell has been told of the first frame in glass (`onDressed`). */
  private toldDressed = false;
  private gameOver: GameOverPayload | null = null;

  /**
   * Abilities this mission has taken off the hull, each with the reason to
   * say so — docs/ui-ux.md §7: a disabled action greys out *with a reason
   * attached*, never silently. Standing state rather than a reply to a
   * refused order, so the reason exists before the player reaches for the key.
   *
   * Empty in a skirmish, which is every match that is not a mission.
   */
  private missionLocks: AbilityLock[] = [];
  /** The mission's own rules for what is built in it, where it has any (`MissionView.works`). */
  private missionWorks: WorksRule | undefined;
  /**
   * A mission room whose first view has not landed yet. Its locks are unknown
   * rather than empty, and until they arrive the HUD must not draw the
   * skirmish's economy over water that may have none: a resumed Sorrowgate
   * read `NODULES 0 BERTHS 0/0 DRAW 0/0` and three build tabs for two seconds
   * (#1693). Set once by the shell, cleared by the first `setMissionLocks`.
   */
  private missionViewPending = false;
  /**
   * The player's own hulls this mission is holding still, each with the reason
   * — `missionLocks`' arrangement for an *order* rather than for a button.
   *
   * The same list the server refuses on, so the shell never paints a route for
   * a hull the server will not move (#478). Empty in a skirmish, and in every
   * mission that holds nothing.
   */
  private missionHolds: readonly MovementHold[] = [];
  private missionStruck: readonly number[] = [];
  /**
   * The places the mission is sending the player now, drawn on the chart
   * (docs/ui-ux.md §10.5, #1611): each marker with a `name` that an open row
   * names. Empty in a skirmish, and in every mission that names no marker.
   */
  private missionMarks: readonly MissionMarker[] = [];
  /**
   * The tenders the escort rule listens for, and how far (`EscortEars`,
   * docs/mission-sorrowgate.md §8, #1594). Null in every mission without one.
   */
  private missionEars: EscortEars | null = null;
  private atSorrowgate = false;
  private atBaffle = false;
  /** Item Nine's choice is open, and a ping makes it (docs/mission-item-nine.md §3, #2585). */
  private pingUnseals = false;
  /** The mission of the one casting, and what became of it (casting.ts). */
  private atUnderworks = false;
  private castingFate: CastingFate = 'carried';
  private liftRows: MissionView['objectives'] = [];
  /** The mission's other loads on the player's hulls, off the same view (`loads.ts`, #2587). */
  private missionLoads: readonly LoadView[] = [];
  private watches: readonly WatchView[] = [];
  /** The tenders among them the hold keeps for want of an escort: the ring that asks, the mark on the hull. */
  private missionEarsAsking: ReadonlySet<number> = new Set();
  /** What `missionMarks` and `missionEars` were built from, so an unchanged view repaints nothing. */
  private missionMarksKey = '';
  /** One pooled name per drawn marker, in the overlay under the HUD. */
  private readonly markNames = new Container();
  /**
   * Every drawn marker's ring as `traceCircle` drew it this pass, four numbers
   * a point: screen x and y, 1 when the point joins the one before it, and its
   * place along the ring in vertices. `markTraceEnds` is where each ring's
   * points end. The names are placed against these (#1662), so a name is
   * tested against the line actually on the screen and costs no projection.
   */
  private readonly markTrace: number[] = [];
  private readonly markTraceEnds: number[] = [];
  /**
   * The screen boxes a name keeps off (#1662), four numbers each: the ink
   * about every own hull and structure, written by `drawStructures` and
   * `drawUnits`, and about every contact drawn at a depth whose mark has
   * arrived, written by `drawContacts`. Both run before `drawMissionMarks`.
   */
  private readonly figureFootprints: number[] = [];
  private readonly contactFootprints: number[] = [];
  /**
   * The tracks drawn as models whose marks have arrived (`drawContacts`): a
   * name keeps off their models as well as their marks, since a structure's
   * model stands far above its mark (#1662).
   */
  private readonly arrivedTracks = new Set<number>();
  /** The boxes of the names placed so far this pass. */
  private readonly placedNames: number[] = [];
  /** Where each shown marker's name stood last pass, by marker id. */
  private readonly markHolds = new Map<string, MarkHold>();
  /** Scratch for `markAlongRing`'s points, six numbers each (written there). */
  private readonly markPoints: number[] = [];
  /** `markPoints` indices in the order they are tried. */
  private readonly markOrder: number[] = [];
  /** A box for `clipSegment`'s rect test, reused; its fields are screen px whatever their names. */
  private readonly markRect: PlanRect = { x: 0, y: 0, widthM: 0, heightM: 0 };
  /** The water a name may stand on, in screen px, set per name (`placeMarkName`). */
  private readonly markWater: PlanRect = { x: 0, y: 0, widthM: 0, heightM: 0 };
  private readonly markSpan: [number, number] = [0, 0];
  /** The best box found so far for the name being placed: its fault, top-left and hold. */
  private readonly markBest = { fault: Infinity, x: 0, y: 0, mode: MARK_FAR, at: 0 };
  /**
   * The floating panels over the water (GameCanvas, `watchPanels`), in canvas
   * px: a name does not stand under one. `panelKey` rides the force key.
   */
  private panelRects: readonly PanelRect[] = [];
  /** The panels on the hint line's row, which the hint yields to: the study's legend. */
  private hintRowPanels: readonly PanelRect[] = [];
  private panelKey = '';
  /** Boxes the last name pass tried, for the counted-work assertion. */
  markBoxesTried = 0;
  /**
   * The last refused press, and when: a locked key pressed anyway, or a
   * priced button the player could not cover. The orders panel carries the
   * standing lock list and the top strip the balances; this is what the hint
   * bar says at the moment of the press, so a key that does nothing still
   * answers for itself (docs/ui-ux.md §7).
   */
  private refusal: { reason: string; atMs: number } | null = null;

  /**
   * The Precedence Law timing in effect. The visual-first preset (§11) swaps
   * the whole table rather than branching at each fade site, which is the
   * shape precedence.ts promises — one toggle, no other behavioural change.
   */
  private precedence: PrecedenceTiming = PRECEDENCE_MS;

  /**
   * True while the ping-cost preview is being shown.
   *
   * Ping preview moved from Shift to Alt.
   *
   * docs/ui-ux.md §9 specifies order queueing on Shift, which is the RTS
   * convention and the far more frequent action; the doc listed both on Shift,
   * which is a conflict in the doc rather than a choice. Alt was free.
   */
  private previewPing = false;
  /**
   * The live binding table — §11's full rebinding, as the renderer sees it.
   *
   * Defaults rather than undefined so a renderer constructed without the shell
   * ever calling `setBindings` still plays: the headless harness drives this
   * class directly, and a keyboard that does nothing would look like a
   * renderer bug rather than a missing call.
   */
  private bindings: Bindings = { ...DEFAULT_BINDINGS };

  /**
   * True while the esc menu is up (docs/ui-ux.md §9.5), or the notice of a
   * display that cannot draw the match (§14). Pointer input dies on the menu's
   * own glass, but the keyboard listens on `window`, so it is guarded here — a
   * slider adjusted mid-match must not also ping.
   */
  private menuOpen = false;

  /**
   * HUD magnification — docs/ui-ux.md §11's 75-200%, "independent of world
   * zoom".
   *
   * Applied as a scale on the `hud` container, which is what makes it
   * independent: the world layer keeps its own camera transform, so magnifying
   * the interface never magnifies the map or changes what is on screen. The
   * cost is that every HUD layout number is now in *virtual* pixels — see
   * `hudWidth`.
   */
  private uiScale = 1;
  /**
   * Reduced motion (§11). Replaces three animations with static equivalents
   * that carry the same information; it never simply removes one.
   */
  private reducedMotion = false;

  /** Drag-select rectangle in screen space, null when not dragging. */
  private marquee: { x0: number; y0: number; x1: number; y1: number } | null = null;
  /** Control groups 1-9, holding own entity ids. */
  private readonly controlGroups = new Map<number, number[]>();
  private lastGroupRecall = { group: -1, at: 0 };
  private lastClick = { at: 0, x: 0, y: 0 };
  /** Non-null while the next left-click places this structure. */
  private pendingBuild: StructureKind | null = null;
  /** What `placeUnderPointer` last found, and where. */
  private placeAim: { key: string; refusal: SiteRefusal | null } = { key: '', refusal: null };
  /** The camera opens on the player's own base exactly once a match. */
  private cameraCentered = false;
  /** Contact handle to the moment it reached Tier 4, for the lock brackets. */
  private readonly lockFlash = new Map<number, number>();
  /** The flash and spray on a live track whose hp fell (trackHit.ts, #1517). */
  private readonly trackHits = new TrackHits();
  /** Where the last track hit landed, world metres, so a drive can frame it. */
  private lastTrackHitAt: TrackHitAt | null = null;
  /**
   * The player's own ping in flight: where it went out from and when.
   *
   * Kept so the returns can be ordered by range *from the pinging hull*, which
   * is the range that produced them — not from the camera, which happens to be
   * wherever the player was looking.
   */
  private ownPing: { x: number; y: number; atMs: number } | null = null;
  /**
   * Each own hull's ordered ping of the last three seconds, where it went out from and
   * when, for its wavefront (pingWave.ts, #2237). One to a hull, as the server keeps
   * one transmission to a hull and a second press restarts it. Apart from `ownPing`,
   * which is spent on the snapshot that schedules the echoes.
   */
  private readonly pingWaves = new Map<number, { x: number; y: number; atMs: number }>();
  /** Own hulls that have been under way since they were last heard to go quiet (docs/audio-direction.md §4). */
  private readonly swellOwed = new Set<number>();
  /** Where the player's own depots stand or lately stood, and the tick each was last seen working. */
  private readonly ownDepots = new Map<number, { x: number; y: number; tick: number }>();
  /** Live exposure strikes: bearing and the moment they landed. */
  private readonly exposureFlashes: { bearing: number; atMs: number }[] = [];
  /** Own units that broke silence, and when, for the visible transient. */
  private readonly brokeSilence = new Map<number, number>();
  /**
   * Own entities last hit by violence: the tick it happened on, the wall
   * clock for the animation, and where the hull was standing.
   *
   * Three fields because three different questions are asked of one event.
   * The engagement window is measured in *ticks*, which is the clock the
   * mixer is also handed — the two must agree about what one engagement is,
   * and no local clock is shared between them (docs/ui-ux.md §5). The pulse
   * is animated off `atMs`. And the position is resolved once, here, rather
   * than looked up at draw time: the blow that kills a hull is the one worth
   * drawing most, and by the next frame that hull is gone from the roster.
   */
  private readonly underFire = new Map<
    number,
    { tick: number; atMs: number; x: number; y: number }
  >();
  /**
   * Serial for own-force log rows. Contact rows key on `tick:id:tier`, which
   * is unique by construction; event rows have no tier to lean on, and two
   * pingers can light the same hull on one tick — so these rows carry a
   * serial instead of hoping.
   */
  private ownRowSeq = 0;

  /**
   * Mark ids the contact log has already written a row for, this match.
   *
   * See `newlyAudibleMarks`: a mark that goes quiet and comes back keeps its
   * id, so without this the log would report the player's own movement back
   * to them as if it were news.
   */
  private loggedMarks = new Set<number>();
  /**
   * The force as it stood at the previous snapshot.
   *
   * Self-events describe the interval that *ended* with the snapshot carrying
   * them, so the roster that can name their subject is the one from before
   * it — a hull destroyed by the blow being reported is already absent from
   * the roster that reports it.
   */
  private previousUnits: OwnUnit[] = [];
  private previousStructures: OwnStructure[] = [];
  /** Where each hull or building went down, for the scope (§5). */
  private readonly losses: { x: number; y: number; atMs: number }[] = [];
  /** Which vents and storms the player's own hulls are in, and which vents went off. */
  private readonly ventWatch = new VentWatch();
  /** Own mines and charges as the mix hears them go off (ownBlast.ts, #2512). */
  private readonly goneOff = new GoneOff();
  /** The rows whose bells rang last, for the mix to place a toll that is still going (#2464). */
  private rungRows: BellsRung['rows'] | null = null;
  /** Which side of the thermocline each own hull is on, for the one in hand to be heard crossing. */
  private readonly layerWatch = new LayerWatch();

  private destroyed = false;
  private detachInput: (() => void) | null = null;

  constructor(
    callbacks: RendererCallbacks,
    app: Application = new Application(),
    private readonly controlsStudy = FREE_WATER_CONTROLS,
    /** The free-water fixture itself, whose orbit opens low behind the fleet (§9). */
    private readonly studySlice = FREE_WATER_SLICE
  ) {
    this.callbacks = callbacks;
    this.app = app;
  }

  /**
   * Ear-first (the law's default) or visual-first (docs/ui-ux.md §11: marks
   * arrive at ≤ 30 ms). Applies from the next mark drawn; marks already
   * fading keep the clock they started on.
   */
  setPrecedenceMode(mode: PrecedenceMode): void {
    this.precedence = precedenceTiming(mode);
  }

  /**
   * Swap the colour-vision palette (§11).
   *
   * The ink is module state rather than renderer state (see palette.ts for
   * why), so this call is the whole of it: the next frame reads the new
   * tables, and the baked hull and structure sprites re-bake because their
   * cache keys carry the palette's name.
   */
  setPalette(name: PaletteName): void {
    this.worldRev++;
    setActivePalette(name);
  }

  /**
   * Magnify the interface, 0.75-2.0 (§11).
   *
   * Clamped rather than trusted: this arrives from `localStorage`, and a HUD
   * scaled to zero is a HUD the player cannot use to fix the setting.
   */
  setUiScale(scale: number): void {
    this.worldRev++;
    const clamped = Number.isFinite(scale) ? Math.min(2, Math.max(0.75, scale)) : 1;
    this.uiScale = clamped;
    this.hud.scale.set(clamped);
  }

  /** Reduced motion (§11) — static equivalents, never removals. */
  setEdgeScroll(on: boolean): void {
    this.edgeScroll = on;
  }

  setReducedMotion(reduced: boolean): void {
    this.worldRev++;
    this.reducedMotion = reduced;
  }

  /**
   * The HUD's own viewport, in the units its layout is written in.
   *
   * The `hud` container is scaled, so its children live in a coordinate space
   * `uiScale` times smaller than the canvas. Every HUD layout number goes
   * through here — a panel anchored to `app.screen.width` at 150% would sit a
   * third of the way off the right edge.
   */
  private hudWidth(): number {
    return this.app.screen.width / this.uiScale;
  }

  private hudHeight(): number {
    return this.app.screen.height / this.uiScale;
  }

  /**
   * `glassHost` is the layer between the world's canvas and this one, where
   * the panes are laid (§12.5). Without it the HUD draws its content with no
   * glass under it, which only a test harness does.
   */
  async init(host: HTMLElement, glassHost?: HTMLElement): Promise<void> {
    await this.app.init({
      // Transparent: the conn view's canvas below this one is the world, and
      // this canvas is the glass the marks are drawn on.
      backgroundAlpha: 0,
      resizeTo: host,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
    });

    liveRenderers.add(this);

    // init() is async, so the host may already have been torn down by a
    // StrictMode double-mount by the time we get here.
    if (this.destroyed) {
      this.dropApp();
      return;
    }

    host.appendChild(this.app.canvas);

    // Contacts render above own structures: a tracked intruder inside your
    // base perimeter is the most urgent pixel on the screen, and must never
    // hide behind your own Bastion's marks. (The Bastion itself is the GL
    // canvas below everything here.)
    //
    // Each layer's rung on the loudness ladder (docs/map-visuals.md §5), which
    // ranks loudness, not draw order; each draw site names its own:
    // - ground: rung 6, blocked ground.
    // - nodes: rung 5, the resource fields.
    // - rings: rung 6, detection rings, the ping preview and order routes.
    // - mark names: rung 6, the names of a mission's markers on its rings.
    // - structure, unit and ordnance symbols: rung 6, the ink about own
    //   entities the conn view draws at rung 7 (a site's scaffold aside).
    // - contact layer: rung 5's hazards, fauna fields and acoustic residue.
    // - contact symbols: rung 7, contacts at every tier, a classified
    //   animal's stipple among them.
    // `hud` is screen space rather than the map, and outside the ladder.
    this.overlay.addChild(
      this.groundLayer,
      this.nodeLayer,
      this.ringLayer,
      this.structureSymbols.layer,
      this.contactLayer,
      this.contactSymbols.layer,
      this.unitSymbols.layer,
      this.ordnanceSymbols.layer,
      // Last, so a place's name is never painted under the hulls its ring is
      // drawn round — the arch's ring takes in all four escorts (#1611).
      this.markNames
    );
    this.hud.addChild(
      this.hudGraphics,
      // Screen space, since they stand on the frame's edge, and under every
      // panel: a mark keeps off the top strip, the console, MENU and the depth
      // ribbon, and a DOM panel standing on the frame's edge may cover one.
      this.edgeMarkG,
      this.ribbonGraphics,
      this.minimapTerrainG,
      this.minimapOverlayG,
      this.homeKeyG,
      this.sectionTerrainG,
      this.sectionG,
      this.infoGraphics,
      this.barGraphics,
      // Last, so the one texture lies over every panel rather than under them.
      this.grainGraphics
    );
    this.app.stage.addChild(this.overlay, this.hud);
    if (glassHost !== undefined) {
      this.glass = new GlassLayer(glassHost);
      this.hud.addChild(this.glassMask);
    }

    // The display face is vendored and declared in index.css, but a `?map=`
    // boot reaches this canvas without any DOM text having demanded it, and a
    // Pixi label rasterized against the fallback keeps the fallback until its
    // text next changes. Ask for it before building the labels; on failure the
    // condensed fallback stack simply stands.
    await loadDressFaces(HUD_DRESS.plate);
    if (this.destroyed) {
      this.dropApp();
      return;
    }

    this.buildHudText();
    this.attachInput();

    // The concept-art plating is not decoded here any more (#442): the conn
    // view is the sprites' only consumer, and it starts its own navy's decode
    // the moment the seat is assigned (PerspectiveView.setIdentity). Until
    // that lands, or if it never does, hulls draw as their vector shapes.

    // Timed, and the cost handed to the conn view (#286): the composited
    // frame's two halves run on separate loops, so the interval between shipped
    // frames prices both and can attribute neither. This is the overlay's
    // half — every ring vertex, symbol and route re-projected through the
    // shared camera — which is the half gate 6's remedies would act on.
    this.app.ticker.add(() => {
      const startedAt = performance.now();
      this.draw();
      this.conn?.recordOverlayCost(performance.now() - startedAt);
    });
  }

  private buildHudText(): void {
    const mono = { fontFamily: DRESS.fontData, fill: CHROME.text };
    // The display voice, for the title-weight words built here: the strip's
    // `SIG` and the map's name, and the verdict banner. The blocks' titles take
    // the same face in `blockTitle`. Readouts stay in the data voice and words
    // in the body face — docs/style-neon-noir.md "Typography".
    const display = {
      fontFamily: DRESS.fontDisplay,
      fontWeight: DRESS.displayWeight,
      fill: CHROME.text,
    };

    // The strip, left to right: §3's instrument, the stockpiles, the alert,
    // the map and the clock, the count. Each readout is a cell, its word in
    // the body face over its value in the data face (docs/ui-ux.md §12.5,
    // "What stands on the glass", #2182).
    const word = {
      fontFamily: DRESS.fontBody,
      fontSize: 12,
      letterSpacing: 1,
      fill: CHROME.textDim,
    };
    const value = { ...mono, fontSize: 18 };
    const cellWord = (text: string): Text => new Text({ text, style: { ...word } });
    this.cellWords = {
      nodules: cellWord('NODULES'),
      crystal: cellWord('CRYSTAL'),
      biomass: cellWord('BIOMASS'),
      berths: cellWord('BERTHS'),
      draw: cellWord('DRAW'),
      contacts: cellWord('CONTACTS'),
    };

    this.resourceLabel = new Text({ text: '', style: { ...value } });

    this.crystalLabel = new Text({ text: '', style: { ...value } });
    this.crystalLabel.visible = false;

    this.sigWord = new Text({ text: 'SIG', style: { ...display, fontSize: 15 } });
    this.sigLabel = new Text({ text: '---', style: { ...mono, fontSize: 30 } });
    this.sigOf = new Text({
      text: '/ 100',
      style: { ...mono, fontSize: 14, fill: CHROME.textDim },
    });
    this.sigNumerals = SIG_NUMERALS.map(
      (n) => new Text({ text: String(n), style: { ...mono, fontSize: 12, fill: CHROME.textDim } })
    );
    const klaxon = FACTION_COMBAT.KLAXON;
    this.klaxonLegend = new Text({
      text:
        `KLAXON \u00b7 over ${klaxon.SIG_THRESHOLD}: ` +
        `+${Math.round((klaxon.DAMAGE_MULTIPLIER - 1) * 100)}% damage`,
      style: { ...word, letterSpacing: 0.5 },
    });
    this.klaxonLegend.visible = false;
    // Its Directorate twin (docs/ui-ux.md §12.5, "Two legends"), from the same
    // constants the server's speed and bleed read. On the open water rather
    // than a pane, so it wears the shadow the frames give a word there.
    const cost = Math.round((1 - DIRECTORATE_SHALLOW.SPEED_MULTIPLIER) * 100);
    this.shallowsLegend = [
      `above ${DEPTH_BANDS[DepthBand.Shelf].max} m: \u2212${cost}% speed`,
      `hull bleeds to ${Math.round(DIRECTORATE_SHALLOW.HULL_FLOOR * 100)}%`,
    ].map((text) => {
      const line = new Text({
        text,
        style: {
          ...word,
          fontSize: SHALLOWS_LEGEND.px,
          letterSpacing: 0,
          dropShadow: { ...WATER_SHADOW },
          padding: 2,
        },
      });
      line.visible = false;
      return line;
    });

    this.loudLabel = new Text({ text: '', style: { ...word, letterSpacing: 0.7 } });

    this.bandLabel = new Text({ text: '', style: { ...word, letterSpacing: 0.7 } });

    this.exposureLabel = new Text({
      text: '',
      // 600, as the frames draw it, and a weight the body face is loaded in.
      style: { fontFamily: DRESS.fontBody, fontSize: 15, fontWeight: '600', fill: UI.threat },
    });
    this.exposureLabel.visible = false;
    this.bodyFaced.push(
      ...Object.values(this.cellWords),
      this.klaxonLegend,
      ...this.shallowsLegend,
      this.loudLabel,
      this.bandLabel,
      this.exposureLabel
    );

    this.mapLabel = new Text({
      text: '',
      style: { ...display, fontSize: 13, letterSpacing: 1, fill: CHROME.textDim },
    });
    this.mapLabel.visible = false;

    // Yields to the live numbers, after the words and what repeats a number:
    // the seventh of the nine things the strip gives up (`STRIP_GIVES`).
    this.clockLabel = new Text({ text: 'T+00:00', style: { ...value } });

    this.drawLabel = new Text({ text: '', style: { ...value } });

    this.biomassLabel = new Text({ text: '', style: { ...value } });
    this.biomassLabel.visible = false;
    this.berthsLabel = new Text({ text: '', style: { ...value } });

    this.statusLabel = new Text({ text: '', style: { ...value } });

    // Hint line sits just above the command panel.
    this.selectionLabel = new Text({
      text: '',
      style: { ...mono, fontSize: 12, fill: CHROME.textDim },
    });

    this.bannerLabel = new Text({
      text: '',
      style: { ...display, fontWeight: '700', fontSize: 32, letterSpacing: 2 },
    });
    this.bannerLabel.anchor.set(0.5);

    // The selection card's: the words in the body face and the values in the data
    // face, as the strip's cells (docs/ui-ux.md §12.5, "The selection card").
    const chipWord = {
      fontFamily: DRESS.fontBody,
      fontSize: 12,
      fontWeight: '600' as const,
      letterSpacing: 0.6,
    };
    this.cardGroup = new Text({ text: '', style: { ...word } });
    this.cardName = new Text({
      text: '',
      style: { fontFamily: DRESS.fontBody, fontSize: 20, fontWeight: '600', fill: CHROME.text },
    });
    this.cardPr = new Text({ text: '', style: { ...chipWord, fill: CHROME.chip } });
    this.cardTorp = new Text({ text: '', style: { ...chipWord, fill: CHROME.chip } });
    for (const label of ['HULL', 'SIG', 'DEPTH', 'SPEED', 'ORDERED', 'QUEUE']) {
      this.cardLabels.push(new Text({ text: label, style: { ...word } }));
      this.cardValues.push(new Text({ text: '', style: { ...mono, fontSize: 14 } }));
    }
    this.cardDepthTag = new Text({
      text: '',
      style: { ...mono, fontSize: 14, fill: CHROME.tells },
    });
    this.cardSpeedWord = new Text({
      text: 'silent',
      style: { fontFamily: DRESS.fontBody, fontSize: 12, fill: CHROME.text },
    });
    this.cardStateWords = new Text({
      text: '',
      style: { fontFamily: DRESS.fontBody, fontSize: 12, fill: CHROME.tells },
    });
    this.cardStateGloss = new Text({
      text: '',
      style: { fontFamily: DRESS.fontBody, fontSize: 12, fill: CHROME.textDim },
    });
    this.cardTexts.push(
      this.cardGroup,
      this.cardName,
      this.cardPr,
      this.cardTorp,
      ...this.cardLabels,
      ...this.cardValues,
      this.cardDepthTag,
      this.cardSpeedWord,
      this.cardStateWords,
      this.cardStateGloss
    );
    for (const text of this.cardTexts) text.visible = false;
    this.bodyFaced.push(
      this.cardGroup,
      this.cardName,
      this.cardPr,
      this.cardTorp,
      ...this.cardLabels,
      this.cardSpeedWord,
      this.cardStateWords,
      this.cardStateGloss
    );

    // The ladder's names, on the open water beside its pane, plus a readout
    // under it for the selection's actual depth: the bands are for reasoning,
    // the number is for confirming (docs/ui-ux.md §12.5, "The depth ladder").
    const onWater = { fontSize: LADDER.name.px, dropShadow: { ...WATER_SHADOW }, padding: 2 };
    const ladderName = (name: LadderName): Text => {
      const label = new Text({
        text: LADDER_NAME[name],
        style: {
          ...word,
          ...onWater,
          fontWeight: '600',
          letterSpacing: LADDER.name.spacing,
          // Cyan for the duct, like every passive readout, since the layer is
          // a rule about hearing and no band (docs/style-neon-noir.md). The
          // Lid's threat ink is the palette's, set where it is drawn.
          fill: name === 'duct' ? CHROME.tells : CHROME.textDim,
        },
      });
      label.visible = false;
      return label;
    };
    this.ladderNames = {
      lid: ladderName('lid'),
      shelf: ladderName('shelf'),
      mid: ladderName('mid'),
      abyss: ladderName('abyss'),
      duct: ladderName('duct'),
    };
    this.bodyFaced.push(...Object.values(this.ladderNames));
    this.orderedDepth = new Text({ text: '', style: { ...mono, ...onWater, fill: UI.friendly } });
    this.orderedDepth.visible = false;
    this.ribbonReadout = new Text({
      text: '',
      style: { ...mono, fontSize: READOUT_BEAD.textPx, fill: CHROME.text },
    });

    // The scope's ring numbers, from the constants so a ring and its label
    // cannot disagree. Under the overlay, beside the terrain: a label is
    // ground for the instrument, and the overlay holds everything the player
    // earned, which no printed number may sit over (docs/ui-ux.md §5).
    this.scopeRingLabels = [ACTIVE_SONAR.REVEAL_RADIUS_M, ACTIVE_SONAR.SELF_REVEAL_RADIUS_M].map(
      (metres) => {
        const label = new Text({
          text: `${metres}m`,
          style: {
            ...mono,
            fontSize: RING_LABEL_FONT_PX,
            letterSpacing: 0.6,
            fill: CHROME.textDim,
          },
        });
        label.visible = false;
        return label;
      }
    );
    for (const label of this.scopeRingLabels) {
      this.hud.addChildAt(label, this.hud.getChildIndex(this.minimapOverlayG));
    }

    this.hud.addChild(
      this.sigWord,
      this.sigLabel,
      this.sigOf,
      ...this.sigNumerals,
      this.klaxonLegend,
      ...Object.values(this.cellWords),
      this.loudLabel,
      this.bandLabel,
      this.exposureLabel,
      this.mapLabel,
      this.clockLabel,
      this.drawLabel,
      this.biomassLabel,
      this.berthsLabel,
      this.resourceLabel,
      this.crystalLabel,
      this.statusLabel,
      this.selectionLabel,
      this.bannerLabel,
      ...this.cardTexts,
      this.ribbonReadout,
      ...this.shallowsLegend,
      ...Object.values(this.ladderNames),
      this.orderedDepth
    );
    this.wornDress = DRESS;
  }

  // --- The conn camera -------------------------------------------------------

  /**
   * Adopt the conn view whose camera this renderer draws and aims through.
   * Called once by the shell, before the first snapshot arrives; until then
   * the world-anchored overlays simply have nowhere to project and stay off.
   */
  setConn(conn: PerspectiveView): void {
    this.conn = conn;
    // A match's camera eases, coasts, glides and follows (docs/free-camera.md
    // §4, "The camera's feel"): the study's alone until #2370. The board's view
    // has no hand on it and keeps the instant one.
    conn.setCameraFeel(true);
  }

  /**
   * NAV, the one way into flight since #1775 retired FLIGHT: the keys fly,
   * fleet shortcuts wait, and the mouse keeps every click it has outside
   * (docs/free-water-slice.md §6). Leaving glides back to the orbit it left.
   */
  toggleNavigation(): void {
    if (!this.controlsStudy || this.menuOpen || this.conn === null) return;
    if (this.navigating) {
      this.leaveNavigation();
    } else {
      if (!this.conn.flying && !this.conn.enterFlight()) {
        this.refuse('NO CAMERA CLEARANCE');
        return;
      }
      this.clearCameraInput();
      this.navigating = true;
    }
    this.publishFlight();
  }

  clearCameraInput(): void {
    this.arrowsDown.clear();
    this.flightKeys.clear();
    this.previewPing = false;
    this.cancelGesture();
  }

  leaveNavigation(): void {
    this.navigating = false;
    this.clearCameraInput();
    // Flight lives inside NAV now, so leaving one leaves the other.
    this.conn?.leaveFlight();
    this.publishFlight();
  }

  homeCamera(): void {
    this.leaveNavigation();
    this.conn?.home();
    this.publishFlight();
  }

  /**
   * What a press of `Home` does, by its key or by the needle beside the scope
   * (docs/ui-ux.md §5). Only the controls study has a mode to leave first, and
   * leaving it lets go of every held key, which a match's press must not.
   */
  private pressHome(): void {
    if (this.controlsStudy) this.homeCamera();
    else this.conn?.home();
  }

  setFlightSpeed(speed: number): void {
    this.flightSpeed = speed;
  }

  stepFlight(action: FlightAction): void {
    if (!this.controlsStudy || !this.navigating || this.menuOpen) return;
    this.advanceFlight(new Set([action]), FLIGHT_CAMERA.BUTTON_STEP_S);
    this.publishFlight();
  }

  private advanceFlight(keys: ReadonlySet<FlightAction>, dt: number): void {
    const axis = (plus: FlightAction, minus: FlightAction) =>
      Number(keys.has(plus)) - Number(keys.has(minus));
    const x = axis('flyRight', 'flyLeft');
    const y = axis('flyUp', 'flyDown');
    const z = axis('flyForward', 'flyBack');
    const length = Math.hypot(x, y, z);
    if (length > 0) {
      const step = (this.flightSpeed * dt) / length;
      this.conn?.flyLocal(x * step, y * step, z * step);
    }
    const angle = ((FLIGHT_CAMERA.ROTATION_DEG_S * Math.PI) / 180) * dt;
    this.conn?.turnFlight(
      axis('lookLeft', 'lookRight') * angle,
      axis('lookUp', 'lookDown') * angle,
      axis('rollLeft', 'rollRight') * angle
    );
  }

  private publishFlight(): void {
    if (!this.controlsStudy || this.conn === null) return;
    this.callbacks.onFlight?.(this.conn.flightReading(this.navigating));
    this.publishDestination();
    this.flightPublishedAt = performance.now();
  }

  armDestination(): void {
    if (!this.controlsStudy || this.menuOpen) return;
    const units = this.selectedUnits();
    const lead = units[0];
    if (lead === undefined) {
      this.refuse('SELECT HULLS FIRST');
      return;
    }
    this.pendingBuild = null;
    this.pendingAttackMove = false;
    this.clearCameraInput();
    this.destination = {
      unitIds: units.map((unit) => unit.id),
      planeDepthM: lead.depth,
      point: { x: lead.x, y: lead.y },
      depthM: lead.depth,
      pinned: false,
      queued: false,
    };
    this.publishDestination();
  }

  cancelDestination(): void {
    this.destination = null;
    this.publishDestination();
  }

  private publishDestination(): void {
    if (!this.controlsStudy) return;
    this.callbacks.onDestination?.(
      this.destination === null
        ? null
        : readMovePreview(this.destination, this.terrain, this.units, this.refits)
    );
  }

  setDestinationPlan(axis: 'x' | 'y', value: number): void {
    if (this.destination === null || this.destination.pinned) return;
    const point = this.destination.point ?? { x: Number.NaN, y: Number.NaN };
    this.destination.point = { ...point, [axis]: value };
    this.publishDestination();
  }

  setDestinationDepth(value: number): void {
    if (this.destination === null) return;
    this.destination.depthM = value;
    this.publishDestination();
  }

  pinDestination(pinned: boolean): void {
    if (this.destination === null) return;
    if (pinned && this.destination.point === null) {
      this.refuse('NO WATER TARGET');
      return;
    }
    this.destination.pinned = pinned;
    this.publishDestination();
  }

  queueDestination(queued: boolean): void {
    if (this.destination === null) return;
    this.destination.queued = queued;
    this.publishDestination();
  }

  confirmDestination(): void {
    // Not refused in NAV: NAV takes the keys, never the mouse (#1775). Its own
    // keys never reach here, and a focused field's Enter is the field's.
    const preview = this.destination;
    if (preview === null || this.menuOpen) return;
    const reading = readMovePreview(preview, this.terrain, this.units, this.refits);
    if (reading.reason !== null || !preview.pinned || preview.point === null) {
      this.refuse(reading.reason ?? 'PIN POSITION FIRST');
      return;
    }
    const ids = this.movable(
      preview.unitIds.filter((id) => this.units.some((unit) => unit.id === id))
    );
    if (ids.length === 0) return;
    const { x, y } = preview.point;
    this.callbacks.onMoveOrder(ids, x, y, preview.queued, preview.depthM, true);
    this.noteOrder(ids, 'move', x, y, preview.queued, preview.depthM);
    this.cancelDestination();
  }

  private aimDestination(x: number, y: number): void {
    if (this.destination === null || this.destination.pinned) return;
    this.destination.point = this.conn?.pickPlane(x, y, this.destination.planeDepthM) ?? null;
    this.publishDestination();
  }

  /**
   * The ground under a pointer, or null before the conn view exists — or when
   * the pointer is past a placed mission's edge, where the exterior takes no
   * orders (docs/world-map.md §7.4 rule 3, #1461), or on no ground at all in a
   * view that looks past it: a place is ground, so the focus plane is no answer
   * for a rally or a site (docs/free-camera.md §4).
   */
  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } | null {
    if (this.conn?.refusesPick(clientX, clientY, true) === true) return null;
    return this.conn?.resolveGround(clientX, clientY) ?? null;
  }

  /**
   * The point in the water a click there would order (docs/ui-ux.md §9): the
   * first of the ground and — with the focus raised — the focus plane, at its
   * depth. Null before the conn view exists. A place-only order — a rally, a
   * structure's site — keeps `screenToWorld`. Null past a placed mission's
   * edge too, for `screenToWorld`'s reason.
   */
  private screenToWater(
    clientX: number,
    clientY: number
  ): { x: number; y: number; depthM: number } | null {
    if (this.conn?.refusesPick(clientX, clientY) === true) return null;
    return this.conn?.resolveWater(clientX, clientY) ?? null;
  }

  /** A world point as screen pixels, or null before the conn view exists. */
  private project(xM: number, yM: number, depthM: number | null): ProjectedPoint | null {
    if (this.conn === null) return null;
    // A ring of scratch points rather than an object per call (#432). The
    // contract: a projected point is valid until PROJECT_RING more have been
    // asked for. The widest caller holds four (a blocked cell's corners);
    // the ring is sixteen, and nothing here stores one across a frame.
    const out = this.projectRing[this.projectNext]!;
    this.projectNext = (this.projectNext + 1) % PROJECT_RING;
    return this.conn.projectPoint(xM, yM, depthM, out);
  }

  /**
   * Where the conn view draws a thing at a depth, in plan: beside a wall that is
   * drawn over it (besideWall.ts, #2453), its own place anywhere else and before
   * there is a conn view. Ink *about* a thing starts here. Whatever measures the
   * water, a range ring or the scope, keeps the thing's own place.
   */
  private inWater(xM: number, yM: number, depthM: number): { x: number; y: number } {
    const out = this.inWaterScratch;
    out.x = xM;
    out.y = yM;
    return this.conn?.drawnInWater(xM, yM, depthM, out) ?? out;
  }

  /**
   * A thing at a depth as screen pixels, where it is drawn (`inWater`), on
   * `project`'s terms. With no depth it is on the ground, where it is.
   */
  private projectInWater(xM: number, yM: number, depthM: number | null): ProjectedPoint | null {
    if (depthM === null) return this.project(xM, yM, null);
    const at = this.inWater(xM, yM, depthM);
    return this.project(at.x, at.y, depthM);
  }

  /** A contact at the depth it earned, where it is drawn. A structure stands on its own ground. */
  private projectContact(contact: Contact, depthM: number | null): ProjectedPoint | null {
    return contact.structure === undefined
      ? this.projectInWater(contact.x, contact.y, depthM)
      : this.project(contact.x, contact.y, depthM);
  }

  /** Where that is in plan. A contact with no depth earned is marked over its own place. */
  private contactPlace({ x, y, depth, structure }: Contact): { x: number; y: number } {
    return structure === undefined && depth !== undefined ? this.inWater(x, y, depth) : { x, y };
  }

  /**
   * How much larger than true scale the conn view is drawing own hulls and
   * structures (docs/art-direction.md "Far-zoom readability scale"). Only ink
   * *about* an own entity may read it; anything that measures water — range
   * rings, ping previews, aim reach — stays on true metres, which is why this
   * is a separate call and not folded into `project`.
   */
  private hullDrawScale(): number {
    return this.conn?.hullDrawScale() ?? 1;
  }

  /**
   * The water column a contact with no earned depth could be standing in,
   * projected top to bottom. Null when there is no conn view yet, or no
   * column worth drawing at that plan position.
   *
   * Below Tier 3 the server sends no depth, so the mark is a statement about
   * this column rather than a point at a height — see contactColumn.ts for
   * why the old 600 m reference had to go.
   *
   * True metres throughout, deliberately: the readability factor above is ink
   * *about an own hull*, and this measures water, exactly like a range ring.
   */
  private contactColumn(contact: Contact): ColumnPoint[] | null {
    const conn = this.conn;
    if (conn === null) return null;
    const depths = columnDepthsM(conn.drawnDepthAt(contact.x, contact.y));
    if (depths === null) return null;
    return depths.map((depthM) => conn.projectPoint(contact.x, contact.y, depthM));
  }

  /**
   * Trace a ground-lying circle into `g` as visible moveTo/lineTo runs; the
   * caller strokes it. Sampled rather than drawn as an ellipse because the
   * ring conforms to the terrain — a 2,400 m detection ring climbing a ridge
   * is the honest picture of a distance measured through the water.
   * Returns false when nothing was visible.
   *
   * Cut at the map's rim (`PerspectiveView.inkBounds`, #1556): the ring ends
   * on the rim and resumes where it comes back in, so a ring that crosses the
   * edge comes back as arcs the way a skipped vertex already makes it.
   */
  private traceCircle(
    g: Graphics,
    cx: number,
    cy: number,
    radiusM: number,
    depthM: number | null,
    // Drop a vertex in *world* space, before it is projected — §3.5's envelope
    // (`insideAnotherReach`). It breaks the run exactly as an off-frustum
    // vertex does, which is why a circle can already come back as several arcs
    // and nothing downstream had to learn anything new.
    skip?: (x: number, y: number) => boolean,
    // Where each point landed on the screen, appended as `markTrace` reads it:
    // the mission markers' names are placed against the line as drawn (#1662).
    trace?: number[]
  ): boolean {
    if (this.conn === null) return false;
    const bounds = this.conn.inkBounds();
    const span = this.clipSpan;
    const pen = this.pen;
    pen.open = false;
    pen.held = false;
    pen.any = false;
    // One world point onto the run: a break first when asked. `at` is its
    // place along the ring in vertices, for the trace.
    const emit = (x: number, y: number, breakBefore: boolean, at: number): void => {
      if (breakBefore) pen.open = false;
      const joined = pen.held;
      this.penTo(g, x, y, depthM);
      // `pen.held` comes back true exactly when the point was in front of the
      // eye, and `pen.sx`/`pen.sy` are then where it landed.
      if (trace !== undefined && pen.held) trace.push(pen.sx, pen.sy, joined ? 1 : 0, at);
    };
    // A world-space skip or a rim cut ends the run, and the next point starts
    // a new one rather than being tested along a segment that was never drawn.
    const lift = (): void => {
      pen.open = false;
      pen.held = false;
    };
    // The last vertex kept, when there is one: what the next is clipped from.
    let held = false;
    let px = 0;
    let py = 0;
    for (let i = 0; i <= CIRCLE_SEGMENTS; i++) {
      const angle = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
      const x = cx + Math.cos(angle) * radiusM;
      const y = cy + Math.sin(angle) * radiusM;
      if (skip?.(x, y) === true) {
        lift();
        held = false;
        continue;
      }
      if (bounds === null) {
        emit(x, y, false, i);
        continue;
      }
      if (!held) {
        // A run's first vertex: drawn if it is on the map, else the run waits
        // for the segment that brings it back in.
        if (clipSegment(bounds, x, y, x, y, span)) {
          lift();
          emit(x, y, true, i);
        } else lift();
      } else if (clipSegment(bounds, px, py, x, y, span)) {
        const dx = x - px;
        const dy = y - py;
        // Entering from off the map: the run starts on the rim.
        if (span[0] > 0) {
          lift();
          emit(px + dx * span[0], py + dy * span[0], true, i - 1 + span[0]);
        }
        emit(px + dx * span[1], py + dy * span[1], false, i - 1 + span[1]);
        // Leaving it: the run ends on the rim.
        if (span[1] < 1) lift();
      } else {
        lift();
      }
      held = true;
      px = x;
      py = y;
    }
    return pen.any;
  }

  /**
   * Carry the pen to a world point on a ground-lying run: a line from the last
   * point when the run is open, a move when it is not. A point off the frustum
   * ends the run, and so does a point a model hides (docs/map-visuals.md §5,
   * #1557): the run resumes at the first point past it. A segment whose screen
   * path crosses a model's screen box is walked at `OCCLUSION_STEP_PX`, in
   * plan, so the break lands on the silhouette rather than at the next vertex.
   *
   * The walk's samples lie on the straight world line between the two
   * vertices, their height interpolated between the vertices' rather than read
   * off the ground (#1692). That line is what a segment no model crosses is
   * stroked as, so a ring reads the same beside a hull as away from one, and
   * the test is of the line drawn. The ground was also most of the walk's
   * cost, read twice a sample: at a close dolly a model's screen box is
   * hundreds of pixels wide and a traced line crosses it in long segments.
   *
   * A sample is a test and not a point of the line (#2401). A straight world
   * line is straight on screen, so between two vertices the stroke turns
   * nowhere, and it is given only the samples where a model starts or stops
   * hiding it. Every sample in sight used to be stroked: beside a base, where the
   * models' boxes fill the screen, Pixi was building thousands of 2 px lines
   * a frame.
   *
   * Nor is a sample taken off the glass, where no break can be seen: from low
   * beside a base, nineteen in twenty of them were (#2401). A model the eye
   * stands near has no screen box but the whole plane, and a ring 2,400 m out
   * runs on for thousands of pixels past the frame.
   */
  private penTo(g: Graphics, x: number, y: number, depthM: number | null): void {
    const pen = this.pen;
    const conn = this.conn;
    const p = this.project(x, y, depthM);
    if (conn === null || p === null || !p.visible) {
      pen.open = false;
      pen.held = false;
      return;
    }
    const sx = p.x;
    const sy = p.y;
    const wy = p.worldY;
    // The last sample in sight that the line has passed and not been given.
    let owed = false;
    let owedX = 0;
    let owedY = 0;
    const span = this.walkSpan;
    if (
      pen.held &&
      conn.inkCrosses(pen.sx, pen.sy, sx, sy) &&
      conn.inkSpan(pen.x, pen.wy, pen.y, x, wy, y, span)
    ) {
      const x0 = pen.x;
      const y0 = pen.y;
      const wy0 = pen.wy;
      const steps = Math.min(
        OCCLUSION_STEPS_MAX,
        Math.ceil(Math.hypot(sx - pen.sx, sy - pen.sy) / OCCLUSION_STEP_PX)
      );
      // From the sample at or before the glass to the one at or past it, so a
      // run that starts or ends off the glass does so out of sight.
      const first = Math.max(1, Math.floor(span[0] * steps));
      const last = Math.min(steps - 1, Math.ceil(span[1] * steps));
      for (let k = first; k <= last; k++) {
        const t = k / steps;
        const qx = x0 + (x - x0) * t;
        const qy = y0 + (y - y0) * t;
        const qwy = wy0 + (wy - wy0) * t;
        const q = conn.projectHeight(qx, qwy, qy, this.walkScratch);
        if (q.visible && !conn.inkHidden(qx, qwy, qy, q.x, q.y)) {
          // A run opens at the sample, and an open one carries on past it.
          if (pen.open) {
            owed = true;
            owedX = q.x;
            owedY = q.y;
          } else this.penPoint(g, q.x, q.y, false);
          continue;
        }
        // The run ends at the last sample that was in sight.
        if (owed) this.penPoint(g, owedX, owedY, false);
        owed = false;
        pen.open = false;
      }
    }
    const hidden = conn.inkHidden(x, wy, y, sx, sy);
    if (hidden && owed) this.penPoint(g, owedX, owedY, false);
    this.penPoint(g, sx, sy, hidden);
    pen.held = true;
    pen.x = x;
    pen.y = y;
    pen.wy = wy;
    pen.sx = sx;
    pen.sy = sy;
  }

  /** One projected point onto the open run, or a break where a model hides it. */
  private penPoint(g: Graphics, sx: number, sy: number, hidden: boolean): void {
    const pen = this.pen;
    if (hidden) {
      pen.open = false;
      return;
    }
    if (pen.open) g.lineTo(sx, sy);
    else g.moveTo(sx, sy);
    pen.open = true;
    pen.any = true;
  }

  /** Fill a ground-lying circle as a projected polygon. Skipped when any
   * vertex leaves the frustum — a partial fill would invent an edge. Cut at
   * the map's rim first, as `traceCircle` is: the rim is an edge the map
   * draws, so a fill that stops on it invents nothing. */
  private fillCircle(
    g: Graphics,
    cx: number,
    cy: number,
    radiusM: number,
    depthM: number | null,
    fill: { color: number; alpha: number }
  ): void {
    let world: number[] = [];
    for (let i = 0; i < CIRCLE_SEGMENTS; i++) {
      const angle = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
      world.push(cx + Math.cos(angle) * radiusM, cy + Math.sin(angle) * radiusM);
    }
    const bounds = this.conn?.inkBounds() ?? null;
    if (bounds !== null) world = clipPolygon(bounds, world);
    if (world.length < 6) return;
    const points: number[] = [];
    for (let i = 0; i < world.length; i += 2) {
      const p = this.project(world[i]!, world[i + 1]!, depthM);
      if (p === null || !p.visible) return;
      points.push(p.x, p.y);
    }
    g.poly(points).fill(fill);
  }

  /** A straight world segment on the ground — straight on screen too, so the
   * endpoints suffice, unless a model stands across it (`penTo`). Cut at the
   * map's rim, as `traceCircle` is, and dropped when nothing is left or either
   * end leaves the frustum. */
  private traceLine(
    g: Graphics,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    depthM: number | null
  ): boolean {
    const bounds = this.conn?.inkBounds() ?? null;
    if (bounds !== null) {
      const span = this.clipSpan;
      if (!clipSegment(bounds, x0, y0, x1, y1, span)) return false;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const [t0, t1] = span;
      x1 = x0 + dx * t1;
      y1 = y0 + dy * t1;
      x0 += dx * t0;
      y0 += dy * t0;
    }
    const a = this.project(x0, y0, depthM);
    const b = this.project(x1, y1, depthM);
    if (a === null || b === null || !a.visible || !b.visible) return false;
    const pen = this.pen;
    pen.open = false;
    pen.held = false;
    pen.any = false;
    this.penTo(g, x0, y0, depthM);
    this.penTo(g, x1, y1, depthM);
    return pen.any;
  }

  /**
   * The view's footprint on the map in world metres, padded, for culling the
   * per-cell blocked-ground pass. Null before the conn view exists.
   */
  private viewBoundsM(
    padM: number
  ): { minX: number; minY: number; maxX: number; maxY: number } | null {
    const quad = this.conn?.groundQuad() ?? [];
    if (quad.length < 4) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const corner of quad) {
      minX = Math.min(minX, corner.x);
      minY = Math.min(minY, corner.y);
      maxX = Math.max(maxX, corner.x);
      maxY = Math.max(maxY, corner.y);
    }
    return { minX: minX - padM, minY: minY - padM, maxX: maxX + padM, maxY: maxY + padM };
  }

  // --- Input ---------------------------------------------------------------

  private attachInput(): void {
    const canvas = this.app.canvas;
    // One dialect: keyboard and mouse (#1132 made the client desktop-only).
    // The classic RTS bindings — LMB select, RMB order, MMB pan, wheel zoom —
    // and the camera verbs docs/free-camera.md §4 spec'd: Shift + MMB orbits,
    // Shift + wheel and the left + right drag move the focus through the
    // column, Home puts the frame back.
    let panning = false;
    /**
     * True from the moment the left and the right button are both down until
     * the last of them comes up: the pointer is the camera (§9). Either may
     * land first, at any interval — §11 forbids a timing-critical chord — and
     * once both are down neither click fires.
     */
    let chord = false;
    let lastX = 0;
    let lastY = 0;
    /**
     * A right press waiting for its release. The order is given on release so
     * that the press can still become the chord, and it goes to where the
     * press was, with the press's modifiers (docs/ui-ux.md §9).
     */
    let pendingRight: { x: number; y: number; queued: boolean; torpedo: boolean } | null = null;
    /** A left press aimed by an armed attack-move or a pending build, likewise. */
    let pendingAim: { x: number; y: number; queued: boolean } | null = null;
    /**
     * A right press that has not yet moved past the click slop (docs/free-camera.md §4, decision 3): past it the press is an
     * orbit and its click is dropped; released inside it, it was the click.
     */
    let rightPress: { x: number; y: number; atMs: number } | null = null;
    /** Where a drag's pointer has been lately, for the speed it is let go at (rule 2). */
    const dragSpeed = new DragSpeed();
    /**
     * When the pointer was there, not when this handler heard of it: a frame
     * that runs long delivers moves late and in a bunch, and timed on arrival a
     * hand still moving would read as one held still. Falls back to the clock
     * for an event that carries no time.
     */
    const eventMs = (e: Event) => (e.timeStamp > 0 ? e.timeStamp : performance.now());
    /**
     * Every place the pointer passed since the last move: the browser hands one
     * move a frame, keeping the rest as coalesced events, and a drag sampled once
     * a long frame has no two places close enough in time to measure a speed by.
     */
    const sampleDrag = (e: PointerEvent, sideways = false) => {
      const passed = e.getCoalescedEvents?.() ?? [];
      for (const at of passed.length > 0 ? passed : [e]) {
        dragSpeed.move(eventMs(at), at.clientX, sideways ? 0 : at.clientY);
      }
    };
    this.cancelGesture = () => {
      minimapDrag = false;
      minimapPress = null;
      sectionDrag = false;
      panning = false;
      this.orbiting = false;
      chord = false;
      pendingRight = null;
      pendingAim = null;
      rightPress = null;
      dragSpeed.clear();
      this.marquee = null;
    };

    const onContextMenu = (e: Event) => e.preventDefault();

    // A pointer can be gone before we capture it (lifted mid-handler, or a
    // synthetic event); losing the capture only costs drag-past-edge, never
    // the gesture itself, so it must not throw the handler dead.
    const capture = (pointerId: number) => {
      try {
        canvas.setPointerCapture(pointerId);
      } catch {
        /* no active pointer — nothing to capture */
      }
    };

    /** True while a press is scrubbing the sonar scope. */
    let minimapDrag = false;
    /**
     * Where a press on the scope landed, until the pointer leaves the click
     * slop. The press glides (docs/free-camera.md §4,
     * rule 4), and the scrub after it would cut over the glide on its first
     * pixel, so the scrub waits for `DRAG_SLOP_PX` as the marquee does.
     */
    let minimapPress: { x: number; y: number } | null = null;
    /** True while a press is scrubbing a depth off the section scope (#1753). */
    let sectionDrag = false;

    /**
     * End every in-flight gesture. Pointer capture retargets a held drag to
     * the canvas *through* the esc menu's glass, so the §9.5 guarantee that
     * pointer input dies there has to be enforced here too: a pan or scope
     * scrub held across the menu opening would otherwise keep driving the
     * camera under a menu that promised it would not.
     */
    const endGesture = (e: PointerEvent) => {
      minimapDrag = false;
      minimapPress = null;
      sectionDrag = false;
      panning = false;
      this.orbiting = false;
      chord = false;
      pendingRight = null;
      pendingAim = null;
      rightPress = null;
      dragSpeed.clear();
      this.marquee = null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };

    /** The left and the right button together, read off the event's mask. */
    const bothDown = (e: PointerEvent) => (e.buttons & 3) === 3;

    /**
     * Both buttons down: the pointer becomes the camera, and every click the
     * two presses were about to make is dropped — the marquee, the waiting
     * order, the aimed placement. Nothing they would have done has happened
     * yet, which is what giving them on release buys.
     */
    const beginChord = (e: PointerEvent) => {
      chord = true;
      panning = false;
      this.orbiting = false;
      pendingRight = null;
      pendingAim = null;
      rightPress = null;
      this.marquee = null;
      lastX = e.clientX;
      lastY = e.clientY;
      // Only the chord's sideways half may coast: the focus depth is where
      // the next order goes, so it never moves after the hand (rule 2).
      dragSpeed.begin(eventMs(e), e.clientX, 0);
      capture(e.pointerId);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (this.menuOpen) {
        endGesture(e);
        return;
      }
      // Before the browser carries a text selection on to here, which is what it makes of Shift +
      // click: every panel's text turned blue at the third hull (docs/ui-ux.md §9, #2623).
      window.getSelection()?.removeAllRanges();
      // A browser that reports a second button as its own press lands here;
      // one that follows Pointer Events' chorded buttons lands in the move
      // handler instead. Either way the chord wins over the press.
      if (bothDown(e)) {
        beginChord(e);
        return;
      }
      // The sonar scope and the command bar swallow a left press before any world
      // interpretation happens. A right press on them is only a camera drag, below.
      if (e.button === 0 && this.pressMinimap(e.clientX, e.clientY)) {
        minimapDrag = true;
        minimapPress = { x: e.clientX, y: e.clientY };
        capture(e.pointerId);
        return;
      }
      if (e.button === 0 && this.pressSection(e.clientX, e.clientY, true)) {
        sectionDrag = true;
        capture(e.pointerId);
        return;
      }
      if (e.button === 0 && this.pressBarButton(e.clientX, e.clientY)) return;

      if (e.button === 1) {
        // Shift makes the middle drag an orbit (§9). Held at press, read once:
        // §9's rule is that a mouse interaction may not quietly change meaning
        // mid-gesture, and a modifier sampled per move event would do exactly
        // that to a player who reached for Shift to queue an order.
        this.orbiting = e.shiftKey;
        panning = !this.orbiting;
        lastX = e.clientX;
        lastY = e.clientY;
        dragSpeed.begin(eventMs(e), e.clientX, e.clientY);
        capture(e.pointerId);
        return;
      }
      // A right press may yet become an orbit (docs/free-camera.md §4, decision
      // 3), whatever else it is waiting to be: an order below, or nothing while
      // a MOVE 3D preview is armed.
      if (e.button === 2) {
        rightPress = { x: e.clientX, y: e.clientY, atMs: eventMs(e) };
        capture(e.pointerId);
      }
      // NAV does not stop here: since #1775 it takes the keys, never the mouse,
      // so clicks select and order through the flight's view as they do outside.
      if (this.destination !== null) {
        if (e.button === 0) {
          pendingAim = { x: e.clientX, y: e.clientY, queued: false };
          capture(e.pointerId);
        }
        return;
      }

      if (e.button === 2) {
        // On the console the click is not the water's behind the glass, and the
        // console has no use for it: no order (docs/ui-ux.md §9, #2375). The
        // press waits all the same, since a drag from there turns the camera.
        if (this.overConsole(e.clientX, e.clientY)) return;
        // Shift queues the order behind whatever the unit is already doing,
        // and Ctrl makes it the launch. Both are read here, at the press.
        pendingRight = {
          x: e.clientX,
          y: e.clientY,
          queued: e.shiftKey,
          torpedo: e.ctrlKey || e.metaKey,
        };
        capture(e.pointerId);
        return;
      }

      // Left click with attack-move armed, or a build pending: that is the
      // point, on release like the right button and for its reason.
      if (this.pendingAttackMove || this.pendingBuild !== null) {
        pendingAim = { x: e.clientX, y: e.clientY, queued: e.shiftKey };
        capture(e.pointerId);
        return;
      }

      // Left button starts a marquee. Whether it *is* one is decided on
      // release: under the slop threshold it was a click, and clicking is
      // still how you pick a single hull out of a crowd.
      this.marquee = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY };
      capture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      // Where the pointer rests, for edge scrolling and the Alt preview.
      this.pointerClient.x = e.clientX;
      this.pointerClient.y = e.clientY;
      this.pointerOverWater = true;
      if (this.menuOpen) {
        endGesture(e);
        return;
      }
      if (!chord && !minimapDrag && bothDown(e)) beginChord(e);
      if (chord) {
        // Across pans sideways; up and down moves the focus. Both move the
        // water with the hand, as the middle drag does, so dragging up lifts
        // the water past the eye and sinks the focus (free-camera.md §4).
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (dx !== 0) this.conn?.panBy(dx, 0);
        if (dy !== 0) this.conn?.raiseFocusBy(dy * FOCUS_DRAG_M_PER_PX);
        lastX = e.clientX;
        lastY = e.clientY;
        sampleDrag(e, true);
        return;
      }
      // A right press past the click slop is an orbit (decision 3), and the
      // click it was waiting to give is dropped. From the press, so the turn
      // keeps up with the whole of the hand's travel (rule 1).
      if (
        rightPress !== null &&
        !this.orbiting &&
        (e.buttons & 2) !== 0 &&
        Math.hypot(e.clientX - rightPress.x, e.clientY - rightPress.y) > DRAG_SLOP_PX
      ) {
        pendingRight = null;
        this.orbiting = true;
        lastX = rightPress.x;
        lastY = rightPress.y;
        dragSpeed.begin(rightPress.atMs, rightPress.x, rightPress.y);
        rightPress = null;
      }
      if (minimapDrag) {
        if (
          minimapPress !== null &&
          Math.hypot(e.clientX - minimapPress.x, e.clientY - minimapPress.y) <= DRAG_SLOP_PX
        ) {
          return;
        }
        minimapPress = null;
        this.pressMinimap(e.clientX, e.clientY, false);
        return;
      }
      if (sectionDrag) {
        this.pressSection(e.clientX, e.clientY, false);
        return;
      }

      if (this.marquee !== null) {
        this.marquee.x1 = e.clientX;
        this.marquee.y1 = e.clientY;
        return;
      }

      if (this.orbiting) {
        this.conn?.orbitBy(e.clientX - lastX, e.clientY - lastY);
        lastX = e.clientX;
        lastY = e.clientY;
        sampleDrag(e);
        return;
      }

      if (!panning) {
        this.aimDestination(e.clientX, e.clientY);
        return;
      }
      this.conn?.panBy(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;
      sampleDrag(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (this.menuOpen) {
        endGesture(e);
        return;
      }
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      rightPress = null;
      // A cancelled pointer — a gesture the browser took — gives no order, and
      // leaves nothing coasting.
      const released = e.type === 'pointerup';
      // A pointerup arrives once, when the last button comes up; a button let
      // go while another is held is a move. So whatever this was ends here.
      if (chord) {
        chord = false;
        const speed = dragSpeed.release(eventMs(e));
        if (released) this.conn?.coastPan(speed.x, 0);
        return;
      }
      if (minimapDrag) {
        minimapDrag = false;
        minimapPress = null;
        return;
      }
      if (sectionDrag) {
        sectionDrag = false;
        return;
      }
      if (pendingRight !== null) {
        const press = pendingRight;
        pendingRight = null;
        if (released) this.handleContextOrder(press.x, press.y, press.queued, press.torpedo);
        return;
      }
      if (pendingAim !== null) {
        const press = pendingAim;
        pendingAim = null;
        if (!released) return;
        if (this.destination !== null) {
          this.aimDestination(press.x, press.y);
          this.pinDestination(true);
        } else if (this.pendingAttackMove) this.commandAttackMove(press.x, press.y, press.queued);
        else if (this.pendingBuild !== null) this.commandPlace(press.x, press.y);
        return;
      }

      if (this.marquee !== null) {
        const box = this.marquee;
        this.marquee = null;
        this.resolveSelection(box, e.shiftKey, e.ctrlKey || e.metaKey, e.altKey, eventMs(e));
        return;
      }

      // A pan or an orbit let go while moving carries on (rule
      // 2); held still first, it stops where it is.
      if (this.orbiting || panning) {
        const speed = dragSpeed.release(eventMs(e));
        if (released && this.orbiting) this.conn?.coastOrbit(speed.x, speed.y);
        else if (released) this.conn?.coastPan(speed.x, speed.y);
      }
      panning = false;
      this.orbiting = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (this.menuOpen) return;
      if (document.activeElement?.matches?.('input, textarea, select, [contenteditable="true"]'))
        return;
      if (!this.navigating && this.destination?.pinned && e.shiftKey) {
        const notch = e.deltaY !== 0 ? e.deltaY : e.deltaX;
        if (notch !== 0)
          this.setDestinationDepth(
            this.destination.depthM + Math.sign(notch) * DEPTH.CONTROL_STEP_M
          );
        return;
      }
      // Shift + wheel moves the focus through the column instead of zooming
      // (docs/free-camera.md §4, docs/ui-ux.md §9). This gesture zoomed before
      // the camera was freed; the reassignment is deliberate, is written into
      // §9's controls table, and leaves the unmodified wheel — the gesture
      // nobody may lose — on zoom.
      //
      // macOS turns Shift + wheel into a sideways scroll, so there the notch
      // arrives on `deltaX` with `deltaY` at 0 — which read as down, and sank
      // the focus whichever way the wheel turned (#1338).
      // A notch is a step, which the camera eases toward (rule 3).
      if (e.shiftKey) {
        const notch = e.deltaY !== 0 ? e.deltaY : e.deltaX;
        if (notch !== 0) this.conn?.stepFocusBy(notch < 0 ? FOCUS_STEP_M : -FOCUS_STEP_M);
        return;
      }
      // A sideways scroll is not a zoom: a trackpad's sideways swipe has
      // `deltaY` at 0, and zoomed out (#1338).
      if (e.deltaY === 0) return;
      this.conn?.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.1 : 1 / 1.1);
    };

    // The button a pointer pressed last. It takes the focus with the press, and it has done what it
    // was pressed for: the keys are the match's again (docs/ui-ux.md §11, #2633). One reached by
    // Tab keeps them, and so does this one once Tab has walked back to it. In capture, so that no
    // panel that stops the press hides it from here; a press on the water is no button's.
    const onPress = (e: PointerEvent) =>
      this.pressControl((e.target as HTMLElement | null)?.closest?.('button') ?? null);

    const onKeyDown = (e: KeyboardEvent) => {
      // Tab takes up the keyboard where the press left it, and under a menu every key does.
      if (e.code === 'Tab' || this.menuOpen) this.pressControl(null);
      // The menu owns the keyboard while it is up (§9.5). Its own Escape
      // handling lives in the DOM beside the buttons it closes.
      if (this.menuOpen) return;
      // Escape first and unconditionally — it is not a binding (§9), it is the
      // way out of a pending build, and a way out you have to aim for is not
      // one. `RESERVED_CODES` is what stops a rebinder taking it.
      if (e.code === 'Escape') {
        // Held, it acts once like every other key: its repeats opened the menu
        // and the menu's own listener closed it again, until the release
        // (#1348).
        if (e.repeat) return;
        if (this.navigating) {
          e.preventDefault();
          this.leaveNavigation();
          return;
        }
        if (this.destination !== null) {
          e.preventDefault();
          this.cancelDestination();
          return;
        }
        if (this.pendingAttackMove) {
          this.pendingAttackMove = false;
          return;
        }
        if (this.pendingBuild !== null) {
          this.pendingBuild = null;
          return;
        }
        if (this.marquee !== null) {
          this.marquee = null;
          return;
        }
        // Nothing left to cancel: the same key is the way out of the water.
        this.callbacks.onOpenMenu();
        return;
      }
      if (this.controlsStudy) {
        if (e.code === 'Home') {
          e.preventDefault();
          if (!e.repeat) this.pressHome();
          return;
        }
      }
      const target = e.target as HTMLElement | null;
      const control = target?.closest?.(
        'input, textarea, select, button, [contenteditable="true"]'
      );
      const focusedControl = this.pressed !== null && control === this.pressed ? null : control;
      // Space is the match's here and not the button's as well, which it would press again.
      if (control && !focusedControl && this.spaceIsAnOrder(e)) e.preventDefault();
      // A bound key with Ctrl or Cmd held is the browser's shortcut and no command (docs/ui-ux.md
      // §9): Ctrl + C over a selected hull copied a log line and dropped a depth charge (#2383).
      // Neither can be bound itself (`RESERVED_CODES`), and Alt, the ping preview's, is no
      // shortcut on its own.
      const shortcut = (e.ctrlKey || e.metaKey) && !e.code.startsWith('Alt');
      // Stored camera bindings must never turn into fleet confirmation.
      if (this.controlsStudy && !focusedControl) {
        const cameraAction = shortcut ? null : actionFor(this.bindings, e.code, this.navigating);
        if (cameraAction === 'move3d') {
          e.preventDefault();
          if (!e.repeat) this.armDestination();
          return;
        }
        if (cameraAction === 'toggleNav') {
          e.preventDefault();
          if (!e.repeat) this.toggleNavigation();
          return;
        }
        if (this.navigating) {
          if (cameraAction !== null && isFlightAction(cameraAction)) {
            e.preventDefault();
            this.flightKeys.add(cameraAction);
          }
          return;
        }
      }
      if (e.code === 'Enter' && this.destination !== null && !target?.closest?.('button')) {
        e.preventDefault();
        if (!e.repeat) this.confirmDestination();
        return;
      }
      if (focusedControl) return;
      // Digits are control groups (docs/ui-ux.md §9), Ctrl to assign. They
      // used to produce units; production keeps its command-bar buttons, and
      // the doc's binding wins because nothing but a digit assigns a group or
      // recalls 6 to 9, while production has the card's yard pages. Also
      // unbindable, for that reason.
      //
      // Handled here, so the browser's own meaning is cancelled (#1220): it
      // binds Ctrl + 1–8 to switching tabs, Ctrl + 9 to the last tab and
      // Ctrl + 0 to resetting the zoom, and assigning a group must not also
      // take the player out of the match.
      const digit = DIGIT_KEYS[e.code];
      if (digit !== undefined) {
        e.preventDefault();
        // A repeat lands inside the double tap's window, so a held digit
        // re-centred the camera until the release (#1348).
        if (e.repeat) return;
        this.controlGroup(digit, e.ctrlKey || e.metaKey, e.shiftKey);
        return;
      }
      // `0` is the tenth group nobody has to assign: every hull that fights
      // and takes orders.
      if (e.code === 'Digit0') {
        e.preventDefault();
        if (e.repeat) return;
        this.selectArmy();
        return;
      }
      // The arrows pan, per frame while held (see `panFromInput`); reserved
      // alongside the digits so a rebind cannot take them.
      if (e.code.startsWith('Arrow')) {
        e.preventDefault();
        this.arrowsDown.add(e.code);
        return;
      }
      // Home puts the camera back: north, 55°, focus on the seabed
      // (docs/free-camera.md §4). Reserved with the arrows and for the same
      // reason — a free camera's failure mode is a player who cannot find
      // their fleet, and the way back may not be something a rebind can take.
      // The dolly and the plan position stay, because being lost in angle is
      // not being lost in place.
      if (e.code === 'Home') {
        e.preventDefault();
        if (e.repeat) return;
        this.pressHome();
        return;
      }

      if (shortcut) return;
      const action = actionFor(this.bindings, e.code);
      if (action === null || action === 'toggleNav' || isFlightAction(action)) return;
      // A held key's auto-repeat is not another press (docs/ui-ux.md §9). The
      // toggles read the selection off the last snapshot, so a held Space
      // flipped Silent Running at the snapshot rate, and a held M laid mines
      // until the cap or the magazine refused (#1348). The ping preview, the
      // one bound hold, needs only its first keydown.
      if (e.repeat) {
        e.preventDefault();
        return;
      }

      // Construction arms before the selection check: §9 gives the build keys
      // no selection requirement, and a player with nothing selected still
      // means to place a refinery.
      const buildKind =
        action === 'buildSignature' ? FACTION_STRUCTURE[this.faction] : BUILD_ACTION_KIND[action];
      if (buildKind !== undefined) {
        // Refused with the reason attached, rather than arming a placement
        // ghost for a click the server will drop. §7 forbids the silent drop,
        // and a ghost that follows the cursor to nothing is worse than silent:
        // it looks like it worked right up until it did not. A price the
        // player cannot cover is the same refusal: the bar greys that button,
        // and the key is that button.
        if (this.refusedByMission('construction')) return;
        const stats = structureStatsFor(buildKind);
        if (stats.faction === undefined && this.refusedByMission('base')) return;
        if (this.refusedByPrice(stats.name, priceOf(stats))) return;
        this.armBuild(buildKind);
        return;
      }
      // A faction with no signature structure has nothing to arm, and the key
      // is simply inert rather than arming somebody else's building.
      if (action === 'buildSignature') return;

      // The preview is a hold, and it is the one action that works with an
      // empty selection — it costs nothing to look.
      if (action === 'pingPreview') {
        e.preventDefault();
        this.previewPing = true;
        return;
      }

      if (this.selected.size === 0) return;

      switch (action) {
        case 'attackMove': {
          this.cancelDestination();
          // Armed, then aimed: the next click on the water is the point, as a
          // build key arms a placement. A press with a build pending drops
          // the build — one thing armed at a time.
          e.preventDefault();
          // The *hold* half of ENGAGE's refusal, on the key that arms the same
          // mode. §10.5 is about the action rather than the affordance — the
          // player "learns the rule before pressing, because a refusal
          // delivered afterwards teaches nothing" — and a mode armed over a
          // held selection is that refusal deferred to the click. It was worse
          // on the key than on the button, because #719 gave the hold the hint
          // bar's movement half: an armed mode had nothing left to announce
          // it, so the press did not merely fail late, it failed invisibly
          // (#722).
          //
          // The weapons lock is the second half, and #989 is why. Armed under
          // one, the click painted an attack-move marker for what
          // `orderAttackMove` turns into a plain move, and nothing at the
          // press said why: the hint bar announced a mode the struck weapons
          // could not serve. The key refuses where ENGAGE does, with the
          // mission's words.
          //
          // Two of ENGAGE's three conditions, not all three: it greys on
          // `fighters` as well, and the key still arms over a harvester-only
          // selection. #989 asks for the weapons lock and only that, so the
          // third is recorded rather than taken.
          const held = this.heldSelection(this.selectedUnits());
          if (held !== null) {
            this.refuse(held);
            return;
          }
          if (this.refusedByMission('weapons')) return;
          this.pendingBuild = null;
          this.pendingAttackMove = true;
          return;
        }
        case 'stop':
          e.preventDefault();
          this.commandStop();
          return;
        case 'rise':
        case 'dive':
          e.preventDefault();
          this.commandDepthOffset(action === 'rise' ? -DEPTH.CONTROL_STEP_M : DEPTH.CONTROL_STEP_M);
          return;
        case 'holdPosition':
          e.preventDefault();
          this.commandHold();
          return;
        case 'silentRunning':
          e.preventDefault();
          this.commandToggleSilent();
          return;
        case 'engineOff':
          e.preventDefault();
          this.commandToggleEngineOff();
          return;
        case 'ping':
          this.commandPing();
          return;
        case 'throttle':
          this.commandCycleThrottle();
          return;
        case 'noisemaker':
          this.commandNoisemaker();
          return;
        case 'mine':
          this.commandLayMine();
          return;
        case 'depthCharge':
          this.commandDepthCharge(this.chargeContact());
          return;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      // A browser presses a button as Space is let go, so the release is taken with the press.
      const up = (e.target as HTMLElement | null)?.closest?.('button') ?? null;
      if (up !== null && up === this.pressed && this.spaceIsAnOrder(e)) e.preventDefault();
      this.arrowsDown.delete(e.code);
      const action = actionFor(this.bindings, e.code, true);
      if (action !== null && isFlightAction(action)) this.flightKeys.delete(action);
      if (this.menuOpen) return;
      if (actionFor(this.bindings, e.code) === 'pingPreview') this.previewPing = false;
    };
    const onPointerLeave = () => {
      this.pointerOverWater = false;
    };

    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    // A gesture the browser takes must end what the press began — a chord,
    // a waiting order, a marquee — and give nothing on the way out.
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerdown', onPress, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const onBlur = () => this.clearCameraInput();
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, button, [contenteditable="true"]'))
        this.clearCameraInput();
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('focusin', onFocus);

    this.detachInput = () => {
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerdown', onPress, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focusin', onFocus);
      this.clearCameraInput();
      this.cancelGesture = () => {};
    };
  }

  // --- Selection ------------------------------------------------------------

  /**
   * The button a pointer pressed last, marked for the page's own styles. It keeps the focus, and a
   * browser draws its ring at the first key after a click: over a control whose keys are the match's
   * (docs/ui-ux.md §11, #2633; `data-pressed` in App.css).
   */
  private pressControl(control: Element | null): void {
    if (control === this.pressed) return;
    this.pressed?.removeAttribute?.('data-pressed');
    this.pressed = control;
    control?.setAttribute?.('data-pressed', '');
  }

  /** Whether this is Space, and the match's under the live bindings. */
  private spaceIsAnOrder(e: KeyboardEvent): boolean {
    return e.code === 'Space' && actionFor(this.bindings, e.code) !== null;
  }

  /** Screen-space rect, normalised so x0/y0 is always the top-left corner. */
  private static normalise(box: { x0: number; y0: number; x1: number; y1: number }) {
    return {
      left: Math.min(box.x0, box.x1),
      right: Math.max(box.x0, box.x1),
      top: Math.min(box.y0, box.y1),
      bottom: Math.max(box.y0, box.y1),
    };
  }

  /**
   * Turn a completed drag into a selection.
   *
   * Under the slop threshold it was a click, not a drag — the two are the same
   * gesture until the mouse moves, and a player picking one hull out of a
   * crowd must not have their selection replaced by a one-pixel marquee.
   *
   * Selection carries no information risk: a player's own force is fully known
   * to them, so nothing here needs to be resolved server-side. Contacts are
   * deliberately not selectable — they are things heard, not things owned.
   */
  private resolveSelection(
    box: { x0: number; y0: number; x1: number; y1: number },
    add: boolean,
    subtract: boolean,
    selectAllOfType: boolean,
    // When the click happened, not when it was handled: a slow frame hands a
    // double-click's two releases over late and apart, and timed on arrival it
    // read as two clicks, which since #1775 also loses the follow.
    clickedAtMs: number = performance.now()
  ): void {
    const rect = EchoRenderer.normalise(box);
    const dragged = Math.hypot(rect.right - rect.left, rect.bottom - rect.top) > DRAG_SLOP_PX;

    if (!dragged) {
      const now = clickedAtMs;
      const doubled =
        now - this.lastClick.at < DOUBLE_CLICK_MS &&
        Math.hypot(box.x0 - this.lastClick.x, box.y0 - this.lastClick.y) < DRAG_SLOP_PX * 2;
      this.lastClick = { at: now, x: box.x0, y: box.y0 };

      const hit = this.pickedBy(this.nearestOwnEntityAt(box.x0, box.y0));

      if (hit === null) {
        if (!add && !subtract) this.selected.clear();
        this.onSelectionChanged();
        return;
      }

      // Double-click, or Alt-click, takes every visible hull of that class —
      // the standard "select all of type" without needing a second gesture.
      if (doubled || selectAllOfType) {
        const kind = this.units.find((u) => u.id === hit)?.kind;
        if (kind !== undefined) {
          if (!add) this.selected.clear();
          // The hull picked as well: a craft's carrier may be off the screen.
          this.selected.add(hit);
          for (const unit of this.unitsOnScreen()) {
            if (unit.kind === kind) this.selected.add(unit.id);
          }
          this.onSelectionChanged();
          // A double-click also follows the hull it picked
          // (docs/free-camera.md §4, decision 2); Alt-click only selects.
          if (doubled) this.conn?.follow([hit]);
          return;
        }
      }

      if (subtract) this.selected.delete(hit);
      else {
        if (!add) this.selected.clear();
        this.selected.add(hit);
      }
      this.onSelectionChanged();
      return;
    }

    // A real marquee. Structures are excluded: dragging across your own base
    // to grab an escort should not also grab the Bastion, and a mixed
    // selection makes the command panel meaningless. Inclusion is judged on
    // each hull's *drawn* position — projected at its depth — because the box
    // the player dragged was around what they saw, not around seabed plumbs.
    // A craft is passed over too. It takes no order, and its carrier, which
    // does, may be a kilometre behind the escorts the box was drawn round.
    const canvasRect = this.app.canvas.getBoundingClientRect();
    const inside: number[] = [];
    for (const unit of this.units) {
      if (isCraft(unit)) continue;
      const d = this.drawnPosition(unit);
      const p = this.projectInWater(d.x, d.y, d.depth);
      if (p === null || !p.visible) continue;
      const sx = p.x + canvasRect.left;
      const sy = p.y + canvasRect.top;
      if (sx >= rect.left && sx <= rect.right && sy >= rect.top && sy <= rect.bottom) {
        inside.push(unit.id);
      }
    }

    if (subtract) {
      for (const id of inside) this.selected.delete(id);
    } else {
      if (!add) this.selected.clear();
      for (const id of inside) this.selected.add(id);
    }
    this.onSelectionChanged();
  }

  /**
   * What a click on this entity picks: itself, or for a deck's craft the carrier
   * that launched it. The server refuses a craft every order (`Match.owns`), so
   * in hand it lit keys that did nothing (docs/ui-ux.md §9, #2495). The flight
   * is ordered through its carrier, and dies with it.
   */
  private pickedBy(id: number | null): number | null {
    const unit = this.units.find((each) => each.id === id);
    return unit !== undefined && isCraft(unit) ? (unit.launchedBy ?? null) : id;
  }

  private unitsOnScreen(): OwnUnit[] {
    const width = this.app.screen.width;
    const height = this.app.screen.height;
    return this.units.filter((unit) => {
      const d = this.drawnPosition(unit);
      const p = this.projectInWater(d.x, d.y, d.depth);
      return p !== null && p.visible && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
    });
  }

  // --- Control groups -------------------------------------------------------

  /**
   * Assign the live selection to a group, or recall one.
   *
   * Recalling twice in quick succession centres the camera on the group —
   * the binding every RTS player already has in their hands.
   */
  private controlGroup(group: number, assign: boolean, append = false): void {
    if (assign) {
      if (this.selected.size === 0) this.controlGroups.delete(group);
      else this.controlGroups.set(group, [...this.selected]);
      return;
    }
    // Shift adds the selection to the group rather than recalling it (§9).
    if (append) {
      if (this.selected.size === 0) return;
      const members = new Set(this.controlGroups.get(group) ?? []);
      for (const id of this.selected) members.add(id);
      this.controlGroups.set(group, [...members]);
      return;
    }

    if (!this.controlGroups.has(group)) return;
    // Dead units are pruned on recall rather than on death: the snapshot is
    // the only place the client learns a hull is gone.
    const alive = this.livingGroup(group);
    if (alive.length === 0) {
      this.controlGroups.delete(group);
      return;
    }
    this.controlGroups.set(group, alive);

    this.selected.clear();
    for (const id of alive) this.selected.add(id);
    this.onSelectionChanged();

    const now = performance.now();
    if (this.lastGroupRecall.group === group && now - this.lastGroupRecall.at < DOUBLE_TAP_MS) {
      // The second recall glides to the group and follows it
      // (docs/free-camera.md §4, "Focus and follow"). Only its hulls in the
      // water can be followed; a group of structures, or of hulls all aboard
      // a transport, is glided to.
      const hulls = alive.filter((id) => this.units.some((u) => u.id === id));
      if (hulls.length > 0) this.conn?.follow(hulls);
      else this.centreOnSelection(true);
    }
    this.lastGroupRecall = { group, at: now };
  }

  /**
   * The members of a control group still in the player's hands, which is what
   * its digit recalls and its key on the fleet card counts. A hull in a hold is
   * not gone, as the selection's own prune says: the group keeps it, and has it
   * in hand again when it lands (#1337). A craft is never one: it can only carry
   * the id of a member that sank, since the server hands freed ids out again.
   */
  private livingGroup(group: number): number[] {
    return (this.controlGroups.get(group) ?? []).filter(
      (id) =>
        this.units.some((u) => u.id === id && !isCraft(u)) ||
        this.cargo.some((u) => u.id === id) ||
        this.structures.some((st) => st.id === id)
    );
  }

  /** Centre on the selection: by a glide when `glide` (a jump, rule 4), else a cut. */
  private centreOnSelection(glide = false): void {
    const members = [...this.selected];
    if (members.length === 0) return;
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (const id of members) {
      // A hull in a hold is reported at its carrier, which is where it is, so
      // it counts there when the group is centred (#1337).
      const entity =
        this.units.find((u) => u.id === id) ??
        this.cargo.find((u) => u.id === id) ??
        this.structures.find((st) => st.id === id);
      if (entity === undefined) continue;
      sx += entity.x;
      sy += entity.y;
      n++;
    }
    if (n === 0) return;
    if (glide) this.conn?.glideTo(sx / n, sy / n);
    else this.conn?.focusWorld(sx / n, sy / n);
  }

  // --- Command bar ----------------------------------------------------------

  /**
   * Run the button under a screen point, if any. Returns true when the press
   * was consumed, so world input never fires through the bar.
   */
  private pressBarButton(clientX: number, clientY: number): boolean {
    if (!this.overConsole(clientX, clientY)) return false;
    const button = this.barButtonAt(clientX, clientY);
    if (button !== null) {
      if (button.enabled) button.action();
      else if (button.refusal !== undefined) this.refuse(button.refusal);
    }
    // A press on the bar's dead space is still the bar's, not the world's.
    return true;
  }

  /**
   * Whether a client point is the console's and not the water's: on its band,
   * dead space and all, or on a control that stands over it. Those are MENU, on
   * the water at its far end, and the head of each tab's control and of Home's
   * key by the scope; the water beside them is the player's (docs/ui-ux.md §2).
   */
  private overConsole(clientX: number, clientY: number): boolean {
    const rect = this.app.canvas.getBoundingClientRect();
    // Back through the HUD's scale: the bar was laid out in virtual pixels, so
    // a click has to be expressed in them before it can be compared.
    const y = (clientY - rect.top) / this.uiScale;
    return y >= this.hudHeight() - CONSOLE_HEIGHT || this.barButtonAt(clientX, clientY) !== null;
  }

  /**
   * The command, fleet or production card's control under a client point, or
   * Home's key beside the scope, or null. One hit test for press and hover.
   */
  private barButtonAt(clientX: number, clientY: number): BarButton | null {
    const rect = this.app.canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / this.uiScale;
    const y = (clientY - rect.top) / this.uiScale;
    for (const list of [this.barButtons, this.scopeButtons, this.fleetButtons, this.yardButtons]) {
      for (const button of list) {
        if (
          x >= button.x &&
          x <= button.x + button.w &&
          y >= button.y &&
          y <= button.y + button.h
        ) {
          return button;
        }
      }
    }
    return null;
  }

  // --- Sonar scope (minimap) ------------------------------------------------

  /**
   * The console's blocks for the current width, dropped in docs/ui-ux.md §2's
   * order: fleet, then production, then selection. The list in the body says
   * why each goes where it does.
   */
  private consoleBlocks(): ConsoleBlocks {
    return consoleBlocks(this.hudWidth(), this.hudHeight(), this.studySlice);
  }

  /** MENU's capsule for the current window, on the water over the console's far end. */
  private menuBox(): Box {
    return menuBox(this.hudWidth(), this.hudHeight());
  }

  /**
   * The scope's screen rect. One size at every width: a narrow screen drops
   * other blocks rather than shrinking this one (`consoleBlocks`).
   */
  private minimapRect(): { x: number; y: number; size: number } {
    const blocks = this.consoleBlocks();
    // Under the glass the block is a disc, and the whole map's square is
    // inscribed in its field, about 29 % smaller than a square that fills it
    // (docs/ui-ux.md §5, #2182): a disc cut to the map would drop its corners.
    const disc = this.scopeDisc();
    if (disc !== null) {
      const field = disc.d - 2 * disc.band;
      const size = Math.floor(field / Math.SQRT2);
      return { x: disc.cx - size / 2, y: disc.cy - size / 2, size };
    }
    // Square, and inset inside its block under the header band, off the
    // glass's rim (§12.5 rule 4: the lens never bends an instrument).
    const inner = Math.max(6, this.kit.inset);
    const head = this.kit.headH;
    const size = Math.min(blocks.scope.w - inner * 2, blocks.h - head - inner * 2);
    return {
      x: blocks.scope.x + (blocks.scope.w - size) / 2,
      y: blocks.y + head + (blocks.h - head - size) / 2,
      size,
    };
  }

  /**
   * The scope's round glass, in HUD px: a disc as tall as its block, centred
   * in it, with no title (docs/ui-ux.md §5, #2182). Null on the plate VI card,
   * which keeps the square block and its title.
   */
  private scopeDisc(): { cx: number; cy: number; d: number; band: number } | null {
    const spec = DRESS.glass;
    if (spec === null) return null;
    const blocks = this.consoleBlocks();
    const d = Math.min(blocks.scope.w, blocks.h);
    // The band at the HUD's own scale: the pane is laid at the UI scale over
    // a box the same factor larger, so its band in HUD px is this one.
    const band = shapeFor(spec, d, d, 1, { round: true, scope: true }).band;
    return {
      cx: blocks.scope.x + blocks.scope.w / 2,
      cy: blocks.y + blocks.h / 2,
      d,
      band,
    };
  }

  /**
   * What the scope's rings and sweep are centred on: the player's Bastion,
   * falling back to their centre of mass. The rings measure the ping from
   * where the player actually is, which is the only place the numbers mean
   * anything.
   */
  private scopeAnchor(): { x: number; y: number } | null {
    const bastion = this.structures.find((st) => st.kind === StructureKind.Bastion);
    if (bastion !== undefined) return { x: bastion.x, y: bastion.y };
    if (this.units.length === 0) return null;
    let sx = 0;
    let sy = 0;
    for (const unit of this.units) {
      sx += unit.x;
      sy += unit.y;
    }
    return { x: sx / this.units.length, y: sy / this.units.length };
  }

  /** Map metres per scope pixel. */
  private minimapScale(size: number): number {
    const terrain = this.terrain;
    if (terrain === null) return 1;
    return size / Math.max(terrain.cols * terrain.cellM, terrain.rows * terrain.cellM);
  }

  /**
   * A press on the scope jumps the camera there; a drag scrubs it. Returns
   * true when the point was inside the scope. The press glides
   * (docs/free-camera.md §4, rule 4) and the scrub stays under
   * the hand (rule 1).
   */
  private pressMinimap(clientX: number, clientY: number, press = true): boolean {
    const rect = this.app.canvas.getBoundingClientRect();
    const px = (clientX - rect.left) / this.uiScale;
    const py = (clientY - rect.top) / this.uiScale;
    const { x, y, size } = this.minimapRect();
    if (px < x || px > x + size || py < y || py > y + size) return false;
    const k = this.minimapScale(size);
    if (k <= 0) return true;
    if (this.destination !== null) {
      if (!this.destination.pinned) {
        this.destination.point = { x: (px - x) / k, y: (py - y) / k };
        this.pinDestination(true);
      }
      return true;
    }
    if (press) this.conn?.glideTo((px - x) / k, (py - y) / k);
    else this.conn?.focusWorld((px - x) / k, (py - y) / k);
    return true;
  }

  // --- Command panel model --------------------------------------------------

  /**
   * Where a produce order lands when no factory is selected: the classic
   * sidebar behaviour — the first completed structure able to build the kind,
   * preferring the Foundry (it builds everything) over the Bastion.
   */
  private produceTargetFor(kind: UnitKind): OwnStructure | undefined {
    const eligible = (s: OwnStructure) =>
      s.buildProgress >= 1 && (PRODUCIBLE[s.kind]?.includes(kind) ?? false);
    const selected = this.structures.find((s) => this.selected.has(s.id) && eligible(s));
    if (selected !== undefined) return selected;
    const foundry = this.structures.find((s) => s.kind === StructureKind.Foundry && eligible(s));
    return foundry ?? this.structures.find(eligible);
  }

  /**
   * Whether this room has sent a snapshot yet (docs/ui-ux.md §2). Before one,
   * every figure a snapshot carries holds the default `resetForNewMatch` left,
   * which is nobody's reading: a resumed skirmish drew `SIG 000`, a zero
   * economy and `0 HULLS` for 1.5 s (#1719). Each HUD figure that comes from a
   * snapshot reads this rather than its own zero test, because zero is also a
   * true reading once the room has spoken.
   */
  private get heard(): boolean {
    return this.snapshotSeq > 0;
  }

  /**
   * The page actually shown, which is `activeTab` unless the mission has taken
   * construction away — then there is only one page there is anything to put
   * on. Read everywhere rather than coercing `activeTab` itself, so the
   * player's own last choice survives a mission that merely hid it.
   */
  private get shownTab(): CommandTab {
    if (!this.economyShown()) return 'squad';
    // A mission that withholds the base has one page to build from, and no yard's (#2657).
    return this.activeTab === 'units' && !this.baseShown() ? 'build' : this.activeTab;
  }

  /** Auto-open the page that matches what was just selected. */
  private onSelectionChanged(): void {
    this.cancelDestination();
    this.selectionSeq++;
    const structuresById = new Map(this.structures.map((s) => [s.id, s] as const));
    let structure: (typeof this.structures)[number] | undefined;
    for (const id of [...this.selected].reverse()) {
      structure = structuresById.get(id);
      if (structure !== undefined) break;
    }
    if (structure !== undefined && (PRODUCIBLE[structure.kind]?.length ?? 0) > 0) {
      this.activeTab = 'units';
      // §9: "A page opens by selection: picking a yard shows that yard's."
      // The Bastion trips this too, which is the Harvester's whole route to
      // the card — see `pageRoster`.
      this.activePage = structure.kind;
    } else if (this.selectedUnits().length > 0) {
      this.activeTab = 'squad';
    } else if (this.selected.size === 0) {
      this.activeTab = 'build';
    }
  }

  /**
   * One production page's roster, straight from shared — the card and the test
   * that pins docs/ui-ux.md §9's per-faction figures call the same filter, so
   * the table cannot certify a page the card does not draw.
   */
  private pageRoster(page: StructureKind): readonly UnitKind[] {
    return productionPage(page, this.faction);
  }

  /**
   * What the panel offers depends on the open tab — the C&C sidebar as one
   * contextual row under a tab strip. Most actions here also have a keyboard
   * binding; the panel is the route for the hand on the mouse, and the only
   * route for the ones that have none (§9's yield table).
   */
  private buildBarModel(): Array<Omit<BarButton, 'x' | 'y' | 'w' | 'h'>> {
    const buttons: Array<Omit<BarButton, 'x' | 'y' | 'w' | 'h'>> = [];

    if (this.pendingBuild !== null) {
      const stats = structureStatsFor(this.pendingBuild);
      buttons.push({
        // What is armed and its price stand on the key's second line, as a
        // priced key's do: on one line they ran past the rim of an 85 px key.
        label: 'CANCEL',
        price: `${STRUCTURE_SHORT[this.pendingBuild]} ${priceTag(priceOf(stats))}`,
        enabled: true,
        active: true,
        armed: true,
        action: () => {
          this.pendingBuild = null;
        },
      });
      return buttons;
    }

    if (this.shownTab === 'units') {
      // One yard's page, not every yard at once; each button still routes to
      // a structure that can actually build it, selected or not. A page is
      // listed whether or not its yard stands — a Slipway hull greyed for no
      // Slipway standing is how a commander finds out what the rung is for
      // (docs/ui-ux.md §9), and §7's rule is that a disabled action names its
      // reason rather than going quiet.
      const roster = this.pageRoster(this.activePage);
      const stockpile = this.stockpile();
      for (const kind of roster) {
        const stats = statsFor(kind);
        // The whole price, from the sum the server charges: a crystal-locked
        // hull says so on its button, and so will a cohort's Biomass.
        const price = priceOf(stats);
        const target = this.produceTargetFor(kind);
        // The berths (docs/economy.md §10), mirrored from the server's own
        // rule: a hull the base has no crew for is greyed whatever the
        // stockpile says, and the reason names the Foundry that would fix it.
        const berthed = this.berths.used + stats.berths <= this.berths.granted;
        buttons.push({
          label: UNIT_SHORT[kind],
          price: priceTag(price),
          enabled: target !== undefined && berthed && affords(stockpile, price),
          active: false,
          action: () => this.commandProduce(kind),
          hover: hoverLine(stats.name, price, stats.role),
          // Greyed for a reason (§7): the account it fell short in, the
          // berths it has not got, or the yard it has not got — and the last
          // names *this page's* yard, since a Slipway hull greyed for a
          // missing Foundry would be the bar inventing a rule.
          //
          // The Bastion's page never reaches that branch. Its one hull is the
          // Harvester, and a commander reading this card has a Bastion:
          // losing it is elimination in the same tick (`sim/match.ts`), and
          // the opening kit places one.
          refusal:
            target === undefined
              ? `${stats.name}: no ${structureStatsFor(this.activePage).name} standing`
              : !berthed
                ? `${stats.name}: no berth — ${stats.berths} needed, ` +
                  `${this.berths.granted - this.berths.used} free · a Foundry grants ${BERTHS.FOUNDRY}`
                : (shortfallLine(stats.name, stockpile, price) ?? undefined),
        });
      }

      // The refits, on the Slipway's page: the Slipway's line is what they
      // compete for (docs/ui-ux.md §9, docs/systems-progression.md §1), so
      // they sit beside the hulls they compete with rather than on every
      // page. Where a navy strikes its refit is not the same question — the
      // Order's is struck at a Bastion — and the refusal below says so.
      // Listed only where this navy is offered one at all — the Directorate's
      // row of docs/systems-progression.md §2's per-faction table is "not
      // offered", so a Directorate bar shows nothing here rather than a button
      // that can only ever be refused.
      for (const kind of this.activePage === StructureKind.Slipway ? REFIT_KINDS : []) {
        if (!refitOfferedTo(kind, this.faction)) continue;
        const refit = REFIT_STATS[kind];
        const price = refitPriceFor(kind, this.faction);
        const owned = this.refits.includes(kind);
        // Running on a line already counts as bought: the server takes one
        // copy of a refit a navy, across every yard (§2, "once each").
        const running = this.structures.some((s) => s.refit?.kind === kind);
        const yard = this.refitTargetFor(kind);
        buttons.push({
          label: REFIT_SHORT[kind],
          price: owned ? 'FITTED' : priceTag(price),
          enabled: !owned && !running && yard !== undefined && affords(stockpile, price),
          active: owned,
          action: () => this.commandRefit(kind),
          hover: owned ? `${refit.name} — fitted` : hoverLine(refit.name, price),
          // Greyed for a reason (docs/ui-ux.md §7), and the reasons are in the
          // order they stop being fixable: bought once and never again, then
          // the yard, then the account. The yard's name is the navy's own —
          // the Order's is struck at a Bastion, and telling a Knight to build
          // a Slipway for it would be the bar inventing a rule.
          refusal: owned
            ? `${refit.name}: bought — a refit is fleet-wide and bought once`
            : running
              ? `${refit.name}: already on a line — a refit is fleet-wide and bought once`
              : yard === undefined
                ? `${refit.name}: no ${structureStatsFor(refitTermsFor(kind, this.faction).boughtAt).name} ` +
                  `with a free line`
                : (shortfallLine(refit.name, stockpile, price) ?? undefined),
        });
      }
    } else if (this.shownTab === 'squad') {
      const units = this.selectedUnits();
      const first = units[0];
      // The page is drawn with nothing selected while a mission withholds
      // construction (`shownTab`), and every order on it greys then. §7 wants
      // the reason on each, not a row of cells a press cannot explain (#1732).
      const unselected = (label: string): string | undefined =>
        units.length === 0 ? `${label}: no hull selected` : undefined;
      // §7's word on a key a mission's rule greys, the word §10.5's list uses.
      const withheld = (ability: MissionAbility): string | undefined =>
        this.missionLock(ability) === null ? undefined : 'withheld';
      // §7's warning on a key whose press ends a selected hull's silence
      // (#2182): the server serves it rather than refusing, so the key stays
      // live and says so. Only for the hulls the press sends.
      // A key greyed by its own rule keeps its own line and hint: its press
      // sends nothing, so it breaks nothing.
      const silent = units.filter((u) => u.silentRunning === true);
      const breaks = (sends: (u: OwnUnit) => boolean): boolean => silent.some(sends);
      const spike = `+${SILENT_RUNNING.BREAK_SILENCE_SIG_SPIKE} SIG`;
      const warned = <T extends { enabled: boolean; hover?: string }>(
        button: T,
        loud: boolean,
        hover: string
      ): T & { warn?: string } =>
        loud && button.enabled ? { ...button, warn: SILENT_WARN, hover } : button;
      // The Glider alone keeps way on with its drive cut (docs/units.md).
      const glides = first !== undefined && statsFor(first.kind).glideSpeedFraction !== undefined;
      const slower = Math.round((1 - silentSpeedMultiplierFor(this.faction)) * 100);
      // Both postures stop a mission's load (docs/systems-echo.md §6), and the
      // work is the price of the silence: said on the key that spends it (#2587).
      const stopsLoad = units.some((unit) => this.atWork(unit)) ? { warn: 'stops the load' } : {};
      buttons.push({
        label: 'SILENT',
        bound: 'silentRunning',
        enabled: units.length > 0,
        ...postureOf(silent.length, units.length, this.silentWord(), 'silent'),
        ...stopsLoad,
        does: 'quiet, slower',
        hover: `SILENT: quieter, and ${slower}% slower  \u00b7  a ping, a shot, a dive, a charge or a mine from a gun’s rack ends it`,
        action: () => this.commandToggleSilent(),
        refusal: unselected('SILENT'),
      });
      // A locked ability is dead on the bar, not merely refused on the press.
      // §7 wants the affordance to be visibly gone *before* the player reaches
      // for it; the reason is already standing in the orders panel, so a
      // greyed button here is the second half of one statement rather than a
      // silent drop. Applies to the whole ordnance row below for the same
      // reason — every one of them is an ability a mission can withhold.
      buttons.push({
        label: 'DRIVE OFF',
        bound: 'engineOff',
        enabled: units.length > 0,
        ...postureOf(
          units.filter((u) => u.engineOff === true).length,
          units.length,
          `ON \u2014 ${glides ? 'gliding' : 'stopped'}`,
          'off'
        ),
        ...stopsLoad,
        does: 'cut the drive',
        hover: glides
          ? 'DRIVE OFF: cut the drive  \u00b7  it glides on at a third of its speed  \u00b7  quieter than silent running'
          : 'DRIVE OFF: cut the drive, and stop  \u00b7  quieter than silent running',
        action: () => this.commandToggleEngineOff(),
        refusal: unselected('DRIVE OFF'),
      });
      const ping = {
        label: 'PING',
        bound: 'ping' as const,
        // What it costs, in the ring's own figure (§5): the open-water reach.
        price: `${ACTIVE_SONAR.SELF_REVEAL_RADIUS_M.toLocaleString('en-US')} m`,
        priceInk: 'asks' as const,
        hover:
          `PING: see what is near  \u00b7  found by every enemy ear within ` +
          `${ACTIVE_SONAR.SELF_REVEAL_RADIUS_M.toLocaleString('en-US')} m of open water`,
        enabled: units.length > 0 && this.missionLock('activeSonar') === null,
        active: false,
        action: () => this.commandPing(),
        // The `P` key refuses with the mission's words; the button greyed
        // with none, so a press said nothing (#1721).
        refusal: this.missionLock('activeSonar') ?? unselected('PING'),
        reason: withheld('activeSonar'),
      };
      const onItem = this.pingOnItem(first);
      buttons.push(
        onItem !== null
          ? {
              ...ping,
              // The key has room for the one name or the other word; the hover has both.
              warn: onItem === 'reads' ? 'reads Item Nine' : 'may read it in',
              hover: `PING: ${onItem} Item Nine into the open record  \u00b7  it cannot be taken back`,
            }
          : // The one hull P pings (`pinger`).
            warned(ping, first?.silentRunning === true, 'PING breaks silent running')
      );
      const heldAll = this.heldSelection(units);
      for (const direction of [-1, 1] as const) {
        const label = direction < 0 ? 'RISE' : 'DIVE';
        // Nothing selected first: `depthOffsetRefusal` of no hulls reads as
        // every hull already at its limit, which would be a false reason.
        const refusal = unselected(label) ?? heldAll ?? this.depthOffsetRefusal(units, direction);
        // A dive ends every silent hull's silence; a climb keeps it. At Item Nine's sitting it is
        // a shove as well, and one press may be both seconds the choice takes (#2585).
        const loud = direction > 0 && breaks(() => true);
        const shove = direction > 0 && this.pingUnseals;
        const [step, crush] = [DEPTH.CONTROL_STEP_M, 'pressure beyond your rating costs hull'];
        const key = warned(
          {
            label,
            bound: direction < 0 ? ('rise' as const) : ('dive' as const),
            does: `${direction < 0 ? 'up' : 'down'} ${step} m`,
            yieldRank: YIELD.DEPTH_SHORTCUT,
            enabled: units.length > 0 && refusal === null,
            active: false,
            refusal: refusal ?? undefined,
            hover:
              direction < 0
                ? `Rise ${step} m: slow and silent  \u00b7  the surface is sour`
                : `Dive ${step} m: loud  \u00b7  ${crush}`,
            action: () => this.commandDepthOffset(direction * step),
          },
          loud,
          `Dive ${step} m: breaks silent running  \u00b7  ${crush}`
        );
        const cost = `${loud ? 'breaks silent running' : 'loud'}, may read Item Nine in`;
        buttons.push(
          shove && key.enabled
            ? {
                ...key,
                warn: 'may read it in',
                hover: `Dive ${step} m: ${cost}  \u00b7  ${crush}`,
              }
            : key
        );
      }
      // The three standing orders (§9, #435). ENGAGE arms an attack-move the
      // way a build button arms a placement, and it is the pointer's way to
      // give one. HOLD is lit while the selection holds.
      const fighters = units.some(fights);
      const engageLive = fighters && heldAll === null && this.missionLock('weapons') === null;
      buttons.push({
        // Refused while the mission holds the selection: ENGAGE arms an
        // attack-move, `Match.orderAttackMove` refuses a held hull, and
        // without this the player armed the mode, clicked the water, and only
        // then heard why — the "refusal delivered afterwards" §10.5 says
        // teaches nothing. A run north that is mostly a climb
        // (docs/mission-sorrowgate.md §8) is where that bit first (#708). The
        // prologue hides this by accident, its tenders being Harvesters and so
        // not `fighters`; *Radicals* holds a Cruiser.
        //
        // The weapons lock is the refusal's second source. Twelve missions
        // strike weapons, and the button greyed under every one of them with
        // nothing to say when pressed — the silent drop §7 forbids (#989).
        label: 'ENGAGE',
        // What a shot costs in loudness (§9): the selection's loudest, since
        // the meter reads the loudest hull, through the burst combat charges.
        price: fighters
          ? `+${Math.max(
              ...units
                .filter(fights)
                .map((u) => firingSigFor(this.faction, statsFor(u.kind).sigFiringBurst))
            )} SIG`
          : undefined,
        priceInk: 'shot',
        priceMark: fighters && firesEnergy(this.faction),
        bound: 'attackMove',
        hover: 'ENGAGE: go where you click, and fight on the way',
        enabled: engageLive,
        active: this.pendingAttackMove,
        armed: this.pendingAttackMove,
        // Greyed too for a selection with no hull that fights (`fights`): only
        // Harvester hulls, or none at all.
        reason: withheld('weapons'),
        // An attack-move ends no silence, and a silent hull with a gun holds its fire on one
        // (docs/systems-combat.md §4, #2619).
        ...(engageLive && breaks(carriesDecoy)
          ? {
              warn: holdsFire(
                silent.filter(carriesDecoy).length,
                units.filter(carriesDecoy).length
              ),
              hover:
                'ENGAGE: silent hulls go and hold their fire  \u00b7  ' +
                'end SILENT first to fight on the way',
            }
          : {}),
        refusal:
          heldAll ??
          this.missionLock('weapons') ??
          (fighters
            ? undefined
            : (unselected('ENGAGE') ??
              'ENGAGE: no fighting hull selected — a Harvester does not fight')),
        action: () => {
          this.cancelDestination();
          this.pendingBuild = null;
          this.pendingAttackMove = !this.pendingAttackMove;
        },
      });
      buttons.push({
        label: 'STOP',
        bound: 'stop',
        does: 'drop the plan',
        hover: 'STOP: drop the plan, the route and the chase, and stand',
        enabled: units.length > 0,
        active: false,
        action: () => this.commandStop(),
        refusal: unselected('STOP'),
      });
      // A silent hull with a gun never fires on its own, standing or under way, so the key that
      // promises it says who will not (docs/systems-combat.md §4, #2627).
      const holding = units.some((u) => u.holding === true);
      const mute = silent.filter(carriesDecoy).length;
      const allMute = mute > 0 && mute === units.filter(carriesDecoy).length;
      buttons.push({
        label: 'HOLD',
        bound: 'holdPosition',
        enabled: units.length > 0,
        active: holding,
        state: holding ? `ON \u2014 ${allMute ? 'holds fire' : 'in place'}` : undefined,
        does: 'fire, go nowhere',
        hover: 'HOLD: fire at what comes into range  \u00b7  chase nothing, go nowhere',
        ...(mute > 0
          ? {
              warn:
                holding && allMute ? undefined : holdsFire(mute, units.filter(carriesDecoy).length),
              hover:
                'HOLD: silent hulls stand and hold their fire  \u00b7  ' +
                'end SILENT first to fire at what comes into range',
            }
          : {}),
        action: () => this.commandHold(),
        refusal: unselected('HOLD'),
      });
      // Ordnance, docs/systems-combat.md §5, §6, §8. Each button reports its
      // own scarcity rather than merely greying out: a decoy cooldown is a
      // decision the player is supposed to be making, and a weapon whose state
      // is invisible is one they will reach for at the moment it is not there.
      //
      // The torpedo count is not among them any more (#815). It never was an
      // order — a launch needs a contact, so it is CTRL+right-click and the
      // cell was a readout holding one of twelve order slots. It is on the
      // selection block's own stat line now, beside HULL and SIG, which is
      // where this hull's other numbers already live.
      if (units.length > 0) {
        // Lit while any selected suite is ready, since the order sends every
        // ready one (#1735); "no suite" on a gunless selection, which a press
        // would otherwise send for the server to drop (#1363).
        const decoy = decoyOrder(units);
        buttons.push({
          label: 'DECOY',
          bound: 'noisemaker',
          state: decoy.coolingS === undefined ? undefined : readyIn(decoy.coolingS),
          does: `SIG ${ORDNANCE.NOISEMAKER.SIG} for ${ORDNANCE.NOISEMAKER.DURATION_S} s`,
          hover:
            `DECOY: a noisemaker astern, SIG ${ORDNANCE.NOISEMAKER.SIG} for ` +
            `${ORDNANCE.NOISEMAKER.DURATION_S} s  \u00b7  for a torpedo to chase`,
          enabled: decoy.refusal === null && this.missionLock('noisemakers') === null,
          active: false,
          action: () => this.commandNoisemaker(),
          // The line counts the recharge down; a press while it does says so
          // rather than nothing (#1732).
          refusal: this.missionLock('noisemakers') ?? decoy.refusal ?? undefined,
          reason: withheld('noisemakers'),
          yieldRank: YIELD.SITUATIONAL,
        });
        // The screen, for the one hull that carries a magazine of decoys
        // (docs/systems-combat.md §5). Button only, no key: §11's rebinding
        // promise is about the keys that exist rather than a promise that
        // everything gets one. TORP is the precedent — it is a readout and a
        // right-click.
        const screen = screenOrder(units);
        if (screen !== undefined) {
          buttons.push({
            label: `SCREEN ${screen.hull.decoys}`,
            does: 'lay a decoy',
            hover:
              `SCREEN: lay a decoy, SIG ${ORDNANCE.LAID_DECOY.SIG} ` +
              `for ${ORDNANCE.LAID_DECOY.LIFETIME_S} s, ${screen.hull.decoys} aboard  \u00b7  it sounds like a hull`,
            enabled: screen.refusal === null && this.missionLock('noisemakers') === null,
            active: false,
            action: () => this.commandLayDecoy(),
            // The label shows the magazine and never the spacing, so a press
            // between decoys has to say what the grey is waiting on (#1732).
            refusal: this.missionLock('noisemakers') ?? screen.refusal ?? undefined,
            reason: withheld('noisemakers'),
            // Button only, no key — so it outlasts every entry that has one.
            yieldRank: YIELD.ONLY_ROUTE,
          });
        }
        const mine = this.mineOrder(units);
        const mineLive = this.missionLock('mines') === null && mine.refusal === null;
        buttons.push({
          label: 'MINE',
          bound: 'mine',
          state: mine.layingS === undefined ? undefined : readyIn(mine.layingS),
          does: 'laid at the hull',
          hover: `MINE: lay a mine at the hull, armed in ${ORDNANCE.MINE.ARMING_S} s`,
          enabled: mineLive,
          active: false,
          action: () => this.commandLayMine(),
          refusal: this.missionLock('mines') ?? mine.refusal ?? undefined,
          reason: withheld('mines'),
          // A hull with a gun lays from its rack and ends its silence; a grown
          // magazine lays silently (`layMine`).
          ...(mineLive && breaks((u) => mine.ready.includes(u) && u.mines === undefined)
            ? { warn: SILENT_WARN, hover: 'MINE: laying a mine breaks silent running' }
            : {}),
          yieldRank: YIELD.SITUATIONAL,
        });
        // Where the charge is set, read before the press: the band it must
        // cross is what the order decides (docs/ui-ux.md §9, #1754). On a
        // contact, the depth `C` would set there (#1994).
        const charge = chargeOrder(units, this.chargeContact());
        const chargeLive = this.missionLock('depthCharges') === null && charge.refusal === null;
        buttons.push({
          label: 'CHARGE',
          bound: 'depthCharge',
          hover:
            'CHARGE: drop a charge into the band below  \u00b7  it goes off at the depth it is set to',
          // The wait in the depth's place while there is one, as DECOY has it.
          price:
            charge.depth === null || charge.coolingS !== undefined
              ? undefined
              : `${charge.depth.toLocaleString('en-US')} m ${BAND_LABEL[depthBandFor(charge.depth)]}`,
          state: charge.coolingS === undefined ? undefined : readyIn(charge.coolingS),
          enabled: chargeLive,
          active: false,
          // The press is on the card, where no contact is under the pointer.
          action: () => this.commandDepthCharge(),
          refusal: this.missionLock('depthCharges') ?? charge.refusal ?? undefined,
          reason: withheld('depthCharges'),
          // The drop is a discharge, as a shot is (`dropDepthCharge`).
          ...(chargeLive && breaks((u) => charge.ready.includes(u))
            ? {
                warn: SILENT_WARN,
                hover: `CHARGE breaks silent running  \u00b7  ${spike} on the hull that drops it`,
              }
            : {}),
          yieldRank: YIELD.SITUATIONAL,
        });
      }

      // The harvest throttle, where there is anything to harvest (#2585).
      const harvester = this.worksField() ? units.find((u) => u.throttle !== undefined) : undefined;
      if (harvester !== undefined) {
        buttons.push({
          label: THROTTLE_CODE,
          bound: 'throttle',
          state: THROTTLE_LABEL[harvester.throttle!],
          hover: 'THR: the harvest throttle, one rate on each press  \u00b7  faster is louder',
          enabled: true,
          active: harvester.throttle === HarvestThrottle.Overburden,
          action: () => this.commandCycleThrottle(),
          yieldRank: YIELD.SITUATIONAL,
        });
      }
      // A transport's hold: the button is the readout and the landing. Boarding
      // is a right-click on the transport with the hulls selected, because it
      // needs the one thing a button does not carry — which carrier.
      const transport = units.find((u) => u.hold !== undefined);
      if (transport !== undefined) {
        const { used, berths } = transport.hold!;
        buttons.push({
          label: `LAND ${used}/${berths}`,
          enabled: used > 0,
          active: false,
          does: 'unload here',
          reason: used > 0 ? undefined : 'hold is empty',
          hover: 'LAND: put every hull aboard into the water here',
          action: () => this.commandDisembark(),
          refusal: 'hold is empty: select hulls and right-click the transport to board',
          // No key and no gesture: this button is the only way to unload.
          yieldRank: YIELD.ONLY_ROUTE,
        });
      }
    } else {
      const roster = !this.baseShown()
        ? []
        : [
            StructureKind.Refinery,
            StructureKind.Foundry,
            StructureKind.SentinelTurret,
            StructureKind.VentTap,
            StructureKind.BioReactor,
            StructureKind.Slipway,
          ];
      const signature = FACTION_STRUCTURE[this.faction];
      if (signature !== undefined) roster.push(signature);
      const stockpile = this.stockpile();
      for (const kind of roster) {
        const stats = structureStatsFor(kind);
        const price = priceOf(stats);
        buttons.push({
          label: STRUCTURE_SHORT[kind],
          bound: this.buildKeyFor(kind),
          price: priceTag(price),
          enabled: affords(stockpile, price),
          active: false,
          action: () => this.armBuild(kind),
          hover: hoverLine(stats.name, price),
          refusal: shortfallLine(stats.name, stockpile, price) ?? undefined,
        });
      }
    }

    if (this.selected.size > 0) {
      buttons.push({
        label: 'deselect',
        cross: true,
        hover: 'Clear the selection',
        enabled: true,
        active: false,
        action: () => {
          this.selected.clear();
          this.onSelectionChanged();
        },
        yieldRank: YIELD.DESELECT,
      });
    }
    return buttons;
  }

  /**
   * The build keys as currently bound, for the hint bar.
   *
   * Read from the table rather than written as `R/F/T/B`, because a hint that
   * names a key the player has moved is worse than no hint: §7 rules out the
   * silent refusal, and a *confidently wrong* instruction is the same failure
   * wearing a better coat.
   */
  private buildKeyHint(): string {
    const codes = !this.baseShown()
      ? []
      : [
          this.bindings.buildRefinery,
          this.bindings.buildFoundry,
          this.bindings.buildTurret,
          this.bindings.buildVentTap,
        ];
    if (FACTION_STRUCTURE[this.faction] !== undefined) codes.push(this.bindings.buildSignature);
    return codes.map((code) => keyLabel(code).toUpperCase()).join('/');
  }

  /** The action whose key arms `kind`, or undefined for one with no key (§9). */
  private buildKeyFor(kind: StructureKind): BindableAction | undefined {
    if (kind === FACTION_STRUCTURE[this.faction]) return 'buildSignature';
    return (Object.keys(BUILD_ACTION_KIND) as BindableAction[]).find(
      (action) => BUILD_ACTION_KIND[action] === kind
    );
  }

  /**
   * The key an action is bound to, as the hint bar names it. Read off the live
   * bindings like the build keys above, because every key in §9's table is a
   * default, not a fact: the bar named the defaults, and on the one-handed
   * layout told the player `X stop` where `X` lays a mine (#1340).
   */
  private keyHint(action: BindableAction): string {
    return keyLabel(this.bindings[action]).toUpperCase();
  }

  /**
   * A pooled header label for a console block, in the display voice.
   *
   * Pooled like the button labels for the same reason: the block set changes
   * with the width (see `consoleBlocks`), so building a Text per frame would
   * churn the scene graph every resize.
   */
  private blockTitle(index: number): Text {
    let text = this.blockTitles[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: {
          fontFamily: DRESS.fontDisplay,
          fontWeight: DRESS.displayWeight,
          fontSize: 13,
          letterSpacing: this.kit.titleSpacing,
          fill: CHROME.title,
        },
      });
      this.blockTitles.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  /**
   * The console's blocks: a plate each, with the cyan header band the plate VI
   * card's rule 3 asks for.
   *
   * Drawn quiet — the section's inactive state, which keeps the glass and drops
   * the halo. The console's own plate already carries one halo along its top
   * edge, and the glow recipe forbids halos stacking on neighbours: five more
   * would be the bloom-everything failure the recipe names, on the one panel
   * where five of them touch.
   */
  private paintConsoleBlocks(g: Graphics): void {
    const blocks = this.consoleBlocks();
    const slots: Array<[{ x: number; w: number } | undefined, string]> = [
      [blocks.scope, 'SCOPE'],
      [blocks.section, 'SECTION'],
      [blocks.selection, 'SELECTION'],
      [blocks.fleet, 'FLEET'],
      [blocks.commands, 'COMMANDS'],
      [blocks.production, 'PRODUCTION'],
    ];
    let shown = 0;
    for (const [slot, title] of slots) {
      if (slot === undefined) continue;
      // Under the glass the scope is a round glass of its own with no title
      // (docs/ui-ux.md §5, #2182): its bezel round the map is all it draws.
      if (title === 'SCOPE' && this.scopeDisc() !== null) {
        const scope = this.minimapRect();
        this.kit.bezel(g, { x: scope.x, y: scope.y, w: scope.size, h: scope.size });
        continue;
      }
      // The title first, since a dress may shape its header round the word:
      // the Consortium's cartouche and the Directorate's title plate are cut
      // to its drawn width. The command card has none: its head is its tabs
      // (`layoutCommandBar`), and the one that is lit says what stands under it.
      const label = title === 'COMMANDS' ? null : this.blockTitle(shown++);
      if (label !== null) {
        label.visible = true;
        label.text = title;
        label.style.fill = CHROME.title;
        label.position.set(slot.x + this.kit.titleAt.x, blocks.y + this.kit.titleAt.y);
      }
      this.kit.panel(
        g,
        { x: slot.x, y: blocks.y, w: slot.w, h: blocks.h },
        {
          // The frames rule no line under the fleet card's title: its first
          // row of keys stands 20 under the title, where the rule would be.
          headerH: title === 'FLEET' && DRESS.glass !== null ? undefined : this.kit.headH,
          quiet: true,
          titleW: label?.width,
          // docs/ui-ux.md §12.5: the selection and command cards' rules take the
          // navy's console accent, the legend for the doctrine marks drawn in
          // the same ink. Every other block keeps its dress's own rule.
          rule:
            title === 'SELECTION' || title === 'COMMANDS'
              ? FACTION_PALETTE[this.faction].consoleAccent
              : undefined,
        }
      );
      // An instrument's frame is its dress's (§12.5): the scope and the
      // section stand in a bezel drawn round the square they already hold.
      if (title === 'SCOPE') {
        const scope = this.minimapRect();
        this.kit.bezel(g, { x: scope.x, y: scope.y, w: scope.size, h: scope.size });
      }
      if (title === 'SECTION') {
        const section = this.sectionRect();
        if (section !== null) {
          this.kit.bezel(g, { x: section.x, y: section.y, w: section.size, h: section.size });
        }
      }
      if (title === 'PRODUCTION') this.paintProduction(g, slot, blocks.y);
      if (title === 'FLEET') this.paintFleet(g, slot, blocks.y);
    }
    if (blocks.production === undefined) {
      for (const text of this.productionTexts) text.visible = false;
      this.yardButtons = [];
      this.yardSignature = '';
    }
    if (blocks.fleet === undefined) {
      for (const text of this.fleetTexts) text.visible = false;
      // A dropped block takes its controls with it: a press on the bare glass
      // where it stood is the console's, and recalls nothing.
      this.fleetButtons = [];
      this.fleetSignature = '';
    }
    for (let i = shown; i < this.blockTitles.length; i++) this.blockTitles[i]!.visible = false;
  }

  /**
   * What a yard's line is doing (docs/ui-ux.md §12.5, "The production card").
   *
   * One line a yard: `sim/systems/production.ts` works a single queue, and a
   * refit takes the line in place of a hull, so what was queued waits behind
   * it. A yard still going up can run no line, and one in a mission that
   * withholds building has none to run, which is not idleness. The estimate is honest about the
   * one thing that makes it slip: a starved line runs at the Thermal Draw's
   * satisfaction (docs/economy.md §2), so the seconds left are divided by it.
   */
  private yardLine(yard: OwnStructure): YardLine {
    const rate = Math.max(0.05, this.drawReport.satisfaction);
    const left = (totalS: number, done: number): number => ((1 - done) * totalS) / rate;
    if (yard.buildProgress < 1) {
      return { does: 'rising', progress: yard.buildProgress, waiting: yard.queue };
    }
    if (yard.refit !== undefined) {
      const { kind, progress } = yard.refit;
      return {
        does: 'fitting',
        subject: REFIT_STATS[kind].name.toUpperCase(),
        code: REFIT_SHORT[kind],
        progress,
        leftS: left(refitLineTimeS(kind, this.faction), progress),
        waiting: yard.queue,
      };
    }
    const kind = yard.queue[0];
    if (kind === undefined) {
      const locked = this.missionLock('construction') !== null || !this.baseShown();
      return { does: locked ? 'withheld' : 'idle', progress: 0, waiting: [] };
    }
    return {
      does: 'building',
      subject: statsFor(kind).name.toUpperCase(),
      code: UNIT_SHORT[kind],
      progress: yard.queueProgress,
      leftS: left(statsFor(kind).buildTimeS, yard.queueProgress),
      waiting: yard.queue.slice(1),
    };
  }

  /**
   * The production card as the glass frames draw it — docs/ui-ux.md §12.5,
   * "The production card" (#2182): one row a yard, permanently on screen, and
   * where the block is wide enough what production runs on in a column.
   *
   * This is the console's whole argument in one panel. Production used to live
   * behind the UNITS tab, so a commander had to go and look to find out whether
   * anything was being built at all; here it is a fact the screen carries. A
   * line that could be running and is not says so rather than being left out,
   * because an idle line is the thing worth noticing, and more yards than rows
   * are counted in the last one rather than dropped.
   */
  private paintProduction(g: Graphics, slot: { x: number; w: number }, y: number): void {
    let used = 0;
    /** A pooled word with its middle at `mid`, from `x` by `align`; its width. */
    const word = (
      t: string,
      x: number,
      mid: number,
      look: WordLook,
      align: 'left' | 'right' = 'left',
      room?: number,
      floor = 10
    ): number => {
      const node = this.productionText(used++);
      node.visible = true;
      node.text = t;
      if (room === undefined) this.setLook(node, look);
      else this.setFitted(node, look, room, floor);
      const at = align === 'left' ? x : x - node.width;
      node.position.set(Math.round(at), Math.round(mid - node.height / 2));
      return node.width;
    };
    const done = (): void => {
      for (let i = used; i < this.productionTexts.length; i++) {
        this.productionTexts[i]!.visible = false;
      }
    };
    // Every row and figure waits for the room's first word (§2): an empty
    // `structures` before it is nothing heard, not a commander with no yard.
    if (!this.heard) {
      this.yardButtons = [];
      this.yardSignature = '';
      done();
      return;
    }

    const words = slot.w >= PROD.words;
    const canBuild = this.baseShown();
    const side = canBuild && slot.w >= PROD.column;
    const left = slot.x + PROD.margin;
    const rowW = side ? PROD.rowW : slot.w - PROD.margin * 2;
    const right = left + rowW - PROD.right;
    const yards = this.structures
      .filter((st) => PRODUCTION_LINES.includes(st.kind))
      .sort(
        (a, b) => PRODUCTION_LINES.indexOf(a.kind) - PRODUCTION_LINES.indexOf(b.kind) || a.id - b.id
      );
    const lines = yards.map((yard) => this.yardLine(yard));
    const runs = (line: YardLine): boolean => line.leftS !== undefined;

    const running = lines.filter(runs).length;
    if (yards.length > 0) {
      word(
        words ? `${running} YARD${running === 1 ? '' : 'S'} RUNNING` : `${running} RUNNING`,
        Math.floor(slot.x + slot.w - this.kit.titleAt.x),
        y + this.kit.titleAt.y + CARD.group,
        { face: 'body', size: 12, fill: CHROME.textDim, spacing: 0.72 },
        'right'
      );
    }

    const rowTop = (row: number): number => y + PROD.top + row * PROD.pitch;
    const nameLook = (fill: number): WordLook => ({
      face: 'body',
      size: 13,
      weight: '600',
      spacing: 0.78,
      fill,
    });
    const small = (fill: number, italic = false): WordLook => ({
      face: 'body',
      size: 12,
      fill,
      italic,
    });
    const head = (icon: StripIcon | null, name: string, top: number, off = false): number => {
      const ink = off ? this.kit.keyInk({ active: false, enabled: false }) : CHROME.textDim;
      const { x, top: down, size } = PROD.icon;
      if (icon !== null) drawStripIcon(g, icon, left + x, top + down, size, ink);
      const w = word(name, left + PROD.text, top + PROD.upper, nameLook(off ? ink : CHROME.text));
      return Math.max(left + PROD.does, left + PROD.text + w + 10);
    };
    const time = (leftS: number, top: number): void => {
      const slow = this.drawReport.satisfaction < 1;
      word(
        clockLeft(leftS),
        right,
        top + PROD.time.mid,
        { face: 'data', size: PROD.time.px, fill: slow ? UI.threat : CHROME.text },
        'right',
        PROD.time.room,
        PROD.time.floor
      );
    };

    const row = (yard: OwnStructure, line: YardLine, top: number): void => {
      this.kit.chip(g, { x: left, y: top, w: rowW, h: PROD.h }, true, null);
      const at = head(YARD_ICON[yard.kind] ?? 'structure', this.yardName(yard.kind), top);
      const room = right - PROD.time.room - at;
      if (line.subject !== undefined) {
        const verb = words ? word(`${line.does} `, at, top + PROD.small, small(CHROME.textDim)) : 0;
        word(
          words ? line.subject : line.code!,
          at + verb,
          top + PROD.small,
          small(CHROME.text),
          'left',
          room - verb
        );
        time(line.leftS!, top);
      } else {
        const rising = line.does === 'rising';
        const says = !rising ? line.does : words ? 'under construction' : 'going up';
        word(says, at, top + PROD.small, small(CHROME.textDim, true), 'left', room);
        word(
          rising ? `${Math.floor(line.progress * 100)}%` : '\u2014',
          right,
          top + PROD.small,
          { face: 'body', size: 14, fill: CHROME.textDim },
          'right'
        );
      }
      const barW = words ? PROD.bar.words : PROD.bar.codes;
      const { top: down, h } = PROD.bar;
      const bx = left + PROD.text;
      this.kit.track(g, { x: bx, y: top + down, w: barW, h });
      const filled = barW * Math.max(0, Math.min(1, line.progress));
      if (filled > 0) {
        g.roundRect(bx, top + down, filled, h, Math.min(h, filled) / 2).fill({
          color: UI.friendly,
        });
        if (filled > 4) {
          g.rect(bx + 2, top + down + 1, filled - 4, 1).fill({ color: 0xffffff, alpha: 0.35 });
        }
      }
      if (line.waiting.length > 0) this.paintQueue(g, line.waiting, left, right, top, words, word);
    };

    const over = yards.length > PROD.rows;
    const alone = over ? PROD.rows - 1 : yards.length;
    for (let i = 0; i < alone; i++) row(yards[i]!, lines[i]!, rowTop(i));
    const rest = yards.slice(alone);
    if (over) {
      const top = rowTop(alone);
      const others = lines.slice(alone);
      this.kit.chip(g, { x: left, y: top, w: rowW, h: PROD.h }, true, null);
      head(null, `+${rest.length} YARDS`, top);
      const count = (does: (line: YardLine) => boolean, says: string): string | null => {
        const n = others.filter(does).length;
        return n === 0 ? null : `${n} ${says}`;
      };
      const says = [
        count(runs, 'running'),
        count((line) => line.does === 'idle', 'idle'),
        count((line) => line.does === 'withheld', 'withheld'),
        count((line) => line.does === 'rising', words ? 'under construction' : 'going up'),
      ];
      word(
        says.filter((each) => each !== null).join(', '),
        left + PROD.text,
        top + PROD.lower,
        small(CHROME.textDim),
        'left',
        right - left - PROD.text
      );
      const soonest = Math.min(...others.map((line) => line.leftS ?? Infinity));
      if (soonest !== Infinity) time(soonest, top);
    } else if (canBuild) {
      // The kinds of yard not standing take the rows left over, bare: what a
      // commander has not built is not a control and not a fault.
      const absent = PRODUCTION_LINES.filter((kind) => !yards.some((st) => st.kind === kind));
      const off = this.kit.keyInk({ active: false, enabled: false });
      absent.slice(0, PROD.rows - alone).forEach((kind, i) => {
        const top = rowTop(alone + i);
        const at = head(YARD_ICON[kind] ?? 'structure', this.yardName(kind), top, true);
        word('not built', at, top + PROD.small, small(off, true));
      });
    } else if (yards.length === 0) {
      const top = rowTop(0);
      this.kit.chip(g, { x: left, y: top, w: rowW, h: PROD.h }, false, null);
      word('NO YARD', left + PROD.icon.x, top + PROD.h / 2, small(CHROME.textDim));
    }
    if (side) this.paintProductionSide(g, slot, y, yards, word);
    done();

    const signature = [left, rowW, y, canBuild, this.snapshotSeq].join('|');
    if (signature === this.yardSignature) return;
    this.yardSignature = signature;
    const take = (yard: OwnStructure): void => {
      // An armed placement holds the command card on CANCEL, and this press asks
      // for the yard's page.
      this.pendingBuild = null;
      this.selected.clear();
      this.selected.add(yard.id);
      this.onSelectionChanged();
    };
    const box = (i: number) => ({ x: left, y: rowTop(i), w: rowW, h: PROD.h });
    this.yardButtons = yards.slice(0, alone).map((yard, i) => ({
      ...box(i),
      label: this.yardName(yard.kind),
      enabled: true,
      active: false,
      // Its page is the command card's, which a mission that withholds building
      // keeps on the squad (`shownTab`).
      hover: canBuild
        ? `${this.yardName(yard.kind)}: press to select it and open its page  \u00b7  ` +
          `then right-click the water to rally what it launches`
        : `${this.yardName(yard.kind)}: press to select it`,
      action: () => take(yard),
    }));
    if (over) {
      this.yardButtons.push({
        ...box(alone),
        label: `+${rest.length} YARDS`,
        enabled: true,
        active: false,
        hover: `${rest.length} more yards: press to select each in turn`,
        action: () => {
          const last = rest.findIndex((yard) => yard.id === this.lastYardTaken);
          const next = rest[(last + 1) % rest.length]!;
          this.lastYardTaken = next.id;
          take(next);
        },
      });
    }
  }

  /** A yard's name as the card prints it. */
  private yardName(kind: StructureKind): string {
    return structureStatsFor(kind).name.toUpperCase();
  }

  /**
   * What waits behind a line, each class once in the order it is first made:
   * whole names while all of them fit, or else codes, and past the row's room a
   * count of the hulls left out (docs/ui-ux.md §12.5).
   */
  private paintQueue(
    g: Graphics,
    waiting: readonly UnitKind[],
    left: number,
    right: number,
    top: number,
    words: boolean,
    word: (t: string, x: number, mid: number, look: WordLook) => number
  ): void {
    const { word: wordX, from, codesFrom, h, padX, gap } = PROD.queue;
    const counts = new Map<UnitKind, number>();
    for (const kind of waiting) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    const look: WordLook = {
      face: 'body',
      size: 12,
      weight: '600',
      spacing: 0.6,
      fill: CHROME.chip,
    };
    if (words) {
      word('queue', left + wordX, top + PROD.lower, {
        face: 'body',
        size: 12,
        fill: CHROME.textDim,
        italic: true,
      });
    }
    const start = left + (words ? from : codesFrom);
    const label = (kind: UnitKind, n: number, whole: boolean): string =>
      (whole ? statsFor(kind).name.toUpperCase() : UNIT_SHORT[kind]) + (n > 1 ? ` \u00d7${n}` : '');
    // Measured once per capsule and face: the bar is painted every frame.
    const held = this.capsuleWidths;
    const faces = `${DRESS.fontBody}|${this.faceEpoch}`;
    if (held.faces !== faces) {
      held.faces = faces;
      held.style = new TextStyle({
        fontFamily: DRESS.fontBody,
        fontSize: look.size,
        fontWeight: look.weight,
        letterSpacing: look.spacing,
      });
      held.at.clear();
    }
    const width = (t: string): number => {
      let w = held.at.get(t);
      if (w === undefined) {
        w = Math.ceil(CanvasTextMetrics.measureText(t, held.style!).width) + padX * 2;
        held.at.set(t, w);
      }
      return w;
    };
    const entries = [...counts];
    const fits = (all: string[]): boolean =>
      start + all.reduce((sum, t) => sum + width(t) + gap, -gap) <= right;
    let shown = entries.map(([kind, n]) => label(kind, n, true));
    if (!words || !fits(shown)) {
      const codes = entries.map(([kind, n]) => label(kind, n, false));
      let keep = codes.length;
      shown = codes;
      while (keep > 0 && !fits(shown)) {
        keep--;
        const hidden = entries.slice(keep).reduce((sum, [, n]) => sum + n, 0);
        shown = [...codes.slice(0, keep), `+${hidden}`];
      }
    }
    let x = start;
    for (const t of shown) {
      const w = width(t);
      const cy = top + PROD.lower - h / 2;
      g.roundRect(x, cy, w, h, h / 2).fill(TAG_WELL);
      g.roundRect(x + 0.5, cy + 0.5, w - 1, h - 1, h / 2).stroke({
        width: 1,
        color: CHROME.frame,
        alpha: 0.2,
      });
      word(t, x + padX, top + PROD.lower, look);
      x += w + gap;
    }
  }

  /** What production runs on, in the column at the rows' right (§12.5). */
  private paintProductionSide(
    g: Graphics,
    slot: { x: number; w: number },
    y: number,
    yards: readonly OwnStructure[],
    word: (
      t: string,
      x: number,
      mid: number,
      look: WordLook,
      align?: 'left' | 'right',
      room?: number
    ) => number
  ): void {
    const { hair, x: from, top, pitch, icon, text, value, right } = PROD.side;
    const x = slot.x + PROD.rowW + from;
    g.rect(slot.x + PROD.rowW + hair, y + top - 1, 1, PROD.pitch * PROD.rows - 10).fill({
      color: CHROME.frame,
      alpha: 0.18,
    });
    const { used, granted } = this.berths;
    const queued = yards.reduce((sum, yard) => sum + yard.queue.length, 0);
    const berths = `${used} / ${granted}`;
    const { capacity, demand, satisfaction } = this.drawReport;
    const draw = `${Math.round(capacity)} / ${Math.round(demand)}`;
    const short = satisfaction < 1;
    const items: Array<[StripIcon, string, string, number]> = [
      [
        'berths',
        'BERTHS',
        used >= granted
          ? `${berths} \u2014 full`
          : queued > 0
            ? `${berths} \u2014 ${queued} queued`
            : berths,
        CHROME.text,
      ],
      [
        'draw',
        'DRAW',
        short ? `${draw} short, lines at ${Math.round(satisfaction * 100)}%` : `${draw} covered`,
        short ? UI.threat : CHROME.text,
      ],
      [
        'crystal',
        'CRYSTAL',
        this.crystal >= 1
          ? `${Math.floor(this.crystal).toLocaleString('en-US')} banked`
          : 'none banked',
        CHROME.text,
      ],
      ['rally', 'RALLY', this.rallyWords(yards), CHROME.text],
    ];
    items.forEach(([mark, name, says, ink], i) => {
      const at = y + top + i * pitch;
      drawStripIcon(g, mark, x, at + 1, icon, CHROME.textDim);
      word(name, x + text, at + 6, {
        face: 'body',
        size: 12,
        spacing: 0.96,
        fill: CHROME.textDim,
      });
      word(
        says,
        x + text,
        at + value + 6.5,
        { face: 'body', size: 13, fill: ink },
        'left',
        slot.x + slot.w - right - x - text
      );
    });
  }

  /**
   * Where the selected yard sends what it launches, by how far and which way
   * from it, since a point in the water has no name to give; with no yard in
   * hand, how many have a rally point set. Of several it is the one selected
   * last, as it is for the page a selection opens (`onSelectionChanged`).
   */
  private rallyWords(yards: readonly OwnStructure[]): string {
    let yard: OwnStructure | undefined;
    for (const id of this.selected) yard = yards.find((each) => each.id === id) ?? yard;
    if (yard === undefined) {
      const set = yards.filter((each) => each.rally !== undefined).length;
      return set === 0
        ? 'none set'
        : `${set} of ${yards.length} yard${yards.length === 1 ? '' : 's'}`;
    }
    if (yard.rally === undefined) return 'none set';
    const dx = yard.rally.x - yard.x;
    const dy = yard.rally.y - yard.y;
    const bearing = (Math.round((Math.atan2(dx, -dy) * 180) / Math.PI) + 360) % 360;
    const far = Math.round(Math.hypot(dx, dy) / 10) * 10;
    return `${far.toLocaleString('en-US')} m at ${String(bearing).padStart(3, '0')}\u00b0`;
  }

  /**
   * The fleet card as the glass frames draw it — docs/ui-ux.md §12.5, "The
   * fleet card" (#2182): the census in the title row, then three rows of
   * controls a console row tall. The hulls in hand, the lead and then the next or
   * the rest; the control groups 1 to 5; and the hulls that wait on their
   * commander. Each part that acts is a control, so the keys are the pointer's route
   * beside the digits §9 keeps fixed, and the idle row is the press that goes
   * to a stalled Harvester.
   *
   * All of it is own force. The census counts hulls and structures the player
   * owns: a hostile total here would be docs/ui-ux.md §10.5's maphack in a
   * numeral — the map-wide count that opaque contact handles exist to
   * withhold, handed over in a friendlier font — so the card never reads
   * `this.tracked` and never will.
   */
  private paintFleet(g: Graphics, slot: { x: number; w: number }, y: number): void {
    const left = slot.x + FLEET.margin;
    const inner = slot.w - FLEET.margin * 2;
    const p = y + this.kit.titleAt.y;
    const H = FLEET.h;
    const held = this.selectedUnits();

    let label = 0;
    /** A pooled word in `face` at `size`, its middle at `mid`, from `x` by `align`. */
    const word = (
      t: string,
      x: number,
      mid: number,
      look: WordLook,
      align: 'left' | 'centre' | 'right' = 'left'
    ): Text => {
      const node = this.fleetText(label++);
      node.visible = true;
      this.setLook(node, look);
      node.text = t;
      const at = align === 'left' ? x : align === 'centre' ? x - node.width / 2 : x - node.width;
      node.position.set(Math.round(at), Math.round(mid - node.height / 2));
      return node;
    };
    /** The frames' hull bar: a dark well, the share in `fill`, a glint along its top. */
    const bar = (bx: number, by: number, bw: number, share: number, fill: number): void => {
      const bh = FLEET.chip.bar.h;
      g.roundRect(bx, by, bw, bh, bh / 2).fill({ color: 0x000000, alpha: 0.45 });
      const filled = bw * Math.max(0, Math.min(1, share));
      if (filled > 0) {
        g.roundRect(bx, by, filled, bh, Math.min(bh, filled) / 2).fill({ color: fill });
        if (filled > 4)
          g.rect(bx + 2, by + 1, filled - 4, 1).fill({ color: 0xffffff, alpha: 0.35 });
      }
    };

    // The title row: the census at the title's right, held back until the
    // room has said how many there are (`heard`): an empty `units` before the
    // first snapshot is nothing heard, not no fleet (§2).
    if (this.heard) {
      const hulls = this.units.length;
      const built = this.structures.length;
      word(
        `${hulls} HULL${hulls === 1 ? '' : 'S'} \u00b7 ${built} STRUCTURE${built === 1 ? '' : 'S'}`,
        Math.floor(slot.x + slot.w - this.kit.titleAt.x),
        p + FLEET.census,
        { face: 'body', size: 12, fill: CHROME.textDim, spacing: 0.24 },
        'right'
      );
    }

    // The hulls in hand: the lead, then the next, or the rest counted.
    const rowHulls = p + FLEET.rows.hulls;
    const cw = (inner - FLEET.chip.gap) / 2;
    const hullChip = (cx: number, hulls: readonly OwnUnit[], words: string, live = true): void => {
      this.kit.chip(g, { x: cx, y: rowHulls, w: cw, h: H }, live, null);
      const c = FLEET.chip;
      drawStripIcon(g, 'hull', cx + c.icon.x, rowHulls + c.icon.top, c.icon.size, CHROME.textDim);
      word(words, cx + c.word.x, rowHulls + c.word.mid, {
        face: 'body',
        size: c.word.size,
        weight: '600',
        spacing: 0.78,
        fill: CHROME.text,
      });
      let hp = 0;
      let maxHp = 0;
      for (const hull of hulls) {
        hp += hull.hp;
        maxHp += hull.maxHp;
      }
      const share = maxHp > 0 ? hp / maxHp : 0;
      bar(
        cx + c.bar.x,
        rowHulls + c.bar.top,
        cw - c.bar.x - c.bar.right,
        share,
        share < 0.5 ? UI.threat : UI.friendly
      );
      // `S` while the hull runs silent, or every one of the rest does.
      if (hulls.every((hull) => hull.silentRunning)) {
        const badge = word('S', 0, rowHulls + c.badge.mid, {
          face: 'data',
          size: 12,
          weight: '600',
          fill: CHROME.tells,
        });
        const bw = Math.ceil(badge.width) + c.badge.padX * 2;
        const bx = cx + cw - c.badge.right - bw;
        const by = rowHulls + c.badge.mid - c.badge.h / 2;
        g.roundRect(bx, by, bw, c.badge.h, 5).fill({ color: CHROME.tells, alpha: 0.1 });
        badge.position.x = Math.round(bx + c.badge.padX);
      }
    };
    if (held.length === 0) {
      this.kit.chip(g, { x: left, y: rowHulls, w: inner, h: H }, false, null);
      word('NO HULL SELECTED', left + FLEET.idle.x, rowHulls + FLEET.idle.mid, {
        face: 'body',
        size: 12,
        spacing: 0.24,
        fill: CHROME.textDim,
      });
    } else {
      const lead = held[0]!;
      hullChip(left, [lead], UNIT_SHORT[lead.kind]);
      const second = left + cw + FLEET.chip.gap;
      if (held.length === 1) {
        this.kit.chip(g, { x: second, y: rowHulls, w: cw, h: H }, false, null);
      } else if (held.length === 2) {
        hullChip(second, [held[1]!], UNIT_SHORT[held[1]!.kind]);
      } else {
        // No control, so it is drawn as the wells are and not as a key.
        hullChip(second, held.slice(1), `+${held.length - 1}`, false);
      }
    }

    // The control groups, 1 to 5: 6 to 9 are reachable by key and are left
    // off rather than shrunk below the floor to fit.
    const rowGroups = p + FLEET.rows.groups;
    const kw = (inner - FLEET.key.gap * (FLEET.key.count - 1)) / FLEET.key.count;
    const groupSizes: number[] = [];
    for (let i = 0; i < FLEET.key.count; i++) {
      const key = i + 1;
      // The living: a key live over a sunk group would answer a press with
      // nothing (§7), and the group forgets its dead only when it is recalled.
      const members = this.livingGroup(key).length;
      groupSizes.push(members);
      const kx = left + i * (kw + FLEET.key.gap);
      this.kit.chip(g, { x: kx, y: rowGroups, w: kw, h: H }, members > 0, null);
      word(
        String(key),
        kx + kw / 2,
        rowGroups + FLEET.key.digit.mid,
        {
          face: 'data',
          size: FLEET.key.digit.px,
          fill: members > 0 ? CHROME.text : CHROME.textDim,
        },
        'centre'
      );
      word(
        members > 0 ? `\u00d7${members}` : '\u2013',
        kx + kw / 2,
        rowGroups + FLEET.key.tally,
        { face: 'data', size: 12, fill: CHROME.textDim },
        'centre'
      );
    }

    // The hulls that wait on their commander: a Harvester the server reports
    // idle, mined out or without a yard (§5's idle notice). Its words wait for
    // the first snapshot, as the census does.
    const rowIdle = p + FLEET.rows.idle;
    const waiting = this.heard ? this.units.filter((unit) => unit.idle !== undefined).length : 0;
    const idleBox = { x: left, y: rowIdle, w: inner, h: H };
    if (waiting > 0) {
      const state = { active: true, enabled: true, armed: true };
      this.kit.key(g, idleBox, state);
      word(`IDLE \u2014 ${waiting} WAITING`, left + FLEET.idle.x, rowIdle + FLEET.idle.mid, {
        face: 'body',
        size: 12,
        weight: '600',
        spacing: 0.24,
        fill: this.kit.keyInk(state),
        // It waits on the player, so its words are lit as the strip's alert is.
        lit: true,
      });
    } else {
      this.kit.chip(g, idleBox, false, null);
      if (this.heard) {
        word('IDLE \u2014 NONE', left + FLEET.idle.x, rowIdle + FLEET.idle.mid, {
          face: 'body',
          size: 12,
          spacing: 0.24,
          fill: CHROME.textDim,
        });
      }
    }

    for (let i = label; i < this.fleetTexts.length; i++) this.fleetTexts[i]!.visible = false;

    // The controls, rebuilt only when what they act on has changed.
    const signature = [
      slot.x,
      slot.w,
      p,
      this.selectionSeq,
      this.snapshotSeq,
      groupSizes.join(','),
      waiting,
    ].join('|');
    if (signature === this.fleetSignature) return;
    this.fleetSignature = signature;
    const buttons: BarButton[] = [];
    if (held.length > 0) {
      const alone = (unit: OwnUnit, x: number): void => {
        const name = statsFor(unit.kind).name;
        buttons.push({
          x,
          y: rowHulls,
          w: cw,
          h: H,
          label: UNIT_SHORT[unit.kind],
          enabled: true,
          active: false,
          hover: `${name}: press to select it alone`,
          action: () => {
            this.selected.clear();
            this.selected.add(unit.id);
            this.onSelectionChanged();
          },
        });
      };
      alone(held[0]!, left);
      // The rest's chip is a well: which of them a press would take is
      // nothing the chip says.
      if (held.length === 2) alone(held[1]!, left + cw + FLEET.chip.gap);
    }
    groupSizes.forEach((members, i) => {
      const key = i + 1;
      // The hint line says how to fill an empty key at rest and on a press.
      const says =
        members > 0
          ? `Group ${key}: press to select ${members === 1 ? 'the one in it' : `its ${members}`}, twice to go to ${members === 1 ? 'it' : 'them'}`
          : `Group ${key} is empty: Ctrl and ${key} put the selection in it`;
      buttons.push({
        x: left + i * (kw + FLEET.key.gap),
        y: rowGroups,
        w: kw,
        h: H,
        label: String(key),
        enabled: members > 0,
        active: false,
        hover: says,
        refusal: members > 0 ? undefined : says,
        action: () => this.controlGroup(key, false),
      });
    });
    if (waiting > 0) {
      buttons.push({
        ...idleBox,
        label: 'IDLE',
        enabled: true,
        active: true,
        armed: true,
        hover: 'Press to select the next waiting Harvester and go to it',
        action: () => this.takeNextIdle(),
      });
    }
    this.fleetButtons = buttons;
  }

  /**
   * The idle row's press: the next Harvester that waits on its commander, in
   * hand alone and centred on, round them all in turn (docs/ui-ux.md §12.5).
   * By id, so the round goes on from the last one taken whether or not that
   * one has gone back to work since.
   */
  private takeNextIdle(): void {
    const waiting = this.units
      .filter((unit) => unit.idle !== undefined)
      .sort((a, b) => a.id - b.id);
    const next = waiting.find((unit) => unit.id > this.lastIdleTaken) ?? waiting[0];
    if (next === undefined) return;
    this.lastIdleTaken = next.id;
    this.selected.clear();
    this.selected.add(next.id);
    this.onSelectionChanged();
    this.centreOnSelection(true);
  }

  /**
   * Pooled, for the same reason the button labels are — see `blockTitle`. Its
   * face, size and ink are set where it is drawn (`paintFleet`).
   */
  private fleetText(index: number): Text {
    let text = this.fleetTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: 12, fill: CHROME.text },
      });
      this.fleetTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  /** Pooled, for the same reason the button labels are — see `blockTitle`. */
  private productionText(index: number): Text {
    let text = this.productionTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: 12, letterSpacing: 1, fill: CHROME.text },
      });
      this.productionTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  private barText(index: number): Text {
    let text = this.barTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: KEY.line.px, fill: CHROME.text },
      });
      this.barTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  private barPriceText(index: number): Text {
    let text = this.barPriceTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: KEY.line.px, fill: CHROME.textDim },
      });
      this.barPriceTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  private barCapText(index: number): Text {
    let text = this.barCapTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: KEY.cap.px, fill: CHROME.textDim },
      });
      this.barCapTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  /** Sets a pooled word's look. Each is a re-render, so set only on a change. */
  private setLook(node: Text, look: WordLook): void {
    const style = node.style;
    const title = look.face === 'title';
    const family = title
      ? DRESS.fontDisplay
      : look.face === 'body'
        ? DRESS.fontBody
        : DRESS.fontData;
    if (style.fontFamily !== family) style.fontFamily = family;
    if (style.fontSize !== look.size) style.fontSize = look.size;
    const weight = title ? DRESS.displayWeight : (look.weight ?? '400');
    if (style.fontWeight !== weight) style.fontWeight = weight;
    const spacing = look.spacing ?? 0;
    if (style.letterSpacing !== spacing) style.letterSpacing = spacing;
    const slant = look.italic === true ? 'italic' : 'normal';
    if (style.fontStyle !== slant) style.fontStyle = slant;
    if (style.fill !== look.fill) style.fill = look.fill;
    // Asked of every word, since a pooled one that was lit may say another.
    this.glowText(node, look.lit === true ? look.fill : null, STRIP.glow.alert);
  }

  private drawCommandBar(): void {
    const g = this.barGraphics;
    g.clear();

    const screenWidth = this.hudWidth();
    const barY = this.hudHeight() - CONSOLE_HEIGHT;
    this.kit.band(
      this.hudGraphics,
      { x: -1, y: barY, w: screenWidth + 2, h: CONSOLE_HEIGHT },
      'top'
    );
    this.paintConsoleBlocks(this.hudGraphics);

    // Everything the model and its layout read, as one string. Same string,
    // same bar: the buttons are painted from the cached layout and nothing
    // is rebuilt (#432).
    const signature = [
      this.shownTab,
      this.activePage,
      this.pendingBuild,
      this.pendingAttackMove,
      this.snapshotSeq,
      this.selectionSeq,
      // The aimed contact moves CHARGE's line and its grey (#1994). Asked only
      // with a selection, since only a squad card carries CHARGE.
      this.selected.size > 0 ? (this.chargeContact()?.id ?? -1) : -1,
      // The locks themselves, not their count: a cell carries its lock's words
      // as its refusal, and one lock swapped for another kept the count and
      // the old words until the next snapshot rebuilt the bar (#1721).
      this.missionLocks.map((lock) => `${lock.ability}:${lock.reason}`).join(','),
      // SILENT's line says what the fleet's own noise does to its hearing.
      this.peakSig,
      this.fleetSilent,
      // Its navy's own yard, whose cell a seat re-assigned before the first
      // snapshot has nothing else here to move.
      this.faction,
      // The tabs are as wide as their words, in the face that is drawn.
      DRESS.name,
      this.faceEpoch,
      screenWidth,
      barY,
    ].join('|');
    if (signature !== this.barSignature) {
      this.barSignature = signature;
      this.barLayout = this.layoutCommandBar();
    }
    this.barButtons = this.barLayout;
    this.paintCommandBar(g);
  }

  /** The bar's buttons, placed: the card's cells, its tabs, and the menu door. */
  private layoutCommandBar(): BarButton[] {
    // The tabs. 'squad' only exists while units are selected, and 'build' and
    // 'units' only exist where there is an economy to use them: a mission that
    // has locked construction has no yard, no stockpile and nothing to place,
    // so offering five structures nobody can afford is a menu of refusals. The
    // reason is not lost — it stands in the orders panel's lock list with the
    // other six, which is where docs/ui-ux.md §7 wants it.
    const canBuild = this.economyShown();
    // One production tab per yard rather than a single UNITS tab, because a
    // whole navy's roster does not fit twelve cells and §9 makes the yard the
    // page. BUILD, FOUNDRY and SLIPWAY lead and never move: only the tail of
    // the strip changes, which is where SQUAD has always come and gone.
    const strip: Array<{ label: string; active: boolean; open: () => void }> = [];
    const page = (yard: StructureKind): void => {
      strip.push({
        label: structureStatsFor(yard).name.toUpperCase(),
        active: this.shownTab === 'units' && this.activePage === yard,
        open: () => {
          this.activeTab = 'units';
          this.activePage = yard;
        },
      });
    };
    if (canBuild) {
      strip.push({
        label: TAB_LABEL.build,
        active: this.shownTab === 'build',
        open: () => {
          this.activeTab = 'build';
        },
      });
      if (this.baseShown()) for (const yard of YARDS) page(yard);
      // The Bastion's page has no standing tab — it is a depot, not a yard,
      // and selecting it is what opens it. It gets one for as long as it is
      // the page the card would return to, which is not the same as being the
      // page on show: gated on `shownTab === 'units'`, pressing BUILD with the
      // Bastion still selected took away the only route back to it, and the
      // player had to go and click the structure again.
      if (this.baseShown() && !YARDS.includes(this.activePage)) page(this.activePage);
    }
    if (!canBuild || this.selectedUnits().length > 0) {
      strip.push({
        label: TAB_LABEL.squad,
        active: this.shownTab === 'squad',
        open: () => {
          this.activeTab = 'squad';
        },
      });
    }
    // They stand in the card's head, from its first cell's edge. A control's
    // foot is on the cells and its top the little over the block that §11's
    // floor still wants, as a strip readout's takes the gap over its pane.
    const blocks = this.consoleBlocks();
    const card = blocks.commands;
    const { margin, top } = KEY.grid;
    // Of the card, or of what a window too narrow for it shows.
    const { widths } = this.fitTabs(Math.min(card.w, this.hudWidth() - card.x) - margin * 2);
    let x = card.x + margin;
    const tabButtons = strip.map((tab): BarButton => {
      const at = x;
      const w = widths.get(tab.label)!;
      x += w;
      return {
        x: at,
        y: blocks.y + top - TAB_HEIGHT,
        w: w - TAB_GAP,
        h: TAB_HEIGHT,
        label: tab.label,
        enabled: true,
        active: tab.active,
        action: tab.open,
        tab: true,
      };
    });

    // §9.5's menu, reachable by the pointer. Esc is the keyboard's door, and a
    // hand on the mouse should not have to go looking for a key to leave the
    // water, so the way out stands over the console's far end, off the glass:
    // no block has room for it, and a row for it alone was a row of water.
    tabButtons.push({
      ...this.menuBox(),
      label: 'MENU',
      enabled: true,
      active: false,
      tab: true,
      menu: true,
      action: () => {
        this.leaveNavigation();
        this.callbacks.onOpenMenu();
      },
    });

    const model = this.buildBarModel();

    // The command card: a grid rather than a row. The old row gave every
    // button as much width as its label wanted, so a long roster ran off a
    // narrow screen and the fix was to truncate the labels. A grid spends the
    // console's height instead — four columns of equal cells, three rows deep —
    // so a cell is a console row tall (§11) on any width the console itself
    // fits on, and a label never has to lose its price to make room.
    const at = this.commandCell(blocks.commands, blocks.y);
    // More than twelve offers is a roster the card cannot hold. Rather than
    // shrink the cells under the floor, entries yield — and *which* is written
    // down (docs/ui-ux.md §9) rather than being whatever the push order happened
    // to leave at the end. That was the bug in #815: the last thing pushed went,
    // which for any torpedo hull was the depth charge.
    //
    // Lowest rank goes first, and within a rank the later entry goes, so the
    // authored order still decides among equals. Survivors keep that order, so
    // a cell moves only when something above it actually left.
    const shown = yieldToCells(model, KEY.grid.cols * KEY.grid.rows);
    const buttons = shown.map((entry, i) => ({ ...entry, ...at(i) }) satisfies BarButton);
    return [...buttons, ...tabButtons];
  }

  /** Where the command card's `i`th cell stands, from the frames' grid (`KEY`). */
  private commandCell(
    card: { x: number; w: number },
    y: number
  ): (i: number) => { x: number; y: number; w: number; h: number } {
    const { margin, gap, rowGap, top, h, cols } = KEY.grid;
    const w = (card.w - margin * 2 - gap * (cols - 1)) / cols;
    return (i) => ({
      x: card.x + margin + (i % cols) * (w + gap),
      y: y + top + Math.floor(i / cols) * (h + rowGap),
      w,
      h,
    });
  }

  private paintCommandBar(g: Graphics): void {
    // The cells no order fills are faint wells, so the grid keeps its shape.
    const blocks = this.consoleBlocks();
    const at = this.commandCell(blocks.commands, blocks.y);
    const cells = this.barButtons.filter((button) => button.tab !== true).length;
    for (let i = cells; i < KEY.grid.cols * KEY.grid.rows; i++) this.kit.slot(g, at(i));
    this.barButtons.forEach((button, i) => {
      // A key is its dress's (docs/ui-ux.md §12.5): what does not change is
      // that one stands where the Console's grid put it, and says the same.
      const state = {
        active: button.active,
        enabled: button.enabled,
        tab: button.tab === true,
        armed: button.armed === true,
      };
      const name = this.barText(i);
      name.visible = true;
      name.text = button.label;
      if (button.menu === true) {
        this.kit.key(g, button, state);
        this.paintMenu(g, button, i);
      } else if (button.tab === true) {
        // The pill is on the title line, off the rim; the control is taller.
        const { y, h } = this.kit.tabAt;
        const pill = { x: button.x, y: blocks.y + y, w: button.w, h };
        this.kit.key(g, pill, state);
        this.setLook(name, {
          face: 'title',
          size: this.tabFit.px,
          spacing: this.kit.tabWord.spacing,
          fill: this.kit.keyInk(state),
        });
        // Pixi's width ends with the last letter, with no spacing after it.
        name.position.set(
          Math.round(pill.x + (pill.w - name.width) / 2),
          Math.round(pill.y + (pill.h - name.height) / 2)
        );
        this.barPriceText(i).visible = false;
        this.barCapText(i).visible = false;
      } else {
        this.kit.key(g, button, state);
        this.paintKey(g, button, state, i);
      }
    });
    for (const pool of [this.barTexts, this.barPriceTexts, this.barCapTexts]) {
      for (let i = this.barButtons.length; i < pool.length; i++) pool[i]!.visible = false;
    }
  }

  /**
   * The one size the tabs' words are set at, the kit's or the largest that
   * leaves each of them `TABS.pad`, and what each tab takes of `room`
   * (`shareTabs`). Fitted for every tab there can be, whichever stand, so one
   * that comes or goes moves none before it. Once per room and face, since a
   * size is a measure.
   */
  private fitTabs(room: number): { px: number; widths: ReadonlyMap<string, number> } {
    const fit = this.tabFit;
    const key = [room, DRESS.name, this.faceEpoch].join('|');
    if (fit.key === key) return fit;
    fit.key = key;
    // The Bastion's page has a tab only while it is open; the yards' always do.
    const pages = [...YARDS, ...PRODUCTION_LINES.filter((kind) => !YARDS.includes(kind))];
    const words = [TAB_LABEL.build, ...pages.map((kind) => this.yardName(kind)), TAB_LABEL.squad];
    const { px: size, spacing } = this.kit.tabWord;
    for (fit.px = size; ; fit.px--) {
      const style = new TextStyle({
        fontFamily: DRESS.fontDisplay,
        fontWeight: DRESS.displayWeight,
        fontSize: fit.px,
        letterSpacing: spacing,
      });
      const shares = shareTabs(
        words.map((word) => CanvasTextMetrics.measureText(word, style).width),
        room
      );
      if (shares.pad < TABS.pad && fit.px > TABS.floor) continue;
      words.forEach((word, i) => fit.widths.set(word, shares.widths[i]!));
      return fit;
    }
  }

  /**
   * MENU, the door to §9.5's menu, as the glass frames draw it (docs/ui-ux.md
   * §12.5, "The tabs and MENU"): three lines, the word, and `Esc` in a cap,
   * the other door's key, while that key would open the same menu.
   */
  private paintMenu(g: Graphics, button: BarButton, i: number): void {
    const mid = button.y + button.h / 2;
    const { icon, word } = MENU;
    drawStripIcon(g, 'menu', button.x + icon.x, mid - icon.size / 2, icon.size, CHROME.text);
    const name = this.barText(i);
    this.setLook(name, {
      face: 'body',
      size: word.px,
      weight: '600',
      spacing: word.spacing,
      fill: CHROME.text,
    });
    name.position.set(button.x + word.x, Math.round(mid - name.height / 2));
    this.barPriceText(i).visible = false;
    const cap = this.barCapText(i);
    cap.visible = this.escapeOpensMenu();
    if (!cap.visible) return;
    cap.text = 'ESC';
    this.setLook(cap, { face: 'data', size: KEY.cap.px, weight: '600', fill: CHROME.textDim });
    const w = Math.ceil(cap.width) + KEY.cap.padX * 2;
    const x = button.x + button.w - MENU.capRight - w;
    this.capWell(g, x, Math.round(mid - KEY.cap.h / 2), w);
    cap.position.set(x + KEY.cap.padX, Math.round(mid - cap.height / 2));
  }

  /** A key cap's dark well, `KEY.cap.h` tall. */
  private capWell(g: Graphics, x: number, y: number, w: number): void {
    g.roundRect(x, y, w, KEY.cap.h, 5).fill({ color: 0x000000, alpha: 0.2 });
    g.roundRect(x + 0.5, y + 0.5, w - 1, KEY.cap.h - 1, 5).stroke({
      width: 1,
      color: 0xffffff,
      alpha: 0.07,
    });
  }

  /**
   * Whether a press of `Esc` now would open §9.5's menu, or let go of something
   * first: the keydown handler's own chain, less the selection box, which lasts
   * one drag and would blink MENU's cap on each. A strip readout's open line is
   * the shell's (`StripReadouts.tsx`), which closes it before this chain runs.
   */
  private escapeOpensMenu(): boolean {
    return (
      !this.navigating &&
      this.destination === null &&
      !this.pendingAttackMove &&
      this.pendingBuild === null
    );
  }

  /**
   * One command key as the glass frames draw it (docs/ui-ux.md §12.5, "The
   * command card"): the order's name at its upper left, its key's cap at the
   * upper right and one line under the name. A narrow key has no cap and no
   * line that only says what a press does, which the hint line says at rest.
   */
  private paintKey(g: Graphics, button: BarButton, state: KeyState, i: number): void {
    const wide = button.w >= KEY.wide;
    const x = button.x + (wide ? KEY.name.x : KEY.narrow.x);
    const right = button.x + button.w - (wide ? KEY.right : KEY.narrow.right);
    const ink = this.kit.keyInk(state);
    const lit = button.enabled && button.active;
    /** Stands `text` at `tx`, its middle `mid` under the key's top. */
    const stand = (text: Text, tx: number, mid: number): void => {
      text.visible = true;
      text.position.set(Math.round(tx), Math.round(button.y + mid - text.height / 2));
    };
    const name = this.barText(i);
    const line = this.barPriceText(i);
    const cap = this.barCapText(i);
    line.visible = false;
    cap.visible = false;

    if (button.cross === true) {
      const spec = wide ? KEY.cross : KEY.narrowCross;
      drawStripIcon(
        g,
        'cross',
        button.x + spec.x,
        button.y + (button.h - spec.size) / 2,
        spec.size,
        ink
      );
      this.setLook(name, { face: 'body', size: spec.px, fill: ink });
      stand(name, button.x + spec.wordX, button.h / 2);
      return;
    }

    // The first of these that is so. A greyed key says why, in its own ink: a
    // reason is read. A live key's warning stands before its price, in the asks
    // ink: the press costs the silence (§7, #2182). What a press does is said
    // of a live key alone, since of a greyed one it would be untrue.
    const reason = button.enabled ? undefined : button.reason;
    const warn = button.enabled ? button.warn : undefined;
    const says =
      reason ??
      warn ??
      button.price ??
      button.state ??
      (button.enabled && wide ? button.does : undefined);

    const { px, floor, spacing } = KEY.name;
    this.setFitted(
      name,
      { face: 'body', size: px, weight: '600', spacing, fill: ink, lit },
      right - x,
      floor
    );
    stand(name, x, wide || says !== undefined ? KEY.name.mid : button.h / 2);

    const caption = wide ? this.capOf(button.bound) : null;
    if (caption !== null) {
      cap.text = caption;
      this.setLook(cap, {
        face: 'data',
        size: KEY.cap.px,
        weight: '600',
        fill: button.enabled ? CHROME.textDim : ink,
      });
      const w = Math.ceil(cap.width) + KEY.cap.padX * 2;
      const cx = button.x + button.w - KEY.cap.right - w;
      // A name that leaves it no room keeps the room: the hint line names the key.
      if (x + name.width + KEY.cap.gap <= cx) {
        this.capWell(g, cx, button.y + KEY.cap.top, w);
        stand(cap, cx + KEY.cap.padX, KEY.cap.top + KEY.cap.h / 2);
      }
    }

    if (says === undefined) return;
    line.text = says;
    const priced = reason === undefined && warn === undefined && button.price !== undefined;
    const shot = priced && button.priceInk === 'shot';
    const look: WordLook = {
      // A price, a reach and a depth in the data face, and words in the body.
      face: priced ? 'data' : 'body',
      size: KEY.line.px,
      weight: shot ? '600' : '400',
      fill: !button.enabled
        ? ink
        : warn !== undefined || (priced && button.priceInk === 'asks')
          ? CHROME.asks
          : lit
            ? ink
            : shot
              ? CHROME.text
              : CHROME.textDim,
      lit: lit && warn === undefined,
    };
    this.setFitted(line, look, right - x, KEY.line.floor);
    stand(line, x, KEY.line.mid);
    if (priced && button.priceMark === true) this.drawDoctrineMark(g, line);
  }

  /**
   * The bound key as a cap writes it, or null where there is none to show: an
   * order with no key, one the player has unbound, or any while the study's
   * NAV flies on the keyboard and a press would move the camera (§9).
   */
  private capOf(action: BindableAction | undefined): string | null {
    if (action === undefined || this.bindings[action] === '' || this.navigating) return null;
    const label = this.keyHint(action);
    return label === 'SPACE' ? 'SPC' : label;
  }

  /** Sets a word's look, then steps its size down until it stands in `room`. */
  private setFitted(text: Text, look: WordLook, room: number, floor: number): void {
    const key = [text.text, room, look.face, look.size, look.weight, look.spacing].join('|');
    const fit = `${key}|${DRESS.fontBody}|${DRESS.fontData}|${this.faceEpoch}`;
    const held = this.wordFits.get(text);
    // Fitted once per word, room and face, since a size change costs a measure
    // and the bar is painted every frame.
    if (held !== undefined && held.fit === fit) {
      this.setLook(text, { ...look, size: held.px });
      return;
    }
    let px = look.size;
    this.setLook(text, { ...look, size: px });
    while (px > floor && text.width > room) {
      px -= 1;
      text.style.fontSize = px;
    }
    this.wordFits.set(text, { fit, px });
  }

  // --- Commands shared by keyboard and the command bar ----------------------

  private selectedUnits(): OwnUnit[] {
    // Fourteen callers, three of them on the draw path: filtered once per
    // selection or snapshot rather than once per call (#432).
    const seq = `${this.selectionSeq}:${this.snapshotSeq}`;
    if (this.selectedUnitsCache.seq !== seq) {
      this.selectedUnitsCache = {
        seq,
        units: this.units.filter((u) => this.selected.has(u.id)),
      };
    }
    return this.selectedUnitsCache.units;
  }

  /**
   * Arm a placement. One click is armed at a time (docs/ui-ux.md §9), and the
   * latest armed is the one it gives: an armed attack-move goes, as arming one
   * drops a pending build. It used to stay, and won the click the hint bar
   * promised the build (#1335).
   */
  private armBuild(kind: StructureKind): void {
    this.cancelDestination();
    this.pendingAttackMove = false;
    this.pendingBuild = kind;
  }

  /**
   * Place the armed structure at a screen point.
   *
   * The server rejects illegal sites, and says nothing when it does. So what
   * the player already knows is asked here first, and a refusal says why: the
   * price, since the balance can have fallen since the key was pressed, and
   * the place, by the rule the server refuses by (`siteRefusal`). Either
   * dropped the structure from the hand with nothing said until #2657, which
   * is §7's silent drop. Refused, it stays armed: the account catches up, and
   * the pointer moves.
   */
  private commandPlace(clientX: number, clientY: number): void {
    if (this.pendingBuild === null) return;
    const water = this.screenToWorld(clientX, clientY);
    if (water === null) {
      if (this.conn?.looksPastGround) this.refuse('NO WATER TARGET');
      return;
    }
    const stats = structureStatsFor(this.pendingBuild);
    if (this.refusedByPrice(stats.name, priceOf(stats))) return;
    const refusal = this.siteRefusalAt(this.pendingBuild, water.x, water.y);
    if (refusal !== null) {
      this.refuse(`${stats.name}: ${siteReason(refusal)}`);
      return;
    }
    this.callbacks.onBuild(this.pendingBuild, water.x, water.y);
    this.callbacks.onInterfaceCue('placed');
    this.pendingBuild = null;
  }

  /** What keeps a structure off this place, of all that its commander knows (`siteRefusal`). */
  private siteRefusalAt(kind: StructureKind, x: number, y: number): SiteRefusal | null {
    const terrain = this.terrain;
    const cell = this.terrainCell(x, y);
    const depthM = CONSTRUCTION.WORKING_DEPTH_M;
    return siteRefusal({
      kind,
      x,
      y,
      ...(terrain === null
        ? {}
        : {
            chart: {
              widthM: terrain.cols * terrain.cellM,
              heightM: terrain.rows * terrain.cellM,
              biome: this.biomeAt(x, y),
              admits: terrain.ceiling[cell]! <= depthM && depthM <= terrain.floor[cell]!,
            },
          }),
      hulls: this.units,
      structures: this.structures,
      works: this.missionWorks,
    });
  }

  /**
   * The yard a refit would be bought at: this navy's own, completed, and not
   * already running one — "a second Slipway buys a second line, not a
   * discount" (docs/systems-progression.md §2). Prefers a selected yard, like
   * `produceTargetFor`, so a commander with two can choose which line to
   * spend.
   */
  private refitTargetFor(kind: RefitKind): OwnStructure | undefined {
    // Asked of the refit as well as the navy: the Order strikes its Pressure
    // Refit at a Bastion and buys the other four on a Slipway's line, "standard
    // on the line — except the one below" (docs/systems-progression.md §2).
    const boughtAt = refitTermsFor(kind, this.faction).boughtAt;
    const eligible = (s: OwnStructure) =>
      s.kind === boughtAt && s.buildProgress >= 1 && s.refit === undefined;
    return (
      this.structures.find((s) => this.selected.has(s.id) && eligible(s)) ??
      this.structures.find(eligible)
    );
  }

  /** Buy a fleet-wide refit at the yard `refitTargetFor` picked. */
  private commandRefit(kind: RefitKind): void {
    // The mission and the price are re-checked on the command rather than
    // trusted from the button, for `commandProduce`'s reason: the button greys
    // on the last snapshot, and an order the server would refuse between two
    // of them should answer for itself rather than vanish into the socket.
    if (this.refusedByMission('construction') || this.refusedByMission('base')) return;
    const price = refitPriceFor(kind, this.faction);
    if (this.refusedByPrice(REFIT_STATS[kind].name, price)) return;
    const yard = this.refitTargetFor(kind);
    if (yard !== undefined) this.callbacks.onRefit(yard.id, kind);
  }

  /**
   * Queue a unit: at every selected structure that can build it, else at the
   * sidebar's default factory (see produceTargetFor).
   */
  private commandProduce(kind: UnitKind): void {
    // Unreachable from the bar while construction is locked — the tab it lives
    // on is not offered — but the check belongs on the command rather than on
    // the button, which is where every other mission refusal sits. The price
    // is checked here for the same reason: the button greys on the last
    // snapshot, and an order the server would refuse between two of them
    // answers for itself rather than vanishing into the socket.
    if (this.refusedByMission('construction') || this.refusedByMission('base')) return;
    const stats = statsFor(kind);
    if (this.refusedByPrice(stats.name, priceOf(stats))) return;
    const selectedTargets = this.structures.filter(
      (s) => this.selected.has(s.id) && (PRODUCIBLE[s.kind]?.includes(kind) ?? false)
    );
    if (selectedTargets.length > 0) {
      for (const structure of selectedTargets) this.callbacks.onProduce(structure.id, kind);
      return;
    }
    const target = this.produceTargetFor(kind);
    if (target !== undefined) this.callbacks.onProduce(target.id, kind);
  }

  private commandToggleSilent(): void {
    const units = this.selectedUnits();
    if (units.length === 0) return;
    // On unless every hull is already: a press on a squad that is partly quiet brings the
    // loud ones in (docs/ui-ux.md §7, #2573).
    this.callbacks.onToggleSilent(
      units.map((u) => u.id),
      !units.every((u) => u.silentRunning)
    );
  }

  private commandToggleEngineOff(): void {
    const units = this.selectedUnits();
    if (units.length === 0) return;
    // The whole selection decides, exactly as it does for silence.
    // Nothing here clears the other posture: the server owns that rule
    // (`Match.applyEngineOff`), and a client that also enforced it would be
    // the second place it was written down.
    this.callbacks.onToggleEngineOff(
      units.map((u) => u.id),
      !units.every((u) => u.engineOff)
    );
  }

  private commandPing(): void {
    // A struck array is not a cooldown: the hull has no transmitter, and the
    // mission says so on the hint bar rather than letting P do nothing.
    if (this.refusedByMission('activeSonar')) {
      this.previewPing = false;
      return;
    }
    const pinger = this.pinger();
    if (pinger !== undefined) this.callbacks.onPing(pinger.id);
    this.previewPing = false;
  }

  /**
   * The hull P pings: one, the first of the selection. The preview rings it
   * alone, docs/ui-ux.md §6's "two rings on the terrain at the emitting unit",
   * so the cost the player commits on is the ping's own. It used to ring every
   * selected hull while one pinged (#1330).
   */
  private pinger(): OwnUnit | undefined {
    return this.selectedUnits()[0];
  }

  /**
   * The contact a press of `C` would set the charge to, or null for the band
   * station (#1994, docs/ui-ux.md §9).
   *
   * Only a classified hull or structure: those carry a depth this listener
   * earned, and they are what a charge is for. A fauna or ordnance contact
   * carries one too and is passed over, so a charge is never spent on a fish
   * or a torpedo by an aim that meant the water near it. Off the water, on the
   * console, or with the menu up there is no aim, so the button, which the
   * pointer is on when it is pressed, always sets the station.
   *
   * Cached on the pointer, the snapshot and the view, because the command bar
   * asks every frame and a pick projects every tracked contact.
   */
  private chargeContact(): Contact | null {
    const { x, y } = this.pointerClient;
    const view = this.conn?.viewRevision ?? 0;
    const memo = this.chargeAim;
    if (
      memo.x === x &&
      memo.y === y &&
      memo.snapshot === this.snapshotSeq &&
      memo.view === view &&
      memo.over === this.pointerOverWater &&
      memo.menu === this.menuOpen &&
      // A ghost decays between snapshots (`drawContacts`), and a pruned one
      // is no longer under the pointer. A track that went to ghost since is
      // no longer drawn there either (#2001).
      (memo.contact === null || this.aimStillDrawn(memo.contact))
    ) {
      return memo.contact;
    }
    memo.x = x;
    memo.y = y;
    memo.snapshot = this.snapshotSeq;
    memo.view = view;
    memo.over = this.pointerOverWater;
    memo.menu = this.menuOpen;
    memo.contact = this.chargeContactAt(x, y);
    return memo.contact;
  }

  /** Whether a contact the aim memo holds is still tracked and still drawn. */
  private aimStillDrawn(contact: Contact): boolean {
    const entry = this.tracked.get(contact.id);
    if (entry?.contact !== contact) return false;
    return !ghostedHullTrack(contact, performance.now() - entry.lastSeenMs);
  }

  private chargeContactAt(clientX: number, clientY: number): Contact | null {
    if (!this.pointerOverWater || this.menuOpen) return null;
    if (this.overConsole(clientX, clientY)) return null;
    const at = this.pointerPx(clientX, clientY);
    let best: Contact | null = null;
    let bestDistance = Infinity;
    const now = performance.now();
    for (const { contact, lastSeenMs } of this.tracked.values()) {
      if (contact.tier < ResolutionTier.Classification || contact.depth === undefined) continue;
      if (contact.kind === undefined && contact.structure === undefined) continue;
      // Not what the world view does not draw (#2001), as `nearestContactAt`.
      if (ghostedHullTrack(contact, now - lastSeenMs)) continue;
      const p = this.projectContact(contact, contact.depth);
      if (p === null || !p.visible) continue;
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      const reach = Math.max(TARGET_RADIUS_M * p.pxPerM, AIM_FLOOR_PX);
      if (distance < reach && distance < bestDistance) {
        bestDistance = distance;
        best = contact;
      }
    }
    return best;
  }

  /** `0`: every hull that fights and takes orders, wherever it is (§9). */
  private selectArmy(): void {
    // By kind, not by a missing throttle: a struck dredge is no gun (#1283).
    const army = this.units.filter(fights);
    if (army.length === 0) return;
    this.selected.clear();
    for (const unit of army) this.selected.add(unit.id);
    this.onSelectionChanged();
  }

  private commandAttackMove(clientX: number, clientY: number, queued: boolean): void {
    this.pendingAttackMove = false;
    const units = this.selectedUnits();
    // A point in the water, as a move's is (§9): an attack-move lands the same way.
    const water = this.screenToWater(clientX, clientY);
    if (units.length === 0) return;
    if (water === null) {
      if (this.conn?.looksPastGround) this.refuse('NO WATER TARGET');
      return;
    }
    const ids = this.movable(units.map((u) => u.id));
    if (ids.length === 0) return;
    this.callbacks.onAttackMoveOrder(ids, water.x, water.y, queued, water.depthM);
    this.noteOrder(ids, 'attackMove', water.x, water.y, queued, water.depthM);
  }

  private commandStop(): void {
    const units = this.selectedUnits();
    if (units.length === 0) return;
    const ids = units.map((u) => u.id);
    this.callbacks.onStopOrder(ids);
    // Nothing pending is worth drawing for a hull that was told to stand.
    for (const id of ids) this.pendingOrders.delete(id);
    this.ordersSeq++;
  }

  private depthOffsetRefusal(units: readonly OwnUnit[], direction: number): string | null {
    const canMove = units.some((unit) => {
      const target = unit.depthOrder ?? unit.depth;
      return direction < 0 ? target > DEPTH.MIN_M : target < DEPTH.MAX_M;
    });
    return canMove
      ? null
      : direction < 0
        ? 'RISE: already at the surface target'
        : 'DIVE: already at maximum depth';
  }

  private commandDepthOffset(metres: number): void {
    const units = this.selectedUnits();
    if (units.length === 0) return;
    const refusal = this.heldSelection(units) ?? this.depthOffsetRefusal(units, metres);
    if (refusal !== null) {
      this.refuse(refusal);
      return;
    }
    const ids = this.movable(units.map((unit) => unit.id));
    if (ids.length > 0) this.callbacks.onDepthOffset(ids, metres);
  }

  /** Land the whole hold of every selected transport where it stands. */
  private commandDisembark(): void {
    const ids = this.selectedUnits()
      .filter((u) => u.hold !== undefined && u.hold.used > 0)
      .map((u) => u.id);
    if (ids.length === 0) return;
    this.callbacks.onDisembarkOrder(ids);
    this.ordersSeq++;
  }

  /** Hold position, toggled like floor-following: on unless all already hold. */
  private commandHold(): void {
    const units = this.selectedUnits();
    if (units.length === 0) return;
    const engage = !units.every((u) => u.holding === true);
    this.callbacks.onHoldOrder(
      units.map((u) => u.id),
      engage
    );
  }

  /**
   * Launch at whatever contact the cursor is on — docs/systems-combat.md §5.
   *
   * Reuses `nearestContact`, which already refuses anything below Tier 2
   * because a Tier-1 smudge carries no usable position. That is the same gate
   * the server enforces in `Match.orderLaunchTorpedo`, arrived at independently
   * from the same fact, so the button is never offered for a shot the server
   * would refuse.
   */
  private commandLaunchTorpedo(clientX: number, clientY: number): void {
    if (this.refusedByMission('torpedoes')) return;
    const units = this.selectedUnits().filter((u) => u.torpedoes !== undefined);
    if (units.length === 0) return;
    const contact = this.nearestContactAt(clientX, clientY);
    if (contact === null) return;
    this.callbacks.onLaunchTorpedo(
      units.filter((u) => (u.torpedoes ?? 0) > 0).map((u) => u.id),
      contact.id
    );
  }

  private commandNoisemaker(): void {
    // A decoy is a countermeasure and a shout at once, which is why a silence
    // order strikes it with the tubes rather than leaving it as the one loud
    // thing a stripped hull can still do (docs/mission-sorrowgate.md §3).
    if (this.refusedByMission('noisemakers')) return;
    const selected = this.selectedUnits();
    if (selected.length === 0) return;
    // `N` refuses with the cell's words, not a silent drop beside it.
    const { ready, refusal } = decoyOrder(selected);
    if (refusal !== null) {
      this.refuse(refusal);
      return;
    }
    this.callbacks.onDeployNoisemaker(ready.map((u) => u.id));
  }

  /**
   * Lay one decoy from the magazine — the screen, not the countermeasure.
   *
   * One hull, unlike every other ordnance order on this bar: the magazine and
   * its spacing are per hull, so a selection-wide lay would silently drop every
   * hull that was still between decoys and read as a button that sometimes did
   * nothing. The first selected hull ready to lay is the one that lays, and
   * the cell names it (`screenOrder`).
   */
  private commandLayDecoy(): void {
    if (this.refusedByMission('noisemakers')) return;
    const screen = screenOrder(this.selectedUnits());
    if (screen === undefined) return;
    if (screen.refusal !== null) {
      this.refuse(screen.refusal);
      return;
    }
    this.callbacks.onLayDecoy(screen.hull.id);
  }

  /**
   * `mineOrder` against the navy's own field. Every mine the server counts is
   * the player's and so in the snapshot, one still arming included.
   */
  private mineOrder(units: readonly OwnUnit[]): ReturnType<typeof mineOrder> {
    const live = this.ordnance.filter((shot) => shot.kind === OrdnanceKind.Mine).length;
    return mineOrder(units, live, mineCapFor(this.faction));
  }

  private commandLayMine(): void {
    if (this.refusedByMission('mines')) return;
    const units = this.selectedUnits();
    if (units.length === 0) return;
    // `M` refuses with the cell's words, as `N` does.
    const { ready, refusal } = this.mineOrder(units);
    if (refusal !== null) {
      this.refuse(refusal);
      return;
    }
    this.callbacks.onLayMine(ready.map((u) => u.id));
  }

  /**
   * Drop a charge into the band below — docs/systems-combat.md §8.
   *
   * The band below rather than an arbitrary depth, because that is the decision
   * the weapon exists for: the hull under you is in the next band down, and
   * getting a charge to it is the whole of the vertical argument. The depth,
   * the hulls sent and the refusal are the cell's (`chargeOrder`).
   *
   * `aimed` is the key's contact (`chargeContact`, #1994); the button passes
   * none, so a press on the card sets the station.
   */
  private commandDepthCharge(aimed: Contact | null = null): void {
    if (this.refusedByMission('depthCharges')) return;
    const units = this.selectedUnits();
    if (units.length === 0) return;
    const { ready, depth, refusal } = chargeOrder(units, aimed);
    if (refusal !== null) {
      this.refuse(refusal);
      return;
    }
    this.callbacks.onDepthCharge(
      ready.map((u) => u.id),
      depth!
    );
  }

  /** Cycle the harvest throttle: how loud am I willing to be paid. */
  private commandCycleThrottle(): void {
    const harvesters = this.selectedUnits().filter((u) => u.throttle !== undefined);
    if (harvesters.length === 0) return;
    const next = ((harvesters[0]!.throttle! + 1) % 4) as HarvestThrottle;
    this.callbacks.onThrottle(
      harvesters.map((u) => u.id),
      next
    );
  }

  /**
   * Right click is the classic RTS context order: a nodule field sends
   * harvesters to work, a heard contact is an attack order, open water is a
   * move — a move to a point in the water, at the depth the click landed on
   * (§9, `resolveWater`). The server re-validates everything, and decides
   * whether that depth is on the ground; this is only intent.
   */
  private handleContextOrder(
    clientX: number,
    clientY: number,
    queued = false,
    torpedo = false
  ): void {
    if (this.selected.size === 0) return;

    // Ctrl+right-click is the launch. A modifier on the order that already
    // means "engage that contact", rather than a key, because a torpedo needs
    // the one thing a key press does not carry: which contact you meant.
    if (torpedo) {
      this.commandLaunchTorpedo(clientX, clientY);
      return;
    }
    const selectedUnits = this.units.filter((u) => this.selected.has(u.id));
    const unitIds = selectedUnits.map((u) => u.id);
    const water = this.screenToWater(clientX, clientY);

    // A yard and nothing else selected: the right click is its rally point —
    // where every hull it launches goes first (§9, #435). A place alone, with
    // no depth, so it is the ground under the cursor and the focus plane has
    // no say in where it lands.
    if (unitIds.length === 0) {
      const place = this.screenToWorld(clientX, clientY);
      const yards = this.structures
        .filter((st) => this.selected.has(st.id) && (PRODUCIBLE[st.kind]?.length ?? 0) > 0)
        .map((st) => st.id);
      if (yards.length > 0 && place !== null) {
        this.callbacks.onRallyOrder(yards, place.x, place.y);
        this.orderMarkers.push({ kind: 'move', x: place.x, y: place.y, atMs: performance.now() });
        this.ordersSeq++;
        this.callbacks.onInterfaceCue('order');
      } else if (yards.length > 0 && this.conn?.looksPastGround) {
        this.refuse('NO WATER TARGET');
      }
      return;
    }

    const node = this.nearestNodeAt(clientX, clientY);
    const harvesterIds = selectedUnits.filter((u) => u.throttle !== undefined).map((u) => u.id);
    if (node !== null && harvesterIds.length > 0) {
      // The hold filters the harvesters too. A harvest order is a movement
      // order — it walks the hull to the field — and this branch used to hand
      // `harvesterIds` straight to the server, so the one gesture that reaches
      // a held hull was the one nobody filtered. Filtered once over the whole
      // selection rather than twice, so the hint bar keeps saying the first
      // refusal in the selection's own order instead of whichever group was
      // asked last (#708).
      const free = new Set(this.movable(unitIds));
      const harvesting = harvesterIds.filter((id) => free.has(id));
      if (harvesting.length > 0) {
        this.callbacks.onHarvestOrder(harvesting, node.id, queued);
        this.noteOrder(harvesting, 'harvest', node.x, node.y, queued);
      }
      // Everything else in the selection escorts the harvesters.
      const rest = unitIds.filter((id) => !harvesterIds.includes(id) && free.has(id));
      if (rest.length > 0 && water !== null) {
        this.callbacks.onMoveOrder(rest, water.x, water.y, queued, water.depthM);
        this.noteOrder(rest, 'move', water.x, water.y, queued, water.depthM);
      }
      return;
    }

    // A friendly transport under the cursor, with other hulls selected: the
    // order is to board it (docs/systems-echo.md §3, "A hull in a hold").
    // Above the contact test, because the carrier is the player's own and
    // the click is on it — and a transport cannot board a transport.
    const carrier = this.carrierAt(clientX, clientY);
    if (carrier !== undefined) {
      const boarding = this.movable(
        selectedUnits.filter((u) => u.id !== carrier.id && u.hold === undefined).map((u) => u.id)
      );
      if (boarding.length > 0) {
        this.callbacks.onEmbarkOrder(boarding, carrier.id);
        const mark = this.inWater(carrier.x, carrier.y, carrier.depth);
        this.noteOrder(boarding, 'move', carrier.x, carrier.y, false, undefined, mark);
        return;
      }
    }

    const contact = this.targetAt(selectedUnits, clientX, clientY);
    if (contact !== null && unitIds.length > 0) {
      // Weapons struck: the order that would have been an attack falls
      // through to the move it can still be, rather than being swallowed.
      // The hint bar says which of the two the player got, and why.
      if (!this.refusedByMission('weapons')) {
        // Filtered like every other branch: an ordered target is a movement
        // order, because only an ordered one chases. A held hull keeps its
        // auto-acquire and so still answers what comes to it — what it may
        // not do is be sent (#708).
        const attacking = this.movable(unitIds);
        if (attacking.length > 0) {
          this.callbacks.onAttackOrder(attacking, contact.id, queued);
          const mark = this.contactPlace(contact);
          this.noteOrder(attacking, 'attack', contact.x, contact.y, queued, undefined, mark);
        }
        return;
      }
    }

    if (unitIds.length > 0 && water !== null) {
      const moving = this.movable(unitIds);
      if (moving.length === 0) return;
      this.callbacks.onMoveOrder(moving, water.x, water.y, queued, water.depthM);
      this.noteOrder(moving, 'move', water.x, water.y, queued, water.depthM);
    } else if (water === null && this.conn?.looksPastGround) {
      this.refuse('NO WATER TARGET');
    }
  }

  /**
   * The pointer, expressed in this canvas's own pixels — the space
   * `projectPoint` answers in.
   */
  private pointerPx(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.app.canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  /**
   * Aim tests are screen-space now: the player clicks what is *drawn*, and a
   * hull 600 m above its seabed plumb is drawn well away from the water the
   * ground ray lands on. The old world-metre radii still set the reach —
   * scaled to the local pixels-per-metre — with a pixel floor so a pulled-back
   * camera never demands pixel-perfect aim.
   */
  private nearestNodeAt(clientX: number, clientY: number): ResourceNodeInfo | null {
    const at = this.pointerPx(clientX, clientY);
    let best: ResourceNodeInfo | null = null;
    let bestDistance = Infinity;
    for (const node of this.nodes) {
      const p = this.project(node.x, node.y, null);
      if (p === null || !p.visible) continue;
      const reach = Math.max(TARGET_RADIUS_M * p.pxPerM, AIM_FLOOR_PX);
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < reach && distance < bestDistance) {
        bestDistance = distance;
        best = node;
      }
    }
    return best;
  }

  /**
   * The contact a right click there attacks with these hulls, or null where it is a move: no contact
   * is near, or the click is the order into a ring of the mission's (docs/ui-ux.md §10.5). A contact
   * took every click within 160 m of it, and eight hulls of *Nineteen*'s were sent at an animal
   * beside the ring they had been told to go to (#2668). With the focus raised the click is into open
   * water (§9), and no ring takes it.
   */
  private targetAt(crew: readonly OwnUnit[], clientX: number, clientY: number): Contact | null {
    const water = this.screenToWater(clientX, clientY);
    const floor =
      water === null ? undefined : this.terrain?.floor[this.terrainCell(water.x, water.y)];
    if (water !== null && floor !== undefined && onTheGround(floor, water.depthM)) {
      if (ringTakes(crew, this.missionMarks, water)) return null;
    }
    return this.nearestContactAt(clientX, clientY);
  }

  private nearestContactAt(clientX: number, clientY: number): Contact | null {
    const at = this.pointerPx(clientX, clientY);
    let best: Contact | null = null;
    let bestDistance = Infinity;
    const now = performance.now();
    for (const { contact, lastSeenMs } of this.tracked.values()) {
      // A Tier-1 smudge has no usable position to click on.
      if (contact.tier < ResolutionTier.Bearing) continue;
      // The sound of a place the mission is sending the player to is that place:
      // a click on it is on the water there (docs/ui-ux.md §10.5, #2567).
      if (contact.place !== undefined) continue;
      // A ghosted hull or structure track draws nothing in the world view
      // (#1993), so a click there is on the water, not on it (#2001). The
      // north-up and section scopes still show its last-known place.
      if (ghostedHullTrack(contact, now - lastSeenMs)) continue;
      let distance: number;
      let reach: number;
      if (contact.depth === undefined) {
        // No earned depth, so the mark *is* the column and the whole column
        // is the target. Aiming at one height down it would be aiming at a
        // place the screen never claimed the contact was.
        const points = this.contactColumn(contact);
        if (points === null) continue;
        const mid = points[(points.length - 1) >> 1]!;
        if (!mid.visible) continue;
        distance = distanceToColumn(at.x, at.y, points);
        reach = Math.max(TARGET_RADIUS_M * mid.pxPerM, AIM_FLOOR_PX);
      } else {
        const p = this.projectContact(contact, contact.depth);
        if (p === null || !p.visible) continue;
        distance = Math.hypot(p.x - at.x, p.y - at.y);
        reach = Math.max(TARGET_RADIUS_M * p.pxPerM, AIM_FLOOR_PX);
      }
      if (distance < reach && distance < bestDistance) {
        bestDistance = distance;
        best = contact;
      }
    }
    return best;
  }

  /** The own transport under the pointer, which a right click with other hulls in hand boards. */
  private carrierAt(clientX: number, clientY: number): OwnUnit | undefined {
    if (!this.units.some((unit) => unit.hold !== undefined)) return undefined;
    const target = this.nearestOwnEntityAt(clientX, clientY);
    return this.units.find((unit) => unit.id === target && unit.hold !== undefined);
  }

  /** Nearest own unit or structure id under the pointer, for selection. */
  private nearestOwnEntityAt(clientX: number, clientY: number): number | null {
    const at = this.pointerPx(clientX, clientY);
    let best: number | null = null;
    let bestDistance = Infinity;
    for (const unit of this.units) {
      const d = this.drawnPosition(unit);
      const p = this.projectInWater(d.x, d.y, d.depth);
      if (p === null || !p.visible) continue;
      const reach = Math.max(SELECT_RADIUS_M * p.pxPerM, AIM_FLOOR_PX);
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < reach && distance < bestDistance) {
        bestDistance = distance;
        best = unit.id;
      }
    }
    for (const structure of this.structures) {
      const p = this.project(structure.x, structure.y, null);
      if (p === null || !p.visible) continue;
      const reachM = structureStatsFor(structure.kind).radiusM + 40;
      const reach = Math.max(reachM * p.pxPerM, AIM_FLOOR_PX);
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < reach && distance < bestDistance) {
        bestDistance = distance;
        best = structure.id;
      }
    }
    return best;
  }

  // --- State in ------------------------------------------------------------

  setStatus(status: string): void {
    this.status = status;
  }

  setIdentity(slot: number, faction: Faction): void {
    this.worldRev++;
    this.slot = slot;
    this.faction = faction;
    // docs/ui-ux.md §12.5, rule 5: a seat wears its own navy's dress, which
    // `wearDress` puts on at the next frame.
    this.navyKit = kitFor(FACTION_DRESS[faction]);
    // Ask for its faces now: a lobby lasts seconds and a font file arrives in
    // one, so the first frame of the match is usually set in the real face.
    void loadDressFaces(this.navyKit.dress);
  }

  /**
   * Put this HUD's dress in force and bring its labels into it.
   *
   * The active dress is a module binding, as the palette's `UI` is, so the
   * first line makes this renderer's dress the one every draw below reads. The
   * rest runs once per change of dress, which is once a match and once a card
   * tried in the ready room: a label keeps the face and the ink it was built
   * with until told otherwise, so each is walked and moved role for role. Only
   * a chrome ink moves. A label inked for what it reports (a SIG band, a
   * resource, a threat) matches no chrome ink and is left as it is.
   *
   * A canvas label demands no font of the page, so the dress's two files are
   * asked for here, and the labels are re-set when they land: one rasterised
   * against the fallback stack keeps the fallback until its style next changes.
   */
  private wearDress(): void {
    // §12.5 rule 5: from the seat and not from the first snapshot, so a match
    // opens in its navy's glass with its figures still to come. The ready room
    // changes the seat on every card a commander tries there, and the shell
    // puts the HUD away while it does (`GameCanvas`).
    this.kit = this.navyKit;
    const dress = setHudDress(this.kit.dress.name);
    // Off this HUD and not off a change of dress: the labels are built in the
    // dress the page's last match left, so a second match seated before its
    // first frame may have nothing to change.
    if (!this.toldDressed && dress.glass !== null) {
      this.toldDressed = true;
      this.callbacks.onDressed?.();
    }
    if (dress === this.wornDress) return;
    const from = this.wornDress;
    this.wornDress = dress;
    // The scope's cached ground carries its frame, in the dress's ink, and
    // the section's carries the ribbon's two rules.
    this.minimapCachedSize = 0;
    this.sectionProfileKey = '';
    const roles = ['text', 'textDim', 'tells'] as const;
    const visit = (node: Container, chrome: boolean): void => {
      if (node instanceof Text) {
        const style = node.style;
        if (style.fontFamily === from.fontDisplay) {
          style.fontFamily = dress.fontDisplay;
          style.fontWeight = dress.displayWeight;
        } else if (style.fontFamily === from.fontData) {
          style.fontFamily = dress.fontData;
        }
        const role = chrome ? roles.find((r) => style.fill === from.ink[r]) : undefined;
        if (role !== undefined) style.fill = dress.ink[role];
      }
      for (const child of node.children) visit(child as Container, chrome);
    };
    visit(this.hud, true);
    visit(this.overlay, false);
    // After the walk, which moved them as data labels wherever the two faces
    // were one string: the strip's words are the body face's, by name.
    for (const text of this.bodyFaced) text.style.fontFamily = dress.fontBody;
    for (const title of this.blockTitles) title.style.letterSpacing = this.kit.titleSpacing;
    void loadDressFaces(dress).then(() => {
      if (this.destroyed || this.wornDress !== dress) return;
      // Pixi caches a font's ascent and descent the first time it measures in
      // it, which here was before the file arrived, so against the fallback.
      // Drop those and nudge every label: one laid out on the fallback's
      // metrics and drawn in the real face is cut along its foot.
      CanvasTextMetrics.clearMetrics();
      this.faceEpoch++;
      const reset = (node: Container): void => {
        if (node instanceof Text) node.style.update();
        for (const child of node.children) reset(child as Container);
      };
      reset(this.hud);
      reset(this.overlay);
    });
  }

  setMap(map: MapPayload): void {
    this.worldRev++;
    this.map = map;
    this.mapLabel.text = map.name.toUpperCase();
    this.mapNamed = true;
    // Inert hazard sites draw per frame now (drawStaticHazardSites) — ground
    // you can read before you enter it, projected like the rest of the ground.
    this.minimapCachedSize = 0;
  }

  setTerrain(terrain: TerrainPayload): void {
    this.worldRev++;
    // The ground itself — seabed, routes, rim — is the conn view's. This
    // renderer keeps the payload for what the *instruments* read off it:
    // biome lookups, the scope's chart, blocked-ground cells.
    this.terrain = terrain;
    this.crystalFloorDatum = null;
    this.minimapCachedSize = 0;
  }

  /**
   * The free-water study opens on the ordinary orbit, low behind the fleet
   * (docs/free-water-slice.md §9, Opening view): the focus ahead of the
   * force's centroid along the heading toward mark A, at the hulls' depth,
   * pitched inside the band. The orbit's eye stands at (sin yaw, cos yaw)
   * from its focus, so "ahead" along the heading is the opposite way. Home
   * is untouched and still restores north, 55 degrees and the seabed.
   */
  private openStudy(cx: number, cy: number): void {
    if (this.conn === null) return;
    const yaw = (FREE_WATER_OPENING.YAW_DEG * Math.PI) / 180;
    this.conn.aimFrame(
      {
        xM: cx - Math.sin(yaw) * FREE_WATER_OPENING.AHEAD_M,
        yM: cy - Math.cos(yaw) * FREE_WATER_OPENING.AHEAD_M,
        distanceM: FREE_WATER_OPENING.DOLLY_M,
        yawDeg: FREE_WATER_OPENING.YAW_DEG,
        pitchDeg: FREE_WATER_OPENING.PITCH_DEG,
      },
      FREE_WATER_OPENING.FOCUS_DEPTH_M
    );
    this.publishFlight();
  }

  /**
   * Keep the frame the camera already stands on when the force is first seen,
   * rather than recentring on it: a launch's travel has already brought the
   * camera home, on the spawn at the home dolly (docs/world-map.md §7.6), and
   * a recentre after it would be the cut the travel exists to avoid.
   */
  holdOpeningFrame(): void {
    this.cameraCentered = true;
  }

  /**
   * Ground that changed mid-match — docs/mission-sorrowgate.md §9 (#197), and
   * the biome with it (#259).
   *
   * Cells rather than a rectangle, so there is no metres-to-cells arithmetic
   * here to agree with the server about. The camera is deliberately *not*
   * refitted: the map did not get bigger, a span of it fell in, and yanking
   * the view at the moment the player is watching a colossus go through would
   * take the event away from them.
   *
   * The biome write matters twice over: the terrain layer paints from it, and
   * `biomeAt` answers from it — so a scope that did not take it would keep
   * naming the water by what used to be there.
   */
  applyGround(
    cells: readonly { index: number; floorM: number; ceilingM: number; biome: number }[]
  ): void {
    this.worldRev++;
    const terrain = this.terrain;
    if (terrain === null || cells.length === 0) return;
    for (const cell of cells) {
      if (cell.index < 0 || cell.index >= terrain.floor.length) continue;
      terrain.floor[cell.index] = cell.floorM;
      terrain.ceiling[cell.index] = cell.ceilingM;
      terrain.biomes[cell.index] = cell.biome;
    }
    // The scope caches its own terrain layer, and the ground it cached is the
    // ground that just stopped existing. The chord's datum is ground too.
    this.crystalFloorDatum = null;
    this.minimapCachedSize = 0;
  }

  setNodes(nodes: readonly ResourceNodeInfo[]): void {
    this.worldRev++;
    this.nodes = nodes;
    // Nodes are baked into the scope's cached terrain layer.
    this.minimapCachedSize = 0;
  }

  setGameOver(payload: GameOverPayload): void {
    this.gameOver = payload;
  }

  /**
   * Install a binding table (docs/ui-ux.md §11). Live: the settings store's
   * `subscribe` calls this mid-match, so a player who rebinds in the esc menu
   * does not have to leave the water to find out whether it suits them.
   */
  setBindings(bindings: Bindings): void {
    this.clearCameraInput();
    this.bindings = { ...bindings };
    // A preview held down when its key moved would stick on forever, because
    // the keyup that would have cleared it names a code nothing matches now.
    this.previewPing = false;
  }

  /**
   * The esc menu opened or closed (docs/ui-ux.md §9.5), or the notice of a
   * display that cannot draw the match (§14). While one is up the water cannot
   * hear the keyboard — see `menuOpen` on the field.
   */
  setMenuOpen(open: boolean): void {
    this.menuOpen = open;
    if (open) {
      this.leaveNavigation();
      // Holds do not survive the menu: the keyup that would have ended the
      // preview lands on the menu's glass, where this renderer is not
      // listening. A drag is the same story with a pointer.
      this.previewPing = false;
      this.marquee = null;
    }
  }

  /**
   * What this mission has taken away, straight off the mission view.
   *
   * The server refuses a locked order regardless — this is not a permission
   * check, and the client is not where the rule lives. It is what lets the
   * HUD say *why* instead of a key press vanishing into the socket.
   */
  setMissionLocks(locks: AbilityLock[]): void {
    this.missionLocks = locks;
    this.missionViewPending = false;
  }

  /** The rules its works are held to, so a site is refused in words and before the press. */
  setMissionWorks(works: WorksRule | undefined): void {
    this.missionWorks = works;
  }

  /** This is a mission room: hold the economy back until its view says (#1693). */
  awaitMissionView(): void {
    this.missionViewPending = true;
  }

  setMissionHolds(held: readonly MovementHold[]): void {
    this.missionHolds = held;
  }

  /** The player's own hulls the mission has struck from its count (#1281). */
  setMissionStruck(struck: readonly number[]): void {
    this.missionStruck = struck;
  }

  /**
   * The floating DOM panels over the water, in canvas px (GameCanvas,
   * `watchPanels`). The chart draws nothing for them. Three things keep out from
   * under them, because the panels are opaque glass: a mission marker's name
   * (docs/ui-ux.md §10.5, #1662), the words of the Directorate's legend and
   * the depth ordered beside the ladder (§12.5, #2182).
   */
  setPanelRects(rects: readonly PanelRect[]): void {
    const key = rects
      .map(
        (r) =>
          `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`
      )
      .join(';');
    if (key === this.panelKey) return;
    this.panelKey = key;
    this.panelRects = rects;
  }

  /**
   * The DOM panels standing on the hint line's row, in canvas px (GameCanvas,
   * `watchPanels`): the free-water study's legend (docs/free-water-slice.md
   * §9). The hint yields to these alone, a clause at a time, and not to the
   * floating panels over the water, which stand clear of its row.
   */
  setHintRowPanels(rects: readonly PanelRect[]): void {
    this.hintRowPanels = rects;
  }

  /**
   * The places to draw on the chart, off the mission view (docs/ui-ux.md
   * §10.5, #1611): a marker with a `name`, while a row that names it is open
   * — as where it sends the camera, or as the place on its way (#1594's
   * service lock). The row going met takes it off — the chart says where the mission is
   * sending the player now, and the arch is rock by the time the station is
   * met. Every marker here came off the wire, where the server withholds one
   * until a revealed row names it, so nothing is drawn that was not sent.
   */
  setMissionMarkers(view: MissionView): void {
    this.atSorrowgate = view.missionId === PROLOGUE_SORROWGATE_HEADER.id;
    this.atBaffle = view.missionId === LEDGER_BAFFLE_HEADER.id;
    this.pingUnseals =
      view.missionId === LEDGER_ITEM_NINE_HEADER.id &&
      view.objectives.some(
        (row) => row.form === ObjectiveForm.Record && row.status === ObjectiveStatus.Pending
      );
    this.atUnderworks = view.missionId === LEDGER_TOLERANCE_HEADER.id;
    this.castingFate = this.atUnderworks ? castingFate(view.objectives) : 'carried';
    // A cut can stop or finish without changing a single marker.
    this.liftRows = view.objectives.filter((row) => row.lift !== undefined);
    this.missionLoads = view.loads ?? [];
    this.watches = view.objectives.find((row) => row.watches)?.watches ?? [];
    const named = (row: ObjectiveView) => {
      // A count taken at the close reads OPEN until then however it stands, and its ring stands as
      // long: at two of two The Dome's mouth was off the chart for as long as it was asked (#2618).
      // So does a record's: Intake's ascent asks a hull to stay there (#2622).
      const stands = row.form === ObjectiveForm.Close || row.form === ObjectiveForm.Record;
      if (row.status === ObjectiveStatus.Pending || (stands && row.status === ObjectiveStatus.Met))
        return [row.markerId, row.viaMarkerId, ...(row.alsoMarkerIds ?? [])];
      // A rule that is kept is still in force, and so is the place its reading names for now: the
      // ground Intake's year is to be out of was ringed only once it was too late (#2616).
      const kept = row.form === ObjectiveForm.Rule && row.status === ObjectiveStatus.Met;
      return kept ? [row.viaMarkerId] : [];
    };
    const open = new Set(view.objectives.flatMap(named).filter((id) => id !== undefined));
    // A place one hull is to hold a tone at is named by no row of its own: it is sent while the
    // mission wants it, and goes once the tone is held (#2581).
    const marks = view.markers.filter(
      (marker) => marker.name !== undefined && (open.has(marker.id) || marker.taker !== undefined)
    );
    // The ears ride the same key, with the holds that colour them: a tender
    // losing its escort changes the ring and nothing else in this view.
    const ears = view.ears ?? null;
    const key = JSON.stringify([marks, ears, view.held]);
    if (key === this.missionMarksKey) return;
    this.missionMarksKey = key;
    this.missionMarks = marks;
    this.markHolds.clear();
    this.missionEars = ears;
    this.missionEarsAsking = new Set(
      view.held
        .filter((hold) => hold.reason === MovementHoldReason.Unescorted)
        .map((hold) => hold.unitId)
    );
  }

  /**
   * Whether the HUD offers the economy: construction not locked by the
   * mission, and a mission room's view in hand to say so (#1693). Every HUD
   * surface that hides with construction reads this, so none flashes the
   * skirmish set while another waits.
   */
  private economyShown(): boolean {
    return !this.missionViewPending && this.missionLock('construction') === null;
  }

  /**
   * And its base half: the structures every navy raises, and the pages and lines of its yards. A
   * works order leaves the navy's own structure and no more (docs/ui-ux.md §9, #2657).
   */
  private baseShown(): boolean {
    return this.economyShown() && this.missionLock('base') === null;
  }

  /** The reason this ability is refused, or null while it is available. */
  private missionLock(ability: MissionAbility): string | null {
    return this.missionLocks.find((lock) => lock.ability === ability)?.reason ?? null;
  }

  /**
   * True when the mission has taken this ability away — and, on the way,
   * hands the reason to the hint bar. docs/ui-ux.md §7 forbids the silent
   * drop: an action that will not happen has to say what it is waiting on.
   */
  private refusedByMission(ability: MissionAbility): boolean {
    const reason = this.missionLock(ability);
    if (reason === null) return false;
    this.refuse(reason);
    return true;
  }

  /** Why the mission will not move this hull, or no longer counts it; null for neither. */
  private movementHold(unitId: number): string | null {
    return missionLineFor(this.missionHolds, this.missionStruck, unitId);
  }

  /**
   * The hulls of a selection the server would actually move — and, on the way,
   * hands the first refusal to the hint bar, `refusedByMission`'s arrangement.
   *
   * What must not survive the filter is the *marker*: an order painted for a
   * hull that is not going anywhere is the shell asserting something the server
   * has already refused, and docs/ui-ux.md §12 lets the marker say what was
   * asked only because the ask was real.
   */
  private movable(ids: readonly number[]): number[] {
    const { ids: free, refused } = movableIn(this.missionHolds, ids);
    if (refused !== null) {
      this.refuse(
        free.length ? `${free.length} free · ${ids.length - free.length} ${refused}` : refused
      );
    }
    return free;
  }

  /**
   * The hold the *whole* selection is under, or null while any of it would go.
   *
   * What the bar and the hint bar read, because both speak for the selection
   * rather than for a hull. The rule itself is in `movementHolds.ts` with the
   * rest of them, for that module's own reason: it needs no GL context, so the
   * sentence the player meets is testable without one.
   */
  private heldSelection(units: readonly OwnUnit[]): string | null {
    return heldWholly(
      this.missionHolds,
      units.map((unit) => unit.id)
    );
  }

  /**
   * True when the player cannot cover this price — and, on the way, hands
   * the shortfall to the hint bar as the reason, by account: "80 crystal
   * short" names the readout to watch where a greyed button only says no.
   * The same `affords` the server refuses with, on the same `priceOf` sum
   * (economy.ts), so the shell never refuses what the server would take nor
   * arms what it would drop.
   */
  private refusedByPrice(name: string, price: Price): boolean {
    const reason = shortfallLine(name, this.stockpile(), price);
    if (reason === null) return false;
    this.refuse(reason);
    return true;
  }

  /** Put a reason on the hint bar for the next few seconds. */
  private refuse(reason: string): void {
    this.refusal = { reason, atMs: performance.now() };
    this.callbacks.onInterfaceCue('refused');
  }

  /**
   * The three banked accounts as the shell last heard them — the shape
   * `affords` and `shortfall` read, and the figures the top strip shows.
   */
  private stockpile(): Stockpile {
    return { nodules: this.nodules, crystal: this.crystal, biomass: this.biomass };
  }

  /**
   * Forget the match that just ended, keeping the ground it was played on.
   *
   * A rematch builds a *new* ECS world, so every entity id the renderer is
   * holding — selections, control groups, tracked contacts, the residue it can
   * hear — now refers to something that no longer exists or, worse, to a
   * different thing that has been handed the same id. Terrain and the map
   * survive because they are the same ground; nodes do not, and arrive again.
   */
  resetForNewMatch(): void {
    this.cancelDestination();
    this.homeCamera();
    // The new force is found as the first was. A rematch travels nowhere, so a
    // frame a travel held (`holdOpeningFrame`) is not this match's either.
    this.cameraCentered = false;
    this.gameOver = null;
    // Not optional: a mission followed by another run would otherwise keep a
    // greyed-out ping key over live water for the rest of the session.
    this.missionLocks = [];
    this.missionWorks = undefined;
    this.missionHolds = [];
    this.atSorrowgate = false;
    this.atBaffle = false;
    this.pingUnseals = false;
    this.atUnderworks = false;
    this.castingFate = 'carried';
    this.liftRows = [];
    this.missionLoads = [];
    this.watches = [];
    this.missionStruck = [];
    this.refusal = null;
    this.units = [];
    this.cargo = [];
    this.structures = [];
    this.ordnance = [];
    this.previousUnits = [];
    this.previousStructures = [];
    this.pendingOrders.clear();
    this.orderMarkers.length = 0;
    this.snapshotSeq = 0;
    this.pendingAttackMove = false;
    this.arrowsDown.clear();
    this.layerStamps.clear();
    // A rematch's clock starts again from its own first snapshot, and the
    // water carries none of the last match's blows into it.
    this.lastTick = 0;
    this.underFire.clear();
    this.losses.length = 0;
    this.ventWatch.reset();
    this.goneOff.reset();
    this.rungRows = null;
    this.layerWatch.reset();
    this.exposureFlashes.length = 0;
    this.brokeSilence.clear();
    this.ownPing = null;
    this.pingWaves.clear();
    this.swellOwed.clear();
    this.ownDepots.clear();
    this.tracked.clear();
    this.trackHits.reset();
    this.lastTrackHitAt = null;
    this.selected.clear();
    this.controlGroups.clear();
    this.lastIdleTaken = -1;
    this.lastYardTaken = -1;
    this.marks = [];
    this.loggedMarks.clear();
    this.hazards = [];
    this.shoals = [];
    this.jellies = [];
    this.peakSig = 0;
    this.boundSig = null;
    this.toneSigUntil.clear();
    this.fleetSilent = false;
    this.exposure = { tier: ResolutionTier.Silent, trackedCount: 0 };
    this.loggedTier = ResolutionTier.Silent;
    this.settling = null;
    this.drawReport = { capacity: 0, demand: 0, satisfaction: 1 };
    this.biomass = 0;
    this.berths = { used: 0, granted: 0 };
    this.refits = [];
    this.nodules = 0;
    this.crystal = 0;
    this.pendingBuild = null;
  }

  applySnapshot(snapshot: EchoSnapshot): void {
    this.lastTick = snapshot.tick;
    // Read-only telemetry for the harness, beside the conn view's probes: the
    // newest snapshot's tick, so a capture can take two sessions at one
    // mission time (docs/sorrowgate-arch-study.md §9, #1637). Claimed by the
    // renderer the snapshots reach, since the shell may hold more than one.
    (window as unknown as { __echoClock?: () => number }).__echoClock = this.readClock;
    // And where the hint line stands, in canvas px, so a capture can show the
    // hint clear of a panel on its row (docs/screenshots/issue-1752).
    (
      window as unknown as { __echoHint?: () => { x: number; width: number; text: string } }
    ).__echoHint = () => ({
      x: this.selectionLabel.x * this.uiScale,
      width: this.selectionLabel.width * this.uiScale,
      text: this.selectionLabel.text,
    });
    this.snapshotSeq++;
    // A pending order has had its two snapshots: the server's plan carries
    // it now, or it was refused and there is nothing to draw.
    for (const [id, pending] of this.pendingOrders) {
      let keep = 0;
      for (const order of pending) {
        if (this.snapshotSeq - order.seq < PENDING_ORDER_SNAPSHOTS) pending[keep++] = order;
      }
      pending.length = keep;
      if (keep === 0) this.pendingOrders.delete(id);
    }
    this.previousUnits = this.units;
    this.previousStructures = this.structures;
    this.units = snapshot.units.filter((u) => u.aboard === undefined);
    this.cargo = snapshot.units.filter((u) => u.aboard !== undefined);
    this.structures = snapshot.structures;
    this.ordnance = snapshot.ordnance;
    this.peakSig = snapshot.peakSig;
    this.boundSig = snapshot.boundSig ?? null;
    this.exposure = snapshot.exposure;
    this.logExposureChange(snapshot.tick);
    this.marks = snapshot.marks;
    this.hazards = snapshot.hazards;
    this.shoals = snapshot.shoals;
    this.jellies = snapshot.jellies;
    this.drawReport = snapshot.draw;
    this.biomass = snapshot.biomass;
    this.berths = snapshot.berths;
    this.refits = snapshot.refits;
    this.driftHealth = snapshot.driftHealth;
    this.callbacks.onHazards(snapshot.hazards);
    this.nodules = snapshot.nodules;
    this.crystal = snapshot.crystal;

    // First sight of our own force: open the camera on the base rather than
    // the whole map — a commander starts at home. The dolly distance shows
    // the base and its home field with water enough to read approach vectors;
    // left at map-fit until the conn view exists to take the order.
    if (!this.cameraCentered && (this.units.length > 0 || this.structures.length > 0)) {
      let cx = 0;
      let cy = 0;
      let count = 0;
      for (const u of this.units) {
        cx += u.x;
        cy += u.y;
        count++;
      }
      for (const s of this.structures) {
        cx += s.x;
        cy += s.y;
        count++;
      }
      if (this.conn !== null) {
        this.cameraCentered = true;
        if (this.studySlice) this.openStudy(cx / count, cy / count);
        else this.conn.focusWorld(cx / count, cy / count, HOME_DOLLY_M);
      }
    }

    const now = performance.now();
    const acquired: number[] = [];
    const turned = new Set<number>();
    for (const contact of snapshot.contacts) {
      // Log an event when a contact is first heard, and again whenever what
      // the player knows about it *changes* tier. Re-reporting an unchanged
      // contact five times a second would bury the events that matter.
      const previous = this.tracked.get(contact.id);
      if (previous === undefined || previous.contact.tier !== contact.tier) {
        this.emitContactEvent(contact, snapshot.tick, previous === undefined);
      }
      // Acquisition, not merely "is a track": a contact that flickers at the
      // Tier-4 boundary must not strobe. What is found here is timed below, once
      // it is known which of them a ping found.
      const held = previous?.trackTick ?? null;
      const tracked = contact.tier >= ResolutionTier.Track;
      // Brackets and a tone say a hull can be shot at exactly, and a place cannot
      // (docs/audio-direction.md §3, #2567).
      const lockable = tracked && contact.place === undefined;
      if (lockable && (held === null || snapshot.tick - held > REACQUIRE_S * SIM.TICK_HZ)) {
        acquired.push(contact.id);
      }
      // An hp drop between two live Tier-4 readings: the bar the player is
      // already reading fell, and the track flashes and sprays where it did.
      if (this.trackHits.observe(previous, contact, now)) {
        this.lastTrackHitAt = {
          x: contact.x,
          y: contact.y,
          depthM: contact.depth ?? null,
          atMs: now,
        };
      }
      // Tier 3 names the hull; Tier 4 draws it. Starting the decode on the
      // tier *below* the one that needs it is the whole prefetch (#834): a
      // classification is a tier of lead time, and a sprite still decoding
      // when the track lands would show the outline for a beat and then pop.
      // Both calls are memoised per kind and faction, so this is a map lookup
      // five times a second and not a decode.
      if (contact.faction !== undefined) {
        if (contact.kind !== undefined) {
          loadHullArt(contact.kind, contact.faction).catch(() => {});
        } else if (contact.structure !== undefined) {
          loadStructureArt(contact.structure, contact.faction).catch(() => {});
        }
      }
      // A creature that has turned: one row, one voice, and the mark (roused.ts).
      const roused = this.isRousedContact(contact);
      const rousedTick = previous?.rousedTick ?? null;
      const news = roused && hasTurned(rousedTick, snapshot.tick);
      if (news) {
        turned.add(contact.id);
        this.emitContactEvent(contact, snapshot.tick, false, ROUSED_ROW);
      }
      // Timed by the mark and not by the turn: one that lets go and takes hold again is
      // no news, and its strokes have been down for all that. Its next thump may be as
      // much as `ROUSED_WAIT.LEAST_S` off (contactVoice.ts), so the strokes wait that out.
      const wereUp =
        previous !== undefined &&
        this.isRousedContact(previous.contact) &&
        now - previous.lastSeenMs <= LIVE_TRACK_MS;
      const comeUpMs = news ? now : now + ROUSED_WAIT.LEAST_S * 1000;
      const hacklesMs = wereUp ? previous.hacklesMs : comeUpMs;
      this.tracked.set(contact.id, {
        contact,
        lastSeenMs: now,
        firstSeenMs: previous?.firstSeenMs ?? now,
        trackTick: tracked ? snapshot.tick : held,
        rousedTick: roused ? snapshot.tick : rousedTick,
        hacklesMs,
      });
    }

    // Residue the player has just come within earshot of. After the contact
    // loop so that a fight and the mark it left read in that order in the log,
    // which is the order they happened in.
    for (const mark of newlyAudibleMarks(snapshot.marks, this.loggedMarks)) {
      this.emitMarkEvent(mark, snapshot.tick);
    }

    // The player's own half first: what a ping found has to be known before the
    // contacts it found are described.
    const own = this.selfAudioFrame(snapshot, now);
    const echoes = new Map(own.returns.map((echo) => [echo.contactId, returnDelayS(echo.rangeM)]));
    // A lock says that this became exact, and one still waiting for its echo is not
    // said of a contact the water no longer holds: a hull the ping found and lost
    // would be told as a track a second after it stopped being one. It has not been
    // acquired either, so if it comes back it locks then.
    const calledOff: number[] = [];
    for (const [id, at] of this.lockFlash) {
      const entry = this.tracked.get(id);
      if (at <= now || entry?.trackTick === snapshot.tick) continue;
      this.lockFlash.delete(id);
      if (entry !== undefined) entry.trackTick = null;
      calledOff.push(id);
    }
    const locks = new Map<number, number>();
    let waiting = 0;
    for (const id of acquired) {
      // A ping finds everything in its radius on one tick, so each lock waits
      // for its contact's echo: ahead of the sweep it gave the answer away.
      const inS = echoes.get(id) ?? waiting++ * LOCK_GAP_S;
      locks.set(id, inS);
      this.lockFlash.set(id, now + inS * 1000);
    }
    this.callbacks.onContactAudio({
      ...this.contactAudioFrame(snapshot.tick, now, locks, turned),
      calledOff,
    });
    this.callbacks.onSelfAudio(own);
    this.noteOwnDepots(snapshot.tick);
    this.callbacks.onMarkAudio(this.markIntensity());
    this.callbacks.onTunedAudio(this.tunedAudioFrame(now));

    // Drop selections and motion history for entities that no longer exist.
    const alive = new Set<number>();
    // A craft is never in hand (docs/ui-ux.md §9), and the server hands freed ids
    // out again: one may carry the id of a hull that sank in hand (#2495).
    for (const unit of this.units) if (!isCraft(unit)) alive.add(unit.id);
    // A hull in a hold is alive and still the player's: a control group that
    // sailed aboard a Freighter is the same group when it lands.
    for (const unit of this.cargo) alive.add(unit.id);
    for (const structure of this.structures) alive.add(structure.id);
    for (const id of this.selected) {
      if (!alive.has(id)) this.selected.delete(id);
    }
    // Pruned by age, never by aliveness: the blow that killed a hull outlives
    // it by design, and an entry is moot once its engagement window has run.
    for (const [id, hit] of this.underFire) {
      if (snapshot.tick - hit.tick >= UNDER_FIRE_REARM_TICKS) this.underFire.delete(id);
    }
    while (this.losses.length > 0 && now - this.losses[0]!.atMs >= LOSS_MARK_MS) {
      this.losses.shift();
    }
  }

  /**
   * The player's own force, reduced to what the mix needs.
   *
   * Also where the server's self-events are turned into things the *screen*
   * shows, because §11 makes an audible fact with no visual equivalent a bug —
   * and the exposure strike is the one cue in the game the doc admits has "no
   * visual equivalent that arrives sooner". Sooner is not the same as never:
   * a strike that carries a bearing gets a screen-edge flash on it, arriving
   * with the sound rather than before it. One with none gets its log row: a
   * fallback no server tick reaches since #1300, so #1306 has nothing to mark.
   */
  private selfAudioFrame(snapshot: EchoSnapshot, now: number): SelfAudioFrame {
    // A ping gives a side one bearing (#1290), on the same pass as every hull
    // it tells (#1300), so no server tick carries exposures without one. The
    // fallback stays: the mix strikes once, unpanned, and the log writes that
    // one strike's row.
    let bareRowDue = !snapshot.selfEvents.some(
      (event) => event.kind === SelfEventKind.Exposed && event.bearing !== undefined
    );
    for (const event of snapshot.selfEvents) {
      switch (event.kind) {
        case SelfEventKind.Ping: {
          // A routine ping is not answered: what it finds is news on the contact
          // bus already, and nobody is sitting waiting for the echo.
          if (event.routine === true) break;
          const unit = this.units.find((u) => u.id === event.unitId);
          if (unit !== undefined) this.ownPing = { x: unit.x, y: unit.y, atMs: now };
          // The noise went out even if the hull was sunk before this snapshot, as its
          // sweep still sounds. The echoes wait on a hull that is there to hear them.
          const from = this.ownEntity(event.unitId);
          if (from !== undefined) {
            this.pingWaves.set(event.unitId, { x: from.x, y: from.y, atMs: now });
          }
          break;
        }
        case SelfEventKind.BreakSilence:
          this.brokeSilence.set(event.unitId, now);
          break;
        case SelfEventKind.Exposed:
          if (event.bearing !== undefined) {
            this.exposureFlashes.push({ bearing: event.bearing, atMs: now });
            // §10's long-pending row, now that the flag exists to write it
            // from. Logged at the fidelity sent: a bearing, never a position.
            this.callbacks.onContactEvent({
              id: `own:${this.ownRowSeq++}`,
              tick: snapshot.tick,
              tier: ResolutionTier.Silent,
              fresh: true,
              label: 'you were pinged',
              bearingDeg: compassDeg(event.bearing),
            });
          } else if (bareRowDue) {
            // Lit, and nothing about from where: the log prints "bearing
            // unknown". A fallback no server tick reaches since #1300.
            bareRowDue = false;
            this.callbacks.onContactEvent({
              id: `own:${this.ownRowSeq++}`,
              tick: snapshot.tick,
              tier: ResolutionTier.Silent,
              fresh: true,
              label: 'you were pinged',
            });
          }
          break;
        case SelfEventKind.Damaged: {
          // The first blow of an engagement gets the row and the cue; the
          // rounds after it are the same fight (docs/ui-ux.md §5). The scope
          // pulse refreshes regardless — it is state, not news — and the
          // mixer measures this same window in the same ticks, so the ear and
          // the record cannot disagree about what one engagement is.
          const subject = this.ownEntity(event.unitId);
          const fight = engagementOf(event);
          const last = this.underFire.get(fight);
          if (subject !== undefined) {
            this.underFire.set(fight, {
              tick: snapshot.tick,
              atMs: now,
              x: subject.x,
              y: subject.y,
            });
          }
          if (last === undefined || snapshot.tick - last.tick >= UNDER_FIRE_REARM_TICKS) {
            // Nobody is shooting at a hull in a line its own commander raised (#2657).
            const what = event.ownLine === true ? 'in your own line' : 'under fire';
            this.emitOwnForceEvent(snapshot.tick, event.unitId, what);
          }
          break;
        }
        case SelfEventKind.HarvesterIdle:
          // The name prefix makes this read "Harvester idle — mined out".
          this.emitOwnForceEvent(
            snapshot.tick,
            event.unitId,
            event.idleReason === HarvestIdleReason.NoDepot ? 'idle — no yard' : 'idle — mined out'
          );
          break;
        case SelfEventKind.WentLoud: {
          // The other half of §3's sentence, which the meter's flash had been
          // carrying alone: "the meter flashes once and the contact log
          // records it". The flash says *something* crossed; the row says
          // which hull, and is focusable, so "why did they find me?" has an
          // answer with a name and a place on it (#623).
          //
          // Not derived from `peakSig` here, and that is the whole reason it
          // is a server event: the bar is a max, so a second hull going loud
          // under a louder one never moves it, and a client-side edge detector
          // would have written one row for the fleet instead of one per hull —
          // and named whichever hull happened to be the maximum.
          // The court's stripped scouts can only cross the red stop by diving.
          const scoutDive =
            this.atSorrowgate &&
            this.units.some((u) => u.id === event.unitId && u.kind === UnitKind.LightScout);
          this.emitOwnForceEvent(
            snapshot.tick,
            event.unitId,
            scoutDive ? 'went loud — diving' : 'went loud'
          );
          break;
        }
        case SelfEventKind.ToneEnded: {
          const { tone } = event;
          this.toneSigUntil.set(event.unitId, snapshot.tick + SIM.TICK_HZ / SIM.ECHO_HZ);
          // One that breaks as it begins is a hull passing a mark, and no news.
          if (tone === undefined || tone.heldS < 1) break;
          const { ofS, doing } = tone;
          const [broke, held] =
            doing === undefined
              ? ['broke its tone', `held its tone for ${ofS} s`]
              : [`stopped ${doing}`, `finished ${doing}`];
          this.emitOwnForceEvent(
            snapshot.tick,
            event.unitId,
            tone.heldS < ofS
              ? `${broke} at ${Math.floor(tone.heldS)} s of ${ofS}`
              : `${held}${tone.answered === true ? ' \u2014 the crystal answers' : ''}`
          );
          break;
        }
        case SelfEventKind.Lost: {
          const { loss } = event;
          if (loss === undefined) break;
          const { x, y, kind, structure, cause } = loss;
          const stats = kind !== undefined ? statsFor(kind) : structureStatsFor(structure!);
          this.losses.push({ x, y, atMs: now });
          this.writeOwnRow(
            snapshot.tick,
            { x, y, name: this.ownEntity(event.unitId)?.name ?? stats.name },
            cause === undefined ? 'lost' : `lost — ${LOSS_CAUSE_WORDS[cause]}`
          );
          break;
        }
        case SelfEventKind.SourBleed:
          // §11's half of the bite. The card and the ribbon already carry the
          // *states*, but only for the hull the player happens to be looking
          // at; the moment the ledger opens is news about a named hull, and a
          // player watching a different card would otherwise never learn it.
          this.emitOwnForceEvent(snapshot.tick, event.unitId, 'sour — bleeding');
          break;
      }
    }

    // §11's half of the Sounder's call, and as bare as the call is: no bearing, so the
    // detail column says there is none to be had, no focus, and no name for it.
    if (snapshot.sounderCall === true) {
      // Follow the open order, not a client timer or a count of calls heard before a reconnect.
      const holding = this.atSorrowgate && this.missionMarks.some((mark) => mark.id === 'arch');
      this.callbacks.onContactEvent({
        id: `own:${this.ownRowSeq++}`,
        tick: snapshot.tick,
        tier: ResolutionTier.Silent,
        fresh: true,
        label: holding
          ? 'something is coming — hold at the arch'
          : 'something is coming — get clear',
      });
    }

    // A row for each kind that went off, however many did: §11's half of the bang, and all
    // that stays on the screen of one that no hull was near enough to hear the site of.
    const spent = this.goneOff.read(snapshot.ordnance);
    for (const kind of new Set(spent.map((piece) => piece.kind))) {
      const went = spent.filter((piece) => piece.kind === kind);
      const { name } = ordnanceStatsFor(kind);
      this.writeOwnRow(
        snapshot.tick,
        {
          x: went.reduce((sum, { x }) => sum + x, 0) / went.length,
          y: went.reduce((sum, { y }) => sum + y, 0) / went.length,
          name: went.length === 1 ? name : `${went.length} ${name.toLowerCase()}s`,
        },
        'went off'
      );
    }

    // And one for the plateau's bells, however many rang: they are own noise and no contact,
    // so it is all that stays on the screen of them. The count is what a restart says.
    const { bells } = snapshot;
    if (bells !== undefined) {
      const { call, rows: rang } = bells;
      this.rungRows = rang;
      this.writeOwnRow(
        snapshot.tick,
        {
          x: rang.reduce((sum, { x }) => sum + x, 0) / rang.length,
          y: rang.reduce((sum, { y }) => sum + y, 0) / rang.length,
          name: rang.length === 1 ? 'Bell' : `${rang.length} bells`,
        },
        `rang — ${BELL_CALL_WORDS[call]}`
      );
    }

    const { under, storm, bursts, rows } = this.ventWatch.read(snapshot.hazards, this.units);
    for (const { x, y, hulls, what } of rows) {
      // One row however many are over it, as it is one sound: it is one vent or one
      // storm, and one thing to do about it. One hull is where it is, and several are
      // where the vent is.
      const [hull] = hulls;
      this.writeOwnRow(
        snapshot.tick,
        hull !== undefined && hulls.length === 1
          ? { x: hull.x, y: hull.y, name: statsFor(hull.kind).name }
          : { x, y, name: `${hulls.length} hulls` },
        what
      );
    }

    // The same peak the HUD draws, recomputed here rather than read off
    // `snapshot.peakSig`, because this loop is already walking every unit for
    // the silence and sour figures and the max costs nothing on the way past.
    // It used to be a *different* number: until #623 the server folded
    // structures into `peakSig`, so a base six kilometres away would have
    // pinned the self bed at "full plant" for the whole match, and the bed
    // refused the HUD's figure on exactly that ground. Both sets are now the
    // player's units. See SelfAudioFrame.fleetSig.
    let fleetSig = 0;
    let allSilent = this.units.length > 0;
    // Worst sour in the fleet, for the same reason SIG is a peak — see
    // SelfAudioFrame.sourS. Server-sent seconds, never a client-side clock: a
    // hull that leaves the Lid starts recovering immediately, and reading the
    // number back each tick is what lets the texture fall with it.
    let worstSour = 0;
    let quieted = false;
    let tone: ToneHeard | undefined;
    let plantSig = 0;
    for (const unit of this.units) {
      if (unit.sig > fleetSig) fleetSig = unit.sig;
      if (unit.sounding === undefined) {
        if ((this.toneSigUntil.get(unit.id) ?? -1) < snapshot.tick) {
          plantSig = Math.max(plantSig, unit.sig);
        }
      } else {
        const { heldS, ofS, sig } = unit.sounding;
        const held = { sig, share: heldS / ofS };
        if (toneGainFor(held) > toneGainFor(tone)) tone = held;
      }
      // A hull with its drive cut is quieter than one running silent, and the
      // order that cuts it ends the silent running, so a fleet that went a step
      // further used to hear the ocean close again (#2229).
      const posture = unit.silentRunning || unit.engineOff;
      if (!posture) {
        allSilent = false;
        this.swellOwed.add(unit.id);
      } else if (isQuiet(posture, unit.sig) && this.swellOwed.delete(unit.id)) {
        // Once it has gone quiet, and not when it is told to: with a shot still
        // ringing or a dive to finish it is as loud as it was. And once for the
        // order, or every shot of a hull with its drive cut would be another.
        quieted = true;
      }
      const sour = unit.sourS ?? 0;
      if (sour > worstSour) worstSour = sour;
    }

    // Held for the HUD, which has no other source for it: the band label inks
    // itself by whether the whole force is running silent, and says so only while
    // it is quiet as well. A stopped fleet that is firing or diving is not.
    this.fleetSilent = isQuiet(allSilent, fleetSig);

    const tolling = this.rungRows && bellsFrom(this.rungRows, (row) => this.fromEar(row));

    return {
      tick: snapshot.tick,
      fleetSig,
      silentRunning: allSilent,
      plantSig,
      ...(tone === undefined ? {} : { tone }),
      quieted,
      sourS: worstSour,
      events: snapshot.selfEvents.map((event) => {
        const contactId = this.pingerOf(event, snapshot.contacts);
        return contactId === undefined ? event : { ...event, contactId };
      }),
      returns: this.pingReturns(now),
      ...(snapshot.sounderCall === true ? { sounderCall: true } : {}),
      ...(under === undefined ? {} : { vent: { ...under, pan: this.fromEar(under).pan } }),
      ...(storm === undefined ? {} : { storm: { ...storm, pan: this.fromEar(storm).pan } }),
      bursts: this.heardBursts(bursts),
      bangs: spent.map((piece) => {
        const { rangeM, pan } = this.fromEar(piece);
        return { pan, near: Math.max(0, 1 - rangeM / BANG_FAR_M) };
      }),
      ...(tolling === null ? {} : { tolling }),
      ...(bells === undefined ? {} : { bells: { call: bells.call, bells: tolling! } }),
      crossed: this.layerWatch.read(this.units, this.hullInHand()?.id),
      yawRad: this.earYawRad(),
      ...(this.conn?.flying ? { right: this.conn.audioRight } : {}),
    };
  }

  /**
   * The hull in hand: the one whose depth the readout gives (`drawDepthRibbon`), and whose side
   * of the thermocline the mix is heard from (docs/audio-direction.md §9, "Crossing the layer").
   * Found without filling `selectedUnits`' cache, since both who ask do so while a snapshot is
   * being applied and the selection has yet to let go of what it lost.
   */
  private hullInHand(): OwnUnit | undefined {
    return this.units.find((unit) => this.selected.has(unit.id));
  }

  /** How far a place is from the ear over the ground, and where across the picture. */
  private fromEar(place: Placed): { rangeM: number; pan: number } {
    const ear = this.earPosition();
    const [dx, dy] = [place.x - ear.x, place.y - ear.y];
    return { rangeM: Math.hypot(dx, dy), pan: this.heardPan(dx, dy, this.depthOf(place)) };
  }

  /**
   * How deep a placed sound is: its own depth, or the ground's as it is drawn for what has
   * none on the wire. A vent and a storm are where their rings lie (#2524).
   */
  private depthOf({ x, y, depth }: Placed): number | undefined {
    return depth ?? this.conn?.drawnDepthAt(x, y);
  }

  /** The vents that went off and can be heard to: under a hull, or near enough to the ear. */
  private heardBursts(bursts: readonly VentBurst[]): BurstHeard[] {
    return bursts
      .map((burst) => {
        const { rangeM, pan } = this.fromEar(burst);
        return { pan, near: Math.max(0, 1 - rangeM / BURST_EARSHOT_M), caught: burst.caught };
      })
      .filter(({ near, caught }) => caught || near > 0);
  }

  /**
   * Whose ping a strike was, where the chart can say: the contact that stands on its
   * bearing from the hull it lit, inside a ping's reach.
   *
   * The server names nobody, so that a side lit by something it cannot hear back is
   * not handed a fix (`SelfEvent.bearing`). But a ping is the loudest thing a hull
   * does, and its sender was on the same snapshot, on that bearing to the last digit,
   * in 258 of 259 counted strikes. Only a contact that is drawn where it is can be:
   * the odd one was a smudge, and a pinger that crystal has misplaced is not on its
   * own bearing either. Then a strike is nobody's.
   */
  private pingerOf(event: SelfEvent, contacts: readonly Contact[]): number | undefined {
    if (event.kind !== SelfEventKind.Exposed || event.bearing === undefined) return undefined;
    const lit = this.ownEntity(event.unitId);
    if (lit === undefined) return undefined;
    const [east, south] = [Math.cos(event.bearing), Math.sin(event.bearing)];
    let who: number | undefined;
    let least = ON_BEARING_M;
    for (const { id, tier, x, y } of contacts) {
      if (tier < ResolutionTier.Classification) continue;
      const along = (x - lit.x) * east + (y - lit.y) * south;
      const across = Math.abs((y - lit.y) * east - (x - lit.x) * south);
      if (along < 0 || along > ACTIVE_SONAR.REVEAL_RADIUS_M || across > least) continue;
      who = id;
      least = across;
    }
    return who;
  }

  /**
   * Echoes from the player's own ping, ranged from the hull that sent it.
   *
   * Only while a ping is actually resolving: outside that window a Tier-4
   * contact is one the player earned some other way, and giving it a return
   * would tell them a ping found something it never touched. For the same
   * reason, only what *this* snapshot carries: the ping resolves everything in
   * its radius on the tick it goes out, so a track still fading on the chart
   * and absent here is water the ping has just shown to be empty, and the usual
   * reason to ping it is to ask (#2229).
   *
   * Ranged from the hull that pinged, because that is what delays an echo, and
   * placed from the ear, because every sound is heard on the side its contact is
   * drawn: placed from the hull too, a contact between the hull and the middle
   * of the screen answered in one ear and sounded in the other.
   */
  private pingReturns(now: number): PingReturn[] {
    const ping = this.ownPing;
    if (ping === null) return [];
    if (now - ping.atMs > ACTIVE_SONAR.REVEAL_DURATION_S * 1000) {
      this.ownPing = null;
      return [];
    }

    const out: PingReturn[] = [];
    const ear = this.earPosition();
    for (const entry of this.tracked.values()) {
      const contact = entry.contact;
      if (contact.tier < ResolutionTier.Track || entry.lastSeenMs !== now) continue;
      const dx = contact.x - ping.x;
      const dy = contact.y - ping.y;
      const rangeM = Math.hypot(dx, dy);
      if (rangeM > ACTIVE_SONAR.REVEAL_RADIUS_M) continue;
      const pan = this.heardPan(contact.x - ear.x, contact.y - ear.y, contact.depth);
      out.push({ rangeM, pan, contactId: contact.id });
    }
    // Returns are only scheduled on the tick the sweep goes out; after that
    // the same contacts are still resolved, and replaying them every tick
    // would turn a sweep into a stutter.
    this.ownPing = null;
    return out;
  }

  /**
   * Where the player is listening from: over the camera's focus
   * (docs/audio-direction.md), which is what the screen's centre is on at every
   * tilt. Asked of the ground under the centre, the ear went to the map's edge
   * once a view looked up past it (#2370). Before the conn exists there is no
   * rendered position to match, and the map origin is as honest as any.
   *
   * Shared by the contact picture and the tuned bed so the two cannot disagree
   * about where the ear is — a bed centred somewhere the contacts are not
   * would put the water and the things in it in different rooms.
   */
  private earPosition(): { x: number; y: number } {
    if (this.conn === null) return { x: 0, y: 0 };
    if (this.conn.flying) return this.conn.eyePosition;
    // The conn view holds its focus on the map, a placed mission's rectangle
    // included (docs/world-map.md §7.4 rule 1).
    const { xM: x, yM: y } = this.conn.frame;
    return { x, y };
  }

  /**
   * Which way the ear faces: the conn camera's turn, radians anticlockwise
   * from north (`screenPan.ts` says which way), or north with no conn view.
   * The ear turns with the picture, so a contact drawn on the left sounds on
   * the left (#1324).
   */
  private earYawRad(): number {
    return this.conn?.headingRad ?? 0;
  }

  /** How high the ear stands over the ground it listens from (`screenPan.ts`). */
  private earHeightM(): number {
    return (this.conn?.distanceM ?? 0) * EAR_HEIGHT_SHARE;
  }

  /**
   * Where across the picture a point `dx`, `dy` from the ear is heard, -1 to 1.
   *
   * One place, so a contact, its echo and anything placed later cannot disagree
   * about it. In flight the ear is the eye, and stands where the eye does.
   */
  private heardPan(dx: number, dy: number, depthM: number | undefined): number {
    if (this.conn?.flying !== true) {
      return screenPan(dx, dy, this.earYawRad(), this.earHeightM());
    }
    const height =
      depthM === undefined ? 0 : (this.conn.eyePosition.depthM - depthM) * DEPTH_VISUAL_M_PER_M;
    return screenPan(dx, dy, this.conn.audioRight, height);
  }

  /**
   * The contact picture as the mix is allowed to hear it.
   *
   * Two things this method exists to guarantee, both from
   * docs/audio-direction.md §3:
   *
   * - **Freshness is shared with the ghost markers.** It is computed here from
   *   the same `tracked` map and the same `PERSISTENCE.GHOST_MARKER_DECAY_S`
   *   that `drawContacts` fades on, so a voice and its marker cannot end up
   *   telling the player different things about how stale a contact is.
   * - **Tier 1 carries no bearing and no range.** Not blurred ones, not
   *   placeholder ones: the fields are absent. A Tier-1 contact's reported
   *   position *is* the listener's own, so there is genuinely nothing to
   *   report, and a consumer downstream cannot misuse a field that is not
   *   there.
   *
   * Bearing is measured from the camera centre, because the Tier-4 row of §3's
   * table asks for spatialisation "matched to the rendered position" — the ear
   * is where the player is looking — and turned with the camera, because the
   * rendered position turns with it (#1324).
   */
  private contactAudioFrame(
    tick: number,
    now: number,
    locks: ReadonlyMap<number, number>,
    turned: ReadonlySet<number>
  ): ContactAudioFrame {
    const decayMs = PERSISTENCE.GHOST_MARKER_DECAY_S * 1000;
    const ear = this.earPosition();
    const inHand = this.hullInHand();

    const entries: ContactAudioEntry[] = [];
    for (const entry of this.tracked.values()) {
      const contact = entry.contact;
      if (contact.tier === ResolutionTier.Silent) continue;
      const age = now - entry.lastSeenMs;
      if (age > decayMs) continue;

      const audio: ContactAudioEntry = {
        id: contact.id,
        tier: contact.tier,
        biome: this.biomeAt(contact.x, contact.y),
        freshness: 1 - age / decayMs,
      };
      // Identity, under an explicit tier gate rather than on the server's good
      // behaviour. The Echo Layer resolves exactly one of the three and only
      // at Tier 3+, so this changes nothing today; it is here because the mix
      // is one layer further from the wire than the drawing is, and #618 was
      // the mix asserting an identity nobody sent.
      if (contact.tier >= ResolutionTier.Classification) {
        if (contact.faction !== undefined) audio.faction = contact.faction;
        if (contact.fauna !== undefined) audio.fauna = contact.fauna;
        if (contact.ordnance !== undefined) audio.ordnance = contact.ordnance;
        // And its side of the layer, under the same gate: that takes two depths, and the
        // contact's is a Tier-3 fact. By the rule the server prices a pair with, in which
        // whatever is inside the duct is across from nothing.
        if (
          inHand !== undefined &&
          contact.depth !== undefined &&
          thermoclineFactor(inHand.depth, contact.depth) === THERMOCLINE.ACROSS
        ) {
          audio.across = true;
        }
      }
      if (contact.tier >= ResolutionTier.Bearing) {
        const dx = contact.x - ear.x;
        const dy = contact.y - ear.y;
        // An angle, because a bearing is what the tier earned; the one whose
        // cosine is where the contact is drawn, because that is what is panned.
        audio.bearing = Math.acos(this.heardPan(dx, dy, contact.depth));
        audio.rangeM = Math.hypot(dx, dy);
      }
      // Off this snapshot and no older one. A ghost of a creature that had turned
      // slows like any other, or the mix would say that it is still coming.
      if (entry.rousedTick === tick) audio.roused = true;
      if (turned.has(contact.id)) audio.turned = true;
      const lockInS = locks.get(contact.id);
      if (lockInS !== undefined) audio.lockInS = lockInS;
      entries.push(audio);
    }

    return { tick, entries };
  }

  /**
   * The water the player is in, and the interval standing in it —
   * docs/audio-direction.md §9, "Tuned water".
   *
   * Five readings, all off things the client already holds. The crystal share
   * and the rise are the terrain grid, which is public chart data every
   * commander has. So are the atlas, which says whose water the ear is in, and
   * a placed map's ground, which may name its chapter-house (#2466). The
   * corridor is an inference over own structures and Tier-4 tracks — see
   * `corridorFrom`, which owns the argument for why that is an instrument
   * rather than a leak.
   *
   * **Own and tracked nodes are two pools, never one.** Pairing is
   * per-commander (docs/mission-standing-wave.md §4), so a pool that mixed
   * them would sound a corridor nobody built. The louder of the two readings
   * wins, which is the doctrine as well as the mix: the Fifth is closed
   * against them and against us, and the water does not care who raised the
   * line standing in it.
   */
  private tunedAudioFrame(now: number): TunedInputs {
    const terrain = this.terrain;
    if (terrain === null) {
      return {
        shares: [],
        crystal: 0,
        riseM: 0,
        corridor: null,
        ownCorridor: null,
        region: NOBODYS,
      };
    }
    const ear = this.earPosition();

    const cellM = terrain.cellM;
    const reach = Math.max(1, Math.round(TUNED.EAR_RADIUS_M / cellM));
    const col = Math.floor(ear.x / cellM);
    const row = Math.floor(ear.y / cellM);
    let sampled = 0;
    // Cells of each biome, by the enum's own index: the crystal share is one of
    // them, and the water's own bed is mixed from all six (§9).
    const cells = new Array<number>(6).fill(0);
    // A square rather than a disc: the corners are 1.4 radii out, the bed is
    // an average, and a disc test would cost a hypot per cell inside §12's
    // 1 ms tick to move a fraction by a few percent.
    for (let r = row - reach; r <= row + reach; r++) {
      if (r < 0 || r >= terrain.rows) continue;
      for (let c = col - reach; c <= col + reach; c++) {
        if (c < 0 || c >= terrain.cols) continue;
        sampled++;
        cells[terrain.biomes[r * terrain.cols + c]!]!++;
      }
    }
    const shares = cells.map((count) => (sampled === 0 ? 0 : count / sampled));
    const crystal = shares[Biome.ResonanceField]!;

    // The chord's rise, measured from the deepest crystal on the map rather
    // than from the ground next door: a chapter-house is cut into the
    // formation that stands proudest of its slope, and "proudest" is a fact
    // about the slope and not about the cell beside it.
    const cellIndex =
      Math.min(terrain.rows - 1, Math.max(0, row)) * terrain.cols +
      Math.min(terrain.cols - 1, Math.max(0, col));
    const floorHere = terrain.floor[cellIndex] ?? 0;
    const datum = this.crystalDatum();
    const riseM = crystal > 0 && datum > 0 ? Math.max(0, datum - floorHere) : 0;

    const activeSig = structureStatsFor(StructureKind.SoundingSpire).sigActive;
    const own: TunedNode[] = [];
    for (const structure of this.structures) {
      if (structure.kind !== StructureKind.SoundingSpire) continue;
      // Completed and singing. A site is not a node, and a node humming at 30
      // is a node holding nothing (docs/mission-standing-wave.md §4).
      if (structure.buildProgress < 1 || structure.sig < activeSig) continue;
      if (structure.maxHp <= 0) continue;
      const { x, y, depth } = structure;
      own.push({ x, y, depth, hpFraction: structure.hp / structure.maxHp });
    }

    // The other side of §8's sentence. A track is the tier that carries hull,
    // so it is the tier at which somebody else's line can be heard failing —
    // and a ghost is not a track, so the same decay window the contact picture
    // applies is applied here.
    const decayMs = PERSISTENCE.GHOST_MARKER_DECAY_S * 1000;
    const tracked: TunedNode[] = [];
    for (const entry of this.tracked.values()) {
      const contact = entry.contact;
      if (contact.structure !== StructureKind.SoundingSpire) continue;
      if (contact.tier < ResolutionTier.Track) continue;
      if (contact.hp === undefined || contact.maxHp === undefined || contact.maxHp <= 0) continue;
      if (now - entry.lastSeenMs > decayMs) continue;
      const { x, y } = contact;
      const depth = this.depthOf(contact) ?? 0;
      tracked.push({ x, y, depth, hpFraction: contact.hp / contact.maxHp });
    }

    const panAt: PanAt = (dx, dy, depthM) => this.heardPan(dx, dy, depthM);
    const mine = corridorFrom(own, ear, panAt);
    const theirs = corridorFrom(tracked, ear, panAt);
    const corridor = worthHearing(mine, theirs);

    const region = regionOnMap(this.map?.id, ear, terrain);
    const inHouse = houseOnMap(this.map?.id, ear);
    return { shares, crystal, riseM, inHouse, corridor, ownCorridor: mine, region };
  }

  /**
   * The deepest floor among the map's crystal cells — the chord's datum.
   *
   * One sweep of the grid, cached until the ground changes. A map with no
   * crystal on it returns 0, which `tunedAudioFrame` reads as "no chord", and
   * that is correct: there is no chapter-house country on a map with no
   * crystal country.
   */
  private crystalDatum(): number {
    const cached = this.crystalFloorDatum;
    if (cached !== null) return cached;
    const terrain = this.terrain;
    if (terrain === null) return 0;
    let deepest = 0;
    for (let i = 0; i < terrain.biomes.length; i++) {
      if (terrain.biomes[i] !== Biome.ResonanceField) continue;
      const floor = terrain.floor[i] ?? 0;
      if (floor > deepest) deepest = floor;
    }
    this.crystalFloorDatum = deepest;
    return deepest;
  }

  /**
   * An own hull or structure, from this snapshot or the one before it.
   *
   * The fallback is what makes a killing blow reportable: the event describes
   * the interval that ended with this snapshot, and a hull the blow destroyed
   * is no longer in it.
   */
  private ownEntity(entityId: number): OwnSubject | undefined {
    const unit =
      this.units.find((u) => u.id === entityId) ??
      this.previousUnits.find((u) => u.id === entityId);
    // By the name its card has, so a row says which of several it was (§9, #2600).
    if (unit !== undefined) {
      return { x: unit.x, y: unit.y, name: unit.callsign ?? statsFor(unit.kind).name };
    }
    const structure =
      this.structures.find((s) => s.id === entityId) ??
      this.previousStructures.find((s) => s.id === entityId);
    if (structure === undefined) return undefined;
    return { x: structure.x, y: structure.y, name: structureStatsFor(structure.kind).name };
  }

  /**
   * §10's passive exposure rows — the record of *when they heard you*.
   *
   * Needs no server change, and that is a statement about what is already on
   * the wire rather than a shortcut: `ExposureReport` arrives resolved every
   * snapshot, and until now its only reader was the transient `TRACKED xn`
   * label, so the one exposure the log could write was `'you were pinged'` —
   * active sonar, the loudest and rarest way to be found. Everything quieter
   * left no trace at all, which is the half of "why did they find me?" a
   * player could not answer.
   *
   * Written on a tier that has held for EXPOSURE_SETTLE_TICKS, in either
   * direction. The settle is not a smoothing filter over a noisy input — the
   * input is exact — it is §10's own rule about what deserves a row: a hull
   * sitting on a detection threshold crosses it back and forth at the Echo
   * rate, and ten rows a second saying "heard / lost / heard" would bury the
   * one crossing that mattered under the nine that did not. It costs the
   * record exposures shorter than a second, which were never the answer to a
   * question asked after the fact.
   *
   * `'they lost you'` earns the same patience for a second reason: it is the
   * only row here that makes a claim about *safety*, and a claim that reverses
   * 200 ms later is worse than no claim.
   */
  private logExposureChange(tick: number): void {
    const tier = this.exposure.tier;
    if (tier === this.loggedTier) {
      this.settling = null;
      return;
    }
    if (this.settling === null || this.settling.tier !== tier) {
      this.settling = { tier, tick };
      return;
    }
    if (tick - this.settling.tick < EXPOSURE_SETTLE_TICKS) return;
    this.loggedTier = tier;
    this.settling = null;
    // Under the `---` tier the log reserves for events that are not
    // detections, alongside `'you were pinged'`. Not focusable and carrying
    // neither bearing nor range: there is nothing to move the camera to, and
    // a row that could point at a listener would be handing over the position
    // the Echo Layer spent the whole match refusing to resolve.
    this.callbacks.onContactEvent({
      id: `own:${this.ownRowSeq++}`,
      tick,
      tier: ResolutionTier.Silent,
      fresh: true,
      label:
        this.atSorrowgate && tier === ResolutionTier.Track
          ? 'they have you tracked — even quiet hulls can be heard'
          : exposureRow(tier),
      exposure: true,
    });
  }

  /**
   * A log row about the player's own force — an under-fire first blow, a
   * harvester's stall, or the Lid taking a hull (docs/ui-ux.md §5, §10). Bearing and range are measured
   * from the scope anchor like every contact row, and focus goes to the hull
   * itself: it is the player's own, fully known, so the camera may.
   */
  private emitOwnForceEvent(tick: number, entityId: number, what: string): void {
    const subject = this.ownEntity(entityId);
    if (subject !== undefined) this.writeOwnRow(tick, subject, what);
  }

  private writeOwnRow(tick: number, subject: OwnSubject, what: string): void {
    const name = subject.name;
    const entry: ContactLogEntry = {
      id: `own:${this.ownRowSeq++}`,
      tick,
      tier: ResolutionTier.Silent,
      fresh: true,
      label: `${name} ${what}`,
      own: true,
      focusX: subject.x,
      focusY: subject.y,
    };
    const from = this.scopeAnchor();
    if (from !== null) {
      const dx = subject.x - from.x;
      const dy = subject.y - from.y;
      entry.bearingDeg = (((Math.atan2(dy, dx) * 180) / Math.PI + 450) % 360) | 0;
      entry.rangeM = Math.hypot(dx, dy);
    }
    this.callbacks.onContactEvent(entry);
  }

  /**
   * A MARK row: residue that has just become audible (docs/ui-ux.md §10).
   *
   * Bearing comes off the scope anchor like every other row, and the row
   * focuses, because a mark carries a real position that the renderer is
   * already drawing at map scale — there is nothing to withhold that the
   * player is not looking at.
   *
   * What it does *not* carry is a range. §10's sample row spends that column
   * on `decaying` instead, and it is the better use of it: the distance to a
   * stain is the least interesting thing about it, while its intensity falling
   * is the reading — for the industrial hum, `shared/src/types.ts` notes that
   * intensity tracks throughput, so a hum the player watches fade is an
   * economy winding down.
   */
  private emitMarkEvent(mark: EchoMarkInfo, tick: number): void {
    // Guarded like the draw path in `echoMarks.ts`: a kind the client has no
    // word for is one the server added and this build has not learned, and a
    // row reading `undefined` is worse than a row the player never sees.
    const label = MARK_LABEL[mark.kind];
    if (label === undefined) return;
    const entry: ContactLogEntry = {
      // Once per mark id per match, so the id needs no tick in it — and must
      // not have one, or a re-heard mark would land as a second row.
      id: `mark:${mark.id}`,
      tick,
      // The `---` slot the log reserves for events that are not detections;
      // `mark` is what makes the column read MARK rather than dashes.
      tier: ResolutionTier.Silent,
      // A mark row is only ever written once, so it is always a first hearing.
      fresh: true,
      mark: true,
      label,
      focusX: mark.x,
      focusY: mark.y,
    };
    const from = this.scopeAnchor();
    if (from !== null) {
      const dx = mark.x - from.x;
      const dy = mark.y - from.y;
      entry.bearingDeg = compassDeg(Math.atan2(dy, dx));
    }
    this.callbacks.onContactEvent(entry);
  }

  /**
   * Turn a resolution into a log line.
   *
   * The rule the whole log rests on: it reports what was told, at the
   * fidelity it was told, and never sharpens an old entry when a better
   * resolution of the same contact arrives later. A log that improved its own
   * history would let a player reconstruct positions they never earned, and
   * would also destroy the thing the log is *for* — reasoning about what was
   * knowable at the time (docs/ui-ux.md §10).
   */
  private emitContactEvent(contact: Contact, tick: number, fresh: boolean, what = ''): void {
    const entry: ContactLogEntry = {
      // Tier is part of the id: one contact climbing 1 -> 3 is two events. So is what
      // it was found doing, which can come on the tick that classified it.
      id: `${tick}:${contact.id}:${contact.tier}${what}`,
      tick,
      tier: contact.tier,
      fresh,
      label: this.contactLabel(contact) + what,
    };

    // A Tier-1 report carries the *listener's* position, not the emitter's,
    // so there is no bearing in it to show. Saying "bearing unknown" is the
    // honest rendering; inventing one from the listener would be a lie.
    if (contact.tier >= ResolutionTier.Bearing) {
      const from = this.scopeAnchor();
      if (from !== null) {
        const dx = contact.x - from.x;
        const dy = contact.y - from.y;
        entry.bearingDeg = (((Math.atan2(dy, dx) * 180) / Math.PI + 450) % 360) | 0;
        entry.rangeM = Math.hypot(dx, dy);
      }
      entry.focusX = contact.x;
      entry.focusY = contact.y;
    }

    this.callbacks.onContactEvent(entry);
  }

  /**
   * Whether this is a creature told to be after something. Gated on the tier here as
   * well as at the server, for `contactAudioFrame`'s reason: under Tier 3 nothing may
   * tell a creature from a hull (docs/bestiary.md §3).
   */
  private isRousedContact(contact: Contact): boolean {
    return (
      contact.roused === true &&
      contact.fauna !== undefined &&
      contact.tier >= ResolutionTier.Classification
    );
  }

  private contactLabel(contact: Contact): string {
    if (contact.place !== undefined) return contact.place;
    if (contact.tier >= ResolutionTier.Classification) {
      // Fauna are named at Tier 3 and never before, which is the moment
      // docs/bestiary.md §3 calls "a genuine relief or a genuine problem".
      const name =
        contact.kind !== undefined
          ? statsFor(contact.kind).name
          : contact.structure !== undefined
            ? structureStatsFor(contact.structure).name
            : contact.fauna !== undefined
              ? faunaStatsFor(contact.fauna).name
              : contact.ordnance !== undefined
                ? ordnanceStatsFor(contact.ordnance).name
                : 'contact';
      const faction = contact.faction !== undefined ? FACTION_NAME[contact.faction] : '';
      return faction === '' ? name : `${faction} ${name}`;
    }
    return 'contact';
  }

  /** Move the camera to a logged position: a glide (docs/free-camera.md §4). */
  focusOn(x: number, y: number): void {
    this.conn?.glideTo(x, y);
  }

  // --- Draw ----------------------------------------------------------------

  /**
   * The keyboard's and the screen edge's share of the camera (§9): the
   * arrows while held, the edge while the pointer rests on it. Per frame,
   * by dt, so a slow frame does not pan slower.
   */
  private panFromInput(now: number): void {
    const dt = this.lastFrameMs > 0 ? Math.min(0.1, (now - this.lastFrameMs) / 1000) : 0;
    this.lastFrameMs = now;
    if (this.menuOpen || this.conn === null || dt === 0) return;
    if (this.navigating) {
      this.advanceFlight(this.flightKeys, dt);
      return;
    }
    if (this.conn.flying) return;
    let vx = 0;
    let vy = 0;
    if (this.arrowsDown.has('ArrowLeft')) vx -= 1;
    if (this.arrowsDown.has('ArrowRight')) vx += 1;
    if (this.arrowsDown.has('ArrowUp')) vy -= 1;
    if (this.arrowsDown.has('ArrowDown')) vy += 1;
    if (this.edgeScroll && this.pointerOverWater && this.marquee === null) {
      const rect = this.app.canvas.getBoundingClientRect();
      const px = this.pointerClient.x - rect.left;
      const py = this.pointerClient.y - rect.top;
      if (px <= EDGE_SCROLL_PX) vx -= 1;
      else if (px >= rect.width - EDGE_SCROLL_PX) vx += 1;
      if (py <= EDGE_SCROLL_PX) vy -= 1;
      else if (py >= rect.height - EDGE_SCROLL_PX) vy += 1;
    }
    if (vx === 0 && vy === 0) return;
    // `panBy` moves the ground with the pointer; looking right means the
    // ground goes left. A step, so the camera gathers speed and
    // settles rather than starting and stopping dead (docs/free-camera.md §4,
    // rule 3).
    this.conn.panStep(-vx * EDGE_SCROLL_PX_PER_S * dt, -vy * EDGE_SCROLL_PX_PER_S * dt);
  }

  private draw(): void {
    this.frameNowMs = performance.now();
    this.panFromInput(this.frameNowMs);
    if (this.frameNowMs - this.flightPublishedAt >= 100) this.publishFlight();
    // The world under these marks — seabed, routes, rim, embers, own hulls —
    // is the conn view's. This pass draws only what the chart language owes
    // on top, everything projected through the one shared camera.
    const now = this.frameNowMs;
    const view = this.conn?.viewRevision ?? 0;
    // The models ground ink passes behind, where they stand this frame. A
    // layer cached on the view alone redraws when one of them moves too.
    this.inkRevision = this.conn?.beginInk() ?? 0;
    const base = `${this.snapshotSeq}|${this.selectionSeq}|${view}|${this.worldRev}`;
    if (this.stale('ground', base)) this.drawBlockedGround();
    if (this.stale('nodes', `${view}|${this.worldRev}|${this.inkRevision}`)) this.drawNodes();
    // The force layers share the ring Graphics (rings, routes, a rally) and
    // the symbol pools, so they repaint together. Anything on them that
    // moves between snapshots — a gliding hull, a contracting order marker,
    // a break-silence ring — keeps them on the frame cadence while it lasts.
    const moving =
      (this.conn?.motion.animating(now) ?? false) ||
      (this.conn?.ordnanceMotion.animating(now) ?? false) ||
      // A noisemaker's mark pulses and a torpedo's arc closes: ordnance in
      // the water keeps the force ink on the frame cadence.
      this.ordnance.length > 0 ||
      this.orderMarkers.length > 0 ||
      this.brokeSilence.size > 0 ||
      this.pingWaves.size > 0;
    const force = `${base}|${this.previewPing}|${this.ordersSeq}|${moving ? now : 0}|${this.inkRevision}|${this.missionMarksKey}|${this.panelKey}`;
    const forceStale = this.stale('force', force);
    if (forceStale) this.drawRings();
    this.drawContacts();
    this.drawEdgeMarks();
    if (forceStale) {
      this.drawStructures();
      this.drawUnits();
      this.drawOrderPlans();
      this.drawMissionMarks();
    }
    // The map ends here. Every pass below paints screen space — panels, the
    // edge flash, the drag box — and sits outside the loudness ladder, which
    // ranks marks on the map (docs/map-visuals.md §5).
    this.wearDress();
    this.drawHud();
    // After the HUD, so the flash sits over the panels it warns through.
    this.drawExposureFlashes();
    this.drawMarquee();
    this.drawDepthRibbon();
    // After the ribbon: the bare hint starts past the readout's capsule.
    this.drawHintLine();
    // After the hint: the legend's words give way to its capsule.
    this.drawShallowsLegend();
    this.drawCommandBar();
    this.drawMinimap();
    this.drawSection();
    this.drawInfoPanel();
    this.syncGlass();
  }

  /**
   * Lay the glass under the HUD's panes (§12.5, rule 1): each a rectangle the
   * Console already draws, the strip, MENU, the ribbon and the console's
   * blocks. The console's band is no pane: the water stands between its
   * blocks, as it does in the frames the glass was taken from.
   */
  private syncGlass(): void {
    if (this.glass === null) return;
    const panes: PaneRect[] = [];
    // Where the DOM panels stand, read before this frame writes a pane, so
    // the read costs no second layout. Their marks are cut out with the rest.
    const holes: Array<Pick<PaneRect, 'x' | 'y' | 'w' | 'h' | 'round'>> = [];
    if (DRESS.glass !== null && floatingPanels.size > 0) {
      const origin = this.glass.host.getBoundingClientRect();
      for (const panel of floatingPanels) {
        const r = panel.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        holes.push({
          x: (r.left - origin.left) / this.uiScale,
          y: (r.top - origin.top) / this.uiScale,
          w: r.width / this.uiScale,
          h: r.height / this.uiScale,
        });
      }
    }
    if (DRESS.glass !== null) {
      const width = this.hudWidth();
      panes.push({
        key: 'strip',
        x: STRIP_PANE.side,
        y: STRIP_PANE.top,
        w: width - STRIP_PANE.side * 2,
        h: STRIP_PANE.height,
        small: true,
      });
      const tube = this.ladderTube();
      if (tube !== null) {
        const r = { x: RIBBON_PANE_X, y: tube.y - RIBBON_END, w: RIBBON_PANE_WIDTH };
        const h = tube.h + RIBBON_END * 2;
        panes.push({ key: 'ribbon', ...r, h, round: true, small: true, plain: true });
      }
      // The capsules over the console (docs/ui-ux.md §2, #2182): MENU, the depth
      // readout's while it is drawn, and the hint's while it carries a
      // refusal or an armed key's prompt. The last two in their frame's rim,
      // the hint's lit faintly in asks.
      const capsule = { round: true, small: true, plain: true } as const;
      panes.push({ key: 'menu', ...this.menuBox(), ...capsule });
      // Home's key stands on the water beside the scope, so it is glass too (§5).
      panes.push({ key: 'home', ...homeKeyBox(this.consoleBlocks()).face, ...capsule });
      if (this.readoutCapsule !== null) {
        panes.push({
          key: 'readout',
          ...this.readoutCapsule,
          ...capsule,
          rimInk: CAPSULE_RIM.readout,
        });
      }
      if (this.hintCapsule !== null) {
        panes.push({
          key: 'hint',
          ...this.hintCapsule,
          ...capsule,
          rimInk: CAPSULE_RIM.hint,
          lit: true,
        });
      }
      const blocks = this.consoleBlocks();
      // The scope is a round glass of its own, the map inscribed in its field
      // (docs/ui-ux.md §5, #2182).
      const disc = this.scopeDisc();
      if (disc !== null) {
        const r = disc.d / 2;
        panes.push({
          key: 'scope',
          x: disc.cx - r,
          y: disc.cy - r,
          w: disc.d,
          h: disc.d,
          round: true,
          plain: true,
          scope: true,
        });
      }
      for (const [key, slot] of [
        ['section', blocks.section],
        ['selection', blocks.selection],
        ['fleet', blocks.fleet],
        ['commands', blocks.commands],
        ['production', blocks.production],
      ] as const) {
        if (slot === undefined) continue;
        panes.push({ key, x: slot.x, y: blocks.y, w: slot.w, h: blocks.h });
      }
    }
    this.glass.sync(DRESS, panes, this.uiScale);
    holes.push(...panes);
    const boxes = holes.map((p) => `${p.x},${p.y},${p.w},${p.h},${p.round === true}`);
    const maskKey = [DRESS.name, ...boxes].join('|');
    if (maskKey !== this.glassMaskKey) {
      this.glassMaskKey = maskKey;
      const m = this.glassMask.clear();
      // Each in the outline its glass is cut from, and not its box: a box takes
      // the marks and the overlay's tint out of the corners too, where no glass
      // stands, and a capsule read as sitting in a dark rectangle.
      if (DRESS.glass !== null) {
        for (const { x, y, w, h, round } of holes) {
          const outline = outlinePath(shapeFor(DRESS.glass, w, h, 1, { round }));
          m.setTransform(1, 0, 0, 1, x, y).path(new GraphicsPath(outline));
        }
      }
      if (holes.length > 0) {
        m.fill({ color: 0xffffff });
        this.overlay.setMask({ mask: m, inverse: true });
      } else {
        this.overlay.mask = null;
      }
      // Both ways: no glass stands until the client has a seat (`wearDress`).
      m.visible = holes.length > 0;
    }
  }

  /** True — and the stamp is taken — when a layer's inputs have changed. */
  private stale(layer: string, signature: string): boolean {
    if (this.layerStamps.get(layer) === signature) return false;
    this.layerStamps.set(layer, signature);
    return true;
  }

  /**
   * Ground the current selection cannot enter.
   *
   * Whether ground blocks you is not a property of the ground: it is a
   * relationship between the ground and *your* hulls, and a ridge that stops a
   * deep raider is open water to a scout (docs/environments.md, Pathing). So
   * this is drawn only while something is selected, and only for the depth
   * that selection is actually at.
   *
   * Cyan, because the HUD's cyan is the voice that tells you things
   * (docs/style-neon-noir.md). Never threat-red: being unable to cross a ridge
   * is information, not danger, and the same screen has to show both.
   *
   * The deepest hull in the selection decides. A mixed group moving together
   * is limited by the one that fits through least, and showing the optimistic
   * answer would draw a route half the group cannot take.
   *
   * Rung 6, instruments (docs/map-visuals.md §5 names blocked ground). It has
   * no rim — a hatch and a faint fill, nothing round the edge — so it is
   * weighed by its hatch lines, its loudest crisp element (#866). The fill is
   * a soft fill and is not weighed. In the two red-green palettes the hatch is
   * rung 6's floor (ladder.ts).
   */
  private drawBlockedGround(): void {
    const g = this.groundLayer;
    g.clear();
    const terrain = this.terrain;
    if (terrain === null || this.selected.size === 0) return;

    let depth = -1;
    for (const unit of this.units) {
      if (this.selected.has(unit.id) && unit.depth > depth) depth = unit.depth;
    }
    if (depth < 0) return;

    // Only the cells the camera can see: this is the one per-cell pass left
    // in the frame, and projecting a whole map of quads for the slice on
    // screen would spend the budget the conn view's 2 ms pass protects.
    const bounds = this.viewBoundsM(terrain.cellM);
    if (bounds === null) return;
    const colFrom = Math.max(0, Math.floor(bounds.minX / terrain.cellM));
    const colTo = Math.min(terrain.cols - 1, Math.ceil(bounds.maxX / terrain.cellM));
    const rowFrom = Math.max(0, Math.floor(bounds.minY / terrain.cellM));
    const rowTo = Math.min(terrain.rows - 1, Math.ceil(bounds.maxY / terrain.cellM));

    for (let row = rowFrom; row <= rowTo; row++) {
      for (let col = colFrom; col <= colTo; col++) {
        const index = row * terrain.cols + col;
        if (depth >= terrain.ceiling[index]! && depth <= terrain.floor[index]!) continue;
        const x = col * terrain.cellM;
        const y = row * terrain.cellM;
        const p00 = this.project(x, y, null);
        const p10 = this.project(x + terrain.cellM, y, null);
        const p11 = this.project(x + terrain.cellM, y + terrain.cellM, null);
        const p01 = this.project(x, y + terrain.cellM, null);
        if (p00 === null || p10 === null || p11 === null || p01 === null) return;
        if (!p00.visible || !p10.visible || !p11.visible || !p01.visible) continue;
        // Hatched rather than filled: a solid block would bury the ground
        // underneath it, and the ground is what the player reads sound by.
        // Terrain must stay quieter than contacts.
        g.poly([p00.x, p00.y, p10.x, p10.y, p11.x, p11.y, p01.x, p01.y]).fill({
          color: UI.accent,
          alpha: 0.07,
        });
        g.moveTo(p01.x, p01.y)
          .lineTo(p10.x, p10.y)
          .stroke({ width: 1, color: UI.accent, alpha: INSTRUMENT_OUTLINE_ALPHA.blockedHatch });
      }
    }
  }

  /**
   * A resource field on the chart: its rim, and for the crystal field the
   * dashed ring that says it lies at depth. Rung 5, map furniture
   * (docs/map-visuals.md §5). The ore itself stands in the conn view since
   * #1555 (environment.ts `scatterFields`), so the chart draws no fill and no
   * grains: the rim is the chart's whole claim, and the ground under it is
   * the world's.
   */
  private drawNodes(): void {
    const g = this.nodeLayer;
    g.clear();
    for (const node of this.nodes) {
      const crystal = node.kind === ResourceKind.ResonanceCrystal;
      const color = RESOURCE_COLOR[node.kind];
      const radius = fieldRadiusM(node);
      if (this.traceCircle(g, node.x, node.y, radius, null)) {
        g.stroke({ width: 2, color, alpha: FURNITURE_OUTLINE_ALPHA.resourceRim });
      }
      // A field you cannot reach without diving reads as a depth, not just a
      // colour: the dashed ring says "this is somewhere else vertically".
      if (crystal) {
        const dashes = 24;
        for (let i = 0; i < dashes; i += 2) {
          const a0 = (i / dashes) * Math.PI * 2;
          const a1 = ((i + 1) / dashes) * Math.PI * 2;
          if (
            this.traceLine(
              g,
              node.x + Math.cos(a0) * (radius + 14),
              node.y + Math.sin(a0) * (radius + 14),
              node.x + Math.cos(a1) * (radius + 14),
              node.y + Math.sin(a1) * (radius + 14),
              null
            )
          ) {
            g.stroke({ width: 2, color, alpha: FURNITURE_OUTLINE_ALPHA.crystalDepthRing });
          }
        }
      }
    }
  }

  /**
   * The ink about own structures. Rung 6, instruments: docs/map-visuals.md
   * §5 names the selection ring and the loudness collar. It does not name the
   * yard's rally course or the build and health bars, which are placed by the
   * row's voice — cyan tells — as readings, not marks about the sea. Nor does
   * it name a construction site's scaffold, placed on rung 7 because it
   * stands in for the structure the conn view will draw there. Every alpha
   * here is the ladder's (ladder.ts); a bar is weighed by its value fill.
   */
  private drawStructures(): void {
    const palette = FACTION_PALETTE[this.faction];
    // Own structures here, own hulls in `drawUnits`, which runs next.
    this.figureFootprints.length = 0;

    for (const structure of this.structures) {
      const p = this.project(structure.x, structure.y, null);
      if (p === null) break;
      const g = this.structureSymbols.acquire(structure.id);
      if (!p.visible) {
        g.visible = false;
        continue;
      }
      g.position.set(p.x, p.y);
      g.scale.set(p.pxPerM);
      const inverseScale = 1 / p.pxPerM;

      // Same readability factor the conn view draws the architecture at, for
      // the same reason it applies to a hull's ink.
      const radius = structureStatsFor(structure.kind).radiusM * this.hullDrawScale();
      const isSelected = this.selected.has(structure.id);
      const building = structure.buildProgress < 1;
      const alpha = building ? AGENT_OUTLINE_ALPHA.scaffold : 0.9;

      // The rings that caption the figure sit about its model as drawn, not
      // its footing (docs/ui-ux.md §3.5, #1583): the model stands on the
      // seabed, so its roof climbs the screen from the footing and a ring
      // about the footing ran across it. Both rings move, not the collar
      // alone: at the 55° home frame a structure's centre sits further up the
      // screen than the collar clears the selection ring by (a Foundry's by
      // about 39 m against 19 m), so moving one would cross the other. The
      // bars and the rally course stay on the footing. The centre's own scale
      // replaces the footing's: it is nearer the eye.
      const c = this.conn?.structureCentre(structure.id, this.centreScratch) ?? null;
      const cx = c === null ? 0 : (c.x - p.x) * inverseScale;
      const cy = c === null ? 0 : (c.y - p.y) * inverseScale;
      const ringScale = c === null ? 1 : c.pxPerM * inverseScale;

      // What a mission marker's name keeps off (§10.5, #1662): the collar,
      // halo and all, about the figure as drawn, and the bars' slots at the
      // footing whether or not a bar is up, so one coming up moves no name.
      const collar =
        collarRadius(radius, SELECTION_GAP_M.STRUCTURE) * ringScale * p.pxPerM +
        LOUDNESS_COLLAR.HALO_OUTER_PX / 2;
      const footing = radius * p.pxPerM;
      const ox = c === null ? p.x : c.x;
      const oy = c === null ? p.y : c.y;
      this.figureFootprints.push(
        Math.min(ox - collar, p.x - footing),
        Math.min(oy - collar, p.y - footing - 14),
        Math.max(ox + collar, p.x + footing),
        Math.max(oy + collar, p.y + footing + 12)
      );

      if (isSelected) {
        g.circle(cx, cy, (radius + SELECTION_GAP_M.STRUCTURE) * ringScale).stroke({
          width: 2 * inverseScale,
          color: UI.text,
          alpha: INSTRUMENT_OUTLINE_ALPHA.selectionRing,
        });
        // The yard's rally point, drawn only while the yard is selected: a
        // course from the apron to the point, and a glyph at the point.
        if (structure.rally !== undefined) {
          const rg = this.ringLayer;
          if (
            this.traceLine(rg, structure.x, structure.y, structure.rally.x, structure.rally.y, null)
          ) {
            rg.stroke({ width: 1, color: UI.accent, alpha: INSTRUMENT_OUTLINE_ALPHA.rallyCourse });
          }
          const rp = this.project(structure.rally.x, structure.rally.y, null);
          if (rp !== null && rp.visible) {
            const arm = 6 * this.uiScale;
            rg.moveTo(rp.x, rp.y - arm)
              .lineTo(rp.x + arm, rp.y)
              .lineTo(rp.x, rp.y + arm)
              .lineTo(rp.x - arm, rp.y)
              .closePath()
              .stroke({
                width: 1.5 * this.uiScale,
                color: UI.accent,
                alpha: INSTRUMENT_OUTLINE_ALPHA.rallyMarker,
              });
          }
        }
      }

      // The conn view owns the architecture: the commissioned model, and the
      // dim schematic for a site. What stays here is the scaffold register a
      // construction site reads by — a half-built structure is a drawing of
      // intent, and the chart's dashed vectors say so over the GL ghost.
      if (building) {
        drawStructureSilhouette(
          g,
          structure.kind,
          0,
          0,
          radius,
          { color: palette.primary, accent: palette.accent, alpha, detail: false },
          2 * inverseScale
        );
      }

      // §3.5's collar, in the same language as a hull's and for the same
      // reason. An anchored array is an emitter like any other, and it carried
      // an identical copy of the invented radius the hull's collar replaces —
      // leaving it would have left the HUD saying loudness two ways.
      drawLoudnessCollar(
        g,
        collarRadius(radius, SELECTION_GAP_M.STRUCTURE) * ringScale,
        structure.sig,
        inverseScale,
        this.frameNowMs,
        this.reducedMotion,
        cx,
        cy
      );

      const barWidth = radius * 2;
      const barY = -radius - 14 * inverseScale;
      if (building) {
        g.rect(-radius, barY, barWidth, 6 * inverseScale).fill({
          color: 0x000000,
          alpha: 0.6,
        });
        g.rect(-radius, barY, barWidth * structure.buildProgress, 6 * inverseScale).fill({
          color: UI.sigMid,
          alpha: INSTRUMENT_OUTLINE_ALPHA.readingBar,
        });
      } else if (structure.queue.length > 0) {
        // Production progress plus how deep the queue runs.
        g.rect(-radius, barY, barWidth, 6 * inverseScale).fill({
          color: 0x000000,
          alpha: 0.6,
        });
        g.rect(-radius, barY, barWidth * structure.queueProgress, 6 * inverseScale).fill({
          color: UI.friendly,
          alpha: INSTRUMENT_OUTLINE_ALPHA.readingBar,
        });
      }

      if (structure.hp < structure.maxHp) {
        const hpY = radius + 8 * inverseScale;
        const fraction = Math.max(0, structure.hp / structure.maxHp);
        g.rect(-radius, hpY, barWidth, 4 * inverseScale).fill({
          color: 0x000000,
          alpha: 0.6,
        });
        g.rect(-radius, hpY, barWidth * fraction, 4 * inverseScale).fill({
          color: UI.friendly,
          alpha: INSTRUMENT_OUTLINE_ALPHA.readingBar,
        });
      }
    }
    this.structureSymbols.sweep();
  }

  /**
   * Detection rings — "detection radius renders as a soft ring on the terrain"
   * (docs/art-direction.md), for a selected hull and for a loud one.
   *
   * This is one of the few things the client may compute itself, because it is
   * a statement about the player's OWN units against a known terrain factor.
   * It reveals nothing about the enemy.
   *
   * The second gate is docs/ui-ux.md §3.5, and it is what makes a hull's reach
   * answerable without first clicking the hull that has it. It is deliberately
   * *not* a threat indicator: nothing about a ring says anybody is inside it.
   * It is the reach of the player's own noise, and whether that reach is a
   * mistake is theirs to judge.
   *
   * Rung 6, instruments (docs/map-visuals.md §5): range rings, the ping
   * preview and a ping's wavefront. The unselected ring is the rung's floor in
   * the standard and tritanopia palettes, and every ring here takes its alpha
   * from the ladder.
   */
  private drawRings(): void {
    const g = this.ringLayer;
    g.clear();
    if (this.terrain === null) return;

    // Two passes, because §3.5's envelope needs every disc before it can draw
    // any of them: an arc is kept only where no *other* own hull already hears
    // into that water, so the whole set is the input to each ring.
    const ringed: Array<{ unit: OwnUnit; selected: boolean; disc: ReachDisc }> = [];
    const pingerId = this.previewPing ? this.pinger()?.id : undefined;

    for (const unit of this.units) {
      const isSelected = this.selected.has(unit.id);
      // §3.5's gate. Below the amber stop a hull draws its collar and nothing
      // on the ground, which is what makes a fleet in Silent Running draw no
      // rings at all — §7 floors a silent hull at SIG 8, two stops under this.
      if (!isSelected && unit.sig < SIG_BANDS.AMBER) continue;

      // The server prices detection along each emitter-listener path, so the
      // true audible region is anisotropic; a circle at local PF is the
      // honest isotropic preview of it (and all this client is entitled to).
      //
      // The thermocline's *pair* factor is left out for a stronger reason than
      // bearing: it depends on the listener's depth, which is the enemy's,
      // which is precisely the hidden information this client must not hold.
      //
      // What is included is the row maximum for the hull's *own* zone — the
      // loudest any pair starting from where this hull is standing could be.
      // That computes from own depth alone, so it reveals nothing, and it is
      // the same quantity the server's own broadphase bounds with.
      //
      // It has to be here. This comment used to claim that crossing the layer
      // "can only ever make you quieter than it draws", which is true Above
      // and Below and false in the duct: a duct-to-duct pair is 1.2x, so a
      // hull in the duct is about 12% further audible than an unpriced ring
      // shows. A preview that under-draws the danger is the one kind of
      // inaccuracy this HUD may not have.
      const d = this.drawnPosition(unit);
      const pf = this.propagationAt(d.x, d.y);
      const range = maxAudibleRangeM(
        unit.sig,
        pf * THERMOCLINE_ZONE_MAX[thermoclineZone(unit.depth)]!,
        PROPAGATION_MODEL.BASELINE_HYD
      );

      ringed.push({ unit, selected: isSelected, disc: { x: d.x, y: d.y, radiusM: range } });

      // Hold the preview key to see exactly how badly a ping would expose you.
      // The pinger only, and not the §3.5 gate: a ping is an order, and it
      // reaches the one hull `commandPing` sends it from (#1330).
      //
      // Outside the envelope too, and deliberately: a ping's radius is a fixed
      // fact about the transmission rather than this hull's own reach, so it
      // is not one of the discs the union is taken over and is not hidden by
      // one. It is also the answer to a question the player asked by holding
      // a key, which is the one thing that always earns its own line.
      if (unit.id === pingerId) {
        if (this.traceCircle(g, d.x, d.y, ACTIVE_SONAR.REVEAL_RADIUS_M, null)) {
          g.stroke({
            width: 2 * this.uiScale,
            color: UI.friendly,
            alpha: INSTRUMENT_OUTLINE_ALPHA.pingReveal,
          });
        }
        if (this.traceCircle(g, d.x, d.y, ACTIVE_SONAR.SELF_REVEAL_RADIUS_M, null)) {
          g.stroke({
            width: 3 * this.uiScale,
            color: UI.threat,
            alpha: INSTRUMENT_OUTLINE_ALPHA.pingSelfReveal,
          });
        }
      }
    }

    // These rings' *radii* must stay world-space — 2,400 m is a fact about the
    // water, not about the interface — which is why they are projected vertex
    // by vertex onto the ground: a ring climbing a ridge is the honest shape of
    // a distance measured through the water. Their stroke is the opposite: a
    // line on an instrument, drawn in screen pixels and carrying the UI scale
    // (§11 names the ping preview as one of the two things to scale first).
    const discs = ringed.map((entry) => entry.disc);
    for (let i = 0; i < ringed.length; i++) {
      const { unit, selected, disc } = ringed[i]!;
      const traced = this.traceCircle(g, disc.x, disc.y, disc.radiusM, null, (x, y) =>
        insideAnotherReach(x, y, discs, i)
      );
      // Nothing survived: every metre of this hull's reach on the map is water
      // another of the player's own hulls already hears into, so its ring adds
      // no exposure and is not drawn — or the rest lies past the rim, where
      // there is no water to measure (#1556). The hull still wears its collar,
      // and the water it is audible in is inside the envelope the others
      // draw, or the rim below says the whole map is.
      if (!traced) continue;
      g.stroke({
        width: 2 * this.uiScale,
        color: sigColor(unit.sig),
        alpha: selected ? INSTRUMENT_OUTLINE_ALPHA.selectedRing : LOUD_RING_ALPHA,
      });
    }

    // A fleet that hears the whole map has no arc left on it, and the rim is
    // where its heard water ends: stroked in the loudest hull's ink, at the
    // selected ring's alpha when any ringed hull is selected.
    const bounds = this.conn?.inkBounds() ?? null;
    if (bounds !== null && ringed.length > 0 && hearsWholeMap(discs, bounds)) {
      let loudest = ringed[0]!;
      for (const entry of ringed) if (entry.unit.sig > loudest.unit.sig) loudest = entry;
      if (this.traceRim(g, bounds, this.terrain.cellM)) {
        g.stroke({
          width: 2 * this.uiScale,
          color: sigColor(loudest.unit.sig),
          alpha: ringed.some((entry) => entry.selected)
            ? INSTRUMENT_OUTLINE_ALPHA.selectedRing
            : LOUD_RING_ALPHA,
        });
      }
    }
    this.drawPingWaves(g);
  }

  /**
   * The noise of each ordered ping going out (pingWave.ts, #2237): a red ring with a
   * white core while it moves, then its afterimage at 2,400 m until the ping's three
   * seconds are up, whether or not the hull lives to see it.
   *
   * Round where the ping went out from and not round the hull, which has sailed on: the
   * echoes are ranged from the same place. Over the reach rings, because this is the
   * loudest thing its owner can do. Traced on the ground and cut at the rim as every ring
   * here is, and drawn under reduced motion too, since the motion is the message
   * (docs/style-neon-noir.md, "Reduced motion").
   *
   * Rung 6, instruments, with the ping preview it follows. It fades by design, so the
   * ladder weighs it at its peak.
   */
  private drawPingWaves(g: Graphics): void {
    for (const [id, ping] of this.pingWaves) {
      const wave = pingWaveAt(this.frameNowMs - ping.atMs);
      if (wave === null) {
        this.pingWaves.delete(id);
        continue;
      }
      // Traced once a stroke: Pixi clears the path a stroke has drawn.
      const ring = (width: number, color: number, alpha: number): void => {
        if (this.traceCircle(g, ping.x, ping.y, wave.radiusM, null)) {
          g.stroke({ width: width * this.uiScale, color, alpha: alpha * wave.strength });
        }
      };
      const red = INSTRUMENT_OUTLINE_ALPHA.pingWavePeak;
      ring(PING_WAVE_PX.HALO, UI.threat, red * PING_HALO_SHARE);
      ring(PING_WAVE_PX.RING, UI.threat, red);
      if (wave.front) ring(PING_WAVE_PX.CORE, PING_CORE, INSTRUMENT_OUTLINE_ALPHA.pingCorePeak);
    }
  }

  /**
   * The map's rim as ground-lying ink, a cell (`stepM`) at a time so it
   * conforms to the ground the way the conn view's rim line does. Returns false when nothing
   * was visible.
   */
  private traceRim(g: Graphics, bounds: PlanRect, stepM: number): boolean {
    const right = bounds.x + bounds.widthM;
    const bottom = bounds.y + bounds.heightM;
    const corners = [
      [bounds.x, bounds.y],
      [right, bounds.y],
      [right, bottom],
      [bounds.x, bottom],
    ] as const;
    let any = false;
    for (let c = 0; c < 4; c++) {
      const [x0, y0] = corners[c]!;
      const [x1, y1] = corners[(c + 1) % 4]!;
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / stepM));
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const drew = this.traceLine(
          g,
          x0 + (x1 - x0) * t0,
          y0 + (y1 - y0) * t0,
          x0 + (x1 - x0) * t1,
          y0 + (y1 - y0) * t1,
          null
        );
        any = any || drew;
      }
    }
    return any;
  }

  /**
   * Inert hazard sites off the map payload, telegraphed. docs/maps.md's core
   * principles list "hazard telegraphing — players must see danger before
   * entering": this ground is dangerous from the moment the map loads, so it
   * draws every frame like the rest of the ground language — a rim and a
   * faint fill, the kelp field's treatment. The sites carry no behaviour yet,
   * and a solid marker would imply an effect that does not exist.
   *
   * It was hatched until #1554, and the hatch is not coming back: a straight
   * line between two ground points is straight on screen while the rim it sits
   * inside is sampled and follows the slope, so on a plateau's edge the lines
   * floated over the ground the rim hugged, and read as stray diagonals across
   * the map rather than as the site's texture. The fill conforms by
   * construction — `fillCircle` projects the same sampled ring.
   *
   * Rung 5, map furniture (docs/map-visuals.md §5). The rim is weighed; the
   * fill is interior, a soft fill the ladder does not weigh.
   */
  private drawStaticHazardSites(g: Graphics): void {
    for (const site of this.map?.hazards ?? []) {
      // Simulated hazards are drawn live, with a phase and a countdown.
      if (site.simulated) continue;
      this.fillCircle(g, site.x, site.y, site.radiusM, null, {
        color: UI.threat,
        alpha: INERT_SITE_FILL_ALPHA,
      });
      if (this.traceCircle(g, site.x, site.y, site.radiusM, null)) {
        g.stroke({ width: 3, color: UI.threat, alpha: FURNITURE_OUTLINE_ALPHA.inertSiteRim });
      }
    }
  }

  /**
   * Live hazards — docs/hazards.md, docs/maps.md core principles.
   *
   * The warning phase is the reason this method exists. `CLAUDE.md` fixes the
   * target emotion as dread rather than confusion, and dread requires the
   * player to *see it coming*: a countdown ring that closes as the eruption
   * approaches, so leaving is a decision they get to make and regret.
   *
   * Dormant sites stay drawn — faintly — because a hazard you can forget about
   * is a hazard that will surprise you, and surprise is the failure mode.
   *
   * Rung 5, map furniture, in every phase (docs/map-visuals.md §5). The rim
   * and the warning's countdown ring are the outlines the ladder weighs. The
   * fills, a current's streaks and the two inner rings every other live
   * hazard draws are interior. Its third ring falls on the rim and stacks on
   * it, so the ladder weighs the two together.
   */
  private drawHazards(g: Graphics): void {
    for (const hazard of this.hazards) {
      const style = HAZARD_STYLE[hazard.phase];
      // Red warns you, cyan tells you (docs/style-neon-noir.md, "The neons").
      // An eruption and a storm take hull, and a whole storm takes more than a
      // harvester has (#2489). A current and a kelp field take none: they are
      // statements about the water, and either painted as a threat would be the
      // screen lying about what the simulation does (docs/hazards.md,
      // "Readability").
      const takesHull = hazard.kind === 'geothermal-eruption' || hazard.kind === 'resonance-storm';
      const color = takesHull ? UI.threat : UI.accent;
      const isCurrent = hazard.kind === 'cold-shock';

      // A kelp field is permanent, so it is chart data rather than an event and
      // has to be drawn much quieter than one (docs/art-direction.md: "Terrain
      // must stay quieter than contacts"). Two of them overlap the current at
      // the centre of the Kelp Labyrinth, and three episodic treatments stacked
      // there would be a wall of cyan for the whole match. It gets a soft rim
      // and almost no fill; gripping is a slightly firmer rim than suppressed,
      // which is the only state change it has.
      if (hazard.kind === 'kelp-entanglement') {
        const gripping = hazard.phase === HazardPhase.Active;
        this.fillCircle(g, hazard.x, hazard.y, hazard.radiusM, null, {
          color,
          alpha: gripping ? 0.05 : 0.02,
        });
        if (this.traceCircle(g, hazard.x, hazard.y, hazard.radiusM, null)) {
          g.stroke({
            width: gripping ? 2 : 1,
            color,
            alpha: gripping
              ? FURNITURE_OUTLINE_ALPHA.kelpRimGripping
              : FURNITURE_OUTLINE_ALPHA.kelpRimIdle,
          });
        }
        continue;
      }

      if (this.traceCircle(g, hazard.x, hazard.y, hazard.radiusM, null)) {
        g.stroke({ width: style.width, color, alpha: style.alpha });
      }

      if (hazard.phase === HazardPhase.Warning) {
        // The countdown: a second ring closing on the first. When they meet,
        // it fires. Nothing else on screen behaves like this, so it does not
        // have to be learned twice.
        const closing = hazard.radiusM * (1.9 - 0.9 * hazard.progress);
        if (this.traceCircle(g, hazard.x, hazard.y, closing, null)) {
          g.stroke({
            width: 2,
            color,
            alpha:
              FURNITURE_OUTLINE_ALPHA.hazardCountdownStart +
              hazard.progress * FURNITURE_OUTLINE_ALPHA.hazardCountdownGain,
          });
        }
      }

      if (hazard.phase === HazardPhase.Active || hazard.phase === HazardPhase.Decay) {
        const heat = hazard.phase === HazardPhase.Active ? 1 : 1 - hazard.progress;
        this.fillCircle(g, hazard.x, hazard.y, hazard.radiusM, null, {
          color,
          alpha: 0.18 * heat,
        });
        if (isCurrent) {
          // A current is the only hazard with a direction, and direction is the
          // whole decision it offers — ride it, cross it, or pay to fight it
          // (docs/hazards.md §8). Rings radiating from a centre would say the
          // opposite: that the danger comes from a point. Streaks along the
          // flow are what §8's Visual Cues ask for, and they are unmistakable
          // against every other hazard at a glance, which is gate 7's bar.
          this.drawFlowStreaks(g, hazard, heat);
        } else {
          for (let ring = 1; ring <= 3; ring++) {
            if (this.traceCircle(g, hazard.x, hazard.y, hazard.radiusM * (ring / 3), null)) {
              g.stroke({
                width: 1.5,
                color,
                alpha: FURNITURE_OUTLINE_ALPHA.hazardInnerRing * heat,
              });
            }
          }
        }
      }
    }
  }

  /**
   * Chevrons along a current's bearing — which way the water is going.
   *
   * Laid out on a grid rotated into the flow's frame so the streaks stay
   * parallel however the site is turned, and clipped to the circle so the
   * hazard keeps one silhouette. Nothing here is animated: the renderer draws
   * simulation state, and a current's state is its direction, not a phase the
   * client invents.
   *
   * Rung 5 with the current they sit inside, and interior to it, so the
   * ladder weighs the current's rim rather than these (docs/map-visuals.md §5).
   */
  private drawFlowStreaks(g: Graphics, hazard: HazardState, heat: number): void {
    const flow = hazard.flowRad ?? 0;
    const fx = Math.cos(flow);
    const fy = Math.sin(flow);
    // Across-flow unit vector, for spacing the lanes.
    const ax = -fy;
    const ay = fx;
    const r = hazard.radiusM;
    const lanes = 5;
    const spacing = (r * 2) / (lanes + 1);
    const length = r * 0.34;
    const head = length * 0.3;

    for (let lane = 0; lane < lanes; lane++) {
      // Offset of this lane from the centre line, across the flow.
      const across = -r + spacing * (lane + 1);
      // Half-chord of the circle at this offset, so a streak never pokes out.
      const half = Math.sqrt(Math.max(0, r * r - across * across));
      if (half < length) continue;
      const cx = hazard.x + ax * across;
      const cy = hazard.y + ay * across;
      const tailX = cx - fx * length * 0.5;
      const tailY = cy - fy * length * 0.5;
      const tipX = cx + fx * length * 0.5;
      const tipY = cy + fy * length * 0.5;

      let drew = this.traceLine(g, tailX, tailY, tipX, tipY, null);
      // An arrowhead, so the streak reads as a direction rather than a hatch.
      drew =
        this.traceLine(
          g,
          tipX,
          tipY,
          tipX - fx * head + ax * head * 0.6,
          tipY - fy * head + ay * head * 0.6,
          null
        ) || drew;
      drew =
        this.traceLine(
          g,
          tipX,
          tipY,
          tipX - fx * head - ax * head * 0.6,
          tipY - fy * head - ay * head * 0.6,
          null
        ) || drew;
      if (drew) g.stroke({ width: 2, color: UI.accent, alpha: 0.55 * heat });
    }
  }

  /**
   * Summed intensity per kind, for the residue beds.
   *
   * A sum and not a list: §6 makes marks reverb-only with no transients, so
   * the mix asks "how much of the past is around me" rather than "where is
   * each piece of it". Where they are is on screen, which is where the
   * accessibility rule wants it.
   */
  private markIntensity(): Map<EchoMarkKind, number> {
    const totals = new Map<EchoMarkKind, number>();
    for (const mark of this.marks) {
      // §6's hum is "the sound of someone else's economy", and in counted
      // skirmishes most of it, 79 to 100% by seat, was the player's own (#2229):
      // their depot hums at every delivery, they are the listener nearest it, and
      // marks carry no owner. Where the player's own depots stand is not a thing
      // the mark has to tell them, so a hum at one is left to the stain on the
      // chart, with an enemy's if one has been merged into it.
      if (mark.kind === EchoMarkKind.IndustrialHum && this.atOwnDepot(mark.x, mark.y)) continue;
      totals.set(mark.kind, (totals.get(mark.kind) ?? 0) + mark.intensity);
    }
    return totals;
  }

  /**
   * Note where the player's own depots are working, and forget each once the last
   * hum it can have left has gone.
   *
   * A hum outlives the depot that made it by up to `HUM_DECAY_S`. Read off the
   * structures alone, a refinery nobody had heard while it worked began to hum as
   * somebody else's in the moment it was destroyed. A site is not one yet: nothing
   * unloads there, so a hum beside it is an enemy's.
   */
  private noteOwnDepots(tick: number): void {
    for (const structure of this.structures) {
      if (structure.buildProgress < 1) continue;
      if (!structureStatsFor(structure.kind).acceptsDeposits) continue;
      this.ownDepots.set(structure.id, { x: structure.x, y: structure.y, tick });
    }
    for (const [id, depot] of this.ownDepots) {
      if (tick - depot.tick > ECHO_MARKS.HUM_DECAY_S * SIM.TICK_HZ) this.ownDepots.delete(id);
    }
  }

  /** Whether a point is within one mark's reach of somewhere the player's haulers have unloaded. */
  private atOwnDepot(x: number, y: number): boolean {
    for (const depot of this.ownDepots.values()) {
      if (Math.hypot(depot.x - x, depot.y - y) <= ECHO_MARKS.MERGE_RADIUS_M) return true;
    }
    return false;
  }

  /**
   * Lampfry shoals — docs/bestiary.md §4, the scatter tell.
   *
   * Drawn for every player from the public shoal layer. The shoal itself is a
   * stipple mote cloud in the water column at its public depth, tight while
   * formed and flung wide and dim while scattered — the conn view draws that
   * (faunaStipple.ts, docs/map-visuals.md §8). What stays here is the one
   * outline a shoal has: a scattered shoal's 300 m trigger ring. The tell says
   * *something is inside this circle*, and the ring is that sentence drawn
   * rather than implied.
   *
   * Rung 5, map furniture (docs/map-visuals.md §5). The trigger ring is an
   * outline and is weighed as one. The cloud, formed or scattered, is a mark
   * of its own rather than the ring's interior, and is weighed by its loudest
   * mote at its peak (#866; ladder.ts).
   */
  private drawShoals(g: Graphics): void {
    for (const shoal of this.shoals) {
      if (!shoal.scattered) continue;
      // The disclosure, drawn at its true size: something is within 300 m of
      // the glow — never what, whose, or exactly where.
      if (this.traceCircle(g, shoal.x, shoal.y, DRIFT.LAMPFRY_SCATTER_RADIUS_M, null)) {
        g.stroke({
          width: 1.5,
          color: FAUNA_COLOR,
          alpha: FURNITURE_OUTLINE_ALPHA.shoalScatterRing,
        });
      }
    }
  }

  /**
   * Tetherjelly fields — living terrain (docs/bestiary.md §4).
   *
   * Chart data, so much quieter than a contact or a hazard. The colony itself
   * is stipple bells in the water column at its public working depth, drawn
   * by the conn view (faunaStipple.ts, docs/map-visuals.md §8); what stays
   * here is the faint rim at the cluster's true 250 m masking radius, lying on
   * the ground like any other footprint. A player reads the overlap as how
   * quiet the water is, and a burned lane reads as the rims and bells that are
   * no longer there.
   *
   * Rung 5, map furniture (docs/map-visuals.md §5): a public field, never an
   * agent. The rim is one of the four outlines rung 5's floor is taken from.
   * The bells are a mark of their own, not the rim's interior, weighed by
   * their loudest dot at its peak (#866; ladder.ts).
   */
  private drawJellies(g: Graphics): void {
    for (const jelly of this.jellies) {
      if (this.traceCircle(g, jelly.x, jelly.y, DRIFT.JELLY_RADIUS_M, null)) {
        g.stroke({ width: 1, color: FAUNA_COLOR, alpha: FURNITURE_OUTLINE_ALPHA.jellyRim });
      }
    }
  }

  /**
   * Acoustic residue — docs/systems-echo.md §7. Rung 5, map furniture: your
   * own heard residue, beside the public furniture (docs/map-visuals.md §5,
   * #866).
   *
   * Drawn as a stain rather than a marker, and drawn *before* live contacts so
   * a contact always sits on top of the residue near it. The distinction the
   * mix makes in docs/audio-direction.md §6 — "if a player can mistake a mark
   * for a contact, the mark is mixed wrong" — has to hold visually too, so a
   * mark gets no glyph and no solid edge, only a dashed arc: nothing that
   * reads as a *thing*, only as ground that remembers.
   *
   * The intensity is the information. For a battle site it is how much
   * shooting happened; for the industrial hum it is throughput, which
   * docs/economy.md §5 wants a player to read income off. So the drawing
   * scales with it rather than merely fading.
   *
   * The dashed arc is its outline, weighed at its peak, and the server gives
   * residue no single peak (ladder.ts `RESIDUE_PEAK`). At the scale's ceiling
   * the arc clears rung 5's floor; at a faint mark's own peak it falls under
   * the floor and the survey ink, which is recorded for the owner rather than
   * tuned (docs/map-visuals.md §10). The three soft rings are soft fills and
   * are not weighed.
   */
  private drawEchoMarks(g: Graphics): void {
    for (const mark of this.marks) {
      const style = MARK_STYLE[mark.kind];
      if (style === undefined) continue;
      const radius = markRadiusM(mark.kind, mark.intensity);

      // Three soft rings rather than a disc: residue has no solid edge, and a disc
      // at any alpha reads as an object sitting on the seabed.
      for (let ring = 0; ring < 3; ring++) {
        const t = (ring + 1) / 3;
        this.fillCircle(g, mark.x, mark.y, radius * t, null, {
          color: style.color,
          alpha: mark.intensity * style.alpha * (1 - t * 0.6),
        });
      }
      // A dashed arc, so a mark is still findable at low intensity without
      // being drawn as something solid.
      const dashes = 10;
      for (let i = 0; i < dashes; i++) {
        const a0 = (i / dashes) * Math.PI * 2;
        const a1 = a0 + Math.PI / dashes;
        if (
          this.traceLine(
            g,
            mark.x + Math.cos(a0) * radius,
            mark.y + Math.sin(a0) * radius,
            mark.x + Math.cos(a1) * radius,
            mark.y + Math.sin(a1) * radius,
            null
          )
        ) {
          g.stroke({
            width: 1,
            color: style.color,
            alpha: mark.intensity * FURNITURE_OUTLINE_ALPHA.residueArc,
          });
        }
      }
    }
  }

  /**
   * The exposure flash — docs/audio-direction.md §11.
   *
   * "The 'you have been pinged' cue also renders as a screen-edge flash on the
   * bearing of the pinging emitter." A band of light on the edge the strike
   * came from, and nothing else: the server sent a bearing, so the screen may
   * show a direction and must not show a place.
   *
   * Drawn in screen space rather than world space on purpose. A world-space
   * marker would sit at a *position*, which is precisely the thing that was
   * not sent.
   */
  private drawExposureFlashes(): void {
    const g = this.hudGraphics;
    const now = performance.now();
    const width = this.hudWidth();
    const height = this.hudHeight();

    for (let i = this.exposureFlashes.length - 1; i >= 0; i--) {
      const flash = this.exposureFlashes[i]!;
      const t = (now - flash.atMs) / EXPOSURE_FLASH_MS;
      if (t >= 1) {
        this.exposureFlashes.splice(i, 1);
        continue;
      }

      // Hard on arrival, then a long decay — the shape of the sound. Under
      // reduced motion it holds level for the same two seconds and then cuts:
      // the two facts the strike carries are the bearing and that it is *live*,
      // and a hold-then-cut keeps both without a ramp (docs/ui-ux.md §11).
      const alpha = this.reducedMotion ? 0.45 : Math.pow(1 - t, 2) * 0.55;
      const cx = width / 2;
      const cy = height / 2;
      // On the screen's axes, turned with the camera as the strike's pan is,
      // so a strike heard on the left flashes on the left (#1324). Turned here
      // rather than when the flash is pushed, because the scope's wedge reads
      // the same entry on a north-up instrument and must not turn.
      const onScreen = screenBearing(flash.bearing, this.earYawRad());
      const direction = this.conn?.flying ? this.conn.screenDirection(flash.bearing) : null;
      const dx = direction?.x ?? Math.cos(onScreen);
      const dy = direction?.y ?? Math.sin(onScreen);
      if (Math.hypot(dx, dy) < 1e-6) continue;
      // Where a ray on this bearing leaves the screen. Scaling by the larger
      // of the two axis ratios lands it on the nearer edge either way.
      const scale = Math.min(
        dx === 0 ? Infinity : Math.abs(cx / dx),
        dy === 0 ? Infinity : Math.abs(cy / dy)
      );
      const ex = cx + dx * scale;
      const ey = cy + dy * scale;

      const band = Math.min(width, height) * 0.22;
      g.circle(ex, ey, band).fill({ color: UI.threat, alpha: alpha * 0.5 });
      g.circle(ex, ey, band * 0.55).fill({ color: UI.threat, alpha });
    }
  }

  /**
   * The visual half of the Tier-4 lock tone (docs/audio-direction.md §11).
   *
   * Four brackets that close onto the contact over 700 ms and stop. Closing
   * rather than pulsing, because the thing being reported is a *transition* —
   * "this became exact" — and a pulse would read as a standing state. It
   * decays to nothing on its own, so a player who looks away and back sees a
   * track, not a permanent decoration still claiming to be news.
   *
   * Rung 6, instruments. §5's row does not name acquisition brackets; they
   * are placed by its voice — red warns — and because they are a statement
   * about the player's fire control rather than the contact they close on.
   * They fade to nothing by design, so the ladder weighs them at their peak,
   * the moment they appear (#866; ladder.ts).
   */
  private drawLockFlash(
    g: Graphics,
    id: number,
    contact: Contact,
    now: number,
    inverseScale: number
  ): void {
    const at = this.lockFlash.get(id);
    if (at === undefined) return;
    const t = (now - at) / LOCK_FLASH_MS;
    // Waiting for the echo, as the tone is.
    if (t < 0) return;
    if (t >= 1) {
      this.lockFlash.delete(id);
      return;
    }

    // Sized off the thing itself, so the brackets frame a corvette and a
    // foundry equally rather than swallowing one and rattling round the other.
    // Drawn in the contact symbol's own space: the mark is the origin.
    const hull = contact.kind !== undefined ? HULL_LENGTH_M[contact.kind] : 140;
    const spread = hull * (2.2 - 1.2 * t);
    const arm = hull * 0.5;
    const alpha = INSTRUMENT_OUTLINE_ALPHA.lockBracketsPeak * (1 - t);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = sx * spread;
        const cy = sy * spread;
        g.moveTo(cx - sx * arm, cy)
          .lineTo(cx, cy)
          .lineTo(cx, cy - sy * arm)
          .stroke({ width: 1.5 * inverseScale, color: UI.threat, alpha });
      }
    }
  }

  /**
   * Read-only telemetry for the headless harness (`__chartProbe`): the hits
   * alive on tracks, drawn or held through a ghost frame, and where the last
   * one ever landed. Every input to it was resolved for this player.
   */
  probeReading(): {
    trackHits: number;
    trackHitAt: TrackHitAt | null;
    trackHitAgeMs: number | null;
    trackHitScreen: { x: number; y: number; visible: boolean } | null;
  } {
    const at = this.lastTrackHitAt;
    // Where it projects now, in CSS pixels, so a drive can tell a hit in
    // frame from one off it.
    const p = at === null ? null : this.projectInWater(at.x, at.y, at.depthM);
    return {
      trackHits: this.trackHits.count,
      trackHitAt: at,
      trackHitAgeMs: at === null ? null : performance.now() - at.atMs,
      trackHitScreen: p === null ? null : { x: p.x, y: p.y, visible: p.visible },
    };
  }

  /**
   * The flash and spray on a live track whose hp just fell (trackHit.ts,
   * #1517), drawn in the contact symbol's own space over its sprite. Rung 7,
   * with the contact it sits on: the spray's dots are weighed at the
   * contact's alpha (ladder.ts `hitSpray`), the flash is a soft fill and is
   * not. Reduced motion (docs/ui-ux.md §11) keeps the flash and drops the
   * spray, as an own hull's hit does.
   */
  private drawTrackHit(
    g: Graphics,
    id: number,
    contact: Contact,
    color: number,
    alpha: number,
    now: number,
    inverseScale: number
  ): void {
    const radius =
      contact.kind !== undefined
        ? HULL_LENGTH_M[contact.kind] / 2
        : contact.structure !== undefined
          ? structureStatsFor(contact.structure).radiusM
          : // An animal or a torpedo: no hull to size by, and both are small
            // against one. A hull's 70 m swallowed a Draymaw's stipple whole.
            TRACK_HIT_SMALL_RADIUS_M;
    const flash = this.trackHits.flash(id, now);
    if (flash > 0) {
      // Swells as it fades: the jolt is tight, the afterglow wider.
      g.circle(0, 0, radius * (0.9 - 0.4 * flash)).fill({
        color: UI.text,
        alpha: alpha * TRACK_HIT_FLASH_ALPHA * flash,
      });
    }
    const dot = TRACK_HIT_DOT_PX * inverseScale;
    this.trackHits.spray(id, radius, now, (x, y, fade, debris) => {
      if (this.reducedMotion) return;
      g.circle(x, y, dot).fill({ color: debris ? UI.text : color, alpha: alpha * fade });
    });
  }

  /** The terrain grid's index for a point, clamped onto the map. 0 before a map. */
  private terrainCell(x: number, y: number): number {
    const terrain = this.terrain;
    if (terrain === null) return 0;
    const col = Math.min(terrain.cols - 1, Math.max(0, Math.floor(x / terrain.cellM)));
    const row = Math.min(terrain.rows - 1, Math.max(0, Math.floor(y / terrain.cellM)));
    return row * terrain.cols + col;
  }

  private biomeAt(x: number, y: number): Biome {
    const terrain = this.terrain;
    if (terrain === null) return Biome.OpenWater;
    return terrain.biomes[this.terrainCell(x, y)] as Biome;
  }

  private propagationAt(x: number, y: number): number {
    return PROPAGATION_FACTOR[this.biomeAt(x, y)] ?? 1;
  }

  /**
   * Contacts at every tier: rung 7, agents (docs/map-visuals.md §5). Their
   * glyphs and health bars are not named there; they are placed with the
   * contact because they fade with the mark they caption. A
   * Tier-1 or Tier-2 column is an edgeless haze, which §5 does not weigh per
   * pixel against a line; it answers to gate 7's glance test. The lock flash
   * drawn onto a contact is rung 6 (`drawLockFlash`). A contact fades in as
   * it arrives and out as a ghost, so it is weighed fresh, at its tier's
   * alpha (#866). The ladder weighs every outline from Tier 3, and §10
   * records the ones that sit under rung 6's floor (ladder.ts). A classified
   * animal's stipple is rung 7 too (`drawFaunaStipple`), weighed by one dot,
   * and its dots never share a look with rung 5's public stipple
   * (faunaAgentStipple.ts says how they are held apart).
   */
  private drawContacts(): void {
    const g = this.contactLayer;
    g.clear();

    const now = performance.now();
    const decayMs = PERSISTENCE.GHOST_MARKER_DECAY_S * 1000;
    // Ground language first, into the polyline layer under the marks. Rung 5
    // throughout, residue included.
    this.drawStaticHazardSites(g);
    this.drawHazards(g);
    this.drawJellies(g);
    this.drawShoals(g);
    this.drawEchoMarks(g);

    this.trackHits.prune(now);
    this.modelTracks.length = 0;
    this.contactFootprints.length = 0;
    this.arrivedTracks.clear();
    for (const [id, entry] of this.tracked) {
      const age = now - entry.lastSeenMs;
      if (age > decayMs) {
        // "A retreating enemy leaves a fading trail of last-known positions."
        this.tracked.delete(id);
        this.lockFlash.delete(id);
        this.trackHits.forget(id);
        continue;
      }

      const contact = entry.contact;
      if (contact.tier === ResolutionTier.Silent) continue;

      const style = TIER_STYLE[contact.tier as Exclude<ResolutionTier, ResolutionTier.Silent>];
      if (style === undefined) continue;

      // What this contact has earned the right to be drawn as — gate 5, in
      // one call (trackFidelity.ts). `age` is time since it was last
      // *resolved*, so a track the player is still holding stays live however
      // long they have held it.
      const live = contactFidelity(contact.tier, age) === 'sprite';
      // A ghosted hull or structure track shows nothing in the world view
      // (#1993). Its model left with the live window, and the flat outline
      // that used to stand in for it read off the model at a low camera. The
      // north-up scope and the section still carry its last-known place, on
      // the ghost clock; the edge marks do not (`drawEdgeMarks`).
      if (ghostedHullTrack(contact, age)) {
        this.contactSymbols.acquire(id).visible = false;
        continue;
      }
      // A live hull or structure track is drawn in the conn view as its
      // roster model (#1531, #1539), whether or not its mark is on screen
      // this frame: the model's own frustum decides that, not the mark's
      // anchor.
      const modelled =
        live &&
        this.conn !== null &&
        (contact.kind !== undefined || contact.structure !== undefined) &&
        contact.faction !== undefined &&
        contact.depth !== undefined;
      if (modelled) {
        this.modelTracks.push({
          id,
          kind: contact.kind,
          structure: contact.structure,
          faction: contact.faction!,
          x: contact.x,
          y: contact.y,
          depth: contact.depth!,
          heading: contact.heading ?? 0,
        });
      }

      // Where the mark billboards. A contact that earned a depth billboards
      // at it, with the contact at the local origin. One that did not earns
      // no height at all: it billboards at the *middle of its water column*
      // and is drawn as the column (contactColumn.ts), so the anchor is a
      // consequence of the span rather than a claim about a depth.
      let anchor: { x: number; y: number; pxPerM: number };
      let column: ColumnLayout | null = null;
      if (contact.depth === undefined) {
        if (this.conn === null) break;
        const points = this.contactColumn(contact);
        column = points === null ? null : columnLayout(points);
        if (column === null) {
          // No column to speak of, or it left the frustum: a half-projected
          // column would invent an end for itself.
          this.contactSymbols.acquire(id).visible = false;
          continue;
        }
        anchor = column.anchor;
      } else {
        const p = this.projectContact(contact, contact.depth);
        if (p === null) break;
        if (!p.visible) {
          this.contactSymbols.acquire(id).visible = false;
          continue;
        }
        anchor = p;
      }
      const sg = this.contactSymbols.acquire(id);
      sg.position.set(anchor.x, anchor.y);
      sg.scale.set(anchor.pxPerM);
      const inverseScale = 1 / anchor.pxPerM;

      // Ghosts fade rather than vanish; a stale contact is still information,
      // just less of it.
      const freshness = 1 - age / decayMs;
      // ...and a *new* mark fades in, which is the Precedence Law's budget
      // rather than a flourish: a mark that pops instantly races the audio
      // device's own output latency and will sometimes win (§2). The two
      // curves compose — one contact fading out while another fades in is
      // exactly what the player should see.
      const worldFade = worldFadeMs(this.precedence);
      const arrival = markOpacity(now - entry.firstSeenMs, worldFade.start, worldFade.full);
      const alpha = style.alpha * freshness * arrival;

      // How far a mark at a depth reaches from its anchor, in metres. To the
      // sides and below, `figure`: its ring at 1.6 radii, or the hull or
      // structure it has earned. Upward, `up`: the Tier-4 bar at 2.4 radii
      // and, where the contact has a navy, the glyph over it (`drawGlyph`).
      const r = style.radius;
      let figure = r * 1.6;
      // A creature after something has its hackles up, while it is there to be heard:
      // a ghost is where one was, and what it was doing then is over. They come in
      // behind the voice that says so, as a contact's mark does.
      const halfLengthM =
        age <= LIVE_TRACK_MS && this.isRousedContact(contact)
          ? faunaStatsFor(contact.fauna!).lengthM / 2
          : null;
      const hackles =
        halfLengthM === null
          ? 0
          : alpha * markOpacity(now - entry.hacklesMs, worldFade.start, worldFade.full);
      if (halfLengthM !== null) {
        figure = Math.max(figure, hacklesReachM(halfLengthM, inverseScale));
      }
      if (contact.kind !== undefined && contact.faction !== undefined) {
        const size = hullSpriteSizeM(contact.kind, contact.faction);
        figure = Math.max(figure, Math.hypot(size.widthM, size.heightM) / 2);
      } else if (contact.structure !== undefined) {
        figure = Math.max(figure, structureStatsFor(contact.structure).radiusM);
      }
      const glyph = Math.max(r * 0.55, GLYPH_MIN_PX * inverseScale);
      const up =
        contact.faction !== undefined
          ? Math.max(figure, r * 2.4 + glyph * 2.3)
          : Math.max(figure, r * 2.4);

      // What a mission marker's name keeps off (§10.5, #1662): a mark drawn at
      // a depth, from its glyph or bar down, once it has fully arrived. A name
      // stepping aside earlier would show the contact before its sound.
      if (column === null && arrival >= 1) {
        if (modelled) this.arrivedTracks.add(id);
        const k = anchor.pxPerM;
        this.contactFootprints.push(
          anchor.x - figure * k,
          anchor.y - up * k,
          anchor.x + figure * k,
          anchor.y + figure * k
        );
      }

      this.drawLockFlash(sg, id, contact, now, inverseScale);
      if (halfLengthM !== null && hackles > 0) {
        drawHackles(sg, halfLengthM, FAUNA_COLOR, hackles, inverseScale);
      }

      // The tiers that earned no depth are drawn about the column instead of
      // at a point — a Tier-1 haze and a Tier-2 blob alike, each keeping its
      // own radius and alpha, so the fidelity encoding is unchanged and only
      // the *height* claim is dropped.
      if (column !== null) {
        for (const ribbon of COLUMN_RIBBONS) {
          sg.poly(columnRibbon(column.path, style.radius * ribbon.width)).fill({
            color: style.color,
            alpha: alpha * ribbon.ink,
          });
        }
      }

      switch (contact.tier) {
        case ResolutionTier.Contact:
        case ResolutionTier.Bearing: {
          // Tier 1 is directionless — a soft presence in the water around the
          // listener that heard it — and Tier 2 a position already wrong by
          // ~15% server-side. Neither knows a depth, so both are the column
          // drawn above and nothing else. The fallback is unreachable while
          // the server gates depth at Tier 3, and is a blob rather than a
          // guessed height if that ever changes.
          if (column === null) {
            sg.circle(0, 0, style.radius).fill({ color: style.color, alpha });
          }
          break;
        }
        case ResolutionTier.Classification: {
          const color = this.contactColor(contact, style.color);
          if (contact.fauna !== undefined) {
            this.drawFaunaStipple(id, contact, alpha, anchor.pxPerM);
            break;
          }
          sg.circle(0, 0, style.radius).fill({ color, alpha });
          sg.circle(0, 0, style.radius * 1.6).stroke({
            width: 1 * inverseScale,
            color,
            alpha: alpha * AGENT_OUTLINE_ALPHA.countRingShare,
          });
          this.drawGlyph(sg, contact, color, alpha, style.radius, inverseScale);
          break;
        }
        case ResolutionTier.Track: {
          const color = this.contactColor(contact, style.color);
          // A track earns the hull: its shape, its heading, and the model
          // itself. docs/systems-echo.md §4 calls Tier 4 "full resolution",
          // and the Asymmetric Fidelity Law in docs/art-direction.md keeps one
          // rule with a reason: nothing hull-shaped below Tier 4, anywhere.
          // Where the conn view draws the live track's model (#1531, #1539)
          // this draws no sprite over it; without one, the baked sprite is
          // the hull or structure (#834).
          //
          // Either is drawn only while the track is live; a ghost drew
          // nothing above. No flat outline is drawn about either (#1993):
          // a 2D stroke on the overlay reads off the model it rings at a low
          // camera.
          if (contact.kind !== undefined && contact.faction !== undefined) {
            const texture = !modelled ? hullTexture(contact.kind, contact.faction) : null;
            if (texture !== null) {
              const size = hullSpriteSizeM(contact.kind, contact.faction);
              const sprite = this.contactSymbols.sprite(id);
              sprite.texture = texture;
              sprite.rotation = contact.heading ?? 0;
              // True metres, exactly like the outline it fills. The far-zoom
              // readability factor is ink about an *own* entity by rule
              // (`hullDrawScale`), and a contact is not one.
              sprite.width = size.widthM;
              sprite.height = size.heightM;
              sprite.alpha = alpha;
            }
          } else if (contact.structure !== undefined) {
            const texture =
              !modelled && contact.faction !== undefined
                ? structureTexture(contact.structure, contact.faction)
                : null;
            if (texture !== null && contact.faction !== undefined) {
              const size = structureSpriteSizeM(contact.structure, contact.faction);
              const sprite = this.contactSymbols.sprite(id);
              sprite.texture = texture;
              // A structure has no heading to earn: the maps are baked in the
              // one orientation every settlement is built in.
              sprite.rotation = 0;
              sprite.width = size.widthM;
              sprite.height = size.heightM;
              sprite.alpha = alpha;
            }
          } else if (contact.fauna !== undefined) {
            // The same shape as Tier 3, twice the dots, ghost or live: density
            // is what the Echo Layer knows, and the clock only dims it.
            this.drawFaunaStipple(id, contact, alpha, anchor.pxPerM);
          } else {
            sg.circle(0, 0, style.radius).fill({ color, alpha });
          }

          // Only on a live track: on a ghost it would claim a present tense,
          // as a lit sprite would. Held rather than forgotten, so one late
          // frame does not cost a hit the next live frame would have drawn.
          if (live) this.drawTrackHit(sg, id, contact, color, alpha, now, inverseScale);
          this.drawGlyph(sg, contact, color, alpha, style.radius, inverseScale);

          if (contact.hp !== undefined && contact.maxHp !== undefined && contact.maxHp > 0) {
            const width = style.radius * 3;
            const fraction = Math.max(0, Math.min(1, contact.hp / contact.maxHp));
            const barY = -style.radius * 2.4;
            sg.rect(-width / 2, barY, width, 3 * inverseScale).fill({
              color: 0x000000,
              alpha: alpha * 0.6,
            });
            sg.rect(-width / 2, barY, width * fraction, 3 * inverseScale).fill({
              color,
              alpha,
            });
            // Told at Tier 4 and no lower (docs/systems-progression.md §3):
            // the field is present only when the server sent it.
            drawRankChevrons(
              sg,
              contact.rank,
              width / 2,
              barY + 1.5 * inverseScale,
              inverseScale,
              color,
              alpha
            );
          }
          break;
        }
      }
    }
    this.contactSymbols.sweep();
    this.conn?.setTracks(this.modelTracks);
  }

  /**
   * A classified creature as its species' shape in dots — rung 7,
   * docs/map-visuals.md §8 (faunaAgentStipple.ts). Tier 3 draws the shape and
   * Tier 4 the same shape denser.
   *
   * Never below Tier 3, whatever the payload carries. The server attaches
   * `fauna` no earlier than Tier 3, and this gate does not lean on that: at
   * Tier 1 and Tier 2 "there is no marker, colour, or sound that distinguishes
   * fauna from an army" (docs/bestiary.md §3), so a fauna contact there is the
   * column or blob a hull is, and nothing else. The audio gate in
   * `contactAudioFrame` is the same rule one layer further from the wire.
   *
   * The dots ride the symbol, which already carries the billboard position
   * and pixels-per-metre scale. A frame picks a shared pattern and writes a
   * tint and an alpha; nothing is tessellated here.
   */
  private drawFaunaStipple(id: number, contact: Contact, alpha: number, pxPerM: number): void {
    if (contact.fauna === undefined || contact.tier < ResolutionTier.Classification) return;
    const context = agentStippleContext(contact.fauna, contact.tier, pxPerM);
    if (context === null) return;
    paintAgentStipple(this.contactSymbols.stipple(id, context), alpha);
  }

  /**
   * The faction glyph beside a mark that has earned a faction (§11, #207).
   *
   * Drawn at Tier 3 *and* Tier 4. The silhouette a track earns names the hull
   * class, not the navy — every faction sails the same five shapes — so at
   * Tier 4 the fill colour would otherwise be the only thing saying whose it
   * is, which is precisely what §11 forbids. Fauna and ordnance carry no
   * faction and get no glyph.
   *
   * Its size has a screen-space floor. The geometry is world-space, so a
   * pulled-back camera would otherwise shrink the glyph under its own stroke
   * and hand faction identity back to hue alone at exactly the zoom a player
   * surveys a fight from.
   */
  private drawGlyph(
    g: Graphics,
    contact: Contact,
    color: number,
    alpha: number,
    radiusM: number,
    inverseScale: number
  ): void {
    if (contact.faction === undefined) return;
    const size = Math.max(radiusM * 0.55, GLYPH_MIN_PX * inverseScale);
    // Above everything the mark already draws upward: the Tier-3 count ring
    // sits at 1.6 radii and the Tier-4 health bar at 2.4, so the glyph clears
    // the taller of the two rather than crowding whichever tier it lands on.
    // Local space: the contact is the symbol's origin.
    drawFactionGlyph(
      g,
      contact.faction,
      0,
      -radiusM * 2.4 - size * 1.3,
      size,
      color,
      alpha,
      1.5 * inverseScale
    );
  }

  /** Faction colour, but only once the tier is high enough to know it. */
  private contactColor(contact: Contact, fallback: number): number {
    // A place is drawn in the ink of the ring round it (`drawMissionMarks`), and
    // never in a tier's own: Track's is the red of a hostile hull (#2567).
    if (contact.place !== undefined) return UI.accent;
    if (contact.faction === undefined) return fallback;
    return FACTION_PALETTE[contact.faction]?.primary ?? fallback;
  }

  private drawUnits(): void {
    const now = performance.now();

    // Expired break-silence transients die here whether or not their hull
    // still draws; the ring itself is painted with the hull below.
    for (const [id, at] of this.brokeSilence) {
      if (now - at >= BREAK_SILENCE_FLASH_MS || !this.units.some((u) => u.id === id)) {
        this.brokeSilence.delete(id);
      }
    }

    for (const unit of this.units) {
      // The hull itself — model, heading, silent-running dimming — is the
      // conn view's. What this pass owns is the instrument ink *about* the
      // hull, billboarded at its drawn depth: rung 6 (docs/map-visuals.md
      // §5), which names selection and the loudness collar. The crush ring,
      // the break-silence ring and the health bar are unnamed there and
      // placed by its voice: red warns, and the bar is a reading. The
      // break-silence ring fades to nothing by design and is weighed at its
      // peak (#866). Every alpha here is the ladder's (ladder.ts).
      const d = this.drawnPosition(unit);
      const p = this.projectInWater(d.x, d.y, d.depth);
      if (p === null) break;
      const g = this.unitSymbols.acquire(unit.id);
      if (!p.visible) {
        g.visible = false;
        continue;
      }
      g.position.set(p.x, p.y);
      g.scale.set(p.pxPerM);
      const inverseScale = 1 / p.pxPerM;

      // The conn view may be drawing the hull larger than true scale at survey
      // zoom (docs/art-direction.md "Far-zoom readability scale"), and ink that
      // captions a hull has to track the figure it captions — a selection ring
      // inside its own hull is worse than no ring. Aim never reads this; the
      // reach floors below are deliberately still in true metres.
      const radius = (HULL_LENGTH_M[unit.kind] / 2) * this.hullDrawScale();
      const isSelected = this.selected.has(unit.id);

      // What a mission marker's name keeps off (§10.5, #1662): the collar,
      // halo and all, and the health bar's slot whether or not it is drawn.
      // The break-silence ring is left out: it is gone in a second.
      const collar =
        collarRadius(radius, SELECTION_GAP_M.HULL) * p.pxPerM + LOUDNESS_COLLAR.HALO_OUTER_PX / 2;
      const reach = Math.max(collar, radius * 1.2 * p.pxPerM);
      // A veteran's chevrons sit off the bar's right end, so its slot is wider.
      const reachRight = Math.max(reach, radius * 1.2 * p.pxPerM + rankChevronReachPx(unit.rank));
      this.figureFootprints.push(
        p.x - reach,
        Math.min(p.y - collar, p.y - radius * p.pxPerM - 12),
        p.x + reachRight,
        p.y + collar
      );

      if (isSelected) {
        g.circle(0, 0, radius + SELECTION_GAP_M.HULL).stroke({
          width: 2 * inverseScale,
          color: UI.text,
          alpha: INSTRUMENT_OUTLINE_ALPHA.selectionRing,
        });
      }

      // §3.5's collar: this hull's own loudness, read off this hull.
      drawLoudnessCollar(
        g,
        collarRadius(radius, SELECTION_GAP_M.HULL),
        unit.sig,
        inverseScale,
        now,
        this.reducedMotion
      );

      // Overreaching its rating is drawn on the hull itself, not only in the
      // selection card: a squad crushing at the bottom of a dive is something
      // the player must see without having clicked anything (docs/ui-ux.md §8).
      if (this.isCrushing(unit)) {
        g.circle(0, 0, radius + 4).stroke({
          width: 2 * inverseScale,
          color: UI.threat,
          alpha: INSTRUMENT_OUTLINE_ALPHA.crushRing,
        });
      }

      // The hull that just broke silence wears the noise leaving it —
      // expanding outward, unlike the lock brackets which close in.
      //
      // Per-hull because the meter cannot be: a peak is a number about the
      // whole force and cannot say *which* hull gave the ambush away. Nor can
      // the ear, which gets one sound for all of them (docs/audio-direction.md
      // §5, "One thing that happens is one sound"). (This
      // used to be written against a claim that "the SIG meter already
      // spikes". It does not — §3's transient overlay bar is unbuilt, and the
      // comment asserting it outlived the method it was attached to. #623.)
      const broke = this.brokeSilence.get(unit.id);
      if (broke !== undefined) {
        const t = (now - broke) / BREAK_SILENCE_FLASH_MS;
        g.circle(0, 0, radius * 2 * (1 + t * 3)).stroke({
          width: 2 * inverseScale,
          color: UI.threat,
          alpha: (1 - t) * INSTRUMENT_OUTLINE_ALPHA.breakSilencePeak,
        });
      }

      if (unit.maxHp > 0 && unit.hp < unit.maxHp) {
        const width = radius * 2.4;
        const fraction = Math.max(0, unit.hp / unit.maxHp);
        const barY = -radius - 12 * inverseScale;
        const barX = -width / 2;
        g.rect(barX, barY, width, 3 * inverseScale).fill({
          color: 0x000000,
          alpha: 0.6,
        });
        g.rect(barX, barY, width * fraction, 3 * inverseScale).fill({
          color: UI.friendly,
          alpha: INSTRUMENT_OUTLINE_ALPHA.readingBar,
        });
        // The unrecoverable stub, in threat red at the far end — hull the deep
        // kept, whether by crushing the boat or by poisoning it in the
        // shallows. Too small at map scale for hatching to read, so the colour
        // carries it here and the texture carries it in the card.
        if (unit.unhealableDamage > 0) {
          const lost = Math.min(1, unit.unhealableDamage / unit.maxHp);
          g.rect(barX + width * (1 - lost), barY, width * lost, 3 * inverseScale).fill({
            color: UI.threat,
            alpha: 0.85,
          });
        }
      }
      // A rank, beside the bar's slot whether or not the bar is drawn
      // (docs/systems-progression.md §3): a whole veteran is still one. In
      // the bar's own ink and weight, since it is the same reading — what this
      // hull has lived through.
      drawRankChevrons(
        g,
        unit.rank,
        radius * 1.2,
        -radius - 10.5 * inverseScale,
        inverseScale,
        UI.friendly,
        INSTRUMENT_OUTLINE_ALPHA.readingBar
      );
      // Held for want of an escort, said on the hull (#2476): where to send
      // one should not take tracing a ring back to its middle. The server's
      // word alone, as the ring's ink is; no distance is measured here.
      if (this.missionEarsAsking.has(unit.id)) {
        drawHeldMark(
          g,
          radius,
          this.uiScale * inverseScale,
          UI.glassStroke,
          INSTRUMENT_OUTLINE_ALPHA.heldMark
        );
      }
    }

    for (const shot of this.ordnance) {
      // The shot itself — spindle, trail, lamp — is the conn view's
      // (ordnanceLayer.ts). This is the instrument ink about it, in the own
      // voice: what it is and, for a torpedo, how much run it has left. Rung
      // 6, placed like the ink about a hull: §5 names the shot (rung 7), not
      // the reading about it.
      const conn = this.conn;
      const d =
        conn === null ? shot : conn.ordnanceMotion.at(shot, this.frameNowMs, this.drawnScratch);
      const p = this.projectInWater(d.x, d.y, d.depth);
      if (p === null) break;
      const g = this.ordnanceSymbols.acquire(shot.id);
      if (!p.visible) {
        g.visible = false;
        continue;
      }
      g.position.set(p.x, p.y);
      g.scale.set(p.pxPerM);
      const inverseScale = 1 / p.pxPerM;
      const r = 6 * this.hullDrawScale();
      const width = 1.5 * inverseScale;
      switch (shot.kind) {
        case OrdnanceKind.Torpedo: {
          // The run left, as an arc closing from the bow's twelve o'clock.
          const left = Math.max(0, Math.min(1, shot.remainingS / ORDNANCE.TORPEDO.RUN_TIME_S));
          g.circle(0, 0, r).stroke({
            width,
            color: UI.accent,
            alpha: INSTRUMENT_OUTLINE_ALPHA.torpedoDial,
          });
          g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2).stroke({
            width: 2 * inverseScale,
            color: UI.accent,
            alpha: INSTRUMENT_OUTLINE_ALPHA.torpedoRun,
          });
          break;
        }
        case OrdnanceKind.Mine:
          g.poly([0, -r, r, 0, 0, r, -r, 0]).stroke({
            width,
            color: UI.accent,
            alpha: INSTRUMENT_OUTLINE_ALPHA.ordnanceMark,
          });
          break;
        case OrdnanceKind.Noisemaker: {
          // A decoy is noise: its mark breathes for the eight seconds it lives.
          const pulse = 0.5 + 0.5 * Math.sin(now / 120);
          g.circle(0, 0, r * (0.8 + 0.4 * pulse)).stroke({
            width,
            color: UI.accent,
            alpha:
              INSTRUMENT_OUTLINE_ALPHA.noisemakerTrough +
              INSTRUMENT_OUTLINE_ALPHA.noisemakerSwing * pulse,
          });
          break;
        }
        case OrdnanceKind.DepthCharge:
          g.poly([-r * 0.7, -r * 0.6, r * 0.7, -r * 0.6, 0, r * 0.8]).stroke({
            width,
            color: UI.accent,
            alpha: INSTRUMENT_OUTLINE_ALPHA.ordnanceMark,
          });
          break;
      }
    }
    this.unitSymbols.sweep();
    this.ordnanceSymbols.sweep();
  }

  /**
   * Rule 5's one texture, rebuilt only when the viewport changes.
   *
   * It is its own layer and its own Graphics because it is drawn once per
   * resize and never per frame: at 5px spacing a 1080p frame is about six
   * hundred short strokes, which is nothing once, and would be real money at
   * 60 Hz. It sits above the panels and below nothing — the strip and the
   * console wear one texture, which is what stops it becoming per-panel noise.
   *
   * Two bands rather than the whole layer (#1559): the strip's and the
   * console's. Each stroke is the line `x − y = c` cut to its band, with `c`
   * stepping once for both, so the two bands share one lattice and the
   * texture stays one texture; the water between them, and anything floating
   * over it, carries none.
   */
  private buildGrain(): void {
    const w = Math.ceil(this.hudWidth());
    const h = Math.ceil(this.hudHeight());
    const key = `${w}x${h}:${ACTIVE_PALETTE.name}:${DRESS.name}`;
    if (key === this.grainKey) return;
    this.grainKey = key;
    const g = this.grainGraphics;
    g.clear();
    // The texture is the plate VI card's rule 5 and the Directorate's brushed
    // gunmetal. Brass, nacre and paper carry none.
    if (this.kit.grainAlpha === 0) return;
    const consoleTop = h - CONSOLE_HEIGHT;
    // 135°, so the stroke runs the same way as the plates' own bevel light.
    for (let c = -h; c < w; c += GRAIN.SPACING_PX) {
      g.moveTo(c, 0).lineTo(c + TOP_BAR_HEIGHT, TOP_BAR_HEIGHT);
      g.moveTo(c + consoleTop, consoleTop).lineTo(c + h, h);
    }
    g.stroke({ width: 1, color: CHROME.text, alpha: this.kit.grainAlpha });
  }

  /**
   * §3's meter: the permanent element, at the size the section specifies.
   *
   * Four things the old strip did not do. The readout is zero-padded, so the
   * digit count never shifts and the eye can sit on one place rather than
   * re-finding the number. The transient is drawn separately from the
   * baseline — a ping pegs SIG to 95 and then it falls, and the lighter
   * overlay is where it just was, decaying. The second line counts the hulls
   * over `LOUD`, which is the number that predicts trouble rather than the one
   * that describes now. And crossing into the red band flashes the frame once,
   * because a threshold crossing is an event and has to read as one.
   *
   * The colour stops themselves were already right: `sigColor` snaps at 30 and
   * 65 and never blends, which is the section's "Transition" row.
   *
   * Returns the width it occupied, so the strip can lay out after it.
   */
  /**
   * §3's two lines, worded before anything of the strip is drawn. The
   * instrument stands in one row since #2182 — the value, the tube, then the
   * second line — so the band under it and every readout after it need the
   * row's width, and the width is the words'.
   *
   * Before the room's first snapshot (`heard`) the meter states no figure and
   * still stands, because §1.4 keeps own loudness always on screen: an empty
   * frame beside `SIG --- / 100` in dim ink, the pre-snapshot form §3 defines.
   * `---` keeps the readout's three digits, so nothing shifts when the first
   * snapshot lands, and the count line waits with the figure it explains.
   */
  private wordSig(): void {
    if (!this.heard) {
      this.sigLabel.text = '---';
      this.sigLabel.style.fill = CHROME.textDim;
      this.glowText(this.sigLabel, null, STRIP.glow.peak);
      return;
    }
    const peak = this.peakSig;
    const figure = Math.round(Math.max(0, peak)).toString().padStart(3, '0');
    this.sigLabel.text = figure;
    this.sigLabel.style.fill = sigColor(peak);
    // Lit on the glass alone: the plate VI card keeps its unlit strip.
    const lit = DRESS.glass !== null;
    this.glowText(this.sigLabel, lit ? sigColor(peak) : null, STRIP.glow.peak);
    // §3's readout whole, as the control speaks it: `SIG`, the value, `/ 100`.
    this.spoken.sig = `${this.sigWord.text} ${figure} ${this.sigOf.text}`;

    const loud = this.units.filter((u) => u.sig > SIG_BANDS.LOUD).length;
    // Kept, because the line explaining this label quotes the same count and a
    // second `filter` over the same set is the "written twice" rule broken in
    // the one place it would be hardest to notice: the explanation sits
    // directly beside the label it would disagree with.
    this.loudCount = loud;
    const n = this.units.length;
    // `ALL` while a mission's order is in force: the orders panel reads the
    // set the order binds, and the word says this figure is every hull.
    const all = this.boundSig === null ? '' : 'ALL ';
    this.loudLabel.text = `${all}${n} UNIT${n === 1 ? '' : 'S'} \u00b7 ${loud} LOUD`;
    this.loudLabel.style.fill = loud > 0 ? UI.sigMid : CHROME.textDim;

    // What your own noise is doing to your hearing, in words, after the count.
    // The bed makes this audible; §11 requires it also be readable.
    this.bandLabel.text = mixWord(selfMixFor(peak, this.fleetSilent), this.toneNow());
    this.bandLabel.style.fill = this.fleetSilent ? CHROME.tells : CHROME.textDim;
  }

  /** The tone nearest its end, or undefined where no hull is holding one (§5). */
  private toneHeld(): NonNullable<OwnUnit['sounding']> | undefined {
    return this.units
      .flatMap(({ sounding }) => sounding ?? [])
      .sort((a, b) => toneLeft(a) - toneLeft(b))[0];
  }

  /** That one in the mix's place, by the mission's word for it: `TONE 12 s`, `SOWING 45 s`. */
  private toneNow(): string | null {
    const held = this.toneHeld();
    return held === undefined ? null : `${toneWord(held.doing)} ${toneLeft(held)} s`;
  }

  /** Whether the Consortium's legend is this strip's to carry (§12.5, "Two legends"). */
  private hasKlaxon(): boolean {
    // Whether or not its bend is live, so it waits on no figure the snapshot
    // carries. It waits on the snapshot itself, as the line it stands in does
    // (§3, "Before the first snapshot").
    return this.heard && this.faction === FACTION_COMBAT.KLAXON.FACTION;
  }

  /**
   * How wide §3's column is from `SIG` at `stage` (`STRIP_GIVES`): the value
   * and `/ 100`, a gap, the tube, a gap and the second line's slot.
   *
   * The slot is held at the line's widest common forms, `ALL 00 UNITS · 00
   * LOUD` and the mix's longest word, the way the readout's zero padding holds
   * its own digits: a fleet growing from 9 hulls to 10, a mission's order
   * adding `ALL` or the plant spinning up would otherwise shift every cell
   * after it. A wider line still widens it, and so does the Consortium's
   * legend under it where that is the longer. A strip that runs short gives
   * up the word's room first and the count's later; `widest` asks for the
   * column with the line at its widest all the same, which `stripStage`
   * measures by.
   */
  private sigRowWidth(stage: number, widest = false): number {
    const meter =
      this.sigWord.width +
      STRIP.ofGap +
      this.sigLabel.width +
      (stage < STRIP_GIVES.hundred ? STRIP.ofGap + this.sigOf.width : 0) +
      SIG_ROW_GAP +
      sigTubeWidth(stage);
    if (stage >= STRIP_GIVES.line) return meter;
    this.measureSlots();
    const census = Math.max(
      stage < STRIP_GIVES.countRoom ? this.censusSlotW : 0,
      widest ? this.countWidestW[this.boundSig === null ? 0 : 1] : 0,
      this.heard ? this.loudLabel.width : 0
    );
    const band = Math.max(
      widest || stage < STRIP_GIVES.wordRoom ? this.bandSlotW : 0,
      this.heard ? this.bandLabel.width : 0
    );
    const line = census + STRIP.dot * 2 + band;
    const legend = this.hasKlaxon() ? this.klaxonLegend.width : 0;
    return meter + SIG_ROW_GAP + Math.ceil(Math.max(line, legend));
  }

  /**
   * The slots `sigRowWidth` holds and the count at its widest, measured again
   * only when their face changes or its file lands (`faceEpoch`): the mix's
   * word has six forms, and measuring each every frame would buy the same
   * numbers sixty times a second.
   */
  private measureSlots(): void {
    const face =
      `${String(this.loudLabel.style.fontFamily)}|` +
      `${String(this.bandLabel.style.fontFamily)}|${this.faceEpoch}`;
    if (face === this.slotFace) return;
    this.slotFace = face;
    const count = (text: string): number =>
      CanvasTextMetrics.measureText(text, this.loudLabel.style).width;
    this.censusSlotW = count(SIG_CENSUS_SLOT);
    SIG_COUNT_WIDEST.forEach((text, i) => (this.countWidestW[i] = count(text)));
    this.bandSlotW = 0;
    for (const slot of SIG_BAND_SLOTS) {
      this.bandSlotW = Math.max(
        this.bandSlotW,
        CanvasTextMetrics.measureText(slot, this.bandLabel.style).width
      );
    }
  }

  /**
   * Draws §3's instrument from `x`, worded by `wordSig`: `SIG`, the value and
   * `/ 100`, the tube with its scale, then the second line and, for the
   * Consortium, its legend under it (docs/ui-ux.md §12.5, "What stands on the
   * glass"). Every piece stands inside the pane's field, off its rim band
   * (§12.5 rule 3): the stop marks from 17, the numerals' feet by 55.
   *
   * `stage` is what the strip has given up (`STRIP_GIVES`), and three of its
   * steps are this instrument's: `/ 100`, half the tube, and the second line.
   */
  private drawSigMeter(g: Graphics, x: number, now: number, stage: number): void {
    const w = sigTubeWidth(stage);
    const h = SIG_METER.H;
    this.sigWord.position.set(x, Math.round(STRIP.mid - this.sigWord.height / 2));
    const valueX = x + this.sigWord.width + STRIP.ofGap;
    this.sigLabel.position.set(valueX, Math.round(STRIP.mid - this.sigLabel.height / 2));
    // `/ 100` on the value's baseline. One face, so a box's baseline sits the
    // same fraction down it at any size, and the larger box's foot is the
    // longer by that fraction of the difference.
    this.sigOf.position.set(
      valueX + this.sigLabel.width + STRIP.ofGap,
      Math.round(this.sigLabel.y + BASELINE_SHARE * (this.sigLabel.height - this.sigOf.height))
    );
    this.sigOf.visible = stage < STRIP_GIVES.hundred;
    const readout = this.sigOf.visible ? this.sigOf : this.sigLabel;
    const tubeX = readout.x + readout.width + SIG_ROW_GAP;
    const y = STRIP.tube;
    this.sigTube.x = tubeX;
    this.sigTube.y = y;
    this.sigTube.w = w;

    // The scale is the tube's, and a pane keeps the scale it houses (rule 4):
    // a tick every 5, longer every 10, and the four numerals under it.
    for (let v = 0; v <= 100; v += 5) {
      const major = v % 10 === 0;
      const tx = Math.round(tubeX + (w * v) / 100);
      g.rect(tx, y - (major ? 6 : 3), 1, major ? 5 : 2).fill({
        color: CHROME.textDim,
        alpha: major ? 0.55 : 0.3,
      });
    }
    for (let i = 0; i < SIG_NUMERALS.length; i++) {
      const numeral = this.sigNumerals[i]!;
      const at = tubeX + (w * SIG_NUMERALS[i]!) / 100;
      // The ends align to the tube's ends, the stops centre on their marks.
      const left =
        i === 0 ? at : i === SIG_NUMERALS.length - 1 ? at - numeral.width : at - numeral.width / 2;
      numeral.position.set(Math.round(left), STRIP.numerals);
    }
    // The second line waits with the figure it explains (`heard`), the mix's
    // word after its count and the legend under both.
    const lined = this.heard && stage < STRIP_GIVES.line;
    this.loudLabel.visible = lined;
    this.bandLabel.visible = lined;
    this.klaxonLegend.visible = lined && this.hasKlaxon();
    const lineX = tubeX + w + SIG_ROW_GAP;
    this.loudLabel.position.set(lineX, STRIP.label);
    this.bandLabel.position.set(
      this.loudLabel.x + this.loudLabel.width + STRIP.dot * 2,
      STRIP.label
    );
    if (this.bandLabel.visible) {
      g.circle(
        this.loudLabel.x + this.loudLabel.width + STRIP.dot,
        STRIP.label + this.loudLabel.height / 2,
        1.2
      ).fill({ color: CHROME.textDim });
    }
    this.klaxonLegend.position.set(lineX, STRIP.label + STRIP.legendDrop);

    const bar = { x: tubeX, y, w, h };
    if (!this.heard) {
      this.kit.housing(g, bar, SIG_STOPS);
      this.kit.housingOver(g, bar, SIG_STOPS);
      g.rect(tubeX, y, w, h).stroke({ width: 1, color: CHROME.frame });
      return;
    }

    const peak = this.peakSig;
    const ink = sigColor(peak);

    // The band legend under the tube: the two bands the peak is not in, as
    // unlit enamel in their own inks, so the stops say what they divide.
    for (let i = 0; i < SIG_NUMERALS.length - 1; i++) {
      const from = SIG_NUMERALS[i]!;
      const to = SIG_NUMERALS[i + 1]!;
      if (peak >= from && (peak < to || to === 100)) continue;
      const left = tubeX + (w * from) / 100 + (i === 0 ? 0 : 3);
      const right = tubeX + (w * to) / 100 - (i === 2 ? 0 : 3);
      g.roundRect(left, y + h + 3, right - left, 2.5, 1.2).fill({
        color: sigColor(from),
        alpha: 0.35,
      });
    }

    // The hold decays toward the live value; it never drags it up.
    const elapsed = now - this.sigHoldAt;
    this.sigHoldAt = now;
    if (peak >= this.sigHold) {
      this.sigHold = peak;
    } else {
      const fall = (100 * elapsed) / SIG_METER.SPIKE_DECAY_MS;
      this.sigHold = Math.max(peak, this.sigHold - fall);
    }

    const red = peak >= SIG_BANDS.RED;
    if (red && !this.sigBandWasRed) this.sigFlashAt = now;
    this.sigBandWasRed = red;

    // §12.5 rule 4: the housing is the dress's, and the scale it houses is
    // not. The bar is the same straight 0 to 100 in every navy, and the two
    // stops the housing marks are the two `sigColor` snaps at.
    this.kit.housing(g, bar, SIG_STOPS);

    // The transient first, so the baseline sits on top of it rather than under.
    if (this.sigHold > peak) {
      const from = (w * peak) / 100;
      const to = (w * this.sigHold) / 100;
      // Inked for where it *was*, not where the bar is now: a ping peaks at 95
      // and the transient's whole job is to say the red band was entered. In
      // the live ink it would have said the burst was amber.
      g.rect(tubeX + from, y, to - from, h).fill({ color: sigColor(this.sigHold), alpha: 0.5 });
    }
    g.rect(tubeX, y, (w * Math.max(0, Math.min(100, peak))) / 100, h).fill({ color: ink });

    // §11 wants the reduced-motion path to carry the same information without
    // the flash, so the frame states the crossing in ink that simply stays.
    const flashing =
      !this.reducedMotion && this.sigFlashAt > 0 && now - this.sigFlashAt < SIG_METER.FLASH_MS;
    this.kit.housingOver(g, bar, SIG_STOPS);
    g.rect(tubeX, y, w, h).stroke({
      width: flashing ? 2 : 1,
      color: flashing || (this.reducedMotion && red) ? UI.threat : CHROME.frame,
    });

    // The Consortium's line at 60, dashed in the rim's colour and unlit, over
    // the tube as the frames draw it: under the fill it went out inside the
    // tube once the peak passed 60. It stands where the strip has given up the
    // legend's words, since it takes no room of its own.
    if (this.hasKlaxon()) {
      const kx = Math.round(tubeX + (w * FACTION_COMBAT.KLAXON.SIG_THRESHOLD) / 100);
      for (let dy = y - 6; dy < y + h + 3; dy += 4) {
        g.rect(kx, dy, 1, 2).fill({ color: CHROME.frame, alpha: 0.6 });
      }
    }
  }

  /**
   * Lights `text` with a glow in `color`, or puts it out with `null`
   * (docs/ui-ux.md §12.5, "What stands on the glass"). A shadow at no offset,
   * which Pixi adds to no width, so nothing laid out after the text moves; the
   * padding gives the blur room in the text's texture. Set on a change alone:
   * a new shadow re-renders the text, and the strip asks every frame.
   */
  private glowText(text: Text, color: number | null, soft: { blur: number; alpha: number }): void {
    const key = color ?? -1;
    if ((this.textGlow.get(text) ?? -1) === key) return;
    this.textGlow.set(text, key);
    text.style.dropShadow =
      color === null ? false : { color, alpha: soft.alpha, blur: soft.blur, distance: 0, angle: 0 };
    text.style.padding = color === null ? 0 : soft.blur;
  }

  /**
   * Lays one of the strip's cells from its rule at `x`: the rule, the icon in
   * `ink`, then `word` over `value` (docs/ui-ux.md §12.5, "What stands on the
   * glass"). Returns the cell's right edge, the end of its longer line, where
   * `tail` is what stands after the value on its line: the draw's segments.
   * A strip short of room gives up the word (`stripStage`), and the value
   * then stands on the field's middle, as the icon does.
   */
  private placeCell(
    g: Graphics,
    x: number,
    word: Text,
    value: Text,
    icon: StripIcon,
    ink: number,
    worded: boolean,
    tail = 0
  ): number {
    this.stripRule(g, x);
    drawStripIcon(g, icon, x + STRIP.iconX, STRIP.icon, STRIP.iconSize, ink);
    word.visible = worded;
    word.position.set(x + STRIP.textX, STRIP.label);
    value.position.set(
      x + STRIP.textX,
      worded ? STRIP.value : Math.round(STRIP.mid - value.height / 2)
    );
    return x + this.cellSpan(word, value, tail, worded);
  }

  /**
   * How far a cell reaches from its rule: its icon's room and its longer
   * line. What `placeCell` lays out, asked before it does so `stripStage` can
   * measure the strip at each step without laying it out.
   */
  private cellSpan(word: Text, value: Text, tail: number, worded: boolean): number {
    return STRIP.textX + Math.max(worded ? word.width : 0, value.width + tail);
  }

  /**
   * How much the strip gives up this frame, measured before anything is laid
   * out: the step of `STRIP_GIVES` it has reached, 0 for nothing. The first
   * stage a HUD `width` wide has room for is the one taken. Nothing after the
   * last step is chrome, so that one is taken whether it fits or not, and
   * `acceptStrip` refuses a control over a number that is not its own.
   *
   * The first three steps are measured with the mix's word as it stands: the
   * owner put its held room before the name and the words, so a short word may
   * keep them. A strip with no room for the longest word even without them is
   * measured with §3's second line at its widest from there on, so nothing past
   * them turns on what that line says (docs/ui-ux.md §12.5). Measured with
   * the line as it stood, the tube went to half its length as the peak passed
   * 40, or as a tenth hull passed 60.
   */
  private stripStage(
    width: number,
    drawTail: number,
    wellW: number,
    counting: boolean,
    clocked: boolean
  ): number {
    const { words, countRoom, line } = STRIP_GIVES;
    const short = this.stripNeeds(words, drawTail, wellW, counting, clocked, true) > width;
    for (let stage = short ? countRoom : 0; stage < line; stage++) {
      if (this.stripNeeds(stage, drawTail, wellW, counting, clocked, short) <= width) return stage;
    }
    return line;
  }

  /**
   * The least HUD width the strip stands clear in at `stage`, with §3's second
   * line as it stands or, where `widest` says so, at its widest.
   *
   * Measured through `cellSpan` and `sigRowWidth`, which `drawHud` lays out
   * by, so the stage picked is a layout that fits. The name and the clock are
   * one cell, as wide as the longer, against the count's rule; with neither,
   * the last cell keeps a gap to that rule.
   */
  private stripNeeds(
    stage: number,
    drawTail: number,
    wellW: number,
    counting: boolean,
    clocked: boolean,
    widest: boolean
  ): number {
    const w = this.cellWords;
    const worded = stage < STRIP_GIVES.words;
    const tail = stage < STRIP_GIVES.segments ? drawTail : 0;
    const longer = Math.max(
      stage < STRIP_GIVES.name && this.mapNamed ? this.mapLabel.width : 0,
      stage < STRIP_GIVES.clock && clocked ? this.clockLabel.width : 0
    );
    const count = Math.max(this.statusLabel.width, counting && worded ? w.contacts.width : 0);
    return (
      STRIP_PANE.side +
      STRIP.lead +
      this.sigRowWidth(stage, widest) +
      this.stripRoom(w.nodules, this.resourceLabel, 0, worded) +
      this.stripRoom(w.crystal, this.crystalLabel, 0, worded) +
      this.stripRoom(w.biomass, this.biomassLabel, 0, worded) +
      this.stripRoom(w.berths, this.berthsLabel, 0, worded) +
      this.stripRoom(w.draw, this.drawLabel, tail, worded) +
      (this.exposureLabel.visible ? STRIP.gap + wellW : 0) +
      (longer > 0 ? STRIP.gap + STRIP.textX + longer : 0) +
      STRIP.gap * 2 +
      count +
      STRIP.countRight +
      STRIP_PANE.side
    );
  }

  /**
   * The draw's bar: `segments` blocks after its value, filled up to what the
   * capacity covers (docs/economy.md §2).
   */
  private drawSegments(g: Graphics, segments: number, deficit: boolean): void {
    const seg = STRIP.seg;
    const covered = Math.round(segments * this.drawReport.satisfaction);
    const segX = this.drawLabel.x + this.drawLabel.width + STRIP.ofGap;
    // On the digits' middle, which stands a little over the box's.
    const segTop = Math.round(this.drawLabel.y + (this.drawLabel.height - seg.h) / 2 - 1);
    for (let i = 0; i < segments; i++) {
      g.rect(segX + i * seg.step, segTop, seg.w, seg.h).fill({
        color: i < covered ? (deficit ? UI.threat : CHROME.tells) : CHROME.frame,
        alpha: i < covered ? 0.9 : 0.35,
      });
    }
    // The bar's own extent, kept for `recordStrip` (#757): read here, where
    // the segments are drawn, rather than recomputed there, since a box
    // taken from anywhere else is a second copy of a layout. Two numbers on
    // the instance rather than a rect, because this is the draw path and
    // the strip's scratch exists to allocate nothing on it.
    this.drawMeterRight = segX + (segments - 1) * seg.step + seg.w;
    this.drawMeterBottom = segTop + seg.h;
  }

  /** A cell's room with the gap before it, or none while the strip drops it. */
  private stripRoom(word: Text, value: Text, tail: number, worded: boolean): number {
    return value.visible ? STRIP.gap + this.cellSpan(word, value, tail, worded) : 0;
  }

  /** The thin rule a cell stands after, centred on the pane. */
  private stripRule(g: Graphics, x: number): void {
    g.rect(x, STRIP_PANE.top + (STRIP_PANE.height - STRIP.ruleH) / 2, 1, STRIP.ruleH).fill({
      color: CHROME.frame,
      alpha: 0.35,
    });
  }

  /**
   * Record one readout's *drawn* glyphs — where the number actually is.
   *
   * Pass one of two. Nothing is judged here: the box is the `Text`'s own, with
   * no target band, no pad and no bound, because pass two has to be able to ask
   * "does this control cover a number that is not its own" about every readout
   * the strip drew, including the ones it is about to refuse a control to.
   *
   * `value` is the string the strip already built for that `Text`, passed by
   * reference rather than re-composed: the accessible name a screen reader
   * speaks is then the same object the player is looking at, and the two
   * cannot drift.
   */
  private recordDrawn(
    key: ReadoutKey,
    x: number,
    y: number,
    width: number,
    height: number,
    value: string,
    watchStr = ''
  ): void {
    const i = this.drawnN++;
    this.drawnNums[i * 4] = x;
    this.drawnNums[i * 4 + 1] = y;
    this.drawnNums[i * 4 + 2] = width;
    this.drawnNums[i * 4 + 3] = height;
    this.drawnStrs[i * 3] = key;
    this.drawnStrs[i * 3 + 1] = value;
    this.drawnStrs[i * 3 + 2] = watchStr;
  }

  /**
   * Record one cell: from its icon to its longer line's end, and from its
   * word's top to its value's foot, or from the value's top where the strip
   * gave the word up. `right` and `bottom` reach past both, for what the
   * value has after it on its line: the draw's segments. `spoken` keeps the
   * word either way, so a screen reader is told what the number counts.
   */
  private recordCell(
    key: ReadoutKey,
    word: Text,
    value: Text,
    spoken: string,
    right = 0,
    bottom = 0
  ): void {
    const left = value.x - STRIP.textX + STRIP.iconX;
    const top = word.visible ? word.y : value.y;
    this.recordDrawn(
      key,
      left,
      top,
      Math.max(word.visible ? word.x + word.width : 0, value.x + value.width, right) - left,
      Math.max(value.y + value.height, bottom) - top,
      spoken
    );
  }

  /**
   * Pass two: turn the drawn readouts into controls, and refuse the ones that
   * would answer for the wrong number.
   *
   * Each control is grown to §11's 44 px target floor, since the drawn glyphs
   * are 12-30 px tall, which is no pointer target. Since the glass every
   * readout is a cell standing across the strip, its word over its value
   * (§12.5, "What stands on the glass", #2182), so its control takes the whole
   * strip: 66 px, over §11's 44. The SIG instrument's is the whole strip too, and so is a
   * cell whose word the strip has given up (`stripStage`), which still stands
   * alone across it. A readout that shares its column with another line takes
   * the line it stands on: the mix's word on the census's line, and the map's
   * name and the clock while both stand, one over the other. That is down to
   * the value line's top, or from it, which is where the name's box is cut
   * (`recordStrip`). Either of the two alone has the column to itself.
   *
   * Then two refusals, and both are about the strip having put a number where
   * it cannot be pointed at:
   *
   * - **Off the canvas.** At 200% UI scale on a 1280 px window the strip lays
   *   `DRAW` out past the right-hand edge, so a control there would be a tab
   *   stop with nothing behind it and a line that can never be shown, `.app`
   *   clipping it. The bound is the canvas and deliberately not
   *   TOP_BAR_HEIGHT: until #2182 the SIG instrument's second line sat a
   *   couple of pixels below the strip's own bevel, so a strip-height bound
   *   dropped the one readout §3 calls permanent, at every scale — in
   *   Chromium, and not in the headless suite, whose fonts are not the same
   *   ones. A label's box still overhangs its glyphs, so the bound stays.
   * - **Over somebody else's number.** A control laid over two numbers answers
   *   for the wrong one. The collision this was written against is gone —
   *   until #743 the rule dropping `map · T+` measured the *second* row's
   *   right edge while the row that collided was the stockpile row, so the
   *   map name and then the clock were printed over the draw meter rather
   *   than yielding. The refusal stays anyway:
   *   it is a property of the surface rather than a patch for one layout bug,
   *   and the residual case above — a first row with nothing left that the
   *   authored order permits to yield — still reaches it.
   *
   * The test is against every drawn readout rather than against the controls
   * already accepted, and that distinction is the whole reason this is two
   * passes: a readout refused for being off the canvas is still *drawn*, so a
   * later control can sit on top of it. At 200% that is exactly what happened —
   * `BERTHS 6/24` was refused for overrunning the edge by two pixels, and the
   * contact count's control was then laid straight over it.
   *
   * What a strip short of room gives up is the owner's order (`STRIP_GIVES`,
   * ui-ux.md §12.5), and nothing after its last step is chrome. A strip that
   * overruns once it has given up all nine is left to these refusals:
   * refusing to lie about it is this surface's job.
   */
  private acceptStrip(): void {
    this.stripN = 0;
    const s = this.uiScale;
    const canvasW = this.hudWidth();
    const canvasH = this.hudHeight();

    for (let i = 0; i < this.drawnN; i++) {
      let x = this.drawnNums[i * 4]!;
      let y = this.drawnNums[i * 4 + 1]!;
      let width = this.drawnNums[i * 4 + 2]!;
      let height = this.drawnNums[i * 4 + 3]!;

      const key = this.drawnStrs[i * 3];
      const paired = this.mapLabel.visible && this.clockLabel.visible;
      if (key !== 'band' && !(paired && (key === 'map' || key === 'clock'))) {
        y = 0;
        height = TOP_BAR_HEIGHT;
      } else {
        const upper = y + height / 2 < STRIP.value;
        y = upper ? 0 : STRIP.value;
        height = upper ? STRIP.value : TOP_BAR_HEIGHT - STRIP.value;
      }
      x = Math.max(0, x - TARGET_PAD_PX);
      width += TARGET_PAD_PX * 2;

      // No `x < 0` clause: the pad above already clamped it, so such a test
      // would read as a bound being enforced while never being true.
      if (y < 0 || x + width > canvasW || y + height > canvasH) continue;

      let covers = false;
      for (let j = 0; j < this.drawnN && !covers; j++) {
        if (j === i) continue;
        const ox = this.drawnNums[j * 4]!;
        const oy = this.drawnNums[j * 4 + 1]!;
        const ow = this.drawnNums[j * 4 + 2]!;
        const oh = this.drawnNums[j * 4 + 3]!;
        covers = x < ox + ow && ox < x + width && y < oy + oh && oy < y + height;
      }
      if (covers) continue;

      const at = this.stripN++;
      this.stripNums[at * 4] = x * s;
      this.stripNums[at * 4 + 1] = y * s;
      this.stripNums[at * 4 + 2] = width * s;
      this.stripNums[at * 4 + 3] = height * s;
      this.stripStrs[at * 3] = this.drawnStrs[i * 3]!;
      this.stripStrs[at * 3 + 1] = this.drawnStrs[i * 3 + 1]!;
      this.stripStrs[at * 3 + 2] = this.drawnStrs[i * 3 + 2]!;
    }
  }

  /**
   * The top strip's readouts, where they are and what they mean (§2, §7, #724).
   *
   * Read off the `Text` objects the strip has *just* laid out rather than
   * recomputed from the layout arithmetic above, for the reason the hint bar
   * learned the hard way: a second copy of a layout is a second thing to keep
   * right, and a box that has drifted off its number is worse than no box. It
   * also means a readout the strip dropped for want of room (the map name, the
   * clock) drops out of here by construction, since `visible` is what this
   * reads.
   *
   * Scaled on the way out because the HUD lays out in unscaled units and
   * `this.hud` carries §11's UI scale for it; the DOM overlay has no such
   * container to inherit from, so it is handed CSS pixels.
   *
   * Published only when something moved or changed its text. On a frame where
   * the strip is identical this costs one integer compare per readout and no
   * allocation, save the one key a strip without its second line composes,
   * which is what keeps a hover surface off the 60 Hz path.
   */
  private recordStrip(): void {
    this.drawnN = 0;

    // §3 makes the bar, `SIG 042 / 100` and `n UNITS · m LOUD` one
    // instrument, so they are one readout: the second line explains the first.
    // Before a room's first snapshot the instrument states no figure and its
    // band word is held back (`heard`), so neither has a control to explain one.
    if (this.heard) {
      // From `SIG` to the census's right, or to the tube's where the strip has
      // given that line up, and from the highest of its pieces to the lowest:
      // read off what `drawSigMeter` laid out this frame, the tube and its
      // numerals included, rather than from a second copy of its arithmetic.
      // This method's whole rule is that it reads what the strip just laid
      // out. The Consortium's legend is not in it: it explains no figure, and
      // under the mix's word it would cover that readout's.
      const numerals = this.sigNumerals[0]!;
      const line = this.loudLabel;
      const lined = line.visible;
      const top = Math.min(this.sigLabel.y, this.sigTube.y, lined ? line.y : Infinity);
      const bottom = Math.max(
        this.sigLabel.y + this.sigLabel.height,
        numerals.y + numerals.height,
        lined ? line.y + line.height : 0
      );
      const right = lined ? line.x + line.width : this.sigTube.x + this.sigTube.w;
      this.recordDrawn(
        'sig',
        this.sigWord.x,
        top,
        right - this.sigWord.x,
        bottom - top,
        this.spoken.sig,
        // §3's second line is the other half of this instrument and the line
        // quotes both of its figures, but the box is named by the first — so
        // without watching it, `4 UNITS · 2 LOUD` becoming `5 UNITS · 2 LOUD`
        // republishes nothing and the explanation keeps the old count. Where
        // the strip has given that line up the explanation says the mix's
        // word too, so it is watched as well, and only there is a key composed.
        lined ? line.text : `${line.text} ${this.bandLabel.text}`
      );
    }
    if (this.bandLabel.visible) {
      this.recordDrawn(
        'band',
        this.bandLabel.x,
        this.bandLabel.y,
        this.bandLabel.width,
        this.bandLabel.height,
        this.bandLabel.text
      );
    }
    // The well is the readout: `TRACKED ×n` is lit by it, and a control that
    // stopped at the words would leave its own light unexplained.
    if (this.exposureLabel.visible) {
      this.recordDrawn(
        'tracked',
        this.trackedWellX,
        STRIP.well.top,
        this.trackedWellW,
        STRIP.well.h,
        this.exposureLabel.text
      );
    }
    if (this.resourceLabel.visible) {
      this.recordCell('nodules', this.cellWords.nodules, this.resourceLabel, this.spoken.nodules);
    }
    if (this.crystalLabel.visible) {
      this.recordCell('crystal', this.cellWords.crystal, this.crystalLabel, this.spoken.crystal);
    }
    if (this.biomassLabel.visible) {
      this.recordCell('biomass', this.cellWords.biomass, this.biomassLabel, this.spoken.biomass);
    }
    if (this.berthsLabel.visible) {
      this.recordCell('berths', this.cellWords.berths, this.berthsLabel, this.spoken.berths);
    }
    // The value and the segmented bar after it are one instrument, so they
    // are one readout — the same rule §3 puts the SIG bar and its two lines
    // under. economy.md §2 makes the draw a rate that is never banked and the
    // bar is how it says so; a control that stopped at `6/4` would leave the
    // half of the instrument that carries the meaning unexplained, and leave
    // it unseen by the refusal below (#757).
    if (this.drawLabel.visible) {
      this.recordCell(
        'draw',
        this.cellWords.draw,
        this.drawLabel,
        this.spoken.draw,
        this.drawMeterRight,
        this.drawMeterBottom
      );
    }
    if (this.mapLabel.visible) {
      // Its box stops at the clock's line under it. The name is set in
      // capitals, so nothing it draws hangs below that line, and the box's
      // descent would otherwise lay the name over the clock it names the
      // ground of, and refuse both.
      const foot = this.clockLabel.visible ? this.clockLabel.y : Infinity;
      this.recordDrawn(
        'map',
        this.mapLabel.x,
        this.mapLabel.y,
        this.mapLabel.width,
        Math.min(this.mapLabel.height, foot - this.mapLabel.y),
        this.mapLabel.text
      );
    }
    if (this.clockLabel.visible) {
      this.recordDrawn(
        'clock',
        this.clockLabel.x,
        this.clockLabel.y,
        this.clockLabel.width,
        this.clockLabel.height,
        this.clockLabel.text
      );
    }
    // The count is a cell only while it *is* one: before the room is live it
    // carries the connection state instead, and a line about what your ears
    // hold would be a lie over the word `connecting`. Nor before the room's
    // first snapshot (`heard`), when it carries the status too.
    // Its word may be given up (`stripStage`); its spoken name keeps it.
    if (this.status === 'connected' && this.heard) {
      const word = this.cellWords.contacts;
      const count = this.statusLabel;
      const left = word.visible ? Math.min(word.x, count.x) : count.x;
      const top = word.visible ? word.y : count.y;
      this.recordDrawn(
        'contacts',
        left,
        top,
        Math.max(word.visible ? word.x + word.width : 0, count.x + count.width) - left,
        count.y + count.height - top,
        this.spoken.contacts
      );
    }
    this.acceptStrip();
    if (!this.stripMoved()) return;
    this.lastStripN = this.stripN;
    for (let i = 0; i < this.stripN * 4; i++) this.lastStripNums[i] = this.stripNums[i]!;
    for (let i = 0; i < this.stripN * 3; i++) this.lastStripStrs[i] = this.stripStrs[i]!;
    this.callbacks.onReadouts(this.readoutBoxes());
  }

  /** Whether this frame's strip differs from the one last published. */
  private stripMoved(): boolean {
    if (this.stripN !== this.lastStripN) return true;
    for (let i = 0; i < this.stripN * 4; i++) {
      if (this.stripNums[i] !== this.lastStripNums[i]) return true;
    }
    for (let i = 0; i < this.stripN * 3; i++) {
      if (this.stripStrs[i] !== this.lastStripStrs[i]) return true;
    }
    return false;
  }

  /**
   * The recorded strip, with each readout's explanation composed.
   *
   * Runs only on a frame that actually changed, which is what lets it allocate
   * freely. Every figure quoted comes from the report the strip drew from or
   * from `@echoes/shared`; nothing is recomputed here, and nothing is written
   * twice (see `readouts.ts`).
   */
  private readoutBoxes(): ReadoutBox[] {
    const mix = selfMixFor(this.peakSig, this.fleetSilent);
    const boxes: ReadoutBox[] = [];
    for (let i = 0; i < this.stripN; i++) {
      const key = this.stripStrs[i * 3] as ReadoutKey;
      boxes.push({
        key,
        x: this.stripNums[i * 4]!,
        y: this.stripNums[i * 4 + 1]!,
        width: this.stripNums[i * 4 + 2]!,
        height: this.stripNums[i * 4 + 3]!,
        value: this.stripStrs[i * 3 + 1]!,
        detail: this.readoutDetail(key, mix.label, mix.worldGain, this.loudCount),
      });
    }
    return boxes;
  }

  /** What the mix's word means: the plant's band, or the tone in its place. */
  private wordDetail(band: string, worldGain: number): string {
    const held = this.toneHeld();
    return held === undefined
      ? bandDetail(band, worldGain)
      : toneDetail(toneLeft(held), worldGain, held.doing);
  }

  /** One readout's line, in §7's register. */
  private readoutDetail(key: ReadoutKey, band: string, worldGain: number, loud: number): string {
    switch (key) {
      case 'sig': {
        const line = sigDetail(this.peakSig, this.units.length, loud, this.boundSig ?? undefined);
        if (this.bandLabel.visible) return line;
        // A strip too short for its second line says the rest of it here
        // (docs/ui-ux.md §12.5's ninth step): §11 gives the self-noise bed the
        // meter and the mix's word, and only the word says what it does to
        // your hearing.
        const legend = this.hasKlaxon() ? ` \u00b7 ${this.klaxonLegend.text}` : '';
        return `${line} \u00b7 ${this.wordDetail(band, worldGain)}${legend}`;
      }
      case 'band':
        return this.wordDetail(band, worldGain);
      case 'tracked':
        return trackedDetail(this.exposure.trackedCount);
      case 'nodules':
        return nodulesDetail(this.watches.length ? Math.floor(this.nodules) : this.nodules);
      case 'crystal':
        return crystalDetail(this.crystal);
      case 'biomass':
        return biomassDetail(this.biomass);
      case 'berths':
        return berthsDetail(this.berths.used, this.berths.granted);
      case 'draw':
        return drawDetail(this.drawReport, this.watches.length > 0);
      case 'map':
        return mapDetail(this.mapLabel.text);
      case 'clock':
        return clockDetail();
      case 'contacts':
        return contactsDetail(this.tracked.size);
    }
  }

  /**
   * HUD. The SIG meter is a permanent element by design — "players must feel
   * their own loudness" (docs/art-direction.md).
   */
  private drawHud(): void {
    const g = this.hudGraphics;
    g.clear();
    this.buildGrain();

    const screenWidth = this.hudWidth();

    // The strip: §3's instrument first — the player's own loudness is a
    // first-class resource and sits beside the others (docs/art-direction.md)
    // — then a cell per readout, each its icon and its word over its value
    // (docs/ui-ux.md §12.5, "What stands on the glass", #2182). On the plate
    // VI card the band runs a pixel past either side, so its bevel's vertical
    // edges fall outside the viewport rather than down the screen.
    //
    // Worded first and laid out after: what the strip gives up when it is
    // short (`stripStage`) is measured off every cell's words before any of
    // them is placed, since a cell that loses its word moves every one after it.
    // So whether a word stands is `placeCell`'s to say, and nothing above it.
    this.wordSig();
    const sigX = STRIP_PANE.side + STRIP.lead;

    // A mission that has locked construction has nothing to build, and the
    // strip drops each economy readout that cannot move there (docs/ui-ux.md
    // §2, #1586) — the premise the build and yard tabs already go on. Each
    // keeps a way back: Shift Change locks construction and still sets its
    // quota in Nodules, so a held or seen field keeps that readout, exactly as
    // Crystal's rule below does. In Sorrowgate the three read `NODULES 0`,
    // `BERTHS 6/0` in threat ink and `DRAW 0/0`, and the red read as an error.
    // And none of the row before the room's first snapshot (`heard`): every
    // figure on it is one the snapshot carries, so a seen Crystal field or a
    // skirmish's economy would otherwise print the zeros nobody sent (#1719).
    const heard = this.heard;
    const economy = heard && this.economyShown();
    const words = this.cellWords;

    this.resourceLabel.visible =
      heard &&
      (economy || this.nodules > 0 || this.nodes.some((n) => n.kind === ResourceKind.Nodule));
    if (this.resourceLabel.visible) {
      this.resourceLabel.text = this.watches.length
        ? String(Math.floor(this.nodules))
        : this.nodules.toFixed(0);
      this.spoken.nodules = `${words.nodules.text} ${this.resourceLabel.text}`;
    }

    // Crystal appears only once a player has some or has seen a field: an
    // always-on zero would be chrome, and this HUD spends space on decisions.
    const showCrystal =
      heard &&
      (this.crystal > 0 || this.nodes.some((n) => n.kind === ResourceKind.ResonanceCrystal));
    this.crystalLabel.visible = showCrystal;
    if (showCrystal) {
      this.crystalLabel.text = this.crystal.toFixed(0);
      this.spoken.crystal = `${words.crystal.text} ${this.crystalLabel.text}`;
    }

    // Biomass appears only once a player has killed something. An always-on
    // zero would be chrome, and this HUD spends its space on decisions.
    this.biomassLabel.visible = heard && this.biomass > 0;
    if (this.biomassLabel.visible) {
      this.biomassLabel.text = this.biomass.toFixed(0);
      this.spoken.biomass = `${words.biomass.text} ${this.biomassLabel.text}`;
    }

    // Berths (docs/economy.md §10): what is afloat and queued over what the
    // base grants. Always on where there is an economy, unlike Crystal and
    // Biomass — a commander with no hulls still has a grant, and the grant is a
    // decision about Foundries. Threat ink at the ceiling, where the next hull
    // is refused.
    this.berthsLabel.visible = heard && (economy || this.berths.granted > 0);
    if (this.berthsLabel.visible) {
      const full = this.berths.used >= this.berths.granted;
      this.berthsLabel.text = `${this.berths.used}/${this.berths.granted}`;
      this.berthsLabel.style.fill = full ? UI.threat : CHROME.text;
      this.spoken.berths = `${words.berths.text} ${this.berthsLabel.text}`;
    }

    // Thermal Draw, drawn as a *rate* and deliberately not like the stockpiles
    // beside it. docs/economy.md §2 makes it the one resource that is never
    // banked, so it reads "6/4" — what you make over what you owe — with a
    // segmented bar rather than a filling one. A number that could be mistaken
    // for a balance would be teaching the player the wrong thing about it.
    this.drawLabel.visible =
      heard && (economy || this.drawReport.capacity > 0 || this.drawReport.demand > 0);
    const deficit = this.drawReport.satisfaction < 1;
    if (this.drawLabel.visible) {
      this.drawLabel.text = `${this.drawReport.capacity.toFixed(0)}/${this.drawReport.demand.toFixed(0)}`;
      this.drawLabel.style.fill = deficit ? UI.threat : CHROME.text;
      this.spoken.draw = `${words.draw.text} ${this.drawLabel.text}`;
    }
    // Segments, one per unit of demand, filled up to what capacity covers.
    // Discrete because draw is discrete: you have four taps or you do not.
    const segments = Math.max(1, Math.min(12, Math.ceil(this.drawReport.demand)));
    const seg = STRIP.seg;
    // The bar runs on the value's line, after it: the cell is as wide as its
    // value and the bar, so `placeCell` and `stripStage` hear of its length.
    const drawTail = STRIP.ofGap + (segments - 1) * seg.step + seg.w;

    // The continuous half of the exposure report. Deliberately says only how
    // well you are seen, never by whom or from where — that is all the server
    // sends, and the HUD must not imply otherwise. A cell of its own since the
    // glass, in a well lit in threat, the one cell whose ink owns its glass.
    const tracked = this.exposure.tier >= ResolutionTier.Bearing;
    this.exposureLabel.visible = tracked;
    // Re-inked per frame rather than at build time: the threat colour is one of
    // the inks a colour-vision palette moves (§11), and a style set once in
    // `buildHudText` would keep the palette the player just left.
    this.exposureLabel.style.fill = UI.threat;
    if (tracked) this.exposureLabel.text = `TRACKED \u00d7${this.exposure.trackedCount}`;
    const lit = tracked && DRESS.glass !== null;
    this.glowText(this.exposureLabel, lit ? UI.threat : null, STRIP.glow.alert);
    const well = STRIP.well;
    const wellW = tracked ? well.textX + this.exposureLabel.width + well.padR : 0;

    // The count, at the right edge: the connection status stands in for it
    // until the room has sent a snapshot (`heard`), since `0` before one is a
    // count nobody made, and its word waits for a count to name.
    const contactCount = this.tracked.size;
    const counting = this.status === 'connected' && heard;
    this.statusLabel.text = counting ? `${contactCount}` : this.status;
    if (counting) this.spoken.contacts = `${words.contacts.text} ${this.statusLabel.text}`;
    const countRight = screenWidth - STRIP_PANE.side - STRIP.countRight;

    // The map's name over the clock, left of the count: the ground you are on
    // is context, not a live number. On the strip rather than over the world,
    // because everything drawn over the world is information about the match.
    //
    // The clock is the log's T+ axis made live (#208) — the same stamp() the
    // log's rows use, so the two agree to the second by construction.
    //
    // A dropped clock is not re-stamped every second (#857). Reading `width`
    // after a new stamp costs a `CanvasTextMetrics.measureText`, drawn or
    // not, because `ViewContainer.onViewUpdate` marks the bounds dirty on
    // every change (`ViewContainer.mjs:83`, pixi.js 8.19.0) — so a clock
    // stamped behind a full strip went on measuring, once a second, for a
    // label nothing drew. Asking whether the last stamp still fits costs
    // nothing, and it is the current stamp's answer too: the data face is
    // monospace and the stamp zero-padded, §3's rule, so its width follows
    // from its length. Hence the one exception, a stamp that gains or loses
    // a digit — the hundredth minute, or a rematch after one.
    //
    // Nor is there a clock before the first snapshot (#1697): `lastTick` is 0
    // until one lands, and a resumed mission at 10:44 read `T+00:00` for two
    // seconds. No time is truer than a wrong one, and the strip already knows
    // how to lay out without it.
    const clock = stamp(this.lastTick);
    if (this.clockLabel.visible || clock.length !== this.clockLabel.text.length) {
      this.clockLabel.text = clock;
    }

    // What the strip gives up when it runs out of room, in the owner's order
    // (`STRIP_GIVES`, docs/ui-ux.md §12.5, "What stands on the glass"): room
    // and words before numbers, then what repeats a number, then the clock,
    // half the meter and its second line, each step keeping what the one
    // before gave up. Nothing after that gives way: everything left is a live
    // number, and what the second line said is in the meter's explanation.
    //
    // Measured against the row the name and the clock are *on* (#743): the
    // last cell's right edge, the draw meter's segments or `TRACKED`'s well
    // included. Until #743 this read a second row the two could never collide
    // with, and printed them over the stockpiles rather than yielding. Which
    // UI scale each step starts at is a fact about how wide the cells happen
    // to be, so it lives in docs/ui-ux.md §13 with the fixture it was swept on.
    const stage = this.stripStage(screenWidth, drawTail, wellW, counting, heard);
    const worded = stage < STRIP_GIVES.words;
    this.clockLabel.visible = heard && stage < STRIP_GIVES.clock;
    if (this.clockLabel.visible) this.clockLabel.text = clock;
    this.mapLabel.visible = this.mapNamed && stage < STRIP_GIVES.name;

    const meterW = this.sigRowWidth(stage);
    this.kit.band(
      g,
      { x: -1, y: 0, w: screenWidth + 2, h: TOP_BAR_HEIGHT },
      'bottom',
      // Where the first cell's rule stands, below.
      sigX + meterW + STRIP.gap
    );
    this.drawSigMeter(g, sigX, performance.now(), stage);

    // The right edge of the last cell laid out, so a dropped one leaves no
    // gap.
    let edge = sigX + meterW;
    if (this.resourceLabel.visible) {
      edge = this.placeCell(
        g,
        edge + STRIP.gap,
        words.nodules,
        this.resourceLabel,
        'nodule',
        RESOURCE_COLOR[ResourceKind.Nodule],
        worded
      );
    } else words.nodules.visible = false;
    if (showCrystal) {
      edge = this.placeCell(
        g,
        edge + STRIP.gap,
        words.crystal,
        this.crystalLabel,
        'crystal',
        RESOURCE_COLOR[ResourceKind.ResonanceCrystal],
        worded
      );
    } else words.crystal.visible = false;
    if (this.biomassLabel.visible) {
      edge = this.placeCell(
        g,
        edge + STRIP.gap,
        words.biomass,
        this.biomassLabel,
        'biomass',
        FAUNA_COLOR,
        worded
      );
    } else words.biomass.visible = false;
    if (this.berthsLabel.visible) {
      edge = this.placeCell(
        g,
        edge + STRIP.gap,
        words.berths,
        this.berthsLabel,
        'berths',
        CHROME.textDim,
        worded
      );
    } else words.berths.visible = false;
    this.drawMeterRight = 0;
    this.drawMeterBottom = 0;
    if (this.drawLabel.visible) {
      const barred = stage < STRIP_GIVES.segments;
      edge = this.placeCell(
        g,
        edge + STRIP.gap,
        words.draw,
        this.drawLabel,
        'draw',
        CHROME.textDim,
        worded,
        barred ? drawTail : 0
      );
      if (barred) this.drawSegments(g, segments, deficit);
    } else words.draw.visible = false;
    if (tracked) {
      const wellX = edge + STRIP.gap;
      if (DRESS.glass !== null) {
        // The recipe's second stroke, drawn first so the rim sits on its glow.
        g.roundRect(wellX, well.top, wellW, well.h, well.h / 2).stroke({
          width: STRIP.glow.well.width,
          color: UI.threat,
          alpha: STRIP.glow.well.alpha,
        });
      }
      g.roundRect(wellX, well.top, wellW, well.h, well.h / 2)
        .fill({ color: UI.threat, alpha: 0.12 })
        .stroke({ width: 1, color: UI.threat, alpha: 0.7 });
      drawStripIcon(
        g,
        'eye',
        wellX + well.padL,
        STRIP.mid - STRIP.iconSize / 2,
        STRIP.iconSize,
        UI.threat
      );
      this.exposureLabel.position.set(
        wellX + well.textX,
        Math.round(STRIP.mid - this.exposureLabel.height / 2)
      );
      this.trackedWellX = wellX;
      this.trackedWellW = wellW;
      edge = wellX + wellW;
    }

    // The count's word goes with the cells' and the count stands on the
    // field's middle, as the connection's state does before it.
    const countWorded = counting && worded;
    words.contacts.visible = countWorded;
    this.statusLabel.position.set(
      countRight - this.statusLabel.width,
      countWorded ? STRIP.value : Math.round(STRIP.mid - this.statusLabel.height / 2)
    );
    let countLeft = this.statusLabel.x;
    if (countWorded) {
      words.contacts.position.set(countRight - words.contacts.width, STRIP.label);
      countLeft = Math.min(countLeft, words.contacts.x);
    }
    const countRule = countLeft - STRIP.gap;
    this.stripRule(g, countRule);

    // The name and the clock's cell stands against the count's rule.
    const clockW = this.clockLabel.visible ? this.clockLabel.width : 0;
    if (this.clockLabel.visible || this.mapLabel.visible) {
      const longer = Math.max(clockW, this.mapLabel.visible ? this.mapLabel.width : 0);
      const cellX = countRule - STRIP.gap - STRIP.textX - longer;
      this.stripRule(g, cellX);
      if (this.clockLabel.visible) {
        drawStripIcon(g, 'clock', cellX + STRIP.iconX, STRIP.icon, STRIP.iconSize, CHROME.textDim);
        // On the value line beside cells that keep their words, and on the
        // field's middle with the values once they have given them up.
        this.clockLabel.position.set(
          cellX + STRIP.textX,
          worded ? STRIP.value : Math.round(STRIP.mid - this.clockLabel.height / 2)
        );
      }
      this.mapLabel.position.set(cellX + STRIP.textX, STRIP.label);
    }

    // The strip is laid out; say where it ended up, so the DOM overlay can
    // put an explanation on each number (§7, #724).
    this.recordStrip();

    // A match's verdict, and never a mission's: a mission sends no `gameOver`,
    // since nobody was beaten, and its outcome is its card's own heading. That
    // card lists the objectives, so it is tall enough to cut a line set here in
    // two, where a match's stands clear under it (docs/ui-ux.md §12.5).
    if (this.gameOver !== null) {
      const { winnerSlot } = this.gameOver;
      const won = winnerSlot === this.slot;
      // The loss names no cause, because the result carries none: a fallen
      // Bastion, a scuttling and a resignation (#1588) all arrive as one
      // `winnerSlot`. "BASTION LOST" stood over a resigned player's Bastion,
      // still standing on screen. The result card's own heading is the line.
      // Below zero nobody won: the last Bastions standing fell together (#2276).
      const [text, ink] = won
        ? ['THE RIFT FALLS SILENT — VICTORY', UI.friendly]
        : winnerSlot < 0
          ? ['MATCH ENDED — NO WINNER', CHROME.tells]
          : ['CONTACT LOST — DEFEAT', UI.threat];
      this.bannerLabel.text = text;
      this.bannerLabel.style.fill = ink;
      this.bannerLabel.position.set(screenWidth / 2, this.hudHeight() / 2);
    } else {
      this.bannerLabel.text = '';
    }
  }

  /**
   * Diagonal hatching inside a rect.
   *
   * Reserved for crush damage: it must never be mistaken for the ordinary
   * damage a repair will undo, and a distinct *texture* survives colour-vision
   * differences in a way a distinct hue would not (docs/ui-ux.md §11).
   */
  private hatch(g: Graphics, x: number, y: number, w: number, h: number, color: number): void {
    if (w <= 0 || h <= 0) return;
    g.rect(x, y, w, h).fill({ color: 0x000000, alpha: 0.55 });
    const step = 4;
    for (let offset = 0; offset < w + h; offset += step) {
      const x0 = x + Math.min(offset, w);
      const y0 = y + Math.max(0, offset - w);
      const x1 = x + Math.max(0, offset - h);
      const y1 = y + Math.min(offset, h);
      g.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 1, color, alpha: 0.85 });
    }
    g.rect(x, y, w, h).stroke({ width: 1, color, alpha: 0.6 });
  }

  /**
   * The marquee, drawn in screen space over everything.
   *
   * Deliberately thin and unfilled: it sits on top of contacts, and a solid
   * box would hide the one thing the player is most likely watching while
   * they drag.
   */
  private drawMarquee(): void {
    const g = this.hudGraphics;
    if (this.marquee === null) return;
    const rect = EchoRenderer.normalise(this.marquee);
    const w = rect.right - rect.left;
    const h = rect.bottom - rect.top;
    // Slop is a *pointer* distance, so it is judged before the HUD's scale is
    // divided out: how far a hand moved does not change with UI scale.
    if (Math.hypot(w, h) <= DRAG_SLOP_PX) return;
    // The marquee is recorded in client pixels and drawn into the scaled HUD
    // layer, so it is divided back like every other pointer coordinate — at
    // 150% an undivided box would trail the cursor by half its own width.
    const k = 1 / this.uiScale;
    const [x, y, bw, bh] = [rect.left * k, rect.top * k, w * k, h * k];
    g.rect(x, y, bw, bh).fill({ color: UI.accent, alpha: 0.06 });
    g.rect(x, y, bw, bh).stroke({ width: 1, color: UI.accent, alpha: 0.9 });
  }

  /**
   * Where one of the player's own hulls is this frame: between its last two
   * snapshots, from the conn's tracker (#429; docs/ui-ux.md §12), so the ink this
   * pass paints about a hull glides with the hull the conn is drawing. Ink that
   * sits on the hull goes through `projectInWater` from here, and so stands beside
   * a wall drawn over it (#2453). What measures the water stays at this place.
   * Without a conn there is nothing to glide toward, and the snapshot stands.
   */
  private drawnPosition(unit: OwnUnit): { x: number; y: number; depth: number } {
    const conn = this.conn;
    if (conn === null) {
      this.drawnScratch.x = unit.x;
      this.drawnScratch.y = unit.y;
      this.drawnScratch.depth = unit.depth;
      return this.drawnScratch;
    }
    return conn.motion.at(unit, this.frameNowMs, this.drawnScratch);
  }

  /**
   * The local half of order feedback (docs/ui-ux.md §12): a ring at the point
   * ordered, now, and the route to it drawn from the hull until the server's
   * plan takes over. What was *asked*, never what the hull is doing. `mark` is
   * where the ring goes when the point is a hull drawn beside a wall (#2453).
   */
  private noteOrder(
    unitIds: readonly number[],
    kind: QueuedOrderView['kind'],
    x: number,
    y: number,
    queued: boolean,
    depth?: number,
    mark: { x: number; y: number } = { x, y }
  ): void {
    this.orderMarkers.push(
      depth === undefined
        ? { kind, x: mark.x, y: mark.y, atMs: performance.now() }
        : { kind, x, y, depth, atMs: performance.now() }
    );
    this.ordersSeq++;
    // Every marker-painting order passes here but the rally, which paints its
    // own: the cue's visual twin is the marker (docs/audio-direction.md §12).
    this.callbacks.onInterfaceCue('order');
    for (const id of unitIds) {
      let pending = this.pendingOrders.get(id);
      if (pending === undefined) {
        pending = [];
        this.pendingOrders.set(id, pending);
      }
      // An unqueued order replaces the whole plan, exactly as it does on the
      // server (Match.applyMove).
      if (!queued) pending.length = 0;
      pending.push(
        depth === undefined
          ? { kind, x, y, queued, seq: this.snapshotSeq }
          : { kind, x, y, depth, queued, seq: this.snapshotSeq }
      );
    }
  }

  /**
   * A plumb line from a point in the water down to the ground under it: what
   * makes an order's depth readable at a glance, as a hull's own plumb line
   * does in the conn view (depthCues.ts). Nothing for a point on the ground.
   */
  private plumbTo(g: Graphics, x: number, y: number, depthM: number): boolean {
    const place = this.inWater(x, y, depthM);
    const at = this.project(place.x, place.y, depthM);
    if (at === null || !at.visible) return false;
    const ax = at.x;
    const ay = at.y;
    const foot = this.project(place.x, place.y, null);
    if (foot === null || !foot.visible) return false;
    if (Math.hypot(foot.x - ax, foot.y - ay) < 2) return false;
    g.moveTo(ax, ay).lineTo(foot.x, foot.y);
    return true;
  }

  /**
   * The places a mission is sending the player, on the chart — docs/ui-ux.md
   * §10.5 (#1611). A newcomer told to hold *at the arch* stood under it for ten
   * minutes without knowing it was there, because nothing on screen said so.
   *
   * Rung 6, instruments (docs/map-visuals.md §5): the player's own orders
   * drawn on the ground, in the interface cyan that tells, and the order
   * route's argument for the placement. The ring is a course on the chart
   * floor at the marker's radius, cut at the rim and broken behind models as
   * every ground ring is (`traceCircle`). The name is a symbol and billboards
   * (gate 8), held at screen size where §10.5's rule puts it (`placeMarkName`,
   * #1662): over the ring's far side, on clear water, off the hulls the ring is
   * drawn round — the arch's ring takes in all four escorts.
   *
   * Every ring is traced before any name is placed, so each name knows every
   * line it could cross; and the names go in the mission's own marker order,
   * so an earlier one keeps its place and a later one moves along its ring.
   *
   * With a hull in hand that has rings of its own, another's keep their line and
   * lose their name (#2668): nineteen names stood over one row of rings, and the
   * four the hint had just listed were to be found among them.
   */
  private drawMissionMarks(): void {
    const g = this.ringLayer;
    this.drawTenderEars(g);
    const trace = this.markTrace;
    const ends = this.markTraceEnds;
    trace.length = 0;
    ends.length = 0;
    for (const mark of this.missionMarks) {
      if (this.traceCircle(g, mark.x, mark.y, mark.radiusM, null, undefined, trace)) {
        g.stroke({ width: 1.5, color: UI.accent, alpha: INSTRUMENT_OUTLINE_ALPHA.missionMarker });
      }
      ends.push(trace.length);
    }
    const inHand = (mark: MissionMarker): boolean =>
      mark.taker !== undefined && this.selected.has(mark.taker.unitId);
    const ownOnly = this.missionMarks.some(inHand);
    const names = this.markNames.children as Text[];
    const placed = this.placedNames;
    placed.length = 0;
    this.markBoxesTried = 0;
    let shown = 0;
    for (let m = 0; m < this.missionMarks.length; m++) {
      const mark = this.missionMarks[m]!;
      if (ownOnly && mark.taker !== undefined && !inHand(mark)) {
        this.markHolds.delete(mark.id);
        continue;
      }
      let name = names[shown];
      if (name === undefined) {
        name = new Text({
          text: '',
          style: { fontFamily: DRESS.fontData, fontSize: 12, letterSpacing: 1, fill: UI.textDim },
        });
        name.anchor.set(0.5, 1);
        this.markNames.addChild(name);
      }
      name.text = mark.name!;
      name.style.fill = UI.textDim;
      const w = name.width;
      const h = name.height;
      if (!this.placeMarkName(m, w, h)) {
        this.markHolds.delete(mark.id);
        continue;
      }
      const box = this.markBest;
      placed.push(box.x, box.y, box.x + w, box.y + h);
      // Anchored at the foot of its box, as the name always was. The box was
      // placed with its foot on a whole pixel, so the rounding only sheds the
      // float error of `- w / 2` and `- h`; it never moves the name off the box
      // tested.
      name.position.set(Math.round(box.x + w / 2), Math.round(box.y + h));
      name.visible = true;
      shown++;
    }
    for (let i = shown; i < names.length; i++) names[i]!.visible = false;
  }

  /**
   * Where marker `m`'s name stands — docs/ui-ux.md §10.5's rule (#1662) — as
   * the top-left of its box in `markBest`; false when the chart draws none.
   *
   * Three ways, each tried only when the one before found no box with room on
   * the water: over the ring's far side; then, for a view standing inside the
   * ring, along the head of the water, or, for one outside it, outside the
   * near side. Within a way the first box clear of everything wins. One that
   * only crosses another marker's ring, or else only sits on a hull, is kept
   * in case nothing clear turns up: a name on a hull beats no name (#1611).
   */
  private placeMarkName(m: number, w: number, h: number): boolean {
    const mark = this.missionMarks[m]!;
    const scale = this.uiScale;
    const water = this.markWater;
    // Below the strip, above the console and its hint line, and right of the
    // depth ribbon's column — kept whether or not the ribbon is drawn, so
    // selecting a hull never moves a name. The panels come out box by box.
    water.x = RIBBON_UNITS * scale;
    water.y = TOP_BAR_HEIGHT * scale;
    water.widthM = this.app.screen.width - water.x;
    water.heightM = this.app.screen.height - (CONSOLE_HEIGHT + HINT_LINE_HEIGHT) * scale - water.y;
    if (water.widthM < w || water.heightM < h) return false;
    const held = this.markHolds.get(mark.id);
    const best = this.markBest;
    best.fault = Infinity;
    this.markAlongRing(m, MARK_FAR, w, h, held);
    if (best.fault === Infinity) {
      const frame = this.conn?.frame;
      const inside =
        frame !== undefined && Math.hypot(frame.xM - mark.x, frame.yM - mark.y) < mark.radiusM;
      if (inside) this.markAtHead(m, w, h, held);
      else this.markAlongRing(m, MARK_NEAR, w, h, held);
    }
    if (best.fault === Infinity) return false;
    if (held === undefined) this.markHolds.set(mark.id, { mode: best.mode, at: best.at });
    else {
      held.mode = best.mode;
      held.at = best.at;
    }
    return true;
  }

  /**
   * Try marker `m`'s name along one side of its ring as drawn: the far side,
   * where the line runs left to right on the screen, or the near side. The
   * points are `MARK_NAME_STEP_PX` apart on the water, tried highest first,
   * and each box stands `MARK_NAME_GAP_PX` off the line along its outward
   * normal: straight above the ring's top, leaning out the way the ring falls
   * on a shoulder. The ring is traced clockwise on the screen whatever the
   * camera's yaw, which is what puts the far side on top and its outside on
   * the left of the line's travel.
   */
  private markAlongRing(
    m: number,
    mode: number,
    w: number,
    h: number,
    held: MarkHold | undefined
  ): void {
    const trace = this.markTrace;
    const start = m === 0 ? 0 : this.markTraceEnds[m - 1]!;
    const end = this.markTraceEnds[m]!;
    const water = this.markWater;
    const span = this.markSpan;
    const far = mode === MARK_FAR;
    const holdAt = held !== undefined && held.mode === mode ? held.at : null;
    // The side's length on the water first, so a long line spaces its points
    // wider rather than trying more of them.
    let length = 0;
    for (let i = start + 4; i < end; i += 4) {
      if (trace[i + 2] !== 1) continue;
      const ax = trace[i - 4]!;
      const ay = trace[i - 3]!;
      const bx = trace[i]!;
      const by = trace[i + 1]!;
      if (bx > ax !== far || !clipSegment(water, ax, ay, bx, by, span)) continue;
      length += Math.hypot(bx - ax, by - ay) * (span[1] - span[0]);
    }
    if (length === 0) return;
    const step = Math.max(MARK_NAME_STEP_PX, length / MARK_NAME_POINTS_MAX);
    // Six numbers a point: where, its place along the ring, the line's unit
    // direction there, and 1 for the point the name held last pass.
    const points = this.markPoints;
    points.length = 0;
    for (let i = start + 4; i < end; i += 4) {
      if (trace[i + 2] !== 1) continue;
      const ax = trace[i - 4]!;
      const ay = trace[i - 3]!;
      const bx = trace[i]!;
      const by = trace[i + 1]!;
      if (bx > ax !== far || !clipSegment(water, ax, ay, bx, by, span)) continue;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      const t0 = span[0];
      const t1 = span[1];
      const at0 = trace[i - 1]!;
      const at1 = trace[i + 3]!;
      const n = Math.max(1, Math.ceil((len * (t1 - t0)) / step));
      for (let k = 0; k <= n; k++) {
        const t = t0 + ((t1 - t0) * k) / n;
        points.push(ax + dx * t, ay + dy * t, at0 + (at1 - at0) * t, dx / len, dy / len, 0);
      }
      // The point held last pass, exactly where it now is, so a sway that
      // slides it between two of the evenly spaced points does not drop it.
      if (holdAt !== null && at1 > at0) {
        const t = (holdAt - at0) / (at1 - at0);
        if (t >= t0 && t <= t1) {
          points.push(ax + dx * t, ay + dy * t, holdAt, dx / len, dy / len, 1);
        }
      }
    }
    const order = this.markOrder;
    order.length = 0;
    for (let p = 0; p < points.length; p += 6) order.push(p);
    // Highest first, the held point counted `MARK_NAME_HOLD_PX` higher than it
    // stands; left before right between two level points, for a fixed answer.
    const rank = (p: number): number =>
      points[p + 1]! - (points[p + 5] === 1 ? MARK_NAME_HOLD_PX : 0);
    order.sort((a, b) => rank(a) - rank(b) || points[a]! - points[b]!);
    const best = this.markBest;
    for (const p of order) {
      const nx = points[p + 4]!;
      const ny = -points[p + 3]!;
      const lift = MARK_NAME_GAP_PX + (Math.abs(nx) * w) / 2 + (Math.abs(ny) * h) / 2;
      // The box as it will be drawn, its foot on a whole pixel: tested where
      // it stood before rounding, a corner half a pixel off the line beside
      // its point was drawn across it (#1681).
      const x0 = Math.round(points[p]! + nx * lift) - w / 2;
      const y0 = Math.round(points[p + 1]! + ny * lift + h / 2) - h;
      const fault = this.markFault(m, x0, y0, w, h, points[p + 5] === 1);
      if (fault < 0 || fault >= best.fault) continue;
      best.fault = fault;
      best.x = x0;
      best.y = y0;
      best.mode = mode;
      best.at = points[p + 2]!;
      if (fault === 0) return;
    }
  }

  /**
   * Try marker `m`'s name along the head of the water, centred first and then
   * a name's width either side, left before right: for a view standing inside
   * a ring whose far side has no room on the water (§10.5). Fixed to the
   * screen, so it neither sways nor needs holding by height.
   */
  private markAtHead(m: number, w: number, h: number, held: MarkHold | undefined): void {
    const water = this.markWater;
    const centre = water.x + water.widthM / 2;
    // On whole pixels, as `markAlongRing`'s boxes are: tested as drawn.
    const y0 = Math.round(water.y + MARK_NAME_GAP_PX + h) - h;
    const best = this.markBest;
    for (let i = 0; i < MARK_HEAD_SLOTS; i++) {
      const k = i % 2 === 1 ? -(i + 1) / 2 : i / 2;
      const x0 = Math.round(centre + k * (w + 2 * MARK_NAME_GAP_PX)) - w / 2;
      const kept = held !== undefined && held.mode === MARK_HEAD && held.at === k;
      const fault = this.markFault(m, x0, y0, w, h, kept);
      if (fault < 0 || fault >= best.fault) continue;
      best.fault = fault;
      best.x = x0;
      best.y = y0;
      best.mode = MARK_HEAD;
      best.at = k;
      if (fault === 0) return;
    }
  }

  /**
   * How badly a name's box at (x0, y0) sits (#1662): -1 where it may not stand
   * at all — off the water, under a floating panel or MENU, on an earlier name, across
   * its own ring — then 2 on a hull, 1 across another marker's ring, 0 clear.
   * A new place has to clear the hulls by `MARK_NAME_CLEAR_PX`; the place the
   * name `held` last pass only has to clear them.
   */
  private markFault(
    m: number,
    x0: number,
    y0: number,
    w: number,
    h: number,
    held: boolean
  ): number {
    this.markBoxesTried++;
    const x1 = x0 + w;
    const y1 = y0 + h;
    const water = this.markWater;
    if (
      x0 < water.x ||
      y0 < water.y ||
      x1 > water.x + water.widthM ||
      y1 > water.y + water.heightM
    ) {
      return -1;
    }
    const scale = this.uiScale;
    if (this.underPanel(x0 / scale, y0 / scale, x1 / scale, y1 / scale)) return -1;
    const gap = MARK_NAME_GAP_PX;
    if (boxesMeet(this.placedNames, x0 - gap, y0 - gap, x1 + gap, y1 + gap)) return -1;
    if (this.markRingCrosses(m, x0, y0, x1, y1)) return -1;
    const pad = held ? 0 : MARK_NAME_CLEAR_PX;
    if (
      boxesMeet(this.figureFootprints, x0 - pad, y0 - pad, x1 + pad, y1 + pad) ||
      boxesMeet(this.contactFootprints, x0 - pad, y0 - pad, x1 + pad, y1 + pad) ||
      (this.conn?.inkCrossesHulls(x0 - pad, y0 - pad, x1 + pad, y1 + pad, this.arrivedTracks) ??
        false)
    ) {
      return 2;
    }
    for (let r = 0; r < this.markTraceEnds.length; r++) {
      if (r !== m && this.markRingCrosses(r, x0, y0, x1, y1)) return 1;
    }
    return 0;
  }

  /** Whether marker `r`'s ring, as drawn this pass, crosses the box. */
  private markRingCrosses(r: number, x0: number, y0: number, x1: number, y1: number): boolean {
    const trace = this.markTrace;
    const start = r === 0 ? 0 : this.markTraceEnds[r - 1]!;
    const end = this.markTraceEnds[r]!;
    const rect = this.markRect;
    rect.x = x0;
    rect.y = y0;
    rect.widthM = x1 - x0;
    rect.heightM = y1 - y0;
    for (let i = start + 4; i < end; i += 4) {
      if (trace[i + 2] !== 1) continue;
      const ax = trace[i - 4]!;
      const ay = trace[i - 3]!;
      const bx = trace[i]!;
      const by = trace[i + 1]!;
      if (
        Math.max(ax, bx) < x0 ||
        Math.min(ax, bx) > x1 ||
        Math.max(ay, by) < y0 ||
        Math.min(ay, by) > y1
      ) {
        continue;
      }
      if (clipSegment(rect, ax, ay, bx, by, this.markSpan)) return true;
    }
    return false;
  }

  /**
   * A tender's ears — docs/mission-sorrowgate.md §8 (#1594). A tender moves only
   * while a hull of the flight is within 400 m of it, and a newcomer who sent
   * the flight on ahead watched the tender stop with nothing on screen to say
   * how far was too far. So each loaded tender wears the radius: cyan while an
   * escort is inside it, the interface's magenta while the tender is held for
   * want of one, which is the ring asking (map-visuals.md §5's voice).
   *
   * Rung 6, beside the mission's markers: the player's own freight and an
   * authored number. A course on the chart floor round the tender's own place,
   * so it glides with it, cut at the rim like every ground ring. It measures the
   * water, so it stays there where a wall sets the tender's hull aside (#2453).
   *
   * A selected tender's ring is the heavier line, so it can be followed through
   * the nine others Thin Water opens with (#2476). Weight and not hue, which is
   * the answer's, and the rest keep theirs: one Corvette can cover several, and
   * that is read off where they overlap. With two or more tenders and all of them
   * in hand there is no ring to pick out, and ten heavy ones would bury the
   * chart, so none is. A lone tender, Baffle's plant, has the heavier ring in hand.
   */
  private drawTenderEars(g: Graphics): void {
    const ears = this.missionEars;
    if (ears === null) return;
    const tenders = this.units.filter((own) => ears.unitIds.includes(own.id));
    const all = tenders.length > 1 && tenders.every((own) => this.selected.has(own.id));
    const heavy = (own: OwnUnit) => !all && this.selected.has(own.id);
    // The heavy ones last, so no lighter ring is drawn across them.
    for (const pass of [false, true]) {
      for (const unit of tenders) {
        if (heavy(unit) !== pass) continue;
        const at = this.drawnPosition(unit);
        if (this.traceCircle(g, at.x, at.y, ears.radiusM, null)) {
          g.stroke({
            width: pass ? 2.5 : 1.5,
            color: this.missionEarsAsking.has(unit.id) ? UI.glassStroke : UI.accent,
            alpha: pass
              ? INSTRUMENT_OUTLINE_ALPHA.tenderEarsSelected
              : INSTRUMENT_OUTLINE_ALPHA.tenderEars,
          });
        }
      }
    }
  }

  /**
   * Queued orders, drawn as the route they are.
   *
   * Only for the selection: every unit drawing its plan at once would bury
   * the map in lines. Anchors are where each order pointed when it was
   * given — for a queued attack that is deliberately not the target's live
   * position, which the player may no longer be entitled to.
   *
   * Order routes and the click's acknowledgement. Rung 6, instruments: §5's
   * row does not name them, and they are placed by its voice — cyan tells,
   * red warns — and because an order is the player's own interface, not a
   * mark about the sea. The acknowledgement fades to nothing by design and is
   * weighed at its peak (#866). Every alpha here is the ladder's (ladder.ts).
   */
  private drawOrderPlans(): void {
    const g = this.ringLayer;
    const now = this.frameNowMs;

    for (const unit of this.units) {
      if (!this.selected.has(unit.id)) continue;
      // An unqueued local order stands in for the server's plan until the
      // server has it; a queued one is drawn after the plan it extends
      // (`planOf`).
      const plan = this.planOf(unit);
      if (plan.length === 0) continue;

      // The route is plotted on the ground — a course on the chart floor —
      // and its markers are instrument glyphs, held at screen size.
      const d = this.drawnPosition(unit);
      let { x: fromX, y: fromY } = this.inWater(d.x, d.y, d.depth);
      for (const order of plan) {
        const depth = order.depth ?? null;
        const { x: toX, y: toY } = depth === null ? order : this.inWater(order.x, order.y, depth);
        if (this.traceLine(g, fromX, fromY, toX, toY, null)) {
          g.stroke({ width: 1.5, color: UI.accent, alpha: INSTRUMENT_OUTLINE_ALPHA.orderRoute });
        }
        // The route stays a course on the chart floor; a leg given a depth
        // stands its ring at that depth on a plumb line from the course, so
        // the plan reads in three dimensions as the click did (§9, #1132).
        if (depth !== null && this.plumbTo(g, order.x, order.y, depth)) {
          g.stroke({ width: 1, color: UI.accent, alpha: INSTRUMENT_OUTLINE_ALPHA.orderRoute });
        }
        const p = this.project(toX, toY, depth);
        if (p !== null && p.visible) {
          const marker = order.kind === 'move' ? 7 : 11;
          const hostile = order.kind === 'attack' || order.kind === 'attackMove';
          g.circle(p.x, p.y, marker).stroke({
            width: 1.5,
            color: hostile ? UI.threat : UI.accent,
            alpha: INSTRUMENT_OUTLINE_ALPHA.orderMarker,
          });
        }
        fromX = toX;
        fromY = toY;
      }
    }

    // The click's own acknowledgement: a ring that closes on the point over
    // ORDER_MARKER_MS, in the order's colour. Under reduced motion it holds
    // its size and only fades. Painted for every order given, selected or
    // not, because the click happened whether or not the hull stays selected.
    let keep = 0;
    for (const marker of this.orderMarkers) {
      const t = (now - marker.atMs) / ORDER_MARKER_MS;
      if (t >= 1) continue;
      this.orderMarkers[keep++] = marker;
      const color =
        marker.kind === 'attack' || marker.kind === 'attackMove' ? UI.threat : UI.accent;
      const alpha = INSTRUMENT_OUTLINE_ALPHA.orderAckPeak * (1 - t);
      // At its depth, on a plumb line to the ground below it (§9): a click is
      // a point in the water, and the ring says which point.
      if (marker.depth !== undefined && this.plumbTo(g, marker.x, marker.y, marker.depth)) {
        g.stroke({ width: 1 * this.uiScale, color, alpha });
      }
      const p = this.projectInWater(marker.x, marker.y, marker.depth ?? null);
      if (p === null || !p.visible) continue;
      const radius = this.reducedMotion ? 9 : 16 - 11 * t;
      g.circle(p.x, p.y, radius * this.uiScale).stroke({
        width: 1.5 * this.uiScale,
        color,
        alpha,
      });
    }
    this.orderMarkers.length = keep;
    const preview = this.destination;
    if (
      preview?.point &&
      Number.isFinite(preview.point.x) &&
      Number.isFinite(preview.point.y) &&
      Number.isFinite(preview.depthM)
    ) {
      const { x, y } = preview.point;
      const reading = readMovePreview(preview, this.terrain, this.units, this.refits);
      const color = reading.reason === null ? UI.accent : UI.threat;
      if (this.plumbTo(g, x, y, preview.depthM)) g.stroke({ width: 1.5, color, alpha: 0.9 });
      const p = this.projectInWater(x, y, preview.depthM);
      if (p?.visible) g.circle(p.x, p.y, 9 * this.uiScale).stroke({ width: 2, color });
    }
  }

  /**
   * Effective Pressure Rating: what the hull owns plus what it is renting.
   *
   * What it owns is the server's `pressureRating`, never the roster's
   * `effectivePressureRating`: the roster cannot know a bought refit, and a
   * refitted hull read one band low, with a crush warning at depths it holds
   * (#1245).
   */
  private effectivePr(unit: OwnUnit): number {
    return unit.pressureRating + unit.pressureBonus;
  }

  /**
   * Would this hull be crushed at that depth?
   *
   * One predicate, two questions. Asked of where a hull *is*, it is the
   * reactive warning that has always been here — the hull is already dying.
   * Asked of where an order would *send* it, it is the warning
   * docs/systems-combat.md §8 requires, and the difference between crush-baiting
   * beating the inattentive (intended) and beating the uninformed (not).
   */
  private wouldCrush(unit: OwnUnit, depthM: number): boolean {
    return requiredPressureRating(depthM) > this.effectivePr(unit);
  }

  /** True when the hull is deeper than its effective rating can survive. */
  private isCrushing(unit: OwnUnit): boolean {
    return this.wouldCrush(unit, unit.depth);
  }

  /**
   * What the click under the cursor would order, for the Alt preview (§8):
   * the depth the selection would end at, whether that is on the ground and
   * follows it, whether it is a dive or level, whether it would crush a hull
   * in the selection, and how long the lead hull's climb or descent takes.
   *
   * The floor test is the server's own (`onTheGround`), on the same public
   * grid. A move onto the ground ends at the clearance over the floor there,
   * and never crushes: following the floor stops where the ground falls past a
   * hull's rating (docs/systems-depth.md §2). So over a floor below a selected
   * hull's rating the mark is a depth that hull will not reach, and
   * `stopsShort` is what says so. Inside the lead hull's own ring the click is
   * the order to be at the place, and does go past it (`goesDownTo`). Null off
   * the water, as the console is (§9, #2375), or before a conn view.
   */
  private clickPreview(selected: readonly OwnUnit[]): {
    x: number;
    y: number;
    depthM: number;
    follows: boolean;
    dives: boolean;
    breaksSilence: boolean;
    level: boolean;
    crushes: boolean;
    stopsShort: boolean;
    seconds: number;
  } | null {
    const lead = selected[0];
    const terrain = this.terrain;
    if (this.overConsole(this.pointerClient.x, this.pointerClient.y)) return null;
    const water = this.screenToWater(this.pointerClient.x, this.pointerClient.y);
    if (lead === undefined || terrain === null || water === null) return null;
    const floor = terrain.floor[this.terrainCell(water.x, water.y)] ?? 0;
    const follows = onTheGround(floor, water.depthM);
    const depthM = follows ? this.floorStation(terrain, water.x, water.y) : water.depthM;
    // A depth order inside the arrival epsilon snaps at once and never
    // descends (`depth.ts`), so it is never charged the descent's SIG, either
    // way (§8, #1246). Like `DIVE` and `RISE` it prices the mark against the
    // lead hull's depth, not the way there. A deeper open-water mark's one cost
    // is the silence `setDepthTarget` breaks, which the readout names for a
    // silent lead hull. A follow mark inside the snap costs nothing: the
    // follow mode holds its station without a depth order and leaves the
    // silence alone. Otherwise it is `LEVEL`, as the hull's own depth and a
    // short climb are.
    const deeper = depthM > lead.depth;
    const snaps = Math.abs(depthM - lead.depth) <= DEPTH.ARRIVAL_EPSILON_M;
    const dives = deeper && !snaps;
    const breaksSilence = deeper && snaps && !follows && lead.silentRunning;
    const level = snaps && !breaksSilence;
    const rated = (unit: OwnUnit) => !this.wouldCrush(unit, depthM);
    const down = follows && this.goesDownTo(lead, toneRingAt(lead, this.missionMarks, water));
    const crushes = down || (!follows && !selected.every(rated));
    const stopsShort = !down && follows && !selected.every(rated);
    // At the navy's own rates: a Drive Refit dives and climbs faster
    // (docs/systems-progression.md §2), and the server moves the hull at that.
    const rate =
      (dives ? DEPTH.DESCENT_RATE_MPS : DEPTH.ASCENT_RATE_MPS) * refitSpeedFactor(this.refits);
    const seconds = Math.abs(depthM - lead.depth) / rate;
    const { x, y } = water;
    return { x, y, depthM, follows, dives, breaksSilence, level, crushes, stopsShort, seconds };
  }

  /**
   * Whether a click in this ring takes the hull it waits for down past its rating. Following the
   * floor would stop short of the place, and the order is to be at it (docs/ui-ux.md §10.5, #2600).
   */
  private goesDownTo(unit: OwnUnit, ring: MissionMarker | undefined): boolean {
    const depthM = ring?.taker?.depthM;
    return depthM !== undefined && this.wouldCrush(unit, depthM);
  }

  /**
   * The follow mode's own station over a point (`followTheFloor`): the clearance over the
   * floor, held under a roof the clearance does not fit beneath.
   */
  private floorStation(terrain: TerrainPayload, x: number, y: number): number {
    const cell = this.terrainCell(x, y);
    const heldM = Math.min((terrain.floor[cell] ?? 0) - FOLLOW_FLOOR.CLEARANCE_M, DEPTH.MAX_M);
    return Math.max(terrain.ceiling[cell] ?? 0, heldM);
  }

  /**
   * Whether a move to there along the floor dives this hull (`followTheFloor`). It goes toward
   * the depth its place asks for, and to no ground past its rating: short of a place too deep
   * for it, it still goes down to what ground it may on the way, read here on a straight line.
   */
  private divesAlongTheFloor(unit: OwnUnit, x: number, y: number): boolean {
    const terrain = this.terrain;
    if (terrain === null) return false;
    const endM = this.floorStation(terrain, x, y);
    if (endM <= unit.depth + DEPTH.ARRIVAL_EPSILON_M) return false;
    const [dx, dy] = [x - unit.x, y - unit.y];
    const steps = Math.max(1, Math.ceil((2 * Math.hypot(dx, dy)) / terrain.cellM));
    for (let i = 0; i <= steps; i++) {
      const [wayX, wayY] = [unit.x + (dx * i) / steps, unit.y + (dy * i) / steps];
      const toM = Math.min(endM, this.floorStation(terrain, wayX, wayY));
      if (toM > unit.depth + DEPTH.ARRIVAL_EPSILON_M && !this.wouldCrush(unit, toM)) return true;
    }
    return false;
  }

  /** The ladder's tube this frame, or null in a window too short to read one in. */
  private ladderTube(): Tube | null {
    const y = RIBBON_TOP + RIBBON_END;
    const h = this.hudHeight() - CONSOLE_HEIGHT - RIBBON_BOTTOM_PAD - RIBBON_END - y;
    // Too short to read; better absent than misleading.
    return h < LADDER.least ? null : { x: RIBBON_X, y, w: RIBBON_WIDTH, h };
  }

  /**
   * The depth ribbon (docs/ui-ux.md §8; its marks are §12.5's, "The depth
   * ladder", #2182).
   *
   * Depth is the axis the player commits on, so it gets permanent screen space
   * rather than living inside a selection card. What it shows is the band
   * structure — Shelf / Mid-Water / Abyssal and the boundaries between them —
   * with a marker per selected hull, because the bands are what a commander
   * reasons about; the metre figure is only ever a confirmation.
   *
   * It also draws the **thermocline** (docs/systems-echo.md §3): a cyan line
   * at 1,200 m with the duct hatched around it. Not a band — it is not terrain
   * and has no cells, it modifies a listening pair rather than a place — which
   * is why it is cyan against the bands' rim ink, and why it appears here and
   * nowhere in the world view. Drawing it reveals nothing: the boundary is a
   * published constant, identical on every map.
   *
   * It always carries the camera's focus depth, which is where a click into
   * open water lands (#1132), and while Alt is held it previews the click
   * under the cursor: the depth it would order and what getting there costs
   * in SIG and in rating. Same bargain as the ping preview — see the price
   * before you pay it.
   */
  private drawDepthRibbon(): void {
    const g = this.ribbonGraphics;
    g.clear();
    this.readoutCapsule = null;

    const selected = this.selectedUnits();
    const tube = this.ladderTube();
    // Nothing selected: the marks would be decoration, and screen space in
    // this game is spent on information the player can act on.
    if (selected.length === 0 || tube === null) {
      for (const name of LADDER_NAMES) this.ladderNames[name].visible = false;
      this.orderedDepth.visible = false;
      this.ribbonReadout.visible = false;
      return;
    }

    this.kit.tube(g, tube);

    // Each band's own water, darkening with depth: the strip should read as a
    // descent before any name is parsed. The Lid's is the threat ink's breath
    // under its hatch.
    const lidY = ladderY(LID.DEPTH_M, tube);
    const shelfY = ladderY(DEPTH_BANDS[DepthBand.Shelf].max, tube);
    const deepY = ladderY(DEPTH_BANDS[DepthBand.MidWater].max, tube);
    const foot = tube.y + tube.h;
    g.poly(tubeSlice(tube, tube.y, lidY)).fill({ color: UI.threat, alpha: LADDER_WATER.lid });
    g.poly(tubeSlice(tube, lidY, shelfY)).fill(LADDER_WATER.shelf);
    g.poly(tubeSlice(tube, shelfY, deepY)).fill(LADDER_WATER.mid);
    g.poly(tubeSlice(tube, deepY, foot)).fill(LADDER_WATER.abyss);

    // The Lid — the sour top 150 m (docs/systems-depth.md §2, docs/world.md).
    // Threat-hatched rather than filled: it is danger, not a fourth band, and
    // the hatch is the same register the card's hatched health bar uses for
    // hull the water keeps.
    const hatch = (y0: number, y1: number, fall: 1 | -1, color: number): void => {
      const mark = fall === 1 ? LADDER.duct : LADDER.lid;
      // Its stripes' square ends stay inside the tube's edge.
      const within = { x: tube.x + 0.6, y: tube.y + 0.6, w: tube.w - 1.2, h: tube.h - 1.2 };
      for (const [x0, a, x1, b] of tubeHatch(within, y0, y1, mark.pitch, fall)) {
        g.moveTo(x0, a).lineTo(x1, b);
      }
      g.stroke({ width: mark.width, color, alpha: mark.alpha });
    };
    hatch(tube.y, lidY, -1, UI.threat);

    // The duct (docs/systems-echo.md §3), hatched the other way: not a band
    // and not terrain, it modifies a listening pair rather than a place. Its
    // bounds come from shared rather than from 1,200 ± 100 restated here.
    //
    // It is a fixed 6.67% of a 0–3,000 m strip: about 49 units at 1080p, and 5
    // in the least tube `ladderTube` returns. Under a few units a band and a
    // line are the same picture, so the hatch is dropped rather than drawn as
    // a smear that means something it does not.
    const ductTop = ladderY(THERMOCLINE_DUCT_TOP_M, tube);
    const ductFoot = ladderY(THERMOCLINE_DUCT_BOTTOM_M, tube);
    const layerY = ladderY(THERMOCLINE.DEPTH_M, tube);
    const ducted = ductFoot - ductTop >= RIBBON_DUCT_MIN_PX;
    if (ducted) {
      // Clear of the thermocline, whose dashes went lost in stripes of their
      // own ink; by a share of a short duct, so the hatch is not all gap.
      const clear = Math.min(LADDER.duct.clear, (ductFoot - ductTop) / 8);
      hatch(ductTop, layerY - clear, 1, CHROME.tells);
      hatch(layerY + clear, ductFoot, 1, CHROME.tells);
    }

    this.kit.tubeOver(g, tube);

    // The bands' bounds — 400 m and 1,800 m are the two §8 asks for by name —
    // and the Lid's foot, run past the tube each side.
    const { past, alpha: boundAlpha } = LADDER.bound;
    for (const y of [lidY, shelfY, deepY]) {
      g.rect(tube.x - past, y - 0.5, tube.w + past * 2, 1);
    }
    g.fill({ color: CHROME.frame, alpha: boundAlpha });

    // The thermocline is always drawn. §3 calls it "a wall rather than a
    // gradient, like the depth bands themselves", and a wall gets a line:
    // dashed and cyan, because it must not read as a fourth band's bound.
    const layer = LADDER.layer;
    const across = tube.w + layer.past * 2;
    for (let dx = 0; dx < across; dx += layer.on + layer.off) {
      const w = Math.min(layer.on, across - dx);
      g.rect(tube.x - layer.past + dx, layerY - layer.height / 2, w, layer.height);
    }
    g.fill({ color: CHROME.tells });

    // The Directorate's line, run out of the ladder to the orders panel
    // (docs/ui-ux.md §12.5, "The Directorate's legend"). At any depth: it says
    // where the bend is before a hull crosses it. After the words, since in a
    // short window it breaks round one that stands on it, and under the hulls'
    // rings.
    const lined = this.faction === Faction.Directorate;
    this.placeLadderWords(tube, selected, ducted, lined ? shelfY : null);
    if (lined) {
      const { short, alpha } = SHALLOWS_LEGEND.line;
      const words = [...LADDER_NAMES.map((name) => this.ladderNames[name]), this.orderedDepth]
        .filter((word) => word.visible)
        .map((word) => ({ x: word.x, w: word.width, middle: word.y + word.height / 2 }));
      for (const [x0, x1] of lineParts(shelfY, tube.x + tube.w, RIBBON_UNITS - short, words)) {
        this.dashAcross(g, x0, shelfY - 0.5, x1 - x0, alpha);
      }
    }

    this.drawLadderHulls(g, tube, selected);

    // The focus tick (§8, #1132): the depth a click into open water would
    // order, on the ribbon before the click is given. A chevron at the tube's
    // right in the plain text ink, because it is a camera reading — not a
    // hull's marker, and not the cyan of a rule about the water. Its point
    // stands just clear of a hull's ring.
    const focusDepth = this.conn?.focusDepth();
    if (focusDepth !== undefined) {
      const fy = ladderY(focusDepth, tube);
      const tip = tube.x + tube.w / 2 + LADDER.bead.ring + LADDER.bead.stroke / 2 + 0.5;
      g.poly([tip, fy, tip + 5, fy - 4, tip + 5, fy + 4]).fill({ color: UI.text, alpha: 0.85 });
    }

    // The click preview, while Alt is held: the depth the click under the
    // cursor would order, and what getting there costs. The cost is two things
    // — a descent is loud, *and* it may be deeper than the hull is rated for —
    // and docs/systems-combat.md §8 asks for the second warning before the
    // order, not after: "the bait should beat the inattentive, never the
    // uninformed". A warning and never a refusal, because renting depth you
    // cannot survive is the mechanic (`Match.applyMove` does not check it).
    const preview = this.previewPing && this.pointerOverWater ? this.clickPreview(selected) : null;
    if (preview !== null) {
      const targetY = ladderY(preview.depthM, tube);
      g.rect(tube.x - past, targetY - 2, tube.w + past * 2, 4).fill({
        color: preview.crushes
          ? UI.threat
          : preview.dives
            ? sigColor(DEPTH.DESCENT_SIG)
            : UI.accent,
        alpha: preview.crushes ? 1 : 0.8,
      });
    }

    const lead = selected[0]!;
    this.ribbonReadout.visible = true;
    // Which side of the layer the selection is on, from its own depth and
    // nothing else — docs/ui-ux.md §1, "the client cannot know more than the
    // player earned". The *pair* factor needs a listener's depth and so can
    // never be shown; a hull's own zone is its own state.
    //
    // Only the two non-default zones are named. Above the layer is where most
    // of the game happens, and a badge printed on every selection would be
    // chrome rather than information.
    const zone = thermoclineZone(lead.depth);
    const zoneTag =
      zone === ThermoclineZone.Duct ? ' · DUCT' : zone === ThermoclineZone.Below ? ' · UNDER' : '';
    this.ribbonReadout.text =
      preview === null
        ? `${Math.round(lead.depth).toLocaleString('en-US')} m${zoneTag}`
        : (preview.dives
            ? `DIVE ${DEPTH.DESCENT_SIG} SIG`
            : preview.breaksSilence
              ? 'DIVE · BREAKS SILENCE'
              : preview.level
                ? 'LEVEL'
                : `RISE ${preview.seconds.toFixed(0)}s`) +
          // After every first word, as the threat colour is: the warning is
          // about the depth, not the way there (§8).
          (preview.crushes ? ' · CRUSH' : '') +
          (preview.follows ? ' · FLOOR' : '') +
          (preview.stopsShort ? ' · PR EDGE' : '');
    const fill =
      preview === null
        ? this.isCrushing(lead)
          ? UI.threat
          : CHROME.text
        : preview.crushes
          ? UI.threat
          : preview.dives
            ? sigColor(DEPTH.DESCENT_SIG)
            : UI.accent;
    // The readout stands in its capsule at the ribbon's foot, 18 over the
    // console, as wide as its line, its words after the lead hull's bead: a
    // ring round a dot, as the frames draw it (docs/ui-ux.md §2, #2182). The
    // ribbon ends a gap above the capsule's top.
    const capTop = this.hudHeight() - CONSOLE_HEIGHT - READOUT_RISE;
    const midY = capTop + CAPSULE_HEIGHT / 2;
    const bead = this.isCrushing(lead) ? UI.threat : UI.friendly;
    const beadX = READOUT_X + READOUT_BEAD.x;
    g.circle(beadX, midY, READOUT_BEAD.ring)
      .fill(BEAD_WELL)
      .stroke({ width: READOUT_BEAD.stroke, color: bead });
    g.circle(beadX, midY, READOUT_BEAD.dot).fill({ color: bead });
    const textX = READOUT_X + READOUT_BEAD.textX;
    // At `textPx`, and smaller only for a long preview in a window under 577
    // units, where the capsule would reach MENU's on the same row.
    this.setFitted(
      this.ribbonReadout,
      { face: 'data', size: READOUT_BEAD.textPx, fill },
      this.menuBox().x - CAPSULE_GAP - CAPSULE_PAD - textX,
      KEY.line.floor
    );
    this.ribbonReadout.position.set(textX, midY - this.ribbonReadout.height / 2);
    this.readoutCapsule = {
      x: READOUT_X,
      y: capTop,
      w: Math.max(
        READOUT_MIN_WIDTH,
        Math.ceil(textX - READOUT_X + this.ribbonReadout.width + CAPSULE_PAD)
      ),
      h: CAPSULE_HEIGHT,
    };
  }

  /**
   * The hulls in hand on the ladder, and their orders (docs/ui-ux.md §12.5,
   * "The depth ladder"): a ring round a dot at each hull's depth, a dashed ring
   * at the depth it was ordered to, and a hairline between the two, the
   * commitment drawn as distance.
   *
   * In passes rather than hull by hull, so that a squad at nearly one depth
   * still shows a dot for each, no ring over another's dot, and a crushed
   * hull's red is never under a sound one's.
   */
  private drawLadderHulls(g: Graphics, tube: Tube, selected: readonly OwnUnit[]): void {
    const cx = tube.x + tube.w / 2;
    const { bead, order } = LADDER;
    const hulls = selected
      .map((unit) => ({ unit, y: ladderY(unit.depth, tube), crushed: this.isCrushing(unit) }))
      .sort((a, b) => Number(a.crushed) - Number(b.crushed));

    for (const { unit, y } of hulls) {
      if (unit.depthOrder === undefined) continue;
      const to = ladderY(unit.depthOrder, tube);
      const way = wayBetween(y, to);
      if (way !== null) {
        g.rect(cx - 0.5, way[0], 1, way[1] - way[0]);
        g.fill({ color: UI.friendly, alpha: LADDER.way.alpha });
      }
      for (const [from, till] of ringDashes(order.ring, order.on, order.off)) {
        g.moveTo(cx + order.ring * Math.cos(from), to + order.ring * Math.sin(from));
        g.arc(cx, to, order.ring, from, till);
      }
      g.stroke({ width: order.stroke, color: UI.friendly, alpha: order.alpha });
    }

    // The lead hull's light, under every ring: the readout is its depth.
    const lead = hulls.find(({ unit }) => unit === selected[0])!;
    for (const { width, alpha } of LADDER.glow) {
      const color = lead.crushed ? UI.threat : UI.friendly;
      g.circle(cx, lead.y, bead.ring).stroke({ width, color, alpha });
    }
    for (const { y, crushed } of hulls) {
      g.circle(cx, y, bead.ring)
        .fill({ color: BEAD_WELL.color, alpha: bead.well })
        .stroke({ width: bead.stroke, color: crushed ? UI.threat : UI.friendly });
    }
    for (const { y, crushed } of hulls) {
      g.circle(cx, y, bead.dot).fill({ color: crushed ? UI.threat : UI.friendly });
    }
  }

  /** The ladder's names, and the depth ordered beside its ring (§12.5, "The depth ladder"). */
  private placeLadderWords(
    tube: Tube,
    selected: readonly OwnUnit[],
    ducted: boolean,
    lineY: number | null
  ): void {
    const middles = nameMiddles(tube);
    const standing: number[] = [];
    this.ladderNames.lid.style.fill = UI.threat;
    for (const name of LADDER_NAMES) {
      const label = this.ladderNames[name];
      label.visible = name !== 'duct' || ducted;
      if (!label.visible) continue;
      standing.push(middles[name]);
      label.position.set(RIBBON_LABEL_X, Math.round(middles[name] - label.height / 2));
    }

    // One figure, the first hull's in hand that has an order: the readout is
    // one hull's depth too, and a figure for each would be a column of them.
    const ordered = selected.find((unit) => unit.depthOrder !== undefined)?.depthOrder;
    const figure = this.orderedDepth;
    figure.visible = ordered !== undefined;
    if (ordered === undefined) return;
    const middle = figureMiddle(ladderY(ordered, tube), standing, lineY);
    const metres = `${Math.round(ordered).toLocaleString('en-US')} m`;
    // Its arrow goes where a panel would cover the end of the line. Measured
    // with the arrow and not as drawn, so the answer cannot turn on which of
    // the two is standing; Pixi keeps the measurement.
    figure.style.fill = UI.friendly;
    const { px, arrow } = LADDER.figure;
    const end = RIBBON_LABEL_X + CanvasTextMetrics.measureText(arrow + metres, figure.style).width;
    const covered = this.underPanel(RIBBON_LABEL_X, middle - px / 2, end, middle + px / 2);
    figure.text = covered ? metres : arrow + metres;
    // Rounded as the names are, save over the Directorate's line, where half a
    // unit down would stand it nearer than the line breaks at.
    const top = middle - figure.height / 2;
    const over = lineY !== null && middle < lineY;
    figure.position.set(RIBBON_LABEL_X, over ? Math.floor(top) : Math.round(top));
  }

  /** A level line in the rim's colour, dashed 2 on and 2 off (§12.5, "Two legends"). */
  private dashAcross(g: Graphics, x: number, y: number, w: number, alpha: number): void {
    for (let dx = 0; dx < w; dx += 4) {
      g.rect(x + dx, y, Math.min(2, w - dx), 1).fill({ color: CHROME.frame, alpha });
    }
  }

  /**
   * What the Directorate's line at 400 m costs, in plain words beside the depth
   * readout (docs/ui-ux.md §12.5, "The Directorate's legend"). It stands with
   * the readout, so with a hull in hand, and at any depth: the mark beside
   * DEPTH is what says the bend is live.
   *
   * The words stand for as long as a hull is in hand, so they are what gives
   * way: to the hint's capsule, which answers a press, and to a floating panel
   * or MENU, which is glass over them.
   */
  private drawShallowsLegend(): void {
    const at = this.shallowsLegendAt();
    // Set to the answer and never cleared first: each change of a child's
    // `visible` has Pixi rebuild the layer it is on.
    for (const line of this.shallowsLegend) line.visible = at !== null;
    if (at === null) return;
    const { w, alpha } = SHALLOWS_LEGEND.key;
    this.dashAcross(this.ribbonGraphics, at.keyX, at.midY, w, alpha);
    this.shallowsLegend.forEach((line, i) => {
      const middle = at.midY + (i === 0 ? -1 : 1) * SHALLOWS_LEGEND.rise;
      line.position.set(at.wordX, Math.round(middle - line.height / 2));
    });
  }

  /**
   * Whether a floating DOM panel, or MENU's capsule, stands over any of a box in
   * HUD units (`panelRects` are canvas px).
   */
  private underPanel(x0: number, y0: number, x1: number, y1: number): boolean {
    const menu = this.menuBox();
    if (x1 > menu.x && x0 < menu.x + menu.w && y1 > menu.y && y0 < menu.y + menu.h) return true;
    const scale = this.uiScale;
    return this.panelRects.some(
      (panel) =>
        x1 > panel.x / scale &&
        x0 < (panel.x + panel.width) / scale &&
        y1 > panel.y / scale &&
        y0 < (panel.y + panel.height) / scale
    );
  }

  /** Where the legend's short dash and words stand this frame, or null where they do not. */
  private shallowsLegendAt(): { keyX: number; wordX: number; midY: number } | null {
    const readout = this.readoutCapsule;
    if (readout === null || this.faction !== Faction.Directorate) return null;
    const keyX = readout.x + readout.w + SHALLOWS_LEGEND.key.gap;
    const wordX = keyX + SHALLOWS_LEGEND.key.w + SHALLOWS_LEGEND.wordGap;
    const midY = readout.y + readout.h / 2;
    const half = SHALLOWS_LEGEND.rise + SHALLOWS_LEGEND.px / 2;
    // What must stand clear: the dash and the words, with the capsules' gap round them.
    const x0 = keyX - CAPSULE_GAP;
    const x1 = wordX + Math.max(...this.shallowsLegend.map((line) => line.width)) + CAPSULE_GAP;
    const y0 = midY - half - CAPSULE_GAP;
    const y1 = midY + half + CAPSULE_GAP;
    if (x1 > this.hudWidth()) return null;
    if (this.hintCapsule !== null && x1 > this.hintCapsule.x) return null;
    // A wrapped hint's upper rows start where the dash does.
    if (this.hintWrapped) return null;
    // By each panel's own box, never by a column: the mission log is there only
    // once a line is spoken, and at 900 px and under it reaches across them but
    // stands its foot over the readout (App.css).
    if (this.underPanel(x0, y0, x1, y1)) return null;
    return { keyX, wordX, midY };
  }

  /**
   * The sonar scope. It renders only what the player has earned: own force at
   * full clarity, contacts at tier fidelity, terrain and nodule fields as
   * chart data every commander holds (docs/art-direction.md "HUD Layout").
   */
  private drawMinimap(): void {
    this.drawHomeKey();
    const { x, y, size } = this.minimapRect();
    const terrain = this.terrain;
    const k = this.minimapScale(size);

    // Terrain is static; redraw the cached layer only when the scope resizes.
    if (terrain !== null && size !== this.minimapCachedSize) {
      this.minimapCachedSize = size;
      const tg = this.minimapTerrainG;
      tg.clear();
      tg.rect(0, 0, size, size).fill({ color: 0x000000, alpha: 0.85 });
      const cell = terrain.cellM * k;
      for (let row = 0; row < terrain.rows; row++) {
        for (let col = 0; col < terrain.cols; col++) {
          const index = row * terrain.cols + col;
          const biome = terrain.biomes[index] as Biome;
          tg.rect(col * cell, row * cell, cell + 0.5, cell + 0.5).fill({
            // Rock, on the scope as in the world: the route that closed has to
            // close here too, or the player plans on the scope and discovers
            // the collapse by pressing a fleet against it.
            color: isRock(terrain, index)
              ? UI.background
              : (BIOME_COLOR[biome] ?? BIOME_COLOR[Biome.OpenWater]),
          });
        }
      }
      for (const node of this.nodes) {
        tg.circle(node.x * k, node.y * k, 2.5).fill({
          color: RESOURCE_COLOR[node.kind],
          alpha: 0.8,
        });
      }
      // Roofed passages, by the route the conn view draws on their ridge
      // (docs/art-direction.md, "Reading the Sea Floor"): a passage is public
      // chart data, and the scope is where a player plans the route through.
      for (const passage of roofedPassages(terrain).list) {
        const [first, ...rest] = passage.route;
        if (first === undefined) continue;
        tg.moveTo(first.xM * k, first.yM * k);
        for (const point of rest) tg.lineTo(point.xM * k, point.yM * k);
        tg.stroke({ width: 1.5, color: UI.accent, alpha: FURNITURE_OUTLINE_ALPHA.tunnelRoute });
      }
      tg.rect(0, 0, size, size).stroke({ width: 1, color: CHROME.frame });
    }
    this.minimapTerrainG.position.set(x, y);

    const og = this.minimapOverlayG;
    og.clear();
    og.position.set(x, y);
    for (const label of this.scopeRingLabels) label.visible = false;
    if (terrain === null || k <= 0) return;

    // Range rings at the ping's two radii — the two distances that decide
    // every use of the loudest button in the game, drawn permanently so the
    // decision never needs a mental conversion (docs/ui-ux.md §5).
    // Cut at the scope's edge, because the anchor is rarely mid-map and a ring
    // that bulges through the frame reads as a broken instrument (#1086).
    // Each carries its number, and the far one is threat-red: inside it, every
    // enemy listener hears the ping (#1096).
    const centre = this.scopeAnchor();
    if (centre !== null) {
      const radii = [ACTIVE_SONAR.REVEAL_RADIUS_M * k, ACTIVE_SONAR.SELF_REVEAL_RADIUS_M * k];
      drawScopeRings(
        og,
        centre.x * k,
        centre.y * k,
        [
          { radius: radii[0]!, ink: { width: 1, color: UI.accent, alpha: RING_NEAR_ALPHA } },
          { radius: radii[1]!, ink: { width: 1, color: UI.threat, alpha: RING_FAR_ALPHA } },
        ],
        size
      );
      const spots = ringLabelsInFrame(
        centre.x * k,
        centre.y * k,
        this.scopeRingLabels.map((label, i) => ({
          radius: radii[i]!,
          width: label.width,
          height: label.height,
        })),
        size
      );
      this.scopeRingLabels.forEach((label, i) => {
        const spot = spots[i];
        if (spot == null) return;
        label.visible = true;
        label.position.set(x + spot.x, y + spot.y);
      });
    }

    // The sweep. Cosmetic, and deliberately out of phase with the 5 Hz
    // detection tick (4 s a revolution) so that no player ever comes to
    // believe the sweep is what finds things. It ends at the scope's edge,
    // trailing a faint wedge (`scopeSweep.ts`, #1086), and it is drawn with
    // the rings, under everything the player earned: a cyan wash passing over
    // a hull dot or a return would tint the one thing it is not allowed to.
    //
    // Under reduced motion it becomes a fixed cross-hair at the same anchor and
    // the same alpha. That is not a removal: the rotation never carried
    // information, but the point it rotates about does — it is where the range
    // rings are measured from, and losing it would lose the one thing the
    // sweep was actually saying (docs/ui-ux.md §11).
    if (centre !== null) {
      const angle = this.reducedMotion
        ? null
        : ((performance.now() % SCOPE_SWEEP_MS) / SCOPE_SWEEP_MS) * Math.PI * 2;
      drawScopeSweep(og, centre.x * k, centre.y * k, angle, size, UI.accent);
    }

    // Echo Marks (§5): "a separate dimmer layer, drawn beneath returns, in a
    // colder hue". Beneath is the whole of it, and beneath the own force as
    // well as the returns — residue is ground, own force is fact, and this
    // instrument's promise is own force at full clarity. Drawn over the layer
    // it *is* ground with, and a stain over a hull dot dulls the one thing on
    // the scope the player has fully earned. Past and present must never share
    // an ink, on this instrument as in the world.
    drawScopeEchoMarks(og, this.marks, k);

    const palette = FACTION_PALETTE[this.faction];
    for (const structure of this.structures) {
      og.rect(structure.x * k - 2, structure.y * k - 2, 4, 4).fill({ color: palette.primary });
    }
    for (const unit of this.units) {
      og.circle(unit.x * k, unit.y * k, 1.5).fill({ color: palette.accent });
    }
    // Own ordnance is own force, and drawn on the scope as such: a smaller
    // dot in the same ink, so a laid field and a running shot read at a glance.
    for (const shot of this.ordnance) {
      og.circle(shot.x * k, shot.y * k, 1).fill({ color: palette.accent, alpha: 0.75 });
    }

    // Returns carry the same tier fidelity as the world view, scaled down.
    // They used to be uniform dots, which drew a Tier-1 haze as crisply as a
    // Tier-4 track — the scope asserting precision the server never sent.
    // Drift Health, on the scope. docs/bestiary.md §6 makes killing a region a
    // strategic act available to everyone, and an act nobody can see is not
    // one — so a stripped region reads as a dead patch on the sonar picture,
    // which is exactly what it is: quieter, more legible, and worth less.
    if (this.driftHealth.length > 0) {
      const regions = Math.round(Math.sqrt(this.driftHealth.length));
      const cell = size / regions;
      for (let i = 0; i < this.driftHealth.length; i++) {
        const health = this.driftHealth[i]!;
        // The threshold is the one the simulation strains at, not a number that
        // happens to match it today — `drift.ts` reads the same constant when it
        // decides a region has stopped paying, so a tuning change moves the
        // scope and the model together.
        if (health >= DRIFT.HEALTH_STRAINED) continue;
        const rx = (i % regions) * cell;
        const ry = Math.floor(i / regions) * cell;
        og.rect(rx, ry, cell, cell).fill({
          color: 0x000000,
          alpha: 0.16 + (1 - health / DRIFT.HEALTH_STRAINED) * 0.3,
        });
      }
    }

    const scopeNow = performance.now();
    for (const { contact, firstSeenMs } of this.tracked.values()) {
      if (contact.tier === ResolutionTier.Silent) continue;
      const style = TIER_STYLE[contact.tier as Exclude<ResolutionTier, ResolutionTier.Silent>];
      if (style === undefined) continue;
      const smear = SCOPE_RETURN_RADIUS_PX[contact.tier as 1 | 2 | 3 | 4];
      // §2's fade-in, on the scope's own budget: it may start at 150 ms and
      // reach full at 400 ms, ahead of the world layer but still behind the
      // voice. The whole point is that the ear gets there first.
      const arrival = markOpacity(
        scopeNow - firstSeenMs,
        this.precedence.MINIMAP_FADE_START,
        this.precedence.MINIMAP_FADE_FULL
      );
      if (arrival <= 0) continue;
      // Soft at low tiers: a haze is drawn as a haze, and its size is the
      // uncertainty rather than the contact.
      // The tier's own ink here, and no navy's (§5); a place keeps its ring's (#2567).
      const color = contact.place === undefined ? style.color : UI.accent;
      og.circle(contact.x * k, contact.y * k, smear).fill({
        color,
        alpha: (contact.tier >= ResolutionTier.Classification ? 0.85 : 0.22) * arrival,
      });
      if (contact.tier >= ResolutionTier.Classification) {
        og.circle(contact.x * k, contact.y * k, smear).stroke({
          width: 1,
          color,
          alpha: 0.9 * arrival,
        });
      }
    }

    // Attention on the scope (docs/ui-ux.md §5): own-force facts only, drawn
    // among the returns they answer to. Nothing in this pass points at an
    // enemy — a wedge is a bearing, a pulse is your own hull.
    this.drawScopeAttention(og, k, size, scopeNow);

    // Camera viewport, so the scope doubles as a navigator — and, since the
    // camera was freed, as the compass (docs/free-camera.md §5, docs/ui-ux.md
    // §5). A trapezoid, not a rectangle: the conn camera is tilted, and its
    // honest footprint on the ground is one. It needed no change to survive a
    // free yaw, because it is unprojected from the screen corners rather than
    // derived from a heading. Cut to the map as a polygon, never clamped
    // corner by corner: a camera looking past the edge put two corners on one
    // side of the frame and drew a slash (#1558).
    const footprint = this.conn?.groundQuad() ?? [];
    const box = this.conn?.flying
      ? { outline: footprint.flatMap((p) => [p.x, p.y]), far: null }
      : terrain === null
        ? null
        : scopeBox(footprint, {
            x: 0,
            y: 0,
            widthM: terrain.cols * terrain.cellM,
            heightM: terrain.rows * terrain.cellM,
          });
    if (box !== null && box.outline.length > 0) {
      og.poly(box.outline.map((m) => m * k)).stroke({ width: 1, color: UI.text, alpha: 0.6 });
    }
    if (box !== null && box.far !== null) {
      // The far edge, heavier. A rotating box in a north-up frame already
      // says *where* the camera is looking; this is what makes it say which
      // way round, which is the job the yaw lock used to do by making the
      // answer permanent.
      const [x0, y0, x1, y1] = box.far;
      og.moveTo(x0 * k, y0 * k)
        .lineTo(x1 * k, y1 * k)
        .stroke({ width: 2, color: UI.text, alpha: 0.85 });
    }
    // Where the eye is and which way it faces, while no footprint can say it: in
    // flight, and from an orbit that looks up past the ground.
    const noFootprint = box !== null && box.outline.length === 0;
    if (this.conn !== null && (this.conn.flying || noFootprint)) {
      const eye = this.conn.eyePosition;
      const bearingDeg = this.conn.flying
        ? this.conn.flightReading().bearingDeg
        : -this.conn.frame.yawDeg;
      // An orbit's eye may stand past the map's edge, and its mark stays on the scope.
      const x = this.conn.flying ? eye.x * k : Math.min(size, Math.max(0, eye.x * k));
      const y = this.conn.flying ? eye.y * k : Math.min(size, Math.max(0, eye.y * k));
      og.circle(x, y, 3).stroke({ width: 1, color: UI.text });
      if (bearingDeg !== null) {
        const bearing = (bearingDeg * Math.PI) / 180;
        og.moveTo(x, y)
          .lineTo(x + Math.sin(bearing) * 12, y - Math.cos(bearing) * 12)
          .stroke({ width: 2, color: UI.text });
      } else {
        og.moveTo(x - 5, y)
          .lineTo(x + 5, y)
          .moveTo(x, y - 5)
          .lineTo(x, y + 5)
          .stroke({ width: 1, color: UI.text });
      }
    }
  }

  /**
   * Home's key (docs/ui-ux.md §5, #2477): a needle that points where north is in
   * the view, so it shows what a press puts right. It is the `Home` key's own
   * verb for a hand on the mouse, and orders nothing. Drawn each frame, since it
   * turns with the camera. None on the plate VI card, whose square block leaves
   * no corner for it.
   */
  private drawHomeKey(): void {
    const g = this.homeKeyG.clear();
    if (this.scopeDisc() === null || this.conn === null) {
      this.scopeButtons = [];
      return;
    }
    const { face, control } = homeKeyBox(this.consoleBlocks());
    this.scopeButtons = [
      {
        ...control,
        label: 'HOME',
        hover: HOME_KEY_HINT,
        enabled: true,
        active: false,
        action: () => this.pressHome(),
      },
    ];
    const cx = face.x + face.w / 2;
    const cy = face.y + face.h / 2;
    // Clockwise from up the screen: with the eye turned east of its focus the
    // view looks west, and north is to the right.
    const north = this.conn.headingRad;
    const [ux, uy] = [Math.sin(north), -Math.cos(north)];
    const { long, wide } = HOME_NEEDLE;
    const half = (tip: number): number[] => [
      cx + ux * tip,
      cy + uy * tip,
      cx - uy * wide,
      cy + ux * wide,
      cx + uy * wide,
      cy - ux * wide,
    ];
    g.poly(half(long)).fill({ color: CHROME.text });
    g.poly(half(-long)).stroke({ width: 1, color: CHROME.textDim });
  }

  // --- The study's vertical command instruments (#1753) ----------------------

  /**
   * The command plane (verticalCommand.ts): the lead selected hull's depth,
   * else a raised focus's depth, else none. Study only; a shipped map draws no
   * section.
   */
  private commandPlaneM(): number | null {
    if (!this.studySlice) return null;
    return commandPlaneM(this.selectedUnits()[0]?.depth, this.conn?.raisedFocusDepthM() ?? null);
  }

  /**
   * Edge marks (§9): an earned contact outside the view marks the frame's
   * edge, except a hull or structure track gone to ghost, which shows nothing
   * in the world view (#1993). The mark stands inset inside the world view
   * between the top strip and the console, short of MENU in its corner, and
   * right of the depth ribbon while a selection draws it (§8). A Tier 3+
   * contact says ABOVE or BELOW with its metres to the plane, or its own
   * depth with no plane; a Tier 2 contact marks its bearing only, and is
   * placed by its blurred plan position on the ground, since it earned no
   * depth; a Tier 1 contact marks nothing. Only a contact in front of the eye
   * is marked: a projection from behind lands mirrored, and nothing behind
   * the eye is mirrored.
   */
  private drawEdgeMarks(): void {
    const g = this.edgeMarkG;
    g.clear();
    let shown = 0;
    if (this.studySlice && this.conn !== null) {
      const left = this.selectedUnits().length > 0 ? RIBBON_UNITS : 0;
      const rect = {
        x: left,
        y: TOP_BAR_HEIGHT,
        w: this.hudWidth() - left,
        h: this.hudHeight() - TOP_BAR_HEIGHT - CONSOLE_HEIGHT,
      };
      const menu = this.menuBox();
      const plane = this.commandPlaneM();
      const now = performance.now();
      const decayMs = PERSISTENCE.GHOST_MARKER_DECAY_S * 1000;
      for (const { contact, lastSeenMs } of this.tracked.values()) {
        if (contact.tier === ResolutionTier.Silent || now - lastSeenMs > decayMs) continue;
        // A ghosted hull or structure track shows nothing in the world view,
        // its edge included (#1993), as `drawContacts` draws it nothing.
        if (ghostedHullTrack(contact, now - lastSeenMs)) continue;
        const say = edgeMarkText(contact.tier, contact.depth, plane);
        if (!say.mark) continue;
        const earnedDepth =
          contact.tier >= ResolutionTier.Classification ? (contact.depth ?? null) : null;
        const p = this.projectContact(contact, earnedDepth);
        if (p === null || !p.visible) continue;
        const mark = edgeMark(rect, EDGE_MARK_INSET_PX, p.x, p.y, menu);
        if (mark === null) continue;
        const style = TIER_STYLE[contact.tier as Exclude<ResolutionTier, ResolutionTier.Silent>];
        if (style === undefined) continue;
        const color = this.contactColor(contact, style.color);
        // A chevron pointing out of the frame, its two arms 40° off the ray.
        const out = mark.angle;
        for (const arm of [out + Math.PI - 0.7, out + Math.PI + 0.7]) {
          g.moveTo(mark.x, mark.y).lineTo(
            mark.x + Math.cos(arm) * EDGE_MARK_PX,
            mark.y + Math.sin(arm) * EDGE_MARK_PX
          );
        }
        g.stroke({ width: 2, color, alpha: 0.9 });
        if (say.text === '') continue;
        const text = this.edgeText(shown++);
        text.visible = true;
        text.text = say.text;
        text.style.fill = color;
        // Inward of the chevron, anchored on the side away from the edge.
        const cos = Math.cos(out);
        const sin = Math.sin(out);
        text.anchor.set(0.5 + 0.5 * cos, 0.5 + 0.5 * sin);
        text.position.set(mark.x - cos * (EDGE_MARK_PX + 4), mark.y - sin * (EDGE_MARK_PX + 4));
        // Beside MENU, the words of a mark that points steeply down would reach over it.
        if (text.y + text.height * (1 - text.anchor.y) > menu.y) {
          text.x = Math.min(text.x, menu.x - 4 - text.width * (1 - text.anchor.x));
        }
      }
    }
    for (let i = shown; i < this.edgeTexts.length; i++) this.edgeTexts[i]!.visible = false;
  }

  private edgeText(index: number): Text {
    let text = this.edgeTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: 11, letterSpacing: 1, fill: UI.text },
      });
      this.edgeTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  /** The section scope's screen rect, square inside its block; null off the study. */
  private sectionRect(): { x: number; y: number; size: number } | null {
    const blocks = this.consoleBlocks();
    const slot = blocks.section;
    if (slot === undefined) return null;
    const inner = Math.max(6, this.kit.inset);
    const head = this.kit.headH;
    const size = Math.min(slot.w - inner * 2, blocks.h - head - inner * 2);
    return {
      x: slot.x + (slot.w - size) / 2,
      y: blocks.y + head + (blocks.h - head - size) / 2,
      size,
    };
  }

  /**
   * A press on the section scope picks a depth for a pinned MOVE 3D preview
   * (§9): the alternate depth picker, as the north-up scope is the alternate
   * plan picker. Returns true when the point was inside the section, which
   * swallows the press as the scope's does. An armed preview that is not yet
   * pinned is told to pin first rather than silently ignored, on the press
   * alone: a scrub's every move would otherwise sound the refusal cue again.
   */
  private pressSection(clientX: number, clientY: number, press: boolean): boolean {
    const rect = this.sectionRect();
    if (rect === null) return false;
    const bounds = this.app.canvas.getBoundingClientRect();
    const px = (clientX - bounds.left) / this.uiScale;
    const py = (clientY - bounds.top) / this.uiScale;
    const { x, y, size } = rect;
    if (px < x || px > x + size || py < y || py > y + size) return false;
    if (this.destination !== null) {
      if (!this.destination.pinned) {
        if (press) this.refuse('PIN POSITION FIRST');
        return true;
      }
      this.setDestinationDepth(sectionDepthAt(size, py - y));
    }
    return true;
  }

  /**
   * The section scope (§9): a vertical slice along the camera's horizontal
   * heading through the command focus, as wide as the plan scope's range and
   * the whole column deep, forward to the right. Its ground and scale are
   * cached on the focus, heading and size, as the plan scope caches its
   * terrain: the public floor and roof profile, the band hairlines at 400 m
   * and 1,800 m, the Lid and the thermocline in the ribbon's inks (§8), and
   * along the top edge the range the world's rings cannot carry near level:
   * a tick every 500 m from the focus, and the ping's two radii in the rings'
   * inks. Over it, each frame: the command plane, own hulls and structures,
   * Tier 3+ contacts at their depths, a Tier 2 contact as a tick down its
   * public water interval marked DEPTH UNKNOWN, and a MOVE 3D destination.
   * In flight at a vertical gaze it holds the last heading and says so.
   * Every own hull and contact on the map is placed by its distance along
   * the heading; the ground is the slice through the focus alone.
   */
  private drawSection(): void {
    const g = this.sectionG;
    g.clear();
    const rect = this.sectionRect();
    const terrain = this.terrain;
    const conn = this.conn;
    if (rect === null || terrain === null || conn === null) {
      this.sectionTerrainG.clear();
      this.sectionProfileKey = '';
      for (const text of this.sectionTexts) text.visible = false;
      return;
    }
    const { x, y, size } = rect;
    const held = conn.flying && conn.flightReading().bearingDeg === null;
    if (!held) this.sectionHeadingRad = conn.headingRad;
    const heading = this.sectionHeadingRad;
    const frame: SectionFrame = {
      focusX: conn.frame.xM,
      focusY: conn.frame.yM,
      headingRad: heading,
      spanM: size / this.minimapScale(size),
      size,
    };

    const key = `${Math.round(frame.focusX)}|${Math.round(frame.focusY)}|${heading.toFixed(3)}|${size}|${this.worldRev}`;
    if (key !== this.sectionProfileKey) {
      this.sectionProfileKey = key;
      this.drawSectionGround(this.sectionTerrainG, terrain, frame);
    }
    this.sectionTerrainG.position.set(x, y);
    g.position.set(x, y);

    // The command plane across the slice, and the focus at its centre.
    const plane = this.commandPlaneM();
    if (plane !== null) {
      g.rect(0, sectionY(size, plane), size, 1).fill({ color: UI.text, alpha: 0.6 });
    }
    g.moveTo(size / 2, 0)
      .lineTo(size / 2, 5)
      .stroke({ width: 1, color: UI.text, alpha: 0.6 });

    const palette = FACTION_PALETTE[this.faction];
    for (const structure of this.structures) {
      const sx = sectionX(frame, sectionAlongM(frame, structure.x, structure.y));
      if (sx === null) continue;
      g.rect(sx - 2, sectionY(size, structure.depth) - 2, 4, 4).fill({ color: palette.primary });
    }
    for (const unit of this.units) {
      const d = this.drawnPosition(unit);
      const sx = sectionX(frame, sectionAlongM(frame, d.x, d.y));
      if (sx === null) continue;
      g.circle(sx, sectionY(size, d.depth), 1.5).fill({ color: palette.accent });
    }

    let unknown = false;
    const now = performance.now();
    const decayMs = PERSISTENCE.GHOST_MARKER_DECAY_S * 1000;
    for (const { contact, lastSeenMs } of this.tracked.values()) {
      if (contact.tier < ResolutionTier.Bearing || now - lastSeenMs > decayMs) continue;
      const style = TIER_STYLE[contact.tier as Exclude<ResolutionTier, ResolutionTier.Silent>];
      if (style === undefined) continue;
      const sx = sectionX(frame, sectionAlongM(frame, contact.x, contact.y));
      if (sx === null) continue;
      const color = this.contactColor(contact, style.color);
      if (contact.tier < ResolutionTier.Classification || contact.depth === undefined) {
        // No depth is earned below Tier 3, so none is drawn: the tick spans
        // the public water under the blurred position, and the label says so.
        const water = waterIntervalAt(terrain, contact.x, contact.y);
        if (water === null) continue;
        g.moveTo(sx, sectionY(size, water.ceilingM))
          .lineTo(sx, sectionY(size, water.floorM))
          .stroke({ width: 1, color, alpha: SECTION_TICK_ALPHA });
        unknown = true;
        continue;
      }
      const smear = SCOPE_RETURN_RADIUS_PX[contact.tier as 1 | 2 | 3 | 4];
      g.circle(sx, sectionY(size, contact.depth), smear)
        .fill({ color, alpha: 0.85 })
        .stroke({ width: 1, color, alpha: 0.9 });
    }

    // A pinned or placed MOVE 3D destination, where the section would send it.
    const destination = this.destination;
    if (destination !== null && destination.point !== null && Number.isFinite(destination.depthM)) {
      const sx = sectionX(frame, sectionAlongM(frame, destination.point.x, destination.point.y));
      if (sx !== null) {
        const sy = sectionY(size, destination.depthM);
        g.moveTo(sx - 4, sy)
          .lineTo(sx + 4, sy)
          .moveTo(sx, sy - 4)
          .lineTo(sx, sy + 4)
          .stroke({ width: 1, color: UI.text, alpha: 0.9 });
      }
    }

    const compass = ((((-heading * 180) / Math.PI) % 360) + 360) % 360;
    const readout = this.sectionText(0);
    readout.visible = true;
    readout.text = `${String(Math.round(compass) % 360).padStart(3, '0')}° →${held ? ' HELD' : ''}`;
    readout.position.set(x + 4, y + 2);
    const legend = this.sectionText(1);
    legend.visible = unknown;
    legend.text = 'DEPTH UNKNOWN';
    legend.position.set(x + size - legend.width - 4, y + size - legend.height - 2);
    // The ping's two radii named on the scale, where they fit inside the glass.
    const scale = this.sectionScaleLabels(frame);
    for (let i = 0; i < 4; i++) {
      const text = this.sectionText(2 + i);
      const spot = scale[i];
      text.visible = spot !== undefined;
      if (spot === undefined) continue;
      text.text = spot.text;
      text.position.set(x + spot.x - text.width / 2, y + 6);
    }
  }

  /**
   * The section's ground and scale (`drawSection`): a column of rock per
   * scope pixel from the authored floor down and the roof up, the floor's
   * line traced over it, the column's rules, and the range scale along the
   * top edge. Read off the terrain payload's cells rather than the drawn
   * relief: the section is a chart, and its ground is the authored floor the
   * survey ink traces (§9, "Crater walls").
   */
  private drawSectionGround(g: Graphics, terrain: TerrainPayload, frame: SectionFrame): void {
    const size = frame.size;
    g.clear();
    g.rect(0, 0, size, size).fill({ color: 0x000000, alpha: 0.85 });
    const profile = sectionProfile(terrain, frame);
    let open = false;
    for (let i = 0; i < profile.length; i++) {
      const column = profile[i];
      if (column === null || column === undefined) {
        open = false;
        continue;
      }
      if (column.rock) {
        g.rect(i, 0, 1, size).fill({ color: UI.glass, alpha: 0.9 });
        open = false;
        continue;
      }
      const floor = sectionY(size, column.floorM);
      g.rect(i, floor, 1, size - floor).fill({ color: UI.glass, alpha: 0.9 });
      if (column.ceilingM > 0) {
        g.rect(i, 0, 1, sectionY(size, column.ceilingM)).fill({ color: UI.glass, alpha: 0.9 });
      }
      if (open) g.lineTo(i + 1, floor);
      else g.moveTo(i, floor);
      open = true;
    }
    g.stroke({ width: 1, color: UI.textDim, alpha: 0.8 });

    // The column's rules, in the ribbon's inks (§8): band edges, the Lid and
    // the thermocline, which is a different rule and so a different ink.
    for (const band of [DepthBand.MidWater, DepthBand.Abyssal]) {
      const by = sectionY(size, DEPTH_BANDS[band].min);
      g.rect(0, by, size, 1).fill({ color: CHROME.frame, alpha: 0.7 });
    }
    g.rect(0, sectionY(size, LID.DEPTH_M), size, 1).fill({ color: UI.threat, alpha: 0.5 });
    g.rect(0, sectionY(size, THERMOCLINE.DEPTH_M), size, 1).fill({
      color: CHROME.tells,
      alpha: 0.85,
    });

    // Range along the heading, on the top edge: a tick every 500 m from the
    // focus, and the ping's two radii in the rings' inks, so the section
    // carries the range the world's rings lose within 10° of level.
    const pxPerM = size / frame.spanM;
    for (let m = SECTION_TICK_M; m * pxPerM < size / 2; m += SECTION_TICK_M) {
      for (const sign of [-1, 1]) {
        const tx = size / 2 + sign * m * pxPerM;
        g.rect(tx, 0, 1, 3).fill({ color: UI.textDim, alpha: 0.8 });
      }
    }
    for (const [radiusM, color, alpha] of [
      [ACTIVE_SONAR.REVEAL_RADIUS_M, UI.accent, RING_NEAR_ALPHA],
      [ACTIVE_SONAR.SELF_REVEAL_RADIUS_M, UI.threat, RING_FAR_ALPHA],
    ] as const) {
      for (const sign of [-1, 1]) {
        const tx = size / 2 + sign * radiusM * pxPerM;
        if (tx < 0 || tx > size) continue;
        g.rect(tx, 0, 1, 6).fill({ color, alpha: Math.min(1, alpha * 2) });
      }
    }
    g.rect(0, 0, size, size).stroke({ width: 1, color: CHROME.frame });
  }

  /** Where the two ring numbers stand on the section's scale, when inside it. */
  private sectionScaleLabels(frame: SectionFrame): Array<{ x: number; text: string }> {
    const pxPerM = frame.size / frame.spanM;
    const out: Array<{ x: number; text: string }> = [];
    for (const radiusM of [ACTIVE_SONAR.REVEAL_RADIUS_M, ACTIVE_SONAR.SELF_REVEAL_RADIUS_M]) {
      for (const sign of [-1, 1]) {
        const tx = frame.size / 2 + sign * radiusM * pxPerM;
        if (tx < 10 || tx > frame.size - 10) continue;
        out.push({ x: tx, text: `${radiusM}` });
      }
    }
    return out;
  }

  private sectionText(index: number): Text {
    let text = this.sectionTexts[index];
    if (text === undefined) {
      text = new Text({
        text: '',
        style: { fontFamily: DRESS.fontData, fontSize: 9, letterSpacing: 1, fill: CHROME.textDim },
      });
      this.sectionTexts.push(text);
      this.hud.addChild(text);
    }
    return text;
  }

  /**
   * Attention on the scope — docs/ui-ux.md §5 (#206, #209, #2233). Four cues,
   * every one an own-force fact: the exposure wedge on the rim (a bearing,
   * never a position), the under-fire pulse on the hull that was hit, the
   * cross where a hull or a building went down, and the idle marker on a
   * harvester with nothing to do.
   */
  private drawScopeAttention(og: Graphics, k: number, size: number, now: number): void {
    // The exposure wedge: §11's screen-edge flash given its scope-space twin
    // — same bearing, same two-second decay, and under reduced motion the
    // same held equivalent. On the rim and never at a position, because the
    // server sent a bearing and nothing else.
    const half = size / 2;
    for (const flash of this.exposureFlashes) {
      const t = (now - flash.atMs) / EXPOSURE_FLASH_MS;
      if (t >= 1) continue; // spliced out by the screen-edge pass
      const alpha = this.reducedMotion ? 0.5 : Math.pow(1 - t, 2) * 0.7;
      const dx = Math.cos(flash.bearing);
      const dy = Math.sin(flash.bearing);
      const reach = 1 / Math.max(Math.abs(dx) / half, Math.abs(dy) / half);
      const inX = half + dx * (reach - 9);
      const inY = half + dy * (reach - 9);
      // Pulled a base-width inside the rim so the wedge's own corners cannot
      // spill past the scope's frame on a diagonal bearing — a mark that
      // painted outside the instrument would read as a glitch, not a warning.
      const px = -dy;
      const py = dx;
      const rim = Math.max(0, reach - 6);
      const bx = half + dx * rim;
      const by = half + dy * rim;
      og.poly([bx + px * 6, by + py * 6, bx - px * 6, by - py * 6, inX, inY]).fill({
        color: UI.threat,
        alpha,
      });
    }

    // The under-fire pulse: the break-silence ring's scope cousin, in threat
    // ink, on the hull or structure the blow landed on. The timestamp lives
    // longer than the pulse — the engagement window reads it after this
    // stops drawing.
    for (const hit of this.underFire.values()) {
      const t = (now - hit.atMs) / UNDER_FIRE_PULSE_MS;
      if (t >= 1) continue;
      // The place is the one recorded when the blow landed, not a fresh
      // lookup: a hull the blow destroyed has left the roster, and where it
      // was standing is exactly what the player wants pointed at.
      if (this.reducedMotion) {
        og.circle(hit.x * k, hit.y * k, 5).stroke({
          width: 1.5,
          color: UI.threat,
          alpha: 0.85,
        });
      } else {
        og.circle(hit.x * k, hit.y * k, 2 + t * 6).stroke({
          width: 1.5,
          color: UI.threat,
          alpha: (1 - t) * 0.9,
        });
      }
    }

    // Where something of the player's was lost: a diagonal cross, which no other mark on
    // the scope is, so it is read with no colour at all. It holds and then goes, and
    // does not move, so reduced motion has nothing to take from it.
    for (const loss of this.losses) {
      const t = (now - loss.atMs) / LOSS_MARK_MS;
      if (t >= 1) continue;
      const [x, y, arm] = [loss.x * k, loss.y * k, 5];
      og.moveTo(x - arm, y - arm)
        .lineTo(x + arm, y + arm)
        .moveTo(x + arm, y - arm)
        .lineTo(x - arm, y + arm)
        .stroke({ width: 2, color: UI.threat, alpha: 0.95 * Math.min(1, (1 - t) * 4) });
    }

    // The idle marker: a dim slow breath on a harvester with nothing to do —
    // state, not news, so it holds while the stall does. Cyan rather than
    // threat ink: a chore, and the interface's own colour says so (§5).
    for (const unit of this.units) {
      if (unit.idle === undefined) continue;
      const alpha = this.reducedMotion ? 0.45 : 0.35 + 0.15 * Math.sin(now / 480);
      og.circle(unit.x * k, unit.y * k, 3.5).stroke({ width: 1, color: UI.accent, alpha });
    }
  }

  /** Selected-entity readout, wide screens only; a narrow one keeps the hint line. */
  private drawInfoPanel(): void {
    const g = this.infoGraphics;
    g.clear();
    const wide = this.hudWidth() >= 900;
    const structure = this.structures.find((s) => this.selected.has(s.id));
    const unit = this.units.find((u) => this.selected.has(u.id));
    const any = structure ?? unit;
    if (!wide || any === undefined) {
      this.hideSelectionCard();
      return;
    }

    const blocks = this.consoleBlocks();
    const slot = blocks.selection;
    // Dropped at narrow widths (see `consoleBlocks`), and the card goes with
    // it rather than floating somewhere else: a card with nowhere to live is
    // the collision this console exists to fix, arriving by another route.
    if (slot === undefined) {
      this.hideSelectionCard();
      return;
    }
    this.drawSelectionCard(g, slot, blocks.y, structure, unit);
  }

  private hideSelectionCard(): void {
    for (const text of this.cardTexts) text.visible = false;
  }

  /**
   * The selection card as the glass frames draw it — docs/ui-ux.md §12.5,
   * "The selection card" (#2182). Under the block's title: `GROUP n` at its
   * right, an icon, the name and the chips, the hull bar, six cells and the
   * state line. HULL and its bar sum the selection, as the frames sum two
   * Corvettes into `742 / 840`, and SIG is its loudest; the rest is the
   * lead's, the first selected, which the depth readout reads too.
   */
  private drawSelectionCard(
    g: Graphics,
    slot: { x: number; w: number },
    top: number,
    structure: OwnStructure | undefined,
    unit: OwnUnit | undefined
  ): void {
    const lead: OwnUnit | OwnStructure = structure ?? unit!;
    const left = slot.x + this.kit.titleAt.x;
    const right = slot.x + slot.w - this.kit.titleAt.x;
    const p = top + this.kit.titleAt.y;
    /** Stands `text` at `x` with its middle at `mid`, the frames' line middle. */
    const at = (text: Text, x: number, mid: number): void => {
      text.visible = true;
      text.position.set(Math.round(x), Math.round(p + mid - text.height / 2));
    };
    const ink = (text: Text, fill: number): void => {
      if (text.style.fill !== fill) text.style.fill = fill;
    };
    /** A size is a re-render, so it is set only when it changes. */
    const sized = (text: Text, size: number): void => {
      if (text.style.fontSize !== size) text.style.fontSize = size;
    };

    // The sums, over every own hull and structure in the selection.
    let hp = 0;
    let maxHp = 0;
    let kept = 0;
    let count = 0;
    let oneClass = true;
    let loudest: OwnUnit | OwnStructure = lead;
    for (const each of this.units) {
      if (!this.selected.has(each.id)) continue;
      count++;
      hp += each.hp;
      maxHp += each.maxHp;
      kept += each.unhealableDamage;
      if (each.sig > loudest.sig) loudest = each;
      if (structure !== undefined || each.kind !== unit!.kind) oneClass = false;
    }
    for (const each of this.structures) {
      if (!this.selected.has(each.id)) continue;
      count++;
      hp += each.hp;
      maxHp += each.maxHp;
      if (each.sig > loudest.sig) loudest = each;
      if (structure === undefined || each.kind !== structure.kind) oneClass = false;
    }

    // The title row: the group the selection is, at the title's right.
    const group = this.groupOfSelection();
    if (group === null) this.cardGroup.visible = false;
    else {
      this.cardGroup.text = `GROUP ${group}`;
      // Floored, so that rounding never stands it past the margin.
      at(this.cardGroup, Math.floor(right - this.cardGroup.width), CARD.group);
    }

    // The name row: the icon, then the chips from the right, then the name in
    // the room between.
    drawStripIcon(
      g,
      structure !== undefined ? 'structure' : 'hull',
      left,
      p + CARD.icon.top,
      CARD.icon.size,
      CHROME.textDim
    );
    let chipsLeft = right;
    const chipY = p + CARD.chip.top;
    const chipH = CARD.chip.h;
    const chip = (text: Text, words: string, fill: number): { x: number; w: number } => {
      text.text = words;
      ink(text, fill);
      const w = Math.ceil(text.width) + CARD.chip.padX * 2;
      const x = chipsLeft - w;
      at(text, x + CARD.chip.padX, CARD.chip.top + chipH / 2);
      chipsLeft = x - CARD.chip.gap;
      return { x, w };
    };
    /** The frames' capsule: a dark well, a hairline rim and a glint along its top. */
    const well = (box: { x: number; w: number }, rim: number, rimAlpha: number): void => {
      const r = chipH / 2;
      g.roundRect(box.x, chipY, box.w, chipH, r).fill(TAG_WELL);
      g.roundRect(box.x + 0.5, chipY + 0.5, box.w - 1, chipH - 1, r).stroke({
        width: 1,
        color: rim,
        alpha: rimAlpha,
      });
      g.rect(box.x + r, chipY + 1, Math.max(0, box.w - 2 * r), 1).fill({
        color: 0xffffff,
        alpha: 0.14,
      });
    };
    const hull = structure === undefined ? unit : undefined;
    if (hull !== undefined) {
      // A rented rating reads as rented, a refit in the base (§8).
      const crushing = this.isCrushing(hull);
      const rented = hull.pressureBonus > 0;
      const box = chip(
        this.cardPr,
        rented ? `PR${hull.pressureRating}+${hull.pressureBonus}` : `PR${hull.pressureRating}`,
        crushing ? CHROME.text : rented ? CHROME.tells : CHROME.chip
      );
      if (crushing) {
        // Under-rated inverts and breathes, or under reduced motion keeps the
        // inversion and a still rule beneath it (§8, §11), as the plate's did.
        const r = chipH / 2;
        if (this.reducedMotion) {
          g.roundRect(box.x, chipY, box.w, chipH, r).fill({ color: UI.threat, alpha: 0.92 });
          g.rect(box.x + r, chipY + chipH + 2, box.w - 2 * r, 1).fill({
            color: UI.threat,
            alpha: 0.92,
          });
        } else {
          const pulse = 0.62 + 0.3 * (0.5 + 0.5 * Math.sin(performance.now() / 260));
          g.roundRect(box.x, chipY, box.w, chipH, r).fill({ color: UI.threat, alpha: pulse });
        }
      } else {
        well(box, rented ? CHROME.tells : CHROME.frame, rented ? 0.6 : 0.2);
      }
      // The torpedoes aboard, a number about this hull (#815), before it.
      if (hull.torpedoes !== undefined) {
        well(
          chip(this.cardTorp, `TORP ${hull.torpedoes.toFixed(0)}`, CHROME.chip),
          CHROME.frame,
          0.2
        );
      } else this.cardTorp.visible = false;
    } else {
      this.cardPr.visible = false;
      this.cardTorp.visible = false;
    }
    const parts = cardTitleParts(
      structure !== undefined ? structureStatsFor(structure.kind).name : statsFor(unit!.kind).name,
      structure === undefined ? unit!.callsign : undefined,
      count,
      oneClass
    );
    const name = parts.name + parts.cls + parts.count;
    const nameX = left + CARD.name.x;
    const room = chipsLeft - nameX;
    const fit = this.cardNameFit;
    if (fit.name !== name || fit.room !== room || fit.epoch !== this.faceEpoch) {
      // Measured once per name and room, since a size is a re-render. The
      // words first, at 14 px against the narrowest navy's room, so every
      // navy reads the same name: whole where it fits, or else the class is
      // cut short, then a mission's name, and never the count, which is what
      // makes HULL's sum read as several hulls' (§9, §12.5).
      const text = this.cardName;
      const floor = text.style.clone();
      floor.fontSize = CARD.name.least;
      const cutRoom = room - 2 * (NAME_CUT_INSET - this.kit.titleAt.x);
      const fits = (words: string): boolean =>
        CanvasTextMetrics.measureText(words, floor).width <= cutRoom;
      const trim = (words: string): string => words.slice(0, -1).replace(/[\s\u00b7]+$/, '');
      let shown = name;
      if (!fits(shown)) {
        let cls = parts.cls;
        while (cls.length > 1 && !fits(`${parts.name}${cls}\u2026${parts.count}`)) cls = trim(cls);
        shown = `${parts.name}${cls}\u2026${parts.count}`;
        if (!fits(shown) && parts.name !== '') {
          // A mission's name too long even so: the class goes, then the name
          // is cut, and the count is still kept.
          let named = parts.name.replace(/ \u00b7 $/, '');
          while (named.length > 1 && !fits(`${named}\u2026${parts.count}`)) named = trim(named);
          shown = `${named}\u2026${parts.count}`;
        }
      }
      // Then the size, against this navy's own room, down to 14 px.
      text.text = shown;
      sized(text, CARD.name.size);
      const w = text.width;
      const size =
        w <= room
          ? CARD.name.size
          : Math.max(CARD.name.least, Math.floor((CARD.name.size * room) / w));
      sized(text, size);
      fit.name = name;
      fit.room = room;
      fit.epoch = this.faceEpoch;
      fit.text = text.text;
      fit.size = size;
    }
    at(this.cardName, nameX, CARD.name.mid);

    // The hull bar: friendly to the share left in a dark well, the share the
    // deep keeps hatched at its far end, its texture and not its hue the
    // tell (§8), so in the label ink as the frames draw it.
    const barY = p + CARD.bar.top;
    const barW = right - left;
    const barH = CARD.bar.h;
    g.roundRect(left, barY, barW, barH, barH / 2).fill({ color: 0x000000, alpha: 0.45 });
    const share = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
    const filled = barW * share;
    if (filled > 0) {
      g.roundRect(left, barY, filled, barH, Math.min(barH, filled) / 2).fill({
        color: UI.friendly,
      });
      if (filled > 6) {
        g.roundRect(left + 2, barY + 1.2, filled - 4, 2, 1).fill({ color: 0xffffff, alpha: 0.4 });
      }
    }
    if (kept > 0 && maxHp > 0) {
      const gone = barW * Math.min(1, kept / maxHp);
      this.hatch(g, left + barW - gone, barY, gone, barH, CHROME.textDim);
    }

    // The six cells, each value set smaller to fit its cell where it must,
    // down to 12 px (§12.5), then placed.
    const [hullV, sigV, depthV, speedV, orderedV, queueV] = this.cardValues as [
      Text,
      Text,
      Text,
      Text,
      Text,
      Text,
    ];
    const advance = this.cardAdvance();
    const fitTo = (chars: number, room: number, ...texts: Text[]): void => {
      const size =
        chars * advance <= room
          ? CARD.value.size
          : Math.max(CARD.value.least, Math.floor((CARD.value.size * room) / (chars * advance)));
      for (const text of texts) sized(text, size);
    };
    // Past 9,999 a sum reads in thousands to one place, so that it fits its
    // column at the floor in every navy's face.
    const thousands = maxHp > 9999;
    const hullNumber = (n: number): string =>
      thousands ? `${(n / 1000).toFixed(1)}k` : Math.round(n).toLocaleString('en-US');
    hullV.text = `${hullNumber(hp)} / ${hullNumber(maxHp)}`;
    fitTo(hullV.text.length, CARD.cols[1] - CARD.cols[0] - CARD.gap, hullV);
    sigV.text = loudest.sig.toFixed(0);
    sized(sigV, CARD.value.size);
    const silentKeeps =
      hull?.silentRunning === true && hull.engineOff !== true
        ? silentSpeedMultiplierFor(this.faction)
        : undefined;
    speedV.text =
      silentKeeps !== undefined
        ? `\u2212${Math.round((1 - silentKeeps) * 100)}%`
        : hull?.engineOff === true
          ? 'drive off'
          : '\u2014';
    sized(speedV, CARD.value.size);
    orderedV.text =
      hull?.depthOrder !== undefined
        ? `${Math.round(hull.depthOrder).toLocaleString('en-US')} m`
        : '\u2014';
    sized(orderedV, CARD.value.size);
    // The last column runs to the card's margin.
    const lastRoom = right - (left + CARD.cols[2]);
    depthV.text = `${Math.round(lead.depth).toLocaleString('en-US')} m`;
    const zone = thermoclineZone(lead.depth);
    const shallows = hull !== undefined && inDirectorateShallows(this.faction, hull.depth);
    const tag =
      zone === ThermoclineZone.Duct
        ? '\u00b7 DUCT'
        : zone === ThermoclineZone.Below
          ? '\u00b7 UNDER'
          : '';
    this.cardDepthTag.text = tag;
    // The mark's room, then the tag's, after the depth (`after`).
    fitTo(
      depthV.text.length + (tag === '' ? 0 : (shallows ? 2.4 : 1) + tag.length),
      lastRoom,
      depthV,
      this.cardDepthTag
    );
    queueV.text = this.queueWords(structure, hull);
    fitTo(queueV.text.length, lastRoom, queueV);
    for (let i = 0; i < 6; i++) {
      const row = CARD.rows[i < 3 ? 0 : 1];
      const x = left + CARD.cols[i % 3]!;
      at(this.cardLabels[i]!, x, row.label);
      at(this.cardValues[i]!, x, row.value);
    }

    // The marks where §12.5's table puts them, each half a character clear of
    // its value, and what follows the value after the mark's room. A data
    // face is monospace, so a value's own advance is any of its characters'.
    const fires =
      'buildProgress' in loudest
        ? (structureStatsFor(loudest.kind).attackDamage ?? 0) > 0
        : statsFor(loudest.kind).attackDamage > 0;
    if (fires && damageMultiplierFor(this.faction, loudest.sig) > 1) {
      this.drawDoctrineMark(g, sigV);
    }
    const after = (value: Text, marked: boolean): number =>
      value.x + value.width + (value.width / Math.max(1, value.text.length)) * (marked ? 2.4 : 1);
    if (shallows) this.drawDoctrineMark(g, depthV);
    if (tag !== '') at(this.cardDepthTag, after(depthV, shallows), CARD.rows[0].value);
    else this.cardDepthTag.visible = false;
    if (silentKeeps !== undefined) {
      const commune = silentKeeps !== SILENT_RUNNING.SPEED_MULTIPLIER;
      if (commune) this.drawDoctrineMark(g, speedV);
      at(this.cardSpeedWord, after(speedV, commune), CARD.rows[1].value);
    } else this.cardSpeedWord.visible = false;

    this.wordState(structure, hull);
    at(this.cardStateWords, left, CARD.state);
    at(this.cardStateGloss, left + this.cardStateWords.width, CARD.state);
    if (this.cardStateGloss.text === '') this.cardStateGloss.visible = false;
  }

  /** The data face's advance at a value's size, measured once per face. */
  private cardAdvance(): number {
    const kept = this.cardAdvanceFor;
    if (kept.face !== DRESS.fontData || kept.epoch !== this.faceEpoch) {
      const style = new TextStyle({ fontFamily: DRESS.fontData, fontSize: CARD.value.size });
      kept.w = CanvasTextMetrics.measureText('0000000000', style).width / 10;
      kept.face = DRESS.fontData;
      kept.epoch = this.faceEpoch;
    }
    return kept.w;
  }

  /** The lowest control group the selection is the whole of (§9), or null. */
  private groupOfSelection(): number | null {
    let found: number | null = null;
    for (const group of this.controlGroups.keys()) {
      const members = this.livingGroup(group);
      if (members.length === 0 || members.length !== this.selected.size) continue;
      if (found !== null && group > found) continue;
      let whole = true;
      for (const id of members) if (!this.selected.has(id)) whole = false;
      if (whole) found = group;
    }
    return found;
  }

  /**
   * The QUEUE cell (§12.5): the plan the chart draws for a hull, each leg by
   * its kind, or a structure's production queue by short name. Two legs and
   * a count of the rest while they fit `CARD.queueChars`, or else one leg and
   * the count: a budget in characters rather than this face's room, so every
   * navy reads the same words.
   */
  private queueWords(structure: OwnStructure | undefined, hull: OwnUnit | undefined): string {
    const legs: string[] = [];
    if (structure !== undefined) {
      for (const kind of structure.queue) legs.push(UNIT_SHORT[kind]);
    } else if (hull !== undefined) {
      for (const order of this.planOf(hull)) legs.push(LEG_WORD[order.kind]);
    }
    if (legs.length === 0) return '\u2014';
    let shown = '';
    for (let k = Math.min(2, legs.length); k >= 1; k--) {
      shown = legs.slice(0, k).join(' \u2192 ') + (k < legs.length ? ` +${legs.length - k}` : '');
      if (shown.length <= CARD.queueChars) break;
    }
    return shown;
  }

  /**
   * The plan the chart draws for a hull (`drawOrderPlans`), which QUEUE reads
   * too: the server's, with an attack-move under way at its head, then the
   * orders given and not yet echoed. An unqueued one stands in for the
   * server's plan until the server has it.
   */
  private planOf(unit: OwnUnit): ReadonlyArray<QueuedOrderView | PendingOrder> {
    const pending = this.pendingOrders.get(unit.id) ?? [];
    if (pending.length > 0 && !pending[0]!.queued) return pending;
    const standing: QueuedOrderView[] =
      unit.engaging === undefined
        ? (unit.queuedOrders ?? [])
        : [{ kind: 'attackMove', ...unit.engaging }, ...(unit.queuedOrders ?? [])];
    return pending.length === 0 ? standing : [...standing, ...pending];
  }

  /**
   * The state line (§12.5): the first state that is true, its words in the
   * tells ink or threat, then what they mean in the label ink. The client's
   * card printed the same ladder on one line in the data face.
   */
  private wordState(structure: OwnStructure | undefined, hull: OwnUnit | undefined): void {
    let words: string;
    let gloss = '';
    let threat = false;
    let warns = false;
    const metres = (m: number): string => `${Math.round(m).toLocaleString('en-US')} m`;
    if (structure !== undefined) {
      if (structure.buildProgress < 1) {
        words = 'CONSTRUCTING';
        gloss = `${(structure.buildProgress * 100).toFixed(0)}% built`;
      } else if (structure.queue.length > 0) {
        words = 'PRODUCING';
        gloss = `${structure.queue.length} queued`;
      } else words = 'ONLINE';
    } else {
      const unit = hull!;
      const hold = this.movementHold(unit.id);
      const row = this.liftRows.find((entry) => entry.lift?.callsign === unit.callsign);
      const watch = this.watches.find((entry) => entry.callsign === unit.callsign);
      const noTone = toneCard(unit, this.missionMarks, metres);
      const load = foremostLoad(unit, this.missionLoads);
      const loading = load === undefined ? null : loadCard(load, this.lastTick);
      // Its throttle and its load, where there is a field to work or a hold to fill.
      const mines = unit.throttle !== undefined && this.worksField();
      if (unit.depthOrder !== undefined) {
        // Ascent is the leg players underestimate, so both get a clock (§8).
        const descending = unit.depthOrder > unit.depth;
        const seconds =
          Math.abs(unit.depthOrder - unit.depth) /
          ((descending ? DEPTH.DESCENT_RATE_MPS : DEPTH.ASCENT_RATE_MPS) *
            refitSpeedFactor(this.refits));
        words = descending ? 'DIVING' : 'RISING';
        gloss = `to ${metres(unit.depthOrder)} \u00b7 ${seconds.toFixed(0)} s${descending ? ' \u00b7 loud' : ''}`;
        threat = descending;
      } else if (this.isCrushing(unit)) {
        // At work the mission sent it there to do, the two clocks are the whole decision, and
        // *rise* is the one thing it must not (#2600). Undone, what stops it is what matters.
        const lastsS = Math.floor(
          unit.hp / crushAttritionPerSecond(this.effectivePr(unit), unit.depth)
        );
        if (unit.sounding !== undefined) {
          words = toneWord(unit.sounding.doing);
          gloss = `${toneLeft(unit.sounding)} s to go \u00b7 hull for ${lastsS} s`;
        } else if (noTone !== null) {
          words = noTone[0];
          gloss = `${noTone[1]} \u00b7 hull for ${lastsS} s`;
        } else {
          words = 'CRUSHING';
          gloss = 'rise or lose the hull';
        }
        threat = true;
      } else if ((unit.sourS ?? 0) >= LID.GRACE_S) {
        words = 'SOUR';
        gloss = `bleeding \u00b7 dive below ${metres(LID.DEPTH_M)}`;
        threat = true;
      } else if ((unit.sourS ?? 0) > 0 && inLid(unit.depth)) {
        // A grace running out warns, in amber, as §8 has it.
        words = 'SOUR';
        gloss = `${Math.max(0, LID.GRACE_S - (unit.sourS ?? 0)).toFixed(0)} s of grace`;
        warns = true;
      } else if (unit.sounding !== undefined) {
        words = toneWord(unit.sounding.doing);
        gloss = `${toneLeft(unit.sounding)} s to go \u00b7 turning away breaks it`;
      } else if (noTone !== null) {
        [words, gloss] = noTone;
        warns = true;
      } else if (watch) {
        words = watchLine(watch).toUpperCase();
        gloss = `${watch.souls} crew`;
      } else if (this.atBaffle && unit.kind === UnitKind.Harvester) {
        words = 'PLANT';
        gloss = hold === null ? 'escort in range' : 'held outside cover';
      } else if (hold !== null) {
        // The mission's own words (§10.5): what leads a dash names the hold.
        const cut = hold.indexOf(' \u2014 ');
        words = (cut < 0 ? hold : hold.slice(0, cut)).toUpperCase();
        gloss = cut < 0 ? '' : hold.slice(cut + 3);
      } else if (unit.landingGrantS !== undefined) {
        words = 'LANDED';
        gloss = `+1 PR for ${Math.ceil(unit.landingGrantS)} s`;
      } else if (unit.hold !== undefined) {
        const aboard = this.cargo.filter((c) => c.aboard === unit.id);
        words = `HOLD ${unit.hold.used}/${unit.hold.berths}`;
        gloss = aboard.length === 0 ? 'empty' : aboard.map((c) => UNIT_SHORT[c.kind]).join(' ');
      } else if (dredgeStruck(unit)) {
        words = DREDGE_STRUCK_TEXT.toUpperCase();
      } else if (row?.lift) {
        [words, gloss] = this.atUnderworks
          ? castingCard(row.lift, this.castingFate)
          : liftCard(row.lift);
      } else if (loading !== null) {
        [words, gloss, warns] = loading;
      } else if (unit.followFloor === true && !mines) {
        words = 'FOLLOWING FLOOR';
      } else if (mines) {
        const held =
          unit.cargoKind === ResourceKind.ResonanceCrystal && (unit.cargo ?? 0) > 0
            ? ' crystal'
            : '';
        words = `THROTTLE ${THROTTLE_LABEL[unit.throttle!].toUpperCase()}`;
        gloss =
          this.atSorrowgate && this.missionEars?.unitIds.includes(unit.id)
            ? 'escort in range'
            : `cargo ${unit.cargo?.toFixed(0) ?? 0}${held}`;
      } else {
        // What the player's own noise does to their hearing, as the strip's
        // mix word says it (§3): the same mix, so the two cannot disagree.
        words = unit.silentRunning ? 'SILENT RUNNING' : 'SYSTEMS LIVE';
        const gain = selfMixFor(this.peakSig, this.fleetSilent).worldGain;
        gloss =
          gain > 1
            ? 'open \u00b7 the world got louder'
            : gain < 1
              ? 'masking \u00b7 your noise covers theirs'
              : '';
      }
    }
    this.cardStateWords.text = words;
    const fill = threat ? UI.threat : warns ? UI.sigMid : CHROME.tells;
    if (this.cardStateWords.style.fill !== fill) this.cardStateWords.style.fill = fill;
    this.cardStateGloss.text = gloss === '' ? '' : ` \u2014 ${gloss}`;
  }

  /**
   * A doctrine mark (docs/ui-ux.md §12.5): the player's own navy's glyph, in
   * its console accent, just right of the value `line` prints. Beside the
   * value and never over it, because the value keeps its own ink — the
   * accent is identity and the value is information — and only beside a
   * value the console already shows. What follows the value stands after the
   * mark's room, 2.4 characters (`drawSelectionCard`).
   *
   * Every line that wears one is set in the data face, which is monospace, so
   * a character's advance is its share of the line's width rather than a
   * second measurement.
   */
  private drawDoctrineMark(g: Graphics, line: Text): void {
    const charW = line.width / Math.max(1, line.text.length);
    // Measured from the line's left edge, wherever its anchor puts it.
    const left = line.x - line.anchor.x * line.width;
    const end = left + line.width;
    // Sized to the line's own type rather than to the world view's
    // GLYPH_MIN_PX: that floor keeps a glyph legible under a pulled-back
    // camera, and a card's type does not zoom. At the floor the mark filled
    // the three spaces before `TORP` edge to edge; at seven-tenths of a
    // character it stands half a character off the value and over a whole
    // character short of the next word.
    const size = charW * 0.7;
    drawFactionGlyph(
      g,
      this.faction,
      end + charW * 0.5 + size,
      line.y + (0.5 - line.anchor.y) * line.height,
      size,
      FACTION_PALETTE[this.faction].consoleAccent,
      1,
      1.5
    );
  }

  /**
   * The hint line, over the console.
   *
   * Trimmed to the room it has, a whole clause at a time. The line is built
   * from `  \u00b7  `-separated clauses in falling order of usefulness, and at
   * 200% UI scale on a 1440 px window the full one is wider than the strip it
   * sits in — a hint running off the screen edge reads as a broken HUD rather
   * than as a long hint, and the clause that would be cut is always the least
   * load-bearing one. A refusal carries no separators, so it is never what
   * gets shortened: one longer than its row wraps (`wrapHint`, #2219).
   *
   * While it carries a refusal or an armed key's prompt it stands in a
   * capsule of its own, centred over the console and lit faintly in asks
   * (docs/ui-ux.md §2, #2182): the player just pressed something, or is
   * asked for the next click. The rest of the time it stands bare on its
   * row, since it stands all match and a capsule there would too.
   */
  private drawHintLine(): void {
    const label = this.selectionLabel;
    const width = this.hudWidth();
    const consoleTop = this.hudHeight() - CONSOLE_HEIGHT;
    const { text, passing } = this.hintEntry();
    label.text = text;
    this.hintCapsule = null;
    this.hintWrapped = false;
    // Every line in the capsule is in the asks ink, as the frames draw it, a
    // refusal's too (docs/ui-ux.md §2, the owner, 21 December 2026); a bare
    // line keeps the label's.
    const ink = (fill: number): void => {
      if (label.style.fill !== fill) label.style.fill = fill;
    };
    const trim = (room: number): void => {
      while (label.width > room) {
        const cut = label.text.lastIndexOf('  \u00b7  ');
        if (cut < 0) break;
        label.text = label.text.slice(0, cut);
      }
    };
    // The hint yields to a panel standing on its row: the free-water study's
    // legend takes the row's right end (App.css `.decorative-life`), and at a
    // raised UI scale a hint run under it reads as covered rather than as
    // long. Only the panels handed over for this row (`setHintRowPanels`): the
    // floating panels over the water stand clear of the row (docs/ui-ux.md §2;
    // the mission log's foot is never under `CAPSULE_ROW_UNITS`, #1762), so they
    // are not read here. The rects arrive in canvas px, so the HUD's are those
    // over the scale. `end` is where a line ends with no panel in its way.
    const rowEnd = (rowTop: number, from: number, end: number): number => {
      for (const panel of this.hintRowPanels) {
        const left = panel.x / this.uiScale;
        const top = panel.y / this.uiScale;
        const bottom = top + panel.height / this.uiScale;
        if (bottom > rowTop && top < consoleTop && left > from) end = Math.min(end, left - 12);
      }
      return end;
    };

    if (passing && DRESS.glass !== null) {
      // Centred, and never wider than keeps it clear of MENU on the right and
      // the readout's capsule on the left, which a preview at 20 px makes the
      // wider of the two. Where the line will not fit there, a refusal having
      // no clause to drop, the hint stands bare, as below: a word on the bent
      // band, or past the capsule, is what rule 3 forbids (§12.5).
      const mid = width / 2;
      const y = consoleTop - CAPSULE_RISE;
      const readout = this.readoutCapsule;
      const left = Math.max(
        HINT_CAPSULE_EDGE,
        readout === null ? 0 : readout.x + readout.w + CAPSULE_GAP
      );
      const half = Math.min(mid - left, rowEnd(y, mid, width - HINT_CAPSULE_EDGE) - mid);
      const room = 2 * half - 2 * CAPSULE_PAD;
      if (room > 0) {
        trim(room);
        if (label.width <= room) {
          const w = Math.ceil(label.width) + 2 * CAPSULE_PAD;
          this.hintCapsule = { x: mid - w / 2, y, w, h: CAPSULE_HEIGHT };
          ink(CHROME.asks);
          label.position.set(mid - label.width / 2, y + (CAPSULE_HEIGHT - label.height) / 2);
          return;
        }
        label.text = text;
      }
    }
    ink(CHROME.textDim);

    // Bare on its row, clear of the scope and of the readout's capsule, which
    // reaches down past the row's top.
    let hintX: number;
    if (DRESS.glass === null) {
      const scope = this.minimapRect();
      hintX = scope.x + scope.size + 12;
    } else {
      const scope = this.consoleBlocks().scope;
      hintX = scope.x + scope.w + 12;
      if (this.readoutCapsule !== null) {
        hintX = Math.max(hintX, this.readoutCapsule.x + this.readoutCapsule.w + 12);
      }
    }
    const rowTop = consoleTop - HINT_LINE_HEIGHT;
    const room = rowEnd(rowTop, hintX, width - 12) - hintX;
    trim(room);
    let y = rowTop;
    // Only what a press or an armed key put there: it is brief, where a line
    // that stands all match would hold the water above its row all match.
    if (passing && label.width > room) {
      const rows = this.wrapHint(label.text, hintX, rowTop, room);
      if (rows !== null) {
        label.text = rows.text;
        y = rows.y;
        this.hintWrapped = true;
      }
    }
    label.position.set(hintX, y);
  }

  /**
   * A bare hint longer than its row, broken at its words onto the rows above
   * it, or null where they cannot hold it (docs/ui-ux.md §2, #2219).
   *
   * The last row is the hint's own, so the block grows upward, and stops under
   * the orders panel's cap (`HINT_ROWS_MAX`). MENU stands on the hint's own row,
   * so an upper one ends short of it, and of a floating panel by its measured
   * box, as the legend's words do.
   */
  private wrapHint(
    text: string,
    x: number,
    rowTop: number,
    lastRoom: number
  ): { text: string; y: number } | null {
    const { style } = this.selectionLabel;
    const pitch = CanvasTextMetrics.measureText(text, style).lineHeight;
    const menu = this.menuBox();
    const roomAt = (top: number): number => {
      const beside = top + pitch > menu.y && top < menu.y + menu.h;
      let end = beside ? menu.x - 12 : this.hudWidth() - 12;
      for (const panel of [...this.panelRects, ...this.hintRowPanels]) {
        const y0 = panel.y / this.uiScale;
        const y1 = y0 + panel.height / this.uiScale;
        const right = (panel.x + panel.width) / this.uiScale;
        if (y1 > top && y0 < top + pitch && right > x) {
          end = Math.min(end, panel.x / this.uiScale - 12);
        }
      }
      return end - x;
    };
    const words = text.split(' ');
    for (let count = 2; count <= HINT_ROWS_MAX; count++) {
      const top = rowTop - (count - 1) * pitch;
      const rows: string[] = [];
      let next = 0;
      for (let row = 0; row < count; row++) {
        const room = row === count - 1 ? lastRoom : roomAt(top + row * pitch);
        let line = '';
        while (next < words.length) {
          const longer = line === '' ? words[next]! : `${line} ${words[next]!}`;
          if (CanvasTextMetrics.measureText(longer, style).width > room) break;
          line = longer;
          next++;
        }
        rows.push(line);
      }
      if (next === words.length && !rows.includes('')) return { text: rows.join('\n'), y: top };
    }
    return null;
  }

  /**
   * SILENT's line while it is on: the mix's word, as the selection card's state
   * line has it, since silence is what buys the hearing (docs/ui-ux.md §3, §12.5).
   */
  private silentWord(): string {
    const gain = selfMixFor(this.peakSig, this.fleetSilent).worldGain;
    return gain > 1 ? 'ON \u2014 open' : gain < 1 ? 'ON \u2014 masking' : 'ON';
  }

  /** The hint line's words, and whether it carries a refusal or a prompt. */
  private hintEntry(): { text: string; passing: boolean } {
    if (this.refusal !== null && performance.now() - this.refusal.atMs < REFUSAL_MS) {
      return { text: this.refusal.reason, passing: true };
    }
    // A prompt is the line an armed key puts on the hint: a structure being
    // placed, or an attack-move waiting on its click. Each is armed in asks.
    const text = this.hintLine();
    return {
      text,
      passing: text === this.placementPrompt() || text === this.attackMovePrompt(),
    };
  }

  /**
   * The attack-move prompt while ENGAGE or `W` has armed one, or null.
   *
   * The instruction leads and the count trails: the hint is trimmed from its
   * end a clause at a time, and in the capsule's narrower room the clause it
   * keeps has to be the one that says what the next click does (§2, #2182).
   */
  private attackMovePrompt(): string | null {
    if (!this.pendingAttackMove) return null;
    // Its click is a move at the depth under the pointer, so it can be a dive as well (#2573).
    const crew = this.selectedUnits();
    const silent = this.silentAndFree(crew);
    const dive = this.pointerOverWater && !this.menuOpen && this.pointerDives(silent);
    return [
      'ATTACK-MOVE armed: click the water',
      // It passes such a hull by, and nothing else on the screen would say so.
      ...{
        side: ['your guns hold on this hull: RMB opens fire on it'],
        animal: ['your guns hold on this animal: RMB opens fire on it'],
        none: [],
      }[this.clickOpensFire(crew) ?? 'none'],
      // And a dive ends the silence. Any other click leaves it, and a silent hull holds its fire.
      ...(dive
        ? ['a dive here: breaks silent running']
        : silent.some(carriesDecoy)
          ? ['silent hulls hold their fire']
          : []),
      'SHIFT queues',
      'ESC cancels',
      `${this.selected.size} selected`,
    ].join('  \u00b7  ');
  }

  /** The placement prompt while a structure is armed, or null. */
  private placementPrompt(): string | null {
    if (this.pendingBuild === null) return null;
    const stats = structureStatsFor(this.pendingBuild);
    const price = priceWords(priceOf(stats));
    // Why not here, while the pointer is on a place the press would be refused at (§7): the player
    // learns it before the click rather than from one. It leads, because the line is trimmed from
    // its end, and a mission's reason is a sentence.
    const why = this.placeUnderPointer(this.pendingBuild);
    return why === null
      ? `placing ${stats.name} (${price})  \u00b7  LMB place  \u00b7  ESC cancel`
      : `${siteReason(why)}  \u00b7  placing ${stats.name}  \u00b7  ESC cancel`;
  }

  /**
   * What would refuse the armed structure under the pointer, or null off the water and over the
   * console, where a press places nothing. Held by pointer, view and snapshot, since the hint is
   * worded every frame and a pick walks the ground.
   */
  private placeUnderPointer(kind: StructureKind): SiteRefusal | null {
    const { x, y } = this.pointerClient;
    const view = this.conn?.viewRevision ?? 0;
    const over = this.pointerOverWater && !this.menuOpen && !this.overConsole(x, y);
    const key = [kind, over, x, y, view, this.snapshotSeq].join('|');
    if (this.placeAim.key !== key) {
      const water = over ? this.screenToWorld(x, y) : null;
      this.placeAim = {
        key,
        refusal: water === null ? null : this.siteRefusalAt(kind, water.x, water.y),
      };
    }
    return this.placeAim.refusal;
  }

  /**
   * What a press on MENU does, for the hint line. Its key stands second, where
   * a command's stands last: it is the other way in, and a narrow window trims
   * the line from its end (docs/ui-ux.md §12.5).
   */
  private menuHint(): string {
    return [
      'MENU',
      ...(this.escapeOpensMenu() ? ['ESC key'] : []),
      'settings and controls',
      'the way out of the match',
    ].join('  \u00b7  ');
  }

  /**
   * How to stop a turn of the view and how to undo one (docs/ui-ux.md §9,
   * #2477). A drag let go while moving coasts (docs/free-camera.md §4, rule 2),
   * and nothing else on screen says that holding still first prevents it. Where
   * none coasts, under reduced motion and in flight, it says that instead.
   */
  private orbitHint(): string {
    const stop =
      this.conn?.releaseCoasts === true
        ? 'Pause before releasing to stop'
        : 'Stops when you let go';
    return `${stop}  \u00b7  Home restores north and floor`;
  }

  private hintLine(): string {
    // A key that did nothing answers for itself first, ahead of every other
    // hint: the player just pressed something and is owed the reason
    // (docs/ui-ux.md §7). The mission's own words, shown verbatim, or the
    // account a price fell short in.
    if (this.refusal !== null && performance.now() - this.refusal.atMs < REFUSAL_MS) {
      return this.refusal.reason;
    }
    // A turn of the view under the hand comes next, ahead of what the pointer
    // passes over on its way, and behind an order still waiting on its click.
    if (this.orbiting) {
      return this.placementPrompt() ?? this.attackMovePrompt() ?? this.orbitHint();
    }
    // Then what the pointer is resting on. A code and a price are all a cell
    // has room for, and a newcomer met `BAF 600+120c` with nothing saying what
    // it builds or what the `c` is (#1589). Hover rather than a key, because
    // the card is the mouse's route (§2) and the hand on it is the one asking.
    if (this.pointerOverWater && !this.menuOpen) {
      const hovered = this.barButtonAt(this.pointerClient.x, this.pointerClient.y);
      if (hovered?.menu === true) return this.menuHint();
      // Not over an armed key: the press that arms ENGAGE leaves the pointer on
      // it, and its prompt is the line that says what the next click does.
      if (hovered?.hover !== undefined && hovered.armed !== true) {
        // The key it is bound to, last, so a narrow window drops it first.
        const key = this.capOf(hovered.bound) === null ? null : this.keyHint(hovered.bound!);
        return key === null ? hovered.hover : `${hovered.hover}  \u00b7  ${key} key`;
      }
    }
    const prompt = this.placementPrompt();
    if (prompt !== null) return prompt;
    // A flick is over before its hint can be read, so the line stays while the
    // view it let go still turns.
    if (this.conn?.orbitCoasting === true) return this.attackMovePrompt() ?? this.orbitHint();
    // The build keys are not advertised where they will not work. A hint bar
    // naming a binding the mission refuses is the same silent lie as a dead
    // button (§7) — worse, because a hint reads as instruction.
    const canBuild = this.economyShown();
    if (this.selected.size === 0) {
      return canBuild
        ? `LMB drag select  ·  MMB pan  ·  RMB drag orbit  ·  L+R drag depth  ·  ${this.buildKeyHint()} build  ·  1-9 groups  ·  wheel zoom`
        : 'LMB drag select  ·  MMB pan  ·  RMB drag orbit  ·  L+R drag depth  ·  1-9 groups  ·  wheel zoom';
    }
    const structure = this.structures.find((s) => this.selected.has(s.id));
    if (structure !== undefined) {
      const queue = structure.queue.length > 0 ? `  ·  queue ${structure.queue.length}` : '';
      const name = structureStatsFor(structure.kind).name;
      if (!canBuild) return `${name}${queue}`;
      // Not "UNITS tab to produce" any more: selecting a yard *is* what opens
      // its page (§9), so by the time this line is read the roster is already
      // on the card. Naming a tab the strip no longer carries would send a
      // commander looking for it. And nothing of it over a structure that
      // makes nothing, or where the mission lets no yard (#2657).
      const makes = this.baseShown() && (PRODUCIBLE[structure.kind]?.length ?? 0) > 0;
      const produce = makes ? '  ·  produce on the card' : '';
      return `${name}${queue}${produce}  ·  ${this.buildKeyHint()} build`;
    }
    // A selection the mission is holding whole says so where it would
    // otherwise say how to move it. §10.5 wants continuous state rather than
    // the four seconds the refusal above lasts: the tender was saying `held —
    // not released yet` on its inspector line while the bar underneath told
    // the player to send it to a node (#708).
    //
    // The hold replaces the *movement* bindings and nothing else. Dropping the
    // whole line instead was the same §7 fault inverted — it hid `V throttle`,
    // `SPACE silent`, `P ping`, `X stop` and `H hold`, none of which the hold
    // refuses, and the first of those in the one mission whose entire subject
    // is a SIG budget. A hull that cannot go anywhere can still be made quiet,
    // can still be told to stand, and can still empty its hold: `setThrottle`,
    // `setSilentRunning`, `orderStop`, `orderHold` and `orderDisembark` ask
    // `holdsMovement` nothing, and a bar that hides a working key is as much a
    // silent lie as one that advertises a dead one.
    const crew = this.selectedUnits();
    const line = this.crewHint(crew);
    const loud = this.clickEndsSilence(crew);
    // At Item Nine's sitting a dive is a shove, and two seconds of one is the choice made
    // (docs/mission-item-nine.md §4, #2585). It costs a silent hull both.
    if (this.pingUnseals && (loud || this.clickDives(crew))) {
      const also = loud ? 'breaks silent running and ' : '';
      return `RMB here is a loud dive: it ${also}counts toward the 2 s  \u00b7  ${line}`;
    }
    if (loud) return `${DIVE_CLICK_WARN}  \u00b7  ${line}`;
    // An armed ENGAGE says it in its own prompt.
    const fires = this.pendingAttackMove ? null : this.clickOpensFire(crew);
    if (fires === null) return line;
    return `${fires === 'animal' ? FIRE_ANIMAL_WARN : FIRE_CLICK_WARN}  \u00b7  ${line}`;
  }

  /**
   * Whether the right click under the pointer is the one that opens fire on a party its mission
   * spares (docs/systems-combat.md §4, #2596). No gun volunteers on such a hull, so an attack-move
   * comes to rest beside it and does nothing, and this one click ends that for all of them. Read
   * in the press's own order: a harvest and a boarding come before a contact.
   *
   * Or the one that opens fire on an animal its mission leaves alone, which is a side by itself
   * (docs/mission-nineteen.md §4, #2668). Null for any other click.
   */
  private clickOpensFire(crew: readonly OwnUnit[]): 'side' | 'animal' | null {
    // Most matches have no such party, and the line is read every frame.
    if (![...this.tracked.values()].some(({ contact }) => contact.gunsHold === true)) return null;
    if (!this.pointerOverWater || this.menuOpen || this.missionLock('weapons') !== null)
      return null;
    const { ids } = movableIn(
      this.missionHolds,
      crew.map((unit) => unit.id)
    );
    // A hull with a gun to fire is a hull with a suite (`carriesDecoy`).
    if (!crew.some((unit) => ids.includes(unit.id) && carriesDecoy(unit))) return null;
    const { x, y } = this.pointerClient;
    const at = this.targetAt(crew, x, y);
    if (at?.gunsHold !== true) return null;
    const mines = crew.some((unit) => unit.throttle !== undefined);
    if (this.carrierAt(x, y) !== undefined || (mines && this.nearestNodeAt(x, y) !== null)) {
      return null;
    }
    return at.fauna === undefined ? 'side' : 'animal';
  }

  /**
   * Whether a harvest throttle has a field to work. Sorrowgate has none and keeps the key by its
   * own document (docs/mission-sorrowgate.md §8).
   */
  private worksField(): boolean {
    return this.nodes.length > 0 || this.atSorrowgate;
  }

  /**
   * What this hull's ping does to the choice Item Nine is about, while that is open: from the
   * rail it makes it, and from off it the chamber's open arrays may hear it or may not
   * (docs/mission-item-nine.md §3). Null where a ping is a ping.
   */
  private pingOnItem(unit: OwnUnit | undefined): 'reads' | 'may read' | null {
    if (!this.pingUnseals || unit === undefined) return null;
    const rail = this.missionMarks.find(({ id }) => id === 'the-rail');
    return rail !== undefined && Math.hypot(unit.x - rail.x, unit.y - rail.y) <= rail.radiusM
      ? 'reads'
      : 'may read';
  }

  /** Whether the click under the pointer is a move that takes any of these hulls down. */
  private clickDives(crew: readonly OwnUnit[]): boolean {
    if (!this.pointerOverWater || this.menuOpen || this.pendingAttackMove) return false;
    const { ids } = movableIn(
      this.missionHolds,
      crew.map((unit) => unit.id)
    );
    return this.pointerDives(crew.filter((unit) => ids.includes(unit.id)));
  }

  /**
   * Whether the right click under the pointer is a dive that ends a selected hull's silence.
   *
   * docs/ui-ux.md §7: an action that would end it says so before the press. The keys carry the
   * warning on themselves, and the dive a player gives most has no key (#2573). Each hull is
   * read against its own depth, as the server reads it: a move into open water breaks the
   * silence of any hull it sends deeper (`setDepthTarget`), and one along the floor that of a
   * hull it dives (`divesAlongTheFloor`). A new click is newer than the silence a hull is in,
   * so one already on its way down is read as any other.
   *
   * What the click is at all is the press's own reading, in its order (`handleContextOrder`).
   * A harvest leaves the silence alone, an attack keeps the depth the hull is on, and a boarding
   * dives to a carrier that lies deeper (`systems/carrying.ts`).
   */
  private clickEndsSilence(crew: readonly OwnUnit[]): boolean {
    if (!this.pointerOverWater || this.menuOpen || this.pendingAttackMove) return false;
    const silent = this.silentAndFree(crew);
    if (silent.length === 0) return false;
    const { x, y } = this.pointerClient;
    if (crew.some((unit) => unit.throttle !== undefined) && this.nearestNodeAt(x, y) !== null) {
      return this.pointerDives(silent.filter((unit) => unit.throttle === undefined));
    }
    const carrier = this.carrierAt(x, y);
    if (carrier !== undefined) {
      const boards = (unit: OwnUnit): boolean => unit.id !== carrier.id && unit.hold === undefined;
      const boarding = crew.filter(boards).map((unit) => unit.id);
      if (movableIn(this.missionHolds, boarding).ids.length > 0) {
        const quayM = carrier.depth - HOLD.BOARD_DEPTH_M;
        return silent.some((unit) => boards(unit) && unit.depth < quayM);
      }
    }
    if (!this.pointerDives(silent)) return false;
    return this.missionLock('weapons') !== null || this.targetAt(crew, x, y) === null;
  }

  /** The hulls in hand that run silent, and that no mission is holding where they are. */
  private silentAndFree(crew: readonly OwnUnit[]): OwnUnit[] {
    const silent = crew.filter((unit) => unit.silentRunning);
    const { ids } = movableIn(
      this.missionHolds,
      silent.map((unit) => unit.id)
    );
    return silent.filter((unit) => ids.includes(unit.id));
  }

  /**
   * Whether a move to the water under the pointer dives any of these hulls. Inside a ring that
   * waits for one, the click sends it to the ring's own middle, or nowhere while it holds its
   * tone (docs/ui-ux.md §10.5).
   */
  private pointerDives(sent: readonly OwnUnit[]): boolean {
    const click = this.clickPreview(sent);
    if (click === null) return false;
    return sent.some((unit) => {
      if (!click.follows) return click.depthM > unit.depth;
      const ring = toneRingAt(unit, this.missionMarks, click);
      if (ring !== undefined && unit.sounding !== undefined) return false;
      const { x, y } = ring ?? click;
      if (this.goesDownTo(unit, ring) && this.terrain !== null) {
        return this.floorStation(this.terrain, x, y) > unit.depth + DEPTH.ARRIVAL_EPSILON_M;
      }
      return this.divesAlongTheFloor(unit, x, y);
    });
  }

  /** Whether a hull is working a load of the mission's, which a silence or a drive cut stops. */
  private atWork(unit: OwnUnit): boolean {
    return (
      foremostLoad(unit, this.missionLoads)?.phase === 'working' ||
      this.liftRows.some(
        ({ lift }) => lift?.callsign === unit.callsign && lift?.phase === 'cutting'
      )
    );
  }

  /** The hint line for hulls in hand: what each of the orders they take is on. */
  private crewHint(crew: readonly OwnUnit[]): string {
    const heldAll = this.heldSelection(crew);
    if (this.watches.length && crew.length) {
      return shiftHint(crew, this.watches, this.keyHint('throttle'), this.keyHint('silentRunning'));
    }
    if (this.atBaffle && this.missionEars !== null && crew.length > 0) {
      return (
        this.attackMovePrompt() ??
        convoyHint(crew, this.units, this.missionHolds, this.missionEars, {
          engage: this.keyHint('attackMove'),
          standing: this.standingHints(),
        })
      );
    }
    const work =
      heldAll !== null
        ? null
        : (toneHint(crew, this.missionMarks) ?? loadHint(crew, this.missionLoads, this.lastTick));
    if (work !== null) return this.attackMovePrompt() ?? `${work}  ·  ${this.standingHints()}`;
    const transport = this.units.find((u) => this.selected.has(u.id) && u.hold !== undefined);
    if (transport !== undefined && this.selected.size === 1) {
      const state = `transport [HOLD ${transport.hold!.used}/${transport.hold!.berths}]`;
      // Boarding is `orderEmbark`, which the hold does refuse; landing is not.
      if (heldAll !== null) return `${state}  ·  ${heldAll}  ·  LAND to unload`;
      return `${state}  ·  select hulls, RMB the transport to board  ·  LAND to unload  ·  RMB move`;
    }
    const harvester = this.units.find((u) => this.selected.has(u.id) && u.throttle !== undefined);
    if (harvester !== undefined) {
      const throttleKey = `${this.keyHint('throttle')} throttle`;
      if (this.atSorrowgate) {
        return `${rescueHint(crew, this.missionHolds, this.missionEars)}  ·  ${throttleKey}`;
      }
      if (this.liftRows.length > 0) {
        const selected = this.liftRows.flatMap(({ lift }) =>
          lift && crew.some((u) => u.callsign === lift.callsign) ? [lift] : []
        );
        if (selected.length > 0 && this.atUnderworks)
          return castingHint(selected[0]!, this.castingFate, harvester);
        if (selected.length > 0)
          return liftHint(
            crew,
            selected,
            this.units.some((u) => u.kind === UnitKind.Cruiser)
          );
      }
    }
    // A barge on a map with no field has nothing to mine, and its orders are any hull's (#2585).
    if (harvester !== undefined && this.nodes.length > 0) {
      const throttleKey = `${this.keyHint('throttle')} throttle`;
      const throttle = THROTTLE_LABEL[harvester.throttle!];
      // A barge in the selection escorts rather than dredges (`handleContextOrder`'s
      // harvest branch), and the bar says so before the press (#1283).
      const struck = crew.filter(dredgeStruck).length;
      const crewNote = struck > 0 ? `  ·  ${struck} ${DREDGE_STRUCK_TEXT}` : '';
      const state = `harvester [${throttle}] ${harvester.cargo?.toFixed(0) ?? 0} cargo${crewNote}`;
      if (heldAll !== null) return `${state}  ·  ${heldAll}  ·  ${throttleKey}`;
      return `${state}  ·  RMB node/move  ·  ${throttleKey}`;
    }
    // A Harvester hull with its dredge struck says so where a harvester's line
    // offers the field, before the press rather than after it (§10.5, #1283):
    // a right click on a field is a plain move for it, and it has no gun.
    if (crew.length > 0 && crew.every(dredgeStruck)) {
      const bearing = this.unlockedHints([
        `${this.keyHint('stop')} stop`,
        `${this.keyHint('holdPosition')} hold`,
        `${this.keyHint('silentRunning')} silent`,
        ['activeSonar', `${this.keyHint('ping')} ping`],
      ]);
      const state = `${this.selected.size} selected  ·  ${DREDGE_STRUCK_TEXT}`;
      if (heldAll !== null) return `${state}  ·  ${heldAll}  ·  ${bearing}`;
      return `${state}  ·  RMB move  ·  ${bearing}`;
    }
    // The locked keys go where the build keys went, and for their reason: the
    // court locks weapons, torpedoes and active sonar, and a bar offering
    // `W attack-move`, `CTRL+RMB torpedo` and `P ping` there promised three
    // presses that each earn only a refusal (#1701). The reason stays on the
    // objectives panel's withheld list and on each key's own refusal; the
    // bar, which reads as instruction, just stops offering.
    const standing = this.standingHints();
    if (heldAll !== null) {
      // What is left of the generic line once every way to move is off it.
      return `${this.selected.size} selected  ·  ${heldAll}  ·  ${standing}`;
    }
    // No `D dive · A rise` any more: a right click carries its depth, and the
    // left + right drag is how the depth it carries is chosen (§9, #1132).
    const onItem = this.pingOnItem(this.pinger());
    const choice =
      onItem !== null
        ? `${this.keyHint('ping')} ping ${onItem} Item Nine into the open record  ·  `
        : '';
    return (
      this.attackMovePrompt() ??
      // First, because the bar trims from its end in a narrow window.
      `${choice}${this.selected.size} selected  ·  ` +
        this.unlockedHints([
          // Over a hull the click would fire on, it is no move, and the line has said so.
          ...(this.clickOpensFire(crew) === null ? ['RMB move (SHIFT queue)'] : []),
          ...(this.atSorrowgate ? ['Following the floor down is a loud dive'] : []),
          'L+R drag depth',
          // The `W` handler refuses on `weapons`, so the bar asks the same.
          ['weapons', `${this.keyHint('attackMove')} attack-move`],
          standing,
        ])
    );
  }

  /** What a fleet can do without being sent anywhere, as the hint line's last clauses. */
  private standingHints(): string {
    return this.unlockedHints([
      `${this.keyHint('stop')} stop`,
      `${this.keyHint('holdPosition')} hold`,
      ['torpedoes', 'CTRL+RMB torpedo'],
      `${this.keyHint('silentRunning')} silent`,
      ...(this.pingOnItem(this.pinger()) !== null
        ? []
        : ([['activeSonar', `${this.keyHint('ping')} ping`]] as [MissionAbility, string][])),
    ]);
  }

  /**
   * Joins hint clauses with the bar's separator, leaving out each one paired
   * with an ability the mission has locked.
   */
  private unlockedHints(clauses: (string | [MissionAbility, string])[]): string {
    return clauses
      .filter((clause) => typeof clause === 'string' || this.missionLock(clause[0]) === null)
      .map((clause) => (typeof clause === 'string' ? clause : clause[1]))
      .join('  ·  ');
  }

  destroy(): void {
    delete (window as unknown as { __echoClock?: unknown }).__echoClock;
    this.glass?.dispose();
    this.glass = null;
    this.destroyed = true;
    this.detachInput?.();
    this.detachInput = null;
    this.tracked.clear();
    this.conn = null;
    this.dropApp();
  }

  /**
   * Let the Pixi application go, and what the page's charts share with the last
   * of them.
   *
   * The shell can hold two at once: `init` is async, so a mount let go while it
   * loads can be dropped after its successor already draws (StrictMode, on every
   * development page). Pixi's pools, the baked sprites and the stipple patterns
   * are module state both draw from, and emptying them under the live one throws
   * inside its ticker, which then never asks for another frame (#2348).
   */
  private dropApp(): void {
    // Nothing yet, where `init` has not answered (it drops the app when it does),
    // or already let go: a second `Application.destroy` throws.
    if (this.app.renderer === null || this.app.renderer === undefined) return;
    liveRenderers.delete(this);
    const last = liveRenderers.size === 0;
    if (last) {
      // Dropped so a remount re-bakes rather than serving textures the GPU no
      // longer holds.
      destroyHullTextures();
      destroyStructureTextures();
    }
    // Pixi tears down the ticker, canvas and all child display objects.
    this.app.destroy({ removeView: true, releaseGlobalResources: last }, { children: true });
    // After the stage, not before: the stipple bodies draw these shared
    // patterns and never own them, so the bodies go first and the patterns
    // are freed once nothing draws them.
    if (last) destroyAgentStippleContexts();
  }
}
