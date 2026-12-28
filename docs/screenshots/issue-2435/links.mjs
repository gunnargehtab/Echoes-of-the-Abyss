/**
 * How many shader programs the page links as Sorrowgate's arch falls (#2435, #2440), on the running clock: until the
 * change, in the frame that first draws it, and in the 12 s after. A link in that frame holds the page. Those after it
 * are asked for ahead of a draw, as the mission's next new contact comes (`precompile`, #1495).
 *
 *   POSE=W   from over the whole map, where two hulls' beams lie on a prop; else from the opening
 *
 * Run it under #2448's stand-in for KHR_parallel_shader_compile, which counts them (its drive.mjs's `INIT_SCRIPT`, with
 * docs/screenshots/issue-2259/links-init.js). A software renderer lacks the extension, and without it the view asks for
 * no program ahead of its first draw (`PerspectiveView.precompile`).
 */
export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  const pose = process.env.POSE === 'W' ? 'W' : 'H';
  if (pose === 'W') {
    await page.evaluate(() => window.__perspectiveCamera(2550, 2600, 5200, { pitchDeg: 40, yawDeg: 0, focusDepthM: 1250 }));
  }
  const read = await page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    let until = window.__links;
    // The arch's lamps go with the change. The view's own callback runs before this one, so it has drawn by then.
    while (window.__perspectiveProbe().landmarkLampsPx.length > 0) {
      until = window.__links;
      await frame();
    }
    const drawn = window.__links;
    await new Promise((done) => setTimeout(done, 12_000));
    return { until, inItsFrame: drawn - until, after: window.__links - drawn };
  });
  console.log(JSON.stringify({ pose, ...read }));
};
