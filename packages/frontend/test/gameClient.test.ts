/**
 * The message contract between this client and the match room (#487).
 *
 * `GameClient`'s whole job is translation — server messages into handler
 * calls, player intents into `room.send` — and neither direction had a test,
 * because reaching `attach` used to mean opening a WebSocket. A stub room
 * (test/support/colyseusStub.ts) is all it actually needs.
 *
 * What this protects is a class of bug nothing else here can see. A message
 * the server sends that this client silently drops produces no error anywhere:
 * the socket carries it, nothing is listening, and the player's click does
 * nothing.
 *
 * Half of that class is gone as of #489 — the names and payloads live in
 * `@echoes/shared` now, so a rename or a reshape on one side of the socket
 * stops compiling on both. The half a type cannot reach is a wire-up simply
 * forgotten, and the last two cases here are what hold it.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { CloseCode } from '@colyseus/sdk';
import {
  AiDifficulty,
  Faction,
  FREE_WATER_MAP_ID,
  HarvestThrottle,
  LIFECYCLE,
  MatchPhase,
  encodeEcho,
  CLIENT_MSG,
  RefitKind,
  SERVER_MSG,
  StructureKind,
  UnitKind,
} from '@echoes/shared';
import { clearStorage, installStorage } from './support/headless.ts';
import { StubClient, StubRoom, stubCallbacks, type SentMessage } from './support/colyseusStub.ts';
import { CutLine, HELD_BACK_S, SWALLOWED_S, type Down } from './support/cutLine.ts';
import {
  defaultEndpoint,
  GameClient,
  hasStoredSession,
  storedMissionId,
  type ConnectionStatus,
  type GameClientHandlers,
  type LobbyView,
} from '../src/net/GameClient.ts';
import { joinFailure, refusalSentence } from '../src/net/failure.ts';
import { cannedMap, cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';

/** Everything the shell was told, in the order it was told. */
interface HandlerLog {
  calls: Array<{ name: string; args: unknown[] }>;
  names(): string[];
  argsOf(name: string): unknown[][];
  statuses(): ConnectionStatus[];
}

function recordingHandlers(): { handlers: GameClientHandlers; log: HandlerLog } {
  const calls: HandlerLog['calls'] = [];
  const handlers = new Proxy(
    {},
    {
      get:
        (_target, property) =>
        (...args: unknown[]): void => {
          calls.push({ name: String(property), args });
        },
    }
  ) as GameClientHandlers;
  return {
    handlers,
    log: {
      calls,
      names: () => calls.map((call) => call.name),
      argsOf: (name) => calls.filter((call) => call.name === name).map((call) => call.args),
      statuses: () =>
        calls
          .filter((call) => call.name === 'onStatus')
          .map((call) => call.args[0] as ConnectionStatus),
    },
  };
}

/**
 * Every client a test connected, let go of after it as the shell lets go at
 * unmount: one that holds a room is counting its silence, and Node waits for
 * a running timer before a test file may end.
 */
const held: GameClient[] = [];

/** A client over `net`, let go of when the test ends. */
function clientOver(handlers: GameClientHandlers, net: StubClient): GameClient {
  const client = new GameClient(handlers, 'ws://test', net as unknown as never, stubCallbacks);
  held.push(client);
  return client;
}

async function connected(
  options: Parameters<GameClient['connect']>[0] = {}
): Promise<{ client: GameClient; room: StubRoom; net: StubClient; log: HandlerLog }> {
  const room = new StubRoom();
  const net = new StubClient(room);
  const { handlers, log } = recordingHandlers();
  const client = clientOver(handlers, net);
  await client.connect(options);
  return { client, room, net, log };
}

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  for (const client of held.splice(0)) client.disconnect();
  clearStorage();
});

describe('development study isolation', () => {
  it('refuses the fixture outside its development entry, before opening a socket', async () => {
    const { net, log } = await connected({ mapId: FREE_WATER_MAP_ID });
    assert.equal(net.calls.length, 0);
    assert.deepEqual(log.statuses(), ['connecting', 'error']);
  });

  it('never resumes a study token into a normal match', async () => {
    window.sessionStorage.setItem('echoes.reconnection', 'study-seat');
    window.sessionStorage.setItem('echoes.reconnection.mission', '');
    window.sessionStorage.setItem('echoes.reconnection.study', FREE_WATER_MAP_ID);
    assert.equal(hasStoredSession(), false);
    const { net } = await connected();
    assert.equal(net.callOf('reconnect'), undefined);
    assert.ok(net.callOf('joinOrCreate'));
  });
});

