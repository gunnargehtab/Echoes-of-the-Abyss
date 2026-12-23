// Gate 6's four stations, with the HUD's glass off unless GLASS=on. The panes' filters are
// drawn by the browser on the same GPU, and on 23 December 2026 they held a frame to 29 ms and
// read into the conn view's own query (issue-2182's GPU run), so a finish's hundredths of a
// millisecond cannot be read under them. run.sh's copy stands beside capture.mjs.
import capture from './capture.mjs';

export default async (ctx) => {
  if (process.env.GLASS !== 'on') {
    await ctx.page.addStyleTag({ content: '.glass-pane{display:none!important}' });
  }
  await capture(ctx);
};
