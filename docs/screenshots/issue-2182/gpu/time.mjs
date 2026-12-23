// Gate 6's stations with a pair in hand, so every card of the console stands: the glass, or
// what stood there before it, at its fullest. run.sh's copy stands beside capture.mjs.
import { hold, pair } from './hold.mjs';
import capture from './capture.mjs';

export default async (ctx) => {
  await hold(ctx.page);
  await pair(ctx.page);
  await capture(ctx);
};