/** Every intent, and the message the room is listening for. */
const ORDERS: Array<[string, (client: GameClient) => void, SentMessage]> = [
  [
    'chooseFaction',
    (c) => c.chooseFaction(Faction.Hadron),
    { type: 'faction', payload: { faction: Faction.Hadron } },
  ],
  ['setReady', (c) => c.setReady(true), { type: 'ready', payload: { ready: true } }],
  [
    'addAi',
    (c) => c.addAi(AiDifficulty.Veteran),
    { type: 'addAi', payload: { difficulty: AiDifficulty.Veteran } },
  ],
  ['removeAi', (c) => c.removeAi('seat-2'), { type: 'removeAi', payload: { sessionId: 'seat-2' } }],
  [
    'setAiDifficulty',
    (c) => c.setAiDifficulty('seat-2', AiDifficulty.Veteran),
    { type: 'aiDifficulty', payload: { sessionId: 'seat-2', difficulty: AiDifficulty.Veteran } },
  ],
  [
    'embark',
    (c) => c.embark([11, 12], 40),
    { type: 'embark', payload: { unitIds: [11, 12], carrierId: 40 } },
  ],
  ['disembark', (c) => c.disembark([40]), { type: 'disembark', payload: { unitIds: [40] } }],
  [
    'moveTo',
    (c) => c.moveTo([11], 100, 200, true),
    { type: 'move', payload: { unitIds: [11], x: 100, y: 200, queued: true } },
  ],
  [
    'moveTo, at a depth',
    (c) => c.moveTo([11], 100, 200, false, 1250),
    { type: 'move', payload: { unitIds: [11], x: 100, y: 200, depth: 1250, queued: false } },
  ],
  [
    'moveTo, at an explicit fixed depth',
    (c) => c.moveTo([11, 12], 100, 200, true, 1250, true),
    {
      type: 'move',
      payload: { unitIds: [11, 12], x: 100, y: 200, depth: 1250, queued: true, fixedDepth: true },
    },
  ],
  [
    'attackMoveTo',
    (c) => c.attackMoveTo([11], 100, 200, false),
    { type: 'attackMove', payload: { unitIds: [11], x: 100, y: 200, queued: false } },
  ],
  [
    'attackMoveTo, at a depth',
    (c) => c.attackMoveTo([11], 100, 200, true, 640),
    { type: 'attackMove', payload: { unitIds: [11], x: 100, y: 200, depth: 640, queued: true } },
  ],
  ['stop', (c) => c.stop([11]), { type: 'stop', payload: { unitIds: [11] } }],
  [
    'changeDepthBy',
    (c) => c.changeDepthBy([11, 12], -150),
    { type: 'depth', payload: { unitIds: [11, 12], depth: -150, relative: true } },
  ],
  [
    'setHoldPosition',
    (c) => c.setHoldPosition([11], true),
    { type: 'hold', payload: { unitIds: [11], active: true } },
  ],
  [
    'setRally',
    (c) => c.setRally([21], 300, 400),
    { type: 'rally', payload: { structureIds: [21], x: 300, y: 400 } },
  ],
  [
    'setSilentRunning',
    (c) => c.setSilentRunning([11], true),
    { type: 'silent', payload: { unitIds: [11], active: true } },
  ],
  ['activeSonar', (c) => c.activeSonar(11), { type: 'ping', payload: { unitId: 11 } }],
  ['commanderAbility', (c) => c.commanderAbility(), { type: 'ability', payload: {} }],
  ['resign', (c) => c.resign(), { type: 'resign', payload: {} }],
  [
    'launchTorpedo',
    (c) => c.launchTorpedo([11], 101),
    { type: 'torpedo', payload: { unitIds: [11], contactId: 101 } },
  ],
  [
    'deployNoisemaker',
    (c) => c.deployNoisemaker([11]),
    { type: 'noisemaker', payload: { unitIds: [11] } },
  ],
  ['layMine', (c) => c.layMine([11]), { type: 'mine', payload: { unitIds: [11] } }],
  [
    'dropDepthCharge',
    (c) => c.dropDepthCharge([11], 1200),
    { type: 'depthcharge', payload: { unitIds: [11], depth: 1200 } },
  ],
  [
    'attackContact',
    (c) => c.attackContact([11], 101, true),
    { type: 'attack', payload: { unitIds: [11], contactId: 101, queued: true } },
  ],
  [
    'harvest',
    (c) => c.harvest([13], 2, false),
    { type: 'harvest', payload: { unitIds: [13], nodeId: 2, queued: false } },
  ],
  [
    'setThrottle',
    (c) => c.setThrottle([13], HarvestThrottle.Trickle),
    { type: 'throttle', payload: { unitIds: [13], throttle: HarvestThrottle.Trickle } },
  ],
  [
    'build',
    (c) => c.build(StructureKind.Refinery, 500, 600),
    { type: 'build', payload: { kind: StructureKind.Refinery, x: 500, y: 600 } },
  ],
  [
    'produce',
    (c) => c.produce(21, UnitKind.Corvette),
    { type: 'produce', payload: { structureId: 21, kind: UnitKind.Corvette } },
  ],
  [
    'refit',
    (c) => c.refit(21, RefitKind.Pressure),
    { type: 'refit', payload: { structureId: 21, kind: RefitKind.Pressure } },
  ],
];

/**
 * Where the client dials when nobody tells it (#624).
 *
 * Three states, because `VITE_SERVER_URL` has three at build time and only one
 * of them used to be exercised. Set is what every image does. *Empty* is what a
 * Dockerfile's `ENV VAR=$ARG` bakes when the argument is not passed, and `??`
 * does not treat it as absent — it reaches colyseus as `new Client('')`, which
 * throws `TypeError: Invalid URL` from a default parameter, so the failure is a
 * crash at construction rather than anything `listMatches` can swallow. Unset is
 * the dev server and CI.
 *
 * The shim in test/support/viteAssetHooks.mjs reads `import.meta.env` through to
 * `process.env` on every access, which is why moving the variable between two
 * calls here reaches a module that was imported once.
 */
describe('the match client: where it dials when nobody says', () => {
  const location = (
    globalThis as unknown as { window: { location: { protocol: string; hostname: string } } }
  ).window.location;
  const originalUrl = process.env.VITE_SERVER_URL;
  const originalProtocol = location.protocol;

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.VITE_SERVER_URL;
    else process.env.VITE_SERVER_URL = originalUrl;
    location.protocol = originalProtocol;
  });

  /** Constructing is the assertion: colyseus parses the endpoint eagerly. */
  function constructs(): string {
    const { handlers } = recordingHandlers();
    const endpoint = defaultEndpoint();
    new GameClient(handlers);
    return endpoint;
  }

  it("takes the page's own scheme and host when the variable is unset", () => {
    delete process.env.VITE_SERVER_URL;
    assert.equal(constructs(), `ws://${location.hostname}:3000`);
  });

  it('treats an empty variable as unset rather than as an address', () => {
    process.env.VITE_SERVER_URL = '';
    assert.equal(constructs(), `ws://${location.hostname}:3000`);
  });

  it('uses the variable when the operator supplied one', () => {
    process.env.VITE_SERVER_URL = 'wss://games.example:3000';
    assert.equal(constructs(), 'wss://games.example:3000');
  });

  /**
   * A page served over https: may not open a ws: socket — the browser blocks it
   * as active mixed content, and blocks the http: /matchmake/ POST colyseus
   * derives from the same URL too, so the symptom is an empty room list.
   */
  it('answers wss on a secure page, and keeps the port', () => {
    delete process.env.VITE_SERVER_URL;
    location.protocol = 'https:';
    assert.equal(defaultEndpoint(), `wss://${location.hostname}:3000`);
  });
});

