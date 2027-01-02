/**
 * The room a solo page runs for itself, behind the shape `GameClient` asks of
 * any room (#2515, docs/tech-stack.md "Solo play with no server").
 *
 * The room is the server's own, in a worker. This is the page's end of it: a
 * join that starts the worker, orders on the way in, and on the way out what the
 * room resolved for this seat, and the error's text if it stops over one. The
 * world stays on the worker's side.
 */

import { Reflection, type Decoder } from '@colyseus/schema';
import type { SoloEvent, SoloRequest } from '@echoes/shared';
import { openSoloWorker } from '#solo-worker';
import { ROOM_REFUSED } from './failure.ts';
import type { MatchLobbyState, MatchRoom, RoomDoor } from './GameClient.ts';

/** As much of a `Worker` as this needs. */
export interface SoloWorker {
  postMessage(request: SoloRequest): void;
  terminate(): void;
  onmessage: ((event: { data: SoloEvent }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

/** A refusal that was not the room's own: any code `joinFailure` reads as an answer. */
const NOT_SEATED = 500;

/**
 * Opens a room in a worker of its own. One door of the four leads anywhere:
 * nobody else's room can be joined from here, and no seat outlives its page.
 */
export class SoloClient implements RoomDoor {
  constructor(private readonly open: () => SoloWorker = openSoloWorker as () => SoloWorker) {}

  create(_name: string, options: object): Promise<MatchRoom> {
    return new Promise((resolve, reject) => {
      const worker = this.open();
      // The seat is given in one event and the room speaks in the next, each a
      // task of its own, so whoever awaits this has the room wired up before
      // the first word of it, as the SDK has after its own join.
      worker.onmessage = ({ data }) => {
        if (data.kind === 'joined') resolve(new SoloRoom(worker, data));
        if (data.kind !== 'refused') return;
        worker.terminate();
        const code = data.byRoom ? ROOM_REFUSED : NOT_SEATED;
        reject(Object.assign(new Error(data.reason), { code }));
      };
      // No code, which is how a join nothing answered reads (`failure.ts`): the
      // worker's file did not arrive, or did not start.
      worker.onerror = ({ message }) => {
        worker.terminate();
        reject(new Error(message ?? 'the match did not load'));
      };
      worker.postMessage({ kind: 'join', options: { ...options } });
    });
  }

  joinOrCreate(name: string, options: object): Promise<MatchRoom> {
    return this.create(name, options);
  }

  async joinById(): Promise<never> {
    throw Object.assign(new Error('a solo page joins no room but its own'), { code: NOT_SEATED });
  }

  async reconnect(): Promise<never> {
    throw Object.assign(new Error('a solo page holds no seat'), { code: NOT_SEATED });
  }
}

/** One match in one worker, as `GameClient` sees a room. */
class SoloRoom implements MatchRoom {
  readonly roomId: string;
  readonly sessionId: string;
  /** None: a reload takes the worker with the page, so there is no seat to come back to. */
  readonly reconnectionToken = '';
  readonly serializer: { readonly decoder: Decoder<MatchLobbyState> };
  /** Nothing drops and nothing retries, so what the client sets here is never read. */
  readonly reconnection = { maxRetries: 0, minUptime: 0, retryCount: 0 };
  readonly connection = { isOpen: true, close: (): void => {} };

  private readonly handlers = new Map<string, (payload: unknown) => void>();
  private readonly leaveHandlers: Array<(code: number, reason?: string) => void> = [];

  constructor(
    private readonly worker: SoloWorker,
    seat: Extract<SoloEvent, { kind: 'joined' }>
  ) {
    this.roomId = seat.roomId;
    this.sessionId = seat.sessionId;
    const decoder = Reflection.decode<MatchLobbyState>(seat.handshake);
    decoder.decode(seat.state);
    this.serializer = { decoder };
    worker.onmessage = ({ data }) => this.hear(data);
    worker.onerror = ({ message }) => this.end(message ?? '');
  }

  get state(): MatchLobbyState {
    return this.serializer.decoder.state;
  }

  onMessage<Payload>(type: string, handler: (payload: Payload) => void): void {
    this.handlers.set(type, handler as (payload: unknown) => void);
  }

  send(type: string, payload: unknown): void {
    if (!this.connection.isOpen) return;
    this.worker.postMessage({ kind: 'order', type, payload } as SoloRequest);
  }

  /** Leaving ends the match, since nobody else is in it. */
  async leave(): Promise<void> {
    this.connection.isOpen = false;
    this.worker.terminate();
  }

  onLeave(handler: (code: number, reason?: string) => void): void {
    this.leaveHandlers.push(handler);
  }

  // The state came whole with the seat, and nothing here errs, drops or returns:
  // what ends a solo match ends it once, through `onLeave`.
  readonly onStateChange = { once: (): void => {}, remove: (): void => {} };
  readonly onError = (): void => {};
  readonly onDrop = (): void => {};
  readonly onReconnect = (): void => {};

  private hear(event: SoloEvent): void {
    if (event.kind === 'message') this.handlers.get(event.type)?.(event.payload);
    else if (event.kind === 'state') this.serializer.decoder.decode(event.patch);
    else if (event.kind === 'closed') this.end(event.reason);
  }

  private end(reason: string): void {
    if (!this.connection.isOpen) return;
    void this.leave();
    for (const handler of this.leaveHandlers) handler(0, reason);
  }
}
