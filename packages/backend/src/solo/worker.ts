/**
 * The worker a solo page runs its room in (#2515, docs/tech-stack.md "Solo play
 * with no server"). Built into the client by `npm run build:solo` and into
 * nothing else.
 *
 * A worker, so that the 60 Hz step is off the thread that draws, and so that
 * the page is only ever told what the room resolved for it: what the room knows
 * stays on this side of `postMessage`.
 */

import type { SoloRequest } from '@echoes/shared';
import { SoloHost } from './soloHost.ts';

const host = new SoloHost((event) => self.postMessage(event));

self.onmessage = (event: MessageEvent<SoloRequest>): void => {
  void host.receive(event.data);
};