describe('the match client: getting into a room', () => {
  it('waits for the initial state snapshot before reading the roster', async () => {
    const room = new StubRoom();
    room.state.set({ phase: MatchPhase.Lobby, mapId: 'ventfront-divide', winnerSlot: -1 });
    room.seat('seat-1', { name: 'Nacre', slot: 0 });
    room.deferInitialState();

    const net = new StubClient(room);
    const { handlers, log } = recordingHandlers();
    const client = clientOver(handlers, net);
    await client.connect({});

    assert.deepEqual(log.statuses(), ['connecting', 'connected']);
    assert.deepEqual(log.argsOf('onLobby'), [], 'the undecoded state has no roster to draw');

    room.receiveInitialState();
    assert.deepEqual(log.argsOf('onLobby'), [
      [
        {
          phase: MatchPhase.Lobby,
          mapId: 'ventfront-divide',
          winnerSlot: -1,
          winner: null,
          players: [
            {
              sessionId: 'seat-1',
              name: 'Nacre',
              slot: 0,
              faction: 0,
              ready: false,
              connected: true,
              isAi: false,
              difficulty: 0,
            },
          ],
        },
      ],
    ]);

    room.changePlayer('seat-1', { ready: true });
    const updatedLobby = log.argsOf('onLobby').at(-1)?.[0] as LobbyView | undefined;
    assert.equal(updatedLobby?.players[0]?.ready, true);
    room.finishLeave();
  });

  it('takes the three doors in the documented order of specificity', async () => {
    // A room id names a room, and matchmaking cannot improve on that.
    const byId = await connected({ roomId: '  ABC123  ', name: 'Marr' });
    installStorage();
    assert.equal(byId.net.callOf('joinById')?.target, 'ABC123', 'the code is trimmed');
    assert.deepEqual(byId.net.callOf('joinById')?.options, { name: 'Marr' });

    // `create` makes a room of its own rather than looking for one.
    const made = await connected({ create: 'private', mapId: 'smoke-basin' });
    const create = made.net.callOf('create');
    assert.equal(create?.target, 'match');
    assert.deepEqual(create?.options, {
      name: undefined,
      mapId: 'smoke-basin',
      missionId: '',
      private: true,
    });

    installStorage();

    // Quick match keeps joinOrCreate: picking a map is picking a queue.
    const quick = await connected({ mapId: 'smoke-basin' });
    assert.equal(quick.net.callOf('joinOrCreate')?.target, 'match');
    assert.deepEqual(quick.net.callOf('joinOrCreate')?.options, {
      name: undefined,
      mapId: 'smoke-basin',
      missionId: '',
    });
  });

  it("sends '' for a skirmish rather than undefined — one matchmaking pool, not two", async () => {
    const skirmish = await connected({});
    const options = skirmish.net.callOf('joinOrCreate')?.options as { missionId?: unknown };
    assert.equal(options.missionId, '', 'Colyseus matches filter keys by equality');

    const mission = await connected({ missionId: 'prologue', spent: ['marr'] });
    assert.deepEqual(mission.net.callOf('joinOrCreate')?.options, {
      name: undefined,
      mapId: undefined,
      missionId: 'prologue',
      spent: ['marr'],
    });
  });

  it('only sends a roster to a mission room', async () => {
    const skirmish = await connected({ spent: ['marr'] });
    const options = skirmish.net.callOf('joinOrCreate')?.options as Record<string, unknown>;
    assert.equal('spent' in options, false, 'a skirmish has no roster to have spent');
  });

  it('redeems a held seat only for the room the caller asked for', async () => {
    // A first connection parks a token for the skirmish it joined.
    const first = await connected({});
    first.room.reconnectionToken = 'tok-skirmish';
    assert.equal(hasStoredSession(), true, 'the seat is held across a reload');
    assert.equal(storedMissionId(), '', 'and it knows it is a skirmish seat');

    // Asking for a mission must not redeem it: a token is opaque, so the
    // reconnect would succeed and hand back somebody else's water.
    const mission = await connected({ missionId: 'prologue' });
    assert.equal(mission.net.callOf('reconnect'), undefined, 'the mismatched seat was skipped');
    assert.ok(mission.net.callOf('joinOrCreate') !== undefined, 'and the ordinary door was used');
  });

  it('falls back to matchmaking when the held seat is gone', async () => {
    const first = await connected({});
    void first;

    const room = new StubRoom();
    const net = new StubClient(room);
    net.fail('reconnect', { code: 524, message: 'reconnection token invalid or expired.' });
    const { handlers, log } = recordingHandlers();
    const client = clientOver(handlers, net);
    await client.connect({});

    assert.ok(net.callOf('reconnect') !== undefined, 'the seat was tried');
    assert.ok(net.callOf('joinOrCreate') !== undefined, 'and the refusal cost one round trip');
    assert.deepEqual(log.statuses(), ['connecting', 'connected']);
  });

  it('keeps a held seat that nothing answers for, and Retry asks for it again (#2538)', async () => {
    await connected({});
    const net = new StubClient();
    net.fail('reconnect');
    const { handlers, log } = recordingHandlers();
    const client = clientOver(handlers, net);
    await client.connect({});
    assert.equal(net.callOf('joinOrCreate'), undefined, 'no other match is joined over it');
    assert.deepEqual(log.argsOf('onStatus').at(-1), ['error', '', 'unanswered']);

    await client.connect({});
    const asked = net.calls.map(({ method, target }) => [method, target]);
    assert.deepEqual(asked, Array(2).fill(['reconnect', 'token-0']), 'the same seat, twice');
    assert.equal(log.statuses().at(-1), 'connected');
    client.disconnect();
    assert.equal(hasStoredSession(), false, 'and a seat left on purpose is still not offered');
  });

  it('leaves a seat nothing answered for to the title, if the player goes Back (#2538)', async () => {
    await connected({});
    const net = new StubClient();
    net.fail('reconnect');
    const client = clientOver(recordingHandlers().handlers, net);
    await client.connect({});
    client.disconnect();
    assert.equal(hasStoredSession(), true, 'no match was left, so Resume is no stale offer');
  });

  it('redeems a held seat before creating, unless the caller abandons it first', async () => {
    // Worth pinning because it is surprising: `create` does not imply a fresh
    // match. A held seat for the same room kind is redeemed first, and the
    // shell's "Solo game" is only a new match because it passes `resume:
    // false`. A caller that forgets gets the old match back.
    await connected({});
    const greedy = await connected({ create: 'private' });
    assert.ok(greedy.net.callOf('reconnect') !== undefined, 'the held seat won');
    assert.equal(greedy.net.callOf('create'), undefined, 'and nothing was created');

    const fresh = await connected({ create: 'private', resume: false });
    assert.equal(fresh.net.callOf('reconnect'), undefined, 'resume:false abandons it');
    assert.ok(fresh.net.callOf('create') !== undefined, 'and a new room is made');
  });

  it('abandons the seat when the caller says this is a new match', async () => {
    await connected({});
    assert.equal(hasStoredSession(), true);

    const room = new StubRoom();
    const net = new StubClient(room);
    const { handlers } = recordingHandlers();
    await clientOver(handlers, net).connect({
      resume: false,
    });
    assert.equal(net.callOf('reconnect'), undefined, 'a solo game must not resurrect an old match');
  });

  it('reports a refused join as an error carrying the room’s reason, rather than throwing', async () => {
    const net = new StubClient();
    net.fail('joinOrCreate', { code: 526, message: 'This match is full.' });
    const { handlers, log } = recordingHandlers();
    await clientOver(handlers, net).connect({});

    assert.deepEqual(log.statuses(), ['connecting', 'error']);
    assert.deepEqual(log.argsOf('onStatus').at(-1), [
      'error',
      'The room would not take your seat. This match is full.',
      'refused',
    ]);
  });

  it('reports an unanswered join with no reason to show (docs/ui-ux.md §14)', async () => {
    // "A raw error is not a sentence": the SDK's text for a server that never
    // answered is the browser's own, and the overlay says it better.
    const net = new StubClient();
    net.fail('joinOrCreate');
    const { handlers, log } = recordingHandlers();
    await clientOver(handlers, net).connect({});

    assert.deepEqual(log.statuses(), ['connecting', 'error']);
    assert.deepEqual(log.argsOf('onStatus').at(-1), ['error', '', 'unanswered']);
  });

  it('keeps one join in flight, and joins again only once it has settled (§7.6)', async () => {
    // docs/world-map.md §7.6: a retry never doubles a join.
    const net = new StubClient();
    net.fail('joinOrCreate');
    const { handlers, log } = recordingHandlers();
    const client = clientOver(handlers, net);
    const first = client.connect({ resume: false });
    const second = client.connect({ resume: false });
    assert.equal(first, second, 'the second call is answered by the join under way');
    await first;
    assert.equal(net.calls.filter((call) => call.method === 'joinOrCreate').length, 1);
    assert.deepEqual(log.statuses(), ['connecting', 'error']);
    // Settled, a retry is a join of its own.
    await client.connect({ resume: false });
    assert.equal(net.calls.filter((call) => call.method === 'joinOrCreate').length, 2);
    assert.equal(log.statuses().at(-1), 'connected');
  });
});

