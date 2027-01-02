/**
 * Per-room exception containment — the first test `MatchRoom` has ever had.
 *
 * What is under test is not a function but a *gate*. Colyseus wraps every
 * message handler, the simulation interval and both clock timers if and only if
 * a room defines `onUncaughtException`, and wires none of it if the hook is
 * absent. So the thing worth asserting is the behaviour on the other side of
 * that gate: a throw reaches the hook instead of the process, one room's throw
 * does not end another room's match, and the line it logs is enough to find.
 *
 * The room is booted for real rather than mocked. Two things the matchmaker
 * normally supplies are stubbed and nothing else — the room's listing row, and
 * the internal state flag a room carries once `onCreate` has resolved — because
 * a room with a fake simulation behind it would prove nothing about a torn
 * world, which is the whole reason the two halves of the hook differ.
 *
 * Waiting is done by polling a condition with a hard cap, never by sleeping a
 * chosen number of milliseconds: what these tests assert is *what happened*,
 * and a timeout here is a failure rather than a slow pass.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ClientState, CloseCode, type Client } from '@colyseus/core';
import {
  CLIENT_MSG,
  DRIFT,
  DRIFT_REGION_COUNT,
  MatchPhase,
  MissionOutcome,
  PROLOGUE_SORROWGATE_HEADER,
  SERVER_MSG,
  SIM,
  type MissionResultPayload,
} from '@echoes/shared';

// The boot and delivery harness, shared with `wireValidation.test.ts` since
// #628 rather than written out twice — see the head of that file.
import {
  DISPOSING,
  bootRoom,
  deliver,
  fakeClient,
  internals,
  shutdown,
  startPlaying,
  until,
  type FakeClient,
} from './support/room.ts';
import type { MatchRoom } from '../src/rooms/MatchRoom.ts';
import { handleKeyForSeed } from '../src/sim/handleKey.ts';
import type { Match } from '../src/sim/match.ts';

/**
 * Run `body` and return what the hook logged.
 *
 * `console.log` is swallowed as well as captured, because a room that ends
 * inside `body` runs `onDispose`, which prints its own budget line — true, and
 * not what any assertion here is about.
 */
async function capturingErrors(body: () => Promise<void>): Promise<string[]> {
  const lines: string[] = [];
  const error = console.error;
  const log = console.log;
  console.error = (...args: unknown[]): void => {
    lines.push(args.map(String).join(' '));
  };
  console.log = (): void => {};
  try {
    await body();
  } finally {
    console.error = error;
    console.log = log;
  }
  return lines;
}

/**
 * Run `body` with a listener for unhandled rejections, and return them.
 *
 * node:test already fails a test on an unhandled rejection it caused; the
 * listener and the assertions on what it returns state that intent outright.
 */
async function recordingUnhandled(body: () => Promise<void>): Promise<unknown[]> {
  const unhandled: unknown[] = [];
  const record = (reason: unknown): void => {
    unhandled.push(reason);
  };
  process.on('unhandledRejection', record);
  try {
    await body();
    // A rejection is reported once the microtask queue has drained.
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
  } finally {
    process.off('unhandledRejection', record);
  }
  return unhandled;
}

