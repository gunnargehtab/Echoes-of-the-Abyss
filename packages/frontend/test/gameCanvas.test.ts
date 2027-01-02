/**
 * The shell (#487).
 *
 * `GameCanvas` is the composition root: it constructs the four subsystems —
 * the conn view, the chart, the socket and the mix — wires each one's output
 * to the others' inputs, and owns the twenty pieces of React state the screen
 * is made of. Nothing about that is drawing or simulation, and none of it had
 * a test, because React needs a DOM to render into and CI has none.
 *
 * It needs less of one than it looks. `react-test-renderer` renders to a plain
 * object tree and runs effects for real, and `createNodeMock` is where the two
 * host `<div>`s come from — so the components under test receive the same stub
 * elements the renderer tests already use. No jsdom, and about a second.
 *
 * The one production seam this needs is `harness`: the shell constructs the
 * Pixi application, the GL renderer and the socket itself, so without a way to
 * hand it stand-ins the boot stops at `mount()` and the 277 lines that wire
 * everything together never run. Every one of those three is a seam the class
 * beneath already had.
 *
 * What this file is about is *connections*, because that is what a composition
 * root can get wrong: a server message that reaches the chart but not the conn
 * view, a renderer callback wired to the wrong order, a snapshot that never
 * reaches the mix, a teardown that leaves the device open.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { GlobalResourceRegistry } from 'pixi.js';
import { createElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import {
  CLIENT_MSG,
  Faction,
  FaunaSpecies,
  LIFECYCLE,
  MatchPhase,
  MissionOutcome,
  ObjectiveStatus,
  ResolutionTier,
  SelfEventKind,
  StructureKind,
  encodeEcho,
  SERVER_MSG,
  WORLD,
  type MissionView,
} from '@echoes/shared';
import {
  clearStorage,
  createHost,
  dispatchWindow,
  installStorage,
  HeadlessApplication,
  HeadlessWebGLRenderer,
  pumpAnimationFrames,
  textSaying,
  type StubElement,
} from './support/headless.ts';
import { installHeadlessAudio, uninstallHeadlessAudio } from './support/headlessAudio.ts';
import { StubClient, StubRoom, stubCallbacks } from './support/colyseusStub.ts';
import { cannedMap, cannedNodes, cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';
import { LEAVE_S } from '../src/audio/engine.ts';
import { agentStippleContext, agentStippleContextCount } from '../src/game/faunaAgentStipple.ts';
import { GameCanvas, type GameCanvasProps } from '../src/game/GameCanvas.tsx';
import { EchoRenderer } from '../src/game/EchoRenderer.ts';
import { heldUiScale, panelType } from '../src/game/uiScale.ts';
import { seabedSeed } from '../src/game/seabed.ts';
import { worldView } from '../src/game/worldView.ts';

/** Every string the rendered tree contains, in document order. */
function textOf(tree: ReactTestRenderer): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') {
      out.push(node);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const element = node as { children?: unknown } | null;
    if (element !== null && element.children != null) walk(element.children);
  };
  walk(tree.toJSON());
  return out;
}

/** True when any rendered string contains `needle`. */
function shows(tree: ReactTestRenderer, needle: string): boolean {
  return textOf(tree).some((line) => line.includes(needle));
}

interface Mounted {
  tree: ReactTestRenderer;
  room: StubRoom;
  net: StubClient;
  app: HeadlessApplication;
  gl: HeadlessWebGLRenderer;
  /** The two host divs, by the class name the shell gives each. */
  hosts: Map<string, StubElement>;
  /** Let effects, the socket and a frame or two settle. */
  settle(): Promise<void>;
  /** Bring a `hidden` tab to the front, whose frames run from here on. */
  show(): void;
  unmount(): Promise<void>;
}

/**
 * Mount the shell with every device stubbed.
 *
 * `webgl: false` withholds the GL renderer, which is the degradation path —
 * the one branch a screenshot review can never reach, because a machine that
 * can take a screenshot has a GPU. `litWorld: false` hands over one that cannot
 * draw a match's frame (docs/graphics-standards.md gate 6), which ends the same.
 */
async function mount(
  options: {
    webgl?: boolean;
    litWorld?: boolean;
    hang?: boolean;
    /** The first join fails unanswered, or with this refusal from the room. */
    refuse?: boolean | { code: number; message: string };
    /** A tab nobody is looking at: the socket answers, and no animation frame runs. */
    hidden?: boolean;
    /** The HUD's device comes up only once this settles. */
    slowHud?: Promise<void>;
    /** React as `main.tsx` mounts it, where one update can be drawn ahead of another. */
    concurrent?: boolean;
    props?: Partial<GameCanvasProps>;
  } = {}
): Promise<Mounted> {
  const room = new StubRoom();
  const net = new StubClient(room);
  if (options.hang === true) net.hang('joinOrCreate');
  if (options.refuse === true) net.fail('joinOrCreate');
  else if (typeof options.refuse === 'object') net.fail('joinOrCreate', options.refuse);
  const app = new HeadlessApplication();
  const { slowHud } = options;
  if (slowHud !== undefined) {
    const init = app.init.bind(app);
    app.init = (given) => slowHud.then(() => init(given));
  }
  const gl = new HeadlessWebGLRenderer();
  if (options.litWorld === false) gl.extensionNames.delete('EXT_color_buffer_float');
  const hosts = new Map<string, StubElement>();

  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      createElement(GameCanvas, {
        playerName: 'Marr',
        mapId: 'smoke-basin',
        resume: false,
        onExit: () => {},
        onReload: () => {},
        onRecord: () => {},
        harness: {
          environment: gl.environment,
          application: () => app.asApplication(),
          glRenderer: () => {
            if (options.webgl === false) throw new Error('headless: WebGL unavailable');
            return gl.asRenderer();
          },
          netClient: () => net as unknown as never,
          callbacks: stubCallbacks,
        },
        ...options.props,
      }),
      {
        createNodeMock: (element) => {
          const className = String(
            (element.props as { className?: string }).className ?? 'anonymous'
          );
          const host = hosts.get(className) ?? createHost(1280, 720);
          hosts.set(className, host);
          return host;
        },
        // Not in the types: @types/react-test-renderer has no word for it.
        ...{ unstable_isConcurrent: options.concurrent === true },
      }
    );
  });

  let shown = options.hidden !== true;
  const settle = async (): Promise<void> => {
    await act(async () => {
      await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (!shown) return;
      pumpAnimationFrames();
      app.frame();
    });
  };
  await settle();

  return {
    tree,
    room,
    net,
    app,
    gl,
    hosts,
    settle,
    show: () => {
      shown = true;
    },
    unmount: async () => {
      await act(async () => {
        tree.unmount();
      });
      // React cleanups are synchronous, so everything the effect let go of
      // finishes going in turns of its own. The mix takes longest, since it
      // fades before its device closes: `wentQuiet` waits for that one.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    },
  };
}

/**
 * The first user gesture.
 *
 * Autoplay policy blocks an AudioContext created without one, so the shell
 * arms `unlock` on the first pointer or key event and the mix is deliberately
 * silent until then (docs/audio-direction.md §12). Every test that wants to
 * hear anything has to touch the page first, exactly as a player does.
 */
async function firstGesture(world: Mounted): Promise<void> {
  dispatchWindow('pointerdown', {});
  await world.settle();
}

/** Wait out the fade a match leaves on, after which its device is closed. */
async function wentQuiet(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, LEAVE_S * 1000 + 50));
}

/** The display loses its graphics, and gets back a context that cannot draw a match. */
async function spoilDisplay(world: Mounted): Promise<void> {
  world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
  world.gl.extensionNames.delete('EXT_color_buffer_float');
  world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
  await world.settle();
}

/** It loses them once more, and this time gets back a context that can. */
async function mendDisplay(world: Mounted): Promise<void> {
  world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
  world.gl.extensionNames.add('EXT_color_buffer_float');
  world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
  await world.settle();
}

/** Hand the shell a whole match, the way the room does on join. */
async function joinMatch(world: Mounted): Promise<void> {
  const terrain = cannedTerrain();
  world.room.emit(SERVER_MSG.terrain, { ...terrain, revision: 0 });
  world.room.emit(SERVER_MSG.map, cannedMap());
  world.room.emit(SERVER_MSG.nodes, cannedNodes());
  world.room.emit(SERVER_MSG.assigned, { slot: 0, faction: Faction.Bathyarch });
  await world.settle();
}

/**
 * The least a mission view can be and still put the objectives panel on screen.
 *
 * The budget is deliberately not the silence order's ceiling, because in three
 * of the five ledger missions it is not: a shell that passed the view's budget
 * through where the order's ceiling belongs would read as correct against a
 * fixture where the two agreed.
 */
function cannedMissionView(): MissionView {
  return {
    missionId: 'prologue-sorrowgate',
    tick: 100,
    objectives: [
      { id: 'stay-quiet', text: 'The flight stays under twenty.', status: ObjectiveStatus.Pending },
    ],
    markers: [],
    locks: [],
    held: [],
    sigBudget: 8,
    debtS: 0,
  };
}

/** The room's own state with one commander in it, as the ready room is drawn from. */
function readyRoom(phase: MatchPhase) {
  return {
    phase,
    mapId: 'smoke-basin',
    winnerSlot: -1,
    players: new Map([
      [
        'seat-1',
        {
          sessionId: 'seat-1',
          name: 'Marr',
          slot: 0,
          faction: Faction.Bathyarch,
          ready: false,
          connected: true,
          isAi: false,
          difficulty: 0,
        },
      ],
    ]),
  };
}

/** The room seats this client, which is where its navy comes from. */
const seatIn = (world: Mounted) =>
  world.room.emit(SERVER_MSG.assigned, { slot: 0, faction: Faction.Bathyarch });

/** The room's state comes in, at this phase. */
const stateIn = (phase: MatchPhase) => (world: Mounted) => world.room.changeState(readyRoom(phase));

/** The two ways a match ends (`MatchRoom`), and the words its result opens on. */
const ENDINGS = [
  {
    what: 'a match',
    props: {},
    verdict: 'The water is yours',
    end: (world: Mounted): void =>
      world.room.changeState({ ...readyRoom(MatchPhase.Ended), winnerSlot: 0 }),
  },
  {
    what: 'a mission',
    props: { missionId: 'prologue-sorrowgate' },
    verdict: 'Mission complete',
    end: (world: Mounted): void => {
      world.room.emit(SERVER_MSG.missionOver, {
        missionId: 'prologue-sorrowgate',
        outcome: MissionOutcome.Complete,
        epilogue: 'Fourteen out.',
        objectives: [],
        scenes: [],
      });
      world.room.changeState(readyRoom(MatchPhase.Ended));
    },
  },
];

/** Every order of a few things, each of them once. */
function orders<T>(of: readonly T[]): T[][] {
  if (of.length < 2) return [[...of]];
  return of.flatMap((first, i) =>
    orders([...of.slice(0, i), ...of.slice(i + 1)]).map((rest) => [first, ...rest])
  );
}

/** What stands over the water at this moment, by the names §2 and §9.5 give it. */
function standing(world: Mounted) {
  const up = new Set(
    world.tree.root
      .findAll((node) => typeof node.type === 'string')
      .flatMap((node) => String(node.props.className ?? '').split(' '))
  );
  return {
    notice: up.has('game-overlay'),
    menu: up.has('esc-menu'),
    room: up.has('lobby'),
    hud: !up.has('game-root-ashore'),
    panels: up.has('contact-log'),
    result: up.has('result') || up.has('mission-result'),
    inert: world.hosts.get('game-under')?.inert === true,
  };
}

/** Every string the panel's SIG chip renders, descending through it. */
function ceilingChip(world: Mounted): string {
  const found = world.tree.root.findAll(
    (node) => typeof node.type === 'string' && node.props.className === 'objectives-ceiling'
  );
  assert.equal(found.length, 1, 'exactly one ceiling chip is on screen');
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string' || typeof node === 'number') out.push(String(node));
    else if (node !== null && typeof node === 'object' && 'children' in node) {
      (node as { children: unknown[] }).children.forEach(walk);
    }
  };
  found[0]!.children.forEach(walk);
  return out.join('');
}

/** The audio device this mount will open, so teardown can be checked. */
let audioContext = installHeadlessAudio();

beforeEach(() => {
  audioContext = installHeadlessAudio();
  installStorage();
});

afterEach(() => {
  // The page's world view outlives a mount by design (#1458); a test is a page.
  worldView.dispose();
  uninstallHeadlessAudio();
  const g = globalThis as unknown as { window: Record<string, unknown> };
  clearStorage();
  delete g.window.__audioProbe;
  delete g.window.__perspectiveProbe;
  delete g.window.__hazardProbe;
});

