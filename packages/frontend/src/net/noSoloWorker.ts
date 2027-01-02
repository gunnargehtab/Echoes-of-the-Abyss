/** What `#solo-worker` answers with in a build that has a server (#2515): no worker is in it. */
export function openSoloWorker(): never {
  throw new Error('this build runs no room of its own: npm run build:solo makes the one that does');
}