describe('a failed join: answered or not (docs/ui-ux.md §14, "When something fails")', () => {
  // The SDK throws for both, so the player is told the right one only if the
  // error is read correctly: a down server called a refusal blames the room,
  // and a refusal called an outage hides the room's reason.
  it('calls a join nothing answered unanswered', () => {
    assert.equal(joinFailure(new TypeError('Failed to fetch')), 'unanswered', 'a browser fetch');
    const node = Object.assign(new Error('fetch failed'), { code: 'ECONNREFUSED' });
    assert.equal(joinFailure(node), 'unanswered', "Node's network error, a string code");
    assert.equal(joinFailure(Object.assign(new Error(''), { code: 0 })), 'unanswered', 'XHR 0');
    const socket = Object.assign(new Error(''), { code: 1006 });
    assert.equal(joinFailure(socket), 'unanswered', 'the socket closed before the room spoke');
    for (const code of [502, 503, 504]) {
      const gateway = Object.assign(new Error('Bad Gateway'), { code });
      assert.equal(joinFailure(gateway), 'unanswered', `a proxy's ${code}: the server is down`);
    }
    assert.equal(joinFailure('not even an error'), 'unanswered');
  });

  it('calls a join the server turned down refused', () => {
    for (const code of [400, 404, 500, 522, 523, 526, 4000, 4212]) {
      const refusal = Object.assign(new Error('This match is full.'), { code });
      assert.equal(joinFailure(refusal), 'refused', `code ${code}`);
    }
  });

  it('shows a refusal’s own text only when the room wrote it for the player', () => {
    // MatchRoom.onJoin throws a sentence for the player, and core codes it 526.
    const room = Object.assign(new Error('This match has already started.'), { code: 526 });
    assert.equal(
      refusalSentence(room),
      'The room would not take your seat. This match has already started.'
    );
    // The matchmaker's text is for whoever runs the server: a wrong or stale
    // room code, the refusal a player meets most, is said in the client's words.
    for (const message of ['room "ABCD" not found', 'room "ABCD" is locked']) {
      const said = refusalSentence(Object.assign(new Error(message), { code: 522 }));
      assert.equal(said.includes('room "'), false, message);
      assert.match(said, /That room is not open/);
    }
    for (const [code, message] of [
      [500, 'Internal Server Error'],
      [523, 'unknown mission: nowhere'],
      [526, ''],
    ] as const) {
      const said = refusalSentence(Object.assign(new Error(message), { code }));
      assert.equal(said, 'The server would not seat you in this match.', `${code} ${message}`);
    }
  });
});