describe('the shell: booting', () => {
  it('selects the tutorial look by mission and does not retain it on the next map-only entry', async () => {
    for (const missionId of ['prologue-sorrowgate', undefined, 'bathyarch-1-ultimatum']) {
      const world = await mount({ props: { mapId: 'sorrowgate', missionId } });
      try {
        await joinMatch(world);
        const g = globalThis as unknown as {
          window: { __perspectiveProbe: () => { look: string } };
        };
        assert.equal(
          g.window.__perspectiveProbe().look,
          missionId === 'prologue-sorrowgate' ? 'sorrowgate' : 'standard'
        );
        const options = world.net.callOf('joinOrCreate')?.options;
        assert.ok(options && typeof options === 'object' && 'missionId' in options);
        assert.equal(options.missionId, missionId ?? '');
      } finally {
        await world.unmount();
      }
      // The prologue's view is the page's world and outlives the session; the
      // next map-only entry ends it, and the others go with their match.
      assert.equal(world.gl.disposed, missionId !== 'prologue-sorrowgate');
    }
    assert.equal(worldView.current, null, 'a skirmish view ended the world first');
  });

  it('builds the two canvases in the order the compositing needs', async () => {
    const world = await mount();
    try {
      // The world under the glass: the conn view's host must exist before the
      // Pixi host, because the chart draws every world mark through the
      // conn's camera and composites over it.
      const json = JSON.stringify(world.tree.toJSON());
      const conn = json.indexOf('perspective-host');
      const glass = json.indexOf('glass-host');
      const chart = json.indexOf('game-host');
      assert.ok(conn > 0 && glass > 0 && chart > 0, 'all three hosts rendered');
      assert.ok(conn < chart, 'the world is under the chart');
      // The HUD's panes stand on the world and under the chart, so a pane's
      // backdrop is the water and never a mark (ui-ux.md §12.5, rule 7).
      assert.ok(conn < glass && glass < chart, 'the glass is between the two');
      // Five: `.game-under` is ref'd as well, so one `inert` can silence
      // everything the esc menu floats over (ui-ux.md §9.5), and so is the
      // pane the wait for the room is said in (§14).
      assert.equal(world.hosts.size, 5, 'each ref got its own element');
      assert.notEqual(
        world.hosts.get('perspective-host'),
        world.hosts.get('game-host'),
        'and the two canvases do not share one'
      );
    } finally {
      await world.unmount();
    }
  });

  it('boots all four subsystems and connects', async () => {
    const world = await mount();
    try {
      assert.ok(world.net.callOf('joinOrCreate') !== undefined, 'the socket joined a room');
      assert.ok(world.app.renderer !== null, 'the chart initialised');
      assert.ok(world.gl.ledger.frames > 0, 'the conn view is rendering frames');

      const g = globalThis as unknown as { window: Record<string, () => unknown> };
      assert.equal(typeof g.window.__audioProbe, 'function', 'the mix exposed its probe');
      assert.equal(
        typeof g.window.__perspectiveProbe,
        'function',
        'and the conn view exposed its own'
      );
      // Joined is not yet in: the notice stands until the seat and the match's
      // own state are (docs/ui-ux.md §2).
      await joinMatch(world);
      world.room.changeState(readyRoom(MatchPhase.Playing));
      await world.settle();
      assert.equal(shows(world.tree, 'Listening…'), false, 'the overlay stepped aside');
    } finally {
      await world.unmount();
    }
  });

  it('joins with the name, map and door the shell was given', async () => {
    const world = await mount({ props: { playerName: 'Anholt', mapId: 'sorrowgate' } });
    try {
      assert.deepEqual(world.net.callOf('joinOrCreate')?.options, {
        name: 'Anholt',
        mapId: 'sorrowgate',
        missionId: '',
      });
    } finally {
      await world.unmount();
    }
  });

  it('takes no seat on a device that cannot render the world', async () => {
    // The branch a screenshot review can never reach: a machine that can take
    // the screenshot has a GPU. Refusing the seat is the point — a commander
    // who cannot see the water should not be occupying one.
    // One with WebGL that cannot draw the lit world is told the same: there is
    // one graphics standard, and nothing plainer behind it (gate 6).
    const said = mock.method(console, 'error', () => {});
    for (const lacks of [{ webgl: false }, { litWorld: false }]) {
      const world = await mount(lacks);
      try {
        assert.ok(shows(world.tree, 'No light in the water'), 'it says so plainly');
        assert.equal(world.net.calls.length, 0, 'and never joined a room');
        assert.equal(world.gl.ledger.frames, 0, 'nothing was rendered');
      } finally {
        await world.unmount();
      }
    }
    said.mock.restore();
  });

  it('says so in the middle of a match whose display comes back unable to draw it', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      assert.equal(shows(world.tree, 'No light in the water'), false);
      world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      await world.settle();
      assert.equal(shows(world.tree, 'No light in the water'), false, 'a loss may yet be mended');
      world.gl.extensionNames.delete('EXT_color_buffer_float');
      world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      await world.settle();
      assert.ok(shows(world.tree, 'No light in the water'));
    } finally {
      await world.unmount();
    }
  });

  it('takes no seat on a display that fails while the HUD is starting', async () => {
    // A placed mission's world is the unlit chart until its ground comes, so
    // nothing there asks the display for a lit frame: the shell has to.
    for (const props of [{}, { mapId: 'sorrowgate', missionId: 'prologue-sorrowgate' }]) {
      let start!: () => void;
      const world = await mount({ slowHud: new Promise((resolve) => (start = resolve)), props });
      try {
        assert.equal(world.net.calls.length, 0, 'the premise: the room is not asked yet');
        await spoilDisplay(world);
        start();
        await world.settle();
        assert.ok(shows(world.tree, 'No light in the water'));
        assert.equal(world.net.calls.length, 0, 'nor after it');
        // The way in ended there, so a display that is mended has no match to go back to.
        await mendDisplay(world);
        assert.ok(shows(world.tree, 'No light in the water'), 'and the way out stays');
      } finally {
        await world.unmount();
      }
    }
  });

  it('takes that notice down once the display can draw the match again (§14)', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      stateIn(MatchPhase.Playing)(world);
      await world.settle();
      await spoilDisplay(world);
      assert.ok(standing(world).notice && standing(world).inert, 'the premise: it is up');
      const { frames } = world.gl.ledger;
      await mendDisplay(world);
      assert.equal(standing(world).notice, false);
      assert.equal(standing(world).inert, false, 'the HUD answers again');
      pumpAnimationFrames();
      assert.ok(world.gl.ledger.frames > frames, 'and the match is drawn');
    } finally {
      await world.unmount();
    }

    // Mended before the HUD is up, it goes on to the room as if nothing had been wrong.
    let start!: () => void;
    const slow = await mount({ slowHud: new Promise((resolve) => (start = resolve)) });
    try {
      await spoilDisplay(slow);
      assert.ok(shows(slow.tree, 'No light in the water'), 'the premise: it is up');
      await mendDisplay(slow);
      start();
      await slow.settle();
      assert.equal(slow.net.calls.length, 1, 'the room is asked');
      assert.equal(shows(slow.tree, 'No light in the water'), false, 'with nothing over it');
    } finally {
      await slow.unmount();
    }
  });

  it('sends no order from under that notice (§14)', async () => {
    // The match goes on without the player, and its keys are heard on the window
    // whatever stands over it: a press meant for the notice would move the fleet.
    const world = await mount();
    const { room } = world;
    const press = async (): Promise<void> => {
      for (const code of ['Digit0', 'KeyS']) dispatchWindow('keydown', { code });
      await world.settle();
    };
    try {
      await joinMatch(world);
      stateIn(MatchPhase.Playing)(world);
      room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      await world.settle();
      await press();
      assert.equal(room.sentOf(CLIENT_MSG.depth).length, 1, 'the premise: the keys give an order');

      await spoilDisplay(world);
      const before = room.sent.length;
      await press();
      assert.equal(room.sent.length, before, 'and give none under the notice');
      assert.ok(standing(world).inert, 'nor does Tab reach a button under it');
    } finally {
      await world.unmount();
    }
  });

  it('gives a live seat up only once its cost is named (§9.5)', async () => {
    let exits = 0;
    const world = await mount({ props: { onExit: () => exits++ } });
    const press = async (label: string): Promise<void> => {
      const [button] = world.tree.root.findAll(
        (node) => node.type === 'button' && node.children.join('') === label
      );
      assert.ok(button !== undefined, `there is a ${label}`);
      await act(async () => (button.props as { onClick(): void }).onClick());
    };
    try {
      await joinMatch(world);
      stateIn(MatchPhase.Playing)(world);
      await world.settle();
      await spoilDisplay(world);
      await press('Return to port');
      assert.equal(exits, 0, 'one press says what it costs');
      assert.ok(shows(world.tree, 'you will not see how the match ends'));
      // With a second commander seated, going ends the match for both.
      world.room.seat('seat-2', { name: 'Korrin', slot: 1, ready: true });
      await world.settle();
      assert.ok(shows(world.tree, 'Leaving ends the match as your loss'));
      await press('Abandon the water');
      assert.equal(exits, 1);
    } finally {
      await world.unmount();
    }
  });

  it('promises a seat only while the room holds one (§14)', async () => {
    // Outside a match under way the room lets a dropped seat go at once
    // (`MatchRoom.onDrop`), so a reload would keep nothing.
    const world = await mount();
    try {
      await joinMatch(world);
      stateIn(MatchPhase.Lobby)(world);
      await world.settle();
      assert.ok(standing(world).room, 'the premise: the ready room is up');
      await spoilDisplay(world);
      assert.ok(shows(world.tree, 'No light in the water'));
      assert.equal(shows(world.tree, 'Your seat is held'), false);
      stateIn(MatchPhase.Playing)(world);
      await world.settle();
      assert.ok(shows(world.tree, 'Your seat is held'), 'the match has begun, and holds it');
    } finally {
      await world.unmount();
    }
  });

  it('gives that notice’s place to a lost signal and to a closed room (§14)', async () => {
    // Neither is a time to reload or to leave: a page would not load, and a
    // leave sent down a dead line gives nothing up.
    const world = await mount();
    try {
      await joinMatch(world);
      stateIn(MatchPhase.Playing)(world);
      await world.settle();
      await spoilDisplay(world);
      world.room.drop();
      await world.settle();
      assert.ok(shows(world.tree, 'Signal lost'));
      assert.equal(shows(world.tree, 'No light in the water'), false);
      assert.ok(standing(world).inert, 'and the HUD stays silent under it');
      world.room.finishLeave(4002);
      await world.settle();
      assert.ok(shows(world.tree, 'Connection closed'));
      assert.equal(shows(world.tree, 'No light in the water'), false);
    } finally {
      await world.unmount();
    }
  });

  it('stands that notice in the menu’s place, and aside for the result (§9.5, §14)', async () => {
    for (const { what, props, verdict, end } of ENDINGS) {
      const world = await mount({ props });
      try {
        // With its ground, which is what the display has to draw: a mission's
        // world without one is the chart, and unlit.
        await joinMatch(world);
        stateIn(MatchPhase.Playing)(world);
        await world.settle();
        dispatchWindow('keydown', { code: 'Escape' });
        await world.settle();
        assert.ok(standing(world).menu, 'the premise: the menu is up as the display goes');

        await spoilDisplay(world);
        for (const when of ['as it comes up', 'after a press of Escape']) {
          const { notice, menu, inert } = standing(world);
          assert.ok(notice && shows(world.tree, 'No light in the water'), `${what}, ${when}`);
          assert.equal(menu, false, `no menu stands with it, ${when}`);
          assert.ok(inert, `and Tab reaches nothing under it, ${when}`);
          dispatchWindow('keydown', { code: 'Escape' });
          await world.settle();
        }

        // An outcome is seen the moment it exists, and it needs no water behind it.
        end(world);
        await world.settle();
        const { notice, menu, result, inert } = standing(world);
        assert.ok(result && shows(world.tree, verdict), `the result of ${what}`);
        assert.ok(!notice && !menu, 'with nothing over it');
        assert.equal(inert, false, 'and buttons that answer');
      } finally {
        await world.unmount();
      }
    }
  });
});

