// #2489 evidence, a drive.mjs --steps module: the storm in the corner nearest the base on the
// Abyssal Rift Corridor, asleep, gathering and standing. The phase is read from the client's own
// probe, so a frame is named for what the storm was doing and not for the clock.
//
//   VIEW_W=1280 VIEW_H=760 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 1 \
//     --url 'http://localhost:5173/?map=abyssal-rift-corridor' \
//     --steps docs/screenshots/issue-2489/frames.mjs
//
// Low quality, because a software rasteriser takes seconds over a frame at High.
// The probe answers for the first simulated hazard, which on this map is that storm.
const STORM = { x: 600, z: 600 };
// Each phase, and the seconds it has left at most when the shot is asked for. The gathering is
// asked for as it opens: a software rasteriser takes seconds over the shot itself.
const FRAMES = { asleep: [0, 100], gathering: [1, 12], standing: [2, 27] };

export default async ({ page, shot }) => {
  await page.evaluate(
    ({ x, z }) =>
      window.__perspectiveCamera(x + 350, z + 250, 2900, { pitchDeg: 60, focusDepthM: null }),
    STORM
  );
  await page.waitForTimeout(1500);
  for (const [name, [phase, leftS]] of Object.entries(FRAMES)) {
    await page.waitForFunction(
      ([phase, leftS]) => {
        const storm = window.__hazardProbe();
        return storm?.phase === phase && storm.remainingS <= leftS;
      },
      [phase, leftS],
      { timeout: 120_000, polling: 100 }
    );
    await shot(name);
    console.log(name, JSON.stringify(await page.evaluate(() => window.__hazardProbe())));
  }
};