describe('the match client: what the room says', () => {
  it('lands every server message on its handler, payload intact', async () => {
    const { room, log } = await connected({});

    const terrain = cannedTerrain();
    const map = cannedMap();
    assert.ok(room.emit('terrain', terrain), 'terrain is handled');
    assert.ok(room.emit('map', map));
    assert.ok(room.emit('nodes', [{ id: 1 }]));
    assert.ok(room.emit('assigned', { slot: 0, faction: Faction.Bathyarch }));
    assert.ok(room.emit('gameOver', { winnerSlot: 0 }));
    assert.ok(room.emit('mission', { id: 'prologue' }));
    assert.ok(room.emit('missionLine', { text: 'Hold your depth.' }));
    assert.ok(room.emit('missionOver', { outcome: 0 }));

    assert.deepEqual(log.argsOf('onTerrain'), [[terrain]], 'handed over unchanged');
    assert.deepEqual(log.argsOf('onMap'), [[map]]);
    assert.deepEqual(log.argsOf('onNodes'), [[[{ id: 1 }]]]);
    assert.deepEqual(log.argsOf('onAssigned'), [[{ slot: 0, faction: Faction.Bathyarch }]]);
    assert.deepEqual(log.argsOf('onGameOver'), [[{ winnerSlot: 0 }]]);
    assert.deepEqual(log.argsOf('onMission'), [[{ id: 'prologue' }]]);
    assert.deepEqual(log.argsOf('onMissionLine'), [[{ text: 'Hold your depth.' }]]);
    assert.deepEqual(log.argsOf('onMissionOver'), [[{ outcome: 0 }]]);
  });

  it("replays a join's ground writes as a delta, after the ground and in its task (#1496)", async () => {
    const { room, log } = await connected({});
    const opening = cannedTerrain();
    const changes = [{ index: 3, floorM: 2900, ceilingM: 0, biome: 3 }];
    room.emit('terrain', { ...opening, revision: 1, changes });
    assert.deepEqual(
      log.argsOf('onTerrain'),
      [[{ ...opening, revision: 1 }]],
      'the opening ground'
    );
    assert.deepEqual(log.argsOf('onGround'), [[changes]], 'its writes, before the emit returns');
    assert.deepEqual(log.names().slice(-2), ['onTerrain', 'onGround'], 'ground first, then writes');
  });

  it('normalises a ground delta with no cells to an empty list', async () => {
    const { room, log } = await connected({});
    room.emit('ground', { cells: [{ index: 3, floorM: 2900, ceilingM: 0, biome: 3 }] });
    room.emit('ground', {});
    assert.deepEqual(log.argsOf('onGround'), [
      [[{ index: 3, floorM: 2900, ceilingM: 0, biome: 3 }]],
      [[]],
    ]);
  });

  it('reconstructs the delta channel exactly, and refuses a patch with a gap', async () => {
    const { room, log } = await connected({});
    const first = cannedSnapshot(100);
    const second = cannedSnapshot(200);
    second.peakSig = 71;
    second.units = second.units.slice(1);
    const third = cannedSnapshot(300);

    // Encoded by the same function the room encodes with, so this is the real
    // wire format rather than a guess at it.
    room.emit('echo', encodeEcho(null, first, 0));
    assert.deepEqual(log.argsOf('onEcho').at(-1)?.[0], first, 'a keyframe is its own answer');

    room.emit('echo', encodeEcho(first, second, 1, false));
    assert.deepEqual(
      log.argsOf('onEcho').at(-1)?.[0],
      second,
      'and a patch rebuilds the snapshot the server actually had'
    );
    assert.equal(log.argsOf('onEcho').length, 2);

    // A patch against a snapshot this client never had is a gap, and a gap can
    // only be a bug. Nothing is guessed: it is dropped, and the picture on
    // screen stays the last one that was true.
    room.emit('echo', { ...encodeEcho(second, third, 9, false) });
    assert.equal(log.argsOf('onEcho').length, 2, 'the orphaned patch was dropped');

    room.emit('echo', encodeEcho(null, third, 10));
    assert.deepEqual(log.argsOf('onEcho').at(-1)?.[0], third, 'the next keyframe restored it');
  });

  it('starts a reconnection from a clean delta history', async () => {
    // A reconnection is a fresh client and the server sends it whole, so a
    // patch left over from the old socket must not be applied to the new one.
    const { room, log } = await connected({});
    room.emit('echo', encodeEcho(null, cannedSnapshot(100), 4));
    assert.equal(log.argsOf('onEcho').length, 1);

    room.drop();
    assert.equal(log.statuses().includes('reconnecting'), true, 'and said so');
    room.reconnect();
    assert.equal(log.statuses().at(-1), 'connected', 'the SDK restored this room');

    // Seq 5 would follow the seq 4 above if the history had survived the
    // reconnect, and must not.
    room.emit('echo', encodeEcho(cannedSnapshot(100), cannedSnapshot(200), 5, false));
    assert.equal(log.argsOf('onEcho').length, 1, 'the stale patch found no history to apply to');
  });

  /**
   * The lobby view, and what is allowed to produce one.
   *
   * The room's schema carries `tick` beside the four things a lobby is a view
   * of, and the tick moves five times a second for the length of the match. A
   * client subscribed to the whole schema hears all of it, which is why this
   * one subscribes to the four fields instead — so these tests are about which
   * changes reach the shell, and just as much about which do not.
   */
  it('treats joining as a lobby view of its own', async () => {
    const { log } = await connected({});
    assert.equal(log.argsOf('onLobby').length, 1, 'the room is on screen before the first sync');

    // And that view is assembled from a state the decoder has reflected but
    // not yet decoded: `players` is there because reflection auto-initialises
    // the root's referenced types, and the three primitives are not, because
    // it leaves those to the first patch — which the join handshake has not
    // delivered when `onJoin` fires. Forwarding them raw would put
    // `undefined` into a `LobbyView` whose type says `MatchPhase`, and the
    // shell picks a screen on it.
    const view = log.argsOf('onLobby').at(-1)?.[0] as LobbyView;
    assert.deepEqual(
      view,
      { phase: MatchPhase.Lobby, mapId: '', winnerSlot: -1, winner: null, players: [] },
      'so an undecoded state reads as the standing-by room it is'
    );
  });

  it('says nothing when only the tick has moved', async () => {
    const { room, log } = await connected({});
    room.tick();
    room.tick();
    room.tick();
    assert.equal(room.state.tick, 3, 'the simulation did advance');
    assert.equal(log.argsOf('onLobby').length, 1, 'and the lobby heard none of it');
  });

  it('pushes a view when a field the lobby reads moves', async () => {
    const { room, log } = await connected({});

    room.changeState({ mapId: 'smoke-basin' });
    assert.equal(log.argsOf('onLobby').length, 2, 'the water is a lobby fact');

    room.tick();
    room.changeState({ phase: MatchPhase.Playing });
    room.tick();
    assert.equal(log.argsOf('onLobby').length, 3, 'so is the phase, and the ticks between are not');

    room.changeState({ winnerSlot: 0 });
    const view = log.argsOf('onLobby').at(-1)?.[0] as LobbyView;
    assert.equal(log.argsOf('onLobby').length, 4, 'and so is a resolved match');
    assert.deepEqual(
      { phase: view.phase, mapId: view.mapId, winnerSlot: view.winnerSlot },
      { phase: MatchPhase.Playing, mapId: 'smoke-basin', winnerSlot: 0 },
      'each of them as the schema now holds it'
    );
  });

  it('pushes a view for the roster, and for a commander already in it', async () => {
    const { room, log } = await connected({});

    const marr = room.seat('seat-1', { name: 'Marr', slot: 1, faction: Faction.Bathyarch });
    room.seat('seat-2', { name: 'Tessel', slot: 0, faction: Faction.Hadron, isAi: true });
    assert.equal(log.argsOf('onLobby').length, 3, 'each arrival is a change');
    const seated = (log.argsOf('onLobby').at(-1)?.[0] as LobbyView).players;
    assert.deepEqual(
      seated.map((player) => player.name),
      ['Tessel', 'Marr'],
      'and the roster is in slot order rather than join order'
    );

    // A commander picking a navy or readying up moves the seat and not the map
    // holding it, so the roster's own callbacks never fire for it — which is
    // the case a subscription to the collection alone would miss.
    room.changePlayer('seat-1', { faction: Faction.Pelagia, ready: true });
    assert.equal(log.argsOf('onLobby').length, 4, 'a seat that changes is a change');
    const ready = (log.argsOf('onLobby').at(-1)?.[0] as LobbyView).players.at(-1);
    assert.deepEqual(
      { faction: ready?.faction, ready: ready?.ready },
      { faction: Faction.Pelagia, ready: true },
      'and the row says what the seat now says'
    );

    room.unseat('seat-2');
    assert.equal(log.argsOf('onLobby').length, 5, 'and so is a seat emptying');
    assert.equal((log.argsOf('onLobby').at(-1)?.[0] as LobbyView).players.length, 1);
    assert.equal(marr.watchers, 1, 'the seat still here is still watched');
  });

  it('keeps the winner as they were once they have left the room (#2442)', async () => {
    const { room, log } = await connected({});
    const last = () => log.argsOf('onLobby').at(-1)?.[0] as LobbyView;
    room.seat('seat-1', { name: 'Marr', slot: 1, faction: Faction.Bathyarch });
    room.seat('seat-2', { name: 'Tessel', slot: 0, faction: Faction.Hadron });
    room.changeState({ phase: MatchPhase.Playing });
    assert.equal(last().winner, null, 'nobody has won a match still being played');

    room.changeState({ phase: MatchPhase.Ended, winnerSlot: 0 });
    assert.equal(last().winner?.name, 'Tessel');
    room.unseat('seat-2');
    assert.deepEqual(
      last().players.map((player) => player.name),
      ['Marr'],
      'the premise: the seat is empty'
    );
    assert.deepEqual(
      [last().winner?.name, last().winner?.faction],
      ['Tessel', Faction.Hadron],
      'and who won has not changed'
    );

    room.changeState({ phase: MatchPhase.Playing, winnerSlot: -1 });
    assert.equal(last().winner, null, 'a rematch has no winner yet');
    room.changeState({ phase: MatchPhase.Ended, winnerSlot: 1 });
    assert.equal(last().winner?.name, 'Marr', 'and then its own');
  });

  it('knows a winner who left before the room told of the result (#2442)', async () => {
    // The step that decides a match and the Echo pass that tells of it are up to a
    // fifth of a second apart, and the roster is patched in between.
    const { room, log } = await connected({});
    const last = () => log.argsOf('onLobby').at(-1)?.[0] as LobbyView;
    room.seat('seat-1', { name: 'Marr', slot: 1 });
    room.seat('seat-2', { name: 'Tessel', slot: 0, faction: Faction.Hadron });
    room.changeState({ phase: MatchPhase.Playing });

    room.unseat('seat-2');
    assert.equal(last().winner, null, 'the premise: gone, with no result yet');
    room.changeState({ phase: MatchPhase.Ended, winnerSlot: 0 });
    assert.deepEqual([last().players.length, last().winner?.name], [1, 'Tessel']);
  });

  it('takes its listeners with it when a seat empties', async () => {
    // A listener outliving the thing it listens to is the leak this class is
    // most exposed to: it reconnects, and a match can seat four commanders.
    const { room } = await connected({});
    const tessel = room.seat('seat-2', { name: 'Tessel', slot: 0 });
    assert.equal(tessel.watchers, 1, 'a seated commander is watched');
    room.unseat('seat-2');
    assert.equal(tessel.watchers, 0, 'and an empty seat is not');
  });

  it('lets go of the room when the player leaves', async () => {
    const { client, room, log } = await connected({});
    const pushed = log.argsOf('onLobby').length;
    client.disconnect();

    room.changeState({ mapId: 'smoke-basin' });
    room.seat('seat-2', { name: 'Tessel', slot: 1 });
    assert.equal(log.argsOf('onLobby').length, pushed, 'a room nobody is in says nothing');
    assert.equal(room.state.watchers('mapId'), 0, 'because nothing is listening to it');
    assert.equal(room.state.players.watchers, 0, 'nor to its roster');
  });

  it('does not stack a second set of listeners on a reconnection', async () => {
    // The stub hands the same room back, which is what makes this checkable:
    // a re-attach that did not first let go would leave two subscriptions on
    // one field, and every later change would be pushed twice.
    const { room, log } = await connected({});
    room.drop();
    room.reconnect();

    const pushed = log.argsOf('onLobby').length;
    room.changeState({ mapId: 'smoke-basin' });
    assert.equal(log.argsOf('onLobby').length, pushed + 1, 'callbacks stayed attached once');
    assert.equal(room.state.watchers('mapId'), 1, 'one field, one listener');
  });

  it('parks the token the room will honour, each time a lost signal is found (#2537)', async () => {
    const { room } = await connected({});
    for (const loss of ['first', 'second']) {
      const spent = room.reconnectionToken;
      room.drop();
      room.reconnect();
      await Promise.resolve();
      assert.notEqual(room.reconnectionToken, spent, 'the room issued a new one');

      // The reload: a fresh page's client, with only the tab's storage to go on.
      const reloaded = await connected({});
      assert.equal(
        reloaded.net.callOf('reconnect')?.target,
        room.reconnectionToken,
        `after the ${loss} loss the reload asks for the seat by its live token`
      );
      // That client parked its own stub room's token. Put back the live one.
      window.sessionStorage.setItem('echoes.reconnection', room.reconnectionToken);
    }
  });

  it('parks no token for a player who leaves as the signal is found', async () => {
    const room = new StubRoom();
    const { handlers } = recordingHandlers();
    let found = false;
    const client = clientOver(
      {
        ...handlers,
        onStatus: (status) => {
          if (found && status === 'connected') client.disconnect();
        },
      },
      new StubClient(room)
    );
    await client.connect({});
    found = true;
    room.drop();
    room.reconnect();
    await Promise.resolve();
    assert.equal(hasStoredSession(), false, 'a seat left on purpose is not offered again');
  });

  it('reports a room error as a readable status', async () => {
    const { room, log } = await connected({});
    room.raiseError(4212, 'room is locked');
    assert.equal(log.statuses().at(-1), 'error');
    assert.match(String(log.argsOf('onStatus').at(-1)?.[1]), /4212.*room is locked/);
  });

  it('exposes the seat and the room code the shell needs', async () => {
    const { client } = await connected({});
    assert.equal(client.sessionId, 'seat-1');
    assert.equal(client.roomId, 'room-1', 'the code a host hands somebody — ui-ux.md §14');
  });

  it('does not chase a seat the player deliberately left', async () => {
    const { client, room, log } = await connected({});
    client.disconnect();
    room.drop();
    assert.equal(
      log.statuses().includes('reconnecting'),
      false,
      'leaving is not the same event as being dropped'
    );
    assert.equal(room.left, true);
  });
});