describe('the shell: what it wires to what', () => {
  it('gives a server message to both painters, not just the chart', async () => {
    const world = await mount();
    try {
      await joinMatch(world);

      // The conn view's own probe is the evidence it was told: it reports the
      // terrain it built and the seat it was assigned. A shell that handed
      // terrain to the chart alone would leave the world a void under a
      // working HUD, and the HUD would look fine.
      const g = globalThis as unknown as {
        window: { __perspectiveProbe: () => Record<string, number> };
      };
      assert.ok(world.gl.ledger.triangles > 0, 'the conn view built the ground it was sent');
      assert.equal(g.window.__perspectiveProbe().units, 0, 'and has no force yet');

      const snapshot = cannedSnapshot(100);
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, snapshot, 0));
      await world.settle();

      assert.equal(g.window.__perspectiveProbe().units, 4, 'the snapshot reached the conn view');
      assert.equal(g.window.__perspectiveProbe().ordnance, 2, 'ordnance and all');
    } finally {
      await world.unmount();
    }
  });

  it('puts the strip’s explanations in the DOM, over the canvas that drew them', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      // The strip is in-match chrome, so the room has to be out of the lobby
      // before it exists at all — the ready room is what §2's console replaces.
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      await world.settle();

      // §2's strip is Pixi text and its explanations are DOM controls laid over
      // it, so the two halves are wired here and nowhere else: the renderer
      // reports the boxes and this shell renders them. Neither half's own test
      // can see the join — `readouts.test.ts` supplies its own boxes and its
      // own host, and `rendererStrip.test.ts` never mounts the shell — which is
      // exactly what CLAUDE.md says this file is for.
      const controls = world.tree.root.findAll(
        (node) =>
          typeof node.type === 'string' &&
          String((node.props as { className?: string }).className ?? '') === 'readout'
      );
      assert.ok(controls.length > 0, 'the strip is explained at all');
      const names = controls.map((control) =>
        String((control.props as { 'aria-label'?: string })['aria-label'] ?? '')
      );
      assert.ok(
        names.some((name) => name.startsWith('NODULES')),
        `a control carries the strip's own text (got ${names.join(' | ')})`
      );

      // And the canvas it forwards a wheel to is the *Pixi* one. `GameCanvas`
      // holds two hosts of the same type — the conn view's is a sibling — and a
      // wheel sent to the three.js canvas would be silently lost, since the
      // zoom listener is on the glass.
      const chartCanvas = world.hosts.get('game-host')!.querySelector('canvas');
      assert.ok(chartCanvas !== null, 'the Pixi canvas is inside the host that was handed over');
      let delivered = 0;
      chartCanvas.addEventListener('wheel', () => {
        delivered++;
      });
      const layer = world.tree.root.find(
        (node) =>
          typeof node.type === 'string' &&
          String((node.props as { className?: string }).className ?? '') === 'readouts'
      );
      await act(async () => {
        (layer.props as { onWheel: (e: unknown) => void }).onWheel({
          deltaY: -120,
          clientX: 40,
          clientY: 20,
        });
      });
      assert.equal(delivered, 1, 'a wheel over a readout still reaches the view that zooms');
    } finally {
      await world.unmount();
    }
  });

  it('drives the mix from the Echo tick, never from a frame', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      const g = globalThis as unknown as {
        window: { __audioProbe: () => { state: string; contactVoices: number } };
      };

      // Silent until touched: a context built without a gesture is refused by
      // the browser, so the shell arms the unlock and waits (§12).
      assert.equal(g.window.__audioProbe().state, 'idle', 'no gesture, no device');
      await firstGesture(world);
      assert.equal(g.window.__audioProbe().state, 'running', 'the first touch opens it');

      // Frames alone must not move the mix: anything smoother than the tick
      // would imply knowledge the server did not send.
      await world.settle();
      await world.settle();
      assert.equal(g.window.__audioProbe().contactVoices, 0, 'frames alone voiced nothing');

      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      await world.settle();
      assert.ok(
        g.window.__audioProbe().contactVoices > 0,
        'the Echo tick is what the mix moves on'
      );
    } finally {
      await world.unmount();
    }
  });

  it('sounds from the start on a page its player has already touched (#2229)', async () => {
    // The click that opened the match is a gesture, and it is over before the
    // match is on screen. Waiting for another, a player who sat and listened to
    // a mission heard none of it, and its first lines all at once on a click.
    Object.defineProperty(globalThis.navigator, 'userActivation', {
      configurable: true,
      value: { hasBeenActive: true, isActive: false },
    });
    const world = await mount();
    try {
      await joinMatch(world);
      const g = globalThis as unknown as { window: { __audioProbe: () => { state: string } } };
      assert.equal(g.window.__audioProbe().state, 'running');
    } finally {
      await world.unmount();
      Object.defineProperty(globalThis.navigator, 'userActivation', {
        configurable: true,
        value: undefined,
      });
    }
  });

  it('lets the mix go of the picture at a result and at a lost signal (#1326)', async () => {
    // A voice stops only on a frame that leaves its contact out, and the mix
    // hears frames only on a snapshot: every voice used to hold its last level
    // under the result card and the reconnect overlay. The deciding tick's
    // snapshot follows the result of a mission, so the result cases send one
    // too, in that order: the order a first fix that let go at the result alone
    // never met.
    type Probe = { window: { __audioProbe: () => { contactVoices: number } } };
    const g = globalThis as unknown as Probe;
    for (const end of ['result', 'mission', 'drop'] as const) {
      const world = await mount();
      try {
        await joinMatch(world);
        await firstGesture(world);
        world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
        await world.settle();
        assert.ok(g.window.__audioProbe().contactVoices > 0, `${end}: the premise, voices`);
        if (end === 'result') world.room.emit(SERVER_MSG.gameOver, { winnerSlot: 1 });
        else if (end === 'mission') {
          world.room.emit(SERVER_MSG.missionOver, {
            missionId: 'test-mission',
            outcome: MissionOutcome.Complete,
            epilogue: '',
            objectives: [],
          });
        } else world.room.drop();
        if (end !== 'drop') {
          world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(112), 1));
        }
        await world.settle();
        assert.equal(g.window.__audioProbe().contactVoices, 0, `${end}: a voice held on`);
      } finally {
        await world.unmount();
      }
    }
  });

  it('tells the player of a link that stalls, and lets the mix go of the picture (#2242)', async () => {
    // The socket stays open and says nothing, so no drop is raised here: the
    // match goes quiet, and the shell has to say so by itself.
    type Probe = { window: { __audioProbe: () => { contactVoices: number } } };
    const g = globalThis as unknown as Probe;
    mock.timers.enable({ apis: ['setInterval'] });
    const world = await mount();
    try {
      await joinMatch(world);
      await firstGesture(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      await world.settle();
      assert.ok(g.window.__audioProbe().contactVoices > 0, 'the premise, voices');
      assert.equal(shows(world.tree, 'Signal lost'), false);

      for (let s = 0; s < LIFECYCLE.STALL_NOTICE_S; s += 1) mock.timers.tick(1000);
      await world.settle();
      assert.ok(shows(world.tree, 'Signal lost'), 'the player is told');
      assert.equal(g.window.__audioProbe().contactVoices, 0, 'a voice held on');

      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(112), 1));
      await world.settle();
      assert.equal(shows(world.tree, 'Signal lost'), false, 'and told when it is back');
      assert.ok(g.window.__audioProbe().contactVoices > 0, 'with the water sounding again');
    } finally {
      await world.unmount();
      mock.timers.reset();
    }
  });

  it('hears and writes the loss that decided a skirmish, sent just before its result (#2233)', async () => {
    type Probe = { window: { __audioProbe: () => { selfCues: Record<string, number> } } };
    const g = globalThis as unknown as Probe;
    const world = await mount();
    try {
      await joinMatch(world);
      await firstGesture(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      const last = cannedSnapshot(112);
      const loss = { structure: StructureKind.Bastion, x: 1200, y: 800 };
      last.selfEvents = [{ kind: SelfEventKind.Lost, unitId: 900, loss }];
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, last, 1));
      world.room.emit(SERVER_MSG.gameOver, { winnerSlot: 1 });
      await world.settle();
      assert.equal(g.window.__audioProbe().selfCues.Lost, 1, 'the result cut it off');
      assert.ok(shows(world.tree, 'Bastion lost'), 'and nothing on the screen names it');
    } finally {
      await world.unmount();
    }
  });

  it('hears a rematch after letting the last match go (#1326)', async () => {
    // What keeps the deciding tick's snapshot silent must not keep the next
    // match's: a rematch reuses the room, and Ended → Playing is its mark.
    type Probe = { window: { __audioProbe: () => { contactVoices: number } } };
    const g = globalThis as unknown as Probe;
    const world = await mount();
    try {
      await joinMatch(world);
      await firstGesture(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      await world.settle();
      world.room.emit(SERVER_MSG.gameOver, { winnerSlot: 1 });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(112), 1));
      world.room.changeState({ phase: MatchPhase.Ended });
      await world.settle();
      assert.equal(g.window.__audioProbe().contactVoices, 0, 'the premise: the result let go');

      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(12), 2));
      await world.settle();
      assert.ok(g.window.__audioProbe().contactVoices > 0, 'the rematch played in silence');
    } finally {
      await world.unmount();
    }
  });

  it('turns a mission line into a log row and a hail at once', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      await firstGesture(world);
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      world.room.emit(SERVER_MSG.missionLine, {
        tick: 120,
        speaker: 'Marr',
        text: 'Hold your depth.',
        voice: 'concern',
        speakerId: 'marr',
      });
      // A line is buffered onto the Echo cadence, so the tick after it is what
      // hails it — the log row and the hail are one event (§13), and this is
      // the beat they share.
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(200), 10));
      await world.settle();

      const g = globalThis as unknown as { window: { __audioProbe: () => { speechCues: number } } };
      // §13: the log row and the hail are one event, so a shell that fired
      // only one of them would be splitting it.
      assert.equal(g.window.__audioProbe().speechCues, 1, 'the line was hailed');
    } finally {
      await world.unmount();
    }
  });

  it('hails the deciding tick’s line at the result, not at a rematch (#1333)', async () => {
    // The room sends a result before that tick's snapshot and its lines after
    // it, and steps no further, so the line lands with nothing behind it. The
    // order here is the wire's (MatchRoom.update); the fix this replaced
    // waited for a snapshot this order never sends.
    type Probe = { window: { __audioProbe: () => { speechCues: number } } };
    const g = globalThis as unknown as Probe;
    const world = await mount();
    try {
      await joinMatch(world);
      await firstGesture(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      world.room.emit(SERVER_MSG.missionOver, {
        missionId: 'test-mission',
        outcome: MissionOutcome.Complete,
        epilogue: '',
        objectives: [],
      });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(112), 1));
      world.room.emit(SERVER_MSG.missionLine, {
        tick: 112,
        speaker: 'Marr',
        text: 'That is the last of them.',
        voice: 'concern',
        speakerId: 'marr',
      });
      world.room.changeState({ phase: MatchPhase.Ended });
      await world.settle();
      assert.equal(g.window.__audioProbe().speechCues, 1, 'the line was hailed with its row');

      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(12), 2));
      await world.settle();
      assert.equal(g.window.__audioProbe().speechCues, 1, 'and the rematch did not hail it again');
    } finally {
      await world.unmount();
    }
  });

  it('speaks nothing the last match queued at a rematch’s start (#1333)', async () => {
    // A line that reached the shell before the first gesture opened the
    // device waits in the mix's queue; the rematch clears its log, and must
    // clear that queue too, or its first tick hails a line from the last run.
    type Probe = { window: { __audioProbe: () => { speechCues: number } } };
    const g = globalThis as unknown as Probe;
    const world = await mount();
    try {
      await joinMatch(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.missionLine, {
        tick: 60,
        speaker: 'Marr',
        text: 'Hold your depth.',
        voice: 'concern',
        speakerId: 'marr',
      });
      world.room.emit(SERVER_MSG.missionOver, {
        missionId: 'test-mission',
        outcome: MissionOutcome.Lost,
        epilogue: '',
        objectives: [],
      });
      world.room.changeState({ phase: MatchPhase.Ended });
      await world.settle();

      world.room.changeState({ phase: MatchPhase.Playing });
      await world.settle();
      await firstGesture(world);
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(12), 0));
      await world.settle();
      assert.equal(g.window.__audioProbe().speechCues, 0, 'a line from the last run was hailed');
    } finally {
      await world.unmount();
    }
  });

  it('groans while the mission’s ground is failing, says so, and stops at the close (#2232)', async () => {
    // The view is sent when it changes and the mix is told on every tick, so the
    // shell holds one for the other. In the wire's order: a tick's snapshot goes
    // before its view, and a result before both.
    type Probe = { window: { __audioProbe: () => { complaint: number | null } } };
    const g = globalThis as unknown as Probe;
    const heard = () => g.window.__audioProbe().complaint;
    const world = await mount();
    try {
      await joinMatch(world);
      await firstGesture(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      const text = 'The dome is groaning.';
      const failing = { ...cannedMissionView(), complaint: { level: 1 as const, text } };
      world.room.emit(SERVER_MSG.mission, failing);
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      await world.settle();
      assert.equal(heard(), 1);
      assert.ok(shows(world.tree, text), 'a muted player is told nothing');

      world.room.emit(SERVER_MSG.missionOver, {
        missionId: 'prologue-sorrowgate',
        outcome: MissionOutcome.Lost,
        epilogue: '',
        objectives: [],
      });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(112), 1));
      world.room.emit(SERVER_MSG.mission, cannedMissionView());
      world.room.changeState({ phase: MatchPhase.Ended });
      await world.settle();
      assert.equal(heard(), null, 'it groaned on under the result');

      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(12), 2));
      await world.settle();
      assert.equal(heard(), null, 'and into the rematch');
    } finally {
      await world.unmount();
    }
  });

  it('carries the silence order’s reading from the Echo tick to the panel', async () => {
    // #623 criterion 8. The reading rides the Echo snapshot and the rest of the
    // panel rides the mission view, so the two reach this shell on different
    // channels and it is the shell that puts them back together. That is
    // precisely the join a composition root gets wrong, and neither the panel's
    // own tests (which are handed the prop) nor the server's (which never build
    // a panel) can see it dropped.
    const world = await mount();
    try {
      await joinMatch(world);
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.mission, cannedMissionView());
      world.room.emit(
        SERVER_MSG.echo,
        encodeEcho(
          null,
          { ...cannedSnapshot(100), boundSig: { peak: 6, ceiling: 20, setName: 'flight' } },
          0
        )
      );
      await world.settle();

      // The word rides the same object as the numbers (#623 criterion 9), so
      // the join this test is about carries all three or none — which is the
      // argument for it living on `BoundSig` rather than on the mission view,
      // where it would have been a fourth thing for the shell to lose.
      assert.equal(
        ceilingChip(world),
        'flight SIG 006 / 020',
        'the reading off the snapshot reached the panel beside the ceiling it is held to'
      );
    } finally {
      await world.unmount();
    }
  });

  it('shows the map it was told about, and the ready room with it', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      world.room.changeState(readyRoom(MatchPhase.Lobby));
      await world.settle();

      assert.ok(shows(world.tree, 'Smoke Basin'), 'the map name came off the map message');
      assert.ok(shows(world.tree, 'Marr'), 'and the roster off the schema');
    } finally {
      await world.unmount();
    }
  });

  it('keeps listening while the room never answers, and still tears down', async () => {
    // A join nobody completes — distinct from one that fails, which the
    // tests of a failed join below hold. The client waits, and the overlay says so.
    const world = await mount({ hang: true });
    try {
      assert.ok(shows(world.tree, 'Listening…'), 'the overlay stands while the seat is unanswered');
      assert.ok(world.app.renderer !== null, 'the chart booted anyway');
      assert.ok(world.gl.ledger.frames > 0, 'and so did the world under it');
    } finally {
      await world.unmount();
    }
    assert.equal(world.app.destroyed, true, 'leaving mid-connect still releases the devices');
  });

  it('reports a lost signal without tearing the match down', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      world.room.raiseError(4212, 'room is locked');
      await world.settle();
      assert.ok(shows(world.tree, 'No signal'), 'the player is told');
      // docs/ui-ux.md §14: an error once joined is not one the client can
      // explain, so the room's text stays under the sentence — and it is not
      // a server that never answered, which the join's sentence would claim.
      assert.ok(shows(world.tree, 'The connection to the match failed.'));
      assert.ok(shows(world.tree, '4212: room is locked'), 'something to quote in a report');
      assert.equal(shows(world.tree, 'not answering'), false);
      assert.ok(world.app.renderer !== null, 'and the chart is still standing');
    } finally {
      await world.unmount();
    }
  });
});

