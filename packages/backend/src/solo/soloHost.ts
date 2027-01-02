/**
 * The one seat of a solo page's room, and what Colyseus did around it (#2515).
 *
 * On the server a matchmaker makes the room, a socket is given a seat in it, and
 * its lobby's state is sent as patches. Here a page asks once and is given all
 * three. There is one request to join in the life of a worker, and one person.
 */

import { Encoder, Reflection } from '@colyseus/schema';
import type { SoloEvent, SoloRequest } from '@echoes/shared';
import { MatchRoom } from '../rooms/MatchRoom.ts';
import type { MatchState } from '../schema/MatchState.ts';
import { RoomFault, type Client } from './host.ts';

const SESSION_ID = 'you';

export class SoloHost {
  private room: MatchRoom | null = null;
  private encoder: Encoder<MatchState> | null = null;
  /** What the room said while it was being joined, which the page hears after it has. */
  private early: SoloEvent[] | null = [];

  private readonly player: Client = {
    sessionId: SESSION_ID,
    send: (type, payload) => this.say({ kind: 'message', type, payload } as SoloEvent),
  };

  constructor(private readonly post: (event: SoloEvent) => void) {}

  async receive(request: SoloRequest): Promise<void> {
    if (request.kind === 'join') return this.join(request.options);
    this.room?.deliver(this.player, request.type, request.payload);
  }

  private async join(options: Record<string, unknown>): Promise<void> {
    if (this.room !== null) return;
    const room = new MatchRoom();
    this.room = room;
    try {
      await room.onCreate(options);
    } catch (thrown) {
      return this.refuse(room, 'onCreate', thrown);
    }
    try {
      // Seated before it joins, as Colyseus does it: a mission starts inside
      // `onJoin`, and tells everyone seated that it has.
      room.clients.push(this.player);
      room.onJoin(this.player, options);
    } catch (thrown) {
      return this.refuse(room, 'onJoin', thrown);
    }

    const encoder = new Encoder(room.state);
    this.encoder = encoder;
    this.post({
      kind: 'joined',
      roomId: room.roomId,
      sessionId: SESSION_ID,
      // Each is a view on a buffer the encoder goes on using, and a message
      // carries the whole buffer under a view, so only the bytes written go.
      handshake: Reflection.encode(encoder).slice(),
      state: encoder.encodeAll().slice(),
    });
    encoder.discardChanges();
    for (const event of this.early ?? []) this.post(event);
    this.early = null;
    room.onTurn = () => this.sendState();
    room.onClosed = (reason) => this.post({ kind: 'closed', reason });
  }

  /**
   * As Colyseus does with a throw out of either call: the room is told, which
   * logs it, and so is whoever asked.
   */
  private refuse(room: MatchRoom, method: 'onCreate' | 'onJoin', thrown: unknown): void {
    const cause = thrown instanceof Error ? thrown : new Error(String(thrown));
    room.onUncaughtException(new RoomFault(cause), method);
    this.post({ kind: 'refused', byRoom: method === 'onJoin', reason: cause.message });
  }

  private say(event: SoloEvent): void {
    if (this.early === null) this.post(event);
    else this.early.push(event);
  }

  private sendState(): void {
    if (this.encoder === null || !this.encoder.hasChanges) return;
    this.post({ kind: 'state', patch: this.encoder.encode().slice() });
    this.encoder.discardChanges();
  }
}
