/**
 * What the renderer smoke files share: a booted `EchoRenderer` over the canned
 * match, and the readers that ask its scene graph what was drawn.
 *
 * The suites were one file until December 2026. It held some 280 tests in 14,800
 * lines, and `--test-shard` deals files, so whichever CI shard drew it ran for
 * minutes after the other had finished. They are split by the part of the picture
 * they hold; `rendererSmoke.test.ts` keeps the frame itself and the reasoning
 * behind all of them.
 */

import assert from 'node:assert/strict';
import { Text } from 'pixi.js';
import { Faction } from '@echoes/shared';
import { PerspectiveView } from '../../src/game/PerspectiveView.ts';
import type { WorldLook } from '../../src/game/tutorialLook.ts';
import {
  createHost,
  HeadlessApplication,
  HeadlessGL,
  HeadlessWebGLRenderer,
  pumpAnimationFrames,
  type StubElement,
} from './headless.ts';
import { cannedMap, cannedNodes, cannedSnapshot, cannedTerrain } from './cannedMatch.ts';
import { EchoRenderer, type RendererCallbacks } from '../../src/game/EchoRenderer.ts';

/**
 * The clock these suites run on: one 60 Hz frame for each frame pumped, and still in
 * between. The machine's own clock made a slow runner part of the result (#2303). The
 * canned match is one snapshot that nothing renews, so its live track leaves the world
 * view after `LIVE_TRACK_MS` and its hits after `HIT_LIFE_MS`, and two frames a test
 * compares could stand either side of one of them.
 *
 * A test about a stretch of time mocks `performance.now` over this one, most of them
 * from 100,000 ms, so this starts well short of that.
 */
const FRAME_MS = 1000 / 60;
const CLOCK_START_MS = 30_000;
let framesPumped = 0;
performance.now = () => CLOCK_START_MS + framesPumped * FRAME_MS;

/** What the shell was told, in the order it was told. */
export interface CallbackLog {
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
export function recordingShell(): { callbacks: RendererCallbacks; log: CallbackLog } {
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
 * Where a command-card label is drawn, in the client pixels a press is made
 * in. `paintCommandBar` anchors each label at its cell's centre, so this is
 * the point `pressBarButton` resolves to that cell.
 */
export function barLabel(world: { chart: EchoRenderer }, label: string): { x: number; y: number } {
  const found = barNames(world).filter((text) => text.text === label);
  assert.equal(found.length, 1, `${label} is not on the command card exactly once`);
  return found[0]!.getGlobalPosition();
}

/**
 * The names the command card and its tabs show, and no other card's: the
 * production card names yards and hulls too, so a search of the whole HUD
 * finds a yard there whatever the tabs say.
 */
export function barNames(world: { chart: EchoRenderer }): Text[] {
  const { barTexts } = world.chart as unknown as { barTexts: Text[] };
  return barTexts.filter((text) => text.visible);
}

/**
 * The width the glass frames draw the strip at, and the one its whole row of
 * cells is written for (docs/ui-ux.md §12.5, "What stands on the glass"). The
 * canned strip's eleven readouts run past 1,280 px at 100% since its cells took
 * their words (#2182), which `rendererStrip.test.ts` holds at the scales that do it.
 */
export const STRIP_WIDTH_PX = 1920;

export interface Booted {
  chart: EchoRenderer;
  conn: PerspectiveView;
  app: HeadlessApplication;
  gl: HeadlessWebGLRenderer;
  chartHost: StubElement;
  connHost: StubElement;
  log: CallbackLog;
  /** Whether adopting the conn turned the camera's feel on, before this harness had a say. */
  feelByDefault: boolean;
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
export async function boot(
  options: {
    webgl?: boolean;
    controlsStudy?: boolean;
    /** The free-water fixture itself, whose orbit opens low behind the fleet. */
    studySlice?: boolean;
    look?: WorldLook;
    gpu?: Partial<Pick<HeadlessGL, 'timer' | 'rendererName' | 'stencilBits'>>;
    /** The hosts' width; the strip's own suite boots at `STRIP_WIDTH_PX`. */
    width?: number;
    /**
     * Whether the camera eases, glides and follows, as every match's does. Held
     * still by default, for the suites that point it and read the next frame;
     * rendererCamera.test.ts is the feel's own suite, and holds that production
     * turns it on (`Booted.feelByDefault`).
     */
    cameraFeel?: boolean;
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
  const feelByDefault = conn.feelReading !== null;
  conn.setCameraFeel(options.cameraFeel ?? options.controlsStudy ?? false);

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
    feelByDefault,
    frame: (count = 1) => {
      for (let i = 0; i < count; i++) {
        framesPumped += 1;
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

export function selectHull(
  world: Booted,
  unit: { x: number; y: number; depth: number },
  add = false
): void {
  world.chart.focusOn(unit.x, unit.y);
  world.frame(2);
  // Where it is drawn, which is beside a wall that is drawn over it (#2453).
  const at = world.conn.projectInWater(unit.x, unit.y, unit.depth);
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
