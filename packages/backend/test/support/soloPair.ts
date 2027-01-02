/**
 * One match on both of `MatchRoom`'s hosts at once (#2515): Colyseus, as the
 * server runs it, and the stand-in a solo page's worker runs it on.
 *
 * Both are given one seed, one handle key, one clock and one set of orders, and
 * everything the player is sent by the one is compared with what they are sent by
 * the other, as it is sent.
 *
 * **One pair to a test file.** An entity's id is drawn from a count that runs on
 * for the life of a process and starts again in a worker, so a second pair in one
 * file would be the same match under other ids.
 */

import assert from 'node:assert/strict';
import { Reflection, type Decoder, type Schema } from '@colyseus/schema';
import type { Client } from '@colyseus/core';
import {
  SERVER_MSG,
  applyEchoWire,
  type ClientMessageName,
  type EchoSnapshot,
  type EchoWire,
  type MatchPhase,
} from '@echoes/shared';
import type { MatchRoom, MatchRoomOptions } from '../../src/rooms/MatchRoom.ts';
import { bootRoom, deliver, fakeClient, internals, shutdown, type FakeClient } from './room.ts';
import { SoloWorkerRealm } from './soloWorker.ts';

/** Both rooms draw their seeds from these, so both play the same match. */
const SEEDED = { date: 1_767_225_600_000, random: 0.5150125 };
/**
 * How far each advance moves the clock. Two steps of it on average, and a whole
 * number of milliseconds, so that neither clock rounds and both step on the same
 * advance.
 */
const ADVANCE_MS = 32;

/** One match, on Colyseus and on a solo page's worker at once. */
export class Pair {
  private decoder: Decoder<Schema> | null = null;
  private heard = 0;
  /** The last snapshot both players were sent, whole. */
  snapshot: EchoSnapshot | null = null;
  private echoSeq = 0;
  /** How many of each message both have been sent, and agreed on. */
  readonly agreed = new Map<string, number>();

  private constructor(
    private readonly room: MatchRoom,
    private readonly player: FakeClient,
    private readonly worker: SoloWorkerRealm
  ) {}

  static async join(options: MatchRoomOptions): Promise<Pair> {
    const room = await bootRoom(options);
    // Stepped by hand below, on the worker's clock.
    room.setTimestep();
    const player = fakeClient('you');
    // No socket is under the player, so a broadcast to everyone is a send to them.
    room.broadcast = ((type: string, payload: unknown) =>
      player.send(type, payload)) as typeof room.broadcast;
    room.clients.push(player as unknown as Client);
    room.onJoin(player as unknown as Client);

    const worker = await SoloWorkerRealm.start(SEEDED);
    const pair = new Pair(room, player, worker);
    worker.nextKey = internals(room).match.handleKey;
    await worker.request({ kind: 'join', options: { ...options } });
    pair.compare();
    return pair;
  }

  async order(type: ClientMessageName, payload: unknown): Promise<void> {
    deliver(this.room, type, this.player, payload);
    // A rematch is a new world, which draws a new key.
    this.worker.nextKey = internals(this.room).match.handleKey;
    await this.worker.request({ kind: 'order', type, payload });
    this.compare();
  }

  play(seconds: number): void {
    for (let ms = 0; ms < seconds * 1000; ms += ADVANCE_MS) {
      (this.room as unknown as { update(deltaMs: number): void }).update(ADVANCE_MS);
      this.worker.advance(ADVANCE_MS);
      this.compare();
    }
  }

  /** Everything either player has been sent since the last time, side by side. */
  private compare(): void {
    const server = this.player.sent.splice(0);
    const events = this.worker.posted.slice(this.heard);
    this.heard = this.worker.posted.length;
    if (server.length === 0 && events.length === 0) return;
    const solo = events.flatMap((event) => (event.kind === 'message' ? [event] : []));
    assert.deepEqual(
      solo.map((message) => message.type),
      server.map((message) => message.type)
    );
    for (const [i, message] of server.entries()) {
      assert.deepEqual(solo[i]!.payload, structuredClone(message.payload), message.type);
      this.agreed.set(message.type, (this.agreed.get(message.type) ?? 0) + 1);
      if (message.type !== SERVER_MSG.echo) continue;
      const wire = message.payload as EchoWire;
      const last = this.snapshot === null ? null : { seq: this.echoSeq, snapshot: this.snapshot };
      this.snapshot = applyEchoWire(last, wire);
      this.echoSeq = wire.seq;
    }
    for (const event of events) {
      if (event.kind === 'joined') {
        this.decoder = Reflection.decode(event.handshake);
        this.decoder.decode(event.state);
      } else if (event.kind === 'state') this.decoder!.decode(event.patch);
      // While the match runs, the page is sent nothing a client on a socket is not.
      else assert.equal(event.kind, 'message');
    }
    assert.deepEqual(this.decoder!.state.toJSON(), this.room.state.toJSON(), 'the lobby');
  }

  get phase(): MatchPhase {
    return this.room.state.phase;
  }

  async end(): Promise<void> {
    this.worker.terminate();
    // Nobody is on a socket, so there is none for Colyseus to close.
    this.room.clients.length = 0;
    await shutdown(this.room);
  }
}

/** Run `body` with this realm's two draws of a seed fixed, as the worker's are. */
export async function seeded(body: () => Promise<void>): Promise<void> {
  const { now } = Date;
  const { random } = Math;
  Date.now = () => SEEDED.date;
  Math.random = () => SEEDED.random;
  try {
    await body();
  } finally {
    Date.now = now;
    Math.random = random;
  }
}