describe('the shell: the glass over the water', () => {
  it('makes everything under the esc menu inert while it is up', async () => {
    // §9.5: the menu is glass rather than blackout, so the match behind it is
    // still on screen and still full of live controls. One `inert` on the
    // `.game-under` wrapper is what stops Tab walking down into them — the
    // wrapper exists for nothing else, and this is the only place the write
    // is observable in software. *That the flag does what it says* is the
    // browser's, and is driven in one (#515).
    const world = await mount();
    try {
      await joinMatch(world);
      const under = world.hosts.get('game-under');
      assert.notEqual(under, undefined, "the wrapper one `inert` covers is ref'd");
      assert.equal(under?.inert, false, 'and the water keeps its controls until asked');

      // Escape with nothing left to cancel is the way out of the water — the
      // renderer raises it, the shell decides, so this is the whole path.
      dispatchWindow('keydown', { code: 'Escape' });
      await world.settle();
      assert.ok(shows(world.tree, 'Holding station'), 'the menu came up');
      assert.equal(under?.inert, true, 'and took the tab order with it');

      dispatchWindow('keydown', { code: 'Escape' });
      await world.settle();
      assert.equal(shows(world.tree, 'Holding station'), false, 'the menu stepped back out');
      assert.equal(under?.inert, false, 'and gave the water its controls back');
    } finally {
      await world.unmount();
    }
  });

  it('holds back the browser’s menu for a press on the water, wherever it ends, and for no other', async () => {
    // A right drag turns the camera in every match (#2370), and Windows asks for
    // the menu as the button comes up, which can be over the orders or a log. A
    // right click that began there is a player copying a line of it (§9).
    const world = await mount();
    try {
      const root = world.tree.root.find((node) =>
        /^game-root( |$)/.test(String(node.props.className))
      );
      const water = world.hosts.get('game-host');
      assert.notEqual(water, undefined, 'the premise: the water’s own element');
      const panel = {};
      const press = (target: unknown, button = 2, buttons = button === 2 ? 2 : 1) =>
        root.props.onMouseDownCapture({ target, button, buttons });
      const held = (): boolean => {
        let prevented = false;
        root.props.onContextMenu({ preventDefault: () => (prevented = true) });
        return prevented;
      };
      press(water);
      assert.equal(held(), true, 'a drag off the water, over a panel');
      assert.equal(held(), false, 'and the menu key after it, which no press began');
      press(panel);
      assert.equal(held(), false, 'a right click on a log entry');
      press(water);
      press(panel, 0);
      assert.equal(held(), false, 'a left press on a panel since');
      // The left + right drag, whichever button lands first (§9).
      press(water);
      press(water, 0, 3);
      assert.equal(held(), true, 'the right button first, then the left');
      press(water, 0);
      press(water, 2, 3);
      assert.equal(held(), true, 'the left button first, then the right');
    } finally {
      await world.unmount();
    }
  });

  it('puts the HUD away until there is a match for it to report (§2)', async () => {
    // Behind a wait, a refusal and the ready room it holds only dashes, in the
    // card no menu wears. A signal lost mid-match is the other case: the HUD
    // has figures then, and stands frozen under the notice.
    const away = (world: Mounted): boolean =>
      world.tree.root.findAll(
        (node) =>
          typeof node.type === 'string' &&
          String(node.props.className).split(' ').includes('game-root-ashore')
      ).length > 0;
    for (const [what, options] of [
      ['a join nobody answers', { hang: true }],
      ['a join that failed', { refuse: true }],
    ] as const) {
      const world = await mount(options);
      try {
        assert.ok(away(world), `behind ${what}`);
        // And its notice stands in the root and in nothing else, which is the
        // place `menuGlass.test.ts` clears of what would flatten its glass.
        const notice = world.tree.root.findAll(
          (node) => typeof node.type === 'string' && node.props.className === 'game-overlay'
        );
        assert.equal(notice.length, 1);
        assert.match(String(notice[0]!.parent!.props.className), /^game-root( |$)/);
      } finally {
        await world.unmount();
      }
    }
    const world = await mount();
    try {
      await joinMatch(world);
      world.room.changeState(readyRoom(MatchPhase.Lobby));
      await world.settle();
      assert.ok(away(world), 'behind the ready room');
      world.room.changeState(readyRoom(MatchPhase.Playing));
      await world.settle();
      assert.equal(away(world), false, 'and it stands once the match is under way');
      world.room.raiseError(4212, 'room is locked');
      await world.settle();
      assert.ok(shows(world.tree, 'No signal'));
      assert.equal(away(world), false, 'a match lost keeps the figures it had');
    } finally {
      await world.unmount();
    }
  });

  it('keeps the wait up until the seat and the match are both in (§2)', async () => {
    // They follow the join in messages of their own, in either order. Between
    // them there is no HUD to stand up and no navy to dress a panel in, so a
    // notice that went with the join left bare water, then a log on no glass.
    const listening = (world: Mounted): boolean => shows(world.tree, 'Listening…');
    const panels = (world: Mounted): string[] =>
      ['contact-log', 'objectives', 'readouts'].filter(
        (className) =>
          world.tree.root.findAll(
            (node) =>
              typeof node.type === 'string' &&
              String(node.props.className).split(' ').includes(className)
          ).length > 0
      );
    const playing = stateIn(MatchPhase.Playing);
    for (const props of [{}, { missionId: 'prologue-sorrowgate' }]) {
      for (const [first, second] of [
        [playing, seatIn],
        [seatIn, playing],
      ] as const) {
        const world = await mount({ props });
        try {
          assert.ok(listening(world), 'joined, and nothing in');
          first(world);
          await world.settle();
          assert.ok(listening(world), 'one of the two is no match yet');
          assert.deepEqual(panels(world), [], 'and no panel stands on it');
          second(world);
          await world.settle();
          assert.equal(listening(world), false, 'both, and the wait is over');
          assert.ok(panels(world).includes('contact-log'), 'the log comes up with the HUD');
        } finally {
          await world.unmount();
        }
      }
    }
    // A seat resumed into a match that ended while it was away: its result is a
    // pane of the seat's glass too, so it waits as the panels do.
    for (const { what, props, verdict, end } of ENDINGS) {
      const over = await mount({ props });
      try {
        end(over);
        await over.settle();
        assert.ok(listening(over), `no seat, so no navy to dress ${what}'s result in`);
        assert.equal(shows(over.tree, verdict), false, 'and none stands under the notice');
        seatIn(over);
        await over.settle();
        assert.equal(listening(over), false);
        assert.ok(shows(over.tree, verdict), 'the verdict, once there is a navy');
      } finally {
        await over.unmount();
      }
    }
    // The way out of a wait that never ends is the menu, and it is not covered.
    const stuck = await mount();
    try {
      dispatchWindow('keydown', { code: 'Escape' });
      await stuck.settle();
      assert.ok(shows(stuck.tree, 'Holding station'));
      assert.equal(listening(stuck), false, 'the notice stands aside for it');
    } finally {
      await stuck.unmount();
    }
    // A ready room is what a skirmish waits for, whether or not the seat is in.
    const room = await mount();
    try {
      room.room.changeState(readyRoom(MatchPhase.Lobby));
      await room.settle();
      assert.equal(listening(room), false);
      assert.ok(shows(room.tree, 'Standing by'));
    } finally {
      await room.unmount();
    }
  });

  it('ends the wait of a second match, seated before its first frame (§2)', async () => {
    // The page keeps the last match's dress, a module binding, and a tab nobody
    // is looking at runs no frame while the next one joins. So the first frame
    // of the new HUD is already in glass, and that is still the first one.
    const listening = (world: Mounted): boolean => shows(world.tree, 'Listening…');
    for (const faction of [Faction.Bathyarch, Faction.Pelagia]) {
      const first = await mount();
      await joinMatch(first);
      first.room.changeState(readyRoom(MatchPhase.Playing));
      await first.settle();
      assert.equal(listening(first), false, 'the premise: a match under way');
      await first.unmount();

      const second = await mount({ hidden: true });
      try {
        second.room.emit(SERVER_MSG.assigned, { slot: 0, faction });
        second.room.changeState(readyRoom(MatchPhase.Playing));
        await second.settle();
        assert.ok(listening(second), 'nothing is drawn, so nothing is shown');
        second.show();
        await second.settle();
        assert.equal(listening(second), false, 'and the wait ends with the first frame');
      } finally {
        await second.unmount();
      }
    }
  });

  it('cuts the menu from the seat’s glass in a match, and the port’s in the ready room', async () => {
    // §12.5 rule 5: a menu over a match is cut from the glass of the console
    // round it, and a lobby's seat changes with every card a commander tries.
    const world = await mount();
    const dress = (className: string): unknown =>
      world.tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.className === className
      )[0]?.props['data-dress'];
    try {
      await joinMatch(world);
      world.room.changeState(readyRoom(MatchPhase.Lobby));
      await world.settle();
      assert.equal(dress('lobby'), 'port', 'the room is nobody’s');
      // Its own Menu key, the console's being behind it.
      const menu = world.tree.root.findAll(
        (node) => node.type === 'button' && node.props.children === 'Menu'
      );
      assert.equal(menu.length, 1, 'one Menu key in the ready room');
      await act(async () => (menu[0]!.props as { onClick(): void }).onClick());
      await world.settle();
      assert.ok(shows(world.tree, 'Holding station'), 'it opens the esc menu');
      assert.equal(dress('esc-menu'), 'port');

      world.room.changeState(readyRoom(MatchPhase.Playing));
      await world.settle();
      assert.equal(dress('esc-menu'), 'bronze', 'the Consortium’s, once the match is under way');
      assert.equal(dress('game-under'), 'bronze', 'as the console round it is');
    } finally {
      await world.unmount();
    }
  });

  it('draws the menu with the join it waited for, and never under the notice (§9.5)', async () => {
    // React draws a key press ahead of a message still waiting its turn. Escape
    // on the heels of the join was let in by a status the page had yet to draw,
    // and "Listening…" stood over the open menu until it did.
    const world = await mount({ hang: true, concurrent: true });
    const drawnFirst = (then: () => void): void =>
      (world.tree as unknown as { unstable_flushSync(then: () => void): void }).unstable_flushSync(
        then
      );
    try {
      await act(async () => {
        world.net.answerHung();
        for (let turn = 0; turn < 10; turn++) await Promise.resolve();
        drawnFirst(() => dispatchWindow('keydown', { code: 'Escape' }));
        const { notice, menu, inert } = standing(world);
        assert.ok(notice, 'the premise: the join is in, and the page has not drawn it');
        assert.equal(menu, false, 'the notice has no menu under it');
        assert.equal(inert, false, 'and nothing is held for one');
      });
      await world.settle();
      const { notice, menu, inert } = standing(world);
      assert.ok(menu, 'the press was heard, and the menu comes up with the join');
      assert.equal(notice, false, 'in place of the notice');
      assert.ok(inert);
    } finally {
      await world.unmount();
    }
  });

  it('closes the menu as a result comes up, however late that is (§9.5)', async () => {
    // An outcome is seen the moment it exists. On a seat resumed into a match
    // that is over it waits for the HUD (§2), and the menu is the way out of
    // that wait: one opened there stood over the result and held it inert.
    const seated = (phase: MatchPhase) => (world: Mounted) => {
      seatIn(world);
      stateIn(phase)(world);
    };
    for (const { what, props, verdict, end } of ENDINGS) {
      for (const [when, before, last] of [
        ['live', seated(MatchPhase.Playing), end],
        ['resumed when it was over', end, seatIn],
        // Its card comes with the second of two messages.
        ...('missionId' in props
          ? [['whose state says so first', seated(MatchPhase.Ended), end] as const]
          : []),
      ] as const) {
        const world = await mount({ props });
        try {
          before(world);
          await world.settle();
          dispatchWindow('keydown', { code: 'Escape' });
          await world.settle();
          assert.ok(shows(world.tree, 'Holding station'), 'the premise: the menu is up');
          assert.equal(shows(world.tree, verdict), false, 'and there is no result yet');
          last(world);
          await world.settle();
          assert.ok(shows(world.tree, verdict), `the result of ${what} ${when}`);
          assert.equal(shows(world.tree, 'Holding station'), false, 'with no menu over it');
          assert.equal(world.hosts.get('game-under')?.inert, false, 'and buttons that answer');
          // Opened over the result it is the player's own, and it stays while the
          // room goes on talking: another commander asks for a rematch there.
          dispatchWindow('keydown', { code: 'Escape' });
          await world.settle();
          world.room.seat('seat-2', { name: 'Korrin', slot: 1, ready: true });
          await world.settle();
          assert.ok(shows(world.tree, 'Holding station'), `the menu, over ${what} ${when}`);
        } finally {
          await world.unmount();
        }
      }
    }
  });

  it('puts one thing in front of the player, whatever order a match comes in (§2, §9.5)', async () => {
    // The seat, the match's state, the HUD's first frame and a press of Escape
    // come in no fixed order: a tab nobody looks at draws no frame, and a
    // resumed seat can hear the ending before it has a navy. Every fault here
    // was one order nobody had tried, and none of them raised an error.
    const kinds = [
      ...ENDINGS.map(({ what, props, end }) => ({
        what: `${what} already over`,
        props,
        state: end,
      })),
      { what: 'a match under way', props: {}, state: stateIn(MatchPhase.Playing) },
      { what: 'a ready room', props: {}, state: stateIn(MatchPhase.Lobby) },
    ];
    for (const { what, props, state } of kinds) {
      for (const order of orders(['seat', 'state', 'frame', 'escape'] as const)) {
        const world = await mount({ hidden: true, props });
        try {
          let drawing = false;
          let was = standing(world);
          for (const [i, step] of order.entries()) {
            await act(async () => {
              if (step === 'seat') seatIn(world);
              if (step === 'state') state(world);
              if (step === 'escape') dispatchWindow('keydown', { code: 'Escape' });
              if (step === 'frame') drawing = true;
              await Promise.resolve();
              if (!drawing) return;
              pumpAnimationFrames();
              world.app.frame();
            });
            const now = standing(world);
            const { notice, menu, room, hud, panels, result, inert } = now;
            const after = `${what}: ${order.slice(0, i + 1).join(', ')}`;
            assert.ok(notice || menu || room || hud, `bare water. ${after}`);
            assert.ok(
              !(notice && (menu || room || hud || panels || result)),
              `something under a notice. ${after}`
            );
            assert.ok(hud || !(panels || result), `a panel or a result before its HUD. ${after}`);
            assert.ok(
              !(menu && result && !was.result),
              `a result came up under the menu. ${after}`
            );
            assert.equal(inert, menu, `inert while the menu is up, and only then. ${after}`);
            was = now;
          }
          // All of them in, and the wait is over.
          assert.equal(was.notice, false, `${what}: ${order.join(', ')}`);
          assert.equal(was.hud, what !== 'a ready room');
          assert.equal(was.result, what.endsWith('already over'));
        } finally {
          await world.unmount();
        }
      }
    }
  });

  it('writes a match’s verdict on the canvas, and leaves a mission’s to its card (§12.5)', async () => {
    // A mission's card lists the objectives, so it stands as high as that line
    // and ran through its letters. A match's stands clear below it. Every word
    // is looked for: a mission has no winner, so one that did write the match's
    // line would write that it was lost.
    for (const [ending, written] of [
      [ENDINGS[0]!, ['VICTORY']],
      [ENDINGS[1]!, []],
    ] as const) {
      const world = await mount({ props: ending.props });
      try {
        await joinMatch(world);
        world.room.changeState(readyRoom(MatchPhase.Playing));
        await world.settle();
        // The other half of a match's ending, which no mission sends.
        if (ending === ENDINGS[0]) world.room.emit(SERVER_MSG.gameOver, { winnerSlot: 0 });
        ending.end(world);
        await world.settle();
        assert.ok(shows(world.tree, ending.verdict), `the premise: the result of ${ending.what}`);
        assert.deepEqual(
          ['VICTORY', 'DEFEAT', 'COMPLETE'].filter(
            (word) => textSaying(world.app.stage, word) !== null
          ),
          written,
          `the canvas on the end of ${ending.what}`
        );
      } finally {
        await world.unmount();
      }
    }
  });

  it('writes each seat its own verdict, and a match nobody won as neither won nor lost (#2276)', async () => {
    for (const [winnerSlot, written] of [
      [0, 'THE RIFT FALLS SILENT — VICTORY'],
      [1, 'CONTACT LOST — DEFEAT'],
      [-1, 'MATCH ENDED — NO WINNER'],
    ] as const) {
      const world = await mount();
      try {
        await joinMatch(world);
        world.room.changeState(readyRoom(MatchPhase.Playing));
        await world.settle();
        world.room.emit(SERVER_MSG.gameOver, { winnerSlot });
        world.room.changeState({ ...readyRoom(MatchPhase.Ended), winnerSlot });
        await world.settle();
        assert.deepEqual(
          ['VICTORY', 'DEFEAT', 'NO WINNER']
            .map((word) => textSaying(world.app.stage, word))
            .filter((text) => text !== null),
          [written],
          `slot 0, told ${winnerSlot}`
        );
      } finally {
        await world.unmount();
      }
    }
  });

  it('still names the winner once they have left the room (#2442)', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      const playing = readyRoom(MatchPhase.Playing);
      const mine = playing.players.get('seat-1')!;
      playing.players.set('seat-2', {
        ...mine,
        sessionId: 'seat-2',
        name: 'Tessel',
        slot: 1,
        faction: Faction.Hadron,
      });
      world.room.changeState(playing);
      await world.settle();
      const { players } = playing;
      world.room.changeState({ phase: MatchPhase.Ended, winnerSlot: 1, players });
      await world.settle();
      assert.ok(shows(world.tree, 'Contact lost'), 'the premise: slot 1 won, and is here');

      world.room.unseat('seat-2');
      await world.settle();
      assert.ok(shows(world.tree, 'Contact lost'), 'lost still');
      assert.ok(shows(world.tree, 'Tessel'), 'and to the same commander');
      assert.equal(shows(world.tree, 'No commander was left standing.'), false);
    } finally {
      await world.unmount();
    }
  });

  it('never leaves the water inert behind a menu a lost signal closed', async () => {
    // A signal that is not 'connected' closes the menu, because the reconnect
    // overlay is information the player must see. The flag has to come down
    // with it: a match that reconnects into a keyboard that reaches nothing
    // is unrecoverable without a reload.
    const world = await mount();
    try {
      await joinMatch(world);
      dispatchWindow('keydown', { code: 'Escape' });
      await world.settle();
      assert.equal(world.hosts.get('game-under')?.inert, true);

      world.room.drop();
      await world.settle();
      assert.equal(shows(world.tree, 'Holding station'), false, 'the menu stood aside');
      assert.equal(world.hosts.get('game-under')?.inert, false, 'and the water can be reached');
    } finally {
      await world.unmount();
    }
  });
});

