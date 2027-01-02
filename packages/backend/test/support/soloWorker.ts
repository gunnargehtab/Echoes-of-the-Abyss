/**
 * The worker a solo page runs its room in (#2515), built as that page's build
 * builds it and run with nothing of Node in reach.
 *
 * Bundled rather than imported, for two reasons. `#host` means one thing for
 * the life of a process, and here it is Colyseus. And a bundle run in a realm
 * that holds only what a browser's worker has fails at the first `process` or
 * `Buffer` that anything under the room comes to lean on.
 *
 * The realm's clock is the test's: `advance` is the only thing that moves it, so
 * a minute of match takes as long as its steps do and never goes differently.
 *
 * Used from the client's tests too, which put the real `GameClient` on top.
 */

import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import { build } from 'esbuild';
import type { SoloEvent, SoloRequest } from '@echoes/shared';

let bundled: Promise<string> | undefined;

/** The worker's script, under the condition and for the platform its page is built for. */
function script(): Promise<string> {
  bundled ??= build({
    entryPoints: [fileURLToPath(new URL('../../src/solo/worker.ts', import.meta.url))],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    conditions: ['solo'],
  }).then((result) => result.outputFiles[0]!.text);
  return bundled;
}

/** What of the realm's own a test can make throw, where the room is known to use it. */
type Torn = 'performance' | 'Date' | 'log';

interface Timer {
  run(): void;
  /** When it goes off, or `null` for an interval, which goes off on every `advance`. */
  atMs: number | null;
}

export class SoloWorkerRealm {
  /** Every event the worker has posted, oldest first. */
  readonly posted: SoloEvent[] = [];
  /** What the worker wrote to its console as an error. */
  readonly errors: string[] = [];
  onmessage: ((event: { data: SoloEvent }) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  terminated = false;
  /** The bytes the next handle key is drawn from, or null for whatever is drawn. */
  nextKey: string | null = null;

  /** What the next use of each throws, and how many uses it lets by first. */
  private readonly faults = new Map<Torn, { after: number; message: string }>();

  private readonly self: { onmessage?: (event: { data: SoloRequest }) => void };
  private readonly timers = new Map<number, Timer>();
  private nextTimer = 1;
  private nowMs = 0;
  private readonly wallMs: number;
  private readonly RealmError: ErrorConstructor;

  /**
   * Start one. `seeded` takes the seed's two draws from the test, as the clock
   * is, for a match that has to come back the same.
   */
  static async start(seeded?: { date: number; random: number }): Promise<SoloWorkerRealm> {
    return new SoloWorkerRealm(await script(), seeded);
  }

  private constructor(code: string, seeded?: { date: number; random: number }) {
    const add = (timer: Timer): number => {
      this.timers.set(this.nextTimer, timer);
      return this.nextTimer++;
    };
    const drop = (id: number | undefined): void => void this.timers.delete(id ?? 0);
    // What a worker's global holds, and only what the room turns out to use of
    // it. A name missing from this list is a `ReferenceError` in the test that
    // reached for it, which is the point of the list.
    const realm = createContext({
      self: {
        postMessage: (event: SoloEvent): void => {
          if (this.terminated) return;
          // As `postMessage` copies it, so nothing the room goes on changing
          // changes what was said, and what cannot be copied throws here too.
          const data = structuredClone(event);
          this.posted.push(data);
          this.onmessage?.({ data });
        },
      },
      console: {
        log: (): void => this.use('log'),
        error: (...words: unknown[]): void => void this.errors.push(words.map(String).join(' ')),
      },
      performance: { now: () => (this.use('performance'), this.nowMs) },
      wallClock: () => (this.use('Date'), this.wallMs),
      crypto: {
        getRandomValues: (bytes: Uint8Array): Uint8Array =>
          this.nextKey === null
            ? globalThis.crypto.getRandomValues(bytes)
            : (bytes.set(Buffer.from(this.nextKey, 'hex')), bytes),
      },
      TextEncoder,
      TextDecoder,
      setInterval: (run: () => void) => add({ run, atMs: null }),
      clearInterval: drop,
      setTimeout: (run: () => void, ms: number) => add({ run, atMs: this.nowMs + ms }),
      clearTimeout: drop,
    });
    this.wallMs = seeded?.date ?? Date.now();
    runInContext('Date.now = wallClock;', realm);
    if (seeded !== undefined) runInContext(`Math.random = () => ${seeded.random};`, realm);
    this.RealmError = runInContext('Error', realm) as ErrorConstructor;
    runInContext(code, realm);
    this.self = realm.self as typeof this.self;
  }

  /** One request, and whatever it set off has happened by the time this resolves. */
  async request(request: SoloRequest): Promise<void> {
    this.self.onmessage?.({ data: structuredClone(request) });
    await new Promise((resolve) => setImmediate(resolve));
  }

  /** As the page's `Worker` does it: sent, and not waited for. */
  postMessage(request: SoloRequest): void {
    this.self.onmessage?.({ data: structuredClone(request) });
  }

  terminate(): void {
    this.terminated = true;
    this.timers.clear();
  }

  /** Move the clock on, and let every timer that is due go off once. */
  advance(ms: number): void {
    this.nowMs += ms;
    for (const [id, timer] of [...this.timers]) {
      if (!this.timers.has(id)) continue;
      if (timer.atMs !== null) {
        if (timer.atMs > this.nowMs) continue;
        this.timers.delete(id);
      }
      timer.run();
    }
  }

  /**
   * Make the next step of the match throw. A step reads the clock as it starts,
   * and the host reads it once before it: so the second reading is the one.
   */
  tearNextStep(message: string): void {
    this.faults.set('performance', { after: 1, message });
  }

  /** Make the next order's handler throw: the first thing one does is ask the time. */
  tearNextOrder(message: string): void {
    this.faults.set('Date', { after: 0, message });
  }

  /** Make the room throw as it is let go: the last thing it does is log what it cost. */
  tearDispose(message: string): void {
    this.faults.set('log', { after: 0, message });
  }

  private use(what: Torn): void {
    const fault = this.faults.get(what);
    if (fault === undefined || fault.after-- > 0) return;
    this.faults.delete(what);
    // The realm's own, or what is thrown is no `Error` to the room that catches it.
    throw new this.RealmError(fault.message);
  }
}
