/**
 * What passes between a solo page and the room it runs in a worker of its own
 * (#2515, docs/tech-stack.md "Solo play with no server").
 *
 * An envelope, and not a second contract. An order and a message keep the names
 * and payloads `wire.ts` gives them, and the room still reads an order against
 * its shape. What is declared here is the rest of what a socket did for the
 * room: the join, the lobby's state, and the room's end.
 *
 * The rule the socket kept is kept here. Every event is a message the room
 * resolved for its one seat, or a fact its lobby tells everyone. Only the last
 * can be more: the text of the error a room stopped over, with no match left.
 */

import type { ClientMessageName, ServerMessageName, ServerMessages } from './wire.js';

/**
 * The page to its room. Leaving is not among them: a page that leaves ends the
 * worker, and the match with it, because nobody else is in it.
 */
export type SoloRequest =
  | {
      kind: 'join';
      /** What a client puts in a join on a socket, and as little trusted. */
      options: Record<string, unknown>;
    }
  | { kind: 'order'; type: ClientMessageName; payload: unknown };

/** One message of `SERVER_MSG`, its name and payload still a pair. */
type SoloMessage = {
  [K in ServerMessageName]: { kind: 'message'; type: K; payload: ServerMessages[K] };
}[ServerMessageName];

/** The room to its page. */
export type SoloEvent =
  | {
      kind: 'joined';
      roomId: string;
      sessionId: string;
      /** The state's shape, then the state: what Colyseus sends a client as it joins. */
      handshake: Uint8Array;
      state: Uint8Array;
    }
  | {
      kind: 'refused';
      /**
       * True where the room's own join check refused, whose reasons are written
       * for the player. Any other is for whoever reads the worker's console,
       * where the room has logged it.
       */
      byRoom: boolean;
      reason: string;
    }
  | SoloMessage
  /** What changed in the lobby's state since the last one. */
  | { kind: 'state'; patch: Uint8Array }
  /**
   * The room has ended itself. `reason` is the text of the error it could not go
   * on from, which a server keeps in its log and a solo page only in its console.
   */
  | { kind: 'closed'; reason: string };