/**
 * The persistent world view (#1458, docs/world-map.md §7.1 and §7.6).
 *
 * The prologue borrows the page's one view instead of building its own, so
 * what these hold is the borrowing: one renderer across entries, the session's
 * state off it at teardown, one render loop however many times it is entered,
 * and every other match still building and destroying its own.
 */
describe('the shell: a skirmish says what wins it, and how to give it up (#1588)', () => {
  /** A seat on the roster, as the schema carries it. */
  const seat = (slot: number, isAi: boolean) =>
    [
      `seat-${slot}`,
      {
        sessionId: `seat-${slot}`,
        name: isAi ? `Commander ${slot}` : 'Marr',
        slot,
        faction: Faction.Bathyarch,
        ready: false,
        connected: true,
        isAi,
        difficulty: 0,
      },
    ] as const;
  const text = (node: unknown): string =>
    typeof node === 'string'
      ? node
      : node !== null && typeof node === 'object' && 'children' in node
        ? (node as { children: unknown[] }).children.map(text).join('')
        : '';
  const buttons = (world: Mounted): string[] =>
    world.tree.root.findAll((node) => node.type === 'button').map(text);
  const press = async (world: Mounted, starts: string): Promise<void> => {
    const button = world.tree.root.find(
      (node) => node.type === 'button' && text(node).startsWith(starts)
    );
    await act(async () => {
      (button.props as { onClick: () => void }).onClick();
    });
    await world.settle();
  };
  /** A running match with `seated` commanders, and the esc menu open over it. */
  const playing = async (world: Mounted, seated: number): Promise<void> => {
    await joinMatch(world);
    world.room.changeState({
      phase: MatchPhase.Playing,
      winnerSlot: -1,
      players: new Map(Array.from({ length: seated }, (_, slot) => seat(slot, slot > 0))),
    });
    world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
    await world.settle();
    dispatchWindow('keydown', { code: 'Escape' });
    await world.settle();
    assert.ok(shows(world.tree, 'Holding station'), 'the premise: the menu is up');
  };

  it('states the rule and offers Resign in a skirmish of two, which sends it and closes', async () => {
    const world = await mount();
    try {
      await playing(world, 2);
      assert.ok(shows(world.tree, 'Destroy the enemy Bastion'), '§10.5: the goal is on screen');
      await press(world, 'Resign');
      assert.equal(
        world.room.sent.some((message) => message.type === 'resign'),
        false,
        'armed, not sent'
      );
      await press(world, 'Give up the match');
      assert.deepEqual(
        world.room.sent.filter((message) => message.type === 'resign'),
        [{ type: 'resign', payload: {} }]
      );
      assert.equal(shows(world.tree, 'Holding station'), false, 'the water is given back');
      assert.equal(world.room.left, false, 'and the seat kept, for the result');
    } finally {
      await world.unmount();
    }
  });

  it('does not offer it with a third commander still seated', async () => {
    const world = await mount();
    try {
      await playing(world, 3);
      assert.ok(shows(world.tree, 'Destroy every enemy Bastion'));
      assert.equal(
        buttons(world).some((label) => label.startsWith('Resign')),
        false,
        '§9.5: a resignation here would not decide the match'
      );
    } finally {
      await world.unmount();
    }
  });

  /** What the win row reads, whole: §10.5's rule, or that there is nobody to beat. */
  const rule = (world: Mounted): string =>
    ['No enemy is seated', 'Destroy the enemy Bastion', 'Destroy every enemy Bastion']
      .filter((words) => shows(world.tree, words))
      .join(' + ');
  /** The room's next state, with these seats left in it. */
  const roomTurns = async (
    world: Mounted,
    phase: MatchPhase,
    winnerSlot: number,
    slots: readonly number[]
  ): Promise<void> => {
    world.room.changeState({
      phase,
      winnerSlot,
      players: new Map(slots.map((slot) => seat(slot, false))),
    });
    await world.settle();
  };

  it('keeps the order the match was played under once the other seat empties (#2518)', async () => {
    const world = await mount();
    try {
      await playing(world, 2);
      await roomTurns(world, MatchPhase.Ended, 0, [0, 1]);
      assert.equal(rule(world), 'Destroy the enemy Bastion', 'the premise: the match is over');
      world.room.unseat('seat-1');
      await world.settle();
      assert.equal(rule(world), 'Destroy the enemy Bastion', 'the enemy it had went home');
    } finally {
      await world.unmount();
    }
  });

  it('keeps it through a walk-out, whose seat empties before the result is told (#2518)', async () => {
    const world = await mount();
    try {
      await playing(world, 2);
      world.room.unseat('seat-1');
      await world.settle();
      assert.equal(rule(world), 'Destroy the enemy Bastion', 'before the result');
      await roomTurns(world, MatchPhase.Ended, 0, [0]);
      assert.equal(rule(world), 'Destroy the enemy Bastion', 'and after it');
    } finally {
      await world.unmount();
    }
  });

  it('reads the seats that are left while the match goes on, and holds them at its end (#2518)', async () => {
    const world = await mount();
    try {
      await playing(world, 4);
      assert.equal(rule(world), 'Destroy every enemy Bastion');
      await roomTurns(world, MatchPhase.Playing, -1, [0, 1]);
      assert.equal(rule(world), 'Destroy the enemy Bastion', 'two walked out of a live match');
      await roomTurns(world, MatchPhase.Ended, 0, [0, 1]);
      await roomTurns(world, MatchPhase.Ended, 0, [0]);
      assert.equal(rule(world), 'Destroy the enemy Bastion');
    } finally {
      await world.unmount();
    }
  });

  it('never says a match that ended had no enemy, to a page that came back to it (#2518)', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      await roomTurns(world, MatchPhase.Ended, 0, [0]);
      assert.equal(rule(world), 'Destroy the enemy Bastion', 'a skirmish of one never ends');
    } finally {
      await world.unmount();
    }
  });

  it('counts a rematch afresh, so one played alone says nobody is seated (#2518)', async () => {
    const world = await mount();
    try {
      await playing(world, 2);
      await roomTurns(world, MatchPhase.Ended, 0, [0, 1]);
      await roomTurns(world, MatchPhase.Ended, 0, [0]);
      await roomTurns(world, MatchPhase.Playing, -1, [0]);
      assert.equal(rule(world), 'No enemy is seated');
    } finally {
      await world.unmount();
    }
  });

  it('neither states the Bastion rule nor offers Resign in a mission', async () => {
    const world = await mount({ props: { mapId: 'sorrowgate', missionId: 'prologue-sorrowgate' } });
    try {
      await playing(world, 1);
      assert.equal(shows(world.tree, 'enemy Bastion'), false, 'a mission states its own orders');
      assert.equal(
        buttons(world).some((label) => label.startsWith('Resign')),
        false
      );
    } finally {
      await world.unmount();
    }
  });
});

