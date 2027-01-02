/**
 * What `MatchRoom` stands on in the browser of somebody playing alone (#2515,
 * docs/tech-stack.md "Solo play with no server"): `rooms/host.ts` with no
 * Colyseus under it and no Node.
 *
 * It is the part of Colyseus's `Room` that the room uses, and it keeps the one
 * habit of Colyseus's the room leans on (#627): a throw out of a handler, the
 * step, a timer or `onDispose` goes to `onUncaughtException` and no further.
 *
 * What only a network needs does nothing here. One player holds the one seat for
 * as long as the page is open, and nobody looks for the room.
 */

/** The one player, as the room knows them. */
export interface Client {
  readonly sessionId: string;
  /** Set on a server, from the address a socket came from. There is none here. */
  readonly auth?: unknown;
  send(type: string, payload: unknown): void;
}

/** What a socket's upgrade tells `onAuth`, which nothing here calls. */
export interface AuthContext {
  readonly ip?: string;
}

/** A throw the room is told of, with what was thrown under it as `cause`. */
export class RoomFault extends Error {
  constructor(
    readonly cause: Error,
    message: string = cause.message
  ) {
    super(message);
  }
}

export class OnMessageException extends RoomFault {
  /** Which message's handler threw. */
  constructor(
    cause: Error,
    readonly type: string
  ) {
    super(cause);
  }
}

/** As Colyseus types it, by the room whose `onLeave` threw. */
export class OnLeaveException<R extends { onLeave?(client: Client): void }> extends RoomFault {
  constructor(
    cause: Error,
    message: string,
    readonly client: Parameters<NonNullable<R['onLeave']>>[0],
    readonly consented: number | undefined
  ) {
    super(cause, message);
  }
}

export type RoomException<R extends { onLeave?(client: Client): void }> =
  OnMessageException | OnLeaveException<R> | RoomFault;

const nothing = async (): Promise<void> => {};

/** The calls a throw can come out of here. `MatchRoom` names the rest of Colyseus's too. */
type Guarded = 'onMessage' | 'setTimestep' | 'setTimeout' | 'onDispose';

export class Room<T extends { state: object; metadata: object }> {
  readonly roomId: string = 'solo';
  readonly clients: Client[] = [];
  state!: T['state'];
  maxClients = Infinity;

  /**
   * Called after every handler, step and timer has run, when the state may have
   * changed: what Colyseus's patch timer did. `SoloHost` listens.
   */
  onTurn: () => void = () => {};
  /** The room has ended itself, over the throw whose text this is. `SoloHost` tells the page. */
  onClosed: (reason: string) => void = () => {};

  private readonly handlers = new Map<string, (client: Client, payload: unknown) => void>();
  private stepping: ReturnType<typeof setInterval> | undefined;
  private closed = false;
  private lastFault = '';

  onCreate?(options?: unknown): void | Promise<void>;
  onAuth?(client: Client, options: unknown, context: AuthContext): unknown;
  onJoin?(client: Client, options?: unknown): void;
  onDrop?(client: Client): void;
  onReconnect?(client: Client): void;
  onLeave?(client: Client): void;
  onDispose?(): void;
  onUncaughtException?(error: RoomException<this>, methodName: Guarded): void;

  readonly clock = {
    setTimeout: (run: () => void, ms: number): { clear(): void } => {
      const timer = setTimeout(
        () => this.turn('setTimeout', run, (cause) => new RoomFault(cause)),
        ms
      );
      return { clear: () => clearTimeout(timer) };
    },
  };

  onMessage(type: string, handler: (client: Client, payload: unknown) => void): void {
    this.handlers.set(type, handler);
  }

  /** One message from the player, through the handler registered for it. A closed room hears none. */
  deliver(client: Client, type: string, payload: unknown): void {
    const handler = this.handlers.get(type);
    if (handler === undefined || this.closed) return;
    this.turn(
      'onMessage',
      () => handler(client, payload),
      (cause) => new OnMessageException(cause, type)
    );
  }

  /** Step at this pace, told how long it has really been; with no step, stop. */
  setTimestep(step?: (deltaMs: number) => void, everyMs = 1000 / 60): void {
    clearInterval(this.stepping);
    this.stepping = undefined;
    if (step === undefined) return;
    let last = performance.now();
    this.stepping = setInterval(() => {
      const now = performance.now();
      const deltaMs = now - last;
      last = now;
      this.turn(
        'setTimestep',
        () => step(deltaMs),
        (cause) => new RoomFault(cause)
      );
    }, everyMs);
  }

  broadcast(type: string, payload: unknown): void {
    for (const client of this.clients) client.send(type, payload);
  }

  /** End the room. The page it runs in is told, and ends the worker. */
  async disconnect(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    this.setTimestep();
    // What ended the room, kept from a throw out of letting it go.
    const reason = this.lastFault;
    this.turn(
      'onDispose',
      () => this.onDispose?.(),
      (cause) => new RoomFault(cause)
    );
    this.onClosed(reason);
  }

  // Nobody can find this room, so there is no listing to keep and no door to lock.
  readonly setMetadata: (metadata: T['metadata']) => Promise<void> = nothing;
  readonly setPrivate: (hidden: boolean) => Promise<void> = nothing;
  readonly lock: () => Promise<void> = nothing;

  /** Nothing here drops: the seat is as near as the page. */
  readonly allowReconnection: (client: Client, seconds: number) => Promise<never> = async () => {
    throw new Error('a solo room holds no seat for a page that has gone');
  };

  private turn(method: Guarded, run: () => void, fault: (cause: Error) => RoomFault): void {
    try {
      run();
    } catch (thrown) {
      const cause = thrown instanceof Error ? thrown : new Error(String(thrown));
      this.lastFault = cause.message;
      this.onUncaughtException?.(fault(cause), method);
    }
    if (!this.closed) this.onTurn();
  }
}

/** A room that ends here takes the result off the only screen there is, so it never does. */
export const ROOM_HOLDS_A_PLACE: boolean = false;

/** The development studies are for a server run from source. */
export function nodeEnv(): string | undefined {
  return 'production';
}

export function describeThrown(thrown: unknown): { message: string; stack: string } {
  if (thrown instanceof Error) return { message: thrown.message, stack: thrown.stack ?? '' };
  return { message: String(thrown), stack: '' };
}

/** The fields of a failure line this host reads; `log.ts` says what the rest are. */
interface FailureLine {
  message: string;
  stack: string;
  summary?: unknown;
  [field: string]: unknown;
}

/** There is no log to write to but the browser's console, and nobody else to read it. */
export function logFailure(line: FailureLine): void {
  console.error(`[solo room] ${String(line.summary ?? line.message)}\n${line.stack}`);
}
