/**
 * A match on a page with no server (#2515, docs/tech-stack.md "Solo play with no
 * server"): the real `GameClient`, its solo door, and the real room in the real
 * worker's script, with nothing between them but the worker's own messages.
 *
 * `packages/backend/test/soloRoom.test.ts` holds that the room says the same on
 * either host. This is the other half: that what it says reaches the shell, and
 * that the page promises nothing only a server could keep.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import {
  AiDifficulty,
  Faction,
  LIFECYCLE,
  MatchPhase,
  PROLOGUE_SORROWGATE_HEADER,
  type EchoSnapshot,
  type SoloEvent,
  type SoloRequest,
} from '@echoes/shared';
import { SoloWorkerRealm } from '../../backend/test/support/soloWorker.ts';
import { clearStorage, installStorage } from './support/headless.ts';
import {
  GameClient,
  hasStoredSession,
  storedMissionId,
  type ConnectOptions,
  type ConnectionStatus,
  type GameClientHandlers,
  type LobbyView,
} from '../src/net/GameClient.ts';
import type { JoinFailure } from '../src/net/failure.ts';
import { SoloClient, type SoloWorker } from '../src/net/soloClient.ts';

/** One turn of the event loop, which is as soon as a message between threads can land. */
const turn = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** A `Worker` as a browser gives one: every message, either way, is a task of its own. */
class Worker implements SoloWorker {
  onmessage: ((event: { data: SoloEvent }) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  terminated = false;

  constructor(readonly realm: SoloWorkerRealm) {
    realm.onmessage = ({ data }) => {
      setImmediate(() => {
        if (!this.terminated) this.onmessage?.({ data });
      });
    };
  }

  postMessage(request: SoloRequest): void {
    setImmediate(() => this.realm.postMessage(request));
  }

  terminate(): void {
    this.terminated = true;
    this.realm.terminate();
  }

  /** Play on, and let the page hear of it. */
  async play(seconds: number): Promise<void> {
    for (let ms = 0; ms < seconds * 1000; ms += 50) this.realm.advance(50);
    await turn();
    await turn();
  }
}

/** What the shell has been told last. */
interface Shell {
  statuses: Array<[ConnectionStatus, string | undefined, JoinFailure | undefined]>;
  lobby: LobbyView | null;
  echo: EchoSnapshot | null;
  echoes: number;
  told: string[];
}

function shell(): { heard: Shell; handlers: GameClientHandlers } {
  const heard: Shell = { statuses: [], lobby: null, echo: null, echoes: 0, told: [] };
  const handlers = new Proxy({} as GameClientHandlers, {
    get:
      (_target, name: string) =>
      (...args: unknown[]): void => {
        heard.told.push(name);
        if (name === 'onStatus') heard.statuses.push(args as Shell['statuses'][number]);
        if (name === 'onLobby') heard.lobby = args[0] as LobbyView;
        if (name === 'onEcho') {
          heard.echo = args[0] as EchoSnapshot;
          heard.echoes += 1;
        }
      },
  });
  return { heard, handlers };
}

/** Clients a test opened, let go of after it. */
const open: GameClient[] = [];

async function join(
  options: ConnectOptions
): Promise<{ client: GameClient; heard: Shell; worker: Worker }> {
  const worker = new Worker(await SoloWorkerRealm.start());
  const { heard, handlers } = shell();
  const client = new GameClient(handlers, 'ws://nobody', new SoloClient(() => worker));
  open.push(client);
  await client.connect(options);
  await turn();
  return { client, heard, worker };
}

/** Let an order reach the room, and what it says back reach the page. */
async function answered(): Promise<void> {
  for (let i = 0; i < 4; i++) await turn();
}

const SKIRMISH: ConnectOptions = { mapId: 'ventfront-divide', create: 'private' };

beforeEach(() => {
  installStorage();
  process.env.VITE_SOLO_PAGE = 'true';
});

afterEach(() => {
  for (const client of open.splice(0)) client.disconnect();
  delete process.env.VITE_SOLO_PAGE;
  clearStorage();
});

describe('a match on a page with no server', () => {
  it('goes from the ready room to a result and a rematch', async () => {
    const { client, heard, worker } = await join(SKIRMISH);
    assert.deepEqual(
      heard.statuses.map(([status]) => status),
      ['connecting', 'connected']
    );
    for (const told of ['onMap', 'onTerrain', 'onAssigned']) {
      assert.ok(heard.told.includes(told), `${told}, before a match begins`);
    }
    assert.equal(heard.lobby?.phase, MatchPhase.Lobby);
    assert.deepEqual(
      heard.lobby?.players.map((player) => player.sessionId),
      [client.sessionId]
    );

    // The seat, its navy and its opponent: asked for, and shown as the room has them.
    client.chooseFaction(Faction.Hadron);
    client.addAi(AiDifficulty.Veteran);
    await answered();
    assert.equal(heard.lobby?.players[0]?.faction, Faction.Hadron);
    const opponent = heard.lobby?.players[1];
    assert.ok(opponent?.isAi && opponent.difficulty === AiDifficulty.Veteran);

    client.setReady(true);
    await answered();
    assert.equal(heard.lobby?.phase, MatchPhase.Playing);
    await worker.play(3);
    assert.ok(heard.echoes >= 10, `the water was heard ${heard.echoes} times in three seconds`);
    const ids = heard.echo!.units.map((unit) => unit.id);
    assert.ok(ids.length > 0);
    client.setSilentRunning(ids, true);
    await answered();
    await worker.play(1);
    assert.ok(
      heard.echo!.units.some((unit) => unit.silentRunning),
      'an order reached the water'
    );

    client.resign();
    await answered();
    await worker.play(1);
    assert.ok(heard.told.includes('onGameOver'));
    assert.equal(heard.lobby?.phase, MatchPhase.Ended);
    assert.equal(heard.lobby?.winner?.sessionId, opponent.sessionId);

    client.setReady(true);
    await answered();
    assert.equal(heard.lobby?.phase, MatchPhase.Playing);
  });

  it('plays a mission from the moment it is joined', async () => {
    const { heard, worker } = await join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
    await worker.play(1);
    assert.equal(heard.lobby?.phase, MatchPhase.Playing);
    assert.ok(heard.told.includes('onMission'), 'with its orders');
    assert.ok(heard.echoes > 0);
  });
});

describe('what a page with no server does not promise', () => {
  it('keeps no seat to resume, and shows no code to join by', async () => {
    const { client } = await join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
    assert.equal(hasStoredSession(), false, 'a reload takes the match with it');
    assert.equal(client.roomId, null, 'nobody else can reach the room');
  });

  it('neither offers nor clears a seat this tab holds from a page that has a server', async () => {
    // One site can serve both pages, and a tab's storage belongs to the site.
    const seat = [
      ['echoes.reconnection', 'a-seat-on-a-server'],
      ['echoes.reconnection.mission', PROLOGUE_SORROWGATE_HEADER.id],
    ] as const;
    for (const [key, value] of seat) window.sessionStorage.setItem(key, value);
    const untouched = (after: string): void => {
      assert.equal(hasStoredSession(), false, `${after}: not offered`);
      assert.equal(storedMissionId(), null, `${after}: and no mission to go back to`);
      for (const [key, value] of seat) {
        assert.equal(window.sessionStorage.getItem(key), value, `${after}: ${key}`);
      }
    };
    untouched('at the title');

    // The mission the seat is in, which is when a client would try to resume it.
    const left = await join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
    untouched('in a match');
    left.client.disconnect();
    untouched('after leaving one');

    const stopped = await join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
    stopped.worker.realm.tearNextStep('the step tore');
    await stopped.worker.play(1);
    assert.equal(stopped.heard.statuses.at(-1)?.[0], 'closed');
    untouched('after one that stopped');
  });

  it('never says the signal is lost, however long the water is quiet', async () => {
    mock.timers.enable({ apis: ['setInterval'] });
    try {
      const { heard } = await join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
      // Over a socket this long a silence is a dead line, and the client hangs up on it.
      mock.timers.tick((LIFECYCLE.STALL_DROP_S + 5) * 1000);
      assert.deepEqual(
        heard.statuses.map(([status]) => status),
        ['connecting', 'connected']
      );
    } finally {
      mock.timers.reset();
    }
  });
});

describe('the end of a match on a page with no server', () => {
  it('comes with the player’s leaving, which ends the worker', async () => {
    const { client, heard, worker } = await join(SKIRMISH);
    client.disconnect();
    assert.ok(worker.terminated);
    assert.equal(heard.statuses.at(-1)?.[0], 'connected', 'and is no news to who left');
  });

  it('comes with leaving before the match has loaded, too', async () => {
    const worker = new Worker(await SoloWorkerRealm.start());
    const client = new GameClient(shell().handlers, 'ws://nobody', new SoloClient(() => worker));
    const joining = client.connect(SKIRMISH);
    client.disconnect();
    await joining;
    assert.ok(worker.terminated, 'no match is left running for nobody');
  });

  it('comes of a fault in the match, which is said with what it was', async () => {
    const { heard, worker } = await join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
    worker.realm.tearNextStep('the step tore');
    await worker.play(1);
    assert.deepEqual(heard.statuses.at(-1)?.slice(0, 2), ['closed', 'the step tore']);
    assert.ok(worker.terminated);
  });
});

describe('a match that does not open on a page with no server', () => {
  /** A worker that says one thing to whoever joins. */
  const saying = (answer: (worker: SoloWorker) => void): SoloWorker => {
    const worker: SoloWorker = {
      onmessage: null,
      onerror: null,
      postMessage: () => void setImmediate(() => answer(worker)),
      terminate: () => {},
    };
    return worker;
  };

  async function refusedBy(worker: SoloWorker): Promise<Shell['statuses'][number] | undefined> {
    const { heard, handlers } = shell();
    await new GameClient(handlers, 'ws://nobody', new SoloClient(() => worker)).connect(SKIRMISH);
    return heard.statuses.at(-1);
  }

  it('is not answered when its worker does not load, which is not the player’s doing', async () => {
    const answer = await refusedBy(saying((worker) => worker.onerror?.({})));
    assert.deepEqual(answer, ['error', '', 'unanswered']);
  });

  it('is refused in the room’s words where they are for the player, and in its own where not', async () => {
    const refusal = (byRoom: boolean, reason: string) =>
      saying((worker) => worker.onmessage?.({ data: { kind: 'refused', byRoom, reason } }));
    assert.deepEqual(await refusedBy(refusal(true, 'This match is full.')), [
      'error',
      'The room would not take your seat. This match is full.',
      'refused',
    ]);
    assert.deepEqual(await refusedBy(refusal(false, 'unknown mission: x')), [
      'error',
      'This match could not be opened.',
      'refused',
    ]);
  });
});