describe('the shell: the persistent world view', () => {
  const pilot = { props: { mapId: 'sorrowgate', missionId: 'prologue-sorrowgate' } };

  /**
   * A copy, taken with the sway held: `groundQuad` rewrites the same four
   * objects every call (#432), and the sway is clocked (cameraSway.ts), so two
   * sessions' opening shots taken seconds apart could differ by more than any
   * tolerance at the map-fit dolly (#1610). The aim alone is compared, and the
   * sway is put back as it was.
   */
  const footprint = () => {
    const view = worldView.current! as unknown as {
      swayHeld: boolean;
      applyCamera(): void;
      groundQuad(): { x: number; y: number }[];
    };
    const held = view.swayHeld;
    view.swayHeld = true;
    view.applyCamera();
    const quad = view.groundQuad().map((p) => ({ ...p }));
    view.swayHeld = held;
    view.applyCamera();
    return quad;
  };
  /**
   * Whether two footprints are the same camera. Within 25 m as a margin; a
   * refit moves it kilometres.
   */
  const sameCamera = (a: { x: number; y: number }[], b: { x: number; y: number }[]): boolean =>
    a.every((p, i) => Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y) < 25);

  it('keeps one renderer, scene and camera across repeated entry', async () => {
    const first = await mount(pilot);
    const view = worldView.current;
    assert.ok(view !== null, 'the prologue drew in the world view');
    await joinMatch(first);
    await first.unmount();
    assert.equal(first.gl.disposed, false, 'leaving kept the renderer');
    assert.equal(first.room.left, true, 'and gave up the seat');
    assert.equal(first.app.destroyed, true, 'and the chart went with the session');

    for (let entry = 0; entry < 2; entry++) {
      const again = await mount(pilot);
      try {
        await joinMatch(again);
        assert.equal(worldView.current, view, 'the same view, not a second one');
        assert.equal(again.gl.ledger.frames, 0, 'this mount built no renderer of its own');
        assert.equal(
          again.hosts.get('perspective-host')?.childNodes.length,
          1,
          'the one canvas moved into the new host'
        );
      } finally {
        await again.unmount();
      }
    }
    assert.equal(first.gl.disposed, false);
  });

  it('takes the session off the view at teardown, and stops its loop', async () => {
    const world = await mount(pilot);
    await joinMatch(world);
    await firstGesture(world);
    const host = world.hosts.get('perspective-host')!;
    assert.equal(host.childNodes.length, 1);
    assert.equal(audioContext.state, 'running');

    await world.unmount();

    assert.equal(host.childNodes.length, 0, 'the canvas left the old host');
    await wentQuiet();
    assert.equal(audioContext.state, 'closed', 'the mix closed its device');
    assert.equal(world.hosts.get('game-host')?.listenerCount(), 0, 'no HUD listener survived');
    const before = world.gl.ledger.frames;
    pumpAnimationFrames(5);
    assert.equal(world.gl.ledger.frames, before, 'nothing draws while no session holds it');
  });

  it("lets the run's ground go at teardown, and draws nothing a dead session sends", async () => {
    const world = await mount(pilot);
    await joinMatch(world);
    const view = worldView.current!;
    const ground = () => (view as unknown as { terrain: unknown }).terrain;
    assert.equal(ground() !== null, true, 'the session drew its ground');
    await world.unmount();
    // The session's overlay, not the atlas (docs/world-map.md §7.3, #1460).
    assert.equal(ground() === null, true, "the run's ground went with the run");
    world.room.emit(SERVER_MSG.terrain, { ...cannedTerrain(), revision: 2, region: 'sorrowgate' });
    world.room.emit(SERVER_MSG.ground, {
      revision: 3,
      cells: [{ index: 0, floorM: 10, ceilingM: 0, biome: 0 }],
    });
    await world.settle();
    assert.equal(ground() === null, true, 'a session torn down draws nothing more');
  });

  it("lets a run's ground go when a later session takes the view over", async () => {
    const first = await mount(pilot);
    await joinMatch(first);
    const view = worldView.current!;
    const ground = () => (view as unknown as { terrain: unknown }).terrain;
    assert.equal(ground() !== null, true, 'the first session drew its ground');
    // The second mounts before the first's teardown has run.
    const second = await mount(pilot);
    try {
      assert.equal(worldView.current === view, true, 'the same view, taken over');
      assert.equal(ground() === null, true, "the first run's ground went at the takeover");
    } finally {
      await second.unmount();
      await first.unmount();
    }
  });

  it('keeps the frame a travel ended on, through the first ground and first sight', async () => {
    // A launch's travel ends home, on the spawn at the home dolly (§7.6): a
    // travelled entry is neither fitted to the map nor recentred on the force.
    const home = { xM: 2_550, yM: 2_150, distanceM: 2_600, yawDeg: 0, pitchDeg: 55 };
    const frameAfterJoin = async (travelled: boolean) => {
      const world = await mount({ props: { ...pilot.props, travelled } });
      try {
        worldView.current!.setFrame(home);
        await joinMatch(world);
        world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
        await world.settle();
        return { ...worldView.current!.frame };
      } finally {
        await world.unmount();
      }
    };
    const kept = await frameAfterJoin(true);
    assert.ok(
      Math.hypot(kept.xM - home.xM, kept.yM - home.yM) < 1 &&
        Math.abs(kept.distanceM - home.distanceM) < 1,
      `a travelled entry stays home: ${JSON.stringify(kept)}`
    );
    const moved = await frameAfterJoin(false);
    assert.ok(
      Math.hypot(moved.xM - home.xM, moved.yM - home.yM) > 1 ||
        Math.abs(moved.distanceM - home.distanceM) > 1,
      'an entry with no travel frames itself, as it always has'
    );
  });

  it('hands the world back for a return on Return to port from a board launch, and only then', async () => {
    // §7.6 step 4: the session goes, and its ground and the frame it left wait
    // for the board. The record's door, and a launch from anywhere else, let
    // both go as before.
    const left = { xM: 1_200, yM: 2_600, distanceM: 1_800, yawDeg: 40, pitchDeg: 40 };
    /** Press the button whose label reads `label`, as a player does. */
    const press = async (world: Mounted, label: string): Promise<void> => {
      const text = (node: unknown): string =>
        typeof node === 'string'
          ? node
          : node !== null && typeof node === 'object' && 'children' in node
            ? (node as { children: unknown[] }).children.map(text).join('')
            : '';
      const button = world.tree.root.find((node) => node.type === 'button' && text(node) === label);
      await act(async () => {
        (button.props as { onClick: () => void }).onClick();
      });
      await world.settle();
    };
    /** The result, as the room ends a mission. */
    const conclude = async (world: Mounted): Promise<void> => {
      world.room.changeState({ phase: MatchPhase.Playing });
      world.room.emit(SERVER_MSG.echo, encodeEcho(null, cannedSnapshot(100), 0));
      world.room.emit(SERVER_MSG.missionOver, {
        missionId: 'prologue-sorrowgate',
        outcome: MissionOutcome.Complete,
        epilogue: '',
        objectives: [],
      });
      world.room.changeState({ phase: MatchPhase.Ended });
      await world.settle();
    };
    type Door = 'result' | 'menu' | 'overlay' | 'record';
    const leave = async (returnsToBoard: boolean, door: Door) => {
      let exits = 0;
      let records = 0;
      const world = await mount({
        props: {
          ...pilot.props,
          returnsToBoard,
          onExit: () => (exits += 1),
          onRecord: () => (records += 1),
        },
      });
      await joinMatch(world);
      const view = worldView.current!;
      view.setFrame(left);
      if (door === 'result' || door === 'record') {
        await conclude(world);
        await press(world, door === 'result' ? 'Return to port' : 'The record');
      } else if (door === 'menu') {
        // Mid-mission, armed: the first press names the cost, the second pays it.
        dispatchWindow('keydown', { code: 'Escape' });
        await world.settle();
        await press(world, 'Return to portGives up your seat — asks once more before it does');
        await press(world, 'Abandon the water');
      } else {
        // A lost signal's own Return to port.
        world.room.raiseError(4212, 'room is locked');
        await world.settle();
        await press(world, 'Return to port');
      }
      view.setFrame(left);
      assert.equal(exits + records, 1, `${door}: the shell was told once`);
      await world.unmount();
      assert.equal(world.app.destroyed, true, 'the HUD went with the session');
      assert.equal(world.room.left, true, 'and the seat');
      const held = (view as unknown as { terrain: unknown }).terrain !== null;
      const board = worldView.showBoard(createHost(1280, 720) as unknown as HTMLElement);
      const frame = { ...view.frame };
      if (board !== null) worldView.release(board);
      return { held, frame };
    };

    for (const door of ['result', 'menu', 'overlay'] as const) {
      const back = await leave(true, door);
      assert.equal(back.held, true, `${door}: a return keeps the session's ground for the board`);
      assert.ok(
        Math.hypot(back.frame.xM - left.xM, back.frame.yM - left.yM) < 1 &&
          Math.abs(back.frame.distanceM - left.distanceM) < 1,
        `${door}: the board starts where the session was left: ${JSON.stringify(back.frame)}`
      );
    }
    for (const [returnsToBoard, door] of [
      [false, 'result'],
      [true, 'record'],
    ] as const) {
      const gone = await leave(returnsToBoard, door);
      assert.equal(gone.held, false, `${door}, board ${returnsToBoard}: the ground went`);
      assert.ok(
        Math.abs(gone.frame.distanceM - WORLD.BOARD_DOLLY_M) < 1,
        `${door}, board ${returnsToBoard}: the board opens at its own frame`
      );
    }
  });

  it('holds a refused join on the frame, with Retry and Back, one join per Retry (§7.6)', async () => {
    let exits = 0;
    const world = await mount({
      refuse: true,
      props: { ...pilot.props, travelled: true, returnsToBoard: true, onExit: () => (exits += 1) },
    });
    const joins = () => world.net.calls.filter((call) => call.method === 'joinOrCreate').length;
    const buttons = (label: string) =>
      world.tree.root.findAll(
        (node) =>
          node.type === 'button' &&
          node.children.some((child) => typeof child === 'string' && child === label)
      );
    const held = () =>
      world.tree.root.findAll(
        (node) =>
          typeof node.props.className === 'string' &&
          node.props.className.split(' ').includes('game-overlay-held')
      ).length === 1;
    try {
      assert.ok(shows(world.tree, 'The game server is not answering.'), 'what failed is said');
      assert.ok(held(), 'on the bar at the foot of the frame the travel held, not glass');
      assert.ok(
        world.tree.root.find((node) => node.props.className === 'game-root game-root-held'),
        'the HUD still detached'
      );
      assert.equal(buttons('Return to port').length, 0, 'no seat was taken, so none is left');
      assert.equal(joins(), 1);

      // The server is now simply not there: the retry stays in flight.
      world.net.hang('joinOrCreate');
      const retry = buttons('Retry')[0]!.props as { onClick: () => void };
      await act(async () => {
        retry.onClick();
        retry.onClick();
      });
      await world.settle();
      assert.equal(joins(), 2, 'two presses, one join');
      assert.ok(shows(world.tree, 'Listening…'), 'waiting again, on the same held frame');
      assert.ok(held());
      assert.equal(buttons('Retry').length, 0, 'and nothing to press while it waits');
    } finally {
      await world.unmount();
    }

    // Back is Return to port's road: the board, by the return travel.
    const refused = await mount({
      refuse: true,
      props: { ...pilot.props, travelled: true, returnsToBoard: true, onExit: () => (exits += 1) },
    });
    try {
      const back = refused.tree.root.find(
        (node) => node.type === 'button' && node.children.some((child) => child === 'Back')
      );
      await act(async () => {
        (back.props as { onClick: () => void }).onClick();
      });
      assert.equal(exits, 1);
    } finally {
      await refused.unmount();
    }
  });

  it('keeps the world through a lost signal, and draws the ground the room re-sends (§7.6)', async () => {
    // "A disconnect keeps the world view and re-attaches through the existing
    // reconnection grace; the ground is re-sent by the server, never restored
    // from the atlas, which would resurrect a fallen arch."
    const world = await mount(pilot);
    try {
      await joinMatch(world);
      const view = worldView.current!;
      const ground = () => (view as unknown as { terrain: { floor: number[] } | null }).terrain;
      const seed = () => (view as unknown as { groundSeed: number }).groundSeed;
      const joined = seed();
      assert.equal(joined, seabedSeed(cannedTerrain()), "the join's seed, the opening ground's");
      world.room.drop();
      await world.settle();
      assert.ok(shows(world.tree, 'Signal lost'), 'the player is told');
      assert.equal(worldView.current === view, true, 'the same world view');
      assert.equal(ground() !== null, true, "the session's ground is still drawn");
      world.room.reconnect();
      // The room re-sends the ground the match opened on and a cell fallen
      // since the join (MatchRoom.sendMapData, #1496).
      const opening = cannedTerrain();
      const fallen = {
        index: 0,
        floorM: opening.floor[0]! + 300,
        ceilingM: opening.ceiling[0]!,
        biome: opening.biomes[0]!,
      };
      world.room.emit(SERVER_MSG.terrain, { ...opening, revision: 1, changes: [fallen] });
      await world.settle();
      assert.equal(shows(world.tree, 'Signal lost'), false, 'back in the room');
      assert.equal(ground()!.floor[0], fallen.floorM, "the room's ground, not the one before");
      // Hashed from the fallen ground, the seed would re-relieve every cell on
      // the map to draw one fall.
      assert.equal(seed(), joined, 'the relief keeps the seed the match opened on');
    } finally {
      await world.unmount();
    }
  });

  it('offers Retry and Back over the glass for a launch that did not travel', async () => {
    const world = await mount({ refuse: true });
    try {
      assert.ok(shows(world.tree, 'No signal'));
      assert.ok(shows(world.tree, 'The game server is not answering.'));
      // §14: a player who waited a minute could lose the seat they reloaded for (#2538).
      assert.equal(shows(world.tree, 'minute'), false, 'and no time to wait is named');
      const labels = world.tree.root
        .findAll((node) => node.type === 'button')
        .map((node) => node.children.join(''));
      assert.deepEqual(labels, ['Retry', 'Back']);
      assert.equal(
        world.tree.root.findAll((node) => node.props.className === 'game-overlay').length,
        1,
        'the glass, as a lost signal has'
      );
    } finally {
      await world.unmount();
    }
  });

  // docs/ui-ux.md §14, "When something fails" (#1613): said to the player,
  // never to whoever runs the server, and the sentence follows whether the
  // server answered.
  it('says a server that did not answer is not the player’s doing, and names no command', async () => {
    const world = await mount({ refuse: true });
    try {
      assert.ok(shows(world.tree, 'No signal'));
      assert.ok(shows(world.tree, 'nothing you did caused it'));
      const said = textOf(world.tree).join(' ');
      for (const operator of ['npm', 'packages/', 'run dev', 'reload']) {
        assert.equal(said.includes(operator), false, `the overlay says "${operator}"`);
      }
      assert.equal(
        world.tree.root.findAll((node) => node.props.className === 'game-overlay-detail').length,
        0,
        'no raw error under a sentence that already says what happened'
      );
    } finally {
      await world.unmount();
    }
  });

  it('says a refusal is the room’s, with the room’s own reason', async () => {
    const world = await mount({ refuse: { code: 526, message: 'This match is full.' } });
    try {
      assert.ok(shows(world.tree, 'Turned away'));
      assert.ok(shows(world.tree, 'The room would not take your seat.'));
      assert.ok(shows(world.tree, 'This match is full.'), 'the reason the room wrote');
      assert.equal(shows(world.tree, 'not answering'), false, 'not an outage');
      const labels = world.tree.root
        .findAll((node) => node.type === 'button')
        .map((node) => node.children.join(''));
      assert.deepEqual(labels, ['Retry', 'Back']);
    } finally {
      await world.unmount();
    }
  });

  it('says a room code that names no open room in its own words', async () => {
    // The matchmaker's 522 text is for whoever runs the server.
    const world = await mount({ refuse: { code: 522, message: 'room "ABCD" not found' } });
    try {
      assert.ok(shows(world.tree, 'Turned away'));
      assert.ok(shows(world.tree, 'That room is not open'));
      assert.equal(shows(world.tree, 'room "'), false, 'no matchmaker text');
      assert.equal(
        world.tree.root.findAll((node) => node.props.className === 'game-overlay-detail').length,
        0
      );
    } finally {
      await world.unmount();
    }
  });

  it('says a closed room cannot be rejoined, and offers the way home', async () => {
    const world = await mount();
    try {
      await joinMatch(world);
      world.room.finishLeave(4002);
      await world.settle();
      assert.ok(shows(world.tree, 'Connection closed'));
      assert.ok(shows(world.tree, 'The room has closed'));
      const labels = world.tree.root
        .findAll((node) => node.type === 'button')
        .map((node) => node.children.join(''));
      assert.ok(labels.includes('Return to port'));
    } finally {
      await world.unmount();
    }
  });

  describe('on a page with no server behind it (#2515)', () => {
    beforeEach(() => {
      process.env.VITE_SOLO_PAGE = 'true';
    });
    afterEach(() => {
      delete process.env.VITE_SOLO_PAGE;
    });

    /** Press the notice's Retry. */
    const retry = async (world: Mounted): Promise<void> => {
      const [button] = world.tree.root.findAll(
        (node) => node.type === 'button' && node.children.join('') === 'Retry'
      );
      await act(async () => (button!.props as { onClick(): void }).onClick());
    };

    it('blames no server for a match that did not load, and Retry asks for a fresh page', async () => {
      let reloads = 0;
      const world = await mount({ refuse: true, props: { onReload: () => (reloads += 1) } });
      try {
        assert.ok(shows(world.tree, 'The match did not load.'));
        assert.ok(shows(world.tree, 'nothing you did caused it'));
        assert.ok(shows(world.tree, 'Retry reloads the page.'));
        assert.equal(shows(world.tree, 'server'), false);
        // The match is one of the page's own files, and a host with a newer build
        // has it no longer, however often this page asks.
        await retry(world);
        assert.equal(reloads, 1);
        assert.equal(world.net.calls.length, 1, 'rather than for the same file again');
      } finally {
        await world.unmount();
      }
    });

    it('tries a match the room refused again in place', async () => {
      let reloads = 0;
      const world = await mount({
        refuse: { code: 526, message: 'This match is full.' },
        props: { onReload: () => (reloads += 1) },
      });
      try {
        await retry(world);
        assert.equal(world.net.calls.length, 2);
        assert.equal(reloads, 0);
      } finally {
        await world.unmount();
      }
    });

    it('says a match that stopped cannot go on, with the fault’s own text to quote', async () => {
      const world = await mount();
      try {
        await joinMatch(world);
        world.room.finishLeave(0, 'the step tore');
        await world.settle();
        assert.ok(shows(world.tree, 'The match stopped'));
        assert.ok(shows(world.tree, 'the step tore'));
        for (const server of ['room', 'seat', 'signal']) {
          assert.equal(shows(world.tree, server), false, `there is no ${server} to speak of`);
        }
      } finally {
        await world.unmount();
      }
    });
  });

  it('asks before the page goes while a match that runs in it is under way, and no other time', async () => {
    const asked = (): boolean => {
      let held = false;
      dispatchWindow('beforeunload', { preventDefault: () => void (held = true) });
      return held;
    };
    for (const solo of [true, false]) {
      if (solo) process.env.VITE_SOLO_PAGE = 'true';
      const world = await mount();
      try {
        await joinMatch(world);
        const at = async (phase: MatchPhase): Promise<boolean> => {
          stateIn(phase)(world);
          await world.settle();
          return asked();
        };
        assert.equal(await at(MatchPhase.Lobby), false, 'the ready room costs nothing to leave');
        assert.equal(await at(MatchPhase.Playing), solo, 'a server holds the seat meanwhile');
        assert.equal(await at(MatchPhase.Ended), false, 'and a result has nothing left to lose');
      } finally {
        await world.unmount();
        delete process.env.VITE_SOLO_PAGE;
      }
      assert.equal(asked(), false, 'nor does the port ask');
    }
  });

  it('runs one render loop however many times it is entered', async () => {
    let world = await mount(pilot);
    const gl = world.gl;
    for (let entry = 0; entry < 3; entry++) {
      await world.unmount();
      world = await mount(pilot);
    }
    try {
      const before = gl.ledger.frames;
      pumpAnimationFrames(4);
      assert.equal(gl.ledger.frames - before, 4, 'four frames pumped, four drawn');
    } finally {
      await world.unmount();
    }
  });

  it('frames the map once a session, so a re-sent ground keeps the camera', async () => {
    const world = await mount(pilot);
    let opening: { x: number; y: number }[] = [];
    try {
      await joinMatch(world);
      const view = worldView.current!;
      opening = footprint();
      view.focusWorld(1_000, 1_000, 900);
      const moved = footprint();
      assert.ok(!sameCamera(moved, opening), 'the player moved the camera');
      // A reconnection re-sends the ground (MatchRoom.sendMapData).
      world.room.emit(SERVER_MSG.terrain, { ...cannedTerrain(), revision: 0 });
      await world.settle();
      assert.ok(sameCamera(footprint(), moved), 'the camera stayed where it was put');
    } finally {
      await world.unmount();
    }
    // The next session opens on the opening shot again, not on that camera.
    const again = await mount(pilot);
    try {
      await joinMatch(again);
      assert.ok(sameCamera(footprint(), opening), 'the opening shot again');
    } finally {
      await again.unmount();
    }
  });

  it('opens a rematch on the opening shot, as a fresh view would', async () => {
    const world = await mount(pilot);
    try {
      await joinMatch(world);
      const opening = footprint();
      worldView.current!.focusWorld(1_000, 1_000, 900);
      worldView.current!.orbitBy(240, 0);
      assert.notEqual(worldView.current!.headingRad, 0, 'the player turned the camera');
      world.room.emit(SERVER_MSG.missionOver, {
        missionId: 'prologue-sorrowgate',
        outcome: MissionOutcome.Complete,
        epilogue: '',
        objectives: [],
      });
      await world.settle();
      // "Again" is a rematch, and a rematch is new ground (MatchRoom.ts).
      world.room.emit(SERVER_MSG.terrain, { ...cannedTerrain(), revision: 1 });
      await world.settle();
      assert.ok(sameCamera(footprint(), opening), 'the run starts framed again');
      assert.equal(worldView.current!.headingRad, 0, 'and north-up, as a fresh view opens');
    } finally {
      await world.unmount();
    }
  });

  for (const run of [
    { name: 'a skirmish', options: {} },
    { name: 'a mission', options: pilot },
  ]) {
    it(`opens ${run.name}'s rematch on the player's own force, as the first match opened (#2444)`, async () => {
      // The conn view as the shell hands it to the chart: `worldView` holds a mission's alone.
      const adopted = mock.method(EchoRenderer.prototype, 'setConn');
      const world = await mount(run.options);
      const view = adopted.mock.calls.at(-1)!.arguments[0];
      adopted.mock.restore();
      const force = (tick: number, dx: number) => {
        const snapshot = cannedSnapshot(tick);
        for (const own of [...snapshot.units, ...snapshot.structures]) own.x += dx;
        return snapshot;
      };
      try {
        await joinMatch(world);
        world.room.changeState({ phase: MatchPhase.Playing });
        const framed = view.frame;
        world.room.emit(SERVER_MSG.echo, encodeEcho(null, force(12, 0), 0));
        await world.settle();
        const opening = view.frame;
        assert.notDeepEqual(opening, framed, 'the premise: the first sight moved the camera');

        view.focusWorld(2_600, 2_600, 900);
        world.room.emit(SERVER_MSG.gameOver, { winnerSlot: 1 });
        world.room.changeState({ phase: MatchPhase.Ended });
        await world.settle();
        world.room.emit(SERVER_MSG.terrain, { ...cannedTerrain(), revision: 1 });
        world.room.changeState({ phase: MatchPhase.Playing });
        await world.settle();
        world.room.emit(SERVER_MSG.echo, encodeEcho(null, force(12, 0), 1));
        await world.settle();
        assert.deepEqual(view.frame, opening, 'the rematch opens where the first match did');

        // Once a match: the next sight of the force leaves the player's camera alone.
        view.focusWorld(2_600, 2_600, 900);
        const moved = view.frame;
        world.room.emit(SERVER_MSG.echo, encodeEcho(null, force(24, 200), 2));
        await world.settle();
        assert.deepEqual(view.frame, moved, 'and only its first sight moves the camera');
      } finally {
        await world.unmount();
      }
    });
  }

  it('gives back a room that answers after the session is gone, and draws nothing from it', async () => {
    const late = await mount({ ...pilot, hang: true });
    await late.unmount();
    const now = await mount(pilot);
    try {
      await joinMatch(now);
      worldView.current!.focusWorld(1_000, 1_000, 900);
      const before = footprint();
      // The first session's join answers only now.
      late.net.answerHung();
      await now.settle();
      assert.equal(late.room.left, true, 'the late seat was given straight back');
      assert.deepEqual(late.room.handled, [], 'and nothing was wired to it');
      assert.equal(late.room.emit(SERVER_MSG.terrain, { ...cannedTerrain(), revision: 0 }), false);
      assert.ok(sameCamera(footprint(), before), "the live session's camera is untouched");
      assert.equal(now.room.left, false, 'and the live seat is still held');
    } finally {
      await now.unmount();
    }
  });

  it('lets go cleanly when the session is torn down before the room answers', async () => {
    const world = await mount({ ...pilot, hang: true });
    const view = worldView.current;
    await world.unmount();
    assert.equal(world.net.calls.length > 0, true, 'it had asked to join');
    assert.equal(world.hosts.get('perspective-host')?.childNodes.length, 0);
    // A later entry still has the same world, and it works.
    const again = await mount(pilot);
    try {
      await joinMatch(again);
      assert.equal(worldView.current, view);
      assert.ok(world.gl.ledger.frames > 0);
    } finally {
      await again.unmount();
    }
  });

  it('is ended by a match that builds its own view, and rebuilt after', async () => {
    const pilotRun = await mount(pilot);
    await pilotRun.unmount();
    const skirmish = await mount();
    try {
      assert.equal(pilotRun.gl.disposed, true, 'one GL context at a time');
      assert.equal(worldView.current, null);
      assert.ok(skirmish.gl.ledger.frames > 0, 'the skirmish drew with its own');
    } finally {
      await skirmish.unmount();
    }
    assert.equal(skirmish.gl.disposed, true, 'and destroyed it, as before');
    const back = await mount(pilot);
    try {
      assert.ok(worldView.current !== null, 'the prologue builds the world again');
      assert.ok(back.gl.ledger.frames > 0);
    } finally {
      await back.unmount();
    }
  });

  it('asks the display again after a refusal, before it asks for a seat', async () => {
    const world = await mount(pilot);
    await joinMatch(world);
    const refused = worldView.current;
    await spoilDisplay(world);
    assert.ok(shows(world.tree, 'No light in the water'), 'the premise: the mission is refused');
    await world.unmount();
    // The next launch builds a view of its own, and on a no there it takes no seat.
    const said = mock.method(console, 'error', () => {});
    const still = await mount({ ...pilot, litWorld: false });
    try {
      assert.ok(shows(still.tree, 'No light in the water'));
      assert.equal(still.net.calls.length, 0);
      assert.equal(worldView.current, null);
    } finally {
      await still.unmount();
      said.mock.restore();
    }
    const again = await mount(pilot);
    try {
      await joinMatch(again);
      assert.notEqual(worldView.current, refused);
      assert.equal(shows(again.tree, 'No light in the water'), false, 'its graphics are back');
      assert.ok(again.gl.ledger.frames > 0);
    } finally {
      await again.unmount();
    }
  });

  it('takes no seat and holds nothing on a device that cannot render', async () => {
    const world = await mount({ ...pilot, webgl: false });
    try {
      assert.ok(shows(world.tree, 'No light in the water'));
      assert.equal(world.net.calls.length, 0);
      assert.equal(worldView.current, null, 'a failed mount keeps no half-built world');
    } finally {
      await world.unmount();
    }
  });
});