/**
 * A link that stalls with its socket still open (#2242, docs/tech-stack.md
 * "Reconnection").
 *
 * The socket says nothing about it, so nothing here may be driven by `drop`:
 * the room simply stops, and the client has to notice by itself.
 */
describe('the match client: a link that stalls', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setInterval'] }));
  afterEach(() => mock.timers.reset());

  /** Let `seconds` go by, one at a time, as they do. */
  const pass = (seconds: number): void => {
    for (let second = 0; second < seconds; second += 1) mock.timers.tick(1000);
  };

  /** A client in a match that has sent it one snapshot. */
  async function playing(): Promise<Awaited<ReturnType<typeof connected>>> {
    const world = await connected({});
    world.room.changeState({ phase: MatchPhase.Playing });
    world.room.emit('echo', encodeEcho(null, cannedSnapshot(100), 0));
    return world;
  }

  it('says the signal is lost once the snapshots stop, and not before', async () => {
    const { log } = await playing();
    pass(LIFECYCLE.STALL_NOTICE_S - 1);
    assert.equal(log.statuses().at(-1), 'connected', 'a short stall is a phone’s ordinary day');
    pass(1);
    assert.equal(log.statuses().at(-1), 'reconnecting');
  });

  it('is connected again on the next snapshot, and says so before handing it over', async () => {
    const { room, log } = await playing();
    pass(LIFECYCLE.STALL_NOTICE_S);
    room.emit('echo', encodeEcho(cannedSnapshot(100), cannedSnapshot(112), 1, false));
    assert.deepEqual(log.names().slice(-2), ['onStatus', 'onEcho'], 'the overlay goes first');
    assert.equal(log.statuses().at(-1), 'connected');
    assert.deepEqual(room.closes, [], 'the socket was good, and was kept');

    pass(LIFECYCLE.STALL_NOTICE_S - 1);
    assert.equal(log.statuses().at(-1), 'connected', 'and the count began again');
  });

  it('lets go of a socket that stays silent, once, so the seat is reconnected to', async () => {
    const { room, log } = await playing();
    pass(LIFECYCLE.STALL_DROP_S - 1);
    assert.deepEqual(room.closes, []);
    pass(1);
    assert.deepEqual(room.closes, [CloseCode.MAY_TRY_RECONNECT], 'the code the SDK retries on');
    pass(LIFECYCLE.STALL_DROP_S * 2);
    assert.equal(room.closes.length, 1, 'the retries are the SDK’s from here');
    assert.equal(log.statuses().at(-1), 'reconnecting');

    room.reconnect();
    assert.equal(log.statuses().at(-1), 'connected');
    pass(LIFECYCLE.STALL_NOTICE_S);
    assert.equal(log.statuses().at(-1), 'reconnecting', 'and the new link is watched like the old');
  });

  it('never calls a match quiet while its snapshots come', async () => {
    const { room, log } = await playing();
    for (let second = 1; second <= LIFECYCLE.STALL_DROP_S * 2; second += 1) {
      pass(1);
      room.emit('echo', encodeEcho(null, cannedSnapshot(100 + second), second));
    }
    assert.deepEqual(log.statuses(), ['connecting', 'connected']);
  });

  it('expects no snapshot of a ready room or a result', async () => {
    const { room, log } = await connected({});
    room.changeState({ phase: MatchPhase.Lobby });
    pass(LIFECYCLE.STALL_DROP_S * 2);
    room.changeState({ phase: MatchPhase.Playing });
    pass(1);
    room.changeState({ phase: MatchPhase.Ended });
    pass(LIFECYCLE.STALL_DROP_S * 2);
    assert.deepEqual(log.statuses(), ['connecting', 'connected']);
  });

  it('clears the notice when the match ends under it', async () => {
    const { room, log } = await playing();
    pass(LIFECYCLE.STALL_NOTICE_S);
    room.changeState({ phase: MatchPhase.Ended });
    pass(1);
    assert.equal(log.statuses().at(-1), 'connected', 'a result is not left under the overlay');
  });

  it('stops counting once the player has left, or the room has failed', async () => {
    const left = await playing();
    left.client.disconnect();
    pass(LIFECYCLE.STALL_DROP_S * 2);
    assert.equal(left.log.statuses().at(-1), 'connected');

    const failed = await playing();
    failed.room.raiseError(4212, 'room is locked');
    pass(LIFECYCLE.STALL_DROP_S * 2);
    assert.equal(failed.log.statuses().at(-1), 'error', 'the failure keeps its own words');
  });
});

