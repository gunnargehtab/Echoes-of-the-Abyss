/**
 * The worker a solo page runs its room in (#2515, docs/tech-stack.md "Solo play
 * with no server"). Built into the client by `npm run build:solo` and into
 * nothing else.
 *
 * A worker, so that the 60 Hz step is off the thread that draws, and so that the
 * world stays on this side of `postMessage`. `solo.ts` in `@echoes/shared` is the
 * whole of what crosses.
 */

import type { SoloRequest } from '@echoes/shared';
import { SoloHost } from './soloHost.ts';

const host = new SoloHost((event) => self.postMessage(event));

self.onmessage = (event: MessageEvent<SoloRequest>): void => {
  void host.receive(event.data);
};