/**
 * Two charts can be up at once: `Application.init` and the face load are async, so
 * a mount let go before they answer can be dropped once its successor already
 * draws. StrictMode does it to every development page (#2348). Driven here as an
 * unmount and a second mount, since React's test renderer mounts once under it.
 */
describe('the shell: a chart dropped while another draws (#2348)', () => {
  it('leaves the pools and patterns the live chart draws from, and frees them with the last', async () => {
    const releases = { count: 0, clear: () => void releases.count++ };
    GlobalResourceRegistry.register(releases);
    // The page's first face load is the first mount's: hold it, as a slow disk does.
    const fonts = (document as unknown as { fonts: { load(face: string): Promise<unknown[]> } })
      .fonts;
    const load = fonts.load;
    let letGo: () => void = () => {};
    fonts.load = () => {
      fonts.load = load;
      return new Promise((resolve) => {
        letGo = () => resolve([]);
      });
    };
    const apps: HeadlessApplication[] = [];
    const settle = () =>
      act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        for (const app of apps) if (!app.destroyed) app.frame();
      });
    const mounted = new Set<ReactTestRenderer>();
    const leave = async (tree: ReactTestRenderer): Promise<void> => {
      mounted.delete(tree);
      await act(async () => tree.unmount());
    };
    const enter = async (): Promise<ReactTestRenderer> => {
      let tree!: ReactTestRenderer;
      await act(async () => {
        const gl = new HeadlessWebGLRenderer();
        tree = create(
          createElement(GameCanvas, {
            playerName: 'Marr',
            mapId: 'smoke-basin',
            resume: false,
            onExit: () => {},
            onReload: () => {},
            onRecord: () => {},
            harness: {
              environment: gl.environment,
              application: () => {
                const app = new HeadlessApplication();
                apps.push(app);
                return app.asApplication();
              },
              glRenderer: () => gl.asRenderer(),
              netClient: () => new StubClient(new StubRoom()) as unknown as never,
              callbacks: stubCallbacks,
            },
          }),
          { createNodeMock: () => createHost(1280, 720) }
        );
      });
      mounted.add(tree);
      await settle();
      return tree;
    };
    try {
      const first = await enter();
      await leave(first);
      const second = await enter();
      const [dropped, live] = apps;
      assert.ok(dropped !== undefined && live !== undefined, 'each mount built a chart');
      assert.equal(dropped.destroyed, false, 'the first is still waiting for its faces');
      // A dot pattern the live chart would be drawing a creature with.
      const pattern = agentStippleContext(FaunaSpecies.Draymaw, ResolutionTier.Track, 1);
      assert.ok(pattern !== null, 'the species has a pattern at a Track');

      letGo();
      await settle();
      assert.equal(dropped.destroyed, true, 'the first is let go once its faces answer');
      assert.equal(live.destroyed, false, 'and the second still draws');
      assert.equal(releases.count, 0, 'the pools the live chart draws from are left full');
      assert.equal(
        agentStippleContext(FaunaSpecies.Draymaw, ResolutionTier.Track, 1),
        pattern,
        'and so are the patterns it draws'
      );

      await leave(second);
      await settle();
      assert.equal(live.destroyed, true, 'leaving lets the second go');
      assert.equal(releases.count, 1, 'and the last one out empties the pools, once');
      assert.equal(agentStippleContextCount(), 0, 'and frees the patterns');
    } finally {
      // A failed assertion must not leave a chart up: with one mounted this file
      // never exits.
      fonts.load = load;
      letGo();
      for (const tree of [...mounted]) await leave(tree);
      await settle();
      GlobalResourceRegistry.unregister(releases);
    }
  });
});