/**
 * How long a lost signal is tried for (#2538, docs/tech-stack.md "Reconnection").
 *
 * The retry loop is the SDK's own here (test/support/cutLine.ts): the fault was
 * in when it stops, and the cure rests on when it asks.
 */
describe('the match client: a signal lost for a while', () => {
  const GRACE_S = LIFECYCLE.RECONNECT_GRACE_S;
  /** How late the room can notice a line gone without a word: `STALL_DROP_S` says why. */
  const LATEST_S = 9;
  /** The longest a signal is back unfound: the SDK's longest wait, then the browser's hold. */
  const WAIT_S = new StubRoom().reconnection.maxDelay / 1000 + HELD_BACK_S;

  const letGo = (): void => {
    mock.timers.reset();
    mock.restoreAll();
  };
  afterEach(letGo);

  /** What a client last heard of its room: the phase, and whether its player had readied. */
  type Heard = Parameters<CutLine['tell']>;

  /**
   * A client whose line goes down `ageS` after it took its seat, which with
   * `late` was given to a player who had already left. With no `heard` the room
   * has told it nothing yet.
   */
  async function lost(
    down: Down,
    {
      ageS = 60,
      noticedS = LATEST_S,
      late = false,
      heard,
    }: { ageS?: number; noticedS?: number; late?: boolean; heard?: Heard } = {}
  ): Promise<{ client: GameClient; line: CutLine; log: HandlerLog }> {
    letGo();
    // Not from zero, which the SDK reads as a room never joined.
    mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: 1_000_000 });
    const line = new CutLine();
    const net = new StubClient(line.room as unknown as StubRoom);
    if (late) net.hang('joinOrCreate');
    const { handlers, log } = recordingHandlers();
    const client = clientOver(handlers, net);
    const joining = client.connect({ resume: false });
    if (late) client.disconnect();
    net.answerHung();
    await joining;
    line.pass(ageS);
    line.left = false; // a leave sent just before the line went reached nobody
    if (heard !== undefined) line.tell(...heard);
    line.cut(down, noticedS);
    return { client, line, log };
  }

  it('finds its seat whenever it comes back inside the grace, however young the seat', async () => {
    for (const ageS of [0, 60]) {
      for (const noticedS of [0, 6, LATEST_S]) {
        // The overlay promises 90 s. The room lets go `noticedS` after them, and
        // a signal has to be back one whole wait before it does.
        const lastS = Math.min(GRACE_S, GRACE_S + noticedS - WAIT_S);
        for (let backS = 0; backS <= lastS; backS += 5) {
          const { line, log } = await lost('refuses', { ageS, noticedS });
          line.pass(backS);
          line.restore();
          line.pass(WAIT_S);
          const how = `${ageS} s old, back after ${backS} s, noticed after ${noticedS} s`;
          assert.equal(log.statuses().at(-1), 'connected', how);
          assert.equal(hasStoredSession(), true, `${how}: and a reload can resume it`);
        }
      }
    }
  });

  it('finds the seat of a match that may have begun as the signal went', async () => {
    // The last to ready starts the match, or the rematch, with everybody the
    // room has not yet noticed gone. So a player who had readied may be in it.
    for (const phase of [MatchPhase.Lobby, MatchPhase.Ended]) {
      const { line, log } = await lost('refuses', { heard: [phase, true] });
      line.pass(75);
      line.restore();
      line.pass(WAIT_S);
      assert.equal(log.statuses().at(-1), 'connected', MatchPhase[phase]);
    }
  });

  it('is given the whole grace each time it is lost', async () => {
    const { line, log } = await lost('refuses');
    for (const loss of ['first', 'second', 'third']) {
      line.pass(GRACE_S);
      line.restore();
      line.pass(WAIT_S);
      assert.equal(log.statuses().at(-1), 'connected', `the ${loss} time`);
      line.cut('refuses', LATEST_S);
    }
  });

  it('is given up once no room can hold its seat, and not before', async () => {
    const { line, log } = await lost('refuses', { heard: [MatchPhase.Playing] });
    line.pass(GRACE_S + LATEST_S);
    assert.equal(log.statuses().at(-1), 'reconnecting', 'the room may hold it until now');
    line.pass(WAIT_S);
    assert.equal(log.statuses().at(-1), 'closed');
    const made = line.tries.length;
    const last = line.tries.at(-1) ?? 0;
    assert.ok(last >= GRACE_S + LATEST_S, `the last of ${made} tries was made at ${last} s`);
    line.pass(GRACE_S);
    assert.equal(line.tries.length, made, 'and none is made after it');
  });

  it('is tried for no longer than the SDK does alone where there is no seat to find', async () => {
    const { maxRetries } = new StubRoom().reconnection;
    // Each time after a loss that had the SDK's limits lifted, and was mended.
    for (const phase of [MatchPhase.Lobby, MatchPhase.Ended]) {
      for (const ageS of [0, 60]) {
        const { line, log } = await lost('refuses', { ageS });
        line.restore();
        line.pass(1);
        assert.equal(log.statuses().at(-1), 'connected', 'the premise: it was found again');
        line.tell(phase);
        line.cut('refuses', LATEST_S);
        line.pass(GRACE_S);
        const how = `${MatchPhase[phase]}, ${ageS} s old, not readied`;
        assert.equal(log.statuses().at(-1), 'closed', how);
        assert.equal(line.tries.length, ageS === 0 ? 0 : maxRetries, how);
      }
    }
  });

  it('is not tried for past the grace where the line swallows a try', async () => {
    const { line, log } = await lost('swallows');
    line.pass(SWALLOWED_S);
    assert.equal(log.statuses().at(-1), 'reconnecting', 'the browser still waits on the first');
    line.pass(1);
    assert.equal(log.statuses().at(-1), 'closed', 'the overlay has no button to leave it by');
    assert.equal(line.tries.length, 1);
  });

  it('carries the leave of a player who has gone, for as long', async () => {
    for (const late of [false, true]) {
      const { client, line } = await lost('refuses', { late });
      client.disconnect();
      line.pass(GRACE_S);
      assert.equal(line.left, false, 'the premise: nothing has got through');
      line.restore();
      line.pass(WAIT_S);
      assert.equal(line.left, true, `gone ${late ? 'before the join was answered' : 'since'}`);
    }
  });
});