describe('the containment gate', () => {
  it('defines the hook, which is what wraps all 32 handlers and the interval', async () => {
    const room = await bootRoom();
    try {
      // The gate itself. Colyseus reads this once, in its constructor, and
      // registers every wrapper only if it is defined — so its presence is
      // not a detail of this room, it is the feature.
      assert.equal(typeof room.onUncaughtException, 'function');

      // Every name the wire declares has a handler, and every handler is a
      // wrapper rather than the callback the room passed in. The wrappers are
      // `(...args) => { try { … } }`, so they declare no parameters, while
      // every handler in `MatchRoom` is written `(client, message)` or
      // `(client)`. A name that escaped the wrap would still have its own
      // arity, which is what this counts.
      const registered = internals(room).onMessageEvents.events;
      const names = Object.values(CLIENT_MSG);
      assert.equal(names.length, 32);
      for (const name of names) {
        const handler = registered[name]?.[0];
        assert.ok(handler !== undefined, `${name} has no handler`);
        assert.equal(handler.length, 0, `${name} is registered unwrapped`);
      }

      assert.notEqual(internals(room)._simulationInterval, undefined);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a handler that throws', () => {
  it('ends the message, not the room, and the room keeps stepping', async () => {
    const room = await bootRoom();
    try {
      startPlaying(room);
      const client = fakeClient('one');

      // Registered after boot for the same reason the issue asks for it: no
      // handler in `MatchRoom` throws today, and the point is what happens to
      // the *next* one that does.
      room.onMessage('boom', () => {
        throw new Error('a handler went wrong');
      });

      const logged = await capturingErrors(async () => {
        deliver(room, 'boom', client, { unitIds: [1] });
      });

      assert.equal(logged.length, 1, 'the throw should have been logged once');
      assert.notEqual(internals(room)._internalState, DISPOSING);
      assert.notEqual(internals(room)._simulationInterval, undefined);

      // Still stepping, observed rather than assumed: the room's own tick has
      // to advance after the contained throw.
      const before = room.state.tick;
      await until(() => room.state.tick > before, 'the room to step after a contained throw');
      assert.equal(room.state.phase, MatchPhase.Playing);
    } finally {
      await shutdown(room);
    }
  });

  it('logs the room, the tick, the phase, the method and the message name', async () => {
    const room = await bootRoom();
    try {
      startPlaying(room);
      room.onMessage('boom', () => {
        throw new Error('a handler went wrong');
      });

      const logged = await capturingErrors(async () => {
        deliver(room, 'boom', fakeClient('one'), {});
      });

      // One JSON object per line (#1576), so a log reader can filter on it.
      const line = JSON.parse(logged[0] ?? '{}') as Record<string, unknown>;
      assert.equal(line.source, 'server');
      assert.equal(line.room, room.roomId ?? null);
      assert.equal(line.kind, 'onMessage boom');
      assert.equal(line.build, 'dev');
      // The seed, so the owner can replay the match the throw came from.
      assert.equal(line.seed, room.seed);
      assert.equal(typeof line.seed, 'number');
      assert.match(String(line.summary), /tick \d+/);
      assert.match(String(line.summary), /phase Playing/);
      // The line says what became of the throw, not only that one happened.
      assert.match(String(line.summary), /message dropped/);
      // The cause, not just the wrapper Colyseus built around it. Without it
      // the line says a throw happened and nothing about where.
      assert.equal(line.message, 'a handler went wrong');
      assert.match(String(line.stack), /a handler went wrong/);
    } finally {
      await shutdown(room);
    }
  });

  it('is silent through a match that does not throw', async () => {
    const room = await bootRoom();
    try {
      startPlaying(room);
      const logged = await capturingErrors(async () => {
        const before = room.state.tick;
        await until(() => room.state.tick > before + 2, 'three clean steps');
      });
      assert.deepEqual(logged, []);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a clock timer that throws', () => {
  it('is dropped, and the room survives it', async () => {
    const room = await bootRoom();
    try {
      startPlaying(room);

      // The room's own two `clock.setTimeout` calls are the post-match ones
      // that close a room nobody called a rematch in, so they only exist after
      // a result. This asserts the same wrapping the gate installs over them,
      // on a timer a test can actually reach. The clock is ticked by the live
      // simulation interval, so a zero delay fires on the next step.
      const logged = await capturingErrors(async () => {
        let fired = false;
        room.clock.setTimeout(() => {
          fired = true;
          throw new Error('the timer went wrong');
        }, 0);
        await until(() => fired, 'the clock timer to fire');
        // One more step, so a throw that escaped the wrapper would have taken
        // the interval with it by the time the assertions below run.
        const before = room.state.tick;
        await until(() => room.state.tick > before, 'the room to step after the timer threw');
      });

      assert.equal(logged.length, 1, 'the timer throw should have been logged once');
      assert.match(logged[0] ?? '', /setTimeout/);
      assert.match(logged[0] ?? '', /dropped/);
      assert.notEqual(internals(room)._internalState, DISPOSING);
      assert.equal(room.state.phase, MatchPhase.Playing);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a simulation step that throws', () => {
  it('ends that room and leaves another room stepping', async () => {
    const [torn, bystander] = await Promise.all([bootRoom(), bootRoom()]);
    try {
      startPlaying(torn);
      startPlaying(bystander);

      // A step is the one place a throw cannot be dropped: it has already
      // half-mutated the world by the time it lands. Broken here rather than
      // at the room, because what the hook has to react to is `Match` failing
      // mid-step, not a room method missing.
      internals(torn).match.update = (): never => {
        throw new Error('the step tore');
      };

      const logged = await capturingErrors(async () => {
        await until(
          () => internals(torn)._internalState === DISPOSING,
          'the torn room to end itself'
        );
      });

      assert.equal(logged.length, 1, 'the torn step should have been logged once');
      assert.match(logged[0] ?? '', /setTimestep/);
      assert.match(logged[0] ?? '', /ending this room/);
      // Stopped, and stopped *now*: a torn world must not be stepped again
      // while the disconnect settles.
      assert.equal(internals(torn)._simulationInterval, undefined);

      // The whole point. The other match is untouched and still running.
      assert.notEqual(internals(bystander)._internalState, DISPOSING);
      assert.equal(bystander.state.phase, MatchPhase.Playing);
      const before = bystander.state.tick;
      await until(() => bystander.state.tick > before, 'the bystander room to keep stepping');
    } finally {
      await shutdown(torn);
      await shutdown(bystander);
    }
  });
});

describe('a client that drops before its join completes', () => {
  /**
   * #1218. Colyseus refuses to hold a seat for a client that never acknowledged
   * its join, and says so with a promise that is already rejected. A rejection
   * nobody handles reaches the process's `uncaughtException` hook, which ends
   * every room on the box, so the drop must leave none behind.
   */
  it('leaves no unhandled rejection for the process to die of', async () => {
    const room = await bootRoom();
    try {
      const unhandled = await recordingUnhandled(async () => {
        const [joining] = startPlaying(room);
        // How Colyseus marks a client whose JOIN_ROOM it has not had
        // acknowledged: the queue it holds that client's early messages in.
        Object.assign(joining!, { _enqueuedMessages: [] });
        room.onDrop(joining as unknown as Client);
      });
      assert.deepEqual(unhandled, []);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a leave that throws', () => {
  /**
   * #1244. After a drop's grace runs out, Colyseus calls `onLeave` from
   * `#_onAfterLeave`, outside `_onLeave`'s try/catch and in a promise nobody
   * awaits, and the #627 wrapper re-raises for `onLeave`. So a throw there was
   * an unhandled rejection, and the process's `uncaughtException` hook ends
   * every room on the box. Driven through Colyseus's own leave path, since the
   * fault is in how that path calls the room, not in the room alone.
   */
  it('mid-match, after a drop, ends that room and frees the seat', async () => {
    const room = await bootRoom();
    try {
      const [leaving] = startPlaying(room);
      // A mid-match leave does its work in `resign`, a world mutation, so the
      // throw is put where it would tear the world.
      internals(room).match.resign = (): never => {
        throw new Error('the resignation tore');
      };
      // The seat as Colyseus holds it: in the client list, with a token the
      // grace window is filed under.
      const client = Object.assign(leaving!, {
        reconnectionToken: 'token-one',
        state: ClientState.JOINED,
      }) as unknown as Client;
      room.clients.push(client);

      let logged: string[] = [];
      const unhandled = await recordingUnhandled(async () => {
        logged = await capturingErrors(async () => {
          // A drop, not a consented leave: Colyseus routes it to `onDrop`,
          // which holds the seat open for the grace window.
          await internals(room)._onLeave(client, CloseCode.ABNORMAL_CLOSURE);
          const grace = internals(room)._reconnections['token-one'];
          assert.ok(grace !== undefined, 'the premise: the drop opened a grace window');
          // The window running out, without waiting the 90 s for it.
          clearTimeout(internals(room)._reservedSeatTimeouts[client.sessionId]);
          grace[1].reject(false);
          await until(
            () => internals(room)._internalState === DISPOSING,
            'the room to end after the leave threw'
          );
        });
      });

      assert.deepEqual(unhandled, []);
      assert.equal(room.state.players.has(client.sessionId), false, 'the seat was not freed');
      assert.equal(internals(room)._simulationInterval, undefined);
      assert.equal(logged.length, 1, 'the throw should have been logged once');
      assert.match(logged[0] ?? '', /onLeave/);
      assert.match(logged[0] ?? '', /seat released, ending this room/);
      assert.match(logged[0] ?? '', /the resignation tore/);
    } finally {
      await shutdown(room);
    }
  });

  it('after a result, frees the seat and keeps the room', async () => {
    const room = await bootRoom();
    try {
      const [leaving] = startPlaying(room);
      // A result, as `endMatch` leaves the room. A leave now releases the seat
      // and asks whether everyone left is ready, and that is where it throws:
      // nothing in the world is half-changed, so the room has no reason to end.
      room.state.phase = MatchPhase.Ended;
      Object.assign(room, {
        startIfEveryoneIsReady: (): never => {
          throw new Error('the rematch check went wrong');
        },
      });

      const logged = await capturingErrors(async () => {
        assert.doesNotThrow(() => room.onLeave(leaving as unknown as Client));
      });

      assert.equal(room.state.players.has(leaving!.sessionId), false, 'the seat was not freed');
      assert.notEqual(internals(room)._internalState, DISPOSING);
      assert.equal(logged.length, 1, 'the throw should have been logged once');
      assert.match(logged[0] ?? '', /onLeave/);
      assert.match(logged[0] ?? '', /phase Ended/);
      assert.match(logged[0] ?? '', /seat released"/);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a lock the matchmaker refuses', () => {
  /**
   * #1244. `LocalDriver` cannot reject the listing write `lock()` makes, and a
   * networked driver can. The room's own flag is set before that write, so a
   * refusal costs nothing but the rejection, which must not reach the process.
   */
  it('leaves no unhandled rejection, and the match starts', async () => {
    const room = await bootRoom();
    try {
      Object.assign(room, {
        lock: (): Promise<void> => Promise.reject(new Error('the driver refused')),
      });
      const unhandled = await recordingUnhandled(async () => {
        startPlaying(room);
      });
      assert.deepEqual(unhandled, []);
      assert.equal(room.state.phase, MatchPhase.Playing);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a room giving its world back', () => {
  /**
   * #1278. bitecs holds every world in a module-global list and takes an id
   * back only from a removed entity, so a room that merely dropped its match
   * kept the world and spent its ids for good. A disposed match steps no
   * further, and one the room only dropped still would, which is what this
   * reads: a live one hands back a snapshot within two Echo periods of ticks.
   */
  it('disposes the old match before a rematch, and the last when the room ends', async () => {
    const steps = (match: { update: (deltaMs: number) => unknown }): boolean => {
      for (let tick = 0; tick < 2 * (SIM.TICK_HZ / SIM.ECHO_HZ); tick++) {
        if (match.update(1000 / SIM.TICK_HZ) !== null) return true;
      }
      return false;
    };
    const room = await bootRoom();
    let ended = false;
    try {
      const clients = startPlaying(room);
      const first = internals(room).match;
      // A result, as `endMatch` leaves the room: Ended, and nobody ready.
      room.state.phase = MatchPhase.Ended;
      for (const player of room.state.players.values()) player.ready = false;
      for (const client of clients) deliver(room, CLIENT_MSG.ready, client, { ready: true });
      const second = internals(room).match;
      assert.notEqual(second, first, 'the rematch should build a new world');
      assert.equal(steps(first), false, 'the rematch left the first world standing');

      assert.ok(steps(second), 'the premise: the rematch is live');
      await shutdown(room);
      ended = true;
      assert.equal(steps(second), false, 'the ended room left its world standing');
    } finally {
      if (!ended) await shutdown(room);
    }
  });
});

describe('a second attempt at a mission (#2637)', () => {
  /**
   * docs/bestiary.md §6: every attempt opens on the ground the first one did. The room took the
   * ground the last attempt had left for its own, and from the third or fourth *Again* on Intake's
   * band could not be met by a player who hunted every animal there.
   */
  it('opens on the ground the first one did, and sends the record what it left', async () => {
    const presented = new Array<number>(DRIFT_REGION_COUNT).fill(DRIFT.HEALTH_START);
    presented[5] = 40;
    const room = await bootRoom({ missionId: 'attending-intake', driftCarry: presented });
    try {
      const pilot = fakeClient('pilot');
      room.onJoin(pilot as unknown as Client);
      // No socket, so nothing else puts it among those a result is sent to.
      room.clients.push(pilot as unknown as Client);
      deliver(room, CLIENT_MSG.ready, pilot, { ready: true });
      const drift = () => (internals(room).match as unknown as Match).world.drift;
      const ground = () => drift().snapshot();
      for (let attempt = 0; attempt < 2; attempt++) {
        assert.deepEqual(ground(), presented);
        for (let kill = 0; kill < 9; kill++) drift().recordKill(1, 1);
        const worn = ground();
        assert.ok(worn[0]! < DRIFT.HEALTH_STRAINED, 'the premise: this attempt wore it');
        (room as unknown as { endMission(resolution: unknown): void }).endMission({
          outcome: MissionOutcome.Lost,
          epilogue: '',
          objectives: [],
          scenes: [],
          spent: [],
        });
        const over = pilot.sent.filter(({ type }) => type === SERVER_MSG.missionOver).at(-1)!;
        const { driftCarry } = over.payload as MissionResultPayload;
        assert.deepEqual(driftCarry, { mapId: 'banding-ground', health: worn });
        deliver(room, CLIENT_MSG.ready, pilot, { ready: true });
        assert.equal(room.state.phase, MatchPhase.Playing, 'the premise: tried again');
      }
      assert.deepEqual(ground(), presented);
    } finally {
      // A room waits for the clients on its list to leave, and this one has no socket to close.
      room.clients.length = 0;
      await shutdown(room);
    }
  });
});

describe('a rematch in a room with an AI (#2345)', () => {
  /** Seat the people named and one AI, start, and resign them all to a result. */
  const playedToAResult = async (room: MatchRoom, names: string[]): Promise<FakeClient[]> => {
    const people = names.map((name) => fakeClient(name));
    for (const person of people) room.onJoin(person as unknown as Client);
    deliver(room, CLIENT_MSG.addAi, people[0]!, {});
    assert.equal(room.state.players.size, names.length + 1, 'the premise: the AI took a seat');
    for (const person of people) deliver(room, CLIENT_MSG.ready, person, { ready: true });
    assert.equal(room.state.phase, MatchPhase.Playing, 'the premise: the first match is on');
    for (const person of people) deliver(room, CLIENT_MSG.resign, person, {});
    await until(() => room.state.phase === MatchPhase.Ended, 'the result');
    return people;
  };

  it('starts on the one vote there is to cast', async () => {
    const room = await bootRoom();
    try {
      const [person] = await playedToAResult(room, ['one']);
      const first = internals(room).match;
      assert.equal(room.state.players.get(person!.sessionId)!.ready, false, 'nobody has voted yet');

      deliver(room, CLIENT_MSG.ready, person!, { ready: true });

      assert.equal(room.state.phase, MatchPhase.Playing, 'the rematch is waiting on the AI');
      assert.notEqual(internals(room).match, first, 'the rematch should build a new world');
      await until(() => room.state.tick > 0, 'the rematch to step');
    } finally {
      await shutdown(room);
    }
  });

  it('still waits for every person in the room', async () => {
    const room = await bootRoom();
    try {
      const [one, two] = await playedToAResult(room, ['one', 'two']);
      deliver(room, CLIENT_MSG.ready, one!, { ready: true });
      assert.equal(room.state.phase, MatchPhase.Ended, 'one of two people started it');
      deliver(room, CLIENT_MSG.ready, two!, { ready: true });
      assert.equal(room.state.phase, MatchPhase.Playing);
    } finally {
      await shutdown(room);
    }
  });

  it('does not start for the AI alone when the last person leaves the result', async () => {
    const room = await bootRoom();
    try {
      const [person] = await playedToAResult(room, ['one']);
      room.onLeave(person as unknown as Client);
      assert.equal(room.state.players.size, 1, 'the premise: only the AI is left');
      assert.equal(room.state.phase, MatchPhase.Ended);
    } finally {
      await shutdown(room);
    }
  });
});

describe('a resignation the client asks for (#1588)', () => {
  /**
   * docs/ui-ux.md §9.5: Resign is the walk-out's resignation with the seat
   * kept, so the result reaches the player who gave up. A walk-out releases the
   * seat in the same act and its result has nobody to reach; this one must not.
   */
  it('ends the match at a result the resigning seat is still in the room to see', async () => {
    const room = await bootRoom();
    try {
      const [resigning, staying] = startPlaying(room);
      const loser = room.state.players.get(resigning!.sessionId)!.slot;
      const winner = room.state.players.get(staying!.sessionId)!.slot;

      deliver(room, CLIENT_MSG.resign, resigning!, {});
      await until(() => room.state.phase === MatchPhase.Ended, 'the result');

      assert.equal(room.state.winnerSlot, winner, 'the other commander won');
      assert.notEqual(room.state.winnerSlot, loser);
      assert.ok(room.state.players.has(resigning!.sessionId), 'the resigning seat was released');
    } finally {
      await shutdown(room);
    }
  });

  it('is refused before the match starts', async () => {
    const room = await bootRoom();
    try {
      const client = fakeClient('early');
      room.onJoin(client as unknown as Client);
      let resigned = 0;
      internals(room).match.resign = (): void => {
        resigned++;
      };
      deliver(room, CLIENT_MSG.resign, client, {});
      assert.equal(resigned, 0, 'a lobby has no match to give up');
      assert.equal(room.state.phase, MatchPhase.Lobby);
    } finally {
      await shutdown(room);
    }
  });

  it('is refused in a mission, which concludes on its own terms', async () => {
    const room = await bootRoom({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
    try {
      const pilot = fakeClient('pilot');
      room.onJoin(pilot as unknown as Client);
      deliver(room, CLIENT_MSG.ready, pilot, { ready: true });
      assert.equal(room.state.phase, MatchPhase.Playing, 'the premise: the mission is running');
      let resigned = 0;
      internals(room).match.resign = (): void => {
        resigned++;
      };
      deliver(room, CLIENT_MSG.resign, pilot, {});
      assert.equal(resigned, 0, 'a mission was resigned');
    } finally {
      await shutdown(room);
    }
  });
});

describe('a room building its world (#1960)', () => {
  // Creating a room takes no account and no socket, so a world built in
  // `onCreate` was tens of milliseconds a script could spend per request on
  // the thread that steps every match (docs/threat-model.md, TM-002).
  it('builds nothing on create, and the world on the first arrival', async () => {
    const room = await bootRoom();
    try {
      assert.equal(internals(room).built, null, 'onCreate built a world');
      assert.equal(room.seed, null);
      const client = fakeClient('first');
      room.onJoin(client as unknown as Client);
      assert.notEqual(internals(room).built, null, 'the first arrival built no world');
      assert.equal(typeof room.seed, 'number');
      // The positive control: the arrival still gets the ground it plays on.
      const sent = client.sent.map(({ type }) => type);
      assert.ok(sent.includes(SERVER_MSG.map) && sent.includes(SERVER_MSG.terrain));
    } finally {
      await shutdown(room);
    }
  });

  it('builds nothing when a room nobody joined is disposed', async () => {
    const room = await bootRoom();
    const lines: string[] = [];
    const log = console.log;
    console.log = (...args: unknown[]): void => {
      lines.push(args.map(String).join(' '));
    };
    try {
      await room.disconnect();
    } finally {
      console.log = log;
    }
    assert.equal(internals(room).built, null, 'disposing built a world');
    assert.deepEqual(lines, [], 'an unbuilt room has no budget line to print');
  });
});

describe('the handle key a room plays under (#1959)', () => {
  // A named seed derives its handle key (`handleKeyForSeed`), which is safe
  // only because a room never names one. A room that did — for a rematch, a
  // repro, a daily seed — would key its handles by 32 bits again
  // (docs/threat-model.md TM-001) with every other test still green.
  it('is drawn fresh in a skirmish room and a mission room, never from the seed', async () => {
    const rooms = [
      await bootRoom(),
      await bootRoom(),
      await bootRoom({ missionId: PROLOGUE_SORROWGATE_HEADER.id }),
    ];
    try {
      const keys = rooms.map((room) => {
        const { match } = internals(room);
        assert.notEqual(match.handleKey, handleKeyForSeed(match.seed));
        return match.handleKey;
      });
      assert.equal(new Set(keys).size, keys.length, 'every room its own key');
    } finally {
      for (const room of rooms) await shutdown(room);
    }
  });
});
