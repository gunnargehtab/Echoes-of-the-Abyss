/**
 * What a frame hands the graphics card once Sorrowgate's arch is down (#2435): its draws, the vertices in them, and its
 * uploads with their bytes and pixels, each a mean of 12 frames. From the opening and from the west pier, first with the
 * fall held at 20.4 s, as gate 6 reads "the dust down" (issue-2429/fall.mjs, `GPU=1`), and then run out, as in a match.
 * The page's own counts, so a software renderer gives them as well as a graphics card.
 *
 *   SETTINGS_JSON='{"graphicsQuality":"high"}' node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
 *     --url http://localhost:5173/ --out <dir> --steps docs/screenshots/issue-2435/work.mjs
 *
 * The arch falls at T+10:40 and a run waits for it; issue-2429/early.py brings it forward in a private copy.
 */
const FRAMES = 12;

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  const opening = await page.evaluate(() => {
    const { focus, distance, pitchDeg, yawDeg } = window.__perspectiveProbe();
    return [focus.xM, focus.zM, distance, { pitchDeg, yawDeg, focusDepthM: focus.depthM }];
  });
  const views = [
    ['opening', opening],
    ['west pier', [2330, 2265, 330, { pitchDeg: 16, yawDeg: 14, focusDepthM: 1430 }]],
  ];
  await page.evaluate(() => {
    const work = (window.__work = { draws: 0, vertices: 0, uploads: 0, bytes: 0, pixels: 0 });
    const gl = WebGL2RenderingContext.prototype;
    const count = (name, add) => {
      const real = gl[name];
      gl[name] = function (...args) {
        add(args);
        return real.apply(this, args);
      };
    };
    const drawn = (vertices) => {
      work.draws++;
      work.vertices += vertices;
    };
    count('drawElements', ([, n]) => drawn(n));
    count('drawArrays', ([, , n]) => drawn(n));
    count('drawElementsInstanced', ([, n, , , times]) => drawn(n * times));
    count('drawArraysInstanced', ([, , n, times]) => drawn(n * times));
    count('bufferSubData', ([, , data, , length]) => {
      work.uploads++;
      work.bytes += length ? length * data.BYTES_PER_ELEMENT : data.byteLength;
    });
    count('texSubImage2D', (args) => {
      work.uploads++;
      if (args.length >= 9) work.pixels += args[4] * args[5];
    });
    window.__archStudy({ fallS: 0 });
    window.__perspectiveParticles(false);
  });
  const read = async (when) => {
    for (const [from, at] of views) {
      await page.evaluate((args) => window.__perspectiveCamera(...args), at);
      await page.waitForTimeout(2500);
      const mean = await page.evaluate(async (frames) => {
        const frame = () => new Promise((done) => requestAnimationFrame(done));
        await frame();
        const before = { ...window.__work };
        for (let i = 0; i < frames; i++) await frame();
        const a = (of) => Math.round((window.__work[of] - before[of]) / frames);
        return Object.fromEntries(Object.keys(before).map((of) => [of, a(of)]));
      }, FRAMES);
      console.log(from, when, JSON.stringify(mean));
    }
  };

  // The arch's lamps go in the frame of the change, on every build.
  await page.waitForFunction(() => window.__perspectiveProbe().landmarkLampsPx.length === 0, null, {
    polling: 100,
    timeout: 700_000,
  });
  await page.evaluate(() => window.__archStudy({ fallS: 20.4 }));
  await read('held at 20.4 s');
  await page.evaluate(() => window.__archStudy({ fallS: null }));
  await page.waitForFunction(() => window.__perspectiveProbe().dustPuffs === 0, null, { timeout: 60_000 });
  await read('run out');
};