/**
 * A seat left while the line could not say so (#2531, docs/tech-stack.md
 * "Reconnection").
 *
 * The SDK forgets a leave as soon as it is sent, so its retry brings back a room
 * the player has left like any other that dropped.
 */
describe('the match client: a seat left on a lost signal', () => {
  /** Every way to have left a room that never heard it, its line down since. */
  const LOST: Array<[string, () => Promise<{ room: StubRoom; log: HandlerLog }>]> = [
    [
      'while the SDK was retrying',
      async () => {
        const { client, room, log } = await connected({});
        room.drop();
        client.disconnect();
        return { room, log };
      },
    ],
    [
      'down a line nobody had seen die',
      async () => {
        const { client, room, log } = await connected({});
        client.disconnect();
        room.left = false; // what was sent down the dead line reached nobody
        room.drop();
        return { room, log };
      },
    ],
    [
      'before the join was answered',
      async () => {
        const room = new StubRoom();
        const net = new StubClient(room);
        net.hang('joinOrCreate');
        const { handlers, log } = recordingHandlers();
        const client = clientOver(handlers, net);
        const joining = client.connect({});
        client.disconnect();
        net.answerHung();
        await joining;
        room.left = false;
        room.drop();
        return { room, log };
      },
    ],
  ];

  it('leaves again each time the room comes back, however the leave was lost', async () => {
    for (const [how, leave] of LOST) {
      const { room, log } = await leave();
      const told = log.calls.length;
      for (const time of ['once', 'and again']) {
        assert.equal(room.left, false, `the premise, ${how}: the room never heard it`);
        room.reconnect();
        assert.equal(room.left, true, `${how}, ${time}`);
        room.left = false;
        room.drop();
      }
      assert.equal(log.calls.length, told, 'a shell that has gone is not told of it');
      assert.equal(hasStoredSession(), false, 'nor offered the seat to resume');
    }
  });
});

describe('the match client: what the player asks for', () => {
  it('sends each intent under the name and shape the room reads', async () => {
    for (const [name, act, expected] of ORDERS) {
      const { client, room } = await connected({});
      act(client);
      assert.deepEqual(room.sent, [expected], `${name} sends one message, and this one`);
    }
  });

  it('sends nothing at all before there is a room', () => {
    const room = new StubRoom();
    const { handlers } = recordingHandlers();
    // Never connected: every intent must be a no-op rather than a throw. The
    // shell's buttons exist before the socket does.
    const client = new GameClient(
      handlers,
      'ws://test',
      new StubClient(room) as unknown as never,
      stubCallbacks
    );
    for (const [, act] of ORDERS) act(client);
    assert.deepEqual(room.sent, [], 'an unconnected client is silent');
  });

  it('drops an order naming no units rather than sending an empty one', async () => {
    const { client, room } = await connected({});
    client.moveTo([], 100, 200);
    client.stop([]);
    client.attackContact([], 101);
    assert.deepEqual(room.sent, [], 'an order with no subject is not an order');
  });
});

describe('the match client: the contract with the room', () => {
  /**
   * These two used to read `MatchRoom.ts` out of `packages/backend` with a
   * regex, because the names were string literals in both packages and nothing
   * else could catch a rename made on one side alone. #489 moved them into
   * `@echoes/shared`, so that is a compile error now and the scan is gone.
   *
   * What is left is the half the types still cannot see. Both sides can agree
   * perfectly about what `missionLine` means and the client can simply never
   * register a handler for it — a forgotten wire-up is not a type error, and
   * its symptom is the same silence the old bug had.
   */
  it('registers a handler for every message the room can send', async () => {
    const { room } = await connected({});
    const handled = new Set(room.handled);
    for (const type of Object.values(SERVER_MSG)) {
      assert.ok(handled.has(type), `nothing handles '${type}' — the room's messages would be lost`);
    }
    assert.equal(handled.size, Object.values(SERVER_MSG).length, 'and nothing else is handled');
  });

  it('sends nothing that is not in the contract', async () => {
    const known = new Set<string>(Object.values(CLIENT_MSG));
    for (const [name, act] of ORDERS) {
      const { client, room } = await connected({});
      act(client);
      for (const message of room.sent) {
        assert.ok(
          known.has(message.type),
          `${name} sends '${message.type}', which is not a message`
        );
      }
    }
  });
});