describe('the shell: leaving', () => {
  it('releases every device it opened', async () => {
    const world = await mount();
    await joinMatch(world);
    // A gesture first, so there is a real device to release: asserting that a
    // context nobody opened is closed would prove nothing.
    await firstGesture(world);
    const g = globalThis as unknown as { window: Record<string, unknown> };
    assert.equal(typeof g.window.__perspectiveProbe, 'function');
    assert.equal(audioContext.state, 'running', 'the device is open');

    await world.unmount();

    // The AudioContext is a device handle and browsers cap how many a page may
    // hold open, so a shell that leaked one would break the *next* match
    // rather than this one — the worst kind of leak to find by hand.
    assert.equal(world.app.destroyed, true, 'the chart was destroyed');
    assert.equal(world.gl.disposed, true, 'the GL renderer was disposed');
    assert.equal(world.room.left, true, 'the seat was given up');
    await wentQuiet();
    assert.equal(audioContext.state, 'closed', 'and the audio device was released');
    assert.equal(g.window.__perspectiveProbe, undefined, 'the conn probe was removed');
    assert.equal(world.hosts.get('game-host')?.listenerCount(), 0, 'no listener outlived it');
  });
});

describe('the shell: what a panel’s own type does under §11’s UI scale', () => {
  // docs/ui-ux.md §11, and §2 is the reason. The strip and the console scale
  // with the HUD, so at 200% the room between them halves while a panel that
  // magnified everything wanted four times the area — the orders panel asked
  // for 444 panel units of rows in 182 units of screen. The square root keeps
  // magnification worth asking for; it is not on its own what makes the panel
  // fit, which takes the panel's own yield and the held scale below (#1634).
  it('leaves type alone at or below 100%, where shrinking the HUD already buys room', () => {
    for (const scale of [0.75, 0.9, 1]) assert.equal(panelType(scale), 1, `at ${scale}`);
  });

  it('grows a panel’s type by the square root of the scale above 100%', () => {
    // 1.41x at 200%, not 2x — so the panel holds about twice the rows.
    assert.equal(panelType(2).toFixed(4), Math.SQRT1_2.toFixed(4));
    assert.equal((panelType(2) * 2).toFixed(4), Math.SQRT2.toFixed(4), 'type is 1.41x, not 2x');
  });

  it('never returns a factor that would make type grow faster than the panel', () => {
    // The failure this guards is a sign error or an inverted ratio, which would
    // magnify the type *more* than the scale and overflow the panel harder.
    for (const scale of [1.25, 1.5, 1.75, 2]) {
      const factor = panelType(scale);
      assert.ok(factor > 0 && factor < 1, `${scale} counter-scales`);
      assert.ok(factor * scale > 1, `${scale} still magnifies`);
      assert.ok(factor * scale < scale, `${scale} magnifies less than the panel`);
    }
  });
});

describe('the shell: the scale the HUD draws at (#1634)', () => {
  // docs/ui-ux.md §11. A window keeps 688 HUD units of height at the largest
  // scale it draws, which the esc menu needs (§12.5). The strip, the console and
  // the capsules over it are 314 of them, so the chrome keeps to half as well.
  it('draws the setting where the window carries it', () => {
    assert.equal(heldUiScale(2, 1376), 2, '200% from a 1,376 px window');
    assert.equal(heldUiScale(1.25, 900), 1.25);
    assert.equal(heldUiScale(1, 768), 1);
  });

  it('holds it where the window would keep less than 688 units', () => {
    for (const [height, held] of [
      [1080, 1.57],
      [900, 1.31],
      [768, 1.12],
      [720, 1.05],
    ] as const) {
      const scale = heldUiScale(2, height);
      assert.equal(scale.toFixed(2), held.toFixed(2), `${height} px`);
      assert.ok(Math.abs(height / scale - 688) < 1e-9, `${height} px keeps ${height / scale}`);
      assert.ok(314 * scale <= height / 2, `${height} px keeps half for the water`);
    }
  });

  it('never holds it below the smallest scale the setting offers', () => {
    assert.equal(heldUiScale(1, 300), 0.75);
    assert.equal(heldUiScale(0.75, 300), 0.75);
  });
});
