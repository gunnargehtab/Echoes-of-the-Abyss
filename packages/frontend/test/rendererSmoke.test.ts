/**
 * The renderer smoke test (#443).
 *
 * `EchoRenderer` and `PerspectiveView` are the two largest files in the client
 * and between them carry the whole of the shipped picture, and until this file
 * neither had a single automated assertion on it — the argument being that
 * both end in a GL context and CI has no GPU. That argument covers *pixels*,
 * which stay the screenshot gates in docs/graphics-standards.md. It never
 * covered the rest: the layer wiring, the HUD build, the snapshot apply, the
 * pooling, the input attach, the teardown. Those are ordinary JavaScript, and
 * this file boots the real classes and holds them to the promises they make.
 *
 * Only the two rasterisers are stand-ins (test/support/headless.ts). Everything
 * else here is the shipped code path, including the vector-art fallback the
 * client runs on before its concept art decodes.
 *
 * Every budget below is asserted on **counted work** — display objects, draw
 * instructions, scene-graph identities — never on a stopwatch, for the reason
 * packages/backend/test/match.test.ts spells out at length: a maximum of a
 * wall-clock sample is the noisiest statistic available on a shared runner,
 * while a count is a property of the algorithm and is the same everywhere.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import {
  CanvasTextMetrics,
  Container,
  Graphics,
  Text,
  type GraphicsPath,
  type TextDropShadow,
} from 'pixi.js';
import {
  Biome,
  CAMERA_FEEL,
  FREE_WATER_OPENING,
  HIGH_GRAPHICS,
  ACTIVE_SONAR,
  DEPTH,
  DRIFT_ROSTER,
  ECHO_MARKS,
  Faction,
  FOLLOW_FLOOR,
  FaunaSpecies,
  HarvestIdleReason,
  LID,
  MOVEMENT,
  MovementHoldReason,
  onTheGround,
  priceOf,
  RefitKind,
  ResolutionTier,
  SIM,
  SelfEventKind,
  StructureKind,
  structureStatsFor,
  type Contact,
  UnitKind,
  type MissionAbility,
  type MissionView,
  ObjectiveStatus,
  type OwnStructure,
  type OwnUnit,
  UNIT_STATS,
  EchoMarkKind,
  type EchoSnapshot,
  CADENCE_PING,
  refitLineTimeS,
  statsFor,
} from '@echoes/shared';
import {
  FOCUS_DRAG_M_PER_PX,
  FOCUS_STEP_M,
  HOME_DOLLY_M,
  HOME_PITCH_DEG,
} from '../src/game/PerspectiveView.ts';
import { swayAt } from '../src/game/cameraSway.ts';
import type { MovePreviewReading } from '../src/game/movePreview.ts';
import type { WorldLook } from '../src/game/tutorialLook.ts';
import { STUDY_SNOW_NEAR_COUNT, SWIM_COVERAGE_DEFINE, waterReachM } from '../src/game/water.ts';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import { readsDisplayVeil, VEIL_SHADE_ATTRIBUTE } from '../src/game/veilShading.ts';
import { VEIL_FLOOR_RGB } from '../src/game/acousticVeil.ts';
import { HIT_PARTICLES_MIN } from '../src/game/hullHit.ts';
import { LIVE_TRACK_MS } from '../src/game/trackFidelity.ts';
import { priceTag, priceWords } from '../src/game/price.ts';
import { SCOPE_RIM, shapeFor, signedDistance } from '../src/game/glassPane.ts';
import { floatingPanels, type PaneRect } from '../src/game/glassLayer.ts';
import { consoleBlocks } from '../src/game/consoleLayout.ts';
import {
  createHost,
  dispatchWindow,
  drawInstructions,
  carryRasterised,
  fireResizeObservers,
  HeadlessApplication,
  HeadlessGL,
  HeadlessWebGLRenderer,
  pumpAnimationFrames,
  textContents,
  textCount,
  textRasterisations,
  textSaying,
  textStyleKeys,
  treeIdentities,
  treeSize,
  windowListenerCount,
  type StubElement,
} from './support/headless.ts';
import {
  cannedMap,
  cannedNodes,
  cannedSnapshot,
  cannedTerrain,
  CELL_M,
  COLS,
  ROWS,
} from './support/cannedMatch.ts';
import { blendOverOpaque } from './support/worldBlend.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';
import {
  collarRadius,
  EchoRenderer,
  SELECTION_GAP_M,
  SILENT_WARN,
  UNIT_SHORT,
  YIELD,
  yieldToCells,
  type PanelRect,
  type RendererCallbacks,
} from '../src/game/EchoRenderer.ts';
import type { ReadoutBox } from '../src/game/readouts.ts';
import { opensLeft } from '../src/game/StripReadouts.tsx';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { rockTopDepthM, seabedDepthAtM } from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';
import { panFor } from '../src/audio/contactVoice.ts';
import { SELF_BANDS, selfMixFor } from '../src/audio/selfNoise.ts';
import { LOCK_GAP_S, type ContactAudioFrame } from '../src/audio/contactMixer.ts';
import type { SelfAudioFrame } from '../src/audio/selfMixer.ts';
import { LampHaloPass } from '../src/game/lampHaloPass.ts';
import { searchlightCount } from '../src/game/searchlights.ts';
import { ROOF_OPEN_OPACITY } from '../src/game/passages.ts';
import { FURNITURE_OUTLINE_ALPHA } from '../src/game/ladder.ts';
import { ONE_HANDED_BINDINGS } from '../src/input/bindings.ts';
import { NO_DECOY_TEXT } from '../src/game/dredge.ts';
import {
  CAPSULE_HEIGHT,
  CAPSULE_PAD,
  CAPSULE_RISE,
  CHROME_UNITS,
  CONSOLE_HEIGHT,
  HINT_CAPSULE_EDGE,
  HINT_LINE_HEIGHT,
  HINT_ROW_UNITS,
  MISSION_LOG_RIGHT,
  MISSION_LOG_WIDTH,
  PANEL_CAP_UNITS,
  READOUT_MIN_WIDTH,
  RIBBON_END,
  RIBBON_LABEL_ROOM,
  RIBBON_LABEL_X,
  RIBBON_PANE_WIDTH,
  RIBBON_PANE_X,
  RIBBON_TOP,
  RIBBON_UNITS,
  RIBBON_WIDTH,
  RIBBON_X,
  STRIP_PANE,
  TOP_BAR_HEIGHT,
} from '../src/game/uiScale.ts';
import { clipSegment } from '../src/game/rimClip.ts';
import { HULL_LENGTH_M } from '../src/game/silhouettes.ts';
import { Match } from '../../backend/src/sim/match.ts';
import { missionMapById } from '../../backend/src/sim/maps/index.ts';
import { missionById } from '../../backend/src/sim/missions/index.ts';
import type { RosterBatches } from '../src/game/rosterBatches.ts';
import { buildTemplate, instantiate } from '../src/game/rosterModels.ts';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lampHaloStatus } from '../src/game/lampHaloStatus.ts';
import { graphicsQualityStatus } from '../src/game/graphicsQuality.ts';
import { AGENT_STIPPLE_LABEL } from '../src/game/faunaAgentStipple.ts';
import {
  FACTION_PALETTE,
  FAUNA_COLOR,
  PALETTE_NAMES,
  PALETTES,
  setActivePalette,
  sigColor,
  TIER_STYLE,
  UI,
} from '../src/game/palette.ts';
import { CHROME, contrast, DRESS, HUD_DRESS, laid } from '../src/game/hudDress.ts';
import { kitFor, type DressKit } from '../src/game/hudDressKit.ts';
import { RING_FAR_ALPHA, RING_NEAR_ALPHA } from '../src/game/scopeSweep.ts';
import {
  BufferAttribute,
  Color,
  type DataTexture,
  FogExp2,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Points,
  ShaderLib,
  ShaderMaterial,
  type Material,
  type Object3D,
  type Scene,
} from 'three';

/** What the shell was told, in the order it was told. */
interface CallbackLog {
  calls: Array<{ name: string; args: unknown[] }>;
  names(): string[];
  first(name: string): unknown[] | undefined;
}

/**
 * A shell that answers every callback and remembers the question. A proxy
 * rather than twenty-five stubs: the interface is a list of notifications with
 * no return values, so there is nothing for a hand-written double to add
 * except a maintenance burden every time one is added.
 */
function recordingShell(): { callbacks: RendererCallbacks; log: CallbackLog } {
  const calls: CallbackLog['calls'] = [];
  const callbacks = new Proxy(
    {},
    {
      get:
        (_target, property) =>
        (...args: unknown[]): void => {
          calls.push({ name: String(property), args });
        },
    }
  ) as RendererCallbacks;
  return {
    callbacks,
    log: {
      calls,
      names: () => calls.map((call) => call.name),
      first: (name) => calls.find((call) => call.name === name)?.args,
    },
  };
}

/**
 * How many pooled symbols each overlay layer is holding, by the layer order
 * the class doc-comment fixes: structures under contacts under own units under
 * ordnance.
 */
function symbolCounts(app: HeadlessApplication): {
  structures: number;
  contacts: number;
  units: number;
  ordnance: number;
} {
  const overlay = app.stage.children[0] as Container;
  const at = (index: number): number => (overlay.children[index] as Container).children.length;
  return { structures: at(3), contacts: at(5), units: at(6), ordnance: at(7) };
}

/**
 * Every visible `Text` the strip drew, in the CSS pixels the readout boxes are
 * reported in.
 *
 * The renderer lays the HUD out in unscaled units and `this.hud` carries §11's
 * scale, so a glyph's on-screen box is its global position and its local extent
 * times that scale. Invisible subtrees are skipped rather than measured: a
 * readout the strip dropped for want of room is not on screen, and a control
 * may sit wherever it was.
 */
function stripGlyphs(
  app: HeadlessApplication,
  scale: number
): Array<{ text: string; x: number; y: number; width: number; height: number }> {
  const found: Array<{ text: string; x: number; y: number; width: number; height: number }> = [];
  const walk = (node: Container): void => {
    for (const child of node.children) {
      if (!child.visible) continue;
      if (child instanceof Text) {
        const at = child.getGlobalPosition();
        if (at.y < TOP_BAR_HEIGHT_PX * scale && child.text.length > 0) {
          found.push({
            text: child.text,
            x: at.x,
            y: at.y,
            width: child.width * scale,
            height: child.height * scale,
          });
        }
      } else {
        walk(child as Container);
      }
    }
  };
  walk(app.stage as unknown as Container);
  return found;
}

/**
 * Where a command-card label is drawn, in the client pixels a press is made
 * in. `paintCommandBar` anchors each label at its cell's centre, so this is
 * the point `pressBarButton` resolves to that cell.
 */
function barLabel(world: { chart: EchoRenderer }, label: string): { x: number; y: number } {
  const found = barNames(world).filter((text) => text.text === label);
  assert.equal(found.length, 1, `${label} is not on the command card exactly once`);
  return found[0]!.getGlobalPosition();
}

/**
 * The names the command card and its tabs show, and no other card's: the
 * production card names yards and hulls too, so a search of the whole HUD
 * finds a yard there whatever the tabs say.
 */
function barNames(world: { chart: EchoRenderer }): Text[] {
  const { barTexts } = world.chart as unknown as { barTexts: Text[] };
  return barTexts.filter((text) => text.visible);
}

/** Is a command-card cell drawn grey, as a cell that is not enabled is? */
function barGrey(app: HeadlessApplication, label: string): boolean {
  const found: Text[] = [];
  const walk = (node: Container): void => {
    for (const child of node.children) {
      if (!child.visible) continue;
      if (child instanceof Text) {
        if (child.text === label) found.push(child);
      } else {
        walk(child as Container);
      }
    }
  };
  walk(app.stage as unknown as Container);
  assert.equal(found.length, 1, `${label} is not on the command card exactly once`);
  // A greyed key's label is its dress's (docs/ui-ux.md §12.5), so the ink is
  // asked of the dress in force rather than restated here.
  return found[0]!.style.fill === kitFor(DRESS.name).keyInk({ active: false, enabled: false });
}

/** `TOP_BAR_HEIGHT` in EchoRenderer, restated so a change to it fails here. */
const TOP_BAR_HEIGHT_PX = 66;

/**
 * The width the glass frames draw the strip at, and the one its whole row of
 * cells is written for (docs/ui-ux.md §12.5, "What stands on the glass"). The
 * canned strip's eleven readouts run past 1,280 px at 100% since its cells took
 * their words (#2182), which the suite below holds at the scales that do it.
 */
const STRIP_WIDTH_PX = 1920;

/**
 * The draw meter's segments, in the CSS pixels the readout boxes are reported
 * in (#757).
 *
 * The one part of the strip that is ink rather than a number: `drawHud` draws
 * the bar as `Graphics` rects, so no walk over `Text` can see it and the test
 * above — box against drawn glyph — is green while the bar prints through a
 * readout. Read off the queued draw instructions, which is this file's own
 * unit of evidence, rather than recomputed from the layout.
 *
 * Found by shape: `SEG` is the bar's own size in HUD units, and nothing else
 * on the strip is drawn at it. A rect of the same size is asserted to be one
 * of a run immediately right of the `DRAW` label before anything is concluded
 * from it, so a stray match cannot pass for the bar.
 */
const SEG = { width: 8, height: 8 };

function drawSegments(
  app: HeadlessApplication,
  scale: number
): Array<{ x: number; y: number; width: number; height: number }> {
  const found: Array<{ x: number; y: number; width: number; height: number }> = [];
  const walk = (node: Container): void => {
    for (const child of node.children) {
      if (!child.visible) continue;
      if (child instanceof Graphics) {
        const at = child.getGlobalPosition();
        for (const instruction of child.context.instructions) {
          if (instruction.action !== 'fill') continue;
          const path = (instruction.data as { path?: GraphicsPath }).path;
          for (const step of path?.instructions ?? []) {
            if (step.action !== 'rect') continue;
            const [x, y, width, height] = step.data as number[];
            if (width !== SEG.width || height !== SEG.height) continue;
            // Scoped by where the rect *is*, the way `stripGlyphs` scopes its
            // glyphs. A local y is a number inside whatever container drew it,
            // so ink far down the HUD has one under 66 as readily as the strip
            // does, and the shape filter above is then the only thing keeping
            // a stray rect out of the collision premise below.
            if (at.y + y! * scale >= TOP_BAR_HEIGHT_PX * scale) continue;
            found.push({
              x: at.x + x! * scale,
              y: at.y + y! * scale,
              width: width * scale,
              height: height * scale,
            });
          }
        }
      }
      walk(child as Container);
    }
  };
  walk(app.stage as unknown as Container);
  return found.sort((a, b) => a.x - b.x);
}

/**
 * A cell's value as drawn: the glyph under its word, in the same column
 * (docs/ui-ux.md §12.5, "What stands on the glass"). `CONTACTS` over `4`
 * stands right-aligned, so the column is read off whichever edge the two
 * share. Null when the word is not on the strip.
 */
function cellValue(
  app: HeadlessApplication,
  scale: number,
  word: string
): { text: string; x: number; y: number; width: number; height: number } | null {
  const glyphs = stripGlyphs(app, scale);
  const label = glyphs.find((glyph) => glyph.text === word);
  if (label === undefined) return null;
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1;
  return (
    glyphs.find(
      (glyph) =>
        glyph !== label &&
        glyph.y > label.y &&
        (near(glyph.x, label.x) || near(glyph.x + glyph.width, label.x + label.width))
    ) ?? null
  );
}

/**
 * Is `text` one of the glyphs `box` answers for? A cell's word and its value,
 * which its spoken name joins (`NODULES 1750`), and for §3's instrument its
 * scale, its second line and the Consortium's legend under that, which §3 and
 * §12.5 make parts of one instrument rather than readouts of their own.
 */
function ownGlyph(box: ReadoutBox, text: string): boolean {
  if (text === box.value) return true;
  if (` ${box.value} `.includes(` ${text} `)) return true;
  return (
    box.key === 'sig' &&
    (/ UNIT/.test(text) || text.startsWith('KLAXON') || ['0', '30', '65'].includes(text))
  );
}

interface Booted {
  chart: EchoRenderer;
  conn: PerspectiveView;
  app: HeadlessApplication;
  gl: HeadlessWebGLRenderer;
  chartHost: StubElement;
  connHost: StubElement;
  log: CallbackLog;
  /** One browser frame: the conn's rAF loop, then the chart's ticker. */
  frame(count?: number): void;
  teardown(): void;
}

/**
 * Boot both painters in the order `GameCanvas` boots them, and feed them the
 * payloads the room sends in the order it sends them. The sequence is the
 * point: a renderer that only works when told about the map before the terrain
 * is a renderer with a latent bug.
 */
async function boot(
  options: {
    webgl?: boolean;
    controlsStudy?: boolean;
    /** The free-water fixture itself, whose orbit opens low behind the fleet. */
    studySlice?: boolean;
    look?: WorldLook;
    gpu?: Partial<Pick<HeadlessGL, 'timer' | 'rendererName'>>;
    /** The hosts' width; the strip's own suite boots at `STRIP_WIDTH_PX`. */
    width?: number;
  } = {}
): Promise<Booted> {
  const gl = new HeadlessWebGLRenderer();
  Object.assign(gl.context, options.gpu);
  const app = new HeadlessApplication();
  const connHost = createHost(options.width ?? 1280, 720);
  const chartHost = createHost(options.width ?? 1280, 720);
  const { callbacks, log } = recordingShell();

  const conn = new PerspectiveView(options.look);
  const mounted = conn.mount(
    connHost as unknown as HTMLElement,
    () => {
      if (options.webgl === false) throw new Error('headless: WebGL unavailable');
      return gl.asRenderer();
    },
    gl.environment
  );
  assert.equal(mounted, options.webgl !== false, 'mount reports whether it got a context');
  conn.setActive(true);

  const chart = new EchoRenderer(
    callbacks,
    app.asApplication(),
    options.controlsStudy ?? false,
    options.studySlice ?? false
  );
  await chart.init(chartHost as unknown as HTMLElement);
  chart.setConn(conn);

  const terrain = cannedTerrain();
  chart.setTerrain(terrain);
  conn.setTerrain(terrain);
  chart.setMap(cannedMap());
  chart.setNodes(cannedNodes());
  chart.setIdentity(0, Faction.Bathyarch);
  conn.setIdentity(0, Faction.Bathyarch);

  const snapshot = cannedSnapshot();
  chart.applySnapshot(snapshot);
  conn.applySnapshot(snapshot);

  return {
    chart,
    conn,
    app,
    gl,
    chartHost,
    connHost,
    log,
    frame: (count = 1) => {
      for (let i = 0; i < count; i++) {
        pumpAnimationFrames();
        app.frame();
      }
    },
    teardown: () => {
      chart.destroy();
      conn.destroy();
    },
  };
}

/**
 * The probes every test below reads the HUD through, held to the one promise
 * that separates them (#826): a budget counts every label the client pays
 * for, and a contract quotes only the ones on the glass. Hand-built rather
 * than booted, so a failure here is the probe's and not the renderer's.
 */
describe('free-water camera integration', () => {
  it('never turns a stored Enter NAV binding into preview confirmation', async () => {
    const world = await boot({ controlsStudy: true });
    const nav = () =>
      (
        world.log.calls.filter((call) => call.name === 'onFlight').at(-1)?.args[0] as {
          navigating: boolean;
        }
      ).navigating;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.chart.setBindings({ ...ONE_HANDED_BINDINGS, toggleNav: 'Enter' });
      world.chart.armDestination();
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.setDestinationDepth(900);
      world.chart.pinDestination(true);
      dispatchWindow('keydown', { code: 'Enter' });
      assert.equal(nav(), true);
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      dispatchWindow('keydown', { code: 'Enter' });
      assert.equal(nav(), false);
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      dispatchWindow('keydown', {
        code: 'Enter',
        target: { closest: (selector: string) => (selector.includes('input') ? {} : null) },
      });
      assert.equal(
        world.log.calls.filter((call) => call.name === 'onMoveOrder').length,
        1,
        'a focused depth field still owns explicit confirmation'
      );
    } finally {
      world.teardown();
    }
  });
  it('uses the north-up scope without moving the camera and keeps queueing separate from Shift-wheel', async () => {
    const world = await boot({ controlsStudy: true });
    const reading = () =>
      world.log.calls.filter((call) => call.name === 'onDestination').at(-1)
        ?.args[0] as MovePreviewReading | null;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      world.chart.armDestination();
      const before = world.conn.frame;
      const scope = (
        world.chart as unknown as {
          minimapRect(): { x: number; y: number; size: number };
        }
      ).minimapRect();
      const press = {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: scope.x + scope.size / 2,
        clientY: scope.y + scope.size / 2,
      };
      world.app.canvas.dispatch('pointerdown', press);
      world.app.canvas.dispatch('pointerup', { ...press, buttons: 0 });
      assert.ok(Math.abs(reading()!.point!.x - 2000) < 1e-6);
      assert.ok(Math.abs(reading()!.point!.y - 2000) < 1e-6);
      assert.equal(reading()!.pinned, true);
      const depth = reading()!.depthM;
      world.app.canvas.dispatch('wheel', { deltaY: 0, deltaX: -1, shiftKey: true });
      assert.equal(reading()!.depthM, depth - DEPTH.CONTROL_STEP_M);
      assert.equal(reading()!.queued, false);
      assert.deepEqual(world.conn.frame, before);
      const engage = barLabel(world, 'ENGAGE');
      world.app.canvas.dispatch('pointerdown', { ...press, clientX: engage.x, clientY: engage.y });
      assert.equal(reading(), null, 'a command-card mode replaces the preview too');
      assert.equal(world.log.names().includes('onMoveOrder'), false);
    } finally {
      world.teardown();
    }
  });

  it('pins an independent destination, keeps it through camera motion, and confirms one fixed move', async () => {
    const world = await boot({ controlsStudy: true });
    const reading = () =>
      world.log.calls.filter((call) => call.name === 'onDestination').at(-1)
        ?.args[0] as MovePreviewReading | null;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.chart.armDestination();
      assert.ok(reading());
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.pinDestination(true);
      world.chart.setDestinationDepth(900);
      world.chart.queueDestination(true);
      const pinned = structuredClone(reading());
      world.chart.toggleNavigation();
      world.chart.stepFlight('rollLeft');
      world.chart.stepFlight('flyRight');
      // NAV takes the keys, never the mouse (docs/free-camera.md §4, decision
      // 4): Enter is NAV's while it is latched, so it confirms nothing.
      dispatchWindow('keydown', { code: 'Enter', target: { closest: () => null } });
      assert.equal(world.log.names().includes('onMoveOrder'), false, 'NAV owns Enter');
      dispatchWindow('keydown', { code: 'Escape' });
      assert.deepEqual(reading(), pinned, 'leaving NAV preserves preview and depth');
      world.app.canvas.dispatch('wheel', { deltaY: 1, shiftKey: true });
      assert.equal(reading()!.depthM, 1050);
      assert.equal(reading()!.queued, true);
      dispatchWindow('keydown', { code: 'Enter', target: { closest: () => null } });
      world.chart.confirmDestination();
      const commands = world.log.calls.filter((call) => call.name === 'onMoveOrder');
      assert.equal(commands.length, 1);
      assert.deepEqual(commands[0]!.args, [pinned!.unitIds, 2000, 2000, true, 1050, true]);
      assert.equal(reading(), null);
    } finally {
      world.teardown();
    }
  });

  it('uses canonical flight scale and carries snow with the eye, not the recovery focus', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      world.conn.setReducedMotion(true);
      let first: typeof world.conn.eyePosition | undefined;
      for (const distance of [1000, 18000]) {
        world.chart.homeCamera();
        world.conn.focusWorld(2000, 2000, distance);
        world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
        world.frame();
        world.chart.toggleNavigation();
        world.frame();
        if (first === undefined) first = world.conn.eyePosition;
        else assert.deepEqual(world.conn.eyePosition, first);
        assert.equal(
          world.conn.hullDrawScale(),
          1,
          'saved survey dolly must not enlarge flight hulls'
        );
      }
      world.conn.flyLocal(600, 0, 0);
      world.frame();
      const { snow } = world.conn as unknown as { snow: import('../src/game/water.ts').MarineSnow };
      assert.ok(snow.points.material instanceof ShaderMaterial);
      const anchor = snow.points.material.uniforms.uFocus!.value;
      assert.equal(anchor.x, world.conn.eyePosition.x);
      assert.equal(anchor.y, world.conn.eyePosition.y);
    } finally {
      world.teardown();
    }
  });

  it('refuses invalid preview rays, solids and depths without issuing or clamping an order', async () => {
    const world = await boot({ controlsStudy: true });
    const reading = () =>
      world.log.calls.filter((call) => call.name === 'onDestination').at(-1)
        ?.args[0] as MovePreviewReading | null;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.chart.armDestination();
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.pinDestination(true);
      world.chart.setDestinationDepth(3100);
      world.chart.confirmDestination();
      assert.equal(reading()!.depthM, 3100);
      assert.equal(reading()!.reason, 'DEPTH OUTSIDE WATER INTERVAL');
      const terrain = cannedTerrain();
      terrain.ceiling.fill(500);
      terrain.floor.fill(500);
      world.chart.setTerrain(terrain);
      world.chart.setDestinationDepth(500);
      world.chart.confirmDestination();
      assert.equal(reading()!.reason, 'NO WATER COLUMN');
      world.chart.setTerrain(cannedTerrain());
      world.chart.pinDestination(false);
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      world.chart.toggleNavigation();
      assert.notEqual(world.conn.pickPlane(640, 360, 500), null, 'forward control reaches water');
      const horizonTurn = (HOME_PITCH_DEG * Math.PI) / 180;
      world.conn.turnFlight(0, horizonTurn, 0);
      const camera = (world.conn as unknown as { camera: import('three').PerspectiveCamera })
        .camera;
      const direction = camera.getWorldDirection(new (await import('three')).Vector3());
      assert.ok(Math.abs(direction.y) < 1e-10, 'the centre ray is parallel to the depth plane');
      assert.equal(world.conn.pickPlane(640, 360, 500), null);
      world.app.canvas.dispatch('pointermove', { clientX: 640, clientY: 360, buttons: 0 });
      assert.equal(reading()!.reason, 'NO WATER TARGET');
      world.chart.confirmDestination();
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      world.conn.turnFlight(0, Math.PI - horizonTurn, 0);
      world.app.canvas.dispatch('pointermove', { clientX: 640, clientY: 360, buttons: 0 });
      assert.equal(reading()!.reason, 'NO WATER TARGET');
      world.chart.confirmDestination();
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      // Escape's chain (docs/free-water-slice.md §6): NAV first, keeping the
      // preview, then the preview, even from an input.
      dispatchWindow('keydown', { code: 'Escape', target: { closest: () => ({}) } });
      assert.equal(reading()!.reason, 'NO WATER TARGET', 'leaving NAV keeps the preview');
      dispatchWindow('keydown', { code: 'Escape', target: { closest: () => ({}) } });
      assert.equal(reading(), null, 'Escape owns preview even from an input');
      assert.equal(world.log.names().includes('onOpenMenu'), false);
    } finally {
      world.teardown();
    }
  });

  it('keeps MENU clickable in NAV and releases held camera movement immediately', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 1000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      world.frame();
      world.chart.toggleNavigation();
      dispatchWindow('keydown', { code: 'KeyA' });
      now += 100;
      world.frame();
      const { barButtons } = world.chart as unknown as {
        barButtons: { label: string; x: number; y: number; w: number; h: number }[];
      };
      const menu = barButtons.find((button) => button.label === 'MENU');
      assert.ok(menu);
      world.app.canvas.dispatch('pointerdown', {
        button: 0,
        clientX: menu.x + menu.w / 2,
        clientY: menu.y + menu.h / 2,
        pointerId: 1,
      });
      assert.ok(world.log.names().includes('onOpenMenu'));
      const eye = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, eye);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('flies all local axes, crosses poles, rolls, picks through the shared camera and recovers Home', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      const saved = world.conn.frame;
      world.chart.toggleNavigation();
      assert.equal(world.conn.flying, true);
      const camera = (world.conn as unknown as { camera: import('three').PerspectiveCamera })
        .camera;
      const initialQ = camera.quaternion.clone();
      for (const [x, y, z] of [
        [10, 0, 0],
        [0, 10, 0],
        [0, 0, 10],
      ]) {
        const before = camera.position.clone();
        const expected = new (await import('three')).Vector3(x, y, -z).applyQuaternion(
          camera.quaternion
        );
        world.conn.flyLocal(x!, y!, z!);
        assert.ok(camera.position.clone().sub(before).distanceTo(expected) < 1e-6);
      }
      world.conn.turnFlight(0, 0, Math.PI);
      assert.equal(world.conn.flightReading().inverted, true);
      const eye = world.conn.eyePosition;
      const target = camera.position
        .clone()
        .add(new (await import('three')).Vector3(0, 0, -100).applyQuaternion(camera.quaternion));
      const p = world.conn.projectPoint(target.x, target.z, -target.y / 0.22);
      assert.ok(p.visible && Math.abs(p.x - 640) < 1e-5 && Math.abs(p.y - 360) < 1e-5);
      const picked = world.conn.pickPlane(p.x, p.y, -target.y / 0.22);
      assert.ok(picked !== null && Math.hypot(picked.x - target.x, picked.y - target.z) < 1e-5);
      const behind = camera.position.clone().sub(target.clone().sub(camera.position));
      assert.equal(world.conn.projectPoint(behind.x, behind.z, -behind.y / 0.22).visible, false);
      // Move from the initial downward gaze through both vertical poles.
      for (let i = 0; i < 360; i++) {
        world.conn.turnFlight(0, Math.PI / 180, 0);
        assert.ok(camera.quaternion.toArray().every(Number.isFinite));
        assert.deepEqual(world.conn.eyePosition, eye, 'rotation does not translate');
        for (const corner of world.conn.groundQuad()) {
          assert.ok(Number.isFinite(corner.x) && Number.isFinite(corner.y));
          assert.ok(corner.x >= -1e-6 && corner.x <= 4000 + 1e-6);
        }
      }
      world.conn.turnFlight(0, 0, Math.PI);
      assert.ok(camera.quaternion.angleTo(initialQ) < 1e-6, 'full roll restores orientation');
      world.conn.turnFlight(0, (55 * Math.PI) / 180 + Math.PI / 2, 0);
      assert.equal(
        world.conn.flightReading().bearingDeg,
        null,
        'vertical is not a fabricated north'
      );
      assert.deepEqual(world.conn.groundQuad(), [], 'upward gaze has no ground footprint');
      assert.equal(world.conn.pickPlane(640, 360, 2500), null, 'behind-plane pick refused');
      world.chart.homeCamera();
      assert.equal(world.conn.flying, false);
      assert.equal(world.conn.frame.yawDeg, 0);
      assert.equal(world.conn.frame.pitchDeg, HOME_PITCH_DEG);
      assert.equal(world.conn.frame.distanceM, saved.distanceM);
      assert.equal(world.conn.frame.xM, saved.xM);
    } finally {
      world.teardown();
    }
  });

  it('owns NAV keys and gestures, clears holds on blur/menu, and preserves fleet shortcuts outside NAV', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 1000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      world.log.calls.length = 0;
      dispatchWindow('keydown', { code: 'F9' });
      dispatchWindow('keydown', { code: 'KeyW' });
      const before = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.notDeepEqual(world.conn.eyePosition, before);
      world.app.canvas.dispatch('pointerdown', {
        button: 2,
        buttons: 2,
        clientX: 640,
        clientY: 360,
        pointerId: 1,
      });
      dispatchWindow('keydown', { code: 'Escape' });
      world.app.canvas.dispatch('pointerup', {
        button: 2,
        buttons: 0,
        clientX: 640,
        clientY: 360,
        pointerId: 1,
      });
      assert.ok(!world.log.names().some((name) => /Order$|onDepthOffset|onOpenMenu/.test(name)));
      const left = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, left, 'release does not resume a held key');
      dispatchWindow('keydown', { code: 'KeyS' });
      assert.ok(world.log.names().includes('onDepthOffset'), 'S is fleet Rise outside NAV');
      dispatchWindow('keydown', { code: 'F9' });
      dispatchWindow('keydown', { code: 'KeyA' });
      dispatchWindow('blur', {});
      const blurred = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, blurred);
      dispatchWindow('keydown', { code: 'KeyA' });
      world.chart.setMenuOpen(true);
      assert.equal(world.conn.flying, false, 'the menu leaves NAV, and flight with it');
      const menued = world.conn.eyePosition;
      world.chart.setMenuOpen(false);
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, menued, 'menu never resumes motion');
      world.chart.toggleNavigation();
      const focusedButton = { closest: () => ({}) };
      dispatchWindow('keydown', { code: 'Escape', target: focusedButton });
      dispatchWindow('keydown', { code: 'Home', target: focusedButton });
      assert.equal(world.conn.flying, false);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('selects and queues orders through a rolled view in NAV, refusing a sky pick', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      const hull = cannedSnapshot().units[0]!;
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(hull.x, hull.y, 100);
      world.conn.raiseFocusBy(world.conn.focusDepth() - hull.depth);
      // NAV is the one way into flight, and it takes the keys but not the
      // mouse (docs/free-camera.md §4, decision 4), so the clicks below land.
      world.chart.toggleNavigation();
      world.conn.turnFlight(0, 0, Math.PI);
      world.frame();
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      assert.ok(at.visible);
      const click = (button: number, x: number, y: number, shiftKey = false) => {
        for (const type of ['pointerdown', 'pointerup']) {
          world.app.canvas.dispatch(type, {
            button,
            clientX: x,
            clientY: y,
            shiftKey,
            pointerId: 1,
            pointerType: 'mouse',
          });
        }
      };
      click(0, at.x, at.y);
      click(2, at.x + 120, at.y + 40, true);
      const order = world.log.first('onMoveOrder');
      assert.ok(order, `rolled order missing: ${world.log.names()}`);
      assert.deepEqual(order[0], [hull.id]);
      assert.equal(order[3], true, 'queue survives the rolled projection');
      world.log.calls.length = 0;
      world.conn.turnFlight(0, -Math.PI, 0);
      click(2, 640, 360);
      world.frame();
      assert.equal(world.log.first('onMoveOrder'), undefined);
      assert.ok(textContents(world.app.stage).some((text) => text.includes('NO WATER TARGET')));
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/free-camera.md §4, "The study's camera feel" (#1775), through the real
 * classes: steps ease and arrive, drags keep up with the hand and coast when
 * let go moving, a right drag orbits, a double-click follows, reduced motion
 * takes the motion out, and leaving NAV glides home to the orbit it left.
 */
describe("the free-water study's camera feel (#1775)", () => {
  /** Count of orders of any kind the shell was asked to send. */
  const orders = (world: Booted) => world.log.names().filter((name) => /Order$/.test(name)).length;
  /** The selected hulls' ids, off the renderer's own selection. */
  const selection = (world: Booted) =>
    (world.chart as unknown as { selectedUnits(): Array<{ id: number }> })
      .selectedUnits()
      .map((unit) => unit.id);
  const press = (world: Booted, type: string, button: number, x: number, y: number) => {
    const buttons = type === 'pointerup' ? 0 : button === 1 ? 4 : button === 2 ? 2 : 1;
    world.app.canvas.dispatch(type, { button, buttons, clientX: x, clientY: y, pointerId: 1 });
  };

  it('eases a wheel notch in the study and arrives exactly, and keeps it instant elsewhere', async () => {
    for (const study of [true, false]) {
      const world = await boot({ controlsStudy: study });
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      try {
        world.frame();
        const before = world.conn.frame.distanceM;
        world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 640, clientY: 360 });
        const goal = before / 1.1;
        if (!study) {
          assert.ok(Math.abs(world.conn.frame.distanceM - goal) < 1e-6, 'a cut outside the study');
          continue;
        }
        assert.equal(world.conn.frame.distanceM, before, 'the notch moves where the dolly goes');
        const steps: number[] = [];
        let last = before;
        for (let i = 0; i < 120; i++) {
          now += 16;
          world.frame();
          assert.ok(world.conn.frame.distanceM >= goal - 1e-9, 'closing, never overshooting');
          steps.push(last - world.conn.frame.distanceM);
          last = world.conn.frame.distanceM;
        }
        assert.ok(Math.abs(last - goal) < 1e-6, `arrives: ${last} of ${goal}`);
        assert.ok(steps[0]! > 0 && steps[0]! < (before - goal) / 2, 'eased, not cut');
        assert.ok(
          steps.every((step) => step >= 0),
          'never backing away'
        );
        assert.equal(steps.at(-1), 0, 'and then still: a settled ease repaints nothing (#1032)');
      } finally {
        clock.mock.restore();
        world.teardown();
      }
    }
  });

  it('keeps a middle drag under the hand, coasts it let go moving, and not held still', async () => {
    for (const still of [false, true]) {
      const world = await boot({ controlsStudy: true });
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      try {
        world.frame();
        const start = world.conn.frame.xM;
        press(world, 'pointerdown', 1, 600, 360);
        for (let i = 1; i <= 5; i++) {
          now += 16;
          press(world, 'pointermove', 1, 600 + i * 8, 360);
        }
        const held = world.conn.frame.xM;
        assert.notEqual(held, start, 'the drag moved the camera before any frame (rule 1)');
        if (still) now += CAMERA_FEEL.COAST_STILL_MS + 20;
        press(world, 'pointerup', 1, 640, 360);
        for (let i = 0; i < 120; i++) {
          now += 16;
          world.frame();
        }
        const rest = world.conn.frame.xM;
        if (still) assert.equal(rest, held, 'held still before the release: no coast');
        else {
          assert.ok(
            Math.sign(rest - held) === Math.sign(held - start) && rest !== held,
            'the release carried on the way the hand was going (rule 2)'
          );
          now += 16;
          world.frame();
          assert.equal(world.conn.frame.xM, rest, 'and the water stopped it');
        }
      } finally {
        clock.mock.restore();
        world.teardown();
      }
    }
  });

  it('orbits on a right drag past the slop in the study, and still orders on a right click', async () => {
    for (const study of [true, false]) {
      const world = await boot({ controlsStudy: study });
      try {
        dispatchWindow('keydown', { code: 'Digit0' });
        world.frame();
        const yaw = world.conn.frame.yawDeg;
        press(world, 'pointerdown', 2, 640, 360);
        press(world, 'pointermove', 2, 700, 360);
        press(world, 'pointerup', 2, 700, 360);
        if (study) {
          assert.notEqual(world.conn.frame.yawDeg, yaw, 'the drag turned the camera');
          assert.equal(orders(world), 0, 'and gave no order');
        } else {
          assert.equal(world.conn.frame.yawDeg, yaw, 'outside the study a right drag never turns');
          assert.equal(orders(world), 1, 'it orders at the press point, as it always has');
        }
        const before = orders(world);
        const turned = world.conn.frame.yawDeg;
        press(world, 'pointerdown', 2, 640, 360);
        press(world, 'pointermove', 2, 643, 362);
        press(world, 'pointerup', 2, 643, 362);
        assert.equal(orders(world), before + 1, 'inside the slop a right press is still the click');
        assert.equal(world.conn.frame.yawDeg, turned);
      } finally {
        world.teardown();
      }
    }
  });

  it('follows a double-clicked hull at its depth through its moves, until a pan lets go', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      const snapshot = cannedSnapshot();
      const [hull, ...rest] = snapshot.units;
      world.conn.focusWorld(hull!.x + 150, hull!.y + 150, 1200);
      world.frame();
      const at = world.conn.projectPoint(hull!.x, hull!.y, hull!.depth);
      assert.ok(at.visible);
      // A double-click: two clicks inside DOUBLE_CLICK_MS.
      for (let click = 0; click < 2; click++) {
        press(world, 'pointerdown', 0, at.x, at.y);
        press(world, 'pointerup', 0, at.x, at.y);
        now += 100;
      }
      assert.deepEqual(world.conn.following, [hull!.id]);
      assert.ok(selection(world).includes(hull!.id), 'and selected');
      // Orders read the hull's depth from the double-click on, before the
      // glide has carried the picture there (decision 5).
      assert.equal(world.conn.focusDepth(), hull!.depth, 'the click plane is at once the hull');
      const mid: number[] = [];
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
        mid.push(world.conn.frame.xM);
      }
      assert.ok(mid[0]! > hull!.x && mid[0]! < hull!.x + 150, 'glided there, not cut (rule 4)');
      assert.ok(Math.abs(world.conn.frame.xM - hull!.x) < 1e-6);
      assert.ok(Math.abs(world.conn.frame.yM - hull!.y) < 1e-6);
      assert.ok(Math.abs(world.conn.focusDepth() - hull!.depth) < 1e-6, 'at its depth');

      const moved = { ...hull!, x: hull!.x + 200, y: hull!.y + 100, depth: hull!.depth + 150 };
      const next = { ...cannedSnapshot(snapshot.tick + 1), units: [moved, ...rest] };
      world.conn.applySnapshot(next);
      world.chart.applySnapshot(next);
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
        // Every frame of the glide between ticks, not just its end: the goal
        // is the hull where it is drawn, and the focus is held on it exactly.
        const goal = world.conn.feelReading!.goal;
        assert.equal(world.conn.frame.xM, goal.x, `held on the drawn hull at ${t} ms`);
        assert.equal(world.conn.frame.yM, goal.z);
      }
      assert.ok(Math.abs(world.conn.frame.xM - moved.x) < 1e-6, 'the focus moved with the hull');
      assert.ok(Math.abs(world.conn.focusDepth() - moved.depth) < 1e-6, 'and dived with it');

      // The wheel dollies toward the hull, not the cursor, and keeps it.
      const dolly = world.conn.frame.distanceM;
      world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 100, clientY: 100 });
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
      }
      assert.ok(Math.abs(world.conn.frame.distanceM - dolly / 1.1) < 1e-6, 'zoomed in');
      assert.ok(Math.abs(world.conn.frame.xM - moved.x) < 1e-6, 'toward the hull, not the cursor');
      assert.deepEqual(world.conn.following, [hull!.id], 'and still following');

      world.conn.orbitBy(40, 0);
      assert.deepEqual(world.conn.following, [hull!.id], 'turning about it keeps the follow');
      world.conn.panBy(30, 0);
      assert.deepEqual(world.conn.following, [], 'a pan lets go');

      // Followed again, it leaves the snapshot, sunk or carried: the follow ends.
      world.conn.follow([hull!.id]);
      assert.deepEqual(world.conn.following, [hull!.id]);
      const gone = { ...cannedSnapshot(snapshot.tick + 2), units: rest };
      world.conn.applySnapshot(gone);
      world.chart.applySnapshot(gone);
      now += 50;
      world.frame();
      assert.deepEqual(world.conn.following, [], 'the hull left the snapshot');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('lands an order where the focus depth is going, not where the picture has got to', async () => {
    // docs/free-camera.md §4, decision 5: a click in the window an ease takes
    // lands at the depth the hand set.
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const probe = () =>
      (
        globalThis as unknown as {
          window: { __perspectiveProbe: () => { focus: { depthM: number } } };
        }
      ).window.__perspectiveProbe();
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.conn.focusWorld(2000, 2000, 1200);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 600);
      world.frame();
      world.app.canvas.dispatch('wheel', {
        deltaY: -1,
        shiftKey: true,
        clientX: 640,
        clientY: 360,
      });
      now += 16;
      world.frame();
      assert.ok(probe().focus.depthM > 500, `the picture is on its way: ${probe().focus.depthM} m`);
      assert.equal(world.conn.focusDepth(), 450, "the ribbon's tick reads where it is going");
      press(world, 'pointerdown', 2, 640, 300);
      press(world, 'pointerup', 2, 640, 300);
      const order = world.log.calls.filter((call) => call.name === 'onMoveOrder').at(-1);
      assert.ok(order, `no move order: ${world.log.names()}`);
      assert.equal(order.args[4], 450, "the order lands at the notch's depth");
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('follows a control group recalled twice', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(world.conn.following, [], 'one recall selects');
      dispatchWindow('keydown', { code: 'Digit1' });
      const hulls = selection(world).sort();
      assert.ok(hulls.length > 1);
      assert.deepEqual([...world.conn.following].sort(), hulls, 'two follow the group');
    } finally {
      world.teardown();
    }
  });

  it('glides on a scope press that wobbles inside the click slop, and scrubs past it', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.frame();
      const scope = (
        world.chart as unknown as { minimapRect(): { x: number; y: number; size: number } }
      ).minimapRect();
      const at = { x: scope.x + scope.size * 0.25, y: scope.y + scope.size * 0.25 };
      const toWorld = (px: number) => ((px - scope.x) * 4000) / scope.size;
      const before = world.conn.frame.xM;
      press(world, 'pointerdown', 0, at.x, at.y);
      press(world, 'pointermove', 0, at.x + 2, at.y);
      // Inside the slop the wobble is not a scrub: nothing has cut the focus
      // to the pointer, and the glide still runs to the point pressed.
      assert.equal(world.conn.frame.xM, before, 'no cut to the wobble');
      assert.ok(
        Math.abs(world.conn.feelReading!.goal.x - toWorld(at.x)) < 1e-6,
        'gliding to the press'
      );
      press(world, 'pointerup', 0, at.x + 2, at.y);
      assert.equal(world.conn.feelReading!.gliding, true, 'a 2 px wobble is still a press');
      now += 100;
      world.frame();
      const mid = world.conn.frame.xM;
      const goal = toWorld(at.x);
      assert.ok(
        (mid - before) * (goal - before) > 0 && Math.abs(mid - before) < Math.abs(goal - before),
        `between the two points: ${before} → ${mid} → ${goal}`
      );
      // Past the slop it is a scrub, and the focus goes under the hand at once.
      press(world, 'pointerdown', 0, at.x, at.y);
      press(world, 'pointermove', 0, at.x + 20, at.y);
      assert.ok(Math.abs(world.conn.frame.xM - toWorld(at.x + 20)) < 1e-6, 'under the hand');
      press(world, 'pointerup', 0, at.x + 20, at.y);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('glides to a group of structures recalled twice, which has no hull to follow', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      const bastion = cannedSnapshot().structures[0]!;
      world.conn.focusWorld(bastion.x + 400, bastion.y + 400, 1500);
      world.frame();
      const at = world.conn.projectPoint(bastion.x, bastion.y, bastion.depth);
      assert.ok(at.visible);
      press(world, 'pointerdown', 0, at.x, at.y);
      press(world, 'pointerup', 0, at.x, at.y);
      assert.deepEqual(
        [...(world.chart as unknown as { selected: Set<number> }).selected],
        [bastion.id]
      );
      dispatchWindow('keydown', { code: 'Digit2', ctrlKey: true });
      dispatchWindow('keydown', { code: 'Digit2' });
      dispatchWindow('keydown', { code: 'Digit2' });
      assert.deepEqual(world.conn.following, [], 'a structure is not followed');
      assert.equal(world.conn.feelReading!.gliding, true, 'it is glided to, not cut to');
      assert.equal(world.conn.feelReading!.goal.x, bastion.x);
    } finally {
      world.teardown();
    }
  });

  it('keeps every input and takes the motion out under reduced motion', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.setReducedMotion(true);
      world.frame();
      const before = world.conn.frame.distanceM;
      world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 640, clientY: 360 });
      assert.ok(
        Math.abs(world.conn.frame.distanceM - before / 1.1) < 1e-6,
        'a step arrives at once'
      );
      world.conn.orbitBy(120, -60);
      world.conn.home();
      assert.equal(world.conn.frame.yawDeg, 0, 'Home cuts');
      assert.equal(world.conn.frame.pitchDeg, HOME_PITCH_DEG);
      press(world, 'pointerdown', 1, 600, 360);
      for (let i = 1; i <= 5; i++) {
        now += 16;
        press(world, 'pointermove', 1, 600 + i * 8, 360);
      }
      press(world, 'pointerup', 1, 640, 360);
      const released = world.conn.frame.xM;
      for (let i = 0; i < 10; i++) {
        now += 16;
        world.frame();
      }
      assert.equal(world.conn.frame.xM, released, 'nothing coasts');
      const hull = cannedSnapshot().units[0]!;
      world.conn.follow([hull.id]);
      assert.ok(Math.abs(world.conn.frame.xM - hull.x) < 1e-6, 'a followed hull is held at once');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('glides from the flight eye back to the orbit NAV left, and NAV still takes clicks', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      // Selected before NAV, which suspends fleet keys, the army's `0` among them.
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      const orbit = world.conn.frame;
      const orbitEye = world.conn.eyePosition;
      world.chart.toggleNavigation();
      world.conn.flyLocal(0, 0, 400);
      // Entering glides too: the orbit's eye stood out of the water, which
      // flight cannot keep, so it starts where the orbit drew it and arrives.
      const entered = world.conn.eyePosition;
      assert.ok(
        Math.hypot(entered.x - orbitEye.x, entered.y - orbitEye.y) < 10,
        'entry leaves from the orbit eye'
      );
      for (let t = 0; t <= CAMERA_FEEL.GLIDE_S * 1000 + 100; t += 50) {
        now += 50;
        world.frame();
      }
      const flightEye = world.conn.eyePosition;
      const apart = Math.hypot(flightEye.x - orbitEye.x, flightEye.y - orbitEye.y);
      assert.ok(apart > 300, 'flight carried the eye away');

      // NAV takes the keys, never the mouse (decision 4): the preview's
      // CONFIRM, a mouse route, still commands while it is latched.
      world.chart.armDestination();
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.pinDestination(true);
      world.chart.setDestinationDepth(900);
      world.chart.confirmDestination();
      assert.equal(world.log.calls.filter((call) => call.name === 'onMoveOrder').length, 1);

      world.chart.toggleNavigation();
      assert.equal(world.conn.flying, false);
      const away = (eye: { x: number; y: number }) =>
        Math.hypot(eye.x - orbitEye.x, eye.y - orbitEye.y);
      // Sway translates the eye a few metres either way; the flight was 400 m off.
      assert.ok(away(world.conn.eyePosition) > apart - 10, 'it leaves from the flight eye');
      const trail: number[] = [];
      for (let t = 0; t <= CAMERA_FEEL.GLIDE_S * 1000 + 100; t += 50) {
        now += 50;
        world.frame();
        trail.push(away(world.conn.eyePosition));
      }
      assert.ok(trail[1]! < apart && trail[1]! > 10, 'partway: neither there nor cut');
      assert.ok(trail.at(-1)! < 10, 'and home on the orbit it left');
      assert.deepEqual(world.conn.frame, orbit, "the orbit's own pose was kept for it");
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });
});

describe('renderer smoke test: the scene-graph probes', () => {
  it('quotes the labels that are drawn, and counts the ones that are not', () => {
    const stage = new Container();
    const drawn = new Text({ text: 'DRAWN' });
    // A pooled label the strip has retired: `drawCommandBar` leaves the last
    // string on it, which is what made it answer for a live one.
    const retired = new Text({ text: 'RETIRED' });
    retired.visible = false;
    // And a label that is visible itself, inside a panel that is not. Pixi's
    // render pass stops at the panel, so the walk has to as well.
    const closedPanel = new Container();
    closedPanel.visible = false;
    closedPanel.addChild(new Text({ text: 'INSIDE A CLOSED PANEL' }));
    stage.addChild(drawn, retired, closedPanel);

    assert.deepEqual(textContents(stage), ['DRAWN']);
    assert.equal(textSaying(stage, 'RETIRED'), null, 'a retired label answered for a live one');
    assert.equal(
      textSaying(stage, 'INSIDE A CLOSED PANEL'),
      null,
      'a label in a closed panel answered — the walk did not stop at the panel'
    );

    // The counters deliberately disagree with the quote above. A retired
    // label still holds its texture whether or not the strip draws it, so a
    // budget that stopped counting it would be understating what is spent.
    assert.equal(textCount(stage), 3, 'the label budget stopped counting what it still pays for');
    assert.equal(treeSize(stage), 5, 'the tree probe stopped seeing a node that is still there');
  });

  it('bills a repaint only while the label is on the glass, and once when it returns', () => {
    // The clock was the live instance of this (#846): `EchoRenderer.drawHud`
    // stamped `clockLabel.text` every frame and then hid the clock when the
    // top strip was too narrow for it. Since #857 a dropped clock keeps its
    // last stamp unless the stamp changes length, but the property is Pixi's
    // and holds for any label.
    // Hand-built rather than booted so the sequence is the one under test
    // rather than whatever width the canned host happens to be.
    const stage = new Container();
    const onGlass = new Text({ text: 'T+00:00' });
    const clock = new Text({ text: 'T+00:00' });
    stage.addChild(onGlass, clock);

    let carried = textStyleKeys(stage);
    const frame = (): number => {
      const sample = textStyleKeys(stage);
      const rasters = textRasterisations(carried, sample);
      carried = carryRasterised(carried, sample);
      return rasters;
    };

    // The control, so a probe that counts nothing at all cannot pass this.
    onGlass.text = 'T+00:01';
    assert.equal(frame(), 1, 'a drawn label that changed was not counted');

    // Under the width threshold, still stamping. Pixi regenerates no glyph
    // canvas for any of these: `collectRenderables` returns on
    // `globalDisplayStatus < 7` (`collectRenderablesMixin.mjs:4`), so
    // `CanvasTextPipe.addRenderable` never runs for the node and the texture
    // is never rebuilt.
    clock.visible = false;
    for (let second = 1; second <= 10; second++) {
      clock.text = `T+00:${String(second).padStart(2, '0')}`;
      assert.equal(frame(), 0, 'a hidden label billed for a canvas Pixi never regenerated');
    }

    // And back. One repaint for all ten changes, at the frame it reappears:
    // showing the label sets `structureDidChange`, so that frame rebuilds and
    // does reach `addRenderable`, which compares against
    // `batchableText.currentKey` — not against the last value the label held
    // while nobody was looking at it.
    clock.visible = true;
    assert.equal(frame(), 1, 'the label returned repainted and nothing counted it');
    assert.equal(frame(), 0, 'and it was billed again while nothing had changed');

    // A label that returns saying exactly what it last said is free, because
    // the key Pixi holds for it still matches.
    clock.visible = false;
    clock.text = 'T+00:99';
    assert.equal(frame(), 0, 'hidden churn was billed');
    clock.text = 'T+00:10';
    clock.visible = true;
    assert.equal(frame(), 0, 'a label that came back unchanged was billed for a repaint');
  });
});

describe('renderer smoke test: the chart', () => {
  it('boots against a canned match and builds the layers it promises', async () => {
    const world = await boot();
    try {
      // The scene graph the class doc-comment describes: overlay, then HUD.
      assert.equal(world.app.stage.children.length, 2, 'stage is overlay + hud, in that order');
      const [overlay, hud] = world.app.stage.children;
      assert.equal(overlay!.children.length, 9, 'the nine overlay layers are wired');
      assert.ok(hud!.children.length >= 6, 'the HUD graphics layers are wired');

      // The HUD's labels are built once, at init, before any snapshot lands.
      assert.ok(
        textCount(world.app.stage) >= 10,
        `expected the HUD's labels to exist, saw ${textCount(world.app.stage)}`
      );
      assert.ok(world.app.renderer !== null, 'the application reports an initialised renderer');
    } finally {
      world.teardown();
    }
  });

  it('draws the canned snapshot: ink on every layer, and no exception', async () => {
    const world = await boot();
    try {
      assert.equal(drawInstructions(world.app.stage), 0, 'nothing is drawn before the first frame');
      world.frame(3);

      const [overlay, hud] = world.app.stage.children;
      assert.ok(
        drawInstructions(overlay as never) > 0,
        'the overlay drew the contacts, rings and ground it was given'
      );
      assert.ok(drawInstructions(hud as never) > 0, 'the HUD drew its panels');
    } finally {
      world.teardown();
    }
  });

  it('pools its marks: a repeated frame reuses every display object', async () => {
    const world = await boot();
    try {
      // Warm up first. The first frames legitimately allocate — the pools are
      // empty and the layer caches are cold — and a pooling test that counted
      // those would be measuring the warm-up rather than the steady state.
      world.frame(5);
      const size = treeSize(world.app.stage);
      const identities = treeIdentities(world.app.stage);

      world.frame(30);

      assert.equal(treeSize(world.app.stage), size, 'the tree neither grew nor shrank');
      // Identity, not just count: a frame that rebuilds its marks from scratch
      // holds its size while replacing every object in it, and that churn is
      // exactly what pooling exists to prevent. There is ordnance in the water
      // in this snapshot, so the force layers are on the frame cadence and
      // genuinely repainting — this is not a test of a renderer asleep.
      assert.deepEqual(
        treeIdentities(world.app.stage),
        identities,
        'thirty frames allocated no new display object'
      );
    } finally {
      world.teardown();
    }
  });

  it('re-rasterises a HUD label when its value moves, and never once a frame', async () => {
    const world = await boot();
    try {
      // Warm up: the first frames legitimately build every label.
      world.frame(5);

      // A match that is not moving. `drawHud` runs on the frame cadence by
      // design (#432 — contact freshness and the scope sweep have to keep
      // moving) and re-assigns almost every label unchanged as it goes. That
      // costs nothing, because pixi.js 8.19 guards both setters: `set text`
      // returns on an equal string (`AbstractText`), `set fill` on an equal
      // value (`TextStyle`).
      //
      // Frame by frame with the same fold as the moving loop below, rather
      // than one sample either end of the window. A label that hides and
      // returns inside the window has no entry in a drawn-only `before`, so a
      // two-sample compare would read the repaint as a first build and this
      // assertion — which asserts zero — could only be loosened by it.
      let keys = textStyleKeys(world.app.stage);
      let still = 0;
      for (let frame = 0; frame < 60; frame++) {
        world.frame();
        const next = textStyleKeys(world.app.stage);
        still += textRasterisations(keys, next);
        keys = carryRasterised(keys, next);
      }
      assert.equal(still, 0, 'a second of frames over a still match rasterised no text at all');

      // And a match that is moving: sixty frames a second with a fresh Echo
      // pass every twelfth, which is the 5 Hz the room resolves at, and the
      // two readouts that move on every pass actually moving.
      // Drawn labels, not every label the tree holds. The premise below is
      // what a HUD *pays*, and Pixi pays nothing for a hidden one (#846) — so
      // a whole-tree `textCount` here would divide a drawn numerator by a
      // retired-inclusive denominator and loosen the budget by the difference.
      const labels = textContents(world.app.stage).length;
      let rasters = 0;
      // `keys` carries over from the still window rather than being re-sampled.
      // A fresh sample is drawn-only, so a label that hid during that window
      // would lose the key it was last painted with, and its repaint here
      // would read as a first build and go uncounted — the same blind spot the
      // fold above exists to close, one seam along.
      for (let frame = 0; frame < 600; frame++) {
        if (frame % 12 === 0) {
          const snapshot = cannedSnapshot(600 + frame);
          snapshot.peakSig = 30 + (frame % 60);
          snapshot.nodules = 120 + frame;
          world.chart.applySnapshot(snapshot);
          world.conn.applySnapshot(snapshot);
        }
        world.frame();
        const next = textStyleKeys(world.app.stage);
        rasters += textRasterisations(keys, next);
        // Carried, not replaced: a label that hides keeps the key it was last
        // painted with, so the repaint when it comes back is still counted.
        keys = carryRasterised(keys, next);
      }

      // Each of those is one glyph canvas re-rendered and one texture
      // uploaded — `styleKey` carries the string, so `CanvasTextPipe`
      // regenerates on any change — and it is the cost
      // `.claude/skills/pixijs-performance` argues `BitmapText` exists to
      // avoid. The budget is that argument's own premise: a HUD updating its
      // labels per frame would pay `labels x frames`. This one pays under a
      // fiftieth of it, because it pays per *change* instead, which is what
      // the same skill asks of canvas `Text` where `BitmapText` is not used.
      //
      // The number is a budget rather than a fact about today's draw loop: it
      // is here to fail if a label is ever stamped with the clock, a counter
      // or anything else that genuinely differs every frame, because that is
      // the point at which the `BitmapText` argument would start to apply to
      // this HUD. See `.claude/VENDORED-SKILLS.md`.
      const perFrame = labels * 600;
      assert.ok(
        rasters < perFrame / 50,
        `expected far under the per-frame cost of ${perFrame}, saw ${rasters}`
      );
      assert.ok(rasters > 0, 'and the probe can still see a rasterisation when one happens');
    } finally {
      world.teardown();
    }
  });

  it('sweeps the force pools the frame after the force goes, and keeps the ghosts', async () => {
    const world = await boot();
    try {
      world.frame(5);
      const before = symbolCounts(world.app);
      assert.deepEqual(
        before,
        { structures: 2, contacts: 7, units: 4, ordnance: 2 },
        'one pooled symbol per entity in the snapshot'
      );
      const size = treeSize(world.app.stage);

      const gone = cannedSnapshot(360);
      gone.units = [];
      gone.structures = [];
      gone.ordnance = [];
      gone.contacts = [];
      world.chart.applySnapshot(gone);
      world.conn.applySnapshot(gone);
      world.frame(5);

      const after = symbolCounts(world.app);
      assert.equal(after.units, 0, 'own hulls that left the snapshot returned their symbols');
      assert.equal(after.structures, 0, 'and so did own structures');
      assert.equal(after.ordnance, 0, 'and own ordnance');
      // Contacts are the exception, and it is a designed one: a contact that
      // stops being reported leaves "a fading trail of last-known positions"
      // for PERSISTENCE.GHOST_MARKER_DECAY_S. A frame count cannot outrun
      // twenty seconds of wall clock, so the ghosts are still here — and a
      // renderer that dropped them the moment the return stopped would be
      // deleting information the player is entitled to.
      assert.equal(after.contacts, 7, 'the contact ghosts outlive the contacts');

      const back = cannedSnapshot(420);
      world.chart.applySnapshot(back);
      world.conn.applySnapshot(back);
      world.frame(5);
      assert.deepEqual(symbolCounts(world.app), before, 'the force came back to the same pools');
      assert.equal(
        treeSize(world.app.stage),
        size,
        'and cost the same objects it cost the first time'
      );
    } finally {
      world.teardown();
    }
  });

  it('survives the awkward snapshots: an empty match, and a match with no ground', async () => {
    const world = await boot();
    try {
      const blank = cannedSnapshot(500);
      blank.units = [];
      blank.structures = [];
      blank.ordnance = [];
      blank.contacts = [];
      blank.marks = [];
      blank.hazards = [];
      blank.shoals = [];
      blank.jellies = [];
      blank.selfEvents = [];
      world.chart.applySnapshot(blank);
      world.conn.applySnapshot(blank);
      world.frame(3);

      // A renderer that has been told nothing at all. `resetForNewMatch` drops
      // the world; the frames after it are the ones between two matches.
      world.chart.resetForNewMatch();
      world.conn.resetForNewMatch();
      world.frame(3);
    } finally {
      world.teardown();
    }
  });

  it('takes a ground delta mid-match and keeps drawing', async () => {
    const world = await boot();
    try {
      world.frame(3);
      // A span of the shelf falls in: the collapse the missions author.
      const cells = [];
      for (let col = 6; col <= 9; col++) {
        cells.push({ index: 4 * COLS + col, floorM: 2900, ceilingM: 0, biome: 3 });
      }
      world.chart.applyGround(cells);
      world.conn.applyGround(cells);
      world.frame(3);

      assert.ok(drawInstructions(world.app.stage) > 0, 'the chart still has ink after the delta');
      assert.ok(world.gl.ledger.calls > 0, 'the conn still has a scene after the delta');
    } finally {
      world.teardown();
    }
  });

  it('keeps the sweep and the range rings inside the scope, all the way round (#1086)', async () => {
    const world = await boot();
    const chart = world.chart as unknown as {
      minimapOverlayG: Graphics;
      minimapRect(): { size: number };
    };
    let nowMs = 0;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      // The canned Bastion stands 600 m into a 4 km map, so the 2,400 m ring
      // reaches 1,800 m past two of the scope's edges, and a sweep as long as
      // the scope is wide leaves it for most of a turn. Every canned return and
      // hull sits well inside the frame, so anything the scope holds past it
      // is one of those two.
      for (const reduced of [false, true]) {
        world.chart.setReducedMotion(reduced);
        // Sixteen bearings, a quarter-second apart: one 4 s revolution.
        for (let step = 0; step < 16; step++) {
          nowMs = 100_000 + step * 250;
          world.frame(1);
          const { size } = chart.minimapRect();
          // The geometry handed to Pixi, not its stroke-padded bounds: a miter
          // on the camera box's corner pads further than any ink reaches.
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const instruction of chart.minimapOverlayG.context.instructions) {
            if (instruction.action !== 'fill' && instruction.action !== 'stroke') continue;
            const extent = (instruction.data as { path: GraphicsPath }).path.bounds;
            minX = Math.min(minX, extent.minX);
            minY = Math.min(minY, extent.minY);
            maxX = Math.max(maxX, extent.maxX);
            maxY = Math.max(maxY, extent.maxY);
          }
          const where = `${reduced ? 'reduced motion' : `sweep at ${step * 22.5}°`}: ink spans `;
          const span = `x ${minX.toFixed(1)}–${maxX.toFixed(1)}, y ${minY.toFixed(1)}–${maxY.toFixed(1)}`;
          assert.ok(
            minX >= -1e-6 && minY >= -1e-6 && maxX <= size + 1e-6 && maxY <= size + 1e-6,
            `${where}${span} on a ${size} px scope`
          );
        }
      }
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('labels both range rings inside the scope, and inks the far one threat-red (#1096)', async () => {
    const world = await boot();
    const chart = world.chart as unknown as {
      minimapOverlayG: Graphics;
      scopeRingLabels: Text[];
      minimapRect(): { x: number; y: number; size: number };
    };
    try {
      world.frame(1);
      // The canned Bastion stands 600 m from two edges, which cuts the top of
      // both rings: both labels are ones that have to come in through the frame.
      const { x, y, size } = chart.minimapRect();
      assert.deepEqual(
        chart.scopeRingLabels.map((label) => label.text),
        ['900m', '2400m']
      );
      for (const label of chart.scopeRingLabels) {
        assert.ok(label.visible, `${label.text} is drawn`);
        const inside =
          label.x >= x &&
          label.y >= y &&
          label.x + label.width <= x + size + 1e-6 &&
          label.y + label.height <= y + size + 1e-6;
        assert.ok(inside, `${label.text} at (${label.x}, ${label.y}) on the scope at (${x}, ${y})`);
      }
      const strokes = chart.minimapOverlayG.context.instructions
        .filter((instruction) => instruction.action === 'stroke')
        .map(
          (instruction) => (instruction.data as { style: { color: number; alpha: number } }).style
        );
      const ink = (color: number, alpha: number): boolean =>
        strokes.some((style) => style.color === color && Math.abs(style.alpha - alpha) < 1e-9);
      assert.ok(ink(UI.accent, RING_NEAR_ALPHA), 'the 900 m ring is the interface cyan');
      assert.ok(ink(UI.threat, RING_FAR_ALPHA), 'the 2,400 m ring is threat-red');
    } finally {
      world.teardown();
    }
  });
});

/**
 * Cut the canned force down to one hull in the north-west corner.
 *
 * The canned fleet is six listeners spread over a 4 km map and genuinely
 * *holds* all of it — which is the veil working, and useless to assert on.
 * A lone Corvette at a baseline rating leaves the far corner well outside
 * anything it could hear, so the gradient is there to read.
 */
function loneListener(world: Booted): void {
  const snapshot = cannedSnapshot(360);
  world.conn.applySnapshot({
    ...snapshot,
    units: snapshot.units.slice(0, 1),
    structures: [],
  });
  // Draw once on the reduced force, so a later ledger reading is about the
  // veil rather than about the five entities this just took out of the scene.
  world.frame(1);
}

/**
 * Whether a mesh is the map's ground: the one whose own material draws the
 * survey ink, or carries it at High (surveyInk.ts `installSurveyInk`). By the
 * material's program key and not by its veil attribute, since the roofs over
 * a passage carry the veil too (#1105); and not the ink's overlay, which
 * shares the ground's geometry but is a layer over it.
 */
function isGround(object: Object3D): object is Mesh {
  if (!(object instanceof Mesh) || Array.isArray(object.material)) return false;
  const key = (object.material as Material).customProgramCacheKey();
  return key.includes('survey-ink') && !key.includes('survey-ink-overlay');
}

/**
 * The one mesh in the conn scene that is the ground. Found rather than
 * reached for, because the view owns its own scene graph and a test that
 * indexed into `children` would break on any reorder.
 */
function terrainMesh(scene: Scene | null): Mesh {
  assert.ok(scene !== null, 'the conn rendered at least once');
  let found: Mesh | null = null;
  scene.traverse((object) => {
    if (found === null && isGround(object)) found = object;
  });
  assert.ok(found !== null, 'the ground is in the scene');
  return found;
}

/**
 * The veil's brightness at a world point: the mean channel of the vertex
 * nearest it, which is what a reviewer would read off the picture.
 */
function shadeAt(mesh: Mesh, shades: BufferAttribute, xM: number, zM: number): number {
  const positions = mesh.geometry.getAttribute('position') as BufferAttribute;
  let best = Infinity;
  let index = 0;
  for (let i = 0; i < positions.count; i++) {
    const dx = positions.getX(i) - xM;
    const dz = positions.getZ(i) - zM;
    const distance = dx * dx + dz * dz;
    if (distance < best) {
      best = distance;
      index = i;
    }
  }
  return (shades.getX(index) + shades.getY(index) + shades.getZ(index)) / 3;
}

describe('renderer smoke test: the conn view', () => {
  it('builds a scene whose cost is a counted quantity, not a stopwatch', async () => {
    const world = await boot();
    try {
      world.frame(5);

      assert.ok(world.gl.ledger.frames >= 5, 'the frame loop actually ran');
      assert.ok(world.gl.ledger.calls > 0, 'the scene has drawable objects in it');
      assert.ok(
        world.gl.ledger.triangles > 0,
        'the terrain heightfield made it into the scene as geometry'
      );

      const calls = world.gl.ledger.calls;
      const triangles = world.gl.ledger.triangles;
      world.frame(20);
      assert.equal(world.gl.ledger.calls, calls, 'a still fleet costs the same calls every frame');
      assert.equal(world.gl.ledger.triangles, triangles, 'and the same triangles');
    } finally {
      world.teardown();
    }
  });

  it('reports the force it was given, and of the enemy only its live tracks', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const probe = (
        globalThis as unknown as { window: { __perspectiveProbe?: () => Record<string, unknown> } }
      ).window.__perspectiveProbe;
      assert.ok(probe !== undefined, 'the harness probe is exposed once the view is mounted');

      const report = probe();
      assert.equal(report.units, 4, 'four own hulls, every one of them in the scene');
      assert.equal(report.ordnance, 2, 'two own ordnance in the water');
      // One of the two structures, and the right one. A commissioned building
      // always has something to draw — its approved model, or the baked
      // sprite as the loading fallback — while a construction site with
      // neither a decoded sprite nor a model is `syncEntity`'s documented
      // no-op. This harness never decodes art, so the site is exactly that
      // case, and the conn view correctly puts nothing in the scene for it.
      assert.equal(report.structures, 1, 'the commissioned Bastion, not the building site');
      // Seven contacts are in the snapshot and one of them is in this scene:
      // the live Tier-4 Corvette track, as its model (#1531). The Tier-4
      // torpedo is ordnance, not a hull or a structure, and nothing below
      // Track is handed over — the classified Sentinel Turret included —
      // which is what keeps the world canvas from being a maphack.
      assert.equal(report.tracks, 1, 'the one live track, and no other contact');
      assert.equal(
        Object.keys(report).some((key) => key.includes('contact')),
        false,
        'the conn view holds nothing else about contacts'
      );
    } finally {
      world.teardown();
    }
  });

  it('sails a hull track as a model only while it is a live Track (#1531)', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      const probe = () =>
        (
          globalThis as unknown as { window: { __perspectiveProbe: () => { tracks: number } } }
        ).window.__perspectiveProbe();
      const snapshot = cannedSnapshot(2000);
      world.chart.applySnapshot(snapshot);
      world.frame(1);
      assert.equal(probe().tracks, 1, 'a live Tier-4 hull track sails as its model');

      // No new return: past the live window the track is a ghost, a
      // last-known position, and a model sitting on one would claim a
      // present tense the Echo Layer never granted.
      nowMs += LIVE_TRACK_MS + 1;
      world.frame(1);
      assert.equal(probe().tracks, 0, 'a ghosted track leaves the conn view');

      // Resolved again, but only to Classification: no heading, no model.
      nowMs += 1;
      world.chart.applySnapshot({
        ...cannedSnapshot(2001),
        contacts: snapshot.contacts.map((c) =>
          c.tier === ResolutionTier.Track && c.kind !== undefined
            ? { ...c, tier: ResolutionTier.Classification, hp: undefined, heading: undefined }
            : c
        ),
      });
      world.frame(1);
      assert.equal(probe().tracks, 0, 'a classified hull is never a model');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('stands a structure track as a model only while it is a live Track (#1539)', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      const probe = () =>
        (
          globalThis as unknown as { window: { __perspectiveProbe: () => { tracks: number } } }
        ).window.__perspectiveProbe();
      // The canned Sentinel Turret, resolved to Track rather than classified.
      const tracked = (tick: number) => {
        const snapshot = cannedSnapshot(tick);
        return {
          ...snapshot,
          contacts: snapshot.contacts.map((c) =>
            c.structure !== undefined ? { ...c, tier: ResolutionTier.Track } : c
          ),
        };
      };
      world.chart.applySnapshot(tracked(3000));
      world.frame(1);
      assert.equal(probe().tracks, 2, 'the Corvette and the turret, each as its model');

      nowMs += LIVE_TRACK_MS + 1;
      world.frame(1);
      assert.equal(probe().tracks, 0, 'a ghosted structure track leaves the conn view');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('rings no track with a flat outline, and draws a ghosted one not at all (#1993)', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      // The canned Corvette (104) and Sentinel Turret (105) as tracks, and
      // the Tier-4 torpedo (107): ordnance, with no hull and no model.
      const snapshot = cannedSnapshot(3100);
      world.chart.applySnapshot({
        ...snapshot,
        contacts: snapshot.contacts.map((c) =>
          c.structure !== undefined ? { ...c, tier: ResolutionTier.Track } : c
        ),
      });
      world.frame(1);
      const held = (world.chart as unknown as { contactSymbols: { held: Map<number, Graphics> } })
        .contactSymbols.held;
      // A threat-red stroke that closes a shape: the outline a track wore.
      // The lock brackets a fresh track flashes are open runs, and stay.
      const outlines = (id: number): number =>
        held.get(id)!.context.instructions.filter((instruction) => {
          if (instruction.action !== 'stroke') return false;
          const data = instruction.data as { style?: { color?: number }; path?: GraphicsPath };
          if (data.style?.color !== UI.threat) return false;
          const steps = (data.path?.instructions ?? []) as Array<{ action: string }>;
          return steps.some((step) => ['poly', 'circle', 'rect'].includes(step.action));
        }).length;
      for (const id of [104, 105]) {
        assert.equal(held.get(id)!.visible, true, `the premise: track ${id} has a mark`);
        assert.equal(outlines(id), 0, `no threat-red outline about track ${id}`);
      }

      // Past the live window: the model left the conn view, and nothing of
      // the hull or structure stays in the world view in its place.
      nowMs += LIVE_TRACK_MS + 1;
      world.frame(1);
      for (const id of [104, 105]) {
        assert.equal(held.get(id)!.visible, false, `ghosted track ${id} draws nothing`);
      }
      // The control: a ghosted Tier-4 return that was never a hull keeps its
      // disc on the ghost clock.
      assert.equal(held.get(107)!.visible, true, 'the torpedo still draws');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  /**
   * #2001. Since #1993 a ghosted hull or structure track draws nothing in the
   * world view, so nothing there picks it either: a right-click, a
   * Ctrl + right-click and `C` on its last-known place take the water, as on
   * empty water. A ghosted Tier 3 hull still draws its mark, and is still
   * picked: the control.
   */
  it('picks no ghosted hull track with a click or a key the world view does not draw', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      corvette.depth = 300;
      corvette.pressureRating = 3;
      snapshot.units = [corvette];
      const track = snapshot.contacts.find((c) => c.id === 104)!; // a Tier 4 Corvette
      const classified = snapshot.contacts.find((c) => c.id === 103)!; // a Tier 3 Cruiser
      track.depth = 2200;
      const held = (world.chart as unknown as { contactSymbols: { held: Map<number, Graphics> } })
        .contactSymbols.held;
      // A camera still easing onto the focus would re-aim on its own.
      world.conn.setReducedMotion(true);

      const picked = (
        on: { id: number; x: number; y: number; depth?: number },
        ghosted: boolean
      ): { attack: unknown; move: boolean; launch: unknown; charge: unknown } => {
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.chart.focusOn(on.x, on.y);
        world.frame(2);
        const at = world.conn.projectPoint(on.x, on.y, on.depth ?? null);
        assert.ok(at.visible, 'the camera is looking at the contact');
        // The pointer rests on it while it ghosts, with no snapshot between:
        // the charge's aim is cached on the pointer and the snapshot.
        world.app.canvas.dispatch('pointermove', { clientX: at.x, clientY: at.y, buttons: 0 });
        world.frame(1);
        if (ghosted) {
          nowMs += LIVE_TRACK_MS + 1;
          world.frame(1);
        }
        const drawn = held.get(on.id)!.visible;
        const click = (ctrlKey: boolean): void => {
          for (const type of ['pointerdown', 'pointerup']) {
            world.app.canvas.dispatch(type, {
              button: 2,
              pointerId: 1,
              pointerType: 'mouse',
              clientX: at.x,
              clientY: at.y,
              shiftKey: false,
              ctrlKey,
              metaKey: false,
            });
          }
        };
        world.log.calls.length = 0;
        click(false);
        click(true);
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        world.frame(1);
        assert.equal(
          drawn,
          !ghosted || on.id !== 104,
          `contact ${on.id} draws as the premise says`
        );
        return {
          attack: world.log.first('onAttackOrder')?.[1],
          move: world.log.first('onMoveOrder') !== undefined,
          launch: world.log.first('onLaunchTorpedo')?.[1],
          charge: world.log.first('onDepthCharge')?.[1],
        };
      };

      assert.deepEqual(
        picked(track, false),
        { attack: 104, move: false, launch: 104, charge: 2200 },
        'a live track is picked by all three'
      );
      assert.deepEqual(
        picked(track, true),
        { attack: undefined, move: true, launch: undefined, charge: 1000 },
        'a ghosted track is picked by none: the right-click moves, the band station holds'
      );
      assert.deepEqual(
        picked(classified, true),
        { attack: 103, move: false, launch: 103, charge: 2000 },
        'a ghosted Tier 3 hull still draws its mark, and is still picked'
      );
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('lets the ground go cold where nothing of the fleet is listening (#472)', async () => {
    const world = await boot();
    try {
      world.frame(3);
      loneListener(world);

      const ground = terrainMesh(world.gl.lastScene);
      const shades = ground.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
      assert.equal(
        shades.count,
        (ground.geometry.getAttribute('position') as BufferAttribute).count,
        'the veil rides the ground it is drawn on, one shade per vertex'
      );

      // §4.5's claim is that the water reads as held where an ear reaches and
      // cold where none does — so the corner the one hull has nothing in must
      // be darker than the water it is standing in, and neither may be black.
      const held = shadeAt(ground, shades, 800, 900);
      const cold = shadeAt(ground, shades, COLS * CELL_M - 200, COLS * CELL_M - 200);
      assert.ok(held > cold, `held water ${held} is brighter than cold water ${cold}`);
      assert.ok(cold > 0, 'the chart is drained, never unexplored black (§5)');

      // In display terms (#1536): every vertex is `veilShade` at some amount,
      // the floor's own proportions between the channels and never past it.
      // A linear shade breaks both, its red near 0.07 at the floor.
      let deepest = 0;
      for (let i = 0; i < shades.count; i++) {
        const k = (1 - shades.getX(i)) / (1 - VEIL_FLOOR_RGB.r);
        assert.ok(Math.abs((1 - shades.getY(i)) / (1 - VEIL_FLOOR_RGB.g) - k) < 1e-6);
        assert.ok(Math.abs((1 - shades.getZ(i)) / (1 - VEIL_FLOOR_RGB.b) - k) < 1e-6);
        assert.ok(k <= 1 + 1e-6, `vertex ${i} drains past the floor`);
        deepest = Math.max(deepest, k);
      }
      assert.ok(deepest > 0.25, `the cold corner is in the veil (${deepest})`);
      assert.ok(readsDisplayVeil(ground.material as MeshBasicMaterial));

      // The embers take a plain drain, the ground's mean in all three
      // channels, drained in display terms too: never below the floor's mean.
      let embers: Points | null = null;
      world.gl.lastScene?.traverse((object) => {
        if (object instanceof Points && object.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE)) {
          if (object.geometry.getAttribute('aPlume') === undefined) embers = object;
        }
      });
      assert.ok(embers !== null, 'the embers carry the veil');
      const lit = embers as Points;
      assert.ok(readsDisplayVeil(lit.material as MeshBasicMaterial));
      const emberVeil = lit.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
      const floorMean = (VEIL_FLOOR_RGB.r + VEIL_FLOOR_RGB.g + VEIL_FLOOR_RGB.b) / 3;
      for (let i = 0; i < emberVeil.count; i++) {
        assert.equal(emberVeil.getX(i), emberVeil.getZ(i), 'a drain, not a tint');
        assert.ok(emberVeil.getX(i) >= floorMean - 1e-6 && emberVeil.getX(i) <= 1);
      }

      // Gate 6: a vertex attribute on a mesh that was already there. The veil
      // spends no draw call and no triangle, which is why it can be a
      // full-map effect at all.
      const calls = world.gl.ledger.calls;
      const triangles = world.gl.ledger.triangles;
      world.conn.setVeilIntensity(0);
      world.frame(2);
      assert.equal(world.gl.ledger.calls, calls, 'the veil costs the frame no draw call');
      assert.equal(world.gl.ledger.triangles, triangles, 'and no triangle');

      // And off is off: a player who turned it down gets the chart back
      // whole, because it never held anything back from them.
      assert.equal(shadeAt(ground, shades, COLS * CELL_M - 200, COLS * CELL_M - 200), 1);
      assert.equal(shadeAt(ground, shades, 800, 900), 1);
    } finally {
      world.teardown();
    }
  });

  it("turns a passage's roof to glass over an own hull, and only then (#1105)", async () => {
    const world = await boot();
    try {
      world.frame(2);
      // The canned passage: rows 5–6, columns 12–13, ceiling 1,600 m.
      const roofs = (): Mesh[] => {
        const found: Mesh[] = [];
        world.gl.lastScene?.traverse((object) => {
          if (!(object instanceof Mesh)) return;
          const geometry = object.geometry;
          if (geometry.getAttribute('color') === undefined) return;
          if (isGround(object)) return;
          found.push(object);
        });
        return found;
      };
      const material = () => roofs()[0]!.material as MeshBasicMaterial;
      const opacity = () => material().opacity;
      assert.equal(roofs().length, 1, 'one passage, one roof');
      // Stone as its vertex colour, the veil beside it in display terms (#1536).
      assert.ok(roofs()[0]!.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) !== undefined);
      assert.ok(readsDisplayVeil(material()), 'the roof takes the veil after the output transform');
      assert.equal(opacity(), 1, 'closed while no own hull is under it');
      // Low blends its stone whether it is open or not, so a roof turning to
      // glass never changes its program there (#1829).
      assert.equal(material().transparent, true, 'Low blends closed stone, as it always has');
      const lowVersion = material().version;

      // The same passage is on the scope, as a route stroked in rung 5's ink.
      const scope = (world.chart as unknown as { minimapTerrainG: Graphics }).minimapTerrainG;
      const routed = scope.context.instructions.some((instruction) => {
        if (instruction.action !== 'stroke') return false;
        const style = (instruction.data as { style: { color: number; alpha: number } }).style;
        return style.color === UI.accent && style.alpha === FURNITURE_OUTLINE_ALPHA.tunnelRoute;
      });
      assert.ok(routed, 'the scope strokes the passage route');

      const snapshot = cannedSnapshot(400);
      const [lead, ...rest] = snapshot.units;
      const at = (x: number, y: number, depth: number) => {
        world.conn.applySnapshot({ ...snapshot, units: [{ ...lead!, x, y, depth }, ...rest] });
        world.frame(1);
      };
      at(3250, 1500, 2000);
      assert.equal(opacity(), ROOF_OPEN_OPACITY, 'glass with a hull inside');
      assert.equal(material().depthWrite, false, 'and glass writes no depth');
      at(2250, 1500, 2000);
      assert.equal(opacity(), 1, 'stone again once it leaves');
      assert.equal(material().depthWrite, true, 'and stone writes it again');
      assert.equal(material().transparent, true, 'Low still blends it');
      assert.equal(material().version, lowVersion, 'and never asked for another program');
      assert.equal(material().blending, NormalBlending, 'on the blend Low always drew it with');

      // Under High stone is opaque, so the world pass writes the water's share
      // of it into alpha (#1829), and only glass blends: each switch is a new
      // program, which the material's version asks for.
      // A quality change rebuilds the roofs, and High's scene graph is not the
      // one the finder above walks: read the view's own roof.
      const probes = (
        globalThis as unknown as { window: { __perspectiveQuality: (q: 'high') => string } }
      ).window;
      assert.equal(probes.__perspectiveQuality('high'), 'high');
      world.frame(2);
      const view = world.conn as unknown as { roofs: { material: MeshBasicMaterial }[] };
      assert.equal(view.roofs.length, 1, 'High rebuilt the one roof');
      const stone = () => view.roofs[0]!.material;
      assert.equal(stone().transparent, false, 'High draws closed stone opaque');
      const highVersion = stone().version;
      at(3250, 1500, 2000);
      assert.equal(stone().opacity, ROOF_OPEN_OPACITY, 'glass under High too');
      assert.equal(stone().transparent, true, 'and glass blends');
      assert.ok(stone().version > highVersion, 'a program change, asked for');
      // And the water still reaches what the glass covers (#1832). The
      // composite adds the water by what alpha lost, so a pixel of glass over
      // a hull gives the water each layer's swim by its coverage: the glass's
      // own share as well as the hull's behind it. Three's usual blend writes
      // the glass's coverage into alpha, never what of it survived, and its
      // share drew black. The fog chunk leaves a constant-blended fragment's
      // alpha as its coverage times what survived (water.ts).
      const swim = 0.5;
      const behind = 0.8;
      const glassAlpha = (material: MeshBasicMaterial) =>
        SWIM_COVERAGE_DEFINE in (material.defines ?? {})
          ? material.opacity * (1 - swim)
          : material.opacity;
      const pixel = blendOverOpaque(stone(), glassAlpha(stone()), 1 - behind);
      assert.ok(
        Math.abs(pixel.cover - ROOF_OPEN_OPACITY) < 1e-9,
        `the glass still covers by its opacity: ${pixel.cover}`
      );
      const owed = ROOF_OPEN_OPACITY * swim + (1 - ROOF_OPEN_OPACITY) * behind;
      assert.ok(
        Math.abs(pixel.water - owed) < 1e-9,
        `the water takes ${pixel.water} of the pixel, owed ${owed}`
      );
      const glassVersion = stone().version;
      at(2250, 1500, 2000);
      assert.equal(stone().transparent, false, 'opaque stone again once it leaves');
      assert.ok(stone().version > glassVersion, 'and asked for again');
      // Opaque only on three's usual blend: a custom one drops `OPAQUE`, and
      // with it the stone's alpha write (#1829).
      assert.equal(stone().blending, NormalBlending, 'stone takes the usual blend back');
      assert.ok(!(SWIM_COVERAGE_DEFINE in (stone().defines ?? {})), 'and its alpha is the fog’s');
    } finally {
      world.teardown();
    }
  });

  it('never dims a thing the player earned (#472)', async () => {
    // Held still, from boot: three things on the wall clock change the
    // chart with the veil untouched. A contact's mark fades in over 250 to
    // 500 ms of it and its scope return over 150 to 400, and a hull track
    // ghosts 400 ms after it was last heard (`LIVE_TRACK_S`). A slow runner
    // crossing any edge between the two readings below moved the count
    // (#2019), and no one frozen moment is past both fades and inside the
    // live window. So the clock steps past the fades and the contacts are
    // heard again, which keeps when each arrived and renews when each was
    // last heard: every earned mark is whole and live in both readings.
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const world = await boot().catch((error: unknown) => {
      clock.mock.restore();
      throw error;
    });
    try {
      now += 600;
      world.chart.applySnapshot(cannedSnapshot());
      world.frame(3);
      loneListener(world);
      const { modelTracks } = world.chart as unknown as { modelTracks: unknown[] };
      assert.ok(modelTracks.length > 0, 'a live hull track is modelled before the veil moves');

      // The own force is drawn at full fidelity whatever the water around it
      // is doing (docs/graphics-standards.md gate 5): the veil is a statement
      // about listening, and a hull of the player's own is not in question.
      const scene = world.gl.lastScene;
      assert.ok(scene !== null, 'the conn rendered at least once');
      const opaque: number[] = [];
      scene.traverse((object) => {
        const material = (object as { material?: { opacity?: number; vertexColors?: boolean } })
          .material;
        if (material?.opacity === undefined) return;
        if (object === terrainMesh(scene)) return;
        opaque.push(material.opacity);
      });
      assert.ok(opaque.length > 0, 'the fleet and the dressing are in the scene');

      // The chart painter is the one that draws every mark the player earned,
      // and it has no idea the veil exists. Wiring it in later would be the
      // regression this holds against: a contact resolved by the server is
      // drawn at full strength through any amount of veil.
      const before = drawInstructions(world.app.stage);
      world.conn.setVeilIntensity(0);
      world.frame(2);
      assert.equal(
        drawInstructions(world.app.stage),
        before,
        'no mark, ring or reading changes with the veil'
      );
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('prices the composited frame as two halves, per station (#286)', async () => {
    const world = await boot();
    try {
      const probes = (
        globalThis as unknown as {
          window: {
            __perspectiveProbe?: () => Record<string, unknown>;
            __perspectiveStation?: (label?: string) => Record<string, unknown>;
          };
        }
      ).window;
      assert.ok(probes.__perspectiveStation !== undefined, 'the station boundary is exposed');
      const probe = probes.__perspectiveProbe!;
      const station = probes.__perspectiveStation!;

      world.frame(6);
      const closed = station('marquee');
      assert.equal(closed.station, null, 'the boot station was never named');
      // Six overlay ticks in, none after: the pair is what makes the zeroes
      // below a reset rather than a station that never ran.
      assert.equal(closed.overlayFrames, 6, 'and it closes holding the frames it drew');

      const opened = probe();
      assert.equal(opened.station, 'marquee', 'the new station carries its label');
      // The regression this exists for: a worst case that survived a station
      // boundary reported the loading hitch at every station of the drive.
      assert.equal(opened.worstFrameMs, 0, 'and no worst case from the station before it');
      assert.equal(opened.avgFrameMs, 0, 'nor an average');
      assert.equal(opened.stationFrames, 0, 'nor a frame count');
      assert.equal(opened.overlayFrames, 0, 'nor the overlay half of one');

      world.frame(5);
      const held = probe();
      // Both counts are exact. An interval is dropped only when the page went
      // hidden across it, never for its size, so a slow runner cannot lose one.
      assert.equal(held.overlayFrames, 5, 'every overlay tick reported into the conn probe');
      assert.equal(held.stationFrames, 5, 'and the station counted every one of its own frames');
      assert.equal(held.station, 'marquee', 'and stayed at the station across them');

      // Two painters, two numbers. Both halves are timed inside a call, so
      // both are present and neither is the other; what is asserted is that
      // the probe reports them separately at all, because a drive that reads
      // one number cannot choose which half to optimise.
      for (const key of ['avgConnMs', 'worstConnMs', 'avgOverlayMs', 'worstOverlayMs', 'fps']) {
        assert.equal(typeof held[key], 'number', `${key} is reported`);
      }
      // The worst frame comes back split (#2150): its sections are the
      // frame's, from the first to the last, and sum to the frame.
      const worst = held.worstConn as {
        ms: number;
        parts: Record<string, number>;
        added: Record<string, number>;
      };
      assert.equal(worst.ms, held.worstConnMs, 'the split is of the worst frame');
      assert.deepEqual(
        Object.keys(worst.parts),
        ['setup', 'decor', 'scene', 'prep', 'world', 'halo', 'split'],
        'every section of a Low frame, in order'
      );
      const sum = Object.values(worst.parts).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - worst.ms) < 0.05, `its sections sum to it: ${sum} of ${worst.ms}`);
      assert.deepEqual(Object.keys(worst.added), ['programs', 'textures', 'geometries']);
      assert.equal(opened.worstConn, null, 'and a new station inherits none');
    } finally {
      world.teardown();
    }
  });

  it('counts a frame whole, every pass summed, and only that frame (gate 6, #1001)', async () => {
    const world = await boot();
    try {
      const probe = (
        globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
      ).window.__perspectiveProbe;
      const split = (
        globalThis as unknown as { window: { __perspectiveSplit: (on: boolean) => string } }
      ).window.__perspectiveSplit;
      // With the chromatic split off, the frame is the canvas pass alone.
      assert.equal(split(false), 'off');
      world.frame(3);
      const one = probe();
      assert.deepEqual(one.passes, ['canvas']);
      assert.equal(
        one.drawCalls,
        world.gl.ledger.calls,
        "a one-pass frame reads that pass's calls"
      );
      assert.equal(one.triangles, world.gl.ledger.triangles);
      world.frame(5);
      // The view resets once a frame, so frames never pile up into the reading.
      assert.equal(probe().drawCalls, one.drawCalls, 'five more frames read one frame');
      // On, the split is a second render inside the frame: one full-screen
      // triangle after the canvas pass, by the same renderer.
      assert.equal(split(true), 'on');
      world.frame(2);
      const two = probe();
      assert.deepEqual(two.passes, ['canvas', 'split-copy', 'split']);
      assert.equal(two.drawCalls, (one.drawCalls as number) + 1, 'both passes are counted');
      assert.equal(two.triangles, (one.triangles as number) + 1);
      world.frame(5);
      assert.equal(probe().drawCalls, two.drawCalls, 'and five more frames still read one');
    } finally {
      world.teardown();
    }
  });

  it('turns the lamp halo on and off, says why when the view cannot draw it, and checks again after a context restore (#1001)', async () => {
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveHalo?: (on: boolean) => string;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveHalo, 'outside a production build the switch is there');
      world.frame(2);
      const off = probes.__perspectiveProbe();
      assert.equal(off.halo, 'off');
      assert.equal(off.haloBytes, 0, 'off holds nothing');
      assert.equal(off.canvasStencilBits, 8, 'the canvas carries its stencil either way');
      assert.equal(probes.__perspectiveHalo!(true), 'idle');
      world.frame(2);
      const on = probes.__perspectiveProbe();
      // The canned match draws sprites, not models, so no lamp feeds a splat:
      // the halo holds its targets and runs no pass.
      assert.equal(on.halo, 'idle');
      assert.deepEqual(on.passes, ['canvas', 'split-copy', 'split'], 'the split alone follows');
      assert.equal(on.haloCalls, 0);
      assert.equal(on.drawCalls, off.drawCalls, 'an idle halo adds no call');
      // 17.25 bytes a drawing-buffer pixel and the instance buffer (gate 6).
      const w = 1280;
      const h = 720;
      const levels = [2, 4, 8].reduce(
        (sum, d) => sum + 2 * Math.ceil(w / d) * Math.ceil(h / d) * 8,
        0
      );
      assert.equal(on.haloBytes, w * h * 12 + levels + 65_536);

      // A lost context takes the targets; a restore re-runs the check, and
      // a restored context without its stencil keeps the halo off.
      const canvas = world.gl.domElement;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(probes.__perspectiveProbe().halo, 'off');
      assert.equal(probes.__perspectiveProbe().haloBytes, 0);
      world.gl.context.stencilBits = 0;
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().halo, 'unavailable: no canvas stencil');
      assert.equal(probes.__perspectiveProbe().canvasStencilBits, 0);
      world.gl.context.stencilBits = 8;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().halo, 'idle', 'back on once it can draw');
      assert.equal(probes.__perspectiveHalo!(false), 'off');
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().halo, 'off', 'a halo asked off stays off');
      assert.equal(probes.__perspectiveProbe().haloBytes, 0);
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Partial<Probes> }).window;
    assert.equal(probes.__perspectiveHalo, undefined, 'the switch goes with the view');

    // A view without the float colour target draws no halo pass,
    // and Settings learns it: the view publishes the pass's state, keeps
    // the choice, and asks the display again only on a context restore —
    // the settings subscription re-applies the whole store on every write,
    // so a repeated ask must not allocate and read back the targets again.
    const blind = await boot();
    const checks = mock.method(LampHaloPass.prototype, 'enable');
    try {
      blind.gl.extensionNames.delete('EXT_color_buffer_float');
      const window = (globalThis as unknown as { window: Probes }).window;
      assert.equal(window.__perspectiveHalo!(true), 'unavailable: no EXT_color_buffer_float');
      assert.equal(lampHaloStatus(), 'unavailable: no EXT_color_buffer_float');
      assert.equal(checks.mock.callCount(), 1);
      window.__perspectiveHalo!(true);
      window.__perspectiveHalo!(true);
      assert.equal(checks.mock.callCount(), 1, 'a refused display is not asked on every write');
      blind.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      blind.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(checks.mock.callCount(), 2, 'but it is asked again after a restore');
      blind.frame(2);
      const reading = window.__perspectiveProbe();
      assert.equal(reading.haloBytes, 0);
      // No halo pass; the split, which needs no float target, still runs.
      assert.deepEqual(reading.passes, ['canvas', 'split-copy', 'split']);
      assert.equal(window.__perspectiveHalo!(false), 'off');
      assert.equal(lampHaloStatus(), 'off', 'turning a refused halo off clears the note');
      assert.equal(window.__perspectiveHalo!(true), 'unavailable: no EXT_color_buffer_float');
    } finally {
      checks.mock.restore();
      blind.teardown();
    }
    assert.equal(lampHaloStatus(), 'off', 'a view that is gone has refused nothing');
  });

  it('lights the silt detail as relief at High, on the study’s ground too, and leaves Low’s ground as it was (#1801)', async () => {
    // docs/art-direction.md, "What is built at High": the lit ground takes
    // the silt detail as relief under the Lid's glow, in the free-water study
    // as in every match, and in the study the ground past the map's edge
    // carries the edge's on ("The crater from above", #1904). Low paints it
    // where it always did, and the study's Low ground stays the smooth bake it
    // was: Low does not move.
    type Probes = {
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
      __perspectiveSplit: (on: boolean) => string;
    };
    const keysOf = (pass: Iterable<Object3D>): string[] =>
      [...pass]
        .map((o) => ((o as Mesh).material as Material).customProgramCacheKey())
        .filter((key) => key.includes(':seabed-detail-'))
        .sort();
    for (const look of ['standard', 'free-water'] as const) {
      const world = await boot({ look });
      try {
        const probes = (globalThis as unknown as { window: Probes }).window;
        probes.__perspectiveSplit(false);
        world.frame(3);
        const low = keysOf(world.gl.frameDraws[0]!);
        if (look === 'standard') {
          assert.equal(low.length, 1, 'Low paints the detail into its one ground');
          assert.ok(low[0]!.endsWith(':seabed-detail-5'), low[0]);
        } else {
          assert.deepEqual(low, [], 'the study’s Low ground carries none');
        }

        assert.equal(probes.__perspectiveQuality!('high'), 'high');
        world.frame(3);
        const lit = world.gl.frameDraws.flatMap((pass) => keysOf(pass));
        const grounds = look === 'free-water' ? 2 : 1;
        assert.equal(
          lit.length,
          grounds,
          `${look}: ${grounds} ground(s) carry the detail, in one pass: the map's, and past its edge`
        );
        // The map's ground ends on the lit chain; the ground past its edge
        // takes one patch more, last, which lands it on the water (#2017).
        const relief = ':seabed-detail-5-relief-3:lit-ground-10';
        assert.ok(
          lit.some((key) => key.endsWith(relief)),
          `${look}: the map's ground, ${lit.join(', ')}`
        );
        if (look === 'free-water')
          assert.ok(
            lit.some((key) => key.endsWith(`${relief}:outer-fall-1`)),
            lit.join(', ')
          );

        assert.equal(probes.__perspectiveQuality!('low'), 'low');
        world.frame(3);
        assert.deepEqual(keysOf(world.gl.frameDraws[0]!), low, `${look}: Low again is what it was`);
      } finally {
        world.teardown();
      }
    }
  });

  it('cracks a floor that turns to basalt mid-match at High, and holds no basalt at Low (#2227)', async () => {
    // docs/art-direction.md, "Long ridges and cracked basalt": the lit ground
    // reads which floors are a Thermal Vein's from a texel a cell, so a ground
    // delta moves it with the map, and the texture goes with the lit ground.
    type Probes = { __perspectiveQuality?: (quality: 'low' | 'high') => string };
    const basaltOf = (pass: Iterable<Object3D>): DataTexture | undefined => {
      for (const object of pass) {
        const material = (object as Mesh).material as Material | undefined;
        if (!material?.customProgramCacheKey?.().includes(':seabed-detail-')) continue;
        const shader = { ...ShaderLib.basic, uniforms: {} as Record<string, { value: unknown }> };
        material.onBeforeCompile(shader as never, {} as never);
        return shader.uniforms.uGroundBasalt?.value as DataTexture | undefined;
      }
      return undefined;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      const drawn = () => world.gl.frameDraws.flatMap((pass) => [...pass]);
      world.frame(3);
      assert.equal(basaltOf(drawn()), undefined, 'Low reads none');
      assert.equal(probes.__perspectiveQuality!('high'), 'high');
      world.frame(3);
      const basalt = basaltOf(drawn());
      assert.ok(basalt, 'the lit ground reads its basalt');
      const bytes = basalt.image.data as Uint8Array;
      const index = 4 * COLS + 6;
      assert.equal(bytes[index], 0, 'silt before the delta');
      const uploads = basalt.version;
      const cells = [{ index, floorM: 2600, ceilingM: 0, biome: Biome.ThermalVein }];
      world.chart.applyGround(cells);
      world.conn.applyGround(cells);
      assert.equal(bytes[index], 255, 'and basalt after it');
      assert.ok(basalt.version > uploads, 'uploaded again');
      let freed = 0;
      basalt.addEventListener('dispose', () => freed++);
      assert.equal(probes.__perspectiveQuality!('low'), 'low');
      world.frame(3);
      assert.equal(freed, 1, 'and freed with the ground that read it');
      assert.equal(basaltOf(drawn()), undefined);
    } finally {
      world.teardown();
    }
  });

  it('lays a palette changed mid-match on the ember cloud and on High’s own lights (#1854)', async () => {
    // docs/style-neon-noir.md "Rule 5 in the colour-vision palettes": a
    // family's token is the active palette's. The ember cloud reads it on its
    // 5 Hz bucket, and High's volumes hold it in their instances, so the view
    // stands them again. The canned ground stands vent embers and nothing
    // else that is lit, so every source here is `vent-ember`.
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
    };
    const world = await boot();
    const drawn = (find: (object: Object3D) => boolean) =>
      world.gl.frameDraws.flatMap((pass) => [...pass]).find(find);
    // A token's green and blue against its red, which no level or power moves.
    const hue = (r: number, g: number, b: number) => [g / r, b / r];
    const hueOf = (token: number) => {
      const c = new Color(token);
      return hue(c.r, c.g, c.b);
    };
    const same = (got: number[], want: number[], what: string) =>
      got.forEach((v, i) =>
        assert.ok(Math.abs(v - want[i]!) < 1e-4, `${what}: ${got} for ${want}`)
      );
    const emberHue = () => {
      const cloud = drawn((object) => object.name === 'vent_embers') as Points | undefined;
      assert.ok(cloud, 'the ember cloud is drawn');
      const colors = cloud.geometry.getAttribute('color');
      // The brightest ember of this bucket: one at the foot of its flicker is black.
      let lit = 0;
      for (let i = 1; i < colors.count; i++) if (colors.getX(i) > colors.getX(lit)) lit = i;
      assert.ok(colors.getX(lit) > 0, 'an ember is lit');
      return hue(colors.getX(lit), colors.getY(lit), colors.getZ(lit));
    };
    const volumeHue = () => {
      const volumes = drawn(
        (object) => (object as Mesh).geometry?.getAttribute('aColour') !== undefined
      ) as Mesh | undefined;
      assert.ok(volumes, 'the world’s own lights scatter');
      const colour = volumes.geometry.getAttribute('aColour');
      return hue(colour.getX(0), colour.getY(0), colour.getZ(0));
    };
    const { standard, deuteranopia } = PALETTES;
    assert.notEqual(deuteranopia.worldLight.vent, standard.worldLight.vent);
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      world.frame(3);
      same(emberHue(), hueOf(standard.worldLight.vent), 'Low, standard');
      world.chart.setPalette('deuteranopia');
      world.frame(2);
      same(emberHue(), hueOf(deuteranopia.worldLight.vent), 'Low, changed mid-match');

      assert.equal(probes.__perspectiveQuality!('high'), 'high');
      world.frame(3);
      const lights = (probes.__perspectiveProbe().graphicsQuality as { worldLights: number })
        .worldLights;
      assert.ok(lights > 0);
      same(volumeHue(), hueOf(deuteranopia.worldLight.vent), 'High, stood under the palette');
      world.chart.setPalette('standard');
      world.frame(2);
      same(volumeHue(), hueOf(standard.worldLight.vent), 'High, changed mid-match');
      same(emberHue(), hueOf(standard.worldLight.vent), 'and its ember cloud');
      assert.equal(
        (probes.__perspectiveProbe().graphicsQuality as { worldLights: number }).worldLights,
        lights,
        'the same lights, stood again'
      );
    } finally {
      setActivePalette('standard');
      world.teardown();
    }
  });

  it('shades the ground under an own hull in its own shape at High, and no contact’s (#2216)', async () => {
    // docs/art-direction.md, "A hull's shadow on the ground": High draws an
    // own entity's shadow as one call of the canvas pass, a contact keeps its
    // disc (limit 2), and Low keeps every disc it had.
    type Handle = { own: boolean; cue: number; widthM: number; mesh: Mesh };
    type Inner = {
      unitHandles: Map<number, Handle>;
      structureHandles: Map<number, Handle>;
      trackHandles: Map<number, Handle>;
      cues: { shadowAt: (slot: number) => { radius: number } };
    };
    type Probes = {
      __perspectiveProbe: () => { graphicsQuality: { groundShadowTiles: number } };
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
    };
    const world = await boot();
    // Held still, or the track would age into a ghost and leave the view.
    const clock = mock.method(performance, 'now', () => 100_000);
    try {
      world.chart.applySnapshot(cannedSnapshot(2000));
      const probes = (globalThis as unknown as { window: Probes }).window;
      const inner = world.conn as unknown as Inner;
      const look = (quality: 'low' | 'high') => {
        assert.equal(probes.__perspectiveQuality!(quality), quality);
        // A track is stood on the frame that draws it, and again at a new
        // quality, so the handles are read here.
        world.frame(1);
        const own = [...inner.unitHandles.values(), ...inner.structureHandles.values()];
        const contacts = [...inner.trackHandles.values()];
        // No sprite loads here, so each is given the width its outline would.
        for (const handle of [...own, ...contacts]) handle.widthM = 60;
        world.conn.applySnapshot(cannedSnapshot());
        world.frame(3);
        const discs = (handles: Handle[]) =>
          handles.filter((handle) => inner.cues.shadowAt(handle.cue).radius > 0).length;
        return {
          held: own.length,
          own: discs(own),
          contacts: discs(contacts),
          tiles: probes.__perspectiveProbe().graphicsQuality.groundShadowTiles,
          calls: world.gl.frameDraws.map(
            (pass) => [...pass].filter((o) => o.name === 'own_ground_shadows').length
          ),
        };
      };
      const low = look('low');
      assert.ok(low.held > 0);
      assert.equal(low.own, low.held, 'Low draws a disc under every own entity');
      assert.ok(low.contacts > 0, 'and under a contact');
      assert.ok(low.tiles === 0 && low.calls.every((n) => n === 0));

      const high = look('high');
      assert.equal(high.held, low.held);
      assert.equal(high.own, 0, 'no disc under an own entity at High');
      assert.equal(high.contacts, low.contacts, 'a contact keeps its disc');
      assert.ok(high.tiles > 0, 'High lays ground tiles');
      // Each lies under its hull and turned as the hull is: its bow is the
      // plan's +X.
      let mesh: Mesh | undefined;
      world.gl.lastScene!.traverse((o) => {
        if (o.name === 'own_ground_shadows') mesh = o as Mesh;
      });
      const laid = mesh!.geometry.getAttribute('aAt');
      const turned = cannedSnapshot().units.filter((unit) => unit.heading !== 0);
      assert.ok(turned.length > 0);
      for (const unit of turned) {
        const { x, z } = inner.unitHandles.get(unit.id)!.mesh.position;
        let found = false;
        for (let i = 0; i < high.tiles; i++) {
          if (Math.hypot(laid.getX(i) - x, laid.getY(i) - z) > 0.01) continue;
          found = true;
          const off = Math.hypot(
            laid.getZ(i) - Math.cos(unit.heading),
            laid.getW(i) - Math.sin(unit.heading)
          );
          assert.ok(off < 1e-5, `unit ${unit.id} heads ${unit.heading}`);
        }
        assert.ok(found, `unit ${unit.id} has a shadow under it`);
      }
      assert.equal(
        high.calls.reduce((a, b) => a + b, 0),
        1,
        'in one call'
      );
      assert.equal(
        world.gl.frameTargets[high.calls.indexOf(1)],
        null,
        'to the canvas, over the lit world'
      );

      assert.deepEqual(look('low'), low, 'and Low again is what it was');

      // A lost context takes the mesh's buffers with it. Kept in the scene, it
      // drew its last shadows beside the new mesh's, and at Low as well.
      const meshes = () => {
        let n = 0;
        world.gl.lastScene!.traverse((o) => (n += o.name === 'own_ground_shadows' ? 1 : 0));
        return n;
      };
      look('high');
      assert.equal(meshes(), 1);
      world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(meshes(), 0, 'a lost context leaves no shadow behind');
      world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.deepEqual(look('high'), high, 'one mesh again once restored');
      assert.equal(meshes(), 1);
      assert.deepEqual(look('low'), low);
      assert.equal(meshes(), 0);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('keeps one ember cloud however often the dressing is rebuilt (#1906)', async () => {
    // docs/style-neon-noir.md "World light": an ember draws `vent-ember` at
    // 0.55 times its flicker. A cloud a rebuild leaves behind adds on top of
    // the live one, frozen at its last bucket, so the scene holds one cloud,
    // and the one it replaced is disposed.
    const world = await boot();
    const clouds = () => {
      const found: Points[] = [];
      world.gl.lastScene!.traverse((object) => {
        if (object.name === 'vent_embers') found.push(object as Points);
      });
      return found;
    };
    try {
      world.frame(2);
      const [first] = clouds();
      assert.ok(first, 'the canned ground stands vent embers');
      let disposed = false;
      first.geometry.addEventListener('dispose', () => (disposed = true));
      // The fields and the map each re-dress the ground, as every match sends them.
      world.conn.setNodes(cannedNodes());
      world.conn.setMap('ventfront-divide');
      world.conn.setNodes(cannedNodes());
      world.frame(2);
      assert.equal(clouds().length, 1, 'one ember cloud after three rebuilds');
      assert.notEqual(clouds()[0], first, 'the cloud is the rebuild’s');
      assert.ok(disposed, 'the replaced cloud’s geometry is disposed');
    } finally {
      world.teardown();
    }
  });

  it('draws High as a lit world pass under the tactical pass Low draws, and Low as it always did (#1801)', async () => {
    // docs/art-direction.md, "Two layers, two laws": the world layer is lit
    // at High, and the tactical layer is "unchanged at both graphics
    // qualities". graphics-standards.md gate 6: "Low does not move". Counted
    // here as passes, targets and what each pass draws; the pixels are the
    // frames in docs/screenshots/issue-1801.
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
      __perspectiveSplit: (on: boolean) => string;
    };
    const drawsOf = (gl: HeadlessWebGLRenderer) => gl.frameDraws.map((pass) => [...pass]);
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveQuality, 'outside a production build the switch is there');
      probes.__perspectiveSplit(false);
      world.frame(3);
      const low = probes.__perspectiveProbe();
      const quality = (p: Record<string, unknown>) => p.graphicsQuality as Record<string, unknown>;
      assert.deepEqual(low.passes, ['canvas'], 'Low is the canvas pass');
      assert.deepEqual(
        quality(low),
        {
          asked: 'low',
          drawn: 'low',
          targetBytes: 0,
          groundBytes: 0,
          outerGround: null,
          worldLights: 0,
          searchlights: 0,
          castBytes: 0,
          beamMotes: 0,
          groundShadowTiles: 0,
          groundShadowBytes: 0,
          frameGpuBudgetMs: 8,
        },
        'Low holds nothing of High’s'
      );
      const lowDraws = drawsOf(world.gl)[0]!;
      // What a draw is, to the GPU: the kind of object, and its material by
      // type, program and the two flags that pick its curve and its fog. A
      // quality change rebuilds the ground's dressing, so objects are compared
      // by this and not by identity.
      const kind = (object: Object3D): string => {
        const material = (object as Mesh).material as Material & { fog?: boolean };
        return [
          object.type,
          material.type,
          material.customProgramCacheKey(),
          material.toneMapped,
          material.fog,
          material.transparent,
        ].join('|');
      };
      const count = (draws: Object3D[]) => {
        const kinds = new Map<string, number>();
        for (const object of draws) kinds.set(kind(object), (kinds.get(kind(object)) ?? 0) + 1);
        return kinds;
      };
      const backdrop = lowDraws.find((o) => (o as Mesh).renderOrder === -1);
      assert.ok(backdrop, 'Low draws the water backdrop');

      assert.equal(probes.__perspectiveQuality!('high'), 'high');
      assert.equal(graphicsQualityStatus(), 'high', 'and Settings is told');
      world.frame(3);
      const high = probes.__perspectiveProbe();
      // The canned ground stands vent embers, which are sources of the
      // world's own at High, so their light scatters in a pass of its own.
      assert.ok((quality(high).worldLights as number) > 0, 'the ground’s own sources are lit');
      assert.deepEqual(high.passes, [
        'high-world',
        'high-scatter',
        'high-occlusion',
        'high-bloom',
        'high-composite',
        'high-tactical',
      ]);
      // The world, the scatter and the chain draw into targets: the
      // occlusion, the bloom's prefilter, three levels down and three back
      // up. The composite and the tactical pass draw to the canvas, and
      // nothing stands between the chain and the composite: a mark carries
      // no ground of its own (art-direction.md, limit 6).
      const [target, scatter, ...after] = world.gl.frameTargets;
      const chain = after.slice(0, 8);
      const rest = after.slice(8);
      assert.deepEqual(
        chain.map((t) => t?.width),
        [640, 640, 320, 160, 80, 160, 320, 640],
        'the chain is half the frame and smaller'
      );
      assert.ok(target !== null && target !== undefined, 'the world pass has a target');
      assert.equal(target.samples, 4, 'multisampled as the canvas is (HIGH_GRAPHICS.SAMPLES)');
      assert.ok(target.depthTexture, 'with the depth the composite lays on the canvas');
      assert.ok(scatter !== null && scatter !== undefined, 'the scatter pass has its own');
      assert.deepEqual([scatter.width, scatter.height], [640, 360], 'at half the frame each way');
      assert.deepEqual(rest, [null, null]);
      assert.equal(
        quality(high).targetBytes,
        1280 * 720 * 12 * 5 +
          640 * 360 * 8 +
          640 * 360 * 4 +
          (640 * 360 + 320 * 180 + 160 * 90 + 80 * 45) * 8
      );
      assert.ok((quality(high).groundBytes as number) > 0, 'the lit ground holds its pixels');

      const draws = drawsOf(world.gl);
      const [worldPass, volumes] = draws as [Object3D[], Object3D[]];
      const [composite, tactical] = draws.slice(-2) as [Object3D[], Object3D[]];
      assert.equal(draws.length, 12);
      for (const pass of draws.slice(2, 10)) assert.equal(pass.length, 1, 'one full-screen draw');
      assert.equal(volumes.length, 1, 'every source is one instanced draw');
      assert.equal(composite.length, 1, 'the composite is one full-screen draw');
      // Two layers, one draw each: nothing is lit and then drawn again.
      for (const object of worldPass) assert.ok(!tactical.includes(object), 'drawn once');
      // The world pass's fog writes what survived the swim into alpha only for
      // an opaque program (water.ts `installWaterFog`), and the composite adds
      // the water by what alpha lost. A blended draw there keeps its alpha, so
      // the water never reaches it: a closed roof 2 km off drew flat black
      // (#1829). Every draw the world pass makes with no own hull near is opaque.
      for (const object of worldPass) {
        const materials = [(object as Mesh).material].flat() as Material[];
        for (const material of materials) {
          assert.equal(
            material.transparent,
            false,
            `the world pass draws ${kind(object)} opaque, so its alpha holds the swim`
          );
        }
      }
      // The lit ground is the world's, and its survey ink the tactical layer's,
      // on the one geometry.
      const ground = worldPass.find((o) =>
        ((o as Mesh).material as Material).customProgramCacheKey().includes(':lit-ground-')
      ) as Mesh | undefined;
      assert.ok(ground, 'the world pass draws the lit ground');
      const ink = tactical.find((o) =>
        ((o as Mesh).material as Material).customProgramCacheKey().includes('-overlay')
      ) as Mesh | undefined;
      assert.ok(ink, 'the tactical pass draws the survey ink over it');
      assert.equal(ink.geometry, ground.geometry);
      assert.equal((ink.material as Material).transparent, true, 'blended over the lit ground');
      assert.equal((ink.material as Material).depthWrite, false);

      // A mark stands bare on the lit world (art-direction.md, limit 6): the
      // composite writes what its curve made of the frame's light and lays
      // the depth the tactical pass is hidden by, with no hold between the
      // two, and the water's light is summed by what each pixel lost to it.
      const sum = ((composite[0] as Mesh).material as ShaderMaterial).fragmentShader;
      assert.match(sum, /#include <colorspace_fragment>\s*gl_FragDepth = depth;/);
      assert.ok(
        sum.includes(
          'medium = ( 1.0 - clamp( world.a, 0.0, 1.0 ) ) * water + texture2D( tScatter, vUv ).rgb;'
        )
      );
      // The water is the composite's at High: the backdrop is not drawn.
      assert.ok(!worldPass.includes(backdrop) && !tactical.includes(backdrop));
      // "Unchanged at both graphics qualities", by construction: everything
      // else the tactical pass draws is a draw Low makes, in a material of the
      // kind Low makes it in. (Low's first frames also hold what expires on
      // its own, a wake or a spray, so this is a containment, not a count.)
      const lowKinds = count(lowDraws);
      for (const [made, times] of count(tactical.filter((o) => o !== ink))) {
        assert.ok(
          (lowKinds.get(made) ?? 0) >= times,
          `the tactical pass draws ${made} as Low does`
        );
      }
      // The world pass is the world layer and nothing else: the lit ground,
      // the stone over a passage, and the skirt the world ends at.
      const roofs = worldPass.filter((o) => kind(o).includes(':lit-roof-1'));
      assert.equal(roofs.length, 1, 'the canned ground has one roofed passage');
      // Low's roof, lit: the same draw, but blended, where High's is opaque
      // (#1829). The transparent flag is the kind's last field.
      const lowRoof = kind(roofs[0]!)
        .replace(':lit-roof-1', '')
        .replace(/\|false$/, '|true');
      assert.ok(lowKinds.has(lowRoof), 'Low’s roof, lit, the same but blended');
      const skirt = worldPass.filter((o) => o !== ground && !roofs.includes(o));
      assert.equal(skirt.length, 1, 'and the skirt');
      assert.ok(lowKinds.has(kind(skirt[0]!)), 'which Low draws in the same material');

      // Low again is the frame it was: the same pass, the same draws.
      assert.equal(probes.__perspectiveQuality!('low'), 'low');
      world.frame(3);
      const again = probes.__perspectiveProbe();
      assert.deepEqual(again.passes, ['canvas']);
      assert.equal(quality(again).targetBytes, 0, 'the target goes with High');
      assert.equal(quality(again).groundBytes, 0, 'and the lit ground');
      const againDraws = drawsOf(world.gl)[0]!;
      for (const object of againDraws)
        assert.equal(object.layers.mask, 1, 'back on Low’s one layer');
      // Low does not move: every draw is one Low made before High was ever
      // asked for, the unlit ground and the backdrop among them.
      for (const [made, times] of count(againDraws)) {
        assert.ok((lowKinds.get(made) ?? 0) >= times, `Low draws ${made} as it did`);
      }
      assert.ok(againDraws.includes(backdrop), 'the backdrop is Low’s water again');
      const skin = (draws: Object3D[]) => draws.find(isGround)!;
      assert.equal(kind(skin(againDraws)), kind(skin(lowDraws)), 'the ground wears its skin again');
      assert.equal(
        againDraws.filter((o) => kind(o).includes('survey-ink')).length,
        1,
        'with its ink in it, not over it'
      );

      // A lost context takes the target and keeps the choice.
      probes.__perspectiveQuality!('high');
      world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(quality(probes.__perspectiveProbe()).targetBytes, 0);
      world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(
        quality(probes.__perspectiveProbe()).drawn,
        'high',
        'High again once it can draw'
      );
    } finally {
      world.teardown();
    }
    assert.equal(graphicsQualityStatus(), 'low', 'a view that is gone draws nothing');

    // A display without the float colour target, or without the samples,
    // stays on Low, keeps the choice and says why.
    const blind = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      blind.gl.extensionNames.delete('EXT_color_buffer_float');
      assert.equal(probes.__perspectiveQuality!('high'), 'unavailable: no EXT_color_buffer_float');
      assert.equal(graphicsQualityStatus(), 'unavailable: no EXT_color_buffer_float');
      probes.__perspectiveSplit(false);
      blind.frame(2);
      assert.deepEqual(probes.__perspectiveProbe().passes, ['canvas'], 'and draws Low');
      probes.__perspectiveQuality!('low');
      blind.gl.extensionNames.add('EXT_color_buffer_float');
      blind.gl.context.maxSamples = 1;
      assert.equal(probes.__perspectiveQuality!('high'), 'unavailable: fewer than 4 samples');
    } finally {
      blind.teardown();
    }

    // High does not reach Sorrowgate's own surface yet (#1683).
    const sorrowgate = await boot({ look: 'sorrowgate' });
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.equal(probes.__perspectiveQuality!('high'), 'unavailable: Sorrowgate is not lit yet');
    } finally {
      sorrowgate.teardown();
    }
  });

  it('draws the chromatic split on every frame, and checks again after a context restore (#1003)', async () => {
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveSplit?: (on: boolean) => string;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      world.frame(2);
      const on = probes.__perspectiveProbe();
      // On from mount, with no setting: the copy is 4 bytes a drawing-buffer
      // pixel (gate 6), and the frame ends on it.
      assert.equal(on.split, 'on');
      assert.equal(on.splitBytes, 1280 * 720 * 4);
      assert.deepEqual((on.passes as string[]).slice(-2), ['split-copy', 'split']);
      const blits = world.gl.context.blits;
      world.frame(3);
      assert.equal(world.gl.context.blits - blits, 3, 'one colour copy a frame');

      // A lost context takes the copy; a restore re-runs the check, and a
      // restored context whose copy fails draws the frame without it.
      const canvas = world.gl.domElement;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(probes.__perspectiveProbe().split, 'off');
      assert.equal(probes.__perspectiveProbe().splitBytes, 0);
      world.gl.context.blitError = world.gl.context.INVALID_OPERATION;
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().split, 'unavailable: the colour copy failed');
      world.frame(2);
      assert.deepEqual(probes.__perspectiveProbe().passes, ['canvas']);
      world.gl.context.blitError = 0;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().split, 'on', 'back on once it can draw');

      // The development switch is the only way off, and a restore keeps it.
      assert.equal(probes.__perspectiveSplit!(false), 'off');
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().split, 'off', 'a split switched off stays off');
      world.frame(2);
      assert.deepEqual(probes.__perspectiveProbe().passes, ['canvas']);
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Partial<Probes> }).window;
    assert.equal(probes.__perspectiveSplit, undefined, 'the switch goes with the view');
  });

  it('times the frame on the GPU, every pass inside the bracket (gate 6, #1001)', async () => {
    const world = await boot({ gpu: { timer: { ns: 3_200_000, latency: 2 } } });
    try {
      const { __perspectiveProbe: probe, __perspectiveStation: station } = (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => Record<string, unknown>;
            __perspectiveStation: (label?: string) => Record<string, unknown>;
          };
        }
      ).window;
      world.frame(4);
      station('home');
      world.frame(6);
      const held = probe();
      assert.equal(held.gpuTimer, 'timing');
      // Six frames into the station, a result two frames late: the first
      // three have landed, and each read exactly what the frame cost.
      assert.equal(held.gpuFrames, 3);
      assert.equal(held.avgGpuMs, 3.2);
      assert.equal(held.worstGpuMs, 3.2);
      assert.equal(held.gpuDropped, 0);
      assert.equal(world.gl.timedPasses, world.gl.passes, 'no pass was drawn outside the timer');
      assert.ok(world.gl.passes >= 10, 'and the frames above were drawn');
      // A fresh station starts from nothing rather than from the last reading.
      station('close');
      const opened = probe();
      assert.equal(opened.gpuFrames, 0);
      assert.equal(opened.avgGpuMs, null, 'no reading is null, never a zero');
      // What was shaded: the stub window's ratio of 1, on a 1280 × 720 host.
      assert.equal(held.pixelRatio, 1);
      assert.deepEqual(held.drawingBuffer, { width: 1280, height: 720 });
    } finally {
      world.teardown();
    }
    assert.equal(world.gl.context.live, 0, 'every query went with the view');
  });

  it('says why there is no GPU reading, and shades at the capped pixel ratio', async () => {
    for (const [gpu, state] of [
      [{}, 'unavailable'],
      [{ timer: { ns: 700, latency: 0 }, rendererName: 'SwiftShader driver' }, 'software'],
    ] as const) {
      const world = await boot({ gpu });
      try {
        world.frame(4);
        const reading = (
          globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
        ).window.__perspectiveProbe();
        assert.equal(reading.gpuTimer, state);
        assert.equal(reading.avgGpuMs, null);
        assert.equal(reading.gpuFrames, 0);
        assert.equal(world.gl.context.live, 0, `${state}: no query was made`);
      } finally {
        world.teardown();
      }
    }
    // A 2× display is held to gate 6's 1.5, and the drawing buffer follows.
    const stub = globalThis as unknown as { window: { devicePixelRatio: number } };
    stub.window.devicePixelRatio = 2;
    try {
      const world = await boot();
      try {
        const reading = (
          globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
        ).window.__perspectiveProbe();
        assert.equal(reading.pixelRatio, 1.5);
        assert.deepEqual(reading.drawingBuffer, { width: 1920, height: 1080 });
      } finally {
        world.teardown();
      }
    } finally {
      stub.window.devicePixelRatio = 1;
    }
  });

  it('prices a stall the page stayed visible through, and drops only a hidden gap (#286)', async () => {
    const world = await boot();
    // Skewed rather than stopped: the real clock still advances underneath, so
    // every interval stays positive and only the jump is the test's.
    const real = performance.now.bind(performance);
    let skew = 0;
    const clock = mock.method(performance, 'now', () => real() + skew);
    const doc = globalThis as unknown as { document: { hidden?: boolean } };
    try {
      const station = (
        globalThis as unknown as {
          window: { __perspectiveStation: (label?: string) => Record<string, number> };
        }
      ).window.__perspectiveStation;

      world.frame(2);
      station('stall');
      world.frame(2);
      skew += 3000;
      world.frame(2);
      const stalled = station('hidden');
      // The regression: a guard on the interval's *size* dropped this frame,
      // and on the first real-GPU drive a three-second freeze in plain view
      // read back as a station whose worst frame was 17.7 ms.
      assert.equal(stalled.stationFrames, 4, 'the stalled frame is still a frame');
      assert.ok(
        stalled.worstFrameMs! >= 3000,
        `and it is the station's worst, saw ${stalled.worstFrameMs}`
      );

      world.frame(1);
      doc.document.hidden = true;
      skew += 3000;
      world.frame(1);
      doc.document.hidden = false;
      world.frame(1);
      const hidden = station();
      assert.equal(hidden.stationFrames, 2, 'a gap the page spent hidden is not a frame');
      assert.ok(hidden.worstFrameMs! < 3000, `and is never the worst, saw ${hidden.worstFrameMs}`);
    } finally {
      clock.mock.restore();
      delete doc.document.hidden;
      world.teardown();
    }
  });

  it('takes the probes down with the view', async () => {
    const world = await boot();
    world.frame(2);
    const probes = globalThis as unknown as {
      window: {
        __perspectiveProbe?: unknown;
        __perspectiveStation?: unknown;
        __perspectiveLamps?: () => { units: unknown[]; structures: unknown[] };
      };
    };
    // Outside a production build gate 3's lamp reading comes up with the rest.
    const lamps = probes.window.__perspectiveLamps?.();
    assert.ok(lamps && Array.isArray(lamps.units) && Array.isArray(lamps.structures));
    world.teardown();
    assert.equal(probes.window.__perspectiveProbe, undefined, 'the reading went with it');
    assert.equal(probes.window.__perspectiveStation, undefined, 'and so did the boundary');
    assert.equal(probes.window.__perspectiveLamps, undefined, 'and the lamp reading');
  });

  it('is the only opinion about where the water is: project and resolve round-trip', async () => {
    const world = await boot();
    try {
      world.frame(3);
      // A point on the ground, projected to the screen and read back off it.
      // The two directions are what the chart uses to place every mark and to
      // interpret every click; if they ever disagree the marks drift off the
      // hulls they caption.
      const target = { x: 1800, y: 1700 };
      const depth = world.conn.seabedDepthAt(target.x, target.y);
      const projected = world.conn.projectPoint(target.x, target.y, depth);
      assert.ok(projected.visible, 'a point in the middle of the map is on screen');
      assert.ok(projected.pxPerM > 0, 'and has a positive local scale');

      const resolved = world.conn.resolveGround(projected.x, projected.y);
      assert.ok(
        Math.hypot(resolved.x - target.x, resolved.y - target.y) < CELL_M,
        `round-trip landed within a cell: ${JSON.stringify(resolved)} vs ${JSON.stringify(target)}`
      );
    } finally {
      world.teardown();
    }
  });

  it('follows the viewport when the window changes shape', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const centre = { x: 2000, y: 2000 };
      const before = world.conn.projectPoint(centre.x, centre.y, null);

      // A layout change: the shell hands both canvases a new box, and the
      // conn view learns about it through its ResizeObserver.
      world.connHost.clientWidth = 800;
      world.connHost.clientHeight = 1200;
      world.chartHost.clientWidth = 800;
      world.chartHost.clientHeight = 1200;
      world.app.resize(800, 1200);
      fireResizeObservers();
      world.frame(3);

      const after = world.conn.projectPoint(centre.x, centre.y, null);
      assert.ok(after.visible, 'the point is still on screen in the new shape');
      assert.notDeepEqual(
        { x: Math.round(before.x), y: Math.round(before.y) },
        { x: Math.round(after.x), y: Math.round(after.y) },
        'the projection moved with the viewport rather than staying on the old aspect'
      );
      assert.equal(world.conn.groundQuad().length, 4, 'the ground footprint is still a quad');
      assert.ok(drawInstructions(world.app.stage) > 0, 'and the chart redrew into the new box');
    } finally {
      world.teardown();
    }
  });

  it('degrades to a chart-only client when WebGL is unavailable', async () => {
    // The one path that has always been unreachable in a screenshot review,
    // because a machine that can take the screenshot has a GPU.
    const world = await boot({ webgl: false });
    try {
      world.frame(5);
      assert.equal(world.gl.ledger.frames, 0, 'nothing was rendered — there was nothing to render');
      // The chart still draws, and still asks the conn where things are; the
      // conn answers with its no-context fallbacks rather than throwing.
      assert.ok(drawInstructions(world.app.stage) > 0, 'the HUD is still on screen');
      assert.deepEqual(
        world.conn.resolveGround(640, 360),
        { x: 0, y: 0 },
        'a click resolves to the documented fallback rather than to an exception'
      );
    } finally {
      world.teardown();
    }
  });
});

describe('renderer smoke test: the water', () => {
  /** Every Points cloud in the conn scene, by how it is built: the snow sizes
   * its motes, the fauna stipple offsets its dots from an anchor, and the
   * embers carry neither. */
  function clouds(scene: Scene | null): {
    embers: Points | null;
    snow: Points | null;
    stipple: Points[];
  } {
    assert.ok(scene !== null, 'the conn rendered at least once');
    let embers: Points | null = null;
    let snow: Points | null = null;
    const stipple: Points[] = [];
    scene.traverse((object) => {
      if (!(object instanceof Points)) return;
      if (object.geometry.getAttribute('snowSize') !== undefined) snow = object;
      else if (object.geometry.getAttribute('aDot') !== undefined) stipple.push(object);
      else embers = object;
    });
    return { embers, snow, stipple };
  }

  it('draws the medium where there is no geometry, on two draw calls', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const scene = world.gl.lastScene;
      const { embers, snow } = clouds(scene);
      assert.ok(snow !== null, 'marine snow is in the scene');

      // The backdrop is the term that removes the horizon, and it has to draw
      // before everything and write no depth or it would be an occluder.
      assert.ok(scene !== null);
      const backdrop = scene.children.find(
        (child) => child instanceof Mesh && child.renderOrder === -1
      ) as Mesh | undefined;
      assert.ok(backdrop !== undefined, 'the backdrop is in the scene');
      const material = backdrop.material as { depthTest: boolean; depthWrite: boolean };
      assert.equal(material.depthTest, false, 'the backdrop never occludes');
      assert.equal(material.depthWrite, false);
      assert.equal(backdrop.frustumCulled, false, 'a clip-space quad has no world bounds');

      // The embers are the one thing in the scene the fog chunk must not
      // touch: they are additive, and mixing an additive fragment toward the
      // water colour makes a distant vent brighter the murkier the water is.
      assert.ok(embers !== null, 'the vent embers are in the scene');
      assert.equal(
        (embers as unknown as { material: { fog: boolean } }).material.fog,
        false,
        'an emitter loses light to the swim and gains none'
      );
    } finally {
      world.teardown();
    }
  });

  it('draws public life as stipple in the water, on one draw per kind (#867)', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const { stipple } = clouds(world.gl.lastScene);
      // docs/map-visuals.md §8: the canned match's two fields and two shoals
      // reach the conn view from the public layers, and cost two draws.
      assert.equal(stipple.length, 2, 'one Points per kind');
      for (const cloud of stipple) {
        assert.ok(cloud.visible && cloud.geometry.drawRange.count > 0, 'each kind has dots');
      }
      const withLife = world.gl.ledger.calls;

      // A sea with no public life in it draws neither, and the frame is two
      // calls lighter for it — the cost is the stipple's and nothing else's.
      const blank = cannedSnapshot(500);
      blank.shoals = [];
      blank.jellies = [];
      world.chart.applySnapshot(blank);
      world.conn.applySnapshot(blank);
      world.frame(3);
      assert.equal(world.gl.ledger.calls, withLife - 2);
      assert.ok(clouds(world.gl.lastScene).stipple.every((cloud) => !cloud.visible));

      // Between matches the colony goes with the rest of the world.
      world.conn.applySnapshot(cannedSnapshot(600));
      world.conn.resetForNewMatch();
      world.frame(1);
      assert.ok(clouds(world.gl.lastScene).stipple.every((cloud) => !cloud.visible));
    } finally {
      world.teardown();
    }
  });

  it('fogs exponentially, and reaches further the further the camera pulls back', async () => {
    const world = await boot();
    try {
      world.frame(2);
      const scene = world.gl.lastScene;
      assert.ok(scene !== null);
      const fog = scene.fog as FogExp2 | null;
      assert.ok(fog instanceof FogExp2, 'the water is an exponential medium, not a linear one');

      const close = fog.density;
      world.conn.focusWorld(CELL_M * COLS * 0.5, CELL_M * COLS * 0.5, 9000);
      world.frame(2);
      assert.ok(fog.density < close, 'a longer dolly sees further into the water');

      world.conn.focusWorld(CELL_M * COLS * 0.5, CELL_M * COLS * 0.5, 600);
      world.frame(2);
      assert.ok(fog.density > close, 'a shorter one sees less');
    } finally {
      world.teardown();
    }
  });

  it('hides nothing the player earned, at any density (#836)', async () => {
    const world = await boot();
    try {
      world.frame(3);

      // The same promise §11 makes of the acoustic veil, and it is a stronger
      // one here: the water hides only *distance*, and the only things
      // distance hides are the player's own hulls and the ground they stand
      // on. Turning it down reveals; it can never withhold. The chart painter
      // — which draws every mark the player earned — has no idea the water
      // exists, and this is what holds that true.
      const before = drawInstructions(world.app.stage);
      world.conn.setWaterDensity(0);
      world.frame(2);
      assert.equal(
        drawInstructions(world.app.stage),
        before,
        'no mark, ring or reading changes with the water'
      );

      const scene = world.gl.lastScene;
      const fog = scene?.fog as FogExp2;
      assert.equal(fog.density, 0, 'at zero there is no distance term at all');
      const { snow } = clouds(scene);
      assert.equal(snow?.visible, false, 'and no cloud to draw');

      world.conn.setWaterDensity(1);
      world.frame(2);
      assert.ok(fog.density > 0, 'and it comes back');
    } finally {
      world.teardown();
    }
  });

  it('draws the free-water study on eroded cell edges, and no other look', async () => {
    // docs/free-water-slice.md §9, "Crater walls": the study's ground is the
    // eroded heightfield (perspectiveTerrain.ts `seabedDepthAtM`, eroded),
    // and the probe says so; a shipped map stands on the bilinear one. The
    // ground read is the view's own (`__perspectiveSeabedM`, what the eye
    // clears and the props stand on), asked at a point between a rock
    // centre and an open one on the canned map, where the two differ.
    const probes = () =>
      (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => { ground: { eroded: boolean } };
            __perspectiveSeabedM: (x: number, z: number) => number;
          };
        }
      ).window;
    const terrain = cannedTerrain();
    const seed = seabedSeed(terrain);
    const rockTop = rockTopDepthM(terrain);
    // The point on the canned map where the two samples differ most: on a
    // scarp between two centres, since nothing differs at a centre.
    let x = 0;
    let z = 0;
    let plain = 0;
    let eroded = 0;
    for (let zi = 20; zi < ROWS * CELL_M; zi += 35) {
      for (let xi = 20; xi < COLS * CELL_M; xi += 35) {
        const a = seabedDepthAtM(terrain, seed, rockTop, xi, zi);
        const b = seabedDepthAtM(terrain, seed, rockTop, xi, zi, true);
        if (Math.abs(a - b) > Math.abs(plain - eroded)) [x, z, plain, eroded] = [xi, zi, a, b];
      }
    }
    assert.ok(Math.abs(plain - eroded) > 10, 'the premise: the two differ between centres');
    const shipped = await boot();
    try {
      shipped.frame(1);
      assert.equal(probes().__perspectiveProbe().ground.eroded, false);
      assert.equal(probes().__perspectiveSeabedM(x, z), plain);
    } finally {
      shipped.teardown();
    }
    const study = await boot({ look: 'free-water' });
    try {
      study.frame(1);
      assert.equal(probes().__perspectiveProbe().ground.eroded, true);
      assert.equal(probes().__perspectiveSeabedM(x, z), eroded);
    } finally {
      study.teardown();
    }
  });

  it('stands the study’s crater under its own water and on ground past its edge at High, and nowhere else (#1891)', async () => {
    // docs/art-direction.md, "The crater from above": in the free-water
    // study, at High, the water over a floor takes its light past the
    // column's knee, the ink overlay takes the same column, and the ground is
    // drawn on past the map's edge as one more lit draw of the world pass.
    // Low draws none of it, and neither does any other look.
    type Probes = {
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
      __perspectiveSplit: (on: boolean) => string;
      __perspectiveCamera: (x: number, z: number, distance?: number) => void;
      __perspectiveProbe: () => {
        waterColumnM: number;
        lidShade: number;
        graphicsQuality: { outerGround: { triangles: number; bytes: number } | null };
      };
    };
    const lit = (pass: Iterable<Object3D>): Mesh[] =>
      [...pass].filter((o) =>
        ((o as Mesh).material as Material | undefined)
          ?.customProgramCacheKey?.()
          // The ground past the edge takes one patch after the lit chain (#2017).
          .replace(/:outer-fall-1$/, '')
          .endsWith(':lit-ground-10')
      ) as Mesh[];
    const inkColumn = (scene: Scene | null): number | undefined => {
      let found: number | undefined;
      scene?.traverse((object) => {
        const material = (object as Mesh).material as Material | undefined;
        if (material?.customProgramCacheKey?.().endsWith('-overlay')) {
          const shader = { ...ShaderLib.basic, uniforms: {} as Record<string, { value: number }> };
          material.onBeforeCompile(shader as never, {} as never);
          found = shader.uniforms.uSurveyColumn?.value;
        }
      });
      return found;
    };
    const [KNEE_M, WHOLE_M] = HIGH_GRAPHICS.CRATER.COLUMN_KNEE_M;
    for (const look of ['standard', 'free-water'] as const) {
      const world = await boot({ look });
      try {
        const probes = (globalThis as unknown as { window: Probes }).window;
        probes.__perspectiveSplit(false);
        probes.__perspectiveCamera(2000, 2000, WHOLE_M + 1000);
        world.frame(3);
        assert.equal(probes.__perspectiveProbe().waterColumnM, 0, `${look}: Low has no column`);
        assert.equal(probes.__perspectiveProbe().lidShade, 0, `${look}: and takes no wall shade`);
        assert.equal(probes.__perspectiveProbe().graphicsQuality.outerGround, null);

        assert.equal(probes.__perspectiveQuality!('high'), 'high');
        world.frame(3);
        const report = probes.__perspectiveProbe();
        const grounds = world.gl.frameDraws.flatMap((pass) => lit(pass));
        if (look === 'standard') {
          assert.equal(report.waterColumnM, 0, 'a shipped map has no column at High');
          assert.equal(report.lidShade, 0, 'and takes no wall shade');
          assert.equal(report.graphicsQuality.outerGround, null);
          assert.equal(grounds.length, 1, 'and its one lit ground');
          assert.equal(inkColumn(world.gl.lastScene), 0, 'its ink fades by none');
        } else {
          assert.equal(report.waterColumnM, HIGH_GRAPHICS.CRATER.COLUMN_REACH_M);
          assert.equal(report.lidShade, 1, 'past the knee the walls’ shade is whole (#1950)');
          const outer = report.graphicsQuality.outerGround;
          assert.ok(outer !== null && outer.triangles > 0, 'the study stands ground past its edge');
          const side = HIGH_GRAPHICS.CRATER.OUTER.BAKE_PX;
          assert.equal(outer.bytes, Math.round((2 * side * side * 4 * 4) / 3));
          assert.equal(grounds.length, 2, 'the map’s lit ground and the ground past its edge');
          assert.ok(
            grounds.every((mesh) => mesh.layers.mask === 1 << WORLD_LAYER),
            'both in the world pass'
          );
          // The ground past the edge starts from the veil the map's edge
          // holds, at the map's vertex at the point clamped onto the map, and
          // drains across the fall to the floor ground nobody hears takes,
          // whole by the reach (#1949).
          loneListener(world);
          world.frame(1);
          // Told apart by where they stand, not by program: both carry the
          // ink's chunk since #1904. Only the ground past the edge has a
          // vertex west of the map.
          const westOfMap = (mesh: Mesh) => {
            const at = mesh.geometry.getAttribute('position');
            for (let v = 0; v < at.count; v++) if (at.getX(v) < 0) return true;
            return false;
          };
          const past = grounds.find(westOfMap)!;
          const map = grounds.find((m) => m !== past)!;
          assert.ok(past !== undefined && !westOfMap(map));
          // Its silt runs on past the edge as the map's does at High, as
          // relief, and the chart does not: the ink's carrier draws no stroke
          // (#1904), since the chart ends at the rim.
          const pastKey = (past.material as Material).customProgramCacheKey();
          assert.ok(pastKey.includes('seabed-detail-5-relief'), pastKey);
          assert.match(pastKey, /^survey-ink(-drawn)?-carrier:/);
          assert.ok(
            (map.material as Material).customProgramCacheKey().includes('seabed-detail-5-relief')
          );
          const at = map.geometry.getAttribute('position') as BufferAttribute;
          const mapShade = map.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
          const shadeAt = new Map<string, number>();
          let [widthM, heightM] = [0, 0];
          for (let v = 0; v < at.count; v++) {
            shadeAt.set(`${at.getX(v)}:${at.getZ(v)}`, mapShade.getX(v));
            widthM = Math.max(widthM, at.getX(v));
            heightM = Math.max(heightM, at.getZ(v));
          }
          const out = past.geometry.getAttribute('position') as BufferAttribute;
          const outShade = past.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
          // The floor: the shade of ground nobody hears, at the veil's whole
          // strength, which is the view's own until a player turns it down.
          // Nothing on this small map is out of the lone hull's hearing.
          const floor = Math.fround(VEIL_FLOOR_RGB.r);
          assert.ok([...shadeAt.values()].every((shade) => shade > floor));
          const { REACH_M } = HIGH_GRAPHICS.CRATER.OUTER;
          let drained = 0;
          for (let v = 0; v < out.count; v++) {
            const x = Math.min(widthM, Math.max(0, out.getX(v)));
            const z = Math.min(heightM, Math.max(0, out.getZ(v)));
            const edge = shadeAt.get(`${x}:${z}`)!;
            const past = Math.hypot(out.getX(v) - x, out.getZ(v) - z);
            const shade = outShade.getX(v);
            if (past === 0) {
              assert.equal(shade, edge, `vertex ${v} is the edge's own`);
            } else if (past >= REACH_M) {
              assert.ok(Math.abs(shade - floor) < 1e-6, `vertex ${v} reads as heard`);
            } else {
              const [lo, hi] = edge < floor ? [edge, floor] : [floor, edge];
              assert.ok(shade >= lo - 1e-6 && shade <= hi + 1e-6, `vertex ${v} leaves its drain`);
            }
            if (past === 0 && edge < 1) drained++;
          }
          assert.ok(drained > 0, 'the premise: the veil drains some of the edge');
          // The ink overlay reads the density the world pass does.
          assert.equal(inkColumn(world.gl.lastScene), 1 / HIGH_GRAPHICS.CRATER.COLUMN_REACH_M);
          // Under the knee, where a player commands from, there is no column.
          probes.__perspectiveCamera(2000, 2000, KNEE_M);
          world.frame(3);
          assert.equal(probes.__perspectiveProbe().waterColumnM, 0);
          assert.equal(inkColumn(world.gl.lastScene), 0);
          // Nor any wall shade, so the accepted cameras draw as they did (#1950).
          assert.equal(probes.__perspectiveProbe().lidShade, 0);
        }

        assert.equal(probes.__perspectiveQuality!('low'), 'low');
        probes.__perspectiveCamera(2000, 2000, WHOLE_M + 1000);
        world.frame(3);
        assert.equal(probes.__perspectiveProbe().waterColumnM, 0, `${look}: Low again has none`);
        assert.equal(probes.__perspectiveProbe().lidShade, 0, `${look}: nor any wall shade`);
        assert.equal(probes.__perspectiveProbe().graphicsQuality.outerGround, null);
        assert.deepEqual(lit(world.gl.frameDraws[0]!), [], 'and no lit ground');
      } finally {
        world.teardown();
      }
    }
  });

  it('gives the free-water study its reach and a second cloud on the eye, and no other look', async () => {
    // docs/free-water-slice.md §9, "Water medium": a study-only reach curve
    // and denser, nearer snow with parallax at the eye. Both ride the look,
    // so a shipped map gets neither.
    const snowClouds = (scene: Scene | null): Points[] => {
      assert.ok(scene !== null);
      const found: Points[] = [];
      scene.traverse((object) => {
        if (object instanceof Points && object.geometry.getAttribute('snowSize') !== undefined) {
          found.push(object);
        }
      });
      return found;
    };
    const probe = () =>
      (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => {
              distance: number;
              pitchDeg: number;
              waterReachM: number;
              focus: { xM: number; zM: number; depthM: number | null };
              eye: { xM: number; zM: number; depthM: number };
              snow: {
                far: number;
                near: number;
                nearAnchor: { xM: number; zM: number } | null;
                nearSpreadM: number | null;
              };
            };
          };
        }
      ).window.__perspectiveProbe();

    const shipped = await boot();
    try {
      shipped.frame(3);
      assert.equal(snowClouds(shipped.gl.lastScene).length, 1, 'one cloud on a shipped map');
      const report = probe();
      assert.equal(report.snow.near, 0);
      assert.equal(report.snow.nearAnchor, null);
      assert.equal(report.waterReachM, Math.round(waterReachM(report.distance)));
    } finally {
      shipped.teardown();
    }

    const study = await boot({ look: 'free-water' });
    try {
      study.frame(3);
      const clouds = snowClouds(study.gl.lastScene);
      assert.equal(clouds.length, 2, 'the study draws a second cloud');
      const report = probe();
      assert.equal(report.snow.near, STUDY_SNOW_NEAR_COUNT);
      assert.equal(report.waterReachM, Math.round(waterReachM(report.distance, true)));
      assert.ok(report.waterReachM < waterReachM(report.distance), 'and sees less far');
      // In orbit the shipped cloud wraps on the focus and the study's on the
      // nearest water the eye looks into: the one is the water the player
      // looks at, the other the water that parallaxes past the lens. The
      // orbit's eye here is in the air, so that is where its sight line
      // enters the water, eye height / tan(pitch) ahead on the plan.
      const anchor = report.snow.nearAnchor;
      assert.ok(anchor !== null);
      const anchors = clouds.map(
        (cloud) => (cloud.material as ShaderMaterial).uniforms.uFocus!.value
      );
      const onAnchor = anchors.filter(
        (a) => Math.round(a.x) === anchor.xM && Math.round(a.y) === anchor.zM
      );
      assert.equal(onAnchor.length, 1, 'exactly one cloud wraps on the reported anchor');
      assert.ok(report.eye.depthM < 0, 'the orbit eye is above the surface');
      const heightWorld = -report.eye.depthM * 0.22;
      const ahead = Math.hypot(anchor.xM - report.eye.xM, anchor.zM - report.eye.zM);
      const want = heightWorld / Math.tan((report.pitchDeg * Math.PI) / 180);
      assert.ok(Math.abs(ahead - want) < want * 0.02 + 2, `anchor ${ahead} ahead, wanted ${want}`);
      assert.ok(ahead > 10, 'and it is not the eye');
      const fog = study.gl.lastScene?.fog as FogExp2;
      assert.ok(Math.abs(fog.density - 1 / waterReachM(report.distance, true)) < 1e-9);

      // The slab's side is sized from the eye before the sway. Its motes sit
      // on a lattice that side scales, so a side that breathed with the heave
      // would slide every mote sideways while the camera rests: a current's
      // bearing, which the snow may never state. Across a heave the side holds
      // exactly, while the drawn eye moves.
      // Both anchors share x at yaw 0, so the near cloud is the one on the
      // anchor's z as well.
      const near = clouds.find((cloud) => {
        const at = (cloud.material as ShaderMaterial).uniforms.uFocus!.value;
        return Math.round(at.x) === anchor.xM && Math.round(at.y) === anchor.zM;
      })!;
      assert.ok(near !== undefined);
      const spread = (near.material as ShaderMaterial).uniforms.uSpreadM!.value as number;
      let nowMs = 0;
      const clock = mock.method(performance, 'now', () => nowMs);
      const eyes = new Set<number>();
      try {
        for (const at of [2_000, 6_500, 13_250]) {
          nowMs = at;
          study.frame(1);
          eyes.add(probe().eye.depthM);
          assert.equal(
            (near.material as ShaderMaterial).uniforms.uSpreadM!.value,
            spread,
            `the slab's side moved with the sway at ${at} ms`
          );
        }
      } finally {
        clock.mock.restore();
      }
      assert.ok(eyes.size > 1, 'the camera did sway while the side held');

      // Nor may the ground move it. With the focus on the seabed a pan over
      // relief lifts and drops the eye with the floor under the focus (the
      // canned shelf falls away south-east); the side is worked out at a
      // fixed depth instead, so a pan never re-lattices the cloud. A zoom
      // may, as the far cloud's side follows the dolly.
      assert.equal(probe().snow.nearSpreadM, Math.round(spread));
      const depths = new Set<number>();
      for (const [x, z] of [
        [600, 600],
        [1800, 1800],
        [3000, 2600],
      ]) {
        study.conn.focusWorld(x, z);
        study.frame(1);
        const after = probe();
        assert.equal(after.focus.depthM, null, 'the focus rests on the seabed');
        depths.add(after.eye.depthM);
        assert.equal(
          after.snow.nearSpreadM,
          Math.round(spread),
          `the side moved on the pan to ${x}, ${z}`
        );
      }
      assert.ok(depths.size > 1, 'the ground under the focus did change across the pan');
      study.conn.focusWorld(3000, 2600, report.distance * 2);
      study.frame(1);
      const zoomed = probe().snow.nearSpreadM!;
      assert.ok(zoomed > spread, 'a zoom out widens the slab');

      // A pinned depth is the player's own, and the side is sized at it even
      // where the clamp lifts the focus onto shallower ground: pin deeper than
      // the shelf's shallow north-west, pan onto it, and the focus rises with
      // the seabed while the side holds.
      // Back to the opening dolly first: zoomed out, both sides would meet
      // the slab's cap and the assertion would hold for the wrong reason.
      study.conn.focusWorld(3000, 2600, report.distance);
      study.conn.raiseFocusBy(100);
      study.frame(1);
      const pinned = probe();
      assert.ok(pinned.focus.depthM !== null, 'the focus is pinned in the column');
      const pinnedSide = pinned.snow.nearSpreadM!;
      study.conn.focusWorld(200, 200);
      study.frame(1);
      const lifted = probe();
      assert.ok(
        lifted.focus.depthM !== null && lifted.focus.depthM < pinned.focus.depthM!,
        'the clamp lifted the pin onto the shallow shelf'
      );
      assert.equal(lifted.snow.nearSpreadM, pinnedSide, 'and the side did not follow it');
    } finally {
      study.teardown();
    }

    // The look can also change between sessions (`setLook`, before any
    // terrain): the cloud comes with it and goes with it, disposed.
    const gl = new HeadlessWebGLRenderer();
    const late = new PerspectiveView();
    try {
      late.mount(
        createHost(1280, 720) as unknown as HTMLElement,
        () => gl.asRenderer(),
        gl.environment
      );
      late.setActive(true);
      pumpAnimationFrames();
      assert.equal(snowClouds(gl.lastScene).length, 1);
      assert.equal(late.setLook('free-water'), true);
      pumpAnimationFrames();
      const clouds = snowClouds(gl.lastScene);
      assert.equal(clouds.length, 2, 'entering the study adds the cloud');
      // The default camera sits 4,000 m out at 55°, past the near cloud's
      // fade, so the probe reports its anchor rather than its motes here.
      assert.ok(probe().snow.nearAnchor !== null);
      let disposed = 0;
      for (const cloud of clouds) cloud.geometry.addEventListener('dispose', () => disposed++);
      assert.equal(late.setLook('standard'), true);
      pumpAnimationFrames();
      assert.equal(snowClouds(gl.lastScene).length, 1, 'leaving it removes the cloud');
      assert.equal(disposed, 1, 'and disposes it');
      assert.equal(probe().snow.nearAnchor, null);
    } finally {
      late.destroy();
    }
  });
});

/**
 * The overlay's contact symbols, in the order they were first drawn: the
 * canned match's seven first, then whatever a test forges, in its order.
 */
function contactSymbols(app: HeadlessApplication): Graphics[] {
  const overlay = app.stage.children[0] as Container;
  return (overlay.children[5] as Container).children as Graphics[];
}

/** A symbol's stipple body, if it has one, and whether it is on the glass. */
function stippleOf(symbol: Graphics): Graphics | null {
  const found = symbol.children.find((child) => child.label === AGENT_STIPPLE_LABEL);
  return (found as Graphics | undefined) ?? null;
}

const showsStipple = (symbol: Graphics): boolean => stippleOf(symbol)?.visible === true;

/**
 * Everything a symbol puts on screen, as one string: where it stands, the
 * ink it queued, and which children it shows. Two contacts that draw the same
 * thing give the same string, whatever their ids.
 */
function inkOf(symbol: Graphics): string {
  return JSON.stringify({
    visible: symbol.visible,
    at: [symbol.position.x, symbol.position.y, symbol.scale.x],
    ink: symbol.context.instructions.map((instruction) => {
      const style = instruction.data.style as { color: number; alpha: number };
      const path = (instruction.data as { path?: GraphicsPath }).path;
      return {
        action: instruction.action,
        color: style.color,
        alpha: style.alpha,
        shapes: path?.shapePath.shapePrimitives.map(({ shape }) => shape),
      };
    }),
    shows: symbol.children.filter((child) => child.visible).map((child) => child.label),
  });
}

/** How many of public life's stipple clouds the conn scene holds. */
function publicStippleClouds(scene: Scene | null): number {
  assert.ok(scene !== null, 'the conn rendered at least once');
  let found = 0;
  scene.traverse((object) => {
    if (object instanceof Points && object.geometry.getAttribute('aDot') !== undefined) found++;
  });
  return found;
}

describe('renderer smoke test: classified fauna (#868)', () => {
  // docs/map-visuals.md §8: at Tier 3 a fauna contact is its species' shape in
  // dots and at Tier 4 the same shape denser, drawn in the overlay's contact
  // symbols (rung 7). The pure half — the shapes, the counts, the look — is
  // faunaAgentStipple.test.ts. This half is the renderer's: the gate below
  // Tier 3, the conn scene left alone, and a frame that allocates nothing.

  it('draws a sub-Tier-3 fauna contact exactly as it draws a hull', async () => {
    // The server never attaches `fauna` below Tier 3, so a real snapshot
    // proves nothing about this gate. The payload is forged: an animal at
    // Tier 1 and Tier 2, each beside a hull at the same tier and the same
    // place, which it must be indistinguishable from (docs/bestiary.md §3).
    const world = await boot();
    try {
      world.frame(3);
      const forged = cannedSnapshot(360);
      const tick = forged.tick;
      forged.contacts = [
        {
          id: 901,
          tier: ResolutionTier.Contact,
          x: 1400,
          y: 1300,
          fauna: FaunaSpecies.Ashgrazer,
          tick,
        },
        { id: 902, tier: ResolutionTier.Contact, x: 1400, y: 1300, tick },
        {
          id: 903,
          tier: ResolutionTier.Bearing,
          x: 2200,
          y: 2000,
          depth: 1500,
          fauna: FaunaSpecies.Sounder,
          tick,
        },
        { id: 904, tier: ResolutionTier.Bearing, x: 2200, y: 2000, depth: 1500, tick },
      ];
      world.chart.applySnapshot(forged);
      world.conn.applySnapshot(forged);
      world.frame(2);

      const [faunaT1, hullT1, faunaT2, hullT2] = contactSymbols(world.app).slice(-4);
      assert.ok(faunaT1 && hullT1 && faunaT2 && hullT2, 'four forged symbols drawn');
      assert.ok(faunaT1.context.instructions.length > 0, 'the Tier-1 animal is its column');
      assert.equal(inkOf(faunaT1), inkOf(hullT1), 'a Tier-1 animal draws what a Tier-1 hull does');
      assert.ok(faunaT2.context.instructions.length > 0, 'the Tier-2 animal is its blob');
      assert.equal(inkOf(faunaT2), inkOf(hullT2), 'a Tier-2 animal draws what a Tier-2 hull does');
      for (const symbol of [faunaT1, faunaT2]) {
        assert.ok(stippleOf(symbol) === null, 'no dots were ever made for it');
      }

      // The positive control: the canned match's Tier-3 Draymaw, a ghost now,
      // is its shape in dots, so the probe above can see a stipple at all.
      const draymaw = contactSymbols(world.app)[5]!;
      assert.ok(showsStipple(draymaw), 'a Tier-3 animal is drawn as stipple');
    } finally {
      world.teardown();
    }
  });

  it('hides a creature’s dots the frame it is demoted below Tier 3', async () => {
    const world = await boot();
    const real = performance.now.bind(performance);
    let skew = 0;
    const clock = mock.method(performance, 'now', () => real() + skew);
    try {
      world.frame(3);
      const at = (tier: ResolutionTier, tick: number) => {
        const snapshot = cannedSnapshot(tick);
        const hollow: Contact = { id: 905, tier, x: 2000, y: 2000, depth: 1800, tick };
        if (tier >= ResolutionTier.Classification) hollow.fauna = FaunaSpecies.Hollow;
        snapshot.contacts = [hollow];
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
      };

      at(ResolutionTier.Classification, 360);
      // A second past its arrival, so the mark is faded in and a twentieth
      // of the way to a ghost.
      skew += 1000;
      world.frame(1);
      const hollow = contactSymbols(world.app).at(-1)!;
      const dots = stippleOf(hollow);
      assert.ok(dots !== null && dots.visible, 'classified: the shape in dots');
      assert.equal(dots.tint, FAUNA_COLOR, 'in the palette’s fauna colour');
      const alpha = TIER_STYLE[ResolutionTier.Classification].alpha;
      assert.ok(
        Math.abs(dots.alpha - alpha * 0.95) < 0.01,
        `at the contact's own alpha, saw ${dots.alpha}`
      );

      // The server now resolves it only to a bearing, and drops `fauna`.
      at(ResolutionTier.Bearing, 365);
      world.frame(1);
      assert.equal(showsStipple(hollow), false, 'demoted: the dots go the same frame');

      at(ResolutionTier.Classification, 370);
      world.frame(1);
      // Identity as a boolean: a failed `equal` on two Pixi objects has the
      // reporter inspect both whole scene graphs, which never finishes.
      assert.ok(stippleOf(hollow) === dots, 'and the same body comes back when it is earned');
      assert.ok(dots.visible);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('draws a whole roster at Tier 4 without touching the conn scene', async () => {
    const world = await boot();
    try {
      // The whole map in shot, so every creature below is on the glass.
      world.conn.focusWorld(CELL_M * COLS * 0.5, CELL_M * COLS * 0.5, 9000);
      const bare = cannedSnapshot(360);
      bare.contacts = bare.contacts.filter((contact) => contact.fauna === undefined);
      world.chart.applySnapshot(bare);
      world.conn.applySnapshot(bare);
      world.frame(5);
      const calls = world.gl.ledger.calls;
      const triangles = world.gl.ledger.triangles;
      assert.equal(publicStippleClouds(world.gl.lastScene), 2);

      // Every creature a full map seeds, of the roster's mix, all tracked.
      const species = DRIFT_ROSTER.flatMap((row) =>
        new Array<FaunaSpecies>(row.count).fill(row.species)
      );
      assert.equal(species.length, 48);
      const teeming = cannedSnapshot(365);
      teeming.contacts = [
        ...bare.contacts,
        ...species.map((fauna, i): Contact => ({
          id: 2000 + i,
          tier: ResolutionTier.Track,
          x: 500 + (i % 8) * 430,
          y: 500 + Math.floor(i / 8) * 520,
          depth: 900,
          hp: 40,
          maxHp: 100,
          fauna,
          tick: 365,
        })),
      ];
      world.chart.applySnapshot(teeming);
      world.conn.applySnapshot(teeming);
      world.frame(5);

      const creatures = contactSymbols(world.app).slice(-48);
      assert.equal(creatures.filter(showsStipple).length, 48, 'every creature is its dots');
      // Gate 6's counted half, and gate 5's conn half: the animals are overlay
      // ink, so the conn scene draws exactly what it drew without them. The
      // public clouds are still the two, and no probe key names a contact.
      assert.equal(world.gl.ledger.calls, calls, 'no draw call for any creature');
      assert.equal(world.gl.ledger.triangles, triangles, 'and no triangle');
      assert.equal(publicStippleClouds(world.gl.lastScene), 2, 'public life is still two draws');
      const probe = (
        globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
      ).window.__perspectiveProbe();
      assert.equal(
        Object.keys(probe).some((key) => key.includes('contact')),
        false
      );

      // A held camera: thirty frames build nothing and swap no pattern. A
      // frame picks a shared pattern and writes a tint and an alpha.
      const identities = treeIdentities(world.app.stage);
      const patterns = creatures.map((symbol) => stippleOf(symbol)!.context);
      world.frame(30);
      assert.deepEqual(treeIdentities(world.app.stage), identities, 'no display object allocated');
      assert.ok(
        creatures.every((symbol, i) => stippleOf(symbol)!.context === patterns[i]),
        'every body kept its pattern'
      );
    } finally {
      world.teardown();
    }
  });

  it('recycles a swept creature’s body rather than destroying it', async () => {
    // A body draws a shared pattern and Pixi's destroy leaves it subscribed to
    // it, so the pool keeps swept bodies for the next creature instead.
    const world = await boot();
    try {
      world.frame(3);
      const draymaw = contactSymbols(world.app)[5]!;
      const body = stippleOf(draymaw)!;
      assert.ok(body.visible);

      // The contact ghosts out: twenty seconds of wall clock, forged.
      const real = performance.now.bind(performance);
      const clock = mock.method(performance, 'now', () => real() + 21_000);
      try {
        const gone = cannedSnapshot(360);
        gone.contacts = [];
        world.chart.applySnapshot(gone);
        world.frame(2);
        assert.equal(body.destroyed, false, 'the body outlives its symbol');
        assert.ok(body.parent === null, 'but leaves the tree with it');

        const back = cannedSnapshot(420);
        world.chart.applySnapshot(back);
        world.frame(2);
      } finally {
        clock.mock.restore();
      }
      const returned = contactSymbols(world.app).find((symbol) => stippleOf(symbol) !== null);
      assert.ok(
        returned !== undefined && stippleOf(returned) === body,
        'the next creature wears it'
      );
    } finally {
      world.teardown();
    }
  });
});

describe('a held key acts once (#1348)', () => {
  it('takes no second toggle from a held key', async () => {
    // docs/ui-ux.md §9. Auto-repeat ran the action again on every repeat, and
    // the toggles read the selection off the last snapshot: a held Space flipped
    // Silent Running at the snapshot rate and ended wherever the release landed.
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      const toggles = () => world.log.calls.filter((call) => call.name === 'onToggleSilent').length;
      dispatchWindow('keydown', { code: 'Space', repeat: false });
      assert.equal(toggles(), 1, 'the premise: a press toggles');
      for (let i = 0; i < 3; i++) dispatchWindow('keydown', { code: 'Space', repeat: true });
      assert.equal(toggles(), 1, 'the key, held, toggled again');
    } finally {
      world.teardown();
    }
  });

  it('takes no second recall from a held digit, nor a second menu from a held Esc', async () => {
    // A repeat lands inside the double tap's window, so a held digit centred
    // the camera; and a held Esc opened the menu on every repeat.
    const world = await boot();
    try {
      const conn = world.conn as unknown as { target: { x: number; z: number } };
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });
      world.chart.focusOn(500, 500);
      dispatchWindow('keydown', { code: 'Digit1' });
      const at = { x: conn.target.x, z: conn.target.z };
      for (let i = 0; i < 3; i++) dispatchWindow('keydown', { code: 'Digit1', repeat: true });
      assert.deepEqual({ x: conn.target.x, z: conn.target.z }, at, 'a held digit centred');

      const menus = () => world.log.calls.filter((call) => call.name === 'onOpenMenu').length;
      dispatchWindow('keydown', { code: 'Escape' });
      for (let i = 0; i < 3; i++) dispatchWindow('keydown', { code: 'Escape', repeat: true });
      assert.equal(menus(), 1, 'a held Esc opened the menu again');
    } finally {
      world.teardown();
    }
  });
});

describe('renderer smoke test: input and teardown', () => {
  /**
   * The mission hold, through the input path rather than through the predicate.
   *
   * `movementHolds.test.ts` holds `heldWholly` and `movableIn`, which is the
   * rule; this is the wiring, and the wiring is what #708 got wrong twice. The
   * harvest branch of the context order handed its harvesters straight to the
   * server without ever consulting the hold, so the one gesture that reaches a
   * held hull was the one nobody filtered — and because a harvest order
   * republishes `MoveOrder` at 60 Hz against a 5 Hz clamp, the hull did not
   * twitch, it left. Asserted on the callbacks because those are what crosses
   * the wire: an order not sent is an order the server never has to refuse.
   */
  it('sends no order at all for a hull the mission is holding', async () => {
    /**
     * Both gestures, in one drive, with the hold on or off.
     *
     * The second right-click is the one #722's own review found missing. With
     * only a harvester selected and the click on a node, `handleContextOrder`
     * takes the harvest branch and `rest` — everything in the selection that is
     * *not* a harvester — is empty either way, so the `onMoveOrder` assertion
     * below used to hold whether the guard was there or not. The open-water
     * click reaches `movable` on the move branch instead, which is the path
     * that can actually fail.
     *
     * And the free leg is what proves the water click is open water: if the
     * offset happened to land on a node, the harvest branch would swallow it
     * again and the held leg would pass for the old reason. Ordered and named
     * rather than asserted only as an absence.
     */
    const drive = async (held: boolean): Promise<string[]> => {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        const harvester = snapshot.units.find((unit) => unit.throttle !== undefined);
        assert.ok(harvester !== undefined, 'the canned match has no harvester to hold');
        if (held) {
          world.chart.setMissionHolds([
            { unitId: harvester.id, reason: MovementHoldReason.Unreleased },
          ]);
        }
        world.chart.focusOn(harvester.x, harvester.y);
        world.frame(2);

        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(harvester.x, harvester.y, harvester.depth);
        assert.ok(at.visible, 'the camera is looking at the hull we are about to click');
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);

        // Right-click the field. This is the branch that used to bypass the
        // hold; a harvest order is a movement order and the shell may not send
        // one for a hull that is going nowhere.
        const node = cannedNodes()[0]!;
        const onField = world.conn.projectPoint(node.x, node.y, node.depth);
        // A right click is a press and a release: the order is given on release
        // (docs/ui-ux.md §9), so the press can still become the left + right drag.
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 2,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: onField.x,
            clientY: onField.y,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        }

        // Right-click open water, the same screen offset the plain move-order
        // case below uses to clear this very node.
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 2,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x + 120,
            clientY: at.y + 40,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        }

        return world.log.names();
      } finally {
        world.teardown();
      }
    };

    // The control, and it is load-bearing twice over: it proves both branches
    // are reachable in this arrangement, and it proves the water click is not
    // quietly landing on the field.
    const free = await drive(false);
    assert.ok(free.includes('onHarvestOrder'), `no harvest order at all, saw ${free.join(', ')}`);
    assert.ok(free.includes('onMoveOrder'), `no move order at all, saw ${free.join(', ')}`);

    const sent = await drive(true);
    assert.ok(!sent.includes('onHarvestOrder'), 'a held hull was sent to a field');
    assert.ok(!sent.includes('onMoveOrder'), 'a held hull was sent anywhere');
  });

  /**
   * The `W` key, which armed attack-move over a held selection — #722.
   *
   * ENGAGE, the *button* for the same action, has carried the hold as its
   * refusal since #708; the key never asked. §10.5 is about the action rather
   * than the affordance — the player "learns the rule before pressing, because
   * a refusal delivered afterwards teaches nothing" — so an armed mode whose
   * click the server throws away is that refusal deferred, whichever hand
   * reached it.
   *
   * It was worse on the key than on the button and #719 is why: the held hint
   * line replaced the movement bindings, and `ATTACK-MOVE armed` is one of
   * them, so the mode was armed with nothing on screen saying so or saying
   * that ESC cancels it.
   *
   * Hence the shape — arm, then *lift* the hold, then act. Asserting while the
   * hold is up would pass with the bug in, because the hold owns both the bar
   * and the order path either way.
   *
   * **What is asserted is the order, not the bar.** The refusal this fix adds
   * occupies the hint line for `REFUSAL_MS` (`hintLine`'s first branch), so a
   * bar that fails to say `ATTACK-MOVE armed` proves only that something else
   * is written there — a later change that armed the mode *and* refused would
   * read as a pass. The armed mode's one real effect is what a left click on
   * the water becomes, so that is the assertion; the bar is checked second,
   * for the half of the defect that is about what the player can see.
   */
  it('arms no attack-move on a selection the mission is holding whole', async () => {
    const armed = async (
      held: boolean
    ): Promise<{ ordered: boolean; bar: string | null; reason: string | null }> => {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        // A hull with no throttle: `hintLine` answers for a harvester before
        // it ever reaches the armed branch, so a harvester cannot see this.
        const fighter = snapshot.units.find((unit) => unit.throttle === undefined);
        assert.ok(fighter !== undefined, 'the canned match has no fighter to arm');
        if (held) {
          world.chart.setMissionHolds([
            { unitId: fighter.id, reason: MovementHoldReason.Unreleased },
          ]);
        }
        world.chart.focusOn(fighter.x, fighter.y);
        world.frame(2);

        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(fighter.x, fighter.y, fighter.depth);
        assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);

        dispatchWindow('keydown', { code: 'KeyW' });
        // The hold comes off, so nothing downstream can refuse on its own
        // account and what happens next is the mode's doing alone. Nothing
        // re-presses the key.
        world.chart.setMissionHolds([]);
        world.frame(1);
        const bar = textSaying(world.app.stage, 'ATTACK-MOVE armed');
        // `movementHolds.ts`'s own `HOLD_TEXT` for `Unreleased`, which is
        // §10.5's wording rather than this component's markup. Read after the
        // hold is lifted on purpose: `refuse` parks its reason on the bar for
        // `REFUSAL_MS`, so what is on screen here is the press answering for
        // itself rather than the steady-state held line.
        const reason = textSaying(world.app.stage, 'held — not released yet');

        // The water, left button: the one thing an armed mode does.
        // Press and release: an armed click is given on release, as a right
        // click is, so the press can still become the left + right drag (§9).
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x + 140,
            clientY: at.y + 60,
            shiftKey: false,
          });
        }
        return { ordered: world.log.first('onAttackMoveOrder') !== undefined, bar, reason };
      } finally {
        world.teardown();
      }
    };

    // The control first, because it is what makes the case below mean
    // anything: the key does arm, the click does become an attack-move, and
    // this test can see both when they happen.
    const free = await armed(false);
    assert.ok(free.ordered, 'the control never armed at all, so the case below proves nothing');
    assert.ok(free.bar !== null, 'the control armed without the bar ever saying so');
    assert.equal(free.reason, null, 'nothing was refused, so nothing should be giving a reason');

    const held = await armed(true);
    assert.equal(
      held.ordered,
      false,
      'the W key armed an attack-move over a selection the mission is holding'
    );
    assert.equal(held.bar, null, 'and the bar announced a mode that should not have armed');
    // The other half of the fix, and the half an absence cannot hold: §7 wants
    // the refusal *stated*, and ENGAGE's mirror is its `refusal`, not merely
    // its greying. Without this, deleting `this.refuse(held)` and keeping the
    // bare `return` leaves the whole suite green — the press would fail
    // silently, which is the half of #722 item 3 that made the key worse than
    // the button rather than merely different.
    assert.equal(held.reason, 'held — not released yet', 'the refused press never said why');
  });

  /**
   * Both routes to attack-move under a weapons lock — #989.
   *
   * ENGAGE greyed under the lock with no `refusal`, so a press said nothing,
   * and `W` armed anyway: the click painted an attack-move for what
   * `orderAttackMove` turns into a plain move. §7 wants the grey-out "with a
   * reason attached", never silently, and the mission's reason is the one.
   *
   * The #722 test's shape, for its reason: arm, *lift* the lock, then click,
   * so the order is the press's doing alone. The button is pressed where its
   * label is drawn — `paintCommandBar` centres the label on the cell, and
   * `pressBarButton` hit-tests the same cell.
   */
  it('arms no attack-move under a weapons lock, from the key or ENGAGE', async () => {
    const reason = 'weapons cold — the hardpoints are on the table';
    const armed = async (
      route: 'key' | 'button',
      locked: boolean
    ): Promise<{ ordered: boolean; bar: string | null; reason: string | null }> => {
      const world = await boot();
      try {
        const fighter = cannedSnapshot().units.find((unit) => unit.throttle === undefined);
        assert.ok(fighter !== undefined, 'the canned match has no fighter to arm');
        if (locked) world.chart.setMissionLocks([{ ability: 'weapons', reason }]);
        world.chart.focusOn(fighter.x, fighter.y);
        world.frame(2);

        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(fighter.x, fighter.y, fighter.depth);
        assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);

        if (route === 'key') {
          dispatchWindow('keydown', { code: 'KeyW' });
        } else {
          const engage = barLabel(world, 'ENGAGE');
          canvas.dispatch('pointerdown', {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: engage.x,
            clientY: engage.y,
          });
        }
        world.chart.setMissionLocks([]);
        world.frame(1);
        const bar = textSaying(world.app.stage, 'ATTACK-MOVE armed');
        const said = textSaying(world.app.stage, reason);

        // Press and release: an armed click is given on release, as a right
        // click is, so the press can still become the left + right drag (§9).
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x + 140,
            clientY: at.y + 60,
            shiftKey: false,
          });
        }
        return {
          ordered: world.log.first('onAttackMoveOrder') !== undefined,
          bar,
          reason: said,
        };
      } finally {
        world.teardown();
      }
    };

    for (const route of ['key', 'button'] as const) {
      // The control: unlocked, this route arms and the click is an attack-move.
      const free = await armed(route, false);
      assert.ok(
        free.ordered,
        `${route}: the control never armed, so the case below proves nothing`
      );
      assert.ok(free.bar !== null, `${route}: the control armed without the bar saying so`);
      assert.equal(free.reason, null, `${route}: nothing was refused, yet a reason is showing`);

      const locked = await armed(route, true);
      assert.equal(locked.ordered, false, `${route}: armed an attack-move under a weapons lock`);
      assert.equal(locked.bar, null, `${route}: the bar announced a mode that should not arm`);
      assert.equal(locked.reason, reason, `${route}: the refused press never said why`);
    }
  });

  it('turns a click and a right-click into a move order', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const hull = snapshot.units[0]!;
      world.chart.focusOn(hull.x, hull.y);
      world.frame(2);

      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      assert.ok(at.visible, 'the camera is looking at the hull we are about to click');

      canvas.dispatch('pointerdown', {
        button: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: at.x,
        clientY: at.y,
      });
      canvas.dispatch('pointerup', {
        button: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: at.x,
        clientY: at.y,
      });
      world.frame(1);

      // A right click is a press and a release: the order is given on release
      // (docs/ui-ux.md §9), so the press can still become the left + right drag.
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x + 120,
          clientY: at.y + 40,
          shiftKey: false,
          ctrlKey: false,
          metaKey: false,
        });
      }

      const order = world.log.first('onMoveOrder');
      assert.ok(order !== undefined, `expected a move order, saw ${world.log.names().join(', ')}`);
      assert.deepEqual(
        order[0],
        [hull.id],
        'the hull that was clicked is the hull that was ordered'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * A right click is given on release — docs/ui-ux.md §9, "A click is a point
   * in the water" (#1132). On release, so the press can still become the left
   * + right drag; from where it was pressed, with the press's modifiers, so a
   * hand that drifts or lets go of Shift before letting go of the button does
   * not move the order.
   */
  it('gives a right click on release, from the press, at the depth it landed on', async () => {
    const world = await boot();
    try {
      const hull = cannedSnapshot().units[0]!;
      world.chart.focusOn(hull.x, hull.y);
      world.frame(2);
      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      assert.ok(at.visible, 'the camera is looking at the hull we are about to click');
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);

      const press = { x: at.x + 120, y: at.y + 40 };
      canvas.dispatch('pointerdown', {
        button: 2,
        buttons: 2,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: press.x,
        clientY: press.y,
        shiftKey: true,
        ctrlKey: false,
        metaKey: false,
      });
      assert.equal(world.log.first('onMoveOrder'), undefined, 'nothing is ordered on the press');

      canvas.dispatch('pointerup', {
        button: 2,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: press.x + 30,
        clientY: press.y - 20,
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
      });
      const order = world.log.first('onMoveOrder');
      assert.ok(order !== undefined, `expected a move order, saw ${world.log.names().join(', ')}`);
      const water = world.conn.resolveWater(press.x, press.y);
      assert.deepEqual(
        order,
        [[hull.id], water.x, water.y, true, water.depthM],
        'the press’s point, its depth and its Shift — not the release’s'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * The left + right drag is the camera, and the chord is not timing-critical
   * (docs/ui-ux.md §9, §11): either button may land first. A browser reports
   * the second button as a move whose `buttons` mask holds both, which is how
   * this drives it. Neither click the presses were about to make is given.
   */
  it('turns a left + right press into the camera, in either order, and gives no click', async () => {
    const rig = (): { focus: { xM: number; zM: number; depthM: number | null } } =>
      (
        globalThis as unknown as {
          window: { __perspectiveProbe: () => Record<string, unknown> };
        }
      ).window.__perspectiveProbe() as never;

    for (const first of [0, 2] as const) {
      const world = await boot();
      try {
        const hull = cannedSnapshot().units[0]!;
        world.chart.focusOn(hull.x, hull.y);
        world.frame(2);
        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);
        world.log.calls.length = 0;
        const before = rig().focus;
        assert.equal(before.depthM, null, 'the premise: the focus starts on the seabed');

        const x = at.x + 120;
        const y = at.y + 40;
        const press = (type: string, button: number, buttons: number, dx = 0, dy = 0) =>
          canvas.dispatch(type, {
            button,
            buttons,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: x + dx,
            clientY: y + dy,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        press('pointerdown', first, first === 0 ? 1 : 2);
        press('pointermove', first === 0 ? 2 : 0, 3); // the other button joins
        press('pointermove', -1, 3, 40, 60); // across 40 px, and 60 px down
        press('pointermove', first, first === 0 ? 2 : 1, 40, 60); // one lets go
        press('pointerup', first === 0 ? 2 : 0, 0, 40, 60); // then the other

        world.frame(1);
        const after = rig().focus;
        assert.ok(after.xM < before.xM, `first ${first}: the drag across did not pan sideways`);
        assert.ok(after.depthM !== null, `first ${first}: the drag down did not raise the focus`);
        // Off the seabed under where the pan left the focus, which is where the
        // rise was measured from.
        const seabed = world.conn.seabedDepthAt(after.xM, after.zM);
        assert.ok(
          Math.abs(after.depthM - (seabed - 60 * FOCUS_DRAG_M_PER_PX)) <= 1,
          `first ${first}: 60 px down is ${60 * FOCUS_DRAG_M_PER_PX} m up, not ` +
            `${(seabed - after.depthM).toFixed(0)}`
        );
        for (const name of ['onMoveOrder', 'onAttackOrder', 'onHarvestOrder', 'onRallyOrder']) {
          assert.equal(world.log.first(name), undefined, `first ${first}: a click gave ${name}`);
        }
        assert.ok(
          textSaying(world.app.stage, '1 selected') !== null,
          `first ${first}: the left press resolved as a marquee and changed the selection`
        );
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * docs/ui-ux.md §2 puts the orders panel top-left, "clear of the depth
   * ribbon". The panel's `left` is `RIBBON_UNITS`, so the ribbon's labels have
   * to end inside that claim, or `SHELF` is drawn under the panel as it was at
   * x = 40 (#1650). Measured from the labels the ribbon actually drew.
   */
  it("keeps the ribbon's labels inside the edge the orders panel stands clear of (#1650)", async () => {
    const world = await boot();
    try {
      const corvette = cannedSnapshot().units.find((unit) => unit.id === 11)!;
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);

      const labels: Text[] = [];
      const walk = (node: Container): void => {
        if (!node.visible) return;
        if (node instanceof Text && ['LID', 'SHELF', 'MID', 'ABYSS', 'DUCT'].includes(node.text)) {
          labels.push(node);
        }
        for (const child of node.children) walk(child as Container);
      };
      walk(world.app.stage);
      assert.deepEqual(
        labels.map((label) => label.text).sort(),
        ['ABYSS', 'DUCT', 'LID', 'MID', 'SHELF'],
        'the premise: a selection draws the ribbon and all five of its names'
      );

      const column = RIBBON_LABEL_X;
      for (const label of labels) {
        assert.equal(label.x, column, `${label.text} left the label column`);
        assert.ok(
          label.x + label.width <= column + RIBBON_LABEL_ROOM,
          `${label.text} ends at ${label.x + label.width}, past the ${column + RIBBON_LABEL_ROOM} the panel clears`
        );
      }
      assert.ok(RIBBON_UNITS > column + RIBBON_LABEL_ROOM, 'the panel stands on the labels');
    } finally {
      world.teardown();
    }
  });

  /**
   * The same promise at the panel's foot. `.objectives` stands 60 units down
   * and is capped at the screen less `PANEL_CAP_UNITS`, so at its cap its foot
   * has to stay above the ribbon's depth readout, whose previews run under the
   * panel's left edge. Capped off the hint line alone, the foot covered the
   * readout's top 8 units (#1668). Since the glass the readout stands in a
   * capsule 44 units tall (docs/ui-ux.md §2, #2182), so the foot clears the
   * capsule's top, measured from the readout the ribbon drew inside it.
   */
  it("keeps the orders panel's cap clear of the ribbon's depth readout (#1668)", async () => {
    const world = await boot();
    try {
      const corvette = cannedSnapshot().units.find((unit) => unit.id === 11)!;
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);

      const readouts: Text[] = [];
      const walk = (node: Container): void => {
        if (!node.visible) return;
        // The ribbon's own column: the scope's range rings read in metres too.
        if (node instanceof Text && /^[\d,]+ m/.test(node.text) && node.x < RIBBON_UNITS) {
          readouts.push(node);
        }
        for (const child of node.children) walk(child as Container);
      };
      walk(world.app.stage);
      assert.equal(readouts.length, 1, 'the premise: a selection draws the depth readout');
      const readout = readouts[0]!;
      // The capsule the readout stands in, read off the renderer: its words
      // inside it, and its top what the panel's foot has to clear.
      const capsule = (
        world.chart as unknown as {
          readoutCapsule: { x: number; y: number; w: number; h: number } | null;
        }
      ).readoutCapsule;
      assert.ok(capsule !== null, 'the readout stands in its capsule');
      assert.ok(
        readout.y >= capsule.y && readout.y + readout.height <= capsule.y + capsule.h,
        `the readout at ${readout.y} stands outside its capsule at ${capsule.y}`
      );

      // App.css's `top: 60px`, the strip and its gap, then the content-box
      // max-height as App.css writes it, with the glass's padding and the 1 px
      // border top and bottom outside it; the scale is 100%. Read rather than
      // assumed: each navy's glass pads the panel by its small band (#2182),
      // and a cap that did not take the padding back stood on the readout.
      const rules = parseCss(APP_CSS);
      const declared = (selector: string, property: string): string => {
        const found = rules
          .filter((rule) => rule.condition === null && rule.selector === selector)
          .flatMap((rule) => rule.declarations)
          .filter(([name]) => name === property);
        assert.ok(found.length > 0, `App.css gives ${selector} a ${property}`);
        return found[found.length - 1]![1];
      };
      const cap = declared('.objectives', 'max-height');
      assert.equal(declared('[data-dress] .objectives', 'padding'), 'var(--dress-pad)');
      assert.equal(declared('[data-dress] .objectives', '--dress-pad'), 'var(--dress-band-small)');
      const pads = [
        0,
        ...['bronze', 'seaglass', 'slate', 'cyanotype'].map((dress) =>
          Number.parseFloat(declared(`[data-dress='${dress}']`, '--dress-band-small'))
        ),
      ];
      const footAt = (capUnits: number, pad: number): number => {
        const sum = cap
          .replace(/var\(--ui-scale(?:,\s*[^)]*)?\)/g, '1')
          .replace(/var\(--panel-cap-units(?:,\s*[^)]*)?\)/g, String(capUnits))
          .replace(/var\(--dress-pad(?:,\s*[^)]*)?\)/g, String(pad))
          .replace(/(\d+(?:\.\d+)?)vh/g, (_, n: string) =>
            String((Number(n) / 100) * world.app.screen.height)
          )
          .replace(/(\d+(?:\.\d+)?)px/g, '$1')
          .replace(/^calc\(([\s\S]*)\)$/, '$1');
        assert.match(sum, /^[\d.\s+\-*/()]+$/, `\`${cap}\` reads as arithmetic`);
        return 60 + (Function(`return (${sum});`)() as number) + 2 * pad + 2;
      };
      for (const pad of pads) {
        assert.ok(
          footAt(PANEL_CAP_UNITS, pad) < capsule.y,
          `padded by ${pad}, the panel's foot at ${footAt(PANEL_CAP_UNITS, pad)} covers the readout's capsule at ${capsule.y}`
        );
        assert.ok(
          footAt(CHROME_UNITS, pad) > capsule.y,
          "the control: a cap off the hint line alone reaches past the capsule's top"
        );
      }
    } finally {
      world.teardown();
    }
  });

  /**
   * Holding `Alt` previews the click under the cursor (docs/ui-ux.md §8): a
   * climb into open water says how long it takes, and a click on ground below a
   * selected hull's rating says the hull will stop short of it — following
   * stops where the ground falls past the rating, and never crushes
   * (docs/systems-depth.md §2).
   */
  it('previews the click under Alt, and says where following stops short of the floor', async () => {
    const world = await boot();
    try {
      // The Corvette, PR-2 through the Consortium's baseline, at 1,200 m.
      const corvette = cannedSnapshot().units.find((unit) => unit.id === 11)!;
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      dispatchWindow('keydown', { code: 'AltLeft' });
      const hover = (x: number, y: number) => {
        canvas.dispatch('pointermove', {
          button: -1,
          buttons: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: x,
          clientY: y,
        });
        world.frame(1);
      };

      // Home, over the trench: 3,200 m ground the Corvette is not rated for.
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      const trench = world.conn.projectPoint(3500, 3500, null);
      hover(trench.x, trench.y);
      const dive = textSaying(world.app.stage, 'DIVE');
      assert.ok(dive !== null, 'no dive preview over the trench');
      assert.match(dive, /FLOOR · PR EDGE/, `the preview read ${dive}`);
      assert.doesNotMatch(dive, /CRUSH/, 'following stops at the rating; it never crushes');

      // Raised into open water above the Corvette: a climb, and its seconds.
      world.conn.focusWorld(2000, 2000);
      world.conn.raiseFocusBy(1500);
      const centre = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(centre.x, centre.y);
      const rise = textSaying(world.app.stage, 'RISE');
      assert.ok(rise !== null, 'no climb preview in open water');
      assert.match(rise, /^RISE \d+s$/, `the preview read ${rise}`);

      // A metre above the Corvette's own depth: a climb inside the arrival
      // epsilon, which the depth system snaps to at once, so the move has no
      // vertical part to price, and the readout says so rather than `RISE 0s`.
      world.conn.raiseFocusBy(world.conn.focusDepth() - (corvette.depth - 1));
      const own = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(own.x, own.y);
      const level = textSaying(world.app.stage, 'LEVEL');
      assert.equal(level, 'LEVEL', `the preview at the hull's own depth read ${level}`);

      // A metre below it snaps too, so it is never charged the descent's SIG,
      // and a hull that is not silent pays nothing for it (#1246).
      world.conn.raiseFocusBy(-2);
      const below = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(below.x, below.y);
      const shallow = textSaying(world.app.stage, 'LEVEL');
      assert.equal(shallow, 'LEVEL', `a metre below a hull that is not silent read ${shallow}`);

      // Silent, the same metre costs the silence a deeper depth order breaks,
      // and the readout names that rather than a SIG it will not pay.
      const silent = cannedSnapshot();
      silent.units.find((unit) => unit.id === 11)!.silentRunning = true;
      world.chart.applySnapshot(silent);
      world.conn.applySnapshot(silent);
      world.frame(1);
      hover(below.x, below.y);
      const breaks = textSaying(world.app.stage, 'DIVE');
      assert.equal(breaks, 'DIVE · BREAKS SILENCE', `a metre below a silent hull read ${breaks}`);

      // A metre above it keeps the silence: only a deeper order breaks it.
      world.conn.raiseFocusBy(2);
      const above = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(above.x, above.y);
      const kept = textSaying(world.app.stage, 'LEVEL');
      assert.equal(kept, 'LEVEL', `a metre above a silent hull read ${kept}`);

      // Past the snap it is a dive, charged as one.
      world.conn.raiseFocusBy(-12);
      const past = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(past.x, past.y);
      const deeper = textSaying(world.app.stage, 'DIVE');
      assert.match(deeper ?? '', /^DIVE \d+ SIG$/, `eleven metres below the hull read ${deeper}`);

      // On the ground, a follow mark inside the snap breaks nothing, silent or
      // not: the follow mode holds its station without a depth order
      // (`depth.ts`). The silent Corvette a metre above the trench's follow
      // depth, which is the deepest a hull may be ordered.
      const deep = cannedSnapshot();
      const sunk = deep.units.find((unit) => unit.id === 11)!;
      sunk.silentRunning = true;
      sunk.depth = DEPTH.MAX_M - 1;
      world.chart.applySnapshot(deep);
      world.conn.applySnapshot(deep);
      world.frame(1);
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      const ground = world.conn.projectPoint(3500, 3500, null);
      hover(ground.x, ground.y);
      const held = textSaying(world.app.stage, 'LEVEL');
      assert.equal(held, 'LEVEL · FLOOR · PR EDGE', `a follow mark a metre down read ${held}`);

      // And a climb that ends below the rating still says so (§8): `CRUSH`
      // follows every first word, as the threat colour does.
      world.conn.raiseFocusBy(world.conn.focusDepth() - 2500);
      const climb = world.conn.projectPoint(3500, 3500, world.conn.focusDepth());
      hover(climb.x, climb.y);
      const crushed = textSaying(world.app.stage, 'RISE');
      assert.match(crushed ?? '', /^RISE \d+s · CRUSH$/, `a climb to 2,500 m read ${crushed}`);
    } finally {
      world.teardown();
    }
  });

  /**
   * The PR badge and the crush warning read the band the server says the hull
   * owns (docs/ui-ux.md §8). A bought refit is that band
   * (docs/systems-progression.md §2), and the roster alone read a refitted
   * hull one band low, with `PR EDGE` over ground its rating holds (#1245).
   */
  it("reads a refitted hull's own band, and rents nothing it owns (#1245)", async () => {
    const world = await boot();
    try {
      // The Corvette is PR-2 on the roster, at 1,200 m; refitted, it owns PR-3.
      const refitted = cannedSnapshot();
      const corvette = refitted.units.find((unit) => unit.id === 11)!;
      corvette.pressureRating = 3;
      world.chart.applySnapshot(refitted);
      world.conn.applySnapshot(refitted);
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      const badge = () => textContents(world.app.stage).filter((line) => /^PR\d/.test(line));
      assert.deepEqual(badge(), ['PR3'], 'owned, so it reads in the base and not as PR2+1');

      // Over the trench's 3,200 m ground the PR-2 Corvette stops short; the
      // refitted one follows the floor all the way down.
      dispatchWindow('keydown', { code: 'AltLeft' });
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      const trench = world.conn.projectPoint(3500, 3500, null);
      canvas.dispatch('pointermove', {
        button: -1,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: trench.x,
        clientY: trench.y,
      });
      world.frame(1);
      const dive = textSaying(world.app.stage, 'DIVE');
      assert.ok(dive !== null, 'no dive preview over the trench');
      assert.match(dive, /· FLOOR$/, `the refitted Corvette's preview read ${dive}`);

      // A Spire's grant on top is still rented, and still reads as rented.
      corvette.pressureBonus = 1;
      world.chart.applySnapshot(refitted);
      world.conn.applySnapshot(refitted);
      world.frame(1);
      assert.deepEqual(badge(), ['PR3+1'], 'the owned band, then the rented one');
    } finally {
      world.teardown();
    }
  });

  /**
   * The digits are the game's (docs/ui-ux.md §9): `1`–`9` recall a group,
   * `Ctrl` + digit assigns one, and `0` selects the army. The browser binds
   * the same chords to switching tabs and resetting the zoom, so a digit the
   * renderer handled must cancel the browser's default (#1220).
   */
  it('cancels the browser default on every digit it handles', async () => {
    const world = await boot();
    try {
      world.frame(2);
      let prevented = 0;
      const cancels = (code: string, held: Record<string, boolean> = {}): boolean => {
        const before = prevented;
        const preventDefault = (): void => {
          prevented += 1;
        };
        dispatchWindow('keydown', { code, ...held, preventDefault });
        dispatchWindow('keyup', { code, ...held });
        return prevented > before;
      };
      assert.ok(cancels('Digit2', { ctrlKey: true }), 'Ctrl + 2 assigns, and keeps the tab');
      assert.ok(cancels('Digit2', { metaKey: true }), 'so does Cmd + 2 on a Mac');
      assert.ok(cancels('Digit2'), 'a recall is the game’s too');
      assert.ok(cancels('Digit0', { ctrlKey: true }), 'Ctrl + 0 selects the army, not the zoom');
    } finally {
      world.teardown();
    }
  });

  it('detaches every listener it attached', async () => {
    const before = windowListenerCount();
    const world = await boot();
    world.frame(2);

    const canvas = world.app.canvas;
    assert.ok(canvas.listenerCount() > 0, 'the canvas is listening while mounted');
    assert.ok(windowListenerCount() > before, 'so is the window');

    world.teardown();

    assert.equal(canvas.listenerCount(), 0, 'the canvas listeners are gone');
    assert.equal(windowListenerCount(), before, 'and so are the window listeners');
    assert.equal(world.app.destroyed, true, 'the application was destroyed');
    assert.equal(world.gl.disposed, true, 'and the GL renderer was disposed');

    // A key pressed after teardown reaches nothing. This is the leak that
    // survives a StrictMode double-mount and drives the next match's camera.
    dispatchWindow('keydown', { code: 'KeyW' });
  });
});

describe('one click is armed at a time (#1335)', () => {
  it('gives the click to a build armed over an armed attack-move', async () => {
    // docs/ui-ux.md §9: the last one armed. `W` already dropped a pending
    // build, but a build key left an armed attack-move standing, and the click
    // the hint bar promised the Refinery went out as an attack-move.
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'KeyW' });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'ATTACK-MOVE armed') !== null, 'the premise: armed');
      dispatchWindow('keydown', { code: 'KeyR' });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'placing ') !== null, 'the premise: a build armed');

      // The water, pressed and released: an armed click is given on release.
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 700,
          clientY: 400,
        });
      }
      assert.equal(world.log.first('onAttackMoveOrder'), undefined, 'the click attack-moved');
      assert.equal(world.log.first('onBuild')?.[0], StructureKind.Refinery, 'and placed nothing');
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/audio-direction.md §12, "Three interface cues" (#1600): the renderer
 * says which of the three a click was, where the thing it says is drawn.
 * Whether it sounds is the engine's setting, asserted in audioEngine.test.ts.
 */
describe('the interface cues the renderer reports (#1600)', () => {
  const cues = (world: Booted): unknown[] =>
    world.log.calls.filter((call) => call.name === 'onInterfaceCue').map((call) => call.args[0]);

  it('reports an order where its marker paints, and nothing for a selection', async () => {
    const world = await boot();
    try {
      const hull = cannedSnapshot().units[0]!;
      world.chart.focusOn(hull.x, hull.y);
      world.frame(2);
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.deepEqual(cues(world), [], 'selecting a hull is not an order');

      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x + 120,
          clientY: at.y + 40,
        });
      }
      assert.ok(world.log.first('onMoveOrder') !== undefined, 'the premise: a move was sent');
      assert.deepEqual(cues(world), ['order'], 'one move, one order cue');
    } finally {
      world.teardown();
    }
  });

  it('reports a placement when the armed build is sent', async () => {
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'KeyR' });
      world.frame(1);
      assert.deepEqual(cues(world), [], 'arming is not placing');
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 700,
          clientY: 400,
        });
      }
      assert.equal(world.log.first('onBuild')?.[0], StructureKind.Refinery, 'the premise: placed');
      assert.deepEqual(cues(world), ['placed']);
    } finally {
      world.teardown();
    }
  });

  it('yields the hint line to a panel standing on its row, a clause at a time', async () => {
    // docs/free-water-slice.md §9: the study's legend takes the hint row's
    // right end, and at a raised UI scale a hint run under it reads as
    // covered. The shell hands the legend across as a floating panel, in
    // canvas px (panelRects.ts); the host here is 1280 by 720 at scale 1.
    const world = await boot();
    try {
      world.frame(2);
      const hint = (): Text => {
        let found: Text | undefined;
        const walk = (node: Container): void => {
          if (node instanceof Text && node.visible && node.text.includes('\u00b7')) found = node;
          for (const child of node.children) walk(child as Container);
        };
        walk(world.app.stage);
        assert.ok(found !== undefined, 'the premise: the hint line is drawn');
        return found;
      };
      const whole = hint().text;
      const rowTop = 720 - CONSOLE_HEIGHT - HINT_LINE_HEIGHT;
      // The floating panels over the water take nothing, wherever they stand:
      // they are handed over on their own path, and App.css stands them clear
      // of the row (panelRects.test.ts holds their feet, #1762), so even one
      // handed over across it is not read.
      world.chart.setPanelRects([
        { x: 800, y: 300, width: 470, height: 40 },
        { x: 800, y: 720 - 220 - 150, width: 470, height: 150 },
      ]);
      world.frame(2);
      assert.equal(hint().text, whole, 'the floating panels take nothing');
      // A hint-row panel clear of the row takes nothing either.
      world.chart.setHintRowPanels([{ x: 800, y: 300, width: 470, height: 40 }]);
      world.frame(2);
      assert.equal(hint().text, whole, 'a panel off the row takes nothing');
      // The legend's place: the row's right end.
      const legend = { x: 800, y: rowTop + 3, width: 470, height: 16 };
      world.chart.setHintRowPanels([legend]);
      world.frame(2);
      const yielded = hint();
      assert.notEqual(yielded.text, whole, 'the hint gave up a clause');
      assert.ok(whole.startsWith(yielded.text), 'and only from its end');
      assert.ok(yielded.x + yielded.width <= legend.x - 12, 'clear of the legend, with a gap');
      world.chart.setHintRowPanels([]);
      world.frame(2);
      assert.equal(hint().text, whole, 'and takes it back when the row is free');
    } finally {
      world.teardown();
    }
  });

  it('reports a refusal when the hint bar is handed its reason', async () => {
    const world = await boot();
    try {
      const broke = cannedSnapshot();
      broke.nodules = 0;
      world.chart.applySnapshot(broke);
      world.frame(2);
      dispatchWindow('keydown', { code: 'KeyR' });
      world.frame(1);
      const stats = structureStatsFor(StructureKind.Refinery);
      const refusal = `${stats.name}: ${priceOf(stats).nodules} nodules short`;
      assert.ok(textSaying(world.app.stage, refusal) !== null, 'the premise: the bar says why');
      assert.deepEqual(cues(world), ['refused'], 'the refusal the bar names, and only it');
    } finally {
      world.teardown();
    }
  });
});

/**
 * The top strip's explanations (#724) — docs/ui-ux.md §2, §7.
 *
 * The strip is Pixi text and its explanation is DOM, so the renderer's half of
 * the arrangement is reporting *where each readout is and what it says*. Two
 * properties matter and neither is visible from the component's side: that the
 * value a screen reader will speak is the string the strip actually drew, and
 * that reporting it does not cost a frame.
 *
 * The second is a counted assertion in this file's sense — calls made over a
 * known number of frames, never a stopwatch. A hover surface that republished
 * every frame would re-render the React shell at 60 Hz, which is the one thing
 * `GameCanvas`'s own header says it must never do.
 */
describe('renderer smoke test: the strip explains itself', () => {
  it('reports every readout the strip drew, with the strip’s own text', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();

    const published = booted.log.calls.filter((call) => call.name === 'onReadouts');
    assert.ok(published.length > 0, 'the strip is reported at all');
    const boxes = published.at(-1)!.args[0] as ReadoutBox[];
    const keys = boxes.map((box) => box.key);

    // Every account the canned snapshot carries, plus the two instruments and
    // the three right-hand readouts. Crystal and biomass are here because the
    // fixture has some of each; they are the two the strip hides at zero.
    for (const key of [
      'sig',
      'band',
      'tracked',
      'nodules',
      'crystal',
      'biomass',
      'berths',
      'draw',
      'contacts',
    ]) {
      assert.ok(keys.includes(key as ReadoutBox['key']), `${key} is explained`);
    }

    // The name a screen reader speaks is the cell's word and value as they
    // stand on the glass, not a second composition of the same numbers — so
    // the two cannot drift apart.
    const nodules = boxes.find((box) => box.key === 'nodules')!;
    const figure = cellValue(booted.app, 1, 'NODULES');
    assert.ok(figure !== null, 'the nodules cell has a value under its word');
    assert.equal(
      nodules.value,
      `NODULES ${figure.text}`,
      'the reported value is the cell the player is looking at'
    );
    assert.ok(nodules.width > 0 && nodules.height > 0, 'and it has a box to be hovered in');

    booted.teardown();
  });

  it('reports nothing further while the strip is unchanged', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    booted.frame();
    const settled = booted.log.calls.filter((call) => call.name === 'onReadouts').length;

    booted.frame(60);
    const after = booted.log.calls.filter((call) => call.name === 'onReadouts').length;
    // One second of frames at the rate the ticker runs, and not one republish:
    // the scratch is compared in place, so an unmoved strip costs no allocation
    // and no React render.
    assert.equal(after, settled, 'a strip that did not move is not reported again');

    booted.teardown();
  });

  it('never lays a control over a number that is not its own', async () => {
    const width = 1280;
    const booted = await boot({ width });
    booted.chart.setStatus('connected');
    // §11's ceiling on a window this wide, a HUD of 640 units, which is where
    // the strip collides with itself: it has given up all nine things it may
    // and still runs past its own count (§12.5, "What stands on the glass";
    // §13). What is held here is that the explanation surface refuses to point
    // at the wreckage.
    const scale = 2;
    booted.chart.setUiScale(scale);
    booted.frame(3);

    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];
    assert.ok(boxes.length > 0, 'the strip is still explained at the scale ceiling');

    // Against the glyphs the renderer actually drew, and deliberately not
    // against the other published boxes. A readout refused a control — for
    // running off the canvas, say — is still *drawn*, so a later control can
    // sit on top of it, and a boxes-against-boxes test is green in exactly that
    // case. It was: `BERTHS 6/24` was refused for overrunning the edge by two
    // pixels and the contact count's control was laid straight over it.
    const glyphs = stripGlyphs(booted.app, scale);
    assert.ok(
      glyphs.some((glyph) => glyph.x + glyph.width > width),
      'the premise: the strip runs off its own window'
    );
    assert.ok(glyphs.length > boxes.length, 'the strip drew more than it explained');

    for (const box of boxes) {
      for (const glyph of glyphs) {
        if (ownGlyph(box, glyph.text)) continue;
        const hits =
          box.x < glyph.x + glyph.width &&
          glyph.x < box.x + box.width &&
          box.y < glyph.y + glyph.height &&
          glyph.y < box.y + box.height;
        assert.ok(!hits, `the ${box.key} control covers "${glyph.text}", which is not its number`);
      }
    }

    booted.teardown();
  });

  it('gives the draw meter’s bar up before it reaches a readout, and covers it till then', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    // Unseen, so the draw is the last cell on the strip and its bar the ink
    // nearest the count: `TRACKED`'s well stands after it otherwise.
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
    });
    const { capacity, demand } = cannedSnapshot().draw;

    // The blind spot #757 was filed for. `recordStrip` reads the `Text`
    // objects the strip laid out, so the draw meter's bar — `Graphics`, and
    // the last thing on the row — was in no box at all, and a refusal that
    // compares readouts against readouts can refuse nothing for ink that
    // nothing recorded: the count kept a control over glyphs the bar printed
    // through. Two things hold it now. The bar is in its own readout's box,
    // the rule §3's meter and its two lines are under. And since 23 December
    // 2026 the strip gives the bar up before it reaches anything (§12.5).
    let barred = 0;
    let bare = 0;
    for (let step = 15; step <= 40; step++) {
      const scale = step / 20;
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const at = `${scale * 100}%`;
      const glyphs = stripGlyphs(booted.app, scale);
      const value = glyphs.find((glyph) => glyph.text === `${capacity}/${demand}`)!;
      assert.ok(value !== undefined, `${at}: the draw cell is on the strip`);
      const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
        .args[0] as ReadoutBox[];
      const draw = boxes.find((box) => box.key === 'draw')!;
      assert.ok(draw !== undefined, `${at}: the draw keeps its control`);
      assert.ok(
        boxes.some((box) => box.key === 'contacts'),
        `${at}: and so does the count`
      );

      const bar = drawSegments(booted.app, scale);
      const end = value.x + value.width;
      if (bar.length === 0) {
        bare += 1;
        // Nor is a bar that has gone left in the box it stood in.
        const past = (draw.x + draw.width - end) / scale;
        assert.ok(past < 10, `${at}: the control runs ${past} past a value with no bar`);
        continue;
      }
      barred += 1;
      // The rects are the bar and not some other ink of the same size: they
      // are a run that starts just right of the draw's value.
      assert.equal(bar.length, 12, at);
      assert.ok(bar[0]!.x > end && bar[0]!.x - end < 10 * scale, `${at}: not the draw's bar`);
      const last = bar.at(-1)!;
      assert.ok(draw.x + draw.width >= last.x + last.width, `${at}: its control stops short`);
      for (const glyph of glyphs) {
        if (glyph === value || glyph.text === 'DRAW') continue;
        assert.ok(
          !bar.some((seg) => seg.x < glyph.x + glyph.width && glyph.x < seg.x + seg.width),
          `${at}: the bar prints through "${glyph.text}"`
        );
      }
    }
    assert.ok(barred > 3 && bare > 3, `the premise: the bar stood at ${barred}, went at ${bare}`);

    booted.teardown();
  });

  it('quotes the same loud count as the label the line sits under', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();
    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];

    // `drawSigMeter` counts the hulls over SIG_BANDS.LOUD for §3's second line,
    // and the explanation quotes that count rather than filtering the set a
    // second time. The two sit one above the other on screen, so a second
    // filter is the "written twice" rule broken where it would be hardest to
    // notice — and nothing catches it unless the two are compared.
    const second = textSaying(booted.app.stage as unknown as Container, ' LOUD');
    assert.ok(second !== null, '§3’s second line is on the strip');
    const [, drawnLoud] = /(\d+) LOUD/.exec(second)!;
    const [, drawnUnits] = /(\d+) UNIT/.exec(second)!;
    const detail = boxes.find((box) => box.key === 'sig')!.detail;
    assert.match(
      detail,
      new RegExp(`\\b${drawnLoud} of ${drawnUnits} over `),
      `the line says "${detail}" while the label above it says "${second}"`
    );

    booted.teardown();
  });

  it('drops the economy a mission with nothing to build cannot move (#1586)', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const keys = (): string[] =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).map((box) => box.key);

    // Sorrowgate as the newcomer's walk met it: construction locked, no field
    // anywhere, six hulls against no grant and no draw either way. docs/ui-ux.md
    // §2 drops all three; the red `BERTHS 6/0` read as an error.
    booted.chart.setMissionLocks([
      { ability: 'construction', reason: "the court's water is not yours to build in" },
    ]);
    booted.chart.setNodes([]);
    const prologue = {
      ...cannedSnapshot(),
      nodules: 0,
      crystal: 0,
      biomass: 0,
      berths: { used: 6, granted: 0 },
      draw: { capacity: 0, demand: 0, satisfaction: 1 },
    };
    booted.chart.applySnapshot(prologue);
    booted.frame(2);
    for (const key of ['nodules', 'berths', 'draw']) {
      assert.ok(!keys().includes(key), `${key} stands on a strip with no economy`);
    }
    const stage = booted.app.stage as unknown as Container;
    for (const word of ['NODULES', 'BERTHS', 'DRAW']) {
      assert.equal(textSaying(stage, word), null, `${word} is still drawn`);
    }
    assert.ok(keys().includes('sig'), 'the permanent element stays');

    // Each comes back on its own cue under the same lock — a seen field (Shift
    // Change's quota is in Nodules), a grant, any draw made or asked for.
    booted.chart.setNodes(cannedNodes());
    booted.chart.applySnapshot({
      ...prologue,
      berths: { used: 2, granted: 6 },
      draw: { capacity: 4, demand: 0, satisfaction: 1 },
    });
    booted.frame(2);
    for (const key of ['nodules', 'berths', 'draw']) {
      assert.ok(keys().includes(key), `${key} stays dropped once it has something to say`);
    }

    // And with no lock the strip is the skirmish's, zeros and all.
    booted.chart.setMissionLocks([]);
    booted.chart.setNodes([]);
    booted.chart.applySnapshot(prologue);
    booted.frame(2);
    for (const key of ['nodules', 'berths', 'draw']) {
      assert.ok(keys().includes(key), `${key} is dropped from a strip with an economy`);
    }

    booted.teardown();
  });

  it('holds the economy back until a mission room’s first view lands (#1693)', async () => {
    // At the frames' width, where the cells keep their words: the words are
    // what is read for below.
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const stage = booted.app.stage as unknown as Container;
    const shown = (): string[] => textContents(stage).map((line) => line.trim());
    const tabs = (): string[] => barNames(booted).map((text) => text.text.trim());

    // A resumed Sorrowgate: the room's own state lands, the mission's view has
    // not, so nobody has said yet whether there is an economy. For 2.1 s that
    // read `NODULES 0 BERTHS 0/0 DRAW 0/0` and three build tabs over empty
    // water, then the court's lock arrived and took them all away.
    booted.chart.awaitMissionView();
    booted.chart.setNodes([]);
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      nodules: 0,
      crystal: 0,
      biomass: 0,
      berths: { used: 0, granted: 0 },
      draw: { capacity: 0, demand: 0, satisfaction: 1 },
    });
    booted.frame(2);
    for (const word of ['NODULES', 'BERTHS', 'DRAW']) {
      assert.equal(textSaying(stage, word), null, `${word} is drawn before the view says`);
    }
    for (const tab of ['BUILD', 'FOUNDRY', 'SLIPWAY']) {
      assert.ok(!tabs().includes(tab), `${tab} is on the tab strip before the view says`);
    }
    // The hint bar names no build key it would not honour (§7), pending or locked.
    const hinted = (): boolean => shown().some((line) => line.includes(' build  ·  '));
    assert.ok(!hinted(), 'the hint bar offers build keys before the view says');

    // A view that leaves construction open hands the strip and the tabs back:
    // unknown was the only bar.
    booted.chart.setMissionLocks([]);
    booted.frame(2);
    for (const word of ['NODULES', 'BERTHS', 'DRAW']) {
      // The strip's own word: the production card's column says two of the three.
      const onStrip = stripGlyphs(booted.app, 1).some((glyph) => glyph.text === word);
      assert.ok(onStrip, `${word} stays hidden once the view says`);
    }
    for (const tab of ['BUILD', 'FOUNDRY', 'SLIPWAY']) {
      assert.ok(tabs().includes(tab), `${tab} stays off the strip once the view says`);
    }
    assert.ok(hinted(), 'the hint bar keeps the build keys back once the view says');

    booted.teardown();
  });

  it('states no figure a snapshot carries before the first snapshot (#1719)', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    // Wide enough for the fleet block, whose `n HULLS · m STRUCTURES` line is
    // the console's one snapshot count; the strip carries every other.
    booted.chartHost.clientWidth = 1920;
    booted.chartHost.clientHeight = 1080;
    booted.connHost.clientWidth = 1920;
    booted.connHost.clientHeight = 1080;
    booted.app.resize(1920, 1080);
    fireResizeObservers();
    const stage = booted.app.stage as unknown as Container;
    // docs/ui-ux.md §2's list, each as the pattern its readout draws. The band
    // word is any line opening on one of the words the mix can print.
    const bands = [...SELF_BANDS.map((b) => b.label), selfMixFor(0, true).label].map((label) =>
      label.toUpperCase()
    );
    // A cell's figure is the glyph under its word (§12.5, "What stands on the
    // glass"), and §3's is the one after `SIG` on its line.
    const under = (word: string): string => cellValue(booted.app, 1, word)?.text ?? '';
    const afterSig = (): string => {
      const glyphs = stripGlyphs(booted.app, 1);
      const sig = glyphs.find((glyph) => glyph.text === 'SIG');
      if (sig === undefined) return '';
      const mid = sig.y + sig.height / 2;
      return (
        glyphs
          .filter((glyph) => glyph.x > sig.x && Math.abs(glyph.y + glyph.height / 2 - mid) < 12)
          .sort((a, b) => a.x - b.x)[0]?.text ?? ''
      );
    };
    const lines = (test: (line: string) => boolean): string[] => textContents(stage).filter(test);
    const figures: Array<[string, () => string[]]> = [
      ['the SIG figure', () => [afterSig()].filter((line) => /^\d+$/.test(line))],
      ['the band word', () => lines((line) => bands.some((band) => line.startsWith(band)))],
      [
        'a stockpile',
        () => ['NODULES', 'CRYSTAL', 'BIOMASS'].map(under).filter((line) => /^\d/.test(line)),
      ],
      ['BERTHS', () => [under('BERTHS')].filter((line) => /^\d+\/\d+$/.test(line))],
      ['DRAW', () => [under('DRAW')].filter((line) => /^\d+\/\d+$/.test(line))],
      ['the contact count', () => [under('CONTACTS')].filter((line) => /^\d+$/.test(line))],
      ['the clock', () => lines((line) => /^T\+\d/.test(line))],
      ['the unit count', () => lines((line) => / UNITS? \u00b7 \d+ LOUD$/.test(line))],
      ['the fleet count', () => lines((line) => /^\d+ HULLS? \u00b7 \d+ STRUCTURES?$/.test(line))],
      // The production card's title and column, at this width (§12.5).
      ['the yards running', () => lines((line) => /^\d+ YARDS? RUNNING$/.test(line))],
      ['the column', () => lines((line) => / covered$| banked$/.test(line))],
      ['a yard’s row', () => lines((line) => /^(building |idle$|withheld$|not built$)/.test(line))],
      // The fleet card's idle row says how many wait, or that none do (§12.5).
      ['the idle count', () => lines((line) => /^IDLE \u2014 /.test(line))],
    ];
    const drawn = (name: string): string[] => figures.find(([n]) => n === name)![1]();
    const keys = (): string[] =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).map((box) => box.key);

    // The positive control: with the boot's snapshot in hand, every figure is
    // drawn and the ones with a control offer it.
    booted.frame(2);
    for (const [name] of figures) {
      assert.notDeepEqual(drawn(name), [], `${name} is missing with a snapshot in hand`);
    }
    for (const key of ['sig', 'band', 'contacts']) {
      assert.ok(keys().includes(key), `no ${key} control with a snapshot in hand: ${keys()}`);
    }

    // Back to a room that has heard nothing, as a rematch or a resumed match
    // is. Every figure is then a default `resetForNewMatch` left, and the
    // canned map's Crystal field would keep `CRYSTAL 0` up on its own.
    booted.chart.resetForNewMatch();
    booted.frame(2);
    for (const [name] of figures) {
      assert.deepEqual(drawn(name), [], `${name} reads ${drawn(name)} before any snapshot`);
    }
    // What a hover or a screen reader is offered: the map name alone, which
    // the room sent with the map rather than with a snapshot.
    assert.deepEqual(keys(), ['map'], 'a readout control answers for a figure nobody sent');
    // §1.4 keeps the meter itself on screen, in §3's pre-snapshot form.
    assert.equal(afterSig(), '---', 'the SIG meter left the screen');
    assert.ok(textSaying(stage, 'connected'), 'the status stands in for the contact count');

    // The first snapshot hands them back, at the time it says.
    booted.chart.applySnapshot({ ...cannedSnapshot(), tick: 644 * SIM.TICK_HZ });
    booted.frame(2);
    for (const [name] of figures) {
      assert.notDeepEqual(drawn(name), [], `${name} stays hidden after a snapshot`);
    }
    for (const key of ['sig', 'band', 'contacts']) {
      assert.ok(keys().includes(key), `no ${key} control after a snapshot: ${keys()}`);
    }
    assert.ok(textSaying(stage, 'T+10:44'), `the clock does not read T+10:44`);

    booted.teardown();
  });

  it('says the meter counts every hull while an order is in force (#1586)', async () => {
    // At the frames' width: `ALL` lengthens the second line, and the canned
    // strip has no room for it at 1,280 px (§12.5).
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();
    const stage = booted.app.stage as unknown as Container;
    const sigBox = (): ReadoutBox =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).find((box) => box.key === 'sig')!;

    assert.doesNotMatch(textSaying(stage, ' LOUD')!, /^ALL /, 'no order, no second reading');
    assert.doesNotMatch(sigBox().detail, /orders panel/);

    // The orders panel's header reads `flight SIG 006 / 020` off this; the
    // meter goes on reading the peak over all six, tenders included (§3).
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      boundSig: { peak: 6, ceiling: 20, setName: 'flight' },
    });
    booted.frame(2);
    const second = textSaying(stage, ' LOUD')!;
    assert.match(second, /^ALL \d+ UNITS · \d+ LOUD$/, `§3's second line reads "${second}"`);
    assert.match(sigBox().detail, /the orders panel's figure reads only the flight$/);

    booted.teardown();
  });

  it('gives each readout a control taller than its glyphs, for a touch player', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    booted.frame();
    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];

    // §2 sets the console's height by §11's 44 px target floor — "a console row
    // is a pointer target" — and the strip's drawn glyphs are 12-30 px tall.
    // Since the glass a cell stands across the strip, so its control takes all
    // 66 px; the mix's word, the map's name and the clock share their column
    // with another line and take their own, 32 px at the least. The bar is in
    // CSS pixels, which is what a pointer target is measured in.
    const lines = ['band', 'map', 'clock'];
    for (const box of boxes) {
      const floor = lines.includes(box.key) ? 32 : 44;
      assert.ok(box.height >= floor, `${box.key} is ${box.height} px tall — not a pointer target`);
    }

    booted.teardown();
  });

  it('keeps the permanent element at every scale, and every box on the canvas', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const latest = () =>
      booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!.args[0] as ReadoutBox[];

    // §11's range, ends and middle. §3 makes the SIG meter the one permanent
    // element, so it is the readout that may never lose its control — and it
    // is the one most likely to, being the only readout taller than a line of
    // text. Its box runs a pixel or two past the strip's own bevel, so a bound
    // taken on TOP_BAR_HEIGHT rather than on the canvas drops it.
    //
    // This is the half of that a headless runner can hold. The half it cannot
    // is the trigger: the box cleared 52 px here and did not in Chromium,
    // because the fonts are not the same ones. A browser drive is what found
    // it (docs/screenshots/issue-724), and nothing in this file would have.
    for (const scale of [0.75, 1, 2]) {
      booted.chart.setUiScale(scale);
      booted.frame(2);
      const boxes = latest();
      assert.ok(
        boxes.some((box) => box.key === 'sig'),
        `the permanent element has no control at ${scale * 100}%`
      );
      for (const box of boxes) {
        assert.ok(box.x >= 0 && box.y >= 0, `${box.key} starts off the canvas at ${scale * 100}%`);
        assert.ok(
          box.x + box.width <= STRIP_WIDTH_PX && box.y + box.height <= 720,
          `${box.key} runs off the canvas at ${scale * 100}% — a tab stop nobody can see`
        );
      }
    }

    booted.teardown();
  });

  it('opens every readout’s line inside the window, wherever the strip laid it', async () => {
    // docs/ui-ux.md §7: the line is how the strip explains itself, and since
    // §12.5's ninth step the only place some of it is said, so none may run
    // off the glass. Its widths are read off the style sheet that sets them.
    const rule = parseCss(APP_CSS).find(({ selector }) =>
      /:hover \.readout-detail/.test(selector)
    )!;
    const declared = (name: string): string =>
      rule.declarations.find(([property]) => property === name)![1];
    const [, px, vw, less] =
      /^min\((\d+)px, calc\((\d+)vw \/ var\(--ui-scale, 1\) - (\d+)px\)\)$/.exec(
        declared('max-width')
      )!;
    const [, pad] = /^\d+px (\d+)px$/.exec(declared('padding'))!;
    const [, rim] = /^(\d+)px solid /.exec(declared('border'))!;
    const sides = 2 * (Number(pad) + Number(rim));
    let opened = 0;
    for (const width of [600, 800, 1024, 1280, 1366, 1440, 1920]) {
      const booted = await boot({ width });
      booted.chart.setStatus('connected');
      for (const scale of [0.75, 1, 1.12, 1.5, 2]) {
        booted.chart.setUiScale(scale);
        booted.frame(3);
        const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[];
        const line =
          Math.min(Number(px) * scale, (Number(vw) / 100) * width - Number(less) * scale) +
          sides * scale;
        for (const box of boxes) {
          const left = opensLeft(box, boxes);
          const from = left ? box.x + box.width - line : box.x;
          const at = `${box.key}'s line at ${width} px and ${scale * 100}%`;
          assert.ok(from >= 0 && from + line <= width, `${at} runs ${from} to ${from + line}`);
          if (left) opened += 1;
        }
      }
      booted.teardown();
    }
    assert.ok(opened > 30, `the premise: ${opened} lines open leftwards`);
  });

  it('republishes when §3’s second line moves under a held peak', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    booted.frame();

    const sigDetail = (): string =>
      (
        booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
          .args[0] as ReadoutBox[]
      ).find((box) => box.key === 'sig')!.detail;
    const secondLine = (): string =>
      textSaying(booted.app.stage as unknown as Container, ' LOUD') ?? '';
    const before = secondLine();

    // One more hull, quieter than the loudest: `n units · m loud` moves and the
    // rounded peak does not. The instrument is drawn as two lines and its box
    // is named by the first, so watching only that string calls this frame
    // unchanged — and the explanation underneath goes on quoting the old count,
    // indefinitely. Two ordinary ways in: a hull launched while the loudest
    // holds, and a hull crossing 60 under a louder one.
    const snapshot = cannedSnapshot();
    booted.chart.applySnapshot({
      ...snapshot,
      units: [...snapshot.units, { ...snapshot.units[1]!, id: 99, sig: 3 }],
    });
    booted.frame(2);

    assert.notEqual(secondLine(), before, 'the strip’s own second line moved');
    const [, loud] = /(\d+) LOUD/.exec(secondLine())!;
    const [, units] = /(\d+) UNIT/.exec(secondLine())!;
    assert.match(
      sigDetail(),
      new RegExp(`\\b${loud} of ${units} over `),
      `the line says "${sigDetail()}" while the label above it says "${secondLine()}"`
    );

    booted.teardown();
  });

  it('drops the clock against the last cell, a lit well included', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');

    // 135% on the frames' 1,920 px, inside §11's range, with `TRACKED ×2` in
    // its well: the cells run up to where the clock would sit, once the strip
    // has given up the six things before it. The rule once measured a row
    // the clock could not collide with (#743), and since the glass `TRACKED`
    // stands on the row itself, the last thing before the clock, where it once
    // stood on a second row nothing here measured.
    const scale = 1.35;
    booted.chart.setUiScale(scale);
    booted.frame(3);
    const full = stripGlyphs(booted.app, scale).map((glyph) => glyph.text);
    assert.ok(full.includes('TRACKED \u00d72'), `the well is on the strip: ${full.join(' | ')}`);
    assert.ok(
      !full.some((text) => text.startsWith('T+')),
      `the clock was printed onto a full row: ${full.join(' | ')}`
    );
    // The owner's order (docs/ui-ux.md §12.5, "What stands on the glass"):
    // the map's name, the cells' words and `/ 100` are gone before the clock.
    for (const first of ['SMOKE BASIN', 'NODULES', '/ 100']) {
      assert.ok(!full.includes(first), `the clock went before ${first}: ${full.join(' | ')}`);
    }

    // The same scale and every other cell, unseen: the well is gone, and so
    // is the only thing between the draw's value and the clock. Nothing else has
    // moved, so a rule that did not count the well could not tell these two
    // frames apart — and the clock coming back is what says it does.
    booted.chart.applySnapshot({
      ...cannedSnapshot(),
      exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
    });
    booted.frame(3);
    const light = stripGlyphs(booted.app, scale).map((glyph) => glyph.text);
    assert.ok(
      light.some((text) => text.startsWith('T+')),
      `the clock stayed dropped on a row with room for it: ${light.join(' | ')}`
    );

    booted.teardown();
  });

  it('stops measuring the clock while the strip has dropped it (#857)', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    // Counted at the call a label's size costs: `Text.updateBounds` asks
    // `CanvasTextMetrics.measureText` once for every changed string, and the
    // clock is the only label on the canvas whose text starts `T+`.
    const measure = mock.method(CanvasTextMetrics, 'measureText');
    const clockMeasures = (): number =>
      measure.mock.calls.filter((call) => String(call.arguments[0]).startsWith('T+')).length;
    const at = (second: number, snapshot = cannedSnapshot(second * SIM.TICK_HZ)): void => {
      booted.chart.applySnapshot(snapshot);
      booted.frame();
    };

    try {
      // The control, at 100% where the row has room: a drawn clock is measured
      // as it moves, so a probe that counts nothing cannot pass the rest.
      booted.frame(3);
      let before = clockMeasures();
      for (let second = 10; second < 20; second++) at(second);
      assert.ok(clockMeasures() - before >= 10, 'a drawn clock moved ten times unmeasured');
      assert.equal(textSaying(booted.app.stage, 'T+'), 'T+00:19', 'the drawn clock stopped');

      // Dropped, as the test above drops it: 135% on a full row. A minute of
      // match time on, nothing has been measured for it.
      booted.chart.setUiScale(1.35);
      booted.frame(3);
      assert.equal(textSaying(booted.app.stage, 'T+'), null, 'the clock was not dropped');
      before = clockMeasures();
      for (let second = 20; second < 80; second++) at(second);
      assert.equal(clockMeasures() - before, 0, 'a clock nothing draws went on measuring itself');

      // Its width is its length's, so a stamp that grows a digit is the one
      // change a dropped clock still pays for — once, and not every second.
      before = clockMeasures();
      for (let second = 5995; second < 6005; second++) at(second);
      assert.equal(clockMeasures() - before, 1, 'a hundredth minute was not measured once');

      // And back, when the row it is on has room again: it returns saying the
      // current second rather than the last one it was stamped with — on the
      // frame it returns, since the frame after would re-stamp it regardless.
      const unseen = { tier: ResolutionTier.Silent, trackedCount: 0 };
      at(6010, { ...cannedSnapshot(6010 * SIM.TICK_HZ), exposure: unseen });
      assert.equal(
        textSaying(booted.app.stage, 'T+'),
        'T+100:10',
        'the clock came back with a stale stamp'
      );
    } finally {
      measure.mock.restore();
      booted.teardown();
    }
  });

  it('gives up nine things in the owner’s order, each a step of its own', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const { nodules } = cannedSnapshot();

    // The owner's order of 21 and 23 December 2026 (docs/ui-ux.md §12.5, "What
    // stands on the glass"): each step keeps what the one before gave up, so
    // walking up §11's range none comes back and none goes before the one
    // ahead of it. Steps of 1%, since on the canned strip the first three come
    // a point apart: the fixture's mix word is near its slot's width, so the
    // word's held room is 14 units.
    const STEPS = [
      'the word’s held room',
      'the map’s name',
      'the cells’ words',
      'the count’s held room',
      'the draw’s segments',
      '/ 100',
      'the clock',
      'half the meter',
      'the second line',
    ];
    type Seen = { scale: number; gap: number; tube: number; given: boolean[] };
    const walk: Seen[] = [];
    let held = 0;
    for (let i = 0; i <= 105; i++) {
      const scale = Math.round((0.95 + i * 0.01) * 100) / 100;
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const glyphs = stripGlyphs(booted.app, scale).sort((a, b) => a.x - b.x);
      const says = (text: string): boolean => glyphs.some((glyph) => glyph.text === text);
      // The two held rooms are read off the glass, as the doc states them: the
      // empty run between the second line's end and the first cell's figure,
      // in HUD units. The mix's word gives its room back first, then the
      // count, which leaves the 20 between cells, the 38 an icon takes and the
      // part unit the column is rounded up by.
      const band = glyphs.find((glyph) => glyph.text.startsWith('MACHINERY'));
      const line = glyphs.some((glyph) => / LOUD$/.test(glyph.text));
      assert.equal(line, band !== undefined, `at ${scale * 100}% the line breaks in two`);
      const after = band && glyphs.find((glyph) => glyph.x > band.x + band.width)!;
      const gap = after ? (after.x - (band.x + band.width)) / scale : 0;
      if (i === 0) held = gap;
      // The tube is as long as its numerals run: `0` to the end of `100`.
      const zero = glyphs.find((glyph) => glyph.text === '0')!;
      const hundred = glyphs.find((glyph) => glyph.text === '100')!;
      const tube = Math.round((hundred.x + hundred.width - zero.x) / scale);
      assert.ok(tube === 240 || tube === 120, `at ${scale * 100}% the tube is ${tube} long`);
      walk.push({
        scale,
        gap,
        tube,
        given: [
          !line || gap < held - 1,
          !says('SMOKE BASIN'),
          !says('NODULES'),
          !line || gap < 20 + 38 + 1.01,
          drawSegments(booted.app, scale).length === 0,
          !says('/ 100'),
          !glyphs.some((glyph) => glyph.text.startsWith('T+')),
          tube === 120,
          !line,
        ],
      });
      // The count's word goes with the cells', and the peak never goes.
      assert.equal(says('CONTACTS'), says('NODULES'), `at ${scale * 100}% CONTACTS parts company`);
      assert.ok(says('SIG') && says('062'), `at ${scale * 100}% the peak left the strip`);
    }
    // The premise: the walk starts with nothing given up and ends with all
    // nine, or the order below is a property of an empty walk.
    const counts = walk.map(({ given }) => given.filter(Boolean).length);
    assert.equal(counts[0], 0, 'the walk starts short of room');
    assert.equal(counts.at(-1), 9, 'the walk never reaches the second line');
    walk.forEach(({ scale, given }, i) => {
      given.forEach((gone, k) => {
        const at = `at ${scale * 100}%, ${STEPS[k]}`;
        assert.ok(!gone || k === 0 || given[k - 1], `${at} went before ${STEPS[k - 1]}`);
        assert.ok(gone || i === 0 || !walk[i - 1]!.given[k], `${at} came back`);
      });
    });
    // Each step is a stage of its own: a scale gave up it and none after it.
    STEPS.forEach((step, k) => {
      assert.ok(counts.includes(k + 1), `no scale stops at ${step}`);
    });

    // A cell without its word: its icon and its value, the value on the
    // field's middle. Its control still speaks the word, and still stands
    // across the strip, since nothing else shares its column.
    const bare = walk[counts.indexOf(3)]!.scale;
    booted.chart.setUiScale(bare);
    booted.frame(3);
    const figure = stripGlyphs(booted.app, bare).find((glyph) => glyph.text === `${nodules}`)!;
    assert.ok(figure !== undefined, `the nodules figure is on the strip at ${bare * 100}%`);
    const middle = (figure.y + figure.height / 2) / bare;
    assert.ok(Math.abs(middle - 36) <= 1, `the bare value stands at ${middle}, off the middle`);
    const boxes = booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!
      .args[0] as ReadoutBox[];
    const cell = boxes.find((box) => box.key === 'nodules')!;
    assert.equal(cell.value, `NODULES ${nodules}`, 'the spoken name lost its word');
    assert.equal(cell.height, TOP_BAR_HEIGHT_PX * bare, 'a bare cell takes a line, not the strip');
    // The clock, alone in its column once the name is gone, stands with the
    // values and has the column to itself.
    const clock = stripGlyphs(booted.app, bare).find((glyph) => glyph.text.startsWith('T+'))!;
    const clockMiddle = (clock.y + clock.height / 2) / bare;
    assert.ok(Math.abs(clockMiddle - middle) <= 1, `the bare clock stands at ${clockMiddle}`);
    const lone = boxes.find((box) => box.key === 'clock')!;
    assert.equal(lone.height, TOP_BAR_HEIGHT_PX * bare, 'a lone clock takes a line, not the strip');
    const count = boxes.find((box) => box.key === 'contacts')!;
    assert.match(count.value, /^CONTACTS \d+$/, 'the count’s spoken name lost its word');

    booted.teardown();
  });

  it('keeps the meter, the clock and the bar whatever the plant says, past the words', async () => {
    // docs/ui-ux.md §12.5, after its nine steps: from the fourth the strip is
    // measured with the mix's word at its longest. Measured with the word that
    // stands, `DRIVE HUM` left room `MACHINERY – masking` did not, so the tube
    // went to half its length as the peak passed 40 and a louder fleet showed
    // a shorter bar. Every form of the word, at every scale of the walk.
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const base = cannedSnapshot();
    const plants = [
      ...SELF_BANDS.map(({ maxSig }) => ({ ...base, peakSig: Math.min(maxSig, 100) })),
      // Quiet as well as told to be: a loud fleet is not mixed as silent whatever its
      // posture (docs/audio-direction.md §4).
      { ...base, units: base.units.map((unit) => ({ ...unit, silentRunning: true, sig: 5 })) },
    ];
    const said = new Set<string>();
    let worded = 0;
    try {
      for (let i = 0; i <= 52; i++) {
        const scale = Math.round((0.95 + i * 0.02) * 100) / 100;
        booted.chart.setUiScale(scale);
        const stood = plants.map((plant) => {
          booted.chart.applySnapshot(plant);
          booted.frame(2);
          const glyphs = stripGlyphs(booted.app, scale).sort((a, b) => a.x - b.x);
          // The scale's own `0` and `100`: a peak of 100 is drawn before both.
          const zero = glyphs.find((glyph) => glyph.text === '0')!;
          const hundred = glyphs.filter((glyph) => glyph.text === '100').at(-1)!;
          const count = glyphs.findIndex((glyph) => / LOUD$/.test(glyph.text));
          if (count >= 0) said.add(glyphs[count + 1]!.text);
          return {
            words: glyphs.some((glyph) => glyph.text === 'NODULES'),
            kept: {
              tube: [zero.x, hundred.x + hundred.width].map((x) => Math.round(x / scale)),
              hundred: glyphs.some((glyph) => glyph.text === '/ 100'),
              clock: glyphs.some((glyph) => glyph.text.startsWith('T+')),
              bar: drawSegments(booted.app, scale).length,
              line: count >= 0,
            },
          };
        });
        for (const { kept } of stood) {
          assert.deepEqual(
            kept,
            stood[0]!.kept,
            `at ${scale * 100}% what stands turns on the word`
          );
        }
        // The steps before it are the word's to cost, the owner's order.
        if (new Set(stood.map(({ words }) => words)).size > 1) worded += 1;
      }
      assert.equal(said.size, plants.length, `the premise: ${[...said].join(' | ')}`);
      assert.ok(worded > 0, 'the premise: no scale kept its words for a short word alone');
    } finally {
      booted.teardown();
    }
  });

  it('takes the same step from the fourth on, whatever the second line says', async () => {
    // The same rule over the whole second line (docs/ui-ux.md §12.5): with the
    // word held and the counts left as they stood, a tenth hull over SIG 60
    // took the digit's width, and with it the clock or half the tube. The gap
    // is a digit wide, too narrow for a walk by scale, so the strip is asked
    // for its step at every width it is drawn at. The cells read the same for
    // every fleet here: `BERTHS` and the rest take steps by their own figures.
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');
    const base = cannedSnapshot();
    const fleet = (hulls: number, loud: number, quiet = 20): EchoSnapshot => ({
      ...base,
      peakSig: loud > 0 ? 70 : quiet,
      units: Array.from({ length: hulls }, (_, i) => ({
        ...base.units[i % base.units.length]!,
        id: 100 + i,
        sig: i < loud ? 70 : quiet,
        silentRunning: false,
      })),
    });
    const fleets: Array<[string, EchoSnapshot]> = [
      ['one hull', fleet(1, 0)],
      ['four, none loud', fleet(4, 0)],
      ['four, all loud', fleet(4, 4)],
      ['nine, all loud', fleet(9, 9)],
      ['ten, none loud', fleet(10, 0, 45)],
      ['twelve, nine loud', fleet(12, 9)],
      ['twelve, ten loud', fleet(12, 10)],
      ['forty, all loud', fleet(40, 40)],
    ];
    type Ask = (width: number, ...rest: unknown[]) => number;
    const strip = booted.chart as unknown as { stripStage: Ask; loudLabel: Text };
    const own: Ask = strip.stripStage.bind(booted.chart);
    let rest: unknown[] = [];
    strip.stripStage = (width, ...args) => {
      rest = args;
      return own(width, ...args);
    };
    try {
      for (const ordered of [false, true]) {
        const boundSig = ordered ? { peak: 6, ceiling: 20, setName: 'flight' } : undefined;
        const wide = new Set<number>();
        const steps = fleets.map(([, snapshot]) => {
          booted.chart.applySnapshot({ ...snapshot, boundSig });
          booted.frame(2);
          wide.add(strip.loudLabel.width);
          return Array.from({ length: 1500 }, (_, i) => own(600 + i, ...rest));
        });
        assert.equal(wide.size, 4, 'the premise: the count’s four lengths');
        const reached = new Set<number>();
        for (let i = 0; i < 1500; i++) {
          const took = steps.map((each) => each[i]!);
          if (Math.max(...took) < 4) continue;
          for (const step of took) reached.add(step);
          took.forEach((step, k) => {
            const at = `${600 + i} units, ${fleets[k]![0]}${ordered ? ', under an order' : ''}`;
            assert.equal(step, took[0], `${at}: step ${step}, and ${took[0]} for one hull`);
          });
        }
        // `ALL` stands in the room step 4 gives up, so under an order it is no
        // step of its own.
        const taken = ordered ? [5, 6, 7, 8, 9] : [4, 5, 6, 7, 8, 9];
        assert.deepEqual([...reached].sort(), taken, 'the premise: every step taken');
      }
    } finally {
      booted.teardown();
    }
  });

  it('says in the meter’s own line what the second line said, once that is given up', async () => {
    // docs/ui-ux.md §12.5's ninth step, and §11's table: the self-noise bed has
    // the meter and this word, and only the word says what the bed does to your
    // hearing. So it may leave the glass, and not the screen reader or the
    // hover. 1,280 px at 200%, 640 units.
    const booted = await boot({ width: 1280 });
    booted.chart.setStatus('connected');
    const latest = (): ReadoutBox[] =>
      booted.log.calls.filter((call) => call.name === 'onReadouts').at(-1)!.args[0] as ReadoutBox[];
    const sig = (): ReadoutBox => latest().find((box) => box.key === 'sig')!;
    const glyphs = (scale: number) => stripGlyphs(booted.app, scale);
    try {
      // The control, where the line stands: the counts in both, the word and
      // the legend on the glass alone, each explained by its own control.
      booted.chart.setUiScale(0.75);
      booted.frame(3);
      assert.ok(glyphs(0.75).some((glyph) => glyph.text.startsWith('KLAXON')));
      assert.ok(latest().some((box) => box.key === 'band'));
      assert.match(sig().detail, / 1 of 4 over 60/);
      assert.doesNotMatch(sig().detail, /machinery|KLAXON/);

      const scale = 2;
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const drawn = glyphs(scale).map((glyph) => glyph.text);
      for (const gone of [/ LOUD$/, /^MACHINERY/, /^KLAXON/, /^\/ 100$/]) {
        assert.ok(!drawn.some((text) => gone.test(text)), `${gone} is on the glass: ${drawn}`);
      }
      const box = sig();
      assert.ok(box !== undefined, 'the permanent element lost its control');
      assert.equal(box.value, 'SIG 062 / 100', 'its spoken name lost a part');
      assert.match(box.detail, / 1 of 4 over 60/);
      assert.match(box.detail, /in words: machinery .* masking: /);
      assert.match(box.detail, /KLAXON · over 60: \+12% damage$/);
      assert.ok(!latest().some((each) => each.key === 'band'), 'a control over a word not drawn');
      // From `SIG` to the tube's end, `100` under it, and no further.
      const hundred = glyphs(scale).find((glyph) => glyph.text === '100')!;
      const past = (box.x + box.width - (hundred.x + hundred.width)) / scale;
      assert.ok(past >= 0 && past < 10, `the meter's control runs ${past} past its tube`);

      // The Klaxon's line stays on the tube at 60: it takes no room.
      const at60 = (hundred.x + hundred.width) / scale - 120 * 0.4;
      const { hudGraphics } = booted.chart as unknown as { hudGraphics: Graphics };
      const dashes = hudGraphics.context.instructions
        .flatMap(({ data }) => {
          const { style, path } = data as unknown as {
            style: { color: number; alpha: number };
            path: GraphicsPath;
          };
          return style.alpha === 0.6 && style.color === CHROME.frame ? path.instructions : [];
        })
        .filter(({ action, data }) => action === 'rect' && data[2] === 1 && data[3] === 2);
      assert.ok(dashes.length > 3, `${dashes.length} dashes`);
      for (const { data } of dashes) {
        assert.ok(Math.abs(Number(data[0]) - at60) <= 1.5, `a dash at ${data[0]}, not ${at60}`);
      }

      // Republished when the word alone moves: a fleet at rest goes silent under the
      // same peak and the same two counts. At rest, because a loud one is not mixed as
      // silent whatever its posture (docs/audio-direction.md §4).
      const rests = (tick: number, silentRunning: boolean): ReadoutBox => {
        const { units, ...rest } = cannedSnapshot(tick);
        booted.chart.applySnapshot({
          ...rest,
          peakSig: 12,
          units: units.map((unit) => ({ ...unit, sig: 12, silentRunning })),
        });
        booted.frame(2);
        return sig();
      };
      const [awake, silent] = [rests(301, false), rests(302, true)];
      assert.match(awake.detail, /in words: hull creak /);
      assert.equal(silent.value, awake.value, 'the premise: the peak held');
      const counts = / \d+ of 4 over 60/;
      assert.equal(
        silent.detail.match(counts)?.[0],
        awake.detail.match(counts)?.[0],
        'the premise: so did the counts'
      );
      assert.match(silent.detail, /in words: silent running .* open: /);
    } finally {
      booted.teardown();
    }
  });

  it('never prints a droppable readout over another number, across §11’s range', async () => {
    const booted = await boot({ width: STRIP_WIDTH_PX });
    booted.chart.setStatus('connected');

    // §11's ends and middle, and the scales between where the canned strip on
    // the frames' 1,920 px goes quiet. The property is the one the owner's
    // order promises (docs/ui-ux.md §12.5, "What stands on the glass"): the
    // map name, the clock and the mix's word give way rather than being
    // printed over another cell. The strip is one row of cells, so an overlap
    // in x is a collision, save the two pairs that stand one over the other by
    // design: the name and the clock, and the word and the Klaxon's legend.
    //
    // What this pass can see is glyph against glyph. The draw meter's segments
    // are Graphics rather than Text and are not in the walk; the yield counts
    // them (`drops the clock against the last cell`).
    for (const scale of [0.75, 1, 1.05, 1.1, 1.25, 1.5, 2]) {
      booted.chart.setUiScale(scale);
      booted.frame(3);
      const row = stripGlyphs(booted.app, scale);
      const stacked = [
        [/^SMOKE BASIN$/, /^T\+/],
        [/^MACHINERY/, /^KLAXON/],
      ];
      const droppable = row.filter((glyph) => /^(SMOKE BASIN$|T\+|MACHINERY)/.test(glyph.text));
      for (const one of droppable) {
        for (const other of row) {
          const pair = stacked.some((lines) =>
            [one, other].every(({ text }) => lines.some((line) => line.test(text)))
          );
          if (other === one || pair) continue;
          assert.ok(
            !(one.x < other.x + other.width && other.x < one.x + one.width),
            `at ${scale * 100}% "${one.text}" is printed over "${other.text}"`
          );
        }
      }
    }

    booted.teardown();
  });

  it('reports once more when a number actually moves', async () => {
    const booted = await boot();
    booted.chart.setStatus('connected');
    booted.frame(10);
    const before = booted.log.calls.filter((call) => call.name === 'onReadouts').length;

    booted.chart.applySnapshot({ ...cannedSnapshot(), nodules: 1751 });
    booted.frame(10);
    const published = booted.log.calls.filter((call) => call.name === 'onReadouts');
    assert.equal(published.length, before + 1, 'exactly one republish for one change');
    const boxes = published.at(-1)!.args[0] as ReadoutBox[];
    assert.match(
      boxes.find((box) => box.key === 'nodules')!.value,
      /1751/,
      'and it carries the new figure'
    );

    booted.teardown();
  });
});

describe('a control group keeps its hulls through a hold (#1337)', () => {
  it('keeps a hull aboard a transport in its group, and has it in hand when it lands', async () => {
    // docs/ui-ux.md §9. The recall pruned every member missing from the map's
    // hulls as dead, and a hull aboard is not on the map: a group recalled
    // while its hulls were aboard was deleted, and gone when they landed.
    const world = await boot();
    try {
      type Chart = { selected: Set<number>; controlGroups: Map<number, number[]> };
      const chart = world.chart as unknown as Chart;
      const conn = world.conn as unknown as { target: { x: number; z: number } };
      const units = cannedSnapshot().units;
      const army = units.filter((unit) => unit.throttle === undefined).map((unit) => unit.id);
      const carrier = units.find((unit) => unit.throttle !== undefined)!;
      assert.ok(army.length > 0 && carrier !== undefined, 'the premise: hulls and a carrier');
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });

      // Aboard: the carrier holds them, and each hull is reported at its
      // carrier, as the server reports it.
      world.chart.applySnapshot({
        ...cannedSnapshot(1012),
        units: units.map((unit) =>
          unit.id === carrier.id
            ? { ...unit, hold: { berths: 6, used: army.length } }
            : army.includes(unit.id)
              ? { ...unit, aboard: carrier.id, x: carrier.x, y: carrier.y, depth: carrier.depth }
              : unit
        ),
      });
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(
        [...(chart.controlGroups.get(1) ?? [])].sort(),
        [...army].sort(),
        'the group lost the hulls in the hold'
      );
      // Recalled twice, a group wholly aboard centres on its carrier.
      world.chart.focusOn(carrier.x + 1500, carrier.y + 1500);
      dispatchWindow('keydown', { code: 'Digit1' });
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(
        { x: conn.target.x, y: conn.target.z },
        { x: carrier.x, y: carrier.y },
        'recalled twice, the group centred nowhere'
      );

      // Landed, and recalled again over another selection: the carrier alone.
      world.chart.applySnapshot(cannedSnapshot(1024));
      world.chart.focusOn(carrier.x, carrier.y);
      world.frame(2);
      const at = world.conn.projectPoint(carrier.x, carrier.y, carrier.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.deepEqual([...chart.selected], [carrier.id], 'the premise: another selection');
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual([...chart.selected].sort(), [...army].sort(), 'the group came back short');
    } finally {
      world.teardown();
    }
  });
});

/**
 * The console's drop order — docs/ui-ux.md §2 (#957).
 *
 * A block is dropped rather than squeezed, and §2 names the order: the fleet
 * block first, then production, then selection, while the scope and the
 * command card never go. Held as two properties over a sweep of widths rather
 * than as the thresholds, which are arithmetic on `BLOCK_W` and would only
 * restate it: a block is on the glass only while every block §2 drops after it
 * is too, and widening the window never takes a block away. The layout this
 * replaced broke both — selection went before production, and the fleet came
 * back once selection had gone.
 */
describe('the console drops its blocks in §2’s order', () => {
  /** §2's order, first to go first. */
  const DROP_ORDER = ['FLEET', 'PRODUCTION', 'SELECTION'] as const;
  const TITLES = new Set<string>(['SCOPE', 'COMMANDS', ...DROP_ORDER]);

  it('drops the fleet, then production, then selection, and never scope or commands', async () => {
    const world = await boot();
    try {
      const states = new Set<string>();
      let narrower: Set<string> | undefined;
      // 640 is a 1280 px window at §11's 200%; 1700 clears every block.
      for (let width = 640; width <= 1700; width += 2) {
        world.app.resize(width, 720);
        world.frame(1);
        const shown = new Set(textContents(world.app.stage).filter((line) => TITLES.has(line)));
        // Under the glass the scope is a round glass with no title (§5,
        // #2182): it is on the console while its map's square is on screen.
        const scope = (
          world.chart as unknown as { minimapRect(): { x: number; size: number } }
        ).minimapRect();
        if (DRESS.glass !== null && scope.size > 0 && scope.x + scope.size <= width) {
          shown.add('SCOPE');
        }

        for (const kept of ['SCOPE', 'COMMANDS']) {
          assert.ok(shown.has(kept), `at ${width} px the console dropped ${kept}`);
        }
        DROP_ORDER.forEach((title, at) => {
          if (!shown.has(title)) return;
          for (const later of DROP_ORDER.slice(at + 1)) {
            assert.ok(
              shown.has(later),
              `at ${width} px ${title} is on the glass and ${later} is not`
            );
          }
        });
        for (const title of narrower ?? []) {
          assert.ok(shown.has(title), `widening to ${width} px took ${title} away`);
        }
        narrower = shown;
        states.add(DROP_ORDER.filter((title) => shown.has(title)).join(' '));
      }

      // Every state the order allows turned up, so neither check above passed
      // on a sweep that never dropped anything.
      assert.deepEqual(
        [...states].sort(),
        ['', 'FLEET PRODUCTION SELECTION', 'PRODUCTION SELECTION', 'SELECTION'],
        'the sweep did not pass through every step of the drop order'
      );
    } finally {
      world.teardown();
    }
  });
});

function selectHull(
  world: Booted,
  unit: { x: number; y: number; depth: number },
  add = false
): void {
  world.chart.focusOn(unit.x, unit.y);
  world.frame(2);
  const at = world.conn.projectPoint(unit.x, unit.y, unit.depth);
  assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
  for (const type of ['pointerdown', 'pointerup']) {
    world.app.canvas.dispatch(type, {
      button: 0,
      pointerId: 1,
      pointerType: 'mouse',
      clientX: at.x,
      clientY: at.y,
      shiftKey: add,
    });
  }
  world.frame(1);
}

describe('independent unit depth (#1694)', () => {
  it('explains a depth limit and respects a mission movement hold', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const hull = snapshot.units[0]!;
      hull.depthOrder = DEPTH.MIN_M;
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      selectHull(world, hull);
      dispatchWindow('keydown', { code: 'KeyS' });
      world.frame(1);
      assert.equal(world.log.first('onDepthOffset'), undefined);
      assert.ok(textSaying(world.app.stage, 'already at the surface target') !== null);
      world.chart.setMissionHolds([{ unitId: hull.id, reason: MovementHoldReason.Unreleased }]);
      dispatchWindow('keydown', { code: 'KeyD' });
      assert.equal(world.log.first('onDepthOffset'), undefined);
      world.chart.setMissionHolds([]);
      dispatchWindow('keydown', { code: 'KeyD' });
      assert.deepEqual(world.log.first('onDepthOffset'), [[hull.id], DEPTH.CONTROL_STEP_M]);
    } finally {
      world.teardown();
    }
  });

  it('routes rise and dive without a move or camera change, including a rebind', async () => {
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      const focus = world.conn.focusDepth();
      dispatchWindow('keydown', { code: 'KeyS' });
      dispatchWindow('keydown', { code: 'KeyD' });
      const ids = world.log.first('onDepthOffset')?.[0];
      assert.ok(Array.isArray(ids) && ids.length > 0, 'rise commands the selected fleet');
      assert.deepEqual(
        world.log.calls.filter((call) => call.name === 'onDepthOffset').map((call) => call.args[1]),
        [-DEPTH.CONTROL_STEP_M, DEPTH.CONTROL_STEP_M]
      );
      assert.equal(world.log.first('onMoveOrder'), undefined);
      assert.equal(world.conn.focusDepth(), focus);
      world.chart.setBindings({ ...ONE_HANDED_BINDINGS, rise: 'KeyK' });
      dispatchWindow('keydown', { code: 'KeyK' });
      dispatchWindow('keydown', { code: 'KeyK', repeat: true });
      assert.equal(world.log.calls.filter((call) => call.name === 'onDepthOffset').length, 3);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'RISE') !== null);
      assert.ok(textSaying(world.app.stage, 'DIVE') !== null);
    } finally {
      world.teardown();
    }
  });
});

describe('the hint bar names the keys the player has (#1340)', () => {
  it('names the bound keys, not the defaults, after a layout change', async () => {
    // docs/ui-ux.md §9: "Every key in that table is a default, not a fact."
    // The bar named the defaults whatever the bindings, and on the one-handed
    // layout told the player `X stop` where `X` lays a mine.
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'X stop') !== null, 'the premise: the defaults');

      world.chart.setBindings(ONE_HANDED_BINDINGS);
      world.frame(1);
      const army = '`' + ' stop  ·  TAB hold  ·  CTRL+RMB torpedo  ·  SPACE silent  ·  Q ping';
      assert.ok(textSaying(world.app.stage, army) !== null, 'the army line named the defaults');
      assert.equal(textSaying(world.app.stage, 'X stop'), null, 'and still offered X as stop');
      // The one-handed layout leaves `W` and `Space` where they are, so those
      // two names are read off a rebind of their own.
      world.chart.setBindings({
        ...ONE_HANDED_BINDINGS,
        attackMove: 'KeyK',
        silentRunning: 'KeyL',
      });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'K attack-move') !== null, 'attack-move named W');
      assert.ok(textSaying(world.app.stage, 'L silent') !== null, 'silent named SPACE');
      assert.equal(textSaying(world.app.stage, 'W attack-move'), null, 'and still offered W');

      // A harvester's line names its throttle key too.
      const harvester = cannedSnapshot().units.find((unit) => unit.throttle !== undefined)!;
      world.chart.focusOn(harvester.x, harvester.y);
      world.frame(2);
      const at = world.conn.projectPoint(harvester.x, harvester.y, harvester.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'E throttle') !== null, 'the throttle named V');
    } finally {
      world.teardown();
    }
  });
});

/**
 * #1701 — Sorrowgate's court locks `weapons`, `torpedoes` and `activeSonar`,
 * and the bar over a selected scout still offered `W attack-move`,
 * `CTRL+RMB torpedo` and `P ping`. docs/ui-ux.md §7: an action that will not
 * happen is never offered silently, and the build keys already left the bar
 * under the `construction` lock for that reason.
 */
describe('the hint bar offers no key the mission locks (#1701)', () => {
  it('drops attack-move, torpedo and ping under their locks and keeps the rest', async () => {
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      // The control: unlocked, the generic line names all three.
      for (const key of ['W attack-move', 'CTRL+RMB torpedo', 'P ping']) {
        assert.ok(textSaying(world.app.stage, key) !== null, `the premise: ${key} is offered`);
      }

      const reason = 'disabled — silence order';
      world.chart.setMissionLocks([
        { ability: 'weapons', reason },
        { ability: 'torpedoes', reason },
        { ability: 'activeSonar', reason },
      ]);
      world.frame(1);
      const bar = textSaying(world.app.stage, 'selected  ·  RMB move');
      assert.ok(bar !== null, 'the generic selection line is the one on the bar');
      for (const key of ['attack-move', 'torpedo', 'ping']) {
        assert.ok(!bar.includes(key), `the bar still offered ${key}: ${bar}`);
      }
      // What the locks do not refuse stays: a bar that hides a working key is
      // the same fault inverted (the hold's comment in `hintLine`).
      for (const key of ['X stop', 'H hold', 'SPACE silent', 'L+R drag depth']) {
        assert.ok(bar.includes(key), `the bar dropped ${key}: ${bar}`);
      }

      // One lock removes its own key only.
      world.chart.setMissionLocks([{ ability: 'activeSonar', reason }]);
      world.frame(1);
      const sonarOnly = textSaying(world.app.stage, 'selected  ·  RMB move');
      assert.ok(sonarOnly !== null && !sonarOnly.includes('ping'), 'ping survived its lock');
      assert.ok(sonarOnly.includes('W attack-move'), 'attack-move went with the sonar lock');
      assert.ok(sonarOnly.includes('CTRL+RMB torpedo'), 'torpedo went with the sonar lock');
    } finally {
      world.teardown();
    }
  });
});

/**
 * #1589 — a cell reads `REF 300`, and a newcomer had nothing saying what it
 * builds or what a `c` suffix is. docs/ui-ux.md §9: with the pointer on a
 * priced cell, the hint line reads the whole name and the price in words.
 */
describe('a priced cell names what it makes under the pointer (#1589)', () => {
  it('puts the name and the price in words on the hint line, and only while hovered', async () => {
    const world = await boot();
    try {
      world.frame(2);
      const stats = structureStatsFor(StructureKind.Refinery);
      const price = priceOf(stats);
      const line = `${stats.name} — ${priceWords(price)}`;
      assert.equal(textSaying(world.app.stage, line), null, 'the premise: not said unhovered');

      const cell = barLabel(world, 'REF');
      const move = (clientX: number, clientY: number): void =>
        world.app.canvas.dispatch('pointermove', {
          pointerId: 1,
          pointerType: 'mouse',
          clientX,
          clientY,
        });
      move(cell.x, cell.y);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, line) !== null, `the bar never said "${line}"`);

      // Off the card, into the water: the line is the steady one again.
      move(cell.x, 200);
      world.frame(1);
      assert.equal(textSaying(world.app.stage, line), null, 'the line outlived the hover');
    } finally {
      world.teardown();
    }
  });

  it('gives a refusal the line first, with the pointer still on the cell', async () => {
    const world = await boot();
    try {
      // Nothing banked, so every priced cell is greyed and a press is refused.
      const broke = cannedSnapshot();
      broke.nodules = 0;
      world.chart.applySnapshot(broke);
      world.frame(2);
      const stats = structureStatsFor(StructureKind.Refinery);
      const price = priceOf(stats);
      const line = `${stats.name} — ${priceWords(price)}`;
      const cell = barLabel(world, 'REF');
      assert.ok(barGrey(world.app, 'REF'), 'the premise: the cell is greyed');
      const at = { pointerId: 1, pointerType: 'mouse', clientX: cell.x, clientY: cell.y };
      world.app.canvas.dispatch('pointermove', at);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, line) !== null, 'the control: hovered, it is named');

      world.app.canvas.dispatch('pointerdown', { ...at, button: 0 });
      world.frame(1);
      // §7's wording for a price, built by `shortfallLine`.
      const refusal = `${stats.name}: ${price.nodules} nodules short`;
      assert.ok(textSaying(world.app.stage, refusal) !== null, `no "${refusal}" on the bar`);
      assert.equal(textSaying(world.app.stage, line), null, 'the hover line covered the refusal');
    } finally {
      world.teardown();
    }
  });
});

/**
 * #1886 — a hull's code and name say what to call it and not what it is for.
 * docs/ui-ux.md §9: a hull's cell adds its role line from docs/units.md as a
 * clause after the price, the last one, so a window too narrow for it drops
 * what the hull does and keeps what it costs.
 */
describe('a hull cell says what the hull does under the pointer (#1886)', () => {
  // The Consortium's repair hull, on the Foundry page a fresh boot's navy opens.
  const tender = UNIT_STATS[UnitKind.Tender];
  const price = priceOf(tender);
  const named = `${tender.name} — ${priceWords(price)}`;
  const line = `${named}  ·  ${tender.role}`;

  const hoverTender = (world: Awaited<ReturnType<typeof boot>>): void => {
    const tab = barLabel(world, 'FOUNDRY');
    const press = { pointerId: 1, pointerType: 'mouse', button: 0 };
    world.app.canvas.dispatch('pointerdown', { ...press, clientX: tab.x, clientY: tab.y });
    world.app.canvas.dispatch('pointerup', { ...press, clientX: tab.x, clientY: tab.y });
    world.frame(1);
    const cell = barLabel(world, UNIT_SHORT[UnitKind.Tender]);
    world.app.canvas.dispatch('pointermove', {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: cell.x,
      clientY: cell.y,
    });
    world.frame(1);
  };

  it('reads the name, the price and the role line, in that order', async () => {
    const world = await boot();
    try {
      world.frame(2);
      assert.equal(textSaying(world.app.stage, line), null, 'the premise: not said unhovered');
      hoverTender(world);
      assert.ok(textSaying(world.app.stage, line) !== null, `the bar never said "${line}"`);
    } finally {
      world.teardown();
    }
  });

  it('drops the role before the price when the line has no room', async () => {
    const world = await boot();
    try {
      world.chartHost.clientWidth = 800;
      world.chartHost.clientHeight = 1200;
      world.app.resize(800, 1200);
      fireResizeObservers();
      world.chart.setUiScale(2);
      world.frame(2);
      hoverTender(world);
      assert.equal(
        textSaying(world.app.stage, line),
        null,
        'the premise: the whole line does not fit'
      );
      assert.ok(textSaying(world.app.stage, named) !== null, `the price went with the role`);
    } finally {
      world.teardown();
    }
  });
});

/**
 * #815 — the card is offered more than its twelve cells hold, and what went
 * used to be whatever `buildBarModel` pushed last. For any hull carrying
 * torpedoes — ten of them, the Corvette and the Cruiser among them — that was
 * the depth charge, and the card is the mouse's route to every order
 * (docs/ui-ux.md §2).
 *
 * The two halves of the fix are asserted together because either alone leaves
 * the Corvette one cell over: the torpedo count is a readout and leaves the
 * order grid, and what remains yields in the order §9 writes down.
 */
describe('the command card when it is offered more than it holds', () => {
  /** Click a hull on the conn view, the way the attack-move tests do. */
  it('keeps every order a torpedo hull can give, and the count on the selection card', async () => {
    const world = await boot();
    try {
      const corvette = cannedSnapshot().units.find((unit) => unit.torpedoes !== undefined);
      assert.ok(corvette !== undefined, 'the canned match has no hull carrying torpedoes');
      selectHull(world, corvette);

      const lines = textContents(world.app.stage);
      // Eleven orders and the deselect fill the squad page. CHARGE is the
      // order #815 lost; direct rise and dive use the two spare cells.
      for (const label of [
        'SILENT',
        'DRIVE OFF',
        'PING',
        'RISE',
        'DIVE',
        'ENGAGE',
        'STOP',
        'HOLD',
        'DECOY',
        'MINE',
        'CHARGE',
        'deselect',
      ]) {
        assert.ok(
          lines.some((line) => line.includes(label)),
          `${label} is not on the card — the yield order dropped an order`
        );
      }

      // The count is still readable, on the block that already carries this
      // hull's numbers rather than on one of twelve order cells: a chip
      // beside its rating on the glass card (docs/ui-ux.md §12.5).
      const torp = (world.chart as unknown as { cardTorp: Text }).cardTorp;
      assert.ok(torp.visible && torp.text === 'TORP 2', 'the count is not on the selection card');
      const cells = (world.chart as unknown as { barButtons: Array<{ label: string }> }).barButtons;
      assert.ok(
        !cells.some((cell) => cell.label.startsWith('TORP')),
        'TORP is still holding a command cell'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1260. CHARGE drops into the band below the hull's own depth — the test
   * `Match.orderDepthCharge` makes — not one rung down from where the hull is
   * headed. A Mid-Water hull's charge went to the duct's 1,200 m, inside its
   * own band, and the server refused it; mid-dive, the rung came off the
   * ordered depth.
   */
  it('sets a charge to the station of the band under the hull, wherever it is headed', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      // Refitted to PR-3, so the rating carries every charge below and this
      // test asks only where the charge is set; #1268's case is the next one.
      corvette.pressureRating = 3;
      const charge = (depth: number, depthOrder?: number): unknown => {
        corvette.depth = depth;
        corvette.depthOrder = depthOrder;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        return world.log.first('onDepthCharge')?.[1];
      };
      assert.equal(charge(900), 2400, "a Mid-Water hull's charge is set to 2,400 m, not the duct");
      assert.equal(charge(300), 1000, "a Shelf hull's charge is set to Mid-Water's 1,000 m");
      assert.equal(charge(900, 2400), 2400, 'mid-dive, from the band the hull is in');
      assert.equal(charge(2400), undefined, 'and from the Abyssal there is no band below');

      // And the cell prints that depth and its band before the press (#1754):
      // the band a charge must cross, read off the instrument.
      const printed = (depth: number): string | undefined => {
        corvette.depth = depth;
        corvette.depthOrder = undefined;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.frame(1);
        return textContents(world.app.stage).find((line) => / m (SHELF|MID|ABYSS)$/.test(line));
      };
      assert.equal(printed(300), '1,000 m MID', 'from the Shelf, Mid-Water at 1,000 m');
      assert.equal(printed(900), '2,400 m ABYSS', 'from Mid-Water, the Abyssal at 2,400 m');
      assert.equal(printed(2400), undefined, 'and from the Abyssal, nothing');

      // The button greys on the same test: lit mid-dive, where a press fires,
      // and grey from the Abyssal, where a press does nothing.
      const pressed = (depth: number, depthOrder?: number): { grey: boolean; set: unknown } => {
        corvette.depth = depth;
        corvette.depthOrder = depthOrder;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.log.calls.length = 0;
        const grey = barGrey(world.app, 'CHARGE');
        const cell = barLabel(world, 'CHARGE');
        world.app.canvas.dispatch('pointerdown', {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: cell.x,
          clientY: cell.y,
        });
        world.frame(1);
        return { grey, set: world.log.first('onDepthCharge')?.[1] };
      };
      assert.deepEqual(
        pressed(900, 2400),
        { grey: false, set: 2400 },
        'the button is lit and fires mid-dive, from the band the hull is in'
      );
      assert.deepEqual(
        pressed(2400),
        { grey: true, set: undefined },
        'and is grey from the Abyssal, where a press does nothing'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1268. A charge carries its dropper's rating, and the server refuses one
   * set past it, so CHARGE greys on the same shared test (`depthChargeCarries`)
   * and says why. The rating is the server's, refits counted: the same hull
   * refitted to PR-3 drops.
   */
  it("greys CHARGE where the hull's rating cannot carry the charge, and says why", async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      assert.equal(corvette.pressureRating, 2, 'the canned Corvette is PR-2');
      const pressed = (depth: number, rating: number): { grey: boolean; set: unknown } => {
        corvette.depth = depth;
        corvette.pressureRating = rating;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.log.calls.length = 0;
        const grey = barGrey(world.app, 'CHARGE');
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        world.frame(1);
        return { grey, set: world.log.first('onDepthCharge')?.[1] };
      };

      assert.deepEqual(
        pressed(900, 2),
        { grey: true, set: undefined },
        "a PR-2 hull's charge into the Abyssal is greyed, and the key sends nothing"
      );
      assert.ok(
        textContents(world.app.stage).some((line) =>
          line.includes('CHARGE: a PR-2 charge implodes before 2,400 m')
        ),
        'the refusal names the rating and the depth'
      );
      assert.deepEqual(
        pressed(300, 2),
        { grey: false, set: 1000 },
        'the same hull on the Shelf still drops into Mid-Water, which it is rated for'
      );
      assert.deepEqual(
        pressed(900, 3),
        { grey: false, set: 2400 },
        'and refitted to PR-3 it drops into the Abyssal'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1994. `C` with the pointer on a classified hull or structure sets the
   * charge to that contact's depth, since a structure on a 1,500 m floor sits
   * under no band station; off a contact, on fauna, and from the button the
   * station holds. The server's two tests still decide (`Match.orderDepthCharge`),
   * so a contact in the dropper's own band is refused with the reason, and
   * CHARGE's second line prints the depth the key would set.
   */
  it("sets a charge to the depth of the contact under the pointer, on the server's tests", async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      corvette.pressureRating = 3;
      // Alone, so the click that selects it can land on no other hull.
      snapshot.units = [corvette];
      const byId = (id: number) => snapshot.contacts.find((c) => c.id === id)!;
      const hull = byId(104); // a Tier 4 Corvette at 2,400 m
      const turret = byId(105); // a Tier 3 Sentinel Turret at 1,100 m
      const draymaw = byId(106); // a Tier 3 fauna contact at 2,600 m
      const bearing = byId(102); // a Tier 2 return, which earns no depth
      hull.depth = 2200;

      const aimAt = (
        depth: number,
        on: { x: number; y: number; depth?: number } | null
      ): { set: unknown; line: string | undefined; grey: boolean } => {
        corvette.depth = depth;
        corvette.depthOrder = undefined;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        const target = on ?? { x: corvette.x + 900, y: corvette.y + 900, depth };
        world.chart.focusOn(target.x, target.y);
        world.frame(2);
        const at = world.conn.projectPoint(target.x, target.y, target.depth ?? null);
        assert.ok(at.visible, 'the camera is looking at the point the pointer rests on');
        world.app.canvas.dispatch('pointermove', { clientX: at.x, clientY: at.y, buttons: 0 });
        world.frame(1);
        const grey = barGrey(world.app, 'CHARGE');
        const line = textContents(world.app.stage).find((text) =>
          / m (SHELF|MID|ABYSS)$/.test(text)
        );
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        world.frame(1);
        return { set: world.log.first('onDepthCharge')?.[1], line, grey };
      };

      assert.deepEqual(
        aimAt(300, hull),
        { set: 2200, line: '2,200 m ABYSS', grey: false },
        "from the Shelf, on a hull at 2,200 m, the charge is set to the hull's depth"
      );
      assert.deepEqual(
        aimAt(300, turret),
        { set: 1100, line: '1,100 m MID', grey: false },
        'on a structure, to the structure'
      );
      assert.deepEqual(
        aimAt(300, null),
        { set: 1000, line: '1,000 m MID', grey: false },
        'off any contact, the station of the band below'
      );
      assert.deepEqual(
        aimAt(300, draymaw),
        { set: 1000, line: '1,000 m MID', grey: false },
        'and on fauna too: a charge is never spent on a fish'
      );
      assert.deepEqual(
        aimAt(300, bearing),
        { set: 1000, line: '1,000 m MID', grey: false },
        'and on a Tier 2 return, which carries no earned depth'
      );

      const inBand = aimAt(900, turret);
      assert.deepEqual(
        inBand,
        { set: undefined, line: '1,100 m MID', grey: true },
        "a Mid-Water hull's charge on a Mid-Water turret is refused, and the cell greys"
      );
      assert.ok(
        textContents(world.app.stage).some((text) =>
          text.includes("CHARGE: contact at 1,100 m is in this hull's band")
        ),
        'the refusal says the contact shares the band'
      );

      corvette.pressureRating = 2;
      assert.deepEqual(
        aimAt(300, hull),
        { set: undefined, line: '2,200 m ABYSS', grey: true },
        'a PR-2 charge set to a hull at 2,200 m is refused on its rating'
      );
      assert.ok(
        textContents(world.app.stage).some((text) =>
          text.includes('CHARGE: a PR-2 charge implodes before 2,200 m')
        ),
        'and the refusal names the rating and the depth'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * #1363. Only a hull with a gun carries the noisemaker suite (`spawnUnit`'s
   * `attackDamage > 0`), and a missing `decoyCooldownS` read as "ready" for a
   * hull without one, so DECOY lit for a Harvester or a Weaver and the press
   * sent what the server drops without a word. §7 wants it greyed with a
   * reason; the Corvette is the control, and a mixed selection sends only the
   * hull that has the suite.
   */
  it('greys DECOY with a reason when no selected hull carries the suite', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const [corvette, weaver, harvester] = [11, 12, 13].map((id) =>
        snapshot.units.find((unit) => unit.id === id)!
      );
      weaver!.kind = UnitKind.Weaver;
      weaver!.silentRunning = false;
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);

      const pressed = (
        hulls: Array<{ x: number; y: number; depth: number }>
      ): { grey: boolean; sent: unknown; said: boolean } => {
        hulls.forEach((hull, i) => selectHull(world, hull, i > 0));
        world.log.calls.length = 0;
        const grey = barGrey(world.app, 'DECOY');
        const cell = barLabel(world, 'DECOY');
        world.app.canvas.dispatch('pointerdown', {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: cell.x,
          clientY: cell.y,
        });
        world.frame(1);
        const said = textSaying(world.app.stage, NO_DECOY_TEXT) !== null;
        const sent = world.log.first('onDeployNoisemaker')?.[0];
        return { grey, sent, said };
      };

      for (const [name, hull] of [
        ['a Harvester', harvester!],
        ['a Weaver', weaver!],
      ] as const) {
        assert.deepEqual(
          pressed([hull]),
          { grey: true, sent: undefined, said: true },
          `DECOY is live for ${name}, or its press said nothing`
        );
        // The key is the same refusal, not a second route around it.
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyN' });
        dispatchWindow('keyup', { code: 'KeyN' });
        assert.equal(world.log.first('onDeployNoisemaker'), undefined, `N sent ${name}'s decoy`);
      }
      // The hint bar holds a refusal for a few seconds of wall clock, so the
      // lit presses below are read by what they send, not by what it says.
      assert.deepEqual(
        { ...pressed([corvette!]), said: undefined },
        { grey: false, sent: [11], said: undefined },
        "the Corvette's suite is ready, and the press drops it"
      );
      assert.deepEqual(
        { ...pressed([harvester!, corvette!]), said: undefined },
        { grey: false, sent: [11], said: undefined },
        'a mixed selection lights DECOY and sends only the hull with the suite'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * docs/ui-ux.md §7: an action a mission withholds greys "with a reason
   * attached", never silently. ENGAGE took that fix alone (#989), and PING
   * was still greyed with nothing to say when pressed (#1721), with MINE and
   * SCREEN as silent beside it. So the property is held over every ability
   * and every cell rather than one more case: a cell a lock greys refuses
   * with that lock's reason, and a press says it and sends nothing.
   *
   * Two pages, because a lock can only grey what is drawn: the squad page of
   * a PR-3 Corvette given a magazine of decoys (so SCREEN is on it), and the
   * build page with nothing selected. The record lists every ability, so a new one
   * fails type-check here until it is added.
   */
  it('says the lock when a cell a mission lock greys is pressed', async () => {
    const abilities = Object.keys({
      weapons: true,
      torpedoes: true,
      mines: true,
      depthCharges: true,
      noisemakers: true,
      activeSonar: true,
      construction: true,
    } satisfies Record<MissionAbility, true>) as MissionAbility[];
    type Cell = { label: string; enabled: boolean; refusal?: string; reason?: string };
    const model = (world: Booted): Cell[] =>
      (world.chart as unknown as { buildBarModel(): Cell[] }).buildBarModel();

    const greyed: Record<string, string[]> = {};
    for (const ability of abilities) {
      for (const page of ['squad', 'build'] as const) {
        const world = await boot();
        try {
          const snapshot = cannedSnapshot();
          const corvette = snapshot.units.find((unit) => unit.id === 11)!;
          corvette.decoys = 3;
          // PR-3, so a charge reaches the band below and CHARGE is live
          // until the lock greys it, not greyed already by the rating.
          corvette.pressureRating = 3;
          world.chart.applySnapshot(snapshot);
          world.conn.applySnapshot(snapshot);
          world.frame(1);
          if (page === 'squad') selectHull(world, corvette);

          const open = new Map(model(world).map((cell) => [cell.label, cell.enabled]));
          const reason = `withheld by the mission — ${ability}`;
          world.chart.setMissionLocks([{ ability, reason }]);
          world.frame(1);
          const dead = model(world).filter(
            (cell) => open.get(cell.label) === true && !cell.enabled
          );
          for (const cell of dead) {
            assert.equal(
              cell.refusal,
              reason,
              `${cell.label} greys under ${ability} with no reason`
            );
            // §7's key line (#2182): the key says `withheld`, the word the
            // panel's list uses, and the press says the lock's own words.
            assert.equal(cell.reason, 'withheld', `${cell.label} greys under ${ability} unsaid`);
          }
          if (dead.length > 0) {
            assert.ok(
              textSaying(world.app.stage, 'withheld') !== null,
              `no greyed key under ${ability} draws its line`
            );
          }

          // Each press through the pointer, with its own words, so a reason
          // still standing from the cell before cannot answer for this one.
          for (const cell of dead) {
            const words = `${reason} (${cell.label})`;
            world.chart.setMissionLocks([{ ability, reason: words }]);
            world.frame(1);
            world.log.calls.length = 0;
            const at = barLabel(world, cell.label);
            world.app.canvas.dispatch('pointerdown', {
              button: 0,
              pointerId: 1,
              pointerType: 'mouse',
              clientX: at.x,
              clientY: at.y,
            });
            world.frame(1);
            assert.ok(
              textSaying(world.app.stage, words) !== null,
              `a press on ${cell.label} under ${ability} said nothing`
            );
            assert.deepEqual(
              world.log.calls.map((call) => call.name),
              ['onInterfaceCue'],
              `a press on ${cell.label} under ${ability} sent an order, or no refusal cue`
            );
          }
          if (dead.length > 0) greyed[`${ability} · ${page}`] = dead.map((cell) => cell.label);
        } finally {
          world.teardown();
        }
      }
    }
    // The premise: the locks reached the cells this test is about, so a
    // property that held only because nothing greyed is not mistaken for one.
    assert.deepEqual(greyed, {
      'weapons · squad': ['ENGAGE'],
      'mines · squad': ['MINE'],
      'depthCharges · squad': ['CHARGE'],
      'noisemakers · squad': ['DECOY', 'SCREEN 3'],
      'activeSonar · squad': ['PING'],
    });
  });

  /**
   * docs/ui-ux.md §7 again, over every cause rather than the mission's: a cell
   * greys "with a reason attached", never silently. The locks were fixed twice
   * (#989, #1721) and SCREEN still greyed between decoys with nothing to say
   * (#1732), beside an empty magazine, a recharging DECOY, ENGAGE over
   * harvesters and a squad page with nothing selected. So every drawn cell
   * that greys, in each state below, carries a refusal, and a press says it
   * and sends no order.
   *
   * The states are the causes the card greys on: nothing selected on the
   * squad page (a mission that withholds construction leaves only that page),
   * a Harvester, a Corvette whose suite recharges with its magazine empty,
   * and one between decoys.
   */
  it('says why when any greyed command-card cell is pressed', async () => {
    type Cell = { label: string; enabled: boolean; refusal?: string };
    const states: Array<{
      name: string;
      setup(world: Booted, units: Map<number, OwnUnit>): void;
    }> = [
      {
        name: 'nothing selected, construction withheld',
        setup: (world) => {
          world.chart.setMissionLocks([
            { ability: 'construction', reason: 'withheld by the mission' },
          ]);
        },
      },
      { name: 'a Harvester', setup: (world, units) => selectHull(world, units.get(13)!) },
      {
        name: 'a Corvette recharging, magazine empty',
        setup: (world, units) => selectHull(world, units.get(11)!),
      },
      {
        name: 'a Corvette between decoys',
        setup: (world, units) => selectHull(world, units.get(11)!),
      },
    ];

    const greyed: Record<string, string[]> = {};
    for (const state of states) {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        const corvette = snapshot.units.find((unit) => unit.id === 11)!;
        if (state.name === 'a Corvette recharging, magazine empty') {
          corvette.decoyCooldownS = 7.2;
          corvette.decoys = 0;
        } else if (state.name === 'a Corvette between decoys') {
          corvette.decoys = 3;
          corvette.decoyLayCooldownS = 2.1;
        }
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        state.setup(world, new Map(snapshot.units.map((unit) => [unit.id, unit])));
        world.frame(1);

        // The drawn cells, not the model: a cell the card yielded cannot be
        // pressed, and the tab strip's are always lit.
        const drawn = (world.chart as unknown as { barButtons: Cell[] }).barButtons;
        const dead = drawn.filter((cell) => !cell.enabled);
        for (const cell of dead) {
          assert.ok(
            (cell.refusal ?? '').length > 0,
            `${cell.label} greys with no reason (${state.name})`
          );
        }
        for (const cell of dead) {
          world.log.calls.length = 0;
          const at = barLabel(world, cell.label);
          world.app.canvas.dispatch('pointerdown', {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
          world.frame(1);
          assert.ok(
            textSaying(world.app.stage, cell.refusal!) !== null,
            `a press on ${cell.label} said nothing (${state.name})`
          );
          assert.deepEqual(
            world.log.calls.map((call) => [call.name, ...call.args]),
            [['onInterfaceCue', 'refused']],
            `a press on ${cell.label} sent an order, or no refusal cue (${state.name})`
          );
        }
        if (state.name === 'a Corvette recharging, magazine empty') {
          // `N` is the same refusal as the cell, not a silent drop beside it.
          world.log.calls.length = 0;
          dispatchWindow('keydown', { code: 'KeyN' });
          dispatchWindow('keyup', { code: 'KeyN' });
          world.frame(1);
          assert.ok(
            textSaying(world.app.stage, 'DECOY: the suite is recharging — ready in 8 s') !== null,
            'N refused a recharging decoy without its words'
          );
          assert.deepEqual(
            world.log.calls.map((call) => [call.name, ...call.args]),
            [['onInterfaceCue', 'refused']],
            'N sent a recharging decoy, or refused without a cue'
          );
        }
        greyed[state.name] = dead.map((cell) => cell.label);
      } finally {
        world.teardown();
      }
    }
    // The premise: each state greys the cells it is here for, so the property
    // is not held by a card that greyed nothing.
    assert.deepEqual(greyed, {
      'nothing selected, construction withheld': [
        'SILENT',
        'DRIVE OFF',
        'PING',
        'RISE',
        'DIVE',
        'ENGAGE',
        'STOP',
        'HOLD',
      ],
      // CHARGE is the canned PR-2 hulls' implosion, already with its reason.
      // A lone Harvester carries no gun, so it has no suite, no mine and no shot.
      'a Harvester': ['ENGAGE', 'DECOY', 'MINE', 'CHARGE'],
      'a Corvette recharging, magazine empty': ['DECOY', 'SCREEN 0', 'CHARGE'],
      'a Corvette between decoys': ['SCREEN 3', 'CHARGE'],
    });
  });

  /**
   * docs/invariants.md row 51. The grey is a promise about the press: a lit
   * ordnance cell sends its order and a grey one sends none. DECOY and SCREEN
   * once read the first hull while their orders searched the whole selection
   * (#1735), so a recharging Corvette selected beside a ready hull greyed a
   * cell whose order would have worked. The states are mixed selections, the
   * input that tells "the first hull" from "the hulls the order uses".
   */
  it('lights an ordnance cell exactly when a press sends its order, over a mixed selection', async () => {
    type Cell = { label: string; enabled: boolean; refusal?: string; action(): void };
    const ORDERS = ['onDeployNoisemaker', 'onLayDecoy', 'onLayMine', 'onDepthCharge'];
    const ORDNANCE = /^(DECOY|SCREEN|MINE|CHARGE)\b/;
    type Hull = Pick<OwnUnit, 'decoyCooldownS' | 'decoys' | 'decoyLayCooldownS'>;
    // Hull 11, a Corvette, comes first in the snapshot and so first in the
    // selection; hull 14, an Abyssal Submersible, carries the suite too.
    const states: Array<{ name: string; corvette: Hull; sub: Hull; expect: unknown }> = [
      {
        name: 'a recharging, empty Corvette beside a ready Submersible',
        corvette: { decoyCooldownS: 7.2, decoys: 0 },
        sub: { decoys: 3 },
        expect: {
          DECOY: { enabled: true, sent: [[14]] },
          'SCREEN 3': { enabled: true, sent: [14] },
        },
      },
      {
        name: 'a rack on the second hull only',
        corvette: {},
        sub: { decoys: 2 },
        expect: {
          DECOY: { enabled: true, sent: [[11, 14]] },
          'SCREEN 2': { enabled: true, sent: [14] },
        },
      },
      {
        name: 'both recharging, both between decoys',
        corvette: { decoyCooldownS: 7.2, decoys: 2, decoyLayCooldownS: 4 },
        sub: { decoyCooldownS: 3.1, decoys: 3, decoyLayCooldownS: 1.2 },
        expect: {
          DECOY: {
            enabled: false,
            refusal: 'DECOY: the suite is recharging — ready in 4 s',
          },
          'SCREEN 3': { enabled: false, refusal: 'SCREEN: next decoy in 2 s' },
        },
      },
      {
        name: 'both magazines empty',
        corvette: { decoys: 0 },
        sub: { decoys: 0, decoyLayCooldownS: 1.2 },
        expect: {
          DECOY: { enabled: true, sent: [[11, 14]] },
          'SCREEN 0': {
            enabled: false,
            refusal: 'SCREEN: magazine empty — rearm at a Bastion or a Foundry',
          },
        },
      },
    ];

    for (const state of states) {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        const corvette = snapshot.units.find((unit) => unit.id === 11)!;
        const sub = snapshot.units.find((unit) => unit.id === 14)!;
        Object.assign(corvette, state.corvette);
        Object.assign(sub, state.sub);
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        selectHull(world, sub, true);

        const drawn = (world.chart as unknown as { barButtons: Cell[] }).barButtons.filter((cell) =>
          ORDNANCE.test(cell.label)
        );
        const seen: Record<string, unknown> = {};
        for (const cell of drawn) {
          world.log.calls.length = 0;
          const at = barLabel(world, cell.label);
          world.app.canvas.dispatch('pointerdown', {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
          world.frame(1);
          const orders = world.log.calls.filter((call) => ORDERS.includes(call.name));
          // The property, over every ordnance cell the card drew.
          assert.equal(
            orders.length > 0,
            cell.enabled,
            `${cell.label} is ${cell.enabled ? 'lit' : 'grey'} but a press ` +
              `${orders.length > 0 ? 'sent' : 'sent nothing'} (${state.name})`
          );
          if (!cell.enabled) {
            assert.ok(
              textSaying(world.app.stage, cell.refusal ?? '\u0000') !== null,
              `a press on ${cell.label} did not say why (${state.name})`
            );
            // A grey press never reaches the order, so the press alone cannot
            // tell a true grey from a false one. Run the order past the grey:
            // it must find no hull to send either.
            world.log.calls.length = 0;
            cell.action();
            assert.deepEqual(
              world.log.calls.filter((call) => ORDERS.includes(call.name)),
              [],
              `${cell.label} greys, but its order sends (${state.name})`
            );
          }
          if (/^(DECOY|SCREEN)/.test(cell.label)) {
            seen[cell.label] = cell.enabled
              ? { enabled: true, sent: orders[0]!.args }
              : { enabled: false, refusal: cell.refusal };
          }
        }
        assert.deepEqual(seen, state.expect, state.name);
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * The selection §9 names, offering more than the card holds: a screen hull,
   * a transport and a harvester make fifteen entries, so three have to yield —
   * and it is the deselect, the one entry whose loss costs nothing (a click on
   * empty water does the same), while `SCREEN` and `LAND`, which nothing but
   * the card reaches, both stay. Since Dive, Rise and Follow left the page
   * (#1132) a torpedo hull alone fits with room, so this is the case that
   * still makes the yield order decide anything. The restored depth shortcuts
   * yield before these existing mouse routes.
   */
  it('yields deselect and depth shortcuts before existing mixed-selection orders', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const [screen, transport, harvester] = [11, 12, 13].map((id) =>
        snapshot.units.find((unit) => unit.id === id)!
      );
      // The Corvette carries a magazine of decoys, the scout a hold: the two
      // only-route entries, on the canned match's own hulls.
      screen!.decoys = 3;
      transport!.hold = { used: 0, berths: 4 };
      transport!.holding = false;
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      selectHull(world, screen!);
      selectHull(world, transport!, true);
      selectHull(world, harvester!, true);

      const lines = textContents(world.app.stage);
      for (const label of ['SCREEN 3', 'LAND 0/4', 'THR', 'DECOY', 'MINE', 'CHARGE']) {
        assert.ok(
          lines.some((line) => line.includes(label)),
          `${label} is not on the card — the yield order dropped the wrong entry`
        );
      }
      assert.ok(
        !lines.some((line) => line.trim() === 'deselect'),
        'the deselect is still on a card that was offered fifteen'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * The mixed-selection page now has a push order that disagrees with its
   * ranks. Keep the property pinned independently of that page: fourteen
   * offers with the two only-route entries pushed last, so keeping whatever
   * was pushed first would drop both.
   */
  it('yields lowest rank first, and the later of two equals, whatever the push order', () => {
    const entry = (label: string, yieldRank?: number) => ({ label, yieldRank });
    const model = [
      entry('situational, first', YIELD.SITUATIONAL),
      ...Array.from({ length: 9 }, (_, i) => entry(`core ${i}`)),
      entry('deselect', YIELD.DESELECT),
      entry('situational, second', YIELD.SITUATIONAL),
      entry('screen', YIELD.ONLY_ROUTE),
      entry('land', YIELD.ONLY_ROUTE),
    ];
    assert.deepEqual(
      yieldToCells(model, 12).map((kept) => kept.label),
      model
        .map((offered) => offered.label)
        .filter((label) => label !== 'deselect' && label !== 'situational, second'),
      'the deselect goes first, then the later situational entry, and the rest keep their order'
    );
    assert.equal(
      yieldToCells(model.slice(0, 12), 12).length,
      12,
      'a card that fits yields nothing'
    );
  });

  /**
   * The other half of the same argument, and the half #776 and #820 report:
   * a navy's roster is nineteen offers against twelve cells, so yielding by
   * rank is not enough — three of the four navies lost every Slipway hull.
   * §9's answer is the page, and the strip is where a page is reached.
   */
  it('gives each yard a tab, and the Harvester the Bastion’s page', async () => {
    const world = await boot();
    try {
      // Trimmed, because the assertions below match a tab exactly. Retired
      // tabs are already out: `textContents` walks visibility since #826,
      // which is the rule this test copied by hand before it did.
      const strip = (): string[] => barNames(world).map((text) => text.text.trim());
      world.frame(2);

      // FOUNDRY and SLIPWAY are the tabs, in place of the one UNITS tab,
      // because they are the two yards a commander may not have.
      for (const tab of ['BUILD', 'FOUNDRY', 'SLIPWAY']) {
        assert.ok(strip().includes(tab), `${tab} is not on the tab strip`);
      }
      assert.ok(!strip().includes('UNITS'), 'the single UNITS tab is still there');

      // The canned base is a Bastion and a half-built Refinery, so no yard
      // stands: the Bastion's page is the one with anything live on it, and
      // reaching it is what selecting the Bastion does (§9, "A page opens by
      // selection").
      const bastion = cannedSnapshot().structures.find(
        (structure) => structure.kind === StructureKind.Bastion
      );
      assert.ok(bastion !== undefined, 'the canned match has no Bastion to select');
      selectHull(world, bastion);

      assert.ok(
        strip().includes('HRV'),
        'selecting the Bastion did not open the page its Harvester sits on'
      );
      assert.ok(
        strip().includes('BASTION'),
        'the open page has no tab lit for it — the strip is lying about what the card shows'
      );

      // The page really is one line's rather than the flat roster. The shared
      // suite pins §9's figures against `productionPageFor`; this pins the
      // card against the renderer's own `pageRoster`, so the two cannot drift
      // apart in silence.
      // Foundry hulls that survived the old flat roster's yield, which is what
      // makes them the ones worth asserting: a regression to flat puts them
      // back on this card. A Slipway hull or the Derrick would be absent under
      // that regression too, so they would prove nothing here.
      for (const elsewhere of ['SCT', 'CRV']) {
        assert.ok(
          !strip().includes(elsewhere),
          `${elsewhere} is on the Bastion's page — the card is not paging`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('opens the page of the production structure selected last', async () => {
    const world = await boot();
    try {
      const strip = (): string[] => barNames(world).map((text) => text.text.trim());
      const snapshot = cannedSnapshot();
      const bastion = snapshot.structures.find(
        (structure) => structure.kind === StructureKind.Bastion
      );
      assert.ok(bastion !== undefined, 'the canned match has no Bastion to select');
      const foundry = {
        ...bastion,
        id: 999_001,
        kind: StructureKind.Foundry,
        x: bastion.x + 100,
      };
      const withFoundry = { ...snapshot, structures: [...snapshot.structures, foundry] };
      world.chart.applySnapshot(withFoundry);
      world.conn.applySnapshot(withFoundry);
      world.frame(2);

      selectHull(world, bastion);
      selectHull(world, foundry, true);

      assert.ok(
        strip().includes('SCT'),
        'shift-selecting a Foundry after a Bastion did not open the Foundry page'
      );
      assert.ok(
        !strip().includes('HRV'),
        'the Bastion page stayed open after a later production structure was selected'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * The strip grew from three tabs to as many as five, and `MENU` is anchored
   * to the right edge with nothing between them. The row yields where it runs
   * short ("the tab row and MENU on the glass" holds how), and §11's 200% is
   * where a HUD unit is most expensive.
   *
   * Five is the real worst case and it takes a mixed selection to reach: the
   * structure branch of the auto-open wins, so a Bastion *and* a hull gives
   * BUILD, both yards, the Bastion's own tab, and SQUAD.
   */
  it('keeps the widest tab strip clear of MENU at 200%', async () => {
    const world = await boot();
    try {
      // Select at 100%, where the projection the click relies on is the one
      // the other tests use, then scale — the strip is laid out per frame, so
      // the scale is what is under test rather than the click.
      const bastion = cannedSnapshot().structures.find(
        (structure) => structure.kind === StructureKind.Bastion
      );
      assert.ok(bastion !== undefined, 'the canned match has no Bastion to select');
      const hull = cannedSnapshot().units.find((unit) => unit.torpedoes !== undefined);
      assert.ok(hull !== undefined, 'the canned match has no hull to add to the selection');
      selectHull(world, bastion);
      selectHull(world, hull, true);
      world.chart.setUiScale(2);
      world.frame(2);

      const spans = new Map<string, { left: number; right: number }>();
      // Not `textContents`: this one wants each label's span, not its string.
      // It prunes for the same reason (#826) — a hidden panel's labels are not
      // on the bar, and checking only `node.visible` would walk into one.
      const walk = (node: Container): void => {
        if (!node.visible) return;
        if (node instanceof Text) {
          spans.set(node.text, { left: node.x, right: node.x + node.width });
        }
        for (const child of node.children) walk(child as Container);
      };
      walk(world.app.stage as unknown as Container);

      const menu = spans.get('MENU');
      assert.ok(menu !== undefined, 'the MENU door is not on the bar');
      const tabs = ['BUILD', 'FOUNDRY', 'SLIPWAY', 'BASTION', 'SQUAD'].map((name) => {
        const span = spans.get(name);
        assert.ok(span !== undefined, `${name} is not on the tab strip`);
        return { name, span };
      });
      for (const { name, span } of tabs) {
        assert.ok(
          span.right < menu.left,
          `${name} runs into MENU at 200% — the strip has outgrown the bar`
        );
      }
    } finally {
      world.teardown();
    }
  });
});

describe('a live track flashes and sprays when its hp falls (#1517)', () => {
  type Hits = { trackHits: { fired: number; count: number } };
  /** Two snapshots of one Tier-4 track, the second with less hp; the frames' draw count after each. */
  const strike = async (reduced: boolean) => {
    const world = await boot();
    try {
      world.chart.setReducedMotion(reduced);
      const hits = (world.chart as unknown as Hits).trackHits;
      const template = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const at = (tick: number, hp: number) => ({
        ...cannedSnapshot(tick),
        contacts: [{ ...template, id: 7777, hp, tick }],
      });
      world.chart.applySnapshot(at(1000, 120));
      world.frame(1);
      const before = drawInstructions(world.app.stage);
      world.chart.applySnapshot(at(1001, 120));
      assert.equal(hits.fired, 0, 'an unchanged track is not hit');
      world.chart.applySnapshot(at(1002, 80));
      world.frame(1);
      const after = drawInstructions(world.app.stage);
      // Another snapshot at the new hp: the blow is not thrown twice.
      world.chart.applySnapshot(at(1003, 80));
      return { fired: hits.fired, count: hits.count, added: after - before };
    } finally {
      world.teardown();
    }
  };

  it('fires once on the drop and draws its spray on the chart', async () => {
    const { fired, count, added } = await strike(false);
    assert.equal(fired, 1);
    assert.equal(count, 1);
    assert.ok(added > HIT_PARTICLES_MIN, `the spray is drawn (${added} more draws)`);
  });

  it('keeps the flash and drops the spray under reduced motion', async () => {
    const { fired, added } = await strike(true);
    assert.equal(fired, 1);
    assert.equal(added, 1, 'the flash alone');
  });
});

/**
 * What the chart tells the mix about a snapshot (#2229).
 *
 * The mix knows only what it is handed here, so what it may not say has to be
 * left out here too.
 */
describe('what the mix is told', () => {
  /** Apply a snapshot, and hand back what one of the mix's callbacks was given for it. */
  function telling<Frame>(world: Booted, name: string): (over: Partial<EchoSnapshot>) => Frame {
    let tick = 1000;
    return (over) => {
      tick = over.tick ?? tick + SIM.TICK_HZ / SIM.ECHO_HZ;
      world.log.calls.length = 0;
      world.chart.applySnapshot({ ...cannedSnapshot(tick), ...over, tick });
      return world.log.calls.filter((call) => call.name === name).at(-1)!.args[0] as Frame;
    };
  }

  it('hears the hum of someone else’s economy, and not the player’s own', async () => {
    // Marks carry no owner, a depot hums at every delivery, and the listener
    // nearest it is the player whose depot it is.
    const world = await boot();
    try {
      const hears = telling<Map<EchoMarkKind, number>>(world, 'onMarkAudio');
      const bastion = cannedSnapshot().structures.find((s) => s.kind === StructureKind.Bastion)!;
      const mark = (kind: EchoMarkKind, x: number, y: number) => [
        { id: 900, kind, x, y, intensity: 0.7 },
      ];
      const home = hears({ marks: mark(EchoMarkKind.IndustrialHum, bastion.x + 90, bastion.y) });
      assert.equal(home.get(EchoMarkKind.IndustrialHum), undefined, 'the player’s own depot');
      const theirs = hears({ marks: mark(EchoMarkKind.IndustrialHum, 3200, 3000) });
      assert.equal(theirs.get(EchoMarkKind.IndustrialHum), 0.7);
      // What was fought over the depot is still news of the past.
      const fought = hears({ marks: mark(EchoMarkKind.Battle, bastion.x, bastion.y) });
      assert.equal(fought.get(EchoMarkKind.Battle), 0.7);
    } finally {
      world.teardown();
    }
  });

  it('tells a picket’s own cadence from an order to ping', async () => {
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const picket = { ...cannedSnapshot().units[0]!, id: 4242, kind: UnitKind.Beacon };
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const near = [{ ...track, id: 7777, x: picket.x + 300, y: picket.y }];
      // The event says which it was, and the hull's own SIG does not: 80 for the
      // cadence and 95 for the button, then kelp's cutters on top, or a Spore Veil's
      // four tenths. Read off that, a picket in kelp was the commander's ping and the
      // commander's in a veil was a picket's (docs/systems-echo.md §5).
      const sent = (sig: number, routine: boolean) =>
        own({
          units: [{ ...picket, sig }],
          contacts: near,
          selfEvents: [
            { kind: SelfEventKind.Ping, unitId: picket.id, ...(routine ? { routine } : {}) },
          ],
        });
      for (const sig of [CADENCE_PING.EMITTER_SIG, 100, 38]) {
        assert.deepEqual(sent(sig, true).returns, [], 'nobody asked, so nothing answers');
        assert.equal(sent(sig, false).returns.length, 1, `an order heard at SIG ${sig}`);
      }
    } finally {
      world.teardown();
    }
  });

  it('knows its own depot’s hum for its own after the depot has gone', async () => {
    // A hum outlives what made it by up to 45 seconds. Read off the structures of
    // the moment, a refinery the player had never heard began to hum as somebody
    // else's on the tick it was destroyed.
    const world = await boot();
    try {
      const hears = telling<Map<EchoMarkKind, number>>(world, 'onMarkAudio');
      const bastion = cannedSnapshot().structures.find((s) => s.kind === StructureKind.Bastion)!;
      const depot = { ...bastion, id: 5150, x: bastion.x + 1500, y: bastion.y + 1500 };
      const marks = [
        { id: 900, kind: EchoMarkKind.IndustrialHum, x: depot.x, y: depot.y, intensity: 0.7 },
      ];
      const hum = (tick: number, structures: OwnStructure[]) =>
        hears({ tick, structures, marks }).get(EchoMarkKind.IndustrialHum);
      // A site is nobody's depot yet, so what hums beside it is an enemy's.
      assert.equal(hum(1000, [{ ...depot, buildProgress: 0.4 }]), 0.7);
      assert.equal(hum(1012, [depot]), undefined, 'the premise');
      assert.equal(hum(1024, []), undefined, 'the refinery was heard as it died');
      const gone = 1024 + ECHO_MARKS.HUM_DECAY_S * SIM.TICK_HZ;
      assert.equal(hum(gone, []), 0.7, 'and an enemy working there later is heard');
    } finally {
      world.teardown();
    }
  });

  it('acquires a track once, and again only after it has really been lost', async () => {
    // A contact at the edge of Tier 4 crosses it for as long as it is there.
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const at = (tier: ResolutionTier, tick: number): number | undefined =>
        heard({ tick, contacts: [{ ...track, id: 7777, tier }] }).entries.find((e) => e.id === 7777)
          ?.lockInS;
      const s = SIM.TICK_HZ;
      assert.equal(at(ResolutionTier.Track, 2000), 0);
      assert.equal(at(ResolutionTier.Track, 2000 + s), undefined, 'held, not acquired again');
      assert.equal(at(ResolutionTier.Bearing, 2000 + 2 * s), undefined);
      assert.equal(at(ResolutionTier.Track, 2000 + 3 * s), undefined, 'a flicker locked again');
      assert.equal(at(ResolutionTier.Bearing, 2000 + 4 * s), undefined);
      assert.equal(at(ResolutionTier.Bearing, 2000 + 12 * s), undefined);
      assert.equal(at(ResolutionTier.Track, 2000 + 14 * s), 0, 'lost for ten seconds, and won');
    } finally {
      world.teardown();
    }
  });

  it('locks a ping’s finds on their echoes, and closes the brackets with the tone', async () => {
    // docs/ui-ux.md §11 makes the brackets the tone's visual half, so they are
    // one event: on the echo where a ping found the contact, in turn where
    // several are simply there.
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const flash = (world.chart as unknown as { lockFlash: Map<number, number> }).lockFlash;
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = { ...cannedSnapshot().units[0]!, sig: ACTIVE_SONAR.EMITTER_SIG };
      const found = (id: number, dx: number) => ({ ...track, id, x: hull.x + dx, y: hull.y });
      const locks = (frame: ContactAudioFrame, ids: number[]) =>
        ids.map((id) => frame.entries.find((e) => e.id === id)!.lockInS!);
      const near = locks(
        heard({
          units: [hull],
          contacts: [found(801, 150), found(802, 800)],
          selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id }],
        }),
        [801, 802]
      );
      assert.ok(near[0]! > 0.5 && near[1]! > near[0]! + 1, `${near.join(' s and ')} s`);
      const closes = (flash.get(802)! - flash.get(801)!) / 1000;
      assert.ok(
        Math.abs(closes - (near[1]! - near[0]!)) < 1e-6,
        'the brackets kept their own time'
      );

      const there = locks(heard({ contacts: [found(803, 300), found(804, 600)] }), [803, 804]);
      assert.deepEqual(there, [0, LOCK_GAP_S], 'two tones at once are one twice as loud');
    } finally {
      world.teardown();
    }
  });

  it('calls off the lock of a hull that is lost before its echo, and locks it when it is back', async () => {
    // Found at 700 m and gone from the water a second later, a hull was told as a
    // track by a tone with no brackets to it, another second after that.
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const flash = (world.chart as unknown as { lockFlash: Map<number, number> }).lockFlash;
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = { ...cannedSnapshot().units[0]!, sig: ACTIVE_SONAR.EMITTER_SIG };
      const found = (id: number, dx: number) => ({ ...track, id, x: hull.x + dx, y: hull.y });
      const lockIn = (frame: ContactAudioFrame, id: number) =>
        frame.entries.find((e) => e.id === id)!.lockInS;
      const both = [found(821, 700), found(822, 800)];
      heard({
        units: [hull],
        contacts: both,
        selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id }],
      });
      assert.ok(flash.has(821) && flash.has(822), 'the premise: both wait for their echo');
      assert.deepEqual(heard({ units: [hull], contacts: [both[1]!] }).calledOff, [821]);
      assert.ok(!flash.has(821), 'its brackets still close on empty water');
      assert.ok(flash.has(822), 'and the other waits for its own');
      const back = heard({ units: [hull], contacts: both });
      assert.equal(lockIn(back, 821), 0, 'nobody was ever told it is a track');
      assert.equal(lockIn(back, 822), undefined);
      assert.deepEqual(back.calledOff, []);
    } finally {
      world.teardown();
    }
  });

  it('hears no echo off water its ping has just shown to be empty', async () => {
    // A ping resolves everything in its radius on the tick it goes out, so a track
    // still fading on the chart and missing from that snapshot has gone. To ask
    // whether it had is the usual reason to ping it.
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = { ...cannedSnapshot().units[0]!, sig: ACTIVE_SONAR.EMITTER_SIG };
      const at = (id: number, dx: number) => ({ ...track, id, x: hull.x + dx, y: hull.y });
      own({ units: [hull], contacts: [at(811, 300), at(812, 600)] });
      const { returns } = own({
        units: [hull],
        contacts: [at(811, 300)],
        selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id }],
      });
      assert.deepEqual(
        returns.map((echo) => echo.contactId),
        [811]
      );
    } finally {
      world.teardown();
    }
  });

  it('says whose ping a strike was, where the chart has it on the bearing', async () => {
    // The server names nobody, and the chart nearly always can. Told by the bearing
    // alone, a second enemy in the same quarter is the first one again.
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = cannedSnapshot().units[0]!;
      const at = (id: number, dx: number, dy: number, tier = ResolutionTier.Track) => ({
        ...track,
        id,
        tier,
        x: hull.x + dx,
        y: hull.y + dy,
      });
      const bearing = Math.atan2(300, 400);
      const by = (...contacts: Contact[]): number | undefined =>
        own({
          units: [hull],
          contacts,
          selfEvents: [{ kind: SelfEventKind.Exposed, unitId: hull.id, bearing }],
        }).events[0]!.contactId;
      assert.equal(by(at(831, 380, 320), at(832, 400, 300)), 832);
      assert.equal(by(at(831, 380, 320)), undefined, 'one beside the bearing is not who pinged');
      assert.equal(by(at(832, -400, -300)), undefined, 'nor one behind it');
      assert.equal(by(at(832, 1600, 1200)), undefined, 'nor one further off than a ping reaches');
      const smudge = at(832, 400, 300, ResolutionTier.Bearing);
      assert.equal(by(smudge), undefined, 'nor one that is not where it is drawn');
    } finally {
      world.teardown();
    }
  });

  it('says when a hull goes quiet, on the snapshot it does', async () => {
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const [first, second] = cannedSnapshot().units;
      const off = { silentRunning: false, engineOff: true };
      const quieted = (over: Partial<OwnUnit>): boolean =>
        own({ units: [{ ...first!, ...over }, second!] }).quieted === true;
      quieted({ silentRunning: false, sig: 48 });
      assert.equal(quieted({ silentRunning: true, sig: 5 }), true);
      assert.equal(quieted({ silentRunning: true, sig: 5 }), false, 'staying so is not going so');
      // §4: quiet is the posture "and being quiet in it". A hull diving at 72 cut its
      // drive, and the sea opened over a plant and a label at full.
      quieted({ silentRunning: false, sig: 48 });
      assert.equal(quieted({ ...off, sig: 72 }), false, 'the order is not the quiet');
      assert.equal(quieted({ ...off, sig: 4 }), true);
      assert.equal(quieted({ ...off, sig: 34 }), false, 'a stopped hull may fire');
      assert.equal(quieted({ ...off, sig: 4 }), false, 'and each shot is not another order');
      // Cutting the drive ends the silent running, and is quieter than it.
      const dark = own({
        units: [
          { ...first!, ...off },
          { ...second!, silentRunning: true },
        ],
      });
      assert.equal(
        dark.silentRunning,
        true,
        'a fleet that went a step further heard the sea close'
      );
    } finally {
      world.teardown();
    }
  });

  it('labels a fleet silent only while it is, whatever posture it is in', async () => {
    // docs/audio-direction.md §4: the plant, the HUD and the score agree. A stopped
    // flight round a singing Cantus reads SIG 80, and the label said the sea was open.
    const world = await boot();
    try {
      const label = (world.chart as unknown as { bandLabel: { text: string } }).bandLabel;
      const reads = (sig: number, engineOff: boolean): string => {
        const units = cannedSnapshot().units.map((unit) => ({
          ...unit,
          sig,
          engineOff,
          silentRunning: false,
        }));
        world.chart.applySnapshot({ ...cannedSnapshot(2000 + sig), units, peakSig: sig });
        world.frame(1);
        return label.text;
      };
      assert.match(reads(4, true), /^SILENT RUNNING .*open/);
      assert.match(reads(80, true), /^FULL PLANT .*masking/);
      assert.match(reads(4, false), /^HULL CREAK/);
    } finally {
      world.teardown();
    }
  });
});

describe('the ear turns with the camera (#1324)', () => {
  it('pans a contact where it is drawn, so east sounds left with the camera turned round', async () => {
    // docs/audio-direction.md §3 matches spatialisation to the rendered
    // position. Turned round, a contact east of the ear is drawn on the left of
    // the screen, and it used to sound on the right.
    type Camera = {
      __perspectiveCamera: (
        x: number,
        z: number,
        distance: number,
        aim: { yawDeg?: number; pitchDeg?: number }
      ) => void;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Camera }).window;
      const template = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      let tick = 1000;
      const panAt = (yawDeg: number, at = { x: 2600, y: 2000 }): number => {
        probes.__perspectiveCamera(2000, 2000, 1500, { yawDeg, pitchDeg: HOME_PITCH_DEG });
        world.frame(2);
        world.log.calls.length = 0;
        tick += 12;
        world.chart.applySnapshot({
          ...cannedSnapshot(tick),
          contacts: [{ ...template, id: 7777, x: at.x, y: at.y }],
        });
        const sent = world.log.calls.filter((call) => call.name === 'onContactAudio').at(-1);
        assert.ok(sent !== undefined, 'the snapshot reached the mix');
        const entry = (sent.args[0] as ContactAudioFrame).entries.find((e) => e.id === 7777);
        assert.ok(entry !== undefined && entry.bearing !== undefined, 'the contact has a bearing');
        return panFor(ResolutionTier.Track, entry.bearing);
      };
      assert.ok(panAt(0) > 0.7, 'facing the top of the map, east is right');
      assert.ok(panAt(180) < -0.7, 'turned round, east is drawn left and sounds left');
      // A quarter turn is the case that pins which way the yaw runs: a turned
      // and an unturned sign agree at 0 and 180 for a contact due east.
      assert.ok(panAt(90, { x: 2000, y: 2600 }) < -0.7, 'a quarter turn: south is drawn left');
      // How far across the picture, and not merely which side of it. The ear is
      // the camera's focus, so a contact the player had just centred used to be
      // hard in one ear, and crossing the middle by a hull's length swung it to
      // the other (#2229).
      const nearly = panAt(0, { x: 2020, y: 2000 });
      assert.ok(Math.abs(nearly) < 0.1, `drawn in the middle, it sounded at ${nearly}`);
      const edge = panAt(0, { x: 4000, y: 2000 });
      assert.ok(edge > 0.95, `drawn off the side of the screen, it sounded at ${edge}`);
    } finally {
      world.teardown();
    }
  });

  it('pans a ping return where its contact is drawn, turned with the camera', async () => {
    // §5's returns are ranged from the hull that pinged, and panned like every
    // other sound in the mix: on the screen's axis, not world east's.
    type Camera = {
      __perspectiveCamera: (
        x: number,
        z: number,
        distance: number,
        aim: { yawDeg?: number; pitchDeg?: number }
      ) => void;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Camera }).window;
      const template = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const own = cannedSnapshot().units[0]!;
      let tick = 1000;
      let sounded = 0;
      const returnPan = (yawDeg: number, dx: number, dy: number, from = own): number => {
        probes.__perspectiveCamera(from.x, from.y, 1500, { yawDeg, pitchDeg: HOME_PITCH_DEG });
        world.frame(2);
        world.log.calls.length = 0;
        tick += 12;
        world.chart.applySnapshot({
          ...cannedSnapshot(tick),
          contacts: [{ ...template, id: 7777, x: own.x + dx, y: own.y + dy }],
          selfEvents: [{ kind: SelfEventKind.Ping, unitId: own.id }],
        });
        const sent = world.log.calls.filter((call) => call.name === 'onSelfAudio').at(-1);
        assert.ok(sent !== undefined, 'the snapshot reached the mix');
        const { returns } = sent.args[0] as SelfAudioFrame;
        assert.equal(returns.length, 1, 'one contact answered, and one contact was there');
        assert.ok(Math.abs(returns[0]!.rangeM - Math.hypot(dx, dy)) < 1e-6, 'ranged from the hull');
        const heard = world.log.calls.filter((call) => call.name === 'onContactAudio').at(-1);
        const entry = (heard!.args[0] as ContactAudioFrame).entries.find((e) => e.id === 7777);
        sounded = panFor(ResolutionTier.Track, entry!.bearing);
        return returns[0]!.pan;
      };
      assert.ok(returnPan(0, 600, 0) > 0.7, 'facing the top of the map, east returns right');
      assert.ok(returnPan(180, 600, 0) < -0.7, 'turned round, east returns left');
      assert.ok(returnPan(90, 0, 650) < -0.7, 'a quarter turn: south returns left');
      // Wherever the camera is, a contact and its echo are one thing in one
      // place. Panned from the hull, one east of it and left of the middle of the
      // screen answered in the right ear and sounded in the left (#2229).
      const away = { ...own, x: own.x + 1200, y: own.y + 300 };
      const echo = returnPan(0, 600, 0, away);
      assert.ok(echo < 0, 'the contact is drawn on the left');
      assert.ok(Math.abs(echo - sounded) < 1e-6, `the echo at ${echo}, its contact at ${sounded}`);
    } finally {
      world.teardown();
    }
  });

  it('flashes a strike on the edge it is heard from, turned with the camera', async () => {
    // §11: the strike "also renders as a screen-edge flash on the bearing of
    // the pinging emitter". Its pan turns with the camera, so the flash must:
    // turned round, a strike from due east flashes on the left edge.
    type Camera = {
      __perspectiveCamera: (
        x: number,
        z: number,
        distance: number,
        aim: { yawDeg?: number; pitchDeg?: number }
      ) => void;
    };
    const probes = (globalThis as unknown as { window: Camera }).window;
    const flashAt = async (yawDeg: number): Promise<{ x: number; y: number }> => {
      const world = await boot();
      try {
        probes.__perspectiveCamera(2000, 2000, 1500, { yawDeg, pitchDeg: HOME_PITCH_DEG });
        world.frame(2);
        const own = cannedSnapshot().units[0]!;
        world.chart.applySnapshot({
          ...cannedSnapshot(1012),
          selfEvents: [{ kind: SelfEventKind.Exposed, unitId: own.id, bearing: 0 }],
        });
        world.frame(1);
        // The flash is the largest disc the HUD draws, at the edge it points to.
        const hud = (world.chart as unknown as { hudGraphics: Graphics }).hudGraphics;
        let widest = { x: Number.NaN, y: Number.NaN, r: -1 };
        for (const instruction of hud.context.instructions) {
          if (instruction.action !== 'fill') continue;
          const path = (instruction.data as { path?: GraphicsPath }).path;
          for (const step of path?.instructions ?? []) {
            if (step.action !== 'circle') continue;
            const [x, y, r] = step.data as number[];
            if (r! > widest.r) widest = { x: x!, y: y!, r: r! };
          }
        }
        assert.ok(widest.r > 0, 'the premise: a flash was drawn');
        return { x: widest.x, y: widest.y };
      } finally {
        world.teardown();
      }
    };
    const facingTop = (await flashAt(0)).x;
    const turnedRound = (await flashAt(180)).x;
    assert.ok(
      turnedRound < facingTop / 4,
      `turned round, east flashes on the left edge (${turnedRound} against ${facingTop})`
    );
    // A half turn cannot tell which way the yaw runs, and reads one axis. With
    // the camera a quarter turn round, facing west, east is the screen's foot.
    const quarter = await flashAt(90);
    assert.ok(
      quarter.y > 720 * 0.75 && Math.abs(quarter.x - 640) < 160,
      `a quarter turn: east flashes on the bottom edge, not at (${quarter.x}, ${quarter.y})`
    );
  });
});

/**
 * The free camera — docs/free-camera.md.
 *
 * The rig is the one piece of this renderer with no pixels in it: a focus, a
 * yaw, a pitch and a dolly, resolved into a camera position by arithmetic.
 * That makes it the part of the revision a headless test can hold whole, and
 * the part it most needs to — the retired no-rotation rule was protecting real
 * things, and what replaced each one is a property rather than a look.
 */
describe('renderer smoke test: the free camera', () => {
  /** The rig's own state, off the harness probe. */
  const rig = (): {
    yawDeg: number;
    pitchDeg: number;
    distance: number;
    focus: { xM: number; zM: number; depthM: number | null };
    eye: { xM: number; zM: number; depthM: number };
    sway: 'on' | 'held';
  } =>
    (
      globalThis as unknown as {
        window: { __perspectiveProbe: () => Record<string, unknown> };
      }
    ).window.__perspectiveProbe() as never;

  it('opens on the frame the yaw lock used to make permanent, and homes back to it', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const opening = rig();
      assert.equal(opening.yawDeg, 0, 'every match still opens looking north');
      assert.equal(opening.pitchDeg, HOME_PITCH_DEG, 'at the pitch the screenshots settled');
      assert.equal(opening.focus.depthM, null, 'with the focus on the seabed');

      world.conn.orbitBy(300, -120);
      world.conn.raiseFocusBy(600);
      const turned = rig();
      assert.notEqual(turned.yawDeg, 0, 'the camera turned');
      assert.ok(turned.pitchDeg < HOME_PITCH_DEG, 'and tilted toward the horizontal');
      assert.notEqual(turned.focus.depthM, null, 'and the focus left the seabed');

      world.conn.home();
      const homed = rig();
      assert.equal(homed.yawDeg, 0, 'Home is north');
      assert.equal(homed.pitchDeg, HOME_PITCH_DEG, 'Home is 55°');
      assert.equal(homed.focus.depthM, null, 'Home is the seabed');
      // The dolly and the plan position are deliberately not Home's business:
      // a player who presses it is lost in angle, and throwing away the zoom
      // and the place they navigated to would answer a question they did not
      // ask (docs/free-camera.md §4).
      assert.equal(homed.distance, turned.distance, 'and Home keeps the zoom');
      assert.deepEqual(
        { x: homed.focus.xM, z: homed.focus.zM },
        { x: turned.focus.xM, z: turned.focus.zM },
        'and keeps the place'
      );
    } finally {
      world.teardown();
    }
  });

  it('opens the free-water study low behind the fleet, and Home still restores north, 55° and the seabed', async () => {
    // docs/free-water-slice.md §9, Opening view: the orbit, not flight, with
    // its focus ahead of the force's centroid along the heading toward A at
    // the hulls' depth, pitched 15°, at the opening dolly.
    const world = await boot({ controlsStudy: true, studySlice: true, look: 'free-water' });
    try {
      world.frame(3);
      const snapshot = cannedSnapshot();
      const force = [...snapshot.units, ...snapshot.structures];
      const cx = force.reduce((n, e) => n + e.x, 0) / force.length;
      const cy = force.reduce((n, e) => n + e.y, 0) / force.length;
      const yaw = (FREE_WATER_OPENING.YAW_DEG * Math.PI) / 180;
      const opening = rig();
      assert.equal(opening.yawDeg, (FREE_WATER_OPENING.YAW_DEG + 360) % 360, 'toward A');
      assert.equal(opening.pitchDeg, FREE_WATER_OPENING.PITCH_DEG, 'inside the band, low');
      assert.equal(opening.distance, FREE_WATER_OPENING.DOLLY_M, 'at the opening dolly');
      assert.equal(opening.focus.depthM, FREE_WATER_OPENING.FOCUS_DEPTH_M, "at the hulls' depth");
      assert.deepEqual(
        { x: opening.focus.xM, z: opening.focus.zM },
        {
          x: Math.round(cx - Math.sin(yaw) * FREE_WATER_OPENING.AHEAD_M),
          z: Math.round(cy - Math.cos(yaw) * FREE_WATER_OPENING.AHEAD_M),
        },
        'the focus ahead of the centroid along the heading, so the hulls fall in the lower third'
      );
      assert.equal(world.conn.flying, false, 'the orbit, not flight');
      assert.ok(
        world.log.names().includes('onFlight'),
        'the panel is told where the camera stands'
      );

      // In the study Home glides (docs/free-camera.md §4, rule 4): partway
      // through, the camera stands between the opening and home rather than
      // cutting, and at the glide's end it is home.
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      try {
        world.frame();
        world.conn.home();
        now += 100;
        world.frame();
        const mid = rig();
        assert.ok(
          mid.pitchDeg > FREE_WATER_OPENING.PITCH_DEG && mid.pitchDeg < HOME_PITCH_DEG,
          `partway home, not cut there: ${mid.pitchDeg}°`
        );
        for (let t = 0; t < CAMERA_FEEL.GLIDE_S * 1000; t += 100) {
          now += 100;
          world.frame();
        }
      } finally {
        clock.mock.restore();
      }
      const homed = rig();
      assert.equal(homed.yawDeg, 0, 'Home is north');
      assert.equal(homed.pitchDeg, HOME_PITCH_DEG, 'Home is 55°');
      assert.equal(homed.focus.depthM, null, 'Home is the seabed');
      assert.equal(
        homed.distance,
        FREE_WATER_OPENING.DOLLY_M,
        'and keeps the dolly, as it keeps any'
      );
    } finally {
      world.teardown();
    }
  });

  it('opens on the home frame over the force with the study off, as it did', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      world.frame(3);
      const opening = rig();
      assert.equal(opening.yawDeg, 0);
      assert.equal(opening.pitchDeg, HOME_PITCH_DEG);
      assert.equal(opening.focus.depthM, null);
      assert.equal(opening.distance, HOME_DOLLY_M);
    } finally {
      world.teardown();
    }
  });

  it('holds the pitch inside the spec band however hard it is pushed', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.orbitBy(0, -5000);
      assert.equal(rig().pitchDeg, 10, 'the floor of the band, and not past it');
      world.conn.orbitBy(0, 5000);
      assert.equal(rig().pitchDeg, 88, 'the ceiling, two degrees short of the gimbal');

      // Yaw has no ends, so it wraps rather than clamping: a heading is a
      // direction, and there is no such thing as turning too far.
      world.conn.home();
      world.conn.orbitBy(640 * 3, 0);
      assert.ok(rig().yawDeg >= 0 && rig().yawDeg < 360, 'three full turns is a heading');
    } finally {
      world.teardown();
    }
  });

  it('keeps the ground under the hand at every heading', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.focusWorld(2000, 2000);

      // At the home yaw, dragging right walks the focus west: the water
      // follows the hand, which is the rule the locked rig implemented by
      // subtracting from world X.
      const start = rig().focus;
      world.conn.panBy(120, 0);
      const west = rig().focus;
      assert.ok(west.xM < start.xM - 100, `the focus went west: ${start.xM} -> ${west.xM}`);
      assert.ok(Math.abs(west.zM - start.zM) <= 1, 'and nowhere north or south');

      // A quarter turn later the same drag walks it along the other axis,
      // because "right" belongs to the camera rather than to the map. This is
      // the whole of what freeing the yaw cost the pan, and the reason the
      // locked rig's simpler expression could not survive it.
      world.conn.home();
      world.conn.focusWorld(2000, 2000);
      world.conn.orbitBy(160, 0);
      assert.equal(rig().yawDeg, 90, 'a quarter turn, in pixels of orbit drag');
      const before = rig().focus;
      world.conn.panBy(120, 0);
      const after = rig().focus;
      assert.ok(after.zM > before.zM + 100, `the focus went south: ${before.zM} -> ${after.zM}`);
      assert.ok(Math.abs(after.xM - before.xM) <= 1, 'and nowhere east or west');
    } finally {
      world.teardown();
    }
  });

  it('never puts the eye inside the seabed, at any angle', async () => {
    const world = await boot();
    try {
      // At the bottom of the sway's heave (cameraSway.ts, 8.25 s into an 11 s
      // period), so every clamped aim below also tests the sway's own lift:
      // a heave that would dip a clamped eye under its clearance lifts it.
      const clock = mock.method(performance, 'now', () => 8_250);
      world.frame(3);
      clock.mock.restore();
      // Read off the camera itself rather than the probe's whole metres: one
      // cell from an 840 m wall, half a metre of rounding is metres of ground,
      // and the sway (#1003) puts the eye wherever that rounding is unkind.
      const camera = world.gl.lastCamera;
      assert.ok(camera !== null, 'the frame was drawn through a camera');
      let clamped = 0;
      // The invariant over the whole rig, rather than at one flattering
      // configuration: the eye keeps its clearance wherever it is aimed.
      for (const yawPx of [0, 80, 160, 240, 320, 400, 480, 560]) {
        for (const pitchPx of [-5000, -120, 0, 120, 5000]) {
          for (const distance of [250, 900, 3000]) {
            world.conn.home();
            world.conn.focusWorld(2700, 2600, distance);
            world.conn.orbitBy(yawPx, pitchPx);
            const { eye, focus, pitchDeg } = rig();
            const at = camera.position;
            const eyeDepth = -at.y / 0.22;
            const groundDepth = world.conn.seabedDepthAt(at.x, at.z);
            assert.ok(
              eyeDepth <= groundDepth - 24,
              `eye at ${eyeDepth.toFixed(1)} m under ground at ${groundDepth.toFixed(1)} m ` +
                `(yaw ${yawPx}px, pitch ${pitchDeg}°, dolly ${distance} m)`
            );
            const focusDepth = focus.depthM ?? world.conn.seabedDepthAt(focus.xM, focus.zM);
            const unclamped = focusDepth - (Math.sin((pitchDeg * Math.PI) / 180) * distance) / 0.22;
            if (eye.depthM < unclamped - 1) clamped += 1;
          }
        }
      }
      // And the clamp is load-bearing rather than decorative: the focus above
      // sits in the canned trench, one cell from an 840 m wall of rock, so
      // some of those aims put the eye through it.
      assert.ok(clamped > 0, 'at least one aim was saved from the inside of the terrain shell');
    } finally {
      world.teardown();
    }
  });

  it('still answers with a footprint when the camera looks past the horizon', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.orbitBy(0, -5000);

      const quad = world.conn.groundQuad();
      assert.equal(quad.length, 4, 'the scope still gets its four corners');
      // At the bottom of the pitch band the top screen corners are above the
      // horizon and meet the ground plane behind the eye. Answering with the
      // eye's own position — which is what `Math.max(1, t)` did — collapsed
      // the scope's camera box to a dot at exactly the pitch where a player
      // most needs to know which way they are facing.
      const spreadX = Math.max(...quad.map((c) => c.x)) - Math.min(...quad.map((c) => c.x));
      const spreadY = Math.max(...quad.map((c) => c.y)) - Math.min(...quad.map((c) => c.y));
      assert.ok(spreadX > CELL_M, `the box has width: ${spreadX.toFixed(0)} m`);
      assert.ok(spreadY > CELL_M, `and depth: ${spreadY.toFixed(0)} m`);
      for (const corner of quad) {
        assert.ok(
          Number.isFinite(corner.x) && Number.isFinite(corner.y),
          'and no corner ran off to infinity'
        );
      }
    } finally {
      world.teardown();
    }
  });

  /**
   * A click is a point in the water — docs/ui-ux.md §9 (#1132): the first of
   * the ground and the plane at the focus depth, along the cursor's ray, at a
   * depth held to the cell's water. Measured on the canned ground, whose floor
   * falls from a 1,100 m shelf in the north-west to a 3,200 m trench in the
   * south-east.
   */
  it('lands a click on the first thing its ray meets: the ground, or the focus plane', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      const terrain = cannedTerrain();
      const floorAt = (x: number, y: number): number =>
        terrain.floor[
          Math.min(ROWS - 1, Math.floor(y / CELL_M)) * COLS +
            Math.min(COLS - 1, Math.floor(x / CELL_M))
        ]!;

      // Over the trench, with the focus lifted 400 m into the water above it.
      world.conn.focusWorld(3500, 3500);
      world.conn.raiseFocusBy(400);
      const plane = world.conn.focusDepth();
      assert.ok(plane > 2450 && plane < DEPTH.MAX_M, `the premise: a plane at ${plane} m`);

      // Ground deeper than the plane is behind it: the click hangs at the focus
      // depth, in open water, rather than falling to the trench floor.
      const trench = world.conn.projectPoint(3500, 3500, null);
      assert.ok(trench.visible, 'the trench floor is on screen');
      const overTrench = world.conn.resolveWater(trench.x, trench.y);
      assert.ok(
        Math.abs(overTrench.depthM - plane) < 1,
        `a click over the trench ordered ${overTrench.depthM} m, not the plane's ${plane}`
      );
      assert.equal(
        onTheGround(floorAt(overTrench.x, overTrench.y), overTrench.depthM),
        false,
        'and that is open water, so the move holds it'
      );

      // Ground shallower than the plane is in front of it: a click on the
      // 2,450 m ground north of the trench is on that ground, at its floor.
      const rise = world.conn.projectPoint(3125, 2375, null);
      assert.ok(rise.visible, 'the ground north of the trench is on screen');
      const onRise = world.conn.resolveWater(rise.x, rise.y);
      // On it, not behind it: the plane alone would carry the click on past
      // the ground to where the ray crosses the focus depth, and clamp it back
      // to a floor tens of metres further north.
      assert.ok(
        Math.hypot(onRise.x - 3125, onRise.y - 2375) < 20,
        `the click landed ${Math.hypot(onRise.x - 3125, onRise.y - 2375).toFixed(0)} m from the ground it was on`
      );
      assert.equal(onRise.depthM, floorAt(onRise.x, onRise.y), 'the floor of the cell it hit');
      assert.ok(onRise.depthM < plane, 'which the plane is below');
      assert.ok(onTheGround(floorAt(onRise.x, onRise.y), onRise.depthM), 'so the move follows it');

      // Home puts the focus back on the seabed: a click there is on the ground,
      // and over ground deeper than an order may name it orders DEPTH.MAX_M.
      world.conn.home();
      const centre = world.conn.projectPoint(3500, 3500, null);
      const atHome = world.conn.resolveWater(centre.x, centre.y);
      assert.equal(atHome.depthM, DEPTH.MAX_M, 'the trench floor, held to the column');
      assert.ok(onTheGround(floorAt(atHome.x, atHome.y), atHome.depthM));

      // On the seabed there is no plane: a click at home on ground 270 m below
      // the seabed under the focus is on that ground, where a plane at the
      // focus's depth would have caught it short of the cursor and hung it in
      // open water.
      world.conn.focusWorld(2000, 1500);
      const southward = world.conn.projectPoint(2000, 2400, null);
      assert.ok(southward.visible, 'the deeper ground south of the focus is on screen');
      const deeper = world.conn.resolveWater(southward.x, southward.y);
      assert.ok(
        Math.hypot(deeper.x - 2000, deeper.y - 2400) < 20,
        `the click landed ${Math.hypot(deeper.x - 2000, deeper.y - 2400).toFixed(0)} m short`
      );
      assert.ok(
        deeper.depthM > world.conn.focusDepth() + FOLLOW_FLOOR.ENGAGE_WITHIN_M,
        `the premise: ground well below the focus's ${world.conn.focusDepth()} m`
      );
      assert.ok(onTheGround(floorAt(deeper.x, deeper.y), deeper.depthM), 'and the move follows it');

      // A closed roof stops the ray, and the move holds the water just under it:
      // the canned passage's 1,600 m ceiling over a 2,600 m floor, too tall a
      // passage for that water to count as the floor's.
      world.conn.focusWorld(3250, 1500);
      const lid = world.conn.projectPoint(3250, 1500, 1500);
      assert.ok(lid.visible, 'the passage is on screen');
      const onRoof = world.conn.resolveWater(lid.x, lid.y);
      assert.equal(onRoof.depthM, 1600, 'the water just under the roof');
      assert.equal(
        onTheGround(floorAt(onRoof.x, onRoof.y), onRoof.depthM),
        false,
        'which is open water, a thousand metres over the passage floor'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * A roof's sides stand on cell edges, so a click on one lands on the edge
   * itself, and the cell grid's floor puts some of those clicks in the water
   * across it, whose ceiling is the surface. Whichever side the arithmetic
   * falls, the click is on the roof and means the water under it (§9): the
   * depth, and the point too, which the server's follow test reads the floor
   * under. The point is drawn deeper into the roof's cell than a hull's arrival
   * tolerance, because a hull that stops short of it from the open side is the
   * one whose station reads the cell it stopped in (#1227).
   */
  it('reads a click on a roof wall as the water under that roof', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      const inset = 2 * MOVEMENT.ARRIVAL_EPSILON_M;
      // The canned passage covers rows 5–6 and columns 12–13 under a 1,600 m
      // ceiling. Its south wall stands on y 1,750 m over water deeper than
      // that ceiling, so it is a lintel, and it faces the home camera.
      world.conn.focusWorld(3250, 2250);
      for (const x of [3030, 3100, 3170, 3240, 3310, 3380, 3450]) {
        const face = world.conn.projectPoint(x, 1750, 1560);
        assert.ok(face.visible, `the lintel at x ${x} is on screen`);
        const click = world.conn.resolveWater(face.x, face.y);
        const inside = 1750 - click.y;
        assert.ok(
          inside >= 0 && inside <= inset + 1,
          `the premise: the click at x ${x} hit the wall, not y ${click.y.toFixed(1)}`
        );
        assert.equal(
          click.depthM,
          1600,
          `a click on the lintel at x ${x} ordered ${click.depthM} m`
        );
        assert.equal(
          Math.floor(click.y / CELL_M),
          6,
          `and the point at x ${x} lies in the roof's own row, not y ${click.y}`
        );
        assert.ok(
          inside > MOVEMENT.ARRIVAL_EPSILON_M,
          `far enough in that a hull arriving short of it is under the roof: ${inside} m`
        );
      }

      // The east wall, on x 3,500 m over the same deeper water, seen with the
      // camera turned to face west at it.
      const aim = (
        globalThis as unknown as {
          window: {
            __perspectiveCamera: (
              x: number,
              z: number,
              d?: number,
              a?: { yawDeg?: number }
            ) => void;
          };
        }
      ).window.__perspectiveCamera;
      aim(4250, 1500, undefined, { yawDeg: 90 });
      for (const z of [1300, 1400, 1500, 1600, 1700]) {
        const face = world.conn.projectPoint(3500, z, 1560);
        assert.ok(face.visible, `the east lintel at y ${z} is on screen`);
        const click = world.conn.resolveWater(face.x, face.y);
        const inside = 3500 - click.x;
        assert.ok(
          inside >= 0 && inside <= inset + 1,
          `the premise: the click at y ${z} hit the east wall, not x ${click.x.toFixed(1)}`
        );
        assert.equal(click.depthM, 1600, `a click on the east lintel ordered ${click.depthM} m`);
        assert.equal(
          Math.floor(click.x / CELL_M),
          13,
          `and the point at y ${z} lies in the roof's own column, not x ${click.x}`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('lets the focus leave the seabed, and keeps it in water', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.focusWorld(2000, 2000);
      const seabed = world.conn.seabedDepthAt(2000, 2000);

      world.conn.raiseFocusBy(FOCUS_STEP_M * 4);
      assert.ok(
        Math.abs((rig().focus.depthM ?? 0) - (seabed - FOCUS_STEP_M * 4)) <= 1,
        'four notches up is four notches off the seabed'
      );

      // The column has two ends and the focus honours both. Nothing here is a
      // cost — the Lid and the crush depth are a hull's problem, never the
      // camera's (docs/free-camera.md §4) — it is only that water is where
      // looking makes sense.
      world.conn.raiseFocusBy(10_000);
      assert.equal(rig().focus.depthM, 0, 'the focus stops at the surface');
      // Sunk to the seabed it lands there, back to following the ground the
      // way it does from Home (#1132) — `null`, not a number that happens to
      // equal the seabed here and stops equalling it the moment the camera pans.
      world.conn.raiseFocusBy(-20_000);
      assert.equal(rig().focus.depthM, null, 'and lands on the seabed');
    } finally {
      world.teardown();
    }
  });

  /**
   * A raised focus a pan has pushed onto shallower ground stays raised at that
   * depth and keeps its plane (docs/ui-ux.md §9). The pan leaves it exactly on
   * the seabed there. The left + right drag used to send a step of nothing on
   * every sideways move; it now moves the focus only when the pointer moved
   * up or down, and a zero step reading as no landing is the backstop behind
   * that check.
   */
  it('keeps a raised focus that a pan pushed onto shallower ground', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      world.conn.raiseFocusBy(400);
      const raised = rig().focus.depthM;
      assert.ok(raised !== null && raised > 2500, `the premise: a focus raised to ${raised} m`);

      // North-west onto the shelf, whose ground stands above that depth. The
      // probe rounds the focus to the metre, so it is held to the metre, as
      // the test above holds its notches.
      world.conn.focusWorld(500, 500);
      const shelf = world.conn.seabedDepthAt(500, 500);
      assert.ok(shelf < raised, `the premise: the shelf's ${shelf} m is above the focus`);
      const pushed = rig().focus.depthM;
      assert.ok(
        pushed !== null && Math.abs(pushed - shelf) <= 1,
        `the ground raises the focus to its own depth, not ${pushed}`
      );

      world.conn.raiseFocusBy(0);
      const after = rig().focus.depthM;
      assert.ok(
        after !== null && Math.abs(after - shelf) <= 1,
        `a step of nothing leaves it there, not ${after}`
      );
    } finally {
      world.teardown();
    }
  });

  it('sways by translation alone, and holds still under reduced motion (#1003)', async () => {
    const world = await boot();
    // The frame reads the clock once and applies the camera at it, so a held
    // clock makes the sway's phase the test's to name.
    let nowMs = 0;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      world.conn.home();
      world.conn.focusWorld(2000, 2000, 3000);
      world.frame(1);
      const camera = world.gl.lastCamera;
      assert.ok(camera !== null, 'the frame was drawn through a camera');
      const aim = camera.quaternion.clone();
      const sway = { right: 0, up: 0 };
      let furthest = 0;
      for (const at of [2_000, 6_500, 13_250]) {
        nowMs = at;
        world.frame(1);
        // Gate 8: an effect may not turn the camera. The aim is the player's.
        assert.deepEqual(
          camera.quaternion.toArray(),
          aim.toArray(),
          `the sway turned the camera at ${at} ms`
        );
        // A translation in the camera's own plane carries the focus off the
        // centre of the 1280x720 frame by exactly the sway, in shares of the
        // frame's height: the overlay projects through this camera, so a ring
        // drawn there moves with the water rather than over it.
        swayAt(at, sway);
        const focus = world.conn.projectPoint(2000, 2000, null);
        assert.ok(Math.abs(focus.x - (640 - sway.right * 720)) < 1e-4, `across at ${at} ms`);
        assert.ok(Math.abs(focus.y - (360 + sway.up * 720)) < 1e-4, `up and down at ${at} ms`);
        furthest = Math.max(furthest, Math.hypot(focus.x - 640, focus.y - 360));
      }
      assert.ok(furthest > 1, `the camera does sway: ${furthest.toFixed(2)} px at most`);
      assert.ok(furthest < 4, `and only slightly: ${furthest.toFixed(2)} px at most`);

      // Reduced motion holds it at rest at once, not on the next frame, and
      // keeps it there however long the clock runs.
      world.conn.setReducedMotion(true);
      const settled = world.conn.projectPoint(2000, 2000, null);
      assert.ok(Math.hypot(settled.x - 640, settled.y - 360) < 1e-4, 'held before any frame');
      for (const at of [13_250, 21_000]) {
        nowMs = at;
        world.frame(1);
        const focus = world.conn.projectPoint(2000, 2000, null);
        assert.ok(Math.hypot(focus.x - 640, focus.y - 360) < 1e-4, `held at ${at} ms`);
        assert.deepEqual(camera.quaternion.toArray(), aim.toArray(), 'and aimed where it was');
      }
      assert.equal(rig().sway, 'held', 'and the probe says so');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('leaves the chart’s ground and nodes alone while the camera holds still (#1032)', async () => {
    const world = await boot();
    // The sway reads the frame's clock, so a held clock names its phase.
    let nowMs = 1_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    // Two of the three layers keyed on the view revision, counted where they
    // repaint. The third, the force layer, also keys on ordnance in the water,
    // which this snapshot has, so it stays on the frame cadence regardless.
    const chart = world.chart as unknown as { drawBlockedGround(): void; drawNodes(): void };
    const ground = mock.method(chart, 'drawBlockedGround');
    const nodes = mock.method(chart, 'drawNodes');
    const repaints = (): { ground: number; nodes: number } => ({
      ground: ground.mock.callCount(),
      nodes: nodes.mock.callCount(),
    });
    const settle = (): void => {
      ground.mock.resetCalls();
      nodes.mock.resetCalls();
    };
    const frames = (times: readonly number[]): void => {
      for (const at of times) {
        nowMs = at;
        world.frame(1);
      }
    };
    try {
      world.frame(2);

      // The control: a swaying camera moves every frame, and the layers that
      // are projected through it move with it.
      settle();
      frames([2_000, 6_500, 13_250]);
      assert.deepEqual(repaints(), { ground: 3, nodes: 3 }, 'the sway repaints every frame');

      // Reduced motion holds the sway (docs/ui-ux.md §11), and GameCanvas
      // tells both painters. The eye comes to rest once, and then holds.
      world.chart.setReducedMotion(true);
      world.conn.setReducedMotion(true);
      world.frame(1);
      const revision = world.conn.viewRevision;
      settle();
      frames([13_250, 21_000, 34_500, 34_500]);
      assert.equal(world.conn.viewRevision, revision, 'a still camera keeps its revision');
      assert.deepEqual(repaints(), { ground: 0, nodes: 0 }, 'and the chart keeps both layers');

      // A skip, not a freeze: one pan is one revision and one repaint.
      world.conn.panBy(40, 0);
      frames([40_000]);
      assert.equal(world.conn.viewRevision, revision + 1, 'a pan is a change');
      assert.deepEqual(repaints(), { ground: 1, nodes: 1 }, 'and repaints both once');
      frames([41_000, 52_000]);
      assert.deepEqual(repaints(), { ground: 1, nodes: 1 }, 'and only once');

      // The viewport is a change too, even at the same aspect: the projection
      // matrix holds, and only the CSS size `projectPoint` scales by moves.
      for (const host of [world.connHost, world.chartHost]) {
        host.clientWidth = 640;
        host.clientHeight = 360;
      }
      world.app.resize(640, 360);
      fireResizeObservers();
      frames([60_000, 61_000, 72_000]);
      assert.equal(world.conn.viewRevision, revision + 2, 'a resize is a change');
      assert.deepEqual(repaints(), { ground: 2, nodes: 2 }, 'and repaints both once');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });
});

describe('the wheel reads the axis it turned on (#1338)', () => {
  it('moves the focus with Shift + wheel sent sideways, and zooms on no sideways scroll', async () => {
    // docs/ui-ux.md §9: Shift + wheel raises and sinks the focus, the wheel
    // zooms. macOS sends Shift + wheel on `deltaX` with `deltaY` at 0, which
    // read as down whichever way the wheel turned; a sideways swipe zoomed out.
    const world = await boot();
    try {
      world.frame(2);
      const canvas = world.app.canvas;
      const conn = world.conn as unknown as { distance: number };
      const wheel = (init: Record<string, unknown>) =>
        canvas.dispatch('wheel', { clientX: 640, clientY: 360, deltaX: 0, deltaY: 0, ...init });
      const seabed = world.conn.focusDepth();

      wheel({ shiftKey: true, deltaX: -100 });
      assert.equal(world.conn.focusDepth(), seabed - FOCUS_STEP_M, 'a notch up raises the focus');
      wheel({ shiftKey: true, deltaX: 100 });
      assert.equal(world.conn.focusDepth(), seabed, 'and a notch down sinks it back');
      // And the same gesture sent on its own axis, as everywhere but macOS.
      wheel({ shiftKey: true, deltaY: -100 });
      assert.equal(world.conn.focusDepth(), seabed - FOCUS_STEP_M, 'a vertical notch up raises it');
      wheel({ shiftKey: true, deltaY: 100 });
      assert.equal(world.conn.focusDepth(), seabed, 'and a vertical notch down sinks it back');

      const distance = conn.distance;
      wheel({ deltaX: 100 });
      assert.equal(conn.distance, distance, 'a sideways scroll zoomed');
      wheel({ deltaY: -100 });
      assert.ok(conn.distance < distance, 'the premise: the wheel itself still zooms');
    } finally {
      world.teardown();
    }
  });
});

describe('renderer smoke test: the queued GPU reading (gate 6, #1001)', () => {
  it('draws its load outside the frame: no call, triangle or pass of the frame is its', async () => {
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveGpuQueue?: (steps: number) => number;
      __perspectiveGpuSplit?: (on: boolean) => boolean;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveGpuQueue, 'outside a production build the switch is there');
      /** Renders the stand-in made over one frame, the load's included. */
      const rendersInAFrame = (): number => {
        const at = world.gl.passes;
        world.frame(1);
        return world.gl.passes - at;
      };
      world.frame(2);
      const before = probes.__perspectiveProbe();
      assert.equal(before.gpuQueue, null, 'no load until a capture asks for one');
      const unloaded = rendersInAFrame();
      assert.deepEqual(world.gl.frameTargets, [null, null], 'the canvas pass, then the split');
      assert.equal(probes.__perspectiveGpuQueue!(12000), 12000);
      world.frame(1);
      assert.equal(rendersInAFrame(), unloaded + 1, 'the load is one render the renderer made');
      const queued = probes.__perspectiveProbe();
      assert.equal(queued.drawCalls, before.drawCalls, 'and none of the frame it precedes');
      assert.equal(queued.triangles, before.triangles);
      assert.deepEqual(queued.passes, before.passes);
      assert.deepEqual(world.gl.frameTargets, [null, null], 'the frame still opens on the world');
      assert.deepEqual(queued.gpuQueue, { steps: 12000, avgMs: 0, frames: 0, dropped: 0 });
      assert.equal(probes.__perspectiveGpuQueue!(0), 0);
      assert.equal(rendersInAFrame(), unloaded, 'taken away, it draws nothing');
      assert.equal(probes.__perspectiveProbe().gpuQueue, null);
      assert.equal(probes.__perspectiveGpuSplit!(true), false, 'no timer here to split');
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Partial<Probes> }).window;
    assert.equal(probes.__perspectiveGpuQueue, undefined, 'the switch goes with the view');
    assert.equal(probes.__perspectiveGpuSplit, undefined);
  });
});

describe('renderer smoke test: the halo frame reading (#1001, development only)', () => {
  it('hands back the next frame around the halo while it is on, and nothing while it is off', async () => {
    type Frame = {
      width: number;
      height: number;
      state: string;
      before: Uint8Array;
      after: Uint8Array;
      mask: Uint8Array;
    };
    type Probes = {
      __perspectiveHalo?: (on: boolean) => string;
      __perspectiveHaloFrame?: () => Promise<Frame | null>;
      __perspectiveHaloOnly?: (key: string | null) => void;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveHaloFrame && probes.__perspectiveHaloOnly);
      const off = probes.__perspectiveHaloFrame!();
      world.frame(1);
      assert.equal(await off, null, 'the halo is off: no frame');
      probes.__perspectiveHalo!(true);
      const on = probes.__perspectiveHaloFrame!();
      world.frame(1);
      const frame = await on;
      assert.ok(frame);
      assert.equal(frame.state, 'idle', 'the canned match draws sprites, so no splat');
      for (const layer of [frame.before, frame.after, frame.mask]) {
        assert.equal(
          layer.length,
          frame.width * frame.height * 4,
          'RGBA, the whole drawing buffer'
        );
      }
      probes.__perspectiveHaloOnly!('unit:1');
      probes.__perspectiveHaloOnly!(null);
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Probes }).window;
    assert.equal(probes.__perspectiveHaloFrame, undefined, 'the switches go with the view');
    assert.equal(probes.__perspectiveHaloOnly, undefined);
  });

  it('reads the seabed the view draws for the ridge case, and goes with the view', async () => {
    type Probes = { __perspectiveSeabedM?: (x: number, z: number) => number };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveSeabedM);
      for (const [x, z] of [
        [2000, 2000],
        [500, 3500],
      ] as const) {
        // The ground the overlay already asks for, not a second heightfield.
        assert.equal(probes.__perspectiveSeabedM!(x, z), world.conn.seabedDepthAt(x, z));
      }
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Probes }).window;
    assert.equal(probes.__perspectiveSeabedM, undefined);
  });
});

describe('the ping preview rings the hull that pings (#1330)', () => {
  it('rings the hull P pings from and no other, however many are selected', async () => {
    // docs/ui-ux.md §6: "two rings on the terrain at the emitting unit", and P
    // sends one ping. The preview used to ring every selected hull, so five
    // self-reveals promised a cost the ping did not pay, or not where shown.
    const world = await boot();
    try {
      type Chart = {
        selected: Set<number>;
        units: OwnUnit[];
        drawnPosition(unit: OwnUnit): { x: number; y: number };
        drawRings(): void;
        traceCircle(
          g: Graphics,
          cx: number,
          cy: number,
          radiusM: number,
          ...rest: unknown[]
        ): boolean;
      };
      const chart = world.chart as unknown as Chart;
      // Every circle the latest ring pass traced, by centre and radius, and
      // only that pass's: hazards and fauna trace circles of their own in the
      // same frame. The real pass runs; this only reads what it asked for.
      const traced: Array<{ x: number; y: number; radiusM: number }> = [];
      let inRingPass = false;
      const drawRings = chart.drawRings.bind(chart);
      const traceCircle = chart.traceCircle.bind(chart);
      chart.drawRings = () => {
        traced.length = 0;
        inRingPass = true;
        try {
          drawRings();
        } finally {
          inRingPass = false;
        }
      };
      chart.traceCircle = (g, cx, cy, radiusM, ...rest) => {
        if (inRingPass) traced.push({ x: cx, y: cy, radiusM });
        return traceCircle(g, cx, cy, radiusM, ...rest);
      };

      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      assert.ok(chart.selected.size >= 2, 'the premise: several hulls selected');
      dispatchWindow('keydown', { code: 'AltLeft' });
      world.frame(2);
      const ringsOf = (radiusM: number) => traced.filter((circle) => circle.radiusM === radiusM);
      const rings = {
        reveal: ringsOf(ACTIVE_SONAR.REVEAL_RADIUS_M),
        'self-reveal': ringsOf(ACTIVE_SONAR.SELF_REVEAL_RADIUS_M),
      };
      dispatchWindow('keyup', { code: 'AltLeft' });

      // The hull the ping actually goes out from.
      dispatchWindow('keydown', { code: 'KeyP' });
      const pinger = chart.units.find((unit) => unit.id === world.log.first('onPing')?.[0]);
      assert.ok(pinger !== undefined, 'the premise: P pinged a selected hull');
      const at = chart.drawnPosition(pinger);
      for (const [name, drawn] of Object.entries(rings)) {
        assert.equal(drawn.length, 1, `one hull pings, so one ${name} ring is drawn`);
        assert.deepEqual(
          { x: drawn[0]!.x, y: drawn[0]!.y },
          { x: at.x, y: at.y },
          `the ${name} ring is round the hull P pings from`
        );
      }
    } finally {
      dispatchWindow('keyup', { code: 'AltLeft' });
      world.teardown();
    }
  });
});

/**
 * A mission's named places on the chart — docs/ui-ux.md §10.5 (#1611). A
 * newcomer told to hold *at the arch* held under it for ten minutes without
 * knowing it was there. Driven through the real draw pass on the canned match,
 * with the marker laid round its first hull so the ring and its name are on
 * screen.
 */
describe("a mission's named markers on the chart (#1611)", () => {
  type Chart = {
    units: OwnUnit[];
    markNames: Container;
    drawMissionMarks(): void;
    traceCircle(g: Graphics, cx: number, cy: number, radiusM: number, ...rest: unknown[]): boolean;
  };

  /** The canned match with a mission view, and every circle the marker pass traced. */
  async function charted(view: (at: { x: number; y: number }) => MissionView) {
    const world = await boot();
    const chart = world.chart as unknown as Chart;
    const traced: Array<{ x: number; y: number; radiusM: number }> = [];
    let inPass = false;
    const pass = chart.drawMissionMarks.bind(chart);
    const traceCircle = chart.traceCircle.bind(chart);
    chart.drawMissionMarks = () => {
      traced.length = 0;
      inPass = true;
      try {
        pass();
      } finally {
        inPass = false;
      }
    };
    chart.traceCircle = (g, cx, cy, radiusM, ...rest) => {
      if (inPass) traced.push({ x: cx, y: cy, radiusM });
      return traceCircle(g, cx, cy, radiusM, ...rest);
    };
    world.frame(2);
    const hull = chart.units[0]!;
    world.chart.setMissionMarkers(view({ x: hull.x, y: hull.y }));
    world.frame(2);
    const names = (chart.markNames.children as Text[])
      .filter((name) => name.visible)
      .map((name) => name.text);
    return { world, traced, names };
  }

  const ARCH = (at: { x: number; y: number }, name: string | null = 'The arch') => ({
    id: 'arch',
    label: "The arch. The flight's water is under its south face.",
    ...(name === null ? {} : { name }),
    x: at.x,
    y: at.y,
    radiusM: 350,
  });
  const view = (over: Partial<MissionView>): MissionView => ({
    missionId: 'sorrowgate',
    tick: 0,
    objectives: [],
    markers: [],
    locks: [],
    held: [],
    sigBudget: 20,
    debtS: 0,
    ...over,
  });
  const station = (status: ObjectiveStatus) => ({
    id: 'station',
    text: 'The flight holds at the arch.',
    status,
    markerId: 'arch',
  });

  it('rings and names a marker an open row names', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [station(ObjectiveStatus.Pending)], markers: [ARCH(at)] })
    );
    try {
      assert.equal(traced.length, 1, 'one ring, round the marker');
      assert.equal(traced[0]!.radiusM, 350, 'at the marker radius, in true metres');
      assert.deepEqual(names, ['The arch'], 'and its name above it');
    } finally {
      world.teardown();
    }
  });

  it('takes it off the chart once the row is met', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [station(ObjectiveStatus.Met)], markers: [ARCH(at)] })
    );
    try {
      assert.equal(traced.length, 0, 'a met row sends the player nowhere');
      assert.deepEqual(names, []);
    } finally {
      world.teardown();
    }
  });

  it('draws nothing for a marker the mission did not name', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [station(ObjectiveStatus.Pending)], markers: [ARCH(at, null)] })
    );
    try {
      assert.equal(traced.length, 0, 'an unnamed marker stays a camera jump');
      assert.deepEqual(names, []);
    } finally {
      world.teardown();
    }
  });

  // #1594: a tender row names the service lock as the place on its way to
  // the Concourse, and the chart draws both while the row is open.
  const LOCK = (at: { x: number; y: number }) => ({
    id: 'service-lock',
    label: 'The service lock. The only way north since the arch fell.',
    name: 'The service lock',
    x: at.x,
    y: at.y,
    radiusM: 250,
  });
  const tender = (status: ObjectiveStatus) => ({
    id: 'tender-one',
    text: 'Tender One is loaded.',
    status,
    markerId: 'arch',
    viaMarkerId: 'service-lock',
  });

  it('draws the place on a row’s way beside the row’s own', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [tender(ObjectiveStatus.Pending)], markers: [ARCH(at), LOCK(at)] })
    );
    try {
      assert.deepEqual(
        traced.map((ring) => ring.radiusM).sort(),
        [250, 350],
        'a ring for the destination and one for the way'
      );
      assert.deepEqual(names.sort(), ['The arch', 'The service lock']);
    } finally {
      world.teardown();
    }
  });

  // #1594: a loaded tender wears its escort radius, cyan while an escort is
  // inside it and magenta while the hold keeps it for want of one.
  async function eared(held: boolean) {
    // Only the strokes the ears pass makes: the ring layer carries every
    // other instrument too, and their cyan would answer for a missing ring.
    const strokes: number[] = [];
    const { world, traced } = await charted(() => view({}));
    const chart = world.chart as unknown as Chart & {
      ringLayer: Graphics;
      drawTenderEars(g: Graphics): void;
      drawnPosition(unit: OwnUnit): { x: number; y: number };
    };
    const hull = chart.units[0]!;
    const ears = chart.drawTenderEars.bind(chart);
    chart.drawTenderEars = (g) => {
      const stroke = g.stroke.bind(g);
      g.stroke = ((style: { color: number }) => {
        strokes.push(style.color);
        return stroke(style);
      }) as typeof g.stroke;
      try {
        ears(g);
      } finally {
        g.stroke = stroke;
      }
    };
    world.chart.setMissionMarkers(
      view({
        ears: { radiusM: 400, unitIds: [hull.id] },
        held: held ? [{ unitId: hull.id, reason: MovementHoldReason.Unescorted }] : [],
      })
    );
    world.frame(2);
    const rings = traced.filter((ring) => ring.radiusM === 400);
    return { world, rings, strokes, hull: chart.drawnPosition(hull) };
  }

  it('rings a tender with its ears, round where the hull is drawn', async () => {
    const { world, rings, strokes, hull } = await eared(false);
    try {
      assert.equal(rings.length > 0, true, 'a loaded tender wears its escort radius');
      assert.deepEqual({ x: rings[0]!.x, y: rings[0]!.y }, { x: hull.x, y: hull.y });
      assert.ok(strokes.includes(UI.accent), 'in cyan while an escort answers it');
      assert.ok(!strokes.includes(UI.glassStroke), 'and not in the asking magenta');
    } finally {
      world.teardown();
    }
  });

  it('turns the ears magenta while the tender is held for want of an escort', async () => {
    const { world, rings, strokes } = await eared(true);
    try {
      assert.ok(rings.length > 0, 'a held tender still wears its ears');
      assert.ok(strokes.includes(UI.glassStroke), 'in the magenta that asks');
    } finally {
      world.teardown();
    }
  });

  it('takes the way off with the row', async () => {
    const { world, traced, names } = await charted((at) =>
      view({ objectives: [tender(ObjectiveStatus.Met)], markers: [ARCH(at), LOCK(at)] })
    );
    try {
      assert.equal(traced.length, 0, 'a met row has no way left to show');
      assert.deepEqual(names, []);
    } finally {
      world.teardown();
    }
  });
});

/**
 * Where a marker's name stands — docs/ui-ux.md §10.5's placement rule (#1662).
 * Each case is one the rule was written for, driven through the real draw
 * pass on the canned match at 1280 × 720, and checked against the ring as this
 * file projects it rather than as the renderer recorded it.
 */
describe("where a marker's name stands (#1662)", () => {
  // One instant per test. The rule reads the clock three ways — the camera's
  // sway, how long a name holds its place, and when a track's mark has
  // arrived — and the cases here are drawn frame by frame at the runner's pace,
  // so a slow runner moved the answer: a name held, or a mark arrived, that a
  // fast one never saw. Pinned, every case draws one instant; the two arrival
  // cases still age their marks against it.
  let clock: ReturnType<typeof mock.method> | undefined;
  beforeEach(() => {
    const now = performance.now();
    clock = mock.method(performance, 'now', () => now);
  });
  afterEach(() => clock?.mock.restore());
  type Chart = {
    units: OwnUnit[];
    markNames: Container;
    markBoxesTried: number;
    markHolds: Map<string, { mode: number; at: number }>;
    tracked: Map<number, { firstSeenMs: number }>;
    drawnPosition(unit: OwnUnit): { x: number; y: number; depth: number };
    hullDrawScale(): number;
  };
  type Box = { x0: number; y0: number; x1: number; y1: number };
  type Mark = { id: string; name: string; x: number; y: number; radiusM: number };
  type Segment = [number, number, number, number];
  type World = Booted;

  /** The water at UI scale `s`: right of the ribbon's column, between the strip and the hint line. */
  const waterAt = (s = 1): Box => ({
    x0: RIBBON_UNITS * s,
    y0: TOP_BAR_HEIGHT * s,
    x1: 1280,
    y1: 720 - (CONSOLE_HEIGHT + HINT_LINE_HEIGHT) * s,
  });
  const WATER = waterAt();
  /** How far outside its ring a name stands. */
  const GAP = 4;
  /** The head-of-water placement's index (`MARK_HEAD`), as `markHolds` records it. */
  const HEAD = 1;

  const missionOf = (marks: Mark[]): MissionView => ({
    missionId: 'sorrowgate',
    tick: 0,
    objectives: marks.map((mark) => ({
      id: `row-${mark.id}`,
      text: 'Hold there.',
      status: ObjectiveStatus.Pending,
      markerId: mark.id,
    })),
    markers: marks.map((mark) => ({ ...mark, label: `${mark.name}.` })),
    locks: [],
    held: [],
    sigBudget: 20,
    debtS: 0,
  });

  /** The canned match with these markers' rows open, the camera framed, then drawn. */
  async function placed(
    marks: Mark[],
    frame: (world: World) => void,
    before?: (world: World) => void
  ): Promise<World> {
    const world = await boot();
    before?.(world);
    world.frame(2);
    world.chart.setMissionMarkers(missionOf(marks));
    frame(world);
    world.frame(2);
    return world;
  }

  const chartOf = (world: World) => world.chart as unknown as Chart;

  /** Every name on the chart, as the box it is drawn in: anchored at the foot's centre. */
  const nameBoxes = (world: World): Array<Box & { text: string }> =>
    (chartOf(world).markNames.children as Text[])
      .filter((name) => name.visible)
      .map((name) => ({
        text: name.text,
        x0: name.x - name.width / 2,
        y0: name.y - name.height,
        x1: name.x + name.width / 2,
        y1: name.y,
      }));

  /**
   * A ring as the chart draws it: 48 segments on the seabed, cut at the rim,
   * each kept where both ends are in front of the eye.
   */
  function ringOf(world: World, mark: Mark): Segment[] {
    const bounds = world.conn.inkBounds();
    const span: [number, number] = [0, 0];
    const segments: Segment[] = [];
    for (let i = 1; i <= 48; i++) {
      const a = ((i - 1) / 48) * Math.PI * 2;
      const b = (i / 48) * Math.PI * 2;
      let ax = mark.x + Math.cos(a) * mark.radiusM;
      let ay = mark.y + Math.sin(a) * mark.radiusM;
      let bx = mark.x + Math.cos(b) * mark.radiusM;
      let by = mark.y + Math.sin(b) * mark.radiusM;
      if (bounds !== null) {
        if (!clipSegment(bounds, ax, ay, bx, by, span)) continue;
        [ax, ay, bx, by] = [
          ax + (bx - ax) * span[0],
          ay + (by - ay) * span[0],
          ax + (bx - ax) * span[1],
          ay + (by - ay) * span[1],
        ];
      }
      const p = world.conn.projectPoint(ax, ay, null);
      const q = world.conn.projectPoint(bx, by, null);
      if (p.visible && q.visible) segments.push([p.x, p.y, q.x, q.y]);
    }
    return segments;
  }

  /** The highest point of a drawn ring on the screen. */
  const highest = (ring: Segment[]): { x: number; y: number } =>
    ring
      .flatMap(([ax, ay, bx, by]) => [
        { x: ax, y: ay },
        { x: bx, y: by },
      ])
      .reduce((top, p) => (p.y < top.y ? p : top));

  /**
   * Whether a box is centred over a point. Within 3 px: a name over a vertex
   * stands off the segment that ends there, and the terrain tilts it.
   */
  const centredOver = (box: Box, p: { x: number; y: number }): boolean =>
    Math.abs((box.x0 + box.x1) / 2 - p.x) <= 3;
  /** Whether any of a drawn ring is on the canvas. */
  const onCanvas = (ring: Segment[]): boolean =>
    ring.some(([ax, ay, bx, by]) =>
      clipSegment({ x: 0, y: 0, widthM: 1280, heightM: 720 }, ax, ay, bx, by, [0, 0])
    );
  const crosses = (box: Box, ring: Segment[]): boolean => {
    const rect = { x: box.x0, y: box.y0, widthM: box.x1 - box.x0, heightM: box.y1 - box.y0 };
    return ring.some(([ax, ay, bx, by]) => clipSegment(rect, ax, ay, bx, by, [0, 0]));
  };

  /** Whether a screen point lies inside the ring's whole outline; null when some of it is behind the eye. */
  function insideRing(world: World, mark: Mark, px: number, py: number): boolean | null {
    const outline: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const p = world.conn.projectPoint(
        mark.x + Math.cos(a) * mark.radiusM,
        mark.y + Math.sin(a) * mark.radiusM,
        null
      );
      if (!p.visible) return null;
      outline.push({ x: p.x, y: p.y });
    }
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i]!;
      const b = outline[j]!;
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) {
        inside = !inside;
      }
    }
    return inside;
  }

  /** Within the water, give or take the pixel the name's position is rounded by. */
  const inWater = (box: Box, water = WATER): boolean =>
    box.x0 >= water.x0 - 1 &&
    box.y0 >= water.y0 - 1 &&
    box.x1 <= water.x1 + 1 &&
    box.y1 <= water.y1 + 1;
  const meets = (a: Box, b: Box): boolean =>
    a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
  /** The box the rule before #1662 drew a name in: centred, 4 px over a point. */
  const over = (p: { x: number; y: number }, like: Box): Box => {
    const w = like.x1 - like.x0;
    const h = like.y1 - like.y0;
    return { x0: p.x - w / 2, y0: p.y - GAP - h, x1: p.x + w / 2, y1: p.y - GAP };
  };

  /** The rule's three promises for every name drawn: on the water, off its own line, out of its ring. */
  function holdsTheRule(world: World, mark: Mark, box: Box, water = WATER): void {
    const where = `${mark.id} at ${JSON.stringify(world.conn.frame)}`;
    assert.ok(inWater(box, water), `${where}: the name left the water, ${JSON.stringify(box)}`);
    assert.ok(!crosses(box, ringOf(world, mark)), `${where}: the name crosses its own ring`);
    if (chartOf(world).markHolds.get(mark.id)?.mode === HEAD) return;
    const inside = insideRing(world, mark, (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2);
    assert.notEqual(inside, true, `${where}: the name stands inside its ring`);
  }

  const QUIET: Mark = { id: 'arch', name: 'The arch', x: 1000, y: 3000, radiusM: 350 };

  /**
   * A committed model, parsed as the loader would. The runner's manifest is
   * empty, so a test hands one to its handle itself (inkOcclusion.test.ts).
   * These two carry no image for the loader to decode.
   */
  async function parsedModel(slug: string) {
    const bytes = readFileSync(
      new URL(`../../../docs/concept-art/models/${slug}.glb`, import.meta.url)
    );
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return (await new GLTFLoader().parseAsync(buffer, '')).scene;
  }

  it('stands straight over the top of a ring with nothing on it, at the first box tried', async () => {
    const world = await placed([QUIET], (w) => w.chart.focusOn(QUIET.x, QUIET.y));
    try {
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      const top = highest(ringOf(world, QUIET));
      assert.ok(centredOver(box, top), 'centred over the top');
      assert.ok(Math.abs(box.y1 - (top.y - GAP)) <= 1, `${GAP} px over it`);
      assert.equal(chartOf(world).markBoxesTried, 1, 'and nothing was in the way');
      holdsTheRule(world, QUIET, box);
    } finally {
      world.teardown();
    }
  });

  it('steps along the ring off an own hull standing on its top, collar and all', async () => {
    // The Corvette at (800, 900) stands on this ring's top.
    const mark: Mark = { ...QUIET, x: 800, y: 1250 };
    const world = await placed([mark], (w) => w.chart.focusOn(mark.x, mark.y));
    try {
      const chart = chartOf(world);
      const hull = chart.units.find((unit) => unit.id === 11)!;
      const at = chart.drawnPosition(hull);
      const p = world.conn.projectPoint(at.x, at.y, at.depth);
      const collar =
        collarRadius((HULL_LENGTH_M[hull.kind] / 2) * chart.hullDrawScale(), SELECTION_GAP_M.HULL) *
        p.pxPerM;
      const onCollar = (box: Box): boolean =>
        Math.hypot(
          Math.max(box.x0 - p.x, 0, p.x - box.x1),
          Math.max(box.y0 - p.y, 0, p.y - box.y1)
        ) < collar;
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      assert.ok(onCollar(over(highest(ringOf(world, mark)), box)), 'the premise: the top is taken');
      assert.ok(!onCollar(box), 'the name sits on the hull it is drawn round');
      holdsTheRule(world, mark, box);
    } finally {
      world.teardown();
    }
  });

  it("keeps off a structure's model", async () => {
    const template = buildTemplate(await parsedModel('bastion-bathyarch'), {
      structure: StructureKind.Bastion,
      faction: Faction.Bathyarch,
    });
    // The Bastion at (600, 600) stands over this ring's top: the frame
    // `chord-standing-wave.jpg` caught, where it swallowed "The Fifth".
    const mark: Mark = { ...QUIET, x: 600, y: 950 };
    const world = await placed(
      [mark],
      (w) => w.chart.focusOn(mark.x, mark.y),
      (w) => {
        // The runner's model manifest is empty, so the model is handed to its
        // handle as the loader would, as inkOcclusion.test.ts does.
        const handles = (w.conn as unknown as { structureHandles: Map<number, unknown> })
          .structureHandles;
        const handle = handles.get(21) as { model: unknown; modelKey: string };
        handle.model = instantiate(template);
        handle.modelKey = 'test';
        w.conn.applySnapshot(cannedSnapshot());
      }
    );
    try {
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      const old = over(highest(ringOf(world, mark)), box);
      assert.ok(
        world.conn.inkCrossesHulls(old.x0, old.y0, old.x1, old.y1, new Set()),
        'the premise'
      );
      assert.ok(
        !world.conn.inkCrossesHulls(box.x0, box.y0, box.x1, box.y1, new Set()),
        'on the model'
      );
      holdsTheRule(world, mark, box);
    } finally {
      world.teardown();
    }
  });

  it('throws a searchlight from a loud own hull at High, and none at Low or on Silent Running (#1836)', async () => {
    // docs/art-direction.md, "An own hull's searchlight", and limit 5: "A
    // hull on Silent Running does not floodlight the seabed." Counted here as
    // beams and draws; the pixels are docs/screenshots/issue-1836.
    // The template High draws an own hull from: it alone holds where the
    // model's lamps stand, and a beam starts at one (#2177).
    const template = buildTemplate(
      await parsedModel('corvette-pelagia'),
      { unit: UnitKind.Corvette, faction: Faction.Pelagia },
      'standard',
      undefined,
      true
    );
    const world = await boot();
    try {
      const probes = (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => {
              passes: string[];
              graphicsQuality: { searchlights: number; beamMotes: number; castBytes: number };
            };
            __perspectiveQuality: (quality: 'low' | 'high') => string;
          };
        }
      ).window;
      const beams = () => probes.__perspectiveProbe().graphicsQuality.searchlights;
      // The fine snow a beam shows (#1855; "Snow in a beam"): a cell a beam.
      const motes = () => probes.__perspectiveProbe().graphicsQuality.beamMotes;
      // What stands in a beam is drawn first, a pass a beam (#1928;
      // searchlightCast.ts), so the world pass follows as many passes as the
      // frame throws beams.
      const worldDraws = () => world.gl.frameDraws[beams()]!.length;
      // The runner's model manifest is empty, so the canned Corvette's model
      // is handed to its handle as the loader would. It rests at SIG 48; the
      // canned Light Scout has no model and rests at 12.
      const apply = (sig: number, silentRunning: boolean) => {
        const handles = (world.conn as unknown as { unitHandles: Map<number, unknown> })
          .unitHandles;
        const handle = handles.get(11) as { model: unknown; modelKey: string };
        if (handle.model === null) {
          handle.model = instantiate(template);
          handle.modelKey = 'test';
        }
        const snapshot = cannedSnapshot();
        Object.assign(snapshot.units[0]!, { sig, silentRunning });
        world.conn.applySnapshot(snapshot);
        world.frame(3);
      };
      apply(48, false);
      assert.equal(beams(), 0, 'Low throws no beam');
      assert.equal(motes(), 0, 'and shows no snow in one');
      assert.deepEqual(probes.__perspectiveProbe().passes.slice(0, 1), ['canvas']);

      assert.equal(probes.__perspectiveQuality('high'), 'high');
      apply(48, false);
      // Every class throws one beam (#2186; docs/asset-prompts-3d.md,
      // "Searchlights a hull class throws"), though the Commune's Corvette
      // draws a mast lamp too ("The lamp each beam starts at").
      assert.equal(beams(), 1, 'the loud Corvette throws one beam');
      // The beam's lamp first draws what stands in its cone: the cladding of
      // the own models, a pass a beam, into the target of the casters.
      assert.deepEqual(probes.__perspectiveProbe().passes.slice(0, 2), ['high-cast', 'high-world']);
      // This fixture's model is handed to its handle and is in no batch, so
      // a lamp here sees nothing: none of the ground, the props or the marks
      // (searchlightCast.test.ts holds what a batch's cladding draws).
      assert.equal(world.gl.frameDraws[0]!.length, 0, 'a lamp sees no part of the world');
      assert.notEqual(world.gl.frameTargets[0], world.gl.frameTargets[1]);
      assert.ok(probes.__perspectiveProbe().graphicsQuality.castBytes > 0);
      // The cones have no pass of their own: one more instanced draw, into
      // the scatter pass's target and over the sources' volumes.
      assert.ok(probes.__perspectiveProbe().passes.includes('high-scatter'));
      const lit = world.gl.frameDraws.length;
      assert.equal(world.gl.frameDraws[3]!.length, 1, 'every beam is one instanced draw');
      assert.equal(world.gl.frameTargets[3], world.gl.frameTargets[2], 'into the one target');
      // Its snow is one more draw of the world pass, and no pass.
      assert.equal(motes(), HIGH_GRAPHICS.MOTES.COUNT, 'the beam shows a cell of the snow');
      const litWorld = worldDraws();

      apply(5, true);
      assert.equal(beams(), 0, 'and none on Silent Running');
      assert.equal(
        world.gl.frameDraws.length,
        lit - 2,
        'the sources alone again, and no lamp looks'
      );
      assert.equal(probes.__perspectiveProbe().passes[0], 'high-world');
      assert.equal(motes(), 0, 'a silent hull shows no snow');
      assert.equal(worldDraws(), litWorld - 1, "the world pass without the snow's draw");

      assert.equal(probes.__perspectiveQuality('low'), 'low');
      apply(48, false);
      assert.equal(
        probes.__perspectiveProbe().graphicsQuality.castBytes,
        0,
        'Low holds nothing of the casters’ target after High'
      );
      assert.equal(beams(), 0, 'Low again throws none');
      assert.equal(motes(), 0, 'and shows none');
    } finally {
      world.teardown();
    }
  });

  it("draws a hull into its own beam's map, and measures the lamp's housing as the hull is drawn (#2185)", async () => {
    // docs/art-direction.md, "A hull stands in its own beam": the casters' pass
    // "draws the thrower as it draws any model in the cone", and plate within
    // `LAMPS.FITTING_M` of the lamp, "at the scale the hull is drawn", is its housing.
    const template = buildTemplate(
      await parsedModel('corvette-pelagia'),
      { unit: UnitKind.Corvette, faction: Faction.Pelagia },
      'standard',
      undefined,
      true
    );
    const world = await boot();
    try {
      const view = window as unknown as {
        __perspectiveProbe: () => { passes: string[] };
        __perspectiveQuality: (quality: 'low' | 'high') => string;
        __perspectiveSearchlights: () => { lights: { caster: number; fittingM: number }[] };
      };
      const { unitHandles, models } = world.conn as unknown as {
        unitHandles: Map<number, { model: unknown; modelKey: string }>;
        models: RosterBatches;
      };
      assert.equal(view.__perspectiveQuality('high'), 'high');
      // The one model in a batch, so whatever a lamp draws is the thrower.
      const model = instantiate(template);
      Object.assign(unitHandles.get(11)!, { model, modelKey: 'test' });
      models.attach(model);
      const beamAt = (dollyM: number) => {
        const snapshot = cannedSnapshot();
        const { x, y } = Object.assign(snapshot.units[0]!, { sig: 48, silentRunning: false });
        world.conn.focusWorld(x, y, dollyM);
        world.conn.applySnapshot(snapshot);
        world.frame(3);
        const { lights } = view.__perspectiveSearchlights();
        assert.equal(lights.length, 1, 'the premise: the Corvette alone throws');
        assert.equal(lights[0]!.caster, model.caster, 'and the beam knows its hull');
        assert.equal(view.__perspectiveProbe().passes[0], 'high-cast');
        assert.ok(world.gl.frameDraws[0]!.length > 0, "its cladding is in its own beam's map");
        const drawn = model.root.scale.x / model.baseScale;
        assert.ok(
          Math.abs(lights[0]!.fittingM - HIGH_GRAPHICS.LAMPS.FITTING_M * drawn) < 1e-9,
          `the housing is ${HIGH_GRAPHICS.LAMPS.FITTING_M} m of the hull as drawn`
        );
        return drawn;
      };
      assert.notEqual(beamAt(400), beamAt(6000), 'the premise: the dolly redraws the hull larger');
    } finally {
      world.teardown();
    }
  });

  it('lights only a commissioned own fixture, and only at High (#1929)', async () => {
    const raw = await parsedModel('bastion-bathyarch');
    const key = { structure: StructureKind.Bastion, faction: Faction.Bathyarch };
    const world = await boot();
    try {
      const probes = window as unknown as {
        __perspectiveQuality: (quality: 'low' | 'high') => string;
        __perspectiveProbe: () => { graphicsQuality: { searchlights: number } };
        __perspectiveSearchlights: () => {
          lights: { structure?: number; x: number; y: number; z: number }[];
        };
      };
      type Handles = Map<
        number,
        { model: ReturnType<typeof instantiate> | null; modelKey: string }
      >;
      const { structureHandles, trackHandles } = world.conn as unknown as {
        structureHandles: Handles;
        trackHandles: Handles;
      };
      const snapshot = cannedSnapshot();
      const enemy = snapshot.contacts.find((c) => c.structure !== undefined)!;
      const enemyKey = { structure: StructureKind.Bastion, faction: Faction.Pelagia };
      Object.assign(enemy, { tier: ResolutionTier.Track, ...enemyKey });
      const draw = () => {
        enemy.tick = ++snapshot.tick;
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(3);
        return probes.__perspectiveProbe().graphicsQuality.searchlights;
      };
      assert.equal(probes.__perspectiveQuality('high'), 'high');
      assert.equal(draw(), 0, 'loading sprites have no fixture');
      const building = snapshot.structures[0]!;
      const model = instantiate(buildTemplate(raw, key, 'standard', undefined, true));
      // Tracks normally get Low templates. Give this one a real lamp seat to
      // prove that model eligibility alone cannot light a contact.
      const trackModel = instantiate(
        buildTemplate(await parsedModel('bastion-pelagia'), enemyKey, 'standard', undefined, true)
      );
      assert.ok(trackModel.template.structureLamp);
      Object.assign(trackHandles.get(enemy.id)!, {
        model: trackModel,
        modelKey: 'test',
      });
      Object.assign(structureHandles.get(building.id)!, { model, modelKey: 'test' });
      assert.equal(draw(), 1);
      const [beam] = probes.__perspectiveSearchlights().lights;
      assert.equal(beam!.structure, building.id);
      assert.deepEqual(
        [beam!.x, beam!.y, beam!.z],
        model.root.localToWorld(model.template.structureLamp!.clone()).toArray()
      );
      assert.equal(probes.__perspectiveQuality('low'), 'low');
      assert.equal(draw(), 0, 'a standing model at Low has no beam');
      assert.equal(searchlightCount(), 0, 'even cladding awaiting its Low template reads no beam');
      assert.equal(probes.__perspectiveQuality('high'), 'high');
      building.buildProgress = 0.9;
      assert.equal(draw(), 0, 'neither the loud scaffold nor the modelled track throws');
    } finally {
      world.teardown();
    }
  });

  const WIDE: Mark = { id: 'rest', name: 'The Rest', x: 2000, y: 2000, radiusM: 1900 };

  it('names a ring wider than the view beside where it comes in', async () => {
    const world = await placed([WIDE], (w) => w.conn.focusWorld(2000, 1200, 2600));
    try {
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'a ring on the water went unnamed');
      const top = over(highest(ringOf(world, WIDE)), box);
      assert.ok(!inWater(top), 'the premise: there is no room over its top');
      holdsTheRule(world, WIDE, box);
    } finally {
      world.teardown();
    }
  });

  it('keeps out from under the floating panels', async () => {
    const world = await placed([WIDE], (w) => w.conn.focusWorld(2000, 2000, 2600));
    try {
      // The orders panel and the contact log at 1280 wide (App.css).
      const panels = [
        { x: 67, y: 60, width: 340, height: 300 },
        { x: 930, y: 60, width: 340, height: 216 },
      ];
      const under = (box: Box): boolean =>
        panels.some((r) => meets(box, { x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height }));
      const [bare] = nameBoxes(world);
      assert.ok(bare !== undefined && under(bare), 'the premise: the ring comes in under a panel');
      world.chart.setPanelRects(panels);
      world.frame(2);
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name went with the panels');
      assert.ok(!under(box), 'the name is under a panel');
      holdsTheRule(world, WIDE, box);
    } finally {
      world.teardown();
    }
  });

  it('names the ring a view stands inside at the head of the water', async () => {
    const world = await placed([WIDE], (w) => w.conn.focusWorld(2000, 2000, 250));
    try {
      assert.ok(!onCanvas(ringOf(world, WIDE)), 'the premise: none of the ring is in view');
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      assert.ok(Math.abs(box.y0 - (WATER.y0 + GAP)) <= 1, 'at the head of the water');
      assert.ok(
        Math.abs((box.x0 + box.x1) / 2 - (WATER.x0 + WATER.x1) / 2) <= 1,
        'and centred on it'
      );
      holdsTheRule(world, WIDE, box);
    } finally {
      world.teardown();
    }
  });

  it('draws no name for a ring off the water with the view outside it', async () => {
    const far: Mark = { ...QUIET, x: 3500, y: 3500, radiusM: 200 };
    const world = await placed([far], (w) => w.conn.focusWorld(500, 500, 1500));
    try {
      // In front of the eye, so the compass rule drew its name off the canvas.
      const ring = ringOf(world, far);
      assert.ok(ring.length > 0, 'the premise: the ring is in front of the eye');
      assert.ok(!onCanvas(ring), 'the premise: and off the canvas');
      assert.deepEqual(nameBoxes(world), []);
    } finally {
      world.teardown();
    }
  });

  it('names a ring seen from outside on the outside of its near side', async () => {
    const lane: Mark = { id: 'lane', name: 'The shelf lane', x: 2000, y: 1500, radiusM: 1000 };
    const world = await placed([lane], (w) => w.conn.focusWorld(2000, 3200, 2600));
    try {
      assert.ok(highest(ringOf(world, lane)).y < WATER.y0, 'the premise: its top is off the water');
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'a ring on the water went unnamed');
      holdsTheRule(world, lane, box);
    } finally {
      world.teardown();
    }
  });

  it('names a ring the rim cuts over the line where it meets the rim', async () => {
    const rim: Mark = { ...QUIET, x: 2000, y: 250, radiusM: 500 };
    const world = await placed([rim], (w) => w.chart.focusOn(rim.x, rim.y));
    try {
      const ring = ringOf(world, rim);
      const [box] = nameBoxes(world);
      assert.ok(box !== undefined, 'the name is drawn');
      // Its north point is past the rim, so the compass rule stood the name
      // on the west point, astride the line.
      const west = world.conn.projectPoint(rim.x - rim.radiusM, rim.y, null);
      assert.ok(crosses(over(west, box), ring), 'the premise');
      // The ring meets the rim at 210° and 330°; the name stands over one.
      const cuts = [210, 330].map((deg) =>
        world.conn.projectPoint(rim.x + Math.cos((deg * Math.PI) / 180) * rim.radiusM, 0, null)
      );
      // Off the line by the gap along its normal, which on a shoulder leaves
      // the box's foot up to a name's height above the cut.
      const near = cuts.some(
        (p) =>
          box.y1 <= p.y &&
          Math.hypot(Math.max(box.x0 - p.x, 0, p.x - box.x1), p.y - box.y1) <=
            GAP + (box.y1 - box.y0) + 2
      );
      assert.ok(near, `the name is not over the rim cut, ${JSON.stringify(box)}`);
      holdsTheRule(world, rim, box);
    } finally {
      world.teardown();
    }
  });

  it("keeps a later marker's name off an earlier one's, and off both rings", async () => {
    const chord: Mark = { id: 'chord', name: 'The Chord', x: 2000, y: 2000, radiusM: 500 };
    const mouth: Mark = { id: 'mouth', name: 'The mouth', x: 2000, y: 2100, radiusM: 600 };
    const world = await placed([chord, mouth], (w) => w.chart.focusOn(2000, 2000));
    try {
      const boxes = nameBoxes(world);
      assert.deepEqual(
        boxes.map((box) => box.text),
        ['The Chord', 'The mouth']
      );
      const a = boxes[0]!;
      const b = boxes[1]!;
      const grown = {
        x0: a.x0 - GAP + 1,
        y0: a.y0 - GAP + 1,
        x1: a.x1 + GAP - 1,
        y1: a.y1 + GAP - 1,
      };
      assert.ok(!meets(grown, b), 'the names touch');
      for (const box of [a, b]) {
        assert.ok(!crosses(box, ringOf(world, chord)) && !crosses(box, ringOf(world, mouth)));
      }
      holdsTheRule(world, chord, a);
      holdsTheRule(world, mouth, b);
    } finally {
      world.teardown();
    }
  });

  it('holds its point while two stand level, as the camera sways', async () => {
    const at = (deg: number) => ({
      xM: QUIET.x,
      yM: QUIET.y,
      distanceM: 2600,
      yawDeg: deg,
      pitchDeg: 55,
    });
    /** Which of the ring's 48 vertices stands highest on the screen. */
    const topVertex = (world: World): number => {
      let best = 0;
      let bestY = Infinity;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const p = world.conn.projectPoint(
          QUIET.x + Math.cos(a) * QUIET.radiusM,
          QUIET.y + Math.sin(a) * QUIET.radiusM,
          null
        );
        if (p.y < bestY) [best, bestY] = [i, p.y];
      }
      return best;
    };
    const world = await placed([QUIET], (w) => w.conn.setFrame(at(0)));
    try {
      // Turn until the top passes to the next vertex: there the two stand
      // level, and a tenth of a degree either way swaps which is higher.
      let deg = 0;
      const first = topVertex(world);
      while (deg < 15) {
        world.conn.setFrame(at(deg + 0.1));
        world.frame(1);
        if (topVertex(world) !== first) break;
        deg += 0.1;
      }
      assert.ok(deg < 15, 'the premise: the top passes to another vertex');
      const seen: number[] = [];
      const tops: number[] = [];
      for (const turn of [deg, deg + 0.1, deg, deg + 0.1]) {
        world.conn.setFrame(at(turn));
        world.frame(2);
        const [box] = nameBoxes(world);
        assert.ok(box !== undefined);
        seen.push((box.x0 + box.x1) / 2);
        tops.push(highest(ringOf(world, QUIET)).x);
      }
      assert.ok(
        Math.max(...tops) - Math.min(...tops) > 10,
        'the premise: the highest point swaps ends'
      );
      assert.ok(
        Math.max(...seen) - Math.min(...seen) <= 3,
        `the name hopped along its ring: ${seen.map((x) => x.toFixed(1)).join(', ')}`
      );
    } finally {
      world.teardown();
    }
  });

  // A track's model shows the instant it resolves, so the name waits for the
  // mark; once arrived, the model counts as well as the mark, because a
  // structure stands far above its mark — a Sounding Spire is 265 m tall. A
  // track whose model has not loaded is its mark alone, and so is a ghost.
  for (const track of [
    { as: 'a hull', slug: 'corvette-hadron', inside: 0 },
    { as: 'a tall structure', slug: 'sounding-spire-hadron', inside: 120 },
    { as: 'a mark with no model', slug: null, inside: 0 },
  ]) {
    it(`steps aside for ${track.as} only once its mark has arrived`, async () => {
      const template =
        track.slug === null
          ? null
          : buildTemplate(
              await parsedModel(track.slug),
              track.slug === 'corvette-hadron'
                ? { unit: UnitKind.Corvette, faction: Faction.Hadron }
                : { structure: StructureKind.SoundingSpire, faction: Faction.Hadron }
            );
      // The Tier-4 track laid on the seabed under this ring's top, or `inside`
      // metres in from it: there a structure's mark sits clear below the name
      // and only its model reaches up through it.
      const mark: Mark = { ...QUIET, x: 2800, y: 2950 - track.inside };
      const contactsOn = (world: World) => {
        const snapshot = cannedSnapshot();
        const seabed = world.conn.seabedDepthAt(2800, 2600);
        return {
          ...snapshot,
          contacts: snapshot.contacts.map((c) => {
            if (c.id !== 104) return c;
            if (track.slug !== 'sounding-spire-hadron') return { ...c, depth: seabed };
            const { kind: _kind, heading: _heading, ...rest } = c;
            return { ...rest, structure: StructureKind.SoundingSpire, depth: seabed };
          }),
        };
      };
      const world = await placed(
        [mark],
        (w) => w.chart.focusOn(mark.x, mark.y),
        (w) => {
          w.chart.applySnapshot(contactsOn(w));
          // Not yet arrived, whatever the runner's clock does meanwhile.
          chartOf(w).tracked.get(104)!.firstSeenMs = performance.now() + 60_000;
        }
      );
      try {
        // The model handed to the track's handle as the loader would.
        if (template !== null) {
          const conn = world.conn as unknown as {
            trackHandles: Map<number, { model: unknown; modelKey: string }>;
            syncTracks(): void;
          };
          const handle = conn.trackHandles.get(104);
          assert.ok(handle !== undefined, 'the premise: the track is drawn as a model');
          handle.model = instantiate(template);
          handle.modelKey = 'test';
          conn.syncTracks();
          world.chart.applySnapshot(contactsOn(world));
          world.frame(2);
        }
        // The mark's core: its figure and the bar and glyph above it.
        const p = world.conn.projectPoint(2800, 2600, world.conn.seabedDepthAt(2800, 2600));
        const core = { x0: p.x - 8, y0: p.y - 30, x1: p.x + 8, y1: p.y };
        const [before] = nameBoxes(world);
        assert.ok(before !== undefined, 'the name is drawn');
        assert.ok(
          template === null
            ? meets(before, core)
            : world.conn.inkCrosses(before.x0, before.y0, before.x1, before.y1),
          'the premise: the track stands under the name'
        );
        assert.ok(centredOver(before, highest(ringOf(world, mark))), 'it waits for the mark');
        chartOf(world).tracked.get(104)!.firstSeenMs = performance.now() - 60_000;
        world.chart.applySnapshot(contactsOn(world));
        world.frame(2);
        const [after] = nameBoxes(world);
        assert.ok(after !== undefined, 'the name is drawn');
        assert.ok(
          !world.conn.inkCrosses(after.x0, after.y0, after.x1, after.y1),
          "the name sits on the arrived track's model"
        );
        if (track.inside === 0) assert.ok(!meets(after, core), 'the name sits on the arrived mark');
        holdsTheRule(world, mark, after);
      } finally {
        world.teardown();
      }
    });
  }

  it('holds the rule at every yaw, pitch, dolly and UI scale, in bounded work', async () => {
    const marks: Mark[] = [
      { id: 'mid', name: 'The arch', x: 2000, y: 2000, radiusM: 350 },
      { id: 'rim', name: 'The service lock', x: 2000, y: 250, radiusM: 500 },
      WIDE,
    ];
    for (const mark of marks) {
      const world = await placed([mark], () => {});
      try {
        for (const scale of [1, 1.5]) {
          world.chart.setUiScale(scale);
          for (const yawDeg of [0, 90, 180, 270]) {
            for (const pitchDeg of [10, 55, 88]) {
              for (const distanceM of [250, 2600, 9000]) {
                world.conn.setFrame({ xM: mark.x, yM: mark.y, distanceM, yawDeg, pitchDeg });
                world.frame(2);
                // Every view stands at the ring's centre, inside it, so its
                // name is on the ring or at the head of the water: never gone.
                const boxes = nameBoxes(world);
                assert.equal(
                  boxes.length,
                  1,
                  `${mark.id} unnamed at ${JSON.stringify(world.conn.frame)}`
                );
                holdsTheRule(world, mark, boxes[0]!, waterAt(scale));
                // Two sides' points at most, plus the head's slots.
                assert.ok(chartOf(world).markBoxesTried <= 400, 'unbounded work');
              }
            }
          }
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('is tested on the pixels it is drawn on, at any phase of the sway (#1681)', async () => {
    // The frame CI failed on once. The sway moved the line by a fraction of a
    // pixel, and at these instants a corner of the box tested stood under a
    // pixel off the line beside its point, so rounding the foot to the pixel
    // drew the name across it. The suite pins the runner's own instant, and
    // 24 of 4,000 frames swept (2,000 instants at two UI scales) put the sway
    // there: about one run in 170.
    clock?.mock.restore();
    let at = 0;
    clock = mock.method(performance, 'now', () => at);
    const world = await placed([WIDE], () => {});
    try {
      for (const now of [1874, 1967.7, 4872.4, 5809.4, 6746.4, 6840.1]) {
        at = now;
        world.conn.setFrame({ xM: WIDE.x, yM: WIDE.y, distanceM: 9000, yawDeg: 270, pitchDeg: 10 });
        world.frame(2);
        const [box] = nameBoxes(world);
        assert.ok(box !== undefined, `named at ${now} ms`);
        // The premise: placed along the line, where the sway moves it, not
        // at the head of the water, which is fixed to the screen.
        const hold = chartOf(world).markHolds.get(WIDE.id);
        assert.ok(hold !== undefined && hold.mode !== HEAD, `on the far side at ${now} ms`);
        holdsTheRule(world, WIDE, box);
      }
    } finally {
      world.teardown();
    }
  });
});

/**
 * A Harvester hull with its dredge struck — *Shift Change*'s crew barges
 * (docs/mission-shift-change.md §3, #1283). The server seats them without the
 * harvest loop, so they arrive with no throttle, and the shell used to read
 * "no throttle" as "a hull that fights": `0` gathered the crew into the army.
 * Driven through the real renderer, on the canned match with its one
 * harvester's dredge struck, against the same gestures a player makes.
 */
describe('a hull with its dredge struck (#1283)', () => {
  it('says so before the press, takes a field click as a move, and is no part of `0`', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const harvesters = snapshot.units.filter((unit) => unit.kind === UnitKind.Harvester);
      assert.equal(harvesters.length, 1, 'the premise: the canned match fields one harvester');
      const { throttle: _t, cargo: _c, cargoKind: _k, ...barge } = harvesters[0]!;
      const struck = {
        ...snapshot,
        units: snapshot.units.map((unit) => (unit.id === barge.id ? barge : unit)),
      };
      world.chart.applySnapshot(struck);
      world.conn.applySnapshot(struck);
      world.chart.focusOn(barge.x, barge.y);
      world.frame(2);

      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(barge.x, barge.y, barge.depth);
      assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      const bar = textSaying(world.app.stage, 'dredge struck');
      assert.ok(bar !== null, 'nothing on screen says the dredge is struck');
      assert.ok(!bar.includes('RMB node'), `the bar still offers the field: ${bar}`);
      assert.ok(!bar.includes('torpedo'), `the bar offers a gunless hull a torpedo: ${bar}`);
      // Its ping asks the sonar lock as the generic line's does (#1701).
      assert.ok(bar.includes('P ping'), `the premise: the struck line offers ping: ${bar}`);
      world.chart.setMissionLocks([{ ability: 'activeSonar', reason: 'disabled — silence order' }]);
      world.frame(1);
      const locked = textSaying(world.app.stage, 'dredge struck');
      assert.ok(locked !== null && !locked.includes('ping'), `ping survived its lock: ${locked}`);
      assert.ok(locked.includes('SPACE silent'), `the lock took silent with it: ${locked}`);
      world.chart.setMissionLocks([]);
      world.frame(1);

      // A right click on the field is a move for it, never a harvest order.
      const node = cannedNodes()[0]!;
      const onField = world.conn.projectPoint(node.x, node.y, node.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: onField.x,
          clientY: onField.y,
          shiftKey: false,
          ctrlKey: false,
          metaKey: false,
        });
      }
      const sent = world.log.names();
      assert.ok(!sent.includes('onHarvestOrder'), 'a struck dredge was sent to work a field');
      assert.ok(
        sent.includes('onMoveOrder'),
        `the field click went nowhere, saw ${sent.join(', ')}`
      );

      // `0`: every hull that fights, which is every hull here but the barge.
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame(1);
      const army = `${struck.units.length - 1} selected`;
      assert.ok(
        textSaying(world.app.stage, army) !== null,
        `\`0\` took the barge into the army, or left a fighter out: wanted ${army}`
      );
    } finally {
      world.teardown();
    }
  });
});

/**
 * Doctrine marks — docs/ui-ux.md §12.5. The navy's glyph, in its console
 * accent, beside a number its doctrine bends, while the bend is live; the
 * selection and command cards' rules take the same ink as the legend.
 *
 * Read off the draw instructions: a mark is a stroke in the accent on the
 * selection card, and a rule is a 1 px fill in the accent across a block.
 */
/** The selection card's texts on the glass (docs/ui-ux.md §12.5, "The selection card"). */
type GlassCard = {
  cardGroup: Text;
  cardName: Text;
  cardPr: Text;
  cardTorp: Text;
  cardLabels: Text[];
  cardValues: Text[];
  cardDepthTag: Text;
  cardSpeedWord: Text;
  cardStateWords: Text;
  cardStateGloss: Text;
};
const glassOf = (world: Booted) => world.chart as unknown as GlassCard;
/** The value under `label`, one of the card's six cells. */
function cellOf(world: Booted, label: string): Text {
  const card = glassOf(world);
  const i = card.cardLabels.findIndex((text) => text.text === label);
  assert.ok(i >= 0, `the card has no ${label} cell`);
  return card.cardValues[i]!;
}
/** Whether a box spans some of `text`'s line. */
const onLineOf = (box: { minY: number; maxY: number }, text: Text): boolean =>
  box.maxY >= text.y && box.minY <= text.y + text.height;

describe('doctrine marks (docs/ui-ux.md §12.5)', () => {
  type Chart = { selected: Set<number>; infoGraphics: Graphics; hudGraphics: Graphics };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const accentOf = (faction: Faction) => FACTION_PALETTE[faction].consoleAccent;

  /** Every stroke on the selection card in `color`, by the rect or path it bounds. */
  const marksIn = (world: Booted, color: number) =>
    chartOf(world).infoGraphics.context.instructions.filter(
      (instruction) =>
        instruction.action === 'stroke' &&
        (instruction.data.style as { color: number }).color === color
    );

  /** The 1 px block rules filled in `color`. */
  const rulesIn = (world: Booted, color: number) =>
    chartOf(world)
      .hudGraphics.context.instructions.filter(
        (instruction) =>
          instruction.action === 'fill' &&
          (instruction.data.style as { color: number }).color === color
      )
      .flatMap((instruction) =>
        ((instruction.data as { path?: GraphicsPath }).path?.instructions ?? []).filter(
          (step) => step.action === 'rect' && (step.data as number[])[3] === 1
        )
      );

  /** The canned match with the Corvette selected, as `faction`, with `patch` on it. */
  async function selected(faction: Faction, patch: Partial<OwnUnit>): Promise<Booted> {
    const world = await boot();
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({
      ...base,
      units: base.units.map((unit) => (unit.id === 11 ? { ...unit, ...patch } : unit)),
    });
    chartOf(world).selected.add(11);
    world.frame(2);
    return world;
  }

  it("wears the seat's navy from the first snapshot, and plate VI before it", async () => {
    // docs/ui-ux.md §12.5, rule 5. A seat is assigned in the lobby and changes
    // with every card tried there, so an identity alone dresses nothing.
    type Dressed = {
      blockTitles: Text[];
      sigLabel: Text;
      cellWords: Record<'nodules', Text>;
      loudLabel: Text;
      klaxonLegend: Text;
      exposureLabel: Text;
    };
    const world = await boot();
    // The strip's words are the body face's in every dress (§12.5, "What
    // stands on the glass"). Plate VI's body and data faces are one string,
    // so a label moved by its face alone takes the navy's data face here.
    const words = (hud: Dressed): Text[] => [
      hud.cellWords.nodules,
      hud.loudLabel,
      hud.klaxonLegend,
      hud.exposureLabel,
    ];
    try {
      // `boot` seats the Consortium and applies a snapshot: a match under way.
      world.frame(2);
      assert.equal(DRESS.name, 'bronze', 'the Consortium\u2019s glass, in its match');
      const hud = world.chart as unknown as Dressed;
      assert.equal(hud.blockTitles[0]!.style.fontFamily, HUD_DRESS.bronze.fontDisplay);
      for (const word of words(hud)) {
        assert.equal(word.style.fontFamily, HUD_DRESS.bronze.fontBody, `"${word.text}" face`);
      }

      // A rematch is a lobby again: seated, and nothing heard yet.
      world.chart.resetForNewMatch();
      world.chart.setIdentity(0, Faction.Hadron);
      world.frame(2);
      assert.equal(DRESS.name, 'plate', 'seated and unheard: the port\u2019s card');
      assert.equal(hud.blockTitles[0]!.style.fontFamily, HUD_DRESS.plate.fontDisplay);
      for (const word of words(hud)) {
        assert.equal(word.style.fontFamily, HUD_DRESS.plate.fontBody, `"${word.text}" face`);
      }

      world.chart.applySnapshot(cannedSnapshot(301));
      world.frame(2);
      assert.equal(DRESS.name, 'cyanotype', 'the Knights\u2019 glass, once the room has spoken');
      assert.equal(CHROME, HUD_DRESS.cyanotype.ink);
      // Every label built in the port's faces is moved, not only the new ones.
      assert.equal(hud.blockTitles[0]!.style.fontFamily, HUD_DRESS.cyanotype.fontDisplay);
      assert.equal(hud.sigLabel.style.fontFamily, HUD_DRESS.cyanotype.fontData);
      for (const word of words(hud)) {
        assert.equal(word.style.fontFamily, HUD_DRESS.cyanotype.fontBody, `"${word.text}" face`);
      }
    } finally {
      world.teardown();
    }
  });

  it("stands the Klaxon's legend on the Consortium's strip alone, from its first snapshot", async () => {
    // docs/ui-ux.md §12.5, "Two legends": the Consortium's glass carries one
    // engraved legend, whether or not its bend is live, so under the Klaxon's
    // 60 here. Before the first snapshot the strip wears plate VI (rule 5),
    // and a lobby's seat changes with every card tried there. At the frames'
    // width, where the strip has room for it.
    const world = await boot({ width: STRIP_WIDTH_PX });
    const stage = world.app.stage as unknown as Container;
    try {
      for (const faction of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        world.chart.resetForNewMatch();
        world.chart.setIdentity(0, faction);
        world.frame(2);
        assert.equal(textSaying(stage, 'KLAXON'), null, `on plate VI, seated as ${faction}`);
        world.chart.applySnapshot({ ...cannedSnapshot(301), peakSig: 42 });
        world.frame(2);
        assert.equal(
          textSaying(stage, 'KLAXON') !== null,
          faction === Faction.Bathyarch,
          `the legend, heard as ${faction}`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('lights the peak and the alert on the glass, and nothing before the first snapshot', async () => {
    // docs/ui-ux.md §12.5, "What stands on the glass": the peak glows in its
    // band's ink, 14 soft at 35%, the alert's words in threat, 10 soft, and the
    // well takes the recipe's second stroke, 3 wide at 18%. A shadow at no
    // offset, so the strip's widths are the unlit ones.
    type Strip = { sigLabel: Text; exposureLabel: Text };
    const world = await boot();
    const strip = world.chart as unknown as Strip;
    const stage = world.app.stage as unknown as Container;
    const glow = (text: Text) => {
      const shadow = text.style.dropShadow;
      return shadow ? { ...shadow, padding: text.style.padding } : null;
    };
    const halos = (): number => {
      let found = 0;
      const walk = (node: Container): void => {
        for (const child of node.children) {
          if (!child.visible) continue;
          if (child instanceof Graphics) {
            for (const instruction of child.context.instructions) {
              if (instruction.action !== 'stroke') continue;
              const style = (
                instruction.data as { style: { width: number; color: number; alpha: number } }
              ).style;
              if (
                style.width === 3 &&
                style.color === UI.threat &&
                Math.abs(style.alpha - 0.18) < 1e-9
              )
                found++;
            }
          }
          walk(child as Container);
        }
      };
      walk(stage);
      return found;
    };
    try {
      world.chart.resetForNewMatch();
      world.chart.setIdentity(0, Faction.Directorate);
      world.frame(2);
      assert.equal(glow(strip.sigLabel), null, 'no peak, no glow');
      assert.equal(glow(strip.exposureLabel), null, 'no alert, no glow');
      assert.equal(halos(), 0, 'no well, no halo');

      world.chart.applySnapshot({ ...cannedSnapshot(301), peakSig: 42 });
      world.frame(2);
      const peak = glow(strip.sigLabel);
      assert.ok(peak, 'the peak glows');
      assert.deepEqual(
        [peak.color, peak.alpha, peak.blur, peak.distance, peak.padding],
        [sigColor(42), 0.35, 14, 0, 14],
        'the peak: its band, 14 soft at 35%, no offset'
      );
      const alert = glow(strip.exposureLabel);
      assert.ok(strip.exposureLabel.visible && alert, 'the premise: tracked, and lit');
      assert.deepEqual(
        [alert.color, alert.alpha, alert.blur, alert.distance],
        [UI.threat, 1, 10, 0],
        "the alert's words: threat, 10 soft"
      );
      assert.equal(halos(), 1, "the well's one halo");

      // The peak changes band and the glow follows it; the alert goes out.
      world.chart.applySnapshot({
        ...cannedSnapshot(302),
        peakSig: 72,
        exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
      });
      world.frame(2);
      assert.equal(glow(strip.sigLabel)?.color, sigColor(72), 'the peak in its new band');
      assert.equal(glow(strip.exposureLabel), null, 'untracked, the words go out');
      assert.equal(halos(), 0, 'and the well with them');
    } finally {
      world.teardown();
    }
  });

  /**
   * docs/ui-ux.md §5 (#2182): under the glass the scope's block is a disc, and
   * the whole map's square is inscribed in its field, about 29 % smaller than
   * a square that fills it; the plate VI card keeps the square and its title.
   * The disc's band is its navy's and 4 more, as the frames draw it.
   */
  it("inscribes the whole map in the scope's round glass, and keeps the plate's square", async () => {
    type Scope = {
      minimapRect(): { x: number; y: number; size: number };
      scopeDisc(): { cx: number; cy: number; d: number; band: number } | null;
      consoleBlocks(): { y: number; h: number; scope: { x: number; w: number } };
      blockTitles: Text[];
    };
    const world = await selected(Faction.Bathyarch, {});
    try {
      const chart = world.chart as unknown as Scope;
      const titled = (): boolean => chart.blockTitles.some((t) => t.visible && t.text === 'SCOPE');
      const blocks = chart.consoleBlocks();
      const disc = chart.scopeDisc();
      assert.ok(disc !== null, "the Consortium's glass draws the round scope");
      assert.equal(disc.d, Math.min(blocks.scope.w, blocks.h), 'as wide as its block');
      assert.equal(
        disc.band,
        HUD_DRESS.bronze.glass!.band + SCOPE_RIM.band,
        "the navy's full band and the frames' 4 more"
      );
      assert.equal(disc.cx, blocks.scope.x + blocks.scope.w / 2);
      assert.equal(disc.cy, blocks.y + blocks.h / 2);
      const square = chart.minimapRect();
      const field = disc.d / 2 - disc.band;
      const corner = (square.size * Math.SQRT2) / 2;
      assert.ok(
        corner <= field && corner > field - 1,
        `inscribed: corners ${corner.toFixed(2)} from the centre, the field's edge ${field}`
      );
      assert.equal(square.x + square.size / 2, disc.cx, 'centred on the disc');
      assert.equal(square.y + square.size / 2, disc.cy, 'centred on the disc');
      const smaller = 1 - square.size / (2 * field);
      assert.ok(
        Math.abs(smaller - 0.29) < 0.01,
        `about 29 % smaller: ${(smaller * 100).toFixed(1)} %`
      );
      assert.ok(!titled(), 'the round glass carries no title');

      // The plate VI card: no disc, the square under its title.
      world.chart.resetForNewMatch();
      world.chart.setIdentity(0, Faction.Bathyarch);
      world.frame(2);
      assert.equal(DRESS.name, 'plate');
      assert.equal(chart.scopeDisc(), null);
      assert.ok(chart.minimapRect().size > square.size, 'the square block holds a larger map');
      assert.ok(titled(), 'the plate keeps the SCOPE title');
    } finally {
      world.teardown();
    }
  });

  /**
   * docs/ui-ux.md §2 (#2182): the depth readout stands in a capsule 44 units
   * tall, 18 clear of the console, its depth at 20 px in the text ink, and the
   * hint takes a capsule of its own, 8 clear of the console, only while it
   * carries a refusal or an armed key's prompt, centred and clear of the
   * mission log's foot and of the readout's capsule, its words in the asks
   * ink. The rest of the time it stands bare on its row, past the readout's
   * capsule, in the label's ink.
   */
  it('stands the readout in its capsule, and the hint in one only while it refuses or prompts', async () => {
    type Box = { x: number; y: number; w: number; h: number };
    type Capsules = {
      readoutCapsule: Box | null;
      hintCapsule: Box | null;
      ribbonReadout: Text;
      selectionLabel: Text;
      pendingBuild: StructureKind | null;
      pendingAttackMove: boolean;
      refuse(reason: string): void;
      refusal: { reason: string; atMs: number } | null;
      attackMovePrompt(): string | null;
      hudWidth(): number;
      hudHeight(): number;
    };
    const inside = (t: Text, b: Box): boolean =>
      t.x >= b.x && t.x + t.width <= b.x + b.w && t.y >= b.y && t.y + t.height <= b.y + b.h;
    const world = await selected(Faction.Bathyarch, {});
    try {
      const chart = world.chart as unknown as Capsules;
      const consoleTop = chart.hudHeight() - CONSOLE_HEIGHT;
      const mid = chart.hudWidth() / 2;
      const readout = chart.readoutCapsule;
      assert.ok(readout !== null, 'a selection draws the readout in its capsule');
      assert.equal(readout.h, CAPSULE_HEIGHT);
      assert.equal(readout.y + readout.h, consoleTop - 18, '18 clear of the console');
      assert.ok(readout.w >= READOUT_MIN_WIDTH);
      assert.ok(inside(chart.ribbonReadout, readout), 'its words inside it');
      assert.equal(chart.ribbonReadout.style.fontSize, 20);
      assert.equal(chart.ribbonReadout.style.fill, HUD_DRESS.bronze.ink.text);
      assert.match(chart.ribbonReadout.text, /^[\d,]+ m/, 'the depth and its unit, spaced');

      // The hint, bare: no capsule, on its row, past the readout's capsule.
      assert.equal(chart.hintCapsule, null, 'a selection line is no refusal and no prompt');
      assert.equal(chart.selectionLabel.y, consoleTop - HINT_LINE_HEIGHT);
      assert.ok(chart.selectionLabel.x >= readout.x + readout.w);
      assert.equal(chart.selectionLabel.style.fill, HUD_DRESS.bronze.ink.textDim, 'bare: label');

      // A refusal: its capsule, centred over the console and 8 clear of it.
      chart.refuse('Abyssal Submersible: 80 crystal short');
      world.frame(1);
      // Read through a call: the assertion above narrowed the field to null.
      const hintOf = (): Box | null => chart.hintCapsule;
      const readoutOf = (): Box => chart.readoutCapsule!;
      const refused = hintOf();
      assert.ok(refused !== null, 'a refusal stands in the capsule');
      assert.equal(refused.h, CAPSULE_HEIGHT);
      assert.equal(refused.y + refused.h, consoleTop - (CAPSULE_RISE - CAPSULE_HEIGHT), '8 clear');
      assert.equal(chart.selectionLabel.style.fill, HUD_DRESS.bronze.ink.asks, 'a refusal: asks');
      assert.ok(Math.abs(refused.x + refused.w / 2 - mid) < 1e-6, 'centred');
      assert.ok(refused.x >= HINT_CAPSULE_EDGE, 'clear of the left edge');
      assert.ok(
        refused.x + refused.w <= chart.hudWidth() - HINT_CAPSULE_EDGE,
        "clear of the log's foot"
      );
      assert.ok(inside(chart.selectionLabel, refused), 'the refusal inside it');

      // A refusal has no clause to drop. One too long for the capsule's room
      // (1,280 wide: 2 × (640 − 358) − 2 × 22 = 520) stands bare, never on the
      // band or past the capsule (§12.5 rule 3).
      const long =
        'closed water under a standing claim \u2014 the writ moves one plant and builds nothing';
      chart.refuse(long);
      world.frame(1);
      assert.equal(chart.selectionLabel.text, long, 'the whole refusal');
      assert.ok(
        chart.selectionLabel.width > 2 * (mid - HINT_CAPSULE_EDGE - CAPSULE_PAD),
        'the premise'
      );
      assert.equal(hintOf(), null, 'too long for the capsule: bare');
      assert.equal(chart.selectionLabel.y, consoleTop - HINT_LINE_HEIGHT, 'on its row');
      assert.equal(chart.selectionLabel.style.fill, HUD_DRESS.bronze.ink.textDim, 'bare again');

      // A preview at 20 px runs the readout's capsule past the log's width,
      // and the hint's keeps 8 clear of it: a refusal that would fit inside
      // 358 of each edge, centred over the readout's capsule, stands bare.
      const previewing = chart as unknown as { previewPing: boolean; pointerOverWater: boolean };
      const preview = mock.method(
        chart as unknown as { clickPreview(): unknown },
        'clickPreview',
        () => ({
          depthM: 2600,
          seconds: 0,
          dives: false,
          breaksSilence: true,
          level: false,
          crushes: true,
          follows: false,
          stopsShort: false,
        })
      );
      previewing.previewPing = true;
      previewing.pointerOverWater = true;
      const between = 'Abyssal Submersible: 80 crystal and 120 nodules short, and no berth free';
      chart.refuse(between);
      world.frame(1);
      try {
        assert.match(chart.ribbonReadout.text, /BREAKS SILENCE · CRUSH/, 'the premise: a preview');
        const reach = readoutOf().x + readoutOf().w;
        const edge = mid - HINT_CAPSULE_EDGE;
        const wide = chart.selectionLabel.width + 2 * CAPSULE_PAD;
        assert.ok(reach > HINT_CAPSULE_EDGE, `the premise: the readout reaches ${reach}`);
        assert.ok(wide <= 2 * edge, 'the premise: it would fit by the edges alone');
        assert.ok(mid - wide / 2 < reach + 8, 'the premise: centred, it would reach the readout');
        assert.equal(hintOf(), null, "clear of the readout's capsule: bare");
      } finally {
        preview.mock.restore();
        previewing.previewPing = false;
      }

      // An attack-move armed is a prompt too: the key that armed it is lit in asks.
      chart.refusal = null;
      chart.pendingAttackMove = true;
      world.frame(1);
      const armed = hintOf();
      assert.ok(armed !== null, 'an armed attack-move stands in the capsule');
      assert.match(chart.selectionLabel.text, /ATTACK-MOVE armed/);
      assert.ok(inside(chart.selectionLabel, armed));
      // The capsule's room is narrower than the bare row's, so the prompt is
      // trimmed there, and what it keeps is what the next click does: at
      // 1,024 wide the room is 2 × (512 − 358) − 2 × 22 = 264.
      for (const width of [1280, 1024]) {
        world.app.resize(width, 720);
        world.frame(1);
        const capsule = hintOf();
        assert.ok(capsule !== null, `${width}: in the capsule`);
        assert.match(
          chart.selectionLabel.text,
          /^ATTACK-MOVE armed: click the water/,
          `${width}: the instruction kept`
        );
        assert.notEqual(chart.selectionLabel.text, chart.attackMovePrompt(), `${width}: trimmed`);
        assert.ok(inside(chart.selectionLabel, capsule), `${width}: inside it`);
      }
      world.app.resize(1280, 720);
      chart.pendingAttackMove = false;
      world.frame(1);
      assert.equal(hintOf(), null, 'and leaves it once disarmed');

      // The edge the capsule keeps is the mission log's, read off App.css.
      const log = parseCss(APP_CSS)
        .filter((rule) => rule.condition === null && rule.selector === '.mission-log')
        .flatMap((rule) => rule.declarations);
      const said = (name: string) => log.filter(([n]) => n === name).at(-1)?.[1] ?? '';
      assert.match(said('width'), new RegExp(`^min\\(${MISSION_LOG_WIDTH}px,`));
      assert.match(said('right'), new RegExp(`^calc\\(${MISSION_LOG_RIGHT}px \\*`));
    } finally {
      world.teardown();
    }

    // The placement prompt takes it too, and nothing selected draws no readout.
    const placing = await boot();
    try {
      const chart = placing.chart as unknown as Capsules;
      placing.frame(2);
      assert.equal(chart.readoutCapsule, null, 'no selection, no readout');
      assert.equal(chart.hintCapsule, null);
      chart.pendingBuild = StructureKind.Foundry;
      placing.frame(1);
      assert.ok(chart.hintCapsule !== null, 'the placement prompt stands in the capsule');
      assert.ok(chart.selectionLabel.text.startsWith('placing '));
      assert.ok(inside(chart.selectionLabel, chart.hintCapsule));
    } finally {
      placing.teardown();
    }
  });

  /**
   * docs/ui-ux.md §7 (#2182): the server serves a silent hull's ping, shot,
   * dive, mine and charge and ends the silence, so those keys stay live and
   * warn, and only for the hulls the press sends. A grown magazine lays
   * silently; a climb, a decoy and a screen keep the silence.
   */
  it('keeps the keys that end silent running live, each warning, and only those', async () => {
    type Cell = {
      label: string;
      enabled: boolean;
      warn?: string;
      hover?: string;
      refusal?: string;
    };
    const cells = (world: Booted): Map<string, Cell> => {
      (world.chart as unknown as { activeTab: string }).activeTab = 'squad';
      world.frame(1);
      const model = (world.chart as unknown as { buildBarModel(): Cell[] }).buildBarModel();
      return new Map(model.map((cell) => [cell.label.split(' ')[0]!, cell]));
    };
    const rack = { pressureRating: 3, decoys: 3 };
    const quiet = await selected(Faction.Bathyarch, rack);
    const loud = await selected(Faction.Bathyarch, { ...rack, silentRunning: true });
    const grown = await selected(Faction.Bathyarch, { ...rack, silentRunning: true, mines: 4 });
    // Rated for no band below its own, so its charge implodes on the way.
    const shallow = await selected(Faction.Bathyarch, {
      ...rack,
      silentRunning: true,
      pressureRating: 0,
    });
    try {
      const calm = cells(quiet);
      const silent = cells(loud);
      assert.deepEqual(
        [...calm.values()].filter((cell) => cell.warn !== undefined),
        [],
        'a hull not running silent warns on nothing'
      );
      const warned = [...silent.values()].filter((cell) => cell.warn !== undefined);
      assert.deepEqual(warned.map((cell) => cell.label.split(' ')[0]).sort(), [
        'CHARGE',
        'DIVE',
        'ENGAGE',
        'MINE',
        'PING',
      ]);
      for (const cell of warned) {
        const label = cell.label.split(' ')[0]!;
        assert.equal(cell.warn, 'silent running');
        assert.equal(cell.enabled, calm.get(label)!.enabled, `${label}: silence greys nothing`);
        assert.match(cell.hover ?? '', /breaks silent running/, `${label}'s hint says the cost`);
      }
      for (const label of ['ENGAGE', 'CHARGE']) {
        assert.match(silent.get(label)!.hover!, /\+40 SIG/, `${label} names the spike`);
      }
      assert.ok(
        textSaying(loud.app.stage, 'silent running') !== null,
        'a warned key draws its line'
      );
      assert.equal(cells(grown).get('MINE')!.warn, undefined, 'a grown mine keeps the silence');

      // A key greyed by its own rule sends nothing, so it warns of nothing:
      // its line is its own and so is its hint.
      const greyed = (cell: Cell | undefined, label: string): void => {
        assert.ok(cell !== undefined, `${label} is on the card`);
        assert.equal(cell.enabled, false, `${label} is greyed, the premise`);
        assert.equal(cell.warn, undefined, `${label} greyed carries no warning`);
        assert.doesNotMatch(cell.hover ?? '', /breaks silent running/, `${label}'s hint`);
      };
      loud.chart.setMissionLocks([
        { ability: 'activeSonar', reason: 'the array is struck' },
        { ability: 'weapons', reason: 'hold fire' },
        { ability: 'mines', reason: 'no mines here' },
        { ability: 'depthCharges', reason: 'no charges here' },
      ]);
      const locked = cells(loud);
      for (const label of ['PING', 'ENGAGE', 'MINE', 'CHARGE']) greyed(locked.get(label), label);
      // DIVE greys on a hull the mission holds.
      loud.chart.setMissionHolds([{ unitId: 11, reason: MovementHoldReason.Unreleased }]);
      greyed(cells(loud).get('DIVE'), 'DIVE');
      // CHARGE greyed by its band, as the frames show it, warns of nothing either.
      const imploding = cells(shallow).get('CHARGE');
      greyed(imploding, 'CHARGE out of its band');
      assert.match(imploding!.refusal ?? '', /implodes/, 'greyed by the band, the premise');
    } finally {
      quiet.teardown();
      loud.teardown();
      grown.teardown();
      shallow.teardown();
    }
  });

  /**
   * docs/ui-ux.md §9: a key's code stands over its price. A key's label and
   * its second line stand 4 px inside the key they are drawn on, on every card
   * a navy shows: the squad card warned, the build page, each yard's page, and
   * a structure armed, whose CANCEL key named the structure and its price on
   * one line and ran past its edge at 1,920 px. The stub measures every face
   * at 0.55 em, so each line is scaled to its navy's data face as Chromium
   * measured it at 1,920 px, and the fit and this check read the same width.
   */
  it("keeps every key's words inside its cell, in all four navies", async () => {
    type Cell = { label: string; x: number; y: number; w: number; h: number; tab?: boolean };
    type Bar = {
      barButtons: Cell[];
      barTexts: Text[];
      barPriceTexts: Text[];
      barCapTexts: Text[];
      activeTab: string;
      activePage: StructureKind;
      pendingBuild: StructureKind | null;
    };
    const RIM = 4;
    const ADVANCE: Record<string, number> = {
      'Share Tech Mono': 0.54,
      'Space Mono': 0.612,
      'Kode Mono': 0.6,
      'Geist Mono': 0.6,
    };
    const stub = CanvasTextMetrics._measureText.bind(CanvasTextMetrics);
    const faced = mock.method(
      CanvasTextMetrics,
      '_measureText',
      (...args: Parameters<typeof stub>) => {
        const face = Object.keys(ADVANCE).find((name) => args[2].font.includes(name));
        return stub(...args) * (face === undefined ? 1 : ADVANCE[face]! / 0.55);
      }
    );
    // Pixi keeps a width per string and style, so a width from before the
    // mock, or from it, would cross into another test.
    const cache = (CanvasTextMetrics as unknown as { _measurementCache: { clear(): void } })
      ._measurementCache;
    cache.clear();
    try {
      for (const faction of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        const world = await selected(faction, {
          silentRunning: true,
          pressureRating: 3,
          decoys: 3,
        });
        // §12.5's two keys: the narrow one, then the frames' own width.
        for (const width of [1440, 1920]) {
          world.app.resize(width, 900);
          const bar = world.chart as unknown as Bar;
          const overruns: string[] = [];
          const check = (card: string): void => {
            world.frame(1);
            bar.barButtons.forEach((cell, i) => {
              if (cell.tab === true) return;
              const name = bar.barTexts[i]!;
              const cap = bar.barCapTexts[i]!;
              for (const text of [name, bar.barPriceTexts[i]!, cap]) {
                if (!text.visible || text.text === '') continue;
                if (
                  text.x < cell.x + RIM ||
                  text.x + text.width > cell.x + cell.w - RIM + 0.5 ||
                  text.y < cell.y ||
                  text.y + text.height > cell.y + cell.h
                ) {
                  overruns.push(`${card}: "${text.text}" ${text.width.toFixed(0)} of ${cell.w}`);
                }
              }
              if (cap.visible && name.x + name.width > cap.x) {
                overruns.push(`${card}: "${name.text}" runs into its cap "${cap.text}"`);
              }
            });
          };
          bar.activeTab = 'squad';
          check('squad');
          bar.activeTab = 'build';
          check('build');
          for (const page of [
            StructureKind.Bastion,
            StructureKind.Foundry,
            StructureKind.Slipway,
          ]) {
            bar.activeTab = 'units';
            bar.activePage = page;
            check(`page ${page}`);
          }
          for (const kind of Object.values(StructureKind).filter(
            (k): k is StructureKind => typeof k === 'number'
          )) {
            bar.pendingBuild = kind;
            check(`placing ${kind}`);
          }
          bar.pendingBuild = null;
          assert.deepEqual(overruns, [], `navy ${faction} at ${width} px`);
        }
        world.teardown();
      }
    } finally {
      faced.mock.restore();
      cache.clear();
    }
  });

  it('lights ENGAGE in what asks while it waits on a target, and not before', async () => {
    // §12.5: a toggle tells; a key waiting on the next click asks. Read off
    // the command bar's own draw, in the Directorate's glass, where no other
    // part of a key is drawn in the asks ink.
    type Bar = { barGraphics: Graphics; pendingAttackMove: boolean; activeTab: string };
    const world = await selected(Faction.Directorate, {});
    try {
      const bar = world.chart as unknown as Bar;
      const asks = HUD_DRESS.slate.ink.asks;
      // ENGAGE stands on the squad card.
      bar.activeTab = 'squad';
      world.frame(2);
      const asking = () =>
        bar.barGraphics.context.instructions.filter(
          (instruction) => (instruction.data.style as { color?: number }).color === asks
        ).length;
      assert.equal(asking(), 0, 'nothing on the bar asks while no order is armed');
      bar.pendingAttackMove = true;
      world.frame(2);
      assert.ok(asking() > 0, 'an armed ENGAGE is lit in the asks ink');
    } finally {
      world.teardown();
    }
  });

  it('inks the selection and command rules, and only those two', async () => {
    const world = await selected(Faction.Bathyarch, {});
    try {
      assert.equal(rulesIn(world, accentOf(Faction.Bathyarch)).length, 2);
      // The other blocks' rules are in the glass's rim colour, which is no
      // navy's accent (docs/ui-ux.md §12.5).
      assert.ok(
        rulesIn(world, HUD_DRESS.bronze.ink.frame).length > 0,
        "the other blocks keep their dress's own rule"
      );
    } finally {
      world.teardown();
    }
  });

  it("leads the card with a mission's name for the hull, and keeps it off the chips", async () => {
    // docs/ui-ux.md §9, "The card names a mission's hull" (#1886): the name the
    // own-force list carries, before the class, and nothing added without one.
    // On the glass the chips stand at the name row's right (§12.5).
    const plain = await selected(Faction.Hadron, {});
    let className: string;
    try {
      className = glassOf(plain).cardName.text;
      assert.ok(!className.includes('·'), `a skirmish hull reads its class alone: ${className}`);
    } finally {
      plain.teardown();
    }
    // The longest name a mission authors, on purpose.
    const named = await selected(Faction.Hadron, { callsign: 'Tender Three' });
    try {
      const { cardName, cardPr, cardTorp } = glassOf(named);
      // Whole where it fits; past 14 px the class is cut before the name.
      const whole = `TENDER THREE · ${className}`;
      assert.ok(
        cardName.text === whole ||
          (cardName.text.endsWith('…') && whole.startsWith(cardName.text.slice(0, -1))),
        `the name, then the class: ${cardName.text}`
      );
      assert.ok(cardName.text.startsWith('TENDER THREE · '), 'the mission name keeps its place');
      assert.ok(cardPr.visible && cardTorp.visible, 'the premise: PR and TORP chips');
      // A capsule's words stand in from its edge by the frames' 8-unit padding.
      const chipsLeft = Math.min(cardPr.x, cardTorp.x) - 8;
      assert.ok(
        cardName.x + cardName.width < chipsLeft,
        `the name runs into the chips (${cardName.x + cardName.width} >= ${chipsLeft})`
      );
      assert.ok(Number(cardName.style.fontSize) >= 14, 'and is set no smaller than 14 px');
    } finally {
      named.teardown();
    }
  });

  it('lights the Klaxon beside SIG only while the SIG is over 60', async () => {
    const ink = accentOf(Faction.Bathyarch);
    for (const [sig, lit] of [
      [48, false],
      [60, false],
      [61, true],
    ] as const) {
      const world = await selected(Faction.Bathyarch, { sig });
      try {
        assert.equal(marksIn(world, ink).length > 0, lit, `SIG ${sig}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('stands the Klaxon mark between the SIG it marks and the next cell', async () => {
    const world = await selected(Faction.Bathyarch, { sig: 72 });
    try {
      const sig = cellOf(world, 'SIG');
      const next = cellOf(world, 'DEPTH');
      assert.equal(sig.text, '72', 'the premise');
      // The mark's own strokes, not the card's bounds: the hull bar alone
      // spans most of the card and would pass any test of the whole.
      const marks = marksIn(world, accentOf(Faction.Bathyarch));
      assert.ok(marks.length > 0, 'the premise: a mark');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        const sigEnd = sig.x + sig.width;
        assert.ok(box.minX >= sigEnd, `the mark starts past SIG 72 (${box.minX} < ${sigEnd})`);
        assert.ok(box.maxX <= next.x, `the mark ends before DEPTH (${box.maxX} > ${next.x})`);
        assert.ok(onLineOf(box, sig), 'the mark shares the line it marks');
      }
    } finally {
      world.teardown();
    }
  });

  it("prints Silent Running's speed penalty in SPEED, and marks the Commune's alone", async () => {
    // docs/ui-ux.md §7: the live penalty as a number in the card's SPEED cell,
    // then its word, and the Commune's the same number with its mark between
    // the two. SIG 8 keeps the Klaxon out.
    const commune = await selected(Faction.Pelagia, { silentRunning: true, sig: 8 });
    try {
      const speed = cellOf(commune, 'SPEED');
      const word = glassOf(commune).cardSpeedWord;
      assert.equal(speed.text, '−20%', 'the Commune pays −20%');
      assert.ok(word.visible && word.text === 'silent', 'then the word');
      const marks = marksIn(commune, accentOf(Faction.Pelagia));
      assert.ok(marks.length > 0, 'the Commune penalty wears its mark');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        const end = speed.x + speed.width;
        assert.ok(box.minX >= end, `the mark stands past the penalty (${box.minX} < ${end})`);
        assert.ok(box.maxX <= word.x, `and before its word (${box.maxX} > ${word.x})`);
        assert.ok(onLineOf(box, speed), 'on the line it marks');
      }
    } finally {
      commune.teardown();
    }
    const consortium = await selected(Faction.Bathyarch, { silentRunning: true, sig: 8 });
    try {
      const speed = cellOf(consortium, 'SPEED');
      assert.equal(speed.text, '−45%', 'everybody else pays −45%');
      const word = glassOf(consortium).cardSpeedWord;
      assert.ok(word.visible && word.x >= speed.x + speed.width, 'its word after it');
      assert.equal(marksIn(consortium, accentOf(Faction.Bathyarch)).length, 0, 'unbent: no mark');
    } finally {
      consortium.teardown();
    }
    const loud = await selected(Faction.Pelagia, { silentRunning: false, sig: 30 });
    try {
      assert.equal(cellOf(loud, 'SPEED').text, '—', 'no penalty while not silent');
      assert.equal(glassOf(loud).cardSpeedWord.visible, false);
      assert.equal(marksIn(loud, accentOf(Faction.Pelagia)).length, 0);
    } finally {
      loud.teardown();
    }
  });

  it('prints no speed penalty for a hull with its engine off', async () => {
    const world = await selected(Faction.Pelagia, { silentRunning: true, engineOff: true, sig: 4 });
    try {
      const speed = cellOf(world, 'SPEED');
      assert.equal(speed.text, 'drive off', `an engine-off hull is not moving: ${speed.text}`);
      assert.equal(glassOf(world).cardSpeedWord.visible, false);
      assert.equal(marksIn(world, accentOf(Faction.Pelagia)).length, 0);
    } finally {
      world.teardown();
    }
  });

  /**
   * The canned match as `faction`, with `ids` clicked on the conn view the way
   * a player selects them, shift adding — the click is what opens the SQUAD
   * page the ENGAGE cell lives on, and a bare `selected.add` never does.
   */
  async function selecting(faction: Faction, ids: number[]): Promise<Booted> {
    const world = await boot();
    world.chart.setIdentity(0, faction);
    world.frame(2);
    ids.forEach((id, i) => {
      const unit = cannedSnapshot().units.find((u) => u.id === id)!;
      world.chart.focusOn(unit.x, unit.y);
      world.frame(2);
      const at = world.conn.projectPoint(unit.x, unit.y, unit.depth);
      assert.ok(at.visible, `the camera is looking at hull ${id}`);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
          shiftKey: i > 0,
        });
      }
      world.frame(1);
    });
    assert.deepEqual([...chartOf(world).selected].sort(), [...ids].sort(), 'the premise');
    world.frame(2);
    return world;
  }

  type Bar = {
    barButtons: Array<{ label: string; price?: string; x: number; w: number }>;
    barGraphics: Graphics;
    barPriceTexts: Text[];
  };
  const barOf = (world: Booted) => world.chart as unknown as Bar;
  const engage = (world: Booted) => barOf(world).barButtons.find((b) => b.label === 'ENGAGE');

  it('prices ENGAGE in loudness: the loudest shot in the selection (§9)', async () => {
    for (const [ids, price] of [
      [[11], '+25 SIG'],
      [[12], '+15 SIG'],
      [[11, 12], '+25 SIG'],
      [[13], undefined],
    ] as const) {
      const world = await selecting(Faction.Bathyarch, [...ids]);
      try {
        assert.equal(engage(world)?.price, price, `selection ${ids.join(', ')}`);
        const shown = barOf(world)
          .barPriceTexts.filter((t) => t.visible)
          .map((t) => t.text)
          // CHARGE's line is where it sets a charge (#1754) and PING's how far
          // off a ping is heard: distances, not prices; SILENT's is its state;
          // and §7's warning stands in a price's place while a hull the press
          // sends runs silent (#2182). The canned Light Scout, 12, does.
          .filter(
            (text) =>
              !/ m( SHELF| MID| ABYSS)?$/.test(text) &&
              !text.startsWith('ON') &&
              text !== 'standard' &&
              text !== SILENT_WARN
          );
        const silent = ids.some(
          (id) => cannedSnapshot().units.find((u) => u.id === id)!.silentRunning === true
        );
        assert.deepEqual(
          shown,
          price === undefined || silent ? [] : [price],
          'only ENGAGE prints a price, and not over a silent hull it fires'
        );
      } finally {
        world.teardown();
      }
    }
  });

  it("marks the Knights' +10 beside the price, inside its cell, and no one else's", async () => {
    const strokesIn = (world: Booted, color: number) =>
      barOf(world).barGraphics.context.instructions.filter(
        (instruction) =>
          instruction.action === 'stroke' &&
          (instruction.data.style as { color: number }).color === color
      );
    const knights = await selecting(Faction.Hadron, [11]);
    try {
      const cell = engage(knights)!;
      assert.equal(cell.price, '+10 SIG', 'the energy shot');
      const price = barOf(knights).barPriceTexts.find((t) => t.visible && t.text === '+10 SIG')!;
      const priceEnd = price.x + price.width;
      const marks = strokesIn(knights, accentOf(Faction.Hadron));
      assert.ok(marks.length > 0, "the Knights' price wears its mark");
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        assert.ok(box.minX >= priceEnd, `past the price (${box.minX} < ${priceEnd})`);
        assert.ok(box.maxX <= cell.x + cell.w, 'inside the cell');
      }
    } finally {
      knights.teardown();
    }
    const consortium = await selecting(Faction.Bathyarch, [11]);
    try {
      assert.equal(
        strokesIn(consortium, accentOf(Faction.Bathyarch)).length,
        0,
        'kinetic: no mark'
      );
    } finally {
      consortium.teardown();
    }
  });

  it('never lights the Klaxon on a loud hull with no gun', async () => {
    // The canned Harvester runs at SIG 62: over the line, and no gun to pay.
    const world = await boot();
    try {
      world.chart.setIdentity(0, Faction.Bathyarch);
      chartOf(world).selected.add(13);
      world.frame(2);
      const sig = cellOf(world, 'SIG');
      assert.equal(sig.text, '62', 'the premise: the card reads SIG 62');
      assert.equal(marksIn(world, accentOf(Faction.Bathyarch)).length, 0);
    } finally {
      world.teardown();
    }
  });

  it('lights the Klaxon on a loud turret, and never on a structure with no gun', async () => {
    const structureAt = async (kind: StructureKind): Promise<Booted> => {
      const world = await boot();
      world.chart.setIdentity(0, Faction.Bathyarch);
      const base = cannedSnapshot(301);
      world.chart.applySnapshot({
        ...base,
        structures: base.structures.map((s) => (s.id === 22 ? { ...s, kind, sig: 70 } : s)),
      });
      chartOf(world).selected.add(22);
      world.frame(2);
      return world;
    };
    const ink = accentOf(Faction.Bathyarch);
    for (const [kind, lit] of [
      [StructureKind.SentinelTurret, true],
      [StructureKind.Refinery, false],
    ] as const) {
      const world = await structureAt(kind);
      try {
        const sig = cellOf(world, 'SIG');
        assert.equal(sig.text, '70', 'the premise: the card reads SIG 70');
        assert.equal(marksIn(world, ink).length > 0, lit, `${kind} at SIG 70`);
      } finally {
        world.teardown();
      }
    }
  });

  it("marks the hull's depth on the SOUR line, never the Lid's depth in its words", async () => {
    // `SOUR — bleeding · dive below 150 m` names the Lid's depth, which is not
    // where the hull is: the mark stands beside DEPTH's `50 m` alone (§12.5).
    const world = await selected(Faction.Directorate, {
      depth: 50,
      sourS: LID.GRACE_S + 5,
      pressureRating: 3,
    });
    try {
      const { cardStateWords, cardStateGloss } = glassOf(world);
      assert.equal(cardStateWords.text, 'SOUR', 'the premise: the SOUR line');
      assert.ok(cardStateGloss.text.includes('150 m'), `the premise: ${cardStateGloss.text}`);
      const depth = cellOf(world, 'DEPTH');
      assert.equal(depth.text, '50 m');
      const marks = marksIn(world, accentOf(Faction.Directorate));
      assert.ok(marks.length > 0, 'the premise: a mark');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        assert.ok(box.minX >= depth.x + depth.width, 'past the depth it marks');
        assert.ok(onLineOf(box, depth), 'on its line');
        assert.ok(!onLineOf(box, cardStateWords), 'and nowhere on the state line');
      }
    } finally {
      world.teardown();
    }
  });

  it('marks a Directorate depth above 400 m, and not below it', async () => {
    const ink = accentOf(Faction.Directorate);
    for (const [depth, lit] of [
      [300, true],
      [1200, false],
    ] as const) {
      const world = await selected(Faction.Directorate, { depth, pressureRating: 3 });
      try {
        assert.equal(marksIn(world, ink).length > 0, lit, `${depth} m`);
      } finally {
        world.teardown();
      }
    }
  });

  it('marks the depth the hull is at, never the one it is ordered to', async () => {
    // Diving out of the shallows, DEPTH prints where the hull is and ORDERED
    // where it is going (§12.5), and the mark stands beside the first. Rising
    // into them, nothing is marked until the hull is there. A target of
    // 1,300 m carries `300 m` inside its own text, the case a search for the
    // token alone would mark.
    const diving = await selected(Faction.Directorate, {
      depth: 300,
      depthOrder: 1300,
      pressureRating: 3,
    });
    try {
      const depth = cellOf(diving, 'DEPTH');
      const ordered = cellOf(diving, 'ORDERED');
      assert.equal(depth.text, '300 m', 'the premise');
      assert.equal(ordered.text, '1,300 m', 'the premise');
      const marks = marksIn(diving, accentOf(Faction.Directorate));
      assert.ok(marks.length > 0, 'the depth the hull is at is marked');
      for (const mark of marks) {
        const box = (mark.data as { path: GraphicsPath }).path.bounds;
        assert.ok(onLineOf(box, depth) && box.minX >= depth.x + depth.width, 'beside DEPTH');
        assert.ok(!onLineOf(box, ordered), 'and not on the order');
      }
    } finally {
      diving.teardown();
    }
    const rising = await selected(Faction.Directorate, {
      depth: 1300,
      depthOrder: 300,
      pressureRating: 3,
    });
    try {
      assert.equal(cellOf(rising, 'ORDERED').text, '300 m', 'the premise');
      assert.equal(marksIn(rising, accentOf(Faction.Directorate)).length, 0);
    } finally {
      rising.teardown();
    }
  });

  it("marks only the player's own navy's doctrine", async () => {
    // A Consortium hull in the shallows is not poisoned by them, so it wears
    // no Directorate mark, nor a Consortium one at a quiet SIG.
    const world = await selected(Faction.Bathyarch, { depth: 300, sig: 20 });
    try {
      assert.equal(marksIn(world, accentOf(Faction.Directorate)).length, 0);
      assert.equal(marksIn(world, accentOf(Faction.Bathyarch)).length, 0);
    } finally {
      world.teardown();
    }
  });
});

describe('the selection card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Chart = {
    selected: Set<number>;
    controlGroups: Map<number, number[]>;
    pendingOrders: Map<number, Array<{ kind: string; x: number; y: number; queued: boolean }>>;
    consoleBlocks(): { selection?: { x: number; w: number } };
    kit: { titleAt: { x: number } };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  /** The card's right margin: what stands in it stands on the field, not the rim. */
  const marginOf = (world: Booted): number => {
    const slot = chartOf(world).consoleBlocks().selection!;
    return slot.x + slot.w - chartOf(world).kit.titleAt.x;
  };

  /** The canned match as `faction`, the Knights unless named, `ids` selected, `patch` on each. */
  async function card(
    ids: number[],
    patch: (unit: OwnUnit) => OwnUnit = (unit) => unit,
    extra: OwnUnit[] = [],
    faction = Faction.Hadron
  ): Promise<Booted> {
    const world = await boot();
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({ ...base, units: [...base.units, ...extra].map(patch) });
    for (const id of ids) chartOf(world).selected.add(id);
    world.frame(2);
    return world;
  }
  const corvette = (): OwnUnit => cannedSnapshot().units.find((unit) => unit.id === 11)!;

  it('counts one class as a number of it, sums HULL and reads the loudest SIG', async () => {
    // The frames' `2 × CORVETTE` over `742 / 840`: two Corvettes summed.
    const second: OwnUnit = { ...corvette(), id: 61, hp: 300, sig: 55, depth: 600 };
    const world = await card([11, 61], (unit) => unit, [second]);
    try {
      const first = corvette();
      const className = UNIT_STATS[UnitKind.Corvette].name.toUpperCase();
      assert.equal(glassOf(world).cardName.text, `2 × ${className}`);
      const sum = (n: number) => n.toLocaleString('en-US');
      assert.equal(
        cellOf(world, 'HULL').text,
        `${sum(first.hp + second.hp)} / ${sum(first.maxHp + second.maxHp)}`
      );
      assert.equal(cellOf(world, 'SIG').text, '55', 'the loudest of the two');
      assert.equal(cellOf(world, 'DEPTH').text, '1,200 m', "the rest is the first's");
    } finally {
      world.teardown();
    }
    const mixed = await card([11, 12]);
    try {
      assert.ok(!glassOf(mixed).cardName.text.includes('×'), 'two classes are not a count');
    } finally {
      mixed.teardown();
    }
  });

  it('fits a sum of four or five digits in HULL, clear of SIG', async () => {
    // Decision 1's sums make a big number the common case: three Corvettes
    // are four digits a side, a fleet five, which reads in thousands.
    const fleet = (n: number, maxHp: number): OwnUnit[] =>
      Array.from({ length: n }, (_, i) => ({ ...corvette(), id: 70 + i, hp: maxHp, maxHp }));
    for (const [extra, words] of [
      [
        fleet(2, 420),
        (hp: number, max: number) =>
          `${hp.toLocaleString('en-US')} / ${max.toLocaleString('en-US')}`,
      ],
      [
        fleet(30, 420),
        (hp: number, max: number) => `${(hp / 1000).toFixed(1)}k / ${(max / 1000).toFixed(1)}k`,
      ],
    ] as const) {
      const ids = [11, ...extra.map((unit) => unit.id)];
      const world = await card(ids, (unit) => unit, [...extra]);
      try {
        const first = corvette();
        const hp = first.hp + extra.reduce((sum, unit) => sum + unit.hp, 0);
        const max = first.maxHp + extra.reduce((sum, unit) => sum + unit.maxHp, 0);
        const value = cellOf(world, 'HULL');
        assert.equal(value.text, words(hp, max));
        assert.ok(Number(value.style.fontSize) >= 12, 'set no smaller than 12 px');
        const sig = cellOf(world, 'SIG');
        assert.ok(
          value.x + value.width <= sig.x - 8,
          `${value.text} runs into SIG (${value.x + value.width} > ${sig.x - 8})`
        );
      } finally {
        world.teardown();
      }
    }
  });

  it('cuts the class before a mission name, and never the count, the same in every navy', async () => {
    // §9's own example beside two chips: `THE FIRST · CORVETTE +2` is wider
    // than the room at 14 px, and HULL's sum reads as one hull's without the
    // count. The words are fitted to the narrowest navy's room, so the four
    // read one name where their rooms differ by their rims. The second case
    // is the one that tells: beside the rating alone, the four rooms straddle
    // a letter at 14 px, so fitting each navy to its own room would cut the
    // Directorate's and the Knights' a letter later than the others'.
    const escorts = [62, 63].map((id) => ({ ...corvette(), id }));
    for (const [callsign, torpedoes] of [
      ['The First', corvette().torpedoes],
      ['The Patient Listener', undefined],
    ] as const) {
      const first = (unit: OwnUnit): OwnUnit =>
        unit.id === 11 ? { ...unit, callsign, torpedoes } : unit;
      const names = new Set<string>();
      for (const faction of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        const world = await card([11, 62, 63], first, escorts, faction);
        try {
          const { cardName, cardPr, cardTorp } = glassOf(world);
          assert.equal(cardTorp.visible, torpedoes !== undefined, 'TORP as the case has it');
          assert.ok(
            cardName.text.startsWith(`${callsign.toUpperCase()} · `),
            `the name keeps its place: ${cardName.text}`
          );
          assert.ok(cardName.text.includes('…'), `cut short: ${cardName.text}`);
          assert.ok(cardName.text.endsWith(' +2'), `and the count: ${cardName.text}`);
          assert.ok(Number(cardName.style.fontSize) >= 14, 'set no smaller than 14 px');
          const chipsLeft = Math.min(cardPr.x, cardTorp.visible ? cardTorp.x : Infinity) - 8;
          assert.ok(cardName.x + cardName.width <= chipsLeft, 'clear of the chips');
          names.add(cardName.text);
        } finally {
          world.teardown();
        }
      }
      assert.equal(names.size, 1, `one name in every navy: ${[...names].join(' | ')}`);
    }
  });

  it("cuts a mission's name too long even so, keeping its count", async () => {
    const escort = { ...corvette(), id: 62 };
    const world = await card(
      [11, 62],
      (unit) => (unit.id === 11 ? { ...unit, callsign: 'The Long Patient Listener' } : unit),
      [escort]
    );
    try {
      const { cardName, cardPr, cardTorp } = glassOf(world);
      assert.equal(Number(cardName.style.fontSize), 14, 'set at the floor');
      assert.match(
        cardName.text,
        /^THE LONG.*… \+1$/,
        `the class gone, the name cut: ${cardName.text}`
      );
      const chipsLeft = Math.min(cardPr.x, cardTorp.x) - 8;
      assert.ok(cardName.x + cardName.width <= chipsLeft, 'and clear of the chips');
    } finally {
      world.teardown();
    }
  });

  it('says GROUP n while the selection is the whole of a control group, the lowest', async () => {
    const world = await card([11]);
    try {
      const { cardGroup } = glassOf(world);
      assert.equal(cardGroup.visible, false, 'no group, no word');
      chartOf(world).controlGroups.set(4, [11]);
      chartOf(world).controlGroups.set(2, [11]);
      world.frame(1);
      assert.ok(cardGroup.visible && cardGroup.text === 'GROUP 2', `the lowest: ${cardGroup.text}`);
      assert.ok(cardGroup.x + cardGroup.width <= marginOf(world), 'inside its margin');
      chartOf(world).selected.add(12);
      world.frame(1);
      assert.equal(cardGroup.visible, false, 'a group and one more is not the group');
      // A group is its living members, as its key on the fleet card counts it.
      chartOf(world).controlGroups.set(1, [11, 12, 14]);
      const base = cannedSnapshot(400);
      world.chart.applySnapshot({ ...base, units: base.units.filter((unit) => unit.id !== 14) });
      world.frame(1);
      assert.equal(cardGroup.visible, true, 'the group still, less its dead');
      assert.match(cardGroup.text, /^GROUP 1$/);
    } finally {
      world.teardown();
    }
  });

  it('reads the plan in QUEUE, two legs and a count, and a yard’s line by short name', async () => {
    const legs = (kinds: Array<'move' | 'attackMove' | 'attack' | 'harvest'>) =>
      kinds.map((kind, i) => ({ kind, x: 1000 + i * 100, y: 1000 }));
    for (const [engaging, queued, words] of [
      [false, [], '—'],
      [false, ['move'], 'move'],
      [false, ['move', 'harvest', 'attack', 'move'], 'move → field +2'],
      [true, ['attack'], 'engage → attack'],
      // 18 characters: past the budget every navy shares, one leg and a count.
      [true, ['attack', 'move'], 'engage +2'],
    ] as const) {
      const world = await card([11], (unit) => {
        if (unit.id !== 11) return unit;
        const next: OwnUnit = { ...unit, queuedOrders: legs([...queued]) };
        if (engaging) next.engaging = { x: 3000, y: 3000 };
        else delete next.engaging;
        return next;
      });
      try {
        const queue = cellOf(world, 'QUEUE');
        assert.equal(queue.text, words);
        assert.ok(queue.x + queue.width <= marginOf(world), `${words} runs past its margin`);
      } finally {
        world.teardown();
      }
    }
    // The plan the chart draws includes an order given and not yet echoed.
    const given = await card([11], (unit) => {
      if (unit.id !== 11) return unit;
      const next: OwnUnit = { ...unit, queuedOrders: legs(['move']) };
      delete next.engaging;
      return next;
    });
    try {
      chartOf(given).pendingOrders.set(11, [{ kind: 'harvest', x: 900, y: 900, queued: true }]);
      given.frame(1);
      assert.equal(cellOf(given, 'QUEUE').text, 'move → field', 'the queued order after the plan');
      chartOf(given).pendingOrders.set(11, [{ kind: 'attack', x: 900, y: 900, queued: false }]);
      given.frame(1);
      assert.equal(cellOf(given, 'QUEUE').text, 'attack', 'an unqueued one in its place');
    } finally {
      given.teardown();
    }
    // The Bastion builds a Corvette, then a Light Scout.
    const yard = await card([21]);
    try {
      assert.equal(
        cellOf(yard, 'QUEUE').text,
        `${UNIT_SHORT[UnitKind.Corvette]} → ${UNIT_SHORT[UnitKind.LightScout]}`
      );
      // A structure has no speed, order or rating (§12.5).
      assert.equal(cellOf(yard, 'SPEED').text, '—');
      assert.equal(cellOf(yard, 'ORDERED').text, '—');
      assert.equal(glassOf(yard).cardPr.visible, false, 'no chips');
      assert.equal(glassOf(yard).cardTorp.visible, false, 'no chips');
      assert.equal(glassOf(yard).cardStateWords.text, 'PRODUCING');
      assert.equal(glassOf(yard).cardStateGloss.text, ' — 2 queued');
    } finally {
      yard.teardown();
    }
  });

  it('says the first true state, a dive in threat with its clock', async () => {
    const at = (depth: number, depthOrder?: number) =>
      card([11], (unit) => (unit.id === 11 ? { ...unit, depth, depthOrder } : unit));
    const diving = await at(600, 1200);
    try {
      const { cardStateWords, cardStateGloss } = glassOf(diving);
      assert.equal(cardStateWords.text, 'DIVING');
      assert.equal(cardStateWords.style.fill, UI.threat, 'a dive is loud');
      assert.match(cardStateGloss.text, /^ — to 1,200 m · \d+ s · loud$/);
      assert.equal(cellOf(diving, 'ORDERED').text, '1,200 m');
      assert.ok(cardStateWords.y > cellOf(diving, 'QUEUE').y, 'under the cells');
    } finally {
      diving.teardown();
    }
    const rising = await at(1200, 600);
    try {
      const { cardStateWords, cardStateGloss } = glassOf(rising);
      assert.equal(cardStateWords.text, 'RISING');
      assert.equal(cardStateWords.style.fill, CHROME.tells);
      assert.match(cardStateGloss.text, /^ — to 600 m · \d+ s$/);
    } finally {
      rising.teardown();
    }
    // §8: the grace counts down in amber, and bleeding is threat.
    for (const [sourS, fill, gloss] of [
      [LID.GRACE_S - 12, UI.sigMid, ' — 12 s of grace'],
      [LID.GRACE_S + 5, UI.threat, ` — bleeding · dive below ${LID.DEPTH_M} m`],
    ] as const) {
      const sour = await card([11], (unit) =>
        unit.id === 11 ? { ...unit, depth: 60, sourS, pressureRating: 3 } : unit
      );
      try {
        const { cardStateWords, cardStateGloss } = glassOf(sour);
        assert.equal(cardStateWords.text, 'SOUR');
        assert.equal(cardStateWords.style.fill, fill, `SOUR at ${sourS} s`);
        assert.equal(cardStateGloss.text, gloss);
      } finally {
        sour.teardown();
      }
    }
    const level = await at(1200);
    try {
      assert.equal(glassOf(level).cardStateWords.text, 'SYSTEMS LIVE');
      assert.equal(cellOf(level, 'ORDERED').text, '—');
    } finally {
      level.teardown();
    }
  });

  it('tags DEPTH with DUCT or UNDER after a dot, as the depth readout says it', async () => {
    for (const [depth, tag] of [
      [600, null],
      [1200, '· DUCT'],
      [2000, '· UNDER'],
    ] as const) {
      const world = await card([11], (unit) => (unit.id === 11 ? { ...unit, depth } : unit));
      try {
        const value = cellOf(world, 'DEPTH');
        const { cardDepthTag } = glassOf(world);
        if (tag === null) {
          assert.equal(cardDepthTag.visible, false, `${depth} m is over the layer`);
          continue;
        }
        assert.ok(cardDepthTag.visible && cardDepthTag.text === tag, `${depth} m: ${tag}`);
        assert.equal(cardDepthTag.style.fill, CHROME.tells);
        assert.ok(cardDepthTag.x >= value.x + value.width, 'after the depth');
        assert.ok(cardDepthTag.x + cardDepthTag.width <= marginOf(world), 'inside its margin');
        assert.equal(cardDepthTag.y, value.y, 'on its line');
      } finally {
        world.teardown();
      }
    }
  });
});

describe('the fleet card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Button = {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    enabled: boolean;
    hover?: string;
    refusal?: string;
  };
  type Chart = {
    selected: Set<number>;
    controlGroups: Map<number, number[]>;
    fleetTexts: Text[];
    fleetButtons: Button[];
    hintEntry(): { text: string };
    pressBarButton(x: number, y: number): boolean;
    consoleBlocks(): {
      y: number;
      h: number;
      selection?: { x: number; w: number };
      fleet?: { x: number; w: number };
    };
    kit: { titleAt: { x: number; y: number } };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const words = (world: Booted): string[] =>
    chartOf(world)
      .fleetTexts.filter((text) => text.visible)
      .map((text) => text.text);
  const button = (world: Booted, label: string): Button => {
    const found = chartOf(world).fleetButtons.find((each) => each.label === label);
    assert.ok(found !== undefined, `a ${label} control on the card`);
    return found;
  };
  /** A press at the middle of `label`'s control, through the console's own hit test. */
  const press = (world: Booted, label: string): void => {
    const at = button(world, label);
    assert.ok(
      chartOf(world).pressBarButton(at.x + at.w / 2, at.y + at.h / 2),
      'the press is the card’s'
    );
    world.frame(1);
  };
  const ids = (world: Booted): number[] => [...chartOf(world).selected].sort((a, b) => a - b);

  /** The canned match as `faction` at 1,920 px, `ids` selected, `patch` on each hull. */
  async function fleet(
    selected: number[],
    patch: (unit: OwnUnit) => OwnUnit = (unit) => unit,
    extra: OwnUnit[] = [],
    faction = Faction.Bathyarch,
    width = 1920
  ): Promise<Booted> {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({ ...base, units: [...base.units, ...extra].map(patch) });
    for (const id of selected) chartOf(world).selected.add(id);
    world.frame(2);
    return world;
  }
  const harvester = (): OwnUnit => cannedSnapshot().units.find((unit) => unit.id === 13)!;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];

  it('stands at 258 units on a 1,440 px window, every control 44 units on its short side', async () => {
    const waiting = (unit: OwnUnit): OwnUnit =>
      unit.id === 13 ? { ...unit, idle: HarvestIdleReason.MinedOut } : unit;
    for (const faction of NAVIES) {
      const world = await fleet([11, 12], waiting, [], faction, 1440);
      try {
        const blocks = chartOf(world).consoleBlocks();
        const slot = blocks.fleet;
        assert.ok(slot !== undefined, 'the fleet block stands at 1,440 px');
        assert.equal(slot.w, 258);
        const controls = chartOf(world).fleetButtons;
        // Two hull chips, five keys and the idle row.
        assert.equal(controls.length, 8);
        // No rule stands under this title, where SELECTION's does (§12.5).
        const { hudGraphics, kit } = world.chart as unknown as {
          hudGraphics: Graphics;
          kit: { headH: number };
        };
        const rules = hudGraphics.context.instructions.flatMap((instruction) =>
          instruction.action !== 'fill'
            ? []
            : ((instruction.data as { path?: GraphicsPath }).path?.instructions ?? [])
                .filter((step) => step.action === 'rect')
                .map((step) => step.data as number[])
                .filter(([, y, , high]) => y === blocks.y + kit.headH && high === 1)
        );
        const under = (block: { x: number; w: number }) =>
          rules.filter(([x]) => x! >= block.x && x! < block.x + block.w).length;
        assert.ok(under(blocks.selection!) > 0, 'the premise: SELECTION has its rule');
        assert.equal(under(slot), 0, 'FLEET has none');
        for (const control of controls) {
          assert.ok(Math.min(control.w, control.h) >= 44, `${control.label} keeps §11's 44`);
          assert.ok(control.hover, `${control.label} says what a press does`);
          assert.ok(control.x >= slot.x + 11 - 1e-6, `${control.label} inside the left margin`);
          assert.ok(
            control.x + control.w <= slot.x + slot.w - 11 + 1e-6,
            `${control.label} inside the right margin`
          );
          assert.ok(
            control.y + control.h <= blocks.y + blocks.h,
            `${control.label} inside the block`
          );
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('takes its controls with it when the window drops the block', async () => {
    const world = await fleet([11]);
    try {
      chartOf(world).controlGroups.set(1, [12]);
      world.frame(1);
      const key = button(world, '1');
      world.app.resize(1438, 1080);
      world.frame(1);
      assert.equal(chartOf(world).consoleBlocks().fleet, undefined);
      assert.deepEqual(chartOf(world).fleetButtons, []);
      chartOf(world).pressBarButton(key.x + key.w / 2, key.y + key.h / 2);
      assert.deepEqual(ids(world), [11], 'bare glass recalls nothing');
    } finally {
      world.teardown();
    }
  });

  it('counts own hulls and structures in the title row, and only after the first snapshot', async () => {
    const world = await boot({ width: 1920 });
    try {
      // Back to a room that has heard nothing, as a rematch or a resumed match is.
      world.chart.resetForNewMatch();
      world.frame(2);
      assert.ok(
        !words(world).some((line) => / HULLS? · /.test(line)),
        'no census before the room has said'
      );
      assert.ok(!words(world).some((line) => line.startsWith('IDLE')), 'nor the idle row’s words');
      assert.deepEqual(
        words(world).filter((line) => /^\d$/.test(line)),
        ['1', '2', '3', '4', '5'],
        'the keys stand from the start'
      );
      const snapshot = cannedSnapshot(301);
      world.chart.applySnapshot(snapshot);
      world.frame(2);
      const census = chartOf(world).fleetTexts.find((text) => / HULLS? · /.test(text.text));
      assert.ok(census?.visible);
      const structures = snapshot.structures.length;
      assert.equal(
        census.text,
        `${snapshot.units.length} HULLS · ${structures} STRUCTURE${structures === 1 ? '' : 'S'}`
      );
      const slot = chartOf(world).consoleBlocks().fleet!;
      const right = slot.x + slot.w - chartOf(world).kit.titleAt.x;
      assert.ok(census.x + census.width <= right + 0.5, 'at the title’s right, in its margin');
    } finally {
      world.teardown();
    }
  });

  it('shows the lead and the next, or the lead and the rest counted', async () => {
    const short = (id: number) => UNIT_SHORT[cannedSnapshot().units.find((u) => u.id === id)!.kind];
    const none = await fleet([]);
    try {
      assert.ok(words(none).includes('NO HULL SELECTED'));
      assert.ok(!chartOf(none).fleetButtons.some((each) => each.y < button(none, '1').y));
    } finally {
      none.teardown();
    }
    const one = await fleet([11]);
    try {
      assert.ok(words(one).includes(short(11)));
      assert.ok(!words(one).includes('S'), 'the Corvette runs loud');
    } finally {
      one.teardown();
    }
    // The Light Scout runs silent in the canned match.
    const two = await fleet([11, 12]);
    try {
      assert.ok(words(two).includes(short(11)) && words(two).includes(short(12)));
      assert.deepEqual(
        words(two).filter((line) => line === 'S'),
        ['S'],
        'the silent one wears its S'
      );
      press(two, short(12));
      assert.deepEqual(ids(two), [12], 'a press selects that hull alone');
    } finally {
      two.teardown();
    }
    const three = await fleet([11, 12, 14]);
    try {
      assert.ok(words(three).includes('+2'), 'the rest counted');
      assert.ok(!words(three).includes('S'), 'not every one of the rest runs silent');
      assert.ok(
        !chartOf(three).fleetButtons.some((each) => each.label === short(12)),
        'the rest’s chip is a well'
      );
    } finally {
      three.teardown();
    }
    const quiet = await fleet([11, 12, 14], (unit) =>
      unit.id === 14 ? { ...unit, silentRunning: true } : unit
    );
    try {
      assert.ok(words(quiet).includes('S'), 'every one of the rest runs silent');
    } finally {
      quiet.teardown();
    }
  });

  it('fills a chip’s bar to the hull’s share, in threat ink under half of it', async () => {
    // The rounded boxes filled on the HUD, by where they stand and their ink.
    const fills = (world: Booted) =>
      (
        world.chart as unknown as { hudGraphics: Graphics }
      ).hudGraphics.context.instructions.flatMap((instruction) => {
        if (instruction.action !== 'fill') return [];
        const { style, path } = instruction.data as {
          style: { color: number; alpha: number };
          path?: GraphicsPath;
        };
        return (path?.instructions ?? [])
          .filter((step) => (step.action as string) === 'roundRect')
          .map((step) => {
            const [x, y, w, h] = step.data as number[];
            return { x: x!, y: y!, w: w!, h: h!, color: style.color, alpha: style.alpha };
          });
      });
    const patch = (unit: OwnUnit): OwnUnit =>
      unit.id === 11
        ? { ...unit, hp: unit.maxHp * 0.49 }
        : unit.id === 12
          ? { ...unit, hp: unit.maxHp * 0.5 }
          : unit;
    const world = await fleet([11, 12], patch);
    try {
      const short = (id: number) =>
        UNIT_SHORT[cannedSnapshot().units.find((u) => u.id === id)!.kind];
      for (const [id, share, ink] of [
        [11, 0.49, UI.threat],
        [12, 0.5, UI.friendly],
      ] as const) {
        const chip = button(world, short(id));
        const bars = fills(world).filter(
          (box) => box.h === 6 && box.x > chip.x && box.x + box.w < chip.x + chip.w
        );
        const [well, fill] = bars;
        assert.equal(bars.length, 2, 'a well and the share in it');
        assert.equal(fill!.color, ink, `hull ${id} at ${share}`);
        assert.ok(Math.abs(fill!.w / well!.w - share) < 1e-6);
      }
    } finally {
      world.teardown();
    }
    // A chip that is no control is drawn as an empty key is, not as a live one.
    // The rest's bar is their hull together, so one hurt among them shows.
    const hurt = (unit: OwnUnit): OwnUnit =>
      unit.id === 14 ? { ...unit, hp: unit.maxHp * 0.25 } : unit;
    const three = await fleet([11, 12, 14], hurt);
    try {
      const rest = cannedSnapshot()
        .units.map(hurt)
        .filter((unit) => unit.id === 12 || unit.id === 14);
      const sum = (of: (unit: OwnUnit) => number) => rest.reduce((all, unit) => all + of(unit), 0);
      const share = sum((unit) => unit.hp) / sum((unit) => unit.maxHp);
      const card = (three.chart as unknown as Chart).consoleBlocks().fleet!;
      const bars = fills(three).filter(
        (box) => box.h === 6 && box.x > card.x && box.x < card.x + card.w
      );
      assert.equal(bars.length, 4, 'two wells and two shares');
      assert.ok(Math.abs(bars[3]!.w / bars[2]!.w - share) < 1e-6, 'the rest summed');
      const face = (x: number, y: number) =>
        fills(three).find((box) => Math.abs(box.x - x) < 0.5 && box.y === y && box.h === 44)!.alpha;
      const lead = button(three, UNIT_SHORT[UnitKind.Corvette]);
      const empty = button(three, '3');
      assert.equal(face(lead.x + lead.w + 6, lead.y), face(empty.x, empty.y));
      assert.notEqual(face(lead.x, lead.y), face(empty.x, empty.y));
    } finally {
      three.teardown();
    }
  });

  it('recalls a group by its key, and says how to fill an empty one', async () => {
    const world = await fleet([]);
    try {
      chartOf(world).controlGroups.set(1, [11, 12]);
      world.frame(1);
      assert.ok(words(world).includes('×2'));
      assert.equal(button(world, '1').enabled, true);
      press(world, '1');
      assert.deepEqual(ids(world), [11, 12], 'the key recalls group 1');
      const empty = button(world, '3');
      assert.equal(empty.enabled, false);
      press(world, '3');
      assert.deepEqual(ids(world), [11, 12], 'an empty key recalls nothing');
      assert.match(chartOf(world).hintEntry().text, /Group 3 is empty: Ctrl and 3/);
    } finally {
      world.teardown();
    }
  });

  it('centres on a group on a second quick press, and not on a first', async () => {
    const world = await fleet([]);
    const centred = mock.method(world.conn, 'focusWorld');
    try {
      chartOf(world).controlGroups.set(1, [11, 12]);
      world.frame(1);
      press(world, '1');
      assert.equal(centred.mock.callCount(), 0, 'one press moves no camera');
      press(world, '1');
      const at = (id: number) => cannedSnapshot().units.find((unit) => unit.id === id)!;
      assert.deepEqual(
        centred.mock.calls.map((call) => call.arguments.slice(0, 2)),
        [[(at(11).x + at(12).x) / 2, (at(11).y + at(12).y) / 2]],
        'the second goes to the group'
      );
    } finally {
      centred.mock.restore();
      world.teardown();
    }
  });

  it('counts a group’s living members, and empties the key with the last of them', async () => {
    // The group forgets its dead only on a recall, so the key asks for itself:
    // a key live over a sunk group would take a press and answer nothing (§7).
    const world = await fleet([]);
    try {
      chartOf(world).controlGroups.set(1, [11, 12]);
      world.frame(1);
      const without = (...sunk: number[]) => {
        const base = cannedSnapshot(400 + sunk.length);
        world.chart.applySnapshot({
          ...base,
          units: base.units.filter((unit) => !sunk.includes(unit.id)),
        });
        world.frame(1);
      };
      without(12);
      assert.ok(words(world).includes('×1'), words(world).join('|'));
      assert.match(
        button(world, '1').hover!,
        /^Group 1: press to select the one in it, twice to go to it$/
      );
      without(11, 12);
      assert.ok(!words(world).some((line) => line.startsWith('×')), words(world).join('|'));
      assert.equal(button(world, '1').enabled, false, 'nobody left to recall');
      press(world, '1');
      assert.match(chartOf(world).hintEntry().text, /Group 1 is empty/);
      // A hull in a hold is in its group still, and counts on its key (#1337).
      const base = cannedSnapshot(410);
      world.chart.applySnapshot({
        ...base,
        units: base.units.map((unit) => (unit.id === 11 ? { ...unit, aboard: 14 } : unit)),
      });
      world.frame(1);
      assert.ok(words(world).includes('×2'), words(world).join('|'));
    } finally {
      world.teardown();
    }
  });

  it('lights the idle row while a Harvester waits, and goes to each in turn', async () => {
    const second: OwnUnit = { ...harvester(), id: 15 };
    const waiting = (unit: OwnUnit): OwnUnit =>
      unit.kind === UnitKind.Harvester ? { ...unit, idle: HarvestIdleReason.MinedOut } : unit;
    const world = await fleet([11], waiting, [second]);
    try {
      assert.ok(words(world).includes('IDLE — 2 WAITING'));
      // Lit words are the waiting row's alone, and go out with it (rule 2).
      const lit = (of: Booted) =>
        chartOf(of)
          .fleetTexts.filter((text) => text.visible && text.style.dropShadow)
          .map((text) => text.text);
      assert.deepEqual(lit(world), ['IDLE — 2 WAITING']);
      world.chart.applySnapshot(cannedSnapshot(302));
      world.frame(1);
      assert.deepEqual(lit(world), []);
      const again = cannedSnapshot(303);
      world.chart.applySnapshot({ ...again, units: [...again.units, second].map(waiting) });
      world.frame(1);
      press(world, 'IDLE');
      assert.deepEqual(ids(world), [13]);
      press(world, 'IDLE');
      assert.deepEqual(ids(world), [15], 'the next one');
      press(world, 'IDLE');
      assert.deepEqual(ids(world), [13], 'round them all in turn');
    } finally {
      world.teardown();
    }
    // Three waiting at three places; the second goes back to work after its turn.
    const third: OwnUnit = { ...harvester(), id: 16, x: harvester().x + 900 };
    const many = await fleet([], waiting, [second, third]);
    const centred = mock.method(many.conn, 'focusWorld');
    try {
      press(many, 'IDLE');
      press(many, 'IDLE');
      assert.deepEqual(ids(many), [15]);
      const base = cannedSnapshot(500);
      many.chart.applySnapshot({
        ...base,
        units: [...[...base.units, third].map(waiting), second],
      });
      many.frame(1);
      press(many, 'IDLE');
      assert.deepEqual(ids(many), [16], 'on to the next, not back to the first');
      assert.deepEqual(
        centred.mock.calls.at(-1)!.arguments.slice(0, 2),
        [third.x, third.y],
        'and the camera goes with it'
      );
      assert.equal(centred.mock.callCount(), 3, 'at every press');
    } finally {
      centred.mock.restore();
      many.teardown();
    }
    const calm = await fleet([11]);
    try {
      assert.ok(words(calm).includes('IDLE — NONE'));
      assert.ok(!chartOf(calm).fleetButtons.some((each) => each.label === 'IDLE'), 'a well');
    } finally {
      calm.teardown();
    }
  });

  it('reads the same words in every navy, at the same sizes', async () => {
    const waiting = (unit: OwnUnit): OwnUnit =>
      unit.id === 13 ? { ...unit, idle: HarvestIdleReason.NoDepot } : unit;
    const seen = new Set<string>();
    const sizes = new Set<string>();
    for (const faction of NAVIES) {
      const world = await fleet([11, 12, 14], waiting, [], faction);
      try {
        seen.add(words(world).join('|'));
        sizes.add(
          chartOf(world)
            .fleetButtons.map((each) => `${each.w}x${each.h}`)
            .join(',')
        );
      } finally {
        world.teardown();
      }
    }
    assert.equal(seen.size, 1, [...seen].join('\n'));
    assert.equal(sizes.size, 1, [...sizes].join('\n'));
  });
});

describe('the command card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Cell = {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    enabled: boolean;
    active: boolean;
    tab?: boolean;
    hover?: string;
    refusal?: string;
  };
  type Chart = {
    selected: Set<number>;
    activeTab: string;
    activePage: StructureKind;
    navigating: boolean;
    barButtons: Cell[];
    barTexts: Text[];
    barPriceTexts: Text[];
    barCapTexts: Text[];
    commandPage: Text;
    blockTitles: Text[];
    barGraphics: Graphics;
    pointerOverWater: boolean;
    pointerClient: { x: number; y: number };
    hintEntry(): { text: string };
    hintCapsule: object | null;
    selectionLabel: Text;
    consoleBlocks(): {
      y: number;
      fleet?: { x: number; w: number };
      commands: { x: number; w: number };
    };
    kit: { titleAt: { x: number } };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
  /** Windows at which the card stands at its two widths. */
  const NARROW = 1440;
  const WIDE = 1920;

  /** The canned match as `faction`, `ids` selected on the squad page, `patch` on each hull. */
  async function squad(
    ids: number[],
    width: number,
    patch: (unit: OwnUnit) => OwnUnit = (unit) => unit,
    faction = Faction.Bathyarch,
    extra: OwnUnit[] = []
  ): Promise<Booted> {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({ ...base, units: [...base.units, ...extra].map(patch) });
    for (const id of ids) chartOf(world).selected.add(id);
    chartOf(world).activeTab = 'squad';
    world.frame(2);
    return world;
  }
  /** What one key prints: its name, its cap and its line, null where it has none. */
  const key = (world: Booted, label: string) => {
    const chart = chartOf(world);
    const i = chart.barButtons.findIndex((cell) => cell.tab !== true && cell.label === label);
    assert.ok(i >= 0, `${label} is on the card`);
    const read = (text: Text | undefined) => (text?.visible === true ? text : null);
    return {
      cell: chart.barButtons[i]!,
      name: chart.barTexts[i]!,
      cap: read(chart.barCapTexts[i]),
      line: read(chart.barPriceTexts[i]),
    };
  };
  const said = (world: Booted, label: string): [string | null, string | null] => {
    const { cap, line } = key(world, label);
    return [cap?.text ?? null, line?.text ?? null];
  };

  it('stands at 380 units or 484, and widens only once every block stands', () => {
    let last = 0;
    for (let width = 640; width <= 2400; width++) {
      const blocks = consoleBlocks(width, 900);
      const w = blocks.commands.w;
      assert.ok(w === 380 || w === 484, `${w} at ${width}`);
      assert.ok(w >= last, `widening to ${width} px narrowed the card`);
      last = w;
      if (w === 484) assert.ok(blocks.fleet && blocks.production && blocks.selection);
    }
    assert.equal(consoleBlocks(1543, 900).commands.w, 380);
    assert.equal(consoleBlocks(1544, 900).commands.w, 484);
  });

  it('stands each cell in one place in every navy, 44 units on its short side', async () => {
    for (const width of [NARROW, WIDE]) {
      const places = new Set<string>();
      for (const faction of NAVIES) {
        const world = await squad([11], width, undefined, faction);
        try {
          const cells = chartOf(world).barButtons.filter((cell) => cell.tab !== true);
          assert.equal(cells.length, 12);
          for (const cell of cells) assert.ok(Math.min(cell.w, cell.h) >= 44, cell.label);
          places.add(cells.map((cell) => [cell.x, cell.y, cell.w, cell.h].join()).join(' '));
        } finally {
          world.teardown();
        }
      }
      assert.equal(places.size, 1, `one grid at ${width} px`);
    }
  });

  it('says on a wide key which key it is and what a press does, costs or breaks', async () => {
    const world = await squad([11], WIDE);
    try {
      assert.deepEqual(
        Object.fromEntries(
          [
            'SILENT',
            'DRIVE OFF',
            'PING',
            'RISE',
            'DIVE',
            'ENGAGE',
            'STOP',
            'HOLD',
            'DECOY',
            'MINE',
          ].map((label) => [label, said(world, label)])
        ),
        {
          SILENT: ['SPC', 'quiet, slower'],
          'DRIVE OFF': ['Q', 'cut the drive'],
          PING: ['P', '2,400 m'],
          RISE: ['S', 'up 150 m'],
          DIVE: ['D', 'down 150 m'],
          ENGAGE: ['W', '+25 SIG'],
          STOP: ['X', 'drop the plan'],
          HOLD: ['H', 'fire, go nowhere'],
          DECOY: ['N', 'SIG 70 for 8 s'],
          MINE: ['M', 'laid at the hull'],
        }
      );
      const { cap, line } = key(world, 'deselect');
      assert.deepEqual([cap, line], [null, null], 'the cross has its word alone');
      // A price, a reach and a depth in the data face; every other line in the body.
      for (const [label, face] of [
        ['PING', DRESS.fontData],
        ['ENGAGE', DRESS.fontData],
        ['CHARGE', DRESS.fontData],
        ['STOP', DRESS.fontBody],
        ['DECOY', DRESS.fontBody],
      ] as const) {
        assert.equal(key(world, label).line!.style.fontFamily, face, label);
      }
    } finally {
      world.teardown();
    }
    // A greyed key never says what a press does: it would do nothing (§7).
    const harvester = await squad([13], WIDE);
    try {
      assert.equal(key(harvester, 'DECOY').cell.enabled, false, 'the premise');
      assert.equal(said(harvester, 'DECOY')[1], null);
      assert.deepEqual(said(harvester, 'THR'), ['V', 'standard']);
    } finally {
      harvester.teardown();
    }
  });

  it('holds a greyed key’s line to 4.5:1 beside its name, in all five dresses', async () => {
    // §12.5 rule 3. The line says what the order needs, so it is what a greyed
    // key is read for (§7), and it was once drawn in the label's own ink at
    // 35 % (#2181). Measured on what is drawn, the alpha of every layer above it
    // included, since the ink alone cannot show that.
    const seen = (text: Text): number => {
      let alpha = 1;
      for (let node: Container | null = text; node !== null; node = node.parent)
        alpha *= node.alpha;
      return alpha;
    };
    for (const dress of ['plate', 'bronze', 'seaglass', 'slate', 'cyanotype'] as const) {
      const world = await boot({ width: WIDE });
      try {
        // By dress and not by seat: a seat wears the plate VI card only until
        // its first snapshot, and this one needs a snapshot to grey its keys.
        (world.chart as unknown as { navyKit: DressKit }).navyKit = kitFor(dress);
        const base = cannedSnapshot(301);
        // A price out of reach, a depth its hull cannot carry a charge to, a
        // suite recharging and a lock.
        world.chart.applySnapshot({
          ...base,
          nodules: 0,
          units: base.units.map((unit) => (unit.id === 11 ? { ...unit, decoyCooldownS: 9 } : unit)),
        });
        world.chart.setMissionLocks([
          { ability: 'activeSonar', reason: 'withheld by the mission' },
        ]);
        const chart = chartOf(world);
        chart.selected.add(11);
        const lines: string[] = [];
        for (const page of ['squad', 'build']) {
          chart.activeTab = page;
          world.frame(2);
          for (const cell of chart.barButtons) {
            if (cell.tab === true || cell.enabled) continue;
            const { name, line } = key(world, cell.label);
            const face = kitFor(DRESS.name).keyFace({ active: cell.active, enabled: false });
            for (const text of line === null ? [name] : [name, line]) {
              const ink = laid(face, text.style.fill as number, seen(text));
              const got = contrast(ink, face);
              assert.ok(got >= 4.5, `${DRESS.name}: "${text.text}" stands at ${got.toFixed(2)}:1`);
            }
            if (line !== null) lines.push(`${cell.label}: ${line.text}`);
          }
        }
        assert.equal(DRESS.name, dress, 'the premise: the dress is worn');
        for (const said of ['PING: withheld', 'DECOY: ready in 9 s', 'CHARGE: 2,400 m ABYSS']) {
          assert.ok(lines.includes(said), `the premise, "${said}": ${lines.join(' | ')}`);
        }
        const price = priceTag(priceOf(structureStatsFor(StructureKind.Refinery)));
        assert.ok(lines.includes(`REF: ${price}`), `the premise, a price: ${lines.join(' | ')}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('gives up on a narrow key its cap and what a press does, and nothing else', async () => {
    const silent = (unit: OwnUnit): OwnUnit =>
      unit.id === 11 ? { ...unit, silentRunning: true, decoyCooldownS: 11.4 } : unit;
    for (const [patch, lines] of [
      [
        (unit: OwnUnit) => unit,
        { SILENT: null, STOP: null, RISE: null, MINE: null, PING: '2,400 m', ENGAGE: '+25 SIG' },
      ],
      [
        silent,
        {
          // The rest of the fleet runs loud, and covers what this hull would hear.
          SILENT: 'ON — masking',
          STOP: null,
          DIVE: SILENT_WARN,
          PING: SILENT_WARN,
          ENGAGE: SILENT_WARN,
          DECOY: 'ready in 12 s',
        },
      ],
    ] as const) {
      const world = await squad([11], NARROW, patch);
      try {
        for (const [label, line] of Object.entries(lines)) {
          assert.deepEqual(said(world, label), [null, line], label);
        }
        // Alone, the name stands on the key's middle.
        const { cell, name } = key(world, 'STOP');
        assert.ok(Math.abs(name.y + name.height / 2 - (cell.y + cell.h / 2)) <= 1);
      } finally {
        world.teardown();
      }
    }
  });

  it('lights a key that is on, and says so, in its own ink', async () => {
    const on = (unit: OwnUnit): OwnUnit => ({
      ...unit,
      silentRunning: true,
      holding: unit.id === 11,
      sig: 8,
    });
    const world = await squad([11], WIDE, on);
    try {
      // The mix's word, as the selection card's state line has it beside it.
      const state = (world.chart as unknown as { cardStateGloss: Text }).cardStateGloss.text;
      assert.match(state, /open/);
      assert.equal(said(world, 'SILENT')[1], 'ON — open');
      assert.equal(said(world, 'HOLD')[1], 'ON — in place');
      for (const label of ['SILENT', 'HOLD']) {
        const { name, line } = key(world, label);
        for (const text of [name, line!]) {
          assert.equal(text.style.fill, DRESS.ink.tells, `${text.text} in the tells ink`);
          assert.ok(text.style.dropShadow, `${text.text} is lit`);
        }
      }
      const { name } = key(world, 'STOP');
      assert.ok(!name.style.dropShadow, 'a key that is off carries no light (rule 2)');
    } finally {
      world.teardown();
    }
    const stopped = await squad([11], WIDE, (unit) =>
      unit.id === 11 ? { ...unit, engineOff: true } : unit
    );
    try {
      assert.equal(said(stopped, 'DRIVE OFF')[1], 'ON — stopped');
    } finally {
      stopped.teardown();
    }
  });

  it('keeps the armed prompt in its capsule while the pointer rests on ENGAGE', async () => {
    // The press that arms it leaves the pointer on the key, so the key's own
    // hint would hide the one line that says to click the water (§2).
    for (const width of [NARROW, WIDE]) {
      const world = await squad([11], width);
      try {
        const chart = chartOf(world);
        const { cell } = key(world, 'ENGAGE');
        const at = { clientX: cell.x + cell.w / 2, clientY: cell.y + cell.h / 2 };
        const mouse = { button: 0, pointerId: 1, pointerType: 'mouse', ...at };
        world.app.canvas.dispatch('pointermove', mouse);
        world.frame(1);
        assert.match(chart.hintEntry().text, /^ENGAGE: /, 'at rest it says what a press does');
        world.app.canvas.dispatch('pointerdown', mouse);
        // The hint is drawn before the card is laid out again: a frame later.
        world.frame(2);
        assert.match(chart.hintEntry().text, /^ATTACK-MOVE armed: click the water/);
        assert.ok(chart.hintCapsule !== null, 'in the capsule');
      } finally {
        world.teardown();
      }
    }
  });

  it('says a Glider with its drive cut is gliding, and no other hull', async () => {
    // docs/units.md: the one hull still under way with its drive off.
    for (const [kind, line, hint] of [
      [UnitKind.Glider, 'ON — gliding', /glides on at a third of its speed/],
      [UnitKind.Corvette, 'ON — stopped', /cut the drive, and stop/],
    ] as const) {
      const world = await squad([11], WIDE, (unit) =>
        unit.id === 11 ? { ...unit, kind, engineOff: true } : unit
      );
      try {
        assert.equal(said(world, 'DRIVE OFF')[1], line);
        assert.match(key(world, 'DRIVE OFF').cell.hover!, hint);
      } finally {
        world.teardown();
      }
    }
  });

  it('greys MINE for a selection that can lay none, and says why', async () => {
    const spinner = (mines: number) => (unit: OwnUnit) =>
      unit.id === 11 ? { ...unit, kind: UnitKind.Spinner, mines } : unit;
    for (const [ids, patch, live, refusal] of [
      [[13], (unit: OwnUnit) => unit, false, /^MINE: no hull selected carries mines/],
      [[11], spinner(0), false, /^MINE: magazine empty/],
      [[11], spinner(2), true, null],
      [[11, 13], (unit: OwnUnit) => unit, true, null],
    ] as const) {
      const world = await squad([...ids], WIDE, patch);
      try {
        const { cell, line } = key(world, 'MINE');
        assert.equal(cell.enabled, live, `${ids.join()}: ${cell.refusal}`);
        assert.equal(line?.text ?? null, live ? 'laid at the hull' : null);
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyM' });
        dispatchWindow('keyup', { code: 'KeyM' });
        world.frame(1);
        const sent = world.log.calls.some((call) => call.name === 'onLayMine');
        assert.equal(sent, live, 'M sends what the key would, and nothing where it is grey');
        if (refusal !== null) {
          assert.match(cell.refusal ?? '', refusal);
          assert.match(chartOf(world).hintEntry().text, refusal, 'and M says why');
        }
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * #2218. A mission's weapons-cold hull has no countermeasure suite, so the
   * server drops its decoy and its mine without a word, and by class it reads
   * as armed. Held against the real match: each key is lit exactly where the
   * server takes its order, in a fleet that is all cold and in one that is not.
   */
  it('greys DECOY and MINE for a mission’s weapons-cold hulls, and says why', async () => {
    for (const id of ['ledger-exposure', 'seeding-thin-water']) {
      const mission = missionById(id)!;
      const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 7 });
      let own: EchoSnapshot | undefined;
      while (own === undefined) own = match.update(1000 / SIM.TICK_HZ)?.get(mission.playerSlot);
      const guns = own.units.filter((unit) => statsFor(unit.kind).attackDamage > 0);
      const world = await squad([], WIDE);
      try {
        world.chart.applySnapshot({ ...cannedSnapshot(302), units: own.units });
        const select = (units: OwnUnit[]) => {
          const chart = world.chart as unknown as {
            selected: Set<number>;
            onSelectionChanged(): void;
          };
          chart.selected.clear();
          for (const unit of units) chart.selected.add(unit.id);
          chart.onSelectionChanged();
          world.frame(1);
        };
        const taken: OwnUnit[] = [];
        const dropped: OwnUnit[] = [];
        for (const unit of guns) {
          select([unit]);
          for (const [label, code, order, served] of [
            [
              'DECOY',
              'KeyN',
              'onDeployNoisemaker',
              match.deployNoisemaker(mission.playerSlot, unit.id),
            ],
            ['MINE', 'KeyM', 'onLayMine', match.layMine(mission.playerSlot, unit.id)],
          ] as const) {
            const where = `${id}, ${unit.id}: ${label}`;
            const { cell } = key(world, label);
            assert.equal(cell.enabled, served !== 0, `${where} is lit where the server drops it`);
            world.log.calls.length = 0;
            dispatchWindow('keydown', { code });
            dispatchWindow('keyup', { code });
            world.frame(1);
            assert.equal(world.log.first(order) !== undefined, served !== 0, where);
            if (served === 0) {
              const why = `${label}: no hull selected is armed in this mission`;
              assert.equal(cell.refusal, why);
              assert.equal(chartOf(world).hintEntry().text, why, 'and the key says why');
            }
            if (label === 'DECOY') (served === 0 ? dropped : taken).push(unit);
          }
        }
        assert.ok(dropped.length > 0, `${id} seats a cold hull`);
        if (id === 'ledger-exposure') {
          assert.equal(taken.length, 0, 'and no other kind');
          continue;
        }
        // Armed and cold together: lit, and only the hull with a suite is sent.
        assert.ok(taken.length > 0, `${id} seats an armed hull`);
        select([dropped[0]!, taken[0]!]);
        assert.equal(key(world, 'DECOY').cell.enabled, true);
        assert.equal(key(world, 'MINE').cell.enabled, true);
        world.log.calls.length = 0;
        dispatchWindow('keydown', { code: 'KeyN' });
        dispatchWindow('keyup', { code: 'KeyN' });
        assert.deepEqual(world.log.first('onDeployNoisemaker')?.[0], [taken[0]!.id]);
      } finally {
        world.teardown();
      }
    }
  });

  it('stands MINE’s refusal whole, at 100% and 200% on the narrowest window', async () => {
    // A refusal is never shortened (§2), and MINE's ends on the remedy. Read off
    // the drawn line, since what is cut there is whole in `hintEntry`.
    const empty = (unit: OwnUnit): OwnUnit =>
      unit.id === 11 ? { ...unit, kind: UnitKind.Spinner, mines: 0 } : unit;
    const cold = (unit: OwnUnit): OwnUnit =>
      unit.id === 11 ? { ...unit, weaponsCold: true } : unit;
    for (const scale of [1, 2]) {
      for (const [id, patch] of [
        [11, empty],
        [11, cold],
        [13, (unit: OwnUnit) => unit],
      ] as const) {
        const world = await squad([id], 1280, patch, Faction.Pelagia);
        try {
          world.chart.setUiScale(scale);
          world.frame(1);
          const { refusal } = key(world, 'MINE').cell;
          dispatchWindow('keydown', { code: 'KeyM' });
          dispatchWindow('keyup', { code: 'KeyM' });
          world.frame(1);
          const { selectionLabel: line } = chartOf(world);
          assert.equal(line.text, refusal, `whole at ${scale * 100}%`);
          assert.ok(line.x + line.width <= 1280 / scale, 'and on the screen');
        } finally {
          world.teardown();
        }
      }
    }
  });

  it('says what SCREEN lays and what LAND puts ashore, and that a hold is empty', async () => {
    const laden = (used: number) => (unit: OwnUnit) =>
      unit.id === 11 ? { ...unit, decoys: 3, hold: { used, berths: 4 } } : unit;
    const full = await squad([11], WIDE, laden(2));
    try {
      assert.equal(said(full, 'SCREEN 3')[1], 'lay a decoy');
      const { cell, name, line } = key(full, 'LAND 2/4');
      assert.equal(line!.text, 'unload here');
      assert.ok(cell.enabled && !cell.active, 'live, and neither on nor waiting on a click');
      assert.ok(!name.style.dropShadow, 'so it carries no light');
    } finally {
      full.teardown();
    }
    const empty = await squad([11], NARROW, laden(0));
    try {
      assert.equal(key(empty, 'LAND 0/4').cell.enabled, false);
      assert.equal(said(empty, 'LAND 0/4')[1], 'hold is empty', 'a reason stays on a narrow key');
    } finally {
      empty.teardown();
    }
  });

  it('caps a key with the live binding, and with none where it has no room or no key', async () => {
    const world = await squad([11], WIDE);
    try {
      world.chart.setBindings({
        ...ONE_HANDED_BINDINGS,
        engineOff: 'ArrowRight',
        noisemaker: '',
      });
      world.frame(1);
      assert.equal(said(world, 'PING')[0], 'Q');
      assert.equal(said(world, 'HOLD')[0], 'TAB');
      assert.equal(said(world, 'DRIVE OFF')[0], null, 'RIGHT ARROW has no room beside it');
      assert.equal(said(world, 'DECOY')[0], null, 'unbound');
      assert.equal(said(world, 'DECOY')[1], 'SIG 70 for 8 s', 'and still says what it does');
      // The study's NAV flies on the keyboard: a press there moves the camera.
      chartOf(world).navigating = true;
      world.frame(1);
      assert.equal(said(world, 'PING')[0], null);
    } finally {
      world.teardown();
    }
  });

  it('reads every order out in the hint line, with its key, at either width', async () => {
    for (const width of [NARROW, WIDE]) {
      const world = await squad([11], width);
      try {
        const chart = chartOf(world);
        chart.pointerOverWater = true;
        for (const cell of chart.barButtons.filter((each) => each.tab !== true)) {
          chart.pointerClient.x = cell.x + cell.w / 2;
          chart.pointerClient.y = cell.y + cell.h / 2;
          const hint = chart.hintEntry().text;
          if (cell.label === 'deselect') assert.equal(hint, 'Clear the selection');
          else if (cell.label === 'STOP') {
            assert.equal(hint, 'STOP: drop the plan, the route and the chase, and stand  ·  X key');
          } else assert.match(hint, / {2}· {2}[A-Z]+ key$/, `${cell.label}: ${hint}`);
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('fits every order’s hint on the screen at 200%, clause by clause', async () => {
    // §2: the line drops its last clause until it fits, so a hint is written in
    // clauses, and its first must stand alone in the narrowest window (§11).
    const kinds: Array<(unit: OwnUnit) => OwnUnit> = [
      (unit) => unit,
      (unit) => ({ ...unit, silentRunning: true }),
      (unit) => ({ ...unit, kind: UnitKind.Glider, engineOff: true }),
      (unit) => ({ ...unit, decoys: 3, hold: { used: 2, berths: 4 } }),
    ];
    const over: string[] = [];
    for (const width of [1280, 1440]) {
      for (const patch of kinds) {
        for (const id of [11, 13]) {
          const world = await squad([id], width, (unit) => (unit.id === id ? patch(unit) : unit));
          try {
            world.chart.setUiScale(2);
            const chart = chartOf(world);
            chart.pointerOverWater = true;
            world.frame(1);
            for (const cell of chart.barButtons.filter((each) => each.tab !== true)) {
              chart.pointerClient.x = (cell.x + cell.w / 2) * 2;
              chart.pointerClient.y = (cell.y + cell.h / 2) * 2;
              world.frame(1);
              const { selectionLabel: line } = chart;
              const said = chart.hintEntry().text.split('  ·  ')[0]!;
              assert.ok(line.text.startsWith(said), `${cell.label}: ${line.text}`);
              const past = line.x + line.width - width / 2;
              if (past > 0) over.push(`${width}: +${past.toFixed(0)} ${line.text}`);
            }
          } finally {
            world.teardown();
          }
        }
      }
    }
    assert.deepEqual([...new Set(over)], []);
  });

  it('names its page at the title’s right, and on the squad page what the orders go to', async () => {
    const twin: OwnUnit = { ...cannedSnapshot().units.find((u) => u.id === 11)!, id: 61 };
    for (const [ids, words] of [
      [[11], 'SQUAD · CORVETTE'],
      [[11, 61], 'SQUAD · 2 CORVETTE'],
      [[11, 12, 13], 'SQUAD · 3 HULLS'],
    ] as const) {
      const world = await squad([...ids], NARROW, undefined, Faction.Pelagia, [twin]);
      try {
        const chart = chartOf(world);
        const { commandPage: page } = chart;
        assert.equal(page.text, words);
        const slot = chart.consoleBlocks().commands;
        const title = chart.blockTitles.find((text) => text.visible && text.text === 'COMMANDS')!;
        assert.ok(page.x + page.width <= slot.x + slot.w - chart.kit.titleAt.x + 0.5);
        assert.ok(page.x >= title.x + title.width + 8, 'clear of the title');
      } finally {
        world.teardown();
      }
    }
    const world = await squad([], NARROW);
    try {
      const chart = chartOf(world);
      chart.activeTab = 'build';
      world.frame(1);
      assert.equal(chart.commandPage.text, 'BUILD');
      chart.activeTab = 'units';
      chart.activePage = StructureKind.Foundry;
      world.frame(1);
      assert.equal(chart.commandPage.text, 'FOUNDRY');
    } finally {
      world.teardown();
    }
  });

  it('keeps the grid’s shape: a cell no order fills is a faint well', async () => {
    const world = await squad([], WIDE);
    try {
      const chart = chartOf(world);
      chart.activeTab = 'build';
      world.frame(1);
      const filled = chart.barButtons.filter((cell) => cell.tab !== true).length;
      assert.ok(filled > 0 && filled < 12, `the premise: ${filled} orders`);
      const wells = chart.barGraphics.context.instructions.filter((instruction) => {
        const style = instruction.data.style as { color?: number; alpha?: number };
        return instruction.action === 'fill' && style.color === 0 && style.alpha === 0.12;
      });
      assert.equal(wells.length, 12 - filled);
    } finally {
      world.teardown();
    }
  });
});

describe('the production card on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Button = { x: number; y: number; w: number; h: number; label: string; hover?: string };
  type Chart = {
    selected: Set<number>;
    activeTab: string;
    activePage: StructureKind;
    pendingBuild: StructureKind | null;
    onSelectionChanged(): void;
    productionTexts: Text[];
    yardButtons: Button[];
    hudGraphics: Graphics;
    pressBarButton(x: number, y: number): boolean;
    consoleBlocks(): { y: number; h: number; production?: { x: number; w: number } };
  };
  type Yard = OwnStructure;
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
  /** Windows at which the block takes its three forms: 240, 456 and 616 units. */
  const [CODES, WORDS, COLUMN] = [1440, 1760, 1920];

  const bastion = (): Yard => cannedSnapshot().structures.find((st) => st.id === 21)!;
  const yard = (id: number, kind: StructureKind, patch: Partial<Yard> = {}): Yard => {
    const { rally: _rally, ...base } = bastion();
    return { ...base, id, kind, queue: [], queueProgress: 0, ...patch };
  };
  const [C, S, H] = [UnitKind.Corvette, UnitKind.LightScout, UnitKind.Harvester];

  async function production(
    yards: Yard[],
    width: number,
    patch: Partial<EchoSnapshot> = {},
    faction = Faction.Bathyarch
  ): Promise<Booted> {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    world.chart.applySnapshot({ ...cannedSnapshot(301), structures: yards, ...patch });
    world.frame(2);
    return world;
  }
  const visible = (world: Booted): Text[] =>
    chartOf(world).productionTexts.filter((text) => text.visible && text.text !== '');
  /** The words standing in row `row`, left to right along its upper line, then its lower. */
  const rowWords = (world: Booted, row: number): string[] => {
    const { y, production: slot } = chartOf(world).consoleBlocks();
    const top = y + 38 + row * 46;
    const edge = slot!.w >= 580 ? slot!.x + 382 : slot!.x + slot!.w;
    const mid = (text: Text) => text.y + text.height / 2;
    return visible(world)
      .filter((text) => text.x < edge && mid(text) > top && mid(text) < top + 44)
      .sort((a, b) => Number(mid(a) > top + 22) - Number(mid(b) > top + 22) || a.x - b.x)
      .map((text) => text.text.trim());
  };
  const column = (world: Booted): Record<string, string> => {
    const slot = chartOf(world).consoleBlocks().production!;
    const all = visible(world)
      .filter((text) => text.x >= slot.x + 398 && text.y > chartOf(world).consoleBlocks().y + 40)
      .sort((a, b) => a.y - b.y)
      .map((text) => text.text);
    return Object.fromEntries(
      Array.from({ length: all.length / 2 }, (_, i) => [all[i * 2]!, all[i * 2 + 1]!])
    );
  };

  it('says what each line does: a hull, a refit, nothing, or not yet a yard', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, { queue: [H, C, C], queueProgress: 0.5 }),
      yard(2, StructureKind.Foundry),
      yard(3, StructureKind.Slipway, {
        queue: [C],
        refit: { kind: RefitKind.Pressure, progress: 0.25 },
      }),
    ];
    const harvesterS = Math.ceil(statsFor(H).buildTimeS / 2);
    const refitS = Math.ceil(refitLineTimeS(RefitKind.Pressure, Faction.Bathyarch) * 0.75);
    const clock = (s: number) =>
      s <= 99 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const wide = await production(yards, COLUMN);
    try {
      const made = `${harvesterS}s`;
      assert.deepEqual(rowWords(wide, 0), [
        'BASTION',
        'building',
        'HARVESTER',
        made,
        'queue',
        'CORVETTE ×2',
      ]);
      assert.deepEqual(rowWords(wide, 1), ['FOUNDRY', 'idle', '—']);
      assert.deepEqual(rowWords(wide, 2), [
        'SLIPWAY',
        'fitting',
        'PRESSURE REFIT',
        clock(refitS),
        'queue',
        'CORVETTE',
      ]);
      assert.ok(visible(wide).some((text) => text.text === '2 YARDS RUNNING'));
    } finally {
      wide.teardown();
    }
    const narrow = await production(yards, CODES);
    try {
      assert.deepEqual(rowWords(narrow, 0), ['BASTION', UNIT_SHORT[H], `${harvesterS}s`, 'CRV ×2']);
      assert.equal(rowWords(narrow, 2)[0], 'SLIPWAY');
      assert.ok(!rowWords(narrow, 2).includes('idle'), 'a yard fitting a refit is not idle');
      assert.ok(visible(narrow).some((text) => text.text === '2 RUNNING'));
    } finally {
      narrow.teardown();
    }
    const site = [
      yard(1, StructureKind.Bastion),
      yard(2, StructureKind.Foundry, { buildProgress: 0.648 }),
    ];
    for (const [width, says] of [
      [COLUMN, 'under construction'],
      [CODES, 'going up'],
    ] as const) {
      const world = await production(site, width);
      try {
        assert.deepEqual(rowWords(world, 1), ['FOUNDRY', says, '64%']);
      } finally {
        world.teardown();
      }
    }
  });

  it('divides the time by a short draw, and says it in threat ink', async () => {
    const yards = [yard(1, StructureKind.Bastion, { queue: [H], queueProgress: 0 })];
    const total = statsFor(H).buildTimeS;
    for (const [satisfaction, ink, words] of [
      [1, DRESS.ink.text, `${total}s`],
      [0.5, UI.threat, `${total * 2}s`],
      [total / 98.5, UI.threat, '99s'],
      [total / 99.5, UI.threat, '1:40'],
    ] as const) {
      const world = await production(yards, COLUMN, {
        draw: { capacity: 3, demand: 6, satisfaction },
      });
      try {
        const time = visible(world).find((text) => text.text === words);
        assert.ok(time !== undefined, `${words} in ${rowWords(world, 0).join('|')}`);
        assert.equal(time.style.fill, ink);
      } finally {
        world.teardown();
      }
    }
  });

  it('prints a queue whole while it fits, then in codes, then counts the rest', async () => {
    const queue = (kinds: UnitKind[]) => [
      yard(1, StructureKind.Foundry, { queue: [H, ...kinds], queueProgress: 0.1 }),
    ];
    for (const [width, kinds, chips] of [
      [COLUMN, [C, UnitKind.Tender, C], ['CORVETTE ×2', 'TENDER']],
      [COLUMN, [C, S, C], ['CRV ×2', 'SCT']],
      [COLUMN, [C, S, UnitKind.Cruiser], ['CRV', 'SCT', 'CRZ']],
      [CODES, [C, S, C], ['CRV ×2', 'SCT']],
      // Hulls, not classes: two scouts and a cruiser are the three left out.
      [CODES, [C, S, UnitKind.Cruiser, S, C], ['CRV ×2', '+3']],
    ] as const) {
      const world = await production(queue([...kinds]), width);
      try {
        const words = rowWords(world, 0);
        assert.deepEqual(words.slice(-chips.length), [...chips], words.join('|'));
      } finally {
        world.teardown();
      }
    }
  });

  it('counts the yards past its rows in the last one, and a press takes each in turn', async () => {
    const yards = [
      yard(1, StructureKind.Bastion),
      yard(9, StructureKind.Slipway, { queue: [C], queueProgress: 0.5 }),
      yard(4, StructureKind.Foundry, { queue: [H], queueProgress: 0 }),
      yard(5, StructureKind.Foundry),
      yard(6, StructureKind.Foundry, { buildProgress: 0.2 }),
    ];
    const world = await production(yards, COLUMN);
    try {
      assert.equal(rowWords(world, 0)[0], 'BASTION');
      assert.equal(rowWords(world, 1)[0], 'FOUNDRY');
      const soonest = `${Math.ceil(statsFor(C).buildTimeS / 2)}s`;
      assert.deepEqual(rowWords(world, 2), [
        '+3 YARDS',
        soonest,
        '1 running, 1 idle, 1 under construction',
      ]);
      const chart = chartOf(world);
      const last = chart.yardButtons.at(-1)!;
      const taken = [0, 1, 2, 3].map(() => {
        chart.pressBarButton(last.x + 20, last.y + 20);
        return [...chart.selected];
      });
      assert.deepEqual(taken, [[5], [6], [9], [5]], 'round the rest in turn');
    } finally {
      world.teardown();
    }
  });

  it('lists what is not built while a row is spare and the mission lets the player build', async () => {
    const world = await production([yard(1, StructureKind.Bastion)], CODES);
    try {
      assert.deepEqual(rowWords(world, 1), ['FOUNDRY', 'not built']);
      assert.deepEqual(rowWords(world, 2), ['SLIPWAY', 'not built']);
      assert.equal(chartOf(world).yardButtons.length, 1, 'what is not built is no control');
      world.chart.setMissionLocks([{ ability: 'construction', reason: 'withheld' }]);
      world.frame(1);
      assert.deepEqual(rowWords(world, 1), []);
      assert.deepEqual(rowWords(world, 0), ['BASTION', 'withheld', '—'], 'and is not idle');
      assert.doesNotMatch(chartOf(world).yardButtons[0]!.hover!, /page/);
    } finally {
      world.teardown();
    }
    const none = await production([], COLUMN);
    try {
      none.chart.setMissionLocks([{ ability: 'construction', reason: 'withheld' }]);
      none.frame(1);
      assert.deepEqual(rowWords(none, 0), ['NO YARD']);
      assert.deepEqual(column(none), {}, 'and nothing that could not move');
      assert.ok(!visible(none).some((text) => / RUNNING$/.test(text.text)), 'nor a count');
    } finally {
      none.teardown();
    }
  });

  it('selects a yard from its row, which opens the yard’s page, and says so', async () => {
    const world = await production(
      [yard(1, StructureKind.Bastion), yard(2, StructureKind.Foundry)],
      CODES
    );
    try {
      const chart = chartOf(world);
      const row = chart.yardButtons.find((each) => each.label === 'FOUNDRY')!;
      assert.ok(Math.min(row.w, row.h) >= 44);
      assert.match(row.hover!, /^FOUNDRY: press to select it and open its page/);
      assert.ok(chart.pressBarButton(row.x + row.w / 2, row.y + row.h / 2));
      assert.deepEqual([...chart.selected], [2]);
      assert.equal(chart.activeTab, 'units');
      assert.equal(chart.activePage, StructureKind.Foundry);
      // A placement armed holds the card on its CANCEL key, so the press drops it.
      chart.pendingBuild = StructureKind.Refinery;
      world.frame(1);
      const bastion = chart.yardButtons.find((each) => each.label === 'BASTION')!;
      chart.pressBarButton(bastion.x + 20, bastion.y + 20);
      world.frame(1);
      assert.equal(chart.pendingBuild, null);
      assert.ok(
        barNames(world).some((text) => text.text === UNIT_SHORT[H]),
        'its page is open'
      );
      world.app.resize(1100, 720);
      world.frame(1);
      assert.equal(chart.consoleBlocks().production, undefined);
      assert.deepEqual(chart.yardButtons, [], 'a dropped block takes its controls with it');
    } finally {
      world.teardown();
    }
  });

  it('says what production runs on, where the block has room for the column', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, { queue: [H, H], rally: { x: 600, y: 1600 } }),
      yard(2, StructureKind.Foundry, { x: 600, y: 600, rally: { x: 1600, y: 600 } }),
      yard(3, StructureKind.Slipway),
    ];
    const world = await production(yards, COLUMN, { crystal: 1240 });
    try {
      assert.deepEqual(column(world), {
        BERTHS: '4 / 12 — 2 queued',
        DRAW: '40 / 34 covered',
        CRYSTAL: '1,240 banked',
        RALLY: '2 of 3 yards',
      });
      for (const [id, words] of [
        [1, '1,000 m at 180°'],
        [2, '1,000 m at 090°'],
        [3, 'none set'],
      ] as const) {
        chartOf(world).selected.clear();
        chartOf(world).selected.add(id);
        world.frame(1);
        assert.equal(column(world).RALLY, words, `yard ${id}`);
      }
      // Two yards in hand: the one selected last, whose page is the one open (§9).
      for (const [ids, words, page] of [
        [[1, 2], '1,000 m at 090°', StructureKind.Foundry],
        [[2, 1], '1,000 m at 180°', StructureKind.Bastion],
      ] as const) {
        const chart = chartOf(world);
        chart.selected.clear();
        for (const id of ids) chart.selected.add(id);
        chart.onSelectionChanged();
        world.frame(1);
        assert.equal(chart.activePage, page);
        assert.equal(column(world).RALLY, words, `yards ${ids}`);
      }
      world.chart.applySnapshot({
        ...cannedSnapshot(400),
        structures: yards,
        berths: { used: 12, granted: 12 },
        draw: { capacity: 4, demand: 6, satisfaction: 4 / 6 },
        crystal: 0,
      });
      world.frame(1);
      const short = column(world);
      assert.equal(short.BERTHS, '12 / 12 — full');
      assert.equal(short.DRAW, '4 / 6 short, lines at 67%');
      assert.equal(short.CRYSTAL, 'none banked');
    } finally {
      world.teardown();
    }
    const middle = await production(yards, WORDS);
    try {
      const slot = chartOf(middle).consoleBlocks().production!;
      assert.ok(slot.w >= 392 && slot.w < 580, `${slot.w}`);
      assert.ok(!visible(middle).some((text) => text.text === 'BERTHS'));
      assert.ok(rowWords(middle, 0).includes('building'), 'and still reads in words');
    } finally {
      middle.teardown();
    }
  });

  it('reads the same words in every navy, each inside its row and clear of the next', async () => {
    const yards = [
      yard(1, StructureKind.Bastion, {
        queue: [UnitKind.AbyssalSubmersible, C, C, S],
        queueProgress: 0.1,
      }),
      yard(2, StructureKind.Foundry, { refit: { kind: RefitKind.Magazine, progress: 0 } }),
      yard(3, StructureKind.Slipway, { buildProgress: 0.5 }),
    ];
    for (const width of [CODES, WORDS, COLUMN]) {
      const seen = new Set<string>();
      for (const faction of NAVIES) {
        const draw = { capacity: 4, demand: 60, satisfaction: 0.07 };
        const world = await production(yards, width, { draw }, faction);
        try {
          const slot = chartOf(world).consoleBlocks().production!;
          const texts = visible(world);
          for (const text of texts) {
            assert.ok(text.x >= slot.x + 10, `${text.text} at ${width}`);
            assert.ok(text.x + text.width <= slot.x + slot.w - 9, `${text.text} at ${width}`);
            for (const other of texts) {
              if (other === text || Math.abs(other.y - text.y) > 6) continue;
              const apart =
                other.x >= text.x + text.width - 1 || text.x >= other.x + other.width - 1;
              assert.ok(apart, `${text.text} over ${other.text} at ${width}`);
            }
          }
          // A refit's line time is its navy's own (docs/systems-progression.md §2).
          const words = [0, 1, 2].map((row) => rowWords(world, row).join('|')).join('\n');
          seen.add(words.replace(/\d+:\d\d/g, 'm:ss'));
        } finally {
          world.teardown();
        }
      }
      assert.equal(seen.size, 1, [...seen].join('\n--\n'));
    }
  });
});

describe('the refits on the Slipway’s page (#1785)', () => {
  /**
   * docs/systems-progression.md §2, the Order's row: "standard on the line —
   * except the one below". So one navy's five cells go to two yards — its
   * Pressure Refit struck at the Bastion, the other four on a Slipway's line —
   * and a refit already running on one line is greyed on every other.
   */
  it('sends each refit to the yard its navy buys it at, and greys one already on a line', async () => {
    type Cell = { label: string; enabled: boolean; refusal?: string };
    const world = await boot();
    try {
      world.chart.setIdentity(0, Faction.Hadron);
      world.conn.setIdentity(0, Faction.Hadron);
      const snapshot = cannedSnapshot();
      snapshot.nodules = 5000;
      snapshot.crystal = 500;
      const bastion = snapshot.structures.find((s) => s.kind === StructureKind.Bastion)!;
      const slipway = {
        ...bastion,
        id: 51,
        kind: StructureKind.Slipway,
        y: bastion.y + 800,
        queue: [],
        queueProgress: 0,
      };
      delete (slipway as { rally?: unknown }).rally;
      snapshot.structures.push(slipway);
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      // A page opens by selection (docs/ui-ux.md §9).
      selectHull(world, slipway);

      const cells = (): Cell[] => (world.chart as unknown as { barButtons: Cell[] }).barButtons;
      const cell = (short: string): Cell => {
        const found = cells().find((c) => c.label === short);
        assert.ok(found !== undefined, `${short} is not on the Slipway's page`);
        return found;
      };
      const press = (short: string): unknown[][] => {
        world.log.calls.length = 0;
        const at = barLabel(world, cell(short).label);
        world.app.canvas.dispatch('pointerdown', {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
        world.frame(1);
        return world.log.calls.filter((c) => c.name === 'onRefit').map((c) => c.args);
      };

      assert.deepEqual(
        press('PRS'),
        [[bastion.id, RefitKind.Pressure]],
        'the chord, at the Bastion'
      );
      const LINE: Array<[string, RefitKind]> = [
        ['PLT', RefitKind.Plate],
        ['DRV', RefitKind.Drive],
        ['MAG', RefitKind.Magazine],
        ['HLD', RefitKind.Hold],
      ];
      for (const [short, kind] of LINE) {
        assert.deepEqual(press(short), [[slipway.id, kind]], `${short}, on the Slipway's line`);
      }

      // A second yard running the Plate: one copy a navy, so PLT greys on the
      // free yard too, with the reason, and the other refits do not.
      snapshot.structures.push({
        ...slipway,
        id: 52,
        x: slipway.x + 600,
        refit: { kind: RefitKind.Plate, progress: 0.3 },
      });
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      assert.equal(cell('PLT').enabled, false, 'the Plate is already on a line');
      assert.equal(
        cell('PLT').refusal,
        'Plate Refit: already on a line — a refit is fleet-wide and bought once'
      );
      assert.equal(cell('DRV').enabled, true, 'and the Drive is still for sale on the free yard');
    } finally {
      world.teardown();
    }
  });
});

describe('the tab row and MENU on the glass (docs/ui-ux.md §12.5, #2182)', () => {
  type Rect = { x: number; y: number; w: number; h: number };
  type Button = Rect & {
    label: string;
    tab?: boolean;
    menu?: boolean;
    active: boolean;
    hover?: string;
  };
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    activeTab: string;
    activePage: StructureKind;
    pendingBuild: StructureKind | null;
    pendingAttackMove: boolean;
    navigating: boolean;
    marquee: object | null;
    barButtons: Button[];
    barTexts: Text[];
    barCapTexts: Text[];
    barGraphics: Graphics;
    glass: object | null;
    selectionLabel: Text;
    pointerOverWater: boolean;
    pointerClient: { x: number; y: number };
    pressBarButton(x: number, y: number): boolean;
    kit: { inset: number };
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
  /** Every tab at once: a Bastion and a hull in hand (§9). */
  const ALL = ['BUILD', 'FOUNDRY', 'SLIPWAY', 'BASTION', 'SQUAD'];

  async function match(width: number, faction = Faction.Bathyarch, five = false, study = false) {
    const world = await boot({ width, controlsStudy: study });
    world.chart.setIdentity(0, faction);
    world.chart.applySnapshot(cannedSnapshot(301));
    const chart = chartOf(world);
    if (five) {
      chart.selected.add(21);
      chart.onSelectionChanged();
    }
    chart.selected.add(11);
    chart.onSelectionChanged();
    chart.activeTab = 'squad';
    world.frame(2);
    return world;
  }
  /** The row as drawn: each tab with its word, and MENU with its word and its cap. */
  const row = (world: Booted) => {
    const chart = chartOf(world);
    const drawn = chart.barButtons.map((button, i) => ({
      button,
      word: chart.barTexts[i]!,
      cap: chart.barCapTexts[i]!,
    }));
    return {
      tabs: drawn.filter(({ button }) => button.tab === true && button.menu !== true),
      menu: drawn.find(({ button }) => button.menu === true)!,
    };
  };
  /** Rests the pointer on MENU and returns the hint line as drawn. */
  const hintOnMenu = (world: Booted): Text => {
    const chart = chartOf(world);
    const { x, y, w, h } = row(world).menu.button;
    chart.pointerOverWater = true;
    chart.pointerClient.x = x + w / 2;
    chart.pointerClient.y = y + h / 2;
    world.frame(1);
    return chart.selectionLabel;
  };
  /** Runs `body` with every glyph `factor` of the shim's 0.55 em wide. */
  const inFace = async (factor: number, body: () => Promise<void>): Promise<void> => {
    const measure = CanvasTextMetrics.measureText.bind(CanvasTextMetrics);
    const face = mock.method(CanvasTextMetrics, 'measureText', (...args: unknown[]) => {
      const metrics = (measure as (...a: unknown[]) => CanvasTextMetrics)(...args);
      return Object.assign(Object.create(metrics), { width: metrics.width * factor });
    });
    try {
      await body();
    } finally {
      face.mock.restore();
    }
  };
  const fills = (world: Booted) =>
    chartOf(world)
      .barGraphics.context.instructions.filter((each) => each.action === 'fill')
      .map((each) => each.data.style as { color?: number; alpha?: number });

  it('stands the frames’ two capsules, and the control is the whole of each', async () => {
    const world = await match(1920);
    try {
      const panes: Array<Rect & { key: string; round?: boolean }> = [];
      const chart = chartOf(world);
      chart.glass = {
        host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
        sync: (_dress: unknown, rects: typeof panes) => panes.splice(0, panes.length, ...rects),
        dispose: () => {},
      };
      world.frame(1);
      const y = 720 - CONSOLE_HEIGHT;
      const { tabs, menu } = row(world);
      assert.deepEqual(
        tabs.map(({ button }) => [button.label, button.x, button.y, button.w, button.h]),
        ['BUILD', 'FOUNDRY', 'SLIPWAY', 'SQUAD'].map((label, i) => [label, 12 + i * 88, y, 86, 44])
      );
      const rect = ({ x, y, w, h }: Rect) => [x, y, w, h];
      assert.deepEqual(rect(menu.button), [1920 - 148, y, 140, 44]);
      const pane = (key: string) => panes.find((each) => each.key === key)!;
      assert.deepEqual(rect(pane('tabs')), [8, y, 360, 44]);
      assert.deepEqual(rect(pane('menu')), rect(menu.button));
      assert.ok(pane('tabs').round === true && pane('menu').round === true);
      // Its far corners open the menu too.
      const before = world.log.names().filter((name) => name === 'onOpenMenu').length;
      chart.pressBarButton(menu.button.x + 2, y + 2);
      chart.pressBarButton(menu.button.x + 138, y + 42);
      const after = world.log.names().filter((name) => name === 'onOpenMenu').length;
      assert.equal(after - before, 2);
      chart.glass = null;
    } finally {
      world.teardown();
    }
  });

  it('sets each word as the frames do, and lights the page on show in no ink', async () => {
    for (const [faction, size] of [
      [Faction.Bathyarch, 13],
      [Faction.Pelagia, 12],
      [Faction.Directorate, 13],
      [Faction.Hadron, 12],
    ] as const) {
      const world = await match(1920, faction);
      try {
        const { tabs, menu } = row(world);
        for (const { button, word } of tabs) {
          assert.equal(word.style.fontFamily, DRESS.fontDisplay, button.label);
          assert.equal(word.style.fontWeight, DRESS.displayWeight);
          assert.equal(word.style.fontSize, size);
          assert.equal(word.style.fill, button.active ? CHROME.text : CHROME.textDim);
          assert.ok(!word.style.dropShadow, 'a place is not lit');
          const [left, right] = [word.x - button.x, button.x + button.w - word.x - word.width];
          assert.ok(Math.abs(left - right) <= 1, `${button.label}: ${left} and ${right}`);
        }
        assert.deepEqual(
          tabs.filter(({ button }) => button.active).map(({ button }) => button.label),
          ['SQUAD']
        );
        const pills = fills(world).filter((f) => f.color === 0xffffff && f.alpha === 0.13);
        assert.equal(pills.length, 1, 'one white pill, under the page on show');
        const lines = chartOf(world).barGraphics.context.instructions.filter((each) => {
          const style = each.data.style as { color?: number; alpha?: number };
          return each.action === 'stroke' && style.color === 0xffffff && style.alpha === 0.55;
        });
        assert.equal(lines.length, 1, 'and one white line along its top');
        assert.equal(menu.word.text, 'MENU');
        assert.equal(menu.word.style.fontFamily, DRESS.fontBody);
        assert.deepEqual([menu.word.style.fontSize, menu.word.style.fontWeight], [14, '600']);
        assert.equal(menu.word.style.fill, CHROME.text);
        assert.equal(menu.word.x, menu.button.x + 38, 'clear of its three lines');
        assert.equal(menu.cap.text, 'ESC');
        assert.equal(menu.cap.style.fontFamily, DRESS.fontData);
        assert.equal(menu.cap.style.fill, CHROME.textDim);
        assert.ok(menu.word.x + menu.word.width < menu.cap.x - 6, 'and of its cap');
        assert.equal(menu.cap.x + Math.ceil(menu.cap.width) + 6, menu.button.x + 140 - 14);
      } finally {
        world.teardown();
      }
    }
  });

  it('gives up MENU’s cap, then the tabs’ width, and keeps every word off the rim', async () => {
    /** Off its tab's sides, and off the band at the capsule's ends. */
    const keepsClear = (world: Booted, where: string): void => {
      const { tabs } = row(world);
      tabs.forEach(({ button, word }, i) => {
        const clear = i === 0 || i === tabs.length - 1 ? 6 : 2;
        assert.ok(word.width <= button.w - 2 * clear, `${where}: ${button.label}`);
        assert.ok(word.x >= button.x + clear, `${where}: ${button.label}`);
      });
    };
    // 0.935 em a glyph, over the widest word of any navy, the Knights' FOUNDRY at 0.923.
    await inFace(1.7, async () => {
      for (const faction of NAVIES) {
        const world = await match(1280, faction, true);
        try {
          let last = 0;
          for (const width of [360, 420, 480, 540, 569, 570, 578, 611, 612, 900]) {
            world.app.resize(width, 720);
            world.frame(1);
            const { tabs, menu } = row(world);
            assert.deepEqual(
              tabs.map(({ button }) => button.label),
              ALL
            );
            const where = `at ${width}`;
            const full = width >= 612;
            assert.equal(menu.button.w, full ? 140 : 98, where);
            assert.equal(menu.cap.visible, full, where);
            assert.equal(menu.button.x + menu.button.w, width - 8, where);
            // 88 units a tab down to 570, and evenly under it.
            const pitch = Math.min(88, Math.floor((width - 130) / 5));
            tabs.forEach(({ button }, i) =>
              assert.deepEqual([button.x, button.w], [12 + i * pitch, pitch - 2], where)
            );
            assert.ok(pitch - 2 >= 44, `${where}: a tab under §11's floor`);
            const end = 8 + 5 * pitch + 8;
            assert.ok(end + 8 <= menu.button.x, `${where}: the capsules touch`);
            const sizes = new Set(tabs.map(({ word }) => word.style.fontSize));
            assert.equal(sizes.size, 1, `${where}: one row, one size`);
            const [size] = sizes;
            assert.ok(Number(size) >= last, `${where}: a wider row set its words smaller`);
            last = Number(size);
            // The console's own blocks need 578 units (`BLOCK_W`).
            if (width >= 578) {
              assert.ok(last > 9, `${where}: a word at the floor`);
              keepsClear(world, where);
            }
          }
        } finally {
          world.teardown();
        }
      }
    });
    // In the shim's own face the words fit further down, and the row's ends count.
    for (const faction of NAVIES) {
      const world = await match(1280, faction, true);
      try {
        for (const width of [570, 540, 480]) {
          world.app.resize(width, 720);
          world.frame(1);
          keepsClear(world, `five tabs at ${width}`);
        }
        // Nothing in hand, so a long word ends the row, where the rim bends.
        const chart = chartOf(world);
        chart.selected.clear();
        chart.onSelectionChanged();
        chart.activePage = StructureKind.Foundry;
        // Narrowing, so a size kept from the wider row would show.
        for (const width of [360, 330, 324, 318]) {
          world.app.resize(width, 720);
          world.frame(1);
          assert.equal(row(world).tabs.at(-1)!.button.label, 'SLIPWAY');
          keepsClear(world, `three tabs at ${width}`);
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('holds MENU whole while the tabs that stand leave it room', async () => {
    for (const [tabs, whole] of [
      [5, 612],
      [4, 524],
      [3, 436],
    ] as const) {
      const world = await match(1280, Faction.Bathyarch, tabs === 5);
      try {
        const chart = chartOf(world);
        if (tabs === 3) {
          chart.selected.clear();
          chart.onSelectionChanged();
        }
        for (const [width, w] of [
          [whole, 140],
          [whole - 1, 98],
        ] as const) {
          world.app.resize(width, 720);
          world.frame(1);
          assert.equal(row(world).tabs.length, tabs);
          assert.equal(row(world).menu.button.w, w, `${tabs} tabs at ${width}`);
        }
      } finally {
        world.teardown();
      }
    }
  });

  it('names Esc in the drawn hint wherever a narrow window took MENU’s cap', async () => {
    // 0.616 em a glyph, over the widest data face, Space Mono at 0.612.
    await inFace(1.12, async () => {
      for (const faction of NAVIES) {
        const world = await match(1280, faction, true);
        try {
          for (const width of [420, 480, 540, 578, 611, 612, 740, 1280]) {
            world.app.resize(width, 720);
            world.frame(1);
            const line = hintOnMenu(world);
            assert.ok(line.text.startsWith('MENU  ·  ESC key'), `at ${width}: ${line.text}`);
            const end = line.x + line.width;
            assert.ok(end <= width - 12, `at ${width}: ${end} px, off the screen`);
          }
        } finally {
          world.teardown();
        }
      }
    });
  });

  it('wears ESC exactly while Esc opens the menu, and moves nothing when it does not', async () => {
    const states: Array<[string, boolean, (world: Booted) => void]> = [
      ['nothing pending', true, () => {}],
      ['a placement', false, (w) => (chartOf(w).pendingBuild = StructureKind.Foundry)],
      ['an attack-move', false, (w) => (chartOf(w).pendingAttackMove = true)],
      ['a destination', false, (w) => w.chart.armDestination()],
      ['NAV', false, (w) => w.chart.toggleNavigation()],
    ];
    for (const [what, opens, arm] of states) {
      const world = await match(1920, Faction.Bathyarch, false, true);
      try {
        const rest = row(world).menu;
        const at = [rest.button.x, rest.button.w, rest.word.x];
        arm(world);
        world.frame(1);
        const { menu } = row(world);
        assert.equal(menu.cap.visible, opens, what);
        assert.deepEqual([menu.button.x, menu.button.w, menu.word.x], at, what);
        // The hint line names the key on the same terms.
        const does = 'settings and controls  ·  the way out of the match';
        const says = opens ? `MENU  ·  ESC key  ·  ${does}` : `MENU  ·  ${does}`;
        assert.equal(hintOnMenu(world).text, says, what);
        dispatchWindow('keydown', { code: 'Escape', preventDefault: () => {} });
        assert.equal(world.log.names().includes('onOpenMenu'), opens, `${what}: the key itself`);
        // Let go, the next press opens it, and the cap is back to say so.
        world.frame(1);
        assert.equal(row(world).menu.cap.visible, true, `${what}, let go`);
      } finally {
        world.teardown();
      }
    }
  });

  it('keeps the cap through a selection box, and one tab where there is no economy', async () => {
    const world = await match(1920);
    try {
      const chart = chartOf(world);
      chart.marquee = { x0: 10, y0: 10, x1: 90, y1: 90 };
      world.frame(1);
      assert.equal(row(world).menu.cap.visible, true);
      chart.marquee = null;
      world.chart.setMissionLocks([{ ability: 'construction', reason: 'withheld' }]);
      world.frame(1);
      const { tabs } = row(world);
      assert.deepEqual(
        tabs.map(({ button }) => [button.label, button.x, button.w]),
        [['SQUAD', 12, 86]]
      );
    } finally {
      world.teardown();
    }
  });
});

describe("the depth ladder's marks (docs/ui-ux.md §12.5, #2182)", () => {
  type Rect = { x: number; y: number; w: number; h: number };
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    ladderNames: Record<'lid' | 'shelf' | 'mid' | 'abyss' | 'duct', Text>;
    orderedDepth: Text;
    ribbonReadout: Text;
    readoutCapsule: Rect | null;
    ribbonGraphics: Graphics;
    glass: object | null;
  };
  type Staged = { id: number; depth: number; depthOrder?: number; pressureRating?: number };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const NAVIES = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];

  /** The canned match as `faction`, the staged hulls in hand at their depths. */
  async function match(hulls: Staged[], faction = Faction.Directorate, height = 1080) {
    const world = await boot({ width: 1920 });
    world.app.resize(1920, height);
    world.chart.setIdentity(0, faction);
    stage(world, hulls);
    world.frame(2);
    return world;
  }
  let tick = 301;
  function stage(world: Booted, hulls: Staged[]): void {
    const base = cannedSnapshot(tick++);
    world.chart.applySnapshot({
      ...base,
      units: base.units.map((unit) => ({
        ...unit,
        pressureRating: 3,
        ...hulls.find(({ id }) => id === unit.id),
      })),
    });
    const chart = chartOf(world);
    chart.selected.clear();
    for (const { id } of hulls) chart.selected.add(id);
    chart.onSelectionChanged();
  }

  type Drawn = { how: string; color: number; alpha: number; width: number; steps: Step[] };
  type Step = { action: string; data: number[] };
  /** What the ladder's layer holds, in the order it is painted. */
  const drawn = (world: Booted): Drawn[] =>
    chartOf(world).ribbonGraphics.context.instructions.map((each) => {
      const { style, path } = each.data as unknown as {
        style: { color: number; alpha: number; width?: number };
        path: GraphicsPath;
      };
      return {
        how: each.action,
        color: style.color,
        alpha: style.alpha,
        width: style.width ?? 0,
        // A fill's own shapes: Pixi opens each path at the last one's end.
        steps: (path.instructions as unknown as Step[]).filter(
          ({ action }) => each.action === 'stroke' || action !== 'moveTo'
        ),
      };
    });
  /** The circles of radius `r`, filled or stroked, with where each falls in the painting. */
  const circles = (world: Booted, how: string, r: number) =>
    drawn(world).flatMap(({ how: did, color, alpha, width, steps }, at) =>
      did !== how
        ? []
        : steps
            .filter(({ action, data }) => action === 'circle' && data[2] === r)
            .map(({ data }) => ({ x: data[0]!, y: data[1]!, color, alpha, width, at }))
    );
  /** The tube at 1,920 by `height`, from the doc's own numbers. */
  const depthAt = (m: number, height = 1080): number => {
    const top = 74 + 14;
    const foot = height - 246 - 62 - 8 - 14;
    return top + ((foot - top) * m) / 3000;
  };
  const near = (a: number, b: number, by = 1e-6): boolean => Math.abs(a - b) <= by;
  const middle = (text: Text): number => text.y + text.height / 2;

  it("draws the frames' own case in all four navies", async () => {
    for (const faction of NAVIES) {
      const world = await match([{ id: 11, depth: 1140, depthOrder: 1200 }], faction);
      try {
        const chart = chartOf(world);
        const who = DRESS.name;
        const dots = circles(world, 'fill', 3.5);
        assert.equal(dots.length, 1, `${who}: one dot`);
        assert.ok(near(dots[0]!.y, depthAt(1140)) && dots[0]!.x === 23, `${who}: at its depth`);
        assert.equal(dots[0]!.color, UI.friendly);
        const rings = circles(world, 'stroke', 8.5).filter(({ width }) => width === 2);
        assert.equal(rings.length, 1, `${who}: one ring round it`);
        assert.ok(near(rings[0]!.y, depthAt(1140)) && rings[0]!.color === UI.friendly);
        assert.equal(circles(world, 'stroke', 8.5).length, 3, `${who}: and its light, twice`);

        // Its order: nine dashes round the depth ordered, and that depth
        // beside them, 12 under their middle.
        const order = drawn(world).filter(({ how, width }) => how === 'stroke' && width === 1.3);
        const arcs = order.flatMap(({ steps }) => steps.filter(({ action }) => action === 'arc'));
        assert.equal(arcs.length, 9, `${who}: a dashed ring`);
        for (const { data } of arcs) {
          assert.ok(data[0] === 23 && near(data[1]!, depthAt(1200)) && data[2] === 8);
        }
        assert.deepEqual([order[0]!.color, order[0]!.alpha], [UI.friendly, 0.9]);
        const figure = chart.orderedDepth;
        assert.ok(figure.visible);
        assert.equal(figure.text, '\u2192 1,200 m');
        assert.equal(figure.style.fill, UI.friendly);
        assert.equal(figure.style.fontFamily, DRESS.fontData, `${who}: in its data face`);
        assert.equal(figure.style.fontSize, 12);
        assert.equal(figure.x, 44);
        assert.ok(near(middle(figure), depthAt(1200) + 12, 0.5), `${who}: under its ring`);
      } finally {
        world.teardown();
      }
    }
  });

  it('shows every hull in hand, and a crushed one over the rest', async () => {
    const world = await match([
      { id: 11, depth: 900, depthOrder: 1700 },
      // Rated to 1,800 m, and under it: the water is crushing this one.
      { id: 12, depth: 2300, pressureRating: 2 },
      { id: 13, depth: 1000, depthOrder: 600 },
    ]);
    try {
      const chart = chartOf(world);
      const rings = circles(world, 'stroke', 8.5).filter(({ width }) => width === 2);
      const dots = circles(world, 'fill', 3.5);
      assert.deepEqual(
        dots.map(({ y }) => Math.round(y)),
        [900, 1000, 2300].map((m) => Math.round(depthAt(m))),
        'a dot for each, the crushed hull painted last'
      );
      assert.deepEqual(
        dots.map(({ color }) => color),
        [UI.friendly, UI.friendly, UI.threat]
      );
      assert.deepEqual(
        rings.map(({ color }) => color),
        [UI.friendly, UI.friendly, UI.threat]
      );
      assert.ok(
        Math.min(...dots.map(({ at }) => at)) > Math.max(...rings.map(({ at }) => at)),
        'every dot over every ring'
      );
      // The light is the lead hull's alone, whose depth the readout gives.
      const light = circles(world, 'stroke', 8.5).filter(({ width }) => width > 2);
      assert.equal(light.length, 2);
      for (const { y, color } of light)
        assert.ok(near(y, depthAt(900)) && color === UI.friendly, 'round the lead');
      assert.match(chart.ribbonReadout.text, /^900 m/, 'the premise: the lead is the readout');

      // Two orders, two dashed rings, a hairline to each and one figure.
      const strokes = drawn(world).filter(({ how, width }) => how === 'stroke' && width === 1.3);
      assert.deepEqual(
        strokes.map(({ steps }) =>
          Math.round(steps.find(({ action }) => action === 'arc')!.data[1]!)
        ),
        [1700, 600].map((m) => Math.round(depthAt(m)))
      );
      const ways = drawn(world).filter(({ how, alpha }) => how === 'fill' && alpha === 0.45);
      assert.equal(ways.length, 2, 'a hairline to each');
      for (const { steps } of ways) {
        const [x, y, w, h] = steps.find(({ action }) => action === 'rect')!.data;
        assert.deepEqual([x, w], [22.5, 1]);
        assert.ok(h! > 0);
        const ends = [depthAt(600) + 8, depthAt(1000) - 8.5, depthAt(900) + 8.5, depthAt(1700) - 8];
        assert.ok(
          (y! > ends[0]! && y! + h! < ends[1]!) || (y! > ends[2]! && y! + h! < ends[3]!),
          `${y} to ${y! + h!}: from ring to ring`
        );
      }
      assert.equal(chart.orderedDepth.text, '\u2192 1,700 m', "the first hull's that has one");
      stage(world, [
        { id: 11, depth: 900 },
        { id: 13, depth: 900, depthOrder: 600 },
      ]);
      world.frame(1);
      assert.equal(chart.orderedDepth.text, '\u2192 600 m');
      stage(world, [{ id: 11, depth: 900 }]);
      world.frame(1);
      assert.equal(chart.orderedDepth.visible, false, 'no order, no figure');
    } finally {
      world.teardown();
    }
  });

  it('lights the lead in the threat ink while the water crushes it', async () => {
    const world = await match([{ id: 11, depth: 2300, pressureRating: 2 }]);
    try {
      for (const { color } of circles(world, 'stroke', 8.5)) assert.equal(color, UI.threat);
    } finally {
      world.teardown();
    }
  });

  it('gives each band its water, and hatches the Lid and the duct', async () => {
    const world = await match([{ id: 11, depth: 700 }]);
    try {
      const fills = drawn(world).filter(({ how, steps }) => how === 'fill' && steps[0]);
      const span = (steps: Step[]): [number, number] => {
        const points = steps.find(({ action }) => action === 'poly')!.data[0] as unknown;
        const ys = (points as number[]).filter((_, i) => i % 2 === 1);
        return [Math.min(...ys), Math.max(...ys)];
      };
      const waters = [
        [UI.threat, 0.1, 0, 150],
        [0x4696aa, 0.42, 150, 400],
        [0x28608c, 0.46, 400, 1800],
        [0x162c56, 0.6, 1800, 3000],
      ] as const;
      for (const [color, alpha, from, to] of waters) {
        const water = fills.filter((each) => each.color === color && each.alpha === alpha);
        assert.equal(water.length, 1, `${from} m`);
        const [y0, y1] = span(water[0]!.steps);
        assert.ok(near(y0, depthAt(from)) && near(y1, depthAt(to)), `${from} to ${to} m`);
      }
      // The bounds, 4 past the tube each side.
      const bounds = fills.find(({ color, alpha }) => color === CHROME.frame && alpha === 0.65)!;
      assert.deepEqual(
        bounds.steps.map(({ data }) => [data[0], Math.round(data[1]! + 0.5), data[2]]),
        [150, 400, 1800].map((m) => [13, Math.round(depthAt(m)), 20])
      );

      const stripes = (width: number) =>
        drawn(world)
          .filter((each) => each.how === 'stroke' && each.width === width)
          .map(({ color, alpha, steps }) => {
            const ends = steps.map(({ data }) => data as [number, number]);
            const ys = ends.map(([, y]) => y);
            const fall = Math.sign(ends[1]![1] - ends[0]![1]);
            return { color, alpha, fall, from: Math.min(...ys), to: Math.max(...ys) };
          });
      const [lid] = stripes(1.8);
      assert.deepEqual([lid!.color, lid!.alpha, lid!.fall], [UI.threat, 0.85, -1], 'the Lid');
      assert.ok(lid!.from >= depthAt(0) && lid!.to <= depthAt(150) + 1e-6);
      const duct = stripes(1.4);
      assert.equal(duct.length, 2, 'the duct, in two halves round its line');
      for (const { color, alpha, fall } of duct)
        assert.deepEqual([color, alpha, fall], [CHROME.tells, 0.9, 1], 'the other way');
      assert.ok(duct[0]!.from >= depthAt(1100) - 1e-6 && duct[1]!.to <= depthAt(1300) + 1e-6);
      assert.ok(duct[0]!.to <= depthAt(1200) - 2.5 + 1e-6, 'clear of the thermocline over it');
      assert.ok(duct[1]!.from >= depthAt(1200) + 2.5 - 1e-6, 'and under it');

      // The thermocline: 16 across at 1,200 m, 3 on and 2 off.
      const layer = fills.find(({ color, alpha }) => color === CHROME.tells && alpha === 1)!;
      assert.deepEqual(
        layer.steps.map(({ data }) => [data[0], data[2]]),
        [
          [15, 3],
          [20, 3],
          [25, 3],
          [30, 1],
        ]
      );
      for (const { data } of layer.steps) assert.ok(near(data[1]! + data[3]! / 2, depthAt(1200)));
    } finally {
      world.teardown();
    }
  });

  it('names the waters beside it at 12 px in the body face, while a hull is in hand', async () => {
    const SAYS = { lid: 'LID', shelf: 'SHELF', mid: 'MID', abyss: 'ABYSS', duct: 'DUCT' };
    for (const faction of NAVIES) {
      const world = await match([{ id: 11, depth: 700 }], faction);
      try {
        const { ladderNames, orderedDepth } = chartOf(world);
        const at = { lid: 75, shelf: 275, mid: 800, abyss: 2400 };
        for (const [name, text] of Object.entries(ladderNames) as Array<
          [keyof typeof SAYS, Text]
        >) {
          assert.equal(text.text, SAYS[name]);
          assert.ok(text.visible);
          assert.equal(text.x, 44, '6 clear of the pane');
          assert.equal(text.style.fontFamily, DRESS.fontBody, DRESS.name);
          assert.deepEqual([text.style.fontSize, text.style.fontWeight], [12, '600']);
          const ink = { lid: UI.threat, duct: CHROME.tells }[name as string] ?? CHROME.textDim;
          assert.equal(text.style.fill, ink, name);
          const wanted = name === 'duct' ? depthAt(1200) - 16 : depthAt(at[name]);
          assert.ok(near(middle(text), wanted, 0.5), `${name} at ${middle(text)}, not ${wanted}`);
          const { color, alpha } = text.style.dropShadow as TextDropShadow;
          assert.deepEqual([color, alpha], [0x000000, 0.9], 'its dark shadow');
        }
        assert.ok(orderedDepth.style.dropShadow, 'and the depth ordered wears it');
        chartOf(world).selected.clear();
        chartOf(world).onSelectionChanged();
        world.frame(1);
        for (const text of Object.values(ladderNames)) assert.equal(text.visible, false);
        assert.equal(drawn(world).length, 0, 'nothing in hand, nothing drawn');
      } finally {
        world.teardown();
      }
    }
  });

  it("keeps the Lid's name in the threat ink of the palette in force", async () => {
    const world = await match([{ id: 11, depth: 700, depthOrder: 900 }]);
    try {
      for (const name of PALETTE_NAMES) {
        world.chart.setPalette(name);
        world.frame(1);
        assert.equal(chartOf(world).ladderNames.lid.style.fill, PALETTES[name].ui.threat, name);
        assert.equal(chartOf(world).orderedDepth.style.fill, PALETTES[name].ui.friendly, name);
      }
    } finally {
      world.chart.setPalette('standard');
      world.teardown();
    }
  });

  it('drops the figure\u2019s arrow under a panel, and nowhere else', async () => {
    const world = await match([{ id: 11, depth: 700, depthOrder: 1700 }]);
    const chart = chartOf(world);
    try {
      const y = depthAt(1700) + 12;
      const wide = chart.orderedDepth.width;
      const end = 44 + wide;
      assert.ok(end > RIBBON_UNITS, `the premise: ${end} runs past the orders panel's edge`);
      const cases: Array<[string, PanelRect, boolean]> = [
        ['the panel beside it', { x: RIBBON_UNITS, y: 74, width: 288, height: y - 74 }, true],
        ['ending over it', { x: RIBBON_UNITS, y: 74, width: 288, height: y - 6 - 74 }, false],
        ['starting past its end', { x: end + 1, y: 74, width: 288, height: 900 }, false],
      ];
      for (const [what, panel, covered] of cases) {
        for (let frame = 0; frame < 3; frame++) {
          world.chart.setPanelRects([panel]);
          world.frame(1);
          const says = covered ? '1,700 m' : '\u2192 1,700 m';
          assert.equal(chart.orderedDepth.text, says, `${what}, frame ${frame}`);
        }
        if (covered) {
          const { x, width } = chart.orderedDepth;
          assert.ok(x + width <= RIBBON_UNITS + 1, `${x + width}: clear of the panel`);
        }
      }
    } finally {
      world.teardown();
    }
  });

  it('gives up the hatch and the name of a duct too short to draw', async () => {
    const short = 246 + 62 + 8 + 28 + 74;
    for (const [tube, stands] of [
      [89, false],
      [91, true],
    ] as const) {
      const world = await match([{ id: 11, depth: 700 }], Faction.Directorate, short + tube);
      try {
        const hatch = drawn(world).filter((each) => each.how === 'stroke' && each.width === 1.4);
        assert.equal(chartOf(world).ladderNames.duct.visible, stands, `${tube} tall`);
        assert.equal(hatch.length > 0, stands, `${tube} tall`);
        const layer = drawn(world).filter(
          ({ color, alpha }) => color === CHROME.tells && alpha === 1
        );
        assert.equal(layer.length, 1, 'the thermocline stands');
      } finally {
        world.teardown();
      }
    }
  });

  it('is not drawn where its names could not stand apart', async () => {
    const short = 246 + 62 + 8 + 28 + 74;
    for (const [tube, stands] of [
      [74, false],
      [75, true],
    ] as const) {
      const world = await match([{ id: 11, depth: 700 }], Faction.Directorate, short + tube);
      try {
        const { ladderNames, ribbonReadout } = chartOf(world);
        assert.equal(drawn(world).length > 0, stands, `${tube} tall`);
        assert.equal(ladderNames.shelf.visible, stands, `${tube} tall`);
        assert.equal(ribbonReadout.visible, stands, `${tube} tall: and its readout with it`);
      } finally {
        world.teardown();
      }
    }
  });

  it("breaks the Directorate's 400 m line round a word that stands on it", async () => {
    for (const height of [700, 768, 900, 921]) {
      const world = await match([{ id: 11, depth: 1140 }], Faction.Directorate, height);
      try {
        const chart = chartOf(world);
        const y = depthAt(400, height);
        let struck = 0;
        for (let order = 0; order <= 500; order += 10) {
          stage(world, [{ id: 11, depth: 1140, depthOrder: order }]);
          world.frame(1);
          const where = `ordered to ${order} m, ${height} tall`;
          const dashes = drawn(world)
            .filter(
              ({ how, color, alpha }) => how === 'fill' && color === CHROME.frame && alpha === 0.55
            )
            .flatMap(({ steps }) => steps.map(({ data }) => data));
          assert.equal(dashes[0]?.[0], 29, `${where}: the line leaves the tube`);
          for (const word of [...Object.values(chart.ladderNames), chart.orderedDepth]) {
            if (!word.visible || Math.abs(middle(word) - y) >= 8) continue;
            struck += 1;
            for (const [x, , w] of dashes) {
              assert.ok(
                x! + w! <= word.x - 4 || x! >= word.x + word.width + 4,
                `${where}: a dash at ${x} runs into ${word.text}`
              );
            }
          }
          // On the bound it runs out of, whose middle is the depth.
          for (const [, top, , h] of dashes) assert.ok(near(top! + h! / 2, y), `${where}: ${top}`);
        }
        assert.ok(struck > 3, `the premise at ${height}: ${struck} orders stand on the line`);
        stage(world, [{ id: 11, depth: 1140, depthOrder: 1200 }]);
        world.frame(1);
        const whole = drawn(world).filter(
          ({ color, alpha }) => color === CHROME.frame && alpha === 0.55
        );
        const count = whole.reduce((sum, { steps }) => sum + steps.length, 0);
        assert.equal(count, 16, `${height}: whole again, 29 to 92 at 2 on and 2 off`);
      } finally {
        world.teardown();
      }
    }
  });

  it('writes a depth over that line, which stays whole, from 922 units of height up', async () => {
    for (const height of [922, 1000, 1018, 1080, 1440]) {
      const world = await match([{ id: 11, depth: 1140 }], Faction.Directorate, height);
      try {
        const chart = chartOf(world);
        const y = depthAt(400, height);
        let over = 0;
        for (let order = 0; order <= 600; order += 5) {
          stage(world, [{ id: 11, depth: 1140, depthOrder: order }]);
          world.frame(1);
          const where = `ordered to ${order} m, ${height} tall`;
          const line = drawn(world).filter(
            ({ how, color, alpha }) => how === 'fill' && color === CHROME.frame && alpha === 0.55
          );
          const dashes = line.reduce((sum, { steps }) => sum + steps.length, 0);
          assert.equal(dashes, 16, `${where}: 29 to 92 at 2 on and 2 off`);
          // As drawn, so the half unit a seat is rounded by is in it.
          const at = middle(chart.orderedDepth);
          assert.ok(Math.abs(at - y) >= 8 - 1e-6, `${where}: ${at} is on the line at ${y}`);
          assert.equal(at < y, order < 400, `${where}: its own side of the line`);
          if (order < 400 && depthAt(order, height) + 12 > y - 8) {
            over += 1;
            assert.ok(at > y - 9.01, `${where}: ${y - at} over the line, not 8`);
          }
        }
        assert.ok(over > 3, `the premise at ${height}: ${over} orders wanted the line's place`);
      } finally {
        world.teardown();
      }
    }
    // No other navy has the line, so none moves a depth for it.
    for (const faction of NAVIES.filter((navy) => navy !== Faction.Directorate)) {
      const world = await match([{ id: 11, depth: 1140, depthOrder: 380 }], faction);
      try {
        const at = middle(chartOf(world).orderedDepth);
        assert.ok(near(at, depthAt(380) + 12, 0.5), `${DRESS.name}: 12 under its ring`);
      } finally {
        world.teardown();
      }
    }
  });

  it('keeps the focus tick clear of a ring, and the click preview across the tube', async () => {
    const world = await match([{ id: 11, depth: 900 }]);
    try {
      const chart = chartOf(world) as unknown as {
        previewPing: boolean;
        pointerOverWater: boolean;
      };
      world.conn.raiseFocusBy(world.conn.focusDepth() - 900);
      world.frame(1);
      const y = depthAt(900);
      const tick = drawn(world).filter(({ color, alpha }) => color === UI.text && alpha === 0.85);
      assert.equal(tick.length, 1, 'one tick, in the text ink');
      const points = tick[0]!.steps[0]!.data[0] as unknown as number[];
      [33, y, 38, y - 4, 38, y + 4].forEach((at, i) => {
        assert.ok(near(points[i]!, at), `${points}: a chevron at the focus's depth`);
      });
      const ring = circles(world, 'stroke', 8.5).find(({ width }) => width === 2)!;
      assert.ok(near(ring.y, y), 'the premise: a hull at the depth the focus is at');
      assert.ok(points[0]! >= ring.x + 8.5 + 1, "its point is clear of that hull's ring");

      // The preview: a bar across the tube at the depth the click would order,
      // in the ink of its cost.
      const costs = [
        [{ crushes: true, dives: true }, UI.threat, 1],
        [{ crushes: false, dives: true }, sigColor(DEPTH.DESCENT_SIG), 0.8],
        [{ crushes: false, dives: false }, UI.accent, 0.8],
      ] as const;
      for (const [cost, ink, alpha] of costs) {
        const preview = mock.method(
          chart as unknown as { clickPreview(): unknown },
          'clickPreview',
          () => ({ depthM: 1500, seconds: 60, ...cost })
        );
        chart.previewPing = true;
        chart.pointerOverWater = true;
        world.frame(1);
        preview.mock.restore();
        const bars = drawn(world).filter(({ steps }) => {
          const [x, , w, h] = steps[0]!.data;
          return steps[0]!.action === 'rect' && x === 13 && w === 20 && h === 4;
        });
        assert.equal(bars.length, 1, 'one bar, 20 across');
        assert.deepEqual([bars[0]!.color, bars[0]!.alpha], [ink, alpha]);
        assert.ok(near(bars[0]!.steps[0]!.data[1]! + 2, depthAt(1500)));
      }
    } finally {
      world.teardown();
    }
  });

  it('stands in its pane, level with the orders panel, which ends at 384', async () => {
    const world = await match([{ id: 11, depth: 700 }]);
    try {
      const chart = chartOf(world);
      const panes: PaneRect[] = [];
      chart.glass = {
        host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
        sync: (_dress: unknown, rects: PaneRect[]) => panes.splice(0, panes.length, ...rects),
        dispose: () => {},
      };
      world.frame(1);
      const pane = panes.find(({ key }) => key === 'ribbon')!;
      assert.deepEqual([pane.x, pane.y, pane.w], [8, 74, 30]);
      assert.equal(pane.y + pane.h, chart.readoutCapsule!.y - 8, '8 over the capsule');
      assert.equal(depthAt(0), pane.y + 14);
      assert.ok(near(depthAt(3000), pane.y + pane.h - 14));
      assert.deepEqual(
        [RIBBON_PANE_X, RIBBON_PANE_WIDTH, RIBBON_TOP, RIBBON_END, RIBBON_X, RIBBON_WIDTH],
        [8, 30, 74, 14, 17, 12]
      );

      // The orders panel: rim to rim 288 in every navy, from the ladder's edge.
      const rules = parseCss(APP_CSS).filter((rule) => rule.condition === null);
      const declared = (selector: string, property: string): string =>
        rules
          .filter((rule) => rule.selector === selector)
          .flatMap((rule) => rule.declarations)
          .filter(([name]) => name === property)
          .at(-1)![1];
      assert.match(declared('.objectives', 'left'), /var\(--ribbon-units/);
      assert.equal(declared('.objectives', 'top'), 'calc(74px * var(--ui-scale, 1))');
      for (const dress of ['bronze', 'seaglass', 'slate', 'cyanotype']) {
        const pad = Number.parseFloat(declared(`[data-dress='${dress}']`, '--dress-band-small'));
        const sum = declared('.objectives', 'width')
          .replace(/var\(--(?:ui-scale|panel-type)(?:,\s*[^)]*)?\)/g, '1')
          .replace(/var\(--dress-pad(?:,\s*[^)]*)?\)/g, String(pad))
          .replace(/(\d+(?:\.\d+)?)vw/g, (_, n: string) => String((Number(n) / 100) * 1920))
          .replace(/(\d+(?:\.\d+)?)px/g, '$1')
          .replace(/\bcalc\b/g, '')
          .replace(/\bmin\b/g, 'Math.min');
        const content = Function(`return (${sum});`)() as number;
        assert.equal(RIBBON_UNITS + content + 2 * pad + 2, 384, dress);
      }
    } finally {
      world.teardown();
    }
  });
});

describe("the Directorate's legend on the water (docs/ui-ux.md §12.5, #2182)", () => {
  type Rect = { x: number; y: number; w: number; h: number };
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    pendingAttackMove: boolean;
    previewPing: boolean;
    pointerOverWater: boolean;
    refuse(reason: string): void;
    refusal: object | null;
    shallowsLegend: Text[];
    readoutCapsule: Rect | null;
    hintCapsule: Rect | null;
    selectionLabel: Text;
    ribbonReadout: Text;
    ribbonGraphics: Graphics;
    hudWidth(): number;
    hudHeight(): number;
  };
  const chartOf = (world: Booted) => world.chart as unknown as Chart;
  const SAYS = ['above 400 m: \u221220% speed', 'hull bleeds to 85%'];
  const RIM = HUD_DRESS.slate.ink.frame;

  /** The canned match as `faction`, its Corvette at `depth` and in hand. */
  async function match(width: number, faction = Faction.Directorate, depth = 1140) {
    const world = await boot({ width });
    world.chart.setIdentity(0, faction);
    const base = cannedSnapshot(301);
    world.chart.applySnapshot({
      ...base,
      units: base.units.map((unit) =>
        unit.id === 11 ? { ...unit, depth, pressureRating: 3 } : unit
      ),
    });
    chartOf(world).selected.add(11);
    chartOf(world).onSelectionChanged();
    world.frame(2);
    return world;
  }
  /** The legend's words on screen, as drawn anywhere on the stage. */
  const words = (world: Booted): string[] => {
    const found: string[] = [];
    const walk = (node: Container): void => {
      if (!node.visible) return;
      if (node instanceof Text && SAYS.includes(node.text)) found.push(node.text);
      for (const child of node.children) walk(child as Container);
    };
    walk(world.app.stage as unknown as Container);
    return found;
  };
  /** The 2-unit dashes on the ribbon's layer at `alpha`, left to right. */
  const dashes = (world: Booted, alpha: number): Rect[] =>
    chartOf(world)
      .ribbonGraphics.context.instructions.filter((each) => {
        const style = each.data.style as { color?: number; alpha?: number };
        return each.action === 'fill' && style.color === RIM && style.alpha === alpha;
      })
      .flatMap((each) => (each.data as { path: GraphicsPath }).path.instructions)
      .map((step) => {
        const [x, y, w, h] = step.data as number[];
        return { x: x!, y: y!, w: w!, h: h! };
      })
      .filter(({ w }) => w <= 2);
  const line = (world: Booted) => dashes(world, 0.55);
  const key = (world: Booted) => dashes(world, 0.7);
  /** Where the words end. */
  const reach = (world: Booted): number =>
    Math.max(...chartOf(world).shallowsLegend.map((text) => text.x + text.width));

  it('stands for the Directorate alone, with a hull in hand, at any depth', async () => {
    // "A legend stands whether or not the bend is live": above the line, on
    // it, and far under it.
    for (const depth of [300, 400, 1140, 2600]) {
      const world = await match(1920, Faction.Directorate, depth);
      try {
        assert.deepEqual(words(world), SAYS, `${depth} m`);
        assert.ok(line(world).length > 0 && key(world).length > 0, `${depth} m: both dashes`);
        for (const text of chartOf(world).shallowsLegend) {
          assert.equal(text.style.fill, HUD_DRESS.slate.ink.textDim, 'the label ink, never lit');
          assert.equal(text.style.fontFamily, HUD_DRESS.slate.fontBody);
          assert.equal(text.style.fontSize, 12);
          const { color, alpha, blur, distance } = text.style.dropShadow as TextDropShadow;
          assert.deepEqual(
            [color, alpha, blur, distance],
            [0x000000, 0.9, 2, 1],
            'its dark shadow'
          );
        }
        // No hull in hand, no ladder, so nothing to stand beside.
        chartOf(world).selected.clear();
        chartOf(world).onSelectionChanged();
        world.frame(1);
        assert.deepEqual(words(world), [], 'nothing in hand');
        assert.equal(line(world).length + key(world).length, 0, 'nothing in hand');
      } finally {
        world.teardown();
      }
    }
    for (const faction of [Faction.Bathyarch, Faction.Pelagia, Faction.Hadron]) {
      const world = await match(1920, faction, 300);
      try {
        assert.notEqual(chartOf(world).readoutCapsule, null, 'the premise: the ladder stands');
        assert.deepEqual(words(world), [], `${faction}`);
        // Each navy's own rim, so by the dash's shape and not by the ink.
        const short = chartOf(world)
          .ribbonGraphics.context.instructions.filter((each) => each.action === 'fill')
          .flatMap((each) => (each.data as { path: GraphicsPath }).path.instructions)
          .filter((step) => {
            const [, , w, h] = step.data as number[];
            return step.action === 'rect' && w === 2 && h === 1;
          });
        assert.equal(short.length, 0, `${faction}: no dash`);
      } finally {
        world.teardown();
      }
    }
  });

  it('runs its line from the ladder at 400 m to 4 short of the orders panel', async () => {
    const world = await match(1920);
    try {
      const drawn = line(world);
      const top = RIBBON_TOP + RIBBON_END;
      const foot = chartOf(world).readoutCapsule!.y - 8 - RIBBON_END;
      const at = top + ((foot - top) * 400) / 3000;
      assert.equal(drawn[0]!.x, RIBBON_X + RIBBON_WIDTH, 'from the tube');
      const end = drawn.at(-1)!;
      const edge = RIBBON_UNITS - 4;
      assert.ok(end.x + end.w <= edge && end.x + end.w > edge - 4, `ends at ${end.x + end.w}`);
      drawn.forEach((dash, i) => {
        assert.ok(Math.abs(dash.y + dash.h / 2 - at) < 1e-6, `${dash.y}, not centred on ${at}`);
        assert.equal(dash.h, 1);
        if (i > 0) assert.equal(dash.x - drawn[i - 1]!.x, 4, '2 on and 2 off');
      });
    } finally {
      world.teardown();
    }
  });

  it('stands its words beside the readout, and out with it as it widens', async () => {
    // 1,140 m reads ` · DUCT`, 1,900 m ` · UNDER`, 300 m neither.
    const starts: number[] = [];
    for (const depth of [300, 1140, 1900]) {
      const world = await match(1920, Faction.Directorate, depth);
      try {
        const chart = chartOf(world);
        const capsule = chart.readoutCapsule!;
        const short = key(world);
        assert.equal(short[0]!.x, capsule.x + capsule.w + 10, `${depth} m: 10 clear`);
        const end = short.at(-1)!;
        assert.equal(end.x + end.w, short[0]!.x + 18, 'its last dash whole');
        const [speed, hull] = chart.shallowsLegend as [Text, Text];
        const middle = capsule.y + capsule.h / 2;
        assert.equal(short[0]!.y, middle, 'level with the depth');
        for (const [text, by] of [
          [speed, -8],
          [hull, 8],
        ] as const) {
          assert.equal(text.x, short[0]!.x + 18 + 6);
          assert.ok(Math.abs(text.y + text.height / 2 - (middle + by)) <= 0.5, text.text);
        }
        // Over the bare hint's row, by the type and not its line's box.
        const foot = middle + 8 + 12 / 2;
        assert.ok(foot < chart.selectionLabel.y, 'clear of the hint under it');
        starts.push(speed.x);
        if (depth !== 300) continue;
        // An `Alt` preview widens it too, and that is when a climb over the
        // line is being priced: the words move out and stay.
        const preview = mock.method(
          chart as unknown as { clickPreview(): unknown },
          'clickPreview',
          () => ({ depthM: 2600, seconds: 0, breaksSilence: true, crushes: true })
        );
        chart.previewPing = true;
        chart.pointerOverWater = true;
        world.frame(1);
        preview.mock.restore();
        assert.match(chart.ribbonReadout.text, /BREAKS SILENCE · CRUSH/, 'the premise: a preview');
        assert.deepEqual(words(world), SAYS, 'the words stand through a preview');
        const wide = chart.readoutCapsule!;
        assert.ok(wide.w > capsule.w, 'the premise: wider');
        assert.equal(speed.x, wide.x + wide.w + 10 + 18 + 6, 'and out with it');
      } finally {
        world.teardown();
      }
    }
    assert.ok(starts[0]! < starts[1]! && starts[1]! < starts[2]!, `${starts}`);
  });

  it('gives its words up to a passing hint, and takes them back', async () => {
    const world = await match(1920);
    try {
      const chart = chartOf(world);
      // A capsule well clear of the words leaves them standing.
      chart.refuse('Corvette: 40 nodules short');
      world.frame(1);
      assert.ok(chart.hintCapsule!.x >= reach(world) + 8, 'the premise: clear');
      assert.deepEqual(words(world), SAYS, 'clear of it: both stand');
      // Longer a character at a time, until it comes within 8 units of them.
      const end = reach(world);
      const gaps: number[] = [];
      for (let n = 60; chart.hintCapsule !== null; n++) {
        chart.refuse('x'.repeat(n));
        world.frame(1);
        if (chart.hintCapsule === null) break;
        const gap = chart.hintCapsule.x - end;
        gaps.push(gap);
        assert.deepEqual(words(world), gap >= 8 ? SAYS : [], `${n} characters, ${gap} clear`);
        assert.equal(key(world).length > 0, gap >= 8, 'the short dash stands with them');
        assert.ok(line(world).length > 0, 'the line stays on the ladder');
      }
      assert.ok(
        gaps.some((gap) => gap >= 8) &&
          gaps.some((gap) => gap > 0 && gap < 8) &&
          gaps.some((gap) => gap < 0),
        'the premise: clear, close and over them'
      );
      chart.refusal = null;
      world.frame(1);
      assert.deepEqual(words(world), SAYS, 'and back');
    } finally {
      world.teardown();
    }
  });

  it('flips its words only when they come or go, never on a frame that keeps them', async () => {
    // Pixi rebuilds a layer whenever a child's `visible` changes, so a word
    // cleared and set again each frame costs a rebuild each frame.
    const world = await match(1920);
    try {
      const chart = chartOf(world);
      let flips = 0;
      const undo = chart.shallowsLegend.map((text) => {
        const own = Object.getOwnPropertyDescriptor(Container.prototype, 'visible')!;
        Object.defineProperty(text, 'visible', {
          configurable: true,
          get: () => own.get!.call(text) as boolean,
          set: (to: boolean) => {
            if (to !== own.get!.call(text)) flips++;
            own.set!.call(text, to);
          },
        });
        return () => delete (text as unknown as { visible?: boolean }).visible;
      });
      world.frame(5);
      assert.equal(flips, 0, 'five frames of the same legend');
      chart.selected.clear();
      chart.onSelectionChanged();
      world.frame(5);
      assert.equal(flips, 2, 'both go once');
      undo.forEach((each) => each());
    } finally {
      world.teardown();
    }
  });

  /**
   * The mission log's box in canvas px, as App.css lays it and scales it from
   * its corner: content-box, so the slate's band of 11 and the border stand
   * outside a wide window's 340, and in a narrow one the sheet takes both
   * back out.
   */
  const logBox = (width: number, height: number, scale: number): PanelRect => {
    const laid = width <= 900 ? width / scale - 20 : Math.min(340, (0.32 * width) / scale) + 24;
    const right = width - MISSION_LOG_RIGHT * scale;
    const foot = height - HINT_ROW_UNITS * scale;
    return { x: right - laid * scale, y: foot - 120, width: laid * scale, height: 120 };
  };

  it('never stands under a panel, the hint or the screen edge, at any width', async () => {
    const widths = parseCss(APP_CSS)
      .filter((rule) => rule.selector === '.mission-log')
      .flatMap((rule) => rule.declarations.map(([name, value]) => [rule.condition, name, value]))
      .filter(([, name]) => name === 'width');
    assert.deepEqual(
      widths.map(([, , value]) => value),
      [
        'min(340px, calc(32vw / var(--ui-scale, 1)))',
        'calc(100vw / var(--ui-scale, 1) - 22px - 2 * var(--dress-pad, 0px))',
      ],
      'the premise: the box above is the sheet\u2019s own'
    );
    assert.match(String(widths[1]![0]), /max-width: 900px/, 'whole in a narrow window');

    const world = await match(1920, Faction.Directorate, 300);
    const chart = chartOf(world);
    const seen = { stood: 0, went: 0, stoodBare: 0 };
    try {
      for (const scale of [1, 1.3]) {
        world.chart.setUiScale(scale);
        for (let width = 1920; width >= 360; width -= 60) {
          world.app.resize(width, 1000);
          for (const log of [true, false]) {
            const panel = logBox(width, 1000, scale);
            world.chart.setPanelRects(log ? [panel] : []);
            for (const armed of [false, true]) {
              chart.pendingAttackMove = armed;
              world.frame(1);
              const at = `${width} px at ${scale}, ${log ? 'a' : 'no'} log, ${armed ? 'armed' : 'at rest'}`;
              const stands = words(world).length > 0;
              seen[stands ? 'stood' : 'went'] += 1;
              assert.equal(key(world).length > 0, stands, `${at}: one legend, not half of it`);
              assert.ok(line(world).length > 0, `${at}: the line stands with the ladder`);
              const end = reach(world);
              const capsule = chart.hintCapsule;
              const clearOfHint = capsule === null || end + 8 <= capsule.x;
              const clearOfLog = !log || end + 8 <= panel.x / scale;
              const onScreen = end + 8 <= width / scale;
              // Given up for one of those and for nothing else.
              assert.equal(stands, clearOfHint && clearOfLog && onScreen, at);
              if (stands && !log && width <= 900) seen.stoodBare += 1;
            }
          }
        }
      }
      assert.ok(seen.stood > 40 && seen.went > 40, `the premise: ${JSON.stringify(seen)}`);
      assert.ok(seen.stoodBare > 5, 'with no log up they stand in a narrow window too');
    } finally {
      world.teardown();
    }
  });

  it('gives way to a panel by where it stands, and not to one above or beside', async () => {
    const world = await match(1920);
    const chart = chartOf(world);
    try {
      const capsule = chart.readoutCapsule!;
      const middle = capsule.y + capsule.h / 2;
      const end = reach(world);
      const start = capsule.x + capsule.w + 10;
      // The orders panel at its cap ends over the readout's capsule (§2, #1668).
      const orders = { x: RIBBON_UNITS, y: 74, width: 288, height: capsule.y - 74 };
      // The words' type runs 14 either side of the middle.
      const cases: Array<[string, PanelRect, boolean]> = [
        ['the orders panel at its cap', orders, true],
        ['8 past their end', { x: end + 8, y: middle - 60, width: 340, height: 100 }, true],
        ['7 past their end', { x: end + 7, y: middle - 60, width: 340, height: 100 }, false],
        ['over them', { x: 10, y: middle - 100, width: 900, height: 100 }, false],
        ['8 over them', { x: 10, y: middle - 62, width: 900, height: 40 }, true],
        ['7 over them', { x: 10, y: middle - 61, width: 900, height: 40 }, false],
        ['8 under them', { x: 10, y: middle + 22, width: 900, height: 40 }, true],
        ['7 under them', { x: 10, y: middle + 21, width: 900, height: 40 }, false],
        ['8 before the dash', { x: start - 58, y: middle, width: 50, height: 9 }, true],
        ['7 before the dash', { x: start - 57, y: middle, width: 50, height: 9 }, false],
      ];
      for (const [what, panel, stands] of cases) {
        world.chart.setPanelRects([panel]);
        world.frame(1);
        assert.equal(words(world).length > 0, stands, what);
      }
      world.chart.setPanelRects([]);
      world.frame(1);
      assert.deepEqual(words(world), SAYS, 'and back when it goes');
    } finally {
      world.teardown();
    }
  });
});

describe("the chart's marks round a pane of glass (docs/ui-ux.md §12.5 rule 7, #2182)", () => {
  type Chart = {
    selected: Set<number>;
    onSelectionChanged(): void;
    pendingAttackMove: boolean;
    glass: object | null;
    glassMask: Graphics;
    overlay: Container & { _maskOptions?: { inverse: boolean } };
  };
  /** Whether the cut is in force: on the overlay, inverse, and drawn at all. */
  const cuts = (chart: Chart): boolean =>
    chart.overlay.mask === chart.glassMask &&
    chart.overlay._maskOptions?.inverse === true &&
    chart.glassMask.visible;

  it('are cut out to each outline, and stand in the corners outside it', async () => {
    // The GTX 1070 showed it (#2225): a box cut for a capsule takes the
    // overlay's tint out of its corners, and each stood in a dark rectangle.
    for (const [faction, scale] of [
      [Faction.Bathyarch, 1],
      [Faction.Pelagia, 1],
      [Faction.Directorate, 1],
      [Faction.Hadron, 1],
      [Faction.Directorate, 1.5],
    ] as const) {
      const world = await boot({ width: 1920 * scale });
      // A window that carries the scale, as `heldUiScale` keeps it: a HUD 720
      // tall at each, where `boot`'s 720 px alone is 480 units at 150%, too
      // short for the ladder's pane.
      world.app.resize(1920 * scale, 720 * scale);
      // The orders' place: a DOM panel's glass, whose marks are cut out too.
      const box = { left: 900, top: 90, width: 288, height: 200 };
      const panel = {
        getBoundingClientRect: () => ({
          left: box.left * scale,
          top: box.top * scale,
          width: box.width * scale,
          height: box.height * scale,
        }),
      } as unknown as HTMLElement;
      try {
        world.chart.setUiScale(scale);
        world.chart.setIdentity(0, faction);
        world.chart.applySnapshot(cannedSnapshot(301));
        const chart = world.chart as unknown as Chart;
        chart.selected.add(11);
        chart.onSelectionChanged();
        chart.pendingAttackMove = true;
        const panes: PaneRect[] = [];
        chart.glass = {
          host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
          sync: (_dress: unknown, rects: PaneRect[]) => panes.splice(0, panes.length, ...rects),
          dispose: () => {},
        };
        floatingPanels.add(panel);
        world.frame(2);
        const keys = panes.map(({ key }) => key);
        for (const key of ['strip', 'ribbon', 'tabs', 'menu', 'readout', 'hint', 'scope', 'fleet'])
          assert.ok(keys.includes(key), `the premise: ${key} among ${keys.join(' ')}`);

        // How far a point is inside or outside the nearest outline, HUD px, as
        // `GlassLayer.sync` builds each: at the UI's scale, in CSS px.
        const drawn = [...panes, { x: box.left, y: box.top, w: box.width, h: box.height }].map(
          (pane) => {
            const { x, y, w, h, ...opts } = pane;
            const shape = shapeFor(DRESS.glass!, w * scale, h * scale, scale, opts);
            const away = signedDistance(shape);
            return { x, y, w, h, away: (px: number, py: number) => away(px * scale, py * scale) };
          }
        );
        let corners = 0;
        const wrong: string[] = [];
        for (const { x, y, w, h } of drawn) {
          const reach = Math.min(w, h, 60);
          const near = Array.from({ length: reach / 2 }, (_, i) => i + 0.5);
          for (const cx of [...near, ...near.map((each) => w - each)]) {
            for (const cy of [...near, ...near.map((each) => h - each)]) {
              const at = { x: x + cx, y: y + cy };
              const away = Math.min(...drawn.map((d) => d.away(at.x - d.x, at.y - d.y)));
              // Within a px of a line the arc's own segments decide.
              if (Math.abs(away) < 1) continue;
              if (away > 0) corners += 1;
              if (chart.glassMask.context.containsPoint(at as never) !== away < 0)
                wrong.push(`${at.x},${at.y} at ${away.toFixed(1)}`);
            }
          }
        }
        assert.ok(cuts(chart), 'the cut is in force');
        assert.ok(corners > 200, `the premise: ${corners} points outside a rounded corner`);
        assert.equal(wrong.length, 0, `${DRESS.name} at ${scale}: ${wrong.slice(0, 4).join('; ')}`);
        chart.glass = null;
      } finally {
        floatingPanels.delete(panel);
        world.teardown();
      }
    }
  });

  it('are cut from the first pane on, and anew when only the outline changes', async () => {
    const world = await boot({ width: 1920 });
    try {
      const chart = world.chart as unknown as Chart;
      chart.glass = {
        host: { getBoundingClientRect: () => ({ left: 0, top: 0 }), parentElement: null },
        sync: () => {},
        dispose: () => {},
      };
      // Until the match's first snapshot no glass stands, and nothing is cut.
      // Such a frame hides the mask, which has to come back with the first pane.
      world.chart.resetForNewMatch();
      world.frame(1);
      assert.equal(DRESS.glass, null, 'the premise: no glass yet');
      assert.ok(!cuts(chart), 'no glass, no cut');
      world.chart.applySnapshot(cannedSnapshot(301));
      // Then the same boxes in two navies' glass. At the strip's top left
      // corner the Knights' 8 px arc leaves this point inside, and the
      // Directorate's 14 px chamfer cuts it off.
      const corner = { x: STRIP_PANE.side + 4, y: STRIP_PANE.top + 4 } as never;
      for (const [faction, inside] of [
        [Faction.Hadron, true],
        [Faction.Directorate, false],
      ] as const) {
        world.chart.setIdentity(0, faction);
        world.frame(1);
        assert.ok(cuts(chart), `${DRESS.name}: the cut is in force`);
        assert.equal(chart.glassMask.context.containsPoint(corner), inside, DRESS.name);
      }
      chart.glass = null;
    } finally {
      world.teardown();
    }
  });
});
