/**
 * React mount point for the two-canvas renderer (docs/three-layer-ocean.md
 * Phase 5): the three.js conn view is the world, and the transparent Pixi
 * canvas over it is the HUD and every chart mark, both painting through the
 * conn's one camera (EchoRenderer.setConn).
 *
 * React owns the DOM nodes; the renderers own everything inside them. The
 * component deliberately keeps no game state — re-rendering React 60 times a
 * second to animate a canvas would be the wrong architecture, so game state
 * lives in the renderer and only connection status crosses back into React.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  LIFECYCLE,
  MatchPhase,
  ResolutionTier,
  SIM,
  missionHeaderById,
  type AiDifficulty,
  type BoundSig,
  type ComplaintLevel,
  type EchoSnapshot,
  type Faction,
  type JellyCluster,
  type MissionResultPayload,
  type MissionView,
} from '@echoes/shared';
import { EchoRenderer, type ContactLogEntry } from './EchoRenderer.ts';
import { PerspectiveView } from './PerspectiveView.ts';
import { FlightPanel } from './FlightPanel.tsx';
import { MovePreviewPanel } from './MovePreviewPanel.tsx';
import type { MovePreviewReading } from './movePreview.ts';
import type { FlightReading } from './flightCamera.ts';
import { kelpBeds } from './environment.ts';
import { FREE_WATER_CONTROLS, FREE_WATER_SLICE } from './freeWaterControls.ts';
import { consoleBlocks } from './consoleLayout.ts';
import { lookForMission } from './tutorialLook.ts';
import { worldView } from './worldView.ts';
import { paletteFor, type PaletteName } from './palette.ts';
import { ContactLog } from './ContactLog.tsx';
import { EscMenu } from './EscMenu.tsx';
import { Lobby } from './Lobby.tsx';
import { MatchResult } from './MatchResult.tsx';
import { MissionLog } from './MissionLog.tsx';
import { MissionPanel } from './MissionPanel.tsx';
import { watchPanels, type PanelWatch } from './panelRects.ts';
import { MissionResult } from './MissionResult.tsx';
import { NoLight } from './NoLight.tsx';
import {
  SkirmishOrders,
  harvestRow,
  sameHarvestRow,
  seatsPlayed,
  type HarvestRow,
} from './SkirmishOrders.tsx';
import { StripReadouts } from './StripReadouts.tsx';
import type { ReadoutBox } from './readouts.ts';
import { AudioEngine, dbToGain } from '../audio/engine.ts';
import type { TunedInputs } from '../audio/tunedBed.ts';
import { keepUnlocked } from '../audio/unlock.ts';
import { driftCarryForMap, recordMissionResult, spentCadre } from '../progression/store.ts';
import {
  GameClient,
  type LobbyCallbacksFactory,
  type ConnectionStatus,
  type LobbyView,
  type MissionLine,
} from '../net/GameClient.ts';
import type { JoinFailure } from '../net/failure.ts';
import { soloPage } from '../net/soloPage.ts';
import { resolveBindings } from '../input/bindings.ts';
import { dressFor, FACTION_DRESS, PORT_DRESS } from './hudDress.ts';
import { DressContext, GlassBacking } from './GlassBacking.tsx';
import { standAgain } from './standOver.ts';
import type { Application } from 'pixi.js';
import type { WebGLRenderer } from 'three';
import type { createWaterEnvironment } from './modelLighting.ts';
import type { Client } from '@colyseus/sdk';
import { loadSettings, subscribeSettings, type Settings } from '../settings/store.ts';
import {
  CAPSULE_ROW_UNITS,
  CONSOLE_HEIGHT,
  heldUiScale,
  PANEL_CAP_UNITS,
  panelType,
  RIBBON_UNITS,
} from './uiScale.ts';

/** Longest log a player will ever scroll back through. */
const MAX_LOG_ENTRIES = 300;

/** `#rrggbb` for a Pixi colour int, so CSS can use the same table Pixi does. */
const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/**
 * What the DOM half of the interface needs from the settings the renderer
 * already applied: the UI scale, the height the orders panel's cap takes, the
 * depth ribbon's claim on the left edge, and the four tier inks.
 */
function cssVariables(uiScale: number, palette: PaletteName, commandsX: number): CSSProperties {
  const { tier } = paletteFor(palette);
  return {
    '--ui-scale': uiScale,
    // Where the console's command block stands at this width, in HUD px: the
    // free-water camera panel is placed beside it (docs/free-water-slice.md §9).
    '--commands-x': `${commandsX}px`,
    '--console-units': `${CONSOLE_HEIGHT}px`,
    '--capsule-row-units': `${CAPSULE_ROW_UNITS}px`,
    '--panel-type': panelType(uiScale),
    '--panel-cap-units': `${PANEL_CAP_UNITS}px`,
    '--ribbon-units': `${RIBBON_UNITS}px`,
    '--tier-1': hex(tier[ResolutionTier.Contact].color),
    '--tier-2': hex(tier[ResolutionTier.Bearing].color),
    '--tier-3': hex(tier[ResolutionTier.Classification].color),
    '--tier-4': hex(tier[ResolutionTier.Track].color),
  } as CSSProperties;
}

/**
 * Stand-ins for the things this shell constructs that need a device: the
 * Pixi application, the conn view's GL renderer, and the socket.
 *
 * A seam with two non-default callers — test/gameCanvas.test.ts (#487), and
 * test/appShell.test.ts by way of `App` (#2539) — and the same seam
 * `EchoRenderer`, `PerspectiveView` and `GameClient` each already take one
 * level down. It has to exist *here* because this component is where those
 * three are constructed: without it the boot stops at `mount()` on a runner
 * with no GPU, and the 277 lines below that wire the four subsystems to each
 * other never run at all.
 *
 * All of them or none: a harness that supplied only some would be a half-real
 * client, which is a worse thing to test than either a real one or a stubbed
 * one. Production renders `<GameCanvas>` without the prop and gets the real
 * three.
 */
export interface GameCanvasHarness {
  application: () => Application;
  glRenderer: () => WebGLRenderer;
  environment: typeof createWaterEnvironment;
  netClient: () => Client;
  callbacks: LobbyCallbacksFactory;
}

export interface GameCanvasProps {
  /** Commander name from the setup screen; empty lets the server assign one. */
  playerName: string;
  /** Archetype to create, when this client is the one creating the room. */
  mapId: string;
  /**
   * The authored mission to play, or absent for an ordinary skirmish.
   *
   * A mission pins the navy and seats no other commanders, so its presence is
   * also what tells this component there is no ready room to show.
   */
  missionId?: string;
  /**
   * Join this exact room rather than matchmaking into one — a row in the match
   * browser or a code the host handed over (docs/tech-stack.md, "Finding a
   * match").
   */
  roomId?: string;
  /**
   * Create a room instead of joining one, and whether the world may see it.
   * Absent means quick match, which is `joinOrCreate`.
   */
  create?: 'public' | 'private';
  /** Whether a held seat should be redeemed rather than a new match joined. */
  resume: boolean;
  /**
   * Entered by a launch's travel from the board (docs/world-map.md §7.6): the
   * camera already stands home, so neither the first ground nor the first
   * sight of the force reframes it. Like `harness`, a property of how this
   * mount was reached rather than of the match, so not in the identity below.
   */
  travelled?: boolean;
  /**
   * Launched from the board, so Return to port goes back to it
   * (docs/world-map.md §7.6 step 4): the borrowed world view is handed back
   * with the session's ground and the fade's ramp-out still running, for the
   * board to travel back from. A property of the mount, as `travelled` is.
   */
  returnsToBoard?: boolean;
  /**
   * Return to the shell. A room that was joined has been left by then (`exit`)
   * and its reconnection token cleared, so the title screen does not offer to
   * resume a seat left on purpose. The rest of the teardown is the unmount
   * effect's.
   */
  onExit(): void;
  /**
   * Load the page again, to come back to where this match was launched: what a
   * load failure's Retry does (docs/world-map.md §7.6).
   */
  onReload(): void;
  /** Leave a concluded mission for the record rather than the title (docs/ui-ux.md §14). */
  onRecord(): void;
  /**
   * Device stand-ins for the headless test. Absent in production, and
   * deliberately absent from the mount-identity dependency array below: a
   * harness is a property of the run, not of the match being joined.
   */
  harness?: GameCanvasHarness;
}

