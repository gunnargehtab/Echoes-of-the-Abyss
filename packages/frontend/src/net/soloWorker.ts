/**
 * Start the worker a solo page's room runs in: what `#solo-worker` answers with
 * in `npm run build:solo` (#2515).
 *
 * A module of its own because Vite builds the worker for whoever names its file
 * this way, called or not. So only the build that wants it may name it, and the
 * one place the client reaches into the server's package is here.
 */
export function openSoloWorker(): Worker {
  return new Worker(new URL('../../../backend/src/solo/worker.ts', import.meta.url), {
    type: 'module',
  });
}
