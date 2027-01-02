/**
 * The SDK's own room, over a line a test can cut (#2538).
 *
 * `StubRoom` drops and comes back when a test tells it to. That leaves out the
 * one thing which decides whether a lost signal finds its seat: how often the
 * SDK tries again, and when it stops. So the room here is the SDK's, its retry
 * loop with it, and only the socket is not. What is at the other end keeps a
 * seat the way `MatchRoom.onDrop` does through Colyseus: for the grace, counted
 * from when it notices the drop, and after that it refuses a try.
 *
 * It runs on the test's mock clock, `Date` and `setTimeout` both, which has to
 * be running before a line is made. One line at a time: the transport's
 * `connect` is the SDK's, and is taken over until `mock.restoreAll()`.
 */

import { mock } from 'node:test';
import { CloseCode, Protocol, Room } from '@colyseus/sdk';
import { WebSocketTransport } from '@colyseus/sdk/transport/WebSocketTransport';
import { schema, t } from '@colyseus/schema';
import { LIFECYCLE, type MatchPhase } from '@echoes/shared';

/** The state before its first patch: no roster, and a phase the room has not told yet. */
const BareState = schema({ phase: t.number() }, 'BareState');

/** What a line that is down does with a try: refuse it at once, or leave it unanswered. */
export type Down = 'refuses' | 'swallows';

/** How long Chromium waits on a try nothing answers before it fails, as measured on Linux. */
export const SWALLOWED_S = 134;

/**
 * The longest Chromium holds a try back before it goes out, once `HELD_BACK_AFTER`
 * have failed in a match a few minutes old: 1.1 to 4.9 s as measured. Every try
 * past that count is held for the whole of it here.
 */
export const HELD_BACK_S = 5;
const HELD_BACK_AFTER = 15;

export class CutLine {
  readonly room = new Room('match', BareState);
  /** When the SDK made each try to reconnect, in seconds since the line was last cut. */
  readonly tries: number[] = [];
  /** Whether the room has been sent a leave. */
  left = false;

  private down: Down | null = null;
  private cutAt = 0;
  /** When the server lets go of the seat, on the test's clock. */
  private heldUntil = Infinity;
  private tokens = 0;
  private transport!: WebSocketTransport;

  constructor() {
    const dial = (transport: WebSocketTransport): void => this.dial(transport);
    mock.method(WebSocketTransport.prototype, 'connect', function (this: WebSocketTransport) {
      dial(this);
    });
    this.room.roomId = 'room-1';
    this.room.sessionId = 'seat-1';
    this.room.connect('ws://test/process/room-1?sessionId=seat-1', {});
    this.seat();
  }

  /**
   * What the room last told the client: its phase, and whether this player has
   * readied. Another is seated first, who answered the other way, so that only
   * a client that asks for its own player's answer gets it right.
   */
  tell(phase: MatchPhase, ready = false): void {
    const players = new Map([
      ['seat-2', { ready: !ready }],
      [this.room.sessionId, { ready }],
    ]);
    Object.assign(this.room.state, { phase, players });
  }

  /** Let `seconds` go by, in steps of the SDK's shortest wait between two tries. */
  pass(seconds: number): void {
    for (let ms = 0; ms < seconds * 1000; ms += 200) mock.timers.tick(200);
  }

  /**
   * Take the line down. The client is told at once, as it is by a browser that
   * goes offline, and the server finds out for itself `noticedS` later.
   */
  cut(down: Down, noticedS: number): void {
    this.down = down;
    this.tries.length = 0;
    this.cutAt = Date.now();
    this.heldUntil = this.cutAt + (noticedS + LIFECYCLE.RECONNECT_GRACE_S) * 1000;
    this.close(CloseCode.ABNORMAL_CLOSURE);
  }

  /** The signal is back. Nothing tells the SDK so: its next try finds out. */
  restore(): void {
    this.down = null;
  }

  /** What `new WebSocket` does here. How it went is known later, never in the same call. */
  private dial(transport: WebSocketTransport): void {
    this.transport = transport;
    transport.ws = {
      readyState: WebSocket.CONNECTING,
      send: (data: Uint8Array) => {
        if (data[0] === Protocol.LEAVE_ROOM) this.left = true;
      },
    } as unknown as WebSocket;
    // The join itself, which the constructor answers.
    if (this.tokens === 0) return;
    this.tries.push((Date.now() - this.cutAt) / 1000);
    const heldS = this.tries.length > HELD_BACK_AFTER ? HELD_BACK_S : 0;
    setTimeout(() => this.goOut(), heldS * 1000);
  }

  /** A try leaves the browser, and meets the line and the room as they are by then. */
  private goOut(): void {
    const fail = (): void => this.close(CloseCode.ABNORMAL_CLOSURE);
    if (this.down === 'refuses') fail();
    else if (this.down === 'swallows') setTimeout(fail, SWALLOWED_S * 1000);
    else if (Date.now() >= this.heldUntil) this.close(CloseCode.FAILED_TO_RECONNECT);
    else this.seat();
  }

  /** The room's `JOIN_ROOM`: a new token each time, the serializer, and no state described. */
  private seat(): void {
    this.heldUntil = Infinity;
    this.tokens += 1;
    Object.assign(this.transport.ws, { readyState: WebSocket.OPEN });
    const text = (words: string): number[] => [words.length, ...new TextEncoder().encode(words)];
    const frame = [Protocol.JOIN_ROOM, ...text(`token-${this.tokens}`), ...text('schema'), 0];
    this.transport.events.onmessage?.({ data: new Uint8Array(frame).buffer });
  }

  private close(code: number): void {
    Object.assign(this.transport.ws, { readyState: WebSocket.CLOSED });
    this.transport.events.onclose?.({ code, reason: '' });
  }
}
