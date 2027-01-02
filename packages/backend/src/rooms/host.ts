/**
 * What `MatchRoom` stands on: Colyseus, and the process it runs in.
 *
 * The room runs in one other place, the browser of somebody playing alone on a
 * page with no server (#2515, docs/tech-stack.md "Solo play with no server").
 * There is no Colyseus there and no Node. So the room takes everything of its
 * host's from `#host`, and this package's `imports` answers with this file or,
 * under the condition `solo`, with `solo/host.ts`. The room is written once.
 *
 * Only what the room needs belongs here. Each thing added is one the other host
 * owes too, and `tsconfig.solo.json` fails until it has it.
 */

// Imported from @colyseus/core: the `colyseus` meta-package is not a dependency,
// and was avoided before it was dropped. Under 0.15 it re-exported via
// __exportStar, which Node's static CJS export detection cannot see, so
// `import { Room } from 'colyseus'` failed at runtime under an unbundled ESM
// loader (the dev server) while working fine once bundled.
export { OnLeaveException, OnMessageException, Room } from '@colyseus/core';
export type { AuthContext, Client, RoomException } from '@colyseus/core';
export { describeThrown, logFailure } from '../log.ts';

/** A room here holds a place on the server, so one nobody rematches in gives it back. */
export const ROOM_HOLDS_A_PLACE: boolean = true;

/** `NODE_ENV`, which in production refuses the development studies. */
export function nodeEnv(): string | undefined {
  return process.env.NODE_ENV;
}
