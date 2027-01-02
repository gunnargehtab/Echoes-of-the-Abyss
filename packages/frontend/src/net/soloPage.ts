/**
 * Whether this page plays with no server behind it (#2515, docs/tech-stack.md
 * "Solo play with no server"): the one `npm run build:solo` makes, which
 * `vite.config.ts` tells by this variable.
 *
 * Such a page runs its own room (`soloClient.ts`). So there is no server to
 * reach, no seat that outlives the page and no room anybody else can be in, and
 * whatever would tell the player otherwise asks here first.
 *
 * A call and not a constant, so a build folds it and a test can set it.
 */
export function soloPage(): boolean {
  return import.meta.env.VITE_SOLO_PAGE === 'true';
}