export function GameCanvas({
  playerName,
  mapId,
  missionId,
  roomId,
  create,
  resume,
  travelled = false,
  returnsToBoard = false,
  onExit,
  onReload,
  onRecord,
  harness,
}: GameCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  /** Whether the right button last went down on the water: it turns the camera. */
  const turning = useRef(false);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  /**
   * The room refused or did not answer before this session was ever in it
   * (docs/world-map.md §7.6, "A load or join failure"): Retry and Back,
   * rather than an error a seat that never existed could not recover from.
   * Which of the two it was decides what the player is told (docs/ui-ux.md
   * §14, "When something fails"); null while no join has failed.
   */
  const [joinFailed, setJoinFailed] = useState<JoinFailure | null>(null);
  /** The join itself, kept so Retry runs exactly the one the mount began. */
  const joinRef = useRef<(() => Promise<void>) | null>(null);
  const [detail, setDetail] = useState<string>('');
  /**
   * The log is the one piece of game state React owns, and it can: it changes
   * only when a detection changes, not every frame, so it does not drag React
   * into the render loop the way animating the canvas would.
   */
  const [log, setLog] = useState<ContactLogEntry[]>([]);
  /**
   * The room's public roster and phase. Like the log, it changes on events
   * rather than on frames — a faction pick, a ready, a result — so React is
   * the right owner for it.
   */
  const [lobby, setLobby] = useState<LobbyView | null>(null);
  /**
   * The mission, as the server resolved it for this seat. Like the log and the
   * roster it moves on events rather than on frames — the server resends it
   * only when the view actually changes — so React owns it comfortably.
   */
  const [mission, setMission] = useState<MissionView | null>(null);
  /**
   * The silence order's reading, off the snapshot rather than off the view
   * (#623 criterion 8) — the one piece of the objectives panel that arrives on
   * the Echo channel, because a live number on the view would fire the view's
   * own change edge five times a second and re-send every objective with it.
   *
   * Held as a value React can compare rather than as the object off the wire,
   * and only *set* when the pair actually moves: a new object every Echo tick
   * would re-render the whole shell at 5 Hz for a number that changes a
   * handful of times a match. The server sends `peak` already rounded (see
   * `BoundSig.peak`), so this compares the figure the player reads.
   */
  const [boundSig, setBoundSig] = useState<BoundSig | null>(null);
  /**
   * The skirmish orders panel's harvester row (#1589), set only when what it
   * says changes, for `boundSig`'s reason: the snapshot arrives at 5 Hz.
   */
  const [harvest, setHarvest] = useState<HarvestRow>(null);
  /** The commanders that panel's win row counts, which outlast their seats (#2518). */
  const [rowSeats, setRowSeats] = useState(0);
  /**
   * The navy this client is seated as, for the DOM panels' dress (docs/ui-ux.md
   * §12.5). The canvas HUD is told by `setIdentity`; the panels over the water
   * are DOM and read `data-dress` on the wrapper below.
   */
  const [seatFaction, setSeatFaction] = useState<Faction | null>(null);
  /** The canvas HUD has drawn in that navy's glass, and may be seen (`onDressed`). */
  const [dressed, setDressed] = useState(false);
  /**
   * The match clock for a hold's countdown or a filed transit plan, set
   * on the whole second and only while the mission has a clock to show —
   * `boundSig`'s reasoning: the shell re-renders when this moves, and a 5 Hz
   * tick nobody reads would re-render it five times a second in every match.
   */
  const [clockTick, setClockTick] = useState<number | null>(null);
  const [missionLines, setMissionLines] = useState<MissionLine[]>([]);
  /** Non-null once the mission has concluded. Never a winner; an outcome. */
  const [missionOver, setMissionOver] = useState<MissionResultPayload | null>(null);
  const [mapName, setMapName] = useState('');
  /**
   * Where the top strip's readouts are, and what each one means (§2, §7, #724).
   *
   * The one piece of per-frame geometry that crosses back into React, and it
   * does so only when the strip actually changes — `EchoRenderer.recordStrip`
   * compares before it calls, so this does not re-render the shell at 60 Hz.
   * It has to cross at all because the explanation is DOM and the strip is not:
   * §10 and §11 put the log and the objectives panel in the DOM for the same
   * reason, and a readout that cannot leave the canvas needs the DOM brought
   * to it instead.
   */
  const [readouts, setReadouts] = useState<ReadoutBox[]>([]);
  /**
   * §11's UI scale as drawn — the setting, held to the window (uiScale.ts) —
   * mirrored into React for the DOM half of the interface.
   *
   * The Pixi HUD is scaled by the renderer; the contact log, the objectives
   * panel and the mission log are DOM, so they take the same factor through a
   * CSS variable. Both halves must move together or the interface would be two
   * sizes at once. React owns this because it changes on a settings event or a
   * resize, not on a frame.
   */
  const [uiScale, setUiScale] = useState(1);
  /** The command block's left edge in HUD px, read off the console's own layout. */
  const [commandsX, setCommandsX] = useState(
    () => consoleBlocks(window.innerWidth, window.innerHeight, FREE_WATER_SLICE).commands.x
  );
  /**
   * The active palette, for the DOM half of the interface.
   *
   * The contact log encodes tier in colour as well as in weight, and it is the
   * accessible mirror of the audio channel (§11) — so it would be the worst
   * place to keep drawing the standard tier ramp after the player has picked
   * another. The four inks ride down as CSS variables.
   */
  const [palette, setPalette] = useState<PaletteName>('standard');
  /**
   * The esc menu (docs/ui-ux.md §9.5). React owns it because it is DOM and
   * moves on a keypress, not on a frame; the renderer only reports the Escape
   * that had nothing left to cancel, and is told to stop listening while the
   * menu is up.
   */
  const [menuOpen, setMenuOpen] = useState(false);
  const [flight, setFlight] = useState<FlightReading | null>(null);
  const [destination, setDestination] = useState<MovePreviewReading | null>(null);
  /** Seats this map has. A map's spawn list is its player count. */
  const [maxSlots, setMaxSlots] = useState(4);
  const [sessionId, setSessionId] = useState<string | null>(null);
  /**
   * The room's own id, which is the code a host hands somebody (§14). Shown
   * only in the ready room: it is the one piece of a private room worth
   * passing on, and the ready room is where the host is standing when they
   * want to.
   */
  const [joinedRoomId, setJoinedRoomId] = useState<string | null>(null);
  const rendererRef = useRef<EchoRenderer | null>(null);
  /** The floating panels' watch (`watchPanels`), while the renderer is up. */
  const panelsRef = useRef<PanelWatch | null>(null);
  const clientRef = useRef<GameClient | null>(null);
  /**
   * The conn view (docs/three-layer-ocean.md): since Phase 5 it is not a
   * toggle beside the chart, it IS the world — mounted for the whole match
   * under the transparent Pixi canvas, which draws the HUD and every chart
   * mark through the conn's camera.
   */
  const perspectiveRef = useRef<PerspectiveView | null>(null);
  /** Set by Return to port on a board launch: the teardown hands the world back for a return. */
  const returningRef = useRef(false);
  const perspectiveHostRef = useRef<HTMLDivElement>(null);
  /** The glass under the HUD's canvas (§12.5): see glassLayer.ts. */
  const glassHostRef = useRef<HTMLDivElement>(null);
  /**
   * True when the GL surface could not be created. The conn view is the only
   * world renderer there is, so this is a hard stop with its reason shown —
   * an overlay, not a silent black screen.
   */
  const [glFailed, setGlFailed] = useState(false);
  /**
   * Everything under the esc menu's glass, so it can be made inert while the
   * menu is up — the dialog is modal (§9.5), and Tab must not walk out of it
   * onto a live Ready or Rematch button behind the menu.
   */
  const underRef = useRef<HTMLDivElement>(null);
  /**
   * The connection status, readable from the renderer's callbacks: the
   * callback object is built once at mount, so it cannot see `status` move.
   * The menu may only open over a live match — a lost signal is information
   * the overlay must show, and a menu may not sit under (or over) it.
   */
  const statusRef = useRef<ConnectionStatus>('connecting');
  /**
   * The mix. One engine per mount, closed on unmount — the AudioContext is a
   * device handle and browsers limit how many a page may hold *open*, so the
   * shell mounts this component only while a match is on and the teardown
   * below releases the device before the next one is opened.
   */
  const audioRef = useRef<AudioEngine | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return;

    let renderer: EchoRenderer | null = null;
    let client: GameClient | null = null;
    /**
     * Set when this session borrowed the page's world view (worldView.ts,
     * #1458) rather than building its own: teardown then hands it back
     * instead of destroying it, and the map is framed once a run rather than
     * on every terrain message. `framed` is that once: cleared at a result, so
     * a rematch's new ground opens on the opening shot as it always has.
     */
    let worldClaim: symbol | null = null;
    // A travelled entry arrives framed: the travel ended home (§7.6).
    let framed = travelled;
    /** Whether this session has been in its room: an error before it is a failed join. */
    let joinedOnce = false;
    /**
     * StrictMode mounts effects twice in development, and Application.init()
     * is async — without this guard the second mount would race the first and
     * leave an orphaned canvas attached.
     */
    let cancelled = false;
    // Fields a study capture stands beside the public ones (`__freeWaterStudyField`).
    let studyField: JellyCluster[] = [];

    const audio = new AudioEngine();
    audioRef.current = audio;
    // The last water reading handed to the mix, kept for the probe alone: the
    // mix reports what it is *doing*, and the harness also wants to see what
    // it was told.
    let tunedInputs: TunedInputs | null = null;

    // A read-only window into the mix, for the headless harness. Reports
    // state only; it can neither drive the engine nor reach the simulation.
    (window as unknown as { __audioProbe?: () => unknown }).__audioProbe = () => ({
      state: audio.state,
      contextState: audio.audioContext?.state ?? null,
      buses: audio.graph === null ? [] : Object.keys(audio.graph),
      sampleRate: audio.audioContext?.sampleRate ?? null,
      voiceCapacity: audio.voices.capacity,
      activeVoices: audio.voices.size,
      contactVoices: audio.activeContactVoices,
      spatialisation: audio.spatialisationMode,
      selfRung: audio.activeRung,
      selfCues: audio.selfCuesFired,
      speechCues: audio.speechCuesFired,
      scoreBand: audio.scoreBand,
      scorePartials: audio.scorePartials,
      complaint: audio.complaintLevel,
      tuned:
        audio.tunedMix === null
          ? null
          : {
              root: Number(audio.tunedMix.root.toFixed(4)),
              fifth: Number(audio.tunedMix.fifth.toFixed(4)),
              third: Number(audio.tunedMix.third.toFixed(4)),
              corridor: Number(audio.tunedMix.corridor.toFixed(4)),
              corridorPan: Number(audio.tunedMix.corridorPan.toFixed(3)),
              flatCents: Number(audio.tunedMix.flatCents.toFixed(2)),
              crystal: Number((tunedInputs?.crystal ?? 0).toFixed(3)),
              riseM: Math.round(tunedInputs?.riseM ?? 0),
            },
      region: tunedInputs?.region ?? null,
      worstTickMs: Number(audio.worstTickCostMs.toFixed(4)),
      lastTickMs: Number(audio.lastTickCostMs.toFixed(4)),
      lastTickBuilt: audio.lastTickVoicesBuilt,
    });

    /**
     * Autoplay policy blocks an AudioContext created without a user gesture,
     * so the mix starts here only where the player has already touched the
     * page, which the click that opened this screen was, and on their first
     * input otherwise. A game whose primary information channel is audio cannot
     * leave the player hunting for a start button that looks like a mute button
     * (docs/audio-direction.md §12).
     */
    const letBe = keepUnlocked(audio);

    /**
     * The whisper rule's two inputs (docs/audio-direction.md §13), held as
     * the latest the client was told: a silence order in force is the debt
     * the mission view carries, and Silent Running is any own hull in the
     * latest snapshot with it on. Both are the player's own state, already
     * on screen, so reading them here adds nothing to what the mix knows.
     */
    let underSilenceOrder = false;
    let anyHullSilent = false;
    /** Own harvesters seen working this match, for `harvestRow`. */
    const workedHarvesters = new Set<number>();
    /**
     * How far gone the mission's ground is, off the latest view. The view is sent
     * when it changes and the mix is told on every tick, so the shell holds it.
     */
    let complaint: ComplaintLevel | null = null;
    /** Whether the latest mission view has a hold counting down (#1611). */
    let missionCounts = false;

    /**
     * Set by a result, cleared by a rematch. The deciding tick's snapshot
     * follows the result of a mission, so a mix that let the picture go at the
     * result alone would hear it again a moment later and hold it under the
     * result card until the room closes (#1326).
     */
    let matchOver = false;

    /** The phase the last lobby view carried, so a rematch is told apart (#1333). */
    let lastPhase: MatchPhase | null = null;
    /** What `seatsPlayed` last gave, which its next view is read against. */
    let heldSeats = 0;

    const start = async () => {
      // The world first: the conn view mounts for the whole match, and the
      // Pixi glass above it cannot draw a single world mark without it. A
      // mission drawn in the continuous world borrows the page's view, which
      // outlives this session (docs/world-map.md §7.1); any other match builds
      // its own, as it always did, after ending the world's so the page holds
      // one GL context.
      const perspectiveHost = perspectiveHostRef.current;
      let perspective: PerspectiveView;
      if (worldView.isWorldMission(missionId)) {
        const lent =
          perspectiveHost === null
            ? null
            : worldView.acquire(missionId, perspectiveHost, {
                glRenderer: harness?.glRenderer,
                environment: harness?.environment,
              });
        if (lent === null) {
          setGlFailed(true);
          return;
        }
        perspective = lent.view;
        worldClaim = lent.claim;
        perspectiveRef.current = perspective;
      } else {
        worldView.dispose();
        perspective = new PerspectiveView(
          FREE_WATER_SLICE ? 'free-water' : lookForMission(missionId)
        );
        perspectiveRef.current = perspective;
        if (
          perspectiveHost === null ||
          !perspective.mount(perspectiveHost, harness?.glRenderer, harness?.environment)
        ) {
          // No WebGL, or none that can draw the lit world, is no world. Say so
          // rather than leaving a black screen wearing a working HUD — and take
          // no seat in a match this device cannot render.
          setGlFailed(true);
          return;
        }
      }
      // A context lost from here on may come back unable to draw a match (gate 6),
      // and one lost after that may come back able.
      perspective.onRestored = (drawsMatches) => setGlFailed(!drawsMatches);
      perspective.setActive(true);

      const activeRenderer = new EchoRenderer(
        {
          onFlight: setFlight,
          onDestination: setDestination,
          onMoveOrder: (unitIds, x, y, queued, depth, fixedDepth) =>
            client?.moveTo(unitIds, x, y, queued, depth, fixedDepth),
          onAttackMoveOrder: (unitIds, x, y, queued, depth) =>
            client?.attackMoveTo(unitIds, x, y, queued, depth),
          onStopOrder: (unitIds) => client?.stop(unitIds),
          onDepthOffset: (unitIds, metres) => client?.changeDepthBy(unitIds, metres),
          onHoldOrder: (unitIds, active) => client?.setHoldPosition(unitIds, active),
          onEmbarkOrder: (unitIds, carrierId) => client?.embark(unitIds, carrierId),
          onDisembarkOrder: (unitIds) => client?.disembark(unitIds),
          onRallyOrder: (structureIds, x, y) => client?.setRally(structureIds, x, y),
          onToggleSilent: (unitIds, active) => client?.setSilentRunning(unitIds, active),
          onToggleEngineOff: (unitIds, active) => client?.setEngineOff(unitIds, active),
          onLayDecoy: (unitId) => client?.layDecoy(unitId),
          onPing: (unitId) => client?.activeSonar(unitId),
          onAttackOrder: (unitIds, contactId, queued) =>
            client?.attackContact(unitIds, contactId, queued),
          onLaunchTorpedo: (unitIds, contactId) => client?.launchTorpedo(unitIds, contactId),
          onDeployNoisemaker: (unitIds) => client?.deployNoisemaker(unitIds),
          onLayMine: (unitIds) => client?.layMine(unitIds),
          onDepthCharge: (unitIds, depth) => client?.dropDepthCharge(unitIds, depth),
          onHarvestOrder: (unitIds, nodeId, queued) => client?.harvest(unitIds, nodeId, queued),
          onThrottle: (unitIds, throttle) => client?.setThrottle(unitIds, throttle),
          onBuild: (kind, x, y) => client?.build(kind, x, y),
          onProduce: (structureId, kind) => client?.produce(structureId, kind),
          onRefit: (structureId, kind) => client?.refit(structureId, kind),
          // Contacts, reduced to what the mix is allowed to know. Buffered by
          // the engine and applied on the tick, so the cost is measured and the
          // mix never moves between ticks (docs/audio-direction.md §12).
          onContactAudio: (frame) => audio.applyContacts(frame),
          // The other half of the mix: what is true of the player's own force.
          onSelfAudio: (frame) => audio.applySelf(frame),
          onInterfaceCue: (cue) => audio.interfaceCue(cue),
          onReadouts: setReadouts,
          onHazards: (hazards) => {
            // Read-only, for the headless harness. Hazards are public anyway.
            (window as unknown as { __hazardProbe?: () => unknown }).__hazardProbe = () =>
              hazards.length === 0
                ? null
                : {
                    phase: hazards[0]!.phase,
                    remainingS: Number(hazards[0]!.remainingS.toFixed(1)),
                    kind: hazards[0]!.kind,
                  };
          },
          // The water, and any interval standing in it (§9). Applied like the
          // rest and read back by the probe, so the harness can assert that the
          // Fields ring and that a line going flat is heard going flat.
          onTunedAudio: (inputs) => {
            audio.applyTuned(inputs);
            tunedInputs = inputs;
          },
          onMarkAudio: (totals) => {
            audio.applyMarks(totals);
            // Read-only, for the headless harness. Reports counts only, and
            // only what the server already resolved for this player.
            (window as unknown as { __markProbe?: () => unknown }).__markProbe = () => ({
              byKind: Object.fromEntries(totals),
              total: [...totals.values()].reduce((a, b) => a + b, 0),
            });
          },
          onContactEvent: (entry) =>
            // Capped: a long match would otherwise grow an unbounded list, and
            // nobody scrolls back past a few hundred detections.
            setLog((previous) => {
              const next = [...previous, entry];
              return next.length > MAX_LOG_ENTRIES ? next.slice(-MAX_LOG_ENTRIES) : next;
            }),
          onOpenMenu: () => {
            if (statusRef.current === 'connected') setMenuOpen(true);
          },
          onDressed: () => setDressed(true),
        },
        harness?.application()
      );

      // A mission's locks ride its first view, which can trail the room's
      // other state by seconds on a resume; unknown is not unlocked (#1693).
      if (missionId !== undefined) activeRenderer.awaitMissionView();
      await activeRenderer.init(host, glassHostRef.current ?? undefined);
      // Asked again before the room is: a display that failed while the HUD was
      // starting takes no seat, as one refused at the mount takes none.
      if (cancelled || !perspective.drawsMatches) {
        activeRenderer.destroy();
        if (!cancelled) {
          // The way in ends here, so a display mended later has no match to go back to.
          perspective.onRestored = null;
          setGlFailed(true);
        }
        return;
      }
      renderer = activeRenderer;
      rendererRef.current = activeRenderer;
      // Read-only, for the headless harness, like the hazard and mark probes:
      // what the chart drew, every input to it resolved for this player.
      (window as unknown as { __chartProbe?: () => unknown }).__chartProbe = () =>
        activeRenderer.probeReading();
      // The free-water study's staged field (docs/screenshots/issue-1859): a
      // capture stands a Tetherjelly field beside the far bloom, to judge the
      // two together, on a map whose simulation authors none. It is the
      // client's own figure of a public field, rim and bells, and no more: no
      // server holds it, so it bends no sound and grips no hull. Development
      // builds under the study alone (`FREE_WATER_SLICE`).
      if (FREE_WATER_SLICE) {
        (
          window as unknown as { __freeWaterStudyField?: (fields: JellyCluster[] | null) => number }
        ).__freeWaterStudyField = (fields) => {
          studyField = fields ?? [];
          return studyField.length;
        };
      }
      if (travelled) activeRenderer.holdOpeningFrame();
      // One camera, two painters: every world mark and every aimed pointer in
      // the Pixi layer goes through the conn view from here on.
      activeRenderer.setConn(perspective);
      // Where the floating panels cover the water, for the one chart mark
      // that keeps out from under them: a marker's name (§10.5, #1662); and
      // where the study's legend stands on the hint row, for the hint to yield.
      if (underRef.current !== null) {
        panelsRef.current = watchPanels(
          underRef.current,
          host,
          (rects) => activeRenderer.setPanelRects(rects),
          (rects) => activeRenderer.setHintRowPanels(rects)
        );
      }

      client = new GameClient(
        {
          // The perspective view rides the same resolved payloads the chart
          // does — a renderer must never be a second source of truth, and there
          // is nothing else for it to draw from (the server-authoritative rule).
          onTerrain: (terrain) => {
            // A torn-down session draws nothing more: its view may now be the
            // next session's world (#1458).
            if (cancelled) return;
            activeRenderer.setTerrain(terrain);
            // A view built for this match frames the map on every terrain
            // message, as it always has. A borrowed one frames on the
            // session's first only: a reconnection re-sends the ground, and
            // the player's camera is not the ground's to move.
            if (worldClaim === null) perspective.setTerrain(terrain);
            else {
              if (!framed) perspective.squareUp();
              perspective.setTerrain(terrain, { fit: !framed });
              framed = true;
            }
          },
          onGround: (cells) => {
            if (cancelled) return;
            activeRenderer.applyGround(cells);
            perspective.applyGround(cells);
          },
          onMap: (map) => {
            activeRenderer.setMap(map);
            if (!cancelled) {
              perspective.setMap(map.id, kelpBeds(map.hazards), missionId === undefined);
            }
            setMapName(map.name);
            setMaxSlots(map.seats);
          },
          onNodes: (nodes) => {
            if (cancelled) return;
            activeRenderer.setNodes(nodes);
            perspective.setNodes(nodes);
          },
          onAssigned: ({ slot, faction }) => {
            if (cancelled) return;
            activeRenderer.setIdentity(slot, faction);
            perspective.setIdentity(slot, faction);
            setSeatFaction(faction);
          },
          onEcho: (snapshot: EchoSnapshot) => {
            if (cancelled) return;
            anyHullSilent = snapshot.units.some((unit) => unit.silentRunning);
            const row = harvestRow(snapshot.units, workedHarvesters);
            setHarvest((previous) => (sameHarvestRow(previous, row) ? previous : row));
            const bound = snapshot.boundSig ?? null;
            setBoundSig((previous) =>
              previous?.peak === bound?.peak && previous?.ceiling === bound?.ceiling
                ? previous
                : bound
            );
            if (missionCounts) {
              const second = Math.floor(snapshot.tick / SIM.TICK_HZ);
              setClockTick((previous) =>
                previous !== null && Math.floor(previous / SIM.TICK_HZ) === second
                  ? previous
                  : snapshot.tick
              );
            }
            // The study's staged field rides with the public ones to both
            // painters, and to nothing that listens or decides.
            const drawn =
              studyField.length === 0
                ? snapshot
                : { ...snapshot, jellies: [...snapshot.jellies, ...studyField] };
            activeRenderer.applySnapshot(drawn);
            perspective.applySnapshot(drawn);
            audio.applyComplaint(complaint);
            // A snapshot after a result is the deciding tick's: the chart draws
            // it under the result card, and the mix lets it go before the tick
            // can voice it (#1326).
            if (matchOver) audio.releasePicture();
            // Audio work happens on the tick contacts arrive on, never per
            // frame: anything smoother would imply knowledge the server did
            // not send.
            audio.onEchoTick();
          },
          onGameOver: (payload) => {
            activeRenderer.setGameOver(payload);
            // The mix hears contacts only on a snapshot, and a frame leaving
            // one out is all that stops its voice: with the match over, the
            // picture it holds is let go here (#1326).
            matchOver = true;
            // A rematch sends new ground; it opens framed, as a fresh view would.
            framed = false;
            audio.releasePicture();
          },
          onMission: (view) => {
            underSilenceOrder = view.debtS > 0;
            complaint = view.complaint?.level ?? null;
            missionCounts = view.objectives.some(
              (row) => row.endsAtTick !== undefined || row.watches !== undefined
            );
            setMission(view);
            // The renderer needs the locks, not the objectives: they decide
            // which keys still do anything and what the hint bar says when one
            // does not (docs/ui-ux.md §7).
            activeRenderer.setMissionLocks(view.locks);
            // And which of the player's own hulls the mission is holding still,
            // for the same reason: the key that does nothing owes an answer, and
            // so does the right-click (#478, docs/ui-ux.md §10.5).
            activeRenderer.setMissionHolds(view.held);
            // And which it has struck from the count, which the inspector
            // says beside the hold (docs/mission-thin-water.md §8, #1281).
            activeRenderer.setMissionStruck(view.struck ?? []);
            // And the places it names, which the chart draws while an open
            // row names them (docs/ui-ux.md §10.5, #1611).
            activeRenderer.setMissionMarkers(view);
          },
          onMissionLine: (line) => {
            // Heard when its beat fires and never earlier: the hail is queued
            // from the same message that writes the log row, so the two are one
            // event. The whisper rule is read as the line lands (§13).
            audio.say(line, underSilenceOrder || anyHullSilent);
            // The deciding tick's line arrives after that tick's snapshot, and
            // no later snapshot follows a result, so it is hailed here with its
            // row rather than at a rematch's first tick (#1333).
            if (matchOver) audio.hailNow();
            setMissionLines((previous) => {
              const next = [...previous, line];
              return next.length > MAX_LOG_ENTRIES ? next.slice(-MAX_LOG_ENTRIES) : next;
            });
          },
          onMissionOver: (payload) => {
            setMissionOver(payload);
            matchOver = true;
            framed = false;
            audio.releasePicture();
            // The one write of the progression record (docs/campaign.md §11).
            // Here rather than inside `MissionResult`, because this is the
            // moment the result *arrives* and a render is not a moment — a
            // component that wrote on every paint would write on every paint.
            // The room re-sends `missionOver` to a client that reconnects into
            // an ended room, so this fires twice for one conclusion after a
            // reload on the result screen; `recordMissionResult` is idempotent
            // for exactly that reason.
            recordMissionResult(payload);
          },
          onLobby: (view) => {
            // A rematch reuses the room and the connection, so nothing else
            // would tell the renderer its entity ids just became meaningless.
            setLobby((previous) => {
              // **Ended → Playing, and nothing else.** That transition is a
              // rematch and only a rematch, which is the one case this clears
              // for. It used to be "any phase change into Playing", and that
              // caught a reconnection: a resumed client receives its `mission`
              // payload immediately, then the schema catches up from its own
              // default and reports a Lobby → Playing move that never happened —
              // wiping the orders panel a few milliseconds after it arrived, on
              // a match already ten minutes old. Lobby → Playing is a first
              // start, where there is nothing stale to clear by construction.
              if (
                previous !== null &&
                previous.phase === MatchPhase.Ended &&
                view.phase === MatchPhase.Playing
              ) {
                activeRenderer.resetForNewMatch();
                perspective.resetForNewMatch();
                setLog([]);
                // The mission starts again from nothing too: a stale result
                // would sit over the new run, and stale lines would read as
                // having been spoken in it.
                setMission(null);
                setMissionLines([]);
                setMissionOver(null);
              }
              return view;
            });
            // Out here, not in the updater, which React runs when it renders.
            // Only a rematch takes an ended room back to Playing, so its first
            // snapshot is heard (#1326).
            if (view.phase === MatchPhase.Playing) matchOver = false;
            // And the mix's queue goes with the last run's log: a line it never
            // hailed is not the new run's to speak. Out here for the same
            // reason, so the drop lands before the rematch's first tick (#1333).
            if (lastPhase === MatchPhase.Ended && view.phase === MatchPhase.Playing) {
              audio.forgetRun();
            }
            heldSeats = seatsPlayed(heldSeats, {
              phase: view.phase,
              seats: view.players.length,
              starting: lastPhase !== MatchPhase.Playing,
            });
            setRowSeats(heldSeats);
            lastPhase = view.phase;
            setSessionId(client?.sessionId ?? null);
          },
          onStatus: (next, why, failure) => {
            if (cancelled) return;
            if (next === 'connected') joinedOnce = true;
            if (next === 'connecting') setJoinFailed(null);
            if (next === 'error' && !joinedOnce) setJoinFailed(failure ?? 'unanswered');
            statusRef.current = next;
            setStatus(next);
            setDetail(why ?? '');
            activeRenderer.setStatus(next);
            // No snapshot arrives while the signal is lost, so the picture is
            // let go here too; a reconnection's first snapshot brings back
            // whatever the chart still tracks (#1326).
            if (next !== 'connected') audio.releasePicture();
            if (next !== 'connected') activeRenderer.leaveNavigation();
            // A lost signal closes the menu: the reconnect overlay is
            // information the player must see, and the menu would otherwise sit
            // invisible but clickable beneath its wash — one blind click from
            // arming a leave the grace window would have saved them from.
            if (next !== 'connected') setMenuOpen(false);
          },
        },
        undefined,
        harness?.netClient(),
        harness?.callbacks
      );

      // The player's stored preferences, applied to the live handles. Audio
      // values buffer safely before the graph exists; the renderer needs the
      // instance, which is why this lives here rather than at mount.
      const applySettings = (settings: Settings) => {
        audio.setMasterVolume(settings.masterVolume);
        audio.setBusTrim('music', settings.busVolumes.music);
        audio.setBusTrim('world', settings.busVolumes.world);
        audio.setBusTrim('speech', settings.busVolumes.speech);
        audio.setBusTrim('self', settings.busVolumes.self);
        audio.setBusTrim('ui', settings.busVolumes.ui);
        audio.setBusTrim(
          'contact',
          settings.busVolumes.contact * dbToGain(settings.contactBoostDb)
        );
        audio.setSpatialisation(settings.mono ? 'mono' : 'stereo');
        audio.setSpeakerProfile(settings.speakerProfile);
        audio.setContactTimbre(settings.contactTimbre);
        audio.setInterfaceCues(settings.interfaceCues);
        activeRenderer.setPrecedenceMode(settings.visualFirst ? 'visual-first' : 'ear-first');
        // §11's full rebinding. Applied through the same subscription as the
        // rest, so rebinding from the esc menu takes effect without leaving
        // the water — a binding you cannot try is a binding you cannot judge.
        activeRenderer.setBindings(resolveBindings(settings.bindingLayout, settings.bindings));
        activeRenderer.setFlightSpeed(settings.flightSpeed);
        // §11's accessibility wave 2. The palette and the reduced-motion rules
        // are wholly the renderer's; the scale is shared with the DOM panels.
        activeRenderer.setPalette(settings.palette);
        setPalette(settings.palette);
        activeRenderer.setReducedMotion(settings.reducedMotion);
        perspective.setReducedMotion(settings.reducedMotion);
        perspective.setVeilIntensity(settings.acousticVeil);
        perspective.setWaterDensity(settings.waterDensity);
        // The lamp halo's toggle (art-direction.md "Lamp halo — SPEC"): the
        // view runs its capability check on the way on and may refuse.
        perspective.setLampHalos(settings.lampHalos);
        activeRenderer.setEdgeScroll(settings.edgeScroll);
        applyScale(settings.uiScale);
      };
      // One held factor for the renderer and the DOM alike (uiScale.ts), held
      // against the window's height, so a resize holds it again.
      const applyScale = (setting: number) => {
        const held = heldUiScale(setting, window.innerHeight);
        activeRenderer.setUiScale(held);
        setUiScale(held);
        setCommandsX(
          consoleBlocks(window.innerWidth / held, window.innerHeight / held, FREE_WATER_SLICE)
            .commands.x
        );
      };
      onResize = () => applyScale(loadSettings().uiScale);
      window.addEventListener('resize', onResize);
      applySettings(loadSettings());
      // The esc menu (#187) writes settings while a match is on screen; this
      // subscription is what makes those writes apply live.
      unsubscribeSettings = subscribeSettings(applySettings);

      clientRef.current = client;
      // What this player's earlier missions did to this water — read at the
      // moment of joining rather than held in state, because a mission that
      // just ended writes the record and a stale copy would carry the ground
      // as it was two missions ago. Missions only: §2 rule 5 is a campaign
      // rule, and a skirmish has no record to have earned one.
      const driftCarry =
        missionId === undefined || mapId === undefined ? undefined : driftCarryForMap(mapId);
      // The campaign's spent roster rides the join (docs/campaign.md §7 row 3)
      // — read here, at the one place the shell knows both which mission is
      // being entered and how to ask the record, so `GameClient` never
      // imports progression. Resolved by the mission's *campaign* rather than
      // by the mission, because a hull the Order entered at the Rest is spent
      // at the First and the rim too; and read fresh at connect rather than
      // at mount for `seenScenes`' reason, since this is the moment it counts.
      const campaign = missionId === undefined ? undefined : missionHeaderById(missionId)?.campaign;
      const joining = client;
      const join = async () => {
        await joining.connect({
          name: playerName,
          mapId,
          missionId,
          roomId,
          create,
          resume,
          driftCarry,
          ...(campaign === undefined ? {} : { spent: [...spentCadre(campaign)] }),
        });
        if (cancelled) return;
        setSessionId(joining.sessionId);
        setJoinedRoomId(joining.roomId);
      };
      joinRef.current = join;
      await join();
    };

    let unsubscribeSettings: (() => void) | null = null;
    let onResize: (() => void) | null = null;
    void start();

    return () => {
      cancelled = true;
      delete (window as unknown as { __freeWaterStudyField?: unknown }).__freeWaterStudyField;
      joinRef.current = null;
      unsubscribeSettings?.();
      panelsRef.current?.stop();
      panelsRef.current = null;
      if (onResize !== null) window.removeEventListener('resize', onResize);
      client?.disconnect();
      clientRef.current = null;
      renderer?.destroy();
      rendererRef.current = null;
      if (perspectiveRef.current !== null) perspectiveRef.current.onRestored = null;
      // A borrowed world view goes back with the session's state taken off it;
      // a view built for this match goes with the match.
      if (worldClaim !== null) {
        worldView.release(worldClaim, returningRef.current ? 'return' : 'leave');
      } else perspectiveRef.current?.destroy();
      perspectiveRef.current = null;
      letBe();
      void audio.leave();
      audioRef.current = null;
    };
    // The identity of a mount is the match it joins: the shell never changes
    // these props on a live canvas, it unmounts and remounts. The mission is
    // part of that identity — the same water under a mission is a different
    // room from the same water without one — and so is which door was used,
    // because joining a named room and matchmaking into one are different
    // matches even when every other prop agrees.
  }, [playerName, mapId, missionId, roomId, create, resume]);

  /**
   * Return to port, from wherever it is offered. The record is a different
   * door (`onRecord`) and leaves the world as any exit used to.
   *
   * The room is left first. The teardown above leaves it too, but React runs
   * that once the next screen has rendered, and the title reads the reconnection
   * token as it renders: it offered back the seat just given up (#2539).
   */
  const exit = useCallback(() => {
    returningRef.current = returnsToBoard;
    clientRef.current?.disconnect();
    onExit();
  }, [returnsToBoard, onExit]);

  /**
   * Join again after a failed join. A second press while the first retry is
   * under way joins nothing: `GameClient.connect` answers it with the join in
   * flight (§7.6, "at most one join is ever in flight").
   *
   * A solo page's match is one of its own files (#2515), so a join nothing
   * answered there is that file not loading. A host with a newer build of the
   * page has it no longer, and only a fresh page asks for the one it has.
   */
  const retry = useCallback(() => {
    if (soloPage() && joinFailed === 'unanswered') onReload();
    else void joinRef.current?.();
  }, [joinFailed, onReload]);

  /**
   * The esc menu's Resign (§9.5, #1588): send it and give the water back. The
   * seat stays, so the result arrives here like any other and the result
   * screen's own Return to port is the way out.
   */
  const resign = useCallback(() => {
    clientRef.current?.resign();
    setMenuOpen(false);
  }, []);

  const focusOn = useCallback((x: number, y: number) => {
    rendererRef.current?.focusOn(x, y);
  }, []);

  const live = status === 'connected';

  /**
   * The panels again once a new UI scale is on them: they scale by a CSS
   * `zoom`, which an observer may not see, and a marker's name keeps out from
   * under where they now stand (docs/ui-ux.md §10.5, #1662). So does the esc
   * menu, whose own slider moves the scale.
   */
  useEffect(() => {
    panelsRef.current?.measure();
    if (underRef.current !== null) standAgain(underRef.current);
  }, [uiScale]);

  const chooseFaction = useCallback((faction: Faction) => {
    clientRef.current?.chooseFaction(faction);
  }, []);

  const setReady = useCallback((ready: boolean) => {
    clientRef.current?.setReady(ready);
  }, []);

  const addAi = useCallback((difficulty: AiDifficulty) => {
    clientRef.current?.addAi(difficulty);
  }, []);

  const removeAi = useCallback((id: string) => {
    clientRef.current?.removeAi(id);
  }, []);

  const setAiDifficulty = useCallback((id: string, difficulty: AiDifficulty) => {
    clientRef.current?.setAiDifficulty(id, difficulty);
  }, []);

  const phase = lobby?.phase ?? MatchPhase.Lobby;
  /**
   * The ready room is up. A mission has none (below), so its Lobby is a moment
   * of waiting, and so is a room with nobody in it: that is the state's own
   * default, which a resumed client hears before the real one.
   */
  const readying =
    live &&
    lobby !== null &&
    lobby.players.length > 0 &&
    phase === MatchPhase.Lobby &&
    missionId === undefined;
  /**
   * Nobody in the water yet: a room not joined, a seat not given, or a match
   * not begun. The HUD has nothing to report then (docs/ui-ux.md §2), so what
   * stands behind the wait, the refusal or the ready room is the water alone.
   * The seat is read off the HUD, which has it once it has drawn in it.
   */
  const ashore =
    status === 'connecting' || joinFailed !== null || !dressed || phase === MatchPhase.Lobby;
  /**
   * A result is up. Like every panel over the match it waits for the HUD, so on
   * a seat resumed into a match already over it comes well after the ending.
   */
  const resultUp = live && !ashore && phase === MatchPhase.Ended;
  /** The display cannot draw the match (§14). A result needs no water behind it. */
  const undrawn = glFailed && !resultUp;
  /** Cut off from a room once joined: the overlay below says what is left of the seat. */
  const cutOff =
    status === 'reconnecting' || status === 'closed' || (status === 'error' && joinFailed === null);
  /**
   * The notice of that display is up. A result outranks it, and so does being
   * cut off, since a seat cannot be given up on a dead line.
   */
  const unseen = undrawn && !cutOff;
  /**
   * The esc menu is up. Not on the press alone: React draws a key press ahead
   * of a message still waiting its turn, so `Esc` on the heels of the join drew
   * the menu under "Listening…" until the join was drawn too.
   */
  const menuUp = live && menuOpen && !unseen;
  /**
   * While the esc menu is up, or the match goes undrawn, the water cannot hear
   * the keyboard (§9.5). The renderer holds the window-level key listeners, so it
   * is the one that has to stop listening; pointer input dies on the menu's own
   * glass, and the renderer additionally ends any drag a pointer capture would
   * have carried through it. The DOM half goes `inert` so Tab cannot walk under
   * the glass onto a live button — the property rather than the attribute,
   * because React 18 has no boolean `inert`. At mount both refs are still null
   * and both halves start with the flag down, which agrees with its initial
   * state.
   */
  const covered = menuUp || undrawn;
  useEffect(() => {
    rendererRef.current?.setMenuOpen(covered);
    if (underRef.current !== null) underRef.current.inert = covered;
  }, [covered]);

  /**
   * A match that runs in the page ends with it (#2515), where a server would hold
   * the seat through a reload. So while one is under way the browser asks before
   * the page goes (docs/ui-ux.md §14, "Resume").
   */
  const solo = soloPage();
  const endsWithThePage = solo && live && phase === MatchPhase.Playing;
  useEffect(() => {
    if (!endsWithThePage) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [endsWithThePage]);

  /**
   * A result outranks chrome: the menu steps aside as one comes up, so the
   * outcome is seen the moment it exists (§9.5). Off the result, and not off
   * the message that ended the match: a menu opened between the two, as the way
   * out of the wait, stayed over the result and held its buttons inert. Before
   * the paint, so neither is drawn through the other. Esc reopens the menu over
   * the result, in its settled dress.
   */
  useLayoutEffect(() => {
    if (resultUp) setMenuOpen(false);
  }, [resultUp, missionOver]);

  /**
   * The wait, which outlasts the join: the seat and the match's own state come
   * after it, each in a message of its own, and until both are in there is no
   * HUD to stand up and no navy to dress a panel in.
   */
  const waiting = status === 'connecting' || (live && ashore && !readying);
  /**
   * A travelled entry not yet in its room, waiting or refused: the frame the
   * travel ended on, with the HUD detached and the wait or the failure a
   * caption at the foot (§7.6 steps 3 and the failure that interrupts them).
   */
  const held = travelled && (waiting || joinFailed !== null);
  /** This seat's own readiness — what "Again" and "Rematch" toggle. */
  const selfReady = lobby?.players.find((player) => player.sessionId === sessionId)?.ready ?? false;
  /**
   * A skirmish, as against a mission: the room was asked for no mission. Read
   * off the prop rather than off `mission`, which is null in a mission room
   * until its first view arrives.
   */
  const skirmish = missionId === undefined;
  /**
   * Commanders seated, for whether Resign is offered. The goal row counts its
   * own (`seatsPlayed`), since this empties after a result.
   * The roster keeps a commander beaten by the Bastion rule and drops one
   * who walked out, whose resignation already ran — so two seats here means
   * two still standing, and a resignation decides the match (§9.5).
   */
  const seated = lobby?.players.length ?? 0;
  /** A match under way that this commander's leaving would end (§9.5). */
  const leavingDecides = skirmish && phase === MatchPhase.Playing && seated === 2;

  return (
    <div
      // A travelled entry waiting on its room shows the held world and
      // nothing of the HUD (docs/world-map.md §7.6 step 3). Any other shows the
      // water it opens on, and nothing of the HUD either.
      className={
        held ? 'game-root game-root-held' : ashore ? 'game-root game-root-ashore' : 'game-root'
      }
      style={cssVariables(uiScale, palette, commandsX)}
      // A right drag turns the camera in every match (#2370), and it may end over a
      // panel, where Windows asks for the browser's menu as the button comes up. So
      // the menu is held here for a right press that began on the water: a room code
      // or a log entry is still copied by a right click (§9). The mouse event and
      // not the pointer's, which a chord's second button does not send. That second
      // button may be the left one, and it says nothing of where the right began.
      onMouseDownCapture={(event) => {
        if (event.button !== 2 && (event.buttons & 2) !== 0) return;
        turning.current =
          event.button === 2 && (hostRef.current?.contains(event.target as Node) ?? false);
      }}
      onContextMenu={(event) => {
        if (turning.current) event.preventDefault();
        turning.current = false;
      }}
    >
      {/* Everything the esc menu floats over, gathered so one `inert` can
          silence the lot of it while the menu is up (§9.5). The wrapper is
          unpositioned, so the absolute panels inside keep .game-root as
          their containing block. */}
      <DressContext.Provider value={seatFaction === null ? null : dressFor(seatFaction)}>
        <div
          ref={underRef}
          className="game-under"
          // The match's panels and its results wear the seat's navy (§12.5). The
          // ready room names the port's over it, and the esc menu stands outside
          // this wrapper and names its own.
          data-dress={seatFaction === null ? undefined : FACTION_DRESS[seatFaction]}
        >
          {/* The world, then the glass: the conn view renders the water and the
            player's own force; the Pixi canvas over it is transparent and
            draws the HUD and every chart mark through the conn's camera. All
            pointer input lands on the top canvas and is interpreted there. */}
          <div ref={perspectiveHostRef} className="perspective-host" />
          <div ref={glassHostRef} className="glass-host" aria-hidden="true" />
          <div ref={hostRef} className="game-host" />
          {FREE_WATER_CONTROLS && live && !ashore && phase === MatchPhase.Playing && (
            <MovePreviewPanel
              reading={destination}
              onArm={() => rendererRef.current?.armDestination()}
              onPlan={(axis, value) => rendererRef.current?.setDestinationPlan(axis, value)}
              onDepth={(value) => rendererRef.current?.setDestinationDepth(value)}
              onPin={(pinned) => rendererRef.current?.pinDestination(pinned)}
              onQueue={(queued) => rendererRef.current?.queueDestination(queued)}
              onConfirm={() => rendererRef.current?.confirmDestination()}
              onCancel={() => rendererRef.current?.cancelDestination()}
            />
          )}
          {FREE_WATER_CONTROLS && live && !ashore && phase === MatchPhase.Playing && (
            <FlightPanel
              reading={flight}
              onNav={() => rendererRef.current?.toggleNavigation()}
              onHome={() => rendererRef.current?.homeCamera()}
              onStep={(action) => rendererRef.current?.stepFlight(action)}
            />
          )}
          {/* docs/free-water-slice.md §5 and §9: the public decoration's
            disclosure, one line in the bottom-right corner the study leaves
            free, since it runs no mission log. */}
          {FREE_WATER_SLICE && live && !ashore && phase === MatchPhase.Playing && (
            <p className="decorative-life">DECORATIVE LIFE — NO TACTICAL SIGNAL</p>
          )}
          {live && !ashore && <ContactLog entries={log} onFocus={focusOn} />}
          {live && !ashore && mission !== null && (
            <MissionPanel
              view={mission}
              {...(boundSig === null ? {} : { boundSig })}
              {...(clockTick === null ? {} : { tick: clockTick })}
              onFocus={focusOn}
              onCommanderAbility={() => clientRef.current?.commanderAbility()}
            />
          )}
          {live && !ashore && skirmish && <SkirmishOrders seated={rowSeats} harvest={harvest} />}
          {live && !ashore && missionLines.length > 0 && <MissionLog lines={missionLines} />}
          {/* Last of the in-match layer, and that is the whole of its stacking
            rule: nothing here carries a `z-index`, so DOM order is paint order
            (§2's "DOM order stacks them"). Rendered before the panels, the
            lines for the strip's right-hand end — the map name, the clock and
            the contact count — opened *underneath* the contact log and could
            not be read at all, which is three of the eleven readouts not
            explained however reachable their control was.

            It takes nothing from the panels in exchange: the layer is
            `pointer-events: none` and the controls themselves sit inside the
            66 px strip, clear of the log's `top: 74px`. */}
          {live && !ashore && <StripReadouts boxes={readouts} host={hostRef} />}
          {/* A mission has no faction to pick and no readiness to declare — the
          room pins both — so the ready room is not shown at all rather than
          shown empty. */}
          {readying && lobby !== null && (
            <DressContext.Provider value={PORT_DRESS}>
              <Lobby
                mapName={mapName}
                players={lobby.players}
                sessionId={sessionId}
                roomId={joinedRoomId}
                // The server knows the real cap — a map's spawn list is its player
                // count — and refuses a seat past it. This only greys the button.
                // The crater's fight is two people's; the room refuses an AI seat.
                canAddAi={!FREE_WATER_SLICE && lobby.players.length < maxSlots}
                onChooseFaction={chooseFaction}
                onReady={setReady}
                onAddAi={addAi}
                onRemoveAi={removeAi}
                onAiDifficulty={setAiDifficulty}
                onMenu={() => setMenuOpen(true)}
              />
            </DressContext.Provider>
          )}
          {/* A mission concluded and a match resolved are different endings, and
          only one of them is on screen: `MatchResult` reads `winnerSlot`,
          which a mission never sets, so it would report an evacuation as a
          match nobody was left standing in. */}
          {resultUp && missionOver !== null && (
            <MissionResult
              result={missionOver}
              ready={selfReady}
              onAgain={setReady}
              onExitToMenu={exit}
              onRecord={onRecord}
            />
          )}
          {resultUp && missionOver === null && lobby !== null && (
            <MatchResult
              winnerSlot={lobby.winnerSlot}
              winner={lobby.winner}
              players={lobby.players}
              sessionId={sessionId}
              onRematch={setReady}
              onExitToMenu={exit}
            />
          )}
        </div>
      </DressContext.Provider>
      {/* Above everything it made inert. It never coexists with a notice
          below: a signal that is not 'connected' closes the menu and refuses to
          open it, and so does a display that cannot draw the match, while a
          joined player's wait stands aside for it. */}
      {menuUp && (
        // The seat's own glass, as the console's round it; the port's in the
        // ready room, where the seat changes with every card a commander
        // tries (docs/ui-ux.md §12.5, rule 5).
        <DressContext.Provider
          value={
            seatFaction === null || phase === MatchPhase.Lobby ? PORT_DRESS : dressFor(seatFaction)
          }
        >
          <EscMenu
            ended={phase === MatchPhase.Ended}
            onResume={() => setMenuOpen(false)}
            onExit={exit}
            {...(leavingDecides ? { onResign: resign } : {})}
          />
        </DressContext.Provider>
      )}
      {unseen && (
        <NoLight
          seated={live && phase === MatchPhase.Playing}
          decides={leavingDecides}
          onExit={exit}
        />
      )}
      {(!live || (waiting && !menuUp)) && !unseen && (
        // The menu is a player's way out of a wait, so the notice stands aside
        // for it. A travelled entry waiting on its room holds the frame the travel
        // ended on (docs/world-map.md §7.6 step 3): the wait is a caption at
        // the foot, not glass over the world, and so is a refused join. A
        // signal lost once in the room is information and keeps the glass.
        // Every sentence here is the player's, never the operator's: no
        // command, no port, no raw error where the client can say what
        // happened itself (docs/ui-ux.md §14, "When something fails").
        <div className={held ? 'game-overlay game-overlay-held' : 'game-overlay'}>
          <GlassBacking shade small />
          <h2>
            {waiting && 'Listening…'}
            {status === 'reconnecting' && 'Signal lost — re-acquiring'}
            {status === 'error' && (joinFailed === 'refused' ? 'Turned away' : 'No signal')}
            {status === 'closed' && (solo ? 'The match stopped' : 'Connection closed')}
          </h2>
          {status === 'reconnecting' && (
            <p>
              Your fleet is still in the water and still making noise. Holding the slot for up to{' '}
              {LIFECYCLE.RECONNECT_GRACE_S} seconds.
            </p>
          )}
          {status === 'error' && joinFailed === 'unanswered' && (
            <p>
              {solo
                ? 'The match did not load. Your connection may have dropped, or the game may have been updated since you opened this page; nothing you did caused it. Retry reloads the page.'
                : 'The game server is not answering. It may be down or restarting, or your connection may have dropped; nothing you did caused it. Try again.'}
            </p>
          )}
          {status === 'error' && joinFailed === 'refused' && (
            // The client's sentence for the refusal, carrying the room's own
            // reason only when the room wrote one for the player
            // (`refusalSentence`).
            <p>{detail}</p>
          )}
          {status === 'error' && joinFailed === null && (
            // Mid-match, and not one the client can explain, so the room's
            // text stays under it as something to quote in a report.
            <p>The connection to the match failed.</p>
          )}
          {status === 'closed' && (
            <p>
              {solo
                ? 'Something went wrong in the game itself, and this match cannot go on. You can start it again from the port.'
                : 'The room has closed, or the signal was gone too long to hold your seat. The match cannot be rejoined from here.'}
            </p>
          )}
          {detail !== '' && joinFailed === null && <p className="game-overlay-detail">{detail}</p>}
          {status === 'error' && joinFailed !== null ? (
            // Nothing is abandoned: no seat was taken, or a held one that went
            // unanswered keeps its token (#2538). Retry joins the same room
            // again, and Back goes where Return to port would.
            <div className="game-overlay-controls">
              <button type="button" className="game-overlay-back" onClick={retry} autoFocus>
                Retry
              </button>
              <button type="button" className="game-overlay-back" onClick={exit}>
                Back
              </button>
            </div>
          ) : (
            (status === 'error' || status === 'closed') && (
              <button type="button" className="game-overlay-back" onClick={exit}>
                Return to port
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
