// #2233 evidence, a drive.mjs --steps module: the opening fleet is sent to the middle of
// the Ventfront Divide's north vent, which takes a hull a minute or so into the match.
// What is waited for is the row itself, since the log is DOM, and then the frame.
//
//   VIEW_W=1280 VIEW_H=760 VIEW_DPR=2 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 1 \
//     --url 'http://localhost:5173/?map=ventfront-divide' \
//     --steps docs/screenshots/issue-2233/lost.mjs
//
// Low quality, and the camera on the cheapest water there is once the order is given: a
// software rasteriser takes seconds over a frame of the vents, and the cross is up for eight.
const C = { x: 640, y: 380 };
const VENT = { x: 4000, z: 3100 };

export default async ({ page, shot }) => {
  const look = (x, z, distance, pitchDeg) =>
    page.evaluate(
      ([x, z, distance, pitchDeg]) =>
        window.__perspectiveCamera(x, z, distance, { pitchDeg, focusDepthM: null }),
      [x, z, distance, pitchDeg]
    );
  const losses = () =>
    page.$$eval('.contact-log-row', (rows) =>
      rows.map((row) => row.textContent).filter((text) => / lost/.test(text))
    );

  await page.waitForTimeout(3000);
  await page.mouse.move(C.x - 230, C.y - 110);
  await page.mouse.down();
  await page.mouse.move(C.x + 260, C.y + 130, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await look(VENT.x, VENT.z, 1500, 70);
  await page.waitForTimeout(800);
  await page.mouse.click(C.x, C.y, { button: 'right' });
  await page.waitForTimeout(1500);
  await look(1200, 6800, 900, 80);

  const deadline = Date.now() + 7 * 60_000;
  let seen = 0;
  while (Date.now() < deadline && seen < 2) {
    const lost = await losses();
    if (lost.length > seen) {
      seen = lost.length;
      const { selfCues } = await page.evaluate(() => window.__audioProbe());
      console.log(JSON.stringify(lost), JSON.stringify(selfCues));
      // Scrolled to the row: a vent draws half the Drift, and its rows come fast.
      await page.evaluate(() => {
        const rows = [...document.querySelectorAll('.contact-log-row')];
        rows.findLast((row) => / lost/.test(row.textContent))?.scrollIntoView({ block: 'center' });
      });
      await page.waitForTimeout(250);
      await shot(`lost-${seen}`);
    }
    await page.waitForTimeout(150);
  }
};
